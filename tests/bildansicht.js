// Bilder in Chats: Vorschau ganz im richtigen Seitenverhältnis, Vollbild mit Zoom (07.12.2026, Lenny).
// Aufruf: node tests/bildansicht.js   (Playwright; PWCH=msedge). Handy 390 × 844 (Touch), iPad (Touch), PC (Maus), rund 20 s. SHOTS=Ordner für Bildschirmfotos.
// Prüft je Gerät mit echten Nachrichten aus dmMsgHtml (Hochformat 900 × 1600, Querformat 2400 × 800, klein 120 × 80):
//  1) Vorschau: Seitenverhältnis wie das Bild (nichts gestreckt oder abgeschnitten), höchstens 360 px hoch, ganz im Fenster, Blase nicht breiter als das Bild.
//  2) Vollbild durch echten Tipp: Bild ganz sichtbar unter der Leiste und eingepasst (füllt Breite oder Höhe, kleine höchstens 2 ×), Knöpfe ≥ 44 px.
//  3) Zoom: + / − / Einpassen, Mausrad (PC) bzw. zwei Finger (Touch), Doppeltipp hinein und zurück, Verschieben nur bis zur Bildkante.
//  4) Schließen: Knopf, Esc, Tipp neben das Bild (ein Tipp aufs Bild schließt nicht); Seite und Scrollposition unverändert, keine Fehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8796, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + name + ': ' + m); } };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); }); await page.reload();
    await page.waitForFunction(() => typeof dmMsgHtml === 'function' && typeof bvOpen === 'function');
    // Chat mit drei Bildern (Bilder als Daten-URL, wie signierte Links aus dem Bucket)
    await page.evaluate(async () => {
      const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#D93036'; g.lineWidth = Math.max(2, w / 100); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); // Rand: abgeschnitten wäre sichtbar
        g.fillStyle = '#1E5EFF'; g.beginPath(); g.moveTo(0, h * .8); for (let i = 1; i <= 10; i++) g.lineTo(w * i / 10, h * (.8 - .6 * Math.abs(Math.sin(i)))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); return c.toDataURL('image/png'); };
      [['hoch', 900, 1600], ['quer', 2400, 800], ['klein', 120, 80]].forEach(([k, w, h]) => DMURL.set(k, { u: mk(w, h), t: Date.now() + 864e5 }));
      CMS.dm = { user: { handle: 'ben' } };
      const at = new Date().toISOString();
      document.querySelector('#view').innerHTML = '<div class="cmw cmdm"><div class="dmlist" id="dmlist" style="height:auto;overflow:visible">' +
        dmMsgHtml({ id: 1, mine: false, file: { type: 'image', path: 'hoch' }, at, body: 'Schau mal' }) + dmMsgHtml({ id: 2, mine: true, file: { type: 'image', path: 'quer' }, at }) +
        dmMsgHtml({ id: 3, mine: false, file: { type: 'image', path: 'klein' }, at }) + '<div style="height:900px"></div></div></div>';
      await Promise.all([...document.querySelectorAll('.dmimg')].map(i => i.complete ? 0 : new Promise(r => i.onload = r)));
    });
    // 1) Vorschau
    const pv = await page.evaluate(() => [...document.querySelectorAll('.dmimg')].map(i => { const r = i.getBoundingClientRect(), b = i.closest('.dmb').getBoundingClientRect();
      return { w: r.width, h: r.height, nw: i.naturalWidth, nh: i.naturalHeight, l: r.left, rt: r.right, bw: b.width, fit: getComputedStyle(i).objectFit, role: i.getAttribute('role'), tab: i.tabIndex }; }));
    pv.forEach((p, k) => {
      ok(Math.abs(p.w / p.h - p.nw / p.nh) < .02 * p.nw / p.nh, 'Vorschau ' + k + ' verzerrt: ' + JSON.stringify(p));
      ok(p.h <= 360.5 && p.l >= 0 && p.rt <= opt.viewport.width, 'Vorschau ' + k + ' zu groß bzw. außerhalb: ' + JSON.stringify(p));
      ok(p.bw - p.w <= 16, 'Blase breiter als das Bild: ' + JSON.stringify(p));
      ok(p.role === 'button' && p.tab === 0, 'Bild nicht per Tastatur erreichbar');
    });
    ok(pv[0].h >= 200 && pv[1].w >= Math.min(260, opt.viewport.width * .6), 'Vorschau zu klein: ' + JSON.stringify(pv.slice(0, 2)));
    ok(pv[2].w === 120 && pv[2].h === 80, 'kleines Bild hochskaliert: ' + JSON.stringify(pv[2]));
    if (SHOTS) await page.screenshot({ path: SHOTS + '/vorschau-' + name + '.png' });
    const tapAt = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    const tapSel = async sel => { const b = await page.evaluate(s => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      await tapAt(b[0], b[1]); await page.waitForTimeout(touch ? 250 : 80); };
    const st = () => page.evaluate(() => { if (!BV) return null; const r = BV.img.getBoundingClientRect(), bar = document.querySelector('.bvbar').getBoundingClientRect();
      return { s: BV.s, fit: BV.fit, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, top: bar.bottom + 8, H: innerHeight - bar.bottom - 16, W: innerWidth, btn: Math.min(...[...document.querySelectorAll('.bvbar button')].map(b => b.getBoundingClientRect().height)) }; });
    const inFit = v => v && v.l >= -1 && v.r <= v.W + 1 && v.t >= v.top - 1 && v.b <= v.top + v.H + 1 && (Math.abs(v.w - v.W) < 2 || Math.abs(v.h - v.H) < 2 || Math.abs(v.s - 2) < 1e-3);
    for (const [k, sel] of [[0, '[data-m="1"] .dmimg'], [1, '[data-m="2"] .dmimg'], [2, '[data-m="3"] .dmimg']]) {
      await page.evaluate(() => window.scrollTo(0, 120)); const y0 = await page.evaluate(() => scrollY);
      await tapSel(sel); await page.waitForSelector('.bv.bvon'); await page.waitForTimeout(80);
      let v = await st(); ok(inFit(v), 'Vollbild ' + k + ' nicht eingepasst: ' + JSON.stringify(v)); ok(v && v.btn >= 44, 'Knöpfe unter 44 px');
      ok(await page.evaluate(() => getComputedStyle(document.querySelector('.bvx')).cursor !== 'none' && document.activeElement === document.querySelector('.bv')), 'Fokus nicht im Vollbild');
      if (SHOTS && k === 0) await page.screenshot({ path: SHOTS + '/vollbild-' + name + '.png' });
      if (k === 0) {
        // Knöpfe
        await tapSel('[data-bv="+"]'); let z = await st(); ok(z.s > v.s * 1.5, '+ zoomt nicht: ' + z.s);
        await tapSel('[data-bv="-"]'); await tapSel('[data-bv="-"]'); z = await st(); ok(Math.abs(z.s - z.fit) < 1e-6 && inFit(z), '− geht unter Einpassen: ' + JSON.stringify(z));
        await tapSel('[data-bv="+"]'); await tapSel('[data-bv="0"]'); z = await st(); ok(Math.abs(z.s - z.fit) < 1e-6 && inFit(z), 'Einpassen geht nicht');
        // Mausrad bzw. zwei Finger
        const cx = v.W / 2, cy = v.top + v.H / 2;
        if (touch) { const cdp = await ctx.newCDPSession(page);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx - 30, y: cy, id: 1 }, { x: cx + 30, y: cy, id: 2 }] });
          for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx - 30 - i * 12, y: cy, id: 1 }, { x: cx + 30 + i * 12, y: cy, id: 2 }] }); await page.waitForTimeout(16); }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
        else { await page.mouse.move(cx, cy); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(30); } }
        await page.waitForTimeout(100); z = await st(); ok(z.s > z.fit * 1.8, (touch ? 'zwei Finger' : 'Mausrad') + ' zoomt nicht: ' + JSON.stringify(z));
        ok(await page.evaluate(() => !!BV), 'Zoom-Geste schließt das Bild');
        // Verschieben bis zur Kante (weit nach rechts unten ziehen): linke/obere Bildkante nie in der Fläche
        const drag = async (dx, dy) => { if (touch) { const cdp = await ctx.newCDPSession(page); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
            for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + dx * i / 10, y: cy + dy * i / 10 }] }); await page.waitForTimeout(16); }
            await page.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
          else { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + dx, cy + dy, { steps: 10 }); await page.mouse.up(); } await page.waitForTimeout(80); };
        const z0 = z; await drag(-60, -40); z = await st(); ok(Math.abs(z.l - z0.l) > 20 || Math.abs(z.t - z0.t) > 20, 'Verschieben geht nicht: ' + JSON.stringify([z0.l, z0.t, z.l, z.t]));
        await drag(1500, 1500); z = await st(); // je Achse: größer als die Fläche → Kanten nie in der Fläche, kleiner → mittig
        const edge = (a0, a1, lo, hi) => a1 - a0 > hi - lo ? a0 <= lo + 0.5 && a1 >= hi - 0.5 : Math.abs((a0 + a1) / 2 - (lo + hi) / 2) < 1;
        ok(edge(z.l, z.r, 0, z.W) && edge(z.t, z.b, z.top, z.top + z.H), 'Bild über die Kante verschoben: ' + JSON.stringify(z));
        ok(await page.evaluate(() => !!BV), 'Verschieben schließt das Bild');
        // Doppeltipp: zurück zum Einpassen, dann hinein
        const dbl = async (x, y) => { await tapAt(x, y); await page.waitForTimeout(90); await tapAt(x, y); await page.waitForTimeout(150); };
        const im = await st(); const ix = (Math.max(im.l, 0) + Math.min(im.r, im.W)) / 2, iy = (Math.max(im.t, im.top) + Math.min(im.b, im.top + im.H)) / 2;
        await dbl(ix, iy); z = await st(); ok(z && Math.abs(z.s - z.fit) < 1e-6, 'Doppeltipp führt nicht zum Einpassen: ' + JSON.stringify(z));
        await dbl(cx, cy); z = await st(); ok(z && z.s > z.fit * 2, 'Doppeltipp zoomt nicht hinein: ' + JSON.stringify(z));
        await page.waitForTimeout(400); ok(await page.evaluate(() => !!BV), 'Doppeltipp schließt das Bild');
        // ein Tipp aufs Bild schließt nicht; Schließen-Knopf
        await tapSel('[data-bv="0"]'); z = await st(); await tapAt(z.l + z.w / 2, z.t + z.h / 2); await page.waitForTimeout(450); ok(await page.evaluate(() => !!BV), 'Tipp aufs Bild schließt');
        await tapSel('.bvx'); ok(await page.evaluate(() => !BV && !document.querySelector('.bv')), 'Schließen-Knopf geht nicht');
      } else if (k === 1) {
        if (touch) { await tapSel('.bvx'); } else { await page.keyboard.press('Escape'); }
        ok(await page.evaluate(() => !BV), (touch ? 'Schließen-Knopf' : 'Esc') + ' schließt nicht');
      } else {
        // klein: Platz rundherum, Tipp daneben schließt
        ok(v.w <= 240.5 && v.h <= 160.5, 'kleines Bild mehr als 2 × vergrößert: ' + JSON.stringify(v));
        await tapAt(v.W / 2, v.b + 40 < v.top + v.H ? v.b + 40 : v.t - 20); await page.waitForTimeout(500); ok(await page.evaluate(() => !BV), 'Tipp neben das Bild schließt nicht');
      }
      ok(await page.evaluate(y => scrollY === y && !document.documentElement.classList.contains('fbo-on') && document.querySelectorAll('.dmimg').length === 3, y0), 'Seite bzw. Scrollposition nach dem Schließen verändert');
    }
    // Tastatur: Enter auf dem Bild öffnet
    await page.evaluate(() => document.querySelector('.dmimg').focus()); await page.keyboard.press('Enter'); ok(await page.evaluate(() => !!BV), 'Enter öffnet nicht'); await page.keyboard.press('Escape');
    ok(!errs.length, 'Fehler auf der Seite: ' + errs.slice(0, 2).join(' | '));
    console.log(name + ' fertig'); await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
