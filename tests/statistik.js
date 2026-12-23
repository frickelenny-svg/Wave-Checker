// Test Nutzungsstatistik und Admin-Seite „Statistik“ (05.12.2026, Lenny). Supabase-Attrappe auf PGlite mit dem echten schema.sql (tests/community/browser.js),
// Realtime Presence nachgebaut (gemeinsame Liste im Test). Teil 1 ohne Browser: stat_ping (Gast, Konto, ohne Anmeldung, ungültige Werte, nur bekannte Zähler,
// Obergrenze), RLS (nur Admin liest, niemand schreibt direkt), Trigger (Konten, Beiträge, Kommentare), Verdichten nach 90 Tagen, Konto löschen.
// Teil 2 mit Browser: Anna (Konto, PC), Ben (Konto, Handy), Gast (iPad) öffnen die App, spielen Runden (auch eine Übungsrunde, die nicht zählt),
// Neuladen schickt nichts doppelt; Lenny (Admin) öffnet die Statistik über Moderation und Rang-Blatt mit echten Tipps: Kacheln, Linie (30/90, Fadenkreuz),
// Balken (7/30), Geräte, Tabelle; Ben sieht nichts davon; Handy ohne waagerechte Scrollleiste; Datenschutz-Absatz; keine Konsolenfehler.
// Seit 18.12.2026: Admin zählt nicht (Teil 1: Aufräumen, stat_ping, Trigger, Marathon-Gast, Schalter, Tag nach deutscher Zeit; Teil 2: Vermerk nach dem
// Anmelden, Runden angemeldet und abgemeldet zählen nicht, Schalter mit echten Tipps), Runden pro Tag (Tag/Woche/30 Tage, Datum, Tabelle 14 Tage, Marathon).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/statistik.js   (npm i playwright @electric-sql/pglite)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8841;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const PC = { viewport: { width: 1366, height: 800 } }, HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, IPAD = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true };

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map(), q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
  const err = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  const reset = () => D.db.exec('delete from public.stat_active; delete from public.stat_count; delete from public.stat_daily; delete from public.stat_skip');
  // ---------------------------------------------------------------- Teil 1: Datenbank
  try {
    const adm = await D.user(false, 'lenny@x.de'); await D.rpc(adm, 'community_me'); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const kim = await D.user(false, 'kim@x.de'), gast = await D.user(true);
    await reset();
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-ohne-anmeldung', p_typ: 'h', p_hits: { 'r:count': 3, chart: 2, 'r:boese': 4, quatsch: 9, 'r:sub': 'x' } });
    await D.rpc(gast, 'stat_ping', { p_dev: 'dev-gast-0001', p_typ: 't', p_hits: { 'r:count': 999 } });
    await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00001', p_typ: 'p' });
    await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00001', p_typ: 'p' }); // zweimal am Tag: eine Zeile
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); // später angemeldet
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); // danach abgemeldet: Konto bleibt
    const A = await q1('select dev, acct, konto, typ from public.stat_active order by dev');
    ok(A.length === 4, 'stat_active Zeilen ' + A.length);
    const by = Object.fromEntries(A.map(r => [r.dev, r]));
    ok(!by['dev-ohne-anmeldung'].konto && by['dev-ohne-anmeldung'].acct === null, 'ohne Anmeldung als Gast');
    ok(!by['dev-gast-0001'].konto && by['dev-gast-0001'].acct === null, 'Gast (anonyme Anmeldung) ohne Konto-ID');
    ok(by['dev-kim-00001'].konto && by['dev-kim-00001'].acct === kim, 'Konto mit ID');
    ok(by['dev-kim-00002'].konto && by['dev-kim-00002'].acct === kim, 'spätere Anmeldung ergänzt das Konto, Abmelden löscht es nicht');
    const C = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C['r:count'] === 203 && C.chart === 2 && !C['r:boese'] && !C.quatsch && !C['r:sub'], 'Zähler (nur bekannte, höchstens 200 je Aufruf) ' + JSON.stringify(C));
    for (const [a, w] of [[{ p_dev: 'x', p_typ: 'h' }, 'bad_dev'], [{ p_dev: 'Großbuchstaben-1', p_typ: 'h' }, 'bad_dev'], [{ p_dev: 'dev-gut-00001', p_typ: 'x' }, 'bad_typ']])
      ok((await err(() => D.rpc(null, 'stat_ping', a))).includes(w), 'ungültig ' + JSON.stringify(a));
    // Lesen und Schreiben direkt
    for (const t of ['stat_active', 'stat_count', 'stat_daily']) {
      ok((await err(() => D.as(null, tx => tx.query('select * from public.' + t)))) !== '', 'anon liest ' + t);
      ok((await D.as(kim, tx => tx.query('select * from public.' + t))).rows.length === 0, 'Konto liest ' + t);
      ok((await err(() => D.as(kim, tx => tx.query('delete from public.' + t)))) !== '', 'Konto löscht ' + t);
    }
    ok((await D.as(adm, tx => tx.query('select * from public.stat_active'))).rows.length === 4, 'Admin liest stat_active');
    ok((await err(() => D.as(kim, tx => tx.query("insert into public.stat_count (day, k, n) values (current_date, 'chart', 99)")))) !== '', 'Konto schreibt stat_count direkt');
    ok((await err(() => D.rpc(kim, 'admin_stats'))).includes('not_admin'), 'Nicht-Admin: admin_stats');
    ok((await err(() => D.rpc(null, 'admin_stats'))) !== '', 'ohne Anmeldung: admin_stats');
    ok((await err(() => D.rpc(kim, 'stat_rollup'))) !== '', 'Konto: stat_rollup');
    let S = plain(await D.rpc(adm, 'admin_stats'));
    ok(S.active.d1.all === 3 && S.active.d1.acct === 1 && S.active.d1.guest === 2, 'aktiv heute (Kim zählt einmal, zwei Gäste) ' + JSON.stringify(S.active.d1));
    ok(S.days.length === 90 && S.days[89].n === 3 && S.days[89].a === 1 && S.days[89].g === 2, 'Tagesreihe ' + JSON.stringify(S.days[89]));
    ok(S.rounds.d7.count === 203 && S.devices.d30.h === 2 && S.devices.d30.t === 1 && S.devices.d30.p === 1, 'Runden/Geräte ' + JSON.stringify([S.rounds, S.devices]));
    // Trigger: neues Konto, Beitrag, Kommentar (nur Anzahl); Gast-Profil zählt nicht als Konto
    await D.rpc(kim, 'community_me'); await D.rpc(kim, 'profile_set_name', { p_name: 'Kim' });
    await D.grpc(gast, 'post', { p_channel: 'all-crypto', p_name: 'Gast_A', p_title: 'Gast-Titel', p_body: 'x', p_kind: 'text' });
    const pid = await D.rpc(kim, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Kims Titel', p_body: 'x', p_kind: 'text' });
    await D.rpc(kim, 'comment_create', { p_post: pid, p_name: '', p_body: 'Kommentar' });
    const C2 = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C2.konto === 1 && C2.post === 2 && C2.comment === 1, 'Trigger ' + JSON.stringify(C2));
    S = plain(await D.rpc(adm, 'admin_stats'));
    ok(S.weeks.length === 12 && S.weeks[0].konto === 1 && S.weeks[0].post === 2 && S.weeks[0].comment === 1 && S.weeks[0].chart === 2, 'Woche ' + JSON.stringify(S.weeks[0]));
    // Verdichten: Einträge älter als 90 Tage → nur Tageszahlen
    await q1("insert into public.stat_active (day, dev, acct, konto, typ) values (public._stat_day() - 95, 'alt-dev-0001', null, false, 'h'), (public._stat_day() - 95, 'alt-dev-0002', $1, true, 'p'), (public._stat_day() - 89, 'alt-dev-0003', null, false, 't')", [kim]);
    S = plain(await D.rpc(adm, 'admin_stats'));
    const old = await q1('select * from public.stat_active where day < public._stat_day() - 90'), dly = await q1('select * from public.stat_daily');
    ok(!old.length && dly.length === 1 && dly[0].users === 2 && dly[0].accts === 1 && dly[0].guests === 1 && dly[0].h === 1 && dly[0].p === 1, 'Verdichten ' + JSON.stringify(dly));
    ok(S.days[0].n === 1, 'Tag vor 89 Tagen noch roh in der Reihe ' + JSON.stringify(S.days[0]));
    // Konto löschen: Konto-ID weg, „war angemeldet“ bleibt
    await D.rpc(kim, 'account_delete');
    const K = await q1("select acct, konto from public.stat_active where dev = 'dev-kim-00001'");
    ok(K.length === 1 && K[0].acct === null && K[0].konto, 'Konto gelöscht ' + JSON.stringify(K));
    // ---- Admin zählt nicht (18.12.2026): einmaliges Aufräumen, stat_ping, Trigger, Marathon, Schalter, Tag nach deutscher Zeit, Runden je Tag
    await reset(); await q1('delete from public.stat_cleanup'); await q1("update public.stat_meta set t = now() + interval '1 hour' where k = 'admin_aus'");
    const lea = await D.user(false, 'lea@x.de');
    // Altdaten wie vor dem Einspielen: Lenny auf Gerät A heute angemeldet, gestern und vorgestern dort als Gast; Lea normal; drei Beiträge im Zähler, einer von Lenny
    await q1("insert into public.stat_active (day, dev, acct, konto, typ) values (public._stat_day(), 'dev-admin-a', $1, true, 'p'), (public._stat_day() - 1, 'dev-admin-a', null, false, 'p'), " +
      "(public._stat_day() - 2, 'dev-admin-a', null, false, 'p'), (public._stat_day(), 'dev-lea-0001', $2, true, 'h')", [adm, lea]);
    await D.rpc(adm, 'profile_set_name', { p_name: 'Lenny' });
    await D.rpc(adm, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Lennys Beitrag', p_body: 'x', p_kind: 'text' });
    await q1("insert into public.stat_count (day, k, n) values (public._stat_day(), 'post', 3) on conflict (day, k) do update set n = 3");
    S = plain(await D.rpc(adm, 'admin_stats'));
    ok(S.clean && S.clean.rows === 3 && S.clean.devs === 1 && S.clean.post === 1 && S.clean.comment === 0, 'Aufräumen ' + JSON.stringify(S.clean));
    ok((await q1("select n from public.stat_count where k = 'post'"))[0].n === 2, 'Aufräumen: Beitrag des Admins abgezogen');
    ok((await q1("select count(*)::int n from public.stat_active where dev = 'dev-admin-a'"))[0].n === 0, 'Aufräumen: Einträge des Admin-Geräts');
    ok(S.active.d1.all === 1 && S.active.d1.acct === 1 && S.days[89].n === 1 && S.days[88].n === 0, 'Aufräumen: aktiv ohne Admin ' + JSON.stringify([S.active.d1, S.days[88], S.days[89]]));
    const S2 = plain(await D.rpc(adm, 'admin_stats')); ok(JSON.stringify(S2.clean) === JSON.stringify(S.clean), 'Aufräumen läuft nur einmal');
    // stat_ping: Admin angemeldet zählt nie, Admin-Gerät ohne Anmeldung nicht, normales Konto auf dem Admin-Gerät schon
    const p1 = plain(await D.rpc(adm, 'stat_ping', { p_dev: 'dev-admin-b', p_typ: 'h', p_hits: { 'r:count': 4 } }));
    ok(p1.skip && p1.adm, 'Admin-Ping ' + JSON.stringify(p1));
    const p2 = plain(await D.rpc(null, 'stat_ping', { p_dev: 'dev-admin-a', p_typ: 'p', p_hits: { 'r:count': 4 } }));
    ok(p2.skip && p2.dev, 'Admin-Gerät ohne Anmeldung ' + JSON.stringify(p2));
    const ga = await D.user(true); // Gast-Anmeldung auf einem Gerät mit „nicht zählen“
    const p3 = plain(await D.rpc(ga, 'stat_ping', { p_dev: 'dev-admin-c', p_typ: 't', p_off: true, p_hits: { 'r:sub': 2 } }));
    ok(p3.skip && (await q1("select count(*)::int n from public.stat_skip where id in ('dev-admin-c', $1)", [ga]))[0].n === 2, 'p_off merkt Gerät und Gast-Anmeldung ' + JSON.stringify(p3));
    const p4 = plain(await D.rpc(lea, 'stat_ping', { p_dev: 'dev-admin-a', p_typ: 'p', p_off: true, p_hits: { 'r:quiz': 1 } }));
    ok(!p4.skip, 'normales Konto auf dem Admin-Gerät zählt ' + JSON.stringify(p4));
    let C3 = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(!C3['r:count'] && !C3['r:sub'] && C3['r:quiz'] === 1, 'Zähler ohne Admin ' + JSON.stringify(C3));
    ok((await q1("select count(*)::int n from public.stat_active where acct = $1 or dev in ('dev-admin-b', 'dev-admin-c')", [adm]))[0].n === 0, 'keine aktiv-Zeile des Admins');
    // Trigger: Beitrag der Gast-Anmeldung auf dem Admin-Gerät und Kommentar des Admins zählen nicht, Lea zählt
    await D.grpc(ga, 'post', { p_channel: 'all-crypto', p_name: 'Gast_L', p_title: 'Gast auf Admin-Gerät', p_body: 'x', p_kind: 'text' });
    await D.rpc(lea, 'community_me'); await D.rpc(lea, 'profile_set_name', { p_name: 'Lea' });
    const lpid = await D.rpc(lea, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Leas Titel', p_body: 'x', p_kind: 'text' });
    await D.rpc(adm, 'comment_create', { p_post: lpid, p_name: '', p_body: 'Admin-Kommentar' });
    C3 = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C3.post === 3 && !C3.comment, 'Trigger ohne Admin ' + JSON.stringify(C3));
    // Marathon: Gast-Lauf auf dem Admin-Gerät zählt nicht
    await q1('delete from public.marathon_stats');
    const mw = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;
    await D.rpc('service', 'mt_srv_start', { p_uid: ga, p_week: mw, p_guest: true });
    ok((await q1('select count(*)::int n from public.marathon_stats'))[0].n === 0, 'Marathon-Gast-Lauf auf dem Admin-Gerät gezählt');
    // Schalter aus: nur Admin; danach zählt das Gerät ohne Anmeldung wieder
    ok((await err(() => D.rpc(lea, 'stat_skip_off', { p_dev: 'dev-admin-c' }))).includes('not_admin'), 'stat_skip_off ohne Admin');
    await D.rpc(adm, 'stat_skip_off', { p_dev: 'dev-admin-c' });
    ok(!plain(await D.rpc(null, 'stat_ping', { p_dev: 'dev-admin-c', p_typ: 't' })).skip, 'nach dem Ausschalten zählt das Gerät wieder');
    ok((await err(() => D.as(lea, tx => tx.query('select * from public.stat_skip')))) !== '', 'stat_skip lesbar für Konten');
    // Tag nach deutscher Zeit: Wechsel um Mitternacht in Berlin (Winter UTC+1, Sommer UTC+2)
    const dd = (await q1("select public._stat_day_at('2026-12-18 22:59:59+00')::text a, public._stat_day_at('2026-12-18 23:00:00+00')::text b, " +
      "public._stat_day_at('2026-07-01 21:59:59+00')::text c, public._stat_day_at('2026-07-01 22:00:00+00')::text d"))[0];
    ok(dd.a === '2026-12-18' && dd.b === '2026-12-19' && dd.c === '2026-07-01' && dd.d === '2026-07-02', 'Tageswechsel ' + JSON.stringify(dd));
    // Runden je Tag: gewählter Tag, 7 und 30 Tage bis dahin, Tagesreihe mit r
    await q1("insert into public.stat_count (day, k, n) values (public._stat_day() - 3, 'r:count', 4), (public._stat_day() - 3, 'r:marathon', 2), (public._stat_day() - 3, 'r:daily', 1), (public._stat_day() - 10, 'r:count', 6)");
    const d3 = (await q1("select (public._stat_day() - 3)::text d"))[0].d;
    S = plain(await D.rpc(adm, 'admin_stats', { p_day: d3 }));
    ok(S.day === d3 && JSON.stringify(S.rounds.d1) === JSON.stringify({ count: 4, daily: 1, marathon: 2 }) && S.rounds.d7.count === 4 && S.rounds.d30.count === 10, 'Runden am gewählten Tag ' + JSON.stringify(S.rounds));
    ok(S.days[86].r.marathon === 2 && S.days[89].r.quiz === 1 && S.days[79].r.count === 6, 'Tagesreihe mit Runden ' + JSON.stringify([S.days[86], S.days[89]]));
    ok(plain(await D.rpc(adm, 'admin_stats', { p_day: '2020-01-01' })).day === S.days[0].d, 'Datum vor 90 Tagen wird begrenzt');
    await q1('delete from public.marathon_stats');
    await reset();
  } catch (e) { fail('Abbruch Teil 1: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }

  // ---------------------------------------------------------------- Teil 2: Browser
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const errs = [], log = [], PRES = new Set();
  const mk = async (opt, who) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    const byMail = await attach(page, D, IMG, log);
    await page.exposeFunction('__nsPres', (op, k) => { if (op === 'track') PRES.add(k); if (op === 'untrack') PRES.delete(k); return [...PRES]; });
    await page.addInitScript(() => { window.NS_TEST = 1; if (!sessionStorage.getItem('st')) { sessionStorage.setItem('st', '1'); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1');
      // Realtime Presence nachgebaut: track meldet den Schlüssel im Test an, presenceState liefert alle (alle 300 ms abgeglichen)
      const sb = window.CM_FAKE_SB; let st = {}; sb.channel = (name, o) => { const key = o.config.presence.key, cb = [];
        const pull = async () => { const L = await window.__nsPres('list'); const n = {}; L.forEach(k => n[k] = [{}]); if (JSON.stringify(n) !== JSON.stringify(st)) { st = n; cb.forEach(f => f()); } };
        return { on: (t, f, g) => { cb.push(g); return this; }, subscribe: f => { setTimeout(() => f('SUBSCRIBED'), 20); setInterval(pull, 300); },
          track: async () => { await window.__nsPres('track', key); pull(); }, untrack: async () => { await window.__nsPres('untrack', key); pull(); }, presenceState: () => st }; }; });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    return { ctx, page, byMail, touch: !!opt.hasTouch, who }; };
  const tap = async (d, sel) => { const l = d.page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); if (!b) throw new Error('nicht sichtbar: ' + sel);
    const x = b.x + b.width / 2, y = b.y + b.height / 2; if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(250); };
  const rows = () => q1('select dev, acct, konto, typ from public.stat_active');
  const wait = async (f, ms = 6000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  try {
    log.length = 0;
    // Gast auf dem iPad: „aktiv“ ohne Konto, Runden in drei Modi, Übungsrunde zählt nicht
    const G = await mk(IPAD, 'Gast');
    ok(await wait(async () => (await rows()).length === 1), 'Gast: kein aktiv-Eintrag nach dem Laden');
    let R = await rows(); ok(R[0] && R[0].typ === 't' && !R[0].konto && /^[a-z0-9-]{8,40}$/.test(R[0].dev), 'Gast-Zeile ' + JSON.stringify(R[0]));
    const gdev = await G.page.evaluate(() => localStorage.getItem('waveChecker.statDev')); ok(gdev === (R[0] || {}).dev, 'Geräte-Kennung im localStorage');
    await G.page.evaluate(() => { count(PAT.imp); count(PAT.dz); sub('imp'); recogNormal(); });
    await G.page.evaluate(() => { document.body.classList.add('tut-on'); count(PAT.imp); document.body.classList.remove('tut-on'); });
    ok(await G.page.evaluate(() => JSON.stringify(nsQ())) === JSON.stringify({ 'r:count': 2, 'r:sub': 1, 'r:recog': 1 }), 'Gast: gesammelte Zähler ' + await G.page.evaluate(() => JSON.stringify(nsQ())));
    await G.page.evaluate(() => nsSend());
    let C = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C['r:count'] === 2 && C['r:sub'] === 1 && C['r:recog'] === 1, 'Gast: Zähler in der Datenbank ' + JSON.stringify(C));
    ok(await G.page.evaluate(() => !localStorage.getItem('waveChecker.statQ')), 'Gast: Sammelliste nach dem Senden leer');
    // EW-Marathon: Runden der Modi zählen dort nicht als Modus, sondern einmal als r:marathon (ewmPlay)
    ok(await G.page.evaluate(() => { EWM.on = true; EWM.i = 0; count(PAT.imp); const q = JSON.stringify(nsQ()); EWM.on = false; EWM.i = -1; return q; }) === '{}', 'Marathon: Runde zählt als Modus');
    ok(/if\(EWM\.ns!==d\.week\+':'\+i\)\{EWM\.ns=d\.week\+':'\+i;nsHit\('r:marathon'\)\}/.test(fs.readFileSync(path.join(ROOT, 'js/marathon/marathon.js'), 'utf8')), 'Zähler in ewmPlay fehlt');
    await G.page.evaluate(() => { nsHit('r:marathon'); return nsSend(); });
    ok(await G.page.evaluate(() => localStorage.getItem('waveChecker.statOff')) === null, 'Gast hat den Vermerk „nicht zählen“');
    // Neuladen: kein zweiter aktiv-Aufruf am selben Tag
    const n0 = log.filter(x => x.n === 'stat_ping').length; await G.page.reload(); await G.page.waitForSelector('#view'); await G.page.waitForTimeout(2200);
    ok(log.filter(x => x.n === 'stat_ping').length === n0 && (await rows()).length === 1, 'Neuladen schickt erneut');
    // Anna (PC) und Ben (Handy) melden sich an: Zeile mit Konto
    const A = await mk(PC, 'Anna'); await A.page.waitForTimeout(1800); const anna = await A.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' });
    await A.page.evaluate(() => community()); await A.page.waitForSelector('.cmchats', { timeout: 8000 });
    ok(await wait(async () => (await rows()).some(r => r.acct === anna && r.typ === 'p' && r.konto)), 'Anna: Konto-Zeile fehlt ' + JSON.stringify(await rows()));
    const B = await mk(HANDY, 'Ben'); const ben = await B.page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await D.rpc(ben, 'handle_set', { p_handle: 'Ben_EW' });
    await B.page.reload(); await B.page.waitForSelector('#view');
    ok(await wait(async () => (await rows()).some(r => r.acct === ben && r.typ === 'h' && r.konto)), 'Ben: Konto-Zeile (Handy) fehlt');
    await B.page.evaluate(() => { daily(); quizStart && 0; }); await B.page.evaluate(() => nsHit('chart')); await B.page.evaluate(() => nsSend());
    await A.page.evaluate(() => { find && 0; }); await A.page.evaluate(() => { pick('find'); });
    await D.rpc(anna, 'profile_set_name', { p_name: 'Anna' }); await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Annas Beitrag', p_body: 'x', p_kind: 'text' });
    // Lenny (Admin, PC): Moderation → Statistik mit echten Tipps
    const L = await mk(PC, 'Lenny'); const len = await L.page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await D.rpc(len, 'handle_set', { p_handle: 'Lenny_EW' });
    await q1('update public.profiles set is_admin = true where id = $1', [len]);
    // Marathon-Zähler (11.12.2026): Gast komplett (900 Punkte), Anna nach Etappe 2 vorzeitig (300), Lenny als Admin komplett (zählt nicht), dazu eine Vorwoche
    const MW = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week, mg = await D.user(true);
    const mrun = async (uid, guest, steps) => { const r = plain(await D.rpc('service', 'mt_srv_start', { p_uid: uid, p_week: MW, p_guest: guest }));
      for (const [st, state, pts] of steps) await D.rpc('service', 'mt_srv_save', { p_id: r.id, p_stage: st, p_ready: false, p_rounds: [], p_state: state, p_points: pts, p_time: 1000 }); };
    await mrun(mg, true, [[1, 'run', 400], [2, 'run', 600], [3, 'run', 700], [4, 'done', 900]]);
    await mrun(anna, false, [[1, 'run', 200], [2, 'run', 300], [2, 'quit', 300]]);
    await mrun(len, false, [[4, 'done', 1300]]);
    await q1("insert into public.marathon_stats (week, guest, k, n, pts) values ('2026-W01', true, 'start', 5, 0), ('2026-W01', true, 'done', 2, 1000), ('2026-W01', false, 'start', 3, 0), ('2026-W01', false, 'quit', 1, 50)");
    await q1("insert into public.stat_count (day, k, n) values (public._stat_day(), 'ein:q', 5), (public._stat_day(), 'ein:a', 2)"); // Frage angezeigt / Antworten (23.12.2026)
    await L.page.evaluate(() => community()); await L.page.waitForSelector('.cmadm', { timeout: 8000 });
    ok(await L.page.evaluate(() => localStorage.getItem('waveChecker.statOff')) === '1', 'Admin angemeldet: Gerät nicht als „nicht zählen“ vermerkt');
    const cnt = async () => JSON.stringify(await q1('select k, n from public.stat_count order by k')), c0 = await cnt();
    await L.page.evaluate(() => { count(PAT.imp); sub('imp'); nsHit('r:marathon'); return nsSend(); }); await L.page.waitForTimeout(300);
    ok(await cnt() === c0, 'Runden des angemeldeten Admins gezählt');
    const ldev = await L.page.evaluate(() => nsDev());
    ok(!(await rows()).some(r => r.acct === len || r.dev === ldev), 'aktiv-Zeile des Admins ' + JSON.stringify(await rows()));
    await L.page.evaluate(() => community()); await L.page.waitForSelector('.cmadm', { timeout: 8000 });
    await tap(L, 'button.cmadm');
    await L.page.waitForSelector('button.nsgo', { timeout: 8000 }); await tap(L, 'button.nsgo');
    await L.page.waitForSelector('.nstiles', { timeout: 8000 });
    ok(await wait(() => L.page.evaluate(() => document.querySelector('#nson').textContent === '3'), 4000), 'Gerade online: ' + await L.page.evaluate(() => document.querySelector('#nson').textContent) + ' statt 3 (ohne Admin)');
    const tiles = await L.page.evaluate(() => [...document.querySelectorAll('.nstile')].map(t => [t.querySelector('.nstl').textContent, t.querySelector('.nstn').textContent, t.querySelector('.nsts').textContent]));
    const T = Object.fromEntries(tiles.map(t => [t[0], t[1] + ' | ' + t[2]]));
    ok(T['Aktiv heute'] === '3 | 2 angemeldet · 1 Gast' && T['Aktiv 7 Tage'] === '3 | 2 angemeldet · 1 Gast' && T['Aktiv 30 Tage'] === '3 | 2 angemeldet · 1 Gast', 'Kacheln (ohne Admin) ' + JSON.stringify(T));
    // Bereich „Marathon diese Woche“: Gast und Anna richtig, Lennys Admin-Lauf nicht
    await L.page.waitForSelector('#nsmt table', { timeout: 8000 });
    const MT = await L.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#nsmt tr[data-mt]')].map(r => [r.dataset.mt, r.querySelector('[data-g]').textContent + '/' + r.querySelector('[data-a]').textContent])));
    ok(JSON.stringify(MT) === JSON.stringify({ start: '1/1', e1: '1/1', e2: '1/1', e3: '1/0', e4: '1/0', done: '1/0', quit: '0/1', claim: '0/–', avg: '900/300' }), 'Marathon diese Woche ' + JSON.stringify(MT));
    const MV = await L.page.evaluate(() => [...document.querySelectorAll('#nsmt .nsmtw tbody tr')].map(r => r.dataset.w + ':' + r.dataset.s + ':' + [...r.querySelectorAll('td[data-k]')].map(x => x.textContent).join(',')));
    ok(JSON.stringify(MV) === JSON.stringify(['2026-W01:g:5,0,0,0,0,2,0,0,500', '2026-W01:a:3,0,0,0,0,0,1,–,50']), 'Marathon Vorwochen ' + JSON.stringify(MV));
    ok(await L.page.evaluate(() => /KW 1/.test(document.querySelector('#nsmt .nsmtw').innerText) && /Marathon diese Woche/.test(document.querySelector('#nsmt').innerText)), 'Marathon: Überschrift/KW');
    // Einstufung: „Frage angezeigt“ neben den Antworten, in der Tabelle vor der Einführung des Zählers „–“
    const EQ = await L.page.evaluate(() => ({ b: [...document.querySelectorAll('#nsein .nsbar')].slice(0, 2).map(b => b.innerText.replace(/\s+/g, ' ').trim()), t: document.querySelector('#nsein').previousElementSibling.textContent,
      q: [...document.querySelectorAll('.nsfd td[data-k="q"]')].map(x => x.textContent), old: nsEinQ('2026-12-22', 0) }));
    ok(EQ.b[0] === 'Frage angezeigt 5 (5)' && EQ.b[1] === 'A · Noch nie gemacht 2 (2)' && /5-mal angezeigt, 2 Antworten/.test(EQ.t) && EQ.q.length === 14 && EQ.q[0] === '5' && EQ.old === '–', 'Frage angezeigt ' + JSON.stringify(EQ));
    const bars = await L.page.evaluate(() => [...document.querySelectorAll('.nsbar')].map(b => [b.querySelector('.nsbl').textContent, b.querySelector('.nsbv').textContent]));
    const BR = Object.fromEntries(bars.slice(0, 9)), DV = Object.fromEntries(bars.slice(9));
    ok(BR['Chart durchzählen'] === '2' && BR['Subwellen zählen'] === '1' && BR['Muster erkennen'] === '1' && BR['Fehler finden'] === '0' && BR['Tagesaufgabe'] === '1' && BR['EW-Marathon'] === '1', 'Runden je Modus (Tag) ' + JSON.stringify(BR));
    ok(await L.page.evaluate(() => NSS.per === 'd1' && document.querySelector('#nsrd .nsseg button.on').textContent === 'Tag' && document.querySelector('#nsday').value === NSS.d.today), 'Runden: Standard Tag und heute');
    // Tabelle der letzten 14 Tage: heute mit Runden je Modus und aktiven Nutzern, 14 Zeilen
    const DT = await L.page.evaluate(() => { const rs = [...document.querySelectorAll('.nsdays tbody tr')], h = rs[0]; return { n: rs.length, d: h.dataset.d, on: h.classList.contains('on'),
      v: Object.fromEntries([...h.querySelectorAll('td[data-k]')].map(x => [x.dataset.k, x.textContent])), a: h.querySelector('[data-a]').textContent, g: h.querySelector('[data-g]').textContent, sum: h.querySelector('.nsdt b').textContent }; });
    ok(DT.n === 14 && DT.on && DT.v.count === '2' && DT.v.sub === '1' && DT.v.recog === '1' && DT.v.daily === '1' && DT.v.marathon === '1' && DT.a === '2' && DT.g === '1' && DT.sum === '6', '14 Tage ' + JSON.stringify(DT));
    // anderes Datum (gestern): keine Runden, Zeile markiert, „Heute“ zurück
    const yd = await L.page.evaluate(() => nsAdd(NSS.d.today, -1)); await L.page.fill('#nsday', yd); await wait(() => L.page.evaluate(y => NSS.d.day === y && !!document.querySelector('.nsdays tr.on[data-d="' + y + '"]'), yd), 4000);
    const Y = await L.page.evaluate(() => ({ day: NSS.d.day, bars: [...document.querySelectorAll('#nsrd .nsbars')[0].querySelectorAll('.nsbv')].map(b => b.textContent), cap: document.querySelector('#nscap').textContent, first: document.querySelector('.nsdays tbody tr').dataset.d }));
    ok(Y.day === yd && Y.bars.every(b => b === '0') && /0 Runden/.test(Y.cap) && Y.first === yd, 'Datum gestern ' + JSON.stringify(Y));
    await tap(L, '#nsdayr .pill, .nsdayr .pill'); await wait(() => L.page.evaluate(() => NSS.d.day === NSS.d.today), 4000);
    ok(await L.page.evaluate(() => NSS.d.day === NSS.d.today && document.querySelector('#nsday').value === NSS.d.today), '„Heute“ setzt das Datum zurück');
    await tap(L, '#nsrd .nsseg button:nth-child(2)'); ok(await L.page.evaluate(() => NSS.per === 'd7' && /7 Tage bis/.test(document.querySelector('#nscap').textContent)), 'Woche: Beschriftung');
    // Schalter „Dieses Gerät nicht zählen“: an (automatisch), aus (Server vergisst das Gerät), wieder an
    const sk = async () => (await q1('select count(*)::int n from public.stat_skip where id = $1', [ldev]))[0].n;
    ok(await L.page.evaluate(() => document.querySelector('#nsoff').getAttribute('aria-checked')) === 'true', 'Schalter nicht an');
    await tap(L, '#nsoff'); await L.page.waitForTimeout(300);
    ok(await L.page.evaluate(() => localStorage.getItem('waveChecker.statOff') === '0' && document.querySelector('#nsoff').getAttribute('aria-checked') === 'false') && await sk() === 0, 'Schalter aus');
    await tap(L, '#nsoff'); await L.page.waitForTimeout(300);
    ok(await L.page.evaluate(() => localStorage.getItem('waveChecker.statOff') === '1' && document.querySelector('#nsoff').getAttribute('aria-checked') === 'true') && await sk() === 1, 'Schalter wieder an');
    ok(await L.page.evaluate(() => /Rückwirkend entfernt am/.test((document.querySelector('#nsclean') || {}).textContent || '')), 'Hinweis zum Aufräumen fehlt');
    ok(DV.Handy === '33 %' && DV.Tablet === '33 %' && DV.PC === '33 %', 'Geräte (ohne Admin) ' + JSON.stringify(DV));
    // neue Konten: Anna und Ben (Lennys Konto gibt es schon aus Teil 1), Beiträge: Annas, geprüfte Charts: Bens
    const wk = await L.page.evaluate(() => [...document.querySelectorAll('section.nsbox')].find(x => /Pro Woche/.test(x.querySelector('h2').textContent)).querySelector('tbody tr').innerText.split('\t').map(s => s.trim()));
    ok(wk.length === 6 && wk[1] === '2' && wk[2] === '1' && wk[5] === '1', 'Woche ' + JSON.stringify(wk));
    // Linie: 30 → 90 Tage, Fadenkreuz mit Wert
    const segs = () => L.page.evaluate(() => (document.querySelector('.nsln').getAttribute('d').match(/[ML]/g) || []).length);
    ok(await segs() === 30, '30 Tage: ' + await segs() + ' Punkte');
    await tap(L, '.nsseg button:nth-child(2)'); ok(await segs() === 90, '90 Tage: ' + await segs() + ' Punkte');
    ok(await L.page.evaluate(() => document.querySelector('.nsseg button:nth-child(2)').getAttribute('aria-pressed') === 'true'), '90 Tage nicht markiert');
    const sb = await L.page.locator('.nsline svg').boundingBox(); await L.page.mouse.move(sb.x + sb.width - 12, sb.y + sb.height / 2); await L.page.waitForTimeout(100);
    const tip = await L.page.evaluate(() => { const t = document.querySelector('#nstip'); return t.hidden ? '' : t.innerText; });
    ok(/3 aktiv/.test(tip) && /2 angemeldet · 1 Gast/.test(tip), 'Fadenkreuz am heutigen Tag: ' + JSON.stringify(tip));
    // 7 → 30 Tage bei Runden
    await L.page.evaluate(() => { NSS.d.rounds.d30.count = 7; }); await tap(L, '#nsrd .nsseg button:nth-child(3)');
    ok(await L.page.evaluate(() => [...document.querySelectorAll('.nsbar')].find(b => b.querySelector('.nsbl').textContent === 'Chart durchzählen').querySelector('.nsbv').textContent) === '7', 'Umschalten 30 Tage bei Runden');
    // Zurück-Pille → Moderation; Rang-Blatt → Statistik
    await tap(L, '.cmtop .bk'); ok(await L.page.evaluate(() => CMS.v === 'admin'), '← Moderation');
    await tap(L, '#rkb'); await L.page.waitForSelector('#rkst', { timeout: 4000 }).catch(() => {});
    ok(await L.page.evaluate(() => !!document.querySelector('#rkst')), 'Rang-Blatt: Statistik fehlt beim Admin');
    if (await L.page.evaluate(() => !!document.querySelector('#rkst'))) { await tap(L, '#rkst'); await L.page.waitForSelector('.nstiles', { timeout: 8000 }).catch(() => {}); }
    ok(await L.page.evaluate(() => CMS.v === 'stats' && !!document.querySelector('.nstiles')), 'Rang-Blatt öffnet die Statistik nicht');
    ok(await L.page.evaluate(() => getComputedStyle(document.querySelector('#back')).display === 'none' || document.querySelector('#back').hidden), 'Kopfzeile zeigt zusätzlich „← Zurück“');
    // Admin am Handy: zwei Spalten, keine waagerechte Scrollleiste
    const LH = await mk(HANDY, 'Lenny Handy'); await LH.page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await LH.page.evaluate(() => statistik()); await LH.page.waitForSelector('.nstiles', { timeout: 8000 });
    const lay = await LH.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, cols: getComputedStyle(document.querySelector('.nstiles')).gridTemplateColumns.split(' ').length,
      small: [...document.querySelectorAll('.nsseg button')].filter(b => b.getBoundingClientRect().height < 40).length }));
    ok(lay.sw <= lay.w && lay.cols === 2 && !lay.small, 'Handy-Layout ' + JSON.stringify(lay));
    if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); // Bildschirmfotos hell und dunkel
      for (const [d, n] of [[L, 'pc'], [LH, 'handy']]) for (const c of ['light', 'dark']) { await d.page.emulateMedia({ colorScheme: c }); await d.page.screenshot({ path: path.join(process.env.SHOTS, 'statistik-' + n + '-' + c + '.png'), fullPage: true }); }
      await L.page.emulateMedia({ colorScheme: 'light' }); }
    // abgemeldet auf dem markierten Gerät: Vermerk bleibt, Runden und aktiv zählen nicht
    ok(await LH.page.evaluate(() => localStorage.getItem('waveChecker.statOff')) === '1', 'Admin-Handy nicht vermerkt');
    await LH.page.evaluate(() => cmLogout()); await LH.page.waitForTimeout(300);
    const c1 = await cnt(), hdev = await LH.page.evaluate(() => nsDev());
    await LH.page.evaluate(() => { localStorage.removeItem('waveChecker.statDay'); count(PAT.imp); recogNormal(); return nsSend(); }); await LH.page.waitForTimeout(300);
    ok(await LH.page.evaluate(() => localStorage.getItem('waveChecker.statOff')) === '1' && await cnt() === c1 && !(await rows()).some(r => r.dev === hdev), 'Admin abgemeldet gezählt');
    // Tageswechsel im Browser nach deutscher Zeit (Gerät in New York): Marke wechselt um 0 Uhr Berlin, danach geht „aktiv“ erneut
    const NY = await browser.newContext({ ...PC, timezoneId: 'America/New_York' }), nyp = await NY.newPage(); await nyp.goto('http://localhost:' + PORT + '/');
    const nyd = await nyp.evaluate(() => { const D0 = Date, at = iso => { window.Date = class extends D0 { constructor(...a) { super(...(a.length ? a : [iso])); } }; const r = nsToday(); window.Date = D0; return r; };
      return [at('2026-12-18T22:59:30Z'), at('2026-12-18T23:00:30Z'), at('2026-07-01T21:59:30Z'), at('2026-07-01T22:00:30Z')]; });
    ok(JSON.stringify(nyd) === JSON.stringify(['2026-12-18', '2026-12-19', '2026-07-01', '2026-07-02']), 'Tageswechsel im Browser ' + JSON.stringify(nyd)); await NY.close();
    // Ben (kein Admin): kein Knopf, kein Eintrag im Rang-Blatt, keine Daten
    await B.page.evaluate(() => community()); await B.page.waitForSelector('.cmchats', { timeout: 8000 });
    ok(await B.page.evaluate(() => !document.querySelector('.cmadm')), 'Ben sieht Moderation');
    await tap(B, '#rkb'); await B.page.waitForTimeout(300); ok(await B.page.evaluate(() => !document.querySelector('#rkst')), 'Ben sieht Statistik im Rang-Blatt');
    await B.page.evaluate(() => rkClose()); await B.page.evaluate(() => statistik()); await B.page.waitForTimeout(600);
    ok(await B.page.evaluate(() => !document.querySelector('.nstiles') && /nur für den Admin/.test(document.querySelector('.cmerr') ? document.querySelector('.cmerr').textContent : '')), 'Ben: Statistik-Seite zeigt Daten');
    ok(!log.some(x => x.n === 'admin_stats' && x.uid === ben), 'Ben ruft admin_stats auf');
    ok((await err(() => D.rpc(ben, 'admin_marathon_stats', {}))).includes('not_admin'), 'Ben liest die Marathon-Zähler');
    // Datenschutzerklärung Abschnitt 4
    await G.page.evaluate(() => recht('datenschutz'));
    const ds = await G.page.evaluate(() => document.querySelector('#view').innerText);
    ok(/EW-Marathon[\s\S]*zähle ich ohne Personenbezug je Kalenderwoche[\s\S]*getrennt nach Gast und Konto[\s\S]*keine IP-Adresse/.test(ds), 'Datenschutz: Absatz zu den Marathon-Zählern fehlt');
    ok(/4\.?\s*Speicherung auf deinem Gerät[\s\S]*anonyme Nutzungsstatistik[\s\S]*Art\. 6 Abs\. 1 lit\. f DSGVO \(Verbesserung der App\)[\s\S]*5\.?\s*„Eigenen Chart prüfen“/.test(ds), 'Datenschutz-Absatz nicht in Abschnitt 4');
    // Hook in „Eigenen Chart prüfen“: Prüfen zählt (Quelltext)
    ok(/frVerify=\(\)=>\{if\(IMG\)\{nsHit\('chart'\)/.test(fs.readFileSync(path.join(ROOT, 'js/modi/prognose.js'), 'utf8')), 'Zähler beim Prüfen eigener Charts fehlt');
    ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    for (const d of [G, A, B, L, LH]) await d.ctx.close();
  } catch (e) { fail('Abbruch Teil 2: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
