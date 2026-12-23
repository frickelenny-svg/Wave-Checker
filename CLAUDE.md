# Wave-Checker

Lern-App für Elliott-Wellen (Deutsch). Statische Seite ohne Build-Schritt und ohne Framework: `index.html` (nur Gerüst), `css/app.css`,
`js/…` (seit 26.11.2026 aufgeteilt, vorher alles in `index.html`). Veröffentlicht wird über `main` (Vercel, https://elliott-wellen-checker.vercel.app,
ohne Einstellungen). Gestaltungsregeln: `DESIGN.md`. Lerninhalte: `lernen/` (Regelwerk-Lernversion + Abbildungen), Quiz: `quiz/`, Tutorial-Texte: `tutorials.json`.

**Lies nur die Dateien, die für die Aufgabe nötig sind.** Die Übersicht unten sagt, wo was liegt; `grep` nach dem Funktionsnamen findet den Rest.

## Wo liegt was (seit 26.11.2026)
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

| Bereich | Datei |
|---|---|
| Gerüst (Kopfzeile, `#view`), Design sofort setzen, Liste der Skripte | `index.html` |
| Admin-Testmodus (seit 21.12.2026), allererstes Skript: Ersatzspeicher (`tmStore`), Umleitung aller Serveraufrufe (`tmFetch`, `TMFN`), Balken, Start/Ende (`TM`, `tmBtn`, `tmSheetHtml`, `tmStart`, `tmEnd`) | `js/testmodus.js` |
| Schalter der App (`APP_CFG`, z. B. `feedback` für Tally), Werte „Mein Lernstand“ (`LS_CFG`), erstes Skript | `js/konfig.js` |
| Sprache (seit 08.12.2026): `LANG`, `LOC`, `t()`, `tx()`, Übersetzung beim Einfügen ins Dokument, Nutzertexte `SPR_USER`, nicht übersetzen `SPRDE`, Lerninhalte `SPRLRN`, Hinweis `sprNoteLegal`, Umschalter `sprPickHtml`; Texte in `lang/en.json` (Schlüssel = deutscher Text), zweites Skript | `js/sprache.js`, `lang/` |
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
| „Warum? Regel ansehen →“: Link an Befunden (`whyLink`), Sprung ins Regelwerk mit Hervorhebung (`whyGo`, `whyFind`, `whyHL`), Community-Frage (`whyAsk`, `whyTitle`), Chart als Bild (`chartPng`); Zuordnung Regel-ID → Stelle | `js/ui/warum.js`, `regel-anker.json` |
| Kurz-Tutorials (`TUTDEF`, `tutCtx`, `tutStart`, `tutTick`, `tutEnd`), Vorstufen und Weiterspielen (`tutPre`, `tutSet`, `tutNorm`, `tutNext`), Lage der Blase (`tutFit`, `tutPlace`) | `js/ui/tutorial.js` |
| „Chart durchzählen“ (`count`) | `js/modi/durchzaehlen.js` |
| „Muster erkennen“ Leicht/Schwer (`recogNormal`, `recogHard`, `fitPts`) | `js/modi/muster-erkennen.js` |
| „Subwellen zählen“ (`sub`, `pickSub`, `drawS` mit Ansicht `vw`, Geometrie `SUBG`) | `js/modi/subwellen.js` |
| „Fehler finden“ (`find`, `findSub`, `FFPS`, `ffInv`, `roundFails`, `findOk`, `fehlerTexte`, Schritt-Knopf `goUpd`, `FFTASK`), Admin „Gemeldete Wertungen“ (`ffAdmHtml`, `ffAdmLoad`, `ffAdmSet`, `ffAdmCopy`) | `js/modi/fehler-finden.js` |
| Freitext-Prüfung „Fehler finden“ Schwer (`FFT`, Block FFT-START … FFT-END) | `js/modi/fehler-text.js` |
| „Blitz“ (`blitz`, `BZLV`, `blitzKap`) | `js/modi/blitz.js` |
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
| Nutzungsstatistik, Erfassung: „aktiv“ einmal pro Tag und Gerät, Zähler ohne Personenbezug, „Gerade online“ per Presence, Gerät nicht zählen (`NS_ON`, `nsHit`, `nsSend`, `nsPing`, `nsOnline`, `nsStart`, `NS`, `nsOff`, `nsOffSet`, `nsOffReg`) | `js/community/erfassung.js` |
| Admin-Seite „Statistik“ (`statistik`, `nsHtml`, `nsLine`, `nsBars`, `NSS`), Runden pro Tag (`nsDay`, `nsDaysHtml`), Schalter (`nsOffHtml`, `nsOffToggle`), Bereich „Marathon diese Woche“ mit Vorwochen (`nsMtHtml`, `NSMT`) | `js/community/statistik.js` |
| Push-Mitteilungen und Web-App: Hinweis, Ein-/Ausschalten, Konto-Schalter, Anleitung „Als App installieren“, Öffnen beim Antippen (`PUSH_KEY`, `pushAskShow`, `pushOn`, `pushOff`, `pushPanelFill`, `pushHowTo`, `pushGo`, `pushDeep`, `pushHere`) | `js/community/mitteilungen.js` |
| Service Worker (nur Push und Antippen, kein Zwischenspeicher), Manifest, App-Symbole | `sw.js`, `manifest.webmanifest`, `icons/` |
| Community: Datenbank, Regeln (RLS), Funktionen, Storage | `supabase/schema.sql` |
| Community: Edge Function Gast-Schreiben mit Turnstile-Prüfung (Test `node tests/turnstile.js`, `LIVE=1` auch gegen die veröffentlichte Function) | `supabase/functions/gast-schreiben/index.ts` |
| Community: Edge Function Löschjob Privatchat-Dateien (90 Tage) | `supabase/functions/dateien-aufraeumen/index.ts` |
| Community: Edge Function Push-Mitteilungen (Web Push, VAPID) | `supabase/functions/push-senden/index.ts` |
| Community: Edge Function Prognosen (Kursquellen Binance/Twelve Data, Anlegen, tägliche Auswertung) | `supabase/functions/prognosen/index.ts` |
| EW-Marathon: Punkte und Ablauf (`MT_CFG`, einzige Stelle), Woche (`mtWeek`), Runden aus dem Wochen-Seed (`mtGen`), Prüfung (`mtJudge`, `mtPts`); auch auf dem Server | `js/marathon/wertung.js` |
| EW-Marathon: Oberfläche (`marathon`, `ewmStart`, `ewmReady`, `ewmPlay`, `ewmEnd`, `ewmArchive`), Dialog beim Verlassen (`ewmAsk`), Fortsetzen (`ewmBoot`), Gast eintragen (`ewmClaimSoon`), Hauptteil des Startseiten-Kastens (`ewmHeroHtml`), Abzeichen, Teilen | `js/marathon/marathon.js` |
| „Wie geht es weiter?“ Leicht prüfen ohne Oberfläche (`pgLeichtOk`, `pgPruefer`), auch auf dem Server | `js/modi/prognose-pruefen.js` |
| EW-Marathon: Edge Function (Wertung), App-Code unten in `index.ts` gebündelt (`node tools/marathon-logik.js`, eine Datei fürs Dashboard) | `supabase/functions/marathon/`, `tools/marathon-logik.js` |
| Start der App, Menü-Knopf um die Modus-Funktionen, `TUTS` | `js/start.js` |

`js/modi/prognose.js` ist eine einzige Funktion `progn` (rund 920 Zeilen), weil alle Teile denselben Zustand teilen (Ansicht, Punkte, Bild);
eine weitere Aufteilung wäre ein echter Umbau. Darin der Reihe nach: Ansicht und Zoom (`zoomAt`, `zoomX`, `clampSc`), Bild (`imFit`, `imClamp`,
`ocG`, `ocCandles`), Einrasten (`imgSnap`, `snapPt`, `wantOf`), Unterteilung prüfen (`ocZig`, `ocFit`, `ocSub`), Zeichnen (`pic`, `render`),
Gesten (`bindChart`), Prüfung (`frCheck`, `frSeries`, `imgVerify`), Export (`ocPng`), Zählen (`frAdd`, `frStartSub`, `frTap`, `frDel`),
Oberfläche (`frRender`, `toolBar`, `tipUI`, `verify`). Mit `grep -n "const name="` direkt hinspringen.

localStorage-Schlüssel (nie umbenennen, sonst gehen Spielstände verloren): `waveChecker.progress`, `.resume`, `.path`, `.daily`, `.ranks`,
`.rankNew` (`js/speicher.js`), `.quiz` (`js/modi/quiz.js`), `.blitz…` (`js/modi/blitz.js`), `.findLvl`, `.fehlerTexte` (`js/modi/fehler-finden.js`),
`.guide`, `.intro` (`js/ui/wegfuehrer.js`), `.tutSeen`, `.tutLast` (zuletzt gewählte Einstellung je Modus, seit 05.12.2026; beide `js/ui/tutorial.js`), `.pgTools`, `.ocFade` (`js/modi/prognose.js`, `eigener-chart.js`),
`.theme` (`index.html`, `js/ui/kopfzeile.js`), `.lang` (Sprachwahl `{de, en}` mit Zeitpunkt, die jüngere gilt; `js/sprache.js`, seit 08.12.2026), `.commNick` (Spitzname der Gäste), `.commAuth` (Supabase-Sitzung, auch die Gast-ID), `.commSeen` (letzter Besuch je Chat `{t, i}`, seit 04.12.2026; vorher Anzahl je Kanal; `js/community/daten.js`), `.zlFade` („Original ausblenden“ im Vollbild; `js/chart/zaehlung.js`), `.commMe` (eigenes Konto für das Rang-Symbol: id, @Name, nächste Änderung, E-Mail; `js/community/community.js`, gelesen in `js/ui/raenge.js`),
`.pushAsk` („Später“ bzw. „Alle aus“), `.pushEp` (Adresse des eigenen Push-Abos auf diesem Gerät; beide `js/community/mitteilungen.js`),
`.progSync` (Konto, mit dem dieses Gerät den Fortschritt schon zusammengeführt hat; `js/community/fortschritt.js`), `.lernstand` („Mein Lernstand“: Ergebnisse je Runde, Konto, Warteschlange; `js/lernstand/erfassung.js`, seit 05.12.2026), `.statDev` (zufällige Geräte-Kennung der Statistik), `.statDay` (Tag und Konto des letzten „aktiv“), `.statQ` (noch nicht geschickte Zähler), `.statOff` (Gerät nicht zählen, seit 18.12.2026; alle vier `js/community/erfassung.js`), `.einstieg` (Erster Besuch: neues Gerät `n`, Besuche `v`, Einstufung `lvl` A–D/u, erste Runde geschafft `r1`, über einen Link gekommen `skip`; auch im Konto über FSKEYS; `js/ui/einstieg.js`, seit 20.12.2026). sessionStorage (verfällt mit dem Tab): `waveChecker.besuch` (Besuch schon gezählt, `js/ui/einstieg.js`), `waveChecker.visit` (Besuchs-ID und aktive Zeit je Bereich, `js/community/erfassung.js`), `.marathon` (EW-Marathon dieser Woche: Lauf offen, Punkte, Gast-Schlüssel zum Eintragen; `js/marathon/marathon.js`, seit 09.12.2026). Die Galerie speichert nichts im localStorage (nur Supabase).

Test-Server: Die Playwright-Tests liefern Dateien mit dem Typ aus `tests/typ.js` aus (JS und CSS brauchen den richtigen Typ, sonst lädt der
Browser die Styles nicht). Neue Tests verwenden `'Content-Type': require('./typ')(p)`.

## EW-Marathon (seit 09.12.2026, Lenny; Vorlage „EW-Marathon“ auf dem Design-Canvas)
**Details: [docs/marathon.md](docs/marathon.md). Dafür muss Lenny schema.sql erneut ausführen (Abschnitt „EW-Marathon“) und die Function `marathon` deployen
(Verify JWT aus).** Ohne das: Kachel da, der Marathon meldet „auf dem Server noch nicht eingerichtet“.
- Wöchentlich, 12 Charts in 4 Etappen aus dem Wochen-Seed, ein Versuch (Admins beliebig oft, nur der erste Durchgang zählt für die Rangliste, seit 17.12.2026), Wertung nur auf dem Server (Browser schickt Antworten, nie Punkte). Punkte nur in `MT_CFG`.
- Etappen = normale Modus-Abläufe mit Marathon-Einstellung (seit 09.12.2026 abends, keine Nachbauten): `recogHard` mit `D.mt` (auch „Welches Muster genau?“),
  `findSub` mit `FFPRE`/`FFMT` (nicht erkannt: keine Lösung, „Falsch erkannt“ (seit 11.12.2026, sonst „Das meinte ich“) → drei Regeln, „Lag daneben“ → 0),
  `blitz(opt, 'mittel')` mit `opt.mt` (ganzer Durchgang, seit 11.12.2026 10 Charts = `MT_CFG.blitzN` zu je 20 Punkten, normal weiter 20; `mtBzQ`/`mtBzChart`/
  `mtBzPlay`, Wiederholungen `bzAgain`), `progn({mt})` (seit 11.12.2026 mit „Ich weiß nicht“ = `try {skip:true}`, Runde falsch, Lösung 5 s, `EWMAUTO`). **Überspringen** (seit 14.12.2026, Lenny): in Muster erkennen (ab Rundenbeginn neben „Prüfen“, `#idk`, `skip`), Fehler finden (`#dk`) und Wie geht es weiter? (`#idk`) heißt „Ich weiß nicht“ im Marathon „Überspringen“ (Skip): `try {skip:true}`, Runde falsch, 0 Punkte, Musterlösung, nach `EWMAUTO` von selbst weiter (nächste Runde bzw. Bereit-Seite); während der Musterfrage abgelehnt. Blitz ohne. Außerhalb des Marathons unverändert. Kein Tutorial, kein
  „Abbrechen“, kein „← Zurück“ (`backTarget`), Verlassen nur über den Dialog. **Neuer Schritt in einem dieser Modi gilt automatisch auch im Marathon;
  prüft der Schritt etwas, muss die Function `marathon` ihn kennen** (Prüfung in `mtJudge`, Punkte in `mtPts`).
- Startseite: Marathon und Tagesaufgabe in einem blauen Kasten (`heroHtml`, `ewmHeroHtml`; DESIGN.md „Startseite“).
- **Nach Änderungen an Regeln, Generatoren, `recogChk`, `ffGen`/`ffHardOk`, `pgLeichtOk` oder `fehler-schluesselwoerter.json`: `node tools/marathon-logik.js`
  und die Function `marathon` neu deployen** (sonst wertet der Server mit dem alten Stand; `tests/marathon-db.js` meldet das).
- Wochenwechsel testen: `select public.marathon_shift(7);`, zurück `select public.marathon_shift(0);`.
- Mitteilung „Neuer EW-Marathon ist live“ montags 8 Uhr (Art `mt`, Schalter `push_prefs.mt` anfangs an, `marathon_week_kick`, pg_cron `marathon-montag`).
  **Dafür muss Lenny zusätzlich `push-senden` neu deployen.** `push_prefs_set` hat seitdem sechs Parameter (`p_mt`).
- Datenschutzerklärung: Absatz „EW-Marathon“ im Abschnitt Community (von Claude geschrieben, 09.12.2026; Zähler-Satz 11.12.2026, `RECHT_STAND` 11. Dezember 2026).
- Admin-Zahlen (seit 11.12.2026, Lenny): anonyme Zähler `marathon_stats` (Woche, Gast ja/nein, Art, Anzahl, Punktsumme; keine Kennung) aus `mt_srv_start`/`mt_srv_save`/
  `mt_srv_claim` (`_mt_stat`, Admin-Konten und seit 18.12.2026 Gast-Läufe auf Admin-Geräten zählen nicht: `_stat_nostat`), gelesen über `admin_marathon_stats`, Bereich „Marathon diese Woche“ auf der Seite „Statistik“.
  **Dafür muss Lenny schema.sql erneut ausführen** (die Function bleibt unverändert). Tests: `tests/marathon-db.js` (8b), `tests/statistik.js`.
- Tests: `node tests/marathon-db.js` (ohne Browser, rund 5 s), `node tests/marathon.js` (Playwright, Handy 390/PC, Deutsch/Englisch, mit Vergleich jeder Etappe
  gegen den normalen Modus, rund 135 s) und `node tests/startseite-marathon.js` (Startseiten-Kasten, PC/Handy × Deutsch/Englisch × offen/gespielt, rund 14 s).
  Nach Änderungen an „Muster erkennen – Schwer“, „Fehler finden“ Schwer, „Wie geht es weiter?“ Leicht oder Blitz zusätzlich laufen lassen.

## Anmeldung per 6-stelligem Code (seit 15.12.2026, Lenny)
**Dafür muss Lenny die Vorlagen „Magic Link“ und „Confirm signup“ in Supabase ersetzen ([docs/email-vorlagen.md](docs/email-vorlagen.md), mit `{{ .Token }}`).** Ohne das: die App
zeigt das Code-Feld, die Mail enthält aber nur den Link (Anmeldung per Link geht wie bisher).
- Problem: Der Link meldet nur das Gerät an, auf dem man die Mail öffnet (Schul-Mail nur am iPad, Anmeldung am PC gestartet). Jetzt enthält dieselbe Mail einen Code.
- Anmelde-Blatt (`cmSheetHtml`, `acct`): „Anmelde-Mail schicken“ → „Wir haben dir eine E-Mail an … geschickt. Tippe auf den Link oder gib hier den 6-stelligen Code ein.“,
  Feld `#cmotp` (Ziffern-Tastatur, `one-time-code`, Einfügen mit Leerzeichen/Text, bei 6 Ziffern sofort geprüft), „Mit Code anmelden“, „Code erneut senden“ (`#cmotpre`,
  60 s gesperrt, `cmOtpTick` zählt ohne Neuzeichnen), „E-Mail ändern“ (Adresse bleibt im Feld). Prüfung `cmOtpCheck` = `verifyOtp({email, token, type:'email'})`.
- Meldungen (`cmOtpErr`): Supabase meldet falsch/abgelaufen/benutzt gleich (`otp_expired`); „abgelaufen“ nach `CM_CFG.otpMin` (60, wie „Email OTP Expiration“),
  sonst „stimmt nicht … aus der neuesten E-Mail“; nach `CM_CFG.otpMax` (5) falschen je Code gesperrt bis „Code erneut senden“; 429 „Zu viele Versuche in kurzer Zeit“.
- Danach `cmAfterLogin` (derselbe Weg wie nach dem Link, aus dem Beobachter in `community()`): Profil laden → `cmMeSave` übernimmt Fortschritt, Lernstand, Marathon-Ergebnis
  (`ewmClaimSoon`), Frage nach dem @Namen.
- Test: `node tests/anmelde-code.js` (Playwright, Handy 390/PC, Englisch, dazu echtes supabase-js gegen nachgebaute Auth-Antworten, rund 75 s).

