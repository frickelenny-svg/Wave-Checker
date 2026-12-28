# „Eigenen Chart prüfen“ – Übergabe (Stand 26.11.2026)

Kurzfassung für einen neuen Chat. Genaue Regeln, Schwellen und Messwerte: [eigener-chart-details.md](eigener-chart-details.md), Gestaltung in DESIGN.md.

## Aufbau und Ablauf

Kein Spielmodus (keine Punkte, Serie, Ränge, Tutorials), ohne KI und ohne Server. Das Bild bleibt im Browser. Code (seit 26.11.2026 aufgeteilt): Hochladen/Zuschneiden in `js/modi/eigener-chart.js`, Bilderkennung (`ocKerzen`, `ocPath`) in `js/modi/eigener-chart-erkennung.js`, Zählen, Einrasten, Prüfen und Export in `progn` (`js/modi/prognose.js`).

| Schritt | Funktion | Was passiert |
|---|---|---|
| Hochladen | `ownChart()` | Dateifeld bzw. Ziehen (PNG/JPG), Tipp „Zeichnungen ausblenden“ (`.octip`), Hinweis `OCNOTE` |
| Zuschneiden | `ocCrop(im,u)`, `ocSuggest(im)` | Vorschlag = vorgewählter Rahmen (ohne Achsen, Legende, Leisten), anpassen oder neu ziehen, „Ganzes Bild“; höchstens `OCMAX` = 2000 px |
| Kerzensuche | `ocKerzen(k)` (aus `ocPath`) | Kerzenfarben, lokaler Hintergrund je 16-px-Kachel, nur Säulen in Kerzenfarbe → Maske für die Strangwahl; Rückfall auf den alten Weg ohne Kerzen |
| Verlauf erkennen | `ocPath(IMG)` | je Bildspalte Hoch/Tief → `IMG.path` {hi, lo, man}, `IMG.auto`, `IMG.cw` (Kerzenbreite), `IMG.ax` (Rahmen/Achsen), `IMG.q` (Qualität) |
| Zählen | `progn({img:IMG},'schwer')` | Bedienung wie „Wie geht es weiter?“ Schwer (Zeichnen/Auswählen, Unterteilungen) |
| Darstellung | `pic()`, `ocCandles()`, `ocG()` | Bild als `<image>`, Regler „Bild blasser“ (0–100 %), Verlauf als Kerzen: seit 26.11.2026 jede erkannte Kerze 1:1 (`IMG.cdl`), Zoom ändert nur Breite und Abstand; Spaltengruppen mit fester Breite nur im Rückfall und für Nachgezeichnetes |
| Steuerung | `zoomX`, `zoomAt`, `clampSc`, `imFit`, `imClamp` | Mausrad streckt die Zeitachse, Strg+Mausrad/+/− zoomen, Ziehen verschiebt, Streifen unten (Modus `ax`), Bild immer randfüllend und begrenzt |
| Einrasten | `imgSnap(px,py,o)` | Wendehoch/-tief auf `IMG.path`, seit 26.11.2026 auf Docht und Hoch/Tief der erkannten Kerze |
| Nachzeichnen | `ocApply(S)` | Strich ersetzt nur die gezeichneten Spalten (`man` = 1); ein Strich = ein Schritt für Rückgängig |
| Prüfen | `imgVerify()`, `frCheck`, `ocSub`/`ocZig`/`ocFit` | Regeln (rot), Warnsignale/Faustregeln, Unterteilung per ZigZag (orange „Prüfe die Subwellen“, „Automatisch erkannt“, nie harte Regel); Befunde zu selbst gezählten Unterteilungen: Welle rot hinterlegt (`.pgeb`), Punkte markiert. Unterteilungen nur mit Start werden nicht geprüft (26.11.2026) |
| Prüfen gesperrt | `ocWhy()` | konkreter Grund unter dem Knopf (`#pgwhy`) |
| Export | `ocPng()`, `ocSave`, `ocShare` | PNG mit Bild, Labels, Linien, Fazit. Label-Stapel am Rand wachsen nach außen statt über den Punkt, das Bild bekommt dafür oben bzw. unten mehr Platz (`EXR`, seit 27.12.2026; vorher abgeschnitten). In App und Vorschauen bleiben sie nach innen geschoben, seitlich rücken Stapel überall nach innen |

Testzugriff: `PGS.img`, `PGS.res`, `PGS.ocG()`, `PGS.snapAt`, `PGS.X/Y`, `PGS.Tof/Pof`, `PGS.view()`, `PGS.zoom()`, `PGS.lastPng`.

## Bedienung beim Nachzeichnen, Rückgängig/Wiederherstellen (seit 27.11.2026, Lenny, Video)

- **Verschieben beim Nachzeichnen**, ohne den Modus zu verlassen: Streifen unten ziehen streckt/staucht, Mausrad streckt/staucht, Strg/Cmd + Mausrad und + / − zoomen, rechte Maustaste oder Leertaste (gehalten, `SPK`) + Ziehen verschiebt, am Handy/iPad zwei Finger (Strich wird dabei verworfen). Ein Finger bzw. linke Maustaste zeichnet. Ein Tipp setzt beim Nachzeichnen nie einen Punkt. Beim Start der Hinweis „Zum Verschieben: Leertaste halten bzw. mit zwei Fingern ziehen.“ Rechte Maustaste und Leertaste verschieben im Bild auch sonst (`panB` in `bindChart`).
- **Rückgängig/Wiederherstellen** (`frDo`, `frUndo`, `frRedo`, `HIS`): Pfeil-Knöpfe `[data-ur="u|r"]` in der Werkzeugleiste am Chart (in „Wie geht es weiter?“ Schwer in der Leiste unten, `urBtns`), ausgegraut ohne Schritt; Strg/Cmd+Z, Strg/Cmd+Y bzw. Strg/Cmd+Umschalt+Z. Schnappschuss des ganzen Stands (Punkte, Größen `FR.cm`, laufende Zählung, Verlauf `IMG.path`), gemerkt nur wenn sich etwas ändert. Erfasst: Strich, Punkt setzen, verschieben, umbenennen, Unterteilung beginnen, Größe ändern, Zählung löschen (auch „Rückgängig“ im Hinweis danach), Neu setzen, Erkannten Verlauf wiederherstellen. Bis 100 Schritte, gilt bis zum nächsten Bild (bzw. in „Wie geht es weiter?“ Schwer bis zur nächsten Runde). „Zurück“ in der unteren Leiste ist entfallen. Testzugriff `PGS.his()`, `PGS.undo()`, `PGS.redo()`.
- Test: `node tests/rueckgaengig.js` (Playwright, Handy/iPad/PC, rund 30 s je Gerät).

