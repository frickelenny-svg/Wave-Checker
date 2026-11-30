// Test Feedback-Knopf, Tally-Fenster, Hidden fields und Entwickler-Adresse ?chart= (30.11.2026, Lenny). Handy (Touch) und PC (Maus).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/feedback.js        ECHT=1: zusätzlich ein echter Testeintrag an Tally
// Prüft je Gerät und Bildschirm (Startseite, Lernbereich, alle Modi): Knopf sichtbar, verdeckt weder Chart noch untere Leiste, echter Tipp
// öffnet das Fenster (Handy: ganzer Bildschirm), iframe tally.so/embed/7XxG1A mit modus/chart/geraet/version, nichts Persönliches,
// Tally erst nach dem Tipp angefragt, Schließen (Knopf, Esc, Hintergrund) → gleiche Stelle, gleicher Bildschirm, Spielstand unverändert.
// ?chart=: Runde mit Punkten nachbauen (Chart gleich, Punkte gleich) für count, recog-schwer, daily, sub, find, find-schwer, blitz, progn Leicht/Schwer.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8815, BASE = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }],
  ['PC', { viewport: { width: 1280, height: 900 } }]];
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
// Bildschirme: [Name, Aufruf, erwarteter Modus (Anfang)]
const SCR = [['Startseite', 'home()', 'Startseite'], ['Lernbereich', 'learn()', 'Lernbereich'],
  ['count', 'count(PAT.imp)', 'Chart durchzählen'], ['find', "findSub('zig','leicht')", 'Fehler finden · Leicht'], ['find-schwer', "findSub('imp','schwer')", 'Fehler finden · Schwer'],
  ['recog', 'recogNormal()', 'Muster erkennen · Normal'], ['recog-schwer', 'recogHard()', 'Muster erkennen · Schwer'], ['daily', 'daily()', 'Tagesaufgabe'],
  ['sub', "sub('imp')", 'Subwellen zählen'], ['blitz', "blitz({id:'easy',name:'Einsteiger',keys:['imp','zig']},'leicht')", 'Blitz-Erkennen · Leicht'],
  ['progn', "progn(null,'leicht')", 'Wie geht es weiter? · Leicht'], ['progn-schwer', "progn(null,'schwer')", 'Wie geht es weiter? · Schwer'],
  ['quiz', "quizStart('Impuls',true)", 'Quiz']];
const inter = (a, b) => a && b && a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;

