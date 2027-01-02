// Test der Chart-Galerie in der Datenbank, ohne Browser (04.12.2026, Lenny): supabase/schema.sql in PGlite mit Supabase-Nachbau.
// Prüft: Speichern nur für Konten, Titel, Bild im eigenen Ordner des Buckets charts, Grenze 50 (limit_charts), Umbenennen, Löschen, Dritte lesen
// nichts (RLS, Bucket privat), Teilen an Freunde (dm_send mit p_chart, Karte in der Nachricht, nach dem Löschjob nur noch Titel), Gegenzählungen
// (counter_set nur aus einem Chart zu diesem Beitrag, gleiches Bild, ersetzen, Liste in post_get, Zähler, löschen, melden, Admin), Konto löschen.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/galerie-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FEHLER: ' + m); } };
const err = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler, erwartet ' + code + ')'); } catch (e) { ok(String(e.message).includes(code), m + ' (erwartet ' + code + ', bekam ' + e.message + ')'); } };

(async () => {
  const t0 = Date.now();
  const { db, as, rpc, user } = await makeDb();
  const q = async (sql, a) => (await db.query(sql, a || [])).rows;
  const g = await user(true), A = await user(false, 'a@x.de'), B = await user(false, 'b@x.de'), C = await user(false, 'c@x.de'), adm = await user(false, 'adm@x.de');
  await rpc(g, 'community_me');
  await rpc(A, 'handle_set', { p_handle: 'Anna_EW' }); await rpc(B, 'handle_set', { p_handle: 'BenTrader' });
  await rpc(C, 'handle_set', { p_handle: 'Cleo99' }); await rpc(adm, 'handle_set', { p_handle: 'Lenny_W' });
  await q('update public.profiles set is_admin = true where id = $1', [adm]);
  for (const u of [A, B, C]) await rpc(u, 'sync_level', { p_level: 10 });
  const up = (u, bucket, name) => as(u, tx => tx.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, $3)', [bucket, name, u])).then(() => true, () => false);
  const cnt = (pts) => ({ v: 1, w: 800, h: 500, pts: pts || [[1, 1, 'N', 0, 10, 100], [2, 1, 'N', 1, 50, 300]], lev: { 1: 1 }, res: { state: 'ok', rows: [] } });

  // ---- Speichern
  const bk = (await q("select * from storage.buckets where id = 'charts'"))[0];
  ok(bk && bk.public === false && bk.file_size_limit === 409600, 'Bucket charts privat, 400 KB');
  ok(!(await up(g, 'charts', g + '/x.jpg')), 'Gast lädt nicht hoch');
  ok(!(await up(A, 'charts', B + '/x.jpg')), 'fremder Ordner gesperrt');
  ok(await up(A, 'charts', A + '/c1.jpg'), 'eigener Ordner');
  await err(rpc(g, 'chart_save', { p_id: null, p_title: 'Gast', p_image: g + '/x.jpg', p_count: cnt(), p_path: null, p_state: 'ok' }), 'need_account', 'Gast speichert');
  await err(rpc(g, 'chart_list'), 'need_account', 'Gast-Galerie');
  await err(rpc(A, 'chart_save', { p_id: null, p_title: '  ', p_image: A + '/c1.jpg', p_count: cnt(), p_path: null, p_state: 'ok' }), 'need_title', 'ohne Titel');
  await err(rpc(A, 'chart_save', { p_id: null, p_title: 'X', p_image: A + '/fehlt.jpg', p_count: cnt(), p_path: null, p_state: 'ok' }), 'bad_image', 'Bild fehlt im Bucket');
  await err(rpc(A, 'chart_save', { p_id: null, p_title: 'X', p_image: A + '/c1.jpg', p_count: cnt(), p_path: null, p_state: 'gut' }), 'bad_data', 'falscher Prüfstatus');
  const s1 = await rpc(A, 'chart_save', { p_id: null, p_title: 'BTC Tageschart', p_image: A + '/c1.jpg', p_count: cnt(), p_path: { cdl: [[1, 2]] }, p_state: 'ok' });
  ok(s1.id > 0 && s1.n === 1, 'gespeichert: ' + JSON.stringify(s1));
  await err(rpc(A, 'chart_save', { p_id: null, p_title: 'Doppelt', p_image: A + '/c1.jpg', p_count: cnt(), p_path: null, p_state: null }), 'bad_image', 'Bild zweimal verwendet');
  let L = await rpc(A, 'chart_list');
  ok(L.max === 50 && L.list.length === 1 && L.list[0].title === 'BTC Tageschart' && L.list[0].check_state === 'ok' && !('path' in L.list[0]) && L.list[0].has_path, 'Liste ohne Verlauf');
  let G = await rpc(A, 'chart_get', { p_id: s1.id });
  ok(G.path.cdl.length === 1 && G.count.pts.length === 2, 'chart_get ganz');
  // Weiterbearbeiten: gleiche Zeile, Titel bleibt
  const s1b = await rpc(A, 'chart_save', { p_id: s1.id, p_title: '', p_image: null, p_count: cnt([[1, 1, 'N', 0, 10, 100]]), p_path: null, p_state: 'bad' });
  G = await rpc(A, 'chart_get', { p_id: s1.id });
  ok(s1b.id === s1.id && s1b.n === 1 && G.title === 'BTC Tageschart' && G.check_state === 'bad' && G.count.pts.length === 1 && G.path.cdl, 'Aktualisieren behält Titel und Verlauf');
  await rpc(A, 'chart_rename', { p_id: s1.id, p_title: '  Neuer Name  ' });
  ok((await rpc(A, 'chart_get', { p_id: s1.id })).title === 'Neuer Name', 'umbenannt');
  await err(rpc(A, 'chart_rename', { p_id: s1.id, p_title: '' }), 'need_title', 'leerer Name');

  // ---- Dritte sehen nichts
  await err(rpc(B, 'chart_get', { p_id: s1.id }), 'no_chart', 'fremder Chart über chart_get');
  await err(rpc(B, 'chart_save', { p_id: s1.id, p_title: 'Hack', p_image: null, p_count: cnt(), p_path: null, p_state: null }), 'no_chart', 'fremden Chart überschreiben');
  await err(rpc(B, 'chart_rename', { p_id: s1.id, p_title: 'Hack' }), 'no_chart', 'fremden Chart umbenennen');
  await err(rpc(B, 'chart_delete', { p_id: s1.id }), 'no_chart', 'fremden Chart löschen');
  ok((await rpc(B, 'chart_list')).list.length === 0, 'B sieht keine fremden Charts');
  ok((await as(B, tx => tx.query('select * from public.charts'))).rows.length === 0, 'RLS: B liest Tabelle nicht');
  await err(as(null, tx => tx.query('select * from public.charts')), 'permission denied', 'anon liest Tabelle nicht');
  ok((await as(A, tx => tx.query('select * from public.charts'))).rows.length === 1, 'A liest eigene');
  ok((await as(B, tx => tx.query("select name from storage.objects where bucket_id = 'charts'"))).rows.length === 0, 'B sieht fremde Bilder nicht');
  ok((await as(A, tx => tx.query("select name from storage.objects where bucket_id = 'charts'"))).rows.length === 1, 'A sieht eigenes Bild');
  await err(as(A, tx => tx.query("insert into public.charts (user_id, title, image_path) values ($1, 'direkt', 'x')", [A])), 'permission denied', 'direkt einfügen');

  // ---- Grenze 50
  for (let i = 2; i <= 50; i++) { await up(A, 'charts', A + '/c' + i + '.jpg'); await rpc(A, 'chart_save', { p_id: null, p_title: 'Chart ' + i, p_image: A + '/c' + i + '.jpg', p_count: cnt(), p_path: null, p_state: null }); }
  L = await rpc(A, 'chart_list');
  ok(L.list.length === 50 && L.list[0].title === 'Chart 50', '50 Charts, neueste zuerst');
  await up(A, 'charts', A + '/c51.jpg');
  await err(rpc(A, 'chart_save', { p_id: null, p_title: 'Nummer 51', p_image: A + '/c51.jpg', p_count: cnt(), p_path: null, p_state: null }), 'limit_charts', 'Grenze 50');
  ok((await rpc(A, 'chart_save', { p_id: s1.id, p_title: '', p_image: null, p_count: cnt(), p_path: null, p_state: 'ok' })).n === 50, 'bei 50 weiter bearbeiten erlaubt');
  ok((await rpc(A, 'chart_delete', { p_id: L.list[0].id })) === A + '/c50.jpg', 'Löschen gibt Bildpfad zurück');
  ok((await rpc(A, 'chart_save', { p_id: null, p_title: 'Nummer 51', p_image: A + '/c51.jpg', p_count: cnt(), p_path: null, p_state: null })).n === 50, 'nach Löschen wieder Platz');
  for (let i = 52; i <= 56; i++) await up(A, 'charts', A + '/c' + i + '.jpg');
  ok(!(await up(A, 'charts', A + '/zu-viel.jpg')), 'höchstens 55 Dateien im Ordner');
  // aufräumen auf 3 Charts
  for (const c of (await rpc(A, 'chart_list')).list.filter(c => c.id !== s1.id).slice(0, 47)) await rpc(A, 'chart_delete', { p_id: c.id });
  await q("delete from storage.objects where bucket_id = 'charts' and name not in (select image_path from public.charts)");
  ok((await rpc(A, 'chart_list')).list.length === 3, 'aufgeräumt');

  // ---- Teilen an Freunde (Kopie im Privatchat)
  await rpc(A, 'friend_request', { p_user: B }); await rpc(B, 'friend_request', { p_user: A });
  const chat = await rpc(A, 'dm_open', { p_user: B });
  const f = chat + '/' + A + '/chart.jpg'; ok(await up(A, 'dm', f), 'Bild im Chat-Ordner');
  const chartMsg = { title: 'Neuer Name', count: cnt(), path: { cdl: [[1, 2]] }, state: 'ok' };
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_chart: chartMsg }), 'need_body', 'Chart ohne Bild');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: f, p_file_name: 'c.jpg', p_file_type: 'image', p_file_size: 5000, p_chart: { title: 'x', count: 5 } }), 'bad_data', 'Chart ohne Zählung');
  const m = await rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: f, p_file_name: 'chart.jpg', p_file_type: 'image', p_file_size: 5000, p_chart: chartMsg });
  ok(m.chart && m.chart.title === 'Neuer Name' && m.chart.count.pts.length === 2 && m.chart.path.cdl, 'Nachricht mit Chart-Karte');
  const mb = await rpc(B, 'dm_list', { p_chat: chat });
  const last = mb.list.slice(-1)[0];
  ok(last.chart && last.chart.state === 'ok' && !last.mine, 'Empfänger sieht Chart: ' + JSON.stringify(last).slice(0, 120));
  ok((await rpc(B, 'friends_overview')).chats[0].last.type === 'chart', 'Chat-Liste: zuletzt Chart');
  await err(rpc(C, 'dm_list', { p_chat: chat }), 'no_chat', 'Dritter liest den Chat nicht');
  ok((await as(C, tx => tx.query("select name from storage.objects where bucket_id = 'dm'"))).rows.length === 0, 'Dritter sieht das Bild nicht');
  // Momentaufnahme: Löschen in der Galerie ändert die Nachricht nicht
  await rpc(A, 'chart_delete', { p_id: s1.id });
  ok(((await rpc(B, 'dm_list', { p_chat: chat })).list || []).slice(-1)[0].chart.title === 'Neuer Name', 'Kopie bleibt nach Löschen in der Galerie');
  // Löschjob nach 90 Tagen
  await q("update public.dm_chats set last_at = now() - interval '91 days' where id = $1", [chat]);
  const due = await rpc('service', 'dm_files_due');
  ok(JSON.stringify(due).includes('chart.jpg'), 'Löschjob findet Chart-Bild');
  await rpc('service', 'dm_files_gone', { p_paths: [f] });
  const gone = ((await rpc(B, 'dm_list', { p_chat: chat })).list || []).slice(-1)[0];
  ok(gone.chart && gone.chart.gone && gone.chart.title === 'Neuer Name' && !gone.chart.count, 'nach dem Löschjob nur Titel: ' + JSON.stringify(gone.chart));

  // ---- Gegenzählungen
  await up(A, 'community', A + '/p.jpg');
  const post = await rpc(A, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Meine BTC-Zählung', p_body: '', p_kind: 'count', p_image: A + '/p.jpg', p_check_state: 'ok', p_check_text: '' });
  await rpc(A, 'post_count_set', { p_post: post, p_data: cnt(), p_path: { cdl: [[3, 4]] } });
  let P = await rpc(null, 'post_get', { p_id: post });
  ok(P.path && P.path.cdl[0][0] === 3 && P.counter_list.length === 0 && P.handle === 'Anna_EW', 'Beitrag mit Verlauf, ohne Gegenzählungen');
  const tpost = await rpc(A, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Nur Text', p_body: 'x', p_kind: 'text' });
  // B: eigene Zählung als Gegenzählung
  await err(rpc(B, 'chart_save', { p_id: null, p_title: 'x', p_image: B + '/k.jpg', p_count: cnt(), p_path: null, p_state: null, p_counter_post: tpost }), 'bad_image', 'Bild fehlt');
  await up(B, 'charts', B + '/k.jpg');
  await err(rpc(B, 'chart_save', { p_id: null, p_title: 'x', p_image: B + '/k.jpg', p_count: { v: 1, w: 800, h: 500, pts: [] }, p_path: null, p_state: null, p_counter_post: tpost }), 'no_post', 'Gegenzählung zu Textbeitrag');
  const kc = await rpc(B, 'chart_save', { p_id: null, p_title: 'Meine BTC-Zählung · meine Zählung', p_image: B + '/k.jpg', p_count: { v: 1, w: 800, h: 500, pts: [] }, p_path: { cdl: [[3, 4]] }, p_state: null,
    p_tmpl: cnt(), p_tmpl_by: 'Anna_EW', p_origin_kind: 'post', p_origin_id: post, p_origin_title: 'Meine BTC-Zählung', p_counter_post: post });
  G = await rpc(B, 'chart_get', { p_id: kc.id });
  ok(G.tmpl.pts.length === 2 && G.tmpl_by === 'Anna_EW' && G.counter_post === post && G.origin_kind === 'post', 'Kopie mit Vorlage und Verweis');
  await err(rpc(B, 'counter_set', { p_post: post, p_chart: kc.id }), 'need_points', 'leere Gegenzählung');
  await rpc(B, 'chart_save', { p_id: kc.id, p_title: '', p_image: null, p_count: { v: 1, w: 800, h: 400, pts: [[1, 1, 'N', 0, 1, 2]] }, p_path: null, p_state: 'warn' });
  await err(rpc(B, 'counter_set', { p_post: post, p_chart: kc.id }), 'bad_data', 'anderes Bildformat');
  await rpc(B, 'chart_save', { p_id: kc.id, p_title: '', p_image: null, p_count: cnt([[1, 1, 'N', 0, 20, 200]]), p_path: null, p_state: 'warn' });
  await err(rpc(B, 'counter_set', { p_post: tpost, p_chart: kc.id }), 'not_allowed', 'an anderen Beitrag');
  await err(rpc(g, 'counter_set', { p_post: post, p_chart: kc.id }), 'need_account', 'Gast postet Gegenzählung');
  await err(rpc(C, 'counter_set', { p_post: post, p_chart: kc.id }), 'no_chart', 'fremder Chart als Gegenzählung');
  const k1 = await rpc(B, 'counter_set', { p_post: post, p_chart: kc.id });
  ok(k1 > 0, 'Gegenzählung gepostet');
  ok((await rpc(B, 'counter_set', { p_post: post, p_chart: kc.id })) === k1, 'erneut = ersetzt (eine je Konto)');
  P = await rpc(C, 'post_get', { p_id: post });
  ok(P.counter_list.length === 1 && P.counter_list[0].handle === 'BenTrader' && P.counter_list[0].check_state === 'warn' && P.counter_list[0].count.pts[0][4] === 20 && !P.counter_list[0].mine, 'Gegenzählung im Beitrag: ' + JSON.stringify(P.counter_list[0]).slice(0, 160));
  ok((await rpc(null, 'post_list', { p_channel: 'all-crypto' })).find(x => x.id === post).counters === 1, 'Zähler in der Liste');
  ok((await rpc(B, 'post_get', { p_id: post })).counter_list[0].mine === true, 'eigene markiert');
  // C auch, dann melden und löschen
  await up(C, 'charts', C + '/k.jpg');
  const kc2 = await rpc(C, 'chart_save', { p_id: null, p_title: 'C', p_image: C + '/k.jpg', p_count: cnt([[1, 1, 'N', 0, 30, 300]]), p_path: null, p_state: 'ok', p_counter_post: post });
  const k2 = await rpc(C, 'counter_set', { p_post: post, p_chart: kc2.id });
  ok((await rpc(null, 'post_get', { p_id: post })).counter_list.length === 2, 'zwei Gegenzählungen');
  await err(rpc(C, 'counter_delete', { p_id: k1 }), 'not_allowed', 'fremde Gegenzählung löschen');
  await err(rpc(B, 'report_create', { p_type: 'counter', p_id: k1, p_reason: 'spam' }), 'own_content', 'eigene melden');
  const rp = await rpc(C, 'report_create', { p_type: 'counter', p_id: k1, p_reason: 'spam' });
  ok(rp.count === 1 && !rp.hidden, 'Gegenzählung gemeldet');
  const ar = await rpc(adm, 'admin_reports');
  ok(JSON.stringify(ar).includes('"counter"'), 'Admin sieht gemeldete Gegenzählung');
  await rpc(C, 'counter_delete', { p_id: k2 });
  ok((await rpc(null, 'post_get', { p_id: post })).counter_list.length === 1, 'eigene gelöscht');
  await rpc(adm, 'counter_delete', { p_id: k1 });
  ok((await rpc(null, 'post_get', { p_id: post })).counter_list.length === 0 && !(await q("select * from public.reports where target_type = 'counter'")).length, 'Admin löscht, Meldung weg');
  ok((await q("select * from public.admin_log where action = 'counter_delete'")).length === 1, 'Admin-Protokoll');
  await err(as(B, tx => tx.query('insert into public.post_counts (post_id, author_id, count_data) values ($1, $2, $3)', [post, B, '{}'])), 'permission denied', 'direkt einfügen');

  // ---- Konto löschen entfernt Charts
  await rpc(B, 'account_delete');
  ok(!(await q('select * from public.charts where user_id = $1', [B])).length, 'Konto gelöscht: Charts weg');

  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Alle ' + n + ' Prüfungen bestanden (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
