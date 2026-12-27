# Wave-Checker

Lern-App für Elliott-Wellen (Deutsch, seit 08.12.2026 auch Englisch). Statische Seite ohne Build-Schritt und ohne Framework: `index.html` (nur Gerüst), `css/app.css`, `js/…`.
Veröffentlicht wird über `main` (Vercel, https://elliott-wellen-checker.vercel.app, ohne Einstellungen). Server: Supabase (`supabase/`). Gestaltungsregeln: `DESIGN.md`.

**Lies nur die Dateien, die für die Aufgabe nötig sind.** Vor Arbeiten an einem Thema die passende Datei aus „Thema → Datei in docs/“ lesen: Dort stehen Details, Fehlersuchen,
Testzugriffe und welche Tests nach welcher Änderung laufen. Funktion gesucht: `docs/dateien.md` oder `grep`. **Neues Wissen kommt in die passende Datei in docs/, hierher nur neue feste Regeln.**

## Wo liegt was
| Bereich | Datei |
|---|---|
| Gerüst, Reihenfolge der Skripte; Styles und Design-Tokens; Schriften | `index.html`, `css/app.css`, `fonts/` |
| Admin-Testmodus (allererstes Skript) | `js/testmodus.js` |
| Schalter `APP_CFG`, Werte des Lernstands `LS_CFG` | `js/konfig.js` |
| Sprache, Übersetzungen | `js/sprache.js`, `lang/de.json`, `lang/en.json` |
| Regeln je Muster (`PAT`), Prüffunktionen (`check`, `hardFails`) | `js/regeln/` |
| Chart-Generatoren, Kursdaten | `js/generator/` |
| Charts zeichnen, Punkte setzen, geteilte Zählung (`zlSvg`, `zlOpen`) | `js/chart/` |
| Spielstand, Ränge (Logik) | `js/speicher.js` |
| Gemeinsame Bausteine (`keepView`, `stepAt`, `chTouch`, Icons) | `js/ui/bausteine.js` |
| Startseite, Spielmodi-Ordner, Musterwahl, Kopfzeile | `js/ui/startseite.js`, `spielmodi.js`, `menue.js`, `kopfzeile.js` |
| Erster Besuch, Einführung, Kurz-Tutorials (Clips davor) | `js/ui/einstieg.js`, `wegfuehrer.js`, `tutorial.js` (`tutorial-animationen.js`) |
| Rang-Blatt mit Konto, Seite „Meine Ränge“ | `js/ui/raenge.js`, `meine-raenge.js` |
| Lernbereich, Cheat Sheet, „Warum? Regel ansehen“ | `js/ui/lernen.js`, `cheat-sheet.js`, `warum.js`, `regel-anker.json` |
| Rechtliches, Feedback und `?chart=`, Bild teilen, Bildansicht | `js/ui/rechtliches.js`, `feedback.js`, `bild-teilen.js`, `bildansicht.js` |
| Spielmodi (je Modus eine Datei), Quiz, Tagesaufgabe | `js/modi/` |
| „Wie geht es weiter?“ und Zählen im eigenen Chart (`progn`) | `js/modi/prognose.js`, `prognose-pruefen.js` |
| „Eigenen Chart prüfen“: Hochladen, Bilderkennung | `js/modi/eigener-chart.js`, `eigener-chart-erkennung.js` |
| „Mein Lernstand“ | `js/lernstand/` |
| EW-Marathon | `js/marathon/`, `tools/marathon-logik.js` |
| Community, Freunde, Galerie, Prognosen, Statistik, Abgleich im Konto | `js/community/` |
| Datenbank (Tabellen, RLS, Funktionen), Edge Functions | `supabase/schema.sql`, `supabase/functions/` |
| Service Worker, Manifest, App-Symbole, englische Vorschau, kurze Adresse `/x` | `sw.js`, `manifest.webmanifest`, `manifest.en.webmanifest`, `icons/`, `en/index.html`, `x/index.html` |
| Start der App (letztes Skript) | `js/start.js` |
| Lerninhalte: Regelwerk-Lernversion mit Abbildungen, Quizfragen, Tutorial-Texte, Begriffe für Freitext | `lernen/`, `quiz/`, `tutorials.json`, `fehler-schluesselwoerter.json` |
| Tests | `tests/` |

## Feste Regeln

**Skripte**
- Normale Skripte, kein `type="module"`, kein import/export, ein gemeinsamer globaler Bereich. **Namen sind global:** Ein neuer Name auf oberster Ebene darf nirgends schon vorkommen.
- **Ladereihenfolge:** Code, der beim Laden sofort läuft, darf nur Dinge aus früheren Dateien bzw. weiter oben nutzen (Funktionsrümpfe alles). `rkBtn` läuft schon beim Laden von `js/ui/bausteine.js`.
- Neue Datei in `index.html` vor `js/start.js` eintragen, mit Kopfkommentar, wofür sie da ist. `js/start.js` bleibt das letzte, `js/testmodus.js` das erste Skript.

**Spielstand**
- **localStorage-Schlüssel nie umbenennen, sonst gehen Spielstände verloren.** Alle mit Vorsilbe `waveChecker.`: `progress`, `resume`, `path`, `daily`, `ranks`, `rankNew`, `quiz`, `blitz…`, `findLvl`, `fehlerTexte`,
  `guide`, `intro`, `tutSeen`, `tutLast`, `pgTools`, `ocFade`, `theme`, `lang`, `commNick`, `commAuth`, `commSeen`, `commMe`, `zlFade`, `pushAsk`, `pushEp`, `progSync`, `lernstand`, `statDev`, `statDay`,
  `statQ`, `statOff`, `einstieg`, `marathon`; sessionStorage `besuch`, `visit`, `von`. Bedeutung: `docs/dateien.md`.
- Im Konto abgeglichene Werte (`FSKEYS`): **keine Listen, die schrumpfen sollen** (`_jmax` nimmt die längere, Altes kommt sonst zurück).
- Keine anderen Browser-Speicher (IndexedDB, Cookies, Cache): Der Testmodus kennt sie nicht.

**Server (Supabase)**
- **Änderung an `supabase/schema.sql`: Lenny muss die Datei erneut im SQL Editor ausführen. Geänderte Edge Function: Lenny muss sie neu deployen** (Verify JWT aus). Beides am Ende der Antwort ausdrücklich sagen,
  auch neue Secrets. `schema.sql` bleibt mehrfach ausführbar. Die App muss auch ohne den neuen Stand weiterlaufen.
- RLS überall an, nur Lese-Regeln; geschrieben wird nur über Funktionen in `schema.sql`, die Anmeldung, Sperre, Rang, Limits und Links prüfen. Neue Regeln dort, nicht nur im Browser.
- **Funktionen, die `_me`/`_acct`/`_profile` aufrufen, nie `stable`** (sie schreiben, PostgREST führt `stable` schreibgeschützt aus).
- **Nie ein geheimer Schlüssel im Code oder Repo** (nur Publishable Key, Turnstile-Site-Key, öffentlicher VAPID-Schlüssel). Secrets nur in Supabase: `TURNSTILE_SECRET`, `VAPID_PRIVATE_KEY`, `TWELVEDATA_KEY`, `DEEPL_KEY`.
  Kursabfragen und DeepL nur in den Edge Functions.
- Neue Edge Function → `TMFN` in `js/testmodus.js` (sonst im Testmodus gesperrt; nie `true`, wenn sie etwas speichert oder zählt).
- **`sw.js` nur für Push und Antippen, nie fetch/caches** (sonst sehen Nutzer nach Updates alte Versionen).

**EW-Marathon**
- **Nach Änderungen an Regeln, Generatoren, `recogChk`, `ffGen`/`ffHardOk`, `pgLeichtOk` oder `fehler-schluesselwoerter.json`: `node tools/marathon-logik.js` ausführen, und Lenny muss die Function `marathon` neu
  deployen** (sonst wertet der Server mit dem alten Stand; `tests/marathon-db.js` meldet das).
- Die Etappen sind die normalen Modi (Muster erkennen Schwer, Fehler finden Schwer, Blitz Mittel, Wie geht es weiter? Leicht): Ein neuer Schritt dort gilt auch im Marathon. Prüft er etwas, muss die Function ihn
  kennen (`mtJudge`, Punkte `mtPts`). Der Browser schickt nur Antworten, nie Punkte. Punkte nur in `MT_CFG`.

**Texte und Sprache**
- Texte in der App auf Deutsch, Anrede „du“. Kommentare im Code ebenfalls Deutsch, mit Datum und „Lenny“ bei Umbauten.
- **Zweisprachigkeit (Lenny):** Jede Änderung an sichtbaren Texten (neu, geändert, gelöscht) immer gleichzeitig in `lang/de.json` und `lang/en.json`, ebenso in den englischen Lerninhalten (`*.en.*`, neue Überschrift
  → `LRN_EN`) und Schlüsselwortlisten. Fachbegriffe nach `docs/glossar-de-en.md`. **Vor jedem Commit `node tests/sprache-schluessel.js`** (unter 1 s).
- **Ganze Sätze:** Satz mit eingesetzten Labels, Zahlen oder HTML nie mit `+` bauen, sondern `satz('… {0} …', a)`; Datum/Zahl über `t('… {0} …')` und `toLocaleString(LOC)`.
- Von der App erzeugte Texte nie als fertigen Satz speichern, sondern als Ereignis mit Werten; Prüfergebnisse werden deutsch gespeichert und beim Leser übersetzt.
- Neue Stelle mit Nutzertext → Klasse in `SPR_USER`; mit Übersetzen: `trEl`, danach `trBtn`, neuer Typ auch in `tr_source`.
- Regel-IDs nie in der Oberfläche. Ergebnis immer „regelkonform“ bzw. „verstößt gegen …“, nie „richtige Zählung“. Keine Kursprognose, keine Anlageempfehlung.
- Lerninhalte und Regeln nur aus dem Regelwerk, Stufen Regel/Warnsignal/Faustregel wie dort. Neue Quizfragen mit `"freigegeben": false`, live erst nach Lennys Freigabe.

**Datenschutz**
- Kein CDN, keine Google Fonts, keine Analyse- oder Tracking-Tools. Jeder neue externe Dienst und jede neue Speicherung gehört in die Datenschutzerklärung (`RECHT` in `js/ui/rechtliches.js`, nur dort;
  Claude darf Absätze für neue Funktionen selbst schreiben), dabei `RECHT_STAND` anpassen.

**Einführung (Lenny):** Jedes neue große Feature bekommt einen kurzen Schritt in der Einführung (`GUIDE` in `js/ui/wegfuehrer.js`, DE und EN), Erwartung in `WANT` in `tests/einfuehrung.js`. Reine Admin-Funktionen nicht.

**Checkliste neuer Modus, Schritt oder Bildschirm**
- Ergebnis: `lsRec` (sonst fehlt er im Lernstand). Runde: `fbRound` vor dem Losen, `fbReg` nach dem Aufbau, Fall in `fbLoad`. Hinweis: `tutCtx`, `TUTDEF`, `tutorials.json`, in der Vorstufe `tutPre`/`tutSet`/`tutNorm`.
- Aktuelles Feld mit `stepAt` markieren, **kein eigenes scrollIntoView**. `render` über `keepView`, Aufgabentexte einer Runde etwa gleich lang (`taskMin`), kein Hinweis-Kasten im Chart.
- Höhen mit vh immer zusätzlich als svh/lvh. Neue Vollbild-Ansicht: `var(--tmh)` in `css/app.css`.
- Liste in `js/start.js` (Hauptmenü-Knopf, `NAVTAB`, `SCR`) und Fall in `backTarget`.
- Neuer Nebeneffekt in `progn` bzw. `imgVerify` (Zählen, Speichern, globale Listener) → bei `ST` (unsichtbares Zeichnen fürs Bild) auslassen.

**Checkliste neue Regel**
- Eintrag in `regel-anker.json` und `regel-anker.en.json`, Satz in `ffKonkret` und `ffKonkretEn`, Begriffe in `fehler-schluesselwoerter.json`; mit Hilfsgrößen statt `u[i]` das Feld `ix`; danach Marathon-Logik neu bauen.

**Neue Stelle mit Emoji-Reaktionen:** Typ in `react_list`/`react_toggle`/`_rx_can` und Spalte in `reactions`.

## Arbeitsweise und Testumfang
- Testen mit Playwright (Chromium ist vorinstalliert), immer auf Handy (iPhone), iPad (Touch) und PC (Maus). `PWCH=chrome` bzw. `msedge` für einen installierten Browser (Edge 157 braucht Playwright ab 1.65). Community-Tests brauchen
  `@electric-sql/pglite` im `NODE_PATH`. Neue Tests liefern Dateien mit `'Content-Type': require('./typ')(p)` aus. Tests mit `navigator.webdriver` starten Deutsch und als bekanntes Gerät (außer `window.EIN_TEST`).
- Testumfang nach Größe der Änderung (Regel von Lenny, seit 24.11.2026):
  · Klein (Text, Design, eine Funktion in einem Modus): nur gezielte Tests für das Geänderte plus ein kurzer Rauchtest, dass die App startet.
  · Mittel (Bedienung, Zieh-/Tipp-Logik, ein Modus umgebaut): gezielte Tests plus die bestehenden Tests dieses Modus.
  · Groß (Generator, Regel-Checker, mehrere Modi): voller Testlauf mit vielen Runden.
  Lange Dauertests (tausende Runden) nur bei großen Änderungen oder wenn Lenny es ausdrücklich verlangt. Steht im Auftrag ein größerer
  Testumfang, gilt dieser. Die Hinweise „immer auf Handy, iPad und PC“ und „nach Änderungen an … laufen lassen“ (hier und in docs/) gelten
  innerhalb dieses Umfangs. Am Ende kurz sagen, welche Tests gelaufen sind und wie lange sie gedauert haben.
- Vor jedem Veröffentlichen von Änderungen an „Wie geht es weiter?“ Schwer: `node tests/schwer-touch.js`. Nach jeder Änderung an `fehler-schluesselwoerter.json`: `node tests/fehler-text.js` und `node tests/fehler-text-en.js`.

## Thema → Datei in docs/
| Thema | Datei |
|---|---|
| Alle Dateien mit Funktionen, Aufbau von `progn`, localStorage-Schlüssel, Test-Server | [docs/dateien.md](docs/dateien.md) |
| Startseite, Tab-Leiste, „← Zurück“, Kopfzeile, Rang-Symbol = Konto, Ränge je Modus, erster Besuch und Einstufung | [docs/startseite-navigation.md](docs/startseite-navigation.md) |
| Spielen ohne Scrollen (Schritt-Fokus), Seite bleibt stehen, Punkte ziehen, Label-Stapel, „Subwellen zählen“ | [docs/chart-bedienung.md](docs/chart-bedienung.md) |
| Einführung, Kurz-Tutorials „So geht's“ | [docs/tutorials.md](docs/tutorials.md) |
| „Fehler finden“: beteiligte Wellen je Regel (`FFPS`), Freitext, Schritte, „Wertung falsch?“, Generator, Ergebnis-Leiste | [docs/fehler-finden.md](docs/fehler-finden.md) |
| „Wie geht es weiter?“: Leicht, Zoom, Beschriftung, Werkzeuge, Einrasten, sechs Wellengrößen, `PGS`, Touch-Test | [docs/wie-geht-es-weiter.md](docs/wie-geht-es-weiter.md) |
| „Eigenen Chart prüfen“: Übersicht, Ergebnis, Teilen als Bild, probierte Ansätze, Testbilder, offene Probleme | [docs/eigener-chart.md](docs/eigener-chart.md) |
| „Eigenen Chart prüfen“: genaue Schwellen von Erkennung, Kerzen, Steuerung, Unterteilungsprüfung | [docs/eigener-chart-details.md](docs/eigener-chart-details.md) |
| „Meine Ränge“, neue Ränge, Abzeichen, Aufstiegs-Ansicht | [docs/raenge.md](docs/raenge.md) |
| „Mein Lernstand“, „Gezielt üben“, „Heute fällig“, Wochenrückblick | [docs/lernstand.md](docs/lernstand.md) |
| Regelwerk-Seite, Inhaltsverzeichnis, „Warum? Regel ansehen →“ | [docs/lernbereich.md](docs/lernbereich.md) |
| Quiz: Technik, Rechenfragen, Prüfliste der Fragen | [docs/quiz-grundbegriffe-neu.md](docs/quiz-grundbegriffe-neu.md) |
| EW-Marathon | [docs/marathon.md](docs/marathon.md) |
| Community, Konto, Anmelde-Code, Moderation, Freunde, Reaktionen, Push, Galerie, Prognosen, Ungelesen, Abgleich im Konto, Übersetzen, Statistik; Einrichtung in Supabase | [docs/community.md](docs/community.md) |
| Admin-Testmodus | [docs/testmodus.md](docs/testmodus.md) |
| Rechtliche Seiten, Datensparsamkeit, Feedback (Tally), Entwickler-Adresse `?chart=<Code>` | [docs/rechtliches-feedback.md](docs/rechtliches-feedback.md) |
| Englische Version; Glossar; Prüfliste; E-Mail-Vorlagen | [docs/sprache.md](docs/sprache.md), [docs/glossar-de-en.md](docs/glossar-de-en.md), [docs/uebersetzung-pruefen.md](docs/uebersetzung-pruefen.md), [docs/email-vorlagen.md](docs/email-vorlagen.md) |
