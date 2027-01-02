# „Fehler finden“ (`findSub`): Leicht, Schwer, Freitext, Generator, Wertungsmeldungen

Gestaltung: DESIGN.md, „Fehler finden: Schritte“. Beteiligte Wellen je Regel (`FFPS`, `ffInv`): Tabelle unten.

## Richtung in Regelsätzen (`mt`, seit 31.12.2026, Lenny, Großtest)
- `mt(text)` (`js/regeln/impuls-zigzag.js`) tauscht bei gespiegeltem Chart (`FLIP`) unter/über, Hoch/Tief usw. **Nie vor einer Zahl** („unter 100 %“ ist ein Maß, keine
  Richtung; vorher stand bei steigendem W-X-Y „Welle X muss über 100 % … bleiben“) und nicht bei „Expansion über den Start …“ (Messpunkte).
- **Regeltexte zu Subwellen immer über `ffMt(P,R,id,w,text)`** (seit 02.01.2027), nie nur `mt()`: Sie richten sich nach der Welle, in der die Subwellen liegen (w), nicht nach dem ganzen
  Muster. Zigzag und Flat sind für fallende Kurse geschrieben, die Impulsregeln für steigende. Geprüft in `tests/regel-richtung.js` (Teil 5).
- Jeder Regelsatz, der zu einem Chart gezeigt wird (`name`, `ex`, `hint`, `recog`), läuft durch `mt`; `P.info` ist schon fertig. Getauschte Sätze brauchen einen eigenen
  Schlüssel in `lang/`. Test: `node tests/regel-richtung.js` nach jeder Änderung an Regeltexten. `mt` steckt im Marathon-Bündel (danach neu bauen).

## Grundlagen (Funktion `findSub`), Schwer seit 14.11.2026
- Im Menü (`pick('find')`) Schwierigkeit wählen: Leicht (Regel aus einer Auswahl) oder Schwer (Freitext), gemerkt in
  `localStorage` `waveChecker.findLvl`. Welle wählen wie in Leicht, dann Textfeld „Was ist falsch?“ (Enter oder Auswerten).
- Prüfung ohne KI per Schlüsselwörtern (`FFT`, Block zwischen `// FFT-START` und `// FFT-END`, ohne Bezug auf den Rest der App).
  Begriffe in `fehler-schluesselwoerter.json` (Anleitung oben in der Datei): je Regel Pflichtgruppen, aus jeder Gruppe muss ein Begriff
  vorkommen; `sinn` prüft Verneinungen (nicht, kein, statt …; Regel-Formulierungen mit muss/darf/„geht nicht“ drehen den Sinn um),
  `richtung` tauscht bei gespiegeltem Chart unter/über, Tief/Hoch; `wie`, `je_welle`, `varianten`, `@LISTE`, `{welle}`.
  Toleranz: Groß/klein, ae/oe/ue, Zahlwörter, Wortanfänge, ab 5 Buchstaben ein Tippfehler. Regel-IDs nie in der Oberfläche.
- Ausgänge: erkannt +10 („Richtig erkannt“ und die Regel in einfachen Worten, Feld `einfach`); nicht erkannt: „Das konnte ich nicht
  sicher zuordnen.“, richtige Regel, Knöpfe „Das meinte ich“ (+5, Serie bleibt) / „Lag daneben“ (0, Serie weg); falsche Welle wie Leicht.
- Nicht erkannte Antworten (bei richtiger Welle) in `localStorage` `waveChecker.fehlerTexte` (höchstens 300). Übersicht nur für Lenny:
  Adresse mit `#fehlertexte` oder Umschalt+Alt+F (`fehlerTexte()`), mit Kopieren und Leeren.
- Handy/iPad: Beim Tippen bekommt `#view` die Klasse `fft-typing`: Chart höchstens 30 % der sichtbaren Höhe (`--vvh` aus
  `visualViewport`), rückt nach oben, Leiste unten weicht einem Knopf unter dem Feld, damit die Tastatur nichts verdeckt.
- Tests: `node tests/fehler-text.js` (ohne Browser: je Regel mindestens 5 richtige und 3 falsche Formulierungen, vage Antworten,
  jede Regel aus `findSub` in der Datei), `node tests/regel-richtung.js` (ohne Browser, unter 1 s, siehe „Richtung in Regelsätzen“) und `node tests/fehler-schwer-ui.js [Runden]` (Playwright, Handy/iPad/PC, Testzugriff `FFS`
  = gesuchte Regel, Welle, beteiligte Wellen inv, Runde R, Option o, Versuche tries). Nach jeder Änderung an der Begriffsdatei
  `tests/fehler-text.js` laufen lassen.

