// Supabase Edge Function „gast-schreiben“ (01.12.2026, Lenny): Gast-Beiträge und Gast-Kommentare der Community nur mit gültigem
// Cloudflare-Turnstile-Token. Ablauf: 1) Gast aus seinem Supabase-Token bestimmen (anonyme Anmeldung = Geräte-ID),
// 2) Turnstile-Token bei Cloudflare prüfen (Secret TURNSTILE_SECRET), 3) erst dann guest_post_create bzw. guest_comment_create
// mit der Service-Rolle aufrufen (alle übrigen Regeln – Limits, Links, Rang, Sperre – prüft die Datenbank, supabase/schema.sql).
// Konten schreiben weiter direkt (post_create/comment_create), ohne Token.
// Einrichtung: docs/community.md, Abschnitt „Bot-Schutz Cloudflare Turnstile“. „Verify JWT“ ausschalten, die Funktion prüft selbst.
// Nur fetch, keine Bibliotheken: läuft so in Supabase (Deno) und im Test (tests/community.js, Node).

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type Env = (k: string) => string | undefined;

// Service-Schlüssel: alter JWT-Schlüssel (SUPABASE_SERVICE_ROLE_KEY) oder neuer Secret Key (SUPABASE_SECRET_KEYS)
function serviceKey(env: Env): string | undefined {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return o.default || Object.values(o)[0] as string; } catch (_) { return undefined; }
}

export async function handle(req: Request, env: Env, f: typeof fetch = fetch): Promise<Response> {
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'bad_request' });
  try {
    const url = env('SUPABASE_URL'), secret = env('TURNSTILE_SECRET'), key = serviceKey(env);
    if (!url || !secret || !key) return out(500, { error: 'config' });
    const body = await req.json().catch(() => null);
    if (!body || (body.action !== 'post' && body.action !== 'comment')) return out(400, { error: 'bad_request' });
    // 1) Wer schreibt? Nur Gäste (anonyme Anmeldung)
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await f(url + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out(401, { error: 'not_signed_in' });
    const user = await ur.json();
    if (!user || !user.id) return out(401, { error: 'not_signed_in' });
    if (!user.is_anonymous) return out(400, { error: 'not_guest' });
    // 2) Turnstile-Token prüfen (jedes Token gilt nur einmal und 5 Minuten)
    const token = typeof body.token === 'string' ? body.token : '';
    if (!token || token.length > 2048) return out(403, { error: 'captcha' });
    const form = new URLSearchParams({ secret, response: token });
    const ip = req.headers.get('CF-Connecting-IP') || (req.headers.get('X-Forwarded-For') || '').split(',')[0].trim();
    if (ip) form.set('remoteip', ip);
    const tv = await (await f(SITEVERIFY, { method: 'POST', body: form })).json().catch(() => ({}));
    if (!tv || tv.success !== true) return out(403, { error: 'captcha' });
    // 3) Schreiben als Service-Rolle, für genau diesen Gast
    const a = body.args || {};
    const [name, args] = body.action === 'post'
      ? ['guest_post_create', { p_uid: user.id, p_channel: a.p_channel, p_name: a.p_name, p_title: a.p_title, p_body: a.p_body ?? '', p_kind: a.p_kind,
          p_image: a.p_image ?? null, p_check_state: a.p_check_state ?? null, p_check_text: a.p_check_text ?? null }]
      : ['guest_comment_create', { p_uid: user.id, p_post: a.p_post, p_name: a.p_name, p_body: a.p_body }];
    const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
    if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key; // alter JWT-Schlüssel; neue Secret Keys nur als apikey
    const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
    const d = await r.json().catch(() => null);
    if (!r.ok) return out(400, { error: (d && d.message) || 'error' });
    return out(200, { id: d });
  } catch (_) {
    return out(500, { error: 'error' });
  }
}

// @ts-ignore: Deno gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k)));
