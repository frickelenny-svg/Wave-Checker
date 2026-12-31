// Test „Warum? Regel ansehen →“ (05.12.2026, Lenny). Handy (iPhone), iPad (Touch), PC (Maus), Supabase-Attrappe (PGlite) für die Community.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/warum.js   (npm i playwright @electric-sql/pglite)
// Je Gerät, mit echten Tipps auf den Link:
//  - regel-anker.json: jede Regel-ID aus PAT, W4-3, alle Subwellen-Regeln aus „Fehler finden“ und die IDs aus „Eigenen Chart prüfen“ haben
//    eine Stelle, und diese Stelle wird in der Lernseite gefunden (kein Rückfall auf die Kapitelüberschrift)
//  - „Fehler finden“ Leicht und Schwer (Auflösung über „Ich weiß nicht“): Link → Lernseite an der Stelle der gesuchten Regel, Stelle hervorgehoben
//    und im Bild, „← Zurück zu meiner Zählung“ setzt dieselbe Ansicht wieder ein (gleiche Knoten, gleicher Text, Scrollposition)
//  - „Eigenen Chart prüfen“: Impuls mit Welle 2 unter dem Start von Welle 1 (IMP-1): Link am Befund → Kapitel Impuls, Stelle „Welle 4 darf nicht …“; Zurück:
//    Punkte, Ergebnis und Ansicht unverändert; „Noch unklar? Frag die Community“ → „Neuer Beitrag“ in # Fragen & Antworten, Titel
//    „Warum verstößt meine Welle 2 gegen diese Regel?“, Text leer, Zählung angehängt (Art count, Daten mit Punkten)
//  - Beitrag mit geprüfter Zählung: Zeile mit Link (aus den Zeilen der Zählung), Tipp → Lernseite, „← Zurück zum Beitrag“
//  - Faustregel-Link dezenter (andere Klasse), keine Konsolen-Fehler
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8831;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }], ['iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['PC', { viewport: { width: 1366, height: 800 } }]];
// Impuls mit Welle 2 unter dem Start von Welle 1 (IMP-1, gilt auch für Diagonalen)
const PV = [30, 60, 20, 100, 75, 120];
const MKC = PV => { const T = [0]; for (let i = 1; i < PV.length; i++) T.push(T[i - 1] + 6 + Math.abs(PV[i] - PV[i - 1]) * 1.2);
  const W0 = 1100, H0 = 560, mn = Math.min(...PV), mx = Math.max(...PV), pad = (mx - mn) * .08;
  const xOf = t => 30 + t / T[T.length - 1] * (W0 - 60), yOf = p => 20 + (mx + pad - p) / (mx - mn + 2 * pad) * (H0 - 40);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W0, H0);
  g.strokeStyle = '#2962FF'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); PV.forEach((p, i) => i ? g.lineTo(xOf(T[i]), yOf(p)) : g.moveTo(xOf(T[i]), yOf(p))); g.stroke();
  return { url: cv.toDataURL('image/png'), x: T.map(xOf), hl: PV.map((p, i) => i === 0 ? (PV[1] > p ? 'l' : 'h') : (p > PV[i - 1] ? 'h' : 'l')) }; };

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
    await page.addInitScript(() => { if (!sessionStorage.getItem('wy')) { sessionStorage.setItem('wy', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.pgTools', '1'); }
      sessionStorage.setItem('waveChecker.intro', '1'); });
    const center = async loc => { await loc.first().waitFor({ state: 'visible', timeout: 6000 }); await loc.first().evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(80); const b = await loc.first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const tap = async sel => { const loc = typeof sel === 'string' ? page.locator(sel) : sel; const [x, y] = await center(loc); if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(250); };
    const shot = async n => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '-' + n + '.png') }); };
    // Lernseite: hervorgehobene Stelle, im Bild, enthält den Text aus regel-anker.json
    const atRule = async (id, p, what) => {
      await page.waitForSelector('.learn .whyhl', { timeout: 8000 }).catch(() => {});
      // sanftes Scrollen von learnGo mit Nachführen (lange Wege brauchen über 2 s, 31.12.2026): warten, bis die Seite 600 ms stillsteht, höchstens 7 s
      for (let y = -1, still = 0, i = 0; i < 35 && still < 3; i++) { await page.waitForTimeout(200); const z = await page.evaluate(() => scrollY); still = z === y ? still + 1 : 0; y = z; }
      await page.waitForTimeout(500);
      const r = await page.evaluate(([id, p]) => { const el = document.querySelector('.learn .whyhl'), a = whyAnc(id, p); if (!el) return { none: true };
        const b = el.getBoundingClientRect(), n = s => String(s || '').replace(/\s+/g, ' ').replace(/\s*:\s*/g, ': ').trim().toLowerCase();
        let h = el; while (h && h.tagName !== 'H2') h = h.previousElementSibling || (h.parentElement && h.parentElement.closest('.learn') ? h.parentElement : null);
        const tb = el.closest('table'); if (!h && tb) { h = tb; while (h && h.tagName !== 'H2') h = h.previousElementSibling; }
        return { txt: n(el.textContent).includes(n(a.text)), kap: h ? n(h.textContent) === n(a.kapitel) : false, vis: b.bottom > 0 && b.top < innerHeight, anim: getComputedStyle(el).animationName,
          back: [...document.querySelectorAll('.learn > button')].map(x => x.textContent)[0], ask: !!document.querySelector('#whyask') }; }, [id, p]);
      ok(!r.none, what + ': keine hervorgehobene Stelle');
      if (!r.none) { ok(r.txt && r.kap, what + ': falsche Stelle ' + JSON.stringify(r)); ok(r.vis, what + ': Stelle nicht im Bild'); ok(r.anim === 'whyhl' || r.anim === 'none', what + ': keine Hervorhebung (' + r.anim + ')'); }
      return r; };
    try {
      await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
      // ---- 0) Zuordnung vollständig, jede Stelle in der Lernseite auffindbar
      const ids = await page.evaluate(async () => { await whyLoad(); const s = new Set(['W4-3', 'SUB-3', 'SUB-5', 'SUB-K', 'IMP-4']);
        Object.values(PAT).forEach(P => Object.keys(P.rules || {}).forEach(k => s.add(k))); return [...s]; });
      const miss = await page.evaluate(ids => ids.filter(id => !whyAnc(id)), ids); ok(!miss.length, 'Regeln ohne Stelle: ' + miss.join(', '));
      await page.evaluate(() => { LEARN = null; return learn(); }); await page.waitForSelector('.learn h2');
      const nf = await page.evaluate(() => Object.keys(WHYA).concat(Object.keys(PAT).flatMap(k => Object.keys(WHYA).filter(id => WHYA[id].je_muster && WHYA[id].je_muster[k]).map(id => id + '@' + k)))
        .filter(x => { const [id, p] = x.split('@'), a = whyAnc(id, p), el = whyFind(a); return !el || el.tagName === 'H2'; }), null);
      ok(!nf.length, 'Stelle in der Lernseite nicht gefunden: ' + nf.join(', '));
      await page.evaluate(() => home()); await page.waitForTimeout(200);
      // ---- 1) „Fehler finden“ Leicht und Schwer: Auflösung mit Link
      for (const lvl of ['leicht', 'schwer']) {
        await page.evaluate(lvl => findSub('imp', lvl), lvl); await page.waitForSelector('#dk'); await page.waitForTimeout(200);
        await tap('#dk'); await page.waitForSelector('#view button.why');
        const before = await page.evaluate(() => { const b = document.querySelector('#view button.why'), card = b.closest('.card') || b.parentElement; card.__alt = 1; return { id: b.dataset.why, p: b.dataset.pat, txt: document.querySelector('#view').innerText, y: scrollY }; });
        await tap('#view button.why'); await atRule(before.id, before.p, 'Fehler finden ' + lvl);
        const r = await page.evaluate(() => [...document.querySelectorAll('.learn > button')].map(x => x.textContent)[0]);
        ok(r === '← Zurück zu meiner Zählung', 'Fehler finden ' + lvl + ': Zurück-Knopf heißt ' + r); await shot('ff-' + lvl);
        await tap('.learn > button'); await page.waitForTimeout(200);
        const after = await page.evaluate(() => { const b = document.querySelector('#view button.why'); return { same: !!(b && (b.closest('.card') || b.parentElement).__alt), txt: document.querySelector('#view').innerText, learn: !!document.querySelector('.learn') }; });
        ok(after.same && after.txt === before.txt && !after.learn, 'Fehler finden ' + lvl + ': Zurück hat die Ansicht nicht unverändert eingesetzt');
      }
      // ---- 2) „Eigenen Chart prüfen“: IMP-1
      const G = await page.evaluate(MKC, PV);
      await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
      await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
      await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg');
      const set = await page.evaluate(([G, PV]) => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
          for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
          return best ? [best.x, I.h - best.v - .5] : null; };
        const pos = PV.map((_, j) => at(j)); if (pos.some(q => !q)) return null; const F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null;
        const c = PGS.fadd('N', 0, pos[0][0], pos[0][1], 'neu'); for (let k = 1; k < 6; k++) PGS.fadd('N', k, pos[k][0], pos[k][1]); return c; }, [G, PV]);
      ok(set != null, 'Zählung nicht gesetzt');
      await page.evaluate(() => document.querySelector('#fchk').click()); await page.waitForTimeout(300);
      const res0 = await page.evaluate(() => ({ errs: PGS.res && PGS.res.errs, data: JSON.stringify(PGS.data().pts), rows: PGS.data().res && PGS.data().res.rows, html: document.querySelector('#view').innerHTML.length }));
      ok(res0.errs && res0.errs.includes('IMP-1'), 'Prüfung: IMP-1 erwartet, ' + JSON.stringify(res0.errs));
      ok(res0.rows && res0.rows.some(r => r.r === 'IMP-1' && r.p === 'imp'), 'Zeilen der Zählung ohne Regel-ID: ' + JSON.stringify(res0.rows));
      const lk = page.locator('#view button.why[data-why="IMP-1"]'); ok(await lk.count() > 0, 'Kein Link am Befund IMP-1');
      const y0 = await page.evaluate(() => scrollY);
      await tap(lk); await atRule('IMP-1', 'imp', 'Eigener Chart'); await shot('oc-regel');
      const r2 = await page.evaluate(() => ({ back: [...document.querySelectorAll('.learn > button')].map(x => x.textContent)[0], ask: !!document.querySelector('#whyask'), hb: document.querySelector('#back') && !document.querySelector('#back').hidden }));
      ok(r2.back === '← Zurück zu meiner Zählung' && r2.ask, 'Eigener Chart: Zurück/Frage fehlen ' + JSON.stringify(r2));
      await tap('.learn > button'); await page.waitForTimeout(250);
      const res1 = await page.evaluate(() => ({ errs: PGS.res && PGS.res.errs, data: JSON.stringify(PGS.data().pts), svg: !!document.querySelector('#svg.pgsvg'), link: !!document.querySelector('#view button.why[data-why="IMP-1"]'), y: scrollY }));
      ok(res1.svg && res1.link && res1.data === res0.data && JSON.stringify(res1.errs) === JSON.stringify(res0.errs), 'Eigener Chart: Zurück hat die Zählung verändert');
      // Frage an die Community (über die Kopfzeile kein Umweg: wieder über den Link)
      await tap(page.locator('#view button.why[data-why="IMP-1"]')); await atRule('IMP-1', 'imp', 'Eigener Chart (2)');
      await tap('#whyask'); await page.waitForSelector('.cmcw', { timeout: 10000 }); await page.waitForTimeout(400);
      const f = await page.evaluate(() => ({ ch: CMS.form.ch, title: CMS.form.title, body: CMS.form.body || '', kind: CMS.form.kind, tIn: (document.querySelector('#cmtitle') || {}).value, img: !!document.querySelector('.cmcw img, .cmcw canvas, .cmcw svg.zl, .cmcw .zl'),
        draft: !!(window.CM_DRAFT || CMS.img), pts: CM_DRAFT && CM_DRAFT.data ? CM_DRAFT.data.pts.length : (CMS.live && CMS.live.data ? CMS.live.data.pts.length : -1), chTxt: (document.querySelector('.cmcw') || {}).innerText }));
      ok(f.ch === 'lernen-fragen', 'Community-Frage: Chat ' + f.ch);
      ok(f.title === 'Warum verstößt meine Welle 2 gegen diese Regel?' && f.tIn === f.title, 'Community-Frage: Titel ' + f.title + ' / ' + f.tIn);
      ok(!f.body, 'Community-Frage: Text nicht leer'); ok(f.kind === 'count' && f.img, 'Community-Frage: Zählung nicht angehängt ' + JSON.stringify({ kind: f.kind, img: f.img }));
      ok(/Fragen & Antworten/.test(f.chTxt || ''), 'Community-Frage: Chat-Name nicht sichtbar'); await shot('frage');
      // ---- 3) Link in einem Beitrag (Zeilen der geprüften Zählung)
      const rowH = await page.evaluate(() => cmCheckCard('bad', [{ n: 'Welle 1–5 (sehr groß)', s: 'bad', t: 'verstößt gegen „x“', r: 'IMP-3', p: 'imp' }, { n: 'x', s: 'warn', t: 'y', r: '"><img src=x onerror=alert(1)>' }], ''));
      ok(/data-why="IMP-3"[^>]*data-from="post"/.test(rowH) && !/onerror/.test(rowH), 'Beitrag: Link fehlt oder ID nicht geprüft');
      await page.evaluate(h => { home(); const v = document.querySelector('#view'); v.innerHTML = '<div class="cmart"><button class="bk">← Chat</button>' + h + '</div>'; }, rowH);
      await tap('.cmart button.why'); await atRule('IMP-3', 'imp', 'Beitrag');
      const bb = await page.evaluate(() => [...document.querySelectorAll('.learn > button')].map(x => x.textContent)[0]); ok(bb === '← Zurück zum Beitrag', 'Beitrag: Zurück-Knopf ' + bb);
      await tap('.learn > button'); ok(await page.evaluate(() => !!document.querySelector('.cmart button.why')), 'Beitrag: Zurück');
      // ---- 4) Faustregel dezenter
      const fh = await page.evaluate(() => { const k = Object.keys(PAT).find(k => Object.values(PAT[k].rules).some(r => r.lvl === 'o')), id = Object.keys(PAT[k].rules).find(i => PAT[k].rules[i].lvl === 'o'); return lvlNote(PAT[k], id); });
      ok(/class="why f"/.test(fh), 'Faustregel-Link nicht dezent');
      ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    } catch (e) { fail('Abbruch: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
    await ctx.close(); console.log(name + ': fertig (' + ((Date.now() - T) / 1000).toFixed(0) + ' s)');
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
