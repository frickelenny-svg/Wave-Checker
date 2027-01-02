# Community (Chats): Übersicht zum Weiterarbeiten

Neu am 30.11.2026 (Lenny). Vorlage: klickbarer Prototyp „Community · Prototyp“ auf dem Design-Canvas
(https://claude.ai/artifact/MGFUNmmWnvDRy3bbXS6iFe, `project/Community.dc.html`). Gestaltung: DESIGN.md, Abschnitt „Community“.

**Freigeschaltet seit 30.11.2026** (siehe „Freigeschaltet“ unten). Schalter `APP_CFG.community` in `js/konfig.js` (`CM_ON`; false = Insel, Reiter, Teilen-Knopf und Link
„Community-Regeln“ wieder weg). Insel unten rechts am PC/iPad, Reiter „Community“ in der Tab-Leiste am Handy, Schritt in der Einführung, `pathMark('community')`. `?community=1` öffnet sie
direkt (`CM_DIRECT`, Ziel des Anmelde-Links aus der E-Mail). Kein Tutorial „So geht's“. Backend Supabase (Frankfurt), Publishable Key in `CM_CFG`; ein Secret Key steht nirgends im Code.

## Aufbau
| Teil | Datei |
|---|---|
| Tabellen, Regeln (Row Level Security), alle Schreib- und Lesefunktionen, Storage-Bucket | `supabase/schema.sql` |
| Verbindung: Einstellungen `CM_CFG`, supabase-js laden (`cmSb`), Aufrufe (`cmRpc`), Fehlertexte (`cmErrText`), Gast-Anmeldung (`cmAuth`), Bot-Schutz-Haken (`cmCaptcha`), E-Mail-Link (`cmMailLink`), Anmelde-Code (`cmOtpCheck`), Bilder (`cmShrink`, `cmUpload`), Links (`CM_LINK`) | `js/community/daten.js` |
| Oberfläche: `community()`, Chat-Liste `cmList`, Chat `cmFeed`, Beitrag `cmPost`, Schreiben `cmCreateHtml` (eigene Ansicht, seit 01.12.2026)/`cmPublish`, Kommentare `cmComment`, Melden `cmReport`, Upranken `cmUprank`, Moderation `cmAdmin`, Blätter `cmSheet`, geteilte Zählung `cmShareCount` | `js/community/community.js` |
| Knopf „In Community teilen“ im Ergebnis von „Eigenen Chart prüfen“ (nur mit `?community=1`) | `js/modi/prognose.js` (`#occm`) |
| Start mit `?community=1` | `js/start.js` |
| Geteilte Zählung live zeichnen (Feed, Beitrag, Chat-Karte, Vollbild mit Steuerung wie „Eigenen Chart prüfen“ und „Original ausblenden“): `zlSvg`, `zlFill`, `zlOpen`, `zlCandles`, `zlPath`, `ZLD`, Testzugriff `ZLS` | `js/chart/zaehlung.js` |
| Lernfortschritt im Konto (seit 03.12.2026): `fsRun`, `fsSoon`, `fsLogin`, `fsReset`, Server `progress_save` | `js/community/fortschritt.js` |
| Freunde und Privatchats: @Name, Freunde (Chats · Anfragen · Suchen), Person+ an Beiträgen, Chat mit Echtzeit und Anhängen, gemeldete Chats in der Moderation (`dmBtn`, `dmHandle`, `dmFriends`, `dmPa`, `dmChat`, `dmLive`, `dmFile`, `dmAdmHtml`) | `js/community/freunde.js` |
| Edge Function Löschjob der Privatchat-Dateien (90 Tage) | `supabase/functions/dateien-aufraeumen/index.ts` |
| Push-Mitteilungen und installierbare Web-App (seit 02.12.2026, Abschnitt unten) | `js/community/mitteilungen.js`, `sw.js`, `manifest.webmanifest`, `supabase/functions/push-senden/index.ts` |
| Prognosen mit Auswertung und Trefferquote (seit 05.12.2026, Abschnitt unten) | `js/community/prognosen.js`, `supabase/functions/prognosen/index.ts` |
| Nutzungsstatistik: Erfassung und Admin-Seite „Statistik“ (seit 05.12.2026 nachts, Abschnitt unten) | `js/community/erfassung.js`, `js/community/statistik.js` |
| Tägliche Abfrage gegen die Inaktivitäts-Pause, seit 01.12.2026 auch der Löschjob | `.github/workflows/supabase-ping.yml` |

- supabase-js (2.115.0, seit 30.11.2026 im Projekt als `js/community/supabase-js.js`, kein CDN mehr) wird erst geladen, wenn die Community geöffnet wird. Der übrige Teil der App bleibt ohne Server.
- **Alles Schreiben läuft über Datenbank-Funktionen** (`post_create`, `comment_create`, `post_delete`, `comment_delete`, `report_create`,
  `profile_set_name`, `sync_level`, `uprank`, `admin_*`). RLS ist auf jeder Tabelle an, es gibt nur Lese-Regeln; direkte Schreibzugriffe über
  die API sind für alle verboten. Gelesen wird über `channel_list`, `post_list`, `post_get`, `community_me` (Hidden-Regeln gelten auch dort).
- **Neue Regeln gehören in `supabase/schema.sql`, nicht nur in den Browser.** Die Datei ist mehrfach ausführbar; Änderungen muss Lenny erneut im SQL Editor ausführen, geänderte Edge Functions neu deployen.
- **Funktionen, die `_me`/`_acct`/`_profile` aufrufen, nie `stable`** (Grund: „Private Prognosen“, Fehlersuche).
- Fehler kommen als Code aus `raise exception` (`limit_post`, `need_rank`, `no_links` …) und werden in `cmErrText` zu Sätzen.
- Im Browser nur der öffentliche Publishable Key, geschützt durch RLS. Edge Functions (eigene Secrets): `gast-schreiben` (Turnstile), `dateien-aufraeumen`, `push-senden` (seit 02.12.2026, Push-Mitteilungen), `prognosen` (seit 05.12.2026, Kursquellen und Auswertung, Secret `TWELVEDATA_KEY`).

## Bereiche und Rechte
| Bereich | Kanäle | Lesen | Posten und Kommentieren |
|---|---|---|---|
| Elliott-Wellen lernen | # Fragen & Antworten | alle, ohne Anmeldung | alle, auch Gäste |
| Allgemein | # Aktien, # Crypto, # Rohstoffe | alle | alle, auch Gäste |
| Gold+ | # Aktien, # Crypto, # Rohstoffe | alle | nur Konten mit Rang Gold oder höher (`channels.min_rank` = 3) |

Beiträge: Titel, Text und entweder ein Bild oder eine geteilte Zählung oder nur Text. Kommentare darunter.
- Beitrag verfassen (seit 01.12.2026, Lenny, Vorbild X/Discord; Gestaltung DESIGN.md): `cmCreateHtml` ist eine eigene Ansicht `.cmcw` ohne Kopfzeile
  (CSS `main:has(.cmcw) header`) und ohne Tab-Leiste (`tabSync`). Art des Beitrags folgt aus dem Anhang (`CMS.form.kind` 'text'/'image'/'count'),
  Chat-Auswahl `CMS.chpick`, Abbrechen mit Eingaben über das Blatt `discard` (`cmCancel`, `cmDirty`, `cmDiscard`), Handy folgt dem `visualViewport`
  (`cmVV`). Eingaben landen sofort in `CMS.form` (oninput). Test nur dieses Teils: `TEIL=verfassen node tests/community.js` (rund 50 s):
  Leiste, Posten erst mit Titel, Chat vorgewählt und wechseln (Gold+ gesperrt), Text-, Bild- und Zählungsbeitrag, Anhang entfernen,
  Abbrechen mit/ohne Rückfrage, Handy/iPad mit halbem sichtbarem Bereich (Tastatur), Layout Handy/PC, Kontrast hell/dunkel.

## Geteilte Zählungen live (seit 03.12.2026, Lenny)
- Eine Zählung wird als **Bild ohne Labels** (`ocRaw`, das zugeschnittene Original) plus **Daten** (`ocData`: Punkte [id, Zählung, Größe, Label, Zeit, Preis],
  Wellengrößen, Fehler, Invalidierungslinien, hervorgehobene Wellen, Prüfergebnis `res.state` und je Zählung eine Zeile `res.rows`) gespeichert.
  Die Daten hängt `post_count_set(p_post, p_data)` nach dem Posten an (`posts.count_data`; nur Autor, nur Art `count`, nur einmal, binnen 15 min,
  höchstens 16000 Zeichen, keine Links). So bleibt die Edge Function `gast-schreiben` unverändert. Kennt der Server die Funktion noch nicht
  (Probe mit `p_post` 0 vor dem Hochladen), wird wie früher das flache PNG mit Labels geteilt.
- Gezeichnet mit `zlSvg` (`js/chart/zaehlung.js`), denselben Labels, Farben, Stapeln (`labFit`) und Linien wie „Eigenen Chart prüfen“. Feed und Beitrag:
  ganzes Bild, Seitenverhältnis bleibt. Antippen öffnet das Vollbild `.zlv` (✕/Esc; kein Bearbeiten). Stand 04.12.2026 siehe nächster Abschnitt.
- Prüfergebnis als Karte `cmCheckCard`: „✓ Zählung regelkonform“ / „Subwellen prüfen“ / „✗ Regelverstoß“, darunter je Zählung eine Zeile
  (`.cmrows`), ohne den Satz doppelt. Alte Beiträge (flaches Bild) werden ganz gezeigt (`object-fit:contain`).
- Testzugriff auf die Daten `PGS.data()`; die Zeilen `IMG.res.rows` kommen aus `imgVerify`. Stapel der Labels: [chart-bedienung.md](chart-bedienung.md), „Stapelregel“.
- Dafür muss schema.sql gelaufen sein (`posts.count_data`, `post_count_set`), die Edge Function bleibt unverändert; ohne das wird ein flaches Bild geteilt.
- **Jeder Chart steht für sich (seit 02.01.2027, Lenny):** `zlFill` und `zlOpen` zeichnen über `zlDraw`: ganz, sonst ohne nachgezeichnete Kerzen, sonst nur das Bild
  ohne Labels (Maße über `zlDim`). `cmCheckCard` zeigt nur vollständige Zeilen, `cmChk` kennt nur `ok`/`warn`/`bad`, alles andere ist „Nicht geprüft“.
  Den Aufbau prüft `_count_ok` in schema.sql (für `post_count_set`, `dm_send`, `chart_save` samt Vorlage und `counter_set`): Pflicht sind nur Breite und Höhe, ältere Zählungen bleiben gültig.
  **Bekommt `ocData` ein neues Feld oder eine neue Zählweise, `_count_ok` mitziehen.** Test: `node tests/chart-robust.js` (rund 20 s).

## Geteilte Charts besser lesbar (seit 04.12.2026, Lenny, Video: fremde Zeichnungen im Bild überdeckten die Zählung)
Gilt für Feed, Beitrag, Chat-Karte und Vollbild (alles `zlSvg`/`zlOpen` in `js/chart/zaehlung.js`).
- **Drei Größen ohne Zoom** (`ZLTOP` = 3): Vorschau und Vollbild beschriften Größe 1–3; Größe 4–6 erscheinen erst beim Hineinzoomen im Vollbild
  (gestaffelt wie in `progn`: Wellenbreite im Schnitt 18/20/22/24/26 px, Größe darüber sichtbar). Keine Überlappung: Plaketten im Stapel 22 px
  auseinander (20 px hoch), zwischen Stapeln Luft; passt ein Stapel nicht, entfällt zuerst die kleinste Größe (Größe 1 bleibt), Subwellen weichen
  höchstens 30 px aus. Punkte außerhalb der Ansicht (auch oben/unten) bekommen kein Label (im Video sammelten sie sich am Rand). Behoben: Die
  Ausweichlage wurde mit 15 px je Schritt geprüft, aber nur mit 1 px je Schritt gezeichnet.
- **Steuerung im Vollbild wie „Eigenen Chart prüfen“**: Mausrad ohne Taste streckt/staucht nur die Zeitachse um die Maus, waagerechtes Wischen
  (Trackpad) verschiebt, Strg/Cmd + Mausrad (auch Trackpad-Zusammenziehen) und + / − (Knöpfe und Tasten) zoomen in alle Richtungen, Ziehen mit der
  linken Maustaste bzw. einem Finger verschiebt, zwei Finger zoomen, „Ansicht zurücksetzen“ (Knopf, Taste 0), Doppelklick/Doppeltipp hinein bzw.
  zurück. Zeit und Preis haben eigene Maßstäbe (`ZLV.sx`, `ZLV.sy`); nie kleiner als die Startansicht, verschieben nur bis zur Bildkante.
  Unter der Fläche der Streifen „↔ Zeitachse ziehen“ (`.zlax`, Lenny: am Handy ließ sich nicht strecken): dieselbe Komponente wie in „Eigenen Chart prüfen“
  und „Wie geht es weiter?“ (`axStrip`, `axF`, `axDrag` in `js/chart/zeichnen.js`, seit 04.12.2026 aus `progn` herausgelöst): Finger bzw. Maus nach rechts
  strecken, nach links stauchen (um die Stelle, an der man ansetzt), Doppeltipp = Startansicht.
- **„Original ausblenden“** (Regler 0–100 % in der Leiste des Vollbilds, `localStorage` `waveChecker.zlFade`): weiße Fläche über dem Bild, darüber
  die nachgezeichneten Kerzen (`zlCandles`, gleiche Regeln wie `ocCandles`, aus `path_data`/`zlPath`) und die Zählung; ab 50 % helle Farben auch im
  dunklen Design (`.zlvc.zlw`, dieselben Werte wie `.ocw`). Der Verlauf kommt aus `ZLD[id].path` (Beitrag: `post_get`, Chat-Karte: `chart.path`,
  Vorschau beim Verfassen) bzw. wird erst bei Bedarf geholt (`ZLD[id].pathLoad`: Feed über `post_get`, Galerie über `chart_get`). Ohne Verlauf (ältere
  Beiträge) steht „Für diesen Chart gibt es keine nachgezeichneten Kerzen.“
- **„Vergrößern“** (`.zlgo`, Symbol `ICON.expand`) unten rechts am Bild in der Feed-Vorschau öffnet das Vollbild (nicht den Beitrag).

## Zahl neben den Chats = ungelesen (seit 04.12.2026, Lenny)
**schema.sql muss dafür erneut im SQL Editor laufen** (Tabelle `channel_seen`, `channel_unread`, `channel_seen_set`, `_seen_ts`). Ohne das: keine Zahlen.
- Zahl neben einem Chat = Beiträge und Gegenzählungen **anderer** seit dem letzten Besuch dieses Chats (ausgeblendete zählen nicht); keine neuen = keine
  Zahl; nur Chats mit Ungelesenem sind fett (`.cmch.has`, Zahl `.cmun`). Startseite „x neu“ bzw. roter Punkt am Reiter = Summe (`CMNEU`).
- Chat öffnen (`cmFeed` → `cmSeenNow`) setzt die Zahl auf 0: sofort im Browser, dann `channel_seen_set` (Zeit des Servers; Konten speichern sie in
  `channel_seen`). Die Chat-Liste allein setzt nichts mehr zurück (vorher: Besuch der Liste = alles gesehen).
- `channel_unread(p_seen, p_init)`: `p_seen` = Besuche aus dem Browser (`waveChecker.commSeen` = `{t: {Chat: Zeitpunkt}, i: erster Start}`; das alte
  Format `{n: Anzahl}` wird nicht mehr gelesen), Konten: je Chat der spätere Zeitpunkt aus Browser und Konto, im Konto gespeichert, also auf allen
  Geräten gleich. Chat ohne bekannten Besuch zählt ab dem ersten Start auf dem Gerät (`p_init`; beim allerersten Mal ist nichts neu). Der erste Start
  ist kein Besuch und überdeckt nie den Stand im Konto (sonst wäre auf einem neuen Gerät nach der Anmeldung alles gelesen). Gäste: nur der Browser.
- Startseite: dieselbe Abfrage per REST (`cmUnread(true)`), mit gespeicherter Sitzung (`cmTok`, nur solange gültig) als Bearer, damit Konten ihren
  Stand aus dem Konto bekommen. Damit fragt die Startseite `channel_list`, `post_list` und `channel_unread` ab.
- Fallstrick (behoben vor dem Veröffentlichen): `least(NULL, now())` ist in Postgres `now()`, nicht NULL; deshalb klemmt `_seen_ts` die Zukunft selbst.
- Datenschutz: Für Konten wird je Chat der Zeitpunkt des letzten Besuchs gespeichert (gelöscht mit dem Konto). Steht in der Datenschutzerklärung,
  Abschnitt Community, Absatz zur Startseite (04.12.2026, Lenny; Stand bleibt 4. Dezember 2026).

## Chart-Galerie, Teilen und Gegenzählungen (seit 04.12.2026, Lenny)
**schema.sql muss dafür erneut im SQL Editor laufen** (neue Tabellen `charts` und `post_counts`, Spalten `posts.path_data` und `dm_messages.chart`,
privater Bucket `charts`, neue Funktionen `chart_*`, `counter_set`, `counter_delete`, `chart_upload_ok`, geänderte `post_count_set` (dritter Parameter
`p_path`) und `dm_send` (siebter Parameter `p_chart`), `post_get` mit `path` und `counter_list`, `report_create`/`admin_reports`/`admin_release` mit
Typ `counter`). Edge Functions bleiben unverändert (Push bei einem geteilten Chart: „hat ein Bild gesendet“). Ohne neues Schema: „Diese Funktion ist auf
dem Server noch nicht eingerichtet“ beim Speichern, Beiträge werden wie bisher geteilt (ohne Verlauf).
- **Meine Charts** (`js/community/galerie.js`, nur Konten): Knopf „Speichern“ in „Eigenen Chart prüfen“ vor und nach dem Prüfen (`#ocgal`, `glSave`).
  Gespeichert werden das Bild ohne Labels (JPEG ≤ 380 KB, Bucket `charts`, `<Nutzer-ID>/<Datei>`), die Zählung (`ocData`, vor dem Prüfen ohne `res`),
  der erkannte Verlauf samt Kerzen (`glPathOut`: Hoch/Tief als Int16 base64, nachgezeichnete Spalten, Kerzen als Zahlenreihen), Prüfstatus, Titel
  (Vorschlag „<Muster> · <Datum>“), Datum. Ein geöffneter Chart (`IMG.gal`) wird beim Speichern ersetzt, nicht neu angelegt. Gäste: Blatt „Melde dich an,
  um Charts zu speichern“.
- Galerie `charts()` (aus „Eigenen Chart prüfen“ und dem Konto-Teil des Rang-Blatts `#rkgal`): Kacheln mit Live-Vorschau (`ZLD['g'+id]`, `zlSvg`),
  Titel, Datum, Status (`cmChk`, „Nicht geprüft“ = `none`), Öffnen (`glOpen`: Bild laden, `glPathIn`, keine neue Bilderkennung, Zählung über
  `progn({img, count})` wiederhergestellt; eine unfertige letzte Zählung läuft weiter), Teilen, Umbenennen, Löschen. Höchstens 50 (`limit_charts`;
  Upload-Regel höchstens 55 Dateien), ab 45 Hinweis, bei 50 „Lösche alte Charts, um neue zu speichern“. Blätter der Galerie liegen über der Seite
  (`glSheet`, Klasse `.cmsheet .glsheet`), die laufende Zählung bleibt.
- Rechte: `charts` nur für den Besitzer lesbar (RLS), geschrieben nur über `chart_save`/`chart_rename`/`chart_delete`; Bilder nur über signierte Links des
  Besitzers. Geteilt wird **immer eine Kopie**: an Freunde `dm_send(…, p_chart = {title, count, path, state})` mit dem Bild als Datei im Bucket `dm`
  (90-Tage-Regel; danach bleibt nur der Titel, `dm_files_gone`), als Beitrag über „Neuer Beitrag“ (`cmShareCount` mit `path`, `post_count_set(…, p_path)`).
- Chat-Karte `dmChartHtml` (`.dmb.dmchart`): Vorschau mit Labels, Titel, Status; Antippen = Vollbild `zlOpen` (gleiche Komponente wie bei Beiträgen,
  mit Titel und bei fremden Charts Knopf „Eigene Zählung erstellen“ über `ZLD[id].act`).
- **Eigene Zählung erstellen** (`glMine`, Quelle in `GLSRC`): Chat-Karte, Beitrag, Gegenzählung, Vollbild. Legt eine Kopie in der eigenen Galerie an
  (gleiches Bild, leere Zählung, `tmpl_data` = fremde Zählung, `tmpl_by` = @Name, `origin_*`, Titel „<Original> · meine Zählung“) und öffnet sie in
  „Eigenen Chart prüfen“; Kerzen des Originals werden übernommen (`path`). Schalter `#chtpl` „Zählung von @Name als Vorlage einblenden“ (aus beim Öffnen):
  `glTpl` zeichnet sie grau, gestrichelt, blass, `pointer-events:none`.
- **Gegenzählungen** (`post_counts`, je Konto und Beitrag eine): „Gegenzählung posten“ unter fremden Beiträgen mit Zählung (Konten, die dort kommentieren
  dürfen) legt die Kopie mit `counter_post` an; nach dem Prüfen hängt „Gegenzählung posten“ (`#ocgal`) sie mit `counter_set` an (zählt wie ein
  Kommentar zum Tageslimit) und öffnet den Beitrag mit ihrem Reiter. Reiter `cmTabs` „Original · @Name …“ (`CMS.ptab`), Chart und Ergebnis-Karte je Reiter.
  Löschen (eigene, Admin mit Protokoll) und Melden wie Kommentare (`target_type` `counter`, ab 3 Meldungen ausgeblendet, Moderation zeigt „Gegenzählung“).
- Konto löschen entfernt auch die Bilder im Bucket `charts` (Browser) und die Zeilen (`on delete cascade`).
- Tests: `node tests/galerie-db.js` (ohne Browser, rund 2 s) und `node tests/galerie.js` (Playwright, zwei Konten, Handy/iPad/PC, rund 100 s).
- Sichtbarer seit 07.12.2026 (Lenny fand die Knöpfe nicht): nur an Beiträgen mit geteilter Zählung aus „Eigenen Chart prüfen“ (nicht an reinen Bildern, nicht am
  eigenen Beitrag). Im Beitrag Kasten `.glmbox` „Siehst du es anders?“ mit „Gegenzählung posten“ (auch für Gäste, `glMine` bittet um Anmeldung) und „Eigene
  Zählung erstellen“; im Feed Hinweis `.cmgz` „Gegenzählung möglich“.
- Datenschutzerklärung: Absatz „Chart-Galerie“ (Text 1:1 von Lenny) im Abschnitt Community, Abschnitt „Eigenen Chart prüfen“ um die Ausnahme ergänzt,
  `RECHT_STAND` 4. Dezember 2026.
- Nach Änderungen an `js/community/`, `schema.sql`, `ocData` oder der Galerie `tests/galerie-db.js` und `tests/galerie.js` zusammen mit `tests/freunde.js`, `tests/zaehlung-teilen.js` und `tests/community.js` laufen lassen.

## Fortschritt im Konto (seit 03.12.2026, Lenny)
- Angemeldet (nur Konten) werden `waveChecker.progress`, `.ranks`, `.daily`, `.rankNew` und `.quiz` (ohne Wiederholungsliste) in der Tabelle `progress`
  gespeichert (RLS an, keine Regeln, nur über `progress_save(p_data, p_mode)`, höchstens 60000 Zeichen, nur bekannte Schlüssel). localStorage bleibt
  Zwischenspeicher bzw. für Gäste der einzige Speicher.
- Zusammenführen auf dem Server (`_jmax`): Zahlen das Maximum, Wahrheitswerte oder, Texte (Datum) das größere, Listen die längere, Objekte mit
  verschiedenem `date` das neuere, sonst Schlüssel für Schlüssel. Modi: `pull` (Start der App), `save` (gebündelt 1,5 s nach jedem Speichern; Serie vom
  Gerät, sie darf enden), `merge` (erste Anmeldung auf diesem Gerät, `waveChecker.progSync`; Hinweis „Dein Fortschritt wurde zusammengeführt.“),
  `reset` („Fortschritt zurücksetzen“). Zwei Geräte gleichzeitig: jeder Wert behält den höheren Stand, nichts geht verloren. Nie im Tutorial.
- Abgeglichene Schlüssel: `FSKEYS` (`js/community/fortschritt.js`, auch `lang` und `einstieg`). Die Speicherfunktionen in `js/speicher.js`/`quiz.js` rufen `fsSoon`. **In FSKEYS-Werten keine Listen, die schrumpfen
  sollen** (`_jmax` nimmt die längere), und `fsRun` führt die Antwort mit inzwischen Geändertem zusammen (`fsMax`); Vorgeschichte: [raenge.md](raenge.md), „Neue Ränge“.
- Datenschutzerklärung Abschnitt 4 und Community ergänzt, `RECHT_STAND` damals 3. Dezember 2026. Ohne schema.sql (`progress`, `_jmax`, `progress_save`): Fortschritt nur lokal.

## Gäste
- Nur Spitzname (gemerkt in `localStorage` `waveChecker.commNick`), keine Anmeldung.
- Die „zufällige Geräte-ID“ ist eine **anonyme Supabase-Anmeldung** (`signInAnonymously`), erst beim ersten Posten, Kommentieren oder Melden.
  Die Sitzung liegt in `localStorage` `waveChecker.commAuth`. Vorteil gegenüber einer selbst erzeugten ID: Die Datenbank kennt die ID sicher
  (`auth.uid()`), niemand kann fremde IDs vorgeben, Supabase begrenzt neue Gast-Anmeldungen je IP (30 pro Stunde) und Turnstile lässt sich dort
  einhängen. Eigene Beiträge und Kommentare lassen sich von diesem Gerät aus löschen.
- Limits je Tag (Zähler `usage_day`, Löschen setzt nicht zurück): Gäste 5 Beiträge und 30 Kommentare, Konten 20 und 100. Bilder: höchstens
  15 Uploads je Tag, Bucket höchstens 256 KB; die App verkleinert vorher auf höchstens 1600 px und 200 KB (JPEG).
- Keine Links bei Gästen (Titel, Text, Name, Kommentar): `has_link()` in SQL und `CM_LINK` in JS, gleiche Regel (http, www., Domains mit
  üblichen Endungen wie .de .com .io .me).
- Grenze: Wer den Browser-Speicher löscht, bekommt eine neue Gast-ID (neue Limits, Sperre umgangen). Dagegen helfen die IP-Grenze von Supabase
  und Turnstile (Schritt 2).

## Konten und Ränge
- Anmeldung per E-Mail-Link ohne Passwort (`signInWithOtp`, Rückweg `?community=1`), seit 15.12.2026 zusätzlich per 6-stelligem Code aus derselben Mail
  (`verifyOtp` mit `type: 'email'`, auf jedem Gerät; Vorlagen mit `{{ .Token }}` in [email-vorlagen.md](email-vorlagen.md), Ablauf unten, „Anmeldung per 6-stelligem Code“). Google-Login später: Provider im Dashboard einschalten,
  Knopf im Anmelde-Blatt ergänzen (`signInWithOAuth`).
- Beim ersten Mal wählt man einen Namen (eindeutig unter Konten, 2–24 Zeichen). Gäste tragen ein Abzeichen „Gast“, damit niemand sich als Mitglied ausgibt.
- Rang nach Level der App: Bronze ab 5, Silber ab 20, Gold ab 35, Platin ab 55 (`rank_of_level`, `cmRankOf`). Beim Öffnen der Community wird das
  Level übernommen, wenn es gestiegen ist (`sync_level`, sinkt nie). **Das Level stammt aus dem Browser und ist nicht fälschungssicher**; dagegen
  hilft „Rang zurücksetzen“ in der Moderation.
- Upranken: Ein Konto hebt ein anderes Konto um eine Stufe, höchstens bis zum eigenen Rang (Knopf „↑ Upranken“ beim Namen, nur wenn möglich).
  Protokoll in `uprank_log` (wer, wen, von, nach, wann). Wirksamer Rang = höchstens `rank_cap`, sonst der höhere aus Level und Uprank.

## Anmeldung per 6-stelligem Code (seit 15.12.2026, Lenny)
**Dafür muss Lenny die Vorlagen „Magic Link“ und „Confirm signup“ in Supabase ersetzen ([docs/email-vorlagen.md](email-vorlagen.md), mit `{{ .Token }}`).** Ohne das: die App
zeigt das Code-Feld, die Mail enthält aber nur den Link (Anmeldung per Link geht wie bisher).
- Problem: Der Link meldet nur das Gerät an, auf dem man die Mail öffnet (Schul-Mail nur am iPad, Anmeldung am PC gestartet). Jetzt enthält dieselbe Mail einen Code.
- Anmelde-Blatt (`cmSheetHtml`, `acct`): „Anmelde-Mail schicken“ → „Wir haben dir eine E-Mail an … geschickt. Tippe auf den Link oder gib hier den 6-stelligen Code ein.“,
  Feld `#cmotp` (Ziffern-Tastatur, `one-time-code`, Einfügen mit Leerzeichen/Text, bei 6 Ziffern sofort geprüft), „Mit Code anmelden“, „Code erneut senden“ (`#cmotpre`,
  60 s gesperrt, `cmOtpTick` zählt ohne Neuzeichnen), „E-Mail ändern“ (Adresse bleibt im Feld). Prüfung `cmOtpCheck` = `verifyOtp({email, token, type:'email'})`.
- Meldungen (`cmOtpErr`): Supabase meldet falsch/abgelaufen/benutzt gleich (`otp_expired`); „abgelaufen“ nach `CM_CFG.otpMin` (60, wie „Email OTP Expiration“),
  sonst „stimmt nicht … aus der neuesten E-Mail“; nach `CM_CFG.otpMax` (5) falschen je Code gesperrt bis „Code erneut senden“; 429 „Zu viele Versuche in kurzer Zeit“.
- Danach `cmAfterLogin` (derselbe Weg wie nach dem Link, aus dem Beobachter in `community()`): Profil laden → `cmMeSave` übernimmt Fortschritt, Lernstand, Marathon-Ergebnis
  (`ewmClaimSoon`), Frage nach dem @Namen (seit 24.12.2026 nicht, wenn gerade ein Marathon-Ergebnis eingetragen wird: dann Rangliste mit Hinweis, docs/marathon.md).
- Getippte Adresse bleibt, auch wenn während des Tippens neu gezeichnet wird, z. B. weil die Chats fertig laden (`cmRender`, seit 31.12.2026, Lenny, Großtest). Test: `node tests/anmelde-feld.js`
  (Handy, iPad, PC, rund 5 s).
- Abmelden (`cmLogout`) lädt auch „Meine Charts“ und „Prognosen“ neu, damit nichts Privates stehen bleibt (seit 31.12.2026, Lenny, Großtest). Test: `node tests/abmelden.js`
  (Handy, iPad, PC, rund 5 s). Neue Seite mit Kontodaten: dort ebenfalls eintragen.
- Test: `node tests/anmelde-code.js` (Playwright, Handy 390/PC, Englisch, dazu echtes supabase-js gegen nachgebaute Auth-Antworten, rund 75 s).

## Moderation
- Melden mit Grund (Spam oder Werbung, Beleidigend, Falsche Anlageversprechen, Sonstiges mit optionaler Notiz), je Person und Inhalt einmal,
  nicht den eigenen. Ab 3 offenen Meldungen ausgeblendet (`hidden`), sichtbar nur noch für Autor und Admin.
- Admin-Ansicht (Knopf „Moderation“ in der Chat-Liste, nur für `profiles.is_admin`): alle gemeldeten bzw. ausgeblendeten Inhalte mit Gründen und
  Notizen; Freigeben (wieder sichtbar, Meldungen erledigt), Löschen (samt Bild), Gerät bzw. Konto sperren/entsperren, Rang zurücksetzen (Upranks weg,
  Rang auf 0 begrenzt, auch höheres Level hebt ihn nicht) bzw. Rang-Sperre aufheben, Ansehen. Admin kann außerdem in jedem Beitrag löschen und sperren.
  Alle Admin-Schritte stehen in `admin_log`.
- **Gesperrte Nutzer (seit 02.12.2026):** `admin_ban(p_user, p_ban, p_reason)` schreibt je Sperre eine Zeile in `ban_log` (Grund optional, bis 200 Zeichen,
  `since`, `until` = Entsperren; nur der Admin liest). Reiter „Gesperrt“ in der Moderation (`admin_banned`: alle gesperrten Konten/Geräte mit @Name bzw.
  Geräte-Kennung, zuletzt benutztem Namen `_last_name`, Datum, Grund; Entsperren mit Rückfrage). Profil-Blatt `cmUser` (`admin_user`) per Tipp auf einen
  Namen, nur für den Admin: „Gesperrt seit …“ bzw. „Früher gesperrt (… bis …)“. Sperren von vor dem 02.12.2026 bekommen beim Ausführen von schema.sql
  eine Zeile mit dem Datum aus `admin_log`.
- **Konto (seit 02.12.2026):** Konto und Anmelden stehen im Rang-Blatt der Kopfzeile (`rkAcctHtml`, `js/ui/raenge.js`), der Namens-Knopf oben in der
  Community entfällt. Das Rang-Symbol zeigt @Name aus `waveChecker.commMe` ({id, handle, next, email}, geschrieben von `cmMeSave` nach jedem
  `cmLoadMe`), die Kopfzeile fragt Supabase dafür nicht. Konto löschen (`cmAcctDelete`): eigene Bilder über die Storage-API, dann `account_delete()`
  (löscht `auth.users`, über `on delete cascade` Profil, Beiträge, Kommentare, Freunde, Privatchats).
- Oberfläche: Reiter „Meldungen · Wertungen · Gesperrt“ (`CMS.admTab`, `cmBannedHtml`; „Wertungen“ siehe [fehler-finden.md](fehler-finden.md)). Sperren über das Blatt mit Grund (`cmBan` → Blatt `ban` → `cmBanDo`),
  Entsperren mit `confirm`. Namen sind für den Admin Knöpfe zum Profil-Blatt (`cmWho`). **schema.sql muss dafür gelaufen sein** (`ban_log`, `admin_ban` mit drittem Parameter, `admin_banned`, `admin_user`,
  `_last_name`, `account_delete`). Rang-Symbol und Konto: [startseite-navigation.md](startseite-navigation.md), „Rang-Symbol = Konto“. Tests: `tests/konto.js`, `tests/community-db.js`.

## Einrichtung in Supabase (einmalig)
1. **Schema:** Dashboard → SQL Editor → New query → Inhalt von `supabase/schema.sql` einfügen → Run. Mehrfach ausführbar (für spätere Änderungen erneut).
2. **Gäste:** Authentication → Sign In / Providers → „Allow anonymous sign-ins“ einschalten → Save.
3. **Rückweg des E-Mail-Links:** Authentication → URL Configuration → Site URL `https://elliott-wellen-checker.vercel.app`, unter Redirect URLs
   `https://elliott-wellen-checker.vercel.app/**` hinzufügen (für lokale Tests zusätzlich `http://localhost:*/**`).
4. **Admin:** In der App Rang-Symbol oben rechts → „Anmelden“ → E-Mail-Link → @Namen wählen. Dann im SQL Editor (eigene Adresse):
   `update public.profiles set is_admin = true where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');`
5. **E-Mail-Versand:** siehe nächster Abschnitt (erledigt, Gmail-SMTP). Ohne eigenen Versand kommen Anmelde-Links nur an Adressen aus deinem Supabase-Team an.
6. **Wach halten:** GitHub → Actions → „Supabase wach halten“ → Run workflow (einmal von Hand testen). Läuft dann täglich 06:17 UTC.

## E-Mail-Versand
**Stand 01.12.2026: eingerichtet über Gmail-SMTP** (Lenny). Supabase → Authentication → Emails → SMTP Settings mit der Gmail-Adresse als Absender
und einem Google-**App-Passwort** (Host `smtp.gmail.com`, Port 465), Rate Limit 30 Mails pro Stunde. Lenny ist Admin (`profiles.is_admin`).
- Gmail erlaubt rund 500 Mails am Tag; 30 pro Stunde bleiben darunter.
- Wird das Passwort des Google-Kontos geändert oder das App-Passwort gelöscht, kommen keine Anmelde-Links mehr: neues App-Passwort erzeugen
  (Google-Konto → Sicherheit → App-Passwörter) und in Supabase eintragen.
- Bei vielen Nutzern später auf eine eigene Domain mit Resend umsteigen (unten), dann auch die Datenschutz-Notiz anpassen.

Der eingebaute Versand von Supabase ist nur zum Ausprobieren: sehr wenige Mails pro Stunde und nur an Mitglieder des eigenen Supabase-Teams.
Für echte Nutzer braucht die Community einen eigenen SMTP-Versand. Empfehlung: **Resend** (kostenlos 3.000 Mails im Monat, 100 am Tag).
Resend braucht eine **eigene Domain** (unter `vercel.app` kann man keine DNS-Einträge setzen); eine `.de`-Domain kostet wenige Euro im Jahr und
kann auch für die App selbst dienen (Vercel → Domains).
1. resend.com → Konto → Domains → Add Domain (z. B. `mail.deinedomain.de`) → die angezeigten DNS-Einträge (SPF/DKIM) beim Domain-Anbieter eintragen → Verify.
2. Resend → API Keys → Create (Recht „Sending access“). Den Schlüssel nirgends in den Code schreiben.
3. Supabase → Authentication → Emails → SMTP Settings → „Enable custom SMTP“: Host `smtp.resend.com`, Port `465`, Username `resend`,
   Password = der Resend-API-Key, Sender `community@mail.deinedomain.de`, Name „Wave Checker“ → Save.
4. Supabase → Authentication → Rate Limits → „Rate limit for sending emails“ z. B. auf 30 pro Stunde erhöhen.
5. Vorlagen zweisprachig (seit 09.12.2026): [email-vorlagen.md](email-vorlagen.md). Frühere deutsche Vorlage: Betreff „Dein Anmelde-Link für Wave Checker“, Text
   „Hallo, tippe hier, um dich in der Wave-Checker-Community anzumelden: <a href="{{ .ConfirmationURL }}">Anmelden</a>. Hast du das nicht angefordert, ignoriere die Mail.“
Ohne eigene Domain: Brevo (300 Mails am Tag kostenlos) erlaubt eine einzelne Absender-Adresse ohne Domain; Mails von einer Gmail-Adresse landen dann
aber oft im Spam. Mit Domain ist Resend die bessere Wahl.

## Bot-Schutz Cloudflare Turnstile (seit 01.12.2026)
Gast-Beiträge und Gast-Kommentare werden nur gespeichert, wenn ein gültiges Turnstile-Token dabei ist. Konten brauchen keins.
- Browser (`cmWrite` in `js/community/daten.js`): Gast schickt ab → `cmCaptcha()` lädt Turnstile (Site-Key `CM_CFG.turnstile`, Modus „Managed“,
  `appearance: interaction-only`: unsichtbar, nur bei Verdacht erscheint das Feld über dem Knopf, `#cmtsl`) → Token und Inhalt gehen an die
  Edge Function `gast-schreiben`.
- Edge Function (`supabase/functions/gast-schreiben/index.ts`): bestimmt den Gast aus seinem Supabase-Token, prüft das Token bei Cloudflare
  (`siteverify` mit dem Secret `TURNSTILE_SECRET`) und ruft erst dann `guest_post_create` bzw. `guest_comment_create` als Service-Rolle auf.
- Datenbank: Diese beiden Funktionen darf nur die Service-Rolle ausführen. Ruft ein Gast `post_create`/`comment_create` direkt über die API auf,
  kommt `need_captcha`. Limits, Links, Rang und Sperre prüft weiter die Datenbank.
- `CM_CFG.authCaptcha` bleibt `false`. Nur wenn zusätzlich Supabase Auth → Attack Protection → Captcha eingeschaltet wird, auf `true` setzen
  (dann auch ein Token bei Gast-Anmeldung und E-Mail-Link).

Einrichtung (einmalig, in dieser Reihenfolge):
1. Cloudflare → Turnstile → das Widget mit dem Site-Key `0x4AAAAAAGZfZIlKMzY-5E9W` → Hostnames: `elliott-wellen-checker.vercel.app` (für lokale Tests
   zusätzlich `localhost`), Widget Mode „Managed“.
2. Supabase → Edge Functions → Secrets (bzw. Project Settings → Edge Functions → Secrets) → Add new secret: Name `TURNSTILE_SECRET`,
   Value = Secret Key aus Cloudflare (Turnstile → Widget → Settings) → Save. Nirgends sonst eintragen.
3. Supabase → Edge Functions → Deploy a new function → Via Editor → Name `gast-schreiben` → Inhalt von `supabase/functions/gast-schreiben/index.ts`
   einfügen → Deploy. Danach in der Funktion unter Details bzw. Settings „Verify JWT with legacy secret“ / „Enforce JWT verification“ **ausschalten**
   (die Funktion prüft den Gast selbst) → Save. `SUPABASE_URL` und der Service-Schlüssel sind in Edge Functions automatisch vorhanden.
4. Supabase → SQL Editor → `supabase/schema.sql` erneut ausführen (ab jetzt schreiben Gäste nur noch über die Funktion).
Prüfen: `?community=1` öffnen, als Gast einen Kommentar schreiben. Supabase → Edge Functions → gast-schreiben → Logs zeigt den Aufruf.
Fehlerbilder: „Die Community ist gerade nicht erreichbar“ = Secret fehlt (`config`); „Der Bot-Schutz hat nicht geklappt“ = Token ungültig, falscher
Secret Key oder Hostname fehlt in Cloudflare; „Keine Verbindung“ = Funktion nicht deployt oder heißt anders.

## Freigeschaltet (30.11.2026)
- Schalter `APP_CFG.community` in `js/konfig.js` (= `CM_ON`). Insel im Hauptmenü (`js/ui/startseite.js`, links unter „Meine Ränge“), Station am
  Handy-Pfad (`STN` id `community`, letzte Station), Schritt im Wegführer. `?community=1` öffnet direkt (Anmelde-Link). Vorher geprüft: Turnstile live
  (Funktion eingerichtet, `guest_post_create` für Gäste gesperrt, Gast-Beitrag über Turnstile), Admin (Knopf „Moderation“), Keep-alive-Workflow aktiv,
  Melden/Ausblenden (`report_create` live, Tests mit dem echten Schema).
- Datenschutz: Supabase (Region Frankfurt) speichert Beiträge, Spitznamen, E-Mail-Adressen (Konten), zufällige Gast-IDs und Meldungen;
  Bilder liegen öffentlich lesbar im Bucket `community`. supabase-js kommt vom eigenen Server (seit 30.11.2026), erst beim Öffnen der Community.
- **Cloudflare Turnstile (für die Datenschutzerklärung, seit 01.12.2026):** Bot-Schutz von Cloudflare, Inc. Eingesetzt nur, wenn ein Gast (ohne Konto)
  in der Community einen Beitrag oder Kommentar abschickt; erst dann lädt der Browser das Skript von `challenges.cloudflare.com`. Cloudflare verarbeitet
  dabei u. a. IP-Adresse, Browser- und Geräteangaben (z. B. User-Agent, Sprache) und Verhaltenssignale, um Bots zu erkennen. Das Ergebnis-Token geht an
  unsere Edge Function, die es zusammen mit der IP-Adresse bei Cloudflare prüft. Zweck: Schutz vor Spam und automatisierten Beiträgen (berechtigtes
  Interesse). Angemeldete Mitglieder und reine Leser sind nicht betroffen. Anbieter: Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA;
  Übermittlung in die USA (Zertifizierung nach dem EU-US Data Privacy Framework vor dem Freischalten prüfen); Datenschutz: https://www.cloudflare.com/privacypolicy/
- **E-Mail-Versand über Google/Gmail (für die Datenschutzerklärung, seit 01.12.2026):** Wer sich per E-Mail-Link anmeldet, bekommt die Mail über den
  SMTP-Server von Gmail (Supabase übergibt sie an Google). Google verarbeitet dabei E-Mail-Adresse, Inhalt der Mail (Anmelde-Link), Zeitpunkt und
  technische Versanddaten; die Mail liegt zudem im Ordner „Gesendet“ des Gmail-Kontos. Zweck: Anmeldung ohne Passwort (Vertragserfüllung bzw.
  Einwilligung durch die Anforderung des Links). Gäste und reine Leser sind nicht betroffen. Anbieter in der EU: Google Ireland Limited, Gordon House,
  Barrow Street, Dublin 4, Irland; Übermittlung in die USA möglich (Google LLC, EU-US Data Privacy Framework); Datenschutz: https://policies.google.com/privacy
  Hinweis: Ein privates Gmail-Konto ist für geschäftliche Zwecke nicht vorgesehen und es gibt dafür keinen Auftragsverarbeitungsvertrag; bei einem
  gewerblichen Angebot besser Google Workspace (mit AV-Vertrag) oder einen Mail-Dienst wie Resend nutzen.

## Freunde und Privatchats (seit 01.12.2026)
Vorlage: `project/Freunde.dc.html` auf dem Design-Canvas (https://claude.ai/artifact/MGFUNmmWnvDRy3bbXS6iFe). Nur Konten; Gäste sehen „Melde dich an, um Freunde hinzuzufügen“.
- **@Name** (`profiles.handle`): 3–20 Zeichen A–Z, a–z, 0–9, _ , eindeutig ohne Groß/klein, reservierte Namen (admin, moderator, support, wavechecker, lenny …)
  gesperrt. Wird nach der Anmeldung einmal abgefragt (Bildschirm „Wähle deinen @Namen“, frei/vergeben live über `handle_check`, „Später“ möglich; beim
  nächsten Besuch fragt die App wieder). Konten ohne Anzeigenamen bekommen den @Namen auch als Namen. Ändern im Konto-Blatt („Dein @Name · Ändern“),
  höchstens alle 30 Tage (`handle_at`, Fehler `handle_wait`). Seit 02.12.2026 im Rang-Blatt der Kopfzeile („Konto · @Name · Ändern“).
- **Einstieg:** Freunde-Symbol (zwei Personen, seit 02.12.2026; vorher Sprechblase) oben in der Community (Chat-Liste, Chat, Beitrag, Moderation) mit rotem Zähler = offene Anfragen an mich + ungelesene Nachrichten
  von Freunden (`friends_badge`, auch in `community_me.badge`). Öffnet „Freunde“ mit Reitern Chats · Anfragen · Suchen.
- **Suche** (`user_search`): Teiltreffer im @Namen, höchstens 20, ohne mich und ohne Leute, die mich blockiert haben. Knopf je Treffer: Anfrage senden,
  Angefragt, Annehmen, Chat öffnen bzw. Blockierung aufheben.
- **Person +** (`user_rel`, `dmPa`): im Beitrag neben dem Namen des Verfassers und jedes Kommentators, nur bei Konten, nie beim eigenen Namen, nicht bei
  Blockierung. Person+ = anfragen (sendet sofort, Meldung), Uhr = angefragt, Sprechblase = Freunde (öffnet den Chat). Gäste: Anmelde-Blatt mit Hinweis.
- **Anfragen** (`friend_request`, `friend_accept`, `friend_decline` = ablehnen bzw. zurückziehen): höchstens 20 offene gesendete. Fragen sich zwei
  gegenseitig an, sind sie sofort Freunde. Unter „Anfragen“ auch „Gesendet“ (Zurückziehen) und „Blockiert“ (Aufheben).
- **Chat** (`dm_open`, `dm_list` = neueste 50 und gelesen, `dm_send`, `dm_read`): ein Chat je Paar, Schreiben nur unter Freunden ohne Blockierung,
  höchstens 60 Nachrichten pro Minute (`limit_dm`), 2000 Zeichen. Echtzeit über Supabase Realtime (Tabellen `dm_messages`, `friend_requests` in der
  Veröffentlichung `supabase_realtime`; Realtime liefert nur Zeilen, die RLS erlaubt). Nach dem Beenden der Freundschaft bleibt der Verlauf, Schreiben geht
  erst nach neuer Anfrage.
- **Anhänge:** Bilder (PNG/JPG/WebP, in der App auf JPEG ≤ 900 KB, 1600 px verkleinert) und PDF bis 5 MB (beginnt mit %PDF). Privater Bucket `dm`
  (5 MB, nur diese Typen), Pfad `<Chat>/<Absender>/<Datei>`. Hochladen nur in den eigenen Ordner eines Chats mit Freund, höchstens 50 Dateien am Tag;
  lesen (signierte Links, 1 Stunde) nur die zwei Teilnehmer.
- **Optionen ⋯:** Freundschaft beenden (`friend_remove`), Blockieren (`user_block`: Freundschaft und Anfragen weg, keine Anfragen/Nachrichten in beide
  Richtungen), Chat melden (`dm_report`, Gründe wie bei Beiträgen).
- **Moderation:** „Gemeldete Privatchats“ oben in der Moderation (`admin_dm_reports`): beide @Namen, Gründe, Notizen, die Nachrichten bis zur Meldung
  (höchstens 100) samt Dateien, Knöpfe „Erledigt“ (`admin_dm_resolve`) und Sperren. Andere Chats sieht der Admin nicht (keine Admin-Ausnahme in der
  Lese-Regel von `dm_messages`; Dateien nur bei offener Meldung).
- **Löschen:** Edge Function `dateien-aufraeumen` löscht täglich (GitHub Action) Dateien von Chats ohne Nachricht seit 90 Tagen und Dateien ohne
  Nachricht (älter als 1 Tag); die Texte bleiben („Bild gelöscht (90 Tage ohne Aktivität)“). Höchstens einmal pro Stunde (`dm_cleanup_claim`), jeder darf
  sie aufrufen. **Konto löschen** (weiter von Hand: Supabase → Authentication → Users → Delete user) entfernt per `on delete cascade` Profil, Anfragen,
  Freundschaften, Blockierungen und alle Chats des Kontos samt Nachrichten; die Dateien räumt derselbe Job am nächsten Tag ab.
- Keine Ende-zu-Ende-Verschlüsselung (bewusst). Datenschutzerklärung, Abschnitt Community: Absatz „Freunde und Privatnachrichten“ (Stand 1. Dezember 2026).

**Im Code:** Symbol `.cmfrb` in `cmMeBtn`, Zähler `CMS.badge` → `dmFriends`. @Name-Abfrage `dmHandle`, danach zurück zur vorigen Ansicht. Chat `dmChat` als eigene Ansicht `.cmdm` ohne Kopfzeile und Tab-Leiste.
`dmLive` abonniert `dm_messages` und `friend_requests`; neue Nachrichten werden angehängt (`dmAppend`), nicht neu gezeichnet. Signierte Links `dmSign`. Löschjob über `.github/workflows/supabase-ping.yml`.
- Fehlersuche (02.12.2026, Lenny: „@Fricke_Jr“ speichern meldete nur „Das hat nicht geklappt“): Ursache war, dass `schema.sql` mit dem Abschnitt
  „Freunde und Privatchats“ in Supabase noch nicht ausgeführt war (`handle_check`/`handle_set` und `profiles.handle` fehlten, PGRST202). Seitdem schreibt
  `cmRpc` jeden Fehler als `console.warn('[Community] <Funktion>:', Code, Text)` in die Konsole (warn, weil Regel-Fehler wie Limits erwartet sind und
  die Tests Konsolen-Fehler zählen); `cmMissing` erkennt fehlende Funktionen/Spalten → „Diese Funktion ist auf dem Server noch nicht eingerichtet“.
  @Name-Bildschirm: „✕ Name schon vergeben“, „✕ Ungültige Zeichen …“, „✕ Zu kurz …“, „✕ Verbindung fehlgeschlagen …“ (`DMHST`, `dmHdLocal`, `dmHdErrSt`).
  Die @Name-Zeile im Konto-Blatt erscheint nur, wenn die Datenbank das Feld kennt. Schnell prüfen, ob die Funktionen live sind: POST auf
  `/rest/v1/rpc/handle_check` mit dem Publishable Key (PGRST202 = schema.sql fehlt).

### Einrichtung in Supabase (einmalig, Lenny)
1. SQL Editor → `supabase/schema.sql` erneut ausführen (Tabellen, Regeln, Bucket `dm`, Realtime).
2. Prüfen: Database → Publications → `supabase_realtime` enthält `dm_messages` und `friend_requests` (macht das Schema; fehlt die Veröffentlichung,
   dort einschalten). Realtime muss im Projekt aktiv sein (Standard).
3. Edge Functions → Deploy a new function → Via Editor → Name `dateien-aufraeumen` → Inhalt von `supabase/functions/dateien-aufraeumen/index.ts` → Deploy →
   „Verify JWT“ / „Enforce JWT verification“ **ausschalten** → Save. Kein Secret nötig.
4. GitHub → Actions → „Supabase wach halten“ → Run workflow; im Schritt „Dateien der Privatchats aufräumen“ muss `{"removed":0}` (bzw. `skipped`) stehen.

### Tests
- `node tests/freunde-db.js` (ohne Browser, rund 2 s, 111 Prüfungen): @Name, Suche, Anfragen und Limit, Person+-Beziehung, Chat nur unter Freunden,
  Ungelesenes, Realtime-Veröffentlichung, Rate-Limit, Bucket-Regeln, Blockieren, Dritte lesen nichts, Melden/Admin, Löschjob, Konto löschen.
- `node tests/freunde.js` (Playwright, Handy/iPad/PC, rund 70 s, 347 Prüfungen): zwei Browser gleichzeitig (Anna, Ben), Echtzeit nachgebaut (neue Zeile an jeden
  Browser, dessen Nutzer sie laut RLS lesen darf): Gast-Hinweis, @Name live, Suche und Anfrage, Person+ am Beitrag, Zähler in Echtzeit, Annehmen, Chat in
  Echtzeit, Ungelesenes, Bild verkleinert, PDF, über 5 MB abgelehnt (App und Bucket), falsche PDF und andere Typen abgelehnt, Dritter liest nichts, Melden →
  Admin sieht nur gemeldete Nachrichten, Blockieren verhindert alles, Datenschutz-Absatz, Kontrast hell/dunkel.
- Nach Änderungen an `js/community/` oder `schema.sql` zusammen mit den Community-Tests laufen lassen.

## Übersetzen (DeepL) (seit 09.12.2026, Lenny)
**schema.sql muss dafür erneut im SQL Editor laufen** (Abschnitt „Übersetzen mit DeepL“: Spalten `lang` an posts/comments/dm_messages mit Trigger `_lang_trg`,
`_text_lang`, Tabellen `translations` und `translate_log`, `tr_source`, `tr_save`), dazu die Edge Function `uebersetzen` (Verify JWT aus) und das Secret `DEEPL_KEY`.
Ohne Function bzw. Secret meldet der Knopf „Übersetzen ist auf dem Server noch nicht eingerichtet“, sonst ändert sich nichts.
- **Was:** Beiträge (Titel und Text), Kommentare und Privatnachrichten in einer anderen Sprache als der App bekommen den Knopf „Übersetzen“/„Translate“. Ein Tipp zeigt die
  Übersetzung an Stelle des Originals, darunter „Übersetzt mit DeepL · Original anzeigen“. Nur auf Knopfdruck, nie automatisch. Nicht an eigenen Texten.
- **Wer:** nur Konten. Gäste und ohne Anmeldung: „Zum Übersetzen anmelden“ (öffnet die Anmeldung). Privatnachrichten nur für Mitglieder des Chats; ausgeblendete
  Beiträge nur für Verfasser und Admin.
- **Grenzen:** höchstens 50 neue Übersetzungen je Nutzer und Tag (Mitternacht Europe/Berlin, `limit_translate`); Übersetzungen aus dem Zwischenspeicher zählen nicht.
  Zwischenspeicher `translations` je Text und Sprache für alle Leser, mit Prüfsumme (geänderter Text wird neu übersetzt), gelöscht mit dem Text. DeepL API Free hat
  500.000 Zeichen im Monat; danach meldet die App „Die Übersetzungen sind für diesen Monat aufgebraucht“ (`tr_quota`).
- **Sicherheit:** Der DeepL-Schlüssel steht nur als Secret `DEEPL_KEY` in Supabase, nie im Browser und nie im Code. `tr_source`/`tr_save` darf nur die Service-Rolle
  aufrufen, `translations`/`translate_log` haben RLS ohne Lese-Regel.
- **Einrichtung:** 1. Konto bei DeepL anlegen: deepl.com → „API“ → „DeepL API Free“ (Kreditkarte zur Prüfung nötig, kostet nichts). 2. Im DeepL-Konto unter
  „API Keys“ den Schlüssel kopieren (endet auf `:fx`). 3. Supabase → Edge Functions → Secrets → `DEEPL_KEY` = Schlüssel. 4. Function `uebersetzen` deployen
  (`supabase functions deploy uebersetzen --no-verify-jwt` bzw. im Dashboard „Verify JWT“ aus). 5. schema.sql ausführen.
- **Datenschutz:** Absatz „Übersetzen“ im Abschnitt Community (DeepL SE, Köln), `RECHT_STAND` 9. Dezember 2026.
- **Tests:** `node tests/uebersetzen-db.js` (ohne Browser, rund 2 s) und `node tests/uebersetzen.js` (Playwright, Handy 390/PC, rund 20 s); Testhilfe mit
  DeepL-Attrappe `tests/community/uebersetzen-fn.js`.

## Emoji-Reaktionen (seit 07.12.2026, Lenny)
**schema.sql muss dafür erneut im SQL Editor laufen** (Abschnitt „Emoji-Reaktionen“ am Ende: Tabelle `reactions`, Lese-Regel, `_rx_can`, `_rx_json`, `react_list`,
`react_toggle`, Realtime). Ohne das: die App zeigt keine Reaktionen (Funktion fehlt → `RXOFF`), sonst ändert sich nichts. Gestaltung: DESIGN.md.
- **Was:** Reaktionen auf Beiträge, Kommentare (Antworten) und Privatnachrichten mit fester Auswahl 👍 ❤️ 😂 🔥 🎯 🤔 (Schlüssel like, heart, lol, fire, target, think;
  keine freie Emoji-Eingabe). Je Person und Emoji höchstens eine (eindeutiger Index je Ziel), mehrere verschiedene Emojis erlaubt.
- **Bedienung** (`js/community/reaktionen.js`): Handy langer Druck (480 ms, Finger ruhig) → Leiste; PC Smiley beim Darüberfahren → Leiste; Chip antippen = eigene
  Reaktion setzen/zurücknehmen (sofort gezeigt, bei Fehler zurückgedreht); langer Druck bzw. Darüberfahren mit der Maus → @Namen (höchstens 30, „und 4 weitere“).
  Esc, Tipp daneben oder Scrollen schließt die Leiste. Gäste (auch ohne Anmeldung) sehen alles, beim Tippen „Zum Reagieren anmelden“. Im Feed nur „🔥 3 👍 1“.
- **Rechte:** RLS an; Lese-Regel `reactions_read` = `_rx_can` (security definer): Beitrag bzw. Kommentar sichtbar wie in `posts_read`/`comments_read` (ausgeblendete nur
  Verfasser und Admin), Privatnachricht nur die zwei Teilnehmer (kein Admin, keine Gäste). Schreiben **nur über `react_toggle`** (wie alles in der Community): setzt bzw.
  löscht ausschließlich die Zeile des angemeldeten Kontos; direkt einfügen oder löschen über die API ist verboten (`revoke`). Prüft Konto (`need_account`), Sperre,
  sichtbares und nicht ausgeblendetes Ziel (`no_target`), im Privatchat Freundschaft und Blockierung, höchstens 60 neue Reaktionen je Minute (`limit_react`).
- **Lesen:** `react_list(p_type, p_ids)` (höchstens 200, `stable`, auch ohne Anmeldung) → `{id: {emoji: {n, me, who}}}`; die App lädt nach jedem Zeichnen, was im Bild
  ist und fehlt bzw. älter als 60 s ist (`rxScan`).
- **Echtzeit:** Tabelle `reactions` in `supabase_realtime`. Supabase schickt INSERT nur an Leser laut RLS; DELETE kommt bei RLS nur mit der id (an alle), deshalb
  lädt die App bei jedem Ereignis die sichtbaren Reaktionen kurz danach neu (250 ms gebündelt). Privatchat-Reaktionen erreichen Dritte nicht.
- **Löschen:** `on delete cascade` an Beitrag, Kommentar, Nachricht und Profil: gelöschte Inhalte und Konten nehmen ihre Reaktionen mit (auch der Löschjob des Chats).
- **Keine Push-Mitteilung** (bewusst kein Trigger auf `reactions`).
- **Datenschutz:** Absatz „Reaktionen“ in der Datenschutzerklärung, Abschnitt Community (`js/ui/rechtliches.js`, 07.12.2026): wer wann mit welchem Emoji reagiert
  hat, sichtbar für alle Leser des Inhalts (Privatchat nur die beiden), Zurücknehmen, Löschen mit Inhalt bzw. Konto, kein Push.
- **Tests:** `node tests/reaktionen-db.js` (ohne Browser, rund 2 s, 51 Prüfungen) und `node tests/reaktionen.js` (Playwright, Handy 390 px und PC je hell und dunkel,
  vier Browser gleichzeitig: Anna, Ben, Gast, Cleo; Echtzeit nachgebaut wie Supabase; rund 80 s, 264 Prüfungen).
- **Klassen:** Leiste `.rxbar`, Smiley `.rxadd`, Chips `.rxc` (eigene `.on`), Namen `.rxwho`, Feed `.rxsum`; Auswahl `RXE`.
- Einbau: Ziel-Element mit Klasse `rxt`, `rxHtml(typ, id)` (`post`, `comment`) bzw. `rxDm` um `dmMsgHtml0`; geladen wird über `rxScan` am Ende von `cmRender` und
  in `dmAppend`. **Neue Stelle mit Reaktionen: Typ in `react_list`/`react_toggle`/`_rx_can` und Spalte in `reactions` ergänzen.**

## Push-Mitteilungen und installierbare Web-App (seit 02.12.2026)
Nur für Konten. Gestaltung: DESIGN.md, Abschnitt „Mitteilungen“.

| Teil | Datei |
|---|---|
| Manifest (Name, Farben #EAF1FF/#1E5EFF, Symbole), Kopfzeilen in `index.html` | `manifest.webmanifest`, `icons/` (192, 512, 512 maskierbar, Apple-Touch 180, Badge 96, Favicon 32) |
| Service Worker: **nur** Push und Öffnen beim Antippen, kein fetch-Handler, kein Zwischenspeicher | `sw.js` (Wurzel, Geltungsbereich `/`) |
| App: Hinweis „Mitteilungen bei neuen Nachrichten?“, Ein-/Ausschalten, Konto-Bereich, Anleitung „Als App installieren“, Öffnen beim Antippen, „Chat offen“ | `js/community/mitteilungen.js` |
| Tabellen `push_subs` (Abo je Gerät), `push_prefs` (Schalter), `push_here` (Chat offen), `push_queue`, `push_cfg`; Trigger; `push_claim`/`push_gone` | `supabase/schema.sql`, Abschnitt „Push-Mitteilungen“ |
| Versand (Web Push, VAPID, Verschlüsselung RFC 8291, nur fetch und WebCrypto) | `supabase/functions/push-senden/index.ts` |

**Seit 08.12.2026 auch Art `ff`:** Jede neue Meldung „Wertung falsch?“ (`ff_report`) legt für jeden Admin mit Abo einen Eintrag an; `push_claim` liefert ihn nur
an Admins und nur, solange die Meldung offen ist. Text „Neue Wertungsmeldung: ‚…‘ (Muster)“, Ziel `/?community=1&admin=wertungen` (Moderation, Reiter Wertungen).

**Ablauf:** Neue Zeile in `dm_messages`, `friend_requests`, `friendships` (angenommen) oder `comments` (unter einem Beitrag eines Kontos) → Trigger
`_push_trg` legt nur dann eine Zeile in `push_queue` an, wenn der Empfänger ein Abo hat, und ruft über **pg_net** die Function `push-senden` mit dem
Schlüssel aus `push_cfg` (Kopfzeile `x-push-key`; Fehler hier halten das Schreiben nie auf). Die Function holt mit `push_claim` alles ab, was mindestens
4 Sekunden alt ist (so werden schnelle Folgen zu „3 neue Nachrichten von @…“ zusammengefasst, gleiche `tag` ersetzt die vorige Mitteilung), verschlüsselt
je Abo und schickt an den Push-Dienst des Browsers (Google, Apple, Mozilla, Microsoft). 404/410 → Abo gelöscht (`push_gone`). Weggelassen wird: Schalter aus,
Nachricht schon gelesen, Chat gerade offen (`dm_here` alle 15 s, gilt 35 s), Blockierung, Anfrage schon erledigt, Kommentar gelöscht/ausgeblendet, eigene Aktion.
- Texte: „@WaveHunter“ / Nachricht (gekürzt auf 120 Zeichen) bzw. „hat ein Bild gesendet“ / „hat eine PDF-Datei gesendet“; „3 neue Nachrichten von @…“;
  „Neue Freundschaftsanfrage“; „Anfrage angenommen“; „Gast_Lisa hat geantwortet“ bzw. „2 neue Antworten auf „Titel““.
- Antippen öffnet `/?community=1&dm=<Chat>`, `&post=<Beitrag>` bzw. `&freunde=anfragen` (offenes Fenster: Nachricht vom Service Worker an `pushGo`, sonst neues
  Fenster; `pushDeep` in `js/start.js` öffnet die Stelle und räumt die Adresse auf).
- Erlaubnis nie beim Laden: Hinweis erst beim Öffnen eines Privatchats bzw. nach einer gesendeten Anfrage. „Später“ = 14 Tage Ruhe (`waveChecker.pushAsk`),
  „Alle Mitteilungen aus“ löscht die Abos aller Geräte und fragt nicht mehr von selbst. Abmelden und Konto löschen entfernen das Abo des Geräts.
- iPhone/iPad: Web Push nur als App vom Home-Bildschirm (ab iOS 16.4). Ohne Home-Bildschirm zeigt die App statt der Abfrage die Anleitung.
- Datenschutzerklärung: Abschnitt 8 „Push-Mitteilungen“ (Text von Lenny, 02.12.2026).
- **Service Worker `sw.js` nur für Push und Antippen, nie fetch/caches** (sonst sehen Nutzer nach Updates alte Versionen; `tests/push.js` prüft das). Wird beim Laden registriert (`pushReg`, nur eigener Server).
- Hinweis `pushAskShow`, Abfrage des Browsers erst bei „Ja“. Konto-Bereich im Rang-Blatt: Schalter Privatnachrichten · Freundschaftsanfragen · Antworten auf meine Beiträge, „Alle Mitteilungen aus“, „Als App
  installieren“ (Anleitung je Gerät, Installieren-Knopf des Browsers über `beforeinstallprompt`).
- Die Nummern der Datenschutzerklärung nach Abschnitt 8 sind damit aufgerückt (`tests/rechtliches.js` angepasst).

### Einrichtung in Supabase (einmalig, Lenny)
1. **pg_net:** Database → Extensions → „pg_net“ suchen → einschalten (Schema `extensions`). (Das Schema versucht es selbst; schadet nicht, es zu prüfen.)
2. **Schema:** SQL Editor → `supabase/schema.sql` erneut ausführen (Tabellen, Trigger, Funktionen, zufälliger Schlüssel in `push_cfg`).
3. **Secrets:** Edge Functions → Secrets → Add new secret: `VAPID_PRIVATE_KEY` und `VAPID_PUBLIC_KEY` mit den Werten aus der Datei
   `C:\Users\Anwender\wave-checker-vapid-privat.txt` (nur auf Lennys Rechner, nie ins Repo). Der öffentliche Schlüssel steht auch als `PUSH_KEY` in
   `js/community/mitteilungen.js`; beide müssen zusammenpassen. Neues Schlüsselpaar = alle Abos ungültig (Nutzer müssen neu einschalten).
4. **Function:** Edge Functions → Deploy a new function → Via Editor → Name `push-senden` → Inhalt von `supabase/functions/push-senden/index.ts` → Deploy →
   „Verify JWT“ / „Enforce JWT verification“ **ausschalten** (pg_net schickt kein JWT; die Function prüft den Schlüssel aus `push_cfg`) → Save.
5. Prüfen: In der App anmelden, Rang-Symbol → Mitteilungen einschalten, von einem zweiten Konto eine Nachricht schicken. Logs: Edge Functions → push-senden → Logs;
   Aufrufe von pg_net: SQL `select * from net._http_response order by id desc limit 5;` (Status 202 = angenommen).
Fehlerbilder: keine Aufrufe in den Logs = pg_net aus oder Schema nicht ausgeführt; Status 401 = Schlüssel passt nicht (Schema erneut ausführen, URL in `push_cfg`
prüfen); 500 `config` = Secrets fehlen; Mitteilung kommt nicht, obwohl `sent` > 0 = Browser/Betriebssystem blockiert Mitteilungen.

### Tests
- `node tests/push-db.js` (ohne Browser, rund 2 s, 53 Prüfungen): Rechte, Trigger und pg_net, echte Function gegen nachgebauten Push-Dienst
  (Entschlüsseln, VAPID), alle Texte und Ziele, Zusammenfassen, gelesen/offen, Schalter, 410, Schlüssel, Ausfall von pg_net, Konto löschen.
- `node tests/push.js` (Playwright, Android-Chrome, PC-Chrome, iPhone-Attrappe, rund 40 s, 163 Prüfungen): zwei Konten, echte Tipps, echter Service Worker
  (Zustellung über das DevTools-Protokoll), Antippen öffnet die richtige Stelle, Schalter, „Alle aus“, Abmelden, Startadresse, Anleitung je Gerät.
- Echte Zustellung über Google/Apple lässt sich nur am Gerät prüfen (Checkliste iPhone in der Antwort vom 02.12.2026 bzw. unten).
- Nach Änderungen an `js/community/`, `sw.js`, `schema.sql` oder der Function laufen lassen, zusammen mit `tests/freunde.js` und `tests/konto.js`.

### Checkliste iPhone (von Hand)
1. Safari → elliott-wellen-checker.vercel.app → Teilen → „Zum Home-Bildschirm“ → Symbol (weiße Welle auf Blau) und Name „Wave Checker“ prüfen.
2. App vom Home-Bildschirm öffnen (ohne Adressleiste), anmelden (E-Mail-Link in Safari öffnen, dann in der App erneut anmelden, falls nötig).
3. Privatchat öffnen → Hinweis „Mitteilungen bei neuen Nachrichten?“ → Ja → iOS fragt → Erlauben.
4. App schließen bzw. sperren, vom zweiten Konto eine Nachricht schicken → Mitteilung „@Name: Text“ kommt; antippen → genau dieser Chat öffnet sich.
5. Drei Nachrichten schnell hintereinander → eine Mitteilung „3 neue Nachrichten von …“.
6. Chat offen lassen und schreiben lassen → keine Mitteilung.
7. Anfrage und Kommentar unter eigenem Beitrag → je eine Mitteilung, antippen öffnet Anfragen bzw. Beitrag.
8. Rang-Symbol → Mitteilungen: „Privatnachrichten“ aus → keine Mitteilung mehr; „Alle Mitteilungen aus“ → nichts mehr.
9. In Safari (nicht vom Home-Bildschirm): Privatchat → Hinweis zeigt „So geht’s“ statt der Abfrage.

## Prognosen mit Auswertung und Trefferquote (seit 05.12.2026, Lenny)
Grundgerüst; weitere Datenquellen (z. B. Rohstoffe) kommen später. Keine Kurs-Charts, keine Live-Kurse in der App.

| Teil | Datei |
|---|---|
| Schalter und Felder in „Neuer Beitrag“ (`fcFormHtml`, `fcBind`, `fcSug`, `fcCheck`), Anlegen (`fcCreate` → Edge Function), Fehlertexte (`fcErr`), Kasten (`fcBox`), Profil mit Trefferquote (`fcProfile`, `fcStatsHtml`, `fcProfileHtml`) | `js/community/prognosen.js` |
| Kursquellen (Schnittstelle `Kursquelle`: Symbolsuche, Kurs, Tages- und Stundenkerzen; `binance`, `twelvedata`, `QUELLEN`, `MARKT`), Auswertung (`evalFc`, `run`), Aktionen `search`, `create`, `run` (`handle`) | `supabase/functions/prognosen/index.ts` |
| Tabellen `forecasts`, `fc_cache`, `fc_rate`, `fc_cfg`; `forecast_post_create`, `forecast_stats`, `fc_due`, `fc_save`, `fc_take`, `fc_kick`, pg_cron-Eintrag `prognosen-auswerten`; Prognose im Beitrag (`_fc_of` in `_post_json`), Zurückziehen in `post_delete` | `supabase/schema.sql`, Abschnitt „Prognosen“ |
| Mitteilung „Deine BTC-Prognose hat das Ziel erreicht“ (Art `fc`, Schalter „Meine Prognosen ausgewertet“) | `supabase/functions/push-senden/index.ts`, `push_claim`, `push_prefs.fc` |

**Erstellen (nur Konten, nur # Aktien und # Crypto, auch Gold+):** Schalter „Als Prognose markieren“ unter den Werkzeugen; in Rohstoffe gesperrt mit „Für Rohstoffe bald“,
Gäste gesperrt mit „Nur mit Konto“. Felder: Symbol (Suche mit Vorschlägen: sofort aus einer festen Liste `FC_POP`, nach 350 ms zusätzlich aus der Symbolsuche der Function),
Richtung steigt/fällt, Ziel, Invalidierung (Zahlen mit Komma oder Punkt), Frist 1 Woche · 1 Monat · 3 Monate · 6 Monate · 1 Jahr · 2 Jahre. Beim Posten ruft
der Browser die Function `prognosen` (Aktion `create`) auf: Sie prüft die Anmeldung, holt den aktuellen Kurs (60 s zwischengespeichert), prüft „steigt: Ziel > Kurs >
Invalidierung“ bzw. umgekehrt (sonst `fc_order` mit Kurs → „Bei „steigt“ muss das Ziel über dem aktuellen Kurs (100.000) liegen …“) und legt Beitrag und Prognose
in einem Schritt an (`forecast_post_create`, nur Service-Rolle). Der Startkurs kommt also immer vom Server. Symbol, Richtung, Ziel, Invalidierung und Frist sind danach
nicht änderbar (keine Funktion dafür, RLS ohne Schreibregeln); Text und Chart bleiben wie bisher.

**Formular verständlicher (seit 05.12.2026 abends, Lenny, Screenshot ETHUSD „fällt“ mit Ziel 1150 und Invalidierung 500):** Nach der Symbolwahl fragt der Browser
über die Function den Kurs ab (Aktion `price`, 60 s zwischengespeichert wie beim Anlegen) und zeigt „Aktueller Kurs: 1.374,18 USD · Stand 11:33 Uhr“ (`fcPx`,
`#fcpx`; älter als 5 Minuten = neu abfragen). Neben Ziel und Invalidierung die Währung (`fcCur`: Krypto und US-Aktien USD, Forex die zweite Währung, USDJPY → JPY)
und darunter der Abstand zum Kurs („−16,3 % zum Kurs“). Prüfung je Feld (`fcFE`, nach dem Verlassen des Felds bzw. nach „Posten“): falsches Feld rot mit Satz
(„500 liegt unter dem aktuellen Kurs. Bei „fällt“ muss die Invalidierung darüber liegen.“), oben „Das Ziel muss unter dem aktuellen Kurs (1.374,18 USD) liegen, die
Invalidierung darüber.“ (`fcOrderMsg`; verschwindet bei der nächsten Änderung). Skizze „So muss es liegen: fällt: Invalidierung ↑ · aktueller Kurs · Ziel ↓“.
Meldet der Server beim Posten einen anderen Kurs (`fc_order` mit `price` und `currency`), übernimmt das Formular ihn und markiert die Felder neu. Zahlen deutsch
(1.374,18), Eingabe mit Komma oder Punkt (`fcNum`). Kasten und Mitteilungen immer mit Währung („Ziel 110.000 USD erreicht.“; `push_claim` liefert dafür Ziel und
Invalidierung mit, **schema.sql erneut ausführen und die Functions `prognosen` und `push-senden` neu deployen**).

**Kasten im Beitrag:** „PROGNOSE“, Symbol, Name, Richtung, Status (offen · Ziel erreicht · invalidiert · abgelaufen · unklar · zurückgezogen), Startkurs, Ziel,
Invalidierung, Frist, Ergebnis mit Datum, „Meinung des Verfassers, keine Anlageberatung.“ In der Chat-Liste eine kleine Fassung.

**Auswertung (Aktion `run`):** pg_cron ruft alle 15 Minuten zwischen 21:00 und 03:45 UTC (nach US-Börsenschluss) `fc_kick` auf → pg_net → Function mit dem Schlüssel
aus `fc_cfg` (Kopfzeile `x-fc-key`). `fc_due` liefert offene Prognosen, die seit 20 Stunden nicht geprüft wurden, gruppiert nach Symbol: **je Symbol eine Abfrage der
Tageskerzen** seit dem ältesten `checked_to`. Steigt: Hoch ≥ Ziel → Ziel erreicht, Tief ≤ Invalidierung → invalidiert (fällt spiegelbildlich). Beides am selben Tag
(oder Treffer am Tag des Postens, der nur ab dem Posten zählt) → Stundenkerzen dieses Tages; geht das nicht oder beides in derselben Stunde → unklar. Frist vorbei
ohne beides → abgelaufen. Twelve Data: höchstens 8 Abfragen je Minute und 790 am Tag (`fc_rate`, `fc_take`); ist das Tageslimit erreicht, bleiben die übrigen Symbole
für den nächsten Lauf, beim Minutenlimit wartet der Lauf bzw. der nächste Anstoß 15 Minuten später macht weiter. Statuswechsel → `fc_save` → Mitteilung an den Verfasser.

**Kursquellen** (austauschbar, Schnittstelle `Kursquelle` in der Function; neue Quelle = Objekt mit `search`, `price`, `daily`, `hourly`, `toSym`, Eintrag in
`QUELLEN` und `MARKT`): Krypto über die öffentliche Binance-API ohne Schlüssel (`data-api.binance.vision`, Rückfall `api.binance.com`; USDT-Paare gelten als USD,
BTCUSD = BTCUSDT); US-Aktien, ETFs und Forex über Twelve Data (Secret `TWELVEDATA_KEY`, nur US-Börsen, Stammaktien/ETF, Forex ohne Edelmetalle). Abfragen nur in
der Function, nie im Browser; Zwischenspeicher `fc_cache` (Kurs 60 s, Suche 7 Tage, Binance-Liste 1 Tag, Stundenkerzen je Tag).

**Trefferquote:** Tipp auf den Namen eines Kontos (Beitrag, Kommentar, Gegenzählung) öffnet für alle das Profil-Blatt (`fcProfile`, `forecast_stats`), eigenes über
Rang-Blatt → „Meine Trefferquote“. Je Zeitraum kurz (bis 1 Monat), mittel (bis 6 Monate), lang (länger): „7 von 10 · 70 %“ erst ab 5 ausgewerteten, sonst „Noch zu
wenige ausgewertet (3 von 5)“; dazu „x offen · x zurückgezogen“ (und „x unklar“). Treffer = Ziel erreicht, invalidiert und abgelaufen = kein Treffer, unklar zählt
nicht. Löschen eines Beitrags mit offener Prognose: Beitrag weg, Prognose bleibt als „zurückgezogen“ (für alle sichtbar). Der Admin sieht die Quote zusätzlich im
Moderations-Profil. Konto löschen löscht auch die Prognosen.

**Rechtliches:** Community-Regel „Prognosen sind Meinungen. Keine Kauf- oder Verkaufsaufforderungen, keine Versprechen.“ Die Datenschutzerklärung hat seit 05.12.2026 den Absatz „Prognosen“ im Abschnitt Community (Text 1:1 von
Lenny): Binance und Twelve Data bekommen nur das Symbol, keine personenbezogenen Daten, Abfragen nur vom Server; `RECHT_STAND` 5. Dezember 2026.

**Im Code:** erlaubte Chats `FC_CH`, Fristen 1w–2y, Grenze der Quote `FC_MIN` (5). Namen von Konten sind für alle ein Knopf zum Profil (`cmWho(id, name, anon)`; Admin weiter `cmUser`), eigenes über das Rang-Blatt
(`#rkfc` → `cmGo('fc')`). **Kursabfragen nur in der Function, der Twelve-Data-Schlüssel nie im Browser.**

### Einrichtung in Supabase (einmalig, Lenny)
1. **Erweiterungen:** Database → Extensions → „pg_cron“ und „pg_net“ einschalten (das Schema versucht es selbst; ohne pg_cron läuft keine Auswertung).
2. **Schema:** SQL Editor → `supabase/schema.sql` erneut ausführen (Tabellen, Funktionen, zufälliger Schlüssel in `fc_cfg`, Zeitplan `prognosen-auswerten`).
   Prüfen: `select jobname, schedule from cron.job;` zeigt `prognosen-auswerten`.
3. **Secret:** Twelve Data (kostenloser Plan) → Konto → API Keys → Schlüssel kopieren → Supabase → Edge Functions → Secrets → Add new secret: Name `TWELVEDATA_KEY`,
   Wert = der Schlüssel. Nie in den Browser-Code oder ins Repo. Ohne Schlüssel gehen nur Krypto-Prognosen (Aktien/Forex: „Der aktuelle Kurs ließ sich gerade nicht abrufen“).
4. **Function:** Edge Functions → Deploy a new function → Via Editor → Name `prognosen` → Inhalt von `supabase/functions/prognosen/index.ts` → Deploy → „Verify JWT“
   **ausschalten** (pg_net schickt kein JWT; die Function prüft Anmeldung bzw. Schlüssel selbst). Nach Änderungen an `push-senden/index.ts` auch diese neu deployen.
5. Prüfen: In # Crypto eine Prognose BTCUSD posten (Kasten mit Startkurs erscheint). Auswertung von Hand: SQL `select public.fc_kick();`, dann Edge Functions →
   prognosen → Logs bzw. `select * from net._http_response order by id desc limit 5;`.
Fehlerbilder: Posten mit Prognose scheitert mit Verbindungsfehler = Function nicht deployt; keine Auswertung, aber Posten geht = „Verify JWT“ noch an oder pg_cron fehlt;
401 bei `run` = Schlüssel in `fc_cfg` passt nicht (Schema erneut ausführen); Aktien „Kurs ließ sich nicht abrufen“ = Secret fehlt (Logs: `config`); Binance 451 = Region (die Function wird mit
`x-region: eu-central-1` aufgerufen).

### Tests
- `node tests/prognosen-db.js` (ohne Browser, rund 4 s, 145 Prüfungen mit den privaten Prognosen; seit 05.12.2026 abends auch Kurs mit Währung je Markt und Mitteilungen mit Währung): Erstellen gültig/ungültig (Reihenfolge steigt und fällt, Gast, ohne Anmeldung, Rohstoffe,
  Lernen, Gold, unbekanntes Symbol, Gold/Silber), Startkurs vom Server, nicht änderbar, Symbolsuche mit Filter und Zwischenspeicher; Auswertung mit historischen
  Testdaten (Ziel erreicht, invalidiert, fällt, beides am selben Tag mit Stundenkerzen, Stundenkerzen nicht abrufbar = unklar, gleiche Stunde = unklar, Tag des
  Postens, abgelaufen), jedes Symbol einmal je Lauf, Tageslimit → Rest beim nächsten Lauf, Push-Texte, Schalter, Zurückziehen, Trefferquote, Konto löschen, pg_cron.
  Kursquellen-Attrappe: `tests/prognosen/markt.js`.
- `node tests/prognosen.js` (Playwright, Handy/iPad/PC, rund 55 s, 123 Prüfungen; seit 05.12.2026 abends Kurszeile, Währung bei Krypto/US-Aktie/Forex, steigt/fällt gültig und ungültig mit roten Feldern und Sätzen, Komma/Punkt, Prozent, abweichender Kurs vom Server): echte Tipps durch das Formular, Hinweise (Browser und Server mit Kurs),
  Kasten im Beitrag und in der Liste, Datenbank, Rohstoffe/Lernen/Gast, Profil ab 5 bzw. „Noch zu wenige“, Rang-Blatt, Zurückziehen, Community-Regel, Kontrast hell/dunkel.
  `SHOTS=Ordner` speichert Bildschirmfotos. Die gemeinsame Attrappe `tests/community/browser.js` nimmt dafür optional Edge Functions an (`attach(…, fn)`).
- Nach Änderungen an Prognosen, `post_delete`, `_post_json` oder `push_claim` zusammen mit `tests/community.js` und `tests/push-db.js` laufen lassen.

## Private Prognosen und Bereich „Meine Charts & Prognosen“ (seit 05.12.2026 abends, Lenny)
„Eigenen Chart prüfen“ ist jetzt der Bereich **„Meine Charts & Prognosen“** (Startseite: Insel bzw. Karte mit Untertitel „Chart prüfen, speichern, Prognosen verfolgen“,
weiter hervorgehoben). Drei Reiter (`mcTabs`, nur mit `CM_ON`): „Chart prüfen“ (`ownChart`) · „Meine Charts“ (`charts`) · „Prognosen“ (`prognosen`).

| Teil | Datei |
|---|---|
| Reiter, Liste mit Filter und eigener Quote (`prognosen`, `fplRender`, `fplItem`), Formular „Neue Prognose“ (`fpNew`, `fpRender`, `fpSave`, `fpPublic`), später teilen (`fpShare`, `fpToPost`, `fpToFriend`), Löschen (`fpDel`), „Als Prognose speichern“ (`mcFcFromCheck`), Karte im Privatchat (`dmFcHtml`), Konto-Schalter (`mcPrivFill`, `mcPrivDraw`) | `js/community/meine.js` |
| Formular-Zustand `FCP` (privat) bzw. `CMS.form.fc` (Beitrag), gemeinsame Felder `fcFieldsHtml`/`fcCheckF`, Kasten mit „Privat erstellt am …, veröffentlicht am …“, Profil-Zeile „Inklusive privater Prognosen“ | `js/community/prognosen.js` |
| Spalten `forecasts.private/note/chart_id/shared_at/shared_status/hidden_at`, `profiles.fc_priv/fc_priv_off`, `dm_messages.fc`; `forecast_private_create` (nur Service-Rolle), `fc_mine`, `fc_private_delete`, `forecast_share_post`, `forecast_share_dm`, `fc_priv_set`; `forecast_stats` mit `k`/`ka`/`priv` | `supabase/schema.sql` |
| Aktion `create` mit `private: true` (Kurs vom Server, `chart`, `note`) | `supabase/functions/prognosen/index.ts` |
| Mitteilung bei privaten Prognosen öffnet `/?prognosen=1` | `supabase/functions/push-senden/index.ts`, `js/start.js` |

- **Anlegen:** Reiter „Prognosen“ → „+ Neue Prognose“ oder nach dem Prüfen in „Chart prüfen“ „Als Prognose speichern“ (`#ocfc`): der Chart kommt still in „Meine Charts“
  (bzw. der geöffnete wird aktualisiert), das Formular zeigt „Chart: <Titel>“, Abbrechen öffnet den Chart wieder. Gleiche Felder wie im Beitrag plus Notiz (höchstens 500
  Zeichen, nur für mich; seit 02.01.2027 kommt sie beim späteren Teilen nicht mehr in den Beitrag, bei „Direkt öffentlich teilen“ sagt das Feld, dass sie der Beitragstext wird). Standard privat (`fcInvoke({action:'create', private:true, …})`, Startkurs vom Server, höchstens 30 private am Tag). Schalter „Direkt öffentlich
  teilen“: Chat # Aktien/# Crypto, dann „Neuer Beitrag“ mit allem ausgefüllt (mit Chart als Zählung); das ist eine normale öffentliche Prognose und zählt öffentlich.
  Danach nichts änderbar.
- **Auswertung:** derselbe Lauf (`fc_due` nimmt alle offenen, privat oder öffentlich), gleiche Status, gleiche Mitteilung (Ziel `/?prognosen=1`, wenn kein Beitrag).
- **Liste:** `fc_mine(p_filter)` offen · ausgewertet · alle; je Eintrag Symbol, Richtung, „privat“/„privat · als Beitrag geteilt“/„öffentlich“, Status, Start/Ziel/
  Invalidierung mit Währung, „bis … · noch n Tage“, Ergebnis, Notiz, Vorschau des Charts (`ZLD['f'+id]`, Tipp öffnet ihn), Teilen, Löschen (nur private). Oben
  „Deine Trefferquote“ aus `forecast_stats.ka` (privat + öffentlich, ab 5 ausgewerteten), nur für mich.
- **Später teilen:** als Beitrag (`CMS.form.fcShare`, Kasten „Diese Prognose wird angehängt“; nach dem Posten `forecast_share_post`: eigener Beitrag in # Aktien/
  # Crypto, höchstens 10 Minuten alt, ohne andere Prognose; gespeichert `shared_at` und `shared_status`). Der Kasten zeigt „Prognose · nachträglich geteilt“ und
  „Privat erstellt am …, veröffentlicht am … · Status beim Veröffentlichen: …. Zählt nicht für die öffentliche Trefferquote.“ Beitrag gelöscht → die Prognose ist wieder
  nur privat (nicht zurückgezogen) und kann erneut geteilt werden. An Freunde: `forecast_share_dm` legt eine Nachricht mit Momentaufnahme `dm_messages.fc` an
  (ohne Notiz, „geteilt am … · Status beim Teilen“), Karte `dmFcHtml`.
- **Löschen privat** (`fc_private_delete`): aus der Liste weg (`hidden_at`), offene zählen als „zurückgezogen“, ausgewertete behalten ihr Ergebnis (zählen weiter in `ka`).
- **Öffentliche Quote** (`forecast_stats.k`) zählt nur Prognosen, die beim Erstellen öffentlich waren (`not private`); nachträglich geteilte nie.
- **Konto-Schalter** im Rang-Blatt „Trefferquote inkl. privater Prognosen im Profil zeigen“ (`profiles.fc_priv`, Standard aus): an → im Profil zusätzlich „Inklusive
  privater Prognosen“ je kurz/mittel/lang mit offen und zurückgezogen (alle privaten, nur Zahlen, `ka` für alle). Aus jederzeit (Rückfrage), wieder an erst 30 Tage
  nach dem Ausschalten (`fc_priv_wait`, Hinweis „Wieder einschaltbar ab …“).
- Datenschutzerklärung: Absatz „Private Prognosen“ (Text 1:1 von Lenny) im Abschnitt Community nach „Prognosen“.
- Navigation: die drei Reiter sind eine Ebene (`SCR` null, „← Zurück“ nur im Formular `fpn`), NAVTAB `own`.
- „Neuer Beitrag“ behält seit 05.12.2026 abends einen vorgewählten Chat, solange die Chat-Liste lädt (vorher sprang er auf den ersten Chat).
- Fehlersuche (05.12.2026, Lenny: Reiter „Prognosen“ zeigte nach dem Speichern „Das hat nicht geklappt“): `fc_mine` war `stable`, PostgREST führt
  solche Funktionen schreibgeschützt aus, `_acct()` → `_profile()` schreibt aber. **Funktionen, die `_me`/`_acct`/`_profile` aufrufen, nie `stable`.**
  `D.rpc` (`tests/community/pg.js`) führt stable-Funktionen seitdem ebenso schreibgeschützt aus.

### Einrichtung in Supabase (Lenny)
`supabase/schema.sql` erneut im SQL Editor ausführen und die Functions `prognosen` und `push-senden` neu deployen (Inhalt der Dateien, Verify JWT bleibt aus).
Ohne das: Reiter „Prognosen“ zeigt „Private Prognosen sind auf dem Server noch nicht eingerichtet“, Speichern scheitert; öffentliche Prognosen laufen weiter.

### Tests
- `node tests/prognosen-db.js` (ohne Browser, rund 4 s, 145 Prüfungen; Abschnitt 6): privat mit/ohne Chart, fremder Chart, Notiz, nur Function, Gast, `fc_mine`
  nur eigene, kein direkter Lesezugriff, Auswertung mit Mitteilung `/?prognosen=1`, Filter, `k` ohne private und ohne später geteilte, `ka` für mich, später teilen
  (Fehlerfälle: zweimal, fremder/alter Beitrag, Rohstoffe, öffentliche), Beitrag löschen, an Freund, Löschen = zurückgezogen, Schalter mit 30 Tagen.
- `node tests/meine-prognosen.js` (Playwright, Handy/iPad/PC, je zwei Browser, rund 95 s, 162 Prüfungen; `NUR`, `SHOTS`): Startseite, Reiter, Formular mit echten
  Tipps (Prüfung mit Kurs, Zurück), Liste, „Als Prognose speichern“ nach echtem Hochladen und Prüfen, Auswertung, Filter, eigene Quote, später teilen mit Kennzeichnung,
  Dritte sehen keine privaten, öffentliche Quote unverändert, an Freundin (Karte), Löschen, „Direkt öffentlich teilen“, Konto-Schalter samt Profil-Zeile und Sperre,
  `?prognosen=1`, Datenschutz-Absatz, Tippflächen, keine waagerechte Scrollleiste.
- Nach Änderungen an `meine.js`, Prognosen, Galerie oder `ownChart` zusammen mit `tests/prognosen.js` und `tests/galerie.js` laufen lassen.

## Statistik (seit 05.12.2026 nachts, Lenny)
Seit 21.12.2026: Im Admin-Testmodus ([testmodus.md](testmodus.md)) zählt nichts, auch abgemeldet nicht.

Admin-Seite mit Nutzungszahlen, ohne externen Analyse-Dienst, ohne Cookies, ohne IP-Adressen, ohne Seitenverlauf. Gestaltung: DESIGN.md, Abschnitt „Statistik“.

| Teil | Datei |
|---|---|
| Erfassung im Browser: Geräte-Kennung (`nsDev`, localStorage `waveChecker.statDev`), Gerätetyp wie im Feedback (`nsTyp` aus `fbDevice`), Zähler (`nsHit`, `.statQ`), Senden (`nsSend`, `.statDay`), Presence (`nsOnline`), Start (`nsStart` in `js/start.js`) | `js/community/erfassung.js` |
| Seite: Kacheln, Linie, Balken, Tabelle (`statistik`, `nsHtml`, `nsLine`, `nsLineBind`, `nsBars`) | `js/community/statistik.js` |
| Tabellen `stat_active`, `stat_count`, `stat_daily`; `stat_ping`, `_stat_trg`, `stat_rollup`, `admin_stats`; pg_cron `statistik-verdichten` (täglich 02:40 UTC) | `supabase/schema.sql`, Abschnitt „Nutzungsstatistik“ |

**Erfassung:**
- **aktiv:** 1,5 s nach dem Laden (nur mit `APP_CFG.statistik`, nicht auf localhost) lädt die App supabase-js, liest die Sitzung (frischt sie auf) und ruft einmal pro Tag
  `stat_ping(p_dev, p_typ)` auf. Eine Zeile je Tag (Kalendertag Europe/Berlin) und Gerät: Tag, Geräte-Kennung (Zufalls-UUID, nur für die Statistik, nicht die Gast-ID der Community,
  weil die erst beim ersten Schreiben entsteht), Gerätetyp h/t/p, `acct` = Konto-ID nur bei Anmeldung mit Konto (aus `auth.uid()`, nie vom Browser), `konto` = war angemeldet.
  Meldet man sich am selben Tag an, schickt die App noch einmal (Konto wird ergänzt, Abmelden entfernt es nicht). Gäste mit anonymer Anmeldung zählen als Gäste.
- **Zähler ohne Personenbezug** (`stat_count`, je Tag und Schlüssel nur die Anzahl): `r:count`, `r:find`, `r:recog`, `r:daily`, `r:sub`, `r:blitz`, `r:progn`, `r:quiz` (Runden,
  Schwierigkeiten zusammengefasst; Quiz = Runde, nicht Frage), `chart` (Prüfen in „Eigenen Chart prüfen“), dazu per Trigger `konto` (neues Konto bzw. Gast wird Konto), `post`,
  `comment`, `fc` (Prognosen, auch private). Der Browser schickt nur bekannte Schlüssel, höchstens 200 je Aufruf; der Server verwirft alles andere.
- **Gerade online:** Realtime Presence im Kanal `online`, Schlüssel = Geräte-Kennung (mehrere Tabs zählen einmal). Speichert nichts. Seit 24.12.2026 (Lenny) nur, wer die Seite
  wirklich nutzt: Jeder Tab meldet sich selbst ab, wenn er 1 min verborgen ist oder 5 min keine Eingabe kam (`NSO.hid`, `NSO.idle`; Klick, Tippen, Taste, Rad, Scrollen), und wieder an,
  sobald er sichtbar ist und benutzt wird (Zurückwechseln zählt als Eingabe). Das Gerät bleibt online, solange einer seiner Tabs genutzt wird. `nsOnSync` gleicht ab (auch nach dem
  Wiederverbinden), `nsLeft` = verbleibende Zeit. „Nicht zählen“ meldet sich nie an, hört aber zu. Unabhängig von der Verweildauer (`NSV`, Pause nach 2 min). Kostenloser Supabase-Plan: 200 gleichzeitige
  Realtime-Verbindungen (Privatchats und Presence zusammen).
- **90 Tage:** `stat_rollup` fasst ältere Zeilen zu `stat_daily` (Personen, davon Konten/Gäste, Geräte je Typ) zusammen und löscht sie. Läuft täglich per pg_cron und beim Öffnen der Seite.
- Konto löschen: `acct` wird leer (`on delete set null`), die Zeile bleibt als „war angemeldet“.
- Grenze: `stat_ping` darf jeder aufrufen (wie die Startseite ohne Anmeldung); wer will, kann Fantasie-Geräte melden. Konto-IDs lassen sich nicht fälschen.

**Anzeige** (Moderation → „Statistik“ bzw. Rang-Blatt → Konto → „Statistik“, nur Admin): Kacheln Gerade online · Aktiv heute · 7 Tage · 30 Tage (Personen = Konto bzw. Gerät;
davon angemeldet = Konten, Gäste = Geräte ohne Anmeldung; wer im Zeitraum beides war, steht in beiden), Linie täglich aktive Nutzer 30/90 Tage (Fadenkreuz mit Datum, Anzahl,
davon angemeldet/Gäste), Balken Runden je Modus und Geräte je Typ (Anteil der Geräte) für 7/30 Tage, Tabelle der letzten 12 Wochen (ab Montag): neue Konten, Beiträge,
Kommentare, Prognosen, geprüfte Charts. Darunter seit 11.12.2026 „Marathon diese Woche“ (Gäste/Angemeldet: gestartet, Etappe 1–4 abgeschlossen, beendet komplett/
vorzeitig, danach angemeldet und eingetragen, Ø Punkte der beendeten Läufe) und „Marathon: Vorwochen“ (je Woche zwei Zeilen); Daten `admin_marathon_stats`, siehe docs/marathon.md.

**Runden pro Tag** (seit 18.12.2026, Lenny): „Runden je Modus“ und „Geräte“ mit Umschalter Tag · Woche · 30 Tage und Datum (Standard heute, höchstens 90 Tage zurück;
`admin_stats(p_day)`, Zeiträume enden am gewählten Tag, Schlüssel `rounds`/`devices` je `d1`/`d7`/`d30`). Darunter „Letzte 14 Tage“ bis zum gewählten Tag: Runden gesamt
(kleiner Balken) und je Modus samt EW-Marathon und Tagesaufgabe, aktive angemeldet/Gäste (`days[]` = {d, n, a, g, r}). Tage immer nach deutscher Zeit (`_stat_day_at`,
im Browser `nsToday` mit `Europe/Berlin`). Runden im Marathon zählen seit 18.12.2026 einmal je Runde als `r:marathon` (`ewmPlay`), nicht mehr als Runde des Modus (`fbRound`).

**Admin zählt nicht** (seit 18.12.2026, Lenny):
- Admin-Konto: `stat_ping` zählt nichts (Antwort `{skip, adm}`), Trigger (Beiträge, Kommentare, Prognosen) und Marathon-Zähler lassen es aus (`_stat_nostat`).
- Geräte: Vermerk `waveChecker.statOff` im Browser ('1' nicht zählen, '0' von Hand wieder an, fehlt = zählen). Automatisch '1' beim Anmelden als Admin (`cmMeSave`) bzw. wenn
  der Server das Gerät kennt; bleibt nach dem Abmelden. Mit '1' schickt `stat_ping` `p_off`: der Server merkt Gerät und Gast-Anmeldung in `stat_skip` (nur Geräte-Kennung bzw.
  anonyme ID, keine neuen Daten), zählt nichts und löscht frühere Gast-Zeilen dieses Geräts. Vor einem Marathon-Start und vor dem Gast-Schreiben meldet `nsOffReg` die
  Gast-Anmeldung. „Gerade online“ meldet so ein Gerät nicht an. Ein anderes, normales Konto auf dem Gerät zählt weiter.
- Schalter „Dieses Gerät nicht zählen“ oben auf der Seite (`nsOffToggle`; aus = `stat_skip_off`).
- Einmaliges Aufräumen beim ersten Öffnen nach dem Einspielen (`_stat_cleanup`, Ergebnis in `stat_cleanup`, auf der Seite „Rückwirkend entfernt …“): Zeilen des Admin-Kontos,
  Geräte, auf denen der Admin angemeldet war (samt deren Gast-Zeilen), Beiträge/Kommentare/Prognosen des Admins aus `stat_count`. Runden- und Chart-Zähler von früher und
  frühere Marathon-Gast-Läufe lassen sich keinem Konto zuordnen und bleiben. `admin_stats` blendet Admin-Zeilen zusätzlich beim Lesen aus (`_stat_act`).

**Rechte:** RLS an, Lese-Regel nur `is_admin()`, keine Schreib-Regeln; geschrieben wird nur über `stat_ping` und die Trigger. `admin_stats` prüft `_admin()` (deshalb nicht `stable`).
`stat_skip`, `stat_cleanup`, `stat_meta` ohne Lese-Regeln (nur Funktionen).

**Datenschutzerklärung:** Abschnitt 4 „Speicherung auf deinem Gerät“, Absatz „anonyme Nutzungsstatistik“ (Text 1:1 von Lenny, 05.12.2026).

**Im Code:** Zähler über `fbRound` (`own` nicht, Quiz einmal je Runde in `quizAsk`), geprüfte Charts in `frVerify`, nie in der Übungsrunde. Gesammelt in `.statQ`, geschickt 20 s nach dem letzten Zählen bzw. beim
Verlassen (keepalive). Nach einer Anmeldung `cmMeSave` → `nsPing`. **Damit verbindet sich die App beim Laden mit Supabase (REST und Realtime)**, nie auf localhost außer mit `window.NS_TEST`. Fehler beim Senden bleiben
still; ohne schema.sql meldet die Seite „noch nicht eingerichtet“. Seite `CMS.v = 'stats'`, Einstieg nur mit `commMe.adm`, „← Moderation“ (`.bk`, `backTarget` → `cmAdmin`), Tabelle `nsDaysHtml`.

### Einrichtung in Supabase (Lenny)
`supabase/schema.sql` erneut im SQL Editor ausführen. Prüfen: `select jobname, schedule from cron.job;` zeigt `statistik-verdichten`. Realtime ist im Projekt an
(Standard); öffentliche Presence-Kanäle brauchen keine Einstellung (nur falls unter Realtime → Settings „Allow public access“ ausgeschaltet ist, zeigt „Gerade online“ „–“).

### Tests
- `node tests/statistik.js` (rund 15 s, 62 Prüfungen): Teil 1 ohne Browser (stat_ping für ohne Anmeldung, Gast, Konto, spätere Anmeldung, ungültige Werte, nur bekannte Zähler
  und Obergrenze, RLS lesen/schreiben, admin_stats nur Admin, Trigger, Verdichten, Konto löschen); Teil 2 Playwright: Gast (iPad), Anna (PC), Ben (Handy) mit Runden, Übungsrunde
  zählt nicht, Neuladen ohne zweiten Aufruf, Admin über Moderation und Rang-Blatt (echte Tipps): Kacheln, Online, Linie 30/90 mit Fadenkreuz, Balken 7/30, Geräte, Woche, Handy ohne
  waagerechte Scrollleiste, Ben sieht nichts, Datenschutz-Absatz; `SHOTS=Ordner` speichert Bildschirmfotos hell/dunkel.
- Nach Änderungen an `fbRound`, `frVerify`, `cmMeSave` oder der Moderation zusammen mit `tests/konto.js` und `tests/community.js` laufen lassen.

**Erster Besuch und Verweildauer** (seit 20.12.2026, Lenny; App-Teil siehe [startseite-navigation.md](startseite-navigation.md), „Erster Besuch“). **Dafür muss schema.sql erneut laufen.**
- Einstufung: Zähler `ein:a`, `ein:b`, `ein:c`, `ein:d`, `ein:u` (`stat_count`, über `stat_ping`), einmal je Gerät beim Tipp auf die Frage.
  Seit 23.12.2026 dazu `ein:q` = Frage angezeigt (`einShown`, einmal je Gerät, erst wenn die Seite sichtbar ist; Vermerk `q` in `waveChecker.einstieg`). **Dafür muss schema.sql
  erneut laufen** (sonst lässt der Server `ein:q` still weg). Seite: Balken und Spalte „Frage angezeigt“, vor dem 23.12.2026 „–“ (`NSEINQ`).
- Messfehler behoben (23.12.2026, Lenny: 14 Gäste, 4 Besuche; Fehler nur im Browser): Die Verweildauer zählte in 5-s-Takten, beim Verbergen des Tabs (App-Wechsel am Handy) fiel die Zeit
  seit dem letzten Takt weg, Besuche unter 5 s fehlten ganz; in WebKit auch beim Schließen des Tabs. Jetzt `nsVisTick(true)` beim Verbergen und ein erster Stand gleich nach
  `stat_ping`, mindestens 1 s. Gast erst, wenn die Seite einmal sichtbar war (`nsSeen`), Bots nach User-Agent und `navigator.webdriver` nie (`NS_BOT`). Verlorene Besuche
  lassen sich nicht nachtragen; die Median-Werte sinken dadurch (kurze Besuche zählen jetzt mit), Zahlen vor und nach dem 23.12.2026 nicht direkt vergleichen.
- Gäste mit Runde: `stat_ping` setzt `stat_active.runde`, sobald ein Zähler `r:…` kommt. Kachel „Gäste mit Runde“ (Tag und 7 Tage, Anzahl und Anteil).
- Verweildauer: Tabelle `stat_visit` (id = zufällige Besuchs-ID aus sessionStorage `waveChecker.visit`, Tag, `konto` ja/nein, `secs` bis 12 h, `areas` = Sekunden und
  Anzahl je `a:start|lern|modi|mt|own|cm` und `l:k<Kapitel>|quiz`). Keine Geräte-Kennung, keine Konto-ID, keine IP. Geschickt alle 60 s bei Änderung und beim
  Verbergen/Verlassen (keepalive), der Server nimmt je Besuch den höchsten Stand. Aktive Zeit nur bei sichtbarem Tab, nach 2 min ohne Tippen/Scrollen/Klicken/Taste Pause.
  Admin-Konten und Geräte mit `stat_skip` zählen nicht. `stat_rollup` löscht Einträge nach 90 Tagen.
- `admin_stats` liefert je Tag zusätzlich `gr`, `e` (Einstufungen), `vg`/`va` (Median, Durchschnitt, Anzahl für Gäste/angemeldet) und `first` (7 Tage bis zum gewählten Tag:
  `g`, `gr`, `vg`, `va`, `ein`, `areas`). Seite: Bereich „Erster Besuch und Verweildauer“ (`nsFirstHtml`), Lernkapitel mit Namen aus den ##-Überschriften der Lernversion.
- Datenschutzerklärung Abschnitt 4 ergänzt (von Claude, 20.12.2026; „Frage angezeigt“ 23.12.2026), `RECHT_STAND` 23. Dezember 2026. Tests: `tests/einstieg-db.js`, `tests/einstieg.js`.

**Herkunft über eigene Links** (seit 24.12.2026, Lenny). **Dafür muss schema.sql erneut laufen**; ohne das läuft die App normal, der Server lässt die Zähler still weg und die Seite zeigt einen Hinweis.
- Links: `/?von=x-profil`, `/?von=x-post`, `/?von=x-antwort`, auch `/en/?von=…` und mit `?lang=…`. Alles, was nicht in der Liste steht, wird ignoriert (Browser und Server).
- **Neuer Link:** in `NSVON` (`js/community/erfassung.js`, mit Anzeigename, der auch in `lang/de.json` und `lang/en.json` steht) und in `_stat_von` (`supabase/schema.sql`) eintragen, dann schema.sql
  ausführen. Nur a–z, 0–9 und Bindestrich, höchstens 19 Zeichen. `TEIL=db node tests/herkunft-online.js` prüft, dass beide Listen gleich sind.
- **Kurze Adressen** (seit 24.12.2026, Lenny): `/x` (auch `/x/`) = `x/index.html`, leitet mit `location.replace` auf `/?von=x-profil` weiter. Andere Parameter und #Anker bleiben, ein
  mitgeschicktes `von` wird ersetzt; ohne JavaScript per Meta-Refresh (dann ohne die anderen Parameter). Vorschau wie die Startseite, Canonical `/`. Zählt nur über `?von=`.
  **Weitere kurze Adresse:** Ordner `x/` unter dem neuen Namen kopieren, darin `x-profil` an allen drei Stellen (Skript, Meta-Refresh, Link) durch den Link aus `NSVON` ersetzen und den Namen
  als drittes Feld in `NSVON` eintragen (`['x-profil','X · Profil','x']`), dann zeigt und kopiert die Statistik sie. schema.sql nur, wenn auch der Link selbst neu ist. Keine `vercel.json` nötig.
  Bei Änderungen an Titel, Beschreibung oder Vorschaubild in `index.html` diese Seiten mit ändern (der Test vergleicht sie).
- Beim Laden der Erfassung gelesen und mit `replaceState` aus der Adresse genommen (andere Parameter und #Anker bleiben), vor `einBoot`; `einDeep` lässt `von` zusätzlich aus.
  Neue Besucher sehen die Einstufungsfrage also wie ohne Zusatz.
- Zähler in `stat_count`: `von:<Link>` = Besuche (einmal je Browser-Sitzung, erst wenn die Seite sichtbar ist), `vonr:<Link>` = Besuche mit mindestens einer Runde (erste Runde der Sitzung,
  jeder Modus samt Marathon und Quiz, nicht die Übungsrunde). Gehen in `stat_ping` mit (`nsVonW`), der Server zählt je Aufruf höchstens 1. Der erste Link einer Sitzung gilt.
- Gemerkt nur in sessionStorage `waveChecker.von` (`k` Link, `von`/`vonr` schon gezählt, `w` noch zu schicken), nie in `statQ`/localStorage. Auf dem Server kein Bezug zu Gerät, Besuch oder Konto.
  Admin, Admin-Geräte, Testmodus, Bots und nie sichtbare Seiten zählen wie sonst nicht.
- Seite: Abschnitt „Herkunft“ (`nsVonHtml`) mit Besuchen, Besuchen mit Runde und Anteil je Link für den gewählten Tag, 7 und 30 Tage (`admin_stats` → `von.d1|d7|d30.<Link>.{b, r}`), „Link kopieren“
  (`nsVonCopy`; auf Englisch der `/en/`-Link). Tage zählen einzeln: Besuch vor und Runde nach Mitternacht stehen an verschiedenen Tagen.
- Datenschutzerklärung Abschnitt 4 ergänzt (von Claude), `RECHT_STAND` 24. Dezember 2026.
- Tests: `node tests/herkunft-online.js` (rund 1 min, auch für „Gerade online“; `TEIL=db|online|herkunft|kurz|seite` einzeln). Vergleicht ein neues Gerät mit `?von=x-post` mit einem ohne Zusatz
  (Frage, Gast, Runde, Verweildauer, Einstufung).

## Mein Lernstand und Wochenrückblick (seit 05.12.2026, Lenny)
Alles Weitere: [docs/lernstand.md](lernstand.md). Server-Teil: Tabelle `learn_results` (nur eigene Zeilen lesbar, schreiben über `learn_save`, Abruf `learn_list`,
`learn_reset`; Funktionen nie `stable`), Push-Art `wk` mit Schalter `push_prefs.wk` (anfangs aus, `push_prefs_set(…, p_wk)`, `push_state` liefert `wk`),
`learn_week_kick()` per pg_cron `lernstand-woche` sonntags 18:00 UTC, Text in `push-senden` (`message`, Art `wk`). **Einrichtung:** schema.sql erneut ausführen,
Function `push-senden` neu deployen. Datenschutzerklärung Abschnitt 4, Absatz „Lernstand“ (Text 1:1 von Lenny).

## Tests
- `node tests/community-db.js` (ohne Browser, rund 2 s): `supabase/schema.sql` in PGlite (Postgres im Node-Prozess) mit Supabase-Nachbau
  (`tests/community/supabase-stub.sql`, `tests/community/pg.js`), 109 Prüfungen (seit 02.12.2026 auch Sperr-Verlauf, Liste der Gesperrten, Konto löschen): Gäste schreiben nur über die Service-Rolle (direkt `need_captcha`), Lesen ohne Anmeldung, Gast postet/löscht, Links, Limits,
  direkte Tabellenzugriffe verboten, Namen, Level, Gold+ blockt, Upranken bis zum eigenen Rang mit Protokoll, Melden/Ausblenden, Admin
  (Liste, Freigeben, Löschen, Sperren, Rang zurücksetzen und aufheben, Protokoll), Storage-Regeln.
- `node tests/community.js` (Playwright, Handy/iPad/PC, rund 100 s; `NUR=PC`, `SHOTS=Ordner` für Bildschirmfotos): supabase-js wird durch eine
  Attrappe ersetzt, die jeden Aufruf an dieselbe PGlite-Datenbank weitergibt (echte Regeln, RLS). Echte Tipps: Lesen ohne Anmeldung, keine Insel,
  Gast postet Text und Bild (≤ 200 KB), Link abgelehnt, Kommentar und Löschen, Tageslimit, Gold+ für Gast und Bronze gesperrt, E-Mail-Link mit
  Rückweg, Name, Level übernommen, Upranken bis Gold, dann Gold-Beitrag, Melden von drei Geräten blendet aus, Moderation (Rang zurücksetzen,
  Freigeben, Gerät sperren, Löschen samt Bild, Protokoll), geteilte Zählung mit Prüfergebnis, Kontrast hell/dunkel, keine Scrollleiste, keine Konsolenfehler. Turnstile: Die Edge Function läuft mit ihrem echten Code
  (`supabase/functions/gast-schreiben/index.ts`, Node streicht die Typen) gegen nachgebautes fetch (Auth, Cloudflare, PostgREST): gültiges Token speichert,
  falsches bzw. fehlendes Token und direkter Aufruf von `post_create` werden abgelehnt, Konten holen kein Token.
- `node tests/konto.js` (Playwright, Handy/iPad/PC, rund 50 s, seit 02.12.2026): Rang-Symbol als Gast und angemeldet (auch nach Neuladen, Kopfzeile
  einzeilig), Rang-Blatt mit Anmelden bzw. Konto, @Name ändern (30-Tage-Sperre), Abmelden, Konto löschen, Freunde-Symbol; Admin: Profil-Blatt, Sperren mit
  Grund (Konto und Gerät), Reiter „Gesperrt“, Entsperren mit Rückfrage, Verlauf „Früher gesperrt“; Nicht-Admin sieht nichts davon.
- `node tests/zaehlung-teilen.js` (Playwright, Handy/iPad/PC, rund 40 s, seit 03.12.2026): echtes Hochladen, fünf Zählungen in drei Größen, Stapel an
  Hoch und Tief, Teilen und Posten mit echten Tipps, `count_data`, Seitenverhältnis, Feed/Beitrag Größe 1–3, Ergebniskarte, Vollbild (+, Wischen,
  zwei Finger/Mausrad, Subwellen gezoomt, Zurücksetzen, Doppeltipp, ✕, Esc), alter Beitrag ganz, Rückfall ohne `post_count_set`; `SHOTS=Ordner`.
- `node tests/zaehlung-ansicht.js` (Playwright, Handy/iPad/PC (dunkel), rund 30 s, seit 04.12.2026): „Vergrößern“ (Lage, Größe, Kontrast, öffnet nur das
  Vollbild), drei Größen ohne Zoom in Feed, Beitrag und Vollbild, keine Überlappung, nichts außerhalb; PC: Mausrad nur Zeitachse um die Maus, Strg + Mausrad,
  Ziehen, + / −, Taste +, Zurücksetzen; Handy/iPad: zwei Finger, Wischen; Streifen „↔ Zeitachse ziehen“ (Lage, strecken um den Finger, stauchen,
  Doppeltipp zurück, mit echtem Touch bzw. Maus); gezoomt Größe 4; „Original ausblenden“ 100 % (weiße Fläche, Kerzen aus
  `post_get`, Kontrast der Labels), nach Neuladen gemerkt, Hinweis ohne Verlauf; `SHOTS=Ordner`.
- `node tests/ungelesen.js` (Playwright, Ben mit Konto am PC und am Handy, Gast am iPad, rund 10 s, seit 04.12.2026): erster Besuch ohne Zahlen, neue
  Beiträge und Gegenzählungen anderer je Chat (eigene und ausgeblendete nicht), fett nur mit Ungelesenem, Bildschirmleser-Text, Startseite „x neu“ und
  roter Punkt, Chat öffnen (echter Tipp) = 0, zweites Gerät kennt den Besuch, Gast im localStorage auch nach Neuladen, ungültige/zukünftige Zeitpunkte.
- `node tests/fortschritt.js` (Playwright, zwei Geräte, rund 35 s, seit 03.12.2026): Gast-Fortschritt beim Anmelden zusammengeführt (höherer Stand je
  Wert, Hinweis), zweites Gerät übernimmt, gleichzeitiges Speichern verliert nichts, Zurücksetzen, Gäste ohne Serveraufruf.
- `node tests/galerie-db.js` (ohne Browser, rund 2 s, seit 04.12.2026): Speichern nur Konten, Titel, Bild im eigenen Ordner, Grenze 50, Umbenennen, Löschen, RLS (Dritte lesen nichts), Teilen an Freunde (Karte, nach dem Löschjob nur Titel), Gegenzählungen (nur zum eigenen Chart dieses Beitrags, gleiches Bild, ersetzen, melden, löschen, Admin), Konto löschen.
- `node tests/galerie.js` (Playwright, zwei Konten Anna und Ben, Handy/iPad/PC, rund 100 s, seit 04.12.2026): Gast-Hinweis, Speichern mit Titelvorschlag, Galerie aus Rang-Blatt und „Eigenen Chart prüfen“, Umbenennen, Öffnen ohne neue Erkennung, Grenze 45/50 und Löschen, an Freund senden, Chat-Karte und Vollbild, eigene Zählung mit/ohne Vorlage, Beitrag mit Verlauf, Gegenzählung, Reiter umschalten, melden, löschen, Dritte sehen nichts, Datenschutz-Absatz.
- `tests/community/browser.js`: gemeinsame Supabase-Attrappe (liest `FAKE` aus `tests/community.js`).
- Alle brauchen `npm i @electric-sql/pglite` (der UI-Test zusätzlich Playwright) im Ordner von `NODE_PATH`.
- Nach dem Einspielen des Schemas einmal live prüfen: `?community=1` öffnen, Chat-Liste erscheint, als Gast posten und löschen.
- `node tests/turnstile.js` prüft `gast-schreiben` (`LIVE=1` auch gegen die veröffentlichte Function).
- Nach Änderungen an `schema.sql` oder `js/community/` mindestens `community-db.js` und `community.js` laufen lassen. `TEIL=verfassen node tests/community.js` nur „Neuer Beitrag“.
- Mit „Ungelesen je Chat“ und „Geteilte Charts besser lesbar“ angepasst: `navigation.js`, `konto.js`, `rechtliches.js`, `community.js`, `zaehlung-teilen.js`.

## Offen
- Freischalten, wenn Lenny es sagt (Impressum, Datenschutzerklärung, Community-Regeln stehen seit 30.11.2026). Später eigene Domain mit Resend statt Gmail, Google-Login. Turnstile live erst prüfbar, wenn Funktion und Secret eingerichtet sind.
- Kein Live-Update für Beiträge (nur Privatchats haben Echtzeit): neue Beiträge erscheinen nach dem nächsten Öffnen des Chats.
- Konto löschen gibt es seit 02.12.2026 im Rang-Blatt. Dateien aus Privatchats des gelöschten Kontos bleiben im Bucket `dm`, bis der Löschjob sie entfernt;
  die Datenschutzerklärung beschreibt das seit 02.12.2026 (Abschnitt Community; Speicherung von @Name und E-Mail im Browser).
- „In Community teilen“ ist seit 03.12.2026 über den ganzen Zählablauf geprüft (`tests/zaehlung-teilen.js`).
- **schema.sql erneut im SQL Editor ausführen** (05.12.2026: Mein Lernstand und Wochenrückblick, dazu `push-senden` neu deployen, siehe docs/lernstand.md; 05.12.2026 nachts: Nutzungsstatistik, siehe „Statistik“; 05.12.2026: Prognosen, siehe oben, dazu pg_cron, Secret und Function `prognosen`; 04.12.2026: Chart-Galerie und Gegenzählungen, siehe oben; 03.12.2026: `posts.count_data`, `post_count_set`, Tabelle `progress`, `_jmax`, `progress_save`). Bis dahin
  teilt die App flache Bilder und speichert den Fortschritt nur lokal (keine Fehlermeldung).
