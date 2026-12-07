/* js/lernstand/erfassung.js – „Mein Lernstand“: Ergebnisse aller Modi erfassen (lsRec), im Browser speichern (waveChecker.lernstand)
   und bewerten (lsStats, lsPat). Neu am 05.12.2026 (Lenny). Anzeige: js/lernstand/anzeige.js, Abgleich mit dem Konto: js/community/lernstand-konto.js,
   Werte der Bewertung: LS_CFG in js/konfig.js.
   Ein Eintrag je Runde (bzw. je Quizfrage, je geprüfter Zählung im eigenen Chart):
   {i: ID, t: Zeit (ms), m: Modus wie FB.m (count, find-schwer, recog, blitz, daily, sub, progn-schwer, quiz, own …), p: Muster (PAT-Schlüssel),
    w: Welle (z. B. '4', 'C'), r: 'e' richtig beim 1. Versuch | 't' richtig mit Tipps/nach Fehlversuch | 'f' falsch, x: verletzte bzw. übersehene Regel-IDs,
    n: {ID: Name} für Regeln, die PAT[p].rules nicht kennt (s:… aus „Fehler finden“), g: gewähltes Muster (Muster erkennen, Blitz),
    c: kleiner Chart {y: Kurs 0–999, v: Wendepunkte (Index in y), b: Beschriftung} nur bei Fehlern, k: {m, a, s} zum Nachspielen (wie ?chart=)}.
   Eine Runde ruft lsRec mehrmals mit derselben ID: beim ersten Fehlversuch sofort 'f' (geht die Runde verloren, bleibt sie falsch),
   beim Lösen 't'. Regeln werden gesammelt. Nie in der Übungsrunde eines Tutorials (FB.tut). */
const LSKEY='waveChecker.lernstand',LSMAX=3000,LSMINI=8; // höchstens 3000 Einträge im Browser, kleiner Chart nur bei den letzten 8 Fehlern je Muster
const LSLV={neu:{t:'neu',s:'Noch zu wenig Runden'},lern:{t:'lernend'},sicher:{t:'sicher'},gem:{t:'gemeistert'}};
// Muster-Baum (Reihenfolge der Anzeige)
const LSTREE=[{t:'Impuls',k:['imp']},{t:'Diagonalen',k:['dl','db','de']},{t:'Zigzag',k:['zig']},{t:'Flats',k:['fr','fe','fru']},
 {t:'Dreiecke',k:['trk','tre']},{t:'Komplexe Korrekturen',k:['dz','tz']}];
const lsLoad=()=>{try{const o=JSON.parse(localStorage.getItem(LSKEY));if(o&&Array.isArray(o.l))return o}catch(_){}return{v:1,a:null,l:[],q:[]}};
const lsSave=o=>{if(o.l.length>LSMAX){const drop=new Set(o.l.slice(0,o.l.length-LSMAX).map(e=>e.i));o.l=o.l.slice(-LSMAX);o.q=(o.q||[]).filter(i=>!drop.has(i))}
 try{localStorage.setItem(LSKEY,JSON.stringify(o))}catch(_){}};
const lsId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const lsOn=()=>!(typeof FB!=='undefined'&&FB&&FB.tut);
// Kleiner Chart: Kurs auf 0–999, höchstens 90 Stützstellen (Wendepunkte bleiben immer erhalten)
function lsMini(pr,pv,lb){if(!pr||pr.length<2)return null;const n=pr.length,lo=Math.min(...pr),hi=Math.max(...pr),sc=p=>Math.round((p-lo)/((hi-lo)||1)*999);
 let ix=[];const step=Math.max(1,Math.ceil(n/90));for(let i=0;i<n;i+=step)ix.push(i);(pv||[]).forEach(i=>{if(i>=0&&i<n)ix.push(Math.round(i))});ix.push(n-1);
 ix=[...new Set(ix)].sort((a,b)=>a-b);return{y:ix.map(i=>sc(pr[i])),v:(pv||[]).map(i=>ix.indexOf(Math.round(i))),b:(lb||[]).slice(0,(pv||[]).length)}}
