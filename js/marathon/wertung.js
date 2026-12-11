/* js/marathon/wertung.js – EW-Marathon: Konstanten, Kalenderwoche, Runden aus dem Wochen-Seed, Prüfung und Punkte (09.12.2026, Lenny).
   Ohne DOM: läuft unverändert im Browser und in der Edge Function supabase/functions/marathon (Bündel logik.js aus tools/marathon-logik.js).
   Punkte rechnet nur der Server aus (mtPts); der Browser zeigt sie nur an. Nach jeder Änderung hier oder an einer gebündelten Datei:
   node tools/marathon-logik.js (tests/marathon-db.js prüft, dass das Bündel aktuell ist). */

// Alle Werte des Marathons an einer Stelle
const MT_CFG={
 pkt:{recog:100,find:150,blitz:200,progn:80},                              // Punkte je richtiger Runde
 etappen:[{m:'recog',n:5},{m:'find',n:3},{m:'blitz',n:1},{m:'progn',n:3}], // Reihenfolge der Etappen, Runden je Etappe
 versuche:3,          // Muster erkennen und Wie geht es weiter?: höchstens 3 Prüfungen je Runde, die dritte falsche beendet die Runde
 blitzN:10,           // Blitz: Charts im Durchgang (seit 11.12.2026, Lenny; vorher BZN = 20 wie im normalen Modus). Punkte bleiben pkt.blitz = 200, also 20 je richtigem Chart
 blitzLv:'mittel',    // Blitz: ein ganzer Durchgang (blitzN Charts) mit den Zeitregeln dieser Stufe (BZLV), seit 09.12.2026 abends; vorher 1 Chart, 4 s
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
  if(x.m==='blitz'){const X={...x,wk,key:null,P:null,seed,pool:Object.keys(PAT).filter(k=>!PAT[k].noRecog)};X.q0=mtBzQ(X);return X}
  if(x.m==='find'){const G=ffGen(key,null);return{...x,wk,key,P:G.P,R:G.R,G,opts:mtFindOpts(G,mtRng(seed+' Auswahl'))}}
  if(x.m==='progn'){const R=pgData(P),cuts=P.waves.length===5?[2,3,4]:[2],cut0=cuts[Math.floor(Math.random()*cuts.length)];return{...x,wk,key,P,R,cut0}}
 })}
// Blitz im Marathon = ein ganzer Durchgang wie Blitz-Erkennen (MT_CFG.blitzN Charts, alle Muster). Folge, Charts, Antworten und Wiederholungen hängen nur am
// Wochen-Seed und an den Antworten: der Server spielt den Durchgang mit mtBzPlay genau so nach, wie ihn der Browser (blitz mit opt.mt) gezeigt hat.
function mtBzQ(X){const r=mtRng(X.seed+' Folge'),q=[],pool=X.pool;for(let j=0;j<MT_CFG.blitzN;j++){let k;do k=pool[Math.floor(r()*pool.length)];while(pool.length>1&&k===q[j-1]);q.push(k)}return q}
// Chart j mit Muster key: richtig, ein Verwechslungspartner (falls es einen gibt), Rest zufällig (wie im normalen Modus)
function mtBzChart(X,j,key){const s=X.seed+' Chart '+j+' '+key,R=mtWith(s,()=>makeRound(PAT[key],null)),r=mtRng(s+' Antworten'),o=[key],pa=bzPartners(key);
 if(pa.length)o.push(pa[Math.floor(r()*pa.length)]);mtShuf(X.pool,r).forEach(k=>o.length<4&&!o.includes(k)&&o.push(k));return{key,P:PAT[key],R,ans:mtShuf(o,r)}}
// Durchgang nachspielen: sels = gewählte Muster der Reihe nach. n = richtige Antworten
function mtBzPlay(X,sels){const q=mtBzQ(X),forced=new Set();let n=0;sels=Array.isArray(sels)?sels.slice(0,MT_CFG.blitzN):[];
 for(let j=0;j<MT_CFG.blitzN;j++){const C=mtBzChart(X,j,q[j]),sel=String(sels[j]||''),ok=C.ans.includes(sel)&&(sel===C.key||!misfit(PAT[sel],C.R));
  if(ok)n++;else bzAgain(q,forced,j,C.key,mtRng(X.seed+' Wiederholung '+j),MT_CFG.blitzN)}
 return{n,all:sels.length===MT_CFG.blitzN}}
