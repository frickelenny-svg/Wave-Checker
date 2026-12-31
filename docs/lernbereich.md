# Lernbereich: Inhaltsverzeichnis, „Warum? Regel ansehen →“

Englische Lerninhalte: [sprache.md](sprache.md). Quiz: [quiz-grundbegriffe-neu.md](quiz-grundbegriffe-neu.md).

## Inhaltsverzeichnis im Regelwerk (seit 02.12.2026, Lenny)
- **Inhaltsverzeichnis im Regelwerk:** `mdToHtml` baut es aus den `##`-Überschriften und Unterkapiteln (Zeile nur aus `**fett**`, davor/danach Leerzeile
  oder Block; ids `lk-3-2`), eingefügt nach dem ersten Kapitel, „↑ Inhalt“ (`.lup`) am Ende jedes Kapitels danach. `learnGo` scrollt sanft und
  führt bis zu viermal nach, weil Bilder (lazy) beim Vorbeiscrollen den Text verschieben; Tipp/Wischen/Mausrad bricht ab.
- Test: `node tests/inhalt.js` (Playwright, Handy/iPad/PC, rund 60 s: Lage, alle Kapitel und Unterkapitel, sanfte Sprünge mit echten Tipps, Ziel unter der Kapitelleiste, „↑ Inhalt“, Cheat Sheet).
- Sprung aus dem Quiz (`jumpTo`, 31.12.2026): zuerst die fette Zwischenüberschrift im Kapitel, sonst der erste Absatz, der so beginnt; Abstand zur Kapitelleiste über `scroll-margin-top`. Test: `node tests/sprungziele.js`
  (alle Ziele aus `quiz/fragen.json`, Handy/iPad/PC, Deutsch/Englisch, dazu die Balken unter „Meine Ränge“; rund 70 s).

## Cheat Sheet „Alle Muster auf einen Blick“ (seit 27.12.2026, Lenny; ersetzt die Tabelle)
- Platz im Text: Zeile `[[cheatsheet]]` in beiden Lernversionen, `mdToHtml` setzt `csHtml()` ein. Überschrift, Einleitungssatz und das Sprungziel `SUB-K` (Einleitungssatz) bleiben.
- Alles in `js/ui/cheat-sheet.js`: Datenliste `CSL` je Muster (`p` = x,Preis; `teile`, `bau`, `merk`, `regeln`, `orient`, `vor`), Gruppen und Reihenfolge `CSG`. Namen und Labels
  kommen aus `PAT`. **Text ändern → deutscher Text ist der Schlüssel, auch in `lang/de.json` und `lang/en.json`** (der Lernbereich ist `translate="no"`, deshalb übersetzt `csT`).
- Zeichnung: `csGeo(k, art)` rechnet, `csSvg` gibt SVG aus, `csMal` malt aufs Poster. Arten in `CSM`: `k` Kachel (Hauptwellen), `g` Detailansicht (Innenleben, Hauptwellen breit dahinter),
  `c` Karte und Bild (Innenleben, Anteile in `CSI`). Gestrichelte Linien setzen an Labels aus (`csLuecke`).
- Unter 700 px Kacheln in 2 Spalten, ab 700 px Karten (2 Spalten, ab 900 px 3, ab 1080 px 4); beides steht im Dokument, `css/app.css` blendet um.
- Detailansicht (`csOpen`, `csZeig`, `csZu`, `csWeg`, Zustand `CSD`): liegt über der Seite, die stehen bleibt. Eigener Verlaufseintrag (`history.state.cs`), damit die Zurück-Geste
  sie schließt; auch „← Übersicht“ und Esc gehen über den Verlauf. „Voriges“/„Nächstes“ laufen im Kreis und legen keine Einträge an.
- „Als Bild speichern“ (`csBild`, `csPng`): Poster 1440 px breit in doppelter Auflösung, immer 4 Spalten und hell (feste Farben `CSH`), Sprache der App, Adresse = `location.host`.
  Touch-Geräte: Teilen-Menü (`tbShare`), sonst Datei `elliott-wellen-cheat-sheet.png` (`tbSave`). Nichts davon wird gezählt oder gespeichert.
