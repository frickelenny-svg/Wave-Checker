// Test „Subwellen zählen“ mit Zoom (02.12.2026, Lenny, Screenshot Handy: Labels von Welle 1 überlagerten sich). Handy (Touch), iPad (Touch), PC (Maus).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/subwellen-zoom.js [Runden]   (SHOTS=Ordner: Bildschirmfotos)
// Prüft je Runde (Impuls, Zigzag, Flats zufällig) mit echten Tipps an den richtigen Wendepunkten:
// Schritt 1 zeigt den ganzen Chart; jeder Subwellen-Schritt zoomt automatisch: Welle ≈ halbe Chartbreite (40–60 %, außer die Welle ist dafür zu lang),
// ganz im Bild, Nachbarschaft zu sehen; beim nächsten Schritt geht die Ansicht zur nächsten Welle. Subwellen-Labels ohne Klammern (i … v, a b c),
// kleiner als die Hauptwellen, Plakette #4A7DFF mit Schrift #0B1B3A (Kontrast ≥ 4,5:1), am Bildschirm mindestens 9 px hoch; Hauptwellen-Labels
// unverändert; keine zwei Labels überlappen sich (echte Bildschirmflächen). Wischen verschiebt (kein Punkt gesetzt), Zoom-Knöpfe, „Welle zeigen“,
// zwei Finger (Touch) bzw. Mausrad (PC), Punkt ziehen nach dem Zoom, „Rückgängig“; Prüfen jedes Schritts regelkonform; keine Konsolenfehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8824, BASE = 'http://localhost:' + PORT, RUNDEN = +process.argv[2] || 3, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }],
  ['PC', { viewport: { width: 1366, height: 860 } }]];
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
const lum = c => { const v = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(x => { x = x / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now(); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    const t1 = Date.now(), touch = !!opt.hasTouch;
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => { if (sessionStorage.getItem('sz0')) return; sessionStorage.setItem('sz0', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ sub: 1 })); });
    page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE + '/'); await page.waitForTimeout(400);
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    const S = () => page.evaluate(() => { const d = TUTCTX.data, m = d.m; return { s: m.s, sel: m.sel.slice(), vw: { ...m.vw }, N: d.R.pr.length - 1, g: { lo: d.stages[m.s].lo, hi: d.stages[m.s].hi, w: d.stages[m.s].w, n: d.stages[m.s].labels.length, truth: d.stages[m.s].truth.slice() }, ns: d.stages.length }; });
    // Bildschirmlage der Kerze i (gleiche Geometrie wie drawS über SUBG)
    const at = i => page.evaluate(i => { const s = document.querySelector('#svg'), b = s.getBoundingClientRect(), k = b.width / W, R = TUTCTX.data.R; return { x: b.left + SUBG.X(i) * k, y: b.top + SUBG.Y(R.pr[i]) * k, in: SUBG.X(i) >= 0 && SUBG.X(i) <= W }; }, i);
    const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(touch ? 380 : 80); };
    const click = async sel => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); await page.waitForTimeout(250); };
    const swipe = async (x1, y, dx) => { if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y }] }); for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + dx * i / 8, y }] });
        await page.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + dx, y }] }); await page.waitForTimeout(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(450); }
      else { await page.mouse.move(x1, y); await page.mouse.down(); await page.mouse.move(x1 + dx, y, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(100); } };
    const pinch = async (cx, cy, d0, d1) => { const tp = d => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(d0) }); for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d0 + (d1 - d0) * i / 8) });
      await page.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(450); };
    // echte Flächen aller Labels; Überlappung, Größen, Farben
    const labs = () => page.evaluate(() => [...document.querySelectorAll('#svg text.lab')].map(t => { const r = t.getBoundingClientRect(), g = t.closest('g.subl'), rc = g && g.querySelector('rect');
      return { t: t.textContent, sub: !!g, x: r.left, y: r.top, w: r.width, h: r.height, fs: parseFloat(getComputedStyle(t).fontSize), col: getComputedStyle(t).fill, bg: rc ? getComputedStyle(rc).fill : null,
        rb: rc ? (b => ({ x: b.left, y: b.top, w: b.width, h: b.height }))(rc.getBoundingClientRect()) : null }; }));
    const lapCheck = (L, what) => { const B = L.map(l => l.rb || l); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j];
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > 1.5 && iy > 1.5) return ok(false, what + ': Labels „' + L[i].t + '“ und „' + L[j].t + '“ überlappen (' + ix.toFixed(1) + ' × ' + iy.toFixed(1) + ' px)'); } ok(true); };
    for (let r = 0; r < RUNDEN; r++) {
      const key = process.env.MUSTER ? process.env.MUSTER.split(',')[r % process.env.MUSTER.split(',').length] : ['imp', 'zig', 'fr', 'fe', 'fru'][r % 5];
      await page.evaluate(k => { pickSub(); sub(k); }, key); await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelector('#svg').scrollIntoView({ block: 'center' }));
      let st = await S(); ok(st.vw.a === 0 && st.vw.b === st.N, key + ': Schritt 1 nicht der ganze Chart ' + JSON.stringify(st.vw));
      ok(await page.evaluate(() => [...document.querySelectorAll('.subzm button')].every(b => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 40; })), key + ': Zoom-Knöpfe zu klein');
      const mainFs = (await labs()).filter(l => !l.sub);
      for (let s = 0; s < st.ns; s++) {
        st = await S(); const g = st.g, what = name + ' ' + key + ' Schritt ' + (s + 1);
        if (g.w) { const sp = st.vw.b - st.vw.a, len = g.hi - g.lo, fr = len / sp;
          ok(st.vw.a <= g.lo + 1e-6 && st.vw.b >= g.hi - 1e-6, what + ': Welle nicht ganz im Bild ' + JSON.stringify([st.vw, g.lo, g.hi]));
          ok(sp >= st.N - 1e-6 || (fr > .4 && fr < .6), what + ': Welle füllt ' + Math.round(fr * 100) + ' % der Breite');
          ok(sp < st.N || 2 * len >= st.N, what + ': nicht hineingezoomt');
          ok(st.vw.a > 0 || st.vw.b < st.N || sp >= st.N, what + ': keine Nachbarschaft');
          // Wischen: Ansicht verschiebt sich, kein Punkt gesetzt; „Welle zeigen“ stellt die Ansicht her
          const c = await page.evaluate(() => { const b = document.querySelector('#svg').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * .12 }; });
          const dir = st.vw.a > 0 ? 1 : -1; await swipe(c.x - dir * 60, c.y, dir * 120); let s2 = await S();
          ok(Math.abs(s2.vw.a - st.vw.a) > .5 && s2.sel.length === 0 && Math.abs((s2.vw.b - s2.vw.a) - sp) < 1e-6, what + ': Wischen verschiebt nicht bzw. setzt einen Punkt ' + JSON.stringify([st.vw, s2.vw, s2.sel]));
          await click('[data-sz="+"]'); s2 = await S(); ok(s2.vw.b - s2.vw.a < sp - .5, what + ': + zoomt nicht');
          await click('[data-sz="-"]'); await click('[data-sz="-"]'); s2 = await S(); ok(s2.vw.b - s2.vw.a > sp - .5 || s2.vw.b - s2.vw.a >= st.N - 1e-6, what + ': − zoomt nicht heraus');
          if (touch) { await pinch(c.x, c.y + 80, 60, 200); s2 = await S(); ok(s2.vw.b - s2.vw.a < (st.N) && s2.sel.length === 0, what + ': zwei Finger zoomen nicht'); }
          else { await page.mouse.move(c.x, c.y + 60); await page.mouse.wheel(0, -300); await page.waitForTimeout(100); const s3 = await S(); ok(s3.vw.b - s3.vw.a < s2.vw.b - s2.vw.a - .5, what + ': Mausrad zoomt nicht'); }
          await click('[data-sz="fit"]'); s2 = await S(); ok(Math.abs(s2.vw.a - st.vw.a) < 1e-6 && Math.abs(s2.vw.b - st.vw.b) < 1e-6, what + ': „Welle zeigen“ stellt die Ansicht nicht her');
        }
        // Punkte an den richtigen Wendepunkten mit echten Tipps (Schritt 1: Start ist ein Punkt)
        const want = g.truth.slice(0, g.n); await page.evaluate(() => document.querySelector('#svg').scrollIntoView({ block: 'center' }));
        for (let k = 0; k < g.n; k++) { const p = await at(want[k]); if (!p.in) { ok(false, what + ': Wendepunkt außerhalb der Ansicht'); break; } await tap(p.x, p.y); }
        st = await S(); ok(st.sel.length === g.n, what + ': ' + st.sel.length + ' von ' + g.n + ' Punkten gesetzt ' + JSON.stringify([st.sel, want]));
        if (g.w) { const L = await labs(), sl = L.filter(l => l.sub), exp = g.n === 5 ? ['i', 'ii', 'iii', 'iv', 'v'] : ['a', 'b', 'c'];
          ok(exp.every(t => sl.some(l => l.t === t)) && !sl.some(l => /[()]/.test(l.t)), what + ': Subwellen-Labels ' + sl.map(l => l.t).join(' '));
          const ml = L.filter(l => !l.sub), mfs = Math.min(...ml.map(l => l.fs));
          ok(sl.every(l => l.fs < mfs), what + ': Subwellen nicht kleiner als Hauptwellen (' + sl[0].fs + ' / ' + mfs + ')');
          ok(sl.every(l => /74, 125, 255/.test(l.bg) && /11, 27, 58/.test(l.col)), what + ': Farbe ' + (sl[0] && sl[0].bg + ' / ' + sl[0].col));
          ok(sl.every(l => con(l.col, l.bg) >= 4.5), what + ': Kontrast ' + (sl[0] && con(sl[0].col, sl[0].bg).toFixed(2)));
          ok(sl.every(l => l.h >= 9), what + ': Subwellen-Labels am Bildschirm zu klein (' + Math.min(...sl.map(l => l.h)).toFixed(1) + ' px)');
          const lfs = await page.evaluate(() => LFS()); ok(ml.every(l => l.fs === lfs), what + ': Hauptwellen-Labels verändert (' + ml.map(l => l.fs).join('/') + ' statt ' + lfs + ')');
          lapCheck(L, what);
          const sv = await page.evaluate(() => { const b = document.querySelector('#svg').getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; });
          ok(L.every(l => { const q = l.rb || l; return q.x >= sv.x - 1 && q.y >= sv.y - 1 && q.x + q.w <= sv.r + 1 && q.y + q.h <= sv.b + 1; }), what + ': Label abgeschnitten bzw. außerhalb des Charts ' + JSON.stringify([sv, L.filter(l => { const q = l.rb || l; return !(q.x >= sv.x - 1 && q.y >= sv.y - 1 && q.x + q.w <= sv.r + 1 && q.y + q.h <= sv.b + 1); })]));
          // Punkt ziehen im gezoomten Chart: der mittlere Punkt wandert eine Kerze und zurück (Label bleibt)
          const k = Math.floor(g.n / 2), i0 = st.sel[k], a = await at(i0), b2 = await at(i0 + (st.sel[k + 1] - i0 > 1 ? 1 : -1));
          if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a.x, y: a.y }] }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b2.x - a.x) * i / 6, y: a.y }] });
            await page.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(450); }
          else { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b2.x, a.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100); }
          let s4 = await S(); ok(s4.sel[k] !== i0 && s4.sel.length === g.n, what + ': Ziehen im Zoom bewegt den Punkt nicht ' + JSON.stringify([i0, s4.sel[k]]));
          await page.evaluate(([k, i]) => { TUTCTX.data.m.sel[k] = i; document.querySelector('#rst'); }, [k, i0]);
          // Rückgängig nimmt den letzten Punkt weg, Tipp setzt ihn wieder
          await click('#und'); s4 = await S(); ok(s4.sel.length === g.n - 1, what + ': Rückgängig nimmt keinen Punkt weg');
          const pl = await at(want[g.n - 1]); await page.evaluate(() => document.querySelector('#svg').scrollIntoView({ block: 'center' })); const pl2 = await at(want[g.n - 1]); await tap(pl2.x, pl2.y);
          s4 = await S(); ok(s4.sel.length === g.n, what + ': Punkt nach Rückgängig nicht wieder gesetzt');
          if (SHOTS && r === 0) await page.screenshot({ path: path.join(SHOTS, name + '-' + key + '-' + (s + 1) + '.png') });
        }
        await click('#chk'); const okp = await page.evaluate(() => !!document.querySelector('#fb .ok'));
        ok(okp, what + ': Prüfen nicht regelkonform: ' + await page.evaluate(() => document.querySelector('#fb').textContent.slice(0, 160)));
        if (!okp) break;
        if (s < st.ns - 1) { await click('#nxt'); const n2 = await S(); ok(n2.s === s + 1 && (n2.vw.a !== st.vw.a || n2.vw.b !== st.vw.b), what + ': Ansicht geht nicht zur nächsten Welle'); }
      }
    }
    ok(!errs.length, name + ': Konsolenfehler: ' + errs.slice(0, 3).join(' | '));
    console.log(name + ': ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(bad ? bad + ' von ' + checks + ' Prüfungen fehlgeschlagen' : 'Alle ' + checks + ' Prüfungen bestanden (' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
