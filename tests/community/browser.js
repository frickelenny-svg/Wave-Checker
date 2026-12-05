// Gemeinsame Supabase-Attrappe für Browser-Tests der Community (03.12.2026, Lenny): dieselbe Attrappe wie tests/community.js (FAKE wird von
// dort gelesen, damit beide gleich bleiben), Datenbank PGlite mit dem echten schema.sql, Bilder im Speicher. Ohne Edge Function (nur Konten).
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'community.js'), 'utf8');
const FAKE = SRC.slice(SRC.indexOf('const FAKE = `') + 14, SRC.indexOf('})();`;', SRC.indexOf('const FAKE = `')) + 5);
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
// page an die Datenbank D hängen; IMG = Map Pfad → {buf, type}; log = Liste der RPC-Aufrufe {uid, n}; fn = optional Edge Functions (n, uid, body) → {status, body} (05.12.2026)
async function attach(page, D, IMG, log, fn) {
  const byMail = async e => { const r = (await D.db.query('select id from auth.users where email = $1', [e])).rows; return r.length ? r[0].id : D.user(false, e); };
  await page.exposeFunction('__cmRpc', async (uid, n, a) => { if (log) log.push({ uid, n, a });
    try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
  await page.exposeFunction('__cmUser', (anon, email) => anon ? D.user(true) : byMail(email));
  await page.exposeFunction('__cmUp', async (uid, p, b64, size, type) => {
    if (size > 262144) return { data: null, error: { message: 'The object exceeded the maximum allowed size' } };
    try { await D.as(uid || null, tx => tx.query("insert into storage.objects (bucket_id, name, owner) values ('community', $1, $2)", [p, uid || null])); }
    catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
    IMG.set(p, { buf: Buffer.from(b64, 'base64'), type }); return { data: { path: p }, error: null }; });
  await page.exposeFunction('__cmRm', async (uid, ps) => { for (const p of ps) IMG.delete(p); return { data: [], error: null }; });
  await page.exposeFunction('__cmFn', fn || (async () => ({ status: 404, body: {} })));
  await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length), f = IMG.get(p);
    return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf }) : r.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(FAKE);
  return byMail;
}
module.exports = { FAKE, attach, plain };
