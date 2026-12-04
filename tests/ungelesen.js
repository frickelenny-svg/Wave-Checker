// Test „Zahl neben den Chats = ungelesen“ (04.12.2026, Lenny). Supabase-Attrappe auf PGlite mit dem echten schema.sql (tests/community/browser.js).
// Anna schreibt (direkt über die Datenbank), Ben liest mit Konto auf zwei Geräten (PC mit Maus, Handy mit Touch), dazu ein Gast auf dem iPad.
// Prüft: erster Besuch ohne Zahlen; neue Beiträge und Gegenzählungen anderer zählen je Chat (eigene und ausgeblendete nicht); nur Chats mit
// Ungelesenem fett; Chat öffnen (echter Tipp) setzt die Zahl auf 0; das zweite Gerät desselben Kontos kennt den Besuch (Konto); Startseite
// „x neu“ bzw. roter Punkt = Summe; Gast: Stand im localStorage, bleibt nach Neuladen; alter Speicherstand {n: …} stört nicht; Datenbank direkt.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/ungelesen.js   (npm i playwright @electric-sql/pglite)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8835;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const PC = { viewport: { width: 1366, height: 800 } }, HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, IPAD = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map(), q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows, errs = [];
  const mk = async (opt, who) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    const byMail = await attach(page, D, IMG);
    await page.addInitScript(() => { if (!sessionStorage.getItem('ug')) { sessionStorage.setItem('ug', '1'); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    return { ctx, page, byMail, touch: !!opt.hasTouch }; };
  const list = async d => { await d.page.evaluate(() => community()); await d.page.waitForSelector('.cmchats', { timeout: 8000 }); await d.page.waitForTimeout(150);
    return d.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('button.cmch')].map(b => { const u = b.querySelector('.cmun');
      return [b.dataset.ch, { n: u ? +u.textContent : 0, bold: b.classList.contains('has') && getComputedStyle(b).fontWeight >= 600, aria: u ? u.getAttribute('aria-label') : '' }]; }))); };
  const tapCh = async (d, ch) => { const b = await d.page.locator('button.cmch[data-ch="' + ch + '"]').boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForSelector('.cmposts, .cmempty, .cmfeed', { timeout: 8000 }).catch(() => {}); await d.page.waitForTimeout(400); };
  const only = (L, want, w) => { const got = Object.fromEntries(Object.entries(L).filter(([, v]) => v.n).map(([k, v]) => [k, v.n]));
    const so = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); ok(so(got) === so(want), w + ': Zahlen ' + JSON.stringify(got) + ' statt ' + JSON.stringify(want));
    ok(Object.entries(L).every(([k, v]) => !!want[k] === v.bold), w + ': fett nur mit Ungelesenem ' + JSON.stringify(Object.entries(L).filter(([, v]) => v.bold).map(([k]) => k))); };
  try {
    const anna = await D.user(false, 'anna@x.de'); await D.rpc(anna, 'profile_set_name', { p_name: 'Anna' }); await D.rpc(anna, 'sync_level', { p_level: 30 });
    const post = (uid, ch, t) => D.rpc(uid, 'post_create', { p_channel: ch, p_name: '', p_title: t, p_body: 'Text', p_kind: 'text' });
    const ago = s => q1("update public.posts set created_at = created_at - interval '" + s + " seconds'"); // ältere Beiträge vor dem ersten Besuch
    await post(anna, 'all-crypto', 'Alt 1'); await post(anna, 'all-aktien', 'Alt 2'); await ago(3600);
    // ---- Ben, Gerät 1 (PC): erster Besuch, alter Speicherstand im alten Format
    const A = await mk(PC, 'Ben PC'); const ben = await A.page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }); await D.rpc(ben, 'handle_set', { p_handle: 'Ben_EW' });
    await A.page.evaluate(() => localStorage.setItem('waveChecker.commSeen', JSON.stringify({ n: { 'all-crypto': 0 } })));
    only(await list(A), {}, 'PC erster Besuch');
    // Anna schreibt: zwei Beiträge in Crypto, einer in Aktien; dazu ein eigener von Ben und ein ausgeblendeter
    await new Promise(r => setTimeout(r, 30));
    await post(anna, 'all-crypto', 'Neu 1'); await post(anna, 'all-crypto', 'Neu 2'); const ak = await post(anna, 'all-aktien', 'Neu 3');
    await post(ben, 'all-rohstoffe', 'Eigener'); const hid = await post(anna, 'all-rohstoffe', 'Gemeldet'); await q1('update public.posts set hidden = true where id = $1', [hid]);
    // Gegenzählung von Anna unter Bens Beitrag in Crypto zählt dort (Bens Beitrag selbst nicht)
    const bp = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Bens Zählung', p_body: 'Text', p_kind: 'text' });
    await q1("insert into public.post_counts (post_id, author_id, count_data) values ($1, $2, '{\"v\":1}'::jsonb)", [bp, anna]);
    let L = await list(A); only(L, { 'all-crypto': 3, 'all-aktien': 1 }, 'PC nach neuen Beiträgen');
    ok(L['all-crypto'].aria === '3 neue Beiträge' && L['all-aktien'].aria === '1 neuer Beitrag', 'Bildschirmleser-Text ' + L['all-crypto'].aria + ' / ' + L['all-aktien'].aria);
    // Startseite: „4 neu“ an der Insel (PC)
    await A.page.evaluate(() => { CMTZ = null; home(); }); await A.page.waitForFunction(() => { const n = document.querySelector('.icm .cmnb'); return n && !n.hidden; }, null, { timeout: 5000 }).catch(() => {});
    ok(await A.page.evaluate(() => { const n = document.querySelector('.icm .cmnb'); return n && !n.hidden && n.textContent === '4 neu'; }), 'Startseite PC: „4 neu“ fehlt');
    // Chat öffnen mit echtem Klick → zurück: Crypto ohne Zahl
    await list(A); await tapCh(A, 'all-crypto'); L = await list(A); only(L, { 'all-aktien': 1 }, 'PC nach Öffnen von Crypto');
    // ---- Ben, Gerät 2 (Handy, leerer Speicher): Konto kennt den Besuch von Crypto
    const B = await mk(HANDY, 'Ben Handy'); await B.page.evaluate(() => CM_FAKE_SB.__login('ben@x.de'));
    await B.page.evaluate(() => { CMTZ = null; home(); }); await B.page.waitForTimeout(600);
    ok(await B.page.evaluate(() => { const d = document.querySelector('#tabs .tdot'); return d && !d.hidden; }), 'Handy: roter Punkt am Reiter Community fehlt');
    L = await list(B); only(L, { 'all-aktien': 1 }, 'Handy (zweites Gerät)');
    await tapCh(B, 'all-aktien'); L = await list(B); only(L, {}, 'Handy nach Öffnen von Aktien');
    await B.page.evaluate(() => { CMTZ = null; home(); }); await B.page.waitForTimeout(600);
    ok(await B.page.evaluate(() => { const d = document.querySelector('#tabs .tdot'); return !d || d.hidden; }), 'Handy: roter Punkt bleibt nach dem Lesen');
    L = await list(A); only(L, {}, 'PC nach Lesen am Handy');
    await post(anna, 'all-aktien', 'Noch einer'); L = await list(B); only(L, { 'all-aktien': 1 }, 'Handy: neuer Beitrag nach dem Lesen');
    // ---- Gast (iPad): Stand nur im Browser
    const G = await mk(IPAD, 'Gast iPad'); L = await list(G); only(L, {}, 'Gast erster Besuch');
    ok((await q1('select count(*)::int as n from public.channel_seen s join public.profiles p on p.id = s.user_id where p.is_anon'))[0].n === 0, 'Gast: Besuch im Konto gespeichert');
    await new Promise(r => setTimeout(r, 30)); await post(anna, 'all-crypto', 'Für den Gast'); L = await list(G); only(L, { 'all-crypto': 1 }, 'Gast neuer Beitrag');
    await tapCh(G, 'all-crypto'); await G.page.reload(); await G.page.waitForSelector('#view'); L = await list(G); only(L, {}, 'Gast nach Öffnen und Neuladen');
    ok(await G.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('waveChecker.commSeen')); return !!(s && s.t && s.t['all-crypto']); }), 'Gast: Besuch nicht im localStorage');
    // ---- Datenbank direkt: ungültige Zeitpunkte, Zukunft, fremder Chat
    const r1 = plain(await D.rpc(anna, 'channel_unread', { p_seen: { 'all-crypto': 'Quatsch', 'all-aktien': '2999-01-01T00:00:00Z' } }));
    ok(r1 && r1.u && r1.seen && Object.keys(r1.seen).length >= 7, 'channel_unread liefert nicht alle Chats ' + JSON.stringify(r1));
    ok(new Date(r1.seen['all-aktien']).getFullYear() < 2999, 'Zeitpunkt in der Zukunft wird übernommen');
    let e1 = ''; try { await D.rpc(anna, 'channel_seen_set', { p_channel: 'gibtsnicht' }); } catch (e) { e1 = e.message; }
    ok(/no_channel/.test(e1), 'unbekannter Chat: ' + e1);
    ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    for (const d of [A, B, G]) await d.ctx.close();
  } catch (e) { fail('Abbruch: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
