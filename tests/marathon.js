// Test „EW-Marathon“ im Browser (09.12.2026, Lenny): Handy 390 px (Touch) und PC (Maus), Deutsch und Englisch, Supabase-Attrappe auf PGlite mit dem
// echten schema.sql (tests/community/browser.js) und der echten Edge Function supabase/functions/marathon/index.ts.
// Prüft mit echten Tipps: Kachel auf der Startseite mit Countdown, Start, Bereit-Seite, alle 12 Runden (Muster erkennen mit Fehlversuch und Tipp,
// Fehler finden erkannt / nicht erkannt + richtige Auswahl / nicht erkannt + falsche Auswahl, Lösung vorher nirgends sichtbar, Blitz, Wie geht es weiter?),
// Punkte nur vom Server, Neuladen mitten in Etappe 2 (Runde falsch, weiter an derselben Stelle), Dialog beim Verlassen (Weiterspielen / Beenden),
// zweiter Versuch verhindert, Gast mit gestrichelter Zeile und „Anmelden und eintragen“, Eintrag nach der Anmeldung, zwei Konten mit denselben Charts,
// Rangliste, Teilen (Text in der Sprache), Wochenwechsel (marathon_shift: neue Woche, Archiv, Abzeichen im Rang-Blatt), keine Konsolen-Fehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/marathon.js   (npm i playwright @electric-sql/pglite; rund 2–3 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8841;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; if (p === '/en/') p = '/en/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, PC = { viewport: { width: 1366, height: 860 } };
const DBG = !!process.env.DBG;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const D = await makeDb(), IMG = new Map(), errs = [];
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const { SRC, FFJ } = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/logik.js')).href);
  const L = new Function('FFJ_DATA', SRC.replace('return{MT_CFG', 'return{PGKOF,MT_CFG'))(FFJ);
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' };
  const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  const f = async (u, init = {}) => { const url = new URL(u), h = init.headers || {};
    if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
    try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } };
  const calls = []; let LASTD = null;
  const fn = async (n, uid, body) => { if (n !== 'marathon') return { status: 404, body: {} }; calls.push({ uid, body });
    const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }), k => ENV[k], f);
    return { status: r.status, body: await r.json() }; };
  const WK = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;

  // richtige bzw. falsche Antworten je Runde (gleiche Logik wie App und Server)
  const C = (() => { const s = fs.readFileSync(path.join(__dirname, 'fehler-text.js'), 'utf8'), i = s.indexOf('const C = ['); return new Function('return ' + s.slice(i + 10, s.indexOf('\n];', i) + 2))(); })();
  const truth = (wk, i) => { const X = L.mtGen(wk, i);
    if (X.m === 'recog') { for (let z = 0; z < 20; z++) if (L.mtJudge(X, { z, sel: X.R.piv }).ok) return { z, sel: X.R.piv.slice() }; }
    if (X.m === 'blitz') return { sel: X.key };
    if (X.m === 'progn') { const ch = {}, pts = []; for (let k = X.cut0 + 1; k < X.P.labels.length; k++) { ch[k] = L.PGKOF[X.R.tree.kids[k - 1].key];
      X.R.piv.filter(q => q.lev === 2 && q.w1 === k).sort((a, b) => a.t - b.t).forEach(q => pts.push({ x: q.t, p: q.p })); } return { ch, pts }; }
    if (X.m === 'find') { for (const c of C.filter(c => c.id === X.G.id)) for (const t of c.ok) for (const w of X.G.inv) if (L.mtJudge(X, { w, txt: t }).ok) return { w, txt: t };
      return { w: X.G.wv, txt: null }; } };

  const mk = async (opt, who, lang) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    await attach(page, D, IMG, null, fn);
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); window.NS_TEST = false; });
    await page.goto('http://localhost:' + PORT + '/' + (lang === 'en' ? '?lang=en' : '')); await page.waitForSelector('#view');
    const d = { ctx, page, touch: !!opt.hasTouch, who }; LASTD = d; return d; };
  const tap = async (d, sel) => { const l = d.page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await d.page.waitForTimeout(80); const b = await l.boundingBox();
    if (!b) throw new Error(d.who + ': ' + sel + ' nicht sichtbar'); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(200); };
  const txt = d => d.page.evaluate(() => document.querySelector('main').innerText);
  const st = async uid => plain(await D.rpc('service', 'mt_srv_get', { p_uid: uid }));
  const waitIdle = d => d.page.waitForFunction(() => !EWM.busy, null, { timeout: 8000 }).catch(() => {});

  // eine Runde spielen. how: ok | tip | fail1 | meinte | meinteF | skip
  const round = async (d, i, how, lang) => { const x = L.MT_LIST[i], A = truth(WK, i), X = L.mtGen(WK, i);
    if (x.m === 'recog') { await d.page.waitForSelector('[data-z]', { timeout: 10000 });
      ok(/Runde|Round/.test(await d.page.locator('#ewmh').innerText()) && (await d.page.locator('#ewmh').innerText()).includes((x.j + 1) + ' / 5'), d.who + ': Kopf mit Runde ' + (x.j + 1) + ' / 5');
      await tap(d, '[data-z="' + A.z + '"]');
      if (how === 'fail1') { await d.page.evaluate(a => FBREG.set(a), { z: A.z, sel: A.sel.map((v, k) => k === 2 ? v + 9 : v) }); await tap(d, '#chk');
        ok(await d.page.locator('#ewmres').count() === 0, d.who + ': nach einem Fehlversuch läuft die Runde weiter'); }
      if (how === 'tip') { await d.page.evaluate(a => FBREG.set(a), { z: A.z, sel: A.sel.map((v, k) => k === 2 ? v + 9 : v) }); await tap(d, '#chk'); await tap(d, '#tip'); }
      await d.page.evaluate(a => FBREG.set(a), A); await tap(d, '#chk'); }
    else if (x.m === 'progn') { await d.page.waitForSelector('#chk', { timeout: 10000 }); await d.page.waitForTimeout(300);
      await d.page.evaluate(a => FBREG.set(a), A); await tap(d, '#chk'); }
    else if (x.m === 'blitz') { await d.page.waitForSelector('.bzc', { timeout: 10000 }); ok(await d.page.locator('[data-bz]').count() === 0, d.who + ': Blitz: erst der Chart');
      await d.page.waitForSelector('[data-bz]', { timeout: 8000 }); ok(await d.page.locator('[data-bz]').count() === 4, d.who + ': Blitz: vier Antworten'); await tap(d, '[data-bz="' + A.sel + '"]'); }
    else { await d.page.waitForSelector('.ffw [data-w]', { timeout: 10000 });
      if (how === 'skip') { await tap(d, '#dk'); }
      else { await tap(d, '[data-w="' + A.w + '"]'); const t = how === 'ok' && A.txt ? A.txt : 'Keine Ahnung, irgendwas stimmt nicht';
        await d.page.fill('#fft', t); await d.page.dispatchEvent('#fft', 'input'); await tap(d, '#go:visible, #fftgo:visible');
        if (how !== 'ok' || !A.txt) { await d.page.waitForSelector('#ffy', { timeout: 8000 });
          const T = await txt(d), sol = X.G.SR[X.G.id].name;
          ok(/Nicht erkannt|Not recognized/.test(T), d.who + ': „Nicht erkannt“');
          ok(!/Gesucht war|Im Chart|Was wanted|In the chart|Looked for/i.test(T) && !(await d.page.locator('.ffkon').count()), d.who + ': keine Lösung vor der Auswahl');
          ok(await d.page.locator('#ffy').count() === 1 && await d.page.locator('#ffn').count() === 0 && await d.page.locator('[data-pk]').count() === 0, d.who + ': nur „Das meinte ich“');
          ok(await d.page.locator('#ewmres').count() === 0, d.who + ': Runde noch nicht fertig');
          await tap(d, '#ffy'); await d.page.waitForSelector('[data-pk]');
          const opts = await d.page.$$eval('[data-pk]', L => L.map(b => b.dataset.pk));
          ok(opts.length === 3 && opts.includes(X.G.id) && JSON.stringify(opts) === JSON.stringify(X.opts), d.who + ': drei Regeln wie auf dem Server ' + opts);
          ok(!/Gesucht war|Im Chart/.test(await txt(d)), d.who + ': auch bei der Auswahl keine Lösung');
          await tap(d, '[data-pk="' + (how === 'meinteF' ? opts.find(o => o !== X.G.id) : X.G.id) + '"]'); } } }
    await d.page.waitForSelector('#ewmnx', { timeout: 10000 });
    const s = await d.page.evaluate(i => EWM.s.run.rounds[i], i);
    return s; };
  const next = async d => { const n0 = await d.page.evaluate(() => EWM.s.run.rounds.length); await tap(d, '#ewmnx'); await waitIdle(d);
    if (DBG) console.log('    next: ' + n0 + ' → ' + await d.page.evaluate(() => [EWM.s.run.rounds.length, EWM.i, !!document.querySelector('#ewmnx'), document.querySelector('#ewmnx') && document.querySelector('#ewmnx').disabled].join())); };
  const ready = async (d, s) => { await d.page.waitForSelector('#ewmok', { timeout: 8000 });
    const T = await d.page.locator('.ewmrd').innerText();
    ok(T.includes(s + 1 + '') && /ETAPPE|STAGE/i.test(T) && /Pause|break/i.test(T), d.who + ': Bereit-Seite Etappe ' + (s + 1));
    await tap(d, '#ewmok'); };

  try {
    // ======== 1) Gast am PC (Deutsch): Kachel, Start, ganz durch mit Neuladen in Etappe 2, Dialog beim Verlassen
    console.log('· Gast PC');
    const G = await mk(PC, 'Gast PC');
    ok(await G.page.locator('.ewmtile').count() === 1, 'Startseite PC: Kachel EW-Marathon');
    ok(/endet (in \d+ Tagen|morgen|heute)/.test(await G.page.locator('.ewmtile').innerText()), 'Kachel mit Countdown: ' + await G.page.locator('.ewmtile').innerText());
    await tap(G, '.ewmtile'); await G.page.waitForSelector('#ewmgo', { timeout: 8000 });
    let T = await txt(G);
    ok(/EW-MARATHON · KW \d+/.test(T) && /Wochen-Marathon/.test(T) && /Diese Woche/i.test(T) && /Alle spielen dieselben 12 Charts/.test(T), 'Startseite des Marathons');
    ok(await G.page.locator('.ewmst li').count() === 4 && await G.page.locator('.ewmbars i').count() === 4, 'vier Etappen, vier Balken');
    ok(/Rangliste KW \d+/.test(T), 'Rangliste auf der Startseite');
    await tap(G, '#ewmgo'); await ready(G, 0);
    const pts = [];
    for (let i = 0; i < 5; i++) { pts.push((await round(G, i, i === 1 ? 'fail1' : 'ok')).p); await next(G); if (i === 4) await ready(G, 1); }
    ok(pts.join() === '100,80,100,100,100', 'Etappe 1 Punkte vom Server: ' + pts);
    ok((await G.page.locator('#ewmh').innerText()).includes('480'), 'Kopf zeigt Punkte gesamt 480');
    // Dialog beim Verlassen: Hauptmenü in Runde 6
    await G.page.waitForSelector('.ffw [data-w]');
    await tap(G, '#menu'); ok(await G.page.locator('.ewmdlg').count() === 1 && /Marathon wirklich beenden\?/.test(await G.page.locator('.ewmdlg').innerText()) && /Ein Wiederbeitritt ist nicht möglich/.test(await G.page.locator('.ewmdlg').innerText()), 'Dialog beim Hauptmenü');
    await tap(G, '#ewmstay'); ok(await G.page.locator('.ewmdlg').count() === 0 && await G.page.locator('.ffw [data-w]').count() > 0, 'Weiterspielen: Runde bleibt');
    if (await G.page.locator('#back:not([hidden])').count()) { await tap(G, '#back'); ok(await G.page.locator('.ewmdlg').count() === 1, 'Dialog auch bei „← Zurück“'); await tap(G, '#ewmstay'); }
    pts.push((await round(G, 5, 'meinte')).p); ok(pts[5] === 75, '„Das meinte ich“ + richtige Regel: halbe Punktzahl ' + pts[5]);
    ok(/Gesucht war|Die Regel in einfachen Worten/.test(await txt(G)), 'danach Lösung sichtbar');
    await next(G);
    // Neuladen mitten in Runde 7 (Etappe 2): Runde zählt falsch, weiter mit Runde 8
    await G.page.waitForSelector('.ffw [data-w]'); await G.page.waitForTimeout(400);
    await G.page.reload(); await G.page.waitForSelector('#ewmh', { timeout: 10000 });
    await G.page.waitForSelector('.ffw [data-w]', { timeout: 10000 });
    let s = await G.page.evaluate(() => EWM.s.run);
    ok(s.rounds[6].r === 'f' && s.rounds.length === 8 && s.state === 'run', 'nach Neuladen: Runde 7 falsch, weiter mit Runde 8 (' + s.rounds.length + ')');
    ok((await G.page.locator('#ewmh').innerText()).includes('3 / 3'), 'Kopf: Runde 3 / 3');
    pts.push(0); pts.push((await round(G, 7, 'meinteF')).p); ok(pts[7] === 0, '„Das meinte ich“ + falsche Regel: 0');
    await next(G); await ready(G, 2);
    pts.push((await round(G, 8, 'ok')).p); ok(pts[8] === 200, 'Blitz richtig: 200'); await next(G); await ready(G, 3);
    for (let i = 9; i < 12; i++) { pts.push((await round(G, i, 'ok')).p); await next(G); }
    ok(pts.slice(9).join() === '80,80,80', 'Wie geht es weiter? je 80: ' + pts.slice(9));
    await G.page.waitForSelector('.ewmfin', { timeout: 8000 }); T = await txt(G);
    const sumG = pts.reduce((a, b) => a + b, 0);
    ok(/MARATHON GESCHAFFT/.test(T) && T.includes(String(sumG)), 'Ergebnis ' + sumG + ' angezeigt');
    ok(/Du spielst als Gast/.test(T) && await G.page.locator('#ewmlogin').count() === 1, 'Gast: Hinweis und „Anmelden und eintragen“');
    ok(await G.page.locator('.ewmlist li.guest').count() === 1 && /Du \(Gast, nicht eingetragen\)/.test(T), 'gestrichelte Zeile „Du (Gast, nicht eingetragen)“');
    ok(await G.page.$eval('.ewmlist li.guest', e => getComputedStyle(e).borderStyle) === 'dashed', 'Gast-Zeile gestrichelt');
    ok(/damit wärst du auf Platz 1 von 1/.test(T), 'Platz „damit wärst du …“: ' + (T.match(/Punkte · [^\n]*/) || [''])[0]);
    // zweiter Versuch: Marathon erneut öffnen → Ergebnis, kein Start
    await G.page.evaluate(() => { ewmOff(); home(); }); await G.page.evaluate(() => marathon()); await G.page.waitForSelector('.ewmfin', { timeout: 8000 });
    ok(await G.page.locator('#ewmgo').count() === 0, 'Gast: kein zweiter Versuch');
    // Teilen: Text in der Sprache
    await G.page.evaluate(() => { navigator.canShare = () => false; }); const dl = G.page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await tap(G, '#ewmshare'); const file = await dl;
    ok(file && /ew-marathon-\d{4}-W\d\d\.png/.test(file.suggestedFilename()), 'Teilen: Bild ' + (file && file.suggestedFilename()));
    ok(/Ich habe im EW-Marathon \(KW \d+\) [\d.]+ Punkte geholt/.test(await G.page.evaluate(() => EWMSHARE.txt)), 'Teilen: deutscher Text');
    // Gast meldet sich an → Ergebnis eingetragen
    await tap(G, '#ewmlogin'); await G.page.waitForTimeout(300);
    const gUid = await G.page.evaluate(() => CM_FAKE_SB.__login('gast-pc@x.de')); await D.rpc(gUid, 'handle_set', { p_handle: 'GastPC' });
    await G.page.evaluate(() => { community(); }); await G.page.waitForFunction(() => JSON.parse(localStorage.getItem('waveChecker.marathon') || '{}').claimed === true, null, { timeout: 10000 }).catch(() => {});
    await G.page.waitForSelector('.ewmfin', { timeout: 10000 }).catch(() => {});
    const B1 = plain(await D.rpc(null, 'marathon_board', {}));
    ok(B1.n === 1 && B1.rows[0].name === '@GastPC' && B1.rows[0].points === sumG, 'nach der Anmeldung eingetragen: ' + JSON.stringify(B1.rows));
    ok(await G.page.locator('.ewmfin').count() === 1 && await G.page.locator('.ewmlist li.me:not(.guest)').count() === 1, 'nach der Anmeldung: Ergebnis mit eigener Zeile');
    await G.ctx.close();

    // ======== 2) Konto am Handy (Englisch): gleiche Charts, Tipp, Fehler finden erkannt, Beenden über den Dialog
    console.log('· Konto Handy (Englisch)');
    const H = await mk(HANDY, 'Handy EN', 'en');
    const hUid = await H.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await D.rpc(hUid, 'handle_set', { p_handle: 'Anna_W' });
    await H.page.evaluate(() => home()); await H.page.waitForSelector('.ewmtile');
    ok(/EW Marathon|EW-Marathon/i.test(await H.page.locator('.ewmtile').innerText()) && /ends (in \d+ days|tomorrow|today)/.test(await H.page.locator('.ewmtile').innerText()), 'Handy EN: Kachel mit Countdown ' + await H.page.locator('.ewmtile').innerText());
    await tap(H, '.ewmtile'); await H.page.waitForSelector('#ewmgo');
    T = await txt(H); ok(/Weekly marathon/i.test(T) && /Start marathon/i.test(T) && /This week/i.test(T) && !/Wochen-Marathon|Diese Woche/i.test(T), 'Englische Startseite');
    ok(await H.page.evaluate(() => document.documentElement.scrollWidth <= 391), 'Handy: kein waagerechtes Scrollen');
    const same = await H.page.evaluate(w => [0, 5, 8, 9].map(i => JSON.stringify(mtGen(w, i).R.pr)), WK);
    ok(same.every((s, k) => s === JSON.stringify(L.mtGen(WK, [0, 5, 8, 9][k]).R.pr)), 'Browser und Server: dieselben Charts');
    await tap(H, '#ewmgo'); await ready(H, 0);
    const hp = [(await round(H, 0, 'fail1')).p]; ok(hp[0] === 80, 'Fehlversuch zieht ab (Tipps: tests/marathon-db.js): ' + hp[0]); await next(H);
    for (let i = 1; i < 5; i++) { hp.push((await round(H, i, 'ok')).p); await next(H); }
    // Bereit-Seite: Tab-Leiste sichtbar, Tipp darauf fragt nach (in Runden ist die Leiste ausgeblendet)
    await H.page.waitForSelector('#ewmok'); ok(await H.page.locator('#tabs:not([hidden])').count() === 1, 'Bereit-Seite: Tab-Leiste da');
    await tap(H, '#tabs [data-tab=modes]'); ok(await H.page.locator('.ewmdlg').count() === 1, 'Bereit-Seite: Dialog bei der Tab-Leiste'); await tap(H, '#ewmstay');
    ok(await H.page.locator('#ewmok').count() === 1, 'Weiterspielen: Bereit-Seite bleibt');
    await ready(H, 1);
    const A5 = truth(WK, 5);
    if (A5.txt) { hp.push((await round(H, 5, 'ok')).p); ok(hp[5] === 150 && /Recognized correctly|Richtig erkannt/.test(await txt(H)), 'Fehler finden erkannt: 150'); }
    else { hp.push((await round(H, 5, 'skip')).p); ok(hp[5] === 0, '„Ich weiß nicht“: 0'); }
    await next(H); await H.page.waitForSelector('.ffw [data-w]');
    // Beenden über das Haus-Symbol (Hauptmenü)
    const before = await H.page.evaluate(() => EWM.s.run.points);
    await tap(H, '#menu'); ok(await H.page.locator('.ewmdlg').count() === 1 && /Really end the marathon\?/.test(await H.page.locator('.ewmdlg').innerText()), 'Handy EN: Dialog beim Hauptmenü');
    await tap(H, '#ewmquit'); await H.page.waitForSelector('.ewmfin', { timeout: 8000 });
    T = await txt(H); ok(/MARATHON ENDED/.test(T) && T.includes(String(before)), 'beendet: Punkte bis hierhin ' + before);
    const sv = await st(hUid); ok(sv.run.state === 'quit' && sv.run.rounds[6].r === 'f' && sv.result.points === before, 'Server: beendet, Runde 7 falsch, eingetragen');
    ok(/Place \d+ of 2/.test(T), 'Platz von 2 Teilnehmern: ' + (T.match(/Points · [^\n]*/) || [''])[0]);
    ok(await H.page.locator('.ewmlist li.me').count() === 1 && /@Anna_W/.test(T), 'eigene Zeile hervorgehoben');
    await H.page.evaluate(() => { navigator.canShare = () => false; }); const dl2 = H.page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await tap(H, '#ewmshare'); await dl2;
    ok(/I scored [\d,]+ points in the EW Marathon \(Week \d+\)/.test(await H.page.evaluate(() => EWMSHARE.txt)), 'Teilen: englischer Text ' + await H.page.evaluate(() => EWMSHARE.txt));
    await H.page.evaluate(() => { ewmOff(); marathon(); }); await H.page.waitForSelector('.ewmfin'); ok(await H.page.locator('#ewmgo').count() === 0, 'Konto: kein zweiter Versuch');
    // Hauptmenü nach dem Ende ohne Dialog
    await tap(H, '#menu'); ok(await H.page.locator('.ewmdlg').count() === 0 && await H.page.locator('#ewmh').count() === 0, 'nach dem Ende: Hauptmenü ohne Dialog');

    // ======== 3) Wochenwechsel: neue Woche, Archiv, Abzeichen
    console.log('· Wochenwechsel');
    const nw = await D.rpc('service', 'marathon_shift', { p_days: 7 });
    await H.page.evaluate(() => marathon()); await H.page.waitForSelector('#ewmgo', { timeout: 8000 });
    ok((await H.page.evaluate(() => EWM.s.week)) === nw && nw !== WK, 'neue Woche ' + nw);
    await tap(H, '#ewmar'); await H.page.waitForSelector('.ewmwk', { timeout: 8000 });
    T = await txt(H); ok(/Archive/.test(T) && /Week \d+/.test(T) && /2 participants/.test(T), 'Archiv mit vergangener Woche');
    await tap(H, '.ewmwk'); await H.page.waitForSelector('.ewmlist'); ok(await H.page.locator('.ewmlist li').count() === 2, 'Rangliste der vergangenen Woche');
    await H.page.evaluate(() => { ewmOff(); community(); }); await H.page.waitForFunction(() => !!localStorage.getItem('waveChecker.commMe'), null, { timeout: 8000 }).catch(() => {});
    await H.page.evaluate(() => home()); await tap(H, '#rkb'); await H.page.waitForSelector('.ewmbadge', { timeout: 8000 }).catch(() => {});
    T = await H.page.evaluate(() => document.body.innerText);
    ok(await H.page.locator('.ewmbadge').count() >= 1 && /EW Marathon|EW-Marathon/.test(T), 'Abzeichen im Rang-Blatt');
    await D.rpc('service', 'marathon_shift', { p_days: 0 });
    await H.ctx.close();

    // ======== 4) die übrigen Kombinationen: Handy Deutsch, PC Englisch (Kachel, Start, Bereit-Seite, erste Runde, Dialog)
    for (const [opt, who, lang] of [[HANDY, 'Handy DE', 'de'], [PC, 'PC EN', 'en']]) {
      console.log('· ' + who);
      const X = await mk(opt, who, lang); await X.page.waitForSelector('.ewmtile');
      const tl = await X.page.locator('.ewmtile').innerText();
      ok(lang === 'de' ? /EW-MARATHON · KW \d+/i.test(tl) && /endet/.test(tl) : /EW MARATHON · WEEK \d+/i.test(tl) && /ends/.test(tl), who + ': Kachel ' + tl.replace(/\n/g, ' | '));
      await tap(X, '.ewmtile'); await X.page.waitForSelector('#ewmgo');
      T = await txt(X); ok(lang === 'de' ? /Marathon starten/.test(T) : /Start marathon/.test(T) && !/Marathon starten|Diese Woche/i.test(T), who + ': Startseite in der Sprache');
      ok(await X.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), who + ': kein waagerechtes Scrollen');
      await tap(X, '#ewmgo'); await ready(X, 0); await X.page.waitForSelector('[data-z]');
      ok(await X.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), who + ': Runde ohne waagerechtes Scrollen');
      await tap(X, '#menu'); T = await X.page.locator('.ewmdlg').innerText();
      ok(lang === 'de' ? /Marathon wirklich beenden\?/.test(T) && /Weiterspielen/.test(T) && /Beenden/.test(T) : /Really end the marathon\?/.test(T) && /Keep playing/.test(T), who + ': Dialog in der Sprache');
      await tap(X, '#ewmstay'); await X.ctx.close();
    }
  } catch (e) { bad++; console.log('  ABBRUCH: ' + (e.stack || e));
    if (LASTD) try { console.log('  Seite: ' + (await LASTD.page.evaluate(() => document.querySelector('main').innerText)).slice(0, 1500)); console.log('  Stand: ' + JSON.stringify(await LASTD.page.evaluate(() => EWM.s && EWM.s.run && { st: EWM.s.run.state, stage: EWM.s.run.stage, rounds: EWM.s.run.rounds, err: String(EWM.err), last: EWM.last, sr: typeof FFS!=='undefined'&&FFS&&FFS.id, btn: [...document.querySelectorAll('#ffy')].map(b=>b.disabled+':'+!!b.onclick) }))); } catch (_) {} }
  ok(!errs.length, 'Konsolen-Fehler: ' + errs.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})();
