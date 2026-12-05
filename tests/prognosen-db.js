// Test „Prognosen“ ohne Browser (05.12.2026, Lenny): supabase/schema.sql in PGlite (wie tests/community-db.js) und die echte Edge Function
// supabase/functions/prognosen/index.ts (Node streicht die Typen) gegen nachgebaute Kursquellen mit historischen Testdaten (tests/prognosen/markt.js).
// Prüft: Erstellen (gültig, Reihenfolge falsch steigt/fällt, Gast, ohne Anmeldung, Rohstoffe/Lernen, unbekanntes Symbol, Limit), Startkurs vom
// Server, nicht änderbar (kein direkter Zugriff, keine Funktion), Symbolsuche (Binance-Liste, Twelve Data mit Filter, Zwischenspeicher);
// Auswertung: Ziel erreicht, invalidiert, beides am selben Tag (Stundenkerzen entscheiden, gleiche Stunde = unklar, Stundenkerzen nicht abrufbar =
// unklar), abgelaufen, Tag des Postens nur ab dem Posten, fällt spiegelbildlich, jedes Symbol einmal pro Lauf, Tageslimit → Rest beim nächsten Lauf,
// zweiter Lauf am selben Tag fragt nichts ab, falscher Schlüssel; Push-Mitteilung „Deine BTC-Prognose hat das Ziel erreicht“ (Text und Ziel,
// Schalter „Prognosen“); Zurückziehen (offene → zurückgezogen, ausgewertete bleiben); Trefferquote je Zeitraum; Konto löschen; pg_cron-Anstoß.
// Aufruf: NODE_PATH=<Ordner mit node_modules> node tests/prognosen-db.js   (npm i @electric-sql/pglite)
const { makeDb } = require('./community/pg');
const { makeMarkt, loadFn, DAY, HOUR, dS } = require('./prognosen/markt');
const { makeUa, makeFn } = require('./push/hilfe');

