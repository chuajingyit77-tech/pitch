import { useEffect, useMemo, useState } from "react";
import { BarChart, LineChart } from "./charts";
import {
  CASH_13W_DEMO,
  COMPANIES,
  DC_PIPELINE_DEMO,
  GROUP_FOLDERS,
  HARVESTER_FUNNEL_DEMO,
  HDJ_FOCUS,
  HDJ_LANE_LOAD_DEMO,
  HDJ_LANES,
  HUB_PULSE,
  PROSPEK_LINES,
  PROSPEK_TEAM,
} from "./data";
import { CEO_OS_SYNC, LIVE_STAFF } from "./live/ceoOsSnapshot";
import {
  createSession,
  ensureHdjSso,
  ensureProspekIdentity,
  hrOwnerForPerson,
  listWriteLog,
  loadSession,
  runLeakHarness,
  seedMockIfEmpty,
  updateSession,
  writeProxy,
  type CompanyContext,
  type HubSession,
  type LeakHarnessResult,
  type WriteResult,
} from "./adapters";
import {
  F0_DECISION,
  F1_PROBE,
  F3_IDENTITY,
  F4_WRITE_PROXY,
  FUSION_PHASES,
  allAttention,
  attentionForRole,
  resolveDeepLink,
  SORS,
  type AttentionItem,
  type Health,
  type SorEndpoint,
} from "./federation";
import { probeSorHealth, type LiveHealth } from "./health";
import { pullLiveSorTasks } from "./live/sorTasks";

type View = "gate" | "hub" | "prospek" | "hdj" | "internal";
type Role = "jy" | "staff";
type ProspekTab = "overview" | "dc" | "harvester" | "team";
type HdjTab = "overview" | "lanes" | "projects" | "defence";
type InternalTab = "overview" | "people" | "finance" | "system";

const FIXTURE_ID = "federation-f3f4-2026-12-09";

function healthLabel(h: Health): string {
  switch (h) {
    case "live":
      return "LIVE";
    case "stale":
      return "STALE";
    case "down":
      return "DOWN";
    case "marketing_only":
      return "MARKETING";
    default:
      return "UNVERIFIED";
  }
}

function ProspekLogo() {
  return (
    <div className="logo-glow" aria-hidden>
      <svg viewBox="0 0 192 192" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="pcg" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00E5C9" />
            <stop offset="30%" stopColor="#00B8A9" />
            <stop offset="65%" stopColor="#0077B6" />
            <stop offset="100%" stopColor="#4B2E83" />
          </linearGradient>
        </defs>
        <circle cx="96" cy="96" r="78" fill="none" stroke="url(#pcg)" strokeWidth="14" />
        <path
          d="M40 96 Q60 60 96 60 Q132 60 152 96"
          fill="none"
          stroke="#00E5C9"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M48 110 Q70 85 96 85 Q122 85 144 110"
          fill="none"
          stroke="#00B8A9"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      DEMO · 未核实 · 不是账、不是 CRM、不是成交 · {FIXTURE_ID}
    </div>
  );
}

function TopBar({
  view,
  session,
  onNav,
  onRole,
  onCompany,
}: {
  view: View;
  session: HubSession;
  onNav: (v: View) => void;
  onRole: (r: Role) => void;
  onCompany: (c: CompanyContext) => void;
}) {
  if (view === "gate") return null;
  return (
    <header className="topbar">
      <button className="brand-mark" onClick={() => onNav("hub")} type="button">
        <div className="logo-glow" style={{ width: 36, height: 36 }} aria-hidden>
          <svg viewBox="0 0 192 192" width="36" height="36" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="pcg-mini" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00E5C9" />
                <stop offset="100%" stopColor="#4B2E83" />
              </linearGradient>
            </defs>
            <circle cx="96" cy="96" r="78" fill="none" stroke="url(#pcg-mini)" strokeWidth="16" />
            <path
              d="M40 96 Q60 60 96 60 Q132 60 152 96"
              fill="none"
              stroke="#00E5C9"
              strokeWidth="12"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div>
          <strong>JY Command Hub</strong>
          <span>
            {session.displayName} · {session.role.toUpperCase()} · ctx:{session.companyContext} ·{" "}
            {session.authMode === "mock_prospek_auth" ? "mock auth" : "live auth"}
          </span>
        </div>
      </button>
      <div className="top-actions">
        {(["prospek", "hdj", "blek"] as const).map((c) => (
          <button
            key={c}
            className={`chip ${session.companyContext === c ? "active" : ""}`}
            type="button"
            onClick={() => onCompany(c)}
            title="F3 company_context"
          >
            {c}
          </button>
        ))}
        <button
          className={`chip ${session.role === "jy" ? "active" : ""}`}
          type="button"
          onClick={() => onRole("jy")}
          title="JY sees defence gate + cash DEMO"
        >
          JY
        </button>
        <button
          className={`chip ${session.role === "staff" ? "active" : ""}`}
          type="button"
          onClick={() => onRole("staff")}
          title="Staff omits defence / cash DEMO / JY-only"
        >
          Staff
        </button>
      </div>
    </header>
  );
}

