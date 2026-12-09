/* js/marathon/wertung.js – EW-Marathon: Konstanten, Kalenderwoche, Runden aus dem Wochen-Seed, Prüfung und Punkte (09.12.2026, Lenny).
   Ohne DOM: läuft unverändert im Browser und in der Edge Function supabase/functions/marathon (Bündel logik.js aus tools/marathon-logik.js).
   Punkte rechnet nur der Server aus (mtPts); der Browser zeigt sie nur an. Nach jeder Änderung hier oder an einer gebündelten Datei:
   node tools/marathon-logik.js (tests/marathon-db.js prüft, dass das Bündel aktuell ist). */

// Alle Werte des Marathons an einer Stelle
const MT_CFG={
 pkt:{recog:100,find:150,blitz:200,progn:80},                              // Punkte je richtiger Runde
 etappen:[{m:'recog',n:5},{m:'find',n:3},{m:'blitz',n:1},{m:'progn',n:3}], // Reihenfolge der Etappen, Runden je Etappe
 versuche:3,          // Muster erkennen und Wie geht es weiter?: höchstens 3 Prüfungen je Runde, die dritte falsche beendet die Runde
 blitzS:4,            // Blitz: Anzeige des Charts in Sekunden (wie Blitz-Erkennen Mittel)
 rundeMaxMs:15*60000, // Zeit je Runde höchstens (Neuladen mitten in der Runde, Pause im offenen Fenster)
 zone:'Europe/Berlin' // Woche = Montag 0 Uhr bis Montag 0 Uhr deutscher Zeit
};
// Liste aller Runden: i = Nummer 0…11, m = Modus, s = Etappe 0…3, j = Runde in der Etappe
const MT_LIST=(()=>{const a=[];MT_CFG.etappen.forEach((e,s)=>{for(let j=0;j<e.n;j++)a.push({i:a.length,m:e.m,s,j})});return a})();
const MT_N=MT_LIST.length;

