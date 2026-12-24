// Englische Version, Etappe 3 (09.12.2026, Lenny): Teilen, Vorschau, Formate, Anmelde-Fehler, Feedback und Rechtliches in beiden Sprachen.
// Handy (390 px, Touch) und PC (Maus), je Deutsch und Englisch (?lang=en). Supabase-Attrappe vor PGlite (tests/community/browser.js), Tally durch eine leere Seite ersetzt.
// Prüft: Seitentitel, Beschreibung, Open-Graph-Texte und -Bild, Manifest je Sprache (auch die Dateien selbst und en/index.html für Vorschau-Crawler ohne JavaScript);
// Teilen-Text der Tagesaufgabe und der Ränge in der Sprache des Teilenden mit Link auf /en/ bzw. /; Prognose-Kasten mit Zahlen, Datum und Uhrzeit im Format
// der Sprache (123.456,5 bzw. 123,456.5) ohne deutsche Reste; Anmelde-Link abgelaufen bzw. ungültig bzw. anderer Browser: Anmelde-Blatt mit Satz in der
// Sprache, Adresse danach sauber; Feedback-Formular je Sprache (Deutsch 7XxG1A, Englisch PR6eN5) mit Feld sprache=de/en; Impressum und Datenschutz deutsch mit „Legal notice in German“ (nur in Englisch),
// Community-Regeln übersetzt ohne den Hinweis.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/sprache-teilen.js   (NUR=Handy bzw. NUR=PC), rund 40 s
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8832, BASE = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const GERMAN = /\b(und|nicht|oder|steigt|fällt|Ziel|bis|am|Uhr|Prognose|Erstellt|Invalidierung|offen|Tagesaufgabe|Serie|Versuch)\b/;

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  let bad = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + m); } };

  // ---- Dateien für Vorschau-Crawler (ohne JavaScript)
  const en = fs.readFileSync(path.join(ROOT, 'en/index.html'), 'utf8'), de = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const meta = (h, k) => (h.match(new RegExp('<meta (?:property|name)="' + k + '" content="([^"]*)"')) || [])[1];
  ok(/<html lang="en"/.test(en) && meta(en, 'og:title') === 'Wave Checker – Elliott Wave Trainer' && meta(en, 'og:image').endsWith('/icons/og-en.png') && meta(en, 'og:locale') === 'en_US', 'en/index.html: Vorschau englisch');
  ok(!GERMAN.test(meta(en, 'description') + ' ' + meta(en, 'og:description')), 'en/index.html: Beschreibung ohne Deutsch: ' + meta(en, 'description'));
  ok(meta(de, 'og:title') === 'Wave Checker – Elliott-Wellen trainieren' && meta(de, 'og:image').endsWith('/icons/og-de.png') && /hreflang="en"/.test(de), 'index.html: Vorschau deutsch, hreflang');
  for (const f of ['icons/og-de.png', 'icons/og-en.png']) { const b = fs.readFileSync(path.join(ROOT, f)); ok(b.readUInt32BE(16) === 1200 && b.readUInt32BE(20) === 630, f + ' 1200×630'); }
  const mfEn = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.en.webmanifest'), 'utf8')), mfDe = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  ok(mfEn.lang === 'en' && !GERMAN.test(mfEn.description) && mfEn.icons.length === mfDe.icons.length && mfEn.start_url === mfDe.start_url, 'Manifest englisch: ' + mfEn.description);

  for (const [name, opt] of DEV) {
    if (process.env.NUR && !name.includes(process.env.NUR)) continue;
    const T0 = Date.now(), D = await makeDb();
    for (const L of ['de', 'en']) {
      const N = name + ' ' + L + ': ', ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|tally/.test(m.text())) errs.push(m.text()); });
      await attach(page, D, new Map(), null);
      await page.route('https://tally.so/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>Tally</p>' }));
      await page.addInitScript(() => { if (location.protocol !== 'http:') return; if (!sessionStorage.getItem('st')) { sessionStorage.setItem('st', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1'); });
      const q = L === 'en' ? '?lang=en' : '';
      await page.goto(BASE + '/' + q); await page.waitForFunction(() => typeof LANG === 'string' && document.querySelector('#view').children.length, null, { timeout: 10000 });
      const ev = f => page.evaluate(f);
      // Kopf der Seite
      const H = await ev(() => ({ t: document.title, d: document.querySelector('meta[name=description]').content, ot: document.querySelector('meta[property="og:title"]').content,
        oi: document.querySelector('meta[property="og:image"]').content, mf: document.querySelector('link[rel=manifest]').getAttribute('href'), l: document.documentElement.lang }));
      if (L === 'en') ok(H.t === 'Wave Checker – Elliott Wave Trainer' && H.ot === H.t && H.oi.endsWith('/icons/og-en.png') && H.mf === '/manifest.en.webmanifest' && H.l === 'en' && !GERMAN.test(H.d), N + 'Kopf englisch: ' + JSON.stringify(H));
      else ok(H.t === 'Wave Checker – Elliott-Wellen trainieren' && H.oi.endsWith('/icons/og-de.png') && /manifest\.webmanifest$/.test(H.mf) && !/\.en\./.test(H.mf), N + 'Kopf deutsch: ' + JSON.stringify(H));
      // Teilen-Texte
      const S = await ev(() => { const o = { last: '2026-12-09', streak: 3, day: { date: '2026-12-09', solved: true, tries: 1, bonus: true, tips: 1 } };
        return { d: shareText(o, 42), u: shareUrl(), m: t('Ich bin Elliott-Meister im Wave Checker 🏆') }; });
      if (L === 'en') ok(S.d === 'Wave Checker Daily challenge #42\n✅ on try 2 · Bonus ✅ · 1 hint\n🔥 Streak: 3 days\n' + BASE + '/en/' && S.m === 'I am an Elliott Master on Wave Checker 🏆' || (S.d.includes('Daily challenge #42') && S.d.endsWith('/en/') && !GERMAN.test(S.d + S.m)), N + 'Teilen englisch: ' + JSON.stringify(S));
      else ok(S.d === 'Wave Checker Tagesaufgabe #42\n✅ im 2. Versuch · Bonus ✅ · 1 Tipp\n🔥 Serie: 3 Tage\n' + BASE + '/' && S.m === 'Ich bin Elliott-Meister im Wave Checker 🏆', N + 'Teilen deutsch: ' + JSON.stringify(S));
      // Prognose-Kasten: Zahlen, Datum, Uhrzeit
      const F = await ev(() => { const ts = Date.UTC(2026, 11, 9, 14, 30); const fc = { symbol: 'BTCUSD', market: 'crypto', name: 'Bitcoin', dir: 'up', status: 'hit', target: 123456.5, inval: 98765.25, start_price: 100000,
          horizon: '1m', created_at: ts, until: Date.UTC(2027, 0, 9), resolved_at: Date.UTC(2026, 11, 20), private: true, shared_at: Date.UTC(2026, 11, 10), shared_status: 'open' };
        const d = document.createElement('div'); d.id = 'fcT'; d.innerHTML = fcBox(fc) + fcBox(fc, true); document.querySelector('#view').append(d);
        return new Promise(r => setTimeout(() => { r({ box: d.textContent.replace(/\s+/g, ' '), f: fcFmt(123456.5), dt: fcDate(ts), tm: fcTime(ts) }); d.remove(); }, 200)); });
      if (L === 'en') { ok(F.f === '123,456.5' && /^Dec 9, 2026$/.test(F.dt) && /^\d\d:\d\d (AM|PM)$/.test(F.tm), N + 'Formate englisch: ' + JSON.stringify([F.f, F.dt, F.tm]));
        ok(F.box.includes('123,456.5 USD') && F.box.includes('98,765.25 USD') && F.box.includes('until Jan 9, 2027') && F.box.includes('Target reached on Dec 20, 2026') && F.box.includes('published on Dec 10, 2026') && !GERMAN.test(F.box) && !/Monat|Privat|erstellt|Status beim|Zählt/.test(F.box), N + 'Prognose-Kasten englisch: ' + F.box); }
      else { ok(F.f === '123.456,5' && F.dt === '9. Dez. 2026' && /^\d\d:\d\d Uhr$/.test(F.tm), N + 'Formate deutsch: ' + JSON.stringify([F.f, F.dt, F.tm]));
        ok(F.box.includes('123.456,5 USD') && F.box.includes('98.765,25 USD') && F.box.includes('bis 9. Jan. 2027') && F.box.includes('Ziel erreicht am 20. Dez. 2026') && F.box.includes('Privat erstellt am 9. Dez. 2026, veröffentlicht am 10. Dez. 2026'), N + 'Prognose-Kasten deutsch: ' + F.box); }
      // Feedback-Formular
      await page.locator('#fbk').first().click(); await page.waitForSelector('iframe[src*="tally.so"]', { timeout: 5000 });
      const src = await page.locator('iframe[src*="tally.so"]').getAttribute('src');
      const form = L === 'en' ? 'PR6eN5' : '7XxG1A'; // eigenes englisches Formular (APP_CFG.feedbackEn, js/konfig.js)
      ok(new URL(src).searchParams.get('sprache') === L && new URL(src).pathname === '/embed/' + form, N + 'Feedback mit sprache=' + L + ': ' + src.slice(0, 80));
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      // Rechtliches
      for (const [k, note] of [['impressum', L === 'en'], ['datenschutz', L === 'en'], ['community-regeln', false]]) {
        await page.goto('about:blank'); await page.goto(BASE + '/' + q + '#' + k); await page.waitForSelector('.recht', { timeout: 6000 }); await page.waitForTimeout(200);
        const r = await ev(() => ({ n: [...document.querySelectorAll('.recht .sprnote')].map(e => e.textContent), t: document.querySelector('.recht').textContent }));
        ok(note ? r.n.length === 1 && r.n[0] === 'Legal notice in German' : !r.n.length, N + k + ': Hinweis ' + JSON.stringify(r.n));
        if (k === 'datenschutz') ok(/Übersetzen:.*DeepL/s.test(r.t) && /eingestellte Sprache/.test(r.t), N + 'Datenschutz: Absatz DeepL und Sprache im Feedback');
        if (k === 'community-regeln' && L === 'en') ok(!/ und | nicht /.test(r.t), N + 'Community-Regeln übersetzt');
      }
      // Anmelde-Fehler aus dem Link der E-Mail
      const LF = [['otp_expired', 'access_denied', 'Email link is invalid or has expired', { de: 'Der Anmelde-Link ist abgelaufen', en: 'expired' }],
        ['bad_code_verifier', 'invalid_request', 'code challenge does not match', { de: 'Browser', en: 'browser' }],
        ['', 'access_denied', 'Invalid login', { de: 'ungültig', en: 'invalid' }]];
      for (const [code, err, desc, want] of LF) {
        await page.goto('about:blank'); await page.goto(BASE + '/?community=1' + (L === 'en' ? '&lang=en' : '') + '#error=' + err + (code ? '&error_code=' + code : '') + '&error_description=' + encodeURIComponent(desc));
        const seen = await page.waitForFunction(() => document.querySelector('input[type=email]'), null, { timeout: 8000 }).then(() => true, () => false);
        await page.waitForTimeout(300);
        const sh = await ev(() => { const i = document.querySelector('input[type=email]'); let n = i; for (let k = 0; k < 6 && n; k++) n = n.parentElement; return { t: (n || document.body).textContent.replace(/\s+/g, ' '), u: location.href }; });
        ok(seen && sh.t.toLowerCase().includes(want[L].toLowerCase()), N + 'Anmelde-Fehler ' + (code || err) + ': ' + sh.t.slice(0, 220));
        ok(!/Email link is invalid|code challenge|Invalid login|error_code/.test(sh.t), N + 'keine rohe Meldung: ' + (code || err));
        ok(!/error/.test(sh.u), N + 'Adresse danach sauber: ' + sh.u);
        if (L === 'en') ok(!/abgelaufen|ungültig|Anmelde/.test(sh.t), N + 'Anmelde-Fehler ohne Deutsch: ' + sh.t.slice(0, 160));
      }
      ok(!errs.length, N + 'Konsolenfehler: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
    console.log(name + ': ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
