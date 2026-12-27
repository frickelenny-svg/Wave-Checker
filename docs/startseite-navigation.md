# Startseite, Navigation, Kopfzeile, erster Besuch

## Startseite und Navigation (seit 30.11.2026, Lenny; Vorlagen „StartC“, „DesktopNeu“, „Spielmodi“, „RangStats“ auf dem Design-Canvas)
- Bereiche: Start, Lernen (Regelwerk und Quiz als Reiter `lernTabs`, das Quiz hat keine eigene Insel mehr), Spielmodi (Ordner `modes()`: Chart durchzählen,
  Fehler finden, Muster erkennen, Subwellen zählen, Wie geht es weiter?, Blitz-Erkennen), dazu als Aushängeschilder „Eigenen Chart prüfen“ und Community.
  Die Auswahlseiten der Modi (`pick`, `recognize`, `pathBlitz`) führen mit „← Spielmodi“ zurück. „Meine Ränge“ nur noch über das Rang-Blatt.
- Handy (unter 700 px, `isPath`): `phoneStart` (Begrüßung, blauer Kasten Marathon + Tagesaufgabe `heroHtml`, seit 09.12.2026 statt `dailyMini`, Karte „Eigenen Chart prüfen“, „Neu in der Community“,
  Fußbereich) und die Tab-Leiste `#tabs` (Start · Lernen · Spielmodi · Community). Sichtbar nur auf Übersichtsseiten: `NAVTAB` setzt `js/start.js`
  beim Aufruf der Bereichs-Funktionen, `tabSync` (MutationObserver auf `#view`) blendet sie in Spielrunden aus (`.tutbtn`, `#pgc`, `.dock`, `#bz`,
  `.rku`). Neuer Bereich: Eintrag in der Liste in `js/start.js`. Kopfzeile hat feste Höhe (das Rang-Symbol springt nicht).
- PC/iPad: `deskStart` mit Inseln Lernen (links), Spielmodi mit sechs Etiketten (rechts), „Eigenen Chart prüfen“ (unten links, dunkel), Community
  (unten rechts, „x neu“, neuester Beitrag), Mitte Leitsatz „Lies den Markt wie ein Profi.“ und der blaue Kasten (`heroHtml`: Marathon links, Tagesaufgabe rechts), Hintergrund-Chart.
- Community-Vorschau (`cmTeaser`, `js/community/daten.js`): zwei kleine REST-Abfragen an Supabase (`channel_list`, `post_list` mit 1 Beitrag), ohne
  supabase-js, höchstens einmal pro Minute; nicht erreichbar → Abschnitt bleibt verborgen. „Neu“ = Beiträge je Kanal seit dem letzten Öffnen der
  Chat-Liste (`waveChecker.commSeen`, erster Start zählt nichts als neu); roter Punkt am Reiter, „x neu“ an der Insel. **Damit kontaktiert die Startseite
  beim Laden Supabase** (vorher nur die Community).
- Rang-Symbol `#rkb` (überall, statt Level/Punkte/Serie): Medaille in der Farbe des Level-Rangs (`lvRank`: Bronze ab Level 5, Silber 20, Gold 35,
  Platin 55, wie die Community), „Lv 51“ (seit 02.12.2026 angemeldet mit @Name, ohne Rangname; siehe „Rang-Symbol = Konto“ unten), rotes Abzeichen für neue Aufstiege. Rang-Blatt `rankSheet`: Rang, Balken bis zum
  nächsten Rang, Level/Punkte/Serie, Ränge je Modus, „Alle Ränge ansehen“ (`ranks()`, dort auch „Ränge je Spielmodus“).
- Ränge je Modus (`MONAME`, `MOMAP`, `MOREQ`, `moRank`): `exSolved` zählt die gelöste Runde zusätzlich für den laufenden Modus (`FB.m` aus
  `js/ui/feedback.js`, nicht in der Übungsrunde), gespeichert in `waveChecker.ranks` (`mo`, `mr`). Bronze 10, Silber 30, Gold 60 (10 ohne Tipp),
  Platin 120 (30 ohne Tipp), gezählt ab dem 30.11.2026. Aufstiege kommen als Karte (`rnPush('mo:count', …)`).
- Startseite PC (seit 05.12.2026, Lenny, Screenshot MacBook): Kicker „Elliott-Wellen“; die Fußzeile wurde ab 1200 px per negativem Rand zwischen die
  unteren Inseln gezogen und überdeckte die Community-Insel, die unteren Inseln waren nach unten offen und wirkten bei wenig Höhe abgeschnitten. Jetzt
  Inseln rundum geschlossen, Fußzeile mittig darunter, Startfläche `100svh − 146px` (große Fenster ohne Scrollen, kleine scrollen). „Fortschritt
  zurücksetzen“ nur noch ganz unten im Rang-Blatt (`rkResetHtml`/`rkResetBind`, Rückfrage „Wirklich alles zurücksetzen? …“): `resetDo` löscht
  progress, ranks, rankNew, daily, quiz, resume, path, blitz* (Einstellungen bleiben), angemeldet auch im Konto (`fsReset` wartet auf laufendes Speichern),
  danach neu laden. Test: `node tests/startseite-pc.js` (Playwright, 1280×720, 1440×900, 1920×1080, 1024×640, 2560×1440 je mit/ohne Community-Vorschau,
  Handy, Rang-Blatt PC/Handy; rund 17 s).
