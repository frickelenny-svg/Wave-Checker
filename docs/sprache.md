# Englische Version (seit 08.12.2026, Lenny)

Etappe 1 von 3: Grundgerüst und Oberfläche. Etappe 2 (08.12.2026): Lerninhalte (Lernversion, Tutorials, Quiz, Erklärtexte der Modi, Ziele von „Why? See rule“).
Etappe 3 (09.12.2026): alles außerhalb der Oberfläche (Push, Teilen und Vorschau, Formate, Fehlermeldungen, Nutzertexte übersetzen mit DeepL), siehe unten.
Glossar: [glossar-de-en.md](glossar-de-en.md). Prüfliste mit 20 Regelsätzen Deutsch neben Englisch: [uebersetzung-pruefen.md](uebersetzung-pruefen.md).

## Lerninhalte (Etappe 2)

- Eigene englische Dateien, inhaltlich identisch, geladen je nach `LANG`: `lernen/regelwerk-lernversion.en.md` (`LMD` in `js/ui/lernen.js`),
  `quiz/fragen.en.json` (nur frage, antworten, erklaerung je id; Rest aus `quiz/fragen.json`), `tutorials.en.json` (gleicher Aufbau),
  `regel-anker.en.json` (`WHYF` in `js/ui/warum.js`). **Änderung an einer deutschen Datei → englische ebenso** (`tests/lerninhalte-en.js` prüft Vollständigkeit).
- Kapitel und Unterkapitel werden im Code weiter mit den deutschen Überschriften angesprochen (Quiz-Abschnitte, Blitz, „Jetzt üben“, `UEBEN`, `QUIZKAP`);
  `lrnEn` mit der Tabelle `LRN_EN` (`js/ui/lernen.js`) übersetzt sie für die Suche. **Neue Überschrift → Eintrag in `LRN_EN`.**
- Stufen-Abzeichen erkennen auch „Rule“, „Warning sign“, „Rule of thumb“ (`lvLi`).
- Lerninhalte stehen in `SPRLRN` (`translate="no" lang="en"` bzw. wie bisher `lang="de"`): Sie werden nie nachgeschlagen, kommen schon fertig.
- „Fehler finden“: „In the chart: …“ aus `ffKonkretEn` (eigene Sätze, `js/modi/fehler-finden.js`; **neue Regel → Satz in `ffKonkret` und `ffKonkretEn`**),
  Schwer „The rule in simple words“ und „In other words“ aus `einfach_en`/`anders_en` in `fehler-schluesselwoerter.json`. Musternamen an den Wellen über `labTx`.
- Regeltexte, Tipps 1–3 und Befunde der Modi kommen wie in Etappe 1 aus `lang/en.json`; „Harte Orientierung:“ heißt „Warning sign:“.

## Wie es funktioniert

- `js/sprache.js` ist das zweite Skript (nach `js/konfig.js`), damit alles danach `LANG`, `LOC`, `t()` und `tx()` kennt.
- **Schlüssel = deutscher Text.** `lang/en.json` ordnet jedem deutschen Text den englischen zu. Fehlt ein Eintrag, bleibt der deutsche
  Text stehen (Deutsch ist der Rückfall). `lang/de.json` ist nur eine Liste aller Schlüssel zum Nachschlagen (Deutsch → Deutsch), sie wird nicht geladen.
- Nur bei Englisch wird `lang/en.json` geladen (synchron beim Start, rund 2.100 Einträge). Bei Deutsch läuft nichts mit, die App ist unverändert.
- **Übersetzung beim Einfügen ins Dokument:** Die App baut ihre Bildschirme mit `innerHTML` aus deutschen Texten. `js/sprache.js` übersetzt
  Textknoten und die Attribute `title`, `placeholder`, `aria-label`, `alt`, `aria-roledescription`, sobald sie ins Dokument kommen
  (eingehängte `innerHTML`/`textContent`/`innerText`/`insertAdjacentHTML`/`setAttribute` plus MutationObserver). So musste der Code der Modi
  kaum angefasst werden.
- **Muster mit Platzhaltern:** Schlüssel mit `{0}`, `{1}` … passen auf beliebigen Text, z. B. `"{0} regelkonform! +{1} Punkte": "{0}
  rule-compliant! +{1} points"`. Die eingesetzten Stücke werden selbst wieder übersetzt (bis Tiefe 2), Zahlen bekommen englisches Format (`1.234,5` → `1,234.5`).
