// Test „Mein Lernstand“ in der Datenbank ohne Browser (05.12.2026, Lenny): supabase/schema.sql in PGlite, Abschnitt „Mein Lernstand“.
// Geprüft: nur Konten speichern (Gast, ohne Anmeldung: Fehler), Speichern/Ersetzen je ID, Abruf seit Zeitpunkt, Dritte sehen nichts
// (Funktion und direktes Lesen mit RLS), direktes Schreiben verboten, ungültige Einträge werden übersprungen, höchstens 500 je Aufruf,
// Zurücksetzen, Löschen mit dem Konto; Wochenrückblick (Teil 2): Schalter, nur mit Abo und Einträgen, einmal je Woche, Text und Ziel aus push-senden.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/lernstand-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FEHLER: ' + m); } };
const err = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler, erwartet ' + code + ')'); } catch (e) { ok(String(e.message).includes(code), m + ' (erwartet ' + code + ', bekam ' + e.message + ')'); } };
const E = (i, o) => ({ i, t: Date.now() - 1000, m: 'count', p: 'imp', r: 'e', x: [], ...o });

(async () => {
  const t0 = Date.now();
  const { db, as, rpc, user, } = await makeDb();
  const g = await user(true), a = await user(false, 'anna@x.de'), b = await user(false, 'ben@x.de');
  await rpc(a, 'community_me'); await rpc(b, 'community_me'); await rpc(g, 'community_me');
  await err(rpc(null, 'learn_save', { p_rows: [E('abcd1')] }), 'permission denied', 'ohne Anmeldung speichern');
  await err(rpc(g, 'learn_save', { p_rows: [E('abcd1')] }), 'need_account', 'Gast speichert im Konto');
  await err(rpc(g, 'learn_list', {}), 'need_account', 'Gast liest');
  // speichern und ersetzen
  ok(await rpc(a, 'learn_save', { p_rows: [E('anna-1', { r: 'f', x: ['IMP-1'], w: '2' }), E('anna-2', { p: 'fru' })] }) === 2, 'zwei Einträge gespeichert');
  let L = await rpc(a, 'learn_list', {});
  ok(L.rows.length === 2 && L.rows.find(r => r.i === 'anna-1').x[0] === 'IMP-1', 'Abruf aller eigenen Einträge');
  const t1 = L.now;
  await new Promise(r => setTimeout(r, 30));
  await rpc(a, 'learn_save', { p_rows: [E('anna-1', { r: 't', x: ['IMP-1'], w: '2' })] });
  L = await rpc(a, 'learn_list', { p_since: t1 });
  ok(L.rows.length === 1 && L.rows[0].r === 't', 'erneutes Speichern ersetzt, Abruf seit Zeitpunkt nur Geändertes: ' + JSON.stringify(L.rows));
  ok((await db.query('select count(*)::int c from public.learn_results where user_id = $1', [a])).rows[0].c === 2, 'kein Doppel-Eintrag');
  // Dritte sehen nichts
  ok((await rpc(b, 'learn_list', {})).rows.length === 0, 'Ben sieht Annas Einträge über learn_list');
  const direct = await as(b, tx => tx.query('select * from public.learn_results'));
  ok(direct.rows.length === 0, 'Ben liest Annas Zeilen direkt (RLS)');
  ok((await as(a, tx => tx.query('select * from public.learn_results'))).rows.length === 2, 'Anna liest eigene Zeilen direkt');
  await err(as(null, tx => tx.query('select * from public.learn_results')), 'permission denied', 'ohne Anmeldung lesen');
  await err(as(b, tx => tx.query("insert into public.learn_results (user_id, id, at, data) values ($1, 'hack1', now(), '{}')", [a])), 'permission denied', 'direktes Einfügen');
  await err(as(a, tx => tx.query("update public.learn_results set data = '{}' where user_id = $1", [a])), 'permission denied', 'direktes Ändern');
  // ungültige Einträge
  const n0 = await rpc(b, 'learn_save', { p_rows: [{ i: 'x' }, E('ben-ok'), E('ben-bad', { p: 'IMPULS<script>' }), E('ben-r', { r: 'q' }), E('b@d id'), E('ben-big', { c: { y: Array(3000).fill(999) } })] });
  ok(n0 === 1, 'nur der gültige Eintrag gespeichert: ' + n0);
  await err(rpc(b, 'learn_save', { p_rows: Array.from({ length: 501 }, (_, i) => E('ben-' + i)) }), 'bad_data', 'mehr als 500 je Aufruf');
  const fut = await rpc(b, 'learn_save', { p_rows: [E('ben-fut', { t: Date.now() + 864e7 })] }) && (await db.query("select at <= now() + interval '1 second' f from public.learn_results where id = 'ben-fut'")).rows[0].f;
  ok(fut, 'Zeit in der Zukunft wird auf jetzt begrenzt');
  // ---- Wochenrückblick (Teil 2): Schalter anfangs aus, nur mit Schalter + Abo + Einträgen, einmal je Woche, Text und Ziel aus der echten Function
  const { makeUa, makeFn } = require('./push/hilfe');
  const c = await user(false, 'cleo@x.de'); await rpc(c, 'community_me');
  const U = { a: await makeUa('anna'), b: await makeUa('ben'), c: await makeUa('cleo') }, F = await makeFn({ db, rpc, as, user }, () => Object.values(U));
  for (const [id, ua] of [[a, U.a], [b, U.b], [c, U.c]]) await rpc(id, 'push_sub_save', { p_endpoint: ua.endpoint, p_p256dh: ua.p256dh, p_auth: ua.auth, p_device: 'PC' });
  ok((await rpc(a, 'push_state', { p_endpoint: U.a.endpoint })).wk === false, 'Wochenrückblick anfangs aus');
  await rpc(a, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_wk: true });
  await rpc(a, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_fc: true }); // ältere App ohne p_wk lässt ihn stehen
  ok((await rpc(a, 'push_state', { p_endpoint: U.a.endpoint })).wk === true, 'Schalter gespeichert und von älteren Aufrufen nicht verändert');
  await rpc(b, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_wk: true }); // Ben: Schalter an, aber keine Einträge
  await rpc(b, 'learn_reset', {});
  const w0 = +(await db.query("select extract(epoch from date_trunc('week', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin') * 1000 t")).rows[0].t;
  const now = Date.now(), wk = [];
  for (let i = 0; i < 8; i++) wk.push(E('woche-' + i, { t: now - 1000 - i, p: i < 5 ? 'imp' : 'zig', r: i < 6 ? 'e' : 'f' }));
  for (let i = 0; i < 3; i++) wk.push(E('vorw-' + i, { t: w0 - 2 * 864e5 + i, p: 'fr' }));
  wk.push(E('eigen-1', { t: now - 500, p: 'zig', m: 'own', r: 'f' }), E('alt-1', { t: w0 - 20 * 864e5, p: 'zig' }));
  // Anna wurde oben gelöscht (account_delete): neues Konto mit derselben Rolle
  const a2 = await user(false, 'anna2@x.de'); await rpc(a2, 'community_me');
  await rpc(a2, 'push_sub_save', { p_endpoint: U.a.endpoint, p_p256dh: U.a.p256dh, p_auth: U.a.auth, p_device: 'PC' });
  await rpc(a2, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_wk: true });
  ok(await rpc(a2, 'learn_save', { p_rows: wk }) === wk.length, 'Einträge der Woche gespeichert');
  await rpc(c, 'learn_save', { p_rows: [E('cleo-1')] }); // Cleo: Einträge, Schalter aus
  await err(rpc(a2, 'learn_week_kick', {}), 'permission denied', 'learn_week_kick nur für den Zeitplan');
  ok((await db.query('select public.learn_week_kick() n')).rows[0].n === 1, 'genau ein Konto bekommt den Rückblick (Schalter, Abo, Einträge)');
  ok((await db.query('select public.learn_week_kick() n')).rows[0].n === 0, 'kein zweiter Rückblick in derselben Woche');
  const r = await F.run(), m = r.new.find(x => x.to === 'anna');
  ok(r.new.length === 1 && m, 'nur Anna bekommt eine Mitteilung: ' + JSON.stringify(r.new.map(x => x.to)));
  ok(m && m.msg.title === 'Deine Woche im Lernstand' && m.msg.url === '/?lernstand=1' && m.msg.tag === 'wk', 'Titel und Ziel: ' + JSON.stringify(m && m.msg));
  ok(m && m.msg.body === '8 Runden, 75 % beim 1. Versuch richtig (Vorwoche: 3). Am meisten geübt: Impuls.', 'Text: ' + (m && m.msg.body));
  // ohne Runden in dieser Woche: Erinnerung; Schalter aus: nichts
  await db.query("update public.push_prefs set wk_at = now() - interval '7 days'");
  await db.query("update public.learn_results set at = at - interval '14 days' where user_id = $1", [a2]);
  await db.query('select public.learn_week_kick()'); const m2 = (await F.run()).new[0];
  ok(m2 && /nicht geübt/.test(m2.msg.body), 'Woche ohne Runden: ' + JSON.stringify(m2 && m2.msg));
  await rpc(a2, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_wk: false }); await db.query("update public.push_prefs set wk_at = null");
  ok((await db.query('select public.learn_week_kick() n')).rows[0].n === 0 && (await F.run()).new.length === 0, 'Schalter aus: kein Rückblick');
  ok(!F.out.bad.length, 'Push-Dienst ohne Beanstandung: ' + F.out.bad.join('; '));
  // zurücksetzen und löschen mit dem Konto
  await rpc(b, 'learn_reset', {});
  ok((await rpc(b, 'learn_list', {})).rows.length === 0 && (await rpc(a, 'learn_list', {})).rows.length === 2, 'Zurücksetzen nur eigene');
  await rpc(a, 'account_delete', {});
  ok((await db.query('select count(*)::int c from public.learn_results where user_id = $1', [a])).rows[0].c === 0, 'mit dem Konto gelöscht');
  console.log((fails ? 'FEHLER: ' + fails : 'OK') + ' · ' + n + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