// Ergebnis speichern bzw. ergänzen. o: {id, p, r, w, x, n, g, c, m}; liefert die ID
function lsRec(o){if(!lsOn()||!o||!o.p||!PAT[o.p])return o&&o.id;const s=lsLoad(),id=o.id||lsId();let e=s.l.find(q=>q.i===id);
 if(!e){e={i:id,t:Date.now(),m:o.m||(typeof FB!=='undefined'&&FB?FB.m:'?'),p:o.p,r:o.r||'f',x:[]};
  if(typeof FB!=='undefined'&&FB&&FB.s&&!o.m&&e.m!=='own')e.k={m:FB.m,a:FB.a,s:FB.s};s.l.push(e)}
 if(o.xs){e.x=[];delete e.w} // xs: Regeln und Welle ersetzen statt sammeln (erneut geprüfter eigener Chart; „Das meinte ich“ in „Fehler finden“)
 if(o.nc){delete e.c;delete e.n} // nc: kein Fehler-Chart (07.12.2026, „Das meinte ich“: die Runde gilt nicht mehr als Fehler)
 if(o.r)e.r=o.r;if(o.w&&!e.w)e.w=String(o.w);if(o.g)e.g=o.g;
 if(o.x)o.x.forEach(id=>{if(id&&!e.x.includes(id))e.x.push(id)});if(o.n){e.n=e.n||{};Object.assign(e.n,o.n)}
 if(o.c&&!e.c)e.c=o.c;if(e.r==='e'){delete e.c} // richtig beim ersten Versuch: kein Fehler-Chart nötig
 // nur die letzten LSMINI Fehler-Charts je Muster behalten
 const bad=s.l.filter(q=>q.p===e.p&&q.c);bad.slice(0,Math.max(0,bad.length-LSMINI)).forEach(q=>delete q.c);
 s.q=s.q||[];if(!s.q.includes(id))s.q.push(id);lsSave(s);if(typeof lsSoon==='function')lsSoon();
 if(o.fin&&typeof lsuDone==='function')lsuDone(e);return id}
// Name einer Regel (in einfachen Worten, ohne Regel-ID)
function lsRuleName(id,p,e){const fl=FLIP;FLIP=false;try{return lsRuleName0(id,p,e)}finally{FLIP=fl}} // Namen immer für fallende Kurse wie im Regelwerk, nicht nach der Richtung des letzten Charts
function lsRuleName0(id,p,e){const r=PAT[p]&&PAT[p].rules[id]||PAT[p]&&PAT[p].rules[String(id).replace(/^s:/,'')]||PAT.imp.rules[String(id).replace(/^s:/,'')];
 const n=e&&e.n&&e.n[id];if(n)return n;if(r)return(String(id).startsWith('s:')?'Subwellen: ':'')+mt(r.name);
 for(const k in PAT)if(PAT[k].rules[id])return mt(PAT[k].rules[id].name);return({'SUB-K':'Die Welle unterteilt sich mit einer unpassenden Zählweise','SUB-3':'Die Welle wirkt dreiteilig','SUB-5':'Die Welle wirkt fünfteilig','IMP-4':'Die Unterteilung beginnt in die falsche Richtung'})[id]||'Regel '+id}
const lsWave=(id,p)=>{const r=PAT[p]&&PAT[p].rules[id];return r&&r.wave?String(r.wave):null};
// Befunde aus „Wie geht es weiter? – Schwer“ bzw. „Eigenen Chart prüfen“ (frCheck): Regel-IDs und Welle des ersten Befunds
const lsErrs=errs=>{const x=[...new Set(errs.map(e=>e.id||e.rid).filter(Boolean))],e=errs.find(e=>e.Q&&e.w)||errs.find(e=>e.k&&e.S&&e.S.z);
 return{x,w:e?e.Q&&e.w?e.Q.waves[e.w-1]:(PAT[PGZL[e.S.z]]||{labels:[]}).labels[e.k]:null}};
