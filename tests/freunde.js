// Test „Freunde und Privatchats“ mit echten Tipps (01.12.2026, Lenny). Handy, iPad (Touch) und PC (Maus), je zwei Browser (Anna und Ben) gleichzeitig.
// supabase-js wird durch eine Attrappe ersetzt, die jeden Aufruf an eine lokale Datenbank (PGlite) mit dem echten supabase/schema.sql weitergibt
// (anon/authenticated mit Row Level Security). Echtzeit: Nach jedem Schreiben schickt der Test die neue Zeile an jeden Browser, dessen Nutzer sie laut
// RLS lesen darf (wie Supabase Realtime). Dateien liegen im Speicher des Tests, signierte Links nur, wenn die Lese-Regel des Buckets es erlaubt.
// Prüft: Gast sieht Hinweis, @Name nach der Anmeldung (frei/vergeben live), Suche und Anfrage, Anfrage über „Person +“ am Beitrag (nicht am eigenen
// Namen, nicht bei Gästen), roter Zähler in Echtzeit, Annehmen, Chat in Echtzeit in beide Richtungen, Ungelesenes, Bild (verkleinert) und PDF, PDF über
// 5 MB abgelehnt (App und Bucket), falsche PDF, Dritter liest nichts, Melden → Admin sieht nur die gemeldeten Nachrichten, Blockieren verhindert alles,
// Datenschutz-Absatz, Kontrast hell/dunkel, keine waagerechte Scrollleiste, keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/freunde.js   (npm i playwright @electric-sql/pglite; NUR=PC für ein Gerät)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8812;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const lum = c => { const v = c.match(/\d*\.?\d+/g).slice(0, 3).map(x => +x / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
const LIMIT = { community: 262144, dm: 5242880 }, MIME = { dm: ['image/jpeg', 'image/webp', 'image/png', 'application/pdf'] };

