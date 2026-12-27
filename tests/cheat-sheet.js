// Test Cheat Sheet „Alle Muster auf einen Blick“ (27.12.2026, Lenny).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/cheat-sheet.js   (nur die Punkte, ohne Browser: node tests/cheat-sheet.js punkte)
// 1) Ohne Browser: die Punkte jedes Musters in CSL erfüllen Struktur und alle harten Regeln in PAT, soweit sie sich aus den Punkten ergeben.
//    Ausnahme DRE-1 (Dreieck in Welle W): hängt am Muster der Teile, ok ist dort immer wahr.
// 2) Handy (360, 390 px), iPad (hoch, quer), PC; hell und dunkel; Deutsch und Englisch: alle 12 Muster, Spalten, keine waagerechte Scrollleiste, nichts
//    abgeschnitten, kein Label überlappt Linie, Label oder Rand, Kontrast mindestens 4,5:1 (Labels), kein deutscher Text auf Englisch.
//    Handy: Details öffnen, durch alle 12 blättern, mit „← Übersicht“ (auch Doppeltipp) und Zurück-Geste an dieselbe Stelle zurück.
// 3) „Als Bild speichern“: Handy und iPad über das Teilen-Menü (Attrappe), PC als Datei; Größe, 4 Spalten, hell auch im Dunkelmodus. Bild der Seite kleiner als 5 MB.
// AUS=<Ordner> speichert Bildschirmfotos und Poster.
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), AUS = process.env.AUS;
let bad = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + m); } };
const KEYS = ['imp', 'dl', 'db', 'de', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dz', 'tz'];

function punkte() {
  const c = vm.createContext({ t: x => x, addEventListener() {}, document: { addEventListener() {} } }), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInContext(['impuls-zigzag', 'flat', 'dreieck', 'diagonale', 'kombination', 'pruefen'].map(f => rd('js/regeln/' + f + '.js')).join('\n') + rd('js/ui/cheat-sheet.js') +
    ';globalThis.X={PAT,CSL,CSK,hardFails,norm}', c);
  const { PAT, CSL, CSK, hardFails, norm } = c.X; let n = 0;
  ok(CSK.join() === KEYS.join() && Object.keys(CSL).length === 12, 'Reihenfolge der Muster: ' + CSK.join());
  for (const k of KEYS) { const D = CSL[k], P = PAT[k], x = D.p.filter((_, i) => !(i % 2)), pr = D.p.filter((_, i) => i % 2), u = norm(P, pr), f = hardFails(P, u);
    ok(pr.length === P.labels.length && D.teile.length === P.waves.length, k + ': Zahl der Punkte bzw. Teile');
    ok(x.every((v, i) => v >= 0 && v <= 100 && (!i || v > x[i - 1])), k + ': Zeit läuft nicht vorwärts');
    ok(!f.length, k + ': verletzt ' + f.join(', ')); n += Object.values(P.rules).filter(r => r.hard).length;
    ok(P.struct ? P.struct(u) : u.every((v, i) => !i || (i % 2 ? v > u[i - 1] : v < u[i - 1])), k + ': Richtung der Wellen');
    const auf = /^(imp|dl|db|de)$/.test(k); ok(auf === (pr[pr.length - 1] > pr[0]), k + ': Trend aufwärts, Korrekturen abwärts'); }
  console.log('Punkte: 12 Muster gegen ' + n + ' harte Regeln');
}

const DEV = [['Handy 360', { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 2], ['Handy 390', { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 2],
  ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }, 2], ['iPad quer', { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }, 3], ['PC', { viewport: { width: 1366, height: 800 } }, 4]];

// Im Browser: sichtbare Zeichnungen in sel prüfen (Labels gegen Linien, andere Labels und Rand; Kontrast der Labels)
const PRUEF = sel => { const out = [], lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const kon = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const root = document.querySelector(sel); if (!root) return ['fehlt: ' + sel];
  for (const e of root.querySelectorAll('*')) { if (e.closest('svg') || !e.getClientRects().length) continue; const ov = getComputedStyle(e).overflowY;
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('abgeschnitten: ' + e.className + ' ' + e.textContent.slice(0, 30)); if (ov === 'visible' && e.clientHeight && e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).display !== 'inline') out.push('läuft über: ' + e.className + ' ' + e.textContent.slice(0, 30));
    const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) out.push('ragt heraus: ' + e.className); }
  let n = 0;
  for (const s of root.querySelectorAll('svg.csz')) { if (!s.getClientRects().length) continue; n++; const vb = s.viewBox.baseVal, nm = s.getAttribute('aria-label');
    const T = [...s.querySelectorAll('text')].map(t => { const b = t.getBBox(), f = +t.getAttribute('font-size'), y = +t.getAttribute('y'); return { t: t.textContent, x0: b.x, x1: b.x + b.width, y0: y - f * .72, y1: y }; });
    const tr = (l, b) => { for (let i = 0; i <= 200; i++) { const x = l[0] + (l[2] - l[0]) * i / 200, y = l[1] + (l[3] - l[1]) * i / 200; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true; } return false; };
    const L = [...s.querySelectorAll('line')].map(l => ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)));
    s.querySelectorAll('polyline').forEach(p => { const q = p.getAttribute('points').split(' ').map(z => z.split(',').map(Number)); q.forEach((z, i) => { if (i) L.push([...q[i - 1], ...z]); }); });
    T.forEach((a, i) => { if (a.x0 < 0 || a.x1 > vb.width || a.y0 < 0 || a.y1 > vb.height) out.push(nm + ': Label ' + a.t + ' am Rand'); if (L.some(l => tr(l, a))) out.push(nm + ': Label ' + a.t + ' auf einer Linie');
      T.forEach((b, j) => { if (j > i && a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) out.push(nm + ': Labels ' + a.t + '/' + b.t); }); });
    if (L.some(l => l.some((v, i) => v < 0 || v > (i % 2 ? vb.height : vb.width)))) out.push(nm + ': Linie über den Rand');
    const bg = getComputedStyle(s.closest('.csk,.csc,.csdb')).backgroundColor, C = (q, p) => kon(getComputedStyle(s.querySelector(q))[p], bg);
    if (C('text', 'fill') < 4.5 || C('.cszl', 'stroke') < 7 || C('circle', 'fill') < 3) out.push(nm + ': Kontrast'); }
  return { out: [...new Set(out)], n }; };