## Erster Besuch: Einstufung, erste Runde, reduzierte Startseite (seit 20.12.2026, Lenny; Vorlage „Erster Besuch · Einstufung (klickbar)“ auf dem Design-Canvas, project/Einstieg.dc.html)
**Dafür muss Lenny schema.sql erneut ausführen** (Spalte `stat_active.runde`, Tabelle `stat_visit`, Funktion `stat_visit`, Zähler `ein:a` … `ein:u`, `admin_stats` mit `first`, `einstieg` in `progress_save`).
Ohne das: alles im Browser geht, die Statistik zeigt „noch nicht eingerichtet“. Gestaltung: DESIGN.md „Erster Besuch“.
- Anlass: 7 Gäste an einem Tag, nur 3 Runden; die volle Startseite führte in keine erste Runde.
- Neues Gerät (`EIN_NEU` in `js/konfig.js`: noch kein Schlüssel `waveChecker.*` außer theme/lang), nicht angemeldet (`rkAcct`), nicht über einen Link (`einDeep`: jeder Adressparameter
  außer `lang`, jeder #Anker): statt der Startseite die Frage „Wie gut kennst du Elliott-Wellen?“. Ein Tipp startet sofort die erste Runde: A Chart durchzählen · Impuls,
  B Muster erkennen · Einsteiger (`recogNormal(liste)`, nur 5 Muster), C Blitz-Erkennen · Mittel als kurze Runde (5 Charts, `blitz({…, n})`), D EW-Marathon (gleich Etappe 1;
  geht das nicht: Muster erkennen · Schwer). „Erst mal umschauen“ = reduzierte Startseite. Kein Knopf zum Ändern; `einLvl` hebt die Empfehlung mit dem Lernstand an.
- Erste Runde geschafft (`einDone`): abgefangen „Nächster Chart“ (`#nxt`, Klick in der Capture-Phase), Ende der Blitz-Runde (`blitz.js`), im Marathon die Bereit-Seite nach Etappe 1 (`ewmReady` → `einMtReady`).
- Reduzierte Startseite bis zum 3. Besuch bzw. bis zur Anmeldung (`EIN_CFG`), Besuch = Tab-Sitzung. Community-Karte und -Insel erst ab dem 2. Besuch.
  „Fehler finden“ hat keine Stufe Mittel: für C steht in „Oder probier“ „Fehler finden · Leicht“ mit Flats, Dreiecken und Diagonalen.
- Die Einführung startet für neue Nutzer nicht mehr von selbst („Einführung ansehen“); erster Schritt „Für dich“ (`data-g="fuerdich"`, nur auf der reduzierten Startseite).
- Tests mit `navigator.webdriver` gelten als bekanntes Gerät (alte Tests sehen die volle Startseite), außer mit `window.EIN_TEST`.
- Statistik: Zähler `ein:*`, Gäste mit mindestens einer Runde (`stat_active.runde`), Verweildauer je Besuch (`stat_visit`: zufällige Besuchs-ID aus sessionStorage, aktive
  Zeit nur bei sichtbarem Tab, nach 2 min ohne Tippen/Scrollen/Klicken Pause, Bereiche und Lernkapitel; nach 90 Tagen gelöscht). Datenschutzerklärung Abschnitt 4 ergänzt,
  `RECHT_STAND` 20. Dezember 2026. Details docs/community.md „Statistik“.
- **Messung seit 23.12.2026 (Lenny; Details docs/community.md „Statistik“). Dafür muss Lenny schema.sql erneut ausführen** (nur für den Zähler `ein:q` = Frage angezeigt,
  `einShown`, einmal je Gerät; Balken und Spalte „Frage angezeigt“, davor „–“). Gast erst, wenn die Seite sichtbar war (`nsSeen`), Bots nie (`NS_BOT`); zu jedem Gast geht gleich
  ein Besuch hinaus, beim Verbergen zählt die Zeit seit dem letzten 5-s-Takt mit (`nsVisTick(true)`; vorher fehlten kurze Besuche). `RECHT_STAND` 23. Dezember 2026.
- Tests: `node tests/einstieg-db.js` (ohne Browser, rund 2 s) und `node tests/einstieg.js` (Playwright, Handy 390/PC, jede Wahl mit echten Tipps, Besuche 2–4, Link,
  Konto, Englisch, Statistik, rund 3,5 min).

## Admin-Testmodus (seit 21.12.2026, Lenny)
**Details: [docs/testmodus.md](docs/testmodus.md). Dafür muss Lenny schema.sql erneut ausführen** (`test_sessions`, `test_guests`, `test_start`, `test_rpc`, `test_guest`, `test_end`; keine Function neu deployen).
- „Testmodus starten“ in der Moderation und auf der Seite „Statistik“ (nur Admin, Prüfung auf dem Server): „Wie ein neuer Besucher“ oder „Mit meinem Konto“. Nur dieser Tab, Balken oben, „Beenden“ verwirft alles.
- Unterhalb der App: Ersatzspeicher statt localStorage/sessionStorage, jeder RPC über `test_rpc` (echt ausgeführt, dann zurückgenommen), Marathon über einen Wegwerf-Gast. Neue
  Datenbank-Funktionen und Schlüssel sind damit automatisch dabei. **Neue Edge Function → `TMFN` in `js/testmodus.js` (sonst im Test gesperrt); neue Vollbild-Ansicht →
  `var(--tmh)` in css/app.css; keine anderen Browser-Speicher (IndexedDB, Cookies).** Kein Schritt in der Einführung (nur Admin), Datenschutzerklärung unverändert (keine Daten von Nutzern).
- Test: `node tests/testmodus.js` (Datenbank und Playwright, Handy 390/PC, rund 2,5 min). Nach Änderungen an Statistik, Anmeldung oder `js/testmodus.js` laufen lassen.

## Englische Version (seit 08.12.2026, Lenny; Etappe 1: Grundgerüst und Oberfläche, Etappe 2: Lerninhalte, Etappe 3: Server, Teilen, Formate, DeepL)
**Details: [docs/sprache.md](docs/sprache.md), Glossar zum Prüfen: [docs/glossar-de-en.md](docs/glossar-de-en.md). Dafür muss Lenny schema.sql erneut ausführen**
(`lang` in der Liste von `progress_save`); ohne das bleibt die Sprachwahl nur auf dem Gerät.
- Schlüssel = deutscher Text, `lang/en.json` übersetzt; fehlt ein Eintrag, bleibt Deutsch. Übersetzt wird beim Einfügen ins Dokument (der Code der Modi bleibt
  deutsch). **Neuer sichtbarer Text → Eintrag in `lang/en.json`** (Platzhalter `{0}`), **neue Stelle mit Nutzertext → Klasse in `SPR_USER`.**
- **Ganze Sätze (seit 23.12.2026, Lenny: „setzt die Zählung ③–④ fort“ blieb auf Englisch deutsch):** Satz mit eingesetzten Labels, Zahlen oder HTML nie mit `+` aus Teilen
  bauen, sondern `satz('… {0} …', a)` (`js/sprache.js`; Einzahl/Mehrzahl eigene Schlüssel, Listen `satzKette`). Gespeichert wird immer deutsch (`.de`), übersetzt beim Leser.
  Test: `node tests/sprache-saetze.js` (Playwright, Handy/PC, rund 20 s), nach Textänderungen in „Eigenen Chart prüfen“ oder „Wie geht es weiter?“ Schwer laufen lassen.
- Sprachwahl: erst Browsersprache (Tests mit `navigator.webdriver` immer Deutsch, `?lang=en`), Umschalter „Deutsch / English“ im Rang-Blatt, Abgleich im Konto über `FSKEYS` `lang`.
- Bleibt Deutsch (mit `SPRDE`): Impressum und Datenschutz („Legal notice in German“), die KI-Fassung des Regelwerks.
- Lerninhalte (Etappe 2, 08.12.2026) in eigenen Dateien: `lernen/regelwerk-lernversion.en.md`, `quiz/fragen.en.json`, `tutorials.en.json`, `regel-anker.en.json`,
  `einfach_en`/`anders_en` in `fehler-schluesselwoerter.json`, `ffKonkretEn`. **Änderung an einer deutschen Lerndatei → englische ebenso; neue Überschrift → `LRN_EN`.**
  Prüfliste für Lenny: [docs/uebersetzung-pruefen.md](docs/uebersetzung-pruefen.md).
- „Fehler finden“ Schwer versteht deutsche und englische Antworten in jeder Einstellung (englische Begriffe in `fehler-schluesselwoerter.json`).
- Tests: `node tests/sprache.js` (Playwright, Handy/iPad/PC, rund 3,5 min), `node tests/lerninhalte-en.js` (Playwright, Handy/PC) und
  `node tests/fehler-text-en.js` (ohne Browser, rund 1 s). Nach neuen Texten bzw. Begriffen laufen lassen.
- **Etappe 3 (09.12.2026), Details docs/sprache.md. Dafür muss Lenny schema.sql erneut ausführen, `push-senden` neu deployen, die Function `uebersetzen` deployen (Verify JWT aus)
  und das Secret `DEEPL_KEY` anlegen** (Anleitung docs/community.md, „Übersetzen (DeepL)“). Push in der Sprache des Empfängers (`_user_lang`, `push_claim` → `lang`, `message()`).
  **Von der App erzeugte Texte nie als fertigen Satz speichern**, sondern als Ereignis mit Werten (z. B. Prognose im Privatchat: `body` leer, Karte `fc`); der Leser baut den Satz.
  Sätze mit Datum/Zahl im Code über `t('… {0} …')`, Formate über `toLocaleString(LOC)`. Teilen mit `shareUrl()`; Vorschau `index.html`/`en/index.html`, `icons/og-*.png`,
  `manifest.en.webmanifest`. Anmelde-Fehler aus dem E-Mail-Link: `CM_AUTHERR`/`cmAuthErrText`. Feedback-Feld `sprache`, englisches Formular optional `APP_CFG.feedbackEn`.
  Nutzertexte: `lang` an Beitrag/Kommentar/Nachricht (Trigger `_text_lang`), Knopf „Übersetzen“ (`trEl`, `trBtn`, `js/community/uebersetzen.js`), höchstens 50 je Tag,
  Zwischenspeicher `translations`. **Neue Stelle mit Nutzertext und Übersetzen: Text über `trEl`, danach `trBtn`; neuer Typ auch in `tr_source`.** Tests:
  `node tests/sprache-server.js`, `node tests/uebersetzen-db.js` (ohne Browser, je rund 2 s), `node tests/uebersetzen.js` (rund 20 s), `node tests/sprache-teilen.js` (rund 17 s).

## Quiz „Grundbegriffe & Fibonacci“: Fragenpool, Rechenfragen, Reihenfolge (seit 19.12.2026, Lenny)
- Neue feste Fragen (gb-13 … gb-49; am 19.12.2026 abends hat Lenny 10 gestrichen und die übrigen 27 freigegeben, die Kategorie hat 36 feste Fragen).
  Künftige neue Fragen stehen in `quiz/fragen.json` und `quiz/fragen.en.json` mit `"freigegeben": false` und sind erst nach Lennys Freigabe live
  (`qReady` filtert sie heraus; Freigabe = Feld entfernen oder `true`). Prüfliste mit Frage, Antworten, richtiger Antwort und Stelle im Regelwerk:
  [docs/quiz-grundbegriffe-neu.md](docs/quiz-grundbegriffe-neu.md). Nur Inhalte aus dem Regelwerk, Stufen Regel/Warnsignal/Faustregel wie dort.
- Fragetyp `folge` (seit 19.12.2026, Lenny: „selbst schreiben statt ja/nein“): Felder `vorgabe` (angezeigte Zahlen) und `loesung` (einzutippen), `antworten` = [Lösung als Text
  „5, 8, 13, 21“], `richtig` 0; Eingabefelder `.qin` ohne Neuaufbau beim Tippen, Ergebnis je Feld ✓/✗. Erste Frage: `gb-20` (Fibonacci-Folge). Test: `node tests/quiz-folge.js`
  (Playwright, Handy 390/PC × Deutsch/Englisch, echtes Tippen, rund 10 s).
- Rechenfragen (sofort live, `qCalc`): ID `calc:<Vorlage>:<Seed>`, deterministisch (Spielstand, `?chart=`, Wiederholung). Vorlagen `QCALC`: Retracement
  (`QRET`), Welle 3 aus Welle 1 (`QEXT3`), Welle C aus Welle A (`QEXTC`), je aufwärts und abwärts, runde Zahlen. Falsche Antworten aus typischen Fehlern:
  falsche Richtung, falscher Bezugspunkt, Nachbar-Stufe. Texte als `t('… {0} …')` in lang/de.json und lang/en.json.
- Reihenfolge (`qPick`, gespeichert in `.quiz` als Zähler `qn` und `last` je Frage, keine Listen wegen `_jmax`): zuerst die am längsten nicht gestellten
  Fragen, also keine Wiederholung, bevor alle anderen dran waren; falsch beantwortete kommen nach `QGAP` (5) Fragen bevorzugt wieder (höchstens 2 je Runde).
  Grundbegriffe und Gemischt: höchstens eine Rechenfrage je 5er-Runde, mit Wahrscheinlichkeit `QCALCP` (0,5) eine, sonst 5 feste (seit 19.12.2026 abends, Lenny; vorher Grundbegriffe 3 + 2). Rechenfragen zählen je Vorlage (`qKey`).
- Meldung `#toast` steht in Bildschirmen mit Leiste unten über der Leiste und lässt Tipps durch (vorher schluckte die Rang-Meldung den Tipp auf „Runde auswerten“).
- Test: `node tests/quiz-runden.js` (Playwright, Handy 390/PC × Deutsch/Englisch, drei Runden ohne Wiederholung, falsche kommen wieder, Rechenfragen in beiden
  Richtungen nachgerechnet, nicht freigegebene nie, rund 8 min).

## „Mein Lernstand“ (seit 05.12.2026, Lenny)
**Details: [docs/lernstand.md](docs/lernstand.md). Dafür muss Lenny schema.sql erneut ausführen und die Function `push-senden` neu deployen** (Tabelle `learn_results`,
`learn_save`/`learn_list`/`learn_reset`, `learn_week_kick` mit pg_cron `lernstand-woche`, Spalten `push_prefs.wk`/`wk_at`, Art `wk`). Ohne das: Lernstand nur im Browser, kein Schalter „Wochenrückblick“.
- Erfassung: jeder Modus ruft nach einem Ergebnis `lsRec` (bzw. `lsFail`/`lsOk`) mit Muster, Welle, Ergebnis `e`/`t`/`f`, Regel-IDs, gewähltem Muster; eine Runde = eine ID
  (Fehlversuch sofort `f`, Lösen danach `t`). Nie in der Übungsrunde. Quiz nur Fragen mit `muster` in `quiz/fragen.json`. Eigene Charts Gewicht 0,3, erneut prüfen ersetzt.
  **Neuer Modus bzw. neue Prüfung: `lsRec` aufrufen, sonst fehlt er im Lernstand.**
- Bewertung und Grenzen nur in `LS_CFG` (`js/konfig.js`): Punkte 1/0,5/0, letzte 30, jüngere stärker, Stufen neu/lernend/sicher/gemeistert, Trend 30 gegen 30 Tage,
  Wiederholung 1/3/7/14/30 Tage (aus dem Verlauf berechnet, `lsDue`, kein eigener Speicher).
- Ansicht seit 07.12.2026 in „Meine Ränge“ (siehe unten; Rang-Blatt „Meine Ränge & Lernstand“, `#rkls` entfällt), „Heute fällig“ (Handy Startseite unter der Tagesaufgabe, PC/iPad im Rang-Blatt, Lernstand; nichts fällig = keine Karte),
  Mitteilung „Wochenrückblick“ (`?lernstand=1`, sonntags 18 Uhr UTC, Schalter anfangs aus). Serien: `LSU` (gleiche Funktion für „Gezielt üben“ und gemischt), „Nächster
  Chart“ über `tutNext` → `lsuNext`; `#back` während einer Serien-Runde → Lernstand. `findSub(key, lvl, regel)` erzeugt seit Teil 1 auch eine gewünschte Regel.
- „Größte Baustelle“ / „Nächster Schritt“ (seit 07.12.2026, Lenny: „Leading Diagonale – 89 % gemeistert“ als Baustelle, obwohl andere Muster nie geübt waren): eine
  Logik `lsFocus(l, ps)` (`js/lernstand/erfassung.js`) für Kachel, „Gezielt üben“ (`lsWeak`) und das Blatt je Knoten samt häufigsten Fehlern: a) mind. 5 Runden unter 75 %
  (`LS_CFG.baustelleUnter`) → schwächstes, b) sonst nie geübt → „Nächster Schritt“ (niedrigster Kategorie-Rang zuerst), c) sonst niedrigste Quote. „gemeistert“ erst
  bei 100 % (`LS_CFG.gemeistertAb`, vorher über 85 %). Test: `node tests/baustelle.js` (Handy/PC, drei Spielstände, rund 25 s).
- Konto: Gäste nur lokal, Konten über `learn_save`/`learn_list`; Anmelden übernimmt alle lokalen Einträge, Abmelden/anderes Konto löscht sie im Browser (`lsAcct` aus
  `cmMeSave`). „Fortschritt zurücksetzen“ leert auch den Lernstand. Datenschutzerklärung Abschnitt 4, Absatz „Lernstand“ (Text 1:1 von Lenny), `RECHT_STAND` 6. Dezember 2026.
- Fehlersuche (06.12.2026, Lenny, Video: im Lernstand ließ sich angemeldet nicht runterscrollen): `lsPull` verglich auch den Abrufzeitpunkt `s.pt`, der nach
  jedem Abruf neu ist; jedes Neuzeichnen holte erneut ab und sprang nach oben (rund 200 Abrufe pro Sekunde). Jetzt Vergleich nur der Einträge (`lsSig`), Scrollposition bleibt.
- „Wiederholung geschafft“ (19.12.2026, Lenny): jede Zeile der Ergebnisliste ist ein Knopf (`.lsrow` mit Pfeil `LSARR`, `data-lsg`) und startet `lsuStart(p)`;
  die Muster-Zeilen im Blatt von „Meine Ränge“ haben denselben Pfeil (öffnen `lsShow`). Test: `node tests/wiederholung.js` (Handy 390/PC × Deutsch/Englisch, rund 15 s).
- Tests: `node tests/lernstand-db.js` (ohne Browser, rund 2 s) und `node tests/lernstand.js` (Playwright, Handy/iPad/PC, rund 110 s). Nach Änderungen an Prüfungen
  oder Ergebnissen eines Modus, an `lsRec`, an Push oder am Konto zusammen mit `tests/push-db.js`, `tests/fortschritt.js` und `tests/konto.js`.

## Emoji-Reaktionen (seit 07.12.2026, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitt „Emoji-Reaktionen“. Dafür muss Lenny schema.sql erneut ausführen** (Tabelle `reactions`, `_rx_can`, `react_list`,
`react_toggle`, Realtime). Ohne das: keine Reaktionen sichtbar (`RXOFF`), sonst nichts.
- Feste Auswahl `RXE` (👍 ❤️ 😂 🔥 🎯 🤔, in der Datenbank als Schlüssel like/heart/lol/fire/target/think). Handy: langer Druck (480 ms) auf Beitrag, Kommentar bzw.
  Sprechblase öffnet die Leiste `.rxbar`; PC: Smiley `.rxadd` beim Darüberfahren. Chips `.rxc` (eigene `.on`) darunter, Tipp schaltet um, langer Druck bzw.
  Darüberfahren (nur Maus) zeigt die @Namen (`.rxwho`). Im Feed nur `.rxsum`. Gäste und ohne Anmeldung: „Zum Reagieren anmelden“. Kein Push.
- Einbau: Ziel-Element mit Klasse `rxt`, `rxHtml(typ, id)` (`post`, `comment`) bzw. `rxDm` um `dmMsgHtml0`; geladen wird über `rxScan` am Ende von `cmRender` und
  in `dmAppend`. **Neue Stelle mit Reaktionen: Typ in `react_list`/`react_toggle`/`_rx_can` und Spalte in `reactions` ergänzen.**
- Datenschutzerklärung: Absatz „Reaktionen“ im Abschnitt Community (von Claude geschrieben, 07.12.2026).
- Tests: `node tests/reaktionen-db.js` (ohne Browser, rund 2 s) und `node tests/reaktionen.js` (Playwright, Handy 390/PC je hell und dunkel, vier Browser, rund 80 s).

## „Meine Ränge“ (seit 07.12.2026, Lenny; neu gestaltet 07.12.2026 abends nach Lennys Entwurf)
- `js/ui/meine-raenge.js`, Gestaltung DESIGN.md „Meine Ränge“. Einleitung „Verdiene Ränge pro Muster und Übung.“ (Datumshinweis und „Ein erreichter Rang bleibt“ entfallen).
- Krone: 7 Zacken = die 7 Kategorien aus `RCATS` (Grundbegriffe & Fibonacci, Impuls, Zigzag, Flats, Dreiecke, Diagonalen, Komplexe Korrekturen); Zacken gold ab Gold,
  „3 von 7“; alle 7 = `o.master` = volle Krone, „Elliott-Meister“, Konfetti (nicht bei reduzierter Bewegung). Die Spielmodi zählen nicht für die Krone.
- Eigene Palette nur auf dieser Seite (`body:has(#view .mr)` in `css/app.css`, überschreibt die Tokens samt Kopfzeile und Blatt): keine Blautöne, Weiß/Grau
  (#6B7280, #E4E6EB), Gold `--mrg` #F2B705 als einziger Akzent, gedämpfte Rangfarben (Bronze #B8733A, Silber #8C9AB0, Gold #D9A21B, Platin #3FA7B8, offen #C4C8D0), dunkel eigene Werte.
  Keine Baum-Begriffe („Baum“, „Stamm“, „Ast“), sondern „Basis“, „Kategorien“, „x von 13 mit Rang“.
- Aufbau (`#mrmap`): oben Basis = Grundbegriffe & Fibonacci (die 7. Kategorie ist kein Muster, nur Quiz; offen gestrichelt), gepunktete Goldlinie zur Krone (weiße Karte,
  Goldrand, „3 / 7 in Gold“, „Elliott-Meister“); links die 6 Muster-Kategorien, rechts die 6 Spielmodi (`MONAME`) als weiße Karten mit Rand/Medaille in der Rangfarbe
  und Balken zum nächsten Rang. Linien (`mrLines`, SVG `.mrlines`, neu gemessen per ResizeObserver): PC Krone zwischen den Spalten, Bögen zu jeder Karte; Handy Krone
  darüber, Linien als Bündel in der Lücke zwischen den Spalten. Rangfarbe bzw. grau gestrichelt. Hervorhebung nach Aufstiegen weiter über `ranks(fromLearn, hl)` (`.mrn.rkhl`).
- Vorschlagskarte `#mrsug` unter der Legende: `lsFocus` (wie „Größte Baustelle / Nächster Schritt“), Medaille in der Rangfarbe der Kategorie, Grund „Größte Baustelle ·
  62 % sicher“ / „Nächster Schritt · noch nicht geübt“ / „Schwächstes Muster · …“, Knopf „Üben“ (`#mrsugb`) = „Gezielt üben“ für dieses Muster.
- Tipp auf eine Karte (`mrOpen`): Fortschritt zum nächsten Rang (offene Anforderungen), Muster-Kategorie: Lernstand je Muster (Zeile → `lsShow`, „← Meine Ränge“
  öffnet wieder dieses Blatt, `mrBack`), häufigste Fehler mit „Warum?“, „Gezielt üben“ (schwächstes Muster der Kategorie), „Weitere Übungen“; Spielmodus: Fehler in
  diesem Modus, „… spielen“, „Gezielt üben“; Basis: Quiz. „Mein Lernstand“ (Kacheln, Heute fällig, Deine Woche) steht darunter; `lernstand()` und `?lernstand=1`
  führen hierher, das Rang-Blatt hat nur noch „Meine Ränge & Lernstand“.
- Test: `node tests/meine-raenge.js` (Playwright, Handy 390/PC, keine Ränge/gemischt/alles Gold, hell und dunkel, rund 35 s; `SHOTS=Ordner`; prüft auch Linien,
  Lage der Krone, keine Blautöne, weißen Hintergrund, Vorschlagskarte mit „Üben“). Angepasst: `tests/lernstand.js`,
  `tests/navigation.js`, `tests/rangaufstieg.js`.

## „Warum? Regel ansehen →“ (seit 05.12.2026, Lenny)
- Zuordnung jeder Regel-ID (PAT, W4-3, Subwellen-Regeln `s:…` aus „Fehler finden“, interne `SUB-3`/`SUB-5`/`SUB-K` der Unterteilungsprüfung, `IMP-4` für
  „falsche Richtung“) zu einer Stelle der Lernversion in `regel-anker.json` (Anleitung oben in der Datei: `kapitel`, optional `abschnitt`, `text`, `welle`,
  `je_muster`). **Neue Regel → Eintrag dort**, sonst kein Link-Ziel (`tests/warum.js` prüft, dass jede Regel eine auffindbare Stelle hat).
- Link `whyLink(id, {Q|p, lv:'r'|'w'|'f', from})` hinter Befunden, die eine Regel nennen: `lvlNote` (Warnsignale/Faustregeln aller Modi), Tipp 2 in
  „Chart durchzählen“, „Muster erkennen – Schwer“/Tagesaufgabe, „Subwellen zählen“, Tipp 2/3 in „Wie geht es weiter?“, Auflösungen in „Fehler finden“
  Leicht/Schwer, alle Befunde in „Eigenen Chart prüfen“ (Fehler mit `e.id` bzw. `e.rid`, Warnsignale, Unterteilung). Nicht beim ersten „Noch nicht ganz“
  (sonst verrät der Link die Regel vor den Tipps). Geteilte Zählungen: Zeilen `IMG.res.rows` bzw. `ocData().res.rows` tragen `r` (Regel) und `p` (Muster),
  `cmCheckCard` hängt den Link an (`from:'post'`); IDs aus der Datenbank nur `[A-Za-z0-9:-]`.
- Tipp (ein Klick-Weg für alle, Capture auf `[data-why]`): Ansicht wie `peek` als DOM aufheben (`PEEK.why`, Runde bleibt unverändert, nichts wird neu
  aufgebaut), `showLearn`, Stelle suchen, hervorheben, mit `learnGo` hinscrollen. „← Zurück zu meiner Zählung“ (aus einem Beitrag „← Zurück zum Beitrag“)
  = `learnBack`. Darunter „Noch unklar? Frag die Community“ (nur `CM_ON`): „Neuer Beitrag“ in `lernen-fragen` mit Titel aus Regel und Welle, Text leer;
  angehängt die geprüfte eigene Zählung wie „In Community teilen“ (`PGS.share()`), sonst der Chart der Runde als Bild (`chartPng`, beim Tipp aufgenommen).
- Test: `node tests/warum.js` (Playwright, Handy/iPad/PC mit Community-Attrappe, rund 60 s): Zuordnung vollständig und auffindbar, „Fehler finden“
  Leicht/Schwer, „Eigenen Chart prüfen“ (IMP-1), Hervorhebung, Zurück unverändert, Community-Frage mit Anhang, Link im Beitrag, Faustregel dezent.

## Nutzungsstatistik und Admin-Seite „Statistik“ (seit 05.12.2026 nachts, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitt „Statistik“. Dafür muss Lenny schema.sql erneut ausführen** (Tabellen `stat_active`, `stat_count`, `stat_daily`,
`stat_ping`, `admin_stats`, `stat_rollup`, Trigger, pg_cron `statistik-verdichten`). Ohne das: die Seite meldet „noch nicht eingerichtet“, die App läuft normal (Fehler beim Senden still).
- Erfassung (`js/community/erfassung.js`, Schalter `APP_CFG.statistik`, nie auf localhost außer mit `window.NS_TEST`): 1,5 s nach dem Laden lädt die App supabase-js
  (vom eigenen Server), meldet sich im Presence-Kanal `online` an und schickt einmal pro Tag `stat_ping(Geräte-Kennung, Gerätetyp)`; nach einer Anmeldung am selben Tag
  noch einmal (`cmMeSave` → `nsPing`, ergänzt die Konto-ID, die der Server aus der Anmeldung nimmt). **Damit verbindet sich die App beim Laden mit Supabase (REST und Realtime).**
