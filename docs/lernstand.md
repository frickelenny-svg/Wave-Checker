# Mein Lernstand (seit 05.12.2026, Lenny)

Persönliche Statistik, wie sicher man jedes Muster beherrscht. Nur für den Nutzer selbst sichtbar. Seit 07.12.2026 Teil der Seite „Meine Ränge“
(js/ui/meine-raenge.js: Lernstand je Muster im Blatt jedes Knotens, Übersicht unter dem Baum), erreichbar über das Rang-Blatt, über „Heute fällig“ und über die Mitteilung „Wochenrückblick“. Gestaltung: DESIGN.md, Abschnitt „Mein Lernstand“.

| Teil | Datei |
|---|---|
| Werte der Bewertung, Abstände der Wiederholung (`LS_CFG`) | `js/konfig.js` |
| Erfassen und Speichern (`lsRec`, `lsLoad`, `lsSave`, `lsFail`, `lsOk`, `lsMini`, `lsErrs`), Bewertung (`lsPct`, `lsLevel`, `lsTrend`, `lsPat`, `lsStats`, `lsDetail`, `lsTopRule`), Fälligkeiten (`lsDue`, `lsDueList`), Woche (`lsWeek`, `lsWeekStart`), Musterbaum `LSTREE` | `js/lernstand/erfassung.js` |
| Anzeige (`lernstand`, `lsShow`, `lsHist`, `lsMiniSvg`, `lsZoom`), „Heute fällig“ (`lsDueHtml`, `lsDueStart`), „Deine Woche“ (`lsWeekHtml`), Serien (`LSU`, `lsuStart`, `lsuRound`, `lsuDone`, `lsuNext`, `lsuBar`, `lsuEnd`, `lsuEndMix`) | `js/lernstand/anzeige.js` |
| Abgleich mit dem Konto (`lsAcct`, `lsSync`, `lsSoon`, `lsResetAcct`) | `js/community/lernstand-konto.js` |
| Tabelle `learn_results`, `learn_save`, `learn_list`, `learn_reset`, `learn_week_kick`, pg_cron `lernstand-woche`; Push-Schalter `push_prefs.wk` | `supabase/schema.sql` (Abschnitte „Mein Lernstand“ und „Push-Mitteilungen“) |
| Text der Mitteilung „Wochenrückblick“ (`message`, Art `wk`, Namen `MUSTER`) | `supabase/functions/push-senden/index.ts` |

## Erfassung
Ein Eintrag je Runde (bzw. je Quizfrage, je geprüfter Zählung im eigenen Chart) im localStorage `waveChecker.lernstand` = `{v, a (Konto), l (Einträge), q (noch zu
schicken), pt (letzter Abruf)}`, höchstens 3000 Einträge. Eintrag `{i, t, m, p, w, r, x, n, g, c, k}`: Modus wie `FB.m`, Muster (PAT-Schlüssel), Welle, Ergebnis
`e` (1. Versuch) / `t` (mit Tipps bzw. nach Fehlversuch) / `f` (falsch), verletzte bzw. übersehene Regel-IDs, Namen unbekannter Regeln, gewähltes Muster
(Muster erkennen, Blitz), kleiner Chart nur bei Fehlern (die letzten 8 je Muster), Startwert zum Nachspielen (wie `?chart=`).
Eine Runde ruft `lsRec` mehrmals mit derselben ID: erster Fehlversuch sofort `f`, beim Lösen `t`. Nie in der Übungsrunde eines Tutorials.

| Modus | Was zählt |
|---|---|
| Chart durchzählen | Prüfen; Fehlversuch mit Regeln und Welle |
| Fehler finden Leicht/Schwer | gefunden (`e`), „Ich weiß nicht“/daneben = übersehen (`f`) mit der gesuchten Regel; Schwer „Das meinte ich“ = `t` ohne Regel und ohne Fehler-Chart (zählt nicht als Fehler, seit 07.12.2026) |
| Muster erkennen, Blitz, Tagesaufgabe | richtig/falsch, gewähltes Muster (Verwechslungen); Schwer mit Regeln, wenn das Muster stimmt |
| Subwellen zählen | Prüfen je Runde, Regeln `s:…` |
| Wie geht es weiter? | Leicht: Fehler je Welle (`SUB-K`, `W4-3` …); Schwer: Befunde der Prüfung |
| Quiz | nur Fragen mit Feld `muster` in `quiz/fragen.json` (38 Fragen), dazu `regel`/`welle` |
| Eigenen Chart prüfen | je geprüfter Zählung ein Eintrag, Gewicht 0,3; erneut prüfen ersetzt ihn |

**Neuer Modus bzw. neue Prüfung: `lsRec` (bzw. `lsFail`/`lsOk`) aufrufen, sonst fehlt er im Lernstand.**

