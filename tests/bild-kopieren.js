// Test „Zählung als Bild kopieren, teilen, herunterladen“ (23.12.2026, Lenny): Handy (System-Teilen als Attrappe) und PC (echte Zwischenablage), je zwei Konten.
// Prüft: nach dem Prüfen, aus dem Teilen-Blatt in „Meine Charts“, von der Chat-Karte und aus dem Vollbild kommt immer genau ein PNG (kein SVG, kein HTML, keine
// Adresse), gleiche Maße und praktisch gleiche Pixel wie nach dem Prüfen, gleiche Kurzfassung; nie über TBPX Pixel bzw. TBBYTES (auch bei einem großen, stark
// verrauschten Foto); Labels mindestens so groß wie am Bildschirm; ungeprüfte Zählung ohne Häkchen, Fazit oder „Regelcheck“; nichts wird gezählt (Lernstand,
// Statistik) und die Seite bleibt unverändert; Herunterladen; zu späte Freigabe am Handy → „Das Bild ist fertig.“ · „Teilen“; Texte Deutsch und Englisch.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/bild-kopieren.js   (NUR=PC, SHOTS=Ordner für die Bilder)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const C = require('./community/charts');
const PORT = 8847, NUR = process.env.NUR, SHOTS = process.env.SHOTS;
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['PC', { viewport: { width: 1366, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] }]];
// Texte auf der Leinwand mitschreiben, System-Teilen als Attrappe (__deny = einmal „kein frischer Tipp“)
const INIT = () => { window.__txt = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s) { window.__txt.push(String(s)); return f.apply(this, arguments); };
  if (matchMedia('(pointer:coarse)').matches) { window.__sh = []; navigator.canShare = o => !!(o && o.files && o.files.length);
    navigator.share = async o => { if (window.__deny) { window.__deny = false; throw new DOMException('x', 'NotAllowedError'); } window.__sh.push(o); }; }
  else { navigator.share = async () => { window.__pcshare = true; }; } };