## Beteiligte Wellen (seit 15.11.2026, Leicht und Schwer)
Jede beteiligte Welle zählt als richtige Wellenwahl (`ffInv(P,R,o,wv)` = [Welle der Regel, Partner …], je Runde; `FFPS` = mögliche
Partner für die Regelauswahl in Leicht). In Leicht steht die Regel auch bei der Partnerwelle zur Auswahl.

| Regel | Welle der Regel | Partner |
|---|---|---|
| IMP-1 Welle 2 unter Start von 1 | 2 | 1 |
| IMP-2 Welle 3 die kürzeste | 3 | die kürzere von 1 und 5 |
| IMP-3 Überlappung / DIAG-2 keine Überlappung | 4 | 1 |
| ZZ-2, FR-2, FE-2, FRU-2 (Welle B und Start von A) | B | A |
| ZZ-3, FR-3, FE-3, FRU-3 (Welle C und Ende von A) | C | A |
| DRE-7 / DRE-8 (Dreieck, Längenfolge) | die Welle mit falschem Verhältnis | ihre Vorgängerin |
| DL-4 Welle 1 nicht die längste | 3 | 1 (und 5, falls mindestens so lang wie 1) |
| DL-8, DB-10 Welle 5 nicht kürzer als 3 | 5 | 3 |
| DB-4 Welle 3 nicht kürzer als 1 | 3 | 1 |
| DE-3 Wellen werden nicht immer länger | 3 bzw. 5 | 1 bzw. 3 |
| DE-9 Welle 4 über 99,9 % von 3 | 4 | 3 |
| WX-2 / WX-2b Welle X ≥ 100 % | X (X1) bzw. X2 | W bzw. Y |
| W4-3 Alternation | 4 | 2 |
| DRE-1 Dreieck in W bzw. 2, alle Subwellen-Regeln (s:…) | nur diese Welle | – |

KOM-5 und andere Regeln, die der Generator nicht verletzt, kommen in „Fehler finden“ nicht vor.
- Freitext je Blickwinkel: Varianten mit `welle` in der Begriffsdatei gelten nur für die passende gewählte Welle; `{welle}`/`{partner}`
  als Platzhalter. Nennt die Antwort die gewählte Welle nicht (und keine unbeteiligte), setzt `FFT.check` sie als Satzgegenstand davor
  („nicht die längste“ bei Welle 1). `*` springt nie über eine Wellenbezeichnung. Umlaute: ä = ae = a (ebenso ö, ü).
- Nach einer richtigen Antwort „Anders gesagt: …“ (Feld `anders` mit `haupt`/`partner`) aus dem Blickwinkel der anderen Welle.
- Gleichwertige Punktbeschreibungen (seit 09.12.2026, Lenny): „mehr als 100 % von Welle X“ = „über den Start von X“ = „über das Ende der Welle davor“,
  „C ohne neues Tief“ = „C erreicht das Ende von A nicht“ = „no new low“; über/unter und Hoch/Tief in beiden Richtungen. Listen `PUNKT_JENSEITS`/`PUNKT_DIESSEITS`,
  `@LISTE` auch mitten im Begriff („4 * @PUNKT_JENSEITS“), Platzhalter `{vorher}` (Welle vor der Partnerwelle), Feld `bezug` je Regel (Wellen dieser
  Beschreibungen, gelten nicht als unbeteiligt; steht so eine Welle vorn als Satzgegenstand, wird die gewählte Welle nicht ergänzt). Fälle in `tests/fehler-text.js` (`PK`).
- X-Welle gegen W bzw. Y (seit 11.12.2026, Lenny: „unter welle w“ im Double Zigzag wurde nicht erkannt): Varianten von WX-2/WX-2b mit „unter/über Welle W“,
  „X unter den Start von W“, „X läuft über W hinaus“, „runs past W“ (nur für die Wellen X/X1/W bzw. X2/Y). `@LISTE` geht jetzt auch am Anfang eines Begriffs.
