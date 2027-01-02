// Test „Regeltexte passen zur Chartrichtung“ (31.12.2026, Lenny, Großtest). Aufruf: node tests/regel-richtung.js (ohne Browser, unter 1 s)
// Bei gespiegelten Charts (FLIP) tauscht mt() unter/über, Tief/Hoch … in den Regeltexten. Geprüft:
//  1. Vor einer Prozentzahl wird nie getauscht: „unter 100 %“ bleibt „unter 100 %“ (vorher bei steigendem W-X-Y „Welle X muss über 100 % … bleiben“).
//     Ebenso „Expansion über den Start …“ (Messpunkte der Fibonacci-Expansion).
//  2. Richtungswörter ohne Zahl werden weiter getauscht, zweimal tauschen ergibt den alten Text.
//  3. Beschreibungen (recog) und Erklärungen (ex) laufen in der Oberfläche immer über mt(), sonst passt der Satz nicht zum Chart.
//  5. Subwellen in „Fehler finden“ (02.01.2027): Der Regeltext passt zur Richtung der Welle, in der sie liegen (fallende Welle C: (ii) ÜBER dem Start von (i)).
//  4. Jeder Regeltext steht in beiden Richtungen in lang/en.json, und Prozentangaben sind im Englischen nicht vertauscht.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), lies = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const EN = JSON.parse(lies('lang/en.json')); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FEHLER ' + m); } };
const c = vm.createContext({}); vm.runInContext(['impuls-zigzag', 'flat', 'dreieck', 'diagonale', 'kombination'].map(f => lies('js/regeln/' + f + '.js')).concat(lies('js/generator/muster.js')).join('\n') +
  ';globalThis.T=(()=>{const o=[];for(const [k,P] of Object.entries(PAT)){const f=(id,s)=>{if(typeof s!=="string")return;FLIP=false;const a=mt(s);FLIP=true;const b=mt(s);const z=mt(b);FLIP=false;o.push({k,id,a,b,z})};for(const [id,r] of Object.entries(P.rules)){f(id+" name",r.name);f(id+" ex",r.ex);f(id+" hint",r.hint)}f("recog",P.recog)}return o})()', c);
const zahl = s => (s.match(/(?:unter|über|unterhalb|oberhalb)\s*\d[\d.,]*/g) || []).join('|'), nz = s => s.replace(/\s+/g, ' ').trim();
const keys = new Set(Object.keys(EN).map(nz)), pat = Object.keys(EN).filter(k => /\{\d\}/.test(k)).map(k => new RegExp('^' + nz(k).split(/\{\d+\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*?') + '$'));
let getauscht = 0;
for (const t of c.T) { const wo = t.k + ' ' + t.id;
  ok(zahl(t.a) === zahl(t.b), wo + ': Prozentangabe vertauscht: „' + t.b + '“'); ok(!/Expansion unter/.test(t.b), wo + ': Messpunkt vertauscht: „' + t.b + '“'); ok(t.z === t.a, wo + ': zweimal tauschen ergibt nicht den alten Text'); if (t.a !== t.b) getauscht++;
  for (const s of [t.a, t.b]) ok(keys.has(nz(s)) || pat.some(r => r.test(nz(s))), wo + ': fehlt in lang/en.json: „' + s + '“'); }
ok(getauscht > 30, 'nur ' + getauscht + ' Texte werden getauscht');
for (const [k, v] of Object.entries(EN)) if (/unter 100 %/.test(k)) ok(!/above 100 %/.test(v), 'lang/en.json: „unter 100 %“ als „above 100 %“: ' + k.slice(0, 80));
const dirs = ['js/modi', 'js/ui']; for (const d of dirs) for (const f of fs.readdirSync(path.join(ROOT, d)).filter(x => x.endsWith('.js'))) lies(d + '/' + f).split('\n').forEach((l, i) => {
  for (const m of l.matchAll(/([\w.\]\[]+)\.(recog|ex)\b(?!\s*[=:(]|\.)/g)) { if (/^(SPR|r\.|.*\bR$)/.test(m[1]) && m[2] === 'recog') continue; const v = l.slice(0, m.index); if (/\/\/[^'"]*$/.test(v)) continue; ok(/(?:mt\(|ffMt\([^()]*,)$/.test(v), d + '/' + f + ':' + (i + 1) + ': ' + m[0] + ' ohne mt()'); } });
// 5. echte Runden aus ffGen (Code wie im Bündel des EW-Marathons), alle Muster, deren Subwellen nach den Impulsregeln geprüft werden
{ const B = require('../tools/marathon-logik.js').bauen(), SRC = JSON.parse(B.match(/export const SRC = (".*");\n/)[1]), FFJ = JSON.parse(lies('fehler-schluesselwoerter.json'));
  const X = new Function('FFJ_DATA', SRC.replace('return{MT_CFG,', 'return{ffGen,ffMt:typeof ffMt==="function"?ffMt:(P,R,id,w,s)=>mt(s),MT_CFG,'))(FFJ);
  let ab = 0, z = 0; for (const k of ['imp', 'zig', 'fr', 'fe', 'fru']) for (let i = 0; i < 40; i++) { const G = X.ffGen(k, 's:IMP-1'), w = G.P.waves.indexOf(G.wv) + 1, up = G.R.pr[G.R.mp[w]] > G.R.pr[G.R.mp[w - 1]];
    const name = X.ffMt(G.P, G.R, G.id, G.wv, G.SR[G.id].name), ex = X.ffMt(G.P, G.R, G.id, G.wv, G.SR[G.id].ex); z++; if (!up) ab++;
    ok(G.id === 's:IMP-1' && (up ? /unter dem Start/ : /über dem Start/).test(name) && (up ? /nicht unterschreiten/ : /nicht überschreiten/).test(ex), k + ' Welle ' + G.wv + (up ? ' steigt' : ' fällt') + ': „' + name + '“');
    for (const q of [name, ex]) ok(keys.has(nz(q)) || pat.some(r => r.test(nz(q))), 'fehlt in lang/en.json: „' + q + '“'); }
  ok(ab > 20 && ab < z - 20, 'nur eine Richtung geprüft: ' + ab + ' von ' + z); }
console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Prüfungen, ' + getauscht + ' Texte mit Richtung)'); process.exit(bad ? 1 : 0);
