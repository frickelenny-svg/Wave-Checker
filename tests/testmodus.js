// Test „Admin-Testmodus“ (21.12.2026, Lenny; js/testmodus.js, docs/testmodus.md).
// Teil 1 (ohne Browser): test_rpc auf PGlite mit dem echten schema.sql: nur Admin, gleiche Antworten wie direkt, die ganze Datenbank bleibt unverändert,
//   Rechte des Aufrufers gelten, Wegwerf-Gast zählt nie und ist nach test_end weg.
// Teil 2 (Playwright, Handy 390 und PC): echtes supabase-js gegen nachgebaute Supabase-Endpunkte (REST, Auth, Edge Function marathon).
//   Normaler Gast: sieht den Knopf nicht, seine Runde wird gezählt (Gegenprobe). Admin: „wie ein neuer Besucher“ zweimal durchgespielt (Einstufung, erste
//   Runde, EW-Marathon Etappe 1), danach „mit meinem Konto“ (Runde, Marathon, Abmelden, abgemeldet spielen, Neuladen): Vergleich der GANZEN Datenbank und des
//   echten localStorage vorher/nachher, Balken auf jedem Bildschirm oben und nicht verdeckt, Dateien und unbekannte Edge Functions gesperrt.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/testmodus.js   (NUR=Handy|PC, SHOTS=Ordner)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8893, SB = 'https://yepybpgsnlxfeaqidkqj.supabase.co';
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } return !!c; };
  const D = await makeDb(), q = async (s, a) => plain((await D.db.query(s, a || [])).rows);
  // Abzug aller Tabellen (public, Nutzer, Dateien, Aufrufe an Edge Functions) ohne die Testsitzungen selbst
  const snap = async () => { const T = (await q("select schemaname||'.'||tablename t from pg_tables where schemaname='public' and tablename not in ('test_sessions','test_guests')")).map(x => x.t).concat('auth.users', 'storage.objects', 'net.calls').sort();
    const o = {}; for (const t of T) o[t] = (await q(`select x::text v from ${t} x order by x::text`)).map(r => r.v); return o; };
  const diff = (a, b) => Object.keys(b).filter(t => JSON.stringify(a[t]) !== JSON.stringify(b[t])).map(t => t + ': ' + JSON.stringify(b[t].filter(x => !a[t].includes(x))).slice(0, 200) + ' statt ' + JSON.stringify(a[t].filter(x => !b[t].includes(x))).slice(0, 200));

  // ---- Teil 1: Datenbank
  const adm = await D.user(false, 'lenny@x.de'), max = await D.user(false, 'max@x.de'), gast = await D.user(true);
  for (const [u, h] of [[adm, 'Lenny_T'], [max, 'max_t']]) { await D.rpc(u, 'community_me'); await D.rpc(u, 'handle_set', { p_handle: h }); }
  await q('update public.profiles set is_admin = true where id = $1', [adm]);
  await D.rpc(max, 'progress_save', { p_data: { progress: { pts: 100, streak: 1 } }, p_mode: 'save' });
  const no = async (p, code, m) => { try { await p; ok(false, m + ': kein Fehler'); } catch (e) { ok(e.message.includes(code), m + ': ' + e.message); } };
  await no(D.rpc(max, 'test_start'), 'not_admin', 'test_start als normales Konto');
  await no(D.rpc(gast, 'test_start'), 'not_admin', 'test_start als Gast');
  await no(D.rpc(null, 'test_start'), 'permission denied', 'test_start ohne Anmeldung');
  await no(D.rpc(gast, 'test_rpc', { p_token: '00000000-0000-0000-0000-000000000000', p_fn: 'channel_list' }), 'test_expired', 'falscher Schlüssel');
  { const S = await D.rpc(adm, 'test_start'), T = S.token; ok(S.user === adm && /^[0-9a-f-]{36}$/.test(T), 'test_start ' + JSON.stringify(S));
    const A = await snap(), via = (u, fn, a) => D.rpc(u, 'test_rpc', { p_token: T, p_fn: fn, p_args: a || {} });
    // Lesen: gleiche Antwort wie direkt
    for (const [u, fn, a] of [[null, 'channel_list'], [adm, 'channel_list'], [null, 'marathon_board', { p_limit: 5 }], [adm, 'marathon_board', {}]])
      ok(JSON.stringify(plain(await via(u, fn, a))) === JSON.stringify(plain(await D.rpc(u, fn, a || {}))), 'test_rpc ' + fn + ': andere Antwort als direkt');
    // Schreiben: echte Antwort, aber nichts bleibt
    const dev = 'test-geraet-1', r1 = await via(null, 'stat_ping', { p_dev: dev, p_typ: 'h', p_hits: { 'r:count': 3, 'ein:a': 1 } });
    ok(r1 && r1.skip === false, 'stat_ping läuft im Test echt: ' + JSON.stringify(r1));
    await via(null, 'stat_visit', { p_id: 'besuch-0001', p_dev: dev, p_secs: 60, p_areas: { 'a:start': 60 } });
    const pr = await via(adm, 'progress_save', { p_data: { progress: { pts: 9999, streak: 9 } }, p_mode: 'save' }); ok(pr.data.progress.pts === 9999, 'progress_save antwortet echt');
    await via(adm, 'learn_save', { p_rows: [{ i: 'x1', t: Date.now(), p: 'imp', m: 'count', r: 'e' }] });
    const po = await via(max, 'post_create', { p_channel: 'lernen-fragen', p_title: 'Beitrag nur im Test', p_body: 'Text', p_name: null, p_kind: 'text' }).catch(e => ({ e: e.message })); ok(!po || !po.e, 'post_create im Test: ' + JSON.stringify(po));
    ok(await via(adm, 'user_block', { p_user: max }).then(r => r === null, e => e.message) === true, 'void-Funktion');
    await via(adm, 'learn_reset'); await via(adm, 'account_delete');
    await no(via(max, 'admin_stats'), 'not_admin', 'Rechte des Aufrufers: admin_stats als normales Konto');
    await no(via(gast, '_stat_add', { p_k: 'r:count', p_n: 5 }), 'permission denied', 'interne Funktion über test_rpc');
    await no(via(adm, 'gibt_es_nicht'), 'schema cache', 'unbekannte Funktion'); await no(via(adm, 'channel_list', { p_x: 1 }), 'schema cache', 'unbekannter Parameter');
    { const x = diff(A, await snap()); ok(!x.length, 'Datenbank nach Schreiben im Test verändert: ' + x.join(' | ')); }
    // Wegwerf-Gast: Marathon zählt nicht, Ergebnis lässt sich nicht eintragen, nach test_end alles weg
    const g = await D.user(true); await D.rpc(g, 'test_guest', { p_token: T }); await no(D.rpc(max, 'test_guest', { p_token: T }), 'not_guest', 'Konto als Wegwerf-Gast');
    const wk = (await D.rpc('service', 'mt_srv_get', { p_uid: g })).week, run = await D.rpc('service', 'mt_srv_start', { p_uid: g, p_week: wk, p_guest: true });
    await D.rpc('service', 'mt_srv_save', { p_id: run.id, p_stage: 4, p_ready: false, p_rounds: [], p_state: 'done', p_points: 700, p_time: 1000 });
    await no(D.rpc('service', 'mt_srv_claim', { p_uid: max, p_claim: run.claim }), 'mt_claim', 'Test-Lauf eintragen');
    await D.rpc(null, 'test_end', { p_token: T }); { const x = diff(A, await snap()); ok(!x.length, 'nach test_end verändert: ' + x.join(' | ')); }
    await no(via(adm, 'channel_list'), 'test_expired', 'Schlüssel nach test_end');
    const S2 = await D.rpc(adm, 'test_start'); await q("update public.test_sessions set until = now() - interval '1 minute' where token = $1", [S2.token]);
    await no(D.rpc(adm, 'test_rpc', { p_token: S2.token, p_fn: 'channel_list' }), 'test_expired', 'abgelaufener Schlüssel');
    await D.rpc(adm, 'test_start'); ok((await q('select count(*)::int n from public.test_sessions'))[0].n === 1, 'abgelaufene Sitzung nicht aufgeräumt'); await q('delete from public.test_sessions'); }
  console.log('Teil 1: ' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  if (process.env.TEIL === '1') process.exit(bad ? 1 : 0);

  // ---- Teil 2: Browser
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }), errs = [];
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href), ENV = { SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' };
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), sub = h => { try { return JSON.parse(Buffer.from(String(h || '').replace(/^Bearer\s+/i, '').split('.')[1], 'base64url')).sub || null; } catch (_) { return null; } };
  let NR = 0; const sess = async (id, ttl = 3600) => { const u = (await q('select id, email, is_anonymous from auth.users where id = $1', [id]))[0], now = Math.floor(Date.now() / 1000);
    const user = { ...u, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    return { access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: id, role: 'authenticated', is_anonymous: u.is_anonymous, exp: now + ttl, n: ++NR }) + '.c2ln', token_type: 'bearer', expires_in: ttl, expires_at: now + ttl, refresh_token: 'rt.' + id + '.' + NR, user }; };
  const res = (s, b) => new Response(b === undefined ? null : JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  const LOG = [], SNAP = {}; // Aufrufe {p, fn, uid}; Abzug direkt nach test_start und direkt nach test_end
  const api = async (u, init, H) => { const url = new URL(u), p = url.pathname, uid = sub(H('authorization')), body = init.body ? JSON.parse(init.body) : {}, m = /^\/rest\/v1\/rpc\/(\w+)$/.exec(p);
    LOG.push({ p, meth: init.method, fn: m && (m[1] === 'test_rpc' ? 'test:' + body.p_fn : m[1]), uid });
    if (m) { try { const d = plain(await D.rpc(H('apikey') === 'sb_secret_test' ? 'service' : uid, m[1], body)); if (/^test_(start|end)$/.test(m[1])) SNAP[m[1]] = await snap(); return res(200, d === undefined ? null : d); }
      catch (e) { return res(/not_admin|permission/.test(e.message) ? 403 : 400, { message: e.message, code: 'P0001' }); } }
    if (p === '/auth/v1/signup') return res(200, await sess(await D.user(true)));
    if (p === '/auth/v1/token') { const x = String(body.refresh_token || '').split('.')[1]; return x ? res(200, await sess(x, 7200)) : res(400, { error_code: 'bad' }); }
    if (p === '/auth/v1/user') { const r = uid && (await q('select id, email, is_anonymous from auth.users where id = $1', [uid]))[0]; return r ? res(200, r) : res(401, {}); }
    if (p === '/auth/v1/otp') return body.create_user === false && !(await q('select 1 from auth.users where email = $1', [body.email])).length ? res(422, { msg: 'Signups not allowed for otp', error_code: 'otp_disabled' }) : res(200, {});
    if (p === '/functions/v1/marathon') return FN.handle(new Request(u, { method: 'POST', headers: { Authorization: H('authorization') || '' }, body: init.body }), k => ENV[k], (x, i = {}) => { const hh = new Headers(i.headers); return api(x, i, k => hh.get(k)); });
    return res(404, { message: 'nicht nachgebaut' }); };
  const open = async (opt, who, init) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    await page.routeWebSocket(/supabase\.co/, () => {});
    await ctx.route(u => !/^http:\/\/localhost/.test(u.toString()), async r => { const rq = r.request(), h = rq.headers(); if (!rq.url().startsWith(SB)) return r.abort();
      const C = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type, x-client-info, x-region, content-profile, prefer', 'Access-Control-Allow-Methods': '*' };
      if (rq.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: C });
      const a = await api(rq.url(), { method: rq.method(), body: rq.postData() || '' }, k => h[k]); await r.fulfill({ status: a.status, body: await a.text(), headers: { ...C, 'Content-Type': 'application/json' } }).catch(() => {}); });
    await page.addInitScript(s => { if (window !== window.top) return; window.NS_TEST = 1; window.EIN_TEST = 1; if (s && !localStorage.getItem('waveChecker.guide')) eval(s); }, init || ''); // läuft vor allen Skripten der Seite, also auf dem echten Speicher
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view > *'); await page.waitForTimeout(400); return { ctx, page, who, touch: !!opt.hasTouch }; };
  const tap = async (d, sel) => { if (sel === '#nxt') await d.page.waitForTimeout(600); const l = d.page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 10000 }); await l.evaluate(e => { if (!e.closest('.tmbar')) e.scrollIntoView({ block: 'center' }); }); await d.page.waitForTimeout(80);
    const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(200); };
  const has = (d, sel) => d.page.evaluate(s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }, sel).catch(() => false);
  const until = async (d, f, ms = 15000) => { const e = Date.now() + ms; while (Date.now() < e) { try { if (await f()) return true; } catch (_) {} await d.page.waitForTimeout(150); } return false; };
  const shot = async (d, n) => { if (process.env.SHOTS) await d.page.screenshot({ path: path.join(process.env.SHOTS, d.who.replace(/\W+/g, '-') + '-' + n + '.png') }); };
  // Balken oben, ganz sichtbar, nichts darüber; Kopfzeile bzw. Vollbild beginnt darunter
  const bar = async (d, wo) => { const s = await d.page.evaluate(() => { const b = document.querySelector('#tmbar'), e = document.querySelector('#tmend'); if (!b || !e) return null; const r = b.getBoundingClientRect(), k = e.getBoundingClientRect();
      const top = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2), X = [...document.querySelectorAll('header,.cmcw,.cmdm,.zlv,.fbo,.lb,.bv')].filter(x => x.getClientRects().length && (scrollY === 0 || getComputedStyle(x).position === 'fixed')).map(x => Math.round(x.getBoundingClientRect().top));
      return { y: r.top, h: r.height, w: r.width, W: innerWidth, t: b.querySelector('span').textContent, frei: top === e, X, sw: document.documentElement.scrollWidth }; });
    ok(s && s.y === 0 && Math.abs(s.w - s.W) < 20 && s.frei && s.t === 'Testmodus · wird nicht gezählt', d.who + ' ' + wo + ': Balken ' + JSON.stringify(s)); if (s) ok(s.X.every(y => y >= s.h - 1) && s.sw <= s.W + 1, d.who + ' ' + wo + ': vom Balken verdeckt bzw. zu breit ' + JSON.stringify(s)); };
  const echt = d => d.page.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage).sort()) o[k] = localStorage.getItem(k); return o; });
  const start = async (d, m) => { await d.page.evaluate(() => { community(); }); await until(d, () => d.page.evaluate(() => CMS.me && CMS.me.admin)); await d.page.evaluate(() => { cmAdmin(); }); await until(d, () => has(d, '#tmgo'));
    await d.page.waitForTimeout(1800); const L = await echt(d); await shot(d, 'moderation'); { const g = await d.page.evaluate(() => { const r = document.querySelector('#tmgo').getBoundingClientRect(), v = document.querySelector('#tmgo svg').getBoundingClientRect(); return [r.height, v.width]; }); ok(g[0] >= 40 && g[0] <= 60 && g[1] <= 24, d.who + ': Knopf ' + g); } await tap(d, '#tmgo'); ok(await has(d, '.tmopt[data-tm="neu"]') && await has(d, '.tmopt[data-tm="konto"]'), d.who + ': Auswahl fehlt'); await shot(d, 'auswahl');
    await tap(d, '.tmopt[data-tm="' + m + '"]'); ok(await until(d, () => d.page.evaluate(() => TM.on && !!document.querySelector('#tmbar') && document.querySelector('#view').children.length > 0)), d.who + ': Testmodus startet nicht'); await d.page.waitForTimeout(500); LOG.length = 0; return L; };
  // Beenden und alles vergleichen: Datenbank von test_start bis test_end, echter Speicher vorher/nachher
  const ende = async (d, L, wo) => { await d.page.evaluate(async () => { nsHit('r:count'); await nsSend(); await nsVisSend(); });
    const log = LOG.slice(); await tap(d, '#tmend'); ok(await until(d, () => d.page.evaluate(() => typeof TM === 'object' && !TM.on && !document.querySelector('#tmbar') && document.querySelector('#view').children.length > 0)), d.who + ' ' + wo + ': Beenden');
    const x = diff(SNAP.test_start, SNAP.test_end); ok(!x.length, d.who + ' ' + wo + ': Server verändert: ' + x.join(' | '));
    const roh = log.filter(l => l.fn && !/^test/.test(l.fn) && !/^mt_srv/.test(l.fn)); ok(!roh.length, d.who + ' ' + wo + ': Aufrufe am Testmodus vorbei: ' + roh.map(l => l.fn).join());
    ok(!log.some(l => /^\/auth\/v1\/logout|^\/storage/.test(l.p)) && !log.some(l => /stat_/.test(l.fn || '')), d.who + ' ' + wo + ': Abmelden, Datei oder Statistik geschickt');
    await d.page.waitForTimeout(1500); const N = await echt(d), ks = [...new Set([...Object.keys(L), ...Object.keys(N)])].filter(k => L[k] !== N[k] && !/statDay|statQ/.test(k));
    const fein = ks.filter(k => k !== 'waveChecker.commAuth' && k !== 'waveChecker.lernstand'); // aufgefrischte Sitzung bzw. Zeitpunkt des Abrufs sind keine Daten
    ok(!fein.length, d.who + ' ' + wo + ': echter Speicher verändert: ' + fein.map(k => k + ' ' + String(L[k]).slice(0, 80) + ' → ' + String(N[k]).slice(0, 80)).join(' | '));
    ok(JSON.stringify((JSON.parse(L['waveChecker.lernstand'] || '{}')).l) === JSON.stringify((JSON.parse(N['waveChecker.lernstand'] || '{}')).l), d.who + ' ' + wo + ': Lernstand verändert');
    ok(await d.page.evaluate(() => !Object.keys(sessionStorage).some(k => k.startsWith('wcTest')) && st.pts) === 1234, d.who + ' ' + wo + ': Testdaten noch da bzw. Punkte anders');
    ok(await d.page.evaluate(async () => { const s = await cmSession(); return s && s.user.email; }) === 'lenny@x.de', d.who + ' ' + wo + ': echtes Konto nicht mehr angemeldet'); };
  const runde = async d => { ok(await until(d, () => has(d, '.rgk [data-k]'), 6000), d.who + ': Muster erkennen startet nicht'); const k = await d.page.evaluate(() => TUTCTX.data.P.key); await tap(d, '.rgk [data-k="' + k + '"]'); await tap(d, '#go'); };

  try { for (const [name, opt] of DEV) { const dt = Date.now();
    // Gegenprobe: normaler Gast wird gezählt und sieht den Knopf nicht
    { const d = await open(opt, name + ' Gast'), z = async () => (await q("select coalesce(sum(n),0)::int n from public.stat_count where k = 'r:recog'"))[0].n, v = await z();
      await tap(d, '[data-ein="B"]'); await runde(d); await d.page.evaluate(() => nsSend()); ok(await z() === v + 1, d.who + ': normale Runde nicht gezählt');
      ok(!await d.page.evaluate(() => TM.on) && !await has(d, '#tmbar'), d.who + ': Balken beim Gast');
      await d.page.evaluate(() => cmAuth().then(() => { community(); })); await d.page.waitForTimeout(800); await d.page.evaluate(() => { cmAdmin(); }); await d.page.waitForTimeout(600);
      ok(await has(d, '.cmh1') && !await has(d, '#tmgo'), d.who + ': Gast sieht den Knopf in der Moderation'); await d.page.evaluate(() => { statistik(); }); await d.page.waitForTimeout(600); ok(!await has(d, '#tmgo'), d.who + ': Gast sieht den Knopf in der Statistik');
      await d.page.evaluate(async () => { cmSheet('test'); await tmStart('neu'); }); await d.page.waitForTimeout(400); ok(!await d.page.evaluate(() => TM.on) && /Nur für die Moderation/.test(await d.page.locator('.cmsheet .cmerr').textContent().catch(() => '')), d.who + ': Gast kann den Testmodus erzwingen');
      // von Hand gesetzter Vermerk ohne echten Schlüssel: der Server lehnt ab, der Test endet von selbst
      await d.page.evaluate(() => { sessionStorage.setItem('wcTest', JSON.stringify({ m: 'neu', tok: '00000000-0000-0000-0000-000000000000', uid: 'x' })); location.replace('/'); }); await d.page.waitForTimeout(700);
      await d.page.evaluate(() => { if (TM.on) cmRest('channel_list').catch(() => {}); }).catch(() => {}); ok(await until(d, () => d.page.evaluate(() => !TM.on && !sessionStorage.getItem('wcTest'))), d.who + ': gefälschter Schlüssel bleibt'); await d.ctx.close(); }

    // Admin mit Spielstand
    const s0 = await sess(adm), d = await open(opt, name + ' Admin', `localStorage.setItem('waveChecker.guide','1');localStorage.setItem('waveChecker.commAuth',${JSON.stringify(JSON.stringify(s0))});
      localStorage.setItem('waveChecker.progress','{"pts":1234,"streak":4}');localStorage.setItem('waveChecker.theme','dark')`);
    await d.page.evaluate(() => cmLoadMe().then(() => 1)); await d.page.waitForTimeout(2500);
    ok(await d.page.evaluate(() => st.pts) === 1234, d.who + ': Ausgangspunkte');

    // 1) neuer Besucher: Einstufung B, erste Runde, Karte, Neuladen, viele Bildschirme, unbekannte E-Mail, Datei hochladen
    let L = await start(d, 'neu'); await shot(d, 'neu');
    ok(await has(d, '.einq') && await d.page.evaluate(() => st.pts === 0 && !rkAcct() && !document.documentElement.dataset.theme && !localStorage.getItem('waveChecker.commAuth')), d.who + ': nicht wie ein neuer Besucher'); await bar(d, 'Frage');
    await tap(d, '[data-ein="B"]'); await runde(d); await bar(d, 'Runde'); await shot(d, 'runde'); await tap(d, '#nxt'); ok(await until(d, () => has(d, '.eind')), d.who + ': Karte nach der ersten Runde fehlt');
    ok(await d.page.evaluate(() => st.pts) > 0, d.who + ': im Test keine Punkte');
    await d.page.reload(); await d.page.waitForTimeout(700); ok(await has(d, '.einh0') && await d.page.evaluate(() => st.pts) > 0, d.who + ': Teststand nach Neuladen weg'); await bar(d, 'Startseite'); await shot(d, 'start');
    for (const [n, f] of [['Regelwerk', 'learn("lk-5")'], ['Modi', 'modes()'], ['Community', 'community()'], ['Durchzählen', 'count(PAT.imp)'], ['Ränge', 'ranks()'], ['Eigener Chart', 'ownChart()'], ['Feedback', 'home();fbOpen()'],
      ['Beitrag', 'document.querySelector(".fbo")&&document.querySelector(".fbo").remove();cmAuth().then(()=>{community();setTimeout(()=>{CMS.form={kind:"text",title:"",body:"",name:"",ch:"lernen-fragen"};CMS.v="create";cmRender()},400)})']]) {
      await d.page.evaluate(x => { eval(x); }, f); await d.page.waitForTimeout(900); await bar(d, n); await shot(d, n); }
    const ot = await d.page.evaluate(async () => { try { await cmMailLink('neu@x.de'); return 'ging'; } catch (e) { return e.message; } }); ok(/Signups not allowed/.test(ot), d.who + ': neues Konto im Test: ' + ot);
    const gesperrt = await d.page.evaluate(async () => { const sb = await cmSb(), a = await sb.storage.from('community').upload('x/y.jpg', new Blob(['x'])), b = await sb.functions.invoke('neue-funktion', { body: {} }), c = await sb.from('posts').insert({ title: 'x' });
      return [a.error && a.error.message, b.error && b.error.context && b.error.context.status, c.error && c.error.message]; }); ok(gesperrt[0] === 'test_mode' && gesperrt[1] === 403 && gesperrt[2] === 'test_mode', d.who + ': nicht gesperrt ' + JSON.stringify(gesperrt));
    await d.page.evaluate(() => { home(); }); await ende(d, L, 'neu 1');

    // 2) neuer Besucher noch einmal: wieder ganz neu, diesmal Profi → EW-Marathon Etappe 1
    L = await start(d, 'neu'); ok(await has(d, '.einq') && await d.page.evaluate(() => st.pts) === 0, d.who + ': zweiter Durchgang nicht wieder neu');
    await tap(d, '[data-ein="D"]'); ok(await until(d, () => d.page.evaluate(() => EWM.on && !!document.querySelector('#idk'))), d.who + ': Marathon startet nicht'); await bar(d, 'Marathon'); await shot(d, 'marathon');
    ok(await until(d, async () => { if (await has(d, '.eind')) return true; const b = await d.page.$('#idk:not([disabled])'); if (b && await b.isVisible()) await b.click().catch(() => {}); return false; }, 60000), d.who + ': Etappe 1 nicht beendet');
    ok((await q('select count(*)::int n from public.marathon_runs'))[0].n === 1, d.who + ': Lauf des Wegwerf-Gasts fehlt'); await ende(d, L, 'neu 2');
    ok(!(await q('select 1 from public.marathon_runs')).length && !(await q('select 1 from public.marathon_stats')).length, d.who + ': Marathon-Lauf bzw. -Zähler übrig');

    // 3) mit meinem Konto: Stand als Kopie, Runde, Marathon, Abmelden, abgemeldet weiterspielen
    L = await start(d, 'konto'); ok(await d.page.evaluate(() => st.pts === 1234 && rkAcct() && rkAcct().handle === 'Lenny_T' && document.documentElement.dataset.theme === 'dark'), d.who + ': Konto nicht wie echt'); await bar(d, 'Konto'); await d.page.waitForTimeout(1500); await shot(d, 'konto');
    await d.page.evaluate(() => { recogNormal(['imp']); }); await runde(d); ok(await d.page.evaluate(() => st.pts) > 1234, d.who + ': im Test keine Punkte'); await d.page.waitForTimeout(2600); // Abgleich mit dem Konto läuft (progress_save, learn_save)
    ok(LOG.some(l => l.fn === 'test:progress_save') && LOG.some(l => l.fn === 'test:learn_save'), d.who + ': Abgleich lief nicht über den Testmodus');
    await d.page.evaluate(() => { marathon(); }); await tap(d, '#ewmgo'); ok(await until(d, () => has(d, '#ewmok')), d.who + ': Marathon mit Konto'); ok(await d.page.evaluate(() => EWM.s.guest === false), d.who + ': Marathon zeigt Gast'); await d.page.evaluate(() => { ewmOff(); home(); });
    // aufgefrischte Sitzung geht an den echten Speicher zurück (sonst wäre das Konto danach abgemeldet)
    const vor = await d.page.evaluate(() => JSON.parse(TM.ls.getItem('waveChecker.commAuth')).access_token); await d.page.evaluate(async () => { const sb = await cmSb(); await sb.auth.refreshSession(); });
    ok(await d.page.evaluate(v => { const a = JSON.parse(TM.ls.getItem('waveChecker.commAuth')).access_token; return a !== v && a === JSON.parse(localStorage.getItem('waveChecker.commAuth')).access_token; }, vor), d.who + ': aufgefrischte Sitzung nicht gesichert');
    await d.page.evaluate(() => cmLogout()); await d.page.waitForTimeout(400); ok(await d.page.evaluate(() => !rkAcct() && !localStorage.getItem('waveChecker.commAuth') && !!TM.ls.getItem('waveChecker.commAuth')), d.who + ': Abmelden im Test');
    await d.page.evaluate(() => { recogNormal(['imp']); }); await runde(d); await d.page.reload(); await d.page.waitForTimeout(700); ok(await d.page.evaluate(() => TM.on && !rkAcct()), d.who + ': nach Neuladen nicht mehr abgemeldet'); await bar(d, 'abgemeldet');
    await ende(d, L, 'Konto');
    ok(!(await q('select 1 from public.test_sessions')).length && !(await q('select 1 from public.test_guests')).length, d.who + ': Testsitzung auf dem Server übrig');

    // Englisch: Balken und Auswahl übersetzt
    await d.page.goto('http://localhost:' + PORT + '/?lang=en'); await d.page.waitForTimeout(400); await start(d, 'konto'); const en = await d.page.locator('#tmbar').innerText(); ok(/Test mode · not counted/.test(en) && !/Beenden/.test(en), d.who + ': Englisch ' + en); await tap(d, '#tmend');
    await until(d, () => d.page.evaluate(() => !TM.on)); await d.ctx.close(); await q('delete from public.stat_skip'); await q('delete from public.progress'); console.log(name + ': ' + Math.round((Date.now() - dt) / 1000) + ' s'); }
  } catch (e) { bad++; console.log('  ABBRUCH: ' + (e.stack || e.message).split('\n').slice(0, 6).join('\n')); }
  ok(!errs.length, 'Konsole: ' + errs.slice(0, 8).join(' | '));
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
