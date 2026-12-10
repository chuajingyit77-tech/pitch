
// ---------------------------------------------------------------- sheets
const val = k => S.sheet.vals[k] ?? '';
function fld(k, label, o = {}) {
  const v = val(k);
  let input;
  if (o.opts) input = `<select id="f-${k}" data-k="${k}">${o.opts.map(([ov, ot]) => `<option value="${esc(ov)}" ${String(v) === String(ov) ? 'selected' : ''}>${esc(ot)}</option>`).join('')}</select>`;
  else if (o.rows) input = `<textarea id="f-${k}" data-k="${k}" rows="${o.rows}" placeholder="${esc(o.ph || '')}">${esc(v)}</textarea>`;
  else input = `<input id="f-${k}" data-k="${k}" type="${o.type || 'text'}" ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.list ? `list="${o.list}"` : ''} value="${esc(v)}" placeholder="${esc(o.ph || '')}">`;
  return `<label class="f"><span>${esc(label)}</span>${input}</label>`;
}
const optsOf = (map, blank) => [...(blank ? [['', blank]] : []), ...Object.keys(map).map(k => [k, lab(map, k)])];
const lineOpts = () => Object.keys(LINES).map(k => [k, `${LINES[k].code} · ${lineName(k)}`]);
const today = () => fmtDate(Date.now());
const logged = (d, text) => [...(d.log || []), { ts: Date.now(), by: who(), text }];

function openSheet(type, id, preset = {}) {
  const prev = S.sheet;
  // Sheets opened from a sheet remember where they came from, so Back walks the same path home.
  let back = null;
  if (prev && !prev.form) back = prev.back && prev.back.type === type && prev.back.id === (id || null) ? prev.back.back || null : { type: prev.type, id: prev.id, back: prev.back || null };
  const sh = { type, id: id || null, vals: {}, lines: [], form: true, back };
  const d = dealById(id);
  if (type === 'deal-new') {
    sh.vals = { cust: d?.cust || '', contact: d?.contact || '', phone: d?.phone || '', email: d?.email || '', area: d?.area || '', src: d?.src || 'inb', line: d?.line || 'clean', kind: d?.kind || 'svc', need: d?.need || '', raw: d?.raw || '', tr: '' };
    for (const [k, v] of Object.entries(d?.intake || {})) sh.vals['ix_' + k] = v;
  }
  else if (type === 'deal') { sh.form = false; sh.vals = { dkind: 'quote', dlang: 'en', aitext: '', aitr: '' }; }
  else if (type === 'quote') { sh.lines = d?.items?.length ? d.items.map(i => ({ name: i.name, qty: String(i.qty), price: String(i.price) })) : [{ name: '', qty: '1', price: '' }]; sh.vals = { depPct: d?.depPct ?? S.settings.depPct, validDays: d?.validDays ?? S.settings.validDays, terms: d?.terms || '' }; }
  else if (type === 'pay') { const m = miles(d || {}).find(x => x.k === preset.k) || miles(d || {}).find(x => x.open) || {}; sh.vals = { k: m.k || 'dep', amt: m.open ? String(m.open) : '', date: today(), ref: '' }; }
  else if (type === 'note') sh.vals = { text: '', follow: d?.follow ? fmtDate(d.follow) : '' };
  else if (type === 'lost') sh.vals = { why: '' };
  else if (type === 'prod-new') sh.vals = { item: d?.items?.[0]?.name || '', qty: String(d?.items?.[0]?.qty || 1), partner: S.settings.partner || '', promised: '', note: '', why: '' };
  else if (type === 'prod') { const p = S.prod.find(x => x.id === id) || {}; sh.vals = { status: p.status || 'ordered', promised: p.promised ? fmtDate(p.promised) : '', serials: p.serials || '', note: p.note || '' }; }
  else if (type === 'job-new') {
    const j = S.jobs.find(x => x.id === id), dd = dealById(j?.dealId || preset.dealId);
    sh.vals = j ? { kind: j.kind, line: j.line, date: fmtDate(j.date), site: j.site || '', pilot: j.pilot || '', acft: j.acft || '', dealId: j.dealId || '' }
      : { kind: preset.kind || 'demo', line: dd ? lineOf(dd) : 'clean', date: '', site: dd?.area || '', pilot: '', acft: '', dealId: dd?.id || '' };
  }
  else if (type === 'job') sh.form = false;
  else if (type === 'job-done') sh.vals = { report: '' };
  else if (type === 'cat') { const c = S.catalog.find(x => x.id === id); sh.form = S.isOwner; sh.vals = c ? { line: c.line, kind: c.kind, name: c.name || '', unit: c.unit || '', price: c.price ?? '', spec: c.spec || '', on: c.on === false ? '0' : '1' } : { line: 'clean', kind: 'svc', name: '', unit: '', price: '', spec: '', on: '1' }; }
  else if (type === 'ready') { const r = S.readyItems[id] || {}; sh.form = S.isOwner; sh.vals = { status: r.status || 'no', note: r.note || '', exp: r.exp ? fmtDate(r.exp) : '' }; }
  else if (type === 'settings') { const s = S.settings, p = s.params || {}; sh.vals = { company: s.company || '', cur: s.cur || 'RM', depPct: s.depPct, depDays: s.depDays, balDays: s.balDays, validDays: s.validDays, followDays: s.followDays, partner: s.partner || '', cleanM2: p.cleanM2 || '', agriHa: p.agriHa || '', cargoKg: p.cargoKg || '' }; }
  S.sheet = sh; renderSheet();
}
function closeSheet() {
  const back = S.sheet?.back;
  S.sheet = null; const el = $('#sheet'); el.hidden = true; el.innerHTML = '';
  if (back && (back.type !== 'deal' || dealById(back.id))) { openSheet(back.type, back.id); S.sheet.back = back.back || null; renderSheet(); }
}

const SH = {};
const gone = () => `<div class="empty">${L('这一笔已经不在了。', 'This record no longer exists.')}</div>`;
const ro = () => (S.isOwner ? '' : `<div class="note">${L('只有负责人可以改这一项。', 'Only the person in charge can change this.')}</div>`);

SH['deal-new'] = () => {
  const line = LINES[val('line')] ? val('line') : 'clean';
  const ix = INTAKE[line].map(([k, zh, en, t, o]) => fld('ix_' + k, L(zh, en), t === 'n' ? { mode: 'decimal' } : t === 'yn' ? { opts: optsOf(YN, L('还没问', 'Not asked')) } : t === 'o' ? { opts: optsOf(o, L('还没问', 'Not asked')) } : {})).join('');
  return [S.sheet.id ? L('改资料', 'Edit details') : L('新询盘', 'New inquiry'), `
  ${S.hasAI ? `${fld('raw', L('客户的原话（可以整段贴进来，什么语言都行）', 'The customer’s own words (paste the whole message, any language)'), { rows: 3 })}
  <div class="acts">${btn('ai-read', L('让 AI 读一遍，帮我填表', 'Let AI read it and fill the form'), 'small')}<span class="s" id="aimsg"></span></div>${val('tr') ? `<div class="zh">${esc(val('tr'))}</div>` : ''}` : ''}
  <div class="grid2">${fld('cust', L('客户（公司或人名）', 'Customer (company or person)'))}${fld('contact', L('联系人', 'Contact person'))}</div>
  <div class="grid2">${fld('phone', L('电话', 'Phone'), { type: 'tel' })}${fld('email', L('邮箱', 'Email'), { type: 'email' })}</div>
  <div class="grid2">${fld('area', L('地点（城市 / 州）', 'Location (town / state)'))}${fld('src', L('从哪里来的', 'Source'), { opts: optsOf(SRC) })}</div>
  <div class="grid2">${fld('line', L('哪条产品线', 'Product line'), { opts: lineOpts() })}${fld('kind', L('要买机器还是要服务', 'Machine or service'), { opts: optsOf(KINDS) })}</div>
  ${fld('need', L('一句话：他要什么', 'In one sentence: what they want'))}
  <h3>${L(`${lineName(line)}线要问的`, `Questions for ${lineName(line)}`)}</h3>
  <div class="grid2">${ix}</div>
  <div class="acts" style="justify-content:flex-end">${btn('save-deal', L('保存', 'Save'), 'primary')}</div>`];
};

