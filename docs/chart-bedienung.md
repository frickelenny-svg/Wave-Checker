# Chart-Bedienung in den Spielmodi: Scrollen, Punkte setzen und ziehen, Labels, „Subwellen zählen“

Gestaltung: DESIGN.md, „Chart-Bildschirme: nichts springt“ und „Spielen ohne Scrollen am Handy“.

## Spielen ohne Scrollen am Handy (seit 17.12.2026, Lenny; Screenshots Marathon/„Muster erkennen – Schwer“)
Gilt für alle Spielmodi, auch Marathon, Tagesaufgabe und „Gezielt üben“. Gestaltung: DESIGN.md „Spielen ohne Scrollen am Handy“. Alles zentral in `js/ui/bausteine.js`.
- **Schritt-Fokus:** Das aktuelle Aktionsfeld trägt `stepAt(m, schritt)` (Attribute `data-stp`/`data-sr`, `m` = Rundenobjekt). Nach jedem Neuaufbau von `#view`
  (MutationObserver → `stepSoon` → `stepSync`) scrollt `stepFocus(el)` sanft, sobald sich Runde oder Schritt ändern bzw. eine nicht leere Rückmeldung `#fb`
  erscheint: Feld und `#view .chart` zusammen über die feste Leiste (`stepBottom`: `.dock`, `#ewmbar`, `#tabs`). Nicht gegen den Nutzer (`STEP.u` = letztes
  eigenes Scrollen per Finger/Mausrad/Taste, `STEPU` 2,5 s; Klick setzt zurück), nicht im Tutorial, reduzierte Bewegung springt. Knöpfe „Welle wählen ↓“ usw.
  rufen `stepGo(sel)` (immer, mit kurzem `.ffping`). Beim Ergebnis entfernt `stepTrim` die Abstandshalter `.kvsp` am Ende (leerer Platz darunter).
  **Neuer Modus bzw. neuer Schritt: das Feld mit `stepAt` markieren, keine eigenen scrollIntoView.**
  Blitz (31.12.2026, Lenny, Großtest): Die Antwortknöpfe `.bzans` hängen unten fest; `stepBottom` rechnet sie zur Leiste und `stepFocus` holt den Chart ins Bild, sonst rutschte
  die Seite mit jedem Chart 16 px weiter. Test: `node tests/blitz.js` (Handy 360/390, PC, rund 40 s; auch lesbare Knöpfe nach der Antwort und Kachel „Tagesaufgabe“).
- **Kein Hinweis im Chart (seit 18.12.2026, Lenny):** Der Hinweis-Kasten `chHint`/`.chhint` (17.12.) und „Tipp auf eine Zahl wählt die Welle“ (`.ffhint`) sind weg.
  Die Anweisung über dem Chart sagt vollständig, was zu tun ist (z. B. „Wähle zuerst die Zählweise und tippe dann auf die Wendepunkte.“, „Finde den einen
  Regelverstoß: Tippe auf die Welle (im Chart oder unten) und beschreibe den Fehler.“). **Alle Anweisungen einer Runde etwa gleich lang halten:** `taskMin` reserviert
  die Höhe der längsten, ein kürzerer Anfangstext ließ sonst Leerraum über dem Chart (Marathon/Tagesaufgabe: rund 30 px). `.nextpt` macht seine Zeile nicht höher.
  `stepFocus` nimmt Chip bzw. Anweisung über dem Chart mit ins Bild, wenn alles zusammen passt; das Aktionsfeld hat Vorrang.
  Test: `node tests/rundenstart.js` (Playwright, Handy 390/PC × Deutsch/Englisch, rund 6 min; `RUNDEN`): Anweisung je Modus, kein Kasten, Abstand höchstens 16 px,
  kein reservierter Leerraum; „Fehler finden“ jedes Muster in Leicht, Schwer, Gezielt üben, Marathon: Chip, „Überspringen“, kein Marker über einem Label.
