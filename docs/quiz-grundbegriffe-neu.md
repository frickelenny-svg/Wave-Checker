# Quiz „Grundbegriffe & Fibonacci“: neue Fragen (freigegeben)

**Stand 19.12.2026 abends (Lenny):** Die Fragen Nr. 11, 12, 13, 14, 15, 23, 33, 34, 36 und 37 der ersten Liste (`gb-23`–`gb-27`, `gb-35`, `gb-45`, `gb-46`, `gb-48`, `gb-49`) sind gestrichen
(aus `quiz/fragen.json` und `quiz/fragen.en.json` gelöscht), alle übrigen 27 sind freigegeben und live. Die Kategorie hat damit 36 feste Fragen plus die Rechenfragen.
Die Nummern unten sind die der ersten Liste.

Angelegt am 19.12.2026 (Claude, Auftrag Lenny). 37 neue feste Fragen (`gb-13` bis `gb-49`), zusammen mit den 9 bisherigen 46 Fragen in dieser Kategorie.
Quelle nur das Regelwerk (KI-Fassung, Abschnitte 0–3, dazu W2-3/W3-4 für Mess- und Stufenfragen) bzw. die Lernversion in der App. Englische Fassung steht in `quiz/fragen.en.json`.

**So gibst du frei:** In `quiz/fragen.json` steht bei jeder neuen Frage `"freigegeben":false`. Zum Freigeben den Wert auf `true` setzen oder das Feld löschen. Fragen mit `false` lädt die App nicht (Filter in `qReady`, `js/modi/quiz.js`). Willst du eine Frage ändern, bitte Deutsch und Englisch zusammen ändern (oder mir sagen, dann mache ich das).

Bei Multiple Choice mischt die App die Antworten; bei Richtig/Falsch bleibt die Reihenfolge. Typ „Zahlen eintippen“ (`"typ":"folge"`, Felder `vorgabe` und `loesung`): die vorgegebenen Zahlen stehen da, die fehlenden tippt man selbst ein. Die Rechenfragen (Zufallszahlen) sind schon live, siehe Ende.

## 1. Was sind Subwellen? (`gb-13`, Multiple Choice)

- A) Die kleineren Wellen, aus denen jede Welle besteht ✅
- B) Nur die Wellen 2 und 4 eines Impulses
- C) Wellen, die weniger als 23,6 % zurücklaufen
- D) Die letzten drei Wellen eines Musters

**Richtig:** Die kleineren Wellen, aus denen jede Welle besteht  
**Erklärung:** Jede Welle besteht aus kleineren Wellen, den Subwellen, und diese wieder aus noch kleineren.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Subwellen“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What are subwaves? → The smaller waves that every wave consists of

## 2. Jede Welle besteht aus kleineren Wellen, und diese wieder aus noch kleineren. Wie heißt das? (`gb-14`, Multiple Choice)

- A) Fraktalität ✅
- B) Alternation
- C) Truncation
- D) Expansion

**Richtig:** Fraktalität  
**Erklärung:** Dass sich Wellen in immer kleinere Wellen nach demselben Prinzip aufteilen, nennt man Fraktalität.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Subwellen“ (Fraktalität); Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Every wave consists of smaller waves, and these in turn of even smaller ones. What is this called? → Fractality

## 3. Was ist ein Retracement? (`gb-15`, Multiple Choice)

- A) Wie weit eine Welle eine andere zurückläuft, in Prozent der Bezugswelle ✅
- B) Die Länge einer Welle in Prozent einer Bezugswelle
- C) Eine verlängerte Welle
- D) Der Preisbereich zwischen Start und Ende einer Welle

**Richtig:** Wie weit eine Welle eine andere zurückläuft, in Prozent der Bezugswelle  
**Erklärung:** Das Retracement gibt an, wie weit eine Welle eine andere zurückläuft, in Prozent. Die Länge in Prozent einer Bezugswelle ist dagegen das Expansionsniveau.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Retracement“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What is a retracement? → How far one wave retraces another, as a percentage of the reference wave

## 4. Worüber ziehst du ein Fibonacci-Retracement? (`gb-16`, Multiple Choice)

- A) Über Start- und Endpunkt der Bezugswelle ✅
- B) Über das Ende der Bezugswelle und den aktuellen Kurs
- C) Über das höchste Hoch und das tiefste Tief des ganzen Charts
- D) Über Start und Ende der Welle, die zurückläuft