function quoteText(d) {
  const en = S.lang !== 'zh', dep = depAmt(d), t = total(d), sale = d.kind === 'sale';
  const out = [`${en ? 'QUOTATION' : '报价单'} Q-${d.no}`, S.settings.company || 'HDJ Drone Technology', `${en ? 'To' : '致'}: ${d.cust}${d.contact ? ' / ' + d.contact : ''}`, `${en ? 'Date' : '日期'}: ${fmtDate(d.sentAt || Date.now())}`];
  out.push(`${en ? 'Valid for' : '有效期'}: ${num(d.validDays) || S.settings.validDays} ${en ? 'days' : '天'}`, '');
  (d.items || []).forEach((i, n) => out.push(`${n + 1}. ${i.name} — ${num(i.qty)} × ${money(i.price)} = ${money(num(i.qty) * num(i.price))}`));
  out.push('', `${en ? 'Total' : '合计'}: ${money(t)}`);
  if (dep) out.push(en ? `Deposit on acceptance (${num(d.depPct)}%): ${money(dep)}` : `接受报价时付定金（${num(d.depPct)}%）：${money(dep)}`);
  if (t - dep > 0) out.push(en ? `Balance on ${sale ? 'delivery' : 'completion'}: ${money(t - dep)}` : `${sale ? '交付' : '完工'}后付尾款：${money(t - dep)}`);
  if (d.terms) out.push('', d.terms);
  return out.join('\n');
}

