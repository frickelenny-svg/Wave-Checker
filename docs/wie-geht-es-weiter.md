# „Wie geht es weiter?“ (Funktion `progn`)

Großer, verschiebbarer und zoombarer Kerzenchart in vier Zeiteinheiten (W, D, 4h, 1h). Schwer und „Eigenen Chart prüfen“ kennen sechs Wellengrößen (siehe unten).

## Leicht: vorgegebene Zählung über den ganzen Verlauf (seit 09.12.2026, Lenny; gilt auch im EW-Marathon)
- Vorher waren nur die Wellen direkt vor der Prognose-Zone gezählt, mit Labels mehrerer Größen ((A)(B)(C), (W)(X)(Y), A, B), der Verlauf davor nicht.
- `pgData` erzeugt vor dem Muster eine regelkonforme Vorgeschichte derselben Wellengröße (`R.ctx` = {key, mp, ok}): vor einer Korrektur ein Impuls in
  Gegenrichtung (die Korrektur bleibt vor seinem Start, Größe 1,25–1,7 × Ausdehnung des Musters), vor Impulsen und Diagonalen ein Zigzag bzw. Flat gegen
  Welle 1. Geprüft mit `hardFails` (sonst neu erzeugen); ihre Unterteilungen bleiben unbeschriftet und liegen nicht in `R.piv` (Prüfung und Marathon unverändert).
- Leicht beschriftet Vorgeschichte und Muster in einer Größe (seit 11.12.2026 Größe 2: (1)…(5), (A)…), keine Subwellen-Labels; Start-Ansicht ab dem
  Start der Vorgeschichte (`s0`, `tA`). Schwer unverändert (Ansicht ab dem Muster, frei zählen).
- Stimmige Zählung (seit 11.12.2026, Lenny: „1-2-3-4-5 gefolgt von A-B-C in derselben Größe ist falsch“): Vorgeschichte und Muster sind zusammen die
  Teilwellen einer übergeordneten Welle (`PGPAR[key]` = [Label am Ende der Vorgeschichte, Label am Ende des Musters], `R.ctx.par`; z. B. Impuls + Zigzag =
  Welle Ⓐ und Ⓑ). Am Ende der Vorgeschichte steht zusätzlich das Label der übergeordneten Welle in Größe 1 (außen im Stapel), nach der Lösung auch am
  Ende des Musters. Eigene Prognose-Punkte = Teilwellen eine Größe kleiner (Größe 3, `pgSubL`), Ende der Welle in Größe 2. `PGMOT` = imp, db, de
  (die Leading Diagonale bekommt als Welle C bzw. 1 einen Impuls als Vorgeschichte).
- Prognose-Zone reicht bis zum rechten Chartrand (seit 11.12.2026, `ZR()` statt `ZE` beim Tippen, Einrasten und Ziehen).
- „Ich weiß nicht“ neben „Prüfen“ (seit 11.12.2026, `idk`, Leicht und Schwer, nicht in „Eigenen Chart prüfen“): Musterlösung, 0 Punkte, Serie weg
  (`fail`, `lsFail`), nach 5 s (`IDKMS`) der nächste Chart; im Marathon Runde falsch.
- Wendepunkte am Wellenende müssen kein Extrem der ganzen Welle sein (Running Flat, Dreieck enden regelkonform innerhalb ihrer Welle).
- Test: `node tests/prognose-zaehlung.js [Charts]` (Playwright, Handy/iPad/PC je 15 Charts in wechselnden Mustern und Richtungen, rund 40 s): Regelcheck von
  Vorgeschichte und Muster, übergeordnete Welle (`PGPAR`/`PGSUB`), genau die Hauptpunkte beschriftet, Größe 2 plus ein Label der Größe 1 außen, Teilwellen
  der Aufgabe in Größe 3, auf den Wendepunkten, Stapelregel, alles im Bild, keine Überlappung, Schrift ≥ 11 px, Zone bis zum rechten Rand (auch Tipp dort),
  „Ich weiß nicht“ mit echten Tipps (Lösung, Serie 0, Punkte gleich, neuer Chart).
  `tests/wellengroessen.js` (Punkt 8) prüft, dass Leicht auch hineingezoomt keine Subwellen-Labels zeigt.