- Test: `node tests/navigation.js` (Playwright, Handy/iPad/PC, rund 40 s): Startseiten, Tab-Leiste (Reiter, ≥ 44 px, aktiv, roter Punkt), Vorschau
  ohne Verbindung, Ordner mit echten Tipps (jeder Modus erreichbar, Rang je Modus), Tab-Leiste in zehn Spielrunden aus, Lernen-Reiter, Rang-Symbol und
  Rang-Blatt, Aufstiegs-Abzeichen, kein Layout-Springen, Direkt-Adressen. Nach Änderungen an Startseite, Kopfzeile oder Navigation laufen lassen.

## „← Zurück“ in der Kopfzeile (seit 02.12.2026, Lenny)
- Seit 05.12.2026 (Lenny) heißt `#back` mit Ziel Spielmodi-Ordner „← Spielmodi“ (`backSync`); die Pillen „← Spielmodi“ unten in `pick`, `recognize`,
  `pathBlitz` sind entfallen, dort steht stattdessen „So geht's“ (siehe [tutorials.md](tutorials.md)). `tests/zurueck.js` und `tests/navigation.js` prüfen das.
- `#back` links neben `#menu` („← Hauptmenü“, am Handy daneben nur Haus-Symbol). Ziel eine Ebene höher (`backTarget`): Spielmodus und Auswahlseiten →
  Spielmodi-Ordner, Quiz-Frage → Quiz im Lernbereich, Kalender → Tagesaufgabe, Zählen im eigenen Bild → Hochladen, Community je `CMS.v` (Beitrag →
  Chat, Chat/Freunde/Moderation → Chat-Liste, Privatchat → Chats, @Name → vorige Ansicht); gemerkte Ansichten zuerst (Rechtliches → `rechtBack`,
  Regelwerk aus dem Quiz → `learnBack`). Ziel Startseite → kein Zurück (nur Hauptmenü), ebenso neben „Zurück zum Regelwerk“.
- `SCR` setzt `js/start.js` nach dem Aufruf der Bereichs-Funktionen (der äußerste Aufruf gewinnt, z. B. Tagesaufgabe über „Muster erkennen“).
  Neuer Bildschirm mit eigener Ebene: Eintrag in der Liste in `js/start.js` und Fall in `backTarget`. `backSync` läuft über `tabSync` (MutationObserver).
- „Zurück“ in den Leisten unten (Punkt entfernen) heißt seit 02.12.2026 „Rückgängig“ (`#und`).
- Kopfzeile am Handy (19.12.2026, Lenny): Haus, Feedback, Hell/Dunkel je 44 × 44 px rund, links schrumpft nichts, nur `#rkb` (@Name mit „…“, per Container-Abfrage
  `@container hr` unter 176 px Platz ausgeblendet). Test: `node tests/kopfzeile-handy.js` (360/375/390/PC × Deutsch/Englisch × Gast/kurzer/langer @Name, 19 Seiten, rund 3 min).
- Test: `node tests/zurueck.js` (Playwright, Handy/iPad/PC, rund 50 s): Ziel je Bildschirm mit echtem Tipp, nur ein Knopf bei gleichem Ziel, Größe,
  Kopfzeile einzeilig, Rückgängig, Rechtliches aus einer Runde, Community-Ziele. Nach Änderungen an Kopfzeile oder Navigation laufen lassen.
- Seiten mit eigener Zurück-Pille (Klasse `.bk`) blenden `#back` aus (`backSync`); höchstens „← Hauptmenü“ + ein „← <Ziel>“ (seit 03.12.2026).
- Sprachumschalter „DE | EN“ (`#sprhd`, `sprHdSync` in `js/ui/kopfzeile.js`, 27.12.2026, Lenny): nur auf der Einstufungsfrage und der Startseite (voll und reduziert). Umschalten lädt neu,
  deshalb nicht in Runden, Marathon, beim Zählen im eigenen Chart, auf der Karte nach der ersten Runde und auf allen anderen Seiten. Unter 500 px Breite weicht dort der Name
  „Wave Checker“ (Symbol bleibt), damit die Kopfzeile einzeilig bleibt. Test: `node tests/sprachwahl.js`.

