// Test „Geteilte Zählung live“ und Stapelregel (03.12.2026, Lenny). Handy (iPhone), iPad (Touch), PC (Maus), Supabase-Attrappe (PGlite).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/zaehlung-teilen.js   (npm i playwright @electric-sql/pglite)
// Ablauf je Gerät: Liniendiagramm mit Impuls hochladen, in drei Wellengrößen zählen (Hoch von Welle 3: ③ / (5) / 5, Tief von Welle 4:
// ④ / (C) / 5), prüfen, „In Community teilen“, posten (echte Tipps). Geprüft:
//  - in „Eigenen Chart prüfen“: Stapel an beiden Pivots (Hoch: größere Welle oben, Tief: größere unten), drei Größen
//  - hochgeladen wird das Bild ohne Labels (Seitenverhältnis wie der Ausschnitt, kein Ergebnis-Streifen), die Zählung als Daten (post_count_set)
//  - Übersicht: ganzes Bild, nicht beschnitten, nur Größe 1 beschriftet; Beitrag: Ergebnis-Karte unter dem Bild (Überschrift ohne „Deine“,
//    eine Zeile je Zählung, kein langer Text doppelt)
//  - Vollbild (Antippen): Hineinzoomen (+, Doppeltipp, Mausrad bzw. zwei Finger) zeigt Größe 2 und 3, Stapelregel an Hoch und Tief, Wischen
//    verschiebt, Schließen; Rauszoomen blendet die Subwellen wieder aus
//  - alter Beitrag mit fertigem Bild: ganz sichtbar (object-fit contain), Text ohne doppelte Überschrift
//  - Zurück-Knöpfe: höchstens „← Hauptmenü“ und ein Ziel in der Ansicht (kein zusätzliches „← Zurück“)
//  - Server ohne post_count_set: Rückfall auf das fertige Bild
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8823;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 800 } }]];
// Wendepunkte in zeitlicher Folge; Hauptwellen 0–5 sind die Indizes MAIN
const PV = [20, 50, 35, 55, 45, 95, 82, 95, 89, 118, 110, 130, 112, 122, 115, 119, 106, 110, 100, 160], MAIN = [0, 1, 2, 11, 18, 19];
const CNT = [['N', MAIN], ['N', [2, 3, 4, 5, 6, 11]], ['N', [6, 7, 8, 9, 10, 11]], ['ABC', [11, 12, 13, 18]], ['N', [13, 14, 15, 16, 17, 18]]];
const MKC = PV => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 6 + Math.abs(PV[i] - PV[i - 1]) * 1.2);
  const W0 = 1100, H0 = 560, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), x: T.map(xOf), hl: PV.map((p, i) => i ? (p > PV[i - 1] ? 'h' : 'l') : 'l') }; };
