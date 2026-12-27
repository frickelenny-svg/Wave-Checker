// Test der Kurz-Tutorials „So geht's“ (18.11.2026, Lenny; überarbeitet 05.12.2026: Vorstufen, Spotlight, Weiterspielen). Echte Tipps: Finger am
// Handy und iPad, Maus am PC.
// Aufruf im Repo-Ordner: node tests/tutorial.js [Durchläufe je Tutorial]   (Playwright nötig; anderer Browser: PWCH=chrome bzw. PWCH=msedge; NUR=Handy)
// Prüft je Gerät und Modus:
//  1) Der Knopf „So geht's“ steht in der Vorstufe des Modus (Muster- bzw. Schwierigkeitswahl, oben rechts in der Karte) bzw. bei Tagesaufgabe und
//     Quiz im Spielbildschirm, pulsiert beim ersten Besuch, danach nicht mehr. Kein Tutorial startet von selbst. Auch im Spielbildschirm ist er da.
//  2) Durchspielen ab der Vorstufe: Weiter bei Erklärungen, bei Handlungen tippt der Test dorthin, wo die Hand hinzeigt (Text: tippen und Enter).
//     Jeder Pflichtschritt erscheint, die Sprechblase liegt ganz im Bild und verdeckt weder ihr Element (Aussparung) noch den Tipp-Punkt der Hand
//     (Ausnahme: Element plus Blase sind höher als das Fenster; dann bleibt der Tipp-Punkt frei).
//  3) Ende („Los geht's“): Ist die Übungsrunde noch offen (z. B. „Wie geht es weiter?“), bleibt sie mit allen Punkten stehen, im letzten Schritt steht
//     „Mach jetzt weiter …“, die Runde zählt ab dann normal (FB.tut aus). Sonst startet eine normale Runde mit der zuletzt gewählten Einstellung.
//     In beiden Fällen sind Punkte, Serie und localStorage wie vorher (die Übungsschritte zählen nicht).
//  4) Überspringen aus der Vorstufe führt zurück in die Vorstufe; aus dem Spielbildschirm in eine normale Runde; Esc (PC) bzw. Überspringen beendet sauber.
//  5) Keine Fehler in der Konsole.
// Seit 27.12.2026 (Lenny) öffnet „So geht's“ zuerst das Blatt mit dem Clip; der Test tippt dort „Selbst ausprobieren“ (los). Das Blatt selbst: tests/tutorial-blatt.js.
// Mehrere Geräte gleichzeitig: je Aufruf NUR=Gerät und ein eigener PORT.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8797, N = +process.argv[2] || 1;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]]
  .filter(d => !process.env.NUR || d[0] === process.env.NUR);
const LS = o => "localStorage.setItem('waveChecker.tutLast',JSON.stringify(" + JSON.stringify(o) + "));";
// Vorstufe je Tutorial (Einstellung, die zuletzt gewählt wurde, steht in tutLast) bzw. Spielbildschirm, wenn es keine Vorstufe gibt
const PRE = {
  count: LS({ count: 'zig' }) + "pick('count')", find: LS({ find: 'zig' }) + "localStorage.setItem('waveChecker.findLvl','leicht');pick('find')",
  'find-schwer': LS({ find: 'zig' }) + "localStorage.setItem('waveChecker.findLvl','schwer');pick('find')", recog: LS({ recog: 'n' }) + 'recognize()',
  'recog-schwer': LS({ recog: 's' }) + 'recognize()', sub: LS({ sub: 'zig' }) + "pick('sub')", blitz: LS({ blitz: { o: 'easy', l: 'leicht' } }) + 'pathBlitz()',
  progn: LS({ progn: { a: null, l: 'leicht' } }) + 'progn()', 'progn-schwer': LS({ progn: { a: null, l: 'schwer' } }) + 'progn()' };
// Spielbildschirm je Tutorial (normale Runde, wie ein Spieler)
const OPEN = {
  count: "count(PAT.zig)", find: "localStorage.setItem('waveChecker.findLvl','leicht');findSub('zig','leicht')", 'find-schwer': "findSub('zig','schwer')",
  recog: "recogNormal()", 'recog-schwer': "recogHard()", daily: "daily()", sub: "sub('zig')", blitz: "blitz('easy','leicht')",
  progn: "progn(undefined,'leicht')", 'progn-schwer': "progn(undefined,'schwer')", quiz: "quizStart(null)" };
