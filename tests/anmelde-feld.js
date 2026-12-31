// Test „Anmeldefeld behält die Eingabe“ (31.12.2026, Lenny, Großtest). Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/anmelde-feld.js (rund 10 s)
// Langsames Netz: Wer die E-Mail-Adresse tippt, während die Chats noch laden, verliert sie nicht (vorher war das Feld nach dem Laden leer und ohne
// Schreibmarke). Auch nach „ungültige Adresse“ bleibt der Text stehen. Supabase ist eine Attrappe im Test, es geht nichts nach draußen.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8896;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': require('./typ')(p) }); fs.createReadStream(f).pipe(s); });
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + m); } };
(async () => { await new Promise(r => server.listen(PORT, r)); const t0 = Date.now(), b = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH } : {});
  await Promise.all([['Handy', 390, 844], ['iPad', 820, 1180], ['PC', 1290, 800]].map(async ([name, w, h]) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000 })).newPage(); p.on('pageerror', e => ok(false, name + ' Konsole: ' + e.message));
    let los; const warte = new Promise(r => los = r); await p.route(u => !/^localhost$/.test(u.hostname), r => r.abort());
    await p.route(/supabase\.co/, async r => { if (/channel_list/.test(r.request().url())) await warte; const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type, x-client-info, content-profile, prefer' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: H }); return r.fulfill({ status: 200, headers: H, contentType: 'application/json', body: /channel_list/.test(r.request().url()) ? '[{"id":"all-aktien","section":"all","label":"Aktien"}]' : 'null' }); });
    await p.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    await p.goto('http://localhost:' + PORT + '/'); await p.waitForSelector('#rkb'); await p.evaluate(() => cmGo('login')); await p.click('#cmmail'); await p.keyboard.type('erika@');
    los(); await p.waitForSelector('[data-ch="all-aktien"]', { state: 'attached' }); await p.keyboard.type('beispiel');
    ok(await p.inputValue('#cmmail') === 'erika@beispiel', name + ': nach dem Laden der Chats steht im Feld „' + await p.inputValue('#cmmail') + '“ statt „erika@beispiel“');
    ok(await p.evaluate(() => document.activeElement.id) === 'cmmail', name + ': Schreibmarke ist weg');
    await p.click('#cmmailgo'); await p.waitForSelector('.cmsheet .cmerr'); ok(await p.inputValue('#cmmail') === 'erika@beispiel', name + ': nach „ungültige Adresse“ ist das Feld leer'); }));
  await b.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0); })();
