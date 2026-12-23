// Test Erster Besuch: Statistik auf dem Server (20.12.2026, Lenny), ohne Browser (PGlite mit dem echten schema.sql, rund 3 s).
// Prüft: Gäste mit mindestens einer Runde (stat_active.runde aus stat_ping, Tag und 7 Tage, Anteil), Einstufungen ein:a … ein:u (nur bekannte),
// Verweildauer stat_visit (Gast/angemeldet, Median und Durchschnitt je Tag und 7 Tage, höhere Summe bleibt, nur bekannte Bereiche, Obergrenzen,
// Bereiche und Lernseiten), Admin-Konto und Admin-Geräte zählen nicht, keine Geräte-Kennung in stat_visit, nur der Admin liest, Löschen nach 90 Tagen,
// Fortschritt im Konto übernimmt „einstieg“.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/einstieg-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
(async () => {
  const t0 = Date.now(); let bad = 0, checks = 0;
  const fail = m => { bad++; console.log('  FEHLER: ' + m); }, ok = (c, m) => { checks++; if (!c) fail(m); };
  const D = await makeDb(), q1 = async (sql, a) => (await D.db.query(sql, a || [])).rows;
  const err = async f => { try { await f(); return ''; } catch (e) { return e.message || String(e); } };
  try {
    const adm = await D.user(false, 'lenny@x.de'); await D.rpc(adm, 'community_me'); await q1('update public.profiles set is_admin = true where id = $1', [adm]);
    const kim = await D.user(false, 'kim@x.de'), gast = await D.user(true), gast2 = await D.user(true);
    await D.rpc(kim, 'community_me');
    // ---- Gäste mit Runde
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-gast-a0001', p_typ: 'h' });                                  // Gast ohne Runde
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-gast-b0001', p_typ: 'h' });
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-gast-b0001', p_typ: 'h', p_hits: { 'r:count': 1, 'ein:a': 1, 'ein:q': 1 } }); // Gast mit Runde
    await D.rpc(gast, 'stat_ping', { p_dev: 'dev-gast-c0001', p_typ: 'p', p_hits: { 'ein:c': 1, 'ein:x': 5, 'r:blitz': 2 } }); // Gast-Anmeldung mit Runde
    await D.rpc(gast2, 'stat_ping', { p_dev: 'dev-gast-d0001', p_typ: 't', p_hits: { 'ein:u': 1, chart: 1 } });  // nur ein geprüfter Chart: keine Runde
    await D.rpc(kim, 'stat_ping', { p_dev: 'dev-kim-000001', p_typ: 'p', p_hits: { 'r:find': 1 } });             // Konto mit Runde: kein Gast
    // Admin-Gerät (Gast, Vermerk „nicht zählen“) mit Runde und Einstufung: nichts
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-adm-000001', p_typ: 'p', p_off: true });
    await D.rpc(null, 'stat_ping', { p_dev: 'dev-adm-000001', p_typ: 'p', p_hits: { 'r:count': 1, 'ein:d': 1, 'ein:q': 1 } });
    await D.rpc(adm, 'stat_ping', { p_dev: 'dev-adm-000002', p_typ: 'p', p_hits: { 'r:count': 1, 'ein:d': 1 } });
    const R = Object.fromEntries((await q1('select dev, runde, konto from public.stat_active')).map(r => [r.dev, r]));
    ok(R['dev-gast-a0001'] && !R['dev-gast-a0001'].runde, 'Gast ohne Runde hat runde');
    ok(R['dev-gast-b0001'] && R['dev-gast-b0001'].runde, 'Gast mit Runde ohne runde');
    ok(R['dev-gast-c0001'] && R['dev-gast-c0001'].runde, 'Gast-Anmeldung mit Runde ohne runde');
    ok(R['dev-gast-d0001'] && !R['dev-gast-d0001'].runde, 'geprüfter Chart zählt als Runde');
    ok(!R['dev-adm-000001'] && !R['dev-adm-000002'], 'Admin-Gerät bzw. Admin-Konto in stat_active');
    const E = Object.fromEntries((await q1("select k, n from public.stat_count where k like 'ein:%'")).map(r => [r.k, r.n]));
    ok(E['ein:a'] === 1 && E['ein:c'] === 1 && E['ein:u'] === 1 && E['ein:q'] === 1 && !E['ein:x'] && !E['ein:d'], 'Einstufungen ' + JSON.stringify(E));
    // ---- Verweildauer
    ok(/bad_id/.test(await err(() => D.rpc(null, 'stat_visit', { p_id: 'X!', p_dev: 'dev-gast-a0001', p_secs: 5 }))), 'ungültige Besuchs-ID angenommen');
    ok(/bad_dev/.test(await err(() => D.rpc(null, 'stat_visit', { p_id: 'visit-0000001', p_dev: 'x', p_secs: 5 }))), 'ungültige Geräte-Kennung angenommen');
    await D.rpc(null, 'stat_visit', { p_id: 'visit-g000001', p_dev: 'dev-gast-a0001', p_secs: 40, p_areas: { 'a:start': 40 } });
    await D.rpc(null, 'stat_visit', { p_id: 'visit-g000001', p_dev: 'dev-gast-a0001', p_secs: 100, p_areas: { 'a:start': 40, 'a:modi': 60, 'a:boese': 9, 'l:k99x': 3 } });
    await D.rpc(null, 'stat_visit', { p_id: 'visit-g000001', p_dev: 'dev-gast-a0001', p_secs: 30, p_areas: { 'a:start': 10 } }); // älterer Stand kommt später: bleibt 100
    await D.rpc(gast, 'stat_visit', { p_id: 'visit-g000002', p_dev: 'dev-gast-c0001', p_secs: 200, p_areas: { 'a:lern': 150, 'l:k5': 120, 'l:quiz': 30, 'a:modi': 50 } });
    await D.rpc(null, 'stat_visit', { p_id: 'visit-g000003', p_dev: 'dev-gast-b0001', p_secs: 999999, p_areas: { 'a:modi': 999999 } }); // Obergrenze 12 h
    await D.rpc(kim, 'stat_visit', { p_id: 'visit-k000001', p_dev: 'dev-kim-000001', p_secs: 600, p_areas: { 'a:cm': 400, 'a:mt': 200 } });
    await D.rpc(kim, 'stat_visit', { p_id: 'visit-k000002', p_dev: 'dev-kim-000001', p_secs: 300, p_areas: { 'a:own': 300 } });
    const sk1 = await D.rpc(null, 'stat_visit', { p_id: 'visit-a000001', p_dev: 'dev-adm-000001', p_secs: 500, p_areas: { 'a:start': 500 } });
    const sk2 = await D.rpc(adm, 'stat_visit', { p_id: 'visit-a000002', p_dev: 'dev-adm-000002', p_secs: 500, p_areas: { 'a:start': 500 } });
    ok(sk1.skip && sk2.skip, 'Admin-Gerät bzw. Admin-Konto nicht übersprungen');
    const V = Object.fromEntries((await q1('select * from public.stat_visit')).map(r => [r.id, r]));
    ok(Object.keys(V).length === 5, 'stat_visit Zeilen ' + Object.keys(V).length);
    ok(V['visit-g000001'].secs === 100 && V['visit-g000001'].areas['a:modi'] === 60 && V['visit-g000001'].areas['a:start'] === 40 && !V['visit-g000001'].konto, 'Besuch 1 ' + JSON.stringify(V['visit-g000001']));
    ok(!('a:boese' in V['visit-g000001'].areas) && !('l:k99x' in V['visit-g000001'].areas), 'unbekannte Bereiche gespeichert');
    ok(V['visit-g000003'].secs === 43200 && V['visit-g000003'].areas['a:modi'] === 43200, 'Obergrenze nicht eingehalten');
    ok(!V['visit-g000002'].konto && V['visit-k000001'].konto, 'Gast-Anmeldung bzw. Konto falsch erkannt');
    const cols = (await q1("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'stat_visit'")).map(r => r.column_name).sort();
    ok(cols.join() === 'areas,day,id,konto,secs', 'stat_visit speichert mehr als nötig: ' + cols.join());
    // direkt lesen/schreiben: nein
    ok(!!(await err(() => D.as(kim, tx => tx.query('select * from public.stat_visit')))), 'Konto liest stat_visit direkt');
    ok(!!(await err(() => D.as(null, tx => tx.query("insert into public.stat_visit (id, day) values ('visit-boese01', current_date)")))), 'stat_visit direkt beschreibbar');
    ok(/not_admin|admin/.test(await err(() => D.rpc(kim, 'admin_stats'))), 'admin_stats für Kim');
    // ---- admin_stats
    const S = await D.rpc(adm, 'admin_stats'), F = S.first, day = S.days[S.days.length - 1];
    ok(F && F.g === 4 && F.gr === 2, '7 Tage: Gäste ' + (F && F.g) + ', mit Runde ' + (F && F.gr) + ' (erwartet 4 / 2)');
    ok(day.g === 4 && day.gr === 2, 'heute: Gäste ' + day.g + ', mit Runde ' + day.gr);
    ok(day.e.a === 1 && day.e.c === 1 && day.e.u === 1 && !day.e.d, 'Einstufungen heute ' + JSON.stringify(day.e));
    ok(F.ein.a === 1 && F.ein.c === 1 && F.ein.u === 1 && F.ein.q === 1 && day.e.q === 1, 'Einstufungen 7 Tage ' + JSON.stringify(F.ein));
    // Gäste: 100, 200, 43200 → Median 200, Ø 14500; angemeldet: 600, 300 → Median 450, Ø 450
    ok(F.vg.n === 3 && F.vg.med === 200 && F.vg.avg === 14500, 'Verweildauer Gäste ' + JSON.stringify(F.vg));
    ok(F.va.n === 2 && F.va.med === 450 && F.va.avg === 450, 'Verweildauer angemeldet ' + JSON.stringify(F.va));
    ok(day.vg.med === 200 && day.va.avg === 450, 'Verweildauer je Tag ' + JSON.stringify([day.vg, day.va]));
    const A = F.areas;
    ok(A['a:modi'].s === 60 + 50 + 43200 && A['a:modi'].n === 3, 'Bereich Spielmodi ' + JSON.stringify(A['a:modi']));
    ok(A['a:lern'].s === 150 && A['l:k5'].s === 120 && A['l:quiz'].s === 30 && A['a:cm'].s === 400 && A['a:mt'].s === 200 && A['a:own'].s === 300, 'Bereiche ' + JSON.stringify(A));
    ok(!A['a:start'] || A['a:start'].s === 40, 'Admin-Zeit im Bereich Start ' + JSON.stringify(A['a:start']));
    // Tag davor: neues Datum zählt getrennt, 7 Tage bis heute schließen ihn ein, 7 Tage bis vor 8 Tagen nicht
    await q1("update public.stat_visit set day = day - 1 where id = 'visit-k000002'");
    const S2 = await D.rpc(adm, 'admin_stats'), y = S2.days[S2.days.length - 2];
    ok(y.va.n === 1 && y.va.med === 300 && S2.days[S2.days.length - 1].va.n === 1, 'Tag davor ' + JSON.stringify(y.va));
    ok(S2.first.va.n === 2, '7 Tage schließen gestern nicht ein');
    const S3 = await D.rpc(adm, 'admin_stats', { p_day: S2.days[S2.days.length - 9].d });
    ok(S3.first.va.n === 0 && S3.first.g === 0, 'älteres Datum zählt heutige Werte');
    // ---- nach 90 Tagen weg
    await q1("update public.stat_visit set day = day - 91 where id = 'visit-g000003'");
    await D.rpc(adm, 'admin_stats');
    ok(!(await q1("select 1 from public.stat_visit where id = 'visit-g000003'")).length, 'alter Besuch nicht gelöscht');
    // ---- Fortschritt im Konto: einstieg wird übernommen, Unbekanntes nicht
    const P = await D.rpc(kim, 'progress_save', { p_data: { einstieg: { n: 1, v: 2, lvl: 'B', r1: 1 }, boese: { x: 1 } }, p_mode: 'save' });
    ok(P.data.einstieg && P.data.einstieg.lvl === 'B' && !P.data.boese, 'progress_save einstieg ' + JSON.stringify(P.data));
  } catch (e) { fail('Abbruch: ' + (e.stack || e)); }
  console.log((bad ? bad + ' Fehler' : 'OK') + ' (' + checks + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); process.exit(bad ? 1 : 0);
})();
