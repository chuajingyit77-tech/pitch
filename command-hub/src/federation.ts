/**
 * Federated SoR contracts for JY Command Hub.
 *
 * Architecture (locked):
 *   Shell = this app. Prospek OS and HDJ OS remain separate sources of truth.
 *   Never merge Defence / JY-only quote amounts into the commercial DB.
 *
 * F0 (2026-12-09 Asia/Kuala_Lumpur):
 *   Employee contract entity = MIXED-BY-PERSON (evidence-locked).
 *   Standing Rules: Shermyn = HDJ employee; Prospek keeps commercial HR/payroll.
 *   JY may override later; until then HR ownership uses hrOwnerForPerson().
 */

import { configuredOsHosts } from "./env";
import { LIVE_ASSIGNMENT_ATTENTION } from "./live/ceoOsSnapshot";

export type SorId = "prospek" | "hdj" | "internal";
export type Health = "live" | "stale" | "down" | "unverified" | "marketing_only";
export type AttentionKind = "jy_wait" | "overdue" | "follow_up" | "defence" | "system";
export type AttentionTone = "warn" | "danger" | "ok" | "info";
export type Visibility = "all" | "jy_only";

export type SorEndpoint = {
  id: SorId;
  label: string;
  zh: string;
  role: string;
  /** Public/marketing host if any — never treat as OS unless verified */
  marketingHost: string | null;
  /** Named OS host — null until Papu / ops publish one */
  osHost: string | null;
  /** Local-dev handbook reference only */
  localDevHint: string | null;
  deepLinks: { label: string; path: string; note: string }[];
  health: Health;
  healthDetail: string;
  probedAtMyt: string;
};

export type AttentionItem = {
  id: string;
  owner: SorId;
  kind: AttentionKind;
  title: string;
  detail: string;
  tone: AttentionTone;
  visibility: Visibility;
  /** When live: id returned by owning OS. Demo seeds use fixture ids. */
  ownerRecordId: string;
  verified: boolean;
};

/** F0 decision — mixed-by-person from Standing Rules + asset boundary. */
export const F0_DECISION = {
  status: "locked_mixed" as const,
  decidedAtMyt: "2026-12-09 11:22 Asia/Kuala_Lumpur",
  contractEntity: "mixed" as const,
  note:
    "按人混合：HDJ 编制（如 Shermyn）签 HDJ；Prospek 商业/技术编制签 Prospek；Blek 签 Blek。资产归档：HDJ/Blek 独立资产不进 Prospek 公司盘。JY 可书面改判。",
  evidence: [
    "Standing Rules v12：Shermyn 是 HDJ 员工，不属于军贸",
    "资产归档 12-05：HDJ、Blek 独立资产不进 Prospek 公司盘",
    "Prospek OS：已有 HR/薪资/多公司 — 适合商业主体主档",
  ],
};

/**
 * F1 probe snapshot from this cloud agent (2026-12-09 Asia/Kuala_Lumpur).
 * Marketing sites ≠ OS. Missing DNS on app/os/command subdomains = no named OS host yet.
 */
export const F1_PROBE = {
  probedAtMyt: "2026-12-09 11:26 Asia/Kuala_Lumpur",
  results: [
    {
      target: "http://127.0.0.1:8000/site",
      outcome: "unreachable",
      note: "Prospek handbook local entry — not available on this VM",
    },
    {
      target: "https://hdjuav.com",
      outcome: "200 marketing",
      note: "GoDaddy site builder — not HDJ Department OS",
    },
    {
      target: "https://app.hdjuav.com | os.hdjuav.com | command.hdjuav.com",
      outcome: "DNS NXDOMAIN",
      note: "No named HDJ OS host published",
    },
    {
      target: "https://prospekcerah.com",
      outcome: "200 public site",
      note: "Not verified as Prospek Business AI / Laravel OS",
    },
    {
      target: "https://app.prospekcerah.com",
      outcome: "DNS NXDOMAIN",
      note: "No named Prospek OS host published",
    },
    {
      target: "http://127.0.0.1:18080 + :18081 sor-mocks",
      outcome: "F1 bridge",
      note: "Separate mock SoR HTTP processes for live write path until Papu hosts exist",
    },
  ],
  acceptance:
    "Production F1 NOT MET (Papu named HTTPS still missing). Dev F1 bridge = sor-mocks on :18080/:18081.",
};

