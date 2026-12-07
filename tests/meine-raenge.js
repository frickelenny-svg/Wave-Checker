// Test „Meine Ränge“ mit Basis, Krone, Kategorien-Karten und eingegliedertem Lernstand (07.12.2026, Lenny; neu gestaltet 07.12.2026 abends).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/meine-raenge.js   (SHOTS=Ordner für Bildschirmfotos, NUR=Handy|PC)
// Je Gerät (Handy 390 px mit Touch, PC 1366 px mit Maus) und Spielstand (keine Ränge, gemischt, alles Gold) in hell und dunkel:
//  - Einleitung „Verdiene Ränge pro Muster und Übung.“, kein Datumshinweis, kein „Ein erreichter Rang bleibt“.
//  - Krone mit 7 Zacken, gold genau für die Kategorien ab Gold, „x von 7“; alles Gold: volle Krone, „Elliott-Meister“, Konfetti.
//  - Basis oben (offen gestrichelt), gepunktete Goldlinie zur Krone; links 6 Muster, rechts 6 Spielmodi; Karten und geschwungene Linien in der
//    Rangfarbe, offen grau gestrichelt, Linien enden an den Karten; PC Krone zwischen den Spalten, Handy darüber; Balken zum nächsten Rang.
//  - Keine Blautöne (Seite, Kopfzeile, Blatt), heller Modus weißer Hintergrund, Gold als Akzent; keine Begriffe Baum/Stamm/Ast.
//  - Vorschlagskarte (lsFocus): Name, Grund, Medaille in der Rangfarbe, „Üben“ startet „Gezielt üben“ für dieses Muster.
//  - Nichts ragt aus dem Bild, Knoten überlappen nicht, Texte nicht abgeschnitten, Kontrast der Texte ≥ 4,5:1, keine Regel-IDs.
//  - Echte Tipps: Knoten → Blatt mit Fortschritt, Lernstand, häufigsten Fehlern, „Gezielt üben“ (startet die Serie); Modus- und Wurzel-Knoten;
//    Muster-Detail und „← Meine Ränge“ zurück zum Knoten; Rang-Blatt nur noch ein Einstieg; lernstand() und ?lernstand=1 führen hierher.
//  - Wechsel hell ↔ dunkel per Knopf in der Kopfzeile: Farben wechseln, Kontrast bleibt.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8811, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]]
  .filter(d => !process.env.NUR || d[0] === process.env.NUR);
