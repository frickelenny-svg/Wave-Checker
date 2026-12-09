// Zweisprachigkeit prüfen (09.12.2026, Lenny, Regel in CLAUDE.md „Arbeitsweise“): Jeder sichtbare Text steht in lang/de.json UND lang/en.json,
// ebenso die englischen Lerninhalte und Schlüsselwortlisten. Meldet Schlüssel, die nur in einer Sprache existieren.
// Aufruf: node tests/sprache-schluessel.js (ohne Browser, unter 1 s, Ausgang 1 bei Fehlern).
// Läuft außerdem bei jedem Testlauf mit: tests/typ.js (alle Playwright-Tests) und tests/community/pg.js (Datenbank-Tests) rufen warnen() auf.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const lies = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const ph = s => (String(s).match(/\{\d+\}/g) || []).sort().join(',');

function pruefen() {
  const fehler = [];
  const nur = (a, b, wo) => { for (const k of Object.keys(a)) if (!k.startsWith('_') && !(k in b)) fehler.push(wo + ': „' + k.slice(0, 90) + '“'); };
  // 1) Oberfläche: lang/de.json und lang/en.json haben dieselben Schlüssel, Platzhalter {0} … gleich, kein leerer englischer Text
  const de = lies('lang/de.json'), en = lies('lang/en.json');
  nur(de, en, 'nur in lang/de.json'); nur(en, de, 'nur in lang/en.json');
  for (const k of Object.keys(en)) {
    if (k.startsWith('_') || !(k in de)) continue;
    if (k && !String(en[k]).trim()) fehler.push('leerer englischer Text in lang/en.json: „' + k.slice(0, 90) + '“');
    if (ph(k) !== ph(en[k])) fehler.push('Platzhalter verschieden in lang/en.json: „' + k.slice(0, 90) + '“ (' + ph(k) + ' / ' + ph(en[k]) + ')');
    if (de[k] !== k) fehler.push('lang/de.json: Wert weicht vom Schlüssel ab: „' + k.slice(0, 90) + '“');
  }
  // 2) Tutorials: gleiche Modi und gleiche Schritte
  const tu = lies('tutorials.json'), te = lies('tutorials.en.json');
  nur(tu, te, 'nur in tutorials.json'); nur(te, tu, 'nur in tutorials.en.json');
  for (const k of Object.keys(tu)) {
    if (k.startsWith('_') || !te[k] || !tu[k] || !Array.isArray(tu[k].schritte)) continue;
    const a = tu[k].schritte.map(s => s.id).join(','), b = (te[k].schritte || []).map(s => s.id).join(',');
    if (a !== b) fehler.push('tutorials: Schritte von „' + k + '“ verschieden (' + a + ' / ' + b + ')');
  }
  // 3) Quiz: jede Frage auch englisch
  const q = lies('quiz/fragen.json'), qe = lies('quiz/fragen.en.json');
  const ids = (Array.isArray(q) ? q : Object.values(q)).map(x => x && x.id).filter(Boolean);
  ids.forEach(id => { if (!qe[id]) fehler.push('Quiz-Frage ohne Englisch: ' + id); });
  Object.keys(qe).forEach(id => { if (!id.startsWith('_') && !ids.includes(id)) fehler.push('Quiz-Frage nur englisch: ' + id); });
  // 4) Sprungziele „Warum? Regel ansehen“
  const an = lies('regel-anker.json'), ae = lies('regel-anker.en.json');
  for (const sek of Object.keys(an)) {
    if (sek.startsWith('_') || typeof an[sek] !== 'object' || !ae[sek]) continue;
    nur(an[sek], ae[sek], 'nur in regel-anker.json (' + sek + ')'); nur(ae[sek], an[sek], 'nur in regel-anker.en.json (' + sek + ')');
  }
  // 5) Schlüsselwortliste „Fehler finden“: einfache Erklärung und „Anders gesagt“ in beiden Sprachen
  const fs2 = lies('fehler-schluesselwoerter.json').regeln || {};
  for (const [id, r] of Object.entries(fs2)) {
    if (!r || typeof r !== 'object') continue;
    if (r.einfach && !r.einfach_en) fehler.push('fehler-schluesselwoerter.json: ' + id + ' ohne einfach_en');
    if (r.einfach_en && !r.einfach) fehler.push('fehler-schluesselwoerter.json: ' + id + ' ohne einfach');
    if (r.anders && !r.anders_en) fehler.push('fehler-schluesselwoerter.json: ' + id + ' ohne anders_en');
    if (r.anders_en && !r.anders) fehler.push('fehler-schluesselwoerter.json: ' + id + ' ohne anders');
  }
  return fehler;
}

let GEWARNT = false;
// Für andere Tests: meldet fehlende Schlüssel einmal deutlich, bricht den Test aber nicht ab.
function warnen() {
  if (GEWARNT) return; GEWARNT = true;
  let f; try { f = pruefen(); } catch (e) { f = ['Prüfung der Sprachdateien fehlgeschlagen: ' + e.message]; }
  if (!f.length) return;
  console.warn('\n!!! Zweisprachigkeit: ' + f.length + ' Schlüssel nur in einer Sprache (node tests/sprache-schluessel.js):');
  f.slice(0, 15).forEach(x => console.warn('   ' + x)); if (f.length > 15) console.warn('   … und ' + (f.length - 15) + ' weitere');
  console.warn('');
}
module.exports = { pruefen, warnen };

if (require.main === module) {
  const f = pruefen();
  if (f.length) { console.log('FEHLER: ' + f.length + ' Befunde'); f.forEach(x => console.log(' ✗ ' + x)); process.exit(1); }
  console.log('OK: alle Schlüssel in Deutsch und Englisch (lang, Tutorials, Quiz, Sprungziele, Schlüsselwörter)');
}
