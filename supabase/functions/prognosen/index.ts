// Supabase Edge Function „prognosen“ (05.12.2026, Lenny): Prognosen der Community mit automatischer Auswertung.
// Aktionen (POST, JSON {action, …}):
//  · search  {q}            Symbolsuche mit Vorschlägen aus den unterstützten Märkten (nur angemeldete Konten)
//  · price   {symbol,market} aktueller Kurs mit Zeitpunkt und Währung für das Formular (05.12.2026; 60 s zwischengespeichert, wie beim Anlegen)
//  · create  {args, fc}     (seit 05.12.2026 abends auch {private: true, fc, note, chart}: private Prognose ohne Beitrag, forecast_private_create)
//                           Beitrag mit Prognose anlegen: aktuellen Kurs abfragen, Reihenfolge prüfen (steigt: Ziel > Kurs > Invalidierung,
//                           fällt umgekehrt), dann forecast_post_create als Service-Rolle (supabase/schema.sql, Abschnitt „Prognosen“)
//  · run                    tägliche Auswertung (pg_cron über fc_kick, Kopfzeile x-fc-key): je Symbol einmal die Tageskerzen seit dem letzten
//                           Lauf holen, alle offenen Prognosen darauf prüfen, Ergebnis mit fc_save speichern (Statuswechsel → Push an den Verfasser)
// Kursquellen sind austauschbar (Schnittstelle Kursquelle unten, Zuordnung Markt → Quelle in MARKT): Krypto über die öffentliche Binance-API
// (ohne Schlüssel, Paare gegen USDT als USD), US-Aktien, ETFs und Forex über Twelve Data (Secret TWELVEDATA_KEY, kostenloser Plan: 8 Abfragen
// pro Minute, 800 am Tag; die App bleibt mit 790 darunter). Weitere Quellen (z. B. Alpha Vantage für Nicht-US-Aktien, Rohstoffe): neue Kursquelle
// schreiben, in QUELLEN eintragen, Markt in MARKT (und in der Datenbank-Prüfung von forecasts.market) ergänzen.
// Abfragen nur hier (nie im Browser), Ergebnisse in fc_cache: Kurs 60 s, Symbolsuche 7 Tage, Symbolliste Binance 1 Tag.
// Einrichtung: docs/community.md, Abschnitt „Prognosen“. „Verify JWT“ ausschalten (die Function prüft Anmeldung bzw. Schlüssel selbst).
// Nur fetch, keine Bibliotheken: läuft so in Supabase (Deno) und im Test (tests/prognosen-db.js, tests/prognosen.js, Node).

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const DAY = 864e5, HOUR = 36e5;
type Env = (k: string) => string | undefined;
export type Candle = { t: number, o: number, h: number, l: number, c: number }; // t = Beginn der Kerze (ms, UTC)
export type Markt = 'crypto' | 'us' | 'fx';
export type Sym = { symbol: string, market: Markt, source: string, src: string, name: string };
// Schnittstelle einer Kursquelle
export interface Kursquelle {
  id: string;
  search(q: string): Promise<Sym[]>;
  price(s: Sym): Promise<number>;
  daily(s: Sym, from: number, to: number): Promise<Candle[]>;  // Tageskerzen mit Beginn in [from, to)
  hourly(s: Sym, from: number, to: number): Promise<Candle[]>; // Stundenkerzen mit Beginn in [from, to)
  toSym(symbol: string, market: Markt, name?: string): Sym | null;
}
export class LimitError extends Error { kind: string; constructor(kind: 'minute' | 'day') { super('limit_' + kind); this.kind = kind; } }
export class UnknownSymbol extends Error { constructor() { super('fc_symbol'); } }
export type Ctx = { f: typeof fetch, env: Env, rpc: (name: string, args: unknown) => Promise<any>, now: () => number, sleep: (ms: number) => Promise<void> };

// Währung eines Symbols (05.12.2026): Krypto (USDT-Paare) und US-Aktien/ETFs in USD, Forex in der zweiten Währung (EURUSD → USD, USDJPY → JPY)
export const currency = (symbol: string, market: string) => market === 'fx' && /^[A-Z]{6}$/.test(symbol) ? symbol.slice(3) : 'USD';
const num = (v: unknown) => { const x = typeof v === 'number' ? v : parseFloat(String(v)); return Number.isFinite(x) ? x : NaN; };
const pad = (n: number) => String(n).padStart(2, '0');
const tdDate = (t: number) => { const d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':00'; };
const clean = (s: unknown, n: number) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