## Zoom und Zeitachse (Stand 13.11.2026)
- Mausrad ohne Taste: nur die Zeitachse (`zoomX`), nach oben strecken, nach unten stauchen, um die Mausposition.
  Die Preisachse bleibt. Über dem Chart scrollt das Mausrad die Seite nie. Waagerechtes Trackpad-Wischen verschiebt.
- Strg/Cmd + Mausrad, Knöpfe + / − und zwei Finger: Zoom in alle Richtungen (`zoomAt`).
- Zeitachse unten ziehen (alle Geräte, `axisDrag`): nach rechts strecken, nach links stauchen. Doppelklick/Doppeltipp auf die
  Zeitachse: Breite der Start-Ansicht (`resetX`). Gesten auf der Zeitachse setzen nie einen Punkt.
- Rand (seit 13.11.2026): Start-Ansicht mit 24 px Innenabstand (`EP`); man kann so weit wischen, dass jede Kerze in die Mitte kommt
  (`clampSc`). Die Fangzone eines Punkts reicht über den Chartrand hinaus.
- Ziehen im Chart verschiebt wie bisher. Punkte und Prognose-Kerzen hängen an Zeit und Preis, nicht an Pixeln.

## Beschriftung (Stand 12.11.2026)
- Kein Label für den Start einer Zählung (keine ⓪ / 0): nur ein kleiner Marker.
- Sichtbarkeit je Zählung, nicht je Label: Eine Unterteilung zeigt alle ihre Labels oder keins, je nachdem, ob ihre Wellen
  bei der aktuellen Zeiteinheit/Zoom im Schnitt breit genug sind. Große Wellen sind immer sichtbar; im Schwer-Modus auch die
  laufende und die ausgewählte Zählung.
- Gemeinsame Pivots: Labels bilden einen Stapel, kleinste Welle innen am Punkt, größte außen
  (am Hoch steht die größere darüber, am Tief darunter). Umgesetzt in `lab()`/`put()` über `stk` und `rank`.

## Schwer: Werkzeuge Zeichnen und Auswählen (Stand 13.11.2026)
Werkzeugleiste links am Chart unter den Zeiteinheiten (siehe DESIGN.md, Werkzeugleiste). Kein Werkzeug tut, was das andere tut.
- **Zeichnen** (`'draw'`, Fadenkreuz, Mauszeiger crosshair): Standard. Jeder Tipp setzt einen Punkt, auch den Start einer neuen
  Zählung. Tipp auf oder neben einen bestehenden Punkt: neuer Punkt genau auf diesem Pivot (gemeinsamer Pivot). Punkte werden hier nie
  ausgewählt, verschoben oder gelöscht; Ziehen verschiebt nur den Chart.
- **Auswählen** (`'sel'`, Pfeil): Tipp auf einen Punkt wählt ihn und seine Zählung (mehrere auf einem Pivot: kleinste zuerst, erneut
  tippen wechselt). Dann verschieben (Ziehen), umbenennen, löschen (Mülleimer, Entf/Rücktaste), Welle für eine Unterteilung wählen.
  Tipp ins Leere hebt nur die Auswahl auf, setzt nie einen Punkt.
  **Gemeinsame Pivots (seit 14.11.2026):** Antippen wählt zuerst die kleinste Welle dort, erneutes Antippen die nächstgrößere.
  Tipp direkt auf ein Label wählt genau dieses Label (`LBX`, Flächen aus `put()`). Das gewählte Label ist hervorgehoben (Kreis
  mit blauem Rand bzw. blau hinterlegt). Ziehen verschiebt nur das gewählte Label (`mq`), die anderen auf dem Pivot bleiben stehen;
  ist dort noch nichts gewählt, die kleinste Welle.
- Wechsel: Zählweise wählen → Zeichnen. Nach einer fertigen Zählung bleibt Zeichnen aktiv. „Zählung beenden“ → Auswählen.
  Tasten: V = Auswählen, C = Zeichnen, Esc = laufende Zählung beenden und Auswählen.
