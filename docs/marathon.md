# EW-Marathon (seit 09.12.2026, Lenny)

Wöchentlicher Wettbewerb mit Rangliste. Vorlage: Artboard „EW-Marathon“ auf dem Design-Canvas, Gestaltung: DESIGN.md, Abschnitt „EW-Marathon“.

## Ablauf
- Woche = ISO-Kalenderwoche nach deutscher Zeit (`2026-W50`), Wechsel Montag 0 Uhr (auch bei Zeitumstellung).
- 4 Etappen, 12 Charts (`MT_CFG.etappen`): Muster erkennen Schwer (5), Fehler finden Schwer (3), Blitz-Erkennen Mittel (1 Runde = ein ganzer Durchgang mit 10 Charts, `MT_CFG.blitzN`; im normalen Modus 20), Wie geht es weiter? Leicht (3).
- Seit 09.12.2026 abends (Lenny: „Die Etappen müssen genau wie die normalen Modi laufen“) nutzt jede Etappe den Ablauf des normalen Modus mit
  Marathon-Einstellungen, keinen Nachbau: `recogHard` mit `D.mt` (samt „Welches Muster genau?“), `findSub` mit `FFPRE`/`FFMT` (samt „Falsch erkannt“ (seit 11.12.2026 statt „Das meinte ich“) und
  „Lag daneben“), `blitz(opt, 'mittel')` mit `opt.mt` (10 Charts, Anzeigedauer wie Mittel, Wiederholungen nach Fehlern, Zusammenfassung; `ewmBlitz` entfällt),
  `progn({mt})`. Ohne Marathon-Einstellung laufen die Modi unverändert. Weggelassen werden nur: Tutorial, „Abbrechen“, Punkte/Serie/Ränge des normalen Modus.
- Alle Runden kommen aus dem Wochen-Seed: `mtGen(woche, i)` (Seed `EW-Marathon <Woche> #<i>`), im Browser und auf dem Server derselbe Code. Muster je Etappe verschieden.
- Ein Versuch pro Woche (Konto bzw. Gast-Kennung). Vor jeder Etappe die Bereit-Seite (Pause beliebig lang, die Zeit zählt nur in den Runden).
- Admins (17.12.2026, Lenny, `profiles.is_admin`): beliebig oft. Ergebnis-Seite mit Hinweis und „Erneut spielen“ (`#ewmagain`, Function liefert `again`); `mt_srv_start`
  löscht den beendeten Lauf der Woche und legt einen neuen an (ein laufender bleibt gesperrt). In der Rangliste steht immer der erste Durchgang (`_mt_result` nimmt nur ein
  früher beendetes Ergebnis), Wiederholungen (`rep`) zeigen ihre eigenen Punkte mit „Wiederholung als Admin: zählt nicht für die Rangliste“; Zähler (`marathon_stats`) zählen sie nicht.
- Verlassen (Hauptmenü, „← Zurück“, Logo, Tab-Leiste, Rang-Symbol) während eines laufenden Marathons: Dialog „Marathon wirklich beenden? Ein Wiederbeitritt ist nicht
  möglich.“ mit „Weiterspielen“ / „Beenden“. Beenden = Punkte bis dahin zählen, laufende Runde falsch, Eintrag in die Rangliste (Gäste erst nach Anmeldung).
- Neuladen bzw. Verbindungsabbruch: Beim nächsten Laden geht es an derselben Stelle weiter (`ewmBoot` aus `js/start.js`); die angefangene Runde zählt als falsch.
- **Ein neuer Schritt in einem dieser vier Modi gilt automatisch auch im Marathon. Prüft der Schritt etwas, muss die Function `marathon` ihn kennen** (Prüfung in `mtJudge`, Punkte in `mtPts`).
- Technik: Blitz `mtBzQ`/`mtBzChart`/`mtBzPlay`, Wiederholungen `bzAgain`; Knöpfe „Überspringen“ `#idk` (Muster erkennen, Wie geht es weiter?) und `#dk` (Fehler finden) schicken
  `try {skip:true}`, danach nach `EWMAUTO` (5 s) von selbst weiter. Kein „← Zurück“ (`backTarget`), Verlassen nur über den Dialog.

