// Test „Zusammengesetzte Regelsätze auf Englisch“ (31.12.2026, Lenny, Großtest: „Hint 3: rulebook, section Diagonale. Auch bei einer Diagonale …“, „(Regelwerk,
// Abschnitt Diagonale) Meist retraced Welle 4 …“). Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/sprache-regelsaetze.js (rund 10 s)
// Setzt ohne Zufall jeden Regelsatz aller 12 Muster in beiden Chartrichtungen so zusammen wie die Modi (Tipp 1–3, Warnsignal-/Faustregel-Kasten, Auflösung,
// „Verletzte Regel“, Beschreibung) und schlägt bei jedem deutschen Wort an. Dazu die Stufen in der Musterwahl, Kanaltitel, „gerade eben“, Hinweis auf die
// Regeln der Community und das Blatt „Mein Lernstand in diesem Modus“.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8893;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': require('./typ')(p) }); fs.createReadStream(f).pipe(s); });
(async () => { await new Promise(r => server.listen(PORT, r)); const t0 = Date.now(), b = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH } : {}), errs = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US' })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route(/supabase\.co|tally/, r => r.abort()); await p.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); });
  await p.goto('http://localhost:' + PORT + '/?lang=en'); await p.waitForSelector('#rkb');
  const r = await p.evaluate(() => { const DE = /[äöüßÄÖÜ„]|\b(der|die|das|den|dem|und|nicht|ist|mit|eine?|noch|zum|zur|von|für|auf|bei|oder|wird|sind|Welle|Wellen|Stufe|Regel|Regelwerk|Abschnitt|Meist|zwischen|kein|keine|unter|über|eben|hier|spielen|Tipp|Es|geht|um|Gesucht|war|von|Subwellen|Muster|Ende|Enden|Prüfe|Schau|Vergleiche|Miss|Achte|muss|darf|sollte|läuft|endet|nur|auch|dem|als|vor|sicher|lernend|geübt|gestern|Tagen|Min)\b/;
    const bad = []; let n = 0; const d = document.createElement('div'); document.body.appendChild(d);
    const probe = (k, h) => { n++; d.innerHTML = h; const t = d.innerText.replace(/\s+/g, ' ').trim(); if (!t || DE.test(t)) bad.push(k + ': ' + t.slice(0, 200)); };
    for (const f of [false, true]) { for (const [k, P] of Object.entries(PAT)) { for (const [id, r] of Object.entries(P.rules)) { FLIP = f; const K = k + (f ? '↓ ' : ' ') + id;
      if (!r.hard) probe(K + ' lvlNote', lvlNote(P, id)); probe(K + ' Tipp 1', '<p>Tipp 1: ' + mt(r.hint) + '</p>'); probe(K + ' Tipp 1 Subwellen', '<p>Tipp 1: In den Subwellen von Welle 3: ' + mt(r.hint) + '</p>');
      probe(K + ' Tipp 2', '<p>Tipp 2: ' + stufe('regel') + 'Es geht um die Regel „' + mt(r.name) + '“.</p>'); probe(K + ' Tipp 3', '<p>Tipp 3: ' + tagIn(P, id, '', '. ') + mt(r.ex) + '</p>');
      probe(K + ' Auflösung', '<p>Gesucht war: Welle ' + r.wave + ', Regel „' + mt(r.name) + '“' + tagIn(P, id, ' (', ')') + '. ' + mt(r.ex) + '</p>');
      probe(K + ' verletzt', '<p>' + tx('„' + mt(r.name) + '“' + tagIn(P, id, ' (', ')')) + '</p>'); } FLIP = f; if (P.recog) probe(k + ' recog', '<p>' + mt(P.recog) + '</p>'); } } FLIP = false;
    probe('fertig', '<p>Nächster Punkt: <span class="nextpt">fertig</span></p>'); probe('Verwechselt', '<p>' + bzConf(MRPAT[0] + '>' + MRPAT[1], 1) + '</p>');
    for (const [a, b] of [['db', 'dl'], ['dl', 'de'], ['de', 'db'], ['imp', 'zig']]) probe('Unterschied ' + a + '/' + b, '<p>' + diffMsg(PAT[a], PAT[b]) + '</p>');
    for (const s of ['· gerade eben', '· vor 16 Min.', '· vor 3 Std.', '· vor 5 Tagen', '· gestern', '# Fragen & Antworten', CM_RL + '', satz('Noch zu wenig Runden ({0} von {1})', 2, 5) + '']) probe(s.slice(0, 30), '<p>' + s + '</p>');
    { const lw = lsWeek; lsWeek = () => ({ n: 3, prev: 1, days: 2, pct: 60, top: { p: 'zig', n: 2 }, up: [{ p: 'imp', lvl: 'sicher' }], down: [{ p: 'zig', lvl: 'lern' }] }); probe('Deine Woche', lsWeekHtml()); lsWeek = lw; }
    n++; d.innerHTML = lvLi('Rule, **alternation:** Wave 4'); if (/^Rule\s*,/.test(d.innerText.trim())) bad.push('Komma hinter dem Stufen-Abzeichen: ' + d.innerText);
    // Prognose-Karten unter „Meine Prognosen“ (02.01.2027): alle Stände, mit und ohne Kurs, geteilt und privat
    for (const status of Object.keys(FC_ST)) for (const o of [{ private: true }, { private: true, post: 1, shared_at: '2026-12-20T10:00:00Z', resolved_price: 121 }]) probe('Prognose-Karte ' + status, fplItem({ id: 9, symbol: 'AAPL', market: 'us', dir: 'up', start: 100, target: 120, inval: 90, until: '2027-03-01T10:00:00Z', created_at: '2026-12-01T10:00:00Z', resolved_at: '2026-12-24T10:00:00Z', status, ...o }));
    // Ergebnis der Tagesaufgabe: alle Muster, gelöst (Bonus richtig, falsch, offen) und nicht gelöst
    for (const [k, P] of Object.entries(PAT)) if (!P.noRecog) for (const y of [{ solved: true, bonus: true, tips: 1, tries: 1 }, { solved: true, bonus: false, tips: 0, tries: 0 }, { solved: true, bonus: null, tips: 2, tries: 2 }, { solved: false, bonus: false, tips: 0, tries: 3 }]) {
      n++; const R = makeRound(P, null); dailyResult({ day: { date: berlinDate(), done: true, ...y }, hist: {} }, P, R, dLabel(berlinDate())); const x = document.querySelector('#view').innerText.replace(/\s+/g, ' '); if (DE.test(x)) bad.push('Tagesaufgabe ' + k + ': ' + (x.match(/.{0,60}Generated.{0,160}/) || [x.slice(0, 200)])[0]); if (/: (richtig|falsch|nicht)/.test(x)) bad.push('Tagesaufgabe ' + k + ' Bonus: ' + x.slice(0, 120)); }
    d.remove(); for (const m of ['count', 'find', 'sub']) { pick(m); n++; const t = document.querySelector('#view').innerText; if (DE.test(t)) bad.push('Musterwahl ' + m + ': ' + (t.match(/.{0,20}Stufe.{0,30}/) || [t.slice(0, 80)])[0]); }
    lsRec({ m: 'recog', p: 'dz', r: 'f', g: 'zig', fin: true }); lsRec({ m: 'recog', p: 'dz', r: 'f', g: 'zig', fin: true }); ranks(); for (const k of ['mo:recog', 'mo:count', 'c:' + MRPAT[0], 'c:' + MRPAT[MRPAT.length - 1]]) { try { mrOpen(k); } catch (e) { bad.push('mrOpen ' + k + ': ' + e.message); continue; } n++; const t = [...document.querySelectorAll('.mrsec,.mrbtns,.mrsm')].map(e => e.innerText).join(' '); if (!t || DE.test(t)) bad.push('Rang-Blatt ' + k + ': ' + ((t.match(new RegExp('.{0,40}' + DE.source + '.{0,40}')) || [t])[0]).slice(0, 120)); mrClose(); }
    return { n, bad }; });
  r.bad.slice(0, 40).forEach(x => console.log('  FEHLER ' + x)); errs.forEach(x => console.log('  FEHLER Konsole: ' + x)); const f = r.bad.length + errs.length; await b.close(); server.close();
  console.log((f ? f + ' Fehler' : 'Alles in Ordnung') + ' (' + r.n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(f ? 1 : 0); })();
