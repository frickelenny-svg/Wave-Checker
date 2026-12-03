// Test der Community-Datenbank ohne Browser (30.11.2026, Lenny): supabase/schema.sql in PGlite mit Supabase-Nachbau.
// Prüft Regeln und Row Level Security: Lesen ohne Anmeldung, Gast postet/löscht, Limits, keine Links, Gold+ blockt niedrige Ränge,
// Upranken (bis zum eigenen Rang, Protokoll), Melden/Ausblenden, Admin (Liste, Freigeben, Löschen, Sperren, Rang zurücksetzen),
// Namen, Storage-Regeln, direkte Tabellenzugriffe verboten.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/community-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FEHLER: ' + m); } };
const err = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler, erwartet ' + code + ')'); } catch (e) { ok(String(e.message).includes(code), m + ' (erwartet ' + code + ', bekam ' + e.message + ')'); } };

(async () => {
  const t0 = Date.now();
  const { db, as, rpc, grpc, user } = await makeDb();
  // ---- Lesen ohne Anmeldung
  const ch = await rpc(null, 'channel_list');
  ok(ch.length === 7, '7 Kanäle');
  ok(ch.filter(c => c.min_rank === 3).length === 3 && ch.every(c => c.min_rank === 3 || c.min_rank === 0), 'Gold+ = Rang 3, sonst offen');
  ok((await rpc(null, 'post_list', { p_channel: 'all-crypto' })).length === 0, 'leere Liste');
  ok((await rpc(null, 'community_me')) === null, 'ohne Anmeldung kein Profil');
  await err(rpc(null, 'post_create', { p_channel: 'all-crypto', p_name: 'Gast', p_title: 'Hallo Welt', p_body: 'x', p_kind: 'text' }), 'not_signed_in', 'ohne Anmeldung posten');

  // ---- Gast postet (nur über die Edge Function gast-schreiben = Service-Rolle, nach Turnstile)
  const g1 = await user(true), g2 = await user(true), g3 = await user(true), g4 = await user(true);
  await err(rpc(g1, 'post_create', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Ohne Token', p_body: 'x', p_kind: 'text' }), 'need_captcha', 'Gast postet direkt (ohne Turnstile)');
  await err(rpc(g1, 'comment_create', { p_post: 1, p_name: 'Gast_1', p_body: 'x' }), 'need_captcha', 'Gast kommentiert direkt (ohne Turnstile)');
  await err(rpc(g1, 'guest_post_create', { p_uid: g1, p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Selbst', p_body: 'x', p_kind: 'text' }), 'permission denied', 'Gast ruft guest_post_create selbst');
  await err(rpc(null, 'guest_comment_create', { p_uid: g1, p_post: 1, p_name: 'Gast_1', p_body: 'x' }), 'permission denied', 'anon ruft guest_comment_create');
  const me = await rpc(g1, 'community_me');
  ok(me.anon === true && me.rank === 0, 'Gast-Profil angelegt');
  const p1 = await grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'BTC Welle 4?', p_body: 'Was meint ihr?', p_kind: 'text' });
  ok(p1 > 0, 'Gast postet in Allgemein');
  let list = await rpc(null, 'post_list', { p_channel: 'all-crypto' });
  ok(list.length === 1 && list[0].author === 'Gast_1' && list[0].author_anon && list[0].mine === false, 'Beitrag ohne Anmeldung lesbar');
  ok((await rpc(g1, 'post_list', { p_channel: 'all-crypto' }))[0].mine === true, 'eigener Beitrag erkannt');
  await grpc(g1, 'post', { p_channel: 'lernen-fragen', p_name: 'Gast_1', p_title: 'Frage zu Welle 2', p_body: 'Darf Welle 2 tiefer?', p_kind: 'text' });
  await err(grpc(g1, 'post', { p_channel: 'gold-crypto', p_name: 'Gast_1', p_title: 'Gold-Versuch', p_body: 'x', p_kind: 'text' }), 'need_account', 'Gast in Gold+');
  await err(grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Schau auf www.spam.de', p_body: 'x', p_kind: 'text' }), 'no_links', 'Link im Titel');
  await err(grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Telegram', p_body: 'komm in t.me/xyz', p_kind: 'text' }), 'no_links', 'Link im Text');
  await err(grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'G', p_title: 'Zu kurzer Name', p_body: 'x', p_kind: 'text' }), 'bad_name', 'Name zu kurz');
  await err(grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Bild fehlt', p_body: '', p_kind: 'image' }), 'need_image', 'Bild fehlt');
  await err(grpc(g1, 'post', { p_channel: 'all-crypto', p_name: 'Gast_1', p_title: 'Fremdes Bild', p_body: '', p_kind: 'image', p_image: g2 + '/a.jpg' }), 'bad_image', 'Bild aus fremdem Ordner');
  ok(/z\. ?B\./.test('z.B.') && !(await db.query("select public.has_link('z.B. Welle 3.5 und 61.8 % oder u.a. bzw. ca.') r")).rows[0].r, 'keine Fehlalarme bei Abkürzungen und Zahlen');
  // ---- Limits: 5 Beiträge je Tag (zwei schon), fehlgeschlagene zählen nicht
  await grpc(g1, 'post', { p_channel: 'all-aktien', p_name: 'Gast_1', p_title: 'Beitrag 3', p_body: 'x', p_kind: 'text' });
  await grpc(g1, 'post', { p_channel: 'all-aktien', p_name: 'Gast_1', p_title: 'Beitrag 4', p_body: 'x', p_kind: 'text' });
  const p5 = await grpc(g1, 'post', { p_channel: 'all-aktien', p_name: 'Gast_1', p_title: 'Beitrag 5', p_body: 'x', p_kind: 'image', p_image: g1 + '/b.jpg' });
  await err(grpc(g1, 'post', { p_channel: 'all-aktien', p_name: 'Gast_1', p_title: 'Beitrag 6', p_body: 'x', p_kind: 'text' }), 'limit_post', '6. Beitrag am Tag');
  ok((await rpc(g1, 'community_me')).posts_today === 5, 'Zähler steht bei 5');
  // Löschen setzt das Limit nicht zurück; Bildpfad kommt zurück
  ok((await rpc(g1, 'post_delete', { p_id: p5 })) === g1 + '/b.jpg', 'Löschen gibt Bildpfad zurück');
  await err(grpc(g1, 'post', { p_channel: 'all-aktien', p_name: 'Gast_1', p_title: 'Nach Löschen', p_body: 'x', p_kind: 'text' }), 'limit_post', 'Limit bleibt nach Löschen');
  // Kommentare: 30 je Tag
  for (let i = 0; i < 30; i++) await grpc(g2, 'comment', { p_post: p1, p_name: 'Gast_2', p_body: 'Kommentar ' + i });
  await err(grpc(g2, 'comment', { p_post: p1, p_name: 'Gast_2', p_body: 'zu viel' }), 'limit_comment', '31. Kommentar');
  await err(grpc(g3, 'comment', { p_post: p1, p_name: 'Gast_3', p_body: 'https://x.io' }), 'no_links', 'Link im Kommentar');
  let det = await rpc(null, 'post_get', { p_id: p1 });
  ok(det.list.length === 30 && det.comments === 30, 'Kommentare lesbar');
  // fremde Inhalte nicht löschbar, eigene schon
  await err(rpc(g2, 'post_delete', { p_id: p1 }), 'not_allowed', 'fremden Beitrag löschen');
  await err(rpc(g1, 'comment_delete', { p_id: det.list[0].id }), 'not_allowed', 'fremden Kommentar löschen');
  await rpc(g2, 'comment_delete', { p_id: det.list[0].id });
  ok((await rpc(null, 'post_get', { p_id: p1 })).list.length === 29, 'eigener Kommentar gelöscht');

  // ---- direkte Tabellenzugriffe verboten
  await err(as(g1, tx => tx.query("insert into public.posts (channel_id, author_id, author_name, kind, title) values ('gold-crypto', $1, 'Hacker', 'text', 'direkt')", [g1])), 'permission denied', 'direktes Einfügen');
  await err(as(g1, tx => tx.query('update public.profiles set is_admin = true, boost = 4 where id = $1', [g1])), 'permission denied', 'eigenes Profil zum Admin machen');
  ok((await as(g1, tx => tx.query('select * from public.profiles'))).rows.length === 1, 'fremde Profile nicht lesbar');
  ok((await as(null, tx => tx.query('select * from public.reports'))).rows.length === 0, 'Meldungen nicht lesbar');
  await err(as(g1, tx => tx.query('select public._me()')), 'permission denied', 'interne Funktion gesperrt');

  // ---- Konten und Ränge
  const a = await user(false, 'a@x.de'), b = await user(false, 'b@x.de'), c = await user(false, 'c@x.de'), adm = await user(false, 'admin@x.de');
  await err(rpc(a, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Ohne Namen', p_body: 'x', p_kind: 'text' }), 'need_name', 'Konto ohne Namen');
  await rpc(a, 'profile_set_name', { p_name: 'Anna' });
  await err(rpc(b, 'profile_set_name', { p_name: 'anna' }), 'name_taken', 'Name doppelt');
  await rpc(b, 'profile_set_name', { p_name: 'Ben' }); await rpc(c, 'profile_set_name', { p_name: 'Cleo' }); await rpc(adm, 'profile_set_name', { p_name: 'Lenny' });
  await err(rpc(g1, 'profile_set_name', { p_name: 'Gastname' }), 'need_account', 'Gast setzt Kontonamen');
  ok((await rpc(a, 'sync_level', { p_level: 10 })) === 1, 'Level 10 = Bronze');
  ok((await rpc(a, 'sync_level', { p_level: 3 })) === 1, 'Level sinkt nicht');
  ok((await rpc(b, 'sync_level', { p_level: 40 })) === 3, 'Level 40 = Gold');
  ok((await rpc(c, 'sync_level', { p_level: 60 })) === 4, 'Level 60 = Platin');
  ok((await rpc(null, 'rank_of_level', { l: 19 })) === 1 && (await rpc(null, 'rank_of_level', { l: 20 })) === 2 && (await rpc(null, 'rank_of_level', { l: 55 })) === 4 && (await rpc(null, 'rank_of_level', { l: 4 })) === 0, 'Rang-Grenzen 5/20/35/55');
  await err(rpc(g1, 'sync_level', { p_level: 99 }), 'need_account', 'Gast-Level');
  // Gold+ blockt niedrige Ränge
  await err(rpc(a, 'post_create', { p_channel: 'gold-aktien', p_name: '', p_title: 'Bronze in Gold', p_body: 'x', p_kind: 'text' }), 'need_rank', 'Bronze in Gold+');
  const pg = await rpc(b, 'post_create', { p_channel: 'gold-aktien', p_name: 'egal', p_title: 'Gold-Beitrag', p_body: 'nur für Gold', p_kind: 'text' });
  ok((await rpc(null, 'post_list', { p_channel: 'gold-aktien' }))[0].author === 'Ben', 'Gold postet, Kontoname statt Eingabe, alle lesen');
  await err(rpc(a, 'comment_create', { p_post: pg, p_name: '', p_body: 'Kommentar' }), 'need_rank', 'Bronze kommentiert in Gold+');
  await err(grpc(g1, 'comment', { p_post: pg, p_name: 'Gast_1', p_body: 'Kommentar' }), 'need_account', 'Gast kommentiert in Gold+');
  // Upranken
  await err(rpc(g1, 'uprank', { p_target: a }), 'need_account', 'Gast rankt hoch');
  await err(rpc(b, 'uprank', { p_target: g1 }), 'target_not_account', 'Gast wird hochgerankt');
  await err(rpc(a, 'uprank', { p_target: b }), 'rank_too_low', 'niedriger rankt höheren');
  await err(rpc(b, 'uprank', { p_target: b }), 'not_self', 'sich selbst');
  ok((await rpc(b, 'uprank', { p_target: a })) === 2, 'Ben hebt Anna auf Silber');
  ok((await rpc(b, 'uprank', { p_target: a })) === 3, 'Ben hebt Anna auf Gold');
  await err(rpc(b, 'uprank', { p_target: a }), 'rank_too_low', 'nicht über den eigenen Rang');
  ok((await rpc(a, 'community_me')).rank === 3, 'Anna ist Gold');
  const pa = await rpc(a, 'post_create', { p_channel: 'gold-crypto', p_name: '', p_title: 'Jetzt in Gold', p_body: 'x', p_kind: 'count', p_image: a + '/c.jpg', p_check_state: 'warn', p_check_text: 'Prüfe die Subwellen.' });
  ok((await rpc(null, 'post_get', { p_id: pa })).check_state === 'warn', 'geteilte Zählung mit Prüfergebnis');
  // Zählung als Daten (03.12.2026): nur eigener frischer count-Beitrag, einmal, ohne Links; Probe mit 0
  ok((await rpc(a, 'post_count_set', { p_post: 0, p_data: {} })) === true, 'Probe post_count_set');
  await err(rpc(null, 'post_count_set', { p_post: pa, p_data: { v: 1 } }), 'permission denied', 'Zählungsdaten ohne Anmeldung');
  await err(rpc(b, 'post_count_set', { p_post: pa, p_data: { v: 1 } }), 'not_found', 'Zählungsdaten an fremden Beitrag');
  await err(rpc(a, 'post_count_set', { p_post: pa, p_data: { v: 1, t: 'siehe www.beispiel.com' } }), 'no_links', 'Link in Zählungsdaten');
  await rpc(a, 'post_count_set', { p_post: pa, p_data: { v: 1, w: 10, h: 5, pts: [[1, 1, 'N', 0, 1, 2]], res: { state: 'warn', rows: [] } } });
  ok((await rpc(null, 'post_get', { p_id: pa })).count.w === 10 && (await rpc(null, 'post_list', { p_channel: 'gold-crypto' }))[0].count.pts.length === 1, 'Zählungsdaten in Beitrag und Liste');
  await err(rpc(a, 'post_count_set', { p_post: pa, p_data: { v: 2 } }), 'not_allowed', 'Zählungsdaten nur einmal');
  // Fortschritt im Konto (03.12.2026): höherer Stand gewinnt, Serie je Modus, nur Konten
  await err(rpc(g1, 'progress_save', { p_data: { progress: { pts: 5, streak: 1 } }, p_mode: 'merge' }), 'need_account', 'Gast speichert Fortschritt');
  let pr = await rpc(c, 'progress_save', { p_data: { progress: { pts: 2650, streak: 4 }, ranks: { mr: { count: 2 }, rank: { Impuls: 3 } }, daily: { last: '2026-12-01', streak: 2, day: { date: '2026-12-01', done: true } } }, p_mode: 'merge' });
  ok(pr.had === false && pr.data.progress.pts === 2650, 'erster Stand');
  pr = await rpc(c, 'progress_save', { p_data: { progress: { pts: 950, streak: 9 }, ranks: { mr: { count: 1, find: 3 }, rank: { Impuls: 1, Zigzag: 2 } }, daily: { last: '2026-12-03', streak: 1, day: { date: '2026-12-03', tries: 1 } }, foo: { x: 1 } }, p_mode: 'merge' });
  ok(pr.had === true && pr.data.progress.pts === 2650 && pr.data.progress.streak === 9, 'zusammengeführt: Punkte und Serie je höher');
  ok(pr.data.ranks.mr.count === 2 && pr.data.ranks.mr.find === 3 && pr.data.ranks.rank.Impuls === 3 && pr.data.ranks.rank.Zigzag === 2, 'jeder Rang einzeln der höhere');
  ok(pr.data.daily.last === '2026-12-03' && pr.data.daily.day.date === '2026-12-03' && pr.data.daily.day.done === undefined && pr.data.daily.streak === 2, 'Tagesaufgabe: neuerer Tag, höhere Serie');
  ok(pr.data.foo === undefined, 'nur bekannte Bereiche');
  pr = await rpc(c, 'progress_save', { p_data: { progress: { pts: 100, streak: 0 } }, p_mode: 'save' });
  ok(pr.data.progress.pts === 2650 && pr.data.progress.streak === 0, 'Speichern: Punkte nie weniger, Serie darf enden');
  pr = await rpc(c, 'progress_save', { p_data: { progress: { pts: 0, streak: 7 } }, p_mode: 'pull' });
  ok(pr.data.progress.pts === 2650 && pr.data.progress.streak === 0, 'Laden: Serie vom Server');
  pr = await rpc(c, 'progress_save', { p_data: { progress: { pts: 0, streak: 0 } }, p_mode: 'reset' });
  ok(pr.data.progress.pts === 0 && pr.data.ranks === undefined, 'Zurücksetzen ersetzt');
  await err(as(c, tx => tx.query('select * from public.progress')), 'permission denied', 'Tabelle progress nicht direkt lesbar');
  ok((await as(b, tx => tx.query('select * from public.uprank_log'))).rows.length === 2, 'Upranks protokolliert');
  ok((await rpc(null, 'post_list', { p_channel: 'gold-crypto' }))[0].rank === 3, 'Rang im Beitrag');

  // ---- Melden und Ausblenden
  await err(rpc(g1, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'spam' }), 'own_content', 'eigenen Beitrag melden');
  ok((await rpc(g2, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'spam' })).hidden === false, '1. Meldung');
  ok((await rpc(g2, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'spam' })).count === 1, 'doppelte Meldung zählt nicht');
  ok((await rpc(g3, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'beleidigend' })).hidden === false, '2. Meldung');
  ok((await rpc(a, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'anlage', p_note: 'verspricht 1000 %' })).hidden === true, '3. Meldung blendet aus');
  ok((await rpc(null, 'post_list', { p_channel: 'all-crypto' })).length === 0, 'ausgeblendet für alle');
  ok((await rpc(null, 'post_get', { p_id: p1 })) === null, 'Detail ausgeblendet');
  ok((await rpc(g1, 'post_list', { p_channel: 'all-crypto' }))[0].hidden === true, 'Autor sieht eigenen ausgeblendeten Beitrag');
  ok((await rpc(null, 'channel_list')).find(x => x.id === 'all-crypto').n === 0, 'Zähler ohne ausgeblendete');
  await err(grpc(g4, 'comment', { p_post: p1, p_name: 'Gast_4', p_body: 'hallo' }), 'no_post', 'Kommentar unter ausgeblendetem Beitrag');
  // Kommentar melden
  const cm = (await rpc(null, 'post_get', { p_id: pg })).list;
  const cb = await rpc(c, 'comment_create', { p_post: pg, p_name: '', p_body: 'Platin-Kommentar' });
  for (const r of [g1, g2, g3]) await rpc(r, 'report_create', { p_type: 'comment', p_id: cb, p_reason: 'sonstiges' });
  ok((await rpc(null, 'post_get', { p_id: pg })).list.length === cm.length, 'gemeldeter Kommentar ausgeblendet');

  // ---- Admin
  await err(rpc(a, 'admin_reports'), 'not_admin', 'Nicht-Admin sieht keine Meldungen');
  await err(rpc(a, 'admin_ban', { p_user: g1, p_ban: true }), 'not_admin', 'Nicht-Admin sperrt');
  await db.query('update public.profiles set is_admin = true where id = (select id from auth.users where email = $1)', ['admin@x.de']);
  ok((await rpc(adm, 'community_me')).admin === true, 'Admin markiert (SQL aus schema.sql)');
  let rep = await rpc(adm, 'admin_reports');
  ok(rep.length === 2 && rep.some(x => x.type === 'post' && x.id === p1 && x.reasons.spam === 1 && x.reasons.anlage === 1 && x.notes[0] === 'verspricht 1000 %') && rep.some(x => x.type === 'comment' && x.id === cb), 'Admin-Liste mit Gründen');
  ok((await rpc(adm, 'post_list', { p_channel: 'all-crypto' })).length === 1, 'Admin sieht Ausgeblendetes');
  await rpc(adm, 'admin_release', { p_type: 'post', p_id: p1 });
  ok((await rpc(null, 'post_list', { p_channel: 'all-crypto' })).length === 1, 'freigegeben wieder sichtbar');
  ok((await rpc(adm, 'admin_reports')).length === 1, 'erledigte Meldung weg');
  await rpc(adm, 'comment_delete', { p_id: cb });
  ok((await rpc(adm, 'admin_reports')).length === 0, 'Admin löscht Kommentar');
  ok((await rpc(adm, 'post_delete', { p_id: pg })) === null, 'Admin löscht fremden Beitrag');
  ok((await rpc(null, 'post_list', { p_channel: 'gold-aktien' })).length === 0, 'Beitrag weg');
  ok((await as(adm, tx => tx.query('select action from public.admin_log order by id'))).rows.map(r => r.action).join() === 'release,comment_delete,post_delete', 'Admin-Protokoll');
  // Sperren (Gerät = Gast, Konto)
  await rpc(adm, 'admin_ban', { p_user: g4, p_ban: true });
  await err(grpc(g4, 'post', { p_channel: 'all-crypto', p_name: 'Gast_4', p_title: 'Gesperrt', p_body: 'x', p_kind: 'text' }), 'banned', 'gesperrtes Gerät postet');
  await err(rpc(g4, 'report_create', { p_type: 'post', p_id: p1, p_reason: 'spam' }), 'banned', 'gesperrtes Gerät meldet');
  ok((await as(g4, tx => tx.query("insert into storage.objects (bucket_id, name) values ('community', $1)", [g4 + '/x.jpg'])).then(() => 1, () => 0)) === 0, 'gesperrtes Gerät lädt nicht hoch');
  await rpc(adm, 'admin_ban', { p_user: g4, p_ban: false });
  ok((await grpc(g4, 'post', { p_channel: 'all-crypto', p_name: 'Gast_4', p_title: 'Wieder frei', p_body: 'x', p_kind: 'text' })) > 0, 'entsperrt postet wieder');
  // Gesperrte Nutzer (02.12.2026): Grund, Liste, Verlauf nur für den Admin
  await rpc(adm, 'admin_ban', { p_user: g4, p_ban: true, p_reason: 'Spam in drei Chats' });
  await rpc(adm, 'admin_ban', { p_user: c, p_ban: true });
  let bl = await rpc(adm, 'admin_banned');
  ok(bl.length === 2 && bl.some(x => x.id === g4 && x.anon && x.reason === 'Spam in drei Chats' && x.since) && bl.some(x => x.id === c && !x.anon && x.reason === null), 'Liste der Gesperrten: ' + JSON.stringify(bl));
  await err(rpc(a, 'admin_banned'), 'not_admin', 'Nicht-Admin sieht Gesperrte');
  await err(rpc(a, 'admin_user', { p_user: g4 }), 'not_admin', 'Nicht-Admin sieht Sperr-Verlauf');
  ok((await as(a, tx => tx.query('select * from public.ban_log'))).rows.length === 0, 'ban_log für andere unsichtbar');
  await rpc(adm, 'admin_ban', { p_user: c, p_ban: false });
  let au = await rpc(adm, 'admin_user', { p_user: g4 });
  ok(au.banned && au.bans.length === 2 && au.bans[0].until === null && au.bans[0].reason === 'Spam in drei Chats' && au.bans[1].until, 'Verlauf Gerät: ' + JSON.stringify(au.bans));
  au = await rpc(adm, 'admin_user', { p_user: c });
  ok(!au.banned && au.bans.length === 1 && au.bans[0].until, 'Verlauf Konto nach Entsperren');
  await rpc(adm, 'admin_ban', { p_user: g4, p_ban: true }); // doppelt sperren: keine zweite Zeile
  ok((await rpc(adm, 'admin_user', { p_user: g4 })).bans.length === 2, 'erneutes Sperren ohne doppelte Zeile');
  bl = await rpc(adm, 'admin_banned');
  ok(bl.length === 1 && bl[0].id === g4, 'nach Entsperren nur noch einer');
  await rpc(adm, 'admin_ban', { p_user: g4, p_ban: false });
  // Konto löschen (nur Konten)
  const del = await user(false, 'weg@x.de');
  await rpc(del, 'profile_set_name', { p_name: 'Wegmann' });
  await rpc(del, 'progress_save', { p_data: { progress: { pts: 300, streak: 1 } }, p_mode: 'merge' });
  await err(rpc(g3, 'account_delete'), 'need_account', 'Gast löscht Konto');
  await err(rpc(null, 'account_delete'), 'permission denied', 'ohne Anmeldung Konto löschen');
  await rpc(del, 'account_delete');
  ok((await db.query('select 1 from auth.users where id = $1', [del])).rows.length === 0 && (await db.query('select 1 from public.profiles where id = $1', [del])).rows.length === 0, 'Konto gelöscht samt Profil');
  ok((await db.query('select 1 from public.progress where user_id = $1', [del])).rows.length === 0, 'Fortschritt mit dem Konto gelöscht');
  // Rang zurücksetzen
  await rpc(adm, 'admin_rank', { p_user: a, p_reset: true });
  ok((await rpc(a, 'community_me')).rank === 0, 'Rang zurückgesetzt');
  await rpc(a, 'sync_level', { p_level: 80 });
  ok((await rpc(a, 'community_me')).rank === 0, 'Level hebt gesperrten Rang nicht');
  await err(rpc(a, 'post_create', { p_channel: 'gold-crypto', p_name: '', p_title: 'Wieder Gold?', p_body: 'x', p_kind: 'text' }), 'need_rank', 'zurückgesetzt in Gold+');
  await err(rpc(c, 'uprank', { p_target: a }), 'target_capped', 'Upranken über die Admin-Grenze');
  await rpc(adm, 'admin_rank', { p_user: a, p_reset: false });
  ok((await rpc(a, 'community_me')).rank === 4, 'Grenze aufgehoben: Rang aus Level');

  // ---- Storage: nur eigener Ordner, höchstens 15 je Tag
  const up = (u, name) => as(u, tx => tx.query("insert into storage.objects (bucket_id, name, owner) values ('community', $1, $2)", [name, u])).then(() => true, () => false);
  ok(await up(g3, g3 + '/1.jpg'), 'Upload in eigenen Ordner');
  ok(!(await up(g3, g1 + '/1.jpg')), 'Upload in fremden Ordner');
  ok(!(await up(null, 'x/1.jpg')), 'Upload ohne Anmeldung');
  for (let i = 2; i <= 15; i++) await up(g3, g3 + '/' + i + '.jpg');
  ok(!(await up(g3, g3 + '/16.jpg')), '16. Upload am Tag');
  ok((await as(g1, tx => tx.query("delete from storage.objects where name like $1 returning id", [g3 + '/%']))).rows.length === 0, 'fremde Bilder nicht löschbar');
  ok((await as(g3, tx => tx.query("delete from storage.objects where name = $1 returning id", [g3 + '/1.jpg']))).rows.length === 1, 'eigenes Bild löschbar');
  ok((await as(adm, tx => tx.query("delete from storage.objects where name = $1 returning id", [g3 + '/2.jpg']))).rows.length === 1, 'Admin löscht Bild');
  ok((await rpc(null, 'ping')) === 7, 'ping');

  console.log((fails ? fails + ' Fehler' : 'Alle ' + n + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
