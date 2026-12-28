# Wave-Checker: Gestaltung

Neu angelegt am 13.11.2026. Der Code verweist an einigen Stellen auf „DESIGN.md Abschnitt 11“; das ist der Abschnitt
„Chart in ‚Wie geht es weiter?‘“ unten.

## Grundlagen
- Farben nur über CSS-Variablen (`--accent`, `--up`, `--dn`, `--mut`, `--line`, `--surface`, `--ink` …), helles und dunkles Design.
- Knöpfe mindestens 40 px hoch (Touch), aktiver Zustand: Hintergrund `--accent`, Schrift weiß, `aria-pressed="true"`.
- Icons: Strich-Icons (SVG, `stroke="currentColor"`, Strichstärke 2, runde Enden), keine Füllflächen, keine Emojis in Bedienelementen.

## Benachrichtigungs-Abzeichen (seit 23.11.2026)
- Kleiner roter Kreis mit weißer Zahl (`.nbdg`), klebt oben rechts am Rang-Symbol in der Kopfzeile (7 px über den Rand; bis 30.11.2026 Insel bzw. Station),
  mindestens 24 × 24 px, Schrift 12 px fett, Ring 2 px in `--surface` gegen den Hintergrund. Ab 10: „9+“.
- Rang-Blatt (seit 07.12.2026): neue Aufstiege oben als Hinweis (`.rknewh`, Fläche `--accent-soft`, Ecken 14 px, Zeile „2 neue Rangaufstiege“ klein,
  darunter fett „Bronze bei Diagonalen · Bronze in „Chart durchzählen““, rechts Knopf „Ansehen“).
- Handy (unter 700 px, seit 07.12.2026): statt des Kreises mit Zahl wird die Medaille im Rang-Symbol rot (Fläche `--notify`, Symbol weiß), ploppt einmal.
- Rot gibt es nur hier: `--notify` = #D93036 (gewünscht war #E5484D, das mit Weiß nur 3,9:1 erreicht; #D93036 hat 4,74:1).
- Beim Erscheinen bzw. wenn die Zahl steigt einmal kurz aufploppen (0,5 s, leicht überschießend), sobald es im Bild ist; danach ruhig.
- Für neue Rangaufstiege (Kapitel und Modi) am Rang-Symbol. Neue Community-Beiträge: roter Punkt am Reiter bzw. Pille „x neu“ (`--notify`).

## Aufstiegs-Ansicht (seit 23.11.2026)
- Eine Karte je neuem Rang, mittig, höchstens 520 px breit: oben klein „Rangaufstieg 1 von 3“ (Großbuchstaben, `--accent-text`),
  Kategorie als Überschrift, großes Medaillen-Icon im Kreis (84 px), das von der alten zur neuen Rangfarbe wechselt und kurz größer
  wird, darunter alter Rang → neuer Rang als Rang-Abzeichen, Balken füllt sich, Satz fett („Gold im Impuls! Nächstes Ziel: Platin“).
- Mehrere Karten: Punkte als Fortschritt, Wischen nach links/rechts oder „Weiter“/„Zurück“; letzte Karte „Alle Ränge ansehen“.
- Danach auf „Meine Ränge“ die neuen Karten kurz hervorgehoben (Rand `--accent`, Ring `--accent-soft`, verblasst in 2,6 s).
- Bewegung reduzieren: keine Animationen, Endzustand sofort; Hervorhebung bleibt als ruhiger Ring.

## Farben der Wellengrößen (seit 26.11.2026, sechs Größen seit 26.11.2026 abends)
Gilt überall, wo Wellengrößen vorkommen („Wie geht es weiter?“, „Eigenen Chart prüfen“): Punkte, Label-Kreise/-Felder und Legende.
Farbe ist nie das einzige Merkmal, die Schreibweise unterscheidet immer mit (übliche Elliott-Notation, `pgTxt`):

| Größe | Schreibweise | Füllung | Schrift | Kontrast | Form |
|---|---|---|---|---|---|
| 1 sehr groß | ① ② … ⑤ · Ⓐ … Ⓔ · Ⓦ Ⓧ Ⓨ Ⓩ (Zeichen im Kreis) | `#1E5EFF` | weiß | 5,1:1 | Kreis r 10 (`.pgc1.wlv1`, `.wt1`) |
| 2 groß | (1) … (5) · (A) … (E) · (W) (X) (Y) (Z) | `#4A7DFF` | `#0B1B3A` (Weiß nur 3,7:1) | 4,6:1 | Feld mit Ecken 6 px (`.wlv2`, `.wt2`) |
| 3 mittel | 1 … 5 · A … E · W X Y Z | `#6F96FF` | `#0B1B3A` | 6,1:1 | Feld (`.wlv3`, `.wt3`), Schrift 12 px |
| 4 klein | ⓘ … ⓥ · ⓐ … ⓔ · ⓦ ⓧ ⓨ ⓩ (Zeichen im Kreis, neu) | `#93B0FF`, Rand `#1E5EFF` | `#0B1B3A` | 8,0:1 | Kreis r 10 (`.pgc1.wlv4`, `.wt4`), Schrift 11 px |
| 5 sehr klein | (i) … (v) · (a) … (e) · (w) (x) (y) (z) | `#B5C9FF`, Rand `#4A7DFF` | `#0B1B3A` | 10,4:1 | Feld (`.wlv5`, `.wt5`), Schrift 11 px |
| 6 kleinste | i … v · a … e · w x y z | `#D4E1FF`, Rand `#4A7DFF` | `#0B1B3A` | 13:1 | Feld (`.wlv6`, `.wt6`), Schrift 11 px |

Korrekturen auf Größe 2 und 3 werden großgeschrieben ((A), A), ab Größe 4 klein und Ziffern römisch. Schrift weiß nur, wo der Kontrast mind. 4,5:1
erreicht (nur Größe 1), sonst `#0B1B3A`. Punkte: `.wpt1`–`.wpt6` in derselben Füllung (4–6 mit Rand `#1E5EFF`). Fehler bleiben rot (`--dn`), ohne
Farbfeld. Gleich im hellen und dunklen Design. Die sechs Füllungen laufen gleichmäßig von `#1E5EFF` nach `#D4E1FF` (Stufe 2 bleibt `#4A7DFF`, damit
dunkle Schrift 4,5:1 erreicht; eine rein gleichmäßige Stufe 2 schafft weder Weiß noch Dunkel).
Legende (`details.pglg`): kompakt „① sehr groß · (1) groß · 1 mittel · ⓘ klein · (i) sehr klein · i kleinste“ mit Farbfeldern `.wlg1`–`.wlg6`
(1 und 4 rund; je Eintrag `.pglgi`, umbricht nur zwischen Einträgen); am Handy (unter 600 px) eingeklappt, Tipp auf „Wellengrößen“ klappt auf, auf iPad/PC offen.
„Fehler finden“: Hauptwellen 1, A (wie Größe 3), Subwellen (i), (a) (Schreibweise wie Größe 5, dort fest im Text, ohne Farbfeld).
„Subwellen zählen“ (seit 02.12.2026, Lenny): Hauptwellen unverändert (Text in `--text`, Handy 14 px, PC 11 px, die laufende Zählung 20 px fett).
Subwellen ohne Klammern (i ii iii iv v bzw. a b c) als Plakette in Größe 2: Fläche `#4A7DFF` (`.wlv2`, Ecken 4 px), Schrift `#0B1B3A` fett, 12 px am
Handy bzw. 10 px am PC (immer kleiner als die Hauptwellen), Punkte der Subwellen ebenfalls `#4A7DFF` (`.wpt2`). Labels überlappen nie: Hauptwellen
stehen fest, eine Plakette rückt in ihrer Richtung weiter nach außen, dann schräg oder waagerecht daneben, immer ganz in der Chartfläche.
Labels von Punkten außerhalb der Ansicht werden nicht gezeichnet.
Seit 03.12.2026: Gemeinsame Pivots (Subwellen- und Hauptwellen-Label am selben Punkt) stehen untereinander, Plakette innen, Hauptlabel außen
(Tief darunter, Hoch darüber; `labStack` wie in „Wie geht es weiter?“). Nach „Prüfen“ richtig: nur die eigenen Labels, 2,2 s grün umrandet (`.okr`,
`--ok`, 2,5 px). Musterlösung nur nach einem Fehlversuch über den Schalter „Musterlösung zeigen“ (Stil der Mitteilungs-Schalter `.pssw`): Plakette ohne
Füllung, Rand `--muted` gestrichelt 4/3, Schrift `--muted` (`.wsol`, `.wsolt`), Punkt als gestrichelter Kreis (`.wsolp`); nie wie die eigene Zählung.

### Leiste „Größer · Kleiner · Löschen“ am Chart (seit 26.11.2026 abends)
- Erscheint im Werkzeug Auswählen, sobald ein Punkt bzw. eine Zählung gewählt ist, als kleine schwebende Leiste direkt am gewählten Label
  (Fläche `--surface`, Rand `--line`, Ecken 12 px, Schatten; Knöpfe 30 px hoch, Löschen als Mülleimer in `--dn`). Sie steht über, unter oder neben dem
  Label, wo sie am wenigsten andere Labels verdeckt, nie auf dem gewählten Label oder einem Punkt, immer in der Zeichenfläche, und wandert beim
  Verschieben und Zoomen mit (`foreignObject` im SVG, `frSelBar`).
- Ein Tipp auf Größer/Kleiner ändert die ganze Zählung samt Unterteilungen um eine Stufe, die Labels stellen sich sofort um; gesperrt an den Grenzen
  (Größe 1, feinste Unterteilung schon Größe 6, einzige größte Zählung). In der Karte unter dem Chart stehen sie nicht mehr.
Tests: `tests/wellengroessen.js` (Schreibweise, Farben, Kontrast, Legende), `tests/unterteilung-muster.js`, `tests/bild-blasser.js` (Kontrast gegen
die Füllung des Labels).

## Chart-Bildschirme: nichts springt (seit 26.11.2026)
- Beim Punktsetzen bleibt der Chart an seiner Stelle im Bild, die Seite scrollt nicht. Text und Knöpfe über dem Chart reservieren die Höhe ihres
  längsten Zustands; Knöpfe, die gerade nicht gebraucht werden, sind ausgegraut statt entfernt (z. B. Zählweise in „Wie geht es weiter?“ Leicht).
  Wird es darüber kürzer, bleibt eine Lücke, nie rückt der Chart nach oben.
- Am Handy/iPad ist die Seite mindestens die große Fensterhöhe plus 120 px lang (Safari-Adressleiste), Höhen nie nur in vh (svh/lvh/dvh dazu).

## Spielen ohne Scrollen am Handy (seit 17.12.2026, Lenny)
- Chart und das aktuelle Aktionsfeld (Zählweise, Musterfrage, Schritt-Kasten, Antworten, Ergebnis) sind zusammen sichtbar. Wechselt der Schritt, scrollt die
  Seite sanft so weit, dass beides ins Bild passt (passt es nicht, das Feld ganz und den Chart so weit wie möglich). Nie gegen den Nutzer: hat er in den letzten
  2,5 s selbst gescrollt, passiert nichts. Reduzierte Bewegung: springen statt gleiten. Nach dem Prüfen kommt das Ergebnis ins Bild, ohne leeren Platz darunter.
- Kein Hinweis-Kasten im Chart (seit 18.12.2026, Lenny): Die Anweisung über dem Chart ist vollständig („Wähle zuerst die Zählweise und tippe dann auf die
  Wendepunkte.“). Zwischen Anweisung und Chart der normale Abstand (10 px), kein reservierter Leerraum; die Plakette „Nächster Punkt“ macht ihre Zeile nicht höher.
  Labels im Chart liegen immer über Punkten und Markern.