## „Kurze Erklärung“ statt Regel-Link (28.12.2026, Lenny)
- Im Marathon gibt es „Warum? Regel ansehen →“ nirgends: `whyLink` liefert bei `EWM.on` nichts (auch nicht in Tipps und Hinweisen). Nichts verlässt den Wettbewerb.
- Stattdessen in der Ergebnis-Karte `#fb` „Kurze Erklärung“ / „Short explanation“ (`ewmWhy(html, open)`, `<details class="ewmwhy">`): höchstens drei Sätze, erst was in diesem
  Chart passiert, dann was die Regel sagt. Ohne „Anders gesagt“ und ohne „(Regelwerk, Abschnitt …)“. Nach richtiger Antwort zu, nach falscher oder übersprungener offen.
  Überschrift und eigene Antwort stehen immer darüber.
  · Fehler finden (`mtWhy`): „Im Chart“ und „Die Regel in einfachen Worten“, nur dort. „Falsch erkannt“ + richtige Regel (75 Punkte) zählt als richtig, also zu.
  · Muster erkennen: Musterfrage mit anderem Muster als dem generierten (falsch: offen, passt auch: zu) und nach dem dritten Fehlversuch. Wie geht es weiter?: nach
    „Regelkonform!“ (zu; dritter Satz `mtNote`: ein kurzer Hinweis, sonst die Legende der gestrichelten Linien) und nach dem dritten Fehlversuch. Texte: vorhandene
    Rückmeldungen (`ewmFailWhy`) bzw. Regelname und Regeltext (`ewmRegel`). „Überspringen“ in diesen beiden Etappen zeigt wie bisher nur die Musterlösung. Blitz: keine.
- Ein Tipp auf „Kurze Erklärung“ (auf- oder zuklappen) hält das automatische Weiter (`EWMAUTO`) an (`EWM.hold`), „Gleich geht es weiter.“ (`.ewmauto`) verschwindet.
- `ewmLock` sperrt nur `button`, `textarea`, `input`; `summary` bleibt bedienbar (`#view.ewmlock .ewmwhy` mit `pointer-events:auto`).
- Zeit: Die Runde endet auf dem Server mit der Antwort (`close`), die nächste beginnt erst nach „Weiter“ (`open` in `ewmPlay`). Lesen kostet keine Zeit.

## Punkte (nur in `MT_CFG`, `js/marathon/wertung.js`)
Muster erkennen 100, Fehler finden 150, Blitz 200, Wie geht es weiter? 80, höchstens 1390. Abzüge wie gewohnt (`mtPts`): Muster erkennen
`100 × (max(8, 20 − 6 × Tipps) − 4 bei Fehlversuch + 10 bei richtig bestimmtem Muster) / 30` (Zählweise mit nur einem Muster: die 10 sind sicher;
auf dem Server zweistufig: richtige Zählung → Runde `a = 'bonus'`, dann Antwort `b` = Muster), Wie geht es weiter? `80 × (max(4, 10 − 3 × Tipps) − 2 bei Fehlversuch) / 10`, je bis zu 3 Versuche. „Überspringen“ (seit 14.12.2026 so benannt und auch in Muster erkennen, ab Rundenbeginn neben „Prüfen“; vorher „Ich weiß nicht“, seit 11.12.2026; Aktion `try` mit `{skip:true}`) = Runde falsch, 0 Punkte; die Musterlösung steht 5 s, dann geht es von selbst weiter (nächste Runde bzw. Bereit-Seite der nächsten Etappe). Muster erkennen: nicht mehr während der Musterfrage (409). Blitz hat keinen Knopf.
Fehler finden Schwer: erkannt 150; nicht erkannt → nur „Nicht erkannt“, „Falsch erkannt“ und „Lag daneben“ (keine Lösung, kein „Gesucht war“, kein „Im Chart“, keine Musternamen
an den Wellen), dann drei Regeln (richtige + zwei plausible falsche, zufällige Reihenfolge aus dem Seed): richtig 75, falsch 0, danach die Lösung. „Lag daneben“ 0 (wie im normalen Modus, danach die Lösung). „Überspringen“ 0.
Blitz: ein Versuch, `200 × richtig beantwortete der 10 Charts / 10` = 20 Punkte je richtigem Chart (seit 11.12.2026; vorher 20 Charts zu je 10 Punkten, die Etappe zählt also gleich viel); der Server spielt den Durchgang aus Seed und Antworten nach (`mtBzPlay`,
Wiederholungen über `bzAgain` mit Zufall aus dem Seed), der Tempo-Bonus des normalen Modus entfällt (Zeiten im Browser sind nicht prüfbar). Gesamt = Summe; Gleichstand → kürzere Gesamtzeit (Summe der Rundenzeiten, je höchstens 15 min).

