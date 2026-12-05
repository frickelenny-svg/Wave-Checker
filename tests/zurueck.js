// Test „← Zurück“ in der Kopfzeile (02.12.2026, Lenny): Handy (Touch), iPad (Touch), PC (Maus).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/zurueck.js
// Prüft: Zurück führt eine Ebene zurück (Spielmodus und Auswahlseite → Spielmodi-Ordner, Quiz → Lernbereich mit Reiter Quiz, Kalender →
// Tagesaufgabe, Zählen im eigenen Bild → Hochladen, Rechtliches → vorige Ansicht, Community je Ansicht eine Ebene höher), nur ein Knopf, wo
// Zurück und Hauptmenü dasselbe Ziel hätten (Startseite, Spielmodi, Tagesaufgabe, Lernbereich, Chat-Liste, neben „Zurück zum Regelwerk“),
// seit 03.12.2026 kein „← Zurück“ oben, wenn die Ansicht selbst einen Zurück-Knopf (.bk) hat (Auswahlseiten, Rechtliches, Community), Knöpfe mindestens 40 × 44 px, Kopfzeile am Handy einzeilig ohne Überlauf (Hauptmenü dann als Haus-Symbol), „Rückgängig“ statt „Zurück“
// in den unteren Leisten, keine Konsolenfehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8823, BASE = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ['PC', { viewport: { width: 1366, height: 860 } }]];
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now();
  for (const [name, opt] of DEV) {
    const t1 = Date.now(), touch = !!opt.hasTouch, phone = name === 'Handy';
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    await ctx.route(/supabase\.co/, r => r.abort()); // keine Verbindung nach außen
    await ctx.addInitScript(() => { if (sessionStorage.getItem('zb0')) return; sessionStorage.setItem('zb0', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      localStorage.setItem('waveChecker.pgTools', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ count: 1, find: 1, 'find-schwer': 1, recog: 1, 'recog-schwer': 1, daily: 1, sub: 1, blitz: 1, progn: 1, 'progn-schwer': 1, quiz: 1 })); });
    page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE + '/'); await page.waitForTimeout(500);
    const vis = sel => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, sel);
    const go = async js => { await page.evaluate(js); await page.waitForTimeout(250); };
    const tapBack = async (sel) => { const b = page.locator(sel || '#back').first(); if (touch) await b.tap(); else await b.click(); await page.waitForTimeout(350); };
    const where = () => page.evaluate(() => document.querySelector('#view .smo') ? 'modes' : document.querySelector('#view .qmenu') ? 'quizmenu' : document.querySelector('#view #cal') ? 'cal'
      : document.querySelector('#view .recht') ? 'recht' : document.querySelector('#view .ocdrop, #view #ocfile') && !document.querySelector('#view #pgc') ? 'own' : document.querySelector('#view .cmw') ? 'cm:' + CMS.v
      : document.querySelector('#view .dock, #view #pgc, #view #bz, #view .qq, #view .quiz') ? 'game' : (document.querySelector('#view .hstart, #view .hnew, #view .home') ? 'home' : 'anders'));
    const head = async (what, to) => { const b = await page.evaluate(() => { const r = e => { const q = document.querySelector(e).getBoundingClientRect(); return { w: q.width, h: q.height }; }, h = document.querySelector('header');
        return { back: r('#back'), menu: r('#menu'), H: h.getBoundingClientRect().height, ov: document.documentElement.scrollWidth > innerWidth + 1, txt: document.querySelector('#back').textContent }; });
      ok(b.back.h >= 40 && b.back.w >= 44 && b.menu.h >= 40 && b.menu.w >= 44, what + ': Knöpfe zu klein ' + JSON.stringify(b));
      ok(b.txt === (to === 'modes' ? '← Spielmodi' : '← Zurück'), what + ': Beschriftung ' + b.txt); // seit 05.12.2026: Ziel Spielmodi heißt „← Spielmodi“
      ok(!b.ov && b.H <= 60, what + ': Kopfzeile läuft über bzw. ist zweizeilig (Höhe ' + b.H + ')');
      if (phone) ok(await vis('#menu .mni') && !(await vis('#menu .mnl')), what + ': Hauptmenü am Handy nicht als Symbol');
      else ok(await vis('#menu .mnl'), what + ': Hauptmenü-Text fehlt'); };
    // Ziel und Anzeige je Bildschirm: [Name, Aufruf, Ziel nach Zurück oder null = nur Hauptmenü]
    const CASES = [
      ['Musterwahl Chart durchzählen', "pick('count')", 'modes'], ['Chart durchzählen', "pick('count');go('count','imp')", 'modes'],
      ['Fehler finden Leicht', "pick('find');findSub('imp','leicht')", 'modes'], ['Muster erkennen Leicht', 'recognize();recogNormal()', 'modes'],
      ['Muster erkennen Schwer', 'recognize();recogHard()', 'modes'], ['Muster erkennen Auswahl', 'recognize()', 'modes'], ['Musterwahl Fehler finden', "pick('find')", 'modes'], ['Musterwahl Subwellen', 'pickSub()', 'modes'],
      ['Wie geht es weiter? Auswahl', 'progn()', 'modes'], ['Blitz Schwierigkeit', "blitz('easy')", 'modes'], ['Subwellen zählen', "pickSub();sub('imp')", 'modes'],
      ['Wie geht es weiter? Leicht', "progn('imp','leicht')", 'modes'], ['Wie geht es weiter? Schwer', "progn('zig','schwer')", 'modes'],
      ['Blitz', "blitz({id:'easy',name:'Einsteiger',keys:['imp','zig']},'leicht')", 'modes'], ['Blitz Auswahl', 'pathBlitz()', 'modes'],
      ['Quiz-Frage', 'quizStart(null)', 'quizmenu'], ['Kalender', 'dailyCal()', 'cal>'],
      ['Startseite', 'home()', null], ['Spielmodi', 'modes()', null], ['Tagesaufgabe', 'daily()', null], ['Eigenen Chart prüfen (Hochladen)', 'ownChart()', null],
      ['Lernbereich', 'learn()', null], ['Quiz-Übersicht', 'quizMenu()', null], ['Ränge', 'ranks()', null]];
    for (const [what, js, to] of CASES) {
      await go(js); if (js.startsWith('quiz') || js === 'learn()') await page.waitForTimeout(500);
      const b = await vis('#back'), m = await vis('#menu'), ib = await vis('#view .bk'); // seit 03.12.2026: Zurück-Knopf der Ansicht (.bk) ersetzt den oben
      if (!to) { ok(!b, what + ': Zurück sichtbar, obwohl das Ziel die Startseite wäre'); continue; }
      if (to === 'modes') ok(!ib, what + ': „← Spielmodi“ steht noch unten in der Ansicht (seit 05.12.2026 oben)');
      ok(b !== ib && m, what + ': genau ein Zurück erwartet (oben ' + b + ', in der Ansicht ' + ib + '), Hauptmenü ' + m); if (!b && !ib) continue;
      if (b) await head(what, to); await tapBack(ib ? '#view .bk' : '#back'); const w = await where();
      if (to === 'cal>') ok(await page.evaluate(() => !document.querySelector('#view #cal') && !!document.querySelector('#view .dock, #view [data-z], #view .daily, #view .chart')), what + ': nicht zur Tagesaufgabe, sondern ' + w);
      else ok(w === to, what + ': Zurück führt zu ' + w + ' statt ' + to);
      if (to === 'quizmenu') ok(await page.evaluate(() => !!document.querySelector('.ltabs [aria-current="page"]') && document.querySelector('.ltabs [aria-current="page"]').textContent === 'Quiz'), 'Quiz: Lernbereich ohne Reiter Quiz');
    }
    // Rückgängig statt Zurück in den unteren Leisten
    for (const [what, js] of [['Chart durchzählen', 'count(PAT.imp)'], ['Subwellen zählen', "sub('imp')"], ['Muster erkennen Schwer', "recogHard(null,undefined,'imp');document.querySelector('[data-z]')&&document.querySelector('[data-z]').click()"], ['Wie geht es weiter? Leicht', "progn('imp','leicht')"]]) {
      await go(js); const t = await page.evaluate(() => { const u = document.querySelector('#view #und'); return u && u.textContent; });
      ok(t === 'Rückgängig', what + ': Knopf in der Leiste heißt ' + t);
      ok(!(await page.evaluate(() => [...document.querySelectorAll('#view .dock button')].some(b => b.textContent.trim() === 'Zurück'))), what + ': „Zurück“ noch in der Leiste'); }
    // Rechtliches aus einer Spielrunde: Zurück setzt die Runde wieder ein (gleiche Punkte)
    await go("pick('count');count(PAT.zig)"); await page.evaluate(() => { TUTCTX.data.m.sel = [3]; }); const d0 = await page.evaluate(() => document.querySelector('#view .task').textContent);
    await go("recht('impressum')"); ok(await vis('#view .bk') && !(await vis('#back')), 'Impressum: genau ein Zurück erwartet'); await tapBack('#view .bk');
    ok((await where()) === 'game' && await page.evaluate(() => document.querySelector('#view .task').textContent) === d0, 'Impressum: Zurück führt nicht in die Runde');
    ok(await vis('#back'), 'nach Rechtliches: Zurück in der Runde fehlt'); await tapBack(); ok((await where()) === 'modes', 'nach Rechtliches: Zurück führt nicht zum Ordner');
    // „Zurück zum Regelwerk“ (aus dem Lernbereich in eine Übung): kein zweiter Zurück-Knopf
    await go("learn()"); await page.waitForTimeout(600); const ub = page.locator('[data-ueben]').first();
    if (await ub.count()) { await ub.scrollIntoViewIfNeeded(); if (touch) await ub.tap(); else await ub.click(); await page.waitForTimeout(300);
      ok(await vis('#tolearn') && !(await vis('#back')), 'Übung aus dem Regelwerk: Zurück neben „Zurück zum Regelwerk“'); }
    // Community: Ziel je Ansicht (ohne Server; Ansichten direkt gesetzt)
    const cm = await page.evaluate(() => { const o = {}; SCR = 'cm'; document.querySelector('#view').innerHTML = '<div class="cmw"></div>';
      for (const v of ['list', 'feed', 'post', 'friends', 'dm', 'handle', 'admin']) { CMS.v = v; CMS.ch = 'all-crypto'; const f = backTarget(); o[v] = f === null ? null : f === cmList ? 'cmList' : f === dmBack ? 'dmBack' : f === dmHdBack ? 'dmHdBack' : /cmFeed/.test(String(f)) ? 'cmFeed' : String(f).slice(0, 30); }
      return o; });
    ok(JSON.stringify(cm) === JSON.stringify({ list: null, feed: 'cmList', post: 'cmFeed', friends: 'cmList', dm: 'dmBack', handle: 'dmHdBack', admin: 'cmList' }), 'Community-Ziele: ' + JSON.stringify(cm));
    await go('home()'); ok(!(await vis('#back')) && !(await vis('#menu')), 'Startseite: Knöpfe sichtbar');
    ok(!errs.length, 'Konsolenfehler: ' + errs.slice(0, 3).join(' | '));
    console.log(name + ': ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' von ' + checks + ' Prüfungen fehlgeschlagen' : 'Alle ' + checks + ' Prüfungen bestanden (' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
