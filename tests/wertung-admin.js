// Test „Gemeldete Wertungen“ (08.12.2026, Lenny): „Wertung falsch?“ aus „Fehler finden – Schwer“ bis zur Moderation und zur Push-Mitteilung.
// Supabase-Attrappe auf PGlite mit dem echten schema.sql (tests/community/browser.js), echte Edge Function push-senden gegen einen nachgebauten
// Push-Dienst (tests/push/hilfe.js). Je Gerät (Handy mit Touch, PC mit Maus) eine frische Datenbank:
//  1) Anna (Konto) und ein Gast melden mit echten Tipps; gespeichert mit Konto bzw. als Gast, Geräte-Kennung nur als Hash.
//  2) Push: nur der Admin bekommt „Neue Wertungsmeldung: ‚no new low‘ (Regular Flat)“, Anna (mit Abo, kein Admin) nichts.
//  3) Admin: Zähler am Knopf „Moderation“ und am Reiter „Wertungen“, je Meldung Datum, Freitext, erwartete Regel, Muster, Welle, Chart-ID, @Name bzw. „Gast“;
//     „Begriff übernehmen“ kopiert den Freitext; „Erledigt“ senkt den Zähler; „Erledigte zeigen“; Adresse aus der Mitteilung öffnet den Reiter.
//  4) Spamschutz: die 11. Meldung am Tag zeigt „Du hast heute schon 10 Meldungen geschickt“.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/wertung-admin.js   (npm i playwright @electric-sql/pglite)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const { makeUa, makeFn } = require('./push/hilfe');
const ROOT = path.resolve(__dirname, '..'), PORT = 8841;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  for (const [name, opt] of DEV) {
    const D = await makeDb(), IMG = new Map(), q = async (sql, a) => (await D.db.query(sql, a || [])).rows, errs = [], touch = !!opt.hasTouch;
    const mk = async who => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
      if (!touch) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:' + PORT });
      page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
      await attach(page, D, IMG);
      await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', '{"find-schwer":1,"find":1}'); });
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
      return { ctx, page }; };
    const tap = async (page, sel) => { await page.waitForTimeout(450); const el = page.locator(sel).first(); await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await el.boundingBox(); // mittig: die feste Leiste unten verdeckt sonst
      if (!b) return fail(name + ': nicht sichtbar ' + sel); const x = b.x + b.width / 2, y = b.y + b.height / 2;
      if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(touch ? 380 : 150); };
    // eine Runde „Fehler finden – Schwer“ (Regular Flat) mit Antwort txt auswerten und „Wertung falsch?“ zweimal antippen
    const report = async (page, txt) => {
      await page.evaluate(() => findSub('fr', 'schwer')); await page.waitForFunction(() => window.FFS && FFS.hard && document.querySelector('[data-w]'), null, { timeout: 8000 });
      const S = await page.evaluate(() => ({ id: FFS.id, wv: FFS.wv, inv: FFS.inv }));
      await tap(page, '[data-w="' + S.inv[0] + '"]'); await page.fill('#fft', txt); await page.evaluate(() => document.querySelector('#fft').blur());
      await tap(page, '#go'); await page.waitForSelector('#ffrep, #ffn', { timeout: 5000 });
      if (await page.$('#ffn')) { await tap(page, '#ffn'); await page.waitForSelector('#ffrep', { timeout: 5000 }).catch(async () => {
        throw new Error('kein „Wertung falsch?“: ' + JSON.stringify(await page.evaluate(() => ({ on: ffRepOn(), cm: CM_ON, tut: FB && FB.tut, fb: (document.querySelector('#fb') || {}).textContent })))); }); } // nicht zugeordnet: erst „Lag daneben“
      await tap(page, '#ffrep'); ok(await page.evaluate(() => !document.querySelector('#ffrept').hidden), name + ': erster Tipp erklärt');
      await tap(page, '#ffrep'); await page.waitForTimeout(500);
      return { S, t: await page.evaluate(() => (document.querySelector('#ffrept') || {}).textContent || '') }; };
    try {
      const lenny = await D.user(false, 'lenny@x.de'); await D.rpc(lenny, 'community_me'); await D.rpc(lenny, 'handle_set', { p_handle: 'Lenny_EW' }); await q('update public.profiles set is_admin = true where id = $1', [lenny]);
      const annaId = await D.user(false, 'anna@x.de'); await D.rpc(annaId, 'community_me'); await D.rpc(annaId, 'handle_set', { p_handle: 'Anna_W' });
      // Push-Abos: Lenny (Admin) und Anna; die Function stellt an einen nachgebauten Push-Dienst zu
      const UA = { lenny: await makeUa('lenny'), anna: await makeUa('anna') }, F = await makeFn(D, () => Object.values(UA));
      for (const [id, u] of [[lenny, UA.lenny], [annaId, UA.anna]]) await D.rpc(id, 'push_sub_save', { p_endpoint: u.endpoint, p_p256dh: u.p256dh, p_auth: u.auth, p_device: name });
      // ---- 1) Anna meldet mit Konto
      const A = await mk('Anna'); await A.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de'));
      const r1 = await report(A.page, 'no new low');
      ok(/Danke, gemeldet/.test(r1.t), name + ': Anna bekommt keine Bestätigung: ' + r1.t);
      let rows = await q('select * from public.ff_reports order by id');
      ok(rows.length === 1 && rows[0].user_id === annaId && rows[0].answer === 'no new low' && rows[0].pattern === 'fr' && rows[0].rule === r1.S.id && /^u:/.test(rows[0].src), name + ': Annas Meldung falsch gespeichert: ' + JSON.stringify(rows[0]));
      // ---- Gast meldet (anonyme Anmeldung in der Community)
      const G = await mk('Gast'); await G.page.evaluate(async () => { await CM_FAKE_SB.auth.signInAnonymously(); });
      await G.page.evaluate(() => cmRpc('community_me')).catch(() => {});
      const r2 = await report(G.page, 'kein neues Tief');
      rows = await q('select * from public.ff_reports order by id');
      ok(rows.length === 2 && /Danke, gemeldet/.test(r2.t), name + ': Gast-Meldung fehlt: ' + r2.t);
      // ---- 2) Push nur an den Admin
      const pr = await F.run();
      ok(pr.new.length === 2 && pr.new.every(x => x.to === 'lenny'), name + ': Push nicht nur an den Admin: ' + JSON.stringify(pr.new.map(x => x.to)));
      ok(pr.new.some(x => x.msg.title === 'Neue Wertungsmeldung: ‚no new low‘ (Regular Flat)' && x.msg.url === '/?community=1&admin=wertungen'), name + ': Text der Mitteilung: ' + JSON.stringify(pr.new.map(x => x.msg.title)));
      ok(!F.out.got.some(x => x.to === 'anna'), name + ': Anna hat eine Mitteilung bekommen');
      // ---- 3) Admin: Zähler, Liste, Begriff übernehmen, Erledigt
      const L = await mk('Lenny'); await L.page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de'));
      await L.page.evaluate(() => community()); await L.page.waitForSelector('.cmadm', { timeout: 8000 }); await L.page.waitForFunction(() => document.querySelector('.cmadm .ffcnt'), null, { timeout: 5000 }).catch(() => {});
      ok(await L.page.evaluate(() => (document.querySelector('.cmadm .ffcnt') || {}).textContent) === '2', name + ': Zähler am Knopf Moderation fehlt');
      await tap(L.page, '.cmadm'); await L.page.waitForSelector('#cmat-ff', { timeout: 8000 });
      ok(await L.page.evaluate(() => /Wertungen\s*2/.test(document.querySelector('#cmat-ff').textContent)), name + ': Zähler am Reiter fehlt');
      await tap(L.page, '#cmat-ff'); await L.page.waitForSelector('.ffad', { timeout: 8000 });
      const items = await L.page.evaluate(() => [...document.querySelectorAll('.ffad')].map(e => ({ id: +e.dataset.ffr, t: e.textContent, btn: [...e.querySelectorAll('button')].map(b => b.textContent) })));
      const ia = items.find(x => /no new low/.test(x.t)), ig = items.find(x => /kein neues Tief/.test(x.t));
      ok(items.length === 2 && ia && ig, name + ': Liste: ' + items.map(x => x.t.slice(0, 60)).join(' | '));
      ok(ia && /@Anna_W/.test(ia.t) && /Regular Flat/.test(ia.t) && /Erwartet: /.test(ia.t) && /Chart-ID #\d+/.test(ia.t) && /\d{2}\.\d{2}\.\d{2}/.test(ia.t) && /Welle \w+ gewählt/.test(ia.t), name + ': Angaben fehlen: ' + (ia && ia.t));
      ok(ig && /Gast/.test(ig.t) && !/@/.test(ig.t), name + ': Gast nicht als „Gast“: ' + (ig && ig.t));
      ok(ia && ia.btn.includes('Erledigt') && ia.btn.includes('Begriff übernehmen'), name + ': Knöpfe fehlen: ' + (ia && ia.btn));
      ok(!/IMP-|FR-\d/.test(await A.page.evaluate(() => document.querySelector('#view').textContent)), name + ': Regel-Kürzel beim Spieler sichtbar');
      // Begriff übernehmen
      await L.page.evaluate(() => { window.__copied = null; if (navigator.clipboard) navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; });
      await tap(L.page, '[data-ffr="' + ia.id + '"] button:nth-child(2)');
      ok(await L.page.evaluate(() => /^„no new low“/.test(window.__copied || '')), name + ': „Begriff übernehmen“ kopiert nicht den Freitext: ' + await L.page.evaluate(() => window.__copied));
      // Erledigt senkt den Zähler
      await tap(L.page, '[data-ffr="' + ia.id + '"] button.p'); await L.page.waitForTimeout(400);
      ok(await L.page.evaluate(id => /Wertungen\s*1/.test(document.querySelector('#cmat-ff').textContent) && !document.querySelector('[data-ffr="' + id + '"]'), ia.id), name + ': „Erledigt“ senkt den Zähler nicht');
      ok((await q('select done_at from public.ff_reports where id = $1', [ia.id]))[0].done_at, name + ': nicht als erledigt gespeichert');
      await tap(L.page, '.ffsw .pssw'); await L.page.waitForSelector('[data-ffr="' + ia.id + '"]', { timeout: 5000 }).catch(() => {});
      ok(await L.page.evaluate(id => !!document.querySelector('[data-ffr="' + id + '"]') && /Wieder offen/.test(document.querySelector('[data-ffr="' + id + '"]').textContent), ia.id), name + ': „Erledigte zeigen“ zeigt die Meldung nicht');
      await L.page.evaluate(() => cmList()); await L.page.waitForSelector('.cmadm'); await L.page.waitForTimeout(300);
      ok(await L.page.evaluate(() => (document.querySelector('.cmadm .ffcnt') || {}).textContent) === '1', name + ': Zähler am Knopf nach „Erledigt“');
      // Adresse aus der Mitteilung öffnet Moderation → Wertungen
      await L.page.goto('http://localhost:' + PORT + '/?community=1&admin=wertungen'); await L.page.waitForSelector('#cmat-ff[aria-selected="true"]', { timeout: 8000 }).catch(() => {});
      await L.page.waitForSelector('.ffad', { timeout: 5000 }).catch(() => {});
      ok(await L.page.evaluate(() => !!document.querySelector('#cmat-ff[aria-selected="true"]') && !!document.querySelector('.ffad')), name + ': Mitteilung öffnet nicht den Reiter Wertungen: ' +
        await L.page.evaluate(() => JSON.stringify({ v: CMS.v, t: CMS.admTab, url: location.href, h: (document.querySelector('#view') || {}).textContent.slice(0, 200) })));
      // ---- 4) Spamschutz: Anna hat 1, 9 weitere direkt, die 11. in der App
      for (let i = 0; i < 9; i++) await D.rpc(annaId, 'ff_report', { p_rule: 'FR-3', p_wave: 'C', p_chosen: 'C', p_verdict: 'offen', p_answer: 'x' + i, p_pattern: 'fr', p_code: '', p_dev: 'd1' });
      const r3 = await report(A.page, 'noch eine');
      ok(/heute schon 10 Meldungen/.test(r3.t), name + ': 11. Meldung ohne Hinweis: ' + r3.t);
      // Server noch ohne p_dev (schema.sql nicht ausgeführt): die App meldet einmal ohne Geräte-Kennung
      await G.page.evaluate(() => { const o = CM_FAKE_SB.rpc.bind(CM_FAKE_SB); CM_FAKE_SB.rpc = (n, a) => n === 'ff_report' && a && 'p_dev' in a ? Promise.resolve({ data: null, error: { message: 'Could not find the function public.ff_report' } }) : o(n, a); });
      const n0 = (await q('select count(*) n from public.ff_reports'))[0].n, r4 = await report(G.page, 'alter Server');
      ok(/Danke, gemeldet/.test(r4.t) && (await q('select count(*) n from public.ff_reports'))[0].n == +n0 + 1, name + ': Rückfall ohne p_dev: ' + r4.t);
      // Nicht-Admin sieht keinen Reiter
      await A.page.evaluate(() => community()); await A.page.waitForSelector('.cmchats', { timeout: 8000 });
      ok(await A.page.evaluate(() => !document.querySelector('.cmadm')), name + ': Anna sieht die Moderation');
      for (const c of [A, G, L]) await c.ctx.close();
    } catch (e) { fail(name + ': ' + e.message.split('\n')[0] + ' @ Zeile ' + ((e.stack || '').match(/wertung-admin\.js:(\d+)/) || [])[1]); }
    if (errs.length) fail(name + ': Fehler im Browser: ' + [...new Set(errs)].join(' | '));
    console.log(name + ': fertig');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
