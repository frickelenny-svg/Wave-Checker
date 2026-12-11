// Test Nutzungsstatistik und Admin-Seite „Statistik“ (05.12.2026, Lenny). Supabase-Attrappe auf PGlite mit dem echten schema.sql (tests/community/browser.js),
// Realtime Presence nachgebaut (gemeinsame Liste im Test). Teil 1 ohne Browser: stat_ping (Gast, Konto, ohne Anmeldung, ungültige Werte, nur bekannte Zähler,
// Obergrenze), RLS (nur Admin liest, niemand schreibt direkt), Trigger (Konten, Beiträge, Kommentare), Verdichten nach 90 Tagen, Konto löschen.
// Teil 2 mit Browser: Anna (Konto, PC), Ben (Konto, Handy), Gast (iPad) öffnen die App, spielen Runden (auch eine Übungsrunde, die nicht zählt),
// Neuladen schickt nichts doppelt; Lenny (Admin) öffnet die Statistik über Moderation und Rang-Blatt mit echten Tipps: Kacheln, Linie (30/90, Fadenkreuz),
// Balken (7/30), Geräte, Tabelle; Ben sieht nichts davon; Handy ohne waagerechte Scrollleiste; Datenschutz-Absatz; keine Konsolenfehler.
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/statistik.js   (npm i playwright @electric-sql/pglite)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { attach, plain } = require('./community/browser');
const ROOT = path.resolve(__dirname, '..'), PORT = 8841;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const PC = { viewport: { width: 1366, height: 800 } }, HANDY = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, IPAD = { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true };

