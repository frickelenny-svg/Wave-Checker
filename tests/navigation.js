// Test neue Startseite und Navigation (30.11.2026, Lenny): Handy (Tab-Leiste, Touch), iPad (Inseln, Touch), PC (Inseln, Maus).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/navigation.js
// Prüft: Startseite (Handy: Begrüßung, Tagesaufgabe, „Eigenen Chart prüfen“, „Neu in der Community“; PC/iPad: vier Inseln, Fußbereich),
// Tab-Leiste (vier Reiter ≥ 44 px, aktiver Reiter, roter Punkt bei neuen Beiträgen, weg nach dem Besuch), Community-Vorschau ohne Verbindung
// ausgeblendet, Spielmodi-Ordner mit echtem Tipp (sechs Kacheln, Rang je Modus, jeder Modus erreichbar, „← Start“), Tab-Leiste in allen
// Spielrunden ausgeblendet, Lernbereich mit Reitern Regelwerk/Quiz, Rang-Symbol (Farbe, „Lv“, Rangname nur im aria-label) und Rang-Blatt (Werte, Ränge je Modus,
// „Alle Ränge ansehen“, Schließen an derselben Stelle), Aufstiegs-Abzeichen am Rang-Symbol, kein Layout-Springen, Direkt-Adressen, keine Konsolenfehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8819, BASE = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ['PC', { viewport: { width: 1366, height: 860 } }]];
const SB = /^https:\/\/yepybpgsnlxfeaqidkqj\.supabase\.co\/rest\/v1\/rpc\/(channel_list|post_list|channel_unread|channel_seen_set)$/; // seit 04.12.2026 auch Ungelesen je Chat
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now();
  for (const [name, opt] of DEV) {
    console.log(name); const touch = !!opt.hasTouch, phone = name === 'Handy';
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    let nPosts = 3, sbDown = false;
    await ctx.route(SB, r => { if (sbDown) return r.abort(); const fn = r.request().url().split('/').pop();
      if (fn === 'channel_unread') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ u: nPosts > 1 ? { 'all-crypto': nPosts - 1 } : {}, seen: {}, init: '2026-11-30T09:00:00Z' }) });
      if (fn === 'channel_seen_set') return r.fulfill({ status: 200, contentType: 'application/json', body: '"2026-11-30T11:00:00Z"' });
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fn === 'channel_list' ? [{ id: 'all-crypto', section: 'all', label: 'Crypto', min_rank: 0, n: nPosts, last: '2026-11-30T10:00:00Z' }, { id: 'gold-aktien', section: 'gold', label: 'Aktien', min_rank: 3, n: 0, last: null }]
        : [{ id: 7, author: 'WaveHunter', rank: 3, author_anon: false, title: 'Welle 4 schon fertig?', channel: 'all-crypto', created_at: '2026-11-30T10:00:00Z', comments: 0, kind: 'text', body: 'x' }]) }); });
    await ctx.addInitScript(() => { if (sessionStorage.getItem('nav0')) return; sessionStorage.setItem('nav0', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 2540, streak: 3 })); localStorage.setItem('waveChecker.commSeen', JSON.stringify({ n: { 'all-crypto': 1 } })); localStorage.setItem('waveChecker.pgTools', '1'); });
    page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    const tap = async sel => { const l = typeof sel === 'string' ? page.locator(sel).first() : sel; await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); await page.waitForTimeout(220); };
    const tabsOn = () => page.evaluate(() => { const t = document.querySelector('#tabs'); return !!t && !t.hidden && getComputedStyle(t).display !== 'none'; });
    const active = () => page.evaluate(() => (document.querySelector('#tabs [aria-current="page"]') || {}).dataset?.tab || null);
    await page.goto(BASE + '/'); await page.waitForTimeout(800);

    // 1) Startseite
    if (phone) {
      ok(await page.locator('.hstart h1').textContent() === 'Hallo! Was steht heute an?', 'Begrüßung fehlt');
      ok(await page.locator('.hstart .dmini').isVisible() && await page.locator('.hstart .ownc').isVisible(), 'Tagesaufgabe oder „Eigenen Chart prüfen“ fehlt');
      ok(await page.locator('#cmz').isVisible() && /Welle 4 schon fertig\?/.test(await page.locator('#cmz').textContent()), 'Neu in der Community fehlt');
      ok(await tabsOn(), 'Tab-Leiste fehlt'); ok(await active() === 'start', 'Reiter Start nicht aktiv');
      const tb = await page.evaluate(() => [...document.querySelectorAll('#tabs button')].map(b => [b.textContent, b.getBoundingClientRect().height, b.getBoundingClientRect().width]));
      ok(tb.map(x => x[0]).join(',') === 'Start,Lernen,Spielmodi,Community' && tb.every(x => x[1] >= 44 && x[2] >= 44), 'Reiter: ' + JSON.stringify(tb));
      ok(await page.locator('#tabs .tdot').isVisible(), 'roter Punkt bei neuen Beiträgen fehlt');
      // Fußbereich über der Tab-Leiste erreichbar
      await page.evaluate(() => scrollTo(0, 1e5)); await page.waitForTimeout(150);
      const fr = await page.evaluate(() => { const f = document.querySelector('.sfuss').getBoundingClientRect(), t = document.querySelector('#tabs').getBoundingClientRect(); return [f.bottom, t.top]; });
      ok(fr[0] <= fr[1], 'Fußbereich liegt unter der Tab-Leiste ' + fr);
      await page.evaluate(() => scrollTo(0, 0));
    } else {
      for (const g of ['learn', 'modes', 'own', 'community']) ok(await page.locator('.home [data-g="' + g + '"]').isVisible(), 'Insel ' + g + ' fehlt');
      ok(!(await tabsOn()), 'Tab-Leiste am ' + name + ' sichtbar');
      ok(/Welle 4 schon fertig\?/.test(await page.locator('.icm .cmpv').textContent()) && (await page.locator('.icm .cmnb').textContent()) === '2 neu', 'Community-Insel: Vorschau oder „2 neu“ fehlt');
      ok((await page.locator('.ismo .tags span').count()) === 6, 'Spielmodi-Insel ohne 6 Etiketten');
      ok(await page.locator('.home .iown').evaluate(e => getComputedStyle(e).backgroundColor) === 'rgb(11, 27, 58)', 'Eigenen Chart prüfen nicht dunkel');
    }
    ok((await page.locator('.sfuss a').allTextContents()).join(',') === 'Impressum,Datenschutz,Feedback', 'Fußbereich Start');
    ok(!(await page.locator('.wph, .stn, #wp').count()), 'alter Wellen-Pfad noch da');
    ok(!(await page.locator('#view .isl b').allTextContents()).some(t => /^(Quiz|Meine Ränge|Chart durchzählen|Blitz-Erkennen)$/.test(t)), 'alte Modus-Inseln noch da');

    // 2) Rang-Symbol und Rang-Blatt
    const rb = await page.evaluate(() => { const b = document.querySelector('#rkb'); return { t: b.textContent, c: b.className, l: b.getAttribute('aria-label'), h: b.getBoundingClientRect().height }; });
    ok(/Lv 51/.test(rb.t) && /\br3\b/.test(rb.c) && rb.h >= 40 && /Rang Gold, Level 51/.test(rb.l), 'Rang-Symbol: ' + JSON.stringify(rb));
    ok(!/Gold/.test(await page.locator('#rkb').innerText()) && /Gold/.test(await page.locator('#rkb').getAttribute('aria-label')), 'Rangname nur im aria-label (seit 02.12.2026) am ' + name);
    ok(!(await page.locator('#pt:visible, #sr:visible').count()), 'Pillen Punkte/Serie noch in der Kopfzeile');
    await page.evaluate(() => scrollTo(0, 30)); await page.locator('#rkb').scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY); // das Rang-Symbol steht oben
    await tap('#rkb'); await page.locator('.rks').waitFor();
    const sh = await page.evaluate(() => { const s = document.querySelector('.rks'); return { h: s.querySelector('h2').textContent, st: [...s.querySelectorAll('.rkst b')].map(b => b.textContent), mo: [...s.querySelectorAll('.rkml>span')].map(r => r.textContent), pr: s.querySelector('.rkpr').textContent }; });
    ok(sh.h === 'Gold' && sh.st.join(',') === '51,2540,3' && sh.mo.length === 6 && /Platin ab Level 55/.test(sh.pr), 'Rang-Blatt: ' + JSON.stringify(sh));
    await tap('.rks .rkx'); ok(!(await page.locator('.rks').count()) && Math.abs(await page.evaluate(() => scrollY) - y0) < 2, 'Schließen nicht an derselben Stelle');
    await tap('#rkb'); await tap('.rks .rkall');
    ok(await page.evaluate(() => /Meine Ränge/.test(document.querySelector('#view h1').textContent) && document.querySelectorAll('#view .mrn.r[data-mn^="mo:"]').length === 6), '„Meine Ränge“ ohne Modus-Ränge'); // seit 07.12.2026 Baum: rechter Ast = Spielmodi

    // 3) Spielmodi-Ordner mit echtem Tipp, Rang je Modus
    await page.evaluate(() => { const o = rLoad(); o.mo = { count: { solved: 30, noTip: 0 } }; localStorage.setItem('waveChecker.ranks', JSON.stringify(o)); rankCheck(true); home(); }); await page.waitForTimeout(300);
    if (phone) await tap('#tabs [data-tab="modes"]'); else await tap('.home .ismo');
    ok((await page.locator('.smo .mot').count()) === 6, 'nicht sechs Kacheln'); if (phone) ok(await active() === 'modes', 'Reiter Spielmodi nicht aktiv');
    ok(/Silber/.test(await page.locator('.mot[data-mo="count"] .morank').textContent()) && /\br2\b/.test(await page.locator('.mot[data-mo="count"] .morank').getAttribute('class')), 'Rang je Modus fehlt auf der Kachel');
    const WANT = { count: 'Chart durchzählen', find: 'Fehler finden', recog: 'Muster erkennen', sub: 'Subwellen zählen', progn: 'Wie geht es weiter?', blitz: 'Blitz-Erkennen' };
    for (const [id, t] of Object.entries(WANT)) {
      await page.evaluate(() => modes()); await page.waitForTimeout(150); await tap('.mot[data-mo="' + id + '"]');
      ok(await page.evaluate(t => (document.querySelector('#view h2,#view .kick') || {}).textContent.includes(t) || document.querySelector('#view').textContent.includes(t), t), 'Kachel ' + id + ' öffnet nicht „' + t + '“');
      // seit 05.12.2026 (Lenny): „← Spielmodi“ oben in der Kopfzeile (#back), nicht mehr unten in der Karte; „So geht's“ oben rechts in der Karte
      const st = await page.evaluate(() => ({ top: !document.querySelector('#back').hidden && document.querySelector('#back').textContent, card: [...document.querySelectorAll('#view button')].filter(b => b.textContent.includes('← Spielmodi')).length, tut: !!document.querySelector('#view .tutpre .tutbtn.tpre') }));
      ok(st.top === '← Spielmodi' && st.card === 0, id + ': „← Spielmodi“ nicht oben bzw. noch in der Karte ' + JSON.stringify(st));
      ok(st.tut, id + ': „So geht\'s“ fehlt in der Vorstufe');
    }
    await page.evaluate(() => modes()); await tap('.smback'); ok(await page.evaluate(() => !!document.querySelector('.hstart,.home')), '„← Start“ führt nicht zur Startseite');

    // 4) Tab-Leiste in Spielrunden ausgeblendet (Handy), in Übersichten sichtbar
    if (phone) {
      const ROUNDS = ['count(PAT.imp)', "findSub('imp','leicht')", 'recogNormal()', 'recogHard()', 'daily()', "sub('imp')", "blitz({id:'easy',name:'Einsteiger',keys:['imp','zig']},'leicht')", "progn(null,'leicht')", "progn(null,'schwer')", "quizStart('Impuls',true)"];
      for (const c of ROUNDS) { await page.evaluate(c => eval(c), c); await page.waitForTimeout(c.startsWith('quiz') ? 900 : 350); ok(!(await tabsOn()), 'Tab-Leiste in Spielrunde sichtbar: ' + c);
        const dock = await page.evaluate(() => { const d = document.querySelector('.dock'); return d ? d.getBoundingClientRect().bottom <= innerHeight + 1 : true; }); ok(dock, 'untere Leiste verdeckt: ' + c); }
      await page.evaluate(() => home()); await page.waitForTimeout(200); ok(await tabsOn(), 'Tab-Leiste nach der Runde nicht zurück');
      // Lernen mit Reitern
      await tap('#tabs [data-tab="learn"]'); await page.locator('.learn .ltabs').waitFor(); ok(await active() === 'learn' && await tabsOn(), 'Lernen: Reiter');
      await tap('.ltabs button:has-text("Quiz")'); await page.locator('.qmenu').waitFor(); ok(await active() === 'learn' && await tabsOn(), 'Quiz: Reiter Lernen nicht aktiv');
      // Community: Punkt bleibt beim Besuch der Chat-Liste (seit 04.12.2026 setzt erst das Öffnen eines Chats die Zahl auf 0, siehe tests/ungelesen.js)
      await tap('#tabs [data-tab="community"]'); await page.waitForTimeout(600); ok(await active() === 'community', 'Reiter Community nicht aktiv');
      ok(await page.locator('#tabs .tdot').isVisible(), 'roter Punkt verschwindet schon beim Öffnen der Chat-Liste');
      // kein Layout-Springen: Inhalt über der Vorschau bleibt stehen, wenn sie nachlädt; Kopfzeile/Tab-Leiste gleich in allen Reitern
      nPosts = 3; await page.evaluate(() => { CMTZ = null; }); await page.evaluate(() => home());
      const a = await page.evaluate(() => [...document.querySelectorAll('.hstart h1,.hstart .dmini,.hstart .ownc')].map(e => Math.round(e.getBoundingClientRect().top)));
      await page.waitForTimeout(500); const b = await page.evaluate(() => [...document.querySelectorAll('.hstart h1,.hstart .dmini,.hstart .ownc')].map(e => Math.round(e.getBoundingClientRect().top)));
      ok(a.join() === b.join(), 'Start springt beim Nachladen ' + a + ' / ' + b);
      const pos = []; for (const t of ['start', 'learn', 'modes', 'community', 'start']) { await tap('#tabs [data-tab="' + t + '"]'); await page.waitForTimeout(300);
        pos.push(await page.evaluate(() => [Math.round(document.querySelector('header').getBoundingClientRect().top), Math.round(document.querySelector('#tabs').getBoundingClientRect().top), Math.round(document.querySelector('#rkb').getBoundingClientRect().top)].join('/'))); }
      ok(new Set(pos).size === 1, 'Kopfzeile oder Tab-Leiste springen: ' + pos.join(' | '));
      // Vorschau ohne Verbindung: ausgeblendet, kein Fehler
      sbDown = true; await page.evaluate(() => { CMTZ = null; home(); }); await page.waitForTimeout(500); ok(!(await page.locator('#cmz').isVisible()), 'Vorschau ohne Verbindung sichtbar');
      sbDown = false;
    }
    // 5) Aufstiegs-Abzeichen am Rang-Symbol, Antippen zeigt die Aufstiegs-Ansicht
    await page.evaluate(() => { rnPush('mo:count', 2, 3); home(); }); await page.waitForTimeout(300);
    ok((await page.locator('#rkb .nbdg').textContent()) === '1' && /1 neuer Rangaufstieg/.test(await page.locator('#rkb').getAttribute('aria-label')), 'Abzeichen am Rang-Symbol fehlt');
    await tap('#rkb'); ok(await page.evaluate(() => /Gold in „Chart durchzählen“/.test((document.querySelector('.rks .rknewh') || {}).textContent || '')), 'Hinweis im Rang-Blatt fehlt'); await tap('#rkup'); // seit 07.12.2026: erst das Rang-Blatt
    ok(await page.evaluate(() => { const k = document.querySelector('#rku'); return !!k && k.querySelector('h2').textContent === 'Chart durchzählen' && /Gold in „Chart durchzählen“/.test(k.querySelector('.rkt').textContent); }), 'Aufstiegs-Ansicht für Modus-Rang fehlt');
    await tap('#rkall'); await page.evaluate(() => home()); await page.waitForTimeout(200); ok(!(await page.locator('#rkb .nbdg').count()), 'Abzeichen nach dem Ansehen noch da');
    // 6) Modus-Rang zählt echte Runden: gelöste Runde in „Chart durchzählen“ landet in rLoad().mo.count
    const before = await page.evaluate(() => ((rLoad().mo || {}).count || {}).solved || 0);
    await page.evaluate(() => { count(PAT.imp); exSolved('imp', 0); }); ok(await page.evaluate(() => rLoad().mo.count.solved) === before + 1, 'gelöste Runde zählt nicht für den Modus');
    // 7) Direkt-Adressen
    for (const [u, sel] of [['/?community=1', '.cmw'], ['/?x=1#impressum', '.recht'], ['/?x=2#datenschutz', '.recht']]) { await page.goto(BASE + u); await page.waitForTimeout(600); ok(!!(await page.locator(sel).count()), 'Direkt-Adresse ' + u); }
    ok(!errs.length, 'Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
