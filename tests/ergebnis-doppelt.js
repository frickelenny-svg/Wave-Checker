// Test „Eigenen Chart prüfen“: derselbe Verstoß nur einmal, Mustername statt „Start–5“ (seit 24.12.2026, Lenny).
// Aufruf im Repo-Ordner: node tests/ergebnis-doppelt.js   (Playwright nötig; PWCH=msedge bzw. PWCH=chrome; NUR=Handy|iPad|PC, dabei PORT=… für gleichzeitige Läufe; SHOTS=Ordner für Bildschirmfotos)
// Handy, iPad (Touch) und PC (Maus), je Deutsch und Englisch, Liniencharts wie in ergebnis-kurz.js. Je Fall: Zahl und Namen der Regelverstöße, Nummern im
// Chart, Kurztext, gespeicherte Zeilen, nirgends „Start–“, auf Englisch keine deutschen Reste.
//  beispiel     Welle 3 mit 1–5 unterteilt, 4 überschneidet 1: genau ein Verstoß „Impuls in Welle 3“, Hauptzählung regelkonform
//  abwaerts     dasselbe gespiegelt; zigzag: Fehler in Welle A (Name „Impuls“ ohne Zusatz); angefangen: Hauptzählung nur bis 3
//  nurinnen     Unterteilung für sich eine regelkonforme Diagonale, in Welle 3 nicht erlaubt: „Welle 3, innen“ bleibt, Hauptwellen im Kurztext regelkonform
//  beide        Verstoß in der Unterteilung und in der Hauptzählung; zwei: Verstöße in Welle 3 und 5; zweiinnen: zwei unmögliche Unterteilungen (A-B-C in 1 und 3)
//  richtung     Labels ohne Richtungswechsel in der Unterteilung: neutraler Name „Zählung 1-2-3-4-5“
//  gleichgross  zwei Zählungen überschneiden sich: „Impuls Nr. 1 und Impuls Nr. 2 …“
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8898, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 860 } }]];
const W1 = [20, 28, 24, 36, 32, 40], W2 = [40, 28, 34, 24], BAD = [24, 60, 44, 100, 50, 104], DIA = [24, 60, 44, 100, 50, 124], up = [W1, W2, BAD, [104, 88, 96, 80], [80, 110, 95, 130]];
const main = n => ['N', 0, Array.from({ length: n + 1 }, (_, i) => i)], sub = (z, w) => [z, w]; // sub: alle Teilwellen der Welle w
const F = {
  beispiel: { ch: up, z: [main(5), sub('N', 3)], bad: [['Impuls in Welle 3', 'Impulse in wave 3', /überschneidet/]], main: true, ok: [0] },
  abwaerts: { ch: up.map(w => w.map(v => 180 - v)), z: [main(5), sub('N', 3)], bad: [['Impuls in Welle 3', 'Impulse in wave 3', /überschneidet/]], main: true, ok: [0] },
  zigzag: { ch: [[104, 68, 84, 28, 78, 24], [24, 40, 32, 60], [60, 30, 45, 0]], z: [['ABC', 0, [0, 1, 2, 3]], sub('N', 1)], bad: [['Impuls', 'Impulse', /überschneidet/]], main: true, ok: [0] },
  angefangen: { ch: up, z: [main(3), sub('N', 3)], bad: [['Impuls in Welle 3', 'Impulse in wave 3', /überschneidet/]], main: true, ok: [0] },
  nurinnen: { ch: [W1, W2, DIA, [124, 100, 110, 90], [90, 120, 105, 150]], z: [main(5), sub('N', 3)], bad: [['Welle 3, innen', 'Wave 3, inside', /überschneidet/]], main: true, ok: [] },
  beide: { ch: [W1, W2, BAD, [104, 80, 90, 36], [36, 70, 55, 110]], z: [main(5), sub('N', 3)], bad: [['Impuls', 'Impulse', /überschneidet/], ['Impuls in Welle 3', 'Impulse in wave 3', /überschneidet/]], main: false, ok: [] },
  zwei: { ch: [W1, W2, BAD, [104, 88, 96, 80], [80, 116, 100, 156, 106, 160]], z: [main(5), sub('N', 3), sub('N', 5)], bad: [['Impuls in Welle 3', 'Impulse in wave 3', /überschneidet/], ['Impuls in Welle 5', 'Impulse in wave 5', /überschneidet/]], main: true, ok: [0] },
  zweiinnen: { ch: [[20, 34, 26, 40], W2, [24, 70, 50, 104], [104, 88, 96, 80], [80, 110, 95, 130]], z: [main(5), sub('ABC', 1), sub('ABC', 3)], bad: [['Welle 1, innen', 'Wave 1, inside', /nicht möglich/], ['Welle 3, innen', 'Wave 3, inside', /nicht möglich/]], main: true, ok: [] },
  richtung: { ch: up, z: [main(5), ['N', 3, [0, 2, 3]]], bad: [['Zählung 1-2-3-4-5', 'Count 1-2-3-4-5', /wechselt die Richtung nicht/]], main: true, ok: [0], roh: true },
  gleichgross: { ch: up, z: [main(3), ['N', 0, [2, 3, 4, 5]]], bad: [['', '', /^Impuls Nr\. 1 und Impuls Nr\. 2 überschneiden sich, sind aber gleich groß/]], main: false, ok: [], conf: true } };
