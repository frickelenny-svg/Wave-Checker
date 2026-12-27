# Einführung und Kurz-Tutorials

## Einführung (`GUIDE`, `js/ui/wegfuehrer.js`)
- **Einführung (feste Regel, seit 19.12.2026, Lenny):** Jedes neue große Feature bekommt einen kurzen Schritt in der Einführung (DE und EN).
  Schritt in `GUIDE` (`js/ui/wegfuehrer.js`, Ziel per `data-g` bzw. Selektor, `cm` = nur mit Community, `alt` = Ersatzziel), Text in lang/de.json und lang/en.json,
  Erwartung in `WANT` in `tests/einfuehrung.js`. Stand 19.12.2026, zehn Schritte: EW-Marathon, Tagesaufgabe, Meine Charts & Prognosen, Lernen, Spielmodi, Community,
  Freunde & Chats, Rang/Konto, Meine Ränge mit Krone, Gezielt üben (zeigt auf „Heute fällig“, sonst aufs Rang-Symbol). Schritte ohne sichtbares Ziel fallen beim Start weg.
  Test: `node tests/einfuehrung.js` (Playwright, Handy 390/PC × Deutsch/Englisch, erster Besuch und „Einführung erneut ansehen“, rund 1 min).

## Kurz-Tutorials „So geht's“ (seit 18.11.2026)
- Je Spielbildschirm und Vorstufe ein Knopf „So geht's“ (oben rechts, `.tutbtn`), startet nie von selbst. Beim ersten Besuch eines Modus pulsiert er
  einmal (`localStorage` `waveChecker.tutSeen`). Elf Tutorials: `count`, `find`, `find-schwer`, `recog`, `recog-schwer`, `daily`, `sub`,
  `blitz`, `progn`, `progn-schwer`, `quiz` (Schlüssel je nach Schwierigkeit). Gestaltung: DESIGN.md, Abschnitt „Tutorial“.
- **Blatt mit Clip davor (seit 27.12.2026, Lenny):** Der Tipp auf „So geht's“ öffnet zuerst ein Blatt (`tutBlatt` → `tutZeig`, Zustand `TUTB`, Klasse `.tutb`): Titel des
  Modus (aus `tutorials.json`), Clip in Schleife, ein Satz (`TUTKURZ`, übersetzt in `lang/`), „Selbst ausprobieren“ (startet `tutStart`, die Übungsrunde wie bisher) und
  „Überspringen“. Schließen auch mit Esc, Zurück-Geste (Eintrag im Verlauf wie im Cheat Sheet, `tb`) und Tipp daneben. Es speichert und zählt nichts.
  · Clips: `js/ui/tutorial-animationen.js` (`TA.play(canvas, schlüssel, LANG)` → `{stop, restart}`, live gezeichnet, keine Videos, Texte DE/EN in der Datei). Schwer nutzt
    denselben Clip (`tutClip`). `tutWeg` stoppt ihn beim Schließen; gestartet wird er erst, wenn die Schriften geladen sind (höchstens 1,5 s). Reduzierte Bewegung: Standbild (macht `TA`).
  · Die laufende Runde bleibt, wie sie ist. **Blitz hat eine Uhr:** `bzPause` (`js/modi/blitz.js`) hält sie an und verdeckt den Chart. Neue Zeitgeber in Blitz deshalb nur über
    `bzWait`, Zeitmessung nur mit `bzNow`. Ein neuer Modus mit Uhr braucht dasselbe (`weiter` in `tutZeig`).
  · „Eigenen Chart prüfen“ (Startansicht): `tutOwnBtn`/`tutOwn`, keine Übungsrunde, Hauptknopf „Eigenen Chart hochladen“ öffnet die Dateiauswahl (direkt im Tipp, sonst sperrt Safari),
    daneben „Schließen“. Der Knopf trägt `.tpre` (gilt nicht als Spielbildschirm) und pulsiert nicht (würde einen neuen Wert in `tutSeen` speichern).
  · Test: `node tests/tutorial-blatt.js` (360 × 664, 390 × 664, iPad, PC, je Deutsch/hell und Englisch/dunkel, gleichzeitig, rund 1,5 min, `NUR=Gerät`, `BILD=Ordner` für Bilder).
- Texte nur in `tutorials.json` (Anleitung oben in der Datei): je Modus `titel` und `schritte` (`id` + `text`, höchstens zwei Sätze, du,
  keine Regel-IDs). Reihenfolge und Auswahl der Schritte kommen aus der Datei, unbekannte ids werden übersprungen.
- Technik in `js/ui/tutorial.js` (bis 26.11.2026 Block „Kurz-Tutorials“ in `index.html`): Jeder Spielbildschirm meldet sich mit
  `tutCtx(key, neueRunde, daten)` an (count, findSub, recogNormal, recogHard, sub, blitz/show, progn, quizAsk). `TUTDEF[key]` legt je
  Schritt das echte Ziel-Element fest (`el`), bei Handlungen `hand` (wohin die Hand zeigt), `done`/`click` (wann es weitergeht), `opt`
  (nur wenn es passt, z. B. Tipp-Knopf, Bonusfrage). Fehlt ein Element, wird der Schritt übersprungen, nie blockiert.