function buildSors(): SorEndpoint[] {
  const hosts = configuredOsHosts();
  return [
    {
      id: "prospek",
      label: "Prospek OS",
      zh: "前景灿烂 · Business AI",
      role: "Commercial + HR/books SoR",
      marketingHost: "https://prospekcerah.com",
      osHost: hosts.prospek,
      localDevHint: "http://127.0.0.1:8000/site (handbook · unverified on this host)",
      deepLinks: [
        { label: "公司站", path: "/site", note: hosts.prospek ? "live" : "LOCAL handbook" },
        { label: "Admin", path: "/admin", note: hosts.prospek ? "live" : "LOCAL handbook" },
        { label: "AI Portal", path: "/portal/ai", note: hosts.prospek ? "live" : "LOCAL handbook" },
      ],
      health: hosts.prospek ? "live" : "unverified",
      healthDetail: hosts.prospek
        ? `Named host from VITE_PROSPEK_OS_HOST · ${hosts.prospek}`
        : "本地入口曾见；正式 named host 与数据源仍待 Papu 核（设 VITE_PROSPEK_OS_HOST 可接 live）",
      probedAtMyt: F1_PROBE.probedAtMyt,
    },
    {
      id: "hdj",
      label: "HDJ OS",
      zh: "无人机 · Department Command",
      role: "Ops lanes + Defence SoR",
      marketingHost: "https://hdjuav.com",
      osHost: hosts.hdj,
      localDevHint: null,
      deepLinks: [
        { label: "总控", path: "/command", note: hosts.hdj ? "live" : "await named host" },
        { label: "线索", path: "/leads", note: hosts.hdj ? "live" : "await named host" },
        { label: "报价", path: "/quote", note: "JY-only path" },
        { label: "军用闸门", path: "/defence", note: "JY grant only · omit for Staff" },
      ],
      health: hosts.hdj ? "live" : "down",
      healthDetail: hosts.hdj
        ? `Named host from VITE_HDJ_OS_HOST · ${hosts.hdj}`
        : "11/30 HTTPS 失败；无 OS DNS；营销站 ≠ OS；Standing Rules：测试暂停至 JY 通知；mock 写代理可用",
      probedAtMyt: F1_PROBE.probedAtMyt,
    },
    {
      id: "internal",
      label: "Internal aggregate",
      zh: "人事 · 财务 · 制度",
      role: "Read aggregate · HR ownership = F0 mixed",
      marketingHost: null,
      osHost: null,
      localDevHint: null,
      deepLinks: [
        {
          label: "CEO OS",
          path: "https://docs.google.com/spreadsheets/d/12ktVj5-lbsGYqS1qKNeR9dTLddBDyCZ3Xijh9sVRmro/edit",
          note: "Sheet verified exist · not live API",
        },
      ],
      health: "stale",
      healthDetail: "花名册快照；人事主档按 F0 mixed 分桶；账 API 未接",
      probedAtMyt: F1_PROBE.probedAtMyt,
    },
  ];
}

export const SORS: SorEndpoint[] = buildSors();

/**
 * Group Attention — aggregates only. Never a third task ledger.
 * Each item carries owner + ownerRecordId so write proxies (F4) know where to POST.
 */
export const ATTENTION_SEED: AttentionItem[] = [
  {
    id: "att-prospek-mimos",
    owner: "prospek",
    kind: "jy_wait",
    title: "MIMOS 会谈范围",
    detail: "角色书面确认：土地 / 技术 / 租户？",
    tone: "warn",
    visibility: "all",
    ownerRecordId: "fixture:prospek:action:mimos-scope",
    verified: false,
  },
  {
    id: "att-prospek-capital",
    owner: "prospek",
    kind: "jy_wait",
    title: "资方条款一页纸",
    detail: "金额 / 条件 / 期望回报 → 摘要待批",
    tone: "warn",
    visibility: "jy_only",
    ownerRecordId: "fixture:prospek:action:capital-terms",
    verified: false,
  },
  {
    id: "att-prospek-liong",
    owner: "prospek",
    kind: "overdue",
    title: "Liong 管线跟进逾期",
    detail: "收果机/地块线索跟进 · DEMO seed",
    tone: "danger",
    visibility: "all",
    ownerRecordId: "fixture:prospek:crm:overdue-cluster",
    verified: false,
  },
  {
    id: "att-hdj-quote",
    owner: "hdj",
    kind: "jy_wait",
    title: "报价条件待拍板",
    detail: "Quotation Forge · 金额永不进 Staff JSON",
    tone: "warn",
    visibility: "jy_only",
    ownerRecordId: "fixture:hdj:quote:pending-jy",
    verified: false,
  },
  {
    id: "att-hdj-coord",
    owner: "hdj",
    kind: "overdue",
    title: "HDJ 协调节点逾期",
    detail: "Plan & Remind · OS 外看板应退役进此条",
    tone: "danger",
    visibility: "all",
    ownerRecordId: "fixture:hdj:ops:coord-overdue",
    verified: false,
  },
  {
    id: "att-hdj-defence",
    owner: "hdj",
    kind: "defence",
    title: "Defence grant locked",
    detail: "Staff omit · 字节级 ACL · leak target = 0",
    tone: "info",
    visibility: "jy_only",
    ownerRecordId: "fixture:hdj:defence:gate",
    verified: true,
  },
  {
    id: "att-sys-f1",
    owner: "hdj",
    kind: "system",
    title: "HDJ OS named host missing",
    detail: F1_PROBE.acceptance,
    tone: "danger",
    visibility: "all",
    ownerRecordId: "fixture:shell:f1:hdj-host",
    verified: true,
  },
  {
    id: "att-sys-prospek-host",
    owner: "prospek",
    kind: "system",
    title: "Prospek OS formal host unverified",
    detail: "资产归档：正式入口及数据源仍待 Papu 核",
    tone: "warn",
    visibility: "all",
    ownerRecordId: "fixture:shell:f1:prospek-host",
    verified: true,
  },
];

