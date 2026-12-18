// Test „Ergebnis-Leiste nach dem Prüfen“ (14.12.2026, Lenny: alte Leiste blieb verblasst stehen und überlagerte die neuen Knöpfe).
// Jeder Modus einzeln am Handy (390 px, Touch) und am PC (Maus): Runde bis zum Ergebnis bringen (richtige Lösung über den Testzugriff FBREG bzw.
// „Ich weiß nicht“), dann prüft tests/leiste.js die Leiste: nur „Nächster Chart“ (und ggf. „Tatsächlichen Verlauf zeigen“), nichts verblasst,
// nichts überlappt, jeder Knopf oben. Dazu „Fehler finden“: Chip „Gezählt als: …“ mit dem Muster, Aufgabe ein Satz (seit 15.12.2026; Deutsch und Englisch).
// Der Marathon wird in tests/marathon.js mit derselben Prüfung bei jedem Rundenende geprüft.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/ergebnis-leiste.js   (rund 40 s)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { leisteCheck } = require('./leiste');
const ROOT = path.resolve(__dirname, '..'), PORT = 8851;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// je Modus: öffnen und bis zum Ergebnis bringen (im Browser); w = Selektor, auf den gewartet wird
const MODI = [
  ['Chart durchzählen', () => { count(PAT.imp); FBREG.set(window.__R.piv); }, '#chk', '#nxt'],
  ['Muster erkennen', () => { recogNormal(); document.querySelector('[data-k]').click(); }, '#go', '#nxt'],
  ['Muster erkennen – Schwer', () => { recogHard(); const R = window.__R; FBREG.set({ z: ZW.findIndex(w => w.pats.includes(R.P.key)), sel: R.piv }); }, '#chk', '#nxt'],
  ['Subwellen zählen', () => { sub('imp'); FBREG.set({ s: 0, sel: window.__S.mp, fixed: [] }); }, '#chk', '#nxt'],
  ['Fehler finden Leicht', () => findSub('zig', 'leicht'), '#dk', '#nxt'],
  ['Fehler finden Schwer', () => findSub('fr', 'schwer'), '#dk', '#nxt'],
  ['Wie geht es weiter? Leicht', () => progn('zig', 'leicht'), '#idk', '#nxt'],
  ['Wie geht es weiter? Schwer', () => progn('imp', 'schwer'), '#idk', '#nxt'],
  ['Blitz', () => blitz('easy', 'leicht'), '[data-bz]', '#bzn']];

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  for (const [dev, opt] of DEV) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ count: 1, find: 1, 'find-schwer': 1, recog: 1, 'recog-schwer': 1, sub: 1, blitz: 1, progn: 1, 'progn-schwer': 1 })); localStorage.setItem('waveChecker.pgTools', '1'); });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    // Testzugriff auf die erzeugte Runde (Lösung)
    await page.evaluate(() => { const mr = window.makeRound, ms = window.makeSubRound; window.makeRound = (...a) => (window.__R = mr(...a)); window.makeSubRound = (...a) => (window.__S = ms(...a)); });
    const tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(120);
      const b = await l.boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    for (const [name, open, act, wait] of MODI) {
      try {
        await page.evaluate(`(${open})()`); await page.waitForTimeout(500);
        if (act === '#dk') await page.waitForSelector('#dk', { timeout: 8000 });
        await page.waitForTimeout(500); await tap(act);
        if (name === 'Muster erkennen – Schwer') { await page.waitForTimeout(700); const t = await page.evaluate(() => window.__R.P.title); // Bonusfrage „Welches Muster genau?“
          const b = page.locator('#fb button', { hasText: t }).first(); if (await b.count()) { await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(120); const r = await b.boundingBox(); if (touch) await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); else await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); } }
        await page.waitForSelector(wait, { state: 'visible', timeout: 8000 }); await page.waitForTimeout(700);
        if (wait === '#bzn') { // Blitz: Antworten mit Markierung bleiben stehen, „Weiter“ darunter; nichts überlappt, „Weiter“ ist oben
          const P = await page.evaluate(() => { const bs = [...document.querySelectorAll('.bzans button')].map(b => b.getBoundingClientRect()), P = [];
            for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], b = bs[j]; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) P.push('Überlappung ' + i + '/' + j); }
            const n = document.querySelector('#bzn'), r = n.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(e === n || n.contains(e))) P.push('„Weiter“ verdeckt'); return P; });
          ok(!P.length, dev + ' · ' + name + ': ' + P.join('; '));
        } else { const P = await leisteCheck(page, false); ok(!P.length, dev + ' · ' + name + ': ' + P.join('; ')); }
      } catch (e) { ok(false, dev + ' · ' + name + ': ' + e.message.split('\n')[0] + ' | ' + await page.evaluate(() => ((document.querySelector('#fb') || {}).textContent || '').slice(0, 200)).catch(() => '')); }
    }
    // „Fehler finden“: Chip und Aufgabentext je Muster, ohne Struktur und ohne Teil-Muster vor dem Auswerten
    for (const [k, de, en] of [['zig', 'Zigzag', 'Zigzag'], ['fr', 'Regular Flat', 'Regular Flat'], ['trk', 'Kontrahierendes Dreieck', 'Contracting Triangle'], ['dz', 'Double Zigzag (W-X-Y)', 'Double Zigzag (W-X-Y)']]) {
      await page.evaluate(k => findSub(k, 'leicht'), k); await page.waitForTimeout(300);
      const c = await page.evaluate(() => { const ch = document.querySelector('.ffchip'), t = document.querySelector('#view .task'), ct = document.querySelector('#view .chart');
        return { chip: ch && ch.textContent, vis: ch && ch.getBoundingClientRect().height > 0 && ch.getBoundingClientRect().bottom <= ct.getBoundingClientRect().top + 1, task: t && t.textContent, lab: [...document.querySelectorAll('#view .chart text')].map(x => x.textContent).join('|') }; });
      ok(c.vis && /^Gezählt als\s+/.test(c.chip) && !/\d-\d/.test(c.chip), dev + ': Chip ' + k + ': ' + c.chip);
      ok(c.task === 'Finde den einen Regelverstoß: Tippe auf die Welle (im Chart oder unten) und wähle die Regel.' && c.chip.endsWith(de), dev + ': Aufgabentext ' + k + ': ' + c.task);
      ok(!/Flat|Dreieck|Zigzag/.test(c.lab), dev + ': Muster der Teile vor dem Auswerten sichtbar (' + k + '): ' + c.lab);
      if (dev === 'PC') { await page.goto('http://localhost:' + PORT + '/?lang=en'); await page.waitForSelector('#view'); await page.evaluate(k => findSub(k, 'leicht'), k); await page.waitForTimeout(400);
        const e = await page.evaluate(() => ({ chip: document.querySelector('.ffchip').textContent, task: document.querySelector('#view .task').textContent }));
        ok(/^Counted as\s+/.test(e.chip) && e.chip.trim().endsWith(en) && e.task === 'Find the one rule violation: tap the wave (on the chart or below) and pick the rule.', dev + ': Englisch ' + k + ': ' + e.chip + ' / ' + e.task);
        await page.goto('http://localhost:' + PORT + '/?lang=de'); await page.waitForSelector('#view'); }
    }
    if (errs.length) ok(false, dev + ': Fehler im Browser: ' + [...new Set(errs)].join(' | '));
    console.log(dev + ': fertig'); await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
