// Test „Fehler finden: Schritt-Button“ (15.12.2026, Lenny, Nutzer-Feedback Handy: man wusste nicht, was zu tun ist; Wellen-Auswahl und Textfeld lagen
// unter dem sichtbaren Bereich). Handy 390 × 844 und 390 × 667 (Touch) und PC (Maus), Leicht, Schwer, Gezielt üben und Marathon-Einstellung:
// - Kopf: „Fehler finden · Schwer/Leicht“ ohne Muster, Chip „Gezählt als …“, Aufgabe ein Satz; „Gezielt üben“ einzeilig mit „Beenden“
// - ohne Scrollen sichtbar: Schritt 1 „1 · Welche Welle?“ samt Wellen-Knöpfen (blau umrandet) und der Hauptknopf „Welle wählen ↓“; nichts überlappt
// - Tipp auf ein Label im Chart (echter Tipp; auch neben dem Kreis innerhalb der 44-px-Fläche) wählt die Welle: Knopf unten synchron, Welle blau, Label gefüllt
// - Hauptknopf: „Fehler beschreiben ↓“ (Fokus im Textfeld) bzw. „Regel wählen ↓“, dann „Auswerten“; danach nur „Nächster Chart“, „Ich weiß nicht“ weg
// - Englisch: dieselben Texte übersetzt
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/fehler-schritte.js   (SHOTS=Ordner für Bildschirmfotos)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { leisteCheck } = require('./leiste');
const ROOT = path.resolve(__dirname, '..'), PORT = 8853, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy 844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['Handy 667', { viewport: { width: 390, height: 667 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// Fälle: Stufe, Muster, Art (normal, gezielt = Serie „Gezielt üben“, mt = Marathon-Einstellung)
const FAELLE = [['leicht', 'imp', 'normal'], ['schwer', 'zig', 'normal'], ['schwer', 'dz', 'normal'], ['leicht', 'fe', 'normal'], ['schwer', 'imp', 'gezielt'], ['leicht', 'zig', 'gezielt'], ['schwer', 'trk', 'mt']];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  for (const [dev, opt] of DEV) for (const lang of dev === 'Handy 667' ? ['de', 'en'] : ['de']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch, en = lang === 'en';
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
      localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ find: 1, 'find-schwer': 1, count: 1, recog: 1, 'recog-schwer': 1, sub: 1, progn: 1, 'progn-schwer': 1 })); });
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForSelector('#view');
    const tapXY = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); const b = await l.boundingBox(); await tapXY(b.x + b.width / 2, b.y + b.height / 2); };
    for (const [lvl, key, art] of FAELLE) {
      const tag = dev + ' ' + lang + ' · ' + lvl + ' ' + key + ' ' + art;
      try {
        await page.evaluate(([lvl, key, art]) => { lsuStop && LSU && lsuStop(); FFMT = null; FFS = null; localStorage.setItem('waveChecker.findLvl', lvl);
          if (art === 'gezielt') { lsuStart(key); LSU.i = 1; lsuRound(); } // Runde 2 der Serie = Fehler finden
          else if (art === 'mt') { FFMT = { send: () => Promise.resolve({ ok: true }) }; findSub(key, lvl); FFMT = null; } else findSub(key, lvl);
          window.scrollTo(0, 0); }, [lvl, key, art]);
        await page.waitForTimeout(450);
        if (art === 'gezielt' && !(await page.evaluate(() => FB.m && FB.m.startsWith('find')))) { console.log('  (übersprungen: Serie ohne Fehler finden) ' + tag); continue; }
        const lv = await page.evaluate(() => FFS.hard ? 'schwer' : 'leicht');
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, (tag + ' 1').replace(/[^\w]+/g, '_') + '.png') });
        // 1) Kopf und erster Schritt ohne Scrollen
        const A = await page.evaluate(() => { const r = e => e && e.getBoundingClientRect(), q = s => document.querySelector(s), vh = innerHeight, dk = r(q('#view .dock'));
          const s1 = q('#view .ffw'), wb = [...s1.querySelectorAll('[data-w]')].map(r), go = q('#go');
          const els = ['#lsub:not([hidden])', '#view > .kick', '#view .ffchip', '#view .fftask', '#view .chart', '#view .ffw', '#view .ffw2'].map(s => [s, r(q(s))]).filter(x => x[1] && x[1].height);
          const ov = []; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i][1], b = els[j][1]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1) ov.push(els[i][0] + '/' + els[j][0]); }
          const C = [...document.querySelectorAll('#view .fwl .fwc')].map(r), cov = []; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i], b = C[j]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0) cov.push(i + '/' + j); }
          const hi = r(q('#view .ffhint')); if (hi) C.forEach((a, i) => { if (Math.min(a.bottom, hi.bottom) - Math.max(a.top, hi.top) > 0 && Math.min(a.right, hi.right) - Math.max(a.left, hi.left) > 0) cov.push('Hinweis/' + i); });
          const lsub = q('#lsub:not([hidden])');
          return { kick: q('#view > .kick').textContent, task: q('#view .fftask').textContent, chip: !!q('#view .ffchip'), now: s1.classList.contains('now'), head: s1.querySelector('.ffsh').textContent.trim(),
            vis: Math.max(...wb.map(b => b.bottom)) <= dk.top + 1 && r(s1).top >= 0, go: go && go.textContent, goVis: !!go && r(go).bottom <= vh + 1 && r(go).height > 40,
            ov, cov, circ: C.map(b => Math.round(b.width)), hint: hi ? q('#view .ffhint').textContent : null, dk: !!q('#dk'),
            lsub: lsub ? { h: r(lsub).height, t: lsub.querySelector('.lsut').textContent, x: !!lsub.querySelector('#lsux') && r(lsub.querySelector('#lsux')).height > 0 } : null }; });
        ok(A.kick === (en ? (lv === 'schwer' ? 'Spot the error · Hard' : 'Spot the error · Easy') : (lv === 'schwer' ? 'Fehler finden · Schwer' : 'Fehler finden · Leicht')), tag + ': Kopfzeile „' + A.kick + '“');
        ok(A.task === (en ? 'Find the one rule violation: tap the wave (on the chart or below) and ' + (lv === 'schwer' ? 'describe the error.' : 'pick the rule.') : 'Finde den einen Regelverstoß: Tippe auf die Welle (im Chart oder unten) und ' + (lv === 'schwer' ? 'beschreibe den Fehler.' : 'wähle die Regel.')), tag + ': Aufgabe „' + A.task + '“'); // seit 18.12.2026 vollständig, kein Hinweis im Chart
        ok(A.chip, tag + ': Chip fehlt');
        ok(A.now && A.head === (en ? '1 · Which wave?' : '1 · Welche Welle?'), tag + ': Schritt 1 „' + A.head + '“ ' + (A.now ? '' : 'nicht hervorgehoben'));
        ok(A.vis, tag + ': Schritt 1 mit Wellen-Knöpfen nicht ohne Scrollen sichtbar');
        ok(A.goVis && A.go === (en ? 'Choose a wave ↓' : 'Welle wählen ↓'), tag + ': Hauptknopf „' + A.go + '“');
        ok(!A.ov.length, tag + ': überlappt ' + A.ov.join(', '));
        ok(!A.cov.length, tag + ': Labels im Chart überlappen ' + A.cov.join(', '));
        ok(A.circ.length && A.circ.every(w => w >= 20 && w <= 24), tag + ': Kreis-Labels ' + A.circ.join(','));
        ok(A.hint === null, tag + ': Hinweis im Chart „' + A.hint + '“ (entfällt seit 18.12.2026)');
        ok(A.dk, tag + ': „Ich weiß nicht“ fehlt vor dem Auswerten');
        if (art === 'gezielt') ok(A.lsub && A.lsub.h <= 50 && A.lsub.x && /^(Gezielt üben|Targeted practice) · .+ · \d\/\d$/.test(A.lsub.t), tag + ': Leiste Gezielt üben ' + JSON.stringify(A.lsub));
        if (art === 'mt') ok(/^(Überspringen|Skip)$/.test(await page.locator('#dk').innerText()), tag + ': Marathon „Überspringen“');
        // 2) Hauptknopf ohne Welle holt Schritt 1, Tipp aufs Label wählt die Welle (einmal neben dem Kreis, dann mittig)
        await tap('#go'); await page.waitForTimeout(300); ok(await page.evaluate(() => !document.querySelector('[data-w].on')), tag + ': „Welle wählen ↓“ hat etwas gewählt');
        const W = await page.evaluate(() => { const g = [...document.querySelectorAll('#view .fwl')], pick = g[Math.floor(g.length / 2)], o = g.find(x => x !== pick);
          o.scrollIntoView({ block: 'center' }); const b = o.querySelector('.fwc').getBoundingClientRect(), sv = o.closest('svg').getBoundingClientRect(), cx = b.left + b.width / 2, dx = cx < sv.left + sv.width / 2 ? 16 : -16;
          return { w: pick.dataset.fw, o: o.dataset.fw, ox: cx + dx, oy: b.top + b.height / 2 }; });
        await tapXY(W.ox, W.oy); // 16 px neben der Mitte (zur Chartmitte hin): außerhalb des sichtbaren Kreises, innerhalb der Tippfläche
        ok(await page.evaluate(w => !!document.querySelector('[data-w="' + w + '"].on'), W.o), tag + ': Tipp neben den Kreis von ' + W.o + ' wählt nichts');
        const pb = await page.evaluate(w => { const c = document.querySelector('#view .fwl[data-fw="' + w + '"] .fwc'); c.scrollIntoView({ block: 'center' }); const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, W.w);
        await tapXY(pb.x, pb.y);
        const B = await page.evaluate(w => ({ btn: !!document.querySelector('[data-w="' + w + '"].on') && document.querySelectorAll('[data-w].on').length === 1, lab: !!document.querySelector('#view .fwl.on[data-fw="' + w + '"]'),
          fill: (() => { const c = document.querySelector('#view .fwl.on .fwc'); return c && getComputedStyle(c).fill; })(), hl: !!document.querySelector('#view .ffhl'), go: document.querySelector('#go').textContent,
          s2: document.querySelector('#view .ffw2').classList.contains('now'), s1: document.querySelector('#view .ffw').classList.contains('now') }), W.w);
        ok(B.btn && B.lab && B.hl, tag + ': Welle ' + W.w + ' per Tipp im Chart: Knopf ' + B.btn + ', Label ' + B.lab + ', Hervorhebung ' + B.hl);
        ok(B.fill && !/255, 255, 255/.test(B.fill), tag + ': gewähltes Label nicht gefüllt (' + B.fill + ')');
        ok(B.s2 && !B.s1, tag + ': Schritt 2 nicht hervorgehoben');
        ok(B.go === (en ? (lv === 'schwer' ? 'Describe the error ↓' : 'Choose a rule ↓') : (lv === 'schwer' ? 'Fehler beschreiben ↓' : 'Regel wählen ↓')), tag + ': Hauptknopf nach der Welle „' + B.go + '“');
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, (tag + ' 2').replace(/[^\w]+/g, '_') + '.png') });
        // Welle über den Knopf unten wechseln: Chart folgt
        const w2 = await page.evaluate(w => FFS.P.waves.find(x => x !== w), W.w); await tap('[data-w="' + w2 + '"]');
        ok(await page.evaluate(w => !!document.querySelector('#view .fwl.on[data-fw="' + w + '"]') && document.querySelectorAll('#view .fwl.on').length === 1, w2), tag + ': Knopf unten → Chart nicht synchron');
        const wr = await page.evaluate(() => FFS.inv[0]); await tap('[data-w="' + wr + '"]');
        // 3) Schritt 2 über den Hauptknopf
        await tap('#go'); await page.waitForTimeout(700);
        if (lv === 'schwer') {
          const C = await page.evaluate(() => { const t = document.querySelector('#fft'), b = t.getBoundingClientRect(), v = window.visualViewport; return { f: document.activeElement === t, vis: b.top >= 0 && b.bottom <= (v ? v.height : innerHeight) + 1, dis: t.disabled }; });
          ok(C.f && !C.dis, tag + ': „Fehler beschreiben ↓“ setzt keinen Fokus ins Textfeld');
          ok(C.vis, tag + ': Textfeld nach „Fehler beschreiben ↓“ nicht im Bild');
          await page.keyboard.type('irgendwas falsch', { delay: 2 }); await page.waitForTimeout(200);
          const g = await page.evaluate(() => ({ go: document.querySelector('#go').textContent, fg: (b => b && b.getBoundingClientRect().height > 0 && !b.disabled)(document.querySelector('#fftgo')) }));
          ok(g.go === (en ? 'Evaluate' : 'Auswerten') && (!touch || g.fg), tag + ': nach dem Text „' + g.go + '“' + (touch ? ', Knopf unter dem Feld ' + g.fg : ''));
          if (art === 'mt') continue; // Auswerten im Marathon: tests/marathon.js
          await page.evaluate(() => { const o = FFT.check; FFT.check = () => ({ ok: true }); setTimeout(() => FFT.check = o, 50); });
          await tap(touch ? '#fftgo' : '#go');
        } else {
          ok(await page.evaluate(() => { const b = document.querySelector('#view .ffw2').getBoundingClientRect(); return b.top >= -1 && b.top < innerHeight - 100; }), tag + ': „Regel wählen ↓“ zeigt Schritt 2 nicht');
          const rid = await page.evaluate(() => FFS.id); await tap('[data-r="' + rid + '"]');
          ok(await page.evaluate(() => document.querySelector('#go').textContent) === (en ? 'Evaluate' : 'Auswerten'), tag + ': nach der Regel kein „Auswerten“');
          await tap('#go');
        }
        await page.waitForSelector('#nxt', { timeout: 6000 }); await page.waitForTimeout(600);
        const D = await page.evaluate(() => ({ dk: !!document.querySelector('#dk'), go: !!document.querySelector('#go'), hint: !!document.querySelector('#view .ffhint'), pk: document.querySelectorAll('#view .fwl').length }));
        ok(!D.dk && !D.go, tag + ': nach dem Auswerten noch „Ich weiß nicht“/„Auswerten“');
        ok(!D.hint && !D.pk, tag + ': nach dem Auswerten noch antippbare Labels bzw. Hinweis');
        const L = await leisteCheck(page, false); ok(!L.length, tag + ': Leiste ' + L.join('; '));
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, (tag + ' 3').replace(/[^\w]+/g, '_') + '.png') });
      } catch (e) { ok(false, tag + ': ' + e.message.split('\n')[0]); }
    }
    await page.evaluate(() => { if (window.LSU) lsuStop(); });
    ok(!errs.length, dev + ' ' + lang + ': Fehler in der Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'OK') + ' · ' + checks + ' Prüfungen · ' + Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(bad ? 1 : 0);
})();
