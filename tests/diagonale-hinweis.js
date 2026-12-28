// Test (28.12.2026, Lenny): A) Hinweis „Diagonale erkannt“ im Ergebnis von „Eigenen Chart prüfen“ (Art je nach Lage, direkt unter der Zusammenfassung,
// kein Warnsignal); B) Leiste nach dem Prüfen bei 130 % Schrift ganz lesbar und nicht höher. Handy (390 px, auch 360 px) und PC, Deutsch und Englisch,
// jeder Fall aufwärts und gespiegelt. Aufruf im Repo-Ordner: node tests/diagonale-hinweis.js (PWCH=msedge bzw. chrome; SHOTS=Ordner; rund 40 s)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8933, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['PC', { viewport: { width: 1366, height: 860 } }], ['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }]];
// Wellen als Preisfolgen: L = kontrahierend, E = expandierend, D = kontrahierend mit Dreieck in Welle 4
const L = [[0, 100], [100, 40], [40, 120], [120, 70], [70, 130]], E = [[0, 40], [40, 15], [15, 75], [75, 30], [30, 110]];
const D = [[0, 100], [100, 40], [40, 120], [120, 62, 98, 70, 92, 74], [74, 130]];
const flach = (W, a = 0) => [W[0][0] + a].concat(...W.map(w => w.slice(1).map(v => v + a)));
const IN1 = [flach(L), [130, 60], [60, 330], [330, 220], [220, 380]], IN5 = [[0, 100], [100, 50], [50, 250], [250, 200], flach(L, 200)];
const IN15 = [flach(L), [130, 60], [60, 330], [330, 220], flach(L, 220)], IN3 = [[0, 60], [60, 30], flach(L, 30), [160, 100], [100, 200]];
const INC = [[200, 80], [80, 140], flach(L.map(w => w.map(v => -v)), 140)]; // Zigzag abwärts, Diagonale in Welle C
// Impuls als Unterteilung (5-3-5-3-5); diagonale Punkte bei 0,5,6,11,12,17
const im = ([a, b]) => [.35, .2, .8, .65].reduce((l, f) => l.concat(a + (b - a) * f), [a]).concat(b), LI = L.map((w, i) => i % 2 ? w : im(w));
const sub = o => [['N', [0, 5, 6, 11, 12, 17].map(i => i + o)], ['N', [0, 1, 2, 3, 4, 5].map(i => i + o)], ['N', [6, 7, 8, 9, 10, 11].map(i => i + o)], ['N', [12, 13, 14, 15, 16, 17].map(i => i + o)]];
const FALSCH = { db: [/Beendende Diagonale gibt es nur in Welle 5 und C/, /Ending Diagonal only occurs in waves 5 and C/], dl: [/Leading Diagonale gibt es nur in Welle 1/, /Leading Diagonal only occurs in wave 1/] };
// z: Zählungen [Zählweise, Welle der ersten]; art = erwartete Arten; w = Welle davor bei mehreren
const F = {
  allein: { ch: L, z: [['N', 0]], art: ['dlb'] },
  welle1: { ch: IN1, z: [['N', 0], ['N', 1]], art: ['dl'] },
  welle5: { ch: IN5, z: [['N', 0], ['N', 5]], art: ['db'] },
  welleC: { ch: INC, h: 'ABC', z: [['ABC', 0], ['N', 3]], art: ['db'] },
  zwei: { ch: IN15, z: [['N', 0], ['N', 1], ['N', 5]], art: ['dl', 'db'] },
  expandierend: { ch: E, z: [['N', 0]], art: ['de'] },
  dreieckW4: { ch: D, z: [['N', 0], ['TRI', 4]], art: ['db'] },
  befund: { ch: L.map((w, i) => i === 1 ? [100, 85, 93, 65, 75, 40] : w), z: [['N', 0], ['N', 2]], art: ['dlb'] },
  dreieckInWelle1: { ch: [flach(D), [130, 60], [60, 330], [330, 220], [220, 380]], z: [['N', 0], ['N', [0, 1, 2, 3, 8, 9]], ['TRI', [3, 4, 5, 6, 7, 8]]], art: [], falsch: 'db' },
  impulseWelle1: { ch: [flach(LI), [130, 60], [60, 330], [330, 220], [220, 380]], z: [['N', 0], ...sub(0)], art: ['dl'] },
  impulseWelle5: { ch: [[0, 100], [100, 50], [50, 250], [250, 200], flach(LI, 200)], z: [['N', 0], ...sub(4)], art: [], falsch: 'dl' },
  impuls: { ch: [[0, 40], [40, 20], [20, 100], [100, 70], [70, 120]], z: [['N', 0]], art: [] },
  welle3: { ch: IN3, z: [['N', 0], ['N', 3]], art: [] },
  hart: { ch: [[0, 100], [100, 40], [40, 120], [120, 70], [70, 180]], z: [['N', 0]], art: [] }, // Welle 5 länger als Welle 3, Welle 3 < 1
};
const TXT = { de: { dl: 'Leading Diagonale erkannt', db: 'Beendende Diagonale erkannt', dlb: 'Diagonale erkannt (Leading oder Beendende)', de: 'Expandierende Diagonale erkannt', s: /^Welle .+ überschneidet Welle .+\. Bei einer Diagonale ist das erlaubt\.$/, p: /^Welle .+: / },
  en: { dl: 'Leading Diagonal detected', db: 'Ending Diagonal detected', dlb: 'Diagonal detected (Leading or Ending)', de: 'Expanding Diagonal detected', s: /^Wave .+ overlaps wave .+\. In a diagonal, this is allowed\.$/, p: /^Wave .+: / } };
