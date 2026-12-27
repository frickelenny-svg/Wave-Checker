// Test „Labels am Bildrand“ (27.12.2026, Lenny: im geteilten Bild war das unterste Label eines Stapels y, (Y), Y abgeschnitten).
// Aufruf im Repo-Ordner: node tests/label-rand.js   (Playwright nötig; PWCH=msedge bzw. PWCH=chrome; SHOTS=Ordner für die Bilder)
// Handy und PC, je ein W-X-Y mit vier Größen, deren Ende (vier Labels übereinander) ganz unten bzw. ganz oben am Bildrand liegt. Prüft: alle Labels stehen
// vollständig im geteilten Bild, auch seitlich und ohne einander zu überdecken (Lage im SVG gegen den sichtbaren Ausschnitt der Leinwand), überdecken ihren Punkt nicht, ebenso aus „Meine Charts“ (tbJob, gleiche
// Maße); in der App, in den Vorschauen (Galerie, Feed, große Karte) und im Vollbild ragt kein Label hinaus; Punkte und Prüfergebnis bleiben gleich.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8899, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// Beim Zeichnen des SVG auf die Leinwand mitschreiben, welcher Ausschnitt sichtbar ist (letztes clip-Rechteck, Verschiebung)
const INIT = () => { window.__dr = []; const P = CanvasRenderingContext2D.prototype, d = P.drawImage, r = P.rect; P.rect = function (x, y, w, h) { this.__r = h; return r.apply(this, arguments); };
  P.drawImage = function (im, x, y, w, h) { if (/^data:image\/svg/.test(im.src || '')) { const m = this.getTransform(); window.__dr.push({ svg: decodeURIComponent(im.src.split(',').slice(1).join(',')), y, h, ty: m.f / m.d, clip: this.__r }); } return d.apply(this, arguments); }; };
// Labels im geteilten Bild: oberster und unterster Rand (Kästchen bzw. Kreis) in Leinwand-Einheiten, sichtbar ist 0 … clip
const EXPO = () => { const e = window.__dr.pop(), s = new DOMParser().parseFromString(e.svg, 'image/svg+xml').documentElement, vb = s.getAttribute('viewBox').split(/\s+/).map(Number), T = y => (y - vb[1]) * e.h / vb[3] + e.y + e.ty;
  const L = [...s.querySelectorAll('text')].filter(t => /^(\([wxy]\)|[wxy])$/i.test(t.textContent)).map(t => { const b = t.previousElementSibling, n = k => +b.getAttribute(k), c = b.tagName === 'circle'; return { t: t.textContent, x: +t.getAttribute('x'), l: c ? n('cx') - n('r') : n('x'), r: c ? n('cx') + n('r') : n('x') + n('width'), a: T(c ? n('cy') - n('r') : n('y')), b: T(c ? n('cy') + n('r') : n('y') + n('height')) }; });
  const pts = [...s.querySelectorAll('circle')].filter(c => /^(2.5|4.5)$/.test(c.getAttribute('r'))).map(c => ({ x: +c.getAttribute('cx'), y: T(+c.getAttribute('cy')) })); return { L, pts, clip: e.clip, W: vb[2] }; };
