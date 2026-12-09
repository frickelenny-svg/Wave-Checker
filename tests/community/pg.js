// Lokale Test-Datenbank für die Community (30.11.2026, Lenny): PGlite (Postgres im Node-Prozess) mit Supabase-Nachbau
// (supabase-stub.sql) und dem echten supabase/schema.sql. Aufrufe laufen wie über die Supabase-API als Rolle anon bzw.
// authenticated mit den Claims des Nutzers, also mit Row Level Security. Braucht `npm i @electric-sql/pglite` (NODE_PATH).
const fs = require('fs'), path = require('path');
const { PGlite } = require('@electric-sql/pglite');
const ROOT = path.join(__dirname, '..', '..');

async function makeDb() {
  const db = new PGlite();
  await db.exec(fs.readFileSync(path.join(__dirname, 'supabase-stub.sql'), 'utf8'));
  await db.exec(fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8'));
  // als Rolle mit Claims ausführen (uid null = ohne Anmeldung)
  const as = (uid, fn) => db.transaction(async tx => {
    if (uid === 'service') { // Service-Rolle (Edge Function)
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: 'service_role' })]);
      await tx.exec('set local role service_role');
    } else if (uid) {
      const u = (await tx.query('select is_anonymous from auth.users where id = $1', [uid])).rows[0];
      await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role: 'authenticated', is_anonymous: !!(u && u.is_anonymous) })]);
      await tx.exec('set local role authenticated');
    } else {
      await tx.query("select set_config('request.jwt.claims', '', true)");
      await tx.exec('set local role anon');
    }
    return fn(tx);
  });
  // Funktion der API aufrufen (wie supabase.rpc), Fehler als Error mit message = Code aus raise exception
  // Wie PostgREST (05.12.2026, Lenny): stable/immutable-Funktionen laufen schreibgeschützt (sonst fiel fc_mine erst live auf)
  const vol = {};
  const rpc = async (uid, name, args = {}) => {
    if (!(name in vol)) vol[name] = ((await db.query("select provolatile v from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace", [name])).rows[0] || {}).v;
    return as(uid, async tx => {
    if (vol[name] === 's' || vol[name] === 'i') await tx.exec('set local transaction_read_only = on');
    const ks = Object.keys(args);
    const r = await tx.query('select public.' + name + '(' + ks.map((k, i) => k + ' => $' + (i + 1)).join(', ') + ') as r', ks.map(k => args[k]));
    return r.rows[0].r;
  });
  };
  const user = async (anon, email) => (await db.query('insert into auth.users (email, is_anonymous) values ($1, $2) returning id', [email || null, !!anon])).rows[0].id;
  // Gast schreibt wie über die Edge Function gast-schreiben (nach geprüftem Turnstile-Token): grpc(uid, 'post' | 'comment', args)
  const grpc = (uid, k, args) => rpc('service', 'guest_' + k + '_create', { p_uid: uid, ...args });
  return { db, as, rpc, grpc, user };
}
module.exports = { makeDb };
// Zweisprachigkeit (09.12.2026, Lenny): auch bei den Datenbank-Tests melden, wenn ein Schlüssel nur in einer Sprache existiert
require('../sprache-schluessel').warnen();
