// Test „Chart-Galerie, Teilen und Gegenzählungen“ mit echten Tipps (04.12.2026, Lenny). Handy, iPad (Touch) und PC (Maus), je zwei Browser
// (Anna und Ben, beide mit Konto und befreundet). supabase-js ist eine Attrappe auf einer lokalen PGlite-Datenbank mit dem echten schema.sql
// (Row Level Security, Buckets charts/dm/community mit Größengrenzen, signierte Links nur, wenn die Lese-Regel des Buckets es erlaubt).
// Prüft: Gast bekommt beim Speichern „Melde dich an, um Charts zu speichern“; Speichern mit Titelvorschlag (Bild ohne Labels, Zählung, Prüfergebnis,
// Verlauf), erneutes Speichern ersetzt; Galerie aus dem Rang-Blatt und aus „Eigenen Chart prüfen“ (Kachel mit Live-Labels, Datum, Status),
// Umbenennen, Öffnen ohne neue Bilderkennung mit derselben Zählung; Grenze (Hinweis ab 45, bei 50 „Lösche alte Charts …“, Speichern abgelehnt,
// Löschen); an Freund senden (Karte im Chat mit Live-Labels, Titel, Status; Vollbild; „Eigene Zählung erstellen“ mit und ohne Vorlage, Vorlage
// grau gestrichelt und nicht anklickbar, Kerzen übernommen); als Beitrag teilen (mit Verlauf), „Gegenzählung posten“, Reiter Original · @Name
// mit Prüfergebnis je Reiter, Vollbild mit Knopf nur bei fremden Zählungen, melden, löschen; Dritte sehen nichts; Datenschutz-Absatz;
// keine waagerechte Scrollleiste; keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/galerie.js   (npm i playwright @electric-sql/pglite; NUR=PC für ein Gerät)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const ROOT = path.resolve(__dirname, '..'), PORT = 8831;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
const LIMIT = { community: 262144, dm: 5242880, charts: 409600 }, MIME = { dm: ['image/jpeg', 'image/webp', 'image/png', 'application/pdf'], charts: ['image/jpeg', 'image/webp', 'image/png'] };
// Impuls als Liniendiagramm: Wendepunkte, x-Lage im Bild und Hoch/Tief
const PV = [20, 60, 40, 100, 80, 125];
const MKC = PV => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 8 + Math.abs(PV[i] - PV[i - 1]) * 1.5);
  const W0 = 900, H0 = 480, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), x: T.map(xOf), hl: PV.map((p, i) => i ? (p > PV[i - 1] ? 'h' : 'l') : 'l') }; };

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
   remove:async ps=>window.__cmRm(uid(),b,ps),getPublicUrl:p=>({data:{publicUrl:'https://fake.storage/'+p}}),list:async d=>window.__cmLs(uid(),b,d),
   createSignedUrls:async(ps)=>window.__cmSign(uid(),b,ps)})},
  functions:{invoke:async()=>({data:null,error:{message:'nicht im Test'}})}};})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), D = await makeDb(), FILES = new Map();
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => plain((await D.db.query(sql, a || [])).rows);
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    const anna = await byMail('anna@x.de'); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' }); await D.rpc(anna, 'sync_level', { p_level: 22 });
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'handle_set', { p_handle: 'BenTrader' }); await D.rpc(ben, 'sync_level', { p_level: 40 });
    const cleo = await byMail('cleo@x.de'); await D.rpc(cleo, 'handle_set', { p_handle: 'Cleo99' });
    await D.rpc(anna, 'friend_request', { p_user: ben }); await D.rpc(ben, 'friend_request', { p_user: anna });
    const chat = await D.rpc(anna, 'dm_open', { p_user: ben });

    const pages = [];
    const mk = async who => {
      const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept());
      await page.exposeFunction('__cmRpc', async (uid, n, a) => { try { const d = plain(await D.rpc(uid || null, n, a)); rt(n, d).catch(() => {}); return { data: d, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
      await page.exposeFunction('__cmUser', (an, email) => an ? D.user(true) : byMail(email));
      await page.exposeFunction('__cmUp', async (uid, b, p, b64, size, type) => {
        if (size > LIMIT[b]) return { data: null, error: { message: 'The object exceeded the maximum allowed size' } };
        if (MIME[b] && !MIME[b].includes(type)) return { data: null, error: { message: 'mime type ' + type + ' is not supported' } };
        try { await D.as(uid || null, tx => tx.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, $3)', [b, p, uid || null])); }
        catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
        FILES.set(p, { buf: Buffer.from(b64, 'base64'), type, bucket: b }); return { data: { path: p }, error: null }; });
      await page.exposeFunction('__cmRm', async (uid, b, ps) => { for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('delete from storage.objects where bucket_id = $1 and name = $2 returning id', [b, p])); if (r.rows.length) FILES.delete(p); } return { data: [], error: null }; });
      await page.exposeFunction('__cmLs', async (uid, b, d) => { const r = await D.as(uid || null, tx => tx.query('select name from storage.objects where bucket_id = $1 and name like $2', [b, d + '/%'])).catch(() => ({ rows: [] }));
        return { data: r.rows.map(x => ({ name: x.name.slice(d.length + 1) })), error: null }; });
      await page.exposeFunction('__cmSign', async (uid, b, ps) => { const out = [];
        for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('select name from storage.objects where bucket_id = $1 and name = $2', [b, p])).catch(() => ({ rows: [] }));
          out.push(r.rows.length ? { path: p, signedUrl: 'https://fake.storage/signed/' + p + '?token=t', error: null } : { path: p, signedUrl: null, error: 'Object not found' }); }
        return { data: out, error: null }; });
      await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length).replace(/^signed\//, '').split('?')[0], f = FILES.get(p);
        return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.fulfill({ status: 404, body: '' }); });
      await page.addInitScript(FAKE);
      await page.addInitScript(() => { if (!sessionStorage.getItem('glt')) { sessionStorage.setItem('glt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.pgTools', '1');
        localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
      const P = { who, ctx, page, errs }; pages.push(P); return P;
    };
    async function rt(fn, d) { if (fn !== 'dm_send' || !d || !d.id) return; const row = plain((await q1('select * from public.dm_messages where id = $1', [d.id]))[0]);
      for (const P of pages) { const uid = await P.page.evaluate(() => CM_FAKE_SB.__uid()).catch(() => null); if (!uid) continue;
        if ((await D.as(uid, tx => tx.query('select 1 from public.dm_messages where id = $1', [row.id]))).rows.length) await P.page.evaluate(([t, r]) => window.__rtPush(t, r), ['dm_messages', row]).catch(() => {}); } }
    const A = await mk('Anna'), B = await mk('Ben'), touch = !!opt.hasTouch;
    const H = P => {
      const page = P.page;
      const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const tap = async (sel, o) => { if (typeof sel === 'string') { const mb = await page.evaluate(s => { const e = document.querySelector(s), p = e && e.closest('.ocpop[hidden]'); return p ? '#' + p.id.slice(0, -1) : null; }, sel); if (mb) await tap(mb); } /* Eintrag einer Auswahl der Leiste (seit 20.12.2026): erst die Auswahl öffnen */ const loc = typeof sel === 'string' ? page.locator(sel, o) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
      const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => t || '', () => '');
      const idle = () => page.waitForFunction(() => !document.querySelector('.cmload') && !(window.CMS && CMS.busy) && !(window.GLS && GLS.busy), null, { timeout: 10000 }).catch(() => fail(P.who + ': lädt zu lange'));
      const wait = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 8000 }).then(() => true, () => false);
      const login = async e => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.evaluate(() => cmLoadMe().catch(() => null)); await page.waitForTimeout(200); };
      const spy = () => page.evaluate(() => { window.__ocp = 0; if (!window.__ocpw) { window.__ocpw = 1; const f = window.ocPath; window.ocPath = function () { window.__ocp++; return f.apply(this, arguments); }; } });
      // Bild hochladen, ganz übernehmen, Impuls zählen (Punkte auf dem erkannten Verlauf); scale verschiebt die Preise etwas (andere Zählung)
      const upload = async () => { const G = await page.evaluate(MKC, PV);
        await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
        await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
        await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg'); return G; };
      const count = (G, js) => page.evaluate(([G, js]) => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
          for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
          return best ? [best.x, I.h - best.v - .5] : null; };
        const pos = js.map(at); if (pos.some(q => !q)) return false; const F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null;
        PGS.fadd('N', 0, pos[0][0], pos[0][1], 'neu'); for (let k = 1; k < pos.length; k++) PGS.fadd('N', k, pos[k][0], pos[k][1]); return true; }, [G, js]);
      return { page, tap, txt, idle, wait, login, spy, upload, count };
    };
    const a = H(A), b = H(B), base = 'http://localhost:' + PORT + '/';
    const tileBtn = (P, id, t) => P.page.locator('.glt[data-g="' + id + '"] .glact button', { hasText: t });
    const labs = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s + ' svg text.lab:not(.pgilt)')].map(t => t.textContent), sel);
    try {
      // ---- 1) Gast: Speichern verlangt Anmeldung
      await a.page.goto(base); await a.page.waitForSelector('#view');
      const G = await a.upload(); ok(await a.count(G, [0, 1, 2, 3, 4, 5]), 'Anna: Punkte nicht gesetzt');
      await a.tap('#fchk'); await a.page.waitForSelector('#ocgal', { state: 'attached' });
      ok((await a.txt('#ocgal')) === 'In „Meine Charts“ speichern', 'Eintrag „In Meine Charts speichern“ nach dem Prüfen fehlt: ' + await a.txt('#ocgal'));
      await a.tap('#ocgal'); await a.page.waitForSelector('.glsheet');
      ok((await a.txt('.glsheet')).includes('Melde dich an, um Charts zu speichern'), 'Gast-Hinweis beim Speichern: ' + await a.txt('.glsheet'));
      await a.tap('.glsheet button', { hasText: 'Später' }); ok(!(await a.page.$('.glsheet')), 'Blatt nicht geschlossen');
      // ---- 2) Angemeldet speichern (Titelvorschlag), erneut speichern ersetzt
      await a.login('anna@x.de');
      const before = await a.page.evaluate(() => ({ hi: Array.from(PGS.img.path.hi), n: PGS.FR().pts.length, st: PGS.res.state, cdl: PGS.img.cdl ? PGS.img.cdl.length : 0 }));
      await a.tap('#ocgal'); await a.page.waitForSelector('#glname');
      const sug = await a.page.inputValue('#glname'); ok(sug.length >= 3, 'kein Titelvorschlag');
      await a.page.fill('#glname', 'BTC Impuls'); await a.tap('#glsavego'); ok(await a.wait(() => !document.querySelector('.glsheet')), 'Speichern-Blatt bleibt offen: ' + await a.txt('.glsheet'));
      let rows = await q1('select * from public.charts where user_id = $1', [anna]);
      ok(rows.length === 1 && rows[0].title === 'BTC Impuls' && rows[0].check_state === before.st && rows[0].count_data.pts.length === 6 && rows[0].path_data && rows[0].count_data.res, 'Chart nicht vollständig gespeichert: ' + JSON.stringify(rows.map(r => [r.title, r.check_state, r.count_data.pts && r.count_data.pts.length, !!r.path_data])));
      const cid = rows[0] && rows[0].id, f0 = rows[0] && FILES.get(rows[0].image_path);
      ok(f0 && f0.bucket === 'charts' && f0.type === 'image/jpeg' && f0.buf.length <= 409600, 'Bild nicht im Bucket charts');
      if (f0) { const dim = await a.page.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); return [im.naturalWidth, im.naturalHeight]; }, f0.buf.toString('base64'));
        const wh = await a.page.evaluate(() => [PGS.img.w, PGS.img.h]); ok(Math.abs(dim[0] / dim[1] - wh[0] / wh[1]) < .02, 'gespeichertes Bild ist nicht das Bild ohne Labels: ' + dim); }
      await a.tap('#ocgal'); await a.page.waitForTimeout(500);
      ok(!(await a.page.$('.glsheet')) && (await q1('select count(*)::int n from public.charts where user_id = $1', [anna]))[0].n === 1, 'erneutes Speichern legt neuen Chart an');
      // ---- 3) Galerie aus dem Rang-Blatt: Kachel, Umbenennen, Öffnen ohne neue Bilderkennung
      await a.tap('#rkb'); await a.tap('#rkgal'); await a.page.waitForSelector('.glgrid .glt svg'); await a.idle();
      ok((await a.txt('#glcount')) === '1 von 50 gespeichert', 'Zähler: ' + await a.txt('#glcount'));
      const tl = await labs(a.page, '.glt[data-g="' + cid + '"] .zl');
      ok(tl.join() === '1,2,3,4,5', 'Kachel: Labels live erwartet: ' + tl.join());
      ok(/BTC Impuls/.test(await a.txt('.glt .gltt')) && /\d{4}/.test(await a.txt('.glt .glti .mut')) && (await a.page.$('.glt .cmchk')), 'Kachel: Titel, Datum, Status');
      ok(await a.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Galerie: waagerechte Scrollleiste');
      await a.tap(tileBtn(a, cid, 'Umbenennen')); await a.page.fill('#glname', 'BTC Tageschart'); await a.tap('#glrengo');
      ok(await a.wait(() => /BTC Tageschart/.test(document.querySelector('.glt .gltt').textContent)) && (await q1('select title from public.charts where id = $1', [cid]))[0].title === 'BTC Tageschart', 'Umbenennen');
      await a.page.evaluate(() => ownChart()); await a.tap('.mctabs [data-mct="gal"]'); await a.page.waitForSelector('.glgrid'); await a.idle(); // Reiter „Meine Charts“ (05.12.2026 abends)
      await a.spy(); await a.tap(tileBtn(a, cid, 'Öffnen')); await a.page.waitForSelector('#svg.pgsvg'); await a.page.waitForTimeout(200);
      const op = await a.page.evaluate(() => ({ ocp: window.__ocp, n: PGS.FR().pts.length, hi: Array.from(PGS.img.path.hi), gal: PGS.img.gal, cdl: PGS.img.cdl ? PGS.img.cdl.length : 0 }));
      ok(op.ocp === 0 && op.n === before.n && op.hi.join() === before.hi.join() && op.cdl === before.cdl && op.gal && op.gal.id === cid, 'Öffnen: ' + JSON.stringify({ ocp: op.ocp, n: op.n, same: op.hi.join() === before.hi.join(), gal: op.gal }));
      await a.tap('#fchk'); ok(await a.wait(st => typeof PGS !== 'undefined' && PGS && PGS.res && PGS.res.state === st, before.st), 'Prüfen nach dem Öffnen: anderes Ergebnis ' + before.st + ' / ' + await a.page.evaluate(() => JSON.stringify(PGS.res)));
      // ---- 4) Grenze 50: Hinweis ab 45, voll bei 50, Speichern abgelehnt, Löschen
      const fill = async n => { for (let i = 0; i < n; i++) { const p = anna + '/x' + i + '-' + Date.now() + '.jpg'; await q1("insert into storage.objects (bucket_id, name, owner) values ('charts', $1, $2)", [p, anna]);
        await q1("insert into public.charts (user_id, title, image_path, count_data, created_at, updated_at) values ($1, $2, $3, '{\"v\":1,\"w\":10,\"h\":10,\"pts\":[]}', now() - interval '1 day', now() - interval '1 day')", [anna, 'Alt ' + i, p]); } };
      await fill(44); await a.page.evaluate(() => charts()); await a.page.waitForSelector('.glgrid'); await a.idle();
      ok((await a.txt('#glcount')) === '45 von 50 gespeichert' && /Noch 5 Plätze frei/.test(await a.txt('.gllim')), 'Hinweis ab 45: ' + await a.txt('.gllim'));
      await fill(5); await a.page.evaluate(() => charts()); await a.page.waitForSelector('.glgrid'); await a.idle();
      ok(/Lösche alte Charts, um neue zu speichern/.test(await a.txt('.gllim')), 'bei 50: ' + await a.txt('.gllim'));
      await a.upload(); ok(await a.count(G, [0, 1, 2, 3, 4, 5]), 'Punkte'); await a.tap('#ocgal'); await a.page.waitForSelector('#glname'); await a.page.fill('#glname', 'Nummer 51'); await a.tap('#glsavego');
      ok(await a.wait(() => /Lösche alte Charts, um neue zu speichern/.test((document.querySelector('.glsheet .glerr') || {}).textContent || '')), 'Speichern bei 50: ' + await a.txt('.glsheet'));
      ok((await q1('select count(*)::int n from public.charts where user_id = $1', [anna]))[0].n === 50, 'mehr als 50 gespeichert');
      await a.page.keyboard.press('Escape'); ok(!(await a.page.$('.glsheet')), 'Esc schließt das Blatt');
      await a.page.evaluate(() => charts()); await a.page.waitForSelector('.glgrid'); await a.idle();
      const old = (await q1("select id from public.charts where user_id = $1 and title = 'Alt 0'", [anna]))[0].id;
      await a.tap(tileBtn(a, old, 'Löschen')); ok(await a.wait(() => /^49 von 50/.test(document.querySelector('#glcount').textContent)), 'Löschen: ' + await a.txt('#glcount'));
      ok(!(await q1('select 1 from public.charts where id = $1', [old])).length, 'gelöscht in der Datenbank');
      await q1("delete from public.charts where user_id = $1 and title like 'Alt %'", [anna]);
      // ---- 5) An Freund senden: Karte im Chat, Vollbild, eigene Zählung mit und ohne Vorlage
      await a.page.evaluate(() => charts()); await a.page.waitForSelector('.glgrid'); await a.idle();
      await a.tap(tileBtn(a, cid, 'Teilen')); await a.page.waitForSelector('.glfr'); await a.tap('.glfr');
      ok(await a.wait(() => !document.querySelector('.glsheet')), 'Senden-Blatt bleibt offen: ' + await a.txt('.glsheet'));
      const msg = (await q1('select * from public.dm_messages where chat_id = $1 order by id desc limit 1', [chat]))[0];
      ok(msg && msg.chart && msg.chart.title === 'BTC Tageschart' && msg.chart.count.pts.length === 6 && msg.chart.path && FILES.get(msg.file_path) && FILES.get(msg.file_path).bucket === 'dm', 'Nachricht mit Chart: ' + JSON.stringify(msg && msg.chart && Object.keys(msg.chart)));
      await b.page.goto(base + '?community=1'); await b.page.waitForSelector('.cmchats'); await b.login('ben@x.de'); await b.idle();
      await b.page.evaluate(c => dmChat(c), chat); await b.page.waitForSelector('.dmchart .zl svg'); await b.idle();
      ok((await labs(b.page, '.dmchart .zl')).join() === '1,2,3,4,5' && /BTC Tageschart/.test(await b.txt('.dmchart .dmct')) && (await b.page.$('.dmchart .cmchk')), 'Chat-Karte: Labels, Titel, Status');
      ok(await b.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Chat: waagerechte Scrollleiste');
      await b.tap('.dmchart .zl'); await b.page.waitForSelector('.zlv .zlvc svg');
      ok(/BTC Tageschart/.test(await b.txt('.zlvt')) && (await b.txt('.zlvact')) === 'Eigene Zählung erstellen', 'Vollbild: Titel und Knopf');
      await b.spy(); await b.tap('.zlvact'); await b.page.waitForSelector('#svg.pgsvg'); await b.idle(); await b.page.waitForTimeout(200);
      let mi = await b.page.evaluate(() => ({ ocp: window.__ocp, n: PGS.FR().pts.length, t: PGS.img.gal && PGS.img.gal.title, tm: !!PGS.img.tmpl, on: PGS.img.tmpl && PGS.img.tmpl.on, tpl: !!document.querySelector('#svg .gltpl'), cdl: PGS.img.cdl ? PGS.img.cdl.length : 0, zlv: !!document.querySelector('.zlv') }));
      ok(mi.ocp === 0 && mi.n === 0 && mi.t === 'BTC Tageschart · meine Zählung' && mi.tm && !mi.on && !mi.tpl && mi.cdl === before.cdl && !mi.zlv, 'eigene Zählung: ' + JSON.stringify(mi));
      ok((await b.txt('#chtpl')).includes('Zählung von @Anna_EW als Vorlage einblenden') && (await b.page.getAttribute('#chtpl', 'aria-checked')) === 'false', 'Schalter Vorlage: ' + await b.txt('#chtpl'));
      let bc = (await q1('select * from public.charts where user_id = $1', [ben]))[0];
      ok(bc && bc.tmpl_by === 'Anna_EW' && bc.origin_kind === 'dm' && bc.tmpl_data.pts.length === 6 && bc.count_data.pts.length === 0, 'Kopie in Bens Galerie');
      await b.tap('#chtpl');
      const tp = await b.page.evaluate(() => { const g = document.querySelector('#svg .gltpl'); if (!g) return null; const pl = g.querySelector('polyline'), cs = getComputedStyle(pl);
        return { pe: getComputedStyle(g).pointerEvents, dash: cs.strokeDasharray, col: cs.stroke, t: [...g.querySelectorAll('text')].map(x => x.textContent).join(), on: document.querySelector('#chtpl').getAttribute('aria-checked') }; });
      ok(tp && tp.pe === 'none' && tp.dash !== 'none' && tp.t === '1,2,3,4,5' && tp.on === 'true', 'Vorlage: ' + JSON.stringify(tp));
      if (tp) { const hit = await b.page.evaluate(() => { const t = document.querySelector('#svg .gltpl text'), r = t.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!(e && e.closest('.gltpl')); }); ok(!hit, 'Vorlage ist anklickbar'); }
      ok(b.count && await b.count(G, [0, 1, 2, 3, 4, 5]), 'Ben: Punkte (mit Vorlage)');
      await b.tap('#chtpl'); ok(!(await b.page.$('#svg .gltpl')), 'Vorlage lässt sich nicht ausblenden');
      await b.tap('#fchk'); await b.page.waitForSelector('#ocgal', { state: 'attached' }); await b.tap('#ocgal'); await b.page.waitForTimeout(500);
      bc = (await q1('select * from public.charts where user_id = $1', [ben]))[0];
      ok(!(await b.page.$('.glsheet')) && bc.count_data.pts.length === 6 && bc.check_state, 'Bens Zählung gespeichert (ohne Blatt, gleicher Chart)');
      // zweiter Weg: Knopf direkt in der Chat-Karte (ohne Vorlage, Schalter aus)
      await b.page.evaluate(c => { community(); dmChat(c) }, chat); await b.page.waitForSelector('.dmchart .glmine'); await b.idle();
      await b.tap('.dmchart .glmine'); await b.page.waitForSelector('#svg.pgsvg'); await b.idle();
      ok(await b.page.evaluate(() => PGS.FR().pts.length === 0 && PGS.img.tmpl && !PGS.img.tmpl.on && !document.querySelector('#svg .gltpl')), 'Chat-Knopf: leere Zählung ohne Vorlage');
      // ---- 6) Als Beitrag teilen, Gegenzählung posten, Reiter, melden, löschen
      await a.page.evaluate(() => charts()); await a.page.waitForSelector('.glgrid'); await a.idle();
      await a.tap(tileBtn(a, cid, 'Teilen')); await a.tap('#glcm'); await a.page.waitForSelector('.cmcw'); await a.idle();
      ok((await a.page.inputValue('#cmtitle')) === 'BTC Tageschart' && await a.page.evaluate(() => !!document.querySelector('.cmatt .zl svg')), 'Neuer Beitrag mit Chart und Titel');
      await a.tap('#cmchb'); await a.tap('.cmcho[data-cho="all-crypto"]'); await a.tap('#cmpub'); await a.page.waitForSelector('.cmart'); await a.idle();
      const post = (await q1("select * from public.posts where title = 'BTC Tageschart'"))[0];
      ok(post && post.count_data && post.count_data.pts.length === 6 && post.path_data, 'Beitrag mit Zählung und Verlauf: ' + JSON.stringify(post && [!!post.count_data, !!post.path_data]));
      ok(!(await a.page.$('.cmart .glmine')) && !(await a.page.$('.cmtabs')), 'eigener Beitrag: keine Knöpfe, keine Reiter');
      // Feed: Hinweis „Gegenzählung möglich“ an fremden Beiträgen mit Zählung (07.12.2026), nicht am eigenen
      await b.page.evaluate(() => { community(); cmFeed('all-crypto') }); await b.page.waitForSelector('.cmpost[data-post="' + post.id + '"]'); await b.idle();
      ok(!!(await b.page.$('.cmpost[data-post="' + post.id + '"] .cmgz')), 'Feed: „Gegenzählung möglich“ am fremden Beitrag');
      await b.page.evaluate(id => { community(); cmPost(id) }, post.id); await b.page.waitForSelector('.cmart .glmines'); await b.idle();
      ok(await b.page.evaluate(() => { const x = document.querySelector('.cmart .glmbox'), r = x && x.getBoundingClientRect(); return !!x && /Siehst du es anders/.test(x.textContent) && /Antwort unter diesem Beitrag/.test(x.textContent) && r.width > 200 && r.height > 80 }), 'Kasten „Siehst du es anders?“ sichtbar');
      ok((await b.page.locator('.cmart .glmine').allTextContents()).join('|') === 'Gegenzählung posten|Eigene Zählung erstellen', 'Knöpfe unter fremdem Beitrag: ' + (await b.page.locator('.cmart .glmine').allTextContents()).join('|'));
      await b.spy(); await b.tap('.cmart .glmine.p'); await b.page.waitForSelector('#svg.pgsvg'); await b.idle();
      mi = await b.page.evaluate(() => ({ ocp: window.__ocp, c: PGS.img.gal && PGS.img.gal.counter, by: PGS.img.tmpl && PGS.img.tmpl.by, note: (document.querySelector('.gltb') || {}).textContent || '' }));
      ok(mi.ocp === 0 && mi.c === post.id && mi.by === 'Anna_EW' && /Gegenzählung zu „BTC Tageschart“/.test(mi.note), 'Gegenzählung vorbereitet: ' + JSON.stringify(mi));
      ok(await b.count(G, [0, 1, 2, 3, 4, 5]), 'Ben: Gegenzählung zählen');
      await b.page.evaluate(() => { const F = PGS.FR(); F.pts.filter(q => q.i === 4).forEach(q => q.p += 3); }); // etwas andere Zählung
      await b.tap('#fchk'); await b.page.waitForSelector('#ocgal', { state: 'attached' });
      ok((await b.txt('#ocgal')) === 'Gegenzählung posten', 'Knopf heißt „Gegenzählung posten“');
      await b.tap('#ocgal'); await b.page.waitForSelector('.cmart .cmtabs'); await b.idle();
      const pc = await q1('select * from public.post_counts where post_id = $1', [post.id]);
      ok(pc.length === 1 && pc[0].author_id === ben && pc[0].count_data.pts.length === 6, 'Gegenzählung in der Datenbank');
      const tabs = () => b.page.evaluate(() => [...document.querySelectorAll('.cmtabs [role=tab]')].map(t => t.textContent + (t.getAttribute('aria-selected') === 'true' ? '*' : '')));
      ok((await tabs()).join() === 'Original,@BenTrader*', 'Reiter nach dem Posten: ' + (await tabs()).join());
      ok(/Gegenzählung von @BenTrader/.test(await b.txt('.cmkby')) && (await b.page.$('.cmart .cmcheck .cmchk')), 'Reiter Ben: Prüfergebnis und Verfasser');
      const zd = () => b.page.evaluate(id => ZLD[id].D.pts.map(a => a[5]).join(), post.id);
      const zBen = await zd(); await b.tap('.cmtabs [data-ct="0"]');
      ok((await tabs()).join() === 'Original*,@BenTrader' && !(await b.page.$('.cmkby')) && (await zd()) !== zBen && (await zd()) === post.count_data.pts.map(a => a[5]).join(), 'Umschalten auf Original');
      ok((await labs(b.page, '.cmart .zl')).join() === '1,2,3,4,5', 'Original: Labels auf demselben Bild ' + (await labs(b.page, '.cmart .zl')).join());
      await b.tap('.cmart .zl.zlbig'); await b.page.waitForSelector('.zlv'); ok(!!(await b.page.$('.zlvact')), 'Vollbild Original: Knopf fehlt'); await b.tap('.zlvx');
      await b.tap('.cmtabs [role=tab]:nth-child(2)'); await b.tap('.cmart .zl.zlbig'); await b.page.waitForSelector('.zlv'); ok(!(await b.page.$('.zlvact')), 'Vollbild eigene Gegenzählung: Knopf darf nicht da sein'); await b.tap('.zlvx');
      // Anna: Reiter sehen, Zahl in der Übersicht, melden
      await a.page.evaluate(() => cmFeed('all-crypto')); await a.page.waitForSelector('.cmpost'); await a.idle();
      ok(/1 Gegenzählung/.test(await a.txt('.cmpost[data-post="' + post.id + '"]')), 'Übersicht: Zahl der Gegenzählungen');
      await a.page.evaluate(id => cmPost(id), post.id); await a.page.waitForSelector('.cmtabs'); await a.idle();
      await a.tap('.cmtabs [role=tab]:nth-child(2)'); ok(!!(await a.page.$('.cmart .glmine')), 'Anna: „Eigene Zählung erstellen“ bei Bens Gegenzählung');
      await a.tap('.cmart .cmacts button[aria-label="Gegenzählung melden"]'); await a.page.waitForSelector('.cmsheet');
      ok(/Gegenzählung melden/.test(await a.txt('.cmsheet h2')), 'Melde-Blatt'); await a.tap('.cmreason[data-r="spam"]'); await a.tap('#cmrepgo'); await a.page.waitForTimeout(300);
      ok((await q1("select * from public.reports where target_type = 'counter'")).length === 1, 'Meldung gespeichert');
      // Ben löscht seine Gegenzählung
      await b.tap('.cmart .cmacts .cmtx.dn'); ok(await b.wait(() => !document.querySelector('.cmtabs')), 'Reiter nach dem Löschen');
      ok(!(await q1('select 1 from public.post_counts where post_id = $1', [post.id])).length, 'Gegenzählung gelöscht');
      // ---- 7) Dritte sehen nicht geteilte Charts nicht
      ok((await D.rpc(cleo, 'chart_list')).list.length === 0, 'Cleo sieht fremde Charts');
      ok(await D.rpc(cleo, 'chart_get', { p_id: cid }).then(() => false, e => /no_chart/.test(e.message)), 'Cleo öffnet Annas Chart');
      ok(!(await D.as(cleo, tx => tx.query("select name from storage.objects where bucket_id = 'charts'"))).rows.length, 'Cleo sieht Bilder der Galerie');
      ok(await D.rpc(cleo, 'dm_list', { p_chat: chat }).then(() => false, () => true), 'Cleo liest den Chat');
      // ---- 8) Datenschutz
      await a.page.evaluate(() => recht('datenschutz')); await a.page.waitForSelector('.recht');
      ok((await a.txt('.recht')).includes('Chart-Galerie: Angemeldete Nutzer können geprüfte Charts (Bild, Zählung, Prüfergebnis, Titel) speichern. Gespeicherte Charts sind nur für dich sichtbar, bis du sie teilst. Geteilte Charts sehen die Empfänger bzw. bei Beiträgen alle Besucher. Du kannst gespeicherte Charts jederzeit löschen.'), 'Datenschutz-Absatz fehlt');
    } catch (e) { fail('Abbruch: ' + (e && e.stack || e)); }
    for (const P of pages) { ok(!P.errs.length, P.who + ': Konsolenfehler ' + P.errs.slice(0, 3).join(' | ')); await P.ctx.close(); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' Fehler bei ' + checks + ' Prüfungen' : 'Alle ' + checks + ' Prüfungen bestanden (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  process.exit(bad ? 1 : 0);
})();
