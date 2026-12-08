// „Wertung falsch?“ in der Datenbank ohne Browser (07.12.2026, Lenny): supabase/schema.sql in PGlite, Abschnitt „Wertung falsch?“.
// Geprüft: Melden ohne Anmeldung, als Gast und als Konto (anonym gespeichert), ungültige Werte, Grenze 30 in 10 Minuten, lesen und löschen nur
// der Admin (Funktion und direktes Lesen mit RLS), direktes Schreiben verboten. Seit 08.12.2026: @Name bzw. „Gast“, höchstens 10 je Nutzer und Tag
// (Konto bzw. Geräte-Kennung als Hash), Erledigt mit Zähler, Push-Mitteilung nur an den Admin (echte Function push-senden, Text und Ziel).
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/wertung-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
const { makeUa, makeFn } = require('./push/hilfe'); // Push an den Admin (08.12.2026)
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FEHLER: ' + m); } };
const err = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler, erwartet ' + code + ')'); } catch (e) { ok(String(e.message).includes(code), m + ' (erwartet ' + code + ', bekam ' + e.message + ')'); } };
const A = o => ({ p_rule: 'W4-3', p_wave: '4', p_chosen: '2', p_verdict: 'offen', p_answer: 'beide Expanded Flat', p_pattern: 'imp', p_code: 'eyJ2IjoxfQ', ...o });
(async () => {
  const t0 = Date.now();
  const { db, as, rpc, user } = await makeDb();
  const g = await user(true), a = await user(false, 'anna@x.de'), adm = await user(false, 'admin@x.de');
  for (const u of [g, a, adm]) await rpc(u, 'community_me');
  await db.query('update public.profiles set is_admin = true where id = $1', [adm]);
  ok(typeof await rpc(null, 'ff_report', A()) === 'number', 'ohne Anmeldung melden');
  ok(typeof await rpc(g, 'ff_report', A({ p_verdict: 'ok', p_rule: 's:IMP-4' })) === 'number', 'Gast meldet');
  ok(typeof await rpc(a, 'ff_report', A({ p_verdict: 'meinte', p_answer: '  Alternation verletzt  ' })) === 'number', 'Konto meldet');
  await err(rpc(null, 'ff_report', A({ p_rule: 'x; drop' })), 'bad_rule', 'ungültige Regel');
  await err(rpc(null, 'ff_report', A({ p_verdict: 'super' })), 'bad_verdict', 'ungültige Wertung');
  await err(rpc(null, 'ff_report', A({ p_answer: '   ' })), 'bad_answer', 'leere Antwort');
  await err(rpc(null, 'ff_report', A({ p_answer: 'x'.repeat(281) })), 'bad_answer', 'zu lange Antwort');
  await err(rpc(null, 'ff_report', A({ p_code: 'a b' })), 'bad_args', 'ungültiger Code');
  // lesen nur der Admin
  await err(rpc(a, 'admin_ff_reports', {}), 'not_admin', 'Konto liest');
  await err(rpc(null, 'admin_ff_reports', {}), 'permission denied', 'ohne Anmeldung lesen');
  const L = await rpc(adm, 'admin_ff_reports', {});
  ok(L.length === 3 && L[0].answer === 'Alternation verletzt' && L[0].verdict === 'meinte' && !('user_id' in L[0]), 'Admin liest, neueste zuerst, ohne Konto-ID: ' + JSON.stringify(L[0]));
  const direct = await as(a, tx => tx.query('select * from public.ff_reports').then(r => r.rows)).catch(e => 'E:' + e.message);
  ok(typeof direct === 'string' || direct.length === 0, 'direktes Lesen verboten');
  const ins = await as(a, tx => tx.query("insert into public.ff_reports (rule, verdict, answer) values ('X', 'ok', 'y')").then(() => 'ok')).catch(e => 'E:' + e.message);
  ok(ins !== 'ok', 'direktes Schreiben verboten');
  await err(rpc(a, 'admin_ff_report_del', { p_id: L[0].id }), 'not_admin', 'Konto löscht');
  await rpc(adm, 'admin_ff_report_del', { p_id: L[0].id });
  ok((await rpc(adm, 'admin_ff_reports', {})).length === 2, 'Admin löscht');
  // ---- seit 08.12.2026: Name für den Admin, Spamschutz je Nutzer, Erledigt mit Zähler, Push nur an den Admin
  const L2 = await rpc(adm, 'admin_ff_reports', {});
  ok(L2.find(x => x.answer === 'beide Expanded Flat').who === 'Gast' && L2.find(x => x.rule === 's:IMP-4').who === 'Gast', 'ohne Anmeldung und Gast = „Gast“: ' + L2.map(x => x.who));
  await db.query("update public.profiles set handle = 'Anna_W' where id = $1", [a]);
  ok((await rpc(adm, 'admin_ff_reports', {})).every(x => x.who === 'Gast'), 'gelöschte Konto-Meldung ist weg, Rest Gast');
  const ua = { adm: await makeUa('adm'), cleo: await makeUa('cleo') }, F = await makeFn({ db, as, rpc, user }, () => Object.values(ua));
  const cleo = await user(false, 'cleo@x.de'); await rpc(cleo, 'community_me');
  const sub = (uid, u) => rpc(uid, 'push_sub_save', { p_endpoint: u.endpoint, p_p256dh: u.p256dh, p_auth: u.auth, p_device: 'PC' });
  await sub(adm, ua.adm); await sub(cleo, ua.cleo);
  await F.run(); // Altes abholen (vor den Abos gab es keine Einträge)
  const id1 = await rpc(a, 'ff_report', A({ p_rule: 'FR-3', p_wave: 'C', p_chosen: 'C', p_pattern: 'fr', p_answer: 'no new low', p_dev: 'dev-anna' }));
  const id2 = await rpc(g, 'ff_report', A({ p_rule: 'FR-3', p_pattern: 'fr', p_answer: 'kein neues Tief', p_dev: 'dev-gast' }));
  const L3 = await rpc(adm, 'admin_ff_reports', {});
  ok(L3.find(x => x.id === id1).who === '@Anna_W' && L3.find(x => x.id === id2).who === 'Gast', 'Konto als @Name, Gast als „Gast“: ' + L3.map(x => x.id + '=' + x.who));
  let r = await F.run();
  ok(r.new.length === 2 && r.new.every(x => x.to === 'adm'), 'Push nur an den Admin, je Meldung eine: ' + JSON.stringify(r.new.map(x => x.to)));
  const m1 = (r.new.find(x => x.msg.tag === 'ff-' + id1) || {}).msg;
  ok(m1 && m1.title === 'Neue Wertungsmeldung: ‚no new low‘ (Regular Flat)' && m1.url === '/?community=1&admin=wertungen', 'Text und Ziel: ' + JSON.stringify(m1));
  ok(!F.out.got.some(x => x.to === 'cleo'), 'Cleo (kein Admin) bekommt nichts');
  // erledigt vor dem Zustellen: keine Mitteilung
  const id3 = await rpc(a, 'ff_report', A({ p_answer: 'gleiches Muster', p_dev: 'dev-anna' }));
  const open0 = await rpc(adm, 'admin_ff_open', {});
  ok(await rpc(adm, 'admin_ff_done', { p_id: id3 }) === open0 - 1, '„Erledigt“ senkt den Zähler');
  ok(await rpc(adm, 'admin_ff_open', {}) === open0 - 1, 'Zähler danach');
  ok((await F.run()).new.length === 0, 'erledigte Meldung wird nicht mehr gemeldet');
  ok(!(await rpc(adm, 'admin_ff_reports', {})).some(x => x.id === id3) && (await rpc(adm, 'admin_ff_reports', { p_done: true })).some(x => x.id === id3 && x.done), 'Erledigte nur unter „erledigt“');
  await rpc(adm, 'admin_ff_done', { p_id: id3, p_done: false });
  ok(await rpc(adm, 'admin_ff_open', {}) === open0, 'wieder offen');
  await err(rpc(a, 'admin_ff_open', {}), 'not_admin', 'Konto liest Zähler');
  await err(rpc(a, 'admin_ff_done', { p_id: id1 }), 'not_admin', 'Konto erledigt');
  // Admin ohne Abo bzw. kein Admin mehr: keine Mitteilung
  await db.query('update public.profiles set is_admin = false where id = $1', [adm]);
  await rpc(a, 'ff_report', A({ p_answer: 'ohne Admin', p_dev: 'dev-anna' }));
  ok((await F.run()).new.length === 0, 'ohne Admin keine Mitteilung');
  await db.query('update public.profiles set is_admin = true where id = $1', [adm]);
  // Spamschutz: höchstens 10 je Nutzer und Tag (Anna hat 3, ihre erste Meldung hat der Admin gelöscht)
  for (let i = 0; i < 7; i++) await rpc(a, 'ff_report', A({ p_answer: 'Anna ' + i }));
  await err(rpc(a, 'ff_report', A({ p_answer: 'Anna 11', p_dev: 'anderes-geraet' })), 'limit_user', 'Konto: 11. Meldung am Tag (auch von anderem Gerät)');
  await db.query("update public.ff_reports set at = at - interval '25 hours' where src = 'u:' || $1", [a]);
  ok(typeof await rpc(a, 'ff_report', A({ p_answer: 'nächster Tag' })) === 'number', 'Konto am nächsten Tag wieder');
  for (let i = 0; i < 10; i++) await rpc(null, 'ff_report', A({ p_answer: 'Gerät ' + i, p_dev: 'dev-x' }));
  await err(rpc(null, 'ff_report', A({ p_dev: 'dev-x' })), 'limit_user', 'ohne Anmeldung: 11. Meldung desselben Geräts');
  ok(typeof await rpc(null, 'ff_report', A({ p_dev: 'dev-y' })) === 'number', 'anderes Gerät darf');
  await err(rpc(null, 'ff_report', A({ p_dev: 'DEV X' })), 'bad_args', 'ungültige Geräte-Kennung');
  ok((await db.query("select count(*) n from public.ff_reports where src like 'd:%' and src !~ '^d:[0-9a-f]{32}$'")).rows[0].n == 0, 'Geräte-Kennung nur als Hash gespeichert');
  // Grenze: 30 in 10 Minuten (alle zusammen)
  await db.query("update public.ff_reports set at = at - interval '20 minutes'");
  for (let i = 0; i < 30; i++) await rpc(null, 'ff_report', A({ p_answer: 'Test ' + i, p_dev: 'g' + i }));
  await err(rpc(null, 'ff_report', A({ p_dev: 'g-neu' })), 'limit', 'Grenze 30 in 10 Minuten');
  // Konto löschen: keine Verbindung mehr zu den Meldungen
  await rpc(a, 'account_delete', {});
  const rest = (await db.query('select user_id, src from public.ff_reports where src like $1 or user_id = $2', ['%' + a + '%', a])).rows;
  ok(rest.length === 0 && (await rpc(adm, 'admin_ff_reports', {})).find(x => x.id === id1).who === 'Gast', 'Konto gelöscht: Meldungen ohne Konto, als „Gast“');
  console.log((fails ? fails + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})();
