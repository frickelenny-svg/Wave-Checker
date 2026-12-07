// Rangaufstieg nur einmal, auch mit Konto und langsamer Verbindung (07.12.2026, Lenny: am PC kam „Rangaufstieg 1 von 2“ bei jedem Klick und nach Neuladen wieder).
// Aufruf: NODE_PATH=<node_modules> PWCH=msedge node tests/rang-gesehen.js   (Playwright, PGlite; rund 60 s)
// Ursache war fsRun (js/community/fortschritt.js): die Antwort des Servers überschrieb, was sich während der Anfrage geändert hatte (hier „gesehen“).
// Die Attrappe antwortet auf progress_save deshalb absichtlich langsam (LAT ms, Standard 1500). Zwei Durchläufe: PC zuerst, dann Handy, und umgekehrt.
//  1) Gerät 1 (eigener Fortschritt, zwei Aufstiege: „Chart durchzählen“ und Diagonalen) meldet sich an, lädt neu und tippt sofort aufs Rang-Symbol:
//     Rang-Blatt (nie die Karten) mit Hinweis auf zwei Aufstiege, Abzeichen weg; „Ansehen“ zeigt die Karten; danach Neuladen (dreimal, Tipp sofort):
//     Rang-Blatt ohne Hinweis, kein Abzeichen. Im Konto gilt beides als gesehen.
//  2) Gerät 2 (neuer Browser, gleiches Konto): kein Hinweis, kein Abzeichen. Neuer Aufstieg dort (nicht angesehen) → Gerät 1 zeigt ihn einmal → Gerät 2 nicht mehr.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg'); const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8826, LAT = +(process.env.LAT || 1500);
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const HANDY = ['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], PC = ['PC', { viewport: { width: 1366, height: 800 } }];
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const D = await makeDb(), IMG = new Map(), r0 = D.rpc;
  D.rpc = async (u, n, a) => { if (n === 'progress_save') await new Promise(r => setTimeout(r, LAT)); return r0(u, n, a); };
  const srv = async id => ((await D.db.query('select data from public.progress where user_id = $1', [id])).rows[0] || {}).data || {};
  const dev = async ([name, opt], init) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    await attach(page, D, IMG, []);
    await page.addInitScript(init => { if (!sessionStorage.getItem('rg')) { sessionStorage.setItem('rg', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
      Object.entries(init).forEach(([k, v]) => localStorage.setItem('waveChecker.' + k, JSON.stringify(v))); } }, init);
    const tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); const b = await l.boundingBox();
      if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(250); };
    // Neu laden und sofort (während des ersten Abgleichs) aufs Rang-Symbol tippen; liefert, was sich öffnet
    const openNow = async w => { await page.reload(); await page.waitForSelector('#rkb'); await page.waitForTimeout(w || 500); await tap('#rkb');
      return page.evaluate(() => ({ cards: !!document.querySelector('#rku'), sheet: !!document.querySelector('.rks'), hint: (document.querySelector('.rknewh b') || {}).textContent || '',
        badge: !!document.querySelector('#rkb.rknew'), n: rnCount() })); };
    const closeSheet = async () => { if (await page.$('.rks')) await tap('.rks .rkx'); };
    return { name, page, ctx, errs, tap, openNow, closeSheet };
  };
  for (const [k, [A0, B0]] of [[1, [PC, HANDY]], [2, [HANDY, PC]]]) {
    const fail = m => { bad++; console.log('  FEHLER ' + A0[0] + '→' + B0[0] + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const mail = 'konto' + k + '@x.de';
    const A = await dev(A0, { progress: { pts: 3300, streak: 1 }, ranks: { mo: { count: { solved: 14, noTip: 3 } }, ex: { Diagonalen: { solved: 12, noTip: 4, hard: 0 } }, rank: {} } });
    await A.page.goto('http://localhost:' + PORT + '/'); await A.page.waitForSelector('#rkb');
    const id = await A.page.evaluate(m => CM_FAKE_SB.__login(m), mail); await A.page.evaluate(() => cmLoadMe()); await A.page.waitForTimeout(LAT * 2 + 2500);
    // 1) einmal sehen
    let o = await A.openNow();
    ok(o.sheet && !o.cards, A.name + ': Rang-Symbol öffnet nicht das Rang-Blatt: ' + JSON.stringify(o));
    ok(/Bronze in „Chart durchzählen“/.test(o.hint) && /Bronze bei Diagonalen/.test(o.hint), A.name + ': Hinweis auf die zwei Aufstiege fehlt: ' + JSON.stringify(o));
    ok(!o.badge && o.n === 0, A.name + ': nach dem Zeigen noch neu: ' + JSON.stringify(o));
    await A.tap('#rkup'); const card = await A.page.evaluate(() => document.querySelector('#rku .kat') && document.querySelector('#rku .kat').textContent);
    ok(/Rangaufstieg 1 von 2/.test(card || ''), A.name + ': „Ansehen“ zeigt die Karten nicht: ' + card);
    if (await A.page.$('#rkn')) await A.tap('#rkn'); await A.tap('#rkall');
    for (let i = 0; i < 3; i++) { o = await A.openNow(); ok(o.sheet && !o.cards && !o.hint && !o.badge && o.n === 0, A.name + ': nach Neuladen ' + (i + 1) + ' wieder neu: ' + JSON.stringify(o)); await A.closeSheet(); await A.page.waitForTimeout(LAT + 2000); }
    let s = await srv(id); ok(s.rankNew && s.rankNew.s && s.rankNew.s['mo:count'] === 1 && s.rankNew.s.Diagonalen === 1, 'im Konto nicht gesehen: ' + JSON.stringify(s.rankNew));
    // 2) zweites Gerät, gleiches Konto
    const B = await dev(B0, {}); await B.page.goto('http://localhost:' + PORT + '/'); await B.page.waitForSelector('#rkb');
    await B.page.evaluate(m => CM_FAKE_SB.__login(m), mail); await B.page.evaluate(() => cmLoadMe()); await B.page.waitForTimeout(LAT * 2 + 2500);
    o = await B.openNow(); ok(o.sheet && !o.hint && !o.badge && o.n === 0, B.name + ': zweites Gerät zeigt den Aufstieg erneut: ' + JSON.stringify(o)); await B.closeSheet();
    ok(await B.page.evaluate(() => rLoad().mr.count === 1 && rLoad().rank.Diagonalen === 1), B.name + ': Ränge nicht übernommen');
    // neuer Aufstieg auf Gerät 2, dort nicht angesehen → Gerät 1 einmal, danach nirgends (hier abwarten, bis der Abgleich da ist: SY)
    const SY = LAT * 2 + 1500;
    await B.page.evaluate(() => { for (let i = 0; i < 10; i++) exSolved('zig', 0); }); await B.page.waitForTimeout(LAT * 2 + 2500);
    o = await A.openNow(SY); ok(o.sheet && /Bronze im Zigzag/.test(o.hint), A.name + ': neuer Aufstieg vom anderen Gerät fehlt: ' + JSON.stringify(o)); await A.closeSheet(); await A.page.waitForTimeout(LAT * 2 + 2500);
    o = await A.openNow(); ok(!o.hint && o.n === 0, A.name + ': Zigzag zweimal: ' + JSON.stringify(o)); await A.closeSheet();
    o = await B.openNow(SY); ok(!o.hint && !o.badge && o.n === 0, B.name + ': am anderen Gerät gesehen, hier noch neu: ' + JSON.stringify(o)); await B.closeSheet();
    ok(!A.errs.length && !B.errs.length, 'Fehler auf der Seite: ' + A.errs.concat(B.errs).slice(0, 2).join(' | '));
    console.log(A0[0] + ' → ' + B0[0] + ' fertig'); await A.ctx.close(); await B.ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
