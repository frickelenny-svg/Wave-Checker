/* js/konfig.js – Schalter der App, die man ohne Umbau umlegt. Erstes Skript (alle anderen dürfen APP_CFG nutzen).
   Neu am 30.11.2026 (Lenny). Community-Einstellungen stehen in js/community/daten.js (CM_CFG). */
const APP_CFG={
 // Feedback-Formular (Tally). Erst auf true setzen, wenn der Feedback-Knopf aktiv ist: Dann zeigt die Datenschutzerklärung
 // den Abschnitt „Feedback-Formular“ (js/ui/rechtliches.js), vorher fehlt er und die Abschnitte danach rücken auf.
 feedback:true, // seit 30.11.2026 aktiv (Knopf „Feedback“, js/ui/feedback.js)
 // Community: Insel im Hauptmenü, Station am Handy-Pfad, Teilen-Knopf, Link „Community-Regeln“. Freigeschaltet am 30.11.2026 (Lenny); false = verstecken
 community:true,
 // Nutzungsstatistik (05.12.2026, Lenny): „aktiv“ einmal pro Tag und Gerät, Zähler ohne Personenbezug, „Gerade online“ (js/community/erfassung.js).
 // Steht in der Datenschutzerklärung (Abschnitt 4). false = nichts wird erfasst.
 statistik:true
};