SH.deal = () => {
  const d = dealById(S.sheet.id); if (!d) return [L('商机', 'Deal'), gone()];
  const st = stage(d), n = nextOf(d), x = d.intake || {}, c = calc(d), miss = missing(d), ms = miles(d), live = !d.lostAt;
  let h = `<div class="strip ${lineOf(d)}">${tag(d)}<span class="sb"><span class="t">${esc(d.cust)}${demoPill(d)}</span><span class="s">${esc(needLine(d))}</span></span><span class="fx">${stagePill(d)}<span class="nx ${n.cls}">${esc(n.t)}</span></span></div>`;
  const kv = [[L('联系人', 'Contact'), d.contact], [L('电话', 'Phone'), d.phone], [L('邮箱', 'Email'), d.email], [L('地点', 'Location'), d.area], [L('来源', 'Source'), lab(SRC, d.src)]].filter(r => r[1]);
  for (const [k, zh, en, t, o] of INTAKE[lineOf(d)]) if (String(x[k] ?? '').trim()) kv.push([L(zh, en), t === 'yn' ? lab(YN, x[k]) : t === 'o' ? lab(o, x[k]) : x[k]]);
  for (const r of c.rows) kv.push(r);
  h += `<dl class="kv">${kv.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
  if (d.raw) h += `<div class="zh">${esc(d.raw)}</div>`;
  for (const w of c.warn) h += `<div class="note bad">${esc(w)}</div>`;
  if (live && st === 'inq' && miss.length) h += `<div class="note"><span>${L('报价前还缺：', 'Still missing before a quote: ')}${esc(miss.join(L('、', ', ')))}</span>${openBtn('deal-new', L('补资料', 'Fill in'), 'small', d.id)}</div>`;
  if (live && c.needParam) h += `<div class="note info">${L('在「就绪」里填了飞机的实际数字，这里才会算出架次。', 'Set your aircraft’s real figures under Readiness and the tower will work out the flights here.')}</div>`;

  // quote
  const t = total(d);
  const qp = d.wonAt ? pill('good', L(`客户已接受 ${md(d.wonAt)}`, `Accepted ${md(d.wonAt)}`)) : d.sentAt ? pill('acc', L(`已发出 ${md(d.sentAt)}`, `Sent ${md(d.sentAt)}`) + (d.validUntil ? L(` · 有效到 ${md(d.validUntil)}`, ` · valid to ${md(d.validUntil)}`) : '')) : approved(d) ? pill('good', L('已批准，可以发', 'Approved to send')) : inReview(d) ? pill('warn', L('待批准', 'Waiting for approval')) : t ? pill('', L('草稿', 'Draft')) : '';
  h += `<h3>${L('报价', 'Quote')}<span>${qp}</span></h3>`;
  if (t) {
    h += `<table class="qt">${d.items.map(i => `<tr><td>${esc(i.name)}</td><td class="n num">${num(i.qty)} × ${esc(money(i.price))}</td><td class="num">${esc(money(num(i.qty) * num(i.price)))}</td></tr>`).join('')}
      <tr class="tot"><td>${L('合计', 'Total')}</td><td></td><td class="num">${esc(money(t))}</td></tr></table>
      <div class="s">${L(`定金 ${num(d.depPct)}% = ${money(depAmt(d))}，尾款 ${money(t - depAmt(d))}。`, `Deposit ${num(d.depPct)}% = ${money(depAmt(d))}, balance ${money(t - depAmt(d))}.`)}${d.terms ? ' ' + esc(d.terms) : ''}</div>`;
  } else h += `<div class="empty">${L('还没有报价。', 'No quote yet.')}</div>`;
  if (live && !d.wonAt) {
    let a = openBtn('quote', t ? L('改报价', 'Edit quote') : L('做报价', 'Build the quote'), t ? '' : 'primary', d.id);
    if (t && !d.sentAt) a += approved(d) ? btn('sent', L('已经发给客户了', 'I have sent it'), 'primary') : S.isOwner ? btn('approve', L('批准这份报价', 'Approve this quote'), 'primary') : inReview(d) ? '' : btn('review', L('送去批准', 'Send for approval'), 'primary');
    if (st === 'quo') a += btn('won', L('客户接受了', 'Customer accepted'), 'primary');
    if (t) a += btn('copy-quote', L('复制报价文字', 'Copy quote text'));
    h += `<div class="acts">${a}</div>`;
    if (t && !approved(d) && !d.sentAt) h += `<div class="s">${L('规则：没批准的报价不能标成已发出。改任何一个数字，批准就作废。', 'Rule: an unapproved quote cannot be marked sent. Change any figure and the approval is void.')}</div>`;
  }

  // money
  if (d.wonAt) {
    h += `<h3>${L('收款', 'Payments')}<span class="num">${esc(money(paidAll(d)))} / ${esc(money(t))}</span></h3><div class="list">${ms.map(m => `<div class="row"><span class="rb"><span class="t">${esc(lab(MILE, m.k))} <span class="num">${esc(money(m.amt))}</span></span><br><span class="s">${m.due ? fmtDate(m.due) + (m.open ? ' · ' + dueText(m.due) : '') : m.k === 'bal' ? L('交付后才到期', 'Falls due after delivery') : ''}${m.paid ? L(` · 已收 ${money(m.paid)}`, ` · received ${money(m.paid)}`) : ''}</span></span><span class="r">${m.open ? openBtn('pay', L('记录收款', 'Record payment'), 'small', d.id, `data-k="${m.k}"`) : pill('good', L('收齐', 'Paid'))}</span></div>`).join('')}</div>`;
    if (d.rcpts?.length) h += `<div class="log">${d.rcpts.map(r => `<div><time>${fmtDate(r.ts)}</time>${esc(lab(MILE, r.k))} ${esc(money(r.amt))}${r.ref ? ' · ' + esc(r.ref) : ''}</div>`).join('')}</div>`;
  }

  // delivery
  if (d.wonAt) {
    h += `<h3>${d.kind === 'sale' ? L('生产与交付', 'Production and handover') : L('作业与交付', 'Job and handover')}<span>${d.deliveredAt ? pill('good', L(`已交付 ${md(d.deliveredAt)}`, `Delivered ${md(d.deliveredAt)}`)) : ''}</span></h3>`;
    const ok = depOk(d);
    if (!ok) h += `<div class="note">${d.kind === 'sale' ? L('定金还没到齐。规则：定金到账了才下生产单。', 'The deposit is not in yet. Rule: no production order until it is.') : L('定金还没到齐。规则：定金到账了才排正式作业；演示可以先排。', 'The deposit is not in yet. Rule: no paid job until it is; a demo may be scheduled.')}</div>`;
    let can = false;
    if (d.kind === 'sale') {
      const p = prodOf(d);
      if (p) { h += list([prodRow(p)]); can = p.status === 'arrived'; }
      else h += `<div class="acts">${ok ? openBtn('prod-new', L('下生产单', 'Place the production order'), 'primary', d.id) : S.isOwner ? openBtn('prod-new', L('破例先下单（要写原因）', 'Order anyway (give a reason)'), 'small', d.id) : ''}</div>`;
    } else {
      const js = S.jobs.filter(j => j.dealId === d.id).sort((a, b) => (a.date || 0) - (b.date || 0));
      if (js.length) h += list(js.map(jobRow));
      can = js.some(j => j.kind !== 'demo' && j.doneAt);
      if (!d.deliveredAt) h += `<div class="acts">${openBtn('job-new', ok ? L('排作业', 'Schedule the job') : L('排一次演示', 'Schedule a demo'), js.length ? '' : 'primary', '', `data-deal="${d.id}" data-kind="${ok ? 'pilot' : 'demo'}"`)}</div>`;
    }
    if (st === 'run') h += `<div class="acts">${btn('delivered', L('确认已交付', 'Confirm delivered'), can ? 'primary' : '', can ? '' : 'disabled')}${can ? '' : `<span class="s">${d.kind === 'sale' ? L('生产单到货了才能交付。', 'Available once the production order has arrived.') : L('正式作业做完了才能交付。', 'Available once the job is done.')}</span>`}</div>`;
  }

  // log
  h += `<h3>${L('记录', 'Log')}<span>${d.follow && live && !d.wonAt ? L(`跟进日 ${fmtDate(d.follow)}`, `Follow up ${fmtDate(d.follow)}`) : ''}</span></h3>`;
  h += d.log?.length ? `<div class="log">${[...d.log].reverse().slice(0, 12).map(e => `<div><time>${fmtTime(e.ts)}</time>${esc(e.text)}</div>`).join('')}</div>` : `<div class="s">${L('还没有记录。', 'Nothing logged yet.')}</div>`;
  if (live) h += `<div class="acts">${openBtn('note', L('记一笔 / 改跟进日', 'Add a note / set follow-up'), 'small', d.id)}</div>`;

  // drafts
  if (S.hasAI && live) {
    const DK = { quote: ['报价信', 'Quote cover note'], follow: ['跟进信', 'Follow-up'], remind: ['催款信', 'Payment reminder'] }, DL = { en: ['英语', 'English'], ms: ['马来语', 'Malay'], zh: ['中文', 'Chinese'] };
    h += `<h3>${L('起草员（AI）', 'Drafter (AI)')}</h3><div class="grid2">${fld('dkind', L('写什么', 'What to write'), { opts: optsOf(DK) })}${fld('dlang', L('用什么语言', 'Language'), { opts: optsOf(DL) })}</div>
      <div class="acts">${btn('ai-draft', L('起草', 'Draft it'), 'small')}<span class="s" id="aimsg"></span></div>`;
    if (val('aitext')) h += `${fld('aitext', L('草稿（可以改；这里不会发出任何东西）', 'Draft (edit freely; nothing is sent from here)'), { rows: 7 })}${val('aitr') ? `<div class="zh">${esc(val('aitr'))}</div>` : ''}<div class="acts">${btn('copy-draft', L('复制', 'Copy'), 'small')}</div>`;
  }
  let foot = openBtn('deal-new', L('改资料', 'Edit details'), 'small', d.id);
  if (['inq', 'quo', 'won'].includes(st)) foot += openBtn('lost', L('标记丢单', 'Mark as lost'), 'small danger', d.id);
  if (st === 'lost' && S.isOwner) foot += btn('reopen', L('重新打开', 'Reopen'), 'small');
  h += `<div class="acts" style="justify-content:flex-end;margin-top:6px">${foot}</div>`;
  return [`${d.no || L('商机', 'Deal')}`, h];
};

SH.quote = () => {
  const d = dealById(S.sheet.id); if (!d) return [L('报价', 'Quote'), gone()];
  const names = [...S.catalog.filter(c => c.on !== false && c.line === lineOf(d)), ...S.catalog.filter(c => c.on !== false && c.line !== lineOf(d))];
  return [L(`报价 · ${d.cust}`, `Quote · ${d.cust}`), `
  <datalist id="catlist">${names.map(c => `<option value="${esc(c.name)}"></option>`).join('')}</datalist>
  <div class="f"><span>${L('项目 · 数量 · 单价', 'Item · qty · unit price')}</span>${S.sheet.lines.map((l, i) => `<div class="ln">
    <input id="ql-n${i}" data-line="${i}" data-lk="name" list="catlist" value="${esc(l.name)}" placeholder="${L('从价目里选，或自己打', 'Pick from the price list, or type')}" aria-label="${L('项目', 'Item')}">
    <input id="ql-q${i}" data-line="${i}" data-lk="qty" inputmode="decimal" value="${esc(l.qty)}" aria-label="${L('数量', 'Quantity')}">
    <input id="ql-p${i}" data-line="${i}" data-lk="price" inputmode="decimal" value="${esc(l.price)}" placeholder="${esc(S.settings.cur)}" aria-label="${L('单价', 'Unit price')}">
    <button type="button" class="btn small" data-act="del-line" data-i="${i}" aria-label="${L('删掉这一行', 'Remove line')}" ${S.sheet.lines.length < 2 ? 'disabled' : ''}>×</button></div>`).join('')}
    <div class="acts">${btn('add-line', L('＋ 加一行', '+ Add line'), 'small')}</div></div>
  <div class="grid2">${fld('depPct', L('定金（%）', 'Deposit (%)'), { mode: 'decimal' })}${fld('validDays', L('报价有效几天', 'Valid for (days)'), { mode: 'numeric' })}</div>
  ${fld('terms', L('其他条件（会印在报价上）', 'Other terms (printed on the quote)'), { rows: 2 })}
  ${d.sentAt ? `<div class="note">${L('这份报价已经发出。改了数字，要重新批准、重新发。', 'This quote has been sent. If you change a figure it must be approved and sent again.')}</div>` : ''}
  <div class="acts" style="justify-content:space-between"><b id="qtot" class="num"></b>${btn('save-quote', L('保存报价', 'Save quote'), 'primary')}</div>`];
};

SH.pay = () => { const d = dealById(S.sheet.id); if (!d) return ['', gone()]; return [L(`记录收款 · ${d.cust}`, `Record payment · ${d.cust}`), `
  <div class="grid2">${fld('k', L('这笔是', 'This is the'), { opts: optsOf(MILE) })}${fld('amt', L(`金额（${S.settings.cur}）`, `Amount (${S.settings.cur})`), { mode: 'decimal' })}</div>
  <div class="grid2">${fld('date', L('收到的日期', 'Date received'), { type: 'date' })}${fld('ref', L('凭证（转账编号、支票号）', 'Reference (transfer or cheque no.)'))}</div>
  <div class="acts" style="justify-content:flex-end">${btn('save-pay', L('保存', 'Save'), 'primary')}</div>`]; };

SH.note = () => [L('记一笔', 'Add a note'), `${fld('text', L('发生了什么（打了电话、对方说什么）', 'What happened (a call, what they said)'), { rows: 3 })}${fld('follow', L('下次跟进日（留空就不提醒）', 'Next follow-up (leave empty for no reminder)'), { type: 'date' })}
  <div class="acts" style="justify-content:flex-end">${btn('save-note', L('保存', 'Save'), 'primary')}</div>`];

SH.lost = () => [L('标记丢单', 'Mark as lost'), `${fld('why', L('为什么丢了（价钱、时间、对手、不需要了）', 'Why it was lost (price, timing, a competitor, no longer needed)'), { rows: 2 })}
  <div class="acts" style="justify-content:flex-end">${btn('save-lost', L('确认丢单', 'Confirm lost'), 'danger')}</div>`];

SH['prod-new'] = () => { const d = dealById(S.sheet.id); if (!d) return ['', gone()]; const ok = depOk(d); return [L(`生产单 · ${d.no}`, `Production order · ${d.no}`), `
  ${ok ? '' : `<div class="note bad">${L('定金还没到齐。破例下单要写原因，会记在这一单上。', 'The deposit is not in. Ordering anyway needs a reason, which is kept on the deal.')}</div>${fld('why', L('为什么破例', 'Reason for the exception'), { rows: 2 })}`}
  <div class="grid2">${fld('item', L('做什么机器', 'Machine to build'))}${fld('qty', L('几台', 'Quantity'), { mode: 'numeric' })}</div>
  <div class="grid2">${fld('partner', L('交给哪家合作伙伴', 'Partner'))}${fld('promised', L('对方承诺的交期', 'Promised date'), { type: 'date' })}</div>
  ${fld('note', L('备注（配置、颜色、特别要求）', 'Note (configuration, special requests)'), { rows: 2 })}
  <div class="acts" style="justify-content:flex-end">${btn('save-prod', L('下生产单', 'Place order'), 'primary')}</div>`]; };

SH.prod = () => { const p = S.prod.find(x => x.id === S.sheet.id); if (!p) return ['', gone()]; const d = dealById(p.dealId); return [`${p.item || ''} ×${p.qty || 1}`, `
  <dl class="kv">${d ? `<dt>${L('哪一单', 'Deal')}</dt><dd>${esc(d.no)} ${esc(d.cust)}</dd>` : ''}<dt>${L('合作伙伴', 'Partner')}</dt><dd>${esc(p.partner || '—')}</dd><dt>${L('下单日', 'Ordered')}</dt><dd>${fmtDate(p.ts)}</dd>${p.override ? `<dt>${L('破例原因', 'Exception')}</dt><dd>${esc(p.override)}</dd>` : ''}</dl>
  <div class="grid2">${fld('status', L('现在到哪一步', 'Status'), { opts: optsOf(PSTAT) })}${fld('promised', L('承诺交期', 'Promised date'), { type: 'date' })}</div>
  ${fld('serials', L('机身序列号（到货后填）', 'Serial numbers (fill in on arrival)'))}${fld('note', L('备注', 'Note'), { rows: 2 })}
  <div class="acts" style="justify-content:flex-end">${btn('save-prod-edit', L('保存', 'Save'), 'primary')}</div>`]; };

SH['job-new'] = () => { const dl = S.deals.filter(d => !d.lostAt && !d.deliveredAt); return [S.sheet.id ? L('改作业', 'Edit job') : L('排作业或演示', 'Schedule a job or demo'), `
  <div class="grid2">${fld('kind', L('这一次是', 'This is a'), { opts: optsOf(JKINDS) })}${fld('date', L('日期', 'Date'), { type: 'date' })}</div>
  <div class="grid2">${fld('dealId', L('哪一单（演示可以不选）', 'Deal (optional for a demo)'), { opts: [['', L('不属于任何一单', 'Not tied to a deal')], ...dl.map(d => [d.id, `${d.no} ${d.cust}`])] })}${fld('line', L('产品线', 'Line'), { opts: lineOpts() })}</div>
  ${fld('site', L('地点', 'Site'))}
  <div class="grid2">${fld('pilot', L('飞手', 'Pilot'))}${fld('acft', L('哪一架飞机', 'Aircraft'))}</div>
  ${S.sheet.id ? `<div class="note">${L('改了日期、地点或飞手，之前的放行就作废，要重新放行。', 'Changing the date, site or pilot voids the clearance; it must be cleared again.')}</div>` : ''}
  <div class="acts" style="justify-content:flex-end">${btn('save-job', L('保存', 'Save'), 'primary')}</div>`]; };

SH.job = () => {
  const j = S.jobs.find(x => x.id === S.sheet.id); if (!j) return [L('作业', 'Job'), gone()];
  const d = dealById(j.dealId), n = okCount(j), cl = cleared(j), dec = S.decisions['j-' + j.id];
  let h = `<dl class="kv"><dt>${L('日期', 'Date')}</dt><dd class="num">${fmtDate(j.date)}</dd><dt>${L('产品线', 'Line')}</dt><dd>${LINES[j.line]?.code || ''} · ${esc(lineName(j.line))}</dd>${d ? `<dt>${L('哪一单', 'Deal')}</dt><dd>${esc(d.no)} ${esc(d.cust)}</dd>` : ''}<dt>${L('地点', 'Site')}</dt><dd>${esc(j.site || '—')}</dd><dt>${L('飞手', 'Pilot')}</dt><dd>${esc(j.pilot || L('还没派', 'Not assigned'))}</dd><dt>${L('飞机', 'Aircraft')}</dt><dd>${esc(j.acft || L('还没定', 'Not set'))}</dd></dl>`;
  const lack = ['unit', 'pilot', 'caam', 'ins'].filter(k => (S.readyItems[k]?.status || 'no') !== 'yes');
  if (!j.doneAt && lack.length) h += `<div class="note"><span>${L('「就绪」里还没齐：', 'Not yet in place under Readiness: ')}${esc(lack.map(k => lab(READY, k)).join(L('、', ', ')))}</span>${btn('go', L('去看', 'Open'), 'small', 'data-v="ready"')}</div>`;
  h += `<h3>${L('起飞前检查', 'Pre-flight checks')}<span class="num">${n}/${NCHK}</span></h3><div class="gate">${Object.keys(CHECKS).map(k => { const c = j.checks?.[k]; return `<button type="button" class="chk" data-act="check" data-k="${k}" aria-pressed="${!!c}" ${j.doneAt ? 'disabled' : ''}><i>✓</i><span>${esc(lab(CHECKS, k))}</span>${c ? `<small>${fmtTime(c.ts)}</small>` : ''}</button>`; }).join('')}</div>`;
  if (j.doneAt) h += `<div class="note info">${L(`${fmtDate(j.doneAt)} 做完。`, `Done ${fmtDate(j.doneAt)}.`)} ${esc(j.report || '')}</div>`;
  else if (cl) h += `<div class="note info"><span>${L(`已放行（${fmtTime(dec.ts)}）。`, `Cleared (${fmtTime(dec.ts)}).`)}</span>${openBtn('job-done', L('做完了', 'Mark done'), 'primary small', j.id)}</div>`;
  else if (n < NCHK) h += `<div class="note bad">${L(`还差 ${NCHK - n} 项，不能放行。`, `${NCHK - n} check(s) missing. This flight cannot be cleared.`)}</div>`;
  else h += `<div class="note"><span>${dec ? L('放行之后资料改过，要重新放行。', 'Details changed after clearance; it must be cleared again.') : L('检查齐了，等负责人放行。', 'All checks are in. Waiting for the person in charge to clear it.')}</span>${S.isOwner ? btn('clear-job', L('放行', 'Clear this flight'), 'primary small') : ''}</div>`;
  if (!j.doneAt) h += `<div class="acts" style="justify-content:flex-end">${d ? openBtn('deal', L('看这一单', 'Open the deal'), 'small', d.id) : ''}${openBtn('job-new', L('改日期或飞手', 'Change date or pilot'), 'small', j.id)}</div>`;
  return [`${lab(JKINDS, j.kind)} · ${md(j.date)}`, h];
};

SH['job-done'] = () => [L('作业做完了', 'Job done'), `${fld('report', L('现场情况（做了多少、有没有异常）', 'What happened on site (work done, anything unusual)'), { rows: 4 })}
  <div class="acts" style="justify-content:flex-end">${btn('save-job-done', L('保存', 'Save'), 'primary')}</div>`];

SH.cat = () => [S.sheet.id ? L('改价目', 'Edit item') : L('加一项', 'Add an item'), `${ro()}
  <div class="grid2">${fld('line', L('产品线', 'Line'), { opts: lineOpts() })}${fld('kind', L('类型', 'Type'), { opts: optsOf(KINDS) })}</div>
  ${fld('name', L('名称（会出现在报价上）', 'Name (as it appears on quotes)'))}
  <div class="grid2">${fld('price', L(`价格（${S.settings.cur}，没定就留空）`, `Price (${S.settings.cur}; leave empty if not set)`), { mode: 'decimal' })}${fld('unit', L('单位（台、次、平方米、公顷）', 'Unit (unit, job, m², ha)'))}</div>
  ${fld('spec', L('规格（只写核实过的数字）', 'Spec (verified figures only)'), { rows: 2 })}${fld('on', L('状态', 'Status'), { opts: [['1', L('在卖', 'On sale')], ['0', L('停用', 'Off')]] })}
  ${S.isOwner ? `<div class="acts" style="justify-content:flex-end">${btn('save-cat', L('保存', 'Save'), 'primary')}</div>` : ''}`];

SH.ready = () => [lab(READY, S.sheet.id), `${ro()}${fld('status', L('现在的情况', 'Where it stands'), { opts: optsOf(RSTAT) })}${fld('note', L('备注（谁、哪一家、编号）', 'Note (who, which company, reference)'), { rows: 2 })}${fld('exp', L('到期日（证照、保险才需要）', 'Expiry (for certificates and insurance)'), { type: 'date' })}
  ${S.isOwner ? `<div class="acts" style="justify-content:flex-end">${btn('save-ready', L('保存', 'Save'), 'primary')}</div>` : ''}`];

SH.settings = () => [L('设置', 'Settings'), `
  <div class="grid2">${fld('company', L('公司名字', 'Company name'))}${fld('cur', L('货币', 'Currency'))}</div>
  <h3>${L('收钱的规则', 'Payment rules')}</h3>
  <div class="grid2">${fld('depPct', L('定金默认几成（%）', 'Default deposit (%)'), { mode: 'decimal' })}${fld('depDays', L('定金几天内要到', 'Deposit due within (days)'), { mode: 'numeric' })}</div>
  <div class="grid2">${fld('balDays', L('交付后几天内收尾款', 'Balance due after delivery (days)'), { mode: 'numeric' })}${fld('validDays', L('报价有效几天', 'Quote valid for (days)'), { mode: 'numeric' })}</div>
  <div class="grid2">${fld('followDays', L('报价发出几天后提醒跟进', 'Remind to follow up after (days)'), { mode: 'numeric' })}${fld('partner', L('合作伙伴（生产方）', 'Production partner'))}</div>
  <h3>${L('飞机的实际数字（只填核实过的）', 'Your aircraft’s real figures (verified only)')}</h3>
  <div class="grid2">${fld('cleanM2', L('清洗：一架次洗多少平方米', 'Cleaning: m² per flight'), { mode: 'decimal' })}${fld('agriHa', L('农业：一架次喷多少公顷', 'Agriculture: ha per flight'), { mode: 'decimal' })}${fld('cargoKg', L('载重：一趟最多多少公斤', 'Heavy-lift: kg per trip'), { mode: 'decimal' })}</div>
  <div class="acts" style="justify-content:flex-end">${btn('save-settings', L('保存', 'Save'), 'primary')}</div>`];

function renderSheet() {
  if (!S.sheet) return;
  const [title, body] = SH[S.sheet.type]();
  const el = $('#sheet');
  const y = el.firstElementChild?.scrollTop || 0;
  el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="panel-top"><h2>${esc(title)}</h2>${btn('close', S.sheet.back ? L('返回', 'Back') : L('关闭', 'Close'), 'small')}</div>${body}</div>`;
  el.hidden = false;
  el.firstElementChild.scrollTop = y;
  sheetLive();
}
function sheetLive() {
  const sh = S.sheet; if (!sh) return;
  if (sh.type === 'quote') { const e = $('#qtot'); if (e) e.textContent = `${L('合计', 'Total')} ${money(sh.lines.reduce((s, l) => s + num(l.qty) * num(l.price), 0))}`; }
}

