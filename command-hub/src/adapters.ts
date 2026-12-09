/**
 * F3 identity session + F4 write proxies.
 *
 * Mode:
 *   - mock: in-browser federated SoR stores (separate prospek / hdj keys)
 *   - live: POST to named OS hosts when VITE_*_OS_HOST is set
 *
 * Invariant: defence / JY-only quote amounts never land in the Prospek store.
 */

import { configuredOsHosts } from "./env";
import {
  allAttention,
  type AttentionItem,
  type SorId,
  attentionForRole,
} from "./federation";

export type CompanyContext = "prospek" | "hdj" | "blek";
export type SessionRole = "jy" | "manager" | "staff";

export type HubSession = {
  accountId: string;
  displayName: string;
  role: SessionRole;
  companyContext: CompanyContext;
  /** HDJ second gate — only meaningful when companyContext=hdj and role=jy */
  defenceGrant: boolean;
  authMode: "mock_prospek_auth" | "live_prospek_auth";
  issuedAtIso: string;
};

export type WriteAction =
  | "follow_up"
  | "assign_task"
  | "approve_quote"
  | "defence_unlock"
  | "resolve_attention";

export type WriteRequest = {
  action: WriteAction;
  owner: SorId;
  ownerRecordId: string;
  title: string;
  payload?: Record<string, unknown>;
};

export type WriteResult =
  | {
      ok: true;
      mode: "mock" | "live";
      owner: SorId;
      ownerRecordId: string;
      echo: string;
    }
  | {
      ok: false;
      reason: string;
    };

export type LeakHarnessResult = {
  passed: boolean;
  staffSeenDefence: number;
  staffSeenJyOnly: number;
  prospekStoreHasDefence: boolean;
  detail: string;
};

const PROSPEK_STORE_KEY = "jy.hub.sor.prospek.v1";
const HDJ_STORE_KEY = "jy.hub.sor.hdj.v1";
const SESSION_KEY = "jy.hub.session.v1";
const WRITE_LOG_KEY = "jy.hub.writeLog.v1";

type SorRecord = {
  id: string;
  kind: string;
  title: string;
  /** Defence / JY-only — must never be copied into Prospek store */
  classified?: boolean;
  amountJyOnly?: number;
  updatedAtIso: string;
};

export { configuredOsHosts } from "./env";

export function adapterModeFor(owner: SorId): "mock" | "live" {
  const hosts = configuredOsHosts();
  if (owner === "prospek" && hosts.prospek) return "live";
  if (owner === "hdj" && hosts.hdj) return "live";
  return "mock";
}

function hdjDevCredentials(): { username: string; password: string } {
  const username = (import.meta.env.VITE_HDJ_OS_USER as string | undefined)?.trim() || "JY CHUA";
  const password =
    (import.meta.env.VITE_HDJ_OS_PASS as string | undefined)?.trim() || "hdj-jy-chua-dev";
  return { username, password };
}

/**
 * Live write against real Drive-sourced OS APIs:
 *   Prospek side → Enterprise Command Center POST /api/tasks
 *   HDJ side     → HDJ-DRONE-OS login + POST /api/tasks
 * Falls back to mock-bridge POST /api/command-hub/write when present.
 */
