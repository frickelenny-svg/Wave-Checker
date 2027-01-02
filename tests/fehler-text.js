// Test für „Fehler finden“ Schwer (seit 14.11.2026, Lenny): Freitext-Prüfung per Schlüsselwörtern.
// Aufruf im Repo-Ordner: node tests/fehler-text.js   (ohne Browser; führt den Block FFT-START … FFT-END aus js/modi/fehler-text.js aus)
// Für jede Regel, die der Generator verletzen kann: mindestens 5 richtige Formulierungen (verschiedene Wörter, Tippfehler, Zahlwörter)
// und 3 falsche. Zusätzlich: Jede Regel aus findSub steht in fehler-schluesselwoerter.json und hat einen Text „einfach“.
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..');
// Seit 26.11.2026 ist index.html aufgeteilt: FFT steht in js/modi/fehler-text.js, die Muster (viol) in js/regeln/ und js/modi/.
const jsFiles = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? jsFiles(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const html = jsFiles(path.join(ROOT, 'js')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
const ft = fs.readFileSync(path.join(ROOT, 'js/modi/fehler-text.js'), 'utf8');
const code = ft.slice(ft.indexOf('// FFT-START'), ft.indexOf('// FFT-END'));
const FFT = new Function(code + '\nreturn FFT;')();
const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'fehler-schluesselwoerter.json'), 'utf8'));