// ---------------------------------------------------------------- AI (only ever on a tap)
function aiErr(e) {
  const c = e && e.code;
  if (c === 'not_granted' || c === 'not_declared' || c === 'sampling_disabled') { S.hasAI = false; return L('这里用不了 AI，请自己填。', 'AI is not available here. Please fill it in yourself.'); }
  if (c === 'rate_limited') return L('AI 现在太忙，过一会儿再试。', 'AI is busy. Try again in a moment.');
  if (c === 'refused') return L('AI 不肯写这一段，请自己写。', 'AI declined this one. Please write it yourself.');
  if (c === 'cancelled') return '';
  return L('AI 这次没写出来，再试一次。', 'AI could not produce this. Try again.');
}
const trLang = () => (S.lang === 'zh' ? 'Simplified Chinese' : 'English');
async function aiRead() {
  const sh = S.sheet, raw = String(sh.vals.raw || '').trim();
  if (!raw) return toast(L('先把客户的原话贴进来。', 'Paste the customer’s message first.'));
  const msg = $('#aimsg'); if (msg) msg.textContent = L('AI 正在读…', 'AI is reading…');
  const prompt = `You read one inquiry sent to a drone company in Malaysia and fill in a form. The company has four product lines: "clean" (drone cleaning of facades, glass and solar panels), "cargo" (heavy-lift transport), "agri" (crop spraying and mapping), "fire" (firefighting support). It sells machines (kind "sale") and also does the work as a service (kind "svc").
Return JSON only, with these keys: "cust" (company or person, "" if not stated), "contact" (contact person), "phone", "email", "area" (town or state), "line" (clean|cargo|agri|fire), "kind" (sale|svc), "need" (one short sentence in ${trLang()} saying what they want), "tr" (the whole message translated into ${trLang()}; "" if it is already in that language), "intake" (object).
"intake" keys depend on the line. clean: height (metres, number), area (square metres, number), surface (glass|wall|pv|roof), water (y|n), crowd (y|n). cargo: weight (kg of heaviest item), load (total kg), dist (metres), climb (metres). agri: area (hectares), crop, chem, terrain (flat|hill|wet). fire: site, ert (y|n), use (scout|watch|demo).
Use "" for anything the message does not state. Never guess or invent a value.
Message:
"""${raw.slice(0, 4000)}"""`;
  try {
    const r = await sample.json(prompt, { cache: false });
    if (S.sheet !== sh) return;
    const v = sh.vals, put = (k, x) => { if (typeof x === 'string' && x.trim() && !String(v[k] || '').trim()) v[k] = x.trim(); };
    ['cust', 'contact', 'phone', 'email', 'area', 'need'].forEach(k => put(k, r?.[k]));
    if (LINES[r?.line]) v.line = r.line;
    if (KINDS[r?.kind]) v.kind = r.kind;
    v.tr = typeof r?.tr === 'string' ? r.tr : '';
    for (const [k, , , t, o] of INTAKE[v.line]) {
      const x = r?.intake?.[k]; if (x == null || x === '') continue;
      const s = String(x).trim();
      if (t === 'n' ? num(s) > 0 : t === 'yn' ? !!YN[s] : t === 'o' ? !!o[s] : !!s) v['ix_' + k] = t === 'n' ? String(num(s)) : s;
    }
    renderSheet(); toast(L('填好了，请你核对一遍再保存。', 'Filled in. Check it before you save.'));
  } catch (e) { if (S.sheet === sh) { const m = aiErr(e); renderSheet(); if (m) toast(m); } }
}
async function aiDraft() {
  const sh = S.sheet, d = dealById(sh.id); if (!d) return;
  const kind = sh.vals.dkind, lang = { en: 'English', ms: 'Malay (Bahasa Malaysia)', zh: 'Simplified Chinese' }[sh.vals.dlang] || 'English';
  const msg = $('#aimsg'); if (msg) msg.textContent = L('AI 正在写…', 'AI is writing…');
  const t = total(d), open = miles(d).filter(m => m.open);
  const facts = [`Our company: ${S.settings.company || 'HDJ Drone Technology'} (Malaysia)`, `Customer: ${d.cust}${d.contact ? ', contact ' + d.contact : ''}`, `Product line: ${LINES[lineOf(d)].n[1]} drones; ${d.kind === 'sale' ? 'they are buying a machine' : 'we do the work as a service'}`, d.need ? `What they asked for: ${d.need}` : ''];
  if (t) facts.push(`Quote Q-${d.no}: ${d.items.map(i => `${i.name} x${num(i.qty)} at ${money(i.price)}`).join('; ')}. Total ${money(t)}. Deposit ${num(d.depPct)}% = ${money(depAmt(d))} on acceptance. Valid ${num(d.validDays) || S.settings.validDays} days.`);
  if (d.sentAt) facts.push(`The quote was sent on ${fmtDate(d.sentAt)}.`);
  if (kind === 'remind') facts.push(open.length ? `Outstanding: ${open.map(m => `${MILE[m.k][1]} ${money(m.open)}${m.due ? ' due ' + fmtDate(m.due) : ''}`).join('; ')}.` : 'Nothing is outstanding.');
  const task = { quote: 'a short cover note to go with the quote', follow: 'a short, polite follow-up asking whether they have had a chance to look at the quote and whether anything is unclear', remind: 'a short, polite payment reminder that states the amount and due date exactly as given' }[kind] || 'a short note';
  const prompt = `Write ${task}, in ${lang}, for the company below to send to its customer by WhatsApp or email.
Rules: use only the facts given. Do not state any price, date, performance figure, capability or promise that is not in the facts. Do not name suppliers or partners. If you mention flying, say flights take place only once the applicable CAAM approvals are in place. Under 130 words. No subject line. Sign off with the company name.
Facts:
${facts.filter(Boolean).join('\n')}
Return JSON only: {"text": the message in ${lang}, "tr": the same message in ${trLang()} ("" if that is the same language)}`;
  try {
    const r = await sample.json(prompt, { cache: false });
    if (S.sheet !== sh) return;
    sh.vals.aitext = String(r?.text || '').trim(); sh.vals.aitr = String(r?.tr || '').trim();
    renderSheet(); if (!sh.vals.aitext) toast(aiErr({}));
  } catch (e) { if (S.sheet === sh) { const m = aiErr(e); renderSheet(); if (m) toast(m); } }
}