## Wertung auf dem Server
- Edge Function `supabase/functions/marathon/index.ts` (Verify JWT aus). Aktionen `state`, `start`, `ready`, `open`, `try`, `quit`, `claim`. Der Browser schickt nur
  Antworten, Tipps und Zeitpunkte, nie Punkte; die Function erzeugt die Runde aus dem Seed und prüft mit derselben Logik (`recogChk`, `ffHardOk` mit
  `fehler-schluesselwoerter.json`, `pgLeichtOk`).
- Die App-Dateien sind unten in `supabase/functions/marathon/index.ts` gebündelt (zwischen `LOGIK-START` und `LOGIK-END`; die Function ist damit eine
  einzige Datei, das Dashboard lädt beim Deployen nur `index.ts` hoch): **nach jeder Änderung an Regeln, Generatoren, Prüfungen oder der Begriffsdatei
  `node tools/marathon-logik.js` ausführen und die Function neu deployen.** `tests/marathon-db.js` meldet ein veraltetes Bündel.
- Tabellen (`schema.sql`, Abschnitt „EW-Marathon“): `marathon_runs` (Läufe, nicht lesbar), `marathon_results` (Rangliste, lesbar für alle), `marathon_cfg`
  (Testverschiebung). Schreiben nur die `mt_srv_*`-Funktionen mit der Service-Rolle. Lesen: `marathon_board`, `marathon_weeks`, `marathon_badges`.
- Admin-Zahlen (11.12.2026, Lenny): Tabelle `marathon_stats` = anonyme Zähler je Woche und Gast ja/nein: `start`, `e1`–`e4` (Etappe abgeschlossen, aus dem
  Sprung von `stage` in `mt_srv_save`), `done`/`quit` (mit Punktsumme für den Durchschnitt), `claim` (Gast danach eingetragen, nur wenn dieser Lauf das Ergebnis des Kontos
  wird). Keine Kennung, kein Bezug zum Lauf, bleiben nach dem Löschen eines Kontos. Läufe und Eintragungen von Admin-Konten zählen nicht, seit 18.12.2026 auch keine Gast-Läufe auf Geräten mit „Dieses Gerät nicht zählen“ (`_stat_nostat`, `stat_skip`; siehe docs/community.md „Statistik“). Anzeige: Seite „Statistik“, Bereich „Marathon diese Woche“ und Vorwochen (`admin_marathon_stats`, nur Admin).
- Bekannte Grenze: Der Seed ist öffentlich (Gleichheit für alle); wer den Code nachbaut, könnte Lösungen ausrechnen. Der Server prüft trotzdem jede Antwort,
  zählt Versuche und misst die Zeit; Tipps meldet der Browser (sie können die Punkte nur senken).
- **Einrichtung (Lenny):** schema.sql erneut ausführen (Abschnitt „EW-Marathon“) und die Function `marathon` deployen (Verify JWT aus); für die Mitteilung montags zusätzlich `push-senden`
  neu deployen (`push_prefs_set` hat seitdem sechs Parameter, `p_mt`). Ohne das: Kachel da, der Marathon meldet „auf dem Server noch nicht eingerichtet“. Die Admin-Zahlen (`_mt_stat`) brauchen nur schema.sql.
