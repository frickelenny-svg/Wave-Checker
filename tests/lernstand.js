// Test „Mein Lernstand“ (05.12.2026, Lenny): Playwright, Handy/iPad/PC, Supabase-Attrappe (PGlite) wie tests/fortschritt.js.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/lernstand.js   (npm i playwright @electric-sql/pglite; NUR=Gerät, SHOTS=Ordner)
// Geprüft:
//  1) Bewertung mit Testdaten: Stufen neu/lernend/sicher/gemeistert (Grenzen aus LS_CFG), jüngere zählen stärker, nur die letzten 30, Gewicht eigener
//     Charts 0,3 (nachgerechnet), Trend besser/gleich/schlechter/zu wenig, Oberkategorie = Durchschnitt, Stärkstes Muster/Größte Baustelle.
//  2) Erfassung aus jedem Modus beim richtigen Muster: Chart durchzählen (falsch → mit Tipps, sauber → 1. Versuch), Fehler finden Leicht (gefunden,
//     „Ich weiß nicht“ = übersehen mit Regel und Welle) und Schwer, Muster erkennen (gewählt vs. richtig), Blitz, Subwellen zählen, Quiz (getaggte
//     Frage mit Regel und Welle, ungetaggte zählt nicht), Tagesaufgabe, Wie geht es weiter? – Schwer, Eigenen Chart prüfen (Gewicht, erneut prüfen
//     ersetzt), Übungsrunde im Tutorial zählt nicht.
//  3) Anzeige mit echten Tipps: Rang-Blatt → Mein Lernstand, Zusammenfassung, Muster-Baum (alle 12 Muster, Stufe als Text + Symbol), Detail
//     (häufigste Regeln mit „Warum?“ und zurück, Problem-Welle, Verwechslung, Mini-Charts → Vollbild, Verlauf).
//  4) Gezielt üben: Serie aus 5 Runden mit genau diesem Muster, „Fehler finden“ mit der häufigsten Fehler-Regel, Leiste, Vorher/Nachher.
//  5) Konto: Gast-Einträge beim Anmelden ins Konto, zweites Gerät holt sie, Dritte sehen nichts, Abmelden entfernt sie aus dem Browser.
//  6) Datenschutzerklärung nennt den Lernstand. Keine Fehler in der Konsole.
//  7) Teil 2: Fälligkeiten (1, 3, 7, 14, 30 Tage, Fehler setzt zurück, zu früh zählt nicht, mit Tipps bleibt die Stufe, eigene Charts zählen nicht, Reihenfolge),
//     „Heute fällig“ auf der Startseite (Handy unter der Tagesaufgabe) bzw. im Rang-Blatt, gemischte Serie mit echten Tipps bis zum Ende, danach nichts
//     fällig und Karte weg; „Deine Woche“ (Werte nachgerechnet, Aufstieg, Karte im Lernstand); Schalter „Wochenrückblick“ anfangs aus und speichert;
//     ?lernstand=1 und Antippen der Mitteilung öffnen den Lernstand.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8831, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const PV = [30, 60, 20, 100, 75, 120]; // Impuls mit Welle 2 unter dem Start von Welle 1 (IMP-1), wie tests/warum.js
const MKC = PV => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 6 + Math.abs(PV[i] - PV[i - 1]) * 1.2);
  const W0 = 1100, H0 = 560, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), x: T.map(xOf), hl: PV.map((p, i) => i === 0 ? (PV[1] > p ? 'l' : 'h') : (p > PV[i - 1] ? 'h' : 'l')) }; };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV.filter(d => !process.env.NUR || d[0].includes(process.env.NUR))) {
    const T = Date.now(), D = await makeDb(), IMG = new Map(), log = [];
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const mk = async () => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept()); await attach(page, D, IMG, log);
      await page.addInitScript(() => { if (!sessionStorage.getItem('ls0')) { sessionStorage.setItem('ls0', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1'); });
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#rkb'); return { ctx, page, errs }; };
    const A = await mk(), page = A.page, touch = !!opt.hasTouch;
    const tap = async (sel, p = page) => { const l = typeof sel === 'string' ? p.locator(sel).first() : sel; await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(60);
      const b = await l.boundingBox(); if (touch) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(250); };
    const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + n + '.png'), fullPage: true }); };
    const L = () => page.evaluate(() => lsLoad().l);
    const last = async () => (await L()).slice(-1)[0];
    const clr = () => page.evaluate(() => localStorage.removeItem('waveChecker.lernstand'));
    try {
      // ---- 1) Bewertung mit Testdaten
      const r1 = await page.evaluate(() => { const now = Date.UTC(2026, 11, 5, 12), d = 864e5, l = []; let id = 0;
        const add = (p, r, ago, m) => l.push({ i: 'x' + (id++), t: now - ago, m: m || 'count', p, r, x: [] });
        for (let i = 0; i < 4; i++) add('imp', 'e', i * d);
        for (let i = 0; i < 10; i++) add('zig', 'e', i * d);                       // 100 %, 10 Runden → sicher
        for (let i = 0; i < 25; i++) add('fr', 'e', i * 1000);                     // 100 %, 25 Runden → gemeistert
        for (let i = 0; i < 10; i++) add('fe', i % 2 ? 'f' : 't', i * 1000);        // 25 % → lernend
        for (let i = 0; i < 15; i++) add('fru', 'f', 1e6 + i * 1000); for (let i = 0; i < 15; i++) add('fru', 'e', i * 1000);   // neue richtig
        for (let i = 0; i < 15; i++) add('trk', 'e', 1e6 + i * 1000); for (let i = 0; i < 15; i++) add('trk', 'f', i * 1000);   // neue falsch
        for (let i = 0; i < 30; i++) add('tre', 'f', 1e6 + i * 1000); for (let i = 0; i < 10; i++) add('tre', 'e', i * 1000);   // 40 Runden, nur 30 zählen
        for (let i = 0; i < 6; i++) add('dl', 'f', 40 * d + i * 1000); for (let i = 0; i < 6; i++) add('dl', 'e', 2 * d + i * 1000); // Trend besser
        for (let i = 0; i < 6; i++) add('db', 'e', 40 * d + i * 1000); for (let i = 0; i < 6; i++) add('db', 'f', 2 * d + i * 1000); // Trend schlechter
        for (let i = 0; i < 6; i++) add('de', i % 2 ? 'e' : 'f', 40 * d + i * 1000); for (let i = 0; i < 6; i++) add('de', i % 2 ? 'e' : 'f', 2 * d + i * 1000); // gleich
        for (let i = 0; i < 6; i++) add('dz', 'e', i * d);                                                                     // kein Trend
        for (let i = 0; i < 10; i++) add('tz', i < 5 ? 'e' : 'f', i * 1000, i < 5 ? 'own' : 'count');                       // eigene Charts 0,3
        const S = lsStats(l, now), P = k => S.P[k];
        // nachrechnen (unabhängig): tre = 10 neue e, dann 20 alte f im Fenster; tz = 5 own e (neueste), 5 count f
        const c = LS_CFG, wsum = (a) => { let s = 0, w = 0; a.forEach(([pt, g], i) => { const x = Math.pow(c.abfall, i) * g; s += x * pt; w += x; }); return Math.round(s / w * 100); };
        const tre = wsum(Array.from({ length: 30 }, (_, i) => [i < 10 ? 1 : 0, 1])), tz = wsum(Array.from({ length: 10 }, (_, i) => [i < 5 ? 1 : 0, i < 5 ? c.gewichtEigen : 1]));
        return { lv: Object.fromEntries(Object.keys(S.P).map(k => [k, P(k).lvl])), pct: Object.fromEntries(Object.keys(S.P).map(k => [k, P(k).pct])), tr: Object.fromEntries(Object.keys(S.P).map(k => [k, P(k).trend])),
          tre, tz, flats: S.cats.find(x => x.t === 'Flats').pct, best: S.best && S.best.p, worst: S.worst && S.worst.p, n: S.n, c }; });
      ok(r1.lv.imp === 'neu' && r1.lv.zig === 'sicher' && r1.lv.fr === 'gem' && r1.lv.fe === 'lern', 'Stufen: ' + JSON.stringify(r1.lv));
      ok(r1.pct.fe > 20 && r1.pct.fe < 30 && r1.pct.zig === 100, 'Prozent fe/zig: ' + JSON.stringify(r1.pct));
      ok(r1.pct.fru > 50 && r1.pct.trk < 50, 'Jüngere zählen stärker: fru ' + r1.pct.fru + ', trk ' + r1.pct.trk);
      ok(r1.pct.tre === r1.tre && r1.pct.tre > 33, 'Nur die letzten 30: ' + r1.pct.tre + ' statt ' + r1.tre);
      ok(r1.pct.tz === r1.tz && r1.tz < 50, 'Gewicht eigener Charts 0,3: ' + r1.pct.tz + ' statt ' + r1.tz);
      ok(r1.tr.dl === 'up' && r1.tr.db === 'down' && r1.tr.de === 'eq' && r1.tr.dz === null, 'Trend: ' + JSON.stringify(r1.tr));
      ok(r1.flats === Math.round((r1.pct.fr + r1.pct.fe + r1.pct.fru) / 3), 'Flats = Durchschnitt: ' + r1.flats);
      ok(r1.best && r1.worst && r1.pct[r1.best] >= r1.pct[r1.worst], 'Stärkstes/Baustelle: ' + r1.best + '/' + r1.worst);

      // ---- 2) Erfassung aus jedem Modus
      await clr();
      // Chart durchzählen: falsch → richtig (mit Tipps), dann sauber
      await page.evaluate(() => { count(PAT.fr); const d = TUTCTX.data, s = d.R.piv.slice(); s[2] = Math.max(s[1] + 1, s[2] - 6); FBREG.set(s); });
      await page.evaluate(() => document.querySelector('#chk').click());
      let e = await last(); ok(e && e.p === 'fr' && e.r === 'f' && e.m === 'count' && e.w && e.c && e.k, 'Durchzählen falsch: ' + JSON.stringify(e && { ...e, c: !!e.c }));
      await page.evaluate(() => { FBREG.set(TUTCTX.data.R.piv.slice()); document.querySelector('#chk').click(); });
      e = await last(); ok(e && e.r === 't' && (await L()).length === 1, 'Durchzählen danach richtig: mit Tipps, gleicher Eintrag ' + JSON.stringify(e && e.r));
      await page.evaluate(() => { count(PAT.imp); FBREG.set(TUTCTX.data.R.piv.slice()); document.querySelector('#chk').click(); });
      e = await last(); ok(e && e.p === 'imp' && e.r === 'e' && !e.c, 'Durchzählen 1. Versuch: ' + JSON.stringify(e && e.r));
      // Fehler finden Leicht: gefunden, dann „Ich weiß nicht“
      await page.evaluate(() => localStorage.setItem('waveChecker.findLvl', 'leicht'));
      await page.evaluate(() => { findSub('zig', 'leicht'); document.querySelector('[data-w="' + FFS.inv[0] + '"]').click(); document.querySelector('[data-r="' + FFS.id + '"]').click(); document.querySelector('#go').click(); });
      e = await last(); ok(e && e.p === 'zig' && e.m === 'find' && e.r === 'e', 'Fehler finden gefunden: ' + JSON.stringify(e && [e.p, e.m, e.r]));
      const ff = await page.evaluate(() => { findSub('fe', 'leicht'); document.querySelector('#dk').click(); return { id: FFS.id, wv: FFS.wv }; });
      e = await last(); ok(e && e.p === 'fe' && e.r === 'f' && e.x[0] === ff.id && e.w === String(ff.wv), 'Fehler finden übersehen: ' + JSON.stringify(e && [e.x, e.w, ff]));
      ok(await page.evaluate(([id, e]) => !/^Regel /.test(lsRuleName(id, 'fe', e)), [ff.id, e]), 'Name der übersehenen Regel fehlt: ' + ff.id);
      // Fehler finden Schwer: falsche Welle
      await page.evaluate(() => findSub('imp', 'schwer')); await page.waitForFunction(() => window.FFS && FFS.hard && document.querySelector('[data-w]'), null, { timeout: 8000 });
      await page.evaluate(() => { const w = PAT.imp.waves.find(x => !FFS.inv.includes(x)); document.querySelector('[data-w="' + w + '"]').click(); const t = document.querySelector('#fft'); t.value = 'keine Ahnung was hier ist'; t.oninput(); document.querySelector('#fftgo').click(); });
      e = await last(); ok(e && e.p === 'imp' && e.m === 'find-schwer' && e.r === 'f', 'Fehler finden Schwer: ' + JSON.stringify(e && [e.p, e.m, e.r]));
      // Muster erkennen: falsches Muster (andere Wellenzahl) → gewählt vs. richtig
      const rg = await page.evaluate(() => { recogNormal(); const P = TUTCTX.data.P, k = P.labels.length === 4 ? 'imp' : 'zig'; document.querySelector('[data-k="' + k + '"]').click(); document.querySelector('#go').click(); return { p: P.key, k }; });
      e = await last(); ok(e && e.p === rg.p && e.g === rg.k && e.r === 'f' && e.m === 'recog', 'Muster erkennen: ' + JSON.stringify(e && [e.p, e.g, e.r, rg]));
      // Blitz: falsche Antwort
      await page.evaluate(() => blitz({ id: 'lstest', name: 'Test', keys: ['imp', 'zig'] }, 'mittel')); await page.waitForSelector('[data-bz]', { timeout: 15000 });
      const bz = await page.evaluate(() => { const P = FB.a.k, k = P === 'zig' ? 'imp' : 'zig'; document.querySelector('[data-bz="' + k + '"]').click(); return { p: P, k }; });
      e = await last(); ok(e && e.m === 'blitz' && e.p === bz.p && e.g === bz.k && e.r === 'f', 'Blitz: ' + JSON.stringify(e && [e.m, e.p, e.g]));
      await page.evaluate(() => { BZ++; resDrop(); home(); });
      // Subwellen zählen: erst falsch, dann alle Stufen richtig
      await page.evaluate(() => { sub('zig'); const d = TUTCTX.data, g = d.stages[0], s = g.truth.slice(); s[1] = Math.max(1, s[1] - 5); FBREG.set({ s: 0, sel: s, fixed: [] }); document.querySelector('#chk').click(); });
      e = await last(); ok(e && e.p === 'zig' && e.m === 'sub' && e.r === 'f', 'Subwellen falsch: ' + JSON.stringify(e && [e.p, e.m, e.r]));
      const subOk = await page.evaluate(async () => { const d = TUTCTX.data, m = d.m; for (let s = 0; s < d.stages.length; s++) { const g = d.stages[s]; m.sel = s ? g.truth.slice() : g.truth.slice(); FBREG.set({ s, sel: m.sel, fixed: m.fixed });
          document.querySelector('#chk').click(); const nx = document.querySelector('#nxt'); if (!nx) return 'kein Weiter in Stufe ' + s; if (s < d.stages.length - 1) nx.click(); } return 'ok'; });
      e = await last(); ok(subOk === 'ok' && e.r === 't', 'Subwellen danach gelöst: ' + subOk + ' ' + (e && e.r));
      // Quiz: getaggte Frage falsch, ungetaggte zählt nicht
      await page.evaluate(() => qReady()); const n0 = (await L()).length;
      await page.evaluate(() => { const q = QZ.find(x => x.id === 'fl-04'); quizAsk({ cat: 'Flats', qs: [q], i: 0, res: [] }); document.querySelector('[data-a="' + (q.richtig ? 0 : 1) + '"]').click(); document.querySelector('#qg').click(); });
      e = await last(); ok(e && e.m === 'quiz' && e.p === 'fru' && e.r === 'f' && e.x[0] === 'FRU-3' && e.w === 'C', 'Quiz getaggt: ' + JSON.stringify(e && [e.m, e.p, e.x, e.w]));
      await page.evaluate(() => { const q = QZ.find(x => x.id === 'gb-01'); quizAsk({ cat: null, qs: [q], i: 0, res: [] }); document.querySelector('[data-a="' + q.richtig + '"]').click(); document.querySelector('#qg').click(); });
      ok((await L()).length === n0 + 1, 'Ungetaggte Quizfrage wurde erfasst');
      ok(await page.evaluate(() => QZ.filter(q => q.muster).every(q => PAT[q.muster]) && QZ.filter(q => q.muster).length >= 30), 'Quiz-Tags ungültig oder zu wenige');
      await page.evaluate(() => resDrop());
      // Tagesaufgabe: falsche Zählweise
      const dl = await page.evaluate(() => { daily(); const P = TUTCTX.data.P, n = TUTCTX.data.R.piv.length, z = ZW.findIndex(w => w.labels.length !== n); FBREG.set({ z, sel: ZW[z].labels.map((_, i) => i * 3) }); document.querySelector('#chk').click(); return P.key; });
      e = await last(); ok(e && e.m === 'daily' && e.p === dl && e.r === 'f', 'Tagesaufgabe: ' + JSON.stringify(e && [e.m, e.p, e.r, dl]));
      // Wie geht es weiter? – Schwer: Welle 2 unter dem Start (IMP-1)
      await page.evaluate(() => { progn('zig', 'schwer'); PGS.setTf(4); const R = PGS.R, a = R.c[R.mp[0]], b = R.c[R.mp[1]]; PGS.fadd('N', 0, R.mp[0], a); PGS.fadd('N', 1, R.mp[1], b); PGS.fadd('N', 2, R.mp[2], a - (b - a) * .4); PGS.fadd('N', 3, R.mp[2] + (R.mp[2] - R.mp[1]), b + (b - a)); document.querySelector('#fchk').click(); }); // Punkt 3 in der Zukunftszone (sonst ist Prüfen gesperrt)
      e = await last(); ok(e && e.m === 'progn-schwer' && e.p === 'zig' && e.r === 'f' && e.x.includes('IMP-1') && e.w === '2', 'Wie geht es weiter? Schwer: ' + JSON.stringify(e && [e.m, e.p, e.r, e.x, e.w]));
      // Eigenen Chart prüfen: IMP-1, Gewicht, erneut prüfen ersetzt
      const G = await page.evaluate(MKC, PV);
      await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      const set = await page.evaluate(([G, PV]) => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
          for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
          return best ? [best.x, I.h - best.v - .5] : null; };
        const pos = PV.map((_, j) => at(j)); if (pos.some(q => !q)) return null; const F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null;
        const c = PGS.fadd('N', 0, pos[0][0], pos[0][1], 'neu'); for (let k = 1; k < 6; k++) PGS.fadd('N', k, pos[k][0], pos[k][1]); return c; }, [G, PV]);
      ok(set != null, 'Eigener Chart: Zählung nicht gesetzt');
      const nOwn0 = (await L()).length;
      await page.evaluate(() => document.querySelector('#fchk').click()); await page.waitForTimeout(200);
      e = await last(); ok(e && e.m === 'own' && e.p === 'imp' && e.r === 'f' && e.x.includes('IMP-1') && !e.k, 'Eigener Chart: ' + JSON.stringify(e && [e.m, e.p, e.r, e.x]));
      ok(await page.evaluate(e => lsG(e) === LS_CFG.gewichtEigen, e), 'Eigener Chart: Gewicht nicht 0,3');
      await page.evaluate(() => { const b = [...document.querySelectorAll('#view button')].find(x => /Zählung ändern/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(150);
      await page.evaluate(() => { const b = document.querySelector('#fchk'); if (b) b.click(); }); await page.waitForTimeout(150);
      ok((await L()).length === nOwn0 + 1, 'Eigener Chart: erneutes Prüfen legt einen zweiten Eintrag an');
      // Übungsrunde im Tutorial zählt nicht
      ok(await page.evaluate(() => { const f = FB; FB = { ...FB, tut: true }; const n = lsLoad().l.length; lsRec({ p: 'imp', r: 'e' }); FB = f; return lsLoad().l.length === n; }), 'Übungsrunde wurde erfasst');
      ok((await L()).every(x => x.p && PAT_OK(x.p)), 'Eintrag ohne Muster');

      // ---- 3) Anzeige mit echten Tipps (Testdaten mit Regeln, Welle, Verwechslung, Fehler-Charts)
      await page.evaluate(() => { home(); const now = Date.now(), l = lsLoad().l.filter(x => x.p !== 'fe' && x.r === 'e'); let id = 0; // echte Runden mit fe (z. B. Tagesaufgabe des Tages) und echte Fehlversuche (zufällig, machten z. B. Impuls zur größten Baustelle) stören die feste Reihenfolge (07.12.2026)
        for (let i = 0; i < 12; i++) { count(PAT.fe); const R = TUTCTX.data.R; l.push({ i: 'fe-test' + (id++), t: now - i * 36e5, m: i % 3 ? 'count' : 'find', p: 'fe', r: i % 4 ? 'f' : 'e', x: i % 4 ? [i % 2 ? 'FE-2' : 'FE-3'] : [], w: i % 4 ? 'B' : undefined, c: i % 4 ? lsMini(R.pr, R.piv, PAT.fe.labels) : undefined, k: FB && { m: FB.m, a: FB.a, s: FB.s } }); }
        l.push({ i: 'fe-g', t: now - 5e5, m: 'recog', p: 'fe', r: 'f', x: [], g: 'fru' }, { i: 'fe-g2', t: now - 6e5, m: 'blitz', p: 'fe', r: 'f', x: [], g: 'fru' });
        for (let i = 0; i < 8; i++) l.push({ i: 'zz-test' + i, t: now - i * 1e5, m: 'count', p: 'zig', r: 'e', x: [] });
        const s = lsLoad(); s.l = l; lsSave(s); home(); });
      // Seit 07.12.2026: „Mein Lernstand“ ist Teil von „Meine Ränge“ (Rang-Blatt → „Meine Ränge & Lernstand“); die Muster stehen im Blatt je Kategorie
      await tap('#rkb'); await tap('.rks .rkall'); await page.waitForSelector('#view .mr .mrls');
      const ui = await page.evaluate(() => { const rows = [], chips = [];
        MRPAT.forEach(c => { mrOpen('c:' + c); document.querySelectorAll('.mrs [data-lsp]').forEach(b => rows.push(b.dataset.lsp)); document.querySelectorAll('.mrs .lsrow .lsch').forEach(x => chips.push(x.textContent.trim() + (x.querySelector('svg') ? '+' : ''))); mrClose(); });
        return { rows, chips, tiles: [...document.querySelectorAll('.lstile')].map(t => t.textContent), weak: document.querySelector('#lsweak').textContent, menu: !document.querySelector('#menu').hidden, wide: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      ok(ui.rows.length === 12 && ['imp', 'dl', 'db', 'de', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dz', 'tz'].every(k => ui.rows.includes(k)), 'Muster-Baum: ' + ui.rows);
      ok(ui.chips.every(c => /^(neu|lernend|sicher|gemeistert)\+$/.test(c)), 'Stufe ohne Name oder Symbol: ' + ui.chips);
      ok(/Größte Baustelle/.test(ui.tiles.join()) && /Fehler finden|Expanded Flat/.test(ui.weak), 'Zusammenfassung/Knopf: ' + ui.tiles + ' | ' + ui.weak);
      ok(ui.wide, 'Seite breiter als das Fenster'); ok(ui.menu, 'Hauptmenü-Knopf fehlt');
      await shot('lernstand');
      await tap('#view [data-mn="c:Flats"]'); await tap('.mrs [data-lsp="fe"]'); await page.waitForSelector('#view .lsd');
      const dt = await page.evaluate(() => ({ h: document.querySelector('.lsd h1').textContent, rules: [...document.querySelectorAll('.lsrl li')].map(x => x.textContent), why: document.querySelectorAll('.lsrl button.why').length,
        wave: (document.querySelector('.lsbig') || {}).textContent, conf: document.querySelector('.lsd').textContent.includes('Du hältst es oft für: Running Flat'), minis: document.querySelectorAll('.lsfc svg').length, hist: !!document.querySelector('.lshist polyline'),
        back: document.querySelector('#back').hidden, ids: /\b(FE-2|FE-3)\b/.test([...document.querySelectorAll('.lsrl li span')].map(x => x.textContent).join()) }));
      ok(dt.h === 'Expanded Flat' && dt.rules.length >= 2 && dt.rules.length <= 3 && dt.why === dt.rules.length && /^Welle B überschreitet/.test(dt.rules[0]), 'Detail Regeln: ' + JSON.stringify(dt.rules));
      ok(!dt.ids, 'Regel-IDs in der Oberfläche');
      ok(dt.wave === 'Welle B' && dt.conf && dt.minis === 5 && dt.hist, 'Detail Welle/Verwechslung/Mini-Charts/Verlauf: ' + JSON.stringify(dt));
      await shot('detail');
      await tap('.lsfc'); await page.waitForSelector('.lszo .lsmini');
      ok(await page.evaluate(() => !!document.querySelector('.lszo #lszr') && !!document.querySelector('.lszo .lsmw')), 'Vollbild ohne Nachspielen bzw. ohne rote Welle: ' + await page.evaluate(() => { const e = lsDetail('fe', lsLoad().l).fails[0]; return JSON.stringify({ ...e, c: e.c && { v: e.c.v, b: e.c.b, n: e.c.y.length } }); }));
      await tap('.lszo .fbx'); ok(await page.locator('.lszo').count() === 0, 'Vollbild schließt nicht');
      await tap('.lsrl button.why'); await page.waitForSelector('#view .learn'); await page.waitForTimeout(400);
      const bk = page.locator('#view .learn button', { hasText: 'Zurück zum Lernstand' }); ok(await bk.count() > 0, 'Kein „Zurück zum Lernstand“ im Regelwerk');
      if (await bk.count()) { await tap(bk.first()); await page.waitForSelector('#view .lsd'); ok(await page.evaluate(() => document.querySelector('.lsd h1').textContent === 'Expanded Flat'), 'Zurück führt nicht zum Detail'); }

      // ---- 4) Gezielt üben: 5 Runden Expanded Flat, „Fehler finden“ mit der häufigsten Regel
      const top = await page.evaluate(() => lsTopRule('fe')), before = await page.evaluate(() => lsPat('fe', lsLoad().l).pct);
      await tap('#lsgo'); const series = [];
      for (let i = 0; i < 5; i++) { await page.waitForFunction(() => FB && /^(count|find)/.test(FB.m) && document.querySelector('#view .tutbtn'), null, { timeout: 8000 });
        const r = await page.evaluate(() => { const bar = document.querySelector('#lsub'); const o = { m: FB.m, k: FB.a.k, id: window.FFS && FB.m.startsWith('find') ? FFS.id : null, bar: !bar.hidden && bar.textContent };
          if (FB.m === 'count') { FBREG.set(TUTCTX.data.R.piv.slice()); document.querySelector('#chk').click(); }
          else { document.querySelector('[data-w="' + FFS.inv[0] + '"]').click(); document.querySelector('[data-r="' + FFS.id + '"]').click(); document.querySelector('#go').click(); }
          o.u = JSON.stringify({ ...LSU, before: 0 }); o.e = JSON.stringify(lsLoad().l.slice(-1).map(e => ({ ...e, c: !!e.c }))); return o; });
        if (process.env.DBG) console.log(JSON.stringify(r));
        series.push(r); if (!await page.locator('#nxt').count()) { fail('Kein „Nächster Chart“ in Runde ' + (i + 1) + ': ' + JSON.stringify(r) + ' ' + await page.evaluate(() => (document.querySelector('#fb') || document.querySelector('#view')).textContent.slice(0, 300))); break; }
        await page.waitForFunction(() => { const n = document.querySelector('#nxt'); return n && n.style.pointerEvents !== 'none'; }, null, { timeout: 4000 }); await tap('#nxt'); } // „Nächster Chart“ ist kurz gegen Doppeltipps gesperrt (lockTap)
      ok(series.every(r => r.k === 'fe'), 'Gezielt üben: anderes Muster ' + JSON.stringify(series.map(r => r.k)));
      ok(series.filter(r => r.m === 'count').length === 3 && series.filter(r => r.m === 'find').every(r => r.id === top), 'Gezielt üben: Runden/Regel ' + JSON.stringify(series) + ' Regel ' + top);
      ok(series.every((r, i) => r.bar && r.bar.includes('Runde ' + (i + 1) + ' von 5')), 'Leiste „Gezielt üben“: ' + series.map(r => r.bar));
      await page.waitForSelector('#view .lsue');
      const end = await page.evaluate(() => ({ t: document.querySelector('.lsue').textContent, bar: document.querySelector('#lsub').hidden }));
      ok(/Serie geschafft/.test(end.t) && /5 von 5/.test(end.t) && /Vorher/.test(end.t) && /Nachher/.test(end.t) && end.bar, 'Vorher/Nachher: ' + end.t.slice(0, 200));
      ok(await page.evaluate(b => lsPat('fe', lsLoad().l).pct > b, before), 'Nachher nicht besser als vorher');
      await shot('serie');
      // Verlassen beendet die Serie
      await tap('#lsua'); await page.waitForSelector('#lsub:not([hidden])'); await page.evaluate(() => home()); await page.waitForTimeout(1600);
      ok(await page.evaluate(() => LSU === null && document.querySelector('#lsub').hidden), 'Serie läuft nach Verlassen weiter');

      // ---- 5) Konto: Gast-Einträge ins Konto, zweites Gerät, Dritte, Abmelden
      const nLoc = (await L()).length;
      const anna = await page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await page.evaluate(() => cmLoadMe()); await page.waitForTimeout(2800);
      const srv = async id => (await D.db.query('select count(*)::int c from public.learn_results where user_id = $1', [id])).rows[0].c;
      ok(await srv(anna) === nLoc, 'Gast-Einträge nicht ins Konto übernommen: ' + (await srv(anna)) + ' von ' + nLoc);
      const B = await mk(); await B.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await B.page.evaluate(() => cmLoadMe()); await B.page.waitForTimeout(400);
      await B.page.evaluate(() => lernstand()); await B.page.waitForTimeout(1500);
      ok(await B.page.evaluate(() => lsLoad().l.length) === nLoc, 'Zweites Gerät holt die Einträge nicht');
      // angemeldet: Lernstand bleibt stehen, nicht ständig neu gezeichnet (06.12.2026, Video: Runterscrollen ging nicht)
      const sc = await B.page.evaluate(async () => { lernstand(); let n = 0; const mo = new MutationObserver(() => n++); mo.observe(document.querySelector('#view'), { childList: true });
        await new Promise(r => setTimeout(r, 1500)); n = 0; window.scrollTo(0, 400); const y0 = scrollY; await new Promise(r => setTimeout(r, 2500)); mo.disconnect();
        return { y0, y: scrollY, n, h: document.documentElement.scrollHeight - innerHeight }; });
      ok(sc.n === 0 && sc.y === sc.y0 && sc.y0 > 0, 'Angemeldet: Lernstand zeichnet sich ständig neu bzw. springt nach oben: ' + JSON.stringify(sc));
      const C = await mk(); const ben = await C.page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await C.page.evaluate(() => cmLoadMe()); await C.page.waitForTimeout(400);
      await C.page.evaluate(() => lernstand()); await C.page.waitForTimeout(1500);
      ok(await C.page.evaluate(() => lsLoad().l.length) === 0 && await srv(ben) === 0, 'Dritter sieht fremde Einträge');
      await page.evaluate(() => cmLogout()); await page.waitForTimeout(400);
      ok(await page.evaluate(() => localStorage.getItem('waveChecker.lernstand')) === null, 'Nach dem Abmelden bleiben Einträge im Browser');
      ok(await page.evaluate(() => lsStats().n) === 0, 'Nach dem Abmelden sichtbar');
      for (const X of [B, C]) { ok(!X.errs.length, 'Konsole (weiteres Gerät): ' + X.errs.join(' | ')); await X.ctx.close(); }

      // ---- 6) Datenschutz
      await page.evaluate(() => recht('datenschutz'));
      ok(await page.evaluate(() => document.querySelector('.recht').textContent.includes('Lernstand: Damit ich dir zeigen kann, welche Muster du schon beherrschst')), 'Datenschutz ohne Lernstand');

      // ---- 7) Teil 2: Heute fällig, Deine Woche, Wochenrückblick
      const r7 = await page.evaluate(() => { const D0 = new Date(2026, 11, 5, 12).getTime(), d = 864e5, E = (p, r, day, m) => ({ i: p + day + r + (m || ''), t: D0 + day * d, m: m || 'count', p, r, x: [] });
        const due = (l, day) => { const x = lsDue('imp', l, D0 + day * d); return x && { k: x.k, iv: x.iv, in: x.in, now: x.now }; };
        const o = {};
        o.first = due([E('imp', 'e', 0)], 0);                                   // morgen fällig
        o.yday = due([E('imp', 'e', -1)], 0);                                   // heute fällig
        const chain = [0, 1, 4, 11, 25, 55].map(x => E('imp', 'e', x));
        o.chain = [1, 4, 11, 25, 55].map((x, i) => due(chain.slice(0, i + 2), x));
        o.early = due([E('imp', 'e', 0), E('imp', 'e', 0.1), E('imp', 'e', 0.3)], 0);   // mehrmals am selben Tag: keine Stufe weiter
        o.reset = due(chain.slice(0, 4).concat([E('imp', 'f', 13)]), 13);       // Fehler: zurück auf 1 Tag
        o.tips = due([E('imp', 'e', 0), E('imp', 't', 1)], 1);                  // mit Tipps am Fälligkeitstag: Stufe bleibt, ab heute
        o.own = lsDue('imp', [E('imp', 'f', 0, 'own')], D0);                    // eigene Charts zählen nicht
        o.order = lsDueList([E('imp', 'e', -1), E('zig', 'f', -5), E('fr', 'e', 0), E('fe', 'e', -2)], D0).map(x => x.p);
        // Deine Woche: Samstag 5.12.2026, Woche ab Montag 30.11.
        const W = []; for (let i = 0; i < 6; i++) W.push(E('zig', i < 4 ? 'e' : 'f', -0.2 - i * 0.5)); W.push(E('imp', 'e', -1), E('imp', 'e', -9), E('imp', 'f', -6), E('tz', 'e', -1, 'own'));
        for (let i = 0; i < 8; i++) W.push(E('fr', 'f', -20 - i * 0.1)); for (let i = 0; i < 12; i++) W.push({ ...E('fr', 'e', -2 - i * 0.05), i: 'frw' + i }); // fr: vorher lernend, jetzt sicher
        o.wk = lsWeek(W, D0); return o; });
      ok(r7.first && r7.first.in === 1 && !r7.first.now && r7.first.iv === 1, 'Erstes Ergebnis: morgen fällig ' + JSON.stringify(r7.first));
      ok(r7.yday && r7.yday.now && r7.yday.in === 0, 'Gestern geübt: heute fällig ' + JSON.stringify(r7.yday));
      ok(JSON.stringify(r7.chain.map(x => x.iv)) === '[3,7,14,30,30]' && r7.chain.every(x => !x.now), 'Abstände 1, 3, 7, 14, 30: ' + JSON.stringify(r7.chain));
      ok(r7.early.k === 0 && r7.early.in === 1, 'Zu früh wiederholt zählt nicht: ' + JSON.stringify(r7.early));
      ok(r7.reset.k === 0 && r7.reset.in === 1, 'Fehler setzt auf 1 Tag zurück: ' + JSON.stringify(r7.reset));
      ok(r7.tips.k === 0 && r7.tips.in === 1, 'Mit Tipps: Stufe bleibt: ' + JSON.stringify(r7.tips));
      ok(r7.own === null, 'Eigene Charts zählen nicht für Fälligkeiten');
      ok(JSON.stringify(r7.order) === '["zig","fe","imp"]', 'Fällige Reihenfolge (am längsten überfällig zuerst, nicht fällig fehlt): ' + JSON.stringify(r7.order));
      // diese Woche: Zigzag 6 (4 richtig), Impuls 1, Regular Flat 12 richtig; Vorwoche: Impuls 2; eigener Chart zählt nicht
      ok(r7.wk.n === 19 && r7.wk.prev === 2 && r7.wk.e === 17 && r7.wk.pct === 89 && r7.wk.top.p === 'fr' && r7.wk.top.n === 12 && r7.wk.days === 4, 'Deine Woche: ' + JSON.stringify(r7.wk));
      ok(r7.wk.up.map(x => x.p).sort().join() === 'fr,zig' && !r7.wk.down.length, 'Deine Woche: Aufstieg ' + JSON.stringify(r7.wk.up));
      // echte Daten: Impuls gestern falsch, Zigzag vor 4 Tagen richtig (Stufe 1 Tag → fällig), Regular Flat heute (nicht fällig)
      await page.evaluate(() => { const n = Date.now(), d = 864e5, x = (i, p, r, ago) => ({ i, t: n - ago, m: 'count', p, r, x: [] });
        localStorage.setItem('waveChecker.lernstand', JSON.stringify({ v: 1, a: null, q: [], l: [x('dimp1', 'imp', 'f', d), x('dzig1', 'zig', 'e', 4 * d), x('dfr1', 'fr', 'e', 60e3)] })); home(); });
      const want = await page.evaluate(() => lsDueList().map(x => x.p));
      ok(JSON.stringify(want) === '["zig","imp"]', 'Fällig: ' + JSON.stringify(want));
      if (name === 'Handy') {
        const hs = await page.evaluate(() => { const a = [...document.querySelectorAll('#view .hstart > *')].map(e => e.className.split(' ')[0]); return { a, t: (document.querySelector('#view .lsdue') || {}).textContent }; });
        ok(hs.a.indexOf('lsdue') === hs.a.indexOf('daily') + 1 && /Heute fällig/.test(hs.t) && /2 Muster/.test(hs.t) && /Zigzag · Impuls/.test(hs.t), 'Startseite Handy: Karte unter der Tagesaufgabe ' + JSON.stringify(hs));
        await shot('faellig-start'); await tap('#view .lsdue .lsdb');
      } else {
        ok(!await page.locator('#view .lsdue').count(), 'PC/iPad: Startseite ohne Karte (sie steht im Rang-Blatt)');
        await tap('#rkb'); await page.waitForSelector('.rks .lsdue'); await shot('faellig-blatt');
        ok(/2 Muster/.test(await page.locator('.rks .lsdue').textContent()), 'Rang-Blatt: Heute fällig'); await tap('.rks .lsdue .lsdb');
      }
      const mix = [];
      for (let i = 0; i < 2; i++) { await page.waitForFunction(() => FB && /^(count|find)/.test(FB.m) && document.querySelector('#view .tutbtn'), null, { timeout: 8000 });
        mix.push(await page.evaluate(() => { const o = { m: FB.m, k: FB.a.k, mix: LSU && LSU.mix, bar: document.querySelector('#lsub').textContent, sheet: !!document.querySelector('.rks') };
          if (FB.m === 'count') { FBREG.set(TUTCTX.data.R.piv.slice()); document.querySelector('#chk').click(); }
          else { document.querySelector('[data-w="' + FFS.inv[0] + '"]').click(); document.querySelector('[data-r="' + FFS.id + '"]').click(); document.querySelector('#go').click(); } return o; }));
        // frei: nicht gesperrt (lockTap) und nicht von einer Meldung (Toast) verdeckt
        await page.waitForFunction(() => { const n = document.querySelector('#nxt'); if (!n || n.style.pointerEvents === 'none') return false; n.scrollIntoView({ block: 'center' }); const b = n.getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e && n.contains(e); }, null, { timeout: 8000 }); await tap('#nxt'); }
      ok(mix.map(r => r.k).join() === 'zig,imp' && mix[0].m === 'count' && mix[1].m === 'find' && mix.every(r => r.mix && !r.sheet), 'Gemischte Serie: ' + JSON.stringify(mix));
      ok(mix.every((r, i) => r.bar.includes('Heute fällig') && r.bar.includes('Runde ' + (i + 1) + ' von 2')), 'Leiste „Heute fällig“: ' + mix.map(r => r.bar));
      await page.waitForSelector('#view .lsuem'); await shot('faellig-ende');
      const em = await page.evaluate(() => ({ t: document.querySelector('.lsuem').textContent, left: lsDueList().length }));
      ok(/Wiederholung geschafft/.test(em.t) && /2 von 2/.test(em.t) && /nächste Wiederholung in 3 Tagen/.test(em.t) && /nichts mehr fällig/.test(em.t) && em.left === 0, 'Ende der gemischten Serie: ' + em.t.slice(0, 300));
      await page.evaluate(() => home()); await page.waitForTimeout(200);
      ok(!await page.locator('#view .lsdue').count(), 'Nichts fällig: Karte bleibt weg');
      // Deine Woche im Lernstand (Werte wie lsWeek)
      await page.evaluate(() => lernstand()); await page.waitForSelector('#view .lswk');
      const wk = await page.evaluate(() => ({ t: document.querySelector('.lswk').textContent, w: lsWeek() }));
      ok(/Deine Woche/.test(wk.t) && wk.t.includes(wk.w.n + 'Runden') && wk.t.includes('Vorwoche: ' + wk.w.prev) && (wk.w.pct == null || wk.t.includes(wk.w.pct + ' %')), 'Karte „Deine Woche“: ' + wk.t);
      ok(!await page.locator('#view .mrls .lsdue').count(), 'Lernstand ohne fällige Muster: keine Karte');
      // Schalter „Wochenrückblick“ (Konto mit Push-Abo; Browser-Abo nachgestellt)
      const P = await mk(); await P.ctx.grantPermissions(['notifications'], { origin: 'http://localhost:' + PORT });
      const ep = 'https://push.test/ls-' + name, cleo = await P.page.evaluate(() => CM_FAKE_SB.__login('cleo@x.de')); await P.page.evaluate(() => cmLoadMe()); await P.page.waitForTimeout(400);
      await D.rpc(cleo, 'push_sub_save', { p_endpoint: ep, p_p256dh: 'B'.repeat(87), p_auth: 'A'.repeat(22), p_device: 'PC' });
      await P.page.evaluate(ep => { localStorage.setItem('waveChecker.pushEp', ep); window.pushSub = async () => ({ endpoint: ep }); window.pushOk = () => true; }, ep);
      await P.page.evaluate(() => rankSheet()); await P.page.waitForSelector('.rks [data-pp="wk"]', { timeout: 6000 });
      ok(await P.page.locator('.rks [data-pp="wk"]').getAttribute('aria-checked') === 'false' && /Wochenrückblick/.test(await P.page.locator('.rks [data-pp="wk"]').textContent()), 'Schalter „Wochenrückblick“ anfangs aus');
      await tap('.rks [data-pp="wk"]', P.page); await P.page.waitForTimeout(400);
      ok((await D.db.query('select wk from public.push_prefs where user_id = $1', [cleo])).rows[0].wk === true && await P.page.locator('.rks [data-pp="wk"]').getAttribute('aria-checked') === 'true', 'Schalter „Wochenrückblick“ speichert');
      await P.page.evaluate(() => rkClose()); await P.page.evaluate(() => pushGo('/?lernstand=1')); await P.page.waitForTimeout(200);
      ok(await P.page.locator('#view .mr .mrls').count() === 1, 'Antippen der Mitteilung öffnet den Lernstand (in „Meine Ränge“)');
      await P.page.goto('http://localhost:' + PORT + '/?lernstand=1'); await P.page.waitForSelector('#view .mr .mrls', { timeout: 6000 });
      ok(!/lernstand/.test(await P.page.evaluate(() => location.search)), 'Adresse ?lernstand=1 aufgeräumt');
      ok(!P.errs.length, 'Konsole (Mitteilungen): ' + P.errs.join(' | ')); await P.ctx.close();
    } catch (x) { fail('Abbruch: ' + (x && x.stack || x)); }
    ok(!A.errs.length, 'Konsole: ' + A.errs.join(' | '));
    await A.ctx.close(); console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(bad ? 1 : 0);
})();
function PAT_OK(p) { return /^(imp|zig|fr|fe|fru|trk|tre|dl|db|de|dz|tz)$/.test(p); }
