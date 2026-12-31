// Test „Abmelden auf Meine Charts und Prognosen“ (31.12.2026, Lenny, Großtest). Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/abmelden.js (rund 5 s)
// Nach dem Abmelden (Rang-Blatt) dürfen private Prognosen bzw. gespeicherte Charts nicht stehen bleiben (vorher sichtbar bis zum nächsten Reiterwechsel).
// Supabase ist eine Attrappe im Test (Sitzung und Antworten ersetzt), es geht nichts nach draußen.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8897;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': require('./typ')(p) }); fs.createReadStream(f).pipe(s); });
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + m); } };
(async () => { await new Promise(r => server.listen(PORT, r)); const t0 = Date.now(), b = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH } : {});
  await Promise.all([['Handy', 390, 844], ['iPad', 820, 1180], ['PC', 1290, 800]].map(async ([name, w, h]) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000 })).newPage(); p.on('pageerror', e => ok(false, name + ' Konsole: ' + e.message));
    await p.route(u => u.hostname !== 'localhost', r => r.abort()); await p.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
    await p.goto('http://localhost:' + PORT + '/'); await p.waitForSelector('#rkb');
    for (const seite of ['prognosen', 'charts']) { const r = await p.evaluate(async seite => { let an = true; const S = { user: { id: '00000000-0000-0000-0000-000000000001', is_anonymous: false } };
        cmSession = async () => an ? S : null; cmSb = async () => ({ auth: { signOut: async () => { an = false; } }, storage: { from: () => ({ createSignedUrls: async () => ({ data: [] }) }) } }); pushLeave = async () => {};
        cmRpc = async f => { if (!an) throw new Error('not_signed_in'); if (f === 'chart_list') return { max: 50, list: [{ id: 1, title: 'GEHEIMER CHART', image: null, count: null, state: 'none', updated_at: '2026-12-30T10:00:00Z', created_at: '2026-12-30T10:00:00Z' }] };
          const fc = { id: 1, symbol: 'GEHEIM', market: 'aktie', dir: 'up', entry: 100, target: 120, stop: 90, until: '2027-06-01', status: 'open', private: true, created_at: '2026-12-30T10:00:00Z' }; return f === 'fc_mine' ? [fc] : null; };
        (seite === 'charts' ? charts : prognosen)(); const w = ms => new Promise(r => setTimeout(r, ms)); await w(400); const vor = document.querySelector('#view').innerText; await cmLogout(); await w(400); return [vor, document.querySelector('#view').innerText]; }, seite);
      ok(/GEHEIM/.test(r[0]), name + ' ' + seite + ': Vorbereitung zeigt den Eintrag nicht: ' + r[0].slice(0, 160)); ok(!/GEHEIM/.test(r[1]), name + ' ' + seite + ': Eintrag nach dem Abmelden noch sichtbar'); ok(/Melde dich an/.test(r[1]), name + ' ' + seite + ': Hinweis „Melde dich an“ fehlt'); } }));
  await b.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0); })();