(async () => {
  const t0 = Date.now(), srv = await C.serve(PORT); let bad = 0, checks = 0;
  const br = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  for (const [name, opt] of DEV) { if (NUR && !name.includes(NUR)) continue;
    const T = Date.now(), phone = !!opt.hasTouch, ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + name + ': ' + m); } }, errs = [];
    try {
      const w = await C.world(), mk = async mail => { const ctx = await br.newContext(opt), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
        p.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
        await w.attach(p, INIT); await p.goto('http://localhost:' + PORT + '/?community=1'); await p.waitForSelector('.cmchats'); await C.login(p, mail); return p; };
      const a = await mk('anna@x.de'), b = await mk('ben@x.de');
      const tap = async (p, sel) => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 6000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(80); phone ? await l.tap() : await l.click(); };
      // Auslösen und das Ergebnis lesen: PC aus der Zwischenablage (alle Formate), Handy aus der Teilen-Attrappe; dazu Maße, Größe, Pixel (klein gerechnet), Texte im Bild
      const grab = async (p, sel, tag) => { await p.evaluate(ph => { window.__txt = []; if (ph) window.__sh = []; const t = document.querySelector('#toast'); if (t) { t.className = ''; t.innerHTML = ''; } }, phone);
        if (!phone) await p.evaluate(() => navigator.clipboard.writeText('VORHER'));
        await tap(p, sel);
        const done = await p.waitForFunction(ph => ph ? window.__sh.length : /Bild kopiert|Image copied|heruntergeladen/.test((document.querySelector('#toast') || {}).textContent || ''), phone, { timeout: 15000 }).then(() => true, () => false);
        if (!done) { ok(false, tag + ': kein Bild (' + await p.evaluate(() => (document.querySelector('#toast') || {}).textContent) + ')'); return null; }
        const r = await p.evaluate(async ph => { let blob, types, text = null;
          if (ph) { const o = window.__sh[0]; blob = o.files[0]; types = o.files.map(f => f.type); text = o.text || ''; } else { const it = await navigator.clipboard.read(); types = it.flatMap(x => x.types); const i = it.find(x => x.types.includes('image/png')); blob = i ? await i.getType('image/png') : null; }
          if (!blob) return { types }; const u8 = new Uint8Array(await blob.arrayBuffer()), bm = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = 160; c.height = 120;
          const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, 160, 120); let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
          return { types, text, w: bm.width, h: bm.height, n: blob.size, sig: [...u8.slice(0, 8)].join(), px: [...g.getImageData(0, 0, 160, 120).data], txt: [...new Set(window.__txt)], b64: btoa(s), max: TBPX, mb: TBBYTES }; }, phone);
        ok(r.types.join() === 'image/png' && r.sig === '137,80,78,71,13,10,26,10', tag + ': nicht genau ein PNG: ' + r.types.join());
        if (r.w) { ok(r.w <= r.max && r.h <= r.max && r.n <= r.mb, tag + ': über der Grenze ' + r.w + '×' + r.h + ', ' + r.n); console.log('  ' + name + ' ' + tag + ': PNG ' + r.w + '×' + r.h + ', ' + Math.round(r.n / 1024) + ' KB');
          if (SHOTS) fs.writeFileSync(path.join(SHOTS, name + '-' + tag.replace(/\W+/g, '-') + '.png'), Buffer.from(r.b64, 'base64')); }
        return r; };
      const text = async p => { if (phone) return null; await tap(p, '#octxt2'); await p.waitForFunction(() => /Text kopiert|Text copied/.test(document.querySelector('#toast').textContent)); return p.evaluate(() => navigator.clipboard.readText()); };
      const same = (x, y, tag) => { if (!x || !y || !x.px || !y.px) return ok(false, tag + ': Bild fehlt'); let d = 0; x.px.forEach((v, i) => d += Math.abs(v - y.px[i])); d /= x.px.length;
        ok(x.w === y.w && x.h === y.h && d < 2.5, tag + ': anders als nach dem Prüfen (' + x.w + '×' + x.h + ' / ' + y.w + '×' + y.h + ', Abweichung ' + d.toFixed(2) + ')'); ok(x.txt.join('|') === y.txt.join('|'), tag + ': Text im Bild anders: ' + x.txt.join('|')); };
      const state = p => p.evaluate(() => [localStorage.getItem('waveChecker.lernstand'), localStorage.getItem('waveChecker.statQ'), localStorage.getItem('waveChecker.path'), document.querySelectorAll('main').length].join('#'));

      // ---- 1) nach dem Prüfen: Vergleichsbild und Kurzfassung (Welle 2 unter dem Start von Welle 1 → Regelverstoß mit Nummer)
      const G = await a.evaluate(C.MKC, [20, 60, 8, 100, 80, 125]); await C.upload(a, G); await C.count(a, G); await tap(a, '#fchk'); await a.waitForSelector('#ocshm');
      await tap(a, '#ocshm'); const ref = await grab(a, phone ? '#ocshare' : '#ocimg', 'nach dem Prüfen'), refT = phone ? ref.text : await text(a);
      ok(/^Regelcheck: .*✗/.test(refT) && ref.txt.some(s => /Regelverstoß/.test(s)) && ref.txt.some(s => /keine Kursprognose/.test(s)), 'Vergleichstext: ' + refT);
      const vw = await a.evaluate(() => PGS.view().W); ok(ref.w >= vw, 'Labels kleiner als am Bildschirm');
      const save = async t => { await a.evaluate(() => glSave(PGS.img, PGS.data())); await a.fill('#glname', t); await tap(a, '#glsavego'); await a.waitForFunction(() => !document.querySelector('.glsheet')); };
      await save('Geprüft');
      // ---- 2) ungeprüfte Zählung speichern
      const G2 = await a.evaluate(C.MKC, C.PV); await C.upload(a, G2); await C.count(a, G2); await save('Ungeprüft');
      // ---- 3) Teilen-Blatt: dieselben Wege, gleiches Bild, gleicher Text
      await a.evaluate(() => charts()); await a.waitForSelector('.glt'); const ids = await a.evaluate(() => Object.fromEntries(GLS.list.map(c => [c.title, c.id])));
      const open = async id => { await tap(a, '.glt[data-g="' + id + '"] .glact button:nth-child(2)'); await a.waitForSelector('.glimgs'); };
      await open(ids['Geprüft']);
      const btn = await a.evaluate(() => [...document.querySelectorAll('.glimgs button')].map(x => x.textContent + ':' + (x.getBoundingClientRect().height >= 44)).join());
      ok(btn === (phone ? 'Bild teilen:true,Bild herunterladen:true' : 'Bild kopieren:true,Text kopieren:true,Bild herunterladen:true'), 'Knöpfe im Teilen-Blatt: ' + btn);
      if (SHOTS) await a.screenshot({ path: path.join(SHOTS, name + '-blatt.png') });
      for (let i = 0; i < 100 && !w.LOG.includes('learn_save'); i++) await a.waitForTimeout(100); await a.waitForTimeout(800); // der Abgleich der echten Prüfung läuft verzögert
      const st0 = await state(a), n0 = w.LOG.filter(x => x === 'learn_save' || x === 'stat_count').length, pg = await a.evaluate(() => { window.__pg = PGS; return !!PGS; });
      const gal = await grab(a, '#glimg', 'Meine Charts'); same(gal, ref, 'Meine Charts');
      const galT = phone ? gal && gal.text : await text(a); ok(galT === refT, 'Meine Charts: Kurzfassung anders: ' + galT);
      const st2 = await state(a); ok(st2 === st0 && await a.evaluate(() => PGS === window.__pg && !!document.querySelector('.glw')) && w.LOG.filter(x => x === 'learn_save' || x === 'stat_count').length === n0, 'Teilen hat etwas gezählt oder die Seite verändert: ' + (st2 === st0) + ' ' + w.LOG.slice(-6).join());
      if (!phone) { await open(ids['Geprüft']); await a.evaluate(() => navigator.clipboard.writeText('VORHER')); await tap(a, '#gltxt'); await a.waitForFunction(() => /Text kopiert/.test(document.querySelector('#toast').textContent));
        ok(await a.evaluate(() => navigator.clipboard.readText()) === refT, '„Text kopieren“ im Blatt'); ok(!(await a.evaluate(() => window.__pcshare)), 'PC: Windows-Teilen geöffnet'); }
      await open(ids['Geprüft']); const [dl] = await Promise.all([a.waitForEvent('download', { timeout: 10000 }), tap(a, '#gldl')]); const df = fs.readFileSync(await dl.path());
      ok(/\.png$/.test(dl.suggestedFilename()) && df.toString('latin1', 1, 4) === 'PNG' && df.readUInt32BE(16) === ref.w, 'Herunterladen: ' + dl.suggestedFilename());
      // ---- 4) ungeprüft: nichts behauptet ein Ergebnis
      await open(ids['Ungeprüft']); const un = await grab(a, '#glimg', 'ungeprüft'), unT = phone ? un.text : await text(a);
      ok(unT === 'Elliott-Wellen-Zählung, noch nicht geprüft' && un.txt.some(s => /noch nicht geprüft/.test(s)), 'ungeprüft: Text ' + unT + ' / ' + un.txt.join('|'));
      ok(!/[✓✗⚠]|Regelcheck|verletzt|regelkonform|Warnsignal|Prüfung nach/.test(unT + un.txt.join('|')), 'ungeprüft behauptet ein Ergebnis: ' + un.txt.join('|'));
      // ---- 5) an den Freund schicken: Chat-Karte und Vollbild
      for (const t of ['Geprüft', 'Ungeprüft']) { await open(ids[t]); await tap(a, '.glfr'); await a.waitForFunction(() => !document.querySelector('.glsheet')); }
      await b.evaluate(c => dmChat(c), w.chat); await b.waitForFunction(() => document.querySelectorAll('.dmchart .zl svg').length === 2); await b.evaluate(() => { const x = document.querySelector('.pushask button'); if (x) x.click(); });
      const lab = phone ? 'Bild teilen' : 'Bild kopieren'; ok(await b.evaluate(l => [...document.querySelectorAll('.dmchart .dmimgb')].every(x => x.textContent === l && x.getBoundingClientRect().height >= 40), lab), 'Knopf an der Chat-Karte');
      const k1 = await b.evaluate(() => [...document.querySelectorAll('.dmchart')].map(x => x.closest('.dmm').dataset.m)), st1 = await state(b);
      const card = await grab(b, '.dmm[data-m="' + k1[0] + '"] .dmimgb', 'Chat-Karte'); same(card, ref, 'Chat-Karte'); ok((phone ? card.text : await text(b)) === refT, 'Chat-Karte: Kurzfassung');
      const cu = await grab(b, '.dmm[data-m="' + k1[1] + '"] .dmimgb', 'Chat-Karte ungeprüft'); ok(cu && !/[✓✗]|Regelcheck/.test(cu.txt.join('|')), 'Chat-Karte ungeprüft behauptet ein Ergebnis');
      if (SHOTS) await b.screenshot({ path: path.join(SHOTS, name + '-chat.png') });
      await tap(b, '.dmm[data-m="' + k1[0] + '"] .zl'); await b.waitForSelector('.zlv svg'); await b.evaluate(() => { ZLV.zoom(3, 100, 100); }); // hineingezoomt: trotzdem das ganze Bild
      ok((await b.textContent('.zlvimg')) === lab, 'Knopf im Vollbild'); const full = await grab(b, '.zlvimg', 'Vollbild'); same(full, ref, 'Vollbild');
      ok(await b.evaluate(() => { const t = document.querySelector('#toast'), r = t.getBoundingClientRect(); if (!t.classList.contains('show')) return true; t.style.pointerEvents = 'auto'; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); t.style.pointerEvents = ''; return !!(e && e.closest('#toast')); }), 'Meldung liegt hinter dem Vollbild');
      if (SHOTS) await b.screenshot({ path: path.join(SHOTS, name + '-vollbild.png') });
      ok(await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector('.zlvc').clientHeight > innerHeight * .5), 'Vollbild: Leiste zu hoch oder waagerechte Scrollleiste');
      await tap(b, '.zlvx'); ok(await state(b) === st1, 'Chat: etwas gezählt oder Seite verändert');
      // ---- 6) Handy: Freigabe zu spät → Meldung mit Knopf
      if (phone) { await b.evaluate(() => { window.__deny = true; window.__sh = []; }); await tap(b, '.dmm[data-m="' + k1[0] + '"] .dmimgb'); await b.waitForSelector('#tbgo'); ok(/Das Bild ist fertig/.test(await b.textContent('#toast')), 'Meldung „fertig“');
        await b.locator('#tbgo').tap(); await b.waitForFunction(() => window.__sh.length === 1); ok(await b.evaluate(() => window.__sh[0].files[0].type === 'image/png'), 'zweiter Tipp teilt das Bild'); }
      // Bild nicht erreichbar: verständliche Meldung, danach geht es wieder
      const keep = [...w.FILES]; w.FILES.clear(); await b.evaluate(() => { document.querySelector('#toast').textContent = ''; }); await tap(b, '.dmm[data-m="' + k1[0] + '"] .dmimgb');
      ok(await b.waitForFunction(() => /ließ sich nicht laden/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 }).then(() => true, () => false), 'Meldung ohne Bild'); keep.forEach(([k, v]) => w.FILES.set(k, v));
      // ---- 7) großes, stark verrauschtes Foto: Grenze hält, Bild bleibt mindestens in Bildschirmgröße
      const N = await a.evaluate(() => { const c = document.createElement('canvas'); c.width = 2000; c.height = 1500; const g = c.getContext('2d'), d = g.createImageData(2000, 1500); let s = 7; for (let i = 0; i < d.data.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d.data[i] = i % 4 === 3 ? 255 : s >> 16 & 255; } g.putImageData(d, 0, 0); return c.toDataURL('image/png').length; });
      const big = await a.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2000; c.height = 1500; const g = c.getContext('2d'), d = g.createImageData(2000, 1500); let s = 7; for (let i = 0; i < d.data.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d.data[i] = i % 4 === 3 ? 255 : s >> 16 & 255; } g.putImageData(d, 0, 0);
        const blob = await new Promise(r => c.toBlob(r, 'image/png')), hi = new Int16Array(2000).fill(400), lo = new Int16Array(2000).fill(900), W0 = Math.min(800, innerWidth);
        const r = await tbJob(async () => ({ D: { v: 1, w: 2000, h: 1500, pts: [[1, 1, 'N', 0, 100, 700], [2, 1, 'N', 1, 600, 1050]], lev: { 1: 1 }, res: null }, blob, path: { v: 1, w: 2000, hi: glB64(hi), lo: glB64(lo) } })).png(), bm = await createImageBitmap(r); return { n: r.size, w: bm.width, h: bm.height, W0 }; });
      console.log('  ' + name + ' Rauschbild (Original ' + (N / 1048576 * .75).toFixed(1) + ' MB): PNG ' + big.w + '×' + big.h + ', ' + Math.round(big.n / 1024) + ' KB');
      ok(big.n <= 3 * 1024 * 1024 && Math.max(big.w, big.h) <= 2400 && big.w >= big.W0 * .85, 'Rauschbild über der Grenze oder zu klein: ' + JSON.stringify(big));
      // ---- 8) Englisch
      await b.evaluate(() => localStorage.setItem('waveChecker.lang', JSON.stringify({ l: 'en', t: Date.now() }))); await b.goto('http://localhost:' + PORT + '/?community=1&lang=en'); await b.waitForSelector('.cmchats'); await C.login(b, 'ben@x.de');
      await b.evaluate(c => dmChat(c), w.chat); await b.waitForFunction(() => document.querySelectorAll('.dmchart .zl svg').length === 2); await b.waitForTimeout(200);
      ok((await b.textContent('.dmimgb')) === (phone ? 'Share image' : 'Copy image'), 'Englisch: Knopf ' + await b.textContent('.dmimgb'));
      const e1 = await grab(b, '.dmm[data-m="' + k1[0] + '"] .dmimgb', 'Englisch'), e2 = await grab(b, '.dmm[data-m="' + k1[1] + '"] .dmimgb', 'Englisch ungeprüft');
      ok(e1 && e1.txt.some(s => /rule violation|rule broken|breaks|violat/i.test(s)) && !e1.txt.some(s => /Regelverstoß|Prüfung/.test(s)), 'Englisch: Text im Bild ' + (e1 && e1.txt.join('|')));
      ok(e2 && e2.txt.some(s => s === 'Elliott wave count, not checked yet'), 'Englisch ungeprüft: ' + (e2 && e2.txt.join('|')));
      ok(!errs.length, 'Konsolenfehler ' + errs.slice(0, 3).join(' | '));
    } catch (e) { ok(false, 'Abbruch: ' + (e && e.stack || e)); }
    console.log(name + ': ' + ((Date.now() - T) / 1000).toFixed(1) + ' s'); }
  await br.close(); srv.close();
  console.log(bad ? bad + ' Fehler bei ' + checks + ' Prüfungen' : 'Alle ' + checks + ' Prüfungen bestanden (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