// „Fehler finden“ nach „Das meinte ich“: 3 Regeln zur Auswahl, die gesuchte und 2 plausible falsche (zuerst Regeln derselben Welle, dann
// andere des Musters samt Subwellen-Regeln aus SR, falls das Muster wenige hat), zufällige Reihenfolge
function mtFindOpts(G,r){const id=G.id,near=[...new Set(G.all.filter(x=>x.id!==id&&(G.inv.includes(x.wave)||x.wave==='*')).map(x=>x.id))],
  rest=[...new Set(G.all.map(x=>x.id).concat(Object.keys(G.SR)))].filter(x=>x!==id&&!near.includes(x)),w=mtShuf(near,r).concat(mtShuf(rest,r)).slice(0,2);
 return mtShuf([id].concat(w),r)}

// Antwort a zur Runde X prüfen (X aus mtGen). Rückgabe {ok}; bei „Fehler finden“ außerdem w (Welle stimmt)
// recog: a = {z, sel} bzw. mit Musterfrage a = {z, sel, b}; blitz: a = {sels}; progn: a = {ch, pts}; find: a = {w, txt} bzw. nach „Das meinte ich“ a = {pick}
// recog (seit 09.12.2026 abends wie im normalen Schwer-Modus): nach der regelkonformen Zählung „Welches Muster genau?“; single = die Zählweise hat nur
// ein Muster (dann ist die Frage beantwortet). Mit b: ok = Zählung regelkonform und b eines der Muster, zu denen sie passt.
function mtJudge(X,a){a=a||{};
 if(X.m==='recog'){const c=recogChk(X.P,X.R,a.z,a.sel);if(c.k)return{ok:false};if('b' in a)return{ok:c.okQ.some(Q=>Q.key===a.b)};return{ok:true,single:ZW[a.z].pats.length===1}}
 if(X.m==='blitz'){const r=mtBzPlay(X,a.sels);return{ok:r.all&&r.n>0,n:r.all?r.n:0}}
 if(X.m==='progn')return{ok:!!(a.ch&&typeof a.ch==='object'&&Array.isArray(a.pts)&&pgLeichtOk(X.P,X.R,X.cut0,a.ch,a.pts).ok)};
 if(X.m==='find'){if('pick' in a)return{ok:X.opts.includes(a.pick)&&a.pick===X.G.id};const r=ffHardOk(X.G,a.w,a.txt);return{ok:r.recog,w:r.wOk}}
 return{ok:false}}
// Punkte einer Runde: r = {ok, tips, fails (Fehlversuche davor), half („Fehler finden“ nach „Das meinte ich“), bonus (Muster erkennen: Muster richtig
// bestimmt), n (Blitz: richtige von MT_CFG.blitzN)}. Wie im normalen Spiel, umgerechnet: Muster erkennen 20 − 6 je Tipp − 4 nach Fehlversuch + 10 Musterfrage = 30 → 100,
// Wie geht es weiter? 10 → 80, Blitz 200 × Anteil richtiger Antworten.
function mtPts(m,r){if(!r||!r.ok)return 0;const B=MT_CFG.pkt[m],t=Math.max(0,Math.min(3,r.tips|0));
 if(m==='recog')return Math.round(B*(Math.max(8,20-6*t)-(r.fails?4:0)+(r.bonus?10:0))/30);
 if(m==='blitz')return Math.round(B*Math.max(0,Math.min(MT_CFG.blitzN,r.n|0))/MT_CFG.blitzN);
 if(m==='progn')return Math.round(B*(Math.max(4,10-3*t)-(r.fails?2:0))/10);
 if(m==='find')return r.half?Math.round(B/2):B;
 return B}
// Höchstpunktzahl (Anzeige)
const MT_MAX=MT_LIST.reduce((a,x)=>a+MT_CFG.pkt[x.m],0);