## Speichern, Öffnen, Vorlage (seit 04.12.2026, Lenny; Details in docs/community.md, „Chart-Galerie“)
- „Speichern“ (`#ocgal`, nur mit `CM_ON`) legt den Chart in „Meine Charts“ ab: Bild ohne Labels, `ocData()` (vor dem Prüfen ohne Befunde, `res` null),
  Verlauf und Kerzen als Daten (`glPathOut`). Öffnen (`glOpen`) baut `IMG` aus dem gespeicherten Bild in der Größe der Zählung (w × h), übernimmt
  Verlauf und Kerzen (`glPathIn`; nur ohne gespeicherten Verlauf läuft `ocPath`) und stellt die Zählung über `progn({img, count})` wieder her
  (am Ende von `progn`, über `frLoad`; Richtung Hoch/Tief aus dem Nachbarpunkt, Größen aus `lev`).
- `IMG.gal` = {id, title, counter, origin}: geöffneter Chart (Speichern ersetzt ihn; `backTarget` führt zurück zur Galerie), `IMG.tmpl` = {D, by, on}:
  Vorlage einer fremden Zählung, gezeichnet von `glTpl` in `pic()` vor den eigenen Labels.

## Bereich „Meine Charts & Prognosen“ (seit 05.12.2026 abends, Lenny; Details in docs/community.md, „Private Prognosen“)
- Mit `CM_ON` heißt der Einstieg auf der Startseite „Meine Charts & Prognosen“ (Untertitel „Chart prüfen, speichern, Prognosen verfolgen“); `ownChart` zeigt über
  dem Hochladen die Reiter „Chart prüfen“ · „Meine Charts“ · „Prognosen“ (`mcTabs('own')`), der Link „Meine Charts“ unter dem Hochladen ist weg. Ohne `CM_ON` bleibt
  alles wie vorher („Eigenen Chart prüfen“, keine Reiter).
- Nach dem Prüfen steht im Ergebnis zusätzlich „Als Prognose speichern“ (`#ocfc` → `mcFcFromCheck(IMG, ocData())`): Chart in „Meine Charts“ speichern bzw. aktualisieren,
  dann das Formular „Neue Prognose“ mit angehängtem Chart.

## Kerzensuche (`ocKerzen`, seit 25.11.2026)

Anlass: Discord-Feedback (CoreWeave in Originalgröße, `tests/faelle/coreweave-original.png`): waagerechte Treppen entlang von Fibonacci-Boxen, flacher Verlauf auf Fib-Linien. Ursache im alten Weg: Kerzen in halbtransparenten Boxen verschwanden mit der Zonenfarbe, übrig blieben Box-Kanten und Fib-Texte in Kerzenrot.

1. **Lokaler Hintergrund:** je 16-px-Kachel die häufigste Farbe (Fotos: alle Pixel nahe daran). Kandidaten je Pixel: Charthintergrund plus 3 × 3 Kacheln. Kachelfarben, die selbst Kerzenfarbe sind, fallen weg.
2. **Kerzenfarben:** Striche (senkrechte Läufe), gruppiert nach Richtung vom Charthintergrund aus (Farbfächer, häufigste zuerst), Bezug 90-%-Wert. Höchstens zwei, die zweite mit anderer Richtung.
3. **Kerzenpixel relativ:** Pixel − Hintergrund = s × (Kerzenfarbe − Charthintergrund), s 0,5–1,35. Eine Box über der Kerze verschiebt Kerze und Hintergrund gleich. Pixel auf einem Hintergrund (auch Box-Füllung) sind nie Kerze. Blasse Dochte wachsen senkrecht weiter.
4. **Nur Säulen:** dünne waagerechte Stücke, senkrechte Box-Kanten, gepunktete Linien, Kreis-Labels, Beschriftungsketten und die äußersten 2 Bildzeilen fallen weg.
5. **Danach in `ocPath`:** Strangwahl mit billigem Auslassen und Belohnung langer Säulen, dünn besetzte Stellen weg, Lücken linear ergänzt (`IMG.ip`), unsichere Bereiche `IMG.uns` → orange im Chart, „Erkennung zu … % sicher“.
6. **Liniencharts:** nur mit gefüllten Zonen über die Farbmaske, sonst der alte Weg.
7. **Ränder (26.11.2026):** Die Zeitachse zählt nur mit gleich hohen Formen (Ziffern), sonst schnitt eine Reihe Kerzenstücke an der gepunkteten Preislinie den Kurs unten ab. Graue Kerzen ab s 0,42, Dochte über Zonenränder hinweg, dünne Balken auf kleinen Bildern sind keine Schrift. Randtest in `tests/verlauf.js` (`rand`, auch mit Zuschnitt-Vorschlag).

Messung (40 Generatorbilder, Skript nur im Arbeitsordner): Kerzen/OHLC 97 % genau statt 92 %, Ausschlag-Spalten 435 statt 1539.

Weitere Filter (26.11.2026): Farbsaum (Kerzenpixel, umgeben von mehr als dreimal so vielen kräftigen andersfarbigen Pixeln), alte Label-Gruppen mit mehr kräftigen Fremdpixeln als Kerzenpixeln, Legende in Kerzenfarbe (Säulen ganz über der Unterkante der Legendenschrift `LT`), Textzeilen der alten Regel nur im oberen Viertel. Lücken in einer Säule bis 10 px ohne Hintergrund (Linie kreuzt) bzw. bis 20 px aus Zonenpixeln werden überbrückt. s 0,42 nur für unbunte Kerzen auf Screenshots.

## Kerzen 1:1 (`IMG.cdl`, seit 26.11.2026)

