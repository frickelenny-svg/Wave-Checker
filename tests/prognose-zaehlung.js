// Vorgegebene Zählung in „Wie geht es weiter?“ Leicht (seit 09.12.2026, Lenny): ganzer sichtbarer Verlauf auf einer Ebene gezählt.
// Aufruf im Repo-Ordner: node tests/prognose-zaehlung.js [Charts]   (Playwright; PWCH=msedge; SHOTS=Ordner für Bildschirmfotos)
// Je Gerät (Handy 390 px, iPad, PC) 10 Charts in verschiedenen Mustern und abwechselnder Richtung. Geprüft wird:
//  1) Vorgeschichte (R.ctx) und Muster sind regelkonform (hardFails des bestehenden Regelchecks), vor einer Korrektur ein Impuls, dessen Start
//     die Korrektur nicht überschreitet; vor Impulsen und Diagonalen eine Korrektur A-B-C.
//  2) Beschriftet sind genau die Hauptpunkte der Vorgeschichte und des Musters bis zum Schnitt, alle in einer Wellengröße (Kreis), keine Subwellen-Labels.
//  3) Jedes Label sitzt waagerecht genau auf seinem Wendepunkt (lokales Hoch bzw. Tief), am Hoch darüber, am Tief darunter (Stapelregel: an gemeinsamen Pivots außen).
//  4) Start-Ansicht: alle Labels im Bild, keine Überlappung, Schrift am Handy mindestens 11 px.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8853, N = +process.argv[2] || 10, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const KEYS = ['imp', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dl', 'db', 'de', 'dz', 'tz'];
(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ progn: 1, 'progn-schwer': 1 })); }); await page.reload();
    for (let i = 0; i < N; i++) {
      const key = KEYS[(i + DEV.findIndex(d => d[0] === name) * 4) % KEYS.length], want = i % 2 ? -1 : 1;
      const r = await page.evaluate(([key, want]) => {
        // Runde mit gewünschter Richtung (Richtung des ganzen Musters: Start → Ende)
        for (let k = 0; k < 40; k++) { progn(key, 'leicht'); const R = PGS.R; if (Math.sign(R.pr[R.mp[R.mp.length - 1]] - R.pr[R.mp[0]]) === want) break; }
        const S = PGS, R = S.R, P = S.P, C = R.ctx, cut = S.cut, o = [];
        document.querySelector('#pgc').scrollIntoView({ block: 'center' });
        // 1) Regelcheck
        const hv = C.mp.map(t => R.pr[t]), pv = R.mp.map(t => R.pr[t]), HP = PAT[C.key];
        const hf = hardFails(HP, norm(HP, hv)), pf = hardFails(P, norm(P, pv)), mot = ['imp', 'dl', 'db', 'de'].includes(P.key);
        if (hf.length) o.push('Vorgeschichte ' + C.key + ' verletzt ' + hf.join());
        if (pf.length) o.push('Muster ' + P.key + ' verletzt ' + pf.join());
        if (C.mp[C.mp.length - 1] !== R.mp[0]) o.push('Vorgeschichte endet nicht am Start des Musters');
        if (mot ? !['zig', 'fr', 'fe'].includes(C.key) : C.key !== 'imp') o.push('falsche Vorgeschichte ' + C.key + ' vor ' + P.key);
        if (Math.sign(hv[1] - hv[0]) === Math.sign(pv[1] - pv[0]) && P.key !== 'trk' && P.key !== 'tre') o.push('Vorgeschichte läuft nicht gegen Welle 1');
        if (!mot) { const d = Math.sign(pv[0] - hv[0]), ext = R.mp[0] <= R.N ? R.pr.slice(R.mp[0], R.N + 1) : []; // Korrektur bleibt vor dem Start des Impulses
          if (ext.some(x => d * (x - hv[0]) <= 0)) o.push('Korrektur läuft über den Start der Vorgeschichte'); }
        // 2) Labels: genau die Hauptpunkte, eine Größe
        const exp = C.mp.slice(1).map((t, k) => ({ t, p: R.pr[t], l: pgLab(C.key, k + 1) })).concat(R.mp.slice(1, cut + 1).map((t, k) => ({ t, p: R.pr[t], l: pgLab(P.key, k + 1) })));
        const svg = document.querySelector('#svg'), sb = svg.getBoundingClientRect(), tx = [...svg.querySelectorAll('text.lab:not(.ax):not(.pgcutt)')];
        const got = tx.map(e => { const b = e.getBoundingClientRect(); return { l: e.textContent, x: +e.getAttribute('x'), y: +e.getAttribute('y'), l1: e.classList.contains('l1'), cls: e.getAttribute('class'), fs: parseFloat(getComputedStyle(e).fontSize), b: { x: b.left - sb.left, y: b.top - sb.top, w: b.width, h: b.height } }; });
        if (got.length !== exp.length) o.push('Labels ' + got.map(g => g.l).join(' ') + ' statt ' + exp.map(e => e.l).join(' '));
        if (got.some(g => !g.l1 || /wt[2-6]/.test(g.cls))) o.push('Label nicht in der Primärgröße: ' + got.filter(g => !g.l1).map(g => g.l + ' ' + g.cls).join(', '));
        if (svg.querySelector('.wlv2,.wlv3,.wlv4,.wlv5,.wlv6')) o.push('Plakette einer kleineren Wellengröße im Chart');
        // 3) Lage auf den Wendepunkten
        const used = new Set();
        exp.forEach((e, k) => { const X = S.X(e.t), Y = S.Y(e.p), g = got.find((g, j) => !used.has(j) && g.l === e.l && Math.abs(g.x - X) < 1.01); if (!g) { o.push('Label ' + e.l + ' nicht auf seinem Wendepunkt (t ' + e.t + ')'); return; } used.add(got.indexOf(g));
          const prev = k ? exp[k - 1].p : hv[0], up = e.p >= prev; if (up ? !(g.y - 4 < Y) : !(g.y - 4 > Y)) o.push('Label ' + e.l + (up ? ' am Hoch nicht darüber' : ' am Tief nicht darunter'));
          // Wendepunkt: lokales Hoch bzw. Tief des Verlaufs (±3 Stundenkerzen). Kein Extrem der ganzen Welle verlangt: Running Flat und Dreieck enden regelkonform innerhalb ihrer Welle.
          const seg = R.pr.slice(Math.max(0, e.t - 3), e.t + 4); if (up ? Math.max(...seg) > e.p + 1e-9 : Math.min(...seg) < e.p - 1e-9) o.push('Label ' + e.l + ' nicht auf einem Wendepunkt'); });
        // 4) Start-Ansicht: im Bild, keine Überlappung, Größe
        const pl = S.plot();
        got.forEach(g => { if (g.b.x < 0 || g.b.x + g.b.w > pl.W || g.b.y < 0 || g.b.y + g.b.h > pl.H) o.push('Label ' + g.l + ' nicht ganz im Bild'); if (g.fs < 11) o.push('Label ' + g.l + ' nur ' + g.fs + ' px'); });
        const cs = [...svg.querySelectorAll('circle.pgc1')].map(c => ({ x: +c.getAttribute('cx'), y: +c.getAttribute('cy'), r: +c.getAttribute('r') }));
        for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) if (Math.hypot(cs[a].x - cs[b].x, cs[a].y - cs[b].y) < cs[a].r + cs[b].r - .5) o.push('Labels überlappen bei x ' + Math.round(cs[a].x));
        return { o, key: P.key, ctx: C.key, cut, n: exp.length, dir: want };
      }, [key, want]);
      n++; const tag = name + ' #' + (i + 1) + ' ' + r.key + ' (' + (r.dir > 0 ? 'auf' : 'ab') + ', Vorgeschichte ' + r.ctx + ', ' + r.n + ' Labels)';
      if (r.o.length) r.o.forEach(m => fail(tag + ': ' + m)); else console.log('  ok ' + tag);
      if (SHOTS && i < 4) await page.locator('#pgc').screenshot({ path: path.join(SHOTS, name + '-' + (i + 1) + '-' + r.key + '.png') });
    }
    if (errs.length) fail('Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Charts, ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)'); process.exit(bad ? 1 : 0);
})();
