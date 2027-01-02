// Test „Meine Charts & Prognosen“ mit privaten Prognosen (05.12.2026 abends, Lenny). Handy, iPad (Touch) und PC (Maus), je zwei Browser (Carl mit
// Konto, Dora als Dritte und Freundin). Attrappe wie tests/galerie.js (Buckets charts/community, signierte Links) plus die echte Edge Function
// supabase/functions/prognosen/index.ts mit nachgebauten Kursquellen (tests/prognosen/markt.js), Datenbank PGlite mit dem echten schema.sql.
// Prüft mit echten Tipps: Startseite „Meine Charts & Prognosen“ mit Untertitel, drei Reiter; „Neue Prognose“ privat ohne Chart (Prüfung mit Kurs,
// Notiz, „← Zurück“), Liste (Symbol, Richtung, Start/Ziel/Invalidierung mit Währung, Restzeit, Status, „privat“, Notiz); Chart prüfen →
// „Als Prognose speichern“ (Chart still in „Meine Charts“, Vorschau in der Liste); Auswertung durch den Lauf der Function; Filter; eigene Quote inkl.
// privater; später als Beitrag teilen („Privat erstellt am …, veröffentlicht am …“, Status beim Veröffentlichen), öffentliche Quote zählt sie
// nicht; Dritte sehen keine privaten; an Freundin schicken (Karte im Chat); Löschen = zurückgezogen; „Direkt öffentlich teilen“ (zählt öffentlich);
// Konto-Schalter „Trefferquote inkl. privater Prognosen im Profil zeigen“ (Zeile im Profil, aus mit 30-Tage-Sperre); ?prognosen=1; Datenschutz-Absatz;
// Tippflächen, keine waagerechte Scrollleiste, keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/meine-prognosen.js   (NUR=PC für ein Gerät, SHOTS=Ordner für Bildschirmfotos)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { makeMarkt, loadFn, DAY, dS } = require('./prognosen/markt');
const ROOT = path.resolve(__dirname, '..'), PORT = 8839;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
// Attrappe aus tests/galerie.js, Edge Functions über window.__cmFn (wie tests/community.js)
const GSRC = fs.readFileSync(path.join(__dirname, 'galerie.js'), 'utf8');
const FAKE = GSRC.slice(GSRC.indexOf('const FAKE = `') + 14, GSRC.indexOf('})();`;', GSRC.indexOf('const FAKE = `')) + 5)
  .replace("functions:{invoke:async()=>({data:null,error:{message:'nicht im Test'}})}",
    "functions:{invoke:async(n,o)=>{const s=get();const r=await window.__cmFn(n,s&&s.user.id,o&&o.body);return r.status===200?{data:r.body,error:null}:{data:null,error:{message:'Edge Function returned a non-2xx status code',context:{json:async()=>r.body}}}}}");
