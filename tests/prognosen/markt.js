// Nachgebaute Kursquellen für die Prognose-Tests (05.12.2026, Lenny): Binance (Ticker, Klines) und Twelve Data (price, time_series, symbol_search)
// mit festen historischen Testdaten, dazu Supabase-Auth und PostgREST gegen die Test-Datenbank (PGlite). Zählt jede Abfrage je Quelle und Symbol.
// Kerzen: je Symbol ein Grundpreis P (Tageskerze P ± 1 %), Abweichungen je Tag (day) bzw. je Stunde (hour). fail = Stundenkerzen dieses Tages liefern 500.
const path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..', '..');
const DAY = 864e5, HOUR = 36e5, dS = t => Math.floor(t / DAY) * DAY;
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
const J = (st, b) => new Response(JSON.stringify(b), { status: st, headers: { 'Content-Type': 'application/json' } });
const pad = n => String(n).padStart(2, '0');
const tdFmt = (t, daily) => { const d = new Date(t); const s = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); return daily ? s : s + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':00'; };

function makeMarkt(D) {
  const M = {}; // src → {P, day: {t: {h,l}}, hour: {t: {h,l}}, failHour: Set(dayT), weekdays}
  const calls = []; // {q: 'binance'|'twelvedata', what, sym}
  const opt = { tdDown: false, binanceDown: false, td429: false };
  const sym = (src, P, o = {}) => (M[src] = { P, day: {}, hour: {}, failHour: new Set(), weekdays: !!o.weekdays, now: null });
  const dayC = (m, t) => { const o = m.day[t] || {}; return { t, o: m.P, h: o.h ?? m.P * 1.01, l: o.l ?? m.P * .99, c: m.P }; };
  const hourC = (m, t) => { const o = m.hour[t] || {}; return { t, o: m.P, h: o.h ?? m.P * 1.001, l: o.l ?? m.P * .999, c: m.P }; };
  const range = (m, from, to, step) => { const out = []; for (let t = Math.ceil(from / step) * step; t < to; t += step) {
    const wd = new Date(t).getUTCDay(); if (m.weekdays && (wd === 0 || wd === 6)) continue;
    if (m.now && t > m.now) break; out.push(step === DAY ? dayC(m, t) : hourC(m, t)); } return out; };
  const ENV = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', TWELVEDATA_KEY: 'td-test' };
  const f = async (u, init = {}) => {
    const url = new URL(u), h = init.headers || {};
    if (url.host === 'db.test') {
      if (url.pathname === '/auth/v1/user') { const id = String(h.Authorization || '').replace(/^Bearer tok\./, ''); const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, { msg: 'invalid JWT' }); }
      const m = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/); if (!m) return J(404, {});
      if (h.apikey !== 'sb_secret_test') return J(401, { message: 'no key' });
      try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); }
    }
    if (url.host === 'data-api.binance.vision' || url.host === 'api.binance.com') {
      if (opt.binanceDown) return J(503, {});
      const s = url.searchParams.get('symbol');
      if (url.pathname === '/api/v3/ticker/price') {
        calls.push({ q: 'binance', what: s ? 'price' : 'list', sym: s });
        if (!s) return J(200, Object.keys(M).filter(k => /USDT$/.test(k)).concat(['BTCUPUSDT', 'ETHBTC']).map(k => ({ symbol: k, price: '1' })));
        return M[s] ? J(200, { symbol: s, price: String(M[s].P) }) : J(400, { code: -1121, msg: 'Invalid symbol.' });
      }
      if (url.pathname === '/api/v3/klines') {
        const iv = url.searchParams.get('interval'), m = M[s], a = +url.searchParams.get('startTime'), b = +url.searchParams.get('endTime') + 1;
        calls.push({ q: 'binance', what: iv, sym: s, from: a, to: b });
        if (!m) return J(400, { code: -1121, msg: 'Invalid symbol.' });
        if (iv === '1h' && m.failHour.has(dS(a))) return J(500, {});
        const L = range(m, a, b, iv === '1d' ? DAY : HOUR).slice(0, 1000);
        return J(200, L.map(c => [c.t, String(c.o), String(c.h), String(c.l), String(c.c), '0', c.t + (iv === '1d' ? DAY : HOUR) - 1]));
      }
      return J(404, {});
    }
    if (url.host === 'api.twelvedata.com') {
      if (url.searchParams.get('apikey') !== 'td-test') return J(200, { code: 401, message: 'bad key', status: 'error' });
      const s = url.searchParams.get('symbol'), m = M[s];
      calls.push({ q: 'twelvedata', what: url.pathname.slice(1) + (url.searchParams.get('interval') ? ':' + url.searchParams.get('interval') : ''), sym: s });
      if (opt.td429) return J(200, { code: 429, message: 'You have run out of API credits for the current minute.', status: 'error' });
      if (opt.tdDown) return J(500, {});
      if (url.pathname === '/symbol_search') return J(200, { status: 'ok', data: [
        { symbol: 'AAPL', instrument_name: 'Apple Inc', exchange: 'NASDAQ', instrument_type: 'Common Stock', country: 'United States', currency: 'USD' },
        { symbol: 'AAPL', instrument_name: 'Apple Inc', exchange: 'BVMF', instrument_type: 'Common Stock', country: 'Brazil', currency: 'BRL' },
        { symbol: 'SPY', instrument_name: 'SPDR S&P 500 ETF Trust', exchange: 'NYSE', instrument_type: 'ETF', country: 'United States', currency: 'USD' },
        { symbol: 'EUR/USD', instrument_name: 'Euro / US Dollar', exchange: 'Forex', instrument_type: 'Physical Currency', country: '', currency: 'USD' },
        { symbol: 'XAU/USD', instrument_name: 'Gold Spot / US Dollar', exchange: 'Forex', instrument_type: 'Physical Currency', country: '', currency: 'USD' }]
        .filter(x => x.symbol.replace('/', '').startsWith(s) || x.instrument_name.toUpperCase().includes(s)) });
      if (!m) return J(200, { code: 400, message: '**symbol** not found: ' + s, status: 'error' });
      if (url.pathname === '/price') return J(200, { price: String(m.P) });
      if (url.pathname === '/time_series') {
        const iv = url.searchParams.get('interval'), daily = iv === '1day', a = Date.parse(url.searchParams.get('start_date').replace(' ', 'T') + 'Z'), b = Date.parse(url.searchParams.get('end_date').replace(' ', 'T') + 'Z');
        if (url.searchParams.get('timezone') !== 'UTC') return J(200, { code: 400, message: 'timezone', status: 'error' });
        if (!daily && m.failHour.has(dS(a))) return J(500, {});
        const L = range(m, a, b + 1, daily ? DAY : HOUR);
        if (!L.length) return J(200, { code: 400, message: 'No data is available on the specified dates. Try setting different start/end dates.', status: 'error' });
        return J(200, { status: 'ok', meta: { symbol: s }, values: L.map(c => ({ datetime: tdFmt(c.t, daily), open: String(c.o), high: String(c.h), low: String(c.l), close: String(c.c) })) });
      }
      return J(404, {});
    }
    return J(404, { unknown: u });
  };
  return { M, sym, calls, opt, f, ENV, DAY, HOUR, dS };
}
async function loadFn() { return import(pathToFileURL(path.join(ROOT, 'supabase/functions/prognosen/index.ts')).href); }
module.exports = { makeMarkt, loadFn, DAY, HOUR, dS };
