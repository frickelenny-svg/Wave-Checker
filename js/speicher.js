/* js/speicher.js – Spielstand im Browser (localStorage): Punkte und Serie (SAVE, st, saveProgress), unterbrochene Runde (RESKEY),
   Handy-Pfad (PKEY), Tagesaufgabe (DKEY, dLoad, dSave, dStreak), Ränge (RKEY, exSolved, rNeeds, rankCheck) und neue
   Rangaufstiege (RNKEY, rnPush). Schlüssel nie ändern, sonst gehen Spielstände verloren. Weitere Schlüssel stehen in den
   Modus-Dateien (Übersicht in CLAUDE.md).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- 4) Spiel
// Fortschritt (Punkte, Serie) bleibt lokal im Browser gespeichert; seit 03.12.2026 angemeldet zusätzlich im Konto (js/community/fortschritt.js). Das Level ergibt sich aus den Punkten.
// Erlaubt der Browser kein Speichern (z. B. privates Fenster), läuft die App ohne Speichern normal weiter (try/catch).
const SAVE='waveChecker.progress';
const st=(()=>{try{const s=JSON.parse(localStorage.getItem(SAVE));
 if(s&&Number.isFinite(s.pts)&&Number.isFinite(s.streak))return{pts:Math.max(0,s.pts),streak:Math.max(0,s.streak)}}catch(_){}
 return{pts:0,streak:0}})();
const saveProgress=()=>{try{localStorage.setItem(SAVE,JSON.stringify({pts:st.pts,streak:st.streak}))}catch(_){};if(typeof fsSoon==='function')fsSoon()}; // fsSoon: angemeldet auch im Konto speichern (03.12.2026)
// Unterbrechung (Lenny, 26.10.2026): Eine angefangene Quiz- oder Blitz-Runde bleibt gespeichert (waveChecker.resume, höchstens 1 Tag)
// und kann auf der Startseite fortgesetzt werden. Die Tagesaufgabe merkt sich gesetzte Punkte selbst (dLoad).
const RESKEY='waveChecker.resume';
const resLoad=()=>{try{const o=JSON.parse(localStorage.getItem(RESKEY));return o&&Date.now()-o.at<864e5?o:null}catch(_){return null}};
const resSave=o=>{try{localStorage.setItem(RESKEY,JSON.stringify({...o,at:Date.now()}))}catch(_){}};
const resDrop=()=>{try{localStorage.removeItem(RESKEY)}catch(_){}};
// ---- Startseite Handy (unter 700 px): „Wellen-Pfad“ statt Inseln (Lenny, 26.10.2026; DESIGN.md Abschnitt 10).
// Ein gekippter Kerzenchart (Zeit nach unten, steigender Kurs nach rechts) bildet einen regelkonformen Impuls; die Modi sind Stationen darauf.
// Eine Station ist erledigt, sobald dort eine Runde abgeschlossen wurde (Lernbereich: geöffnet, Ränge: angesehen); gespeichert in waveChecker.path.
const PKEY='waveChecker.path';
const pLoad=()=>{try{return JSON.parse(localStorage.getItem(PKEY))||{}}catch(_){return{}}};
// Speicherung lokal im Browser: {last: letzter gelöster Tag, streak: Tages-Serie, day: {date, tries (Fehlversuche), tips, done, solved, bonus}}
const DKEY='waveChecker.daily';
const dLoad=()=>{try{return JSON.parse(localStorage.getItem(DKEY))||{}}catch(_){return{}}};
const dSave=o=>{try{localStorage.setItem(DKEY,JSON.stringify(o))}catch(_){};if(typeof fsSoon==='function')fsSoon()};
const dStreak=(o,today)=>o.last===today||o.last===addDays(today,-1)?o.streak||0:0; // zählt nur, wenn gestern oder heute gelöst
// ---- 8) Ränge pro Kategorie (Bronze, Silber, Gold, Platin) und Gesamtrang „Elliott-Meister“.
// Quelle: Quiz-Daten (waveChecker.quiz) und gelöste Übungen (waveChecker.ranks, gezählt ab RSTART).
// Ein erreichter Rang geht nicht verloren (gespeichert in rank).
const RKEY='waveChecker.ranks',RSTART='23.10.2026';
const RCATS=['Grundbegriffe & Fibonacci','Impuls','Zigzag','Flats','Dreiecke','Diagonalen','Komplexe Korrekturen'];
const RCAT={imp:'Impuls',zig:'Zigzag',fr:'Flats',fe:'Flats',fru:'Flats',trk:'Dreiecke',tre:'Dreiecke',dl:'Diagonalen',db:'Diagonalen',de:'Diagonalen',dz:'Komplexe Korrekturen',tz:'Komplexe Korrekturen'};
const RIN={'Grundbegriffe & Fibonacci':'in Grundbegriffen & Fibonacci','Impuls':'in Impulsen','Zigzag':'in Zigzags','Flats':'in Flats','Dreiecke':'in Dreiecken','Diagonalen':'in Diagonalen','Komplexe Korrekturen':'in komplexen Korrekturen'};
const RNAME=['Noch kein Rang','Bronze','Silber','Gold','Platin'],REMO=['','🥉','🥈','🥇','💎'];
const rLoad=()=>{try{return JSON.parse(localStorage.getItem(RKEY))||{}}catch(_){return{}}}; // {ex:{Kategorie:{solved,noTip,hard}}, rank:{Kategorie:1..4}, master:true}
const rSave=o=>{try{localStorage.setItem(RKEY,JSON.stringify(o))}catch(_){};if(typeof fsSoon==='function')fsSoon()};
// Eine richtig abgeschlossene Runde (alle Spielmodi), zugeordnet nach dem Muster des Charts
function exSolved(key,tips,hard){const cat=RCAT[key];if(!cat)return;const o=rLoad();o.ex=o.ex||{};
 const e=o.ex[cat]=o.ex[cat]||{solved:0,noTip:0,hard:0};e.solved++;if(!tips)e.noTip++;if(hard)e.hard++;
 const mo=typeof FB!=='undefined'&&FB&&!FB.tut&&MOMAP[FB.m]; // Rang je Spielmodus (30.11.2026): laufender Modus aus js/ui/feedback.js
 if(mo){o.mo=o.mo||{};const x=o.mo[mo]=o.mo[mo]||{solved:0,noTip:0};x.solved++;if(!tips)x.noTip++}
 rSave(o);rankCheck();}
// Anforderungen des nächsten Rangs als Liste {have, need, txt}; or=true: eine davon reicht (Bronze)
function rNeeds(cat,lv){const q=(qLoad().cats||{})[cat]||{},e=(rLoad().ex||{})[cat]||{solved:0,noTip:0,hard:0},l=q.last||[],
 rate=l.length?l.reduce((a,b)=>a+b,0)/l.length:0,qc=q.correct||0,pct=x=>Math.round(x*100)+' %',R=(have,need,txt)=>({have,need,txt});
 const quiz=n=>R(rate,n,'mind. '+pct(n)+' im Quiz (aktuell '+pct(rate)+')');
 if(cat==='Grundbegriffe & Fibonacci'){const n=[10,25,50,100][lv-1],a=[R(qc,n,'Noch '+(n-qc)+' richtige Quiz-Antworten')];if(lv>1)a.push(quiz([0,0,.7,.8,.9][lv]));return{list:a}}
 if(lv===1)return{or:true,list:[R(qc,10,'Noch '+(10-qc)+' richtige Quiz-Antworten'),R(e.solved,10,(10-e.solved)+' gelöste Übungen')]};
 const n=[0,0,30,50,100][lv],a=[R(e.solved,n,'Noch '+(n-e.solved)+' gelöste Übungen'),quiz([0,0,.7,.8,.9][lv])];
 if(lv===3)a.push(R(e.noTip,10,'noch '+(10-e.noTip)+' Übungen ohne Tipp'));
 if(lv===4)a.push(R(e.hard,20,'noch '+(20-e.hard)+' Übungen in „Muster erkennen – Schwer“ oder der Tagesaufgabe'));
 return{list:a};}
// ---- Ränge je Spielmodus (30.11.2026, Lenny): gezählt ab dem 30.11.2026 in rLoad().mo {Modus:{solved,noTip}}, erreicht in rLoad().mr {Modus:1..4}.
// Bronze 10, Silber 30, Gold 60 (davon 10 ohne Tipp), Platin 120 gelöste Runden (davon 30 ohne Tipp). Anzeige: Spielmodi-Ordner, Rang-Blatt, „Meine Ränge“.
const MONAME={count:'Chart durchzählen',find:'Fehler finden',recog:'Muster erkennen',sub:'Subwellen zählen',progn:'Wie geht es weiter?',blitz:'Blitz-Erkennen'};
const MOMAP={count:'count',find:'find','find-schwer':'find',recog:'recog','recog-schwer':'recog',daily:'recog',sub:'sub',progn:'progn','progn-schwer':'progn',blitz:'blitz'};
const MOREQ=[null,{n:10,t:0},{n:30,t:0},{n:60,t:10},{n:120,t:30}];
const moCalc=id=>{const x=(rLoad().mo||{})[id]||{solved:0,noTip:0};let lv=0;while(lv<4&&x.solved>=MOREQ[lv+1].n&&x.noTip>=MOREQ[lv+1].t)lv++;return lv};
const moRank=id=>Math.max((rLoad().mr||{})[id]||0,moCalc(id));
// Rang aus dem Level (wie die Community, rank_of_level in supabase/schema.sql): Bronze ab 5, Silber ab 20, Gold ab 35, Platin ab 55
const LVR=[1,5,20,35,55],lvNow=()=>Math.floor(st.pts/50)+1,lvRank=l=>l>=55?4:l>=35?3:l>=20?2:l>=5?1:0;
const rMet=x=>x.or?x.list.some(r=>r.have>=r.need):x.list.every(r=>r.have>=r.need);
function rCalc(cat){let lv=0;while(lv<4&&rMet(rNeeds(cat,lv+1)))lv++;return lv}
// Neue Ränge speichern und einblenden; quiet: ohne Einblendung
function rankCheck(quiet){const o=rLoad();o.rank=o.rank||{};const msgs=[];
 RCATS.forEach(c=>{const old=o.rank[c]||0,lv=Math.max(old,rCalc(c));if(lv>old){o.rank[c]=lv;rnPush(c,old,lv);msgs.push('Neuer Rang: '+RNAME[lv]+' '+RIN[c]+'!')}});
 if(!o.master&&RCATS.every(c=>(o.rank[c]||0)>=3)){o.master=true;rnPush('m',0,4);msgs.push('Neuer Gesamtrang: Elliott-Meister!')}
 o.mr=o.mr||{};Object.keys(MONAME).forEach(id=>{const old=o.mr[id]||0,lv=Math.max(old,moCalc(id));if(lv>old){o.mr[id]=lv;rnPush('mo:'+id,old,lv);msgs.push('Neuer Rang: '+RNAME[lv]+' in „'+MONAME[id]+'“!')}});
 rSave(o);if(msgs.length&&!quiet)toast(msgs.join('<br>'));}
// ---- Neue Rangaufstiege (23.11.2026, Lenny): Abzeichen an der Ränge-Insel bzw. Station, Aufstiegs-Ansicht vor der Ränge-Seite.
// Steigt eine Kategorie erneut, bevor man hingeschaut hat, wird ihr Eintrag erweitert (Bronze → Gold statt zwei Karten).
// Seit 07.12.2026 (Lenny: „Rangaufstieg“ kam nach jedem Neustart wieder): localStorage waveChecker.rankNew =
//   {v:2, u:{Kategorie:{f:alter Rang, t:neuer Rang, a:Zeitpunkt}}, s:{Kategorie:höchster gesehener Rang}, pa:Zeitpunkt des zuletzt aufgeploppten Aufstiegs}
// Kategorie = RCATS, 'm' (Elliott-Meister) oder 'mo:<Modus>'. Neu ist ein Aufstieg, solange u[c].t > s[c]; jede Karte merkt sich beim Zeigen als gesehen (rnSeen).
// Grund: Der Abgleich im Konto (progress_save, _jmax in schema.sql) nimmt je Wert den höheren Stand und bei Listen die längere. Die alte Liste
// {l:[…], pop} wurde nach dem Ansehen geleert und kam vom Server zurück. Objekte aus Zahlen verschmelzen richtig: „gesehen“ geht nie zurück.
// Alte Daten ({l, pop} ohne v) werden einmal übernommen (Testdaten in tests/rangaufstieg.js schreiben dieses Format).
const RNKEY='waveChecker.rankNew';
const rnLoad=()=>{let o=null;try{o=JSON.parse(localStorage.getItem(RNKEY))}catch(_){}if(!o||typeof o!=='object')o={};
 if(o.v!==2){const u={};(Array.isArray(o.l)?o.l:[]).forEach((e,i)=>{if(e&&e.c&&!u[e.c])u[e.c]={f:+e.f||0,t:+e.t||0,a:i+1}});o={v:2,u,s:{},pa:0}}
 o.u=o.u&&typeof o.u==='object'?o.u:{};o.s=o.s&&typeof o.s==='object'?o.s:{};delete o.l;delete o.pop;return o};
const rnSave=o=>{try{localStorage.setItem(RNKEY,JSON.stringify(o))}catch(_){}if(typeof rkBtn==='function')rkBtn();if(typeof fsSoon==='function')fsSoon()}; // Abzeichen am Rang-Symbol sofort aktualisieren
// Neue Aufstiege in der Reihenfolge, in der sie kamen: [{c, f, t, a}]
const RNMEM={}; // in dieser Sitzung gesehen (07.12.2026): auch wenn Speichern scheitert, kommt ein Aufstieg nie zweimal
const rnSn=(o,c)=>Math.max(+o.s[c]||0,RNMEM[c]||0);
const rnList=(o=rnLoad())=>Object.keys(o.u).filter(c=>(+o.u[c].t||0)>rnSn(o,c)).map(c=>({c,f:Math.max(+o.u[c].f||0,rnSn(o,c)),t:+o.u[c].t,a:+o.u[c].a||0})).sort((x,y)=>x.a-y.a);
function rnPush(c,f,t){const o=rnLoad(),e=o.u[c],a=Math.max(Date.now(),...Object.values(o.u).map(x=>(+x.a||0)+1));
 if(e&&(+e.t||0)>rnSn(o,c))e.t=Math.max(+e.t,t);else o.u[c]={f,t,a};rnSave(o)}
function rnSeenAll(L){if(!L||!L.length)return;const o=rnLoad();let ch=false;L.forEach(e=>{RNMEM[e.c]=Math.max(RNMEM[e.c]||0,e.t);if((+o.s[e.c]||0)<e.t){o.s[e.c]=e.t;ch=true}});
 if(ch)rnSave(o);else if(typeof rkBtn==='function')rkBtn()}
const rnSeen=(c,t)=>rnSeenAll([{c,t}]);
const rnCount=()=>rnList().length;
