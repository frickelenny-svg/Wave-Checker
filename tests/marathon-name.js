// Test „Namen in der Marathon-Rangliste“ (24.12.2026, Lenny): Handy (Touch, Deutsch) und PC (Maus, Englisch) gleichzeitig, Supabase-Attrappe auf PGlite mit
// dem echten schema.sql und der echten Edge Function marathon. Prüft mit echten Tipps:
//  A Gast spielt (eine Runde, dann Beenden), meldet sich mit dem Code an → Rangliste mit „Ohne Namen“ und Hinweis, wählt den @Namen → steht sofort dort, Hinweis weg.
//  B dasselbe ohne Namenswahl („Später“): eingetragen, nichts versperrt den Weg, Hinweis auch auf der Startseite; von dort Name gewählt → Rangliste.
//  C Konto mit @Namen: kein Hinweis; Gast: kein Hinweis auf der Startseite und in der Rangliste.
//  D Anzeigenamen „Start“, „Impuls“, „Welle 4“ und @Impuls bleiben überall, wie sie sind (Rangliste, Feed, Beitrag, Profil, Reaktionen, Suche, Freunde, Chat, Konto).
//  E Vorwoche im Archiv: „Ohne Namen“ in Top 3 und Liste, Hinweis, nach der Wahl zurück zur selben Woche. Name auf anderem Gerät gewählt: Startseite zieht nach.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/marathon-name.js   (NUR=Handy bzw. PC; SHOTS=<Ordner> für Bilder; rund 30 s)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8867, SHOTS = process.env.SHOTS, NUR = process.env.NUR;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', 'de', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', 'en', { viewport: { width: 1366, height: 860 } }]].filter(d => !NUR || d[0] === NUR);
const X = { de: { hint: 'Wähle deinen @Namen, damit du in der Rangliste zu erkennen bist.', btn: 'Namen wählen', none: 'Ohne Namen' },
  en: { hint: 'Choose your @name so people can recognize you on the leaderboard.', btn: 'Choose name', none: 'No name yet' } };
let bad = 0, checks = 0;