const MK = W => { const P = [W[0][0]], main = [0]; W.forEach(w => { w.slice(1).forEach(v => P.push(v)); main.push(P.length - 1); });
  const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + 6 + Math.abs(P[i] - P[i - 1]) * 1.2);
  const W0 = 1100, H0 = 600, mn = Math.min(...P), mx = Math.max(...P), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), main, all: P.map((p, i) => ({ x: xOf(T[i]), hl: (i ? p > P[i - 1] : p > P[1]) ? 'h' : 'l' })) }; };
const DEU = /Welle|Teilwelle|innen|verletzt|Verstoß|Zählung|Impuls\b|Geprüft|überschneid|nicht|regelkonform/;

(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV.filter(d => !process.env.NUR || d[0] === process.env.NUR)) for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], en = lang === 'en';
    await page.route(u => u.hostname !== 'localhost', r => r.abort());
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto('http://localhost:' + PORT + '/' + (en ? '?lang=en' : '')); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    for (const [key, C] of Object.entries(F)) {
      const D = name + '/' + lang + ' ' + key, ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + D + ': ' + m); } };
      const G = await page.evaluate(MK, C.ch); await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      const stx = [];
      for (const [z, a, l] of C.z) { // Hauptzählung: [z, erstes Label, Wendepunkte der Hauptwellen]; Unterteilung: [z, Welle, Teilpunkte (ohne = alle)]
        const haupt = l && !(C.roh && a), w0 = haupt ? 0 : G.main[a - 1], idx = haupt ? l.map(k => G.main[k]) : l ? l.map(k => w0 + k) : Array.from({ length: G.main[a] - w0 + 1 }, (_, i) => w0 + i);
        await page.evaluate(([z, from, pts]) => { const I = PGS.img, P = I.path; pts.forEach((q, j) => { const x0 = Math.round(q.x * I.crop.f); let b = null;
          for (let x = Math.max(0, x0 - 3); x <= Math.min(I.w - 1, x0 + 3); x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!b || (q.hl === 'h' ? v < b.v : v > b.v)) b = { x, v }; }
          if (b) PGS.fadd(z, from + j, b.x, I.h - b.v - .5, j ? undefined : 'neu'); }); }, [z, haupt ? a : 0, idx.map(i => G.all[i])]);
        stx.push(await page.evaluate(() => (document.querySelector('.pgst') || {}).textContent + ' ' + ((document.querySelector('.pgconf') || {}).textContent || ''))); }
      ok(!stx.some(s => /Start–|start–/i.test(s)), '„Start–“ in der Leiste: ' + stx.join(' | '));
      const r = await page.evaluate(() => { document.querySelector('#fchk').click(); const fb = document.querySelector('#fb'), q = PGS.res, d = fb.querySelector('details.ocdet'); if (d) d.open = true;
        const D = PGS.data(); return { errs: q.errs, F: q.F.map(x => ({ n: x.n, k: x.k, who: x.who, txt: x.txt })), share: q.share(), text: fb.innerText, li: [...fb.querySelectorAll('.ocf.b')].map(e => ({ who: (e.querySelector('.ocft b') || {}).textContent || '', t: e.textContent })),
          sum: fb.querySelector('.ocsum').textContent, fit: [...fb.querySelectorAll('.ocfit')].map(e => e.textContent), badges: [...document.querySelectorAll('#svg .ocbg')].map(g => +g.dataset.f), rows: D.res.rows, rowsT: D.res.rows.map(x => tx(x.t)),
          alt: tx('Die Zählungen Start–5 (1-2-3-4-5) und Start–C (A-B-C) überschneiden sich, sind aber gleich groß (große Welle).') }; });
      await page.waitForTimeout(80); const nB = C.bad.length, B = r.F.filter(x => x.k === 'bad');
      ok(B.length === nB && r.li.length === nB, B.length + ' Verstöße statt ' + nB + ': ' + JSON.stringify(B));
      ok((en ? (nB === 1 ? /1 rule violation\b/ : new RegExp(nB + ' rule violations')) : nB === 1 ? /1 Regelverstoß ?·/ : new RegExp(nB + ' Regelverstöße')).test(r.sum), 'Zusammenfassung „' + r.sum + '“');
      C.bad.forEach(([de, e, re], i) => { const x = B[i]; if (!x) return; ok(x.who === (en ? e : de) && r.li[i].who === x.who, 'Name „' + x.who + '“ / „' + r.li[i].who + '“ statt „' + (en ? e : de) + '“'); if (!en) ok(re.test(x.txt), 'Text „' + x.txt + '“'); });
      ok(r.F.every((x, i) => x.n === i + 1) && new Set(r.badges).size === r.F.length && r.badges.length === r.F.length, 'Nummern im Chart ' + r.badges + ' zu ' + r.F.length + ' Befunden');
      ok((en ? (C.main ? /Main waves follow the rules ✓/ : /Main waves break a rule ✗/) : C.main ? /Hauptwellen regelkonform ✓/ : /Hauptwellen verletzen eine Regel ✗/).test(r.share), 'Kurztext „' + r.share + '“');
      ok((r.share.match(/✗ /g) || []).length - (C.main ? 0 : 1) >= 1 && r.share.length <= 250, 'Kurztext ohne Verstoß bzw. zu lang „' + r.share + '“');
      const all = [r.text, r.share, JSON.stringify(r.rows), JSON.stringify(r.F)].join('\n');
      ok(!/Start–|start–/i.test(all), '„Start–“ im Ergebnis: ' + (all.match(/.{30}start–.{20}/i) || [])[0]);
      ok(!/(Impuls|Zigzag|Impulse):? ?(Geprüft als|Checked as)|Impuls[^\n]{0,12}\(1-2-3-4-5\)/.test(all) && !r.fit.some(f => !/^(Geprüft als|Checked as)/.test(f)), 'Name doppelt: ' + r.fit.join(' | '));
      ok(!r.rows.some(x => /nicht geprüft/.test(x.t)), 'Zeile „nicht geprüft“'); C.ok.forEach(i => ok(r.rows[i].s !== 'bad' && r.fit.length >= 1, 'Hauptzählung nicht weiter geprüft ' + JSON.stringify(r.rows)));
      ok(r.rows.filter(x => x.s === 'bad').length >= 1, 'gespeicherte Zeile ohne Verstoß');
      if (en) { ok(!DEU.test(r.text) && !DEU.test(r.share), 'deutsche Reste: ' + (r.text + r.share).split('\n').filter(x => DEU.test(x)).join(' | ')); ok(!r.rowsT.some(x => DEU.test(x)), 'gespeicherte Zeilen deutsch: ' + r.rowsT); ok(/^The counts /.test(r.alt) && !DEU.test(r.alt), 'alte gespeicherte Zeile: ' + r.alt); }
      const png = await page.evaluate(async () => { const b = (await PGS.share()).blob; return b && b.size; }).catch(e => 'Fehler ' + e.message); ok(png > 5000, 'Bild: ' + png);
      if (name === 'PC' && !process.env.STILL) console.log('   ' + D + ': ' + r.share + '  [' + r.fit.join(' | ') + ']' + (C.conf ? ' ' + stx.pop() : ''));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, key + '-' + name + '-' + lang + '.png'), fullPage: true });
    }
    if (errs.length) { bad++; console.log('  FEHLER ' + name + '/' + lang + ' Konsole: ' + [...new Set(errs)].slice(0, 3).join(' | ')); }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
