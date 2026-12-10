// tools/marathon-logik.js – baut den Code der App in supabase/functions/marathon/index.ts ein (EW-Marathon, 09.12.2026, Lenny).
// Die Edge Function erzeugt die Runden und prüft die Antworten mit genau diesem Code: Regeln, Generator, Prüfungen und
// fehler-schluesselwoerter.json sind 1:1 dieselben wie im Browser. Aufruf: node tools/marathon-logik.js  (danach Function neu deployen)
// Seit 09.12.2026 abends steht das Bündel in index.ts selbst (zwischen LOGIK-START und LOGIK-END), nicht mehr in einer eigenen Datei logik.js:
// Das Dashboard von Supabase lädt beim Deployen nur index.ts hoch („Module not found …/logik.js“). So bleibt die Function eine einzige Datei.
// node tools/marathon-logik.js --pruefen  → Exit 1, wenn das Bündel in index.ts nicht zum aktuellen Stand passt (tests/marathon-db.js)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'supabase/functions/marathon/index.ts');
const A = '// ---- LOGIK-START', E = '// ---- LOGIK-END';
// ganze Dateien in Ladereihenfolge der App
const FILES = ['js/regeln/impuls-zigzag.js', 'js/regeln/flat.js', 'js/regeln/dreieck.js', 'js/regeln/diagonale.js', 'js/regeln/kombination.js',
  'js/regeln/pruefen.js', 'js/generator/muster.js', 'js/generator/subwellen.js', 'js/generator/prognose-kurs.js', 'js/modi/prognose-pruefen.js',
  'js/modi/muster-erkennen.js', 'js/modi/blitz.js', 'js/modi/fehler-text.js', 'js/modi/fehler-finden.js', 'js/marathon/wertung.js'];
// einzelne Zeilen aus Dateien mit Oberfläche (die übrigen Teile dieser Dateien brauchen den Browser)
const LINES = [['js/chart/zeichnen.js', /^const TOL=/], ['js/modi/quiz.js', /^const shuffle=/]];
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'); // Zeilenenden wie im Repo (Git wandelt unter Windows um)

function bauen() {
  const lines = LINES.map(([f, re]) => { const l = rd(f).split('\n').find(x => re.test(x)); if (!l) throw new Error('Zeile fehlt in ' + f + ': ' + re); return l; });
  // Ersatz für Browser-Dinge, die beim Laden berührt werden; Texte bleiben deutsch (der Server gibt keine Texte aus)
  const pre = 'const Math=Object.create(globalThis.Math); // eigener Zufall je Instanz (mtWith setzt Math.random)\n' +
    'const window={},document={addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}},addEventListener=()=>{},navigator={},localStorage={getItem(){return null},setItem(){}};\n' +
    'const LANG="de",t=(s,...a)=>String(s).replace(/\\{(\\d+)\\}/g,(m,i)=>a[i]),tx=s=>s,esc=s=>String(s);\n';
  const body = pre + lines.join('\n') + '\n' + FILES.map(f => '// ---- ' + f + '\n' + rd(f)).join('\n;\n') +
    '\n;FFJ=FFJ_DATA;\nreturn{MT_CFG,MT_LIST,MT_N,MT_MAX,mtWeek,mtWeekAdd,mtGen,mtJudge,mtPts,PAT,BZN,mtBzQ,mtBzChart,mtBzPlay,bzAgain,mtRng,misfit};\n';
  const ffj = JSON.parse(rd('fehler-schluesselwoerter.json'));
  return A + ' (automatisch erzeugt von tools/marathon-logik.js, nicht von Hand ändern)\n' +
    '// SRC = Code der App (Regeln, Generator, Prüfungen), FFJ = fehler-schluesselwoerter.json. Neue Instanz: new Function("FFJ_DATA", SRC)(FFJ)\n' +
    'export const SRC = ' + JSON.stringify(body) + ';\nexport const FFJ = ' + JSON.stringify(ffj) + ';\n' + E;
}
// Bündel in index.ts = Teil zwischen den Markierungen
const lesen = () => fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n');
function teil(ts) { const a = ts.indexOf(A), e = ts.indexOf(E); if (a < 0 || e < a) throw new Error('Markierungen LOGIK-START/LOGIK-END fehlen in index.ts'); return [a, e + E.length]; }
const aktuell = () => { const ts = lesen(), [a, e] = teil(ts); return ts.slice(a, e) === bauen(); };
module.exports = { bauen, OUT, aktuell };
if (require.main === module) {
  if (process.argv.includes('--pruefen')) {
    if (!aktuell()) { console.log('Bündel in supabase/functions/marathon/index.ts ist nicht aktuell: node tools/marathon-logik.js'); process.exit(1); }
    console.log('index.ts aktuell');
  } else { const ts = lesen(), [a, e] = teil(ts), neu = bauen(); fs.writeFileSync(OUT, ts.slice(0, a) + neu + ts.slice(e)); console.log('eingebaut in', path.relative(ROOT, OUT), Math.round(neu.length / 1024) + ' KB'); }
}
