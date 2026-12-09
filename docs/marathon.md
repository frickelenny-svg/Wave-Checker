# EW-Marathon (seit 09.12.2026, Lenny)

Wöchentlicher Wettbewerb mit Rangliste. Vorlage: Artboard „EW-Marathon“ auf dem Design-Canvas, Gestaltung: DESIGN.md, Abschnitt „EW-Marathon“.

## Ablauf
- Woche = ISO-Kalenderwoche nach deutscher Zeit (`2026-W50`), Wechsel Montag 0 Uhr (auch bei Zeitumstellung).
- 4 Etappen, 12 Charts (`MT_CFG.etappen`): Muster erkennen Schwer (5), Fehler finden Schwer (3), Blitz-Erkennen Mittel (1), Wie geht es weiter? Leicht (3).
- Alle Runden kommen aus dem Wochen-Seed: `mtGen(woche, i)` (Seed `EW-Marathon <Woche> #<i>`), im Browser und auf dem Server derselbe Code. Muster je Etappe verschieden.
- Ein Versuch pro Woche (Konto bzw. Gast-Kennung). Vor jeder Etappe die Bereit-Seite (Pause beliebig lang, die Zeit zählt nur in den Runden).
- Verlassen (Hauptmenü, „← Zurück“, Logo, Tab-Leiste, Rang-Symbol) während eines laufenden Marathons: Dialog „Marathon wirklich beenden? Ein Wiederbeitritt ist nicht
  möglich.“ mit „Weiterspielen“ / „Beenden“. Beenden = Punkte bis dahin zählen, laufende Runde falsch, Eintrag in die Rangliste (Gäste erst nach Anmeldung).
- Neuladen bzw. Verbindungsabbruch: Beim nächsten Laden geht es an derselben Stelle weiter (`ewmBoot` aus `js/start.js`); die angefangene Runde zählt als falsch.

## Punkte (nur in `MT_CFG`, `js/marathon/wertung.js`)
Muster erkennen 100, Fehler finden 150, Blitz 200, Wie geht es weiter? 80, höchstens 1390. Abzüge wie gewohnt (`mtPts`): Muster erkennen
`100 × (max(8, 20 − 6 × Tipps) − 4 bei Fehlversuch) / 20`, Wie geht es weiter? `80 × (max(4, 10 − 3 × Tipps) − 2 bei Fehlversuch) / 10`, je bis zu 3 Versuche.
Fehler finden Schwer: erkannt 150; nicht erkannt → nur „Nicht erkannt“ und „Das meinte ich“ (keine Lösung, kein „Gesucht war“, kein „Im Chart“, keine Musternamen
an den Wellen), dann drei Regeln (richtige + zwei plausible falsche, zufällige Reihenfolge aus dem Seed): richtig 75, falsch 0, danach die Lösung. „Ich weiß nicht“ 0.
Blitz: ein Versuch. Gesamt = Summe; Gleichstand → kürzere Gesamtzeit (Summe der Rundenzeiten, je höchstens 15 min).

## Wertung auf dem Server
- Edge Function `supabase/functions/marathon/index.ts` (Verify JWT aus). Aktionen `state`, `start`, `ready`, `open`, `try`, `quit`, `claim`. Der Browser schickt nur
  Antworten, Tipps und Zeitpunkte, nie Punkte; die Function erzeugt die Runde aus dem Seed und prüft mit derselben Logik (`recogChk`, `ffHardOk` mit
  `fehler-schluesselwoerter.json`, `pgLeichtOk`).
- Die App-Dateien sind unten in `supabase/functions/marathon/index.ts` gebündelt (zwischen `LOGIK-START` und `LOGIK-END`; die Function ist damit eine
  einzige Datei, das Dashboard lädt beim Deployen nur `index.ts` hoch): **nach jeder Änderung an Regeln, Generatoren, Prüfungen oder der Begriffsdatei
  `node tools/marathon-logik.js` ausführen und die Function neu deployen.** `tests/marathon-db.js` meldet ein veraltetes Bündel.