if (!FAKE.includes('__cmFn')) throw new Error('Attrappe: functions nicht ersetzt');
const LIMIT = { community: 262144, dm: 5242880, charts: 409600 };
const PV = [20, 60, 40, 100, 80, 125];
const MKC = PV => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 8 + Math.abs(PV[i] - PV[i - 1]) * 1.5);
  const W0 = 900, H0 = 480, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), x: T.map(xOf), hl: PV.map((p, i) => i ? (p > PV[i - 1] ? 'h' : 'l') : 'l') }; };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const FN = await loadFn();
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    console.log('· ' + name); const T = Date.now();
    const D = await makeDb(), FILES = new Map(), K = makeMarkt(D), touch = !!opt.hasTouch, today = dS(Date.now());
    K.sym('BTCUSDT', 100000); K.sym('ETHUSDT', 4000); K.sym('SOLUSDT', 200);
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const q1 = async (sql, a) => plain((await D.db.query(sql, a || [])).rows);
    const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
    const carl = await byMail('carl@x.de'); await D.rpc(carl, 'handle_set', { p_handle: 'Carl_EW' }); await D.rpc(carl, 'sync_level', { p_level: 22 });
    const dora = await byMail('dora@x.de'); await D.rpc(dora, 'handle_set', { p_handle: 'Dora_D' }); await D.rpc(dora, 'sync_level', { p_level: 22 });
    const fnCall = async (uid, body, hdr = {}) => { const r = await FN.handle(new Request('https://fn.test/prognosen', { method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}), ...hdr }, body: JSON.stringify(body || {}) }), k => K.ENV[k], K.f, { sleep: async () => {} });
      return { status: r.status, body: await r.json() }; };
    const pages = [];
    const mk = async who => {
      const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
      page.on('dialog', d => d.accept());
      await page.exposeFunction('__cmRpc', async (uid, n, a) => { try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
      await page.exposeFunction('__cmUser', (an, email) => an ? D.user(true) : byMail(email));
      await page.exposeFunction('__cmFn', async (n, uid, body) => n === 'prognosen' ? fnCall(uid, body) : { status: 404, body: {} });
      await page.exposeFunction('__cmUp', async (uid, b, p, b64, size, type) => {
        if (size > LIMIT[b]) return { data: null, error: { message: 'The object exceeded the maximum allowed size' } };
        try { await D.as(uid || null, tx => tx.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, $3)', [b, p, uid || null])); }
        catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
        FILES.set(p, { buf: Buffer.from(b64, 'base64'), type, bucket: b }); return { data: { path: p }, error: null }; });
      await page.exposeFunction('__cmRm', async (uid, b, ps) => { for (const p of ps) FILES.delete(p); return { data: [], error: null }; });
      await page.exposeFunction('__cmLs', async () => ({ data: [], error: null }));
      await page.exposeFunction('__cmSign', async (uid, b, ps) => { const out = [];
        for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('select name from storage.objects where bucket_id = $1 and name = $2', [b, p])).catch(() => ({ rows: [] }));
          out.push(r.rows.length ? { path: p, signedUrl: 'https://fake.storage/signed/' + p + '?token=t', error: null } : { path: p, signedUrl: null, error: 'Object not found' }); }
        return { data: out, error: null }; });
      await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length).replace(/^signed\//, '').split('?')[0], f = FILES.get(p);
        return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.fulfill({ status: 404, body: '' }); });
      await page.addInitScript(FAKE);
      await page.addInitScript(() => { if (!sessionStorage.getItem('mpt')) { sessionStorage.setItem('mpt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }
        sessionStorage.setItem('waveChecker.intro', '1'); });
      const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const tap = async (sel, o) => { if (typeof sel === 'string') { const mb = await page.evaluate(s => { const e = document.querySelector(s), p = e && e.closest('.ocpop[hidden]'); return p ? '#' + p.id.slice(0, -1) : null; }, sel); if (mb) await tap(mb); } /* Eintrag einer Auswahl der Leiste (seit 20.12.2026): erst die Auswahl öffnen */ const loc = typeof sel === 'string' ? page.locator(sel, o) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
      const type = async (sel, txt) => { await tap(sel); await page.fill(sel, ''); await page.locator(sel).pressSequentially(txt, { delay: 10 }); await page.waitForTimeout(100); };
      const txt = sel => page.locator(sel).first().innerText({ timeout: 4000 }).then(t => t || '', () => '');
      const wait = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 8000 }).then(() => true, () => false);
      const login = async e => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.evaluate(() => cmLoadMe().catch(() => null)); await page.waitForTimeout(200); };
      const upload = async () => { const G = await page.evaluate(MKC, PV);
        await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
        await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
        await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg'); return G; };
      const count = (G, js) => page.evaluate(([G, js]) => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
          for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
          return best ? [best.x, I.h - best.v - .5] : null; };
        const pos = js.map(at); if (pos.some(q => !q)) return false; const F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null;
        PGS.fadd('N', 0, pos[0][0], pos[0][1], 'neu'); for (let k = 1; k < pos.length; k++) PGS.fadd('N', k, pos[k][0], pos[k][1]); return true; }, [G, js]);
      const symbol = async q => { await type('#fcsym', q); await page.waitForSelector('.fcsugi', { timeout: 4000 }); await tap('.fcsugi');
        await wait(() => /Aktueller Kurs/.test((document.querySelector('#fcpx') || {}).textContent || ''), null, 5000); };
      const P = { who, ctx, page, errs, tap, type, txt, wait, login, upload, count, symbol }; pages.push(P); return P;
    };
    const C = await mk('Carl'), Dd = await mk('Dora'), base = 'http://localhost:' + PORT + '/';
    const noScroll = P => P.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    const sizes = (P, sel) => P.page.$$eval(sel, L => L.filter(e => e.offsetWidth).map(e => Math.round(e.getBoundingClientRect().height)));
    const fcRow = async id => (await q1('select * from public.forecasts where id = $1', [id]))[0];
    const shot = async (P, n) => { if (process.env.SHOTS) await P.page.screenshot({ path: path.join(process.env.SHOTS, n + '-' + name + '.png'), fullPage: true }); };
    try {
      await C.page.goto(base); await C.page.waitForSelector('#view'); await C.login('carl@x.de');
      await Dd.page.goto(base); await Dd.page.waitForSelector('#view'); await Dd.login('dora@x.de');
      // ---- 1) Startseite und Reiter
      await C.page.evaluate(() => home()); await C.page.waitForTimeout(200);
      const card = name === 'Handy' ? '.ownc' : '.iown', ct = await C.txt(card);
      ok(/Meine Charts & Prognosen/.test(ct) && /Chart prüfen, speichern, Prognosen verfolgen/.test(ct), 'Startseite: Titel und Untertitel: ' + ct.replace(/\n/g, ' | '));
      await C.tap(card); await C.page.waitForSelector('.mctabs');
      ok((await C.page.$$eval('.mctabs button', L => L.map(b => b.textContent + (b.classList.contains('on') ? '*' : '')))).join('|') === 'Chart prüfen*|Meine Charts|Prognosen', 'drei Reiter, „Chart prüfen“ aktiv');
      ok(await C.page.locator('#ocfile').count() === 1, 'Reiter „Chart prüfen“ zeigt das Hochladen');
      await C.tap('[data-mct="gal"]'); await C.page.waitForSelector('.glw .mctabs'); ok(await C.page.locator('.glw .mctabs [data-mct="gal"].on').count() === 1, 'Reiter „Meine Charts“');
      await C.tap('[data-mct="fc"]'); await C.page.waitForSelector('.fplw .fplst .fcstats');
      ok(await C.page.locator('.fplw .mctabs [data-mct="fc"].on').count() === 1 && /Keine offenen Prognosen/.test(await C.txt('.fplw')), 'Reiter „Prognosen“ leer');
      ok(/Nur du siehst diese Zahlen/.test(await C.txt('.fplst')), 'eigene Quote „nur für mich“');
      const sz = [...await sizes(C, '.mctabs button'), ...await sizes(C, '#fpnew'), ...await sizes(C, '.fplf button')];
      ok(sz.length >= 7 && sz.every(h => h >= 40), 'Tippflächen Reiter/Filter ≥ 40 px: ' + sz.join(','));
      ok(await noScroll(C), 'Liste: keine waagerechte Scrollleiste');
      // ---- 2) Neue Prognose privat (ohne Chart), „← Zurück“ führt zur Liste
      await C.tap('#fpnew'); await C.page.waitForSelector('.fpw #fcsym');
      ok(await C.page.locator('#back:not([hidden])').count() === 1, '„← Zurück“ im Formular');
      await C.tap('#back'); ok(await C.page.waitForSelector('.fplw', { timeout: 4000 }).then(() => true, () => false), '„← Zurück“ führt zur Liste');
      await C.tap('#fpnew'); await C.page.waitForSelector('.fpw #fcsym');
      await C.symbol('BT');
      ok(/^Aktueller Kurs: 100\.000 USD/.test(await C.txt('#fcpx')), 'Kurszeile im privaten Formular: ' + await C.txt('#fcpx'));
      await C.tap('[data-fcdir="up"]'); await C.type('#fctg', '90000'); await C.type('#fciv', '95000');
      await C.tap('#fpgo'); await C.page.waitForSelector('.fpw .cmerr', { timeout: 3000 }).catch(() => {});
      ok(await C.txt('.fpw .cmerr') === 'Das Ziel muss über dem aktuellen Kurs (100.000 USD) liegen, die Invalidierung darunter.', 'Prüfung mit Kurs: ' + await C.txt('.fpw .cmerr'));
      await C.type('#fctg', '120000'); await C.type('#fciv', '90000'); await C.type('#fpnote', 'Welle 3 startet');
      ok(await C.page.locator('.fpw .cmerr').count() === 0, 'Hinweis verschwindet nach der Änderung');
      ok(await C.page.locator('#fpshr[aria-checked="false"]').count() === 1 && /Privat speichern/.test(await C.txt('#fpgo')), 'Standard privat');
      ok((await sizes(C, '#fpshr, #fpgo, #fpcancel, .fcopt')).every(h => h >= 44), 'Tippflächen im Formular ≥ 44 px');
      ok(await noScroll(C), 'Formular: keine waagerechte Scrollleiste');
      await shot(C, 'neu');
      await C.tap('#fpgo'); await C.page.waitForSelector('.fpli', { timeout: 6000 });
      let li = await C.txt('.fpli');
      ok(/BTC/.test(li) && /steigt/.test(li) && /privat/.test(li) && /offen/.test(li) && /100\.000 USD/.test(li) && /120\.000 USD/.test(li) && /90\.000 USD/.test(li) && /noch \d+ Tage/.test(li) && /Welle 3 startet/.test(li),
        'Eintrag in der Liste: ' + li.replace(/\n/g, ' | '));
      const pv1 = +(await q1('select id from public.forecasts where user_id = $1', [carl]))[0].id; let r = await fcRow(pv1);
      ok(r.private === true && r.post_id === null && +r.start_price === 100000 && r.note === 'Welle 3 startet', 'privat in der Datenbank');
      ok(+(await q1('select count(*) n from public.posts'))[0].n === 0, 'kein Beitrag angelegt');
      // ---- 3) Chart prüfen → „Als Prognose speichern“
      const G = await C.upload(); ok(await C.count(G, [0, 1, 2, 3, 4, 5]), 'Punkte gesetzt');
      await C.tap('#fchk'); await C.page.waitForSelector('#ocfc', { state: 'attached' });
      await C.tap('#ocfc'); await C.page.waitForSelector('.fpw .fpchart', { timeout: 8000 });
      const chTitle = (await q1('select title from public.charts where user_id = $1', [carl]))[0].title;
      ok((await C.txt('.fpchart')).includes(chTitle), 'Formular mit angehängtem Chart „' + chTitle + '“');
      await C.symbol('ET'); await C.tap('[data-fcdir="down"]'); await C.type('#fctg', '3500'); await C.type('#fciv', '4500');
      await C.tap('#fpgo'); await C.page.waitForSelector('.fpli .fplzl svg', { timeout: 8000 }).catch(() => {});
      const pv2 = +(await q1("select id from public.forecasts where user_id = $1 and symbol = 'ETHUSD'", [carl]))[0].id; r = await fcRow(pv2);
      ok(r && r.private && r.chart_id, 'private Prognose mit Chart gespeichert');
      ok(await C.page.locator('.fpli[data-fc="' + pv2 + '"] .fplzl svg').count() === 1, 'Vorschau des Charts in der Liste');
      ok(await C.page.locator('.fpli').count() === 2, 'zwei offene Prognosen');
      await shot(C, 'liste');
      // ---- 4) Auswertung (Lauf der Function), Filter, eigene Quote
      await q1("update public.forecasts set created_at = now() - interval '30 days', checked_to = now() - interval '30 days', until = now() - interval '30 days' + public._fc_interval(horizon) where id = $1", [pv2]);
      K.M.ETHUSDT.day[today - 5 * DAY] = { l: 3400 };
      const key = (await q1('select key from public.fc_cfg where id = 1'))[0].key;
      ok((await fnCall(null, { action: 'run' }, { 'x-fc-key': key })).status === 200 && (await fcRow(pv2)).status === 'hit', 'private Prognose ausgewertet: Ziel erreicht');
      await C.page.evaluate(() => prognosen()); await C.page.waitForSelector('.fplf');
      await C.tap('[data-fpf="done"]'); await C.page.waitForSelector('.fpli', { timeout: 5000 });
      li = await C.txt('.fpli'); ok(/ETH/.test(li) && /Ziel erreicht/.test(li) && /fällt/.test(li) && await C.page.locator('.fpli').count() === 1, 'Filter ausgewertet: ' + li.replace(/\n/g, ' | '));
      ok(/1 offen/.test(await C.txt('.fplst .fcper[data-per="kurz"]')) && /Noch zu wenige ausgewertet \(1 von 5\)/.test(await C.txt('.fplst .fcper[data-per="kurz"]')), 'eigene Quote inkl. privater: ' + (await C.txt('.fplst')).replace(/\n/g, ' | '));
      await C.tap('[data-fpf="all"]'); await C.wait(() => document.querySelectorAll('.fpli').length === 2, null, 5000);
      ok(await C.page.locator('.fpli').count() === 2, 'Filter alle');
      // ---- 5) Später als Beitrag teilen
      await q1("update public.forecasts set note = 'Geheime Notiz 4711' where id = $1", [pv2]); await C.page.evaluate(() => fplLoad()); await C.wait(() => /Geheime Notiz/.test(document.querySelector('#view').innerText), null, 5000); // 02.01.2027: Notiz bleibt privat
      await C.tap('.fpli[data-fc="' + pv2 + '"] .fpshare'); await C.page.waitForSelector('#fpcm');
      await C.tap('#fpcm'); await C.page.waitForSelector('.cmcw .fcshr', { timeout: 8000 });
      ok(/Diese Prognose wird angehängt/.test(await C.txt('.fcshr')) && /veröffentlicht am/.test(await C.txt('.fcshr')), 'Neuer Beitrag mit angehängter Prognose');
      { const B = await C.page.evaluate(() => [CMS.form.body, document.querySelector('.cmcw').innerHTML + [...document.querySelectorAll('.cmcw textarea')].map(x => x.value).join()]); ok(!/Geheime Notiz/.test(B.join()) && /^Meine Prognose für/.test(B[0]), 'private Notiz steht im Beitrag: ' + B[0]); }
      ok(await C.page.evaluate(() => { const l = t('Prognose {0} ▲ steigt', 'X'); return l === 'Prognose X ▲ steigt' && /^Prognose .+ [▲▼] (steigt|fällt)$/.test(CMS.form.title) }), 'Titel der geteilten Prognose');
      await C.tap('#cmpub'); await C.page.waitForSelector('.cmart .fcbox', { timeout: 8000 }).catch(() => {});
      const box = await C.txt('.cmart .fcbox');
      ok(/nachträglich geteilt/i.test(box) && /Privat erstellt am .+, veröffentlicht am /.test(box) && /Status beim Veröffentlichen: Ziel erreicht/.test(box) && /Zählt nicht für die öffentliche Trefferquote/.test(box), 'Beitrag zeigt Kennzeichnung: ' + box.replace(/\n/g, ' | '));
      await shot(C, 'geteilt');
      r = await fcRow(pv2); ok(r.post_id && r.shared_at && r.shared_status === 'hit', 'Datenbank: geteilt mit Status');
      ok(!/Geheime Notiz/.test(JSON.stringify((await q1('select * from public.posts where id = $1', [r.post_id]))[0])), 'private Notiz im gespeicherten Beitrag');
      const sp = r.post_id;
      // ---- 6) Dritte: sehen den geteilten Beitrag, keine privaten, öffentliche Quote ohne später geteilte
      await Dd.page.evaluate(() => { community(); return cmFeed('all-crypto'); }); await Dd.page.waitForSelector('#cmnew', { timeout: 8000 });
      ok(await Dd.page.locator('.cmpost .fcbox').count() === 1, 'Dora sieht nur die geteilte Prognose');
      await Dd.page.evaluate(id => cmPost(id), sp); await Dd.page.waitForSelector('.cmart .fcbox');
      ok(/Privat erstellt am/.test(await Dd.txt('.cmart .fcbox')), 'Dora sieht die Kennzeichnung');
      await Dd.tap('.cmart .cmby .cmwho'); await Dd.page.waitForSelector('.cmsheet .fcstats', { timeout: 5000 });
      let prof = await Dd.txt('.cmsheet');
      ok(/Noch keine ausgewertet/.test(await Dd.txt('.cmsheet .fcper[data-per="mittel"]')) && !/Inklusive privater/i.test(prof), 'öffentliche Quote zählt die später geteilte nicht: ' + prof.replace(/\n/g, ' | '));
      await Dd.page.evaluate(() => cmSheet());
      ok((await D.rpc(dora, 'fc_mine', { p_filter: 'all' })).length === 0 && (await D.rpc(dora, 'forecast_stats', { p_user: carl })).ka == null, 'Dora: keine fremden Prognosen, keine Zahlen inkl. privater');
      // ---- 7) An Freundin schicken
      await D.rpc(carl, 'friend_request', { p_user: dora }); await D.rpc(dora, 'friend_accept', { p_user: carl });
      const chat = await D.rpc(carl, 'dm_open', { p_user: dora });
      await C.page.evaluate(() => prognosen()); await C.page.waitForSelector('.fpli');
      await C.tap('.fpli[data-fc="' + pv1 + '"] .fpshare'); await C.page.waitForSelector('#fpfr [data-chat]', { timeout: 6000 });
      ok(await C.page.locator('#fpcm').count() === 1, 'Teilen-Blatt: Beitrag und Freunde');
      await C.tap('#fpfr [data-chat]'); await C.page.waitForTimeout(500);
      const dm = (await q1('select fc from public.dm_messages where chat_id = $1', [chat]))[0];
      ok(dm && dm.fc && dm.fc.symbol === 'BTCUSD' && dm.fc.sent_status === 'open' && !dm.fc.note, 'an Freundin geschickt (ohne Notiz)');
      await Dd.page.evaluate(c => { community(); return dmChat(c); }, chat); await Dd.page.waitForSelector('.dmfc .fcbox', { timeout: 6000 }).catch(() => {});
      const dmt = await Dd.txt('.dmfc .fcbox');
      ok(/BTCUSD/.test(dmt) && /Status beim Teilen: offen/.test(dmt) && /USD/.test(dmt), 'Karte im Privatchat: ' + dmt.replace(/\n/g, ' | '));
      await shot(Dd, 'chat');
      // ---- 8) Löschen = zurückgezogen
      await C.tap('.fpli[data-fc="' + pv1 + '"] .fpdel'); await C.page.waitForTimeout(600);
      r = await fcRow(pv1); ok(r.status === 'withdrawn' && r.hidden_at, 'gelöschte offene = zurückgezogen');
      ok(await C.page.locator('.fpli[data-fc="' + pv1 + '"]').count() === 0, 'aus der Liste verschwunden');
      ok(/1 zurückgezogen/.test(await C.txt('.fplst .fcper[data-per="kurz"]')), 'eigene Quote: 1 zurückgezogen');
      // ---- 9) Direkt öffentlich teilen: zählt für die öffentliche Quote
      await C.tap('#fpnew'); await C.page.waitForSelector('.fpw #fcsym'); await C.symbol('BT');
      await C.tap('[data-fcdir="up"]'); await C.type('#fctg', '130000'); await C.type('#fciv', '80000'); await C.type('#fpnote', 'Öffentlich');
      ok(/nur für dich/.test(await C.txt('label[for="fpnote"]')), 'Notiz privat beschriftet');
      await C.tap('#fpshr'); ok(/Text deines Beitrags/.test(await C.txt('label[for="fpnote"]')) && !/nur für dich/.test(await C.txt('label[for="fpnote"]')), 'Notiz beim öffentlichen Teilen falsch beschriftet'); ok(await C.page.locator('#fpshr[aria-checked="true"]').count() === 1 && await C.page.locator('[data-fpch="all-crypto"][aria-checked="true"]').count() === 1, 'Schalter öffentlich, Chat Crypto vorgewählt');
      await C.tap('#fpgo'); await C.page.waitForSelector('.cmcw #fcon[aria-checked="true"]', { timeout: 6000 }).catch(() => {});
      ok(await C.page.locator('.cmcw #fcon[aria-checked="true"]').count() === 1 && /BTCUSD/.test(await C.txt('.fcchosen')) && await C.page.locator('#fctg').inputValue().catch(() => '') === '130000', 'Neuer Beitrag mit allem ausgefüllt');
      await C.tap('#cmpub'); await C.page.waitForSelector('.cmart .fcbox', { timeout: 8000 }).catch(() => {});
      const pub = (await q1('select * from public.forecasts where user_id = $1 and not private', [carl]))[0];
      ok(pub && pub.post_id && +pub.target === 130000, 'öffentliche Prognose angelegt');
      ok((await D.rpc(dora, 'forecast_stats', { p_user: carl })).k.kurz.open === 1, 'zählt öffentlich');
      // ---- 10) Konto-Schalter
      await C.page.evaluate(() => rkOpen()); await C.page.waitForSelector('#rkfcpsw', { timeout: 6000 });
      ok(await C.page.locator('#rkfcpsw[aria-checked="false"]').count() === 1 && /Trefferquote inkl\. privater Prognosen im Profil zeigen/.test(await C.txt('#rkfcp')), 'Schalter standardmäßig aus');
      await C.tap('#rkfcpsw'); await C.wait(() => !!document.querySelector('#rkfcpsw[aria-checked="true"]'));
      ok(await C.page.locator('#rkfcpsw[aria-checked="true"]').count() === 1, 'Schalter an');
      await Dd.page.evaluate(id => fcProfile(id), carl); await Dd.page.waitForSelector('.cmsheet .fcka', { timeout: 5000 }).catch(() => {});
      prof = await Dd.txt('.cmsheet');
      ok(/Inklusive privater Prognosen/i.test(prof) && /1 zurückgezogen/.test(await Dd.txt('.cmsheet .fcka .fcper[data-per="kurz"]')), 'Profil zeigt Zeile inkl. privater: ' + prof.replace(/\n/g, ' | '));
      await Dd.page.evaluate(() => cmSheet());
      await C.tap('#rkfcpsw'); await C.wait(() => !!document.querySelector('#rkfcpsw[aria-checked="false"][disabled]'));
      ok(/Wieder einschaltbar ab \d+\. \S+ \d{4}/.test(await C.txt('#rkfcp')), 'aus: Hinweis mit Datum: ' + await C.txt('#rkfcp'));
      ok((await D.rpc(dora, 'forecast_stats', { p_user: carl })).ka == null, 'aus: keine Zahlen inkl. privater');
      await C.page.evaluate(() => rkClose());
      // ---- 11) ?prognosen=1, Datenschutz
      await C.page.goto(base + '?prognosen=1'); ok(await C.page.waitForSelector('.fplw', { timeout: 6000 }).then(() => true, () => false), '?prognosen=1 öffnet „Prognosen“');
      await C.page.evaluate(() => recht('datenschutz')); await C.page.waitForTimeout(200);
      ok((await C.txt('#view')).includes('Private Prognosen: Du kannst Prognosen auch privat speichern. Sie sind nur für dich sichtbar, werden aber wie öffentliche Prognosen automatisch ausgewertet. Erst wenn du sie teilst, sehen andere sie.'), 'Datenschutz-Absatz');
    } catch (e) { fail('Abbruch: ' + (e.stack || e.message)); }
    for (const P of pages) { ok(!P.errs.length, P.who + ': Konsolen-Fehler: ' + P.errs.slice(0, 4).join(' / ')); await P.ctx.close(); }
    console.log('  ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(bad ? 1 : 0);
})();
