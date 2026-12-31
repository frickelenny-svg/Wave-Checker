// Test „Blitz-Erkennen“ (31.12.2026, Lenny, Großtest). Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/blitz.js (rund 30 s)
// Handy 360 und 390 (hell und dunkel) und PC gleichzeitig: Nach der Antwort sind der gewählte und der richtige Knopf lesbar (vorher weiß auf weiß, Kontrast 1; Grenze 3 für fette Schrift),
// und die Seite rutscht nicht mit jedem Chart weiter nach unten (vorher 16 px je Chart, nach zehn Charts war die Kopfzeile weg).
// Dazu: Startseite nach der Einstufung zeigt eine nicht gelöste Tagesaufgabe als „nicht gelöst“ (vorher „✓ Heute gelöst“).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8895;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': require('./typ')(p) }); fs.createReadStream(f).pipe(s); });
const DEV = [['360 hell', 360, 640, 'light'], ['390 dunkel', 390, 844, 'dark'], ['PC hell', 1290, 800, 'light']]; let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + m); } };
(async () => { await new Promise(r => server.listen(PORT, r)); const t0 = Date.now(), b = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH } : {});
  await Promise.all(DEV.map(async ([name, w, h, colorScheme]) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, colorScheme })).newPage(); p.on('pageerror', e => ok(false, name + ' Konsole: ' + e.message));
    await p.route(/supabase\.co|tally/, r => r.abort()); await p.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ blitz: 1 })); });
    await p.goto('http://localhost:' + PORT + '/'); await p.waitForSelector('#rkb'); await p.evaluate(() => blitz('easy', 'schwer')); const Y = [];
    for (let i = 0; i < 8; i++) { await p.waitForSelector('[data-bz]:not([disabled])'); await p.waitForTimeout(350); await p.locator('[data-bz]').nth(i % 4).click(); await p.waitForTimeout(150);
      const K = await p.evaluate(() => { const lum = c => { const a = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
        return [...document.querySelectorAll('.bzans button.qok,.bzans button.qbad')].map(e => { const c = getComputedStyle(e), x = lum(c.color), y = lum(c.backgroundColor); return [e.textContent, (Math.max(x, y) + .05) / (Math.min(x, y) + .05)]; }); });
      ok(K.length > 0, name + ' Chart ' + (i + 1) + ': kein Knopf markiert'); K.forEach(([t, k]) => ok(k >= 3, name + ': „' + t + '“ nach der Antwort nicht lesbar (Kontrast ' + k.toFixed(2) + ')')); Y.push(await p.evaluate(() => Math.round(scrollY))); }
    ok(Math.max(...Y.slice(1)) - Math.min(...Y.slice(1)) <= 8, name + ': Seite rutscht weiter (' + Y.join(', ') + ')');
    const T = await p.evaluate(() => { const o = dLoad(), z = s => { o.day = { date: berlinDate(), done: true, solved: s }; dSave(o); return einTiles('B')[0][2]; }; return [z(false), z(true)]; });
    ok(/nicht gelöst/.test(T[0]), name + ': nicht gelöste Tagesaufgabe steht als „' + T[0] + '“'); ok(T[1] === '✓ Heute gelöst', name + ': gelöste Tagesaufgabe steht als „' + T[1] + '“'); }));
  { // Englisch: schnelle richtige Antwort („+8 · fast!“, vorher „· schnell!“) und falsche Antwort ohne deutsche Wörter
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' })).newPage(); await p.route(/supabase\.co|tally/, r => r.abort());
    await p.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ blitz: 1 })); });
    await p.goto('http://localhost:' + PORT + '/?lang=en'); await p.waitForSelector('#rkb'); await p.evaluate(() => blitz('easy', 'leicht'));
    for (let i = 0; i < 4; i++) { await p.waitForSelector('[data-bz]:not([disabled])'); const T = await p.evaluate(async i => { const B = [...document.querySelectorAll('[data-bz]')], k = FBREG.k; (i < 3 ? B.find(x => x.dataset.bz === k) : B.find(x => x.dataset.bz !== k)).click();
        await new Promise(r => setTimeout(r, 120)); return document.querySelector('.bzc').innerText.replace(/\s+/g, ' ') + ' | ' + document.querySelector('.bzans').innerText; }, i);
      ok(!/schnell|[Rr]ichtig|wäre|Weiter|passt/.test(T) && (i < 3 ? /fast!/.test(T) : true), 'Englisch Chart ' + (i + 1) + ': ' + T); await p.waitForTimeout(700); await p.click('#bzn'); } }
  await b.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0); })();
