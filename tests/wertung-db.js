// „Wertung falsch?“ in der Datenbank ohne Browser (07.12.2026, Lenny): supabase/schema.sql in PGlite, Abschnitt „Wertung falsch?“.
// Geprüft: Melden ohne Anmeldung, als Gast und als Konto (anonym gespeichert), ungültige Werte, Grenze 30 in 10 Minuten, lesen und löschen nur
// der Admin (Funktion und direktes Lesen mit RLS), direktes Schreiben verboten.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/wertung-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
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
  // Grenze: 30 in 10 Minuten
  for (let i = 0; i < 28; i++) await rpc(null, 'ff_report', A({ p_answer: 'Test ' + i }));
  await err(rpc(null, 'ff_report', A()), 'limit', 'Grenze 30 in 10 Minuten');
  console.log((fails ? fails + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})();
