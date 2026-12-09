// Englische Version, Etappe 3 (09.12.2026, Lenny): Server-Teil ohne Browser. supabase/schema.sql in PGlite und die echte Edge Function push-senden.
// Prüft: Sprache je Konto aus dem Fortschritt (_user_lang: jüngere Wahl gilt, Gast/ohne Wahl Deutsch); Push an ein englisches und ein deutsches Konto
// (Anfrage, angenommen, Nachricht, mehrere Nachrichten, Antwort, geteilte Prognose als Ereignis), alle Arten von message() in beiden Sprachen mit
// Zahlenformat; geteilte Prognose ohne fertigen Satz (body leer, Chatliste mit Ereignis); Umwandlung alter Nachrichten beim erneuten Ausführen
// von schema.sql; Sprache von Beiträgen, Kommentaren und Nachrichten beim Absenden (Wörter, sonst Sprache des Verfassers).
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/sprache-server.js   (npm i @electric-sql/pglite), rund 3 s
const fs = require('fs'), path = require('path');
const { makeDb } = require('./community/pg');
const { makeUa, makeFn } = require('./push/hilfe');

(async () => {
  const t0 = Date.now(); let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const D = await makeDb(), q = async (s, a) => (await D.db.query(s, a || [])).rows;
  const acct = async (mail, handle) => { const id = await D.user(false, mail); await D.rpc(id, 'handle_set', { p_handle: handle }); return id; };
  const ben = await acct('ben@x.de', 'BenTrader'), anna = await acct('anna@x.de', 'Anna_W'), cleo = await acct('cleo@x.de', 'Cleo99'), gast = await D.user(true);
  await D.rpc(gast, 'community_me');
  const lang = (u, o) => D.rpc(u, 'progress_save', { p_data: { lang: o }, p_mode: 'save' });
  const ul = async u => (await q('select public._user_lang($1) l', [u]))[0].l;

  // ---- Sprache je Konto
  ok(await ul(ben) === 'de' && await ul(gast) === 'de', 'ohne Wahl und Gast: Deutsch');
  await lang(ben, { de: 1000, en: 2000 }); await lang(anna, { de: 3000, en: 2000 });
  ok(await ul(ben) === 'en', 'Ben: jüngere Wahl Englisch');
  ok(await ul(anna) === 'de', 'Anna: jüngere Wahl Deutsch');
  await lang(anna, { en: 2500 }); ok(await ul(anna) === 'de', 'ältere englische Wahl ändert nichts (Zusammenführen je Wert)');

  // ---- Push in beiden Sprachen
  const U = { ben: await makeUa('ben'), anna: await makeUa('anna') };
  const F = await makeFn(D, () => Object.values(U));
  for (const [u, ua] of [[ben, U.ben], [anna, U.anna]]) await D.rpc(u, 'push_sub_save', { p_endpoint: ua.endpoint, p_p256dh: ua.p256dh, p_auth: ua.auth, p_device: 'PC' });
  const got = (r, who) => (r.new.find(x => x.to === who) || {}).msg || {};
  await D.rpc(cleo, 'friend_request', { p_user: ben }); await D.rpc(cleo, 'friend_request', { p_user: anna });
  let r = await F.run();
  ok(got(r, 'ben').title === 'New friend request' && got(r, 'ben').body === '@Cleo99 wants to be your friend.', 'Anfrage an Ben englisch: ' + JSON.stringify(got(r, 'ben')));
  ok(got(r, 'anna').title === 'Neue Freundschaftsanfrage' && got(r, 'anna').body === '@Cleo99 möchte mit dir befreundet sein.', 'Anfrage an Anna deutsch: ' + JSON.stringify(got(r, 'anna')));
  await D.rpc(ben, 'friend_request', { p_user: anna }); await D.rpc(anna, 'friend_accept', { p_user: ben });
  r = await F.run();
  ok(got(r, 'ben').title === 'Request accepted' && got(r, 'ben').body === '@Anna_W accepted your friend request.', 'angenommen, englisch: ' + JSON.stringify(got(r, 'ben')));
  const chat = await D.rpc(ben, 'dm_open', { p_user: anna });
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Hallo Ben, siehst du die Welle 3?' });
  r = await F.run();
  ok(got(r, 'ben').title === '@Anna_W' && got(r, 'ben').body === 'Hallo Ben, siehst du die Welle 3?', 'Nachricht: Text des Nutzers unverändert, Titel = Name');
  await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Eins' }); await D.rpc(anna, 'dm_send', { p_chat: chat, p_body: 'Zwei' });
  r = await F.run();
  ok(/^\d+ new messages from @Anna_W$/.test(got(r, 'ben').title || ''), 'mehrere Nachrichten englisch: ' + got(r, 'ben').title);
  await D.rpc(ben, 'dm_read', { p_chat: chat });
  await D.rpc(ben, 'dm_send', { p_chat: chat, p_body: 'Yes, I see it.' });
  r = await F.run();
  ok(got(r, 'anna').title === '@BenTrader' && got(r, 'anna').body === 'Yes, I see it.', 'Antwort an Anna (deutsch, Text des Nutzers)');
  const post = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Is this wave 3 extended?', p_body: 'What do you think about the count?', p_kind: 'text' });
  await D.rpc(anna, 'comment_create', { p_post: post, p_name: '', p_body: 'Ich glaube, das ist eine Diagonale.' });
  r = await F.run();
  ok(/ replied$/.test(got(r, 'ben').title || '') && got(r, 'ben').body.startsWith('“Is this wave 3 extended?”: '), 'Antwort auf Beitrag englisch: ' + JSON.stringify(got(r, 'ben')));

  // ---- Geteilte Prognose: Ereignis statt Satz, Push je Empfänger in seiner Sprache
  const P = { symbol: 'BTCUSD', market: 'crypto', name: 'Bitcoin', dir: 'up', target: 120000, inval: 90000, horizon: '1m', price: 100000, source: 'binance', src_symbol: 'BTCUSDT' };
  const fa = await D.rpc('service', 'forecast_private_create', { p_uid: anna, p_fc: P, p_note: '', p_chart: null });
  const fb = await D.rpc('service', 'forecast_private_create', { p_uid: ben, p_fc: { ...P, dir: 'down', target: 80000, inval: 110000 }, p_note: '', p_chart: null });
  const m1 = await D.rpc(anna, 'forecast_share_dm', { p_id: fa, p_chat: chat });
  ok(m1.body === '' && m1.fc && m1.fc.symbol === 'BTCUSD' && m1.fc.dir === 'up', 'geteilte Prognose ohne fertigen Satz: ' + JSON.stringify({ body: m1.body }));
  r = await F.run();
  ok(got(r, 'ben').body === 'Forecast BTCUSD ▲ rises', 'Push an Ben: Prognose englisch: ' + JSON.stringify(got(r, 'ben')));
  await D.rpc(ben, 'forecast_share_dm', { p_id: fb, p_chat: chat });
  r = await F.run();
  ok(got(r, 'anna').body === 'Prognose BTCUSD ▼ fällt', 'Push an Anna: Prognose deutsch: ' + JSON.stringify(got(r, 'anna')));
  const fr = await D.rpc(anna, 'friends_overview', {});
  const last = fr && JSON.stringify(fr).match(/"last":\{[^}]*\{[^}]*\}[^}]*\}/);
  ok(last && /"type":"fc"/.test(last[0]) && /"symbol":"BTCUSD"/.test(last[0]) && /"dir":"down"/.test(last[0]), 'Chatliste: letzte Nachricht als Ereignis: ' + (last && last[0]));

  // ---- Umwandlung alter Einträge: schema.sql erneut ausführen
  const old = (await q("insert into public.dm_messages (chat_id, sender_id, body, fc) values ($1, $2, 'Prognose BTCUSD ▲ steigt', $3) returning id", [chat, anna, m1.fc]))[0].id;
  const usr = (await q("insert into public.dm_messages (chat_id, sender_id, body) values ($1, $2, 'Prognose BTC ▲ steigt, oder?') returning id", [chat, anna]))[0].id;
  await D.db.exec(fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8'));
  ok((await q('select body from public.dm_messages where id = $1', [old]))[0].body === '', 'alte Prognose-Nachricht umgewandelt (Text leer, Karte bleibt)');
  ok((await q('select body from public.dm_messages where id = $1', [usr]))[0].body === 'Prognose BTC ▲ steigt, oder?', 'eigener Text eines Nutzers bleibt');
  ok(await ul(ben) === 'en', 'schema.sql zweimal: Sprache bleibt');

  // ---- alle Arten von message() in beiden Sprachen, Zahlenformat
  const M = F.FN.message, it = (o, l) => ({ kind: '', ref: 7, n: 1, actors: 1, actor: '@Cleo99', unread: null, body: null, file: null, who: null, title: null, chat: 3, subs: [], lang: l, ...o });
  const fcIt = l => it({ kind: 'fc', fc: { symbol: 'BTCUSD', market: 'crypto', status: 'hit', post: 9, target: 123456.5, inval: 1.2345 } }, l);
  ok(M(fcIt('en')).title === 'Your BTC forecast reached its target' && M(fcIt('en')).body === 'Target 123,456.5 USD reached. Tap to open the post.', 'Prognose englisch: ' + JSON.stringify(M(fcIt('en'))));
  ok(M(fcIt('de')).title === 'Deine BTC-Prognose hat das Ziel erreicht' && M(fcIt('de')).body === 'Ziel 123.456,5 USD erreicht. Tippe, um den Beitrag zu öffnen.', 'Prognose deutsch: ' + JSON.stringify(M(fcIt('de'))));
  const un = l => M(it({ kind: 'fc', fc: { symbol: 'EURUSD', market: 'fx', status: 'unclear', post: null, private: true, target: 1.1234, inval: 1.0567 } }, l));
  ok(un('en').body === 'Target (1.1234 USD) and invalidation (1.0567 USD) were both reached on the same day.' && un('en').url === '/?prognosen=1', 'unklar englisch: ' + un('en').body);
  ok(un('de').body === 'Ziel (1,1234 USD) und Invalidierung (1,0567 USD) wurden am selben Tag erreicht.', 'unklar deutsch: ' + un('de').body);
  const wk = l => M(it({ kind: 'wk', wk: { n: 12, prev: 8, e: 9, top: 'trk' } }, l));
  ok(wk('en').title === 'Your week in My progress' && wk('en').body === '12 rounds, 75% right on the 1st try (last week: 8). Practiced most: Contracting Triangle.', 'Woche englisch: ' + wk('en').body);
  ok(wk('de').body === '12 Runden, 75 % beim 1. Versuch richtig (Vorwoche: 8). Am meisten geübt: Kontrahierendes Dreieck.', 'Woche deutsch: ' + wk('de').body);
  ok(M(it({ kind: 'wk', wk: { n: 0, prev: 0, e: 0, top: null } }, 'en')).body === "You didn't practice this week. See which patterns are due today.", 'Woche ohne Übung englisch');
  const ff = l => M(it({ kind: 'ff', ff: { answer: 'no new low', pattern: 'fr', rule: 'FR-3' } }, l));
  ok(ff('en').title === 'New scoring report: “no new low” (Regular Flat)' && ff('de').title === 'Neue Wertungsmeldung: ‚no new low‘ (Regular Flat)', 'Wertungsmeldung: ' + ff('en').title);
  const img = l => M(it({ kind: 'dm', file: 'image', unread: 1 }, l)), chartEv = l => M(it({ kind: 'dm', unread: 2, ev: { typ: 'chart' } }, l));
  ok(img('en').body === 'sent an image' && img('de').body === 'hat ein Bild gesendet', 'Bild');
  ok(chartEv('en').body === '@Cleo99 shared a chart' && chartEv('de').title === '2 neue Nachrichten von @Cleo99', 'geteilter Chart: ' + chartEv('en').body);
  const rq = l => M(it({ kind: 'req', n: 3 }, l));
  ok(rq('en').title === '3 new friend requests' && rq('en').body === 'From @Cleo99 and 2 others' && rq('de').body === 'Von @Cleo99 und 2 weiteren', 'mehrere Anfragen');
  ok(M(it({ kind: 'reply', n: 2, who: 'Anna', title: 'Welle 3?', body: 'Ja' }, 'en')).title === '2 new replies to “Welle 3?”', 'mehrere Antworten englisch');
  ok(M(it({ kind: 'req' }, undefined)).title === 'Neue Freundschaftsanfrage', 'ohne Sprache: Deutsch');

  // ---- Sprache von Texten beim Absenden
  const pl = async id => (await q('select lang from public.posts where id = $1', [id]))[0].lang;
  const pDe = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'Ist das eine Welle 3?', p_body: 'Ich bin mir nicht sicher, was meint ihr?', p_kind: 'text' });
  ok(await pl(pDe) === 'de', 'deutscher Beitrag eines englischen Kontos: de');
  ok(await pl(post) === 'en', 'englischer Beitrag: en');
  const pX = await D.rpc(ben, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC 4h', p_body: '👍', p_kind: 'text' });
  const pY = await D.rpc(anna, 'post_create', { p_channel: 'all-crypto', p_name: '', p_title: 'BTC 4h', p_body: '👍', p_kind: 'text' });
  ok(await pl(pX) === 'en' && await pl(pY) === 'de', 'ohne erkennbare Wörter: Sprache des Verfassers');
  const cl = (await q('select lang from public.comments order by id desc limit 1'))[0].lang;
  ok(cl === 'de', 'Kommentar deutsch erkannt');
  const ml = await q('select body, lang from public.dm_messages where chat_id = $1 order by id', [chat]);
  ok(ml[0].lang === 'de' && ml.find(x => x.body === 'Yes, I see it.').lang === 'en', 'Nachrichten: Sprache erkannt: ' + JSON.stringify(ml.slice(0, 3)));
  const gp = await D.grpc(gast, 'post', { p_channel: 'all-crypto', p_name: 'Gast_Lisa', p_title: 'Frage zur Welle 2', p_body: 'Wie tief darf die Welle 2 gehen?', p_kind: 'text' });
  ok(await pl(gp) === 'de', 'Gast-Beitrag (Edge Function gast-schreiben) bekommt Sprache');
  const pj = await D.rpc(null, 'post_get', { p_id: pDe });
  ok(pj.lang === 'de', 'post_get liefert lang');

  console.log((bad ? bad + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Alle ' + n + ' Prüfungen bestanden') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