- Neu bauen und deployen nach Änderungen an Regeln, Generatoren, `recogChk`, `ffGen`/`ffHardOk`, `pgLeichtOk` oder `fehler-schluesselwoerter.json`; sonst wertet der Server mit dem alten Stand.
- Datenschutzerklärung: Absatz „EW-Marathon“ im Abschnitt Community (von Claude geschrieben, 09.12.2026; Zähler-Satz 11.12.2026, `RECHT_STAND` damals 11. Dezember 2026).

## Gäste
Gäste (anonyme Anmeldung) spielen mit und sehen die Rangliste. Ihr Ergebnis steht nicht in der Rangliste; auf der Ergebnisseite gestrichelt „Du (Gast, nicht
eingetragen)“ an ihrer Stelle und „Anmelden und eintragen“. Im Browser liegt `waveChecker.marathon` mit dem Schlüssel `claim`; nach der Anmeldung in derselben
Woche trägt `ewmClaimSoon` (aus `cmMeSave`) das Ergebnis ein. Hat das Konto diese Woche schon ein Ergebnis, zählt das erste.

## Namen in der Rangliste (24.12.2026, Lenny)
- `_mt_name` (schema.sql, unverändert) liefert @Name, sonst Anzeigename, sonst „Mitglied“. „Mitglied“ zeigt die App in Rangliste, Vorwochen und Top 3 als
  „Ohne Namen“ / „No name yet“ (`ewmNm`, `.ewmnn`, grau und kursiv). Alle anderen Namen stehen in `.cmu` und werden nie übersetzt.
- Steht man selbst ohne @Namen in der Liste, erscheint darüber der Hinweis mit „Namen wählen“ (`ewmNmBtn`, `.ewmnh`; auch in Vorwochen). Klein auch im blauen
  Kasten der Startseite (`.hmn`), solange das angemeldete Konto keinen @Namen hat (`rkAcct`), egal ob schon gespielt. Gäste sehen beides nie.
- `ewmNameGo(back)` öffnet die vorhandene Namenswahl (`dmHandle('first', {mt: back})`), `ewmNameBack` führt nach Speichern, „Später“ und „←“ zurück: `''` =
  Rangliste dieser Woche, `'home'` = Startseite, sonst die Vorwoche im Archiv.
- Nach der Anmeldung über „Anmelden und eintragen“ fragt die Community nicht mehr selbst nach dem Namen (`ewmGoSoon` in `cmAfterLogin`, `cmList`). Vorher
  ersetzte die Rangliste die gerade geöffnete Namenswahl, deshalb blieben Konten namenlos.
- `ewmNameSync`: Name auf einem anderen Gerät gewählt → der Merker `commMe` wird beim Laden der Rangliste nachgezogen.

## Archiv, Abzeichen, Teilen
- „Archiv vergangener Wochen“: Wochen mit Teilnehmerzahl und Top 3, Tipp zeigt die Rangliste.
- Platz 1–3 einer vergangenen Woche = Abzeichen Gold/Silber/Bronze mit KW im Profil (`fcProfile`) und im Rang-Blatt (`ewmBadgeFill`).
- „Ergebnis teilen“: Bild 1080 × 1080 mit Punkten, Platz und KW in der Sprache des Teilenden (Datei-Teilen, sonst Download).
- Mitteilung „Neuer EW-Marathon ist live“ (seit 09.12.2026 abends): montags 8 Uhr deutscher Zeit an alle Konten mit Push-Abo, Schalter „Neuer EW-Marathon
  am Montag“ im Konto-Bereich (`push_prefs.mt`, anfangs an). `marathon_week_kick` (pg_cron `marathon-montag`, 6 und 7 Uhr UTC, sendet ab 8 Uhr Berlin,
  `mt_at` = einmal je Woche) → `push_queue` Art `mt` → `push-senden` (Text Deutsch/Englisch mit KW, Ziel `/?marathon=1`).