// opts: welle = gewählte Welle, dir = Richtung der Bezugswelle im Chart ('auf'/'ab')
const C = [
  { id: 'IMP-1', o: { welle: '2', dir: 'auf' },
    ok: ['Welle 2 fällt unter den Start von Welle 1.', 'Die zweite Welle unterschreitet den Anfang der ersten Welle', 'welle zwei geht tiefer als der startpunkt von welle eins',
      'Welle 2 korrigiert mehr als 100 % von Welle 1', 'Welle 2 darf nicht unter den Beginn von Welle 1 fallen', 'W2 unterschreitet den Strat von W1', 'Welle 2 ist länger als Welle 1, das geht nicht'],
    no: ['Welle 2 ist kürzer als Welle 1', 'Welle 2 bleibt über dem Start von Welle 1', 'Welle 2 unterschreitet den Start von Welle 1 nicht', 'Welle 4 überlappt Welle 1'] },
  { id: 'IMP-2', o: { welle: '3' },
    ok: ['Welle 3 ist die kürzeste', 'Die dritte Welle ist kürzer als Welle 1 und Welle 5.', 'welle drei ist am kürzesten von 1, 3 und 5', 'Welle 3 darf nicht die kürzeste sein',
      'Welle 3 ist die kürzste Impulswelle', 'Welle 3 ist zu kurz, sie ist kleiner als 1 und 5'],
    no: ['Welle 3 ist nicht die kürzeste', 'Welle 3 ist die längste', 'Welle 3 ist länger als Welle 1 und 5', 'Welle 4 ist die kürzeste'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'auf' },
    ok: ['Welle 4 überlappt Welle 1', 'Die vierte Welle ragt in das Preisterritorium der ersten Welle', 'Welle 4 fällt unter das Hoch von Welle 1.', 'Welle vier schneidet den Bereich von Welle eins',
      'Welle 4 darf Welle 1 nicht überlappen', 'welle 4 überlapt welle 1', 'Welle 4 berührt das Hoch der Welle 1'],
    no: ['Welle 4 überlappt Welle 1 nicht', 'Welle 4 bleibt über dem Hoch von Welle 1', 'Welle 4 ist zu lang', 'Welle 2 überlappt Welle 1'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'ab' }, // gespiegelt: Abwärtsimpuls
    ok: ['Welle 4 steigt über das Tief von Welle 1', 'Welle 4 geht über das Tief der ersten Welle', 'Welle 4 überlappt mit Welle 1', 'Die 4 reicht in das Gebiet von Welle 1 hinein', 'Welle 4 ist höher als das Tief von Welle 1, das ist eine Überlappung'],
    no: ['Welle 4 bleibt unter dem Tief von Welle 1', 'Welle 4 überschneidet Welle 1 nicht', 'Welle 4 ist zu kurz'] },
  { id: 'ZZ-2', o: { welle: 'B' },
    ok: ['Welle B überschreitet den Start von Welle A', 'B geht über den Anfang von A hinaus', 'Welle B steigt über das Hoch von Welle A', 'Welle B retraced mehr als 100 % von Welle A',
      'Welle B darf den Startpunkt von A nicht überschreiten', 'Welle B überschreitett den Strat von A'],
    no: ['Welle B bleibt unter dem Start von Welle A', 'Welle B überschreitet den Start von Welle A nicht', 'Welle C ist zu kurz', 'Welle B ist kürzer als Welle A'] },
  { id: 'ZZ-3', o: { welle: 'C', dir: 'ab' },
    ok: ['Welle C endet nicht unter dem Tief von Welle A', 'C fällt nicht unter das Ende von A', 'Welle C endet über dem Tief von Welle A', 'Welle C muss tiefer als A enden',
      'Welle C erreicht das Tief von Welle A nicht', 'Welle C ist zu kurz, sie bleibt über dem Tief von A'],
    no: ['Welle C endet unter dem Tief von Welle A', 'Welle B ist zu lang', 'Welle C überlappt Welle A', 'Welle C fällt unter das Tief von A'] },
  { id: 'ZZ-3', o: { welle: 'C', dir: 'auf' }, // gespiegelt: steigendes Zigzag
    ok: ['Welle C endet unter dem Hoch von Welle A', 'Welle C steigt nicht über das Hoch von A', 'Welle C endet nicht über A', 'C erreicht das Hoch von A nicht', 'Welle C muss höher als A enden'],
    no: ['Welle C endet über dem Hoch von Welle A', 'Welle C steigt über das Hoch von A', 'Welle B geht über den Start von A'] },
  { id: 'FR-2', o: { welle: 'B' },
    ok: ['Welle B überschreitet den Start von Welle A', 'B läuft über den Anfang von A hinaus', 'Welle B übersteigt den Beginn von Welle A', 'Welle B darf nicht über den Start von A hinaus, sie nähert sich nur an',
      'B geht über den Startpunkt der Welle A', 'Welle B schießt über den Start von A, das wäre ein Expanded Flat'],
    no: ['Welle B nähert sich dem Start von A nur an', 'Welle B bleibt unter dem Start von A', 'Welle C endet nicht unter A', 'Welle B überschreitet den Start von A nicht'] },
  { id: 'FR-3', o: { welle: 'C', dir: 'ab' },
    ok: ['Welle C endet nicht unter dem Tief von Welle A', 'C bleibt über dem Tief von A', 'Welle C fällt nicht unter A', 'Welle C sollte leicht unter dem Tief von A enden', 'Welle C endet vor dem Tief von Welle A'],
    no: ['Welle C endet unter dem Tief von A', 'Welle B geht über den Start von A', 'Welle C ist fünfteilig'] },
  { id: 'FE-2', o: { welle: 'B' },
    ok: ['Welle B überschreitet den Start von Welle A nicht', 'B bleibt unter dem Anfang von A', 'Welle B müsste über den Start von Welle A hinausgehen', 'Welle B erreicht den Startpunkt von A nicht',
      'Welle B ist zu kurz, sie kommt nicht über den Start von A', 'Welle B übersteigt den Begin von A nicht'],
    no: ['Welle B überschreitet den Start von Welle A', 'Welle B geht über den Anfang von A hinaus', 'Welle C endet nicht unter dem Tief von A', 'Welle B ist dreiteilig'] },
  { id: 'FE-3', o: { welle: 'C', dir: 'ab' },
    ok: ['Welle C endet nicht unter dem Tief von Welle A', 'Welle C bildet kein neues Tief unter A', 'C endet oberhalb des Tiefs von A', 'Welle C müsste unter das Tief von A fallen', 'Welle C erreicht das Tief der Welle A nicht'],
    no: ['Welle C endet unter dem Tief von A', 'Welle C bildet ein neues Tief unter A', 'Welle B überschreitet den Start von A nicht'] },
  { id: 'FRU-2', o: { welle: 'B' },
    ok: ['Welle B überschießt den Start von Welle A nicht', 'Welle B bleibt unter dem Start von A', 'B kommt nicht über den Anfang von A hinaus', 'Welle B müsste über den Start von A schießen', 'Welle B ist zu kurz und erreicht den Start von A nicht'],
    no: ['Welle B überschießt den Start von Welle A', 'Welle C bildet ein neues Tief', 'Welle B geht über den Start von A'] },
  { id: 'FRU-3', o: { welle: 'C', dir: 'ab' },
    ok: ['Welle C bildet ein neues Tief unter Welle A', 'C fällt unter das Tief von A', 'Welle C endet unterhalb des Tiefs von A', 'Welle C darf kein neues Tief unter A bilden', 'Welle C geht tiefer als das Ende von A', 'Welle C unterschreitet das Tief von Welle A'],
    no: ['Welle C bildet kein neues Tief unter A', 'Welle C endet über dem Tief von A', 'Welle B überschießt den Start von A nicht'] },
  { id: 'FRU-3', o: { welle: 'C', dir: 'auf' }, // gespiegelt
    ok: ['Welle C bildet ein neues Hoch über Welle A', 'C steigt über das Hoch von A', 'Welle C endet oberhalb des Hochs von A', 'Welle C darf kein neues Hoch über A bilden', 'Welle C überschreitet das Hoch von A'],
    no: ['Welle C bildet kein neues Hoch über A', 'Welle C endet unter dem Hoch von A', 'Welle B ist zu kurz'] },
  { id: 'DRE-7', o: { welle: 'D' },
    ok: ['Welle D ist länger als Welle C', 'D ist nicht kürzer als C', 'Welle D ist größer als die vorherige Welle', 'Jede Welle muss kürzer sein als die vorherige, D ist es nicht',
      'Welle D ist zu lang', 'Welle D ist genauso lang wie Welle C', 'Die Wellen werden nicht nacheinander kleiner'],
    no: ['Welle D ist kürzer als Welle C', 'Welle B ist zu lang', 'Welle D ist dreiteilig', 'Welle D überlappt Welle A'] },
  { id: 'DRE-8', o: { welle: 'C' },
    ok: ['Welle C ist kürzer als Welle B', 'C ist nicht länger als B', 'Welle C ist kleiner als die vorherige', 'Jede Welle muss länger sein als die vorangegangene', 'Welle C ist zu kurz', 'Welle C ist gleich lang wie B'],
    no: ['Welle C ist länger als Welle B', 'Welle E ist zu kurz', 'Welle C ist fünfteilig'] },
  { id: 'DIAG-2', o: { welle: '4', dir: 'auf' },
    ok: ['Welle 4 überlappt Welle 1 nicht', 'Die vierte Welle ragt nicht in den Bereich der ersten Welle', 'Welle 4 bleibt über dem Hoch von Welle 1', 'Bei einer Diagonale müssen sich Welle 1 und 4 überlappen',
      'Welle 4 erreicht das Territorium von Welle 1 nicht, sie müsste es überschneiden', 'Welle 4 überlapt Welle 1 nicht'],
    no: ['Welle 4 überlappt Welle 1', 'Welle 4 fällt unter das Hoch von Welle 1', 'Welle 4 ist zu kurz', 'Welle 2 überlappt Welle 1 nicht'] },
  { id: 'DL-4', o: { welle: '3' },
    ok: ['Welle 1 ist nicht die längste', 'Welle 3 ist länger als Welle 1', 'Die erste Welle müsste die längste sein', 'Welle 1 ist kürzer als Welle 3', 'Welle eins ist nicht am längsten', 'Welle 5 ist länger als Welle 1'],
    no: ['Welle 1 ist die längste', 'Welle 3 ist kürzer als Welle 1', 'Welle 3 ist länger als Welle 5', 'Welle 4 überlappt Welle 1'] },
  { id: 'DL-8', o: { welle: '5' },
    ok: ['Welle 5 ist nicht kürzer als Welle 3', 'Welle 5 ist länger als Welle 3', 'Die fünfte Welle ist genauso lang wie die dritte', 'Welle 5 müsste kürzer als Welle 3 sein', 'Welle 3 ist kürzer als Welle 5', 'Welle 5 ist größer als Welle drei'],
    no: ['Welle 5 ist kürzer als Welle 3', 'Welle 3 ist länger als Welle 5', 'Welle 5 überlappt Welle 1', 'Welle 1 ist die längste'] },
  { id: 'DB-10', o: { welle: '5' },
    ok: ['Welle 5 ist länger als Welle 3', 'Welle 5 ist nicht kürzer als Welle 3', 'Welle 5 darf nicht länger als Welle 3 sein', 'Die 5 ist größer als die 3', 'Welle 5 ist gleich lang wie Welle 3'],
    no: ['Welle 5 ist kürzer als Welle 3', 'Welle 3 ist kürzer als Welle 1', 'Welle 4 überlappt Welle 1 nicht'] },
  { id: 'DB-4', o: { welle: '3' },
    ok: ['Welle 3 ist nicht kürzer als Welle 1', 'Welle 3 ist länger als Welle 1', 'Die dritte Welle müsste kürzer als die erste sein', 'Welle 1 ist kürzer als Welle 3', 'Welle 3 ist genauso lang wie Welle 1', 'Welle 3 ist grösser als Welle 1'],
    no: ['Welle 3 ist kürzer als Welle 1', 'Welle 1 ist länger als Welle 3', 'Welle 5 ist länger als Welle 3', 'Welle 3 ist die kürzeste'] },
  { id: 'DE-3', o: { welle: '5' },
    ok: ['Welle 5 ist kürzer als Welle 3', 'Welle 5 ist nicht länger als Welle 3', 'Die Wellen 1, 3 und 5 werden nicht immer länger', 'Welle 5 müsste länger als Welle 3 sein', 'Welle 5 ist zu kurz', 'Die Wellen werden nicht nacheinander größer'],
    no: ['Welle 5 ist länger als Welle 3', 'Die Wellen werden immer länger', 'Welle 4 überlappt Welle 1', 'Welle 3 ist zu kurz'] },
  { id: 'DE-9', o: { welle: '4' },
    ok: ['Welle 4 retraced mehr als 99,9 % von Welle 3', 'Welle 4 läuft komplett über Welle 3 zurück', 'Welle 4 ist länger als Welle 3', 'Welle 4 darf höchstens 99,9 % der Welle 3 korrigieren', 'Welle 4 fällt unter den Start von Welle 3', 'Die vierte Welle korrigiert die dritte vollständig'],
    no: ['Welle 4 retraced weniger als 99,9 % von Welle 3', 'Welle 4 ist kürzer als Welle 3', 'Welle 4 überlappt Welle 1', 'Welle 4 retraced höchstens 99,9 % von Welle 3'] },
  // Seit 11.12.2026 (Lenny: „unter welle w“ im Double Zigzag, Welle X, wurde nicht erkannt): unter/über Welle W, X unter/über den Start von W, X läuft über W hinaus
  { id: 'WX-2', o: { welle: 'X', partner: ['W'], gewaehlt: 'X', dir: 'auf' },
    ok: ['unter welle w', 'über Welle W', 'X unter den Start von W', 'X über den Start von W', 'X läuft über W hinaus', 'Welle X fällt unter Welle W', 'X below wave W', 'X above the start of W', 'X runs past W', 'X goes beyond W'],
    no: ['X bleibt über W', 'X bleibt unter dem Start von W', 'X läuft nicht über W hinaus', 'X stays above W', 'X does not go beyond W', 'Y läuft über W hinaus'] },
  { id: 'WX-2', o: { welle: 'X', partner: ['W'], gewaehlt: 'X', dir: 'ab' },
    ok: ['unter welle w', 'über Welle W', 'X unter den Start von W', 'X über den Start von W', 'X läuft über W hinaus', 'Welle X fällt unter Welle W', 'X below wave W', 'X above the start of W', 'X runs past W', 'X goes beyond W'],
    no: ['X bleibt über W', 'X bleibt unter dem Start von W', 'X läuft nicht über W hinaus', 'X stays above W', 'X does not go beyond W', 'Y läuft über W hinaus'] },
  { id: 'WX-2', o: { welle: 'X', partner: ['W'], gewaehlt: 'W', dir: 'auf' },
    ok: ['unter welle w', 'über Welle W', 'X unter den Start von W', 'X über den Start von W', 'X läuft über W hinaus', 'Welle X fällt unter Welle W', 'X below wave W', 'X above the start of W', 'X runs past W', 'X goes beyond W'],
    no: ['X bleibt über W', 'X bleibt unter dem Start von W', 'X läuft nicht über W hinaus', 'X stays above W', 'X does not go beyond W', 'Y läuft über W hinaus'] },
  { id: 'WX-2', o: { welle: 'X' },
    ok: ['Welle X retraced mehr als 100 % von Welle W', 'X läuft über den Start von W hinaus', 'Welle X korrigiert W komplett', 'Welle X ist länger als Welle W', 'Welle X darf nicht 100 % von W zurücklaufen', 'Welle X geht über den Anfang von Welle W'],
    no: ['Welle X retraced weniger als 100 % von W', 'Welle X ist kürzer als Welle W', 'In Welle W steht ein Dreieck', 'Welle Y ist zu lang'] },
  { id: 'WX-2b', o: { welle: 'X2' },
    ok: ['Die zweite Welle X retraced mehr als 100 % von Welle Y', 'X2 läuft über den Start von Y hinaus', 'Welle X korrigiert Y vollständig', 'Welle X ist länger als Welle Y', 'Welle X darf Y nicht zu 100 % zurücklaufen'],
    no: ['Welle X retraced weniger als 100 % von Welle Y', 'Welle X ist kürzer als Y', 'Welle Z ist zu kurz'] },
  { id: 'DRE-1', o: { welle: 'W' },
    ok: ['In Welle W steht ein Dreieck', 'W ist ein Dreieck, das ist nicht erlaubt', 'Welle W darf kein Dreieck sein', 'Ein Dreick in Welle W geht nicht', 'Welle W ist ein kontrahierendes Dreieck', 'Das Muster in W ist ein Triangle'],
    no: ['Welle W ist kein Dreieck', 'Welle X ist zu lang', 'Welle W ist zu kurz', 'Welle W ist ein Zigzag'] },
  { id: 'DRE-1', o: { welle: '2' },
    ok: ['In Welle 2 steht ein Dreieck', 'Welle 2 darf kein Dreieck sein', 'Dreiecke gibt es nie in Welle 2', 'Welle zwei ist ein Dreieck', 'Die zweite Welle bildet ein Dreieck'],
    no: ['Welle 2 ist kein Dreieck', 'Welle 2 ist zu tief', 'Welle 2 und 4 sind gleich'] },
  { id: 'W4-3', o: { welle: '4' },
    ok: ['Welle 2 und Welle 4 sind beide ein Zigzag', 'Welle 4 hat dasselbe Muster wie Welle 2', 'Es fehlt die Alternation zwischen Welle 2 und 4', 'Welle 4 muss anders sein als Welle 2',
      'Welle 2 und 4 sind gleich', 'Keine Alternation: Welle 4 ist identisch mit Welle 2', 'Welle 4 ist wie Welle 2 ein Flat'],
    no: ['Welle 2 und Welle 4 sind unterschiedlich', 'Welle 4 überlappt Welle 1', 'Welle 4 ist ein Dreieck', 'Welle 2 und 4 alternieren'] },
  // Synonyme und Umschreibungen (07.12.2026, Lenny): je Regel ergänzt
  { id: 'IMP-1', o: { welle: '2', dir: 'auf' }, ok: ['2 unter Anfang 1', 'Welle 2 korrigiert mehr als Welle 1 lang ist', 'Welle 2 bricht unter den Ursprung von Welle 1', 'Welle 2 durchbricht den Start von Welle 1', 'Welle 2 fällt unter Start'],
    no: ['Welle 2 bleibt über dem Start von 1', 'Welle 2 ist ein Dreieck', 'Welle 2 ist kürzer als Welle 1'] },
  { id: 'IMP-2', o: { welle: '3' }, ok: ['Welle 1 ist länger als Welle 3', 'Welle 3 hat die geringste Länge', 'Welle 3 ist die schwächste', 'Welle 3 ist kürzeste Impulswelle', 'Welle 3 ist kürzer als Welle 5 und 1'],
    no: ['Welle 3 ist die längste', 'Welle 1 ist kürzer als Welle 3', 'Welle 3 ist die stärkste'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'auf' }, ok: ['Welle 4 fällt in Welle 1', 'Welle 4 unterschreitet das Ende von Welle 1', 'Welle 4 kommt in Welle 1 rein', 'Overlap von 4 und 1', 'Welle 4 taucht in Welle 1 ein'],
    no: ['Welle 4 bleibt über dem Hoch von 1', 'Welle 4 überlappt Welle 1 nicht', 'Welle 4 ist zu lang'] },
  { id: 'FE-2', o: { welle: 'B' }, ok: ['B kommt nicht über A', 'B macht kein neues Hoch', 'B übersteigt den Start von A nicht', 'B bleibt unter Start A', 'Welle B ist kürzer als A'],
    no: ['B geht über den Start von A', 'B macht ein neues Hoch', 'Welle C ist zu kurz'] },
  { id: 'DRE-1', o: { welle: '2' }, ok: ['abcde in Welle 2', 'Welle 2 hat 5 Teilwellen a bis e', 'Welle 2 ist ein Triangel', 'In Welle 2 darf kein Triangle stehen', 'Dreieck an falscher Stelle'],
    no: ['Welle 2 ist ein Zigzag', 'Welle 2 ist kein Dreieck', 'Welle 2 und 4 sind gleich'] },
  { id: 's:IMP-4', o: { welle: '3' }, ok: ['Es fehlen zwei Subwellen', 'Welle 3 hat zu wenige Subwellen', 'nur drei Teilwellen', 'Welle 3 besteht aus drei Wellen', 'Welle 3 ist ein Zigzag'],
    no: ['Welle 3 ist fünfteilig', 'Welle 3 hat zu viele Subwellen', 'Hier ist ein Fehler in der Welle'] },
  { id: 's:ZZ-2', o: { welle: 'B' }, ok: ['B hat zu viele Subwellen', 'Welle B hat i bis v', 'B ist impulsiv', 'B besteht aus fünf Wellen', 'B ist nicht dreiteilig'],
    no: ['B ist dreiteilig', 'Es fehlen zwei Subwellen', 'Hier ist ein Fehler in der Subwelle'] },
  // Alternation (07.12.2026, Lenny: zweimal richtig geantwortet und nicht erkannt): Wortfeld Alternation, gleich/selbes/identisch, beide Flat/Expanded/Running/Regular, „2 und 4 gleich“
  { id: 'W4-3', o: { welle: '4' },
    ok: ['Alternation verletzt', 'Verstoß gegen die Alternation', 'Alternation nicht eingehalten', 'Alternationsregel gebrochen', 'Alternanz fehlt', 'keine Alternation',
      'Welle 2 und 4 sind nicht verschieden', 'gleiches Muster', 'selbes Muster', 'identisches Muster', 'das selbe Muster in 2 und 4',
      'beide Flat', 'beide Expanded', 'beide Running', 'beide Regular', 'Beide sind Expanded Flats', '2 und 4 gleich', 'Welle 4 wiederholt Welle 2', '2x Running Flat',
      'zweimal Regular Flat', 'Doppelt Expanded Flat', 'kein Wechsel zwischen 2 und 4', 'gleiche Flat-Variante in 2 und 4', 'Muster wiederholt sich'],
    no: ['Alternation eingehalten', 'Welle 4 ist anders als Welle 2', '2 und 4 sind verschieden', 'die Alternation ist erfüllt'] },
  { id: 'W4-3', o: { welle: '4', gewaehlt: '2' },
    ok: ['Alternation verletzt', 'beide Running Flats', 'Welle 2 und 4 identisch', 'selbes Muster wie Welle 4', 'Welle 4 wiederholt das Muster'], no: ['Welle 2 ist anders als Welle 4', 'Alternation eingehalten', 'Welle 2 und 4 sind verschieden'] },
  { id: 's:IMP-1', o: { welle: '3', dir: 'ab' },
    ok: ['Subwelle 2 geht über den Start von Subwelle 1', 'In Welle 3 unterschreitet die (2) den Anfang der (1)', 'Die zweite Unterwelle läuft über den Beginn der ersten hinaus', 'Welle (2) darf nicht über den Start von (1)', 'Die (2) retraced mehr als 100 % der (1)',
      'ii läuft mehr als 100 % zurück', '(ii) retraced über 100 %', 'Subwelle 2 läuft mehr als 100 % zurück'], // 02.01.2027: ohne „von (i)“
    no: ['Die (2) bleibt unter dem Start von (1)', 'Die (4) überlappt die (1)', 'Welle 3 ist dreiteilig', 'ii läuft weniger als 100 % zurück', 'ii läuft nicht mehr als 100 % zurück', 'iv läuft mehr als 100 % zurück', 'ii ist vollständig in Ordnung', 'ii ist komplett dreiteilig', 'ii ist zu lang'] },
  { id: 's:IMP-2', o: { welle: '1' },
    ok: ['Die Subwelle 3 ist die kürzeste', 'In Welle 1 ist die (3) kürzer als (1) und (5)', 'Die dritte Subwelle ist am kürzesten', 'Die (3) darf nicht die kürzeste sein', 'Unterwelle drei ist zu kurz'],
    no: ['Die (3) ist die längste', 'Die (3) ist nicht die kürzeste', 'Welle 1 ist dreiteilig'] },
  { id: 's:IMP-3', o: { welle: '3', dir: 'auf' },
    ok: ['In Welle 3 überlappt die (4) die (1)', 'Subwelle 4 ragt in den Bereich von Subwelle 1', 'Die vierte Unterwelle fällt unter das Hoch der ersten', 'Die (4) darf die (1) nicht überschneiden', 'Subwelle vier überlappt Subwelle eins'],
    no: ['Die (4) überlappt die (1) nicht', 'Die (2) ist zu lang', 'Welle 3 ist die kürzeste'] },
  { id: 's:IMP-3', o: { welle: 'A', dir: 'ab' }, // Zigzag-A abwärts
    ok: ['In Welle A überlappt (4) mit (1)', 'Die (4) steigt über das Tief der (1)', 'Subwelle 4 reicht in das Gebiet von Subwelle 1', 'Die vierte Subwelle überschneidet die erste', 'Die (4) berührt das Tief von (1)'],
    no: ['Die (4) bleibt unter dem Tief von (1)', 'Welle A ist dreiteilig', 'Die (4) überlappt die (1) nicht'] },
  { id: 's:IMP-4', o: { welle: '3' },
    ok: ['Welle 3 ist nur dreiteilig', 'Welle 3 hat nur drei Subwellen, sie muss fünfteilig sein', 'Welle 3 ist kein Impuls, sondern eine Korrektur', 'Die dritte Welle besteht aus 3 statt 5 Wellen', 'Welle 3 ist ein ABC',
      'Welle 3 ist 3-teilig', 'Welle 3 ist nicht fünfteilig', 'Welle 3 ist driteilig'],
    no: ['Welle 3 ist fünfteilig', 'Welle 3 ist ein Impuls', 'Welle 3 ist die kürzeste', 'Welle 3 ist nicht dreiteilig'] },
  { id: 's:ZZ-1', o: { welle: 'A' },
    ok: ['Welle A ist dreiteilig', 'A hat nur 3 Subwellen', 'Welle A muss fünfteilig sein', 'Welle A ist kein Impuls', 'Welle A ist korrektiv statt impulsiv'],
    no: ['Welle A ist fünfteilig', 'Welle B ist zu lang', 'Welle A ist nicht dreiteilig'] },
  { id: 's:WC-2', o: { welle: 'C' },
    ok: ['Welle C ist dreiteilig', 'Welle C ist nicht fünfteilig', 'C besteht nur aus drei Wellen', 'Welle C müsste ein Impuls sein', 'Welle C ist ein Zigzag statt ein Fünfteiler'],
    no: ['Welle C ist fünfteilig', 'Welle C endet nicht unter A', 'Welle C ist ein Impuls'] },
  { id: 's:ZZ-2', o: { welle: 'B' },
    ok: ['Welle B ist fünfteilig', 'Welle B hat fünf Subwellen', 'B ist ein Impuls, sie müsste dreiteilig sein', 'Welle B ist nicht dreiteilig', 'Welle B besteht aus 5 statt 3 Wellen', 'Welle B ist fünfteillig'],
    no: ['Welle B ist dreiteilig', 'Welle B ist ein Zigzag', 'Welle B geht über den Start von A', 'Welle B ist kein Impuls'] },
  { id: 's:FL-A', o: { welle: 'A' },
    ok: ['Welle A ist fünfteilig', 'Welle A ist ein Impuls', 'A muss dreiteilig sein', 'Welle A hat 5 Unterwellen', 'Welle A ist nicht dreiteilig, sondern fünfteilig'],
    no: ['Welle A ist dreiteilig', 'Welle A ist kein Impuls', 'Welle C endet nicht unter A'] },
  { id: 's:WB-2', o: { welle: 'B' },
    ok: ['Welle B ist fünfteilig', 'Welle B ist impulsiv', 'B sollte dreiteilig sein', 'Welle B hat fünf Teile', 'Welle B ist keine Korrektur'],
    no: ['Welle B ist dreiteilig', 'Welle B ist eine Korrektur', 'Welle B überschreitet den Start von A'] },
  { id: 's:DRE-4', o: { welle: 'D' },
    ok: ['Welle D ist fünfteilig', 'D ist ein Impuls, im Dreieck ist jede Welle dreiteilig', 'Welle D hat 5 Subwellen', 'Welle D ist nicht dreiteilig', 'Welle D müsste ein ABC sein'],
    no: ['Welle D ist dreiteilig', 'Welle D ist länger als C', 'Welle D ist kein Impuls'] },
  { id: 's:DB-2', o: { welle: '3' },
    ok: ['Welle 3 ist fünfteilig', 'Welle 3 ist ein Impuls', 'Welle 3 müsste dreiteilig sein', 'Welle 3 hat fünf Subwellen', 'Welle 3 ist nicht dreiteilig'],
    no: ['Welle 3 ist dreiteilig', 'Welle 3 ist kürzer als Welle 1', 'Welle 3 ist kein Impuls'] },
  { id: 's:DE-2', o: { welle: '2' },
    ok: ['Welle 2 ist fünfteilig', 'Welle 2 ist ein Impuls', 'Welle 2 müsste dreiteilig sein', 'Die zweite Welle hat fünf Unterwellen', 'Welle 2 ist kein ABC'],
    no: ['Welle 2 ist dreiteilig', 'Welle 2 ist zu kurz', 'Welle 2 ist kein Impuls'] },
  { id: 's:DL-2', o: { welle: '3' },
    ok: ['Welle 3 ist dreiteilig', 'Welle 3 ist nicht fünfteilig', 'Die Struktur passt weder zu 5-3-5-3-5 noch zu 3-3-3-3-3', 'Welle 3 ist eine Korrektur statt ein Impuls', 'Das passt nicht zum 5-3-5-3-5-Muster'],
    no: ['Welle 3 ist fünfteilig', 'Welle 3 ist zu lang', 'Das passt zum 5-3-5-3-5-Muster'] },
  { id: 's:DL-2', o: { welle: '2' },
    ok: ['Welle 2 ist fünfteilig', 'Welle 2 ist ein Impuls', 'Welle 2 müsste dreiteilig sein', 'Die Teilstruktur weicht von 5-3-5-3-5 ab', 'Welle 2 hat fünf Subwellen'],
    no: ['Welle 2 ist dreiteilig', 'Welle 2 ist zu tief', 'Welle 2 ist kein Impuls'] }
];