// ---------------------------------------------------------------- actions
let acting = false, confirmT = 0;
async function run(fn) {
  if (acting) return;
  acting = true;
  document.querySelectorAll('#sheet .btn').forEach(b => { b.disabled = true; });
  try { await fn(); }
  catch (e) { toast(errText(e)); }
  finally { acting = false; if (S.sheet) renderSheet(); }
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(L('已复制', 'Copied')); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* fall through */ }
    ta.remove(); toast(ok ? L('已复制', 'Copied') : L('复制不了，请长按文字自己复制。', 'Could not copy. Press and hold the text to copy it.'));
  }
}
function go(view) {
  if (!VIEWS.includes(view)) view = 'today';
  S.view = view;
  if (location.hash !== '#' + view) { try { history.replaceState(null, '', '#' + view); } catch { location.hash = '#' + view; } }
  render(); window.scrollTo(0, 0);
  $('#nav [aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const cur = () => dealById(S.sheet?.id);
const upd = (d, patch) => Store.update('deals/' + d.id, patch);
const days = (k, dflt) => (num(S.settings[k]) || dflt) * DAY;

const ACT = {
  go(el) { const back = S.sheet; if (back) { S.sheet.back = null; closeSheet(); } go(el.dataset.v); },
  lang() { S.lang = S.lang === 'zh' ? 'en' : 'zh'; LS.set('tower-lang', S.lang); render(); if (S.sheet) renderSheet(); },
  filter(el) { S.filter[el.dataset.group] = el.dataset.v; render(); },
  open(el) { openSheet(el.dataset.sheet, el.dataset.id || null, { k: el.dataset.k, dealId: el.dataset.deal, kind: el.dataset.kind }); },
  close() { if (!acting) closeSheet(); },
  'add-line'() { S.sheet.lines.push({ name: '', qty: '1', price: '' }); renderSheet(); },
  'del-line'(el) { S.sheet.lines.splice(+el.dataset.i, 1); renderSheet(); },
  'ai-read'() { run(aiRead); },
  'ai-draft'() { run(aiDraft); },
  'copy-quote'() { const d = cur(); if (d) copyText(quoteText(d)); },
  'copy-draft'() { copyText(String(val('aitext'))); },

  'save-deal'() {
    const sh = S.sheet, v = sh.vals, cust = String(v.cust || '').trim();
    if (!cust) return toast(L('先填客户名字。', 'Enter the customer’s name first.'));
    const line = LINES[v.line] ? v.line : 'clean', intake = {};
    for (const [k] of INTAKE[line]) { const s = String(v['ix_' + k] ?? '').trim(); if (s) intake[k] = s; }
    const base = { cust, contact: String(v.contact || '').trim(), phone: String(v.phone || '').trim(), email: String(v.email || '').trim(), area: String(v.area || '').trim(), src: v.src, line, kind: KINDS[v.kind] ? v.kind : 'svc', need: String(v.need || '').trim(), raw: String(v.raw || '').trim(), intake };
    run(async () => {
      if (sh.id) { await upd({ id: sh.id }, base); closeSheet(); toast(L('已保存。', 'Saved.')); return; }
      let n = S.deals.filter(d => d.line === line && !d.demo).length + 1; const code = LINES[line].code;
      while (S.deals.some(d => d.no === `${code}-${String(n).padStart(3, '0')}`)) n++;
      const id = newId();
      await Store.set('deals/' + id, { ...base, no: `${code}-${String(n).padStart(3, '0')}`, items: [], depPct: num(S.settings.depPct), rcpts: [], log: [{ ts: Date.now(), by: who(), text: L('收到询盘。', 'Inquiry received.') }], ts: Date.now(), by: who() });
      S.sheet = null; openSheet('deal', id); toast(L('记下来了。下一步：做报价。', 'Logged. Next: build the quote.'));
    });
  },
  'save-quote'() {
    const sh = S.sheet, d = cur(); if (!d) return;
    const items = sh.lines.filter(l => String(l.name).trim()).map(l => ({ name: String(l.name).trim(), qty: num(l.qty) || 1, price: num(l.price) }));
    if (!items.length) return toast(L('至少要有一行项目。', 'Add at least one line.'));
    if (items.some(i => !(i.price > 0))) return toast(L('每一行都要有单价。', 'Every line needs a unit price.'));
    const patch = { items, depPct: Math.min(100, Math.max(0, num(sh.vals.depPct))), validDays: num(sh.vals.validDays) || num(S.settings.validDays) || 14, terms: String(sh.vals.terms || '').trim() };
    const changed = qhash({ ...d, ...patch }) !== qhash(d);
    if (changed) { patch.review = null; if (d.sentAt) { patch.sentAt = 0; patch.validUntil = 0; patch.follow = 0; patch.log = logged(d, L('报价改了，要重新批准、重新发。', 'Quote changed: needs approval and sending again.')); } }
    run(async () => { await upd(d, patch); closeSheet(); toast(L('报价已保存。', 'Quote saved.')); });
  },
  review() { const d = cur(); if (d) run(async () => { await upd(d, { review: { hash: qhash(d), by: who(), ts: Date.now() } }); toast(L('已送去批准。', 'Sent for approval.')); }); },
  approve() {
    const d = cur(); if (!d || !S.isOwner) return;
    run(async () => { await Store.set('decisions/q-' + d.id, { type: 'quote', ref: d.id, hash: qhash(d), total: total(d), by: who(), ts: Date.now() }); toast(L('已批准。可以发给客户了。', 'Approved. It can go to the customer.')); });
  },
  sent() {
    const d = cur(); if (!d) return;
    if (!approved(d)) return toast(L('这份报价还没批准，不能标成已发出。', 'This quote is not approved, so it cannot be marked sent.'));
    const now = Date.now();
    run(async () => { await upd(d, { sentAt: now, validUntil: dayStart() + (num(d.validDays) || 14) * DAY, follow: dayStart() + days('followDays', 3), log: logged(d, L(`报价 ${money(total(d))} 已发给客户。`, `Quote ${money(total(d))} sent to the customer.`)) }); toast(L('记下了。到日子没回音，我会提醒你跟进。', 'Noted. If they go quiet, the tower will remind you to follow up.')); });
  },
  won() { const d = cur(); if (d) run(async () => { await upd(d, { wonAt: Date.now(), depDue: dayStart() + days('depDays', 7), follow: 0, log: logged(d, L('客户接受报价。', 'Customer accepted the quote.')) }); toast(depAmt(d) ? L(`成交。等定金 ${money(depAmt(d))}。`, `Won. Waiting for the ${money(depAmt(d))} deposit.`) : L('成交。', 'Won.')); }); },
  delivered() { const d = cur(); if (d) run(async () => { await upd(d, { deliveredAt: Date.now(), balDue: dayStart() + days('balDays', 14), log: logged(d, L('已交付。', 'Delivered.')) }); toast(L('已交付。尾款开始计日。', 'Delivered. The balance is now running.')); }); },
  'save-lost'() { const d = cur(), why = String(val('why')).trim(); if (d) run(async () => { await upd(d, { lostAt: Date.now(), lostWhy: why, log: logged(d, L('丢单：', 'Lost: ') + (why || '—')) }); closeSheet(); }); },
  reopen() { const d = cur(); if (d) run(async () => { await upd(d, { lostAt: 0, lostWhy: '', log: logged(d, L('重新打开。', 'Reopened.')) }); }); },
  'save-pay'() {
    const d = cur(), v = S.sheet.vals, amt = num(v.amt); if (!d) return;
    if (!(amt > 0)) return toast(L('填收到的金额。', 'Enter the amount received.'));
    const k = MILE[v.k] ? v.k : 'dep', was = depOk(d);
    const rcpts = [...(d.rcpts || []), { k, amt, ts: dateTs(v.date) || Date.now(), ref: String(v.ref || '').trim(), by: who() }];
    run(async () => {
      await upd(d, { rcpts, log: logged(d, L(`收到${MILE[k][0]} ${money(amt)}。`, `${MILE[k][1]} ${money(amt)} received.`)) });
      closeSheet();
      toast(!was && depOk({ ...d, rcpts }) ? (d.kind === 'sale' ? L('定金到齐。可以下生产单了。', 'Deposit complete. You can place the production order.') : L('定金到齐。可以排作业了。', 'Deposit complete. You can schedule the job.')) : L('已记录。', 'Recorded.'));
    });
  },
  'save-note'() {
    const d = cur(), v = S.sheet.vals, text = String(v.text || '').trim(); if (!d) return;
    const f = dateTs(v.follow);
    if (!text && f === (d.follow || 0)) return toast(L('写一句发生了什么，或者改跟进日。', 'Write what happened, or change the follow-up date.'));
    run(async () => { await upd(d, { follow: f, ...(text ? { log: logged(d, text) } : {}) }); closeSheet(); toast(L('已保存。', 'Saved.')); });
  },
  'save-prod'() {
    const d = cur(), v = S.sheet.vals; if (!d) return;
    const ok = depOk(d), why = String(v.why || '').trim();
    if (!ok && !S.isOwner) return toast(L('定金没到，不能下生产单。', 'No production order before the deposit is in.'));
    if (!ok && !why) return toast(L('破例下单要写原因。', 'Give the reason for the exception.'));
    if (!String(v.item || '').trim()) return toast(L('写要做什么机器。', 'Say which machine to build.'));
    const id = newId();
    run(async () => {
      await Store.set('prod/' + id, { dealId: d.id, item: String(v.item).trim(), qty: num(v.qty) || 1, partner: String(v.partner || '').trim(), promised: dateTs(v.promised), status: 'ordered', note: String(v.note || '').trim(), override: ok ? '' : why, ts: Date.now(), by: who() });
      await upd(d, { log: logged(d, ok ? L('已下生产单。', 'Production order placed.') : L('破例下生产单：', 'Production ordered by exception: ') + why) });
      closeSheet(); toast(L('生产单已下。', 'Production order placed.'));
    });
  },
  'save-prod-edit'() {
    const p = S.prod.find(x => x.id === S.sheet.id), v = S.sheet.vals; if (!p) return;
    run(async () => { await Store.update('prod/' + p.id, { status: PSTAT[v.status] ? v.status : 'ordered', promised: dateTs(v.promised), serials: String(v.serials || '').trim(), note: String(v.note || '').trim() }); closeSheet(); toast(L('已保存。', 'Saved.')); });
  },
  'save-job'() {
    const sh = S.sheet, v = sh.vals, date = dateTs(v.date), d = dealById(v.dealId);
    if (!date) return toast(L('选一个日期。', 'Pick a date.'));
    const kind = JKINDS[v.kind] ? v.kind : 'demo';
    if (kind !== 'demo' && !d) return toast(L('收费试点和正式作业要选是哪一单。', 'A paid pilot or a job must be tied to a deal.'));
    if (kind !== 'demo' && !depOk(d)) return toast(L('这一单的定金还没到，只能排演示。', 'That deal’s deposit is not in. Only a demo can be scheduled.'));
    const base = { kind, line: d ? lineOf(d) : (LINES[v.line] ? v.line : 'clean'), date, site: String(v.site || '').trim(), pilot: String(v.pilot || '').trim(), acft: String(v.acft || '').trim(), dealId: d?.id || '' };
    run(async () => {
      if (sh.id) await Store.update('jobs/' + sh.id, base);
      else await Store.set('jobs/' + newId(), { ...base, checks: {}, ts: Date.now(), by: who() });
      closeSheet(); toast(L(`排好了。飞之前要过 ${NCHK} 项检查。`, `Scheduled. ${NCHK} checks stand between this and take-off.`));
    });
  },
  check(el) {
    const j = S.jobs.find(x => x.id === S.sheet?.id); if (!j || j.doneAt) return;
    const checks = { ...(j.checks || {}) }, k = el.dataset.k;
    if (checks[k]) delete checks[k]; else checks[k] = { by: who(), ts: Date.now() };
    run(() => Store.update('jobs/' + j.id, { checks }));
  },
  'clear-job'() {
    const j = S.jobs.find(x => x.id === S.sheet?.id); if (!j || !S.isOwner) return;
    if (okCount(j) < NCHK) return toast(L('检查没齐，不能放行。', 'Checks are incomplete. This flight cannot be cleared.'));
    run(async () => { await Store.set('decisions/j-' + j.id, { type: 'job', ref: j.id, hash: jobHash(j), by: who(), ts: Date.now() }); toast(L('已放行。', 'Cleared.')); });
  },
  'save-job-done'() {
    const j = S.jobs.find(x => x.id === S.sheet?.id); if (!j) return;
    if (!cleared(j)) return toast(L('没放行的作业不能标成做完。', 'A flight that was not cleared cannot be marked done.'));
    run(async () => { await Store.update('jobs/' + j.id, { doneAt: Date.now(), report: String(val('report')).trim() }); closeSheet(); toast(L('已记录。', 'Recorded.')); });
  },
  'save-cat'() {
    const sh = S.sheet, v = sh.vals; if (!S.isOwner) return;
    if (!String(v.name || '').trim()) return toast(L('写名称。', 'Enter a name.'));
    const data = { line: LINES[v.line] ? v.line : 'clean', kind: KINDS[v.kind] ? v.kind : 'svc', name: String(v.name).trim(), unit: String(v.unit || '').trim(), price: num(v.price) || 0, spec: String(v.spec || '').trim(), on: v.on !== '0' };
    run(async () => { if (sh.id) await Store.update('catalog/' + sh.id, data); else await Store.set('catalog/' + newId(), { ...data, ts: Date.now() }); closeSheet(); toast(L('已保存。', 'Saved.')); });
  },
  'save-ready'() {
    const sh = S.sheet, v = sh.vals; if (!S.isOwner) return;
    run(async () => { await Store.set('ready/' + sh.id, { status: RSTAT[v.status] ? v.status : 'no', note: String(v.note || '').trim(), exp: dateTs(v.exp), ts: Date.now() }); closeSheet(); toast(L('已保存。', 'Saved.')); });
  },
  'save-settings'() {
    const v = S.sheet.vals; if (!S.isOwner) return;
    const data = { company: String(v.company || '').trim(), cur: String(v.cur || 'RM').trim() || 'RM', depPct: Math.min(100, Math.max(0, num(v.depPct))), depDays: num(v.depDays) || 7, balDays: num(v.balDays) || 14, validDays: num(v.validDays) || 14, followDays: num(v.followDays) || 3, partner: String(v.partner || '').trim(), params: { cleanM2: num(v.cleanM2) || 0, agriHa: num(v.agriHa) || 0, cargoKg: num(v.cargoKg) || 0 } };
    run(async () => { await Store.set('settings/main', data); closeSheet(); toast(L('已保存。', 'Saved.')); });
  },
  // Sample records are flagged when written, so clearing them never touches real ones.
  'clear-demo'(el) {
    if (!S.isOwner) return;
    if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = L('再点一次，确认清除', 'Tap again to confirm'); clearTimeout(confirmT); confirmT = setTimeout(() => render(), 5000); return; }
    clearTimeout(confirmT);
    const jobs = [];
    for (const d of S.deals.filter(x => x.demo)) jobs.push(() => Store.del('deals/' + d.id), ...(S.decisions['q-' + d.id] ? [() => Store.del('decisions/q-' + d.id)] : []));
    for (const j of S.jobs.filter(x => x.demo)) jobs.push(() => Store.del('jobs/' + j.id), ...(S.decisions['j-' + j.id] ? [() => Store.del('decisions/j-' + j.id)] : []));
    for (const p of S.prod.filter(x => x.demo)) jobs.push(() => Store.del('prod/' + p.id));
    run(async () => { for (const f of jobs) await f(); toast(L('示范数据已清除。', 'Sample data cleared.')); });
  },
};

document.addEventListener('click', e => {
  if (e.target.id === 'sheet') { if (S.sheet && !S.sheet.form && !acting) { S.sheet.back = null; closeSheet(); } return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) fn(el);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet && !acting) closeSheet(); });