- Beim ersten Öffnen ein Satz Hinweis zu den Werkzeugen (gemerkt in `localStorage` `waveChecker.pgTools`).
- Reihenfolge (seit 13.11.2026, `frAdd`/`frLast`): Eine laufende Zählung vergibt die Labels strikt in ihrer Reihenfolge
  (Start, A, B, C bzw. Start, 1 … 5). Gesetzte Labels werden nie umbenannt oder umsortiert, die Label-Leiste geht nur vorwärts
  (frühere Labels gesperrt), fertig erst nach dem letzten Label.
  **Seit 14.11.2026 strukturell abgesichert:** `frAdd` vergibt in einer laufenden Zählung immer `lst.i+1`, unabhängig von `FR.i`
  (vorher `max(FR.i, lst.i+1)`: Stand die Leiste weiter vorn, wurde z. B. nach Start und 1 direkt die 5 gesetzt und die Zählung galt
  als fertig). Die Label-Leiste ist bei laufender Zählung nur Anzeige (alle Knöpfe außer dem nächsten gesperrt), ohne laufende
  Zählung sind nur Start und 1 wählbar. Der Browser schickt nach einem Touch-Tipp noch einen Click an das Element, das nach dem
  Neuaufbau unter dem Finger liegt: Solche Clicks außerhalb des Charts werden 400 ms lang verschluckt (`PGTAPT`), und `frRender`
  hält den Chart an seiner Stelle im Bild (Scroll-Ausgleich), damit nichts unter dem Finger verrutscht. Ein Punkt links vom (oder auf der Zeit des) vorherigen Punkts der
  Zählung wird nicht gesetzt: Hinweis „Punkte bitte von links nach rechts setzen“. Früher begann so still eine neue Zählung.
- Doppelt ausgelöste Tipps (gleiche Stelle, < 350 ms) zählen einmal.
- Einrasten: siehe „Schwer: Einrasten auf Pivots“. Fangradius zum Auswählen eines Punkts: Finger 28 px, Maus 12 px.

## Schwer: Einrasten auf Pivots (seit 16.11.2026, `snapPt`)
Beim Setzen (Zeichnen) und beim Ziehen (Auswählen) springt der Punkt automatisch auf ein echtes Pivot. Reihenfolge in `snapPt(px,py,o)`:
1. Bestehende Punkte im Fangbereich (gemeinsame Pivots, in der Zukunftszone die Prognose-Punkte) haben Vorrang.
2. Zukunftszone: frei (keine Kerzen). Nur direkt an der Grenze rastet noch das letzte Pivot des sichtbaren Teils ein.
3. Wendehoch bzw. Wendetief der Kerzen der aktuellen Zeiteinheit im Fangbereich (Handy/iPad 40 px, PC 15 px). Wendepunkt = Kerze,
   die in einem Fenster von ±K Kerzen das Extrem ist (K mindestens 1, mindestens ca. 18 px am Handy bzw. 8 px am PC). Markante
   Wendepunkte (über eine breite Strecke das Extrem) bekommen einen Bonus bis 27 px gegenüber kleinen Neben-Wendepunkten.
   Flache Spitzen (mehrere Kerzen mit demselben Extrem, im erzeugten Kurs häufig): zuerst die Stunde, die am Extrem schließt,
   dann die nächste am Finger. Gespeichert wird die Stunde des Extrems (`t`) und sein Preis.
4. Sonst Hoch bzw. Tief der Kerze unter dem Finger.
- Richtung (`wantOf`): Aus den letzten beiden Punkten der Zählung folgt, ob ein Hoch (`'h'`) oder Tief (`'l'`) dran ist; dann rastet
  der Punkt nur auf diese Art ein. Direkt nach dem Start ist die Richtung nur bevorzugt (`'H'`/`'L'`, Bonus 14 px), abgeleitet aus
  `hl` des Startpunkts (beim Einrasten gemerkt: Hoch oder Tief). Ganz ohne Anhalt: das nächste von beiden.
- Ziehen: Der Punkt folgt dem Finger (am Handy 34 px darüber), ein Ring (`SNAPR`, `.pgsnap`) zeigt das Ziel, beim Loslassen springt der
  Punkt dorthin. Wechselt das Ziel, vibriert das Handy kurz (`buzz`, falls verfügbar); ebenso beim Setzen per Tipp.