**Richtig:** Über Start- und Endpunkt der Bezugswelle  
**Erklärung:** Du ziehst das Fibonacci-Retracement über Start- und Endpunkt der Bezugswelle.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Retracement“; Lernversion „Grundbegriffe und Fibonacci“ (mit Abbildung 1)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What do you draw a Fibonacci retracement over? → Over the start point and end point of the reference wave

## 5. Was ist das Expansionsniveau? (`gb-17`, Multiple Choice)

- A) Die Länge einer Welle in Prozent einer Bezugswelle ✅
- B) Wie weit eine Welle eine andere zurückläuft
- C) Die Anzahl der Subwellen einer Welle
- D) Der Abstand zwischen Welle 1 und Welle 4

**Richtig:** Die Länge einer Welle in Prozent einer Bezugswelle  
**Erklärung:** Das Expansionsniveau ist die Länge einer Welle in Prozent einer Bezugswelle (Fibonacci-Expansion).  
**Fundstelle:** KI-Fassung Abschnitt 1 „Expansionsniveau“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What is the extension level? → The length of a wave as a percentage of a reference wave

## 6. Was meint das Wort „Expansion“ vor allem? (`gb-18`, Multiple Choice)

- A) Eine verlängerte Welle ✅
- B) Eine Welle, die zurückläuft
- C) Ein Dreieck, das immer breiter wird
- D) Welle 5 endet unter dem Hoch von Welle 3

**Richtig:** Eine verlängerte Welle  
**Erklärung:** Eine Expansion ist eine verlängerte Welle. Manchmal meint das Wort auch das Längenverhältnis einer Welle.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Expansion“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What does the word “extension” mainly mean? → An extended wave

## 7. Was ist mit Alternation gemeint? (`gb-19`, Multiple Choice)

- A) Welle 2 und Welle 4 bilden unterschiedliche Korrekturmuster ✅
- B) Welle 3 ist nie die kürzeste der Wellen 1, 3 und 5
- C) Welle 5 endet unter dem Hoch von Welle 3
- D) Welle 4 läuft in das Preisterritorium von Welle 1

**Richtig:** Welle 2 und Welle 4 bilden unterschiedliche Korrekturmuster  
**Erklärung:** Alternation heißt: Welle 2 und Welle 4 bilden unterschiedliche Korrekturmuster. Mehr dazu im Kapitel zum Impuls.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Alternation“ und W4-3; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What is meant by alternation? → Wave 2 and wave 4 form different corrective patterns

## 8. Schreib die Fibonacci-Folge weiter: Welche vier Zahlen kommen als Nächstes? (`gb-20`, Zahlen eintippen)

Geändert am 19.12.2026 auf Lennys Wunsch: vorher Richtig/Falsch („Die Fibonacci-Folge lautet 0, 1, 1, 2, 3, 5, 8, 13, 21 …“), jetzt tippt man die Folge selbst.

Angezeigt: **0 1 1 2 3** `[ ]` `[ ]` `[ ]` `[ ]` …  (vier Eingabefelder mit Ziffern-Tastatur; Leerzeichen, Komma oder Enter springen ins nächste Feld)

**Richtig:** 5, 8, 13, 21 (jedes Feld wird einzeln mit ✓/✗ markiert, richtig nur, wenn alle vier stimmen)  
**Erklärung:** Jede Zahl ist die Summe der beiden davor: 2 + 3 = 5, 3 + 5 = 8, 5 + 8 = 13, 8 + 13 = 21.  
**Fundstelle:** KI-Fassung FIB-1; Lernversion „Grundbegriffe und Fibonacci“ (Absatz „Fibonacci“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Continue the Fibonacci sequence: which four numbers come next? → 5, 8, 13, 21  
**Hinweis:** Frage 9 (`gb-21`, „Welche Zahl folgt auf 8 und 13?“) fragt fast dasselbe ab. Vorschlag: `gb-21` nicht freigeben oder streichen.

## 9. Welche Zahl folgt in der Fibonacci-Folge auf 8 und 13? (`gb-21`, Multiple Choice)

- A) 21 ✅
- B) 18
- C) 24
- D) 26

**Richtig:** 21  
**Erklärung:** Die Folge lautet 0, 1, 1, 2, 3, 5, 8, 13, 21 … Auf 8 und 13 folgt 21.  
**Fundstelle:** KI-Fassung FIB-1; Lernversion „Grundbegriffe und Fibonacci“ (Absatz „Fibonacci“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Which number follows 8 and 13 in the Fibonacci sequence? → 21

## 10. Welches Verhältnis gehört NICHT zu den Retracement-Verhältnissen des Regelwerks? (`gb-22`, Multiple Choice)

- A) 66,6 % ✅
- B) 23,6 %
- C) 78,6 %
- D) 88,7 %