- `ocPath` baut im Kerzenmodus je erkannter Kerze {a, b, xc (Docht), hi, lo, o, c, up}. Kerze = zusammenhängende Spalten mit Verlauf (ohne ergänzte).
- **Kerzenabstand:** aus der Regelmäßigkeit der Hoch/Tief-Sprünge zwischen Spalten (kleinste Verschiebung 2–40 mit mind. 85 % der stärksten Selbstähnlichkeit), sonst aus den Formen ab 3 px Höhe (`KZ.P`). Lange Stücke werden im Abstand geteilt.
- **Dichte Charts** (PayPal: mehrere Kerzen je Bildspalte, Hoch/Tief ändern sich fast jede Spalte, keine Regelmäßigkeit, lückenlos): schmale Kerzen fester Breite 2 Spalten (`d:1`), Docht = Extrem, Körper aus erster/letzter Spalte. Nie Sammelkerzen über mehrere Wellen.
- **Körper:** Zeilen mit mind. 2 Spalten Kerzenfarbe; OHLC: Eröffnung = Strich links, Schluss = Strich rechts. **Richtung:** grünere Farbe steigend; unbunt: kräftiger steigend.
- `ocCandles` zeichnet jede Kerze genau einmal; Zoom/Strecken ändern nur Breite und Abstand. Rückfall (keine Kerzen, Linienchart) und Nachgezeichnetes: Spaltengruppen mit fester Breite `ocG()` = `IMG.G0`.
- `imgSnap` setzt einen Treffer in einer erkannten Kerze auf deren Docht und Hoch/Tief.

## Kurzes Ergebnis, Teil-Zählungen, Teilen (seit 20.12.2026, Lenny: fremde Zählungen auf X prüfen)

- **Befunde (`imgVerify`):** Liste `m.F` = Regelverstöße (aus `frErrs`), dann Warnsignale zur Unterteilung (`ocSub`, Feld `sh` = kurzer Satz), dann andere
  Warnsignale; je Befund Nummer `n`, Farbe (`OCFB` bzw. `OCFW`), Welle `band` [t0, t1], Punkte `pids`, Grenzlinien. Kurze Sätze: `e.sh` aus `frCheck`
  (Unterteilung), Regelname bei harten Regeln, `subRule(…, noIn=1)` bei Teilwellen. Faustregeln (`lvl:'o'`, `imgFaust`), geprüfte Muster und nicht prüfbare
  Regeln stehen in „Details (Faustregeln)“. Chart: `ocBadges` (Lage in `m.FB`), Tipp im Chart nach dem Prüfen `ocHit` (Nummer, Grenzlinie → Meldung, Welle),
  `ocFocus(i, zurListe)`; `ocQuiet` verhindert, dass der Schritt-Fokus die Liste nach dem Markieren wieder ins Bild holt. Grenzlinien je Wellengröße (`m.lv`).
  `IMG.res` = {rows (mit Muster `m`), ok, state, sum, head, lines, F}; `PGS.res` zusätzlich `warn`, `faust`, `na`, `F`, `share()`.
- **Teil-Zählungen:** Eine Zählung im Bild darf mit jedem Label bis zum vorletzten beginnen (`frImax`, Leiste „Beginnt mit:“). `frSeries` setzt `S.o` = Label
  des ersten Punkts (Punkte `ps` ab dort), `frPv` normiert mit der Richtung der ersten gezählten Welle und dem ersten Punkt als Bezug (`v[j]` undefined vor `o`).
  `frRule`: Regel mit gelesenem Punkt vor `o` = „nicht prüfbar“ (`na`). Gelesene Punkte je Regel `pgRuleIdx` (aus dem Code der Regel, bei Regeln mit
  Hilfsgrößen Feld `ix`, z. B. WX-2 in `js/regeln/kombination.js`). Gilt für alle Muster und Wellengrößen; das Spiel („Wie geht es weiter?“) bleibt unverändert.
  Beispiel: Ende A → B → C mit C ohne neues Extrem ist als Running Flat möglich, also kein Fehler.
- **Teilen (`ocShare`):** Kurzfassung `ocShareText` (Sprache der App, ohne Link und Regel-IDs, höchstens 250 Zeichen), sofort im Klick in die Zwischenablage
  (`ocCopy`), dann Bild; mit `navigator.canShare({files, text})` Teilen-Menü mit beidem, sonst Bild speichern. Testzugriff `PGS.lastShare`.
- **Vorschauen (`zlFill`):** Bezugsbreite `min(720, 2,2 × Breite)`, als Ganzes verkleinert; Grenzlinien ohne Text (Tooltip), nur die größte Wellengröße.
  Galerie-Titel (`glTitle`): Muster der größten Zählung (`rows[0].m`, sonst Zählweise der größten Zählung).
- Test: `node tests/ergebnis-kurz.js` (Handy 390/PC × Deutsch/Englisch, rund 70 s).
- Anlass: das Ergebnis war zu lang (z. B. Gold mit Double Zigzag: 7 Zeilen „verletzt keine harte Regel“, 10 Faustregeln, lange Linientexte). Jetzt oben die Zusammenfassung
  („✓ Keine Regel verletzt · 2 Warnsignale“), darunter nur Regelverstöße und Warnsignale; Faustregeln, geprüfte Muster und „Nicht prüfbar ohne Welle …“ eingeklappt.
- **Neue Regel mit Hilfsgrößen statt `u[i]`: Feld `ix` mit den gelesenen Punkten ergänzen** (sonst stimmen Teil-Zählungen nicht).
- Damals angepasste Tests: `tests/subwellen.js`, `tests/unterteilung-muster.js`, `tests/unterteilung-richtung.js`.

## Ein Verstoß, eine Meldung; Mustername statt „Start–5“ (seit 24.12.2026, Lenny)

- **Anlass:** Welle (3) mit 1–5 unterteilt, Teilwelle 4 überschneidet 1: gemeldet wurden „Welle (3), innen: …“ und „Start–5: Welle 4 überschneidet Welle 1“.
- **Doppelte Meldung (`frOwnBad` in `frCheck`):** Hat die Unterteilung selbst einen Befund mit `st` ≤ 3 (harte Regel, Richtung wechselt nicht, Labels fehlen), entfällt der
  Regelbruch „Welle X, innen“ in der Zählung darüber; sie wird normal weitergeprüft (`fitQ`, Warnsignale, Zeile, Lernstand). „innen“ bleibt für: Zählweise nicht möglich,
  falsche Richtung, unvollständig, endet nicht am Ende der Welle, für sich regelkonform, aber nur als hier nicht erlaubtes Muster, automatisch erkannte Teilwellen.
- **Alle Befunde je Zählung (`e.more`):** Im Bild meldet `frCheck` jede fehlerhafte Unterteilung, nicht nur die erste. Verletzt die Zählung selbst eine harte Regel, kommen nur
  Unterteilungs-Befunde dazu, die bei jedem Muster dieser Zählweise gelten. „Wie geht es weiter?“ bricht wie bisher beim ersten Befund ab.
