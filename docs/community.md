# Community (Chats): Übersicht zum Weiterarbeiten

Neu am 30.11.2026 (Lenny). Vorlage: klickbarer Prototyp „Community · Prototyp“ auf dem Design-Canvas
(https://claude.ai/artifact/MGFUNmmWnvDRy3bbXS6iFe, `project/Community.dc.html`). Gestaltung: DESIGN.md, Abschnitt „Community“.

**Versteckt bis zum Start:** nur über `https://elliott-wellen-checker.vercel.app/?community=1` erreichbar (`CM_ON`), keine Insel im Hauptmenü,
keine Station am Handy-Pfad. Freischalten siehe ganz unten.

## Aufbau
| Teil | Datei |
|---|---|
| Tabellen, Regeln (Row Level Security), alle Schreib- und Lesefunktionen, Storage-Bucket | `supabase/schema.sql` |
| Verbindung: Einstellungen `CM_CFG`, supabase-js laden (`cmSb`), Aufrufe (`cmRpc`), Fehlertexte (`cmErrText`), Gast-Anmeldung (`cmAuth`), Bot-Schutz-Haken (`cmCaptcha`), E-Mail-Link (`cmMailLink`), Bilder (`cmShrink`, `cmUpload`), Links (`CM_LINK`) | `js/community/daten.js` |
| Oberfläche: `community()`, Chat-Liste `cmList`, Chat `cmFeed`, Beitrag `cmPost`, Schreiben `cmCreate…`/`cmPublish`, Kommentare `cmComment`, Melden `cmReport`, Upranken `cmUprank`, Moderation `cmAdmin`, Blätter `cmSheet`, geteilte Zählung `cmShareCount` | `js/community/community.js` |
| Knopf „In Community teilen“ im Ergebnis von „Eigenen Chart prüfen“ (nur mit `?community=1`) | `js/modi/prognose.js` (`#occm`) |
| Start mit `?community=1` | `js/start.js` |
| Tägliche Abfrage gegen die Inaktivitäts-Pause | `.github/workflows/supabase-ping.yml` |

- supabase-js (2.115.0, jsDelivr) wird erst geladen, wenn die Community geöffnet wird. Der übrige Teil der App bleibt ohne Server.
- **Alles Schreiben läuft über Datenbank-Funktionen** (`post_create`, `comment_create`, `post_delete`, `comment_delete`, `report_create`,
  `profile_set_name`, `sync_level`, `uprank`, `admin_*`). RLS ist auf jeder Tabelle an, es gibt nur Lese-Regeln; direkte Schreibzugriffe über
  die API sind für alle verboten. Gelesen wird über `channel_list`, `post_list`, `post_get`, `community_me` (Hidden-Regeln gelten auch dort).
- Fehler kommen als Code aus `raise exception` (`limit_post`, `need_rank`, `no_links` …) und werden in `cmErrText` zu Sätzen.
- Kein Secret Key nötig: Es gibt keine Edge Function. Alles läuft mit dem öffentlichen Publishable Key, geschützt durch RLS.

## Bereiche und Rechte
| Bereich | Kanäle | Lesen | Posten und Kommentieren |
|---|---|---|---|
| Elliott-Wellen lernen | # Fragen & Antworten | alle, ohne Anmeldung | alle, auch Gäste |
| Allgemein | # Aktien, # Crypto, # Rohstoffe | alle | alle, auch Gäste |
| Gold+ | # Aktien, # Crypto, # Rohstoffe | alle | nur Konten mit Rang Gold oder höher (`channels.min_rank` = 3) |

Beiträge: Titel, Text und entweder ein Bild oder eine geteilte Zählung (Bild mit Labels aus `ocPng` plus Prüfergebnis `check_state` ok/warn/bad
und `check_text`) oder nur Text. Kommentare darunter.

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
- Anmeldung per E-Mail-Link ohne Passwort (`signInWithOtp`, Rückweg `?community=1`). Google-Login später: Provider im Dashboard einschalten,
  Knopf im Anmelde-Blatt ergänzen (`signInWithOAuth`).
- Beim ersten Mal wählt man einen Namen (eindeutig unter Konten, 2–24 Zeichen). Gäste tragen ein Abzeichen „Gast“, damit niemand sich als Mitglied ausgibt.
- Rang nach Level der App: Bronze ab 5, Silber ab 20, Gold ab 35, Platin ab 55 (`rank_of_level`, `cmRankOf`). Beim Öffnen der Community wird das
  Level übernommen, wenn es gestiegen ist (`sync_level`, sinkt nie). **Das Level stammt aus dem Browser und ist nicht fälschungssicher**; dagegen
  hilft „Rang zurücksetzen“ in der Moderation.
- Upranken: Ein Konto hebt ein anderes Konto um eine Stufe, höchstens bis zum eigenen Rang (Knopf „↑ Upranken“ beim Namen, nur wenn möglich).
  Protokoll in `uprank_log` (wer, wen, von, nach, wann). Wirksamer Rang = höchstens `rank_cap`, sonst der höhere aus Level und Uprank.

## Moderation
- Melden mit Grund (Spam oder Werbung, Beleidigend, Falsche Anlageversprechen, Sonstiges mit optionaler Notiz), je Person und Inhalt einmal,
  nicht den eigenen. Ab 3 offenen Meldungen ausgeblendet (`hidden`), sichtbar nur noch für Autor und Admin.
- Admin-Ansicht (Knopf „Moderation“ in der Chat-Liste, nur für `profiles.is_admin`): alle gemeldeten bzw. ausgeblendeten Inhalte mit Gründen und
  Notizen; Freigeben (wieder sichtbar, Meldungen erledigt), Löschen (samt Bild), Gerät bzw. Konto sperren/entsperren, Rang zurücksetzen (Upranks weg,
  Rang auf 0 begrenzt, auch höheres Level hebt ihn nicht) bzw. Rang-Sperre aufheben, Ansehen. Admin kann außerdem in jedem Beitrag löschen und sperren.
  Alle Admin-Schritte stehen in `admin_log`.

## Einrichtung in Supabase (einmalig)
1. **Schema:** Dashboard → SQL Editor → New query → Inhalt von `supabase/schema.sql` einfügen → Run. Mehrfach ausführbar (für spätere Änderungen erneut).
2. **Gäste:** Authentication → Sign In / Providers → „Allow anonymous sign-ins“ einschalten → Save.
3. **Rückweg des E-Mail-Links:** Authentication → URL Configuration → Site URL `https://elliott-wellen-checker.vercel.app`, unter Redirect URLs
   `https://elliott-wellen-checker.vercel.app/**` hinzufügen (für lokale Tests zusätzlich `http://localhost:*/**`).
4. **Admin:** In der App `?community=1` öffnen, oben „Als Gast · Anmelden“ → E-Mail-Link → Namen wählen. Dann im SQL Editor (eigene Adresse):
   `update public.profiles set is_admin = true where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');`
5. **E-Mail-Versand:** siehe nächster Abschnitt. Ohne eigenen Versand kommen Anmelde-Links nur an Adressen aus deinem Supabase-Team an.
6. **Wach halten:** GitHub → Actions → „Supabase wach halten“ → Run workflow (einmal von Hand testen). Läuft dann täglich 06:17 UTC.

## E-Mail-Versand
Der eingebaute Versand von Supabase ist nur zum Ausprobieren: sehr wenige Mails pro Stunde und nur an Mitglieder des eigenen Supabase-Teams.
Für echte Nutzer braucht die Community einen eigenen SMTP-Versand. Empfehlung: **Resend** (kostenlos 3.000 Mails im Monat, 100 am Tag).
Resend braucht eine **eigene Domain** (unter `vercel.app` kann man keine DNS-Einträge setzen); eine `.de`-Domain kostet wenige Euro im Jahr und
kann auch für die App selbst dienen (Vercel → Domains).
1. resend.com → Konto → Domains → Add Domain (z. B. `mail.deinedomain.de`) → die angezeigten DNS-Einträge (SPF/DKIM) beim Domain-Anbieter eintragen → Verify.
2. Resend → API Keys → Create (Recht „Sending access“). Den Schlüssel nirgends in den Code schreiben.
3. Supabase → Authentication → Emails → SMTP Settings → „Enable custom SMTP“: Host `smtp.resend.com`, Port `465`, Username `resend`,
   Password = der Resend-API-Key, Sender `community@mail.deinedomain.de`, Name „Wave Checker“ → Save.
4. Supabase → Authentication → Rate Limits → „Rate limit for sending emails“ z. B. auf 30 pro Stunde erhöhen.
5. Optional deutsche Vorlage: Authentication → Emails → Templates → Magic Link: Betreff „Dein Anmelde-Link für Wave Checker“, Text
   „Hallo, tippe hier, um dich in der Wave-Checker-Community anzumelden: <a href="{{ .ConfirmationURL }}">Anmelden</a>. Hast du das nicht angefordert, ignoriere die Mail.“
Ohne eigene Domain: Brevo (300 Mails am Tag kostenlos) erlaubt eine einzelne Absender-Adresse ohne Domain; Mails von einer Gmail-Adresse landen dann
aber oft im Spam. Mit Domain ist Resend die bessere Wahl.

## Bot-Schutz Cloudflare Turnstile (Schritt 2)
Eingehängt über die Captcha-Funktion von Supabase Auth, also ohne eigenen Server:
1. Cloudflare → Turnstile → Add widget → Domain `elliott-wellen-checker.vercel.app` (und `localhost` zum Testen), Modus „Managed“ bzw. „Invisible“.
2. Site-Key in `js/community/daten.js` bei `CM_CFG.turnstile` eintragen.
3. Secret-Key nur im Supabase-Dashboard: Authentication → Attack Protection → „Enable Captcha protection“ → Provider Turnstile → Secret eintragen → Save.
Danach verlangt Supabase bei jeder Gast-Anmeldung und jedem E-Mail-Link ein Token; `cmCaptcha()` holt es (Widget unten mittig, `.cmts`).
Wichtig: Schritt 2 und 3 zusammen veröffentlichen, sonst klappen Gast-Anmeldungen nicht.

## Freischalten (wenn Impressum und Datenschutz da sind)
- `CM_ON` in `js/community/daten.js` auf `true` setzen (oder die Bedingung entfernen), Insel im Hauptmenü (`isl(...)` in `js/ui/startseite.js`) und
  Station am Handy-Pfad (`STN`) ergänzen, Schritt im Wegführer, Tutorial „So geht's“ falls gewünscht.
- Datenschutz: Supabase (Region Frankfurt) speichert Beiträge, Spitznamen, E-Mail-Adressen (Konten), zufällige Gast-IDs und Meldungen;
  Bilder liegen öffentlich lesbar im Bucket `community`. Turnstile (Cloudflare) und jsDelivr (supabase-js) werden erst beim Öffnen der Community geladen.

## Tests
- `node tests/community-db.js` (ohne Browser, rund 2 s): `supabase/schema.sql` in PGlite (Postgres im Node-Prozess) mit Supabase-Nachbau
  (`tests/community/supabase-stub.sql`, `tests/community/pg.js`), 94 Prüfungen: Lesen ohne Anmeldung, Gast postet/löscht, Links, Limits,
  direkte Tabellenzugriffe verboten, Namen, Level, Gold+ blockt, Upranken bis zum eigenen Rang mit Protokoll, Melden/Ausblenden, Admin
  (Liste, Freigeben, Löschen, Sperren, Rang zurücksetzen und aufheben, Protokoll), Storage-Regeln.
- `node tests/community.js` (Playwright, Handy/iPad/PC, rund 100 s; `NUR=PC`, `SHOTS=Ordner` für Bildschirmfotos): supabase-js wird durch eine
  Attrappe ersetzt, die jeden Aufruf an dieselbe PGlite-Datenbank weitergibt (echte Regeln, RLS). Echte Tipps: Lesen ohne Anmeldung, keine Insel,
  Gast postet Text und Bild (≤ 200 KB), Link abgelehnt, Kommentar und Löschen, Tageslimit, Gold+ für Gast und Bronze gesperrt, E-Mail-Link mit
  Rückweg, Name, Level übernommen, Upranken bis Gold, dann Gold-Beitrag, Melden von drei Geräten blendet aus, Moderation (Rang zurücksetzen,
  Freigeben, Gerät sperren, Löschen samt Bild, Protokoll), geteilte Zählung mit Prüfergebnis, Kontrast hell/dunkel, keine Scrollleiste, keine Konsolenfehler.
- Beide brauchen `npm i @electric-sql/pglite` (der UI-Test zusätzlich Playwright) im Ordner von `NODE_PATH`.
- Nach dem Einspielen des Schemas einmal live prüfen: `?community=1` öffnen, Chat-Liste erscheint, als Gast posten und löschen.

## Offen
- Turnstile (Keys folgen), eigener E-Mail-Versand (Domain), Google-Login.
- Kein Live-Update: neue Beiträge erscheinen nach dem nächsten Öffnen des Chats (Supabase Realtime wäre möglich).
- „In Community teilen“ im Ergebnis von „Eigenen Chart prüfen“ ist im UI-Test nur über `cmShareCount` geprüft, nicht über den ganzen Zählablauf.