// ---- Bewertung
const lsPts=e=>LS_CFG.punkte[e.r]!=null?LS_CFG.punkte[e.r]:0,lsG=e=>e.m==='own'?LS_CFG.gewichtEigen:1;
// gewichteter Prozentwert einer Liste (neueste zuerst): die letzten LS_CFG.fenster, jüngere zählen stärker
function lsPct(l){const a=l.slice(0,LS_CFG.fenster);let s=0,w=0;a.forEach((e,i)=>{const g=Math.pow(LS_CFG.abfall,i)*lsG(e);s+=g*lsPts(e);w+=g});return w?s/w*100:null}
const lsMean=l=>{let s=0,w=0;l.forEach(e=>{const g=lsG(e);s+=g*lsPts(e);w+=g});return w?s/w*100:null};
function lsLevel(n,pct){if(n<LS_CFG.neuUnter||pct==null)return 'neu';if(Math.round(pct)>=LS_CFG.gemeistertAb&&n>=LS_CFG.gemeistertMin)return 'gem';return pct>=LS_CFG.sicherAb?'sicher':'lern'}
// Trend: letzte trendTage gegen die trendTage davor; null = zu wenig Daten
function lsTrend(l,now){now=now||Date.now();const D=LS_CFG.trendTage*864e5,a=l.filter(e=>e.t>now-D),b=l.filter(e=>e.t<=now-D&&e.t>now-2*D);
 if(a.length<LS_CFG.trendMin||b.length<LS_CFG.trendMin)return null;const d=lsMean(a)-lsMean(b);return d>=LS_CFG.trendSchwelle?'up':d<=-LS_CFG.trendSchwelle?'down':'eq'}
// Werte eines Musters aus allen Einträgen (l: Einträge, beliebig sortiert)
function lsPat(p,l,now){const a=l.filter(e=>e.p===p).sort((x,y)=>y.t-x.t),n=a.length,pct=lsPct(a);
 return{p,n,pct:pct==null?null:Math.round(pct),lvl:lsLevel(n,pct),trend:lsTrend(a,now),list:a}}
function lsStats(l,now){l=l||lsLoad().l;const P={};LSTREE.forEach(g=>g.k.forEach(k=>P[k]=lsPat(k,l,now)));
 const cats=LSTREE.map(g=>{const m=g.k.map(k=>P[k]).filter(x=>x.lvl!=='neu'),pct=m.length?Math.round(m.reduce((s,x)=>s+x.pct,0)/m.length):null;
  return{t:g.t,k:g.k,pct,lvl:!m.length?'neu':m.length===g.k.length&&m.every(x=>x.lvl==='gem')?'gem':pct>=LS_CFG.sicherAb?'sicher':'lern'}});
 const rated=Object.values(P).filter(x=>x.lvl!=='neu').sort((a,b)=>b.pct-a.pct||b.n-a.n);
 return{P,cats,n:l.filter(e=>P[e.p]).length,best:rated[0]||null,worst:rated.length>1?rated[rated.length-1]:null}}
