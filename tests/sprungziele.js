// Test (Playwright): Sprünge aus dem Quiz ins Regelwerk landen bei der genannten Überschrift und nicht hinter der Kapitelleiste (Deutsch und
// Englisch, „Welle 1“ → „Wave 1“); Balken unter „Meine Ränge“ sind ohne gespielte Runde leer. 31.12.2026 (Lenny, Großtest)
// Aufruf: node tests/sprungziele.js   (PWCH=msedge für einen installierten Browser)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8993;
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': require('./typ')(p) }); r.end(d); }); });
const RAW = JSON.parse(fs.readFileSync(path.join(ROOT, 'quiz/fragen.json'), 'utf8')), ZIELE = [...new Set((RAW.fragen || RAW).map(f => f.abschnitt).filter(a => a && a.includes(' › ')))];
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r)); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  for (const [dev, opt] of [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 768 } }]]) for (const l of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(); page.on('pageerror', e => ok(false, dev + ' ' + l + ' Skript: ' + e.message));
    await page.route(/supabase\.co|cloudflare/, r => r.abort()); // nie zum echten Server
    await page.addInitScript(l => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.lang', l); }, l);
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view > *');
    for (const a of ZIELE) {
      await page.evaluate(() => { home(); quizMenu(); }); await page.waitForTimeout(150); await page.evaluate(a => { peek(a); }, a); await page.waitForSelector('.learn .toc'); await page.waitForTimeout(350);
      const r = await page.evaluate(a => { const [c, s] = a.split(' › ').map(lrnEn), bar = document.querySelector('.learn .toc').getBoundingClientRect().bottom;
        const h = [...document.querySelectorAll('.learn h2')].find(h => h.textContent.toLowerCase().startsWith(c.toLowerCase())); if (!h) return { f: 'Kapitel fehlt' };
        const st = x => x && x.textContent.trim().startsWith(s); let e = h.nextElementSibling; while (e && e.tagName !== 'H2' && !(e.tagName === 'P' && st(e) && st(e.querySelector('b,strong')))) e = e.nextElementSibling; // fette Zwischenüberschrift
        if (!e || e.tagName === 'H2') return { f: 'Überschrift „' + s + '“ fehlt' }; const y = e.getBoundingClientRect().top; return { y: Math.round(y), bar: Math.round(bar), h: innerHeight }; }, a);
      ok(!r.f && r.y >= r.bar - 1 && r.y < r.h * .6, dev + ' ' + l + ' „' + a + '“: ' + JSON.stringify(r));
    }
    const p = await page.evaluate(() => { const f = mo => { const R = rLoad(); R.mo = mo; localStorage.setItem('waveChecker.ranks', JSON.stringify(R)); return mrMo('count').prog; };
      return [f({}), f({ count: { solved: 5, noTip: 0 } })]; });
    ok(p[0] === 0, dev + ' ' + l + ' Balken ohne Runde: ' + p[0]); ok(p[1] === .5, dev + ' ' + l + ' Balken nach 5 von 10 Runden: ' + p[1]);
    await ctx.close();
  }
  await browser.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