- Punkt-Formulierungen aus der Struktur (seit 11.12.2026, Lenny: „überschreitet den Endpunkt der X1“ bei X2 wurde nicht erkannt): Feld `punkt` = {nach, fehler}
  an IMP-1, IMP-3, DIAG-2, ZZ-2, FE-2, ZZ-3, FRU-3, DE-9, WX-2, WX-2b (über `wie` auch FR-2/FR-3/FE-3/FRU-2, nie für `s:…`). `FFT.check` mit `opts.waves`
  (= `P.waves`, aus `ffHardOk`) erzeugt daraus „N über/unter das Ende (Endpunkt, Hoch, Tief) von <Welle nach>“, „N über/unter den Start von <nächste Welle>“ und,
  wenn diese direkt vor N liegt, „N korrigiert sie mehr als 100 %“ (`abl`), mit den echten Namen (X1 auch „X 1“, „erste X“, „first X“). „Über dem Tief“/„unter
  dem Hoch“ zählt je nach Laufrichtung von N gegenüber der Welle am Punkt als diesseits. Mehrteilige Namen („x 1“) zählen mit allen Wörtern als beteiligt
  (vorher galt die „1“ als fremde Welle), die gewählte Welle gilt nur als genannt, wenn sie ganz vorkommt (`hasW`). Ohne `waves` (alte Aufrufe) wie bisher.
  Test: `tests/fehler-text.js` Abschnitt „Punkt-Formulierungen“ (alle bisherigen Fälle auch mit Wellen, die beiden Meldungen, ein Beispiel je Muster,
  Gegenbeispiele; `NEU=1` listet, was nur mit der Ableitung erkannt wird).
- `tests/fehler-text.js` prüft je Regel mit mehreren Wellen und je Blickwinkel mindestens 3 richtige Formulierungen;
  `tests/generator.js` prüft in Leicht, dass jede beteiligte Welle die Regel anbietet und als richtig zählt.

## Vorgabe des Musters, Unterteilungs-Begriffe, Ergebnis-Leiste (seit 14.12.2026, Lenny)
- Nutzer-Feedback: nicht klar, als welches Muster gezählt ist (A-B-C = Zigzag oder Regular Flat), die Kopfzeile wurde übersehen. Jetzt Chip über dem Chart
  „Gezählt als: Zigzag“ (`ffChip`, `.ffchip`) und Mustername im Aufgabentext („Diese Zigzag-Zählung …“ bzw. „Diese Zählung als Regular Flat …“, `ffTaskTxt`;
  Englisch „Counted as“, „This … count …“). **Nur der Name, keine Struktur (5-3-5 usw.):** Jedes Muster außer Double Zigzag/Dreifache Form hat Unterteilungs-
  fehler; dort würde die Struktur die gesuchte Regel nennen, und sie nur in manchen Runden zu zeigen verriete den Fehlertyp. W-X-Y/W-X-Y-X-Z stehen ohnehin im Namen.
  Muster der Teile (`R.lab`) weiter erst nach dem Auswerten. Gilt in Leicht, Schwer und im Marathon (gleicher `findSub`).
- Begriffe: Unterteilungsregeln erkennen Dreiteiligkeit und Verwechslung („A hat nur 3 Wellen“, „das wäre eine Flat“, „A muss ein Impuls sein“, englisch ebenso);
  s:FL-A zusätzlich „das wäre ein Zigzag“ (eigene Variante, nur Sätze über das ganze Muster, nicht „A ist ein Zigzag“). Test: Abschnitt `TEIL` in `tests/fehler-text.js`.
- Ergebnis-Leiste: Im Marathon blieb die Leiste des Modus verblasst (`opacity .5`) stehen und überlagerte „+80 Punkte“, „Zum Ergebnis“, „Nächster Chart“.
  Jetzt `#view.ewmlock .dock{display:none}` und eine eigene Leiste `#ewmbar` (in `main`, außerhalb von `#view`, `ewmBar`): Punkte, optional „Tatsächlichen
  Verlauf zeigen“ (`#ewmreal` klickt das gesperrte `#real` des Modus), genau ein Weiter (`#ewmnx`); Lösungstext als Karte `#ewmres` nur wenn vorhanden.
  `ewmUnlock` entfernt die Leiste, `ewmPlay`/`ewmOff` entsperren. Außerhalb des Marathons blendet der Beobachter in `js/ui/bausteine.js` beim Einsetzen von
  `#nxt` alle anderen Knöpfe der Leiste aus (bleiben: `#nxt`, aktives `#real`, Text).