- PC: Alt gedrückt = frei platzieren, ohne Einrasten (auch beim Ziehen).
- Zeichnen hat keinen eigenen Weg mehr für „Tipp auf bestehenden Punkt“: Das erledigt Schritt 1 (Punkte der laufenden Zählung und
  Punkte links vom letzten Punkt ausgenommen).
- Test: `node tests/einrasten.js [Runden]` (Playwright, Handy/iPad/PC): grobes Tippen mit zufälligem Versatz (Finger bis 22 px, Maus
  bis 9 px) muss in mindestens 95 % der Fälle genau den Preis des gewünschten Hochs/Tiefs treffen (Stand 16.11.: Handy und iPad
  rund 97 %, PC 100 %), dazu Ziehen mit Ring, Zukunftszone, Prognose-Punkte und Alt. Gewertet werden nur Wellenenden, die in der
  Zeiteinheit wirklich das Extrem ihrer Kerze und der Nachbarkerzen sind (im Wochen-Chart läuft sonst z. B. eine spätere Teilwelle
  darüber hinaus). `DBG=1` zeigt jeden Fehlgriff. Testzugriff: `PGS.snapAt(px,py,o)`, `PGS.ring()`.

## Schwer: sechs Wellengrößen (fünf seit 27.11.2026, sechs seit 26.11.2026 abends, Lenny)
- Schreibweise (`pgTxt`, `PGMAXL` = 6, Namen `PGSIZE`, Kreis `pgCirc`): 1 sehr groß ① Ⓐ Ⓦ (Zeichen im Kreis), 2 groß (1) (A) (W), 3 mittel 1 A W,
  4 klein ⓘ ⓐ ⓦ (Zeichen im Kreis, neu), 5 sehr klein (i) (a) (w), 6 kleinste i a w. Korrekturen auf Größe 2 und 3 großgeschrieben; Leicht-Prognosepunkte
  `PGK[…].l` = (A)/(B)/(C). Kreis-Labels (`lab()` mit `c`) gibt es für Größe 1 und 4; im Text `frHtml` ebenso (`C1`).
  „Fehler finden“: Hauptwellen 1, A (wie Größe 3), Subwellen (i)–(v) (fest im Text, Schreibweise wie Größe 5); „Subwellen zählen“ siehe [chart-bedienung.md](chart-bedienung.md)
  (seit 02.12.2026 ohne Klammern, Plakette Größe 2). Die Freitext-Prüfung
  versteht römische Ziffern (`NUM` in `fehler-text.js`), die Texte der Subwellen-Regeln in `fehler-schluesselwoerter.json` nennen (ii), (iii) usw.
- Sichtbarkeit beim Zoom gestaffelt: Größe 1 immer; sonst müssen die Wellen einer Zählung im Schnitt 18/20/22/24/26 px (Größe 2–6) breit sein und die
  Zählung darüber sichtbar (laufende und ausgewählte Zählung immer). Testzugriff `PGS.vis()` = {Zählung: sichtbar}. Schrift 12 px ab Größe 3, 11 px ab 4.
  `frSeries` ordnet die Zählungen über alle Größen 1…`PGMAXL` (vorher fest 1–5: eine Zählung der Größe 6 bekam keine übergeordnete).
- Legende `details.pglg` „① sehr groß · (1) groß · 1 mittel · ⓘ klein · (i) sehr klein · i kleinste“, am Handy eingeklappt.
- Ein Punkt einer laufenden Zählung wird **immer** gesetzt (seit 26.11.2026 abends, Video aus „Eigenen Chart prüfen“): `frRelevel` nimmt nichts mehr
  zurück, `frAdd` entfernt den Punkt nicht mehr. Bräuchte die Verschachtelung eine siebte Größe, werden die Größen auf 6 begrenzt und es kommt nur der
  Hinweis `FRTOO` („Mehr als sechs Wellengrößen werden nicht unterstützt. Die feinste Zählung hat vorläufig die kleinste Größe.“). Ebenso beim Start
  einer neuen Zählung in einer Welle der Größe 6 (`frMeta` `over`) und nach dem Ziehen. Nur „Welle auswählen + Zählweise“ an einer Welle der Größe 6
  setzt nichts (Hinweis, auch in der Auswahl-Karte). Ursache im Video: Rechts neben der hervorgehobenen Welle lag eine Nachbar-Zählung mit Unterteilung;
  iv/v machten sie zur Unterteilung der laufenden Zählung, ihre Unterteilung hätte eine Größe mehr gebraucht.