(async () => {
  const t0 = Date.now(); let bad = 0, n = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };
  const rej = async (p, code, m) => { try { await p; ok(false, m + ' (kein Fehler)'); } catch (e) { ok(!code || String(e.message).includes(code), m + ': ' + e.message); } };
  const D = await makeDb(), q = async (s, a) => (await D.db.query(s, a || [])).rows;
  const FN = await loadFn(), K = makeMarkt(D);
  const acct = async (mail, handle) => { const id = await D.user(false, mail); await D.rpc(id, 'handle_set', { p_handle: handle }); return id; };
  const anna = await acct('anna@x.de', 'Anna_W'), ben = await acct('ben@x.de', 'WaveHunter'), gast = await D.user(true);
  const NOW = Date.now(), today = dS(NOW);
  const call = async (uid, body, hdr = {}) => { const r = await FN.handle(new Request('https://fn.test/prognosen', { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(uid ? { Authorization: 'Bearer tok.' + uid } : {}), ...hdr }, body: JSON.stringify(body) }), k => K.ENV[k], K.f, { sleep: async () => {} });
    return { status: r.status, body: await r.json() }; };
  const args = (ch, title) => ({ p_channel: ch, p_title: title || 'Meine Prognose', p_body: 'Welle 3 läuft.', p_kind: 'text' });
  const create = (uid, ch, fc, title) => call(uid, { action: 'create', args: args(ch, title), fc });
  K.sym('BTCUSDT', 100000); K.sym('ETHUSDT', 4000); K.sym('SOLUSDT', 200); K.sym('XRPUSDT', 2); K.sym('ADAUSDT', 1); K.sym('DOGEUSDT', .4);
  K.sym('AAPL', 200, { weekdays: true }); K.sym('SPY', 600, { weekdays: true }); K.sym('EUR/USD', 1.1, { weekdays: true }); K.sym('USD/JPY', 150.25, { weekdays: true });

  // ---- 1) Erstellen
  let r = await create(anna, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', name: 'BTC', dir: 'up', target: 110000, inval: 95000, horizon: '1m' }, 'BTC auf 110k');
  ok(r.status === 200 && r.body.id > 0 && r.body.price === 100000, 'gültige Prognose angelegt: ' + JSON.stringify(r));
  const p1 = r.body.id; let pg = await D.rpc(null, 'post_get', { p_id: p1 });
  ok(pg.forecast && pg.forecast.symbol === 'BTCUSD' && pg.forecast.start === 100000 && pg.forecast.target === 110000 && pg.forecast.inval === 95000 && pg.forecast.status === 'open' && pg.forecast.dir === 'up' && pg.forecast.horizon === '1m', 'Prognose im Beitrag: ' + JSON.stringify(pg.forecast));
  ok(Math.abs(Date.parse(pg.forecast.until) - Date.parse(pg.forecast.created_at) - 31 * DAY) <= 3 * DAY, 'Frist 1 Monat');
  ok(!('source' in pg.forecast) && !('src_symbol' in pg.forecast), 'keine Quelle im Beitrag');
  ok((await D.rpc(null, 'post_list', { p_channel: 'all-crypto' }))[0].forecast.symbol === 'BTCUSD', 'Prognose auch in der Liste');
  r = await create(anna, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 99000, inval: 95000, horizon: '1m' });
  ok(r.status === 400 && r.body.error === 'fc_order' && r.body.price === 100000, 'steigt mit Ziel unter dem Kurs abgelehnt (mit Kurs): ' + JSON.stringify(r.body));
  ok(r.body.currency === 'USD', 'Ablehnung mit Währung: ' + r.body.currency);
  r = await create(anna, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 120000, inval: 101000, horizon: '1m' });
  ok(r.body.error === 'fc_order', 'steigt mit Invalidierung über dem Kurs abgelehnt');
  r = await create(anna, 'all-crypto', { symbol: 'ETHUSD', market: 'crypto', dir: 'down', target: 4200, inval: 4500, horizon: '3m' });
  ok(r.body.error === 'fc_order' && r.body.price === 4000, 'fällt mit Ziel über dem Kurs abgelehnt');
  r = await create(anna, 'all-crypto', { symbol: 'ETHUSD', market: 'crypto', dir: 'down', target: 4500, inval: 3500, horizon: '3m' });
  ok(r.body.error === 'fc_order', 'fällt mit Ziel über der Invalidierung abgelehnt (vor der Kursabfrage)');
  const nP = +(await q('select count(*) n from public.posts'))[0].n;
  ok(nP === 1, 'abgelehnte Prognosen legen keinen Beitrag an (' + nP + ')');
  r = await create(gast, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '1m' });
  ok(r.status === 403 && r.body.error === 'need_account', 'Gast: need_account');
  r = await create(null, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '1m' });
  ok(r.status === 401, 'ohne Anmeldung: 401');
  r = await create(anna, 'all-rohstoffe', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '1m' });
  ok(r.body.error === 'fc_channel', 'Rohstoffe: fc_channel');
  r = await create(anna, 'lernen-fragen', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '1m' });
  ok(r.body.error === 'fc_channel', 'Lernen: fc_channel');
  r = await create(anna, 'gold-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '1m' });
  ok(r.body.error === 'need_rank', 'Gold+ ohne Rang: need_rank (' + r.body.error + ')');
  r = await create(anna, 'all-crypto', { symbol: 'FOOUSD', market: 'crypto', dir: 'up', target: 2, inval: .5, horizon: '1m' });
  ok(r.body.error === 'fc_symbol', 'unbekanntes Symbol: fc_symbol');
  r = await create(anna, 'all-aktien', { symbol: 'XAUUSD', market: 'fx', dir: 'up', target: 3000, inval: 2000, horizon: '1m' });
  ok(r.body.error === 'fc_symbol', 'Gold (Rohstoff) über Forex abgelehnt');
  r = await create(anna, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'up', target: 110000, inval: 95000, horizon: '5y' });
  ok(r.body.error === 'fc_bad', 'unbekannte Frist abgelehnt');
  // Kurs 60 s im Zwischenspeicher: zweite Prognose auf BTC fragt nicht erneut
  const pxCalls = K.calls.filter(c => c.what === 'price' && c.sym === 'BTCUSDT').length;
  r = await create(ben, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', dir: 'down', target: 90000, inval: 104000, horizon: '1w' }, 'BTC fällt');
  ok(r.status === 200 && K.calls.filter(c => c.what === 'price' && c.sym === 'BTCUSDT').length === pxCalls, 'Kurs aus dem Zwischenspeicher');
  const p2 = r.body.id;
  r = await create(ben, 'all-aktien', { symbol: 'AAPL', market: 'us', name: 'Apple Inc', dir: 'up', target: 250, inval: 180, horizon: '1w' }, 'Apple');
  ok(r.status === 200 && r.body.price === 200 && K.calls.some(c => c.q === 'twelvedata' && c.what === 'price' && c.sym === 'AAPL'), 'US-Aktie über Twelve Data: ' + JSON.stringify(r.body));
  r = await create(ben, 'all-aktien', { symbol: 'EURUSD', market: 'fx', dir: 'down', target: 1.05, inval: 1.15, horizon: '6m' }, 'Euro');
  ok(r.status === 200 && K.calls.some(c => c.what === 'price' && c.sym === 'EUR/USD'), 'Forex über Twelve Data (EUR/USD)');
  // Twelve Data Minutengrenze: freundlicher Fehler
  await q("update public.fc_rate set n = 8 where source = 'twelvedata' and slot like 'm:%'");
  r = await create(ben, 'all-aktien', { symbol: 'SPY', market: 'us', dir: 'up', target: 700, inval: 550, horizon: '1m' });
  ok(r.status === 503 && r.body.error === 'fc_busy', 'Minutengrenze: fc_busy (' + JSON.stringify(r.body) + ')');
  await q("update public.fc_rate set n = 0 where source = 'twelvedata'");
  ok(await D.rpc('service', 'fc_take', { p_source: 't', p_min: 2, p_day: 3 }) === 'ok' && await D.rpc('service', 'fc_take', { p_source: 't', p_min: 2, p_day: 3 }) === 'ok'
    && await D.rpc('service', 'fc_take', { p_source: 't', p_min: 2, p_day: 3 }) === 'minute', 'fc_take: Minutengrenze');

  // ---- 2) Nicht änderbar, keine Rechte
  await rej(D.as(anna, tx => tx.query("update public.forecasts set target = 1 where user_id = $1", [anna])), '', 'direktes Ändern verboten');
  ok((await D.as(anna, tx => tx.query('select * from public.forecasts')).then(x => x.rows, () => [])).length === 0, 'Tabelle nicht direkt lesbar');
  await rej(D.rpc(anna, 'forecast_post_create', { p_uid: anna, p_channel: 'all-crypto', p_title: 'xxx', p_body: '', p_kind: 'text', p_image: null, p_check_state: null, p_check_text: null, p_fc: {} }), '', 'forecast_post_create nur Service-Rolle');
  await rej(D.rpc(anna, 'fc_save', { p_key: 'x', p_list: [] }), '', 'fc_save nur Service-Rolle');
  ok(!(await q("select 1 from pg_proc where proname ~ '^forecast_(update|set|edit)'")).length, 'keine Funktion zum Ändern einer Prognose');
  await rej(D.rpc('service', 'forecast_post_create', { p_uid: anna, p_channel: 'all-crypto', p_title: 'Ohne Kurs', p_body: 'x', p_kind: 'text', p_image: null, p_check_state: null, p_check_text: null,
    p_fc: { symbol: 'BTCUSD', market: 'crypto', source: 'binance', src_symbol: 'BTCUSDT', dir: 'up', target: 2, inval: 1, horizon: '1m', price: 5 } }), 'fc_order', 'Datenbank prüft die Reihenfolge selbst');

  // ---- 3) Symbolsuche
  r = await call(anna, { action: 'search', q: 'bt' });
  ok(r.status === 200 && r.body.list.some(s => s.symbol === 'BTCUSD' && s.market === 'crypto') && !r.body.list.some(s => /UP/.test(s.symbol)), 'Suche „bt“: BTCUSD ohne Hebel-Token: ' + JSON.stringify(r.body.list));
  r = await call(anna, { action: 'search', q: 'AAPL' });
  ok(r.body.list.filter(s => s.symbol === 'AAPL').length === 1 && r.body.list.find(s => s.symbol === 'AAPL').market === 'us', 'Suche AAPL: einmal, US-Börse: ' + JSON.stringify(r.body.list));
  r = await call(anna, { action: 'search', q: 'EUR' });
  ok(r.body.list.some(s => s.symbol === 'EURUSD' && s.market === 'fx'), 'Suche EUR: EURUSD als Forex');
  // Aktueller Kurs fürs Formular mit Zeitpunkt und Währung (05.12.2026 abends): Krypto, US-Aktie, Forex (zweite Währung)
  for (const [sym, market, p, cur] of [['BTCUSD', 'crypto', 100000, 'USD'], ['AAPL', 'us', 200, 'USD'], ['EURUSD', 'fx', 1.1, 'USD'], ['USDJPY', 'fx', 150.25, 'JPY']]) {
    r = await call(anna, { action: 'price', symbol: sym, market });
    ok(r.status === 200 && r.body.price === p && r.body.currency === cur && Math.abs(r.body.at - Date.now()) < 6e4, 'Kurs ' + sym + ': ' + JSON.stringify(r.body));
  }
  const pxN = K.calls.filter(c => c.what === 'price' || c.what === 'price' + '').length;
  r = await call(anna, { action: 'price', symbol: 'BTCUSD', market: 'crypto' });
  ok(K.calls.filter(c => c.what === 'price').length === pxN, 'Kurs aus dem Zwischenspeicher (60 s)');
  r = await call(gast, { action: 'price', symbol: 'BTCUSD', market: 'crypto' }); ok(r.status === 403, 'Kurs nur für Konten');
  r = await call(anna, { action: 'price', symbol: 'FOOUSD', market: 'crypto' }); ok(r.status === 400 && r.body.error === 'fc_symbol', 'Kurs unbekanntes Symbol: ' + JSON.stringify(r.body));
  ok(FN.currency('USDCHF', 'fx') === 'CHF' && FN.currency('ETHUSD', 'crypto') === 'USD' && FN.currency('SPY', 'us') === 'USD', 'Währung je Markt');
  r = await call(anna, { action: 'search', q: 'XAU' });
  ok(!r.body.list.some(s => /XAU/.test(s.symbol)), 'Gold nicht in der Suche (Rohstoffe später)');
  const tdS = K.calls.filter(c => c.what === 'symbol_search').length; await call(anna, { action: 'search', q: 'AAPL' });
  ok(K.calls.filter(c => c.what === 'symbol_search').length === tdS, 'Suche aus dem Zwischenspeicher');
  ok(K.calls.filter(c => c.what === 'list').length === 1, 'Binance-Liste einmal geholt (Zwischenspeicher)');
  r = await call(gast, { action: 'search', q: 'BTC' }); ok(r.status === 403, 'Suche nur für Konten');

  // ---- 4) Auswertung mit historischen Testdaten
  const fc = async (uid, ch, f, title, daysAgo, hour = 12) => {
    const id = await D.rpc('service', 'forecast_post_create', { p_uid: uid, p_channel: ch, p_title: title, p_body: 'Begründung', p_kind: 'text', p_image: null, p_check_state: null, p_check_text: null,
      p_fc: { source: f.market === 'crypto' ? 'binance' : 'twelvedata', src_symbol: f.src, name: null, ...f } });
    const c = today - daysAgo * DAY + hour * HOUR;
    await q("update public.forecasts set created_at = to_timestamp($1 / 1000.0), checked_to = to_timestamp($1 / 1000.0), until = to_timestamp($1 / 1000.0) + public._fc_interval(horizon) where post_id = $2", [c, id]);
    return { post: id, id: +(await q('select id from public.forecasts where post_id = $1', [id]))[0].id, created: c };
  };
  const st = async x => (await q('select status, resolved_at, resolved_price, checked_to, checked_at from public.forecasts where id = $1', [x.id]))[0];
  // die beiden schon angelegten (heute) mitlaufen lassen; p1/p2 auf BTC
  const A = await fc(anna, 'all-crypto', { symbol: 'BTCUSD', market: 'crypto', src: 'BTCUSDT', dir: 'up', target: 110000, inval: 95000, horizon: '3m', price: 100000 }, 'A hit', 30);
  K.M.BTCUSDT.day[today - 20 * DAY] = { h: 111000 };                                   // Ziel am Tag −20
  const Bx = await fc(ben, 'all-crypto', { symbol: 'ETHUSD', market: 'crypto', src: 'ETHUSDT', dir: 'down', target: 3500, inval: 4300, horizon: '3m', price: 4000 }, 'B inval', 30);
  K.M.ETHUSDT.day[today - 25 * DAY] = { h: 4400 };                                     // fällt: Hoch ≥ Invalidierung
  const B2 = await fc(ben, 'all-crypto', { symbol: 'ETHUSD', market: 'crypto', src: 'ETHUSDT', dir: 'down', target: 3500, inval: 4600, horizon: '6m', price: 4000 }, 'B2 fällt hit', 30);
  K.M.ETHUSDT.day[today - 15 * DAY] = { l: 3400 };                                     // fällt: Tief ≤ Ziel
  const C = await fc(anna, 'all-crypto', { symbol: 'SOLUSD', market: 'crypto', src: 'SOLUSDT', dir: 'up', target: 250, inval: 180, horizon: '3m', price: 200 }, 'C beides', 30);
  const dC = today - 18 * DAY; K.M.SOLUSDT.day[dC] = { h: 260, l: 170 }; K.M.SOLUSDT.hour[dC + 9 * HOUR] = { l: 175 }; K.M.SOLUSDT.hour[dC + 15 * HOUR] = { h: 255 };
  const C2 = await fc(anna, 'all-crypto', { symbol: 'XRPUSD', market: 'crypto', src: 'XRPUSDT', dir: 'up', target: 2.5, inval: 1.8, horizon: '3m', price: 2 }, 'C2 ohne Stunden', 30);
  const dC2 = today - 10 * DAY; K.M.XRPUSDT.day[dC2] = { h: 2.6, l: 1.7 }; K.M.XRPUSDT.failHour.add(dC2);
  const C3 = await fc(anna, 'all-crypto', { symbol: 'ADAUSD', market: 'crypto', src: 'ADAUSDT', dir: 'up', target: 1.2, inval: .9, horizon: '3m', price: 1 }, 'C3 gleiche Stunde', 30);
  const dC3 = today - 12 * DAY; K.M.ADAUSDT.day[dC3] = { h: 1.3, l: .8 }; K.M.ADAUSDT.hour[dC3 + 11 * HOUR] = { h: 1.25, l: .85 };
  const C4 = await fc(ben, 'all-crypto', { symbol: 'SOLUSD', market: 'crypto', src: 'SOLUSDT', dir: 'down', target: 175, inval: 265, horizon: '3m', price: 200 }, 'C4 fällt beides', 30);
  const E = await fc(ben, 'all-aktien', { symbol: 'AAPL', market: 'us', src: 'AAPL', dir: 'up', target: 250, inval: 180, horizon: '1w', price: 200 }, 'E abgelaufen', 20);
  const F = await fc(anna, 'all-crypto', { symbol: 'DOGEUSD', market: 'crypto', src: 'DOGEUSDT', dir: 'up', target: .5, inval: .3, horizon: '1m', price: .4 }, 'F Teiltag', 5, 15);
  const dF = today - 5 * DAY; K.M.DOGEUSDT.day[dF] = { h: .55 }; K.M.DOGEUSDT.hour[dF + 10 * HOUR] = { h: .55 };      // Hoch um 10 Uhr, gepostet um 15 Uhr
  const F2 = await fc(anna, 'all-crypto', { symbol: 'DOGEUSD', market: 'crypto', src: 'DOGEUSDT', dir: 'up', target: .5, inval: .3, horizon: '1m', price: .4 }, 'F2 Teiltag Treffer', 5, 8);
  const G = await fc(ben, 'all-aktien', { symbol: 'SPY', market: 'us', src: 'SPY', dir: 'up', target: 700, inval: 550, horizon: '1y', price: 600 }, 'G offen', 10);
  // Push: Anna hat Mitteilungen an
  const ua = await makeUa('anna'); await D.rpc(anna, 'push_sub_save', { p_endpoint: ua.endpoint, p_p256dh: ua.p256dh, p_auth: ua.auth });
  // Tageslimit von Twelve Data schon erreicht: Aktien warten auf den nächsten Lauf
  const d0 = 'd:' + new Date().toISOString().slice(0, 10);
  await q("insert into public.fc_rate (source, slot, n) values ('twelvedata', $1, 790) on conflict (source, slot) do update set n = 790", [d0]);
  const key = (await q('select key from public.fc_cfg where id = 1'))[0].key;
  K.calls.length = 0;
  r = await call(null, { action: 'run' }, { 'x-fc-key': key });
  ok(r.status === 200, 'Lauf: ' + JSON.stringify(r.body));
  const kl = K.calls.filter(c => c.q === 'binance' && c.what === '1d');
  ok(kl.filter(c => c.sym === 'BTCUSDT').length === 1 && kl.filter(c => c.sym === 'SOLUSDT').length === 1 && kl.filter(c => c.sym === 'ETHUSDT').length === 1 && kl.filter(c => c.sym === 'DOGEUSDT').length === 1, 'jedes Symbol einmal (Tageskerzen): ' + kl.map(c => c.sym).join(','));
  ok(K.calls.filter(c => c.q === 'binance' && c.what === '1h' && c.sym === 'SOLUSDT').length === 1, 'Stundenkerzen eines Tages je Symbol einmal (C und C4 teilen sie)');
  ok(!K.calls.some(c => c.q === 'twelvedata'), 'Tageslimit erreicht: keine Abfrage bei Twelve Data');
  let s = await st(A); ok(s.status === 'hit' && dS(Date.parse(s.resolved_at)) === today - 20 * DAY && +s.resolved_price === 110000, 'A: Ziel erreicht am Tag −20: ' + JSON.stringify(s));
  s = await st(Bx); ok(s.status === 'invalid' && dS(Date.parse(s.resolved_at)) === today - 25 * DAY, 'B (fällt): invalidiert: ' + JSON.stringify(s));
  s = await st(B2); ok(s.status === 'hit' && dS(Date.parse(s.resolved_at)) === today - 15 * DAY, 'B2 (fällt): Ziel erreicht: ' + JSON.stringify(s));
  s = await st(C); ok(s.status === 'invalid' && Date.parse(s.resolved_at) === dC + 9 * HOUR, 'C: beides am selben Tag, Stunde 9 Invalidierung zuerst: ' + JSON.stringify(s));
  s = await st(C4); ok(s.status === 'hit' && Date.parse(s.resolved_at) === dC, 'C4 (fällt): am selben Tag nur das Ziel (Tief 170 ≤ 175, Hoch 260 < 265): ' + JSON.stringify(s));
  s = await st(C2); ok(s.status === 'unclear', 'C2: beides am selben Tag, Stundenkerzen nicht abrufbar → unklar: ' + JSON.stringify(s));
  s = await st(C3); ok(s.status === 'unclear', 'C3: beides in derselben Stunde → unklar: ' + JSON.stringify(s));
  s = await st(F); ok(s.status === 'open' && s.checked_at, 'F: Hoch vor dem Posten zählt nicht, bleibt offen: ' + JSON.stringify(s));
  s = await st(F2); ok(s.status === 'hit' && Date.parse(s.resolved_at) === dF + 10 * HOUR, 'F2: am Tag des Postens nach dem Posten getroffen: ' + JSON.stringify(s));
  ok(Date.parse((await st(F)).checked_to) === today, 'F: geprüft bis heute 0 Uhr');
  s = await st(E); ok(s.status === 'open' && !s.checked_at, 'E (Aktie): wartet wegen Tageslimit: ' + JSON.stringify(s));
  ok((await q('select status from public.forecasts f join public.posts p on p.id = f.post_id where p.id = $1', [p1]))[0].status === 'open', 'p1 (heute) offen');
  // Push: Text und Ziel
  const queued = await q("select * from public.push_queue where kind = 'fc'");
  ok(queued.length >= 4 && queued.every(x => x.user_id === anna), 'Push nur an Anna (Abo), je Statuswechsel: ' + queued.length);
  const PF = await makeFn(D, () => [ua]);
  await q("update public.push_queue set created_at = created_at - interval '10 seconds'");
  const pr = await PF.run();
  const mA = pr.new.map(x => x.msg).find(m => m.url === '/?community=1&post=' + A.post);
  ok(mA && mA.title === 'Deine BTC-Prognose hat das Ziel erreicht' && mA.tag === 'fc-' + A.id, 'Push A: ' + JSON.stringify(pr.new.map(x => x.msg)));
  ok(mA && mA.body === 'Ziel 110.000 USD erreicht. Tippe, um den Beitrag zu öffnen.', 'Push A mit Währung: ' + (mA && mA.body));
  const mC = pr.new.map(x => x.msg).find(m => m.url === '/?community=1&post=' + C.post);
  ok(mC && mC.title === 'Deine SOL-Prognose wurde invalidiert' && mC.body.startsWith('Invalidierung 180 USD erreicht.'), 'Push C: ' + JSON.stringify(mC));
  const mC2 = pr.new.map(x => x.msg).find(m => m.url === '/?community=1&post=' + C2.post);
  ok(mC2 && mC2.title === 'Deine XRP-Prognose ist unklar ausgegangen' && /USD\) und Invalidierung \(.* USD\) wurden am selben Tag/.test(mC2.body), 'Push unklar: ' + JSON.stringify(mC2));
  ok(PF.FN.message({ kind: 'fc', ref: 9, n: 1, fc: { symbol: 'AAPL', market: 'us', status: 'expired', post: null } }).title === 'Deine AAPL-Prognose ist abgelaufen', 'Push Aktie, abgelaufen');
  ok(PF.FN.message({ kind: 'fc', ref: 9, n: 1, fc: { symbol: 'USDJPY', market: 'fx', status: 'hit', post: 3, target: 155.5, inval: 140 } }).body.startsWith('Ziel 155,5 JPY erreicht.'), 'Push Forex in JPY');
  ok(PF.FN.message({ kind: 'fc', ref: 9, n: 1, fc: { symbol: 'AAPL', market: 'us', status: 'expired', post: 3, target: 250, inval: 180 } }).body.startsWith('Frist vorbei, Ziel 250 USD nicht erreicht.'), 'Push abgelaufen mit Ziel');
  // Zweiter Lauf am selben Tag: nichts zu tun außer den Aktien (Limit weiter erreicht)
  K.calls.length = 0; r = await call(null, { action: 'run' }, { 'x-fc-key': key });
  ok(r.body.symbols === 0 && !K.calls.some(c => c.what === '1d'), 'zweiter Lauf: keine Abfragen: ' + JSON.stringify(r.body));
  // Nächster Tag (Limit neu): Aktien kommen dran; E abgelaufen, G offen
  await q("update public.fc_rate set n = 0 where source = 'twelvedata'");
  r = await call(null, { action: 'run' }, { 'x-fc-key': key });
  s = await st(E); ok(s.status === 'expired' && Math.abs(Date.parse(s.resolved_at) - (E.created + 7 * DAY)) < 2 * HOUR, 'E: Frist vorbei ohne beides → abgelaufen: ' + JSON.stringify(s));
  s = await st(G); ok(s.status === 'open' && s.checked_at, 'G: offen, geprüft');
  ok(K.calls.filter(c => c.what === 'time_series:1day' && c.sym === 'AAPL').length === 1, 'Twelve Data Tageskerzen einmal je Symbol');
  // Falscher Schlüssel
  r = await call(null, { action: 'run' }, { 'x-fc-key': 'f'.repeat(64) }); ok(r.status === 401, 'falscher Schlüssel: 401');
  r = await call(null, { action: 'run' }, {}); ok(r.status === 401, 'ohne Schlüssel: 401');
  // Schalter „Prognosen“ aus: keine Mitteilung
  await D.rpc(anna, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true, p_fc: false });
  ok((await D.rpc(anna, 'push_state', { p_endpoint: ua.endpoint })).fc === false, 'Schalter Prognosen gespeichert');
  await D.rpc(anna, 'push_prefs_set', { p_dm: true, p_req: true, p_reply: true }); // alte App (drei Werte) ändert ihn nicht
  ok((await D.rpc(anna, 'push_state', { p_endpoint: ua.endpoint })).fc === false, 'drei Werte lassen den Schalter Prognosen unverändert');
  await q("update public.forecasts set checked_at = null, checked_to = to_timestamp($2 / 1000.0) where id = $1", [F.id, today - 2 * DAY]); K.M.DOGEUSDT.day[today - DAY] = { h: .6 };
  r = await call(null, { action: 'run' }, { 'x-fc-key': key });
  ok((await st(F)).status === 'hit', 'F später getroffen');
  await q("update public.push_queue set created_at = created_at - interval '10 seconds'");
  ok((await PF.run()).new.length === 0, 'Schalter aus: keine Mitteilung');
  // pg_cron-Anstoß
  await D.rpc('service', 'fc_kick', {}).catch(() => q('select public.fc_kick()'));
  const kick = (await q("select * from net.calls where url like '%/functions/v1/prognosen' order by id desc limit 1"))[0];
  ok(kick && kick.headers['x-fc-key'] === key && kick.body.action === 'run', 'fc_kick ruft die Function mit Schlüssel');

  // ---- 5) Zurückziehen und Trefferquote
  await D.rpc(ben, 'post_delete', { p_id: p2 });                      // offene Prognose → zurückgezogen
  ok((await q('select status, post_id from public.forecasts where user_id = $1 and symbol = $2 and horizon = $3', [ben, 'BTCUSD', '1w']))[0].status === 'withdrawn', 'gelöschter Beitrag: zurückgezogen');
  ok(!(await D.rpc(null, 'post_get', { p_id: p2 })), 'Beitrag verschwunden');
  await D.rpc(anna, 'post_delete', { p_id: A.post });                 // ausgewertete bleibt „Ziel erreicht“
  ok((await st(A)).status === 'hit', 'ausgewertete Prognose bleibt nach dem Löschen');
  // Anna kurz: 3 Treffer, 2 kein Treffer → ab 5 sichtbar
  for (let i = 0; i < 5; i++) await fc(anna, 'all-aktien', { symbol: 'SPY', market: 'us', src: 'SPY', dir: 'up', target: 700, inval: 550, horizon: i < 3 ? '1w' : '1m', price: 600 }, 'kurz ' + i, 1);
  const spy = (await q("select id from public.forecasts where user_id = $1 and symbol = 'SPY' order by id", [anna])).map(x => x.id);
  await q("update public.forecasts set status = 'hit' where id = any($1::bigint[])", [spy.slice(0, 3)]);
  await q("update public.forecasts set status = case when id = $1 then 'invalid' else 'expired' end where id = any($2::bigint[])", [spy[3], spy.slice(3)]);
  const S = await D.rpc(null, 'forecast_stats', { p_user: anna });
  ok(S.k.kurz.hit === 5 && S.k.kurz.miss === 2 && S.k.kurz.open === 1 && S.k.kurz.unclear === 0, 'kurz: 5 Treffer (F, F2, 3 × SPY), 2 kein Treffer (invalidiert, abgelaufen), 1 offen: ' + JSON.stringify(S.k.kurz));
  ok(S.k.mittel.unclear === 2 && S.k.mittel.hit === 1 && S.k.mittel.miss === 1, 'mittel: unklar zählt nicht (C2, C3): ' + JSON.stringify(S.k.mittel));
  ok(S.user.handle === 'Anna_W' && S.user.anon === false, 'Profil im Ergebnis');
  const Sb = await D.rpc(anna, 'forecast_stats', { p_user: ben });
  ok(Sb.k.kurz.withdrawn === 1 && Sb.k.kurz.miss === 1 && Sb.k.mittel.open >= 1 && Sb.k.lang.open === 1, 'Ben: zurückgezogen sichtbar für andere: ' + JSON.stringify(Sb.k));
  ok((await D.rpc(null, 'forecast_stats', { p_user: ben })).k.kurz.withdrawn === 1, 'Statistik ohne Anmeldung lesbar');
  // Konto löschen entfernt die Prognosen
  await D.rpc(ben, 'account_delete', {});
  ok(+(await q('select count(*) n from public.forecasts where user_id = $1', [ben]))[0].n === 0, 'Konto löschen: Prognosen weg');

  console.log((bad ? 'FEHLER: ' + bad : 'OK') + ' · ' + n + ' Prüfungen · ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
