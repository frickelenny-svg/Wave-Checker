# Englische Version (seit 08.12.2026, Lenny)

Etappe 1 von 3: Grundgerüst und Oberfläche. Lerninhalte (Lernversion, Tutorials, Quiz) folgen später. Glossar zum Prüfen: [glossar-de-en.md](glossar-de-en.md).

## Wie es funktioniert

- `js/sprache.js` ist das zweite Skript (nach `js/konfig.js`), damit alles danach `LANG`, `LOC`, `t()` und `tx()` kennt.
- **Schlüssel = deutscher Text.** `lang/en.json` ordnet jedem deutschen Text den englischen zu. Fehlt ein Eintrag, bleibt der deutsche
  Text stehen (Deutsch ist der Rückfall). `lang/de.json` ist nur eine Liste aller Schlüssel zum Nachschlagen (Deutsch → Deutsch), sie wird nicht geladen.
- Nur bei Englisch wird `lang/en.json` geladen (synchron beim Start, rund 2.100 Einträge). Bei Deutsch läuft nichts mit, die App ist unverändert.
- **Übersetzung beim Einfügen ins Dokument:** Die App baut ihre Bildschirme mit `innerHTML` aus deutschen Texten. `js/sprache.js` übersetzt
  Textknoten und die Attribute `title`, `placeholder`, `aria-label`, `alt`, `aria-roledescription`, sobald sie ins Dokument kommen
  (eingehängte `innerHTML`/`textContent`/`innerText`/`insertAdjacentHTML`/`setAttribute` plus MutationObserver). So musste der Code der Modi
  kaum angefasst werden.
- **Muster mit Platzhaltern:** Schlüssel mit `{0}`, `{1}` … passen auf beliebigen Text, z. B. `"{0} regelkonform! +{1} Punkte": "{0}
  rule-compliant! +{1} points"`. Die eingesetzten Stücke werden selbst wieder übersetzt (bis Tiefe 2), Zahlen bekommen englisches Format (`1.234,5` → `1,234.5`).
- `t('Text', a, b)` für Texte, die nicht im DOM landen (Meldungen, `confirm`, Canvas, Export-Bild); `tx(s)` übersetzt einen fertigen String.
- Datumsformat: `LOC` (`de-DE` bzw. `en-US`) in `toLocaleDateString`.
- `<html lang>` wird auf `de` bzw. `en` gesetzt.

## Was nicht übersetzt wird

- Alles in einem Element mit `translate="no"` (und darin). Kurzform: `SPRDE` = `' translate="no" lang="de"'`.
  Genutzt für Lernversion (`js/ui/lernen.js`), Quizfrage und -erklärung (`js/modi/quiz.js`), Tutorial-Texte (`js/ui/tutorial.js`),
  Impressum und Datenschutz (`js/ui/rechtliches.js`). Die Community-Regeln werden übersetzt.
- Hinweise davor: `sprNoteLearn()` „Learning content coming soon in English“, `sprNoteLegal()` „Legal notice in German“ (bei Deutsch leer).
- **Inhalte von Nutzern** (Titel, Texte, Kommentare, Privatnachrichten, Chart-Titel, Notizen): Klassen in `SPR_USER`. **Neue Stelle mit
  Nutzertext → Klasse dort ergänzen**, sonst würde z. B. ein Beitrag mit dem Titel „Neu“ zu „New“.
- `TEXTAREA`, `SCRIPT`, `STYLE`, editierbare Elemente.

## Sprachwahl

- localStorage `waveChecker.lang` = `{de: Zeitpunkt, en: Zeitpunkt}`, die jüngere Wahl gilt. Ohne Wahl: Browsersprache (`en…` → Englisch,
  sonst Deutsch); automatisierte Browser (`navigator.webdriver`, alle Tests) starten Deutsch. `?lang=en` bzw. `?lang=de` setzt die Wahl.
- Umschalter „Deutsch / English“ im Rang-Blatt (`sprPickHtml`, `sprPickBind`), Wechsel lädt die Seite neu.
- Konten: `lang` steht in `FSKEYS` (`js/community/fortschritt.js`) und wird mit dem Fortschritt abgeglichen (`progress_save`). Bringt das Konto
  eine andere Wahl mit, lädt die Seite einmal neu. **Dafür muss schema.sql erneut laufen** (`lang` in der Liste erlaubter Schlüssel von
  `progress_save`); ohne das bleibt die Wahl nur auf dem Gerät.

## Neue Texte

1. Deutschen Text wie bisher in den Code schreiben.
2. In `lang/en.json` einen Eintrag ergänzen (genauer Text ohne führende/abschließende Leerzeichen; mehrere Leerzeichen zählen als eines).
   Variabler Teil → `{0}`. Teile eines Satzes, die als eigene Knoten im DOM stehen (z. B. `<b>`), sind eigene Einträge.
3. `node tests/sprache.js` meldet jeden noch deutschen sichtbaren Text (Umlaute, „„“ oder typische deutsche Wörter, `SPR_DE`) und jeden
   Text, für den kein Eintrag gefunden wurde (`SPR_MISS`, im Browser abrufbar).
4. Musternamen und Begriffe nach dem Glossar.

## „Fehler finden“ Schwer

Die Freitext-Prüfung (`js/modi/fehler-text.js`) versteht Deutsch und Englisch gleichzeitig, unabhängig von der Spracheinstellung:
englische Zahlwörter und Ordnungszahlen, Verneinungen (not, no, never, without, missing, fails …), Modalverben (must, should, may, can …),
Spiegelung (below/above, low/high …), Kurzformen (doesn't, isn't …). In `fehler-schluesselwoerter.json` stehen die englischen Begriffe
neben den deutschen in denselben Gruppen (rund 1.400). Neue Formulierungen dort ergänzen, dann beide Tests laufen lassen.

## Tests

- `node tests/sprache.js` (Playwright, Handy 390/iPad/PC, rund 3,5 min): 32 Bereiche in Englisch ohne deutschen Text, nichts breiter als
  390 px, Hinweise Lerninhalte/Rechtliches, Community-Regeln übersetzt, „Fehler finden“ Schwer mit englischen Antworten (IMP-3,
  „no new low/high“ bei FR-3, W4-3), Umschalter mit echtem Tipp, Neuladen, Konto, zweites Gerät.
- `node tests/fehler-text-en.js` (ohne Browser, rund 1 s): alle 37 Regeln mit englischen Formulierungen, gemischte Sprache, vage Antworten.
- `node tests/fehler-text.js` muss weiter bestehen (deutsche Formulierungen).