async function liveOsWrite(
  base: string,
  owner: SorId,
  session: HubSession,
  req: WriteRequest,
  classified: boolean,
): Promise<WriteResult> {
  // Prefer native OS task API; detect via /api/healthz
  const health = await fetch(`${base}/api/healthz`, { signal: AbortSignal.timeout(2000) }).catch(
    () => null,
  );
  const isRealOs = Boolean(health?.ok);

  if (!isRealOs) {
    const res = await fetch(`${base}/api/command-hub/write`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Account": session.accountId,
        "X-Hub-Role": session.role,
        "X-Hub-Company": session.companyContext,
      },
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      return { ok: false, reason: `live ${owner} HTTP ${res.status}` };
    }
    const body = (await res.json()) as { ownerRecordId?: string };
    return {
      ok: true,
      mode: "live",
      owner,
      ownerRecordId: body.ownerRecordId ?? req.ownerRecordId,
      echo: `live bridge write ${req.action}`,
    };
  }

  if (classified && owner === "prospek") {
    return {
      ok: false,
      reason: "REFUSED: classified/defence payload cannot enter Prospek SoR",
    };
  }

  const titlePrefix =
    req.action === "defence_unlock"
      ? "[DEFENCE JY]"
      : req.action === "approve_quote"
        ? "[QUOTE]"
        : "[HUB]";
  const taskBody = {
    title: `${titlePrefix} ${req.title}`.slice(0, 200),
    status: "todo" as const,
    priority: req.action === "defence_unlock" ? ("high" as const) : ("medium" as const),
    description: `ownerRecordId=${req.ownerRecordId}; action=${req.action}; hub=${session.accountId}`,
  };

  if (owner === "hdj") {
    if (req.action === "defence_unlock" && session.role !== "jy") {
      return { ok: false, reason: "defence_unlock requires JY" };
    }
    const creds = hdjDevCredentials();
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(creds),
    });
    if (!login.ok) {
      return { ok: false, reason: `HDJ login HTTP ${login.status}` };
    }
    const res = await fetch(`${base}/api/tasks`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskBody),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, reason: `HDJ tasks HTTP ${res.status}: ${text.slice(0, 160)}` };
    }
    const body = (await res.json()) as { id?: number | string };
    return {
      ok: true,
      mode: "live",
      owner: "hdj",
      ownerRecordId: `hdj:task:${body.id ?? "?"}`,
      echo: `live HDJ-DRONE-OS task ${req.action}`,
    };
  }

  // Prospek commercial SoR: ECC stand-in today; Laravel Business AI when host exposes /site
  const prospekKind = await detectProspekSorKind(base);
  if (prospekKind === "laravel") {
    return liveLaravelProspekWrite(base, session, req, taskBody);
  }

  const eccBody = {
    ...taskBody,
    assignee: session.displayName,
    description: `${taskBody.description}; company_context=${session.companyContext}; role=${session.role}`,
  };
  const res = await fetch(`${base}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Hub-Account": session.accountId,
      "X-Hub-Role": session.role,
      "X-Hub-Company": session.companyContext,
    },
    body: JSON.stringify(eccBody),
  });
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, reason: `Prospek/ECC tasks HTTP ${res.status}: ${text.slice(0, 160)}` };
  }
  const body = (await res.json()) as { id?: number | string };
  return {
    ok: true,
    mode: "live",
    owner: "prospek",
    ownerRecordId: `prospek:task:${body.id ?? "?"}`,
    echo: `live ECC task ${req.action} · assignee=${session.displayName} · ctx=${session.companyContext}`,
  };
}

async function detectProspekSorKind(base: string): Promise<"ecc" | "laravel" | "unknown"> {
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

/**
 * Handbook §25 REST: Bearer token + X-Company-Id.
 * Ready when Papu publishes Laravel Prospek Business AI named host.
 */
async function liveLaravelProspekWrite(
  base: string,
  session: HubSession,
  req: WriteRequest,
  taskBody: { title: string; status: "todo"; priority: string; description: string },
): Promise<WriteResult> {
  const token = (import.meta.env.VITE_PROSPEK_API_TOKEN as string | undefined)?.trim();
  const companyId =
    (import.meta.env.VITE_PROSPEK_COMPANY_ID as string | undefined)?.trim() ||
    (session.companyContext === "prospek" ? "1" : session.companyContext);
  if (!token) {
    return { ok: false, reason: "Laravel Prospek host detected but VITE_PROSPEK_API_TOKEN unset" };
  }
  const res = await fetch(`${base}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      "X-Company-Id": companyId,
      "X-Hub-Account": session.accountId,
      "X-Hub-Role": session.role,
    },
    body: JSON.stringify({
      ...taskBody,
      assignee: session.displayName,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, reason: `Laravel Prospek tasks HTTP ${res.status}: ${text.slice(0, 160)}` };
  }
  const body = (await res.json()) as { id?: number | string; data?: { id?: number | string } };
  const id = body.id ?? body.data?.id ?? "?";
  return {
    ok: true,
    mode: "live",
    owner: "prospek",
    ownerRecordId: `prospek:task:${id}`,
    echo: `live Laravel Prospek task ${req.action} · company=${companyId}`,
  };
}

