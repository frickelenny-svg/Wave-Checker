// Supabase Edge Function „push-senden“ (02.12.2026, Lenny): schickt Push-Mitteilungen (Web Push mit VAPID) bei neuer Privatnachricht,
// Freundschaftsanfrage, angenommener Anfrage und Kommentar unter einem eigenen Beitrag, seit 05.12.2026 auch, wenn eine eigene Prognose ausgewertet ist,
// und sonntagabends den Wochenrückblick „Mein Lernstand“ (Schalter wk, anfangs aus; angestoßen von learn_week_kick).
// Seit 08.12.2026: an Admins jede neue „Wertung falsch?“-Meldung aus „Fehler finden“ (Art ff, angelegt von ff_report; Tipp öffnet die Moderation).
// Seit 09.12.2026: Text in der Sprache des Empfängers (Feld lang aus push_claim, Sprachwahl im Konto; sonst Deutsch).
// Ablauf: Ein Trigger in der Datenbank (supabase/schema.sql, Abschnitt „Push-Mitteilungen“) legt einen Eintrag in push_queue an und ruft
// diese Function über pg_net mit dem Schlüssel aus push_cfg auf (Kopfzeile x-push-key). Die Function holt mit push_claim alles ab, was
// mindestens 4 Sekunden alt ist (schnelle Folgen werden so zusammengefasst; Einstellungen, „schon gelesen“ und „Chat gerade offen“ prüft die
// Datenbank), verschlüsselt je Abo die Mitteilung (RFC 8291, aes128gcm), unterschreibt den Aufruf (VAPID, RFC 8292) und meldet abgelaufene
// Abos (404/410) mit push_gone zurück, die dann gelöscht werden.
// Secrets: VAPID_PRIVATE_KEY (privater Schlüssel, nur hier), VAPID_PUBLIC_KEY (derselbe öffentliche Schlüssel wie PUSH_KEY in
// js/community/mitteilungen.js). SUPABASE_URL und der Service-Schlüssel sind automatisch vorhanden. „Verify JWT“ ausschalten.
// Einrichtung: docs/community.md, Abschnitt „Push-Mitteilungen“. Nur fetch und WebCrypto, keine Bibliotheken: läuft in Supabase (Deno)
// und im Test (tests/push.js, tests/push-db.js, Node).

type Env = (k: string) => string | undefined;
type Opt = { sleep?: (ms: number) => Promise<void>, now?: () => number, maxMs?: number };
type Sub = { id: number, endpoint: string, p256dh: string, auth: string };
type Item = { kind: string, ref: number | null, n: number, actors: number, actor: string | null, unread: number | null, body: string | null,
  file: string | null, who: string | null, title: string | null, chat: number | null, subs: Sub[],
  fc?: { symbol: string, market: string, status: string, post: number | null, target?: number | null, inval?: number | null, private?: boolean } | null, // fc: eigene Prognose ausgewertet (05.12.2026)
  wk?: { n: number, prev: number, e: number, top: string | null } | null, // wk: Wochenrückblick „Mein Lernstand“ (05.12.2026)
  ff?: { answer: string, pattern: string, rule: string } | null, // ff: neue Wertungsmeldung, nur an Admins (08.12.2026)
  mt?: string | null, // mt: neuer EW-Marathon, Woche '2026-W51' (09.12.2026)
  lang?: string, // Sprache des Empfängers 'de' | 'en' aus dem Konto (09.12.2026)
  ev?: { typ: string, symbol?: string, dir?: string } | null }; // Ereignis einer Privatnachricht: geteilte Prognose bzw. Chart (09.12.2026)
// Namen der Muster für den Wochenrückblick (wie PAT[…].title in der App)
const MUSTER: Record<string, string> = { imp: 'Impuls', zig: 'Zigzag', dl: 'Leading Diagonale', db: 'Beendende Diagonale', de: 'Expandierende Diagonale',
  fr: 'Regular Flat', fe: 'Expanded Flat', fru: 'Running Flat', trk: 'Kontrahierendes Dreieck', tre: 'Expandierendes Dreieck',
  dz: 'Double Zigzag (W-X-Y)', tz: 'Dreifache Form (W-X-Y-X-Z)' };
const MUSTER_EN: Record<string, string> = { imp: 'Impulse', zig: 'Zigzag', dl: 'Leading Diagonal', db: 'Ending Diagonal', de: 'Expanding Diagonal',
  fr: 'Regular Flat', fe: 'Expanded Flat', fru: 'Running Flat', trk: 'Contracting Triangle', tre: 'Expanding Triangle',
  dz: 'Double Zigzag (W-X-Y)', tz: 'Triple Three (W-X-Y-X-Z)' }; // Glossar docs/glossar-de-en.md (09.12.2026)

