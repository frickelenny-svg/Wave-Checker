// Test „Geteilte Charts besser lesbar“ (04.12.2026, Lenny). Handy (iPhone), iPad (Touch), PC (Maus, dunkles Design), Supabase-Attrappe (PGlite).
// Beitrag mit gebautem Liniendiagramm, Zählung in vier Wellengrößen (Daten wie ocData) und Verlauf (path_data wie glPathOut), dazu ein Beitrag ohne Verlauf.
// Prüft mit echten Tipps, Mausrad und Ziehen:
//  - Übersicht im Chat: Knopf „Vergrößern“ unten rechts am Bild (≥ 36 px, im Bild), öffnet das Vollbild; Vorschau zeigt Größe 1–3, nie Größe 4
//  - Vollbild ohne Zoom: Größe 1–3 (mindestens zwei davon), keine 4; keine Labels überlappen sich, keins außerhalb der Fläche
//  - PC: Mausrad ohne Taste streckt nur die Zeitachse (um die Maus), Strg + Mausrad zoomt in beide Richtungen, Ziehen verschiebt, + / −, „Ansicht
//    zurücksetzen“, Taste +; Handy/iPad: Wischen verschiebt, zwei Finger zoomen in beide Richtungen; gezoomt erscheint Größe 4
//  - Streifen „↔ Zeitachse ziehen“ unter der Fläche (gleiche Komponente wie „Eigenen Chart prüfen“): Finger bzw. Maus nach rechts streckt, nach links
//    staucht (nur Zeitachse, um die Stelle), Doppeltipp setzt zurück
//  - „Original ausblenden“: Regler (Tastatur bzw. Tipp ans Ende) bis 100 % → weiße Fläche, nachgezeichnete Kerzen (aus post_get nachgeladen),
//    Zählung sichtbar, helle Farben auch im dunklen Design (Kontrast der Labels ≥ 4,5:1); nach Neuladen gemerkt; Beitrag ohne Verlauf: Hinweis
//  - keine Konsolenfehler
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/zaehlung-ansicht.js   (npm i playwright @electric-sql/pglite; NUR=PC, SHOTS=Ordner)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8837;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 800 } }, 'dark']];
const PV = [20, 50, 35, 55, 45, 95, 82, 95, 89, 118, 110, 130, 112, 122, 115, 119, 106, 110, 100, 160];
// Zählungen: [Zählweise, Wendepunkte, Größe]; Größe 4 ist eine Unterteilung von Welle (3) der Größe-3-Zählung
const CNT = [['N', [0, 1, 2, 11, 18, 19], 1], ['N', [2, 3, 4, 5, 6, 11], 2], ['N', [6, 7, 8, 9, 10, 11], 3], ['ABC', [11, 12, 13, 18], 2], ['N', [13, 14, 15, 16, 17, 18], 3], ['ABC', [14, 15, 16, 17], 4]];
// im Browser: Bild, Zählungsdaten und Verlauf bauen
const BUILD = ([PV, CNT]) => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 6 + Math.abs(PV[i] - PV[i - 1]) * 1.2);
  const W0 = 1100, H0 = 560, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#131722'; g.fillRect(0, 0, W0, H0);
  // fremde Zeichnungen wie im Video (Kästchen, Beschriftung), die mit „Original ausblenden“ verschwinden sollen
  g.fillStyle = 'rgba(242,54,69,.35)'; g.fillRect(500, 120, 160, 90); g.fillStyle = '#f23645'; g.font = '20px sans-serif'; g.fillText('0,618 (139,29)', 520, 110);
  g.strokeStyle = '#26a69a'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  const X = T.map(xOf), Y = PV.map(yOf), hi = new Int16Array(W0).fill(-1), lo = new Int16Array(W0).fill(-1);
  for (let x = 0; x < W0; x++) { const j = X.findIndex((v, k) => k < X.length - 1 && x >= v && x <= X[k + 1]); if (j < 0) continue; const y = Y[j] + (Y[j + 1] - Y[j]) * (x - X[j]) / (X[j + 1] - X[j]); hi[x] = Math.round(y) - 1; lo[x] = Math.round(y) + 1; }
  const path = { v: 1, w: W0, hi: glB64(hi), lo: glB64(lo), man: null, ahi: null, alo: null, cdl: null, cw: null, uns: [], q: null, kz: null };
  let id = 0; const pts = [], lev = {}; CNT.forEach(([z, js, l], c) => { lev[c] = l; js.forEach((j, i) => pts.push([id++, c, z, i, Math.round(X[j]), +(H0 - Y[j] - .5).toFixed(1)])); });
  return { png: cv.toDataURL('image/png').split(',')[1], data: { v: 1, w: W0, h: H0, pts, lev, err: [], lines: [], ew: [], zzw: [], zz: [], res: { state: 'ok', rows: [{ n: 'Impuls', t: 'regelkonform', s: 'ok' }] } }, path }; };
