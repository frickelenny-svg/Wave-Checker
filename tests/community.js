// Test der Community mit echten Tipps (30.11.2026, Lenny). Handy, iPad (Touch) und PC (Maus).
// Supabase wird im Browser durch eine Attrappe ersetzt (window.CM_FAKE_SB), die jeden Aufruf an eine lokale Datenbank (PGlite) mit dem
// echten supabase/schema.sql weitergibt, als anon/authenticated mit Row Level Security. Bilder liegen im Speicher des Tests.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/community.js   (npm i playwright @electric-sql/pglite)
// Prüft je Gerät: Lesen ohne Anmeldung (Bereiche, Kanäle, Schloss, Beiträge, Kommentare, Bild), keine Insel im Hauptmenü,
// Gast postet Text und Bild (vorher verkleinert ≤ 200 KB), kommentiert, löscht; Links abgelehnt; Tageslimit; Gold+ blockt Gäste und
// niedrige Ränge; Anmelden per E-Mail-Link mit Name und Level aus der App; Upranken bis zum eigenen Rang, dann postet das Mitglied in Gold+;
// Melden von drei Geräten blendet aus; Admin: Moderation, Löschen, Gerät sperren, Rang zurücksetzen, Freigeben; geteilte Zählung mit
// Prüfergebnis; keine waagerechte Scrollleiste, Kontrast der Bereichsfarben hell/dunkel, keine Fehler in der Konsole.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8811;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const lum = c => { const k = /^color\(srgb/.test(c) ? 1 : 255, v = c.replace(/^color\(srgb/, '').match(/\d*\.?\d+(e-?\d+)?/g).slice(0, 3).map(x => +x / k).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// kleines echtes PNG (1 × 1) für vorbereitete Beiträge
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

