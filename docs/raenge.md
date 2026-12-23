# Ränge: Seite „Meine Ränge“, Abzeichen, Aufstiegs-Ansicht

Ränge je Spielmodus, Level-Rang und Rang-Symbol: [startseite-navigation.md](startseite-navigation.md). Lernstand: [lernstand.md](lernstand.md).

## „Meine Ränge“ (seit 07.12.2026, Lenny; neu gestaltet 07.12.2026 abends nach Lennys Entwurf)
- `js/ui/meine-raenge.js`, Gestaltung DESIGN.md „Meine Ränge“. Einleitung „Verdiene Ränge pro Muster und Übung.“ (Datumshinweis und „Ein erreichter Rang bleibt“ entfallen).
- Krone: 7 Zacken = die 7 Kategorien aus `RCATS` (Grundbegriffe & Fibonacci, Impuls, Zigzag, Flats, Dreiecke, Diagonalen, Komplexe Korrekturen); Zacken gold ab Gold,
  „3 von 7“; alle 7 = `o.master` = volle Krone, „Elliott-Meister“, Konfetti (nicht bei reduzierter Bewegung). Die Spielmodi zählen nicht für die Krone.
- Eigene Palette nur auf dieser Seite (`body:has(#view .mr)` in `css/app.css`, überschreibt die Tokens samt Kopfzeile und Blatt): keine Blautöne, Weiß/Grau
  (#6B7280, #E4E6EB), Gold `--mrg` #F2B705 als einziger Akzent, gedämpfte Rangfarben (Bronze #B8733A, Silber #8C9AB0, Gold #D9A21B, Platin #3FA7B8, offen #C4C8D0), dunkel eigene Werte.
  Keine Baum-Begriffe („Baum“, „Stamm“, „Ast“), sondern „Basis“, „Kategorien“, „x von 13 mit Rang“.
- Aufbau (`#mrmap`): oben Basis = Grundbegriffe & Fibonacci (die 7. Kategorie ist kein Muster, nur Quiz; offen gestrichelt), gepunktete Goldlinie zur Krone (weiße Karte,
  Goldrand, „3 / 7 in Gold“, „Elliott-Meister“); links die 6 Muster-Kategorien, rechts die 6 Spielmodi (`MONAME`) als weiße Karten mit Rand/Medaille in der Rangfarbe
  und Balken zum nächsten Rang. Linien (`mrLines`, SVG `.mrlines`, neu gemessen per ResizeObserver): PC Krone zwischen den Spalten, Bögen zu jeder Karte; Handy Krone
  darüber, Linien als Bündel in der Lücke zwischen den Spalten. Rangfarbe bzw. grau gestrichelt. Hervorhebung nach Aufstiegen weiter über `ranks(fromLearn, hl)` (`.mrn.rkhl`).
- Vorschlagskarte `#mrsug` unter der Legende: `lsFocus` (wie „Größte Baustelle / Nächster Schritt“), Medaille in der Rangfarbe der Kategorie, Grund „Größte Baustelle ·
  62 % sicher“ / „Nächster Schritt · noch nicht geübt“ / „Schwächstes Muster · …“, Knopf „Üben“ (`#mrsugb`) = „Gezielt üben“ für dieses Muster.
- Tipp auf eine Karte (`mrOpen`): Fortschritt zum nächsten Rang (offene Anforderungen), Muster-Kategorie: Lernstand je Muster (Zeile → `lsShow`, „← Meine Ränge“
  öffnet wieder dieses Blatt, `mrBack`), häufigste Fehler mit „Warum?“, „Gezielt üben“ (schwächstes Muster der Kategorie), „Weitere Übungen“; Spielmodus: Fehler in
  diesem Modus, „… spielen“, „Gezielt üben“; Basis: Quiz. „Mein Lernstand“ (Kacheln, Heute fällig, Deine Woche) steht darunter; `lernstand()` und `?lernstand=1`
  führen hierher, das Rang-Blatt hat nur noch „Meine Ränge & Lernstand“.
- Test: `node tests/meine-raenge.js` (Playwright, Handy 390/PC, keine Ränge/gemischt/alles Gold, hell und dunkel, rund 35 s; `SHOTS=Ordner`; prüft auch Linien,
  Lage der Krone, keine Blautöne, weißen Hintergrund, Vorschlagskarte mit „Üben“). Angepasst: `tests/lernstand.js`,
  `tests/navigation.js`, `tests/rangaufstieg.js`.

## Neue Ränge: Abzeichen und Aufstiegs-Ansicht (seit 23.11.2026)
- `rankCheck` merkt jeden Rangaufstieg (neu oder verbessert, auch Elliott-Meister als `c:'m'`) in `localStorage`
  `waveChecker.rankNew` (`rnPush`). Steigt eine Kategorie erneut, bevor man hinschaut, wird ihr Eintrag
  erweitert (Bronze → Gold statt zwei Karten). Reihenfolge der Karten = Reihenfolge der Aufstiege.
- **Seit 07.12.2026 (Lenny: „Rangaufstieg“ kam nach jedem Neustart wieder, Hinweis ging nicht weg):** Format `{v:2, u:{Kategorie:{f,t,a}}, s:{Kategorie:
  gesehener Rang}, pa}`; neu = `u[c].t > s[c]` (`rnList`, `rnCount`). Jede Karte gilt beim Zeigen als gesehen (`rnSeen`), auch wenn man die Ansicht vorher
  verlässt. Ursache war der Abgleich im Konto (seit 03.12., derselbe Weg wie gegen den Level-Desync): `_jmax` nimmt bei Listen die längere, die nach dem
  Ansehen geleerte Liste `{l:[], pop:0}` kam bei jedem Start vom Server zurück (`pop` ebenso). Objekte aus Zahlen verschmelzen richtig, „gesehen“ geht nie
  zurück, schema.sql bleibt unverändert. Alte Daten `{l, pop}` werden einmal übernommen. **In `rankNew` (und allen FSKEYS) keine Listen, die schrumpfen sollen.**
- **Nachbesserung 07.12.2026 abends (Lenny: am PC kam „Rangaufstieg 1 von 2“ trotzdem bei jedem Klick und nach Neuladen):** eigentliche Ursache war `fsRun`
  (`js/community/fortschritt.js`): Die Antwort des Servers beruht auf dem Stand beim Absenden und überschrieb alles, was sich währenddessen im Browser
  geändert hatte (hier „gesehen“ beim Öffnen der Karte, kurz nach dem Laden läuft der erste Abgleich samt Laden von supabase-js); danach wurde dieser alte
  Stand ins Konto gespeichert. Jetzt führt `fsRun` solche Werte mit der Antwort zusammen (`fsMax` = `_jmax` im Browser, Serie vom Gerät) und speichert
  gleich noch einmal. **Gilt für alle FSKEYS.** Außerdem öffnet das Rang-Symbol immer das Rang-Blatt (`rkOpen`); neue Aufstiege stehen dort oben als
  Hinweis (`.rknewh`, „Ansehen“ = Karten) und gelten damit als gesehen (`rnSeenAll`), dazu `RNMEM` (gesehen in dieser Sitzung) als Rückfall.
  Test: `node tests/rang-gesehen.js` (zwei Browser, ein Konto, `progress_save` absichtlich 1,5 s langsam, PC → Handy und Handy → PC, rund 105 s).
- Handy (unter 700 px, seit 07.12.2026): keine Zahl, stattdessen wird die Medaille im Rang-Symbol rot (`.rknew`, `--notify`, Symbol weiß); PC/iPad Zahl wie bisher.
- Abzeichen (`rnBadge`, rot, Zahl, ab 10 „9+“) seit 30.11.2026 am Rang-Symbol in der Kopfzeile (`#rkb`, vorher Insel „Meine Ränge“ bzw. Station), Zahl auch im
  `aria-label`. Ploppt einmal auf, sobald es ins Bild kommt (`rnPop`, IntersectionObserver; `pa` = Zeitpunkt des zuletzt aufgeploppten Aufstiegs).
- Rang-Symbol (`rkOpen`): seit 07.12.2026 immer das Rang-Blatt (siehe oben). `ranksOpen()`: mit neuen Aufstiegen erst `rankUp(i)` (eine Karte je Aufstieg,
  Wischen bzw. Weiter/Zurück, Liste beim Öffnen bleibt fest), sonst direkt `ranks()`;
  „Alle Ränge ansehen“ → `ranks(fromLearn, hl)` mit kurz hervorgehobenen Karten (`.rkhl`).
- Test: `node tests/rangaufstieg.js [Runden]` (Playwright, Handy/iPad/PC): Aufstieg echt über `exSolved`, Abzeichen sichtbar oben
  rechts, Kontrast, Aufploppen nur einmal, Neuladen, Aufstiegs-Ansicht mit Text und Rängen, mehrere Aufstiege mit Wischen (CDP-Touch
  bzw. Maus) und Weiter, Hervorhebung, „9+“, reduzierte Bewegung, Handy rote Medaille, Abbrechen nach der ersten Karte. Abgleich zweier Geräte
  (gesehen am Handy → am PC weg, neuer Aufstieg am PC → am Handy): `tests/fortschritt.js`. Nach Änderungen an Rängen oder Startseite laufen lassen.
