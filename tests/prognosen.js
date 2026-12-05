// Test „Prognosen“ im Browser (05.12.2026, Lenny): Handy (Touch), iPad (Touch) und PC (Maus), Supabase-Attrappe auf PGlite mit dem echten schema.sql
// (tests/community/browser.js) und die echte Edge Function supabase/functions/prognosen/index.ts mit nachgebauten Kursquellen (tests/prognosen/markt.js).
// Prüft mit echten Tipps: Schalter „Als Prognose markieren“ nur in Aktien/Crypto, Rohstoffe „Für Rohstoffe bald“, Gäste gesperrt; Symbolsuche mit
// Vorschlag antippen, Richtung, Ziel, Invalidierung, Frist; Prüfung im Browser (Ziel/Invalidierung vertauscht) und beim Posten mit dem aktuellen Kurs
// (freundlicher Hinweis mit Kurs); danach Kasten im Beitrag (Startkurs vom Server, Status offen, „Meinung des Verfassers …“) und in der Chat-Liste;
// Profil per Tipp auf den Namen: Trefferquote erst ab 5 ausgewerteten, sonst „Noch zu wenige“; Löschen einer offenen Prognose = zurückgezogen;
// Kontrast hell/dunkel; keine Konsolen-Fehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/prognosen.js   (npm i playwright @electric-sql/pglite)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const { makeMarkt, loadFn } = require('./prognosen/markt');
const ROOT = path.resolve(__dirname, '..'), PORT = 8836;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const GER = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ['PC', { viewport: { width: 1366, height: 800 } }]];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map(), q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows, errs = [];
  const FN = await loadFn(), K = makeMarkt(D);
  K.sym('BTCUSDT', 100000); K.sym('ETHUSDT', 4000); K.sym('AAPL', 200, { weekdays: true }); K.sym('SPY', 600, { weekdays: true }); K.sym('USD/JPY', 150.25, { weekdays: true });
  const mk = async (opt, who) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    page.on('dialog', d => d.accept());
    // Edge Function prognosen: echter Code, Anmeldung über das Token der Attrappe
    const byMail = await attach(page, D, IMG, null, async (n, uid, body) => { if (n !== 'prognosen') return { status: 404, body: {} };
      const r = await FN.handle(new Request('https://fn.test/prognosen', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }),
        k => K.ENV[k], K.f, { sleep: async () => {} });
      return { status: r.status, body: await r.json() }; });
    await page.addInitScript(() => { if (!sessionStorage.getItem('fc')) { sessionStorage.setItem('fc', '1'); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    return { ctx, page, byMail, touch: !!opt.hasTouch, who }; };
  const tap = async (d, sel) => { const l = d.page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox();
    if (!b) throw new Error(d.who + ': ' + sel + ' nicht sichtbar'); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(250); };
  const type = async (d, sel, txt) => { await tap(d, sel); await d.page.fill(sel, ''); await d.page.locator(sel).pressSequentially(txt, { delay: 15 }); await d.page.waitForTimeout(120); };
  const feed = async (d, ch) => { await d.page.evaluate(c => { community(); return cmFeed(c); }, ch); await d.page.waitForSelector('#cmnew', { timeout: 8000 }); await d.page.waitForTimeout(150); };
  const compose = async (d, ch) => { await feed(d, ch); await tap(d, '#cmnew'); await d.page.waitForSelector('.cmcw', { timeout: 5000 }); };
  // Kontrast: Text gegen den ersten nicht durchsichtigen Hintergrund darüber
  const contrast = d => d.page.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const p = cv.getImageData(0, 0, 1, 1).data; return [p[0], p[1], p[2], p[3]]; };
    const L = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const bg = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor, p = rgb(c); if (p[3] > 200) return p; } return [255, 255, 255, 255]; };
    return [...document.querySelectorAll('.fcbox .fcst, .fcbox .fcdir, .fcbox .fcfine, .fcbox dt, .fcbox dd, .fcbox .fckick, .fcstats .fcq, .fcstats .fcsub')].filter(e => e.offsetWidth).map(e => {
      const a = L(rgb(getComputedStyle(e).color)), b = L(bg(e)); return { c: e.className, r: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }; }); });
  try {
    // ---- Gast (iPad): Schalter gesperrt mit „Nur mit Konto“, Rohstoffe „bald“
    const G = await mk(GER[1][1], 'Gast');
    await compose(G, 'all-crypto');
    ok(await G.page.locator('.fcsw[disabled]').count() === 1 && /Nur mit Konto/.test(await G.page.locator('.fcsec').innerText()), 'Gast: Schalter gesperrt mit Hinweis');
    ok(await G.page.locator('#fcon').count() === 0, 'Gast: kein aktiver Schalter');
    await G.ctx.close();

    const users = {};
    for (const [name, opt] of GER) {
      console.log('· ' + name);
      const d = await mk(opt, name), mail = name.toLowerCase() + '@x.de';
      const uid = await d.page.evaluate(m => CM_FAKE_SB.__login(m), mail); users[name] = uid;
      await D.rpc(uid, 'profile_set_name', { p_name: name + ' Nutzer' }); await D.rpc(uid, 'handle_set', { p_handle: name + '_EW' }); await D.rpc(uid, 'sync_level', { p_level: 12 });
      // Rohstoffe: „Für Rohstoffe bald“, Lernen: kein Schalter
      await compose(d, 'all-rohstoffe');
      ok(/Für Rohstoffe bald/.test(await d.page.locator('.fcsec').innerText()) && await d.page.locator('.fcsw[disabled]').count() === 1, name + ': Rohstoffe „bald“ und gesperrt');
      await compose(d, 'lernen-fragen'); ok(await d.page.locator('.fcsec').count() === 0, name + ': Lernen ohne Prognose-Schalter');
      // Crypto: Schalter an
      await compose(d, 'all-crypto');
      ok(await d.page.locator('#fcon[aria-checked="false"]').count() === 1, name + ': Schalter aus');
      await type(d, '#cmtitle', 'BTC Welle 3'); await type(d, '#cmbody', 'Welle 2 ist fertig.');
      await tap(d, '#fcon'); ok(await d.page.locator('#fcon[aria-checked="true"]').count() === 1 && await d.page.locator('#fcsym').count() === 1, name + ': Schalter an, Felder da');
      ok(await d.page.locator('#cmtitle').inputValue() === 'BTC Welle 3', name + ': Titel bleibt beim Umschalten');
      // Symbolsuche: Vorschlag sofort (lokal) und vom Server (SOL nicht in der Binance-Attrappe, ETH schon)
      await type(d, '#fcsym', 'BT'); await d.page.waitForSelector('.fcsugi', { timeout: 3000 });
      ok(/BTCUSD/.test(await d.page.locator('.fcsugi').first().innerText()), name + ': Vorschlag BTCUSD');
      const sizes = await d.page.$$eval('.fcsugi, .fcopt, #fcon', L => L.map(e => e.getBoundingClientRect().height));
      ok(sizes.every(h => h >= 44), name + ': Tippflächen ≥ 44 px (' + Math.min(...sizes) + ')');
      await tap(d, '.fcsugi'); ok(/BTCUSD/.test(await d.page.locator('.fcchosen').innerText()), name + ': Symbol gewählt');
      // Aktueller Kurs mit Uhrzeit und Währung (Aktion price), Währung neben den Feldern
      const pxl = async re => { await d.page.waitForFunction(r => new RegExp(r).test((document.querySelector('#fcpx') || {}).textContent || ''), re.source, { timeout: 5000 }).catch(() => {}); return d.page.locator('#fcpx').innerText().catch(() => ''); };
      let px = await pxl(/Aktueller Kurs/);
      ok(/^Aktueller Kurs: 100\.000 USD · Stand \d\d:\d\d Uhr$/.test(px), name + ': Kurszeile BTC: ' + px);
      const cur = async () => (await d.page.$$eval('.fccur', L => L.map(e => e.textContent))).join('|');
      ok(await cur() === 'USD|USD', name + ': Währung neben Ziel und Invalidierung (Krypto): ' + await cur());
      const msg = k => d.page.locator('#fc' + k + 'm').innerText().catch(() => ''), bad = async k => (await d.page.locator('[data-fcf="' + k + '"].bad').count()) === 1;
      // Steigt mit Ziel unter dem Kurs: Feld rot mit Satz, beim Posten der Gesamt-Hinweis mit Kurs, kein Aufruf
      await tap(d, '[data-fcdir="up"]'); await type(d, '#fctg', '90000'); await type(d, '#fciv', '95000'); await tap(d, '[data-fchz="3m"]');
      ok(await d.page.locator('[data-fchz="3m"][aria-checked="true"]').count() === 1, name + ': Frist 3 Monate gewählt');
      ok(await bad('tg') && await msg('tg') === '90.000 liegt unter dem aktuellen Kurs. Bei „steigt“ muss das Ziel darüber liegen.', name + ': Ziel rot: ' + await msg('tg'));
      ok(!(await bad('iv')) && await msg('iv') === '−5,0 % zum Kurs', name + ': Invalidierung gültig mit Prozent: ' + await msg('iv'));
      ok(/steigt: Ziel ↑ · aktueller Kurs · Invalidierung ↓/.test(await d.page.locator('#fcsk').innerText()), name + ': Skizze steigt');
      const before = K.calls.length;
      await tap(d, '#cmpub'); await d.page.waitForSelector('.cmerr', { timeout: 3000 }).catch(() => {});
      ok(await d.page.locator('.cmerr').innerText().catch(() => '') === 'Das Ziel muss über dem aktuellen Kurs (100.000 USD) liegen, die Invalidierung darunter.', name + ': Hinweis steigt: ' + await d.page.locator('.cmerr').innerText().catch(() => '–'));
      ok(K.calls.length === before, name + ': keine Abfrage bei falscher Eingabe');
      ok(await d.page.locator('#fctg[aria-invalid="true"]').count() === 1, name + ': aria-invalid am Ziel');
      // Komma- und Punkt-Eingabe, Prozent: 120.000,5 bzw. 120000.5
      await type(d, '#fctg', name === 'PC' ? '120000.5' : '120.000,5'); await tap(d, '#fcsk');
      ok(!(await bad('tg')) && await msg('tg') === '+20,0 % zum Kurs', name + ': Ziel gültig (' + (name === 'PC' ? 'Punkt' : 'Komma') + '): ' + await msg('tg'));
      // Server hat inzwischen einen anderen Kurs (96.000): Invalidierung 97.000 liegt darüber → Hinweis mit Kurs vom Server, Feld rot
      K.M.BTCUSDT.P = 96000; await q1('delete from public.fc_cache');
      await type(d, '#fciv', '97000'); await tap(d, '#cmpub');
      await d.page.waitForFunction(() => { const e = document.querySelector('.cmerr'); return e && /96\.000/.test(e.textContent); }, null, { timeout: 5000 }).catch(() => {});
      ok(await d.page.locator('.cmerr').innerText().catch(() => '') === 'Das Ziel muss über dem aktuellen Kurs (96.000 USD) liegen, die Invalidierung darunter.', name + ': Hinweis vom Server: ' + await d.page.locator('.cmerr').innerText().catch(() => '–'));
      ok(await bad('iv') && await msg('iv') === '97.000 liegt über dem aktuellen Kurs. Bei „steigt“ muss die Invalidierung darunter liegen.', name + ': Invalidierung rot nach Server: ' + await msg('iv'));
      ok(+(await q1('select count(*) n from public.forecasts where user_id = $1', [uid]))[0].n === 0, name + ': nichts angelegt');
      K.M.BTCUSDT.P = 100000; await q1('delete from public.fc_cache');
      // fällt (Fall aus dem Screenshot): ETHUSD, Ziel über und Invalidierung unter dem Kurs → beide rot
      await tap(d, '#fcsymx'); await type(d, '#fcsym', 'ETH'); await d.page.waitForSelector('.fcsugi', { timeout: 3000 }); await tap(d, '.fcsugi');
      px = await pxl(/4\.000/); ok(/^Aktueller Kurs: 4\.000 USD · Stand/.test(px), name + ': Kurszeile ETH: ' + px);
      await tap(d, '[data-fcdir="down"]'); await type(d, '#fctg', '4500'); await type(d, '#fciv', '500'); await tap(d, '#fcsk');
      ok(await bad('tg') && await msg('tg') === '4.500 liegt über dem aktuellen Kurs. Bei „fällt“ muss das Ziel darunter liegen.', name + ': fällt Ziel rot: ' + await msg('tg'));
      ok(await bad('iv') && await msg('iv') === '500 liegt unter dem aktuellen Kurs. Bei „fällt“ muss die Invalidierung darüber liegen.', name + ': fällt Invalidierung rot: ' + await msg('iv'));
      ok(/fällt: Invalidierung ↑ · aktueller Kurs · Ziel ↓/.test(await d.page.locator('#fcsk').innerText()), name + ': Skizze fällt');
      await tap(d, '#cmpub'); ok(await d.page.locator('.cmerr').innerText().catch(() => '') === 'Das Ziel muss unter dem aktuellen Kurs (4.000 USD) liegen, die Invalidierung darüber.', name + ': Hinweis fällt: ' + await d.page.locator('.cmerr').innerText().catch(() => '–'));
      if (process.env.SHOTS) await d.page.screenshot({ path: path.join(process.env.SHOTS, 'faellt-rot-' + name + '.png'), fullPage: true });
      await type(d, '#fctg', '3.500,5'); await type(d, '#fciv', '4600.25'); await tap(d, '#fcsk');
      ok(await d.page.locator('.cmcw .cmerr').count() === 0, name + ': Hinweis oben verschwindet nach der Änderung');
      ok(!(await bad('tg')) && !(await bad('iv')) && await msg('tg') === '−12,5 % zum Kurs' && await msg('iv') === '+15,0 % zum Kurs', name + ': fällt gültig: ' + await msg('tg') + ' / ' + await msg('iv'));
      // Währung bei US-Aktie und Forex (nur einmal je Gerät reicht ein Markt)
      if (name !== 'PC') {
        await q1('delete from public.fc_rate'); // Minutenlimit von Twelve Data (8) gilt im Test für alle Geräte zusammen
        const [q, re, c] = name === 'Handy' ? ['AAPL', /^Aktueller Kurs: 200 USD/, 'USD|USD'] : ['USDJPY', /^Aktueller Kurs: 150,25 JPY/, 'JPY|JPY'];
        await tap(d, '#fcsymx'); await type(d, '#fcsym', q); await d.page.waitForSelector('.fcsugi', { timeout: 3000 }); await tap(d, '.fcsugi');
        px = await pxl(re); ok(re.test(px), name + ': Kurszeile ' + q + ': ' + px); ok(await cur() === c, name + ': Währung ' + q + ': ' + await cur());
      }
      // zurück zu BTC steigt, gültig posten
      await tap(d, '#fcsymx'); await type(d, '#fcsym', 'BT'); await d.page.waitForSelector('.fcsugi', { timeout: 3000 }); await tap(d, '.fcsugi'); await pxl(/100\.000/);
      await tap(d, '[data-fcdir="up"]'); await type(d, '#fctg', '120000'); await type(d, '#fciv', '80000'); await tap(d, '#fcsk');
      if (process.env.SHOTS) await d.page.screenshot({ path: path.join(process.env.SHOTS, 'formular-' + name + '.png'), fullPage: true });
      await tap(d, '#cmpub');
      await d.page.waitForSelector('.cmart .fcbox', { timeout: 6000 }).catch(() => {});
      if (process.env.SHOTS) await d.page.screenshot({ path: path.join(process.env.SHOTS, 'beitrag-' + name + '.png'), fullPage: true });
      const box = await d.page.locator('.cmart .fcbox').innerText().catch(() => '');
      ok(/BTCUSD/.test(box) && /steigt/.test(box) && /offen/.test(box) && /100\.000 USD/.test(box) && /120\.000 USD/.test(box) && /80\.000 USD/.test(box) && /3 Monate/.test(box), name + ': Kasten im Beitrag mit Währung: ' + box.replace(/\n/g, ' | '));
      ok(/Meinung des Verfassers, keine Anlageberatung\./.test(box), name + ': Hinweis keine Anlageberatung');
      const row = (await q1('select * from public.forecasts where user_id = $1', [uid]))[0];
      ok(row && +row.start_price === 100000 && +row.target === 120000 && +row.inval === 80000 && row.dir === 'up' && row.horizon === '3m' && row.status === 'open', name + ': Datenbank ' + JSON.stringify(row && { s: row.start_price, t: row.target }));
      ok(await d.page.locator('.cmart .fcbox input, .cmart .fcbox button').count() === 0, name + ': Kasten nicht änderbar');
      // Chat-Liste
      await feed(d, 'all-crypto');
      ok(/BTCUSD/.test(await d.page.locator('.cmpost .fcbox.sm').first().innerText().catch(() => '')), name + ': kleiner Kasten in der Chat-Liste');
      // Kontrast hell und dunkel (Beitrag)
      for (const th of ['light', 'dark']) {
        await d.page.evaluate(t => document.documentElement.setAttribute('data-theme', t), th);
        await d.page.evaluate(id => cmPost(id), row.post_id); await d.page.waitForSelector('.cmart .fcbox', { timeout: 5000 });
        const C = await contrast(d), low = C.filter(x => x.r < 4.5);
        ok(C.length >= 6 && !low.length, name + ' ' + th + ': Kontrast ' + JSON.stringify(low));
      }
      await d.page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
      users[name + '_d'] = d;
    }

    // ---- Profil: PC hat 6 ausgewertete kurze Prognosen (4 Treffer), Handy nur 3 → „Noch zu wenige“
    const seed = async (uid, list) => { for (const [st, h] of list) {
      const id = await D.rpc('service', 'forecast_post_create', { p_uid: uid, p_channel: 'all-aktien', p_title: 'SPY ' + st, p_body: 'Begründung', p_kind: 'text', p_image: null, p_check_state: null, p_check_text: null,
        p_fc: { symbol: 'SPY', market: 'us', source: 'twelvedata', src_symbol: 'SPY', name: null, dir: 'up', target: 700, inval: 550, horizon: h, price: 600 } });
      if (st !== 'open') await q1('update public.forecasts set status = $1, resolved_at = now() where post_id = $2', [st, id]); } };
    await seed(users.PC, [['hit', '1w'], ['hit', '1m'], ['hit', '1w'], ['hit', '1m'], ['invalid', '1w'], ['expired', '1m'], ['unclear', '1w']]);
    await seed(users.Handy, [['hit', '1w'], ['invalid', '1m'], ['expired', '1w']]);
    const P = users.PC_d, H = users.Handy_d, I = users.iPad_d;
    // iPad sieht den Beitrag des PCs und tippt auf den Namen
    const pcPost = +(await q1("select post_id from public.forecasts where user_id = $1 and symbol = 'BTCUSD'", [users.PC]))[0].post_id;
    await I.page.evaluate(id => { community(); return cmPost(id); }, pcPost); await I.page.waitForSelector('.cmart .cmwho', { timeout: 5000 });
    await tap(I, '.cmart .cmby .cmwho'); await I.page.waitForSelector('.fcstats', { timeout: 5000 }).catch(() => {});
    let kurz = await I.page.locator('.fcper[data-per="kurz"]').innerText().catch(() => '');
    ok(/4 von 6/.test(kurz) && /67 %/.test(kurz) && /1 unklar/.test(kurz), 'Profil PC kurz: ' + kurz.replace(/\n/g, ' | '));
    const mittel = await I.page.locator('.fcper[data-per="mittel"]').innerText().catch(() => '');
    ok(/Noch keine ausgewertet/.test(mittel) && /1 offen/.test(mittel), 'Profil PC mittel: ' + mittel.replace(/\n/g, ' | '));
    ok(/@PC_EW/.test(await I.page.locator('.cmsheet h2').innerText().catch(() => '')), 'Profil zeigt @Name');
    const C = await contrast(I); ok(C.length >= 3 && C.every(x => x.r >= 4.5), 'Kontrast Profil ' + JSON.stringify(C.filter(x => x.r < 4.5)));
    // Handy: eigenes Profil über das Rang-Blatt
    await H.page.evaluate(() => cmGo('fc')); await H.page.waitForSelector('.fcstats', { timeout: 5000 }).catch(() => {});
    kurz = await H.page.locator('.fcper[data-per="kurz"]').innerText().catch(() => '');
    ok(/Noch zu wenige ausgewertet \(3 von 5\)/.test(kurz), 'Profil Handy kurz: ' + kurz.replace(/\n/g, ' | '));
    ok(/Deine Prognosen/i.test(await H.page.locator(".cmsheet").innerText().catch(() => '')), 'eigenes Profil „Deine Prognosen“');
    await H.page.evaluate(() => cmSheet());
    // Rang-Blatt hat die Zeile „Meine Trefferquote“
    await H.page.evaluate(() => rkOpen()); await H.page.waitForTimeout(300);
    ok(await H.page.locator('#rkfc').count() === 1, 'Rang-Blatt: Zeile Meine Trefferquote');
    await H.page.evaluate(() => { const o = document.querySelector('.rksheet,.rkov'); if (typeof rkClose === 'function') rkClose(); });

    // ---- Zurückziehen: Handy löscht seinen offenen BTC-Beitrag
    const hRow = (await q1("select id, post_id from public.forecasts where user_id = $1 and symbol = 'BTCUSD'", [users.Handy]))[0];
    await H.page.evaluate(id => { community(); return cmPost(id); }, +hRow.post_id); await H.page.waitForSelector('.cmart', { timeout: 5000 });
    await H.page.evaluate(id => cmDel('post', id), +hRow.post_id); await H.page.waitForTimeout(600);
    const w = (await q1('select status, post_id from public.forecasts where id = $1', [hRow.id]))[0];
    ok(w && w.status === 'withdrawn' && w.post_id === null, 'Löschen → zurückgezogen ' + JSON.stringify(w));
    ok(+(await q1('select count(*) n from public.posts where id = $1', [hRow.post_id]))[0].n === 0, 'Beitrag ist weg');
    await I.page.evaluate(id => fcProfile(id), users.Handy); await I.page.waitForSelector('.fcstats', { timeout: 5000 });
    const mh = await I.page.locator('.fcper[data-per="mittel"]').innerText();
    ok(/1 zurückgezogen/.test(mh) && /0 offen/.test(mh), 'zurückgezogen für alle sichtbar: ' + mh.replace(/\n/g, ' | '));

    // ---- Community-Regeln
    await P.page.evaluate(() => recht('community-regeln')); await P.page.waitForTimeout(200);
    ok(/Prognosen sind Meinungen\. Keine Kauf- oder Verkaufsaufforderungen, keine Versprechen\./.test(await P.page.locator('#view').innerText()), 'Community-Regel zu Prognosen');
    for (const k of ['PC_d', 'Handy_d', 'iPad_d']) await users[k].ctx.close();
  } catch (e) { fail('Abbruch: ' + (e.stack || e.message)); }
  ok(!errs.length, 'Konsolen-Fehler: ' + errs.slice(0, 5).join(' / '));
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(bad ? 1 : 0);
})();
