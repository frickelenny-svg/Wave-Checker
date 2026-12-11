// Vorgegebene Zählung in „Wie geht es weiter?“ Leicht (seit 09.12.2026, Lenny; seit 11.12.2026 mit übergeordneter Welle, Zone bis zum Rand, „Ich weiß nicht“).
// Aufruf im Repo-Ordner: node tests/prognose-zaehlung.js [Charts]   (Playwright; PWCH=msedge; SHOTS=Ordner für Bildschirmfotos)
// Je Gerät (Handy 390 px, iPad, PC) 15 Charts in verschiedenen Mustern (alle 12 kommen vor) und abwechselnder Richtung. Geprüft wird:
//  1) Vorgeschichte (R.ctx) und Muster sind regelkonform (hardFails des bestehenden Regelchecks), vor Korrekturen und der Leading Diagonale ein Impuls,
//     vor Impuls und Ending Diagonale eine Korrektur A-B-C; eine Korrektur bzw. W-X-Y-X-Z läuft nicht über den Start der Vorgeschichte (ZZ-2/IMP-1 der Ebene darüber).
//  2) Übergeordnete Ebene (Lenny, 11.12.2026: „Jede Teilstruktur muss genau an einem Punkt der übergeordneten Zählung enden“): Vorgeschichte und Muster
//     sind Teilwellen in Größe 2 ((1)…(5), (A)…(C)), am Ende der Vorgeschichte steht zusätzlich das Label der übergeordneten Welle (Größe 1 im Kreis,
//     PGPAR: Ⓐ vor Korrekturen, ② vor dem Impuls, Ⓑ vor Ending Diagonalen, ① vor W-X-Y-X-Z, Ⓒ vor der Leading Diagonale), außen im Stapel. Muster der
//     übergeordneten Welle nach PGSUB erlaubt. Keine weiteren Labels, keine kleineren Größen. Text der Aufgabe nennt die Wellen in Größe 2.
//  3) Jedes Label sitzt waagerecht genau auf seinem Wendepunkt (lokales Hoch bzw. Tief), am Hoch darüber, am Tief darunter.
//  4) Start-Ansicht: alle Labels im Bild, keine Überlappung, Schrift am Handy mindestens 11 px.
//  5) Die graue Zone reicht bis an den rechten Rand (Start-Ansicht, ganz herausgezoomt, nach links verschoben); ein Tipp ganz rechts setzt einen Punkt.
//  6) „Ich weiß nicht“ (je Gerät zweimal, echte Tipps): Musterlösung mit dem echten Verlauf, 0 Punkte, Serie 0, nach rund 5 s der nächste Chart.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8853, N = +process.argv[2] || 15, SHOTS = process.env.SHOTS;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 800 } }]];
const KEYS = ['imp', 'zig', 'fr', 'fe', 'fru', 'trk', 'tre', 'dl', 'db', 'de', 'dz', 'tz'];
(async () => {
  const T0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, n = 0;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [], touch = !!opt.hasTouch;
    const fail = m => { bad++; console.log('  FEHLER ' + name + ': ' + m); };
    const tapAt = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://localhost:' + PORT + '/'); await page.evaluate(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ progn: 1, 'progn-schwer': 1 })); });
    for (let i = 0; i < N; i++) {
      const key = KEYS[(i + DEV.findIndex(d => d[0] === name) * 4) % KEYS.length], want = i % 2 ? -1 : 1;
      const r = await page.evaluate(([key, want]) => {
        // Runde mit gewünschter Richtung (Richtung des ganzen Musters: Start → Ende)
        for (let k = 0; k < 40; k++) { progn(key, 'leicht'); const R = PGS.R; if (Math.sign(R.pr[R.mp[R.mp.length - 1]] - R.pr[R.mp[0]]) === want) break; }
        const S = PGS, R = S.R, P = S.P, C = R.ctx, cut = S.cut, o = [];
        document.querySelector('#pgc').scrollIntoView({ block: 'center' });
        // 1) Regelcheck
        const hv = C.mp.map(t => R.pr[t]), pv = R.mp.map(t => R.pr[t]), HP = PAT[C.key];
        const hf = hardFails(HP, norm(HP, hv)), pf = hardFails(P, norm(P, pv)), mot = ['imp', 'db', 'de'].includes(P.key);
        if (hf.length) o.push('Vorgeschichte ' + C.key + ' verletzt ' + hf.join());
        if (pf.length) o.push('Muster ' + P.key + ' verletzt ' + pf.join());
        if (C.mp[C.mp.length - 1] !== R.mp[0]) o.push('Vorgeschichte endet nicht am Start des Musters');
        if (mot ? !['zig', 'fr', 'fe'].includes(C.key) : C.key !== 'imp') o.push('falsche Vorgeschichte ' + C.key + ' vor ' + P.key);
        if (Math.sign(hv[1] - hv[0]) === Math.sign(pv[1] - pv[0]) && P.key !== 'trk' && P.key !== 'tre') o.push('Vorgeschichte läuft nicht gegen Welle 1');
        if (!mot) { const d = Math.sign(pv[0] - hv[0]), ext = R.pr.slice(R.mp[0], R.N + 1); // Korrektur (bzw. Leading Diagonale) bleibt vor dem Start des Impulses davor
          if (ext.some(x => d * (x - hv[0]) <= 0)) o.push('Muster läuft über den Start der Vorgeschichte'); }
        // 2) Übergeordnete Ebene: Labels und Muster nach PGSUB
        const par = C.par, want2 = PGPAR[P.key];
        if (!par || par.join() !== want2.join()) o.push('übergeordnete Labels ' + (par && par.join()) + ' statt ' + want2.join());
        const PK = /\d/.test(want2[0]) ? 'imp' : 'zig', wa = PAT[PK].labels.indexOf(want2[0]), wb = PAT[PK].labels.indexOf(want2[1]);
        if (P.key !== 'dl') { // Vorgeschichte und Muster = zwei aufeinanderfolgende Wellen derselben übergeordneten Zählung
          if (wb !== wa + 1) o.push('übergeordnete Wellen ' + want2.join('-') + ' folgen nicht aufeinander');
          const V = PGSUB[PK][0]; if (!V[wa - 1].includes(C.key)) o.push('Welle ' + want2[0] + ' eines ' + PK + ' darf kein ' + C.key + ' sein');
          if (!V[wb - 1].includes(P.key)) o.push('Welle ' + want2[1] + ' eines ' + PK + ' darf kein ' + P.key + ' sein'); }
        else if (want2.join() !== 'C,1' || !PGSUB.imp[0][0].includes('dl') || !PGSUB.zig[0][2].includes(C.key)) o.push('Leading Diagonale: Vorgeschichte schließt nicht Welle C ab bzw. dl nicht in Welle 1');
        const exp = C.mp.slice(1).map((t, k) => ({ t, p: R.pr[t], l: pgTxt(2, pgLab(C.key, k + 1)), lv: 2 })).concat(R.mp.slice(1, cut + 1).map((t, k) => ({ t, p: R.pr[t], l: pgTxt(2, pgLab(P.key, k + 1)), lv: 2 })));
        const te = C.mp[C.mp.length - 1]; exp.push({ t: te, p: R.pr[te], l: want2[0], lv: 1 });
        const svg = document.querySelector('#svg'), tx = [...svg.querySelectorAll('text.lab:not(.ax):not(.pgcutt)')];
        const got = tx.map(e => { const b = e.getBoundingClientRect(), sb = svg.getBoundingClientRect(); return { l: e.textContent, x: +e.getAttribute('x'), y: +e.getAttribute('y'), l1: e.classList.contains('l1'), cls: e.getAttribute('class'), fs: parseFloat(getComputedStyle(e).fontSize), b: { x: b.x - sb.x, y: b.y - sb.y, w: b.width, h: b.height } }; });
        if (got.length !== exp.length) o.push('Labels ' + got.map(g => g.l).join(' ') + ' statt ' + exp.map(e => e.l).join(' '));
        got.forEach(g => { if (g.l1 ? g.l !== want2[0] : !/\bwt2\b/.test(g.cls)) o.push('Label ' + g.l + ' in falscher Größe (' + g.cls + ')'); });
        if (svg.querySelector('.wlv3,.wlv4,.wlv5,.wlv6')) o.push('Plakette einer kleineren Wellengröße im Chart');
        const task = document.querySelector('.task').textContent; if (!task.includes(pgTxt(2, pgLab(P.key, cut)))) o.push('Aufgabe nennt Welle ' + pgTxt(2, pgLab(P.key, cut)) + ' nicht: ' + task.slice(0, 80));
        if (pgSubL('N', 0) !== '1' || pgSubL('ABC', 2) !== 'C') o.push('geplante Teilwellen nicht in Größe 3');
        // 3) Lage auf den Wendepunkten; am Ende der Vorgeschichte die übergeordnete Welle außen
        const used = new Set();
        exp.forEach((e, k) => { const X = S.X(e.t), Y = S.Y(e.p), j = got.findIndex((g, j) => !used.has(j) && g.l === e.l && Math.abs(g.x - X) < 1.01); if (j < 0) { o.push('Label ' + e.l + ' nicht auf seinem Wendepunkt (t ' + e.t + ')'); return; } used.add(j); e.g = got[j];
          const all = [hv[0]].concat(exp.filter(x => x.lv === 2).map(x => x.p)), idx = exp.filter(x => x.lv === 2).findIndex(x => x.t === e.t), prev = all[idx], up = e.p >= prev;
          if (up ? !(e.g.y - 4 < Y) : !(e.g.y - 4 > Y)) o.push('Label ' + e.l + (up ? ' am Hoch nicht darüber' : ' am Tief nicht darunter'));
          const seg = R.pr.slice(Math.max(0, e.t - 3), e.t + 4); if (up ? Math.max(...seg) > e.p + 1e-9 : Math.min(...seg) < e.p - 1e-9) o.push('Label ' + e.l + ' nicht auf einem Wendepunkt'); });
        { const a = exp.find(e => e.lv === 1), b = exp.filter(e => e.lv === 2).find(e => e.t === a.t); if (a.g && b && b.g) { const up = a.p >= hv[hv.length - 2]; if (up ? !(a.g.y < b.g.y) : !(a.g.y > b.g.y)) o.push('übergeordnetes Label ' + a.l + ' nicht außen über ' + b.l); } }
        // 4) Start-Ansicht: im Bild, keine Überlappung, Größe
        const pl = S.plot();
        got.forEach(g => { if (g.b.x < 0 || g.b.x + g.b.w > pl.W || g.b.y < 0 || g.b.y + g.b.h > pl.H) o.push('Label ' + g.l + ' nicht ganz im Bild'); if (g.fs < 11) o.push('Label ' + g.l + ' nur ' + g.fs + ' px'); });
        for (let a = 0; a < got.length; a++) for (let b = a + 1; b < got.length; b++) { const A = got[a].b, B = got[b].b; if (A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1) o.push('Labels ' + got[a].l + ' und ' + got[b].l + ' überlappen'); }
        // 5) Zone bis zum rechten Rand
        const zone = () => { const z = [...document.querySelectorAll('#svg rect')].find(e => e.getAttribute('fill') === 'var(--line)'); return z ? +z.getAttribute('x') + +z.getAttribute('width') : -1; };
        if (Math.abs(zone() - pl.W) > .5) o.push('Zone endet bei ' + zone().toFixed(1) + ' statt ' + pl.W);
        return { o, key: P.key, ctx: C.key, cut, n: exp.length, dir: want, par: want2[0] };
      }, [key, want]);
      n++; const tag = name + ' #' + (i + 1) + ' ' + r.key + ' (' + (r.dir > 0 ? 'auf' : 'ab') + ', Vorgeschichte ' + r.ctx + ' = ' + r.par + ', ' + r.n + ' Labels)';
      if (r.o.length) r.o.forEach(m => fail(tag + ': ' + m)); else console.log('  ok ' + tag);
      if (SHOTS && i < 6) await page.locator('#pgc').screenshot({ path: path.join(SHOTS, name + '-' + (i + 1) + '-' + r.key + '.png') });
      // 5) Zone nach Zoom und Verschieben; Tipp ganz rechts in der Zone setzt einen Punkt (erste Runde je Gerät)
      if (i === 0) {
        await page.evaluate(() => { document.querySelector('[data-ch]:not([disabled])').click(); });
        for (let k = 0; k < 6; k++) await page.evaluate(() => document.querySelector('[data-zm="-"]').click());
        const z1 = await page.evaluate(() => { const z = [...document.querySelectorAll('#svg rect')].find(e => e.getAttribute('fill') === 'var(--line)'); return { e: z ? +z.getAttribute('x') + +z.getAttribute('width') : -1, W: PGS.plot().W }; });
        if (Math.abs(z1.e - z1.W) > .5) fail('Zone nach dem Herauszoomen endet bei ' + z1.e + ' statt ' + z1.W);
        const b = await page.locator('#svg').boundingBox(), n0 = await page.evaluate(() => PGS.m.pts.length);
        await tapAt(b.x + b.width - 4, b.y + b.height * .4); await page.waitForTimeout(450);
        if (await page.evaluate(() => PGS.m.pts.length) !== n0 + 1) fail('Tipp ganz rechts in der Zone setzt keinen Punkt');
      }
    }
    // 6) „Ich weiß nicht“ mit echten Tipps, zweimal
    for (let k = 0; k < 2; k++) {
      await page.evaluate(k => { progn(['zig', 'imp'][k], 'leicht'); st.streak = 4; st.pts = 100; stats(); }, k);
      const m0 = await page.evaluate(() => { window.__m0 = PGS.m; return PGS.R.N; });
      const ib = page.locator('#idk'); if (!(await ib.isVisible())) { fail('Knopf „Ich weiß nicht“ fehlt'); break; }
      const nb = await ib.boundingBox(), pb = await page.locator('#chk').boundingBox();
      if (Math.abs(nb.y - pb.y) > nb.height && !(nb.y > pb.y)) fail('„Ich weiß nicht“ steht nicht neben „Prüfen“');
      if (touch) await ib.tap(); else await ib.click(); await page.waitForTimeout(300);
      const a = await page.evaluate(() => ({ fb: document.querySelector('#fb').textContent, shown: PGS.m.shown, done: PGS.m.done, streak: st.streak, pts: st.pts, fut: document.querySelectorAll('#svg .pgcd.fut').length, nx: !!document.querySelector('#nxt'), sol: [...document.querySelectorAll('#svg text.lab')].length }));
      if (!/Musterlösung · 0 Punkte/.test(a.fb) || !/Serie ist unterbrochen/.test(a.fb)) fail('Rückmeldung „Ich weiß nicht“: ' + a.fb.slice(0, 120));
      if (!a.shown || !a.done || !a.fut) fail('Musterlösung (tatsächlicher Verlauf) nicht gezeigt');
      if (a.streak !== 0 || a.pts !== 100) fail('Serie bzw. Punkte nach „Ich weiß nicht“: Serie ' + a.streak + ', Punkte ' + a.pts);
      await page.waitForTimeout(5400);
      const moved = await page.evaluate(() => PGS.m !== window.__m0 && !PGS.m.done && !!document.querySelector('#idk'));
      if (!moved) fail('nach „Ich weiß nicht“ kein neuer Chart');
      else console.log('  ok ' + name + ' „Ich weiß nicht“ #' + (k + 1) + ' (Musterlösung, 0 Punkte, Serie 0, nächster Chart)');
    }
    if (errs.length) fail('Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Charts, ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)'); process.exit(bad ? 1 : 0);
})();
