// Test „Fortschritt im Konto“ (03.12.2026, Lenny): zwei Geräte (Handy mit Touch, PC mit Maus) und ein Konto, Supabase-Attrappe (PGlite).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/fortschritt.js   (npm i playwright @electric-sql/pglite)
// Geprüft: Handy (Level 20) meldet sich an → Stand im Konto, kein Hinweis; PC mit eigenem Gast-Fortschritt (Level 54, andere Ränge) meldet
// sich über das Anmelde-Blatt an (echte Tipps) → zusammengeführt (pro Wert der höhere Stand, jeder Modus-Rang einzeln, Serie die höhere),
// Hinweis „Dein Fortschritt wurde zusammengeführt.“ genau einmal; Handy lädt neu → Level 54 im Rang-Symbol; gleichzeitiges Spielen auf beiden
// Geräten verliert nichts; Serie darf enden; Tagesaufgabe und Rangaufstiege; Gäste und Abgemeldete senden nichts; Tutorial sendet nichts;
// „Fortschritt zurücksetzen“ setzt auch das Konto zurück; Datenschutzerklärung nennt die Speicherung im Konto.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8824;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, PC = { viewport: { width: 1366, height: 800 } };
const today = new Date().toISOString().slice(0, 10);

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map();
  const dev = async (opt, init) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), log = [], errs = [], toasts = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    await attach(page, D, IMG, log);
    await page.exposeFunction('__toast', t => toasts.push(t));
    await page.addInitScript(init => { if (!sessionStorage.getItem('fs')) { sessionStorage.setItem('fs', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1');
        Object.entries(init).forEach(([k, v]) => localStorage.setItem('waveChecker.' + k, JSON.stringify(v))); }
      sessionStorage.setItem('waveChecker.intro', '1');
      addEventListener('DOMContentLoaded', () => { const o = window.toast; window.toast = h => { window.__toast(String(h)); return o(h); }; }); }, init);
    const touch = !!opt.hasTouch, tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); const b = await l.boundingBox();
      if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(250); };
    return { ctx, page, log, errs, toasts, tap, pg: () => log.filter(x => x.n === 'progress_save') }; };
  // Abgleich ist gebündelt (1,5 s); danach warten, bis keine Anfrage mehr läuft (07.12.2026: feste 2,2 s reichten nicht immer, der Test schlug etwa jedes zweite Mal fehl)
  const settle = async p => { await p.waitForTimeout(1700); await p.waitForFunction(() => !FSB, null, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(150); };
  const srv = async id => ((await D.db.query('select data from public.progress where user_id = $1', [id])).rows[0] || {}).data;
  const lvTxt = p => p.locator('#rkb #lv').textContent().then(t => +t); // Zahl im Rang-Symbol (ohne das Abzeichen daneben)
  try {
    // ---- Handy: Level 20, Rang „Chart durchzählen“ Silber, Tagesaufgabe von gestern, meldet sich an
    const A = await dev(HANDY, { progress: { pts: 950, streak: 3 }, ranks: { mr: { count: 2 }, mo: { count: { solved: 31, noTip: 5 } }, rank: { Impuls: 2 } }, daily: { last: '2026-12-02', streak: 4, day: { date: '2026-12-02', done: true, solved: true } } });
    await A.page.goto('http://localhost:' + PORT + '/'); await A.page.waitForSelector('#rkb');
    ok(A.pg().length === 0, 'Gast sendet Fortschritt');
    const anna = await A.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await A.page.evaluate(() => community()); await A.page.waitForSelector('.cmw'); await settle(A.page);
    let s = await srv(anna);
    ok(s && s.progress.pts === 950 && s.ranks.mr.count === 2, 'Handy-Stand nicht im Konto: ' + JSON.stringify(s && s.progress));
    ok(!A.toasts.some(t => /zusammengeführt/.test(t)), 'Hinweis ohne Zusammenführen');
    // ---- PC: Gast mit Level 54, Rang „Fehler finden“ Gold, meldet sich mit echten Tipps über das Anmelde-Blatt an (Link aus der E-Mail = __login)
    const B = await dev(PC, { progress: { pts: 2650, streak: 1 }, ranks: { mr: { find: 3 }, mo: { find: { solved: 70, noTip: 12 } }, rank: { Impuls: 1, Zigzag: 3 } }, rankNew: { l: [{ c: 'mo:find', f: 2, t: 3 }], pop: 0 }, quiz: { cats: { Impuls: { answered: 9, correct: 7, last: [1, 1, 0] } }, rep: { q1: 2 } } });
    await B.page.goto('http://localhost:' + PORT + '/?community=1'); await B.page.waitForSelector('.cmw');
    await B.page.evaluate(() => cmGo('login')); await B.page.waitForSelector('#cmmail'); await B.tap('#cmmail'); await B.page.fill('#cmmail', 'anna@x.de'); await B.tap('#cmmailgo'); await B.page.waitForTimeout(300);
    ok(B.pg().length === 0, 'Gast sendet vor der Anmeldung');
    await B.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await B.page.evaluate(() => cmLoadMe()); await settle(B.page);
    s = await srv(anna); const b = await B.page.evaluate(() => ({ pts: st.pts, streak: st.streak, r: rLoad(), q: qLoad(), lv: lvNow() }));
    ok(s.progress.pts === 2650 && b.pts === 2650 && b.lv === 54, 'Punkte: der höhere Stand ' + JSON.stringify([s.progress, b.pts]));
    ok(b.streak === 3 && s.progress.streak === 3, 'Serie: die höhere ' + b.streak);
    ok(b.r.mr.count === 2 && b.r.mr.find === 3 && b.r.rank.Impuls === 2 && b.r.rank.Zigzag === 3 && b.r.mo.count.solved === 31 && b.r.mo.find.solved === 70, 'Ränge je Modus einzeln: ' + JSON.stringify(b.r));
    ok(b.q.rep && b.q.rep.q1 === 2 && !(s.quiz && s.quiz.rep), 'Quiz: Wiederholungen bleiben im Browser');
    ok(B.toasts.filter(t => /Dein Fortschritt wurde zusammengeführt\./.test(t)).length === 1, 'Hinweis „zusammengeführt“ fehlt bzw. doppelt: ' + JSON.stringify(B.toasts));
    ok(/^\s*Lv\s*54/.test(await B.page.locator('#rkb .rklv, #rkb').first().textContent()) || await lvTxt(B.page) === 54, 'PC: Rang-Symbol zeigt nicht Level 54');
    // ---- Handy lädt neu → Level 54
    await A.page.reload(); await A.page.waitForSelector('#rkb'); await settle(A.page);
    ok(await lvTxt(A.page) === 54 && await A.page.evaluate(() => rLoad().mr.find === 3 && rnCount() === 1), 'Handy nach Neuladen nicht Level 54: ' + await lvTxt(A.page));
    // Rangaufstieg auf dem Handy angesehen → kommt nach Neustart auf keinem Gerät wieder (07.12.2026; vorher brachte der Abgleich die alte Liste zurück)
    await A.page.evaluate(() => ranksOpen()); await A.page.waitForSelector('#rku'); await settle(A.page);
    s = await srv(anna); ok(s.rankNew && s.rankNew.s && s.rankNew.s['mo:find'] === 3, 'gesehen nicht im Konto: ' + JSON.stringify(s.rankNew));
    for (const P of [A.page, B.page]) { await P.reload(); await P.waitForSelector('#rkb'); await settle(P); }
    ok(await A.page.evaluate(() => rnCount()) === 0 && await B.page.evaluate(() => rnCount()) === 0, 'Rangaufstieg nach dem Ansehen wieder da (Handy ' + await A.page.evaluate(() => rnCount()) + ', PC ' + await B.page.evaluate(() => rnCount()) + ')');
    await B.page.evaluate(() => { st.pts += 0; stats(); rnPush('Impuls', 2, 3); }); await settle(B.page); await A.page.reload(); await A.page.waitForSelector('#rkb'); await settle(A.page);
    ok(await A.page.evaluate(() => rnCount() === 1 && rnList()[0].c === 'Impuls'), 'neuer Aufstieg vom PC kommt nicht aufs Handy');
    await A.page.evaluate(() => ranksOpen()); await settle(A.page); await B.page.reload(); await B.page.waitForSelector('#rkb'); await settle(B.page);
    ok(await B.page.evaluate(() => rnCount()) === 0, 'auf dem Handy angesehen, am PC noch neu');
    ok(!A.toasts.some(t => /zusammengeführt/.test(t)), 'Handy: Hinweis beim normalen Laden');
    // ---- gleichzeitig spielen: beide Geräte bekommen Punkte, nichts geht verloren
    await A.page.evaluate(() => { st.pts += 50; stats(); }); await B.page.evaluate(() => { st.pts += 10; stats(); }); await settle(A.page); await settle(B.page);
    s = await srv(anna); ok(s.progress.pts === 2700, 'gleichzeitig: Punkte ' + s.progress.pts);
    // Beide haben gleichzeitig gespeichert: kam der PC zuerst an, kennt er die 2700 erst beim nächsten Abgleich (07.12.2026: der Test hing von der Reihenfolge ab)
    await B.page.evaluate(() => fsRun('pull')); await settle(B.page);
    await B.page.evaluate(() => { st.pts += 5; stats(); }); await settle(B.page);
    ok((await srv(anna)).progress.pts === 2705 && await B.page.evaluate(() => st.pts) === 2705, 'PC übernimmt den höheren Stand nicht'); await settle(A.page); await A.page.evaluate(() => { st.pts += 0; stats(); }); await settle(A.page);
    // Serie endet auf dem Handy (falsche Antwort) → im Konto 0, Punkte bleiben
    await A.page.evaluate(() => { st.streak = 0; stats(); }); await settle(A.page);
    s = await srv(anna); ok(s.progress.streak === 0 && s.progress.pts === 2705, 'Serie darf enden: ' + JSON.stringify(s.progress));
    // Tagesaufgabe heute auf dem PC gelöst → Handy übernimmt den neueren Tag
    await B.page.evaluate(t => dSave({ last: t, streak: 5, day: { date: t, done: true, solved: true, tries: 0 } }), today); await settle(B.page);
    await A.page.reload(); await A.page.waitForSelector('#rkb'); await settle(A.page);
    ok(await A.page.evaluate(t => { const d = dLoad(); return d.last === t && d.day.date === t && d.streak === 5; }, today), 'Tagesaufgabe nicht übernommen');
    // Tutorial: nichts senden
    const n0 = A.pg().length; await A.page.evaluate(() => { TUT = { fake: 1 }; st.pts += 999; saveProgress(); }); await settle(A.page);
    ok(A.pg().length === n0, 'Tutorial sendet Fortschritt'); await A.page.evaluate(() => { TUT = null; st.pts -= 999; });
    // Abmelden: danach nichts mehr senden, Stand bleibt im Browser
    await B.page.evaluate(() => cmLogout()); await B.page.waitForTimeout(300); const n1 = B.pg().length;
    await B.page.evaluate(() => { st.pts += 100; stats(); }); await settle(B.page);
    ok(B.pg().length === n1 && (await srv(anna)).progress.pts === 2705, 'abgemeldet wird weiter gesendet');
    // Fortschritt zurücksetzen (Handy)
    await A.page.evaluate(() => resetDo()); await settle(A.page);
    s = await srv(anna); ok(s.progress.pts === 0 && s.progress.streak === 0, 'Zurücksetzen nicht im Konto: ' + JSON.stringify(s.progress));
    // Datenschutzerklärung
    await A.page.evaluate(() => recht('datenschutz')); const ds = await A.page.locator('.recht').textContent();
    ok(/Bist du mit einem Konto angemeldet, wird dein Lernfortschritt[^.]*in deinem Konto gespeichert/.test(ds), 'Datenschutz: Speicherung im Konto fehlt');
    ok(!A.errs.length && !B.errs.length, 'Fehler in der Konsole: ' + A.errs.concat(B.errs).join(' | '));
    await A.ctx.close(); await B.ctx.close();
  } catch (e) { fail('Abbruch: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
