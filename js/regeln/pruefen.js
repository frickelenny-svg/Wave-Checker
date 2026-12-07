/* js/regeln/pruefen.js – Prüffunktionen für alle Muster: check (verletzte Regeln), hardFails, warns, norm, tag (Fundstelle).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Hilfsfunktionen: je Muster prüfen
// Fundstelle für die Anzeige: nur noch „Regelwerk, Abschnitt …“, keine Buchseiten mehr (07.12.2026, Lenny). page bleibt intern im Datenfeld.
const tag=(P,id)=>P.rules[id].where||'';
const tagIn=(P,id,a,b)=>{const t=tag(P,id);return t?a+t+b:''}; // mit Klammern o. Ä. drumherum, leer ohne Fundstelle
const check=(P,v)=>Object.keys(P.rules).filter(id=>!P.rules[id].ok(v));
const hardFails=(P,v)=>check(P,v).filter(id=>P.rules[id].hard);
const warns=(P,v)=>check(P,v).filter(id=>!P.rules[id].hard);
const norm=(P,p)=>{const d=P.sign(p);return p.map(x=>d*(x-p[0]))};
