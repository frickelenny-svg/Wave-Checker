// Test „Spielmodi am Handy flüssig“ (17.12.2026, Lenny: am Handy musste man ständig selbst scrollen, viele Spieler steigen aus).
// Spielt jeden Modus am Handy (390 × 844 und 390 × 667, Touch) und am PC (Maus) mit echten Tipps durch, je zwei Runden (die zweite nach „Weiter“),
// dazu Muster erkennen – Schwer mit Marathon-Kopf, Fehler finden mit Marathon-Einstellung und „Gezielt üben“. Vor jedem Tipp wartet der Test, bis
// das sanfte Scrollen fertig ist, und prüft, ob das Ziel ganz im Bild steht (zwischen Oberkante und fester Leiste unten). Wenn nicht, zählt das als
// „selbst scrollen“ und der Test scrollt wie ein Mensch hin. Ziel: praktisch nie.
// Außerdem: Hinweis im Chart beim Rundenstart (da, verschwindet nach der ersten Aktion, Erstspieler blau), Ergebnis „Muster richtig bestimmt: …“
// ohne eigenes Feld „Generiert wurde“, kein leerer Platz unter dem Ergebnis, Wischen auf dem Chart (senkrecht scrollt die Seite, setzt keinen Punkt;
// Punkt ziehen scrollt nicht; „Wie geht es weiter?“ waagerecht verschiebt, zwei Finger zoomen), reduzierte Bewegung (springt sofort), nicht gegen den
// Nutzer scrollen (eigenes Scrollen kurz vor einem neuen Schritt).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/handy-fluss.js   (NUR=Gerät, SHOTS=Ordner; rund 3 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8867, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy 844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['Handy 667', { viewport: { width: 390, height: 667 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]];
const MODI = (process.env.MODI ? process.env.MODI.split(',') : null) || ['recog-schwer', 'recog-mt', 'recog', 'count', 'sub', 'find', 'find-schwer', 'find-mt', 'blitz', 'progn', 'progn-schwer', 'gezielt'];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const table = [];
  for (const [dev, opt] of DEV.filter(d => !process.env.NUR || d[0] === process.env.NUR)) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1');
      localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ find: 1, 'find-schwer': 1, count: 1, recog: 1, 'recog-schwer': 1, sub: 1, progn: 1, 'progn-schwer': 1, blitz: 1, daily: 1 })); });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    let manual = 0, steps = 0, log = [];
    const settle = () => page.waitForTimeout(touch ? 750 : 450); // sanftes Scrollen abwarten
    // Ziel im Bild? (zwischen 0 und Oberkante der festen Leiste unten; stepBottom aus der App)
    const inView = (sel, y) => page.evaluate(([sel, y]) => { const b = stepBottom(); if (sel === null) return y >= 4 && y <= b - 4;
      const e = typeof sel === 'string' ? document.querySelector(sel) : null; if (!e) return null; const r = e.getBoundingClientRect(); if (e.closest('.dock,.bzans,#ewmbar') && getComputedStyle(e.closest('.dock,.bzans,#ewmbar')).position === 'fixed') return r.bottom <= innerHeight + 1 && r.height > 0; return r.top >= -1 && r.bottom <= b + 1 && r.height > 0; }, [sel, y]);
    const need = async (sel, what) => { await settle(); steps++; const v = await inView(sel); if (v === null) return false;
      if (!v) { manual++; log.push(what); await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await page.waitForTimeout(150); } return true; };
    const tapXY = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(120); };
    const tap = async (sel, what) => { if (!await need(sel, what || sel)) return false; const b = await page.locator(sel).first().boundingBox(); await tapXY(b.x + b.width / 2, b.y + b.height / 2); return true; };
    // Punkt im kleinen Chart (draw) bzw. drawS/PGS antippen: Bildschirmkoordinaten aus der App
    const tapPt = async (fn, arg, what) => { await settle(); steps++; let p = await page.evaluate(fn, arg);
      if (!await inView(null, p[1])) { manual++; log.push(what); await page.evaluate(y => window.scrollBy(0, y - innerHeight / 2), p[1]); await page.waitForTimeout(150); p = await page.evaluate(fn, arg); }
      await tapXY(p[0], p[1]); };
    const drawPt = ([i, R]) => { const s = document.querySelector('#view #svg'), b = s.getBoundingClientRect(), k = b.width / W, R0 = R || TUTCTX.data.R, lo = Math.min(...R0.pr), hi = Math.max(...R0.pr);
      return [b.left + (X0 + i * DX) * k, b.top + (44 + (hi - R0.pr[i]) / (hi - lo) * (H - 88)) * k]; };
    const start = async (fn, arg) => { await page.evaluate(fn, arg); await page.waitForTimeout(80); };
    const hintCheck = async (tag, want) => { const h = await page.evaluate(() => { const e = document.querySelector('#view .chart .chhint'); return e ? { t: e.textContent, on: e.classList.contains('on') } : null; });
      ok(!h, tag + ': Hinweis im Chart (entfällt seit 18.12.2026, die Anweisung über dem Chart ist vollständig)' + (h ? ' („' + h.t + '“)' : '')); return h; };
    const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, (dev + ' ' + n).replace(/[^\w]+/g, '_') + '.png') }); };
    const res = {};

    // ---- Muster erkennen – Schwer (normal, Marathon-Kopf); Tagesaufgabe läuft über dieselbe Funktion
    const recogRound = async (tag, mt) => {
      const D = await page.evaluate(mt => { const ks = Object.keys(PAT).filter(k => !PAT[k].noRecog && ZW.some(z => z.pats.includes(k) && z.pats.length > 1)), P = PAT[ks[Math.floor(Math.random() * ks.length)]];
        if (mt) { if (!document.querySelector('main > #ewmh')) document.querySelector('#view').insertAdjacentHTML('beforebegin', '<div class="ewmh" id="ewmh"><p class="kick">EW-MARATHON · KW 51</p><h2>Muster erkennen</h2><div class="ewmbars"><i class="cur"></i><i></i><i></i><i></i></div><div class="ewmrow"><span>Muster erkennen · Schwer</span><span>Runde 1 / 5</span></div><p class="ewmsum">Punkte gesamt <b>0</b></p></div>');
          const R = makeRound(P, null); window.MTD = { P, R, tries: 0, tips: 0, save() {}, mt: { tryR() {} } }; recogHard(MTD); } else recogHard(null, null, P.key);
        return { k: P.key }; }, mt);
      await shot(tag + ' Start');
      const h = await hintCheck(tag + ' Start', true); if (h) ok(/Zählweise/.test(h.t), tag + ': Hinweistext „' + h.t + '“');
      const zi = await page.evaluate(k => ZW.findIndex(z => z.pats.includes(k)), D.k);
      await tap('[data-z="' + zi + '"]', 'Zählweise'); await hintCheck(tag + ' nach Zählweise', false);
      const piv = await page.evaluate(mt => (mt ? MTD.R : TUTCTX.data.R).piv, mt);
      for (const i of piv) await tapPt(drawPt, [i, mt ? await page.evaluate(() => MTD.R) : null], 'Punkt');
      await tap('#chk', 'Prüfen');
      const b = await page.evaluate(() => !!document.querySelector('[data-b]'));
      ok(b, tag + ': Musterfrage fehlt'); if (!b) return;
      await need('[data-b]', 'Welches Muster genau?'); await shot(tag + ' Musterfrage');
      await tap('[data-b="' + D.k + '"]', 'Muster wählen');
      const R = await page.evaluate(() => ({ fb: document.querySelector('#view #fb').innerText, gen: /Generiert wurde/.test(document.body.innerText),
        sp: (() => { const f = document.querySelector('#view #fb'), l = [...document.querySelectorAll('#view .kvsp')].filter(e => e.compareDocumentPosition(f) & 2).reduce((a, e) => a + e.offsetHeight, 0); return l; })() }));
      ok(/Muster richtig bestimmt: /.test(R.fb), tag + ': Ergebnis nennt das Muster nicht: ' + R.fb.slice(0, 120));
      ok(!R.gen, tag + ': Feld „Generiert wurde“ noch da');
      ok(R.sp < 2, tag + ': leerer Platz unter dem Ergebnis (' + R.sp + ' px)');
      await need('#view #fb', 'Ergebnis'); await shot(tag + ' Ergebnis');
      if (!mt) await tap('#nxt', 'Nächster Chart');
    };
    // ---- Fehler finden (Leicht, Schwer, Marathon-Einstellung)
    const findRound = async (tag, lvl, mt) => {
      await start(([lvl, mt]) => { FFMT = null; if (mt) { window.ewmFindEnd = () => {}; FFMT = { send: () => Promise.resolve({ ok: true }) }; findSub('imp', lvl); FFMT = null; } else findSub(['imp', 'zig', 'fe', 'dz'][Math.floor(Math.random() * 4)], lvl); }, [lvl, mt]);
      const F = await page.evaluate(() => ({ w: FFS.inv[0], id: FFS.id }));
      await need('#view .ffw', 'Welche Welle?');
      await tap('[data-w="' + F.w + '"]', 'Welle');
      if (lvl === 'leicht') { await tap('[data-r="' + F.id + '"]', 'Regel'); await tap('#go', 'Auswerten'); }
      else { await need('#fft', 'Textfeld'); await page.fill('#fft', 'Welle ist falsch'); await page.waitForTimeout(100); await tap(await page.$('#fftgo:visible') ? '#fftgo' : '#go', 'Auswerten'); await page.waitForTimeout(300); }
      await need('#view #fb', 'Ergebnis');
      if (!mt && await page.$('#ffn')) await tap('#ffn', 'Lag daneben');
      if (!mt) await tap('#nxt', 'Nächster Chart');
    };
    const countRound = async tag => {
      await hintCheck(tag + ' Start', true);
      const piv = await page.evaluate(() => TUTCTX.data.R.piv);
      for (const i of piv) await tapPt(drawPt, [i, null], 'Punkt');
      await hintCheck(tag + ' nach Punkt', false);
      await tap('#chk', 'Prüfen'); await need('#view #fb', 'Ergebnis');
      if (await page.$('#nxt')) await tap('#nxt', 'Nächster Chart');
    };
    const recogNRound = async tag => {
      await hintCheck(tag + ' Start', true);
      const k = await page.evaluate(() => TUTCTX.data.P.key);
      await tap('[data-k="' + k + '"]', 'Muster'); await tap('#go', 'Antworten'); await need('#view #fb', 'Ergebnis'); await tap('#nxt', 'Nächster Chart');
    };
    const subRound = async tag => {
      await hintCheck(tag + ' Start', true);
      for (let guard = 0; guard < 12; guard++) {
        const S = await page.evaluate(() => { const d = TUTCTX.data, m = d.m, g = d.stages[m.s]; return { s: m.s, ns: d.stages.length, truth: g.truth.slice(), w: !!g.w }; });
        for (const i of S.truth) await tapPt(i => { const s = document.querySelector('#svg'), b = s.getBoundingClientRect(), k = b.width / W, R = TUTCTX.data.R; return [b.left + SUBG.X(i) * k, b.top + SUBG.Y(R.pr[i]) * k]; }, i, 'Punkt');
        await tap('#chk', 'Prüfen'); await need('#view #fb', 'Ergebnis');
        if (await page.$('#nxt')) { const t = await page.$eval('#nxt', e => e.textContent); await tap('#nxt', t); if (/Nächster Chart/.test(t)) break; } else break;
      }
    };
    const blitzRound = async (tag, n) => {
      for (let i = 0; i < n; i++) {
        await page.waitForSelector('[data-bz]', { timeout: 15000 }); const k = await page.evaluate(() => FBREG && FBREG.k);
        await tap('[data-bz="' + k + '"]', 'Antwort'); if (await page.$('#bzn')) await tap('#bzn', 'Weiter');
      }
    };
    const prognRound = async tag => {
      await hintCheck(tag + ' Start', true);
      for (const w of await page.evaluate(() => PGS.truth())) {
        await tap('[data-ch="' + w.kind + '"]', 'Zählweise');
        for (const q of w.pts) await tapPt(([t, p]) => { const S = PGS, r = document.querySelector('#svg').getBoundingClientRect(); if (r.left + S.X(t) > r.right - 20 || r.left + S.X(t) < r.left + 20) { const sy = scrollY; S.show(t, p); window.scrollTo(0, sy); } return [r.left + S.X(t), r.top + S.Y(p)]; }, [q.t, q.p], 'Punkt');
      }
      await tap('#chk', 'Prüfen'); await need('#view #fb', 'Ergebnis'); await tap('#nxt', 'Nächster Chart');
    };
    const prognSRound = async tag => {
      await hintCheck(tag + ' Start', true);
      const z = await page.evaluate(() => Object.keys(PGZL).find(x => PAT[PGZL[x]].labels.join() === PGS.P.labels.join()));
      await tap('[data-fz="' + z + '"]', 'Zählweise');
      const L = await page.evaluate(() => PGS.R.mp.slice(0, PGS.cut + 2).map(t => [t, PGS.R.pr[t]]));
      for (const q of L) await tapPt(([t, p]) => { const S = PGS, r = document.querySelector('#svg').getBoundingClientRect(), x = r.left + S.X(t), y = r.top + S.Y(p); if (x < r.left + 30 || x > r.right - 30 || y < r.top + 60 || y > r.bottom - 40) { const sy = scrollY; S.show(t, p); window.scrollTo(0, sy); } return [r.left + S.X(t), r.top + S.Y(p)]; }, q, 'Punkt');
      if (await page.$('#fchk:not([disabled])')) { await tap('#fchk', 'Prüfen'); await need('#view #fb', 'Ergebnis'); if (await page.$('#nxt')) await tap('#nxt', 'Nächster Chart'); }
    };

    for (const M of MODI) {
      manual = 0; steps = 0; log = [];
      await page.evaluate(() => { window.scrollTo(0, 0); const h = document.querySelector('main > #ewmh'); if (h) h.remove(); if (typeof LSU !== 'undefined' && LSU) lsuStop(); });
      try {
        if (M === 'recog-schwer') { await recogRound(M + ' 1', false); await page.waitForTimeout(200); await recogRound(M + ' 2', false); }
        if (M === 'recog-mt') { await recogRound(M + ' 1', true); await recogRound(M + ' 2', true); }
        if (M === 'recog') { await start(() => recogNormal()); await recogNRound(M + ' 1'); await recogNRound(M + ' 2'); }
        if (M === 'count') { await start(() => count(PAT.imp)); await countRound(M + ' 1'); await countRound(M + ' 2'); }
        if (M === 'sub') { await start(() => sub('imp')); await subRound(M + ' 1'); }
        if (M === 'find') { await findRound(M + ' 1', 'leicht'); await findRound(M + ' 2', 'leicht'); }
        if (M === 'find-schwer') { await findRound(M + ' 1', 'schwer'); }
        if (M === 'find-mt') { await findRound(M + ' 1', 'schwer', true); }
        if (M === 'blitz') { await start(() => blitz('all', 'leicht')); await blitzRound(M, 3); }
        if (M === 'progn') { await start(() => progn(undefined, 'leicht')); await prognRound(M + ' 1'); await prognRound(M + ' 2'); }
        if (M === 'progn-schwer') { await start(() => progn(undefined, 'schwer')); await prognSRound(M + ' 1'); }
        if (M === 'gezielt') { // „Gezielt üben“: Serie aus Lernstand, Runden je nach Modus
          await start(() => { lsuStart('zig'); });
          for (let r = 0; r < 3; r++) { const m = await page.evaluate(() => FB && FB.m); await page.waitForTimeout(200);
            if (m === 'count') await countRound(M + ' count'); else if (m === 'recog') await recogNRound(M + ' recog'); else if (m === 'recog-schwer') { const zi = await page.evaluate(() => ZW.findIndex(z => z.pats.includes(TUTCTX.data.P.key))); await tap('[data-z="' + zi + '"]', 'Zählweise'); const piv = await page.evaluate(() => TUTCTX.data.R.piv); for (const i of piv) await tapPt(drawPt, [i, null], 'Punkt'); await tap('#chk', 'Prüfen'); if (await page.$('[data-b]')) { await need('[data-b]', 'Musterfrage'); await tap('[data-b="' + (await page.evaluate(() => TUTCTX.data.P.key)) + '"]', 'Muster'); } await need('#view #fb', 'Ergebnis'); if (await page.$('#nxt')) await tap('#nxt', 'Weiter'); }
            else if (m === 'find' || m === 'find-schwer') { const F = await page.evaluate(() => ({ w: FFS.inv[0], id: FFS.id, h: FFS.hard })); await need('#view .ffw', 'Welche Welle?'); await tap('[data-w="' + F.w + '"]', 'Welle'); if (!F.h) { await tap('[data-r="' + F.id + '"]', 'Regel'); await tap('#go', 'Auswerten'); } else { await page.fill('#fft', 'x falsch'); await tap(await page.$('#fftgo:visible') ? '#fftgo' : '#go', 'Auswerten'); if (await page.$('#ffn')) await tap('#ffn', 'Lag daneben'); } await need('#view #fb', 'Ergebnis'); if (await page.$('#nxt')) await tap('#nxt', 'Weiter'); }
            else if (m === 'sub') await subRound(M + ' sub'); else if (m === 'progn') await prognRound(M + ' progn'); else break; }
        }
      } catch (e) { ok(false, dev + ' ' + M + ': Abbruch ' + e.message.split('\n')[0]); }
      table.push([dev, M, steps, manual, log.join(', ')]);
      ok(manual <= (dev === 'PC' ? 0 : 1), dev + ' ' + M + ': ' + manual + '× selbst scrollen (' + log.join(', ') + ')');
    }

    // ---- Wischen auf dem Chart (Handy): senkrecht scrollt die Seite und setzt keinen Punkt; Punkt ziehen scrollt nicht
    if (touch) {
      const drag = async (pts, hold) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts[0] });
        for (let i = 1; i < pts.length; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts[i] }); await page.waitForTimeout(16); }
        if (hold) await page.waitForTimeout(hold); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(500); };
      const line = (x0, y0, x1, y1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, id: 1 }]);
      await page.evaluate(() => { const h = document.querySelector('main > #ewmh'); if (h) h.remove(); recogHard(); window.scrollTo(0, 0); }); await page.waitForTimeout(800);
      await tap('[data-z="0"]', 'Zählweise'); await page.evaluate(() => { const c = document.querySelector('#view .chart'); window.scrollTo(0, scrollY + c.getBoundingClientRect().top - 120); }); await page.waitForTimeout(300);
      let a = await page.evaluate(() => ({ sy: scrollY, n: TUTCTX.data.m.sel.length })), c = await page.evaluate(() => { const r = document.querySelector('#svg').getBoundingClientRect(); return { x: r.left + r.width * .5, y: r.top + r.height * .7 }; });
      await drag(line(c.x, c.y, c.x + 4, c.y - 160));
      let b = await page.evaluate(() => ({ sy: scrollY, n: TUTCTX.data.m.sel.length }));
      ok(b.sy - a.sy > 60, dev + ': senkrecht wischen auf dem Chart scrollt die Seite nicht (' + a.sy + ' → ' + b.sy + ')');
      ok(b.n === a.n, dev + ': Wischen auf dem Chart hat einen Punkt gesetzt');
      await page.evaluate(() => { const c = document.querySelector('#view .chart'); window.scrollTo(0, scrollY + c.getBoundingClientRect().top - 60); }); await page.waitForTimeout(200);
      const p0 = await page.evaluate(([i]) => { const s = document.querySelector('#view #svg'), b = s.getBoundingClientRect(), k = b.width / W; return [b.left + (X0 + i * DX) * k, b.top + b.height * .5]; }, [10]);
      await tapXY(p0[0], p0[1]); await page.waitForTimeout(300);
      a = await page.evaluate(() => ({ sy: scrollY, sel: TUTCTX.data.m.sel.slice() }));
      ok(a.sel.length === 1 && a.sel[0] === 10, dev + ': kurzer Tipp setzt keinen Punkt an der Stelle (' + a.sel + ')');
      const pp = await page.evaluate(() => { const s = document.querySelector('#view #svg'), b = s.getBoundingClientRect(), k = b.width / W; return [b.left + (X0 + 10 * DX) * k, b.top + b.height * .5, DX * k]; });
      await drag(line(pp[0], pp[1], pp[0] + 6 * pp[2], pp[1] - 40, 10), 150);
      b = await page.evaluate(() => ({ sy: scrollY, sel: TUTCTX.data.m.sel.slice() }));
      ok(Math.abs(b.sy - a.sy) < 2, dev + ': Punkt ziehen scrollt die Seite (' + a.sy + ' → ' + b.sy + ')');
      ok(b.sel[0] >= 14, dev + ': Punkt ziehen hat den Punkt nicht verschoben (' + a.sel + ' → ' + b.sel + ')');
      // „Wie geht es weiter?“: senkrecht scrollt, waagerecht verschiebt, zwei Finger zoomen
      await page.evaluate(() => { progn(undefined, 'leicht'); }); await page.waitForTimeout(900);
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300); // oben: die Seite hat Platz zum Scrollen
      const g = () => page.evaluate(() => { const r = document.querySelector('#svg').getBoundingClientRect(); return { sy: scrollY, x: PGS.X(PGS.R.mp[1]), w: PGS.X(PGS.R.mp[2]) - PGS.X(PGS.R.mp[1]), cx: r.left + r.width * .4, cy: r.top + r.height * .45 }; });
      a = await g(); await drag(line(a.cx, a.cy, a.cx + 3, a.cy - 150)); b = await g();
      ok(b.sy - a.sy > 60 && Math.abs(b.x - a.x) < 3, dev + ': Prognose senkrecht wischen: Seite ' + a.sy + ' → ' + b.sy + ', Chart ' + a.x.toFixed(0) + ' → ' + b.x.toFixed(0));
      a = await g(); await drag(line(a.cx, a.cy, a.cx - 120, a.cy + 4)); b = await g();
      ok(Math.abs(b.sy - a.sy) < 2 && a.x - b.x > 60, dev + ': Prognose waagerecht verschiebt nicht (Chart ' + a.x.toFixed(0) + ' → ' + b.x.toFixed(0) + ', Seite ' + a.sy + ' → ' + b.sy + ')');
      a = await g(); { const s = [], n = 12; for (let i = 0; i <= n; i++) s.push([{ x: a.cx - 30 - 50 * i / n, y: a.cy, id: 1 }, { x: a.cx + 30 + 50 * i / n, y: a.cy + 2, id: 2 }]); await drag(s, 50); } b = await g();
      ok(b.w > a.w * 1.4 && Math.abs(b.sy - a.sy) < 2, dev + ': Prognose zwei Finger zoomen nicht (Abstand ' + a.w.toFixed(0) + ' → ' + b.w.toFixed(0) + ', Seite ' + a.sy + ' → ' + b.sy + ')');
      // Schwer: Punkt senkrecht ziehen (der Chart wird dabei neu gezeichnet, das berührte Element hängt ab) scrollt die Seite nicht
      await page.evaluate(() => { progn('imp', 'schwer'); PGS.setTf(24); document.querySelector('[data-fz="N"]').click(); }); await page.waitForTimeout(900);
      const pq = () => page.evaluate(() => { const S = PGS, r = document.querySelector('#svg').getBoundingClientRect(), q = S.FR().pts.find(x => x.i === 1); return { sy: scrollY, q: q && [q.t, q.p], x: q && r.left + S.X(q.t), y: q && r.top + S.Y(q.p) }; });
      for (const t of await page.evaluate(() => PGS.R.mp.slice(0, 3))) { const p = await page.evaluate(t => { const S = PGS; S.show(t, S.R.pr[t]); document.querySelector('#pgc').scrollIntoView({ block: 'center' }); const r = document.querySelector('#svg').getBoundingClientRect(); return [r.left + S.X(t), r.top + S.Y(S.R.pr[t])]; }, t); await tapXY(p[0], p[1]); await page.waitForTimeout(400); }
      await page.evaluate(() => document.querySelector('[data-md="sel"]').click()); await page.waitForTimeout(400);
      a = await pq(); if (a.q) { await drag(line(a.x, a.y, a.x + 15, a.y + 130, 10), 100); b = await pq();
        ok(Math.abs(b.sy - a.sy) < 2 && (b.q[0] !== a.q[0] || b.q[1] !== a.q[1]), dev + ': Schwer: Punkt senkrecht ziehen (Seite ' + a.sy + ' → ' + b.sy + ', Punkt ' + a.q + ' → ' + b.q + ')'); }
      else ok(false, dev + ': Schwer: kein Punkt zum Ziehen gesetzt');
      // nicht gegen den Nutzer: eigenes Scrollen kurz vor einem neuen Schritt (Rückmeldung per Zeitgeber) → kein Sprung
      await page.evaluate(() => { recogHard(); window.scrollTo(0, 0); }); await page.waitForTimeout(900);
      await page.mouse.wheel(0, 0); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 200, id: 3 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 150, id: 3 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(400); a = await page.evaluate(() => scrollY); await page.evaluate(() => { const v = document.querySelector('#view'); v.insertAdjacentHTML('beforeend', '<div class="card" id="fb"><p class="bad">Test</p></div>'); }); await page.waitForTimeout(800);
      b = await page.evaluate(() => scrollY); ok(Math.abs(b - a) < 2, dev + ': Schritt-Fokus scrollt gegen den Nutzer (' + a + ' → ' + b + ', letzte Geste vor ' + (await page.evaluate(() => Math.round(performance.now() - STEP.u))) + ' ms)');
    }
    ok(!errs.length, dev + ': Konsolenfehler ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // ---- reduzierte Bewegung: der Schritt-Fokus springt sofort
  { const ctx = await browser.newContext({ ...DEV[1][1], reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    await page.evaluate(() => { document.querySelector('#view').insertAdjacentHTML('beforebegin', '<div id="ewmh" style="height:300px"></div>'); window.scrollTo(0, 0); recogHard(); });
    const ys = []; for (let i = 0; i < 6; i++) { await page.waitForTimeout(40); ys.push(await page.evaluate(() => scrollY)); }
    ok(ys[ys.length - 1] > 50, 'reduzierte Bewegung: kein Schritt-Fokus (' + ys + ')');
    const mids = ys.filter(y => y > 0 && y < ys[ys.length - 1] - 2); ok(!mids.length, 'reduzierte Bewegung: gleitet statt zu springen (' + ys + ')');
    await ctx.close(); }
  console.log('\nGerät       Modus          Schritte  selbst scrollen');
  table.forEach(r => console.log(r[0].padEnd(11), r[1].padEnd(14), String(r[2]).padStart(8), String(r[3]).padStart(10), r[4] ? '  (' + r[4] + ')' : ''));
  await browser.close(); server.close();
  console.log('\n' + checks + ' Prüfungen, ' + (bad ? bad + ' Fehler' : 'alles in Ordnung') + ', ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