/** F3 identity — mock session in adapters.ts; live when Prospek Auth host set. */
export const F3_IDENTITY = {
  authOwner: "prospek" as const,
  roles: ["jy", "manager", "staff"] as const,
  companyContexts: ["prospek", "hdj", "blek"] as const,
  defenceGrant: "hdj_second_gate",
  rule: "Same account; company_context switches portal; Staff responses omit defence + JY-only amounts",
  implementation: "src/adapters.ts createSession / updateSession",
};

/** F4 write proxy — mock stores separated; live POST when OS host set. */
export const F4_WRITE_PROXY = {
  rule: "Shell → owning OS API → owner id returned → Shell refresh Attention",
  forbidden: ["shell_local_ledger", "duplicate_crm", "persist_defence_in_prospek_db"],
  actions: [
    { action: "assign_task", owner: "by_company_context" },
    { action: "follow_up", owner: "by_company_context" },
    { action: "approve_quote", owner: "hdj_or_prospek_brand" },
    { action: "defence_unlock", owner: "hdj_only" },
  ],
  implementation: "src/adapters.ts writeProxy + runLeakHarness",
};

export const FUSION_PHASES = [
  {
    id: "F0",
    title: "决策",
    status: "done" as const,
    items: [
      "壳融合 / SoR 联邦 — 已锁",
      "合同主体 = mixed-by-person（Standing Rules + 资产边界）",
      "HDJ OS 重开测 — 仍等 JY 通知（Standing Rules）",
    ],
  },
  {
    id: "F1",
    title: "止血 · named host",
    status: "partial" as const,
    items: [
      "工程 F1：Drive HDJ-DRONE-OS :18081 + Enterprise-CC :18080 /api/healthz LIVE",
      "生产 public named HTTPS 仍缺（Papu / Mac mini）",
      "Standing Rules：对外 HDJ 客户测仍等 JY 通知",
    ],
  },
  {
    id: "F2",
    title: "壳上线",
    status: "done" as const,
    items: [
      "三门户 + SoR 健康条",
      "Attention 聚合（带 owner_system_id）",
      "深链占位（host 未定时显示 stale，不另造看板）",
    ],
  },
  {
    id: "F3",
    title: "身份统一",
    status: "partial" as const,
    items: [
      "Hub session + company_context",
      "HDJ-DRONE-OS /api/auth/login SSO on enter (ensureHdjSso)",
      "Staff leak harness GREEN；Laravel Prospek Auth 仍缺（ECC 无登录）",
    ],
  },
  {
    id: "F4",
    title: "写代理",
    status: "done" as const,
    items: [
      "writeProxy → ECC / HDJ-DRONE-OS /api/tasks",
      "拒绝 classified 写入 Prospek/ECC",
      "Attention 写回返回 owner task id",
    ],
  },
  {
    id: "F5",
    title: "可选深合并",
    status: "optional" as const,
    items: ["仅 leak harness + 独立 schema 通过后评估", "默认不做"],
  },
];

/** Seed fixtures + verified sheet rows (CEO OS / Task Assignment). */
export function allAttention(): AttentionItem[] {
  return [...LIVE_ASSIGNMENT_ATTENTION, ...ATTENTION_SEED];
}

export function attentionForRole(
  role: "jy" | "staff",
  items: AttentionItem[] = allAttention(),
): AttentionItem[] {
  if (role === "jy") return items;
  return items.filter((i) => i.visibility === "all");
}

export function sorById(id: SorId): SorEndpoint {
  const found = SORS.find((s) => s.id === id);
  if (!found) throw new Error(`unknown SoR ${id}`);
  return found;
}

export function resolveDeepLink(sor: SorEndpoint, path: string): string | null {
  if (path.startsWith("http")) return path;
  if (!sor.osHost) return null;
  return `${sor.osHost.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}
