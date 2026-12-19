// Test „Englische Version, Etappe 2: Lerninhalte“ (08.12.2026, Lenny).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/lerninhalte-en.js   (Playwright; Handy 390 px Touch und PC Maus)
// Geprüft:
//  1. Dateien (ohne Browser): englische Lernversion gleich aufgebaut wie die deutsche (Kapitel, Unterkapitel, Listenpunkte je Stufe, Tabellenzeilen,
//     Abbildungen, alle Prozentwerte), Quiz (jede id, gleich viele Antworten), Tutorials (gleiche Modi und Schritt-ids), Regel-Anker (gleiche Regeln),
//     einfach_en/anders_en überall, wo es einfach/anders gibt; keine Umlaute in den englischen Dateien.
//  2. Englisch: Lernseite englisch mit Stufen-Abzeichen, ohne alten Hinweis; jeder „Why? See rule“-Link (jede Regel, auch je Muster) mit echtem Tipp
//     springt zur richtigen Stelle der englischen Lernversion und „Back“ führt zurück; Links aus einer echten Runde von „Fehler finden“;
//     eine ganze Quiz-Runde (falsch und richtig, „Read in the rulebook“); jedes Tutorial öffnen; „Fehler finden“ Leicht/Schwer mit allen Regeln;
//     nirgends deutscher Text (auch nicht in den englischen Lerninhalten), nichts breiter als 390 px, keine Fehler in der Konsole.
//  3. Deutsch unverändert: deutsche Lernversion, deutsche Sprungziele, deutsches Tutorial und Quiz.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8879;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r/g, ''), js = f => JSON.parse(rd(f));
let bad = 0, checks = 0; const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
// Deutsche Wörter, die in englischen Texten nicht vorkommen dürfen (zusätzlich zu SPR_DE der App)
const XDE = /\b(Dreieck|Dreiecke|Diagonale|Diagonalen|Hoch|Tief|Kurs|Kerze|Kerzen|Teilwelle|Subwelle|Tipp|Abschnitt|Regelwerk|Zählweise|wenn|aber|auch|nur|sie|hier|bis|als|wie|kein|nach|vor|im|vom|beim|zu|Impuls|Richtig|Falsch|Leicht|Schwer|Lösung|Runde|Zurück)\b/;

// ---- 1. Dateien
function files() {
  const de = rd('lernen/regelwerk-lernversion.md'), en = rd('lernen/regelwerk-lernversion.en.md');
  const shape = md => { const L = md.split('\n'); return {
    h2: L.filter(l => /^## /.test(l)).length, sub: L.filter(l => /^\*\*[^*]+\*\*( \([^)]*\))?\s*$/.test(l)).length, li: L.filter(l => /^- /.test(l)).length, ol: L.filter(l => /^\d+\. /.test(l)).length,
    tr: L.filter(l => /^\|/.test(l)).length, img: (md.match(/^!\[/gm) || []).length, imgs: (md.match(/\]\((bilder\/[^)]+)\)/g) || []).join(),
    rule: L.filter(l => /^- (Regel|Rule)(?! of thumb)/.test(l)).length, warn: L.filter(l => /^- (Warnsignal|Warning sign)/.test(l)).length, faust: L.filter(l => /^- (Faustregel|Rule of thumb)/.test(l)).length,
    pct: (md.match(/\d+(?:[.,]\d+)? %/g) || []).map(x => x.replace(',', '.')).join('|') }; };
  const a = shape(de), b = shape(en);
  for (const k of Object.keys(a)) ok(a[k] === b[k], 'Lernversion: ' + k + ' deutsch ' + String(a[k]).slice(0, 200) + ' / englisch ' + String(b[k]).slice(0, 200));
  ok(!/[äöüßÄÖÜ„]/.test(en), 'Lernversion englisch enthält Umlaute oder „');
  const q = js('quiz/fragen.json'), qe = js('quiz/fragen.en.json');
  q.forEach(x => { const e = qe[x.id]; ok(e && e.frage && Array.isArray(e.antworten) && e.antworten.length === x.antworten.length && e.erklaerung, 'Quiz ' + x.id + ' ohne vollständige englische Fassung'); });
  ok(Object.keys(qe).filter(k => k[0] !== '_').every(k => q.some(x => x.id === k)), 'Quiz englisch hat ids, die es deutsch nicht gibt');
  ok(!/[äöüßÄÖÜ„]/.test(JSON.stringify(Object.entries(qe).filter(([k]) => k[0] !== '_'))), 'Quiz englisch enthält Umlaute');
  const t = js('tutorials.json'), te = js('tutorials.en.json');
  ok(JSON.stringify(Object.keys(t.modi)) === JSON.stringify(Object.keys(te.modi)), 'Tutorials: andere Modi');
  for (const k of Object.keys(t.modi)) ok(JSON.stringify(t.modi[k].schritte.map(s => s.id)) === JSON.stringify((te.modi[k] || { schritte: [] }).schritte.map(s => s.id)), 'Tutorial ' + k + ': andere Schritte');
  ['knopf', 'weiter', 'ueberspringen', 'los', 'jetzt_du', 'fehler_laden', 'keine_punkte', 'weiter_zaehlen'].forEach(k => ok(te[k], 'Tutorials englisch ohne ' + k));
  ok(!/[äöüßÄÖÜ„]/.test(JSON.stringify(te.modi)), 'Tutorials englisch enthalten Umlaute');
  const ra = js('regel-anker.json').regeln, re = js('regel-anker.en.json').regeln;
  ok(JSON.stringify(Object.keys(ra)) === JSON.stringify(Object.keys(re)), 'Regel-Anker: andere Regeln');
  for (const k of Object.keys(ra)) ok(JSON.stringify(Object.keys(ra[k].je_muster || {})) === JSON.stringify(Object.keys((re[k] || {}).je_muster || {})) && ra[k].welle === (re[k] || {}).welle, 'Regel-Anker ' + k + ': je_muster oder welle anders');
  const fk = js('fehler-schluesselwoerter.json').regeln;
  for (const [k, r] of Object.entries(fk)) { if (r.einfach) ok(r.einfach_en && !/[äöüß]/.test(r.einfach_en), 'Begriffsdatei ' + k + ': einfach_en fehlt');
    if (r.anders) ok(r.anders_en && r.anders_en.haupt && r.anders_en.partner, 'Begriffsdatei ' + k + ': anders_en fehlt'); }
}