- **Chart am Handy:** `chTouch(svg)` setzt `touch-action:pan-y` (senkrecht scrollt die Seite nativ); der Modus setzt `svg._hold = true`, wenn ein Punkt gegriffen
  ist (dann und bei zwei Fingern `touchmove` preventDefault). Weil `progn` beim Ziehen neu zeichnet und das berührte Element dabei abhängt, hört auch das berührte
  Element selbst mit. Punkte setzt ein Finger erst beim Loslassen (bis 10 px Bewegung), Maus weiter beim Drücken. `#view .chart` hat kein `overscroll-behavior:contain`
  mehr (verhinderte das Scrollen der Seite). „Eigenen Chart prüfen“ bleibt `touch-action:none`.
- Ergebnis „Muster erkennen – Schwer“: „Muster richtig bestimmt: X“ bzw. „Deine Zählung passt zu X, generiert wurde Y.“ in der Box; das Feld „Generiert wurde“ entfällt
  (Marathon: nur bei falscher Antwort, in `#ewmbar`). Aufgabentext kürzer („Zählweise …: Tippe … auf den Chart. Nächster Punkt: …“). `chartSize`: Handy mit großer
  Fensterhöhe unter 760 px 340 statt 420 hoch (`lvhPx`). `tutFit` wählt nur Lagen der Blase, die sich erscrollen lassen.
- Test: `node tests/handy-fluss.js` (Playwright, Handy 390 × 844 und 390 × 667, PC, rund 9 min; `NUR=Gerät`, `MODI=count,sub`, `SHOTS=Ordner`): jeder Modus samt
  Marathon-Einstellung und „Gezielt üben“ durchgespielt, zählt, wie oft man selbst scrollen müsste (Handy höchstens 1, PC 0; Stand 17.12.: überall 0), kein Hinweis
  im Chart, Ergebnistext, kein Platz unter dem Ergebnis; Wischen auf dem Chart (senkrecht scrollt ohne Punkt, Tipp setzt, Punkt ziehen scrollt nicht, auch senkrecht
  in „Wie geht es weiter?“ Schwer), waagerecht verschieben, zwei Finger zoomen, nicht gegen den Nutzer, reduzierte Bewegung. Nach Änderungen an Aufbau oder
  Bedienung eines Modus laufen lassen.

## Seite bleibt stehen beim Punktsetzen (seit 26.11.2026, Lenny, Video vom iPhone/Safari)
Gilt für „Wie geht es weiter?“ Leicht/Schwer, „Eigenen Chart prüfen“, „Chart durchzählen“, „Muster erkennen – Schwer“/Tagesaufgabe, „Subwellen zählen“.
- Ursachen im Video: (1) Jeder Punkt baut `#view` neu auf (innerHTML). Dazwischen war die Seite kurz kürzer (in „Wie geht es weiter?“ wird
  der Chart erst nach dem Messen der Breite gezeichnet), und Knöpfe bzw. Text über dem Chart wechselten die Höhe (Zählweise-Knöpfe in Leicht
  erschienen und verschwanden). Der Browser schnitt die Scrollposition ab: Seite sprang nach oben. (2) Die Seite war am Handy nur wenig länger
  als der Bildschirm. Beim Runterscrollen blendet Safari die Adressleiste aus, der mögliche Scrollweg schrumpfte fast auf null, die Seite sprang
  zurück, die Leiste kam wieder: Wackeln.
- `keepView(key, fn)` (`js/ui/bausteine.js`): alle `render` dieser Modi laufen darüber (`render0` bzw. `frRender0` ist der eigentliche Aufbau,
  key = Rundenobjekt `m`). Während des Neuaufbaus hält `#view` seine Höhe; danach steht `#view .chart` an derselben Stelle im Bild (Ausgleich
  vom *aktuellen* scrollY aus, Safari verschiebt schon während des Neuaufbaus). Innerhalb einer Runde wächst der Abstand des Charts vom Anfang
  von `#view` nur (`KVTOP`, leerer Abstandshalter `.kvsp` vor dem Chart) und die Seite wird nie kürzer (`KVH`, `.kvsp` am Ende). Neue Runde
  oder neue Breite: neu messen. Nie automatisches Scrollen, außer nach „Prüfen“ zum Ergebnis (wie bisher).
- `taskMin(texte)`: reserviert für `#view .task` die Höhe des längsten Texts der Runde (Leicht: je fehlende Welle Frage nach der Zählweise und
  Text beim letzten Punkt, `ltask`; „Muster erkennen – Schwer“: Text jeder Zählweise). So bewegt sich auch beim ersten längeren Text nichts.