- Test: `node tests/cheat-sheet.js` (Handy 360/390, iPad hoch/quer, PC; hell/dunkel; Deutsch/Englisch; rund 30 s; `AUS=<Ordner>` speichert Bilder). `node tests/cheat-sheet.js punkte`
  prüft nur die Punkte gegen die harten Regeln in `PAT` (ohne Browser). **Nach Änderungen an `CSL` oder an harten Regeln laufen lassen.**

## „Warum? Regel ansehen →“ (seit 05.12.2026, Lenny)
- Zuordnung jeder Regel-ID (PAT, W4-3, Subwellen-Regeln `s:…` aus „Fehler finden“, interne `SUB-3`/`SUB-5`/`SUB-K` der Unterteilungsprüfung, `IMP-4` für
  „falsche Richtung“) zu einer Stelle der Lernversion in `regel-anker.json` (Anleitung oben in der Datei: `kapitel`, optional `abschnitt`, `text`, `welle`,
  `je_muster`). **Neue Regel → Eintrag dort**, sonst kein Link-Ziel (`tests/warum.js` prüft, dass jede Regel eine auffindbare Stelle hat).
- Link `whyLink(id, {Q|p, lv:'r'|'w'|'f', from})` hinter Befunden, die eine Regel nennen: `lvlNote` (Warnsignale/Faustregeln aller Modi), Tipp 2 in
  „Chart durchzählen“, „Muster erkennen – Schwer“/Tagesaufgabe, „Subwellen zählen“, Tipp 2/3 in „Wie geht es weiter?“, Auflösungen in „Fehler finden“
  Leicht/Schwer, alle Befunde in „Eigenen Chart prüfen“ (Fehler mit `e.id` bzw. `e.rid`, Warnsignale, Unterteilung). Nicht beim ersten „Noch nicht ganz“
  (sonst verrät der Link die Regel vor den Tipps). Geteilte Zählungen: Zeilen `IMG.res.rows` bzw. `ocData().res.rows` tragen `r` (Regel) und `p` (Muster),
  `cmCheckCard` hängt den Link an (`from:'post'`); IDs aus der Datenbank nur `[A-Za-z0-9:-]`.
- Im EW-Marathon nirgends (28.12.2026, Lenny): `whyLink` liefert bei `EWM.on` nichts, dort gibt es „Kurze Erklärung“ (docs/marathon.md).
- `whyGo` lädt die Zuordnung selbst (`await whyLoad()`). Seit 05.12.2026 stand der Aufruf versehentlich in einem Kommentar, der Link öffnete nur den Anfang der Lernseite;
  behoben am 28.12.2026. `tests/warum.js` lädt sie vorab und merkt das nicht, `tests/marathon-erklaerung.js` prüft es frisch geladen.
- Tipp (ein Klick-Weg für alle, Capture auf `[data-why]`): Ansicht wie `peek` als DOM aufheben (`PEEK.why`, Runde bleibt unverändert, nichts wird neu
  aufgebaut), `showLearn`, Stelle suchen, hervorheben, mit `learnGo` hinscrollen. „← Zurück zu meiner Zählung“ (aus einem Beitrag „← Zurück zum Beitrag“)
  = `learnBack`. Darunter „Noch unklar? Frag die Community“ (nur `CM_ON`): „Neuer Beitrag“ in `lernen-fragen` mit Titel aus Regel und Welle, Text leer;
  angehängt die geprüfte eigene Zählung wie „In Community teilen“ (`PGS.share()`), sonst der Chart der Runde als Bild (`chartPng`, beim Tipp aufgenommen).
- Test: `node tests/warum.js` (Playwright, Handy/iPad/PC mit Community-Attrappe, rund 60 s): Zuordnung vollständig und auffindbar, „Fehler finden“
  Leicht/Schwer, „Eigenen Chart prüfen“ (IMP-1), Hervorhebung, Zurück unverändert, Community-Frage mit Anhang, Link im Beitrag, Faustregel dezent.
