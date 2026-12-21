/* js/konfig.js – Schalter der App, die man ohne Umbau umlegt. Erstes Skript nach js/testmodus.js (alle anderen dürfen APP_CFG nutzen).
   Neu am 30.11.2026 (Lenny). Community-Einstellungen stehen in js/community/daten.js (CM_CFG). */
const APP_CFG={
 // Feedback-Formular (Tally). Erst auf true setzen, wenn der Feedback-Knopf aktiv ist: Dann zeigt die Datenschutzerklärung
 // den Abschnitt „Feedback-Formular“ (js/ui/rechtliches.js), vorher fehlt er und die Abschnitte danach rücken auf.
 feedback:true, // seit 30.11.2026 aktiv (Knopf „Feedback“, js/ui/feedback.js)
 // Englisches Tally-Formular (09.12.2026): ID aus der Adresse tally.so/r/<ID> eintragen, z. B. 'abc123'. Leer = auch auf Englisch das deutsche Formular
 // 7XxG1A (mit Hidden field sprache = en). Das englische Formular braucht dieselben Hidden fields: modus, chart, geraet, version, sprache.
 feedbackEn:'PR6eN5',
 // Community: Insel im Hauptmenü, Station am Handy-Pfad, Teilen-Knopf, Link „Community-Regeln“. Freigeschaltet am 30.11.2026 (Lenny); false = verstecken
 community:true,
 // Nutzungsstatistik (05.12.2026, Lenny): „aktiv“ einmal pro Tag und Gerät, Zähler ohne Personenbezug, „Gerade online“ (js/community/erfassung.js).
 // Steht in der Datenschutzerklärung (Abschnitt 4). false = nichts wird erfasst.
 statistik:true
};
// Erster Besuch (20.12.2026, Lenny): Gerät ist neu, wenn beim Laden noch kein Schlüssel waveChecker.* da ist (Design und Sprache ausgenommen,
// die schon beim Laden gesetzt werden können). Hier im ersten Skript, bevor irgendein anderes etwas speichert. Verwendet in js/ui/einstieg.js.
const EIN_NEU=(()=>{try{return !Object.keys(localStorage).some(k=>/^waveChecker\./.test(k)&&!/^waveChecker\.(theme|lang)$/.test(k))}catch(_){return false}})();
// „Mein Lernstand“ (05.12.2026, Lenny): Werte der Bewertung, hier anpassen. Verwendet in js/lernstand/erfassung.js (lsStats) und js/lernstand/anzeige.js.
const LS_CFG={
 punkte:{e:1,t:.5,f:0},  // Punktwert je Ergebnis: e = richtig beim 1. Versuch, t = richtig mit Tipps bzw. nach Fehlversuch, f = falsch
 gewichtEigen:.3,        // Gewicht der Ergebnisse aus „Eigenen Chart prüfen“ (normale Runden zählen 1)
 fenster:30,             // die letzten so vielen Ergebnisse je Muster zählen für den Prozentwert
 abfall:.94,             // je Ergebnis weiter zurück zählt es so viel weniger (1 = alle gleich; 0,94: das 30. zählt noch rund 17 % des neuesten)
 neuUnter:5,             // weniger Ergebnisse: Stufe „neu“ („Noch zu wenig Runden“)
 sicherAb:60,            // ab so viel Prozent „sicher“, darunter „lernend“
 gemeistertAb:100,       // ab so viel Prozent (gerundet) und … (07.12.2026, Lenny: vorher über 85 %; „89 % gemeistert“ wirkte widersprüchlich, jetzt „89 % sicher“)
 gemeistertMin:20,       // … mindestens so viele Ergebnisse: „gemeistert“
 trendTage:30,           // Trend: letzte 30 Tage gegen die 30 Tage davor
 trendMin:3,             // Trend erst ab so vielen Ergebnissen in beiden Zeiträumen
 trendSchwelle:5,        // Unterschied in Prozentpunkten, ab dem „besser“ bzw. „schlechter“ gilt
 baustelleUnter:75,      // „Größte Baustelle“: Muster mit mind. neuUnter Runden unter so viel Prozent (lsFocus, 07.12.2026)
 serie:5,                // Runden je Serie „Gezielt üben“
 wiederholung:[1,3,7,14,30], // „Heute fällig“: Abstände in Tagen je Stufe; ein Fehler setzt auf die erste Stufe zurück (05.12.2026)
 faelligMax:5            // höchstens so viele fällige Muster je gemischter Serie (eine Runde je Muster)
};