// Zwischenspeicher (fc_cache): Fehler beim Speichern stören nie
async function cached<T>(ctx: Ctx, k: string, sec: number, load: () => Promise<T>): Promise<T> {
  try { const v = await ctx.rpc('fc_cache_get', { p_k: k, p_sec: sec }); if (v !== null && v !== undefined) return v as T; } catch (_) { /* ohne Cache */ }
  const v = await load();
  try { await ctx.rpc('fc_cache_put', { p_k: k, p_v: v }); } catch (_) { /* egal */ }
  return v;
}

// ---------------------------------------------------------------- Binance (Krypto, öffentlich, ohne Schlüssel)
// data-api.binance.vision ist der reine Marktdaten-Zugang von Binance (auch außerhalb der EU erreichbar), api.binance.com der Rückfall.
const BINANCE = ['https://data-api.binance.vision', 'https://api.binance.com'];
export function binance(ctx: Ctx): Kursquelle {
  async function get(path: string): Promise<any> {
    let last: unknown = new Error('binance');
    for (const b of BINANCE) {
      try {
        const r = await ctx.f(b + path);
        if (r.ok) return await r.json();
        const j = await r.json().catch(() => null);
        if (r.status === 400 && j && j.code === -1121) throw new UnknownSymbol(); // Invalid symbol
        if (r.status === 429 || r.status === 418) throw new LimitError('minute');
        last = new Error('binance ' + r.status);
      } catch (e) { if (e instanceof UnknownSymbol || e instanceof LimitError) throw e; last = e; }
    }
    throw last;
  }
  const bases = () => cached<string[]>(ctx, 'binance:bases', 86400, async () => {
    const L = await get('/api/v3/ticker/price') as { symbol: string }[];
    return L.map(x => x.symbol).filter(s => /^[A-Z0-9]{2,12}USDT$/.test(s) && !/(UP|DOWN|BULL|BEAR)USDT$/.test(s)).map(s => s.slice(0, -4)).sort();
  });
  async function klines(s: Sym, iv: string, step: number, from: number, to: number): Promise<Candle[]> {
    const out: Candle[] = [];
    let a = from;
    for (let page = 0; page < 10 && a < to; page++) {
      const L = await get('/api/v3/klines?symbol=' + encodeURIComponent(s.src) + '&interval=' + iv + '&startTime=' + a + '&endTime=' + (to - 1) + '&limit=1000') as unknown[][];
      for (const k of L) out.push({ t: +k[0], o: num(k[1]), h: num(k[2]), l: num(k[3]), c: num(k[4]) });
      if (L.length < 1000) break;
      a = +L[L.length - 1][0] + step;
    }
    return out.filter(c => c.t >= from && c.t < to);
  }
  const src: Kursquelle = {
    id: 'binance',
    toSym(symbol, market, name) {
      if (market !== 'crypto' || !/^[A-Z0-9]{2,12}USD$/.test(symbol)) return null;
      const b = symbol.slice(0, -3);
      return { symbol, market, source: 'binance', src: b + 'USDT', name: clean(name, 80) || b + ' / US-Dollar' };
    },
    async search(q) {
      const Q = q.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(USDT|USD)$/, '');
      if (!Q) return [];
      const L = (await bases()).filter(b => b.startsWith(Q)).sort((x, y) => (x === Q ? -1 : y === Q ? 1 : x.length - y.length || (x < y ? -1 : 1))).slice(0, 8);
      return L.map(b => src.toSym(b + 'USD', 'crypto', b + ' / US-Dollar (USDT)') as Sym);
    },
    async price(s) { const j = await get('/api/v3/ticker/price?symbol=' + encodeURIComponent(s.src)); const p = num(j && j.price); if (!(p > 0)) throw new Error('price'); return p; },
    daily: (s, from, to) => klines(s, '1d', DAY, from, to),
    hourly: (s, from, to) => klines(s, '1h', HOUR, from, to),
  };
  return src;
}