- Zähler: Runden je Modus über `fbRound` (Schwierigkeiten zusammengefasst, `own` nicht, Quiz einmal je Runde in `quizAsk`), geprüfte eigene Charts in `frVerify`; nie in der
  Übungsrunde. Gesammelt in `.statQ`, geschickt 20 s nach dem letzten Zählen bzw. beim Verlassen (keepalive). Neue Konten, Beiträge, Kommentare, Prognosen zählen Trigger.
- Seite (`statistik()`, Community-Ansicht `CMS.v = 'stats'`): Knopf „Statistik“ in der Moderation und Zeile im Konto-Teil des Rang-Blatts (nur mit `commMe.adm`; die Daten schützt
  `admin_stats`/RLS). „← Moderation“ (`.bk`), `backTarget` → `cmAdmin`. Nach 90 Tagen fasst `stat_rollup` die Einzel-Einträge zu Tageszahlen zusammen (pg_cron und beim Öffnen).
- Datenschutzerklärung Abschnitt 4: Absatz „anonyme Nutzungsstatistik“ (Text 1:1 von Lenny), `RECHT_STAND` bleibt 5. Dezember 2026.
- **Runden pro Tag und Admin zählt nicht (seit 18.12.2026, Lenny; Details docs/community.md „Statistik“). Dafür muss Lenny schema.sql erneut ausführen.**
  Umschalter Tag · Woche · 30 Tage mit Datum (`admin_stats(p_day)`), Tabelle „Letzte 14 Tage“ (`nsDaysHtml`), Tage nach deutscher Zeit; Marathon-Runden als `r:marathon` (`ewmPlay`).
  Admin-Konto zählt nirgends (`_stat_nostat`), Geräte mit Vermerk `.statOff` (automatisch beim Anmelden als Admin, Schalter „Dieses Gerät nicht zählen“, `stat_skip`)
  auch abgemeldet nicht; einmaliges Aufräumen `_stat_cleanup`, Ergebnis auf der Seite. Keine neuen personenbezogenen Daten, Datenschutzerklärung unverändert.
- Test: `node tests/statistik.js` (ohne Browser Teil 1, dann Playwright mit Gast/iPad, Anna/PC, Ben/Handy, Admin PC und Handy, rund 15 s; `SHOTS=Ordner`).
  Nach Änderungen an `fbRound`, `frVerify`, `cmMeSave` oder der Moderation zusammen mit `tests/konto.js` und `tests/community.js` laufen lassen.

## „Meine Charts & Prognosen“ mit privaten Prognosen (seit 05.12.2026 abends, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitt „Private Prognosen“. Dafür muss Lenny schema.sql erneut ausführen und die Functions `prognosen` und
`push-senden` neu deployen.** Ohne das: Reiter „Prognosen“ meldet „noch nicht eingerichtet“, sonst nichts.
- „Eigenen Chart prüfen“ heißt mit `CM_ON` „Meine Charts & Prognosen“ (Startseite mit Untertitel), Reiter „Chart prüfen“ · „Meine Charts“ · „Prognosen“ (`mcTabs`, eine
  Ebene: `SCR` null, „← Zurück“ nur im Formular `fpn`). NAVTAB `own`. `?prognosen=1` öffnet den Reiter (Mitteilung bei privaten Prognosen).
- Private Prognosen: anlegen nur über die Function (`create` mit `private: true`, Startkurs vom Server), mit Notiz und optional Chart aus „Meine Charts“ („Als Prognose
  speichern“ nach dem Prüfen, `#ocfc`). Gleiche Auswertung und Mitteilung. Löschen = „zurückgezogen“ (offene). Später teilen als Beitrag (`CMS.form.fcShare` →
  `forecast_share_post`, Kasten „Privat erstellt am …, veröffentlicht am …“ mit Status beim Veröffentlichen) oder an Freunde (`forecast_share_dm`, `dm_messages.fc`).
- Öffentliche Quote (`forecast_stats.k`) nur aus beim Erstellen öffentlichen; `ka` = alle, für mich und bei Schalter `profiles.fc_priv` (Rang-Blatt, aus jederzeit, an erst
  30 Tage nach dem Ausschalten). Formular-Zustand privat `FCP` (sonst `CMS.form.fc`), gemeinsame Felder `fcFieldsHtml`/`fcCheckF`.
- „Neuer Beitrag“ behält seit 05.12.2026 abends einen vorgewählten Chat, solange die Chat-Liste lädt (vorher sprang er auf den ersten Chat).
- Datenschutzerklärung: Absatz „Private Prognosen“ (Text 1:1 von Lenny), `RECHT_STAND` bleibt 5. Dezember 2026.
- Fehlersuche (05.12.2026, Lenny: Reiter „Prognosen“ zeigte nach dem Speichern „Das hat nicht geklappt“): `fc_mine` war `stable`, PostgREST führt
  solche Funktionen schreibgeschützt aus, `_acct()` → `_profile()` schreibt aber. **Funktionen, die `_me`/`_acct`/`_profile` aufrufen, nie `stable`.**
  `D.rpc` (`tests/community/pg.js`) führt stable-Funktionen seitdem ebenso schreibgeschützt aus.
- Tests: `node tests/prognosen-db.js` (Abschnitt 6, rund 4 s) und `node tests/meine-prognosen.js` (Playwright, Handy/iPad/PC, rund 95 s). Nach Änderungen an
  `meine.js`, Prognosen, Galerie oder `ownChart` zusammen mit `tests/prognosen.js` und `tests/galerie.js`.

## Prognosen mit Auswertung und Trefferquote (seit 05.12.2026, Lenny)
**Details und Einrichtung: [docs/community.md](docs/community.md), Abschnitt „Prognosen“. Dafür muss Lenny: schema.sql erneut im SQL Editor ausführen, pg_cron und
pg_net einschalten, Secret `TWELVEDATA_KEY` (Twelve Data) anlegen, Function `prognosen` deployen (Verify JWT aus).** Ohne das: Posten mit Prognose scheitert, sonst nichts.
- Schalter „Als Prognose markieren“ in „Neuer Beitrag“ nur in # Aktien/# Crypto (`FC_CH`, auch Gold+), Rohstoffe „Für Rohstoffe bald“, nur Konten. Symbol, Richtung,
  Ziel, Invalidierung, Frist (1w–2y). Anlegen nur über die Edge Function `prognosen` (Aktion `create`: Kurs abfragen, „steigt: Ziel > Kurs > Invalidierung“ bzw.
  umgekehrt, `forecast_post_create`); danach nichts davon änderbar. **Kursabfragen nur in der Function, der Twelve-Data-Schlüssel nie im Browser.**
- Formular (seit 05.12.2026 abends): aktueller Kurs mit Uhrzeit und Währung nach der Symbolwahl (Aktion `price`, `fcPx`), Währung (`fcCur`) und Prozent zum Kurs
  neben Ziel/Invalidierung, falsches Feld rot mit Satz (`fcFE`), Gesamt-Hinweis mit Kurs (`fcOrderMsg`), Skizze „fällt: Invalidierung ↑ · aktueller Kurs · Ziel ↓“.
  Kasten und Mitteilungen immer mit Währung.
- Kasten `fcBox` im Beitrag und in der Chat-Liste (aus `_post_json.forecast`), Status offen/Ziel erreicht/invalidiert/abgelaufen/unklar/zurückgezogen, „Meinung des
  Verfassers, keine Anlageberatung.“ Namen von Konten sind für alle ein Knopf zum Profil mit Trefferquote (`cmWho(id, name, anon)`; Admin weiter `cmUser`), eigenes
  über das Rang-Blatt (`#rkfc` → `cmGo('fc')`). Quote je Zeitraum kurz/mittel/lang erst ab 5 ausgewerteten (`FC_MIN`). Löschen eines Beitrags mit offener Prognose
  = „zurückgezogen“ (`post_delete`).
- Auswertung: pg_cron `prognosen-auswerten` (alle 15 min, 21–03:45 UTC) → `fc_kick` → Function `run` (je Symbol einmal Tageskerzen, Stundenkerzen nur bei Treffer am
  selben Tag bzw. am Tag des Postens, Limits in `fc_rate`) → `fc_save` → Push (Art `fc`, Schalter „Meine Prognosen ausgewertet“). Neue Kursquelle: Objekt mit der
  Schnittstelle `Kursquelle` in der Function, Eintrag in `QUELLEN`/`MARKT`.
- Community-Regel „Prognosen sind Meinungen. Keine Kauf- oder Verkaufsaufforderungen, keine Versprechen.“ Datenschutzerklärung: Absatz „Prognosen“ im Abschnitt Community (Text 1:1 von Lenny), `RECHT_STAND` 5. Dezember 2026.
- Tests: `node tests/prognosen-db.js` (ohne Browser, rund 2 s; Kursquellen-Attrappe `tests/prognosen/markt.js`) und `node tests/prognosen.js` (Playwright,
  Handy/iPad/PC, rund 55 s). Nach Änderungen an Prognosen, `post_delete`, `_post_json` oder `push_claim` zusammen mit `tests/community.js` und `tests/push-db.js`.

## Ungelesen je Chat, geteilte Charts besser lesbar (seit 04.12.2026 abends, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitte „Geteilte Charts besser lesbar“ und „Zahl neben den Chats = ungelesen“. schema.sql muss dafür erneut im
SQL Editor laufen** (`channel_seen`, `channel_unread`, `channel_seen_set`); ohne das keine Zahlen neben den Chats.
- Zahl neben einem Chat = Beiträge und Gegenzählungen anderer seit dem letzten Besuch dieses Chats (Konten im Konto, Gäste im localStorage); Chat öffnen
  setzt sie auf 0, fett nur mit Ungelesenem; Startseite „x neu“/roter Punkt = Summe (die Startseite fragt dafür zusätzlich `channel_unread` ab).
- Vollbild `zlOpen`: Mausrad = Zeitachse, Strg/Cmd + Mausrad und + / − = Zoom, Ziehen = verschieben, zwei Finger, „Ansicht zurücksetzen“, Streifen „↔ Zeitachse
  ziehen“ (dieselbe Komponente wie in „Eigenen Chart prüfen“: `axStrip`/`axDrag`, Doppeltipp = zurück); Regler „Original
  ausblenden“ (weiße Fläche, nachgezeichnete Kerzen aus `path_data`, `.zlFade`). Ohne Zoom die drei größten Wellengrößen, ohne Überlappung. „Vergrößern“ am Bild im Feed.
- Tests: `node tests/ungelesen.js` (rund 10 s) und `node tests/zaehlung-ansicht.js` (Handy/iPad/PC, rund 30 s); angepasst: `navigation.js`, `konto.js`,
  `rechtliches.js`, `community.js`, `zaehlung-teilen.js`.

## Chart-Galerie, Teilen, Gegenzählungen (seit 04.12.2026, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitt „Chart-Galerie, Teilen und Gegenzählungen“. schema.sql muss dafür erneut im SQL Editor laufen**
(Tabellen `charts`, `post_counts`, Spalten `posts.path_data`, `dm_messages.chart`, privater Bucket `charts`, `chart_*`, `counter_*`, geänderte `post_count_set`
und `dm_send`); Edge Functions unverändert.
- `js/community/galerie.js`: „Speichern“ in „Eigenen Chart prüfen“ (`glSave`, nur Konten, Gäste „Melde dich an, um Charts zu speichern“), Galerie `charts()`
  (aus „Eigenen Chart prüfen“ und dem Rang-Blatt `#rkgal`; höchstens 50, Hinweis ab 45), Öffnen `glOpen` ohne neue Bilderkennung (`glPathOut`/`glPathIn`,
  Zählung über `progn({img, count})`), Teilen als Kopie (Freund: `dm_send` mit `p_chart`, Karte `dmChartHtml`; Beitrag: `cmShareCount` mit `path`),
  „Eigene Zählung erstellen“ / „Gegenzählung posten“ (`glMine`, `GLSRC`, Vorlage `IMG.tmpl` mit Schalter `#chtpl`, `glTpl`), Gegenzählungen als Reiter
  im Beitrag (`cmTabs`, `CMS.ptab`, `counter_set`/`counter_delete`, Melden Typ `counter`). Vollbild `zlOpen` mit Titel und Knopf (`ZLD[id].title/.act`).
- Sichtbarer seit 07.12.2026 (Lenny fand die Knöpfe nicht): nur an Beiträgen mit geteilter Zählung aus „Eigenen Chart prüfen“ (nicht an reinen Bildern, nicht am
  eigenen Beitrag). Im Beitrag Kasten `.glmbox` „Siehst du es anders?“ mit „Gegenzählung posten“ (auch für Gäste, `glMine` bittet um Anmeldung) und „Eigene
  Zählung erstellen“; im Feed Hinweis `.cmgz` „Gegenzählung möglich“.
- Datenschutzerklärung: Absatz „Chart-Galerie“ (Text 1:1 von Lenny) im Abschnitt Community, Abschnitt „Eigenen Chart prüfen“ um die Ausnahme ergänzt,
  `RECHT_STAND` 4. Dezember 2026.
- Tests: `node tests/galerie-db.js` (ohne Browser, rund 2 s) und `node tests/galerie.js` (Playwright, zwei Konten, Handy/iPad/PC, rund 100 s). Nach Änderungen
  an `js/community/`, `schema.sql`, `ocData` oder der Galerie zusammen mit `tests/freunde.js`, `tests/zaehlung-teilen.js` und `tests/community.js` laufen lassen.

## Geteilte Zählungen live, Stapelregel, Fortschritt im Konto, Zurück-Knöpfe (seit 03.12.2026, Lenny)
**Details: [docs/community.md](docs/community.md), Abschnitte „Geteilte Zählungen live“ und „Fortschritt im Konto“. schema.sql muss dafür erneut im SQL Editor
laufen** (`posts.count_data`, `post_count_set`, Tabelle `progress`, `_jmax`, `progress_save`); die Edge Function bleibt unverändert. Ohne das: flaches Bild, Fortschritt nur lokal.
- Teilen aus „Eigenen Chart prüfen“: Bild ohne Labels (`ocRaw`) + Daten (`ocData`, Testzugriff `PGS.data()`), gezeichnet mit `zlSvg` (`js/chart/zaehlung.js`).
  Feed/Beitrag ganz, nur Größe 1; Antippen = Vollbild `zlOpen` mit Zoom/Wischen, Subwellen beim Reinzoomen. Karte `cmCheckCard`, je Zählung eine Zeile
  (`IMG.res.rows` aus `imgVerify`). Alte Beiträge mit flachem Bild ganz (`object-fit:contain`).
- Stapelregel: `labFit(py, up, gaps, lo, hi)` (`js/chart/zeichnen.js`) = `labStack` und den ganzen Stapel ins Bild schieben (Reihenfolge bleibt). Genutzt von
  `progn` (`put`, kein Seitenwechsel und kein Einzel-Klemmen mehr), `drawS` und `zlSvg`. Hoch: größte Welle oben außen, Tief: unten außen.
- Fortschritt (`js/community/fortschritt.js`): Konten gleichen `.progress`, `.ranks`, `.daily`, `.rankNew`, `.quiz` mit `progress_save` ab (je Wert der höhere
  Stand); die Speicherfunktionen in `js/speicher.js`/`quiz.js` rufen `fsSoon`. Datenschutzerklärung Abschnitt 4 und Community ergänzt, `RECHT_STAND` 3. Dezember 2026.
- Zurück: Seiten mit eigener Zurück-Pille (Klasse `.bk`) blenden `#back` aus (`backSync`); höchstens „← Hauptmenü“ + ein „← <Ziel>“.
- Tests: `node tests/zaehlung-teilen.js` (Playwright, Handy/iPad/PC, rund 40 s; Teilen, Live-Darstellung, Vollbild, Stapel aus drei Größen an Hoch und Tief,
  Rückfall) und `node tests/fortschritt.js` (Playwright, zwei Geräte, rund 35 s). Gemeinsame Attrappe `tests/community/browser.js`.

## Push-Mitteilungen und installierbare Web-App (seit 02.12.2026, Lenny)
**Details, Einrichtung in Supabase (pg_net, Secrets VAPID_PRIVATE_KEY/VAPID_PUBLIC_KEY, Function `push-senden` ohne JWT-Prüfung), iPhone-Checkliste: [docs/community.md](docs/community.md), Abschnitt „Push-Mitteilungen“.**
- Nur Konten. Bei neuer Privatnachricht, Freundschaftsanfrage, angenommener Anfrage, Kommentar unter eigenem Beitrag: Trigger → `push_queue` → pg_net → Edge Function
  `push-senden` (holt nach 4 s ab, fasst zusammen, prüft Schalter/gelesen/„Chat offen“, verschlüsselt, 404/410 löscht das Abo). Antippen öffnet `?community=1&dm=…` usw.
- **Service Worker `sw.js` nur für Push und Antippen, nie fetch/caches** (sonst sehen Nutzer nach Updates alte Versionen; `tests/push.js` prüft das). Wird beim Laden
  registriert (`pushReg`, nur eigener Server).
- Erlaubnis nie beim Laden: Hinweis „Mitteilungen bei neuen Nachrichten?“ erst beim Öffnen eines Privatchats bzw. nach einer gesendeten Anfrage (`pushAskShow`), Abfrage
  des Browsers erst bei „Ja“. iPhone ohne Home-Bildschirm: Anleitung statt Abfrage. Konto-Bereich im Rang-Blatt: Schalter Privatnachrichten · Freundschaftsanfragen ·
  Antworten auf meine Beiträge, „Alle Mitteilungen aus“, „Als App installieren“ (Anleitung je Gerät, Installieren-Knopf des Browsers über `beforeinstallprompt`).
- Privater VAPID-Schlüssel nur als Secret in Supabase (Datei bei Lenny: `C:UsersAnwenderwave-checker-vapid-privat.txt`), öffentlicher als `PUSH_KEY`.
- Datenschutzerklärung Abschnitt 8 „Push-Mitteilungen“ (Text 1:1 von Lenny); die Nummern danach sind aufgerückt (`tests/rechtliches.js` angepasst).
- Tests: `node tests/push-db.js` (ohne Browser, rund 2 s) und `node tests/push.js` (Playwright, Android-Chrome/PC/iPhone-Attrappe, rund 40 s). Nach Änderungen an
  `js/community/`, `sw.js`, `schema.sql` oder der Function laufen lassen, zusammen mit `tests/freunde.js` und `tests/konto.js`.