- Tabellen (`schema.sql`, Abschnitt „EW-Marathon“): `marathon_runs` (Läufe, nicht lesbar), `marathon_results` (Rangliste, lesbar für alle), `marathon_cfg`
  (Testverschiebung). Schreiben nur die `mt_srv_*`-Funktionen mit der Service-Rolle. Lesen: `marathon_board`, `marathon_weeks`, `marathon_badges`.
- Bekannte Grenze: Der Seed ist öffentlich (Gleichheit für alle); wer den Code nachbaut, könnte Lösungen ausrechnen. Der Server prüft trotzdem jede Antwort,
  zählt Versuche und misst die Zeit; Tipps meldet der Browser (sie können die Punkte nur senken).

## Gäste
Gäste (anonyme Anmeldung) spielen mit und sehen die Rangliste. Ihr Ergebnis steht nicht in der Rangliste; auf der Ergebnisseite gestrichelt „Du (Gast, nicht
eingetragen)“ an ihrer Stelle und „Anmelden und eintragen“. Im Browser liegt `waveChecker.marathon` mit dem Schlüssel `claim`; nach der Anmeldung in derselben
Woche trägt `ewmClaimSoon` (aus `cmMeSave`) das Ergebnis ein. Hat das Konto diese Woche schon ein Ergebnis, zählt das erste.

## Archiv, Abzeichen, Teilen
- „Archiv vergangener Wochen“: Wochen mit Teilnehmerzahl und Top 3, Tipp zeigt die Rangliste.
- Platz 1–3 einer vergangenen Woche = Abzeichen Gold/Silber/Bronze mit KW im Profil (`fcProfile`) und im Rang-Blatt (`ewmBadgeFill`).
- „Ergebnis teilen“: Bild 1080 × 1080 mit Punkten, Platz und KW in der Sprache des Teilenden (Datei-Teilen, sonst Download).
- Mitteilung „Neuer EW-Marathon ist live“ (seit 09.12.2026 abends): montags 8 Uhr deutscher Zeit an alle Konten mit Push-Abo, Schalter „Neuer EW-Marathon
  am Montag“ im Konto-Bereich (`push_prefs.mt`, anfangs an). `marathon_week_kick` (pg_cron `marathon-montag`, 6 und 7 Uhr UTC, sendet ab 8 Uhr Berlin,
  `mt_at` = einmal je Woche) → `push_queue` Art `mt` → `push-senden` (Text Deutsch/Englisch mit KW, Ziel `/?marathon=1`).

## Einstieg
Hervorgehobene Kachel auf der Startseite (Handy unter der Tagesaufgabe, PC in der Mitte) mit „endet in X Tagen“ (`ewmTileHtml`), nur mit `CM_ON`.
Direkt: `?marathon=1`.

## Wochenwechsel zum Testen
Im SQL Editor von Supabase: `select public.marathon_shift(7);` (die Datenbank tut so, als sei es 7 Tage später: neue Woche, die alte kommt ins Archiv,
Abzeichen erscheinen). Zurück: `select public.marathon_shift(0);`. Die Function nimmt die Woche immer aus der Datenbank.

## Tests
- `node tests/marathon-db.js` (ohne Browser, rund 3 s, 207 Prüfungen): Bündel aktuell, Woche, Seeds, Runden, Gast und Konto ganz durch, Punkte, Rangliste,
  zweiter Versuch, zwei Konten gleiche Charts und Urteile, Gleichstand, Neuladen in Etappe 2, Beenden, manipulierte Punkte und RLS, Eintragen nach Anmeldung,
  Wochenwechsel mit Archiv und Abzeichen, Konto löschen.
- `node tests/marathon.js` (Playwright, Handy 390 und PC, Deutsch und Englisch, rund 40 s, 92 Prüfungen): Kachel, Start, Bereit-Seiten, alle 12 Runden mit
  echten Tipps, Fehler finden (erkannt, nicht erkannt + richtige bzw. falsche Auswahl, vorher keine Lösung), Neuladen in Etappe 2, Dialog, zweiter Versuch,
  Gast mit gestrichelter Zeile und Eintrag nach der Anmeldung, Beenden, Teilen, Wochenwechsel mit Archiv und Abzeichen.
