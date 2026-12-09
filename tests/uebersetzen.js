// Test „Übersetzen“ mit echten Tipps (09.12.2026, Lenny): Handy (390 px, Touch) und PC (Maus). Supabase-Attrappe vor PGlite mit dem echten schema.sql,
// die echte Edge Function uebersetzen mit DeepL-Attrappe (tests/community/uebersetzen-fn.js: „[EN] “ vor dem Text, zählt Aufrufe).
// Prüft: Ben (Konto, App auf Englisch) sieht unter Annas deutschem Beitrag „Translate“, Tipp zeigt Titel und Text übersetzt mit „Translated with DeepL ·
// Show original“, „Show original“ zeigt wieder das Original, erneut „Translate“ ohne neuen DeepL-Aufruf; Kommentar ebenso; Cleo (anderes Konto) bekommt
// die Übersetzung aus dem Zwischenspeicher (kein DeepL-Aufruf); Privatchat Anna → Ben; Anna (Deutsch) sieht an ihrem eigenen Beitrag und an deutschen
// Texten keinen Knopf, am englischen Kommentar „Übersetzen“; Gast sieht nur „Sign in to translate“ (Tipp öffnet die Anmeldung, kein DeepL-Aufruf);
// Knopf mind. 32 px hoch, im Bild, Kontrast; keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/uebersetzen.js   (NUR=Handy bzw. NUR=PC), rund 40 s
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const { makeTrFn } = require('./community/uebersetzen-fn');
const ROOT = path.resolve(__dirname, '..'), PORT = 8831;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const lum = c => { const v = c.match(/\d*\.?\d+/g).slice(0, 3).map(x => +x / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (process.env.NUR && !name.includes(process.env.NUR)) continue;
    const T0 = Date.now(), D = await makeDb(), touch = !!opt.hasTouch, IMG = new Map();
    const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + name + ': ' + m); } };
    const acct = async (mail, handle, l) => { const id = await D.user(false, mail); await D.rpc(id, 'sync_level', { p_level: 22 }); await D.rpc(id, 'handle_set', { p_handle: handle });
      await D.rpc(id, 'progress_save', { p_data: { lang: { [l]: Date.now() } }, p_mode: 'save' }); return id; };
    const anna = await acct('anna@x.de', 'Anna_W', 'de'), ben = await acct('ben@x.de', 'BenTrader', 'en'); await acct('cleo@x.de', 'Cleo99', 'en');
    const post = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Ist das schon die Welle 3?', p_body: 'Ich bin mir nicht sicher, die Welle 2 war sehr tief.', p_kind: 'text' });
    await D.rpc(anna, 'comment_create', { p_post: post, p_name: '', p_body: 'Ich glaube, die Welle 3 kommt erst noch.' });
    await D.rpc(ben, 'comment_create', { p_post: post, p_name: '', p_body: 'I think this is already wave 3 of the impulse.' });
    await D.rpc(anna, 'friend_request', { p_user: ben }); const chat = await D.rpc(ben, 'friend_accept', { p_user: anna });
    await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Hallo Ben, wie siehst du den Chart heute?' });
    const TR = await makeTrFn(D);
    const pages = [];
    const mk = async (who, lang) => {
      const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
      await attach(page, D, IMG, null, async (n, uid, body) => n === 'uebersetzen' ? TR.call(uid, body) : { status: 404, body: {} });
      await page.addInitScript(() => { if (!sessionStorage.getItem('cmt')) { sessionStorage.setItem('cmt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
        localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
      await page.goto('http://localhost:' + PORT + '/?community=1' + (lang === 'en' ? '&lang=en' : ''));
      await page.waitForSelector('.cmchats', { timeout: 10000 });
      const P = { who, page, errs }; pages.push(P);
      P.tap = async sel => { const loc = page.locator(sel).first(); await loc.waitFor({ state: 'visible', timeout: 6000 }); await loc.evaluate(e => e.scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(80); const b = await loc.boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(300); };
      P.txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => (t || '').trim(), () => '');
      P.login = async e => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.waitForTimeout(500); };
      P.post = async () => { await page.evaluate(id => cmPost(id), post); await page.waitForSelector('.cmart', { timeout: 6000 }); await page.waitForTimeout(300); };
      P.wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
      return P;
    };
    try {
      // ---- Ben (Englisch): Beitrag
      const B = await mk('Ben', 'en'); await B.login('ben@x.de'); await B.post();
      const w0 = B.page.locator('.cmart .trw').first();
      ok(await B.txt('.cmart .trw [data-tr]') === 'Translate', 'Ben: Knopf „Translate“: ' + await B.txt('.cmart .trw'));
      const box = await w0.locator('button').boundingBox(), vw = opt.viewport.width;
      ok(box && box.height >= 32 && box.x >= 0 && box.x + box.width <= vw, 'Knopf mind. 32 px hoch und im Bild: ' + JSON.stringify(box));
      const col = await w0.locator('button').evaluate(e => { let n = e, bg = 'rgba(0, 0, 0, 0)'; while (n && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(n).backgroundColor; n = n.parentElement; } return [getComputedStyle(e).color, bg]; });
      ok(contrast(col[0], col[1]) >= 4.5, 'Kontrast Knopf ' + contrast(col[0], col[1]).toFixed(2));
      await B.tap('.cmart .trw [data-tr]');
      ok(await B.wait(() => document.querySelector('.cmart .trw.on')), 'Ben: Übersetzung erscheint');
      ok((await B.txt('.cmart h1.cmpt')) === '[EN] Ist das schon die Welle 3?', 'Titel übersetzt: ' + await B.txt('.cmart h1.cmpt'));
      ok((await B.txt('.cmart .cmbody')).startsWith('[EN] Ich bin mir nicht sicher'), 'Text übersetzt: ' + await B.txt('.cmart .cmbody'));
      ok(/^Translated with DeepL\s*·\s*Show original$/.test(await B.txt('.cmart .trw.on')), 'Hinweis: ' + await B.txt('.cmart .trw.on'));
      ok(TR.calls === 1, 'ein DeepL-Aufruf: ' + TR.calls);
      await B.tap('.cmart .trw.on [data-tro]');
      ok((await B.txt('.cmart h1.cmpt')) === 'Ist das schon die Welle 3?' && await B.txt('.cmart .trw [data-tr]') === 'Translate', 'Original anzeigen: ' + await B.txt('.cmart h1.cmpt'));
      await B.tap('.cmart .trw [data-tr]');
      ok((await B.txt('.cmart h1.cmpt')).startsWith('[EN] ') && TR.calls === 1, 'erneut Translate ohne neuen Aufruf: ' + TR.calls);
      // Kommentare: Annas deutscher mit Knopf, Bens eigener englischer ohne
      const cm = B.page.locator('.cmcm, .cmc').filter({ hasText: 'Ich glaube, die Welle 3' }).first();
      const hasCmBtn = await B.page.locator('[data-tr^="comment:"]').count();
      ok(hasCmBtn === 1, 'genau ein Knopf an Kommentaren (Annas deutscher): ' + hasCmBtn);
      await B.tap('[data-tr^="comment:"]');
      ok(await B.wait(() => [...document.querySelectorAll('.cmbody')].some(e => e.textContent.startsWith('[EN] Ich glaube'))), 'Kommentar übersetzt');
      ok(TR.calls === 2, 'Kommentar: zweiter Aufruf: ' + TR.calls); void cm;
      // ---- Cleo: Zwischenspeicher
      const C = await mk('Cleo', 'en'); await C.login('cleo@x.de'); await C.post(); await C.tap('.cmart .trw [data-tr]');
      ok(await C.wait(() => document.querySelector('.cmart .trw.on')) && (await C.txt('.cmart h1.cmpt')).startsWith('[EN] ') && TR.calls === 2, 'Cleo: aus dem Zwischenspeicher, kein DeepL-Aufruf: ' + TR.calls);
      // ---- Privatchat
      await B.page.evaluate(c => dmChat(c), chat); await B.page.waitForSelector('.dmm', { timeout: 6000 }); await B.page.waitForTimeout(300);
      ok(await B.txt('.dmm [data-tr]') === 'Translate', 'Privatchat: Knopf: ' + await B.txt('.dmm .trw'));
      await B.tap('.dmm [data-tr]');
      ok(await B.wait(() => [...document.querySelectorAll('.dmt')].some(e => e.textContent.startsWith('[EN] Hallo Ben'))), 'Privatnachricht übersetzt');
      ok(/Translated with DeepL/.test(await B.txt('.dmm .trw.on')) && TR.calls === 3, 'Privatchat: Hinweis und ein Aufruf: ' + TR.calls);
      // ---- Chat-Liste: geteilte Prognose als Ereignis in der Sprache des Lesers (Fehler 09.12.2026: lokale Variable t verdeckte t())
      const fa = await D.rpc('service', 'forecast_private_create', { p_uid: anna, p_fc: { symbol: 'BTCUSD', market: 'crypto', name: 'Bitcoin', dir: 'up', target: 120000, inval: 90000, horizon: '1m', price: 100000, source: 'binance', src_symbol: 'BTCUSDT' }, p_note: '', p_chart: null });
      await D.rpc(anna, 'forecast_share_dm', { p_id: fa, p_chat: chat });
      await B.page.evaluate(() => dmFriends()); await B.page.waitForSelector('.dmrow', { timeout: 6000 }); await B.page.waitForTimeout(300);
      ok((await B.txt('.dmrow .dmrl')) === 'Forecast BTCUSD ▲ rises', 'Chat-Liste Ben: ' + await B.txt('.dmrow .dmrl'));
      // ---- Anna (Deutsch)
      const A = await mk('Anna', 'de'); await A.login('anna@x.de'); await A.post();
      ok(!(await A.page.locator('.cmart > .trw, .cmart .trw[data-trw^="post:"]').count()), 'Anna: kein Knopf am eigenen Beitrag');
      await A.page.evaluate(() => dmFriends()); await A.page.waitForSelector('.dmrow', { timeout: 6000 }); await A.page.waitForTimeout(300);
      ok((await A.txt('.dmrow .dmrl')) === 'Du: Prognose BTCUSD ▲ steigt', 'Chat-Liste Anna: ' + await A.txt('.dmrow .dmrl'));
      await A.post();
      ok(await A.page.locator('[data-tr^="comment:"]').count() === 1 && await A.txt('[data-tr^="comment:"]') === 'Übersetzen', 'Anna: „Übersetzen“ nur am englischen Kommentar');
      // ---- Gast
      const G = await mk('Gast', 'en'); await G.post();
      ok(await G.txt('.cmart .trw [data-trlogin]') === 'Sign in to translate' && !(await G.page.locator('[data-tr]').count()), 'Gast: nur „Sign in to translate“: ' + await G.txt('.cmart .trw'));
      const c0 = TR.calls; await G.tap('.cmart .trw [data-trlogin]');
      ok(await G.wait(() => document.querySelector('.cmsheet input[type=email], .cmsh input[type=email], input[type=email]')), 'Gast: Anmeldung öffnet sich');
      ok(TR.calls === c0, 'Gast: kein DeepL-Aufruf');
      // ---- keine deutschen Reste bei englischen Lesern, keine Fehler
      for (const P of [B, C, G]) { const t = await P.page.evaluate(() => [...document.querySelectorAll('.trw')].map(e => e.textContent).join(' '));
        ok(!/Übersetz|Original anzeigen|anmelden/.test(t), P.who + ': deutsche Reste: ' + t); }
      for (const P of pages) ok(!P.errs.length, P.who + ': Konsolenfehler: ' + P.errs.slice(0, 3).join(' | '));
    } catch (e) { bad++; console.log('  FEHLER ' + name + ': ' + e.message); }
    for (const P of pages) await P.page.context().close();
    console.log(name + ': ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