## Rang-Symbol = Konto (seit 02.12.2026, Lenny)
- **Rang-Symbol = Konto:** angemeldet Medaille + @Name + „Lv 54“, Gäste Medaille + „Lv 54“ (`rkBtn`). Das Konto kommt aus `waveChecker.commMe`
  (`cmMeSave` nach jedem `cmLoadMe`, gelöscht bei Gast/Abmelden/Konto löschen); die Kopfzeile lädt dafür nichts von Supabase. `rkBtn` läuft schon beim
  Laden (`js/ui/bausteine.js`): dort nichts aus späteren Dateien benutzen (`rkAcct` liest den Speicher selbst). Handy: @Name und Level übereinander,
  angemeldet vom Logo nur das Symbol (Kopfzeile einzeilig). Rang-Blatt darunter „Konto“ (`rkAcctHtml`): @Name ändern (`cmGo('handle')`, 30-Tage-Regel,
  Knopf bis dahin gesperrt), E-Mail, Abmelden (`cmLogout`), Konto löschen (`cmAcctDelete`, Rückfrage, `account_delete` in schema.sql); Gäste „Anmelden“
  (`cmGo('login')` = Community mit Anmelde-Blatt). Der Namens-Knopf `.cmme` in der Community ist weg, „Als Gast · Anmelden“ gibt es nicht mehr.
- Die Sprachwahl „Deutsch / English“ im Rang-Blatt bleibt (auf jeder Seite erreichbar), auch seit es „DE | EN“ in der Kopfzeile gibt (27.12.2026).
- Test: `node tests/konto.js` (Playwright, Handy/iPad/PC, rund 50 s, Supabase-Attrappe wie `tests/community.js`).

## Erster Besuch: Einstufung, erste Runde, reduzierte Startseite (seit 20.12.2026, Lenny; Vorlage „Erster Besuch · Einstufung (klickbar)“ auf dem Design-Canvas, project/Einstieg.dc.html)
**Dafür muss Lenny schema.sql erneut ausführen** (Spalte `stat_active.runde`, Tabelle `stat_visit`, Funktion `stat_visit`, Zähler `ein:a` … `ein:u`, `admin_stats` mit `first`, `einstieg` in `progress_save`).
Ohne das: alles im Browser geht, die Statistik zeigt „noch nicht eingerichtet“. Gestaltung: DESIGN.md „Erster Besuch“.
- Anlass: 7 Gäste an einem Tag, nur 3 Runden; die volle Startseite führte in keine erste Runde.
- Neues Gerät (`EIN_NEU` in `js/konfig.js`: noch kein Schlüssel `waveChecker.*` außer theme/lang), nicht angemeldet (`rkAcct`), nicht über einen Link (`einDeep`: jeder Adressparameter
  außer `lang` und seit 24.12.2026 `von` (Herkunft, [community.md](community.md)), jeder #Anker): statt der Startseite die Frage „Wie gut kennst du Elliott-Wellen?“. Ein Tipp startet sofort die erste Runde: A Chart durchzählen · Impuls,
  B Muster erkennen · Einsteiger (`recogNormal(liste)`, nur 5 Muster), C Blitz-Erkennen · Mittel als kurze Runde (5 Charts, `blitz({…, n})`), D EW-Marathon (gleich Etappe 1;
  geht das nicht: Muster erkennen · Schwer). „Erst mal umschauen“ = reduzierte Startseite. Kein Knopf zum Ändern; `einLvl` hebt die Empfehlung mit dem Lernstand an.
- Sprache umschalten (seit 27.12.2026, „DE | EN“ in der Kopfzeile): dieselbe Frage in der neuen Sprache; Gast, Besuch, Herkunft und „Frage angezeigt“ zählen dabei nicht noch
  einmal (`o.q`, sessionStorage, `nsVorNeu`; siehe [sprache.md](sprache.md)).
- Erste Runde geschafft (`einDone`): abgefangen „Nächster Chart“ (`#nxt`, Klick in der Capture-Phase), Ende der Blitz-Runde (`blitz.js`), im Marathon die Bereit-Seite nach Etappe 1 (`ewmReady` → `einMtReady`).
- Reduzierte Startseite bis zum 3. Besuch bzw. bis zur Anmeldung (`EIN_CFG`), Besuch = Tab-Sitzung. Community-Karte und -Insel erst ab dem 2. Besuch.
  „Fehler finden“ hat keine Stufe Mittel: für C steht in „Oder probier“ „Fehler finden · Leicht“ mit Flats, Dreiecken und Diagonalen.
- Die Einführung startet für neue Nutzer nicht mehr von selbst („Einführung ansehen“); erster Schritt „Für dich“ (`data-g="fuerdich"`, nur auf der reduzierten Startseite).
- Tests mit `navigator.webdriver` gelten als bekanntes Gerät (alte Tests sehen die volle Startseite), außer mit `window.EIN_TEST`.
- Statistik (Zähler `ein:*`, Gäste mit Runde, Verweildauer je Besuch, Messung seit 23.12.2026 mit `ein:q`): [community.md](community.md), „Erster Besuch und Verweildauer“.
- Tests: `node tests/einstieg-db.js` (ohne Browser, rund 2 s) und `node tests/einstieg.js` (Playwright, Handy 390/PC, jede Wahl mit echten Tipps, Besuche 2–4, Link,
  Konto, Englisch, Statistik, rund 3,5 min).