// ---------------------------------------------------------------- Twelve Data (US-Aktien, ETFs, Forex; Secret TWELVEDATA_KEY)
const TD = 'https://api.twelvedata.com';
export const TD_MIN = 8, TD_DAY = 790; // kostenloser Plan: 8 pro Minute, 800 am Tag (Reserve 10)
const TD_EX = /^(NASDAQ|NYSE|NYSE ARCA|NYSE MKT|NYSE AMERICAN|BATS|CBOE|CBOE BZX|ARCA|AMEX)$/i;
export function twelvedata(ctx: Ctx): Kursquelle {
  async function get(path: string, params: Record<string, string>): Promise<any> {
    const key = ctx.env('TWELVEDATA_KEY');
    if (!key) throw new Error('config');
    const ok = await ctx.rpc('fc_take', { p_source: 'twelvedata', p_min: TD_MIN, p_day: TD_DAY });
    if (ok === 'minute' || ok === 'day') throw new LimitError(ok);
    const r = await ctx.f(TD + path + '?' + new URLSearchParams({ ...params, apikey: key }).toString());
    const j = await r.json().catch(() => null);
    if (!j) throw new Error('twelvedata ' + r.status);
    if (j.status === 'error' || (j.code && j.code >= 400)) {
      if (j.code === 429) throw new LimitError(/day|daily/i.test(String(j.message)) ? 'day' : 'minute');
      if (j.code === 400 && /no data/i.test(String(j.message))) return { values: [] };
      if (j.code === 400 || j.code === 404) throw new UnknownSymbol();
      throw new Error('twelvedata ' + j.code);
    }
    return j;
  }
  const parseT = (s: string) => Date.parse(s.length <= 10 ? s + 'T00:00:00Z' : s.replace(' ', 'T') + 'Z');
  async function series(s: Sym, iv: string, from: number, to: number): Promise<Candle[]> {
    const j = await get('/time_series', { symbol: s.src, interval: iv, start_date: tdDate(from), end_date: tdDate(to), timezone: 'UTC', order: 'ASC', outputsize: '5000' });
    return (j.values || []).map((v: any) => ({ t: parseT(String(v.datetime)), o: num(v.open), h: num(v.high), l: num(v.low), c: num(v.close) }))
      .filter((c: Candle) => Number.isFinite(c.t) && c.t >= from && c.t < to && c.h > 0 && c.l > 0).sort((a: Candle, b: Candle) => a.t - b.t);
  }
  const src: Kursquelle = {
    id: 'twelvedata',
    toSym(symbol, market, name) {
      if (market === 'us' && /^[A-Z][A-Z0-9.]{0,9}$/.test(symbol)) return { symbol, market, source: 'twelvedata', src: symbol, name: clean(name, 80) || symbol };
      if (market === 'fx' && /^[A-Z]{6}$/.test(symbol) && !/^(XAU|XAG|XPT|XPD)/.test(symbol))
        return { symbol, market, source: 'twelvedata', src: symbol.slice(0, 3) + '/' + symbol.slice(3), name: clean(name, 80) || symbol.slice(0, 3) + ' / ' + symbol.slice(3) };
      return null;
    },
    async search(q) {
      const Q = q.toUpperCase().replace(/[^A-Z0-9./]/g, '').slice(0, 12);
      if (!Q) return [];
      return cached<Sym[]>(ctx, 'td:search:' + Q, 7 * 86400, async () => {
        const j = await get('/symbol_search', { symbol: Q, outputsize: '30' });
        const out: Sym[] = [], seen = new Set<string>();
        for (const d of j.data || []) {
          let s: Sym | null = null;
          if (d.instrument_type === 'Physical Currency' && /^[A-Z]{3}\/[A-Z]{3}$/.test(d.symbol)) s = src.toSym(d.symbol.replace('/', ''), 'fx', d.instrument_name);
          else if (/^(Common Stock|ETF)$/.test(d.instrument_type) && d.country === 'United States' && TD_EX.test(String(d.exchange || ''))) s = src.toSym(String(d.symbol), 'us', d.instrument_name);
          if (s && !seen.has(s.symbol)) { seen.add(s.symbol); out.push(s); }
        }
        return out.slice(0, 10);
      });
    },
    async price(s) { const j = await get('/price', { symbol: s.src }); const p = num(j && j.price); if (!(p > 0)) throw new UnknownSymbol(); return p; },
    daily: (s, from, to) => series(s, '1day', from, to),
    hourly: (s, from, to) => series(s, '1h', from, to),
  };
  return src;
}

// Quellen und Zuordnung Markt → Quelle (hier neue Quellen bzw. Märkte ergänzen)
export const QUELLEN: Record<string, (ctx: Ctx) => Kursquelle> = { binance, twelvedata };
export const MARKT: Record<Markt, string> = { crypto: 'binance', us: 'twelvedata', fx: 'twelvedata' };

