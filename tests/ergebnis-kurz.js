// Test „Eigenen Chart prüfen“: kurzes Ergebnis zum Prüfen fremder Zählungen (seit 20.12.2026, Lenny).
// Aufruf im Repo-Ordner: node tests/ergebnis-kurz.js   (Playwright nötig; PWCH=msedge bzw. PWCH=chrome; NUR=Handy|PC; SHOTS=Ordner für Bildschirmfotos)
// Handy (390 px, Touch) und PC (Maus), je Deutsch und Englisch:
//  gold     Impuls, Welle 3 innen mit Regelbruch, Welle 5 dreiteilig → „✓ Keine Regel verletzt · 2 Warnsignale“, zwei nummerierte Einträge in Orange/Gelb,
//           keine Zeile „verletzt keine harte Regel“, Faustregeln eingeklappt, Nummern und Wellen im Chart in derselben Farbe, Tipp Liste → Chart und Chart → Liste,
//           Grenzlinien ohne langen Text, nur eine Wellengröße, Hinweis „Die App prüft …“ genau einmal
//  teil34   Teil-Zählung Ende 2 → 3 → 4 auf einem Chart, in dem Welle 4 ins Gebiet von Welle 1 läuft: kein Fehler (Überschneidung ist ohne Welle 1 nicht prüfbar),
//           „Nicht prüfbar ohne Welle 1“ in den Details; dieselbe Kurve voll gezählt: Regelverstoß IMP-3 rot mit Nummer ①, Punkt in derselben Farbe umrandet
//  teilbc   Teil-Zählung Ende A → B → C (C ohne neues Hoch, als Running Flat möglich): kein Fehler, „Nicht prüfbar ohne Welle A“
//  teilen   Handy: Teilen-Menü mit Bild und Kurzfassung (Attrappe von navigator.share), Text in der Zwischenablage; PC: Bild gespeichert, „Text kopiert“;
//           Kurzfassung höchstens 250 Zeichen, ohne Link und Regel-IDs, in der Sprache der App
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8797, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// Charts: Linie durch die Wendepunkte aller Teilwellen; je Hauptwelle die Teilwellen (erster Wert = Start)
const CH = {
  gold: [[0, 20, 12, 34, 28, 40], [40, 28, 34, 24], [24, 64, 49, 94, 44, 124], [124, 108, 116, 100], [100, 130, 115, 150]],
  teil34: [[0, 20, 12, 34, 28, 40], [40, 28, 34, 24], [24, 54, 39, 94, 79, 124], [124, 90, 105, 36], [36, 60, 50, 95, 85, 120]],
  teilbc: [[0, 30, 20, 45, 38, 60], [60, 45, 52, 40], [40, 50, 44, 55]] };
