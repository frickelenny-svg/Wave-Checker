// Supabase Edge Function „uebersetzen“ (09.12.2026, Lenny): übersetzt einen Beitrag, Kommentar oder eine Privatnachricht auf Knopfdruck mit DeepL
// (API Free) in die Sprache des Lesers. Nie automatisch, nur Konten (keine Gäste).
// Ablauf: App (js/community/uebersetzen.js) → diese Function mit der Anmeldung des Nutzers → Nutzer prüfen (/auth/v1/user) → tr_source (schema.sql,
// Abschnitt „Übersetzen“): darf der Nutzer den Text lesen, gibt es die Übersetzung schon (Zwischenspeicher translations), ist die Grenze von 50 neuen
// Übersetzungen am Tag erreicht → sonst DeepL → tr_save (speichert die Übersetzung für alle und zählt sie für den Nutzer).
// Secret: DEEPL_KEY (Schlüssel aus dem DeepL-Konto, API Free endet auf „:fx“). Nie im Browser. SUPABASE_URL und der Service-Schlüssel sind automatisch da.
// „Verify JWT“ ausschalten (die Function prüft die Anmeldung selbst, wie prognosen). Einrichtung: docs/community.md, Abschnitt „Übersetzen (DeepL)“.
// Nur fetch, keine Bibliotheken: läuft in Supabase (Deno) und im Test (tests/uebersetzen-db.js, tests/uebersetzen.js, Node).

type Env = (k: string) => string | undefined;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
function serviceKey(env: Env): string | undefined {
  const k = env('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { const o = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); return o.default || Object.values(o)[0] as string; } catch (_) { return undefined; }
}
// API Free: Schlüssel endet auf „:fx“ → api-free.deepl.com, sonst (Pro) api.deepl.com. DEEPL_URL nur für Tests.
const deeplUrl = (env: Env, key: string) => env('DEEPL_URL') || (key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com');

export async function handle(req: Request, env: Env, f: typeof fetch = fetch): Promise<Response> {
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return out(405, { error: 'bad_request' });
  try {
    const url = env('SUPABASE_URL'), key = serviceKey(env);
    if (!url || !key) return out(500, { error: 'tr_config' });
    const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
    if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
    const rpc = async (name: string, args: unknown) => {
      const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
      const d = await r.json().catch(() => null); if (!r.ok) throw new Error((d && d.message) || 'error'); return d;
    };
    const body = await req.json().catch(() => null) || {};
    const kind = String(body.kind || ''), id = Number(body.id), lang = String(body.lang || '');
    if (!/^(post|comment|dm)$/.test(kind) || !(Number.isInteger(id) && id > 0) || !/^(de|en)$/.test(lang)) return out(400, { error: 'bad_request' });
    // Wer fragt? Nur angemeldete Konten
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const ur = await f(url + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + jwt } });
    if (!ur.ok) return out(401, { error: 'not_signed_in' });
    const user = await ur.json().catch(() => null);
    if (!user || !user.id) return out(401, { error: 'not_signed_in' });
    if (user.is_anonymous) return out(403, { error: 'need_account' });

    let src: { cached: boolean, title?: string | null, body?: string, src?: string };
    try { src = await rpc('tr_source', { p_uid: user.id, p_kind: kind, p_id: id, p_lang: lang }); }
    catch (e) { return out(400, { error: String((e as Error).message || 'error') }); }
    if (src.cached) return out(200, { title: src.title ?? null, body: src.body ?? '', cached: true });

    const dk = env('DEEPL_KEY');
    if (!dk) return out(500, { error: 'tr_config' });
    const texts = [src.title, src.body].filter((x): x is string => typeof x === 'string' && x.length > 0);
    if (!texts.length) return out(200, { title: src.title ?? null, body: src.body ?? '', cached: false });
    const r = await f(deeplUrl(env, dk) + '/v2/translate', { method: 'POST',
      headers: { Authorization: 'DeepL-Auth-Key ' + dk, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: texts, target_lang: lang === 'en' ? 'EN-US' : 'DE', preserve_formatting: true }) });
    if (r.status === 456) return out(503, { error: 'tr_quota' });   // Monatskontingent von DeepL aufgebraucht
    if (r.status === 429) return out(503, { error: 'tr_busy' });    // zu viele Anfragen gerade
    if (r.status === 401 || r.status === 403) return out(500, { error: 'tr_config' }); // Schlüssel falsch
    if (!r.ok) return out(502, { error: 'tr_failed' });
    const j = await r.json().catch(() => null), tr: string[] = (j && j.translations || []).map((x: { text: string }) => String(x.text || ''));
    if (tr.length !== texts.length) return out(502, { error: 'tr_failed' });
    const hasTitle = typeof src.title === 'string' && src.title.length > 0;
    const title = hasTitle ? tr[0] : null, text = hasTitle ? (tr[1] ?? '') : tr[0];
    try { await rpc('tr_save', { p_uid: user.id, p_kind: kind, p_id: id, p_lang: lang, p_title: title, p_body: text, p_chars: texts.join('').length }); }
    catch (e) { return out(400, { error: String((e as Error).message || 'error') }); }
    return out(200, { title, body: text, cached: false });
  } catch (_) {
    return out(500, { error: 'tr_failed' });
  }
}

// @ts-ignore: Deno gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k), fetch));
