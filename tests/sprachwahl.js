// Test „Sprache beim ersten Besuch“ und Umschalter „DE | EN“ in der Kopfzeile (27.12.2026, Lenny). Handy 360 und 390 px, iPad, PC; Supabase-Attrappe auf
// PGlite mit dem echten schema.sql, nichts geht an den echten Server.
// TEIL=sprache: neue Geräte je Browsersprache, gespeicherte Wahl, ?lang=, bisherige Nutzer ohne Wahl, automatisierte Browser weiter Deutsch.
// TEIL=wechsel: Umschalten bei der Einstufungsfrage mit echtem Tipp in beide Richtungen (/, /x, /?von=…), auch sofort nach dem Laden und während gerade
//   gesendet wird: dieselbe Frage in der neuen Sprache, Gast, Besuch, Herkunft und „Frage angezeigt“ je genau einmal.
// TEIL=knopf: Kopfzeile einzeilig, Tippfläche, Markierung, Tastatur, Vorlese-Namen, Frage unverändert; wo der Umschalter fehlt (Runden, Marathon …).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/sprachwahl.js   (SHOTS=Ordner für Bildschirmfotos)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), SHOTS = process.env.SHOTS, TEIL = process.env.TEIL, will = t => !TEIL || TEIL.split(',').includes(t);
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang/en.json'), 'utf8')), Q = 'Wie gut kennst du Elliott-Wellen?', titel = l => l === 'en' ? EN[Q] : Q;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; else if (p === '/x') p = '/x/index.html'; // wie Vercel
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const mob = (w, h) => ({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
const DEV = [['Handy 360', mob(360, 740)], ['Handy 390', mob(390, 844)], ['iPad', mob(820, 1180)], ['PC', { viewport: { width: 1366, height: 860 } }]];
// Browsersprachen → erwartete Sprache
const SPR = [[['de-DE', 'de'], 'de'], [['de-AT'], 'de'], [['de-CH', 'fr-CH'], 'de'], [['en-US', 'en'], 'en'], [['en-GB', 'de'], 'en'], [['es-ES', 'es'], 'en'], [['fr-FR', 'en'], 'en'], [['pl-PL', 'de'], 'de'], [['es-ES', 'fr', 'de-DE', 'en'], 'de']];

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0; const errs = []; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  await new Promise(r => server.listen(0, r)); const U = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  // neues Gerät; o: langs = Browsersprachen, ls = Vorbelegung (nur beim ersten Laden), auto = navigator.webdriver bleibt an, haenger = Server zählt, Antwort hängt
  const dev = async (D, who, opt, url, o = {}) => { const ctx = await browser.newContext(opt); await ctx.route(u => !u.toString().startsWith(U), r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(who + ': ' + m.text()); });
    const log = []; await attach(p, D, new Map(), log);
    await p.addInitScript(o => { window.NS_TEST = 1; if (!o.auto) { window.EIN_TEST = 1; Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); }
      if (o.langs) { Object.defineProperty(Navigator.prototype, 'languages', { get: () => o.langs, configurable: true }); Object.defineProperty(Navigator.prototype, 'language', { get: () => o.langs[0], configurable: true }); }
      if (o.ls && !sessionStorage.getItem('__ls')) { sessionStorage.setItem('__ls', '1'); Object.entries(o.ls).forEach(([k, v]) => localStorage.setItem(k, v)); }
      // Server hat schon gezählt, die Antwort ist noch unterwegs; beim Verlassen der Seite bricht der Browser die Anfrage mit einem Fehler ab
      const sb = window.CM_FAKE_SB; if (o.haenger && sb) { const r = sb.rpc; sb.rpc = (n, a) => n !== 'stat_ping' ? r.call(sb, n, a) : r.call(sb, n, a).then(x => new Promise((res, rej) => { window.__unterwegs = 1; const t = setTimeout(() => { window.__unterwegs = 0; res(x); }, 900);
        addEventListener('pagehide', () => { if (window.__unterwegs) sessionStorage.setItem('__abbruch', '1'); clearTimeout(t); res({ data: null, error: { message: 'abgebrochen' } }); }, { capture: true, once: true }); })); } }, { langs: o.langs, ls: o.ls, auto: o.auto, haenger: o.haenger });
    await p.goto(U + url); await bereit(p); return { ctx, p, log, touch: !!opt.hasTouch, who }; };
  const bereit = p => p.waitForFunction(() => typeof TUTS === 'function' && location.pathname === '/' && document.querySelector('#view').children.length);
  const lies = p => p.evaluate(() => ({ l: LANG, html: document.documentElement.lang, h: (document.querySelector('.einq .einh') || {}).textContent, n: [...document.querySelectorAll('.einq [data-ein]')].map(b => b.dataset.ein).join(''),
    on: !!(document.querySelector('#sprhd') || {}).offsetParent, an: [...document.querySelectorAll('#sprhd [aria-pressed="true"]')].map(b => b.dataset.lang).join(), gesp: localStorage.getItem('waveChecker.lang') }));
  const frage = async (d, l, w) => { const r = await lies(d.p); ok(r.l === l && r.html === l && r.h === titel(l) && r.n === 'ABCDu', d.who + ' ' + w + ': Frage ' + JSON.stringify(r)); ok(r.on && r.an === l, d.who + ' ' + w + ': Umschalter ' + JSON.stringify(r)); return r; };
  const um = async (d, l) => { const b = d.p.locator('#sprhd [data-lang="' + l + '"]'), nav = d.p.waitForEvent('load', { timeout: 9000 }); if (d.touch) await b.tap(); else await b.click(); await nav; await bereit(d.p); };
  const q1of = D => async s => (await D.db.query(s)).rows;
  const zahlen = async q1 => ({ gast: (await q1('select 1 from public.stat_active')).length, besuch: (await q1('select 1 from public.stat_visit')).length, ...Object.fromEntries((await q1("select k, sum(n)::int n from public.stat_count group by k order by k")).map(r => [r.k, r.n])) });
  const gleich = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

  try {
    if (will('sprache')) { const D = await makeDb();
      for (const [name, opt] of DEV) { for (const [langs, want] of SPR) { const d = await dev(D, name + ' ' + langs, opt, '/', { langs }), r = await frage(d, want, 'neu'); ok(r.gesp === null, d.who + ': Sprache ohne Wahl gespeichert');
          if (SHOTS && ['de-DE', 'es-ES'].includes(langs[0]) && langs.length === 2) await d.p.screenshot({ path: path.join(SHOTS, 'frage-' + name.replace(' ', '') + '-' + want + '.png') }); await d.ctx.close(); } }
      const opt = DEV[1][1], fall = async (w, url, o, want, da) => { const d = await dev(D, w, opt, url, o), r = await lies(d.p); ok(r.l === want, w + ': ' + r.l + ' statt ' + want); if (da != null) ok(!!r.h === da, w + ': Einstufungsfrage ' + r.h); ok(r.on, w + ': Umschalter fehlt'); await d.ctx.close(); };
      const es = ['es-ES', 'es'], alt = { 'waveChecker.progress': '{"score":300,"streak":1}', 'waveChecker.guide': '1' };
      await fall('gespeichert de, Browser es', '/', { langs: es, ls: { 'waveChecker.lang': '{"de":5}' } }, 'de', true); await fall('gespeichert en, Browser de', '/', { langs: ['de-DE'], ls: { 'waveChecker.lang': '{"de":5,"en":9}' } }, 'en', true);
      await fall('?lang=de, Browser es', '/?lang=de', { langs: es }, 'de', true); await fall('?lang=en, Browser de', '/?lang=en', { langs: ['de-DE'] }, 'en', true);
      await fall('bisheriger Nutzer ohne Wahl, Browser es', '/', { langs: es, ls: alt }, 'en', false); await fall('bisheriger Nutzer ohne Wahl, Browser de', '/', { langs: ['de-DE'], ls: alt }, 'de', false);
      await fall('bisheriger Nutzer mit Wahl de, Browser es', '/', { langs: es, ls: { ...alt, 'waveChecker.lang': '{"de":5}' } }, 'de', false);
      await fall('automatisierter Browser es', '/', { langs: es, auto: true }, 'de', false); }

    if (will('wechsel')) for (const [name, opt] of DEV) for (const [url, von] of [['/', null], ['/x', 'x-profil'], ['/?von=x-post&lang=de', 'x-post']]) for (const art of ['sofort', 'unterwegs', 'später']) {
      const D = await makeDb(), q1 = q1of(D), deutsch = art !== 'später' || /lang=de/.test(url), d = await dev(D, name + ' ' + url + ' ' + art, opt, url, { langs: deutsch ? ['de-DE'] : ['es-ES'], haenger: art === 'unterwegs' });
      const a = deutsch ? 'de' : 'en', b = deutsch ? 'en' : 'de'; await frage(d, a, 'vorher');
      if (art === 'unterwegs') await d.p.waitForFunction(() => window.__unterwegs === 1, null, { timeout: 8000 }); if (art === 'später') await d.p.waitForTimeout(2300);
      await um(d, b); await frage(d, b, 'nach dem Umschalten'); ok(!/lang=|von=/.test(d.p.url()), d.who + ': Adresse ' + d.p.url());
      ok(!await d.p.evaluate(() => sessionStorage.getItem('__abbruch')), d.who + ': Neuladen bricht laufendes Senden ab');
      if (art !== 'sofort') await d.p.waitForTimeout(2300); await um(d, a); await frage(d, a, 'wieder zurück'); await d.p.waitForTimeout(3300);
      await d.p.evaluate(async () => { await nsSend(); nsVisTick(); await nsVisSend(); });
      const soll = { gast: 1, besuch: 1, 'ein:q': 1, ...(von ? { ['von:' + von]: 1 } : {}) }, ist = await zahlen(q1); ok(gleich(ist, soll), d.who + ': Zähler ' + JSON.stringify(ist) + ' statt ' + JSON.stringify(soll));
      ok(await d.p.evaluate(() => { const o = JSON.parse(localStorage.getItem('waveChecker.einstieg')); return o.v === 1 && o.lvl === null; }), d.who + ': Besuch auf dem Gerät doppelt');
      // danach antworten: Ablauf wie immer, Umschalter in der Runde weg
      const k = d.p.locator('[data-ein="B"]'); if (d.touch) await k.tap(); else await k.click(); await d.p.waitForSelector('.rgk [data-k]'); await d.p.waitForTimeout(100); ok(!(await lies(d.p)).on, d.who + ': Umschalter in der ersten Runde');
      await d.p.evaluate(async () => { await nsSend(); }); const e = await zahlen(q1); ok(e['ein:q'] === 1 && e['ein:b'] === 1 && e['r:recog'] === 1 && e.gast === 1 && (!von || e['von:' + von] === 1 && e['vonr:' + von] === 1), d.who + ': nach der Antwort ' + JSON.stringify(e)); await d.ctx.close(); }

    if (will('knopf')) { const D = await makeDb(), voll = { 'waveChecker.progress': '{"score":5400,"streak":3}', 'waveChecker.guide': '1' };
      const mass = p => p.evaluate(() => { const hd = document.querySelector('header'), V = [...hd.querySelectorAll('button')].filter(b => b.offsetParent), R = V.map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.dataset.lang, l: r.left, r: r.right, t: r.top, b: r.bottom }; }).sort((a, b) => a.l - b.l);
        const L = [...document.querySelectorAll('#sprhd button')].map(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, m = r.top + r.height / 2; let h = 0; for (let y = m - 30; y <= m + 30; y += .5) if (document.elementFromPoint(x, y) === b) h += .5; return { w: r.width, tipp: h, t: b.textContent, n: b.getAttribute('aria-label'), bg: getComputedStyle(b).backgroundColor }; }), c = document.querySelector('.einq .einc');
        const lv = document.querySelector('.rklv'), rk = document.querySelector('#rkb'); return { ueber: R.some((x, i) => i && x.l < R[i - 1].r - .5), raus: R.some(x => x.l < 0 || x.r > innerWidth + .5), hoch: hd.getBoundingClientRect().height, wide: document.documentElement.scrollWidth > innerWidth + 1, zeile: Math.max(...R.map(x => (x.t + x.b) / 2)) - Math.min(...R.map(x => (x.t + x.b) / 2)) < 4,
          L, lvok: !lv || lv.getBoundingClientRect().right <= rk.getBoundingClientRect().right + .5, oben: Math.max(...R.map(x => x.b)) <= innerHeight && scrollY === 0, rolle: document.querySelector('#sprhd').getAttribute('role'), name: document.querySelector('#sprhd').getAttribute('aria-label'), top: c && JSON.stringify(c.getBoundingClientRect()) }; });
      for (const [name, opt] of DEV) for (const l of ['de', 'en']) for (const [w, ls] of [['neu', null], ['Startseite Gast', voll], ['Startseite @Name', { ...voll, 'waveChecker.commMe': JSON.stringify({ id: 'u1', handle: 'Fricke_Jr_Wellenzaehler', next: null }) }], ['reduzierte Startseite', { 'waveChecker.einstieg': '{"n":1,"v":0,"lvl":"u","at":1}' }]]) {
        const d = await dev(D, name + ' ' + l + ' ' + w, opt, '/?lang=' + l, { langs: ['es-ES'], ls }); await d.p.waitForTimeout(700); const m = await mass(d.p), who = d.who; // Logo gleitet am PC beim Laden ein
        ok(!m.ueber && !m.raus && !m.wide && m.zeile && m.hoch < 60 && m.lvok, who + ': Kopfzeile ' + JSON.stringify(m)); ok(m.oben, who + ': nicht ohne Scrollen sichtbar');
        ok(m.L.length === 2 && m.L.every(x => x.w >= 43.5 && x.tipp >= 43.5), who + ': Tippfläche ' + JSON.stringify(m.L)); ok(m.L[0].t === 'DE' && m.L[1].t === 'EN' && m.L[0].n === 'Deutsch' && m.L[1].n === 'English' && m.L[0].bg !== m.L[1].bg && m.rolle === 'group' && m.name === (l === 'en' ? 'Language' : 'Sprache'), who + ': Beschriftung ' + JSON.stringify(m));
        if (SHOTS) await d.p.screenshot({ path: path.join(SHOTS, 'knopf-' + who.replace(/[^\w]+/g, '_') + '.png'), clip: { x: 0, y: 0, width: opt.viewport.width, height: 420 } });
        if (w === 'neu') { await d.p.evaluate(() => { document.querySelector('#sprhd').style.display = 'none'; }); ok((await mass(d.p)).top === m.top, who + ': Einstufungsfrage verschoben'); }
        await d.ctx.close(); }
      // Tastatur (PC): mit Tab erreichbar, sichtbarer Fokus, Enter bzw. Leertaste schaltet um
      { const d = await dev(D, 'PC Tastatur', DEV[3][1], '/', { langs: ['fr-FR'] }), bis = async l => { for (let i = 0; i < 12; i++) { await d.p.keyboard.press('Tab'); if (await d.p.evaluate(l => document.activeElement.dataset.lang === l, l)) return true; } return false; };
        for (const [l, taste] of [['de', 'Enter'], ['en', 'Space']]) { ok(await bis(l), 'Tastatur: ' + l + ' nicht erreichbar'); ok(await d.p.evaluate(() => parseFloat(getComputedStyle(document.activeElement).outlineWidth) >= 2), 'Tastatur: Fokus nicht sichtbar'); const nav = d.p.waitForEvent('load'); await d.p.keyboard.press(taste); await nav; await bereit(d.p); await frage(d, l, 'Tastatur'); }
        // aktive Sprache antippen: nichts passiert
        await d.p.evaluate(() => { window.__da = 1; }); await d.p.locator('#sprhd [data-lang="en"]').click(); await d.p.waitForTimeout(400); ok(await d.p.evaluate(() => window.__da === 1), 'aktive Sprache lädt neu'); await d.ctx.close(); }
      // wo der Umschalter fehlt bzw. wieder da ist; Sprachwahl im Rang-Blatt bleibt
      for (const [name, opt] of [DEV[0], DEV[3]]) { const d = await dev(D, name + ' Seiten', opt, '/', { langs: ['de-DE'], ls: voll }), sicht = async (c, want) => { await d.p.evaluate(c => { (0, eval)(c); }, c); await d.p.waitForTimeout(250); ok((await lies(d.p)).on === want, d.who + ': ' + c + ' Umschalter ' + !want); };
        for (const c of ['count(PAT.imp)', "findSub('zig','s')", 'recogNormal()', "sub('imp')", "progn(null,'leicht')", "progn(null,'schwer')", "blitz('easy')", 'daily()', "quizStart('Grundbegriffe & Fibonacci')", 'ownChart()', 'marathon()', 'modes()', 'learn()', 'community()']) { await sicht(c, false); if (c === 'marathon()') { await d.p.locator('#menu').click(); await d.p.waitForTimeout(250); ok((await lies(d.p)).on, d.who + ': nach dem Marathon Umschalter fehlt'); } if (/count|own|blitz|mara/.test(c)) await sicht('home()', true); }
        await sicht('home()', true); await d.p.evaluate(() => rkOpen()); const n = d.p.locator('.sprsw [data-lang="en"]'); await n.scrollIntoViewIfNeeded(); const nav = d.p.waitForEvent('load'); if (d.touch) await n.tap(); else await n.click(); await nav; await bereit(d.p); ok((await lies(d.p)).l === 'en', d.who + ': Sprachwahl im Rang-Blatt'); await d.ctx.close(); } }
  } catch (e) { ok(false, 'Abbruch ' + e.stack.split('\n').slice(0, 5).join(' ')); }
  ok(!errs.length, 'Fehler auf der Seite: ' + [...new Set(errs)].slice(0, 5).join(' | '));
  await browser.close(); server.close(); console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
})();