- Leicht: Zählweise-Knöpfe über dem Chart sind immer da; gesperrt, solange keine Zählweise gefragt ist, die gewählte ist markiert.
- CSS: Touch-Geräte (`hover:none`) mit Chart: `main` mindestens `100lvh + 120px` hoch (Reserve über die Safari-Leiste hinaus), kein Gummiband der
  ganzen Seite (`overscroll-behavior-y:none`), Chart `overscroll-behavior:contain`. Höhen mit vh immer zusätzlich als svh/lvh.
- Test: `node tests/scroll-stabil.js [Runden]` (Playwright, iPhone 390 × 664 mit Bildschirm 844 und iPad, `ENGINE=webkit` für die Safari-Engine,
  sonst `PWCH`; `NUR=iPhone`): ganze Runden aller sechs Bildschirme mit echten Tipps auf Chart und Knöpfe, vorher Chart mitten ins Bild gescrollt.
  Nach jedem Tipp Chart ±1 px an derselben Stelle und Scrollposition unverändert, Seite ≥ große Fensterhöhe + 40 px, keine vh ohne svh/lvh/dvh.
  Stand 26.11.: Edge und WebKit je 3 Runden ohne Fehler (rund 2 min); die Version davor hatte in WebKit 19 Fehler in allen Modi.
  Nach Änderungen an `render` eines Chart-Modus oder an Text/Knöpfen über dem Chart laufen lassen. WebKit einmalig: `npx playwright install webkit`.

## Punkte ziehen, alle Modi (seit 18.11.2026)
Gilt für „Chart durchzählen“, „Muster erkennen – Schwer“, Tagesaufgabe (`bindPoints`), „Subwellen zählen“ (`sub`) und
„Wie geht es weiter?“ Leicht (Prognose-Punkte) und Schwer (Werkzeug Auswählen).
- Ein gezogener Punkt behält immer sein Label, nichts wird umsortiert oder umbenannt. Er bleibt zwischen Vorgänger und Nachfolger
  (bzw. in Schwer zwischen den Nachbarn seiner Zählung); weiter gezogen stoppt er an der Grenze, dazu kurz der Hinweis
  „Punkte bleiben in ihrer Reihenfolge“ (`ordHint`, auch in der Übungsrunde). Schwer: Eingerastet wird nur innerhalb der Grenzen
  (`snapPt` mit `tmin`/`tmax`); gibt es dort kein Ziel, bleibt das letzte gültige (anfangs die alte Stelle).
- Während des Ziehens bleiben alle Punkte in normaler Größe mit Markierung sichtbar; nur der gezogene ist hervorgehoben (`DRAGK`,
  Klasse `.pt.drag` bzw. in `drawS` Feld `drag`).
- „Subwellen zählen“: Welcher Punkt gegriffen wird, folgt aus der Lage von Punkt und Label (gleiche Geometrie wie `drawS`). Früher
  wurden die Labels im SVG abgezählt; weil der Start kein Label hat, griff ein Tipp auf die 2 die 1 (Punkt „sprang zurück“, „aus 2 wurde 1“).
- Test: `node tests/ziehen.js [Runden]` (Playwright, Handy/iPad/PC, echte Tipps und Mausziehen): Punkte setzen, an eine gültige
  Stelle ziehen (bleibt dort, andere unverändert), über den Nachbarn hinaus ziehen (stoppt an der Grenze, Label und Reihenfolge
  bleiben, Hinweis erscheint), während des Ziehens alle Punkte sichtbar. `NUR=subwellen` (Teil des Modusnamens) prüft nur passende
  Modi, `DBG=1` zeigt Details für Schwer. Nach Änderungen am Setzen oder Ziehen von Punkten laufen lassen.

## Stapelregel für Labels an gemeinsamen Pivots (seit 03.12.2026, Lenny)
- Stapelregel: `labFit(py, up, gaps, lo, hi)` (`js/chart/zeichnen.js`) = `labStack` und den ganzen Stapel ins Bild schieben (Reihenfolge bleibt). Genutzt von
  `progn` (`put`, kein Seitenwechsel und kein Einzel-Klemmen mehr), `drawS` und `zlSvg`. Hoch: größte Welle oben außen, Tief: unten außen.