const MK = W => { const P = [W[0][0]], main = [0]; W.forEach(w => { w.slice(1).forEach(v => P.push(v)); main.push(P.length - 1); });
  const T = [0]; for (let i = 1; i < P.length; i++) T.push(T[i - 1] + 6 + Math.abs(P[i] - P[i - 1]) * 1.2);
  const W0 = 1100, H0 = 600, mn = Math.min(...P), mx = Math.max(...P), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), piv: main.map((i, k) => ({ x: xOf(T[i]), hl: k ? (P[i] > P[main[k - 1]] ? 'h' : 'l') : 'l' })), main,
    all: P.map((p, i) => ({ x: xOf(T[i]), hl: i ? (p > P[i - 1] ? 'h' : 'l') : 'l' })) }; };
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV.filter(d => !process.env.NUR || d[0] === process.env.NUR)) for (const lang of ['de', 'en']) {
    const ctx = await browser.newContext({ ...opt, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch, en = lang === 'en';
    const D = name + '/' + lang, fail = m => { bad++; console.log('  FEHLER ' + D + ': ' + m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    // Teilen: Handy mit Attrappe (Datei + Text teilbar), PC ohne Teilen-Menü
    await ctx.addInitScript(mob => { window.__sh = [];
      if (mob) { navigator.canShare = d => !!(d && d.files && d.files.length); navigator.share = d => { window.__sh.push({ files: (d.files || []).map(f => f.type + ':' + f.size), text: d.text, url: d.url }); return Promise.resolve(); }; }
      else { try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); } catch (_) {} } }, touch);
    await page.goto('http://localhost:' + PORT + '/' + (en ? '?lang=en' : '')); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    const tap = async sel => { const el = await page.$(sel); if (!el) return false; await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(450); const b = await el.boundingBox(); /* Mitte: sonst liegt es unter der festen Leiste unten */
      if (touch) await page.touchscreen.tap(b.x + Math.min(20, b.width / 2), b.y + b.height / 2); else await page.mouse.click(b.x + Math.min(20, b.width / 2), b.y + b.height / 2); await page.waitForTimeout(350); return true; };
    const load = async key => { const G = await page.evaluate(MK, CH[key]); await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg'); return G; };
    const put = (G, z, from, idx, list) => page.evaluate(([piv, z, from, idx]) => { const I = PGS.img, P = I.path; idx.forEach((k, j) => { const q = piv[k], x0 = Math.round(q.x * I.crop.f); let best = null;
      for (let x = Math.max(0, x0 - 3); x <= Math.min(I.w - 1, x0 + 3); x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (q.hl === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
      if (best) PGS.fadd(z, from + j, best.x, I.h - best.v - .5, j ? undefined : 'neu'); }); return PGS.FR().pts.map(q => q.i); }, [list || G.piv, z, from, idx]);
    const check = async () => { await page.evaluate(() => document.querySelector('#fchk').click()); await page.waitForTimeout(150); n++;
      return page.evaluate(() => { const fb = document.querySelector('#fb'), li = [...fb.querySelectorAll('.ocf')];
        return { res: PGS.res, text: fb.textContent, sum: (fb.querySelector('.ocsum') || {}).textContent || '', li: li.map(e => ({ n: e.querySelector('.ocfn').textContent, bg: e.querySelector('.ocfn').style.background, fg: e.querySelector('.ocfn').style.color, t: e.textContent, b: e.classList.contains('b') })),
          det: !!fb.querySelector('details.ocdet'), detOpen: !!fb.querySelector('details.ocdet[open]'), detText: (fb.querySelector('details.ocdet') || {}).textContent || '', notes: document.querySelectorAll('#view .ocnote').length,
          badges: [...document.querySelectorAll('#svg .ocbg')].map(g => ({ f: +g.dataset.f, c: g.querySelector('.ocmk').getAttribute('fill'), n: g.querySelector('text').textContent.replace('!', '') })),
          bands: [...document.querySelectorAll('#svg .ocfb')].map(r => ({ f: +r.dataset.f, fill: r.style.fill })), lineTxt: document.querySelectorAll('#svg .pgilt').length, lines: [...document.querySelectorAll('#svg .pgil')].length,
          gl: [...fb.querySelectorAll('[data-gl]')].map(b => b.textContent) }; }); };
    const hx = c => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(c); return m ? '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : String(c).toUpperCase(); };

    // ---- gold: zwei Warnsignale, keine Regel verletzt
    let G = await load('gold'); await put(G, 'N', 0, [0, 1, 2, 3, 4, 5]); let r = await check();
    const SUM = en ? /No rule broken · 2 warning signs/ : /Keine Regel verletzt · 2 Warnsignale/;
    if (!SUM.test(r.sum)) fail('gold: Zusammenfassung „' + r.sum + '“');
    if (r.li.length !== 2 || r.li.some(x => x.b)) fail('gold: ' + r.li.length + ' Einträge statt 2 Warnsignale: ' + JSON.stringify(r.li.map(x => x.t)));
    if (/verletzt keine harte Regel|breaks no hard rule/.test(r.text)) fail('gold: Zeile „verletzt keine harte Regel“ noch da');
    if (!r.det || r.detOpen) fail('gold: Faustregeln nicht eingeklappt'); if (!/Faustregeln|rules of thumb/i.test(r.text)) fail('gold: „Details (Faustregeln)“ fehlt');
    if (r.notes !== 1) fail('gold: Hinweis „Die App prüft …“ ' + r.notes + '× statt 1×');
    if (r.li.some(x => x.t.length > 220)) fail('gold: Eintrag zu lang: ' + r.li.map(x => x.t.length));
    if (!r.li.some(x => (en ? /Wave 3, inside/ : /Welle 3, innen/).test(x.t))) fail('gold: „Welle 3, innen“ fehlt: ' + r.li.map(x => x.t).join(' | '));
    const cols = r.li.map(x => hx(x.bg)); if (new Set(cols).size !== cols.length) fail('gold: Farben nicht verschieden ' + cols);
    r.li.forEach((x, i) => { if (con(hx(x.bg), hx(x.fg)) < 3) fail('gold: Kontrast Nummer ' + x.n + ' ' + con(hx(x.bg), hx(x.fg)).toFixed(2)); });
    if (r.badges.length !== 2 || r.badges.some(b => hx(b.c) !== cols[b.f] || b.n !== String(b.f + 1))) fail('gold: Nummern im Chart passen nicht zur Liste ' + JSON.stringify(r.badges) + ' ' + cols);
    if (r.bands.length !== 2 || r.bands.some(b => hx(b.fill) !== cols[b.f])) fail('gold: Wellen nicht in der Farbe des Befunds ' + JSON.stringify(r.bands));
    if (r.lineTxt) fail('gold: lange Texte an den Grenzlinien');
    // Tipp auf Eintrag 2 → im Chart hervorgehoben; Tipp auf Nummer 1 im Chart → Eintrag 1 markiert
    await tap('#fb .ocf[data-f="1"] .ocft'); await page.waitForTimeout(1000);
    let h = await page.evaluate(() => ({ on: [...document.querySelectorAll('#svg .ocfb.on')].map(r => +r.dataset.f), li: [...document.querySelectorAll('#fb .ocf.on')].map(e => +e.dataset.f), view: (() => { const b = document.querySelector('#pgc').getBoundingClientRect(); return b.top < innerHeight && b.bottom > 0; })() }));
    if (h.on.join() !== '1' || !h.view) fail('gold: Tipp auf Eintrag 2 hebt nicht im Chart hervor ' + JSON.stringify(h));
    const bp = await page.evaluate(() => { const g = document.querySelector('#svg .ocbg[data-f="0"] .ocmk'), b = g.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    if (touch) await page.touchscreen.tap(bp.x, bp.y); else await page.mouse.click(bp.x, bp.y); await page.waitForTimeout(900);
    h = await page.evaluate(() => { const e = document.querySelector('#fb .ocf.on'), b = e && e.getBoundingClientRect(); return { li: e ? +e.dataset.f : -1, vis: !!b && b.top >= 0 && b.bottom <= innerHeight }; });
    if (h.li !== 0 || !h.vis) fail('gold: Tipp auf Nummer ① im Chart springt nicht zum Eintrag ' + JSON.stringify(h));
    // Grenzlinien: Wahl der Wellengröße, „aus“
    if (r.gl.length && r.lines) { await tap('#fb [data-gl="0"]'); const l0 = await page.evaluate(() => document.querySelectorAll('#svg .pgil').length); if (l0) fail('gold: Grenzlinien „aus“ blendet nicht aus'); await tap('#fb [data-gl]'); }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'gold-' + name + '-' + lang + '.png'), fullPage: true });

    // ---- teilen (mit dem gold-Ergebnis)
    const before = await page.evaluate(() => window.__sh.length); const dlP = touch ? null : page.waitForEvent('download', { timeout: 2500 }).catch(() => null);
    await tap('#ocshm'); await tap(touch ? '#ocshare' : '#ocimg'); await page.waitForTimeout(1200); let img = null;
    if (!touch) { /* PC (20.12.2026): Bild in der Zwischenablage, dann „Text kopieren“ aus der Meldung */ img = await page.evaluate(async () => { try { const it = await navigator.clipboard.read(); const ty = it[0].types; if (!ty.includes('image/png')) return { ty }; const b = await it[0].getType('image/png'), bm = await createImageBitmap(b); return { ty, w: bm.width, h: bm.height, size: b.size, toast: document.querySelector('#toast').textContent, vis: document.querySelector('#toast').classList.contains('show') }; } catch (e) { return { err: e.message }; } });
      if (!img || !img.w || img.w < 300 || img.h < 200 || !img.vis || !(en ? /Image copied\. Paste it into X/ : /Bild kopiert\. In X einfügen/).test(img.toast)) fail('teilen: Bild nicht in der Zwischenablage ' + JSON.stringify(img));
      if (!(await page.$('#octxt2'))) fail('teilen: Knopf „Text kopieren“ in der Meldung fehlt'); else await tap('#octxt2'); await page.waitForTimeout(400); }
    const dl = dlP && await dlP;
    const sh = await page.evaluate(async () => { let clip = null; try { clip = await navigator.clipboard.readText(); } catch (e) { clip = 'ERR ' + e.message; } return { last: PGS.lastShare, calls: window.__sh, clip, toast: (document.querySelector('#toast') || {}).textContent }; });
    const txt = sh.last && sh.last.text || '';
    if (!(en ? /^Rule check: Main waves follow the rules ✓/ : /^Regelcheck: Hauptwellen regelkonform ✓/).test(txt)) fail('teilen: Kurzfassung beginnt falsch: ' + txt);
    if (txt.length > 250 || /https?:|\b(IMP|ZZ|SUB|FR|FE|DRE|WX)-\d/.test(txt)) fail('teilen: zu lang, Link oder Regel-ID: ' + txt);
    if ((txt.match(/⚠/g) || []).length !== 2) fail('teilen: nicht beide Warnsignale in der Kurzfassung: ' + txt);
    if (en && /Welle|Teilwelle|innen|verletzt|wirkt/.test(txt)) fail('teilen: deutsche Wörter in der englischen Kurzfassung: ' + txt);
    if (sh.clip !== txt) fail('teilen: Zwischenablage „' + sh.clip + '“');
    if (touch) { const c = sh.calls[before]; if (!c || !c.files.length || !/^image\/png:\d+/.test(c.files[0]) || c.text !== txt || c.url) fail('teilen: Teilen-Menü bekam nicht Bild + Text ' + JSON.stringify(c)); }
    else { if (dl) fail('teilen: PC lädt beim Kopieren herunter'); if (!(en ? /text copied/i : /Text kopiert/).test(sh.toast || '')) fail('teilen: Meldung „Text kopiert“ fehlt: ' + sh.toast); }
    console.log('   ' + D + ' Kurzfassung (' + txt.length + '): ' + txt);

    // ---- Vorschau (Galerie-Kachel .zl.zlsm.glzl und Feed .zl): Zählung in drei Größen, als Ganzes verkleinert, Labels im Bild und ohne Überlappung,
    //      keine Texte an den Grenzlinien; Galerie-Titel nach dem Muster der größten Zählung
    G = await load('gold'); await put(G, 'N', 0, [0, 1, 2, 3, 4, 5]);
    const sub3 = []; for (let i = G.main[2]; i <= G.main[3]; i++) sub3.push(i); await put(G, 'N', 0, sub3.map((_, j) => j), G.all);
    const sub1 = []; for (let i = G.main[0]; i <= G.main[1]; i++) sub1.push(i); await put(G, 'N', 0, sub1.map((_, j) => j), G.all);
    // dritte Größe: Teilwellen der Welle (3) in Welle 3 (Welle 3 innen hat 5 Teilwellen, deren erste hier eine Linie ist) – stattdessen ABC in Welle 4
    const sub4 = []; for (let i = G.main[3]; i <= G.main[4]; i++) sub4.push(i); await put(G, 'ABC', 0, sub4.map((_, j) => j), G.all);
    await put(G, 'N', 0, [0, 1], [G.all[0], G.all[G.all.length - 1]]); /* Welle ① über alles: das Muster wird Größe 2, die Teilwellen Größe 3 */
    r = await check(); const lv = await page.evaluate(() => [...new Set(Object.values(PGS.levels()))].sort());
    if (lv.length < 3) fail('vorschau: nur Größen ' + lv);
    const pv = await page.evaluate(() => { const D = PGS.data(), out = {}; D.res && (out.title = glTitle(D));
      [['gl', 'zl zlsm glzl', 170], ['feed', 'zl', Math.min(560, innerWidth - 32)]].forEach(([k, cls, w]) => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px';
        const z = document.createElement('div'); z.className = cls; z.dataset.zl = 'test' + k; el.appendChild(z); document.body.appendChild(el); ZLD['test' + k] = { D, url: PGS.img.url }; zlFill(el);
        const sv = z.querySelector('svg'), b = sv.getBoundingClientRect(), L = [...sv.querySelectorAll('text.lab')].map(t => { const r = t.getBoundingClientRect(); return { x0: r.left, x1: r.right, y0: r.top, y1: r.bottom, h: r.height }; });
        const ov = []; L.forEach((a, i) => L.slice(i + 1).forEach(c => { const ox = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), oy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0); if (ox > 1 && oy > 1) ov.push([ox, oy]); }));
        out[k] = { w: b.width, n: L.length, out: L.filter(a => a.x0 < b.left - .5 || a.x1 > b.right + .5 || a.y0 < b.top - .5 || a.y1 > b.bottom + .5).length, ov: ov.length, maxH: Math.max(0, ...L.map(a => a.h)), lt: sv.querySelectorAll('.pgilt').length };
        el.remove(); }); return out; });
    for (const k of ['gl', 'feed']) { const p = pv[k]; if (!p.n) fail('vorschau ' + k + ': keine Labels');
      if (p.out) fail('vorschau ' + k + ': ' + p.out + ' Labels ragen hinaus'); if (p.ov) fail('vorschau ' + k + ': ' + p.ov + ' Labels überlappen'); if (p.lt) fail('vorschau ' + k + ': Text an Grenzlinien');
      if (p.maxH > (k === 'gl' ? 10 : 15)) fail('vorschau ' + k + ': Schrift zu groß (' + p.maxH.toFixed(1) + ' px)'); }
    if (!/^(Impuls|Impulse) · /.test(pv.title || '')) fail('vorschau: Galerie-Titel „' + pv.title + '“');
    const t2 = await page.evaluate(() => glTitle({ res: { rows: [{ s: 'warn', t: 'Subwellen in Welle Y prüfen', m: 'Double Zigzag' }, { s: 'ok', t: 'regelkonform als Impuls', m: 'Impuls' }] } }));
    if (!/^Double Zigzag · /.test(t2)) fail('vorschau: Titel bei Double Zigzag oben „' + t2 + '“');
    console.log('   ' + D + ' Vorschau: Größen ' + lv + ', Kachel ' + pv.gl.n + ' Labels (max ' + pv.gl.maxH.toFixed(1) + ' px), Feed ' + pv.feed.n + ' (max ' + pv.feed.maxH.toFixed(1) + ' px), Titel „' + pv.title + '“');

    // ---- teil34: Ende 2 → 3 → 4
    G = await load('teil34'); const got = await put(G, 'N', 2, [2, 3, 4]); if (got.join() !== '2,3,4') fail('teil34: Labels ' + got);
    r = await check();
    if (r.res.errs.length || !/Keine Regel verletzt|No rule broken/.test(r.sum)) fail('teil34: Fehler gemeldet ' + JSON.stringify(r.res.errs) + ' ' + r.sum);
    if (!(en ? /Not checkable without wave 1/ : /Nicht prüfbar ohne Welle 1/).test(r.detText)) fail('teil34: „Nicht prüfbar ohne Welle 1“ fehlt: ' + r.detText);
    if (r.li.some(x => /Welle 1|wave 1/i.test(x.t))) fail('teil34: Befund braucht Welle 1: ' + r.li.map(x => x.t));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'teil34-' + name + '-' + lang + '.png'), fullPage: true });
    // dieselbe Kurve voll gezählt: Welle 4 überschneidet Welle 1
    G = await load('teil34'); await put(G, 'N', 0, [0, 1, 2, 3, 4, 5]); r = await check();
    if (r.res.errs.join() !== 'IMP-3') fail('voll: Fehler ' + JSON.stringify(r.res.errs) + ' statt IMP-3');
    if (!(en ? /1 rule violation/ : /1 Regelverstoß/).test(r.sum)) fail('voll: Zusammenfassung „' + r.sum + '“');
    const b0 = r.li[0]; if (!b0 || !b0.b || b0.n !== '1' || hx(b0.bg) !== '#C62828') fail('voll: Regelverstoß nicht rot mit Nummer 1 ' + JSON.stringify(b0));
    if (!r.badges.some(b => b.f === 0 && hx(b.c) === '#C62828')) fail('voll: rote Nummer ① fehlt im Chart');
    const ring = await page.evaluate(() => [...document.querySelectorAll('#svg circle[r="11"]')].map(c => c.getAttribute('stroke'))); if (!ring.includes('#C62828')) fail('voll: Punkt nicht in der Farbe des Befunds umrandet ' + ring);
    if (!(en ? /Main waves break a rule ✗/ : /Hauptwellen verletzen eine Regel ✗/).test(await page.evaluate(() => PGS.res.share()))) fail('voll: Kurzfassung ohne ✗');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'voll-' + name + '-' + lang + '.png'), fullPage: true });

    // ---- teilbc: Ende A → B → C, C ohne neues Hoch: als Running Flat möglich, Regeln mit dem Start von A nicht prüfbar
    G = await load('teilbc'); const gb = await put(G, 'ABC', 1, [1, 2, 3]); if (gb.join() !== '1,2,3') fail('teilbc: Labels ' + gb);
    r = await check();
    if (r.res.errs.length) fail('teilbc: Fehler ' + JSON.stringify(r.res.errs));
    if (!(en ? /Not checkable without wave A/ : /Nicht prüfbar ohne Welle A/).test(r.detText)) fail('teilbc: „Nicht prüfbar ohne Welle A“ fehlt: ' + r.detText);
    if (r.li.some(x => x.b)) fail('teilbc: Regelverstoß gemeldet');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'teilbc-' + name + '-' + lang + '.png'), fullPage: true });

    if (errs.length) fail('Konsole: ' + [...new Set(errs)].slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
