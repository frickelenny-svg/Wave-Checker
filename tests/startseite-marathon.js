// Startseite: EW-Marathon und Tagesaufgabe in einem blauen Kasten (seit 09.12.2026 abends, Lenny; heroHtml, ewmHeroHtml).
// Aufruf im Repo-Ordner: node tests/startseite-marathon.js   (Playwright; PWCH=msedge; SHOTS=Ordner für Bildschirmfotos; rund 15 s)
// PC 1366 und Handy 390, je Deutsch und Englisch, je „Marathon offen“ und „Marathon gespielt“ (1.390 Punkte, Platz 3 von 27). Geprüft wird:
//  1) Ein Kasten .hero mit Marathon (.hmt) und Tagesaufgabe (.hdl); keine eigene Marathon-Kachel mehr.
//  2) Lage: PC Marathon links und breiter, Tagesaufgabe rechts daneben; Handy Marathon oben in voller Breite, Tagesaufgabe als Zeile darunter.
//  3) Zeilen sauber getrennt: KW, Status, Unterzeile, Countdown und Knopf als eigene Zeilen ohne Überlappung (vorher „1.390 Punkteendet in 4 Tagen“).
//  4) Texte je Zustand und Sprache (Englisch ohne deutsche Reste), Knöpfe Mitmachen/Rangliste, Jetzt spielen, Kalender; Knöpfe am Handy ≥ 44 px.
//  5) Kein waagerechtes Scrollen, keine Konsolenfehler; Tipp auf „Jetzt spielen“ öffnet die Tagesaufgabe.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8854, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['PC', { viewport: { width: 1366, height: 860 } }], ['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]];
const TX = {
  de: { offen: [/EW-MARATHON · KW \d+/, /12 Charts, eine Rangliste/, /4 Etappen · bis zu [\d.]+ Punkte/, /endet (in \d+ Tagen|morgen|heute)/, /Mitmachen/],
    gespielt: [/EW-MARATHON · KW \d+/, /✓ Gespielt · 1\.390 Punkte/, /Platz 3 von 27/, /endet (in \d+ Tagen|morgen|heute)/, /Rangliste/],
    daily: [/Tagesaufgabe #\d+/i, /Heute noch offen/, /Tages-Serie: \d+ Tage?/, /Jetzt spielen/] },
  en: { offen: [/EW MARATHON · WEEK \d+/, /12 charts, one leaderboard/, /4 stages · up to [\d,]+ points/, /ends (in \d+ days|tomorrow|today)/, /Join/],
    gespielt: [/EW MARATHON · WEEK \d+/, /✓ Played · 1,390 points/, /Place 3 of 27/, /ends (in \d+ days|tomorrow|today)/, /Leaderboard/],
    daily: [/Daily challenge #\d+/i, /Still open today/, /Daily streak: \d+ days?/, /Play now/] } };
const DEUTSCH = /Gespielt|Punkte|Platz|Mitmachen|Rangliste|Tagesaufgabe|Kalender|Jetzt spielen|endet|Etappen|Heute/;
(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [dev, opt] of DEV) for (const lang of ['de', 'en']) for (const st of ['offen', 'gespielt']) {
    const tag = dev + ' ' + lang.toUpperCase() + ' ' + st, ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + tag + ': ' + m); } };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.route(/supabase|tally/, r => r.abort()); // ohne Verbindung: Startseite darf nicht davon abhängen
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto('http://localhost:' + PORT + '/' + (lang === 'en' ? '?lang=en' : '')); await page.waitForSelector('.hero');
    if (st === 'gespielt') await page.evaluate(() => { localStorage.setItem('waveChecker.marathon', JSON.stringify({ week: mtWeek().id, fin: true, pts: 1390, place: 3, n: 27 })); home(); });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => { const q = s => document.querySelector(s), bx = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
      const hero = q('.hero'), m = q('.hero .hmt'), d = q('.hero .hdl');
      const rows = m ? [...m.children].map(e => ({ c: e.className || e.tagName, ...bx(e), tx: e.innerText })) : [];
      const btns = [...hero.querySelectorAll('button')].map(e => ({ id: e.id || e.className, ...bx(e), tx: e.innerText.trim(), lab: e.getAttribute('aria-label') || '' }));
      return { heroes: document.querySelectorAll('.hero').length, tiles: document.querySelectorAll('.ewmtile,.dmini').length, hero: bx(hero), m: m && bx(m), d: d && bx(d),
        mt: m ? m.innerText : '', dt: d ? d.innerText : '', rows, btns, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    // 1) ein Kasten
    ok(r.heroes === 1 && r.m && r.d, 'ein Kasten mit Marathon und Tagesaufgabe');
    ok(r.tiles === 0, 'keine eigene Marathon-Kachel bzw. Zeile der Tagesaufgabe mehr');
    if (!r.m || !r.d) { await ctx.close(); continue; }
    // 2) Lage
    if (dev === 'PC') {
      ok(r.m.r <= r.d.l + 1 && r.m.w > r.d.w * 1.2, 'PC: Marathon links und breiter, Tagesaufgabe rechts (' + Math.round(r.m.w) + ' / ' + Math.round(r.d.w) + ' px)');
      ok(Math.abs(r.m.t - r.d.t) < 4, 'PC: beide oben bündig');
    } else {
      ok(r.m.b <= r.d.t + 1, 'Handy: Tagesaufgabe unter dem Marathon');
      ok(r.m.w >= r.hero.w - 2 && r.d.w >= r.hero.w - 2, 'Handy: Marathon und Tagesaufgabe in voller Breite');
      ok(r.d.h < r.m.h, 'Handy: Tagesaufgabe kompakter als der Marathon (' + Math.round(r.d.h) + ' / ' + Math.round(r.m.h) + ' px)');
    }
    // 3) Zeilen getrennt, nicht überlappend
    const rows = r.rows.filter(x => x.h > 0);
    for (let i = 1; i < rows.length; i++) ok(rows[i].t >= rows[i - 1].b - .5, 'Zeile „' + rows[i].tx + '“ überlappt „' + rows[i - 1].tx + '“');
    ok(rows.length >= 5, 'fünf Zeilen im Marathon-Teil (' + rows.map(x => x.tx).join(' | ') + ')');
    ok(!/Punkteendet|pointsends|TagenRangliste|daysLeaderboard|TagenMitmachen|daysJoin/.test(r.mt), 'keine zusammengeklebten Wörter: ' + JSON.stringify(r.mt));
    const lines = r.mt.split('\n').map(s => s.trim()).filter(Boolean);
    ok(lines.length >= 5, 'Marathon-Text in eigenen Zeilen: ' + JSON.stringify(lines));
    // 4) Texte
    TX[lang][st].forEach(re => ok(re.test(r.mt), 'Text ' + re + ' fehlt im Marathon-Teil: ' + JSON.stringify(r.mt)));
    TX[lang].daily.forEach(re => ok(re.test(r.dt), 'Text ' + re + ' fehlt in der Tagesaufgabe: ' + JSON.stringify(r.dt)));
    if (lang === 'en') ok(!DEUTSCH.test(r.mt + ' ' + r.dt + ' ' + r.btns.map(b => b.lab).join(' ')), 'Englisch ohne deutsche Reste: ' + JSON.stringify(r.mt + ' / ' + r.dt));
    const cal = r.btns.find(b => /hdc/.test(b.id)); ok(cal && (dev === 'Handy' || /Kalender|Calendar/.test(cal.tx)), 'Knopf Kalender');
    if (dev === 'Handy') r.btns.forEach(b => ok(b.h >= 44 && b.w >= 44, 'Knopf ' + (b.tx || b.lab) + ' nur ' + Math.round(b.w) + ' × ' + Math.round(b.h) + ' px'));
    // 5) Layout und Bedienung
    ok(r.sw <= r.iw + 1, 'kein waagerechtes Scrollen');
    if (SHOTS) await page.locator('.hero').screenshot({ path: path.join(SHOTS, dev + '-' + lang + '-' + st + '.png') });
    await page.click('#hdgo'); await page.waitForTimeout(300);
    ok(!(await page.locator('.hero').count()), '„Jetzt spielen“ öffnet die Tagesaufgabe');
    ok(!errs.filter(e => !/supabase|Failed to load resource|ERR_FAILED/i.test(e)).length, 'Konsole: ' + errs.join(' | '));
    console.log('  ' + tag + ' geprüft');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)'); process.exit(bad ? 1 : 0);
})();
