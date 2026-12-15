// Test Anmeldung per 6-stelligem Code (15.12.2026, Lenny: der Link meldet nur das Gerät an, auf dem man die Mail öffnet).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/anmelde-code.js   (npm i playwright @electric-sql/pglite; NUR=Handy|PC)
// Teil 1 (Handy 390 × 844 mit Touch und PC mit Maus, Supabase-Attrappe auf PGlite wie tests/community.js, „Postfach“ im Test = Mail auf einem anderen Gerät):
//  · Gast mit Marathon-Ergebnis und Fortschritt fordert die Mail an: Satz „Tippe auf den Link oder gib hier den 6-stelligen Code ein“, Code-Feld,
//    „Code erneut senden (in … s)“ gesperrt und zählt herunter, Link weiter mit Rückweg ?community=1.
//  · Falscher Code (getippt, sofort geprüft) → „stimmt nicht“; abgelaufener Code → „abgelaufen“; Code erneut senden → neue Mail, alter Code ungültig;
//    5 falsche Versuche → gesperrt, kein weiterer Aufruf; erneut senden hebt die Sperre auf; „E-Mail ändern“ behält die Adresse im Feld.
//  · Richtiger Code eingefügt als „Code: 123 456“ → verifyOtp mit type 'email', angemeldet (Konto im Rang-Symbol), Frage nach dem @Namen,
//    Marathon-Ergebnis mit dem Konto eingetragen, Fortschritt im Konto gespeichert, Lernstand dem Konto zugeordnet.
//  · Anmeldung per Link (zweites Gerät öffnet ?community=1 mit Sitzung) geht weiter. Englisch (PC): Texte und Fehlermeldung.
// Teil 2 (PC): echtes supabase-js gegen nachgebaute Antworten von Supabase Auth: POST /auth/v1/verify mit {email, token, type:'email'},
//    403 otp_expired → „stimmt nicht“, 429 → „Zu viele Versuche“, Erfolg → Sitzung gespeichert, Profil geladen.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8861;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR, URL0 = 'http://localhost:' + PORT + '/';
// Zusatz zur Attrappe: signInWithOtp legt einen Code ins Postfach (Node), verifyOtp prüft ihn dort und meldet bei Erfolg an
const OTP = `(()=>{const A=window.CM_FAKE_SB.auth,so=A.signInWithOtp;
 A.signInWithOtp=async o=>{await so(o);await window.__otpSend(o.email);return{error:null}};
 A.verifyOtp=async o=>{(window.__vArgs=window.__vArgs||[]).push(o);const r=await window.__otpChk(o.email,o.token,o.type);
  if(r.error)return{data:{session:null,user:null},error:r.error};const id=await window.CM_FAKE_SB.__login(o.email);return{data:{session:{user:{id,email:o.email}}},error:null}}})();`;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = (n, m) => { bad++; console.log('  FEHLER ' + n + ': ' + m); };

  async function setup(name, opt, lang) {
    const D = await makeDb(), IMG = new Map(), log = [], claims = [], box = new Map(); let verifies = 0;
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|fake\.storage/.test(m.text())) errs.push(m.text()); });
    await page.exposeFunction('__otpSend', e => { const code = String(100000 + Math.floor(Math.random() * 900000)); box.set(e, { code, n: ((box.get(e) || {}).n || 0) + 1, used: false, expired: false }); });
    await page.exposeFunction('__otpChk', (e, tok, type) => { verifies++; const r = box.get(e);
      if (type !== 'email') return { error: { message: 'Invalid type', code: 'validation_failed', status: 400 } };
      if (!r || r.used || r.expired || r.code !== tok) return { error: { message: 'Token has expired or is invalid', code: 'otp_expired', status: 403 } };
      r.used = true; return { ok: true }; });
    const fn = async (n, uid, body) => { if (n === 'marathon' && body && body.action === 'claim') { claims.push({ uid, claim: body.claim }); return { status: 200, body: { ok: true } }; } return { status: 404, body: {} }; };
    await attach(page, D, IMG, log, fn);
    await page.addInitScript(OTP);
    await page.addInitScript(() => { if (!sessionStorage.getItem('ac')) { sessionStorage.setItem('ac', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 2 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto(URL0 + (lang === 'en' ? '?lang=en' : ''), { waitUntil: 'load' }); await page.waitForTimeout(400);
    await page.evaluate(() => { const o = window.toast; window.__toasts = []; window.toast = h => { window.__toasts.push(h); return o(h); }; }); // alle Meldungen merken (eine ersetzt die andere)
    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 5000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(60); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const txt = sel => page.locator(sel).first().textContent({ timeout: 3000 }).then(t => (t || '').replace(/\s+/g, ' ').trim(), () => '');
    return { D, log, claims, box, ctx, page, touch, errs, tap, txt, verifies: () => verifies };
  }
  // Code eintippen (Tastatur) bzw. einfügen (ganzer Text auf einmal, wie aus der Zwischenablage)
  const typeCode = async (G, code) => { await G.tap('#cmotp'); await G.page.keyboard.type(code, { delay: 30 }); await G.page.waitForTimeout(500); };
  const pasteCode = async (G, text) => { await G.tap('#cmotp'); await G.page.evaluate(v => { const i = document.querySelector('#cmotp'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, text); await G.page.waitForTimeout(500); };
  const err = G => G.txt('.cmsheet .cmerr');
  const wrong = c => String((+c + 1) % 1000000).padStart(6, '0');

  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), ok = (c, m) => { checks++; if (!c) fail(name, m); };
    const G = await setup(name, opt), { page, box, D } = G, mail = name.toLowerCase() + '@schule.de';
    // Gast: anonyme Anmeldung, Marathon-Ergebnis dieser Woche mit Schlüssel zum Eintragen
    await page.evaluate(async () => { await cmAuth(); localStorage.setItem('waveChecker.marathon', JSON.stringify({ week: mtWeek().id, claim: 'k-gast', pts: 1240, fin: true })); });
    const guest = await page.evaluate(() => CM_FAKE_SB.__uid());
    // Anmelden aus dem Rang-Blatt
    await page.evaluate(() => cmGo('login')); await page.waitForSelector('#cmmail');
    ok(/6-stelligen Code/.test(await G.txt('.cmsheet')), 'Hinweis auf den Code vor dem Absenden');
    await G.tap('#cmmail'); await page.fill('#cmmail', mail); await G.tap('#cmmailgo'); await page.waitForSelector('#cmotp', { timeout: 5000 });
    const s1 = await G.txt('.cmsheet .cmok');
    ok(s1.includes('Wir haben dir eine E-Mail an ' + mail + ' geschickt. Tippe auf den Link oder gib hier den 6-stelligen Code ein.'), 'Satz nach dem Absenden: ' + s1);
    ok(await page.evaluate(() => window.__cmOtp && /\?community=1$/.test(window.__cmOtp.options.emailRedirectTo) && window.__cmOtp.options.shouldCreateUser === true), 'Link weiter mit Rückweg ?community=1');
    ok(box.get(mail) && box.get(mail).n === 1, 'eine Mail im Postfach');
    ok(await page.evaluate(() => document.activeElement && document.activeElement.id === 'cmotp'), 'Code-Feld hat den Fokus');
    const at = await page.$eval('#cmotp', i => ({ m: i.inputMode, a: i.autocomplete, h: i.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(i).fontSize) }));
    ok(at.m === 'numeric' && at.a === 'one-time-code' && at.h >= 44 && at.fs >= 20, 'Code-Feld: Ziffern-Tastatur, one-time-code, groß ' + JSON.stringify(at));
    const r0 = await G.txt('#cmotpre'); ok(/^Code erneut senden \(in \d+ s\)$/.test(r0) && await page.$eval('#cmotpre', b => b.disabled), 'Erneut senden gesperrt mit Wartezeit: ' + r0);
    await page.waitForTimeout(2100); const r1 = await G.txt('#cmotpre'); ok(r1 !== r0 && /in \d+ s/.test(r1), 'Wartezeit zählt herunter: ' + r0 + ' → ' + r1);
    for (const sel of ['#cmotpre', '#cmotpmail', '#cmotpgo']) { const h = await page.$eval(sel, b => b.getBoundingClientRect().height); ok(h >= 44, sel + ' Tippfläche ≥ 44 px (' + h + ')'); }
    // 1. falscher Code, getippt → sofort geprüft
    const c1 = box.get(mail).code; await typeCode(G, wrong(c1));
    ok(G.verifies() === 1, 'bei 6 Ziffern automatisch abgeschickt (' + G.verifies() + ')');
    ok(/Der Code stimmt nicht/.test(await err(G)), 'falscher Code: ' + await err(G));
    ok(await page.$eval('#cmotp', i => i.value === '' && !i.disabled), 'Feld danach leer und bereit');
    // weniger als 6 Ziffern: nichts geschickt
    await typeCode(G, '123'); ok(G.verifies() === 1, 'unter 6 Ziffern nicht abgeschickt'); ok(!(await err(G)), 'Meldung verschwindet beim Tippen');
    await G.tap('#cmotpgo'); ok(/Gib die 6 Ziffern/.test(await err(G)) && G.verifies() === 1, 'Knopf mit 3 Ziffern: Hinweis, kein Aufruf');
    // 2. abgelaufener Code (richtig, aber über der Gültigkeit)
    box.get(mail).expired = true; await page.evaluate(() => { CMS.sheet.at -= 61 * 60000; });
    await pasteCode(G, c1); ok(/Der Code ist abgelaufen/.test(await err(G)), 'abgelaufener Code: ' + await err(G));
    // 3. Code erneut senden (Wartezeit ist vorbei)
    await page.waitForTimeout(1200); ok(await G.txt('#cmotpre') === 'Code erneut senden' && !(await page.$eval('#cmotpre', b => b.disabled)), 'Erneut senden frei nach der Wartezeit');
    await G.tap('#cmotpre'); await page.waitForTimeout(300);
    ok(box.get(mail).n === 2, 'zweite Mail verschickt');
    ok(/in \d+ s/.test(await G.txt('#cmotpre')) && await page.$eval('#cmotpre', b => b.disabled), 'danach wieder Wartezeit');
    ok(await page.evaluate(() => window.__toasts.some(h => /Neue E-Mail ist unterwegs/.test(h))), 'Meldung „Neue E-Mail ist unterwegs“');
    const c2 = box.get(mail).code;
    if (c1 !== c2) { await pasteCode(G, c1); ok(/stimmt nicht/.test(await err(G)), 'alter Code nach erneutem Senden ungültig'); }
    // 4. zu viele Versuche
    const n0 = G.verifies(), tries0 = await page.evaluate(() => CMS.sheet.tries);
    for (let k = tries0; k < 5; k++) await pasteCode(G, wrong(c2));
    ok(/Zu viele falsche Versuche/.test(await err(G)), 'nach 5 falschen Versuchen gesperrt: ' + await err(G));
    ok(await page.$eval('#cmotp', i => i.disabled) && await page.$eval('#cmotpgo', b => b.disabled), 'Feld und Knopf gesperrt');
    const n1 = G.verifies(); await page.evaluate(() => cmOtpGo()); await page.waitForTimeout(200); ok(G.verifies() === n1, 'gesperrt: kein weiterer Aufruf');
    await page.evaluate(() => { CMS.sheet.at -= 61000; }); await page.waitForTimeout(1200); await G.tap('#cmotpre');
    ok(await page.$eval('#cmotp', i => !i.disabled) && box.get(mail).n === 3, 'erneut senden hebt die Sperre auf');
    // 5. E-Mail ändern: Adresse bleibt im Feld, zurück zum Code
    await G.tap('#cmotpmail'); ok(await page.$eval('#cmmail', i => i.value) === mail, '„E-Mail ändern“ behält die Adresse');
    await G.tap('#cmmailgo'); await page.waitForSelector('#cmotp'); ok(box.get(mail).n === 4, 'nach „E-Mail ändern“ neue Mail');
    // 6. richtiger Code, eingefügt mit Text und Leerzeichen (Mail auf dem anderen Gerät)
    const c4 = box.get(mail).code; await pasteCode(G, 'Code: ' + c4.slice(0, 3) + ' ' + c4.slice(3));
    await page.waitForFunction(() => !document.querySelector('.cmsheet #cmotp'), null, { timeout: 5000 }).catch(() => {});
    const va = await page.evaluate(() => window.__vArgs[window.__vArgs.length - 1]);
    ok(va && va.type === 'email' && va.token === c4 && va.email === mail, 'verifyOtp mit type email: ' + JSON.stringify(va));
    const uid = await page.evaluate(() => CM_FAKE_SB.__uid()); ok(uid && uid !== guest, 'angemeldet mit Konto');
    await page.waitForFunction(() => CMS.v === 'handle', null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(() => CMS.v) === 'handle', 'danach Frage nach dem @Namen (wie beim Link)');
    ok(await page.evaluate(() => window.__toasts.some(h => /Du bist angemeldet/.test(h))), 'Meldung „Du bist angemeldet“');
    const me = await page.evaluate(() => JSON.parse(localStorage.getItem('waveChecker.commMe') || 'null')); ok(me && me.id === uid && me.email === mail, 'Konto gemerkt (Rang-Symbol): ' + JSON.stringify(me));
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('waveChecker.marathon') || '{}').claimed === true, null, { timeout: 8000 }).catch(() => {});
    ok(G.claims.length === 1 && G.claims[0].uid === uid && G.claims[0].claim === 'k-gast', 'Marathon-Ergebnis mit dem Konto eingetragen: ' + JSON.stringify(G.claims));
    ok(await page.evaluate(() => window.__toasts.some(h => /Marathon-Ergebnis ist in der Rangliste/.test(h))), 'Meldung „Marathon-Ergebnis … eingetragen“');
    await page.waitForTimeout(2500);
    const pr = plain((await D.db.query('select data from public.progress where user_id = $1', [uid])).rows);
    ok(pr.length === 1 && JSON.stringify(pr[0].data).includes('450'), 'Fortschritt im Konto gespeichert: ' + JSON.stringify(pr).slice(0, 160));
    ok(G.errs.length === 0, 'keine Konsolen-Fehler: ' + G.errs.join(' | '));
    await G.ctx.close();

    // Anmeldung per Link: Mail auf demselben Gerät geöffnet → ?community=1 mit Sitzung
    const L = await setup(name, opt), lm = 'link-' + mail;
    await L.page.evaluate(() => cmGo('login')); await L.page.waitForSelector('#cmmail'); await L.tap('#cmmail'); await L.page.fill('#cmmail', lm); await L.tap('#cmmailgo'); await L.page.waitForSelector('#cmotp');
    const lid = await L.page.evaluate(m => CM_FAKE_SB.__login(m), lm); await L.page.goto(URL0 + '?community=1', { waitUntil: 'load' });
    await L.page.waitForFunction(() => CMS.me && !CMS.me.anon, null, { timeout: 6000 }).catch(() => {});
    ok(await L.page.evaluate(() => CMS.me && CMS.me.id) === lid, 'Link: angemeldet nach ?community=1');
    ok(L.verifies() === 0, 'Link: kein Code nötig');
    ok(L.errs.length === 0, 'Link: keine Konsolen-Fehler: ' + L.errs.join(' | '));
    await L.ctx.close();

    if (name === 'PC') { // Englisch
      const E = await setup(name, opt, 'en'), em = 'en@x.de';
      await E.page.evaluate(() => cmGo('login')); await E.page.waitForSelector('#cmmail');
      ok(/Send sign-in email/.test(await E.txt('#cmmailgo')) && /6-digit code/.test(await E.txt('.cmsheet')), 'Englisch: Knopf und Hinweis');
      await E.tap('#cmmail'); await E.page.fill('#cmmail', em); await E.tap('#cmmailgo'); await E.page.waitForSelector('#cmotp');
      const es = await E.txt('.cmsheet');
      ok(es.includes('We have sent an email to ' + em + '. Tap the link or enter the 6-digit code here.') && /Resend code \(in \d+ s\)/.test(es) && /Change email/.test(es) && /Sign in with code/.test(es), 'Englisch: Texte ' + es.slice(0, 300));
      await E.page.waitForTimeout(1200); ok(/^Resend code \(in \d+ s\)$/.test(await E.txt('#cmotpre')), 'Englisch: Wartezeit nach dem Nachführen ' + await E.txt('#cmotpre'));
      await pasteCode(E, wrong(E.box.get(em).code)); ok(/That code is not right/.test(await err(E)), 'Englisch: falscher Code ' + await err(E));
      ok(E.errs.length === 0, 'Englisch: keine Konsolen-Fehler: ' + E.errs.join(' | '));
      await E.ctx.close();
    }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }

  // Teil 2: echtes supabase-js, Supabase Auth und REST nachgebaut
  if (!NUR || 'PC'.includes(NUR)) {
    const T = Date.now(), n = 'supabase-js', ok = (c, m) => { checks++; if (!c) fail(n, m); };
    const ctx = await browser.newContext(DEV[1][1]), page = await ctx.newPage(), errs = [], reqs = [];
    page.on('pageerror', e => errs.push(e.message));
    let mode = 'wrong';
    const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
    const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + b64({ sub: 'u-max', aud: 'authenticated', role: 'authenticated', exp: now + 3600, email: 'max@x.de', is_anonymous: false }) + '.c2ln';
    const user = { id: 'u-max', aud: 'authenticated', role: 'authenticated', email: 'max@x.de', is_anonymous: false, app_metadata: { provider: 'email' }, user_metadata: {}, created_at: new Date().toISOString() };
    await page.routeWebSocket(/supabase\.co/, () => {});
    await page.route(/supabase\.co\//, async r => { const u = new URL(r.request().url()), b = r.request().postData(); reqs.push({ p: u.pathname, b: b && JSON.parse(b) });
      const J = (st, o) => r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(o) });
      if (u.pathname === '/auth/v1/otp') return J(200, {});
      if (u.pathname === '/auth/v1/verify') {
        if (mode === 'wrong') return J(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
        if (mode === 'limit') return J(429, { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' });
        return J(200, { access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: 'rt', user }); }
      if (u.pathname === '/auth/v1/user') return J(200, user);
      if (u.pathname === '/rest/v1/rpc/community_me') return J(200, { id: 'u-max', anon: false, level: 10, rank: 1, name: 'Max', handle: 'max_w', badge: 0 });
      if (/\/rest\/v1\/rpc\//.test(u.pathname)) return J(200, null);
      return J(200, []); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(300);
    await page.evaluate(() => cmGo('login')); await page.waitForSelector('#cmmail', { timeout: 10000 });
    await page.fill('#cmmail', 'max@x.de'); await page.click('#cmmailgo'); await page.waitForSelector('#cmotp', { timeout: 8000 });
    const otp = reqs.find(q => q.p === '/auth/v1/otp'); ok(otp && otp.b.email === 'max@x.de' && otp.b.create_user === true, 'POST /auth/v1/otp: ' + JSON.stringify(otp && otp.b));
    await page.fill('#cmotp', '111111'); await page.waitForTimeout(800);
    const v = reqs.find(q => q.p === '/auth/v1/verify'); ok(v && v.b.email === 'max@x.de' && v.b.token === '111111' && v.b.type === 'email', 'POST /auth/v1/verify: ' + JSON.stringify(v && v.b));
    ok(/Der Code stimmt nicht/.test(await page.locator('.cmsheet .cmerr').textContent().catch(() => '')), '403 otp_expired → „stimmt nicht“');
    mode = 'limit'; await page.fill('#cmotp', '222222'); await page.waitForTimeout(800);
    ok(/Zu viele Versuche in kurzer Zeit/.test(await page.locator('.cmsheet .cmerr').textContent().catch(() => '')), '429 → „Zu viele Versuche in kurzer Zeit“');
    mode = 'ok'; await page.fill('#cmotp', '333333'); await page.waitForFunction(() => CMS.me && !CMS.me.anon, null, { timeout: 8000 }).catch(() => {});
    const sess = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('waveChecker.commAuth')) } catch (_) { return null } });
    ok(sess && sess.access_token === jwt && sess.user && sess.user.email === 'max@x.de', 'Sitzung gespeichert');
    ok(await page.evaluate(() => CMS.me && CMS.me.handle) === 'max_w' && await page.evaluate(() => !CMS.sheet), 'Profil geladen, Blatt zu');
    ok(errs.length === 0, 'keine Seitenfehler: ' + errs.join(' | '));
    await ctx.close(); console.log('supabase-js: ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
  }

  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles OK') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
