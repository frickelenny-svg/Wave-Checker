// Test Konto und Sperren (02.12.2026, Lenny). Handy, iPad (Touch) und PC (Maus), echte Tipps. Supabase-Attrappe auf PGlite wie tests/community.js.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/konto.js   (npm i playwright @electric-sql/pglite)
// Prüft je Gerät:
//  · Rang-Symbol als Gast: Medaille + „Lv 10“, Rang-Blatt mit „Anmelden“ → Anmelde-Blatt der Community; Freunde-Symbol (zwei Personen, aria-label „Freunde“).
//  · Angemeldet: @Name + „Lv 10“ am Rang-Symbol (auch nach Neuladen, ohne Profil-Abfrage), Kopfzeile einzeilig, kein Namens-Knopf in der Community;
//    Rang-Blatt „Konto“: @Name, E-Mail, „Ändern“ gesperrt in den ersten 30 Tagen, danach @Name ändern mit echten Tipps; Abmelden; Konto löschen.
//  · Admin: Profil-Blatt per Tipp auf einen Namen (Nie gesperrt / Gesperrt seit … / Früher gesperrt (… bis …)), Sperren mit Grund (Konto und Gerät),
//    Reiter „Gesperrt“ mit Liste, Entsperren mit Rückfrage; Nicht-Admins sehen weder Knopf noch Sperr-Hinweise.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8814;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
// Attrappe von supabase-js (wie tests/community.js, ohne Edge Function und Turnstile)
const FAKE = `(()=>{const K='waveChecker.commAuth',L=[];const get=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(_){return null}};
 const set=(s,ev)=>{if(s)localStorage.setItem(K,JSON.stringify(s));else localStorage.removeItem(K);L.forEach(f=>f(ev,s))};
 window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:get()}}),
  signInAnonymously:async()=>{const id=await window.__cmUser(true,null);const s={user:{id,is_anonymous:true}};set(s,'SIGNED_IN');return{data:{session:s},error:null}},
  signInWithOtp:async o=>{window.__cmOtp=o;return{error:null}},signOut:async()=>{set(null,'SIGNED_OUT');return{error:null}},
  onAuthStateChange:f=>{L.push(f);return{data:{subscription:{unsubscribe(){}}}}}},
  __login:async e=>{const id=await window.__cmUser(false,e);set({user:{id,is_anonymous:false,email:e}},'SIGNED_IN');return id},
  rpc:async(n,a)=>{const s=get();return window.__cmRpc(s&&s.user.id,n,a||{})},
  channel:()=>{const c={on:()=>c,subscribe:()=>c};return c},removeChannel:()=>{},
  storage:{from:()=>({list:async()=>({data:[],error:null}),remove:async()=>({data:[],error:null}),getPublicUrl:p=>({data:{publicUrl:'https://fake.storage/'+p}})})}};})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb();
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    // Vorbereitung: Admin Lenny (@Lenny), Max (@Max_W, Konto) kommentiert, Gast postet in # Crypto, Ben (ohne Admin)
    const adm = await byMail('lenny@x.de'); await D.rpc(adm, 'handle_set', { p_handle: 'Lenny_Mod' }); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const max = await byMail('max@x.de'); await D.rpc(max, 'handle_set', { p_handle: 'Max_W' });
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'handle_set', { p_handle: 'BenTrader' });
    const gz = await D.user(true);
    const post = await D.grpc(gz, 'post', { p_channel: 'all-crypto', p_name: 'Zocker', p_title: 'Schnell reich mit Welle 3', p_body: 'Signalgruppe!', p_kind: 'text' });
    await D.rpc(max, 'comment_create', { p_post: post, p_name: '', p_body: 'Das ist Werbung.' });
    let rpcs = [];
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [], dlg = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    page.on('dialog', d => { dlg.push(d.message()); d.accept(); });
    await page.exposeFunction('__cmRpc', async (uid, n, a) => { rpcs.push(n); try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
    await page.exposeFunction('__cmUser', (anon, email) => anon ? D.user(true) : byMail(email));
    await page.addInitScript(FAKE);
    await page.addInitScript(() => { if (!sessionStorage.getItem('kt')) { sessionStorage.setItem('kt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); }); // Level 10 = Bronze
    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 5000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const fill = async (sel, v) => { await tap(sel); await page.fill(sel, v); };
    const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => (t || '').replace(/\s+/g, ' ').trim(), () => '');
    const idle = () => page.waitForFunction(() => !document.querySelector('.cmload') && !(window.CMS && CMS.busy), null, { timeout: 8000 }).catch(() => fail('lädt zu lange'));
    const hdrOne = async w => { const r = await page.evaluate(() => { const h = document.querySelector('header'), b = document.querySelector('#rkb').getBoundingClientRect(), m = document.querySelector('#menu').getBoundingClientRect();
      return { h: h.getBoundingClientRect().height, sw: h.scrollWidth <= h.clientWidth + 1, same: Math.abs(b.top - m.top) < 10 || document.querySelector('#menu').hidden, bh: b.height, right: b.right <= innerWidth }; });
      ok(r.h <= 64 && r.sw && r.same && r.bh <= 48 && r.right, 'Kopfzeile nicht einzeilig (' + w + '): ' + JSON.stringify(r)); };
    const sheetOpen = () => page.waitForSelector('.rks', { timeout: 4000 }).then(() => true, () => false);
    const url = 'http://localhost:' + PORT + '/';
    try {
      // ---- 1) Gast: Rang-Symbol nur Lv, Rang-Blatt mit „Anmelden“
      await page.goto(url); await page.waitForSelector('#rkb');
      ok((await txt('#rkb')) === 'Lv 10' && !(await page.$('#rkb .rkhn')), 'Gast: Rang-Symbol „' + await txt('#rkb') + '“');
      ok(!rpcs.some(n => n !== 'channel_list' && n !== 'post_list' && n !== 'channel_unread'), 'Startseite fragt mehr als die Vorschau ab: ' + rpcs.join()); // Vorschau „Neu in der Community“ ist erlaubt
      await hdrOne('Gast');
      await tap('#rkb'); ok(await sheetOpen(), 'Rang-Blatt öffnet nicht');
      ok((await txt('.rks .rkacct')).includes('Konto') && !!(await page.$('#rklogin')) && !(await page.$('#rkout')), 'Gast: Konto-Teil mit Anmelden: ' + await txt('.rks .rkacct'));
      ok((await txt('.rks')).includes('Ränge je Modus') && (await txt('.rks')).includes('Punkte'), 'Rang-Blatt ohne Rang-Teil');
      await tap('#rklogin'); ok(await page.waitForSelector('#cmmail', { timeout: 5000 }).then(() => true, () => false), 'Anmelden führt nicht zum Anmelde-Blatt');
      ok(!(await page.$('.rks')), 'Rang-Blatt bleibt offen');
      ok((await txt('.cmsheet h2')) === 'Anmelden', 'Überschrift Anmelde-Blatt: ' + await txt('.cmsheet h2'));
      ok(!(await page.$('.cmme')) && (await page.evaluate(() => document.body.innerText)).indexOf('Als Gast') < 0, 'Namens-Knopf bzw. „Als Gast“ noch da');
      const fr = await page.evaluate(() => { const b = document.querySelector('.cmtop .cmfrb'); return b && { l: b.getAttribute('aria-label'), t: b.title, c: b.querySelectorAll('circle').length }; });
      ok(fr && fr.l === 'Freunde' && fr.t === 'Freunde' && fr.c === 2, 'Freunde-Symbol: ' + JSON.stringify(fr));
      await tap('.cmsheet .cmtx');

      // ---- 2) Anmelden (Klick auf den Link), @Name wählen → Rang-Symbol mit @Name
      const kim = await page.evaluate(() => CM_FAKE_SB.__login('kim@x.de')); await page.waitForSelector('#dmhdin');
      await fill('#dmhdin', 'Kim_EW'); await page.waitForSelector('.dmhdst.ok'); await tap('#dmhdgo'); await page.waitForSelector('.cmchats'); await idle();
      ok((await txt('#rkb .rkhn')) === '@Kim_EW' && (await txt('#rkb')).endsWith('Lv 10'), 'angemeldet: Rang-Symbol „' + await txt('#rkb') + '“');
      ok((await page.getAttribute('#rkb', 'aria-label')).startsWith('@Kim_EW, Rang Bronze, Level 10'), 'aria-label: ' + await page.getAttribute('#rkb', 'aria-label'));
      ok(!(await page.$('.cmme')), 'Namens-Knopf in der Community noch da');
      await hdrOne('angemeldet, Community');
      rpcs = []; await page.reload(); await page.waitForSelector('#rkb'); await page.waitForTimeout(300);
      ok((await txt('#rkb .rkhn')) === '@Kim_EW', 'nach Neuladen kein @Name: ' + await txt('#rkb'));
      ok(!rpcs.includes('community_me'), 'Kopfzeile fragt das Profil ab: ' + rpcs.join());
      await hdrOne('angemeldet, Startseite');
      await page.evaluate(() => count(PAT.imp)); await page.waitForTimeout(200); await hdrOne('angemeldet, Spielrunde (mit Zurück)');
      await page.evaluate(() => home()); await page.waitForTimeout(200);

      // ---- 3) Rang-Blatt „Konto“: @Name, E-Mail, Ändern in den ersten 30 Tagen gesperrt
      await tap('#rkb'); await sheetOpen();
      let ac = await txt('.rks .rkacct');
      ok(ac.includes('@Kim_EW') && ac.includes('kim@x.de') && /Wieder änderbar ab/.test(ac), 'Konto-Teil: ' + ac);
      ok(await page.evaluate(() => document.querySelector('#rkhd').disabled), '„Ändern“ vor 30 Tagen nicht gesperrt');
      ok(!!(await page.$('#rkout')) && !!(await page.$('#rkdel')), 'Abmelden/Konto löschen fehlen');
      await tap('.rks .rkx');
      // 31 Tage später: ändern mit echten Tipps
      await q1("update public.profiles set handle_at = now() - interval '31 days' where id = $1", [kim]);
      await page.evaluate(() => community()); await page.waitForSelector('.cmchats'); await idle(); await page.evaluate(() => home()); await page.waitForTimeout(200);
      await tap('#rkb'); await sheetOpen();
      ok(/höchstens alle 30 Tage/.test(await txt('.rks .rkacct')) && !(await page.evaluate(() => document.querySelector('#rkhd').disabled)), '„Ändern“ nach 30 Tagen gesperrt');
      await tap('#rkhd'); ok(await page.waitForSelector('#dmhdin', { timeout: 5000 }).then(() => true, () => false), '„Ändern“ öffnet den @Name-Bildschirm nicht');
      ok((await txt('.dmhd h1')) === '@Namen ändern' && await page.inputValue('#dmhdin') === 'Kim_EW', '@Name-Bildschirm im Änderungs-Modus');
      await fill('#dmhdin', 'Max_W'); ok(await page.waitForFunction(() => /vergeben/.test(document.querySelector('#dmhdst').textContent), null, { timeout: 3000 }).then(() => true, () => false), 'vergebener Name nicht erkannt');
      await fill('#dmhdin', 'Kim_Neu'); await page.waitForSelector('.dmhdst.ok'); await tap('#dmhdgo'); await page.waitForSelector('.cmchats'); await idle();
      ok((await q1('select handle from public.profiles where id = $1', [kim]))[0].handle === 'Kim_Neu', '@Name nicht geändert');
      ok((await txt('#rkb .rkhn')) === '@Kim_Neu', 'Rang-Symbol nach Ändern: ' + await txt('#rkb'));
      await tap('#rkb'); await sheetOpen();
      ac = await txt('.rks .rkacct'); ok(ac.includes('@Kim_Neu') && /Wieder änderbar ab/.test(ac), 'nach Ändern wieder 30 Tage gesperrt: ' + ac);

      // ---- 4) Abmelden, dann Konto löschen
      await tap('#rkout'); await page.waitForTimeout(300);
      ok(!(await page.$('.rks')) && !(await page.$('#rkb .rkhn')) && (await page.evaluate(() => localStorage.getItem('waveChecker.commMe'))) === null, 'Abmelden: Rang-Symbol bzw. Speicher');
      await page.evaluate(() => CM_FAKE_SB.__login('kim@x.de')); await page.evaluate(() => cmList()); await page.waitForSelector('.cmchats'); await idle();
      ok((await txt('#rkb .rkhn')) === '@Kim_Neu', 'wieder angemeldet');
      await tap('#rkb'); await sheetOpen(); dlg.length = 0; await tap('#rkdel'); await page.waitForTimeout(500);
      ok(dlg.some(m => /Konto wirklich löschen/.test(m) && /nicht rückgängig/.test(m)), 'keine Rückfrage beim Löschen: ' + dlg.join(' | '));
      ok(!(await q1('select 1 from auth.users where id = $1', [kim])).length && !(await q1('select 1 from public.profiles where id = $1', [kim])).length, 'Konto nicht gelöscht');
      ok(!(await page.$('#rkb .rkhn')) && !(await page.$('.rks')), 'nach dem Löschen noch angemeldet angezeigt');
      ok((await page.evaluate(() => JSON.parse(localStorage.getItem('waveChecker.progress')).pts)) === 450, 'Spielstand verändert');

      // ---- 5) Nicht-Admin sieht keine Moderations-Knöpfe (cmUser) und keine Sperr-Hinweise; seit 05.12.2026 öffnen Namen von Konten für alle das Prognose-Profil
      await page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await page.evaluate(id => cmPost(id), post); await page.waitForSelector('.cmart'); await idle();
      ok(!(await page.$('.cmwho[onclick*="cmUser"]')) && !/gesperrt/i.test(await txt('.cmw')), 'Nicht-Admin sieht Profil-Knopf bzw. Sperr-Hinweis');

      // ---- 6) Admin: Profil, Sperren mit Grund, Liste „Gesperrt“, Entsperren
      await page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await page.waitForTimeout(200); await page.evaluate(id => cmPost(id), post); await page.waitForSelector('.cmart'); await idle();
      ok((await page.$$('.cmwho')).length === 2, 'Admin: Namen nicht antippbar');
      await tap('.cmcm .cmwho'); await page.waitForSelector('.cmbanh'); await idle();
      let pr = await txt('.cmsh-in');
      ok(pr.includes('@Max_W') && pr.includes('Nur für dich als Admin sichtbar') && pr.includes('Nie gesperrt'), 'Profil vor dem Sperren: ' + pr);
      await tap('#cmuban'); await page.waitForSelector('#cmbanr'); await fill('#cmbanr', 'Werbung für Signalgruppe'); await tap('#cmbango');
      await page.waitForFunction(() => /Gesperrt seit/.test((document.querySelector('.cmbanh') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
      pr = await txt('.cmsh-in'); const today = new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
      ok(pr.includes('Gesperrt seit ' + today) && pr.includes('Grund: Werbung für Signalgruppe') && (await txt('#cmuban')) === 'Entsperren', 'Profil nach dem Sperren: ' + pr);
      ok((await q1('select banned from public.profiles where id = $1', [max]))[0].banned === true, 'Max nicht gesperrt');
      await tap('.cmsh-in .cmtx');
      await tap('.cmart button:has-text("Sperren")'); await page.waitForSelector('#cmbanr'); await tap('#cmbango'); await idle(); // Gast ohne Grund
      ok((await q1('select banned from public.profiles where id = $1', [gz]))[0].banned === true, 'Gerät nicht gesperrt');
      await page.evaluate(() => cmList()); await idle(); await tap('.cmadm'); await page.waitForSelector('.cmatabs'); await idle();
      ok((await txt('#cmat-ban')) === 'Gesperrt (2)', 'Reiter: ' + await txt('#cmat-ban'));
      await tap('#cmat-ban'); await page.waitForSelector('.cmban');
      const rows = await page.$$eval('.cmban', a => a.map(e => e.textContent.replace(/\s+/g, ' ')));
      ok(rows.length === 2 && rows.some(r => r.includes('@Max_W') && r.includes('Konto') && r.includes('Grund: Werbung für Signalgruppe') && r.includes('seit')) &&
        rows.some(r => r.includes('Gerät ' + gz.slice(0, 8)) && r.includes('ohne Grund') && r.includes('Zocker')), 'Liste Gesperrt: ' + rows.join(' | '));
      dlg.length = 0; await tap('.cmban[data-ban="' + max + '"] .cmunban'); await idle(); await page.waitForTimeout(200);
      ok(dlg.some(m => /entsperren\?/.test(m)), 'keine Rückfrage beim Entsperren');
      ok((await q1('select banned from public.profiles where id = $1', [max]))[0].banned === false, 'Max nicht entsperrt');
      ok((await page.$$('.cmban')).length === 1 && (await txt('#cmat-ban')) === 'Gesperrt (1)', 'Liste nach Entsperren');
      await tap('.cmban .cmwho'); await page.waitForSelector('.cmbanh'); await idle();
      ok((await txt('.cmsh-in')).includes('Gesperrt seit ' + today), 'Profil des Geräts aus der Liste');
      await tap('#cmuban'); await idle(); await page.waitForTimeout(300); // Entsperren im Profil
      ok((await txt('.cmsh-in')).includes('Früher gesperrt (' + today + ' bis ' + today + ')'), 'Verlauf im Profil: ' + await txt('.cmsh-in'));
      ok((await page.$$('.cmban')).length === 0 && (await txt('#cmat-ban')) === 'Gesperrt', 'Liste nach Entsperren im Profil');
      await tap('.cmsh-in .cmtx');
      await page.evaluate(id => cmPost(id), post); await page.waitForSelector('.cmart'); await idle();
      await tap('.cmcm .cmwho'); await page.waitForSelector('.cmbanh'); await idle();
      ok(/Früher gesperrt \(.+ bis .+\)/.test(await txt('.cmsh-in')) && (await txt('.cmsh-in')).includes('Grund: Werbung für Signalgruppe'), 'Max: Verlauf „Früher gesperrt“: ' + await txt('.cmsh-in'));
      await tap('.cmsh-in .cmtx');
      ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    } catch (e) { fail('Abbruch: ' + e.message.split('\n')[0]); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})();
