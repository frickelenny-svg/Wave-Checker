# Dateien, Funktionen, Browser-Speicher (seit 26.11.2026)

Ausführliche Fassung der Übersicht in CLAUDE.md: welche Funktion wo liegt, welcher localStorage-Schlüssel was speichert.

## Aufbau und Laden
Alle Skripte sind normale Skripte (`<script src>`, kein `type="module"`, kein import/export), geladen in fester Reihenfolge am Ende von
`index.html`. Sie teilen sich einen gemeinsamen globalen Bereich wie früher der eine Skriptblock: Funktionen, `const` und `let` einer Datei
sind in allen anderen sichtbar, Knöpfe rufen Funktionen per `onclick="home()"` auf, Tests lesen `PGS`, `TUTS` usw. direkt.
- **Ladereihenfolge beachten:** Code, der beim Laden sofort läuft (z. B. `PAT.fr=flatPat(…)`, `const X=f()`), darf nur Dinge aus *früheren*
  Dateien bzw. weiter oben in derselben Datei nutzen. Was erst bei Bedienung läuft (Funktionsrümpfe), darf alles nutzen. `js/start.js` ist
  immer das letzte Skript (legt den Hauptmenü-Knopf um die Modus-Funktionen und startet die App).
- **Neue Datei:** in `index.html` an passender Stelle vor `js/start.js` eintragen. Neuer Spielmodus mit eigenem Menü-Einstieg: Funktionsname
  in die Liste in `js/start.js`, falls der Knopf „← Hauptmenü“ erscheinen soll.
- **Namen sind global:** Ein neuer Name auf oberster Ebene darf in keiner anderen Datei schon vorkommen (sonst Fehler beim Laden).
- Kopfkommentar jeder Datei sagt, wofür sie da ist.