// Worauf als Nächstes üben? (07.12.2026, Lenny: „Größte Baustelle“ zeigte „89 % gemeistert“, obwohl andere Muster nie geübt waren.)
// Eine Logik für die Kachel „Größte Baustelle“/„Nächster Schritt“, den Knopf „Gezielt üben“ und die häufigsten Fehler in „Meine Ränge“:
//  a) Muster mit mind. LS_CFG.neuUnter Runden unter LS_CFG.baustelleUnter % → das schwächste (k 'weak')
//  b) sonst noch nie geübte Muster → eines davon (k 'new'): zuerst aus der Kategorie mit dem niedrigsten Rang, sonst Reihenfolge des Baums
//  c) sonst das Muster mit der niedrigsten Quote (k 'low'); hat noch keins genug Runden, das mit den meisten Fehlern
// l: Einträge (Standard alle), ps: nur diese Muster (Standard alle aus LSTREE). Liefert {p, k, x: lsPat} oder null.
function lsFocus(l,ps){l=l||lsLoad().l;ps=ps||LSTREE.flatMap(g=>g.k);const S=ps.map(p=>lsPat(p,l)),rated=S.filter(x=>x.lvl!=='neu').sort((a,b)=>a.pct-b.pct||b.n-a.n);
 const w=rated.filter(x=>x.pct<LS_CFG.baustelleUnter);if(w.length)return{p:w[0].p,k:'weak',x:w[0]};
 const nw=S.filter(x=>!x.n);if(nw.length){const R=(typeof rLoad==='function'&&rLoad().rank)||{},rk=x=>R[RCAT[x.p]]||0;nw.sort((a,b)=>rk(a)-rk(b));return{p:nw[0].p,k:'new',x:nw[0]}} // sort ist stabil: bei Gleichstand Baum-Reihenfolge
 if(rated.length)return{p:rated[0].p,k:'low',x:rated[0]};
 const bad=x=>x.list.filter(e=>e.r!=='e').length,f=S.filter(x=>x.n).sort((a,b)=>bad(b)-bad(a));return f.length?{p:f[0].p,k:'low',x:f[0]}:null}
// Auswertung für die Detailansicht: häufigste Regeln, Welle, Verwechslungen, letzte Fehler, Verlauf
function lsDetail(p,l){const a=l.filter(e=>e.p===p).sort((x,y)=>y.t-x.t),bad=a.filter(e=>e.r!=='e'),cnt=(arr,f)=>{const c={};arr.forEach(e=>[].concat(f(e)).forEach(k=>{if(k)c[k]=(c[k]||0)+1}));return Object.entries(c).sort((x,y)=>y[1]-x[1])};
 const rules=cnt(bad,e=>e.x).slice(0,3).map(([id,n])=>({id,n,name:lsRuleName(id,p,bad.find(e=>e.x.includes(id)))}));
 const wave=cnt(bad,e=>e.w)[0]||null,conf=cnt(a.filter(e=>e.g&&e.g!==p),e=>e.g).slice(0,2);
 // Verlauf: Prozentwert nach jedem Ergebnis (höchstens die letzten 40 Punkte)
 const asc=a.slice().reverse(),hist=asc.map((e,i)=>({t:e.t,v:Math.round(lsPct(asc.slice(0,i+1).reverse()))})).slice(-40);
 return{rules,wave:wave?{w:wave[0],n:wave[1]}:null,conf:conf.map(([k,n])=>({k,n})),fails:bad.filter(e=>e.c).slice(0,5),hist,list:a}}
