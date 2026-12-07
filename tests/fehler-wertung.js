// „Fehler finden“ Schwer: konkrete Erklärung, „Wertung falsch?“, Leiste „Gezielt üben“ (07.12.2026, Lenny).
// Aufruf: node tests/fehler-wertung.js   (Playwright; PWCH=msedge). Handy 390 px (Touch) und PC (Maus), rund 20 s.
// 1) Erklärung „Im Chart: …“ nennt den konkreten Fehler, für jede Regel des Impulses und für Muster mit eigenen Sätzen (ohne Regel-Kürzel, ohne {…}),
//    Alternation z. B. „Welle 2 und Welle 4 sind beide ein Expanded Flat. Das verstößt gegen die Alternation.“
// 2) „Wertung falsch?“ erst nach dem Auswerten, erster Tipp erklärt, zweiter schickt ff_report (Attrappe) mit Antwort, Regel, Welle, Wertung, Chart-Code;
//    der Code baut über ?chart= dieselbe Runde nach. Nicht in der Übungsrunde.
// 3) Leiste „Gezielt üben“ (#lsub) verdeckt beim Scrollen nie den Chart; Unterkapitel im Regelwerk (.lsub) kleben nicht.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8797;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0;
  for (const [name, opt] of [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]]) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); };
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.findLvl', 'schwer'); sessionStorage.setItem('waveChecker.intro', '1'); }); await page.reload();
    await page.waitForFunction(() => typeof findSub === 'function' && typeof cmRest === 'function');
    // Supabase-Attrappe für ff_report (cmRest nimmt CM_FAKE_SB)
    await page.evaluate(() => { window.__rep = []; window.CM_FAKE_SB = { rpc: async (fn, args) => { window.__rep.push([fn, args]); return { data: 1, error: null }; } }; });
    const tap = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      if (!b) { fail('Element fehlt: ' + sel); return false; } if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); await page.waitForTimeout(touch ? 380 : 120); return true; };
    // 1) Erklärung je Regel
    const want = [['imp', 'W4-3', /Welle 2 und Welle 4 sind beide ein (Zigzag|Regular Flat|Expanded Flat|Running Flat|Double Zigzag)\. Das verstößt gegen die Alternation\./],
      ['imp', 'IMP-1', /Welle 2 (fällt unter|steigt über) den Start von Welle 1: Sie läuft \d+ % von Welle 1 zurück\./], ['imp', 'IMP-2', /Welle 3 ist die kürzeste Antriebswelle: \d+ % von Welle 1 und \d+ % von Welle 5\./],
      ['imp', 'IMP-3', /Welle 4 (fällt unter das Hoch|steigt über das Tief) von Welle 1: Die beiden überlappen\./], ['imp', 'DRE-1', /Welle 2 ist ein Dreieck/],
      ['imp', 's:IMP-4', /Welle [135] hat nur 3 Subwellen statt 5\./], ['zig', 'ZZ-2', /Welle B (fällt unter|steigt über) den Start von Welle A/], ['fe', 'FE-2', /Welle B erreicht den Start von Welle A nicht/],
      ['fru', 'FRU-3', /Welle C läuft (über das Hoch|unter das Tief) von Welle A hinaus/], ['trk', 'DRE-7', /Welle [B-E] ist (länger|genauso lang) als Welle [A-D]/], ['dz', 'WX-2', /Welle X läuft \d+ % von Welle W zurück/],
      ['dl', 'DL-4', /Welle 1 ist nicht die längste/], ['zig', 's:ZZ-2', /Welle B hat 5 Subwellen statt 3\./]];
    for (const [k, rule, re] of want) {
      await page.evaluate(([k, r]) => findSub(k, 'schwer', r), [k, rule]); await page.waitForSelector('#svg');
      const S = await page.evaluate(() => ({ id: FFS.id, w: FFS.inv[0] }));
      if (S.id !== rule) { fail('Runde mit ' + rule + ' bekam ' + S.id); continue; }
      await page.evaluate(() => document.querySelector('#dk').click()); await page.waitForTimeout(40);
      const t = await page.evaluate(() => (document.querySelector('#fb .ffkon') || {}).textContent || '');
      if (!re.test(t)) fail(rule + ': Erklärung passt nicht: „' + t + '“'); if (/[{}]|IMP-|DRE-|W4-|s:/.test(t)) fail(rule + ': Kürzel oder Platzhalter: ' + t);
    }
    // 2) „Wertung falsch?“: Antwort, die nicht erkannt wird; danach „Lag daneben“
    await page.evaluate(() => findSub('imp', 'schwer', 'W4-3')); await page.waitForSelector('#svg');
    if (await page.$('#ffrep')) fail('„Wertung falsch?“ schon vor dem Auswerten');
    const S = await page.evaluate(() => ({ id: FFS.id, w: FFS.inv[0], code: null }));
    await tap('[data-w="' + S.w + '"]'); await tap('#fft'); await page.keyboard.type('Irgendwas mit Fibonacci', { delay: 3 }); await tap(touch ? '#fftgo' : '#go');
    await page.waitForSelector('#ffn'); await tap('#ffn'); await page.waitForSelector('#ffrep');
    const kon = await page.evaluate(() => (document.querySelector('#fb .ffkon') || {}).textContent || '');
    if (!/Alternation/.test(kon)) fail('Erklärung fehlt bei nicht erkannter Antwort: ' + kon);
    const L = await page.evaluate(() => { const b = document.querySelector('#ffrep'), r = b.getBoundingClientRect(), cs = getComputedStyle(b); return { h: r.height, fs: parseFloat(cs.fontSize), txt: b.textContent, hint: !document.querySelector('#ffrept').hidden }; });
    if (L.txt !== 'Wertung falsch?' || L.hint || L.h < 32 || L.fs > 14) fail('Link „Wertung falsch?“ nicht klein/dezent: ' + JSON.stringify(L));
    await tap('#ffrep');
    if (await page.evaluate(() => document.querySelector('#ffrept').hidden || window.__rep.some(x => x[0] === 'ff_report'))) fail('erster Tipp soll nur erklären, nicht senden');
    await tap('#ffrep'); await page.waitForTimeout(150);
    const rep = await page.evaluate(() => ({ r: window.__rep.filter(x => x[0] === 'ff_report'), t: (document.querySelector('#ffrept') || {}).textContent }));
    const a = rep.r[0] && rep.r[0][1];
    if (!a || rep.r[0][0] !== 'ff_report' || a.p_rule !== 'W4-3' || a.p_answer !== 'Irgendwas mit Fibonacci' || a.p_verdict !== 'daneben' || a.p_chosen !== S.w || a.p_pattern !== 'imp' || !a.p_code) fail('ff_report falsch: ' + JSON.stringify(rep.r));
    else if (!/Danke, gemeldet/.test(rep.t)) fail('keine Bestätigung: ' + rep.t);
    else { // Code baut dieselbe Runde nach
      const pr0 = await page.evaluate(() => FFS.R.pr.join(','));
      await page.goto('http://localhost:' + PORT + '/?chart=' + a.p_code); await page.waitForSelector('#svg');
      if (await page.evaluate(() => FFS.R.pr.join(',')) !== pr0) fail('Chart-Code baut nicht dieselbe Runde nach');
    }
    // 3) Leiste „Gezielt üben“ verdeckt nie den Chart
    await page.evaluate(() => { localStorage.setItem('waveChecker.findLvl', 'schwer'); lsuStart('imp'); }); await page.waitForSelector('#lsub:not([hidden])'); await page.waitForSelector('#view .chart svg');
    for (let r = 0; r < 2; r++) {
      if (r) { await page.evaluate(() => lsuNext ? (LSU.cur = 'x', lsuNext()) : 0); await page.waitForSelector('#view .chart svg'); }
      for (const y of [0, 80, 160, 260, 400]) {
        await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(40);
        const o = await page.evaluate(() => { const b = document.querySelector('#lsub').getBoundingClientRect(), c = document.querySelector('#view .chart').getBoundingClientRect();
          const ix = Math.max(0, Math.min(b.right, c.right) - Math.max(b.left, c.left)), iy = Math.max(0, Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top)); return { ov: ix * iy, pos: getComputedStyle(document.querySelector('#lsub')).position }; });
        if (o.ov > 0 || o.pos === 'sticky' || o.pos === 'fixed') { fail('Leiste „Gezielt üben“ liegt über dem Chart (Runde ' + (r + 1) + ', scrollY ' + y + '): ' + JSON.stringify(o)); break; }
      }
    }
    await page.evaluate(() => lsuStop());
    // Regelwerk: Unterkapitel kleben nicht
    await page.evaluate(() => learn()); await page.waitForSelector('#view p.lsub');
    const sub = await page.evaluate(() => { const p = document.querySelector('#view p.lsub'), cs = getComputedStyle(p); return { pos: cs.position, bg: cs.backgroundColor }; });
    if (sub.pos === 'sticky') fail('Unterkapitel im Regelwerk kleben: ' + JSON.stringify(sub));
    if (errs.length) fail('Fehler auf der Seite: ' + errs[0]);
    console.log(name + ' fertig');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' Fehler' : 'Alles in Ordnung', '(' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