/** F3: probe Prospek commercial identity (ECC open-auth or Laravel /api/user). */
export async function ensureProspekIdentity(session: HubSession): Promise<{
  ok: boolean;
  detail: string;
}> {
  const host = configuredOsHosts().prospek;
  if (!host) return { ok: false, detail: "Prospek host unset" };
  const kind = await detectProspekSorKind(host);
  if (kind === "ecc") {
    return {
      ok: true,
      detail: `ECC open API · hub=${session.displayName} · ctx=${session.companyContext} (no Laravel Auth yet)`,
    };
  }
  if (kind === "laravel") {
    const token = (import.meta.env.VITE_PROSPEK_API_TOKEN as string | undefined)?.trim();
    const companyId =
      (import.meta.env.VITE_PROSPEK_COMPANY_ID as string | undefined)?.trim() || "1";
    if (!token) return { ok: false, detail: "Laravel Prospek needs VITE_PROSPEK_API_TOKEN" };
    try {
      const res = await fetch(`${host}/api/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Company-Id": companyId,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return { ok: false, detail: `Laravel /api/user HTTP ${res.status}` };
      const body = (await res.json()) as { name?: string; email?: string };
      return {
        ok: true,
        detail: `Laravel SSO ok · ${body.name ?? body.email ?? "user"} · company=${companyId}`,
      };
    } catch (err) {
      return { ok: false, detail: err instanceof Error ? err.message : "Laravel probe error" };
    }
  }
  return { ok: false, detail: `Prospek SoR kind unknown at ${host}` };
}

function readStore(key: string): SorRecord[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SorRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStore(key: string, rows: SorRecord[]): void {
  localStorage.setItem(key, JSON.stringify(rows));
}

function storeKeyFor(owner: SorId): string | null {
  if (owner === "prospek") return PROSPEK_STORE_KEY;
  if (owner === "hdj") return HDJ_STORE_KEY;
  return null;
}

export function createSession(input: {
  displayName: string;
  role: SessionRole;
  companyContext?: CompanyContext;
}): HubSession {
  const hosts = configuredOsHosts();
  const session: HubSession = {
    accountId: `acct:${input.displayName.trim().toLowerCase().replace(/\s+/g, "-") || "jy"}`,
    displayName: input.displayName.trim() || "JY",
    role: input.role,
    companyContext: input.companyContext ?? "prospek",
    defenceGrant: input.role === "jy",
    authMode: hosts.prospek || hosts.hdj ? "live_prospek_auth" : "mock_prospek_auth",
    issuedAtIso: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

/** F3: establish HDJ-DRONE-OS session cookie when host is configured. */
export async function ensureHdjSso(session: HubSession): Promise<{
  ok: boolean;
  detail: string;
}> {
  const host = configuredOsHosts().hdj;
  if (!host) return { ok: false, detail: "HDJ host unset" };
  if (session.role === "staff") {
    // Staff may still log in as HANIF/SHERMYN later; for now skip auto JY grant.
    return { ok: true, detail: "Staff shell — HDJ SSO deferred until role mapping" };
  }
  try {
    const creds = hdjDevCredentials();
    const res = await fetch(`${host}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(creds),
    });
    if (!res.ok) return { ok: false, detail: `HDJ SSO HTTP ${res.status}` };
    const me = await fetch(`${host}/api/auth/me`, { credentials: "include" });
    if (!me.ok) return { ok: false, detail: `HDJ /auth/me HTTP ${me.status}` };
    const body = (await me.json()) as { displayName?: string; role?: string };
    return {
      ok: true,
      detail: `HDJ SSO ok · ${body.displayName ?? "?"} · ${body.role ?? "?"}`,
    };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : "HDJ SSO error" };
  }
}

export function loadSession(): HubSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as HubSession;
  } catch {
    return null;
  }
}

