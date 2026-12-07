// Prüfauftrag Turnstile (07.12.2026, Lenny): Wird das Token beim Posten als Gast wirklich serverseitig geprüft?
// Teil 1 (immer): echter Code der Edge Function gast-schreiben gegen den echten Cloudflare-Dienst siteverify, mit den öffentlichen
//   Test-Schlüsseln von Cloudflare (Secret 1x… = jedes Token gültig, 2x… = jedes ungültig). Supabase ist eine Attrappe, die nur mitschreibt,
//   ob guest_post_create aufgerufen wurde. Fälle: gültig (geht durch), fehlend, gefälscht (bei echtem, ablehnendem Secret), zu lang.
// Teil 2 (LIVE=1): die veröffentlichte Function in Supabase mit einem frischen Gast: ohne Token und mit gefälschtem Token muss „captcha“
//   kommen. Die Argumente sind absichtlich ungültig (Kanal gibt es nicht), damit selbst bei einer Lücke nichts gespeichert würde.
//   Ein gültiges Token gibt es live nur durch Lösen von Turnstile im Browser (das prüft der Gast-Beitrag in der App).
// Aufruf: node tests/turnstile.js  bzw.  LIVE=1 node tests/turnstile.js   (Secrets werden nie ausgegeben)
const path = require('path');
const ROOT = path.join(__dirname, '..');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };

(async () => {
  const FN = await import(require('url').pathToFileURL(path.join(ROOT, 'supabase/functions/gast-schreiben/index.ts')).href);
  const PASS = '1x0000000000000000000000000000000AA', FAIL = '2x0000000000000000000000000000000AA'; // öffentliche Test-Secrets von Cloudflare
  const run = async (secret, token) => {
    const calls = [];
    const f = async (url, o) => {
      if (String(url).includes('challenges.cloudflare.com')) return fetch(url, o); // echter Cloudflare-Dienst
      if (String(url).endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: '00000000-0000-0000-0000-000000000001', is_anonymous: true }), { status: 200 });
      calls.push(String(url)); return new Response('1', { status: 200 });
    };
    const env = k => ({ SUPABASE_URL: 'https://x.supabase.co', TURNSTILE_SECRET: secret, SUPABASE_SERVICE_ROLE_KEY: 'test' })[k];
    const body = { action: 'post', args: { p_channel: 'x', p_title: 't' } }; if (token !== undefined) body.token = token;
    const r = await FN.handle(new Request('https://x/f', { method: 'POST', headers: { Authorization: 'Bearer g' }, body: JSON.stringify(body) }), env, f);
    return { status: r.status, body: await r.json(), wrote: calls.some(u => u.includes('guest_post_create')) };
  };
  console.log('Teil 1: echter Funktionscode, echter Cloudflare-Dienst (Test-Schlüssel)');
  let r = await run(PASS, 'XXXX.DUMMY.TOKEN.XXXX');
  ok(r.status === 200 && r.wrote, 'gültiges Token: geht durch (' + r.status + ')');
  r = await run(PASS, undefined);
  ok(r.status === 403 && r.body.error === 'captcha' && !r.wrote, 'fehlendes Token: abgelehnt, nichts geschrieben (' + r.status + ')');
  r = await run(PASS, '');
  ok(r.status === 403 && !r.wrote, 'leeres Token: abgelehnt (' + r.status + ')');
  r = await run(FAIL, 'gefaelscht.' + 'a'.repeat(40));
  ok(r.status === 403 && r.body.error === 'captcha' && !r.wrote, 'gefälschtes Token (Cloudflare sagt nein): abgelehnt, nichts geschrieben (' + r.status + ')');
  r = await run(PASS, 'x'.repeat(3000));
  ok(r.status === 403 && !r.wrote, 'überlanges Token: abgelehnt ohne Anfrage (' + r.status + ')');

  if (process.env.LIVE) {
    console.log('Teil 2: veröffentlichte Function (Supabase), frischer Gast');
    const src = require('fs').readFileSync(path.join(ROOT, 'js/community/daten.js'), 'utf8');
    const URL0 = src.match(/url:'([^']+)'/)[1], KEY = src.match(/key:'([^']+)'/)[1];
    const sg = await (await fetch(URL0 + '/auth/v1/signup', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' })).json();
    ok(!!sg.access_token, 'Gast-Anmeldung');
    const call = async token => {
      const b = { action: 'post', args: { p_channel: 'gibt-es-nicht-test', p_name: 'Test', p_title: 'Turnstile-Test', p_body: '', p_kind: 'text' } };
      if (token !== undefined) b.token = token;
      const res = await fetch(URL0 + '/functions/v1/gast-schreiben', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + sg.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      return { status: res.status, body: await res.json().catch(() => ({})) };
    };
    let l = await call(undefined); ok(l.status === 403 && l.body.error === 'captcha', 'live ohne Token: ' + l.status + ' ' + l.body.error);
    l = await call('XXXX.DUMMY.TOKEN.XXXX'); ok(l.status === 403 && l.body.error === 'captcha', 'live mit Cloudflare-Test-Token (gefälscht für das echte Secret): ' + l.status + ' ' + l.body.error);
    l = await call('0.' + 'A'.repeat(300)); ok(l.status === 403 && l.body.error === 'captcha', 'live mit gefälschtem Token: ' + l.status + ' ' + l.body.error);
    const d = await fetch(URL0 + '/rest/v1/rpc/guest_post_create', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + sg.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_uid: sg.user.id, p_channel: 'gibt-es-nicht-test', p_name: 'T', p_title: 'T', p_body: '', p_kind: 'text', p_image: null, p_check_state: null, p_check_text: null }) });
    ok(d.status === 401 || d.status === 403 || d.status === 404, 'guest_post_create direkt (ohne Function) gesperrt: ' + d.status);
  }
  console.log(bad ? bad + ' Fehler' : 'Alles in Ordnung');
  process.exit(bad ? 1 : 0);
})();
