/** Demo / illustrative data for P0 prototype.
 *  Metrics marked DEMO are not verified live figures.
 *  Structural facts (legal names, lines of business, team roles) come from
 *  verified Drive letterheads, CEO OS, and prior JY planning canvases.
 */

export const COMPANIES = {
  prospek: {
    legal: "PROSPEK CERAH INOVASI IT SDN. BHD.",
    reg: "202401008032 (1553882-V)",
    short: "Prospek Cerah",
    zh: "前景灿烂",
    address: "NO.1, JALAN NADCHATIRAM 1, TAMAN TAYNTON VIEW, 56000, KUALA LUMPUR",
  },
  hdj: {
    legal: "HDJ DRONE TECHNOLOGY MALAYSIA SDN. BHD.",
    reg: "202401035283 (1581130-W)",
    short: "HDJ",
    zh: "无人机",
    email: "JYCHUA@HDJUAV.COM",
    address: "NO.1, JALAN NADCHATIRAM 1, TAMAN TAYNTON VIEW, 56000, KUALA LUMPUR",
  },
  blek: {
    legal: "BLEK F&B SDN BHD",
    reg: "202201031817 (1477514-K)",
    short: "Burger Blek",
    zh: "餐饮",
    mobile: "+6011 1128 6178",
    landline: "+603 3194 5708",
    address: "NO.1, JALAN NADCHATIRAM 1, TAMAN TAYNTON VIEW, 56000, KUALA LUMPUR",
  },
} as const;

export const HUB_PULSE = [
  {
    id: "jy-wait",
    label: "Waiting JY",
    zh: "待你拍板",
    value: 3,
    tone: "warn" as const,
    detail: "报价条件 · MIMOS 会谈范围 · 资方条款",
  },
  {
    id: "overdue",
    label: "Overdue follow-ups",
    zh: "逾期跟进",
    value: 5,
    tone: "danger" as const,
    detail: "Liong 管线 · HDJ 协调节点",
  },
  {
    id: "active",
    label: "Active workstreams",
    zh: "在途工作流",
    value: 12,
    tone: "ok" as const,
    detail: "DC 地块 · 收果机 · 清洗无人机 · IIUM",
  },
  {
    id: "defence",
    label: "Defence locked",
    zh: "军用已锁",
    value: 1,
    tone: "info" as const,
    detail: "Staff 默认不可见 · 仅 JY unlock",
  },
];

export const PROSPEK_LINES = [
  {
    id: "dc",
    name: "Powered Land · Data Centre",
    zh: "带电地块 · 数据中心",
    status: "Active",
    mission: "找地、改地契、TNB/水务、审批 → 卖或合资给运营商。不自建机房。",
    stage: "30-day setup",
    next: "资方条件一页纸 · MIMOS 会谈纪要 · 地块评分表 v1",
  },
  {
    id: "harvester",
    name: "Palm Fruit Harvester",
    zh: "棕榈收果机",
    status: "Active",
    mission: "产品销售：线索 → 跟进 → 方案 → 核实付款 → 交付。",
    stage: "Pipeline live",
    next: "合格线索入库 · 可行性 2 日回复 · 售后回访",
  },
  {
    id: "paused",
    name: "Firebot / Care Robot",
    zh: "火宝 / 关爱机器人",
    status: "Paused",
    mission: "已暂停，不进线索与排期，除非 JY 书面重启。",
    stage: "Frozen",
    next: "—",
  },
];

/** DEMO — illustrative pipeline stages, not live CRM counts */
export const DC_PIPELINE_DEMO = {
  categories: ["候选地", "预咨询", "尽调", "期权/锁地", "改契供电", "运营商LOI"],
  series: [{ name: "地块数 (DEMO)", data: [14, 6, 3, 1, 0, 0] }],
};

export const HARVESTER_FUNNEL_DEMO = {
  categories: ["线索", "合格入库", "跟进中", "方案", "待 JY 批价", "核实收款"],
  series: [{ name: "单数 (DEMO)", data: [28, 12, 9, 4, 2, 0] }],
};

export const PROSPEK_TEAM = [
  { name: "Hanif", role: "产品 + HDJ 项目", focus: "可行性 · 收果机/DC 能力 · 进口/IIUM" },
  { name: "Papu", role: "系统 / AI 代理", focus: "Prospek OS · 代理健康 · 变更日志" },
  { name: "Liong", role: "项目 / 客户推进", focus: "线索筛选 · 跟进 · 核实成交" },
];

