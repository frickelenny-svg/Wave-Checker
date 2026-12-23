// Test „Ganze Sätze auf Englisch“ (23.12.2026, Lenny: in „Check your own chart“ stand „setzt die Zählung ③–④ fort (sehr große Welle)“).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=chrome node tests/sprache-saetze.js   (npm i playwright; rund 30 s; NUR=Handy)
// Spielt „Eigenen Chart prüfen“ und „Wie geht es weiter?“ Schwer auf Englisch durch (Handy 390, PC gleichzeitig) und schlägt bei jedem deutschen Wort an.
//  1. Der gemeldete Fall mit echten Tipps: 1-2-3-4-5, nur 3 und 4 setzen (Leiste „continues the count …“, Grund unter „Check“).
//  2. Leiste, Gründe, Auswahl-Karte, Hinweise, Löschen: alle fünf Zählweisen, alle sechs Wellengrößen, Teil-Zählungen, Einzahl und Mehrzahl.
//  3. Ergebnis, Fehlermeldungen, Tipps 1–3, Kurzfassung und Bild-Texte über viele Zählungen mit festem Zufall; jede Art von Befund muss vorkommen.
//  4. Gespeicherte Prüfergebnisse bleiben deutsch und werden beim englischen Leser vollständig übersetzt.
//  5. Alle Regeltexte und Linientexte in beiden Chartrichtungen; jeder Schlüssel von satz(…) steht in lang/en.json.
// Deutsch = Umlaute, „ oder ein Wort, das in lang/de.json vorkommt, aber in keinem englischen Text. Nutzertexte (SPR_USER, translate="no") zählen nicht.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const C = require('./community/charts');
const ROOT = path.resolve(__dirname, '..'), PORT = 8874, lies = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const DE = lies('lang/de.json'), EN = lies('lang/en.json');
const words = s => (String(s).replace(/<[^>]*>/g, ' ').toLowerCase().match(/[a-zäöüß]{2,}/g) || []);
const enW = new Set(); Object.entries(EN).forEach(([k, v]) => { if (k[0] !== '_') words(v).forEach(w => enW.add(w)); });
const deW = new Set(); Object.keys(DE).forEach(k => { if (k[0] !== '_') words(k).forEach(w => { if (!enW.has(w)) deW.add(w); }); });
const german = s => { const w = words(s).filter(x => deW.has(x) || /[äöüß]/.test(x)); return /„/.test(s) ? w.concat('„') : w; };
let bad = 0, checks = 0; const seen = new Set();
const ok = (c, m) => { checks++; if (!c && !seen.has(m)) { seen.add(m); bad++; if (bad <= 40) console.log('  FEHLER ' + m); } };
const noDe = (list, wo) => list.forEach(s => { const w = german(s); ok(!w.length, wo + ': deutsch (' + w.join(', ') + ') in „' + s.slice(0, 260) + '“'); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);

// Prüfung ohne Browser: jeder Schlüssel, der als erstes Argument von satz(…) steht
function schluessel() {
  let n = 0; for (const f of ['js/modi/prognose.js', 'js/modi/eigener-chart-erkennung.js']) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (let i = s.indexOf('satz('); i >= 0; i = s.indexOf('satz(', i + 5)) { let p = i + 5, d = 0, q = p; const keys = [];
      for (; p < s.length; p++) { const c = s[p]; if (c === "'") { let e = p + 1; while (s[e] !== "'") e += s[e] === '\\' ? 2 : 1; if (!/[=!]==\s*$/.test(s.slice(q, p))) keys.push(s.slice(p + 1, e)); p = e; continue; }
        if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (c === ',' && !d) break; }
      keys.forEach(k => { n++; if (EN[k]) noDe([EN[k]], 'lang/en.json'); ok(k in EN, 'satz-Schlüssel fehlt in lang/en.json: „' + k + '“'); ok(!/\{\d+\}\{\d+\}/.test(k), 'Satz aus Teilen: „' + k + '“'); }); } }
  return n; }