## Bewertung (`LS_CFG`)
Punkte 1 / 0,5 / 0, die letzten 30 Ergebnisse je Muster, jüngere zählen stärker (Faktor 0,94 je Ergebnis zurück), eigene Charts Gewicht 0,3.
Stufen: neu (unter 5 Ergebnissen, „Noch zu wenig Runden“), lernend (unter 60 %), sicher (ab 60 %), gemeistert (100 % und mindestens 20; bis 07.12.2026 über 85 %).
Trend: Durchschnitt der letzten 30 Tage gegen die 30 davor (ab je 3 Ergebnissen, Unterschied ab 5 Prozentpunkten). Kategorie = Durchschnitt ihrer bewerteten Muster.

## Anzeige
Übersicht: Zusammenfassung (Stärkstes Muster, Größte Baustelle bzw. Nächster Schritt, Runden), „Heute fällig“, „Deine Woche“, „Gezielt üben“, Musterbaum.
- **Worauf üben? (`lsFocus`, seit 07.12.2026)** Eine Logik für die Kachel, den Knopf „Gezielt üben“ und das Blatt jedes Knotens in „Meine Ränge“:
  a) Muster mit mind. 5 Runden unter 75 % (`LS_CFG.baustelleUnter`) → „Größte Baustelle“ = das schwächste; b) sonst nie geübte Muster → „Nächster Schritt“
  (zuerst aus der Kategorie mit dem niedrigsten Rang, „noch nicht geübt“); c) sonst „Größte Baustelle“ = niedrigste Quote. Antippen der Kachel = „Gezielt üben“.
  Im Blatt einer Kategorie bzw. eines Modus gilt dieselbe Regel nur für dessen Muster bzw. Runden; „Häufigste Fehler“ zeigt die Fehler genau dieses Musters
  (der erste ist die Regel, die die Serie in „Fehler finden“ übt). Stärkstes Muster ist nie dasselbe wie die Baustelle.
Detail: Verlauf, drei häufigste Fehler mit „Warum? Regel ansehen →“ (zurück mit „← Zurück zum Lernstand“), häufigste Problem-Welle, Verwechslungen,
letzte 5 Fehler als kleine Charts (Antippen = Vollbild mit roter Welle und „Diese Runde nachspielen“).

## Gezielt üben und „Heute fällig“
- „Dieses Muster üben“ / „Schwächstes Muster üben“: Serie aus 5 Runden, abwechselnd „Chart durchzählen“ und „Fehler finden“ mit genau diesem Muster und der
  häufigsten Fehler-Regel (`findSub(p, lvl, regel)`), Leiste `#lsub` „Runde x von 5“, am Ende Vorher/Nachher. „Nächster Chart“ führt in der Serie weiter
  (`tutNext` → `lsuNext`); wer die Serie verlässt, beendet sie.
- **Heute fällig** (Teil 2): Wiederholung je Muster nach 1, 3, 7, 14, 30 Tagen (`LS_CFG.wiederholung`). Berechnet aus dem Verlauf (`lsDue`), kein eigener Speicher,
  also auf allen Geräten gleich. Erstes Ergebnis bzw. falsch → erste Stufe (morgen); richtig beim 1. Versuch ab dem Fälligkeitstag → nächste Stufe; mit Tipps ab
  dem Fälligkeitstag → Stufe bleibt, neu ab heute; vor dem Fälligkeitstag → nichts (zu früh). Eigene Charts zählen nicht. Kalendertag in Ortszeit.
- Karte „Heute fällig“: Handy auf der Startseite unter der Tagesaufgabe, PC/iPad im Rang-Blatt, dazu unter dem Baum in „Meine Ränge“. Ohne fällige Muster
  keine Karte. Ein Klick (`lsDueStart`) = gemischte Serie, eine Runde je fälligem Muster (höchstens `faelligMax` = 5, am längsten überfällige zuerst), abwechselnd
  durchzählen und Fehler finden. Ende: je Muster Ergebnis, Stufe und „nächste Wiederholung in … Tagen“.
- „Wiederholung geschafft“ (19.12.2026, Lenny): jede Zeile der Ergebnisliste ist ein Knopf (`.lsrow` mit Pfeil `LSARR`, `data-lsg`) und startet `lsuStart(p)`;
  die Muster-Zeilen im Blatt von „Meine Ränge“ haben denselben Pfeil (öffnen `lsShow`). Test: `node tests/wiederholung.js` (Handy 390/PC × Deutsch/Englisch, rund 15 s).
- Zurück (`#back`) während einer Serien-Runde → Lernstand. Der Eintrag `#rkls` im Rang-Blatt entfällt, dort steht „Meine Ränge & Lernstand“.
- Anlass für `lsFocus` (07.12.2026, Lenny): „Leading Diagonale – 89 % gemeistert“ stand als Baustelle, obwohl andere Muster nie geübt waren. „gemeistert“ erst bei 100 % (`LS_CFG.gemeistertAb`).
  `lsWeak` = Muster für „Gezielt üben“.