(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now();
  for (const [name, opt] of DEV) {
    console.log(name); const touch = !!opt.hasTouch;
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), req = [], errs = [];
    await ctx.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); });
    await ctx.route('https://tally.so/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>Tally-Attrappe</title><p>Formular</p>' }));
    page.on('request', r => req.push(r.url())); page.on('pageerror', e => errs.push(String(e)));
    const tap = async loc => { await loc.scrollIntoViewIfNeeded(); if (touch) await loc.tap(); else await loc.click(); await page.waitForTimeout(120); };
    await page.goto(BASE + '/'); await page.waitForLoadState('networkidle');
    ok(!req.some(u => u.includes('tally.so')), 'Tally schon beim Laden angefragt');
    for (const [key, call, want] of SCR) {
      await page.evaluate(c => { window.scrollTo(0, 0); eval(c); }, call);
      await page.waitForTimeout(key === 'quiz' || key === 'Lernbereich' || key === 'find-schwer' ? 900 : 300);
      await page.evaluate(() => { const e = document.querySelector('.tutbtn.pulse'); if (e) e.classList.remove('pulse'); });
      // eine Stelle tiefer scrollen (zurück an dieselbe Stelle?)
      await page.evaluate(() => window.scrollTo(0, Math.min(120, document.documentElement.scrollHeight - innerHeight)));
      const y0 = await page.evaluate(() => scrollY);
      const btn = page.locator('#fbk');
      ok(await btn.isVisible(), key + ': Knopf nicht sichtbar');
      const bb = await btn.boundingBox(), cov = await page.evaluate(() => [...document.querySelectorAll('#view .chart, #view #pgc, .dock')].map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; }));
      ok(!cov.some(r => inter({ ...bb, y: bb.y + y0 }, r)), key + ': Knopf verdeckt Chart oder Leiste');
      const before = await page.evaluate(() => { window.__el = document.querySelector('#view').firstElementChild; const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } return JSON.stringify([st, ls]); });
      await btn.scrollIntoViewIfNeeded(); const y1 = await page.evaluate(() => scrollY); // der Knopf steht oben in der Kopfzeile
      await tap(btn); await page.locator('.fbo iframe').waitFor();
      const d = await page.evaluate(() => FBO.data), src = await page.locator('.fbo iframe').getAttribute('src'), u = new URL(src);
      ok(u.origin + u.pathname === 'https://tally.so/embed/7XxG1A', key + ': falsches Formular ' + src);
      ok(['modus', 'chart', 'geraet', 'version'].every(k => u.searchParams.get(k) === d[k]), key + ': Hidden fields nicht in der Adresse');
      ok(d.modus.startsWith(want), key + ': modus „' + d.modus + '“ statt „' + want + '“');
      ok(d.geraet.startsWith(touch ? 'Handy' : 'PC') && /px breit/.test(d.geraet) && /(Safari|Chrome|Edge)/.test(d.geraet), key + ': geraet „' + d.geraet + '“');
      ok(/^Veröffentlicht \d{4}-\d\d-\d\d \d\d:\d\d UTC$/.test(d.version), key + ': version „' + d.version + '“');
      const game = !['Startseite', 'Lernbereich'].includes(key);
      ok(game ? /Code: [A-Za-z0-9_-]{20,}/.test(d.chart) && (key === 'quiz' || /Muster: /.test(d.chart)) && (key === 'daily' || key === 'quiz' || /Seed: /.test(d.chart)) : d.chart === '', key + ': chart „' + d.chart.slice(0, 120) + '“');
      ok(!/Mozilla|localStorage|commAuth|@/.test(JSON.stringify(d)), key + ': Persönliches oder User-Agent in den Daten');
      if (touch) { const r = await page.locator('.fbo-in').boundingBox(); ok(r.x === 0 && r.y === 0 && Math.abs(r.width - 390) < 1 && Math.abs(r.height - 844) < 1, key + ': am Handy nicht Vollbild ' + JSON.stringify(r)); }
      else { const r = await page.locator('.fbo-in').boundingBox(); ok(r.width <= 640 && r.height < 900, key + ': am PC kein Fenster'); }
      // schließen: abwechselnd Knopf, Esc, Hintergrund
      const how = SCR.findIndex(s => s[0] === key) % (touch ? 2 : 3); // Handy: Vollbild, kein Hintergrund zum Antippen
      if (how === 0) await tap(page.locator('.fbx')); else if (how === 1) await page.keyboard.press('Escape'); else await page.mouse.click(3, 3);
      await page.waitForTimeout(120);
      ok(!(await page.locator('.fbo').count()), key + ': Fenster nicht geschlossen (' + ['Knopf', 'Esc', 'Hintergrund'][how] + ')');
      const after = await page.evaluate(() => [window.__el === document.querySelector('#view').firstElementChild, scrollY, (() => { const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } return JSON.stringify([st, ls]); })()]);
      ok(after[0], key + ': Bildschirm nach dem Schließen neu aufgebaut');
      ok(Math.abs(after[1] - y1) < 2, key + ': nicht an derselben Stelle (' + y1 + ' → ' + after[1] + ')');
      ok(after[2] === before, key + ': Spielstand verändert');
    }
    ok(req.some(u => u.includes('tally.so/embed/7XxG1A')), 'iframe nie geladen');
    ok(!errs.length, 'Fehler in der Konsole: ' + errs.slice(0, 3).join(' | '));

    // ?chart=: nachbauen mit Punkten
    const RE = [['count', 'count(PAT.dz)', () => FBREG.set([R0().piv[0], R0().piv[1], R0().piv[2]])],
      ['recog-schwer', 'recogHard()', () => FBREG.set({ z: 0, sel: [R0().piv[0], R0().piv[1]] })],
      ['daily', 'daily()', () => {}], ['sub', "sub('zig')", () => FBREG.set({ s: 0, sel: [R0().mp[0], R0().mp[1]], fixed: [] })],
      ['find', "findSub('imp','leicht')", () => FBREG.set({ w: '3', r: null })], ['find-schwer', "findSub('fr','schwer')", () => FBREG.set({ w: 'B', r: null })],
      ['blitz', "blitz({id:'easy',name:'Einsteiger',keys:['imp','zig','fr']},'leicht')", () => {}],
      ['progn', "progn('imp','leicht')", () => {}], ['progn-schwer', "progn('zig','schwer')", () => { PGS.setTf(4); const R = PGS.R; PGS.fadd('N', 0, R.mp[0], R.c[R.mp[0]]); PGS.fadd('N', 1, R.mp[1], R.c[R.mp[1]]); PGS.fadd('N', 2, R.mp[2], R.c[R.mp[2]]); }]];
    for (const [key, call, setup] of RE) {
      await page.goto(BASE + '/?x=' + key); await page.waitForLoadState('networkidle');
      await page.evaluate(c => { window.R0 = () => TUTCTX.data.R || PGS.R; eval(c); }, call); await page.waitForTimeout(key.startsWith('find-schwer') ? 900 : 300);
      await page.evaluate(`(${setup})()`); await page.waitForTimeout(200);
      const snap = () => ({ st: FBREG && FBREG.get ? JSON.stringify(FBREG.get()) : null, line: (document.querySelector('#view svg polyline') || {}).getAttribute ? document.querySelector('#view svg polyline').getAttribute('points') : null,
        pg: typeof PGS !== 'undefined' && PGS && document.querySelector('#pgc') ? JSON.stringify([PGS.R.c, PGS.cut]) : null, m: FB.m, k: FBREG && FBREG.k });
      const a = await page.evaluate(snap), code = (await page.evaluate(() => fbData().chart)).split('Code: ')[1];
      ok(!!code, key + ': kein Code');
      const p2 = await ctx.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(String(e)));
      await p2.goto(BASE + '/?chart=' + code); await p2.waitForLoadState('networkidle'); await p2.waitForTimeout(key.startsWith('find-schwer') ? 900 : 400);
      const b = await p2.evaluate(snap);
      ok(b.k === a.k, key + ': anderes Muster ' + a.k + ' / ' + b.k);
      ok(b.line === a.line, key + ': Chart nicht gleich');
      ok(b.pg === a.pg, key + ': Kursdaten nicht gleich');
      if (key !== 'blitz' && key !== 'daily') ok(b.st === a.st, key + ': Punkte nicht gleich\n    ' + a.st + '\n    ' + b.st);
      ok(!e2.length, key + ': Fehler beim Nachbauen ' + e2.join(' | '));
      await p2.close();
    }
    await ctx.close();
  }
  // Echter Testeintrag (nur mit ECHT=1): Formular von tally.so im Fenster, Hidden fields in der Anfrage
  if (process.env.ECHT) {
    console.log('Tally echt');
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), posts = [], EB = process.env.ECHT_URL || BASE;
    await ctx.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    page.on('request', r => { if (r.method() === 'POST' && /tally\.so/.test(r.url())) posts.push(r.postData() || ''); });
    await page.goto(EB + '/'); await page.evaluate(() => count(PAT.imp)); await page.waitForTimeout(300);
    await page.locator('#fbk').click(); const fr = page.frameLocator('.fbo iframe');
    // erst tippen, wenn Tally fertig geladen ist (Tally.FormLoaded), und wie ein Mensch tippen: sonst schickt der Klick das rohe Formular ab und es lädt neu
    await page.evaluate(() => new Promise(r => { const f = e => { if (e.origin === 'https://tally.so' && /FormLoaded/.test(String(e.data))) { removeEventListener('message', f); r(); } }; addEventListener('message', f); setTimeout(r, 20000); }));
    await page.waitForTimeout(1500); await fr.locator('textarea').first().click();
    await fr.locator('textarea').first().pressSequentially('Testeintrag: automatischer Test des Feedback-Knopfs (Claude), bitte löschen.');
    await fr.locator('button[type=submit]').first().click();
    for (let i = 0; i < 40 && !(await page.evaluate(() => FBO && FBO.sent)); i++) await page.waitForTimeout(250);
    ok(await page.evaluate(() => FBO && FBO.sent), 'Tally meldet kein Absenden');
    const d = await page.evaluate(() => FBO.data), body = posts.join('\n');
    ok(['Chart durchzählen', 'Code: ', 'PC', 'Veröffentlicht'].every(t => body.includes(t)), 'Hidden fields nicht in der gesendeten Anfrage');
    console.log('  gesendet: modus=' + d.modus + ' | geraet=' + d.geraet + ' | version=' + d.version + ' | chart=' + d.chart.slice(0, 90) + '…');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
