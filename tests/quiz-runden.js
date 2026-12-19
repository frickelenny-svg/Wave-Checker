// Test Quiz „Grundbegriffe & Fibonacci“ (19.12.2026, Lenny): Rechenfragen, Reihenfolge ohne Wiederholung, Freigabe neuer Fragen.
// Aufruf: NODE_PATH=… PWCH=msedge node tests/quiz-runden.js  (NUR=Handy|PC)
// 1. Ohne Browser-Oberfläche (im Browser ausgewertet): je Vorlage und Richtung 300 Rechenfragen. Aus dem Fragetext (Deutsch und Englisch) unabhängig
//    nachgerechnet; richtige Antwort stimmt, 3 verschiedene falsche, alle > 0, Niveaus nur aus dem Regelwerk, typische Fehler (falsche Richtung,
//    falscher Bezugspunkt) kommen vor; gleiche id = gleiche Frage (Fortsetzen, ?chart=).
// 2. Freigabe: Fragen mit "freigegeben": false fehlen; mit freigegebenen Fragen (fragen.json umgeschrieben) alle der Kategorie (Anzahl aus fragen.json).
//    Seit 19.12.2026 abends sind alle freigegeben (Lenny hat 10 gestrichen, 36 feste Fragen); beide Durchläufe bleiben für künftige Freigaben.
// 3. Handy 390 px und PC, Deutsch und Englisch: drei Runden hintereinander mit echten Tipps (alles richtig): keine Frage doppelt, je Runde höchstens 1 Rechenfrage (über 400 gezogene Runden: beides kommt vor, nie 2),
//    keine Vorlage doppelt; mit freigegebenen Fragen ebenso; eine falsch beantwortete Frage kommt spätestens in Runde 3 wieder (nicht in derselben Runde),
//    lange bevor alle anderen dran waren; „Gemischt“: 4 feste + 1 Rechenfrage.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8825;
let FREI = false; // true: fragen.json mit allen Fragen freigegeben ausliefern
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' });
  if (FREI && p === '/quiz/fragen.json') return s.end(fs.readFileSync(f, 'utf8').replace(/"freigegeben":false/g, '"freigegeben":true'));
  fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