// Im Browser: Texte einsammeln (auch zugeklappte), je Block der ganze Satz; Hilfen zum Zählen
const HELP = () => { window.TX = () => { const out = new Set(), add = s => { s = s.replace(/\s+/g, ' ').trim(); if (s) out.add(s); };
    const skip = e => e.closest('[translate=no]:not([lang=en]),script,style') || e.closest(SPR_USER);
    document.querySelectorAll('#view, #toast, .glw').forEach(r => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), M = new Map(); let n;
      while (n = w.nextNode()) { if (skip(n.parentElement)) continue; const b = n.parentElement.closest('p,li,button,summary,text,label,h1,h2,h3,div') || r; M.set(b, (M.get(b) || '') + n.data + (/^(BUTTON|SPAN)$/.test(n.parentElement.tagName) ? ' ' : '')); }
      M.forEach(add); r.querySelectorAll('[title],[aria-label],[placeholder],[aria-valuetext]').forEach(e => { if (!skip(e)) ['title', 'aria-label', 'placeholder', 'aria-valuetext'].forEach(a => { const v = e.getAttribute(a); if (v) add(v); }); }); });
    return [...out]; };
  window.RND = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.LEN = z => PAT[PGZL[z]].labels.length - 1; window.ZN = Object.keys(PGZL); window.FRSHOW = () => document.querySelector('[data-md="sel"]').click(); // zeichnet neu, Auswahl bleibt
  window.FT = new Set(); const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { FT.add(String(s)); return ft.call(this, s, ...a); }; }; // Texte im geteilten Bild

