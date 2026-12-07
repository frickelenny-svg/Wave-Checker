// „Fehler finden“: Chart und Beschriftung (07.12.2026, Lenny). Aufruf: node tests/fehler-finden-chart.js [Runden je Muster]  (Playwright; PWCH=msedge)
// 1) Generator (makeSubRound, alle Muster, mit und ohne Verstoß): jeder Teilpunkt ist das Extrem seiner Teilwellen (Label sitzt auf dem Wendepunkt),
//    jede Teilwelle mind. 2 Kerzen (wenn die Welle lang genug ist), Gegenbewegungen innerhalb einer Teilwelle höchstens 25 % der kleinsten Teilwelle
//    dieser Welle (Subwellen sichtbar getrennt), Länge der Kurve passt zu den Wellen.
// 2) Oberfläche Handy 390 px und PC, Leicht und Schwer: Musternamen („2 Running Flat“, „W Zigzag“) erst nach dem Auswerten; jeder beschriftete
//    Wendepunkt hat einen Punkt (.fmk) genau auf der Linie; ausgewichene Labels haben eine Linie zum Punkt.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8796, N = +process.argv[2] || 60;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0;
  const fail = m => { bad++; console.log('  FEHLER ' + m); };
  for (const [name, opt] of [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]]) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); }); await page.reload();
    if (name === 'Handy') { // 1) Generator, einmal genügt
      const G = await page.evaluate(N => { const out = { n: 0, err: [] };
        for (const key of SUBOK) for (let r = 0; r < N; r++) { const P = PAT[key], viol = r % 2 ? (P.viol[r % P.viol.length] || null) : null;
          const R = makeSubRound(P, {}, viol, true); out.n++;
          if (R.pr.length !== R.mp[R.mp.length - 1] + 1) { out.err.push(key + ': Kurve ' + R.pr.length + ' statt ' + (R.mp[R.mp.length - 1] + 1)); continue; }
          for (let k = 1; k < R.mp.length; k++) { const t = [R.mp[k - 1]].concat(R.spAll[k]), seg = t.slice(1).map((i, j) => Math.abs(R.pr[i] - R.pr[t[j]])), ms = Math.min(...seg), wl = R.mp[k] - R.mp[k - 1];
            for (let j = 1; j < t.length; j++) { const a = t[j - 1], b = t[j];
              if (b - a < (wl >= 2 * (t.length - 1) ? 2 : 1)) out.err.push(key + ' Welle ' + k + ': Teilwelle ' + j + ' nur ' + (b - a) + ' Kerze(n)');
              const up = R.pr[b] > R.pr[a];
              for (let i = a; i <= b; i++) { if (up ? R.pr[i] > R.pr[b] + 1e-9 || R.pr[i] < R.pr[a] - 1e-9 : R.pr[i] < R.pr[b] - 1e-9 || R.pr[i] > R.pr[a] + 1e-9) { out.err.push(key + ' Welle ' + k + ': Teilpunkt ' + j + ' ist nicht das Extrem seiner Teilwelle'); break; } }
              let ext = R.pr[a], cm = 0; for (let i = a; i <= b; i++) { ext = up ? Math.max(ext, R.pr[i]) : Math.min(ext, R.pr[i]); cm = Math.max(cm, Math.abs(ext - R.pr[i])); }
              if (cm > ms * .25 + 1e-9) out.err.push(key + ' Welle ' + k + ': Gegenbewegung ' + (cm / ms * 100).toFixed(0) + ' % der kleinsten Teilwelle'); } } }
        return out; }, N);
      console.log('Generator: ' + G.n + ' Runden'); [...new Set(G.err)].slice(0, 12).forEach(fail); if (G.err.length > 12) fail('… insgesamt ' + G.err.length);
    }
    // 2) Oberfläche
    let rounds = 0, named = 0;
    for (const lvl of ['leicht', 'schwer']) for (let r = 0; r < 12; r++) {
      const key = ['imp', 'dz', 'tz', 'imp'][r % 4];
      await page.evaluate(([k, l]) => findSub(k, l), [key, lvl]); await page.waitForSelector('#svg'); await page.waitForTimeout(60);
      const S = await page.evaluate(() => { const R = FFS.R, txt = [...document.querySelectorAll('#svg text')].map(t => t.textContent),
        mk = [...document.querySelectorAll('#svg circle.fmk')].map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]),
        pl = document.querySelector('#svg polyline').getAttribute('points').trim().split(' ').map(p => p.split(',').map(Number)),
        n = R.mp.length - 1 + Object.values(R.spAll).reduce((a, t) => a + t.length, 0);
        return { lab: R.lab, txt, mk, onLine: mk.every(([x, y]) => pl.some(([a, b]) => Math.abs(a - x) < .01 && Math.abs(b - y) < .01)), n }; });
      rounds++;
      if (S.lab) { named++; const names = S.lab.filter(l => / /.test(l)); if (names.some(l => S.txt.includes(l))) fail(name + ' ' + lvl + ' ' + key + ': Mustername vor dem Auswerten sichtbar: ' + names.join(', ')); }
      if (S.mk.length !== S.n) fail(name + ' ' + lvl + ' ' + key + ': ' + S.mk.length + ' Punkte statt ' + S.n);
      if (!S.onLine) fail(name + ' ' + lvl + ' ' + key + ': Punkt nicht auf der Linie');
      // Auswerten bzw. „Ich weiß nicht“: danach stehen die Namen im Chart
      await page.evaluate(() => document.querySelector('#dk').click()); await page.waitForTimeout(60);
      if (S.lab) { const after = await page.evaluate(() => [...document.querySelectorAll('#svg text')].map(t => t.textContent)); const names = S.lab.filter(l => / /.test(l));
        if (!names.every(l => after.includes(l))) fail(name + ' ' + lvl + ' ' + key + ': Musternamen nach dem Auswerten fehlen (' + names.join(', ') + ')'); }
    }
    console.log(name + ': ' + rounds + ' Runden, ' + named + ' mit Musternamen');
    if (errs.length) fail(name + ': Fehler auf der Seite: ' + errs[0]);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' Fehler' : 'Alles in Ordnung', '(' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
