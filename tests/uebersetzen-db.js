// Nutzertexte übersetzen mit DeepL (09.12.2026, Lenny): ohne Browser. supabase/schema.sql in PGlite, echte Edge Function uebersetzen, DeepL-Attrappe.
// Prüft: deutscher Beitrag für ein englisches Konto, Zwischenspeicher (zweites Mal und für andere Leser kein neuer DeepL-Aufruf), Kommentar, Privatchat
// (nur Mitglieder), Gast und ohne Anmeldung, gleiche Sprache, ausgeblendete Beiträge, Grenze 50 je Tag (nur neue Übersetzungen), Fehler von DeepL,
// geänderter Text wird neu übersetzt, Löschen entfernt die Übersetzungen, Tabellen für Nutzer nicht lesbar.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/uebersetzen-db.js, rund 3 s
const { makeDb } = require('./community/pg');
const { makeTrFn } = require('./community/uebersetzen-fn');

(async () => {
  const t0 = Date.now(); let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const D = await makeDb(), q = async (s, a) => (await D.db.query(s, a || [])).rows;
  const acct = async (mail, handle, l) => { const id = await D.user(false, mail); await D.rpc(id, 'handle_set', { p_handle: handle });
    if (l) await D.rpc(id, 'progress_save', { p_data: { lang: { [l]: Date.now() } }, p_mode: 'save' }); return id; };
  const anna = await acct('anna@x.de', 'Anna_W', 'de'), ben = await acct('ben@x.de', 'BenTrader', 'en'), cleo = await acct('cleo@x.de', 'Cleo99', 'en');
  const gast = await D.user(true); await D.rpc(gast, 'community_me');
  const T = await makeTrFn(D);

  // Deutscher Beitrag, englischer Leser
  const post = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Ist das eine Welle 3?', p_body: 'Ich bin mir nicht sicher, die Welle 4 ist sehr flach.', p_kind: 'text' });
  ok((await D.rpc(null, 'post_get', { p_id: post })).lang === 'de', 'Beitrag als deutsch gespeichert');
  let r = await T.call(ben, { kind: 'post', id: post, lang: 'en' });
  ok(r.status === 200 && r.body.title === '[EN] Ist das eine Welle 3?' && r.body.body === '[EN] Ich bin mir nicht sicher, die Welle 4 ist sehr flach.' && r.body.cached === false, 'Beitrag übersetzt: ' + JSON.stringify(r));
  ok(T.calls === 1 && T.texts.length === 2, 'ein DeepL-Aufruf für Titel und Text');
  r = await T.call(ben, { kind: 'post', id: post, lang: 'en' });
  ok(r.status === 200 && r.body.cached === true && r.body.body.startsWith('[EN] ') && T.calls === 1, 'zweites Mal aus dem Zwischenspeicher: ' + JSON.stringify(r));
  r = await T.call(cleo, { kind: 'post', id: post, lang: 'en' });
  ok(r.body.cached === true && T.calls === 1, 'anderer Leser: ebenfalls Zwischenspeicher');
  const logs = await q('select user_id, count(*)::int n from public.translate_log group by user_id');
  ok(logs.length === 1 && logs[0].user_id === ben && logs[0].n === 1, 'gezählt wird nur die neue Übersetzung: ' + JSON.stringify(logs));

  // Kommentar
  const com = await D.rpc(ben, 'comment_create', { p_post: post, p_name: '', p_body: 'I think wave 4 is a running flat, not a zigzag.' });
  r = await T.call(anna, { kind: 'comment', id: com, lang: 'de' });
  ok(r.status === 200 && r.body.body === '[DE] I think wave 4 is a running flat, not a zigzag.' && r.body.title == null, 'Kommentar ins Deutsche: ' + JSON.stringify(r));

  // Gleiche Sprache, Gast, ohne Anmeldung, falsche Eingaben
  r = await T.call(anna, { kind: 'post', id: post, lang: 'de' }); ok(r.status === 400 && r.body.error === 'same_lang', 'gleiche Sprache: ' + JSON.stringify(r));
  r = await T.call(gast, { kind: 'post', id: post, lang: 'en' }); ok(r.status === 403 && r.body.error === 'need_account', 'Gast: need_account');
  r = await T.call(null, { kind: 'post', id: post, lang: 'en' }); ok(r.status === 401 && r.body.error === 'not_signed_in', 'ohne Anmeldung: not_signed_in');
  r = await T.call(ben, { kind: 'x', id: post, lang: 'en' }); ok(r.status === 400 && r.body.error === 'bad_request', 'falsche Art: bad_request');
  r = await T.call(ben, { kind: 'post', id: 999999, lang: 'en' }); ok(r.status === 400 && !r.body.body, 'unbekannter Beitrag: ' + JSON.stringify(r));

  // Privatchat: nur Mitglieder
  await D.rpc(anna, 'friend_request', { p_user: ben }); await D.rpc(ben, 'friend_accept', { p_user: anna });
  const chat = await D.rpc(anna, 'dm_open', { p_user: ben });
  const msg = await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Hallo Ben, wie siehst du den Chart heute?' });
  const mid = typeof msg === 'object' ? msg.id : msg;
  ok((await q('select lang from public.dm_messages where id = $1', [mid]))[0].lang === 'de', 'Nachricht als deutsch gespeichert');
  const c0 = T.calls;
  r = await T.call(ben, { kind: 'dm', id: mid, lang: 'en' });
  ok(r.status === 200 && r.body.body === '[EN] Hallo Ben, wie siehst du den Chart heute?' && T.calls === c0 + 1, 'Privatnachricht übersetzt: ' + JSON.stringify(r));
  r = await T.call(ben, { kind: 'dm', id: mid, lang: 'en' }); ok(r.body.cached === true && T.calls === c0 + 1, 'Privatnachricht: Zwischenspeicher');
  r = await T.call(cleo, { kind: 'dm', id: mid, lang: 'en' }); ok(r.status === 400 && T.calls === c0 + 1 && !r.body.body, 'Fremder sieht die Privatnachricht nicht: ' + JSON.stringify(r));

  // Ausgeblendeter Beitrag
  const hid = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Versteckt', p_body: 'Das ist nur ein Test für die Moderation.', p_kind: 'text' });
  await q('update public.posts set hidden = true where id = $1', [hid]);
  r = await T.call(ben, { kind: 'post', id: hid, lang: 'en' }); ok(r.status === 400 && !r.body.body, 'ausgeblendeter Beitrag: nicht übersetzt');

  // Geänderter Text wird neu übersetzt (Prüfsumme)
  await q("update public.comments set body = 'Ich denke, Welle 4 ist ein Dreieck.' where id = $1", [com]);
  // englischer Kommentar wurde deutsch: für englische Leser jetzt übersetzbar
  await q("update public.comments set lang = 'de' where id = $1", [com]);
  const c1 = T.calls; r = await T.call(cleo, { kind: 'comment', id: com, lang: 'en' });
  ok(r.body.body === '[EN] Ich denke, Welle 4 ist ein Dreieck.' && r.body.cached === false && T.calls === c1 + 1, 'geänderter Text neu übersetzt');

  // Fehler von DeepL
  const p2 = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Welle 5 kürzer als Welle 3', p_body: 'Was meint ihr dazu?', p_kind: 'text' });
  for (const [st, code] of [[456, 'tr_quota'], [429, 'tr_busy'], [500, 'tr_failed']]) { T.status = st; r = await T.call(ben, { kind: 'post', id: p2, lang: 'en' }); ok(r.body.error === code, 'DeepL ' + st + ' → ' + code + ': ' + JSON.stringify(r)); }
  T.status = 200; T.key = ''; r = await T.call(ben, { kind: 'post', id: p2, lang: 'en' }); ok(r.body.error === 'tr_config', 'ohne DEEPL_KEY: tr_config');
  T.key = 'test-key:fx';
  ok(!(await q('select 1 from public.translations where kind = $1 and item_id = $2', ['post', p2])).length, 'Fehler speichern nichts');

  // Grenze 50 je Tag (nur neue Übersetzungen)
  const used = (await q('select count(*)::int n from public.translate_log where user_id = $1', [ben]))[0].n;
  for (let i = used; i < 50; i++) { const id = (await q("insert into public.posts (channel_id, author_id, author_name, title, body, kind) values ('all-crypto', $1, 'Anna_W', 'Frage', $2, 'text') returning id", [anna, 'Wie zähle ich die Welle ' + i + '?']))[0].id;
    r = await T.call(ben, { kind: 'post', id, lang: 'en' }); if (r.status !== 200) { ok(false, 'Übersetzung ' + i + ': ' + JSON.stringify(r)); break; } }
  const c2 = T.calls; r = await T.call(ben, { kind: 'post', id: p2, lang: 'en' });
  ok(r.status === 400 && r.body.error === 'limit_translate' && T.calls === c2, '51. Übersetzung: limit_translate ohne DeepL-Aufruf: ' + JSON.stringify(r));
  r = await T.call(ben, { kind: 'post', id: post, lang: 'en' }); ok(r.status === 200 && r.body.cached, 'nach der Grenze: Zwischenspeicher geht weiter');
  r = await T.call(cleo, { kind: 'post', id: p2, lang: 'en' }); ok(r.status === 200 && !r.body.cached, 'andere Nutzer haben eigene Grenze');
  await q("update public.translate_log set at = at - interval '1 day' where user_id = $1", [ben]);
  const p3 = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Neuer Tag', p_body: 'Die Welle 2 ist sehr tief.', p_kind: 'text' });
  r = await T.call(ben, { kind: 'post', id: p3, lang: 'en' }); ok(r.status === 200, 'am nächsten Tag wieder möglich');

  // Rechte und Löschen
  for (const tb of ['translations', 'translate_log']) {
    const x = await D.as(ben, tx => tx.query('select count(*)::int n from public.' + tb)).catch(e => ({ err: e.message }));
    ok(x.err || (x.rows && x.rows[0].n === 0), tb + ' für Nutzer nicht lesbar: ' + JSON.stringify(x.rows || x));
  }
  const rpcDirect = await D.rpc(ben, 'tr_save', { p_uid: ben, p_kind: 'post', p_id: post, p_lang: 'en', p_title: 'x', p_body: 'x', p_chars: 1 }).then(() => 'ok', e => e.message);
  ok(rpcDirect !== 'ok', 'tr_save nur für den Server: ' + rpcDirect);
  await D.rpc(anna, 'post_delete', { p_id: post });
  ok(!(await q("select 1 from public.translations where kind = 'post' and item_id = $1", [post])).length, 'Beitrag gelöscht: Übersetzung weg');

  console.log((bad ? bad + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Alle ' + n + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
