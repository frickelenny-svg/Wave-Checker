// Test „Eigenen Chart prüfen“: Markierungen, unsichere Subwellen-Erkennung, Leiste, Wischen (seit 20.12.2026, Lenny).
// Aufruf im Repo-Ordner: node tests/ergebnis-markierung.js   (Playwright; PWCH=msedge bzw. chrome; NUR=Handy|PC; SHOTS=Ordner)
// Handy (390 px, Touch) und PC (Maus):
//  gold      Nachbau Gold/ElliottWaveSpot (tests/faelle/gold-ews.js, viele dünne Kerzen, Labels, Wasserzeichen, Kanal): Welle 3 ist fünfteilig,
//            die App meldet für Welle 3 kein Warnsignal (bis 20.12.2026: „wirkt eher dreiteilig“)
//  hinweis   unruhiger Gold-Nachbau: neutraler Hinweis „Teilstruktur von Welle 3 nicht sicher erkennbar …“ statt Warnsignal, nicht nummeriert, keine Markierung,
//            nicht in der Kurzfassung und nicht im Bild; „Nachzeichnen“ startet das Nachzeichnen (Welle hinterlegt), Strich mit echtem Finger bzw. Maus entlang
//            der Teilwellen, „Prüfen“: kein Hinweis und kein Warnsignal zu Welle 3 mehr
//  marken    Linienchart mit zwei Warnsignalen: Fähnchen in einer Reihe auf gleicher Höhe oben, je über der Welle, ohne Überlappung, Farbe der Liste,
//            gestrichelte senkrechte Linie in derselben Farbe bis zum Kurs; dasselbe im Bild zum Teilen
//  leiste    neuer Chart: eine Zeile, 3 Knöpfe, „Speichern“ mit 3 und „Teilen“ mit 2 Einträgen (öffnen, Esc, Tipp daneben), „Neues Bild“ unter dem Ergebnis;
//            gespeicherter Chart: kein „Neues Bild“
//  wischen   Handy: hineingezoomt senkrecht wischen verschiebt erst den Chart bis zum Ende, dann scrollt die Seite in derselben Bewegung weiter (ohne Stocken),
//            nach oben ebenso; waagerecht verschiebt nur die Zeitachse. PC: Ziehen verschiebt nur den Chart.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8799, SHOTS = process.env.SHOTS, GOLD = require('./faelle/gold-ews.js');
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 860 } }]];
// einfacher Linienchart (wie tests/ergebnis-kurz.js): Impuls, Welle 3 innen mit Regelbruch, Welle 5 dreiteilig → zwei Warnsignale
const LINE = [[0, 20, 12, 34, 28, 40], [40, 28, 34, 24], [24, 64, 49, 94, 44, 124], [124, 108, 116, 100], [100, 130, 115, 150]];
const MKL = String.raw`(W)=>{const all=[W[0][0]];W.forEach(w=>all.push(...w.slice(1)));const cv=document.createElement('canvas');cv.width=1000;cv.height=560;const g=cv.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,1000,560);const mn=Math.min(...all),mx=Math.max(...all),y=p=>500-(p-mn)/(mx-mn)*440,n=all.length-1,x=i=>30+i/n*920;
 g.strokeStyle='#2962FF';g.lineWidth=2;g.beginPath();all.forEach((p,i)=>i?g.lineTo(x(i),y(p)):g.moveTo(x(i),y(p)));g.stroke();
 const piv=[{x:x(0),hl:'l'}];let k=0;W.forEach((w,j)=>{k+=w.length-1;piv.push({x:x(k),hl:j%2?'l':'h'})});return{url:cv.toDataURL('image/png'),piv}}`;

