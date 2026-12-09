/**
 * Live Attention from federated SoR task APIs (not a third ledger).
 * Prospek/ECC: GET /api/tasks (open)
 * HDJ-DRONE-OS: login then GET /api/tasks (cookie)
 * Laravel Prospek (when host is Business AI): Bearer + X-Company-Id per handbook §25
 *
 * Invariant: defence / JY-only quote amounts never surface in Staff Attention
 * and never appear under owner=prospek.
 */

import { configuredOsHosts } from "../env";
import type { AttentionItem, AttentionKind, SorId, Visibility } from "../federation";

type OsTask = {
  id: number | string;
  title?: string;
  status?: string;
  priority?: string;
  description?: string | null;
  assignee?: string | null;
  updatedAt?: string;
};

function isDefenceTitle(title: string): boolean {
  return /\[DEFENCE/i.test(title) || /\bdefence_unlock\b/i.test(title);
}

function isJyQuoteTitle(title: string): boolean {
  return /\[QUOTE\]/i.test(title) || /\bapprove_quote\b/i.test(title);
}

function looksClassified(task: OsTask): boolean {
  const blob = `${task.title ?? ""} ${task.description ?? ""}`;
  return isDefenceTitle(blob) || /amountJyOnly|JY-only|classified=true/i.test(blob);
}

function mapTask(owner: SorId, task: OsTask): AttentionItem | null {
  const title = task.title?.trim() || `${owner} task ${task.id}`;

  // Hard refuse: classified never lands under Prospek Attention (DB leak signal)
  if (owner === "prospek" && looksClassified(task)) {
    return null;
  }

  const status = (task.status ?? "todo").toLowerCase();
  const priority = (task.priority ?? "medium").toLowerCase();
  const done = status === "done" || status === "completed" || status === "cancelled";
  const defence = owner === "hdj" && isDefenceTitle(title);
  const jyQuote = owner === "hdj" && isJyQuoteTitle(title);

  let kind: AttentionKind = "follow_up";
  if (defence) kind = "defence";
  else if (!done && (priority === "high" || priority === "urgent")) kind = "overdue";
  else if (jyQuote) kind = "jy_wait";

  const visibility: Visibility = defence || jyQuote ? "jy_only" : "all";

  return {
    id: `live:${owner}:task:${task.id}`,
    owner,
    kind,
    title,
    detail: `LIVE ${owner} · status=${task.status ?? "?"} · priority=${task.priority ?? "?"}${
      task.assignee ? ` · assignee=${task.assignee}` : ""
    }${task.description && visibility === "all" ? ` · ${task.description.slice(0, 120)}` : ""}`,
    tone: defence ? "info" : done ? "ok" : priority === "high" || priority === "urgent" ? "danger" : "info",
    visibility,
    ownerRecordId: `${owner}:task:${task.id}`,
    verified: true,
  };
}

async function fetchJsonTasks(url: string, init?: RequestInit): Promise<OsTask[]> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as unknown;
  if (!Array.isArray(body)) return [];
  return body as OsTask[];
}

/** Handbook §25: Authorization: Bearer + X-Company-Id */
async function fetchLaravelTasks(base: string): Promise<OsTask[]> {
  const token = (import.meta.env.VITE_PROSPEK_API_TOKEN as string | undefined)?.trim();
  const companyId =
    (import.meta.env.VITE_PROSPEK_COMPANY_ID as string | undefined)?.trim() || "1";
  if (!token) throw new Error("VITE_PROSPEK_API_TOKEN unset for Laravel host");
  return fetchJsonTasks(`${base}/api/tasks`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Company-Id": companyId,
      Accept: "application/json",
    },
  });
}

async function detectProspekKind(base: string): Promise<"ecc" | "laravel" | "unknown"> {
  try {
    const hz = await fetch(`${base}/api/healthz`, { signal: AbortSignal.timeout(2000) });
    if (hz.ok) {
      const body = (await hz.json()) as { status?: string };
      if (body.status === "ok") return "ecc";
    }
  } catch {
    /* */
  }
  try {
    const site = await fetch(`${base}/site`, { signal: AbortSignal.timeout(2000) });
    if (site.ok) return "laravel";
  } catch {
    /* */
  }
  return "unknown";
}

async function fetchHdjTasks(base: string): Promise<AttentionItem[]> {
  const username =
    (import.meta.env.VITE_HDJ_OS_USER as string | undefined)?.trim() || "JY CHUA";
  const password =
    (import.meta.env.VITE_HDJ_OS_PASS as string | undefined)?.trim() || "hdj-jy-chua-dev";
  const login = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(4000),
  });
  if (!login.ok) throw new Error(`hdj login HTTP ${login.status}`);
  const rows = await fetchJsonTasks(`${base}/api/tasks`, { credentials: "include" });
  return rows
    .slice(0, 12)
    .map((t) => mapTask("hdj", t))
    .filter((x): x is AttentionItem => x !== null);
}

export type LiveTasksResult = {
  items: AttentionItem[];
  detail: string;
  prospekCount: number;
  hdjCount: number;
  /** Classified rows dropped from Prospek pull (should stay 0). */
  prospekClassifiedDropped: number;
};

/** Pull open tasks from each configured SoR. Failures are soft — other SoR still shows. */
export async function pullLiveSorTasks(): Promise<LiveTasksResult> {
  const hosts = configuredOsHosts();
  const items: AttentionItem[] = [];
  const notes: string[] = [];
  let prospekCount = 0;
  let hdjCount = 0;
  let prospekClassifiedDropped = 0;

  if (hosts.prospek) {
    try {
      const kind = await detectProspekKind(hosts.prospek);
      const raw =
        kind === "laravel"
          ? await fetchLaravelTasks(hosts.prospek)
          : await fetchJsonTasks(`${hosts.prospek}/api/tasks`);
      const dropped = raw.filter(looksClassified).length;
      prospekClassifiedDropped = dropped;
      const rows = raw
        .slice(0, 12)
        .map((t) => mapTask("prospek", t))
        .filter((x): x is AttentionItem => x !== null);
      items.push(...rows);
      prospekCount = rows.length;
      notes.push(`prospek=${rows.length}/${kind}${dropped ? ` dropClassified=${dropped}` : ""}`);
    } catch (err) {
      notes.push(`prospek=err:${err instanceof Error ? err.message : "fail"}`);
    }
  } else {
    notes.push("prospek=unset");
  }

  if (hosts.hdj) {
    try {
      const rows = await fetchHdjTasks(hosts.hdj);
      items.push(...rows);
      hdjCount = rows.length;
      const jyOnly = rows.filter((r) => r.visibility === "jy_only").length;
      notes.push(`hdj=${rows.length} jy_only=${jyOnly}`);
    } catch (err) {
      notes.push(`hdj=err:${err instanceof Error ? err.message : "fail"}`);
    }
  } else {
    notes.push("hdj=unset");
  }

  return {
    items,
    detail: `Live SoR tasks · ${notes.join(" · ")}`,
    prospekCount,
    hdjCount,
    prospekClassifiedDropped,
  };
}

/** Exported for gate tests / harness — same classification rules as live pull. */
export function classifyLiveTaskForTest(owner: SorId, task: OsTask): AttentionItem | null {
  return mapTask(owner, task);
}