- `t('Text', a, b)` für Texte, die nicht im DOM landen (Meldungen, `confirm`, Canvas, Export-Bild); `tx(s)` übersetzt einen fertigen String. Steht ein Text ganz in „…“, übersetzt `sprTr` zuerst das Innere
  (sonst zerteilt ihn ein Muster wie „{0} von {1}“, 27.12.2026; Prüfung in `tests/sprache.js`).
- Datumsformat: `LOC` (`de-DE` bzw. `en-US`) in `toLocaleDateString`.
- `<html lang>` wird auf `de` bzw. `en` gesetzt.

## Was nicht übersetzt wird

- Alles in einem Element mit `translate="no"` (und darin). Kurzform: `SPRDE` = `' translate="no" lang="de"'`.
  Genutzt für Impressum und Datenschutz (`js/ui/rechtliches.js`). Die Community-Regeln werden übersetzt. Lerninhalte: `SPRLRN` (siehe oben).
- Hinweis davor: `sprNoteLegal()` „Legal notice in German“ (bei Deutsch leer). Der Hinweis „Learning content coming soon in English“ ist seit Etappe 2 weg.
- **Selbst gewählte Namen** (24.12.2026): @Namen und Anzeigenamen immer mit Klasse `.cmu` (in `SPR_USER`) bzw. `cmuH(name)`, sonst wird aus „Impuls“ auf
  Englisch „Impulse“. aria-label am selben Element vorher mit `t('… {0}', name)` bauen. In Texten mit `@{0}` bleibt der Einsatz unübersetzt (`sprTr`, `satz`).
  Nur Platzhalter („Mitglied“, „Ohne Namen“) werden übersetzt.
- **Inhalte von Nutzern** (Titel, Texte, Kommentare, Privatnachrichten, Chart-Titel, Notizen): Klassen in `SPR_USER`. **Neue Stelle mit
  Nutzertext → Klasse dort ergänzen**, sonst würde z. B. ein Beitrag mit dem Titel „Neu“ zu „New“.
- `TEXTAREA`, `SCRIPT`, `STYLE`, editierbare Elemente.
- Die KI-Fassung des Regelwerks bleibt Deutsch.

## Sprachwahl

- localStorage `waveChecker.lang` = `{de: Zeitpunkt, en: Zeitpunkt}`, die jüngere Wahl gilt. Ohne Wahl (seit 27.12.2026, Lenny): `navigator.languages` der Reihe nach,
  die erste Sprache, die Deutsch oder Englisch ist (auch de-AT, de-CH, en-GB), sonst Englisch; gilt auch für bisherige Nutzer ohne eigene Wahl. Automatisierte Browser (`navigator.webdriver`, alle Tests) starten Deutsch. `?lang=en` bzw. `?lang=de` setzt die Wahl.
- Umschalter „Deutsch / English“ im Rang-Blatt (`sprPickHtml`, `sprPickBind`), Wechsel lädt die Seite neu.
- Umschalter „DE | EN“ in der Kopfzeile (`#sprhd`, `sprHdHtml`, seit 27.12.2026, Lenny): nur auf der Einstufungsfrage und der Startseite (voll und reduziert), siehe
  [startseite-navigation.md](startseite-navigation.md). Gleiche Umschaltung (`sprSet`).
- Vor dem Neuladen wartet `sprSet` auf `nsVorNeu` (`js/community/erfassung.js`, höchstens 2 s): laufendes Senden der Statistik abwarten, Rest schicken. Sonst bricht das Neuladen
  eine Anfrage ab, die der Server schon gezählt hat, und die neue Seite schickt dieselben Zähler (Herkunft, „Frage angezeigt“) noch einmal.
- Konten: `lang` steht in `FSKEYS` (`js/community/fortschritt.js`) und wird mit dem Fortschritt abgeglichen (`progress_save`). Bringt das Konto
  eine andere Wahl mit, lädt die Seite einmal neu. **Dafür muss schema.sql erneut laufen** (`lang` in der Liste erlaubter Schlüssel von
  `progress_save`); ohne das bleibt die Wahl nur auf dem Gerät.