## Dateien mit Funktionen und Testzugriffen
| Bereich | Datei |
|---|---|
| Gerüst (Kopfzeile, `#view`), Design sofort setzen, Liste der Skripte | `index.html` |
| Admin-Testmodus (seit 21.12.2026), allererstes Skript: Ersatzspeicher (`tmStore`), Umleitung aller Serveraufrufe (`tmFetch`, `TMFN`), Balken, Start/Ende (`TM`, `tmBtn`, `tmSheetHtml`, `tmStart`, `tmEnd`) | `js/testmodus.js` |
| Schalter der App (`APP_CFG`, z. B. `feedback` für Tally), Werte „Mein Lernstand“ (`LS_CFG`); zweites Skript, nach `js/testmodus.js` | `js/konfig.js` |
| Sprache (seit 08.12.2026): `LANG`, `LOC`, `t()`, `tx()`, Übersetzung beim Einfügen ins Dokument, Nutzertexte `SPR_USER`, nicht übersetzen `SPRDE`, Lerninhalte `SPRLRN`, Hinweis `sprNoteLegal`, Umschalter `sprPickHtml` (Rang-Blatt) und `sprHdHtml` (Kopfzeile, `sprHdSync`); Texte in `lang/en.json` (Schlüssel = deutscher Text), drittes Skript | `js/sprache.js`, `lang/` |
| Schriften (woff2, Latin, OFL-Lizenz), `@font-face` oben in `css/app.css` | `fonts/` |
| Impressum, Datenschutz, Community-Regeln (`RECHT`, `recht`, `rechtBack`, `rechtFuss`, `rechtA`) | `js/ui/rechtliches.js` |
| Feedback (Tally), Zufall mit Startwert, `?chart=` (`fbOpen`, `fbData`, `fbRound`, `fbReg`, `fbLoad`, `FBRND`) | `js/ui/feedback.js` |
| Seite „Meine Ränge“ (seit 07.12.2026): Krone „Elliott-Meister“ mit 7 Zacken (`mrCrown`, Feier `mrParty`), Basis · Krone · Muster | Spielmodi mit Linien (`ranks`, `mrPage`, `mrNode`, `mrLines`), Vorschlagskarte (`#mrsug`), Blatt je Karte mit Fortschritt, Lernstand, häufigsten Fehlern, „Gezielt üben“ (`mrOpen`, `mrClose`, `mrErr`, `mrWeak`), Rückweg aus dem Muster-Detail (`mrBack`); darunter der Rest von „Mein Lernstand“ | `js/ui/meine-raenge.js` |
| „Mein Lernstand“: Erfassen (`lsRec`, `lsFail`, `lsOk`, `lsErrs`), Bewertung (`lsStats`, `lsPat`, `lsDetail`, `lsTopRule`), „Heute fällig“ (`lsDue`, `lsDueList`), Woche (`lsWeek`), Musterbaum `LSTREE` | `js/lernstand/erfassung.js` |
| „Mein Lernstand“: Detail eines Musters (`lsShow`, `lsZoom`; `lernstand()` leitet seit 07.12.2026 auf „Meine Ränge“ um), Karten „Heute fällig“/„Deine Woche“ (`lsDueHtml`, `lsDueStart`, `lsWeekHtml`), Serien „Gezielt üben“/gemischt (`LSU`, `lsuStart`, `lsuNext`, `lsuEnd`) | `js/lernstand/anzeige.js` |
| Alle Styles, Design-Tokens (CSS-Variablen hell/dunkel in `:root`) | `css/app.css` |
| Regeln Impuls, Zigzag + Grundlagen (`L`, `FLIP`, `mt`, `pct`, `PAT`) | `js/regeln/impuls-zigzag.js` |
| Regeln Flats / Dreiecke / Diagonalen / komplexe Korrekturen | `js/regeln/flat.js`, `dreieck.js`, `diagonale.js`, `kombination.js` |
| Prüffunktionen `check`, `hardFails`, `warns`, `norm`, `tag` | `js/regeln/pruefen.js` |
| Chart-Generator (`genImp` … `genCx`, `makeRound`, `partF`, `PAT.*.recog/subs/ctx`) | `js/generator/muster.js` |
| Runden mit Subwellen (`makeSubRound`, `pickAlt`) | `js/generator/subwellen.js` |
| Kursdaten „Wie geht es weiter?“ (`PGK`, `PGSUB`, `PGTF`, `pgData` mit Vorgeschichte `R.ctx`, `pgFr`, `PGLINE`) | `js/generator/prognose-kurs.js` |
| Kleiner Chart der Übungsmodi (`draw`, `chartSize`, `startDrag`, `ordHint`, `labX`), Label-Stapel an gemeinsamen Pivots (`labStack`, `labFit` = Stapel ganz im Bild), Streifen „↔ Zeitachse ziehen“ (`axStrip`, `axF`, `axDrag`; genutzt von `progn` und `zlOpen`) | `js/chart/zeichnen.js` |
| Geteilte Zählung live zeichnen: Feed, Beitrag, Chat-Karte, Vollbild mit Steuerung wie „Eigenen Chart prüfen“, „Original ausblenden“, drei Größen ohne Zoom (`zlSvg`, `zlFill`, `zlOpen`, `zlClose`, `zlCandles`, `zlPath`, `ZLD`, Testzugriff `ZLS`) | `js/chart/zaehlung.js` |
| Punkte setzen/ziehen im kleinen Chart (`bindPoints`) | `js/chart/punkte.js` |
| Spielstand, localStorage: Punkte/Serie, Fortsetzen, Pfad, Tagesaufgabe-Speicher, Ränge je Kapitel und je Modus (`exSolved`, `rankCheck`, `rnPush`, `MONAME`, `moRank`), Level-Rang (`lvNow`, `lvRank`, `LVR`) | `js/speicher.js` |
| Bausteine: `$`, `keepView`/`taskMin` (Seite bleibt stehen), Schritt-Fokus (`stepAt`, `stepFocus`, `stepGo`), Wischen auf dem Chart (`chTouch`), Icons (`ico`, `ICON`), `stufe`, `lvlNote`, `stats`, `isl`, `toast`, Weiter-Knopf in die Leiste | `js/ui/bausteine.js` |
| Startseite Handy/PC, blauer Kasten Marathon + Tagesaufgabe (`heroHtml`), Tab-Leiste, Community-Vorschau, Fußbereich, Fortsetzen-Karte (`home`, `phoneStart`, `deskStart`, `NAVTAB`, `tabSync`, `startFuss`, `resume`) | `js/ui/startseite.js` |
| Spielmodi-Ordner (`modes`, `MODI`, `moGo`) | `js/ui/spielmodi.js` |
| Wegführer = Einführung („Einführung erneut ansehen“, `GUIDE`, `guideList`, `guideStart`), Intro, Hintergrund-Chart, Fortschritt zurücksetzen (`resetDo`, `RSKEYS`; Knopf im Rang-Blatt `rkResetHtml`) | `js/ui/wegfuehrer.js` |
| Erster Besuch (seit 20.12.2026): Einstufung (`einFrage`, `einPick`, `EINGO`), Karte nach der ersten Runde (`einDone`, `EINNEXT`), reduzierte Startseite (`einStart`, `einLvl`, `einHome`), Start (`einBoot`), Community erst ab dem 2. Besuch (`einCmOk`) | `js/ui/einstieg.js` |
| Musterwahl nach Stufen (`pick`, `go`, `STUFEN`) | `js/ui/menue.js` |
| Kopfzeile: hell/dunkel (`themeBtn`), „Zurück zum Regelwerk“, „← Zurück“ (`SCR`, `backTarget`, `backSync`) | `js/ui/kopfzeile.js` |
| Ränge anzeigen: Rang-Symbol (zugleich Konto-Knopf, `rkAcct`) und Rang-Blatt mit Konto (`rkBtn`, `rkOpen`, `rankSheet`, `rkAcctHtml`), `ranksOpen`, `rankUp`, `rnBadge`, `rnPop` | `js/ui/raenge.js` |
| Lernbereich (`learn`, `showLearn`, `mdToHtml` samt Inhaltsverzeichnis, `learnGo`, `peek`, Bild-Zoom) | `js/ui/lernen.js` |
| Zählung als Bild kopieren, teilen, herunterladen (seit 23.12.2026), ein Weg für alle Stellen: Aufträge `{png, text, log}`, `tbCopy`, `tbText`, `tbShare`, `tbSave`, gespeicherte bzw. geteilte Zählung `tbJob`, Karte/Vollbild `tbZlGo`, Obergrenze `tbFit` (`TBPX`, `TBBYTES`), dazu `ocSys`, `ocDl`, `ocCopy`, `ocFile` | `js/ui/bild-teilen.js` |
| Bild im Vollbild mit Zoom für Bilder in Privatchats und Beiträgen (`bvOpen`, `bvClose`, `bvKey`, Testzugriff `BV`; seit 07.12.2026, Test `node tests/bildansicht.js`, rund 20 s) | `js/ui/bildansicht.js` |
| Cheat Sheet „Alle Muster auf einen Blick“ (seit 27.12.2026): Daten `CSL`, Zeichnungen `csGeo`/`csSvg`, Kapitel `csHtml`/`csBind`, Detailansicht am Handy `csOpen`/`csZu` (Zustand `CSD`), Poster `csPng`/`csBild`; Test `tests/cheat-sheet.js` | `js/ui/cheat-sheet.js` |
| „Warum? Regel ansehen →“: Link an Befunden (`whyLink`), Sprung ins Regelwerk mit Hervorhebung (`whyGo`, `whyFind`, `whyHL`), Community-Frage (`whyAsk`, `whyTitle`), Chart als Bild (`chartPng`); Zuordnung Regel-ID → Stelle | `js/ui/warum.js`, `regel-anker.json` |
| Kurz-Tutorials (`TUTDEF`, `tutCtx`, `tutStart`, `tutTick`, `tutEnd`), Vorstufen und Weiterspielen (`tutPre`, `tutSet`, `tutNorm`, `tutNext`), Lage der Blase (`tutFit`, `tutPlace`); Blatt mit Clip davor (`tutBlatt`, `tutOwn`, `tutZeig`, `tutZu`, seit 27.12.2026, Test `tests/tutorial-blatt.js`) | `js/ui/tutorial.js` |
| Clips der Kurz-Tutorials mit dem W-Gesicht (`TA.play`, `TA.draw`; seit 27.12.2026) | `js/ui/tutorial-animationen.js` |
| „Chart durchzählen“ (`count`) | `js/modi/durchzaehlen.js` |
| „Muster erkennen“ Leicht/Schwer (`recogNormal`, `recogHard`, `fitPts`) | `js/modi/muster-erkennen.js` |
| „Subwellen zählen“ (`sub`, `pickSub`, `drawS` mit Ansicht `vw`, Geometrie `SUBG`) | `js/modi/subwellen.js` |
| „Fehler finden“ (`find`, `findSub`, `FFPS`, `ffInv`, `roundFails`, `findOk`, `fehlerTexte`, Schritt-Knopf `goUpd`, `FFTASK`), Admin „Gemeldete Wertungen“ (`ffAdmHtml`, `ffAdmLoad`, `ffAdmSet`, `ffAdmCopy`) | `js/modi/fehler-finden.js` |
| Freitext-Prüfung „Fehler finden“ Schwer (`FFT`, Block FFT-START … FFT-END) | `js/modi/fehler-text.js` |
| „Blitz“ (`blitz`, `BZLV`, `blitzKap`), Uhr anhalten (`bzWait`, `bzPause`, `bzNow`) | `js/modi/blitz.js` |
| Tagesaufgabe (`daily`, `seeded`, `dailyKey`, `dailyRound`, Kalender, Teilen) | `js/modi/tagesaufgabe.js` |
| Quiz (`quizMenu`, `quizStart`, `quizAsk`), Rechenfragen (`qCalc`, `QCALC`), Reihenfolge (`qPick`, `qKey`, `QGAP`), Testzugriff `QZNOW` | `js/modi/quiz.js` |
| „Wie geht es weiter?“ und Zählen/Prüfen in „Eigenen Chart prüfen“ (`progn`) | `js/modi/prognose.js` |
| „Eigenen Chart prüfen“: Hochladen, Zuschneiden (`ownChart`, `ocSuggest`, `ocCrop`) | `js/modi/eigener-chart.js` |
| „Eigenen Chart prüfen“: Bilderkennung (`ocKerzen`, `ocPath`, `ocSure`) | `js/modi/eigener-chart-erkennung.js` |
| Community: Supabase-Verbindung, Gast-Anmeldung, Anmelde-Code (`cmOtpCheck`), Bilder, Fehlertexte (`CM_CFG`, `CM_ON`, `cmSb`, `cmRpc`, `cmAuth`, `cmShrink`, `CM_LINK`) | `js/community/daten.js` |
| Community: Oberfläche (`community`, `cmList`, `cmFeed`, `cmPost`, `cmPublish`, `cmAdmin`, `cmSheet`, `cmShareCount`), Gesperrte (`cmBannedHtml`, `cmUser`, `cmBan`), Konto (`cmMeSave`, `cmGo`, `cmLogout`, `cmAcctDelete`), Anmelden per Link oder Code (`cmMailGo`, `cmOtpHtml`, `cmOtpGo`, `cmOtpErr`, `cmOtpResend`, `cmAfterLogin`) | `js/community/community.js` |
| Community: Freunde und Privatchats (`dmBtn`, `dmHandle`, `dmFriends`, `dmPa`, `dmChat`, `dmLive`, `dmFile`, `dmAdmHtml`) | `js/community/freunde.js` |
| Nutzertexte übersetzen mit DeepL (seit 09.12.2026): `TRX`, `trEl` (Text mit Original), `trBtn` (Knopf/Hinweis), `trGo`, `trErr`; Edge Function (Secret `DEEPL_KEY`) | `js/community/uebersetzen.js`, `supabase/functions/uebersetzen/index.ts` |
| Emoji-Reaktionen auf Beiträge, Kommentare, Privatnachrichten (seit 07.12.2026): `RXE`, `rxHtml`/`rxSum`/`rxDm` (Einbau), `rxScan` (Laden nach `cmRender`), `rxToggle`, Leiste `rxBar`, `rxWho`, Echtzeit `rxLive` | `js/community/reaktionen.js` |
| Chart-Galerie „Meine Charts“, Teilen als Kopie, eigene Zählung mit Vorlage, Gegenzählungen (`charts`, `glSave`, `glOpen`, `glMine`, `glTpl`, `glPathOut`, `GLSRC`) | `js/community/galerie.js` |
| Lernfortschritt im Konto abgleichen (`fsRun`, `fsSoon`, `fsLogin`, `fsReset`, `FSKEYS`) | `js/community/fortschritt.js` |
| „Mein Lernstand“ im Konto abgleichen (`lsAcct`, `lsSync`, `lsSoon`, `lsResetAcct`) | `js/community/lernstand-konto.js` |
| Bereich „Meine Charts & Prognosen“: Reiter (`mcTabs`), private Prognosen (`prognosen`, `fpNew`, `fpShare`, `fpDel`, `mcFcFromCheck`), Karte im Privatchat (`dmFcHtml`), Konto-Schalter (`mcPrivFill`) | `js/community/meine.js` |
| Prognosen: Schalter und Felder in „Neuer Beitrag“ (`fcFormHtml`, `fcBind`, `fcCheck`, `fcCreate`, `fcErr`), Kasten (`fcBox`), Profil mit Trefferquote (`fcProfile`, `fcStatsHtml`) | `js/community/prognosen.js` |
| Nutzungsstatistik, Erfassung: „aktiv“ einmal pro Tag und Gerät, Zähler ohne Personenbezug, „Gerade online“ per Presence, Gerät nicht zählen (`NS_ON`, `nsHit`, `nsSend`, `nsPing`, `nsOnline`, `nsStart`, `NS`, `nsOff`, `nsOffSet`, `nsOffReg`); online nur bei Nutzung (`NSO`, `nsOnSync`, `nsLeft`), Herkunft `?von=…` (`NSVON`, `nsVonHit`, `nsVonW`), beides seit 24.12.2026 | `js/community/erfassung.js` |
| Kurze Adresse `/x` (seit 24.12.2026): Weiterleitung auf `/?von=x-profil`, Link-Vorschau wie `index.html` | `x/index.html` |
| Admin-Seite „Statistik“ (`statistik`, `nsHtml`, `nsLine`, `nsBars`, `NSS`), Runden pro Tag (`nsDay`, `nsDaysHtml`), Schalter (`nsOffHtml`, `nsOffToggle`), Bereich „Marathon diese Woche“ mit Vorwochen (`nsMtHtml`, `NSMT`), Bereich „Herkunft“ (`nsVonHtml`, `nsVonCopy`) | `js/community/statistik.js` |
| Push-Mitteilungen und Web-App: Hinweis, Ein-/Ausschalten, Konto-Schalter, Anleitung „Als App installieren“, Öffnen beim Antippen (`PUSH_KEY`, `pushAskShow`, `pushOn`, `pushOff`, `pushPanelFill`, `pushHowTo`, `pushGo`, `pushDeep`, `pushHere`) | `js/community/mitteilungen.js` |
| Service Worker (nur Push und Antippen, kein Zwischenspeicher), Manifest, App-Symbole | `sw.js`, `manifest.webmanifest`, `icons/` |
| Community: Datenbank, Regeln (RLS), Funktionen, Storage | `supabase/schema.sql` |
| Community: Edge Function Gast-Schreiben mit Turnstile-Prüfung (Test `node tests/turnstile.js`, `LIVE=1` auch gegen die veröffentlichte Function) | `supabase/functions/gast-schreiben/index.ts` |
| Community: Edge Function Löschjob Privatchat-Dateien (90 Tage) | `supabase/functions/dateien-aufraeumen/index.ts` |
| Community: Edge Function Push-Mitteilungen (Web Push, VAPID) | `supabase/functions/push-senden/index.ts` |
| Community: Edge Function Prognosen (Kursquellen Binance/Twelve Data, Anlegen, tägliche Auswertung) | `supabase/functions/prognosen/index.ts` |
| EW-Marathon: Punkte und Ablauf (`MT_CFG`, einzige Stelle), Woche (`mtWeek`), Runden aus dem Wochen-Seed (`mtGen`), Prüfung (`mtJudge`, `mtPts`); auch auf dem Server | `js/marathon/wertung.js` |
| EW-Marathon: Oberfläche (`marathon`, `ewmStart`, `ewmReady`, `ewmPlay`, `ewmEnd`, `ewmArchive`), Dialog beim Verlassen (`ewmAsk`), Fortsetzen (`ewmBoot`), Gast eintragen (`ewmClaimSoon`), Namen und Hinweis „Namen wählen“ (`ewmNm`, `ewmNameGo`), Hauptteil des Startseiten-Kastens (`ewmHeroHtml`), Abzeichen, Teilen | `js/marathon/marathon.js` |
| „Wie geht es weiter?“ Leicht prüfen ohne Oberfläche (`pgLeichtOk`, `pgPruefer`), auch auf dem Server | `js/modi/prognose-pruefen.js` |
| EW-Marathon: Edge Function (Wertung), App-Code unten in `index.ts` gebündelt (`node tools/marathon-logik.js`, eine Datei fürs Dashboard) | `supabase/functions/marathon/`, `tools/marathon-logik.js` |
| Start der App, Menü-Knopf um die Modus-Funktionen, `TUTS` | `js/start.js` |