// Seit 15.11.2026: beteiligte Wellen. Partner je Regel wie ffInv in js/modi/fehler-finden.js (für die Testrunden fest gewählt).
const PART = { 'IMP-1': ['1'], 'IMP-2': ['1'], 'IMP-3': ['1'], 'DIAG-2': ['1'], 'ZZ-2': ['A'], 'FR-2': ['A'], 'FE-2': ['A'], 'FRU-2': ['A'], 'ZZ-3': ['A'], 'FR-3': ['A'], 'FE-3': ['A'], 'FRU-3': ['A'],
  'DL-4': ['1'], 'DL-8': ['3'], 'DB-10': ['3'], 'DB-4': ['1'], 'DE-9': ['3'], 'WX-2': ['W'], 'WX-2b': ['Y'], 'W4-3': ['2'] };
const partOf = (id, w) => id === 'DRE-7' || id === 'DRE-8' ? ['ABCDE'['ABCDE'.indexOf(w) - 1]] : id === 'DE-3' ? [w === '5' ? '3' : '1'] : (PART[id] || []);
const BEZ = { 'IMP-2': ['1', '5'], 'DL-4': ['1', '5'] }; // wie FFPS in js/modi/fehler-finden.js
C.forEach(c => { c.o = { partner: partOf(c.id, c.o.welle), bezug: BEZ[c.id] || PART[c.id] || [], gewaehlt: c.o.welle, ...c.o }; });
// Blickwinkel: gewählt ist die Partnerwelle bzw. die Welle der Regel ohne Nummer im Text. Je Blickwinkel mindestens 3 richtige.
const PV = [
  { id: 'DL-4', o: { welle: '3', gewaehlt: '1' }, ok: ['nicht die langste', 'nicht die längste', 'zu kurz', 'kürzer als Welle 3', 'Welle 3 ist länger als Welle 1', 'sie müsste die längste sein'], no: ['die längste', 'länger als Welle 3', 'Welle 1 ist die längste'] },
  { id: 'DL-4', o: { welle: '3', gewaehlt: '3' }, ok: ['zu lang', 'länger als Welle 1', 'Welle 1 muss die längste sein', 'langer als Welle 1', 'Welle 1 ist nicht die laengste'], no: ['kürzer als Welle 1', 'Welle 1 ist die längste'] },
  { id: 'IMP-1', o: { welle: '2', gewaehlt: '1' }, ok: ['Ihr Start wird unterschritten', 'Welle 2 fällt unter den Start von Welle 1', 'wird komplett zurückgelaufen', 'Der Anfang wird von Welle 2 gebrochen', 'wird zu mehr als 100 % korrigiert'], no: ['wird nicht komplett zurückgelaufen', 'ist zu kurz', 'Ihr Start bleibt unberührt'] },
  { id: 'IMP-1', o: { welle: '2', gewaehlt: '2' }, ok: ['zu tief', 'geht unter den Start von Welle 1', 'korrigiert mehr als 100 % von Welle 1', 'ist zu lang, mehr als 100 %'], no: ['bleibt über dem Start von Welle 1', 'ist zu kurz'] },
  { id: 'IMP-2', o: { welle: '3', partner: ['1'], gewaehlt: '1' }, ok: ['länger als Welle 3', 'Welle 3 ist kürzer als diese', 'größer als die dritte Welle', 'Welle 3 darf nicht kürzer sein als Welle 1', 'langer als Welle 3'], no: ['kürzer als Welle 3', 'Welle 3 ist länger', 'ist die längste'] },
  { id: 'IMP-2', o: { welle: '3', partner: ['5'], gewaehlt: '3' }, ok: ['zu kurz', 'die kürzeste', 'kurzer als Welle 1 und 5', 'die kurzeste der Impulswellen'], no: ['die längste', 'nicht die kürzeste'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'auf', gewaehlt: '1' }, ok: ['wird von Welle 4 überlappt', 'wird uberlappt', 'Welle 4 ragt in ihren Bereich', 'ihr Preisbereich wird von der 4 berührt', 'Überlappung mit Welle 4'], no: ['wird nicht überlappt', 'Welle 2 überlappt Welle 1', 'ist zu lang'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'auf', gewaehlt: '4' }, ok: ['überlappt', 'uberlappt Welle 1', 'ragt in das Gebiet von Welle 1', 'fällt unter das Hoch von Welle 1'], no: ['überlappt nicht', 'Welle 4 überlappt Welle 2', 'ist zu kurz'] },
  { id: 'DIAG-2', o: { welle: '4', dir: 'auf', gewaehlt: '1' }, ok: ['wird nicht überlappt', 'Welle 4 erreicht ihren Bereich nicht', 'müsste von Welle 4 überlappt werden', 'wird von der 4 nicht beruhrt'], no: ['wird überlappt', 'Welle 4 überlappt Welle 1'] },
  { id: 'DIAG-2', o: { welle: '4', dir: 'auf', gewaehlt: '4' }, ok: ['überlappt nicht', 'bleibt über dem Hoch von Welle 1', 'müsste Welle 1 überlappen'], no: ['überlappt', 'überlappt Welle 1'] },
  { id: 'ZZ-2', o: { welle: 'B', gewaehlt: 'A' }, ok: ['Der Start von A wird überschritten', 'ihr Startpunkt wird gebrochen', 'wird komplett zurückgelaufen', 'Welle B geht über den Anfang von A', 'wird von B mehr als 100 % korrigiert'], no: ['ihr Start wird nicht überschritten', 'ist zu kurz', 'wird nur angenähert'] },
  { id: 'ZZ-2', o: { welle: 'B', gewaehlt: 'B' }, ok: ['zu hoch', 'geht über den Start von A', 'retraced mehr als 100 % von A', 'ist länger als A'], no: ['bleibt unter dem Start von A', 'ist zu kurz'] },
  { id: 'FE-2', o: { welle: 'B', gewaehlt: 'A' }, ok: ['Der Start von A wird nicht überschritten', 'ihr Startpunkt wird von B nicht erreicht', 'wird nicht komplett zurückgelaufen', 'Welle B geht nicht über den Anfang von A'], no: ['ihr Start wird überschritten', 'wird komplett zurückgelaufen'] },
  { id: 'FE-2', o: { welle: 'B', gewaehlt: 'B' }, ok: ['zu kurz', 'bleibt unter dem Start von A', 'kommt nicht über den Start von A', 'ist kürzer als A'], no: ['geht über den Start von A', 'ist länger als A'] },
  { id: 'FR-2', o: { welle: 'B', gewaehlt: 'A' }, ok: ['ihr Start wird überschritten', 'Welle B geht über den Anfang von A', 'wird von B komplett zurückgelaufen'], no: ['ihr Start wird nicht überschritten'] },
  { id: 'FR-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'A' }, ok: ['ihr Tief wird nicht unterschritten', 'Welle C fällt nicht unter A', 'ihr Ende wird von C nicht übertroffen'], no: ['ihr Tief wird unterschritten'] },
  { id: 'FRU-2', o: { welle: 'B', gewaehlt: 'A' }, ok: ['ihr Start wird nicht überschritten', 'Welle B erreicht den Anfang von A nicht', 'wird nicht komplett korrigiert'], no: ['ihr Start wird überschritten'] },
  { id: 'ZZ-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'A' }, ok: ['ihr Ende wird nicht unterschritten', 'Welle C fällt nicht unter das Tief von A', 'ihr Tief wird nicht übertroffen', 'Das Ende von A wird von C nicht erreicht'], no: ['ihr Ende wird unterschritten', 'ihr Tief wird übertroffen'] },
  { id: 'ZZ-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'C' }, ok: ['zu kurz', 'endet nicht unter dem Tief von A', 'bildet kein neues Tief', 'erreicht das Tief von A nicht'], no: ['endet unter dem Tief von A', 'bildet ein neues Tief'] },
  { id: 'FE-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'A' }, ok: ['ihr Tief wird nicht unterschritten', 'Welle C fällt nicht unter A', 'ihr Ende wird von C nicht übertroffen'], no: ['ihr Tief wird unterschritten'] },
  { id: 'FRU-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'A' }, ok: ['ihr Tief wird unterschritten', 'Welle C fällt unter das Tief von A', 'ihr Ende wird übertroffen', 'das Tief von A wird gebrochen'], no: ['ihr Tief wird nicht unterschritten', 'ihr Tief bleibt'] },
  { id: 'FRU-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'C' }, ok: ['zu tief', 'bildet ein neues Tief', 'fällt unter das Tief von A', 'zu lang'], no: ['bildet kein neues Tief', 'endet über dem Tief von A'] },
  { id: 'DRE-7', o: { welle: 'D', gewaehlt: 'C' }, ok: ['Welle D ist länger als C', 'kürzer als D', 'die nächste Welle ist länger', 'zu kurz im Vergleich zu D', 'D ist größer als diese Welle'], no: ['länger als D', 'Welle D ist kürzer als C', 'die nächste Welle ist kürzer'] },
  { id: 'DRE-7', o: { welle: 'D', gewaehlt: 'D' }, ok: ['zu lang', 'länger als C', 'nicht kürzer als C', 'grosser als die vorherige Welle'], no: ['kürzer als C', 'zu kurz'] },
  { id: 'DRE-8', o: { welle: 'C', gewaehlt: 'B' }, ok: ['Welle C ist kürzer als B', 'länger als C', 'die nächste Welle ist kürzer', 'zu lang im Vergleich zu C'], no: ['kürzer als C', 'die nächste Welle ist länger'] },
  { id: 'DRE-8', o: { welle: 'C', gewaehlt: 'C' }, ok: ['zu kurz', 'kürzer als B', 'nicht länger als B', 'kleiner als die vorherige'], no: ['länger als B', 'zu lang'] },
  { id: 'DE-3', o: { welle: '5', gewaehlt: '3' }, ok: ['Welle 5 ist kürzer als Welle 3', 'länger als Welle 5', 'die nächste Antriebswelle ist kürzer', 'Welle 5 müsste länger sein als diese'], no: ['kürzer als Welle 5', 'die nächste Welle ist länger'] },
  { id: 'DE-3', o: { welle: '5', gewaehlt: '5' }, ok: ['zu kurz', 'kürzer als Welle 3', 'nicht länger als Welle 3'], no: ['länger als Welle 3'] },
  { id: 'DL-8', o: { welle: '5', gewaehlt: '3' }, ok: ['kürzer als Welle 5', 'zu kurz', 'Welle 5 ist länger als Welle 3', 'Welle 5 müsste kürzer als Welle 3 sein'], no: ['länger als Welle 5', 'Welle 5 ist kürzer als Welle 3'] },
  { id: 'DL-8', o: { welle: '5', gewaehlt: '5' }, ok: ['zu lang', 'länger als Welle 3', 'nicht kürzer als Welle 3'], no: ['kürzer als Welle 3'] },
  { id: 'DB-10', o: { welle: '5', gewaehlt: '3' }, ok: ['kürzer als Welle 5', 'zu kurz', 'Welle 5 ist größer als Welle 3'], no: ['länger als Welle 5'] },
  { id: 'DB-4', o: { welle: '3', gewaehlt: '1' }, ok: ['kürzer als Welle 3', 'zu kurz', 'Welle 3 ist länger als Welle 1', 'Welle 3 müsste kürzer als Welle 1 sein'], no: ['länger als Welle 3', 'Welle 3 ist kürzer als Welle 1'] },
  { id: 'DB-4', o: { welle: '3', gewaehlt: '3' }, ok: ['zu lang', 'länger als Welle 1', 'nicht kürzer als Welle 1'], no: ['kürzer als Welle 1'] },
  { id: 'DE-9', o: { welle: '4', gewaehlt: '3' }, ok: ['wird von Welle 4 komplett zurückgelaufen', 'wird zu mehr als 99,9 % korrigiert', 'wird von der 4 vollständig retraced', 'Welle 4 retraced mehr als 99,9 % von Welle 3'], no: ['wird zu weniger als 99 % korrigiert', 'ist zu kurz'] },
  { id: 'DE-9', o: { welle: '4', gewaehlt: '4' }, ok: ['zu tief', 'retraced mehr als 99,9 % von Welle 3', 'ist länger als Welle 3', 'korrigiert Welle 3 komplett'], no: ['retraced weniger als 99 % von Welle 3', 'ist kürzer als Welle 3'] },
  { id: 'WX-2', o: { welle: 'X', gewaehlt: 'W' }, ok: ['wird komplett zurückgelaufen', 'ihr Start wird von X überschritten', 'wird zu mehr als 100 % korrigiert', 'Welle X läuft über den Start von W'], no: ['wird zu weniger als 100 % korrigiert', 'ist zu kurz'] },
  { id: 'WX-2', o: { welle: 'X', gewaehlt: 'X' }, ok: ['zu lang', 'retraced mehr als 100 % von W', 'ist länger als W', 'geht über den Start von W'], no: ['retraced weniger als 100 % von W', 'ist kürzer als W'] },
  { id: 'WX-2', o: { welle: 'X1', gewaehlt: 'X1' }, ok: ['zu lang', 'retraced mehr als 100 % von W', 'ist länger als Welle W'], no: ['ist kürzer als W'] },
  { id: 'WX-2b', o: { welle: 'X2', gewaehlt: 'Y' }, ok: ['wird komplett zurückgelaufen', 'wird zu mehr als 100 % korrigiert', 'Welle X läuft über den Start von Y'], no: ['wird zu weniger als 100 % korrigiert'] },
  { id: 'WX-2b', o: { welle: 'X2', gewaehlt: 'X2' }, ok: ['zu lang', 'retraced mehr als 100 % von Y', 'ist länger als Y'], no: ['ist kürzer als Y'] },
  { id: 'W4-3', o: { welle: '4', gewaehlt: '2' }, ok: ['dasselbe Muster wie Welle 4', 'beide sind Zigzags', 'keine Alternation mit Welle 4', 'Welle 4 ist genauso ein Flat'], no: ['ein anderes Muster als Welle 4', 'die Wellen 2 und 4 alternieren'] },
  { id: 'W4-3', o: { welle: '4', gewaehlt: '4' }, ok: ['gleiches Muster wie Welle 2', 'es fehlt die Alternation', 'wie Welle 2 ein Zigzag'], no: ['anders als Welle 2'] }
];
PV.forEach(c => { c.o = { partner: partOf(c.id, c.o.welle), bezug: BEZ[c.id] || PART[c.id] || [], ...c.o }; c.pv = true; }); C.push(...PV);
// Seit 09.12.2026 (Lenny): gleichwertige Punktbeschreibungen. „mehr als 100 % von Welle X“ = „über den Start von Welle X“ = „über das Ende der Welle davor“,
// „C ohne neues Tief“ = „C erreicht das Ende von A nicht“ = „no new low“; beide Richtungen (Hoch/Tief, über/unter), Deutsch und Englisch.
const PK = [
  { id: 'DE-9', o: { welle: '4', dir: 'ab', gewaehlt: '4' }, ok: ['überschreitet das Hoch der Welle 2', 'Welle 4 geht über das Ende von Welle 2', 'wave 4 goes beyond wave 2',
      'unterschreitet das Tief der Welle 2', 'Welle 4 geht über den Start von Welle 3', 'wave 4 breaks above the end of wave 2', 'erreicht das Ende von Welle 2'],
    no: ['überschreitet das Hoch der Welle 1', 'Welle 4 bleibt unter dem Hoch von Welle 2', 'Welle 4 überschreitet das Hoch von Welle 2 nicht', 'Welle 4 ist länger als Welle 2',
      'Welle 2 geht über den Start von Welle 3', 'wave 4 stays short of the end of wave 2', 'Welle 4 überlappt Welle 1'] },
  { id: 'DE-9', o: { welle: '4', dir: 'auf', gewaehlt: '3' }, ok: ['Welle 4 geht über den Start von Welle 3', 'ihr Start wird von Welle 4 überschritten', 'Welle 4 fällt unter das Ende von Welle 2'], no: ['ihr Start wird nicht überschritten'] },
  { id: 'FR-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'C' }, ok: ['no new low', 'C erreicht das Ende von A nicht', 'C makes no new low', 'ist kürzer als Welle B', 'Welle C retraced weniger als 100 % von Welle B',
      'C geht nicht über den Start von B hinaus'], no: ['new low', 'C erreicht das Ende von A', 'C makes a new low below A', 'Welle B geht über den Start von A', 'Welle C ist länger als B'] },
  { id: 'FR-3', o: { welle: 'C', dir: 'auf', gewaehlt: 'C' }, ok: ['no new low', 'no new high', 'C erreicht das Ende von A nicht', 'Welle C kommt nicht über das Hoch von A'], no: ['C makes a new high', 'Welle C steigt über das Hoch von A'] },
  { id: 'FR-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'A' }, ok: ['C erreicht das Ende von A nicht', 'ihr Hoch wird nicht übertroffen', 'Welle C erreicht ihr Ende nicht'], no: ['ihr Ende wird übertroffen'] },
  { id: 'ZZ-3', o: { welle: 'C', dir: 'auf', gewaehlt: 'C' }, ok: ['no new high', 'makes no new low', 'C does not reach the end of A'], no: ['makes a new high', 'C reaches the end of A'] },
  { id: 'FRU-3', o: { welle: 'C', dir: 'ab', gewaehlt: 'C' }, ok: ['C makes a new high', 'C makes a new low', 'C ist länger als B', 'Welle C geht über den Start von Welle B'], no: ['no new low', 'C bleibt vor dem Start von B', 'C ist kürzer als B'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'auf', gewaehlt: '4' }, ok: ['Welle 4 fällt unter den Anfang von Welle 2', 'wave 4 drops below the start of wave 2', 'Welle 4 erreicht den Start von Welle 2'], no: ['Welle 4 bleibt über dem Start von Welle 2', 'Welle 4 überlappt Welle 2'] },
  { id: 'IMP-3', o: { welle: '4', dir: 'ab', gewaehlt: '4' }, ok: ['wave 4 rises above the start of wave 2', 'Welle 4 steigt über den Beginn von Welle 2', 'Welle 4 geht über den Anfang von Welle 2'], no: ['Welle 4 erreicht den Start von Welle 2 nicht'] },
  { id: 'DIAG-2', o: { welle: '4', dir: 'auf', gewaehlt: '4' }, ok: ['Welle 4 erreicht den Start von Welle 2 nicht', 'wave 4 does not go below the start of wave 2', 'Welle 4 bleibt über dem Anfang von Welle 2'], no: ['Welle 4 fällt unter den Anfang von Welle 2'] },
  { id: 'IMP-1', o: { welle: '2', dir: 'ab', gewaehlt: '2' }, ok: ['Welle 2 steigt über den Anfang von Welle 1', 'wave 2 goes beyond the start of wave 1', 'Welle 2 retraced mehr als 100 % von Welle 1'], no: ['Welle 2 bleibt unter dem Anfang von Welle 1'] },
  { id: 'ZZ-2', o: { welle: 'B', dir: 'auf', gewaehlt: 'B' }, ok: ['wave B goes beyond the start of wave A', 'Welle B fällt unter das Tief von A', 'B retraces more than 100 % of A'], no: ['Welle B bleibt über dem Start von A'] },
  { id: 'FE-2', o: { welle: 'B', dir: 'ab', gewaehlt: 'B' }, ok: ['B erreicht den Start von A nicht', 'no new high', 'B retraced weniger als 100 % von A', 'B makes no new low'], no: ['B geht über den Start von A hinaus'] },
  { id: 'WX-2', o: { welle: 'X', gewaehlt: 'X' }, ok: ['Welle X geht über den Start von W', 'X goes beyond the start of the wave before', 'X erreicht den Anfang von W'], no: ['Welle X bleibt unter dem Start von W'] },
  { id: 'WX-2b', o: { welle: 'X2', gewaehlt: 'X2' }, ok: ['Die zweite X geht über das Ende der ersten X', 'X geht über den Anfang von Y', 'the second X goes beyond the start of Y'], no: ['X bleibt unter dem Anfang von Y'] },
  { id: 'DRE-7', o: { welle: 'D', gewaehlt: 'D' }, ok: ['Welle D geht über das Ende von Welle B', 'D läuft über den Start von C hinaus', 'wave D goes beyond the end of wave B'], no: ['Welle D bleibt vor dem Ende von Welle B', 'Welle B geht über das Ende von Welle A'] },
  { id: 'DRE-7', o: { welle: 'D', gewaehlt: 'C' }, ok: ['Welle D überschreitet den Anfang von C', 'D erreicht den Start von C', 'Welle D geht über das Ende von B'], no: ['Welle D erreicht den Start von C nicht'] },
  { id: 'DRE-8', o: { welle: 'C', gewaehlt: 'C' }, ok: ['C erreicht das Ende von A nicht', 'Welle C bleibt vor dem Start von B', 'wave C does not go beyond the end of wave A'], no: ['C geht über das Ende von A hinaus', 'C goes beyond the start of B'] }
];
PK.forEach(c => { c.o = { partner: partOf(c.id, c.o.welle), bezug: BEZ[c.id] || PART[c.id] || [], ...c.o }; c.pv = true; }); C.push(...PK);
// je Regel mit mehreren Wellen und je Blickwinkel mindestens 3 richtige Formulierungen
const PERS = {}; PV.forEach(c => { const k = c.id + ' ' + c.o.gewaehlt; PERS[k] = (PERS[k] || 0) + c.ok.length; });
let bad = 0, n = 0; const ids = new Set();
for (const id of Object.keys(PART).concat('DRE-7', 'DRE-8', 'DE-3')) {
  const s = C.find(c => c.id === id), w = s.o.welle, wsAll = [w].concat(partOf(id, w));
  for (const g of wsAll) { const k = id + ' ' + g, ok = (PERS[k] || 0) + C.filter(c => !c.pv && c.id === id && c.o.gewaehlt === g).reduce((a, c) => a + c.ok.length, 0);
    if (ok < 3) { bad++; console.log('ZU WENIG FÜR BLICKWINKEL ' + k + ' (' + ok + ')'); } } }
for (const c of C) {
  ids.add(c.id);
  if (c.pv ? c.ok.length < 3 : (c.ok.length < 5 || c.no.length < 3)) { bad++; console.log('ZU WENIG BEISPIELE ' + c.id + ' ' + c.o.gewaehlt); }
  for (const t of c.ok) { n++; const r = FFT.check(J, c.id, t, c.o); if (!r.ok) { bad++; console.log('NICHT ERKANNT  ' + c.id + ' ' + JSON.stringify(c.o) + ': „' + t + '“ (' + r.why + ')'); } }
  for (const t of c.no) { n++; const r = FFT.check(J, c.id, t, c.o); if (r.ok) { bad++; console.log('FÄLSCHLICH OK  ' + c.id + ' ' + JSON.stringify(c.o) + ': „' + t + '“'); } }
}
// ---- Punkt-Formulierungen aus der Struktur (seit 11.12.2026, Lenny): mit den Wellen des Musters (opts.waves, wie in der App)
const WV = { imp: ['1', '2', '3', '4', '5'], abc: ['A', 'B', 'C'], tri: ['A', 'B', 'C', 'D', 'E'], dz: ['W', 'X', 'Y'], tz: ['W', 'X1', 'Y', 'X2', 'Z'] };
const wavesOf = c => /^s:/.test(c.id) ? null : /^(IMP|W4|DIAG|DL|DB|DE)/.test(c.id) || (c.id === 'DRE-1' && c.o.welle === '2') ? WV.imp : /^(ZZ|FR|FE|FRU)/.test(c.id) ? WV.abc
  : /^DRE-[78]/.test(c.id) ? WV.tri : c.id === 'WX-2b' || c.o.welle === 'X1' ? WV.tz : WV.dz;
// 1) alle bisherigen Fälle auch mit den Wellen des Musters: nichts Richtiges geht verloren, nichts Falsches kommt dazu
for (const c of C) { const w = wavesOf(c); if (!w) continue; const o = { ...c.o, waves: w };
  for (const t of c.ok) { n++; if (!FFT.check(J, c.id, t, o).ok) { bad++; console.log('MIT WELLEN NICHT ERKANNT  ' + c.id + ': „' + t + '“'); } }
  for (const t of c.no) { n++; if (FFT.check(J, c.id, t, o).ok) { bad++; console.log('MIT WELLEN FÄLSCHLICH OK  ' + c.id + ': „' + t + '“'); } } }
// 2) die beiden Meldungen, je ein Beispiel pro Muster und Gegenbeispiele; „neu“ = ohne Ableitung nicht erkannt (Liste für Lenny)
const AB = [
  ['WX-2b', 'tz', { welle: 'X2', partner: ['Y'], gewaehlt: 'X2' }, ['überschreitet den Endpunkt der X1', 'überschreitet hoch der welle x1', 'Die zweite X übersteigt das Hoch der ersten X', 'X2 fällt unter das Tief von X 1', 'The second X runs past the end of the first X', 'X2 exceeds the high of X1'],
    ['X2 unter W', 'X2 bleibt unter dem Ende von X1', 'X2 überschreitet das Ende von W', 'X1 überschreitet den Endpunkt von W']],
  ['WX-2', 'tz', { welle: 'X1', partner: ['W'], gewaehlt: 'X1' }, ['X1 geht über den Anfang von W'], ['X1 bleibt unter dem Start von W']],
  ['WX-2', 'dz', { welle: 'X', partner: ['W'], gewaehlt: 'X' }, ['X korrigiert W vollständig', 'X übersteigt den Beginn von W'], ['X korrigiert W nicht ganz']],
  ['IMP-1', 'imp', { welle: '2', partner: ['1'], gewaehlt: '2' }, ['Welle 2 unterbietet den Beginn von Welle 1'], ['Welle 2 bleibt über dem Start von Welle 1']],
  ['IMP-3', 'imp', { welle: '4', partner: ['1'], gewaehlt: '4', dir: 'auf' }, ['Welle 4 fällt unter den Start von Welle 2', 'Welle 4 unterschreitet den Beginn der zweiten Welle'], ['Welle 4 bleibt über dem Start von Welle 2', 'Welle 4 überschreitet das Ende von Welle 3']],
  ['ZZ-2', 'abc', { welle: 'B', partner: ['A'], gewaehlt: 'B' }, ['B übersteigt den Anfang von A'], ['B bleibt unter dem Anfang von A']],
  ['ZZ-3', 'abc', { welle: 'C', partner: ['A'], gewaehlt: 'C', dir: 'ab' }, ['C fällt nicht unter den Start von B', 'C korrigiert B nicht komplett'], ['C fällt unter den Start von B']],
  ['FR-3', 'abc', { welle: 'C', partner: ['A'], gewaehlt: 'C', dir: 'ab' }, ['Welle C unterschreitet den Beginn von Welle B nicht'], ['Welle C unterschreitet den Beginn von Welle B']],
  ['FE-2', 'abc', { welle: 'B', partner: ['A'], gewaehlt: 'B' }, ['B geht nicht über den Start von A'], ['B geht über den Start von A']],
  ['FRU-3', 'abc', { welle: 'C', partner: ['A'], gewaehlt: 'C', dir: 'ab' }, ['C fällt unter den Start von B', 'C retraced more than 100 % of B'], ['C fällt nicht unter den Start von B']],
  ['DIAG-2', 'imp', { welle: '4', partner: ['1'], gewaehlt: '4', dir: 'auf' }, ['Welle 4 erreicht den Start von Welle 2 nicht'], ['Welle 4 fällt unter den Start von Welle 2']],
  ['DE-9', 'imp', { welle: '4', partner: ['3'], gewaehlt: '4' }, ['Welle 4 fällt unter das Ende von Welle 2', 'Welle 4 korrigiert Welle 3 komplett'], ['Welle 4 bleibt über dem Ende von Welle 2']]];
const NEU = [];
for (const [id, pw, o0, ok, no] of AB) { ids.add(id); const o = { ...o0, partner: o0.partner, bezug: BEZ[id] || PART[id] || [], waves: WV[pw] };
  for (const t of ok) { n++; const r = FFT.check(J, id, t, o); if (!r.ok) { bad++; console.log('ABLEITUNG NICHT ERKANNT  ' + id + ' (' + pw + '): „' + t + '“ (' + r.why + ')'); }
    else if (!FFT.check(J, id, t, { ...o, waves: undefined }).ok) NEU.push(id + ' (' + pw + ', Welle ' + o.gewaehlt + '): „' + t + '“'); }
  for (const t of no) { n++; if (FFT.check(J, id, t, o).ok) { bad++; console.log('ABLEITUNG FÄLSCHLICH OK  ' + id + ' (' + pw + '): „' + t + '“'); } } }
if (process.env.NEU) console.log('Neu abgedeckt (' + NEU.length + '):\n  ' + NEU.join('\n  '));
// ---- Unterteilungsregeln (seit 14.12.2026, Lenny): Dreiteiligkeit und Verwechslung mit Flat bzw. Zigzag, Deutsch und Englisch
const TEIL = [
  ['s:ZZ-1', 'A', ['A ist dreiteilig', 'A hat nur 3 Wellen', 'A ist ein abc', 'das wäre eine Flat', 'das wäre ein Regular Flat', 'A muss ein Impuls sein', 'eher eine Flat als ein Zigzag',
    'A is three-part', 'A only has 3 waves', 'A is an abc', 'that would be a flat', 'that would be a regular flat', 'A must be an impulse', 'A is corrective, so this would be a flat'],
    ['A ist fünfteilig', 'A ist ein Impuls', 'A is an impulse', 'A is five waves']],
  ['s:ZZ-1', 'C', ['C ist dreiteilig', 'C hat nur drei Wellen', 'C muss ein Impuls sein', 'C is only three waves', 'C must be an impulse'], ['C ist fünfteilig']],
  ['s:WC-2', 'C', ['C ist dreiteilig', 'C hat nur 3 Wellen', 'C ist ein abc', 'C muss ein Impuls sein', 'C is three-part', 'C should be an impulse'], ['C ist fünfteilig', 'C is an impulse']],
  ['s:FL-A', 'A', ['A ist fünfteilig', 'A hat 5 Wellen', 'A ist ein Impuls', 'das wäre ein Zigzag', 'eher ein Zigzag als eine Flat', 'A muss dreiteilig sein', 'A is five waves',
    'that would be a zigzag', 'A must be corrective', 'A should be three waves'], ['A ist dreiteilig', 'A ist ein abc', 'A is three-part', 'A ist ein Zigzag']],
  ['s:WB-2', 'B', ['B ist fünfteilig', 'B ist ein Impuls', 'B muss dreiteilig sein', 'B is five waves', 'B must be a correction'], ['B ist dreiteilig']],
  ['s:ZZ-2', 'B', ['B ist fünfteilig', 'B ist ein Impuls', 'B muss dreiteilig sein', 'B is an impulse', 'B should be an abc'], ['B ist dreiteilig']],
  ['s:IMP-4', '3', ['Welle 3 ist dreiteilig', 'Welle 3 hat nur 3 Wellen', 'Welle 3 ist ein abc', 'Welle 3 muss ein Impuls sein', 'wave 3 is only three waves', 'wave 3 is corrective'], ['Welle 3 ist fünfteilig']]];
for (const [id, w, ok, no] of TEIL) { const o = { welle: w, partner: [], gewaehlt: w };
  for (const t of ok) { n++; if (!FFT.check(J, id, t, o).ok) { bad++; console.log('UNTERTEILUNG NICHT ERKANNT  ' + id + ' ' + w + ': „' + t + '“'); } }
  for (const t of no) { n++; if (FFT.check(J, id, t, o).ok) { bad++; console.log('UNTERTEILUNG FÄLSCHLICH OK  ' + id + ' ' + w + ': „' + t + '“'); } } }
// Allgemeine Antworten ohne Inhalt dürfen bei keiner Regel durchgehen
const VAGE = ['falsch', 'keine Ahnung', 'Die Zählung stimmt nicht', 'Welle 3 ist falsch', 'Hier ist ein Fehler in der Welle', 'asdf', 'Die Welle passt nicht', 'Das ist regelwidrig'];
for (const c of C) for (const t of VAGE) { n++; if (FFT.check(J, c.id, t, c.o).ok) { bad++; console.log('VAGE ANTWORT OK  ' + c.id + ': „' + t + '“'); } }
// Jede Regel, die findSub verwenden kann, muss in der Datei stehen (mit „einfach“) und hier getestet sein
const sr = new Set(['W4-3', 'DRE-1', 's:IMP-1', 's:IMP-2', 's:IMP-3', 's:IMP-4', 's:ZZ-1', 's:ZZ-2', 's:FL-A', 's:WB-2', 's:DRE-4', 's:DL-2', 's:DB-2', 's:DE-2', 's:WC-2']);
for (const m of html.matchAll(/viol:\s*\[([^\]]*)\]/g)) for (const x of m[1].matchAll(/'([^']+)'/g)) sr.add(x[1]);
for (const id of sr) {
  if (!J.regeln[id]) { bad++; console.log('FEHLT IN DER DATEI: ' + id); continue; }
  if (!FFT.einfach(J, id)) { bad++; console.log('KEIN TEXT „einfach“: ' + id); }
  if (!ids.has(id)) { bad++; console.log('NICHT GETESTET: ' + id); }
}
console.log((bad ? bad + ' Fehler' : 'Alles in Ordnung') + ' (' + n + ' Formulierungen, ' + ids.size + ' Regeln)');
process.exit(bad ? 1 : 0);