## Freunde und Privatchats (seit 01.12.2026, Lenny; Vorlage „Freunde“ auf dem Design-Canvas)
**Details, Einrichtung in Supabase und Tests: [docs/community.md](docs/community.md), Abschnitt „Freunde und Privatchats“.**
- Nur Konten. @Name (`profiles.handle`, 3–20 Zeichen A–Z a–z 0–9 _, eindeutig ohne Groß/klein) wird nach der Anmeldung einmal abgefragt (`dmHandle`,
  danach zurück zur vorigen Ansicht), änderbar im Konto-Blatt höchstens alle 30 Tage. Konten ohne Anzeigenamen bekommen ihn auch als Namen.
- Freunde-Symbol `.cmfrb` (zwei Personen, seit 02.12.2026; vorher Sprechblase) oben in der Community (in `cmMeBtn`) mit Zähler (`CMS.badge`, Anfragen + Ungelesenes) → `dmFriends` (Chats · Anfragen · Suchen).
  Person+ (`dmPa`) im Beitrag neben Namen von Konten (nicht beim eigenen). Chat `dmChat` als eigene Ansicht `.cmdm` ohne Kopfzeile und Tab-Leiste.
- Echtzeit: `dmLive` abonniert `dm_messages` und `friend_requests` (Supabase Realtime, RLS). Neue Nachrichten werden angehängt (`dmAppend`), nicht neu gezeichnet.
- Anhänge im privaten Bucket `dm` (`<Chat>/<Absender>/<Datei>`, 5 MB, Bild/PDF), signierte Links (`dmSign`). Löschjob `dateien-aufraeumen` täglich über
  `.github/workflows/supabase-ping.yml`. Admin sieht nur gemeldete Chats (`admin_dm_reports`). Keine Ende-zu-Ende-Verschlüsselung (bewusst).
- Tests: `node tests/freunde-db.js` (ohne Browser) und `node tests/freunde.js` (Playwright, Handy/iPad/PC, zwei Browser, rund 70 s). Nach Änderungen an
  `js/community/` oder `schema.sql` zusammen mit den Community-Tests laufen lassen.
- Fehlersuche (02.12.2026, Lenny: „@Fricke_Jr“ speichern meldete nur „Das hat nicht geklappt“): Ursache war, dass `schema.sql` mit dem Abschnitt
  „Freunde und Privatchats“ in Supabase noch nicht ausgeführt war (`handle_check`/`handle_set` und `profiles.handle` fehlten, PGRST202). Seitdem schreibt
  `cmRpc` jeden Fehler als `console.warn('[Community] <Funktion>:', Code, Text)` in die Konsole (warn, weil Regel-Fehler wie Limits erwartet sind und
  die Tests Konsolen-Fehler zählen); `cmMissing` erkennt fehlende Funktionen/Spalten → „Diese Funktion ist auf dem Server noch nicht eingerichtet“.
  @Name-Bildschirm: „✕ Name schon vergeben“, „✕ Ungültige Zeichen …“, „✕ Zu kurz …“, „✕ Verbindung fehlgeschlagen …“ (`DMHST`, `dmHdLocal`, `dmHdErrSt`).
  Die @Name-Zeile im Konto-Blatt erscheint nur, wenn die Datenbank das Feld kennt. Schnell prüfen, ob die Funktionen live sind: POST auf
  `/rest/v1/rpc/handle_check` mit dem Publishable Key (PGRST202 = schema.sql fehlt).

## Konto, Sperren, Inhaltsverzeichnis (seit 02.12.2026, Lenny)
- **Rang-Symbol = Konto:** angemeldet Medaille + @Name + „Lv 54“, Gäste Medaille + „Lv 54“ (`rkBtn`). Das Konto kommt aus `waveChecker.commMe`
  (`cmMeSave` nach jedem `cmLoadMe`, gelöscht bei Gast/Abmelden/Konto löschen); die Kopfzeile lädt dafür nichts von Supabase. `rkBtn` läuft schon beim
  Laden (`js/ui/bausteine.js`): dort nichts aus späteren Dateien benutzen (`rkAcct` liest den Speicher selbst). Handy: @Name und Level übereinander,
  angemeldet vom Logo nur das Symbol (Kopfzeile einzeilig). Rang-Blatt darunter „Konto“ (`rkAcctHtml`): @Name ändern (`cmGo('handle')`, 30-Tage-Regel,
  Knopf bis dahin gesperrt), E-Mail, Abmelden (`cmLogout`), Konto löschen (`cmAcctDelete`, Rückfrage, `account_delete` in schema.sql); Gäste „Anmelden“
  (`cmGo('login')` = Community mit Anmelde-Blatt). Der Namens-Knopf `.cmme` in der Community ist weg, „Als Gast · Anmelden“ gibt es nicht mehr.
- **Gesperrte Nutzer:** Moderation mit Reitern „Meldungen · Gesperrt“ (`CMS.admTab`, `cmBannedHtml`, `admin_banned`), Sperren über das Blatt mit Grund
  (`cmBan` → Blatt `ban` → `cmBanDo`, `admin_ban(p_user, p_ban, p_reason)`), Entsperren mit `confirm`. Profil-Blatt `cmUser` (`admin_user`): Namen sind nur
  für den Admin Knöpfe (`cmWho`), Verlauf aus `ban_log` („Gesperrt seit …“, „Früher gesperrt (… bis …)“). **schema.sql muss dafür erneut im SQL Editor
  laufen** (neue Tabelle `ban_log`, `admin_ban` mit drittem Parameter, `admin_banned`, `admin_user`, `_last_name`, `account_delete`).
- **Inhaltsverzeichnis im Regelwerk:** `mdToHtml` baut es aus den `##`-Überschriften und Unterkapiteln (Zeile nur aus `**fett**`, davor/danach Leerzeile
  oder Block; ids `lk-3-2`), eingefügt nach dem ersten Kapitel, „↑ Inhalt“ (`.lup`) am Ende jedes Kapitels danach. `learnGo` scrollt sanft und
  führt bis zu viermal nach, weil Bilder (lazy) beim Vorbeiscrollen den Text verschieben; Tipp/Wischen/Mausrad bricht ab.
- Lernversion: Tabelle „Alle Muster auf einen Blick“, Dreifache Form → „Welle 2 und 4, Welle B von Flats“ (die KI-Fassung des Regelwerks unverändert).
- Tests: `node tests/konto.js` (Playwright, Handy/iPad/PC, rund 50 s, Supabase-Attrappe wie `tests/community.js`), `node tests/inhalt.js` (Playwright,
  Handy/iPad/PC, rund 60 s: Lage, alle Kapitel und Unterkapitel, sanfte Sprünge mit echten Tipps, Ziel unter der Kapitelleiste, „↑ Inhalt“, Tabelle),
  `node tests/community-db.js` (Sperr-Verlauf, Liste, Konto löschen).

## „← Zurück“ in der Kopfzeile (seit 02.12.2026, Lenny)
- Seit 05.12.2026 (Lenny) heißt `#back` mit Ziel Spielmodi-Ordner „← Spielmodi“ (`backSync`); die Pillen „← Spielmodi“ unten in `pick`, `recognize`,
  `pathBlitz` sind entfallen, dort steht stattdessen „So geht's“ (siehe „Kurz-Tutorials“). `tests/zurueck.js` und `tests/navigation.js` prüfen das.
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
  Platin 55, wie die Community), „Lv 51“ (seit 02.12.2026 angemeldet mit @Name, ohne Rangname; siehe „Konto und Sperren“), rotes Abzeichen für neue Aufstiege. Rang-Blatt `rankSheet`: Rang, Balken bis zum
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

## Rechtliches und Datensparsamkeit (seit 30.11.2026, Lenny)
- Seiten Impressum, Datenschutzerklärung, Community-Regeln: Texte in `RECHT` (bis 07.12.2026 1:1 von Lenny; seitdem darf Claude neue Absätze für neue Funktionen selbst schreiben und direkt eintragen, Lenny am 07.12.2026) (`js/ui/rechtliches.js`), nur dort ändern; `RECHT_STAND`
  („Stand“ der Datenschutzerklärung) beim Veröffentlichen einer Textänderung anpassen. `recht(k)` merkt die Ansicht (wie `peek`), „← Zurück“
  (`rechtBack`) setzt sie samt Scrollposition wieder ein (Lernbereich: Kapitelleiste, Community: neu zeichnen, falls inzwischen geladen).
  Direkt: `#impressum`, `#datenschutz`, `#community-regeln`.
- Links: Startseite und Spielmodi-Ordner `startFuss()` (Impressum · Datenschutz · Feedback, seit 30.11.2026), Fußbereich `rechtFuss()` im Lernbereich und in der Chat-Liste (mit Community-Regeln, solange `CM_ON`);
  Anmelde-Blatt „Mit der Anmeldung akzeptierst du die Community-Regeln und die Datenschutzerklärung.“, unter „Chart teilen“ und „Kommentieren“ (`CM_RL`).
- Abschnitt „Feedback-Formular“ (Tally) nur mit `APP_CFG.feedback` (`js/konfig.js`); die Nummern danach rücken sonst auf. Beim Aktivieren von Tally auf `true`.
- Beim Laden nur der eigene Server (Ausnahme seit 30.11.2026: „Neu in der Community“ auf der Startseite, siehe oben; in der Datenschutzerklärung im Abschnitt Community erwähnt; seit 05.12.2026 nachts außerdem die Nutzungsstatistik: supabase-js vom eigenen Server, stat_ping und Presence, nicht auf localhost): Schriften aus `fonts/` (DM Sans 400/500/700, Bricolage Grotesque 600/700/800, nur Latin; neue Schnitte als woff2
  dazulegen und in `@font-face` eintragen), kein Google Fonts, kein CDN. supabase-js liegt im Projekt; Supabase und Turnstile erst in der Community,
  Turnstile sogar erst beim Gast-Schreiben (`cmCaptcha`). Keine Analyse- oder Tracking-Tools einbauen; jeder neue externe Dienst gehört in die
  Datenschutzerklärung.
- Test: `node tests/rechtliches.js` (Playwright, Handy/PC, rund 10 s): Links und Zurück überall, Texte, Nummern mit/ohne Feedback, Netzwerk ohne
  fremde Hosts, Schriften lokal, Turnstile nur beim Gast-Schreiben. Nach Änderungen an Seiten, Fußbereich, Schriften oder externen Skripten laufen lassen.

## Feedback (Tally, seit 30.11.2026, Lenny)
- Knopf „Feedback“ (`#fbk`, Sprechblase) in der Kopfzeile, also auf jedem Bildschirm, nie über Chart oder Leiste. Öffnet ein Fenster mit dem
  Tally-Formular `7XxG1A` als iframe `tally.so/embed/7XxG1A?…` (erst beim Tipp geladen, kein Tally-Skript), am Handy (unter 700 px) Vollbild. Schließen:
  Knopf, Esc (Tasten erreichen die App nicht), Tipp daneben; danach gleiche Stelle, Bildschirm und Spielstand unverändert (nichts wird neu aufgebaut).
- Hidden fields als Adressparameter: `modus` (Modus + Schwierigkeit bzw. Startseite, Lernbereich, Community …), `chart` (Muster, Richtung, Zeiteinheit,
  Tag bzw. Frage, Seed, Punkte als Text, `Code: …`), `geraet` (Handy/Tablet/PC, Fensterbreite, Bildschirm, Browser mit Hauptversion, System),
  `version` (Zeitpunkt der Veröffentlichung aus `document.lastModified`, d. h. Last-Modified von index.html bei Vercel). Nicht mitgeschickt:
  Freitext aus „Fehler finden“, Bilder aus „Eigenen Chart prüfen“, IDs, Spitzname, voller User-Agent. Schalter `APP_CFG.feedback` = true (Datenschutz).
- Zufall mit Startwert: `Math.random` ist für die ganze App `FBRND` (mulberry32). Jeder Spielbildschirm ruft ganz am Anfang, bevor gelost wird,
  `fbRound(modus, args)` (neuer Seed je Runde) und nach dem Aufbau `fbReg({k, get, set, txt})` (Muster, Punkte lesen/setzen/als Text).
  Neuer Modus: beides ergänzen, in `fbLoad` einen Fall dazu. Tagesaufgabe und Quiz losen nicht selbst (Tag bzw. Frage genügt).
- **Entwickler-Adresse `?chart=<Code>`** (Code aus dem Feld `chart` hinter „Code: “, base64url von JSON {m, a, s, p}): z. B.
  `https://elliott-wellen-checker.vercel.app/?chart=eyJ2Ijox…` (lokal ebenso) baut dieselbe Runde mit denselben Punkten nach: gleicher Seed, gleiches
  Muster, gleiche Zeiteinheit, gesetzte Punkte bzw. gewählte Welle/Zählweise. Blitz öffnet den Chart in „Muster erkennen“ (zum Ansehen), Tagesaufgabe
  den Chart des Tages in „Muster erkennen – Schwer“ (ohne den Spielstand der Tagesaufgabe zu ändern), Quiz die Frage. „Eigenen Chart prüfen“ ist nicht
  nachbaubar (Bild bleibt beim Spieler, nur die Punkte stehen als Text im Feld). Übungsrunden im Tutorial sind markiert (eigener fester Zufall).
  Die Bildschirmgröße ändert nur die Ansicht, nicht den Chart (der Generator hängt nicht vom Bildschirm ab).
- Test: `node tests/feedback.js` (Playwright, Handy/PC, rund 70 s; Tally durch eine Attrappe ersetzt): Knopf in allen Bildschirmen, nichts verdeckt,
  Fenster (Handy Vollbild), Hidden fields, nichts Persönliches, Tally erst nach dem Tipp, Schließen auf drei Arten ohne Änderung, `?chart=` für
  count, recog-schwer, daily, sub, find, find-schwer, blitz, progn Leicht/Schwer (Chart und Punkte gleich). `ECHT=1` schickt zusätzlich einen
  echten Testeintrag an Tally (`ECHT_URL` = andere Adresse, z. B. die veröffentlichte Seite). Nach Änderungen an Modi, Generatoren oder der Kopfzeile laufen lassen.

## Community (Chats, seit 30.11.2026, freigeschaltet am 30.11.2026)
**Übersicht zum Weiterarbeiten (Aufbau, Rechte, Einrichtung in Supabase, E-Mail-Versand, Turnstile, Freischalten, Tests): [docs/community.md](docs/community.md).**
- **Freigeschaltet am 30.11.2026** (Lenny, nach Prüfung: Turnstile live, Admin bestätigt, Keep-alive aktiv, Melden/Ausblenden). Schalter
  `APP_CFG.community` in `js/konfig.js` (`CM_ON`; false = Insel, Reiter, Teilen-Knopf und Link „Community-Regeln“ wieder weg). Seit der neuen Startseite
  (30.11.2026): Insel unten rechts am PC/iPad, Reiter „Community“ in der Tab-Leiste am Handy, Schritt im Wegführer, `pathMark('community')`.
  `?community=1` öffnet die Community weiter direkt (`CM_DIRECT`, Ziel des Anmelde-Links aus der E-Mail). Kein Tutorial „So geht's“.
- Backend Supabase (Frankfurt), Publishable Key in `CM_CFG`; ein Secret Key steht nirgends im Code. supabase-js (`js/community/supabase-js.js`, vom eigenen Server) lädt erst beim Öffnen der Community.
- RLS überall an, nur Lese-Regeln; geschrieben wird ausschließlich über die Funktionen in `supabase/schema.sql` (prüfen Anmeldung, Sperre, Rang,
  Limits, Links). Neue Regeln dort, nicht nur im Browser. `schema.sql` ist mehrfach ausführbar; Änderungen erneut im SQL Editor ausführen lassen.
- Gäste = anonyme Supabase-Anmeldung (Geräte-ID), Konten = E-Mail-Link. Rang aus dem App-Level (Bronze 5, Silber 20, Gold 35, Platin 55),
  Upranken bis zum eigenen Rang, Gold+ = `min_rank` 3. Admin = `profiles.is_admin` (nur per SQL).
- Turnstile (seit 01.12.2026): Gäste schreiben nur über die Edge Function `supabase/functions/gast-schreiben/index.ts` (prüft das Token mit dem
  Secret `TURNSTILE_SECRET`, dann `guest_post_create`/`guest_comment_create` als Service-Rolle); direkt kommt `need_captcha`. Konten ohne Token.
  Änderungen an der Funktion muss Lenny im Supabase-Dashboard neu deployen.
- Tests: `node tests/community-db.js` (PGlite, ohne Browser) und `node tests/community.js` (Playwright, Handy/iPad/PC; Supabase-Attrappe auf
  derselben PGlite-Datenbank). Brauchen `npm i @electric-sql/pglite` im `NODE_PATH`. Nach Änderungen an `schema.sql` oder `js/community/` laufen lassen.
- Beitrag verfassen (seit 01.12.2026, Lenny, Vorbild X/Discord; Gestaltung DESIGN.md): `cmCreateHtml` ist eine eigene Ansicht `.cmcw` ohne Kopfzeile
  (CSS `main:has(.cmcw) header`) und ohne Tab-Leiste (`tabSync`). Art des Beitrags folgt aus dem Anhang (`CMS.form.kind` 'text'/'image'/'count'),
  Chat-Auswahl `CMS.chpick`, Abbrechen mit Eingaben über das Blatt `discard` (`cmCancel`, `cmDirty`, `cmDiscard`), Handy folgt dem `visualViewport`
  (`cmVV`). Eingaben landen sofort in `CMS.form` (oninput). Test nur dieses Teils: `TEIL=verfassen node tests/community.js` (rund 50 s):
  Leiste, Posten erst mit Titel, Chat vorgewählt und wechseln (Gold+ gesperrt), Text-, Bild- und Zählungsbeitrag, Anhang entfernen,
  Abbrechen mit/ohne Rückfrage, Handy/iPad mit halbem sichtbarem Bereich (Tastatur), Layout Handy/PC, Kontrast hell/dunkel.

## Spielen ohne Scrollen am Handy (seit 17.12.2026, Lenny; Screenshots Marathon/„Muster erkennen – Schwer“)
Gilt für alle Spielmodi, auch Marathon, Tagesaufgabe und „Gezielt üben“. Gestaltung: DESIGN.md „Spielen ohne Scrollen am Handy“. Alles zentral in `js/ui/bausteine.js`.
- **Schritt-Fokus:** Das aktuelle Aktionsfeld trägt `stepAt(m, schritt)` (Attribute `data-stp`/`data-sr`, `m` = Rundenobjekt). Nach jedem Neuaufbau von `#view`
  (MutationObserver → `stepSoon` → `stepSync`) scrollt `stepFocus(el)` sanft, sobald sich Runde oder Schritt ändern bzw. eine nicht leere Rückmeldung `#fb`
  erscheint: Feld und `#view .chart` zusammen über die feste Leiste (`stepBottom`: `.dock`, `#ewmbar`, `#tabs`). Nicht gegen den Nutzer (`STEP.u` = letztes
  eigenes Scrollen per Finger/Mausrad/Taste, `STEPU` 2,5 s; Klick setzt zurück), nicht im Tutorial, reduzierte Bewegung springt. Knöpfe „Welle wählen ↓“ usw.
  rufen `stepGo(sel)` (immer, mit kurzem `.ffping`). Beim Ergebnis entfernt `stepTrim` die Abstandshalter `.kvsp` am Ende (leerer Platz darunter).
  **Neuer Modus bzw. neuer Schritt: das Feld mit `stepAt` markieren, keine eigenen scrollIntoView.**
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

## Arbeitsweise
- **Einführung (feste Regel, seit 19.12.2026, Lenny):** Jedes neue große Feature bekommt einen kurzen Schritt in der Einführung (DE und EN).
  Schritt in `GUIDE` (`js/ui/wegfuehrer.js`, Ziel per `data-g` bzw. Selektor, `cm` = nur mit Community, `alt` = Ersatzziel), Text in lang/de.json und lang/en.json,
  Erwartung in `WANT` in `tests/einfuehrung.js`. Stand 19.12.2026, zehn Schritte: EW-Marathon, Tagesaufgabe, Meine Charts & Prognosen, Lernen, Spielmodi, Community,
  Freunde & Chats, Rang/Konto, Meine Ränge mit Krone, Gezielt üben (zeigt auf „Heute fällig“, sonst aufs Rang-Symbol). Schritte ohne sichtbares Ziel fallen beim Start weg.
  Test: `node tests/einfuehrung.js` (Playwright, Handy 390/PC × Deutsch/Englisch, erster Besuch und „Einführung erneut ansehen“, rund 1 min).
- **Zweisprachigkeit (feste Regel, seit 09.12.2026, Lenny):** Jede Änderung an sichtbaren Texten (neu, geändert, gelöscht) wird immer gleichzeitig in
  lang/de.json und lang/en.json gemacht, ebenso in den englischen Lerninhalten und Schlüsselwortlisten. Englische Fachbegriffe nach docs/glossar-de-en.md.
  Vor jedem Commit prüfen, dass kein Schlüssel nur in einer Sprache existiert: `node tests/sprache-schluessel.js` (ohne Browser, unter 1 s; prüft lang/,
  Tutorials, Quiz, Sprungziele, `einfach`/`anders` in fehler-schluesselwoerter.json, Platzhalter `{0}`). Läuft bei jedem Testlauf mit (`tests/typ.js`,
  `tests/community/pg.js` melden Befunde als Warnung).
- Texte in der App auf Deutsch, Anrede „du“. Kommentare im Code ebenfalls Deutsch, mit Datum und „Lenny“ bei Umbauten.
- Testen mit Playwright (Chromium ist vorinstalliert), immer auf Handy (iPhone), iPad (Touch) und PC (Maus).
  `PGS` (globale Variable) gibt Testzugriff auf die laufende Runde von „Wie geht es weiter?“:
  `PGS.R` (Kursdaten), `PGS.FR()` (Schwer-Zustand), `PGS.levels()` (Wellengröße je Zählung), `PGS.fadd(z,i,t,p,c)`,
  `PGS.show(t,p)`, `PGS.setTf(h)`, `PGS.X/Y` (Bildschirmkoordinaten), `PGS.lbx()` (Flächen der Labels im Schwer-Modus).
