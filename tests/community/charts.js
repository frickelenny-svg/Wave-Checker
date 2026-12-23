// Gemeinsamer Aufbau für Browser-Tests rund um „Meine Charts“, Privatchat und Teilen (23.12.2026, Lenny): Attrappe, Grenzen und Beispielbild werden aus
// tests/galerie.js gelesen, damit beide gleich bleiben. Datenbank PGlite mit dem echten schema.sql, drei Buckets, signierte Links mit langem Token wie bei Supabase.
const fs = require('fs'), path = require('path'), http = require('http');
const { makeDb } = require('./pg');
const ROOT = path.resolve(__dirname, '..', '..'), SRC = fs.readFileSync(path.join(ROOT, 'tests', 'galerie.js'), 'utf8').replace(/\r/g, '');
const cut = (a, b) => SRC.slice(SRC.indexOf(a), SRC.indexOf(b, SRC.indexOf(a)) + b.length);
const FAKE = new Function(cut('const FAKE = `', '})();`;') + 'return FAKE')(), { PV, MKC } = new Function(cut('const PV = [', '; };\n') + 'return {PV, MKC}')();
const plain = v => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'bigint' ? Number(x) : x));
const TOKEN = 'eyJ' + 'a'.repeat(420); // so lang wie ein echtes Token von Supabase
const serve = port => new Promise(r => { const s = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': require('../typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(a); }); s.listen(port, () => r(s)); });
// Datenbank mit Anna und Ben (Konten, befreundet, ein Chat)
async function world() {
  const D = await makeDb(), FILES = new Map();
  const q1 = async (sql, a) => plain((await D.db.query(sql, a || [])).rows);
  const byMail = async e => { const r = await q1('select id from auth.users where email = $1', [e]); return r.length ? r[0].id : D.user(false, e); };
  const anna = await byMail('anna@x.de'); await D.rpc(anna, 'handle_set', { p_handle: 'Anna_EW' }); await D.rpc(anna, 'sync_level', { p_level: 22 });
  const ben = await byMail('ben@x.de'); await D.rpc(ben, 'handle_set', { p_handle: 'BenTrader' }); await D.rpc(ben, 'sync_level', { p_level: 40 });
  await D.rpc(anna, 'friend_request', { p_user: ben }); await D.rpc(ben, 'friend_request', { p_user: anna });
  const chat = await D.rpc(anna, 'dm_open', { p_user: ben });
  const LOG = [];
  const attach = async (page, init) => {
    await page.exposeFunction('__cmRpc', async (uid, n, a) => { LOG.push(n); try { return { data: plain(await D.rpc(uid || null, n, a)), error: null }; } catch (e) { return { data: null, error: { message: e.message } }; } });
    await page.exposeFunction('__cmUser', (an, email) => an ? D.user(true) : byMail(email));
    await page.exposeFunction('__cmUp', async (uid, b, p, b64, size, type) => {
      try { await D.as(uid || null, tx => tx.query('insert into storage.objects (bucket_id, name, owner) values ($1, $2, $3)', [b, p, uid || null])); }
      catch (e) { return { data: null, error: { message: 'new row violates row-level security policy' } }; }
      FILES.set(p, { buf: Buffer.from(b64, 'base64'), type, bucket: b }); return { data: { path: p }, error: null }; });
    await page.exposeFunction('__cmRm', async (uid, b, ps) => { ps.forEach(p => FILES.delete(p)); return { data: [], error: null }; });
    await page.exposeFunction('__cmLs', async () => ({ data: [], error: null }));
    await page.exposeFunction('__cmSign', async (uid, b, ps) => { const out = [];
      for (const p of ps) { const r = await D.as(uid || null, tx => tx.query('select name from storage.objects where bucket_id = $1 and name = $2', [b, p])).catch(() => ({ rows: [] }));
        out.push(r.rows.length ? { path: p, signedUrl: 'https://fake.storage/signed/' + p + '?token=' + TOKEN, error: null } : { path: p, signedUrl: null, error: 'Object not found' }); }
      return { data: out, error: null }; });
    await page.route('https://fake.storage/**', r => { const p = r.request().url().slice('https://fake.storage/'.length).replace(/^signed\//, '').split('?')[0], f = FILES.get(p);
      return f ? r.fulfill({ status: 200, contentType: f.type, body: f.buf, headers: { 'Access-Control-Allow-Origin': '*' } }) : r.fulfill({ status: 404, body: '' }); });
    await page.addInitScript(FAKE);
    await page.addInitScript(() => { if (!sessionStorage.getItem('glt')) { sessionStorage.setItem('glt', '1'); localStorage.clear(); localStorage.setItem('waveChecker.guide', '1'); localStorage.setItem('waveChecker.pgTools', '1');
      localStorage.setItem('waveChecker.progress', JSON.stringify({ pts: 450, streak: 0 })); } sessionStorage.setItem('waveChecker.intro', '1'); });
    if (init) await page.addInitScript(init);
  };
  return { D, FILES, LOG, q1, byMail, anna, ben, chat, attach };
}
const login = async (page, e) => { await page.evaluate(m => CM_FAKE_SB.__login(m), e); await page.evaluate(() => cmLoadMe().catch(() => null)); await page.waitForTimeout(200); };
// Bild hochladen (G aus MKC oder eigenes), ganz übernehmen; danach mit count Punkte auf den erkannten Verlauf setzen
const upload = async (page, G) => { G = G || await page.evaluate(MKC, PV); await page.evaluate(() => ownChart()); await page.waitForSelector('#ocfile', { state: 'attached' });
  await page.setInputFiles('#ocfile', { name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(G.url.split(',')[1], 'base64') });
  await page.waitForSelector('#occv'); await page.waitForTimeout(80); await page.click('#ocall'); await page.click('#ocok'); await page.waitForSelector('#svg.pgsvg', { timeout: 60000 }); return G; };
const count = (page, G) => page.evaluate(G => { const I = PGS.img, P = I.path, at = j => { const x0 = Math.round(G.x[j] * I.crop.f); let best = null;
    for (let x = Math.max(0, x0 - 4); x <= Math.min(I.w - 1, x0 + 4); x++) { const v = G.hl[j] === 'h' ? P.hi[x] : P.lo[x]; if (v < 0) continue; if (!best || (G.hl[j] === 'h' ? v < best.v : v > best.v)) best = { x, v }; }
    return best ? [best.x, I.h - best.v - .5] : [x0, I.h - G.y[j] * I.crop.f]; };
  const pos = G.x.map((_, j) => at(j)), F = PGS.FR(); F.ac = null; F.i = 0; F.md = 'draw'; F.sel = null; F.pw = null;
  PGS.fadd('N', 0, pos[0][0], pos[0][1], 'neu'); for (let k = 1; k < pos.length; k++) PGS.fadd('N', k, pos[k][0], pos[k][1]); PGS.show && 0; return true; }, G);
module.exports = { serve, world, login, upload, count, PV, MKC };
