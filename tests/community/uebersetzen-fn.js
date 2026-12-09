// Testhilfe (09.12.2026, Lenny): echte Edge Function supabase/functions/uebersetzen mit nachgebautem fetch (Supabase Auth, PostgREST auf PGlite, DeepL).
// DeepL-Attrappe: hängt „[EN] “ bzw. „[DE] “ vor jeden Text und zählt die Aufrufe (calls). status = Antwort-Code der Attrappe (456, 429 … zum Testen).
// Genutzt von tests/uebersetzen-db.js und tests/uebersetzen.js. Anmeldung im Test: Header „Bearer fake.<uid>“.
const path = require('path');
const plain = x => JSON.parse(JSON.stringify(x === undefined ? null : x));
async function makeTrFn(D, opt = {}) {
  const FN = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'supabase/functions/uebersetzen/index.ts')).href);
  const S = { calls: 0, texts: [], status: 200, key: 'test-key:fx' };
  const ENV = k => ({ SUPABASE_URL: 'https://fake.supabase', SUPABASE_SERVICE_ROLE_KEY: 'svc', DEEPL_KEY: S.key })[k];
  const J = (st, b) => new Response(JSON.stringify(b), { status: st, headers: { 'Content-Type': 'application/json' } });
  const f = async (u, init = {}) => { const h = init.headers || {};
    if (u === 'https://fake.supabase/auth/v1/user') { const id = String(h.Authorization || '').replace('Bearer fake.', '');
      const r = id && (await D.db.query('select id, is_anonymous from auth.users where id::text = $1', [id])).rows[0]; return r ? J(200, r) : J(401, { msg: 'invalid JWT' }); }
    if (u === 'https://api-free.deepl.com/v2/translate') { S.calls++;
      if (h.Authorization !== 'DeepL-Auth-Key ' + S.key) return J(403, {});
      if (S.status !== 200) return J(S.status, {});
      const b = JSON.parse(init.body); S.texts.push(...b.text);
      return J(200, { translations: b.text.map(x => ({ detected_source_language: 'DE', text: (b.target_lang === 'DE' ? '[DE] ' : '[EN] ') + x })) }); }
    const m = u.match(/^https:\/\/fake\.supabase\/rest\/v1\/rpc\/(\w+)$/); if (m) { if (h.apikey !== 'svc') return J(401, { message: 'no key' });
      try { return J(200, plain(await D.rpc('service', m[1], JSON.parse(init.body)))); } catch (e) { return J(400, { message: e.message }); } }
    return J(404, {}); };
  // call(uid, {kind, id, lang}) → {status, body}
  S.call = async (uid, body) => { const r = await FN.handle(new Request('https://fake.supabase/functions/v1/uebersetzen', { method: 'POST',
    headers: { Authorization: 'Bearer fake.' + (uid || ''), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }), ENV, f);
    return { status: r.status, body: await r.json() }; };
  return S;
}
module.exports = { makeTrFn };
