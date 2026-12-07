// Test der Freunde und Privatchats in der Datenbank, ohne Browser (01.12.2026, Lenny): supabase/schema.sql in PGlite mit Supabase-Nachbau.
// Prüft: @Name (Format, frei/vergeben ohne Groß/klein, 30 Tage, reservierte Namen), Suche (Teiltreffer), Anfragen (Limit 20, gegenseitig = Freunde,
// ablehnen, zurückziehen), Beziehung für „Person +“, Chat nur unter Freunden, Ungelesenes, Echtzeit-Veröffentlichung, Rate-Limit 60/min, Dateien
// (Bucket dm privat, 5 MB, nur Bild/PDF, nur eigener Ordner, nur Teilnehmer lesen), Blockieren in beide Richtungen, Dritte lesen nichts (RLS),
// Melden → Admin sieht nur die gemeldeten Nachrichten, Löschjob (90 Tage, Dateien ohne Nachricht), Konto löschen entfernt Nachrichten.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/freunde-db.js   (npm i @electric-sql/pglite)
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

  // ---- @Name
  ok((await rpc(A, 'community_me')).handle === null, 'neues Konto ohne @Namen');
  for (const h of ['ab', 'a'.repeat(21), 'mit leer', 'Ümlaut', 'a.b', 'Admin', 'wavechecker']) ok((await rpc(A, 'handle_check', { p_handle: h })) === 'bad', 'ungültig: ' + h);
  ok((await rpc(A, 'handle_check', { p_handle: 'Anna_EW' })) === 'ok', 'frei');
  await err(rpc(A, 'handle_set', { p_handle: 'a.b' }), 'handle_bad', 'ungültiger @Name');
  await err(rpc(g, 'handle_set', { p_handle: 'GastName' }), 'need_account', 'Gast setzt @Namen');
  ok((await rpc(A, 'handle_set', { p_handle: 'Anna_EW' })) === 'Anna_EW', '@Name gesetzt');
  ok((await rpc(A, 'community_me')).name === 'Anna_EW', 'ohne Anzeigenamen: @Name wird Name');
  ok((await rpc(B, 'handle_check', { p_handle: 'anna_ew' })) === 'taken' && (await rpc(A, 'handle_check', { p_handle: 'ANNA_EW' })) === 'mine', 'vergeben ohne Groß/klein');
  await err(rpc(B, 'handle_set', { p_handle: 'ANNA_ew' }), 'handle_taken', 'doppelt');
  await rpc(B, 'profile_set_name', { p_name: 'Ben Anzeige' });
  await rpc(B, 'handle_set', { p_handle: 'BenTrader' });
  ok((await rpc(B, 'community_me')).name === 'Ben Anzeige', 'vorhandener Name bleibt');
  await rpc(C, 'handle_set', { p_handle: 'Cleo99' }); await rpc(adm, 'handle_set', { p_handle: 'Lenny_W' });
  await err(rpc(A, 'handle_set', { p_handle: 'Anna_Neu' }), 'handle_wait', 'Änderung innerhalb von 30 Tagen');
  await q("update public.profiles set handle_at = now() - interval '31 days' where id = $1", [A]);
  ok((await rpc(A, 'handle_set', { p_handle: 'Anna_Neu' })) === 'Anna_Neu', 'Änderung nach 30 Tagen');
  ok((await rpc(A, 'handle_check', { p_handle: 'Anna_EW' })) === 'ok', 'alter @Name wieder frei');
  const nx = (await rpc(A, 'community_me')).handle_next; ok(new Date(nx) - Date.now() > 29 * 864e5, 'nächste Änderung in 30 Tagen');
  await err(as(A, tx => tx.query("update public.profiles set handle = 'Hack' where id = $1", [A])), 'permission denied', 'direkt ändern');

  // ---- Suche
  await err(rpc(g, 'user_search', { p_q: 'ann' }), 'need_account', 'Gast sucht');
  let s = await rpc(B, 'user_search', { p_q: '@ANN' });
  ok(s.length === 1 && s[0].handle === 'Anna_Neu' && s[0].rel === 'none' && 'rank' in s[0] && !('email' in s[0]), 'Teiltreffer ohne Groß/klein: ' + JSON.stringify(s));
  ok((await rpc(B, 'user_search', { p_q: 'en' })).map(x => x.handle).join() === 'Lenny_W', 'Teiltreffer in der Mitte, ohne sich selbst');
  ok((await rpc(B, 'user_search', { p_q: "%' or 1=1 --" })).length === 0, 'Sonderzeichen');

  // ---- Anfragen
  const D = await user(false, 'd@x.de');
  await err(rpc(D, 'friend_request', { p_user: A }), 'need_handle', 'Anfrage ohne eigenen @Namen');
  await err(rpc(g, 'friend_request', { p_user: A }), 'need_account', 'Gast fragt an');
  await err(rpc(A, 'friend_request', { p_user: g }), 'target_not_account', 'Anfrage an Gast');
  await err(rpc(A, 'friend_request', { p_user: A }), 'not_self', 'an sich selbst');
  ok((await rpc(A, 'friend_request', { p_user: B })) === 'sent', 'Anfrage gesendet');
  ok((await rpc(A, 'friend_request', { p_user: B })) === 'sent', 'doppelt bleibt gesendet');
  ok((await rpc(A, 'user_search', { p_q: 'ben' }))[0].rel === 'sent' && (await rpc(B, 'user_search', { p_q: 'anna' }))[0].rel === 'received', 'rel sent/received');
  let ov = await rpc(B, 'friends_overview');
  ok(ov.req_in.length === 1 && ov.req_in[0].handle === 'Anna_Neu' && ov.badge === 1 && (await rpc(B, 'friends_badge')) === 1, 'Anfrage bei B, Zähler 1');
  ok((await rpc(A, 'friends_overview')).req_out.length === 1, 'gesendete bei A');
  ok((await as(C, tx => tx.query('select * from public.friend_requests'))).rows.length === 0, 'Dritter sieht keine Anfragen');
  ok((await as(B, tx => tx.query('select * from public.friend_requests'))).rows.length === 1, 'Empfänger sieht Anfrage (Echtzeit)');
  await err(as(A, tx => tx.query('insert into public.friend_requests (from_id, to_id) values ($1, $2)', [A, C])), 'permission denied', 'direkt einfügen');
  await err(rpc(A, 'dm_open', { p_user: B }), 'not_friends', 'Chat ohne Freundschaft');
  // annehmen
  await err(rpc(C, 'friend_accept', { p_user: A }), 'no_request', 'annehmen ohne Anfrage');
  const chat = await rpc(B, 'friend_accept', { p_user: A });
  ok(chat > 0 && (await rpc(A, 'dm_open', { p_user: B })) === chat, 'angenommen, ein Chat je Paar');
  ok((await rpc(A, 'user_search', { p_q: 'ben' }))[0].rel === 'friend' && (await rpc(B, 'friends_badge')) === 0, 'Freunde, Zähler 0');
  ok((await rpc(A, 'friends_overview')).chats.length === 1 && (await rpc(A, 'friends_overview')).chats[0].last === null, 'Chat in der Übersicht');
  // gegenseitig = sofort Freunde; ablehnen; zurückziehen
  await rpc(C, 'friend_request', { p_user: adm });
  ok((await rpc(adm, 'friend_request', { p_user: C })) === 'friend', 'gegenseitige Anfrage = Freunde');
  await rpc(C, 'friend_request', { p_user: A }); await rpc(A, 'friend_decline', { p_user: C });
  ok((await rpc(C, 'friends_overview')).req_out.length === 0, 'abgelehnt');
  await rpc(C, 'friend_request', { p_user: A }); await rpc(C, 'friend_decline', { p_user: A });
  ok((await rpc(A, 'friends_overview')).req_in.length === 0, 'zurückgezogen');
  // Limit: 20 offene gesendete
  const many = []; for (let i = 0; i < 21; i++) { const u = await user(false, 'm' + i + '@x.de'); await rpc(u, 'handle_set', { p_handle: 'Viele_' + i }); many.push(u); }
  for (let i = 0; i < 20; i++) await rpc(D, 'handle_set', { p_handle: 'Dora_D' }).catch(() => {});
  for (let i = 0; i < 20; i++) await rpc(D, 'friend_request', { p_user: many[i] });
  await err(rpc(D, 'friend_request', { p_user: many[20] }), 'limit_requests', '21. offene Anfrage');
  await rpc(D, 'friend_decline', { p_user: many[0] });
  ok((await rpc(D, 'friend_request', { p_user: many[20] })) === 'sent', 'nach Zurückziehen wieder möglich');
  // Beziehung für „Person +“
  let rel = await rpc(A, 'user_rel', { p_ids: [B, C, g, A, D] });
  ok(rel[B].rel === 'friend' && rel[C].rel === 'none' && rel[D].rel === 'none' && !rel[g] && !rel[A] && rel[B].handle === 'BenTrader', 'user_rel: ' + JSON.stringify(rel));
  ok((await rpc(null, 'user_rel', { p_ids: [B] }))[B].rel === 'none', 'user_rel ohne Anmeldung');

  // ---- Privatchat
  await err(rpc(C, 'dm_list', { p_chat: chat }), 'no_chat', 'Dritter liest Chat');
  await err(rpc(C, 'dm_send', { p_chat: chat, p_body: 'Hallo' }), 'no_chat', 'Dritter schreibt');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '   ' }), 'need_body', 'leer');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: 'x'.repeat(2001) }), 'too_long', 'zu lang');
  const m1 = await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Hallo Ben, schau mal Welle 4' });
  ok(m1.mine === true && m1.body === 'Hallo Ben, schau mal Welle 4' && m1.file === null, 'Nachricht gesendet');
  await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Zweite' });
  ok((await rpc(B, 'friends_badge')) === 2 && (await rpc(B, 'friends_overview')).chats[0].unread === 2 && (await rpc(A, 'friends_badge')) === 0, 'Ungelesenes 2 bei B, 0 bei A');
  ok((await rpc(B, 'community_me')).badge === 2, 'Zähler in community_me');
  let L = await rpc(B, 'dm_list', { p_chat: chat });
  ok(L.list.length === 2 && L.list[0].mine === false && L.user.handle === 'Anna_Neu' && L.friend === true, 'B liest');
  ok((await rpc(B, 'friends_badge')) === 0, 'gelesen nach dem Öffnen');
  ok((await as(B, tx => tx.query('select * from public.dm_messages'))).rows.length === 2, 'Teilnehmer liest Tabelle (Echtzeit)');
  ok((await as(C, tx => tx.query('select * from public.dm_messages'))).rows.length === 0 && (await as(C, tx => tx.query('select * from public.dm_chats where id = $1', [chat]))).rows.length === 0, 'Dritter liest nichts (RLS)');
  ok((await as(null, tx => tx.query('select * from public.dm_messages')).then(r => r.rows.length, () => 0)) === 0, 'ohne Anmeldung nichts');
  ok((await q("select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by 1")).map(r => r.tablename).join() === 'dm_messages,friend_requests,reactions', 'Echtzeit-Veröffentlichung');
  await err(as(A, tx => tx.query('insert into public.dm_messages (chat_id, sender_id, body) values ($1, $2, $3)', [chat, A, 'direkt'])), 'permission denied', 'direkt schreiben');
  await err(as(A, tx => tx.query('update public.dm_chats set b_read = 0 where id = $1', [chat])), 'permission denied', 'Lesestand ändern');
  // Rate-Limit: 60 je Minute
  for (let i = 0; i < 58; i++) await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Spam ' + i });
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: 'zu viel' }), 'limit_dm', '61. Nachricht in einer Minute');
  await q("update public.dm_messages set created_at = now() - interval '2 minutes' where sender_id = $1", [A]);
  ok(!!(await rpc(A, 'dm_send', { p_chat: chat, p_body: 'wieder frei' })), 'nach einer Minute wieder frei');
  ok((await rpc(B, 'dm_list', { p_chat: chat })).list.length === 50, 'höchstens 50 auf einmal');

  // ---- Dateien (Bucket dm)
  const bk = (await q("select * from storage.buckets where id = 'dm'"))[0];
  ok(bk.public === false && +bk.file_size_limit === 5242880 && bk.allowed_mime_types.join() === 'image/jpeg,image/webp,image/png,application/pdf', 'Bucket privat, 5 MB, Bild/PDF');
  const up = (u, name, ago) => as(u, tx => tx.query("insert into storage.objects (bucket_id, name, owner" + (ago ? ', created_at' : '') + ") values ('dm', $1, $2" + (ago ? ", now() - interval '" + ago + "'" : '') + ')', [name, u])).then(() => true, () => false);
  const fA = chat + '/' + A + '/bild1.jpg', fP = chat + '/' + A + '/notizen.pdf';
  ok(await up(A, fA) && await up(A, fP), 'Upload in eigenen Ordner');
  ok(!(await up(A, chat + '/' + B + '/x.jpg')), 'Upload in fremden Ordner');
  ok(!(await up(C, chat + '/' + C + '/x.jpg')), 'Dritter lädt in fremden Chat');
  ok(!(await up(A, chat + '/' + A + '/../x.jpg')) && !(await up(A, 'x/' + A + '/a.jpg')), 'ungültige Pfade');
  ok(!(await up(g, chat + '/' + g + '/x.jpg')), 'Gast lädt hoch');
  const sees = async (u, name) => (await as(u, tx => tx.query("select name from storage.objects where bucket_id = 'dm' and name = $1", [name]))).rows.length === 1;
  ok(await sees(A, fA) && await sees(B, fA) && !(await sees(C, fA)) && !(await sees(adm, fA)), 'Datei nur für Teilnehmer lesbar (auch nicht Admin)');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: chat + '/' + A + '/fehlt.jpg', p_file_name: 'f.jpg', p_file_type: 'image', p_file_size: 10 }), 'bad_file', 'Datei nicht hochgeladen');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: fA, p_file_name: 'f.exe', p_file_type: 'exe', p_file_size: 10 }), 'file_type', 'falscher Typ');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: fP, p_file_name: 'gross.pdf', p_file_type: 'pdf', p_file_size: 5242881 }), 'file_big', 'über 5 MB');
  const mi = await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Mein Chart', p_file_path: fA, p_file_name: 'chart.jpg', p_file_type: 'image', p_file_size: 120000 });
  const mp = await rpc(A, 'dm_send', { p_chat: chat, p_body: '', p_file_path: fP, p_file_name: 'Regelwerk_Notizen.pdf', p_file_type: 'pdf', p_file_size: 1200000 });
  ok(mi.file.type === 'image' && mi.file.path === fA && mp.file.name === 'Regelwerk_Notizen.pdf', 'Bild und PDF gesendet');
  ok(!(await as(B, tx => tx.query("delete from storage.objects where name = $1 returning id", [fA]))).rows.length, 'fremde Datei nicht löschbar');
  // 50 Dateien je Tag
  for (let i = 0; i < 48; i++) await up(A, chat + '/' + A + '/f' + i + '.jpg');
  ok(!(await up(A, chat + '/' + A + '/f51.jpg')), '51. Datei am Tag');
  await q("delete from storage.objects where name like $1", [chat + '/' + A + '/f%']);

  // ---- Melden: Admin sieht nur gemeldete Chats, nur bis zur Meldung
  await db.query('update public.profiles set is_admin = true where id = $1', [adm]);
  const cA = await rpc(adm, 'dm_open', { p_user: C }); await rpc(C, 'dm_send', { p_chat: cA, p_body: 'Privat zwischen Cleo und Lenny' });
  await err(rpc(C, 'dm_report', { p_chat: chat, p_reason: 'spam' }), 'no_chat', 'Dritter meldet fremden Chat');
  await err(rpc(A, 'admin_dm_reports'), 'not_admin', 'Nicht-Admin');
  ok((await rpc(adm, 'admin_dm_reports')).length === 0, 'ohne Meldung sieht der Admin nichts');
  ok((await as(adm, tx => tx.query('select * from public.dm_messages where chat_id = $1', [chat]))).rows.length === 0, 'Admin liest Tabelle nicht');
  await err(rpc(adm, 'dm_list', { p_chat: chat }), 'no_chat', 'Admin öffnet fremden Chat');
  await rpc(B, 'dm_report', { p_chat: chat, p_reason: 'beleidigend', p_note: 'beleidigt mich' });
  await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Nach der Meldung' });
  let ar = await rpc(adm, 'admin_dm_reports');
  ok(ar.length === 1 && ar[0].chat === chat && ar[0].reasons.beleidigend === 1 && ar[0].notes[0] === 'beleidigt mich', 'Meldung beim Admin');
  ok(ar[0].users.map(u => u.handle).sort().join() === 'Anna_Neu,BenTrader' && ar[0].list.some(m => m.body === 'Mein Chart') && !ar[0].list.some(m => m.body === 'Nach der Meldung'), 'Nachrichten bis zur Meldung');
  ok(!JSON.stringify(ar).includes('Privat zwischen'), 'andere Chats nicht sichtbar');
  ok(await sees(adm, fA) && !(await sees(adm, cA + '/' + C + '/x.jpg')), 'Admin sieht Datei des gemeldeten Chats');
  await rpc(adm, 'admin_dm_resolve', { p_chat: chat });
  ok((await rpc(adm, 'admin_dm_reports')).length === 0 && !(await sees(adm, fA)), 'erledigt: wieder nichts sichtbar');

  // ---- Blockieren
  await rpc(B, 'user_block', { p_user: A });
  ok((await rpc(A, 'user_search', { p_q: 'ben' })).length === 0, 'Blockierter findet Blockierer nicht');
  ok((await rpc(B, 'user_search', { p_q: 'anna' }))[0].rel === 'blocked', 'Blockierer sieht „blocked“');
  ok(!(await rpc(A, 'user_rel', { p_ids: [B] }))[B], 'kein Person+ beim Blockierer');
  await err(rpc(A, 'friend_request', { p_user: B }), 'blocked', 'Anfrage nach Blockieren');
  await err(rpc(B, 'friend_request', { p_user: A }), 'blocked', 'Anfrage des Blockierers');
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: 'Hallo?' }), 'blocked', 'Nachricht nach Blockieren');
  await err(rpc(B, 'dm_send', { p_chat: chat, p_body: 'Hallo?' }), 'blocked', 'Nachricht des Blockierers');
  ok(!(await up(A, chat + '/' + A + '/neu.jpg')) && !(await up(B, chat + '/' + B + '/neu.jpg')), 'Upload nach Blockieren');
  ok((await rpc(A, 'friends_overview')).chats.length === 0 && (await rpc(B, 'friends_overview')).blocked[0].handle === 'Anna_Neu', 'Freundschaft weg, Blockliste');
  await rpc(B, 'user_unblock', { p_user: A });
  ok((await rpc(A, 'friend_request', { p_user: B })) === 'sent', 'nach Aufheben wieder Anfragen');
  await rpc(B, 'friend_accept', { p_user: A });
  ok((await rpc(B, 'dm_list', { p_chat: chat })).list.some(m => m.body === 'Mein Chart'), 'Verlauf bleibt');
  await rpc(A, 'friend_remove', { p_user: B });
  await err(rpc(A, 'dm_send', { p_chat: chat, p_body: 'x' }), 'not_friends', 'nach Freundschaft beenden');

  // ---- Löschjob: 90 Tage ohne Aktivität, Dateien ohne Nachricht
  await err(rpc(A, 'dm_files_due'), 'permission denied', 'Job nur für die Service-Rolle');
  ok((await rpc('service', 'dm_files_due')).length === 0, 'noch nichts fällig');
  await q("update public.dm_chats set last_at = now() - interval '91 days' where id = $1", [chat]);
  let due = await rpc('service', 'dm_files_due');
  ok(due.length === 2 && due.includes(fA) && due.includes(fP), 'Dateien nach 90 Tagen fällig: ' + JSON.stringify(due));
  ok((await rpc('service', 'dm_files_gone', { p_paths: due })) === 2, 'als gelöscht markiert');
  L = await rpc(B, 'dm_list', { p_chat: chat });
  const gi = L.list.find(m => m.id === mi.id);
  ok(gi.body === 'Mein Chart' && gi.file.gone === true && gi.file.path === null, 'Text bleibt, Datei weg');
  ok(await rpc('service', 'dm_cleanup_claim') === true && await rpc('service', 'dm_cleanup_claim') === false, 'Job höchstens einmal pro Stunde');
  // Konto löschen: Nachrichten und Chats weg, Dateien ohne Nachricht werden fällig
  const cAB = await rpc(C, 'dm_open', { p_user: adm }); const fC = cAB + '/' + C + '/c.jpg';
  await up(C, fC, '2 days'); await rpc(C, 'dm_send', { p_chat: cAB, p_body: 'mit Datei', p_file_path: fC, p_file_name: 'c.jpg', p_file_type: 'image', p_file_size: 100 });
  ok(!(await rpc('service', 'dm_files_due')).includes(fC), 'Datei mit Nachricht nicht fällig');
  await q('delete from auth.users where id = $1', [C]);
  ok(+(await q('select count(*) n from public.dm_messages where sender_id = $1', [C]))[0].n === 0 && +(await q('select count(*) n from public.dm_chats where a = $1 or b = $1', [C]))[0].n === 0, 'Konto gelöscht: Nachrichten und Chats weg');
  ok((await rpc('service', 'dm_files_due')).includes(fC), 'Datei des gelöschten Kontos fällig');

  console.log((fails ? fails + ' Fehler' : 'Alle ' + n + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
