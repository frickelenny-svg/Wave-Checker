// Test Diagonalen (28.12.2026, Lenny): A) richtiges Muster, wenn die Hauptwellen nur zu einem anderen Muster derselben Zählweise passen;
// B) Double Zigzag (W-X-Y) in Welle 1, 3 und 5 einer Diagonale erlaubt, mit Faustregel. Aufruf im Repo-Ordner: node tests/diagonale-muster.js
// (Playwright nötig; PWCH=msedge bzw. chrome; NUR=PC|Handy, ohne Angabe PC; EN=1 auf Englisch; SHOTS=Ordner für Bildschirmfotos).
// Eigener Chart, jeder Fall aufwärts und gespiegelt (abwärts); dazu „Wie geht es weiter?“ Leicht und Schwer.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8931, SHOTS = process.env.SHOTS, EN = !!process.env.EN;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = { PC: { viewport: { width: 1366, height: 860 } }, Handy: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } };
// Wellen als Preisfolgen. L = Leading (1 > 3 > 5), D = mit Dreieck in Welle 4 (nur Beendende), E = Expandierend
const L = [[0, 100], [100, 40], [40, 120], [120, 70], [70, 130]], E = [[0, 40], [40, 15], [15, 75], [75, 30], [30, 110]];
const D = [[0, 100], [100, 40], [40, 120], [120, 62, 98, 70, 92, 74], [74, 130]];
const mit = (B, o) => B.map((w, i) => o[i + 1] || w), wxy = ([a, b]) => [a, a + (b - a) * .5, a + (b - a) * .25, b];
const N = ['N', 0], NEU = { dl: 'Leading Diagonale', db: 'Beendende Diagonale', de: 'Expandierende Diagonale', imp: 'Impuls', fe: 'Expanded Flat', tre: 'Expandierendes Dreieck' };
// z: Unterteilungen [Zählweise, Welle]; m = Muster der Hauptzählung; bad = Texte der Regelverstöße; faust = Welle(n) mit Double Zigzag
const F = {
  // A) Unterteilung mit Befund: das Muster ist die Diagonale, nicht der Impuls
  befund: { ch: mit(L, { 2: [100, 85, 93, 65, 75, 40] }), z: [['N', 2]], m: 'dl', bad: [/^Welle 2, innen: Unterteilung als 1-2-3-4-5 nicht möglich/] },
  befundDe: { ch: mit(E, { 3: [15, 30, 22, 50, 38, 75] }), z: [['N', 3]], m: 'de', bad: [/^Welle 3, innen: Unterteilung als 1-2-3-4-5 nicht möglich/] },
  flat: { ch: [[60, 48, 54, 30, 38, 10], [10, 70], [70, 0]], h: 'ABC', z: [['N', 1]], m: 'fe', bad: [/^Welle A, innen: Unterteilung als 1-2-3-4-5 nicht möglich/] },
  dreieck: { ch: [[50, 60], [60, 56, 58, 48, 52, 44], [44, 68], [68, 34], [34, 80]], h: 'TRI', z: [['N', 2]], m: 'tre', bad: [/^Welle B, innen: Unterteilung als 1-2-3-4-5 nicht möglich/] },
  // B) W-X-Y in Welle 1, 3, 5
  dl1: { ch: mit(L, { 1: wxy(L[0]) }), z: [['WXY', 1]], m: 'dl', faust: [1] },
  dl3: { ch: mit(L, { 3: wxy(L[2]) }), z: [['WXY', 3]], m: 'dl', faust: [3] },
  dl5: { ch: mit(L, { 5: wxy(L[4]) }), z: [['WXY', 5]], m: 'dl', faust: [5] },
  dlAlle: { ch: mit(L, { 1: wxy(L[0]), 3: wxy(L[2]), 5: wxy(L[4]) }), z: [['WXY', 1], ['WXY', 3], ['WXY', 5]], m: 'dl', faust: [1, 3, 5] },
  db1: { ch: mit(D, { 1: wxy(D[0]) }), z: [['WXY', 1], ['TRI', 4]], m: 'db', faust: [1] },
  db5: { ch: mit(D, { 5: wxy(D[4]) }), z: [['WXY', 5], ['TRI', 4]], m: 'db', faust: [5] },
  de1: { ch: mit(E, { 1: [0, 30, 10, 40] }), z: [['WXY', 1]], m: 'de', faust: [1] },
  de3: { ch: mit(E, { 3: wxy(E[2]) }), z: [['WXY', 3]], m: 'de', faust: [3] },
  // weiterhin Fehler
  gemischt: { ch: mit(L, { 1: [0, 30, 15, 70, 50, 100], 3: wxy(L[2]) }), z: [['N', 1], ['WXY', 3]], m: 'dl', bad: [/innen: Unterteilung als (W-X-Y|1-2-3-4-5) nicht möglich/] }, // 5-3-5-3-5 ohne W-X-Y
  tz3: { ch: mit(L, { 3: [40, 70, 55, 90, 75, 120] }), z: [['TZ', 3]], m: 'dl', bad: [/^Welle 3, innen: Unterteilung als W-X-Y-X-Z nicht möglich/] },
  abcKurz: { ch: mit(L, { 1: [0, 110, 60, 100] }), z: [['ABC', 1]], m: 'dl', bad: [/./] }, // A-B-C mit zu kurzem C ist kein Double Zigzag
  imp3: { ch: [[20, 40], [40, 24], [24, 64, 44, 104], [104, 80], [80, 130]], z: [['WXY', 3]], m: 'imp', bad: [/^Welle 3, innen: Unterteilung als W-X-Y nicht möglich/] },
  impUeber: { ch: [[0, 50], [50, 25], [25, 150], [150, 40], [40, 160]], z: [], m: 'imp', bad: [/^(Impuls: )?Welle 4 überschneidet Welle 1/] },
};
const MK = W => { const P = [W[0][0]], main = [0]; W.forEach(w => { w.slice(1).forEach(v => P.push(v)); main.push(P.length - 1); });
  const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + 6 + Math.abs(P[i] - P[i - 1]) * 1.2);
  const W0 = 1100, H0 = 600, mn = Math.min(...P), mx = Math.max(...P), pad = (mx - mn) * .08, xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), main, all: P.map((p, i) => ({ x: xOf(T[i]), hl: (i ? p > P[i - 1] : p > P[1]) ? 'h' : 'l' })) }; };