## Einstieg
Seit 09.12.2026 abends Hauptteil des großen blauen Kastens oben auf der Startseite, zusammen mit der Tagesaufgabe (`ewmHeroHtml`, `heroHtml`, nur mit `CM_ON`):
KW, Status (offen / läuft / gespielt mit Punkten und Platz), Countdown, Knopf „Mitmachen“ / „Weiterspielen“ / „Rangliste“. Platz und Teilnehmerzahl
merkt sich der Browser nach dem Ergebnis (`waveChecker.marathon`, Felder `place`, `n`). Gestaltung: DESIGN.md, „Startseite“.
Direkt: `?marathon=1`.

## Wochenwechsel zum Testen
Im SQL Editor von Supabase: `select public.marathon_shift(7);` (die Datenbank tut so, als sei es 7 Tage später: neue Woche, die alte kommt ins Archiv,
Abzeichen erscheinen). Zurück: `select public.marathon_shift(0);`. Die Function nimmt die Woche immer aus der Datenbank.

## Tests
- `node tests/marathon-db.js` (ohne Browser, rund 3–5 s, 247 Prüfungen; auch Musterfrage, ganzer Blitz-Durchgang): Bündel aktuell, Woche, Seeds, Runden, Gast und Konto ganz durch, Punkte, Rangliste,
  zweiter Versuch, zwei Konten gleiche Charts und Urteile, Gleichstand, Neuladen in Etappe 2, Beenden, manipulierte Punkte und RLS, Eintragen nach Anmeldung,
  Wochenwechsel mit Archiv und Abzeichen, Konto löschen.
- `node tests/marathon.js` (Playwright, Handy 390 und PC, Deutsch und Englisch, rund 135 s, 160 Prüfungen): Vergleich jeder Etappe mit dem normalen Modus
  (gleiche Schritte: Zählweisen, Prüfen, Musterfrage; Welle, Freitext, „Falsch erkannt“/„Lag daneben“; Blitz-Kopf mit Stufe, 10 Charts, Anzeigedauer,
  vier Antworten; Zählweisen, Prüfen, vorgegebene Zählung über den ganzen Verlauf in einer Größe), Kasten auf der Startseite, Start, Bereit-Seiten, alle 12 Runden mit
  echten Tipps, Fehler finden (erkannt, nicht erkannt + richtige bzw. falsche Auswahl, vorher keine Lösung), Neuladen in Etappe 2, Dialog, zweiter Versuch,
  Gast mit gestrichelter Zeile und Eintrag nach der Anmeldung, Beenden, Teilen, Wochenwechsel mit Archiv und Abzeichen.
- `node tests/marathon-erklaerung.js` (Playwright, Handy 360/390 Deutsch und PC Englisch gleichzeitig, rund 45 s, 383 Prüfungen): „Kurze Erklärung“ je Etappe (auf/zu, Tastatur,
  höchstens drei Sätze, Anhalten, „Weiter“, Sperre, Punkte, Zeit), kein Regel-Link; danach außerhalb: Link springt nach richtiger und falscher Antwort zur Stelle.
- `node tests/marathon-name.js` (Playwright, Handy Deutsch und PC Englisch gleichzeitig, rund 25 s, 116 Prüfungen): Gast → Anmelden → Name wählen, dasselbe mit
  „Später“, Startseite, Konto mit Namen, Vorwoche, Anzeigenamen „Start“/„Impuls“ in Rangliste, Community, Freunden, Chat, Reaktionen und Moderation.
- `node tests/startseite-marathon.js` (Playwright, PC/Handy × Deutsch/Englisch × offen/gespielt, rund 14 s): ein Kasten, Lage, getrennte Zeilen, Texte.

- Nach Änderungen an „Muster erkennen – Schwer“, „Fehler finden“ Schwer, „Wie geht es weiter?“ Leicht oder Blitz die Marathon-Tests zusätzlich laufen lassen. Admin-Zahlen: `tests/marathon-db.js` (8b) und `tests/statistik.js`.