- **Namen (`frNames`, `frName`):** Titel des geprüften Musters ohne Klammer; kein Muster geprüft (nur Start, Labels fehlen, Richtung wechselt nicht): „Zählung 1-2-3-4-5“,
  „Zählung A-B-C“, „Dreieck“. Gleiche Namen: „Impuls in Welle (3)“, sonst „Impuls in Welle 3 von Welle (5)“, ohne Welle darüber „Impuls Nr. 1“. Verglichen wird mit allen
  Zählungen im Chart, auch den regelkonformen. Teil-Zählungen behalten „2–4“. `frWho` lässt den Namen weg, wenn der Satz mit dem Muster beginnt. Vor dem Prüfen (Leiste,
  Hinweis) steht die Zählweise (`frZw`: „setzt die Zählung 1-2-3-4-5 fort“).
- **Kurztext:** „Hauptwellen verletzen eine Regel“ nur, wenn ein Verstoß die größte Zählung selbst betrifft (`lev` des Befunds = Größe der Unterteilung bei „innen“).
- Die alten Sätze („Die Zählungen {0} ({1}) und …“) bleiben in `lang/`: gespeicherte Ergebnisse und das Spiel brauchen sie.
- Test: `node tests/ergebnis-doppelt.js` (Handy, iPad, PC × Deutsch/Englisch, rund 20 s je Gerät; mit `NUR` und `PORT` gleichzeitig).

## Hinweis „Diagonale erkannt“, schmale Leiste (seit 28.12.2026, Lenny)

- **Hinweis (`frDia`/`frDiaH`, `.ocdia`):** direkt unter der Zusammenfassung für jede Zählung 1-2-3-4-5 mit gesetzter Welle 5, die als Diagonale geprüft wurde (`S.dia` aus `frCheck`: alle Diagonalen mit denselben Befunden; nicht bei verletzter harter Regel der Hauptwellen). Kein Warnsignal, nicht im Bild und nicht in der Kurzfassung.
- **Art:** die Welle darüber entscheidet (Welle 1 → Leading, Welle 5 bzw. C → Beendende, ohne Welle darüber und kontrahierend „Leading oder Beendende“). Passt nach den Unterteilungen nur eine Art (z. B. Dreieck in Welle 4), gilt diese. Gibt es die Art in der Welle darüber nicht, gibt es keinen Hinweis. Testzugriff `PGS.res.dia`.
- **Falsche Stelle = Regelverstoß** (`frDiaAl`, in `frCheck`; nur im Bild): Bleibt nach den selbst gezählten Unterteilungen nur eine Art, die es in der Welle nicht gibt (Beendende in Welle 1, Leading in Welle 5 oder C), wird das als Verstoß in der Zählung darüber gemeldet („Warum?“: `DL-1`, `DB-1`), ohne Hinweis „erkannt“. Passen mehrere Diagonalen, gilt die an der Stelle erlaubte (Welle 5: Beendende statt Leading). Andere Stellen (Welle 3, A …) melden wie bisher die Regeln der Welle. „Wie geht es weiter?“ unverändert.
- **Leiste:** unter 500 px steht „Ändern“ statt „Zählung ändern“ (`.ocel`/`.ocek`), weniger Innenabstand; bei 130 % Schrift und 360 px ganz lesbar.
- Test: `node tests/diagonale-hinweis.js` (Handy/PC × Deutsch/Englisch, rund 2 min).

## Markierungen, unsichere Subwellen-Erkennung, Leiste, Wischen (seit 20.12.2026, Lenny)

- **Markierungen (`ocBadges`):** Die Kreise ①②③ sahen aus wie Teil der Zählung. Jetzt Fähnchen (abgerundetes Rechteck `OCMW` × `OCMH` mit Spitze nach unten,
  Text „!1“) in der Farbe des Befunds, alle in einer Reihe auf derselben Höhe (`ocMarkY` = TP + 5), je über der Mitte der Welle bzw. über dem Punkt. Von jedem führt eine
  gestrichelte Linie `.ocml` (Farbe `cl`) senkrecht bis knapp über den Kurs (oberster Kurspunkt der Spalte in der Wellenmitte) bzw. den Punkt; die Hervorhebung der
  Welle bleibt. Überlappen sich Fähnchen, rücken sie seitlich auseinander (Mindestabstand Breite + 4, danach ins Bild geschoben), die Linie knickt kurz unter dem
  Fähnchen zur Stelle ab. Im Bild zum Teilen (`ocPng`, `EXP`) dieselben Fähnchen. Tipp auf ein Fähnchen: `ocHit` über `m.FB`.
- **Unsichere Erkennung (Anlass: Gold-Chart von ElliottWaveSpot, Fünfer-Unterteilung in Welle 3 nicht gefunden, nachgezeichnet schon; das Bild liegt nicht im
  Projekt, Nachbau `tests/faelle/gold-ews.js`):** Ursache: `ocZig` arbeitet je Bildspalte. Bei vielen dünnen Kerzen mit großer Spanne (Kerze ≥ rund 2 % der Welle)
  sah er schon innerhalb einer Kerze bzw. von Kerze zu Kerze Gegenbewegungen in der Größe der echten Wellen ii/iv; dann passte keine Fünfer-Unterteilung (alter Stand
  im Nachbau: „Welle 3 wirkt eher dreiteilig“). Labels, Kanal und Wasserzeichen störten im Nachbau kaum. Jetzt:
  1. `ocZig` wendet nie innerhalb der Kerze, die das Extrem gesetzt hat (`ocCix` = Kerze je Spalte aus `IMG.cdl`; nachgezeichnete Spalten einzeln).
  2. Unruhige Welle (`ocNoise`: Median der Kerzenspanne ≥ 1,2 % der Welle, nicht überwiegend nachgezeichnet): zweiter Versuch auf dem geglätteten Verlauf
     (`ocSmooth`: Mitte je Spalte, gleitendes Mittel über rund 3 Kerzen, wie ein nachgezeichneter Strich).
  3. Passt dann noch nichts und ist der Verlauf unsicher (Kerzenspanne ≥ `OCNZ` = 2 % der Welle, ≥ 15 % unsichere bzw. ergänzte Spalten, weniger als 4 Kerzen je
     Teilwelle oder `IMG.q.low`; nachgezeichnet = sicher): kein Warnsignal, sondern der neutrale Hinweis „Teilstruktur von Welle 3 nicht sicher erkennbar. Zum Prüfen
     nachzeichnen?“ (`.ochint`, Feld `uns` in `ocSub`, `m.hint`, `PGS.res.hint`). Ohne Nummer, ohne Markierung, nicht in der Zusammenfassung, im Bild, in
     der Kurzfassung und in `rows`. „Nachzeichnen“ (`data-ocnz`) öffnet die Zählung wieder mit dem Werkzeug Nachzeichnen, die Welle ist hinterlegt (`m.trw`, `.octrw`).
  Liniencharts (ohne `IMG.cdl`) gelten als ruhig (die Spanne einer Spalte ist dort nur die Strichstärke).
