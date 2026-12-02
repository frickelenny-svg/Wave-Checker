// Hilfen für die Push-Tests (02.12.2026, Lenny): Empfänger-Schlüssel wie ein Browser (p256dh/auth), Entschlüsseln nach RFC 8291,
// VAPID-Unterschrift prüfen (RFC 8292) und die echte Edge Function push-senden gegen die Test-Datenbank (PGlite) laufen lassen.
// Push-Dienst = Attrappe: Adressen https://push.test/<Name>; jede Zustellung wird entschlüsselt und mitgeschrieben.
const path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..', '..');
const S = crypto.subtle, b64u = b => Buffer.from(b).toString('base64url'), unb = s => new Uint8Array(Buffer.from(s, 'base64url'));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hmac = async (k, d) => new Uint8Array(await S.sign('HMAC', await S.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), d));
const te = new TextEncoder();

// Schlüssel eines Geräts (wie pushManager.subscribe): öffentlich p256dh, auth; privat zum Entschlüsseln
async function makeUa(name) {
  const kp = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await S.exportKey('raw', kp.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16));
  return { name, endpoint: 'https://push.test/' + name, p256dh: b64u(pub), auth: b64u(auth), priv: kp.privateKey, pub };
}
async function decrypt(ua, body) {
  const b = new Uint8Array(body), salt = b.slice(0, 16), rs = new DataView(b.buffer, b.byteOffset + 16, 4).getUint32(0), idl = b[20], as = b.slice(21, 21 + idl), ct = b.slice(21 + idl);
  if (rs !== 4096 || idl !== 65) throw new Error('Kopf falsch: rs ' + rs + ', idlen ' + idl);
  const asKey = await S.importKey('raw', as, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: asKey }, ua.priv, 256));
  const ikm = await hmac(await hmac(unb(ua.auth), shared), cat(te.encode('WebPush: info\0'), ua.pub, as, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const pt = new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: nonce }, await S.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), ct));
  if (pt[pt.length - 1] !== 2) throw new Error('Trennzeichen fehlt');
  return JSON.parse(new TextDecoder().decode(pt.slice(0, -1)));
}
// Authorization: vapid t=<JWT>, k=<öffentlicher Schlüssel>
async function checkVapid(h, endpoint, pubWant) {
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(h || ''); if (!m) return 'Kopf ' + h;
  if (m[2] !== pubWant) return 'falscher öffentlicher Schlüssel';
  const [a, p, s] = m[1].split('.'), claims = JSON.parse(Buffer.from(p, 'base64url'));
  if (JSON.parse(Buffer.from(a, 'base64url')).alg !== 'ES256') return 'alg';
  if (claims.aud !== new URL(endpoint).origin) return 'aud ' + claims.aud;
  if (!/^mailto:/.test(claims.sub) || !(claims.exp > Date.now() / 1000 && claims.exp < Date.now() / 1000 + 86400)) return 'sub/exp';
  const k = await S.importKey('raw', unb(m[2]), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return (await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb(s), te.encode(a + '.' + p))) ? '' : 'Unterschrift ungültig';
}
// Testschlüssel (nur für die Tests, nicht der echte private Schlüssel)
async function makeVapid() {
  const kp = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), j = await S.exportKey('jwk', kp.privateKey);
  return { pub: b64u(cat(new Uint8Array([4]), unb(j.x), unb(j.y))), priv: j.d };
}

// Edge Function gegen die Test-Datenbank: PostgREST-Aufrufe → D.rpc('service', …), Push-Dienst → Attrappe
async function makeFn(D, uas) {
  const FN = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/push-senden/index.ts')).href);
  const V = await makeVapid(), URL0 = 'https://db.test';
  const env = k => ({ SUPABASE_URL: URL0, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test', VAPID_PUBLIC_KEY: V.pub, VAPID_PRIVATE_KEY: V.priv })[k];
  const out = { got: [], status: {}, bad: [] };
  const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
  const f = async (url, o) => {
    if (url.startsWith(URL0 + '/rest/v1/rpc/')) {
      if (o.headers.apikey !== 'sb_secret_test') return new Response('{}', { status: 401 });
      try { return new Response(JSON.stringify(plain(await D.rpc('service', url.split('/').pop(), JSON.parse(o.body)))), { status: 200 }); }
      catch (e) { return new Response(JSON.stringify({ message: e.message }), { status: 400 }); }
    }
    const ua = uas().find(u => u.endpoint === url);
    if (!ua) { out.bad.push('unbekannte Adresse ' + url); return new Response('', { status: 404 }); }
    const st = out.status[ua.name] || 201;
    const v = await checkVapid(o.headers.Authorization, url, V.pub); if (v) out.bad.push(ua.name + ': VAPID ' + v);
    if (o.headers['Content-Encoding'] !== 'aes128gcm' || !(+o.headers.TTL > 0)) out.bad.push(ua.name + ': Kopfzeilen');
    if (st < 300) { try { out.got.push({ to: ua.name, msg: await decrypt(ua, o.body), topic: o.headers.Topic }); } catch (e) { out.bad.push(ua.name + ': ' + e.message); } }
    return new Response('', { status: st });
  };
  // „Warten“: statt zu schlafen die offenen Einträge älter machen (die Function holt nur Einträge ab 4 Sekunden ab)
  const sleep = async ms => { await D.db.query("update public.push_queue set created_at = created_at - make_interval(secs => $1) where claimed_at is null", [ms / 1000]); };
  const key = async () => (await D.db.query('select key from public.push_cfg where id = 1')).rows[0].key;
  // run(): wie ein Aufruf durch pg_net; Ergebnis = neu zugestellte Mitteilungen
  const run = async (k) => { const n0 = out.got.length; const r = await FN.run(env, f, { sleep }, k === undefined ? await key() : k); r.new = out.got.slice(n0); return r; };
  const handle = async (headers) => FN.handle(new Request('https://fn.test/push-senden', { method: 'POST', headers }), env, f, { sleep });
  return { FN, run, handle, out, key, V };
}
module.exports = { makeUa, decrypt, checkVapid, makeFn, b64u };