// Zufall mit Startwert (Text → Zahl → mulberry32); eigene Funktion, damit Browser und Server dieselbe Folge haben
function mtRng(text){let h=1779033703^text.length;for(let i=0;i<text.length;i++){h=Math.imul(h^text.charCodeAt(i),3432918353);h=h<<13|h>>>19}
 let a=(Math.imul(h^h>>>16,2246822507)^Math.imul(h^h>>>13,3266489909))>>>0;
 return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// fn mit Math.random = Zufall aus seed ausführen (wie die Tagesaufgabe). Die Generatoren rufen Math.random direkt auf.
function mtWith(seed,fn){const old=Math.random;Math.random=mtRng(seed);try{return fn()}finally{Math.random=old}}
const mtShuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// Kalenderwoche (ISO) nach deutscher Zeit. ms = Zeitpunkt; Rückgabe {id:'2026-W50', y, w, start, end} (start/end in ms)
function mtOff(ms){const f=new Intl.DateTimeFormat('en-CA',{timeZone:MT_CFG.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)),
 g=k=>+f.find(x=>x.type===k).value;return Date.UTC(g('year'),g('month')-1,g('day'),g('hour'),g('minute'),g('second'))-Math.floor(ms/1000)*1000} // Abstand Ortszeit − UTC
function mtWeek(ms){if(ms==null)ms=Date.now();const L=new Date(ms+mtOff(ms)),day=(L.getUTCDay()+6)%7,mon=Date.UTC(L.getUTCFullYear(),L.getUTCMonth(),L.getUTCDate()-day);
 const th=new Date(mon+3*864e5),y=th.getUTCFullYear(),j4=Date.UTC(y,0,4),m4=j4-((new Date(j4).getUTCDay()+6)%7)*864e5,w=1+Math.round((mon-m4)/(7*864e5));
 const real=t=>t-mtOff(t-mtOff(t)); // Ortszeit (als UTC-Felder) → echter Zeitpunkt, auch über die Zeitumstellung
 return{id:y+'-W'+String(w).padStart(2,'0'),y,w,start:real(mon),end:real(mon+7*864e5)}}
// Woche davor (Archiv) bzw. danach
const mtWeekAdd=(wk,n)=>mtWeek(wk.start+n*7*864e5+3*3600e3);

// Muster je Etappe: feste Reihenfolge aus dem Wochen-Seed, jede Runde einer Etappe ein anderes Muster
function mtKeys(wk,s){return mtShuf(Object.keys(PAT).filter(k=>!PAT[k].noRecog),mtRng('EW-Marathon '+wk+' Etappe '+s))}
// Runde i der Woche wk (id wie '2026-W50') erzeugen; gleiche Woche = gleiche Charts für alle, im Browser und auf dem Server
function mtGen(wk,i){const x=MT_LIST[i];if(!x)return null;const ks=mtKeys(wk,x.s),key=ks[x.j%ks.length],P=PAT[key],seed='EW-Marathon '+wk+' #'+i;
 return mtWith(seed,()=>{
  if(x.m==='recog')return{...x,wk,key,P,R:makeRound(P,null)};
  if(x.m==='blitz'){const R=makeRound(P,null),r=mtRng(seed+' Antworten'),all=Object.keys(PAT).filter(k=>!PAT[k].noRecog),o=[key],pa=bzPartners(key);
   if(pa.length)o.push(pa[Math.floor(r()*pa.length)]);mtShuf(all,r).forEach(k=>o.length<4&&!o.includes(k)&&o.push(k)); // richtig, ein Verwechslungspartner, Rest zufällig
   return{...x,wk,key,P,R,ans:mtShuf(o,r)}}
  if(x.m==='find'){const G=ffGen(key,null);return{...x,wk,key,P:G.P,R:G.R,G,opts:mtFindOpts(G,mtRng(seed+' Auswahl'))}}
  if(x.m==='progn'){const R=pgData(P),cuts=P.waves.length===5?[2,3,4]:[2],cut0=cuts[Math.floor(Math.random()*cuts.length)];return{...x,wk,key,P,R,cut0}}
 })}
// „Fehler finden“ nach „Das meinte ich“: 3 Regeln zur Auswahl, die gesuchte und 2 plausible falsche (zuerst Regeln derselben Welle, dann
// andere des Musters samt Subwellen-Regeln aus SR, falls das Muster wenige hat), zufällige Reihenfolge
function mtFindOpts(G,r){const id=G.id,near=[...new Set(G.all.filter(x=>x.id!==id&&(G.inv.includes(x.wave)||x.wave==='*')).map(x=>x.id))],
  rest=[...new Set(G.all.map(x=>x.id).concat(Object.keys(G.SR)))].filter(x=>x!==id&&!near.includes(x)),w=mtShuf(near,r).concat(mtShuf(rest,r)).slice(0,2);
 return mtShuf([id].concat(w),r)}

// Antwort a zur Runde X prüfen (X aus mtGen). Rückgabe {ok}; bei „Fehler finden“ außerdem w (Welle stimmt)
// recog: a = {z, sel}; blitz: a = {sel}; progn: a = {ch, pts}; find: a = {w, txt} bzw. nach „Das meinte ich“ a = {pick}
function mtJudge(X,a){a=a||{};
 if(X.m==='recog')return{ok:!recogChk(X.P,X.R,a.z,a.sel).k};
 if(X.m==='blitz')return{ok:X.ans.includes(a.sel)&&(a.sel===X.key||!misfit(PAT[a.sel],X.R))};
 if(X.m==='progn')return{ok:!!(a.ch&&typeof a.ch==='object'&&Array.isArray(a.pts)&&pgLeichtOk(X.P,X.R,X.cut0,a.ch,a.pts).ok)};
 if(X.m==='find'){if('pick' in a)return{ok:X.opts.includes(a.pick)&&a.pick===X.G.id};const r=ffHardOk(X.G,a.w,a.txt);return{ok:r.recog,w:r.wOk}}
 return{ok:false}}
// Punkte einer Runde: r = {ok, tips, fails (Fehlversuche davor), half („Fehler finden“ nach „Das meinte ich“)}.
// Tipps und Fehlversuche ziehen ab wie im normalen Spiel (Muster erkennen 20 → 100, Wie geht es weiter? 10 → 80), Bonusfragen gibt es nicht.
function mtPts(m,r){if(!r||!r.ok)return 0;const B=MT_CFG.pkt[m],t=Math.max(0,Math.min(3,r.tips|0));
 if(m==='recog')return Math.round(B*(Math.max(8,20-6*t)-(r.fails?4:0))/20);
 if(m==='progn')return Math.round(B*(Math.max(4,10-3*t)-(r.fails?2:0))/10);
 if(m==='find')return r.half?Math.round(B/2):B;
 return B}
// Höchstpunktzahl (Anzeige)
const MT_MAX=MT_LIST.reduce((a,x)=>a+MT_CFG.pkt[x.m],0);
