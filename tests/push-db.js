// Test „Push-Mitteilungen“ ohne Browser (02.12.2026, Lenny): supabase/schema.sql in PGlite (wie tests/community-db.js) und die echte
// Edge Function supabase/functions/push-senden/index.ts (Node streicht die Typen) gegen einen nachgebauten Push-Dienst.
// Prüft: Abos nur für Konten, nur eigene lesbar (RLS), kein direktes Schreiben, Gerät wechselt das Konto, höchstens 10 Geräte; Trigger legen
// Einträge nur mit Abo an und stoßen pg_net mit Schlüssel an; Verschlüsselung (RFC 8291) und VAPID-Unterschrift; Texte und Ziele für
// Nachricht, Bild, PDF, mehrere Nachrichten (zusammengefasst), Anfrage, angenommene Anfrage, Kommentar; keine Mitteilung bei gelesenem
// bzw. offenem Chat, eigener Aktion, Gast-Beitrag, Blockierung, zurückgezogener Anfrage, ausgeschalteter Einstellung; 404/410 löscht das
// Abo; falscher Schlüssel; „Alle aus“; Konto löschen; Fehler in pg_net halten das Senden nicht auf.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/push-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
const { makeUa, makeFn } = require('./push/hilfe');

(async () => {
  const t0 = Date.now(); let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const rej = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler)'); } catch (e) { ok(!code || e.message.includes(code), m + ': ' + e.message); } };
  const D = await makeDb(), q = async (s, a) => (await D.db.query(s, a || [])).rows;
  const acct = async (mail, handle) => { const id = await D.user(false, mail); await D.rpc(id, 'handle_set', { p_handle: handle }); return id; };
  const ben = await acct('ben@x.de', 'WaveHunter'), anna = await acct('anna@x.de', 'Anna_W'), cleo = await acct('cleo@x.de', 'Cleo99'), gast = await D.user(true);
  const U = { ben: await makeUa('ben'), ben2: await makeUa('ben2'), anna: await makeUa('anna'), cleo: await makeUa('cleo') };
  const F = await makeFn(D, () => Object.values(U));
  const sub = (uid, ua, dev) => D.rpc(uid, 'push_sub_save', { p_endpoint: ua.endpoint, p_p256dh: ua.p256dh, p_auth: ua.auth, p_device: dev || 'PC' });
  const queue = async () => +(await q('select count(*) n from public.push_queue'))[0].n;

  // ---- Abos und Rechte
  await rej(sub(gast, U.cleo), 'need_account', 'Gast darf kein Abo anlegen');
  await rej(D.rpc(null, 'push_state', {}), '', 'ohne Anmeldung kein Zustand');
  await rej(D.rpc(ben, 'push_sub_save', { p_endpoint: 'http://unsicher.test/x', p_p256dh: U.ben.p256dh, p_auth: U.ben.auth }), 'bad_sub', 'nur https-Adressen');
  await sub(ben, U.ben, 'Handy'); await sub(anna, U.anna);
  let st = await D.rpc(ben, 'push_state', { p_endpoint: U.ben.endpoint });
  ok(st.on === true && st.devices === 1 && st.dm && st.req && st.reply, 'Zustand nach dem Einschalten: ' + JSON.stringify(st));
  ok((await D.rpc(ben, 'push_state', { p_endpoint: U.anna.endpoint })).on === false, 'fremde Adresse gilt nicht als meins');
  ok((await D.as(ben, tx => tx.query('select endpoint from public.push_subs'))).rows.map(r => r.endpoint).join() === U.ben.endpoint, 'RLS: Ben liest nur sein Abo');
  ok((await D.as(null, tx => tx.query('select * from public.push_subs')).then(r => r.rows, () => [])).length === 0, 'ohne Anmeldung keine Abos lesbar');
  await rej(D.as(ben, tx => tx.query("insert into public.push_subs (user_id, endpoint, p256dh, auth) values ($1, 'https://x.test/1', 'a', 'b')", [ben])), '', 'direktes Einfügen verboten');
  await rej(D.as(ben, tx => tx.query('select * from public.push_queue')), '', 'Warteschlange nicht lesbar');
  await rej(D.as(ben, tx => tx.query('select * from public.push_cfg')), '', 'Schlüssel nicht lesbar');
  await rej(D.rpc(ben, 'push_claim', { p_key: await F.key() }), '', 'push_claim nur für die Service-Rolle');
  // Gerät wechselt das Konto (anderer Nutzer am selben Gerät)
  const tmp = await makeUa('tmp'); await sub(anna, tmp); await sub(cleo, tmp);
  ok((await q('select user_id from public.push_subs where endpoint = $1', [tmp.endpoint]))[0].user_id === cleo, 'Gerät gehört nach erneutem Speichern Cleo');
  await D.rpc(cleo, 'push_sub_delete', { p_endpoint: tmp.endpoint });
  for (let i = 0; i < 11; i++) await D.rpc(cleo, 'push_sub_save', { p_endpoint: 'https://push.test/viele' + i, p_p256dh: U.cleo.p256dh, p_auth: U.cleo.auth });
  ok(+(await q('select count(*) n from public.push_subs where user_id = $1', [cleo]))[0].n === 10, 'höchstens 10 Geräte je Konto');
  ok(await D.rpc(cleo, 'push_sub_delete', {}) === 10, '„Alle aus“ löscht alle Geräte');

  // ---- Trigger: nur mit Abo, pg_net mit Schlüssel
  await D.rpc(cleo, 'friend_request', { p_user: anna });            // Anna hat ein Abo → Eintrag
  ok(await queue() === 1, 'Anfrage an Anna legt einen Eintrag an');
  const call = (await q('select * from net.calls order by id desc limit 1'))[0];
  ok(call && /functions\/v1\/push-senden$/.test(call.url) && call.headers['x-push-key'] === await F.key() && /^[0-9a-f]{64}$/.test(call.headers['x-push-key']), 'pg_net ruft die Function mit Schlüssel: ' + JSON.stringify(call));
  await D.rpc(anna, 'friend_request', { p_user: gast }).catch(() => {});
  await D.rpc(ben, 'friend_request', { p_user: cleo });              // Cleo ohne Abo → nichts
  ok(await queue() === 1, 'ohne Abo kein Eintrag');

  // ---- Zustellung: Anfrage
  let r = await F.run();
  ok(r.status === 200 && r.new.length === 1 && r.new[0].to === 'anna', 'Anfrage zugestellt: ' + JSON.stringify(r));
  let m = r.new[0] && r.new[0].msg;
  ok(m && m.title === 'Neue Freundschaftsanfrage' && m.body === '@Cleo99 möchte mit dir befreundet sein.' && m.url === '/?community=1&freunde=anfragen' && m.tag === 'req', 'Text Anfrage: ' + JSON.stringify(m));
  ok(r.new[0].topic === 'req', 'Topic gesetzt');
  ok((await F.run()).new.length === 0, 'kein zweites Mal');
  // Anfrage zurückgezogen, bevor sie zugestellt ist → nichts
  await D.rpc(ben, 'friend_request', { p_user: anna }); await D.rpc(ben, 'friend_decline', { p_user: anna });
  ok((await F.run()).new.length === 0, 'zurückgezogene Anfrage nicht gemeldet');
  // angenommen: Cleo bekommt nichts (kein Abo); Anna nimmt an → Cleo hätte ein Abo …
  await sub(cleo, U.cleo);
  await D.rpc(anna, 'friend_accept', { p_user: cleo });
  r = await F.run(); m = r.new[0] && r.new[0].msg;
  const chatAC = (await q('select id from public.dm_chats where (a = $1 and b = $2) or (a = $2 and b = $1)', [anna, cleo]))[0].id;
  ok(r.new.length === 1 && r.new[0].to === 'cleo' && m.title === 'Anfrage angenommen' && m.body === '@Anna_W hat deine Freundschaftsanfrage angenommen.' && m.url === '/?community=1&dm=' + chatAC, 'angenommen: ' + JSON.stringify(r.new));
  // gegenseitig angefragt = sofort Freunde: der zuerst Fragende bekommt „angenommen“
  await D.rpc(ben, 'friend_request', { p_user: anna }); await F.run();
  await D.rpc(anna, 'friend_request', { p_user: ben });
  r = await F.run();
  ok(r.new.length === 1 && r.new[0].to === 'ben' && r.new[0].msg.title === 'Anfrage angenommen', 'gegenseitige Anfrage: ' + JSON.stringify(r.new.map(x => x.to + ' ' + x.msg.title)));

  // ---- Privatnachrichten
  const chat = await D.rpc(ben, 'dm_open', { p_user: anna });
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Hast du dir den Count angesehen?' });
  r = await F.run(); m = r.new[0] && r.new[0].msg;
  ok(r.new.length === 1 && r.new[0].to === 'ben' && m.title === '@Anna_W' && m.body === 'Hast du dir den Count angesehen?' && m.url === '/?community=1&dm=' + chat && m.tag === 'dm-' + chat, 'Nachricht: ' + JSON.stringify(r.new));
  // lang → gekürzt
  await D.rpc(ben, 'dm_list', { p_chat: chat });
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'x'.repeat(50) + ' ' + 'y'.repeat(300) });
  m = (await F.run()).new[0].msg; ok(m.body.length <= 120 && m.body.endsWith('…'), 'langer Text gekürzt: ' + m.body.length);
  await D.rpc(ben, 'dm_list', { p_chat: chat });
  // mehrere kurz hintereinander → eine Mitteilung
  for (const t of ['eins', 'zwei', 'drei']) await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: t });
  r = await F.run();
  ok(r.new.length === 1 && r.new[0].msg.title === '3 neue Nachrichten von @Anna_W' && r.new[0].msg.body === 'drei', 'zusammengefasst: ' + JSON.stringify(r.new.map(x => x.msg)));
  // gelesen, bevor die Function abholt (Chat offen, Echtzeit ruft dm_read) → nichts
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'gesehen?' }); await D.rpc(ben, 'dm_read', { p_chat: chat });
  ok((await F.run()).new.length === 0, 'gelesene Nachricht nicht gemeldet');
  // Chat offen (dm_here) → nichts; verlassen → wieder
  await D.rpc(ben, 'dm_here', { p_chat: chat, p_on: true });
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'offen' });
  ok((await F.run()).new.length === 0, 'offener Chat nicht gemeldet');
  await D.rpc(ben, 'dm_read', { p_chat: chat });
  await rej(D.rpc(cleo, 'dm_here', { p_chat: chat }), 'no_chat', 'dm_here nur für Teilnehmer');
  await q("update public.push_here set at = now() - interval '40 seconds'");
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'vor 40 s offen' });
  ok((await F.run()).new.length === 1, 'nach 35 Sekunden ohne Meldung wieder gemeldet');
  await D.rpc(ben, 'dm_here', { p_chat: chat, p_on: false }); await D.rpc(ben, 'dm_read', { p_chat: chat });
  // Bild und PDF
  for (const [type, want] of [['image', 'hat ein Bild gesendet'], ['pdf', 'hat eine PDF-Datei gesendet']]) {
    const p = chat + '/' + anna + '/f' + type + '.' + (type === 'pdf' ? 'pdf' : 'jpg');
    await q("insert into storage.objects (bucket_id, name, owner) values ('dm', $1, $2)", [p, anna]);
    await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: '', p_file_path: p, p_file_name: 'x', p_file_type: type, p_file_size: 1000 });
    m = (await F.run()).new[0].msg; ok(m && m.title === '@Anna_W' && m.body === want, 'Anhang ' + type + ': ' + JSON.stringify(m));
    await D.rpc(ben, 'dm_read', { p_chat: chat });
  }
  // eigene Nachricht: der Absender bekommt nichts
  await D.rpc(ben, 'dm_send', { p_chat: chat, p_body: 'von mir' });
  r = await F.run(); ok(r.new.length === 1 && r.new[0].to === 'anna', 'nur der Empfänger: ' + JSON.stringify(r.new.map(x => x.to)));
  await D.rpc(anna, 'dm_read', { p_chat: chat });
  // Einstellung Privatnachrichten aus
  await D.rpc(ben, 'push_prefs_set', { p_dm: false, p_req: true, p_reply: true });
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'still' });
  ok((await F.run()).new.length === 0, 'Privatnachrichten aus');
  ok((await D.rpc(ben, 'push_state', { p_endpoint: U.ben.endpoint })).dm === false, 'Einstellung gespeichert');
  await D.rpc(ben, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true }); await D.rpc(ben, 'dm_read', { p_chat: chat });
  // zwei Geräte → zwei Zustellungen
  await sub(ben, U.ben2, 'PC');
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'zwei Geräte' });
  r = await F.run(); ok(r.new.length === 2 && r.new.every(x => x.msg.body === 'zwei Geräte'), 'alle Geräte: ' + r.new.map(x => x.to));
  await D.rpc(ben, 'dm_read', { p_chat: chat });
  // 410 → Abo gelöscht, anderes Gerät bleibt
  F.out.status.ben2 = 410;
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'abgelaufen' });
  r = await F.run(); ok(r.gone === 1 && r.new.length === 1 && r.new[0].to === 'ben', '410: ' + JSON.stringify(r));
  ok(!(await q('select 1 from public.push_subs where endpoint = $1', [U.ben2.endpoint])).length, 'abgelaufenes Abo gelöscht');
  ok((await q('select last_ok from public.push_subs where endpoint = $1', [U.ben.endpoint]))[0].last_ok, 'erfolgreiche Zustellung gemerkt');
  await D.rpc(ben, 'dm_read', { p_chat: chat });
  // Blockiert → nichts (Nachricht vorher geschrieben, dann blockiert)
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'kurz vor dem Blockieren' }); await D.rpc(ben, 'user_block', { p_user: anna });
  ok((await F.run()).new.length === 0, 'Blockierung');
  await D.rpc(ben, 'user_unblock', { p_user: anna }); await D.rpc(anna, 'friend_request', { p_user: ben }); await D.rpc(ben, 'friend_accept', { p_user: anna }); await F.run();

  // ---- Antworten auf eigene Beiträge
  await D.rpc(ben, 'sync_level', { p_level: 10 }); await D.rpc(ben, 'profile_set_name', { p_name: 'Ben' }).catch(() => {});
  const post = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC Welle 4 als Flat?', p_body: 'Was meint ihr?', p_kind: 'text' });
  await D.rpc(ben, 'comment_create', { p_post: post, p_name: '', p_body: 'Nachtrag von mir' });
  ok((await F.run()).new.length === 0, 'eigener Kommentar nicht gemeldet');
  await D.grpc(gast, 'comment', { p_post: post, p_name: 'Gast_Lisa', p_body: 'Sieht nach Flat aus.' });
  r = await F.run(); m = r.new[0] && r.new[0].msg;
  ok(r.new.length === 1 && r.new[0].to === 'ben' && m.title === 'Gast_Lisa hat geantwortet' && m.body === '„BTC Welle 4 als Flat?“: Sieht nach Flat aus.' && m.url === '/?community=1&post=' + post, 'Antwort: ' + JSON.stringify(r.new));
  await D.rpc(anna, 'comment_create', { p_post: post, p_name: '', p_body: 'Eher Zigzag.' }); await D.rpc(cleo, 'comment_create', { p_post: post, p_name: '', p_body: 'Oder Dreieck.' });
  m = (await F.run()).new[0].msg; ok(m.title === '2 neue Antworten auf „BTC Welle 4 als Flat?“' && /Oder Dreieck/.test(m.body), 'Antworten zusammengefasst: ' + JSON.stringify(m));
  await D.rpc(ben, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: false });
  await D.rpc(anna, 'comment_create', { p_post: post, p_name: '', p_body: 'Noch was.' });
  ok((await F.run()).new.length === 0, 'Antworten aus');
  // Gast-Beitrag: niemand zum Benachrichtigen
  const gp = await D.grpc(gast, 'post', { p_channel: 'all-crypto', p_name: 'Gast_Tom', p_title: 'Gast fragt', p_body: 'Welle 3?', p_kind: 'text' });
  const q0 = await queue(); await D.rpc(anna, 'comment_create', { p_post: gp, p_name: '', p_body: 'Antwort' });
  ok(await queue() === q0, 'Gast-Beitrag legt keinen Eintrag an');

  // ---- Schlüssel, Aufruf, Ausfälle
  ok((await F.run('0'.repeat(64))).status === 401, 'falscher Schlüssel → 401');
  ok((await F.handle({})).status === 401, 'Aufruf ohne Schlüssel → 401');
  ok((await F.handle({ 'x-push-key': await F.key() })).status === 200, 'Aufruf mit Schlüssel → 200');
  await q("create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language plpgsql as $$ begin raise exception 'pg_net kaputt'; end $$");
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'trotz Ausfall' }).then(() => ok(true, ''), e => ok(false, 'Ausfall von pg_net hält das Senden auf: ' + e.message));
  ok((await F.run()).new.length === 1, 'Eintrag trotzdem zugestellt');
  ok(F.out.bad.length === 0, 'Zustellungen fehlerhaft: ' + F.out.bad.join('; '));
  // Konto löschen entfernt Abos und Einstellungen
  await D.rpc(anna, 'account_delete');
  ok(!(await q('select 1 from public.push_subs where user_id = $1 union all select 1 from public.push_prefs where user_id = $1', [anna])).length, 'Konto löschen entfernt Abos');

  console.log(bad ? bad + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Alle ' + n + ' Prüfungen bestanden', '(' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