const CATS = ['Grundbegriffe & Fibonacci', 'Impuls', 'Zigzag', 'Flats', 'Dreiecke', 'Diagonalen', 'Komplexe Korrekturen'];
const STATES = {
  keine: { ranks: {}, gold: 0 },
  gemischt: { ranks: { rank: { Impuls: 3, Zigzag: 1, Flats: 2, 'Grundbegriffe & Fibonacci': 3, Diagonalen: 4 }, mr: { count: 2, find: 1, blitz: 4 }, mo: { count: { solved: 35, noTip: 5 } },
    ex: { Flats: { solved: 31, noTip: 4, hard: 1 } } }, gold: 3 },
  gold: { ranks: { rank: Object.fromEntries(CATS.map((c, i) => [c, i % 3 ? 3 : 4])), master: true, mr: { count: 3, find: 3, recog: 4, sub: 3, progn: 3, blitz: 4 } }, gold: 7 }
};
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0; const t0 = Date.now();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const tapSel = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      if (!b) return fail('nicht gefunden: ' + sel); await page.waitForTimeout(150); if (touch) await page.touchscreen.tap(b[0], b[1]); else await page.mouse.click(b[0], b[1]); await page.waitForTimeout(350); };
    const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + n + '.png'), fullPage: true }); };
    await page.goto('http://localhost:' + PORT + '/');
    for (const [st, S] of Object.entries(STATES)) {
      await page.evaluate(([R, st]) => { localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.path', JSON.stringify({ learn: 1 }));
        localStorage.setItem('waveChecker.ranks', JSON.stringify(R)); localStorage.setItem('waveChecker.rankNew', JSON.stringify({ v: 2, u: {}, s: {}, pa: 0 }));
        if (st === 'gemischt') { // Lernstand mit Fehlern bei Flats und in „Chart durchzählen“
          const id = Object.keys(PAT.fr.rules)[0], id2 = Object.keys(PAT.fe.rules)[1], now = Date.now(), l = [];
          for (let i = 0; i < 8; i++) l.push({ i: 'a' + i, t: now - i * 36e5, m: i % 2 ? 'count' : 'find', p: i < 5 ? 'fr' : 'fe', r: i % 3 ? 'f' : 'e', x: i % 3 ? [i < 5 ? id : id2] : [] });
          localStorage.setItem('waveChecker.lernstand', JSON.stringify({ v: 1, a: null, q: [], l })); }
        localStorage.setItem('waveChecker.theme', 'light'); }, [S.ranks, st]);
      await page.reload(); await page.waitForFunction(() => document.querySelector('.home,.hstart')); await page.waitForTimeout(300);
      // Einstieg über das Rang-Blatt (nur noch ein Knopf, keine Zeile „Mein Lernstand“)
      await tapSel('#rkb'); ok(await page.evaluate(() => !document.querySelector('#rkls') && /Meine Ränge/.test(document.querySelector('.rks .rkall').textContent)), st + ': Rang-Blatt hat noch den alten Lernstand-Einstieg');
      await tapSel('.rks .rkall'); await page.waitForSelector('#view .mr');
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') { await tapSel('#theme'); await page.waitForTimeout(200); ok(await page.evaluate(() => isDark()), 'Dunkelmodus nicht aktiv'); }
        const r = await page.evaluate(() => {
          const lum = c => { let v; const m = c.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/); v = m ? m.slice(1, 4).map(Number) : c.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => +x / 255);
            v = v.map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
          const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
          const bgOf = e => { while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; e = e.parentElement; } return 'rgb(255,255,255)'; };
          const v = document.querySelector('#view'), cs = getComputedStyle(document.body), rc = lv => lv ? cs.getPropertyValue('--r' + lv).trim() : cs.getPropertyValue('--rk0').trim();
          const toRgb = c => { const d = document.createElement('i'); d.style.color = c; document.body.appendChild(d); const x = getComputedStyle(d).color; d.remove(); return x; };
          const nodes = [...v.querySelectorAll('.mrn')].map(b => { const lv = +(b.className.match(/\br(\d)\b/) || [0, 0])[1], k = b.dataset.mn, R = b.getBoundingClientRect(), bc = getComputedStyle(b).borderTopColor,
            t = b.querySelector('b'), rr = b.querySelector('.mrr'), bg = bgOf(b);
            const want = k.startsWith('mo:') ? moRank(k.slice(3)) : (rLoad().rank || {})[k.slice(2)] || 0;
            return { k, lv, want, side: b.classList.contains('l') ? 'l' : b.classList.contains('r') ? 'r' : 'w', R: [R.left, R.top, R.right, R.bottom], bc, rc: toRgb(rc(lv)), h: R.height,
              clip: t.scrollWidth > t.clientWidth + 1 || b.scrollWidth > b.clientWidth + 1, cT: con(getComputedStyle(t).color, bg), cR: con(getComputedStyle(rr).color, bg), bg }; });
          const M = v.querySelector('#mrmap').getBoundingClientRect();
          const lines = [...v.querySelectorAll('.mrln')].map(p => { const b = v.querySelector('[data-mn="' + p.dataset.k + '"]'), lv = +(p.className.baseVal.match(/\br(\d)\b/) || [0, 0])[1], n = p.getAttribute('d').match(/-?[\d.]+/g).map(Number),
            B = b.getBoundingClientRect(), ex = n[n.length - 2] + M.left, ey = n[n.length - 1] + M.top, st = getComputedStyle(p);
            return { k: p.dataset.k, lv, blv: +(b.className.match(/\br(\d)\b/) || [0, 0])[1], c: st.stroke, rc: toRgb(rc(lv)), dash: st.strokeDasharray, end: Math.abs(ey - (B.top + B.height / 2)) <= 2 && (Math.abs(ex - B.left) <= 2 || Math.abs(ex - B.right) <= 2) }; });
          const bl = v.querySelector('.mrbl'), blS = bl && getComputedStyle(bl), gold = toRgb(cs.getPropertyValue('--mrg').trim());
          const cr = v.querySelector('.mrcr').getBoundingClientRect(), cl = v.querySelector('.mrcol.l .mrn').getBoundingClientRect(), crr = v.querySelector('.mrcol.r .mrn').getBoundingClientRect();
          const root = v.querySelector('.mrn.w'), rootDash = getComputedStyle(root).borderTopStyle, rootLv = (rLoad().rank || {})['Grundbegriffe & Fibonacci'] || 0;
          // Blautöne: Farbton 200–260° mit Sättigung (Platin ist Türkis, rund 188°)
          const blue = c => { const m = c.match(/[\d.]+/g); if (!m || (m.length > 3 && +m[3] === 0)) return false; const [r, g, b] = m.slice(0, 3).map(x => +x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            if (mx - mn < .2) return false; /* Silber #8C9AB0 (Blaugrau, Vorgabe) zählt nicht */ let h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360; return h >= 200 && h <= 260; };
          const blues = [...document.querySelectorAll('header *, #view *')].filter(e => e.getClientRects().length).flatMap(e => { const st = getComputedStyle(e);
            return [st.color, st.backgroundColor, st.borderTopColor, st.fill, st.stroke].filter(c => c && c !== 'none' && blue(c)).map(c => (e.id || e.className.baseVal || e.className || e.tagName) + ' ' + c); });
          const sug = v.querySelector('#mrsug'), F = lsFocus(), sugLv = F ? (rLoad().rank || {})[RCAT[F.p]] || 0 : 0;
          const teeth = [...v.querySelectorAll('.mrz')].map(z => ({ on: z.classList.contains('on'), c: z.dataset.mz, fill: getComputedStyle(z.querySelector('path')).fill }));
          const txt = v.innerText;
          return { intro: (v.querySelector('.mri') || {}).textContent, txt, nodes, lines, bl: !!bl && blS.stroke === gold && blS.strokeDasharray !== 'none', rootDash, rootLv, blues,
            beside: cr.left >= cl.right - 1 && cr.right <= crr.left + 1, above: cr.bottom <= Math.min(cl.top, crr.top) + 1,
            sug: sug && { name: sug.querySelector('b').textContent, why: sug.querySelector('.mrsx span').textContent, lv: +(sug.querySelector('.mrsm2').className.match(/\br(\d)\b/) || [0, 0])[1], btn: sug.querySelector('button').textContent, fp: F && lsTitle(F.p) }, sugLv,
            teeth, gold3: gold, full: !!v.querySelector('.mrcr.full'),
            title: (v.querySelector('.mrct') || {}).textContent || '', cnt: (v.querySelector('.mrcn') || {}).textContent || '', wide: document.documentElement.scrollWidth <= innerWidth + 1,
            bg: getComputedStyle(document.body).backgroundColor, cHint: con(getComputedStyle(v.querySelector('.mrhint')).color, bgOf(v.querySelector('.mrhint'))),
            rank: CATS => CATS };
        });
        const tag = st + '/' + theme;
        ok(r.intro === 'Verdiene Ränge pro Muster und Übung.', tag + ': Einleitung „' + r.intro + '“');
        ok(!/Ein erreichter Rang bleibt|ab dem \d|gezählt ab/.test(r.txt), tag + ': alter Hinweis (Datum/„Rang bleibt“) noch da');
        ok(!/\b(IMP|ZZ|FR|FE|FRU|DRE|DL|DB|DE|WX|W4|KOM|SUB)-\d/.test(r.txt), tag + ': Regel-ID auf der Seite');
        ok(r.teeth.length === 7, tag + ': ' + r.teeth.length + ' Zacken statt 7');
        ok(r.teeth.filter(z => z.on).length === S.gold, tag + ': gold ' + r.teeth.filter(z => z.on).length + ' statt ' + S.gold);
        ok(r.teeth.every(z => !z.on || z.fill === r.gold3) && r.teeth.every(z => z.on || z.fill !== r.gold3), tag + ': Zacken-Farbe falsch');
        if (S.gold === 7) ok(r.full && r.title === 'Elliott-Meister', tag + ': keine volle Krone mit Titel');
        else ok(!r.full && new RegExp('^' + S.gold + ' / 7').test(r.cnt) && r.title === 'Elliott-Meister', tag + ': Zähler „' + r.cnt + '“ / „' + r.title + '“');
        const L = r.nodes.filter(n => n.side === 'l'), Rn = r.nodes.filter(n => n.side === 'r'), W = r.nodes.filter(n => n.side === 'w');
        ok(L.length === 6 && Rn.length === 6 && W.length === 1, tag + ': Knoten ' + L.length + '/' + Rn.length + '/' + W.length);
        ok(L.map(n => n.k.slice(2)).join() === 'Impuls,Zigzag,Flats,Diagonalen,Dreiecke,Komplexe Korrekturen', tag + ': Reihenfolge links ' + L.map(n => n.k).join());
        ok(Rn.every(n => n.k.startsWith('mo:')), tag + ': rechte Spalte nicht die Spielmodi');
        r.nodes.forEach(n => { ok(n.lv === n.want, tag + ': ' + n.k + ' Rang ' + n.lv + ' statt ' + n.want); ok(n.bc === n.rc, tag + ': ' + n.k + ' Rahmen ' + n.bc + ' statt ' + n.rc);
          ok(!n.clip, tag + ': ' + n.k + ' Text abgeschnitten'); ok(n.h >= 44, tag + ': ' + n.k + ' zu klein'); ok(n.cT >= 4.5 && n.cR >= 4.5, tag + ': ' + n.k + ' Kontrast ' + n.cT.toFixed(2) + '/' + n.cR.toFixed(2));
          ok(n.R[0] >= 0 && n.R[2] <= (opt.viewport.width), tag + ': ' + n.k + ' ragt aus dem Bild'); });
        for (let i = 0; i < r.nodes.length; i++) for (let j = i + 1; j < r.nodes.length; j++) { const a = r.nodes[i].R, b = r.nodes[j].R;
          ok(a[2] <= b[0] + .5 || b[2] <= a[0] + .5 || a[3] <= b[1] + .5 || b[3] <= a[1] + .5, tag + ': ' + r.nodes[i].k + ' überlappt ' + r.nodes[j].k); }
        ok(r.lines.length === 12, tag + ': ' + r.lines.length + ' Linien statt 12');
        r.lines.forEach(l => { ok(l.lv === l.blv && l.c === l.rc, tag + ': Linie ' + l.k + ' ' + l.c + ' statt ' + l.rc); ok(l.lv ? l.dash === 'none' : l.dash !== 'none', tag + ': Linie ' + l.k + ' gestrichelt falsch');
          ok(l.end, tag + ': Linie ' + l.k + ' endet nicht an der Karte'); });
        ok(r.bl, tag + ': keine gepunktete Goldlinie Basis → Krone');
        ok(r.rootLv ? r.rootDash === 'solid' : r.rootDash === 'dashed', tag + ': Basis-Rand ' + r.rootDash);
        ok(name === 'PC' ? r.beside : r.above, tag + ': Krone falsch platziert');
        ok(!r.blues.length, tag + ': Blautöne: ' + r.blues.slice(0, 4).join(' | '));
        ok(!/\b(Baum|Stamm|Ast|Äste)\b/.test(r.txt), tag + ': Baum-Begriff auf der Seite');
        ok(/\d+ von 13 mit Rang/.test(r.txt), tag + ': „x von 13 mit Rang“ fehlt');
        ok(r.sug && r.sug.name === r.sug.fp && r.sug.btn === 'Üben' && r.sug.lv === r.sugLv && /^(Größte Baustelle · (\d+ % sicher|erst .+)|Nächster Schritt · noch nicht geübt|Schwächstes Muster · .+)$/.test(r.sug.why), tag + ': Vorschlagskarte ' + JSON.stringify(r.sug));
        if (theme === 'light') ok(r.bg === 'rgb(255, 255, 255)', tag + ': Hintergrund nicht weiß (' + r.bg + ')');
        ok(r.wide, tag + ': Seite breiter als der Bildschirm'); ok(r.cHint >= 4.5, tag + ': Hinweis Kontrast');
        if (theme === 'light') S.lightBg = r.bg; else ok(r.bg !== S.lightBg, tag + ': Hintergrund wechselt nicht');
        if (S.gold === 7 && theme === 'light') ok(await page.evaluate(() => !!document.querySelector('.mrconf') || window.__conf), tag + ': keine Feier-Animation');
        await shot(st + '-' + theme);
      }
      await tapSel('#theme'); await page.waitForTimeout(150);
      // Knoten antippen
      if (st === 'gemischt') {
        await tapSel('[data-mn="c:Flats"]');
        const sh = await page.evaluate(() => { const o = document.querySelector('.mrs'); return o && { t: o.textContent, rows: o.querySelectorAll('[data-lsp]').length, errs: o.querySelectorAll('.lsrl li').length, why: o.querySelectorAll('[data-why]').length, go: !!o.querySelector('#mrgo'), bar: !!o.querySelector('.rkbar') }; });
        ok(sh && /Bis Gold/.test(sh.t) && sh.bar, 'Flats: kein Fortschritt zum nächsten Rang');
        ok(sh && sh.rows === 3, 'Flats: Lernstand-Zeilen ' + (sh && sh.rows));
        ok(sh && sh.errs >= 1 && sh.why >= 1, 'Flats: keine häufigsten Fehler mit „Warum?“');
        ok(sh && /Gezielt üben/.test(sh.t) && sh.go, 'Flats: kein „Gezielt üben“');
        ok(sh && !/\b(FR|FE|FRU)-\d/.test(sh.t), 'Flats: Regel-ID im Blatt');
        await shot('blatt-flats');
        await tapSel('.mrs [data-lsp="fr"]'); ok(await page.evaluate(() => !!document.querySelector('#view .lsd') && !document.querySelector('.mrs') && /Meine Ränge/.test(document.querySelector('#lsbk').textContent)), 'Muster-Detail nicht geöffnet');
        await tapSel('#lsbk'); ok(await page.evaluate(() => !!document.querySelector('#view .mr') && !!document.querySelector('.mrs') && /Flats/.test(document.querySelector('.mrs h2').textContent)), '„← Meine Ränge“ führt nicht zurück zum Knoten');
        await tapSel('.mrs #mrgo'); ok(await page.evaluate(() => !!LSU && !document.querySelector('#lsub').hidden && !document.querySelector('.mrs')), '„Gezielt üben“ startet keine Serie');
        await page.evaluate(() => { lsuStop(); ranks(); }); await page.waitForTimeout(200);
        await tapSel('[data-mn="mo:count"]');
        const ms = await page.evaluate(() => { const o = document.querySelector('.mrs'); return o && { t: o.textContent, play: !!o.querySelector('#mrplay') }; });
        ok(ms && /Bis Gold/.test(ms.t) && /Noch 25 gelöste Runden/.test(ms.t) && /Noch 5 Runden ohne Tipp/.test(ms.t), 'Modus: Fortschritt fehlt (' + (ms && ms.t.slice(0, 120)) + ')');
        ok(ms && ms.play && /Häufigste Fehler/.test(ms.t) && /Gezielt üben/.test(ms.t), 'Modus: Spielen/Fehler/Gezielt üben fehlt');
        await shot('blatt-modus');
        await page.keyboard.press('Escape'); await page.waitForTimeout(150); ok(await page.evaluate(() => !document.querySelector('.mrs')), 'Esc schließt das Blatt nicht');
        await tapSel('[data-mn="c:Grundbegriffe & Fibonacci"]'); ok(await page.evaluate(() => { const o = document.querySelector('.mrs'); return o && !!o.querySelector('[data-eq]') && /Höchster Rang|Bis Platin/.test(o.textContent) && /Basis/.test(o.textContent) && !/Stamm/.test(o.textContent); }), 'Basis: kein Quiz/Fortschritt');
        await tapSel('.mrs .rkx'); ok(await page.evaluate(() => !document.querySelector('.mrs')), 'Schließen-Knopf geht nicht');
        // Vorschlagskarte: „Üben“ startet „Gezielt üben“ für genau das vorgeschlagene Muster
        { const p = await page.evaluate(() => lsFocus().p); await tapSel('#mrsugb'); ok(await page.evaluate(p => !!LSU && LSU.p === p && !document.querySelector('#lsub').hidden, p), '„Üben“ startet nicht „Gezielt üben“ für ' + p);
          await page.evaluate(() => { lsuStop(); ranks(); }); await page.waitForTimeout(200); }
        // Umleitungen
        await page.evaluate(() => { home(); lernstand(); }); ok(await page.evaluate(() => !!document.querySelector('#view .mr')), 'lernstand() führt nicht zu „Meine Ränge“');
        await page.goto('http://localhost:' + PORT + '/?lernstand=1'); await page.waitForSelector('#view .mr', { timeout: 6000 }).catch(() => fail('?lernstand=1 öffnet „Meine Ränge“ nicht'));
      }
    }
    ok(!errs.length, 'Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // Bewegung reduzieren: keine Feier, Krone ohne Animation
  { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(R => { localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.ranks', JSON.stringify(R)); }, STATES.gold.ranks);
    await page.reload(); await page.waitForTimeout(300); await page.evaluate(() => ranks()); await page.waitForTimeout(100);
    const m = await page.evaluate(() => ({ conf: !!document.querySelector('.mrconf'), an: getComputedStyle(document.querySelector('.mrcs')).animationName }));
    checks++; if (m.conf || m.an !== 'none') { bad++; console.log('  FEHLER reduzierte Bewegung: ' + JSON.stringify(m)); } await ctx.close(); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