// ---------------------------------------------------------------- Auswertung einer Prognose
export type Offen = { id: number, dir: 'up' | 'down', target: number, inval: number, created_at: string, until: string, checked_to: string };
export type Ergebnis = { id: number, status?: 'hit' | 'invalid' | 'expired' | 'unclear', at?: string, price?: number | null, checked_to: string };
const iso = (t: number) => new Date(t).toISOString();
const dS = (t: number) => Math.floor(t / DAY) * DAY;
// daily = Tageskerzen der Quelle (ab dem Tag von checked_to), hourly(Tag) = Stundenkerzen dieses Tages bzw. null, wenn nicht abrufbar.
// Regeln: steigt: Hoch ≥ Ziel → Ziel erreicht, Tief ≤ Invalidierung → invalidiert (fällt spiegelbildlich). Beides an einem Tag → Stundenkerzen
// dieses Tages in ihrer Reihenfolge; beides in einer Stunde, nicht abrufbar oder ohne Treffer → unklar. Teiltage (Tag des Postens, Tag der Frist)
// zählen nur mit Stundenkerzen ab dem Posten bzw. vor der Frist; nicht abrufbar → nächster Lauf. Frist vorbei ohne beides → abgelaufen.
export async function evalFc(it: Offen, daily: Candle[], hourly: (day: number) => Promise<Candle[] | null>, now: number): Promise<Ergebnis> {
  const from = Date.parse(it.checked_to), until = Date.parse(it.until), end = Math.min(now, until), up = it.dir === 'up', T = +it.target, I = +it.inval;
  const hitT = (c: Candle) => up ? c.h >= T : c.l <= T, hitI = (c: Candle) => up ? c.l <= I : c.h >= I;
  const res = (status: Ergebnis['status'], at: number, price: number | null): Ergebnis => ({ id: it.id, status, at: iso(at), price, checked_to: iso(at) });
  const days = daily.filter(c => c.t + DAY > from && c.t < end).sort((a, b) => a.t - b.t);
  for (const c of days) {
    const ws = Math.max(c.t, from), we = Math.min(c.t + DAY, end), part = ws > c.t || we < c.t + DAY, a = hitT(c), b = hitI(c);
    if (!a && !b) continue;
    if (!part && a !== b) return res(a ? 'hit' : 'invalid', c.t, a ? T : I);
    const H = await hourly(c.t);
    if (H === null) {
      if (!part) return res('unclear', c.t, null);
      return { id: it.id, checked_to: iso(ws) }; // Teiltag ohne Stundenkerzen: später erneut
    }
    for (const h of H.filter(h => h.t >= ws && h.t < we).sort((x, y) => x.t - y.t)) {
      const x = hitT(h), y = hitI(h);
      if (x && y) return res('unclear', h.t, null);
      if (x) return res('hit', h.t, T);
      if (y) return res('invalid', h.t, I);
    }
    if (!part) return res('unclear', c.t, null);
    // Teiltag: der Treffer der Tageskerze lag vor dem Posten bzw. nach der Frist
  }
  const lastData = days.length ? days[days.length - 1].t + DAY : from;
  if (now >= until && (lastData >= dS(until) || now - until > 7 * DAY)) return { id: it.id, status: 'expired', at: iso(until), price: null, checked_to: iso(until) };
  return { id: it.id, checked_to: iso(Math.max(from, Math.min(dS(now), lastData))) };
}

