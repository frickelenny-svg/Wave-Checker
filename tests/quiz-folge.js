// Test Quiz-Typ „folge“ (Zahlen selbst eintippen, gb-20 Fibonacci-Folge; 19.12.2026, Lenny).
// Aufruf: NODE_PATH=… PWCH=msedge node tests/quiz-folge.js  (NUR=Handy|PC, SHOTS=Ordner)
// Handy 390 px (Touch) und PC (Maus), Deutsch und Englisch; die Frage wird direkt gestellt (auch solange sie noch nicht freigegeben ist):
//  - vorgegebene Zahlen + ein Eingabefeld je fehlender Zahl (Ziffern-Tastatur, mind. 16 px Schrift, mind. 44 px hoch, nichts zu breit)
//  - „Antworten“ erst, wenn alle Felder gefüllt sind; Buchstaben werden entfernt; Leerzeichen/Komma springen ins nächste Feld, Enter wertet aus
//  - richtig: „Richtig!“, alle Felder ✓, Punkte +QPTS; falsch: „Leider falsch.“, falsche Felder ✗, richtige ✓, Lösung genannt, Serie 0
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8836, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
const DE = JSON.parse(fs.readFileSync(path.join(ROOT, 'quiz/fragen.json'), 'utf8')), EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'quiz/fragen.en.json'), 'utf8'));
const FO = DE.filter(q => q.typ === 'folge');
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const ok0 = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  ok0(FO.length >= 1, 'keine Frage vom Typ „folge“');
  FO.forEach(q => ok0(Array.isArray(q.vorgabe) && Array.isArray(q.loesung) && q.loesung.length && q.antworten[q.richtig] === q.loesung.join(', ') && EN[q.id] && EN[q.id].antworten[0] === q.loesung.join(', '), q.id + ': Felder vorgabe/loesung/antworten passen nicht'));
  for (const [name, opt] of DEV) for (const lang of ['de', 'en']) for (const fq of FO) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [], tag = name + '/' + lang + '/' + fq.id;
    await ctx.route(u => !/^http:\/\/localhost/.test(u.toString()), r => r.abort());
    const fail = m => { bad++; console.log('  FEHLER ' + tag + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const tap = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      if (!b) return fail('nicht gefunden: ' + sel); await page.waitForTimeout(120); if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); await page.waitForTimeout(150); };
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang);
    await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    const ask = async () => { await page.evaluate(async ([q, e]) => { await qReady(); const x = e ? { ...q, frage: e.frage, antworten: e.antworten, erklaerung: e.erklaerung } : q;
      quizAsk({ cat: x.kategorie, qs: [x], i: 0, res: [] }); }, [fq, lang === 'en' ? EN[fq.id] : null]); await page.waitForSelector('#view .qseq'); await page.waitForTimeout(500); };
    for (const run of ['richtig', 'falsch']) {
      await ask();
      const L = await page.evaluate(() => { const ins = [...document.querySelectorAll('#view input.qin')], sp = [...document.querySelectorAll('#view .qseq>span')];
        return { frage: document.querySelector('#view .card b').textContent, n: ins.length, giv: sp.map(s => s.textContent), im: ins.every(e => e.inputMode === 'numeric'),
          fs: Math.min(...ins.map(e => parseFloat(getComputedStyle(e).fontSize))), h: Math.min(...ins.map(e => e.getBoundingClientRect().height)),
          wide: document.documentElement.scrollWidth > innerWidth + 1, dis: document.querySelector('#qg').disabled, lab: ins.map(e => e.getAttribute('aria-label')) }; });
      ok(L.frage === (lang === 'en' ? EN[fq.id].frage : fq.frage), 'Fragetext: ' + L.frage);
      ok(L.n === fq.loesung.length && L.giv.slice(0, fq.vorgabe.length).join(',') === fq.vorgabe.join(','), 'Zahlen/Felder: ' + JSON.stringify(L));
      ok(L.im && L.fs >= 16 && L.h >= 44 && !L.wide, 'Felder: ' + JSON.stringify(L));
      ok(L.lab[0] === (lang === 'en' ? 'Number 1' : 'Zahl 1'), 'aria-label: ' + L.lab[0]); ok(L.dis, '„Antworten“ ohne Eingabe aktiv');
      const vals = run === 'richtig' ? fq.loesung.map(String) : fq.loesung.map((n, j) => String(j % 2 ? n + 1 : n));
      const st0 = await page.evaluate(() => ({ pts: st.pts, streak: st.streak }));
      await tap('#view input.qin');
      if (run === 'falsch') { await page.keyboard.type('a' + vals[0]); ok(await page.evaluate(() => document.querySelector('#view input.qin').value) === vals[0], 'Buchstabe nicht entfernt'); }
      else await page.keyboard.type(vals[0]);
      for (let j = 1; j < vals.length; j++) { await page.keyboard.press(j % 2 ? 'Space' : ','); await page.keyboard.type(vals[j]); }
      const fill = await page.evaluate(() => ({ v: [...document.querySelectorAll('#view input.qin')].map(e => e.value), dis: document.querySelector('#qg').disabled }));
      ok(fill.v.join(',') === vals.join(','), 'Felder nach dem Tippen: ' + fill.v.join(',')); ok(!fill.dis, '„Antworten“ trotz voller Felder gesperrt');
      if (run === 'richtig') await page.keyboard.press('Enter'); else { await page.waitForTimeout(350); await tap('#qg'); }
      await page.waitForSelector('#view #qn', { timeout: 4000 }).catch(() => fail('keine Auswertung (' + run + ')'));
      const R = await page.evaluate(() => ({ t: document.querySelector('#view').textContent, ok: document.querySelectorAll('#view span.qin.qok').length, bad: document.querySelectorAll('#view span.qin.qbad').length,
        pts: st.pts, streak: st.streak, mark: [...document.querySelectorAll('#view span.qin')].map(e => getComputedStyle(e, '::before').content) }));
      if (run === 'richtig') { ok(/Richtig!|Correct!/.test(R.t) && R.ok === vals.length && !R.bad, 'richtig nicht erkannt: ' + JSON.stringify(R)); ok(R.pts > st0.pts && R.streak === st0.streak + 1, 'Punkte/Serie: ' + JSON.stringify(R)); }
      else { const nb = vals.filter((v, j) => +v !== fq.loesung[j]).length;
        ok(/Leider falsch|Unfortunately wrong/.test(R.t) && R.bad === nb && R.ok === vals.length - nb, 'falsch nicht erkannt: ' + JSON.stringify(R));
        ok(R.t.includes(fq.loesung.join(', ')), 'Lösung nicht genannt'); ok(R.pts === st0.pts && R.streak === 0, 'Punkte/Serie bei falsch: ' + JSON.stringify(R)); }
      ok(R.mark.every(m => /✓|✗/.test(m)), 'Ergebnis nur über Farbe: ' + R.mark.join(' '));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'folge-' + name + '-' + lang + '-' + run + '.png') });
    }
    ok(!errs.length, 'Konsole: ' + errs.join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