- Größer/Kleiner (seit 26.11.2026 abends): schwebende Leiste direkt am gewählten Label im Chart (`frSelBar`, `foreignObject` im SVG, Klasse `.pgsb`,
  Knöpfe `[data-sb="big|small|del"]`, Klick über `svg.onclick`, `frSize(c, d)`), mit Löschen; Platz über/unter/neben dem Label mit der geringsten
  Überdeckung anderer Labels und Punkte. Nicht mehr in der Karte unter dem Chart.
- Test: `node tests/groessen-leiste.js [Runden]` (Playwright, Handy/iPad/PC, rund 60 s bei 3 Runden): Video-Fall mit zufälliger Verschachtelung und mit
  echten Tipps, Nachbau mit Nachbar-Zählung (Tiefe `PGMAXL`; die Version davor zeigte dort genau die Meldung aus dem Video und setzte nichts), Größe 7,
  Leiste mit echten Tipps (Lage, Kleiner/Größer/Löschen, Labels). `tests/wellengroessen.js` prüft Schreibweise, Farben, Kontrast und Legende für sechs Größen.
- Reihenfolge frei (`frRelevel` nach jedem Punkt und nach dem Ziehen, `frNormLev`): Die Größe folgt aus der Verschachtelung, nicht aus der
  Reihenfolge. Liegt eine bestehende, nicht kleinere Zählung ganz in einer Welle der geänderten Zählung, rückt sie samt Unterteilungen darunter
  (die neue wird größer); beginnt eine neue in einer Welle einer bestehenden, ist sie eine Größe kleiner (`frMeta`); schließt sie an, gleich groß.
  Läuft eine Unterteilung über ihre Welle hinaus (nicht die offene nächste Welle), bekommt sie vorläufig die Größe der überschnittenen Zählung,
  über dem Chart steht dann der Hinweis „überschneiden sich nur teilweise …“ (`frConfNote`, `.pgconf`, aus `out.conf`). Danach ist die größte
  Zählung immer Größe 1, die Labels stellen sich um. „Zurück“ stellt die Größen vor dem Punkt her (`cm0` am Punkt).
- Von Hand: Auswählen, Zählung antippen, „Größer“/„Kleiner“ in der Leiste am Label (`frSizeUI` liefert die Knöpfe für `frSelBar`) verschiebt die Zählung
  samt Unterteilungen um eine Stufe; gesperrt bei Größe 1 bzw. wenn die feinste Unterteilung schon Größe 6 ist oder die Zählung die einzige größte ist.
- Am Handy ist die Leiste unten in Schwer rund 175 px hoch, mehr als der Abstand von `main` (120 px), und verdeckte die Legende: Chart-Bildschirme
  (`main:has(#pgc)`, unter 840 px) haben unten fest 210 px. Nicht nachmessen: Ein gemessener Abstand ließ die Seite beim Tippen verrutschen
  (`tests/schwer-touch.js` griff beim Ziehen das falsche Label).
- Test: `node tests/wellengroessen.js [Runden]` (Playwright, Handy/iPad/PC, rund 3 s je Gerät und 4 Runden): Schreibweise, Zählungen mit 1–6 Größen
  in zufälliger Reihenfolge (Start in der Welle bzw. Auswahl + Zählweise), Labels und Punktfarben je Größe, Größe 6, Löschen einer mittleren Größe
  mit Rückgängig, Zoom-Staffelung, Kontrast, Legende, Reihenfolge frei (erst Subwellen, dann darüber; erst groß, dann klein; gemischt über drei
  Größen; teilweise Überschneidung mit Hinweis; Größer/Kleiner), Leicht großgeschrieben.

## Schwer: Wellengrößen festhalten (Stand 12.11.2026, seit 27.11.2026 ergänzt durch „Reihenfolge frei“ oben)
Die Größe wird beim Start einer Zählung festgelegt und in `FR.cm[c] = {lev, par, pk}` gespeichert und danach von `frRelevel` angepasst:
1. Die erste Zählung ist Größe 1 (bis 26.11.2026 blieb sie immer die größte Welle).
2. Im Auswahlmodus Welle antippen (Endpunkt; wird hervorgehoben), dann Zählweise wählen: Unterteilung genau eine Größe kleiner,
   Start automatisch am Start dieser Welle (`frStartSub`). Für die nächste, noch offene Welle gibt es einen eigenen Knopf.
