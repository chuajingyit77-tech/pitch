// Walk-through of the Tower app against an in-memory stand-in for the artifact runtime.
// Run: node test/walkthrough.cjs   (expects "ERRORS: none")
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const html = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0}[hidden]{display:none!important}</style></head><body>' + fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8') + '</body></html>';
const OUT = process.env.SHOTS || require('os').tmpdir();
const fake = role => `
(() => {
  const data = {}; const subs = [];
  const snapDoc = (id, v) => ({ id, exists: v !== undefined, data: () => v === undefined ? undefined : JSON.parse(JSON.stringify(v)), metadata: { fromCache: false } });
  const fire = c => subs.filter(s => s.c === c).forEach(s => s.run());
  const query = (c, o = {}) => ({
    orderBy(f, d) { return query(c, { ...o, f, d }); }, limit(n) { return query(c, { ...o, n }); },
    onSnapshot(next) {
      const s = { c, run() { let rows = Object.entries(data[c] || {}); if (o.f) rows.sort((a, b) => ((a[1][o.f] ?? 0) - (b[1][o.f] ?? 0)) * (o.d === 'desc' ? -1 : 1)); if (o.n) rows = rows.slice(0, o.n);
        next({ docs: rows.map(([id, v]) => snapDoc(id, v)), metadata: { fromCache: false } }); } };
      subs.push(s); setTimeout(() => s.run(), 20); return () => {};
    },
  });
  const adminOnly = ['catalog', 'ready', 'decisions', 'settings'];
  const db = {
    collection: c => query(c),
    doc(p) { const [c, id] = p.split('/'); const guard = () => { if (adminOnly.includes(c) && '${role}' !== 'owner') throw { code: 'invalid_argument' }; };
      return {
        async get() { return snapDoc(id, data[c]?.[id]); },
        async set(v) { guard(); (data[c] ||= {})[id] = JSON.parse(JSON.stringify(v)); fire(c); },
        async update(v) { guard(); if (!data[c]?.[id]) throw { code: 'invalid_argument' }; Object.assign(data[c][id], JSON.parse(JSON.stringify(v))); fire(c); },
        async delete() { guard(); if (data[c]) delete data[c][id]; fire(c); },
      }; },
  };
  window.__data = data; window.__seed = (c, id, v) => { (data[c] ||= {})[id] = v; fire(c); };
  const sample = Object.assign(async () => ({ text: 'x' }), { json: async p => { window.__lastPrompt = p; await new Promise(r => setTimeout(r, 40));
    if (/fill in a form/.test(p)) return { cust: 'Suria Solar O&M Sdn Bhd', contact: 'Aiman', phone: '', email: 'aiman@example.com', area: 'Kulim, Kedah', line: 'clean', kind: 'svc', need: '想给屋顶光伏板做无人机清洗，先报个价', tr: '我们在居林有一片屋顶光伏，大约 4200 平方米，想了解无人机清洗。', intake: { area: 4200, surface: 'pv', water: 'y', height: '' } };
    return { text: 'Dear Aiman, please find our quotation attached. Flights take place only once the applicable CAAM approvals are in place.\\nHDJ Drone Technology', tr: '您好 Aiman，附上我们的报价。飞行只在适用的 CAAM 批准到位后进行。' }; } });
  const user = { canEdit: async () => '${role}' === 'owner', can: async () => true, id: async () => 'u_${role}' };
  window.claude = { use: async n => ({ db, user, sample })[n] ?? null };
})();`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (role, vp, scheme) => {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, colorScheme: scheme || 'light' }); const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(role + ' pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(role + ' console: ' + m.text()); });
    await page.route('http://app.test/', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    await page.addInitScript(fake(role)); await page.goto('http://app.test/'); await page.waitForSelector('.head');
    if (!(await page.evaluate(() => !!window.__data))) throw new Error('fake runtime missing'); return page;
  };
  const log = (...a) => console.log(...a);
  let p = await mk('owner', { width: 390, height: 820 });
  const click = async s => { await p.locator(s).first().click(); await p.waitForTimeout(140); };
  const fill = async (k, v) => p.locator(`#sheet [data-k="${k}"]`).fill(v);
  const sel = async (k, v) => p.locator(`#sheet [data-k="${k}"]`).selectOption(v);
  const text = async s => (await p.locator(s).first().innerText()).replace(/\s+/g, ' ');
  const has = async s => (await p.locator(s).count()) > 0;
  const D = () => p.evaluate(() => Object.values(window.__data.deals || {}));
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });

  // SEED_DIR=<folder of collection-id.json files>: load them, take two pictures, stop.
  if (process.env.SEED_DIR) {
    const docs = fs.readdirSync(process.env.SEED_DIR).filter(f => f.endsWith('.json')).map(f => { const i = f.indexOf('-'); return [f.slice(0, i), f.slice(i + 1, -5), JSON.parse(fs.readFileSync(path.join(process.env.SEED_DIR, f), 'utf8'))]; });
    await p.evaluate(ds => ds.forEach(([c, id, v]) => window.__seed(c, id, v)), docs); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(OUT, 'seed-today.png'), fullPage: true });
    log('today:', (await p.locator('#main .bay h2').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')).join(' | '));
    await click('[data-v="board"]'); log('board:', (await p.locator('#main .bay h2').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')).join(' | '));
    log('next steps:', (await p.locator('#main .strip .nx').allInnerTexts()).join(' | '));
    for (const v of ['money', 'prod', 'jobs', 'catalog', 'ready', 'crew']) await click(`[data-v="${v}"]`);
    for (const id of ['demo-b', 'demo-f', 'demo-g']) { await click('[data-v="board"]'); await click(`#main .strip[data-id="${id}"]`); await p.keyboard.press('Escape'); }
    console.log('ERRORS:', errors.length ? errors : 'none'); await browser.close(); return;
  }
  await p.evaluate(() => { window.__seed('catalog', 'c1', { line: 'clean', kind: 'svc', name: 'Solar panel cleaning', unit: 'm²', price: 0, ts: 1 }); window.__seed('catalog', 'c2', { line: 'clean', kind: 'sale', name: 'Cleaning drone', unit: 'unit', price: 88000, ts: 2 }); });
  await p.waitForTimeout(100);
  log('empty today:', (await text('#main .empty')).slice(0, 30), '| gaps:', await p.locator('#main .bay .row').count());
  await shot('01-empty');

  // service deal, start to finish
  await click('[data-sheet="deal-new"]');
  await fill('raw', 'Kami ada bumbung solar di Kulim, lebih kurang 4200 meter persegi. Boleh quote cuci guna dron?');
  await click('[data-act="ai-read"]'); await p.waitForTimeout(200);
  log('ai filled:', await p.locator('#f-cust').inputValue(), '|', await p.locator('#f-ix_area').inputValue(), '|', await p.locator('#f-ix_surface').inputValue());
  await click('[data-act="save-deal"]'); await p.waitForTimeout(200);
  log('deal no:', (await D())[0].no, '| missing note:', (await text('#sheet .note')).slice(0, 40));
  log('send blocked before quote:', !(await has('#sheet [data-act="sent"]')));
  await click('#sheet [data-sheet="quote"]');
  await p.locator('#ql-n0').fill('Solar panel cleaning'); await p.locator('#ql-q0').fill('4200'); await p.locator('#ql-p0').fill('1.5');
  log('quote total:', await text('#qtot'));
  await click('[data-act="save-quote"]');
  log('approve shown, sent hidden:', await has('#sheet [data-act="approve"]'), !(await has('#sheet [data-act="sent"]')));
  await click('#sheet [data-act="approve"]'); await p.waitForTimeout(150);
  log('after approve, sent shown:', await has('#sheet [data-act="sent"]'));
  // changing a figure voids the approval
  await click('#sheet [data-sheet="quote"]'); await p.locator('#ql-p0').fill('1.6'); await click('[data-act="save-quote"]');
  log('edit voids approval:', await has('#sheet [data-act="approve"]') && !(await has('#sheet [data-act="sent"]')));
  await click('#sheet [data-act="approve"]'); await click('#sheet [data-act="sent"]');
  await shot('02-deal-quoted');
  await click('#sheet [data-act="won"]');
  log('job before deposit → demo only:', (await text('#sheet [data-sheet="job-new"]')));
  await click('#sheet [data-sheet="pay"]'); log('deposit prefilled:', await p.locator('#f-amt').inputValue()); await fill('ref', 'TT-001'); await click('[data-act="save-pay"]'); await p.waitForTimeout(150);
  log('toast:', await text('#toast'));
  await click('#sheet [data-sheet="job-new"]'); await fill('date', '2026-12-18'); await fill('pilot', 'Partner pilot'); await click('[data-act="save-job"]'); await p.waitForTimeout(150);
  log('deliver disabled before job done:', await p.locator('#sheet [data-act="delivered"]').isDisabled());
  await click('#sheet .row[data-sheet="job"]');
  log('clear hidden with 0 checks:', !(await has('#sheet [data-act="clear-job"]')), '|', (await text('#sheet .note.bad')).slice(0, 20));
  for (let i = 0; i < 7; i++) { await p.locator('#sheet .chk[aria-pressed="false"]').first().click(); await p.waitForTimeout(90); }
  await shot('03-job-gate');
  await click('#sheet [data-act="clear-job"]'); await p.waitForTimeout(150);
  log('cleared:', (await text('#sheet .note.info')).slice(0, 12));
  await click('#sheet [data-sheet="job-done"]'); await fill('report', '4200 m² cleaned.'); await click('[data-act="save-job-done"]'); await p.waitForTimeout(150);
  await click('#sheet [data-act="close"]'); await p.waitForTimeout(150);
  await click('#sheet [data-act="delivered"]'); await p.waitForTimeout(150);
  await click('#sheet [data-sheet="pay"]'); log('balance prefilled:', await p.locator('#f-amt').inputValue()); await click('[data-act="save-pay"]'); await p.waitForTimeout(200);
  log('stage:', await text('#sheet .strip .pill'));
  if (await has('#sheet #f-dkind')) { await click('#sheet [data-act="ai-draft"]'); await p.waitForTimeout(200); }
  await p.keyboard.press('Escape');

  // machine sale: the deposit gate
  await click('[data-sheet="deal-new"]'); await fill('cust', 'Utara Facility Services'); await sel('kind', 'sale'); await fill('need', '想买一台清洗无人机'); await click('[data-act="save-deal"]'); await p.waitForTimeout(200);
  await click('#sheet [data-sheet="quote"]'); await p.locator('#ql-n0').fill('Cleaning drone'); await p.locator('#ql-n0').dispatchEvent('change'); await p.waitForTimeout(80);
  log('catalog price filled:', await p.locator('#ql-p0').inputValue());
  await click('[data-act="save-quote"]'); await click('#sheet [data-act="approve"]'); await click('#sheet [data-act="sent"]'); await click('#sheet [data-act="won"]');
  log('prod gate note:', (await text('#sheet .note')).slice(0, 24), '| exception btn:', await has('#sheet [data-sheet="prod-new"]'));
  await click('#sheet [data-sheet="pay"]'); await click('[data-act="save-pay"]'); await p.waitForTimeout(150);
  await click('#sheet [data-sheet="prod-new"]'); await fill('promised', '2026-12-01'); await fill('partner', 'Partner factory'); await click('[data-act="save-prod"]'); await p.waitForTimeout(200);
  await p.keyboard.press('Escape');
  await click('[data-v="today"]'); await shot('04-today');
  log('today sections:', (await p.locator('#main .bay h2 b').allInnerTexts()).join(' / '));
  await click('[data-v="board"]'); await shot('05-board');
  log('bays:', (await p.locator('#main .bay h2').allInnerTexts()).map(s => s.replace(/\s+/g, ' ')).join(' | '));
  await click('[data-act="filter"][data-v="ended"]'); log('closed strips:', await p.locator('#main .strip').count()); await click('[data-act="filter"][data-v="open"]');
  for (const v of ['money', 'prod', 'jobs', 'catalog', 'ready', 'crew']) { await click(`[data-v="${v}"]`); await shot('06-' + v); }
  await click('[data-v="ready"]'); await click('#main .row[data-sheet="ready"]'); await sel('status', 'yes'); await click('[data-act="save-ready"]'); await p.waitForTimeout(120);
  log('ready saved:', await p.evaluate(() => window.__data.ready.unit.status));
  await click('#setBtn'); await fill('cleanM2', '300'); await click('[data-act="save-settings"]'); await p.waitForTimeout(120);
  await click('[data-v="board"]'); await click('[data-act="filter"][data-v="ended"]'); await click('#main .strip'); log('calc row:', (await text('#sheet .kv')).match(/大约要飞[^0-9]*\d+/)?.[0]); await p.keyboard.press('Escape');
  await click('[data-act="lang"]'); await click('[data-v="today"]'); await shot('07-today-en'); log('en head:', await text('.head h1')); await click('[data-act="lang"]');

  // sample data can be cleared without touching real records
  await p.evaluate(() => { window.__seed('deals', 'demo1', { demo: true, no: 'AGR-001', line: 'agri', kind: 'svc', cust: '示范客户', items: [], ts: 5 }); }); await p.waitForTimeout(120);
  await click('[data-act="clear-demo"]'); await click('[data-act="clear-demo"]'); await p.waitForTimeout(250);
  log('demo cleared, real kept:', !(await p.evaluate(() => !!window.__data.deals.demo1)), (await D()).length);

  // staff cannot approve
  const state = await p.evaluate(() => JSON.stringify(window.__data));
  p = await mk('staff', { width: 1100, height: 800 }, 'dark');
  await p.evaluate(s => { const d = JSON.parse(s); for (const c in d) for (const id in d[c]) window.__seed(c, id, d[c][id]); }, state); await p.waitForTimeout(200);
  await click('[data-v="board"]'); await shot('08-board-desktop-dark');
  await click('[data-sheet="deal-new"]'); await fill('cust', 'Staff deal'); await click('[data-act="save-deal"]'); await p.waitForTimeout(200);
  await click('#sheet [data-sheet="quote"]'); await p.locator('#ql-n0').fill('Demo'); await p.locator('#ql-p0').fill('500'); await click('[data-act="save-quote"]');
  log('staff: approve hidden, review shown:', !(await has('#sheet [data-act="approve"]')), await has('#sheet [data-act="review"]'));
  await click('#sheet [data-act="review"]'); log('staff: after review:', await text('#sheet h3 .pill'));
  log('staff: settings hidden:', await p.locator('#setBtn').isHidden());
  const wide = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  log('horizontal scroll:', wide);
  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