const CAT = 'Grundbegriffe & Fibonacci';
const RET = [23.6, 38.2, 50, 61.8, 78.6, 88.7], EXT = [38.2, 61.8, 100, 123.6, 138.2, 161.8, 261.8];
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  const fail = m => { bad++; console.log('  FEHLER ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const fresh = async (opt, lang) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ quiz: 1 })); });
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForFunction(() => document.querySelector('.home,.hstart')); return { ctx, page, errs }; };
  // ---- 1. Rechenfragen nachrechnen
  for (const lang of ['de', 'en']) {
    const { ctx, page, errs } = await fresh(DEV[0][1], lang);
    await page.evaluate(() => qReady());
    const qs = await page.evaluate(() => { const out = []; for (const k of QCALC) for (let i = 0; i < 300; i++) { const id = 'calc:' + k + ':' + (i * 7919 + 13); const q = qCalc(id), q2 = qCalc(id);
      out.push({ k, id, frage: q.frage, a: q.antworten, r: q.richtig, ok: q.ok, wr: q.wr, ex: q.erklaerung, same: JSON.stringify(q) === JSON.stringify(q2), byId: qById(id).frage === q.frage }); } return out; });
    const num = s => +s.replace(lang === 'de' ? /\./g : /,/g, '').replace(',', '.');
    const N = lang === 'de' ? '(\\d[\\d.]*(?:,\\d+)?)' : '(\\d[\\d,]*(?:\\.\\d+)?)';
    const RX = lang === 'de' ? { ret: 'Welle 1 läuft von N auf N\\. Bei welchem Kurs liegt das N %-Retracement', ext3: 'Welle 1 läuft von N auf N, Welle 2 endet bei N\\. Wo liegt das Expansionsniveau N %', extc: 'Welle A läuft von N auf N \\(N Punkte\\), Welle B endet bei N\\. Wo endet Welle C, wenn sie N %' }
      : { ret: 'Wave 1 runs from N to N\\. At which price is the N % retracement', ext3: 'Wave 1 runs from N to N, wave 2 ends at N\\. Where is the N % extension level', extc: 'Wave A runs from N to N \\(N points\\), wave B ends at N\\. Where does wave C end if it is N %' };
    const seen = {}, typ = { dir: 0, ref: 0 };
    for (const q of qs) { const kind = q.k.split('-')[0], up = q.k.endsWith('-u'), m = new RegExp(RX[kind].replace(/N/g, N)).exec(q.frage), tag = lang + ' ' + q.id;
      if (!m) { fail(tag + ': Text nicht erkannt: ' + q.frage); continue; }
      const v = m.slice(1).map(num); let want, S, E, B, p, L, wrongDir, wrongRef;
      if (kind === 'ret') { [S, E, p] = v; L = Math.abs(E - S); want = E - Math.sign(E - S) * p / 100 * L; wrongDir = E + Math.sign(E - S) * p / 100 * L; wrongRef = S + Math.sign(E - S) * p / 100 * L; ok(RET.includes(p), tag + ': Niveau ' + p); }
      else if (kind === 'ext3') { [S, E, B, p] = v; L = Math.abs(E - S); want = B + Math.sign(E - S) * p / 100 * L; wrongDir = B - Math.sign(E - S) * p / 100 * L; wrongRef = E + Math.sign(E - S) * p / 100 * L; ok(EXT.includes(p) && p >= 100, tag + ': Niveau ' + p); }
      else { let L2; [S, E, L2, B, p] = v; L = Math.abs(E - S); ok(L === L2, tag + ': Länge ' + L2); want = B + Math.sign(E - S) * p / 100 * L; wrongDir = B - Math.sign(E - S) * p / 100 * L; wrongRef = E + Math.sign(E - S) * p / 100 * L; ok(EXT.includes(p) && p >= 61.8, tag + ': Niveau ' + p); }
      ok(up === E > S, tag + ': Richtung ' + q.k + ' passt nicht zu ' + S + ' → ' + E);
      if (kind !== 'ret') ok(up ? B < E && B > S : B > E && B < S, tag + ': Ende Welle 2/B liegt nicht zwischen Start und Ende');
      ok([50, 100, 200].includes(L) && S % 10 === 0, tag + ': Zahlen nicht rund: ' + S + ', ' + L);
      ok(Math.abs(num(q.a[q.r]) - want) < 0.006, tag + ': richtig ' + q.a[q.r] + ' statt ' + want.toFixed(2));
      ok(q.a.length === 4 && new Set(q.a).size === 4, tag + ': Antworten ' + JSON.stringify(q.a));
      ok(q.a.every(a => num(a) > 0), tag + ': Antwort ≤ 0 ' + JSON.stringify(q.a));
      const wa = q.a.filter((_, j) => j !== q.r).map(num);
      if (wa.some(x => Math.abs(x - wrongDir) < 0.006)) typ.dir++; if (wa.some(x => Math.abs(x - wrongRef) < 0.006)) typ.ref++;
      ok(q.ex.includes(q.a[q.r]), tag + ': Erklärung ohne Ergebnis'); ok(q.same && q.byId, tag + ': gleiche id ergibt nicht dieselbe Frage');
      if (lang === 'en') ok(!/[äöüß]|Welle/.test(q.frage + q.ex), tag + ': Deutsch im englischen Text'); seen[q.k] = 1; }
    ok(Object.keys(seen).length === 6, lang + ': Vorlagen ' + Object.keys(seen));
    ok(typ.dir > qs.length * 0.75 && typ.ref > qs.length * 0.6, lang + ': typische Fehler zu selten: falsche Richtung ' + typ.dir + ', falscher Bezugspunkt ' + typ.ref + ' von ' + qs.length);
    ok(!errs.length, lang + ': Konsole ' + errs.join(' | ')); await ctx.close();
  }
  // ---- 2./3. Runden mit echten Tipps
  for (const frei of [false, true]) for (const [name, opt] of DEV) for (const lang of ['de', 'en']) {
    FREI = frei; const tag0 = name + '/' + lang + (frei ? '/freigegeben' : ''), { ctx, page, errs } = await fresh(opt, lang), touch = !!opt.hasTouch;
    const tap = async sel => { const b = await page.evaluate(s => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      if (!b) return fail(tag0 + ': nicht gefunden ' + sel); // warten, bis die Seite nicht mehr scrollt (Schritt-Fokus gleitet sanft)
      for (let k = 0, y = -1; k < 20; k++) { await page.waitForTimeout(80); const r = await page.evaluate(s => { const e = document.querySelector(s); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, scrollY]; }, sel); if (Math.abs(r[1] + r[2] * 1000 - y) < 0.5) { b[0] = r[0]; b[1] = r[1]; break; } y = r[1] + r[2] * 1000; } if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); await page.waitForTimeout(160); };
    await page.evaluate(() => qReady());
    const cnt = await page.evaluate(c => QZ.filter(q => q.kategorie === c).length, CAT);
    const QF = JSON.parse(fs.readFileSync(path.join(ROOT, 'quiz/fragen.json'), 'utf8')).filter(q => q.kategorie === CAT), want = frei ? QF.length : QF.filter(q => q.freigegeben !== false).length;
    ok(cnt === want && cnt >= 30, tag0 + ': ' + cnt + ' feste Fragen in der Kategorie (erwartet ' + want + ')');
    // eine Runde spielen; wrongAt = Index der Frage, die falsch beantwortet wird
    const play = async (cat, wrongAt) => { const got = []; let wd = false; await page.evaluate(c => quizRound(c), cat); await page.waitForSelector('#qg');
      for (let i = 0; i < 5; i++) { await page.waitForSelector('#qg', { timeout: 8000 }); await page.waitForTimeout(480); // lockTap sperrt die Antworten 450 ms
        const q = await page.evaluate(() => ({ id: QZNOW.id, calc: QZNOW.calc || null, r: QZNOW.richtig, n: QZNOW.antworten.length, lo: QZNOW.typ === 'folge' ? QZNOW.loesung : null }));
        const wrong = wrongAt === 'fix' ? !q.calc && !wd : i === wrongAt; if (wrong) wd = true; if (q.lo) { await tap('#view input.qin'); await page.keyboard.type(q.lo.map((n, j) => wrong && !j ? n + 1 : n).join(' ')); await page.waitForTimeout(100); } // Typ „folge“: Zahlen tippen
        else { const pick = wrong ? (q.r + 1) % q.n : q.r; await tap('[data-a="' + pick + '"]'); } await tap('#qg');
        ok(await page.evaluate(w => !!document.querySelector(w ? '.qbad' : '.qok') && !!document.querySelector('.ok,.bad'), wrong), tag0 + ': Rückmeldung fehlt');
        got.push({ ...q, key: q.calc ? 'calc:' + q.calc : q.id }); await page.waitForTimeout(480); await tap('#qn'); } // #qn ist ebenfalls 450 ms gesperrt (lockTap)
      await page.waitForSelector('#qnr', { timeout: 6000 }); return got; };
    const R = [];
    for (let r = 0; r < 3; r++) R.push(await play(CAT, -1));
    const keys = R.flat().map(x => x.key), fixed = R.flat().filter(x => !x.calc);
    ok(new Set(keys).size === 15, tag0 + ': Wiederholung in 3 Runden: ' + keys.join(' '));
    ok(R.every(r => r.length === 5 && r.filter(x => x.calc).length <= 1), tag0 + ': mehr als 1 Rechenfrage: ' + R.map(r => r.filter(x => x.calc).length));
    { const cv = R.flat().filter(x => x.calc).map(x => x.calc); ok(new Set(cv).size === cv.length, tag0 + ': Rechenfragen-Vorlagen wiederholt'); }
    { const z = await page.evaluate(c => { const h = [0, 0, 0]; for (let i = 0; i < 400; i++) { const r = qPick(c); h[Math.min(2, r.filter(q => q.calc).length)]++; if (r.length !== 5) h[2] += 1000; } return h; }, CAT);
      ok(z[0] > 100 && z[1] > 100 && z[2] === 0, tag0 + ': Verteilung Runden ohne/mit/mit 2+ Rechenfragen ' + z.join('/')); }
    ok(fixed.every(x => x.id.startsWith('gb-')), tag0 + ': fremde Kategorie');
    if (!frei && cnt <= 9) { const r4 = await play(CAT, -1); ok(r4.filter(x => !x.calc).every(x => fixed.some(f => f.id === x.id)), tag0 + ': Runde 4 ohne bekannte Frage?'); }
    if (frei) { // falsch beantwortete Frage kommt früher wieder
      const w = await play(CAT, 'fix'), wk = w.find(x => !x.calc).key, later = [];
      for (let r = 0; r < 2; r++) later.push(await play(CAT, -1));
      ok(w.filter(x => x.key === wk).length === 1, tag0 + ': falsche Frage in derselben Runde');
      ok(later.flat().some(x => x.key === wk), tag0 + ': falsch beantwortete Frage ' + wk + ' kam in 2 Runden nicht wieder');
      const all = [...R.flat(), ...w, ...later.flat()].filter(x => !x.calc && x.key !== wk).map(x => x.key);
      ok(new Set(all).size === all.length, tag0 + ': andere Frage wiederholt, bevor alle dran waren: ' + all.join(' '));
    }
    const g = await play(null, -1); ok(g.length === 5 && g.filter(x => x.calc).length <= 1, tag0 + ': Gemischt ' + g.map(x => x.key));
    ok(await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('waveChecker.quiz')); return o.qn > 0 && Object.values(o.last).every(v => typeof v === 'number'); }), tag0 + ': Speicher qn/last');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tag0 + ': Seite zu breit');
    ok(!errs.length, tag0 + ': Konsole ' + errs.join(' | ')); await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + checks + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
})();