- **Leiste nach dem Prüfen (`ocDock`, `ocMenuBind`):** vorher sieben Knöpfe (am Handy fast die halbe Höhe). Jetzt eine Zeile: „Speichern ▾“ (In „Meine Charts“
  speichern bzw. Gegenzählung posten · Als Bild speichern · Als Prognose speichern), „Teilen ▾“ (Teilen · In Community teilen), „Zählung ändern“. Ohne Community
  ist der Knopf direkt „Als Bild speichern“ bzw. „Teilen“. Die Einträge behalten ihre ids (`ocgal`, `ocsave`, `ocfc`, `ocshare`, `occm`) und liegen in
  `.ocpop` (`role=menu`, Knopf `aria-expanded`), schließen mit Esc, Tipp daneben bzw. Auswahl, bleiben im Bild (`translateX`). „Neues Bild“ (`#ocnew`) steht unter
  dem Ergebnis und nur bei einem noch nicht gespeicherten Chart (kein `IMG.gal`; nach dem Speichern in `glSave` ausgeblendet).
- **Teilen am PC (20.12.2026, Lenny: Windows/Chrome öffnete das Windows-Teilen-Fenster, das nur den Text übernahm, dessen Kopier-Symbol die Zwischenablage leerte):**
  System-Teilen (`ocShare`, Bild + Kurzfassung) nur, wenn `ocSys()`: grober Zeiger (Touch) und `navigator.canShare` mit Dateien. Sonst hat „Teilen ▾“ die Einträge
  „Bild kopieren“ (`#ocimg`, `ocImgCopy`: `navigator.clipboard.write([new ClipboardItem({'image/png': ocPng()})])`, das PNG als Promise, damit write() noch im
  Klick läuft; Meldung „Bild kopiert. In X einfügen (Strg+V), dann Text kopieren?“ mit Knopf `#octxt2`, 12 s sichtbar), „Text kopieren“ (`#octxt`, `ocTxtCopy`),
  „Bild herunterladen“ (`#ocdl` = `ocSave`), „In Community teilen“. Lehnt der Browser das Bild ab: herunterladen mit Hinweis (`PGS.lastShare.via` = 'save').
  Tests: `tests/ergebnis-kurz.js` (Bild in der Zwischenablage, dann Text), `tests/ergebnis-markierung.js` (Einträge, Text, Herunterladen, Rückfall, Handy-Teilen).
- **Wischen (`ocPage`, `ocFling`):** Ein Finger verschiebt das Bild in alle Richtungen (`touch-action:none`); was `imClamp` senkrecht nicht mehr zulässt, scrollt
  in derselben Bewegung die Seite (`scrollBy`), beim Loslassen mit Schwung (Geschwindigkeit der letzten 100 ms, Abklingen 0,995 je ms, nicht bei reduzierter
  Bewegung). Nicht hineingezoomt scrollt senkrechtes Wischen also sofort die Seite. Waagerecht bleibt Zeitachse, Maus unverändert.
- Test: `node tests/ergebnis-markierung.js` (Handy 390/PC, rund 50 s; `SHOTS=Ordner`).
- **Tests tippen erst den Auswahl-Knopf** („Speichern ▾“ bzw. „Teilen ▾“), dann den Eintrag. Damals angepasst: `galerie.js`, `meine-prognosen.js`, `zaehlung-teilen.js`, `eigener-chart.js`, `subwellen.js`, `ergebnis-kurz.js`.

## Prüfung von Unterteilungen (Stand 26.11.2026)

- **Selbst gezählt (`frCheck`):** Unterteilungen, die nur aus dem Start bestehen (Welle antippen + Zählweise, dann nichts), werden nicht geprüft; vorher meldeten sie „beginnt in die falsche Richtung“. Text der Richtungsprüfung: „Die erste Teilwelle läuft gegen die Welle. Sie muss in dieselbe Richtung laufen wie die Welle selbst.“ Befunde markieren die Welle rot (`.pgeb`, `m.ew`) und alle Punkte der Unterteilung. Bei einem Regelbruch werden alle erlaubten Teilmuster mit Grund genannt.
- **Automatisch (`ocSub`/`ocFit`):** immer alle Muster, die `PGCHK` (`PGSUB` plus Double Zigzag in Diagonalen) an der Stelle erlaubt; nur Warnsignal („Automatisch erkannt, kein Regelverstoß“), nie harte Regel. Messtoleranz `OCTOL` = 1,5 px (`ocFails`): Ein Muster passt auch mit einem Wendepunkt bis 1,5 px höher bzw. tiefer. Anlass: (b) pixelgenau auf dem Start, Regular und Expanded Flat scheiterten beide.
- **Meldungen:** Teilwellen mit Ebene (`subRule`: „Teilwelle (b) in Welle B überschreitet den Start von Teilwelle (a)“), Liste „Geprüft: als Zigzag nicht (…); als Regular Flat nicht (…)“ (Feld `tried`; bei nur einem Muster mit Regelbruch ohne Liste).
- Korrekturwellen finden fast immer ein erlaubtes Muster (oft Double Zigzag), Warnsignale dort sind selten; das ist nach dem Regelwerk richtig.

## Wellengrößen und Farben (sechs Größen seit 26.11.2026 abends, DESIGN.md, [wie-geht-es-weiter.md](wie-geht-es-weiter.md) „Schwer: sechs Wellengrößen“)

