// Test des Blatts mit Clip vor den Kurz-Tutorials (27.12.2026, Lenny; js/ui/tutorial.js tutBlatt/tutOwn, js/ui/tutorial-animationen.js TA).
// Aufruf im Repo-Ordner: node tests/tutorial-blatt.js   (Playwright nötig; PWCH=msedge; NUR=Handy360|Handy390|iPad|PC; Bilder: BILD=Ordner)
// Alles läuft gleichzeitig (rund 1,5 min), je Gerät Deutsch/hell und Englisch/dunkel. Prüft:
//  1) Jedes „So geht's“ (Vorstufe und Spielbildschirm, dazu „Eigenen Chart prüfen“) zeigt den richtigen Clip in der richtigen Sprache, Titel, Satz und Knöpfe.
//  2) Clip und beide Knöpfe ohne Scrollen im Bild, Seitenverhältnis 640:420, höchstens 520 px breit; Beschriftung für Screenreader, Fokus bleibt im Blatt.
//  3) „Überspringen“, Esc und Zurück schließen, die Runde dahinter ist unverändert (auch gesetzte Punkte), Fokus zurück am Knopf, nichts gespeichert, kein Clip läuft weiter.
//  4) „Selbst ausprobieren“ startet die Übungsrunde; Blitz hält seine Uhr an; bei „Eigenen Chart prüfen“ öffnet der Hauptknopf die Dateiauswahl.
//  5) Reduzierte Bewegung: Standbild. Keine Fehler in der Konsole.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const H = { hasTouch: true, isMobile: true };
const DEV = [['Handy360', { viewport: { width: 360, height: 664 }, ...H }], ['Handy390', { viewport: { width: 390, height: 664 }, ...H }], ['iPad', { viewport: { width: 820, height: 1180 }, ...H }], ['PC', { viewport: { width: 1366, height: 800 } }]]
  .filter(d => !process.env.NUR || d[0] === process.env.NUR);
const L = (k, v) => "localStorage.setItem('waveChecker.tutLast','" + JSON.stringify({ [k]: v }) + "');", F = v => "localStorage.setItem('waveChecker.findLvl','" + v + "');";
const PRE = { count: "pick('count')", find: F('leicht') + "pick('find')", 'find-schwer': F('schwer') + "pick('find')", recog: L('recog', 'n') + 'recognize()', 'recog-schwer': L('recog', 's') + 'recognize()',
  sub: "pick('sub')", blitz: 'pathBlitz()', progn: L('progn', { l: 'leicht' }) + 'progn()', 'progn-schwer': L('progn', { l: 'schwer' }) + 'progn()' };
const OPEN = { count: 'count(PAT.zig)', find: "findSub('zig','leicht')", 'find-schwer': "findSub('zig','schwer')", recog: 'recogNormal()', 'recog-schwer': 'recogHard()', daily: 'daily()', sub: "sub('zig')",
  blitz: "blitz('easy','leicht')", progn: "progn(undefined,'leicht')", 'progn-schwer': "progn(undefined,'schwer')", quiz: 'quizStart(null)', own: 'ownChart()' };