- Touch-Test Schwer (seit 14.11.2026): `node tests/schwer-touch.js [Runden]` (Playwright; `PWCH=chrome` bzw. `msedge` für einen
  installierten Browser). Echte Tipps auf Handy, iPad und PC: Reihenfolge der Labels in allen fünf Zählweisen (auch auf bestehenden
  Pivots, bei verschobener Seite und mit Tipp auf einen späteren Knopf der Label-Leiste), gemeinsame Pivots (Auswahl, Tipp auf
  Label, Ziehen nur des gewählten Labels) und die Regel „Unterteilung am Ende der Welle darüber muss vollständig sein“.
  Vor jedem Veröffentlichen von Änderungen an Schwer laufen lassen. Hinweis für Tests: Nach einem synthetischen Wisch mit Schwung
  verschluckt der Test-Browser den nächsten Tipp (Finger vor dem Loslassen ruhen lassen); der Click eines Touch-Tipps kommt verzögert.
  Seit 27.11.2026 holt der Test vor jedem Tipp auf ein Label dieses Label ins Bild: `at()` hält nur den Punkt sichtbar, das äußere Label eines
  Stapels lag nach dem zufälligen Scrollen manchmal über dem Bildrand, der Tipp wurde still übersprungen und das Ziehen griff die noch gewählte
  kleine Welle (Fehlalarm „Ziehen der großen Welle hat das Label der kleineren mitbewegt“, kein Fehler der App).
- Seit 18.11.2026 braucht das installierte Edge (Version 157) Playwright ab 1.65; ältere Versionen starten es nicht mehr.
- Testumfang nach Größe der Änderung (Regel von Lenny, seit 24.11.2026):
  · Klein (Text, Design, eine Funktion in einem Modus): nur gezielte Tests für das Geänderte plus ein kurzer Rauchtest, dass die App startet.
  · Mittel (Bedienung, Zieh-/Tipp-Logik, ein Modus umgebaut): gezielte Tests plus die bestehenden Tests dieses Modus.
  · Groß (Generator, Regel-Checker, mehrere Modi): voller Testlauf mit vielen Runden.
  Lange Dauertests (tausende Runden) nur bei großen Änderungen oder wenn Lenny es ausdrücklich verlangt. Steht im Auftrag ein größerer
  Testumfang, gilt dieser. Die Hinweise „immer auf Handy, iPad und PC“ und „nach Änderungen an … laufen lassen“ in dieser Datei gelten
  innerhalb dieses Umfangs. Am Ende kurz sagen, welche Tests gelaufen sind und wie lange sie gedauert haben.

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

## Kurz-Tutorials „So geht's“ (seit 18.11.2026)
- Je Spielbildschirm und Vorstufe ein Knopf „So geht's“ (oben rechts, `.tutbtn`), startet nie von selbst. Beim ersten Besuch eines Modus pulsiert er
  einmal (`localStorage` `waveChecker.tutSeen`). Elf Tutorials: `count`, `find`, `find-schwer`, `recog`, `recog-schwer`, `daily`, `sub`,
  `blitz`, `progn`, `progn-schwer`, `quiz` (Schlüssel je nach Schwierigkeit). Gestaltung: DESIGN.md, Abschnitt „Tutorial“.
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
- Neuer Modus: `tutCtx` im Spielbildschirm aufrufen, Eintrag in `TUTDEF` und in `tutorials.json`, Öffner in `tests/tutorial.js` (`OPEN`, Vorstufe
  `PRE`); in der Vorstufe `tutPre`, Einstellung mit `tutSet`, Fall in `tutNorm`/`TUTMODE`, „Nächster Chart“ über `tutNext`.
- Test: `node tests/tutorial.js [Durchläufe]` (Playwright, Handy 390 × 664/iPad/PC, `NUR=Gerät`, rund 4,5 min): Knopf und Puls in Vorstufe und
  Spielbildschirm, jedes Tutorial ab der Vorstufe bis zum Ende mit echten Tipps an die Stelle der Hand, alle Pflichtschritte, Blase im Bild und weder
  über ihrem Element noch über dem Tipp-Punkt, danach offene Runde mit Punkten bzw. normale Runde mit der zuletzt gewählten Einstellung, Spielstand
  unverändert, Überspringen zurück in die Vorstufe, Neustart, Weiterzählen in „Wie geht es weiter?“, Datei-Prüfung (zwei Sätze, keine Regel-IDs).
  Testzugriff: `TUTS()` (Schritt, Handlung, Hand-Punkt), `TUTLAST`, `TUTCONT`. Nach Änderungen an Tutorials, an `tutorials.json` oder an
  Bedienelementen eines Modus laufen lassen.

## „Eigenen Chart prüfen“: kurzes Ergebnis, Teil-Zählungen, Teilen mit Kurzfassung (seit 20.12.2026, Lenny)
**Details: [docs/eigener-chart.md](docs/eigener-chart.md), Abschnitt „Kurzes Ergebnis, Teil-Zählungen, Teilen“; Gestaltung DESIGN.md „Eigenen Chart prüfen“.**
- Anlass: fremde Zählungen auf X prüfen, das Ergebnis war zu lang (z. B. Gold mit Double Zigzag: 7 Zeilen „verletzt keine harte Regel“, 10 Faustregeln, lange Linientexte).
- Oben Zusammenfassung („✓ Keine Regel verletzt · 2 Warnsignale“), darunter nur Regelverstöße und Warnsignale mit Nummer und eigener Farbe (`OCFB`/`OCFW`), gleiche Nummer
  im Chart (`ocBadges`), Tipp Liste ↔ Chart (`ocFocus`, `ocHit`); Faustregeln, geprüfte Muster und „Nicht prüfbar ohne Welle …“ eingeklappt; Grenzlinien dünn ohne Text,
  je Wellengröße (`m.lv`). Teil-Zählungen (`S.o`, `frPv`, `frRule`, `pgRuleIdx`; **neue Regel mit Hilfsgrößen statt `u[i]`: Feld `ix` mit den gelesenen Punkten**).
  „Teilen“ = Bild + Kurzfassung (`ocShareText`, `ocCopy`). Vorschauen als Ganzes verkleinert (`zlFill`), Galerie-Titel aus der größten Zählung (`glTitle`).
- Test: `node tests/ergebnis-kurz.js`; angepasst: `tests/subwellen.js`, `tests/unterteilung-muster.js`, `tests/unterteilung-richtung.js`.
- **Seit 20.12.2026 (Lenny; Details docs/eigener-chart.md „Markierungen, unsichere Subwellen-Erkennung, Leiste, Wischen“):** Markierungen als Fähnchen „!1“ in einer Reihe
  oben mit gestrichelter Linie zur Welle (`ocBadges`, auch im Bild). Subwellen-Erkennung: ZigZag nie innerhalb einer Kerze (`ocCix`), unruhige Wellen zusätzlich
  geglättet (`ocSmooth`, `ocNoise`); unsicher (`OCNZ`) = neutraler Hinweis „Teilstruktur von Welle 3 nicht sicher erkennbar. Zum Prüfen nachzeichnen?“ mit Knopf,
  nicht im Bild, in der Kurzfassung oder der Zahl der Warnsignale. Leiste: „Speichern ▾“ · „Teilen ▾“ · „Zählung ändern“ (`ocDock`, Einträge mit den alten ids in
  `.ocpop`; **Tests tippen erst den Auswahl-Knopf**), „Neues Bild“ nur ungespeichert unter dem Ergebnis. Wischen am Ende des Charts scrollt die Seite weiter
  (`ocPage`, `ocFling`). Test: `node tests/ergebnis-markierung.js` (Gold-Nachbau `tests/faelle/gold-ews.js`); angepasst: `galerie.js`, `meine-prognosen.js`,
  `zaehlung-teilen.js`, `eigener-chart.js`, `subwellen.js`, `ergebnis-kurz.js`.
- **Teilen am PC (20.12.2026, Lenny):** System-Teilen nur auf Touch-Geräten mit Datei-Teilen (`ocSys`); sonst „Bild kopieren“ (ClipboardItem image/png, Meldung mit
  „Text kopieren“), „Text kopieren“, „Bild herunterladen“, „In Community teilen“; Bild kopieren nicht erlaubt → Herunterladen mit Hinweis. Details docs/eigener-chart.md.
- **Als Bild teilen überall (23.12.2026, Lenny; Details docs/eigener-chart.md „Als Bild teilen aus Galerie und Chat“; kein schema.sql, keine Function):** Teilen-Blatt in „Meine Charts“
  („Als Bild“: PC Bild kopieren · Text kopieren · Bild herunterladen, Handy Bild teilen · Bild herunterladen), Chat-Karte (`.dmimgb`) und Vollbild (`.zlvimg`, auch bei Beiträgen).
  Ein Export: `ocPng`. Gespeicherte Zählungen zeichnet `progn({img, count, still:true})` über `prognStill` außerhalb der Seite (prüft nur, wenn `count.res` gespeichert ist; ohne Lernstand,
  Statistik, Pfad). **Neuer Nebeneffekt in `progn` bzw. `imgVerify` (Zählen, Speichern, globale Listener) → bei `ST` auslassen.** Ungeprüft: nur „Elliott-Wellen-Zählung, noch nicht geprüft“.
  PNG höchstens 2400 px und 3 MB. Karte und Vollbild sind SVG: Rechtsklick „Bild kopieren“ kopiert dort in Chrome nichts. Test: `node tests/bild-kopieren.js` (Handy/PC, rund 25 s;
  Aufbau `tests/community/charts.js`).

## „Eigenen Chart prüfen“ (seit 20.11.2026, Funktionen `ownChart`, `ocCrop`, `progn({img})`)
Kein Spielmodus: keine Punkte, keine Serie, keine Ränge, kein Tutorial. Ohne KI und ohne Server, Grundlage nur das Regelwerk.
**Übersicht zum Weiterarbeiten (Ablauf, Erkennung, probierte Ansätze, Testbilder, offene Probleme): [docs/eigener-chart.md](docs/eigener-chart.md).**
- Seit 30.11.2026 Aushängeschild der Startseite: am PC/iPad dunkle Insel unten links, am Handy große Karte mit Mini-Vorschau; Schritt im Wegführer. Hinweistext `OCNOTE` („prüft deine Zählung nach dem Regelwerk … keine Kursprognose oder Anlageempfehlung“)
  auf Hochladen, Zählen und Ergebnis.
- Hochladen: Dateifeld bzw. Ziehen (PNG/JPG), Bild bleibt im Browser (Blob-URL, Canvas). Darunter der Tipp „Beste Ergebnisse: In TradingView vorher
  alle Zeichnungen ausblenden (Augen-Symbol links) …“ (`.octip`, seit 25.11.2026). Zuschneiden (`ocCrop`): Rahmen ziehen,
  Ecken/Kanten anpassen, im Rahmen verschieben, „Ganzes Bild“. Ausschnitt höchstens 2000 px lange Seite (`OCMAX`).
  Zuschnitt-Vorschlag (seit 25.11.2026 nach Discord-Feedback, `ocSuggest`): `ocPath` auf einer Kopie (höchstens 1600 px; kleiner werden die
  Achsenziffern zu blass), Rahmen = erkannter Oberflächenrand und Achsen (`IMG.ax`), oben/unten bis 8 % der Kursspanne über bzw. unter dem Kurs
  (Legende, Leisten weg), links/rechts bis zum Kurs. Kurs = größtes zusammenhängendes Stück des Verlaufs (Lücke über 1,5 % der Breite bzw. Sprung über
  10 % der Höhe trennt) plus Stücke ab 3 % der Breite in seiner Höhenspanne; kleine Stücke abseits (Kästchen, Logo) zählen nicht. Der Rahmen ist
  vorgewählt (Text „Der Rahmen ist ein Vorschlag …“), Weiter übernimmt ihn; Kanten anpassen oder neu ziehen (nicht verschieben). Tests klicken vor
  Weiter „Ganzes Bild“, wenn sie fertig zugeschnittene Bilder hochladen.
- Zählen = `progn({img:IMG},'schwer')`: dieselbe Bedienung wie Schwer (Zählweisen, Zeichnen/Auswählen, Unterteilungen, Löschen,
  Zoom). `IMG` = {cv, data, w, h, url, fade, crop:{x,y,f}}. Zeit = Bildspalte, Preis = Pixelhöhe von unten (`h - Zeile - 0,5`),
  immer linear (auch bei log-Charts, ohne Hinweis). Keine Zukunftszone, keine Zeiteinheiten.
  Werkzeuge und Zoom stehen in einem Streifen über dem Bild (`TP` 54 px), damit keine Bildecke verdeckt ist.
  Steuerung (seit 24.11.2026 wie in „Wie geht es weiter?“, dieselben Funktionen `zoomX`/`zoomAt`/`axisDrag`): Mausrad ohne Taste streckt bzw.
  staucht nur die Zeitachse um die Maus (Seite scrollt nicht), Strg/Cmd + Mausrad und + / − zoomen in alle Richtungen. Ziehen verschiebt
  waagerecht und senkrecht (im Bild auch mit einem Finger, die Seite scrollt dann nicht); ein Klick mit Bewegung unter 5 px (Maus; Finger 8 px)
  setzt im Werkzeug Zeichnen einen Punkt, nach dem Verschieben nie. Streifen „↔ Zeitachse ziehen“ unter dem Bild (`BP` 26 px, `.ocax`):
  Ziehen streckt/staucht (Modus `ax`, vor allem für Handy/iPad); ein Tipp dort wirkt seit 25.11.2026 wie ein Tipp in den Chart (Tiefs am unteren
  Bildrand). Knopf „Ansicht zurücksetzen“ (`[data-zr]`, links neben −) und Doppelklick auf die Chartfläche (nicht im Werkzeug Zeichnen, dort setzt
  ein Klick einen Punkt; nicht auf einem Punkt) stellen die Startansicht her.
  Bild fixiert (seit 25.11.2026, `imFit` = W/Bildbreite, `imClamp` in `pic()`, `clampSc`): Die Startansicht füllt die Chartfläche ganz (Höhe nach
  Seitenverhältnis, bei sehr hohen bzw. flachen Bildern leicht gestreckt), dort bewegt Ziehen nichts. Verschieben nur, wo durch Zoom bzw. Strecken
  mehr Bild da ist (nach reinem Strecken nur waagerecht), bis zur Bildkante; die Kanten rutschen nie in die Fläche. Rauszoomen und Stauchen höchstens
  bis zur Startansicht. Bild (`<image>` mit preserveAspectRatio none), Kerzen, Punkte und Labels hängen alle an X/Y, verzerren also gemeinsam.
  Test: `node tests/bild-steuerung.js` (Playwright, Handy/iPad/PC: Mausrad, Strg + Mausrad, Ziehen vs. Klick, Streifen (Ziehen und Tipp), + / −,
  Zurücksetzen, Startansicht fest, Grenzen an allen Kanten, nie leerer Raum, nicht kleiner als die Startansicht, Bild, Kerzen und Punkte deckungsgleich).
  Regler „Bild blasser“ 0–100 % (seit 23.11.2026; weiße Fläche über dem Bild, stufenlos, Anzeige `#ocfv`, `localStorage` `waveChecker.ocFade`).
  Bei 100 % ist die ganze Chartfläche weiß, auch im dunklen Design (Klasse `.ocw` am `#pgc` setzt die Farben des hellen Designs, Kontrast ≥ 4,5:1),
  der Verlauf ist immer zu sehen (Kästchen wird eingeschaltet, auch im Ergebnis und im Export-Bild). Labels mit Hintergrund (`.pglbg`).
  Test: `node tests/bild-blasser.js` (Playwright, Handy/PC, hell/dunkel, 0/50/100 %: Deckkraft, weiße Fläche, Kontrast, Verlauf, Export, Neuladen).
- Prüfen gesperrt: darunter immer der konkrete Grund (`ocWhy`, `#pgwhy`, seit 25.11.2026): Nachzeichnen läuft, noch keine Punkte (mit Hinweis auf das
  Werkzeug Zeichnen, wenn Auswählen aktiv ist), wie viele Labels der großen Zählung fehlen. Ursache der Discord-Meldung „Prüfen geht nicht“: keine Punkte,
  Werkzeug Auswählen aktiv. „Nachzeichnen beenden“ schaltet wieder auf Zeichnen. Nachzeichnen ersetzt nur die gezeichneten Spalten (`man`).
  Hinweis „Viele Zeichnungen im Bild, die Erkennung ist unsicher“ mit Tipp (`.ocq`), wenn `IMG.q.low`: Verlauf in unter 80 % der 6-Spalten-Abschnitte
  oder entfernte Zeichnungen (Linien-, Kästchen- und Zonenpixel) ab `Q_DRAW` = 0,8 % der Bildfläche (`IMG.q` = {cov, draw, low}).
  Test: `node tests/pruefen-nachzeichnen.js` (Playwright, Handy/iPad/PC: Tipp, Vorschlag, Gründe, Nachzeichnen nur dort, danach Zeichnen, Punkte, Prüfen).
- Kerzensuche (seit 25.11.2026, `ocKerzen`, in `ocPath` vor der Strangwahl; nach Discord-Feedback CoreWeave: Treppen entlang von Fibonacci-Boxen):
  Kerzen finden statt „alles, was nicht Hintergrund ist“. Der bisherige Weg (unten) liefert weiter Rahmen, Achsen, Legende, Kästchen und Linien
  (`RMV`: 1 = Linie, 2 = Zonenfläche, 3 = Kästchen/Zonenrahmen) und bleibt Rückfall, wenn keine Kerzen gefunden werden.
  1. Hintergrund je 16-px-Kachel: häufigste Farbe (auf Fotos alle Pixel bis 10 + Rauschen daneben, ab 30 % der Kachel, bis 120 vom Charthintergrund);
     Kachelfarben, die selbst Kerzenfarbe sind (s ab 0,45 vom Charthintergrund bzw. einer helleren Nachbarkachel aus), fallen weg (breite Körper).
     Kandidaten je Pixel: Charthintergrund und die 3 × 3 Kacheln rundherum. So ist die Füllung einer halbtransparenten Box lokaler Hintergrund.
  2. Kerzenfarben aus senkrechten Strichen, gruppiert nach der Richtung vom Charthintergrund aus (Fächer, häufigste zuerst, Winkel bis ~10°),
     Bezug = 90-%-Wert der Entfernung; mindestens 3 % der Striche über 10 von 24 Abschnitten; höchstens zwei, die zweite mit anderer Richtung.
  3. Kerzenpixel: liegt das Pixel (fast) auf einem Hintergrund (bis max(8, 0,4 T) + 1,5 × Rauschen), ist es Hintergrund; sonst Kerze, wenn
     Pixel − Hintergrund = s × (Kerzenfarbe − Charthintergrund) mit s 0,5–1,35 und Rest bis 10 + 10 % + Rauschen (Kerze in der Box: von der
     Füllung aus). Blasse Dochte wachsen senkrecht weiter (s ab 0,25), auch durch Pixel, die die Linienerkennung entfernt hat.
  4. Nur Säulen: dünne waagerechte Stücke (bis 3 px hoch, ab 1,6 × Körperbreite + 3, höchstens 15) und senkrechte Box-Kanten (Säule, die oben und
     unten an so einem Stück endet) fallen weg, ebenso gepunktete Linien (≥ 5 Punkte, gleicher Abstand), Kreis-Labels (Löcher in ≥ 30 % der
     Spalten; verschmolzene Label-Stapel zeilenweise auf Höhe der Löcher), Beschriftung in Kerzenfarbe (Kette ≥ 4 kleiner Formen; Formen im festen
     Abstand sind Kerzen, außer sie haben Löcher wie 0, 4, 6, %) und die oberste/unterste 2 Bildzeilen (angeschnittene Labels).
  5. Liniencharts (eine Hauptfarbe, ≥ 85 % der Spalten, Strich kaum länger als der Anstieg): nur mit gefüllten Zonen über die Farbmaske (ohne
     Schritt 4 waagerecht), sonst der bisherige Weg (Trend- und Fib-Linien in Linienfarbe).
  Strangwahl im Kerzenmodus: Auslassen kostet 2 statt 6, Belohnung bis 30 Pixel Säulenlänge statt 6 (sonst gewann ein Kreis-Label mit Pixeln in
  jeder Spalte gegen die dünnen Dochte); Lücken bis 10 px in einer Säule ohne Hintergrund (Linie kreuzt den Balken) werden überbrückt.
  Danach: dünn besetzte Stellen (±5 Kerzenabstände unter 30 % der mittleren Dichte des Kurses; dünne OHLC-Balken belegen nur ~5 %) fallen weg; Lücken über 1,6 ×
  Kerzenabstand (`KZ.P`, Median der Abstände der Formen) werden bis 14 Kerzen bzw. 5 % der Breite zwischen den Nachbarkerzen linear ergänzt
  (`IMG.ip`) und als unsicher markiert, ebenso Stellen mit konkurrierender Säule weit abseits (`IMG.uns` = Bereiche). `IMG.kz` = Farben,
  Körperbreite, Abstand, `ok`. Anzeige: unsichere Stellen orange im Chart (`ocUns`, `ocUnsR`, nachgezeichnete Spalten zählen nicht), darunter
  „Erkennung zu … % sicher“ (`ocQS`, `ocSure`); `IMG.q.sure`, Hinweis „Erkennung unsicher“ auch ab 12 % unsicherer Spalten.
  Zuschnitt-Vorschlag: oben/unten der 0,3-%-Wert statt des Extrems. Stand 25.11.2026 auf 40 Generatorbildern (Kerzen/OHLC): 96,9–97,2 % der Kerzen
  genau (bisher 92,1 %), Ausschlag-Spalten aller 40 Bilder 435 statt 1539; Liniencharts mit Zonen 0 statt 61/20 Ausschlag-Spalten.
  Weitere Filter: Farbsaum (Kerzenpixel, die in 5 × 5 von mehr als dreimal so vielen kräftigen andersfarbigen Pixeln umgeben sind), Label-Gruppen der
  alten Regel (`lab`), die zu weniger als 50 % aus Kerzenfarbe bestehen; Textzeilen der alten Regel nur im oberen Viertel (Legende).
  `tests/eigener-chart.js 6` am 25.11.2026, alt gegen neu (mit den neuen Zonen-Charts): Verlauf 92,8/93,4/94,6 % → 95,2/95,7/94,0 %,
  Ausschlag-Spalten 30/50/14 → 0/11/8, Einrasten 89,6/88,0/98,4 % → 100/94,6/95,5 %, Tipp auf vorhandenes Label 85,7/94,4/100 % →
  85,7/92,9/56,3 % (PC schwächer, auch Liniencharts über den alten Weg betroffen); der Test reißt weiter einzelne Grenzen (alt 10, neu 7 Fehler).
  Ränder (26.11.2026, Discord: „Mitte gut, links und rechts Fehler“): Ursache war vor allem die Achsenerkennung. Kerzenstücke, die alle an der
  gepunkteten Preislinie enden, galten als Zeitachse (`AX.b` mitten im Kurs), alles darunter fiel weg (Tiefs links, letzte Kerzen rechts). Seit
  26.11. zählt eine Zeitachse nur, wenn mind. 80 % ihrer Formen gleich hoch sind (±3 px, Ziffern). Außerdem: unbunte Kerzenfarben (weiß/grau) ab
  s 0,42 statt 0,5 (graue Abwärtskerzen), Lücken in einer Säule bis 20 px aus Zonenpixeln werden überbrückt (Docht durch den Rand einer Zone),
  die Schriftketten-Regel gilt nur für Formen ab 6 px Höhe oder über 3 px Breite (dünne Balken auf kleinen Bildern), die Label-Gruppen-Regel nur bei
  mehr kräftigen andersfarbigen Pixeln als Kerzenpixeln. Halb abgeschnittene Kerzen am Rand bleiben (nur die oberste/unterste 2 Zeilen fallen weg).
  s 0,42 gilt nur auf Screenshots (Rauschen unter 3); auf Fotos 0,5. Legende in Kerzenfarbe (helle OHLC-Charts, schwarze Schrift): Säulen, die ganz
  über der Unterkante der als Legende erkannten Schrift (`LT`) liegen, fallen weg. `tests/eigener-chart.js 6` am 26.11.: Verlauf 92,5/95,3/94,8 %,
  Fehler vor allem bei Fotos mit weißen OHLC-Balken, Zonen und Zeichnungen; dort gezielt verglichen (6 Bilder): neu 86–100 % der Kerzen, alt 74–84 %,
  Ausschlag-Spalten neu 12–163, alt 141–314.
  Offen: Tipp auf vorhandene Labels; Reste hinter der letzten Kerze (Kreis-Labels, Klammern von Fib-Beschriftungen) bleiben, liegen aber in den unsicheren Bereichen;
  Fotos mit überlappenden Zonen; Kreis-Labels in fast Kerzenfarbe auf stark verkleinerten Bildern.
