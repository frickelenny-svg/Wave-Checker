// Test „Subwellen zählen“ nach dem Prüfen (03.12.2026, Lenny, Handy-Screenshot: zweiter Satz Labels i–v neben den eigenen, „v“ und „1“ nebeneinander).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/subwellen-pruefen.js [Runden]   (NUR=Handy bzw. PC, SHOTS=Ordner)
// Prüft mit echten Tipps (Impuls): richtig gezählt → jedes Label genau einmal, keine Musterlösung, eigene Labels kurz grün umrandet (danach nicht mehr);
// falsch gezählt → Schalter „Musterlösung zeigen“ (aus), an: Musterlösung grau, gestrichelt, ohne Füllung, je Label der Stufe genau einmal; aus: weg;
// Punkte ändern → Schalter und Musterlösung weg; gemeinsame Pivots: Subwellen- und Hauptwellen-Label untereinander (gleiche Mitte), am Hoch das
// Hauptlabel darüber, am Tief darunter, ohne Überlappung; keine Konsolenfehler.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8826, BASE = 'http://localhost:' + PORT, RUNDEN = +process.argv[2] || 2, SHOTS = process.env.SHOTS, NUR = process.env.NUR;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 664 }, screen: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1366, height: 860 } }]];
let bad = 0, checks = 0, hiN = 0, loN = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now(); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [name, opt] of DEV) {
    if (NUR && !name.includes(NUR)) continue;
    const t1 = Date.now(), touch = !!opt.hasTouch;
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), errs = [];
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(() => { if (sessionStorage.getItem('sp0')) return; sessionStorage.setItem('sp0', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); localStorage.setItem('waveChecker.tutSeen', JSON.stringify({ sub: 1 })); });
    page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE + '/'); await page.waitForTimeout(400);
    const S = () => page.evaluate(() => { const d = TUTCTX.data, m = d.m, g = d.stages[m.s]; return { s: m.s, sel: m.sel.slice(), ns: d.stages.length, g: { lo: g.lo, hi: g.hi, w: g.w, labels: g.labels.slice(), truth: g.truth.slice() } }; });
    const at = i => page.evaluate(i => { const s = document.querySelector('#svg'), b = s.getBoundingClientRect(), k = b.width / W, R = TUTCTX.data.R; return { x: b.left + SUBG.X(i) * k, y: b.top + SUBG.Y(R.pr[i]) * k }; }, i);
    const tap = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(touch ? 380 : 80); };
    const click = async sel => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (touch) await l.tap(); else await l.click(); await page.waitForTimeout(250); };
    const center = () => page.evaluate(() => document.querySelector('#svg').scrollIntoView({ block: 'center' }));
    const setPts = async idx => { await center(); await page.waitForTimeout(100); for (const i of idx) { const p = await at(i); await tap(p.x, p.y); } };
    // Labels im Chart: Text, Art, Fläche (Plakette bzw. Text), Farben
    const labs = () => page.evaluate(() => [...document.querySelectorAll('#svg text.lab')].map(t => { const g = t.closest('g'), rc = g && g.querySelector('rect'), e = rc || t, r = e.getBoundingClientRect(), cs = rc && getComputedStyle(rc);
      return { t: t.textContent, sol: !!t.closest('g.subsol'), sub: !!t.closest('g.subl'), x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bot: r.bottom, l: r.left, r: r.right,
        fill: cs && cs.fill, dash: cs && cs.strokeDasharray, tfill: getComputedStyle(t).fill }; }));
    const overlap = L => { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1.5 && Math.min(a.bot, b.bot) - Math.max(a.top, b.top) > 1.5) return a.t + '/' + b.t; } return null; };
    const muted = await page.evaluate(() => { const e = document.createElement('i'); e.style.color = 'var(--muted)'; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; });
    for (let r = 0; r < RUNDEN; r++) {
      const key = ['imp', 'zig'][r % 2]; await page.evaluate(k => { pickSub(); sub(k); }, key); await page.waitForTimeout(200);
      let st = await S(); const ns = st.ns;
      for (let s = 0; s < ns; s++) {
        st = await S(); const g = st.g, what = name + ' ' + key + ' Runde ' + (r + 1) + ' Schritt ' + (s + 1), main = !g.w;
        const want = g.truth; // Hauptwellen: Start bis Ende; Subwellen: Teilwellen ohne Start
        // Schritt 3 (Subwellen von Welle 2): erst falsch zählen
        if (s === 2) {
          // eine Teilwelle an eine falsche Stelle (mehr als 2 Kerzen vom Wendepunkt, zwischen den Nachbarn)
          let k = -1, alt = -1;
          for (let j = 0; j < want.length - 1 && k < 0; j++) { const lo = j ? want[j - 1] + 1 : g.lo + 1, hi = want[j + 1] - 1; for (let x = lo; x <= hi; x++) if (Math.abs(x - want[j]) > 2) { k = j; alt = x; break; } }
          if (k >= 0) {
            const idx = want.slice(); idx[k] = alt; await setPts(idx); await click('#chk');
            ok(await page.locator('#fb .bad').count() === 1, what + ': falsche Zählung nicht als falsch erkannt');
            const sw = page.locator('#sol'); ok(await sw.count() === 1, what + ': Schalter „Musterlösung zeigen“ fehlt');
            ok(await sw.getAttribute('role') === 'switch' && await sw.getAttribute('aria-checked') === 'false', what + ': Schalter nicht aus');
            ok(/Musterlösung zeigen/.test(await sw.textContent()), what + ': Text des Schalters');
            ok((await labs()).every(l => !l.sol), what + ': Musterlösung ohne Wunsch sichtbar');
            await click('#sol'); let L = await labs(); const so = L.filter(l => l.sol);
            ok(await sw.getAttribute('aria-checked') === 'true', what + ': Schalter nicht an');
            const wl = g.labels.filter(l => l !== '0').map(l => l.replace(/[()]/g, ''));
            ok(so.length === wl.length && wl.every(t => so.filter(l => l.t === t).length === 1), what + ': Musterlösung ' + so.map(l => l.t).join(',') + ' statt ' + wl.join(','));
            ok(so.every(l => l.fill === 'none' && l.dash && l.dash !== 'none' && l.tfill === muted), what + ': Musterlösung nicht grau/gestrichelt/ohne Füllung ' + JSON.stringify(so[0]));
            ok(L.filter(l => l.sub).every(l => l.fill !== 'none'), what + ': eigene Labels sehen aus wie die Musterlösung');
            if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-r' + r + '-loesung.png') });
            await click('#sol'); ok(await sw.getAttribute('aria-checked') === 'false' && (await labs()).every(l => !l.sol), what + ': Musterlösung nach dem Ausschalten noch da');
            await click('#sol'); await click('#und');
            ok(await page.locator('#sol').count() === 0 && (await labs()).every(l => !l.sol), what + ': nach Rückgängig Musterlösung bzw. Schalter noch da');
            await click('#rst');
          } else ok(true);
        }
        await setPts(want);
        st = await S(); ok(st.sel.length === g.labels.length, what + ': ' + st.sel.length + ' statt ' + g.labels.length + ' Punkte gesetzt');
        await click('#chk');
        ok(await page.locator('#fb .ok').count() === 1, what + ': richtige Zählung nicht regelkonform: ' + (await page.locator('#fb').textContent()).slice(0, 120));
        let L = await labs();
        // jedes Label genau einmal: Hauptwellen der früheren Schritte + eigene Labels dieses Schritts, keine Musterlösung, kein #sol
        const cnt = {}; (await page.evaluate(() => SUBG.box)).forEach(b => { const k = (b.sol ? 'L:' : b.sub ? 's:' : 'm:') + b.t + '@' + b.i; cnt[k] = (cnt[k] || 0) + 1; });
        ok(Object.values(cnt).every(c => c === 1), what + ': doppelte Labels ' + JSON.stringify(cnt));
        ok(L.every(l => !l.sol) && await page.locator('#sol').count() === 0, what + ': Musterlösung bzw. Schalter nach richtiger Zählung');
        const okr = await page.locator('#svg .okr').count();
        ok(okr === g.labels.filter(l => l !== '0').length, what + ': grüne Umrandung an ' + okr + ' statt ' + g.labels.filter(l => l !== '0').length + ' Labels');
        if (SHOTS && s < 3) await page.screenshot({ path: path.join(SHOTS, name + '-r' + r + '-s' + (s + 1) + '.png') });
        const ov = overlap(L); ok(!ov, what + ': Labels überlappen ' + ov);
        // gemeinsamer Pivot am Ende der Welle: letztes Subwellen-Label und Hauptlabel untereinander, Hauptlabel außen
        if (!main) {
          const end = want[want.length - 1], up = await page.evaluate(i => { const p = TUTCTX.data.R.pr; return p[i] >= p[i - 1] && p[i] >= (p[i + 1] ?? -1e9); }, end);
          const sl = L.find(l => l.sub && l.t === g.labels[g.labels.length - 1]);
          const mainL = L.filter(l => !l.sub && !l.sol), mm = mainL.reduce((b, l) => !b || Math.abs(l.x - sl.x) + Math.abs(l.y - sl.y) < Math.abs(b.x - sl.x) + Math.abs(b.y - sl.y) ? l : b, null);
          const box = await page.evaluate(i => SUBG.box.filter(b => b.i === i && !b.sol), end);
          ok(box.length === 2 && box.every(b => b.stk), what + ': am Ende der Welle kein Stapel ' + JSON.stringify(box));
          ok(sl && mm && Math.abs(sl.x - mm.x) <= 2, what + ': Labels am gemeinsamen Pivot nicht untereinander ' + JSON.stringify([sl, mm]));
          ok(sl && mm && (up ? mm.bot <= sl.top + 1 : mm.top >= sl.bot - 1), what + ': am ' + (up ? 'Hoch' : 'Tief') + ' steht das Hauptlabel nicht außen ' + JSON.stringify([sl, mm]));
          if (up) hiN++; else loN++;
        }
        await page.waitForTimeout(2400);
        ok(await page.locator('#svg .okr').count() === 0, what + ': grüne Umrandung bleibt stehen');
        if (s < ns - 1) { await click('#nxt'); await page.waitForTimeout(150); }
      }
    }
    ok(!errs.length, name + ': Konsolenfehler ' + errs.join(' | '));
    console.log(name + ': ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s');
    await ctx.close();
  }
  ok(hiN > 0 && loN > 0, 'Stapel nicht an Hoch und Tief geprüft (Hoch ' + hiN + ', Tief ' + loN + ')');
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (Stapel am Hoch ' + hiN + ', am Tief ' + loN + '; ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})();
