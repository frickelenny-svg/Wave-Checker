# Admin-Testmodus (seit 21.12.2026, Lenny)

Lenny probiert die App aus wie ein neuer Besucher oder mit seinem Konto. Nichts wird gezählt, echte Daten bleiben unberührt, Testdaten sind nach „Beenden“ weg.

**Dafür muss Lenny `supabase/schema.sql` erneut im SQL Editor ausführen.** Keine Edge Function neu deployen. Ohne das: „Testmodus starten“ meldet, dass die Funktion
auf dem Server noch nicht eingerichtet ist, sonst ändert sich nichts.

## Bedienung
- Moderation bzw. Seite „Statistik“ → „Testmodus starten“ (nur Admin, `tmBtn`) → „Wie ein neuer Besucher“ (leerer Speicher, abgemeldet, Einstufungsfrage) oder
  „Mit meinem Konto“ (Kopie des Spielstands, angemeldet; Abmelden gilt nur im Test).
- Oben immer der Balken „Testmodus · wird nicht gezählt“ mit „Beenden“. Der Test gilt für diesen Tab, übersteht Neuladen, endet auch beim Schließen des Tabs, spätestens nach 24 Stunden.

## Aufbau (`js/testmodus.js`, erstes Skript)
Unterhalb der App gebaut, damit künftige Funktionen ohne Zutun dabei sind:
- **Speicher:** `localStorage`/`sessionStorage` sind Ersatzspeicher (`tmStore`), abgelegt im echten sessionStorage unter `wcTest.l.*`/`wcTest.s.*`, Zustand in `wcTest`.
  Einzige Ausnahme: Frischt Supabase die Anmeldung des Admins auf, geht die neue Sitzung in den echten Speicher zurück (sonst wäre er nach dem Test abgemeldet).
- **Server:** `fetch` ist umgeleitet (`tmFetch`). Jeder Funktionsaufruf läuft über `test_rpc(p_token, p_fn, p_args)`: mit den Rechten des Aufrufers echt ausgeführt, danach
  zurückgenommen; die Antwort ist echt. Deshalb gibt es im Test keine gespeicherten Beiträge, Nachrichten oder Charts (nach dem Neuladen einer Liste fehlen sie).
- **Gesperrt** (Fehler `test_mode`): Dateien hochladen, direkte Schreibzugriffe auf Tabellen, neue Konten per E-Mail, Edge Functions außer denen in `TMFN`.
- **EW-Marathon** braucht einen gespeicherten Lauf: er läuft über einen Wegwerf-Gast (`test_guests`), zählt nie (`_stat_nostat`), lässt sich nicht eintragen (`mt_srv_claim`)
  und wird beim Beenden samt Gast gelöscht (`test_end`).
- **Statistik** zusätzlich ganz aus: `NS_ON` und `nsOff` fragen `TM.on`.
- **Schutz:** `test_start` prüft das Admin-Konto auf dem Server und gibt einen Schlüssel aus; ohne gültigen Schlüssel antwortet `test_rpc` mit `test_expired`, der Test endet von selbst.

## Regeln für neue Funktionen
- Neue Datenbank-Funktion, neuer localStorage-Schlüssel, neuer Zähler: nichts zu tun.
- Neue Edge Function, die im Test laufen soll: in `TMFN` eintragen (`true`, Prüfung des Aufrufs oder `'guest'`), sonst ist sie gesperrt. **Nie `true`, wenn sie etwas speichert oder zählt.**
- Neue Vollbild-Ansicht (`position:fixed`, oben 0): in `css/app.css` bei „Admin-Testmodus“ um `var(--tmh)` nach unten rücken.
- Keine anderen Browser-Speicher (IndexedDB, Cookies, Cache) verwenden: die kennt der Testmodus nicht.
- Kein Schritt in der Einführung (nur Admin), Datenschutzerklärung unverändert (keine Daten von Nutzern).
- Datenbank (`schema.sql`): Tabellen `test_sessions`, `test_guests`, Funktionen `test_start`, `test_rpc`, `test_guest`, `test_end`.

## Test
`node tests/testmodus.js` (rund 2,5 min; `TEIL=1` nur Datenbank, rund 2 s; `NUR=Handy|PC`, `SHOTS=Ordner`): zweimal „neuer Besucher“, einmal „mit meinem Konto“ auf Handy und PC,
Vergleich der ganzen Datenbank und des echten Speichers vorher/nachher, Gast sieht den Knopf nicht und kann den Test nicht erzwingen, Balken auf allen Bildschirmen.

Nach Änderungen an Statistik, Anmeldung oder `js/testmodus.js` laufen lassen.