// Attrappe von supabase-js im Browser (nur die Teile, die js/community/daten.js nutzt)
const FAKE = `(()=>{const K='waveChecker.commAuth',L=[];const get=()=>{try{return JSON.parse(localStorage.getItem(K))}catch(_){return null}};
 const set=(s,ev)=>{if(s)localStorage.setItem(K,JSON.stringify(s));else localStorage.removeItem(K);L.forEach(f=>f(ev,s))};
 window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:get()}}),
  signInAnonymously:async()=>{const id=await window.__cmUser(true,null);const s={user:{id,is_anonymous:true}};set(s,'SIGNED_IN');return{data:{session:s},error:null}},
  signInWithOtp:async o=>{window.__cmOtp=o;return{error:null}},signOut:async()=>{set(null,'SIGNED_OUT');return{error:null}},
  onAuthStateChange:f=>{L.push(f);return{data:{subscription:{unsubscribe(){}}}}}},
  __login:async e=>{const id=await window.__cmUser(false,e);set({user:{id,is_anonymous:false,email:e}},'SIGNED_IN');return id},
  __uid:()=>{const s=get();return s&&s.user.id},
  rpc:async(n,a)=>{const s=get();return window.__cmRpc(s&&s.user.id,n,a||{})},
  storage:{from:()=>({upload:async(p,blob)=>{const s=get();const b64=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result).split(',')[1]);fr.readAsDataURL(blob)});return window.__cmUp(s&&s.user.id,p,b64,blob.size,blob.type)},
   remove:async ps=>{const s=get();return window.__cmRm(s&&s.user.id,ps)},getPublicUrl:p=>({data:{publicUrl:'https://fake.storage/'+p}})})},
  functions:{invoke:async(n,o)=>{const s=get();const r=await window.__cmFn(n,s&&s.user.id,o&&o.body);
   return r.status===200?{data:r.body,error:null}:{data:null,error:{message:'Edge Function returned a non-2xx status code',context:{json:async()=>r.body}}}}}};
 // Turnstile-Attrappe: liefert window.__tsToken (Standard „gut“ = gültig), zählt die Abfragen
 // „fehler1“: erste Prüfung scheitert (wie Cloudflare 600010), nach reset gültig; „fehler“: scheitert immer
 window.__tsN=0;const W={};const go=(o,first)=>setTimeout(()=>{const t=window.__tsToken||'gut';if(t==='fehler'||(t==='fehler1'&&first))o['error-callback']('600010');else o.callback(t==='fehler1'?'gut':t)},30);
 window.turnstile={render:(el,o)=>{window.__tsN++;const id='w'+window.__tsN;W[id]=o;go(o,true);return id},reset:id=>{if(!W[id])throw new Error('Nothing to reset');go(W[id],false)},remove:id=>{delete W[id]}}})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb(), IMG = new Map(); // Bilder: Pfad → {buf, type}
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
    // Vorbereitung: Konten Ben (Gold, Level 40), Admin; Gast-Beitrag mit Bild und zwei Kommentaren in # Crypto, Gold-Beitrag von Ben
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }); await D.rpc(ben, 'sync_level', { p_level: 40 });
    const adm = await byMail('lenny@x.de'); await D.rpc(adm, 'profile_set_name', { p_name: 'Lenny' }); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const gx = await D.user(true), gy = await D.user(true);
    IMG.set(gx + '/seed.jpg', { buf: PNG1, type: 'image/png' }); await q1("insert into storage.objects (bucket_id, name) values ('community', $1)", [gx + '/seed.jpg']);
    const seed = await D.grpc(gx, 'post', { p_channel: 'all-crypto', p_name: 'WaveHunter', p_title: 'Welle 4 schon fertig?', p_body: 'Hab Welle 4 als Flat gezählt.', p_kind: 'image', p_image: gx + '/seed.jpg' });
    await D.grpc(gy, 'comment', { p_post: seed, p_name: 'Lisa_EW', p_body: 'Für ein Dreieck ist mir B zu tief.' });
    await D.rpc(ben, 'comment_create', { p_post: seed, p_name: '', p_body: 'Alternation zu Welle 2 passt.' });
    const goldPost = await D.rpc(ben, 'post_create', { p_channel: 'gold-aktien', p_name: '', p_title: 'DAX Leading Diagonale?', p_body: 'Was meint ihr?', p_kind: 'text' });

    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
    page.on('dialog', d => d.accept());
    await page.exposeFunction('__cmRpc', async (uid, n, a) => { try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
    await page.exposeFunction('__cmUser', (anon, email) => anon ? D.user(true) : byMail(email));
    await page.exposeFunction('__cmUp', async (uid, p, b64, size, type) => {
      if (size > 262144) return { data: null, error: { message: 'The object exceeded the maximum allowed size' } };
      try { await D.as(uid || null, tx => tx.query("insert into storage.objects (bucket_id, name, owner) values ('community', $1, $2)", [p, uid || null])); }
      catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
      IMG.set(p, { buf: Buffer.from(b64, 'base64'), type }); return { data: { path: p }, error: null }; });
    await page.exposeFunction('__cmRm', async (uid, ps) => { for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('delete from storage.objects where name = $1 returning id', [p])); if (r.rows.length) IMG.delete(p); } return { data: [], error: null }; });
    await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length), f = IMG.get(p);
      return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf }) : r.fulfill({ status: 404, body: '' }); });
    // Edge Function gast-schreiben (echter Code aus supabase/functions/) mit nachgebautem fetch: Supabase Auth, Cloudflare, PostgREST
    const FN = await import(require('url').pathToFileURL(path.join(ROOT, 'supabase/functions/gast-schreiben/index.ts')).href);
    const ENV = { SUPABASE_URL: 'https://fake.supabase', TURNSTILE_SECRET: 'test-secret', SUPABASE_SERVICE_ROLE_KEY: 'svc' };
    const J = (st, b) => new Response(JSON.stringify(b), { status: st, headers: { 'Content-Type': 'application/json' } });
    const ffetch = async (u, init = {}) => { const h = init.headers || {};
      if (u === 'https://fake.supabase/auth/v1/user') { const id = String(h.Authorization || '').replace('Bearer fake.', ''); const r = id && (await q1('select id, is_anonymous from auth.users where id::text = $1', [id]))[0]; return r ? J(200, r) : J(401, { msg: 'invalid JWT' }); }
      if (u === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') { const p = new URLSearchParams(String(init.body)); return J(200, { success: p.get('secret') === 'test-secret' && p.get('response') === 'gut' }); }
      const m = u.match(/^https:\/\/fake\.supabase\/rest\/v1\/rpc\/(\w+)$/); if (m) { if (h.apikey !== 'svc') return J(401, { message: 'no key' });
        try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } }
      return J(404, {}); };
    await page.exposeFunction('__cmFn', async (n, uid, body) => { if (n !== 'gast-schreiben') return { status: 404, body: {} };
      const r = await FN.handle(new Request('https://fake.supabase/functions/v1/' + n, { method: 'POST', headers: { Authorization: 'Bearer fake.' + (uid || ''), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }), k => ENV[k], ffetch);
      return { status: r.status, body: await r.json() }; });
    await page.addInitScript(FAKE);
    await page.addInitScript(() => { if (!sessionStorage.getItem('cmt')) { sessionStorage.setItem('cmt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); }); // Level 10 = Bronze

    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 5000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const fill = async (sel, v) => { await tap(sel); await page.fill(sel, v); };
    const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => t || '', () => '');
    const idle = () => page.waitForFunction(() => !document.querySelector('.cmload') && !(window.CMS && CMS.busy), null, { timeout: 8000 }).catch(() => fail('lädt zu lange'));
    const noScroll = async w => ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'waagerechte Scrollleiste (' + w + ')');
    const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '-' + n + '.png'), fullPage: false }); };
    const nPosts = async (ch, extra) => +(await q1('select count(*) n from public.posts where channel_id = $1' + (extra || ''), [ch]))[0].n;

    try {
      // ---- 1) Lesen ohne Anmeldung
      await page.goto('http://localhost:' + PORT + '/?community=1'); await page.waitForSelector('.cmchats'); await idle();
      ok(await page.evaluate(() => !document.querySelector('#menu').hidden), 'Knopf Hauptmenü fehlt');
      const secs = await page.$$eval('.cmsh', a => a.map(e => e.textContent));
      ok(secs.length === 3 && secs[0].startsWith('Elliott-Wellen lernen') && secs[1].startsWith('Allgemein') && secs[2].startsWith('Gold+'), 'Bereiche: ' + secs.join(' | '));
      ok((await page.$$('.cmch')).length === 7, 'nicht 7 Kanäle');
      ok((await page.$$('.cms-gold .cmlock')).length === 3 && (await page.$$('.cms-all .cmlock')).length === 0, 'Schloss nur in Gold+ (Gast)');
      ok((await txt('.cmch[data-ch="all-crypto"] .cmchc')).trim() === '1', 'Zähler # Crypto');
      ok((await txt('.cmme')).includes('Als Gast'), 'Gast-Anzeige oben');
      await noScroll('Chats'); await shot('1-chats');
      await tap('.cmch[data-ch="all-crypto"]'); await page.waitForSelector('.cmpost'); await idle();
      ok((await page.$$('.cmpost')).length === 1 && (await txt('.cmpost')).includes('Welle 4 schon fertig?') && (await txt('.cmpost')).includes('Gast'), 'Beitrag in der Liste');
      ok(await page.locator('.cmpost .cmthumb').evaluate(i => new Promise(r => i.complete ? r(i.naturalWidth > 0) : (i.onload = () => r(true), i.onerror = () => r(false)))), 'Vorschaubild lädt nicht');
      await shot('2-chat'); await tap('.cmpost'); await page.waitForSelector('.cmart'); await idle();
      ok((await page.$$('.cmcm')).length === 2 && (await txt('.cmcmh')).startsWith('2 Kommentare'), 'Kommentare lesbar: ' + (await page.$$('.cmcm')).length + ' ' + await txt('.cmcmh') + ' / ' + (await txt('#view')).slice(0, 300));
      ok((await txt('.cmcm:nth-of-type(2) .cmby')).includes('Gold') || (await page.locator('.cmcm .badge.r3').count()) === 1, 'Rang-Abzeichen Gold bei Ben');
      ok((await page.$$('.cmup')).length === 0, 'Gast sieht Upranken');
      await noScroll('Beitrag'); await shot('3-beitrag');
      // Hauptmenü mit Community (freigeschaltet 30.11.2026): Insel am PC/iPad bzw. Station am Handy-Pfad öffnet die Chat-Liste, mit echtem Tipp
      await page.evaluate(() => home()); await page.waitForTimeout(300);
      const ci = page.locator('.home .icm:visible, #tabs [data-tab="community"]:visible').first(); // seit 30.11.2026: Insel am PC/iPad, Tab-Leiste am Handy
      ok(await ci.count() === 1, 'Community nicht im Hauptmenü');
      if (await ci.count()) { await ci.scrollIntoViewIfNeeded(); if (opt.hasTouch) await ci.tap(); else await ci.click(); await page.waitForSelector('.cmchats', { timeout: 8000 }).catch(() => {}); ok(!!(await page.$('.cmchats')), 'Insel bzw. Station öffnet die Community nicht'); }

      // ---- 2) Gast postet Text, Link wird abgelehnt
      await page.goto('http://localhost:' + PORT + '/?community=1'); await page.waitForSelector('.cmchats'); await idle();
      await tap('.cmch[data-ch="all-aktien"]'); await idle();
      ok((await txt('#cmnew')).includes('Chart teilen'), 'Knopf „+ Chart teilen“');
      await tap('#cmnew'); await page.waitForSelector('.cmkinds');
      await tap('.cmkind[data-kind="text"]');
      await fill('#cmname', 'Gast_Test'); await fill('#cmtitle', 'Siehe www.test.de'); await fill('#cmbody', 'Ist das so richtig?');
      await tap('#cmpub'); await page.waitForSelector('.cmerr'); ok((await txt('.cmerr')).includes('Links'), 'Link nicht abgelehnt');
      ok(await nPosts('all-aktien') === 0, 'Beitrag mit Link gespeichert');
      await fill('#cmtitle', 'Meine Frage zu Welle 4'); await tap('#cmpub'); await page.waitForSelector('.cmart'); await idle();
      ok((await txt('.cmart h1')).includes('Meine Frage zu Welle 4') && (await txt('.cmart .cmby')).includes('Gast_Test'), 'Textbeitrag sichtbar');
      const g = await page.evaluate(() => CM_FAKE_SB.__uid());
      ok((await q1('select author_id from public.posts where channel_id = $1', ['all-aktien']))[0].author_id === g, 'Beitrag gehört der Geräte-ID');
      // Kommentar und Löschen
      ok((await page.inputValue('#cmcname')) === 'Gast_Test', 'Spitzname gemerkt');
      await fill('#cmcbody', 'Nachtrag: Welle 2 war ein Zigzag.'); await tap('#cmsend'); await page.waitForSelector('.cmcm'); await idle();
      ok((await page.$$('.cmcm')).length === 1, 'Kommentar fehlt');
      await tap('.cmcm button.cmtx.dn'); await idle(); await page.waitForTimeout(300);
      ok((await page.$$('.cmcm')).length === 0, 'eigener Kommentar nicht gelöscht');
      // Turnstile: Gast-Schreiben nur mit gültigem Token
      ok(await page.evaluate(() => window.__tsN) >= 2, 'kein Turnstile-Token für Gast-Beitrag und -Kommentar geholt');
      const nC = async () => +(await q1('select count(*) n from public.comments'))[0].n, c0 = await nC();
      await page.evaluate(() => window.__tsToken = 'falsch');
      await fill('#cmcbody', 'Mit falschem Token'); await tap('#cmsend'); await page.waitForSelector('.cmerr');
      ok((await txt('.cmerr')).includes('Bot-Schutz') && await nC() === c0, 'falsches Token nicht abgelehnt: ' + await txt('.cmerr'));
      // Turnstile-Fehler: einmal (wird wiederholt, klappt) bzw. immer (Meldung, nichts gesendet)
      await page.evaluate(() => window.__tsToken = 'fehler'); await fill('#cmcbody', 'Turnstile scheitert'); await tap('#cmsend');
      await page.waitForFunction(() => document.querySelector('.cmerr') && !CMS.busy, null, { timeout: 15000 }).catch(() => {});
      ok((await txt('.cmerr')).includes('Bot-Schutz') && await nC() === c0, 'Turnstile-Fehler nicht gemeldet');
      await page.evaluate(() => window.__tsToken = 'fehler1'); await fill('#cmcbody', 'Nach Wiederholung'); await tap('#cmsend');
      await page.waitForFunction(n => document.querySelectorAll('.cmcm').length === n && !CMS.busy, 1, { timeout: 15000 }).catch(() => {});
      ok(await nC() === c0 + 1, 'nach einmaligem Turnstile-Fehler nicht gespeichert');
      await tap('.cmcm button.cmtx.dn'); await idle(); await page.waitForTimeout(300);
      await page.evaluate(() => window.__tsToken = 'gut');
      const raw = await page.evaluate(async () => { const a = { p_channel: 'all-aktien', p_name: 'Bot', p_title: 'Bot-Beitrag', p_body: 'x', p_kind: 'text' };
        const f = await CM_FAKE_SB.functions.invoke('gast-schreiben', { body: { action: 'post', args: a, token: '' } });
        const d = await CM_FAKE_SB.rpc('post_create', a);
        return [f.error && (await f.error.context.json()).error, d.error && d.error.message]; });
      ok(raw[0] === 'captcha' && raw[1] === 'need_captcha', 'ohne Token nicht abgelehnt: ' + raw.join());
      ok(!(await q1("select id from public.posts where title = 'Bot-Beitrag'")).length, 'Bot-Beitrag gespeichert');
      await fill('#cmcbody', 'Mit gültigem Token'); await tap('#cmsend'); await idle(); await page.waitForTimeout(200);
      ok(await nC() === c0 + 1 && (await page.$$('.cmcm')).length === 1, 'gültiges Token: Kommentar fehlt');
      await tap('.cmcm button.cmtx.dn'); await idle(); await page.waitForTimeout(300);
      // Bildbeitrag: großes Bild wird verkleinert
      await tap('.cmtop .pill'); await idle(); await tap('#cmnew'); await page.waitForSelector('.cmkinds');
      await page.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1600; const g = cv.getContext('2d'), d = g.createImageData(2400, 1600);
        for (let i = 0; i < d.data.length; i++) d.data[i] = (i % 4 === 3) ? 255 : Math.random() * 255; g.putImageData(d, 0, 0);
        const b = await new Promise(r => cv.toBlob(r, 'image/png')); window.__big = b.size; const dt = new DataTransfer(); dt.items.add(new File([b], 'chart.png', { type: 'image/png' }));
        const i = document.querySelector('#cmfile'); i.files = dt.files; i.dispatchEvent(new Event('change')); });
      await page.waitForSelector('.cmprev img', { timeout: 15000 });
      ok(await page.evaluate(() => window.__big > 1e6), 'Testbild zu klein'); await shot('4-schreiben');
      ok((await page.$eval('.cmkind.on', e => e.dataset.kind)) === 'image', 'Art Bild nicht gewählt');
      await fill('#cmtitle', 'Gold Tageschart'); await tap('#cmpub'); await page.waitForSelector('.cmart .cmimg'); await idle();
      const up = [...IMG.entries()].filter(([p]) => p.startsWith(g + '/'));
      ok(up.length === 1 && up[0][1].buf.length <= 200 * 1024 && up[0][1].type === 'image/jpeg', 'Bild nicht auf ≤ 200 KB verkleinert (' + (up[0] && up[0][1].buf.length) + ')');
      ok(await page.locator('.cmart .cmimg').evaluate(i => new Promise(r => i.complete ? r(i.naturalWidth > 0) : (i.onload = () => r(true), i.onerror = () => r(false)))), 'Bild lädt nicht');
      await tap('.cmart button.cmtx.dn'); await page.waitForSelector('.cmposts,.cmempty'); await idle();
      ok(await nPosts('all-aktien') === 1 && ![...IMG.keys()].some(p => p.startsWith(g + '/')), 'Bildbeitrag samt Bild nicht gelöscht');
      // ---- 3) Tageslimit (5 Beiträge; der gelöschte zählt mit)
      for (let i = 0; i < 3; i++) await D.grpc(g, 'post', { p_channel: 'all-aktien', p_name: 'Gast_Test', p_title: 'Füller ' + i, p_body: 'x', p_kind: 'text' });
      await tap('#cmnew'); await tap('.cmkind[data-kind="text"]'); await fill('#cmtitle', 'Sechster Beitrag'); await fill('#cmbody', 'zu viel');
      await tap('#cmpub'); await page.waitForSelector('.cmerr'); ok((await txt('.cmerr')).includes('Grenze von 5 Beiträgen'), 'Tageslimit-Meldung: ' + await txt('.cmerr'));
      ok(await nPosts('all-aktien') === 4, 'sechster Beitrag gespeichert');

      // ---- 4) Gold+ blockt Gäste und niedrige Ränge; Anmelden per E-Mail-Link
      await page.evaluate(() => cmList()); await idle(); await tap('.cmch[data-ch="gold-aktien"]'); await idle();
      ok((await page.$$('.cmpost')).length === 1, 'Gold+ für Gäste nicht lesbar');
      ok((await txt('#cmnew')).includes('Anmelden, um hier zu posten'), 'Gast-Knopf in Gold+');
      await tap('.cmpost'); await idle(); ok(!(await page.$('#cmcbody')), 'Gast kann in Gold+ kommentieren');
      await tap('.cmtop .pill'); await idle();
      await tap('#cmnew'); await page.waitForSelector('#cmmail'); await shot('5-anmelden'); await fill('#cmmail', 'low@x.de'); await tap('#cmmailgo'); await page.waitForSelector('.cmok');
      ok(await page.evaluate(() => window.__cmOtp.email === 'low@x.de' && /\?community=1$/.test(window.__cmOtp.options.emailRedirectTo)), 'Anmelde-Link mit Rückweg ?community=1');
      await tap('.cmsheet .cmtx'); // Schließen
      const low = await page.evaluate(() => CM_FAKE_SB.__login('low@x.de')); // Klick auf den Link
      await page.waitForSelector('#cmacname'); await fill('#cmacname', 'Lowi'); await tap('#cmacsave'); await page.waitForFunction(() => !document.querySelector('.cmsheet')); await idle();
      ok((await txt('.cmme')).includes('Lowi · Level 10 · Bronze'), 'Konto-Anzeige: ' + await txt('.cmme'));
      ok((await q1('select level from public.profiles where id = $1', [low]))[0].level === 10, 'Level aus der App nicht übernommen');
      ok((await txt('#cmnew')).includes('Posten ab Gold'), 'Bronze-Knopf in Gold+');
      await tap('#cmnew'); ok(!(await page.$('.cmkinds')), 'Bronze kommt in Gold+ zum Schreiben');
      await page.evaluate(() => cmFeed('all-crypto')); await idle(); await tap('.cmpost'); await idle();
      ok(!(await page.$('#cmcname')), 'Konto wird nach Namen gefragt');
      const ts0 = await page.evaluate(() => window.__tsN);
      await fill('#cmcbody', 'Ich sehe es als Expanded Flat.'); await tap('#cmsend'); await idle(); await page.waitForTimeout(200);
      ok((await page.$$('.cmcm')).length === 3 && (await page.locator('.cmcm').last().textContent()).includes('Lowi'), 'Kommentar von Lowi');
      ok((await page.$$('.cmup')).length === 0, 'Bronze sieht Upranken bei Gold');

      // ---- 5) Upranken: Ben (Gold) hebt Lowi bis Gold
      await page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await page.waitForTimeout(400); await page.evaluate(() => cmPost(CMS.p.id)); await idle();
      ok((await txt('.cmme')).includes('Ben · Level 40 · Gold'), 'Ben angemeldet');
      ok((await page.$$('.cmup')).length === 1, 'Upranken bei Lowi fehlt (Gäste nie)');
      await tap('.cmup'); await idle(); ok((await page.locator('.cmcm').last().textContent()).includes('Silber'), 'nach Uprank nicht Silber');
      await tap('.cmup'); await idle(); ok((await page.locator('.cmcm').last().textContent()).includes('Gold'), 'nach Uprank nicht Gold');
      ok((await page.$$('.cmup')).length === 0, 'Upranken über den eigenen Rang möglich');
      ok((await q1('select to_rank from public.uprank_log where target_id = $1 order by id', [low])).map(r => r.to_rank).join() === '2,3', 'Upranks nicht protokolliert');
      await page.evaluate(() => CM_FAKE_SB.__login('low@x.de')); await page.waitForTimeout(400); await page.evaluate(() => cmFeed('gold-crypto')); await idle();
      ok(await page.evaluate(() => window.__tsN) === ts0, 'Konto braucht Turnstile');
      ok((await txt('#cmnew')).includes('Chart teilen'), 'Lowi (Gold per Uprank) darf nicht posten');
      await tap('#cmnew'); await tap('.cmkind[data-kind="text"]');
      ok(!(await page.$('#cmname')), 'Konto sieht Namensfeld');
      await fill('#cmtitle', 'Gold per Uprank'); await fill('#cmbody', 'Mein erster Gold-Beitrag.'); await tap('#cmpub'); await page.waitForSelector('.cmart'); await idle();
      ok(await nPosts('gold-crypto') === 1, 'Gold-Beitrag nicht gespeichert');
      const lowPost = +(await q1("select id from public.posts where channel_id = 'gold-crypto'"))[0].id;

      // ---- 6) Melden von drei Geräten blendet aus
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => CM_FAKE_SB.auth.signOut()); await page.waitForTimeout(200);
        await page.evaluate(s => cmPost(s), seed); await idle();
        await tap('.cmart button[aria-label="Beitrag melden"]'); await page.waitForSelector('.cmreason');
        await tap('.cmreason[data-r="' + ['spam', 'beleidigend', 'sonstiges'][i] + '"]');
        if (i === 2) await fill('#cmnote', 'Werbung für Signalgruppe');
        await tap('#cmrepgo'); await page.waitForFunction(() => !document.querySelector('.cmsheet'), null, { timeout: 5000 }).catch(async () => fail('Melden ' + i + ': ' + await txt('.cmsheet') + JSON.stringify(await page.evaluate(() => [CMS.sheet, CMS.me, document.querySelector('#cmrepgo').disabled, CMS.busy])))); await idle();
      }
      ok((await page.$$('.cmpost')).length === 0 && !(await page.evaluate(() => document.body.innerText.includes('Welle 4 schon fertig?'))), 'nach 3 Meldungen nicht ausgeblendet');
      ok((await q1('select hidden from public.posts where id = $1', [seed]))[0].hidden === true, 'hidden nicht gesetzt');
      // eine Meldung zu Lowis Gold-Beitrag und zu Lisas Kommentar (für Rang zurücksetzen bzw. Gerät sperren)
      await D.rpc(gx, 'report_create', { p_type: 'post', p_id: lowPost, p_reason: 'anlage' });
      const lisaC = +(await q1('select id from public.comments where author_id = $1', [gy]))[0].id;
      await D.rpc(gx, 'report_create', { p_type: 'comment', p_id: lisaC, p_reason: 'beleidigend' });

      // ---- 7) Admin
      await page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await page.waitForTimeout(300); await page.evaluate(() => cmList()); await idle();
      await tap('.cmadm'); await page.waitForSelector('.cmad'); await idle();
      await shot('6-moderation');
      ok((await page.$$('.cmad')).length === 3, 'Moderation zeigt ' + (await page.$$('.cmad')).length + ' statt 3');
      const ad = await txt('.cmad[data-ad="post-' + seed + '"]');
      ok(ad.includes('ausgeblendet') && ad.includes('Spam oder Werbung · 1') && ad.includes('Werbung für Signalgruppe') && ad.includes('Gerät'), 'Admin-Karte: ' + ad.replace(/\s+/g, ' '));
      await tap('.cmad[data-ad="post-' + lowPost + '"] button:has-text("Rang zurücksetzen")'); await idle();
      ok((await q1('select rank_cap from public.profiles where id = $1', [low]))[0].rank_cap === 0, 'Rang nicht zurückgesetzt');
      ok((await txt('.cmad[data-ad="post-' + lowPost + '"]')).includes('Rang zurückgesetzt'), 'Anzeige Rang zurückgesetzt');
      await tap('.cmad[data-ad="post-' + lowPost + '"] button:has-text("Freigeben")'); await idle();
      ok(!(await page.$('.cmad[data-ad="post-' + lowPost + '"]')), 'Freigeben');
      await tap('.cmad[data-ad="comment-' + lisaC + '"] button:has-text("Gerät sperren")'); await idle();
      ok((await q1('select banned from public.profiles where id = $1', [gy]))[0].banned === true, 'Gerät nicht gesperrt');
      await tap('.cmad[data-ad="post-' + seed + '"] button.cmdn'); await idle();
      ok(!(await q1('select id from public.posts where id = $1', [seed])).length && !IMG.has(gx + '/seed.jpg'), 'Admin-Löschen samt Bild');
      ok((await q1('select action from public.admin_log order by id')).map(r => r.action).join() === 'rank_reset,release,ban,post_delete', 'Admin-Protokoll');
      await page.evaluate(() => CM_FAKE_SB.__login('low@x.de')); await page.waitForTimeout(300); await page.evaluate(() => cmFeed('gold-crypto')); await idle();
      ok((await txt('#cmnew')).includes('Posten ab Gold'), 'nach Rang zurücksetzen noch Gold');

      // ---- 8) Geteilte Zählung aus „Eigenen Chart prüfen“ (als Gast)
      await page.evaluate(() => CM_FAKE_SB.auth.signOut()); await page.waitForTimeout(200);
      await page.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 800; cv.height = 500; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 500);
        g.strokeStyle = '#1E5EFF'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 450); g.lineTo(200, 150); g.lineTo(300, 300); g.lineTo(600, 50); g.stroke();
        cmShareCount(await new Promise(r => cv.toBlob(r, 'image/png')), { ok: true, state: 'warn', head: 'Prüfe die Subwellen.', lines: ['In Welle 3 passt die innere Struktur nicht sicher.'] }); });
      await page.waitForSelector('.cmprev img'); await idle();
      ok((await page.$eval('.cmkind.on', e => e.dataset.kind)) === 'count' && (await txt('.cmprev')).includes('Subwellen prüfen'), 'Vorschau der Zählung');
      await page.selectOption('#cmchsel', 'all-crypto'); await fill('#cmname', 'Zähler'); await fill('#cmtitle', 'ETH 4h, Welle 3?'); await tap('#cmpub'); await page.waitForSelector('.cmcheck'); await idle(); await shot('7-zaehlung');
      ok((await txt('.cmcheck')).includes('Subwellen prüfen') && (await txt('.cmcheck')).includes('In Welle 3 passt'), 'Prüfergebnis im Beitrag');
      ok((await q1("select check_state from public.posts where title = 'ETH 4h, Welle 3?'"))[0].check_state === 'warn', 'check_state gespeichert');
      await page.evaluate(() => cmFeed('all-crypto')); await idle(); ok((await txt('.cmpost .cmmeta')).includes('Subwellen prüfen'), 'Abzeichen in der Liste');

      // ---- 9) Kontrast der Bereichsfarben, hell und dunkel
      for (const [th, v] of [['light', 'list'], ['dark', 'list'], ['light', 'feed'], ['dark', 'feed']]) {
        await page.evaluate(([t, v]) => { document.documentElement.dataset.theme = t; v === 'list' ? cmList() : (CMS.v = 'feed', CMS.posts.forEach((p, i) => p.check_state = ['ok', 'warn', 'bad'][i % 3]), cmRender()); }, [th, v]); await idle();
        const cs = await page.$$eval(v === 'list' ? '.cmsh,.cmch,.cmsh span' : '.cmchk,.cmby,.cmtitle,.cminfo,.kick', a => a.map(e => { const s = getComputedStyle(e); let b = e, bg; do { bg = getComputedStyle(b).backgroundColor; b = b.parentElement; } while (b && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)); return [s.color, bg, e.textContent.slice(0, 20)]; }));
        cs.forEach(([fg, bg, t]) => ok(contrast(fg, bg) >= 4.5, 'Kontrast ' + th + ' „' + t + '“ ' + contrast(fg, bg).toFixed(2)));
      }
      ok(!errs.length, 'Konsole: ' + errs.slice(0, 3).join(' | '));
    } catch (e) { fail('Abbruch: ' + e.message.split('\n')[0] + ' @ ' + (e.stack.split('\n').find(l => l.includes('community.js')) || '').trim()); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  process.exit(bad ? 1 : 0);
})();