const SATZ = { count: 'Setz die Punkte an die Wendepunkte und lass deine Zählung prüfen.', find: 'Eine Welle verstößt gegen eine Regel. Finde sie und nenne die Regel.', recog: 'Sieh dir den Chart an und wähle das passende Muster.',
  daily: 'Jeden Tag derselbe Chart für alle. Drei Versuche, eine Serie.', sub: 'Erst die großen Wellen, dann ihr Innenleben.', blitz: 'Der Chart ist nur ein paar Sekunden zu sehen.', progn: 'Plane die fehlenden Wellen so, dass keine Regel bricht.',
  quiz: 'Fünf Fragen zum Regelwerk, mit kurzer Erklärung.', own: 'Screenshot hochladen, Zählung setzen, Regeln prüfen lassen.' };
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), EN = J('lang/en.json'), TJ = { de: J('tutorials.json'), en: J('tutorials.en.json') };
const clip = k => k.replace('-schwer', '');
(async () => {
  await new Promise(r => server.listen(0, r)); const URL0 = 'http://localhost:' + server.address().port, T0 = Date.now(); let bad = 0, n = 0;
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const lauf = async (name, opt, lang) => {
    const id = name + ' ' + lang, touch = !!opt.hasTouch, fail = m => { bad++; console.log('  FEHLER ' + id + ': ' + m); }, ok = (c, m) => { n++; if (!c) fail(m); }, tr = s => lang === 'en' ? EN[s] || '(fehlt)' : s;
    const ctx = await browser.newContext({ ...opt, colorScheme: lang === 'en' ? 'dark' : 'light' }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
    // TA.play mitschreiben; jedes Bild des Clips zählen (nur der Clip schreibt auf eine Zeichenfläche im Blatt bzw. auf eine, die einmal dort war)
    await ctx.addInitScript(() => { window.__play = []; window.__img = 0; const cv = new WeakSet(), R = CanvasRenderingContext2D.prototype, f = R.fillRect;
      R.fillRect = function () { if (cv.has(this.canvas)) window.__img++; return f.apply(this, arguments); };
      document.addEventListener('DOMContentLoaded', () => { const p = TA.play; TA.play = (c, k, l) => { cv.add(c); window.__play.push(k + '/' + l + '/' + (document.fonts.check('800 27px "Bricolage Grotesque"') && document.fonts.check('700 22px "DM Sans"'))); return p(c, k, l); }; });
      try { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); } catch (_) {} });
    await page.goto(URL0 + '/?lang=' + lang); await page.waitForFunction(() => window.TUTS && TUTJ);
    const tap = async q => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, q);
      if (!b) return fail('nicht sichtbar: ' + q); if (touch) await page.touchscreen.tap(...b); else await page.mouse.click(...b); };
    const open = async (k, pre) => { await page.evaluate(c => { window.scrollTo(0, 0); eval(c); }, pre ? PRE[k] : OPEN[k]);
      await page.waitForFunction(([k, pre]) => { const b = document.querySelector('.tutbtn'); return b && (k === 'own' ? b.matches('.tutown') : TUTCTX && TUTCTX.key === k && !!TUTCTX.pre === pre); }, [k, pre], { timeout: 15000 }).catch(() => fail(k + ': Knopf fehlt')); await page.waitForTimeout(150); };
    // Stand der Runde: Aufbau (ohne Puls und Zeitbalken), Speicher, Punkte, Scrollstand
    const stand = () => page.evaluate(() => { const v = document.querySelector('#view').cloneNode(true); v.querySelectorAll('.tutbtn,.bztime').forEach(e => e.remove());
      return JSON.stringify([v.innerHTML.replace(/pointer-events: ?none;?/g, '').replace(/ (style|class)="\s*"/g, ''), /* Tipp-Sperre lockTap (läuft kurz) und leere Attribute zählen nicht */ Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]), st.pts, st.streak, Math.round(scrollY), TUTCTX && TUTCTX.key, [...document.querySelectorAll('textarea')].map(e => e.value)]); });
    const zu = () => page.waitForFunction(() => !TUTB && !document.querySelector('.tutb'), null, { timeout: 3000 }).catch(() => fail('Blatt schließt nicht'));
    const still = async (k, w) => { const a = await page.evaluate(() => window.__img); await page.waitForTimeout(250); ok(await page.evaluate(() => window.__img) === a, k + ': Clip läuft nach „' + w + '“ weiter'); };
    const blatt = async (k, wo) => { const n0 = await page.evaluate(() => window.__play.length); await tap('.tutbtn'); await page.waitForSelector('.tutb', { timeout: 5000 }).catch(() => fail(k + wo + ': Blatt öffnet nicht'));
      await page.waitForFunction(a => window.__play.length > a, n0, { timeout: 3000 }).catch(() => fail(k + wo + ': kein Clip')); await page.waitForTimeout(120);
      const g = await page.evaluate(() => { const o = document.querySelector('.tutb'), c = o.querySelector('canvas'), r = c.getBoundingClientRect(), i = o.querySelector('.cmsh-in'), B = [...o.querySelectorAll('button')];
        return { p: window.__play.at(-1), h: o.querySelector('h2').textContent, s: o.querySelector('p').textContent, b: B.map(e => e.textContent), al: c.getAttribute('aria-label'), role: c.getAttribute('role'), w: r.width, ht: r.height, rad: getComputedStyle(c).borderRadius,
          drin: [c, ...B].every(e => { const q = e.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; }), scr: i.scrollHeight - i.clientHeight, fok: o.contains(document.activeElement), tut: !!TUTS() }; });
      const c = clip(k), own = k === 'own'; ok(g.p === c + '/' + lang + '/true', k + wo + ': falscher Clip, Sprache oder Schrift (' + g.p + ')');
      ok(g.h === (own ? tr('Eigenen Chart prüfen') : TJ[lang].modi[k].titel), k + wo + ': Titel ' + g.h); ok(g.s === tr(SATZ[c]) && g.al === g.s && g.role === 'img', k + wo + ': Satz „' + g.s + '“');
      ok(g.b.join('|') === (own ? [tr('Eigenen Chart hochladen'), tr('Schließen')] : [tr('Selbst ausprobieren'), tr('Überspringen')]).join('|'), k + wo + ': Knöpfe ' + g.b);
      ok(g.drin && g.scr <= 0, k + wo + ': nicht ohne Scrollen im Bild ' + JSON.stringify(g)); ok(g.w <= 520.5 && g.w > 180 && Math.abs(g.w / g.ht - 640 / 420) < .02 && g.rad === '18px', k + wo + ': Größe ' + g.w + '×' + g.ht);
      ok(g.fok, k + wo + ': Fokus nicht im Blatt'); ok(!g.tut, k + wo + ': Übungsrunde startet von selbst'); };
    // 1–3) Vorstufe und Spielbildschirm
    const WEG = ['Überspringen', 'Esc', 'Zurück']; let w = 0;
    for (const k of Object.keys(OPEN)) for (const pre of PRE[k] ? [true, false] : [false]) {
      const wo = pre ? ' (Vorstufe)' : ''; await open(k, pre);
      if (!pre && /^(count|sub|recog-schwer)$/.test(k)) for (const x of [.2, .5]) { if (k === 'recog-schwer') break; const r = await page.evaluate(() => { const q = document.querySelector('#view #svg').getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }); const p = [r[0] + r[2] * x, r[1] + r[3] * .5]; if (touch) await page.touchscreen.tap(...p); else await page.mouse.click(...p); await page.waitForTimeout(350); }
      if (k === 'find-schwer' && !pre) await page.evaluate(() => { const e = document.querySelector('#fft'); if (e) e.value = 'halb getippt'; });
      await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(150);
      const vor = await stand(); await blatt(k, wo);
      if (process.env.BILD && !pre) await page.waitForTimeout(1200).then(() => page.screenshot({ path: path.join(process.env.BILD, name + '-' + lang + '-' + k + '.png') }));
      if (k === 'count') { for (let i = 0; i < 5; i++) { await page.keyboard.press(i % 2 ? 'Tab' : 'Shift+Tab'); if (!await page.evaluate(() => document.querySelector('.tutb').contains(document.activeElement))) { fail(k + ': Fokus verlässt das Blatt'); break; } }
        const a = await page.evaluate(() => window.__img); await page.waitForTimeout(300); ok(await page.evaluate(() => window.__img) > a, k + ': Clip bewegt sich nicht'); }
      const weg = WEG[w++ % 3]; if (weg === 'Esc') await page.keyboard.press('Escape'); else if (weg === 'Zurück') await page.goBack(); else await tap('.tutb [data-tb="nein"]');
      await zu(); await still(k + wo, weg); const nach = await stand(); if (nach !== vor) { let i = 0; while (nach[i] === vor[i]) i++; fail(k + wo + ': Runde nach „' + weg + '“ verändert: ' + vor.slice(Math.max(0, i - 40), i + 80) + ' → ' + nach.slice(Math.max(0, i - 40), i + 80)); } n++;
      ok(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('tutbtn')), k + wo + ': Fokus nicht zurück am Knopf'); ok(await page.evaluate(() => !(history.state && history.state.tb) && !document.documentElement.classList.contains('fbo-on') && history.scrollRestoration === 'auto'), k + wo + ': Verlauf oder Sperre bleibt zurück');
      // 4) „Selbst ausprobieren“
      if (k !== 'own') { await tap('.tutbtn'); await page.waitForSelector('.tutb'); await page.waitForTimeout(120); await tap('.tutb [data-tb="ja"]'); await page.waitForFunction(k => TUTS() && TUTS().key === k && TUTS().seen, k, { timeout: 9000 }).catch(() => fail(k + wo + ': Übungsrunde startet nicht'));
        await still(k + wo, 'Selbst ausprobieren'); await page.evaluate(() => tutEnd()); await page.waitForTimeout(100); }
      else { const fc = page.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null); await tap('.tutbtn'); await page.waitForSelector('.tutb'); await page.waitForTimeout(120); await tap('.tutb [data-tb="ja"]'); const c = await fc; ok(c, 'own: Dateiauswahl öffnet nicht'); await zu(); await still('own', 'Hochladen');
        if (c) { await c.setFiles({ name: 'c.png', mimeType: 'image/png', buffer: fs.readFileSync(path.join(ROOT, 'icons', fs.readdirSync(path.join(ROOT, 'icons')).find(f => /\.png$/.test(f)))) }); await page.waitForFunction(() => SCR === 'own2', null, { timeout: 5000 }).catch(() => fail('own: Zuschneiden kommt nach der Auswahl nicht')); } }
    }
    // Blitz: Uhr steht, Chart verdeckt, danach läuft die Restzeit weiter (Leicht: 7 s)
    await page.evaluate(() => { localStorage.removeItem('waveChecker.resume'); }); await open('blitz', false); await tap('.tutbtn'); await page.waitForSelector('.tutb'); await page.waitForTimeout(7600);
    ok(await page.evaluate(() => !!document.querySelector('.bzc svg') && getComputedStyle(document.querySelector('.bzc svg')).visibility === 'hidden'), 'Blitz: Uhr läuft hinter dem Blatt weiter oder Chart sichtbar');
    await tap('.tutb [data-tb="nein"]'); await zu(); await page.waitForTimeout(3000); ok(await page.evaluate(() => !!document.querySelector('.bzc svg') && getComputedStyle(document.querySelector('.bzc svg')).visibility === 'visible'), 'Blitz: Chart nach dem Schließen nicht mehr da');
    await page.waitForSelector('[data-bz]', { timeout: 6000 }).catch(() => fail('Blitz: Antworten kommen nach der Restzeit nicht'));
    // 5) Reduzierte Bewegung
    await page.emulateMedia({ reducedMotion: 'reduce' }); await open('count', false); await tap('.tutbtn'); await page.waitForSelector('.tutb'); await page.waitForTimeout(500);
    const a = await page.evaluate(() => window.__img); await page.waitForTimeout(500); ok(a > 0 && await page.evaluate(() => window.__img) === a, 'reduzierte Bewegung: kein Standbild');
    ok(await page.evaluate(() => { const c = document.querySelector('.tutb canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 400) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size > 3; }), 'reduzierte Bewegung: Bild leer');
    [...new Set(errs)].forEach(e => fail('Konsole: ' + e)); await ctx.close(); console.log(id + ' fertig (' + Math.round((Date.now() - T0) / 1000) + ' s)');
  };
  await Promise.all(DEV.map(async ([name, opt]) => { await Promise.all(['de', 'en'].map(l => lauf(name, opt, l).catch(e => { bad++; console.log('  ABBRUCH ' + name + ' ' + l + ': ' + e.message); }))); }));
  await browser.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen), ' + Math.round((Date.now() - T0) / 1000) + ' s'); process.exit(bad ? 1 : 0);
})();
