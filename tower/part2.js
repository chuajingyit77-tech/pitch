(() => {
'use strict';

// ---------------------------------------------------------------- basics
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DAY = 864e5;
const num = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };

const VIEWS = ['today', 'board', 'money', 'prod', 'jobs', 'catalog', 'ready', 'crew'];

const S = {
  lang: LS.get('tower-lang', 'zh'),
  view: 'today',
  mode: 'loading',          // loading | db | local
  ready: false, stale: false,
  isOwner: false, canWrite: true, uid: null, hasAI: false,
  deals: [], prod: [], jobs: [], catalog: [], readyItems: {}, decisions: {},
  settings: { company: 'HDJ Drone Technology', cur: 'RM', depPct: 50, depDays: 7, balDays: 14, validDays: 14, followDays: 3, partner: '', params: {} },
  filter: { board: 'all', ended: 'open' },
  sheet: null,
};
let sample = null;

const L = (zh, en) => (S.lang === 'zh' ? zh : en);
const money = n => `${S.settings.cur || 'RM'} ${(Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const pad = n => String(n).padStart(2, '0');
const fmtDate = ts => { if (!ts) return ''; const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const md = ts => { if (!ts) return ''; const d = new Date(ts); return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtTime = ts => { if (!ts) return ''; const d = new Date(ts); return `${md(ts)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dayStart = (ts = Date.now()) => new Date(ts).setHours(0, 0, 0, 0);
const dateTs = v => (v ? new Date(v + 'T00:00:00').getTime() : 0);
function dueText(ts) {
  const n = Math.round((dayStart(ts) - dayStart()) / DAY);
  if (n < 0) return L(`过期 ${-n} 天`, `${-n} d overdue`);
  if (n === 0) return L('今天到期', 'due today');
  return L(`还有 ${n} 天`, `in ${n} d`);
}
const who = () => S.uid || 'me';

// ---------------------------------------------------------------- the store
// Two backends behind one small surface: the artifact's shared database, or
// this browser's own storage when the page is opened where no database answers.
const Store = (() => {
  let db = null, local = null;
  const watchers = [];
  const split = p => { const i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const fire = coll => { for (const w of watchers) if (w.coll === coll) w.run(); };
  const keep = () => LS.set('tower-local', local);
  return {
    mode: 'loading',
    start(d) { if (d) { db = d; this.mode = 'db'; } else { local = LS.get('tower-local', {}); this.mode = 'local'; } },
    watch(coll, opts, cb, onErr) {
      if (db) {
        let q = db.collection(coll);
        if (opts.orderBy) q = q.orderBy(opts.orderBy, opts.dir || 'asc');
        if (opts.limit) q = q.limit(opts.limit);
        return q.onSnapshot(snap => cb(snap.docs.map(d => ({ ...d.data(), id: d.id }))), e => onErr && onErr(e));
      }
      const w = {
        coll,
        run() {
          let rows = Object.entries(local[coll] || {}).map(([id, v]) => ({ ...clone(v), id }));
          if (opts.orderBy) {
            const k = opts.orderBy, s = opts.dir === 'desc' ? -1 : 1;
            rows.sort((a, b) => ((a[k] ?? 0) < (b[k] ?? 0) ? -s : (a[k] ?? 0) > (b[k] ?? 0) ? s : 0));
          }
          if (opts.limit) rows = rows.slice(0, opts.limit);
          cb(rows);
        },
      };
      watchers.push(w);
      setTimeout(() => w.run(), 0);
      return () => {};
    },
    async set(path, data) {
      if (db) return db.doc(path).set(clone(data));
      const [c, id] = split(path); (local[c] ||= {})[id] = clone(data); keep(); fire(c);
    },
    async update(path, data) {
      if (db) return db.doc(path).update(clone(data));
      const [c, id] = split(path);
      if (!local[c]?.[id]) throw { code: 'invalid_argument' };
      Object.assign(local[c][id], clone(data)); keep(); fire(c);
    },
    async del(path) {
      if (db) return db.doc(path).delete();
      const [c, id] = split(path); if (local[c]) { delete local[c][id]; keep(); fire(c); }
    },
  };
})();

function errText(e) {
  const c = e && e.code;
  if (c === 'invalid_argument' || c === 'permission_denied') return L('存不进去：你可能没有这一项的修改权限。', 'Could not save: you may not have permission to change this.');
  if (c === 'quota_exceeded') return L('数据库满了，请先清掉旧记录。', 'The database is full. Clear old records first.');
  if (c === 'resource_exhausted') return L('操作太频繁，过几秒再试。', 'Too many requests. Try again in a few seconds.');
  if (c === 'revoked' || c === 'not_granted') return L('这个页面的数据权限被收回了，请重新打开。', 'Data access was withdrawn. Reopen the page.');
  return L('暂时连不上，请再试一次。', 'Could not reach the data. Please try again.');
}

// ---------------------------------------------------------------- house rules
const LINES = {
  clean: { code: 'CLN', n: ['清洗', 'Cleaning'] },
  cargo: { code: 'CGO', n: ['载重', 'Heavy-lift'] },
  agri: { code: 'AGR', n: ['农业', 'Agriculture'] },
  fire: { code: 'FIR', n: ['消防', 'Firefighting'] },
};
const KINDS = { svc: ['服务', 'Service'], sale: ['卖机器', 'Machine sale'] };
const STAGES = { inq: ['询盘', 'Inquiry'], quo: ['已报价', 'Quoted'], won: ['等定金', 'Awaiting deposit'], run: ['履约中', 'In delivery'], dlv: ['待尾款', 'Balance due'], closed: ['收齐', 'Paid in full'], lost: ['丢单', 'Lost'] };
const SRC = { lead: ['Lead Engine 名单', 'Lead Engine list'], inb: ['客户自己找来', 'Inbound'], ref: ['朋友介绍', 'Referral'], tender: ['招标', 'Tender'], other: ['其他', 'Other'] };
const YN = { y: ['有', 'Yes'], n: ['没有', 'No'] };
// What each line has to ask before a quote means anything: [key, zh, en, type, options]
const INTAKE = {
  clean: [['height', '楼高（米）', 'Height (m)', 'n'], ['area', '要洗的面积（平方米）', 'Area to clean (m²)', 'n'],
    ['surface', '洗什么', 'Surface', 'o', { glass: ['玻璃幕墙', 'Glass facade'], wall: ['外墙', 'Wall'], pv: ['光伏板', 'Solar panels'], roof: ['屋顶', 'Roof'] }],
    ['water', '现场有水源', 'Water on site', 'yn'], ['crowd', '下面有人流', 'People below', 'yn']],
  cargo: [['weight', '单件最重（公斤）', 'Heaviest single item (kg)', 'n'], ['load', '一共要运（公斤）', 'Total load (kg)', 'n'],
    ['dist', '距离（米）', 'Distance (m)', 'n'], ['climb', '高差（米）', 'Climb (m)', 'n']],
  agri: [['area', '面积（公顷）', 'Area (ha)', 'n'], ['crop', '作物', 'Crop', 't'], ['chem', '喷什么', 'Product to spray', 't'],
    ['terrain', '地形', 'Terrain', 'o', { flat: ['平地', 'Flat'], hill: ['山坡', 'Hilly'], wet: ['水田', 'Paddy'] }]],
  fire: [['site', '场地类型', 'Site type', 't'], ['ert', '有自己的应急队', 'Own emergency team', 'yn'],
    ['use', '用途', 'Use', 'o', { scout: ['热成像侦察', 'Thermal scouting'], watch: ['旱季火情巡查', 'Dry-season fire watch'], demo: ['现场演示', 'Site demonstration'] }]],
};
const JKINDS = { demo: ['演示', 'Demonstration'], pilot: ['收费试点', 'Paid pilot'], job: ['正式作业', 'Job'] };
const CHECKS = {
  pilot: ['飞手证照有效', 'Pilot certificate valid'],
  caam: ['这次作业的 CAAM 批准已到手', 'CAAM approval for this flight in hand'],
  ins: ['保险有效', 'Insurance in force'],
  site: ['现场看过，作业区已划好', 'Site surveyed, work zone marked'],
  acft: ['飞机和电池检查过', 'Aircraft and batteries checked'],
  wx: ['当天天气适合', 'Weather suitable on the day'],
  client: ['客户现场负责人已确认', 'Client site contact confirmed'],
};
const NCHK = Object.keys(CHECKS).length;
const PSTAT = { ordered: ['已下单', 'Ordered'], build: ['生产中', 'In build'], qc: ['质检', 'QC'], ship: ['运输中', 'In transit'], arrived: ['到货', 'Arrived'] };
const READY = {
  unit: ['一架能演示的飞机', 'A demo aircraft'],
  pilot: ['有证的飞手', 'A certified pilot'],
  caam: ['CAAM 批准', 'CAAM approval'],
  ins: ['保险', 'Insurance'],
  partner: ['合作伙伴供货协议', 'Partner supply agreement'],
};
const RSTAT = { no: ['没有', 'Not ready'], wip: ['在办', 'In progress'], yes: ['有了', 'Ready'] };

// ---------------------------------------------------------------- derived
const lineOf = d => (LINES[d.line] ? d.line : 'clean');
const total = d => (d.items || []).reduce((s, i) => s + num(i.qty) * num(i.price), 0);
// A quote's fingerprint: change a line, a price or the deposit and the approval no longer matches.
const qhash = d => hash(JSON.stringify([(d.items || []).map(i => [i.name, num(i.qty), num(i.price)]), num(d.depPct), d.terms || '']));
const approved = d => total(d) > 0 && S.decisions['q-' + d.id]?.hash === qhash(d);
const inReview = d => !!d.review && d.review.hash === qhash(d) && !approved(d);
const depAmt = d => Math.round(total(d) * Math.min(100, Math.max(0, num(d.depPct))) / 100);
const paidOf = (d, k) => (d.rcpts || []).filter(r => r.k === k).reduce((s, r) => s + num(r.amt), 0);
const paidAll = d => (d.rcpts || []).reduce((s, r) => s + num(r.amt), 0);
function miles(d) {
  if (!d.wonAt) return [];
  const dep = depAmt(d);
  return [{ k: 'dep', amt: dep, due: d.depDue || 0 }, { k: 'bal', amt: total(d) - dep, due: d.balDue || 0 }]
    .filter(m => m.amt > 0).map(m => ({ ...m, paid: paidOf(d, m.k), open: Math.max(0, m.amt - paidOf(d, m.k)) }));
}
const MILE = { dep: ['定金', 'Deposit'], bal: ['尾款', 'Balance'] };
const depOk = d => !!d.wonAt && paidOf(d, 'dep') >= depAmt(d);
function stage(d) {
  if (d.lostAt) return 'lost';
  if (!d.sentAt) return 'inq';
  if (!d.wonAt) return 'quo';
  if (d.deliveredAt) return total(d) - paidAll(d) <= 0 ? 'closed' : 'dlv';
  return depOk(d) ? 'run' : 'won';
}
const prodOf = d => S.prod.find(p => p.dealId === d.id);
function jobOf(d) {
  const js = S.jobs.filter(j => j.dealId === d.id && j.kind !== 'demo').sort((a, b) => (a.date || 0) - (b.date || 0));
  return js.find(j => !j.doneAt) || js[js.length - 1] || null;
}
const okCount = j => Object.keys(CHECKS).filter(k => j.checks?.[k]).length;
const jobHash = j => hash(JSON.stringify([j.date || 0, j.site || '', j.pilot || '', Object.keys(CHECKS).filter(k => j.checks?.[k])]));
const cleared = j => okCount(j) === NCHK && S.decisions['j-' + j.id]?.hash === jobHash(j);

// Workload calculator: only speaks once the owner has set the aircraft's real figures.
function calc(d) {
  const p = S.settings.params || {}, x = d.intake || {}, rows = [], warn = []; let needParam = false;
  const per = (val, par, zh, en) => { if (!num(val)) return; if (!num(par)) { needParam = true; return; } rows.push([L(zh, en), Math.ceil(num(val) / num(par))]); };
  if (d.line === 'clean') per(x.area, p.cleanM2, '大约要飞（架次）', 'Flights needed (about)');
  if (d.line === 'agri') per(x.area, p.agriHa, '大约要飞（架次）', 'Flights needed (about)');
  if (d.line === 'cargo') {
    per(x.load, p.cargoKg, '要运几趟', 'Trips needed');
    if (num(x.weight) && num(p.cargoKg) && num(x.weight) > num(p.cargoKg)) warn.push(L(`单件 ${num(x.weight)} 公斤，超过设定的载重上限 ${num(p.cargoKg)} 公斤。这一单不能接。`, `One item weighs ${num(x.weight)} kg, over the set payload limit of ${num(p.cargoKg)} kg. Do not take this job.`));
  }
  return { rows, warn, needParam };
}
function missing(d) {
  const x = d.intake || {}, out = [];
  if (!d.contact && !d.phone && !d.email) out.push(L('联系人或联系方式', 'a contact'));
  for (const [k, zh, en] of INTAKE[lineOf(d)]) if (!String(x[k] ?? '').trim()) out.push(L(zh, en).replace(/（.*?）|\s*\(.*?\)/g, ''));
  return out;
}

// The next instruction on each strip.
function nextOf(d) {
  const st = stage(d), t0 = dayStart();
  if (st === 'lost') return { t: d.lostWhy || L('丢单', 'Lost'), cls: '' };
  if (st === 'closed') return { t: L('收齐，结案', 'Paid in full'), cls: 'good' };
  if (st === 'inq') {
    if (!total(d)) return { t: L('做报价', 'Build the quote'), cls: 'do' };
    if (approved(d)) return { t: L('已批准，发给客户', 'Approved: send it'), cls: 'do' };
    if (inReview(d)) return { t: L('等批准', 'Waiting for approval'), cls: 'warn' };
    return { t: L('送去批准', 'Send for approval'), cls: 'do' };
  }
  if (st === 'quo') {
    const f = d.follow || 0;
    if (f && f <= t0) return { t: L('该跟进了', 'Follow up now'), cls: 'warn' };
    return { t: f ? L(`等回复，${md(f)} 跟进`, `Waiting; follow up ${md(f)}`) : L('等客户回复', 'Waiting for reply'), cls: '' };
  }
  const ms = miles(d);
  if (st === 'won') { const m = ms.find(x => x.k === 'dep'); return { t: L(`等定金 ${money(m.open)}`, `Deposit ${money(m.open)}`) + (m.due ? ' · ' + dueText(m.due) : ''), cls: m.due && m.due < t0 ? 'bad' : 'warn' }; }
  if (st === 'dlv') { const open = total(d) - paidAll(d), m = ms.find(x => x.k === 'bal'); return { t: L(`等尾款 ${money(open)}`, `Balance ${money(open)}`) + (m?.due ? ' · ' + dueText(m.due) : ''), cls: m?.due && m.due < t0 ? 'bad' : 'warn' }; }
  if (d.kind === 'sale') {
    const p = prodOf(d);
    if (!p) return { t: L('下生产单', 'Place the production order'), cls: 'do' };
    if (p.status === 'arrived') return { t: L('到货，安排交付', 'Arrived: hand over'), cls: 'do' };
    return { t: L(PSTAT[p.status]?.[0] || '', PSTAT[p.status]?.[1] || '') + (p.promised ? ' · ' + md(p.promised) : ''), cls: p.promised && p.promised < t0 ? 'bad' : '' };
  }
  const j = jobOf(d);
  if (!j) return { t: L('排作业', 'Schedule the job'), cls: 'do' };
  if (j.doneAt) return { t: L('作业完成，确认交付', 'Job done: confirm delivery'), cls: 'do' };
  return cleared(j) ? { t: L(`已放行 · ${md(j.date)}`, `Cleared · ${md(j.date)}`), cls: 'good' } : { t: L(`检查 ${okCount(j)}/${NCHK} · ${md(j.date)}`, `Checks ${okCount(j)}/${NCHK} · ${md(j.date)}`), cls: 'warn' };
}

// The morning brief: every list on the Today page comes from here, by rule.
function brief() {
  const t0 = dayStart(), wk = t0 + 7 * DAY, live = S.deals.filter(d => !d.lostAt);
  const b = { approve: [], toSend: [], follow: [], money: [], needProd: [], lateProd: [], needJob: [], jobs: [], gaps: [], toDeliver: [] };
  let open = 0, owed = 0, overdue = 0, recv = 0;
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  for (const d of S.deals) for (const r of d.rcpts || []) if (r.ts >= m0.getTime()) recv += num(r.amt);
  for (const d of live) {
    const st = stage(d);
    if (st === 'inq') { if (inReview(d)) b.approve.push(d); if (approved(d)) b.toSend.push(d); if (d.follow && d.follow <= t0) b.follow.push(d); }
    if (st === 'quo') { open += total(d); if (d.follow && d.follow <= t0) b.follow.push(d); }
    if (st === 'won' || st === 'run' || st === 'dlv') {
      owed += total(d) - paidAll(d);
      for (const m of miles(d)) {
        if (!m.open) continue;
        const late = m.due && m.due < t0;
        if (late) overdue += m.open;
        if (m.k === 'dep' || d.deliveredAt) b.money.push({ d, m, late });
      }
    }
    if (st === 'run') {
      if (d.kind === 'sale') { const p = prodOf(d); if (!p) b.needProd.push(d); else if (p.status === 'arrived') b.toDeliver.push(d); }
      else { const j = jobOf(d); if (!j) b.needJob.push(d); else if (j.doneAt) b.toDeliver.push(d); }
    }
  }
  b.money.sort((a, c) => (a.m.due || 9e15) - (c.m.due || 9e15));
  b.lateProd = S.prod.filter(p => p.status !== 'arrived' && p.promised && p.promised < t0);
  b.jobs = S.jobs.filter(j => !j.doneAt && (j.date || 0) < wk).sort((a, c) => (a.date || 0) - (c.date || 0));
  for (const k of Object.keys(LINES)) if (!S.catalog.some(c => c.line === k && c.on !== false && num(c.price) > 0)) b.gaps.push({ k: 'price-' + k, t: L(`${LINES[k].n[0]}线还没有定价`, `No price set for ${LINES[k].n[1]}`), s: L('报价时只能手打价钱。', 'Quotes need the price typed by hand.'), view: 'catalog' });
  for (const k of Object.keys(READY)) {
    const r = S.readyItems[k] || {}, st = r.status || 'no';
    if (st !== 'yes') b.gaps.push({ k, t: L(READY[k][0], READY[k][1]) + '：' + L(RSTAT[st][0], RSTAT[st][1]), s: r.note || '', view: 'ready' });
    else if (r.exp && r.exp < t0 + 30 * DAY) b.gaps.push({ k, t: L(READY[k][0], READY[k][1]) + ' · ' + dueText(r.exp), s: r.note || '', view: 'ready', exp: true });
  }
  b.kpi = { open, owed, overdue, recv };
  b.count = b.approve.length + b.toSend.length + b.follow.length + b.money.filter(x => x.late).length + b.needProd.length + b.lateProd.length + b.needJob.length + b.toDeliver.length;
  return b;
}