- Übungsrunde in einer Sandbox: fester Beispielchart (`Math.random` = `seeded('tutorial '+key)`, Impuls bzw. feste Quizfragen,
  Tagesaufgabe mit eigenem Beispiel statt des echten Tages). Punkte-Meldungen zeigen „keine Punkte (Übungsrunde)“, Kopfzeile und
  Rang-Meldungen bleiben still. Am Ende (Los geht's, Überspringen, Esc) werden Punkte, Serie und der ganze `localStorage` zurückgesetzt,
  dann startet eine normale Runde (Quiz und Blitz: die unterbrochene Runde, falls gespeichert). Seit 05.12.2026 gilt das nur noch für
  Überspringen/Esc aus einem Spielbildschirm; „Los geht's“ siehe unten.
- **Vorstufen und Weiterspielen (seit 05.12.2026, Lenny):** Der Knopf steht schon in jeder Vorstufe (`pick` für count/find/sub, `recognize`,
  `pathBlitz`, Blitz-Schwierigkeit, Prognose-Schwierigkeit): oben rechts in der Karte `.tutpre`, Knopf mit Klasse `.tpre` (gilt nicht als
  Spielbildschirm für `fbOnGame` und die Tab-Leiste). Anmeldung `tutPre(modus, zurück)`; Tutorial = zuletzt gewählte Schwierigkeit (find: `findLvl`;
  recog/progn: `waveChecker.tutLast`, sonst Leicht). `tutSet(modus, wert)` merkt beim Start aus der Vorstufe die Einstellung (Muster, `'n'`/`'s'`,
  `{a, l}` bei progn, `{o, l}` bei Blitz), `tutNorm(modus)` startet damit eine normale Runde.
  Ende über „Los geht's“: Ist die Übungsrunde noch offen (`TUTCONT`: count, recog-schwer, sub, progn, progn-schwer; offen = kein „Nächster Chart“,
  `tutFin`), bleibt sie mit allen Punkten stehen, im letzten Schritt steht `weiter_zaehlen` („Mach jetzt weiter, deine Punkte bleiben stehen.“), und
  sie zählt ab dann wie eine normale Runde (`FB.tut` aus, `FB.tutx`; Punkte aus den Übungsschritten selbst zählen nicht). Ihr „Nächster Chart“
  (`tutNext` in allen Modi, `TUTNX`) startet die zuletzt gewählte Einstellung. Abgeschlossene Runde: `tutNorm` bzw. die Runde des Spielbildschirms.
  Überspringen/Esc aus der Vorstufe führt zurück in die Vorstufe. Testzugriff `TUTCONT` (true = weitergespielt).
- Sprechblase (seit 05.12.2026, `tutFit`, `tutPlace`, `tutBH`): verdeckt ihr Element nie; PC/iPad daneben (ab 230 px Breite), sonst darunter/darüber,
  Handy nur darunter/darüber. Beim ersten Zeigen (und erneut, falls ein Neuaufbau verschiebt) scrollt die Seite, bis Element und Blase zusammen passen
  (`body.tut-on` hat dafür unten Platz; die Blase darf die feste Leiste `.dock` überdecken, das Element nicht). Zu hohes Element: Blase am Rand, nie
  über dem Tipp-Punkt der Hand. Ziel darf auch ein Rechteck sein (`tutZone`).
- Neuer Modus: `tutCtx` im Spielbildschirm aufrufen, Eintrag in `TUTDEF`, in `tutorials.json` und in `TUTKURZ` samt Clip in `TA`, Öffner in `tests/tutorial.js` (`OPEN`, Vorstufe
  `PRE`); in der Vorstufe `tutPre`, Einstellung mit `tutSet`, Fall in `tutNorm`/`TUTMODE`, „Nächster Chart“ über `tutNext`.
- Test: `node tests/tutorial.js [Durchläufe]` (Playwright, Handy 390 × 664/iPad/PC, `NUR=Gerät`, rund 4,5 min; Geräte gleichzeitig mit je eigenem `PORT`): Knopf und Puls in Vorstufe und
  Spielbildschirm, jedes Tutorial ab der Vorstufe bis zum Ende mit echten Tipps an die Stelle der Hand, alle Pflichtschritte, Blase im Bild und weder
  über ihrem Element noch über dem Tipp-Punkt, danach offene Runde mit Punkten bzw. normale Runde mit der zuletzt gewählten Einstellung, Spielstand
  unverändert, Überspringen zurück in die Vorstufe, Neustart, Weiterzählen in „Wie geht es weiter?“, Datei-Prüfung (zwei Sätze, keine Regel-IDs).
  Testzugriff: `TUTS()` (Schritt, Handlung, Hand-Punkt), `TUTLAST`, `TUTCONT`. Nach Änderungen an Tutorials, an `tutorials.json` oder an
  Bedienelementen eines Modus laufen lassen.