// Häufigste übersehene bzw. verletzte Regel eines Musters, die „Fehler finden“ für dieses Muster erzeugen kann (für „Gezielt üben“)
const lsTopRule=p=>{const d=lsDetail(p,lsLoad().l);return d.rules.length?d.rules[0].id:null};
// ---- Quiz: Muster je Frage (Feld „muster“ in quiz/fragen.json; Fragen ohne Muster zählen nicht für den Lernstand)
const lsQuizPat=q=>q&&q.muster&&PAT[q.muster]?q.muster:null;
// Kurzformen für die Modi: m = Rundenobjekt (m.ls merkt die ID), o = weitere Felder
const lsFail=(m,o)=>{m.ls=lsRec({id:m.ls,r:'f',...o})||m.ls};
const lsOk=(m,o)=>{m.ls=lsRec({id:m.ls,r:m.failed||m.tips?'t':'e',fin:true,...o})||m.ls};
// ---- „Heute fällig“ (Teil 2, 05.12.2026, Lenny): Wiederholung je Muster in den Abständen LS_CFG.wiederholung (1, 3, 7, 14, 30 Tage).
// Aus dem Verlauf berechnet, ohne eigenen Speicher (gleich auf allen Geräten, nach Neuladen, nach dem Abgleich). Je Ergebnis in zeitlicher Folge
// (ohne eigene Charts): erstes Ergebnis oder falsch → erste Stufe ab diesem Tag; richtig beim 1. Versuch ab dem Fälligkeitstag → nächste Stufe;
// mit Tipps ab dem Fälligkeitstag → Stufe bleibt, Abstand ab heute neu; vor dem Fälligkeitstag richtig → nichts (zu früh wiederholt).
const lsDay=t=>{const d=new Date(t);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}; // Kalendertag in Ortszeit als Zahl
function lsDue(p,l,now){const IV=LS_CFG.wiederholung,a=l.filter(e=>e.p===p&&e.m!=='own').sort((x,y)=>x.t-y.t);if(!a.length)return null;let k=-1,last=0;
 a.forEach(e=>{const d=lsDay(e.t);if(k<0||e.r==='f'){k=0;last=d}else if(d>=last+IV[k]){if(e.r==='e')k=Math.min(k+1,IV.length-1);last=d}});
 const due=last+IV[k],today=lsDay(now||Date.now());return{p,k,iv:IV[k],last,due,in:due-today,now:today>=due}}
// Fällige Muster: am längsten überfällig zuerst, bei Gleichstand das schwächere
function lsDueList(l,now){l=l||lsLoad().l;return LSTREE.flatMap(g=>g.k).map(p=>lsDue(p,l,now)).filter(x=>x&&x.now)
 .map(x=>({...x,pct:lsPct(l.filter(e=>e.p===x.p).sort((a,b)=>b.t-a.t))})).sort((a,b)=>a.in-b.in||(a.pct==null?0:a.pct)-(b.pct==null?0:b.pct))}
// ---- „Deine Woche“: seit Montag 0 Uhr (Ortszeit) gegen die Woche davor; ohne eigene Charts
const lsWeekStart=now=>{const d=new Date(now||Date.now());d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()};
function lsWeek(l,now){now=now||Date.now();l=l||lsLoad().l;const w0=lsWeekStart(now),p0=lsWeekStart(w0-36e5),L=l.filter(e=>PAT[e.p]&&e.m!=='own'),a=L.filter(e=>e.t>=w0&&e.t<=now),b=L.filter(e=>e.t>=p0&&e.t<w0);
 const cnt={};a.forEach(e=>cnt[e.p]=(cnt[e.p]||0)+1);const top=Object.entries(cnt).sort((x,y)=>y[1]-x[1])[0],e=a.filter(x=>x.r==='e').length;
 // Stufe am Montag gegen jetzt: aufgestiegen = jetzt „sicher“ oder „gemeistert“ und höher als vorher; abgestiegen = vorher mindestens „sicher“ und jetzt tiefer
 const RK={neu:0,lern:1,sicher:2,gem:3},S0=lsStats(l.filter(x=>x.t<w0),w0),S1=lsStats(l.filter(x=>x.t<=now),now),ks=Object.keys(S1.P);
 return{n:a.length,prev:b.length,e,pct:a.length?Math.round(e/a.length*100):null,top:top?{p:top[0],n:top[1]}:null,days:new Set(a.map(x=>lsDay(x.t))).size,
  up:ks.filter(k=>RK[S1.P[k].lvl]>=2&&RK[S1.P[k].lvl]>RK[S0.P[k].lvl]).map(k=>({p:k,lvl:S1.P[k].lvl})),
  down:ks.filter(k=>RK[S0.P[k].lvl]>=2&&RK[S1.P[k].lvl]<RK[S0.P[k].lvl]).map(k=>({p:k,lvl:S1.P[k].lvl}))}}