Sechs Größen (vollständige Elliott-Schreibweise): ① Ⓐ (Kreis `#1E5EFF`, weiß), (1) (A) `#4A7DFF`, 1 A `#6F96FF`, ⓘ ⓐ (Kreis `#93B0FF`, neu), (i) (a) `#B5C9FF`, i a `#D4E1FF` (Schrift ab Größe 2 `#0B1B3A`). Klassen `.wlv1–6`, `.wt1–6`, `.wpt1–6`, Legende `details.pglg` (`.wlg1–6`, am Handy eingeklappt). Die Größe folgt aus der Verschachtelung, nicht aus der Reihenfolge (`frRelevel`); von Hand „Größer“/„Kleiner“ über die schwebende Leiste am gewählten Label (`frSelBar`, mit Löschen). Prüfung (harte Regeln, `ocSub`) läuft auf allen Größen, Teilwellen werden mit der Schreibweise der nächsten Größe genannt (`subRule`, höchstens Größe 6). Fehler bleiben rot ohne Farbfeld.
- Discord-Video 26.11.2026 abends: Eine laufende Zählung der feinsten Größe ließ sich mit iv und v rechts außerhalb der hervorgehobenen Welle nicht
  fortsetzen („Mehr als fünf Wellengrößen werden nicht unterstützt“). Ursache: Rechts daneben lag eine Nachbar-Zählung mit eigener Unterteilung; iv/v
  machten sie zur Unterteilung der laufenden Zählung, ihre Unterteilung hätte eine Größe mehr gebraucht, `frRelevel` nahm alles zurück und `frAdd` den
  Punkt wieder weg. Seit dem Fix wird ein Punkt immer gesetzt; mehr als sechs Größen werden auf 6 begrenzt, mit Hinweis (`FRTOO`). Test: `tests/groessen-leiste.js`.

## Chart-Erkennung (`ocPath`) – bisheriger Weg (liefert Rahmen, Achsen, Legende, Kästchen und Linien; Rückfall ohne Kerzen)

Reihenfolge im Code:

1. **Hintergrund:** globaler Modus `G`, dann je 48-px-Kachel der häufigste Farbton, nur aus Pixeln innerhalb des Rahmens. Kontrastschwelle `T` aus p98.
2. **Rahmen `AX`:** Leisten der Oberfläche am Bildrand (Zeilen/Spalten zu unter 35 % in Farbe `G`) fallen weg.
3. **Zonen:** gefüllte Flächen (16-px-Kacheln bzw. pixelweise gleichfarbige Flächen ab 40 × 8 px) gelten als Hintergrund, ihre dünnen Ränder fallen mit weg.
4. **Lange Linien:** waagerecht ab 35 % Breite, senkrecht ab 90 % Höhe (Gitter); Kreuzungen mit Kerzen bleiben.
5. **Gezeichnete Linien (Hough):** dünne Pixel stimmen für Geraden bis 58° ab, Ausgleichsgerade, ab 6 % Breite. Entfernt nur, wenn der Kurs in mindestens 60 % der Spalten woanders liegt. Dabei zählen andere gefundene Linien und Pixel weiter als 50 % der Höhe weg nicht (sonst verschwanden gerade Kursstücke im Linienchart).
6. **Kästchen:** Rechtecke mit Schrift (auch runde Ecken, angrenzender Kurs, fehlende Unterkante). Große Rahmen ohne Schrift (`zbox`) verlieren nur ihre Kanten.
7. **Formen und Gruppen:** Achsen an ausgerichteter Schrift (Preisachse: gleiche linke/rechte Kante und gleichmäßige Abstände; Zeitachse: gleiche Unterkante). Dahinter darf nur Schrift liegen.
8. **Labels:** kleine Gruppen direkt über bzw. unter dem Kurs. Randbänder oben, unten und rechts (`bands`/`cut`). Textzeilen im ganzen Bild als Ketten kleiner Formen.
9. **Kursfarbe (`pal`/`pcol`):** aus senkrechten Strichen (Kerzen, Balken), über die Breite verteilt. Bei hoher Abdeckung (`palS`) zählen nur Stränge in Kursfarbe.
10. **Strangwahl (Viterbi):** je Spalte ein Strang. Sprung kostet 0,6 × (Höhe − 3), Auslassen einer Spalte kostet 6. Danach Inseln und Ausreißer weg, blasse Dochtspitzen bis 6 px (nur innerhalb `AX`).
11. **Qualität:** `IMG.q` = {cov, draw, low}. Hinweis `.ocq` bei Abdeckung unter 80 % oder entfernten Zeichnungen ab `Q_DRAW` = 0,8 % der Fläche.

## Probierte Ansätze: was ging, was nicht

