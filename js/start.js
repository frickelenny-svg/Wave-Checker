/* js/start.js – Start der App, als letztes Skript: Hauptmenü-Knopf um die Modus-Funktionen legen (braucht alle Dateien davor),
   Testzugriff TUTS, Tutorial-Texte laden, Startseite zeigen.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Hauptmenü-Button: erscheint, sobald ein Modus gestartet wird (pick, recognize, pickSub), und verschwindet im Hauptmenü
['pick','recognize','pickSub','daily','marathon','ranks','ranksOpen','dailyCal','progn','blitz','blitzKap','pathBlitz','ownChart','community','statistik','charts','prognosen','fpNew','lernstand','lsShow'].forEach(n=>{const f=window[n];window[n]=function(){$('#menu').hidden=false;window.scrollTo(0,0);return f.apply(this,arguments)}});
{const h0=home;window.home=function(){TUTCTX=null;TUTNX=null;$('#menu').hidden=true;window.scrollTo(0,0);return h0()}}
{const h1=window.home;window.home=function(){LEARN=PEEK=null;$('#tolearn').hidden=true;return h1.apply(this,arguments)}} // Hauptmenü verlässt Lernseite und „Jetzt üben“ endgültig
// Tab-Leiste (30.11.2026): welcher Bereich gerade offen ist (js/ui/startseite.js, NAVTAB/tabSync)
Object.entries({home:'start',daily:'start',marathon:'start',dailyCal:'start',learn:'learn',showLearn:'learn',quizMenu:'learn',quizStart:'learn',peek:'learn',
 modes:'modes',pick:'modes',recognize:'modes',pickSub:'modes',pathBlitz:'modes',progn:'modes',blitz:'modes',community:'community',statistik:'community',ownChart:'own',charts:'own',prognosen:'own',fpNew:'own'})
 .forEach(([n,t])=>{const f=window[n];window[n]=function(){NAVTAB=t;const r=f.apply(this,arguments);tabSync();return r}});
// „← Zurück“ (02.12.2026, Lenny): welcher Bildschirm zuletzt geöffnet wurde (SCR, js/ui/kopfzeile.js). Gesetzt nach dem Aufruf, damit der äußerste gewinnt
// (z. B. Tagesaufgabe, die intern „Muster erkennen“ aufbaut). Regelwerk und Lernbereich setzen nichts: „← Zurück“ dort führt zur gemerkten Ansicht.
Object.entries({pick:'sel',recognize:'sel',pathBlitz:'sel',pickSub:'sel',count:'game',find:'game',findSub:'game',sub:'game',recogNormal:'game',recogHard:'game',
 blitz:'game',blitzKap:'game',progn:'game',marathon:null,quizMenu:null,quizStart:'quiz',quizRound:'quiz',quizAsk:'quiz',daily:null,dailyCal:'cal',ownChart:null,ocCrop:'own2',charts:null,prognosen:null,fpNew:'fpn',
 community:'cm',statistik:'cm',lernstand:null,lsShow:null,home:null,modes:null,ranks:null,ranksOpen:null,fehlerTexte:null})
 .forEach(([n,s])=>{const f=window[n];if(typeof f!=='function')return;window[n]=function(a){const r=f.apply(this,arguments);SCR=n==='progn'&&a&&typeof a==='object'&&a.img?'own2':s;backSync();return r}});
window.TUTS=()=>TUT&&{key:TUT.ctx.key,i:TUT.i,id:TUT.c&&TUT.c.s.id,act:!!(TUT.c&&TUT.c.act),seen:!!(TUT.c&&TUT.c.seen),done:!!(TUT.c&&TUT.c.done),ids:TUT.ids.slice(),
 hand:TUT.c&&TUT.c.seen&&TUT.c.d.hand?tutPt(TUT.c.d.hand):null,steps:TUT.L.map(s=>s.id)}; // Testzugriff (tests/tutorial.js)
tutLoad();
einBoot(); // erster Besuch: Einstufung (js/ui/einstieg.js, 20.12.2026)
tabInit();stats();home();rankCheck();nsStart(); // Nutzungsstatistik (05.12.2026)
 // bisherige Quiz-Daten zählen mit
if(CM_ON&&(CM_DIRECT||CM_AUTHERR))community(pushDeep()); // &dm=…, &post=…, &freunde=… aus einer Push-Mitteilung (02.12.2026) öffnen genau diese Stelle // ?community=1 öffnet die Community direkt (Anmelde-Link aus der E-Mail); seit 30.11.2026 freigeschaltet, Insel im Hauptmenü
if(CM_ON&&new URLSearchParams(location.search).has('prognosen'))prognosen(); // Push „Prognose ausgewertet“ bei privaten Prognosen (05.12.2026 abends)
if(new URLSearchParams(location.search).has('lernstand')){try{history.replaceState(null,'',location.pathname+location.hash)}catch(_){}lernstand()} // Push „Wochenrückblick“ (Mein Lernstand, 05.12.2026)
{const c=new URLSearchParams(location.search).get('chart');if(c)fbLoad(c)} // Entwickler-Adresse ?chart=<Code> aus dem Feedback (30.11.2026, CLAUDE.md)
if(RECHT[location.hash.slice(1)])recht(location.hash.slice(1)); // #impressum, #datenschutz, #community-regeln (30.11.2026)
if(location.hash==='#fehlertexte')fehlerTexte();
if(new URLSearchParams(location.search).has('marathon')){try{history.replaceState(null,'',location.pathname+location.hash)}catch(_){}if(CM_ON)marathon()} // ?marathon=1 (Push „Neuer EW-Marathon“, 09.12.2026)
else ewmBoot(); // EW-Marathon: nach Neuladen an derselben Stelle weiter (09.12.2026) // versteckte Übersicht der nicht erkannten Antworten (Fehler finden Schwer)