- Tests: `node tests/ergebnis-leiste.js` (Playwright, Handy 390/PC, neun Modi bis zum Ergebnis, Chip und Aufgabentext Deutsch/Englisch, rund 55 s) mit der gemeinsamen
  Prüfung `tests/leiste.js` (eine Leiste, deckend, nur Weiter/Verlauf, keine Überlappung, Knöpfe oben); `tests/marathon.js` prüft dieselbe Leiste bei jedem Rundenende.

## Schritt-Knopf, Welle im Chart antippen (seit 15.12.2026, Lenny; Vorlage „Fehler finden · Schritt-Button“ im Design-Artefakt „Wave Checker – Design“, `project/FehlerFinden.dc.html`)
- Nutzer-Feedback Handy: man wusste nicht, was zu tun ist; über dem Chart stand zu viel, Wellen-Auswahl und Textfeld lagen unter dem sichtbaren Bereich.
- Kopf: „Fehler finden · Schwer“ bzw. „· Leicht“ (ohne Muster; das steht nur im Chip), Aufgabe ein Satz `FFTASK(hard)` „Finde den einen Regelverstoß: Tippe auf die Welle (im Chart oder unten) und
  beschreibe den Fehler.“ bzw. „… und wähle die Regel.“ (seit 18.12.2026)
  (`ffTaskTxt` entfällt). „Gezielt üben“ (`#lsub`, `lsuBar`) einzeilig „Gezielt üben · Impuls · 2/5“ + „Beenden“, Punkte je Runde erst ab 601 px.
- Schritte als Kästen `.card.ffs`: „1 · Welche Welle?“ (`.ffw`, Knöpfe in einer Reihe, am Handy nur die Zahl) und „2 · Was ist falsch?“ (Schwer, Textfeld immer da, vor der
  Welle gesperrt und blass `.off`) bzw. „2 · Welche Regel?“ (Leicht, `.ffw2`); der aktuelle Kasten `.now` blau umrandet. Hauptknopf `#go` zeigt den nächsten Schritt
  (`goUpd`): „Welle wählen ↓“ (holt Schritt 1 ins Bild, kurz `.ffping`), „Fehler beschreiben ↓“ (Fokus ins Textfeld) bzw. „Regel wählen ↓“, dann „Auswerten“. Nach dem
  Auswerten keine Schritt-Leiste mehr (leere `.dock` ist verborgen, `#nxt` wandert hinein), „Ich weiß nicht“/„Überspringen“ weg. Gilt in Leicht, Schwer, Gezielt üben und Marathon.
- Welle im Chart: `drawS(R, pts, band, vw, op)` mit `op` = {H, cw (Breite in px, nach dem ersten Zeichnen gemessen `m.cw`), hl (gewählte Welle)}; Punkte mit `pk`
  werden runde Labels `.fwl` (22 px, unsichtbare Tippfläche 44 px `.fwhit`, `data-fw`), gewählt `.on` gefüllt, Welle `.ffhl` blau 4 px; Klick über `#view .chart`.
  Ohne `op` (Subwellen zählen) unverändert. Seit 18.12.2026 zeichnet `drawS` Punkte und Marker vor den Labels (ein Marker verdeckte das Subwellen-Label „v“).
- Chip und „Überspringen“ beim Tippen (18.12.2026, Lenny: im Marathon fehlten bei einer Runde Chip und „Überspringen“): Ursache war der Tipp-Modus am Handy
  (`fft-typing`), der Kopf und Leiste ausblendete. Jetzt bleibt der Chip (kompakt, `ffFit` scrollt ab dem Chip), unter dem Feld stehen „Auswerten“ und
  „Überspringen“ bzw. „Ich weiß nicht“ (`#dk2`, `.fftb`, klickt `#dk`). Der Chip zeigt bei jedem Muster den vollen Namen (`ffChip`, kein Muster ausgenommen).
  Am Handy ist die Zeichenfläche niedriger (`H` 280, mit „Gezielt üben“ 250 statt 420), damit Schritt 1 samt Knöpfen auch bei 390 × 667 ohne Scrollen sichtbar ist.
- Dasselbe Prinzip in „Muster erkennen“: Leicht „Muster wählen ↓“ → „Antworten“, Schwer (auch Tagesaufgabe/Marathon) „Zählweise wählen ↓“ → „Prüfen“ (`rgStep`;
  Rückgängig/Neu setzen erst mit Zählweise). „Chart durchzählen“ und „Wie geht es weiter?“ unverändert: dort ist der nächste Schritt (Tipp in den Chart bzw. Zählweise
  über dem Chart) ohne Scrollen sichtbar.