// Attrappe von supabase-js (Auth, rpc, Storage mit Buckets und signierten Links, Realtime-Kanäle)
const FAKE = `(()=>{const K='waveChecker.commAuth',L=[];const get=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(_){return null}};
 const set=(s,ev)=>{if(s)localStorage.setItem(K,JSON.stringify(s));else localStorage.removeItem(K);L.forEach(f=>f(ev,s))};
 const uid=()=>{const s=get();return s&&s.user.id};const CH=window.__rtCh=[];
 window.__rtPush=(table,row)=>{CH.forEach(c=>c.ls.forEach(l=>{if(l.f.table!==table)return;if(l.f.filter){const[k,v]=l.f.filter.split('=eq.');if(String(row[k])!==v)return}l.cb({eventType:'INSERT',new:row})}))};
 window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:get()}}),
  signInAnonymously:async()=>{const id=await window.__cmUser(true,null);const s={user:{id,is_anonymous:true}};set(s,'SIGNED_IN');return{data:{session:s},error:null}},
  signInWithOtp:async o=>{window.__cmOtp=o;return{error:null}},signOut:async()=>{set(null,'SIGNED_OUT');return{error:null}},
  onAuthStateChange:f=>{L.push(f);return{data:{subscription:{unsubscribe(){}}}}}},
  __login:async e=>{const id=await window.__cmUser(false,e);set({user:{id,is_anonymous:false,email:e}},'SIGNED_IN');return id},__uid:uid,
  rpc:async(n,a)=>window.__cmRpc(uid(),n,a||{}),
  channel:n=>{const c={n,ls:[],on(t,f,cb){this.ls.push({f,cb});return this},subscribe(cb){CH.push(this);if(cb)cb('SUBSCRIBED');return this}};return c},
  removeChannel:c=>{const i=CH.indexOf(c);if(i>=0)CH.splice(i,1)},
  storage:{from:b=>({upload:async(p,blob,o)=>{const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(',')[1]);fr.readAsDataURL(blob)});return window.__cmUp(uid(),b,p,b64,blob.size,(o&&o.contentType)||blob.type)},
   remove:async ps=>window.__cmRm(uid(),b,ps),getPublicUrl:p=>({data:{publicUrl:'https://fake.storage/'+p}}),
   createSignedUrls:async(ps)=>window.__cmSign(uid(),b,ps)})},
  functions:{invoke:async()=>({data:null,error:{message:'nicht im Test'}})}};})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb(), FILES = new Map(); // Pfad → {buf, type, bucket}
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    // Vorbereitung: Ben (Gold) mit Beitrag in # Crypto, Kommentar eines Gasts und von Anna; Cleo (Dritte) mit @Namen; Lenny = Admin
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }); await D.rpc(ben, 'sync_level', { p_level: 40 });
    const anna = await byMail('anna@x.de'); await D.rpc(anna, 'sync_level', { p_level: 22 });
    const cleo = await byMail('cleo@x.de'); await D.rpc(cleo, 'handle_set', { p_handle: 'Cleo99' });
    const adm = await byMail('lenny@x.de'); await D.rpc(adm, 'handle_set', { p_handle: 'Lenny_W' }); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const gx = await D.user(true);
    const seed = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC Welle 4 als Flat?', p_body: 'Was meint ihr?', p_kind: 'text' });
    await D.grpc(gx, 'comment', { p_post: seed, p_name: 'Gast_Lisa', p_body: 'Sieht gut aus.' });

    const pages = [];
    const mk = async who => {
      const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept());
      await page.exposeFunction('__cmRpc', async (uid, n, a) => { try { const d = plain(await D.rpc(uid || null, n, a)); rt(n, d, uid).catch(() => {}); return { data: d, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
      await page.exposeFunction('__cmUser', (an, email) => an ? D.user(true) : byMail(email));
      await page.exposeFunction('__cmUp', async (uid, b, p, b64, size, type) => {
        if (size > LIMIT[b]) return { data: null, error: { message: 'The object exceeded the maximum allowed size' } };
        if (MIME[b] && !MIME[b].includes(type)) return { data: null, error: { message: 'mime type ' + type + ' is not supported' } };
        try { await D.as(uid || null, tx => tx.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, $3)', [b, p, uid || null])); }
        catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
        FILES.set(p, { buf: Buffer.from(b64, 'base64'), type, bucket: b }); return { data: { path: p }, error: null }; });
      await page.exposeFunction('__cmRm', async (uid, b, ps) => { for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('delete from storage.objects where bucket_id = $1 and name = $2 returning id', [b, p])); if (r.rows.length) FILES.delete(p); } return { data: [], error: null }; });
      await page.exposeFunction('__cmSign', async (uid, b, ps) => { const out = [];
        for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('select name from storage.objects where bucket_id = $1 and name = $2', [b, p])).catch(() => ({ rows: [] }));
          out.push(r.rows.length ? { path: p, signedUrl: 'https://fake.storage/signed/' + p + '?token=t', error: null } : { path: p, signedUrl: null, error: 'Object not found' }); }
        return { data: out, error: null }; });
      await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length).replace(/^signed\//, '').split('?')[0], f = FILES.get(p);
        return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf }) : r.fulfill({ status: 404, body: '' }); });
      await page.addInitScript(FAKE);
      await page.addInitScript(() => { if (!sessionStorage.getItem('cmt')) { sessionStorage.setItem('cmt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
        localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
      const P = { who, ctx, page, errs }; pages.push(P); return P;
    };
    // Echtzeit wie Supabase Realtime: neue Zeile an jeden Browser, dessen Nutzer sie laut RLS lesen darf
    async function rt(fn, d) {
      let table, row;
      if (fn === 'dm_send' && d && d.id) { table = 'dm_messages'; row = (await q1('select * from public.dm_messages where id = $1', [d.id]))[0]; }
      else if (fn === 'friend_request' && d === 'sent') { table = 'friend_requests'; row = (await q1('select * from public.friend_requests order by created_at desc limit 1'))[0]; }
      if (!row) return; row = plain(row);
      for (const P of pages) { const uid = await P.page.evaluate(() => CM_FAKE_SB.__uid()).catch(() => null); if (!uid) continue;
        const pk = table === 'dm_messages' ? ['id = $1', [row.id]] : ['from_id = $1 and to_id = $2', [row.from_id, row.to_id]];
        const vis = (await D.as(uid, tx => tx.query('select 1 from public.' + table + ' where ' + pk[0], pk[1]))).rows.length;
        if (vis) await P.page.evaluate(([t, r]) => window.__rtPush(t, r), [table, row]).catch(() => {}); }
    }
    const A = await mk('Anna'), B = await mk('Ben'), touch = !!opt.hasTouch;
    const H = P => {
      const page = P.page;
      const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
      const fill = async (sel, v) => { await tap(sel); await page.fill(sel, v); await page.locator(sel).dispatchEvent('input'); };
      const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => t || '', () => '');
      const idle = () => page.waitForFunction(() => !document.querySelector('.cmload') && !(window.CMS && CMS.busy), null, { timeout: 8000 }).catch(() => fail(P.who + ': lädt zu lange'));
      const wait = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 6000 }).then(() => true, () => false);
      const login = async e => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.waitForTimeout(400); };
      const file = (sel, spec) => page.evaluate(async ([sel, s]) => { let b;
        if (s.kind === 'png') { const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const g = cv.getContext('2d'), d = g.createImageData(s.w, s.h);
          for (let i = 0; i < d.data.length; i++) d.data[i] = (i % 4 === 3) ? 255 : Math.random() * 255; g.putImageData(d, 0, 0); b = await new Promise(r => cv.toBlob(r, 'image/png')); }
        else { const head = new TextEncoder().encode(s.head); const u = new Uint8Array(s.size); u.set(head); for (let i = head.length; i < s.size; i++) u[i] = 32 + (i % 90); b = new Blob([u], { type: s.type }); }
        const dt = new DataTransfer(); dt.items.add(new File([b], s.name, { type: b.type })); const i = document.querySelector(sel); i.files = dt.files; i.dispatchEvent(new Event('change')); return b.size; }, [sel, spec]);
      return { page, tap, fill, txt, idle, wait, login, file };
    };
    const a = H(A), b = H(B);
    const url = 'http://localhost:' + PORT + '/?community=1';
    try {
      // ---- 1) Gast: Sprechblase, Hinweis, Person+ führt zur Anmeldung
      await a.page.goto(url); await a.page.waitForSelector('.cmchats'); await a.idle();
      ok(!!(await a.page.$('.cmtop .cmfrb')), 'Sprechblase oben in der Community fehlt');
      await a.tap('.cmfrb'); await a.page.waitForSelector('.dmguest');
      ok((await a.txt('.dmguest')).includes('Melde dich an, um Freunde hinzuzufügen'), 'Gast-Hinweis: ' + await a.txt('.dmguest'));
      await a.page.evaluate(s => cmPost(s), seed); await a.page.waitForSelector('.cmart'); await a.idle();
      ok((await a.page.$$('.dmpa')).length === 1 && !!(await a.page.$('.cmart .dmpa[data-pa="' + ben + '"]')), 'Person+ nur bei Ben (nicht beim Gast-Kommentar)');
      await a.tap('.cmart .dmpa'); await a.page.waitForSelector('.cmsheet #cmmail');
      ok((await a.txt('.cmsheet')).includes('Melde dich an, um Freunde hinzuzufügen'), 'Person+ als Gast ohne Hinweis');
      await a.page.evaluate(() => cmSheet());
      // ---- 2) Anmelden: @Name einmal abfragen, frei/vergeben live
      await a.login('anna@x.de'); await a.page.waitForSelector('#dmhdin');
      ok((await a.txt('.dmhd h1')) === 'Wähle deinen @Namen', '@Name-Bildschirm nach der Anmeldung');
      await a.fill('#dmhdin', 'ab'); ok(await a.wait(() => document.querySelector('.dmhdst.bad')), 'zu kurz nicht angezeigt');
      await a.fill('#dmhdin', 'cleo99'); ok(await a.wait(() => /vergeben/.test(document.querySelector('#dmhdst').textContent)), 'vergeben (Groß/klein) nicht angezeigt');
      await a.fill('#dmhdin', 'Anna_EW'); ok(await a.wait(() => /Anna_EW ist frei/.test(document.querySelector('#dmhdst').textContent)), 'frei nicht angezeigt');
      await a.tap('#dmhdgo'); await a.page.waitForSelector('.cmart'); await a.idle();
      ok((await q1('select handle, name from public.profiles where id = $1', [anna]))[0].handle === 'Anna_EW', '@Name nicht gespeichert');
      ok((await a.txt('#rkb .rkhn')) === '@Anna_EW' && await a.page.evaluate(() => CMS.me.name === 'Anna_EW'), 'Anzeigename = @Name: ' + await a.txt('#rkb'));
      await b.page.goto(url); await b.page.waitForSelector('.cmchats'); await b.login('ben@x.de'); await b.page.waitForSelector('#dmhdin');
      // 02.12.2026 (Lenny: „@Fricke_Jr“ speichern meldete nur „Das hat nicht geklappt“): zweites Konto bekommt „vergeben“, konkrete Meldungen,
      // fehlende Datenbank-Funktionen (schema.sql nicht ausgeführt) mit eigener Meldung und Eintrag in der Konsole
      const st = () => b.page.evaluate(() => document.querySelector('#dmhdst').textContent), er = () => b.page.evaluate(() => (document.querySelector('.dmhd .cmerr') || {}).textContent || '');
      await b.fill('#dmhdin', 'anna_ew'); ok(await b.wait(() => /Name schon vergeben/.test(document.querySelector('#dmhdst').textContent)), 'zweites Konto: „vergeben“ fehlt: ' + await st());
      await b.fill('#dmhdin', 'Anna-EW'); ok(await b.wait(() => /Ungültige Zeichen/.test(document.querySelector('#dmhdst').textContent)), 'ungültige Zeichen nicht benannt: ' + await st());
      await b.fill('#dmhdin', 'ANNA_EW'); await b.tap('#dmhdgo'); ok(await b.wait(() => /hat schon jemand/.test((document.querySelector('.dmhd .cmerr') || {}).textContent || '')), 'Speichern eines vergebenen @Namens: ' + await er());
      ok((await q1('select handle from public.profiles where id = $1', [ben]))[0].handle === null, 'vergebener @Name trotzdem gespeichert');
      await b.page.evaluate(() => { window.__w = []; const w = console.warn; console.warn = (...x) => { __w.push(x.join(' ')); w(...x); };
        const f = CM_FAKE_SB.rpc; window.__rpc0 = f; CM_FAKE_SB.rpc = (n, a) => /^handle_/.test(n) ? Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.' + n + '(p_handle) in the schema cache' } }) : f(n, a); });
      await b.fill('#dmhdin', 'Fricke_Jr'); ok(await b.wait(() => /noch nicht eingerichtet/.test(document.querySelector('#dmhdst').textContent)), 'Prüfung ohne Server-Funktion: ' + await st());
      await b.tap('#dmhdgo'); ok(await b.wait(() => /noch nicht eingerichtet/.test((document.querySelector('.dmhd .cmerr') || {}).textContent || '')), 'Speichern ohne Server-Funktion: ' + await er());
      ok(await b.page.evaluate(() => __w.some(t => /handle_set/.test(t) && /PGRST202/.test(t))), 'echter Fehler nicht in der Konsole');
      await b.page.evaluate(() => { CM_FAKE_SB.rpc = __rpc0; });
      await b.fill('#dmhdin', 'Fricke_Jr'); ok(await b.wait(() => /Fricke_Jr ist frei/.test(document.querySelector('#dmhdst').textContent)), '„Fricke_Jr“ nicht frei: ' + await st());
      await b.fill('#dmhdin', 'BenTrader'); await b.wait(() => /frei/.test(document.querySelector('#dmhdst').textContent)); await b.tap('#dmhdgo'); await b.page.waitForSelector('.cmchats'); await b.idle();
      ok(await b.page.evaluate(() => CMS.me.name === 'Ben') && (await b.txt('#rkb .rkhn')) === '@BenTrader', 'Bens Name bleibt');
      // ---- 3) Suchen und anfragen
      await a.tap('.cmtop .pill'); await a.idle(); await a.page.evaluate(() => cmList()); await a.idle();
      await a.tap('.cmfrb'); await a.page.waitForSelector('.dmtabs'); await a.idle();
      ok((await a.txt('.dmempty')).includes('Noch keine Freunde'), 'leere Chat-Liste');
      await a.tap('#dmt-search'); await a.fill('#dmq', 'CLE'); ok(await a.wait(() => document.querySelector('#dmres .dmrow')), 'Suche ohne Treffer');
      ok((await a.txt('#dmres')).includes('@Cleo99') && (await a.txt('#dmres .dmact')) === 'Anfrage senden', 'Treffer: ' + await a.txt('#dmres'));
      await a.tap('#dmres .dmact'); ok(await a.wait(() => /Angefragt/.test(document.querySelector('#dmres .dmact').textContent)), 'nach Anfrage nicht „Angefragt“');
      ok((await q1('select 1 from public.friend_requests where from_id = $1 and to_id = $2', [anna, cleo])).length === 1, 'Anfrage an Cleo fehlt');
      await a.fill('#dmq', 'en'); ok(await a.wait(() => /BenTrader/.test(document.querySelector('#dmres').textContent) && /Lenny_W/.test(document.querySelector('#dmres').textContent)), 'Teiltreffer „en“');
      await a.page.evaluate(() => { document.querySelector('#dmq').value = ''; document.querySelector('#dmq').dispatchEvent(new Event('input')); });
      // ---- 4) Anfrage über Person+ am Beitrag; Ben sieht den Zähler in Echtzeit
      ok(await b.page.$eval('.cmfrn', e => e.hidden), 'Zähler bei Ben schon sichtbar');
      await a.page.evaluate(s => cmPost(s), seed); await a.page.waitForSelector('.cmart'); await a.idle();
      ok(!!(await a.page.$('.cmart .dmpa.s-none')), 'Person+ (anfragen) bei Ben');
      await a.tap('.cmart .dmpa'); ok(await a.wait(() => document.querySelector('.cmart .dmpa.s-sent')), 'nach Tipp keine Uhr („angefragt“)');
      ok((await a.txt('#toast')).includes('Anfrage an @BenTrader gesendet'), 'Bestätigung: ' + await a.txt('#toast'));
      ok(await b.wait(() => { const n = document.querySelector('.cmfrn'); return n && !n.hidden && n.textContent === '1'; }), 'Zähler bei Ben nicht in Echtzeit');
      // eigener Name: kein Person+ (Anna kommentiert)
      await a.fill('#cmcbody', 'Ich frage dich mal an.'); await a.tap('#cmsend'); await a.idle(); await a.page.waitForTimeout(300);
      ok(!(await a.page.$('.cmcm:last-of-type .dmpa')) && (await a.page.$$('.dmpa')).length === 1, 'Person+ beim eigenen Namen');
      // ---- 5) Ben nimmt an
      await b.tap('.cmfrb'); await b.page.waitForSelector('.dmtabs'); await b.idle();
      ok((await b.txt('#dmt-req')).includes('Anfragen (1)'), 'Reiter Anfragen (1): ' + await b.txt('#dmt-req'));
      await b.tap('#dmt-req'); await b.page.waitForSelector('.dmreq[data-req="' + anna + '"]');
      await b.tap('.dmreq[data-req="' + anna + '"] .dmyes'); await b.idle(); await b.page.waitForTimeout(300);
      ok((await q1('select 1 from public.friendships')).length === 1, 'Freundschaft fehlt');
      ok(await b.wait(() => CMS.badge === 0), 'Zähler nach Annehmen nicht 0');
      // Anna: Person+ wird zur Sprechblase und öffnet den Chat
      await a.page.evaluate(s => cmPost(s), seed); await a.page.waitForSelector('.cmart'); await a.idle();
      ok(!!(await a.page.$('.cmart .dmpa.s-friend')), 'Person+ nach Annahme keine Sprechblase');
      await a.tap('.cmart .dmpa'); await a.page.waitForSelector('.cmdm .dmbar'); await a.idle();
      ok((await a.txt('.dmht')).includes('@BenTrader') && (await a.txt('.dmnote')) === 'Dateien werden nach 90 Tagen ohne Aktivität in diesem Chat gelöscht.', 'Chat-Kopf/Hinweis');
      ok(await a.page.evaluate(() => getComputedStyle(document.querySelector('header')).display === 'none' && document.querySelector('#tabs').hidden), 'Kopfzeile/Tab-Leiste im Chat sichtbar');
      const chat = +(await q1('select id from public.dm_chats'))[0].id;
      await b.tap('#dmt-chats'); await b.page.waitForSelector('.dmrow[data-chat]'); await b.tap('.dmrow[data-chat]'); await b.page.waitForSelector('.cmdm .dmbar'); await b.idle();
      // ---- 6) Chat in Echtzeit
      await a.tap('#dmin'); await a.page.keyboard.type('Hallo Ben, Welle 4 als Flat?'); await a.page.keyboard.press('Enter');
      ok(await a.wait(() => /Welle 4 als Flat/.test((document.querySelector('.dmm.me:last-child') || {}).textContent || '')), 'eigene Nachricht fehlt');
      ok(await b.wait(() => /Welle 4 als Flat/.test((document.querySelector('.dmm.you:last-child') || {}).textContent || '')), 'Ben sieht Nachricht nicht in Echtzeit');
      ok((await a.page.inputValue('#dmin')) === '', 'Eingabe nicht geleert');
      await b.tap('#dmin'); await b.page.keyboard.type('B ist mir zu tief, Flat passt.'); await b.tap('#dmgo');
      ok(await a.wait(() => /Flat passt/.test(document.querySelector('#dmlist').textContent)), 'Anna sieht Antwort nicht in Echtzeit');
      ok((await a.page.$$('.dmm')).length === 2 && (await b.page.$$('.dmm')).length === 2, 'doppelte Nachrichten (Echtzeit + Antwort)');
      // Ungelesenes: Ben verlässt den Chat, Anna schreibt
      await b.tap('#dmback'); await b.page.waitForSelector('.dmtabs'); await b.idle();
      await a.tap('#dmin'); await a.page.keyboard.type('Noch da?'); await a.page.keyboard.press('Enter');
      ok(await b.wait(() => { const u = document.querySelector('.dmrow .dmun'); return u && u.textContent === '1' && CMS.badge === 1; }), 'Ungelesenes/Zähler bei Ben nicht 1');
      await b.tap('.dmrow[data-chat]'); await b.page.waitForSelector('.cmdm .dmbar'); await b.idle();
      ok(await b.wait(() => CMS.badge === 0), 'gelesen: Zähler nicht 0');
      // ---- 7) Bild (verkleinert) und PDF
      const big = await a.file('#dmimgf', { kind: 'png', w: 2400, h: 1600, name: 'chart.png' });
      ok(await a.wait(() => document.querySelector('.dmm.me img.dmimg'), null, 20000), 'Bild nicht gesendet');
      const imgs = [...FILES.entries()].filter(([p, f]) => f.bucket === 'dm' && p.endsWith('.jpg'));
      ok(big > 1e6 && imgs.length === 1 && imgs[0][1].buf.length <= 900 * 1024 && imgs[0][0].startsWith(chat + '/' + anna + '/'), 'Bild nicht verkleinert bzw. falscher Ordner');
      ok(await b.wait(() => { const i = document.querySelector('.dmm.you img.dmimg'); return i && i.complete && i.naturalWidth > 0; }, null, 8000), 'Ben sieht das Bild nicht (signierter Link)');
      await a.file('#dmpdff', { kind: 'pdf', head: '%PDF-1.4\n', size: 1200000, type: 'application/pdf', name: 'Regelwerk_Notizen.pdf' });
      ok(await a.wait(() => document.querySelector('.dmm.me a.dmpdf'), null, 10000), 'PDF nicht gesendet');
      ok(await b.wait(() => { const l = document.querySelector('.dmm.you a.dmpdf'); return l && /Regelwerk_Notizen\.pdf · 1,1 MB/.test(l.textContent) && /signed/.test(l.href); }), 'Ben sieht PDF nicht: ' + await b.txt('.dmm.you:last-child'));
      ok((await b.page.evaluate(async () => (await fetch(document.querySelector('.dmm.you a.dmpdf').href)).status)) === 200, 'PDF-Link lädt nicht');
      // über 5 MB: App lehnt ab; Bucket lehnt direkten Upload ab; falsche PDF
      const n0 = (await q1('select count(*) n from public.dm_messages'))[0].n;
      await a.file('#dmpdff', { kind: 'pdf', head: '%PDF-1.4\n', size: 5.5 * 1024 * 1024, type: 'application/pdf', name: 'gross.pdf' });
      ok(await a.wait(() => /größer als 5 MB/.test(document.querySelector('#dmerr').textContent)), 'PDF über 5 MB nicht abgelehnt');
      const direct = await a.page.evaluate(async c => { const u = CM_FAKE_SB.__uid(); const r = await CM_FAKE_SB.storage.from('dm').upload(c + '/' + u + '/x.pdf', new Blob([new Uint8Array(5.5 * 1024 * 1024)], { type: 'application/pdf' }), { contentType: 'application/pdf' }); return r.error && r.error.message; }, chat);
      ok(/maximum allowed size/.test(direct || ''), 'Bucket nimmt Datei über 5 MB');
      await a.file('#dmpdff', { kind: 'pdf', head: 'MZ', size: 2000, type: 'application/pdf', name: 'virus.pdf' });
      ok(await a.wait(() => /keine gültige PDF/.test(document.querySelector('#dmerr').textContent)), 'falsche PDF nicht abgelehnt');
      const exe = await a.page.evaluate(async c => { const u = CM_FAKE_SB.__uid(); const r = await CM_FAKE_SB.storage.from('dm').upload(c + '/' + u + '/x.exe', new Blob(['MZ'], { type: 'application/x-msdownload' }), { contentType: 'application/x-msdownload' }); return r.error && r.error.message; }, chat);
      ok(/not supported/.test(exe || ''), 'Bucket nimmt andere Dateitypen');
      ok((await q1('select count(*) n from public.dm_messages'))[0].n === n0, 'abgelehnte Datei als Nachricht gespeichert');
      // ---- 8) Dritte (Cleo) lesen nichts
      await D.rpc(cleo, 'dm_list', { p_chat: chat }).then(() => fail('Cleo liest Chat'), e => ok(/no_chat/.test(e.message), 'Cleo: ' + e.message));
      ok((await D.as(cleo, tx => tx.query('select * from public.dm_messages'))).rows.length === 0, 'Cleo liest Nachrichten-Tabelle');
      ok((await D.as(cleo, tx => tx.query("select * from storage.objects where bucket_id = 'dm'"))).rows.length === 0, 'Cleo sieht Dateien');
      // ---- 9) Ben meldet den Chat; Admin sieht nur die gemeldeten Nachrichten
      await b.tap('#dmmenu'); await b.page.waitForSelector('.dmmenu');
      ok((await b.page.$$('.dmmenu button')).length === 3, 'Menü ⋯ hat nicht drei Punkte');
      await b.tap('#dmrep'); await b.page.waitForSelector('.cmsheet .cmreason'); await b.tap('.cmreason[data-r="beleidigend"]'); await b.tap('#dmrepgo');
      ok(await b.wait(() => !document.querySelector('.cmsheet')), 'Melden-Blatt bleibt offen');
      ok((await q1('select 1 from public.dm_reports where chat_id = $1 and reporter_id = $2', [chat, ben])).length === 1, 'Meldung fehlt');
      await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Geheim nach der Meldung' });
      const C3 = await mk('Admin'), c = H(C3); await c.page.goto(url); await c.page.waitForSelector('.cmchats'); await c.login('lenny@x.de'); await c.page.evaluate(() => cmAdmin()); await c.page.waitForSelector('.dmad'); await c.idle();
      const ad = await c.txt('.dmad[data-dm="' + chat + '"]');
      ok(ad.includes('@Anna_EW') && ad.includes('@BenTrader') && ad.includes('Beleidigend · 1') && ad.includes('Welle 4 als Flat') && ad.includes('Bild öffnen') && !ad.includes('Geheim nach der Meldung'), 'Admin-Karte: ' + ad.replace(/\s+/g, ' ').slice(0, 300));
      ok(await c.page.evaluate(async () => (await fetch(document.querySelector('.dmad a').href)).status) === 200, 'Admin öffnet Datei des gemeldeten Chats nicht');
      await c.tap('.dmad button:has-text("Erledigt")'); await c.idle(); await c.page.waitForTimeout(300);
      ok(!(await c.page.$('.dmad')), 'Erledigt entfernt die Karte nicht');
      ok((await D.as(adm, tx => tx.query('select * from public.dm_messages where chat_id = $1', [chat]))).rows.length === 0, 'Admin liest Nachrichten direkt');
      await C3.ctx.close(); pages.splice(pages.indexOf(C3), 1);
      // ---- 10) Blockieren verhindert alles
      await b.tap('#dmmenu'); await b.page.waitForSelector('.dmmenu'); await b.tap('#dmblk'); await b.page.waitForSelector('.dmtabs'); await b.idle();
      ok((await q1('select 1 from public.blocks where blocker = $1 and blocked = $2', [ben, anna])).length === 1 && (await q1('select 1 from public.friendships')).length === 0, 'Blockieren: Eintrag/Freundschaft');
      const tries = await a.page.evaluate(async ([c, bid]) => { const r = []; for (const [n, x] of [['dm_send', { p_chat: c, p_body: 'Hallo?' }], ['friend_request', { p_user: bid }], ['dm_open', { p_user: bid }]]) { const o = await CM_FAKE_SB.rpc(n, x); r.push(o.error ? o.error.message : 'ok'); } return r; }, [chat, ben]);
      ok(tries[0] === 'blocked' && tries[1] === 'blocked' && tries[2] === 'not_friends', 'nach Blockieren möglich: ' + tries.join());
      ok(await a.page.evaluate(async c => { const u = CM_FAKE_SB.__uid(); const r = await CM_FAKE_SB.storage.from('dm').upload(c + '/' + u + '/n.jpg', new Blob(['x'], { type: 'image/jpeg' }), { contentType: 'image/jpeg' }); return !!r.error; }, chat), 'Upload nach Blockieren');
      await a.tap('#dmin'); await a.page.keyboard.type('Bist du da?'); await a.page.keyboard.press('Enter');
      ok(await a.wait(() => /blockiert/.test(document.querySelector('#dmerr').textContent)), 'Meldung beim Senden nach Blockieren: ' + await a.txt('#dmerr'));
      await a.page.evaluate(s => cmPost(s), seed); await a.page.waitForSelector('.cmart'); await a.idle();
      ok(!(await a.page.$('.cmart .dmpa')), 'Person+ beim Blockierer sichtbar');
      await a.page.evaluate(() => dmFriends('search')); await a.page.waitForSelector('#dmq'); await a.fill('#dmq', 'bentr'); await a.page.waitForTimeout(800);
      ok((await a.txt('#dmres')).includes('Niemand gefunden'), 'Blockierer in der Suche');
      await b.tap('#dmt-req'); ok((await b.txt('.dmreq[data-blk]')).includes('@Anna_EW'), 'Blockiert-Liste bei Ben');
      // ---- 11) Datenschutz, Layout, Kontrast, Konsole
      for (const th of ['light', 'dark']) for (const v of ['friends', 'dm']) {
        await b.page.evaluate(([t, v]) => { document.documentElement.dataset.theme = t; if (v === 'friends') dmFriends('req'); }, [th, v]);
        if (v === 'dm') { await b.page.evaluate(c => dmChat(c), chat); await b.page.waitForSelector('.dmm'); }
        await b.idle(); await b.page.waitForTimeout(150);
        if (name !== 'Handy') ok(await b.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'waagerechte Scrollleiste ' + v);
        const cs = await b.page.$$eval(v === 'friends' ? '.dmtabs button,.dmrn b,.dmrl,.cmh1,.cmcmh' : '.dmt,.dmtm,.dmnote,.dmht b,.dmoff,.dmgone,a.dmpdf span', a => a.map(e => {
          const P = c => { const v = c.match(/\d*\.?\d+/g).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
          const L = []; let x = e; while (x) { const c = P(getComputedStyle(x).backgroundColor); if (c[3] > 0) { L.push(c); if (c[3] >= 1) break; } x = x.parentElement; }
          let r = [255, 255, 255]; for (const c of L.reverse()) r = r.map((y, i) => y * (1 - c[3]) + c[i] * c[3]);
          const f = P(getComputedStyle(e).color), op = +getComputedStyle(e).opacity, fa = f[3] * op, fg = r.map((y, i) => y * (1 - fa) + f[i] * fa);
          return ['rgb(' + fg.join(',') + ')', 'rgb(' + r.join(',') + ')', e.textContent.slice(0, 20)]; }));
        ok(cs.length > 2, 'keine Elemente für Kontrast ' + v);
        cs.forEach(([fg, bg, t]) => ok(contrast(fg, bg) >= 4.5, 'Kontrast ' + th + ' ' + v + ' „' + t + '“ ' + contrast(fg, bg).toFixed(2)));
      }
      await b.page.evaluate(() => recht('datenschutz')); await b.page.waitForSelector('.recht');
      ok((await b.txt('.recht')).includes('Freunde und Privatnachrichten: Angemeldete Nutzer können sich über ihren @Namen finden') && (await b.txt('.recht')).includes('Stand: ' + await b.page.evaluate(() => RECHT_STAND)), 'Datenschutz-Absatz fehlt');
      for (const P of [A, B]) ok(!P.errs.length, 'Konsole ' + P.who + ': ' + P.errs.slice(0, 3).join(' | '));
    } catch (e) { fail('Abbruch: ' + e.message.split('\n')[0] + ' @ ' + (e.stack.split('\n').find(l => l.includes('freunde.js')) || '').trim()); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
    for (const P of pages) await P.ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  process.exit(bad ? 1 : 0);
})();
