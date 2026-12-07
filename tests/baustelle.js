// Test „Größte Baustelle“ / „Nächster Schritt“ (lsFocus, 07.12.2026, Lenny). Aufruf: NODE_PATH=… PWCH=msedge node tests/baustelle.js  (SHOTS=Ordner, NUR=Handy|PC)
// Drei Spielstände, Handy 390 px (Touch) und PC (Maus):
//  gut:      alle Muster geübt, alle ab 75 % → „Größte Baustelle“ = niedrigste Quote (Leading Diagonale, rund 89 %), Text „… % · sicher“, nie „gemeistert“ unter 100 %
//  schwach:  wie gut, dazu Expanded Flat unter 75 % → „Größte Baustelle“ = Expanded Flat (nicht die Diagonale mit 89 %)
//  ungeuebt: Beendende Diagonale und Expandierendes Dreieck nie geübt (im Diagonalen-Blatt: Beendende Diagonale), Dreiecke Bronze, Diagonalen Silber → „Nächster Schritt“ = Expandierendes Dreieck, „noch nicht geübt“
// Je Stand: Kachel, Knopf „Gezielt üben“ und Blatt des Knotens nennen dasselbe Muster; die häufigsten Fehler im Blatt sind die dieses Musters (erster = Regel der Serie);
// echter Tipp auf die Kachel startet „Gezielt üben“ genau für dieses Muster; keine Regel-IDs; Hell und Dunkel ohne Fehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8812, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]].filter(d => !process.env.NUR || d[0] === process.env.NUR);
const ALL = ['imp', 'dl', 'db', 'de', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dz', 'tz'];
const STATES = { gut: { want: 'dl', k: 'low' }, schwach: { want: 'fe', k: 'weak' }, ungeuebt: { want: 'tre', k: 'new' } };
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
    await page.goto('http://localhost:' + PORT + '/');
    for (const [st, W] of Object.entries(STATES)) {
      await page.evaluate(([st, ALL]) => { localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1');
        const now = Date.now(), l = []; let id = 0;
        // n Runden, falsch an den Stellen in f (0 = neueste); Fehler mit der ersten Regel des Musters
        const add = (p, n, f) => { const rid = Object.keys(PAT[p].rules)[0]; for (let i = 0; i < n; i++) { const x = f.includes(i); l.push({ i: 'b' + (id++), t: now - i * 36e5, m: i % 2 ? 'count' : 'find', p, r: x ? 'f' : 'e', x: x ? [rid] : [] }); } };
        ALL.forEach(p => { if (st === 'ungeuebt' && (p === 'db' || p === 'tre')) return; add(p, 20, p === 'dl' ? [1, 6] : p === 'zig' ? [8] : p === 'fe' && st === 'schwach' ? [0, 1, 2, 4, 5, 7, 9, 11] : []); });
        localStorage.setItem('waveChecker.lernstand', JSON.stringify({ v: 1, a: null, q: [], l }));
        localStorage.setItem('waveChecker.ranks', JSON.stringify(st === 'ungeuebt' ? { rank: { Impuls: 3, Zigzag: 3, Flats: 2, Diagonalen: 2, Dreiecke: 1, 'Komplexe Korrekturen': 2 } } : {})); }, [st, ALL]);
      await page.reload(); await page.waitForFunction(() => document.querySelector('.home,.hstart')); await page.waitForTimeout(200);
      await page.evaluate(() => ranks()); await page.waitForSelector('#view .mr #lsfoc');
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') { await tapSel('#theme'); await page.waitForTimeout(150); }
        const r = await page.evaluate(() => { const t = document.querySelector('#lsfoc'), F = lsFocus(), P = lsStats().P;
          return { F: F && { p: F.p, k: F.k }, lab: t.querySelector('.lstl').textContent, val: t.querySelector('.lstv').textContent, sub: t.querySelector('.mut').textContent, title: lsTitle(F.p),
            btn: document.querySelector('#lsweak').textContent, pct: Object.fromEntries(Object.keys(P).map(k => [k, [P[k].pct, P[k].lvl]])), txt: document.querySelector('#view').textContent,
            wide: document.documentElement.scrollWidth <= innerWidth + 1, best: (document.querySelector('.lstile .lstv') || {}).textContent }; });
        const tag = st + '/' + theme;
        ok(r.F && r.F.p === W.want && r.F.k === W.k, tag + ': Fokus ' + JSON.stringify(r.F) + ' statt ' + W.want + '/' + W.k + ' ' + JSON.stringify(r.pct));
        ok(r.lab === (W.k === 'new' ? 'Nächster Schritt' : 'Größte Baustelle'), tag + ': Kachel heißt „' + r.lab + '“');
        ok(r.val === r.title, tag + ': Kachel zeigt ' + r.val);
        if (W.k === 'new') ok(r.sub === 'noch nicht geübt', tag + ': Untertitel „' + r.sub + '“');
        else { const [pc, lv] = r.pct[W.want]; ok(r.sub === pc + ' % · ' + (lv === 'gem' ? 'gemeistert' : lv === 'sicher' ? 'sicher' : 'lernend'), tag + ': Untertitel „' + r.sub + '“'); if (W.k === 'low') ok(pc < 100 && /sicher$/.test(r.sub), tag + ': unter 100 % nicht „sicher“: ' + r.sub); }
        ok(Object.values(r.pct).every(([pc, lv]) => lv !== 'gem' || pc === 100), tag + ': „gemeistert“ unter 100 % ' + JSON.stringify(r.pct));
        ok(r.btn.includes(r.title), tag + ': Knopf „' + r.btn + '“ nennt ein anderes Muster');
        ok(r.best !== r.title, tag + ': dasselbe Muster als stärkstes und als Baustelle');
        ok(!/\b(IMP|ZZ|FR|FE|FRU|DRE|DL|DB|DE|WX|W4|KOM)-\d/.test(r.txt), tag + ': Regel-ID'); ok(r.wide, tag + ': Seite zu breit');
        if (SHOTS) { await page.evaluate(() => document.querySelector('.lstiles').scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(SHOTS, name + '-' + st + '-' + theme + '.png') }); }
      }
      await tapSel('#theme'); await page.waitForTimeout(150);
      // Blatt der Kategorie: dasselbe Muster für „Gezielt üben“, Fehler genau dieses Musters
      const cat = await page.evaluate(p => RCAT[p], W.want); await tapSel('[data-mn="c:' + cat + '"]');
      const sh = await page.evaluate(p => { const o = document.querySelector('.mrs'), d = lsDetail(p, lsLoad().l), heads = [...o.querySelectorAll('.rkh')].map(h => h.textContent);
        return { go: o.querySelector('#mrgo').dataset.p, head: heads.find(h => /Häufigste Fehler/.test(h)), first: (o.querySelector('.lsrl li span') || {}).textContent || '', top: d.rules[0] && d.rules[0].name, t: o.textContent,
          gems: [...o.querySelectorAll('.lsrow')].filter(b => /gemeistert/.test(b.textContent)).map(b => b.textContent) }; }, W.want);
      ok(sh.go === W.want, st + ': Blatt übt ' + sh.go + ' statt ' + W.want);
      ok(sh.head && sh.head.includes(await page.evaluate(p => lsTitle(p), W.want)), st + ': Fehler-Überschrift „' + sh.head + '“');
      if (W.k === 'new') ok(/noch nicht geübt/.test(sh.t), st + ': Blatt ohne „noch nicht geübt“');
      else ok(sh.top && sh.first.startsWith(sh.top), st + ': erster Fehler „' + sh.first + '“ ist nicht die Regel der Serie „' + sh.top + '“');
      ok(sh.gems.every(t => /100 %/.test(t)), st + ': „gemeistert“ unter 100 % im Blatt: ' + sh.gems);
      await tapSel('.mrs .rkx');
      if (st === 'ungeuebt') { // Diagonalen: keine Baustelle, Beendende Diagonale nie geübt → „Nächster Schritt“ in der Kategorie (nicht die Leading Diagonale mit 86 %)
        await tapSel('[data-mn="c:Diagonalen"]');
        const d = await page.evaluate(() => { const o = document.querySelector('.mrs'); return { go: o.querySelector('#mrgo').dataset.p, t: o.textContent }; });
        ok(d.go === 'db' && /Nächster Schritt in dieser Kategorie: Beendende Diagonale \(noch nicht geübt\)/.test(d.t), 'Diagonalen-Blatt: ' + d.go + ' ' + d.t.slice(0, 200));
        await tapSel('.mrs .rkx'); }
      // Echter Tipp auf die Kachel startet „Gezielt üben“ für genau dieses Muster
      await tapSel('#lsfoc'); await page.waitForTimeout(300);
      const u = await page.evaluate(() => ({ p: LSU && LSU.p, bar: !document.querySelector('#lsub').hidden, m: FB && FB.m, k: FB && FB.a && FB.a.k }));
      ok(u.p === W.want && u.bar && u.k === W.want, st + ': Kachel startet ' + JSON.stringify(u));
      await page.evaluate(() => { lsuStop(); home(); }); await page.waitForTimeout(150);
    }
    ok(!errs.length, 'Konsole: ' + errs.slice(0, 3).join(' | ')); await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