- Am Handy mit niedrigem Bildschirm (große Fensterhöhe unter 760 px) ist der kleine Chart 340 statt 420 hoch; Zählweise-Knöpfe in „Muster erkennen“ kompakter (40 px).
- Auf dem Chart: senkrecht wischen scrollt die Seite, waagerecht bleibt für den Modus (Chart verschieben bzw. Punkt ziehen), kurzer Tipp setzt Punkte, ein
  gegriffener Punkt und zwei Finger gehören ganz dem Chart. „Eigenen Chart prüfen“ bleibt wie bisher (ein Finger verschiebt in alle Richtungen).
- Ergebnis „Muster erkennen – Schwer“: „✓ Muster richtig bestimmt: Zigzag“ bzw. „Deine Zählung passt zu Expanded Flat, generiert wurde Running Flat.“ in der
  Ergebnis-Box, kein eigenes Feld „Generiert wurde“ (im Marathon nur bei falscher Antwort, klein in der Ergebnis-Leiste; der Satz „Deine Zählung passt zu …“ steht dort in „Kurze Erklärung“).

## 11. Chart in „Wie geht es weiter?“
- Groß, länger als der Bildschirm, seitlich verschiebbar, zoombar (zwei Finger, Strg+Mausrad, −/+).
- Zeitachse wie bei TradingView: Mausrad streckt/staucht nur die Zeit, Ziehen an der Zeitachse ebenso (Mauszeiger `ew-resize`),
  Doppelklick/Doppeltipp auf die Zeitachse setzt die Breite zurück.
- Oben links: Zeiteinheiten W, D, 4h, 1h (`.pgtf`, klein: 34 × 30 px, Schrift 0,76 rem). Oben rechts: Zoom (`.pgzm`).
- Graue Zukunftszone rechts der gestrichelten Grenzlinie, Text „Ab hier: deine Prognose“.
- Beschriftung: groß ① im Kreis, mittel (1), klein 1 (kleiner, gedämpft). Kein Label für den Start einer Zählung.
  Gemeinsame Pivots: kleinste Welle innen am Punkt, größte außen.
- Gewähltes Label (Schwer, Auswählen, seit 14.11.2026): großes Label mit blauem Kreisrand (`--accent`, 2,6 px), mittleres und
  kleines mit blau hinterlegtem, abgerundetem Feld (Füllung 14 %, Rand 1,6 px). Am gemeinsamen Pivot ist immer nur ein Label gewählt.
- Label-Leiste (Schwer): Während eine Zählung läuft, ist nur das nächste Label aktiv, alle anderen Knöpfe sind gesperrt (nur Anzeige).

### Werkzeugleiste (Schwer, seit 13.11.2026)
- Position: links im Chart, senkrecht unter den Zeiteinheiten (`.pgtool`, 8 px vom Rand, 44 px von oben), Abstand 4 px.
- Zwei Knöpfe, je 34 × 30 px (seit 13.11.2026 kleiner, wie die Zeiteinheiten), Strich-Icon 15 px:
  1. **Zeichnen**: Fadenkreuz (vier Striche mit Lücke in der Mitte). Mauszeiger im Chart: `crosshair`.
  2. **Auswählen**: Pfeil (Umriss). Mauszeiger: `default`, über einem Punkt `move`.
- Aktives Werkzeug blau hervorgehoben (wie aktive Zeiteinheit). Tooltip mit Tastenkürzel: „Zeichnen (C)“, „Auswählen (V)“.
- Seit 27.11.2026 nach einem Trenner (`.pgtsep`, 1 px `--line`) zwei weitere Knöpfe gleicher Größe: **Rückgängig** (Pfeil nach links mit Bogen) und
  **Wiederherstellen** (gespiegelt), Tooltip „Rückgängig (Strg+Z)“ bzw. „Wiederherstellen (Strg+Y)“ (Mac: ⌘). Ohne Schritt ausgegraut (`disabled`).
  Nur im Bild („Eigenen Chart prüfen“), dort steht die Leiste waagerecht im Streifen über dem Bild, der Trenner senkrecht. In „Wie geht es weiter?“
  Schwer liegt die Leiste auf dem Chart; dort stehen Rückgängig/Wiederherstellen in der Leiste unten neben dem Mülleimer (48 px breit, Icon 20 px),
  sonst verdeckten sie Labels am linken Rand.
- Nur im Schwer-Modus und nur, solange noch nicht geprüft wurde.
- Erster Besuch: ein Satz Hinweis über dem Chart mit „OK“-Knopf (`.pgmh`), danach nie wieder.

## Eigenen Chart prüfen (seit 20.11.2026)
- Aushängeschild der Startseite (seit 30.11.2026, siehe „Startseite“): PC dunkle Insel unten links, Handy große Karte; Icon Rahmen mit Kurs (`ICON.scan`).
- Hochladen: große Ablagefläche (`.ocdrop`, gestrichelter Rand `--line`, beim Darüberziehen `--accent`), darunter klein
  „Das Bild bleibt auf deinem Gerät“ und der Hinweistext (13 px, `--muted`).
- Zuschneiden: Bild auf Fläche wie der Chart, außerhalb des Rahmens Navy 55 % abgedunkelt, Rahmen 2 px `--accent`, weiße Eck-Griffe.
- Zählen: wie Schwer, aber Werkzeuge waagerecht links und Zoom rechts in einem 54 px hohen Streifen über dem Bild (nichts verdeckt
  das Bild); rechts in der Zoom-Gruppe zuerst der Knopf „Ansicht zurücksetzen“ (Pfeil im Kreis, 18 px). Unter dem Bild ein 26 px hoher
  Streifen mit Trennlinie `--line` und dem Hinweis „↔ Zeitachse ziehen“ (11 px, `--muted`, Mauszeiger ew-resize). Das Bild füllt in der
  Startansicht die ganze Chartfläche (seit 25.11.2026, kein Rand, kein leerer Raum) und lässt sich wie ein Chart strecken bzw. zoomen, aber nie
  kleiner als die Fläche und nie über seine Kanten hinaus verschieben; darüber eine weiße Fläche (Regler „Bild blasser“ unter dem Chart, 0–100 % mit Prozentanzeige, Start 25 %),
  das Bild wird stufenlos blasser zu Weiß hin. Bei 100 % ist das Bild ausgeblendet: Chartfläche #FFFFFF auch im dunklen Design, darin die Farben
  des hellen Designs (`.ocw`), der erkannte bzw. nachgezeichnete Verlauf wird eingeblendet; das Export-Bild übernimmt die Einstellung. Text-Labels mit Hintergrund (`.pglbg`: `--surface` 92 %, Rand `--line`, Ecken 6 px),
  große Labels wie immer im Kreis.
- Hochladen: unter dem Knopf der Tipp zum Ausblenden der Zeichnungen (`.octip`, `--muted`). Zuschneiden: Vorschlag als vorgewählter blauer Rahmen,
  Text „Der Rahmen ist ein Vorschlag …“. Zählen: Hinweis „Viele Zeichnungen im Bild, die Erkennung ist unsicher“ als Kasten `.ocq` (`--warn-bg`,
  `--warn-text`, Warn-Icon 18 px, Ecken 12 px) über dem Hinweistext. Unter gesperrtem „Prüfen“ immer der konkrete Grund (`.pghint`, `#pgwhy`).
- Erkannter bzw. nachgezeichneter Kursverlauf (seit 24.11.2026 als Kerzen, vorher Zickzack-Linie aus Hoch und Tief): Kerzen in `--accent`,
  Docht 1,2 px, steigend gefüllt (`.occu`), fallend als Umriss ohne Füllung (`.occd`, 1,2 px). Seit 26.11.2026 jede erkannte Kerze 1:1 (Körper so breit wie im Original, Docht an seiner Spalte; Zoom ändert nur Breite und Abstand, nie die Anzahl). Rückfall und Nachgezeichnetes: Breite der Kerze 70 % ihres Abstands, feste Spalten je Kerze aus der Startansicht; in der
  Start-Ansicht etwa so breit wie im Original, mindestens 2 Bildschirmpixel. Nur beim Zählen
  (bei „Bild blasser“ 100 % immer, auch im Ergebnis und im Export).
  Darunter eine Zeile: Kästchen „Erkannten Verlauf zeigen“, Knopf „Verlauf nachzeichnen“ (aktiv blau hinterlegt, Text dann „Nachzeichnen
  beenden“), nach dem Nachzeichnen „Erkannten Verlauf wiederherstellen“. Der laufende Strich ist grün (`--ok`, 2,4 px, runde Enden).
  Unsichere Stellen der Kerzensuche (seit 25.11.2026, `.ocun`): über die ganze Bildhöhe `--warn-text` mit 20 % Deckkraft, unten ein Streifen
  6 px mit 85 %, mindestens 6 px breit; nur beim Zählen, nie im Export; nachgezeichnete Spalten gelten als geklärt. Darunter der Satz
  „Erkennung zu … % sicher.“ (`.ocqs`, `--muted`), bei unsicheren Stellen mit einem 14-px-Farbfeld davor und „Orange markierte Stellen: Prüf dort
  den Verlauf und zeichne ihn bei Bedarf nach.“
- Regelverstoß in einer selbst gezählten Unterteilung (seit 26.11.2026): die Welle über die ganze Höhe in `--bad` mit 10 % Deckkraft (`.pgeb`), alle
  Punkte der Unterteilung mit Fehlerring. Warnsignale aus automatisch gefundenen Teilwellen tragen „Automatisch erkannt, kein Regelverstoß“.
- Warnsignal zur Unterteilung: gefundene Wendepunkte als gestrichelte Linie in `--warn-text` (1,8 px, Strich 5/4) mit kleinen Kreisen
  (Füllung `--surface`), nur im Ergebnis.
  Die betroffene Welle ist im Chart orange hinterlegt (`--warn-text`, 10 % Deckkraft, `.pgwb`). Der Hinweis ist antippbar (Rand beim Darüberfahren
  `--warn-text`); Antippen scrollt zum Chart, holt die Welle ins Bild und lässt die Fläche viermal kurz aufleuchten (bis 40 %; bei reduzierter
  Bewegung einmal 32 % ohne Blinken).
- Ergebnis-Überschrift: Regelverstoß rot (`.bad`, ✗), Warnsignal zur Unterteilung orange (`.ocwarn`: `--warn-text`, fett, Warn-Icon Dreieck mit
  Ausrufezeichen als Strich-Icon 22 px) „Prüfe die Subwellen“ mit einem Satz darunter, sonst grün (`.ok`, ✓). Im Export-Bild ebenso (orange mit „!“).
- Reihenfolge der Hinweise: Regel → Warnsignal Unterteilung → andere Warnsignale → Faustregeln.
- Ergebnis: Befunde als `.rnote` mit Abzeichen (Regel, Warnsignal, Faustregel). Leiste unten: „Als Bild speichern“ (Hauptknopf),
  „Teilen“ (nur Handy/iPad), „Zählung ändern“, „Neues Bild“.
- Bild-Export (PNG, 2- bis 3-fach): Bild mit Labels und Linien, darunter Trennlinie, Fazit fett in `--ok` bzw. `--bad` mit ✓/✗,
  bis 6 Zeilen Details (14 px), Hinweis 11 px `--muted`, rechts unten „Wave Checker“ (12 px fett, `--accent-text`).
- Seit 30.11.2026 im Ergebnis zusätzlich „In Community teilen“ (nur solange die Community über `?community=1` läuft).
- **Markierungen im Chart (seit 20.12.2026, Lenny):** Fähnchen statt Kreisen (Kreise sind Wellen-Labels): abgerundetes Rechteck 30 × 20 px mit kleiner Spitze
  nach unten, weißer Rand, Text „!1“ 12 px fett in der Schriftfarbe des Befunds, Füllung in der Farbe der Liste. Alle in einer Reihe am oberen Rand der Chartfläche,
  je über der Stelle, bei Überlappung seitlich auseinander (gleiche Höhe). Dünne gestrichelte Linie (1,25 px, „4 3“) in der Linienfarbe des Befunds senkrecht zur Welle;
  die Welle bleibt hinterlegt. Gewählt: Ring um das Fähnchen, Linie 2 px. Gilt auch im Bild zum Teilen.