| Ansatz | Ergebnis |
|---|---|
| Pauschale Textregel („kleine Gruppe = Schrift“) | verwarf auf kleinen Bildern ganze Kerzenreihen → ersetzt durch gezielte Label-, Rand- und Textzeilen-Regeln |
| Strang je Spalte nach gleitendem Median | sprang in Legende und Labels → ersetzt durch Viterbi-Weg |
| Viterbi ohne Auslassen (Sprung 2 × Höhe) | blieb bei dünnen OHLC-Balken auf einer durchgehenden Trendlinie (Lumen) → Auslassen erlaubt, Sprungkosten gesenkt |
| Kursfarbe = häufigste Farben der Hauptgruppe | Trendlinien und Labels landeten in der Kursfarbe → Farbe aus der Form (senkrechte Striche) |
| Kursfarbe aus allen Strich-Pixeln | auf Fotos zu viele Mischfarben → nur kräftige Kernpixel |
| Hough-Linien: „Kurs woanders“ über alle Pixel | Legende und gepunktete Preislinie zählten als Kurs, gerade Stücke im Linienchart verschwanden → zuerst alle Linien sammeln, Fenster ±50 % der Höhe |
| Hintergrund je 48-px-Kachel über das ganze Bild | Kacheln am schwarzen Oberflächenrand machten den Chart daneben zu „Inhalt“ → Rahmen zuerst, Kacheln nur innerhalb |
| Zuschnitt-Vorschlag auf 900-px-Kopie | Achsenziffern zu blass, Achsen nicht erkannt → 1600 px |
| Achsen ohne Prüfung der Abstände bzw. „dahinter nur Schrift“ | OHLC-Balken und Kerzenteile galten als Achsenschrift → gleichmäßige Abstände; Ausnahmen nur für lange dünne Striche, gefüllte Kästchen und breite Zonen |
| Zonen nur über Kacheln ab 4 × 16 px | schmale Zonen (55 px) blieben → zusätzlich pixelweise |
| Mindestlänge gezeichneter Linien 12 % | kurze Fibonacci-/Trendlinien blieben → 6 % (Messung leicht besser) |
| Unterteilungsprüfung empfindlicher (`OCF` 1,0 bzw. „genau eine Schwelle“) | 13 % bzw. 26 % Fehlalarme → `OCF` 1,5 (2–4 % Fehlalarme, rund 20–35 % Erkennung dreiteiliger Wellen) |
| Kerzenfarbe nach RGB-Abstand gruppiert (Abstand 48) | blasse/unscharfe Kerzenpixel bildeten eigene Gruppen, Mischfarben wurden „Kerzenfarbe“ und passten zu Rahmen und Grau → Gruppierung nach Richtung vom Hintergrund |
| Farbgruppen in Bildreihenfolge, höchstens 16 | auf Fotos war die Liste schon mit Rauschen voll, bevor die roten Kerzen kamen → erst Fächer zählen, häufigste zuerst |
| Kerzenfarben nur mit gefüllten Körpern (3 × 3) | dünne Kerzen (Original 1921 px) haben keine Körper, Werkzeugleiste und VERKAUF-Kästchen schon |
| Vergleich nur mit dem nächstgelegenen Hintergrund | reingrüne Kerze neben roter Box passte nicht mehr → jeder Hintergrund, aber Pixel auf einem Hintergrund sind nie Kerze |
| Linienchart = eine lange Form | dicht gepackte Kerzen (verkleinertes Bild) sind auch eine Form → Strichlänge gegen Anstieg, Hauptfarben |
| Textzeilen der alten Erkennung ausschließen | ruhige Kerzenreihen galten als Schrift → eigene Kettenregel mit festem Abstand und Löchern |
| Alte Label-Regel ausschließen | verlor Kerzen in Zonen und das echte Hoch |
| Graue Kerzen allgemein ab s 0,42 | mehr Ausschläge auf farbigen Fotos → nur für unbunte Kerzenfarben |
| Zonenflächen (RMV 2) für die Kerzensuche freigeben | Reste von Preis-Kästchen am Rand → stattdessen Lücken aus Zonenpixeln in einer Säule überbrücken |
| Achsenprüfung „gleich hohe Formen“ auch für die Preisachse | Preisachse mit Kästchen wurde nicht mehr erkannt → nur für die Zeitachse |
| Kerzen je Zoom aus Spaltengruppen (`ocG` je Ansicht) | Anzahl änderte sich beim Strecken, verwirrend (Video Lenny) → Kerzen 1:1 aus `IMG.cdl` |
| Kerzenabstand aus den Formen bei dicht stehenden Kerzen | Formen hängen zusammen, Abstand 39 statt 1 Spalte, 56 Spalten breite Sammelkerzen über mehrere Wellen (PayPal, Screenshot Lenny) → Abstand aus der Regelmäßigkeit der Hoch/Tief-Sprünge, dichte Charts als schmale Kerzen fester Breite |
| Kerzenabstand aus allen Formen | Punkte und Splitter machten ihn zu klein, OHLC-Balken wurden zweigeteilt → nur Formen ab 3 px Höhe |
| Flat-Regeln ohne Toleranz („unter“ bzw. „über“ dem Start) | (b) pixelgenau auf dem Start: Regular und Expanded Flat scheitern beide, Warnsignal mit FR-2 (Discord) → 1,5 px Toleranz (`ocFails`) |
| Engere Farbtoleranz gegen Kreis-Labels | kostete auf Fotos Kerzen (91 → 69 %) |
| Strangwahl mit Auslassen 6 und Belohnung bis 6 | Kreis-Label mit Pixeln in jeder Spalte gewann gegen dünne Dochte (Allzeithoch fehlte) → im Kerzenmodus 2 bzw. 30 |
| Bild frei verschiebbar, nicht randfüllend | Bild ließ sich aus der Fläche schieben (Video Lenny) → fixiert |

## Testbilder und Tests

Feste Bilder liegen in `tests/faelle/`, die Erwartungen in `tests/faelle/faelle.json`:

| Bild | Inhalt |
|---|---|
| `legende-oben.png` | TradingView dunkel, Legende, Preisachse, Labels (App-Linie herausgerechnet) |
| `lumen-trendlinien.png` | Original: dünne weiße OHLC-Balken, lila Trendlinien, Kästchen |
| `paypal-preiskaestchen.png` | Original: Kästchen PYPL/52.84/44.31, gepunktete Preislinie, E/D-Symbole; dichter Chart (`dicht`, Wendepunkte (a), (b), iii, v) |
| `coreweave-zeichnungen-ganz.png` | Discord: ohne Zuschnitt, voller Zeichnungen, Zonen, Kästchen VERKAUF/KAUF |
| `coreweave-zeichnungen.png` | dessen vorgeschlagener Ausschnitt |
| `coreweave-original.png` | derselbe Screenshot in Originalgröße (1921 × 1276), Anlass der Kerzensuche |

Tests (alle Playwright, `NODE_PATH` und `PWCH=msedge` siehe Memory bzw. CLAUDE.md):

| Test | Prüft |
|---|---|
| `tests/verlauf.js` | feste Bilder: Verlauf am Kurs, keine Ausschläge, verbotene Bereiche, Vorschlag, Hinweis, Ränder (`rand`, auch im vorgeschlagenen Ausschnitt), Wendepunkte (`wendepunkte`, PayPal) |
| `tests/eigener-chart.js [Runden]` | Zufallsbilder (Generator `MK`: Kerzen/OHLC/Linie, hell/dunkel, Foto, Legende, Labels, Zeichnungen): Verlauf, Einrasten, Ziehen, Nachzeichnen, Prüfen, Export |
| `tests/struktur.js` | Unterteilungsprüfung: Fehlalarme, Erkennung dreiteiliger Welle 3 |
| `tests/subwellen.js` | Warnsignal-Texte, Überschrift, Hervorhebung |
| `tests/label-rand.js` | vier Labels übereinander ganz unten bzw. oben: vollständig im geteilten Bild, in der App, in Vorschauen und Vollbild |
| `tests/ergebnis-doppelt.js` | derselbe Verstoß nur einmal, Musternamen, Kurztext, gespeicherte Zeilen, Nummern im Chart |
| `tests/diagonale-muster.js` | richtiges Muster bei Diagonale, Flat, Dreieck; Double Zigzag in Welle 1, 3, 5 einer Diagonale |
| `tests/unterteilung-muster.js` | automatische Prüfung mit allen erlaubten Mustern: Screenshot-Fall (Expandierendes Dreieck, (b) genau auf dem Start), Zigzag/Flat/Dreieck ohne Warnsignal, Texte mit Ebene und Musterliste, Farben |
| `tests/unterteilung-richtung.js` | Zählung aus dem Discord-Screenshot (W-X-Y mit Unterteilungen, angefangene Unterteilungen nur mit Start): keine falsche Richtungsmeldung; Gegenprobe mit Text und Hervorhebung |
| `tests/verlauf-kerzen.js` | Kerzen 1:1: jede Kerze einmal, Anzahl bei Zoom/Strecken gleich, deckungsgleich mit bekannten Kerzen, höchstens 10 Spalten je Kerze (dicht 4), Wendepunkte als Hoch/Tief einer Kerze, Rückfall mit fester Breite |
| `tests/bild-steuerung.js` | Mausrad, Ziehen vs. Klick, Streifen, Grenzen, Deckungsgleichheit |
| `tests/bild-blasser.js` | Regler 0/50/100 %, Kontrast, Export |
| `tests/pruefen-nachzeichnen.js` | Tipp, Vorschlag, Grund unter „Prüfen“, Nachzeichnen, danach Prüfen |
| `tests/rueckgaengig.js` | Nachzeichnen mit Verschieben/Strecken zwischendurch (Streifen, zwei Finger, Leertaste, rechte Maustaste, Mausrad), Rückgängig/Wiederherstellen je Aktionsart, Tasten, 60 Schritte, neues Bild leert die Schritte |

