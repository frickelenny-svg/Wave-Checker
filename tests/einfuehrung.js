// Test Einführung („Einführung erneut ansehen“, Wegführer GUIDE) einmal ganz durchklicken (19.12.2026, Lenny).
// Aufruf: NODE_PATH=… PWCH=msedge node tests/einfuehrung.js  (NUR=Handy|PC, SHOTS=Ordner)
// Handy 390 px (Touch) und PC (Maus), Deutsch und Englisch:
//  - startet beim ersten Besuch von selbst, alle Schritte mit echten Tipps auf „Weiter“, letzter Knopf „Los geht's“ / „Let's go“
//  - Schritte für EW-Marathon, Tagesaufgabe, Meine Charts & Prognosen, Lernen, Spielmodi, Community, Freunde & Chats, Rang, Meine Ränge, Gezielt üben
//  - Text je Schritt genau der aus GUIDE bzw. lang/en.json (kein Deutsch im Englischen), Zähler „i / n“ stimmt
//  - Hervorhebung liegt auf dem Ziel, Sprechblase ganz im Bild und nicht über dem Ziel
//  - danach gemerkt (kein Neustart beim Neuladen), „Einführung erneut ansehen“ startet sie wieder; mit „Heute fällig“ zeigt „Gezielt üben“ auf diese Karte (Handy)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8824, SHOTS = process.env.SHOTS;
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang/en.json'), 'utf8'));
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
// Erwartete Themen in dieser Reihenfolge (Ziel data-g bzw. Selektor, Stichwort im deutschen Text)
const WANT = [['marathon', 'EW-Marathon'], ['daily', 'Jeden Tag'], ['own', 'Meine Charts & Prognosen'], ['learn', 'Regelwerk'], ['modes', 'Spielmodi'],
  ['community', 'Teile deine Zählungen'], ['community', 'Freunde & Chats'], ['#rkb', 'Dein Rang'], ['#rkb', 'Krone'], ['lsdue|#rkb', 'Gezielt üben']];
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [], tag = name + '/' + lang;
    await ctx.route(u => !/^http:\/\/localhost/.test(u.toString()), r => r.abort()); // ohne Netz: Community-Vorschau bleibt verborgen
    const fail = m => { bad++; console.log('  FEHLER ' + tag + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const tap = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      if (!b) return fail('nicht gefunden: ' + sel); if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); };
    // Ein Durchlauf: alle Schritte prüfen und mit „Weiter“ durchklicken; due = „Heute fällig“ sichtbar
    const run = async (lbl, due) => {
      await page.waitForSelector('.gd .gd-bub.in', { timeout: 8000 }).catch(() => fail(lbl + ': Einführung startet nicht'));
      const n = await page.evaluate(() => G && G.L.length);
      ok(n === WANT.length, lbl + ': ' + n + ' Schritte statt ' + WANT.length);
      for (let i = 0; i < WANT.length; i++) {
        await page.waitForTimeout(350);
        const s = await page.evaluate(() => { if (!G) return null; const st = G.L[G.i], el = G.el, r = el.getBoundingClientRect(), b = G.ov.querySelector('.gd-bub').getBoundingClientRect(),
          sp = G.ov.querySelector('.gd-spot').getBoundingClientRect(), vw = document.documentElement.clientWidth;
          const ov = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
          return { x: st.x, x0: st.x0, g: el.dataset.g || '#' + el.id, txt: G.ov.querySelector('#gdTxt').textContent, n: G.ov.querySelector('.gd-n').textContent, nx: G.ov.querySelector('.gd-next').textContent,
            spotOk: sp.left <= Math.max(r.left, 2) + 1 && sp.right >= Math.min(r.right, vw - 2) - 1 && sp.top <= r.top + 1 && sp.bottom >= r.bottom - 1,
            inView: b.left >= 0 && b.top >= 0 && b.right <= vw && b.bottom <= innerHeight, cover: ov / Math.max(1, Math.min(r.width * r.height, b.width * b.height)), elIn: r.bottom > 0 && r.top < innerHeight }; });
        if (!s) { fail(lbl + ': Einführung nach ' + i + ' Schritten zu Ende'); break; }
        const [g, kw] = WANT[i], t = lbl + ' Schritt ' + (i + 1) + ': ';
        const gOk = g.split('|').some(x => x[0] === '#' ? s.g === x : s.g === x || s.g === 'tab-' + x);
        ok(gOk, t + 'Ziel ' + s.g + ' statt ' + g); ok(s.x.includes(kw), t + 'Text ohne „' + kw + '“: ' + s.x);
        if (g.startsWith('lsdue')) ok(due ? s.g === 'lsdue' : s.g === '#rkb', t + 'Gezielt üben zeigt auf ' + s.g + ' (fällig: ' + due + ')');
        ok(s.txt === (lang === 'en' ? EN[s.x] : s.x), t + 'Text falsch: ' + s.txt);
        if (lang === 'en') ok(!/[äöüß]|\b(und|der|die|das|mit)\b/.test(s.txt), t + 'Deutsch im Englischen: ' + s.txt);
        ok(s.n === (i + 1) + ' / ' + WANT.length, t + 'Zähler ' + s.n);
        ok(s.nx === (i === WANT.length - 1 ? (lang === 'en' ? "Let's go" : "Los geht's") : (lang === 'en' ? 'Next' : 'Weiter')), t + 'Knopf ' + s.nx);
        ok(s.spotOk && s.elIn, t + 'Hervorhebung nicht auf dem Ziel'); ok(s.inView, t + 'Sprechblase nicht ganz im Bild'); ok(s.cover < 0.15, t + 'Sprechblase verdeckt das Ziel (' + s.cover.toFixed(2) + ')');
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, lbl + '-' + name + '-' + lang + '-' + (i + 1) + '.png') });
        await tap('.gd .gd-next');
      }
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => !G && !document.querySelector('.gd') && localStorage.getItem('waveChecker.guide') === '1'), lbl + ': nach „Los geht\'s“ nicht beendet bzw. nicht gemerkt');
    };
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang);
    await run('erster Besuch', false);
    await page.reload(); await page.waitForTimeout(2500);
    ok(await page.evaluate(() => !document.querySelector('.gd')), 'Einführung startet nach dem Neuladen erneut');
    // „Einführung erneut ansehen“, am Handy mit fälliger Wiederholung (Karte „Heute fällig“ auf der Startseite)
    if (touch) await page.evaluate(() => { const now = Date.now(), l = []; for (let i = 0; i < 6; i++) l.push({ i: 'w' + i, t: now - (3 + i * 3) * 864e5, m: 'count', p: 'zig', r: i ? 'e' : 'f', x: [] });
      localStorage.setItem('waveChecker.lernstand', JSON.stringify({ v: 1, a: null, q: [], l })); home(); });
    const due = touch && await page.evaluate(() => !!document.querySelector('[data-g="lsdue"]'));
    if (touch) ok(due, '„Heute fällig“ erscheint nicht auf der Startseite');
    await page.evaluate(() => { document.querySelectorAll('.hreset .lnk').forEach(e => { if (e.offsetParent) { e.id = 'gdre'; e.scrollIntoView({ block: 'center' }); } }); });
    await page.waitForTimeout(300); await tap('#gdre');
    await run('erneut', due);
    ok(!errs.length, 'Konsole: ' + errs.join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
