// Test „Rundenstart ohne Hinweis im Chart“ (18.12.2026, Lenny): Der Hinweis-Kasten im Chart (chHint) ist weg, die Anweisung über dem Chart sagt
// vollständig, was zu tun ist; zwischen Anweisung und Chart nur ein normaler Abstand (kein für längere Texte reservierter Leerraum).
// Teil 1: Rundenstart jedes Modus am Handy (390 × 844, Touch) und am PC, Deutsch und Englisch (Muster erkennen Leicht/Schwer/Tagesaufgabe/Marathon,
//   Chart durchzählen, Subwellen zählen, Fehler finden Leicht/Schwer, Blitz, Wie geht es weiter? Leicht/Schwer).
// Teil 2: „Fehler finden“ für jedes Muster in Leicht, Schwer, „Gezielt üben“ und mit Marathon-Einstellung: Chip „Gezählt als <Muster>“ immer über dem
//   Chart und im Bild (auch nach der Wellenwahl und beim Tippen ins Textfeld), „Überspringen“ im Marathon in jeder Lage sichtbar und bedienbar,
//   kein Marker über einem Label (Labels werden nach den Markern gezeichnet).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/rundenstart.js   (RUNDEN = Runden je Muster und Stufe, Standard 2; rund 1 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8873, RUNDEN = +process.env.RUNDEN || 2;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// Erwartete Anweisung je Modus (Deutsch, Englisch)
const START = [
  ['Muster erkennen · Schwer', 'recogHard()', /Wähle zuerst die Zählweise und tippe dann auf die Wendepunkte\./, /First choose the count type, then tap the pivots\./],
  ['Tagesaufgabe', 'window.RSD={P:PAT.zig,R:makeRound(PAT.zig,null),no:1,tries:0,tips:0,save(){}};recogHard(RSD)', /Wähle zuerst die Zählweise und tippe/, /First choose the count type, then tap/],
  ['Marathon · Muster erkennen', 'window.RSD={P:PAT.zig,R:makeRound(PAT.zig,null),tries:0,tips:0,save(){},mt:{tryR(){}}};recogHard(RSD)', /Wähle zuerst die Zählweise und tippe/, /First choose the count type, then tap/],
  ['Muster erkennen · Leicht', 'recogNormal()', /Welches Muster zeigt dieser Chart\?.*wähle das Muster unten aus\./, /Which pattern does this chart show\?.*pick the pattern below\./],
  ['Chart durchzählen', 'count(PAT.imp)', /Tippe nacheinander die Punkte .* auf den Chart\./, /Tap the points .* on the chart one after another\./],
  ['Subwellen zählen', "sub('imp')", /Zähle zuerst die Hauptwellen: Tippe auf ihre Wendepunkte im Chart\./, /Count the main waves first: tap their pivots on the chart\./],
  ['Fehler finden · Leicht', "findSub('imp','leicht')", /Tippe auf die Welle \(im Chart oder unten\) und wähle die Regel\./, /tap the wave \(on the chart or below\) and pick the rule\./],
  ['Fehler finden · Schwer', "findSub('zig','schwer')", /Tippe auf die Welle \(im Chart oder unten\) und beschreibe den Fehler\./, /tap the wave \(on the chart or below\) and describe the error\./],
  ['Wie geht es weiter? · Leicht', "progn(null,'leicht')", /Plane .* in der grauen Zone\./, /in the gr[ae]y zone/],
  ['Wie geht es weiter? · Schwer', "progn(null,'schwer')", /Wähle eine Zählweise und tippe auf den Chart/, /Choose a count type and tap the chart/],
];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  for (const [dev, opt] of DEV) for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch, en = lang === 'en';
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); });
    await page.goto('http://localhost:' + PORT + '/?lang=' + lang); await page.waitForSelector('#view'); await page.waitForTimeout(300);
    const tag = dev + ' ' + lang;
    // ---- Teil 1: Rundenstart
    const meas = () => page.evaluate(() => { const t = document.querySelector('#view .task'), c = document.querySelector('#view .chart') || document.querySelector('#pgc');
      if (!t || !c) return null; const r = document.createRange(); r.selectNodeContents(t); const tr = t.getBoundingClientRect(), xr = r.getBoundingClientRect();
      let n = t.nextElementSibling; while (n && n.classList.contains('kvsp')) n = n.nextElementSibling; // Abstand zum nächsten Element (Chart bzw. Knöpfe über dem Chart)
      return { txt: t.textContent.replace(/\s+/g, ' ').trim(), gap: Math.round((n || c).getBoundingClientRect().top - tr.bottom), next: n && (n.id || n.className), spare: Math.round(tr.height - xr.height),
        hint: !!document.querySelector('.chhint,.ffhint'), kvsp: [...document.querySelectorAll('#view .kvsp')].reduce((a, e) => a + e.offsetHeight, 0) }; });
    for (const [name, js, de, enRe] of START) {
      await page.evaluate(js => { window.scrollTo(0, 0); (0, eval)(js); }, js); await page.waitForTimeout(450);
      const m = await meas(); if (!m) { ok(false, tag + ' ' + name + ': keine Anweisung bzw. kein Chart'); continue; }
      ok((en ? enRe : de).test(m.txt), tag + ' ' + name + ': Anweisung „' + m.txt.slice(0, 140) + '“');
      ok(!m.hint, tag + ' ' + name + ': Hinweis-Kasten im Chart');
      ok(m.gap >= 0 && m.gap <= 16, tag + ' ' + name + ': Abstand Anweisung–' + m.next + ' ' + m.gap + ' px');
      ok(m.spare <= 4, tag + ' ' + name + ': leerer Platz in der Anweisung ' + m.spare + ' px');
      ok(!m.kvsp, tag + ' ' + name + ': Abstandshalter ' + m.kvsp + ' px');
      if (/Muster erkennen · Schwer|Marathon/.test(name)) { // nach der Wahl der Zählweise bleibt der Abstand normal
        await page.evaluate(() => document.querySelector('[data-z="1"]').click()); await page.waitForTimeout(500);
        const m2 = await meas(); ok(m2.gap <= 16 && m2.spare <= 4 && !m2.kvsp && !m2.hint, tag + ' ' + name + ' nach Zählweise: Abstand ' + m2.gap + ', Rest ' + m2.spare + ', Abstandshalter ' + m2.kvsp);
        ok(/Zählweise A-B-C: Tippe Start, A, B, C auf den Chart|Count type A-B-C: tap Start, A, B, C on the chart/.test(m2.txt), tag + ' ' + name + ' nach Zählweise: „' + m2.txt + '“');
      }
    }
    // Blitz: Rundenstart ohne Hinweis im Chart
    await page.evaluate(() => { window.scrollTo(0, 0); blitz('all', 'mittel'); }); await page.waitForTimeout(600);
    ok(await page.evaluate(() => !document.querySelector('.chhint') && !!document.querySelector('#view svg')), tag + ' Blitz: Hinweis-Kasten oder kein Chart');

    // ---- Teil 2: Fehler finden, jedes Muster
    const keys = await page.evaluate(() => Object.keys(PAT).filter(k => PAT[k].viol && PAT[k].viol.length));
    const chipOk = (what, inView = true) => page.evaluate(([what, en, inView]) => { const ch = document.querySelector('#view .ffchip'), c = document.querySelector('#view .chart');
      if (!ch) return what + ': kein Chip'; const r = ch.getBoundingClientRect(), q = c.getBoundingClientRect();
      if (r.bottom > q.top + 1) return what + ': Chip nicht über dem Chart'; if (inView && (r.top < -1 || r.bottom > stepBottom() + 1)) return what + ': Chip nicht im Bild (' + Math.round(r.top) + ')';
      if (getComputedStyle(ch).display === 'none') return what + ': Chip verborgen';
      if (!(en ? /^Counted as /.test(ch.textContent) : /^Gezählt als /.test(ch.textContent))) return what + ': Chip-Text „' + ch.textContent + '“'; return ''; }, [what, en, inView]);
    const skipOk = (what) => page.evaluate(what => { const b = [...document.querySelectorAll('#dk,#dk2')].find(b => b.offsetParent || getComputedStyle(b).position === 'fixed' && b.offsetHeight);
      if (!b) return what + ': „Überspringen“ fehlt'; const r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 1 || !r.height) return what + ': „Überspringen“ nicht im Bild';
      const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!e || !b.contains(e)) return what + ': „Überspringen“ verdeckt';
      if (!/Überspringen|Skip/.test(b.textContent)) return what + ': Text „' + b.textContent + '“'; return ''; }, what);
    const labelsFree = () => page.evaluate(() => { const sv = document.querySelector('#view .chart svg'); if (!sv) return 'kein Chart';
      const all = [...sv.querySelectorAll('*')], mk = all.filter(e => e.matches('.fmk')), lab = all.filter(e => e.matches('text.lab, .wlv2, .fwc')), bad = [];
      const box = e => e.getBoundingClientRect(), hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5;
      mk.forEach(m => lab.forEach(l => { if (hit(box(m), box(l)) && all.indexOf(m) > all.indexOf(l)) bad.push((l.textContent || l.parentNode.textContent).trim()); }));
      return bad.length ? 'Marker über Label ' + bad.join(', ') : ''; });
    let nRounds = 0, chips = new Set();
    for (const k of keys) for (const v of ['leicht', 'schwer', 'gezielt', 'mt']) for (let r = 0; r < RUNDEN; r++) {
      const what = tag + ' ' + k + ' ' + v + ' ' + (r + 1);
      await page.evaluate(([k, v]) => { window.scrollTo(0, 0); FFMT = null; window.ewmFindEnd = () => {};
        if (v === 'mt') { FFMT = { send: () => Promise.resolve({ ok: true }) }; findSub(k, 'schwer'); FFMT = null; }
        else if (v === 'gezielt') { const P = PAT[k]; findSub(k, 'schwer', P.viol[Math.floor(Math.random() * P.viol.length)]); }
        else findSub(k, v); }, [k, v]); await page.waitForTimeout(250); nRounds++;
      const ct = await page.evaluate(() => document.querySelector('#view .ffchip b') && document.querySelector('#view .ffchip b').textContent); chips.add(k + '=' + ct);
      let e = await chipOk(what + ' Start'); ok(!e, e); e = await labelsFree(); ok(!e, what + ': ' + e);
      if (v === 'mt') { e = await skipOk(what + ' Start'); ok(!e, e); }
      if (r > 0 && v !== 'mt') continue; // Bedienung in der ersten Runde je Stufe (Marathon immer)
      const W = await page.evaluate(() => FFS.inv[0]);
      if (touch) { const b = await page.$('[data-w="' + W + '"]'); await b.scrollIntoViewIfNeeded(); await b.tap(); } else await page.click('[data-w="' + W + '"]');
      await page.waitForTimeout(touch ? 800 : 500);
      e = await chipOk(what + ' nach Wellenwahl', v !== 'leicht'); ok(!e, e); e = await labelsFree(); ok(!e, what + ' nach Wellenwahl: ' + e);
      if (v === 'mt') { e = await skipOk(what + ' nach Wellenwahl'); ok(!e, e); }
      if (v !== 'leicht' && touch) { // Tippen ins Textfeld (Handy): Chip bleibt, im Marathon „Überspringen“ unter dem Feld
        await page.tap('#fft'); await page.waitForTimeout(500);
        ok(await page.evaluate(() => document.querySelector('#view').classList.contains('fft-typing')), what + ': Tipp-Modus nicht an');
        e = await chipOk(what + ' beim Tippen'); ok(!e, e);
        if (v === 'mt') { e = await skipOk(what + ' beim Tippen'); ok(!e, e);
          await page.tap('#dk2'); await page.waitForTimeout(400);
          ok(await page.evaluate(() => /Übersprungen|Skipped/.test((document.querySelector('#fb') || {}).textContent || '')), what + ': „Überspringen“ beim Tippen wirkt nicht'); }
      }
    }
    ok(nRounds > 0, tag + ': keine Runden');
    console.log(tag + ': ' + nRounds + ' Runden Fehler finden, Chips: ' + [...chips].filter((x, i, a) => a.findIndex(y => y.split('=')[0] === x.split('=')[0]) === i).join(', '));
    ok(!errs.length, tag + ': Konsolenfehler ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