- Kursverlauf (seit 23.11.2026, `ocPath`, direkt nach dem Zuschneiden): je Bildspalte höchstes und tiefstes Pixel von Kerzen bzw.
  Linie → `IMG.path` = {hi, lo (Zeile, -1 = nichts), man (nachgezeichnet)}, `IMG.auto` = erkannte Werte. Hintergrund je Kachel (48 px,
  häufigste Farbe, nur aus Pixeln innerhalb des Rahmens), Schwelle nach Kontrast. Schutzstufen (überarbeitet 23.11.2026 nach senkrechten Balken bis zur Legende):
  0. Rahmen und Zonen (seit 25.11.2026, CoreWeave-Bild aus dem Discord): Leisten der Oberfläche am Bildrand (Zeilen/Spalten zu unter 35 % in
     Charthintergrund, bis 25 % tief, `AX`) zählen nie; gefüllte Zonen (Fibonacci-/Zielzonen): Kacheln 16 px mit gleicher Nicht-Hintergrundfarbe
     (ab 45 %, mind. 4 nebeneinander) bzw. pixelweise gleichfarbige Flächen ab 40 px breit und 8 px hoch gelten als Hintergrund, ihre dünnen Ränder
     fallen mit weg; große Rahmen ohne Schrift (ab 60 px bzw. 5 % breit, `zbox`) verlieren ihre dünnen Kanten. Achsen an ausgerichteter Schrift:
     Preisachse = mind. 5 kleine Formen mit gleicher linker bzw. rechter Kante rechts (ab 82 % der Breite) über 40 % der Höhe, gleichmäßige Abstände
     (±35 %), dahinter nur Schrift (lange dünne Striche, gefüllte Kästchen und Formen über 6 % Breite ausgenommen), linke Kante über angrenzende Zeichen;
     Zeitachse = mind. 5 Formen mit gleicher Unterkante unten (ab 85 % der Höhe) über 40 % der Breite, dahinter in der Datumszeile nur Schrift. Alles
     dahinter fällt weg (`IMG.ax`), auch blasse Dochtspitzen werden nicht darüber hinaus verlängert.
  1. Linien: waagerecht ab 35 % Breite, senkrecht ab 90 % Höhe (Gitter, Fadenkreuz; lange echte Dochte bleiben), bis 5 px dick, Kreuzungen
     mit Kerzen bleiben; gestrichelte Linien (Gruppen bis 3 px hoch), Volumen am unteren Rand neben dem Hauptchart.
  1a. Gezeichnete Linien (seit 23.11.2026 nach Lennys Lumen-Bild: Trendlinien, Kanäle, Fibonacci, gepunktete Preislinie), waagerecht und schräg
     bis 58°, auch in Kursfarbe: dünne Pixel (senkrechter Lauf bis 4 px, bzw. bis 8 px bei mindestens so langem waagerechtem Lauf) stimmen für
     Geraden ab (Hough); jede Kandidatin wird mit einer Ausgleichsgeraden nachgemessen (Dicke = Median der Läufe). Linie = ab 12 % der Breite
     (mind. 50 px; seit 25.11.2026 6 % bzw. mind. 40 px für kurze Fibonacci- und Trendlinien) mit Treffern in mind. 35 % der Spalten (gepunktet 20 % bei 20 % Breite; Lücken bis 16 Spalten; Treffer nur frei stehend, nicht
     an Kerzen hängend). Entfernt nur, wenn der Kurs in mind. 60 % ihrer Spalten woanders liegt (sonst ist die Gerade selbst der Kurs, gerades Stück
     im Linienchart; seit 24.11.2026 werden erst alle Linien gesucht, Pixel auf anderen gefundenen Linien und weiter als 50 % der Höhe entfernte
     Pixel, etwa die Legende, zählen nicht als Kurs). Entfernt wird bis 8 Spalten über die Treffer hinaus und unter berührender Schrift hindurch; über einem Kerzenkörper fällt
     die Linie auch dort weg, ein 1 px breiter Docht bleibt.
  1b. Kästchen (seit 23.11.2026 nach Lennys PayPal-Bild): Rechtecke 12 px bis 35 % breit, 7–45 px hoch, Oberkante frei, Unterkante (auf Fotos
     unscharf; seit 25.11.2026 ab 70 % für runde Ecken) und beide Seiten zu mind. 70 %, mit Schrift innen (hohl: 3–70 % Pixel innen; gefüllt: andersfarbige Pixel ab 4 %); auch ohne sichtbare
     Unterkante (beide Seiten gleich lang) und wenn Kurs oder Balken links bzw. rechts angrenzen (Kante im Lauf, fehlende Ecke). Sie fallen ganz
     weg (Preis-, Symbol-, Hinweis-Kästchen). Rechtecke ohne Schrift (hohle oder gefüllte Kerzen) bleiben.
  2. Labels: kleine Gruppe (bis 110 × 44 px), unter bzw. über deren Mitte (4–60 px) der Kurs liegt (Hauptchart oder eine größere Form über
     44 px Höhe, nie eine Textzeile; sonst hielt die Regel Kerzen direkt unter der Legende für Labels).
     Keine pauschale Textregel mehr: Sie verwarf auf kleinen Bildern ganze Kerzenreihen.
  3. Ränder: Bänder oben (Legende: Symbol, OHLC, Indikatoren), unten (Zeitachse) und rechts (Preisachse, Preis-Kästchen) bis 18 % groß, durch
     mindestens 3 leere Zeilen bzw. Spalten getrennt (bis 2 Rauschpixel zählen als leer; die größte solche Grenze, unter der nur Formen bis
     44 px Höhe liegen; oben die größte Grenze wegen mehrzeiliger Legende, unten und rechts die nächste am Rand, weil Lücken zwischen Kerzen
     auch leere Spalten sind, `bands`/`cut`). Geschnitten wird je Form (auf Fotos verbindet Rauschen Buchstaben zu Gruppen über das Band hinaus);
     Formen in Kerzenfarbe bleiben, außer sie schließen oben und unten bündig mit Schrift ab (blaue Indikatorwerte in der Legende) oder stehen in
     einer Textzeile (mind. 4 kleine Formen auf gleicher Höhe, Legende ganz in Kursfarbe). Hohe dünne Striche (Stück der Achsenlinie) brechen ein
     Band nicht mehr ab. Achsen (seit 23.11.): Band rechts bzw. unten nur aus Schrift bis 16 px (bzw. 4 % der Höhe) in mind. 4 Zeilen bzw. Spalten
     über 40 % der Höhe bzw. Breite verteilt = Preis- bzw. Zeitachse, fällt ganz weg, auch in Kursfarbe (weiße Zahlen bei weißen Balken);
     lange dünne Striche (Achsenrand, ab 25 % der Höhe) zählen dabei nicht. Rechts geht es nach dem ersten Band weiter nach innen, solange das
     Band eine Achse ist (ein schmaler Streifen am Bildrand stoppte sonst vor der Preisachse); unten nicht (dort hielt das kleine Kerzen für die Zeitachse).
     Textzeilen im ganzen Bild (seit 23.11.): Ketten kleiner Formen (Abstand bis 0,8 × Höhe, Mitte und Ober- oder Unterkante ±3 px): ab 5 Formen
     (unterhalb des oberen Viertels nur schmale Formen wie Ziffern), oder 4 × so breit wie hoch aus lückenhaften Formen (Dichte bis 0,6), oder
     mind. 3 gleich hohe Formen mit gleicher Ober- und Unterkante (±2 px, Foto-Schrift). So fallen Legende ohne Lücke zum Chart und
     Fibonacci-Beschriftungen neben den Kerzen weg.
  4. Kursfarbe (seit 23.11.2026 aus der Form, `pal`/`pcol`): Farben der kräftigen Pixel (Kontrast ab 55 % von p98) in senkrechten Strichen
     (Lauf ab 3 px und 1,5 × so lang wie waagerecht, also keine flache dicke Linie), zu Farbgruppen zusammengefasst (Abstand bis 48); Kursfarbe =
     Gruppe ab 3 % dieser Pixel über mind. 10 von 24 Abschnitten der Breite (Labels stehen nur an wenigen Stellen). Ohne Striche (Linienchart): Farben
     der Hauptgruppe. Decken die Kursfarben mind. 60 % der Striche ab (`palS`), zählen nur Stränge mit mind. einem Pixel in Kursfarbe (Toleranz 56),
     sonst zählen sie doppelt. Unterstützt Kerzen, OHLC-Balken, Linie, hell/dunkel.
  5. Strangwahl (Kontinuität): je Spalte zusammenhängende senkrechte Stränge (Lücken bis 3 px). Gewählt wird je Spalte ein Strang auf dem
     günstigsten Weg durch alle Spalten (Viterbi: Belohnung je Strang bis 6 Pixel, Kerzenfarbe doppelt; ein Sprung kostet 0,6 × (Höhe − 3 px); seit
     23.11.2026 darf eine Spalte auch ausgelassen werden (kostet 6, bis 24 Spalten mit Strängen am Stück), sonst blieb der Weg zwischen dünnen
     OHLC-Balken lieber auf einer durchgehenden Trendlinie), so bleibt der Verlauf auf den Kerzen statt in Schrift, Labels oder Zeichnungen. Danach fallen Inseln
     weg: Stücke ohne Verbindung (innerhalb von 40 Spalten näher als 10 % der Höhe) mit zusammen unter 5 % der Spalten. Fester Vergleich am
     23.11. (48 feste Bilder mit Legende, Labels, Fotos): Verlauf je Kerze 95,0 % → 99,4 %, senkrechte Ausschläge 279 → 4; auf 144 Bildern: 99,0 %, 17 Ausschlag-Spalten (Kerzen-Fotos
     mit Legende nah an den Kerzen), Einrasten 93,5 % mit harten Versätzen. Seit den Zeichnungen (23.11., 144 Bilder, die Hälfte mit Zeichnungen,
     20 % OHLC): vorher 73,5 % / 2412 Ausschlag-Spalten / Einrasten 68 %, jetzt 96,9 % / 65 / 91 % (ohne Zeichnungen 93 %, wie vorher).
     `tests/eigener-chart.js` toleriert bis 0,4 % Ausschlag-Spalten (mit Zeichnungen 2 %, Einrasten ab 88 %). Liegt nur etwas über 25 % der Höhe daneben, bleibt die Spalte leer (kein Ausreißer). Echte lange Dochte
     hängen am Kerzenkörper und bleiben. Blasse Dochtspitzen werden bis 6 px verlängert.
  Was dann noch nicht passt, überzeichnet man mit „Verlauf nachzeichnen“.
- Farben der Wellengrößen (seit 26.11.2026, sechs Größen seit 26.11.2026 abends, siehe DESIGN.md und „Sechs Wellengrößen“ unten): Füllung je Größe `#1E5EFF`,
  `#4A7DFF`, `#6F96FF`, `#93B0FF`, `#B5C9FF`, `#D4E1FF`, Schrift weiß nur bei Größe 1, sonst `#0B1B3A`; Punkte und Legende ebenso; `lab()` hat dafür das Feld `lv`.
  Gilt in „Wie geht es weiter?“ und „Eigenen Chart prüfen“.
- Kerzen 1:1 zum Original (seit 26.11.2026, Lenny, nach Video): `ocPath` baut im Kerzenmodus `IMG.cdl` = je erkannter Kerze {a, b (Spalten), xc (Docht =
  Spalte mit dem längsten Strich), hi, lo, o, c (Zeilen; null = kein Körper erkannt), up}. Kerze = zusammenhängende Spalten mit Verlauf ohne ergänzte
  (`IMG.ip`); dicht an dicht stehende werden im Kerzenabstand `KZ.P` geteilt (P nur aus Formen ab 3 px Höhe, sonst teilten Punkte und Splitter OHLC-Balken).
  Körper = Zeilen mit mind. 2 Spalten in Kerzenfarbe; OHLC: Eröffnung = Strich links, Schluss = Strich rechts. Richtung: grünere Farbe steigend, rötere
  fallend; unbunt (weiß/grau, schwarz/grau): kräftiger als der Median steigend. `ocCandles` zeichnet jede Kerze genau einmal an ihrer Stelle (Körper so
  breit wie im Original, Zoom/Strecken ändern nur Breite und Abstand, nie die Anzahl). Nur Rückfall (keine Kerzen, Linienchart) und nachgezeichnete
  Spalten (`man`) werden aus Spalten gebaut, mit fester Spaltenzahl je Kerze aus der Startansicht (`ocG()` = `IMG.G0`, ändert sich beim Zoomen nicht).
  Einrasten (`imgSnap`): Treffer in einer erkannten Kerze → Docht-Spalte `xc` und Hoch/Tief der Kerze. Prüfung nutzt die Punkte, also dieselben Werte.
  Linienchart-Erkennung zählt dafür auch Pixel, die die Linienerkennung entfernt hat (gerade Stücke der Kurslinie), und gilt auch bei großem Formabstand.
  Test: `node tests/verlauf-kerzen.js` (Playwright, Handy/PC, feste Bilder, erzeugte Kerzen-, OHLC- und Linien-Charts, 0/100 %): jede Kerze genau einmal,
  Hoch/Tief genau, Anzahl gleich nach Zoom, Strecken (Mausrad) und Zurücksetzen, deckungsgleich mit den bekannten Kerzen (±1 Spalte, ±1,5 px; Zonen-Chart
  92 %, sonst 95 %; Anzahl ±5 %), Rückfall mit fester Spaltenzahl, Einrasten auf Docht und Hoch, Kontrast. Offen: Dochtspitzen direkt an Box-Kanten.
  Kerzenabstand für dicht an dicht stehende Kerzen (26.11.2026, PayPal-Bild: vorher 37 Sammelkerzen bis 56 Spalten breit, weil der Abstand aus den
  zusammenhängenden Formen gemessen wurde): An jeder Kerzengrenze springen Hoch und Tief; Abstand = kleinste Verschiebung 2–40 Spalten mit mind. 85 %
  der stärksten Selbstähnlichkeit dieser Sprünge (nur bei deutlicher Regelmäßigkeit und nicht mehr als 1,5 × des plausiblen Formabstands), Lage der
  Grenzen = Rest mit den meisten Sprüngen. Dichter Chart (Kerzen höchstens 1 Spalte breit, oft mehrere je Spalte: Hoch bzw. Tief ändern sich in mind.
  75 % der Spalten, keine Regelmäßigkeit, lückenlose Stücke im Median ab 6 Spalten): schmale Kerzen fester Breite 2 Spalten (`d:1`) mit Docht = Extrem
  der Spalten (Hochs und Tiefs bleiben erhalten) und Körper aus der Mitte der ersten und letzten Spalte; nie Sammelkerzen über mehrere Wellen.
  Test: `tests/verlauf-kerzen.js` prüft seit 26.11. in allen festen Bildern höchstens 10 Spalten je Kerze (dicht 4) und die Wendepunkte aus
  `faelle.json` (`wendepunkte`, PayPal (a), (b), iii, v) als Hoch bzw. Tief einer Kerze; `tests/verlauf.js` dieselben Wendepunkte im Verlauf.
- Der Verlauf liegt als Kerzen über dem Bild (seit 24.11.2026, `ocCandles`; vorher Zickzack aus Hoch und Tief, wirkte wie eine Doppelspur):
  (bis 25.11.2026; seit 26.11. siehe „Kerzen 1:1“) `ocG()` Bildspalten je Kerze, so dass die Kerzen in der Start-Ansicht etwa so breit sind wie im Original (`IMG.cw` aus `ocPath`: Breite der
  Stücke mit Verlauf bei Kerzen/Balken mit Lücken, sonst etwa 250 Kerzen über die Breite), mindestens 2 Bildschirmpixel; hineingezoomt feiner,
  herausgezoomt gröber, Gruppen fest an Vielfachen von G. Hoch/Tief = genaues Extrem der Spalten, Schluss = Mitte der letzten Spalte, Eröffnung =
  Schluss davor; steigend gefüllt, fallend Umriss (`.occ`, `.occw/.occu/.occd`). Gilt auch für Nachgezeichnetes. Das Einrasten nutzt weiter die
  einzelnen Spalten. Test: `node tests/verlauf-kerzen.js` (Playwright, Handy/PC, feste Bilder und Linienchart, 0/100 %, Zoom: Hoch/Tief und
  Körper genau, Anzahl wie im Original, feiner/gröber, Einrasten auf der Spalte, Kontrast auf Weiß). Testzugriff `PGS.ocG()`.
  Kästchen „Erkannten Verlauf zeigen“,
  `IMG.show`). Seit 27.11.2026 beim Nachzeichnen verschieben (rechte Maustaste/Leertaste + Ziehen, zwei Finger) und strecken (Streifen, Mausrad), dazu
  Rückgängig/Wiederherstellen für den ganzen Modus (Pfeile in der Werkzeugleiste, Strg/Cmd+Z/Y; `frDo`/`frUndo`/`frRedo`, „Zurück“ entfällt; Details und
  Test `tests/rueckgaengig.js` in docs/eigener-chart.md). „Verlauf nachzeichnen“ (`IMG.trace`): ein Finger bzw. die Maus zeichnet (`TRS`, `ocApply`: gleitendes Mittel über 3
  Messpunkte, Spalte für Spalte in den Verlauf, `man` = 1), ein zweiter Finger zoomt, erneutes Zeichnen bessert nach, „Erkannten Verlauf
  wiederherstellen“ setzt `IMG.auto` zurück. Während des Nachzeichnens werden keine Punkte gesetzt.
- Einrasten (`imgSnap`, seit 23.11.2026 auf dem Verlauf): Profil `IMG.path`, Wendehoch/-tief in ±K Spalten wie beim Kerzen-Einrasten
  (Abstand zum Finger bis 1,5 × Fangradius, Bonus für markante Spitzen, Richtung aus `wantOf`). Kein Treffer: frei. Start ohne Richtung: das
  nähere von Hoch und Tief (wie in Schwer). Tipps bis Fangradius neben dem Bildrand gelten noch. Nachgezeichnetes zählt sofort.
- Prüfen (`imgVerify`, sobald eine große Zählung 3 Punkte hat): `frCheck` ohne Kerzendaten (Lage am Hoch entfällt, Wellengebiet aus den
  Punkten), merkt das passende Muster (`S.fitQ`). Alle Befunde auf einmal: harte Regeln = Fehler (rot, Grenzlinie), Warnsignale und
  Faustregeln = Hinweise, Invalidierungslinien des passenden Musters für große Zählungen. Text nur „Deine Zählung ist regelkonform“
  bzw. „verstößt gegen …“, nie „richtige Zählung“. Danach „Als Bild speichern“ (PNG: Bild, Labels, Linien, Fazit, „Wave Checker“;
  `ocPng`), „Teilen“ (nur Touch mit Datei-Teilen), „Zählung ändern“, „Neues Bild“. Testzugriff: `PGS.img`, `PGS.res` (ok, errs, notes,
  lines, sub = Warnsignale der Unterteilung {c,k,need,n}, subJ = beurteilte Wellen), `PGS.lastPng`, `PGS.setOCF(f)`, `IMG.cand`.