## Neue Texte

1. Deutschen Text wie bisher in den Code schreiben.
2. In `lang/en.json` einen Eintrag ergänzen (genauer Text ohne führende/abschließende Leerzeichen; mehrere Leerzeichen zählen als eines).
   Variabler Teil → `{0}`.
   **Ganze Sätze (seit 23.12.2026, Lenny):** Steht im Satz ein Element (Kreis-Label `<span class="c1">`, `<b>`, `stufe()`) oder setzt er sich aus Werten zusammen,
   nie mit `+` aus Teilen bauen, sondern `satz('setzt die Zählung {0} fort ({1})', a, b)` (`js/sprache.js`): setzt den ganzen Satz vor dem Einfügen in
   beiden Sprachen zusammen. Als Text die Sprache der App, `.de` = deutsch (für alles, was gespeichert wird). Einsätze: Text wird übersetzt, HTML bleibt.
   Einzahl und Mehrzahl, Hoch und Tief usw. sind eigene Schlüssel. Mehrere Sätze oder eine Liste: `satzKette(liste, trenner)`; Nutzertext in
   `<span translate="no">`. Ergebnis ist ein Objekt: für String-Methoden vorher `String(…)`.
   Gespeicherte Prüfergebnisse (`IMG.res.rows`, `count.res.rows`) sind immer deutsch und werden beim Leser übersetzt; „Teilwelle (4) überschneidet
   Teilwelle (1)“ leitet `sprSub` aus dem Satz über Wellen ab.
   Seit 31.12.2026 (Lenny, Großtest): `sprTeile` zerlegt aneinandergesetzte Texte („Tipp 3: Regelwerk, Abschnitt Diagonale. Welle 4 …“, „(Regelwerk, Abschnitt …) …“,
   „„Regel“ (Regelwerk, …)“, „· vor 5 Min.“, „# Kanal“) und übersetzt jeden Teil einzeln; vorher blieb der ganze Satz halb deutsch. Fehlt ein Teil, bleibt alles wie bisher.
3. `node tests/sprache.js` meldet jeden noch deutschen sichtbaren Text (Umlaute, „„“ oder typische deutsche Wörter, `SPR_DE`) und jeden
   Text, für den kein Eintrag gefunden wurde (`SPR_MISS`, im Browser abrufbar).
4. Musternamen und Begriffe nach dem Glossar.
5. **Von der App erzeugte Texte nie als fertigen Satz speichern**, sondern als Ereignis mit Werten (siehe Etappe 3); der Leser baut den Satz.
6. **Neue Stelle mit Nutzertext und Übersetzen:** Text über `trEl`, danach `trBtn`; neuer Typ auch in `tr_source`.
Anlass für `satz()` (Lenny): „setzt die Zählung ③–④ fort“ blieb auf Englisch deutsch.

## „Fehler finden“ Schwer

Die Freitext-Prüfung (`js/modi/fehler-text.js`) versteht Deutsch und Englisch gleichzeitig, unabhängig von der Spracheinstellung:
englische Zahlwörter und Ordnungszahlen, Verneinungen (not, no, never, without, missing, fails …), Modalverben (must, should, may, can …),
Spiegelung (below/above, low/high …), Kurzformen (doesn't, isn't …). In `fehler-schluesselwoerter.json` stehen die englischen Begriffe
neben den deutschen in denselben Gruppen (rund 1.400). Neue Formulierungen dort ergänzen, dann beide Tests laufen lassen.

## Etappe 3: Server, Teilen, Formate, Übersetzen (09.12.2026, Lenny)
**Dafür muss Lenny schema.sql erneut ausführen, `push-senden` neu deployen, die Function `uebersetzen` deployen (Verify JWT aus) und das Secret `DEEPL_KEY` anlegen.**
- **Sprache eines Kontos auf dem Server:** `_user_lang(uid)` (schema.sql, nach `progress_save`) liest `progress.data.lang` = {de, en} mit Zeitpunkt, die jüngere gilt;
  ohne Wahl, Gäste und ohne Profil Deutsch. `push_claim` liefert sie je Eintrag (`lang`), `message()` in `push-senden` schreibt jede Art (dm, req, acc, reply, fc, wk, ff)
  in dieser Sprache, Zahlen mit `toLocaleString('en-US' | 'de-DE')`, Musternamen aus `MUSTER_EN`. Die Function `prognosen` liefert nur Fehlercodes, keine Sätze.
- **Ereignisse statt fertiger Sätze:** geteilte Prognose im Privatchat hat `body = ''` und die Karte `fc`; Chat-Liste und Push bauen den Satz beim Leser
  („Prognose BTCUSD ▲ steigt“ bzw. „Forecast BTCUSD ▲ rises“). Alte Nachrichten wandelt schema.sql beim Ausführen um (nur der feste Satz, eigene Texte bleiben).
  Gegenzählungen in der Moderation: Text im Browser. Alte `posts.check_text` („n: Text; n: Text“) teilt `cmCheckCard` in Zeilen, die übersetzt werden.
- **Teilen und Vorschau:** `shareUrl()` = `/` bzw. `/en/`; Teilen-Texte der Tagesaufgabe, der Ränge und das Export-Bild von „Eigenen Chart prüfen“ in der Sprache des
  Teilenden. `index.html` hat deutsche Beschreibung, Open Graph (`icons/og-de.png`), Twitter-Karte, hreflang; `en/index.html` dasselbe auf Englisch
  (`icons/og-en.png`) für Vorschau-Crawler (die kein JavaScript ausführen) und leitet Besucher auf `/` weiter (Sprache dann wie sonst). In Englisch setzt
  `js/sprache.js` Titel, Beschreibung, Open Graph und das Manifest `manifest.en.webmanifest`.
- **Formate:** Datum, Uhrzeit, Zahlen über `toLocaleString(LOC)`; Sätze mit Datum über `t('… {0} …')` (Prognose-Kasten `fcBox`, „bis {0}“, „{0} am {1}“), Uhrzeit
  ohne „Uhr“ in Englisch (`fcTime`). `sprNum` lässt englisch formatierte Zahlen (65,000.5) unverändert.
- **Fehlermeldungen:** `cmErrText` übersetzt Meldungen von Supabase (abgelaufene Sitzung, nicht bestätigt, gesperrt, RLS, Datenbankfehler …); Anmelde-Link mit
  Fehler (`#error_code=otp_expired`, `bad_code_verifier`, `access_denied`) liest `CM_AUTHERR` (`js/community/daten.js`), räumt die Adresse auf und öffnet das
  Anmelde-Blatt mit Satz (`cmAuthErrText`). Turnstile mit `language: LANG`, Anmelde-Link mit `&lang=en`.
- **Feedback:** Feld `sprache` (de/en) im Tally-Formular; auf Englisch eigenes Formular `PR6eN5` über `APP_CFG.feedbackEn` (`js/konfig.js`); leer = dasselbe deutsche Formular.
- **Nutzertexte übersetzen (DeepL):** `posts.lang`, `comments.lang`, `dm_messages.lang` setzt ein Trigger beim Absenden (`_text_lang`: Wortlisten, Umlaute, sonst die
  Sprache des Verfassers). Knopf „Übersetzen“ (`trBtn`, `js/community/uebersetzen.js`) bei anderer Sprache als der App, nie automatisch; Gäste „Zum Übersetzen anmelden“.
  Edge Function `uebersetzen` → `tr_source` (Rechte, Zwischenspeicher `translations`, Grenze 50 neue je Nutzer und Tag) → DeepL → `tr_save`. Einrichtung:
  [community.md](community.md), Abschnitt „Übersetzen (DeepL)“.

## Tests

- `node tests/sprache.js` (Playwright, Handy 390/iPad/PC, rund 3,5 min): 32 Bereiche in Englisch ohne deutschen Text, nichts breiter als
  390 px, Hinweise Lerninhalte/Rechtliches, Community-Regeln übersetzt, „Fehler finden“ Schwer mit englischen Antworten (IMP-3,
  „no new low/high“ bei FR-3, W4-3), Umschalter mit echtem Tipp, Neuladen, Konto, zweites Gerät.
- `node tests/sprachwahl.js` (Playwright, Handy 360/390, iPad, PC, rund 6 min, seit 27.12.2026): neue Geräte je Browsersprache, Vorrang von gespeicherter Wahl und `?lang=`,
  Umschalten bei der Einstufungsfrage in beide Richtungen (/, /x, /?von=…, auch während gesendet wird) mit Zählern, Kopfzeile, Tastatur, Seiten ohne Umschalter
  (`TEIL=sprache|wechsel|knopf`). Nach Änderungen an Sprachwahl, Kopfzeile oder Statistik-Versand.
- `node tests/sprache-saetze.js` (Playwright, Handy 390/PC gleichzeitig, rund 20 s, seit 23.12.2026): „Eigenen Chart prüfen“ und „Wie geht es weiter?“ Schwer auf
  Englisch: gemeldeter Fall (1-2-3-4-5, nur 3 und 4) mit echten Tipps, alle Zählweisen, sechs Größen, Teil-Zählungen, Auswahl, Löschen, 260 Prüfergebnisse
  samt Kurzfassung und Bild-Texten, Tipps 1–3, alle Regeltexte in beiden Richtungen; schlägt bei jedem deutschen Wort an (Wörter aus `lang/de.json`, die in
  keinem englischen Text vorkommen), Nutzertexte ausgenommen. Prüft auch, dass jeder Schlüssel von `satz(…)` in `lang/en.json` steht.
- `node tests/fehler-text-en.js` (ohne Browser, rund 1 s): alle 37 Regeln mit englischen Formulierungen, gemischte Sprache, vage Antworten.
- `node tests/fehler-text.js` muss weiter bestehen (deutsche Formulierungen).
- `node tests/lerninhalte-en.js` (Playwright, Handy 390/PC, Etappe 2): Dateien vollständig (Lernversion gleich aufgebaut, Quiz-ids, Tutorial-ids, Regel-Anker),
  Lernversion englisch mit Abzeichen, alle „Why? See rule“-Links (jede Regel, auch je Muster) mit echtem Tipp, ganze Quiz-Runde, jedes Tutorial, „Fehler finden“
  mit allen Regeln, keine deutschen Reste, nichts breiter als 390 px; Deutsch unverändert (deutsche Datei, deutsche Sprungziele, deutsches Tutorial).
- Etappe 3 (09.12.2026): `node tests/sprache-server.js` (ohne Browser, rund 2 s: Sprache je Konto, Push an ein englisches und ein deutsches Konto, alle Arten
  von `message()` mit Zahlenformat, Prognose als Ereignis, Umwandlung alter Nachrichten, Sprache beim Absenden), `node tests/uebersetzen-db.js` (ohne Browser,
  rund 2 s), `node tests/uebersetzen.js` (Playwright, Handy 390/PC, rund 20 s), `node tests/sprache-teilen.js` (Playwright, Handy 390/PC je Deutsch/Englisch,
  rund 17 s: Kopf und Vorschau, Teilen-Texte, Formate im Prognose-Kasten, Feedback mit `sprache`, Rechtliches mit Hinweis, Anmelde-Fehler).

- `node tests/sprache-regelsaetze.js` (Playwright, rund 10 s, seit 31.12.2026): jeder Regelsatz aller 12 Muster in beiden Richtungen so zusammengesetzt wie in den Modi
  (Tipp 1–3, Warnsignal-Kasten, Auflösung, Beschreibung), Stufen in der Musterwahl, Blatt „Mein Lernstand in diesem Modus“, Blitz „Verwechselt“; schlägt bei jedem deutschen Wort an.

- Wann: nach geänderten Regelsätzen (`ex`, `hint`, `name`) oder neuen Bausteinen davor `sprache-regelsaetze.js`; nach neuen Texten bzw. Begriffen `sprache.js`, `lerninhalte-en.js`, `fehler-text-en.js`; nach Textänderungen in „Eigenen Chart prüfen“ oder „Wie geht es weiter?“ Schwer `sprache-saetze.js`; vor jedem Commit `sprache-schluessel.js`.

- `node tests/sprache-schluessel.js` (ohne Browser, unter 1 s) prüft, dass kein Schlüssel nur in einer Sprache existiert: lang/, Tutorials, Quiz, Sprungziele, `einfach`/`anders` in
  `fehler-schluesselwoerter.json`, Platzhalter `{0}`. Läuft bei jedem Testlauf mit (`tests/typ.js`, `tests/community/pg.js` melden Befunde als Warnung).