(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), IMG = new Map(), q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
  const err = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  const reset = () => D.db.exec('delete from public.stat_active; delete from public.stat_count; delete from public.stat_daily');
  // ---------------------------------------------------------------- Teil 1: Datenbank
  try {
    const adm = await D.user(false, 'lenny@x.de'); await D.rpc(adm, 'community_me'); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const kim = await D.user(false, 'kim@x.de'), gast = await D.user(true);
    await reset();
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-ohne-anmeldung', p_typ: 'h', p_hits: { 'r:count': 3, chart: 2, 'r:boese': 4, quatsch: 9, 'r:sub': 'x' } });
    await D.rpc(gast, 'stat_ping', { p_dev: 'dev-gast-0001', p_typ: 't', p_hits: { 'r:count': 999 } });
    await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00001', p_typ: 'p' });
    await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00001', p_typ: 'p' }); // zweimal am Tag: eine Zeile
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); // später angemeldet
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-kim-00002', p_typ: 'h' }); // danach abgemeldet: Konto bleibt
    const A = await q1('select dev, acct, konto, typ from public.stat_active order by dev');
    ok(A.length === 4, 'stat_active Zeilen ' + A.length);
    const by = Object.fromEntries(A.map(r => [r.dev, r]));
    ok(!by['dev-ohne-anmeldung'].konto && by['dev-ohne-anmeldung'].acct === null, 'ohne Anmeldung als Gast');
    ok(!by['dev-gast-0001'].konto && by['dev-gast-0001'].acct === null, 'Gast (anonyme Anmeldung) ohne Konto-ID');
    ok(by['dev-kim-00001'].konto && by['dev-kim-00001'].acct === kim, 'Konto mit ID');
    ok(by['dev-kim-00002'].konto && by['dev-kim-00002'].acct === kim, 'spätere Anmeldung ergänzt das Konto, Abmelden löscht es nicht');
    const C = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C['r:count'] === 203 && C.chart === 2 && !C['r:boese'] && !C.quatsch && !C['r:sub'], 'Zähler (nur bekannte, höchstens 200 je Aufruf) ' + JSON.stringify(C));
    for (const [a, w] of [[{ p_dev: 'x', p_typ: 'h' }, 'bad_dev'], [{ p_dev: 'Großbuchstaben-1', p_typ: 'h' }, 'bad_dev'], [{ p_dev: 'dev-gut-00001', p_typ: 'x' }, 'bad_typ']])
      ok((await err(() => D.rpc(null, 'stat_ping', a))).includes(w), 'ungültig ' + JSON.stringify(a));
    // Lesen und Schreiben direkt
    for (const t of ['stat_active', 'stat_count', 'stat_daily']) {
      ok((await err(() => D.as(null, tx => tx.query('select * from public.' + t)))) !== '', 'anon liest ' + t);
      ok((await D.as(kim, tx => tx.query('select * from public.' + t))).rows.length === 0, 'Konto liest ' + t);
      ok((await err(() => D.as(kim, tx => tx.query('delete from public.' + t)))) !== '', 'Konto löscht ' + t);
    }
    ok((await D.as(adm, tx => tx.query('select * from public.stat_active'))).rows.length === 4, 'Admin liest stat_active');
    ok((await err(() => D.as(kim, tx => tx.query("insert into public.stat_count (day, k, n) values (current_date, 'chart', 99)")))) !== '', 'Konto schreibt stat_count direkt');
    ok((await err(() => D.rpc(kim, 'admin_stats'))).includes('not_admin'), 'Nicht-Admin: admin_stats');
    ok((await err(() => D.rpc(null, 'admin_stats'))) !== '', 'ohne Anmeldung: admin_stats');
    ok((await err(() => D.rpc(kim, 'stat_rollup'))) !== '', 'Konto: stat_rollup');
    let S = plain(await D.rpc(adm, 'admin_stats'));
    ok(S.active.d1.all === 3 && S.active.d1.acct === 1 && S.active.d1.guest === 2, 'aktiv heute (Kim zählt einmal, zwei Gäste) ' + JSON.stringify(S.active.d1));
    ok(S.days.length === 90 && S.days[89].n === 3 && S.days[89].a === 1 && S.days[89].g === 2, 'Tagesreihe ' + JSON.stringify(S.days[89]));
    ok(S.rounds.d7.count === 203 && S.devices.d30.h === 2 && S.devices.d30.t === 1 && S.devices.d30.p === 1, 'Runden/Geräte ' + JSON.stringify([S.rounds, S.devices]));
    // Trigger: neues Konto, Beitrag, Kommentar (nur Anzahl); Gast-Profil zählt nicht als Konto
    await D.rpc(kim, 'community_me'); await D.rpc(kim, 'profile_set_name', { p_name: 'Kim' });
    await D.grpc(gast, 'post', { p_channel: 'all-crypto', p_name: 'Gast_A', p_title: 'Gast-Titel', p_body: 'x', p_kind: 'text' });
    const pid = await D.rpc(kim, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Kims Titel', p_body: 'x', p_kind: 'text' });
    await D.rpc(kim, 'comment_create', { p_post: pid, p_name: '', p_body: 'Kommentar' });
    const C2 = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C2.konto === 1 && C2.post === 2 && C2.comment === 1, 'Trigger ' + JSON.stringify(C2));
    S = plain(await D.rpc(adm, 'admin_stats'));
    ok(S.weeks.length === 12 && S.weeks[0].konto === 1 && S.weeks[0].post === 2 && S.weeks[0].comment === 1 && S.weeks[0].chart === 2, 'Woche ' + JSON.stringify(S.weeks[0]));
    // Verdichten: Einträge älter als 90 Tage → nur Tageszahlen
    await q1("insert into public.stat_active (day, dev, acct, konto, typ) values (public._stat_day() - 95, 'alt-dev-0001', null, false, 'h'), (public._stat_day() - 95, 'alt-dev-0002', $1, true, 'p'), (public._stat_day() - 89, 'alt-dev-0003', null, false, 't')", [kim]);
    S = plain(await D.rpc(adm, 'admin_stats'));
    const old = await q1('select * from public.stat_active where day < public._stat_day() - 90'), dly = await q1('select * from public.stat_daily');
    ok(!old.length && dly.length === 1 && dly[0].users === 2 && dly[0].accts === 1 && dly[0].guests === 1 && dly[0].h === 1 && dly[0].p === 1, 'Verdichten ' + JSON.stringify(dly));
    ok(S.days[0].n === 1, 'Tag vor 89 Tagen noch roh in der Reihe ' + JSON.stringify(S.days[0]));
    // Konto löschen: Konto-ID weg, „war angemeldet“ bleibt
    await D.rpc(kim, 'account_delete');
    const K = await q1("select acct, konto from public.stat_active where dev = 'dev-kim-00001'");
    ok(K.length === 1 && K[0].acct === null && K[0].konto, 'Konto gelöscht ' + JSON.stringify(K));
    await reset();
  } catch (e) { fail('Abbruch Teil 1: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }

  // ---------------------------------------------------------------- Teil 2: Browser
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const errs = [], log = [], PRES = new Set();
  const mk = async (opt, who) => { const ctx = await browser.newContext(opt), page = await ctx.newPage();
    page.on('pageerror', e => errs.push(who + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/fake\.storage|favicon/.test(m.text())) errs.push(who + ': ' + m.text()); });
    const byMail = await attach(page, D, IMG, log);
    await page.exposeFunction('__nsPres', (op, k) => { if (op === 'track') PRES.add(k); return [...PRES]; });
    await page.addInitScript(() => { window.NS_TEST = 1; if (!sessionStorage.getItem('st')) { sessionStorage.setItem('st', '1'); localStorage.setItem('waveChecker.guide', '1'); } sessionStorage.setItem('waveChecker.intro', '1');
      // Realtime Presence nachgebaut: track meldet den Schlüssel im Test an, presenceState liefert alle (alle 300 ms abgeglichen)
      const sb = window.CM_FAKE_SB; let st = {}; sb.channel = (name, o) => { const key = o.config.presence.key, cb = [];
        const pull = async () => { const L = await window.__nsPres('list'); const n = {}; L.forEach(k => n[k] = [{}]); if (JSON.stringify(n) !== JSON.stringify(st)) { st = n; cb.forEach(f => f()); } };
        return { on: (t, f, g) => { cb.push(g); return this; }, subscribe: f => { setTimeout(() => f('SUBSCRIBED'), 20); setInterval(pull, 300); },
          track: async () => { await window.__nsPres('track', key); pull(); }, presenceState: () => st }; }; });
    await page.goto('http://localhost:' + PORT + '/'); await page.waitForSelector('#view');
    return { ctx, page, byMail, touch: !!opt.hasTouch, who }; };
  const tap = async (d, sel) => { const l = d.page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); const b = await l.boundingBox(); if (!b) throw new Error('nicht sichtbar: ' + sel);
    const x = b.x + b.width / 2, y = b.y + b.height / 2; if (d.touch) await d.page.touchscreen.tap(x, y); else await d.page.mouse.click(x, y); await d.page.waitForTimeout(250); };
  const rows = () => q1('select dev, acct, konto, typ from public.stat_active');
  const wait = async (f, ms = 6000) => { const e = Date.now() + ms; while (Date.now() < e) { if (await f()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
  try {
    log.length = 0;
    // Gast auf dem iPad: „aktiv“ ohne Konto, Runden in drei Modi, Übungsrunde zählt nicht
    const G = await mk(IPAD, 'Gast');
    ok(await wait(async () => (await rows()).length === 1), 'Gast: kein aktiv-Eintrag nach dem Laden');
    let R = await rows(); ok(R[0] && R[0].typ === 't' && !R[0].konto && /^[a-z0-9-]{8,40}$/.test(R[0].dev), 'Gast-Zeile ' + JSON.stringify(R[0]));
    const gdev = await G.page.evaluate(() => localStorage.getItem('waveChecker.statDev')); ok(gdev === (R[0] || {}).dev, 'Geräte-Kennung im localStorage');
    await G.page.evaluate(() => { count(PAT.imp); count(PAT.dz); sub('imp'); recogNormal(); });
    await G.page.evaluate(() => { document.body.classList.add('tut-on'); count(PAT.imp); document.body.classList.remove('tut-on'); });
    ok(await G.page.evaluate(() => JSON.stringify(nsQ())) === JSON.stringify({ 'r:count': 2, 'r:sub': 1, 'r:recog': 1 }), 'Gast: gesammelte Zähler ' + await G.page.evaluate(() => JSON.stringify(nsQ())));
    await G.page.evaluate(() => nsSend());
    let C = Object.fromEntries((await q1('select k, n from public.stat_count')).map(r => [r.k, r.n]));
    ok(C['r:count'] === 2 && C['r:sub'] === 1 && C['r:recog'] === 1, 'Gast: Zähler in der Datenbank ' + JSON.stringify(C));
    ok(await G.page.evaluate(() => !localStorage.getItem('waveChecker.statQ')), 'Gast: Sammelliste nach dem Senden leer');
    // Neuladen: kein zweiter aktiv-Aufruf am selben Tag
    const n0 = log.filter(x => x.n === 'stat_ping').length; await G.page.reload(); await G.page.waitForSelector('#view'); await G.page.waitForTimeout(2200);
    ok(log.filter(x => x.n === 'stat_ping').length === n0 && (await rows()).length === 1, 'Neuladen schickt erneut');
    // Anna (PC) und Ben (Handy) melden sich an: Zeile mit Konto
    const A = await mk(PC, 'Anna'); await A.page.waitForTimeout(1800); const anna = await A.page.evaluate(() => CM_FAKE_SB.__login('anna@x.de')); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' });
    await A.page.evaluate(() => community()); await A.page.waitForSelector('.cmchats', { timeout: 8000 });
    ok(await wait(async () => (await rows()).some(r => r.acct === anna && r.typ === 'p' && r.konto)), 'Anna: Konto-Zeile fehlt ' + JSON.stringify(await rows()));
    const B = await mk(HANDY, 'Ben'); const ben = await B.page.evaluate(() => CM_FAKE_SB.__login('ben@x.de')); await D.rpc(ben, 'handle_set', { p_handle: 'Ben_EW' });
    await B.page.reload(); await B.page.waitForSelector('#view');
    ok(await wait(async () => (await rows()).some(r => r.acct === ben && r.typ === 'h' && r.konto)), 'Ben: Konto-Zeile (Handy) fehlt');
    await B.page.evaluate(() => { daily(); quizStart && 0; }); await B.page.evaluate(() => nsHit('chart')); await B.page.evaluate(() => nsSend());
    await A.page.evaluate(() => { find && 0; }); await A.page.evaluate(() => { pick('find'); });
    await D.rpc(anna, 'profile_set_name', { p_name: 'Anna' }); await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Annas Beitrag', p_body: 'x', p_kind: 'text' });
    // Lenny (Admin, PC): Moderation → Statistik mit echten Tipps
    const L = await mk(PC, 'Lenny'); const len = await L.page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await D.rpc(len, 'handle_set', { p_handle: 'Lenny_EW' });
    await q1('update public.profiles set is_admin = true where id = $1', [len]);
    // Marathon-Zähler (11.12.2026): Gast komplett (900 Punkte), Anna nach Etappe 2 vorzeitig (300), Lenny als Admin komplett (zählt nicht), dazu eine Vorwoche
    const MW = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week, mg = await D.user(true);
    const mrun = async (uid, guest, steps) => { const r = plain(await D.rpc('service', 'mt_srv_start', { p_uid: uid, p_week: MW, p_guest: guest }));
      for (const [st, state, pts] of steps) await D.rpc('service', 'mt_srv_save', { p_id: r.id, p_stage: st, p_ready: false, p_rounds: [], p_state: state, p_points: pts, p_time: 1000 }); };
    await mrun(mg, true, [[1, 'run', 400], [2, 'run', 600], [3, 'run', 700], [4, 'done', 900]]);
    await mrun(anna, false, [[1, 'run', 200], [2, 'run', 300], [2, 'quit', 300]]);
    await mrun(len, false, [[4, 'done', 1300]]);
    await q1("insert into public.marathon_stats (week, guest, k, n, pts) values ('2026-W01', true, 'start', 5, 0), ('2026-W01', true, 'done', 2, 1000), ('2026-W01', false, 'start', 3, 0), ('2026-W01', false, 'quit', 1, 50)");
    await L.page.evaluate(() => community()); await L.page.waitForSelector('.cmadm', { timeout: 8000 }); await tap(L, 'button.cmadm');
    await L.page.waitForSelector('button.nsgo', { timeout: 8000 }); await tap(L, 'button.nsgo');
    await L.page.waitForSelector('.nstiles', { timeout: 8000 });
    ok(await wait(() => L.page.evaluate(() => document.querySelector('#nson').textContent === '4'), 4000), 'Gerade online: ' + await L.page.evaluate(() => document.querySelector('#nson').textContent) + ' statt 4');
    const tiles = await L.page.evaluate(() => [...document.querySelectorAll('.nstile')].map(t => [t.querySelector('.nstl').textContent, t.querySelector('.nstn').textContent, t.querySelector('.nsts').textContent]));
    const T = Object.fromEntries(tiles.map(t => [t[0], t[1] + ' | ' + t[2]]));
    ok(T['Aktiv heute'] === '4 | 3 angemeldet · 1 Gast' && T['Aktiv 7 Tage'] === '4 | 3 angemeldet · 1 Gast' && T['Aktiv 30 Tage'] === '4 | 3 angemeldet · 1 Gast', 'Kacheln ' + JSON.stringify(T));
    // Bereich „Marathon diese Woche“: Gast und Anna richtig, Lennys Admin-Lauf nicht
    await L.page.waitForSelector('#nsmt table', { timeout: 8000 });
    const MT = await L.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#nsmt tr[data-mt]')].map(r => [r.dataset.mt, r.querySelector('[data-g]').textContent + '/' + r.querySelector('[data-a]').textContent])));
    ok(JSON.stringify(MT) === JSON.stringify({ start: '1/1', e1: '1/1', e2: '1/1', e3: '1/0', e4: '1/0', done: '1/0', quit: '0/1', claim: '0/–', avg: '900/300' }), 'Marathon diese Woche ' + JSON.stringify(MT));
    const MV = await L.page.evaluate(() => [...document.querySelectorAll('#nsmt .nsmtw tbody tr')].map(r => r.dataset.w + ':' + r.dataset.s + ':' + [...r.querySelectorAll('td[data-k]')].map(x => x.textContent).join(',')));
    ok(JSON.stringify(MV) === JSON.stringify(['2026-W01:g:5,0,0,0,0,2,0,0,500', '2026-W01:a:3,0,0,0,0,0,1,–,50']), 'Marathon Vorwochen ' + JSON.stringify(MV));
    ok(await L.page.evaluate(() => /KW 1/.test(document.querySelector('#nsmt .nsmtw').innerText) && /Marathon diese Woche/.test(document.querySelector('#nsmt').innerText)), 'Marathon: Überschrift/KW');
    const bars = await L.page.evaluate(() => [...document.querySelectorAll('.nsbar')].map(b => [b.querySelector('.nsbl').textContent, b.querySelector('.nsbv').textContent]));
    const BR = Object.fromEntries(bars.slice(0, 8)), DV = Object.fromEntries(bars.slice(8));
    ok(BR['Chart durchzählen'] === '2' && BR['Subwellen zählen'] === '1' && BR['Muster erkennen'] === '1' && BR['Fehler finden'] === '0' && BR['Tagesaufgabe'] === '1', 'Runden je Modus ' + JSON.stringify(BR));
    ok(DV.Handy === '25 %' && DV.Tablet === '25 %' && DV.PC === '50 %', 'Geräte ' + JSON.stringify(DV));
    // neue Konten: Anna und Ben (Lennys Konto gibt es schon aus Teil 1), Beiträge: Annas, geprüfte Charts: Bens
    const wk = await L.page.evaluate(() => [...document.querySelectorAll('.nstab tbody tr')][0].innerText.split('\t').map(s => s.trim()));
    ok(wk.length === 6 && wk[1] === '2' && wk[2] === '1' && wk[5] === '1', 'Woche ' + JSON.stringify(wk));
    // Linie: 30 → 90 Tage, Fadenkreuz mit Wert
    const segs = () => L.page.evaluate(() => (document.querySelector('.nsln').getAttribute('d').match(/[ML]/g) || []).length);
    ok(await segs() === 30, '30 Tage: ' + await segs() + ' Punkte');
    await tap(L, '.nsseg button:nth-child(2)'); ok(await segs() === 90, '90 Tage: ' + await segs() + ' Punkte');
    ok(await L.page.evaluate(() => document.querySelector('.nsseg button:nth-child(2)').getAttribute('aria-pressed') === 'true'), '90 Tage nicht markiert');
    const sb = await L.page.locator('.nsline svg').boundingBox(); await L.page.mouse.move(sb.x + sb.width - 12, sb.y + sb.height / 2); await L.page.waitForTimeout(100);
    const tip = await L.page.evaluate(() => { const t = document.querySelector('#nstip'); return t.hidden ? '' : t.innerText; });
    ok(/4 aktiv/.test(tip) && /3 angemeldet · 1 Gast/.test(tip), 'Fadenkreuz am heutigen Tag: ' + JSON.stringify(tip));
    // 7 → 30 Tage bei Runden
    await L.page.evaluate(() => { NSS.d.rounds.d30.count = 7; }); await tap(L, 'section:nth-of-type(2) .nsseg button:nth-child(2)');
    ok(await L.page.evaluate(() => [...document.querySelectorAll('.nsbar')].find(b => b.querySelector('.nsbl').textContent === 'Chart durchzählen').querySelector('.nsbv').textContent) === '7', 'Umschalten 30 Tage bei Runden');
    // Zurück-Pille → Moderation; Rang-Blatt → Statistik
    await tap(L, '.cmtop .bk'); ok(await L.page.evaluate(() => CMS.v === 'admin'), '← Moderation');
    await tap(L, '#rkb'); await L.page.waitForSelector('#rkst', { timeout: 4000 }).catch(() => {});
    ok(await L.page.evaluate(() => !!document.querySelector('#rkst')), 'Rang-Blatt: Statistik fehlt beim Admin');
    if (await L.page.evaluate(() => !!document.querySelector('#rkst'))) { await tap(L, '#rkst'); await L.page.waitForSelector('.nstiles', { timeout: 8000 }).catch(() => {}); }
    ok(await L.page.evaluate(() => CMS.v === 'stats' && !!document.querySelector('.nstiles')), 'Rang-Blatt öffnet die Statistik nicht');
    ok(await L.page.evaluate(() => getComputedStyle(document.querySelector('#back')).display === 'none' || document.querySelector('#back').hidden), 'Kopfzeile zeigt zusätzlich „← Zurück“');
    // Admin am Handy: zwei Spalten, keine waagerechte Scrollleiste
    const LH = await mk(HANDY, 'Lenny Handy'); await LH.page.evaluate(() => CM_FAKE_SB.__login('lenny@x.de')); await LH.page.evaluate(() => statistik()); await LH.page.waitForSelector('.nstiles', { timeout: 8000 });
    const lay = await LH.page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, cols: getComputedStyle(document.querySelector('.nstiles')).gridTemplateColumns.split(' ').length,
      small: [...document.querySelectorAll('.nsseg button')].filter(b => b.getBoundingClientRect().height < 40).length }));
    ok(lay.sw <= lay.w && lay.cols === 2 && !lay.small, 'Handy-Layout ' + JSON.stringify(lay));
    if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); // Bildschirmfotos hell und dunkel
      for (const [d, n] of [[L, 'pc'], [LH, 'handy']]) for (const c of ['light', 'dark']) { await d.page.emulateMedia({ colorScheme: c }); await d.page.screenshot({ path: path.join(process.env.SHOTS, 'statistik-' + n + '-' + c + '.png'), fullPage: true }); }
      await L.page.emulateMedia({ colorScheme: 'light' }); }
    // Ben (kein Admin): kein Knopf, kein Eintrag im Rang-Blatt, keine Daten
    await B.page.evaluate(() => community()); await B.page.waitForSelector('.cmchats', { timeout: 8000 });
    ok(await B.page.evaluate(() => !document.querySelector('.cmadm')), 'Ben sieht Moderation');
    await tap(B, '#rkb'); await B.page.waitForTimeout(300); ok(await B.page.evaluate(() => !document.querySelector('#rkst')), 'Ben sieht Statistik im Rang-Blatt');
    await B.page.evaluate(() => rkClose()); await B.page.evaluate(() => statistik()); await B.page.waitForTimeout(600);
    ok(await B.page.evaluate(() => !document.querySelector('.nstiles') && /nur für den Admin/.test(document.querySelector('.cmerr') ? document.querySelector('.cmerr').textContent : '')), 'Ben: Statistik-Seite zeigt Daten');
    ok(!log.some(x => x.n === 'admin_stats' && x.uid === ben), 'Ben ruft admin_stats auf');
    ok((await err(() => D.rpc(ben, 'admin_marathon_stats', {}))).includes('not_admin'), 'Ben liest die Marathon-Zähler');
    // Datenschutzerklärung Abschnitt 4
    await G.page.evaluate(() => recht('datenschutz'));
    const ds = await G.page.evaluate(() => document.querySelector('#view').innerText);
    ok(/EW-Marathon[\s\S]*zähle ich ohne Personenbezug je Kalenderwoche[\s\S]*getrennt nach Gast und Konto[\s\S]*keine IP-Adresse/.test(ds), 'Datenschutz: Absatz zu den Marathon-Zählern fehlt');
    ok(/4\.?\s*Speicherung auf deinem Gerät[\s\S]*anonyme Nutzungsstatistik[\s\S]*Art\. 6 Abs\. 1 lit\. f DSGVO \(Verbesserung der App\)[\s\S]*5\.?\s*„Eigenen Chart prüfen“/.test(ds), 'Datenschutz-Absatz nicht in Abschnitt 4');
    // Hook in „Eigenen Chart prüfen“: Prüfen zählt (Quelltext)
    ok(/frVerify=\(\)=>\{if\(IMG\)\{nsHit\('chart'\)/.test(fs.readFileSync(path.join(ROOT, 'js/modi/prognose.js'), 'utf8')), 'Zähler beim Prüfen eigener Charts fehlt');
    ok(!errs.length, 'Fehler in der Konsole: ' + errs.join(' | '));
    for (const d of [G, A, B, L, LH]) await d.ctx.close();
  } catch (e) { fail('Abbruch Teil 2: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alle ' + checks + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(bad ? 1 : 0);
})();