export function updateSession(patch: Partial<HubSession>): HubSession | null {
  const cur = loadSession();
  if (!cur) return null;
  const next = { ...cur, ...patch };
  if (next.role !== "jy") next.defenceGrant = false;
  localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  return next;
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function listWriteLog(): WriteResult[] {
  try {
    const raw = localStorage.getItem(WRITE_LOG_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WriteResult[];
  } catch {
    return [];
  }
}

function pushWriteLog(entry: WriteResult): void {
  const log = listWriteLog();
  log.unshift(entry);
  localStorage.setItem(WRITE_LOG_KEY, JSON.stringify(log.slice(0, 40)));
}

/**
 * Route a shell write to the owning SoR. Never writes defence into Prospek.
 */
export async function writeProxy(
  session: HubSession,
  req: WriteRequest,
): Promise<WriteResult> {
  if (req.action === "defence_unlock") {
    if (session.role !== "jy" || !session.defenceGrant) {
      const denied: WriteResult = { ok: false, reason: "defence_unlock requires JY + defenceGrant" };
      pushWriteLog(denied);
      return denied;
    }
    if (req.owner !== "hdj") {
      const denied: WriteResult = { ok: false, reason: "defence_unlock must target HDJ SoR" };
      pushWriteLog(denied);
      return denied;
    }
  }

  if (req.owner === "internal") {
    const denied: WriteResult = {
      ok: false,
      reason: "Internal is read-aggregate only — write via Prospek or HDJ owner",
    };
    pushWriteLog(denied);
    return denied;
  }

  const classified =
    req.action === "defence_unlock" ||
    Boolean(req.payload?.classified) ||
    req.owner === "hdj" && req.action === "approve_quote";

  if (classified && req.owner === "prospek") {
    const denied: WriteResult = {
      ok: false,
      reason: "REFUSED: classified/defence payload cannot enter Prospek SoR",
    };
    pushWriteLog(denied);
    return denied;
  }

  const mode = adapterModeFor(req.owner);

  if (mode === "live") {
    const hosts = configuredOsHosts();
    const base = req.owner === "prospek" ? hosts.prospek! : hosts.hdj!;
    try {
      const result = await liveOsWrite(base, req.owner, session, req, classified);
      pushWriteLog(result);
      return result;
    } catch (err) {
      const fail: WriteResult = {
        ok: false,
        reason: `live ${req.owner} unreachable: ${err instanceof Error ? err.message : "error"}`,
      };
      pushWriteLog(fail);
      return fail;
    }
  }

  const key = storeKeyFor(req.owner);
  if (!key) {
    const fail: WriteResult = { ok: false, reason: "no store for owner" };
    pushWriteLog(fail);
    return fail;
  }

  const rows = readStore(key);
  const id = `${req.owner}:${req.action}:${Date.now().toString(36)}`;
  const record: SorRecord = {
    id,
    kind: req.action,
    title: req.title,
    classified: classified || undefined,
    amountJyOnly:
      typeof req.payload?.amountJyOnly === "number" ? req.payload.amountJyOnly : undefined,
    updatedAtIso: new Date().toISOString(),
  };
  rows.unshift(record);
  writeStore(key, rows.slice(0, 200));

  const ok: WriteResult = {
    ok: true,
    mode: "mock",
    owner: req.owner,
    ownerRecordId: id,
    echo: `mock ${req.owner} accepted ${req.action} for ${req.ownerRecordId}`,
  };
  pushWriteLog(ok);
  return ok;
}

/** Staff-visible attention — defence / jy_only must be absent. */
export function staffSafeAttention(items: AttentionItem[] = allAttention()): AttentionItem[] {
  return attentionForRole("staff", items);
}

/**
 * Leak harness: Staff view + Prospek store must not contain defence/JY-only facts.
 */
export function runLeakHarness(items: AttentionItem[] = allAttention()): LeakHarnessResult {
  const staff = staffSafeAttention(items);
  const staffSeenDefence = staff.filter((i) => i.kind === "defence" || i.visibility === "jy_only").length;
  const staffSeenJyOnly = staff.filter((i) => i.visibility === "jy_only").length;

  const prospekRows = typeof localStorage !== "undefined" ? readStore(PROSPEK_STORE_KEY) : [];
  const prospekStoreHasDefence = prospekRows.some(
    (r) => r.classified || r.kind === "defence_unlock" || typeof r.amountJyOnly === "number",
  );
  const prospekAttentionHasDefence = items.some(
    (i) =>
      i.owner === "prospek" &&
      (i.kind === "defence" || /\[DEFENCE/i.test(i.title) || /classified/i.test(i.detail)),
  );

  const passed =
    staffSeenDefence === 0 &&
    staffSeenJyOnly === 0 &&
    !prospekStoreHasDefence &&
    !prospekAttentionHasDefence;

  return {
    passed,
    staffSeenDefence,
    staffSeenJyOnly,
    prospekStoreHasDefence: prospekStoreHasDefence || prospekAttentionHasDefence,
    detail: passed
      ? "Leak harness GREEN · Staff omit defence/JY-only · Prospek Attention/store clean"
      : `Leak harness RED · staffDefence=${staffSeenDefence} staffJyOnly=${staffSeenJyOnly} prospekDefence=${prospekStoreHasDefence || prospekAttentionHasDefence}`,
  };
}

/** HR ownership from F0 mixed decision — used by Internal portal copy. */
export function hrOwnerForPerson(person: {
  name: string;
  dept?: string;
  reports?: string;
}): "prospek" | "hdj" | "blek" {
  const dept = (person.dept ?? "").toUpperCase();
  const name = person.name.toUpperCase();
  if (dept.includes("BLEK") || dept.includes("BURGER")) return "blek";
  // Standing Rules: Shermyn is HDJ employee, not defence-trade roster
  if (name === "SHERMYN" || dept.includes("HDJ") || dept.includes("UAV") || dept.includes("DRONE")) {
    return "hdj";
  }
  return "prospek";
}

export function seedMockIfEmpty(): void {
  if (readStore(PROSPEK_STORE_KEY).length === 0) {
    writeStore(PROSPEK_STORE_KEY, [
      {
        id: "prospek:seed:crm",
        kind: "seed",
        title: "Prospek mock SoR ready",
        updatedAtIso: new Date().toISOString(),
      },
    ]);
  }
  if (readStore(HDJ_STORE_KEY).length === 0) {
    writeStore(HDJ_STORE_KEY, [
      {
        id: "hdj:seed:command",
        kind: "seed",
        title: "HDJ mock SoR ready",
        classified: false,
        updatedAtIso: new Date().toISOString(),
      },
    ]);
  }
}
