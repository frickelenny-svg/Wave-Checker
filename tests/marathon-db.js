// Test „EW-Marathon“ ohne Browser (09.12.2026, Lenny): supabase/schema.sql in PGlite (wie tests/community-db.js) und die echte Edge Function
// supabase/functions/marathon/index.ts (Node streicht die Typen) mit der gebündelten App-Logik (unten in index.ts).
// Prüft: Bündel aktuell, Woche/Seed (gleiche Runden für alle, neue Woche = neue Runden), Gast und Konto ganz durch, Punkte (Tipps, Fehlversuche,
// „Das meinte ich“ + Auswahl richtig/falsch, Blitz), Reihenfolge (Etappe erst nach „bereit“, keine Runde überspringen), zweiter Versuch verhindert,
// Neuladen mitten in Etappe 2 (angefangene Runde falsch, weiter an derselben Stelle), bewusst beenden, Gast trägt sich nach der Anmeldung ein
// (erstes Ergebnis zählt), manipulierte Punkte und direkte Schreibzugriffe abgelehnt, Rangliste (Platz, Gleichstand nach Zeit, Teilnehmer),
// Wochenwechsel (marathon_shift), Archiv, Abzeichen, keine Lösung in der Antwort vor dem Auflösen.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/marathon-db.js   (npm i @electric-sql/pglite)
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { makeDb } = require('./community/pg');
const { plain } = { plain: v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x)) };
const ROOT = path.join(__dirname, '..');