// Stapelregel prüfen: Labels gleicher x-Lage (±2 px) als Stapel; am Hoch größere Welle (kleinere Größe) weiter oben, am Tief weiter unten
const stackOk = (labs, hl) => { const s = labs.slice().sort((a, b) => a.lev - b.lev); for (let i = 1; i < s.length; i++) { if (hl === 'h' ? !(s[i - 1].y < s[i].y) : !(s[i - 1].y > s[i].y)) return false; } return true; };

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  for (const [name, opt] of DEV.filter(d => !process.env.NUR || d[0].includes(process.env.NUR))) {
    const T = Date.now(), D = await makeDb(), IMG = new Map(), log = [];
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), touch = !!opt.hasTouch, errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
    page.on('dialog', d => d.accept());
    const byMail = await attach(page, D, IMG, log);
    const ben = await byMail('ben@x.de'); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }); await D.rpc(ben, 'sync_level', { p_level: 12 });
    // alter Beitrag: fertiges Bild (hoch und schmal, mit Ergebnis-Streifen) und langer Text
    await page.addInitScript(() => { if (!sessionStorage.getItem('zt')) { sessionStorage.setItem('zt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }
      sessionStorage.setItem('waveChecker.intro', '1'); });
    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { if (typeof sel === 'string') { const mb = await page.evaluate(s => { const e = document.querySelector(s), p = e && e.closest('.ocpop[hidden]'); return p ? '#' + p.id.slice(0, -1) : null; }, sel); if (mb) await tap(mb); } /* Eintrag einer Auswahl der Leiste (seit 20.12.2026): erst die Auswahl öffnen */ const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const tapXY = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    const idle = () => page.waitForFunction(() => !document.querySelector('.cmload') && !(window.CMS && CMS.busy), null, { timeout: 8000 }).catch(() => fail('lädt zu lange'));
    const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '-' + n + '.png') }); };
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    const swipe = async (x0, y0, x1, y1) => { const n = 8; if (!touch) { await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= n; i++) await page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await page.mouse.up(); return; }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }] }); await page.waitForTimeout(16); }
      await page.waitForTimeout(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    const pinch = async (cx, cy, d0, d1) => { const n = 8, pts = d => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(d0) });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(d0 + (d1 - d0) * i / n) }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    try {
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
      // alter Beitrag mit fertigem Bild (vor dem Umbau geteilt): Bild 300 × 700 mit Streifen unten
      const old = await page.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 700; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 700); g.fillStyle = '#C2410C'; g.fillRect(0, 0, 300, 20); g.fillRect(0, 680, 300, 20);
        return cv.toDataURL('image/png').split(',')[1]; });
      IMG.set(ben + '/alt.png', { buf: Buffer.from(old, 'base64'), type: 'image/png' }); await D.db.query("insert into storage.objects (bucket_id, name) values ('community', $1)", [ben + '/alt.png']);
      const oldId = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Alte Zählung', p_body: '', p_kind: 'count', p_image: ben + '/alt.png', p_check_state: 'warn', p_check_text: 'Prüfe die Subwellen. Die Hauptwellen sind regelkonform, aber in Welle 3 passt die innere Struktur nicht sicher.' });
      await page.evaluate(() => CM_FAKE_SB.__login('ben@x.de'));
      // ---- 1) Zählen in drei Größen im eigenen Bild
      const G = await page.evaluate(MKC, PV);
      await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      const lv = await page.evaluate(([G, PV, CNT]) => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
          for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
          return best ? [best.x, I.h - best.v - .5] : null; };
        const pos = PV.map((_, j) => at(j)); if (pos.some(q => !q)) return null; const ids = [];
        CNT.forEach(([z, js]) => { const F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null; const c = PGS.fadd(z, 0, pos[js[0]][0], pos[js[0]][1], 'neu'); ids.push(c);
          for (let k = 1; k < js.length; k++) PGS.fadd(z, k, pos[js[k]][0], pos[js[k]][1]); });
        return { lev: PGS.levels(), ids }; }, [G, PV, CNT]);
      ok(lv && lv.ids.every(c => c != null), 'Zählungen nicht gesetzt');
      if (lv) { const L = lv.ids.map(c => lv.lev[c]); ok(L.join() === '1,2,3,2,3', 'Wellengrößen ' + L.join()); }
      await page.evaluate(() => document.querySelector('#fchk').click()); await page.waitForTimeout(250);
      // Stapel im Ergebnis (progn): Labels am Hoch von Welle 3 und am Tief von Welle 4 (alle sichtbar, notfalls hineinzoomen)
      const stT = await page.evaluate(() => { const D = PGS.data(), by = {}; D.pts.forEach(a => { if (a[3]) (by[a[4].toFixed(1)] = by[a[4].toFixed(1)] || []).push(a); }); return Object.values(by).filter(a => a.length === 3).map(a => [a[0][4], a[0][5]]); });
      const pst = []; for (const [t, p] of stT) { let st = []; for (let k = 0; k < 6; k++) { st = await page.evaluate(([t, p]) => { PGS.show(t, p); const X = PGS.X(t);
          return [...document.querySelectorAll('#svg text.lab')].filter(l => Math.abs(+l.getAttribute('x') - X) < 2 && /wt[1-6]/.test(l.getAttribute('class'))).map(l => ({ lev: +l.getAttribute('class').match(/wt(\d)/)[1], y: +l.getAttribute('y'), t: l.textContent })); }, [t, p]);
        if (st.length >= 3) break; await page.evaluate(([t, p]) => PGS.zoom(1.5, PGS.X(t), PGS.Y(p)), [t, p]); } pst.push(st); }
      ok(pst.length === 2 && pst.every(s => s.length === 3), 'progn: zwei Stapel mit drei Labels erwartet: ' + JSON.stringify(pst));
      if (pst.length === 2) { ok(stackOk(pst[0], 'h'), 'progn: Stapel am Hoch falsch ' + JSON.stringify(pst[0])); ok(stackOk(pst[1], 'l'), 'progn: Stapel am Tief falsch ' + JSON.stringify(pst[1])); }
      // Randfall aus dem Screenshot ((C) über 2): Tief bzw. Hoch direkt am Rand der Chartfläche. Früher klappte der Stapel auf die andere Seite.
      for (const [k, hl, w] of [[1, 'l', 'unten'], [0, 'h', 'oben']]) { if (!stT[k]) continue;
        const st = await page.evaluate(([t, p, hl]) => { PGS.show(t, p); const v = PGS.view(), y = PGS.Y(p), to = hl === 'l' ? v.H - 30 : 60, a = hl === 'l' ? 60 : v.H - 40, f = (to - a) / (y - a);
          if (f > 1) PGS.zoom(f, PGS.X(t), a); const X = PGS.X(t);
          return { py: PGS.Y(p), H: v.H, labs: [...document.querySelectorAll('#svg text.lab')].filter(l => Math.abs(+l.getAttribute('x') - X) < 2 && /wt[1-6]/.test(l.getAttribute('class'))).map(l => ({ lev: +l.getAttribute('class').match(/wt(\d)/)[1], y: +l.getAttribute('y') })) }; }, [stT[k][0], stT[k][1], hl]);
        ok(st.labs.length >= 2 && stackOk(st.labs, hl), 'progn: Stapel am Rand ' + w + ' (Pivot y ' + st.py.toFixed(0) + ' von ' + st.H + ') falsch: ' + JSON.stringify(st.labs)); }
      // ---- 2) Teilen und posten (echte Tipps)
      const data = await page.evaluate(() => PGS.data()), imgWH = await page.evaluate(() => [PGS.img.w, PGS.img.h]);
      ok(data.pts.length === 28 && Object.keys(data.lev).length === 5 && data.res.rows.length === 5 && /^(ok|warn|bad)$/.test(data.res.state), 'Zählungsdaten unvollständig ' + JSON.stringify({ n: data.pts.length, rows: data.res.rows.length }));
      await tap('#occm'); await page.waitForSelector('.cmcw'); await idle();
      ok(await page.evaluate(() => !!document.querySelector('.cmatt .zl svg image') && !document.querySelector('.cmatt img')), 'Vorschau zeigt nicht die Live-Zählung');
      await tap('#cmchb'); await tap('.cmcho[data-cho="all-crypto"]'); await tap('#cmtitle'); await page.fill('#cmtitle', 'Impuls mit Subwellen'); await tap('#cmpub');
      await page.waitForSelector('.cmart'); await idle(); await page.waitForTimeout(300);
      const row = (await D.db.query("select id, image_path, count_data, check_text from public.posts where title = 'Impuls mit Subwellen'")).rows[0];
      ok(row && row.count_data && row.count_data.pts.length === 28, 'count_data nicht gespeichert: ' + (row && !row.count_data ? await D.rpc(ben, 'post_count_set', { p_post: row.id, p_data: data }).then(() => 'geht direkt', e => e.message) : ''));
      if (row) { const f = IMG.get(row.image_path), dim = await page.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + b64; await im.decode(); return [im.naturalWidth, im.naturalHeight]; }, f.buf.toString('base64'));
        ok(Math.abs(dim[0] / dim[1] - imgWH[0] / imgWH[1]) < .02, 'hochgeladenes Bild ist nicht das Bild ohne Labels: ' + dim + ' gegen ' + imgWH);
        ok(row.check_text && !/^Deine/.test(row.check_text), 'check_text: ' + row.check_text); }
      // Beitrag: Bild live, nur Größe 1, Ergebnis-Karte darunter
      const det = await page.evaluate(() => { const z = document.querySelector('.cmart .zl.zlbig'), svg = z && z.querySelector('svg'), card = document.querySelector('.cmart .cmcheck');
        return { svg: !!svg, levs: [...(svg ? svg.querySelectorAll('text[data-lev]') : [])].map(t => +t.dataset.lev), head: card && card.querySelector('.cmchk').textContent, rows: card ? card.querySelectorAll('.cmrows li').length : 0,
          txt: card && card.textContent, after: z && card && !!(z.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING),
          fits: svg && (() => { const im = svg.querySelector('image'), r = z.getBoundingClientRect(), b = im.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1; })() }; });
      ok(det.svg && det.levs.filter(l => l === 1).length === 5 && det.levs.every(l => l <= 3), 'Beitrag: fünf große Labels und nur Größe 1–3 erwartet ' + JSON.stringify(det.levs));
      ok(det.fits, 'Beitrag: Bild nicht ganz sichtbar');
      ok(/^.?\s*(Zählung regelkonform|Subwellen prüfen|Regelverstoß)$/.test((det.head || '').trim()) && det.rows === 5 && det.after, 'Ergebnis-Karte: ' + JSON.stringify([det.head, det.rows, det.after]));
      ok(!/Deine Zählung/.test(det.txt || ''), 'Ergebnis-Karte nennt „Deine Zählung“');
      // Zurück-Knöpfe im Beitrag
      const bk = async w => { const r = await page.evaluate(() => ({ back: !document.querySelector('#back').hidden, menu: !document.querySelector('#menu').hidden, inpage: [...document.querySelectorAll('#view .bk')].filter(e => e.offsetParent).length }));
        ok(!r.back && r.menu && r.inpage === 1, 'Zurück-Knöpfe ' + w + ': ' + JSON.stringify(r)); };
      await bk('Beitrag'); await page.evaluate(() => document.querySelector('.cmart .zl').scrollIntoView({ block: 'start' })); await shot('1-beitrag');
      // ---- 3) Vollbild: zoomen, Subwellen, Stapel, Wischen, Schließen
      await tap('.cmart .zl.zlbig'); await page.waitForSelector('.zlv .zlvc svg');
      ok((await page.evaluate(() => ZLS().labs.filter(l => l.lev > 3).length)) === 0, 'Vollbild: mehr als drei Größen vor dem Zoomen sichtbar');
      const vb = await page.locator('.zlvc').boundingBox();
      for (let k = 0; k < 3; k++) await tap('.zlv [data-zv="+"]');
      let z = await page.evaluate(() => ZLS());
      ok(z.s > 3 && z.labs.some(l => l.lev === 2) && z.labs.some(l => l.lev === 3), 'Vollbild: Subwellen erscheinen nicht beim Hineinzoomen ' + JSON.stringify({ s: z.s, levs: [...new Set(z.labs.map(l => l.lev))] }));
      // Stapel in der Vollbild-Ansicht: Hoch von Welle 3 und Tief von Welle 4 jeweils ins Bild wischen
      for (const [i, hl, w] of [[3, 'h', 'Hoch'], [4, 'l', 'Tief']]) {
        const px = () => page.evaluate(i => { const D = ZLD[ZLV.id].D, a = D.pts.find(b => b[3] === i && D.lev[b[1]] === 1); return [ZLV.ox + (a[4] + .5) * ZLV.sx, ZLV.oy + (D.h - a[5]) * ZLV.sy]; }, i);
        let [tx, ty] = await px(); const cx = vb.x + vb.width / 2, cy = vb.y + vb.height / 2, cl = (v, m) => Math.max(-m, Math.min(m, v));
        await swipe(cx, cy, cx + cl(vb.width / 2 - tx, vb.width * .45), cy + cl(vb.height / 2 - ty, vb.height * .4)); await page.waitForTimeout(200);
        [tx, ty] = await px(); z = await page.evaluate(() => ZLS());
        const st = z.labs.filter(l => Math.abs(l.x - tx) < 2);
        ok(st.length === 3 && stackOk(st, hl), 'Vollbild: Stapel am ' + w + ' ' + JSON.stringify(st));
        ok(tx > 0 && tx < vb.width && ty > 0 && ty < vb.height && st.every(l => l.y > 0 && l.y < vb.height), 'Vollbild: Wischen holt den Stapel am ' + w + ' nicht ins Bild ' + JSON.stringify([tx, ty])); }
      await shot('2-vollbild-zoom');
      // Zwei Finger bzw. Mausrad
      const s1 = (await page.evaluate(() => ZLS())).s;
      if (touch) await pinch(vb.x + vb.width / 2, vb.y + vb.height / 2, 200, 80); else { await page.mouse.move(vb.x + vb.width / 2, vb.y + vb.height / 2); for (let k = 0; k < 4; k++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(40); } }
      await page.waitForTimeout(150); const s2 = (await page.evaluate(() => ZLS())).s;
      ok(s2 < s1 * .8, (touch ? 'Zwei Finger' : 'Mausrad') + ' zoomt nicht heraus: ' + s1.toFixed(2) + ' → ' + s2.toFixed(2));
      await tap('.zlv [data-zv="0"]'); z = await page.evaluate(() => ZLS());
      ok(Math.abs(z.s - 1) < .01 && Math.abs(z.sy - 1) < .01 && z.labs.every(l => l.lev <= 3), 'Zurücksetzen stellt die Startansicht nicht her');
      // Doppeltipp zoomt hinein
      await tapXY(vb.x + vb.width / 2, vb.y + vb.height / 2); await page.waitForTimeout(90); await tapXY(vb.x + vb.width / 2, vb.y + vb.height / 2); await page.waitForTimeout(200);
      ok((await page.evaluate(() => ZLS().s)) > 2, 'Doppeltipp zoomt nicht');
      await tap('.zlv .zlvx'); ok(await page.evaluate(() => !document.querySelector('.zlv') && !document.documentElement.classList.contains('zlvopen')), 'Vollbild schließt nicht');
      // ---- 4) Übersicht: ganzes Bild, nur Größe 1; Antippen des Bilds öffnet das Vollbild
      await tap('.cmtop .bk'); await page.waitForSelector('.cmposts'); await idle(); await bk('Chat');
      const feed = await page.evaluate(id => { const card = document.querySelector('.cmpost[data-post="' + id + '"]'), z = card.querySelector('.zl'), svg = z.querySelector('svg'), im = svg.querySelector('image'), r = z.getBoundingClientRect(), b = im.getBoundingClientRect();
        return { levs: [...svg.querySelectorAll('text[data-lev]')].map(t => +t.dataset.lev), fits: b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1, ratio: b.width / b.height }; }, row.id);
      await page.evaluate(id => document.querySelector('.cmpost[data-post="' + id + '"]').scrollIntoView({ block: 'start' }), row.id); await shot('3-uebersicht');
      ok(feed.levs.filter(l => l === 1).length === 5 && feed.levs.every(l => l <= 3), 'Übersicht: Größe 1–3 erwartet ' + JSON.stringify(feed.levs));
      ok(feed.fits && Math.abs(feed.ratio - imgWH[0] / imgWH[1]) < .02, 'Übersicht: Bild beschnitten oder verzerrt ' + JSON.stringify(feed));
      await tap('.cmpost[data-post="' + row.id + '"] .zl'); ok(!!(await page.waitForSelector('.zlv', { timeout: 3000 }).catch(() => null)), 'Übersicht: Antippen öffnet kein Vollbild');
      await page.keyboard.press('Escape'); await page.waitForTimeout(100); ok(await page.evaluate(() => !document.querySelector('.zlv') && !!document.querySelector('.cmposts')), 'Esc schließt das Vollbild nicht');
      // alter Beitrag: ganzes Bild
      const oldF = await page.evaluate(id => { const im = document.querySelector('.cmpost[data-post="' + id + '"] img.cmthumb'); return im && { fit: getComputedStyle(im).objectFit }; }, oldId);
      ok(oldF && oldF.fit === 'contain', 'alter Beitrag in der Übersicht beschnitten ' + JSON.stringify(oldF));
      await tap('.cmpost[data-post="' + oldId + '"] .cmtitle'); await page.waitForSelector('.cmart'); await idle();
      const oldD = await page.evaluate(() => { const im = document.querySelector('.cmart img.cmimg'), c = document.querySelector('.cmart .cmcheck'); return { fit: im && getComputedStyle(im).objectFit, h: c && c.querySelector('.cmchk').textContent, p: c && c.querySelector('p').textContent }; });
      ok(oldD.fit === 'contain' && /Subwellen prüfen/.test(oldD.h) && /^Die Hauptwellen/.test(oldD.p), 'alter Beitrag: ' + JSON.stringify(oldD));
      await bk('alter Beitrag');
      // ---- 5) Rückfall: Server ohne post_count_set → fertiges Bild
      await D.db.query('alter function public.post_count_set(bigint, jsonb, jsonb) rename to post_count_set_weg');
      await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 100; return Promise.all([new Promise(r => cv.toBlob(r, 'image/png')), new Promise(r => cv.toBlob(r, 'image/png'))]).then(([a, b]) =>
        cmShareCount(a, { ok: true, state: 'ok', head: 'Deine Zählung ist regelkonform.', lines: [] }, { raw: b, data: { v: 1, w: 200, h: 100, pts: [], lev: {}, res: { state: 'ok', rows: [] } } })); });
      await page.waitForSelector('.cmcw'); await tap('#cmchb'); await tap('.cmcho[data-cho="all-crypto"]'); await tap('#cmtitle'); await page.fill('#cmtitle', 'Rückfall'); await tap('#cmpub'); await page.waitForSelector('.cmart'); await idle();
      const fb = (await D.db.query("select count_data from public.posts where title = 'Rückfall'")).rows[0];
      ok(fb && fb.count_data === null && await page.evaluate(() => !!document.querySelector('.cmart img.cmimg') && !document.querySelector('.cmart .zl')), 'Rückfall ohne post_count_set');
      await D.db.query('alter function public.post_count_set_weg(bigint, jsonb, jsonb) rename to post_count_set');
      ok(!errs.filter(e => !/post_count_set|Zählungsdaten/.test(e)).length, 'Fehler in der Konsole: ' + errs.join(' | '));
    } catch (e) { fail('Abbruch: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
    await ctx.close(); console.log(name + ': fertig (' + ((Date.now() - T) / 1000).toFixed(0) + ' s)');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