- Unterteilung prüfen (seit 23.11.2026, `ocSub`, in `imgVerify` für jede regelkonforme Zählung): Für jede Welle ohne eigene Unterteilung
  sucht ein ZigZag-Filter (`ocZig`, Schwelle 4 % der Wellenlänge) die Wendepunkte im Verlauf. `ocFit` sucht daraus eine Unterteilung, die
  die Welle laut `PGSUB` haben darf (Vereinigung über alle Muster der Zählweise, deren harte Regeln die Zählung erfüllt) und die die harten
  Regeln des Teilmusters erfüllt: abwechselnd Hoch/Tief, jede Teilwelle ≥ 8 % der Welle, jeder Wendepunkt Extrem seiner Teilwellen (bis 3 %),
  eine Größenordnung (jede nicht gewählte Gegenbewegung innerhalb einer Teilwelle höchstens `OCF` = 1,5 × die kleinste gewählte Korrektur).
  Ergibt außerdem der ZigZag bei einer der Schwellen 5–35 % (`OCZZ`) genau eine regelkonforme Unterteilung, gilt die Welle ebenfalls als passend.
  Sonst Warnsignal, Text je Befund (seit 23.11.2026, Feld `kind`): `regel` = Teilwellen in der passenden Zahl gefunden, aber Regel verletzt
  („Die gefundenen 5 Teilwellen verletzen eine Regel (Welle 4 überschneidet Welle 1)“, Regel des am besten passenden Teilmusters), `drei`/`fuenf`
  = die andere Zahl gefunden („sie wirkt eher dreiteilig“ bzw. bei Korrekturwellen „eher fünfteilig“), `unruhig` = sonst („wirkt unruhiger, mit
  mehr Teilwellen“). Dazu die Wendepunkte dieses Befunds gestrichelt (`.pgzz`, `m.zz`) und die Welle orange hinterlegt (`.pgwb`, `m.zzw`).
  Antippen eines solchen Warnsignals (`.ocsubn`, `data-zz`) holt Chart und Welle ins Bild und lässt sie kurz blinken. Nicht beurteilt wird
  Seit 26.11.2026 steht bei jedem dieser Warnsignale „Automatisch erkannt, kein Regelverstoß“. Befunde aus automatisch gefundenen Teilwellen sind
  nie harte Regeln; harte Fehler zu Unterteilungen kommen nur aus selbst gezählten Unterteilungen (`frCheck`). Deren Befunde markieren die Welle rot
  (`.pgeb`, `m.ew`) und alle Punkte der Unterteilung (`pids`). Eine Unterteilung, die nur aus dem Start besteht (Welle antippen + Zählweise, dann
  nichts weiter), wird weder geprüft noch hält sie die automatische Prüfung der Welle ab.
  nur eine Welle ohne Gegenbewegung (ZigZag 4 % mit weniger als 3 Teilwellen).
  Seit 26.11.2026 (Discord-Screenshot: Expandierendes Dreieck, Warnsignal zu Welle B): Toleranz der Messung `OCTOL` = 1,5 px (`ocFails`): Ein Muster passt,
  wenn seine harten Regeln mit den Wendepunkten oder mit einem Punkt bis 1,5 px höher bzw. tiefer gelten. Vorher endete (b) pixelgenau auf dem Start von (a);
  Regular Flat verlangt „unter“, Expanded Flat „über“ dem Start, beide scheiterten, gemeldet wurde FR-2. Meldungen nennen Teilwellen mit Ebene
  (`subRule`: „Teilwelle (b) in Welle B überschreitet den Start von Teilwelle (a)“) und jedes erlaubte Muster mit seinem Grund („Geprüft: als Zigzag nicht
  (…); als Regular Flat nicht (…)“; bei nur einem Muster mit Regelbruch ohne Liste), Feld `tried` = [{key, t, why}]. Selbst gezählte Unterteilungen
  (`frCheck`): „verletzt eine harte Regel des Teilmusters: als … nicht (…); …“. Geprüft werden immer alle Muster, die `PGSUB` an der Stelle erlaubt.
  Test: `node tests/unterteilung-muster.js` (Playwright, Handy/iPad/PC, rund 20 s): der Screenshot-Fall, Expanded Flat in B, Zigzag in 2, Regular Flat
  und kontrahierendes Dreieck in 4 ohne Warnsignal; Welle 3 mit Regelbruch (Text mit Ebene), Welle 1 dreiteilig (Musterliste); Farben der Wellengrößen.
- Ergebnis-Überschrift (seit 23.11.2026, `PGS.res.state`): harter Regelverstoß rot (Vorrang), sonst bei Warnsignalen zur Unterteilung orange
  mit Warn-Icon „Prüfe die Subwellen“ und „Die Hauptwellen sind regelkonform, aber in Welle 1 und 3 passt die innere Struktur nicht sicher.“,
  nur ohne sie grün „Deine Zählung ist regelkonform“ (Export-Bild ebenso). Hinweise immer sortiert: harte Fehler → Warnsignale zur
  Unterteilung → andere Warnsignale → Faustregeln. Selbst gezählte Unterteilungen prüft wie bisher `frCheck`. Abwägung (Strukturtest, 23.11.): mit `OCF` 1,5
  rund 2–4 % Fehlalarme, eine in Wahrheit dreiteilige Welle 3 wird in rund 20–35 % erkannt (seit dem Zulassen einer
  einzelnen Schwelle 23.11. rund 34 %); „genau eine Schwelle“ statt Suche ergab 26 %
  Fehlalarme bei 79 % Erkennung, kleineres `OCF` (1,0) 13 % Fehlalarme.
- Test: `node tests/eigener-chart.js [Runden]` (Playwright, Handy/iPad/PC, `NUR=Handy` für ein Gerät, `DBG=1` Fehlgriffe, `SHOTS=Ordner`
  Bildschirmfotos). Seit 23.11. auch: erkannter Verlauf an jeder Kerze (≥ 95 %, Stand rund 99,8–100 %), Nachzeichnen mit echtem Strich,
  Einrasten auf dem Strich, Wiederherstellen. Testbilder im TradingView-Stil mit bekannten Preisen (hell/dunkel, Kerzen/Linie, linear/log, Handyfoto-Simulation
  mit Unschärfe/Rauschen/Moiré/JPEG, teils mit eingezeichneten Labels): Hochladen, echtes Zuschneiden, Einrasten ≥ 95 % (Stand 20.11.:
  Handy, iPad, PC je rund 99–100 %, Labels 100 %), Ziehen, Prüfergebnis gleich den Regeln für die bekannten Preise (log: Pixelhöhe),
  Regler, Bild-Export, Spielstand unverändert. Der Start wird auf bzw. jenseits des Extrems getippt. Nach Änderungen an Schwer,
  `snapPt` oder `frCheck` auch diesen Test laufen lassen.
- Richtungs-Test (seit 26.11.2026, Discord-Screenshot): `node tests/unterteilung-richtung.js` (Playwright, Handy/iPad/PC) auf
  `coreweave-original.png`: große W-X-Y, W als (a)(b)(c), X und Y als (w)(x)(y), dazu angefangene Unterteilungen nur mit Start in (b) und Y. Keine
  Meldung „falsche Richtung“, keine harte Regel zu Unterteilungen, Warnsignale nur unter „Hinweise“ mit „Automatisch erkannt“. Gegenprobe: X-Unterteilung
  mit erster Teilwelle nach unten → harte Regel „Die erste Teilwelle läuft gegen die Welle. Sie muss in dieselbe Richtung laufen wie die Welle selbst.“,
  Welle X rot hinterlegt, Punkte markiert. Vorher (bis 25.11.) meldete die App für die angefangenen Unterteilungen „beginnt in die falsche Richtung:
  Die erste Teilwelle läuft wie die Welle selbst“. Nach Änderungen an `frCheck`, `frStartSub`, `imgVerify` oder `ocSub` laufen lassen.
- Fall-Test: `node tests/subwellen.js [Durchläufe]` (Playwright, Handy/iPad/PC): gebaute Linien-Charts, Welle 3 je Fall dreiteilig, fünfteilig
  mit Regelbruch (IMP-3), unruhig, sauber, dazu ein harter Verstoß: Text je Befund, Überschrift (orange/grün/rot), Reihenfolge, Hervorhebung,
  Antippen blinkt, Export. Nach Änderungen an `ocSub`, `imgVerify` oder den Texten laufen lassen.
- Verlauf auf festen Bildern (seit 25.11.2026 auch `coreweave-zeichnungen-ganz.png` = Discord-Screenshot ohne Zuschnitt, voller Zeichnungen, und
  `coreweave-zeichnungen.png` = dessen vorgeschlagener Ausschnitt; Felder `vorschlag`, `hinweis`, `ausschlaege`; der zweite Discord-Screenshot zeigte
  nur die App und ist kein Testbild; seit der Kerzensuche auch `coreweave-original.png` = derselbe Screenshot in Originalgröße 1921 × 1276 mit
  verbotener Oberkante der Box b und Zone hinter der letzten Kerze): `node tests/verlauf.js` (Playwright, Handy/iPad/PC). Bilder und Erwartungen in `tests/faelle/faelle.json`
  (Bereich, kein Verlauf über `oben`/unter `unten`, keine senkrechten Ausschläge, Abdeckung je 6 Spalten). `legende-oben.png` = Lennys
  Screenshot vom 23.11.2026 (TradingView dunkel, Legende, Preisachse, Labels; blaue App-Linie herausgerechnet). `lumen-trendlinien.png` =
  Lennys Original (dünne weiße OHLC-Balken, lila Trendlinien, Kästchen 6.49), `paypal-preiskaestchen.png` = Lennys Original (dünne weiße
  Kerzen, Kästchen PYPL/52.84/44.31, gepunktete Preislinie, Preisachse mit Rand, E/D-Symbole). Optional je Fall `kurs` (Kursfarbe bzw. Helligkeit; nur Pixel mit Nachbar in Kursfarbe
  darüber oder darunter, also keine Punkte einer gepunkteten Linie; seit 25.11.2026 zählt auch ein einzelnes Pixel ohne 2 weitere in derselben Zeile
  ±12 Spalten, also ein Balken ohne Bewegung wie in Lumen): Verlauf bis 3 px am obersten/untersten Kurspixel (Anteil `nah`), höchstens 0,5 % der Spalten mehr als 8 px abseits; `verboten` = Rechtecke ohne Verlauf. Neue
  Problembilder dort aufnehmen (Original-Screenshots sind besser als zurückgerechnete). Seit 26.11.2026 Randtest: je 5 % (mind. 30 Spalten) links und
  rechts von `rand` (erste/letzte Kerzenspalte, sonst `bereich`) mind. 80 % Abdeckung; Fälle mit `vorschlag` laufen zusätzlich mit dem vorgeschlagenen
  Ausschnitt (Ränder, keine Zeitachse mitten im Kurs). `tests/eigener-chart.js` zeichnet seit 23.11. auch TradingView-Legende im Chart, gepunktete Linie des letzten Kurses,
  Preis-Kästchen auf der mitgeschnittenen Preisachse und lange Dochte und prüft „keine senkrechten Ausschläge“. Seit 23.11. außerdem OHLC-Balken
  (farbig bzw. weiß/grau, `kind:'ohlc'`) und Zeichnungen (`draw`: Trendlinie durch zwei Hochs/Tiefs, Kanal, Fibonacci mit Beschriftung,
  Symbol-Kästchen auf Kurshöhe; Farbe lila, blau, grau oder Kursfarbe); verdeckte Kerzen zählen nicht (`hid`), an berührten Spitzen (`tt`) 3 px
  Toleranz. Seit 25.11.2026 Zonen (`zones`, 35 %): 1–3 halbtransparente Rechtecke über den Kerzen in Kerzenrot, -grün oder Orange mit Rand und
  Beschriftung in derselben Farbe, dazu kurze Fib-Striche; von Schrift verdeckte Kerzen zählen nicht, Wendepunkte auf einer Kante bekommen `tt`.
- Strukturtest: `node tests/struktur.js [Charts je Gerät]` (Playwright, Handy/iPad/PC, `NUR`, `DBG=1`, `OCF=Faktor`): Charts aus `pgData`
  (alle Muster, bekannte Unterteilung) als Bild im TradingView-Stil (hell/dunkel, Kerzen/Linie, teils Foto), große Welle an den bekannten
  Wendepunkten gezählt: Fehlalarme ≤ 5 % der beurteilten Wellen, ≥ 70 % beurteilt; manipulierte Impulse mit dreiteiliger Welle 3 (Zigzag)
  müssen über alle Geräte in ≥ 15 % ein Warnsignal für Welle 3 geben (Stand 23.11.: rund 20 %). Nach Änderungen an `ocPath`, `ocZig`, `ocFit` oder `PGSUB` laufen lassen.

## Neue Ränge: Abzeichen und Aufstiegs-Ansicht (seit 23.11.2026)
- `rankCheck` merkt jeden Rangaufstieg (neu oder verbessert, auch Elliott-Meister als `c:'m'`) in `localStorage`
  `waveChecker.rankNew` (`rnPush`). Steigt eine Kategorie erneut, bevor man hinschaut, wird ihr Eintrag
  erweitert (Bronze → Gold statt zwei Karten). Reihenfolge der Karten = Reihenfolge der Aufstiege.
- **Seit 07.12.2026 (Lenny: „Rangaufstieg“ kam nach jedem Neustart wieder, Hinweis ging nicht weg):** Format `{v:2, u:{Kategorie:{f,t,a}}, s:{Kategorie:
  gesehener Rang}, pa}`; neu = `u[c].t > s[c]` (`rnList`, `rnCount`). Jede Karte gilt beim Zeigen als gesehen (`rnSeen`), auch wenn man die Ansicht vorher
  verlässt. Ursache war der Abgleich im Konto (seit 03.12., derselbe Weg wie gegen den Level-Desync): `_jmax` nimmt bei Listen die längere, die nach dem
  Ansehen geleerte Liste `{l:[], pop:0}` kam bei jedem Start vom Server zurück (`pop` ebenso). Objekte aus Zahlen verschmelzen richtig, „gesehen“ geht nie
  zurück, schema.sql bleibt unverändert. Alte Daten `{l, pop}` werden einmal übernommen. **In `rankNew` (und allen FSKEYS) keine Listen, die schrumpfen sollen.**
- **Nachbesserung 07.12.2026 abends (Lenny: am PC kam „Rangaufstieg 1 von 2“ trotzdem bei jedem Klick und nach Neuladen):** eigentliche Ursache war `fsRun`
  (`js/community/fortschritt.js`): Die Antwort des Servers beruht auf dem Stand beim Absenden und überschrieb alles, was sich währenddessen im Browser
  geändert hatte (hier „gesehen“ beim Öffnen der Karte, kurz nach dem Laden läuft der erste Abgleich samt Laden von supabase-js); danach wurde dieser alte
  Stand ins Konto gespeichert. Jetzt führt `fsRun` solche Werte mit der Antwort zusammen (`fsMax` = `_jmax` im Browser, Serie vom Gerät) und speichert
  gleich noch einmal. **Gilt für alle FSKEYS.** Außerdem öffnet das Rang-Symbol immer das Rang-Blatt (`rkOpen`); neue Aufstiege stehen dort oben als
  Hinweis (`.rknewh`, „Ansehen“ = Karten) und gelten damit als gesehen (`rnSeenAll`), dazu `RNMEM` (gesehen in dieser Sitzung) als Rückfall.
  Test: `node tests/rang-gesehen.js` (zwei Browser, ein Konto, `progress_save` absichtlich 1,5 s langsam, PC → Handy und Handy → PC, rund 105 s).
- Handy (unter 700 px, seit 07.12.2026): keine Zahl, stattdessen wird die Medaille im Rang-Symbol rot (`.rknew`, `--notify`, Symbol weiß); PC/iPad Zahl wie bisher.
- Abzeichen (`rnBadge`, rot, Zahl, ab 10 „9+“) seit 30.11.2026 am Rang-Symbol in der Kopfzeile (`#rkb`, vorher Insel „Meine Ränge“ bzw. Station), Zahl auch im
  `aria-label`. Ploppt einmal auf, sobald es ins Bild kommt (`rnPop`, IntersectionObserver; `pa` = Zeitpunkt des zuletzt aufgeploppten Aufstiegs).
- Rang-Symbol (`rkOpen`): seit 07.12.2026 immer das Rang-Blatt (siehe oben). `ranksOpen()`: mit neuen Aufstiegen erst `rankUp(i)` (eine Karte je Aufstieg,
  Wischen bzw. Weiter/Zurück, Liste beim Öffnen bleibt fest), sonst direkt `ranks()`;
  „Alle Ränge ansehen“ → `ranks(fromLearn, hl)` mit kurz hervorgehobenen Karten (`.rkhl`).
- Test: `node tests/rangaufstieg.js [Runden]` (Playwright, Handy/iPad/PC): Aufstieg echt über `exSolved`, Abzeichen sichtbar oben
  rechts, Kontrast, Aufploppen nur einmal, Neuladen, Aufstiegs-Ansicht mit Text und Rängen, mehrere Aufstiege mit Wischen (CDP-Touch
  bzw. Maus) und Weiter, Hervorhebung, „9+“, reduzierte Bewegung, Handy rote Medaille, Abbrechen nach der ersten Karte. Abgleich zweier Geräte
  (gesehen am Handy → am PC weg, neuer Aufstieg am PC → am Handy): `tests/fortschritt.js`. Nach Änderungen an Rängen oder Startseite laufen lassen.

## „Fehler finden“ (Funktion `findSub`), Schwer seit 14.11.2026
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
  jede Regel aus `findSub` in der Datei) und `node tests/fehler-schwer-ui.js [Runden]` (Playwright, Handy/iPad/PC, Testzugriff `FFS`
  = gesuchte Regel, Welle, beteiligte Wellen inv, Runde R, Option o, Versuche tries). Nach jeder Änderung an der Begriffsdatei
  `tests/fehler-text.js` laufen lassen.

### Beteiligte Wellen (seit 15.11.2026, Leicht und Schwer)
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

### Vorgabe des Musters, Unterteilungs-Begriffe, Ergebnis-Leiste (seit 14.12.2026, Lenny)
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

### Schritt-Knopf, Welle im Chart antippen (seit 15.12.2026, Lenny; Vorlage „Fehler finden · Schritt-Button“ im Design-Artefakt „Wave Checker – Design“, `project/FehlerFinden.dc.html`)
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
### Chart und Beschriftung (seit 07.12.2026, Lenny)
- Musternamen an den Wellen („2 Running Flat“, „W Dreieck“, `R.lab`) erst nach dem Auswerten bzw. „Ich weiß nicht“ (`pts(fb)` in `findSub`); vorher
  verrieten sie z. B. die Alternation. Jeder beschriftete Wendepunkt hat einen Punkt (`mk`, `.fmk`), ausgewichene Labels eine feine Linie (`.flead`).
- `leg` (Generator der Subwellen, `js/generator/muster.js`): jede Teilwelle mind. 2 Kerzen, Rauschen unter 20 % der kleinsten Teilwelle (vorher waren
  Subwellen in Welle 1 und 2 nicht zu unterscheiden), letzter Teilpunkt genau am Wellenende. Gilt auch für „Subwellen zählen“.
- Test: `node tests/fehler-finden-chart.js [Runden]` (Generator aller Muster: Teilpunkte = Extreme, Kerzen, Gegenbewegungen ≤ 25 %; Handy 390 px und PC:
  Namen erst danach, Punkte auf der Linie; rund 10 s).

### Erklärung, „Das meinte ich“, „Wertung falsch?“ (seit 07.12.2026, Lenny)
**Dafür muss Lenny schema.sql erneut ausführen** (Tabelle `ff_reports`, `ff_report`, `admin_ff_reports`, `admin_ff_report_del`). Ohne das: „Wertung falsch?“ meldet
„Das hat nicht geklappt“, sonst nichts.
- Auflösung (Leicht und Schwer) nennt den konkreten Fehler im Chart (`ffKonkret(P,R,o,id,wv)`, Kasten `.ffkon` „Im Chart: …“), z. B. „Welle 2 und Welle 4 sind beide
  ein Expanded Flat. Das verstößt gegen die Alternation.“, mit Prozenten und Richtung. **Neue Regel in „Fehler finden“ → Satz in `ffKonkret`.**
- „Das meinte ich“ = richtig mit Hilfe: +5, Serie +1, Lernstand `t` ohne Regel und ohne Fehler-Chart (`lsRec` mit `xs`, `nc`), also nicht in „häufigste Fehler“
  und nicht in „Gezielt üben“. „Lag daneben“ = `f` mit Regel.
- „Wertung falsch?“ (`ffRepHtml`/`ffRepBind`, nur `CM_ON`, nicht im Tutorial) unter jeder Auflösung von Schwer: erster Tipp erklärt, zweiter schickt
  Antwort, gesuchte Regel, Welle, gewählte Welle, Wertung, Muster und den `?chart=`-Code (`ffCode`) an `ff_report` (über `cmRest`, mit Sitzung falls vorhanden).
  Tabelle **`ff_reports`**.

### Gemeldete Wertungen in der Moderation, Push an den Admin (seit 08.12.2026, Lenny)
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

### Generator: genau ein Verstoß (seit 15.11.2026)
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

## „Wie geht es weiter?“ (Funktion `progn`)
Großer, verschiebbarer und zoombarer Kerzenchart in vier Zeiteinheiten (W, D, 4h, 1h). Schwer und „Eigenen Chart prüfen“ kennen sechs Wellengrößen (siehe unten).