**Richtig:** 66,6 %  
**Erklärung:** Die Retracement-Verhältnisse sind 23,6 %, 38,2 %, 50 %, 61,8 %, 78,6 % und 88,7 %. 66,6 % gehört nicht dazu.  
**Fundstelle:** KI-Fassung FIB-2; Lernversion „Grundbegriffe und Fibonacci“ (Wichtige Retracement-Verhältnisse)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Which ratio is NOT one of the retracement ratios in the rulebook? → 66.6 %

## 16. Was bedeutet ein Verstoß gegen eine Regel? (`gb-28`, Multiple Choice)

- A) Die Zählung ist falsch. ✅
- B) Die Zählung ist fragwürdig, aber nicht sicher falsch.
- C) Nur ein Hinweis, was typisch ist.
- D) Die Zählung ist richtig, aber selten.

**Richtig:** Die Zählung ist falsch.  
**Erklärung:** Verstößt eine Zählung gegen eine Regel, ist sie falsch.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Alle Regeln sind harte Regeln“; Lernversion „So liest du dieses Regelwerk“ (Tabelle der Stufen)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What does a violation of a rule mean? → The count is wrong.

## 17. Was bedeutet ein Verstoß gegen ein Warnsignal? (`gb-29`, Multiple Choice)

- A) Die Zählung ist fragwürdig, aber nicht sicher falsch. ✅
- B) Die Zählung ist falsch.
- C) Nichts, Warnsignale sind nur Beispiele.
- D) Die Zählung muss neu begonnen werden.

**Richtig:** Die Zählung ist fragwürdig, aber nicht sicher falsch.  
**Erklärung:** Ein Warnsignal ist ein deutlicher Hinweis gegen die Zählung, aber kein sicherer Regelbruch.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Harte Orientierung“; Lernversion „So liest du dieses Regelwerk“ (Tabelle der Stufen)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What does a violation of a warning sign mean? → The count is questionable, but not definitely wrong.

## 18. Ein Verstoß gegen eine Faustregel macht die Zählung falsch. (`gb-30`, Richtig/Falsch)

- Richtig
- Falsch ✅

**Richtig:** Falsch  
**Erklärung:** Eine Faustregel zeigt nur, was typisch ist. Ein Verstoß ist kein Fehler.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Orientierungswerte … keine Pflicht“; Lernversion „So liest du dieses Regelwerk“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** A violation of a rule of thumb makes the count wrong. → False

## 19. Berührt Welle 4 genau das Ende von Welle 1, ist das schon eine Überlappung. (`gb-31`, Richtig/Falsch)

- Richtig ✅
- Falsch

**Richtig:** Richtig  
**Erklärung:** Richtig. Erreichen beide Wellen genau denselben Preis, zählt das als Überlappung.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Berührung“; Lernversion „So liest du dieses Regelwerk“ (Absatz „Berührung“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** If wave 4 touches exactly the end of wave 1, that is already an overlap. → True

## 20. Welle C endet genau auf dem Tief von Welle A. Wie zählt das? (`gb-32`, Multiple Choice)

- A) Kein neues Tief ✅
- B) Ein neues Tief
- C) Nur ein Warnsignal
- D) Das lässt sich nicht entscheiden

**Richtig:** Kein neues Tief  
**Erklärung:** Endet Welle C genau auf dem Tief von Welle A, ist das kein neues Tief.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Berührung“; Lernversion „So liest du dieses Regelwerk“ (Absatz „Berührung“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Wave C ends exactly on the low of wave A. How does that count? → Not a new low

## 21. Sind Welle 3 und Welle 1 genau gleich lang, ist Welle 3 nicht die kürzeste. (`gb-33`, Richtig/Falsch)

- Richtig ✅
- Falsch

**Richtig:** Richtig  
**Erklärung:** Richtig. Bei gleicher Länge ist Welle 3 nicht die kürzeste.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Berührung“; Lernversion „So liest du dieses Regelwerk“ (Absatz „Berührung“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** If wave 3 and wave 1 are exactly the same length, wave 3 is not the shortest. → True

## 22. Auch Korrekturen können zu steigenden Kursen führen. (`gb-34`, Richtig/Falsch)

- Richtig ✅
- Falsch

**Richtig:** Richtig  
**Erklärung:** Richtig. Jedes Muster kann in beide Richtungen auftreten, auch Korrekturen.  
**Fundstelle:** KI-Fassung Abschnitt 0 „Richtung“; Lernversion „So liest du dieses Regelwerk“ (Absatz „Richtung“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Corrections can also lead to rising prices. → True

## 24. Was sagen dir die Regeln, wenn du einen Chart zählst? (`gb-36`, Multiple Choice)

- A) Welche Zählungen ausscheiden ✅
- B) Welche Zählung die einzig richtige ist
- C) Wohin der Kurs als Nächstes läuft
- D) Wann du kaufen oder verkaufen solltest