// Schritte, die nur erscheinen, wenn es passt (siehe opt in TUTDEF)
const OPT = { count: ['tipp'], sub: ['tipp', 'weiter'], 'recog-schwer': ['bonus'], daily: ['bonus'] };
const CONT = ['sub', 'progn', 'progn-schwer']; // Übungsrunde ist nach dem letzten Schritt noch offen und bleibt stehen
const TJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'tutorials.json'), 'utf8'));
(async () => {
  await new Promise(r => server.listen(PORT, r)); const T0 = Date.now();
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, runs = 0;
  // Datei: jede id muss es in der App geben, Texte höchstens zwei Sätze, keine Regel-IDs
  for (const [k, m] of Object.entries(TJ.modi)) { if (!OPEN[k]) { bad++; console.log('  FEHLER: Modus ohne Test: ' + k); }
    m.schritte.forEach(s => { const n = (s.text.match(/[.!?](\s|$)/g) || []).length; if (n > 2) { bad++; console.log('  FEHLER: mehr als zwei Sätze: ' + k + '/' + s.id); }
      if (/\b(IMP|ZZ|FR|FE|FRU|DRE|DL|DB|DE|WX|W4|KOM)-\d/.test(s.text)) { bad++; console.log('  FEHLER: Regel-ID im Text: ' + k + '/' + s.id); } }); }
  if (TJ.weiter_zaehlen !== 'Mach jetzt weiter, deine Punkte bleiben stehen.') { bad++; console.log('  FEHLER: Text weiter_zaehlen fehlt'); }
  for (const [name, opt] of DEV) {
    const t1 = Date.now(), ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await ctx.route(/supabase\.co|tally\.so/, r => r.abort());
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 37, streak: 4 })); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    const tapSel = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; if (!e.closest('.tut,.dock')) e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, sel); if (!b) return false; await tap(b[0], b[1]); return true; };
    const S = () => page.evaluate(() => window.TUTS && TUTS());
    const store = () => page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== 'waveChecker.tutSeen') o[k] = localStorage.getItem(k); } // Weitermachen (Quiz, Blitz): ohne Zeitstempel, die normale Runde speichert ihn neu
      if (o['waveChecker.resume']) { const r = JSON.parse(o['waveChecker.resume']); delete r.at; if (r.t === 'blitz') { delete r.q; delete r.m; } o['waveChecker.resume'] = JSON.stringify(r); } /* neue Blitz-Runde nach „Los geht's“ lost neu */ return JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])) + '|' + document.querySelector('#rkb').textContent + '|' + st.pts + '|' + st.streak; }); // seit 30.11.2026 Rang-Symbol statt Pillen Punkte/Serie
    const btnWait = (k, pre) => page.waitForFunction(([k, pre]) => { const b = document.querySelector(pre ? '.tutbtn.tpre' : '.tutbtn:not(.tpre)'); return b && TUTCTX && TUTCTX.key === k && !!TUTCTX.pre === pre; }, [k, pre], { timeout: 15000 });
    const open = async (k, pre) => { const js = pre ? PRE[k] : OPEN[k]; await page.evaluate(c => { window.scrollTo(0, 0); eval(c); }, js);
      await btnWait(k, pre).catch(() => fail(k + ': Knopf „So geht\'s“ fehlt ' + (pre ? 'in der Vorstufe' : 'im Spielbildschirm'))); await page.waitForTimeout(250); };
    const seen = () => page.waitForFunction(() => { const s = TUTS(); return !s || s.seen; }, null, { timeout: 15000 }).catch(() => null);
    // Lage der Blase: im Bild, Element (Aussparung) und Tipp-Punkt frei
    const geo = () => page.evaluate(() => { const b = document.querySelector('.tut-bub'); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(), v = window.visualViewport, sp = document.querySelector('.tut-spot').getBoundingClientRect();
      const s = TUTS(), h = s && s.act ? s.hand : null, vh = v ? v.height : innerHeight, k = document.querySelector('.dock'), inDock = k && TUT && TUT.c && (() => { const e = tutEl(TUT.c.d.el); return e && e.nodeType && k.contains(e); })();
      const ox = Math.max(0, Math.min(r.right, sp.right - 7) - Math.max(r.left, sp.left + 7)), oy = Math.max(0, Math.min(r.bottom, sp.bottom - 7) - Math.max(r.top, sp.top + 7));
      return { inView: r.left >= 0 && r.top >= (v ? v.offsetTop : 0) - 1 && r.right <= document.documentElement.clientWidth + 1 && r.bottom <= (v ? v.offsetTop + vh : innerHeight) + 1,
        cover: Math.round(ox * oy), fits: sp.height - 12 + r.height + 14 + 24 <= vh - (inDock ? k.offsetHeight : 0),
        hand: h ? h.x > r.left - 2 && h.x < r.right + 2 && h.y > r.top - 2 && h.y < r.bottom + 2 : false, sp: [Math.round(sp.top), Math.round(sp.height)], bub: [Math.round(r.top), Math.round(r.height)], vh }; });
    // „So geht's“ tippen, im Blatt „Selbst ausprobieren“
    const los = async k => { await tapSel('.tutbtn'); const c = await page.waitForSelector('.tutb', { timeout: 15000 }).then(() => page.evaluate(() => document.querySelector('.tutb').dataset.clip)).catch(() => null);
      if (c !== k.replace('-schwer', '')) fail(k + ': falsches oder kein Blatt (' + c + ')'); if (await S()) fail(k + ': Übungsrunde läuft schon hinter dem Blatt');
      await page.waitForTimeout(200); await tapSel('.tutb [data-tb="ja"]'); };
    const keys = Object.keys(OPEN);
    for (const k of keys) for (let run = 0; run < N; run++) {
      runs++; const pre = !!PRE[k];
      // 1) Knopf, Puls nur beim ersten Besuch, kein Auto-Start; Knopf auch im Spielbildschirm
      await page.evaluate(() => localStorage.removeItem('waveChecker.tutSeen')); await open(k, pre);
      if (!await page.evaluate(() => document.querySelector('.tutbtn.pulse'))) fail(k + ': Knopf pulsiert beim ersten Besuch nicht');
      if (await S()) fail(k + ': Tutorial startet von selbst');
      if (pre) { await open(k, false); if (await page.evaluate(() => document.querySelector('.tutbtn.pulse'))) fail(k + ': Knopf pulsiert im Spielbildschirm erneut'); }
      await open(k, pre); if (await page.evaluate(() => document.querySelector('.tutbtn.pulse'))) fail(k + ': Knopf pulsiert beim zweiten Besuch erneut');
      const kb = await page.evaluate(() => { const b = document.querySelector('.tutbtn'), r = b.getBoundingClientRect(), c = b.closest('.card,#view').getBoundingClientRect(), h = b.parentElement.querySelector('h2,.kick');
        const hr = h && h !== b ? h.getBoundingClientRect() : null; return { top: r.top, right: r.right, h: r.height, w: innerWidth, cr: c.right, ct: c.top, ov: hr ? Math.max(0, Math.min(r.right, hr.right) - Math.max(r.left, hr.left + hr.width - parseFloat(getComputedStyle(h).paddingRight))) : 0 }; });
      if (kb.h < 40 || kb.right > kb.w + 1) fail(k + ': Knopf zu klein oder außerhalb (' + JSON.stringify(kb) + ')');
      if (pre && (kb.cr - kb.right > 24 || kb.top - kb.ct > 24)) fail(k + ': Knopf in der Vorstufe nicht oben rechts (' + JSON.stringify(kb) + ')');
      const before = await store();
      // 2) Durchspielen ab der Vorstufe
      await los(k); await page.waitForFunction(() => TUTS(), null, { timeout: 15000 }).catch(() => fail(k + ': Tutorial startet nicht'));
      const all = (await S() || { steps: [] }).steps, req = TJ.modi[k].schritte.map(s => s.id).filter(id => all.includes(id) && !(OPT[k] || []).includes(id));
      let n = 0, last = '', same = 0, lastHint = null, ptsEnd = null, checked = {};
      while (n++ < 120) { await seen(); const s = await S(); if (!s) break;
        await page.waitForTimeout(160); const g = await geo();
        if (g && !checked[s.id + s.i]) { checked[s.id + s.i] = 1;
          if (!g.inView) fail(k + '/' + s.id + ': Sprechblase nicht ganz im Bild');
          if (g.cover > 0 && g.fits) fail(k + '/' + s.id + ': Sprechblase verdeckt ihr Element (' + g.cover + ' px², Element ' + g.sp + ', Blase ' + g.bub + ', Fenster ' + g.vh + ')');
          if (g.hand) fail(k + '/' + s.id + ': Sprechblase verdeckt den Tipp-Punkt der Hand'); }
        if (s.i === s.steps.length - 1 && !s.act) { lastHint = await page.evaluate(() => { const e = document.querySelector('.tut-end'); return e && !e.hidden ? e.textContent : ''; });
          ptsEnd = await page.evaluate(() => typeof PGS !== 'undefined' && PGS ? (PGS.FR && PGS.FR() ? PGS.FR().pts.length : PGS.m.pts.length) : null); }
        const key = s.id + s.i; same = key === last ? same + 1 : 0; last = key; if (same > 25) { fail(k + '/' + s.id + ': Schritt hängt'); break; }
        if (!s.act) { await page.waitForTimeout(touch ? 430 : 60); await tapSel('.tut .gd-next'); await page.waitForTimeout(200); continue; }
        if (s.done) { await page.waitForTimeout(250); continue; }
        if (s.id === 'text') { await tapSel('#fft'); await page.keyboard.type('Welle 4 ueberlappt Welle 1'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); continue; }
        if (!s.hand) { await page.waitForTimeout(300); continue; }
        let { x, y } = s.hand; const vh = await page.evaluate(() => innerHeight);
        if (y < 10 || y > vh - 10) { await page.evaluate(d => window.scrollBy(0, d), y - vh / 2); await page.waitForTimeout(150); const h = (await S()).hand; if (!h) continue; ({ x, y } = h); }
        await tap(x, y); await page.waitForTimeout(touch ? 700 : 450);
      }
      const ids = await page.evaluate(() => window.TUTLAST || []); // gesehene Schritte des letzten Tutorials
      if (await S()) fail(k + ': Tutorial endet nicht');
      req.forEach(id => { if (!ids.includes(id)) fail(k + ': Schritt „' + id + '“ nicht erschienen (gesehen: ' + ids.join(', ') + ')'); });
      // 3) Danach: offene Übungsrunde bleibt stehen bzw. normale Runde mit der zuletzt gewählten Einstellung; nichts gespeichert
      await page.waitForTimeout(400);
      if (await page.evaluate(() => !!document.querySelector('.tut'))) fail(k + ': Abdunkelung bleibt stehen');
      const cont = await page.evaluate(() => window.TUTCONT === true);
      if (CONT.includes(k)) {
        if (!cont) fail(k + ': Übungsrunde bleibt nach „Los geht\'s“ nicht stehen');
        if (lastHint !== TJ.weiter_zaehlen) fail(k + ': Hinweis „Mach jetzt weiter …“ fehlt im letzten Schritt (' + lastHint + ')');
        const now = await page.evaluate(() => ({ key: TUTCTX && TUTCTX.key, tut: FB && FB.tut, pts: typeof PGS !== 'undefined' && PGS ? (PGS.FR && PGS.FR() ? PGS.FR().pts.length : PGS.m.pts.length) : null }));
        if (now.key !== k) fail(k + ': nach dem Tutorial nicht mehr dieselbe Runde (' + now.key + ')');
        if (now.tut !== false) fail(k + ': fortgesetzte Runde zählt noch als Übungsrunde');
        if (ptsEnd != null && now.pts !== ptsEnd) fail(k + ': gesetzte Punkte nicht erhalten (' + ptsEnd + ' → ' + now.pts + ')');
        if (k === 'progn' && !(now.pts >= 1)) fail(k + ': keine Punkte mehr im Chart');
      } else {
        if (cont) fail(k + ': abgeschlossene Übungsrunde bleibt stehen statt neuer Runde');
        if (lastHint) fail(k + ': Hinweis „Mach jetzt weiter …“ bei abgeschlossener Runde');
        if (!await page.evaluate(k => TUTCTX && TUTCTX.key === k && !TUTCTX.pre && !!document.querySelector('.tutbtn:not(.tpre)'), k)) fail(k + ': danach keine normale Runde');
        if (k === 'count' || k === 'find' || k === 'sub') { const pk = await page.evaluate(() => FB && FB.a && FB.a.k); if (pk !== 'zig') fail(k + ': normale Runde nicht mit dem zuletzt gewählten Muster (' + pk + ')'); }
        if (k === 'blitz' && !(await page.evaluate(() => FB && FB.a && FB.a.lv === 'leicht'))) fail(k + ': Blitz nicht mit der zuletzt gewählten Stufe');
      }
      const after = await store(); if (after !== before) fail(k + ': Übungsrunde hat Spielstand oder Speicher verändert\n    vorher:  ' + before.slice(0, 600) + '\n    nachher: ' + after.slice(0, 600));
      // 4) Überspringen und neu starten (aus der Vorstufe zurück dorthin)
      if (pre) await open(k, pre);
      await los(k); await page.waitForFunction(() => TUTS() && TUTS().seen, null, { timeout: 15000 }).catch(() => fail(k + ': Neustart klappt nicht'));
      const s1 = await S(); if (s1 && s1.i !== 0 && TJ.modi[k].schritte[0].id === s1.steps[0]) fail(k + ': Neustart beginnt nicht beim ersten Schritt');
      if (s1 && !s1.act) { await tapSel('.tut .gd-next'); await seen(); }
      if (!touch) await page.keyboard.press('Escape'); else await tapSel('.tut .gd-skip');
      await page.waitForTimeout(300);
      if (await S()) fail(k + ': Überspringen beendet das Tutorial nicht');
      if (pre && !(await page.evaluate(k => !!document.querySelector('#view .tutpre .tutbtn.tpre') && TUTCTX && TUTCTX.pre && TUTCTX.key === k, k))) fail(k + ': Überspringen führt nicht zurück in die Vorstufe');
      if (!pre && !(await page.evaluate(k => TUTCTX && TUTCTX.key === k && !!document.querySelector('.tutbtn'), k))) fail(k + ': nach Überspringen keine normale Runde');
      if ((await store()) !== before) fail(k + ': Überspringen hat Spielstand oder Speicher verändert');
      await page.evaluate(() => { window.scrollTo(0, 0); home(); });
    }
    // 5) Fortgesetzte Runde „Wie geht es weiter?“: Tutorial aus der Vorstufe zu Ende, dann ein weiterer Punkt (zählt wie eine normale Runde)
    { let guard = 0;
      // Fortgesetzte Runde „Wie geht es weiter?“: nach dem Tutorial eine Prognose-Kerze mehr setzen, dann zählt sie wie normal (kein Übungs-Text mehr)
      await page.evaluate(() => { localStorage.setItem('waveChecker.tutLast', JSON.stringify({ progn: { a: null, l: 'leicht' } })); progn(); }); await btnWait('progn', true).catch(() => {});
      await los('progn'); await page.waitForFunction(() => TUTS(), null, { timeout: 15000 }).catch(() => {}); guard = 0;
      while (guard++ < 40) { await seen(); const s = await S(); if (!s) break; if (!s.act) { await tapSel('.tut .gd-next'); await page.waitForTimeout(250); continue; } if (s.done) { await page.waitForTimeout(250); continue; }
        if (s.hand) await tap(s.hand.x, s.hand.y); await page.waitForTimeout(touch ? 700 : 450); }
      const c2 = await page.evaluate(() => ({ cont: window.TUTCONT, n: PGS.m.pts.length, tut: document.body.classList.contains('tut-on') }));
      if (!c2.cont || c2.tut || !(c2.n >= 1)) fail('„Wie geht es weiter?“: Zählung nach dem Tutorial nicht erhalten ' + JSON.stringify(c2));
      // Weiterzählen: ein Tipp in die Zukunftszone setzt einen weiteren Punkt
      const z = await page.evaluate(() => { const s = document.querySelector('#pgc #svg'), r = s.getBoundingClientRect(), q = PGS.m.pts[PGS.m.pts.length - 1]; s.scrollIntoView({ block: 'center' });
        const r2 = s.getBoundingClientRect(); return { x: Math.min(r2.right - 30, r2.left + PGS.X(q.x + 40)), y: r2.top + PGS.Y(q.p) - 10 }; });
      await tap(z.x, z.y); await page.waitForTimeout(500);
      const n2 = await page.evaluate(() => PGS.m.pts.length); if (!(n2 > c2.n)) fail('„Wie geht es weiter?“: nach dem Tutorial lässt sich nicht weiterzählen (' + c2.n + ' → ' + n2 + ')');
      await page.evaluate(() => home()); }
    [...new Set(errs)].forEach(e => fail('Konsole: ' + e));
    console.log(name + ': ' + keys.length * N + ' Tutorials durchgespielt (' + Math.round((Date.now() - t1) / 1000) + ' s)');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung (' + runs + ' Durchläufe)') + ', ' + Math.round((Date.now() - T0) / 1000) + ' s'); process.exit(bad ? 1 : 0);
})();
