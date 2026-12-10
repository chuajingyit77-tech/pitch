
// ---------------------------------------------------------------- small pieces
const pill = (cls, text) => `<span class="pill ${cls}">${esc(text)}</span>`;
const lab = (map, k) => (map[k] ? L(map[k][0], map[k][1]) : k || '');
const lineName = k => L(LINES[k]?.n[0] || '', LINES[k]?.n[1] || '');
const btn = (act, text, cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${attrs}>${esc(text)}</button>`;
const openBtn = (sheet, text, cls = '', id = '', extra = '') => btn('open', text, cls, `data-sheet="${sheet}" data-id="${esc(id)}" ${extra}`);
const chips = (group, opts) => `<div class="chips">${opts.map(([k, t]) => `<button type="button" class="chip" data-act="filter" data-group="${group}" data-v="${k}" aria-pressed="${S.filter[group] === k}">${esc(t)}</button>`).join('')}</div>`;
const head = (title, sub, actions = '') => `<div class="head"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div><div class="acts">${actions}</div></div>`;
const demoPill = x => (x.demo ? ' ' + pill('demo', L('示范', 'Sample')) : '');
const stagePill = d => { const st = stage(d); return pill(st === 'closed' ? 'good' : st === 'lost' ? '' : st === 'inq' || st === 'quo' ? 'acc' : 'warn', lab(STAGES, st)); };
const tag = d => `<span class="tag ${lineOf(d)}"><b>${LINES[lineOf(d)].code}</b><i>${esc(String(d.no || '').split('-')[1] || '')}</i></span>`;
const needLine = d => [lab(KINDS, d.kind), d.need].filter(Boolean).join(' · ');
const dealById = id => S.deals.find(d => d.id === id);

function strip(d) {
  const n = nextOf(d);
  return `<button type="button" class="strip ${lineOf(d)}" data-act="open" data-sheet="deal" data-id="${d.id}">${tag(d)}
    <span class="sb"><span class="t">${esc(d.cust || L('还没填客户', 'No customer yet'))}${demoPill(d)}</span><span class="s">${esc(needLine(d))}</span></span>
    <span class="fx"><span class="amt num">${total(d) ? esc(money(total(d))) : '—'}</span><span class="nx ${n.cls}">${esc(n.t)}</span></span></button>`;
}
const bay = (title, items, html, none) => `<section class="bay"><h2><b>${esc(title)}</b><span>${items}</span></h2>${html || `<div class="none">${esc(none || '—')}</div>`}</section>`;
const row = (attrs, t, s, r = '') => `<button type="button" class="row" ${attrs}><span class="rb"><span class="t">${t}</span>${s ? `<br><span class="s">${s}</span>` : ''}</span><span class="r">${r}</span></button>`;
const dealRow = (d, s, r) => row(`data-act="open" data-sheet="deal" data-id="${d.id}"`, `<span class="num">${esc(d.no || '')}</span> ${esc(d.cust || '')}${demoPill(d)}`, esc(s), r);
const list = rows => `<div class="list">${rows.join('')}</div>`;
const meter = j => `<span class="meter" aria-hidden="true">${Object.keys(CHECKS).map(k => `<i class="${j.checks?.[k] ? 'on' : ''}"></i>`).join('')}</span>`;
function jobRow(j) {
  const d = dealById(j.dealId), late = !j.doneAt && j.date && j.date < dayStart();
  const st = j.doneAt ? pill('good', L('已完成', 'Done')) : cleared(j) ? pill('good', L('已放行', 'Cleared')) : pill(late ? 'bad' : 'warn', L(`检查 ${okCount(j)}/${NCHK}`, `Checks ${okCount(j)}/${NCHK}`));
  return row(`data-act="open" data-sheet="job" data-id="${j.id}"`, `<span class="num">${esc(md(j.date))}</span> ${esc(lab(JKINDS, j.kind))} · ${esc(d?.cust || j.site || '')}${demoPill(j)}`,
    esc([lineName(j.line), j.site, j.pilot ? L('飞手 ', 'Pilot ') + j.pilot : L('还没派飞手', 'No pilot assigned')].filter(Boolean).join(' · ')), `${st}${j.doneAt ? '' : meter(j)}`);
}
function prodRow(p) {
  const d = dealById(p.dealId), late = p.status !== 'arrived' && p.promised && p.promised < dayStart();
  return row(`data-act="open" data-sheet="prod" data-id="${p.id}"`, `${esc(p.item || '')} ×${esc(p.qty || 1)}${demoPill(p)}`,
    esc([d ? `${d.no} ${d.cust}` : '', p.partner, p.promised ? L('承诺 ', 'Promised ') + fmtDate(p.promised) : L('没有承诺交期', 'No promised date')].filter(Boolean).join(' · ')),
    pill(p.status === 'arrived' ? 'good' : late ? 'bad' : 'acc', lab(PSTAT, p.status) + (late ? ' · ' + dueText(p.promised) : '')));
}

// ---------------------------------------------------------------- views
const V = {};

V.today = () => {
  const b = brief(), k = b.kpi;
  let h = head(L('今天', 'Today'), b.count ? L(`塔台晨报：有 ${b.count} 件事等你处理。`, `Morning brief: ${b.count} thing(s) need you.`) : L('塔台晨报：今天没有卡住的事。', 'Morning brief: nothing is waiting on you.'), openBtn('deal-new', L('＋ 新询盘', '+ New inquiry'), 'primary'));
  h += `<div class="kpis"><div class="kpi"><span>${L('在谈（已报价）', 'Quoted, open')}</span><b>${esc(money(k.open))}</b></div><div class="kpi"><span>${L('成交未收', 'Won, not yet paid')}</span><b>${esc(money(k.owed))}</b></div><div class="kpi"><span>${L('其中已过期', 'Of which overdue')}</span><b class="${k.overdue ? 'bad' : ''}">${esc(money(k.overdue))}</b></div><div class="kpi"><span>${L('本月已收', 'Received this month')}</span><b>${esc(money(k.recv))}</b></div></div>`;
  const sec = (title, arr, f) => (arr.length ? bay(title, arr.length, list(arr.map(f))) : '');
  h += sec(L('等你批准的报价', 'Quotes waiting for your approval'), S.isOwner ? b.approve : [], d => dealRow(d, needLine(d), `<b class="num">${esc(money(total(d)))}</b>${pill('warn', L('待批准', 'To approve'))}`));
  h += sec(L('批准了，还没发给客户', 'Approved, not yet sent'), b.toSend, d => dealRow(d, needLine(d), `<b class="num">${esc(money(total(d)))}</b>${pill('acc', L('发出去', 'Send'))}`));
  h += sec(L('该收的钱', 'Money to collect'), b.money, x => dealRow(x.d, `${lab(MILE, x.m.k)} · ${x.m.due ? fmtDate(x.m.due) + ' · ' + dueText(x.m.due) : L('没有到期日', 'no due date')}`, `<b class="num">${esc(money(x.m.open))}</b>${pill(x.late ? 'bad' : 'warn', x.late ? L('过期', 'Overdue') : L('待收', 'Due'))}`));
  h += sec(L('该跟进的客户', 'Follow-ups due'), b.follow, d => dealRow(d, needLine(d), pill('warn', dueText(d.follow))));
  h += sec(L('定金到了，该下生产单', 'Deposit in: place the production order'), b.needProd, d => dealRow(d, needLine(d), pill('acc', L('下生产单', 'Order'))));
  h += sec(L('定金到了，该排作业', 'Deposit in: schedule the job'), b.needJob, d => dealRow(d, needLine(d), pill('acc', L('排作业', 'Schedule'))));
  h += sec(L('可以交付了', 'Ready to hand over'), b.toDeliver, d => dealRow(d, needLine(d), pill('acc', L('确认交付', 'Confirm'))));
  h += sec(L('生产单过了承诺交期', 'Production past its promised date'), b.lateProd, prodRow);
  h += sec(L('七天内的作业和演示', 'Jobs and demos in the next 7 days'), b.jobs, jobRow);
  h += sec(L('接单前要补的洞', 'Gaps to close before taking work'), b.gaps, g => row(`data-act="go" data-v="${g.view}"`, esc(g.t), esc(g.s), pill(g.exp ? 'warn' : 'bad', g.exp ? L('快到期', 'Expiring') : L('没补', 'Open'))));
  if (!S.deals.length) h += `<div class="empty">${L('还没有任何询盘。有客户来问，就按「＋ 新询盘」记下来；从这里一路走到报价、定金、交付、尾款。', 'No inquiries yet. When a customer asks, tap “+ New inquiry”. From there it runs to quote, deposit, delivery and balance.')}</div>`;
  return h;
};

V.board = () => {
  const f = S.filter.board, ended = S.filter.ended === 'ended';
  const ds = S.deals.filter(d => f === 'all' || lineOf(d) === f);
  let h = head(L('商机', 'Deals'), L('一张条子是一单生意。从左到右读：产品线、客户、金额、下一步。', 'One strip per deal. Read left to right: line, customer, amount, next step.'), openBtn('deal-new', L('＋ 新询盘', '+ New inquiry'), 'primary'));
  h += `<div class="acts" style="justify-content:space-between">${chips('board', [['all', L('全部', 'All')], ...Object.keys(LINES).map(k => [k, `${LINES[k].code} ${lineName(k)}`])])}${chips('ended', [['open', L('进行中', 'Open')], ['ended', L('已结束', 'Closed')]])}</div>`;
  for (const st of ended ? ['closed', 'lost'] : ['inq', 'quo', 'won', 'run', 'dlv']) {
    const arr = ds.filter(d => stage(d) === st).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const sum = arr.reduce((s, d) => s + total(d), 0);
    h += bay(lab(STAGES, st), `${arr.length}${sum ? ` · <span class="num">${esc(money(sum))}</span>` : ''}`, arr.map(strip).join(''));
  }
  return h;
};

V.money = () => {
  const b = brief(), k = b.kpi;
  let h = head(L('收款', 'Collections'), L('每一单分定金和尾款。定金没到，生产单和作业都不放行。', 'Each deal has a deposit and a balance. Until the deposit is in, no production order and no job.'));
  h += `<div class="kpis"><div class="kpi"><span>${L('成交未收', 'Won, not yet paid')}</span><b>${esc(money(k.owed))}</b></div><div class="kpi"><span>${L('已过期', 'Overdue')}</span><b class="${k.overdue ? 'bad' : ''}">${esc(money(k.overdue))}</b></div><div class="kpi"><span>${L('本月已收', 'Received this month')}</span><b>${esc(money(k.recv))}</b></div></div>`;
  h += bay(L('该收的', 'To collect'), b.money.length, b.money.length ? list(b.money.map(x => dealRow(x.d, `${lab(MILE, x.m.k)} · ${x.m.due ? fmtDate(x.m.due) + ' · ' + dueText(x.m.due) : L('没有到期日', 'no due date')}`, `<b class="num">${esc(money(x.m.open))}</b>${pill(x.late ? 'bad' : 'warn', x.late ? L('过期', 'Overdue') : L('待收', 'Due'))}`))) : '', L('现在没有该收的钱。客户接受报价以后，定金会出现在这里。', 'Nothing to collect right now. Once a customer accepts a quote, the deposit shows here.'));
  const wait = S.deals.filter(d => ['run'].includes(stage(d)) && total(d) - paidAll(d) > 0);
  if (wait.length) h += bay(L('交付后才收的尾款', 'Balances due after delivery'), wait.length, list(wait.map(d => dealRow(d, needLine(d), `<b class="num">${esc(money(total(d) - paidAll(d)))}</b>`))));
  const rc = S.deals.flatMap(d => (d.rcpts || []).map(r => ({ d, r }))).sort((a, c) => c.r.ts - a.r.ts).slice(0, 30);
  h += bay(L('收到的钱', 'Received'), rc.length, rc.length ? list(rc.map(x => dealRow(x.d, `${fmtDate(x.r.ts)} · ${lab(MILE, x.r.k)}${x.r.ref ? ' · ' + x.r.ref : ''}`, `<b class="num">${esc(money(x.r.amt))}</b>`))) : '', L('还没有收款记录。', 'No payments recorded yet.'));
  return h;
};

V.prod = () => {
  const b = brief();
  const waitDep = S.deals.filter(d => d.kind === 'sale' && stage(d) === 'won');
  const act = S.prod.filter(p => p.status !== 'arrived'), arr = S.prod.filter(p => p.status === 'arrived');
  let h = head(L('生产单', 'Production orders'), L('机器由合作伙伴按单生产。规则：定金到账了才下生产单。', 'Machines are built to order by the partner. Rule: no production order until the deposit is in.'));
  if (b.needProd.length) h += bay(L('该下生产单', 'To order now'), b.needProd.length, list(b.needProd.map(d => dealRow(d, needLine(d), pill('acc', L('下生产单', 'Order'))))));
  if (waitDep.length) h += bay(L('等定金，先不能下单', 'Waiting for deposit'), waitDep.length, list(waitDep.map(d => dealRow(d, needLine(d), pill('warn', L('等定金', 'Deposit due'))))));
  h += bay(L('在做的', 'In progress'), act.length, act.length ? list(act.map(prodRow)) : '', L('现在没有在做的生产单。', 'No production orders in progress.'));
  if (arr.length) h += bay(L('已到货', 'Arrived'), arr.length, list(arr.map(prodRow)));
  return h;
};

V.jobs = () => {
  const up = S.jobs.filter(j => !j.doneAt).sort((a, b) => (a.date || 0) - (b.date || 0)), done = S.jobs.filter(j => j.doneAt).sort((a, b) => b.doneAt - a.doneAt);
  let h = head(L('作业与演示', 'Jobs and demos'), L(`每次飞行前过 ${NCHK} 项检查。缺一项就不能放行，放行要负责人点。`, `Every flight passes ${NCHK} checks first. One missing and it cannot be cleared; clearing takes the person in charge.`), openBtn('job-new', L('＋ 排一次演示', '+ Schedule a demo'), 'primary'));
  h += bay(L('排好的', 'Scheduled'), up.length, up.length ? list(up.map(jobRow)) : '', L('还没有排任何作业或演示。', 'Nothing scheduled yet.'));
  if (done.length) h += bay(L('做完的', 'Done'), done.length, list(done.map(jobRow)));
  return h;
};

V.catalog = () => {
  let h = head(L('产品与价目', 'Products and prices'), L('四条线卖的机器和服务。没定价的，报价时只能手打。', 'The machines and services each line sells. Without a price here, quotes are typed by hand.'), S.isOwner ? openBtn('cat', L('＋ 加一项', '+ Add an item'), 'primary') : '');
  for (const k of Object.keys(LINES)) {
    const arr = S.catalog.filter(c => c.line === k);
    h += bay(`${LINES[k].code} · ${lineName(k)}`, arr.length, arr.length ? list(arr.map(c => row(`data-act="open" data-sheet="cat" data-id="${c.id}"`, esc(c.name) + (c.on === false ? ' ' + pill('', L('停用', 'Off')) : ''), esc([lab(KINDS, c.kind), c.unit ? L('每', 'per ') + c.unit : '', c.spec].filter(Boolean).join(' · ')), num(c.price) ? `<b class="num">${esc(money(c.price))}</b>` : pill('bad', L('未定价', 'No price'))))) : '', L('这条线还没有任何项目。', 'Nothing listed for this line yet.'));
  }
  return h;
};

V.ready = () => {
  const t0 = dayStart(), p = S.settings.params || {};
  let h = head(L('就绪', 'Readiness'), L('客户说「好」的时候，接不接得住。这五样没齐，系统会一直提醒。', 'Whether you can deliver when a customer says yes. Until these five are in place, the tower keeps reminding you.'));
  h += bay(L('交付能力', 'Ability to deliver'), '', list(Object.keys(READY).map(k => {
    const r = S.readyItems[k] || {}, st = r.status || 'no';
    return row(`data-act="open" data-sheet="ready" data-id="${k}"`, esc(lab(READY, k)), esc([r.note, r.exp ? L('到期 ', 'Expires ') + fmtDate(r.exp) + ' · ' + dueText(r.exp) : ''].filter(Boolean).join(' · ')), pill(st === 'yes' ? (r.exp && r.exp < t0 + 30 * DAY ? 'warn' : 'good') : st === 'wip' ? 'warn' : 'bad', lab(RSTAT, st)));
  })));
  h += bay(L('定价', 'Pricing'), '', list(Object.keys(LINES).map(k => {
    const n = S.catalog.filter(c => c.line === k && num(c.price) > 0).length, all = S.catalog.filter(c => c.line === k).length;
    return row('data-act="go" data-v="catalog"', `${LINES[k].code} · ${esc(lineName(k))}`, esc(L(`${all} 项里有 ${n} 项定了价`, `${n} of ${all} items priced`)), pill(n ? 'good' : 'bad', n ? L('可以报价', 'Can quote') : L('未定价', 'No price')));
  })));
  const par = [[L('清洗：一架次洗多少平方米', 'Cleaning: m² per flight'), p.cleanM2], [L('农业：一架次喷多少公顷', 'Agriculture: ha per flight'), p.agriHa], [L('载重：一趟最多多少公斤', 'Heavy-lift: kg per trip'), p.cargoKg]];
  h += bay(L('飞机的实际数字', 'Your aircraft’s real figures'), '', list(par.map(([t, v]) => row(S.isOwner ? 'data-act="open" data-sheet="settings"' : 'disabled', esc(t), esc(L('填了以后，系统才会帮你算架次和趟数。', 'Once set, the tower works out flights and trips for each inquiry.')), num(v) ? `<b class="num">${num(v)}</b>` : pill('warn', L('没填', 'Not set'))))));
  return h;
};

// The crew: every agent on duty, what it runs on, and what it is holding right now.
V.crew = () => {
  const b = brief();
  const inq = S.deals.filter(d => stage(d) === 'inq');
  const A = [
    [L('晨报员', 'Morning briefer'), 'rule', L('把今天要处理的事排成一页。', 'Lays out what needs handling today.'), L(`今天 ${b.count} 件`, `${b.count} today`)],
    [L('询盘阅读员', 'Inquiry reader'), 'ai', L('读客户发来的原话，翻译，判断是哪条线，填好表。', 'Reads the customer’s own words, translates, picks the line, fills the form.'), L('点了才工作', 'Works on tap')],
    [L('缺料检查员', 'Missing-info checker'), 'rule', L('每条线该问的问题，哪几项还没问到。', 'Which of the line’s questions are still unanswered.'), L(`${inq.filter(d => missing(d).length).length} 单资料不全`, `${inq.filter(d => missing(d).length).length} incomplete`)],
    [L('作业量计算员', 'Workload calculator'), 'rule', L('按面积或重量算架次和趟数；超过载重上限就拦下。', 'Works out flights and trips; stops a load over the payload limit.'), (S.settings.params?.cleanM2 || S.settings.params?.agriHa || S.settings.params?.cargoKg) ? L('在算', 'Running') : L('等你填飞机数字', 'Needs your aircraft figures')],
    [L('批准闸门', 'Approval gate'), 'rule', L('报价没批准，标不了「已发出」。改了一个数字，批准就作废。', 'An unapproved quote cannot be marked sent. Change one figure and the approval is void.'), L(`${b.approve.length} 份待批`, `${b.approve.length} to approve`)],
    [L('跟进提醒员', 'Follow-up reminder'), 'rule', L('报价发出后到了日子没回音，就提醒。', 'Reminds you when a sent quote has gone quiet.'), L(`${b.follow.length} 个该跟进`, `${b.follow.length} due`)],
    [L('定金闸门', 'Deposit gate'), 'rule', L('定金没到账，不下生产单，不排作业。', 'No production order and no job until the deposit is in.'), L(`${S.deals.filter(d => stage(d) === 'won').length} 单在等定金`, `${S.deals.filter(d => stage(d) === 'won').length} waiting`)],
    [L('催收员', 'Collections'), 'rule', L('列出到期和过期的定金、尾款。', 'Lists deposits and balances that are due or overdue.'), L(`${b.money.filter(x => x.late).length} 笔过期`, `${b.money.filter(x => x.late).length} overdue`)],
    [L('生产跟单员', 'Production tracker'), 'rule', L('盯合作伙伴的承诺交期。', 'Watches the partner’s promised dates.'), L(`${b.lateProd.length} 张过期`, `${b.lateProd.length} late`)],
    [L('起飞前闸门', 'Pre-flight gate'), 'rule', L(`${NCHK} 项检查缺一项就不能放行。改了日期或飞手，放行作废。`, `${NCHK} checks, all required. Change the date or the pilot and the clearance is void.`), L(`${S.jobs.filter(j => !j.doneAt && !cleared(j)).length} 次未放行`, `${S.jobs.filter(j => !j.doneAt && !cleared(j)).length} not cleared`)],
    [L('就绪检查员', 'Readiness checker'), 'rule', L('样机、飞手、CAAM、保险、供货、定价，哪样没齐。', 'Demo aircraft, pilot, CAAM, insurance, supply, pricing: what is missing.'), L(`${b.gaps.length} 个洞`, `${b.gaps.length} gaps`)],
    [L('起草员', 'Drafter'), 'ai', L('起草报价信、跟进信、催款信。只是草稿，由你发。', 'Drafts quote, follow-up and payment messages. Drafts only; you send.'), S.hasAI ? L('点了才工作', 'Works on tap') : L('这里用不了 AI', 'AI unavailable here')],
  ];
  let h = head(L('班组', 'Crew'), L(`现在上岗的是 ${A.length} 个 agent：${A.filter(a => a[1] === 'rule').length} 个靠规则，${A.filter(a => a[1] === 'ai').length} 个靠 AI。规划里的 54 个，等公司有了飞机和飞手再加。`, `${A.length} agents on duty: ${A.filter(a => a[1] === 'rule').length} run on rules, ${A.filter(a => a[1] === 'ai').length} on AI. The rest of the planned 54 join once there are aircraft and pilots.`));
  h += list(A.map(a => `<div class="row"><span class="rb"><span class="t">${esc(a[0])} ${pill(a[1] === 'ai' ? 'acc' : '', a[1] === 'ai' ? 'AI' : L('规则', 'Rule'))}</span><br><span class="s">${esc(a[2])}</span></span><span class="r">${esc(a[3])}</span></div>`));
  h += `<div class="note info">${L('四类事永远要人批准，系统不会自己做：对外说的话、钱、放飞、合同。这一页不会发出任何信息。', 'Four things always need a person: words that go out, money, clearing a flight, contracts. Nothing is ever sent from this page.')}</div>`;
  return h;
};

// ---------------------------------------------------------------- frame
const NAV = { today: ['今天', 'Today'], board: ['商机', 'Deals'], money: ['收款', 'Collections'], prod: ['生产单', 'Production'], jobs: ['作业', 'Jobs'], catalog: ['价目', 'Prices'], ready: ['就绪', 'Readiness'], crew: ['班组', 'Crew'] };
let raf = 0, toastT = 0;
const hasDemo = () => S.deals.some(d => d.demo) || S.jobs.some(j => j.demo) || S.prod.some(p => p.demo);
function clock() {
  let hm = '', dt = '';
  try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value])); hm = p.hour + p.minute; dt = `${p.year}-${p.month}-${p.day}`; } catch { const d = new Date(); hm = pad(d.getHours()) + pad(d.getMinutes()); dt = fmtDate(d); }
  $('#clock').innerHTML = `<b>${hm} MYT</b>${dt}`;
}
function render() {
  document.documentElement.lang = S.lang === 'zh' ? 'zh-Hans' : 'en';
  $('#brand').innerHTML = `<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M11 29l1.500-13h5L19 29z" fill="var(--deck-muted)"/><path d="M6 8h18l-2.500 8h-13z" fill="var(--deck-ink)"/><path d="M9 10h12l-1 4H10z" fill="var(--accent)"/><path d="M14.200 1h1.600v7h-1.600z" fill="var(--deck-ink)"/><circle cx="15" cy="2" r="2" fill="var(--warn)"/></svg><span style="min-width:0"><b>${L('塔台', 'Tower')}</b><small>${esc(S.settings.company || 'HDJ Drone Technology')}</small></span>`;
  $('#langBtn').textContent = S.lang === 'zh' ? 'EN' : '中文';
  $('#setBtn').hidden = !S.isOwner || !S.ready;
  $('#setBtn').textContent = L('设置', 'Settings');
  let dots = {};
  if (S.ready) { const b = brief(); dots = { today: b.count, money: b.money.filter(x => x.late).length, jobs: b.jobs.filter(j => !cleared(j)).length, ready: b.gaps.length }; }
  $('#nav').innerHTML = VIEWS.map(v => `<button type="button" class="tab" data-act="go" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${esc(lab(NAV, v))}${dots[v] ? `<span class="dot">${dots[v]}</span>` : ''}</button>`).join('');
  let h = '';
  if (S.mode === 'local') h += `<div class="note">${L('这一页现在没有连上云端数据库，资料只存在这一台设备的浏览器里，别人看不到。', 'This page is not connected to the shared database. Data stays in this browser only and nobody else can see it.')}</div>`;
  if (S.canWrite === false) h += `<div class="note">${L('你现在只有查看的权限，改不了资料。', 'You have view-only access and cannot change anything.')}</div>`;
  if (S.ready && hasDemo()) h += `<div class="note info"><span>${L('标着「示范」的客户、金额和作业是假的，只为了让你看到每一步长什么样。产品、就绪状态是真的。', 'Customers, amounts and jobs marked “Sample” are made up, to show what each step looks like. Products and readiness are real.')}</span>${S.isOwner ? btn('clear-demo', L('清除示范数据', 'Clear sample data'), 'small') : ''}</div>`;
  if (!S.ready) h += S.stale ? `<div class="note">${L('读不到资料。可能是网络问题，请稍后再打开这一页。', 'Could not load the data. It may be the connection; please open this page again later.')}</div>` : `<div class="empty">${L('正在读取资料…', 'Loading…')}</div>`;
  else h += V[S.view]();
  $('#main').innerHTML = h;
}
function refresh() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; render();
    const a = document.activeElement, typing = a && a.closest && a.closest('#sheet') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
    if (S.sheet && !S.sheet.form && !typing) renderSheet();
  });
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3600);
}