- Test: `node tests/fehler-schritte.js` (Playwright, Handy 390 × 844 und 390 × 667, PC, Leicht/Schwer/Gezielt üben/Marathon-Einstellung, Deutsch und Englisch, rund 2 min).
## Chart und Beschriftung (seit 07.12.2026, Lenny)
- Musternamen an den Wellen („2 Running Flat“, „W Dreieck“, `R.lab`) erst nach dem Auswerten bzw. „Ich weiß nicht“ (`pts(fb)` in `findSub`); vorher
  verrieten sie z. B. die Alternation. Jeder beschriftete Wendepunkt hat einen Punkt (`mk`, `.fmk`), ausgewichene Labels eine feine Linie (`.flead`).
- `leg` (Generator der Subwellen, `js/generator/muster.js`): jede Teilwelle mind. 2 Kerzen, Rauschen unter 20 % der kleinsten Teilwelle (vorher waren
  Subwellen in Welle 1 und 2 nicht zu unterscheiden), letzter Teilpunkt genau am Wellenende. Gilt auch für „Subwellen zählen“.
- Test: `node tests/fehler-finden-chart.js [Runden]` (Generator aller Muster: Teilpunkte = Extreme, Kerzen, Gegenbewegungen ≤ 25 %; Handy 390 px und PC:
  Namen erst danach, Punkte auf der Linie; rund 10 s).

## Erklärung, „Das meinte ich“, „Wertung falsch?“ (seit 07.12.2026, Lenny)
**Dafür muss Lenny schema.sql erneut ausführen** (Tabelle `ff_reports`, `ff_report`, `admin_ff_reports`, `admin_ff_report_del`). Ohne das: „Wertung falsch?“ meldet
„Das hat nicht geklappt“, sonst nichts.
- Auflösung (Leicht und Schwer) nennt den konkreten Fehler im Chart (`ffKonkret(P,R,o,id,wv)`, Kasten `.ffkon` „Im Chart: …“), z. B. „Welle 2 und Welle 4 sind beide
  ein Expanded Flat. Das verstößt gegen die Alternation.“, mit Prozenten und Richtung. **Neue Regel in „Fehler finden“ → Satz in `ffKonkret`.**
- „Das meinte ich“ = richtig mit Hilfe: +5, Serie +1, Lernstand `t` ohne Regel und ohne Fehler-Chart (`lsRec` mit `xs`, `nc`), also nicht in „häufigste Fehler“
  und nicht in „Gezielt üben“. „Lag daneben“ = `f` mit Regel.
- „Wertung falsch?“ (`ffRepHtml`/`ffRepBind`, nur `CM_ON`, nicht im Tutorial) unter jeder Auflösung von Schwer: erster Tipp erklärt, zweiter schickt
  Antwort, gesuchte Regel, Welle, gewählte Welle, Wertung, Muster und den `?chart=`-Code (`ffCode`) an `ff_report` (über `cmRest`, mit Sitzung falls vorhanden).
  Tabelle **`ff_reports`**.

## Gemeldete Wertungen in der Moderation, Push an den Admin (seit 08.12.2026, Lenny)
**Dafür muss Lenny schema.sql erneut ausführen und die Function `push-senden` neu deployen** (Spalten `ff_reports.user_id/src/done_at`, `ff_report` mit `p_dev`,
`admin_ff_reports(p_limit, p_done)`, `admin_ff_open`, `admin_ff_done`, Push-Art `ff`, `account_delete`). Ohne das: Melden geht wie bisher (die App schickt
nach einem Fehler einmal ohne `p_dev`), der Reiter meldet „noch nicht eingerichtet“, keine Push. `cmRest` gibt seitdem den Fehlertext des Servers weiter (nicht nur „network“).
- Meldung mit Konto (`user_id`, Admin sieht @Name) bzw. als „Gast“ (Gast-Anmeldung oder ohne Anmeldung). Spamschutz höchstens 10 je Nutzer und Tag (`src` =
  `u:<Konto>` bzw. `d:<md5 der Geräte-Kennung nsDev()>`, Fehler `limit_user` → „Du hast heute schon 10 Meldungen geschickt“), dazu weiter 30 je 10 min und 500 je Tag.
