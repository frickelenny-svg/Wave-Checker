// Test „Gerade online nur bei Nutzung“ und „Herkunft über eigene Links ?von=…“ (24.12.2026, Lenny). Supabase-Attrappe auf PGlite mit dem echten schema.sql.
// TEIL=db: stat_ping nimmt nur bekannte Links, höchstens 1 je Aufruf; admin_stats → von (Tag, 7, 30 Tage); Liste im Browser = Liste auf dem Server.
// TEIL=online (Handy, PC): Abmelden nach verborgenem Tab bzw. ohne Eingabe, wieder an bei Rückkehr/Eingabe, zwei Tabs, „nicht zählen“, Wiederverbinden.
// TEIL=herkunft (Handy, iPad, PC): neues Gerät mit ?von=x-post sieht die Einstufungsfrage und zählt (Gast, Runde, Verweildauer, Einstufung) wie ohne Zusatz;
//   Neuladen, zweite Runde, unbekannter Wert, andere Parameter und #Anker, /en/, ?lang=, nie sichtbar, Bot, Admin-Gerät, Testmodus, Sendefehler, nichts in localStorage.
// TEIL=kurz (Handy, PC): kurze Adresse /x und /x/ → Startseite als x-profil, Parameter, #Anker, Zurück, ohne JavaScript, Vorschau wie index.html.
// TEIL=seite (Handy, PC): Abschnitt „Herkunft“ mit Zahlen, „Link kopieren“, Englisch, Server ohne neues schema.sql.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/herkunft-online.js   (ohne TEIL: alle; SHOTS=Ordner für Bildschirmfotos)
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), TEIL = process.env.TEIL, will = t => !TEIL || TEIL.split(',').includes(t);
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'lang/en.json'), 'utf8'));
let slow = 0; // Verzögerung der Startseite in ms (Weiterleitung von /en/)
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); const start = p === '/'; if (p.endsWith('/')) p += 'index.html'; else if (p === '/x') p = '/x/index.html'; // wie Vercel: /x ohne Umleitung
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  setTimeout(() => { s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); }, start ? slow : 0); });
const HANDY = ['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], IPAD = ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], PC = ['PC', { viewport: { width: 1366, height: 860 } }];

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0; const errs = [];
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const wait = async (f, ms = 6000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
  const q1of = D => async (sql, a) => (await D.db.query(sql, a || [])).rows;
  const vonOf = async q1 => Object.fromEntries((await q1("select k, sum(n)::int n from public.stat_count where k like 'von%' group by k")).map(r => [r.k, r.n]));
  const admin = async D => { const a = await D.user(false, 'lenny@x.de'); await D.rpc(a, 'community_me'); await D.db.query('update public.profiles set is_admin = true where id = $1', [a]); return a; };

  if (will('db')) try { const D = await makeDb(), q1 = q1of(D), adm = await admin(D), dev = i => 'dev-herkunft-' + i;
    await D.rpc(null, 'stat_ping', { p_dev: dev(1), p_typ: 'h', p_hits: { 'von:x-post': 1, 'von:boese': 1, 'vonr:boese': 1, 'von:': 1, von: 1, 'vonx:x-post': 1, 'von:x-post:a': 1, 'r:count': 2 } });
    await D.rpc(null, 'stat_ping', { p_dev: dev(2), p_typ: 'p', p_hits: { 'von:x-post': 150, 'vonr:x-post': 9, 'von:x-antwort': 1 } });
    await D.rpc(null, 'stat_ping', { p_dev: dev(3), p_typ: 'p', p_off: true }); await D.rpc(null, 'stat_ping', { p_dev: dev(3), p_typ: 'p', p_hits: { 'von:x-profil': 1 } });
    await D.rpc(adm, 'stat_ping', { p_dev: dev(4), p_typ: 'p', p_hits: { 'von:x-profil': 1 } });
    const V = await vonOf(q1); ok(JSON.stringify(Object.entries(V).sort()) === JSON.stringify([['von:x-antwort', 1], ['von:x-post', 2], ['vonr:x-post', 1]]), 'db: Zähler ' + JSON.stringify(V));
    const R = await q1('select dev, runde from public.stat_active order by dev'); ok(R.length === 2 && R[0].runde && !R[1].runde, 'db: vonr setzt „Gast mit Runde“ bzw. Admin gezählt ' + JSON.stringify(R));
    ok((await q1("select n from public.stat_count where k = 'r:count'"))[0].n === 2, 'db: r:count');
    await q1("insert into public.stat_count (day, k, n) values (public._stat_day() - 3, 'von:x-post', 10), (public._stat_day() - 3, 'vonr:x-post', 4), (public._stat_day() - 20, 'von:x-post', 100), (public._stat_day() - 40, 'von:x-post', 1000)");
    const S = plain(await D.rpc(adm, 'admin_stats')), v = p => { const x = S.von[p]['x-post']; return x.b + '/' + x.r; };
    ok(v('d1') === '2/1' && v('d7') === '12/5' && v('d30') === '112/5' && S.von.d1['x-profil'].b === 0, 'db: Zeiträume ' + JSON.stringify(S.von));
    const S3 = plain(await D.rpc(adm, 'admin_stats', { p_day: S.days[S.days.length - 4].d })); ok(S3.von.d1['x-post'].b === 10 && S3.von.d30['x-post'].b === 110, 'db: gewählter Tag ' + JSON.stringify(S3.von));
    const src = fs.readFileSync(path.join(ROOT, 'js/community/erfassung.js'), 'utf8'), L = eval(src.match(/NSVON=(\[\[.*?\]\])/)[1]).map(x => x[0]);
    ok(JSON.stringify(L) === JSON.stringify((await q1('select public._stat_von() v'))[0].v), 'Links im Browser und auf dem Server verschieden: ' + L);
    ok(L.every(k => /^[a-z0-9-]{1,19}$/.test(k)), 'Link zu lang oder mit falschen Zeichen');
  } catch (e) { ok(false, 'Abbruch db: ' + e.stack.split('\n').slice(0, 3).join(' ')); }

  if (will('online') || will('herkunft') || will('kurz') || will('seite')) {
    const { chromium } = require('playwright'); await new Promise(r => server.listen(0, r)); const URL0 = 'http://localhost:' + server.address().port;
    const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
    // Kontext = Gerät; open = neuer Tab. o.init = Skript vor dem Laden, o.fail = {n}: so viele stat_ping schlagen fehl, o.pres = Map Schlüssel → Set der Tabs
    const dev = async (D, opt, who, o = {}) => { const ctx = await browser.newContext(opt), log = []; let n = 0;
      await ctx.route(u => !u.toString().startsWith(URL0), r => r.abort());
      const open = async (url, app = true) => { const page = await ctx.newPage(), tab = ++n; page.on('pageerror', e => errs.push(who + ': ' + e.message));
        page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource|ERR_/.test(m.text())) errs.push(who + ': ' + m.text()); });
        await attach(page, D, new Map(), log);
        await page.exposeFunction('__pres', (op, k) => { const P = o.pres; if (!P) return []; if (!P.has(k)) P.set(k, new Set()); if (op === 'track') P.get(k).add(tab); if (op === 'untrack') P.get(k).delete(tab); return [...P].filter(x => x[1].size).map(x => x[0]); });
        await page.addInitScript(s => { if (s.nstest) window.NS_TEST = 1; window.EIN_TEST = 1; if (s.init) eval(s.init); const sb = window.CM_FAKE_SB; if (!sb) return;
          sb.channel = (name, c) => { const key = c.config.presence.key, cb = []; let st = {}; const pull = async () => { const L = await window.__pres('list'); st = {}; L.forEach(k => st[k] = [{}]); cb.forEach(f => f()); };
            return { on: (t, f, g) => cb.push(g), subscribe: f => { window.__sub = f; setTimeout(() => f('SUBSCRIBED'), 20); setInterval(pull, 200); }, track: async () => { window.__tr = (window.__tr || 0) + 1; await window.__pres('track', key); return 'ok'; },
              untrack: async () => { await window.__pres('untrack', key); return 'ok'; }, presenceState: () => st }; }; }, { nstest: o.nstest !== false, init: o.init });
        await page.goto(URL0 + (url || '/')); if (app) await page.waitForFunction(() => typeof nsStart === 'function' && typeof TUTS === 'function' && document.querySelector('#view').children.length); return page; };
      return { ctx, open, who, log, touch: !!opt.hasTouch }; };
    const tap = async (d, p, sel) => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); if (sel === '#nxt') await p.waitForTimeout(600); if (d.touch) await l.tap(); else await l.click(); };
    const vis = (p, v) => p.evaluate(x => { window.__v = x; Object.defineProperty(document, 'visibilityState', { get: () => window.__v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    const jobs = [], job = (name, f) => jobs.push(f().catch(e => ok(false, 'Abbruch ' + name + ': ' + e.stack.split('\n').slice(0, 4).join(' '))));

    // ---------------- Gerade online
    if (will('online')) for (const [name, opt] of [HANDY, PC]) job('online ' + name, async () => { const D = await makeDb(), pres = new Map(), d = await dev(D, opt, name + ' online', { pres, init: "localStorage.setItem('waveChecker.guide','1')" });
      const on = () => [...pres.values()].filter(x => x.size).length, tabs = () => [...pres.values()].reduce((s, x) => s + x.size, 0);
      const p = await d.open(); ok(await wait(() => on() === 1), name + ': nach dem Laden nicht online');
      ok(await p.evaluate(() => NSO.hid === 6e4 && NSO.idle === 3e5), name + ': Grenzen nicht 1 min / 5 min');
      const grenzen = (q, hid, idle) => q.evaluate(([h, i]) => { NSO.hid = h; NSO.idle = i; NSO.act = Date.now(); nsOnSync(); }, [hid, idle]);
      const input = q => d.touch ? q.touchscreen.tap(5, 400) : q.keyboard.press('Shift');
      // verborgen: erst nach der Frist abgemeldet, zurück im Tab sofort wieder an
      await grenzen(p, 1200, 60000); await vis(p, 'hidden'); await p.waitForTimeout(500); ok(on() === 1, name + ': kurz verborgen schon abgemeldet');
      ok(await wait(() => on() === 0, 3000), name + ': verborgener Tab bleibt online'); await vis(p, 'visible'); ok(await wait(() => on() === 1, 1500), name + ': zurück im Tab nicht wieder online');
      // kurz weg und wieder da: bleibt an, kein zweites Anmelden
      const n0 = await p.evaluate(() => window.__tr); await vis(p, 'hidden'); await p.waitForTimeout(300); await vis(p, 'visible'); await p.waitForTimeout(1500); ok(on() === 1 && await p.evaluate(() => window.__tr) === n0, name + ': kurzer Wechsel meldet ab bzw. neu an');
      // ohne Eingabe: abgemeldet; Eingabe hält online bzw. meldet wieder an
      await grenzen(p, 60000, 1500); for (let i = 0; i < 4; i++) { await p.waitForTimeout(600); await input(p); } ok(on() === 1, name + ': trotz Eingaben abgemeldet');
      ok(await wait(() => on() === 0, 4000), name + ': ohne Eingabe weiter online'); await input(p); ok(await wait(() => on() === 1, 1500), name + ': Eingabe meldet nicht wieder an');
      // zweiter Tab desselben Geräts: online, solange einer genutzt wird
      await grenzen(p, 800, 60000); const p2 = await d.open(); ok(await wait(() => tabs() === 2), name + ': zweiter Tab'); ok(on() === 1, name + ': zwei Tabs zählen doppelt');
      await vis(p, 'hidden'); ok(await wait(() => tabs() === 1, 3000) && on() === 1, name + ': ein genutzter Tab reicht nicht');
      await grenzen(p2, 800, 60000); await vis(p2, 'hidden'); ok(await wait(() => on() === 0, 3000), name + ': beide Tabs verborgen, weiter online');
      // Wiederverbinden: ungenutzt bleibt ab, genutzt meldet sich neu an
      await p.evaluate(() => { __sub('CHANNEL_ERROR'); __sub('SUBSCRIBED'); }); await p.waitForTimeout(300); ok(on() === 0, name + ': Wiederverbinden meldet ungenutzten Tab an');
      await vis(p, 'visible'); ok(await wait(() => on() === 1), name + ': wieder sichtbar'); pres.clear(); await p.evaluate(() => { __sub('CHANNEL_ERROR'); __sub('SUBSCRIBED'); }); ok(await wait(() => on() === 1, 1500), name + ': nach dem Wiederverbinden nicht angemeldet');
      // „nicht zählen“: ab, Eingaben ändern nichts, zuhören geht weiter
      await p.evaluate(() => nsOffSet('1')); ok(await wait(() => on() === 0, 1500), name + ': „nicht zählen“ bleibt online'); await input(p); await vis(p, 'hidden'); await vis(p, 'visible'); await p.waitForTimeout(300); ok(on() === 0, name + ': „nicht zählen“ meldet sich an');
      pres.set('fremd', new Set([1])); ok(await wait(() => p.evaluate(() => NS.online === 1), 1500), name + ': hört nicht mehr zu'); await d.ctx.close();
      // nie sichtbar: nicht online
      const h = await dev(D, opt, name + ' verborgen', { pres: new Map([['x', new Set()]]), init: "Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true})" }), hp = await h.open(); await hp.waitForTimeout(2000);
      ok(!await hp.evaluate(() => window.__tr), name + ': nie sichtbar, trotzdem online'); await h.ctx.close(); });

    // ---------------- Herkunft: gleiches Verhalten wie ohne Zusatz
    // ein neues Gerät: Frage, Antwort B, eine Runde, „Nächster Chart“, zweite Runde; Ergebnis = alles, was der Server und das Gerät davon behalten
    const lauf = async (opt, who, url) => { const D = await makeDb(), q1 = q1of(D), d = await dev(D, opt, who), p = await d.open(url), r = {};
      r.frage = await p.evaluate(() => !!document.querySelector('#view .einq') && document.querySelectorAll('.einq .einl').length); r.adr = p.url().slice(URL0.length);
      if (!r.frage) { await d.ctx.close(); return r; }
      await p.waitForTimeout(1900); r.von1 = await vonOf(q1);
      await tap(d, p, '[data-ein="B"]'); await p.waitForSelector('.rgk [data-k]'); const key = await p.evaluate(() => TUTCTX.data.P.key);
      await tap(d, p, '.rgk [data-k="' + key + '"]'); await tap(d, p, '#go'); await tap(d, p, '#nxt'); await p.waitForSelector('.eind .einn');
      await p.evaluate(async () => { await nsSend(); await nsVisTick(); await nsVisSend(); }); r.von2 = await vonOf(q1);
      await p.evaluate(async () => { recogNormal(); count(PAT.imp); await nsSend(); }); r.ls = await p.evaluate(() => JSON.stringify({ ...localStorage }).includes('x-p')); r.ein = await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('waveChecker.einstieg')); delete o.at; return o; });
      await p.reload(); await p.waitForTimeout(2200); await p.evaluate(async () => { count(PAT.imp); await nsSend(); }); r.von3 = await vonOf(q1);
      r.gast = (await q1('select konto, runde, typ from public.stat_active')); r.cnt = Object.fromEntries((await q1("select k, n from public.stat_count where k not like 'von%' order by k")).map(x => [x.k, x.n]));
      const V = await q1('select * from public.stat_visit'); r.vis = V.map(v => ({ konto: v.konto, ok: v.secs >= 2 && v.secs < 60, areas: Object.keys(v.areas).sort() })); r.spalten = JSON.stringify([V, await q1('select * from public.stat_active')]).includes('x-post');
      r.pings = d.log.filter(x => x.n === 'stat_ping').length; await d.ctx.close(); return r; };
    if (will('herkunft')) for (const [name, opt] of [HANDY, IPAD, PC]) { job('herkunft ' + name, async () => {
      const [o, v] = await Promise.all([lauf(opt, name + ' ohne', '/'), lauf(opt, name + ' von', '/?von=x-post')]);
      ok(o.frage === 4 && v.frage === 4, name + ': Einstufungsfrage ohne/mit ?von ' + o.frage + '/' + v.frage); ok(v.adr === '/', name + ': Adresse ' + v.adr);
      for (const k of ['gast', 'cnt', 'vis', 'ein']) ok(JSON.stringify(o[k]) === JSON.stringify(v[k]), name + ': ' + k + ' anders als ohne Zusatz ' + JSON.stringify(o[k]) + ' / ' + JSON.stringify(v[k]));
      ok(v.gast.length === 1 && v.gast[0].runde && !v.gast[0].konto && v.vis.length === 1 && v.vis[0].ok && v.cnt['ein:q'] === 1 && v.cnt['ein:b'] === 1 && v.cnt['r:recog'] === 2 && v.cnt['r:count'] === 2, name + ': Gast, Runde, Verweildauer ' + JSON.stringify([v.gast, v.vis, v.cnt]));
      ok(JSON.stringify(o.von3) === '{}', name + ': ohne Zusatz Herkunft gezählt'); ok(JSON.stringify(v.von1) === '{"von:x-post":1}', name + ': Besuch ' + JSON.stringify(v.von1));
      const zwei = x => x['von:x-post'] === 1 && x['vonr:x-post'] === 1 && Object.keys(x).length === 2; ok(zwei(v.von2), name + ': erste Runde ' + JSON.stringify(v.von2)); ok(zwei(v.von3), name + ': Neuladen bzw. zweite Runde zählt erneut ' + JSON.stringify(v.von3));
      ok(!v.ls && !v.spalten, name + ': Herkunft in localStorage bzw. bei Gerät/Besuch gespeichert'); }); }
    if (will('herkunft')) job('herkunft Adressen', async () => { const D = await makeDb(), q1 = q1of(D);
      const adr = async (url, want, frage, k, o) => { const d = await dev(D, HANDY[1], url, o), p = await d.open(url); await p.waitForFunction(() => location.pathname === '/');
        const r = await p.evaluate(() => ({ a: location.pathname + location.search + location.hash, f: !!document.querySelector('#view .einq'), v: JSON.parse(sessionStorage.getItem('waveChecker.von') || '{}').k || null, l: LANG }));
        ok(r.a === want, url + ': Adresse ' + r.a + ' statt ' + want); ok(r.f === frage, url + ': Frage ' + r.f); ok(r.v === k, url + ': gemerkt ' + r.v); return { d, p, r }; };
      const zu = async x => { await x.d.ctx.close(); return x.r; };
      await zu(await adr('/?von=boese', '/', true, null)); await zu(await adr('/?von=', '/', true, null)); await zu(await adr('/?von=X-POST%3Cb%3E', '/', true, null));
      ok((await zu(await adr('/?lang=en&von=x-profil', '/?lang=en', true, 'x-profil'))).l === 'en', '?lang=en&von: nicht Englisch'); ok((await zu(await adr('/?von=x-profil&lang=en', '/?lang=en', true, 'x-profil'))).l === 'en', '?von&lang=en: nicht Englisch');
      await zu(await adr('/?a=1%202&von=x-antwort&b#impressum', '/?a=1%202&b#impressum', false, 'x-antwort')); await zu(await adr('/?vonwo=x-post', '/?vonwo=x-post', false, null));
      for (const ms of [0, 1200]) { slow = ms; await zu(await adr('/en/?von=x-post', '/', true, 'x-post')); ok((await zu(await adr('/en/?von=x-post&lang=en', '/?lang=en', true, 'x-post'))).l === 'en', '/en/?lang=en'); } slow = 0;
      // zweiter Link im selben Tab: der erste gilt
      { const x = await adr('/?von=x-post', '/', true, 'x-post'); await x.p.goto(URL0 + '/?von=x-antwort'); ok(await x.p.evaluate(() => nsVonLoad().k) === 'x-post', 'zweiter Link überschreibt den ersten'); await zu(x); }
      // Testmodus und Bots: nichts gemerkt (NS_ON aus), Adresse trotzdem sauber
      await zu(await adr('/?von=x-post', '/', true, null, { nstest: false }));
      { const x = await adr('/?von=x-post', '/', true, null, { init: "sessionStorage.setItem('wcTest',JSON.stringify({m:'neu',tok:'00000000-0000-0000-0000-000000000000',uid:'x'}))" }); ok(await x.p.evaluate(() => TM.on && !NS_ON()), 'Testmodus läuft nicht'); await zu(x); }
      const vor = await vonOf(q1);
      // nie sichtbar: nichts gezählt, sichtbar geworden: gezählt; Sendefehler: beim nächsten Mal nachgeholt, nicht doppelt
      { const x = await adr('/?von=x-antwort', '/', true, 'x-antwort', { init: "window.__v='hidden';Object.defineProperty(document,'visibilityState',{get:()=>window.__v,configurable:true})" }); await x.p.waitForTimeout(1900); await x.p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); await x.p.waitForTimeout(200);
        ok(JSON.stringify(await vonOf(q1)) === JSON.stringify(vor), 'nie sichtbar, trotzdem Herkunft gezählt');
        await x.p.evaluate(() => { const r = CM_FAKE_SB.rpc; CM_FAKE_SB.rpc = (n, a) => n === 'stat_ping' && !window.__f ? (window.__f = 1, Promise.resolve({ data: null, error: { message: 'kaputt' } })) : r.call(CM_FAKE_SB, n, a); }); await vis(x.p, 'visible');
        ok(await wait(() => x.p.evaluate(() => window.__f && nsVonW().length === 1), 4000), 'Sendefehler: Zähler verloren'); await x.p.evaluate(async () => { await nsSend(); await nsSend(); }); ok((await vonOf(q1))['von:x-antwort'] === (vor['von:x-antwort'] || 0) + 1, 'Sendefehler: nicht genau einmal nachgeholt'); await zu(x); }
      // sofort wieder zu (unter 1,5 s): Gast und Besuch über den Link zählen beim Verlassen. Admin-Gerät: nichts
      { const v0 = (await vonOf(q1))['von:x-profil'] || 0, x = await adr('/?von=x-profil', '/', true, 'x-profil'); await x.p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); ok(await wait(async () => (await vonOf(q1))['von:x-profil'] === v0 + 1, 3000), 'schnell geschlossen: Besuch fehlt'); await zu(x);
        const v1 = await vonOf(q1), y = await adr('/?von=x-profil', '/', false, 'x-profil', { init: "localStorage.setItem('waveChecker.statOff','1')" }); await y.p.waitForTimeout(2000); await y.p.evaluate(async () => { count(PAT.imp); await nsSend(); }); ok(JSON.stringify(await vonOf(q1)) === JSON.stringify(v1), 'Admin-Gerät zählt bei der Herkunft'); await zu(y); }
      // Marathon-Runde zählt auch
      { const v0 = (await vonOf(q1))['vonr:x-antwort'] || 0, x = await adr('/?von=x-antwort', '/', true, 'x-antwort'); await x.p.evaluate(async () => { document.body.classList.add('tut-on'); nsHit('r:count'); document.body.classList.remove('tut-on'); }); ok(await x.p.evaluate(() => !nsVonLoad().vonr), 'Übungsrunde zählt als Runde');
        await x.p.evaluate(async () => { nsHit('chart'); if (nsVonLoad().vonr) throw new Error('Chart zählt als Runde'); nsHit('r:marathon'); await nsSend(); }); ok((await vonOf(q1))['vonr:x-antwort'] === v0 + 1, 'Marathon-Runde fehlt'); await zu(x); } });

    // ---------------- Kurze Adresse /x
    if (will('kurz')) { const kopf = f => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); return [s.match(/<title>.*<\/title>/)[0], ...s.match(/<meta (name="(description|twitter:card)"|property="og:)[^>]*>/g)].join('\n'); };
      const xs = fs.readFileSync(path.join(ROOT, 'x/index.html'), 'utf8'); ok(kopf('x/index.html') === kopf('index.html'), '/x: Vorschau anders als die Startseite'); ok(/<link rel="canonical" href="https:\/\/elliott-wellen-checker\.vercel\.app\/">/.test(xs), '/x: Canonical'); }
    if (will('kurz')) for (const [name, opt] of [HANDY, PC]) job('kurz ' + name, async () => { const D = await makeDb(), q1 = q1of(D); let n = 0;
      const geh = async (url, want, frage) => { const d = await dev(D, opt, name + ' ' + url), s = await d.open(url); await s.waitForFunction(() => location.pathname === '/' && typeof TUTS === 'function' && !location.search.includes('von='));
        const r = await s.evaluate(() => ({ a: location.pathname + location.search + location.hash, f: !!document.querySelector('#view .einq'), k: (nsVonLoad() || {}).k, l: LANG, h: history.length }));
        ok(r.a === want && r.f === frage && r.k === 'x-profil', name + ' ' + url + ': ' + JSON.stringify(r)); await s.waitForTimeout(1900); n++;
        ok(JSON.stringify(await vonOf(q1)) === JSON.stringify({ 'von:x-profil': n }), name + ' ' + url + ': nicht genau ein Besuch ' + JSON.stringify(await vonOf(q1))); return { d, s, r }; };
      { const x = await geh('/x', '/', true); ok(x.r.l === 'de', name + ': /x nicht Deutsch'); await x.s.reload(); await x.s.waitForTimeout(1900); ok((await vonOf(q1))['von:x-profil'] === 1, name + ': Neuladen zählt erneut'); await x.d.ctx.close(); }
      await (await geh('/x/', '/', true)).d.ctx.close();
      { const x = await geh('/x?lang=en', '/?lang=en', true); ok(x.r.l === 'en', name + ': /x?lang=en nicht Englisch'); await x.d.ctx.close(); }
      await (await geh('/x/?a=1%202&von=x-post&b#impressum', '/?a=1%202&b#impressum', false)).d.ctx.close();
      // keine Zurück-Falle: von einer anderen Seite kommend führt „Zurück“ dorthin
      { const d = await dev(D, opt, name + ' zurück'), p = await d.open('/lang/de.json', false); await p.evaluate(u => { location.href = u; }, URL0 + '/x'); await p.waitForFunction(() => location.pathname === '/' && typeof TUTS === 'function'); await p.goBack(); ok(p.url() === URL0 + '/lang/de.json', name + ': Zurück führt zu ' + p.url()); await d.ctx.close(); }
      // ohne JavaScript
      { const c = await browser.newContext({ ...opt, javaScriptEnabled: false }), p = await c.newPage(); await p.goto(URL0 + '/x'); ok(await wait(() => p.url() === URL0 + '/?von=x-profil'), name + ': ohne JavaScript ' + p.url()); await c.close(); } });

    // ---------------- Seite „Statistik“
    // Handy und PC laufen gleichzeitig im selben Browser und teilen sich die Zwischenablage: Kopieren und Auslesen nacheinander (27.12.2026)
    let ablage = Promise.resolve(); const kopiert = (d, p, sel) => ablage = ablage.catch(() => {}).then(async () => { await tap(d, p, sel); return p.evaluate(() => navigator.clipboard.readText()); });
    if (will('seite')) for (const [name, opt] of [HANDY, PC]) job('seite ' + name, async () => { const D = await makeDb(), q1 = q1of(D);
      for (const lang of ['de', 'en']) { const d = await dev(D, opt, name + ' ' + lang, { init: "localStorage.setItem('waveChecker.guide','1')" }); await d.ctx.grantPermissions(['clipboard-read', 'clipboard-write']); const p = await d.open('/?lang=' + lang), T = s => lang === 'en' ? EN[s] : s;
        const len = await p.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await D.rpc(len, 'community_me'); await q1('update public.profiles set is_admin = true where id = $1', [len]);
        await q1("insert into public.stat_count (day, k, n) values (public._stat_day(), 'von:x-post', 8), (public._stat_day(), 'vonr:x-post', 2), (public._stat_day() - 5, 'von:x-post', 12) on conflict do nothing");
        await p.evaluate(() => statistik()); await p.waitForSelector('#nsvon table', { timeout: 8000 });
        const s = await p.evaluate(() => ({ h: document.querySelector('#nsvon h2').textContent, tx: document.querySelector('#nsvon').innerText, on: document.querySelector('#nson').nextElementSibling.textContent, n: document.querySelectorAll('#nsvon [data-von]').length,
          r: [...document.querySelectorAll('#nsvon [data-von="x-post"] tbody tr')].map(r => [...r.querySelectorAll('td')].map(x => x.textContent).join('|')), leer: document.querySelector('#nsvon [data-von="x-profil"] tbody tr td:last-child').textContent,
          w: document.documentElement.scrollWidth - innerWidth, tw: [...document.querySelectorAll('#nsvon table')].some(t => t.scrollWidth > t.parentElement.clientWidth + 1), bh: document.querySelector('#nsvon .pill').getBoundingClientRect().height }));
        ok(s.h === T('Herkunft') && s.n === 3 && s.on === T('nutzen die Seite gerade') && s.tx.includes(T('Gezählt werden nur Besuche über diese Links, nicht alle Besuche.')), name + ' ' + lang + ': Texte ' + JSON.stringify(s));
        ok(JSON.stringify(s.r) === JSON.stringify(['8|2|25 %', '20|2|10 %', '20|2|10 %']) && s.leer === '–', name + ' ' + lang + ': Zahlen ' + JSON.stringify(s.r)); ok(s.w <= 0 && !s.tw && s.bh >= 40, name + ' ' + lang + ': Breite/Knopf ' + JSON.stringify([s.w, s.tw, s.bh]));
        if (lang === 'en') ok(!/[äöüß]|Beitrag|Antwort|Besuch/.test(s.tx), name + ': Deutsch im englischen Abschnitt: ' + s.tx);
        const c = await kopiert(d, p, '#nsvon [data-von="x-post"] .pill'); ok(c === URL0 + (lang === 'en' ? '/en/' : '/') + '?von=x-post', name + ' ' + lang + ': kopiert ' + c);
        const kx = await kopiert(d, p, '#nsvon [data-von="x-profil"] .pill'), sx = await p.evaluate(() => [...document.querySelectorAll('#nsvon .nsvn .nsnote')].map(x => x.textContent.replace(location.host, '')));
        const v = lang === 'en' ? '/en/' : '/'; ok(kx === URL0 + '/x' && JSON.stringify(sx) === JSON.stringify(['/x', v + '?von=x-post', v + '?von=x-antwort']), name + ' ' + lang + ': kurze Adresse ' + kx + ' ' + JSON.stringify(sx));
        ok((await p.evaluate(() => document.querySelector('#toast').textContent)).includes(T('Link kopiert.')), name + ' ' + lang + ': Meldung');
        if (process.env.SHOTS) { await p.waitForTimeout(300); await p.locator('#nsvon').screenshot({ path: path.join(process.env.SHOTS, 'herkunft-' + name + '-' + lang + '.png') }); }
        // Server ohne neues schema.sql: Hinweis und Links, sonst alles wie immer
        await p.evaluate(() => { delete NSS.d.von; cmRender(); }); ok(await p.evaluate(() => !document.querySelector('#nsvon table') && document.querySelectorAll('#nsvon .pill').length === 3 && !!document.querySelector('#nsfirst')), name + ' ' + lang + ': ohne neues Schema');
        await d.ctx.close(); } });
    await Promise.all(jobs); ok(!errs.length, 'Konsole: ' + errs.slice(0, 6).join(' | ')); await browser.close(); server.close();
  }
  console.log((TEIL ? TEIL + ': ' : '') + (bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
