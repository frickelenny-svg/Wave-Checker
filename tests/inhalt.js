// Test Inhaltsverzeichnis im Regelwerk (02.12.2026, Lenny). Handy, iPad (Touch) und PC (Maus), echte Tipps.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/inhalt.js
// Prüft: Inhaltsverzeichnis steht direkt nach „Was sind Elliott-Wellen?“, enthält alle Kapitel (##) und eingerückt alle Unterkapitel (**fett**-Zeilen)
// aus der Markdown-Datei; jeder Eintrag springt sanft (mehrere Zwischenschritte) zum Ziel, das knapp unter der mitlaufenden Kapitelleiste steht
// (nicht verdeckt); „↑ Inhalt“ am Ende jedes Kapitels nach dem Verzeichnis führt zurück; Kapitel „Alle Muster auf einen Blick“ mit Einleitungssatz und
// Cheat Sheet statt Tabelle (12 Muster in drei Gruppen, Dreifache Form; Einzelheiten: tests/cheat-sheet.js).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8815;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const NUR = process.env.NUR;
const MD = fs.readFileSync(path.join(ROOT, 'lernen/regelwerk-lernversion.md'), 'utf8').replace(/\r/g, '').split('\n');
const CH = MD.filter(l => /^## /.test(l)).map(l => l.slice(3));
const SUBN = MD.filter((l, i) => /^\*\*[^*]+\*\*\s*$/.test(l) && MD.slice(0, i).some(x => /^## /.test(x))).length;

(async () => {
  const t0 = Date.now();
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    // Tipp auf ein Element, ohne vorher zu scrollen (das Verzeichnis bzw. der Link muss im Bild sein)
    const tapAt = async loc => { await loc.scrollIntoViewIfNeeded(); await page.waitForTimeout(120); const b = await loc.boundingBox(); const x = b.x + Math.min(b.width / 2, 40), y = b.y + b.height / 2;
      if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    // nach dem Tipp: Scrollposition mitschreiben, bis sie ruht
    const settle = async () => { const ys = []; let last = -1, same = 0; for (let i = 0; i < 400 && same < 25; i++) { const y = await page.evaluate(() => scrollY); ys.push(y); same = y === last ? same + 1 : 0; last = y; await page.waitForTimeout(16); } return ys; };
    const under = id => page.evaluate(id => { const e = document.getElementById(id), bar = document.querySelector('.learn .toc').getBoundingClientRect(), r = e.getBoundingClientRect();
      return { top: Math.round(r.top), bar: Math.round(bar.bottom), barTop: Math.round(bar.top), end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1 }; }, id);
    try {
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#rkb');
      await page.evaluate(() => learn()); await page.waitForSelector('.learn .ltoc');
      // Lage und Inhalt
      const pos = await page.evaluate(() => { const n = document.querySelector('.ltoc'); let p = n.previousElementSibling; while (p && p.tagName !== 'H2') p = p.previousElementSibling;
        let q = n.nextElementSibling; while (q && q.tagName !== 'H2') q = q.nextElementSibling; return [p && p.textContent, q && q.textContent]; });
      ok(pos[0] === 'Was sind Elliott-Wellen?' && pos[1] === CH[1], 'Verzeichnis steht nicht nach „Was sind Elliott-Wellen?“: ' + pos.join(' / '));
      const top = await page.$$eval('.ltoc > ol > li > a', a => a.map(e => e.textContent));
      ok(JSON.stringify(top) === JSON.stringify(CH), 'Kapitel im Verzeichnis: ' + top.join(' | '));
      const subs = await page.$$eval('.ltoc ol ol a', a => a.map(e => [e.textContent, e.getBoundingClientRect().left]));
      const topL = await page.$eval('.ltoc > ol > li > a', e => e.getBoundingClientRect().left);
      ok(subs.length === SUBN && subs.every(s => s[1] > topL + 8), 'Unterkapitel: ' + subs.length + ' statt ' + SUBN + ' bzw. nicht eingerückt');
      ok(subs.some(s => s[0] === 'Die Regeln des Impulses') && subs.some(s => s[0] === 'Welle Z'), 'Unterkapitel fehlen');
      const ups = await page.$$eval('.lup a', a => a.length);
      ok(ups === CH.length - 1, '„↑ Inhalt“: ' + ups + ' statt ' + (CH.length - 1));
      const cs = await page.evaluate(() => { const h = [...document.querySelectorAll('.learn h2')].find(x => x.textContent === 'Alle Muster auf einen Blick'), p = h.nextElementSibling, c = p.nextElementSibling;
        const vis = q => [...c.querySelectorAll(q)].filter(e => e.getClientRects().length); return { ein: p.textContent, csh: c.className, tab: !!c.querySelector('table'), g: vis('h3').map(e => e.textContent).join('|'), k: vis('.csk').length, r: vis('.csc').length,
          tz: c.querySelector('[data-csc="tz"]').textContent, roh: document.querySelector('.learn').textContent.includes('[[') }; });
      ok(/^Elliott-Wellen bestehen aus Bewegungen mit dem Trend/.test(cs.ein) && cs.csh === 'csh' && !cs.tab && !cs.roh, 'Kapitel „Alle Muster auf einen Blick“: ' + JSON.stringify(cs));
      ok(cs.g === 'Mit dem Trend|Einfache Korrekturen|Dreiecke und komplexe Korrekturen' && (name === 'Handy' ? cs.k === 12 && !cs.r : cs.r === 12 && !cs.k), 'Cheat Sheet: ' + cs.g + ', ' + cs.k + ' Kacheln, ' + cs.r + ' Karten');
      ok(cs.tz.includes('Dreifache Form') && cs.tz.includes('Welle 2 und 4, auch in Diagonalen, und Welle B von Flats'), 'Karte Dreifache Form: ' + cs.tz);
      // Sprünge mit echten Tipps: Kapitel und Unterkapitel, jeweils zurück über „↑ Inhalt“
      const targets = [CH[5], CH[CH.length - 1], 'Welle 3', 'Welle Z'];
      for (const t of targets) {
        await page.evaluate(() => document.getElementById('inhalt').scrollIntoView({ block: 'start' })); await page.waitForTimeout(150);
        const link = page.locator('.ltoc a', { hasText: t }).first(); const id = (await link.getAttribute('data-go'));
        const y0 = await page.evaluate(() => scrollY); await tapAt(link); const ys = await settle();
        const steps = new Set(ys.filter(y => y !== y0 && y !== ys[ys.length - 1])).size;
        const u = await under(id);
        ok(u.top >= u.bar - 1 && (u.top <= u.bar + 30 || u.end), '„' + t + '“: Ziel ' + u.top + ' px, Kapitelleiste endet bei ' + u.bar + ' px');
        ok(steps >= 3, '„' + t + '“: nicht sanft gescrollt (' + steps + ' Zwischenschritte)');
        ok(u.barTop >= -1, 'Kapitelleiste nicht oben');
        // „↑ Inhalt“ am Ende dieses Kapitels
        const back = page.locator('.lup a').nth(await page.evaluate(id => { const k = +id.split('-')[1]; return k - 2; }, id));
        await tapAt(back); await settle();
        const v = await under('inhalt');
        ok(v.top >= v.bar - 1 && v.top <= v.bar + 30, '„↑ Inhalt“ nach „' + t + '“: Verzeichnis bei ' + v.top + ' px, Leiste ' + v.bar + ' px');
      }
      ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    } catch (e) { fail('Abbruch: ' + e.message.split('\n')[0]); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})();