// Kontrast zweier Farben rgb(...)
const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x = +x / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt, theme] of DEV.filter(d => !process.env.NUR || d[0].includes(process.env.NUR))) {
    const T = Date.now(), D = await makeDb(), IMG = new Map();
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
    await attach(page, D, IMG);
    const ben = await D.user(false, 'ben@x.de'); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }); await D.rpc(ben, 'handle_set', { p_handle: 'Ben_EW' }); await D.rpc(ben, 'sync_level', { p_level: 12 });
    await page.addInitScript(th => { if (!sessionStorage.getItem('za')) { sessionStorage.setItem('za', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); if (th) localStorage.setItem('waveChecker.theme', th); }
      sessionStorage.setItem('waveChecker.intro', '1'); }, theme || '');
    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'ansicht-' + name + '-' + n + '.png') }); };
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    const swipe = async (x0, y0, x1, y1) => { const n = 8; if (!touch) { await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= n; i++) await page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await page.mouse.up(); return; }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }] }); await page.waitForTimeout(16); }
      await page.waitForTimeout(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const pinch = async (cx, cy, d0, d1) => { const n = 8, pts = d => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(d0) });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d0 + (d1 - d0) * i / n) }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const idle = () => page.waitForFunction(() => !document.querySelector('.cmload'), null, { timeout: 8000 }).catch(() => fail('lädt zu lange'));
    // Labels einer Fläche: Wellengröße, Plakette (Rechteck/Kreis) als Fläche; Überlappung und Lage prüfen
    const labs = sel => page.evaluate(sel => { const root = document.querySelector(sel), svg = root && root.querySelector('svg'); if (!svg) return null; const W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
      return { W, H, L: [...svg.querySelectorAll('text.lab[data-lev]')].map(t => { const pl = t.previousElementSibling, b = (pl && /rect|circle/.test(pl.tagName) ? pl : t).getBBox(); return { lev: +t.dataset.lev, t: t.textContent, x: b.x, y: b.y, w: b.width, h: b.height }; }) }; }, sel);
    const ovl = L => { const o = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j];
      if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) o.push(a.t + '/' + b.t); } return o; };
    try {
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
      const B = await page.evaluate(BUILD, [PV, CNT]);
      IMG.set(ben + '/chart.png', { buf: Buffer.from(B.png, 'base64'), type: 'image/png' }); await D.db.query("insert into storage.objects (bucket_id, name) values ('community', $1)", [ben + '/chart.png']);
      const pid = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Impuls mit vier Größen', p_body: '', p_kind: 'count', p_image: ben + '/chart.png', p_check_state: 'ok', p_check_text: 'Zählung regelkonform' });
      await D.rpc(ben, 'post_count_set', { p_post: pid, p_data: B.data, p_path: B.path });
      IMG.set(ben + '/ohne.png', { buf: Buffer.from(B.png, 'base64'), type: 'image/png' }); await D.db.query("insert into storage.objects (bucket_id, name) values ('community', $1)", [ben + '/ohne.png']);
      const pid2 = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Ohne Verlauf', p_body: '', p_kind: 'count', p_image: ben + '/ohne.png', p_check_state: 'ok', p_check_text: 'Zählung regelkonform' });
      await D.rpc(ben, 'post_count_set', { p_post: pid2, p_data: B.data });
      await page.evaluate(() => CM_FAKE_SB.__login('ben@x.de'));
      await page.evaluate(() => community()); await page.waitForSelector('.cmchats'); await tap('button.cmch[data-ch="all-crypto"]'); await page.waitForSelector('.cmposts'); await idle(); await page.waitForTimeout(200);
      // ---- Übersicht: Vorschau mit drei Größen, Knopf „Vergrößern“
      const card = '.cmpost[data-post="' + pid + '"]';
      const fv = await labs(card + ' .zl'); const fl = new Set(fv.L.map(l => l.lev));
      ok(fl.has(1) && !fl.has(4) && [...fl].every(l => l <= 3) && fl.size >= 2, 'Übersicht: Größen ' + [...fl].join());
      ok(!ovl(fv.L).length, 'Übersicht: Labels überlappen ' + ovl(fv.L).join(' ') + (process.env.DBG ? JSON.stringify(fv.L.map(l => [l.t, l.lev, Math.round(l.x), Math.round(l.y), Math.round(l.w), Math.round(l.h)])) : ''));
      const gb = await page.evaluate(card => { const g = document.querySelector(card + ' .zlgo'), z = document.querySelector(card + ' .zl'); if (!g) return null; const a = g.getBoundingClientRect(), b = z.getBoundingClientRect(), cs = getComputedStyle(g);
        return { h: a.height, inside: a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom, br: b.right - a.right < 20 && b.bottom - a.bottom < 20, txt: g.textContent, c: cs.color, bg: cs.backgroundColor }; }, card);
      ok(gb && gb.h >= 36 && gb.inside && gb.br && /Vergrößern/.test(gb.txt), 'Knopf „Vergrößern“: ' + JSON.stringify(gb));
      ok(gb && cr(gb.c, gb.bg) >= 4.5, 'Knopf „Vergrößern“: Kontrast ' + (gb && cr(gb.c, gb.bg).toFixed(2)));
      await shot('1-uebersicht');
      await tap(card + ' .zlgo'); ok(!!(await page.waitForSelector('.zlv .zlvc svg', { timeout: 3000 }).catch(() => null)), '„Vergrößern“ öffnet kein Vollbild');
      ok(await page.evaluate(() => !!document.querySelector('.cmposts')), '„Vergrößern“ öffnet den Beitrag statt nur das Vollbild');
      // ---- Vollbild ohne Zoom
      const vb = await page.locator('.zlvc').boundingBox(); let z = await page.evaluate(() => ZLS()), V = await labs('.zlvc');
      const sl = new Set(V.L.map(l => l.lev));
      ok(sl.has(1) && !sl.has(4) && sl.size >= 2, 'Vollbild ohne Zoom: Größen ' + [...sl].join());
      ok(!ovl(V.L).length, 'Vollbild: Labels überlappen ' + ovl(V.L).join(' '));
      const inView = V => V.L.every(l => l.x >= -1 && l.x + l.w <= V.W + 1 && l.y >= -1 && l.y + l.h <= V.H + 1);
      ok(inView(V), 'Vollbild: Label außerhalb der Fläche');
      // ---- Steuerung
      if (!touch) {
        const mx = vb.x + vb.width * .3, my = vb.y + vb.height / 2; await page.mouse.move(mx, my);
        const tAt = () => page.evaluate(mx => (mx - ZLV.ox) / ZLV.sx, mx - vb.x);
        const t1 = await tAt(); for (let k = 0; k < 3; k++) { await page.mouse.wheel(0, -200); await page.waitForTimeout(40); }
        z = await page.evaluate(() => ZLS()); const t2 = await tAt();
        ok(z.sx > 1.5 && Math.abs(z.sy - 1) < .01, 'Mausrad: nur Zeitachse strecken erwartet ' + JSON.stringify({ sx: z.sx, sy: z.sy }));
        ok(Math.abs(t1 - t2) < 1, 'Mausrad: Strecken nicht um die Maus (' + t1.toFixed(1) + ' → ' + t2.toFixed(1) + ')');
        for (let k = 0; k < 3; k++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(40); }
        z = await page.evaluate(() => ZLS()); ok(Math.abs(z.sx - 1) < .05, 'Mausrad nach unten staucht nicht zurück ' + z.sx);
        await page.keyboard.down('Control'); for (let k = 0; k < 3; k++) { await page.mouse.wheel(0, -200); await page.waitForTimeout(40); } await page.keyboard.up('Control');
        z = await page.evaluate(() => ZLS()); ok(z.sx > 1.5 && z.sy > 1.5, 'Strg + Mausrad zoomt nicht in beide Richtungen ' + JSON.stringify({ sx: z.sx, sy: z.sy }));
        const o1 = await page.evaluate(() => [ZLV.ox, ZLV.oy]); await swipe(mx, my, mx + 120, my + 60); await page.waitForTimeout(100); const o2 = await page.evaluate(() => [ZLV.ox, ZLV.oy]);
        ok(Math.abs(o2[0] - o1[0] - 120) < 3 && Math.abs(o2[1] - o1[1] - 60) < 3, 'Ziehen verschiebt nicht ' + JSON.stringify([o1, o2]));
        await tap('.zlv [data-zv="0"]'); z = await page.evaluate(() => ZLS()); ok(Math.abs(z.sx - 1) < .01 && Math.abs(z.sy - 1) < .01, 'Ansicht zurücksetzen');
        await page.keyboard.press('+'); z = await page.evaluate(() => ZLS()); ok(z.sx > 1.4 && z.sy > 1.4, 'Taste + zoomt nicht');
        await tap('.zlv [data-zv="-"]'); z = await page.evaluate(() => ZLS()); ok(z.sx < 1.05 && z.sy < 1.05, 'Knopf − zoomt nicht heraus');
      } else {
        await pinch(vb.x + vb.width / 2, vb.y + vb.height / 2, 80, 240); await page.waitForTimeout(150); z = await page.evaluate(() => ZLS());
        ok(z.sx > 1.8 && z.sy > 1.8, 'Zwei Finger zoomen nicht in beide Richtungen ' + JSON.stringify({ sx: z.sx, sy: z.sy }));
        const o1 = await page.evaluate(() => [ZLV.ox, ZLV.oy]); await swipe(vb.x + vb.width / 2, vb.y + vb.height / 2, vb.x + vb.width / 2 + 80, vb.y + vb.height / 2 + 50); await page.waitForTimeout(100);
        const o2 = await page.evaluate(() => [ZLV.ox, ZLV.oy]); ok(Math.abs(o2[0] - o1[0] - 80) < 6 && o2[1] - o1[1] > -1 && o2[1] - o1[1] < 56, 'Wischen verschiebt nicht ' + JSON.stringify([o1, o2]));
        await tap('.zlv [data-zv="0"]'); z = await page.evaluate(() => ZLS()); ok(Math.abs(z.sx - 1) < .01 && Math.abs(z.sy - 1) < .01, 'Ansicht zurücksetzen');
      }
      // Streifen „↔ Zeitachse ziehen“ (dieselbe Komponente wie „Eigenen Chart prüfen“): nach rechts strecken, nach links stauchen, um die Stelle, Doppeltipp zurück
      const ab = await page.locator('.zlv .zlax').boundingBox(), axT = await page.evaluate(() => { const t = document.querySelector('.zlax text'), r = document.querySelector('.zlax rect.pgax'); return { t: t && t.textContent, h: r && +r.getAttribute('height') }; });
      ok(ab && ab.height >= 26 && ab.y + ab.height <= opt.viewport.height + 1 && Math.abs(ab.y - (vb.y + vb.height)) < 2 && axT.t === '↔ Zeitachse ziehen', 'Streifen fehlt oder liegt falsch ' + JSON.stringify({ ab, axT }));
      const ay = ab.y + ab.height / 2, ax0 = ab.x + ab.width * .4, tAx = () => page.evaluate(x => (x - ZLV.ox) / ZLV.sx, ax0 - vb.x);
      const tb = await tAx(); await swipe(ax0, ay, ax0 + 140, ay); await page.waitForTimeout(150); z = await page.evaluate(() => ZLS());
      ok(z.sx > 1.8 && Math.abs(z.sy - 1) < .01, 'Streifen nach rechts streckt nicht (nur die Zeitachse) ' + JSON.stringify({ sx: z.sx, sy: z.sy }));
      ok(Math.abs((await tAx()) - tb) < 1.5, 'Streifen: Strecken nicht um die Stelle des Fingers');
      const sx1 = z.sx; await swipe(ax0, ay, ax0 - 70, ay); await page.waitForTimeout(150); z = await page.evaluate(() => ZLS());
      ok(z.sx < sx1 * .8 && z.sx >= 1 - 1e-6, 'Streifen nach links staucht nicht ' + sx1.toFixed(2) + ' → ' + z.sx.toFixed(2));
      const tapAx = async () => { if (touch) await page.touchscreen.tap(ax0, ay); else await page.mouse.click(ax0, ay); };
      await tapAx(); await page.waitForTimeout(90); await tapAx(); await page.waitForTimeout(200); z = await page.evaluate(() => ZLS());
      ok(Math.abs(z.sx - 1) < .01 && Math.abs(z.sy - 1) < .01, 'Doppeltipp auf den Streifen setzt nicht zurück ' + JSON.stringify({ sx: z.sx, sy: z.sy }));
      ok(await page.evaluate(() => !!document.querySelector('.zlv')), 'Tipp auf den Streifen schließt das Vollbild');
      await shot('2a-streifen');
      // gezoomt erscheint Größe 4 (Welle (3) der Größe-3-Zählung ins Bild holen)
      for (let k = 0; k < 5; k++) await tap('.zlv [data-zv="+"]');
      await page.evaluate(() => { const D = ZLD[ZLV.id].D, a = D.pts.filter(b => D.lev[b[1]] === 4), t = (a[0][4] + a[a.length - 1][4]) / 2, p = (a[0][5] + a[1][5]) / 2, c = ZLV.ov.querySelector('.zlvc');
        ZLV.ox = c.clientWidth / 2 - (t + .5) * ZLV.sx; ZLV.oy = c.clientHeight / 2 - (D.h - p) * ZLV.sy; ZLV.draw(); });
      V = await labs('.zlvc'); ok(V.L.some(l => l.lev === 4), 'gezoomt: Größe 4 erscheint nicht ' + JSON.stringify([...new Set(V.L.map(l => l.lev))]));
      ok(!ovl(V.L).length, 'gezoomt: Labels überlappen ' + ovl(V.L).join(' ')); ok(inView(V), 'gezoomt: Label außerhalb der Fläche');
      await shot('2-gezoomt');
      await tap('.zlv [data-zv="0"]');
      // ---- Original ausblenden
      if (touch) { const r = await page.locator('.zlvf input').boundingBox(); await page.touchscreen.tap(r.x + r.width - 2, r.y + r.height / 2); }
      else { await page.locator('.zlvf input').focus(); await page.keyboard.press('End'); }
      await page.waitForFunction(() => ZLS().path, null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(150); z = await page.evaluate(() => ZLS());
      ok(z.fade === 1 && z.white && z.path && z.candles > 20, 'Original ausblenden 100 %: ' + JSON.stringify({ fade: z.fade, white: z.white, path: z.path, candles: z.candles }));
      const wh = await page.evaluate(() => { const c = document.querySelector('.zlvc'), r = c.querySelector('rect.zlfade'), t = [...c.querySelectorAll('text.lab[data-lev]')];
        return { bg: getComputedStyle(c).backgroundColor, op: r && r.getAttribute('opacity'), labs: t.length, col: t.map(e => [getComputedStyle(e).fill, getComputedStyle(e.previousElementSibling).fill, e.textContent]), out: document.querySelector('.zlvfv').textContent }; });
      ok(wh.bg === 'rgb(255, 255, 255)' && wh.op === '1' && wh.labs >= 5 && /100/.test(wh.out), 'weiße Fläche: ' + JSON.stringify({ bg: wh.bg, op: wh.op, labs: wh.labs, out: wh.out }));
      const badC = wh.col.filter(([f, b]) => /^rgb/.test(f) && /^rgb/.test(b) && cr(f, b) < 4.5); ok(!badC.length, 'Kontrast der Labels auf Weiß: ' + JSON.stringify(badC.slice(0, 3)));
      await shot('3-ausgeblendet');
      await page.keyboard.press('Escape');
      // nach Neuladen gemerkt; Beitrag ohne Verlauf: Hinweis
      await page.reload(); await page.waitForSelector('#view'); await page.evaluate(() => community()); await page.waitForSelector('.cmchats'); await tap('button.cmch[data-ch="all-crypto"]'); await page.waitForSelector('.cmposts'); await idle();
      await tap('.cmpost[data-post="' + pid + '"] .zlgo'); await page.waitForSelector('.zlv .zlvc svg'); await page.waitForFunction(() => ZLS().path, null, { timeout: 4000 }).catch(() => {});
      z = await page.evaluate(() => ZLS()); ok(z.fade === 1 && z.path && await page.evaluate(() => document.querySelector('.zlvf input').value === '100'), 'Einstellung nach Neuladen nicht gemerkt ' + JSON.stringify({ fade: z.fade }));
      await tap('.zlv .zlvx');
      await tap('.cmpost[data-post="' + pid2 + '"] .zlgo'); await page.waitForSelector('.zlv .zlvc svg'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => { const n = document.querySelector('.zlvnp'); return n && !n.hidden && !ZLS().path; }), 'Beitrag ohne Verlauf: Hinweis fehlt');
      await tap('.zlv .zlvx');
      // Beitragsansicht: großes Bild ebenfalls drei Größen
      await tap('.cmpost[data-post="' + pid + '"] .cmtitle'); await page.waitForSelector('.cmart .zl svg'); await idle(); const bv = await labs('.cmart .zl');
      const bl = new Set(bv.L.map(l => l.lev)); ok(bl.has(1) && !bl.has(4) && bl.size >= 2 && !ovl(bv.L).length, 'Beitrag: Größen ' + [...bl].join() + ', Überlappung ' + ovl(bv.L).join(' '));
      ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    } catch (e) { fail('Abbruch: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
    await ctx.close(); console.log(name + ': fertig (' + ((Date.now() - T) / 1000).toFixed(0) + ' s)');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