## Konto
Gäste: nur im Browser. Konten: neue bzw. geänderte Einträge gehen gebündelt (2 s) mit `learn_save` an Supabase, beim Start und beim Öffnen des Lernstands holt
`learn_list` Geänderte. Gast meldet sich an → alle Einträge ins Konto. Abmelden bzw. anderes Konto → Einträge im Browser gelöscht (Dritte sehen nichts).
RLS: nur eigene Zeilen lesen, schreiben nur über die Funktionen (prüfen Konto, ID, Größe, Muster, Ergebnis; höchstens 500 je Aufruf, 5000 je Konto).
Mit dem Konto gelöscht; „Fortschritt zurücksetzen“ leert auch den Lernstand (`learn_reset`).

Ausgelöst wird der Abgleich in `lsAcct` (aus `cmMeSave`). Datenschutzerklärung Abschnitt 4, Absatz „Lernstand“ (Text 1:1 von Lenny), `RECHT_STAND` damals 6. Dezember 2026.
- Fehlersuche (06.12.2026, Lenny, Video: im Lernstand ließ sich angemeldet nicht runterscrollen): `lsPull` verglich auch den Abrufzeitpunkt `s.pt`, der nach
  jedem Abruf neu ist; jedes Neuzeichnen holte erneut ab und sprang nach oben (rund 200 Abrufe pro Sekunde). Jetzt Vergleich nur der Einträge (`lsSig`), Scrollposition bleibt.

## Wochenrückblick (Teil 2)
- Karte „Deine Woche“ im Lernstand: seit Montag (Ortszeit) Runden mit Vorwoche, Anteil beim 1. Versuch richtig, meistgeübtes Muster, Übungstage,
  „Aufgestiegen“ (jetzt sicher bzw. gemeistert und höher als am Montag) und „Abgerutscht“. Ohne eigene Charts.
- Mitteilung sonntags 18 Uhr UTC (19 Uhr MEZ, 20 Uhr MESZ): pg_cron `lernstand-woche` → `learn_week_kick()` legt je Konto mit Schalter `push_prefs.wk`, Push-Abo
  und Lernstand-Einträgen eine Zeile `wk` in `push_queue` an (höchstens einmal je Woche, `wk_at`) und stößt `push-senden` an. `push_claim` liefert die Zahlen
  der Woche (Berlin), die Function schreibt „Deine Woche im Lernstand“ / „12 Runden, 75 % beim 1. Versuch richtig (Vorwoche: 8). Am meisten geübt: Impuls.“
  (ohne Runden: Erinnerung). Antippen öffnet `/?lernstand=1` (`pushGo` bzw. `js/start.js`).
- Schalter „Wochenrückblick am Sonntagabend“ im Rang-Blatt unter „Mitteilungen“, anfangs **aus** (`push_prefs_set(…, p_wk)`; ältere Aufrufe ohne `p_wk` ändern ihn nicht).

## Einrichtung (Lenny)
`supabase/schema.sql` erneut im SQL Editor ausführen (Tabelle `learn_results`, Funktionen, Spalten `push_prefs.wk`/`wk_at`, Art `wk`, `learn_week_kick`, Zeitplan
`lernstand-woche`) und die Function `push-senden` neu deployen. Prüfen: `select jobname, schedule from cron.job;` zeigt `lernstand-woche` mit `0 18 * * 0`.
Ohne das: Lernstand nur im Browser, kein Schalter „Wochenrückblick“ (die App läuft normal).

## Tests
- `node tests/lernstand-db.js` (ohne Browser, rund 2 s, 30 Prüfungen): nur Konten, Ersetzen je ID, Abruf seit Zeitpunkt, Dritte sehen nichts (Funktion und RLS), kein
  direktes Schreiben, ungültige Einträge, Grenze 500, Zukunft begrenzt, Zurücksetzen, Löschen mit dem Konto; Wochenrückblick: Schalter anfangs aus und von alten
  Aufrufen unverändert, nur mit Schalter + Abo + Einträgen, einmal je Woche, nur für den Zeitplan, Text und Ziel aus der echten Function, Woche ohne Runden, Schalter aus.
- `node tests/lernstand.js` (Playwright, Handy/iPad/PC, rund 95 s, 242 Prüfungen; `NUR`, `SHOTS`, `DBG`): Bewertung mit Testdaten, Erfassung aus jedem Modus, Anzeige mit
  echten Tipps, Gezielt üben, Konto (Übernahme, zweites Gerät, Dritte, Abmelden), Datenschutz; Teil 2: Fälligkeiten (Abstände, Rücksetzen, zu früh, mit Tipps, eigene
  Charts, Reihenfolge), Karte auf der Startseite (Handy) bzw. im Rang-Blatt, gemischte Serie bis zum Ende, danach Karte weg, „Deine Woche“, Schalter „Wochenrückblick“,
  Antippen der Mitteilung und `?lernstand=1`.

- `node tests/baustelle.js` (Handy/PC, drei Spielstände, rund 25 s): „Größte Baustelle“ / „Nächster Schritt“.
- Nach Änderungen an Prüfungen oder Ergebnissen eines Modus, an `lsRec`, an Push oder am Konto zusammen mit `tests/push-db.js`, `tests/fortschritt.js` und `tests/konto.js` laufen lassen.
