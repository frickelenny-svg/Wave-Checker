// Test Impressum, Datenschutz, Community-Regeln und datensparsames Laden (30.11.2026, Lenny). Handy (Touch) und PC (Maus).
// Aufruf: NODE_PATH=<Ordner mit node_modules> PWCH=msedge node tests/rechtliches.js
// Prüft je Gerät: Fußbereich auf Startseite und im Lernbereich (Impressum, Datenschutz; Community-Regeln nur mit ?community=1), jede Seite mit
// echtem Tipp bzw. Klick erreichbar, Text da, „← Zurück“ führt an dieselbe Stelle; Datenschutz ohne Abschnitt Feedback-Formular und lückenlos
// nummeriert, mit APP_CFG.feedback der Abschnitt 10 (seit 02.12.2026 Abschnitt 8 „Push-Mitteilungen“); #impressum direkt; Community: Fußbereich, Link im Anmelde-Blatt (zurück ins Blatt),
// unter „Chart teilen“ und „Kommentieren“. Netzwerk: beim Laden nur der eigene Server (keine fonts.googleapis.com/fonts.gstatic.com,
// kein CDN, kein Turnstile), Schriften aus fonts/ geladen; Turnstile erst beim Gast-Schreiben in der Community, supabase-js vom eigenen Server.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8812, BASE = 'http://localhost:' + PORT;
const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': require('./typ')(p), 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(s); });
const DEV = [['Handy', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['PC', { viewport: { width: 1280, height: 900 } }]];
// kleine Supabase-Attrappe: ein Kanal, keine Sitzung
const FAKE = `localStorage.setItem('waveChecker.guide','1');sessionStorage.setItem('waveChecker.intro','1');window.CM_FAKE_SB={auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
 rpc:async n=>({data:n==='channel_list'?[{id:'all-crypto',section:'all',label:'Crypto',min_rank:0,n:0}]:n==='post_list'?[]:n==='channel_unread'?{u:{},seen:{},init:'2026-12-04T00:00:00Z'}:null,error:null})};`;
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; console.log('  FEHLER: ' + m); } };