const SUBJECT = 'mailto:wavechecker.info@gmail.com'; // Kontakt für die Push-Dienste (steht auch im Impressum)
const enc = new TextEncoder();

function serviceKey(env: Env): string | undefined {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return o.default || Object.values(o)[0] as string; } catch (_) { return undefined; }
}
const b64u = (b: ArrayBuffer | Uint8Array) => { const u = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (const x of u) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s: string) => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// VAPID: JWT (ES256) für den Push-Dienst; Schlüssel aus privatem d und öffentlichem Punkt (65 Byte, 0x04 || x || y)
export async function vapidAuth(endpoint: string, pub: string, priv: string, now = Date.now()): Promise<string> {
  const p = unb64u(pub);
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: priv, x: b64u(p.slice(1, 33)), y: b64u(p.slice(33, 65)), ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: SUBJECT })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + pub;
}

// Verschlüsselung nach RFC 8291 (Inhalt aes128gcm, ein Datensatz)
export async function encrypt(sub: { p256dh: string, auth: string }, text: string): Promise<Uint8Array> {
  const ua = unb64u(sub.p256dh), secret = unb64u(sub.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey } as EcdhKeyDeriveParams, eph.privateKey, 256));
  const ikm = await hmac(await hmac(secret, shared), cat(enc.encode('WebPush: info\0'), ua, as, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // Datensatzgröße 4096
  return cat(salt, rs, new Uint8Array([as.length]), as, ct);
}

const cut = (s: string | null, n: number) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
// Text der Mitteilung in der Sprache des Empfängers (seit 09.12.2026, Lenny: it.lang aus dem Fortschritt im Konto, _user_lang in schema.sql;
// Gäste und Konten ohne Wahl: Deutsch). Deutsch mit „du“. url öffnet beim Antippen genau den Chat bzw. Beitrag (js/community/mitteilungen.js, pushGo)
export function message(it: Item): { title: string, body: string, tag: string, url: string } {
  const en = it.lang === 'en', L = (de: string, e: string) => en ? e : de;
  const who = it.actor || L('Jemand', 'Someone');
  if (it.kind === 'dm') {
    // Ereignisse statt fertiger Sätze (09.12.2026): geteilte Prognose bzw. geteilter Chart, Text erst hier in der Sprache des Empfängers
    const ev = it.ev, evTxt = ev && ev.typ === 'prognose' ? L('Prognose ', 'Forecast ') + (ev.symbol || '') + (ev.dir === 'up' ? L(' ▲ steigt', ' ▲ rises') : L(' ▼ fällt', ' ▼ falls'))
      : ev && ev.typ === 'chart' ? L('hat einen Chart geteilt', 'shared a chart') : '';
    const n = Math.max(1, it.unread || it.n || 1), what = it.file === 'image' ? L('hat ein Bild gesendet', 'sent an image') : it.file === 'pdf' ? L('hat eine PDF-Datei gesendet', 'sent a PDF file')
      : evTxt || cut(it.body, 120);
    return { title: n > 1 ? L(n + ' neue Nachrichten von ' + who, n + ' new messages from ' + who) : who, body: n > 1 ? (it.file || (ev && ev.typ === 'chart') ? who + ' ' + what : what) : what,
      tag: 'dm-' + it.ref, url: '/?community=1&dm=' + it.ref };
  }
  if (it.kind === 'req') return { title: it.n > 1 ? L(it.n + ' neue Freundschaftsanfragen', it.n + ' new friend requests') : L('Neue Freundschaftsanfrage', 'New friend request'),
    body: it.n > 1 ? L('Von ' + who + ' und ' + (it.n - 1 === 1 ? 'einer weiteren Person' : (it.n - 1) + ' weiteren'), 'From ' + who + ' and ' + (it.n - 1 === 1 ? 'one other person' : (it.n - 1) + ' others'))
      : L(who + ' möchte mit dir befreundet sein.', who + ' wants to be your friend.'),
    tag: 'req', url: '/?community=1&freunde=anfragen' };
  if (it.kind === 'acc') return { title: L('Anfrage angenommen', 'Request accepted'), body: L(who + ' hat deine Freundschaftsanfrage angenommen.', who + ' accepted your friend request.'),
    tag: 'acc-' + (it.chat || ''), url: it.chat ? '/?community=1&dm=' + it.chat : '/?community=1&freunde=chats' };
  if (it.kind === 'fc') { // Prognose ausgewertet (05.12.2026): „Deine BTC-Prognose hat das Ziel erreicht“
    const f = it.fc || { symbol: '', market: '', status: '', post: null }, s = f.market === 'crypto' ? f.symbol.replace(/USD$/, '') : f.symbol;
    const what = (en ? { hit: 'reached its target', invalid: 'was invalidated', expired: 'has expired', unclear: 'ended unclear' }
      : { hit: 'hat das Ziel erreicht', invalid: 'wurde invalidiert', expired: 'ist abgelaufen', unclear: 'ist unklar ausgegangen' } as Record<string, string>)[f.status] || L('wurde ausgewertet', 'has been evaluated');
    // Werte mit Währung (05.12.2026 abends): Krypto und US-Aktien in USD, Forex in der zweiten Währung (wie currency() in der Function prognosen);
    // Zahlenformat je Sprache (09.12.2026): 1.234,5 bzw. 1,234.5
    const cur = f.market === 'fx' && /^[A-Z]{6}$/.test(f.symbol) ? f.symbol.slice(3) : 'USD';
    const v = (x: number | null | undefined) => x == null ? '' : Number(x).toLocaleString(en ? 'en-US' : 'de-DE', { maximumFractionDigits: Number(x) >= 100 ? 2 : Number(x) >= 1 ? 4 : 6 }) + ' ' + cur;
    const t = v(f.target), i = v(f.inval), tap = L('Tippe, um den Beitrag zu öffnen.', 'Tap to open the post.');
    const body = f.status === 'unclear' ? (t && i ? L('Ziel (' + t + ') und Invalidierung (' + i + ') wurden am selben Tag erreicht.', 'Target (' + t + ') and invalidation (' + i + ') were both reached on the same day.')
        : L('Ziel und Invalidierung wurden am selben Tag erreicht.', 'Target and invalidation were both reached on the same day.'))
      : f.status === 'hit' && t ? L('Ziel ' + t + ' erreicht. ', 'Target ' + t + ' reached. ') + tap
      : f.status === 'invalid' && i ? L('Invalidierung ' + i + ' erreicht. ', 'Invalidation ' + i + ' reached. ') + tap
      : f.status === 'expired' && t ? L('Frist vorbei, Ziel ' + t + ' nicht erreicht. ', 'Deadline passed, target ' + t + ' not reached. ') + tap : tap;
    return { title: L('Deine ' + s + '-Prognose ' + what, 'Your ' + s + ' forecast ' + what), body,
      tag: 'fc-' + it.ref, url: f.post ? '/?community=1&post=' + f.post : f.private ? '/?prognosen=1' : '/?community=1' }; // private ohne Beitrag: Reiter „Prognosen“ (05.12.2026 abends)
  }
  if (it.kind === 'wk') { // Wochenrückblick (05.12.2026): „12 Runden, 75 % beim 1. Versuch richtig (Vorwoche: 8). Am meisten geübt: Impuls.“
    const w = it.wk || { n: 0, prev: 0, e: 0, top: null }, n = Number(w.n) || 0, name = w.top ? (en ? MUSTER_EN : MUSTER)[w.top] : '', p = Math.round((Number(w.e) || 0) / (n || 1) * 100);
    const body = !n ? L('Diese Woche hast du nicht geübt. Schau, welche Muster heute fällig sind.', "You didn't practice this week. See which patterns are due today.")
      : en ? (n === 1 ? '1 round' : n + ' rounds') + ', ' + p + '% right on the 1st try' + (w.prev ? ' (last week: ' + w.prev + ')' : '') + '.' + (name ? ' Practiced most: ' + name + '.' : '')
      : (n === 1 ? '1 Runde' : n + ' Runden') + ', ' + p + ' % beim 1. Versuch richtig' + (w.prev ? ' (Vorwoche: ' + w.prev + ')' : '') + '.' + (name ? ' Am meisten geübt: ' + name + '.' : '');
    return { title: L('Deine Woche im Lernstand', 'Your week in My progress'), body, tag: 'wk', url: '/?lernstand=1' };
  }
  if (it.kind === 'mt') { // EW-Marathon (09.12.2026): montags „Neuer EW-Marathon ist live“, Antippen öffnet den Marathon
    const kw = Number(String(it.mt || '').slice(-2)) || 0;
    return { title: L('Neuer EW-Marathon ist live', 'New EW Marathon is live'),
      body: kw ? L('KW ' + kw + ': 12 Charts, eine Rangliste. Ein Versuch, Zeit bis Sonntag.', 'Week ' + kw + ': 12 charts, one leaderboard. One attempt, open until Sunday.')
        : L('12 Charts, eine Rangliste. Ein Versuch, Zeit bis Sonntag.', '12 charts, one leaderboard. One attempt, open until Sunday.'),
      tag: 'mt', url: '/?marathon=1' };
  }
  if (it.kind === 'ff') { // Wertungsmeldung (08.12.2026): „Neue Wertungsmeldung: ‚no new low‘ (Regular Flat)“
    const f = it.ff || { answer: '', pattern: '', rule: '' }, name = (en ? MUSTER_EN : MUSTER)[f.pattern] || f.pattern;
    return { title: (en ? 'New scoring report: “' + cut(f.answer, 70) + '”' : 'Neue Wertungsmeldung: ‚' + cut(f.answer, 70) + '‘') + (name ? ' (' + name + ')' : ''),
      body: L('Tippe, um die gemeldeten Wertungen zu öffnen.', 'Tap to open the reported scorings.'), tag: 'ff-' + it.ref, url: '/?community=1&admin=wertungen' };
  }
  const t = en ? '“' + cut(it.title, 60) + '”' : '„' + cut(it.title, 60) + '“';
  return { title: it.n > 1 ? L(it.n + ' neue Antworten auf ' + t, it.n + ' new replies to ' + t) : L((it.who || 'Jemand') + ' hat geantwortet', (it.who || 'Someone') + ' replied'),
    body: it.n > 1 ? L('Zuletzt ', 'Latest: ') + (it.who || '') + ': ' + cut(it.body, 100) : t + ': ' + cut(it.body, 100),
    tag: 'reply-' + it.ref, url: '/?community=1&post=' + it.ref };
}

export async function run(env: Env, f: typeof fetch = fetch, opt: Opt = {}, pushKey = ''): Promise<{ status: number, sent: number, gone: number, error?: string }> {
  const url = env('SUPABASE_URL'), key = serviceKey(env), pub = env('VAPID_PUBLIC_KEY'), priv = env('VAPID_PRIVATE_KEY');
  if (!url || !key || !pub || !priv) return { status: 500, sent: 0, gone: 0, error: 'config' };
  const sleep = opt.sleep || ((ms: number) => new Promise<void>(r => setTimeout(r, ms))), now = opt.now || Date.now, t0 = now(), maxMs = opt.maxMs ?? 25000;
  const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
  const rpc = async (name: string, args: unknown) => { const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
    const d = await r.json().catch(() => null); if (!r.ok) throw new Error((d && d.message) || 'error'); return d; };
  let sent = 0, gone = 0;
  for (let round = 0; round < 12; round++) {
    let res: { items: Item[], wait: number | null };
    try { res = await rpc('push_claim', { p_key: pushKey }); }
    catch (e) { return { status: /bad_key/.test(String((e as Error).message)) ? 401 : 500, sent, gone, error: String((e as Error).message) }; }
    const G: number[] = [], OK: number[] = [];
    for (const it of res.items || []) {
      const m = message(it), text = JSON.stringify(m);
      for (const s of it.subs || []) {
        try {
          const body = await encrypt(s, text);
          const r = await f(s.endpoint, { method: 'POST', body, headers: { Authorization: await vapidAuth(s.endpoint, pub, priv, now()), TTL: '86400',
            'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Urgency: 'normal', Topic: m.tag.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) } });
          if (r.status === 404 || r.status === 410) G.push(s.id); else if (r.ok) { OK.push(s.id); sent++; }
        } catch (_) { /* Push-Dienst nicht erreichbar: dieses Abo diesmal auslassen */ }
      }
    }
    if (G.length || OK.length) { try { gone += await rpc('push_gone', { p_key: pushKey, p_gone: G, p_ok: OK }) || 0; } catch (_) { /* nächstes Mal */ } }
    // Einträge, die noch keine 4 Sekunden alt sind: kurz warten und erneut abholen (höchstens rund 25 Sekunden je Aufruf)
    if (res.wait == null || now() - t0 + res.wait * 1000 > maxMs) break;
    await sleep(Math.ceil(res.wait * 1000) + 50);
  }
  return { status: 200, sent, gone };
}

export async function handle(req: Request, env: Env, f: typeof fetch = fetch, opt: Opt = {}, later?: (p: Promise<unknown>) => void): Promise<Response> {
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return out(405, { error: 'bad_request' });
  const k = req.headers.get('x-push-key') || '';
  if (!/^[0-9a-f]{64}$/.test(k)) return out(401, { error: 'bad_key' });
  const p = run(env, f, opt, k);
  if (later) { later(p.catch(() => null)); return out(202, { ok: true }); } // Supabase: im Hintergrund weiterlaufen, pg_net wartet nicht
  const r = await p;
  return out(r.status, r);
}

// @ts-ignore: Deno und EdgeRuntime gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k), fetch, {},
  // @ts-ignore
  typeof EdgeRuntime !== 'undefined' ? (p: Promise<unknown>) => EdgeRuntime.waitUntil(p) : undefined));
