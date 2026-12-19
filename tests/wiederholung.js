// Test „Wiederholung geschafft“: Zeilen antippbar (19.12.2026, Lenny). Aufruf: NODE_PATH=… PWCH=msedge node tests/wiederholung.js  (NUR=Handy|PC, SHOTS=Ordner)
// Handy 390 px (Touch) und PC (Maus), Deutsch und Englisch:
//  - Ende der gemischten Serie „Heute fällig“: jede Zeile ist ein Knopf (ganze Zeile, mind. 44 px hoch, Pfeil rechts, Stufe innerhalb der Tippfläche)
//  - echter Tipp auf die Stufe bzw. den Namen startet „Gezielt üben“ für genau dieses Muster (LSU.p, nicht gemischt)
//  - Blatt einer Kategorie in „Meine Ränge“: Muster-Zeilen mit demselben Pfeil, Tipp öffnet das Detail des Musters
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8823, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [], tag = name + '/' + lang;
    const fail = m => { bad++; console.log('  FEHLER ' + tag + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const tapAt = async (sel, part) => { const b = await page.evaluate(([s, part]) => { let e = document.querySelector(s); if (!e) return null; if (part) e = e.querySelector(part); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [sel, part]);
      if (!b) return fail('nicht gefunden: ' + sel); await page.waitForTimeout(150); if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); await page.waitForTimeout(400); };
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang);
    const PS = ['db', 'zig', 'fe'];
    const toEnd = async () => { await page.evaluate(PS => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      const now = Date.now(), l = []; let id = 0;
      PS.forEach((p, j) => { for (let i = 0; i < 8; i++) l.push({ i: 'w' + (id++), t: now - (i + 3) * 864e5, m: i % 2 ? 'count' : 'find', p, r: i === j ? 'f' : 'e', x: [] }); });
      localStorage.setItem('waveChecker.lernstand', JSON.stringify({ v: 1, a: null, q: [], l }));
      lsuStart(null, PS); LSU.res = ['e', 'f', 't']; lsuEnd(); }, PS); await page.waitForSelector('#view .lsuem'); };
    await toEnd();
    const r = await page.evaluate(() => [...document.querySelectorAll('#view .lsmx li')].map(li => { const b = li.querySelector('button.lsrow'), rb = b && b.getBoundingClientRect(), ch = li.querySelector('.lsch'), ar = li.querySelector('.lsar');
      return { btn: !!b, p: b && b.dataset.lsg, h: rb && rb.height, full: rb && Math.abs(rb.width - li.getBoundingClientRect().width) < 2, chIn: !!(b && ch && b.contains(ch)), ar: !!(b && ar && b.contains(ar)),
        arRight: !!(ar && rb && ar.getBoundingClientRect().right > rb.right - 30), arMid: !!(ar && rb && Math.abs((ar.getBoundingClientRect().top + ar.getBoundingClientRect().bottom) / 2 - (rb.top + rb.bottom) / 2) < 14) }; }));
    ok(r.length === PS.length, 'Zeilen: ' + r.length);
    r.forEach((x, i) => { const t = 'Zeile ' + (i + 1) + ': ';
      ok(x.btn && x.p === PS[i], t + 'kein Knopf für ' + PS[i] + ' (' + x.p + ')'); ok(x.h >= 44, t + 'zu niedrig ' + x.h); ok(x.full, t + 'Knopf nicht über die ganze Zeile');
      ok(x.chIn, t + 'Stufe nicht in der Tippfläche'); ok(x.ar && x.arRight && x.arMid, t + 'Pfeil fehlt bzw. nicht rechts mittig'); });
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Seite zu breit');
    if (lang === 'en') ok(await page.evaluate(() => /Review complete/.test(document.querySelector('#view').textContent) && /Targeted practice/.test(document.querySelector('#view .lsrow').getAttribute('aria-label'))), 'Englisch: Titel bzw. aria-label');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'ende-' + name + '-' + lang + '.png') });
    // Tipp auf die Stufe (Zeile 2) bzw. den Namen (Zeile 3) startet „Gezielt üben“ für genau dieses Muster
    for (const [i, part] of [[1, '.lsch'], [2, '.lsn b'], [0, '.lsar']]) {
      if (i !== 1) await toEnd();
      await tapAt('#view .lsmx li:nth-child(' + (i + 1) + ') .lsrow', part);
      const s = await page.evaluate(() => LSU && { p: LSU.p, mix: LSU.mix, n: LSU.n, ps: [...new Set(LSU.ps)], bar: !document.querySelector('#lsub').hidden && document.querySelector('#lsub').textContent });
      ok(s && s.p === PS[i] && !s.mix && s.ps.length === 1 && s.ps[0] === PS[i], 'Tipp auf ' + part + ' in Zeile ' + (i + 1) + ': ' + JSON.stringify(s));
      ok(s && s.bar && /Gezielt üben|Targeted practice/.test(s.bar), 'Leiste „Gezielt üben“ fehlt: ' + (s && s.bar));
      await page.evaluate(() => lsuStop());
    }
    // Blatt in „Meine Ränge“: gleiche Zeilen mit Pfeil, Tipp öffnet das Detail
    await page.evaluate(() => ranks()); await page.waitForSelector('#view .mr');
    await tapAt('[data-mn="c:Diagonalen"]'); await page.waitForSelector('.mrs .lsrow');
    const m = await page.evaluate(() => [...document.querySelectorAll('.mrs .lsrow')].map(b => ({ ar: !!b.querySelector('.lsar'), ch: !!b.querySelector('.lsch'), h: b.getBoundingClientRect().height,
      in: b.getBoundingClientRect().right <= b.closest('.cmsh-in').getBoundingClientRect().right + 1 })));
    ok(m.length === 3 && m.every(x => x.ar && x.ch && x.h >= 44 && x.in), 'Blatt Diagonalen: ' + JSON.stringify(m));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'blatt-' + name + '-' + lang + '.png') });
    await tapAt('.mrs [data-lsp="db"]', '.lsch');
    ok(await page.evaluate(() => !!document.querySelector('#view .lsd') && !document.querySelector('.mrs')), 'Tipp im Blatt öffnet nicht das Detail');
    ok(!errs.length, 'Konsole: ' + errs.join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
})();