async function lauf(browser, FN, dev, lang, opt) {
  const T = X[lang], D = await makeDb(), errs = [], ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + dev + ' (' + lang + '): ' + m); } };
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' }, J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  const f = async (u, init = {}) => { const url = new URL(u), h = init.headers || {};
    if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
    try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } };
  const fn = async (n, uid, body) => { if (n !== 'marathon') return { status: 404, body: {} };
    const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }), k => ENV[k], f);
    return { status: r.status, body: await r.json() }; };
  const WK = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;
  const konto = async (mail, name, handle, pts) => { const id = await D.user(false, mail); await D.rpc(id, 'community_me');
    if (handle) await D.rpc(id, 'handle_set', { p_handle: handle }); if (name) await D.rpc(id, 'profile_set_name', { p_name: name });
    if (pts) await D.db.query('insert into public.marathon_results (week, user_id, points, time_ms, finished_at) values ($1, $2, $3, 60000, now())', [WK, id, pts]); return id; };
  let page; const mk = async mail => { const ctx = await browser.newContext(opt); page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
    await attach(page, D, new Map(), null, fn);
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); window.NS_TEST = false;
      CM_FAKE_SB.auth.verifyOtp = async o => { await CM_FAKE_SB.__login(o.email); return { data: { session: {} }, error: null }; }; });
    await page.goto('http://localhost:' + PORT + '/' + (lang === 'en' ? '?lang=en' : '')); await page.waitForSelector('.hmt');
    if (mail) { await page.evaluate(m => CM_FAKE_SB.__login(m).then(() => cmLoadMe()), mail); await page.evaluate(() => home()); } return ctx; };
  const tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80);
    const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (opt.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(150); };
  const txt = s => page.locator(s).first().innerText({ timeout: 8000 }), shot = n => SHOTS ? page.screenshot({ path: path.join(SHOTS, dev + '-' + n + '.png') }) : null;
  const n = s => page.locator(s).count();
  const breit = async wo => ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), wo + ': waagerechtes Scrollen');
  const board = () => page.waitForSelector('.ewmfin ~ #ewmb .ewmlist li.me:not(.guest)', { timeout: 10000 });
  const waehle = async h => { await page.waitForSelector('#dmhdin'); await page.fill('#dmhdin', h); await page.waitForSelector('.dmhdst.ok', { timeout: 5000 });
    ok((await txt('.dmhdst')).includes('@' + h + ' '), 'Namenswahl: Status nennt @' + h + ' unverändert: ' + await txt('.dmhdst')); await tap('#dmhdgo'); };
  // Gast: Marathon starten, eine Runde lösen, beenden, mit Code anmelden
  const gastLauf = async mail => { ok(await n('.hmn') === 0, 'Gast: Startseite ohne Hinweis'); await tap('#hmgo'); await tap('#ewmgo'); await tap('#ewmok'); await page.waitForSelector('[data-z]', { timeout: 10000 });
    const a = await page.evaluate(() => { const g = mtGen(EWM.s.week, 0); return { z: ZW.findIndex(w => w.pats.includes(g.P.key)), sel: g.R.piv.slice(), k: g.P.key }; });
    await tap('[data-z="' + a.z + '"]'); await page.evaluate(a => FBREG.set(a), a); await tap('#chk');
    if (await page.waitForSelector('[data-b]', { timeout: 1500 }).catch(() => null)) await tap('[data-b="' + a.k + '"]');
    await page.waitForSelector('#ewmnx', { timeout: 10000 }); await tap('#menu'); await tap('#ewmquit'); await page.waitForSelector('.ewmlist li.guest', { timeout: 8000 });
    const pts = await page.evaluate(() => EWM.s.run.points); ok(pts === 100, 'Gast: 100 Punkte (' + pts + ')'); ok(await n('.ewmnh') === 0, 'Gast: Rangliste ohne Hinweis');
    await tap('#ewmlogin'); await page.waitForSelector('#cmmail'); await page.waitForTimeout(300); await page.fill('#cmmail', mail); await tap('#cmmailgo'); await page.waitForSelector('#cmotp');
    await page.fill('#cmotp', '123456'); await board(); await page.waitForTimeout(500); // nachlaufende Ansichten dürfen die Rangliste nicht ersetzen
    ok(await n('.ewmfin') === 1 && await n('#dmhdin') === 0 && await n('.cmsheet') === 0, 'nach der Anmeldung: Rangliste offen, kein Fenster davor'); };
  const hinweis = async wo => { ok(await n('.ewmnh') === 1 && (await txt('.ewmnh p')).trim() === T.hint && (await txt('.ewmnh button')).trim() === T.btn, wo + ': Hinweis über der Rangliste');
    ok(await page.evaluate(() => { const h = document.querySelector('.ewmnh'), l = document.querySelector('.ewmbd'); return h && l && h.getBoundingClientRect().bottom <= l.getBoundingClientRect().top; }), wo + ': Hinweis steht über der Liste'); };
  const sperre = async () => (await D.db.query('select points from public.marathon_results order by points desc')).rows.length;

  try {
    const imp = await konto('imp@x.de', 'Impuls', null, 900), sta = await konto('sta@x.de', 'Start', null, 800), wel = await konto('wel@x.de', 'Welle 4', 'Impuls', 700);
    await konto('leer@x.de', null, null, 600);

    // ---- A Gast → Anmeldung → Name
    let c = await mk(); await gastLauf('a@x.de'); await hinweis('A');
    ok((await txt('.ewmlist li.me')).includes(T.none), 'A: eigene Zeile „' + T.none + '“'); await breit('A'); await shot('A-hinweis');
    ok(await page.$eval('.ewmlist li.me .ewmnn', e => getComputedStyle(e).fontStyle) === 'italic', 'A: Platzhalter dezent');
    await tap('.ewmnh button'); ok(await n('.bk') === 1 && /EW.Marathon/.test(await txt('.bk')), 'A: Zurück führt zum Marathon'); await shot('A-wahl');
    await waehle('Regel_7'); await board();
    ok((await txt('.ewmlist li.me')).includes('@Regel_7'), 'A: neuer Name steht in der Rangliste'); ok(await n('.ewmnh') === 0, 'A: Hinweis weg');
    await page.waitForTimeout(700); ok(await page.evaluate(() => { const r = document.querySelector('.ewmlist li.me').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'A: Zeile im Bild'); await shot('A-name');
    // D Rangliste: Anzeigenamen unverändert, nur der Platzhalter übersetzt
    const L = (await page.$$eval('.ewmlist .ewmnm', l => l.map(e => e.textContent))).join('|');
    ok(L === ['Impuls', 'Start', '@Impuls', T.none, '@Regel_7'].join('|'), 'D: Rangliste ' + L);
    await tap('#menu'); ok(await n('.hmt') === 1 && await n('.hmn') === 0, 'A: Startseite ohne Hinweis'); await c.close();

    // ---- B ohne Namenswahl, dann von der Startseite
    c = await mk(); await gastLauf('b@x.de'); await hinweis('B'); ok(await sperre() === 6, 'B: ohne Namen eingetragen');
    await tap('.ewmnh button'); await tap('.dmhd .cmtx'); await board(); await hinweis('B nach „Später“');
    await tap('#menu'); await page.waitForSelector('.hmn'); ok((await txt('.hmn p')).trim() === T.hint && (await txt('.hmn button')).trim() === T.btn, 'B: Hinweis auf der Startseite'); await breit('B Startseite'); await shot('B-start');
    await tap('.hmn button'); await waehle('Bea_1'); await board(); ok((await txt('.ewmlist li.me')).includes('@Bea_1') && await n('.ewmnh') === 0, 'B: Name nach Wahl von der Startseite');
    await c.close();

    // ---- C Konto mit Namen; Konto ohne Namen, das noch nicht gespielt hat
    c = await mk('wel@x.de'); ok(await n('.hmn') === 0, 'C: Startseite ohne Hinweis'); await tap('#hmgo'); await board(); ok(await n('.ewmnh') === 0, 'C: Rangliste ohne Hinweis'); await c.close();
    c = await mk('neu@x.de'); ok(await n('.hmn') === 1, 'C: Konto ohne Namen: Hinweis auf der Startseite'); await tap('.hmn button'); await tap('.bk'); ok(await n('.hmt') === 1 && await page.locator('#menu').isHidden(), 'C: zurück zur Startseite'); await c.close();

    // ---- D Community: Namen nie übersetzt
    const pid = await D.rpc(imp, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Mein Titel', p_body: 'Text', p_kind: 'text' }).catch(e => { console.log('  post_create: ' + e.message); return null; });
    await D.rpc(sta, 'comment_create', { p_post: pid, p_name: '', p_body: 'Hallo' }); await D.rpc(sta, 'react_toggle', { p_type: 'post', p_id: pid, p_emoji: 'fire' }); await D.rpc(imp, 'react_toggle', { p_type: 'post', p_id: pid, p_emoji: 'like' });
    const lea = await konto('lea@x.de', 'Regel', 'Lea_1'); await D.rpc(wel, 'friend_request', { p_user: lea });
    c = await mk('lea@x.de'); ok((await txt('#rkb')).includes('@Lea_1'), 'D: Kopfzeile');
    await page.evaluate(() => { cmFeed(community() || 'all-crypto'); }); await page.waitForSelector('.cmpost'); ok((await txt('.cmpost .cmby b')) === 'Impuls', 'D: Feed ' + await txt('.cmpost .cmby b'));
    await page.evaluate(id => cmPost(id), pid); await page.waitForSelector('.cmcm'); await page.waitForSelector('.rxc[data-e=fire]');
    ok((await txt('.cmart .cmwho')) === 'Impuls' && (await txt('.cmcm .cmwho')) === 'Start', 'D: Beitrag und Kommentar');
    const al = await page.getAttribute('.cmart .cmwho', 'aria-label'); ok(al === (lang === 'en' ? 'Profile of Impuls' : 'Profil von Impuls'), 'D: ' + al);
    const rl = await page.getAttribute('.rxc[data-e=like]', 'aria-label'); ok(rl === (lang === 'en' ? 'Thumbs up: 1 reaction from Impuls' : 'Daumen hoch: 1 Reaktion von Impuls'), 'D: Reaktion ' + rl);
    await page.evaluate(() => rxWho(document.querySelector('.rxc[data-e=like]'))); ok((await page.locator('.rxwho').textContent()).endsWith('Impuls'), 'D: wer hat reagiert'); await page.evaluate(() => rxWhoHide());
    await tap('.cmart .cmwho'); await page.waitForSelector('.cmsheet .fcstats'); ok((await txt('.cmsheet h2')) === 'Impuls', 'D: Profil ' + await txt('.cmsheet h2')); await page.evaluate(() => cmSheet());
    await page.evaluate(() => dmFriends('req')); await page.waitForSelector('[data-req]'); ok((await txt('[data-req] b')) === '@Impuls', 'D: Anfrage'); await tap('.dmyes'); await page.waitForTimeout(200);
    ok((await page.locator('#toast').innerText()).startsWith('@Impuls '), 'D: Meldung ' + await page.locator('#toast').innerText());
    await page.evaluate(() => { CMS.frQ = 'impu'; dmFriends('search'); dmSearch(); }); await page.waitForSelector('[data-user]'); ok((await txt('[data-user] b')) === '@Impuls', 'D: Suche');
    await page.evaluate(id => dmOpenWith(id), wel); await page.waitForSelector('.dmht b'); ok((await txt('.dmht b')) === '@Impuls', 'D: Chat');
    const S = await page.evaluate(() => [t('Zählung von {0}', '@Impuls'), tx('Zählung von @Impuls'), tx('· nach @Impuls'), tx('Dein @Name: @Impuls'), String(satz('Zählung von @{0}', 'Impuls')), tx('Anfrage an @Impuls gesendet')]);
    ok(S.every(s => /@Impuls( |$)/.test(s)), 'D: Sätze mit @Namen: ' + S.join(' | '));
    ok(await page.evaluate(() => { const d = document.createElement('div'); $('#view').appendChild(d); d.innerHTML = cmTeaseHtml({ post: { author: 'Impuls', title: 'Impuls', rank: 1 }, chan: { label: 'Crypto' } }); return d.querySelector('.cmzby b').textContent; }) === 'Impuls', 'D: Vorschau auf der Startseite'); await c.close();
    // Admin: Namen in Moderation und Sperrliste
    const adm = await konto('adm@x.de', 'Chef', 'Chef_1'); await D.db.query('update public.profiles set is_admin = true where id = $1', [adm]); await D.rpc(adm, 'admin_ban', { p_user: imp, p_ban: true, p_reason: null });
    c = await mk('adm@x.de'); await page.evaluate(() => community({ adm: 'ban' })); await page.waitForSelector('.cmban'); ok((await txt('.cmban .cmwho')) === 'Impuls', 'D: Sperrliste ' + await txt('.cmban .cmwho'));
    await tap('.cmban .cmwho'); await page.waitForSelector('.cmbanh'); ok((await txt('.cmsheet h2')) === 'Impuls', 'D: Admin-Profil'); await c.close();

    // ---- E Vorwoche und Name von einem anderen Gerät
    const leer = (await D.db.query("select id from auth.users where email = 'leer@x.de'")).rows[0].id; await D.db.query('update public.marathon_results set points = 1300 where user_id = $1', [leer]);
    await D.rpc('service', 'marathon_shift', { p_days: 7 });
    c = await mk('leer@x.de'); await tap('#hmgo'); await tap('#ewmar'); await page.waitForSelector('.ewmwk');
    const top = await txt('.ewmtop'); ok(top.includes(T.none) && /Impuls/.test(top) && !/Impulse/.test(top) && !/Mitglied|Member/.test(top), 'E: Top 3 ' + top); await shot('E-archiv');
    await tap('.ewmwk'); await page.waitForSelector('#ewmal .ewmlist'); await hinweis('E'); ok((await txt('.ewmlist li.me')).includes(T.none), 'E: Vorwoche „' + T.none + '“');
    await tap('.ewmnh button'); await waehle('Leo_9'); await page.waitForSelector('#ewmal .ewmlist li.me', { timeout: 8000 });
    ok((await txt('.ewmlist li.me')).includes('@Leo_9') && await n('.ewmnh') === 0 && (await txt('.ewmbt b')).includes(WK.slice(0, 4)), 'E: zurück in derselben Vorwoche mit Namen'); await tap('#ewmbk'); await page.waitForSelector('#ewmgo'); await c.close();
    await D.rpc('service', 'marathon_shift', { p_days: 0 });
    c = await mk('sta@x.de'); ok(await n('.hmn') === 1, 'E: Hinweis vor der Wahl'); await D.rpc(sta, 'handle_set', { p_handle: 'Stanislaus' }); await tap('#hmgo'); await board();
    ok(await n('.ewmnh') === 0, 'E: anderswo gewählt: kein Hinweis'); await tap('#menu'); ok(await n('.hmn') === 0, 'E: Startseite zieht nach'); await c.close();
  } catch (e) { bad++; console.log('  ABBRUCH ' + dev + ': ' + (e.stack || e)); try { console.log('  Seite: ' + (await page.evaluate(() => document.body.innerText)).slice(0, 900)); await shot('abbruch'); } catch (_) {} }
  ok(!errs.length, 'Fehler in der Seite: ' + errs.slice(0, 4).join(' | '));
}

(async () => { const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  await Promise.all(DEV.map(([d, l, o]) => lauf(browser, FN, d, l, o)));
  await browser.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0); })();
