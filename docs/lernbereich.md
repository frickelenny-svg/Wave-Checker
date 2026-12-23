# Lernbereich: Inhaltsverzeichnis, „Warum? Regel ansehen →“

Englische Lerninhalte: [sprache.md](sprache.md). Quiz: [quiz-grundbegriffe-neu.md](quiz-grundbegriffe-neu.md).

## Inhaltsverzeichnis im Regelwerk (seit 02.12.2026, Lenny)
- **Inhaltsverzeichnis im Regelwerk:** `mdToHtml` baut es aus den `##`-Überschriften und Unterkapiteln (Zeile nur aus `**fett**`, davor/danach Leerzeile
  oder Block; ids `lk-3-2`), eingefügt nach dem ersten Kapitel, „↑ Inhalt“ (`.lup`) am Ende jedes Kapitels danach. `learnGo` scrollt sanft und
  führt bis zu viermal nach, weil Bilder (lazy) beim Vorbeiscrollen den Text verschieben; Tipp/Wischen/Mausrad bricht ab.
- Lernversion: Tabelle „Alle Muster auf einen Blick“, Dreifache Form → „Welle 2 und 4, Welle B von Flats“ (die KI-Fassung des Regelwerks unverändert).
- Test: `node tests/inhalt.js` (Playwright, Handy/iPad/PC, rund 60 s: Lage, alle Kapitel und Unterkapitel, sanfte Sprünge mit echten Tipps, Ziel unter der Kapitelleiste, „↑ Inhalt“, Tabelle).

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