(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await Promise.all(DEV.map(async ([name, opt]) => { const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    await page.route(u => u.hostname !== 'localhost', r => r.abort()); await ctx.addInitScript(INIT); page.on('pageerror', e => errs.push(e.message));
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    for (const fall of ['unten', 'oben']) { const D = name + ' ' + fall, ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + D + ': ' + m); } };
      const url = await page.evaluate(up => { const cv = document.createElement('canvas'); cv.width = 1100; cv.height = 600; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1100, 600); g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.beginPath();
        // vier Größen: das Ende von Y ist jeweils das Ende der nächstkleineren Y; v = Anteil der Höhe
        const S = []; let t0 = 20, v0 = 1, t1 = 1080; for (let k = 0; k < 4; k++) { const w = t1 - t0, a = [t0 + w * .2, v0 * .55], b = [t0 + w * .38, v0 * .8]; S.push([[t0, v0], a, b, [t1, 0]]); t0 = b[0]; v0 = b[1]; }
        window.__S = S.map(l => l.map(([t, v]) => [t, up ? 597 - v * 560 : 3 + v * 560])); const P = [...S.flatMap(l => l.slice(0, 3)), S[0][3]].sort((x, y) => x[0] - y[0]);
        P.forEach(([t, v], i) => { const p = up ? 597 - v * 560 : 3 + v * 560; i ? g.lineTo(t, 600 - p) : g.moveTo(t, 600 - p); }); g.stroke(); return cv.toDataURL('image/png'); }, fall === 'oben');
      await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' }); await page.setInputFiles('#ocfile', { name: 'c.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      const app = await page.evaluate(() => { const f = PGS.img.crop.f; window.__S.forEach(l => l.forEach(([t, p], i) => PGS.fadd('WXY', i, t * f, p * f, i ? undefined : 'neu')));
        const vor = JSON.stringify(PGS.FR().pts.map(q => [q.t, q.p])); document.querySelector('#fchk').click(); window.__vor = vor;
        const raus = sv => { const b = sv.getBoundingClientRect(), L = [...sv.querySelectorAll('text.lab')].map(t => t.previousElementSibling.getBoundingClientRect()); return { n: L.length, raus: L.filter(r => r.top < b.top - .2 || r.bottom > b.bottom + .2 || r.left < b.left - .2 || r.right > b.right + .2).length }; }; window.__raus = raus;
        return { ...raus(document.querySelector('#svg')), lv: new Set(Object.values(PGS.levels())).size, res: JSON.stringify(PGS.res.F) }; });
      ok(app.lv === 4 && app.n >= 9, 'Aufbau: ' + app.lv + ' Größen, ' + app.n + ' Labels'); ok(!app.raus, 'App: ' + app.raus + ' Labels ragen hinaus');
      const bild = async (wo, job) => { const px = await page.evaluate(job); const e = await page.evaluate(EXPO); const x0 = Math.max(...e.L.map(l => l.x)), st = e.L.filter(l => l.x === x0), p = e.pts.filter(q => Math.abs(q.x - x0) < 25).pop();
        ok(st.length === 4, wo + ': Stapel hat ' + st.length + ' statt 4 Labels'); const cut = e.L.filter(l => l.a < 0 || l.b > e.clip || l.l < 0 || l.r > e.W); ok(!cut.length, wo + ': abgeschnitten ' + cut.map(l => l.t + ' ' + l.a.toFixed(1) + '…' + l.b.toFixed(1)).join(', ') + ' (sichtbar 0…' + e.clip + ')');
        const o = st.slice().sort((x, y) => x.a - y.a); ok(o.every((l, i) => !i || l.a >= o[i - 1].b - .1), wo + ': Labels im Stapel überdecken sich');
        ok(p && !st.some(l => l.a < p.y && l.b > p.y), wo + ': Stapel liegt auf dem Punkt'); if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'rand-' + name + '-' + fall + '-' + wo.replace(/\W/g, '') + '.png'), Buffer.from(px.b, 'base64')); return px; };
      const a = await bild('geteilt', async () => { const b = (await PGS.share()).blob, m = await createImageBitmap(b), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(c => s += String.fromCharCode(c)); return { w: m.width, h: m.height, b: btoa(s) }; });
      const c = await bild('Meine Charts', async () => { const x = await PGS.share(), D = JSON.parse(JSON.stringify(x.live.data)), b = await tbJob(async () => ({ D, blob: x.live.raw, path: x.live.path })).png(); window.__dr = window.__dr.slice(-1); const m = await createImageBitmap(b), u = new Uint8Array(await b.arrayBuffer()); let s = ''; u.forEach(c => s += String.fromCharCode(c)); return { w: m.width, h: m.height, b: btoa(s) }; });
      ok(a.w === c.w && a.h === c.h, 'Maße verschieden: ' + [a.w, a.h, c.w, c.h]);
      const v = await page.evaluate(() => { const D = PGS.data(), o = {}; [['Galerie', 'zl zlsm glzl', 170], ['Feed', 'zl', Math.min(560, innerWidth - 32)], ['groß', 'zl zlbig', Math.min(900, innerWidth - 32)]].forEach(([k, cl, w]) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px'; e.innerHTML = '<div class="' + cl + '" data-zl="r"></div>'; document.body.appendChild(e); ZLD.r = { D, url: PGS.img.url }; zlFill(e); o[k] = window.__raus(e.querySelector('svg')); e.remove(); });
        zlOpen('r'); o.Vollbild = window.__raus(document.querySelector('.zlv .zlsvg')); zlClose(); return { o, same: JSON.stringify(PGS.FR().pts.map(q => [q.t, q.p])) === window.__vor, res: JSON.stringify(PGS.res.F) }; });
      for (const k in v.o) ok(v.o[k].n >= 6 && !v.o[k].raus, k + ': ' + v.o[k].raus + ' von ' + v.o[k].n + ' Labels ragen hinaus'); ok(v.same && v.res === app.res, 'Punkte oder Prüfergebnis verändert');
    }
    if (errs.length) { bad++; console.log('  FEHLER ' + name + ' Konsole: ' + errs.slice(0, 3).join(' | ')); } await ctx.close(); }));
  await browser.close(); server.close(); console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
