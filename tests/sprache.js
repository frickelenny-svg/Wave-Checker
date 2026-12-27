// Test „Englische Version“ (08.12.2026, Lenny): Handy 390 px, iPad (Touch), PC (Maus), Supabase-Attrappe (PGlite) für Community und Konto.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/sprache.js   (npm i playwright @electric-sql/pglite; rund 2–3 min)
// Geprüft:
//  1. Jeder Bereich auf Englisch (Startseite, Spielmodi, alle Spielbildschirme mit ein paar zufälligen Tipps und Knöpfen, Lernen, Quiz, Ränge,
//     Rang-Blatt, Lernstand, Rechtliches, Community, Freunde, Meine Charts, Prognosen): kein sichtbarer deutscher Text (Umlaute und typische
//     deutsche Wörter, auch in title/aria-label/placeholder) außerhalb der bewusst deutschen Inhalte (translate="no"), keine fehlenden Übersetzungen (SPR_MISS).
//  2. Handy 390 px: nichts ragt seitlich hinaus (lange englische Texte).
//  3. Lerninhalte (Lernversion, Quiz) seit Etappe 2 (08.12.2026) englisch, ohne Hinweis; Rechtliches bleibt Deutsch mit Hinweis davor;
//     Community-Regeln übersetzt. Englische Lerninhalte (translate="no" lang="en") werden ebenfalls auf deutsche Reste geprüft.
//  4. Umschalter im Rang-Blatt mit echtem Tipp: Wahl bleibt nach Neuladen, landet im Konto und erscheint auf einem zweiten Gerät; zurück auf Deutsch ebenso.
//  5. „Fehler finden“ Schwer mit englischen Antworten (Überlappung, gemeldeter Fall „no new low“ im Regular Flat, Alternation).
//  6. Ohne Wahl: Deutsch (Browser-Sprache der Tests), ?lang=en wählt Englisch.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8846;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const PC = { viewport: { width: 1366, height: 800 } }, HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  IPAD = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true };
const DEV = (process.env.NUR ? [['Handy', HANDY], ['iPad', IPAD], ['PC', PC]].filter(d => d[0] === process.env.NUR) : [['Handy', HANDY], ['iPad', IPAD], ['PC', PC]]);
// Bildschirme (Aufruf im Browser); g = Spielbildschirm, dort ein paar zufällige Tipps und Knöpfe
const SCR = [['Startseite', 'home()'], ['Spielmodi', 'modes()'], ['Auswahl Durchzählen', "pick('count')"], ['Auswahl Fehler finden', "pick('find')"], ['Muster erkennen', 'recognize()'],
  ['Blitz-Auswahl', 'pathBlitz()'], ['Chart durchzählen', 'count(PAT.imp)', 1], ['Fehler finden Leicht', "findSub('zig','leicht')", 1], ['Fehler finden Schwer', "findSub('imp','schwer')", 1],
  ['Muster erkennen Leicht', 'recogNormal()', 1], ['Muster erkennen Schwer', 'recogHard()', 1], ['Tagesaufgabe', 'daily()', 1], ['Kalender', 'dailyCal()'], ['Subwellen', "sub('zig')", 1],
  ['Blitz', "blitz('easy','leicht')", 1], ['Wie geht es weiter? Leicht', "progn(undefined,'leicht')", 1], ['Wie geht es weiter? Schwer', "progn(undefined,'schwer')", 1],
  ['Quiz-Menü', 'quizMenu()'], ['Quiz', 'quizStart(null)', 1], ['Eigenen Chart prüfen', 'ownChart()'], ['Lernen', 'learn()'], ['Meine Ränge', 'ranks()'], ['Rang-Blatt', 'home();rkOpen()'],
  ['Lernstand', 'lernstand()'], ['Impressum', "recht('impressum')"], ['Datenschutz', "recht('datenschutz')"], ['Community-Regeln', "recht('community-regeln')"],
  ['Community', 'community()'], ['Freunde', 'community();setTimeout(()=>dmFriends(),400)'], ['Meine Charts', 'charts()'], ['Prognosen', 'prognosen()'], ['Neue Prognose', 'fpNew()']];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map();
  const dev = async (opt, url) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    page.on('dialog', d => d.accept()); await ctx.route(/tally\.so/, r => r.abort());
    await attach(page, D, IMG, []);
    await page.addInitScript(() => { if (!sessionStorage.getItem('sp')) { sessionStorage.setItem('sp', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); }
      sessionStorage.setItem('waveChecker.intro', '1'); });
    const touch = !!opt.hasTouch, tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' }));
      const b = await l.boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(250); };
    if (url) { await page.goto('http://localhost:' + PORT + url); await page.waitForSelector('#rkb'); }
    return { ctx, page, errs, tap, touch }; };
  // sichtbarer deutscher Text außerhalb von translate="no"
  const german = p => p.evaluate(() => { const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while (n = w.nextNode()) { const t = n.data.replace(/\s+/g, ' ').trim(); if (!t) continue; let e = n.parentElement, skip = false;
      for (; e; e = e.parentElement) if (e.getAttribute('translate') === 'no' && e.getAttribute('lang') !== 'en' || e.hidden || /^(SCRIPT|STYLE)$/.test(e.tagName) || e.matches(SPR_USER)) { skip = true; break; }
      if (skip || !n.parentElement.getClientRects().length) continue; const cs = getComputedStyle(n.parentElement); if (cs.visibility === 'hidden') continue;
      if (SPR_DE.test(t)) out.push(t.slice(0, 140)); }
    document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e => { if (e.closest('[translate=no]:not([lang=en])')) return;
      ['title', 'aria-label', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v && SPR_DE.test(v)) out.push('@' + a + ': ' + v.slice(0, 120)); }); });
    return out; });
  const wide = p => p.evaluate(() => { const W = innerWidth; if (document.documentElement.scrollWidth > W + 1) return 'Seite ' + document.documentElement.scrollWidth + ' px breit';
    for (const e of document.querySelectorAll('#view *, header *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('svg,.chart,#pgc,.pgwrap,[style*="overflow"],.cal,.toc,.cmtabs,.lntabs')) {
      let s = e, cut = false; for (; s; s = s.parentElement) { const o = getComputedStyle(s).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { cut = true; break; } } if (!cut) return '<' + e.tagName.toLowerCase() + ' class="' + e.className + '"> ragt bis ' + Math.round(r.right) + ' px'; } }
    return ''; });
  try {
    for (const [name, opt] of DEV) {
      const t1 = Date.now(), A = await dev(opt, '/?lang=en'), p = A.page;
      ok(await p.evaluate(() => LANG === 'en' && document.documentElement.lang === 'en' && SPR_ON), name + ': ?lang=en wählt Englisch nicht');
      await p.evaluate(m => CM_FAKE_SB.__login(m), 'sp' + Date.now() + '@x.de');
      const found = new Map(); let wideN = 0;
      for (const [k, c, g] of SCR) {
        try { await p.evaluate(c); } catch (e) { fail(name + ' ' + k + ': ' + e.message.slice(0, 120)); continue; }
        await p.waitForTimeout(k.startsWith('Community') || k === 'Freunde' || k.startsWith('Meine') || k.includes('Prognose') ? 1200 : 350);
        for (let i = 0; g && i < 10; i++) { // zufällige Tipps in den Chart bzw. auf Knöpfe, damit Rückmeldungen, Tipps und Ergebnisse erscheinen
          const svg = await p.$('#view svg'); if (svg && i % 2 === 0) { const b = await svg.boundingBox(); if (b && b.width > 50) { await svg.evaluate(e => e.scrollIntoView({ block: 'center' })); const bb = await svg.boundingBox();
              await p.mouse.click(bb.x + bb.width * (.1 + .8 * Math.random()), bb.y + bb.height * (.1 + .7 * Math.random())).catch(() => {}); } }
          else { const bs = await p.$$('#view button:not([disabled]):visible, .dock button:not([disabled]):visible'); const ok2 = [];
            for (const x of bs) { const t = (await x.innerText().catch(() => '')) || ''; if (!/menu|Back|←|Start over|Cancel|Skip|How it works|Delete|New image|Main/i.test(t)) ok2.push(x); }
            if (ok2.length) await ok2[Math.random() * ok2.length | 0].click({ timeout: 800 }).catch(() => {});
            const ta = await p.$('#view textarea:visible'); if (ta) { await ta.fill('wave 4 overlaps wave 1').catch(() => {}); await p.keyboard.press('Enter').catch(() => {}); } }
          await p.waitForTimeout(150); (await german(p)).forEach(t => { if (!found.has(t)) found.set(t, k); }); }
        (await german(p)).forEach(t => { if (!found.has(t)) found.set(t, k); });
        if (name === 'Handy') { const w = await wide(p); if (w) { wideN++; fail(name + ' ' + k + ': ' + w); } }
        if (k === 'Lernen') ok(await p.evaluate(() => !document.querySelector('#view .sprnote') && document.querySelector('.lrnde[translate="no"][lang="en"]') && /Elliott Wave Rulebook/.test(document.querySelector('.lrnde').textContent)), name + ': Lernbereich nicht englisch bzw. mit altem Hinweis');
        if (k === 'Impressum' || k === 'Datenschutz') ok(await p.evaluate(() => /Legal notice in German/.test(document.querySelector('.recht .sprnote').textContent) && !!document.querySelector('.recht [translate="no"][lang="de"] h1')), name + ': ' + k + ' ohne Hinweis „Legal notice in German“');
        if (k === 'Community-Regeln') ok(await p.evaluate(() => /Stay respectful/.test(document.querySelector('.recht').textContent)), name + ': Community-Regeln nicht übersetzt');
        if (k === 'Quiz') ok(await p.evaluate(() => !document.querySelector('#view .sprnote') && !!document.querySelector('#view [translate="no"][lang="en"] b')), name + ': Quizfrage nicht englisch bzw. mit altem Hinweis');
      }
      checks++; found.forEach((k, t) => fail(name + ' deutsch sichtbar in ' + k + ': „' + t + '“'));
      // Jeder Text auch in „…“ ganz übersetzt (27.12.2026: „Welle 2 unter dem Start von Welle 1“ blieb halb deutsch)
      const zit = await p.evaluate(() => [...SPR.ex].filter(([k, v]) => k && !/[„“]/.test(k) && tx('„' + k + '“') !== '“' + v + '”').map(x => x[0])); checks++;
      zit.slice(0, 10).forEach(t => fail(name + ' in Anführungszeichen nicht ganz übersetzt: „' + t.slice(0, 140) + '“'));
      const miss = await p.evaluate(() => [...SPR_MISS]); checks++; miss.slice(0, 20).forEach(t => fail(name + ' fehlende Übersetzung: „' + t.slice(0, 140) + '“'));
      // „Fehler finden“ Schwer mit englischen Antworten (frisch geladen: die zufälligen Tipps oben können eine Blase offen lassen)
      await p.reload(); await p.waitForSelector('#rkb');
      for (const [key, rule, ans] of [['imp', 'IMP-3', () => 'wave 4 overlaps wave 1'], ['fr', 'FR-3', d => 'no new ' + (d ? 'low' : 'high')], ['imp', 'W4-3', () => 'Wave 2 and wave 4 are the same pattern, no alternation']]) {
        await p.evaluate(([k, r]) => findSub(k, 'schwer', r), [key, rule]); await p.waitForSelector('#svg');
        const S = await p.evaluate(() => ({ id: FFS.id, wv: FFS.wv, down: (() => { const v = FFS.R.mp.map(i => FFS.R.pr[i]); return v[1] < v[0]; })() }));
        if (S.id !== rule) { fail(name + ': findSub lieferte ' + S.id + ' statt ' + rule); continue; }
        await A.tap('[data-w="' + S.wv + '"]'); await A.tap('#fft'); await p.keyboard.type(ans(S.down)); await p.keyboard.press('Enter'); await p.waitForTimeout(350);
        const fb = await p.evaluate(() => (document.querySelector('#fb:not([hidden])') || {}).textContent || '');
        ok(/Spotted correctly! \+10 points/.test(fb), name + ': „' + ans(S.down) + '“ (' + rule + ', Welle ' + S.wv + ') nicht erkannt: ' + fb.slice(0, 120));
        ok(!SPR_DE_T(fb), name + ': Rückmeldung enthält Deutsch: ' + fb.slice(0, 160));
      }
      ok(!A.errs.length, name + ': Fehler in der Konsole: ' + A.errs.slice(0, 3).join(' | '));
      await A.ctx.close(); console.log(name + ': ' + SCR.length + ' Bereiche, ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s');
    }
    // ---- Umschalter, Neuladen, Konto, zweites Gerät
    const H = await dev(HANDY, '/'), hp = H.page;
    ok(await hp.evaluate(() => LANG === 'de' && document.documentElement.lang === 'de' && !SPR_ON), 'Ohne Wahl nicht Deutsch');
    const mail = 'lang' + Date.now() + '@x.de', uid = await hp.evaluate(m => CM_FAKE_SB.__login(m), mail); await hp.evaluate(() => community()); await hp.waitForSelector('.cmw'); await hp.waitForTimeout(2500);
    await hp.evaluate(() => rkOpen()); await H.tap('.sprsw [data-lang="en"]'); await hp.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 15000 }).catch(() => {});
    await hp.waitForSelector('#rkb');
    ok(await hp.evaluate(() => LANG === 'en' && /What's on today|DAILY|Daily/i.test(document.body.innerText)), 'Handy: nach dem Tipp auf English nicht Englisch');
    await hp.reload(); await hp.waitForSelector('#rkb'); ok(await hp.evaluate(() => LANG === 'en'), 'Handy: Wahl übersteht Neuladen nicht');
    const srv = async () => ((await D.db.query('select data from public.progress where user_id = $1', [uid])).rows[0] || {}).data || {};
    let d = await srv(); ok(d.lang && d.lang.en > (d.lang.de || 0), 'Wahl English nicht im Konto: ' + JSON.stringify(d.lang));
    const P = await dev(PC, '/'), pp = P.page; ok(await pp.evaluate(() => LANG === 'de'), 'PC: vor der Anmeldung nicht Deutsch');
    await pp.evaluate(m => CM_FAKE_SB.__login(m), mail); await pp.evaluate(() => community());
    await pp.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 20000 }).catch(() => {});
    ok(await pp.evaluate(() => typeof LANG !== 'undefined' && LANG === 'en'), 'PC: Englisch vom Konto kommt nicht an');
    await pp.waitForSelector('#rkb'); await pp.evaluate(() => rkOpen()); await P.tap('.sprsw [data-lang="de"]');
    await pp.waitForFunction(() => document.documentElement.lang === 'de', null, { timeout: 15000 }).catch(() => {}); await pp.waitForSelector('#rkb');
    ok(await pp.evaluate(() => LANG === 'de' && document.title === 'Wave Checker – Elliott-Wellen trainieren'), 'PC: zurück auf Deutsch geht nicht');
    d = await srv(); ok(d.lang && d.lang.de > d.lang.en, 'Wahl Deutsch nicht im Konto');
    await hp.reload(); await hp.waitForSelector('#rkb'); await hp.waitForFunction(() => document.documentElement.lang === 'de', null, { timeout: 20000 }).catch(() => {});
    ok(await hp.evaluate(() => LANG === 'de'), 'Handy: Deutsch vom zweiten Gerät kommt nicht an');
    ok(!H.errs.length && !P.errs.length, 'Fehler in der Konsole beim Umschalten: ' + H.errs.concat(P.errs).slice(0, 3).join(' | '));
  } catch (e) { fail('Abbruch: ' + (e.stack || e).toString().slice(0, 400)); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
function SPR_DE_T(s) { return /[äöüßÄÖÜ„]|\b(der|die|das|und|nicht|ist|Welle|Regel)\b/.test(s); }