$('#sheet').addEventListener('input', e => {
  const el = e.target, sh = S.sheet; if (!sh) return;
  if (el.dataset.k) sh.vals[el.dataset.k] = el.value;
  if (el.dataset.line != null && sh.lines[+el.dataset.line]) sh.lines[+el.dataset.line][el.dataset.lk] = el.value;
  sheetLive();
});
$('#sheet').addEventListener('change', e => {
  const el = e.target, sh = S.sheet; if (!sh) return;
  // Switching the product line swaps the questions underneath.
  if (sh.type === 'deal-new' && el.dataset.k === 'line') renderSheet();
  // A name picked from the price list brings its price with it.
  if (sh.type === 'quote' && el.dataset.lk === 'name') {
    const i = +el.dataset.line, c = S.catalog.find(x => x.name === el.value.trim());
    if (c && num(c.price) > 0 && !String(sh.lines[i].price).trim()) { sh.lines[i].price = String(c.price); const inp = $(`#ql-p${i}`); if (inp) inp.value = sh.lines[i].price; sheetLive(); }
  }
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS.includes(v) && v !== S.view) go(v); });

// ---------------------------------------------------------------- start
async function boot() {
  const h = location.hash.slice(1); if (VIEWS.includes(h)) S.view = h;
  render(); clock(); setInterval(clock, 20000);
  const use = n => (window.claude && typeof window.claude.use === 'function' ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null));
  const [db, user, smp] = await Promise.all([use('db'), use('user'), use('sample')]);
  Store.start(db); S.mode = Store.mode;
  sample = smp; S.hasAI = !!smp;
  if (db && user) {
    const [edit, write, uid] = await Promise.all([user.canEdit(), user.can('data.write'), typeof user.id === 'function' ? user.id() : null].map(p => Promise.resolve(p).catch(() => null)));
    S.isOwner = !!edit; S.canWrite = write; S.uid = uid || null;
  } else S.isOwner = !db;

  const seen = new Set();
  const timer = setTimeout(() => { if (!S.ready) { S.stale = true; refresh(); } }, 10000);
  const need = ['deals', 'catalog', 'jobs'];
  const mark = c => { seen.add(c); if (!S.ready && need.every(n => seen.has(n))) { S.ready = true; S.stale = false; clearTimeout(timer); } refresh(); };
  const sub = (coll, opts, apply) => Store.watch(coll, opts, rows => { apply(rows); mark(coll); }, () => { if (!seen.has(coll) && need.includes(coll)) { S.stale = true; refresh(); } });
  const byId = rows => Object.fromEntries(rows.map(r => [r.id, r]));
  sub('deals', { orderBy: 'ts', dir: 'desc', limit: 500 }, r => { S.deals = r; });
  sub('catalog', { orderBy: 'ts' }, r => { S.catalog = r; });
  sub('jobs', { orderBy: 'ts', dir: 'desc', limit: 300 }, r => { S.jobs = r; });
  sub('prod', { orderBy: 'ts', dir: 'desc', limit: 300 }, r => { S.prod = r; });
  sub('ready', {}, r => { S.readyItems = byId(r); });
  sub('decisions', { orderBy: 'ts', dir: 'desc', limit: 800 }, r => { S.decisions = byId(r); });
  sub('settings', {}, r => { const m = r.find(x => x.id === 'main'); if (m) S.settings = { ...S.settings, ...m }; });
}
boot();
})();
