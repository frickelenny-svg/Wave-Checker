// Test „Charts im Chat robuster zeichnen“ (02.01.2027, Lenny). Jeder Chart einer Seite wird für sich gezeichnet; der Aufbau einer geteilten Zählung wird beim
// Speichern geprüft (_count_ok in schema.sql, für post_count_set, dm_send, chart_save und counter_set).
//  - Datenbank (PGlite): alte und neue gültige Zählungen werden angenommen (Linien ohne Wellengröße, ungeprüft mit res null, nur das Nötigste), unvollständige nicht
//  - Browser (Handy, iPad, PC; Deutsch und Englisch): gültige Beiträge aus allen Ständen zeigen Labels, auch wenn daneben ein Chart mit unvollständigen Daten
//    steht; der zeigt nur sein Bild. Dasselbe im Beitrag, im Vollbild (lässt sich schließen) und im Privatchat; keine Fehler
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/chart-robust.js   (npm i playwright @electric-sql/pglite; NUR=PC, SHOTS=Ordner)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8890;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PTS = [[1, 1, 'N', 0, 50, 100], [2, 1, 'N', 1, 200, 300], [3, 1, 'N', 2, 260, 200], [4, 1, 'N', 3, 520, 380]];
const B = { v: 1, w: 800, h: 400, pts: PTS };
// Gültige Zählungen aus allen bisherigen Ständen der App
const GUT = {
  'Stand 03.12.': { ...B, lev: { 1: 1 }, err: [], lines: [{ t: 260, p: 100, txt: 'Welle 2', below: true }], ew: [], zzw: [], zz: [], res: { state: 'ok', rows: [{ n: 'Impuls', s: 'ok', t: 'regelkonform' }] } },
  'Stand 04.12. ungeprüft': { ...B, lev: { 1: 1 }, err: [], lines: [], ew: [], zzw: [], zz: [], res: null },
  'Stand heute mit Befunden': { ...B, pts: PTS.concat([[5, 2, 'ABC', 0, 50, 100], [6, 2, 'ABC', 1, 90, 180.5]]), lev: { 1: 1, 2: 2 }, err: [3], lines: [{ t: 260, p: 100, txt: 'Welle 2', below: false, lev: 1 }], ew: [[50, 200]], zzw: [[200, 260]],
    zz: [[[50, 100], [90, 180.5], [200, 300]]], res: { state: 'bad', rows: [{ n: 'Impuls', s: 'bad', t: 'Welle 2 zu tief', r: 'IMP-1', p: 'imp', m: 'Impuls' }] } },
  'nur das Nötigste': { v: 1, w: 800, h: 400, pts: PTS, res: { state: 'warn', rows: [] } },
};
// Unvollständige Zählungen
const OFFEN = { 'Punkte ohne Liste': { ...B, pts: 5 }, 'leerer Punkt': { ...B, pts: [null] }, 'Zählweise fehlt': { ...B, pts: [[1, 1, 'X', 1, 5, 5]] }, 'leerer Verlauf': { ...B, zz: [null] }, 'leere Linie': { ...B, lines: [null] },
  'leere Welle': { ...B, ew: [null] }, 'Fehlerliste ohne Liste': { ...B, err: 7 }, 'Zeile ohne Text': { ...B, res: { state: 'ok', rows: [{ n: 'Impuls' }] } }, 'Zeilen ohne Liste': { ...B, res: { state: 'ok', rows: 'x' } },
  'ohne Maße': { v: 1, pts: PTS }, 'Breite 0': { ...B, w: 0 } };
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 'de'], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }, 'en'], ['PC', { viewport: { width: 1360, height: 860 } }, 'de']];

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0; const fail = m => { bad++; console.log('  FEHLER ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  // ---- Datenbank
  const D = await makeDb(), IMG = new Map(), no = async (p, c, m) => { checks++; try { await p; fail(m + ': angenommen'); } catch (e) { if (!e.message.includes(c)) fail(m + ': ' + e.message); } };
  const ben = await D.user(false, 'ben@x.de'), anna = await D.user(false, 'anna@x.de'); await D.rpc(ben, 'handle_set', { p_handle: 'Ben_EW' }); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' });
  await D.rpc(ben, 'friend_request', { p_user: anna }); await D.rpc(anna, 'friend_request', { p_user: ben }); const chat = await D.rpc(ben, 'dm_open', { p_user: anna });
  let nr = 0; const file = async (b, pre) => { const n = pre + '/c' + (++nr) + '.png'; IMG.set(n, { buf: PNG, type: 'image/png' }); await D.db.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [b, n]); return n; };
  const post = async title => D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: title, p_body: '', p_kind: 'count', p_image: await file('community', ben), p_check_state: 'ok', p_check_text: 'x' });
  const dmf = await file('dm', chat + '/' + ben), dm = (count, o) => D.rpc(ben, 'dm_send', { p_chat: chat, p_body: '', p_file_path: dmf, p_file_name: 'c.png', p_file_type: 'image', p_file_size: 100, p_chart: { title: 'Mein Chart', count, path: null, state: 'ok', ...o } });
  const ids = {};
  for (const k in GUT) { ids[k] = await post(k); ok(await D.rpc(ben, 'post_count_set', { p_post: ids[k], p_data: GUT[k] }).catch(e => (console.log(e.message), false)), 'Beitrag „' + k + '“ abgelehnt');
    ok((await dm(GUT[k], { state: GUT[k].res ? GUT[k].res.state : null }).catch(() => ({}))).id, 'Privatchat „' + k + '“ abgelehnt'); }
  const op = await post('unvollständig');
  for (const k in OFFEN) { await no(D.rpc(ben, 'post_count_set', { p_post: op, p_data: OFFEN[k] }), 'bad_data', 'Beitrag „' + k + '“'); await no(dm(OFFEN[k]), 'bad_data', 'Privatchat „' + k + '“'); }
  await no(dm(B, { state: 'anders' }), 'bad_data', 'unbekannter Prüfstatus'); await no(dm(B, { path: 5 }), 'bad_data', 'Verlauf ohne Aufbau');
  await no(dm({ ...B, lev: { 1: 1 }, pts: Array.from({ length: 2600 }, (_, i) => [i, 1, 'N', 1, i + .5, i + .5]) }), 'bad_data', 'zu große Zählung');

  // ---- „Meine Charts“ und Gegenzählung (02.01.2027, Lenny)
  const save = async (count, o) => D.rpc(ben, 'chart_save', { p_id: null, p_title: 'Chart', p_image: await file('charts', ben), p_count: count, p_path: null, p_state: null, ...o });
  const leer = { v: 1, w: 800, h: 400, pts: [], lev: {} }, gz = (chart, p) => D.rpc(ben, 'counter_set', { p_post: p, p_chart: chart }), ziel = ids['Stand 03.12.'];
  const kc = (await save(leer, { p_tmpl: { v: 1, w: 800, h: 400, pts: PTS, lev: {} }, p_tmpl_by: 'Anna_EW', p_origin_kind: 'post', p_origin_id: ziel, p_counter_post: ziel })).id, mc = (await save(B)).id;
  await no(gz(kc, ziel), 'need_points', 'leere Gegenzählung');
  for (const k in GUT) { const st = GUT[k].res ? GUT[k].res.state : null; ok((await save(GUT[k], { p_state: st }).catch(() => ({}))).id, 'Meine Charts „' + k + '“ abgelehnt');
    ok((await D.rpc(ben, 'chart_save', { p_id: kc, p_title: '', p_image: null, p_count: GUT[k], p_path: null, p_state: st }).catch(() => ({}))).id === kc, 'Chart ersetzen „' + k + '“ abgelehnt');
    ok(await gz(kc, ziel).catch(() => 0), 'Gegenzählung „' + k + '“ abgelehnt'); }
  // jede Zählweise der App (PGZL)
  for (const z of ['N', 'ABC', 'TRI', 'WXY', 'TZ']) ok((await save({ ...B, pts: PTS.map(p => [p[0], p[1], z, ...p.slice(3)]) }).catch(() => ({}))).id, 'Zählweise ' + z + ' abgelehnt');
  const stand = JSON.stringify((await D.db.query('select count_data from public.charts where id = $1', [mc])).rows), gzs = JSON.stringify((await D.db.query('select count_data from public.post_counts')).rows);
  for (const k in OFFEN) { await no(save(OFFEN[k]), 'bad_data', 'Meine Charts „' + k + '“'); await no(D.rpc(ben, 'chart_save', { p_id: mc, p_title: '', p_image: null, p_count: OFFEN[k], p_path: null, p_state: null }), 'bad_data', 'Chart ersetzen „' + k + '“');
    await no(save(leer, { p_tmpl: OFFEN[k] }), 'bad_data', 'Vorlage „' + k + '“');
    // Chart, der schon vor der Prüfung gespeichert war
    await D.db.query('update public.charts set count_data = $1 where id = $2', [JSON.stringify(OFFEN[k]), kc]); checks++;
    try { await gz(kc, ziel); fail('Gegenzählung „' + k + '“: angenommen'); } catch (e) { if (!/bad_data|need_points/.test(e.message)) fail('Gegenzählung „' + k + '“: ' + e.message); } }
  ok(JSON.stringify((await D.db.query('select count_data from public.charts where id = $1', [mc])).rows) === stand, 'Chart nach abgelehntem Speichern verändert');
  ok(JSON.stringify((await D.db.query('select count_data from public.post_counts')).rows) === gzs, 'Gegenzählung nach abgelehntem Posten verändert');

  // ---- Browser: unvollständige Daten stehen schon in der Datenbank (vor der Prüfung gespeichert)
  await new Promise(r => server.listen(PORT, r)); const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  for (const [name, opt, lang] of DEV.filter(d => !process.env.NUR || d[0].includes(process.env.NUR))) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], T = Date.now(), F = (c, m) => ok(c, name + ': ' + m);
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|Failed to load/.test(m.text())) errs.push(m.text()); });
    await attach(page, D, IMG); await page.addInitScript(l => { localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.lang', JSON.stringify({ [l]: Date.now() })); sessionStorage.setItem('waveChecker.intro', '1'); }, lang);
    try { await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
      const feed = () => page.evaluate(async () => { await cmFeed('all-crypto'); await new Promise(r => setTimeout(r, 250)); const o = {}; document.querySelectorAll('.cmposts .zl[data-zl]').forEach(z => { const r = z.getBoundingClientRect();
        o[z.dataset.zl] = { labs: z.querySelectorAll('text.lab').length, bild: !!z.querySelector('image, img'), h: Math.round(r.height) }; }); return o; });
      const nur = await D.db.query('update public.posts set count_data = null where id = $1', [op]).then(feed); for (const k in GUT) F(nur[ids[k]] && nur[ids[k]].labs >= 3, '„' + k + '“ ohne Labels: ' + JSON.stringify(nur[ids[k]]));
      for (const k in OFFEN) { await D.db.query('update public.posts set count_data = $1 where id = $2', [JSON.stringify(OFFEN[k]), op]); const f = await feed();
        for (const g in GUT) F(JSON.stringify(f[ids[g]]) === JSON.stringify(nur[ids[g]]), 'neben „' + k + '“ sieht „' + g + '“ anders aus: ' + JSON.stringify(f[ids[g]]));
        F(f[op] && f[op].bild && f[op].h > 40, '„' + k + '“ zeigt sein Bild nicht: ' + JSON.stringify(f[op]));
        // Beitrag und Vollbild
        const v = await page.evaluate(async id => { await cmPost(id); await new Promise(r => setTimeout(r, 150)); const big = !!document.querySelector('.zlbig image, .zlbig img'), h1 = document.querySelector('#view').innerText.includes('unvollständig');
          zlOpen(id); const voll = !!document.querySelector('.zlv .zlvc image'); const x = document.querySelector('.zlv .zlvx'); if (x) x.click(); return { big, h1, voll, zu: !document.querySelector('.zlv') }; }, op);
        F(v.big && v.h1 && v.voll && v.zu, 'Beitrag bzw. Vollbild „' + k + '“: ' + JSON.stringify(v)); }
      // Privatchat: ein Chart mit unvollständigen Daten zwischen zwei gültigen
      const d = await page.evaluate(async ([gut, offen]) => { const out = {}; DMURL.set('b', { u: 'https://fake.storage/x', t: Date.now() + 1e7 }); CMS.v = 'dm';
        const msg = (id, count, state) => ({ id, mine: false, at: new Date().toISOString(), body: '', file: { path: 'b', type: 'image' }, chart: { title: 'Chart', count, state, path: null } });
        for (const k in offen) { CMS.dm = { chat: 1, user: { handle: 'Ben_EW' }, friend: true, list: [msg(1, gut, 'ok'), msg(2, offen[k], 'x"y'), msg(3, gut, 'warn')] }; document.querySelector('#view').innerHTML = dmChatHtml(); zlFill(document.querySelector('#view'));
          out[k] = { labs: [1, 3].map(i => document.querySelectorAll('[data-m="' + i + '"] text.lab').length), chk: [...document.querySelectorAll('.dmct .cmchk')].map(e => e.className), n: document.querySelectorAll('.dmm').length }; } return out; }, [GUT['Stand 03.12.'], OFFEN]);
      for (const k in OFFEN) F(d[k].labs.every(n => n >= 3) && d[k].n === 3 && d[k].chk.join() === (OFFEN[k].w ? 'cmchk c-ok,cmchk c-none,cmchk c-warn' : 'cmchk c-ok,cmchk c-warn') /* ohne Breite: Hinweis statt Karte */, 'Privatchat neben „' + k + '“: ' + JSON.stringify(d[k]));
      if (process.env.SHOTS) { await feed(); await page.screenshot({ path: path.join(process.env.SHOTS, 'robust-' + name + '.png') }); }
      F(await page.evaluate(() => LANG) === lang, 'Sprache nicht ' + lang); F(!errs.length, 'Fehler: ' + [...new Set(errs)].slice(0, 3).join(' | '));
    } catch (e) { fail(name + ': ' + e.message.split('\n')[0]); }
    await ctx.close(); console.log(name + ' (' + lang + ') fertig, ' + Math.round((Date.now() - T) / 1000) + ' s');
  }
  await browser.close(); server.close(); console.log(bad ? bad + ' FEHLER von ' + checks : 'OK, ' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(bad ? 1 : 0);
})();