// ---------------------------------------------------------------- Lauf (pg_cron): jedes Symbol einmal abfragen
type Gruppe = { source: string, src_symbol: string, symbol: string, market: Markt, items: Offen[] };
export type Lauf = { status: number, symbols: number, resolved: number, deferred: number, calls: Record<string, number>, error?: string };
export async function run(ctx: Ctx, key: string, opt: { maxMs?: number } = {}): Promise<Lauf> {
  const t0 = ctx.now(), maxMs = opt.maxMs ?? 110000, out: Lauf = { status: 200, symbols: 0, resolved: 0, deferred: 0, calls: {} };
  let G: Gruppe[];
  try { G = await ctx.rpc('fc_due', { p_key: key, p_max: 200 }) || []; }
  catch (e) { return { ...out, status: /bad_key/.test(String((e as Error).message)) ? 401 : 500, error: String((e as Error).message) }; }
  const stop = new Set<string>(), Q: Record<string, Kursquelle> = {};
  // Minutengrenze: bis zur nächsten Minute warten, solange die Zeit des Laufs reicht; Tagesgrenze: Quelle für diesen Lauf beenden
  const call = async <T>(g: Gruppe, fn: () => Promise<T>): Promise<T> => {
    for (let k = 0; ; k++) {
      try { out.calls[g.source] = (out.calls[g.source] || 0) + 1; return await fn(); }
      catch (e) {
        if (!(e instanceof LimitError)) throw e;
        if (e.kind === 'day') { stop.add(g.source); throw e; }
        const wait = 60000 - (ctx.now() % 60000) + 1000;
        if (k >= 3 || ctx.now() - t0 + wait > maxMs) throw e;
        await ctx.sleep(wait);
      }
    }
  };
  for (const g of G) {
    if (ctx.now() - t0 > maxMs || stop.has(g.source) || !QUELLEN[g.source]) { out.deferred++; continue; }
    const q = Q[g.source] || (Q[g.source] = QUELLEN[g.source](ctx));
    const s: Sym = { symbol: g.symbol, market: g.market, source: g.source, src: g.src_symbol, name: '' };
    const from = Math.min(...g.items.map(i => dS(Date.parse(i.checked_to)))), now = ctx.now();
    let daily: Candle[];
    try { daily = await call(g, () => q.daily(s, from, now + DAY)); }
    catch (_) { out.deferred++; continue; } // nicht erreichbar bzw. Limit: nächster Lauf
    const hc = new Map<number, Candle[] | null>();
    const hourly = async (day: number) => {
      if (!hc.has(day)) { try { hc.set(day, await call(g, () => q.hourly(s, day, day + DAY))); } catch (_) { hc.set(day, null); } }
      return hc.get(day) as Candle[] | null;
    };
    const L: Ergebnis[] = [];
    for (const it of g.items) L.push(await evalFc(it, daily, hourly, now));
    try { out.resolved += await ctx.rpc('fc_save', { p_key: key, p_list: L }) || 0; out.symbols++; } catch (e) { out.error = String((e as Error).message); }
  }
  return out;
}

// ---------------------------------------------------------------- Anfragen
function serviceKey(env: Env): string | undefined {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return o.default || Object.values(o)[0] as string; } catch (_) { return undefined; }
}
export function makeCtx(env: Env, f: typeof fetch = fetch, opt: { now?: () => number, sleep?: (ms: number) => Promise<void> } = {}): Ctx | null {
  const url = env('SUPABASE_URL'), key = serviceKey(env);
  if (!url || !key) return null;
  const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
  const rpc = async (name: string, args: unknown) => {
    const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Error((d && d.message) || 'error');
    return d;
  };
  return { f, env, rpc, now: opt.now || Date.now, sleep: opt.sleep || ((ms: number) => new Promise<void>(r => setTimeout(r, ms))) };
}