Tests, die fertig zugeschnittene Bilder hochladen, müssen vor „Weiter“ auf `#ocall` („Ganzes Bild“) klicken, sonst greift der Zuschnitt-Vorschlag.

Für feste Vergleiche gab es ein Skript `bench2.js` (144 Generatorbilder: Verlauf je Kerze, Ausschläge, Einrasten mit harten Versätzen). Es lag nur im temporären Arbeitsordner. Stand: 96,3 % Verlauf, 37 Ausschlag-Spalten, 89,6 % Einrasten. Bei Bedarf als `tests/` neu anlegen.

## Als Bild teilen aus Galerie und Chat (seit 23.12.2026, Lenny)

Anlass: Um das Bild einer gespeicherten Zählung zu kopieren, musste man sie öffnen und neu prüfen. Außerdem stürzte X ab, nachdem Lenny ein im Chat kopiertes Bild eingefügt hatte.

**Gemessen** (Windows, Chrome mit Fenster, Zwischenablage von Windows ausgelesen, Bild 1608 × 864):

| Weg | Inhalt der Zwischenablage |
|---|---|
| „Bild kopieren“ nach dem Prüfen | PNG 1608 × 1235, 299 KB (Windows legt daraus zusätzlich Bitmaps an, 7,9 MB) |
| Chat-Karte und Vollbild, Rechtsklick → „Bild kopieren“ | nichts, der alte Inhalt bleibt stehen (die Zählung ist ein SVG mit `<image>`) |
| dort „Bildadresse kopieren“ | nur Text: signierte Adresse (515 Zeichen) des JPEG ohne Labels |
| Karte markiert, Strg+C | HTML (2,7 KB) und Text (Titel, Status), kein Bild, kein SVG |

In der Karte und im Vollbild steckt keine Daten-Adresse. Was beim Absturz in X eingefügt wurde, ist damit nicht belegt; Handy-Browser, Firefox und Safari sind nicht gemessen.

**Aufbau** (`js/ui/bild-teilen.js`): `tbJob(load)` lädt Bild, Zählung und Verlauf und ruft `prognStill({img, count, still:true}, 'schwer')` auf: eine unsichtbare Fläche in Seitenbreite, bei gespeichertem Prüfergebnis dieselbe Prüfung (`imgVerify`), dann `ocPng` und `ocShareText`. Regeln und Sprache sind die aktuellen. `tbFit` begrenzt auf 2400 px und 3 MB, nie kleiner als am Bildschirm. Verlangt der Browser am Handy einen frischen Tipp, erscheint „Das Bild ist fertig.“ · „Teilen“.

Test: `node tests/bild-kopieren.js` (Handy/PC, rund 25 s).

**Oberfläche:** Teilen-Blatt in „Meine Charts“ („Als Bild“: PC Bild kopieren · Text kopieren · Bild herunterladen, Handy Bild teilen · Bild herunterladen), Chat-Karte (`.dmimgb`) und Vollbild
(`.zlvimg`, auch bei Beiträgen). Geprüft wird nur, wenn `count.res` gespeichert ist; ungeprüft steht nur „Elliott-Wellen-Zählung, noch nicht geprüft“. Kein schema.sql, keine Function nötig.

**Regel:** `prognStill` läuft außerhalb der Seite, ohne Lernstand, Statistik und Pfad. **Neuer Nebeneffekt in `progn` bzw. `imgVerify` (Zählen, Speichern, globale Listener) → bei `ST` auslassen.**
Aufbau des Tests: `tests/community/charts.js`.

## Bekannte offene Probleme

- **Zufallstest streut:** `tests/eigener-chart.js 6` reißt in jedem Lauf einige Grenzen (zuletzt 3–7 Fehler; der Stand vor der Kerzensuche hatte mit den Zonen-Charts 10). Am häufigsten: Einrasten knapp unter 95 % bzw. 88 % mit Zeichnungen auf einem Gerät, einzelne Ausschläge, „Ziehen ins Leere“. `tests/struktur.js` liegt bei Fehlalarmen zwischen 0 und 6 % (Grenze 5 %), je nach Stichprobe.
- **Tipp auf vorhandene Labels:** schwankt zwischen rund 56 und 100 % je Lauf und Gerät; auch Liniencharts über den alten Weg betroffen.
- **Fotos mit weißen OHLC-Balken, Zonen und Zeichnungen:** die schwerste Gruppe (neu 86–100 % der Kerzen, alt 74–84 %), weiter Ausschläge; ebenso Foto-Liniencharts mit Zonen.
- **Reste hinter der letzten Kerze** (Kreis-Labels, Klammern von Fib-Beschriftungen) bleiben im Verlauf, liegen aber in orange markierten Bereichen.
- **Dochtspitzen direkt an Box-Kanten** werden teils abgeschnitten (Zonen-Chart in `verlauf-kerzen.js`: 92 % statt 95 % deckungsgleich).
- **Kreis-Labels in fast Kerzenfarbe** auf stark verkleinerten Bildern; Hohlkerzen (TradingView „Hollow candles“) nicht getestet.
- **Unterteilungsprüfung:** eine dreiteilige Welle 3 wird nur in rund 20–35 % erkannt (bewusst vorsichtig).
- **Achsenerkennung:** setzt ausgerichtete Schrift voraus; andere Plattformen als TradingView kaum getestet.
- **Leichte Verzerrung** bei sehr hohen bzw. flachen Bildern (Chartfläche in der Höhe begrenzt).
- **Laufzeit:** `ocPath` mit Kerzensuche rund 0,3–1 s für 2000-px-Bilder; auf alten Handys spürbar.
- **Material:** Originalscreenshot zu `legende-oben.png` fehlt; neue echte Problembilder in `tests/faelle` aufnehmen.