export const HDJ_LANES = [
  { id: "command", zh: "总控", en: "Command", kpi: "Due≤24h · JY wait age" },
  { id: "leads", zh: "线索", en: "Lead Radar", kpi: "% verified · false-lead rate" },
  { id: "design", zh: "方案", en: "Proposal Studio", kpi: "Send-ready rate" },
  { id: "airframe", zh: "机型", en: "Airframe", kpi: "Spec completeness" },
  { id: "quote", zh: "报价", en: "Quotation Forge", kpi: "Win rate · Staff leak=0" },
  { id: "ops", zh: "计划", en: "Plan & Remind", kpi: "Overdue count" },
  { id: "defence", zh: "军用", en: "Defence Gate", kpi: "0 Staff leaks" },
];

export const HDJ_FOCUS = [
  { name: "工业清洗无人机", status: "Priority", note: "现阶段主抓" },
  { name: "测绘 / 货运", status: "Related", note: "相关能力，不虚报进度" },
  { name: "进口 + IIUM", status: "Active", note: "Hanif 主责 · 协调助理配合" },
  { name: "Saudi / Kuwait 文件流", status: "Active", note: "LOI / NDA / 补充协议在 Drive" },
];

/** DEMO — weekly ops load by lane */
export const HDJ_LANE_LOAD_DEMO = {
  categories: ["总控", "线索", "方案", "机型", "报价", "计划", "军用"],
  series: [
    { name: "开放项 (DEMO)", data: [4, 7, 3, 2, 1, 6, 1] },
    { name: "待 JY (DEMO)", data: [2, 0, 1, 0, 1, 1, 1] },
  ],
};

export const INTERNAL_STAFF_CORE = [
  { name: "HANIF", position: "TECHNICAL EXECUTIVE", dept: "TECHNICAL / MAPPING", reports: "JY", status: "ACTIVE" },
  { name: "SHERMYN", position: "SYSTEM PLANNER", dept: "CEO OFFICE", reports: "JY", status: "ACTIVE" },
  { name: "KF", position: "BUSINESS DEVELOPMENT", dept: "BD", reports: "JY", status: "ACTIVE" },
  { name: "DRIVER", position: "LOGISTICS ASSISTANT", dept: "OPERATIONS", reports: "JY", status: "ACTIVE" },
];

export const INTERNAL_STAFF_BLEK = [
  { name: "ARCEL", position: "CK CREW / SUPERVISOR", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
  { name: "PAPPU", position: "STOCK INCHARGE", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
  { name: "NAZRUL", position: "EVENT INCHARGE", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
  { name: "SAJJAD", position: "EVENT CREW", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
  { name: "ALFIAN", position: "DRIVER + EVENT", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
  { name: "TIRU", position: "DRIVER + EVENT", dept: "BURGER BLEK F&B", reports: "ZQ", status: "ACTIVE" },
];

/** DEMO — 13-week cash sketch placeholders */
export const CASH_13W_DEMO = {
  categories: ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11", "W12", "W13"],
  series: [
    { name: "In (DEMO RM k)", data: [40, 25, 60, 30, 45, 20, 80, 35, 50, 28, 70, 40, 55] },
    { name: "Out (DEMO RM k)", data: [35, 38, 42, 40, 36, 44, 50, 39, 41, 37, 48, 42, 45] },
  ],
};

export const GROUP_FOLDERS = [
  { code: "00", name: "公司总控与SOP" },
  { code: "01", name: "品牌与营销" },
  { code: "02", name: "销售与CRM" },
  { code: "03", name: "方案与报价" },
  { code: "04", name: "合同与法务" },
  { code: "05", name: "项目交付与验收" },
  { code: "06", name: "财务与收款" },
  { code: "07", name: "技术伙伴与供应链" },
  { code: "08", name: "客户成功与案例" },
  { code: "09", name: "PDF手册与批准版本" },
];

/** @deprecated Prefer FUSION_PHASES from ./federation — kept for portal copy fallback */
export const BUILD_PHASES = [
  {
    id: "F0–F2",
    title: "壳联邦（进行中）",
    items: ["一个老板入口", "两套 SoR", "Attention 聚合 · 不并库"],
  },
  {
    id: "F3–F4",
    title: "身份 + 写代理",
    items: ["Prospek Auth SSO", "company_context", "写入回各自 OS"],
  },
  {
    id: "F5",
    title: "可选深合并",
    items: ["Defence 隔离证明后才谈", "默认不做"],
  },
];