**Richtig:** Welche Zählungen ausscheiden  
**Erklärung:** Eine Zählung ist entweder regelkonform oder nicht. Die Regeln sagen dir, welche Zählungen ausscheiden, nicht welche die einzig richtige ist.  
**Fundstelle:** Lernversion „So liest du dieses Regelwerk“ (Absatz „Mehrere Zählungen sind möglich“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** What do the rules tell you when you count a chart? → Which counts are ruled out

## 25. Aus wie vielen Wellen besteht eine Bewegung in Trendrichtung? (`gb-37`, Multiple Choice)

- A) Aus fünf Wellen ✅
- B) Aus drei Wellen
- C) Aus zwei Wellen
- D) Aus sieben Wellen

**Richtig:** Aus fünf Wellen  
**Erklärung:** Eine Bewegung in Trendrichtung besteht aus fünf Wellen, eine Korrektur meist aus drei.  
**Fundstelle:** Lernversion „Was sind Elliott-Wellen?“; KI-Fassung Abschnitt 1 „Impulsiv“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** How many waves does a move in the direction of the trend consist of? → Five waves

## 26. Aus welchen Subwellen ist eine korrektive Welle aufgebaut? (`gb-38`, Multiple Choice)

- A) A-B-C oder W-X-Y ✅
- B) 1-2-3-4-5
- C) Nur A-B-C-D-E
- D) i-ii-iii-iv-v

**Richtig:** A-B-C oder W-X-Y  
**Erklärung:** Korrektiv heißt dreiteilig, aufgebaut aus A-B-C oder W-X-Y. Ausnahmen mit fünf Wellen sind das Dreieck und die Dreifache Form.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Korrektiv“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Which subwaves is a corrective wave made up of? → A-B-C or W-X-Y

## 27. Welches dieser Muster hat fünf Wellen und ist trotzdem eine Korrektur? (`gb-39`, Multiple Choice)

- A) Das Dreieck ✅
- B) Der Impuls
- C) Die Leading Diagonale
- D) Das Zigzag

**Richtig:** Das Dreieck  
**Erklärung:** Das Dreieck (A-B-C-D-E) hat fünf Wellen, ist aber eine Korrektur. Ebenso die Dreifache Form (W-X-Y-X-Z).  
**Fundstelle:** KI-Fassung Abschnitt 1 „Korrektiv“ und DRE-4; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Which of these patterns has five waves and is still a correction? → The triangle

## 28. Wer entdeckte in den 1930er Jahren, dass sich Kurse in wiederkehrenden Wellen bewegen? (`gb-40`, Multiple Choice)

- A) Ralph Nelson Elliott ✅
- B) Leonardo Fibonacci
- C) Charles Dow
- D) William D. Gann

**Richtig:** Ralph Nelson Elliott  
**Erklärung:** Ralph Nelson Elliott entdeckte in den 1930er Jahren, dass sich Kurse nicht zufällig bewegen, sondern in wiederkehrenden Wellen.  
**Fundstelle:** Lernversion „Was sind Elliott-Wellen?“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Who discovered in the 1930s that prices move in recurring waves? → Ralph Nelson Elliott

## 29. Zu welcher Art der Analyse gehört die Elliott-Wellen-Methodik? (`gb-41`, Multiple Choice)

- A) Zur technischen Analyse ✅
- B) Zur fundamentalen Analyse
- C) Zur Bilanzanalyse
- D) Zur Stimmungsanalyse von Nachrichten

**Richtig:** Zur technischen Analyse  
**Erklärung:** Die Elliott-Wellen-Methodik gehört zur technischen Analyse: Beobachtet und gedeutet wird nur der Kursverlauf.  
**Fundstelle:** Lernversion „Was sind Elliott-Wellen?“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** Which kind of analysis does the Elliott wave method belong to? → Technical analysis

## 30. Du willst messen, wie weit Welle 2 zurückläuft. Worüber ziehst du das Retracement? (`gb-42`, Multiple Choice)

- A) Über Start und Ende von Welle 1 ✅
- B) Über Start und Ende von Welle 2
- C) Vom Start von Welle 1 bis zum Ende von Welle 2
- D) Vom Ende von Welle 1 bis zum Ende von Welle 3

