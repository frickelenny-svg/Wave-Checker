# Rechtliches, Datensparsamkeit, Feedback (Tally), `?chart=`

## Rechtliches und Datensparsamkeit (seit 30.11.2026, Lenny)
- Seiten Impressum, Datenschutzerklärung, Community-Regeln: Texte in `RECHT` (bis 07.12.2026 1:1 von Lenny; seitdem darf Claude neue Absätze für neue Funktionen selbst schreiben und direkt eintragen, Lenny am 07.12.2026) (`js/ui/rechtliches.js`), nur dort ändern; `RECHT_STAND`
  („Stand“ der Datenschutzerklärung) beim Veröffentlichen einer Textänderung anpassen. `recht(k)` merkt die Ansicht (wie `peek`), „← Zurück“
  (`rechtBack`) setzt sie samt Scrollposition wieder ein (Lernbereich: Kapitelleiste, Community: neu zeichnen, falls inzwischen geladen).
  Direkt: `#impressum`, `#datenschutz`, `#community-regeln`.
- Links: Startseite und Spielmodi-Ordner `startFuss()` (Impressum · Datenschutz · Feedback, seit 30.11.2026), Fußbereich `rechtFuss()` im Lernbereich und in der Chat-Liste (mit Community-Regeln, solange `CM_ON`);
  Anmelde-Blatt „Mit der Anmeldung akzeptierst du die Community-Regeln und die Datenschutzerklärung.“, unter „Chart teilen“ und „Kommentieren“ (`CM_RL`).
- Abschnitt „Feedback-Formular“ (Tally) nur mit `APP_CFG.feedback` (`js/konfig.js`); die Nummern danach rücken sonst auf. Beim Aktivieren von Tally auf `true`.
- Beim Laden nur der eigene Server (Ausnahme seit 30.11.2026: „Neu in der Community“ auf der Startseite, siehe [startseite-navigation.md](startseite-navigation.md); in der Datenschutzerklärung im Abschnitt Community erwähnt; seit 05.12.2026 nachts außerdem die Nutzungsstatistik: supabase-js vom eigenen Server, stat_ping und Presence, nicht auf localhost): Schriften aus `fonts/` (DM Sans 400/500/700, Bricolage Grotesque 600/700/800, nur Latin; neue Schnitte als woff2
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