function BottomNav({
  view,
  onNav,
}: {
  view: View;
  onNav: (v: View) => void;
}) {
  if (view === "gate") return null;
  const items: { id: View; label: string }[] = [
    { id: "hub", label: "总览" },
    { id: "prospek", label: "前程" },
    { id: "hdj", label: "HDJ" },
    { id: "internal", label: "内务" },
  ];
  return (
    <nav className="bottom-nav" aria-label="Primary">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          className={view === it.id ? "active" : ""}
          onClick={() => onNav(it.id)}
        >
          {it.label}
        </button>
      ))}
    </nav>
  );
}

function Gate({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState("JY");
  return (
    <div className="gate">
      <div className="gate-card">
        <div className="gate-eyebrow">Group Command</div>
        <div style={{ display: "grid", placeItems: "center", marginBottom: 18 }}>
          <ProspekLogo />
        </div>
        <h1>
          看见全部
          <br />
          公司真相
        </h1>
        <p>
          一个壳、两套真相源：Prospek OS（商业/人事/账）与 HDJ OS（车道/Defence），
          Internal 只读聚合。点门户深入；SoR 挂了显示 stale，不另造账本。
        </p>
        <input
          className="gate-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="你的名字 / Boss 代号"
          aria-label="Operator name"
          onKeyDown={(e) => {
            if (e.key === "Enter" && name.trim()) onEnter(name.trim());
          }}
        />
        <button
          className="btn-primary"
          type="button"
          disabled={!name.trim()}
          onClick={() => onEnter(name.trim())}
        >
          Enter Command Hub
        </button>
        <div className="gate-hint">Mobile-first · Truth before vanity · Staff ≠ JY</div>
      </div>
    </div>
  );
}

function SorHealthStrip({ live }: { live: LiveHealth[] | null }) {
  const rows = SORS.map((s) => {
    const hit = live?.find((l) => l.id === s.id);
    return {
      id: s.id,
      label: s.label,
      health: hit?.health ?? s.health,
      detail: hit?.detail ?? s.healthDetail,
    };
  });
  return (
    <div className="sor-strip" aria-label="Source of truth health">
      {rows.map((s) => (
        <div className="sor-pill" data-health={s.health} key={s.id}>
          <span className="sor-name">{s.label}</span>
          <span className="sor-health">{healthLabel(s.health)}</span>
          <span className="sor-detail">{s.detail}</span>
        </div>
      ))}
    </div>
  );
}

function AttentionBoard({
  session,
  liveItems,
  liveDetail,
  onWrote,
  onRefreshLive,
}: {
  session: HubSession;
  liveItems: AttentionItem[];
  liveDetail: string | null;
  onWrote: (r: WriteResult) => void;
  onRefreshLive: () => void;
}) {
  const role: Role = session.role === "staff" ? "staff" : "jy";
  const items = useMemo(
    () => attentionForRole(role, allAttention(liveItems)),
    [role, liveItems],
  );
  return (
    <section className="attention-board">
      <div className="attention-head">
        <h2>Group Attention</h2>
        <p>聚合待办 · 写代理回 owner SoR · 不另造第三套任务库</p>
        <button className="attn-act" type="button" onClick={onRefreshLive}>
          刷新 live SoR
        </button>
      </div>
      {liveDetail ? <p className="probe-hint">{liveDetail}</p> : null}
      <div className="attention-list">
        {items.map((item) => (
          <AttentionRow key={item.id} item={item} session={session} onWrote={onWrote} />
        ))}
      </div>
    </section>
  );
}

function AttentionRow({
  item,
  session,
  onWrote,
}: {
  item: AttentionItem;
  session: HubSession;
  onWrote: (r: WriteResult) => void;
}) {
  const [busy, setBusy] = useState(false);
  const canAct = item.kind !== "system";

  async function act() {
    if (!canAct) return;
    setBusy(true);
    const action =
      item.kind === "defence"
        ? "defence_unlock"
        : item.kind === "jy_wait"
          ? "approve_quote"
          : "follow_up";
    const result = await writeProxy(session, {
      action,
      owner: item.owner,
      ownerRecordId: item.ownerRecordId,
      title: item.title,
      payload:
        action === "approve_quote" && item.owner === "hdj"
          ? { classified: true, amountJyOnly: 0 }
          : undefined,
    });
    onWrote(result);
    setBusy(false);
  }

  return (
    <div className="attention-row" data-tone={item.tone}>
      <div className="attention-main">
        <div className="attention-title">
          <span className={`owner-chip owner-${item.owner}`}>{item.owner}</span>
          {item.title}
          {!item.verified ? <span className="verify-chip demo">DEMO</span> : null}
          {item.visibility === "jy_only" ? <span className="verify-chip jy">JY</span> : null}
        </div>
        <div className="attention-detail">{item.detail}</div>
        <div className="attention-meta">
          <code>{item.ownerRecordId}</code>
        </div>
      </div>
      {canAct ? (
        <button className="attn-act" type="button" disabled={busy} onClick={() => void act()}>
          {busy ? "…" : "写回 SoR"}
        </button>
      ) : null}
    </div>
  );
}

function DeepLinkPanel({ sor }: { sor: SorEndpoint }) {
  return (
    <div className="deeplink-panel">
      <div className="deeplink-head">
        <strong>SoR 深链</strong>
        <span data-health={sor.health}>{healthLabel(sor.health)}</span>
      </div>
      <p className="deeplink-note">{sor.healthDetail}</p>
      {!sor.osHost ? (
        <div className="callout warn">
          Named OS host 未发布。壳显示 stale / down，不另开 OS 外看板。营销站：{" "}
          {sor.marketingHost ? (
            <a href={sor.marketingHost} target="_blank" rel="noreferrer">
              {sor.marketingHost}
            </a>
          ) : (
            "—"
          )}
          {sor.localDevHint ? (
            <>
              <br />
              Local handbook: <code>{sor.localDevHint}</code>
            </>
          ) : null}
        </div>
      ) : null}
      <div className="deeplink-grid">
        {sor.deepLinks.map((link) => {
          const href = resolveDeepLink(sor, link.path);
          return href ? (
            <a className="deeplink" key={link.label} href={href} target="_blank" rel="noreferrer">
              <span>{link.label}</span>
              <small>{link.note}</small>
            </a>
          ) : (
            <div className="deeplink disabled" key={link.label} title="OS host missing">
              <span>{link.label}</span>
              <small>{link.note} · host missing</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Hub({
  onOpen,
  session,
  leak,
  lastWrite,
  liveHealth,
  liveItems,
  liveDetail,
  ssoDetail,
  prospekIdentity,
  onWrote,
  onProbe,
  onRefreshLive,
}: {
  onOpen: (v: Exclude<View, "gate" | "hub">) => void;
  session: HubSession;
  leak: LeakHarnessResult;
  lastWrite: WriteResult | null;
  liveHealth: LiveHealth[] | null;
  liveItems: AttentionItem[];
  liveDetail: string | null;
  ssoDetail: string | null;
  prospekIdentity: string | null;
  onWrote: (r: WriteResult) => void;
  onProbe: () => void;
  onRefreshLive: () => void;
}) {
  return (
    <div className="hub">
      <div className="hub-hero">
        <div className="eyebrow">Federated shell · two SoRs · one phone</div>
        <h1>Command Hub</h1>
        <p>点进发光门户。读写各回原主；Defence 永不进商业库。</p>
      </div>

      <div className="f0-banner" role="status">
        <strong>F0 · {F0_DECISION.contractEntity}</strong> {F0_DECISION.note}
      </div>

      <div
        className={`leak-banner ${leak.passed ? "pass" : "fail"}`}
        role="status"
      >
        <strong>F3 leak harness</strong> {leak.detail}
      </div>

      {lastWrite ? (
        <div className={`write-banner ${lastWrite.ok ? "pass" : "fail"}`} role="status">
          <strong>F4 write</strong>{" "}
          {lastWrite.ok
            ? `${lastWrite.mode}/${lastWrite.owner} → ${lastWrite.ownerRecordId} · ${lastWrite.echo}`
            : lastWrite.reason}
        </div>
      ) : null}

      {ssoDetail ? (
        <div className="leak-banner pass" role="status">
          <strong>F3 HDJ SSO</strong> {ssoDetail}
        </div>
      ) : null}

      {prospekIdentity ? (
        <div className="leak-banner pass" role="status">
          <strong>F3 Prospek identity</strong> {prospekIdentity}
        </div>
      ) : null}

      <div className="probe-row">
        <button className="attn-act" type="button" onClick={onProbe}>
          Probe SoR health
        </button>
        <span className="probe-hint">F1 bridge · npm run sor:prospek / sor:hdj</span>
      </div>

      <SorHealthStrip live={liveHealth} />

      <div className="portal-grid">
        <button className="portal-card prospek" type="button" onClick={() => onOpen("prospek")}>
          <div className="portal-logo-wrap">
            <ProspekLogo />
          </div>
          <h2>Prospek Cerah</h2>
          <div className="zh">{COMPANIES.prospek.zh} · {COMPANIES.prospek.legal}</div>
          <div className="blurb">
            商业 SoR：带电地块 + 收果机 + 集团人事/账底座。点进门户，深链等 named host。
          </div>
          <div className="portal-meta">
            <span className="tag live">SoR</span>
            <span className="tag">DC Land</span>
            <span className="tag">Harvester</span>
          </div>
          <div className="enter-hint">Enter portal →</div>
        </button>

        <button className="portal-card hdj" type="button" onClick={() => onOpen("hdj")}>
          <div className="portal-logo-wrap">
            <div className="hdj-mark">HDJ</div>
          </div>
          <h2>HDJ Drone</h2>
          <div className="zh">{COMPANIES.hdj.zh} · {COMPANIES.hdj.legal}</div>
          <div className="blurb">
            作战 SoR：七车道 + Defence ACL。OS 挂了显示 DOWN，不把民用看板做成永久真相。
          </div>
          <div className="portal-meta">
            <span className="tag amber">7 lanes</span>
            <span className="tag">Defence ACL</span>
            <span className="tag">omit Staff</span>
          </div>
          <div className="enter-hint">Enter portal →</div>
        </button>

        <button className="portal-card internal" type="button" onClick={() => onOpen("internal")}>
          <div className="portal-logo-wrap">
            <div className="internal-mark">IN</div>
          </div>
          <h2>Internal</h2>
          <div className="zh">人事 · 财务 · 集团制度 · {COMPANIES.blek.short}</div>
          <div className="blurb">
            只读聚合：CEO OS 花名册 + HR 按 F0 mixed 分桶 + 未来 Accounting API。
          </div>
          <div className="portal-meta">
            <span className="tag copper">HR</span>
            <span className="tag">Cash</span>
            <span className="tag">aggregate</span>
          </div>
          <div className="enter-hint">Enter portal →</div>
        </button>
      </div>

      <AttentionBoard
        session={session}
        liveItems={liveItems}
        liveDetail={liveDetail}
        onWrote={onWrote}
        onRefreshLive={onRefreshLive}
      />

      <div className="pulse-strip">
        {HUB_PULSE.map((p) => (
          <div className="pulse-card" data-tone={p.tone} key={p.id}>
            <div className="label">
              {p.label} · {p.zh}
              <span className="verify-chip demo">DEMO</span>
            </div>
            <div className="value">{p.value}</div>
            <div className="detail">{p.detail}</div>
          </div>
        ))}
      </div>

      <div className="paused-shelf">
        <div className="paused-label">暂停架 · 结构已核实</div>
        <div className="paused-chips">
          <span className="tag">火宝 Firebot</span>
          <span className="tag">关爱机器人 Care robots</span>
          <span className="tag">无书面重启不进管线</span>
        </div>
      </div>

      <details className="build-details">
        <summary>融合阶段 F0 → F5 · 身份/写代理契约</summary>
        <div className="phase-grid">
          {FUSION_PHASES.map((ph) => (
            <div className="phase" key={ph.id} data-status={ph.status}>
              <div className="id">
                {ph.id} · {ph.status}
              </div>
              <h4>{ph.title}</h4>
              <ul>
                {ph.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="contract-block">
          <h4>F1 probe</h4>
          <p>{F1_PROBE.acceptance}</p>
          <ul>
            {F1_PROBE.results.map((r) => (
              <li key={r.target}>
                <code>{r.target}</code> — {r.outcome}. {r.note}
              </li>
            ))}
          </ul>
          <h4>F3 identity</h4>
          <p>
            Auth={F3_IDENTITY.authOwner} · roles={F3_IDENTITY.roles.join("|")} · company_context=
            {F3_IDENTITY.companyContexts.join("|")} · {F3_IDENTITY.rule}
          </p>
          <h4>F4 write proxy</h4>
          <p>{F4_WRITE_PROXY.rule}</p>
          <p>Forbidden: {F4_WRITE_PROXY.forbidden.join(", ")}</p>
        </div>
      </details>
    </div>
  );
}

function ProspekPortal() {
  const [tab, setTab] = useState<ProspekTab>("overview");
  const sor = SORS.find((s) => s.id === "prospek")!;
  return (
    <div className="portal-page">
      <div className="portal-header">
        <div>
          <h1>Prospek Cerah</h1>
          <div className="sub">
            商业 SoR · 两条在做产线：带电地块（不做机房运营）与收果机。火宝/关爱机器人已暂停。
          </div>
          <div className="legal-line">
            {COMPANIES.prospek.legal} · {COMPANIES.prospek.reg}
          </div>
        </div>
        <ProspekLogo />
      </div>

      <DeepLinkPanel sor={sor} />

      <div className="tabs">
        {(
          [
            ["overview", "总览"],
            ["dc", "数据中心用地"],
            ["harvester", "收果机"],
            ["team", "团队"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab ${tab === id ? "active pc" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="callout">
            定位：做「带电地块」前端开发商——找地、改契、供电/水务、审批，再卖或合资给运营商。钱在改地与通电，不在盖楼。
          </div>
          <div className="grid-3" style={{ marginBottom: 16 }}>
            {PROSPEK_LINES.map((line) => (
              <div className="panel" key={line.id}>
                <h3>
                  {line.zh}
                  <span className={`badge ${line.status === "Active" ? "active" : "paused"}`}>
                    {line.status}
                  </span>
                </h3>
                <div className="caption">{line.name}</div>
                <p style={{ fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>{line.mission}</p>
                <div className="meta" style={{ fontSize: 12, color: "var(--muted)" }}>
                  Stage: {line.stage}
                  <br />
                  Next: {line.next}
                </div>
              </div>
            ))}
          </div>
          <div className="panel">
            <div className="demo-flag">DEMO · illustrative counts</div>
            <h3>收果机漏斗</h3>
            <div className="caption">Source: prototype seed · not live Prospek OS</div>
            <BarChart
              categories={HARVESTER_FUNNEL_DEMO.categories}
              series={HARVESTER_FUNNEL_DEMO.series}
              colors={["#00E5C9"]}
            />
          </div>
        </>
      )}

      {tab === "dc" && (
        <div className="grid-2">
          <div className="panel">
            <div className="demo-flag">DEMO · land pipeline sketch</div>
            <h3>地块推进阶梯</h3>
            <div className="caption">候选 → 预咨询 → 尽调 → 锁地 → 改契供电 → 运营商 LOI</div>
            <BarChart
              categories={DC_PIPELINE_DEMO.categories}
              series={DC_PIPELINE_DEMO.series}
              colors={["#0077B6"]}
            />
          </div>
          <div className="panel">
            <h3>30 天必做</h3>
            <div className="caption">From verified roadmap · 以会谈纪要为准</div>
            <div className="list">
              {[
                "资方：金额 / 条件 / 期望回报 → 一页摘要",
                "MIMOS：角色书面确认（土地？技术？租户？）",
                "律师 + 注册地产代理合作方式",
                "Hanif：合格地块评分表 v1",
                "Papu：地块与客户跟踪表",
                "Liong：10–20 块候选地清单",
              ].map((t) => (
                <div className="list-item" key={t}>
                  <div className="title">{t}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "harvester" && (
        <>
          <div className="callout">
            成交只计「核实收款」。无证据不得报已成交。方案结构：需求、范围、资源、交期、价格区间——不齐不发 Hanif。
          </div>
          <div className="stat-row">
            <div className="stat">
              <div className="k">线索资格线</div>
              <div className="v">≥3</div>
              <div className="s">建议项达标才长跟 · 待 JY 定</div>
            </div>
            <div className="stat">
              <div className="k">可行性时限</div>
              <div className="v">2d</div>
              <div className="s">Hanif 书面结论 · 建议起点</div>
            </div>
            <div className="stat">
              <div className="k">售后回访</div>
              <div className="v">7d</div>
              <div className="s">交付后建议窗口 · 待 JY 定</div>
            </div>
          </div>
          <div className="panel">
            <div className="demo-flag">DEMO</div>
            <h3>销售漏斗</h3>
            <BarChart
              categories={HARVESTER_FUNNEL_DEMO.categories}
              series={HARVESTER_FUNNEL_DEMO.series}
              colors={["#00B8A9"]}
            />
          </div>
        </>
      )}

      {tab === "team" && (
        <div className="grid-3">
          {PROSPEK_TEAM.map((p) => (
            <div className="panel" key={p.name}>
              <h3>{p.name}</h3>
              <div className="caption">{p.role}</div>
              <p style={{ fontSize: 14, lineHeight: 1.5 }}>{p.focus}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HdjPortal({ role }: { role: Role }) {
  const [tab, setTab] = useState<HdjTab>("overview");
  const [lane, setLane] = useState(HDJ_LANES[0].id);
  const sor = SORS.find((s) => s.id === "hdj")!;
  const lanes = useMemo(
    () => (role === "staff" ? HDJ_LANES.filter((l) => l.id !== "defence") : HDJ_LANES),
    [role],
  );
  const active = useMemo(
    () => lanes.find((l) => l.id === lane) ?? lanes[0],
    [lane, lanes],
  );
  const tabs =
    role === "staff"
      ? ([["overview", "总览"], ["lanes", "七车道"], ["projects", "项目焦点"]] as const)
      : ([["overview", "总览"], ["lanes", "七车道"], ["projects", "项目焦点"], ["defence", "军用闸门"]] as const);

  useEffect(() => {
    if (role === "staff" && tab === "defence") setTab("overview");
    if (role === "staff" && lane === "defence") setLane("command");
  }, [role, tab, lane]);

  return (
    <div className="portal-page">
      <div className="portal-header">
        <div>
          <h1>HDJ Command</h1>
          <div className="sub">
            作战 SoR · 工业清洗优先 · Staff 永远看不到 JY-only 与军用明文。
          </div>
          <div className="legal-line">
            {COMPANIES.hdj.legal} · {COMPANIES.hdj.reg} · {COMPANIES.hdj.email}
          </div>
        </div>
        <div className="hdj-mark" style={{ width: 88, height: 88, fontSize: 24 }}>
          HDJ
        </div>
      </div>

      <DeepLinkPanel sor={sor} />

      {role === "staff" ? (
        <div className="callout warn">Staff 视图：Defence 车道与军用闸门已从响应中省略（API omit · 不发送再隐藏）。</div>
      ) : null}

      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab ${tab === id ? "active hdj" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid-2">
          <div className="panel">
            <div className="demo-flag">DEMO · lane open items</div>
            <h3>车道负荷</h3>
            <div className="caption">开放项 vs 待 JY · prototype seed</div>
            <BarChart
              categories={HDJ_LANE_LOAD_DEMO.categories}
              series={HDJ_LANE_LOAD_DEMO.series}
              colors={["#38BDF8", "#F5A524"]}
            />
          </div>
          <div className="panel">
            <h3>当下焦点</h3>
            <div className="caption">Verified workstreams · 进度以已核实为准</div>
            <div className="list">
              {HDJ_FOCUS.map((f) => (
                <div className="list-item" key={f.name}>
                  <div className="title">
                    {f.name}
                    <span className={`badge ${f.status === "Priority" ? "priority" : "active"}`}>
                      {f.status}
                    </span>
                  </div>
                  <div className="meta">{f.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "lanes" && (
        <>
          <div className="lane-grid" style={{ marginBottom: 16 }}>
            {lanes.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`lane ${lane === l.id ? "active" : ""}`}
                onClick={() => setLane(l.id)}
              >
                <div className="zh">{l.zh}</div>
                <div className="en">{l.en}</div>
                <div className="kpi">{l.kpi}</div>
              </button>
            ))}
          </div>
          <div className="panel">
            <h3>
              {active.zh} · {active.en}
            </h3>
            <div className="caption">KPI: {active.kpi}</div>
            <div className="callout hdj">
              {active.id === "defence"
                ? "军用车道神圣：grant 解锁、分类、Staff 脱敏、字节级 ACL。新建任何部门表面必须继承闸门。"
                : active.id === "leads"
                  ? "七关验证：公开合法来源 + 人工粘贴。禁止编造电话邮箱。验证要变成动作，不只是徽章。"
                  : active.id === "quote"
                    ? "报价真相原则：Staff 永远看不到 JY-only 数字。先做 builder + 版本轨迹。"
                    : "一真相板：到期、卡点、值得 JY 时间的事。不要聊天墙。"}
            </div>
          </div>
        </>
      )}

      {tab === "projects" && (
        <div className="panel">
          <h3>项目协调节奏</h3>
          <div className="caption">Hanif 主责 · 协调助理日更 · 周五只报已核实</div>
          <div className="list">
            {[
              "每日：日程 / 文件 / 对接记录只写已核对状态",
              "卡点当天升级 Hanif，禁止自行对外许诺进度",
              "优先工业清洗；测绘货运不写成已完成除非核实",
              "Drive 已有：Saudi LOI、Kuwait 补充协议、NDA、公司 Profile",
            ].map((t) => (
              <div className="list-item" key={t}>
                <div className="title">{t}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "defence" && role === "jy" && (
        <div className="panel">
          <div className="callout warn">
            Staff leak 目标 = 0。国家/剧场 token、金额、敏感附件默认对 Staff 404。本原型不展示任何真实军用细节。
          </div>
          <div className="stat-row">
            <div className="stat">
              <div className="k">Allowed Staff leaks</div>
              <div className="v" style={{ color: "var(--danger)" }}>
                0
              </div>
            </div>
            <div className="stat">
              <div className="k">Unlock path</div>
              <div className="v" style={{ fontSize: 22 }}>
                JY only
              </div>
            </div>
            <div className="stat">
              <div className="k">Redaction</div>
              <div className="v" style={{ fontSize: 22 }}>
                Hard
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InternalPortal({ role }: { role: Role }) {
  const [tab, setTab] = useState<InternalTab>("overview");
  const sor = SORS.find((s) => s.id === "internal")!;
  const tabs =
    role === "staff"
      ? ([["overview", "总览"], ["people", "人事"], ["system", "制度地图"]] as const)
      : ([["overview", "总览"], ["people", "人事"], ["finance", "财务"], ["system", "制度地图"]] as const);

  useEffect(() => {
    if (role === "staff" && tab === "finance") setTab("overview");
  }, [role, tab]);

  return (
    <div className="portal-page">
      <div className="portal-header">
        <div>
          <h1>Internal</h1>
          <div className="sub">
            只读聚合层：人、钱、制度目录。人事主档按 F0 mixed（Prospek / HDJ / Blek）。账源候选 Bukku /
            主控表。含 {COMPANIES.blek.short} 编制。
          </div>
          <div className="legal-line">
            Shared address · {COMPANIES.prospek.address}
          </div>
        </div>
        <div className="internal-mark" style={{ width: 88, height: 88 }}>
          IN
        </div>
      </div>

      <DeepLinkPanel sor={sor} />

      {role === "staff" ? (
        <div className="callout warn">Staff 视图：财务 DEMO 与利润分享字段已省略。</div>
      ) : null}

      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab ${tab === id ? "active inn" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="callout inn">
            Internal = 只读聚合。CEO OS STAFF MASTER 已同步（{CEO_OS_SYNC.syncedAtMyt}）；TASK MASTER /
            APPROVAL QUEUE 当时为空；派工注意力来自 Task Assignment DB。利润分享只在核实利润之后。
          </div>
          <div className="grid-3">
            <div className="panel">
              <h3>Core · JY line</h3>
              <div className="caption">
                {LIVE_STAFF.filter((s) => !s.dept.includes("BLEK")).length} active in CEO OS
              </div>
              <div className="v" style={{ fontFamily: "var(--font-display)", fontSize: 42 }}>
                {LIVE_STAFF.filter((s) => !s.dept.includes("BLEK")).length}
              </div>
            </div>
            <div className="panel">
              <h3>Blek F&B</h3>
              <div className="caption">{COMPANIES.blek.legal}</div>
              <div className="v" style={{ fontFamily: "var(--font-display)", fontSize: 42 }}>
                {LIVE_STAFF.filter((s) => s.dept.includes("BLEK")).length}
              </div>
            </div>
            <div className="panel">
              <h3>Drive folders</h3>
              <div className="caption">PCT 00–09 index</div>
              <div className="v" style={{ fontFamily: "var(--font-display)", fontSize: 42 }}>
                10
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "people" && (
        <div className="panel">
          <h3>CEO OS STAFF MASTER</h3>
          <div className="caption">
            Live sheet sync · WhatsApp redacted · HR owner = F0 mixed · {CEO_OS_SYNC.syncedAtMyt}
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Dept</th>
                <th>Reports</th>
                <th>HR owner</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_STAFF.map((s) => (
                <tr key={s.name}>
                  <td>{s.name}</td>
                  <td>{s.position}</td>
                  <td>{s.dept}</td>
                  <td>{s.reports}</td>
                  <td>
                    <span className={`owner-chip owner-${hrOwnerForPerson(s)}`}>
                      {hrOwnerForPerson(s)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "finance" && role === "jy" && (
        <div className="panel">
          <div className="demo-flag">DEMO · replace with real 13-week cash from folder 06 / Bukku</div>
          <h3>13-week cash sketch</h3>
          <div className="caption">In vs Out · RM thousands · illustrative only · 利润分享 P0 不计算</div>
          <LineChart
            categories={CASH_13W_DEMO.categories}
            series={CASH_13W_DEMO.series}
            colors={["#7A9E7E", "#C4784A"]}
          />
          <div className="callout warn" style={{ marginTop: 16 }}>
            真实应收、到账、分账与项目毛利应来自「06_财务与收款」主控表 / accounting 系统——本页不发明数字。基金余额在 Prospek OS，P0 不显示。
          </div>
        </div>
      )}

      {tab === "system" && (
        <div className="panel">
          <h3>集团文件夹地图</h3>
          <div className="caption">From PCT SOP index v3.0 · PENDING APPROVAL</div>
          <div className="folder-grid">
            {GROUP_FOLDERS.map((f) => (
              <div className="folder" key={f.code}>
                <div className="code">{f.code}</div>
                <div>{f.name}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const existing = loadSession();
  const [view, setView] = useState<View>(existing ? "hub" : "gate");
  const [session, setSession] = useState<HubSession | null>(() => existing);
  const [leak, setLeak] = useState<LeakHarnessResult>(() => runLeakHarness());
  const [lastWrite, setLastWrite] = useState<WriteResult | null>(
    () => listWriteLog()[0] ?? null,
  );
  const [liveHealth, setLiveHealth] = useState<LiveHealth[] | null>(null);
  const [ssoDetail, setSsoDetail] = useState<string | null>(null);
  const [prospekIdentity, setProspekIdentity] = useState<string | null>(null);
  const [liveItems, setLiveItems] = useState<AttentionItem[]>([]);
  const [liveDetail, setLiveDetail] = useState<string | null>(null);

  function refreshLiveFederation(s?: HubSession | null) {
    void probeSorHealth().then(setLiveHealth);
    void pullLiveSorTasks().then((r) => {
      setLiveItems(r.items);
      setLiveDetail(r.detail);
      setLeak(runLeakHarness(allAttention(r.items)));
    });
    if (s) {
      void ensureHdjSso(s).then((r) => setSsoDetail(r.detail));
      void ensureProspekIdentity(s).then((r) => setProspekIdentity(r.detail));
    }
  }

  useEffect(() => {
    seedMockIfEmpty();
    setLeak(runLeakHarness());
    const s = loadSession();
    refreshLiveFederation(s);
  }, []);

  const atmosphere =
    view === "prospek" ? "prospek" : view === "hdj" ? "hdj" : view === "internal" ? "internal" : "hub";

  const role: Role = session?.role === "staff" ? "staff" : "jy";

  function handleWrote(r: WriteResult) {
    setLastWrite(r);
    setLeak(runLeakHarness());
  }

  return (
    <div className="app-shell">
      <div className="atmosphere" data-portal={atmosphere} />
      <div className="noise" />
      {session ? (
        <TopBar
          view={view}
          session={session}
          onNav={(v) => setView(v)}
          onRole={(r) => {
            const next = updateSession({
              role: r,
              defenceGrant: r === "jy",
            });
            if (next) setSession(next);
            setLeak(runLeakHarness());
          }}
          onCompany={(c) => {
            const next = updateSession({ companyContext: c });
            if (next) {
              setSession(next);
              if (c === "hdj") void ensureHdjSso(next).then((r) => setSsoDetail(r.detail));
            }
          }}
        />
      ) : null}
      {view !== "gate" ? <DemoBanner /> : null}
      {view === "gate" && (
        <Gate
          onEnter={(name) => {
            const s = createSession({ displayName: name, role: "jy", companyContext: "prospek" });
            seedMockIfEmpty();
            setSession(s);
            setLeak(runLeakHarness());
            setView("hub");
            refreshLiveFederation(s);
          }}
        />
      )}
      {view === "hub" && session && (
        <Hub
          onOpen={setView}
          session={session}
          leak={leak}
          lastWrite={lastWrite}
          liveHealth={liveHealth}
          liveItems={liveItems}
          liveDetail={liveDetail}
          ssoDetail={ssoDetail}
          prospekIdentity={prospekIdentity}
          onWrote={(r) => {
            handleWrote(r);
            refreshLiveFederation(session);
          }}
          onProbe={() => refreshLiveFederation(session)}
          onRefreshLive={() => refreshLiveFederation(session)}
        />
      )}
      {view === "prospek" && <ProspekPortal />}
      {view === "hdj" && <HdjPortal role={role} />}
      {view === "internal" && <InternalPortal role={role} />}
      <BottomNav view={view} onNav={setView} />
    </div>
  );
}
