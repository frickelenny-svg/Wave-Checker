// Test der Emoji-Reaktionen in der Datenbank, ohne Browser (07.12.2026, Lenny): supabase/schema.sql in PGlite mit Supabase-Nachbau.
// Prüft: setzen und zurücknehmen (je Person und Emoji eine, mehrere Emojis erlaubt), Anzahl, „me“, Namen (@Name), nur Konten (Gast, ohne Anmeldung,
// gesperrt), feste Auswahl, ausgeblendete Inhalte, direkt einfügen/löschen verboten (RLS), Lesen nur wer den Inhalt lesen darf (Privatchat nur die
// zwei Teilnehmer, auch nicht der Admin; Gast ohne Anmeldung liest Beiträge), Privatnachricht nur unter Freunden, Rate-Limit, Löschen nimmt die
// Reaktionen mit (Beitrag, Kommentar, Nachricht, Konto), Echtzeit-Veröffentlichung, kein Push.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/reaktionen-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log('FEHLER: ' + m); } };
const err = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler, erwartet ' + code + ')'); } catch (e) { ok(String(e.message).includes(code), m + ' (erwartet ' + code + ', bekam ' + e.message + ')'); } };

(async () => {
  const t0 = Date.now();
  const { db, as, rpc, grpc, user } = await makeDb();
  const q = async (sql, a) => (await db.query(sql, a || [])).rows;
  const A = await user(false, 'a@x.de'), B = await user(false, 'b@x.de'), C = await user(false, 'c@x.de'), adm = await user(false, 'adm@x.de'), g = await user(true);
  await rpc(A, 'handle_set', { p_handle: 'Anna_EW' }); await rpc(B, 'handle_set', { p_handle: 'BenTrader' }); await rpc(C, 'handle_set', { p_handle: 'Cleo99' });
  await rpc(adm, 'handle_set', { p_handle: 'Lenny_W' }); await q('update public.profiles set is_admin = true where id = $1', [adm]);
  await rpc(g, 'community_me');
  const post = await rpc(A, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC Welle 4?', p_body: 'Was meint ihr?', p_kind: 'text' });
  const com = await grpc(g, 'comment', { p_post: post, p_name: 'Gast_Lisa', p_body: 'Sieht gut aus.' });
  const tog = (u, t, id, e) => rpc(u, 'react_toggle', { p_type: t, p_id: id, p_emoji: e });
  const list = (u, t, ids) => rpc(u, 'react_list', { p_type: t, p_ids: ids });

  // ---- setzen, zweites Emoji, zweite Person, zurücknehmen
  let r = await tog(B, 'post', post, 'fire');
  ok(r.on === true && r.r.fire.n === 1 && r.r.fire.me === true && r.r.fire.who.join() === '@BenTrader', 'erste Reaktion: ' + JSON.stringify(r));
  r = await tog(B, 'post', post, 'like'); ok(r.on && r.r.like.n === 1 && r.r.fire.n === 1, 'zweites Emoji derselben Person');
  r = await tog(C, 'post', post, 'fire'); ok(r.r.fire.n === 2 && r.r.fire.who.join() === '@BenTrader,@Cleo99', 'zweite Person: ' + JSON.stringify(r.r.fire));
  let L = await list(A, 'post', [post]); ok(L[post].fire.n === 2 && L[post].fire.me === false && L[post].like.n === 1, 'Liste aus Sicht der Verfasserin');
  r = await tog(B, 'post', post, 'fire'); ok(r.on === false && r.r.fire.n === 1 && r.r.fire.me === false && r.r.fire.who.join() === '@Cleo99', 'zurückgenommen');
  ok((await q('select count(*)::int n from public.reactions where post_id = $1 and user_id = $2 and emoji = $3', [post, B, 'fire']))[0].n === 0, 'Zeile gelöscht');
  r = await tog(B, 'post', post, 'fire'); ok(r.on && r.r.fire.n === 2, 'wieder gesetzt');
  await err(as(B, tx => tx.query("insert into public.reactions (user_id, post_id, emoji) values ($1, $2, 'fire')", [B, post])), 'permission denied', 'direkt einfügen');
  await err(as(B, tx => tx.query('delete from public.reactions where user_id = $1', [C])), 'permission denied', 'fremde direkt löschen');
  await err(as(B, tx => tx.query('delete from public.reactions where user_id = $1', [B])), 'permission denied', 'eigene direkt löschen (nur über react_toggle)');
  try { await q("insert into public.reactions (user_id, post_id, emoji) values ($1, $2, 'fire')", [B, post]); ok(false, 'doppelte Reaktion möglich'); } catch (e) { ok(/unique|duplicate/.test(e.message), 'eindeutig je Person und Emoji'); }
  // ---- Regeln
  await err(tog(g, 'post', post, 'like'), 'need_account', 'Gast reagiert');
  await err(tog(null, 'post', post, 'like'), 'permission denied', 'ohne Anmeldung (kein Ausführungsrecht)');
  await err(tog(A, 'post', post, 'smile'), 'bad_emoji', 'freies Emoji');
  await err(tog(A, 'post', post, '👍'), 'bad_emoji', 'Emoji-Zeichen statt Schlüssel');
  await err(tog(A, 'thread', post, 'like'), 'bad_args', 'falscher Typ');
  await err(tog(A, 'post', 999999, 'like'), 'no_target', 'Beitrag gibt es nicht');
  ok((await list(null, 'post', [post]))[post].fire.n === 2, 'Gast ohne Anmeldung liest Reaktionen');
  ok((await list(g, 'comment', [com])), 'Gast liest Kommentar-Reaktionen');
  r = await tog(A, 'comment', com, 'heart'); ok(r.on && r.r.heart.who.join() === '@Anna_EW', 'Reaktion auf Kommentar (Antwort)');
  await q('update public.profiles set banned = true where id = $1', [C]);
  await err(tog(C, 'post', post, 'lol'), 'banned', 'gesperrt'); await q('update public.profiles set banned = false where id = $1', [C]);
  // ausgeblendet: nicht reagieren, Reaktionen nur für Verfasserin und Admin lesbar
  await q('update public.posts set hidden = true where id = $1', [post]);
  await err(tog(B, 'post', post, 'lol'), 'no_target', 'ausgeblendeter Beitrag');
  ok(!(await list(B, 'post', [post]))[post] && !(await list(B, 'comment', [com]))[com], 'ausgeblendet: Leser sehen keine Reaktionen');
  ok(!!(await list(A, 'post', [post]))[post] && !!(await list(adm, 'post', [post]))[post], 'ausgeblendet: Verfasserin und Admin sehen sie');
  ok((await as(B, tx => tx.query('select * from public.reactions where post_id = $1', [post]))).rows.length === 0, 'RLS: ausgeblendet direkt nicht lesbar');
  await q('update public.posts set hidden = false where id = $1', [post]);
  ok((await as(null, tx => tx.query('select * from public.reactions where post_id = $1', [post]))).rows.length === 3, 'RLS: ohne Anmeldung direkt lesbar (Echtzeit)');

  // ---- Privatchat
  await rpc(A, 'friend_request', { p_user: B }); const chat = await rpc(B, 'friend_accept', { p_user: A });
  const msg = (await rpc(A, 'dm_send', { p_chat: chat, p_body: 'Welle 4 als Flat?' })).id;
  r = await tog(B, 'msg', msg, 'think'); ok(r.on && r.r.think.n === 1, 'Reaktion auf Privatnachricht');
  r = await tog(A, 'msg', msg, 'think'); ok(r.r.think.n === 2 && r.r.think.me, 'eigene Nachricht: auch Absenderin reagiert');
  await err(tog(C, 'msg', msg, 'like'), 'no_target', 'Dritte reagiert im fremden Chat');
  ok(!(await list(C, 'msg', [msg]))[msg], 'Dritte liest keine Reaktionen (react_list)');
  ok(!(await list(adm, 'msg', [msg]))[msg], 'Admin liest keine Privatchat-Reaktionen');
  ok(!(await list(null, 'msg', [msg]))[msg] && !(await list(g, 'msg', [msg]))[msg], 'Gast liest keine Privatchat-Reaktionen');
  for (const u of [C, adm, g, null]) ok((await as(u, tx => tx.query('select * from public.reactions where msg_id is not null'))).rows.length === 0, 'RLS: Privatchat-Reaktion unsichtbar für ' + u);
  ok((await as(B, tx => tx.query('select * from public.reactions where msg_id = $1', [msg]))).rows.length === 2, 'RLS: Teilnehmer lesen sie');
  await rpc(A, 'friend_remove', { p_user: B });
  await err(tog(B, 'msg', msg, 'fire'), 'not_friends', 'nach Ende der Freundschaft');
  ok((await list(B, 'msg', [msg]))[msg].think.n === 2, 'Verlauf bleibt lesbar');
  await rpc(A, 'friend_request', { p_user: B }); await rpc(B, 'friend_accept', { p_user: A }); await rpc(A, 'user_block', { p_user: B });
  await err(tog(B, 'msg', msg, 'fire'), 'blocked', 'blockiert'); await rpc(A, 'user_unblock', { p_user: B });

  // ---- Rate-Limit: 60 neue je Minute
  const P2 = []; for (let i = 0; i < 11; i++) P2.push(await rpc(B, 'post_create', { p_channel: 'all-aktien', p_name: '', p_title: 'Beitrag ' + i, p_body: 'x', p_kind: 'text' }));
  await q("update public.reactions set created_at = now() - interval '2 minutes'");
  const E = ['like', 'heart', 'lol', 'fire', 'target', 'think']; let k = 0;
  for (const p of P2) for (const e of E) { if (k++ < 60) await tog(C, 'post', p, e); }
  await err(tog(C, 'post', P2[10], 'think'), 'limit_react', '61. Reaktion in einer Minute');
  r = await tog(C, 'post', P2[0], 'like'); ok(r.on === false, 'zurücknehmen geht trotz Limit');
  ok(Object.keys((await list(A, 'post', P2))).length === 10, 'Liste für mehrere Beiträge');
  await err(list(A, 'post', Array.from({ length: 201 }, (_, i) => i + 1)), 'bad_args', 'höchstens 200 auf einmal');

  // ---- Löschen nimmt Reaktionen mit
  const cnt = async w => (await q('select count(*)::int n from public.reactions where ' + w))[0].n;
  await rpc(A, 'comment_delete', { p_id: com }).catch(async () => rpc(adm, 'comment_delete', { p_id: com }));
  ok(await cnt('comment_id = ' + com) === 0, 'Kommentar gelöscht → Reaktionen weg');
  const com2 = await rpc(C, 'comment_create', { p_post: post, p_name: '', p_body: 'Noch einer' }); await tog(B, 'comment', com2, 'lol');
  await rpc(A, 'post_delete', { p_id: post });
  ok(await cnt('post_id = ' + post) === 0 && await cnt('comment_id = ' + com2) === 0, 'Beitrag gelöscht → Reaktionen auf Beitrag und Kommentare weg');
  await q('delete from public.dm_messages where id = $1', [msg]);
  ok(await cnt('msg_id = ' + msg) === 0, 'Nachricht gelöscht → Reaktionen weg');
  const before = await cnt('user_id = \'' + C + '\'');
  await as(C, tx => tx.query('select public.account_delete()'));
  ok(before > 0 && await cnt('user_id = \'' + C + '\'') === 0, 'Konto gelöscht → eigene Reaktionen weg');

  // ---- Echtzeit, kein Push
  ok((await q("select tablename from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'reactions'")).length === 1, 'Echtzeit-Veröffentlichung');
  ok((await q("select tgname from pg_trigger where tgrelid = 'public.reactions'::regclass and not tgisinternal")).length === 0, 'kein Trigger (kein Push)');
  ok((await q("select provolatile v from pg_proc where proname = 'react_list'"))[0].v === 's', 'react_list stable (lesend)');

  console.log((fails ? fails + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