## „Subwellen zählen“: Zoom und Labels (seit 02.12.2026, Lenny, Screenshot Handy: Labels von Welle 1 überlagerten sich)
- Ansicht `m.vw` = {a, b} (sichtbare Kerzen, Bruchteile erlaubt). Schritt 1 ganzer Chart; jeder Subwellen-Schritt (`vfit`): Welle ≈ halbe Breite
  (Spanne 2 × Wellenlänge, mind. `SUBMIN` = 8 Kerzen), mittig, am Rand an 0 bzw. N geklemmt; „Weiter“ schwenkt zur nächsten Welle. Preisachse =
  sichtbarer Teil samt Randstreifen (sonst wurden Labels im Rand abgeschnitten), in Subwellen-Schritten 62 px Rand oben/unten statt 46.
- Gesten (`sub`, Objekt `G`): Tipp setzt beim Loslassen einen Punkt, Wischen ab 8 px (Finger) bzw. 5 px (Maus) verschiebt, zwei Finger zoomen um ihre
  Mitte, Mausrad streckt/staucht um die Maus (waagerecht verschiebt), Knöpfe „Welle zeigen“ (`[data-sz="fit"]`), −, +. Punkt greifen: solange Punkte
  fehlen bis 16 px, sonst bis 44 px (vorher jeder Tipp: dann ginge kein Wischen). Treffer über `SUBG` (gleiche Geometrie wie `drawS`).
- Labels: Subwellen ohne Klammern (`subTxt`), Plakette `.wlv2` + `.lab.wt2`, 12 px Handy / 10 px PC; Hauptwellen wie bisher. Überlappung in `drawS`
  aufgelöst (Hauptwellen fest, Plaketten ausweichen, nur innerhalb der Fläche); Punkte außerhalb der Ansicht ohne Label.
- Test: `node tests/subwellen-zoom.js [Runden]` (Playwright, Handy 390 × 664/iPad/PC, `MUSTER=imp,fe`, `SHOTS=Ordner`; 5 Runden rund 4 min): Zoom je
  Schritt, Wischen, Knöpfe, zwei Finger/Mausrad, echte Tipps an den Wendepunkten, Labels (Text, Größe, Farbe, Kontrast, ≥ 9 px am Bildschirm, keine
  Überlappung, nichts abgeschnitten), Ziehen im Zoom, Rückgängig, Prüfen regelkonform. Nach Änderungen an `sub`/`drawS` laufen lassen.
- Nach „Prüfen“ (seit 03.12.2026, Lenny, Handy-Screenshot mit einem zweiten Satz i–v neben den eigenen Labels): Ursache war keine Musterlösung, sondern
  die eigenen Punkte doppelt (schon in `m.fixed` und noch in `m.sel`); sie kommen jetzt erst bei „Weiter“ in `m.fixed`. Richtig: eigene Labels 2,2 s grün
  umrandet (`m.okT`, `.okr`). Falsch: Schalter „Musterlösung zeigen“ (`#sol`, `role=switch`, `m.sol`, `solBtn`) unter der Rückmeldung, Musterlösung grau
  gestrichelt ohne Füllung (`q.sol`, `.subsol`); Punkte ändern blendet sie aus. Die anderen Modi zeigen nie Lösung und eigene Zählung zusammen
  (Tagesaufgabe: Lösung in eigenem Chart). Gemeinsame Pivots: `labStack(py, up, gaps)` (`js/chart/zeichnen.js`) stapelt Labels an einem Punkt, kleinste
  innen; genutzt von `drawS` (Subwelle innen, Hauptwelle außen) und `progn` (`lay`).
- Test: `node tests/subwellen-pruefen.js [Runden]` (Playwright, Handy/PC, Impuls und Zigzag im Wechsel, `NUR`, `SHOTS`; 2 Runden rund 80 s): richtig
  (jedes Label einmal, grüner Rand kommt und geht, kein Schalter), falsch (Schalter aus, an: Musterlösung grau/gestrichelt/ohne Füllung, aus, nach
  Rückgängig weg), Stapel am Hoch und am Tief (untereinander, Hauptlabel außen, keine Überlappung).