async function browser() {
  const { chromium } = require('playwright');
  const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => server.listen(0, r)); const PORT = server.address().port; if (AUS) fs.mkdirSync(AUS, { recursive: true });
  const br = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  // Geräte gleichzeitig (je eigener Kontext), Sprachen und Farben nacheinander
  await Promise.all(DEV.map(async ([name, opt, spalten]) => { for (const lang of ['de', 'en']) for (const farbe of ['light', 'dark']) {
    if (process.env.NUR && !name.includes(process.env.NUR)) continue;
    const T0 = Date.now(), W = name + ' ' + lang + ' ' + farbe + ': ', handy = name.startsWith('Handy'), touch = !!opt.hasTouch, errs = [];
    const ctx = await br.newContext({ ...opt, colorScheme: farbe, acceptDownloads: true }), page = await ctx.newPage(); await ctx.route(/tally\.so|supabase\.co/, r => r.abort());
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(h => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      if (h) { window.GETEILT = []; navigator.canShare = o => !!o.files; navigator.share = async o => { window.GETEILT.push({ n: o.files[0].name, s: o.files[0].size, t: o.files[0].type, text: o.text }); }; } }, touch);
    const tap = async (l, zweimal) => { let b = await l.boundingBox(); // Bilder darüber laden erst beim Scrollen und schieben den Text: warten, bis das Ziel ruhig steht
      for (let r = 0, i = 0; r < 3 && i < 60; i++) { await page.waitForTimeout(40); const n = await l.boundingBox(); r = n && b && n.y === b.y ? r + 1 : 0; b = n; }
      const x = b.x + b.width / 2, y = b.y + b.height / 2; for (let i = 0; i < (zweimal ? 2 : 1); i++) if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(150); };
    const foto = async s => { if (AUS) await page.screenshot({ path: path.join(AUS, [name.replace(' ', ''), lang, farbe, s].join('-') + '.png') }); };
    try {
      await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForSelector('#rkb'); await page.evaluate(() => learn()); await page.waitForSelector('.learn .csh');
      await page.evaluate(() => document.fonts.ready);
      const a = await page.evaluate(() => { const vis = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length); let h = document.querySelector('.csh').previousElementSibling; const ein = h.textContent; h = h.previousElementSibling;
        const R = vis('.csr,.cskn')[0]; return { k: vis('.csk').map(e => e.dataset.cs).join(), c: vis('.csc').map(e => e.dataset.csc).join(), g: vis('.csh h3').length, h: h.tagName + h.textContent, ein, sp: getComputedStyle(R).gridTemplateColumns.split(' ').length,
          w: document.documentElement.scrollWidth - innerWidth, b: vis('.csbild').length, csw: document.querySelector('.csh').getBoundingClientRect().width, tab: document.querySelector('.csh table'), li: vis('.csc').every(e => e.querySelectorAll('li').length >= 2 && e.querySelector('.csv')) }; });
      ok((handy ? a.k : a.c) === KEYS.join() && !(handy ? a.c : a.k), W + 'Muster ' + a.k + '|' + a.c); ok(a.g === 3 && a.b === 1 && a.li, W + 'Gruppen, Knopf, Kartentexte ' + JSON.stringify(a)); ok(a.sp === spalten, W + 'Spalten ' + a.sp);
      ok(a.h === (lang === 'de' ? 'H2Alle Muster auf einen Blick' : 'H2All patterns at a glance') && /^Elliott/.test(a.ein), W + 'Überschrift/Einleitung ' + a.h); ok(a.w <= 0, W + 'waagerechte Scrollleiste ' + a.w); if (name === 'PC') ok(a.csw > 1200, W + 'nicht breiter als der Text');
      const p = await page.evaluate(PRUEF, '.csh'); ok(!p.out.length && p.n === 12, W + p.n + ' Zeichnungen, ' + p.out.join(' | '));
      if (lang === 'en') { const d = await page.evaluate(() => [...document.querySelectorAll('.csh *')].filter(e => !e.children.length && SPR_DE.test(e.textContent)).map(e => e.textContent)); ok(!d.length, W + 'deutsch: ' + d.join(' | ')); }
      await page.evaluate(() => document.querySelector('.csh').previousElementSibling.previousElementSibling.scrollIntoView()); await foto('uebersicht');
      if (handy) {
        const y = () => page.evaluate(() => Math.round(scrollY)), offen = () => page.locator('.csd').count(), k0 = page.locator('.csk[data-cs="fe"]');
        await k0.scrollIntoViewIfNeeded(); await page.waitForTimeout(100); const y0 = await y(), hl = await page.evaluate(() => history.length); await tap(k0); ok(await offen() === 1, W + 'Detail nicht offen'); await foto('detail');
        const seen = []; for (let i = 0; i < 12; i++) { const D = await page.evaluate(() => { const o = document.querySelector('.csd'), k = CSK[CSD.i]; const t = o.querySelector('.csdt').innerText.replace(/\s+/g, ' ');
          return { k, n: o.querySelector('.csdn').textContent, fehlt: [csName(k), CSL[k].bau, CSL[k].merk, ...CSL[k].regeln, CSL[k].orient, CSL[k].vor].map(csT).filter(s => !t.includes(s)), breit: !!o.querySelector('.cszb'), w: document.documentElement.scrollWidth - innerWidth,
            de: LANG === 'en' && SPR_DE.test(o.innerText), knopf: [...o.querySelectorAll('button')].every(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 40; }) }; });
          seen.push(D.k); const q = await page.evaluate(PRUEF, '.csd'); ok(!D.fehlt.length && D.breit && D.w <= 0 && !D.de && D.knopf && !q.out.length, W + 'Detail ' + JSON.stringify(D) + q.out.join(' | '));
          ok(D.n === (KEYS.indexOf(D.k) + 1) + (lang === 'de' ? ' von 12' : ' of 12'), W + 'Zähler ' + D.n); await tap(page.locator('.csd [data-csn="1"]')); }
        ok(new Set(seen).size === 12, W + 'Blättern: ' + seen.join()); await tap(page.locator('.csd [data-csn="11"]')); ok(await page.evaluate(() => CSK[CSD.i]) === 'zig' || await page.evaluate(() => CSK[CSD.i]) === 'fr', W + 'Voriges');
        await tap(page.locator('.csdz')); await page.waitForTimeout(250); ok(await offen() === 0 && Math.abs(await y() - y0) < 2, W + '← Übersicht: ' + y0 + ' → ' + await y());
        await tap(k0); await page.goBack(); await page.waitForTimeout(300); ok(await offen() === 0 && Math.abs(await y() - y0) < 2 && await page.locator('.csh').count() === 1, W + 'Zurück-Geste: ' + y0 + ' → ' + await y());
        await tap(k0); await tap(page.locator('.csdz'), true); await page.waitForTimeout(400); ok(await page.locator('.csh').count() === 1 && /localhost/.test(page.url()), W + 'Doppeltipp verlässt die Seite');
        await page.evaluate(() => { if (CSD) csZu(); }); await page.waitForTimeout(300); ok(await page.evaluate(() => history.length) === hl + 1 && await page.evaluate(() => !document.documentElement.classList.contains('fbo-on')), W + 'Verlauf bzw. Scrollsperre');
      }
      // Bild
      const bt = page.locator('.csbild'); await bt.scrollIntoViewIfNeeded(); let buf;
      if (touch) { await tap(bt); await page.waitForFunction(() => window.GETEILT.length, null, { timeout: 15000 }); const g = await page.evaluate(() => window.GETEILT[0]); ok(g.n === 'elliott-wellen-cheat-sheet.png' && g.t === 'image/png' && !g.text, W + 'Teilen ' + JSON.stringify(g)); }
      else { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), tap(bt)]); ok(d.suggestedFilename() === 'elliott-wellen-cheat-sheet.png', W + 'Datei ' + d.suggestedFilename()); }
      const b = await page.evaluate(async () => { const bl = await CSJOB.png(), im = await createImageBitmap(bl), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
        const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join(), H = im.height; const K = []; for (let i = 0; i < 4; i++) K.push(px((48 + i * 340 + 162) * 2, (102 + 33 + 6) * 2));
        const u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { w: im.width, h: H, size: bl.size, ecke: px(4, 4), K, b64: btoa(s) }; });
      buf = Buffer.from(b.b64, 'base64'); if (AUS) fs.writeFileSync(path.join(AUS, 'poster-' + lang + '.png'), buf);
      ok(b.w === 2880 && b.h > 2400 && b.size < 5e6, W + 'Bild ' + b.w + '×' + b.h + ' ' + b.size); ok(b.ecke === '234,241,255' && b.K.every(x => x === '255,255,255'), W + 'Bild nicht hell bzw. keine 4 Spalten ' + b.ecke + ' ' + b.K.join(' '));
      if (AUS && farbe === 'light') await page.locator('.csh').screenshot({ path: path.join(AUS, name.replace(' ', '') + '-' + lang + '-ganz.png') }); // zuletzt: nach dem übergroßen Foto liegt der Knopf unter der Kapitelleiste, ein Tipp träfe die Leiste
      ok(!errs.length, W + 'Konsole: ' + errs.join(' | '));
    } catch (e) { ok(false, W + 'Abbruch: ' + (e.stack || e).toString().slice(0, 400)); }
    await ctx.close(); console.log(W + ((Date.now() - T0) / 1000).toFixed(1) + ' s');
  } }));
  await br.close(); server.close();
}
(async () => { const t0 = Date.now(); punkte(); if (process.argv[2] !== 'punkte') await browser();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); process.exit(bad ? 1 : 0); })();