3. Ohne Auswahl (`frMeta`): beginnt die Zählung in einer Welle einer bestehenden Zählung, ist sie eine Größe kleiner;
   sonst dieselbe Größe wie die Zählung, an die sie anschließt.
4. Löschen einer Zählung: ihre Unterteilungen bleiben und rücken eine Größe auf (mit Rückgängig).
`frSeries` sucht nur noch die übergeordnete Zählung (gewählt oder die Welle einer Zählung genau eine Größe größer).
Überschneiden sich zwei gleich große Zählungen, meldet die Prüfung das.

## Schwer: Prüfung von Unterteilungen (Stand 14.11.2026)
- Erreicht der letzte gesetzte Punkt einer Unterteilung das Ende ihrer übergeordneten Welle, muss die Unterteilung vollständig sein
  (alle Labels der Zählweise, z. B. ZZ-1/WC-1: Welle C fünfteilig). Sonst Befund am letzten Punkt, z. B. „Welle (c) endet hier,
  ihre Unterteilung braucht noch Welle 4 und 5“ (`frCheck`, Schleife über `kids`). Läuft sie über das Ende hinaus, ebenso.
- Seit 26.11.2026: Unterteilungen, die nur aus dem Start bestehen, werden nicht geprüft (vorher meldete die Richtungsprüfung ohne erste Teilwelle
  „falsche Richtung“). Text der Richtungsprüfung: „… beginnt in die falsche Richtung: Die erste Teilwelle läuft gegen die Welle. Sie muss in
  dieselbe Richtung laufen wie die Welle selbst.“ Befunde zu Unterteilungen tragen `S`, `k`, `sub`, `pids` (Hervorhebung).
- Eine Unterteilung, die vor dem Ende der übergeordneten Welle aufhört, bleibt als angefangene Zählung erlaubt. Fehlt nur das letzte
  Label und liegt der letzte Punkt vor dem Wellenende, endet sie wie bisher am Ende der Welle darüber (`endImpl`).

## Testzugriff und Touch-Test
- `PGS` (globale Variable) gibt Testzugriff auf die laufende Runde von „Wie geht es weiter?“:
  `PGS.R` (Kursdaten), `PGS.FR()` (Schwer-Zustand), `PGS.levels()` (Wellengröße je Zählung), `PGS.fadd(z,i,t,p,c)`,
  `PGS.show(t,p)`, `PGS.setTf(h)`, `PGS.X/Y` (Bildschirmkoordinaten), `PGS.lbx()` (Flächen der Labels im Schwer-Modus).
- Touch-Test Schwer (seit 14.11.2026): `node tests/schwer-touch.js [Runden]` (Playwright; `PWCH=chrome` bzw. `msedge` für einen
  installierten Browser). Echte Tipps auf Handy, iPad und PC: Reihenfolge der Labels in allen fünf Zählweisen (auch auf bestehenden
  Pivots, bei verschobener Seite und mit Tipp auf einen späteren Knopf der Label-Leiste), gemeinsame Pivots (Auswahl, Tipp auf
  Label, Ziehen nur des gewählten Labels) und die Regel „Unterteilung am Ende der Welle darüber muss vollständig sein“.
  Vor jedem Veröffentlichen von Änderungen an Schwer laufen lassen. Hinweis für Tests: Nach einem synthetischen Wisch mit Schwung
  verschluckt der Test-Browser den nächsten Tipp (Finger vor dem Loslassen ruhen lassen); der Click eines Touch-Tipps kommt verzögert.
  Seit 27.11.2026 holt der Test vor jedem Tipp auf ein Label dieses Label ins Bild: `at()` hält nur den Punkt sichtbar, das äußere Label eines
  Stapels lag nach dem zufälligen Scrollen manchmal über dem Bildrand, der Tipp wurde still übersprungen und das Ziehen griff die noch gewählte
  kleine Welle (Fehlalarm „Ziehen der großen Welle hat das Label der kleineren mitbewegt“, kein Fehler der App).
