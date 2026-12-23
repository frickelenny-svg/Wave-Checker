// Test „Erster Besuch“ im Browser (20.12.2026, Lenny): Handy 390 px (Touch) und PC (Maus), Supabase-Attrappe auf PGlite mit dem echten schema.sql
// (tests/community/browser.js) und der echten Edge Function supabase/functions/marathon/index.ts.
// Je neuem Gerät (neuer Browser-Kontext = privates Fenster) mit echten Tipps:
//  - Frage „Wie gut kennst du Elliott-Wellen?“ mit 4 Karten und „Erst mal umschauen“, keine Einführung von selbst, keine Tab-Leiste
//  - A, B, C, D starten sofort die erste Runde (kein Zwischenschritt), danach die Karte „Stark, erste Runde geschafft!“ mit zwei nächsten Schritten
//  - „umschauen“: reduzierte Startseite ohne Community-Karte, „Teste dein Auge in 30 Sekunden“ startet die kurze Blitz-Runde
//  - zweiter Besuch: reduzierte Startseite mit „Neu für dich“ (Community), vierter Besuch: volle Startseite; „Alle Bereiche anzeigen“
//  - geteilter Link (#impressum, ?community=1): keine Frage; angemeldet (commMe): volle Startseite
//  - Englisch: Frage und Karte übersetzt
//  - Messung (23.12.2026): kurz geöffnet und App gewechselt = Gast und Besuch, Frage einmal je Gerät gezählt; nie sichtbar = nichts gezählt
//  - Statistik: ein:q (Frage angezeigt), ein:a … ein:u gezählt, Gäste mit Runde, Verweildauer (stat_visit), admin_stats.first
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/einstieg.js   (NUR=Handy|PC, PORT für gleichzeitige Läufe; rund 3–4 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8885;
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang/en.json'), 'utf8'));
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const D = await makeDb(), IMG = new Map(), errs = [], q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
  // Edge Function marathon wie in tests/marathon.js
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' };
  const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  const f = async (u, init = {}) => { const url = new URL(u), h = init.headers || {};
    if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
    try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } };
  const fn = async (n, uid, body) => { if (n !== 'marathon') return { status: 404, body: {} };
    const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }), k => ENV[k], f);
    return { status: r.status, body: await r.json() }; };

  // neues Gerät; init = Skript vor dem Laden (z. B. angemeldet)
  const fresh = async (opt, who, init) => { const ctx = await browser.newContext(opt);
    await ctx.route(u => !/^http:\/\/localhost|^https:\/\/fake\.storage/.test(u.toString()), r => r.abort());
    ctx.who = who; ctx.touch = !!opt.hasTouch; ctx.init = init; return ctx; };
  const open = async (ctx, url) => { const page = await ctx.newPage(), who = ctx.who;
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(who + ': ' + m.text()); });
    await attach(page, D, IMG, null, fn);
    await page.addInitScript(s => { window.NS_TEST = 1; window.EIN_TEST = 1; if (s) eval(s); }, ctx.init || '');
    await page.goto('http://localhost:' + PORT + (url || '/')); await page.waitForSelector('#view'); await page.waitForTimeout(400);
    return { ctx, page, touch: ctx.touch, who }; };
  const tap = async (d, sel) => { if (sel === '#nxt') await d.page.waitForTimeout(600); const l = d.page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 10000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await d.page.waitForTimeout(80);
    const b = await l.boundingBox(); if (!b) throw new Error(d.who + ': ' + sel + ' nicht sichtbar'); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(200); };
  const has = (d, sel) => d.page.evaluate(s => { const e = document.querySelector(s); return !!(e && e.offsetParent); }, sel);
  const until = async (d, f, ms = 15000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await d.page.waitForTimeout(150); } return false; };
  // Frage prüfen (Sprache lang)
  const frage = async (d, lang) => { const s = await d.page.evaluate(() => ({ q: !!document.querySelector('#view .einq'), n: document.querySelectorAll('.einq .einl').length,
    u: !!document.querySelector('.einq [data-ein="u"]'), h: (document.querySelector('.einh') || {}).textContent, gd: !!document.querySelector('.gd'),
    tabs: (() => { const t = document.querySelector('#tabs'); return !!(t && t.offsetParent); })(), x: [...document.querySelectorAll('.einl')].map(b => b.getBoundingClientRect().height) }));
    ok(s.q && s.n === 4 && s.u, d.who + ': Frage fehlt ' + JSON.stringify(s));
    ok(s.h === (lang === 'en' ? EN['Wie gut kennst du Elliott-Wellen?'] : 'Wie gut kennst du Elliott-Wellen?'), d.who + ': Überschrift ' + s.h);
    ok(!s.gd, d.who + ': Einführung startet von selbst'); ok(!s.tabs, d.who + ': Tab-Leiste auf der Frage'); ok(s.x.every(h => h >= 44), d.who + ': Karten unter 44 px'); };
  // Karte nach der ersten Runde
  const karte = async (d, first, lang) => { ok(await until(d, () => has(d, '.eind .einn'), 20000), d.who + ': Karte „erste Runde geschafft“ fehlt'); if (!await has(d, '.eind')) return;
    const s = await d.page.evaluate(() => ({ h: document.querySelector('.eind .einh').textContent, n: [...document.querySelectorAll('.eind .einn b')].map(b => b.textContent),
      acc: !!document.querySelector('#einacc'), hm: !!document.querySelector('#einhm'), r1: JSON.parse(localStorage.getItem('waveChecker.einstieg') || '{}').r1 }));
    ok(s.h === (lang === 'en' ? EN['Stark, erste Runde geschafft!'] : 'Stark, erste Runde geschafft!'), d.who + ': Titel ' + s.h);
    ok(s.n.length === 2 && s.n[0] === (lang === 'en' ? EN[first] : first), d.who + ': nächste Schritte ' + JSON.stringify(s.n));
    ok(s.acc && s.hm && s.r1 === 1, d.who + ': Konto-Hinweis/Startseite/gemerkt ' + JSON.stringify(s)); };
  const blitzBis = async d => until(d, async () => { if (await has(d, '.eind')) return true;
    const b = await d.page.$('[data-bz]:not([disabled])'); if (b) await b.click().catch(() => {}); return false; }, 90000);
  const sent = async d => { await d.page.evaluate(async () => { await nsSend(); await nsVisSend(); }).catch(e => errs.push(d.who + ': senden ' + e.message)); };

  try {
    for (const [name, opt] of DEV) {
      const dt = Date.now();
      // A: Chart durchzählen · Impuls, richtig gezählt, „Nächster Chart“ → Karte
      { const d = await open(await fresh(opt, name + ' A')); await frage(d, 'de'); await tap(d, '[data-ein="A"]');
        ok(await until(d, () => has(d, '#chk'), 5000) && !await has(d, '.einq'), d.who + ': Chart durchzählen startet nicht sofort');
        ok((await d.page.evaluate(() => document.querySelector('.kick, .kicker, h2') && document.body.textContent)).includes('Impuls'), d.who + ': kein Impuls');
        await d.page.evaluate(() => FBREG.set(TUTCTX.data.R.piv)); await tap(d, '#chk'); await tap(d, '#nxt');await karte(d, 'Regeln des Impulses lesen', 'de');
        await sent(d); await tap(d, '#einhm'); ok(await has(d, '.einh0 .einm'), d.who + ': „Zur Startseite“ ohne reduzierte Startseite');
        const k = await d.page.evaluate(() => document.querySelector('.einm .hk').textContent); ok(/Noch nie gemacht/.test(k), d.who + ': Für dich ' + k);
        // angemeldet → volle Startseite
        await d.page.evaluate(() => { localStorage.setItem('waveChecker.commMe', JSON.stringify({ id: 'x1', h: 'test' })); home(); });
        ok(!await has(d, '.einh0') && !await has(d, '.einq'), d.who + ': angemeldet trotzdem reduzierte Startseite'); await d.ctx.close(); }
      // B: Muster erkennen · Einsteiger
      { const d = await open(await fresh(opt, name + ' B')); await frage(d, 'de'); await tap(d, '[data-ein="B"]');
        ok(await until(d, () => has(d, '.rgk [data-k]'), 5000), d.who + ': Muster erkennen startet nicht sofort');
        const s = await d.page.evaluate(() => ({ k: document.querySelector('#view .kick').textContent, n: document.querySelectorAll('.rgk [data-k]').length, key: TUTCTX.data.P.key }));
        ok(s.k === 'Muster erkennen · Einsteiger' && s.n === 5, d.who + ': Einsteiger ' + JSON.stringify(s));
        await tap(d, '.rgk [data-k="' + s.key + '"]'); await tap(d, '#go'); await tap(d, '#nxt'); await karte(d, 'Fehler finden · Leicht', 'de'); await sent(d); await d.ctx.close(); }
      // C: kurze Blitz-Runde Mittel
      { const d = await open(await fresh(opt, name + ' C')); await frage(d, 'de'); await tap(d, '[data-ein="C"]');
        ok(await until(d, () => has(d, '#bz'), 5000), d.who + ': Blitz startet nicht sofort');
        const k = await d.page.evaluate(() => document.querySelector('.bzhead .kick').textContent); ok(/Mittel/.test(k) && /\/5\b/.test(k), d.who + ': Blitz ' + k);
        await blitzBis(d); await karte(d, 'Eigenen Chart prüfen', 'de'); await sent(d); await d.ctx.close(); }
      // D: EW-Marathon, gleich die erste Runde; Etappe 1 überspringen → Karte
      { const d = await open(await fresh(opt, name + ' D')); await frage(d, 'de'); await tap(d, '[data-ein="D"]');
        ok(await until(d, () => d.page.evaluate(() => EWM.on && !!document.querySelector('#view .chart') && !!document.querySelector('#idk')), 10000), d.who + ': Marathon-Runde startet nicht sofort');
        ok(await until(d, async () => { if (await has(d, '.eind')) return true; const b = await d.page.$('#idk:not([disabled])'); if (b && await b.isVisible()) await b.click().catch(() => {}); return false; }, 60000), d.who + ': Etappe 1 nicht beendet');
        await karte(d, 'Marathon weiterspielen', 'de'); await sent(d); await tap(d, '.eind .einn.on');
        ok(await until(d, () => d.page.evaluate(() => /ETAPPE 2/.test(document.body.textContent)), 8000), d.who + ': „Marathon weiterspielen“ führt nicht zu Etappe 2'); await d.ctx.close(); }
      // umschauen: reduzierte Startseite, kurze Blitz-Runde, weitere Besuche
      { const c = await fresh(opt, name + ' u'), d = await open(c); await frage(d, 'de'); await tap(d, '[data-ein="u"]');
        ok(await has(d, '.einh0 .einm') && !await has(d, '#eincm'), d.who + ': reduzierte Startseite bzw. Community-Karte schon beim 1. Besuch');
        const s = await d.page.evaluate(() => ({ m: document.querySelector('.einmt').textContent, s: document.querySelector('.einst').textContent, t: document.querySelectorAll('.eintl').length,
          all: !!document.querySelector('#einall'), gd: !!document.querySelector('.gd'), bg: !!document.querySelector('.einh0 .hbg svg') }));
        ok(s.m === 'Teste dein Auge in 30 Sekunden' && s.s === 'Chart durchzählen · Impuls' && s.t === 3 && s.all && s.bg, d.who + ': reduzierte Startseite ' + JSON.stringify(s));
        await d.page.waitForTimeout(1500); ok(!await has(d, '.gd'), d.who + ': Einführung startet von selbst');
        await tap(d, '#einmain'); ok(await until(d, () => has(d, '#bz'), 5000), d.who + ': kurze Blitz-Runde startet nicht');
        await blitzBis(d); await karte(d, 'Chart durchzählen · Impuls', 'de'); await sent(d);
        // 2. Besuch (neuer Tab = neue Sitzung): Community-Karte
        const d2 = await open(c); ok(await has(d2, '.einh0') && await has(d2, '#eincm') && !await has(d2, '.einq'), d2.who + ': 2. Besuch ohne Community-Karte');
        await tap(d2, '#einall'); ok(!await has(d2, '.einh0'), d2.who + ': „Alle Bereiche anzeigen“ zeigt nicht die volle Startseite');
        const d3 = await open(c); ok(await has(d3, '.einh0'), d3.who + ': 3. Besuch nicht reduziert');
        const d4 = await open(c); ok(!await has(d4, '.einh0') && !await has(d4, '.einq'), d4.who + ': 4. Besuch noch reduziert'); await c.close(); }
      // geteilter Link: keine Frage
      { const d = await open(await fresh(opt, name + ' Link'), '/#impressum');
        ok(!await has(d, '.einq') && await until(d, () => has(d, '.recht'), 3000), d.who + ': #impressum zeigt die Frage');
        ok(await d.page.evaluate(() => JSON.parse(localStorage.getItem('waveChecker.einstieg')).skip === 1), d.who + ': Link nicht gemerkt');
        const d2 = await open(await fresh(opt, name + ' Link2'), '/?community=1'); ok(!await has(d2, '.einq'), d2.who + ': ?community=1 zeigt die Frage');
        await d.ctx.close(); await d2.ctx.close(); }
      // angemeldet auf neuem Gerät: volle Startseite
      { const d = await open(await fresh(opt, name + ' Konto', "localStorage.setItem('waveChecker.commMe',JSON.stringify({id:'x2',h:'test'}))"));
        ok(!await has(d, '.einq') && !await has(d, '.einh0'), d.who + ': angemeldet bekommt Frage/reduzierte Startseite'); await d.ctx.close(); }
      // Englisch
      { const d = await open(await fresh(opt, name + ' EN'), '/?lang=en'); await frage(d, 'en');
        const tx = await d.page.evaluate(() => document.querySelector('.einq').textContent); ok(!/[äöüß]|\b(und|der|die|mit)\b/.test(tx), d.who + ': Deutsch in der englischen Frage: ' + tx);
        await tap(d, '[data-ein="B"]'); ok(await until(d, () => has(d, '.rgk [data-k]'), 5000), d.who + ': EN Muster erkennen');
        const key = await d.page.evaluate(() => TUTCTX.data.P.key); await tap(d, '.rgk [data-k="' + key + '"]'); await tap(d, '#go'); await tap(d, '#nxt'); await karte(d, 'Fehler finden · Leicht', 'en');
        await sent(d); await d.ctx.close(); }
      // Messung: nach weniger als 5 s die App gewechselt (Tab verborgen); Neuladen zählt die Frage nicht erneut
      { const d = await open(await fresh(opt, name + ' kurz')); await frage(d, 'de'); await d.page.waitForTimeout(1200);
        const id = await d.page.evaluate(() => { NSV.iv && clearInterval(NSV.iv); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return nsVisLoad(); });
        ok(id.s >= 1, d.who + ': Zeit beim Verbergen verloren ' + JSON.stringify(id));
        ok(await until(d, async () => (await q1('select secs from public.stat_visit where id = $1', [id.id])).some(r => r.secs >= 1), 4000), d.who + ': kurzer Besuch fehlt');
        await d.page.reload(); await d.page.waitForTimeout(2500); ok(await has(d, '.einq'), d.who + ': Frage nach dem Neuladen weg'); await d.ctx.close(); }
      // im Hintergrund geladen, nie sichtbar: kein Gast, keine Frage gezählt; sobald sichtbar, zählt beides
      { const d = await open(await fresh(opt, name + ' verborgen', "window.__v='hidden';Object.defineProperty(document,'visibilityState',{get:()=>window.__v,configurable:true})")); await d.page.waitForTimeout(2500);
        const dev = await d.page.evaluate(() => { dispatchEvent(new Event('pagehide')); return nsDev(); }), n = async () => (await q1('select 1 from public.stat_active where dev = $1', [dev])).length;
        await d.page.waitForTimeout(400); ok(await n() === 0 && await d.page.evaluate(() => !nsQ()['ein:q']), d.who + ': nie sichtbar, trotzdem gezählt');
        await d.page.evaluate(() => { window.__v = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
        ok(await until(d, async () => await n() === 1, 5000), d.who + ': sichtbar geworden, aber nicht gezählt'); await d.ctx.close(); }
      console.log(name + ': ' + Math.round((Date.now() - dt) / 1000) + ' s');
    }
    // Statistik
    const n = DEV.length, E = Object.fromEntries((await q1("select k, sum(n)::int n from public.stat_count where k like 'ein:%' group by k")).map(r => [r.k, r.n]));
    ok(E['ein:a'] === n && E['ein:b'] === 2 * n && E['ein:c'] === n && E['ein:d'] === n && E['ein:u'] === n && E['ein:q'] === 8 * n, 'Zähler Einstufung ' + JSON.stringify(E));
    const gr = (await q1('select count(*)::int c from public.stat_active where runde and not konto'))[0].c; ok(gr === 6 * n, 'Gäste mit Runde: ' + gr + ' statt ' + 6 * n);
    const V = await q1('select secs, areas, konto from public.stat_visit'); ok(V.length >= 6 * n && V.every(v => v.secs >= 1 && !v.konto), 'Verweildauer: ' + V.length + ' Besuche');
    ok(V.some(v => v.areas['a:modi']) && V.some(v => v.areas['a:mt']), 'Bereiche fehlen: ' + JSON.stringify(V.map(v => Object.keys(v.areas))));
    const adm = await D.user(false, 'lenny@x.de'); await D.rpc(adm, 'community_me'); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const S = plain(await D.rpc(adm, 'admin_stats')); ok(S.first && S.first.ein && S.first.ein.a === n && S.first.gr === 6 * n && S.first.vg && S.first.vg.n >= 6 * n, 'admin_stats.first ' + JSON.stringify(S.first && { ein: S.first.ein, gr: S.first.gr, g: S.first.g, vg: S.first.vg }));
  } catch (e) { bad++; console.log('  ABBRUCH: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  ok(!errs.length, 'Konsole: ' + errs.slice(0, 8).join(' | '));
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
