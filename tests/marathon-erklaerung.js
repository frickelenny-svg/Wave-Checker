// Test „Kurze Erklärung“ im EW-Marathon (28.12.2026, Lenny): Handy 360 und 390 px (Touch), PC Englisch, gleichzeitig, mit Supabase-Attrappe und echter Edge Function.
// Fehler finden: richtig (zu), falsch und übersprungen (offen), auf- und zuklappen (Tipp, Tastatur), Anhalten des automatischen Weiter, „Weiter“, Punkte,
// letzte Runde der Etappe. Muster erkennen und Wie geht es weiter?: richtig, dritter Fehlversuch, überspringen. Nirgends ein Regel-Link, höchstens drei
// Sätze, die Zeit der nächsten Runde läuft erst ab „Weiter“. Danach außerhalb des Marathons: Link klickbar und springt zur Stelle.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/marathon-erklaerung.js   (SHOTS=<Ordner> für Bilder)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg'), { attach } = require('./community/browser'), { leisteCheck } = require('./leiste');
const ROOT = path.resolve(__dirname, '..'), PORT = 8847;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const H = w => ({ viewport: { width: w, height: w === 360 ? 640 : 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
// find = Reihenfolge der drei Runden „Fehler finden“ (die dritte ist die letzte der Etappe)
const DEV = [['Handy 360', H(360), 'de', ['ok', 'daneben', 'skip']], ['Handy 390', H(390), 'de', ['skip', 'pickF', 'ok']], ['PC EN', { viewport: { width: 1366, height: 768 } }, 'en', ['pick', 'skip', 'ok']]];
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
let bad = 0, checks = 0;

(async () => {
  const t0 = Date.now(); await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const L = new Function('FFJ_DATA', FN.SRC.replace('return{MT_CFG', 'return{PGKOF,MT_CFG'))(FN.FFJ);
  const C = (() => { const s = fs.readFileSync(path.join(__dirname, 'fehler-text.js'), 'utf8'), i = s.indexOf('const C = ['); return new Function('return ' + s.slice(i + 10, s.indexOf('\n];', i) + 2))(); })();
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' }, J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

  await Promise.all(DEV.map(async ([who, opt, lang, find]) => {
    const T = Date.now(), en = lang === 'en', touch = !!opt.hasTouch, errs = [], ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER ' + who + ': ' + m); } };
    const ctx = await browser.newContext(opt), page = await ctx.newPage(); page.setDefaultTimeout(10000);
    try {
      const D = await makeDb();
      const f = async (u, init = {}) => { const url = new URL(u), h = init.headers || {};
        if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''), r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
        const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
        try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } };
      const fn = async (n, uid, body) => { if (n !== 'marathon') return { status: 404, body: {} };
        const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body || {}) }), k => ENV[k], f);
        return { status: r.status, body: await r.json() }; };
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(m.text()); });
      await attach(page, D, new Map(), null, fn);
      await page.addInitScript(() => { localStorage.setItem('waveChecker.guide', '1'); sessionStorage.setItem('waveChecker.intro', '1'); window.NS_TEST = false; window.__why = 0;
        addEventListener('DOMContentLoaded', () => new MutationObserver(() => { if (typeof EWM !== 'undefined' && EWM.on) window.__why += document.querySelectorAll('button.why').length; }).observe(document.body, { childList: true, subtree: true })); });
      await page.goto('http://localhost:' + PORT + '/' + (en ? '?lang=en' : '')); await page.waitForSelector('#view');
      const tap = async sel => { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible' }); await l.evaluate(e => { if (!e.closest('.dock')) e.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(80);
        const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(150); };
      const shot = async n => { if (process.env.SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(process.env.SHOTS, who.replace(' ', '') + '-' + n + '.png') }); } };
      const WK = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;
      const X = i => L.mtGen(WK, i);
      const why = () => page.evaluate(() => { const d = document.querySelectorAll('#view .ewmwhy'), e = d[0]; if (!e) return { n: 0 }; const x = e.querySelector('div').cloneNode(true); x.querySelectorAll('.stufe').forEach(s => s.remove());
        const s = x.textContent.replace(/z\. B\./g, 'zB'), c = e.closest('#fb').cloneNode(true); c.querySelector('.ewmwhy').remove();
        return { n: d.length, open: e.open, titel: e.querySelector('summary').textContent, txt: s, saetze: (s.match(/[.!?](?=\s|$|[A-ZÄÖÜ])/g) || []).length, rest: c.textContent, sicht: e.querySelector('div').checkVisibility ? e.querySelector('div').checkVisibility() : null }; });
      // Runde fertig: Erklärung, Leiste, kein Link, Sperre
      const result = async (i, want, was) => { await page.waitForSelector('#ewmnx'); await page.waitForTimeout(350); const w = await why();
        if (want === null) ok(w.n === 0, was + ': keine Erklärung erwartet');
        else { ok(w.n === 1 && w.open === want, was + ': Erklärung ' + (want ? 'offen' : 'zu') + ' erwartet, ' + JSON.stringify(w));
          ok(w.titel === (en ? 'Short explanation' : 'Kurze Erklärung'), was + ': Titel ' + w.titel); ok(w.saetze >= 1 && w.saetze <= 3, was + ': ' + w.saetze + ' Sätze: ' + w.txt);
          ok(!/Regelwerk|rulebook|Anders gesagt|In other words|Tipp \d|Hint \d/i.test(w.txt + w.rest), was + ': Verweis/„Anders gesagt“: ' + w.txt + w.rest);
          if (en) ok(!/[äöüß„]|\b(Welle|der|die|und|Regel|nicht)\b/.test(w.txt), was + ': deutsch: ' + w.txt);
          if (process.env.DBG) console.log('    ' + who + ' ' + was + ': ' + w.rest + ' || ' + w.txt); }
        const p = await leisteCheck(page, true); ok(!p.length, was + ': Leiste ' + p.join('; '));
        const s = await page.evaluate(() => ({ why: window.__why, frei: [...document.querySelectorAll('#view button,#view textarea,#view input')].filter(b => !b.disabled).map(b => b.textContent), breit: document.documentElement.scrollWidth <= innerWidth + 1 }));
        ok(!s.why, was + ': Regel-Link im Marathon'); ok(!s.frei.length, was + ': nicht gesperrt: ' + s.frei); ok(s.breit, was + ': waagerechtes Scrollen'); return w; };
      const round = i => page.evaluate(i => EWM.s.run.rounds[i], i);
      const weiter = async () => { await tap('#ewmnx'); await page.waitForFunction(() => !document.querySelector('#ewmnx')); };
      const toggle = async was => { const a = (await why()).open; await tap('.ewmwhy summary'); let w = await why(); ok(w.open === !a && (w.sicht === null || w.sicht === !a), was + ': Tipp klappt um');
        await page.focus('.ewmwhy summary'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); w = await why(); ok(w.open === a, was + ': Enter klappt um'); await page.keyboard.press('Space'); await page.waitForTimeout(100);
        ok((await why()).open === !a, was + ': Leertaste klappt um'); const p = await leisteCheck(page, true); ok(!p.length, was + ': „Weiter“ nach dem Umklappen: ' + p.join('; ')); };
      // Runden ohne Oberfläche überspringen (bis Runde i)
      const bis = async i => { await page.evaluate(async i => { ewmHeadOff(); ewmUnlock(); while (EWM.s.run.rounds.length < i || !EWM.s.run.ready) { const r = EWM.s.run; if (!r.ready) { await ewmApi('ready', { stage: r.stage }); continue; }
          const k = r.rounds.length; await ewmApi('open', { i: k }); await ewmApi('try', { i: k, tips: 0, a: MT_LIST[k].m === 'blitz' ? { sels: [] } : { skip: true } }); } ewmShow(); }, i); };
      await page.evaluate(() => marathon()); await tap('#ewmgo'); await tap('#ewmok');

      // ---- Muster erkennen: Musterfrage richtig bzw. falsch, dritter Fehlversuch (mit Tipps), überspringen
      const zOk = i => { for (let z = 0; z < 20; z++) if (L.mtJudge(X(i), { z, sel: X(i).R.piv }).ok) return z; };
      await page.waitForSelector('[data-z]');
      const setR = a => page.evaluate(a => FBREG.set(a), a);
      for (const [i, how] of [[0, 'ok'], [1, 'f3'], [2, 'bonusF'], [3, 'skip'], [4, 'regel']]) { const R = X(i).R; await page.waitForFunction(i => EWM.i === i && document.querySelector('[data-z]') && document.querySelector('#ewmh'), i);
        if (how === 'skip') { await tap('#idk'); await result(i, null, 'Muster erkennen übersprungen'); await weiter(); continue; }
        if (how === 'f3' || how === 'regel') { const kinds = await page.evaluate(() => { const c = []; for (let z = 0; z < ZW.length; z++) { const s = EWM.X.R.piv; if (ZW[z].labels.length === s.length) { const r = recogChk(EWM.X.P, EWM.X.R, z, s); if (r.k) c.push([z, r.k]); } } return c; });
          const g = how === 'regel' && kinds.find(k => k[1] === 'rules'), z = g ? g[0] : zOk(i);
          for (let k = 0; k < 3; k++) { await setR({ z, sel: g ? R.piv.slice() : R.piv.map((v, q) => q === 1 ? v + 7 + k : v) }); await page.evaluate(() => { const c = document.querySelector('#chk'); c.disabled = false; c.click(); }); await page.waitForTimeout(150);
            while (k < 2 && await page.locator('#tip').count()) await page.click('#tip'); }
          await result(i, true, 'Muster erkennen dritter Fehlversuch (' + (g ? 'Regel' : 'Punkt') + ')'); ok((await round(i)).p === 0, 'dritter Fehlversuch: 0 Punkte'); if (i === 1) { await toggle('Muster erkennen'); await shot('recog-f3'); } await weiter(); continue; }
        await setR({ z: zOk(i), sel: R.piv.slice() }); await tap('#chk'); await page.waitForTimeout(200); const b = await page.$$eval('[data-b]', l => l.map(x => x.dataset.b));
        if (b.length) await tap('[data-b="' + (how === 'ok' ? X(i).P.key : b.find(k => k !== X(i).P.key)) + '"]'); await page.waitForSelector('#ewmnx');
        const falsch = await page.evaluate(() => !!document.querySelector('#fb .bad')), w = await why(); await result(i, w.n ? falsch : null, 'Muster erkennen ' + how); if (falsch) ok(w.n === 1, 'falsches Muster ohne Erklärung'); await weiter(); }
      ok(await page.locator('#ewmok').count() === 1, 'nach Etappe 1: Bereit-Seite'); await tap('#ewmok');

      // ---- Fehler finden · Schwer
      for (let j = 0; j < 3; j++) { const i = 5 + j, how = find[j], G = X(i).G, was = 'Fehler finden ' + how + (j === 2 ? ' (letzte Runde)' : '');
        await page.waitForFunction(i => EWM.i === i && document.querySelector('.ffw [data-w]') && document.querySelector('#ewmh'), i); let ans = null;
        if (how === 'skip') await tap('#dk');
        else { let a = null; for (const c of C.filter(c => c.id === G.id)) for (const t of c.ok) for (const w of G.inv) if (!a && L.mtJudge(X(i), { w, txt: t }).ok) a = { w, t };
          if (how === 'ok') ok(!!a, was + ': keine erkannte Antwort für ' + G.id); if (how !== 'ok' || !a) a = { w: G.wv, t: 'Keine Ahnung, irgendwas stimmt nicht' }; ans = a.t;
          await tap('[data-w="' + a.w + '"]'); await page.fill('#fft', a.t); await tap('#go:visible, #fftgo:visible');
          if (how !== 'ok') { await page.waitForSelector('#ffy'); ok(!(await page.locator('.ewmwhy').count()), was + ': Erklärung vor der Auswahl'); 
            if (how === 'daneben') await tap('#ffn'); else { await tap('#ffy'); const o = await page.$$eval('[data-pk]', l => l.map(b => b.dataset.pk)); await tap('[data-pk="' + (how === 'pick' ? G.id : o.find(x => x !== G.id)) + '"]'); } } }
        const zu = how === 'ok' || how === 'pick', w = await result(i, !zu, was), r = await round(i);
        ok(r.p === { ok: 150, pick: 75 }[how] || (!zu && r.p === 0), was + ': Punkte ' + r.p); if (ans) ok(w.rest.includes(ans), was + ': eigene Antwort fehlt'); if (how === 'ok') ok(/Richtig erkannt!|Recognized correctly!|Correct/.test(w.rest), was + ': Überschrift ' + w.rest);
        if (how === 'daneben') ok(/Nicht erkannt/.test(w.rest), was + ': „Nicht erkannt“'); ok(/Die Regel in einfachen Worten:|The rule in simple words:/.test(w.txt) && !/einfachen Worten|simple words|Im Chart:|In the chart:/.test(w.rest), was + ': Texte nur in der Erklärung');
        await shot('find-' + how);
        if (how === 'skip') { // Tipp auf die Erklärung hält das automatische Weiter an
          await tap('.ewmwhy summary'); await tap('.ewmwhy summary'); ok((await why()).open, was + ': wieder offen'); ok(!/Gleich geht es weiter|in a moment/.test(await page.locator('#fb').innerText()), was + ': Hinweis noch da');
          await page.waitForTimeout(5600); ok(await page.evaluate(i => EWM.i === i && !!document.querySelector('#ewmnx'), i), was + ': trotz Aufklappen von selbst weiter'); }
        else { await toggle(was); await shot('find-' + how + '-um'); }
        const s = plain((await D.db.query('select rounds, time_ms from public.marathon_runs')).rows[0]); ok(s.rounds.length === i + 1 && s.rounds.every(x => x.d), was + ': Zeit der nächsten Runde läuft schon beim Ergebnis');
        if (j === 2) ok(/Etappe|stage/i.test(await page.locator('#ewmnx').innerText()), was + ': Knopf zur nächsten Etappe');
        await weiter(); }
      ok(await page.locator('#ewmok').count() === 1, 'nach Etappe 2: Bereit-Seite');

      // ---- Wie geht es weiter? · Leicht
      await bis(9);
      const plan = i => { const x = X(i), ch = {}, pts = []; for (let k = x.cut0 + 1; k < x.P.labels.length; k++) { ch[k] = L.PGKOF[x.R.tree.kids[k - 1].key]; x.R.piv.filter(q => q.lev === 2 && q.w1 === k).sort((a, b) => a.t - b.t).forEach(q => pts.push({ x: q.t, p: q.p })); } return { ch, pts }; };
      for (const [i, how] of [[9, 'ok'], [10, 'f3'], [11, 'skip']]) { await page.waitForFunction(i => EWM.i === i && document.querySelector('#chk') && document.querySelector('#ewmh'), i); await page.waitForTimeout(200);
        if (how === 'skip') { await tap('#idk'); await result(i, null, 'Wie geht es weiter? übersprungen'); break; }
        const A = plan(i); if (how === 'ok') { await setR(A); await tap('#chk'); await result(i, false, 'Wie geht es weiter? ok'); ok((await round(i)).p === 80, 'Wie geht es weiter?: 80');
          await toggle('Wie geht es weiter?'); await tap('#ewmreal'); ok((await why()).open === true, 'Verlauf zeigen: Erklärung bleibt offen'); await shot('progn-ok'); await weiter(); continue; }
        const last = A.pts.length - 1, B = { ch: A.ch, pts: A.pts.map((q, k) => k === last ? { x: q.x, p: A.pts[last - 1].p + (A.pts[last - 1].p - q.p) * .5 } : q) };
        for (let k = 0; k < 3; k++) { await setR(B); await tap('#chk'); while (k < 2 && await page.locator('#tip').count()) await page.click('#tip'); }
        await result(i, true, 'Wie geht es weiter? dritter Fehlversuch'); ok((await round(i)).p === 0, 'dritter Fehlversuch: 0 Punkte'); await shot('progn-f3'); await weiter(); }
      await page.waitForSelector('.ewmfin', { timeout: 9000 }).then(() => ok(true), () => ok(false, 'nach Überspringen ohne Tipp nicht von selbst zum Ergebnis'));

      // ---- außerhalb: Link bei richtiger und falscher Antwort, frisch geladen (die Zuordnung muss der Link selbst laden)
      for (const how of ['ok', 'f']) { await page.goto('http://localhost:' + PORT + '/' + (en ? '?lang=en' : '')); await page.waitForSelector('#view'); await page.evaluate(() => findSub('imp', 'leicht')); await page.waitForSelector('[data-w]');
        const F = await page.evaluate(() => ({ w: FFS.wv, id: FFS.id })); await tap('.ffwb [data-w="' + F.w + '"]'); await page.waitForSelector('[data-r]'); const rs = await page.$$eval('[data-r]', l => l.map(b => b.dataset.r));
        await tap('[data-r="' + (how === 'ok' ? F.id : rs.find(r => r !== F.id)) + '"]'); await tap('#go'); ok(await page.locator('#fb p.' + (how === 'ok' ? 'ok' : 'bad')).count() > 0, 'außerhalb ' + how + ': Ergebnis'); ok(!(await page.locator('.ewmwhy').count()), 'außerhalb: keine „Kurze Erklärung“');
        await tap('#fb button.why'); await page.waitForSelector('.learn .whyhl', { timeout: 6000 }).then(() => ok(true), () => ok(false, 'außerhalb ' + how + ': Link springt nicht zur Regel')); }
      ok(!errs.length, 'Konsole: ' + errs.slice(0, 4).join(' | '));
    } catch (e) { bad++; console.log('  ABBRUCH ' + who + ': ' + (e.stack || e).slice(0, 700)); try { console.log((await page.evaluate(() => document.querySelector('main').innerText)).slice(0, 500)); } catch (_) {} }
    await ctx.close(); console.log(who + ': fertig (' + Math.round((Date.now() - T) / 1000) + ' s)'); }));
  await browser.close(); server.close(); console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)'); process.exit(bad ? 1 : 0);
})();
