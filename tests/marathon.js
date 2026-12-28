// Test „EW-Marathon“ im Browser (09.12.2026, Lenny): Handy 390 px (Touch) und PC (Maus), Deutsch und Englisch, Supabase-Attrappe auf PGlite mit dem
// echten schema.sql (tests/community/browser.js) und der echten Edge Function supabase/functions/marathon/index.ts.
// Prüft mit echten Tipps: Kachel auf der Startseite mit Countdown, Start, Bereit-Seite, alle 12 Runden (Muster erkennen mit Fehlversuch und Tipp,
// Fehler finden erkannt / nicht erkannt + richtige Auswahl / nicht erkannt + falsche Auswahl, Lösung vorher nirgends sichtbar, Blitz, Wie geht es weiter?),
// Punkte nur vom Server, Neuladen mitten in Etappe 2 (Runde falsch, weiter an derselben Stelle), Dialog beim Verlassen (Weiterspielen / Beenden),
// zweiter Versuch verhindert, Gast mit gestrichelter Zeile und „Anmelden und eintragen“, Eintrag nach der Anmeldung, zwei Konten mit denselben Charts,
// Rangliste, Teilen (Text in der Sprache), Wochenwechsel (marathon_shift: neue Woche, Archiv, Abzeichen im Rang-Blatt), keine Konsolen-Fehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/marathon.js   (npm i playwright @electric-sql/pglite; rund 2–3 min)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const { attach } = require('./community/browser');
const { leisteCheck } = require('./leiste'); // Ergebnis-Leiste (14.12.2026)
const ROOT = path.resolve(__dirname, '..'), PORT = 8841;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; if (p === '/en/') p = '/en/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, PC = { viewport: { width: 1366, height: 860 } };
const DBG = !!process.env.DBG;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true }); let bad = 0, checks = 0;
  const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const D = await makeDb(), IMG = new Map(), errs = [];
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const { SRC, FFJ } = FN; // Bündel steht in index.ts
  const L = new Function('FFJ_DATA', SRC.replace('return{MT_CFG', 'return{PGKOF,MT_CFG'))(FFJ);
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' };
  const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  const f = async (u, init = {}) => { const url = new URL(u), h = init.headers || {};
    if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
    try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } };
  const calls = []; let LASTD = null;
  const fn = async (n, uid, body) => { if (n !== 'marathon') return { status: 404, body: {} }; calls.push({ uid, body });
    const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }), k => ENV[k], f);
    return { status: r.status, body: await r.json() }; };
  const WK = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;

  // richtige bzw. falsche Antworten je Runde (gleiche Logik wie App und Server)
  const C = (() => { const s = fs.readFileSync(path.join(__dirname, 'fehler-text.js'), 'utf8'), i = s.indexOf('const C = ['); return new Function('return ' + s.slice(i + 10, s.indexOf('\n];', i) + 2))(); })();
  const truth = (wk, i) => { const X = L.mtGen(wk, i);
    if (X.m === 'recog') { for (let z = 0; z < 20; z++) if (L.mtJudge(X, { z, sel: X.R.piv }).ok) return { z, sel: X.R.piv.slice() }; }
    if (X.m === 'blitz') return { sels: X.q0.slice() }; // ganzer Durchgang, alle richtig
    if (X.m === 'progn') { const ch = {}, pts = []; for (let k = X.cut0 + 1; k < X.P.labels.length; k++) { ch[k] = L.PGKOF[X.R.tree.kids[k - 1].key];
      X.R.piv.filter(q => q.lev === 2 && q.w1 === k).sort((a, b) => a.t - b.t).forEach(q => pts.push({ x: q.t, p: q.p })); } return { ch, pts }; }
    if (X.m === 'find') { for (const c of C.filter(c => c.id === X.G.id)) for (const t of c.ok) for (const w of X.G.inv) if (L.mtJudge(X, { w, txt: t }).ok) return { w, txt: t };
      return { w: X.G.wv, txt: null }; } };

  const mk = async (opt, who, lang) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    await attach(page, D, IMG, null, fn);
    await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); window.NS_TEST = false;
      window.__why = 0; addEventListener('DOMContentLoaded', () => new MutationObserver(() => { if (typeof EWM !== 'undefined' && EWM.on) window.__why += document.querySelectorAll('button.why').length; }).observe(document.body, { childList: true, subtree: true })); }); // Regel-Links im Marathon (28.12.2026)
    await page.goto('http://localhost:' + PORT + '/' + (lang === 'en' ? '?lang=en' : '')); await page.waitForSelector('#view');
    const d = { ctx, page, touch: !!opt.hasTouch, who }; LASTD = d; return d; };
  const tap = async (d, sel) => { const l = d.page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await d.page.waitForTimeout(80); const b = await l.boundingBox();
    if (!b) throw new Error(d.who + ': ' + sel + ' nicht sichtbar'); const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(200); };
  const txt = d => d.page.evaluate(() => document.querySelector('main').innerText);
  const st = async uid => plain(await D.rpc('service', 'mt_srv_get', { p_uid: uid }));
  const waitIdle = d => d.page.waitForFunction(() => !EWM.busy, null, { timeout: 8000 }).catch(() => {});

  // Schritte je Modus, im Marathon (erste Runde jedes Modus am PC) und im normalen Modus aufgezeichnet und verglichen (seit 09.12.2026 abends, Lenny:
  // „Alle Schritte des normalen Modus müssen enthalten sein“). look = sichtbare Bedienelemente im Moment des Schritts.
  const STEPS = { mt: {}, norm: {} };
  const look = d => d.page.evaluate(() => { const a = s => [...document.querySelectorAll(s)], h = document.querySelector('.bzhead');
    return { z: a('[data-z]').map(e => e.dataset.z).join(), b: a('[data-b]').map(e => e.dataset.b).sort().join() || '-', w: a('.ffw [data-w]').length, fft: !!document.querySelector('#fft'),
      ffy: !!document.querySelector('#ffy'), ffn: !!document.querySelector('#ffn'), fz: a('[data-fz]').map(e => e.dataset.fz).join(), chk: !!document.querySelector('#chk'),
      lab: a('#svg text.lab:not(.ax):not(.pgcutt)').length, l1: a('#svg text.lab.l1:not(.ax):not(.pgcutt)').length, wt2: a('#svg text.lab.wt2').length, idk: !!document.querySelector('#idk'), bz: a('[data-bz]').length,
      head: h ? h.innerText.split('\n')[0].toLowerCase().replace(/^.*?·\s*/, '').replace(/chart \d+\/\d+/, 'chart n/N') /* Anzahl: Marathon 10, normal 20 (seit 11.12.2026) */ : '' }; });
  const rec = (who, m, k, v) => { const o = STEPS[who][m] = STEPS[who][m] || {}; if (!(k in o)) o[k] = v; };
  // eine Runde spielen. how: ok | tip | fail1 | bonusF (Muster erkennen: Musterfrage falsch) | meinte | meinteF | skip | idk („Ich weiß nicht“ in Wie geht es weiter?, seit 11.12.2026)
  // Zählung in Leicht seit 11.12.2026 in zwei Größen: Teilwellen Größe 2 (wt2), am Ende der Vorgeschichte die übergeordnete Welle im Kreis (l1, genau eins)
  const zwei = (v, n) => v.l1 === 1 && v.wt2 === v.lab - 1 && v.lab === n + 1;
  const NB = L.MT_CFG.blitzN; // Blitz im Marathon: 10 Charts (seit 11.12.2026), normaler Modus 20
  const round = async (d, i, how, lang) => { const x = L.MT_LIST[i], A = truth(WK, i), X = L.mtGen(WK, i), R1 = d.who === 'Gast PC';
    if (x.m === 'recog') { await d.page.waitForSelector('[data-z]', { timeout: 10000 });
      ok(/Runde|Round/.test(await d.page.locator('#ewmh').innerText()) && (await d.page.locator('#ewmh').innerText()).includes((x.j + 1) + ' / 5'), d.who + ': Kopf mit Runde ' + (x.j + 1) + ' / 5');
      if (R1) rec('mt', 'recog', 'zw', (await look(d)).z);
      // seit 14.12.2026: „Überspringen“ ab Rundenbeginn neben „Prüfen“
      { const k = await d.page.evaluate(() => { const c = document.querySelector('#view .dock #chk'), s = document.querySelector('#view .dock #idk'); return c && s && !s.disabled && c.nextElementSibling === s ? s.textContent.trim() : ''; });
        ok(/^(Überspringen|Skip)$/.test(k), d.who + ': Muster erkennen: „Überspringen“ ab Rundenbeginn neben „Prüfen“: ' + k); }
      if (how === 'skip') { await tap(d, '#idk'); await d.page.waitForSelector('#ewmnx', { timeout: 10000 }); const T = await txt(d);
        ok(/Übersprungen · 0 Punkte|Skipped · 0 points/.test(T) && /Runde zählt als falsch|round counts as wrong/.test(T), d.who + ': Überspringen: Text');
        { const lb = await d.page.evaluate(() => [...document.querySelectorAll('#view .chart text')].map(t => t.textContent).join()); ok(lb === X.P.labels.slice(1).join(), d.who + ': Überspringen: Musterlösung im Chart ' + lb + ' / ' + X.P.labels.slice(1)); }
        const v = await d.page.evaluate(i => EWM.s.run.rounds[i], i); ok(v.r === 'f' && v.p === 0, d.who + ': Überspringen: Runde falsch, 0 Punkte (' + v.r + ', ' + v.p + ')'); return v; }
      await tap(d, '[data-z="' + A.z + '"]');
      if (R1) rec('mt', 'recog', 'chk', (await look(d)).chk);
      if (how === 'fail1') { await d.page.evaluate(a => FBREG.set(a), { z: A.z, sel: A.sel.map((v, k) => k === 2 ? v + 9 : v) }); await tap(d, '#chk');
        ok(await d.page.locator('#ewmres').count() === 0, d.who + ': nach einem Fehlversuch läuft die Runde weiter'); }
      if (how === 'tip') { await d.page.evaluate(a => FBREG.set(a), { z: A.z, sel: A.sel.map((v, k) => k === 2 ? v + 9 : v) }); await tap(d, '#chk'); await tap(d, '#tip'); }
      await d.page.evaluate(a => FBREG.set(a), A); await tap(d, '#chk');
      // wie im normalen Schwer-Modus: „Welches Muster genau?“ (seit 09.12.2026 abends), außer die Zählweise hat nur ein Muster
      const nb = await d.page.waitForSelector('[data-b]', { timeout: 2500 }).then(() => d.page.locator('[data-b]').count(), () => 0);
      if (R1) rec('mt', 'recog', 'muster', X.P.key + ':' + (await look(d)).b);
      if (nb) { const T = await txt(d); ok(/Welches Muster genau?|Which pattern exactly?/.test(T) && !/Bonusfrage|\+10/.test(T), d.who + ': Musterfrage ohne Punkte im Text');
        ok(await d.page.locator('#ewmres').count() === 0, d.who + ': Runde erst nach der Musterfrage fertig');
        const ks = await d.page.$$eval('[data-b]', L => L.map(b => b.dataset.b)), pick = how === 'bonusF' ? ks.find(k => k !== X.P.key) : X.P.key;
        await tap(d, '[data-b="' + pick + '"]'); }
      await d.page.waitForSelector('#ewmnx', { timeout: 10000 });
      const v = await d.page.evaluate(i => EWM.s.run.rounds[i], i), wrongB = how === 'bonusF' && nb && !(await d.page.evaluate(() => /Muster richtig bestimmt|Pattern identified correctly/.test(document.querySelector('#fb').innerText)));
      const want = Math.round(100 * (20 - (how === 'fail1' ? 4 : 0) - (how === 'tip' ? 6 : 0) + (wrongB ? 0 : 10)) / 30);
      ok(v.p === want, d.who + ': Muster erkennen ' + how + (nb ? ' mit Musterfrage' : ' (ein Muster)') + ': ' + v.p + ' erwartet ' + want); }
    else if (x.m === 'progn') { await d.page.waitForSelector('#chk', { timeout: 10000 }); await d.page.waitForTimeout(300);
      if (R1) { const v = await look(d); rec('mt', 'progn', 'fz', v.fz); rec('mt', 'progn', 'chk', v.chk); rec('mt', 'progn', 'idk', v.idk);
        rec('mt', 'progn', 'zweiGroessen', zwei(v, X.R.ctx.mp.length - 1 + X.cut0)); }
      if (how === 'idk') { ok(/^(Überspringen|Skip)$/.test((await d.page.locator('#idk').innerText()).trim()), d.who + ': Wie geht es weiter?: Knopf heißt „Überspringen“');
        await tap(d, '#idk'); await d.page.waitForSelector('#ewmnx', { timeout: 10000 }); const T = await txt(d);
        ok(/Übersprungen · 0 Punkte|Skipped · 0 points/.test(T) && /Runde zählt als falsch|round counts as wrong/.test(T) && await d.page.evaluate(() => PGS.m.shown), d.who + ': „Ich weiß nicht“ zeigt die Musterlösung, Runde falsch'); }
      else { await d.page.evaluate(a => FBREG.set(a), A); await tap(d, '#chk'); } }
    else if (x.m === 'blitz') { // ganzer Durchgang wie Blitz-Erkennen Mittel (seit 11.12.2026 MT_CFG.blitzN = 10 Charts, Anzeige ab 4 s, schneller nach 3 richtigen)
      const durs = [];
      for (let j = 0; j < A.sels.length; j++) { await d.page.waitForSelector('.bzc .bzhead, .bzhead', { timeout: 10000 });
        const head = (await d.page.locator('.bzhead').innerText()).toLowerCase(); /* Kopf in Großbuchstaben (CSS) */ durs.push(+(head.match(/(\d+(?:[.,]\d)?) s/) || [0, 0])[1].replace(',', '.'));
        if (j === 0) { ok(await d.page.locator('[data-bz]').count() === 0, d.who + ': Blitz: erst der Chart'); ok(!(await d.page.locator('#idk, #dk').count()), d.who + ': Blitz ohne „Überspringen“'); ok(head.includes('chart 1/' + NB) && /mittel|medium/.test(head) && !(await d.page.locator('#bzx').count()), d.who + ': Blitz: Kopf wie im normalen Modus, ohne „Abbrechen“: ' + head); }
        ok(head.includes('chart ' + (j + 1) + '/' + NB), d.who + ': Blitz Chart ' + (j + 1) + '/' + NB);
        if (R1 && j === 0) rec('mt', 'blitz', 'kopf', (await look(d)).head);
        await d.page.waitForSelector('[data-bz]:not([disabled])', { timeout: 9000 }); if (j === 0) ok(await d.page.locator('[data-bz]').count() === 4, d.who + ': Blitz: vier Antworten');
        if (R1 && j === 0) rec('mt', 'blitz', 'antworten', (await look(d)).bz);
        await tap(d, '[data-bz="' + A.sels[j] + '"]');
        if (j < A.sels.length - 1) await d.page.waitForFunction(([j, NB]) => !document.querySelector('.bzhead') || !document.querySelector('.bzhead').innerText.toLowerCase().includes('chart ' + (j + 1) + '/' + NB), [j, NB], { timeout: 8000 }); }
      ok(A.sels.length === NB, d.who + ': Blitz im Marathon mit ' + A.sels.length + ' Charts');
      ok(durs[0] === 4 && durs[NB - 1] < 4 && durs[NB - 1] >= 1.5, d.who + ': Blitz: Anzeigedauer wie Mittel (4 s, dann kürzer): ' + durs.join(' '));
      await d.page.waitForSelector('#ewmnx', { timeout: 10000 }); const T = await txt(d);
      ok(/Blitz-Runde geschafft|Blitz round complete/.test(T) && new RegExp(NB + ' von ' + NB + ' richtig|' + NB + ' of ' + NB + ' correct').test(T), d.who + ': Blitz: Zusammenfassung wie im normalen Modus'); }
    else { await d.page.waitForSelector('.ffw [data-w]', { timeout: 10000 });
      if (R1 && how !== 'skip') rec('mt', 'find', 'wellen', (await look(d)).w > 0);
      if (how === 'skip') { ok(/^(Überspringen|Skip)$/.test((await d.page.locator('#dk').innerText()).trim()), d.who + ': Fehler finden: Knopf heißt „Überspringen“');
        await tap(d, '#dk'); await d.page.waitForSelector('#ewmnx', { timeout: 10000 }); ok(/Übersprungen · 0 Punkte|Skipped · 0 points/.test(await txt(d)), d.who + ': Fehler finden: Überspringen mit Lösung'); }
      else { await tap(d, '[data-w="' + A.w + '"]'); const t = how === 'ok' && A.txt ? A.txt : 'Keine Ahnung, irgendwas stimmt nicht';
        if (R1) rec('mt', 'find', 'freitext', (await look(d)).fft);
        await d.page.fill('#fft', t); await d.page.dispatchEvent('#fft', 'input'); await tap(d, '#go:visible, #fftgo:visible');
        if (how !== 'ok' || !A.txt) { await d.page.waitForSelector('#ffy', { timeout: 8000 });
          if (R1) { const v = await look(d); rec('mt', 'find', 'nichtErkannt', v.ffy + '/' + v.ffn); }
          const T = await txt(d), sol = X.G.SR[X.G.id].name;
          ok(/Nicht erkannt|Not recognized/.test(T), d.who + ': „Nicht erkannt“');
          ok(!/Gesucht war|Im Chart:|Was wanted|In the chart:|Looked for/i.test(T) && !(await d.page.locator('.ffkon').count()), d.who + ': keine Lösung vor der Auswahl');
          ok(await d.page.locator('#ffy').count() === 1 && await d.page.locator('#ffn').count() === 1 && await d.page.locator('[data-pk]').count() === 0, d.who + ': „Falsch erkannt“ und „Lag daneben“, noch keine Regeln');
          ok(/^(Falsch erkannt|Misrecognized)$/.test((await d.page.locator('#ffy').innerText()).trim()), d.who + ': Knopf heißt im Marathon „Falsch erkannt“: ' + (await d.page.locator('#ffy').innerText()));
          ok(await d.page.locator('#ewmres').count() === 0, d.who + ': Runde noch nicht fertig');
          await tap(d, '#ffy'); await d.page.waitForSelector('[data-pk]');
          const opts = await d.page.$$eval('[data-pk]', L => L.map(b => b.dataset.pk));
          ok(opts.length === 3 && opts.includes(X.G.id) && JSON.stringify(opts) === JSON.stringify(X.opts), d.who + ': drei Regeln wie auf dem Server ' + opts);
          ok(!/Gesucht war|Im Chart/.test(await txt(d)), d.who + ': auch bei der Auswahl keine Lösung');
          await tap(d, '[data-pk="' + (how === 'meinteF' ? opts.find(o => o !== X.G.id) : X.G.id) + '"]'); } } }
    await d.page.waitForSelector('#ewmnx', { timeout: 10000 });
    const s = await d.page.evaluate(i => EWM.s.run.rounds[i], i);
    ok(!(await d.page.evaluate(() => window.__why)), d.who + ': „Warum? Regel ansehen“ im Marathon (Runde ' + i + ')');
    return s; };
  // seit 14.12.2026: Ergebnis-Leiste bei jedem Rundenende (nur Punkte, optional Verlauf, ein Weiter; Leiste des Modus ganz weg, nichts überlappt)
  const next = async d => { await d.page.waitForTimeout(300); const LP = await leisteCheck(d.page, true); ok(!LP.length, d.who + ': Ergebnis-Leiste Runde ' + (await d.page.evaluate(() => EWM.i)) + ': ' + LP.join('; '));
    const n0 = await d.page.evaluate(() => EWM.s.run.rounds.length); await tap(d, '#ewmnx'); await waitIdle(d);
    if (DBG) console.log('    next: ' + n0 + ' → ' + await d.page.evaluate(() => [EWM.s.run.rounds.length, EWM.i, !!document.querySelector('#ewmnx'), document.querySelector('#ewmnx') && document.querySelector('#ewmnx').disabled].join())); };
  const autoNext = async d => { await d.page.waitForTimeout(300); const LP = await leisteCheck(d.page, true); ok(!LP.length, d.who + ': Ergebnis-Leiste nach Überspringen: ' + LP.join('; '));
    const i0 = await d.page.evaluate(() => EWM.i); await d.page.waitForFunction(i0 => !document.querySelector('#ewmnx') && (EWM.i !== i0 || document.querySelector('#ewmok, .ewmfin')), i0, { timeout: 9000 }).then(() => ok(true, ''), () => ok(false, d.who + ': nach Überspringen nicht von selbst weiter')); };
  const ready = async (d, s) => { await d.page.waitForSelector('#ewmok', { timeout: 8000 });
    const T = await d.page.locator('.ewmrd').innerText();
    ok(T.includes(s + 1 + '') && /ETAPPE|STAGE/i.test(T) && /Pause|break/i.test(T), d.who + ': Bereit-Seite Etappe ' + (s + 1));
    await tap(d, '#ewmok'); };

  try {
    // ======== 1) Gast am PC (Deutsch): Kachel, Start, ganz durch mit Neuladen in Etappe 2, Dialog beim Verlassen
    console.log('· Gast PC');
    const G = await mk(PC, 'Gast PC');
    ok(await G.page.locator('.hmt').count() === 1, 'Startseite PC: Kachel EW-Marathon');
    ok(/endet (in \d+ Tagen|morgen|heute)/.test(await G.page.locator('.hmt').innerText()), 'Kachel mit Countdown: ' + await G.page.locator('.hmt').innerText());
    await tap(G, '#hmgo'); await G.page.waitForSelector('#ewmgo', { timeout: 8000 });
    let T = await txt(G);
    ok(/EW-MARATHON · KW \d+/.test(T) && /Wochen-Marathon/.test(T) && /Diese Woche/i.test(T) && /Alle spielen dieselben 12 Charts/.test(T), 'Startseite des Marathons');
    ok(await G.page.locator('.ewmst li').count() === 4 && await G.page.locator('.ewmbars i').count() === 4, 'vier Etappen, vier Balken');
    ok(/Rangliste KW \d+/.test(T), 'Rangliste auf der Startseite');
    await tap(G, '#ewmgo'); await ready(G, 0);
    const pts = [];
    for (let i = 0; i < 5; i++) { pts.push((await round(G, i, i === 1 ? 'fail1' : i === 2 ? 'bonusF' : i === 3 ? 'skip' : 'ok')).p); if (i === 3) await autoNext(G); else await next(G); if (i === 4) await ready(G, 1); }
    ok(pts[3] === 0, 'Überspringen in Muster erkennen: 0 Punkte');
    const s1 = pts.reduce((a, b) => a + b, 0);
    ok((await G.page.locator('#ewmh').innerText()).includes(String(s1)), 'Kopf zeigt Punkte gesamt ' + s1);
    // Dialog beim Verlassen: Hauptmenü in Runde 6
    await G.page.waitForSelector('.ffw [data-w]');
    await tap(G, '#menu'); ok(await G.page.locator('.ewmdlg').count() === 1 && /Marathon wirklich beenden\?/.test(await G.page.locator('.ewmdlg').innerText()) && /Ein Wiederbeitritt ist nicht möglich/.test(await G.page.locator('.ewmdlg').innerText()), 'Dialog beim Hauptmenü');
    await tap(G, '#ewmstay'); ok(await G.page.locator('.ewmdlg').count() === 0 && await G.page.locator('.ffw [data-w]').count() > 0, 'Weiterspielen: Runde bleibt');
    if (await G.page.locator('#back:not([hidden])').count()) { await tap(G, '#back'); ok(await G.page.locator('.ewmdlg').count() === 1, 'Dialog auch bei „← Zurück“'); await tap(G, '#ewmstay'); }
    pts.push((await round(G, 5, 'meinte')).p); ok(pts[5] === 75, '„Das meinte ich“ + richtige Regel: halbe Punktzahl ' + pts[5]);
    ok(!/Die Regel in einfachen Worten/.test(await txt(G)), 'richtige Regel: Erklärung zu'); await tap(G, '.ewmwhy summary'); ok(/Die Regel in einfachen Worten/.test(await txt(G)), 'aufgeklappt: Lösung sichtbar');
    await next(G);
    // Neuladen mitten in Runde 7 (Etappe 2): Runde zählt falsch, weiter mit Runde 8
    await G.page.waitForSelector('.ffw [data-w]'); await G.page.waitForTimeout(400);
    await G.page.reload(); await G.page.waitForSelector('#ewmh', { timeout: 10000 });
    await G.page.waitForSelector('.ffw [data-w]', { timeout: 10000 });
    let s = await G.page.evaluate(() => EWM.s.run);
    ok(s.rounds[6].r === 'f' && s.rounds.length === 8 && s.state === 'run', 'nach Neuladen: Runde 7 falsch, weiter mit Runde 8 (' + s.rounds.length + ')');
    ok((await G.page.locator('#ewmh').innerText()).includes('3 / 3'), 'Kopf: Runde 3 / 3');
    pts.push(0); pts.push((await round(G, 7, 'meinteF')).p); ok(pts[7] === 0, '„Das meinte ich“ + falsche Regel: 0');
    await next(G); await ready(G, 2);
    pts.push((await round(G, 8, 'ok')).p); ok(pts[8] === 200, 'Blitz richtig: 200'); await next(G); await ready(G, 3);
    for (let i = 9; i < 11; i++) { pts.push((await round(G, i, 'ok')).p); await next(G); }
    pts.push((await round(G, 11, 'idk')).p); // „Ich weiß nicht“: 0 Punkte, nach rund 5 s von selbst weiter (hier zum Ergebnis)
    ok(pts.slice(9).join() === '80,80,0', 'Wie geht es weiter? 80, 80 und „Ich weiß nicht“ 0: ' + pts.slice(9));
    await G.page.waitForSelector('.ewmfin', { timeout: 9000 }).then(() => ok(true, '„Ich weiß nicht“: von selbst weiter'), () => ok(false, '„Ich weiß nicht“: nicht von selbst weiter'));
    await G.page.waitForSelector('.ewmfin', { timeout: 8000 }); T = await txt(G);
    const sumG = pts.reduce((a, b) => a + b, 0);
    ok(/MARATHON GESCHAFFT/.test(T) && T.includes(String(sumG)), 'Ergebnis ' + sumG + ' angezeigt');
    ok(/Du spielst als Gast/.test(T) && await G.page.locator('#ewmlogin').count() === 1, 'Gast: Hinweis und „Anmelden und eintragen“');
    ok(await G.page.locator('.ewmlist li.guest').count() === 1 && /Du \(Gast, nicht eingetragen\)/.test(T), 'gestrichelte Zeile „Du (Gast, nicht eingetragen)“');
    ok(await G.page.$eval('.ewmlist li.guest', e => getComputedStyle(e).borderStyle) === 'dashed', 'Gast-Zeile gestrichelt');
    ok(/damit wärst du auf Platz 1 von 1/.test(T), 'Platz „damit wärst du …“: ' + (T.match(/Punkte · [^\n]*/) || [''])[0]);
    // zweiter Versuch: Marathon erneut öffnen → Ergebnis, kein Start
    await G.page.evaluate(() => { ewmOff(); home(); }); await G.page.evaluate(() => marathon()); await G.page.waitForSelector('.ewmfin', { timeout: 8000 });
    ok(await G.page.locator('#ewmgo').count() === 0, 'Gast: kein zweiter Versuch');
    // Teilen: Text in der Sprache
    await G.page.evaluate(() => { navigator.canShare = () => false; }); const dl = G.page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await tap(G, '#ewmshare'); const file = await dl;
    ok(file && /ew-marathon-\d{4}-W\d\d\.png/.test(file.suggestedFilename()), 'Teilen: Bild ' + (file && file.suggestedFilename()));
    ok(/Ich habe im EW-Marathon \(KW \d+\) [\d.]+ Punkte geholt/.test(await G.page.evaluate(() => EWMSHARE.txt)), 'Teilen: deutscher Text');
    // Gast meldet sich an → Ergebnis eingetragen
    await tap(G, '#ewmlogin'); await G.page.waitForTimeout(300);
    const gUid = await G.page.evaluate(() => CM_FAKE_SB.__login('gast-pc@x.de')); await D.rpc(gUid, 'handle_set', { p_handle: 'GastPC' });
    await G.page.evaluate(() => { community(); }); await G.page.waitForFunction(() => JSON.parse(localStorage.getItem('waveChecker.marathon') || '{}').claimed === true, null, { timeout: 10000 }).catch(() => {});
    await G.page.waitForSelector('.ewmfin', { timeout: 10000 }).catch(() => {});
    const B1 = plain(await D.rpc(null, 'marathon_board', {}));
    ok(B1.n === 1 && B1.rows[0].name === '@GastPC' && B1.rows[0].points === sumG, 'nach der Anmeldung eingetragen: ' + JSON.stringify(B1.rows));
    ok(await G.page.locator('.ewmfin').count() === 1 && await G.page.locator('.ewmlist li.me:not(.guest)').count() === 1, 'nach der Anmeldung: Ergebnis mit eigener Zeile');
    await G.ctx.close();

    // ======== 1b) Vergleich mit dem normalen Modus: dieselben Schritte wie im Marathon (gleiche Muster wie die erste Runde jedes Modus)
    console.log('· Vergleich mit den normalen Modi');
    const N = await mk(PC, 'Normal PC'), K = i => L.mtGen(WK, i).P ? L.mtGen(WK, i).P.key : null;
    // Muster erkennen · Schwer: Zählweise, Prüfen, danach „Welches Muster genau?“
    await N.page.evaluate(k => recogHard(null, null, k), K(0)); await N.page.waitForSelector('[data-z]');
    rec('norm', 'recog', 'zw', (await look(N)).z);
    const nz = await N.page.evaluate(() => { const D = TUTCTX.data; return { z: ZW.findIndex(w => w.pats.includes(D.P.key)), sel: D.R.piv.slice() }; });
    await tap(N, '[data-z="' + nz.z + '"]'); rec('norm', 'recog', 'chk', (await look(N)).chk);
    await N.page.evaluate(a => FBREG.set(a), nz); await tap(N, '#chk'); await N.page.waitForSelector('[data-b]', { timeout: 2500 }).catch(() => {});
    rec('norm', 'recog', 'muster', K(0) + ':' + (await look(N)).b);
    // Fehler finden · Schwer: Welle wählen, Freitext, nicht erkannt → „Das meinte ich“ / „Lag daneben“
    await N.page.evaluate(k => findSub(k, 'schwer'), L.mtGen(WK, 5).key); await N.page.waitForSelector('.ffw [data-w]');
    rec('norm', 'find', 'wellen', (await look(N)).w > 0);
    await tap(N, '[data-w="' + await N.page.evaluate(() => FFS.wv) + '"]'); rec('norm', 'find', 'freitext', (await look(N)).fft);
    await N.page.fill('#fft', 'Keine Ahnung, irgendwas stimmt nicht'); await N.page.dispatchEvent('#fft', 'input'); await tap(N, '#go:visible, #fftgo:visible');
    await N.page.waitForSelector('#ffy', { timeout: 8000 }); { const v = await look(N); rec('norm', 'find', 'nichtErkannt', v.ffy + '/' + v.ffn); }
    // Blitz-Erkennen · Mittel, alle Muster: Kopf (Stufe, 20 Charts, Anzeigedauer), vier Antworten
    await N.page.evaluate(() => blitz('all', 'mittel')); await N.page.waitForSelector('.bzhead'); rec('norm', 'blitz', 'kopf', (await look(N)).head);
    await N.page.waitForSelector('[data-bz]:not([disabled])', { timeout: 9000 }); rec('norm', 'blitz', 'antworten', (await look(N)).bz);
    // Wie geht es weiter? · Leicht: Zählweisen, Prüfen, vorgegebene Zählung über den ganzen Verlauf in einer Größe
    await N.page.evaluate(k => progn(k, 'leicht'), K(9)); await N.page.waitForSelector('#chk'); await N.page.waitForTimeout(300);
    { const v = await look(N), e = await N.page.evaluate(() => PGS.R.ctx.mp.length - 1 + PGS.cut);
      rec('norm', 'progn', 'fz', v.fz); rec('norm', 'progn', 'chk', v.chk); rec('norm', 'progn', 'idk', v.idk); rec('norm', 'progn', 'zweiGroessen', zwei(v, e)); }
    for (const m of ['recog', 'find', 'blitz', 'progn']) { const a = STEPS.mt[m] || {}, b = STEPS.norm[m] || {};
      ok(Object.keys(a).length >= 2, 'Marathon-Schritte für ' + m + ' aufgezeichnet: ' + JSON.stringify(a));
      for (const k of Object.keys(b)) ok(JSON.stringify(a[k]) === JSON.stringify(b[k]), m + ': Schritt „' + k + '“ im Marathon ' + JSON.stringify(a[k]) + ', normal ' + JSON.stringify(b[k]));
      if (DBG) console.log('    ' + m + ' ' + JSON.stringify(b)); }
    ok(STEPS.norm.progn.zweiGroessen === true && STEPS.norm.progn.idk === true, 'Wie geht es weiter?: ganzer Verlauf gezählt, Teilwellen Größe 2 mit übergeordneter Welle, Knopf „Ich weiß nicht“');
    await N.ctx.close();

    // ======== 2) Konto am Handy (Englisch): gleiche Charts, Tipp, Fehler finden erkannt, Beenden über den Dialog
    console.log('· Konto Handy (Englisch)');
    const H = await mk(HANDY, 'Handy EN', 'en');
    const hUid = await H.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await D.rpc(hUid, 'handle_set', { p_handle: 'Anna_W' });
    await H.page.evaluate(() => home()); await H.page.waitForSelector('.hmt');
    ok(/EW Marathon|EW-Marathon/i.test(await H.page.locator('.hmt').innerText()) && /ends (in \d+ days|tomorrow|today)/.test(await H.page.locator('.hmt').innerText()), 'Handy EN: Kachel mit Countdown ' + await H.page.locator('.hmt').innerText());
    await tap(H, '#hmgo'); await H.page.waitForSelector('#ewmgo');
    T = await txt(H); ok(/Weekly marathon/i.test(T) && /Start marathon/i.test(T) && /This week/i.test(T) && !/Wochen-Marathon|Diese Woche/i.test(T), 'Englische Startseite');
    ok(await H.page.evaluate(() => document.documentElement.scrollWidth <= 391), 'Handy: kein waagerechtes Scrollen');
    const same = await H.page.evaluate(w => [0, 5, 8, 9].map(i => { const g = mtGen(w, i); return JSON.stringify(g.R ? g.R.pr : g.q0); }), WK);
    ok(same.every((s, k) => s === JSON.stringify((g => g.R ? g.R.pr : g.q0)(L.mtGen(WK, [0, 5, 8, 9][k])))), 'Browser und Server: dieselben Charts');
    await tap(H, '#ewmgo'); await ready(H, 0);
    const hp = [(await round(H, 0, 'fail1')).p]; await next(H);
    for (let i = 1; i < 5; i++) { hp.push((await round(H, i, 'ok')).p); await next(H); }
    // Bereit-Seite: Tab-Leiste sichtbar, Tipp darauf fragt nach (in Runden ist die Leiste ausgeblendet)
    await H.page.waitForSelector('#ewmok'); ok(await H.page.locator('#tabs:not([hidden])').count() === 1, 'Bereit-Seite: Tab-Leiste da');
    await tap(H, '#tabs [data-tab=modes]'); ok(await H.page.locator('.ewmdlg').count() === 1, 'Bereit-Seite: Dialog bei der Tab-Leiste'); await tap(H, '#ewmstay');
    ok(await H.page.locator('#ewmok').count() === 1, 'Weiterspielen: Bereit-Seite bleibt');
    await ready(H, 1);
    const A5 = truth(WK, 5);
    hp.push((await round(H, 5, 'skip')).p); ok(hp[5] === 0 && A5 && true, 'Fehler finden überspringen: 0'); // seit 14.12.2026 immer überspringen (erkannt: 150 prüft marathon-db.js)
    await autoNext(H); await H.page.waitForSelector('.ffw [data-w]');
    // Beenden über das Haus-Symbol (Hauptmenü)
    const before = await H.page.evaluate(() => EWM.s.run.points);
    await tap(H, '#menu'); ok(await H.page.locator('.ewmdlg').count() === 1 && /Really end the marathon\?/.test(await H.page.locator('.ewmdlg').innerText()), 'Handy EN: Dialog beim Hauptmenü');
    await tap(H, '#ewmquit'); await H.page.waitForSelector('.ewmfin', { timeout: 8000 });
    T = await txt(H); ok(/MARATHON ENDED/.test(T) && T.includes(String(before)), 'beendet: Punkte bis hierhin ' + before);
    const sv = await st(hUid); ok(sv.run.state === 'quit' && sv.run.rounds[6].r === 'f' && sv.result.points === before, 'Server: beendet, Runde 7 falsch, eingetragen');
    ok(/Place \d+ of 2/.test(T), 'Platz von 2 Teilnehmern: ' + (T.match(/Points · [^\n]*/) || [''])[0]);
    ok(await H.page.locator('.ewmlist li.me').count() === 1 && /@Anna_W/.test(T), 'eigene Zeile hervorgehoben');
    await H.page.evaluate(() => { navigator.canShare = () => false; }); const dl2 = H.page.waitForEvent('download', { timeout: 8000 }).catch(() => null); await tap(H, '#ewmshare'); await dl2;
    ok(/I scored [\d,]+ points in the EW Marathon \(Week \d+\)/.test(await H.page.evaluate(() => EWMSHARE.txt)), 'Teilen: englischer Text ' + await H.page.evaluate(() => EWMSHARE.txt));
    await H.page.evaluate(() => { ewmOff(); marathon(); }); await H.page.waitForSelector('.ewmfin'); ok(await H.page.locator('#ewmgo').count() === 0, 'Konto: kein zweiter Versuch');
    ok(await H.page.locator('#ewmagain').count() === 0, 'Konto ohne Admin: kein „Erneut spielen“');
    // Admin (17.12.2026, Lenny): „Play again“, Wiederholung beenden, Rangliste behält den ersten Durchgang
    await D.db.query('update public.profiles set is_admin = true where id = $1', [hUid]);
    await H.page.evaluate(() => { ewmOff(); marathon(); }); await H.page.waitForSelector('#ewmagain', { timeout: 8000 });
    T = await txt(H); ok(/As an admin you can play the marathon as often as you like\. Only your first run counts/.test(T) && /Play again/.test(T), 'Admin: Hinweis und „Play again“');
    await tap(H, '#ewmagain'); await H.page.waitForSelector('#ewmok', { timeout: 8000 });
    await H.page.evaluate(() => { const t = document.querySelector('#toast'); if (t) t.className = ''; }); // „Image saved“ vom Teilen eben
    await ready(H, 0); hp.length = 0; hp.push((await round(H, 0, 'ok')).p); await next(H);
    await tap(H, '#menu'); ok(await H.page.locator('.ewmdlg').count() === 1, 'Wiederholung: Dialog beim Verlassen'); await tap(H, '#ewmquit'); await H.page.waitForSelector('.ewmfin', { timeout: 8000 });
    T = await txt(H); ok(/Admin replay: does not count for the leaderboard\. Your first run stays there \(\d[\d,]* points\)/.test(T) && T.includes(String(before)) && /Play again/.test(T), 'Wiederholung: Hinweis mit dem ersten Durchgang');
    const sv2 = await st(hUid); ok(sv2.result.points === before && sv2.run.state === 'quit' && sv2.run.points === hp[0], 'Server: Rangliste unverändert (' + sv2.result.points + '), Wiederholung ' + sv2.run.points);
    ok(await H.page.locator('.ewmlist li.me').count() === 1 && (await H.page.locator('.ewmlist li.me').innerText()).includes(String(before)), 'Rangliste zeigt den ersten Durchgang');
    await D.db.query('update public.profiles set is_admin = false where id = $1', [hUid]);
    // Hauptmenü nach dem Ende ohne Dialog
    await tap(H, '#menu'); ok(await H.page.locator('.ewmdlg').count() === 0 && await H.page.locator('#ewmh').count() === 0, 'nach dem Ende: Hauptmenü ohne Dialog');

    // ======== 3) Wochenwechsel: neue Woche, Archiv, Abzeichen
    console.log('· Wochenwechsel');
    const nw = await D.rpc('service', 'marathon_shift', { p_days: 7 });
    await H.page.evaluate(() => marathon()); await H.page.waitForSelector('#ewmgo', { timeout: 8000 });
    ok((await H.page.evaluate(() => EWM.s.week)) === nw && nw !== WK, 'neue Woche ' + nw);
    await tap(H, '#ewmar'); await H.page.waitForSelector('.ewmwk', { timeout: 8000 });
    T = await txt(H); ok(/Archive/.test(T) && /Week \d+/.test(T) && /2 participants/.test(T), 'Archiv mit vergangener Woche');
    await tap(H, '.ewmwk'); await H.page.waitForSelector('.ewmlist'); ok(await H.page.locator('.ewmlist li').count() === 2, 'Rangliste der vergangenen Woche');
    await H.page.evaluate(() => { ewmOff(); community(); }); await H.page.waitForFunction(() => !!localStorage.getItem('waveChecker.commMe'), null, { timeout: 8000 }).catch(() => {});
    await H.page.evaluate(() => home()); await tap(H, '#rkb'); await H.page.waitForSelector('.ewmbadge', { timeout: 8000 }).catch(() => {});
    T = await H.page.evaluate(() => document.body.innerText);
    ok(await H.page.locator('.ewmbadge').count() >= 1 && /EW Marathon|EW-Marathon/.test(T), 'Abzeichen im Rang-Blatt');
    await D.rpc('service', 'marathon_shift', { p_days: 0 });
    await H.ctx.close();

    // ======== 4) die übrigen Kombinationen: Handy Deutsch, PC Englisch (Kachel, Start, Bereit-Seite, erste Runde, Dialog)
    for (const [opt, who, lang] of [[HANDY, 'Handy DE', 'de'], [PC, 'PC EN', 'en']]) {
      console.log('· ' + who);
      const X = await mk(opt, who, lang); await X.page.waitForSelector('.hmt');
      const tl = await X.page.locator('.hmt').innerText();
      ok(lang === 'de' ? /EW-MARATHON · KW \d+/i.test(tl) && /endet/.test(tl) : /EW MARATHON · WEEK \d+/i.test(tl) && /ends/.test(tl), who + ': Kachel ' + tl.replace(/\n/g, ' | '));
      await tap(X, '#hmgo'); await X.page.waitForSelector('#ewmgo');
      T = await txt(X); ok(lang === 'de' ? /Marathon starten/.test(T) : /Start marathon/.test(T) && !/Marathon starten|Diese Woche/i.test(T), who + ': Startseite in der Sprache');
      ok(await X.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), who + ': kein waagerechtes Scrollen');
      await tap(X, '#ewmgo'); await ready(X, 0); await X.page.waitForSelector('[data-z]');
      ok(await X.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), who + ': Runde ohne waagerechtes Scrollen');
      await tap(X, '#menu'); T = await X.page.locator('.ewmdlg').innerText();
      ok(lang === 'de' ? /Marathon wirklich beenden\?/.test(T) && /Weiterspielen/.test(T) && /Beenden/.test(T) : /Really end the marathon\?/.test(T) && /Keep playing/.test(T), who + ': Dialog in der Sprache');
      await tap(X, '#ewmstay'); await X.ctx.close();
    }
  } catch (e) { bad++; console.log('  ABBRUCH: ' + (e.stack || e));
    if (LASTD) try { console.log('  Seite: ' + (await LASTD.page.evaluate(() => document.querySelector('main').innerText)).slice(0, 1500)); console.log('  Stand: ' + JSON.stringify(await LASTD.page.evaluate(() => EWM.s && EWM.s.run && { st: EWM.s.run.state, stage: EWM.s.run.stage, rounds: EWM.s.run.rounds, err: String(EWM.err), last: EWM.last, sr: typeof FFS!=='undefined'&&FFS&&FFS.id, btn: [...document.querySelectorAll('#ffy')].map(b=>b.disabled+':'+!!b.onclick) }))); } catch (_) {} }
  ok(!errs.length, 'Konsolen-Fehler: ' + errs.slice(0, 5).join(' | '));
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})();