export async function handle(req: Request, env: Env, f: typeof fetch = fetch, opt: { now?: () => number, sleep?: (ms: number) => Promise<void>, maxMs?: number } = {},
  later?: (p: Promise<unknown>) => void): Promise<Response> {
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'bad_request' });
  try {
    const ctx = makeCtx(env, f, opt);
    if (!ctx) return out(500, { error: 'config' });
    const body = await req.json().catch(() => null) || {};
    // Auswertung (pg_cron, Schlüssel aus fc_cfg)
    if (body.action === 'run') {
      const k = req.headers.get('x-fc-key') || '';
      if (!/^[0-9a-f]{64}$/.test(k)) return out(401, { error: 'bad_key' });
      const p = run(ctx, k, { maxMs: opt.maxMs });
      if (later) { later(p.catch(() => null)); return out(202, { ok: true }); } // Supabase: im Hintergrund weiter, pg_net wartet nicht
      const r = await p;
      return out(r.status, r);
    }
    if (body.action !== 'search' && body.action !== 'create' && body.action !== 'price') return out(400, { error: 'bad_request' });
    // Wer fragt? Nur angemeldete Konten (keine Gäste)
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await f(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: serviceKey(env) as string, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out(401, { error: 'not_signed_in' });
    const user = await ur.json().catch(() => null);
    if (!user || !user.id) return out(401, { error: 'not_signed_in' });
    if (user.is_anonymous) return out(403, { error: 'need_account' });

    if (body.action === 'search') {
      const q = clean(body.q, 20);
      if (!q) return out(200, { list: [] });
      let list: Sym[] = [], limited = false;
      for (const id of [...new Set(Object.values(MARKT))]) {
        try { list = list.concat(await QUELLEN[id](ctx).search(q)); }
        catch (e) { if (e instanceof LimitError) limited = true; /* Quelle gerade nicht erreichbar: die anderen zeigen */ }
      }
      return out(200, { list: list.map(s => ({ symbol: s.symbol, market: s.market, name: s.name })), limited });
    }

    // Kurs mit Zeitpunkt (Formular und Anlegen teilen sich den Zwischenspeicher)
    const quote = (q: Kursquelle, s: Sym) => cached<{ p: number, at: number }>(ctx, 'pxt:' + s.source + ':' + s.src, 60, async () => ({ p: await q.price(s), at: ctx.now() }));
    const pxErr = (e: unknown) => e instanceof UnknownSymbol ? out(400, { error: 'fc_symbol' }) : e instanceof LimitError ? out(503, { error: 'fc_busy' }) : out(502, { error: 'fc_price' });
    if (body.action === 'price') {
      const market = String(body.market || '') as Markt, symbol = String(body.symbol || '').toUpperCase();
      if (!MARKT[market]) return out(400, { error: 'fc_symbol' });
      const q = QUELLEN[MARKT[market]](ctx), s = q.toSym(symbol, market);
      if (!s) return out(400, { error: 'fc_symbol' });
      try { const r = await quote(q, s); return out(200, { price: r.p, at: r.at, currency: currency(s.symbol, s.market) }); } catch (e) { return pxErr(e); }
    }

    // create: Prognose prüfen, Kurs abfragen, Beitrag anlegen
    const fc = body.fc || {}, a = body.args || {};
    const market = String(fc.market || '') as Markt, symbol = String(fc.symbol || '').toUpperCase();
    if (!MARKT[market]) return out(400, { error: 'fc_symbol' });
    const q = QUELLEN[MARKT[market]](ctx), s = q.toSym(symbol, market, fc.name);
    if (!s) return out(400, { error: 'fc_symbol' });
    const dir = fc.dir === 'down' ? 'down' : fc.dir === 'up' ? 'up' : '', target = num(fc.target), inval = num(fc.inval), hz = String(fc.horizon || '');
    if (!dir || !(target > 0) || !(inval > 0) || !/^(1w|1m|3m|6m|1y|2y)$/.test(hz)) return out(400, { error: 'fc_bad' });
    if ((dir === 'up' && !(target > inval)) || (dir === 'down' && !(target < inval))) return out(400, { error: 'fc_order' });
    let price: number;
    try { price = (await quote(q, s)).p; } catch (e) { return pxErr(e); }
    const p_fc = { symbol: s.symbol, market: s.market, source: s.source, src_symbol: s.src, name: s.name, dir, target, inval, horizon: hz, price };
    if (body.private === true) { // private Prognose (05.12.2026 abends): kein Beitrag, Notiz und angehängter Chart aus der Galerie
      const chart = body.chart == null ? null : Number(body.chart);
      if (chart !== null && !(Number.isInteger(chart) && chart > 0)) return out(400, { error: 'bad_chart' });
      try {
        const fid = await ctx.rpc('forecast_private_create', { p_uid: user.id, p_fc, p_note: String(body.note ?? '').slice(0, 600), p_chart: chart });
        return out(200, { fc: fid, price });
      } catch (e) {
        const m = String((e as Error).message || 'error');
        return out(400, { error: m, price: /fc_order/.test(m) ? price : undefined, currency: currency(s.symbol, s.market) });
      }
    }
    try {
      const id = await ctx.rpc('forecast_post_create', { p_uid: user.id, p_channel: a.p_channel, p_title: a.p_title, p_body: a.p_body ?? '', p_kind: a.p_kind,
        p_image: a.p_image ?? null, p_check_state: a.p_check_state ?? null, p_check_text: a.p_check_text ?? null, p_fc });
      return out(200, { id, price });
    } catch (e) {
      const m = String((e as Error).message || 'error');
      return out(400, { error: m, price: /fc_order/.test(m) ? price : undefined, currency: currency(s.symbol, s.market) });
    }
  } catch (_) {
    return out(500, { error: 'error' });
  }
}

// @ts-ignore: Deno und EdgeRuntime gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k), fetch, {},
  // @ts-ignore
  typeof EdgeRuntime !== 'undefined' ? (p: Promise<unknown>) => EdgeRuntime.waitUntil(p) : undefined));