(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV.filter(d => !process.env.NUR || d[0] === process.env.NUR)) {
    const ctx = await browser.newContext({ ...opt, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); }, ok = (c, m) => { n++; if (!c) fail(m); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    /* Handy: System-Teilen mit Dateien wie auf einem echten Telefon; PC: keins (20.12.2026) */ await ctx.addInitScript(mob => { window.__sh = []; if (mob) { navigator.canShare = d => !!(d && d.files && d.files.length); navigator.share = d => { window.__sh.push({ files: (d.files || []).map(f => f.type), text: d.text }); return Promise.resolve(); }; } else { try { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); } catch (_) {} } }, touch);
    await ctx.addInitScript(() => { const s = XMLSerializer.prototype.serializeToString; XMLSerializer.prototype.serializeToString = function (x) { const r = s.call(this, x); window.__xml = r; return r; }; });
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }); await page.reload();
    const tap = async sel => { const el = await page.$(sel); if (!el) return false; await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(400); const b = await el.boundingBox();
      if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(350); return true; };
    const load = async url => { await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg'); };
    const put = (piv) => page.evaluate((piv) => { const I = PGS.img, P = I.path; piv.forEach((q, j) => { const x0 = Math.round(q.x * I.crop.f); let best = null;
      for (let x = Math.max(0, x0 - 3); x <= Math.min(I.w - 1, x0 + 3); x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (q.hl === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
      if (best) PGS.fadd('N', j, best.x, I.h - best.v - .5, j ? undefined : 'neu'); }); }, piv);
    const check = async () => { await page.evaluate(() => document.querySelector('#fchk').click()); await page.waitForTimeout(250); return page.evaluate(() => PGS.res); };
    const gold = o => page.evaluate('(' + GOLD + ')(' + JSON.stringify(o) + ')');

    // ---- gold: Welle 3 fünfteilig, kein Warnsignal (vorher „wirkt eher dreiteilig“)
    let G = await gold({ tight: 1, k: 3, nz: .3, seed: 23 }); await load(G.url); await put(G.piv); let r = await check();
    ok(!(r.sub || []).some(s => s.k === 3), 'gold: Warnsignal zu Welle 3 ' + JSON.stringify(r.sub));
    ok(!(r.F || []).some(x => /Welle 3/.test(x.who)), 'gold: Befund zu Welle 3 in der Liste');

    // ---- hinweis: unruhig → neutraler Hinweis statt Warnsignal
    G = await gold({ tight: 1, k: 3, nz: .45, s3: [1858, 1920, 1898, 2024, 2002, 2075], seed: 3 }); await load(G.url); await put(G.piv); r = await check();
    const h = await page.evaluate(() => ({ hint: [...document.querySelectorAll('#fb .ochint')].map(e => e.textContent), btn: !!document.querySelector('#fb .ochint [data-ocnz]'),
      F: PGS.res.F, share: PGS.res.share(), marks: [...document.querySelectorAll('#svg .ocbg')].length }));
    ok((r.hint || []).some(x => x.k === 3) && h.hint.some(t => /Teilstruktur von Welle 3 nicht sicher erkennbar\. Zum Prüfen nachzeichnen\?/.test(t)) && h.btn, 'hinweis: neutraler Hinweis fehlt ' + JSON.stringify(h.hint));
    ok(!(r.sub || []).some(s => s.k === 3) && !h.F.some(x => /Welle 3/.test(x.who)), 'hinweis: trotzdem Warnsignal zu Welle 3');
    ok(!/Teilstruktur|nachzeichnen/i.test(h.share), 'hinweis: steht in der Kurzfassung: ' + h.share);
    ok(h.marks === h.F.length, 'hinweis: Markierung ohne Befund im Chart');
    await page.evaluate(() => { window.__xml = ''; }); await page.evaluate(() => document.querySelector('#ocsave').click()); await page.waitForTimeout(900);
    const xml = await page.evaluate(() => window.__xml || '');
    ok(xml && !/Teilstruktur|nachzeichnen/i.test(xml) && (xml.match(/ocmk/g) || []).length === h.F.length, 'hinweis: Bild enthält den Hinweis bzw. falsche Markierungen');
    // Nachzeichnen starten
    await tap('#fb [data-ocnz]'); await page.waitForTimeout(500);
    const tr = await page.evaluate(() => ({ on: PGS.img.trace, band: !!document.querySelector('#svg .octrw'), chk: !!document.querySelector('#fchk') }));
    ok(tr.on && tr.band && tr.chk, 'hinweis: „Nachzeichnen“ startet das Nachzeichnen nicht ' + JSON.stringify(tr));
    // Strich entlang der Teilwellen von Welle 3 (echte Geste), in Bildschirmkoordinaten
    await page.evaluate(() => document.querySelector('#pgc').scrollIntoView({ block: 'center' })); await page.waitForTimeout(400);
    const pts = await page.evaluate((sub) => { const I = PGS.img, P = I.path, b = document.querySelector('#svg').getBoundingClientRect(); const out = [];
      const pv = sub.map(q => { const x0 = Math.round(q.x * I.crop.f); let best = null; for (let x = x0 - 3; x <= x0 + 3; x++) { const v = q.hl === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (q.hl === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
        return { x: b.left + PGS.X(best.x), y: b.top + PGS.Y(I.h - best.v - .5) }; });
      for (let i = 1; i < pv.length; i++) { const a = pv[i - 1], c = pv[i], k = Math.max(2, Math.ceil(Math.hypot(c.x - a.x, c.y - a.y) / 3)); for (let j = i > 1 ? 1 : 0; j <= k; j++) out.push({ x: a.x + (c.x - a.x) * j / k, y: a.y + (c.y - a.y) * j / k }); }
      return out; }, G.sub);
    if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0].x, y: pts[0].y }] });
      for (const p of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x, y: p.y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(p.x, p.y); await page.mouse.up(); }
    await page.waitForTimeout(400);
    const man = await page.evaluate(() => { let c = 0; PGS.img.path.man.forEach(v => c += v); return c; }); ok(man > 50, 'hinweis: Strich nicht nachgezeichnet (' + man + ' Spalten)');
    r = await check();
    ok(!(r.hint || []).some(x => x.k === 3) && !(r.sub || []).some(s => s.k === 3), 'hinweis: nach dem Nachzeichnen noch Hinweis/Warnsignal zu Welle 3 ' + JSON.stringify([r.hint, r.sub]));
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'hinweis-' + name + '.png'), fullPage: true });

    // ---- marken: zwei Warnsignale im Linienchart
    const L = await page.evaluate('(' + MKL + ')(' + JSON.stringify(LINE) + ')'); await load(L.url); await put(L.piv); r = await check();
    const mk = await page.evaluate(() => { const svg = document.querySelector('#svg'), sb = svg.getBoundingClientRect();
      return { F: PGS.res.F, TP: null, m: [...svg.querySelectorAll('.ocbg')].map(g => { const t = g.querySelector('.ocmk'), b = t.getBoundingClientRect(), l = g.querySelector('.ocml'), lb = l.getBoundingClientRect();
        return { f: +g.dataset.f, x: b.left - sb.left, y: b.top - sb.top, w: b.width, h: b.height, fill: t.getAttribute('fill'), txt: g.querySelector('text').textContent, ls: l.getAttribute('stroke'), ld: l.getAttribute('stroke-dasharray'), lt: lb.top - sb.top, lbot: lb.bottom - sb.top, d: l.getAttribute('d') }; }) }; });
    ok(mk.m.length === 2 && mk.F.length === 2, 'marken: nicht zwei Markierungen ' + mk.m.length);
    ok(mk.m.every(q => Math.abs(q.y - mk.m[0].y) < .5) && mk.m[0].y < 60, 'marken: nicht in einer Reihe oben ' + JSON.stringify(mk.m.map(q => q.y)));
    ok(mk.m.every((q, i) => mk.m.every((o, j) => i === j || q.x + q.w <= o.x || o.x + o.w <= q.x)), 'marken: Markierungen überlappen');
    ok(mk.m.every(q => q.fill === mk.F[q.f].c && q.txt === '!' + (q.f + 1)), 'marken: Farbe bzw. Nummer passt nicht zur Liste');
    ok(mk.m.every(q => q.ld && q.lbot - q.lt > 10 && /V/.test(q.d)), 'marken: gestrichelte senkrechte Linie fehlt bzw. zu kurz ' + JSON.stringify(mk.m.map(q => [q.ld, q.lt, q.lbot])));
    const cl = await page.evaluate(() => [...document.querySelectorAll('#svg .pgwb, #svg .ocfb')].length); ok(cl >= 2, 'marken: Hervorhebung der Welle fehlt');
    // Bild zum Teilen: Fähnchen und Linien auch dort
    await page.evaluate(() => { window.__xml = ''; document.querySelector('#ocsave').click(); }); await page.waitForTimeout(900);
    const x2 = await page.evaluate(() => window.__xml || '');
    const ys = [...x2.matchAll(/class="ocmk" d="M[\d.]+ ([\d.]+)H/g)].map(m => +m[1]);
    ok(ys.length === 2 && ys[0] === ys[1] && (x2.match(/stroke-dasharray="4 3"/g) || []).length >= 2, 'marken: im Bild nicht dieselben Fähnchen mit Linie ' + ys);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'marken-' + name + '.png'), fullPage: true });

    // ---- leiste: neuer Chart
    const dk = await page.evaluate(() => { const d = document.querySelector('#view .dock'), kids = [...d.children].filter(e => getComputedStyle(e).display !== 'none'), bs = kids.map(e => e.getBoundingClientRect()), db = d.getBoundingClientRect();
      return { n: kids.length, ids: kids.map(e => e.id || e.firstElementChild.id), tops: bs.map(b => Math.round(b.top)), right: Math.max(...bs.map(b => b.right)), h: db.height, vw: innerWidth, nw: !!document.querySelector('#ocnew:not([hidden])') }; });
    ok(dk.n === 3 && new Set(dk.tops).size === 1 && dk.right <= dk.vw && dk.h <= 90, 'leiste: nicht eine Zeile mit 3 Knöpfen ' + JSON.stringify(dk));
    ok(dk.nw, 'leiste: „Neues Bild“ fehlt beim neuen Chart');
    const cut = await page.evaluate(() => [...document.querySelectorAll('#view .dock button, #view .dock .ocmb>span')].filter(e => e.offsetParent && !e.closest('.ocpop') && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim())); ok(!cut.length, 'leiste: Text abgeschnitten ' + cut);
    await tap('#ocsvm'); let mn = await page.evaluate(() => { const p = document.querySelector('#ocsvmp'); return { open: !p.hidden, items: [...p.querySelectorAll('button')].map(b => b.id), ex: document.querySelector('#ocsvm').getAttribute('aria-expanded') }; });
    ok(mn.open && mn.items.join() === 'ocgal,ocsave,ocfc' && mn.ex === 'true', 'leiste: Auswahl „Speichern“ ' + JSON.stringify(mn));
    const vis = await page.evaluate(() => { const b = document.querySelector('#ocfc').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && b.right <= innerWidth && b.left >= 0; }); ok(vis, 'leiste: Auswahl nicht ganz im Bild');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150); ok(await page.evaluate(() => document.querySelector('#ocsvmp').hidden), 'leiste: Esc schließt nicht');
    await tap('#ocshm'); mn = await page.evaluate(() => [...document.querySelectorAll('#ocshmp:not([hidden]) button')].map(b => b.id)); ok(mn.join() === (touch ? 'ocshare,occm' : 'ocimg,octxt,ocdl,occm'), 'leiste: Auswahl „Teilen“ ' + mn);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'leiste-' + name + '.png') });
    if (touch) await page.touchscreen.tap(20, 300); else await page.mouse.click(20, 300); await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.querySelector('#ocshmp').hidden), 'leiste: Tipp daneben schließt nicht');
    if (!touch) { // PC (20.12.2026): Text kopieren, Bild herunterladen, Bild kopieren nicht erlaubt → herunterladen mit Hinweis
      await tap('#ocshm'); await tap('#octxt'); await page.waitForTimeout(400);
      const tc = await page.evaluate(async () => ({ clip: await navigator.clipboard.readText(), txt: PGS.res.share(), toast: document.querySelector('#toast').textContent }));
      ok(tc.clip === tc.txt && /Text kopiert/.test(tc.toast), 'teilen: „Text kopieren“ ' + JSON.stringify(tc));
      let dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await tap('#ocshm'); await tap('#ocdl'); ok(!!(await dl), 'teilen: „Bild herunterladen“ lädt nichts');
      await page.evaluate(() => { navigator.clipboard.write = () => Promise.reject(new DOMException('nein', 'NotAllowedError')); });
      dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await tap('#ocshm'); await tap('#ocimg'); const d2 = await dl; await page.waitForTimeout(300);
      const fb = await page.evaluate(() => ({ toast: document.querySelector('#toast').textContent, via: PGS.lastShare.via }));
      ok(!!d2 && fb.via === 'save' && /nicht erlaubt.*heruntergeladen/.test(fb.toast), 'teilen: Rückfall beim Bild kopieren ' + JSON.stringify(fb));
    } else { await tap('#ocshm'); await tap('#ocshare'); await page.waitForTimeout(1200); const c = await page.evaluate(() => window.__sh.slice(-1)[0]); ok(c && c.files[0] === 'image/png' && c.text, 'teilen: Handy-Teilen-Menü bekam nicht Bild + Text ' + JSON.stringify(c)); }
    // gespeicherter Chart: kein „Neues Bild“
    await page.evaluate(() => { PGS.img.gal = { id: 'x', title: 'Test', counter: null }; document.querySelector('#ocedit').click(); }); await page.waitForTimeout(200); await check();
    ok(!(await page.$('#ocnew:not([hidden])')), 'leiste: „Neues Bild“ beim gespeicherten Chart');
    ok(await page.evaluate(() => [...document.querySelector('#view .dock').children].length) === 3, 'leiste: gespeicherter Chart nicht 3 Knöpfe');
    await page.evaluate(() => { PGS.img.gal = null; });

    // ---- wischen
    for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('[data-zm="+"]').click()); await page.waitForTimeout(200);
    await page.evaluate(() => { const b = document.querySelector('#pgc').getBoundingClientRect(); scrollBy(0, b.top + b.height / 2 - innerHeight / 2); }); await page.waitForTimeout(300);
    const st = () => page.evaluate(() => ({ s: scrollY, yr: PGS.view().yr, h: PGS.img.h, sc: PGS.view().sc }));
    const sb = await page.evaluate(() => { const b = document.querySelector('#svg').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * .35 }; });
    if (touch) {
      const swipe = async (dy, dx) => { const tr = []; let x = sb.x, y = sb.y; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= 40; i++) { x = sb.x + (dx || 0) * i / 40; y = sb.y + dy * i / 40; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); tr.push(await st()); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(700); return tr; };
      let s0 = await st();
      // nach oben wischen (Finger nach oben): Chart zeigt tiefere Kurse bis zum unteren Ende, dann scrollt die Seite nach unten
      let tr = await swipe(-520); let s1 = await st();
      const atB = tr.findIndex(q => q.yr[0] <= .01); const after = atB >= 0 ? tr.slice(atB) : [];
      ok(s0.yr[0] > 1 && atB > 0, 'wischen: Chart erreicht das untere Ende nicht ' + JSON.stringify([s0.yr, s1.yr]));
      ok(tr.slice(0, Math.max(0, atB - 1)).every(q => q.s === s0.s), 'wischen: Seite scrollt, bevor der Chart am Ende ist');
      ok(after.length > 5 && after[after.length - 1].s - after[0].s > 80 && after.slice(2).every((q, i) => q.s >= after[i + 1].s), 'wischen: Seite scrollt nicht ohne Stocken weiter ' + JSON.stringify(after.map(q => q.s)));
      ok(s1.s >= after[after.length - 1].s, 'wischen: Schwung fehlt bzw. springt zurück');
      // zurück nach oben: Chart bis zum oberen Ende, dann Seite nach oben
      const sTop = s1.s; tr = []; for (let k = 0; k < 4 && !tr.some(q => q.yr[1] >= q.h - .01 && q.s < sTop - 230); k++) { Object.assign(sb, await page.evaluate(() => { let b = document.querySelector('#svg').getBoundingClientRect(); const vis = b.bottom - 26 - Math.max(b.top + 60, 70); if (vis < 160) { scrollBy(0, -(160 - vis)); b = document.querySelector('#svg').getBoundingClientRect(); } /* Chart ein Stück ins Bild holen (wie Wischen neben dem Chart) */ return { x: b.left + b.width / 2, y: Math.max(b.top + 60, 70) + 10 }; })); await page.waitForTimeout(200); const sT = (await st()).s; if (process.env.DBG) console.log('   swipe', JSON.stringify(sb), await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return (e && (e.id || e.className.baseVal || e.className || e.tagName)) + ' svgtop ' + Math.round(document.querySelector('#svg').getBoundingClientRect().top); }, [sb.x, sb.y])); tr = tr.concat(await swipe(400)); }
      const s2 = await st(); const atT = tr.findIndex(q => q.yr[1] >= q.h - .01); ok(atT >= 0, 'wischen: Chart erreicht das obere Ende nicht ' + JSON.stringify(s2.yr));
      const tl = tr.slice(Math.max(0, atT)); ok(atT >= 0 && tl.length > 3 && tl[tl.length - 1].s < tl[0].s - 40, 'wischen: Seite scrollt nach oben nicht weiter ' + JSON.stringify(tl.map(q => q.s)));
      // waagerecht: Zeitachse, Seite bleibt
      await page.evaluate(() => { const b = document.querySelector('#pgc').getBoundingClientRect(); scrollBy(0, b.top + b.height / 2 - innerHeight / 2); }); await page.waitForTimeout(300);
      Object.assign(sb, await page.evaluate(() => { const b = document.querySelector('#svg').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * .35 }; }));
      s0 = await st(); tr = await swipe(0, -150); s1 = await st();
      ok(s1.s === s0.s && Math.abs(s1.sc - s0.sc) > 50, 'wischen: waagerecht nicht nur Zeitachse ' + JSON.stringify([s0.s, s1.s, s0.sc, s1.sc]));
    } else {
      const s0 = await st(); await page.mouse.move(sb.x, sb.y); await page.mouse.down(); for (let i = 1; i <= 20; i++) await page.mouse.move(sb.x, sb.y - i * 20); await page.mouse.up(); await page.waitForTimeout(300); const s1 = await st();
      ok(s1.s === s0.s && s1.yr[0] < s0.yr[0], 'wischen PC: Ziehen verschiebt nicht nur den Chart ' + JSON.stringify([s0, s1]));
    }
    if (errs.length) fail('Fehler in der Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(n + ' Prüfungen, ' + (bad ? bad + ' FEHLER' : 'alles in Ordnung') + ' (' + Math.round((Date.now() - T0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
