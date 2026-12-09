// tools/marathon-logik.js – baut supabase/functions/marathon/logik.js aus den Dateien der App (EW-Marathon, 09.12.2026, Lenny).
// Die Edge Function erzeugt die Runden und prüft die Antworten mit genau diesem Code: Regeln, Generator, Prüfungen und
// fehler-schluesselwoerter.json sind 1:1 dieselben wie im Browser. Aufruf: node tools/marathon-logik.js  (danach Function neu deployen)
// node tools/marathon-logik.js --pruefen  → Exit 1, wenn logik.js nicht zum aktuellen Stand passt (tests/marathon-db.js)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'supabase/functions/marathon/logik.js');
// ganze Dateien in Ladereihenfolge der App
const FILES = ['js/regeln/impuls-zigzag.js', 'js/regeln/flat.js', 'js/regeln/dreieck.js', 'js/regeln/diagonale.js', 'js/regeln/kombination.js',
  'js/regeln/pruefen.js', 'js/generator/muster.js', 'js/generator/subwellen.js', 'js/generator/prognose-kurs.js', 'js/modi/prognose-pruefen.js',
  'js/modi/muster-erkennen.js', 'js/modi/blitz.js', 'js/modi/fehler-text.js', 'js/modi/fehler-finden.js', 'js/marathon/wertung.js'];
// einzelne Zeilen aus Dateien mit Oberfläche (die übrigen Teile dieser Dateien brauchen den Browser)
const LINES = [['js/chart/zeichnen.js', /^const TOL=/], ['js/modi/quiz.js', /^const shuffle=/]];

function bauen() {
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'); // Zeilenenden wie im Repo (Git wandelt unter Windows um)
  const lines = LINES.map(([f, re]) => { const l = rd(f).split('\n').find(x => re.test(x)); if (!l) throw new Error('Zeile fehlt in ' + f + ': ' + re); return l; });
  // Ersatz für Browser-Dinge, die beim Laden berührt werden; Texte bleiben deutsch (der Server gibt keine Texte aus)
  const pre = 'const Math=Object.create(globalThis.Math); // eigener Zufall je Instanz (mtWith setzt Math.random)\n' +
    'const window={},document={addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}},addEventListener=()=>{},navigator={},localStorage={getItem(){return null},setItem(){}};\n' +
    'const LANG="de",t=(s,...a)=>String(s).replace(/\\{(\\d+)\\}/g,(m,i)=>a[i]),tx=s=>s,esc=s=>String(s);\n';
  const body = pre + lines.join('\n') + '\n' + FILES.map(f => '// ---- ' + f + '\n' + rd(f)).join('\n;\n') +
    '\n;FFJ=FFJ_DATA;\nreturn{MT_CFG,MT_LIST,MT_N,MT_MAX,mtWeek,mtWeekAdd,mtGen,mtJudge,mtPts,PAT};\n';
  const ffj = JSON.parse(rd('fehler-schluesselwoerter.json'));
  return '// Automatisch erzeugt von tools/marathon-logik.js – nicht von Hand ändern (EW-Marathon, Lenny).\n' +
    '// SRC = Code der App (Regeln, Generator, Prüfungen), FFJ = fehler-schluesselwoerter.json. Neue Instanz: new Function("FFJ_DATA", SRC)(FFJ)\n' +
    'export const SRC = ' + JSON.stringify(body) + ';\nexport const FFJ = ' + JSON.stringify(ffj) + ';\n';
}
module.exports = { bauen, OUT };
if (require.main === module) {
  const neu = bauen();
  if (process.argv.includes('--pruefen')) {
    const alt = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
    if (alt !== neu) { console.log('supabase/functions/marathon/logik.js ist nicht aktuell: node tools/marathon-logik.js'); process.exit(1); }
    console.log('logik.js aktuell');
  } else { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, neu); console.log('geschrieben:', path.relative(ROOT, OUT), Math.round(neu.length / 1024) + ' KB'); }
}