(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch(process.env.PWCH ? { channel: process.env.PWCH, headless: true } : { headless: true });
  const t0 = Date.now();
  for (const [name, opt] of DEV) {
    console.log(name);
    const touch = !!opt.hasTouch;
    const ctx = await browser.newContext(opt), page = await ctx.newPage(), req = [], errs = [];
    page.on('request', r => req.push(r.url())); page.on('pageerror', e => errs.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const tap = async sel => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.waitFor({ state: 'visible' });
      if (touch) await el.tap(); else await el.click(); await page.waitForTimeout(150); };
    // seit 30.11.2026 holt die Startseite „Neu in der Community“ per REST von Supabase (channel_list, post_list), sonst nichts Fremdes
    const SBOK = /^https:\/\/yepybpgsnlxfeaqidkqj\.supabase\.co\/rest\/v1\/rpc\/(channel_list|post_list|channel_unread)$/;
    await page.route(SBOK, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const foreign = () => req.filter(u => !u.startsWith(BASE) && !/^(data|blob):/.test(u) && !SBOK.test(u));

    // 1) Startseite: nur eigener Server, Schriften lokal
    await page.goto(BASE + '/'); await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready);
    ok(!foreign().length, 'fremde Anfragen beim Laden: ' + foreign().join(', '));
    ok(!req.some(u => /fonts\.(googleapis|gstatic)\.com|challenges\.cloudflare|jsdelivr/.test(u)), 'Google Fonts/Turnstile/CDN angefragt');
    ok(req.some(u => u.includes('/fonts/dm-sans-latin-400-normal.woff2')), 'DM Sans nicht aus fonts/ geladen');
    ok(await page.evaluate(() => document.fonts.check('800 20px "Bricolage Grotesque"') && document.fonts.check('400 15px "DM Sans"')), 'Schriften nicht verfügbar');
    const fam = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '') + ' ' + f.weight));
    ok(fam.includes('DM Sans 400') && fam.some(f => f.startsWith('Bricolage Grotesque')), 'geladene Schriften: ' + fam.join(', '));
    ok((await page.locator('.rfuss a').allTextContents()).join(',') === 'Impressum,Datenschutz,Feedback', 'Fußbereich Startseite: nicht Impressum, Datenschutz, Feedback');
    // seit 30.11.2026 auf der Startseite: Impressum · Datenschutz · Feedback; Community-Regeln stehen im Lernbereich und in der Community

    // 2) Impressum, zurück
    await tap('.rfuss a:has-text("Impressum")');
    ok(await page.locator('.recht h1').textContent() === 'Impressum', 'Impressum öffnet nicht');
    const imp = await page.locator('.recht').textContent();
    ok(/Angaben gemäß § 5 DDG/.test(imp) && /31693 Hespe/.test(imp) && /§ 18 Abs\. 2 MStV/.test(imp) && /keine Anlageberatung/.test(imp), 'Impressum-Text unvollständig');
    ok(await page.locator('.recht a[href="mailto:wavechecker.info@gmail.com"]').count() === 1, 'Mail-Link fehlt');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'waagerechte Scrollleiste im Impressum');
    await tap('.recht button:has-text("← Zurück")');
    ok(await page.locator('.rfuss').count() === 1 && await page.locator('.recht').count() === 0, 'Zurück führt nicht zur Startseite');

    // 3) Datenschutz: Nummerierung, kein Feedback-Abschnitt, Stand; mit Schalter Abschnitt 9
    ok(await page.evaluate(() => APP_CFG.feedback === true), 'Schalter Feedback nicht aktiv');
    await page.evaluate(() => { APP_CFG.feedback = false; });
    await tap('.rfuss a:has-text("Datenschutz")');
    let hs = await page.locator('.recht h2').allTextContents();
    ok(hs.length === 12 && hs.every((h, i) => h.startsWith((i + 1) + '. ')), 'Datenschutz-Nummern: ' + hs.join(' | '));
    ok(!hs.some(h => /Feedback/.test(h)) && !/Tally/.test(await page.locator('.recht').textContent()), 'Feedback-Abschnitt sichtbar, obwohl Schalter aus');
    ok(hs[9] === '10. Schriften' && /Stand: 11. Dezember 2026/.test(await page.locator('.recht').textContent()), 'Abschnitt 10/Stand falsch: ' + hs[9]);
    await page.evaluate(() => { APP_CFG.feedback = true; recht('datenschutz'); });
    hs = await page.locator('.recht h2').allTextContents();
    ok(hs.length === 13 && hs[9] === '10. Feedback-Formular' && hs[12] === '13. Deine Rechte' && hs[7] === '8. Push-Mitteilungen', 'mit Schalter: ' + hs.join(' | '));
    await page.evaluate(() => { APP_CFG.feedback = true; });
    await tap('.recht button:has-text("← Zurück")');

    // 4) Lernbereich: Fußbereich am Ende, zurück an dieselbe Stelle
    await page.evaluate(() => learn()); await page.locator('.learn .rfuss').waitFor();
    await page.locator('.learn .rfuss').scrollIntoViewIfNeeded(); const y0 = await page.evaluate(() => scrollY);
    await tap('.learn .rfuss a:has-text("Impressum")');
    ok(await page.locator('.recht h1').textContent() === 'Impressum', 'Impressum aus Lernbereich öffnet nicht');
    await tap('.recht + .rfuss a:has-text("Datenschutz")'); // Wechsel zwischen den Seiten
    ok(await page.locator('.recht h1').textContent() === 'Datenschutzerklärung', 'Wechsel Impressum → Datenschutz');
    await tap('.recht button:has-text("← Zurück")');
    ok(await page.locator('.learn').count() === 1 && Math.abs(await page.evaluate(() => scrollY) - y0) < 4, 'Zurück nicht an derselben Stelle im Lernbereich: '+y0+' / '+await page.evaluate(() => scrollY));

    // 5) direkt über die Adresse
    await page.goto(BASE + '/?a=1#impressum'); await page.locator('.recht h1').waitFor();
    ok(await page.locator('.recht h1').textContent() === 'Impressum', '#impressum öffnet nicht');
    await page.goto(BASE + '/?a=2#community-regeln'); await page.locator('.recht h1').waitFor();
    ok((await page.locator('.recht li').count()) === 6, 'Community-Regeln: nicht sechs Punkte (seit 05.12.2026 mit Prognosen)');

    // 6) Community (Attrappe): Fußbereich, Anmelde-Blatt, Formulare; kein Turnstile beim Öffnen
    const p2 = await ctx.newPage(), req2 = []; p2.on('request', r => req2.push(r.url())); p2.on('pageerror', e => errs.push(String(e)));
    await p2.addInitScript(FAKE);
    const tap2 = async sel => { const el = p2.locator(sel).first(); await el.scrollIntoViewIfNeeded(); if (touch) await el.tap(); else await el.click(); await p2.waitForTimeout(150); };
    await p2.goto(BASE + '/?community=1'); await p2.locator('.cmchats').waitFor(); await p2.waitForLoadState('networkidle');
    ok(!req2.some(u => !u.startsWith(BASE) && !/^(data|blob):/.test(u)), 'fremde Anfragen in der Community: ' + req2.filter(u => !u.startsWith(BASE)).join(', '));
    ok(await p2.locator('.cmw .rfuss a').count() === 3, 'Fußbereich Community: nicht drei Links');
    await tap2('.cmw .rfuss a:has-text("Community-Regeln")');
    ok(await p2.locator('.recht h1').textContent() === 'Community-Regeln', 'Community-Regeln öffnen nicht');
    await tap2('.recht button:has-text("← Zurück")'); ok(await p2.locator('.cmchats').count() === 1, 'Zurück nicht zur Chat-Liste');
    await tap2('#rkb'); await tap2('#rklogin'); await p2.locator('#cmmail').waitFor(); // seit 02.12.2026: Anmelden im Rang-Blatt
    const sh = p2.locator('.cmsh-in'); ok(/Mit der Anmeldung akzeptierst du die Community-Regeln und die Datenschutzerklärung\./.test(await sh.textContent()), 'Hinweis im Anmelde-Blatt fehlt');
    await p2.fill('#cmmail', 'test@example.org');
    await tap2('.cmsh-in a:has-text("Datenschutzerklärung")');
    ok(await p2.locator('.recht h1').textContent() === 'Datenschutzerklärung', 'Datenschutz aus dem Blatt öffnet nicht');
    await tap2('.recht button:has-text("← Zurück")');
    ok(await p2.locator('.cmsh-in #cmmail').inputValue() === 'test@example.org', 'Anmelde-Blatt nach Zurück nicht wie vorher');
    await p2.evaluate(() => cmSheet());
    await p2.evaluate(() => community('create')); await p2.locator('#cmpub').waitFor();
    ok(/Es gelten die Community-Regeln und die Datenschutzerklärung\./.test(await p2.locator('.cmw').textContent()), 'Hinweis unter „Chart teilen“ fehlt');
    await p2.evaluate(() => { CMS.v = 'post'; CMS.ch = 'all-crypto'; CMS.p = { id: 1, channel: 'all-crypto', author: 'A', author_anon: true, rank: 0, created_at: new Date().toISOString(), title: 'T', list: [], mine: false }; cmRender(); });
    const comp = p2.locator('.cmcomp'); ok(await comp.locator('#cmsend').count() === 1 && /Es gelten die Community-Regeln/.test(await comp.textContent()), 'Hinweis unter „Kommentieren“ fehlt');
    await tap2('.cmcomp a:has-text("Community-Regeln")'); ok(await p2.locator('.recht h1').textContent() === 'Community-Regeln', 'Link unter Kommentieren');
    ok(!req2.some(u => /challenges\.cloudflare/.test(u)), 'Turnstile beim Öffnen der Community geladen');
    await p2.close();

    // 7) ohne Attrappe (PC): supabase-js vom eigenen Server, Turnstile erst beim Gast-Schreiben
    if (!touch) {
      const p3 = await ctx.newPage(), req3 = []; p3.on('request', r => req3.push(r.url()));
      await p3.route(/supabase\.co|challenges\.cloudflare\.com/, r => r.abort());
      await p3.goto(BASE + '/?community=1'); await p3.waitForTimeout(1500);
      ok(req3.some(u => u === BASE + '/js/community/supabase-js.js'), 'supabase-js nicht vom eigenen Server');
      ok(!req3.some(u => /jsdelivr|challenges\.cloudflare/.test(u)), 'CDN oder Turnstile beim Öffnen');
      await p3.evaluate(() => cmCaptcha().catch(() => null)); await p3.waitForTimeout(300);
      ok(req3.some(u => /challenges\.cloudflare\.com\/turnstile/.test(u)), 'Turnstile wird beim Gast-Schreiben nicht geladen');
      await p3.close();
    }
    ok(!errs.length, 'Fehler in der Konsole: ' + errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + checks + ' Prüfungen, ' + Math.round((Date.now() - t0) / 1000) + ' s)');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