const MK = W => { const P = [W[0][0]], main = [0]; W.forEach(w => { w.slice(1).forEach(v => P.push(v)); main.push(P.length - 1); });
  const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + 6 + Math.abs(P[i] - P[i - 1]) * 1.2);
  const W0 = 1100, H0 = 600, mn = Math.min(...P), mx = Math.max(...P), pad = (mx - mn) * .08, xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), main, all: P.map((p, i) => ({ x: xOf(T[i]), hl: (i ? p > P[i - 1] : p > P[1]) ? 'h' : 'l' })) }; };

(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r)); let bad = 0, n = 0;
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [dev, opt] of DEV) for (const lg of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + dev + ' ' + lg + ' ' + m); } };
    await page.route(u => u.hostname !== 'localhost', r => r.abort());
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto('http://localhost:' + PORT + '/?lang=' + lg); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    for (const [key, C] of Object.entries(F)) for (const ab of [false, true]) {
      const Dn = key + (ab ? ' abwärts' : ''), G = await page.evaluate(MK, ab ? C.ch.map(w => w.map(v => 500 - v)) : C.ch);
      await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      for (const [z, w] of C.z) { const w0 = w ? G.main[w - 1] : 0, idx = Array.isArray(w) ? w : w ? Array.from({ length: G.main[w] - w0 + 1 }, (_, i) => w0 + i) : G.main;
        await page.evaluate(([z, pts]) => { const I = PGS.img, P = I.path; pts.forEach((q, j) => { const x0 = Math.round(q.x * I.crop.f); let b = null;
          for (let x = Math.max(0, x0 - 3); x <= Math.min(I.w - 1, x0 + 3); x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!b || (q.hl === 'h' ? v < b.v : v > b.v)) b = { x, v }; }
          if (b) PGS.fadd(z, j, b.x, I.h - b.v - .5, j ? undefined : 'neu'); }); }, [z, idx.map(i => G.all[i])]); }
      const r = await page.evaluate(() => { document.querySelector('#fchk').click(); const fb = document.querySelector('#fb'), box = fb.querySelector('.ocdia');
        return { art: PGS.res.dia, warn: PGS.res.warn, nw: PGS.res.F.filter(x => x.k !== 'bad').length, bad: PGS.res.F.filter(x => x.k === 'bad').map(x => x.txt), after: !!box && box.previousElementSibling.classList.contains('ocsum'),
          p: box ? [...box.querySelectorAll('p')].map(p => [p.querySelector('b').innerText.trim(), p.querySelector(':scope>span').innerText.trim()]) : [], share: PGS.res.share() }; });
      const T = TXT[lg];
      const m = await page.evaluate(() => PGS.data().res.rows.map(x => x.m));
      if (C.falsch) ok(r.bad.some(x => FALSCH[C.falsch][lg === 'de' ? 0 : 1].test(x)), Dn + ': Verstoß fehlt: ' + r.bad.join(' | '));
      else ok(!r.bad.some(x => Object.values(FALSCH).some(f => f.some(re => re.test(x)))), Dn + ': Verstoß zu viel: ' + r.bad.join(' | '));
      if (key === 'welle5' || key === 'welleC') ok(m.some(x => x.startsWith('Beendende')) && !m.some(x => x.startsWith('Leading')), Dn + ': Muster ' + m);
      ok(JSON.stringify(r.art) === JSON.stringify(C.art), Dn + ': Art ' + JSON.stringify(r.art) + ' statt ' + JSON.stringify(C.art) + ' | ' + r.bad.join(' | '));
      ok(r.p.length === C.art.length && C.art.every((a, i) => { const [t, s] = r.p[i] || ['', '']; return (C.art.length > 1 ? T.p.test(t) && t.endsWith(T[a]) : t === T[a]) && T.s.test(s); }), Dn + ': Text ' + JSON.stringify(r.p));
      if (C.art.length) ok(r.after, Dn + ': steht nicht direkt unter der Zusammenfassung');
      ok(r.warn === r.nw && !/erkannt|detected/.test(r.share), Dn + ': Warnsignale ' + r.warn + '/' + r.nw + ', Kurztext ' + r.share);
      if (!ab && dev === 'PC' && !process.env.STILL) console.log('   ' + lg + ' ' + Dn + ': ' + (r.p.map(x => x.join(' — ')).join(' | ') || 'kein Hinweis'));
      if (SHOTS && !ab && key === 'zwei') await page.screenshot({ path: path.join(SHOTS, key + '-' + dev + '-' + lg + '.png'), fullPage: true });
    }
    // Leiste: Schrift auf 130 %, alle Beschriftungen ganz lesbar, Leiste nicht höher
    for (const w of dev === 'Handy' ? [390, 360] : [1366]) {
      await page.setViewportSize({ width: w, height: opt.viewport.height }); await page.waitForTimeout(250);
      const d = await page.evaluate(() => { const dock = document.querySelector('.ocdock'), bs = [...dock.querySelectorAll(':scope>button,:scope>.ocmw>button')], h0 = dock.getBoundingClientRect().height;
        const fs = bs.map(b => parseFloat(getComputedStyle(b).fontSize)); bs.forEach((b, i) => b.style.setProperty('font-size', fs[i] * 1.3 + 'px', 'important'));
        const cut = bs.filter(b => [b, ...b.querySelectorAll('span')].some(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map(b => b.innerText);
        const res = { h0, h1: dock.getBoundingClientRect().height, cut, t: bs.map(b => b.innerText.trim()), over: dock.scrollWidth - dock.clientWidth };
        return res; });
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'leiste-' + w + '-' + lg + '.png') });
      ok(!d.cut.length && d.over <= 0 && d.h1 <= d.h0 + 1, 'Leiste ' + w + ': ' + JSON.stringify(d));
      console.log('   ' + dev + ' ' + lg + ' ' + w + ' px: ' + d.t.join(' · ') + ' (' + d.h0 + ' → ' + d.h1 + ' px)');
      await page.evaluate(() => document.querySelectorAll('.ocdock button').forEach(b => b.style.removeProperty('font-size')));
    }
    if (errs.length) ok(false, 'Konsole: ' + [...new Set(errs)].slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
