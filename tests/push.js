// Test „Push-Mitteilungen und installierbare Web-App“ mit echten Tipps (02.12.2026, Lenny). Android-Chrome (Handy-Ansicht mit Android-Kennung,
// Touch), PC-Chrome (Maus) und eine iPhone-Attrappe (nur Kennung: Hinweis statt Abfrage). Zwei Konten in zwei Browsern (Ben, Anna), dazu Cleo
// über die Datenbank. supabase-js = Attrappe auf PGlite mit dem echten schema.sql (wie tests/freunde.js). Push-Dienst = Attrappe: Der Browser
// bekommt ein nachgebautes Abo mit echten Schlüsseln, die echte Edge Function push-senden verschlüsselt, der Test entschlüsselt und liefert die
// Mitteilung über das DevTools-Protokoll (ServiceWorker.deliverPushMessage) an den echten Service Worker /sw.js; Antippen = notificationclick.
// Prüft: Manifest, Symbole, Service Worker ohne Zwischenspeicher, keine Abfrage beim Laden, Hinweis erst im Privatchat bzw. nach einer Anfrage,
// „Später“, „Ja“ startet die Abfrage, Abo gespeichert; Nachricht, Anfrage, angenommene Anfrage, Kommentar lösen Mitteilungen aus, offener Chat
// nicht, mehrere Nachrichten zusammengefasst; Antippen öffnet genau den Chat/Beitrag/die Anfragen; Schalter wirken; „Alle aus“; Abmelden löscht
// das Abo; Startadresse aus einer Mitteilung; Anleitung „Als App installieren“ je Gerät; iPhone ohne Home-Bildschirm; Kontrast; keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/push.js   (npm i playwright @electric-sql/pglite; NUR=PC für ein Gerät)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { makeUa, makeFn } = require('./push/hilfe');
const ROOT = path.resolve(__dirname, '..'), PORT = 8814, ORIGIN = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const DEV = [['Android', { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, userAgent: AND }, 'Handy'],
  ['PC', { viewport: { width: 1366, height: 800 } }, 'PC'], ['iPhone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IOS }, 'iPhone']];
const NUR = process.env.NUR;
const lum = c => { const v = c.match(/\d*\.?\d+/g).slice(0, 3).map(x => +x / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

// Attrappe von supabase-js (Auth, rpc), wie tests/freunde.js ohne Storage und Echtzeit
const FAKE = `(()=>{const K='waveChecker.commAuth',L=[];const get=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(_){return null}};
 const set=(s,ev)=>{if(s)localStorage.setItem(K,JSON.stringify(s));else localStorage.removeItem(K);L.forEach(f=>f(ev,s))};const uid=()=>{const s=get();return s&&s.user.id};
 window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:get()}}),signInAnonymously:async()=>({error:{message:'nicht im Test'}}),
  signInWithOtp:async()=>({error:null}),signOut:async()=>{set(null,'SIGNED_OUT');return{error:null}},onAuthStateChange:f=>{L.push(f);return{data:{subscription:{unsubscribe(){}}}}}},
  __login:async e=>{const id=await window.__cmUser(e);set({user:{id,is_anonymous:false,email:e}},'SIGNED_IN');return id},__uid:uid,
  rpc:async(n,a)=>window.__cmRpc(uid(),n,a||{}),channel:n=>({on(){return this},subscribe(){return this}}),removeChannel:()=>{},
  storage:{from:()=>({list:async()=>({data:[]}),remove:async()=>({data:[]})})},functions:{invoke:async()=>({data:null,error:{message:'nicht im Test'}})}};})();`;
// Abo des Browsers nachbauen (echte Schlüssel aus dem Test), Abfrage des Browsers zählen und erlauben
const FAKEPUSH = ua => `(()=>{const K='__fakeSub',ua=${JSON.stringify(ua)};
 const mk=o=>o&&{endpoint:o.endpoint,expirationTime:null,toJSON(){return{endpoint:o.endpoint,expirationTime:null,keys:{p256dh:o.p256dh,auth:o.auth}}},unsubscribe:async()=>{localStorage.removeItem(K);window.__unsub=(window.__unsub||0)+1;return true}};
 if(window.PushManager){PushManager.prototype.getSubscription=async function(){return mk(JSON.parse(localStorage.getItem(K)||'null'))};
  PushManager.prototype.subscribe=async function(o){window.__subKey=btoa(String.fromCharCode(...new Uint8Array(o.applicationServerKey))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');window.__subVis=o.userVisibleOnly;localStorage.setItem(K,JSON.stringify(ua));return mk(ua)}}
 window.__permAsk=0;if(window.Notification)Notification.requestPermission=async function(){window.__permAsk++;await window.__grant();return 'granted'}})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const PUSH_KEY = /const PUSH_KEY='([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'js/community/mitteilungen.js'), 'utf8'))[1];
  // ---- ohne Browser: Manifest, Symbole, Service Worker
  { const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
    const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    ok(M.name === 'Wave Checker' && M.short_name === 'Wave Checker' && M.background_color === '#EAF1FF' && M.theme_color === '#1E5EFF' && M.display === 'standalone' && M.start_url === '/', 'Manifest: ' + JSON.stringify(M).slice(0, 200));
    const png = f => { const b = fs.readFileSync(path.join(ROOT, f)); return b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
    for (const i of M.icons) { const s = png(i.src.slice(1)); ok(s && s[0] + 'x' + s[1] === i.sizes, 'Symbol ' + i.src + ' ' + s); }
    ok(M.icons.some(i => i.purpose === 'maskable'), 'maskierbares Symbol fehlt');
    ok(String(png('icons/apple-touch-icon.png')) === '180,180' && String(png('icons/badge-96.png')) === '96,96', 'Apple-Touch-Icon bzw. Badge');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    ok(!/['"]fetch['"]|caches|cache\./i.test(sw) && /['"]push['"]/.test(sw) && /notificationclick/.test(sw), 'Service Worker darf nichts zwischenspeichern und keinen fetch-Handler haben');
    ok(!/VAPID_PRIVATE|"d"\s*:/.test(fs.readFileSync(path.join(ROOT, 'js/community/mitteilungen.js'), 'utf8')), 'privater Schlüssel im Browser-Code'); }

  for (const [name, opt, devName] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb(), ios = name === 'iPhone', touch = !!opt.hasTouch;
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'handle_set', { p_handle: 'WaveHunter' }); await D.rpc(ben, 'sync_level', { p_level: 12 });
    const anna = await byMail('anna@x.de'); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_W' });
    const cleo = await byMail('cleo@x.de'); await D.rpc(cleo, 'handle_set', { p_handle: 'Cleo99' });
    await D.rpc(anna, 'friend_request', { p_user: ben }); await D.rpc(ben, 'friend_accept', { p_user: anna });
    const chatAB = await D.rpc(ben, 'dm_open', { p_user: anna });
    await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: 'Hi Ben!' }); await D.rpc(ben, 'dm_list', { p_chat: chatAB });
    const post = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC Welle 4 als Flat?', p_body: 'Was meint ihr?', p_kind: 'text' });
    const UA = { ben: await makeUa('ben-' + name), anna: await makeUa('anna-' + name) };
    const F = await makeFn(D, () => Object.values(UA));

    const mk = async (who, ua) => {
      const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept());
      await page.exposeFunction('__cmRpc', async (uid, n, a) => { try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
      await page.exposeFunction('__cmUser', e => byMail(e));
      await page.exposeFunction('__grant', () => ctx.grantPermissions(['notifications'], { origin: ORIGIN }));
      await page.addInitScript(FAKE); await page.addInitScript(FAKEPUSH({ endpoint: ua.endpoint, p256dh: ua.p256dh, auth: ua.auth }));
      await page.addInitScript(() => { if (!sessionStorage.getItem('cmt')) { sessionStorage.setItem('cmt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
        localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
      const cdp = await ctx.newCDPSession(page), regs = new Map();
      cdp.on('ServiceWorker.workerRegistrationUpdated', e => e.registrations.forEach(r => regs.set(r.scopeURL, r.registrationId)));
      await cdp.send('ServiceWorker.enable');
      const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
      const wait = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 6000 }).then(() => true, async () => { if (process.env.DBG) console.log('ZUSTAND', who, await page.evaluate(() => JSON.stringify({ v: typeof CMS !== 'undefined' && CMS.v, dm: typeof CMS !== 'undefined' && CMS.dm && { chat: CMS.dm.chat, err: CMS.dm.err, n: CMS.dm.list && CMS.dm.list.length }, p: typeof CMS !== 'undefined' && CMS.p && CMS.p.id, err: typeof CMS !== 'undefined' && CMS.err, s: location.search, me: typeof CMS !== 'undefined' && CMS.me && CMS.me.handle })).catch(e => e.message)); return false; });
      const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => t || '', () => '');
      const notes = () => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); return r ? (await r.getNotifications()).map(n => ({ title: n.title, body: n.body, tag: n.tag, url: n.data && n.data.url })) : null; });
      // Mitteilung zustellen wie der Push-Dienst (Inhalt = von der Function verschlüsselt, vom Test entschlüsselt)
      const deliver = async msg => { const id = regs.get(ORIGIN + '/'); if (!id) return fail(who + ': Service Worker nicht registriert');
        await cdp.send('ServiceWorker.deliverPushMessage', { origin: ORIGIN, registrationId: id, data: JSON.stringify(msg) });
        for (let i = 0; i < 25; i++) { if ((await notes() || []).some(n => n.tag === msg.tag)) return true; await page.waitForTimeout(200); }
        if (process.env.DBG) { const sw = ctx.serviceWorkers()[0]; console.log('SW-Test', sw && await sw.evaluate(async () => { try { await self.registration.showNotification('x', { tag: 'x' }); return 'ok ' + Notification.permission; } catch (e) { return 'Fehler ' + e.message + ' ' + Notification.permission; } }), [...regs]); }
        return false; };
      // Antippen der Mitteilung: notificationclick im echten Service Worker
      const click = async tag => { const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 5000 }); if (process.env.DBG) console.log('SW', ctx.serviceWorkers().map(w => w.url()));
        return sw.evaluate(async t => { const n = (await self.registration.getNotifications()).find(x => x.tag === t); if (!n) return false;
          try { self.dispatchEvent(new NotificationEvent('notificationclick', { notification: n })); } catch (e) { return 'Fehler ' + e.message; } return true; }, tag); };
      const login = async e => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.waitForTimeout(400); };
      return { who, ctx, page, errs, tap, wait, txt, notes, deliver, click, login, regs };
    };
    const B = await mk('Ben', UA.ben), A = await mk('Anna', UA.anna);
    const subs = async uid => (await q1('select endpoint, device from public.push_subs where user_id = $1', [uid]));
    const runFor = async who => { const r = await F.run(); return r.new.filter(x => x.to.startsWith(who)); };
    try {
      // ---- 1) Laden: Manifest, Service Worker, keine Abfrage, kein Hinweis
      await B.page.goto(ORIGIN + '/?community=1'); await B.page.waitForSelector('.cmchats'); await B.login('ben@x.de');
      ok(await B.wait(() => navigator.serviceWorker.getRegistration('/').then(r => !!(r && r.active))), 'Service Worker /sw.js nicht aktiv');
      ok(await B.page.evaluate(() => document.querySelector('link[rel=manifest]').href.endsWith('/manifest.webmanifest') && !!document.querySelector('link[rel=apple-touch-icon]') && document.querySelector('meta[name=theme-color]').content === '#1E5EFF'), 'Manifest/Apple-Touch-Icon/Theme fehlt im Kopf');
      ok(await B.page.evaluate(async () => (await fetch('/manifest.webmanifest')).ok && (await fetch('/icons/icon-192.png')).ok), 'Manifest bzw. Symbol nicht ladbar');
      ok(await B.page.evaluate(() => window.__permAsk === 0 && !document.querySelector('.psask')), 'Abfrage bzw. Hinweis beim Laden');
      ok(await B.page.evaluate(() => Notification.permission) === 'default', 'Erlaubnis sollte noch offen sein');

      // ---- 2) Rang-Blatt: Als App installieren, Mitteilungen
      await B.tap('#rkb'); await B.page.waitForSelector('.rks #rkpush .rkh');
      ok(await B.wait(() => !/Lädt/.test(document.querySelector('#rkpush').textContent)), 'Mitteilungen im Konto lädt zu lange');
      const panel = await B.txt('#rkpush');
      ok(ios ? /Home-Bildschirm/.test(panel) && !!(await B.page.$('#rkpush #pshow')) : !!(await B.page.$('#rkpush #pson')) && /Privatnachrichten/.test(panel), 'Konto-Bereich Mitteilungen: ' + panel);
      ok(/Als App installieren/.test(await B.txt('.psinst')), 'Hinweis „Als App installieren“ fehlt');
      await B.tap('#psinstb'); await B.page.waitForSelector('.pshow');
      const how = await B.txt('.pshow');
      ok(ios ? /Teilen/.test(how) && /Zum Home-Bildschirm/.test(how) : name === 'Android' ? /⋮/.test(how) && /App installieren/.test(how) : /Adressleiste/.test(how), 'Anleitung je Gerät: ' + how.slice(0, 160));
      await B.tap('.pshow #psok'); ok(!(await B.page.$('.pshow')), 'Anleitung schließt nicht');
      await B.page.keyboard.press('Escape'); await B.page.waitForTimeout(200);

      // ---- 3) Hinweis erst im Privatchat; „Später“
      await B.page.evaluate(() => dmFriends('chats')); await B.page.waitForSelector('.dmrow[data-chat]');
      ok(!(await B.page.$('.psask')), 'Hinweis schon in der Freunde-Liste');
      await B.tap('.dmrow[data-chat="' + chatAB + '"]'); ok(await B.wait(() => !!document.querySelector('.cmdm .psask')), 'Hinweis im Privatchat fehlt');
      const ask = await B.txt('.psask');
      ok(/Mitteilungen bei neuen Nachrichten\?/.test(ask) && (ios ? /Home-Bildschirm/.test(ask) && /So geht/.test(ask) : /Ja/.test(ask)) && /Später/.test(ask), 'Text Hinweis: ' + ask);
      ok(await B.page.evaluate(() => window.__permAsk === 0), 'Abfrage schon vor „Ja“');
      const cs = await B.page.evaluate(() => { const s = document.querySelector('.psask .pstx span'), b = document.querySelector('.psask'); return [getComputedStyle(s).color, getComputedStyle(b).backgroundColor]; });
      ok(contrast(cs[0], cs[1]) >= 4.5, 'Kontrast Hinweis ' + contrast(cs[0], cs[1]).toFixed(2));
      await B.tap('.psask [data-ps="later"]'); ok(!(await B.page.$('.psask')), '„Später“ blendet nicht aus');
      await B.tap('#dmback'); await B.page.waitForSelector('.dmrow[data-chat]'); await B.tap('.dmrow[data-chat="' + chatAB + '"]'); await B.page.waitForTimeout(500);
      ok(!(await B.page.$('.psask')), 'nach „Später“ gleich wieder gefragt');
      await B.tap('#dmback'); await B.page.waitForSelector('.dmrow[data-chat]');
      if (ios) { // iPhone ohne Home-Bildschirm: Anleitung statt Abfrage, sonst nichts
        await B.page.evaluate(() => localStorage.removeItem('waveChecker.pushAsk'));
        await B.tap('.dmrow[data-chat="' + chatAB + '"]'); await B.page.waitForSelector('.psask');
        await B.tap('.psask [data-ps="howto"]'); ok(await B.wait(() => /Zum Home-Bildschirm/.test((document.querySelector('.pshow') || {}).textContent || '')), 'iPhone: Anleitung fehlt');
        ok(await B.page.evaluate(() => window.__permAsk === 0 && !localStorage.getItem('__fakeSub')), 'iPhone: Abfrage trotz fehlendem Home-Bildschirm');
        await B.page.keyboard.press('Escape');
        console.log(name + ': fertig (' + ((Date.now() - T) / 1000).toFixed(1) + ' s)'); continue;
      }

      // ---- 4) Anfrage senden → Hinweis → „Ja“ → Abfrage → Abo gespeichert
      await B.page.evaluate(() => localStorage.setItem('waveChecker.pushAsk', JSON.stringify({ later: Date.now() - 15 * 864e5 })));
      await B.tap('#dmt-search'); await B.page.fill('#dmq', 'Cleo'); await B.page.locator('#dmq').dispatchEvent('input');
      await B.page.waitForSelector('.dmact[data-rel="none"]'); await B.tap('.dmact[data-rel="none"]');
      ok(await B.wait(() => !!document.querySelector('.psask [data-ps="yes"]')), 'Hinweis nach gesendeter Anfrage fehlt');
      await B.tap('.psask [data-ps="yes"]');
      ok(await B.wait(() => window.__permAsk === 1 && !!localStorage.getItem('waveChecker.pushEp')), '„Ja“ startet keine Abfrage bzw. kein Abo');
      ok(await B.page.evaluate(() => window.__subVis === true && window.__subKey) === PUSH_KEY, 'Abo nicht mit dem öffentlichen VAPID-Schlüssel');
      let S = await subs(ben); ok(S.length === 1 && S[0].endpoint === UA.ben.endpoint && S[0].device === devName, 'Abo Ben: ' + JSON.stringify(S));
      ok(!(await B.page.$('.psask')), 'Hinweis bleibt nach „Ja“');

      // ---- 5) Anna schaltet im Rang-Blatt ein
      await A.page.goto(ORIGIN + '/?community=1'); await A.page.waitForSelector('.cmchats'); await A.login('anna@x.de');
      await A.tap('#rkb'); await A.page.waitForSelector('#rkpush #pson'); await A.tap('#rkpush #pson');
      ok(await A.wait(() => document.querySelectorAll('#rkpush .pssw').length === 6), 'Schalter nach dem Einschalten fehlen'); // seit 05.12.2026 mit „Wochenrückblick“, seit 09.12.2026 „Neuer EW-Marathon“
      ok((await subs(anna)).length === 1, 'Abo Anna fehlt');
      ok((await A.page.locator('#rkpush .pssw').allTextContents()).join('|') === 'Privatnachrichten|Freundschaftsanfragen|Antworten auf meine Beiträge|Meine Prognosen ausgewertet|Wochenrückblick am Sonntagabend|Neuer EW-Marathon am Montag', 'Schalter-Texte');
      ok(await A.page.locator('#rkpush [data-pp="wk"]').getAttribute('aria-checked') === 'false', 'Wochenrückblick anfangs aus');
      await A.page.keyboard.press('Escape');

      // ---- 6) Cleo nimmt Bens Anfrage an → Mitteilung → Antippen öffnet den Chat mit Cleo
      await B.page.evaluate(() => cmList()); await B.page.waitForSelector('.cmchats');
      await D.rpc(cleo, 'friend_accept', { p_user: ben });
      let got = await runFor('ben'); const chatBC = Number((await q1('select id from public.dm_chats where (a=$1 and b=$2) or (a=$2 and b=$1)', [ben, cleo]))[0].id);
      ok(got.length === 1 && got[0].msg.title === 'Anfrage angenommen' && /@Cleo99/.test(got[0].msg.body), 'angenommen: ' + JSON.stringify(got));
      if (got[0]) { ok(await B.deliver(got[0].msg), 'Mitteilung „angenommen“ nicht angezeigt');
        const NN = await B.notes(); if (process.env.DBG) console.log('NOTES', JSON.stringify(NN), got[0].msg.tag); const n = NN.find(x => x.tag === got[0].msg.tag); ok(n && n.title === 'Anfrage angenommen', 'angezeigte Mitteilung: ' + JSON.stringify(n));
        ok(await B.click(got[0].msg.tag) === true, 'Antippen');
        ok(await B.wait(c => typeof CMS !== 'undefined' && CMS.v === 'dm' && CMS.dm && CMS.dm.chat === c && !!document.querySelector('.cmdm .dmht b'), chatBC), 'Antippen öffnet nicht den Chat mit Cleo');
        ok(/@Cleo99/.test(await B.txt('.dmht')), 'Chat-Kopf: ' + await B.txt('.dmht')); }

      // ---- 7) Privatnachricht → Mitteilung „@Anna_W: …“ → Antippen öffnet genau den Chat
      await B.page.evaluate(() => cmList()); await B.page.waitForSelector('.cmchats'); await B.page.waitForTimeout(300);
      await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: 'Hast du dir den Count angesehen?' });
      got = await runFor('ben');
      ok(got.length === 1 && got[0].msg.title === '@Anna_W' && got[0].msg.body === 'Hast du dir den Count angesehen?', 'Nachricht: ' + JSON.stringify(got));
      ok((await runFor('anna')).length === 0, 'Absenderin bekommt etwas');
      if (got[0]) { ok(await B.deliver(got[0].msg), 'Nachricht nicht angezeigt'); ok(await B.click(got[0].msg.tag) === true, 'Antippen Nachricht');
        ok(await B.wait(c => CMS.v === 'dm' && CMS.dm && CMS.dm.chat === c && /Count angesehen/.test((document.querySelector('#dmlist') || {}).textContent || ''), chatAB), 'Antippen öffnet nicht den Chat mit Anna'); }

      // ---- 8) Chat offen → keine Mitteilung
      ok(await B.wait(c => true, null, 500) && (await q1('select at from public.push_here where user_id = $1 and chat_id = $2', [ben, chatAB]))[0]?.at, 'Chat offen nicht gemeldet');
      await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: 'Siehst du das gerade?' });
      ok((await runFor('ben')).length === 0, 'Mitteilung trotz offenem Chat');
      // ---- 9) Chat verlassen → mehrere Nachrichten zusammengefasst
      await B.tap('#dmback'); await B.page.waitForSelector('.dmrow');
      ok(!(await q1('select at from public.push_here where user_id = $1 and chat_id = $2', [ben, chatAB]))[0].at, 'Verlassen nicht gemeldet');
      for (const t of ['Welle 3?', 'Oder Welle C?', 'Melde dich!']) await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: t });
      got = await runFor('ben');
      ok(got.length === 1 && got[0].msg.title === '4 neue Nachrichten von @Anna_W' && got[0].msg.body === 'Melde dich!', 'zusammengefasst (mit der ungelesenen aus dem offenen Chat): ' + JSON.stringify(got.map(x => x.msg)));
      if (got[0]) { await B.deliver(got[0].msg); const L = (await B.notes()).filter(x => x.tag === 'dm-' + chatAB);
        ok(L.length === 1 && L[0].title === '4 neue Nachrichten von @Anna_W', 'gleiche Mitteilung ersetzt: ' + JSON.stringify(L)); }

      // ---- 10) Anfrage an Anna → Mitteilung → Antippen öffnet Freunde → Anfragen
      await D.rpc(cleo, 'friend_request', { p_user: anna });
      got = await runFor('anna');
      ok(got.length === 1 && got[0].msg.title === 'Neue Freundschaftsanfrage' && /@Cleo99/.test(got[0].msg.body), 'Anfrage: ' + JSON.stringify(got));
      if (got[0]) { ok(await A.deliver(got[0].msg), 'Anfrage nicht angezeigt'); ok(await A.click('req') === true, 'Antippen Anfrage');
        ok(await A.wait(() => CMS.v === 'friends' && CMS.frTab === 'req' && !!document.querySelector('.dmreq[data-req]')), 'Antippen öffnet nicht die Anfragen'); }

      // ---- 11) Kommentar unter Bens Beitrag → Mitteilung → Antippen öffnet den Beitrag
      await D.rpc(anna, 'comment_create', { p_post: post, p_name: '', p_body: 'Für mich eher ein Zigzag.' });
      got = await runFor('ben');
      ok(got.length === 1 && /hat geantwortet/.test(got[0].msg.title) && /Zigzag/.test(got[0].msg.body), 'Kommentar: ' + JSON.stringify(got));
      if (got[0]) { ok(await B.deliver(got[0].msg), 'Kommentar nicht angezeigt'); ok(await B.click('reply-' + post) === true, 'Antippen Kommentar');
        ok(await B.wait(p => CMS.v === 'post' && CMS.p && CMS.p.id === p && /Zigzag/.test(document.querySelector('#view').textContent), post), 'Antippen öffnet nicht den Beitrag'); }

      // ---- 12) Schalter: Privatnachrichten aus → keine Mitteilung; wieder an
      await B.tap('#rkb'); await B.page.waitForSelector('#rkpush .pssw[data-pp="dm"]');
      ok(await B.page.getAttribute('#rkpush .pssw[data-pp="dm"]', 'aria-checked') === 'true', 'Schalter Privatnachrichten nicht an');
      await B.tap('#rkpush .pssw[data-pp="dm"]');
      ok(await B.wait(() => document.querySelector('#rkpush .pssw[data-pp="dm"]').getAttribute('aria-checked') === 'false'), 'Schalter wechselt nicht');
      await B.page.waitForTimeout(300);
      ok((await q1('select dm, req, reply from public.push_prefs where user_id = $1', [ben]))[0].dm === false, 'Einstellung nicht gespeichert');
      await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: 'Still?' });
      ok((await runFor('ben')).length === 0, 'Mitteilung trotz Schalter aus');
      await B.tap('#rkpush .pssw[data-pp="reply"]'); await B.page.waitForTimeout(300);
      await D.rpc(cleo, 'comment_create', { p_post: post, p_name: '', p_body: 'Dreieck!' });
      ok((await runFor('ben')).length === 0, 'Antwort trotz Schalter aus');
      await B.tap('#rkpush .pssw[data-pp="dm"]'); await B.tap('#rkpush .pssw[data-pp="reply"]'); await B.page.waitForTimeout(300);
      ok(JSON.stringify((await q1('select dm, req, reply from public.push_prefs where user_id = $1', [ben]))[0]) === '{"dm":true,"req":true,"reply":true}', 'Schalter wieder an');
      const sw = await B.page.evaluate(() => { const i = document.querySelector('#rkpush .pssw i'), b = i.getBoundingClientRect(), r = i.closest('.pssw').getBoundingClientRect(); return [b.width, b.height, r.height]; });
      ok(sw[2] >= 44 && sw[0] >= 40, 'Schalter zu klein: ' + sw);
      await B.page.keyboard.press('Escape');

      // ---- 13) Startadresse aus einer Mitteilung (neues Fenster)
      await B.page.goto(ORIGIN + '/?community=1&dm=' + chatAB);
      ok(await B.wait(c => typeof CMS !== 'undefined' && CMS.v === 'dm' && CMS.dm && CMS.dm.chat === c && !!document.querySelector('.dmm'), chatAB), 'Adresse &dm= öffnet den Chat nicht');
      ok(await B.page.evaluate(() => location.search) === '?community=1', 'Adresse nicht aufgeräumt');
      await B.page.goto(ORIGIN + '/?community=1&post=' + post);
      ok(await B.wait(p => typeof CMS !== 'undefined' && CMS.v === 'post' && CMS.p && CMS.p.id === p, post), 'Adresse &post= öffnet den Beitrag nicht');

      // ---- 14) „Alle Mitteilungen aus“ → alle Abos weg, kein Hinweis mehr
      await B.tap('#rkb'); await B.page.waitForSelector('#rkpush #psoff'); await B.tap('#rkpush #psoff');
      ok(await B.wait(() => !!document.querySelector('#rkpush #pson')), '„Alle aus“: Knopf Einschalten fehlt danach');
      ok((await subs(ben)).length === 0 && await B.page.evaluate(() => !localStorage.getItem('__fakeSub') && JSON.parse(localStorage.getItem('waveChecker.pushAsk')).off === true), '„Alle aus“ löscht nicht alles');
      await B.page.keyboard.press('Escape');
      await B.page.evaluate(c => dmChat(c), chatAB); await B.page.waitForTimeout(600);
      ok(!(await B.page.$('.psask')), 'nach „Alle aus“ wieder gefragt');
      await D.rpc(anna, 'dm_send', { p_chat: chatAB, p_body: 'Niemand da?' }); await B.page.evaluate(() => dmBack());
      ok((await runFor('ben')).length === 0, 'Mitteilung nach „Alle aus“');

      // ---- 15) Abmelden löscht das Abo dieses Geräts
      await A.tap('#rkb'); await A.page.waitForSelector('#rkout'); await A.tap('#rkout');
      ok(await A.wait(() => !localStorage.getItem('waveChecker.pushEp')), 'Abmelden: Gerät noch gemerkt');
      ok((await subs(anna)).length === 0, 'Abmelden löscht das Abo nicht');
      ok(F.out.bad.length === 0, 'Zustellung: ' + F.out.bad.join('; '));
      for (const P of [A, B]) ok(!P.errs.length, P.who + ': Konsolenfehler ' + P.errs.slice(0, 3).join(' | '));
    } catch (e) { fail('Abbruch: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); }
    finally { await A.ctx.close(); await B.ctx.close(); }
    console.log(name + ': fertig (' + ((Date.now() - T) / 1000).toFixed(1) + ' s)');
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' von ' + checks + ' Prüfungen fehlgeschlagen' : 'Alle ' + checks + ' Prüfungen bestanden', '(' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