- **Unsichere Erkennung:** neutraler Kasten `.ochint` (gestrichelter Rand, `--chip`), kein Warnsignal, keine Nummer, Knopf „Nachzeichnen“ mit Akzentfarbe.
- **Leiste nach dem Prüfen:** eine Zeile mit höchstens 3 Knöpfen (Handy: Schrift 0,95 rem, Rand 12 px): „Speichern ▾“ (primär), „Teilen ▾“, „Zählung ändern“ (unter 500 px „Ändern“).
  Auswahl als Karte über dem Knopf (`.ocpop`, Radius 16, Schatten, Einträge 46 px hoch). „Neues Bild“ unter dem Ergebnis, nur bei ungespeichertem Chart.
- **Kurzes Ergebnis (seit 20.12.2026, Lenny; ersetzt Überschrift, Hinweise und Reihenfolge oben):** oben eine Zeile `.ocsum` („✓ Keine Regel verletzt · 2 Warnsignale“
  bzw. „✗ 1 Regelverstoß · 1 Warnsignal“, ✓ in `--ok`, ✗ und Verstöße in `--bad`, Warnsignale in `--warn-text`), darunter nur Regelverstöße und Warnsignale als
  nummerierte Liste `.ocfl` (je `li.ocf` mit Kreis `.ocfn` 24 px in der Farbe des Befunds, fett der Ort „Welle 3, innen“ bzw. die Zählung, dann ein kurzer Satz,
  bei automatisch gefundenen Teilwellen klein „Automatisch erkannt“, darunter „Warum? Regel ansehen →“). Farben je Befund: Regelverstöße kräftige Rottöne
  (#C62828, #8E1B3A, #AD1457, #B23A12, Schrift weiß), Warnsignale Orange/Gelb (#E67700, #E0B000, #A85A00, #F59E42, Schrift dunkel); Farbe nie allein, immer mit Nummer.
  Im Chart dieselbe Nummer (Kreis 20 px, weißer Rand) über der Welle oben bzw. am Punkt, die Welle in der Farbe mit 12 % Deckkraft hinterlegt, Fehlerpunkte in der Farbe
  umrandet. Tipp auf einen Eintrag: Welle kräftiger (26 %), Ring um die Nummer, Chart ins Bild, kurzes Aufleuchten; Tipp auf Nummer oder Welle im Chart: Eintrag
  markiert (Rand `--accent`) und ins Bild geholt. Grenzlinien dünn (1 px, Strich 4/4) ohne Text, nur kleines Kürzel (Welle, 10 px) am Anfang, Text als Tooltip und
  beim Antippen als Meldung; Umschalter „Grenzlinien: <Wellengröße> … aus“ (nur eine Größe sichtbar, zuerst die größte). Faustregeln, geprüfte Muster und „Nicht prüfbar
  ohne Welle …“ (Teil-Zählungen) eingeklappt in „Details (Faustregeln)“ (`details.ocdet`). Hinweis „Die App prüft …“ einmal klein am Ende. Export-Bild: dieselbe
  Zusammenfassung und dieselben farbigen Nummern mit kurzem Satz (höchstens 6, „+N weitere“). „Teilen“ immer (Handy Teilen-Menü mit Bild und Kurzfassung, PC Bild
  speichern und Kurzfassung kopieren, Meldung „Text kopiert“).
- Vorschauen geteilter Zählungen (Feed, Galerie, seit 20.12.2026): wie die große Ansicht gezeichnet (Bezugsbreite bis 720 px) und als Ganzes verkleinert; Grenzlinien
  dünn ohne Text, nur die größte Wellengröße.

## Community (seit 30.11.2026, nach dem Prototyp „Community · Prototyp“ auf dem Design-Canvas)
- Einstieg: Insel unten rechts (PC/iPad) bzw. Reiter in der Tab-Leiste (Handy), siehe „Startseite“.
- Kopfzeile wie überall (← Hauptmenü). Darunter links klein „Community“ (`.kick`) bzw. Zurück-Pille („← Chats“, „← # Crypto“; Beitrag verfassen hat eine eigene Leiste, siehe unten),
  rechts nur das Freunde-Symbol (seit 02.12.2026; die Pille „Als Gast · Anmelden“ bzw. „Name · Level 38 · Gold“ entfällt, Konto und Anmelden stehen im
  Rang-Blatt, siehe „Rang-Symbol und Rang-Blatt“).
- Moderation (seit 02.12.2026): Reiter „Meldungen · Gesperrt (2)“ wie die Reiter der Freunde (zwei gleich breite Knöpfe). „Gesperrt“: je Gerät bzw. Konto eine
  weiße Karte mit Name (@Name bzw. „Gerät 1a2b3c4d“, darunter „zuletzt als „Name““), Chip „Konto“/„Gerät“, rechts „seit 2. Dez. 2026“, „Grund: …“ bzw.
  „ohne Grund“ in `--muted`, Knopf „Entsperren“ (Rückfrage). Sperren öffnet ein Blatt „Mitglied sperren?“ mit Feld „Grund (optional, nur für dich sichtbar)“
  und rotem Knopf „Sperren“.
- Profil für den Admin: Namen in Beiträgen, Kommentaren und in der Moderation sind nur für den Admin Knöpfe (unterstrichen in `--line`, Hover `--accent-text`);
  Blatt mit Name, Konto/Gerät, Level, Rang und einem gestrichelt umrandeten Kasten (`--bg`) „Nur für dich als Admin sichtbar“: „Gesperrt seit …“ (rot
  `--badt`, mit Grund), „Früher gesperrt (… bis …)“ als Verlauf bzw. „Nie gesperrt.“, darunter Sperren/Entsperren. Für alle anderen bleibt der Name Text.
- Chat-Liste: Überschrift „Chats“ (Bricolage 800), ein Satz in `--muted`, dann eine weiße Karte (Ecken 20 px) als schlichte Liste wie Discord.
  Je Bereich: oben 2 px Trennlinie in Bereichsfarbe (der erste ohne), Punkt 8 px und Name in Großbuchstaben (12 px fett) in Bereichsfarbe, daneben
  ein kurzer Hinweis in `--muted`. Kanäle als Zeilen 44 px hoch: „#“ in `--muted`, Name; mit Beiträgen fett in `--text`, rechts die Anzahl,
  Schloss-Icon (Strich-Icon 16 px), wo man selbst nicht posten darf. Hover bzw. Tippen: `--accent-soft`.
- Bereichsfarben: Elliott-Wellen lernen `--ok` (Text gemischt mit `--text`, `--okt`, Kontrast ≥ 4,5:1), Allgemein `--accent`/`--accent-text`,
  Gold+ `--r3`/`--r3t` (Rangfarbe Gold). Farbe ist nie das einzige Merkmal (Name steht immer dabei).
- Chat: Bereich als `.kick` in Bereichsfarbe, „# Crypto“ als Überschrift, Kasten mit den Rechten („Offen für alle, auch ohne Anmeldung.“).
  Beiträge als Karten (Rand `--line-soft`, Ecken 20 px): Name, Rang-Abzeichen (`.badge r1–r4` mit Medaille wie bei „Meine Ränge“, Gäste „Gast“
  grau), Zeit („vor 2 Std.“), Bild (bis 220 px hoch, Ecken 14 px), Titel (Bricolage 17 px), bei reinen Texten ein Auszug, Prüf-Abzeichen und
  Anzahl Kommentare. Unten fest die Leiste (`.dock`) mit dem Hauptknopf „+ Chart teilen“ („+ Frage stellen“ in Fragen & Antworten,
  „Anmelden, um hier zu posten“ für Gäste in Gold+, „Posten ab Gold (Level 35)“ bei zu niedrigem Rang).
- Prüf-Abzeichen (`.cmchk`, Pille 12 px fett): „✓ Regelkonform geprüft“ grün getönt, „Subwellen prüfen“ mit Warn-Icon in `--warn-bg`/`--warn-text`,
  „✗ Verstößt gegen eine Regel“ rot getönt, „Ausgeblendet, wird geprüft“ in Warnfarben. Im Beitrag ein Kasten mit Abzeichen, Prüftext und dem
  Hinweis „… nach dem Regelwerk geprüft, keine Kursprognose oder Anlageempfehlung.“
- Bilder in Chats (seit 07.12.2026): im Privatchat ganz und im Seitenverhältnis, höchstens 360 px hoch (bzw. halbe Fensterhöhe) und 320 px breit, kleine Bilder
  in Originalgröße, Blase so breit wie das Bild. Antippen (auch im Beitrag) = Vollbild `bvOpen`: Fläche `rgba(11,27,58,.96)`, Bild eingepasst (höchstens 2 ×),
  oben rechts Knöpfe − + „Einpassen“ „Schließen ✕“ (44 px, `--surface`); zwei Finger, Mausrad, Doppeltipp zoomen, Verschieben bis zur Bildkante, Tipp daneben
  oder Esc schließt.
- Beitrag: Name, Abzeichen, Zeit; Titel 1,4 rem; Bild in voller Breite (weißer Grund, antippen vergrößert, Hinweis 11 px); Text; Aktionen als
  Textknöpfe: „↑ Upranken“ (Pille mit Rand, `--accent-text`, nur wenn möglich), „Löschen“ (`--bad`), „Melden“ (`--muted`). Kommentare als
  eigene Karten (Ecken 16 px), Überschrift „3 Kommentare“ klein in Großbuchstaben. Das Schreibfeld steht als Karte unter den Kommentaren
  (nicht fest am unteren Rand wie im Prototyp, damit die Bildschirmtastatur am Handy nichts verdeckt).
- Beitrag verfassen (seit 01.12.2026, Vorbild X/Discord, `.cmcw`): eigene schlanke Ansicht ohne Kopfzeile und ohne Tab-Leiste.
  Oben eine Leiste (unten 1 px `--line-soft`): links ✕ (44 px rund, ohne Rand), Mitte „Neuer Beitrag“ (Bricolage 700 17 px), rechts blaue
  Pille „Posten“ (gesperrt, solange der Titel leer ist; beim Senden „Sendet …“). Darunter klein: Name (Gäste: runde Eingabe „Dein Name“) und
  Rang-Abzeichen bzw. „Gast“, daneben die Chat-Pille „→ in Allgemein · # Crypto ▾“ (`--chip`, Chat fett). Antippen öffnet eine kompakte Liste
  (Karte mit Schatten, Bereiche als kleine Überschrift in Bereichsfarbe, Zeilen 44 px, aktueller Chat `--accent-soft` mit ✓, Chats ohne Postrecht
  in `--muted` mit Schloss, nicht wählbar). Vorausgewählt ist der Chat, aus dem man kommt.
  Dann Titel ohne Rahmen (Bricolage 700 20 px, Linie darunter, beim Tippen `--accent`) und Text ohne Rahmen („Beschreib deine Zählung oder Frage …“,
  wächst mit bis zur halben Fensterhöhe). Anhang als Vorschau darunter (Ecken 14 px, bis 240 px hoch, ✕ 36 px rund Navy 72 % oben rechts,
  bei der Zählung das Prüf-Abzeichen unten links). Werkzeugleiste (oben 1 px `--line-soft`): Icon-Knöpfe „Bild“ und „Geprüfte Zählung“
  (`--accent-text`, 44 px hoch, ohne Rand, gewählt `--accent-soft`). Ohne Anhang = Textbeitrag. Ganz unten eine Zeile 12 px „Es gelten die
  Community-Regeln und die Datenschutzerklärung.“ (Links). Abbrechen mit Eingaben: Blatt „Beitrag verwerfen?“ mit „Weiter schreiben“ und
  „Verwerfen“ (rot); Esc schließt erst die Liste bzw. das Blatt.
  Handy (unter 700 px): füllt den Bildschirm, folgt dem sichtbaren Bereich (`visualViewport`, `--cvt`/`--cvh`), nur der Inhalt scrollt, so bleibt
  „Posten“ bei offener Tastatur oben. PC/iPad: zentriertes Fenster bis 640 px (`--surface`, Ecken 20 px, Schatten) auf `--bg`. Felder 16 px Schrift.
- Blätter von unten (Anmelden/Konto, Melden): Navy 45 % über der Seite, weiße Fläche mit Ecken 24 px oben, höchstens 560 px breit; Gründe als
  große Auswahlknöpfe (48 px), „Melden“ rot gefüllt (`--bad`). Fehler und Hinweise als Kasten in Warnfarben (`.cmerr`), Erfolg grün getönt (`.cmok`).
- Moderation: je Inhalt eine Karte mit Art, Chat, Text/Bild, Gründen als Chips (Warnfarben, „Spam oder Werbung · 2“), Notizen, Autor mit
  Abzeichen und Gerät/Konto, Knöpfe Freigeben, Löschen (rot), Gerät bzw. Konto sperren, Rang zurücksetzen, Ansehen.
- Meldungen (`#toast`) stehen in der Community und in allen Bildschirmen mit Leiste unten (`.dock`, z. B. Quiz) über der Leiste und lassen Tipps durch.

## Freunde und Privatchats (seit 01.12.2026, nach der Vorlage „Freunde“ auf dem Design-Canvas)
- Freunde-Symbol oben rechts in der Community (seit 02.12.2026 zwei Oberkörper als Strich-Icon statt Sprechblase, `aria-label` und Tooltip „Freunde“):
  runder Knopf 44 px (`--chip`, Strich-Icon 22 px), roter Zähler (`--notify`, weiß 11 px fett,
  Rand 2 px `--bg`, ab 10 „9+“) für offene Anfragen + ungelesene Nachrichten.
- „Freunde“: Zurück-Pille „← Community“, rechts der eigene @Name in `--muted`, Überschrift „Freunde“. Reiter als weiße Leiste mit drei gleich breiten
  Knöpfen (44 px, gewählt blau gefüllt, weiß): „Chats (2)“, „Anfragen (1)“, „Suchen“. Zeilen als weiße Karten (Ecken 16 px, mind. 64 px): Avatar 42 px rund
  mit Anfangsbuchstaben, Rand in Rangfarbe (`--r1`–`--r4`, ohne Rang `--line`), @Name fett, Rang klein in Rang-Textfarbe, darunter letzte Nachricht
  bzw. Hinweis in `--muted`, rechts roter Ungelesen-Zähler. Anfragen mit „Ablehnen“ (weiß, Rand) und „Annehmen“ (blau); darunter „Gesendet“ und „Blockiert“.
  Suche: Feld 48 px „@Name suchen“, Treffer mit „Anfrage senden“/„Annehmen“/„Chat öffnen“ (blau) bzw. „Angefragt“ (weiß, Rand).
- @Name wählen: Karte bis 560 px, klein „EINMALIG“ (bzw. „EINSTELLUNGEN“) in `--accent-text`, Überschrift „Wähle deinen @Namen“, ein Satz, Feld mit festem „@“
  davor, darunter live „✓ @Name ist frei“ (`--okt`) bzw. „✕ Schon vergeben“ (`--badt`), „Speichern“ blau, „Später“ als Textknopf.
- Person+ im Beitrag direkt hinter Name und Abzeichen: Strich-Icon 18 px in `--accent-text`, Tippfläche 40 px rund ohne Rand; Zustände Person+ (anfragen),
  Uhr in `--muted` (angefragt), Sprechblase (Freunde, öffnet den Chat). Bestätigung als Meldung (`#toast`).
- Chat: eigene Ansicht wie „Beitrag verfassen“ (Handy Vollbild über dem sichtbaren Bereich, PC/iPad Fenster bis 640 px, höchstens 80 % der Höhe). Kopf weiß:
  ← (44 px), Avatar 36 px, @Name und Rang, ⋯ öffnet ein Menü (Karte mit Schatten, Zeilen 44 px: „Freundschaft beenden“, „Blockieren“ und „Chat melden“ in
  `--badt`). Fläche `--bg`, oben mittig klein der Hinweis „Dateien werden nach 90 Tagen ohne Aktivität in diesem Chat gelöscht.“ Blasen bis 78 % breit:
  eigene rechts blau mit weißer Schrift (Ecken 18/18/4/18), fremde links weiß mit Rand (18/18/18/4), Uhrzeit 11 px unten rechts. Bilder bis 260 px hoch
  (antippen vergrößert), PDF als Zeile mit Datei-Icon, Name und Größe (unterstrichen, öffnet den Link). Leiste unten weiß: Bild- und Büroklammer-Knopf (44 px rund,
  `--chip`, `--accent-text`), rundes Feld „Nachricht“, blauer Senden-Knopf 44 px. Ohne Freundschaft bzw. blockiert statt der Leiste ein Satz in `--muted`.
- Moderation: „Gemeldete Privatchats“ als Karten wie andere Meldungen, Nachrichten in einem Kasten (`--bg`, bis 340 px hoch, scrollt), Knöpfe „Erledigt“ und
  „@Name sperren“ (rot).

## Emoji-Reaktionen (seit 07.12.2026, Lenny)
- Chips unter Beitrag, Kommentar bzw. Sprechblase: Pille 32 px (Touch 36 px), `--surface` mit Rand `--line-soft`, Emoji 16 px + Zahl fett 14 px; eigene Reaktion
  `--accent-soft` mit Rand `--accent`, Schrift `--accent-text`. Im Privatchat unter der Sprechblase, eigene Nachrichten rechtsbündig.
- PC: runder Smiley-Knopf 32 px (`--muted`, Rand `--line-soft`) erscheint nur beim Darüberfahren bzw. mit Tastaturfokus: oben rechts in Beitrag/Kommentar,
  neben der Sprechblase (links bei eigenen, rechts bei fremden Nachrichten). Handy: kein Knopf, langer Druck (Inhalt dort nicht markierbar).
- Leiste: Pille `--surface`, Rand `--line`, Schatten, 6 Emojis 24 px in 44-px-Feldern, gewähltes `--accent-soft`; über dem Inhalt, sonst darunter, nie aus dem
  Bild; kurzes Aufploppen (nicht bei reduzierter Bewegung). „Wer hat reagiert“: dunkle Blase wie der Toast (`--text` auf `--bg`), Emoji + @Namen.
- Feed: nur Zusammenfassung „🔥 3 👍 1“ in `--muted` in der Meta-Zeile (nicht antippbar).

## Prognosen (seit 05.12.2026, Lenny)
- In „Neuer Beitrag“ unter den Werkzeugen (Trennlinie) ein Schalter wie bei den Mitteilungen (`.pssw`, Fläche `--bg`, Titel fett, ein Satz `--muted`);
  gesperrt (Rohstoffe, Gäste) mit grauem Schalter. Darunter Symbol (Eingabe, Vorschläge als Zeilen mit Symbol fett, Name `--muted`, Markt als Chip;
  gewählt: Fläche `--bg` mit „Ändern“), Richtung als zwei gleich breite Pillen (gewählt blau gefüllt), Ziel/Invalidierung nebeneinander, Frist als Pillen.
  Alle Tippflächen ≥ 44 px.
- Seit 05.12.2026 abends: unter dem Symbol „Aktueller Kurs: **1.374,18 USD** · Stand 11:33 Uhr“; Währung rechts im Feld (`--muted`, fett), darunter
  „+20,0 % zum Kurs“ in `--muted`. Falsches Feld: Rand 2 px `--bad`, Feldname und Satz in `--badt` (fett). Darunter die Skizze „So muss es liegen: …“.
- Kasten im Beitrag: Fläche `--bg`, Rand `--line`, Ecken 16 px; Kicker „PROGNOSE“ in `--accent-text`, Symbol fett, Richtung grün (`--okt`) bzw. rot (`--badt`),
  Status als Pille (offen blau getönt, Ziel erreicht grün, invalidiert rot, abgelaufen/unklar orange wie Warnungen, zurückgezogen grau), vier Werte im Raster
  (Handy zwei Spalten), klein „Meinung des Verfassers, keine Anlageberatung.“. Keine Kurs-Charts. In der Chat-Liste eine kleine Fassung.
- Profil-Blatt: drei Kacheln (Handy untereinander) kurz · mittel · lang mit „7 von 10 · 70 %“ bzw. „Noch zu wenige ausgewertet“, darunter offen/zurückgezogen.

## Meine Charts & Prognosen (seit 05.12.2026 abends, Lenny)
- Startseite: Insel (PC/iPad, dunkel) bzw. Karte (Handy) bleiben hervorgehoben, Titel „Meine Charts & Prognosen“, Untertitel „Chart prüfen, speichern, Prognosen verfolgen“.
- Kicker „MEINE CHARTS & PROGNOSEN“, darunter die Reiter wie im Lernbereich (`.ltabs.mctabs`, Pillen auf `--chip`, aktiv weiß mit `--accent-text`), am Handy
  waagerecht scrollbar statt umbrechend.
- Reiter „Prognosen“: Titel mit Knopf „+ Neue Prognose“ (primär) rechts; Karte „DEINE TREFFERQUOTE“ (Satz „Nur du siehst diese Zahlen.“, drei Kacheln wie im Profil);
  Filter offen · ausgewertet · alle als Pillen (aktiv blau gefüllt, ≥ 40 px). Einträge als Karten: Symbol fett, Richtung grün/rot, Etikett „privat“ (`--chip`) bzw.
  „öffentlich“/„als Beitrag geteilt“ (blau getönt), Status-Pille rechts; Werte im Raster (Handy zwei, ab 700 px vier Spalten), links die Chart-Vorschau (120 bzw. 160 px),
  Notiz auf `--bg`, „Erstellt am …“ klein, Knöpfe Teilen · Löschen (rot) wie in der Galerie.
- Formular „Neue Prognose“ (höchstens 640 px): dieselben Felder wie im Beitrag, darunter Notiz (Textfeld) und der Schalter „Direkt öffentlich teilen“ (`.pssw`), an:
  Chat als zwei Pillen # Aktien · # Crypto. Unten Abbrechen · „Privat speichern“ bzw. „Weiter zum Beitrag“. Angehängter Chart als Zeile mit Bild-Symbol auf `--bg`.
- Nachträglich geteilt: Kicker „PROGNOSE · NACHTRÄGLICH GETEILT“, unter den Werten ein Hinweis auf Warnfläche (`--warn-bg`/`--warn-text`, fett): „Privat erstellt am …,
  veröffentlicht am … · Status beim Veröffentlichen: …. Zählt nicht für die öffentliche Trefferquote.“ Im Privatchat dieselbe Karte (weiße Fläche in der Sprechblase).
- Profil: zusätzliche Kacheln „INKLUSIVE PRIVATER PROGNOSEN“ (Fläche `--chip`, vor der Quote klein „Inklusive privater Prognosen:“), nur wenn der Schalter an ist.
- Rang-Blatt: Schalter „Trefferquote inkl. privater Prognosen im Profil zeigen“ unter „Meine Trefferquote“; gesperrt grau mit „Wieder einschaltbar ab …“.

## Statistik (seit 05.12.2026 nachts, Lenny; nur Admin)
- Community-Ansicht wie die Moderation: Zurück-Pille „← Moderation“, Überschrift „Statistik“ (`.cmh1`), ein Satz in `--muted`. In der Moderation Knopf „Statistik“ mit Strich-Icon Linie.
- Kacheln (`.nstile`, weiße Karten): oben Bezeichnung 13 px fett `--muted`, Zahl Bricolage 800 1,9 rem, darunter „3 angemeldet · 1 Gast“ in `--muted`. Handy 2 Spalten, ab 700 px 4.
- Karten mit Überschrift links und Umschalter rechts (`.nsseg`: zwei Knöpfe ≥ 40 px, aktiv `--accent`/weiß, `aria-pressed`). Nur eine Reihe je Diagramm, also eine Farbe (`--accent`),
  keine Legende; Raster `--line-soft`, Achsenschrift 11 px `--muted`, Linie 2 px, Fadenkreuz gestrichelt mit Punkt (Rand `--surface`) und Kästchen (Datum, Anzahl, davon angemeldet/Gäste).
  Das Diagramm wird in der Breite der Karte gezeichnet (Schrift bleibt am Handy lesbar).
- Balken waagerecht: Name, Balken 14 px auf `--chip` (Ende 4 px rund), Wert rechts (tabellarische Ziffern), Tooltip über `title`. Tabelle „Pro Woche“: Zahlen rechtsbündig,
  Kopf 12,5 px `--muted`, Zeilenlinien `--line-soft`; am Handy scrollt nur die Tabelle waagerecht.
- Runden pro Tag (18.12.2026): Umschalter Tag · Woche · 30 Tage, darunter Zeile „Datum“ mit `input type=date` (≥ 40 px, Rand `--line`) und „Heute“ (nur wenn nicht heute),
  Satz „am Fr., 18. Dez. · 6 Runden“ in `--muted`. Tabelle „Letzte 14 Tage“: neuester Tag oben, Spalte „Runden“ mit kleinem Balken (höchstens 48 px, `--accent`) vor der Zahl,
  gewählter Tag `--accent-soft` hinterlegt; am Handy scrollt nur die Tabelle. Schalter „Dieses Gerät nicht zählen“ (`.pssw` in eigener Karte) ganz oben, darunter klein der Satz zum Aufräumen.
- „Marathon diese Woche“ (11.12.2026): gleiche Tabelle, Zeilen = Zähler, Spalten Gäste · Angemeldet, „–“ wo es nichts gibt; Vorwochen je Woche zwei Zeilen
  (KW über beide, „Gäste“/„Angemeldet“ 13 px `--muted`, Trennlinie nach jeder Woche `--line`).
- „Herkunft“ (24.12.2026): je Link ein Block (`.nsvl`) mit Name fett, Adresse 12,5 px `--muted` darunter und Pille „Link kopieren“ (≥ 40 px) rechts, dann Tabelle
  Tag · 7 Tage · 30 Tage mit Besuche, mit Runde, Anteil („–“ ohne Besuche); passt am Handy ohne Scrollen. Kachel „Gerade online“: „nutzen die Seite gerade“.

## Rechtliches (seit 30.11.2026)
- Impressum, Datenschutzerklärung, Community-Regeln als eine Karte (`.card.recht`, höchstens 760 px breit): oben „← Zurück“, Titel `h1`
  (Bricolage), Abschnitte `h2` Bricolage 700 1,05 rem (Datenschutz nummeriert), Fließtext wie überall, Links `--accent-text` unterstrichen.
  Darunter der Fußbereich mit den jeweils anderen Seiten.
- Fußbereich (`.rfuss`): klein (0,85 rem), mittig, Links in `--muted` unterstrichen (Hover `--accent-text`), je 44 px hoch für Touch; unter allen
  anderen Inhalten der Startseite, am Ende des Lernbereichs und der Chat-Liste. Hinweise in der Community als `.cmsmall` mit Links im Satz.

## Erster Besuch (seit 20.12.2026, Lenny; Vorlage „Erster Besuch · Einstufung (klickbar)“, project/Einstieg.dc.html)
- Alle drei Ansichten (Frage, Karte nach der ersten Runde, reduzierte Startseite) über dem blassen Hintergrund-Chart der Startseite (`.hbg`), Spalte höchstens 680 px.
- Frage: Überschrift Bricolage 800 28 px (PC 34), Satz 14 px `--muted`. Vier Karten `.einl` (weiß, Rand 1,5 px `--line`, Radius 18, mind. 64 px hoch): Buchstabe im Quadrat
  40 px (Radius 12, `--accent-soft`, `--accent-text`), Titel 16 px fett, „Start: …“ 12 px `--muted`, Pfeil →. Darunter „Erst mal umschauen“ als unterstrichener Link (44 px).
- Karte nach der ersten Runde: weiße Karte mit grünem Haken im Kreis, „Stark, erste Runde geschafft!“ 22 px, Punkte in `--accent-text`, Konto-Hinweis; Überschrift
  „So geht es für dich weiter“ (12 px, Versalien, `--muted`), zwei Knöpfe wie die Karten, der erste blau gefüllt (`.einn.on`), darunter „Zur Startseite“.
- Reduzierte Startseite: blaue Karte „Für dich · <Stufe>“ (Verlauf wie der blaue Kasten, Radius 20, Titel 22 px, weißer Knopf „Los geht's“ 44 px, Radius 12), weiße Karte
  „Oder probier“ (Rand 1,5 px `--line`, blasse Welle rechts unten, Knopf „Spielen“ blau umrandet), drei Kacheln (72 px, Radius 16), ab dem 2. Besuch Community-Karte
  gestrichelt `--accent` „Neu für dich“, „Alle Bereiche anzeigen“ (44 px, Rand `--line`, durchsichtig). Hover: Fläche `--surface-hover`, Schrift bleibt (nicht blau gefüllt).

## Testmodus-Balken (seit 21.12.2026, Lenny)
- Nur im Admin-Testmodus: Balken `.tmbar` fest ganz oben, 36 px (`--tmh`) plus Safe-Area, Farben umgekehrt (`--text` als Fläche, `--bg` als Schrift), damit er in Hell und Dunkel auffällt.
  Mittig „Testmodus · wird nicht gezählt“ und „Beenden“ (Rand, Tippfläche 44 px). Die Seite und alle Vollbild-Ansichten beginnen darunter.

## Startseite (neu seit 30.11.2026, Vorlagen „StartC“ und „DesktopNeu“ auf dem Design-Canvas)
- Handy (unter 700 px): „Hallo! Was steht heute an?“ (Bricolage 800, 28 px); Tagesaufgabe als blaue Zeile (Ecken 16 px, „Tagesaufgabe #40“ 11 px
  Großbuchstaben, „Ein Chart. Drei Versuche.“, weißer Knopf „Lösen“); Karte „Eigenen Chart prüfen“ (Rand 2 px `--accent`, Ecken 22 px, blaues Icon-Feld
  40 px, Mini-Vorschau 70 px mit Kurslinie und Pille „✓ Regelkonform“); „NEU IN DER COMMUNITY“ (12 px Großbuchstaben `--muted`) mit Karte des neuesten
  Beitrags (Name, Rang in Rangfarbe, „# Kanal“, Titel Bricolage 15 px); darunter „Einführung erneut ansehen“ und der Fußbereich.
- PC/iPad: Inseln an den Rändern wie bisher (`.isl`, Hintergrund-Chart), aber nur noch vier: links „Elliott-Wellen lernen“ („Regelwerk, Beispielcharts und
  Quiz“), rechts „Spielmodi“ mit sechs Etiketten (Pillen `--accent-soft`, 12 px), unten links „Eigenen Chart prüfen“ dunkel (#0B1B3A, Kicker
  „KOSTENLOS · OHNE KI“ #9DB8FF, Knopf „Chart hochladen“ blau, blasse Kurslinie), unten rechts Community (Rand 2 px `--accent`, Icon-Feld 48 px blau,
  Pille „x neu“ in `--notify`, Vorschau des neuesten Beitrags auf `--bg`). Mitte: Kicker „ELLIOTT-WELLEN“ (seit 05.12.2026; vorher „… TRAINIEREN“), Leitsatz „Lies den Markt wie
  ein Profi.“, Tagesaufgabe. Ab 1200 px stehen die unteren Inseln an den Rändern. Seit 05.12.2026 (Lenny, Screenshot MacBook: Fußbereich über der Community-Insel,
  Inseln wirkten abgeschnitten) sind die unteren Inseln rundum geschlossen (Ecken 30 px, 12 px Abstand nach unten), der Fußbereich steht mittig darunter
  und überdeckt nie eine Insel; bei kleinen Fenstern scrollt die Seite. „Fortschritt zurücksetzen“ steht nicht mehr auf der Startseite, sondern ganz
  unten im Rang-Blatt (dezenter Link in `--muted`, Trennlinie, Rückfrage im Blatt mit „Ja, alles zurücksetzen“ rot und „Abbrechen“).
- Fußbereich der Startseite und des Ordners: Impressum · Datenschutz · Feedback (`--accent-text`, unterstrichen, 44 px hoch); am Handy über der Tab-Leiste.

## Tab-Leiste (Handy, seit 30.11.2026)
- Fest unten, weiße Fläche (`--surface`), oben 1 px `--line-soft`, vier gleich breite Reiter Start · Lernen · Spielmodi · Community, je Strich-Icon
  24 px über der Beschriftung (12 px, 700), mindestens 52 px hoch. Aktiv: `--accent-text` und `aria-current="page"`, sonst `--muted`.
- Roter Punkt (10 px, `--notify`, Ring in `--surface`) am Reiter Community bei neuen Beiträgen.
- Nur auf Übersichtsseiten (Start, Lernbereich mit Quiz-Menü, Spielmodi und ihre Auswahlseiten, Chat-Liste und Beitrag); in Spielrunden, im Quiz, bei
  Chats mit Leiste unten und in „Eigenen Chart prüfen“ ausgeblendet, damit die Aktionsleiste unten Platz hat. `main` bekommt dann unten 88 px Abstand.

## Kopfzeile: „← Zurück“ und „← Hauptmenü“ (seit 02.12.2026, Lenny)
- Links in der Kopfzeile „← Zurück“ (eine Ebene höher), daneben „← Hauptmenü“, beide als Pille (`button.pill`, 40 px hoch). Zurück erscheint nur, wenn
  sein Ziel nicht die Startseite ist (sonst nur Hauptmenü) und nie neben „← Zurück zum Regelwerk“.
- Am Handy (unter 700 px) wird Hauptmenü neben Zurück zum Haus-Symbol (`aria-label` „Hauptmenü“), damit die Kopfzeile eine Zeile bleibt.
  Seit 19.12.2026 (Lenny: Haus war zusammengequetscht) sind Haus, Feedback und Hell/Dunkel gleich große runde Knöpfe 44 × 44 px; links schrumpft nichts.
  Reicht der Platz nicht, schrumpft nur das Rang-Symbol: @Name mit „…“, unter rund 32 px ganz weg (Medaille + „Lv 51“ bleiben). Unter 380 px etwas weniger Abstand.
- Sprachumschalter „DE | EN“ (`.sprhd`, seit 27.12.2026, Lenny), nur Einstufungsfrage und Startseite, erstes Element rechts: Pille mit zwei Hälften, Rand `--line`, aktive Sprache
  `--accent` mit weißer Schrift (800), andere `--surface`; keine Flaggen. Je Hälfte 44 px breit, Tippfläche 44 px hoch (sichtbar 40 px, am Handy 44). `role="group"` „Sprache“,
  Knöpfe „Deutsch“/„English“ mit `aria-pressed`. Unter 500 px Breite zeigt das Logo dort nur das Wellen-Symbol.
- Knöpfe in der Leiste unten heißen für „letzten Punkt entfernen“ immer „Rückgängig“, nie „Zurück“ (Verwechslung mit der Navigation).
- Seit 03.12.2026 höchstens zwei Zurück-Knöpfe: „← Hauptmenü“ und ein kontextbezogenes „← <Ziel>“. Hat die Seite selbst eine Zurück-Pille (Klasse `.bk`,
  z. B. „← Chats“), entfällt `#back` in der Kopfzeile.
- Seit 05.12.2026 heißt `#back` mit Ziel Spielmodi-Ordner „← Spielmodi“ (Spielmodi, ihre Vorstufen und Runden); die Pille „← Spielmodi“ unten in den
  Auswahlkarten gibt es nicht mehr. Am Handy daneben wie bisher das Haus-Symbol, eine Zeile.

## Geteilte Zählung in der Community (seit 03.12.2026, Lenny)
- Feed und Beitrag: ganzes Bild, Seitenverhältnis bleibt, nie beschnitten (Feed höchstens 380 px, Beitrag bis 70 % der Fensterhöhe), nur Labels der Größe 1.
- Vollbild `.zlv`: dunkle Fläche, oben Leiste mit −, +, Zurücksetzen, ✕ (je 44 px, Symbole 20 px), kein Bearbeiten. Subwellen erst beim Reinzoomen.
- Prüfergebnis als kompakte Karte: Kopf „✓ Zählung regelkonform“ (grün) / „Subwellen prüfen“ (orange, Warn-Icon) / „✗ Regelverstoß“ (rot), darunter
  je Zählung eine Zeile mit farbigem Punkt (Name fett, Befund normal). Kein zweiter Satz mit derselben Aussage.
- Stapel an gemeinsamen Pivots überall gleich (`labStack`/`labFit`): am Hoch die größte Welle oben außen, am Tief unten außen; am Rand rückt der ganze
  Stapel nach innen, die Reihenfolge bleibt.

## Chart-Galerie „Meine Charts“, Teilen, Gegenzählungen (seit 04.12.2026, Lenny)
- Galerie `.glw`: Kopf wie die Community (Zurück-Pille „← Eigenen Chart prüfen“, Kicker, Titel), darunter „n von 50 gespeichert“; ab 45 ein oranger
  Hinweis mit Warn-Icon (`.ocwarn`), bei 50 rot „Lösche alte Charts, um neue zu speichern.“. Kacheln `.glt` im Raster (ab 260 px je Spalte, Handy eine
  Spalte): Vorschau 200 px hoch mit Labels der Größe 1 (`.zl.zlsm`), Titel fett, Datum grau, Status-Chip (`.cmchk`, „Nicht geprüft“ grau), Knöpfe
  Öffnen (primär) · Teilen · Umbenennen · Löschen (rot), je mindestens 44 px. Meldungen unten lassen Tipps durch.
- Blätter (`.cmsheet.glsheet`) wie die Community-Blätter: Speichern (Titel mit Vorschlag), Umbenennen, Teilen (oben „Als Community-Beitrag“, darunter
  „An einen Freund“ als Liste wie die Chat-Liste mit „Senden“ rechts), Anmelden. Beim Öffnen eines Blatts verschwindet eine Meldung unten (sie lag am
  Handy über den Knöpfen).
- „Speichern“ in der Leiste von „Eigenen Chart prüfen“ als normaler Knopf neben „Prüfen“ bzw. „Als Bild speichern“; bei Gegenzählungen heißt er nach dem
  Prüfen „Gegenzählung posten“, darüber eine graue Zeile „Gegenzählung zu „…“: …“.
- Vorlage: Schalter im Stil der Mitteilungs-Schalter (`.pssw.glsw`) „Zählung von @Name als Vorlage einblenden“, standardmäßig aus. Die Vorlage ist grau
  (`--muted`), gestrichelt, blass (Deckkraft 0,75), Labels ohne Plakette, nicht anklickbar, liegt unter der eigenen Zählung.
- Chat-Karte `.dmb.dmchart` (höchstens 340 px breit): Vorschau, Titel fett, Status-Chip (in eigenen blauen Blasen weiß auf halbtransparent), bei fremden
  Charts darunter „Eigene Zählung erstellen“ über die ganze Breite.
- Beitrag: Reiter `.cmtabs` (Stil der Freunde-Reiter, waagerecht scrollbar) „Original · @Name …“ direkt über dem Chart; die Ergebnis-Karte folgt dem
  Reiter, bei Gegenzählungen darunter „Gegenzählung von @Name“ mit Löschen/Melden. Unter fremden Charts „Eigene Zählung erstellen“ und (primär)
  „Gegenzählung posten“. Vollbild: Titel in der Leiste, bei fremden Zählungen Knopf „Eigene Zählung erstellen“ (am Handy in eigener Zeile).

## Zoom in „Subwellen zählen“ (seit 02.12.2026, Lenny)
- Über dem Chart eine Zeile: links klein der Hinweis (`--muted`, „Wischen verschiebt, zwei Finger zoomen“ bzw. am PC „Ziehen verschiebt, Mausrad
  zoomt“), rechts die Knöpfe wie in „Wie geht es weiter?“: Ansicht zurücksetzen (Symbol, „Welle zeigen“), −, + (44 × 40 px, Ecken 12 px).
- Jeder Subwellen-Schritt zoomt von selbst: die Welle füllt etwa die halbe Breite, daneben etwa die Hälfte des übrigen Charts; der nächste Schritt
  schwenkt zur nächsten Welle. Die Preisachse passt sich dem sichtbaren Teil an.

## Mitteilungen und „Als App installieren“ (seit 02.12.2026, Lenny)
- App-Symbol: Wellen-Logo der Kopfzeile (Zickzack, runde Enden) weiß auf `#1E5EFF`, randlos (iOS und Android runden selbst), maskierbare Fassung mit kleinerer Welle
  in der sicheren Zone; Manifest-Hintergrund `#EAF1FF`, Theme `#1E5EFF`. Status-Symbol (Badge) 96 px weiße Welle auf transparent.
- Hinweis „Mitteilungen bei neuen Nachrichten?“ (`.psask`): weiße Karte (Ecken 16 px, Rand `--line-soft`), links Glocke im getönten Kreis (40 px,
  `--accent-soft`, `--accent-text`), fetter Satz und ein Satz in `--muted`, rechts „Später“ (Textknopf) und „Ja“ (blau), je 44 px. Im Privatchat direkt unter dem Kopf,
  sonst oben in der Ansicht. iPhone ohne Home-Bildschirm: „So geht’s“ statt „Ja“.
- Rang-Blatt, Bereich „Konto“: „MITTEILUNGEN“ (wie „KONTO“) mit Schaltern als Zeilen auf `--bg` (48 px, Ecken 14 px, Text links, Schalter rechts 46 × 28 px: aus = Rand
  2 px `--muted` mit grauem Knopf, an = `--accent` mit weißem Knopf, `role="switch"`), darunter ein Satz in `--muted` und „Alle Mitteilungen aus“ (rot). Ohne Abo ein
  Satz und „Mitteilungen einschalten“ (blau). „Als App installieren“ als Zeile wie „@Name“ mit Knopf „Anleitung“ bzw. „Installieren“.
- Anleitung als Blatt von unten über allem: Überschrift, ein Satz, nummerierte Schritte (Symbole Teilen bzw. Installieren im getönten Kästchen 26 px), „Verstanden“.
- Seit 05.12.2026 fünfter Schalter „Wochenrückblick am Sonntagabend“ (gleiche Zeile, anfangs aus), siehe „Mein Lernstand“.

## Fehler finden: Schritte (seit 15.12.2026, Lenny, Vorlage „Fehler finden · Schritt-Button“)
- Kopf: Kicker „Fehler finden · Schwer“, Chip „Gezählt als …“, ein Satz Aufgabe (600, am Handy .94rem), seit 18.12.2026 mit
  „Tippe auf die Welle (im Chart oder unten) und …“. Beim Tippen ins Feld (Handy) bleibt der Chip kompakt sichtbar, unter dem Feld „Auswerten“ und „Überspringen“. Darunter Chart, dann die Schritte als weiße Karten (Ecken 20 px,
  Rand 2 px `--line-soft`, aktueller Schritt `--accent`): Kopf „**1** · Welche Welle?“ mit Ziffer in `--accent-text`. Wellen-Knöpfe gleich breit in einer Reihe (44 px,
  gewählt `--accent` mit weißer Schrift). Schritt 2 vor der Wellenwahl blass (.55).
- Hauptknopf unten immer aktiv und nennt den nächsten Schritt mit Pfeil ↓; Tipp holt den Kasten weich ins Bild und lässt ihn kurz blau aufleuchten (ohne bei reduzierter Bewegung).
- Labels der Hauptwellen im Chart als Kreise 22 px (Rand 1,5 px `--accent`, Schrift 12 px 800 `--accent-text` auf `--surface`; gewählt gefüllt `--accent`, Schrift weiß),
  unsichtbare Tippfläche 44 px; gewählte Welle als Linie `--accent` 4 px über dem Kurs. Hinweis rechts unten im Chart 11 px `--muted`. Nach dem Auswerten wieder Text-Labels mit Musternamen.
- Gleiches Prinzip „Muster erkennen“: Kasten „Muster“ bzw. „Zählweise“ blau umrandet, solange nichts gewählt ist; Knopf „Muster wählen ↓“ bzw. „Zählweise wählen ↓“.

## Mein Lernstand (seit 05.12.2026, Lenny)
Ablauf und Daten: docs/lernstand.md. Breite wie die Community-Seiten, oben Kicker „NUR FÜR DICH SICHTBAR“, Überschrift Bricolage 800.
- Stufen nie nur über Farbe: Chip (`.lsch`, Ecken 999 px, Rand 1,5 px, Icon 15 px) mit Strich-Icon und Namen: neu = gestrichelter Kreis, `--chip`/`--muted`; lernend =
  Spross, `--warn-bg`/`--warn-text`; sicher = Haken im Kreis, `--accent-soft`/`--accent-text`; gemeistert = Stern, `--ok` getönt. Daneben Prozent (Bricolage 800,
  Ziffern gleich breit) und Trend (`.lstr`: Pfeil + „besser“/„gleich“/„schlechter“, grün/grau/rot gemischt mit `--text`). Zu wenig Daten: „Noch zu wenig Runden (3 von 5)“ in `--muted`.
- Zusammenfassung: drei Kacheln (`.lstile`, weiße Karte) Stärkstes Muster · Größte Baustelle (bzw. „Nächster Schritt“ mit „noch nicht geübt“) · Runden, am Handy 2 + 1. Die mittlere Kachel ist ein Knopf (Rand `--line`, Hover `--surface-hover`, unten „↗ Gezielt üben“ in `--accent-text` 13 px fett). Blauer Knopf „Gezielt üben: <Muster>“ mit Trend-Icon (seit 07.12.2026; vorher „Schwächstes Muster üben“). „gemeistert“ nur bei 100 %.
- Musterbaum: je Kategorie eine weiße Karte (Ecken 20 px), Kopfzeile auf `--bg` mit Durchschnitt, darunter Muster als Zeilen (mind. 52 px, eingerückt, Trennlinie
  `--line-soft`, Hover `--surface-hover`); Einzelmuster (Impuls, Zigzag) ohne Kopfzeile.
- Detail: „← Mein Lernstand“ (`.bk`), Abschnitte als Karten mit Überschrift Bricolage 700: Verlauf (Linie `--accent`, gestrichelte Hilfslinien bei 0, 60, 100),
  Häufigste Fehler (Liste mit „Warum? Regel ansehen →“), Problem-Welle (groß), Verwechslungen, Letzte Fehler als Raster kleiner Charts (Kurs `--text`, Problem-Welle
  rot 3 px, Punkte `--accent`); Antippen = Vollbild wie das Feedback-Fenster mit großem Chart und „Diese Runde nachspielen“.
- Serie „Gezielt üben“/„Heute fällig“: Leiste oben (`#lsub`, seit 07.12.2026 nicht mehr klebend, damit sie nie den Chart verdeckt, `--accent-soft`, Ecken 16 px) mit Text, Punkten je Runde (grün richtig, orange mit
  Tipps, rot falsch, blauer Rand = jetzt) und „Beenden“. Ende: Vorher → Nachher (zwei Spalten mit Chip und Prozent, Pfeil in `--muted`) bzw. bei „Heute fällig“
  eine Liste je Muster mit Ergebnis, „nächste Wiederholung in 3 Tagen“, Chip und Prozent.
  Seit 19.12.2026 (Lenny) ist jede Zeile dieser Liste ein Knopf über die ganze Zeile (Chip und Prozent gehören zur Tippfläche, mind. 44 px, Hover `--surface-hover`) mit
  Pfeil › rechts (18 px, `--muted`, `.lsar`); Tipp startet „Gezielt üben“ für dieses Muster. Am Handy (bis 560 px) steht Chip/Prozent unter dem Namen, der Pfeil rechts
  mittig. Dieselben Zeilen mit Pfeil im Blatt einer Kategorie in „Meine Ränge“ (dort öffnet der Tipp weiter das Detail des Musters mit „Dieses Muster üben“).
- „Heute fällig“ (`.lsdue`): weiße Karte (Ecken 16 px, Rand `--line`), links Uhr-Icon + „HEUTE FÄLLIG“ (12 px Großbuchstaben `--accent-text`), fett „2 Muster
  wiederholen“, darunter die Muster in `--muted`; rechts blauer Knopf „Wiederholen“ mit „2 Runden“ klein darunter (44 px). Handy direkt unter der blauen
  Tagesaufgabe (weiß, damit sie sich davon abhebt), PC/iPad im Rang-Blatt über „Mein Lernstand“, außerdem im Lernstand. Nichts fällig = keine Karte.
- „Deine Woche“ (`.lswk`): weiße Karte, drei Felder auf `--bg` (Ecken 14 px): Runden mit „Vorwoche: 8“, „beim 1. Versuch richtig“, „am meisten geübt“; darunter
  „Aufgestiegen: …“ (Pfeil hoch, grün) bzw. „Abgerutscht: …“ (Pfeil runter, rot), angemeldet ein Satz zum Wochenrückblick in `--muted`.
- Rang-Blatt: seit 07.12.2026 keine eigene Zeile mehr, der Knopf heißt „Meine Ränge & Lernstand“ (Lernstand steht unter den Kategorien in „Meine Ränge“).
- Seit 15.12.2026 ist die Leiste `#lsub` einzeilig: „**Gezielt üben** · Muster · 2/5“ (kürzt mit …) und „Beenden“ (36 px); die Punkte je Runde erst ab 601 px Breite.

## Meine Ränge (seit 07.12.2026, Lenny; neu gestaltet 07.12.2026 abends nach Lennys Entwurf)
- Eigene Palette nur auf dieser Seite (samt Kopfzeile und Blatt), keine Blautöne: hell Hintergrund und Karten #FFFFFF, Linien #E4E6EB, Nebentext #6B7280, Text #1F2329;
  einziger Akzent Gold #F2B705 (`--mrg`; Knöpfe gold mit dunkler Schrift #1F1A00, Schrift-Gold #7F5E00). Rangfarben gedämpft: Bronze #B8733A, Silber #8C9AB0, Gold #D9A21B,
  Platin #3FA7B8, offen #C4C8D0; Schrift dazu #8A5426, #566275, #7F5E00, #1E6C79. Dunkel: Hintergrund #111214, Karten #1A1C20, Linien #33363D, Nebentext #A3A9B5,
  Rangfarben #C68048, #9AA7BC, #E0AA25, #46B3C4, offen #50545D, Schrift dazu hell (#E2A877, #C5CDDA, #F2C94C, #86D6E3). Silber ist ein Blaugrau (Vorgabe), kein Blau.
- Breite 760 px, Überschrift „Meine Ränge“ (Bricolage 800), „Verdiene Ränge pro Muster und Übung.“ in Grau; Zeile „Kategorien“ (Bricolage 800) mit „8 von 13 mit Rang“
  rechts, darunter eine graue Linie. Keine Begriffe „Baum“, „Stamm“, „Ast“.
- Oben „BASIS“ (12 px Großbuchstaben, grau) und die Karte „Grundbegriffe & Fibonacci“ (bis 280 px); offen gestrichelt. Von ihr eine gepunktete Goldlinie (3,5 px, runde
  Punkte) zur Krone.
- Krone: weiße Karte (bis 250 px, Ecken 20 px, Goldrand 2 px, leichter Goldschein), Krone (SVG bis 190 px) mit 7 Zacken; Zacken ohne Gold grau, ab Gold #F2B705. Darunter
  „3 / 7“ (Bricolage 800, 1,6 rem) „in Gold“ und „Elliott-Meister“ (grau, voll in Schrift-Gold). Voll: Band gold, Schein, „Rang teilen“, Hineinwippen und Konfetti
  (nicht bei reduzierter Bewegung).
- Karten: links „MUSTER“ (6), rechts „SPIELMODI“ (6); weiß, Ecken 16 px, mind. 64 px hoch, Rand 2 px in der Rangfarbe (offen gestrichelt grau), Medaille 30 px im Kreis
  in der Rangfarbe (Symbol weiß; offen grau), Name 13,5 px fett (PC 14,5), Rang 12 px fett in der Schriftfarbe des Rangs, Balken 4 px in der Farbe des nächsten Rangs.
- Linien von der Krone zu jeder Karte (2 px Handy, 2,5 px PC) in der Rangfarbe, offen grau gestrichelt. PC (ab 700 px): Krone mittig zwischen den Spalten (Spalte 190–230 px,
  Abstand 48 px), weiche Bögen. Handy: Krone über den Spalten, Linien laufen als Bündel in der 48 px breiten Lücke nach unten und biegen in ihre Karte ab (oberste außen).
- Darunter Hinweis „Tippe auf eine Karte: …“ und Legende der Rangfarben, dann die Vorschlagskarte: weiß, Rand 1 px #E4E6EB, Ecken 16 px; links runde Medaille 42 px in
  der Rangfarbe der Kategorie des Musters, Name 15 px fett, darunter der Grund 13 px grau; rechts umrandeter Knopf „Üben“ (Rand 1,5 px in Textfarbe, 44 px).
- Blatt einer Karte: wie das Rang-Blatt (von unten, Medaille 64 px, Kicker „MUSTER · SILBER“ bzw. „BASIS · GOLD“, Name, ✕), Abschnitte mit Kicker: „BIS GOLD“ mit Balken
  8 px in der Farbe des nächsten Rangs und offenen Anforderungen als Liste, „MEIN LERNSTAND“, „HÄUFIGSTE FEHLER“ (mit „Warum?“), goldener Knopf „Gezielt üben“,
  aufklappbar „Weitere Übungen für diesen Rang“, Link „Rang teilen“.
- Darunter nach einer Trennlinie „NUR FÜR DICH SICHTBAR“ / „Mein Lernstand“ (Bricolage 800) mit Kacheln, „Heute fällig“, „Gezielt üben“, „Deine Woche“ (in der Palette dieser Seite).
## Rang-Symbol und Rang-Blatt (seit 30.11.2026, Vorlage „RangStats“)
- Kopfzeile rechts, statt der Pillen Level/Punkte/Serie: Pille (Rand 1,5 px in Rangfarbe `--r1…--r4`, Schrift `--r1t…--r4t`, ohne Rang `--line`/`--muted`)
  mit Medaille im getönten Kreis (32 px, Rangfarbe 16 % auf `--surface`) und „Lv 51“. Seit 02.12.2026 zugleich Konto-Knopf: angemeldet Medaille + „@Name“
  (fett, mit „…“ gekürzt) + „Lv 51“, Gäste Medaille + „Lv 51“; kein Rangname mehr (steht im `aria-label`). Am Handy (unter 700 px) stehen @Name (13 px fett)
  und „Lv 51“ (12 px) übereinander im Knopf (Medaille 30 px), der Knopf schrumpft als einziger, und die Kopfzeile zeigt angemeldet vom Logo nur das
  Wellen-Symbol, damit sie einzeilig bleibt. Rotes Abzeichen oben rechts.
  Am Handy wird der Knopf „Feedback“ daneben zum reinen Icon (40 px), damit die Kopfzeile eine Zeile bleibt; der Name „Wave Checker“ weicht dem „← Hauptmenü“.
- Rang-Blatt von unten wie die Blätter der Community: Medaille 64 px, „DEIN RANG“ (12 px Großbuchstaben in Rangfarbe), Rangname (Bricolage 800),
  Schließen (✕, 44 px); Balken 8 px in Rangfarbe „Level 51 · Platin ab Level 55“; drei Kacheln Level/Punkte/Serie (`--bg`, Ecken 16 px, Zahl Bricolage
  22 px); „RÄNGE JE MODUS“ als Zeilen mit Rang-Abzeichen (`.badge r1–r4`); Knopf „Alle Ränge ansehen“ (48 px).
- Darunter (seit 02.12.2026, nur mit Community) nach einer Trennlinie „KONTO“ (wie „RÄNGE JE MODUS“): angemeldet Zeilen auf `--bg` (Ecken 14 px) „@Name“
  mit Knopf „Ändern“ (gesperrt mit „Wieder änderbar ab …“ in den ersten 30 Tagen) und „E-Mail“, darunter zwei gleich breite Knöpfe „Abmelden“ und
  „Konto löschen“ (rot, Rückfrage). Gäste: ein Satz in `--muted` und blauer Knopf „Anmelden“ (öffnet das Anmelde-Blatt der Community).

## Spielmodi-Ordner (seit 30.11.2026, Vorlage „Spielmodi“)
- „← Start“ (Pille), „Spielmodi“ (Bricolage 800, 26 px), „Übe die Regeln in kurzen Runden.“; Kacheln im Raster (Handy 2, ab 700 px 3 Spalten),
  weiß, Rand `--line-soft`, Ecken 20 px, mindestens 128 px hoch: oben Icon (24 px, `--accent-text`) und rechts der Rang des Modus (Medaille 14 px und
  Name 11 px in Rangfarbe, ohne Rang „ohne Rang“ in `--muted`), unten Titel (Bricolage 700, 15 px) und ein kurzer Satz (12 px `--muted`).
- Großer blauer Kasten oben (seit 09.12.2026 abends, Lenny; `heroHtml` in `js/ui/startseite.js`, `ewmHeroHtml` in `js/marathon/marathon.js`): ersetzt die blaue
  Zeile der Tagesaufgabe (Handy), die Karte der Tagesaufgabe (PC) und die Marathon-Kachel. Ecken 22 px (Handy 20 px), Verlauf `--hbg` #1E5EFF → #1238C9, weiße Schrift.
  · Hauptteil EW-Marathon (`.hmt`, PC links, 1,6 Teile der Breite; Handy oben in voller Breite): Kicker „EW-MARATHON · KW 50“ (11 px Großbuchstaben, Deckkraft 92 %),
    Status `.hmh` (Bricolage 800, 26 px, Handy 22 px; „12 Charts, eine Rangliste“ / „Dein Marathon läuft“ / „✓ Gespielt · 1.390 Punkte“), Unterzeile `.hms` („4 Etappen ·
    bis zu 1.390 Punkte“ / „Platz 3 von 27“), Countdown `.hmd` als Pille (weiß 16 %, Uhr-Symbol, „endet in 4 Tagen“), weißer Knopf `.hmb` „Mitmachen“ /
    „Weiterspielen“ / „Rangliste“ (Handy volle Breite). Jede Angabe eine eigene Zeile.
  · Tagesaufgabe (`.hdl`, PC rechts auf weiß 8 % mit Trennlinie links weiß 28 %; Handy kompakte Zeile darunter mit Trennlinie oben, Text links, Knöpfe rechts): Kicker
    „TAGESAUFGABE #49“, Status `.hdh` (Bricolage 700, 17 px), „Tages-Serie: 3 Tage“ `.hds`, weißer Knopf „Jetzt spielen“ und Knopf „Kalender“ (weiß 16 %,
    am Handy nur Symbol, 44 × 44 px). Ohne Community (`CM_ON` aus) nur die Tagesaufgabe (`.hsolo`).
  · PC: mittlere Spalte bis 680 px breit, Kasten höchstens 760 px.
- Lernbereich: Reiter „Regelwerk · Quiz“ als Segment-Schalter (`.ltabs`, Pille `--chip`, aktiver Reiter weiß mit `--accent-text`).

## EW-Marathon (seit 09.12.2026, Lenny, Vorlage „EW-Marathon“)
- Kopf über jeder Marathon-Seite (`.ewmh`): Kicker „EW-MARATHON · KW 50“, Titel, vier Balken (Etappen) 6 px hoch: fertig grün `--mtok`, aktuell `--accent`,
  offen `--mtpend` (#C9D7F5). In Runden darunter „Modus · Stufe“, „Runde x / y“ und „Punkte gesamt“ (fett).
- Start: Karte „Diese Woche“ mit „endet in X Tagen · Mo 0 Uhr“, Etappen mit nummerierten Kreisen (`--accent-soft`), Hinweistext, Knopf „Marathon starten“
  (Handy volle Breite, ≥ 48 px). Darunter Rangliste, Link „Archiv vergangener Wochen“.
- Bereit-Seite: „✓ Etappe N geschafft: …“ grün, Kicker „ETAPPE X VON 4“, Titel, „Bisher: N Punkte“, Pausen-Hinweis, „Ich bin bereit“.
- Ergebnis: große Zahl (Bricolage 800), „Punkte · Platz x von n“; Gast-Kasten gelb (`--mtgb` #FFF6DA, Schrift `--mtgt` #6B5200).
- Rangliste: Zeilen mit Platz-Kreis (1 Gold `--r3`, 2 Silber `--r2`, 3 Bronze `--r1`, dunkle Ziffer), eigene Zeile `--accent-soft` mit Rand 1,5 px `--accent`,
  Gast gestrichelt „Du (Gast, nicht eingetragen)“. Teilnehmerzahl rechts oben.
- Startseite (seit 09.12.2026 abends, Lenny): Marathon und Tagesaufgabe in einem großen blauen Kasten `.daily.hero` (Verlauf `--hbg` #1E5EFF → #1238C9,
  weiße Schrift), siehe „Startseite“. Die eigene Kachel `.ewmtile` (ohne CSS, Zeilen klebten aneinander: „1.390 Punkteendet in 4 Tagen“) entfällt.
- Dialog beim Verlassen (`.ewmdlg`): Karte mittig, „Weiterspielen“ (primär, Fokus) und „Beenden“.
- Während einer Runde ist „So geht's“ ausgeblendet, nach dem Rundenende Chart und Leiste gesperrt (`.ewmlock`), Ergebnis-Karte mit „Weiter“.
- „Kurze Erklärung“ (28.12.2026, Lenny; `.ewmwhy`): Kasten in der Ergebnis-Karte (`--bg`, Rand `--line-soft`, Ecken 14 px), Kopfzeile 44 px hoch in `--accent-text`, 600, Pfeil
  rechts dreht sich beim Aufklappen. Höchstens drei kurze Sätze, kein Link.

## Übersetzen (seit 09.12.2026, Lenny)
- Unter einem fremdsprachigen Beitrag, Kommentar bzw. in der Sprechblase einer Privatnachricht eine kleine Zeile `.trw`: Text-Knopf `.trb` in `--accent-text`,
  unterstrichen, ohne Rahmen, mind. 32 px hoch (Fingerfläche), 13 px. Nach dem Übersetzen „Übersetzt mit DeepL“ (`.trn`, `--muted`) · „Original anzeigen“.
  In der eigenen (blauen) Sprechblase weiß. Kein Icon, keine Farbe für die Übersetzung selbst; der Text steht an Stelle des Originals.

## Feedback (seit 30.11.2026)
- Knopf „Feedback“ als erste Pille rechts in der Kopfzeile (`#fbk`, Sprechblase als Strich-Icon in `--accent`, Text; am Handy nur Icon), 40 px hoch, auf jedem
  Bildschirm. Zusätzlich „Feedback“ im Fußbereich der Startseite.
- Fenster (`.fbo`): Navy 45 % über der Seite, weiße bzw. `--surface`-Karte bis 640 px breit und 760 px hoch, Ecken 24 px; oben „Feedback“ (Bricolage 800)
  und Pille „✕ Schließen“ (44 px), darunter ein Satz in 12 px `--muted`, was mitgeschickt wird, mit Link „Datenschutz“; darunter das Formular auf Weiß.
  Unter 700 px Breite Vollbild ohne Ecken (Safe Areas beachtet). Seite dahinter scrollt nicht.

## „Warum? Regel ansehen →“ (seit 05.12.2026, Lenny)
- Link hinter jedem Befund, der eine Regel nennt (`button.why`): Textlink in `--accent-text`, 13 px, fett 600, unterstrichen, kein Rahmen, mind. 32 px hoch.
  Faustregeln dezenter (`.why.f`: Gewicht 500, `--muted`). In der Ergebnis-Karte geteilter Zählungen 12 px als eigene Zeile.
- Lernseite: Die Stelle (Listenpunkt, Absatz oder Tabellenzeile) leuchtet 2,6 s auf (`.whyhl`: Hintergrund `--warn-bg`, Ring `--warn-line`, dann aus);
  reduzierte Bewegung: fester Ring ohne Animation. Darunter Knopf „Noch unklar? Frag die Community“ (`.whyq`, normaler Sekundärknopf). Zurück-Knopf
  oben „← Zurück zu meiner Zählung“ bzw. „← Zurück zum Beitrag“, keine Lernen-Reiter.

## Inhaltsverzeichnis im Regelwerk (seit 02.12.2026, Lenny)
- Direkt nach dem Abschnitt „Was sind Elliott-Wellen?“ eine weiße Karte (Ecken 16 px, Rand `--line-soft`), oben „INHALT“ (12 px Großbuchstaben, `--muted`),
  nummerierte Kapitel als Links in `--accent-text` (500), darunter eingerückt mit Punkt die Unterkapitel (Zeilen nur aus Fettschrift, z. B. „Welle 3“)
  in `--text`. Erzeugt aus den Überschriften der Markdown-Datei.
- Tipp springt sanft (ohne Bewegung bei „Bewegung reduzieren“) so, dass die Überschrift knapp (12 px) unter der mitlaufenden Kapitelleiste steht.
  Am Ende jedes Kapitels danach rechtsbündig „↑ Inhalt“ (fett, `--accent-text`).

## Tutorial „So geht's“ (seit 18.11.2026)
- Knopf „So geht's“ mit „?“-Icon (Strich-Icon, Kreis mit Fragezeichen) oben rechts im Spielbildschirm jedes Modus, auf Höhe der
  Modus-Zeile (`.kick`), rund (Pille), Rand und Schrift `--accent`, mindestens 40 px hoch (`.tutbtn`). Blitz: in der Kopfzeile links
  neben „Abbrechen“. Die Modus-Zeile hält rechts immer Platz frei, damit nichts verrutscht.
- Seit 05.12.2026 (Lenny) derselbe Knopf schon in jeder Vorstufe (Muster- bzw. Schwierigkeitswahl): oben rechts in der Karte (14 px vom Rand,
  `.tutpre .tutbtn.tpre`), die Überschrift der Karte hält rechts Platz frei.
- Seit 27.12.2026 (Lenny) öffnet der Knopf zuerst ein Blatt: Titel (Bricolage 800), Clip 640:420 mit Ecken 18 px in voller Breite (höchstens 520 px), ein Satz, Knopf
  „Selbst ausprobieren“ (gefüllt) und „Überspringen“ (Rand), je mindestens 48 px hoch. Handy: von unten, Knöpfe untereinander; ab 480 px nebeneinander, ab 700 px Blatt mittig mit
  Ecken 24 px. Clip und Knöpfe passen immer ohne Scrollen, dafür wird der Clip kleiner. „Eigenen Chart prüfen“: gleicher Knopf oben rechts, im Blatt „Eigenen Chart hochladen“ und „Schließen“.
- Erster Besuch eines Modus: Der Knopf pulsiert zweimal kurz (Ring in `--accent`), danach nie wieder. Kein Pop-up, kein Abdunkeln,
  solange man das Tutorial nicht selbst startet. Bei reduzierter Bewegung: kurz blau hinterlegt statt Puls.
- Während des Tutorials: Rest des Bildschirms leicht abgedunkelt (Navy 32 %, heller als der Wegführer), Ziel-Element mit blauem Rahmen
  ausgespart. Sprechblase wie beim Wegführer (`.gd-bub`): kleine Überschrift „So geht's · Modus“, Text (höchstens zwei Sätze),
  bei Handlungen „Jetzt du.“ in `--accent-text`, unten Schritt „2 / 5“, „Überspringen“ (Textknopf) und „Weiter“ bzw. „Los geht's“.
  Bei Handlungen gibt es kein „Weiter“: Es geht weiter, sobald man es selbst gemacht hat. Die Blase verdeckt nie das Ziel (Spotlight):
  PC/iPad daneben (mindestens 230 px breit, sonst darunter bzw. darüber), Handy unter 700 px nur darunter oder darüber, je nachdem, wo
  Platz ist; die Seite scrollt dafür beim ersten Zeigen so, dass Ziel und Blase zusammen ins Bild passen (die Blase darf die Leiste unten
  überdecken, das Ziel nicht). Nur wenn das Ziel dafür zu hoch ist, steht die Blase am oberen bzw. unteren Rand, nie über der Tipp-Stelle.
- Ende einer noch offenen Übungsrunde (Zählen, „Wie geht es weiter?“): im letzten Schritt unter dem Text fett in `--accent-text`
  „Mach jetzt weiter, deine Punkte bleiben stehen.“ (`.tut-end`).
- Hand: Strich-Icon mit weißer Füllung (Oberfläche) und Schatten, gleitet einmal zur Tipp-Stelle, tippt (kleiner Ring in `--accent`)
  und verblasst (2 s). Bei reduzierter Bewegung steht sie kurz still da.
- Nur die Sprechblase und bei Handlungen das Ziel sind bedienbar. Esc = Überspringen, Enter = Weiter.

## Markenzeichen: das W-Gesicht (seit 27.12.2026, Lenny)
- Gelber Punkt `#FFD24A` mit zwei Augen und einem W als Mund (W wie Wave), Gesicht in Navy `#0B1B3A`. Führt durch die Clips der Kurz-Tutorials (`js/ui/tutorial-animationen.js`).
- Stimmungen: normal; lacht bei Erfolg (Augen als Bögen, W breiter); Mund umgedreht bei einem Fehlversuch.
- Der Mund bleibt immer ein klares W, nie ein runder Smiley-Mund.

## Cheat Sheet im Regelwerk (seit 27.12.2026, Lenny)
- Drei Gruppen mit je vier Mustern. Handy: Kacheln in 2 Spalten (Ecken 16 px, Name 14 px fett, Aufbau 12 px `--muted`). iPad/PC: Karten (Ecken 18 px, Name 20 px Bricolage 800,
  Aufbau 14 px fett `--accent-text`, Regeln 13,5 px, „Kommt vor in“ 12,5 px `--muted` am unteren Rand), höchstens 1240 px breit, also breiter als der Fließtext, mittig.
- Zeichnung: Linie `--text` (Kachel 2,2, sonst 1,6), Punkte und Labels `--accent-text`, Hochs oben, Tiefs unten beschriftet. Hilfslinien `--muted` gestrichelt 4/4, an Labels unterbrochen.
  Überlappung bei Diagonalen: Strich 3 px `--cs-ueber` von Welle 1 bis Welle 4, keine Fläche. Hauptwellen hinter dem Innenleben (nur Detailansicht): 5,2 px `--cs-breit`.
- Kacheln füllen sich beim Antippen nicht blau (die Labels wären weg), nur `--surface-hover` und Rand `--accent`.
- Detailansicht: ganze Fläche `--bg`, oben „← Übersicht“ (Pille) und „2 von 12“, unten fest „Voriges“ (Umriss) und „Nächstes“ (gefüllt), je 48 px hoch.
- Bild: 1440 px breit in doppelter Auflösung, immer 4 Spalten und hell, Titel 44 px, rechts „Wave Checker“, unten Hinweis und Adresse der Seite.