### Leicht: vorgegebene Zählung über den ganzen Verlauf (seit 09.12.2026, Lenny; gilt auch im EW-Marathon)
- Vorher waren nur die Wellen direkt vor der Prognose-Zone gezählt, mit Labels mehrerer Größen ((A)(B)(C), (W)(X)(Y), A, B), der Verlauf davor nicht.
- `pgData` erzeugt vor dem Muster eine regelkonforme Vorgeschichte derselben Wellengröße (`R.ctx` = {key, mp, ok}): vor einer Korrektur ein Impuls in
  Gegenrichtung (die Korrektur bleibt vor seinem Start, Größe 1,25–1,7 × Ausdehnung des Musters), vor Impulsen und Diagonalen ein Zigzag bzw. Flat gegen
  Welle 1. Geprüft mit `hardFails` (sonst neu erzeugen); ihre Unterteilungen bleiben unbeschriftet und liegen nicht in `R.piv` (Prüfung und Marathon unverändert).
- Leicht beschriftet Vorgeschichte und Muster in einer Größe (seit 11.12.2026 Größe 2: (1)…(5), (A)…), keine Subwellen-Labels; Start-Ansicht ab dem
  Start der Vorgeschichte (`s0`, `tA`). Schwer unverändert (Ansicht ab dem Muster, frei zählen).
- Stimmige Zählung (seit 11.12.2026, Lenny: „1-2-3-4-5 gefolgt von A-B-C in derselben Größe ist falsch“): Vorgeschichte und Muster sind zusammen die
  Teilwellen einer übergeordneten Welle (`PGPAR[key]` = [Label am Ende der Vorgeschichte, Label am Ende des Musters], `R.ctx.par`; z. B. Impuls + Zigzag =
  Welle Ⓐ und Ⓑ). Am Ende der Vorgeschichte steht zusätzlich das Label der übergeordneten Welle in Größe 1 (außen im Stapel), nach der Lösung auch am
  Ende des Musters. Eigene Prognose-Punkte = Teilwellen eine Größe kleiner (Größe 3, `pgSubL`), Ende der Welle in Größe 2. `PGMOT` = imp, db, de
  (die Leading Diagonale bekommt als Welle C bzw. 1 einen Impuls als Vorgeschichte).
- Prognose-Zone reicht bis zum rechten Chartrand (seit 11.12.2026, `ZR()` statt `ZE` beim Tippen, Einrasten und Ziehen).
- „Ich weiß nicht“ neben „Prüfen“ (seit 11.12.2026, `idk`, Leicht und Schwer, nicht in „Eigenen Chart prüfen“): Musterlösung, 0 Punkte, Serie weg
  (`fail`, `lsFail`), nach 5 s (`IDKMS`) der nächste Chart; im Marathon Runde falsch.
- Wendepunkte am Wellenende müssen kein Extrem der ganzen Welle sein (Running Flat, Dreieck enden regelkonform innerhalb ihrer Welle).
- Test: `node tests/prognose-zaehlung.js [Charts]` (Playwright, Handy/iPad/PC je 15 Charts in wechselnden Mustern und Richtungen, rund 40 s): Regelcheck von
  Vorgeschichte und Muster, übergeordnete Welle (`PGPAR`/`PGSUB`), genau die Hauptpunkte beschriftet, Größe 2 plus ein Label der Größe 1 außen, Teilwellen
  der Aufgabe in Größe 3, auf den Wendepunkten, Stapelregel, alles im Bild, keine Überlappung, Schrift ≥ 11 px, Zone bis zum rechten Rand (auch Tipp dort),
  „Ich weiß nicht“ mit echten Tipps (Lösung, Serie 0, Punkte gleich, neuer Chart).
  `tests/wellengroessen.js` (Punkt 8) prüft, dass Leicht auch hineingezoomt keine Subwellen-Labels zeigt.

### Zoom und Zeitachse (Stand 13.11.2026)
- Mausrad ohne Taste: nur die Zeitachse (`zoomX`), nach oben strecken, nach unten stauchen, um die Mausposition.
  Die Preisachse bleibt. Über dem Chart scrollt das Mausrad die Seite nie. Waagerechtes Trackpad-Wischen verschiebt.
- Strg/Cmd + Mausrad, Knöpfe + / − und zwei Finger: Zoom in alle Richtungen (`zoomAt`).
- Zeitachse unten ziehen (alle Geräte, `axisDrag`): nach rechts strecken, nach links stauchen. Doppelklick/Doppeltipp auf die
  Zeitachse: Breite der Start-Ansicht (`resetX`). Gesten auf der Zeitachse setzen nie einen Punkt.
- Rand (seit 13.11.2026): Start-Ansicht mit 24 px Innenabstand (`EP`); man kann so weit wischen, dass jede Kerze in die Mitte kommt
  (`clampSc`). Die Fangzone eines Punkts reicht über den Chartrand hinaus.
- Ziehen im Chart verschiebt wie bisher. Punkte und Prognose-Kerzen hängen an Zeit und Preis, nicht an Pixeln.

### Beschriftung (Stand 12.11.2026)
- Kein Label für den Start einer Zählung (keine ⓪ / 0): nur ein kleiner Marker.
- Sichtbarkeit je Zählung, nicht je Label: Eine Unterteilung zeigt alle ihre Labels oder keins, je nachdem, ob ihre Wellen
  bei der aktuellen Zeiteinheit/Zoom im Schnitt breit genug sind. Große Wellen sind immer sichtbar; im Schwer-Modus auch die
  laufende und die ausgewählte Zählung.
- Gemeinsame Pivots: Labels bilden einen Stapel, kleinste Welle innen am Punkt, größte außen
  (am Hoch steht die größere darüber, am Tief darunter). Umgesetzt in `lab()`/`put()` über `stk` und `rank`.

### Schwer: Werkzeuge Zeichnen und Auswählen (Stand 13.11.2026, `FR.md`)
Werkzeugleiste links am Chart unter den Zeiteinheiten (siehe DESIGN.md, Werkzeugleiste). Kein Werkzeug tut, was das andere tut.
- **Zeichnen** (`'draw'`, Fadenkreuz, Mauszeiger crosshair): Standard. Jeder Tipp setzt einen Punkt, auch den Start einer neuen
  Zählung. Tipp auf oder neben einen bestehenden Punkt: neuer Punkt genau auf diesem Pivot (gemeinsamer Pivot). Punkte werden hier nie
  ausgewählt, verschoben oder gelöscht; Ziehen verschiebt nur den Chart.
- **Auswählen** (`'sel'`, Pfeil): Tipp auf einen Punkt wählt ihn und seine Zählung (mehrere auf einem Pivot: kleinste zuerst, erneut
  tippen wechselt). Dann verschieben (Ziehen), umbenennen, löschen (Mülleimer, Entf/Rücktaste), Welle für eine Unterteilung wählen.
  Tipp ins Leere hebt nur die Auswahl auf, setzt nie einen Punkt.
  **Gemeinsame Pivots (seit 14.11.2026):** Antippen wählt zuerst die kleinste Welle dort, erneutes Antippen die nächstgrößere.
  Tipp direkt auf ein Label wählt genau dieses Label (`LBX`, Flächen aus `put()`). Das gewählte Label ist hervorgehoben (Kreis
  mit blauem Rand bzw. blau hinterlegt). Ziehen verschiebt nur das gewählte Label (`mq`), die anderen auf dem Pivot bleiben stehen;
  ist dort noch nichts gewählt, die kleinste Welle.
- Wechsel: Zählweise wählen → Zeichnen. Nach einer fertigen Zählung bleibt Zeichnen aktiv. „Zählung beenden“ → Auswählen.
  Tasten: V = Auswählen, C = Zeichnen, Esc = laufende Zählung beenden und Auswählen.
- Beim ersten Öffnen ein Satz Hinweis zu den Werkzeugen (gemerkt in `localStorage` `waveChecker.pgTools`).
- Reihenfolge (seit 13.11.2026, `frAdd`/`frLast`): Eine laufende Zählung vergibt die Labels strikt in ihrer Reihenfolge
  (Start, A, B, C bzw. Start, 1 … 5). Gesetzte Labels werden nie umbenannt oder umsortiert, die Label-Leiste geht nur vorwärts
  (frühere Labels gesperrt), fertig erst nach dem letzten Label.
  **Seit 14.11.2026 strukturell abgesichert:** `frAdd` vergibt in einer laufenden Zählung immer `lst.i+1`, unabhängig von `FR.i`
  (vorher `max(FR.i, lst.i+1)`: Stand die Leiste weiter vorn, wurde z. B. nach Start und 1 direkt die 5 gesetzt und die Zählung galt
  als fertig). Die Label-Leiste ist bei laufender Zählung nur Anzeige (alle Knöpfe außer dem nächsten gesperrt), ohne laufende
  Zählung sind nur Start und 1 wählbar. Der Browser schickt nach einem Touch-Tipp noch einen Click an das Element, das nach dem
  Neuaufbau unter dem Finger liegt: Solche Clicks außerhalb des Charts werden 400 ms lang verschluckt (`PGTAPT`), und `frRender`
  hält den Chart an seiner Stelle im Bild (Scroll-Ausgleich), damit nichts unter dem Finger verrutscht. Ein Punkt links vom (oder auf der Zeit des) vorherigen Punkts der
  Zählung wird nicht gesetzt: Hinweis „Punkte bitte von links nach rechts setzen“. Früher begann so still eine neue Zählung.
- Doppelt ausgelöste Tipps (gleiche Stelle, < 350 ms) zählen einmal.
- Einrasten: siehe „Schwer: Einrasten auf Pivots“. Fangradius zum Auswählen eines Punkts: Finger 28 px, Maus 12 px.

### Schwer: Einrasten auf Pivots (seit 16.11.2026, `snapPt`)
Beim Setzen (Zeichnen) und beim Ziehen (Auswählen) springt der Punkt automatisch auf ein echtes Pivot. Reihenfolge in `snapPt(px,py,o)`:
1. Bestehende Punkte im Fangbereich (gemeinsame Pivots, in der Zukunftszone die Prognose-Punkte) haben Vorrang.
2. Zukunftszone: frei (keine Kerzen). Nur direkt an der Grenze rastet noch das letzte Pivot des sichtbaren Teils ein.
3. Wendehoch bzw. Wendetief der Kerzen der aktuellen Zeiteinheit im Fangbereich (Handy/iPad 40 px, PC 15 px). Wendepunkt = Kerze,
   die in einem Fenster von ±K Kerzen das Extrem ist (K mindestens 1, mindestens ca. 18 px am Handy bzw. 8 px am PC). Markante
   Wendepunkte (über eine breite Strecke das Extrem) bekommen einen Bonus bis 27 px gegenüber kleinen Neben-Wendepunkten.
   Flache Spitzen (mehrere Kerzen mit demselben Extrem, im erzeugten Kurs häufig): zuerst die Stunde, die am Extrem schließt,
   dann die nächste am Finger. Gespeichert wird die Stunde des Extrems (`t`) und sein Preis.
4. Sonst Hoch bzw. Tief der Kerze unter dem Finger.
- Richtung (`wantOf`): Aus den letzten beiden Punkten der Zählung folgt, ob ein Hoch (`'h'`) oder Tief (`'l'`) dran ist; dann rastet
  der Punkt nur auf diese Art ein. Direkt nach dem Start ist die Richtung nur bevorzugt (`'H'`/`'L'`, Bonus 14 px), abgeleitet aus
  `hl` des Startpunkts (beim Einrasten gemerkt: Hoch oder Tief). Ganz ohne Anhalt: das nächste von beiden.
- Ziehen: Der Punkt folgt dem Finger (am Handy 34 px darüber), ein Ring (`SNAPR`, `.pgsnap`) zeigt das Ziel, beim Loslassen springt der
  Punkt dorthin. Wechselt das Ziel, vibriert das Handy kurz (`buzz`, falls verfügbar); ebenso beim Setzen per Tipp.
- PC: Alt gedrückt = frei platzieren, ohne Einrasten (auch beim Ziehen).
- Zeichnen hat keinen eigenen Weg mehr für „Tipp auf bestehenden Punkt“: Das erledigt Schritt 1 (Punkte der laufenden Zählung und
  Punkte links vom letzten Punkt ausgenommen).
- Test: `node tests/einrasten.js [Runden]` (Playwright, Handy/iPad/PC): grobes Tippen mit zufälligem Versatz (Finger bis 22 px, Maus
  bis 9 px) muss in mindestens 95 % der Fälle genau den Preis des gewünschten Hochs/Tiefs treffen (Stand 16.11.: Handy und iPad
  rund 97 %, PC 100 %), dazu Ziehen mit Ring, Zukunftszone, Prognose-Punkte und Alt. Gewertet werden nur Wellenenden, die in der
  Zeiteinheit wirklich das Extrem ihrer Kerze und der Nachbarkerzen sind (im Wochen-Chart läuft sonst z. B. eine spätere Teilwelle
  darüber hinaus). `DBG=1` zeigt jeden Fehlgriff. Testzugriff: `PGS.snapAt(px,py,o)`, `PGS.ring()`.

### Schwer: sechs Wellengrößen (fünf seit 27.11.2026, sechs seit 26.11.2026 abends, Lenny)
- Schreibweise (`pgTxt`, `PGMAXL` = 6, Namen `PGSIZE`, Kreis `pgCirc`): 1 sehr groß ① Ⓐ Ⓦ (Zeichen im Kreis), 2 groß (1) (A) (W), 3 mittel 1 A W,
  4 klein ⓘ ⓐ ⓦ (Zeichen im Kreis, neu), 5 sehr klein (i) (a) (w), 6 kleinste i a w. Korrekturen auf Größe 2 und 3 großgeschrieben; Leicht-Prognosepunkte
  `PGK[…].l` = (A)/(B)/(C). Kreis-Labels (`lab()` mit `c`) gibt es für Größe 1 und 4; im Text `frHtml` ebenso (`C1`).
  „Fehler finden“: Hauptwellen 1, A (wie Größe 3), Subwellen (i)–(v) (fest im Text, Schreibweise wie Größe 5); „Subwellen zählen“ siehe eigenen Abschnitt
  (seit 02.12.2026 ohne Klammern, Plakette Größe 2). Die Freitext-Prüfung
  versteht römische Ziffern (`NUM` in `fehler-text.js`), die Texte der Subwellen-Regeln in `fehler-schluesselwoerter.json` nennen (ii), (iii) usw.
- Sichtbarkeit beim Zoom gestaffelt: Größe 1 immer; sonst müssen die Wellen einer Zählung im Schnitt 18/20/22/24/26 px (Größe 2–6) breit sein und die
  Zählung darüber sichtbar (laufende und ausgewählte Zählung immer). Testzugriff `PGS.vis()` = {Zählung: sichtbar}. Schrift 12 px ab Größe 3, 11 px ab 4.
  `frSeries` ordnet die Zählungen über alle Größen 1…`PGMAXL` (vorher fest 1–5: eine Zählung der Größe 6 bekam keine übergeordnete).
- Legende `details.pglg` „① sehr groß · (1) groß · 1 mittel · ⓘ klein · (i) sehr klein · i kleinste“, am Handy eingeklappt.
- Ein Punkt einer laufenden Zählung wird **immer** gesetzt (seit 26.11.2026 abends, Video aus „Eigenen Chart prüfen“): `frRelevel` nimmt nichts mehr
  zurück, `frAdd` entfernt den Punkt nicht mehr. Bräuchte die Verschachtelung eine siebte Größe, werden die Größen auf 6 begrenzt und es kommt nur der
  Hinweis `FRTOO` („Mehr als sechs Wellengrößen werden nicht unterstützt. Die feinste Zählung hat vorläufig die kleinste Größe.“). Ebenso beim Start
  einer neuen Zählung in einer Welle der Größe 6 (`frMeta` `over`) und nach dem Ziehen. Nur „Welle auswählen + Zählweise“ an einer Welle der Größe 6
  setzt nichts (Hinweis, auch in der Auswahl-Karte). Ursache im Video: Rechts neben der hervorgehobenen Welle lag eine Nachbar-Zählung mit Unterteilung;
  iv/v machten sie zur Unterteilung der laufenden Zählung, ihre Unterteilung hätte eine Größe mehr gebraucht.
- Größer/Kleiner (seit 26.11.2026 abends): schwebende Leiste direkt am gewählten Label im Chart (`frSelBar`, `foreignObject` im SVG, Klasse `.pgsb`,
  Knöpfe `[data-sb="big|small|del"]`, Klick über `svg.onclick`, `frSize(c, d)`), mit Löschen; Platz über/unter/neben dem Label mit der geringsten
  Überdeckung anderer Labels und Punkte. Nicht mehr in der Karte unter dem Chart.
- Test: `node tests/groessen-leiste.js [Runden]` (Playwright, Handy/iPad/PC, rund 60 s bei 3 Runden): Video-Fall mit zufälliger Verschachtelung und mit
  echten Tipps, Nachbau mit Nachbar-Zählung (Tiefe `PGMAXL`; die Version davor zeigte dort genau die Meldung aus dem Video und setzte nichts), Größe 7,
  Leiste mit echten Tipps (Lage, Kleiner/Größer/Löschen, Labels). `tests/wellengroessen.js` prüft Schreibweise, Farben, Kontrast und Legende für sechs Größen.
- Reihenfolge frei (`frRelevel` nach jedem Punkt und nach dem Ziehen, `frNormLev`): Die Größe folgt aus der Verschachtelung, nicht aus der
  Reihenfolge. Liegt eine bestehende, nicht kleinere Zählung ganz in einer Welle der geänderten Zählung, rückt sie samt Unterteilungen darunter
  (die neue wird größer); beginnt eine neue in einer Welle einer bestehenden, ist sie eine Größe kleiner (`frMeta`); schließt sie an, gleich groß.
  Läuft eine Unterteilung über ihre Welle hinaus (nicht die offene nächste Welle), bekommt sie vorläufig die Größe der überschnittenen Zählung,
  über dem Chart steht dann der Hinweis „überschneiden sich nur teilweise …“ (`frConfNote`, `.pgconf`, aus `out.conf`). Danach ist die größte
  Zählung immer Größe 1, die Labels stellen sich um. „Zurück“ stellt die Größen vor dem Punkt her (`cm0` am Punkt).
- Von Hand: Auswählen, Zählung antippen, „Größer“/„Kleiner“ in der Leiste am Label (`frSizeUI` liefert die Knöpfe für `frSelBar`) verschiebt die Zählung
  samt Unterteilungen um eine Stufe; gesperrt bei Größe 1 bzw. wenn die feinste Unterteilung schon Größe 6 ist oder die Zählung die einzige größte ist.
- Am Handy ist die Leiste unten in Schwer rund 175 px hoch, mehr als der Abstand von `main` (120 px), und verdeckte die Legende: Chart-Bildschirme
  (`main:has(#pgc)`, unter 840 px) haben unten fest 210 px. Nicht nachmessen: Ein gemessener Abstand ließ die Seite beim Tippen verrutschen
  (`tests/schwer-touch.js` griff beim Ziehen das falsche Label).
- Test: `node tests/wellengroessen.js [Runden]` (Playwright, Handy/iPad/PC, rund 3 s je Gerät und 4 Runden): Schreibweise, Zählungen mit 1–6 Größen
  in zufälliger Reihenfolge (Start in der Welle bzw. Auswahl + Zählweise), Labels und Punktfarben je Größe, Größe 6, Löschen einer mittleren Größe
  mit Rückgängig, Zoom-Staffelung, Kontrast, Legende, Reihenfolge frei (erst Subwellen, dann darüber; erst groß, dann klein; gemischt über drei
  Größen; teilweise Überschneidung mit Hinweis; Größer/Kleiner), Leicht großgeschrieben.

### Schwer: Wellengrößen festhalten (Stand 12.11.2026, seit 27.11.2026 ergänzt durch „Reihenfolge frei“ oben)
Die Größe wird beim Start einer Zählung festgelegt und in `FR.cm[c] = {lev, par, pk}` gespeichert und danach von `frRelevel` angepasst:
1. Die erste Zählung ist Größe 1 (bis 26.11.2026 blieb sie immer die größte Welle).
2. Im Auswahlmodus Welle antippen (Endpunkt; wird hervorgehoben), dann Zählweise wählen: Unterteilung genau eine Größe kleiner,
   Start automatisch am Start dieser Welle (`frStartSub`). Für die nächste, noch offene Welle gibt es einen eigenen Knopf.
3. Ohne Auswahl (`frMeta`): beginnt die Zählung in einer Welle einer bestehenden Zählung, ist sie eine Größe kleiner;
   sonst dieselbe Größe wie die Zählung, an die sie anschließt.
4. Löschen einer Zählung: ihre Unterteilungen bleiben und rücken eine Größe auf (mit Rückgängig).
`frSeries` sucht nur noch die übergeordnete Zählung (gewählt oder die Welle einer Zählung genau eine Größe größer).
Überschneiden sich zwei gleich große Zählungen, meldet die Prüfung das.

### Schwer: Prüfung von Unterteilungen (Stand 14.11.2026)
- Erreicht der letzte gesetzte Punkt einer Unterteilung das Ende ihrer übergeordneten Welle, muss die Unterteilung vollständig sein
  (alle Labels der Zählweise, z. B. ZZ-1/WC-1: Welle C fünfteilig). Sonst Befund am letzten Punkt, z. B. „Welle (c) endet hier,
  ihre Unterteilung braucht noch Welle 4 und 5“ (`frCheck`, Schleife über `kids`). Läuft sie über das Ende hinaus, ebenso.
- Seit 26.11.2026: Unterteilungen, die nur aus dem Start bestehen, werden nicht geprüft (vorher meldete die Richtungsprüfung ohne erste Teilwelle
  „falsche Richtung“). Text der Richtungsprüfung: „… beginnt in die falsche Richtung: Die erste Teilwelle läuft gegen die Welle. Sie muss in
  dieselbe Richtung laufen wie die Welle selbst.“ Befunde zu Unterteilungen tragen `S`, `k`, `sub`, `pids` (Hervorhebung).
- Eine Unterteilung, die vor dem Ende der übergeordneten Welle aufhört, bleibt als angefangene Zählung erlaubt. Fehlt nur das letzte
  Label und liegt der letzte Punkt vor dem Wellenende, endet sie wie bisher am Ende der Welle darüber (`endImpl`).