const satzDe = (w, dl) => 'Welle ' + w + ' ist hier ein Double Zigzag. Das ist erlaubt, aber selten. Üblich ist ein ' + (dl ? 'Zigzag oder ein Impuls.' : 'einfaches Zigzag.');
const satzEn = (w, dl) => 'Wave ' + w + ' is a Double Zigzag here. That is allowed but rare. A ' + (dl ? 'zigzag or an impulse' : 'simple zigzag') + ' is the usual form.';

(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r)); let bad = 0, n = 0;
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const name = process.env.NUR || 'PC', ctx = await browser.newContext(DEV[name]), page = await ctx.newPage(), errs = [];
  await page.route(u => u.hostname !== 'localhost', r => r.abort());
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await page.goto('http://localhost:' + PORT + '/' + (EN ? '?lang=en' : '')); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
  for (const [key, C] of Object.entries(F)) for (const ab of [false, true]) {
    const Dn = name + ' ' + key + (ab ? ' abwärts' : ''), ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + Dn + ': ' + m); } };
    const G = await page.evaluate(MK, ab ? C.ch.map(w => w.map(v => 200 - v)) : C.ch); await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
    await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
    await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
    for (const [z, w] of [[C.h || 'N', 0], ...C.z]) { const w0 = w ? G.main[w - 1] : 0, idx = w ? Array.from({ length: G.main[w] - w0 + 1 }, (_, i) => w0 + i) : G.main;
      await page.evaluate(([z, pts]) => { const I = PGS.img, P = I.path; pts.forEach((q, j) => { const x0 = Math.round(q.x * I.crop.f); let b = null;
        for (let x = Math.max(0, x0 - 3); x <= Math.min(I.w - 1, x0 + 3); x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!b || (q.hl === 'h' ? v < b.v : v > b.v)) b = { x, v }; }
        if (b) PGS.fadd(z, j, b.x, I.h - b.v - .5, j ? undefined : 'neu'); }); }, [z, idx.map(i => G.all[i])]); }
    const r = await page.evaluate(() => { document.querySelector('#fchk').click(); const fb = document.querySelector('#fb'), d = fb.querySelector('details.ocdet'); if (d) d.open = true;
      return { bad: PGS.res.F.filter(x => x.k === 'bad').map(x => (x.who ? x.who + ': ' : '') + x.txt), warn: PGS.res.warn, wt: PGS.res.F.filter(x => x.k !== 'bad').map(x => x.who + ': ' + x.txt), errs: PGS.res.errs, m: PGS.data().res.rows[0].m, text: fb.innerText, faust: [...fb.querySelectorAll('.rnote.f')].map(e => e.innerText.replace(/\s+/g, ' ')), lines: PGS.res.lines }; });
    const want = C.bad || [];
    ok(r.bad.length === want.length && (EN || want.every((re, i) => re.test(r.bad[i]))), 'Regelverstöße: ' + JSON.stringify(r.bad));
    ok(r.m.startsWith(NEU[C.m]), 'Muster „' + r.m + '“ statt ' + NEU[C.m]);
    if (key !== 'impUeber') ok(!r.bad.some(x => /überschneidet Welle 1|overlaps wave 1/.test(x)), 'Impuls-Fehler: ' + r.bad);
    const fz = r.faust.filter(x => /Double Zigzag/.test(x));
    ok(fz.length === (C.faust || []).length && (C.faust || []).every((w, i) => fz[i].includes((EN ? satzEn : satzDe)(w, C.m === 'dl'))), 'Faustregel: ' + JSON.stringify(fz));
    if (C.faust) ok(r.warn === 0 && r.lines > 0, 'Warnsignale ' + JSON.stringify(r.wt) + ', Grenzlinien ' + r.lines);
    if (!process.env.STILL) console.log('   ' + Dn + ': ' + r.m + ' | ' + (r.bad.join(' | ') || '✓') + (fz.length ? ' | ' + fz.join(' ') : ''));
    if (SHOTS && !ab) await page.screenshot({ path: path.join(SHOTS, key + '-' + name + (EN ? '-en' : '') + '.png'), fullPage: true });
  }
  // „Wie geht es weiter?“: letzte Welle einer Diagonale als W-X-Y (Leicht), Welle 1 als W-X-Y gezählt (Schwer); W-X-Y-X-Z bleibt ein Fehler.
  // Der EW-Marathon wertet auf dem Server mit der alten Tabelle, der Browser zeigt dort dasselbe.
  for (const k of ['dl', 'db', 'de']) for (const art of ['WXY', 'TZ', 'marathon', 'schwer']) {
    const r = await page.evaluate(([k, art]) => { const S = art === 'schwer';
      for (let i = 0; i < 400; i++) { if (art === 'marathon') { let P = PAT[k], R = pgData(P); window.MTR = null; progn({ mt: { P, R, cut0: 4, tryR: (a, t, ok) => { window.MTR = { ok, srv: pgLeichtOk(P, R, 4, a.ch, a.pts).ok }; } } }, 'leicht'); } else progn(k, S ? 'schwer' : 'leicht');
        if (PGS.cut !== 4) continue; const R = PGS.R, t0 = R.mp[4], t1 = R.mp[5], a = R.pr[t0], b = R.pr[t1], at = (f, g) => ({ x: t0 + (t1 - t0) * f, p: a + (b - a) * g });
        if (R.tree.kids[0].key !== 'zig') continue;
        if (S) { const e = R.piv.filter(q => q.lev === 2 && q.w1 === 1).sort((x, y) => x.t - y.t); R.mp.forEach((t, j) => PGS.fadd('N', j, t, R.pr[t], j ? undefined : 'neu'));
          [{ t: R.mp[0], p: R.pr[R.mp[0]] }, ...e].forEach((q, j) => PGS.fadd('WXY', j, q.t, q.p, j ? undefined : 'neu')); document.querySelector('#fchk').click(); }
        else { const kd = art === 'TZ' ? 'TZ' : 'WXY'; PGS.m.ch = { 5: kd }; PGS.m.pts = kd === 'TZ' ? [at(.2, .5), at(.35, .3), at(.55, .8), at(.7, .6), at(1, 1)] : [at(.3, .5), at(.5, .25), at(1, 1)];
          PGS.redraw ? PGS.redraw() : 0; window.dispatchEvent(new Event('resize')); const c = document.querySelector('#chk'); if (c) { c.disabled = false; c.click(); } }
        return { txt: document.querySelector('#fb').innerText, done: PGS.m.done, mt: window.MTR }; } return null; }, [k, art]);
    const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + k + ' ' + art + ': ' + m); } };
    if (!r) { ok(false, 'keine Runde gefunden'); continue; }
    if (art === 'WXY' || art === 'schwer') ok(r.done && /Double Zigzag\. Das ist erlaubt, aber selten|Double Zigzag here/.test(r.txt), JSON.stringify(r)); else ok(!r.done, 'angenommen: ' + JSON.stringify(r));
    if (art === 'marathon') ok(r.mt && r.mt.ok === r.mt.srv && !r.mt.ok, 'Browser und Server verschieden: ' + JSON.stringify(r.mt));
    if (!process.env.STILL) console.log('   ' + k + ' ' + art + ': ' + r.txt.replace(/\s+/g, ' ').slice(0, 260));
  }
  if (errs.length) { bad++; console.log('  FEHLER Konsole: ' + [...new Set(errs)].slice(0, 3).join(' | ')); }
  await browser.close(); server.close();
  console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