**Richtig:** Über Start und Ende von Welle 1  
**Erklärung:** Bezugswelle ist Welle 1: Das Retracement wird über Start- und Endpunkt der Welle 1 gezogen.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Retracement“ und W2-3 („gezogen über Start- und Endpunkt der Welle 1“); Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** You want to measure how far wave 2 retraces. What do you draw the retracement over? → Over the start and end of wave 1

## 31. Worüber geben die Fibonacci-Verhältnisse laut Regelwerk Auskunft? (`gb-43`, Multiple Choice)

- A) Über mögliche Kursziele der Wellen ✅
- B) Über den genauen Zeitpunkt eines Trendwechsels
- C) Über die Anzahl der Subwellen
- D) Darüber, ob eine Zählung regelkonform ist

**Richtig:** Über mögliche Kursziele der Wellen  
**Erklärung:** Die Fibonacci-Verhältnisse geben Hinweise auf mögliche Kursziele der Wellen.  
**Fundstelle:** KI-Fassung FIB-4; Lernversion „Grundbegriffe und Fibonacci“ (Absatz „Fibonacci“)  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** According to the rulebook, what do the Fibonacci ratios tell you about? → Possible price targets of the waves

## 32. 61,8 % ist im Regelwerk sowohl ein Retracement-Verhältnis als auch ein Expansionsniveau. (`gb-44`, Richtig/Falsch)

- Richtig ✅
- Falsch

**Richtig:** Richtig  
**Erklärung:** Richtig. 61,8 % steht in beiden Listen, ebenso 38,2 %.  
**Fundstelle:** KI-Fassung FIB-2 und FIB-5; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** In the rulebook, 61.8 % is both a retracement ratio and an extension level. → True

## 35. Das Preisterritorium einer Welle hängt davon ab, wie lange die Welle dauert. (`gb-47`, Richtig/Falsch)

- Richtig
- Falsch ✅

**Richtig:** Falsch  
**Erklärung:** Das Preisterritorium ist der Preisbereich zwischen Start- und Endpunkt der Welle. Die Dauer spielt keine Rolle.  
**Fundstelle:** KI-Fassung Abschnitt 1 „Preisterritorium“; Lernversion „Grundbegriffe und Fibonacci“  
**Stufe der Aussage:** Begriff bzw. Lesehinweis, keine Regel über ein Muster  
**Englisch:** The price territory of a wave depends on how long the wave lasts. → False

## Rechenfragen (schon live)

Erzeugt in `js/modi/quiz.js` (`qCalc`), höchstens eine je 5er-Runde (seit 19.12.2026 abends, siehe „Technik“ unten). Sechs Vorlagen, je aufwärts und abwärts:

- **Retracement** (`ret`): „Welle 1 läuft von 120 auf 220. Bei welchem Kurs liegt das 61,8-%-Retracement von Welle 1?“ Niveaus aus FIB-2 (23,6 bis 88,7 %). Rechnung: Ende − Anteil (abwärts: +).
- **Welle 3** (`ext3`): Expansion über Start und Ende von Welle 1 und das Ende von Welle 2 (wie W3-4), Niveaus 100, 123,6, 138,2, 161,8, 261,8 % (FIB-5).
- **Welle C** (`extc`): Länge von Welle A, gemessen ab dem Ende von Welle B, Niveaus 61,8 bis 261,8 % (FIB-5, WC-1/WC-2).

Falsche Antworten bilden typische Fehler ab: falsche Richtung (Anteil in die falsche Richtung abgetragen), falscher Bezugspunkt (ab dem Start bzw. ab dem Ende der falschen Welle), sonst ein Nachbar-Niveau. Längen 50, 100 oder 200 Punkte, Start auf Zehnerzahlen.

## Technik: Fragenpool, Rechenfragen, Reihenfolge (seit 19.12.2026, Lenny)
- Neue feste Fragen (gb-13 … gb-49; am 19.12.2026 abends hat Lenny 10 gestrichen und die übrigen 27 freigegeben, die Kategorie hat 36 feste Fragen).
  Künftige neue Fragen stehen in `quiz/fragen.json` und `quiz/fragen.en.json` mit `"freigegeben": false` und sind erst nach Lennys Freigabe live
  (`qReady` filtert sie heraus; Freigabe = Feld entfernen oder `true`). Prüfliste mit Frage, Antworten, richtiger Antwort und Stelle im Regelwerk:
  [docs/quiz-grundbegriffe-neu.md](quiz-grundbegriffe-neu.md). Nur Inhalte aus dem Regelwerk, Stufen Regel/Warnsignal/Faustregel wie dort.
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