async function lauf(browser, [d, opt]) {
  const ctx = await browser.newContext({ ...opt, permissions: ['clipboard-read', 'clipboard-write'] }), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch; page.setDefaultTimeout(15000);
  page.on('pageerror', e => errs.push(e.message)); await page.route(u => u.hostname !== 'localhost', r => r.abort());
  await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
  await page.goto('http://localhost:' + PORT + '/?lang=en'); await page.waitForSelector('#rkb'); await page.evaluate(HELP);
  const T = async wo => { const l = await page.evaluate(() => TX()); noDe(l, d + ' ' + wo); return l; };
  const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(450); };
  const tapS = async s => { const l = page.locator(s).first(); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await l.boundingBox(); await tap(b.x + b.width / 2, b.y + b.height / 2); };

  // 1) Gemeldeter Fall, echte Tipps
  await page.evaluate(() => ownChart()); await T('Hochladen'); const G = await C.upload(page); await T('Zählen leer');
  const pos = await page.evaluate(async G => { const I = PGS.img; return G.x.map((x, j) => { const x0 = Math.round(x * I.crop.f); let b = null; for (let i = x0 - 4; i <= x0 + 4; i++) { const v = I.path[G.hl[j] === 'h' ? 'hi' : 'lo'][i]; if (v >= 0 && (!b || (G.hl[j] === 'h' ? v < b[1] : v > b[1]))) b = [i, v]; } return [b[0], I.h - b[1] - .5]; }); }, G);
  await tapS('[data-fz="N"]'); await tapS('[data-fi="3"]'); await T('Teil-Zählung gewählt');
  for (const k of [3, 4]) { await page.evaluate(() => document.querySelector('#svg').scrollIntoView({ block: 'center' })); const p = await page.evaluate(([t, v]) => { const r = document.querySelector('#svg').getBoundingClientRect(); return [r.left + PGS.X(t), r.top + PGS.Y(v)]; }, pos[k]); await tap(p[0], p[1]); }
  const st = await page.evaluate(() => ({ bar: document.querySelector('.pgst').textContent, why: (document.querySelector('#pgwhy') || {}).textContent, n: PGS.FR().pts.map(q => q.i).join() }));
  ok(st.n === '3,4', d + ': 3 und 4 nicht gesetzt: ' + st.n); ok(st.bar === 'continues the count 3–4 (very large wave)', d + ': Leiste „' + st.bar + '“');
  ok(st.why === 'Place at least one more label in your largest count (start and two labels are enough to check).', d + ': Grund „' + st.why + '“'); await T('3 und 4 gesetzt');
  await page.evaluate(() => { window.IMG0 = PGS.img; });

  // 2) Leiste, Gründe, Karte, Hinweise, Löschen
  const zust = await page.evaluate(async () => { const out = [], hit = {}, put = (n, extra) => { out.push([n, TX().concat(extra || [])]); }, neu = o => { progn({ img: { ...IMG0, ...o } }, 'schwer'); return PGS.FR(); };
    const W = IMG0.w, H = IMG0.h, y = k => H * (k % 2 ? .75 : .25) + k * 3, klick = s => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; };
    for (const z of ZN) { const n = LEN(z);
      for (let von = 0; von < n; von++) for (let bis = von; bis <= Math.min(n, von + 3); bis++) { const F = neu(); for (let k = von; k <= bis; k++) PGS.fadd(z, k, 20 + k * (W - 60) / n, y(k), k === von ? 'neu' : undefined);
        if (bis < n) { F.ac = 1; F.z = z; } klick('[data-md="draw"]'); put(z + ' ' + von + '–' + bis); if (bis === von + 1) { klick('[data-md="sel"]'); put(z + ' Auswählen ' + von + '–' + bis); } }
      // sechs Größen ineinander, jede Welle ausgewählt; Zählweise „unterteilt Welle“, nächste Welle, Löschen
      const F = neu(); let a = 5, b = W - 10; for (let l = 1; l <= 6; l++) { const m = Math.min(n, 3), L = b - a; for (let k = 0; k <= m; k++) PGS.fadd(z, k, k ? a + L * (.6 + .4 * (k - 1) / Math.max(1, m - 1)) : a, y(k), k ? undefined : 'neu'); const C = F.ac; if (l < 6) { F.ac = null; F.i = 0; } b = a + L * .6; }
      const lev = new Set(Object.values(F.cm).map(c => c.lev)); hit.lev = Math.max(hit.lev || 0, lev.size); klick('[data-md="draw"]'); put(z + ' sechs Größen');
      const L0 = Object.values(F.cm).length; for (let c = 1; c <= L0; c++) for (const i of [0, 1, 3]) { const q = F.pts.find(q => q.c === c && q.i === i); if (!q) continue; F.ac = null; F.md = 'sel'; F.sel = q.id; F.pw = i ? { c, k: i } : { c, k: 1 }; FRSHOW(); put(z + ' Karte Größe ' + c + ' Punkt ' + i); if (klick('#fopen')) put(z + ' nächste Welle'); }
      // Löschen: mit und ohne Unterteilungen, ein und mehrere Punkte
      for (const [viele, unter] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const F = neu(); for (let k = 0; k <= (viele ? 2 : 1); k++) PGS.fadd(z, k, 20 + k * 200, y(k), k ? undefined : 'neu');
        if (unter) { F.ac = null; F.i = 0; PGS.fadd(z, 0, 20, y(0), 'neu'); PGS.fadd(z, 1, 90, y(1)); } if (!viele) F.pts = F.pts.filter(q => q.c !== 1 || q.i === (unter ? 1 : 0)); F.ac = null; F.md = 'sel'; F.sel = F.pts.find(q => q.c === 1).id; FRSHOW(); klick('#ftrash'); put(z + ' Löschen ' + viele + unter); } }
    // Überschneidung, Nachzeichnen, Vorlage und Gegenzählung (Name und Titel sind Nutzertext)
    { const F = neu(); PGS.fadd('N', 0, 20, 50, 'neu'); PGS.fadd('N', 1, 200, 200); PGS.fadd('N', 2, 400, 90); F.ac = null; F.i = 0; PGS.fadd('ABC', 0, 300, 50, 'neu'); PGS.fadd('ABC', 1, 500, 200); PGS.fadd('ABC', 2, 600, 80); hit.conf = !!document.querySelector('.pgconf') || (FRSHOW(), !!document.querySelector('.pgconf')); put('Überschneidung'); }
    neu(); klick('#octr'); put('Nachzeichnen'); klick('#octr');
    neu({ tmpl: { by: 'Welle_und_Zaehlung', on: false, d: null } }); put('Vorlage von'); neu({ tmpl: { by: '', on: false, d: null } }); put('Vorlage Original');
    for (const o of ['Mein Titel für die Welle', '']) { neu({ gal: { counter: 1, origin: o } }); put('Gegenzählung'); }
    neu({ q: { low: true, cov: .5, draw: .02 } }); put('unsicher'); return { out, hit, miss: [...SPR_MISS] }; });
  zust.out.forEach(([n, l]) => noDe(l, d + ' ' + n)); ok(zust.hit.lev === 6, d + ': nur ' + zust.hit.lev + ' Größen'); ok(zust.hit.conf, d + ': kein Hinweis bei Überschneidung');
  const alle = zust.out.flatMap(x => x[1]); const da = (re, wo) => ok(alle.some(s => re.test(s)), d + ': Zustand fehlt: ' + wo);
  da(/continues the count .* \(smallest wave\)/, 'setzt fort, kleinste'); da(/new subdivision|starts a new count/, 'neue Zählung'); da(/Partial count: starts at the end of wave/, 'Teil-Zählung'); da(/Place two more labels/, 'zwei Labels'); da(/Place at least one more label/, 'ein Label'); da(/crosshair\)\.$/, 'Werkzeug Zeichnen');
  ['very large', 'large', 'medium', 'small', 'very small', 'smallest'].forEach(s => da(new RegExp('Tap a count type: subdivides wave .*\\(' + s + ' wave\\)|Point .*\\(' + s + ' wave,'), 'Größe ' + s));
  da(/Count deleted \(1 point\)/, 'gelöscht 1'); da(/Count deleted \(\d+ points\)/, 'gelöscht mehrere'); da(/subdivisions one degree larger/, 'gelöscht mit Unterteilung'); da(/Show the count by @/, 'Vorlage'); da(/Alternate count for “/, 'Gegenzählung');

  // 3) Ergebnisse „Eigenen Chart prüfen“: Verlauf aus Linien mit gewünschter Teilwellen-Zahl, Zählungen mit Fehlern
  const erg = await page.evaluate(async () => { const out = [], art = new Set(), kinds = new Set(), r = RND(7), H = 600, W = 900; let png = 0;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const IM = { ...IMG0, cv, w: W, h: H, cdl: null, cix: null, kz: null, G0: 0, q: null, fade: 0, crop: { x: 0, y: 0, f: 1 }, show: false };
    const pfad = P => { const hi = Array(W).fill(-1); for (let j = 1; j < P.length; j++) for (let x = Math.round(P[j - 1][0]); x <= Math.round(P[j][0]); x++) hi[x] = Math.round(H - .5 - (P[j - 1][1] + (P[j][1] - P[j - 1][1]) * (x - P[j - 1][0]) / (P[j][0] - P[j - 1][0]))); return { hi: Int32Array.from(hi), lo: Int32Array.from(hi), man: new Uint8Array(W) }; };
    for (let n = 0; n < 260; n++) { const z = ZN[n % 5], N = LEN(z), up = n % 2 ? 1 : -1, von = n % 7 === 6 ? 1 + n % (N - 1) : 0, wild = r() < .45;
      const v = [0]; let amp = 100; for (let k = 1; k <= N; k++) { const mot = k % 2; let f; if (wild) f = 40 + r() * 160; else if (z === 'N') f = [0, 90, 50, 170, 60, 100][k]; else if (z === 'TRI') f = 170 - 28 * k; else f = mot ? 120 : 60; v.push(v[k - 1] + (mot ? 1 : -1) * up * f * (.92 + .16 * r())); }
      const lo = Math.min(...v), hi = Math.max(...v), sc = 460 / (hi - lo), p = v.map(x => 70 + (x - lo) * sc), t = v.map((_, k) => 20 + k * (W - 40) / N), P = [[t[0], p[0]]];
      for (let k = 1; k <= N; k++) { const m = [1, 3, 5, 7, 5, 3][Math.floor(r() * 6)], A = p[k - 1], D = p[k] - A, pat = { 1: [1], 3: [.6, .3, 1], 5: r() < .5 ? [.25, .1, .7, .5, 1] : [.35, .12, .6, .25, 1], 7: [.3, .1, .45, .2, .7, .45, 1] }[m]; pat.forEach((q, i) => P.push([t[k - 1] + (t[k] - t[k - 1]) * (i + 1) / m, A + D * q])); }
      const pa = pfad(P), I = { ...IM, path: pa, auto: pa, cix: null, res: null }; progn({ img: I }, 'schwer'); const F = PGS.FR();
      const bis = r() < .7 ? N : Math.max(von + 2, 2); for (let k = von; k <= Math.min(N, bis); k++) { if (n % 23 === 5 && k === 2) continue; PGS.fadd(z, k, t[k], p[k], k === von ? 'neu' : undefined); }
      if (n % 23 === 5) { const q = F.pts.filter(q => q.i >= 2); q.forEach(x => x.i = Math.min(N, x.i + 1)); }
      if (n % 3 === 0 && !von) { const k = 1 + Math.floor(r() * 3), z2 = ZN[Math.floor(r() * 5)], M = LEN(z2); if (t[k] !== undefined && F.pts.length > k) { F.ac = null; F.i = 0; const voll = r() < .6 ? M : 1 + Math.floor(r() * M), dir = r() < .25 ? -1 : 1, ende = r() < .75 ? 1 : 1.12, A = p[k - 1], D = p[k] - A, Lw = t[k] - t[k - 1]; const ab = r() < .1 ? 1 : 0;
        for (let j = ab; j <= voll; j++) PGS.fadd(z2, j, t[k - 1] + Lw * ende * j / voll, j === voll && ende === 1 && dir === 1 ? p[k] : A + dir * D * (j % 2 ? .3 + .6 * j / voll : .1 + .5 * r() * j / voll) * (j ? 1 : 0), j === ab ? 'neu' : undefined); } }
      if (n % 11 === 4) { F.ac = null; F.i = 0; PGS.fadd('ABC', 0, t[1] + 9, p[1], 'neu'); PGS.fadd('ABC', 1, t[2] + 30, p[2]); if (n % 2) PGS.fadd('ABC', 2, t[2] + 90, p[1]); const c = F.cn; F.cm[c].lev = 1; F.cm[c].par = null; }
      const b = document.querySelector('#fchk'); if (b.disabled) { out.push(TX()); continue; } b.click(); const R = PGS.res; if (!R) continue; R.sub.forEach(s => kinds.add(s.need + s.kind));
      if (PGS.img.res) { const X = PGS.img.res; X.F.forEach(x => art.add(tx(String(x.txt)))); out.push([...TX(), R.share(), ...X.F.flatMap(x => [tx(String(x.who)), tx(String(x.txt))]), ...X.sum.map(tx), ...R.sub.map(s => s.txt), ...X.rows.flatMap(x => [tx(x.n), tx(x.t)])]);
        window.ROWS = (window.ROWS || []).concat(PGS.data().res.rows); if (n % 12 === 0) { const sh = await PGS.share().catch(e => ({ e: e.message })); if (sh.blob) png++; } } }
    return { out, art: [...art], kinds: [...kinds], png, ft: [...FT], rows: [...new Set(ROWS.map(x => x.t))] }; });
  erg.out.forEach(l => noDe(l, d + ' Ergebnis')); noDe(erg.ft, d + ' Text im Bild'); ok(erg.png > 5 && erg.ft.length > 5, d + ': Bilder ' + erg.png + ', Texte ' + erg.ft.length); const A = erg.art.concat(erg.out.flat()); const hat = (re, wo) => ok(A.some(s => re.test(s)), d + ': Befund kommt nicht vor: ' + wo);
  hat(/cannot subdivide as/, 'Zählweise nicht möglich'); hat(/starts in the wrong direction/, 'falsche Richtung'); hat(/still missing|incomplete/i, 'unvollständig'); hat(/overlap/, 'Überschneidung'); hat(/is not followed by/, 'Label übersprungen');
  hat(/Partial count, checked as/, 'Teil-Zählung geprüft'); hat(/Not checkable without wave/, 'nicht prüfbar'); hat(/^. 1 rule violation/, '1 Verstoß'); hat(/\d rule violations/, 'mehrere Verstöße'); hat(/1 warning sign(?!s)/, '1 Warnsignal'); hat(/\d warning signs/, 'mehrere'); hat(/no warning signs/, 'keine'); hat(/looks more like three/, 'dreiteilig'); hat(/choppier/, 'unruhig'); hat(/ubwave \(.\) .*ubwave \(.\)/, 'Regel der Teilwellen'); hat(/Rule check: Main waves follow/, 'Kurzfassung ok'); hat(/Rule check: Main waves break/, 'Kurzfassung Verstoß');
  // 4) gespeichert wird deutsch
  erg.rows.forEach(s => ok(german(s).length > 0, d + ': gespeichertes Ergebnis nicht deutsch: „' + s + '“')); ok(erg.rows.some(s => /^Teilwelle/.test(s)), d + ': keine Teilwellen-Regel gespeichert');

  // 3b) „Wie geht es weiter?“ Schwer
  const schwer = await page.evaluate(() => { const out = [], F0 = {}, r = RND(3), k2z = k => ZN.find(z => PAT[PGZL[z]].labels.join() === PAT[k].labels.join());
    for (let n = 0; n < 70; n++) { progn(Object.keys(PAT)[n % Object.keys(PAT).length], 'schwer'); const R = PGS.R, F = PGS.FR(), key = PGS.P ? PGS.P.key : R.key; if (n < 3) out.push(TX()); const z = k2z(Object.keys(PAT)[n % Object.keys(PAT).length]);
      const m = R.mp, mix = n % 4, zz = mix === 3 ? ZN.filter(q => q !== z && LEN(q) <= m.length - 1).sort((a, b) => LEN(b) - LEN(a))[0] || z : z; // mix 3: echte Wendepunkte, falsche Zählweise = Regelverstoß
      m.forEach((t, k) => { if (k > LEN(zz)) return; if (mix === 1 && k === m.length - 1 && k > 3) return; let p = R.pr ? R.pr[t] : R.c[t]; if (mix === 2 && k) p *= 1 + (r() - .5) * .12; PGS.fadd(zz, k, t, p, k ? undefined : 'neu'); });
      out.push(TX()); for (const h of [1, 4, 24, 168]) { const b = document.querySelector('[data-tf="' + h + '"]'); if (b && n < 6) { b.click(); out.push(TX()); } }
      const b = document.querySelector('#fchk'); if (b.disabled) continue; b.click(); out.push(TX()); for (let i = 0; i < 3; i++) { const f = document.querySelector('#ftip'); if (!f) break; f.click(); out.push(TX()); } const rl = document.querySelector('#real'); if (rl && !rl.disabled) { rl.click(); out.push(TX()); } }
    return out; });
  schwer.forEach(l => noDe(l, d + ' Schwer')); const B = schwer.flat(); const hb = (re, wo) => ok(B.some(s => re.test(s)), d + ' Schwer: kommt nicht vor: ' + wo);
  hb(/Rule-compliant! \+\d+ points/, 'regelkonform'); hb(/Your count: \d+ points in one wave degree/, 'Punkte in einer Größe'); hb(/Hint 3: /, 'Tipp 3'); hb(/This count breaks a rule of the pattern/, 'Regelbefund'); hb(/is not at the (high|low) between/, 'nicht am Hoch/Tief');

  // 5) Regeltexte und Linien in beiden Richtungen
  const reg = await page.evaluate(() => { const out = []; for (const f of [false, true]) { FLIP = f; for (const Q of Object.values(PAT)) { out.push(tx(Q.title)); for (const r of Object.values(Q.rules)) ['name', 'ex', 'hint'].forEach(k => { if (r[k]) out.push(tx(mt(r[k])).replace(/<[^>]*>/g, '')); }); } Object.values(PGLINE).flat().forEach(z => out.push(tx(mt(z.t)))); } FLIP = false; return [...new Set(out)]; });
  noDe(reg, d + ' Regeltext'); const miss = await page.evaluate(() => [...SPR_MISS]); miss.forEach(s => ok(!german(s).length, d + ': ohne Übersetzung (SPR_MISS): „' + s.slice(0, 200) + '“'));
  ok(!errs.length, d + ': Skriptfehler ' + errs.slice(0, 3).join(' | ')); console.log('  ' + d + ': ' + zust.out.length + ' Zustände, ' + erg.out.length + ' Ergebnisse (' + erg.kinds.sort().join(' ') + '), ' + schwer.length + ' × Schwer, ' + reg.length + ' Regeltexte'); await ctx.close(); }

(async () => { const t0 = Date.now(), n = schluessel(), srv = await C.serve(PORT), b = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH } : {});
  await Promise.all(DEV.map(x => lauf(b, x).catch(e => ok(false, x[0] + ': Abbruch ' + e.message.slice(0, 600))))); await b.close(); srv.close();
  console.log((bad ? bad + ' Fehler bei ' : 'Alle ') + checks + ' Prüfungen' + (bad ? '' : ' bestanden') + ', ' + n + ' Schlüssel (' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0); })();