(async () => {
  const t0 = Date.now(); files(); console.log('Dateien: ' + checks + ' Prüfungen'); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const dev = async (opt, lang) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    page.on('dialog', d => d.accept()); await ctx.route(/tally\.so|supabase/, r => r.abort());
    await page.addInitScript(() => { if (!sessionStorage.getItem('sp')) { sessionStorage.setItem('sp', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForSelector('#rkb');
    const touch = !!opt.hasTouch, tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' }));
      const b = await l.boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(touch ? 380 : 150); };
    return { ctx, page, errs, tap }; };
  const german = (p, xde) => p.evaluate(x => { const XDE = new RegExp(x), out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while (n = w.nextNode()) { const t = n.data.replace(/\s+/g, ' ').trim(); if (!t) continue; let e = n.parentElement, skip = false;
      for (; e; e = e.parentElement) if (e.getAttribute('translate') === 'no' && e.getAttribute('lang') !== 'en' || e.hidden || /^(SCRIPT|STYLE)$/.test(e.tagName) || e.matches(SPR_USER) || e.matches('.fft,.ffyou')) { skip = true; break; }
      if (skip || !n.parentElement.getClientRects().length) continue; if (SPR_DE.test(t) || XDE.test(t)) out.push(t.slice(0, 160)); }
    return out; }, XDE.source);
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? 'Seite ' + document.documentElement.scrollWidth + ' px breit' : '');
  const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]]
    .filter(d => !process.env.NUR || d[0] === process.env.NUR);
  try {
    for (const [name, opt] of DEV) {
      const t1 = Date.now(), A = await dev(opt, 'en'), p = A.page, de = new Map(), seen = async tag => (await german(p)).forEach(x => { if (!de.has(x)) de.set(x, tag); });
      const W = async tag => { if (name === 'Handy') { const w = await wide(p); ok(!w, name + ' ' + tag + ': ' + w); } };
      // Lernseite
      await p.evaluate(() => learn()); await p.waitForSelector('.learn h2');
      const L = await p.evaluate(() => ({ h1: document.querySelector('.learn h1').textContent, lang: (document.querySelector('.lrnde') || {}).lang, note: !!document.querySelector('.sprnote'),
        st: [...document.querySelectorAll('.learn .stufe')].map(s => s.textContent.replace(':', '')), ueb: [...document.querySelectorAll('.learn .ueben button')].map(b => b.textContent) }));
      ok(L.h1 === 'Elliott Wave Rulebook – Learning Version' && L.lang === 'en' && !L.note, name + ': Lernseite nicht englisch: ' + JSON.stringify(L).slice(0, 200));
      ok(L.st.length > 40 && L.st.every(s => ['Rule', 'Warning sign', 'Rule of thumb'].includes(s)) && ['Rule', 'Warning sign', 'Rule of thumb'].every(s => L.st.includes(s)), name + ': Stufen-Abzeichen: ' + [...new Set(L.st)].join(','));
      ok(L.ueb.includes('Practice now') && L.ueb.includes('Quiz this chapter'), name + ': Knöpfe am Kapitelende nicht englisch: ' + L.ueb.slice(0, 4).join(','));
      await seen('Lernseite'); await W('Lernseite');
      // „Why? See rule“: jede Regel, auch je Muster, mit echtem Tipp
      const ids = await p.evaluate(() => whyLoad().then(A => Object.entries(A).flatMap(([id, a]) => [[id, '']].concat(Object.keys(a.je_muster || {}).map(k => [id, k])))));
      for (const [id, pk] of ids) {
        await p.evaluate(([id, pk]) => { learnBack && LEARN && learnBack(); LEARN = PEEK = null; $('#view').innerHTML = '<div class="card"><p>Befund' + whyLink(id, { p: pk || undefined, lv: 'r' }) + '</p></div>'; }, [id, pk]);
        await A.tap('#view [data-why]'); await p.waitForSelector('.whyhl', { timeout: 6000 }).catch(() => {});
        const r = await p.evaluate(([id, pk]) => { const el = document.querySelector('.whyhl'), a = whyAnc(id, pk || undefined); return { tag: el && el.tagName, txt: el ? el.textContent.slice(0, 80) : '',
          want: a && a.text, back: (document.querySelector('.learn > button') || {}).textContent }; }, [id, pk]);
        ok(r.tag && r.tag !== 'H2' && !/[äöü]/.test(r.txt), name + ' Why ' + id + (pk ? '/' + pk : '') + ': Stelle nicht gefunden (' + r.tag + ' ' + r.txt + ')');
        ok(/^← Back/.test(r.back || ''), name + ' Why ' + id + ': Zurück-Knopf „' + r.back + '“');
      }
      await seen('Why-Ziele');
      // echter Link aus einer Runde „Fehler finden“ und zurück zur Runde
      await p.evaluate(() => { LEARN = PEEK = null; findSub('imp', 'leicht', 'IMP-3'); }); await p.waitForSelector('#svg'); await A.tap('#dk'); await A.tap('#fb [data-why]');
      await p.waitForSelector('.whyhl'); ok(await p.evaluate(() => /Wave 4 is not allowed to move into the price territory of wave 1/.test(document.querySelector('.whyhl').textContent)), name + ': Why aus „Fehler finden“ springt nicht zu IMP-3');
      await A.tap('.learn > button'); ok(await p.evaluate(() => !!document.querySelector('#fb .ffkon') && /In the chart:/.test(document.querySelector('#fb').textContent)), name + ': zurück zur Runde ohne Auflösung');
      // Quiz: ganze Runde, erste Frage falsch, Rest richtig
      await p.evaluate(() => { LEARN = PEEK = null; quizStart(null, true); }); await p.waitForSelector('[data-a]');
      for (let i = 0; i < 5; i++) {
        const q = await p.evaluate(() => { const t = document.querySelector('#view [lang=en] b'); return { t: t && t.textContent, n: document.querySelectorAll('[data-a]').length }; });
        ok(q.t && !/[äöü]/.test(q.t), name + ': Quizfrage nicht englisch: ' + q.t);
        const right = await p.evaluate(() => { const T = document.querySelector('#view [lang=en] b').textContent, Q = QZNOW && QZNOW.frage === T ? QZNOW : QZ.find(x => x.frage === T); return Q ? Q.richtig : null; });
        ok(right !== null, name + ': Quizfrage nicht in QZ gefunden');
        const sel = i === 0 ? (right === 0 ? 1 : 0) : right; await p.waitForTimeout(500); // lockTap sperrt die Antworten 450 ms
        await A.tap('[data-a="' + sel + '"]'); await A.tap('#qg');
        const fb = await p.evaluate(() => document.querySelector('#view').innerText);
        ok(i === 0 ? /Unfortunately wrong|wrong/i.test(fb) && /(The correct answer is:|The statement is)/.test(fb) : /Correct! \+5 points/.test(fb), name + ' Quiz ' + (i + 1) + ': Rückmeldung ' + fb.slice(-200).replace(/\n/g, ' '));
        await seen('Quiz'); await W('Quiz');
        if (i === 0) { await A.tap('#qr'); await p.waitForSelector('.learn h2'); ok(await p.evaluate(() => /Elliott Wave Rulebook/.test(document.querySelector('.learn h1').textContent)), name + ': „Read in the rulebook“ öffnet nicht die englische Lernversion');
          await A.tap('.learn > button'); await p.waitForSelector('#qn'); }
        await p.waitForTimeout(500); await A.tap('#qn'); await p.waitForTimeout(150); // lockTap
      }
      ok(await p.evaluate(() => /Round complete|of 5 correct|correct/i.test(document.querySelector('#view').innerText)), name + ': Quiz-Rundenende fehlt'); await seen('Quiz-Ende');
      // Tutorials: jedes öffnen, Blase englisch, überspringen
      const tj = js('tutorials.en.json');
      for (const [key, call] of [['count', 'count(PAT.imp)'], ['find', "findSub('imp','leicht')"], ['find-schwer', "findSub('imp','schwer')"], ['recog', 'recogNormal()'], ['recog-schwer', 'recogHard()'],
        ['daily', 'daily()'], ['sub', "sub('imp')"], ['blitz', "blitz('easy','leicht')"], ['progn', "progn(undefined,'leicht')"], ['progn-schwer', "progn(undefined,'schwer')"], ['quiz', 'quizStart(null,true)']]) {
        await p.evaluate(c => { LEARN = PEEK = null; eval(c); }, call); await p.waitForFunction(k => TUTCTX && TUTCTX.key === k, key, { timeout: 8000 }).catch(() => {});
        await p.waitForTimeout(500); await p.evaluate(() => tutStart()); await p.waitForSelector('.tut-bub:not([hidden])', { timeout: 8000 }).catch(() => {});
        const b = await p.evaluate(() => ({ h: (document.querySelector('.tut-h') || {}).textContent, t: (document.querySelector('#tutTxt') || {}).textContent, l: (document.querySelector('#tutTxt') || {}).lang,
          skip: (document.querySelector('.gd-skip') || {}).textContent }));
        const steps = tj.modi[key].schritte.map(s => s.text);
        ok(b.h === 'How it works · ' + tj.modi[key].titel && steps.includes(b.t) && b.l === 'en' && b.skip === 'Skip', name + ' Tutorial ' + key + ': ' + JSON.stringify(b).slice(0, 220));
        await seen('Tutorial ' + key); await W('Tutorial ' + key);
        await p.evaluate(() => { const s = document.querySelector('.gd-skip'); if (s) s.click(); }); await p.waitForTimeout(400);
      }
      // „Fehler finden“ mit allen Regeln: Leicht falsch und „I don't know“, Schwer nicht zugeordnet und „That's what I meant“, Schwer richtig
      await p.evaluate(() => ffLoad());
      const ffIds = Object.keys(js('fehler-schluesselwoerter.json').regeln); let rounds = 0;
      for (const k of ['imp', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dl', 'db', 'de', 'dz', 'tz']) for (const id of ffIds) for (const lvl of ['leicht', 'schwer']) {
        const hit = await p.evaluate(([k, id, lvl]) => { try { findSub(k, lvl, id); } catch (e) { return false; } return FFS.id === id; }, [k, id, lvl]); if (!hit) continue; rounds++;
        for (const act of lvl === 'leicht' ? ['dk', 'wrong'] : ['meinte', 'right']) {
          await p.evaluate(([k, id, lvl]) => findSub(k, lvl, id), [k, id, lvl]);
          await p.evaluate(([act, lvl, id]) => { const c = s => { const e = document.querySelector(s); if (e) e.click(); };
            if (act === 'dk') return c('#dk'); const w = act === 'wrong' ? FFS.P.waves.find(x => !FFS.inv.includes(x)) : FFS.inv[FFS.inv.length - 1]; c('[data-w="' + w + '"]');
            if (lvl === 'leicht') { const r = [...document.querySelectorAll('[data-r]')]; const t = r.find(x => x.dataset.r !== id) || r[0]; if (t) t.click(); c('#go'); return; }
            const ta = document.querySelector('#fft'); ta.value = 'qq zz'; ta.dispatchEvent(new Event('input'));
            if (act === 'right') { const o = FFT.check; FFT.check = () => ({ ok: true }); c('#go'); FFT.check = o; } else { c('#go'); c('#ffy'); } }, [act, lvl, id]);
          const fb = await p.evaluate(() => document.querySelector('#fb').innerText);
          ok(/(The answer was|Expected in wave|The rule in simple words)/.test(fb) && /Why\?/.test(fb), name + ' Fehler finden ' + k + ' ' + id + ' ' + lvl + ' ' + act + ': ' + fb.slice(0, 160).replace(/\n/g, ' '));
          await seen('Fehler finden ' + k + ' ' + id + ' ' + lvl + ' ' + act);
        }
      }
      ok(rounds >= 100, name + ': nur ' + rounds + ' Runden „Fehler finden“ erzeugt'); await W('Fehler finden');
      checks++; de.forEach((tag, t) => fail(name + ' deutsch sichtbar (' + tag + '): „' + t + '“'));
      const miss = await p.evaluate(() => [...SPR_MISS]); checks++; miss.slice(0, 20).forEach(t => fail(name + ' fehlende Übersetzung: „' + t.slice(0, 140) + '“'));
      ok(!A.errs.length, name + ': Fehler in der Konsole: ' + A.errs.slice(0, 3).join(' | '));
      await A.ctx.close(); console.log(name + ' Englisch: ' + ids.length + ' Why-Links, ' + rounds + ' Runden „Fehler finden“, ' + ((Date.now() - t1) / 1000).toFixed(0) + ' s');
    }
    // ---- Deutsch unverändert
    const D = await dev(DEV[0][1], 'de'), dp = D.page;
    await dp.evaluate(() => learn()); await dp.waitForSelector('.learn h2');
    ok(await dp.evaluate(() => LANG === 'de' && document.querySelector('.learn h1').textContent === 'Elliott-Wellen Regelwerk – Lernversion' && document.querySelector('.lrnde').lang === 'de'
      && [...document.querySelectorAll('.learn .stufe')].some(s => /^Faustregel/.test(s.textContent)) && document.querySelector('.ltoch').textContent === 'Inhalt'), 'Deutsch: Lernseite nicht deutsch');
    const miss = await dp.evaluate(() => whyLoad().then(A => Object.keys(A).filter(id => { const el = whyFind(whyAnc(id)); return !el || el.tagName === 'H2'; })));
    ok(!miss.length, 'Deutsch: Sprungziele nicht gefunden: ' + miss.join(','));
    await dp.evaluate(() => { LEARN = PEEK = null; count(PAT.imp); }); await dp.waitForTimeout(400); await dp.evaluate(() => tutStart()); await dp.waitForSelector('.tut-bub:not([hidden])');
    ok(await dp.evaluate(() => document.querySelector('.tut-h').textContent === "So geht's · Chart durchzählen" && document.querySelector('#tutTxt').lang === 'de'), 'Deutsch: Tutorial nicht deutsch');
    await dp.evaluate(() => document.querySelector('.gd-skip').click()); await dp.waitForTimeout(300);
    await dp.evaluate(() => { LEARN = PEEK = null; quizStart(null, true); }); await dp.waitForSelector('[data-a]');
    const qde = await dp.evaluate(() => document.querySelector('#view [lang=de] b').textContent), qcalc = await dp.evaluate(() => !!(QZNOW && QZNOW.calc));
    ok(qcalc && /^Welle/.test(qde) || js('quiz/fragen.json').some(x => x.frage === qde), 'Deutsch: Quizfrage nicht aus fragen.json: ' + qde);
    await dp.evaluate(() => { LEARN = PEEK = null; findSub('imp', 'schwer', 'IMP-3'); }); await dp.waitForSelector('#svg'); await dp.evaluate(() => document.querySelector('#dk').click());
    ok(await dp.evaluate(() => /Im Chart:.*Welle 4 (fällt unter das Hoch|steigt über das Tief) von Welle 1/.test(document.querySelector('#fb').textContent)
      && /Welle 4 darf nicht in den Preisbereich von Welle 1 hineinlaufen/.test(document.querySelector('#fb').textContent)), 'Deutsch: „Fehler finden“ Auflösung nicht deutsch');
    ok(!D.errs.length, 'Deutsch: Fehler in der Konsole: ' + D.errs.slice(0, 3).join(' | ')); await D.ctx.close();
  } catch (e) { fail('Abbruch: ' + (e.stack || e).toString().slice(0, 400)); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
