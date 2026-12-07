// Test „Emoji-Reaktionen“ mit echten Tipps (07.12.2026, Lenny). Handy (390 px, Touch) und PC (Maus), je hell und dunkel; je Lauf vier Browser
// gleichzeitig: Anna und Ben (Konten, befreundet), ein Gast ohne Anmeldung und Cleo (Konto, nicht befreundet). supabase-js ist eine Attrappe vor einer
// lokalen Datenbank (PGlite mit dem echten supabase/schema.sql, RLS). Echtzeit wie Supabase Realtime: neue Reaktion (INSERT) an jeden Browser, dessen
// Nutzer sie laut RLS lesen darf; zurückgenommene (DELETE) nur mit der id an alle.
// Prüft: Leiste mit genau den 6 Emojis (Handy: langer Druck, PC: Smiley beim Darüberfahren), Chip „🔥 1“ hervorgehoben, Live-Update bei Ben und dem
// Gast, zweite Person, zweites Emoji, Zurücknehmen live, wer hat reagiert (langer Druck bzw. Darüberfahren, ohne umzuschalten), Gast: „Zum Reagieren
// anmelden“ und nichts geändert, Reaktion auf Kommentar, Zusammenfassung im Feed, Privatchat live bei Ben, für Cleo und den Gast unsichtbar (kein
// Echtzeit-Ereignis, react_list leer), Esc bzw. Tipp daneben schließt, Kontrast der Chips/Leiste/Blase, nichts ragt aus dem Bild, keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/reaktionen.js   (npm i playwright @electric-sql/pglite; NUR=Handy bzw. NUR=dunkel)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8823;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const RUNS = []; for (const d of DEV) for (const th of ['hell', 'dunkel']) RUNS.push([d[0] + ' ' + th, d[1], th]);
const NUR = process.env.NUR;
const lum = c => { const v = c.match(/\d*\.?\d+/g).slice(0, 3).map(x => +x / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
const EMO = ['👍', '❤️', '😂', '🔥', '🎯', '🤔'];

// Attrappe von supabase-js mit Realtime-Kanälen (Ereignis und Tabelle wie postgres_changes)
const FAKE = `(()=>{const K='waveChecker.commAuth',L=[];const get=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(_){return null}};
 const set=(s,ev)=>{if(s)localStorage.setItem(K,JSON.stringify(s));else localStorage.removeItem(K);L.forEach(f=>f(ev,s))};
 const uid=()=>{const s=get();return s&&s.user.id};const CH=[];window.__rtLog=[];
 window.__rtPush=(table,ev,row)=>{window.__rtLog.push(table+':'+ev);CH.forEach(c=>c.ls.forEach(l=>{if(l.f.table!==table||(l.f.event!=='*'&&l.f.event!==ev))return;
  if(l.f.filter&&ev==='INSERT'){const[k,v]=l.f.filter.split('=eq.');if(String(row[k])!==v)return}l.cb(ev==='DELETE'?{eventType:ev,old:row,new:{}}:{eventType:ev,new:row})}))};
 window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:get()}}),
  signInAnonymously:async()=>{const id=await window.__cmUser(true,null);const s={user:{id,is_anonymous:true}};set(s,'SIGNED_IN');return{data:{session:s},error:null}},
  signInWithOtp:async()=>({error:null}),signOut:async()=>{set(null,'SIGNED_OUT');return{error:null}},
  onAuthStateChange:f=>{L.push(f);return{data:{subscription:{unsubscribe(){}}}}}},
  __login:async e=>{const id=await window.__cmUser(false,e);set({user:{id,is_anonymous:false,email:e}},'SIGNED_IN');return id},__uid:uid,
  rpc:async(n,a)=>window.__cmRpc(uid(),n,a||{}),
  channel:n=>{const c={n,ls:[],on(t,f,cb){this.ls.push({f,cb});return this},subscribe(cb){CH.push(this);if(cb)cb('SUBSCRIBED');return this}};return c},
  removeChannel:c=>{const i=CH.indexOf(c);if(i>=0)CH.splice(i,1)},
  storage:{from:()=>({upload:async()=>({data:null,error:{message:'nicht im Test'}}),remove:async()=>({data:[],error:null}),
   getPublicUrl:p=>({data:{publicUrl:'https://fake.storage/'+p}}),createSignedUrls:async ps=>({data:ps.map(p=>({path:p,signedUrl:null})),error:null})})},
  functions:{invoke:async()=>({data:null,error:{message:'nicht im Test'}})}};})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt, theme] of RUNS) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb(), touch = !!opt.hasTouch;
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    // Vorbereitung: Ben (Gold) mit Beitrag in # Crypto, Kommentar von Anna; Anna und Ben befreundet, Ben schreibt Anna; Cleo nicht befreundet
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'sync_level', { p_level: 40 }); await D.rpc(ben, 'handle_set', { p_handle: 'BenTrader' });
    const anna = await byMail('anna@x.de'); await D.rpc(anna, 'sync_level', { p_level: 22 }); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' });
    const cleo = await byMail('cleo@x.de'); await D.rpc(cleo, 'handle_set', { p_handle: 'Cleo99' });
    const seed = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC Welle 4 als Flat?', p_body: 'Was meint ihr zu dieser Zählung? Welle 4 sieht nach einem Flat aus.', p_kind: 'text' });
    const com = await D.rpc(anna, 'comment_create', { p_post: seed, p_name: '', p_body: 'Für ein Dreieck ist mir B zu tief.' });
    await D.rpc(anna, 'friend_request', { p_user: ben }); const chat = await D.rpc(ben, 'friend_accept', { p_user: anna });
    const msg = (await D.rpc(ben, 'dm_send', { p_chat: chat, p_body: 'Hast du dir die Welle 4 angesehen?' })).id;

    const pages = [];
    // Echtzeit: Reaktion gesetzt → INSERT an alle, die sie laut RLS lesen dürfen; zurückgenommen → DELETE (nur id) an alle
    async function rt(ev, row) {
      for (const P of pages) { const uid = await P.page.evaluate(() => CM_FAKE_SB.__uid()).catch(() => null);
        if (ev === 'INSERT' && !(await D.as(uid || null, tx => tx.query('select 1 from public.reactions where id = $1', [row.id]))).rows.length) continue;
        await P.page.evaluate(([e, r]) => window.__rtPush('reactions', e, r), [ev, ev === 'DELETE' ? { id: row.id } : row]).catch(() => {}); }
    }
    const mk = async (who, mail) => {
      const ctx = await browser.newContext({ ...opt, colorScheme: theme === 'dunkel' ? 'dark' : 'light' }), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept());
      await page.exposeFunction('__cmRpc', async (uid, n, a) => {
        let before = null; const col = { post: 'post_id', comment: 'comment_id', msg: 'msg_id' }[a && a.p_type];
        if (n === 'react_toggle' && col) before = (await q1('select id from public.reactions where user_id = $1 and ' + col + ' = $2 and emoji = $3', [uid, a.p_id, a.p_emoji]))[0];
        try { const d = plain(await D.rpc(uid || null, n, a));
          if (n === 'react_toggle') { if (d.on) { const row = plain((await q1('select * from public.reactions where user_id = $1 and ' + col + ' = $2 and emoji = $3', [uid, a.p_id, a.p_emoji]))[0]); setTimeout(() => rt('INSERT', row), 30); }
            else if (before) setTimeout(() => rt('DELETE', plain(before)), 30); }
          return { data: d, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
      await page.exposeFunction('__cmUser', (an, email) => an ? D.user(true) : byMail(email));
      await page.addInitScript(FAKE);
      await page.addInitScript(th => { if (!sessionStorage.getItem('cmt')) { sessionStorage.setItem('cmt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
        localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); localStorage.setItem('waveChecker.theme', th); } sessionStorage.setItem('waveChecker.intro', '1'); }, theme === 'dunkel' ? 'dark' : 'light');
      const cdp = touch ? await ctx.newCDPSession(page) : null;
      const center = async sel => { const loc = page.locator(sel).first(); await loc.waitFor({ state: 'visible', timeout: 6000 }); await loc.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(120); const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
      const tap = async sel => { const [x, y] = await center(sel); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
      const press = async (sel, dx) => { const [x, y, b] = await center(sel); const px = dx == null ? x : b.x + dx; // langer Druck (Finger ruht 700 ms)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: px, y }] }); await page.waitForTimeout(700);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(250); };
      const hover = async sel => { const [x, y] = await center(sel); await page.mouse.move(x, y); await page.waitForTimeout(450); };
      const wait = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 6000 }).then(() => true, () => false);
      const idle = () => page.waitForFunction(() => !document.querySelector('.cmload'), null, { timeout: 8000 }).catch(() => fail(who + ': lädt zu lange'));
      const chips = sel => page.evaluate(s => [...document.querySelectorAll(s + ' .rxc')].map(c => c.textContent + (c.classList.contains('on') ? '*' : '')).join(' '), sel);
      const toast = () => page.evaluate(() => { const t = document.querySelector('#toast.show'); return t ? t.textContent : ''; });
      // Leiste öffnen: Handy langer Druck auf den Inhalt, PC Smiley beim Darüberfahren
      const bar = async (target, inner) => { if (touch) await press(inner || target, 30); else { await hover(target); const vis = await page.evaluate(s => getComputedStyle(document.querySelector(s)).opacity, target + ' .rxadd');
        ok(vis === '1', who + ': Smiley beim Darüberfahren nicht sichtbar (' + target + ')'); await tap(target + ' .rxadd'); } };
      const pick = async e => { ok(await wait(() => document.querySelector('.rxbar')), who + ': Leiste nicht offen'); await tap('.rxbar .rxe[aria-label="' + e + '"]'); };
      const P = { who, ctx, page, errs, tap, press, hover, wait, idle, chips, toast, bar, pick, center };
      await page.goto('http://localhost:' + PORT + '/?community=1'); await page.waitForSelector('.cmchats'); await idle();
      if (mail) { await page.evaluate(m => CM_FAKE_SB.__login(m), mail); await page.waitForTimeout(500); await idle(); }
      pages.push(P); return P;
    };
    try {
      const A = await mk('Anna', 'anna@x.de'), B = await mk('Ben', 'ben@x.de'), G = await mk('Gast', null), C = await mk('Cleo', 'cleo@x.de');
      for (const P of [A, B, G, C]) { await P.page.evaluate(s => cmPost(s), seed); await P.page.waitForSelector('.cmart'); await P.idle(); }
      ok(await A.page.evaluate(() => !!document.querySelector('.cmart.rxt [data-rx="post:' + CMS.p.id + '"]') && !document.querySelector('.cmart .rxc')), 'Beitrag ohne Chips am Anfang');
      ok(touch ? await A.page.evaluate(() => getComputedStyle(document.querySelector('.cmart .rxadd')).display === 'none') : await A.page.evaluate(() => getComputedStyle(document.querySelector('.cmart .rxadd')).opacity === '0'), 'Smiley ohne Darüberfahren sichtbar');

      // ---- 1) Gast: Hinweis statt Leiste
      await G.bar('.cmart', '.cmart .cmbody');
      ok(/Zum Reagieren anmelden/.test(await G.toast()) && !(await G.page.$('.rxbar')), 'Gast: Hinweis fehlt bzw. Leiste offen: ' + await G.toast());

      // ---- 2) Anna reagiert 🔥 auf den Beitrag; Leiste mit genau 6 Emojis; live bei Ben und dem Gast
      await A.bar('.cmart', '.cmart .cmbody'); ok(await A.wait(() => document.querySelector('.rxbar')), 'Leiste öffnet nicht');
      const bx = await A.page.evaluate(() => { const b = document.querySelector('.rxbar'), r = b.getBoundingClientRect(); return { e: [...b.querySelectorAll('.rxe')].map(x => x.textContent), l: r.left, r: r.right, t: r.top, b: r.bottom, h: Math.min(...[...b.querySelectorAll('.rxe')].map(x => x.getBoundingClientRect().height)), w: innerWidth, H: innerHeight }; });
      ok(bx.e.join('') === EMO.join(''), 'Leiste: ' + bx.e.join(' '));
      ok(bx.l >= 0 && bx.r <= bx.w && bx.t >= 0 && bx.b <= bx.H && bx.h >= 44, 'Leiste nicht ganz im Bild bzw. Knöpfe zu klein: ' + JSON.stringify(bx));
      await A.pick('Feuer');
      ok(await A.wait(() => document.querySelector('.cmart .rxc.on')), 'eigener Chip nicht hervorgehoben');
      ok((await A.chips('.cmart')) === '🔥1*', 'Anna: ' + await A.chips('.cmart'));
      ok(await B.wait(() => /🔥1/.test([...document.querySelectorAll('.cmart .rxc')].map(c => c.textContent).join())), 'Ben sieht 🔥 nicht live');
      ok((await B.chips('.cmart')) === '🔥1', 'Ben: ' + await B.chips('.cmart'));
      ok(await G.wait(() => document.querySelector('.cmart .rxc')), 'Gast sieht 🔥 nicht live');
      ok(!(await A.page.$('.rxbar')), 'Leiste bleibt nach der Wahl offen');

      // ---- 3) Ben tippt auf den Chip (zweite Person), Anna fügt 👍 hinzu (zweites Emoji)
      await B.tap('.cmart .rxc[data-e="fire"]');
      ok((await B.chips('.cmart')) === '🔥2*', 'Ben nach Tipp: ' + await B.chips('.cmart'));
      if (touch) { await B.page.waitForTimeout(450); ok(!(await B.page.$('.rxwho')), 'Wer-Blase nach einem normalen Tipp auf den Chip (Handy)'); }
      ok(await A.wait(() => /🔥2/.test(document.querySelector('.cmart .rxs').textContent)), 'Anna sieht Ben nicht live');
      await A.bar('.cmart', '.cmart .cmbody'); await A.pick('Daumen hoch');
      ok(await A.wait(() => document.querySelectorAll('.cmart .rxc').length === 2), 'zweites Emoji fehlt');
      ok((await A.chips('.cmart')) === '👍1* 🔥2*', 'Anna mit zwei Emojis: ' + await A.chips('.cmart'));
      ok(await B.wait(() => document.querySelectorAll('.cmart .rxc').length === 2), 'Ben sieht 👍 nicht live');
      ok((await q1('select count(*)::int n from public.reactions where post_id = $1', [seed]))[0].n === 3, 'Datenbank: 3 Reaktionen');

      // ---- 4) wer hat reagiert (ohne umzuschalten)
      if (touch) await B.press('.cmart .rxc[data-e="fire"]'); else await B.hover('.cmart .rxc[data-e="fire"]');
      const who = await B.page.evaluate(() => (document.querySelector('.rxwho') || {}).textContent || '');
      ok(/@Anna_EW/.test(who) && /@BenTrader/.test(who), 'wer hat reagiert: „' + who + '“');
      ok((await B.chips('.cmart')) === '👍1 🔥2*', 'Wer-Anzeige hat umgeschaltet: ' + await B.chips('.cmart'));
      if (touch) { await B.tap('.cmart h1'); } else await B.page.mouse.move(5, 5); await B.page.waitForTimeout(200);
      ok(!(await B.page.$('.rxwho')), 'Wer-Anzeige bleibt stehen');

      // ---- 5) Gast tippt auf einen Chip
      await G.page.waitForTimeout(400); const g0 = await G.chips('.cmart'); await G.tap('.cmart .rxc[data-e="fire"]');
      ok(/Zum Reagieren anmelden/.test(await G.toast()), 'Gast-Tipp ohne Hinweis'); ok((await G.chips('.cmart')) === g0 && !/\*/.test(g0), 'Gast hat etwas geändert: ' + g0 + ' → ' + await G.chips('.cmart'));

      // ---- 6) Anna nimmt 🔥 zurück → live bei Ben (DELETE)
      await A.tap('.cmart .rxc[data-e="fire"]');
      ok((await A.chips('.cmart')) === '👍1* 🔥1', 'Anna nach Zurücknehmen: ' + await A.chips('.cmart'));
      ok(await B.wait(() => /🔥1/.test(document.querySelector('.cmart .rxs').textContent)), 'Ben sieht Zurücknehmen nicht live: ' + await B.chips('.cmart'));
      ok(await G.wait(() => /🔥1/.test(document.querySelector('.cmart .rxs').textContent)), 'Gast sieht Zurücknehmen nicht live');

      // ---- 7) Reaktion auf Kommentar (Antwort)
      await B.bar('.cmcm', '.cmcm .cmbody'); await B.pick('Lachen');
      ok(await B.wait(() => /😂1/.test(document.querySelector('.cmcm .rxs').textContent)), 'Kommentar-Reaktion fehlt');
      ok(await A.wait(() => /😂1/.test((document.querySelector('.cmcm .rxs') || {}).textContent || '')), 'Anna sieht Kommentar-Reaktion nicht live');
      ok((await q1('select count(*)::int n from public.reactions where comment_id = $1', [com]))[0].n === 1, 'Datenbank: Kommentar-Reaktion');

      // ---- 8) Kontrast hell/dunkel: Chip, eigener Chip, Leiste, Wer-Blase
      const ct = await A.page.evaluate(() => { const bg = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) && !/,\s*0\.\d+\)$/.test(c)) return c; } return getComputedStyle(document.body).backgroundColor; };
        const r = {}; for (const [k, s] of [['chip', '.cmart .rxc:not(.on)'], ['on', '.cmart .rxc.on']]) { const e = document.querySelector(s); if (e) r[k] = [getComputedStyle(e).color, bg(e)]; } r.dark = document.documentElement.dataset.theme; return r; });
      for (const k of ['chip', 'on']) ok(ct[k] && contrast(ct[k][0], ct[k][1]) >= 4.5, 'Kontrast ' + k + ' (' + theme + '): ' + JSON.stringify(ct[k]) + ' = ' + (ct[k] ? contrast(ct[k][0], ct[k][1]).toFixed(2) : '-'));
      ok(ct.dark === (theme === 'dunkel' ? 'dark' : 'light'), 'Design nicht gesetzt: ' + ct.dark);
      if (touch) await A.press('.cmart .rxc[data-e="like"]'); else await A.hover('.cmart .rxc[data-e="like"]');
      const wc = await A.page.evaluate(() => { const w = document.querySelector('.rxwho'); if (!w) return null; const s = getComputedStyle(w), r = w.getBoundingClientRect(); return [s.color, s.backgroundColor, r.left >= 0 && r.right <= innerWidth && r.top >= 0]; });
      ok(wc && contrast(wc[0], wc[1]) >= 4.5 && wc[2], 'Wer-Blase Kontrast/Lage: ' + JSON.stringify(wc));
      if (touch) await A.tap('.cmart h1'); else await A.page.mouse.move(5, 5);

      // ---- 9) Feed: Zusammenfassung
      await A.page.evaluate(() => cmFeed('all-crypto')); await A.page.waitForSelector('.cmpost'); await A.idle();
      ok(await A.wait(() => { const s = document.querySelector('.cmpost .rxsum'); return s && !s.hidden && /👍\s*1/.test(s.textContent) && /🔥\s*1/.test(s.textContent); }), 'Feed-Zusammenfassung: ' + await A.page.evaluate(() => (document.querySelector('.cmpost .rxsum') || {}).outerHTML));
      ok(!(await A.page.$('.cmpost .rxc')), 'Feed hat antippbare Chips im Beitragsknopf');

      // ---- 10) Privatchat: Anna reagiert ❤️ auf Bens Nachricht, live bei Ben; Cleo und Gast sehen nichts
      for (const P of [A, B]) { await P.page.evaluate(c => dmChat(c), chat); await P.page.waitForSelector('.dmm'); await P.idle(); }
      const n0 = { C: await C.page.evaluate(() => __rtLog.length), G: await G.page.evaluate(() => __rtLog.length) };
      await A.bar('.dmm.you', '.dmm.you .dmt'); await A.pick('Herz');
      ok(await A.wait(() => /❤️1/.test((document.querySelector('.dmm.you .rxs') || {}).textContent || '')), 'Anna: Chat-Reaktion fehlt');
      ok(await A.page.evaluate(() => { const b = document.querySelector('.dmm.you .dmb').getBoundingClientRect(), s = document.querySelector('.dmm.you .rxs').getBoundingClientRect(); return s.top >= b.bottom - 1; }), 'Chips nicht unter der Sprechblase');
      ok(await B.wait(() => /❤️1/.test((document.querySelector('.dmm.me .rxs') || {}).textContent || '')), 'Ben sieht Chat-Reaktion nicht live');
      await B.page.waitForTimeout(300);
      ok((await C.page.evaluate(() => __rtLog.length)) === n0.C && (await G.page.evaluate(() => __rtLog.length)) === n0.G, 'Echtzeit-Ereignis an Dritte bzw. Gast geschickt');
      ok(Object.keys(await D.rpc(cleo, 'react_list', { p_type: 'msg', p_ids: [msg] })).length === 0 && Object.keys(await D.rpc(null, 'react_list', { p_type: 'msg', p_ids: [msg] })).length === 0, 'react_list zeigt Dritten die Chat-Reaktion');
      ok(await C.page.evaluate(m => cmRpc('react_list', { p_type: 'msg', p_ids: [m] }).then(r => Object.keys(r).length), msg) === 0, 'Cleo liest die Chat-Reaktion im Browser');
      ok(await C.page.evaluate(m => cmRpc('react_toggle', { p_type: 'msg', p_id: m, p_emoji: 'fire' }).then(() => 'ja', e => e.message), msg) === 'no_target', 'Cleo kann im fremden Chat reagieren');
      // Ben nimmt Annas Herz nicht weg, setzt eigenes 🎯 per Leiste und nimmt es per Tipp zurück; Anna sieht beides live
      await B.bar('.dmm.me', '.dmm.me .dmt'); await B.pick('Volltreffer');
      ok(await A.wait(() => /🎯1/.test(document.querySelector('.dmm.you .rxs').textContent)), 'Anna sieht 🎯 nicht live');
      await B.tap('.dmm.me .rxc[data-e="target"]');
      ok(await A.wait(() => !/🎯/.test(document.querySelector('.dmm.you .rxs').textContent)), 'Anna sieht Zurücknehmen im Chat nicht live');
      // Esc bzw. Tipp daneben schließt die Leiste, der Chat bleibt offen
      await A.bar('.dmm.you', '.dmm.you .dmt'); ok(await A.wait(() => document.querySelector('.rxbar')), 'Leiste im Chat öffnet nicht');
      if (touch) await A.tap('#dmin'); else await A.page.keyboard.press('Escape'); // Tipp daneben (nicht auf die Leiste, die über der ersten Nachricht liegt)
      ok(!(await A.page.$('.rxbar')) && !!(await A.page.$('.cmdm')), 'Leiste schließt nicht bzw. Chat geschlossen');
      { const rr = await q1('select user_id = $2 as anna, emoji from public.reactions where msg_id = $1', [msg, anna]); ok(rr.length === 1 && rr[0].anna && rr[0].emoji === 'heart', 'Datenbank: Chat-Reaktionen ' + JSON.stringify(rr)); }
      // Wer-Blase offen, dann Ansicht wechseln: Blase muss verschwinden (Fund 07.12.2026: blieb am PC nach dem Wechsel stehen)
      if (touch) await B.press('.dmm.me .rxc'); else await B.hover('.dmm.me .rxc');
      ok(!!(await B.page.$('.rxwho')), 'Wer-Blase im Chat fehlt');
      await B.page.evaluate(() => dmBack()); await B.page.waitForSelector('.dmtabs'); await B.page.waitForTimeout(150);
      ok(!(await B.page.$('.rxwho,.rxbar')), 'Wer-Blase bleibt nach dem Ansichtswechsel stehen');

      // ---- 11) Layout und Fehler
      for (const P of [A, B, G, C]) {
        ok(await P.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), P.who + ': waagerechte Scrollleiste');
        ok(!P.errs.length, P.who + ': Konsolenfehler: ' + P.errs.slice(0, 3).join(' | '));
      }
      if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await A.page.screenshot({ path: path.join(process.env.SHOTS, name.replace(' ', '-') + '-chat.png') });
        await B.page.evaluate(s => cmPost(s), seed); await B.page.waitForSelector('.cmart .rxc'); await B.page.screenshot({ path: path.join(process.env.SHOTS, name.replace(' ', '-') + '-beitrag.png'), fullPage: true }); }
    } catch (e) { fail('Abbruch: ' + (e && e.stack || e)); }
    for (const P of pages) await P.ctx.close();
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})();
