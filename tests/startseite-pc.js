// Test Startseite PC (05.12.2026, Lenny, Screenshot MacBook: Fußzeile über der Community-Insel, untere Inseln abgeschnitten).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/startseite-pc.js   (SHOTS=Ordner: Bildschirmfotos)
// Prüft bei 1280×720, 1440×900, 1920×1080 (dazu 1024×640 und 2560×1440), je ohne und mit Community-Vorschau in der Insel: Zeile „Elliott-Wellen“ über dem Leitsatz,
// Fußzeile mittig unter allen Inseln (keine Überdeckung), alle Inseln vollständig in der Seite (unten geschlossen, nichts abgeschnitten, keine Überlappung
// untereinander oder mit der Mitte), kein waagerechtes Scrollen; „Fortschritt zurücksetzen“ nicht mehr auf der Startseite (PC und Handy), „Einführung
// erneut ansehen“ bleibt; im Rang-Blatt ganz unten mit Rückfrage (Abbrechen, dann Ja): Punkte, Ränge usw. weg, Einstellungen bleiben.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8834, BASE = 'http://localhost:' + PORT, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [1024, 640], [2560, 1440]];
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
const cut = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const open = async opt => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => { if (sessionStorage.getItem('sp0')) return; sessionStorage.setItem('sp0', '1'); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE + '/'); await page.waitForSelector('#rkb'); await page.waitForTimeout(500); return { ctx, page, errs }; };
  const geo = page => page.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top + scrollY, r: b.right, b: b.bottom + scrollY }; };
    return { vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, doc: document.documentElement.scrollHeight,
      isl: [...document.querySelectorAll('.home .isl')].map(e => ({ n: e.dataset.g, ...R(e), bb: parseFloat(getComputedStyle(e).borderBottomWidth) })),
      hc: [...document.querySelectorAll('.home .hc > *')].map(R), fuss: R(document.querySelector('.sfuss nav')),
      kick: document.querySelector('.hkick').textContent, kickShown: getComputedStyle(document.querySelector('.hkick')).textTransform,
      txt: document.querySelector('#view').textContent }; });
  for (const [w, h] of SIZES) for (const pv of [false, true]) {
    const what = w + '×' + h + (pv ? ' mit Vorschau' : ''), { ctx, page, errs } = await open({ viewport: { width: w, height: h } });
    if (pv) await page.evaluate(() => { const i = document.querySelector('.home .icm'); if (!i) return; const p = i.querySelector('.cmpv'), nb = i.querySelector('.cmnb');
      p.innerHTML = '<span class="cmzby"><b>Fricke_JR</b> <span class="cmzr r4">Platin</span> · # Aktien</span><span class="cmzt">Coreweave: Welle 3 läuft, wohin geht Welle 4?</span>'; p.hidden = false; nb.textContent = '3 neu'; nb.hidden = false; });
    await page.waitForTimeout(150); const g = await geo(page);
    ok(g.kick === 'Elliott-Wellen', what + ': Zeile über dem Leitsatz „' + g.kick + '“');
    ok(g.isl.length === 4, what + ': ' + g.isl.length + ' Inseln');
    ok(g.sw <= g.vw, what + ': waagerecht scrollbar (' + g.sw + ' > ' + g.vw + ')');
    g.isl.forEach(i => { ok(i.l >= -1 && i.r <= g.vw + 1 && i.t >= 0 && i.b <= g.doc + 0.5, what + ': Insel ' + i.n + ' abgeschnitten ' + JSON.stringify(i) + ' Seite ' + g.doc);
      ok(!cut(i, g.fuss), what + ': Fußzeile überdeckt Insel ' + i.n);
      ok(!g.hc.some(c => cut(c, i)), what + ': Insel ' + i.n + ' überlappt die Mitte'); });
    for (let a = 0; a < g.isl.length; a++) for (let b = a + 1; b < g.isl.length; b++) ok(!cut(g.isl[a], g.isl[b]), what + ': Inseln ' + g.isl[a].n + ' und ' + g.isl[b].n + ' überlappen');
    const low = g.isl.filter(i => i.n === 'own' || i.n === 'community');
    ok(low.length === 2 && low.every(i => i.bb >= 1 && i.b < g.fuss.t), what + ': untere Inseln nicht geschlossen bzw. Fußzeile nicht darunter ' + JSON.stringify(low.map(i => [i.bb, i.b])) + ' Fuß ' + g.fuss.t);
    ok(Math.abs((g.fuss.l + g.fuss.r) / 2 - g.vw / 2) < 4 && g.fuss.b <= g.doc, what + ': Fußzeile nicht mittig bzw. abgeschnitten');
    ok(g.fuss.t >= Math.max(...g.isl.map(i => i.b)), what + ': Fußzeile nicht unter dem Inselbereich');
    if (w >= 1440 && h >= 900 && !pv) ok(g.doc <= h + 1, what + ': Seite unnötig höher als das Fenster (' + g.doc + ')');
    ok(!/Fortschritt zurücksetzen/.test(g.txt) && /Einführung erneut ansehen/.test(g.txt), what + ': Startseite: Zurücksetzen noch da bzw. Einführung fehlt');
    if (SHOTS) { await page.evaluate(() => scrollTo(0, 1e6)); await page.screenshot({ path: path.join(SHOTS, w + 'x' + h + (pv ? '-pv' : '') + '.png') }); } // Fensterbild ans Ende gescrollt (Ganzseitenbild ändert die Fenstergröße, die Startseite baut sich dabei neu auf)
    ok(!errs.length, what + ': Konsolenfehler ' + errs.join(' | '));
    await ctx.close();
  }
  // Handy-Startseite: kein Zurücksetzen mehr
  { const { ctx, page } = await open({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
    const t = await page.locator('#view').textContent(); ok(!/Fortschritt zurücksetzen/.test(t) && /Einführung erneut ansehen/.test(t), 'Handy: Zurücksetzen noch auf der Startseite');
    await ctx.close(); }
  // Rang-Blatt: ganz unten, Rückfrage, Abbrechen, Ja
  for (const [name, opt] of [['PC', { viewport: { width: 1280, height: 720 } }], ['Handy', { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }]]) {
    const { ctx, page, errs } = await open(opt), touch = !!opt.hasTouch;
    const click = async sel => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); await page.waitForTimeout(250); };
    await page.evaluate(() => { st.pts = 2600; st.streak = 4; stats(); localStorage.setItem('waveChecker.ranks', '{"mo":{"count":12}}'); localStorage.setItem('waveChecker.daily', '{"x":1}');
      localStorage.setItem('waveChecker.blitzBest', '9'); localStorage.setItem('waveChecker.theme', 'dark'); localStorage.setItem('waveChecker.findLvl', 'schwer'); });
    await click('#rkb'); await page.waitForSelector('.rks');
    const last = await page.evaluate(() => { const i = document.querySelector('.rks .cmsh-in'); return i.lastElementChild.id; });
    ok(last === 'rkrs', name + ': Zurücksetzen nicht ganz unten im Rang-Blatt (' + last + ')');
    await click('#rkrsb');
    ok(/Wirklich alles zurücksetzen\? Das lässt sich nicht rückgängig machen\./.test(await page.locator('#rkrs').textContent()), name + ': Text der Rückfrage');
    await click('#rkrsn'); ok(await page.locator('#rkrsb').count() === 1 && await page.evaluate(() => st.pts) === 2600, name + ': Abbrechen');
    await click('#rkrsb'); await Promise.all([page.waitForEvent('load'), click('#rkrsy')]); await page.waitForSelector('#rkb'); await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({ pts: st.pts, streak: st.streak, k: ['progress', 'ranks', 'daily', 'blitzBest', 'theme', 'findLvl', 'guide'].map(k => localStorage.getItem('waveChecker.' + k)) }));
    ok(s.pts === 0 && s.streak === 0, name + ': Punkte/Serie nicht 0 ' + JSON.stringify(s));
    ok(!(s.k[1] || '').includes('count') && !s.k[2] && !s.k[3], name + ': Ränge/Tagesaufgabe/Blitz nicht zurückgesetzt ' + JSON.stringify(s.k));
    ok(s.k[4] === 'dark' && s.k[5] === 'schwer' && s.k[6] === '1', name + ': Einstellungen verloren ' + JSON.stringify(s.k));
    ok(!errs.length, name + ': Konsolenfehler ' + errs.join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})();
