// Test Kopfzeile am Handy (19.12.2026, Lenny: Haus-Knopf war nur halb so breit wie die anderen runden Knöpfe).
// Aufruf: NODE_PATH=… PWCH=msedge node tests/kopfzeile-handy.js  (SHOTS=Ordner, NUR=Breite)
// Breiten 360, 375, 390 und PC 1280; Gast und angemeldet mit kurzem bzw. sehr langem @Namen; Deutsch und Englisch; viele Seiten mit „← Zurück“ + Haus.
// Prüft je Seite: Haus-Knopf, Feedback, Hell/Dunkel gleich groß, mind. 44 × 44 px, rund; Kopfzeile einzeilig, nichts ragt hinaus, nichts überlappt;
// das Rang-Symbol ist der einzige Knopf, der schrumpft (@Name mit „…“ gekürzt, unter rund 32 px ganz weg; „Lv“ bleibt ganz sichtbar); „← Zurück“ wird nie abgeschnitten.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8824, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const W = [360, 375, 390, 1280].filter(w => !process.env.NUR || String(w) === process.env.NUR);
// Seiten: Aufruf im Browser (nach dem Laden)
const PAGES = [['Start', 'home()'], ['Spielmodi', 'modes()'], ['Vorstufe Fehler finden', "pick('find')"], ['Runde Chart durchzählen', 'count(PAT.imp)'],
  ['Fehler finden Schwer', "findSub('zig','s')"], ['Muster erkennen', 'recognize()'], ['Subwellen zählen', "sub('imp')"], ['Wie geht es weiter?', "progn(null,'leicht')"],
  ['Blitz', 'pathBlitz()'], ['Quiz-Menü', 'quizMenu()'], ['Quiz-Frage', "quizStart('Grundbegriffe & Fibonacci')"], ['Regelwerk', 'learn()'],
  ['Meine Ränge', 'ranks()'], ['Lernstand Detail', "lsShow('imp')"], ['Tagesaufgabe', 'daily()'], ['Kalender', 'dailyCal()'], ['Eigenen Chart prüfen', 'ownChart()'],
  ['Marathon', 'marathon()'], ['Impressum', "recht('impressum')"]];
const ACC = { gast: null, kurz: 'Lea', lang: 'Fricke_Jr_Wellenzaehler' };
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const w of W) for (const lang of ['de', 'en']) for (const [an, h] of Object.entries(ACC)) {
    const mob = w < 700, ctx = await browser.newContext(mob ? { viewport: { width: w, height: 760 }, hasTouch: true, isMobile: true } : { viewport: { width: w, height: 800 } });
    const page = await ctx.newPage(), errs = [], tag0 = w + '/' + lang + '/' + an;
    const fail = m => { bad++; console.log('  FEHLER ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(([h]) => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ score: 5400, streak: 3 }));
      if (h) localStorage.setItem('waveChecker.commMe', JSON.stringify({ id: 'u1', handle: h, next: null })); else localStorage.removeItem('waveChecker.commMe'); }, [h]);
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForFunction(() => document.querySelector('.home,.hstart'));
    for (const [pn, call] of PAGES) {
      const tag = tag0 + ' · ' + pn;
      const okCall = await page.evaluate(c => { try { (0, eval)(c); return true } catch (e) { return String(e) } }, call);
      if (okCall !== true) { fail(tag + ': Aufruf ' + call + ' scheitert: ' + okCall); continue; }
      await page.waitForTimeout(350);
      const r = await page.evaluate(() => { const vis = e => e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
        const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const hd = document.querySelector('header'), all = [...hd.querySelectorAll('button')].filter(vis).filter(b => !b.closest('.nbdg'));
        const menu = document.querySelector('#menu'), back = document.querySelector('#back'), fb = document.querySelector('#fbk'), th = document.querySelector('#theme'), rk = document.querySelector('#rkb');
        const icon = vis(menu) && getComputedStyle(menu.querySelector('.mni')).display !== 'none';
        const hn = rk && rk.querySelector('.rkhn'), lv = rk && rk.querySelector('.rklv');
        const cut = e => e && e.scrollWidth > e.clientWidth + 1;
        const rects = all.map(b => ({ id: b.id || b.className, ...R(b) }));
        let ov = null; for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i], b = rects[j]; if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) ov = a.id + '/' + b.id; }
        const tops = rects.map(x => Math.round((x.t + x.b) / 2));
        return { icon, menu: vis(menu) ? R(menu) : null, fb: vis(fb) ? R(fb) : null, th: vis(th) ? R(th) : null, rk: rk ? R(rk) : null, back: vis(back) ? { ...R(back), cut: cut(back), txt: back.textContent } : null,
          lvCut: lv ? (lv.getBoundingClientRect().right > rk.getBoundingClientRect().right + 0.5 || cut(lv)) : false, hnCut: hn ? cut(hn) : false, hnW: hn ? hn.getBoundingClientRect().width : 0, hnOff: !!hn && getComputedStyle(hn).display === 'none',
          out: rects.filter(x => x.l < -0.5 || x.r > innerWidth + 0.5).map(x => x.id), ov, oneLine: Math.max(...tops) - Math.min(...tops) < 8, hh: hd.getBoundingClientRect().height,
          rad: vis(menu) ? getComputedStyle(menu).borderRadius : '', wide: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      ok(!r.out.length, tag + ': ragt hinaus ' + r.out); ok(!r.ov, tag + ': überlappt ' + r.ov); ok(r.oneLine && r.hh < 60, tag + ': Kopfzeile nicht einzeilig (' + r.hh + ' px)');
      if (r.icon) {
        ok(r.menu.w >= 44 && r.menu.h >= 44, tag + ': Haus-Knopf ' + r.menu.w.toFixed(1) + ' × ' + r.menu.h.toFixed(1));
        ok(Math.abs(r.menu.w - r.menu.h) < 1 && parseFloat(r.rad) >= 20, tag + ': Haus-Knopf nicht rund');
        for (const [k, b] of [['Feedback', r.fb], ['Hell/Dunkel', r.th]]) ok(b && Math.abs(b.w - r.menu.w) < 0.6 && Math.abs(b.h - r.menu.h) < 0.6, tag + ': ' + k + ' ' + (b && b.w.toFixed(1) + ' × ' + b.h.toFixed(1)) + ' statt wie Haus ' + r.menu.w.toFixed(1));
      } else if (mob && r.fb) ok(r.fb.w >= 44 && r.fb.h >= 44 && r.th.w >= 44, tag + ': Feedback/Hell-Dunkel unter 44 px');
      if (r.back) ok(!r.back.cut, tag + ': „' + r.back.txt + '“ abgeschnitten');
      ok(!r.lvCut, tag + ': „Lv“ im Rang-Symbol abgeschnitten'); if (h && mob) ok(r.hnOff || r.hnW >= 28, tag + ': @Name nur ' + r.hnW.toFixed(0) + ' px (weder lesbar noch ausgeblendet)'); if (h && w >= 390 && lang === 'de') ok(!r.hnOff, tag + ': @Name ausgeblendet, obwohl Platz ist');
      ok(r.wide, tag + ': Seite zu breit');
      if (SHOTS && (an === 'lang' || w === 1280)) await page.screenshot({ path: path.join(SHOTS, 'kz-' + w + '-' + lang + '-' + an + '-' + pn.replace(/[^A-Za-z]+/g, '_') + '.png'), clip: { x: 0, y: 0, width: w, height: 70 } });
    }
    ok(!errs.length, tag0 + ': Fehler ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
})();
