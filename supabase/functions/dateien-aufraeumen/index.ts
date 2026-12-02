// Supabase Edge Function „dateien-aufraeumen“ (01.12.2026, Lenny): täglicher Löschjob der Privatchats.
// Löscht Dateien (Bilder, PDF) im privaten Bucket „dm“ von Chats, deren letzte Nachricht älter als 90 Tage ist, und Dateien ohne Nachricht
// (Konto gelöscht, Senden abgebrochen; älter als 1 Tag). Die Texte der Nachrichten bleiben (file_gone). Welche Dateien fällig sind, sagt die
// Datenbank (dm_files_due, nur Service-Rolle); gelöscht wird über die Storage-API (direktes Löschen in storage.objects lässt Supabase nicht zu).
// Aufruf: täglich von der GitHub Action „Supabase wach halten“ (.github/workflows/supabase-ping.yml). Jeder darf die Funktion aufrufen: Sie löscht
// nur, was ohnehin fällig ist, und läuft höchstens einmal pro Stunde (dm_cleanup_claim). „Verify JWT“ ausschalten.
// Einrichtung: docs/community.md, Abschnitt „Freunde und Privatchats“. Nur fetch, keine Bibliotheken: läuft in Supabase (Deno) und im Test (Node).

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
type Env = (k: string) => string | undefined;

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
    const url = env('SUPABASE_URL'), key = serviceKey(env);
    if (!url || !key) return out(500, { error: 'config' });
    const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
    if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key;
    const rpc = async (name: string, args: unknown) => {
      const r = await f(url + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error((d && d.message) || 'rpc ' + name);
      return d;
    };
    if (!(await rpc('dm_cleanup_claim', {}))) return out(200, { skipped: true });
    let removed = 0;
    for (let round = 0; round < 10; round++) { // höchstens 10 × 500 Dateien je Lauf
      const due: string[] = await rpc('dm_files_due', { p_limit: 500 });
      if (!due || !due.length) break;
      // Storage-API: DELETE /storage/v1/object/dm mit {prefixes: [...]}; fehlende Dateien gelten als gelöscht
      const r = await f(url + '/storage/v1/object/dm', { method: 'DELETE', headers: h, body: JSON.stringify({ prefixes: due }) });
      if (!r.ok) return out(500, { error: 'storage', removed });
      await rpc('dm_files_gone', { p_paths: due });
      removed += due.length;
      if (due.length < 500) break;
    }
    return out(200, { removed });
  } catch (e) {
    return out(500, { error: String((e as Error).message || e) });
  }
}

// @ts-ignore: Deno gibt es nur in Supabase, nicht im Test
if (typeof Deno !== 'undefined') Deno.serve((req: Request) => handle(req, (k: string) => Deno.env.get(k)));