(async () => {
  const t0 = Date.now(); let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const rej = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler)'); } catch (e) { ok(!code || String(e.message).includes(code), m + ': ' + e.message); } };

  // ---- 0) Bündel aktuell
  const { aktuell } = require('../tools/marathon-logik');
  ok(aktuell(), 'Bündel in supabase/functions/marathon/index.ts ist nicht aktuell: node tools/marathon-logik.js');

  const D = await makeDb(), q = async (s, a) => plain((await D.db.query(s, a || [])).rows);
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/marathon/index.ts')).href);
  const { SRC, FFJ } = FN; // Bündel steht in index.ts
  const L = new Function('FFJ_DATA', SRC.replace('return{MT_CFG', 'return{PGKOF,MT_CFG'))(FFJ); // Testinstanz mit Zugriff auf PGKOF
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test' };
  const J = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
  let rpcLog = [];
  const f = async (u, init = {}) => {
    const url = new URL(u), h = init.headers || {};
    if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, {}); }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
    if (h.apikey !== 'sb_secret_test') return J(401, { message: 'no key' });
    rpcLog.push(m[1]);
    try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); }
  };
  let CLK = Date.now();
  const call = async (uid, body) => { const r = await FN.handle(new Request('https://fn.test/marathon', { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}) }, body: JSON.stringify(body) }), k => ENV[k], f, { now: () => CLK });
    return { status: r.status, body: await r.json() }; };
  const acct = async (mail, handle) => { const id = await D.user(false, mail); await D.rpc(id, 'handle_set', { p_handle: handle }); return id; };

  // Fälle mit sicher erkannten Antworten aus tests/fehler-text.js (Freitext „Fehler finden“)
  const ftSrc = fs.readFileSync(path.join(__dirname, 'fehler-text.js'), 'utf8'), cs = ftSrc.indexOf('const C = [');
  const C = new Function('return ' + ftSrc.slice(cs + 10, ftSrc.indexOf('\n];', cs) + 2))();
  // richtige Antwort je Runde
  const truth = (wk, i) => { const X = L.mtGen(wk, i);
    if (X.m === 'recog') { for (let z = 0; z < 20; z++) if (L.mtJudge(X, { z, sel: X.R.piv }).ok) return { z, sel: X.R.piv }; return null; }
    if (X.m === 'blitz') return { sels: X.q0.slice() }; // ganzer Durchgang, alle richtig (ohne Fehler keine Wiederholungen)
    if (X.m === 'progn') { const ch = {}, pts = [];
      for (let k = X.cut0 + 1; k < X.P.labels.length; k++) { ch[k] = L.PGKOF[X.R.tree.kids[k - 1].key]; X.R.piv.filter(q => q.lev === 2 && q.w1 === k).sort((a, b) => a.t - b.t).forEach(q => pts.push({ x: q.t, p: q.p })); }
      return { ch, pts }; }
    if (X.m === 'find') { for (const c of C.filter(c => c.id === X.G.id)) for (const t of c.ok) for (const w of X.G.inv) if (L.mtJudge(X, { w, txt: t }).ok) return { w, txt: t };
      return null; } };
  const WK = (await D.rpc('service', 'mt_srv_get', { p_uid: null })).week;
  ok(WK === L.mtWeek(Date.now()).id, 'Woche in SQL und JS gleich: ' + WK + ' / ' + L.mtWeek(Date.now()).id);

  // ---- 1) Woche und Seed
  ok(JSON.stringify(L.mtGen(WK, 0).R.pr) === JSON.stringify(new Function('FFJ_DATA', SRC)(FFJ).mtGen(WK, 0).R.pr), 'gleiche Woche, gleiche Runde, gleicher Chart');
  const nx = L.mtWeekAdd(L.mtWeek(Date.now()), 1).id;
  ok(nx !== WK && JSON.stringify(L.mtGen(nx, 0).R.pr) !== JSON.stringify(L.mtGen(WK, 0).R.pr), 'neue Woche, neuer Chart');
  ok(L.mtWeek(Date.UTC(2026, 11, 6, 22, 59)).id === '2026-W49' && L.mtWeek(Date.UTC(2026, 11, 6, 23, 0)).id === '2026-W50', 'Wechsel Montag 0 Uhr deutscher Zeit');
  ok(L.mtWeek(Date.UTC(2026, 2, 29, 12)).end - L.mtWeek(Date.UTC(2026, 2, 29, 12)).start === 7 * 864e5 - 36e5, 'Zeitumstellung: Woche 1 h kürzer');
  for (const s of [0, 1, 2, 3]) { const ks = L.MT_LIST.filter(x => x.s === s).map(x => L.mtGen(WK, x.i).key); ok(new Set(ks).size === ks.length, 'Etappe ' + (s + 1) + ': jedes Muster einmal ' + ks); }
  const T = L.MT_LIST.map(x => truth(WK, x.i));
  ok(T.every((a, i) => a || L.MT_LIST[i].m === 'find'), 'richtige Antworten gefunden');

  // Blitz-Durchgang mit Fehlern: jede vierte Antwort falsch (ein angebotenes Muster, das nicht passt); Folge mit Wiederholungen wie im Browser nachspielen
  const bzMixed = X => { const q = L.mtBzQ(X), forced = new Set(), sels = []; let n = 0;
    for (let j = 0; j < L.MT_CFG.blitzN; j++) { const Ch = L.mtBzChart(X, j, q[j]), bad = j % 4 === 0 && Ch.ans.find(k => k !== Ch.key && L.misfit(L.PAT[k], Ch.R));
      if (bad) { sels.push(bad); L.bzAgain(q, forced, j, Ch.key, L.mtRng(X.seed + ' Wiederholung ' + j), L.MT_CFG.blitzN); } else { sels.push(Ch.key); n++; } }
    return { sels, n }; };
  // Lauf ganz durchspielen; plan[i] = 'ok' | 'tip1' | 'fail1' | 'f' (3× falsch) | 'meinte' | 'meinteF' | 'skip' | 'bonusF' (Muster erkennen: Musterfrage falsch)
  // | 'mix' (Blitz: jede vierte Antwort falsch) | 'idk' (Wie geht es weiter?: „Ich weiß nicht“, seit 11.12.2026). Muster erkennen: nach der Zählung „Welches Muster genau?“ (a.b), richtig = generiertes Muster
  const play = async (uid, plan, opt = {}) => {
    const out = { pts: [] };
    for (const x of L.MT_LIST) {
      if (opt.stopAt === x.i) return out;
      if (x.j === 0) { const r = await call(uid, { action: 'ready', stage: x.s }); ok(r.status === 200 && r.body.run.ready, 'bereit ' + x.s + ': ' + JSON.stringify(r.body).slice(0, 200)); }
      let r = await call(uid, { action: 'open', i: x.i }); ok(r.status === 200, 'Runde ' + x.i + ' öffnen: ' + r.status + ' ' + JSON.stringify(r.body.error));
      CLK += 10000 + x.i * 1000 + (opt.slow || 0);
      const p = plan[x.i] || 'ok', A = T[x.i], X = L.mtGen(WK, x.i);
      const wrong = x.m === 'recog' ? { z: A.z, sel: A.sel.map((v, k) => k === 2 ? v + 9 : v) } : x.m === 'blitz' ? { sels: [] }
        : x.m === 'progn' ? { ch: A.ch, pts: A.pts.slice().reverse() } : null;
      if (x.m === 'find') {
        if (p === 'skip') r = await call(uid, { action: 'try', i: x.i, a: { skip: true } });
        else if (p === 'ok' && A) r = await call(uid, { action: 'try', i: x.i, a: A });
        else { r = await call(uid, { action: 'try', i: x.i, a: { w: X.G.wv, txt: 'keine Ahnung was hier los ist' } });
          ok(r.body.verdict && r.body.verdict.ask && r.body.verdict.opts.length === 3 && r.body.verdict.opts.includes(X.G.id) && !r.body.verdict.done, 'nicht erkannt: drei Regeln zur Auswahl');
          const js = JSON.stringify(r.body); ok(!('id' in r.body.verdict) && !js.includes('"rule"') && !js.includes('Gesucht') && !js.includes('Im Chart'), 'keine Lösung vor der Auswahl: ' + js.slice(0, 300));
          r = await call(uid, { action: 'try', i: x.i, a: { pick: p === 'meinteF' ? r.body.verdict.opts.find(o => o !== X.G.id) : X.G.id } }); }
      } else {
        if (p === 'idk' || p === 'skip') r = await call(uid, { action: 'try', i: x.i, a: { skip: true } });
        else         if (p === 'tip1') r = await call(uid, { action: 'try', i: x.i, a: A, tips: 1 });
        else if (p === 'fail1') { r = await call(uid, { action: 'try', i: x.i, a: wrong }); ok(r.body.verdict && !r.body.verdict.ok && !r.body.verdict.done, 'Fehlversuch zählt, Runde läuft weiter'); r = await call(uid, { action: 'try', i: x.i, a: A }); }
        else if (p === 'f') { for (let k = 0; k < (x.m === 'blitz' ? 1 : 3); k++) r = await call(uid, { action: 'try', i: x.i, a: wrong }); }
        else if (p === 'mix') { const M = bzMixed(X); out.bzn = M.n; r = await call(uid, { action: 'try', i: x.i, a: { sels: M.sels } }); ok(r.body.verdict && r.body.verdict.n === M.n, 'Blitz mit Fehlern: ' + M.n + ' richtig, Server ' + (r.body.verdict && r.body.verdict.n)); }
        else r = await call(uid, { action: 'try', i: x.i, a: A, points: 99999, p: 99999 }); // Punkte im Körper werden nicht beachtet
        if (x.m === 'recog' && r.body.verdict && r.body.verdict.ok && !r.body.verdict.done) { // Musterfrage
          ok(r.body.verdict.bonus === true && !JSON.stringify(r.body).includes(X.P.key + '"'), 'Musterfrage offen, ohne Lösung');
          r = await call(uid, { action: 'try', i: x.i, a: { b: p === 'bonusF' ? ['imp', 'zig', 'fr', 'fe', 'fru', 'dl', 'db', 'de', 'trk', 'tre'].find(k => !L.mtJudge(X, { ...A, b: k }).ok && L.PAT[k].labels.length === X.P.labels.length) : X.P.key } }); }
      }
      ok(r.status === 200 && r.body.verdict && r.body.verdict.done, 'Runde ' + x.i + ' (' + x.m + ', ' + p + ') fertig: ' + JSON.stringify(r.body).slice(0, 300));
      out.pts.push(r.body.verdict ? r.body.verdict.p : null); out.last = r.body;
    }
    return out;
  };
  const exp = { ok: { recog: 100, find: 150, blitz: 200, progn: 80 } };
  const FINDOK = L.MT_LIST.filter(x => x.m === 'find').map(x => !!T[x.i]);

  // ---- 2) Gast ganz durch, alle richtig (Fehler finden: erkannt bzw. „Das meinte ich“ + richtig)
  const gast = await D.user(true);
  let r = await call(gast, { action: 'state', resume: true });
  ok(r.status === 200 && r.body.week === WK && r.body.run === null && r.body.guest === true && r.body.end > Date.now(), 'Stand ohne Lauf: ' + JSON.stringify(r.body).slice(0, 200));
  r = await call(null, { action: 'state' }); ok(r.status === 401, 'ohne Anmeldung abgelehnt');
  r = await call(gast, { action: 'open', i: 0 }); ok(r.status === 409, 'ohne Start keine Runde');
  r = await call(gast, { action: 'start' }); ok(r.status === 200 && r.body.run.state === 'run' && r.body.run.stage === 0 && !r.body.run.ready, 'Gast startet');
  r = await call(gast, { action: 'open', i: 0 }); ok(r.status === 409 && r.body.error === 'mt_order', 'erst nach „bereit“');
  r = await call(gast, { action: 'ready', stage: 1 }); ok(r.status === 409, 'falsche Etappe');
  let g1 = await play(gast, {});
  const sumG = g1.pts.reduce((a, b) => a + b, 0), expG = L.MT_LIST.reduce((a, x, k) => a + (x.m === 'find' && !FINDOK[x.j] ? 75 : exp.ok[x.m]), 0);
  ok(sumG === expG && g1.last.run.points === expG && g1.last.run.state === 'done', 'Gast: Punkte ' + sumG + ' erwartet ' + expG);
  ok(g1.last.run.claim && /^[0-9a-f-]{36}$/.test(g1.last.run.claim), 'Gast bekommt Schlüssel zum Eintragen');
  ok(g1.last.run.time >= 12 * 10000, 'Zeit vom Server: ' + g1.last.run.time);
  ok((await q('select count(*)::int n from marathon_results'))[0].n === 0, 'Gast nicht in der Rangliste');
  r = await call(gast, { action: 'start' }); ok(r.status === 409 && r.body.error === 'mt_used', 'Gast: zweiter Versuch derselben Woche verhindert');
  r = await call(gast, { action: 'try', i: 11, a: T[11] }); ok(r.status === 409, 'nach dem Ende keine Antworten mehr');

  // ---- 3) Konto ganz durch mit Tipps, Fehlversuchen, falscher Auswahl, Blitz falsch
  const anna = await acct('anna@x.de', 'Anna_W'), ben = await acct('ben@x.de', 'WaveHunter'), cara = await acct('cara@x.de', 'Cara'), dirk = await acct('dirk@x.de', 'Dirk');
  r = await call(anna, { action: 'start' }); ok(r.status === 200 && r.body.run.guest === false, 'Konto startet');
  const planA = { 0: 'tip1', 1: 'fail1', 2: 'f', 3: 'bonusF', 4: 'skip', 5: 'meinte', 6: 'meinteF', 7: 'skip', 8: 'mix', 9: 'tip1', 10: 'fail1', 11: 'idk' };
  const a1 = await play(anna, planA);
  // Muster erkennen (20 − 6 je Tipp − 4 nach Fehlversuch + 10 Musterfrage) / 30 × 100; Blitz 200 × richtige / MT_CFG.blitzN (seit 11.12.2026 10 Charts, 20 Punkte je richtigem); Runde 11 „Ich weiß nicht“ = 0
  const NB = L.MT_CFG.blitzN, expA = [80, 87, 0, 67, 0, 75, 0, 0, Math.round(200 * a1.bzn / NB), 56, 64, 0], sumA = expA.reduce((a, b) => a + b, 0);
  ok(NB === 10 && a1.bzn > NB / 2 && a1.bzn < NB, 'Blitz mit Fehlern: ' + a1.bzn + ' von ' + NB);
  { const X8 = L.mtGen(WK, 8); ok(!L.mtJudge(X8, { sels: X8.q0.slice(0, NB - 1) }).ok && L.mtJudge(X8, { sels: X8.q0 }).n === NB && X8.q0.length === NB && L.mtPts('blitz', { ok: true, n: 1 }) === 20, 'Blitz: unvollständiger Durchgang zählt nicht, vollständig ' + NB + ' von ' + NB + ', 20 Punkte je richtigem Chart'); }
  ok(JSON.stringify(a1.pts) === JSON.stringify(expA), 'Konto: Punkte je Runde ' + a1.pts + ' erwartet ' + expA);
  { const sa = (await call(anna, { action: 'state' })).body; ok(sa.run && [4, 7, 11].every(i => sa.run.rounds[i].r === 'f' && sa.run.rounds[i].p === 0), 'Überspringen (Muster erkennen, Fehler finden, Wie geht es weiter?): Runde falsch, 0 Punkte'); } // seit 14.12.2026
  let B = await D.rpc(anna, 'marathon_board', {});
  ok(B.n === 1 && B.rows[0].name === '@Anna_W' && B.rows[0].points === sumA && B.me && B.me.place === 1 && B.live === true, 'Rangliste mit @Name: ' + JSON.stringify(B));
  r = await call(anna, { action: 'start' }); ok(r.status === 409, 'Konto: zweiter Versuch verhindert');

  // ---- 4) zwei Konten, dieselben Charts: gleiche Antwort, gleiches Urteil; Gleichstand → kürzere Zeit vorne
  await call(ben, { action: 'start' }); CLK = Date.now();
  const b1 = await play(ben, planA, { slow: 700 });
  ok(JSON.stringify(b1.pts) === JSON.stringify(expA), 'zweites Konto: dieselben Urteile');
  B = await D.rpc(null, 'marathon_board', {});
  const ta = B.rows.find(x => x.name === '@Anna_W').time, tb = B.rows.find(x => x.name === '@WaveHunter').time;
  ok(B.n === 2 && B.rows[0].points === B.rows[1].points && B.rows[0].time <= B.rows[1].time && B.rows[0].place === 1 && B.rows[1].place === 2, 'Gleichstand: kürzere Zeit vorne ' + JSON.stringify(B.rows));
  ok(ta !== tb, 'Zeiten verschieden (Testuhr)');

  // ---- 5) Neuladen mitten in Etappe 2: angefangene Runde falsch, weiter an derselben Stelle
  await call(cara, { action: 'start' });
  await play(cara, {}, { stopAt: 6 }); // Etappe 1 fertig, Runde 5 (erste von Etappe 2) gespielt
  r = await call(cara, { action: 'open', i: 6 }); ok(r.status === 200 && r.body.run.rounds[6].open, 'Runde 6 offen');
  r = await call(cara, { action: 'state' }); ok(r.body.run.rounds[6].open, 'ohne resume bleibt die Runde offen');
  r = await call(cara, { action: 'state', resume: true });
  ok(r.body.run.rounds[6].r === 'f' && r.body.run.rounds[6].p === 0 && !r.body.run.rounds[6].open && r.body.run.state === 'run' && r.body.run.stage === 1, 'neu geladen: Runde 6 falsch, Etappe 2 läuft weiter');
  r = await call(cara, { action: 'try', i: 6, a: T[6] || { w: 'x', txt: 'x' } }); ok(r.status === 409, 'Antwort auf die abgebrochene Runde abgelehnt');
  r = await call(cara, { action: 'open', i: 8 }); ok(r.status === 409, 'Runde überspringen abgelehnt');
  r = await call(cara, { action: 'open', i: 7 }); ok(r.status === 200, 'weiter mit Runde 7');
  // ---- 6) bewusst beenden: offene Runde falsch, Punkte bis hierhin, Eintrag in die Rangliste
  const before = r.body.run.points;
  r = await call(cara, { action: 'quit' });
  ok(r.status === 200 && r.body.run.state === 'quit' && r.body.run.points === before && r.body.run.rounds[7].r === 'f', 'beendet: ' + JSON.stringify(r.body.run).slice(0, 200));
  B = await D.rpc(cara, 'marathon_board', {}); ok(B.me && B.me.points === before && B.n === 3, 'beendeter Lauf in der Rangliste mit ' + before);
  r = await call(cara, { action: 'start' }); ok(r.status === 409, 'nach dem Beenden kein Wiedereinstieg');
  r = await call(cara, { action: 'open', i: 8 }); ok(r.status === 409, 'nach dem Beenden keine Runde mehr');

  // ---- 7) Manipulation
  await call(dirk, { action: 'start' }); await call(dirk, { action: 'ready', stage: 0 }); await call(dirk, { action: 'open', i: 0 });
  r = await call(dirk, { action: 'try', i: 0, a: { b: L.mtGen(WK, 0).P.key } }); ok(r.status === 409, 'Musterfrage vor der regelkonformen Zählung abgelehnt');
  r = await call(dirk, { action: 'try', i: 0, a: { z: T[0].z, sel: T[0].sel.map(v => v + 30) }, points: 5000, verdict: { ok: true } });
  ok(r.body.verdict && !r.body.verdict.ok && r.body.run.points === 0, 'falsche Antwort mit Punkten im Körper: 0 Punkte');
  r = await call(dirk, { action: 'try', i: 0, a: T[0], tips: -5 }); ok(!r.body.verdict.done, 'Runde 0 mit Musterfrage');
  if (!r.body.verdict.done) { ok((await call(dirk, { action: 'try', i: 0, a: { skip: true } })).status === 409, 'Überspringen während der Musterfrage abgelehnt'); r = await call(dirk, { action: 'try', i: 0, a: { b: L.mtGen(WK, 0).P.key } }); } // 14.12.2026
  ok(r.body.verdict.p === 87, 'negative Tipps zählen nicht (1 Fehlversuch, Musterfrage richtig: 87): ' + r.body.verdict.p);
  r = await call(dirk, { action: 'try', i: 0, a: T[0] }); ok(r.status === 409, 'gelöste Runde nicht noch einmal');
  r = await call(dirk, { action: 'try', i: 0, a: { skip: true } }); ok(r.status === 409, 'gelöste Runde nicht überspringen');
  await rej(D.rpc(dirk, 'mt_srv_save', { p_id: (await q('select id from marathon_runs where user_id = $1', [dirk]))[0].id, p_stage: 4, p_ready: false, p_rounds: '[]', p_state: 'done', p_points: 9999, p_time: 1 }), 'permission', 'Konto darf mt_srv_save nicht aufrufen');
  await rej(D.as(dirk, tx => tx.query("insert into marathon_results (week, user_id, points, time_ms, finished_at) values ($1, $2, 9999, 1, now())", [WK, dirk])), '', 'direkt in die Rangliste schreiben abgelehnt');
  await rej(D.as(dirk, tx => tx.query("update marathon_results set points = 9999")), '', 'Rangliste ändern abgelehnt');
  await rej(D.as(dirk, tx => tx.query('select * from marathon_runs')), '', 'Läufe nicht lesbar (Schlüssel der Gäste)');
  await rej(D.rpc(dirk, 'marathon_shift', { p_days: 7 }), 'permission', 'Wochenwechsel nur für die Service-Rolle');
  ok((await D.rpc(null, 'marathon_board', {})).n === 3, 'Rangliste unverändert');

  // ---- 8) Gast meldet sich an: Eintrag; Konto mit früherem Ergebnis behält das erste
  const eva = await acct('eva@x.de', 'Eva');
  r = await call(gast, { action: 'claim', claim: g1.last.run.claim }); ok(r.status === 403, 'Gast kann sich nicht selbst eintragen');
  r = await call(eva, { action: 'claim', claim: '00000000-0000-0000-0000-000000000000' }); ok(r.status === 400, 'falscher Schlüssel');
  r = await call(eva, { action: 'claim', claim: g1.last.run.claim });
  ok(r.status === 200 && r.body.result.points === expG, 'Gast-Ergebnis eingetragen: ' + JSON.stringify(r.body));
  B = await D.rpc(eva, 'marathon_board', {}); ok(B.me && B.me.points === expG && B.me.name === '@Eva' && B.n === 4, 'Eva in der Rangliste');
  r = await call(eva, { action: 'start' }); ok(r.status === 409, 'nach dem Eintragen kein eigener Versuch');
  r = await call(ben, { action: 'claim', claim: g1.last.run.claim }); ok(r.status === 400, 'Schlüssel nur einmal');
  // zweiter Gast, später fertig: Konto Anna hat schon ein früheres Ergebnis → das erste zählt
  const gast2 = await D.user(true); await call(gast2, { action: 'start' }); const g2 = await play(gast2, {});
  r = await call(anna, { action: 'claim', claim: g2.last.run.claim });
  ok(r.status === 200 && r.body.result.points === sumA, 'Konto mit Ergebnis: das erste zählt (' + JSON.stringify(r.body.result) + ')');
  // Gast läuft noch: nicht eintragbar
  const gast3 = await D.user(true); await call(gast3, { action: 'start' });
  const c3 = (await q('select claim from marathon_runs where user_id = $1', [gast3]))[0].claim;
  r = await call(cara, { action: 'claim', claim: c3 }); ok(r.status === 400 && /mt_running/.test(r.body.error), 'laufender Gast-Lauf nicht eintragbar');

  // ---- 8b) Anonyme Zähler für die Admin-Seite (11.12.2026, Lenny): Gast und Konto erscheinen richtig, Admin-Durchläufe nicht
  {
    const adm = await acct('admin@x.de', 'Lenny_Admin'); await D.db.query('update public.profiles set is_admin = true where id = $1', [adm]);
    const S = async () => { const R = await D.rpc(adm, 'admin_marathon_stats', {}); return R.weeks.find(w => w.week === WK) || { g: {}, a: {} }; };
    const keys = ['start', 'e1', 'e2', 'e3', 'e4', 'done', 'quit', 'claim', 'pts'], d = (b, a) => keys.reduce((o, k) => (o[k] = (+a[k] || 0) - (+b[k] || 0), o), {});
    const same = (x, y) => keys.every(k => (x[k] || 0) === (y[k] || 0));
    // bisher in dieser Woche: Zähler = was die Läufe ergeben (alle Läufe dieses Tests ohne Admin)
    const R0 = await q("select guest, count(*)::int start, count(*) filter (where stage >= 1)::int e1, count(*) filter (where stage >= 2)::int e2, count(*) filter (where stage >= 3)::int e3," +
      " count(*) filter (where stage >= 4)::int e4, count(*) filter (where state = 'done')::int done, count(*) filter (where state = 'quit')::int quit," +
      " coalesce(sum(points) filter (where state <> 'run'), 0)::int pts from marathon_runs where week = $1 group by guest", [WK]);
    let s0 = await S();
    for (const x of R0) { const z = s0[x.guest ? 'g' : 'a'], e = { ...x }; delete e.guest; ok(keys.filter(k => k !== 'claim').every(k => (+z[k] || 0) === e[k]), 'Zähler ' + (x.guest ? 'Gast' : 'Konto') + ' = Läufe: ' + JSON.stringify(z) + ' / ' + JSON.stringify(e)); }
    ok(s0.g.claim === 1, 'bisher ein Gast eingetragen (Eva; Annas zweiter Eintrag zählt nicht, weil ihr erstes Ergebnis bleibt): ' + s0.g.claim);
    // neuer Gast ganz durch, danach angemeldet und eingetragen
    const g5 = await D.user(true); await call(g5, { action: 'start' }); const p5 = await play(g5, {});
    let s1 = await S(), dg = d(s0.g, s1.g);
    ok(same(dg, { start: 1, e1: 1, e2: 1, e3: 1, e4: 1, done: 1, pts: p5.last.run.points }) && same(d(s0.a, s1.a), {}), 'Gast-Durchlauf gezählt: ' + JSON.stringify(dg));
    const gina = await acct('gina@x.de', 'Gina'); r = await call(gina, { action: 'claim', claim: p5.last.run.claim }); ok(r.status === 200, 'Gina trägt sich ein');
    let s2 = await S(); ok(same(d(s1.g, s2.g), { claim: 1 }) && same(d(s1.a, s2.a), {}), 'Eintragen nach der Anmeldung gezählt: ' + JSON.stringify(d(s1.g, s2.g)));
    r = await call(gina, { action: 'claim', claim: p5.last.run.claim }); ok(same(d(s2.g, (await S()).g), {}), 'zweites Eintragen zählt nicht');
    // Konto: Etappe 1 fertig, dann vorzeitig beendet
    const fritz = await acct('fritz@x.de', 'Fritz'); await call(fritz, { action: 'start' }); await play(fritz, {}, { stopAt: 5 });
    r = await call(fritz, { action: 'quit' }); ok(r.status === 200 && r.body.run.state === 'quit', 'Fritz beendet nach Etappe 1');
    let s3 = await S(), da = d(s2.a, s3.a);
    ok(same(da, { start: 1, e1: 1, quit: 1, pts: r.body.run.points }) && same(d(s2.g, s3.g), {}), 'Konto-Durchlauf gezählt (gestartet, Etappe 1, vorzeitig): ' + JSON.stringify(da));
    // Admin: ganzer Durchlauf und Eintragen eines Gast-Laufs zählen nicht
    await call(adm, { action: 'start' }); const pa = await play(adm, {}); ok(pa.last.run.state === 'done', 'Admin spielt ganz durch');
    const g6 = await D.user(true); await call(g6, { action: 'start' }); const p6 = await play(g6, {}, { stopAt: 0 }); void p6; await call(g6, { action: 'quit' });
    const s4 = await S(); const adm2 = await acct('admin2@x.de', 'Admin_Zwei'); await D.db.query('update public.profiles set is_admin = true where id = $1', [adm2]);
    const c6 = (await q('select claim from marathon_runs where user_id = $1', [g6]))[0].claim; r = await call(adm2, { action: 'claim', claim: c6 }); ok(r.status === 200, 'Admin trägt Gast-Lauf ein');
    const s5 = await S(); ok(same(d(s3.a, s5.a), {}) && same(d(s4.g, s5.g), {}), 'Admin-Durchlauf und Admin-Eintrag nicht gezählt: ' + JSON.stringify(d(s3.a, s5.a)) + ' ' + JSON.stringify(d(s4.g, s5.g)));
    // ---- 8c) Admin spielt erneut (17.12.2026, Lenny): beliebig oft, die Rangliste behält den ersten Durchgang, Zähler bleiben unverändert
    {
      const res0 = async () => (await q('select points, time_ms, finished_at, run_id from marathon_results where user_id = $1 and week = $2', [adm, WK]))[0];
      const first = await res0(); ok(first && first.points === pa.last.run.points, 'Admin: erster Durchgang in der Rangliste mit ' + (first && first.points));
      let r1 = await call(adm, { action: 'state' }); ok(r1.body.again === true && r1.body.rep === false, 'Admin nach dem ersten Durchgang: darf erneut, keine Wiederholung ' + r1.body.again + '/' + r1.body.rep);
      r1 = await call(gina, { action: 'state' }); ok(r1.body.again === false, 'kein Admin: darf nicht erneut');
      r1 = await call(gina, { action: 'start' }); ok(r1.status === 409 && r1.body.error === 'mt_used', 'kein Admin: kein zweiter Versuch');
      const skipAll = {}; L.MT_LIST.forEach(x => { skipAll[x.i] = 'skip'; });
      for (let k = 0; k < 3; k++) { // drei Wiederholungen: alles übersprungen (0 Punkte), alles richtig, vorzeitig beendet
        r1 = await call(adm, { action: 'start' }); ok(r1.status === 200 && r1.body.run.state === 'run' && r1.body.run.stage === 0 && !r1.body.run.rounds.length && r1.body.rep === true && r1.body.again === false, 'Admin startet Wiederholung ' + (k + 1) + ': ' + JSON.stringify(r1.body).slice(0, 200));
        r1 = await call(adm, { action: 'start' }); ok(r1.status === 409 && r1.body.error === 'mt_used', 'laufende Wiederholung nicht neu startbar');
        if (k === 2) { await play(adm, {}, { stopAt: 2 }); r1 = await call(adm, { action: 'quit' }); }
        else { const pr = await play(adm, k === 0 ? skipAll : {}); r1 = { body: pr.last }; }
        ok(r1.body.run.state !== 'run' && r1.body.rep === true && r1.body.again === true, 'Wiederholung ' + (k + 1) + ' beendet (' + r1.body.run.points + ' Punkte), wieder startbar');
        const now = await res0(); ok(now.points === first.points && +now.time_ms === +first.time_ms && String(now.finished_at) === String(first.finished_at), 'Rangliste unverändert nach Wiederholung ' + (k + 1) + ': ' + now.points);
        ok((await q('select count(*)::int n from marathon_runs where user_id = $1 and week = $2', [adm, WK]))[0].n === 1, 'nur ein Lauf je Woche gespeichert');
      }
      const B2 = await D.rpc(adm, 'marathon_board', {}); ok(B2.me && B2.me.points === first.points, 'Rangliste zeigt den ersten Durchgang: ' + JSON.stringify(B2.me));
      const s6 = await S(); ok(same(s5.a, s6.a) && same(s5.g, s6.g), 'Wiederholungen nicht gezählt: ' + JSON.stringify(d(s5.a, s6.a)));
    }
    // Durchschnitt lässt sich aus pts / (done + quit) bilden; nur der Admin liest
    ok(s5.a.pts > 0 && s5.g.pts > 0, 'Punktsummen vorhanden');
    await rej(D.rpc(gina, 'admin_marathon_stats', {}), 'not_admin', 'Zähler nur für den Admin');
    await rej(D.as(gina, tx => tx.query('select * from marathon_stats')), '', 'Tabelle nicht direkt lesbar');
    const cols = (await q("select column_name from information_schema.columns where table_name = 'marathon_stats' order by ordinal_position")).map(x => x.column_name).join(',');
    ok(cols === 'week,guest,k,n,pts', 'nur Woche, Gast ja/nein, Art, Anzahl, Punktsumme: ' + cols);
    // Konto löschen lässt die Zähler stehen
    await D.as(fritz, tx => tx.query('select public.account_delete()')).catch(() => D.db.query('delete from auth.users where id = $1', [fritz]));
    ok(same(d(s5.a, (await S()).a), {}), 'Konto gelöscht: Zähler bleiben');
    await D.db.query('update public.profiles set is_admin = false where id in ($1, $2)', [adm, adm2]);
    await D.db.query('delete from public.marathon_results where user_id in ($1, $2, $3)', [adm, adm2, gina]); // Rangliste für die folgenden Abschnitte wie vorher
  }

  // ---- 9) Wochenwechsel: neue Woche, Archiv, Abzeichen; Eintragen aus der alten Woche nicht mehr möglich
  const nw = await D.rpc('service', 'marathon_shift', { p_days: 7 });
  ok(nw === nx, 'neue Woche nach marathon_shift(7): ' + nw + ' erwartet ' + nx);
  r = await call(anna, { action: 'state', resume: true }); ok(r.body.week === nx && r.body.run === null && r.body.result === null, 'neue Woche: kein Lauf, neu startbar');
  ok(r.body.start > Date.now() - 864e5 * 8 && r.body.end - r.body.start >= 7 * 864e5 - 36e5, 'Beginn/Ende in echter Zeit');
  r = await call(anna, { action: 'start' }); ok(r.status === 200, 'neue Woche: Konto startet wieder');
  const W = await D.rpc(null, 'marathon_weeks', {});
  ok(W.length === 1 && W[0].week === WK && W[0].n === 4 && W[0].top.length === 3 && W[0].top[0].place === 1, 'Archiv: ' + JSON.stringify(W));
  const top = W[0].top.map(x => x.user);
  const bd = await D.rpc(null, 'marathon_badges', { p_user: top[0] });
  ok(bd.length === 1 && bd[0].week === WK && bd[0].place === 1, 'Abzeichen Platz 1: ' + JSON.stringify(bd));
  ok((await D.rpc(null, 'marathon_badges', { p_user: dirk })).length === 0, 'kein Abzeichen ohne Platz 1–3');
  const old = await D.rpc(null, 'marathon_board', { p_week: WK }); ok(old.n === 4 && old.live === false, 'alte Rangliste lesbar');
  r = await call(cara, { action: 'claim', claim: c3 }); ok(r.status === 400, 'alte Woche nicht mehr eintragbar');
  ok((await D.rpc(null, 'marathon_board', {})).n === 0, 'neue Rangliste leer');
  await D.rpc('service', 'marathon_shift', { p_days: 0 });
  ok((await D.rpc(null, 'marathon_weeks', {})).length === 0 && (await D.rpc(null, 'marathon_badges', { p_user: top[0] })).length === 0, 'zurück: laufende Woche hat kein Archiv und keine Abzeichen');

  // ---- 10) Konto löschen
  await D.as(eva, tx => tx.query('select public.account_delete()')).catch(() => D.db.query('delete from auth.users where id = $1', [eva]));
  ok((await q('select count(*)::int n from marathon_results where user_id = $1', [eva]))[0].n === 0, 'Konto gelöscht: Ergebnis weg');

  // ---- 11) Montags-Mitteilung „Neuer EW-Marathon ist live“ (push_prefs.mt, marathon_week_kick, Text aus push-senden)
  {
    const { makeUa, makeFn } = require('./push/hilfe');
    const pa = await acct('push-a@x.de', 'PushA'), pb = await acct('push-b@x.de', 'PushB'), pc = await acct('push-c@x.de', 'PushC');
    const U = { a: await makeUa('pa'), b: await makeUa('pb') }, F = await makeFn(D, () => Object.values(U));
    await D.rpc(pa, 'push_sub_save', { p_endpoint: U.a.endpoint, p_p256dh: U.a.p256dh, p_auth: U.a.auth, p_device: 'PC' });
    await D.rpc(pb, 'push_sub_save', { p_endpoint: U.b.endpoint, p_p256dh: U.b.p256dh, p_auth: U.b.auth, p_device: 'Handy' });
    await D.rpc(pb, 'progress_save', { p_data: { lang: { v: 'en', t: Date.now() } } }).catch(() => {}); // Ben liest Englisch (falls _user_lang so arbeitet)
    ok((await D.rpc(pa, 'push_state', {})).mt === true, 'Schalter „Neuer EW-Marathon“ anfangs an');
    await D.db.query('delete from public.push_queue'); // Reste anderer Abschnitte
    let err = ''; try { await D.rpc(pa, 'marathon_week_kick', {}); } catch (e) { err = e.message; } ok(/permission denied/.test(err), 'marathon_week_kick nur für den Zeitplan');
    ok((await D.db.query('select public.marathon_week_kick() n')).rows[0].n === 2, 'zwei Konten mit Abo bekommen die Mitteilung (Cara ohne Abo nicht)');
    ok((await D.db.query('select public.marathon_week_kick() n')).rows[0].n === 0, 'kein zweiter Versand in derselben Woche');
    const r1 = await F.run(), ma = r1.new.find(x => x.to === 'pa'), mb = r1.new.find(x => x.to === 'pb');
    const kw = +WK.slice(-2);
    ok(ma && ma.msg.title === 'Neuer EW-Marathon ist live' && ma.msg.url === '/?marathon=1' && ma.msg.tag === 'mt'
      && ma.msg.body === 'KW ' + kw + ': 12 Charts, eine Rangliste. Ein Versuch, Zeit bis Sonntag.', 'Text Deutsch: ' + JSON.stringify(ma && ma.msg));
    ok(mb && (mb.msg.title === 'New EW Marathon is live' || mb.msg.title === 'Neuer EW-Marathon ist live'), 'Mitteilung an das zweite Konto: ' + JSON.stringify(mb && mb.msg));
    const en = F.FN.message({ kind: 'mt', mt: '2026-W51', lang: 'en' });
    ok(en.title === 'New EW Marathon is live' && en.body === 'Week 51: 12 charts, one leaderboard. One attempt, open until Sunday.', 'Text Englisch: ' + JSON.stringify(en));
    // Schalter aus: nichts; eine Woche später wieder
    await D.rpc(pb, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_mt: false });
    ok((await D.rpc(pb, 'push_state', {})).mt === false && (await D.rpc(pb, 'push_state', {})).wk === false, 'Schalter aus, andere unverändert');
    await D.db.query("update public.push_prefs set mt_at = now() - interval '7 days'");
    ok((await D.db.query('select public.marathon_week_kick() n')).rows[0].n === 1, 'nächste Woche: nur noch Anna (Ben hat abgeschaltet)');
    const r2 = await F.run(); ok(r2.new.length === 1 && r2.new[0].to === 'pa', 'zugestellt nur an Anna: ' + JSON.stringify(r2.new.map(x => x.to)));
    // ältere App ohne p_mt ändert den Schalter nicht
    await D.rpc(pb, 'push_prefs_set', { p_dm: false, p_req: true, p_reply: true }); ok((await D.rpc(pb, 'push_state', {})).mt === false, 'push_prefs_set ohne p_mt lässt mt');
    ok(!F.out.bad.length, 'Push-Dienst ohne Beanstandung: ' + F.out.bad.join('; '));
    void pc;
  }

  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + Math.round((Date.now() - t0) / 100) / 10 + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