## Aufbau von `js/modi/prognose.js`
`js/modi/prognose.js` ist eine einzige Funktion `progn` (rund 920 Zeilen), weil alle Teile denselben Zustand teilen (Ansicht, Punkte, Bild);
eine weitere Aufteilung wäre ein echter Umbau. Darin der Reihe nach: Ansicht und Zoom (`zoomAt`, `zoomX`, `clampSc`), Bild (`imFit`, `imClamp`,
`ocG`, `ocCandles`), Einrasten (`imgSnap`, `snapPt`, `wantOf`), Unterteilung prüfen (`ocZig`, `ocFit`, `ocSub`), Zeichnen (`pic`, `render`),
Gesten (`bindChart`), Prüfung (`frCheck`, `frSeries`, `imgVerify`), Export (`ocPng`), Zählen (`frAdd`, `frStartSub`, `frTap`, `frDel`),
Oberfläche (`frRender`, `toolBar`, `tipUI`, `verify`). Mit `grep -n "const name="` direkt hinspringen.

## Browser-Speicher
localStorage-Schlüssel (nie umbenennen, sonst gehen Spielstände verloren): `waveChecker.progress`, `.resume`, `.path`, `.daily`, `.ranks`,
`.rankNew` (`js/speicher.js`), `.quiz` (`js/modi/quiz.js`), `.blitz…` (`js/modi/blitz.js`), `.findLvl`, `.fehlerTexte` (`js/modi/fehler-finden.js`),
`.guide`, `.intro` (`js/ui/wegfuehrer.js`), `.tutSeen`, `.tutLast` (zuletzt gewählte Einstellung je Modus, seit 05.12.2026; beide `js/ui/tutorial.js`), `.pgTools`, `.ocFade` (`js/modi/prognose.js`, `eigener-chart.js`),
`.theme` (`index.html`, `js/ui/kopfzeile.js`), `.lang` (Sprachwahl `{de, en}` mit Zeitpunkt, die jüngere gilt; `js/sprache.js`, seit 08.12.2026), `.commNick` (Spitzname der Gäste), `.commAuth` (Supabase-Sitzung, auch die Gast-ID), `.commSeen` (letzter Besuch je Chat `{t, i}`, seit 04.12.2026; vorher Anzahl je Kanal; `js/community/daten.js`), `.zlFade` („Original ausblenden“ im Vollbild; `js/chart/zaehlung.js`), `.commMe` (eigenes Konto für das Rang-Symbol: id, @Name, nächste Änderung, E-Mail; `js/community/community.js`, gelesen in `js/ui/raenge.js`),
`.pushAsk` („Später“ bzw. „Alle aus“), `.pushEp` (Adresse des eigenen Push-Abos auf diesem Gerät; beide `js/community/mitteilungen.js`),
`.progSync` (Konto, mit dem dieses Gerät den Fortschritt schon zusammengeführt hat; `js/community/fortschritt.js`), `.lernstand` („Mein Lernstand“: Ergebnisse je Runde, Konto, Warteschlange; `js/lernstand/erfassung.js`, seit 05.12.2026), `.statDev` (zufällige Geräte-Kennung der Statistik), `.statDay` (Tag und Konto des letzten „aktiv“), `.statQ` (noch nicht geschickte Zähler), `.statOff` (Gerät nicht zählen, seit 18.12.2026; alle vier `js/community/erfassung.js`), `.einstieg` (Erster Besuch: neues Gerät `n`, Besuche `v`, Einstufung `lvl` A–D/u, erste Runde geschafft `r1`, über einen Link gekommen `skip`; auch im Konto über FSKEYS; `js/ui/einstieg.js`, seit 20.12.2026). sessionStorage (verfällt mit dem Tab): `waveChecker.besuch` (Besuch schon gezählt, `js/ui/einstieg.js`), `waveChecker.visit` (Besuchs-ID und aktive Zeit je Bereich, `js/community/erfassung.js`), `waveChecker.von` (eigener Link, über den der Besuch kam, seit 24.12.2026, ebenda), `.marathon` (EW-Marathon dieser Woche: Lauf offen, Punkte, Gast-Schlüssel zum Eintragen; `js/marathon/marathon.js`, seit 09.12.2026). Die Galerie speichert nichts im localStorage (nur Supabase).

## Test-Server
Die Playwright-Tests liefern Dateien mit dem Typ aus `tests/typ.js` aus (JS und CSS brauchen den richtigen Typ, sonst lädt der
Browser die Styles nicht). Neue Tests verwenden `'Content-Type': require('./typ')(p)`.
