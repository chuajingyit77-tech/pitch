/**
 * Live Attention from federated SoR task APIs (not a third ledger).
 * Prospek/ECC: GET /api/tasks (open)
 * HDJ-DRONE-OS: login then GET /api/tasks (cookie)
 */

import { configuredOsHosts } from "../env";
import type { AttentionItem, SorId } from "../federation";

type OsTask = {
  id: number | string;
  title?: string;
  status?: string;
  priority?: string;
  description?: string | null;
  updatedAt?: string;
};

function mapTask(owner: SorId, task: OsTask): AttentionItem {
  const status = (task.status ?? "todo").toLowerCase();
  const priority = (task.priority ?? "medium").toLowerCase();
  const done = status === "done" || status === "completed" || status === "cancelled";
  return {
    id: `live:${owner}:task:${task.id}`,
    owner,
    kind: done ? "follow_up" : priority === "high" || priority === "urgent" ? "overdue" : "follow_up",
    title: task.title?.trim() || `${owner} task ${task.id}`,
    detail: `LIVE ${owner} · status=${task.status ?? "?"} · priority=${task.priority ?? "?"}${
      task.description ? ` · ${task.description.slice(0, 120)}` : ""
    }`,
    tone: done ? "ok" : priority === "high" || priority === "urgent" ? "danger" : "info",
    visibility: "all",
    ownerRecordId: `${owner}:task:${task.id}`,
    verified: true,
  };
}

async function fetchProspekTasks(base: string): Promise<AttentionItem[]> {
  const res = await fetch(`${base}/api/tasks`, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`prospek tasks HTTP ${res.status}`);
  const body = (await res.json()) as OsTask[];
  if (!Array.isArray(body)) return [];
  return body.slice(0, 12).map((t) => mapTask("prospek", t));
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
  const res = await fetch(`${base}/api/tasks`, {
    credentials: "include",
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`hdj tasks HTTP ${res.status}`);
  const body = (await res.json()) as OsTask[];
  if (!Array.isArray(body)) return [];
  return body.slice(0, 12).map((t) => mapTask("hdj", t));
}

export type LiveTasksResult = {
  items: AttentionItem[];
  detail: string;
  prospekCount: number;
  hdjCount: number;
};

/** Pull open tasks from each configured SoR. Failures are soft — other SoR still shows. */
export async function pullLiveSorTasks(): Promise<LiveTasksResult> {
  const hosts = configuredOsHosts();
  const items: AttentionItem[] = [];
  const notes: string[] = [];
  let prospekCount = 0;
  let hdjCount = 0;

  if (hosts.prospek) {
    try {
      const rows = await fetchProspekTasks(hosts.prospek);
      items.push(...rows);
      prospekCount = rows.length;
      notes.push(`prospek=${rows.length}`);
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
      notes.push(`hdj=${rows.length}`);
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
  };
}