- Moderation (`cmAdminHtml`): Reiter „Meldungen · Wertungen · Gesperrt“; Zähler offener Meldungen (`CMS.ffOpen`, `.ffcnt`) am Reiter und am Knopf „Moderation“.
  Je Meldung (`ffAdmHtml`, `js/modi/fehler-finden.js`): Datum, Freitext, erwartete Regel (Thema aus der Begriffsdatei + ID, nur für den Admin), Muster, Welle,
  Wertung, Chart-ID mit Link `?chart=`, @Name bzw. „Gast“; „Erledigt“ (`admin_ff_done`, senkt den Zähler; „Erledigte zeigen“ mit „Wieder offen“), „Begriff
  übernehmen“ (kopiert „Freitext – erwartet Regel (Thema), Muster, Welle“). `#fehlertexte` verweist für Server-Meldungen auf diesen Reiter.
- Push (Art `ff`, Trigger in `ff_report` über `_push_add` je Admin mit Abo; `push_claim` liefert nur an Admins und nur offene Meldungen): „Neue Wertungsmeldung:
  ‚no new low‘ (Regular Flat)“, Tipp öffnet `/?community=1&admin=wertungen` (`pushTarget` → `community({adm:'ff'})`). Kein Schalter, Lenny braucht nur Mitteilungen an.
- Datenschutzerklärung Abschnitt 4 „Wertung falsch?“ neu geschrieben (nicht mehr anonym, Hash der Geräte-Kennung, Push an den Betreiber), `RECHT_STAND` 8. Dezember 2026.
- Tests: `node tests/wertung-db.js` (ohne Browser, rund 2 s: @Name/Gast, 10 je Nutzer, Erledigt, Push nur an den Admin mit echter Function, Konto löschen) und
  `node tests/wertung-admin.js` (Playwright, Handy/PC, rund 45 s: melden als Konto und Gast mit echten Tipps, Push, Zähler, Liste, Begriff übernehmen, Erledigt,
  Adresse aus der Mitteilung, 11. Meldung).
- Leiste „Gezielt üben“ (`#lsub`) klebt nicht mehr (verdeckte am Handy den Chart); ihre Styles gelten nur für `#lsub` (vorher klebten auch die Unterkapitel
  `p.lsub` im Regelwerk).
- Tests: `node tests/fehler-wertung.js` (Playwright, Handy 390/PC, rund 10 s: Erklärung für 13 Regeln, Link, Meldung samt Chart-Code, Leiste über dem Chart beim
  Scrollen, Regelwerk) und `node tests/wertung-db.js` (ohne Browser, rund 2 s). Begriffe: `tests/fehler-text.js` (Alternation und Synonyme ergänzt).

## Generator: genau ein Verstoß (seit 15.11.2026)
- Beschriftete Teilmuster (Muster der Wellen 2/4 im Impuls, W/X/Y/Z bei Double Zigzag und Dreifacher Form) kommen aus den echten
  Generatoren (`partF(name)` über `pgFr`, wie in „Wie geht es weiter?“). Dreieck = kontrahierend nach DRE-7 (|A| > |B| > |C| > |D| > |E|),
  die Flats nach FR/FE/FRU. Früher war das Dreieck fest `[0,1,.5,.85,.65,1]` ((e) länger als (d), Verstoß gegen DRE-7).
- `roundFails(P,R)` prüft eine Runde komplett: Hauptebene (auch mit dem äußersten Punkt jeder Welle, z. B. Welle A eines Dreiecks
  in X gegen WX-2), Teilzahl je Welle, fünfteilige Wellen gegen die Impulsregeln, beschriftete Teilmuster gegen ihre eigenen Regeln
  sowie DRE-1/W4-3 aus den Namen. `findSub` erzeugt neu, bis nur der gewollte Verstoß übrig ist (`findOk`/`findWant`; erlaubt sind nur
  die Folgeregeln der Diagonalen aus `P.implied`). Gilt für Leicht und Schwer.
- Beschriftung in allen Modi: kein „0“ am Start, im Chart ein kleiner Marker, im Text „Start“ (`L0`). Labels rücken am Chartrand nach
  innen (`labX`), damit z. B. „Y Regular Flat“ nicht abgeschnitten wird.
- Test: `node tests/generator.js [Charts je Muster]` (Playwright): Dreiecke aller Modi gegen DRE-7/DRE-8 (auch die Musterbäume von
  „Wie geht es weiter?“), jede Fehler-Aufgabe mit genau einem Verstoß, regelkonforme Charts ohne Verstoß, kein „0“, Labels im Bild.
  Mit 250 rund 30.000 geprüfte Charts und Teile. Nach Änderungen an Generatoren laufen lassen.
