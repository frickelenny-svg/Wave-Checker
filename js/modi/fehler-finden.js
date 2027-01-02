/* js/modi/fehler-finden.js – Modus „Fehler finden“: Leicht (find), Schwer (findSub mit Freitext), beteiligte Wellen (FFPS, ffInv), Komplettprüfung
   einer Runde (roundFails, findOk), Tastatur am Handy (ffFit, ffTyping), Übersicht nicht erkannter Antworten (fehlerTexte).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Modus 2: Fehler finden
function find(P){
 const id=P.viol[Math.floor(Math.random()*P.viol.length)],R=makeRound(P,id,true),m={w:null,r:P.viol.length===1?id:null},rule=P.rules[id],wv=R.vwave||rule.wave;
 const render=(fb)=>{
  $('#view').innerHTML='<p class="kick">Fehler finden · '+P.title+'</p>'+ffChip(P)+'<p class="task">Finde den einen Regelverstoß in dieser Zählung.</p><div class="chart">'+draw(R,[],true)+'</div>'+
  '<div class="card"><b>Welche Welle?</b><br>'+P.waves.map(w=>'<button data-w="'+w+'" class="'+(m.w===w?'on':'')+'" '+(fb?'disabled':'')+'>Welle '+w+'</button>').join('')+
  (P.viol.length>1&&m.w?'<br><b>Welche Regel?</b><br>'+P.viol.map(x=>'<button data-r="'+x+'" class="'+(m.r===x?'on':'')+'" '+(fb?'disabled':'')+'>'+mt(P.rules[x].name)+'</button>').join(''):'')+
  '</div><div class="dock"><button class="p" id="go" '+(m.w&&m.r&&!fb?'':'disabled')+'>Auswerten</button><button id="dk" '+(fb?'disabled':'')+'>Ich weiß nicht</button></div><div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
  if(fb)return;
  document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{m.w=b.dataset.w;render()});
  document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{m.r=b.dataset.r;render()});
  $('#dk').onclick=()=>{pathMark('find');render('<p class="mut">Kein Problem, hier die Auflösung (keine Punkte, deine Serie bleibt).</p><p>Gesucht war: Welle '+wv+', Regel „'+mt(rule.name)+'“'+tagIn(P,id,' (',')')+'. '+mt(rule.ex)+whyLink(id,{Q:P})+'</p><button class="p" id="nxt">Nächster Chart</button>');$('#nxt').onclick=()=>tutNext(()=>find(P));};
  $('#go').onclick=()=>{pathMark('find');const wOk=m.w===wv||!!(R.alt&&R.alt.includes(m.w)),rOk=m.r===id;
   if(wOk&&rOk){st.streak++;st.pts+=10;exSolved(P.key,0)}else st.streak=0;stats();
   render('<p class="'+(wOk&&rOk?'ok':'bad')+'">'+(wOk&&rOk?'Richtig! +10 Punkte':wOk?'Die Welle stimmt, die Regel nicht.':rOk?'Die Regel stimmt, die Welle nicht.':'Leider daneben.')+'</p><p>Gesucht war: Welle '+(R.alt?R.alt.join(' oder '):wv)+', Regel „'+mt(rule.name)+'“'+tagIn(P,id,' (',')')+'. '+mt(rule.ex)+whyLink(id,{Q:P})+'</p><button class="p" id="nxt">Nächster Chart</button>');
   $('#nxt').onclick=()=>tutNext(()=>find(P));};
 };
 render();
}
// Der konkrete Fehler im Chart in einem Satz (07.12.2026, Lenny: „nicht nur die Regel nennen“), z. B. „Welle 2 und Welle 4 sind beide ein Expanded
// Flat. Das verstößt gegen die Alternation.“ Aus der Runde R berechnet (Richtung, Längen in Prozent, Muster der Teile, Zahl der Subwellen).
// o = Option aus findSub (main: Hauptebene, sonst k = Welle mit den Subwellen), wv = Welle der Regel. Leerer Text = kein eigener Satz.
function ffKonkret(P,R,o,id,wv){if(LANG==='en')return ffKonkretEn(P,R,o,id,wv);
 const v=R.mp.map(i=>R.pr[i]),W=P.waves,k=n=>W.indexOf(n)+1,L=n=>Math.abs(v[n]-v[n-1]),pc=x=>Math.round(x*100)+' %',nm=R.nm||{},w=n=>'Welle '+W[n-1];
 const up=n=>v[n]>v[n-1],unter=(n,a,b)=>up(n)?a:b; // Welle n steigt: a, fällt: b
 const sub=c=>'('+['i','ii','iii','iv','v'][c-1]+')';
 if(!o.main){const kk=o.k,t=R.spAll[kk],n=t?t.length:0,sv=t?[R.pr[R.mp[kk-1]]].concat(t.map(i=>R.pr[i])):[],sL=j=>Math.abs(sv[j]-sv[j-1]),su=j=>sv[j]>sv[j-1];
  switch(id){
   case 's:IMP-4':case 's:ZZ-1':case 's:WC-2':return w(kk)+' hat nur '+n+' Subwellen statt 5.';
   case 's:ZZ-2':case 's:FL-A':case 's:WB-2':case 's:DRE-4':case 's:DB-2':case 's:DE-2':return w(kk)+' hat '+n+' Subwellen statt 3.';
   case 's:DL-2':return w(kk)+' hat '+n+' Subwellen. Damit passt die Diagonale weder zu 5-3-5-3-5 noch zu 3-3-3-3-3.';
   case 's:IMP-1':return 'In '+w(kk)+' '+(su(1)?'fällt':'steigt')+' '+sub(2)+' '+(su(1)?'unter':'über')+' den Start von '+sub(1)+' (sie läuft '+pc(sL(2)/sL(1))+' von '+sub(1)+' zurück).';
   case 's:IMP-2':return 'In '+w(kk)+' ist '+sub(3)+' die kürzeste Antriebswelle: '+pc(sL(3)/sL(1))+' von '+sub(1)+' und '+pc(sL(3)/sL(5))+' von '+sub(5)+'.';
   case 's:IMP-3':return 'In '+w(kk)+' '+(su(1)?'fällt':'steigt')+' '+sub(4)+' '+(su(1)?'unter das Hoch':'über das Tief')+' von '+sub(1)+': Die beiden überlappen.';
  }return ''}
 switch(id){
  case 'W4-3':return nm[2]&&nm[2]===nm[4]?'Welle 2 und Welle 4 sind beide ein '+nm[2]+'. Das verstößt gegen die Alternation.':'';
  case 'DRE-1':{const n=Object.keys(nm).find(q=>nm[q]==='Dreieck');return n?w(+n)+' ist ein Dreieck (a bis e). Dort kommt nie ein Dreieck vor.':''}
  case 'IMP-1':return 'Welle 2 '+unter(1,'fällt unter','steigt über')+' den Start von Welle 1: Sie läuft '+pc(L(2)/L(1))+' von Welle 1 zurück.';
  case 'IMP-2':return 'Welle 3 ist die kürzeste Antriebswelle: '+pc(L(3)/L(1))+' von Welle 1 und '+pc(L(3)/L(5))+' von Welle 5.';
  case 'IMP-3':return 'Welle 4 '+unter(1,'fällt unter das Hoch','steigt über das Tief')+' von Welle 1: Die beiden überlappen.';
  case 'DIAG-2':return 'Welle 4 bleibt '+unter(1,'über dem Hoch','unter dem Tief')+' von Welle 1: Die beiden überlappen nicht.';
  case 'ZZ-2':case 'FR-2':return 'Welle B '+unter(1,'fällt unter','steigt über')+' den Start von Welle A: Sie läuft '+pc(L(2)/L(1))+' von Welle A zurück.';
  case 'FE-2':case 'FRU-2':return 'Welle B erreicht den Start von Welle A nicht: Sie läuft nur '+pc(L(2)/L(1))+' von Welle A zurück.';
  case 'ZZ-3':case 'FR-3':case 'FE-3':return 'Welle C endet '+unter(1,'unter','über')+' dem Ende von Welle A: Sie schafft kein neues '+unter(1,'Hoch','Tief')+' jenseits von Welle A.';
  case 'FRU-3':return 'Welle C läuft '+unter(1,'über das Hoch','unter das Tief')+' von Welle A hinaus und bildet ein neues Extrem.';
  case 'DRE-7':case 'DRE-8':{const n=k(wv);return n>1?w(n)+' ist '+(L(n)>L(n-1)?'länger':L(n)<L(n-1)?'kürzer':'genauso lang')+' als '+w(n-1)+' ('+pc(L(n)/L(n-1))+' von ihr).':''}
  case 'DE-3':{const n=k(wv);return n>1?w(n)+' ist nicht länger als '+w(n-2)+' ('+pc(L(n)/L(n-2))+' von ihr).':''}
  case 'DL-4':{const n=[3,5].sort((a,b)=>L(b)-L(a))[0];return 'Welle 1 ist nicht die längste: Welle '+n+' ist '+pc(L(n)/L(1))+' so lang wie Welle 1.'}
  case 'DL-8':case 'DB-10':return 'Welle 5 ist mit '+pc(L(5)/L(3))+' von Welle 3 nicht kürzer als Welle 3.';
  case 'DB-4':return 'Welle 3 ist mit '+pc(L(3)/L(1))+' von Welle 1 nicht kürzer als Welle 1.';
  case 'DE-9':return 'Welle 4 läuft '+pc(L(4)/L(3))+' von Welle 3 zurück.';
  case 'WX-2':{const x=k(W.includes('X')?'X':'X1');return w(x)+' läuft '+pc(L(x)/L(x-1))+' von Welle W zurück.'}
  case 'WX-2b':{const x=k('X2');return w(x)+' läuft '+pc(L(x)/L(x-1))+' von Welle Y zurück.'}
 }return ''}
// Englische Fassung von ffKonkret (08.12.2026, Lenny): eigene Sätze statt Wort-für-Wort-Übersetzung, gleiche Zahlen und Wellen
function ffKonkretEn(P,R,o,id,wv){
 const v=R.mp.map(i=>R.pr[i]),W=P.waves,k=n=>W.indexOf(n)+1,L=n=>Math.abs(v[n]-v[n-1]),pc=x=>Math.round(x*100)+' %',nm=R.nm||{},w=n=>'Wave '+W[n-1],wl=n=>'wave '+W[n-1];
 const up=n=>v[n]>v[n-1],unter=(n,a,b)=>up(n)?a:b;
 const sub=c=>'('+['i','ii','iii','iv','v'][c-1]+')';
 if(!o.main){const kk=o.k,t=R.spAll[kk],n=t?t.length:0,sv=t?[R.pr[R.mp[kk-1]]].concat(t.map(i=>R.pr[i])):[],sL=j=>Math.abs(sv[j]-sv[j-1]),su=j=>sv[j]>sv[j-1];
  switch(id){
   case 's:IMP-4':case 's:ZZ-1':case 's:WC-2':return w(kk)+' has only '+n+' subwaves instead of 5.';
   case 's:ZZ-2':case 's:FL-A':case 's:WB-2':case 's:DRE-4':case 's:DB-2':case 's:DE-2':return w(kk)+' has '+n+' subwaves instead of 3.';
   case 's:DL-2':return w(kk)+' has '+n+' subwaves, so the diagonal fits neither 5-3-5-3-5 nor 3-3-3-3-3.';
   case 's:IMP-1':return 'In '+wl(kk)+', '+sub(2)+' '+(su(1)?'falls below':'rises above')+' the start of '+sub(1)+' (it retraces '+pc(sL(2)/sL(1))+' of '+sub(1)+').';
   case 's:IMP-2':return 'In '+wl(kk)+', '+sub(3)+' is the shortest impulse wave: '+pc(sL(3)/sL(1))+' of '+sub(1)+' and '+pc(sL(3)/sL(5))+' of '+sub(5)+'.';
   case 's:IMP-3':return 'In '+wl(kk)+', '+sub(4)+' '+(su(1)?'falls below the high':'rises above the low')+' of '+sub(1)+': the two overlap.';
  }return ''}
 switch(id){
  case 'W4-3':return nm[2]&&nm[2]===nm[4]?'Wave 2 and wave 4 are both '+(/^[AEIOU]/i.test(tx(nm[2]))?'an ':'a ')+tx(nm[2])+'. That violates the alternation.':'';
  case 'DRE-1':{const n=Object.keys(nm).find(q=>nm[q]==='Dreieck');return n?w(+n)+' is a triangle (a to e). A triangle never occurs there.':''}
  case 'IMP-1':return 'Wave 2 '+unter(1,'falls below','rises above')+' the start of wave 1: it retraces '+pc(L(2)/L(1))+' of wave 1.';
  case 'IMP-2':return 'Wave 3 is the shortest impulse wave: '+pc(L(3)/L(1))+' of wave 1 and '+pc(L(3)/L(5))+' of wave 5.';
  case 'IMP-3':return 'Wave 4 '+unter(1,'falls below the high','rises above the low')+' of wave 1: the two overlap.';
  case 'DIAG-2':return 'Wave 4 stays '+unter(1,'above the high','below the low')+' of wave 1: the two do not overlap.';
  case 'ZZ-2':case 'FR-2':return 'Wave B '+unter(1,'falls below','rises above')+' the start of wave A: it retraces '+pc(L(2)/L(1))+' of wave A.';
  case 'FE-2':case 'FRU-2':return 'Wave B does not reach the start of wave A: it retraces only '+pc(L(2)/L(1))+' of wave A.';
  case 'ZZ-3':case 'FR-3':case 'FE-3':return 'Wave C ends '+unter(1,'below','above')+' the end of wave A: it makes no new '+unter(1,'high','low')+' beyond wave A.';
  case 'FRU-3':return 'Wave C moves '+unter(1,'above the high','below the low')+' of wave A and makes a new extreme.';
  case 'DRE-7':case 'DRE-8':{const n=k(wv);return n>1?w(n)+' is '+(L(n)>L(n-1)?'longer than':L(n)<L(n-1)?'shorter than':'as long as')+' '+wl(n-1)+' ('+pc(L(n)/L(n-1))+' of it).':''}
  case 'DE-3':{const n=k(wv);return n>1?w(n)+' is not longer than '+wl(n-2)+' ('+pc(L(n)/L(n-2))+' of it).':''}
  case 'DL-4':{const n=[3,5].sort((a,b)=>L(b)-L(a))[0];return 'Wave 1 is not the longest: wave '+n+' is '+pc(L(n)/L(1))+' as long as wave 1.'}
  case 'DL-8':case 'DB-10':return 'At '+pc(L(5)/L(3))+' of wave 3, wave 5 is not shorter than wave 3.';
  case 'DB-4':return 'At '+pc(L(3)/L(1))+' of wave 1, wave 3 is not shorter than wave 1.';
  case 'DE-9':return 'Wave 4 retraces '+pc(L(4)/L(3))+' of wave 3.';
  case 'WX-2':{const x=k(W.includes('X')?'X':'X1');return w(x)+' retraces '+pc(L(x)/L(x-1))+' of wave W.'}
  case 'WX-2b':{const x=k('X2');return w(x)+' retraces '+pc(L(x)/L(x-1))+' of wave Y.'}
 }return ''}
// Komplettprüfung einer Runde (15.11.2026, Lenny): Hauptwellen und Subwellen durch alle harten Regeln. Liefert Befunde:
// 'main:ID' (Hauptebene, auch mit dem äußersten Punkt jeder Welle statt ihres Endpunkts, z. B. Welle A eines Dreiecks in X),
// 'teil:k' (Welle k hat die falsche Teilzahl), 'imp:k:ID' (fünfteilige Welle k verletzt eine Impulsregel),
// 'name:k:ID' (das beschriftete Muster der Welle k verletzt eine eigene Regel, z. B. DRE-7 beim Dreieck).
// „Fehler finden“ erzeugt so lange neu, bis nur der gewollte Verstoß übrig ist.
// Beteiligte Wellen je Regel (15.11.2026, Lenny): [Welle der Regel, Partner …]. Jede davon zählt als richtige Wellenwahl, in Leicht und Schwer.
// FFPS: mögliche Partner je Regel (für die Regelauswahl in Leicht, unabhängig von der Runde). Übersicht in CLAUDE.md.
const FFPS={'IMP-1':['1'],'IMP-2':['1','5'],'IMP-3':['1'],'DIAG-2':['1'],'DL-4':['1','5'],'DL-8':['3'],'DB-10':['3'],'DB-4':['1'],'DE-9':['3'],
 'ZZ-2':['A'],'FR-2':['A'],'FE-2':['A'],'FRU-2':['A'],'ZZ-3':['A'],'FR-3':['A'],'FE-3':['A'],'FRU-3':['A'],'WX-2':['W'],'WX-2b':['Y'],'W4-3':['2']};
function ffInv(P,R,o,wv){if(!o.main)return[wv];
 const v=R.mp.map(i=>R.pr[i]),L=k=>Math.abs(v[k]-v[k-1]),W=P.waves;
 switch(o.id){
  case 'IMP-2':return['3',L(1)<=L(5)?'1':'5'];                                  // Welle 3 und die kürzere Vergleichswelle
  case 'DL-4':return[wv,'1'].concat(['3','5'].filter(k=>k!==wv&&L(+k)>=L(1)));   // Welle 1 und jede Welle, die mindestens so lang ist
  case 'DE-3':return[wv,wv==='3'?'1':'3'];                                         // die Welle, die nicht länger wird, und ihre Vorgängerin
  case 'DRE-7':case 'DRE-8':return[wv,W[W.indexOf(wv)-1]];                         // die beiden Dreieckswellen mit falschem Längenverhältnis
  case 'W4-3':return['4','2'];
  default:return[wv].concat(FFPS[o.id]||[]);}}
// Erfüllt die Runde R genau den gewollten Verstoß der Option o aus findSub? (Folgeregeln der Diagonalen aus P.implied sind erlaubt)
const findWant=o=>o.main?'main:'+o.id:o.plan.viol?'imp:'+o.k+':'+o.plan.viol:'teil:'+o.k;
function findOk(P,R,o){const f=roundFails(P,R),w=findWant(o),al=new Set([w].concat(((o.main&&P.implied&&P.implied[o.id])||[]).map(x=>'main:'+x)));
 return f.includes(w)&&f.every(x=>al.has(x))}
function roundFails(P,R){
 const out=new Set(),pr=R.pr,mp=R.mp,nl=mp.length-1,nm=R.nm||{},v=mp.map(i=>pr[i]);
 const main=vv=>{const u=norm(P,vv);if(P.struct&&!P.struct(u))out.add('main:struct');hardFails(P,u).forEach(id=>out.add('main:'+id))};
 main(v);
 const ve=v.slice();for(let k=1;k<=nl;k++){const d=Math.sign(v[k]-v[k-1]);for(let i=mp[k-1];i<=mp[k];i++)if(d*(pr[i]-ve[k])>0)ve[k]=pr[i]}
 if(ve.some((x,k)=>x!==v[k]))main(ve);
 if(P.key==='imp'){if(nm[2]==='Dreieck')out.add('main:DRE-1');if(nm[2]&&nm[2]===nm[4])out.add('main:W4-3')}
 if(P.parts&&nm[1]==='Dreieck')out.add('main:DRE-1');
 for(let k=1;k<=nl;k++){const t=R.spAll&&R.spAll[k];if(!t)continue;
  const sv=[pr[mp[k-1]]].concat(t.map(i=>pr[i])),n=sv.length-1,Q=nm[k]?PAT[PARTK[nm[k]]]:null,want=Q?Q.labels.length-1:+P.subs[0][k-1];
  if(n!==want){out.add('teil:'+k);continue}
  const X=Q||(n===5?PAT.imp:null);if(!X)continue;const u=norm(X,sv),pre=Q?'name:'+k+':':'imp:'+k+':';
  if(X.struct&&!X.struct(u))out.add(pre+'struct');hardFails(X,u).forEach(id=>out.add(pre+id));}
 return[...out];
}
// Modus 5 (Fehler finden für Impuls, Zigzag und Flats): Alle Haupt- und Subpunkte sind beschriftet, genau ein Verstoß steckt im Count.
// Der Fehler liegt entweder auf Hauptebene (Regeln des Musters) oder in der Teilstruktur einer Welle: falsche Teilzahl (5 statt 3 oder umgekehrt)
// oder eine fünfteilige Welle verletzt IMP-1 bis IMP-3 in ihren Subwellen. Nach der Wahl der Welle zeigt die App nur die Regeln, die diese Welle betreffen.
const SUBOK=Object.keys(PAT); // alle Muster haben einen Subwellen-Aufbau
// Schwierigkeit (14.11.2026, Lenny): Leicht = Regel aus einer Auswahl, Schwer = Fehler in eigenen Worten (FFT). Gemerkt in waveChecker.findLvl.
const FLV=()=>{try{return localStorage.getItem('waveChecker.findLvl')==='schwer'?'schwer':'leicht'}catch(e){return 'leicht'}};
let FFJ=null; // fehler-schluesselwoerter.json, einmal geladen
async function ffLoad(){if(FFJ)return true;try{const r=await fetch('fehler-schluesselwoerter.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);FFJ=await r.json();return true}catch(e){return false}}
// Nicht erkannte Antworten (nur auf diesem Gerät), Übersicht über #fehlertexte oder Umschalt+Alt+F
// Vorgabe des Musters (14.12.2026, Lenny: „A-B-C kann Zigzag oder Regular Flat sein“, die Kopfzeile wurde übersehen): Chip über dem Chart und
// Mustername im Aufgabentext. Nur der Name, ohne Struktur (5-3-5 usw.): In allen Mustern mit Unterteilungsfehlern würde die Struktur die gesuchte
// Regel nennen (z. B. „Welle A im Zigzag ist fünfteilig“). Die Muster der Teile (R.lab, z. B. „Running Flat“) bleiben bis zum Auswerten verborgen.
const ffChip=P=>'<p class="ffchip"><span>'+t('Gezählt als')+'</span> <b>'+t(P.title)+'</b></p>';
// Aufgabe seit 15.12.2026 ein Satz (Lenny, Feedback Handy: über dem Chart stand zu viel); das Muster steht nur noch im Chip.
// Anweisung über dem Chart (18.12.2026, Lenny: vollständig, kein Hinweis im Chart mehr)
const FFTASK=h=>h?'Finde den einen Regelverstoß: Tippe auf die Welle (im Chart oder unten) und beschreibe den Fehler.':'Finde den einen Regelverstoß: Tippe auf die Welle (im Chart oder unten) und wähle die Regel.';
const FFLOG='waveChecker.fehlerTexte';
const ffLogGet=()=>{try{const a=JSON.parse(localStorage.getItem(FFLOG)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const ffLogSet=a=>{try{localStorage.setItem(FFLOG,JSON.stringify(a.slice(-300)))}catch(e){}};
// Handy/iPad: Beim Tippen wird der Chart kompakter und rückt nach oben, damit die Tastatur ihn nicht verdeckt
const ffVVH=()=>document.documentElement.style.setProperty('--vvh',(window.visualViewport?visualViewport.height:innerHeight)+'px');
function ffFit(){const c=$('#view .chart');if(c&&$('#view').classList.contains('fft-typing'))($('#view .ffchip')||c).scrollIntoView({block:'start'})} // ab dem Chip „Gezählt als …“ (18.12.2026, Lenny)
function ffTyping(on){const v=$('#view');if(!v)return;v.classList.toggle('fft-typing',on);ffVVH();if(on){setTimeout(ffFit,60);setTimeout(ffFit,380)}}
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{ffVVH();ffFit()});
// „Wertung falsch?“ (07.12.2026, Lenny): kleiner Link nach jeder Auswertung in Schwer. Ein Tipp schickt Antwort, erwartete Regel, Welle, Wertung
// und den Chart-Code (wie ?chart=, nachbaubar) an Supabase (ff_report, Tabelle ff_reports, lesen nur der Admin). Nur mit Community (CM_ON), nie in der Übungsrunde.
const ffCode=()=>{try{const R=FBREG||{},g=R.get?R.get():null;return fbB64(JSON.stringify({v:1,m:FB.m,a:FB.a,s:FB.s,p:g,k:R.k||FB.a.k}))}catch(_){return ''}};
const ffRepOn=()=>typeof CM_ON!=='undefined'&&CM_ON&&!(FB&&FB.tut)&&!FFMT; // nicht im EW-Marathon
const ffRepHtml=()=>ffRepOn()?'<p class="ffrep"><button type="button" class="ffrepb" id="ffrep" aria-describedby="ffrept">Wertung falsch?</button><span class="mut" id="ffrept" hidden>Schickt deine Antwort, die gesuchte Regel und den Chart an uns (angemeldet mit deinem Namen). So verbessern wir die Prüfung.</span></p>':'';
function ffRepBind(d){const b=$('#ffrep');if(!b)return;
 b.onclick=async()=>{const t=$('#ffrept');if(!b.dataset.ask){b.dataset.ask=1;t.hidden=false;b.textContent='Wertung melden';b.classList.add('on');return}
  b.disabled=true;b.textContent='Sendet …';
  try{const A={p_rule:d.rule,p_wave:String(d.wave||''),p_chosen:String(d.chosen||''),p_verdict:d.verdict,p_answer:String(d.answer||'').slice(0,280),p_pattern:d.pattern||'',p_code:ffCode().slice(0,1200)};
   // Geräte-Kennung nur für den Spamschutz (Server speichert den Hash), 08.12.2026; Server ohne p_dev (schema.sql noch nicht ausgeführt): einmal ohne
   try{await cmRest('ff_report',{...A,p_dev:typeof nsDev==='function'?nsDev():null})}catch(e){if(/limit|banned/.test(String(e&&e.message)))throw e;await cmRest('ff_report',A)}
   b.remove();t.textContent='Danke, gemeldet. Wir schauen uns deine Antwort an.';t.classList.add('ffrepok')}
  catch(e){b.disabled=false;b.textContent='Wertung melden';t.textContent=/limit_user/.test(String(e&&e.message))?'Du hast heute schon 10 Meldungen geschickt. Morgen geht es wieder.':/limit/.test(String(e&&e.message))?'Gerade gehen zu viele Meldungen ein. Versuch es später noch einmal.':'Das hat nicht geklappt. Prüfe die Verbindung und versuch es noch einmal.'}}}
// Admin: „Gemeldete Wertungen“ (08.12.2026, Lenny): Reiter „Wertungen“ in der Moderation (cmAdminHtml) mit Zähler offener Meldungen (CMS.ffOpen,
// auch am Knopf „Moderation“). Je Meldung Datum, Freitext, erwartete Regel, Muster, Welle, Wertung, Chart, @Name bzw. „Gast“; „Erledigt“ (admin_ff_done,
// senkt den Zähler) und „Begriff übernehmen“ (kopiert den Freitext mit Regel und Muster, zum Ergänzen von fehler-schluesselwoerter.json).
const FFVD={ok:'als richtig gewertet',offen:'nicht zugeordnet',meinte:'„Das meinte ich“',daneben:'„Lag daneben“',welle:'falsche Welle'};
async function ffAdmCount(){try{CMS.ffOpen=await cmRpc('admin_ff_open')}catch(e){CMS.ffOpen=cmMissing(e)?null:CMS.ffOpen}return CMS.ffOpen}
async function ffAdmLoad(){CMS.ff=null;CMS.ffErr='';try{await ffLoad();const[L,n]=await Promise.all([cmRpc('admin_ff_reports',{p_limit:300,p_done:!!CMS.ffDone}),cmRpc('admin_ff_open')]);CMS.ff=L||[];CMS.ffOpen=n}
 catch(e){CMS.ff=[];CMS.ffErr=cmMissing(e)?'Diese Funktion ist auf dem Server noch nicht eingerichtet (schema.sql im SQL Editor ausführen).':cmErrText(e)}}
const ffRegel=id=>{const t=FFJ&&typeof FFT!=='undefined'?FFT.thema(FFJ,id):'';return t||id};
const ffBadge=n=>n?' <span class="ffcnt" aria-label="'+n+' ungelesen">'+(n>99?'99+':n)+'</span>':'';
function ffAdmHtml(){const L=CMS.ff;
 let h='<p class="ffsw"><button class="pssw" role="switch" aria-checked="'+!!CMS.ffDone+'" onclick="ffAdmDone()"><span>Erledigte zeigen</span><i aria-hidden="true"></i></button></p>';
 if(CMS.ffErr)return h+'<p class="cminfo">'+esc(CMS.ffErr)+'</p>';
 if(!L)return h+cmLoading;
 if(!L.length)return h+'<p class="mut cmempty">'+(CMS.ffDone?'Noch nichts erledigt.':'Keine offenen Meldungen.')+'</p>';
 return h+L.map(x=>'<div class="card cmad ffad" data-ffr="'+x.id+'"><p class="cmby"><span><b>'+esc(x.who||'Gast')+'</b> · '+esc((PAT[x.pattern]||{}).title||x.pattern||'')+'</span><span class="mut">'+
  esc(new Date(x.at).toLocaleString(LOC,{dateStyle:'short',timeStyle:'short'}))+'</span></p>'+
  '<p class="cmtitle ffans">„'+esc(x.answer)+'“</p>'+
  '<p class="mut">Erwartet: '+esc(ffRegel(x.rule))+' <span class="ffid">('+esc(x.rule)+')</span></p>'+
  '<p class="mut">Welle '+esc(x.chosen||'–')+' gewählt, gesucht '+esc(x.wave||'–')+' · '+esc(FFVD[x.verdict]||x.verdict)+'</p>'+
  '<p class="mut">Chart-ID #'+x.id+(x.code?' · <a href="?chart='+esc(x.code)+'" target="_blank" rel="noopener">Chart öffnen</a>':'')+'</p>'+
  '<div class="cmacts">'+(x.done?'<button onclick="ffAdmSet('+x.id+',false)">Wieder offen</button>':'<button class="p" onclick="ffAdmSet('+x.id+',true)">Erledigt</button>')+
  '<button onclick="ffAdmCopy('+x.id+')">Begriff übernehmen</button></div></div>').join('')}
function ffAdmDone(){CMS.ffDone=!CMS.ffDone;CMS.ff=null;cmRender();ffAdmLoad().then(cmRender)}
async function ffAdmSet(id,done){try{CMS.ffOpen=await cmRpc('admin_ff_done',{p_id:id,p_done:done});CMS.ff=(CMS.ff||[]).filter(x=>x.id!==id);cmRender();toast(done?'Erledigt':'Wieder offen')}
 catch(e){toast(cmErrText(e))}}
function ffAdmCopy(id){const x=(CMS.ff||[]).find(q=>q.id===id);if(!x)return;
 const t='„'+x.answer+'“ – erwartet '+x.rule+' ('+ffRegel(x.rule)+'), '+((PAT[x.pattern]||{}).title||x.pattern)+', Welle '+(x.chosen||'–')+' gewählt, gesucht '+(x.wave||'–');
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Kopiert'),()=>{window.prompt('Zum Kopieren markieren:',t)})}
function fehlerTexte(){
 $('#menu').hidden=false;window.scrollTo(0,0);const a=ffLogGet().slice().reverse(),ent={offen:'ohne Entscheidung',meinte:'„Das meinte ich“',daneben:'„Lag daneben“'};
 $('#view').innerHTML='<div class="card"><h2>Nicht erkannte Antworten</h2><p class="mut">„Fehler finden“ Schwer, nur auf diesem Gerät gespeichert ('+a.length+'). Zum Ergänzen der Begriffe in fehler-schluesselwoerter.json nach dem Thema suchen.</p>'+
  (a.length?a.map(x=>'<div class="ffitem"><p class="mut">'+esc(new Date(x.d).toLocaleString(LOC,{dateStyle:'short',timeStyle:'short'}))+' · '+esc(x.m||'')+' · Welle '+esc(x.w||'')+' · '+(ent[x.e]||'')+'</p><p><b>„'+esc(x.t||'')+'“</b></p><p class="mut">Gesucht: '+esc(x.th||'')+'</p></div>').join(''):'<p>Noch keine.</p>')+
  '<p><button class="p" id="ffcp" '+(a.length?'':'disabled')+'>Als Text kopieren</button><button id="ffcl" '+(a.length?'':'disabled')+'>Liste leeren</button><button onclick="home()">Zurück</button></p><p class="mut" id="ffmsg"></p></div>'+
  (typeof CM_ON!=='undefined'&&CM_ON?'<div class="card"><h2>Gemeldet: „Wertung falsch?“</h2><p class="mut">Die Meldungen aller Spieler stehen jetzt in der Community unter Moderation → Wertungen (nur für den Admin).</p><button onclick="community({adm:\'ff\'})">Gemeldete Wertungen öffnen</button></div>':'');
 $('#ffcp').onclick=()=>{const t=JSON.stringify(ffLogGet(),null,1);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('#ffmsg').textContent='Kopiert.',()=>{$('#ffmsg').innerHTML='<textarea rows="6" style="width:100%">'+esc(t)+'</textarea>'})};
 $('#ffcl').onclick=function(){if(!this.dataset.ok){this.dataset.ok=1;this.textContent='Wirklich leeren?';return}ffLogSet([]);fehlerTexte()};
}
addEventListener('hashchange',()=>{if(location.hash==='#fehlertexte')fehlerTexte()});
document.addEventListener('keydown',e=>{if(e.code==='KeyF'&&e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();fehlerTexte()}});
// Runde von „Fehler finden“ erzeugen (09.12.2026, Lenny, aus findSub herausgelöst für den EW-Marathon: Browser und Edge Function erzeugen
// dieselbe Runde mit derselben Funktion). Rückgabe: P, SR (alle möglichen Regeln), all (Regeln je Welle), o (gewollter Verstoß), R, id, wv, inv.
let FFPRE=null; // vorgegebene Runde für den nächsten Aufruf von findSub (EW-Marathon, 09.12.2026)
// EW-Marathon (09.12.2026, Lenny): {send(a) → Promise mit dem Urteil des Servers}. Dann wertet der Server; nicht erkannt zeigt keine Lösung,
// nur „Nicht erkannt“ und „Das meinte ich“, danach drei Regeln; erst nach der Auswahl die Lösung (js/marathon/marathon.js, ewmFind/ewmFindEnd).
let FFMT=null;
// Regeltext zu Subwellen in der Richtung IHRER Welle (02.01.2027, Lenny, Großtest): Die Impulsregeln sind für steigende Wellen geschrieben, Zigzag und
// Flat aber für fallende Kurse. Vorher stand bei fallender Welle C „Welle 2 unter dem Start von Welle 1“, obwohl (ii) darüber lag.
function ffMt(P,R,id,w,s){const k=P.waves.indexOf(w)+1;if(!/^s:IMP-/.test(id)||k<1)return mt(s);const fl=FLIP;FLIP=R.pr[R.mp[k]]<R.pr[R.mp[k-1]];try{return mt(s)}finally{FLIP=fl}}
function ffGen(key,want){
 const P=PAT[key],IM=PAT.imp,sub5=['IMP-1','IMP-2','IMP-3'],imp=key==='imp';
 const SR={}; // alle möglichen Regeln: Hauptebene unter der Regel-ID, Teilstruktur mit Präfix „s:“
 P.viol.forEach(id=>SR[id]=P.rules[id]);
 if(key==='imp'){ // Alternation und Dreieck in Welle 2 (nur Impuls)
  SR['W4-3']={where:'Regelwerk, Abschnitt Welle 4',name:'Welle 2 und Welle 4 bilden dasselbe Korrekturmuster aus',hint:'Vergleiche die Muster, die an Welle 2 und Welle 4 stehen.',ex:'Alternation: Welle 4 muss ein anderes Korrekturmuster ausbilden als Welle 2 derselben Wellenebene.'};
  SR['DRE-1']={page:50,name:'Dreieck in Welle 2',hint:'Schau, welches Muster an Welle 2 steht. Gibt es ein Muster, das dort nie vorkommt?',ex:'Dreiecke treten niemals in Welle 2, C und W auf.'};}
 sub5.forEach(id=>SR['s:'+id]={...IM.rules[id],name:'Subwellen: '+IM.rules[id].name});
 Object.assign(SR,{
  's:IMP-4':{page:38,name:'Eine Impulswelle (1, 3 oder 5) ist nicht fünfteilig',hint:'Zähle die Subwellen der Wellen 1, 3 und 5.',ex:'Welle 1, 3 und 5 verlaufen in Trendrichtung und sind impulsiv (5-teilig).'},
  's:ZZ-1':{page:42,name:'Welle A oder C ist nicht fünfteilig',hint:'Zähle die Subwellen von A und C.',ex:'Die Wellen A und C werden impulsiv fünfteilig gebildet.'},
  's:ZZ-2':{page:42,name:'Welle B ist nicht dreiteilig',hint:'Zähle die Subwellen von Welle B.',ex:'Welle B besteht aus 3 Subwellen.'},
  's:FL-A':{page:46,name:'Welle A ist nicht dreiteilig',hint:'Zähle die Subwellen von Welle A.',ex:'Bei jeder Flat ist Welle A dreiteilig.'},
  's:WB-2':{where:'Regelwerk, Abschnitt Welle B',name:'Welle B ist nicht dreiteilig',hint:'Zähle die Subwellen von Welle B.',ex:'In Flats ist Welle B dreiteilig korrektiv.'},
  's:DRE-4':{page:50,name:'Eine Dreieckswelle ist nicht dreiteilig',hint:'Zähle die Subwellen jeder Welle des Dreiecks.',ex:'Ein Dreieck hat 5 Wellen (A-B-C-D-E), die jeweils dreiteilig ausgebildet werden.'},
  's:DL-2':{where:'Regelwerk, Abschnitt Diagonale',name:'Teilstruktur passt nicht zu 5-3-5-3-5 oder 3-3-3-3-3',hint:'Zähle die Subwellen aller fünf Wellen und vergleiche sie mit den erlaubten Mustern.',ex:'Die Leading Diagonale ist fünfteilig und bildet ein 5-3-5-3-5- oder ein 3-3-3-3-3-Muster.'},
  's:DB-2':{where:'Regelwerk, Abschnitt Diagonale',name:'Eine Welle der Diagonale ist nicht dreiteilig',hint:'Zähle die Subwellen aller fünf Wellen.',ex:'Die Beendende Diagonale bildet ein 3-3-3-3-3-Muster.'},
  's:DE-2':{where:'Regelwerk, Abschnitt Diagonale',name:'Eine Welle der Diagonale ist nicht dreiteilig',hint:'Zähle die Subwellen aller fünf Wellen.',ex:'Bei der Expandierenden Diagonale muss stets ein 3-3-3-3-3-Muster vorliegen.'},
  's:WC-2':{where:'Regelwerk, Abschnitt Welle C',name:'Welle C ist nicht fünfteilig',hint:'Zähle die Subwellen von Welle C.',ex:'In Flats ist Welle C ein klassischer Fünfteiler (oder eine Ending Diagonale).'}});
 // Optionen: {id, wave, plan}; plan = Umbau der Teilstruktur einer Welle (nur bei Subwellen-Fehlern)
 const opts=[],dyn=id=>key==='trk'||key==='tre'||id==='DE-3'; // bei diesen Regeln hängt die fehlerhafte Welle von der Runde ab
 const mainOpts=P.viol.map(id=>({id,wave:dyn(id)?'*':P.rules[id].wave,main:true}));
 if(key==='imp')mainOpts.push({id:'W4-3',wave:'4',alt:['2','4'],main:true},{id:'DRE-1',wave:'2',main:true});
 // Überlappung (IMP-3) ist nur dort ein Fehler, wo keine Diagonale möglich ist: Impuls Welle 3 (W3-1), Zigzag-A (ZZ-1). In Welle 1, 5 und C kann es eine Diagonale sein.
 const ok5=(id,k)=>id!=='IMP-3'||(imp&&k===3)||(key==='zig'&&k===1);
 const add=(id,k,plan)=>opts.push({id,wave:P.waves[k-1],k,plan});
 if(imp){for(const k of [1,3,5]){add('s:IMP-4',k,{parts:3});sub5.filter(id=>ok5(id,k)).forEach(id=>add('s:'+id,k,{parts:5,viol:id}))}}
 else if(key==='zig'){for(const k of [1,3]){add('s:ZZ-1',k,{parts:3});sub5.filter(id=>ok5(id,k)).forEach(id=>add('s:'+id,k,{parts:5,viol:id}))}add('s:ZZ-2',2,{parts:5})}
 else if(key==='fr'||key==='fe'||key==='fru'){add('s:FL-A',1,{parts:5});add('s:WB-2',2,{parts:5});add('s:WC-2',3,{parts:3});sub5.filter(id=>ok5(id,3)).forEach(id=>add('s:'+id,3,{parts:5,viol:id}))}
 else if(key==='trk'||key==='tre'){for(let k=1;k<=5;k++)add('s:DRE-4',k,{parts:5})} // jede Dreieckswelle ist dreiteilig
 else if(key==='dl'){for(let k=1;k<=5;k++)add('s:DL-2',k,{parts:k%2?3:5})} // 5-3-5-3-5 oder 3-3-3-3-3: eine abweichende Welle bricht das Muster
 else if(key==='db')for(let k=1;k<=5;k++)add('s:DB-2',k,{parts:5})
 else if(key==='de')for(let k=1;k<=5;k++)add('s:DE-2',k,{parts:5})
 // dz und tz: nur Hauptebene (Dehnung von X, Dreieck in W); die Muster der Teile stehen im Chart
 mainOpts.slice().forEach(x=>(FFPS[x.id]||[]).forEach(p=>{if(P.waves.includes(p)&&x.id!=='W4-3')mainOpts.push({...x,wave:p,partner:true})})); // Regelauswahl auch bei der Partnerwelle
 const all=mainOpts.concat(opts).concat(key==='imp'?[{id:'W4-3',wave:'2'}]:[]),pickFrom=a=>a[Math.floor(Math.random()*a.length)];
 // Genau ein Verstoß (15.11.2026, Lenny): die ganze Runde (Haupt- und Subwellen) prüfen, bei weiteren Verstößen neu erzeugen
 let o,R,tries=0;const mainO=mainOpts.filter(x=>!x.partner),wantO=want?mainO.concat(opts).filter(x=>x.id===want):[];
 for(;tries<4000;tries++){if(tries%200===0)o=wantO.length?pickFrom(wantO):(!opts.length||Math.random()<.4)?pickFrom(mainO):pickFrom(opts);
  R=o.main?makeSubRound(P,{},o.id,true):makeSubRound(P,{[o.k]:o.plan},null,true);if(findOk(P,R,o))break}
 const id=o.id,wv=o.main?(R.vwave||o.wave):o.wave,inv=ffInv(P,R,o,wv);
 return{P,SR,all,o,R,id,wv,inv,tries,key}}
// Freitext in „Fehler finden“ Schwer prüfen, ohne Oberfläche (09.12.2026, Lenny; EW-Marathon: Browser und Server prüfen gleich).
// G = Runde aus ffGen, w = gewählte Welle, txt = Antwort. wOk = beteiligte Welle, ok = Regel erkannt, recog = beides.
// Richtung der Bezugswelle: Hauptebene = erste Welle des Musters, Subwellen = die Welle, in der sie liegen.
function ffHardOk(G,w,txt){const {o,R,id,wv,inv}=G,k0=o.main?1:o.k,dir=R.pr[R.mp[k0]]>R.pr[R.mp[k0-1]]?'auf':'ab',wOk=inv.includes(w);
 const ok=!!(FFJ&&typeof txt==='string'&&txt.trim()&&FFT.check(FFJ,id,txt.trim().slice(0,280),{welle:wv,partner:inv.slice(1),bezug:FFPS[id]||[],gewaehlt:w,dir,waves:G.P.waves}).ok);return{wOk,ok,recog:wOk&&ok}}
function findSub(key,lvl,want){ // want: gewünschte Regel-ID („Gezielt üben“ im Lernstand, 05.12.2026), sonst zufällig
 const hard=(lvl||FLV())==='schwer';
 if(hard&&!FFJ){$('#view').innerHTML='<p class="kick">Fehler finden · Schwer</p><p class="mut">Lädt …</p>';
  return ffLoad().then(ok=>ok?findSub(key,'schwer',want):($('#view').innerHTML='<div class="card"><p class="bad">Die Begriffsliste für „Schwer“ konnte nicht geladen werden.</p><p>Prüfe die Internetverbindung oder spiele „Leicht“.</p><p><button class="p" id="ffl">Leicht spielen</button><button onclick="home()">Zurück</button></p></div>',$('#ffl').onclick=()=>findSub(key,'leicht')))}
 fbRound(hard?'find-schwer':'find',want?{k:key,l:hard?'schwer':'leicht',w:want}:{k:key,l:hard?'schwer':'leicht'}); // Startwert der Runde (Feedback, 30.11.2026)
 const G=FFPRE||ffGen(key,want);FFPRE=null;const MT=FFMT; // MT: EW-Marathon
 const {P,SR,all,o,R,tries}=G; // FFPRE: vorgegebene Runde (EW-Marathon)
 const id=o.id,m={w:null,r:null},wv=G.wv,inv=G.inv; // inv: alle beteiligten Wellen, jede zählt als richtig
 // Lernstand (05.12.2026): gefunden = richtig, übersehen (falsch, „Ich weiß nicht“, „Lag daneben“) = falsch mit der gesuchten Regel; „Das meinte ich“ = mit Tipps
 const lsF=r=>lsRec({id:m.ls||(m.ls=lsId()),p:P.key,r,x:r==='e'?null:[id],n:PAT[key].rules[id]?null:{[id]:ffMt(P,R,id,wv,SR[id].name)},w:r==='e'?null:wv,c:r==='e'?null:lsMini(R.pr,R.mp,P.labels),fin:r!=='?'});
 // Beschriftung: alle Hauptpunkte (weiter außen) und alle Subpunkte jeder Welle, einschließlich des letzten ((v) bzw. (c)); Subwellen in Größe 4 der Schreibweise (seit 27.11.2026)
 // Musternamen („2 Running Flat“, „W Zigzag“) erst nach dem Auswerten (07.12.2026, Lenny: sie verrieten z. B. die Alternation); vorher nur die Ziffer bzw. der Buchstabe.
 // mk: kleiner Punkt genau auf jedem Wendepunkt, verschobene Labels mit feiner Linie zum Punkt (drawS)
 const pts=fb=>{const a=R.mp.map((i,q)=>{const l=fb&&!m.mtHide&&R.lab?labTx(R.lab[q]):P.labels[q],o={i,l,far:true,mk:true};if(!fb&&q&&P.waves.includes(P.labels[q])){o.pk=P.labels[q];o.pon=m.w===o.pk}return o});
  Object.keys(R.spAll).forEach(q=>{const t=R.spAll[q],lab=t.length===5?(R.tri[q]?['(a)','(b)','(c)','(d)','(e)']:['(i)','(ii)','(iii)','(iv)','(v)']):R.wxy[q]?['(w)','(x)','(y)']:['(a)','(b)','(c)'];t.forEach((i,j)=>a.push({i,l:lab[j],sub:true,mk:true}))});return a};
 const kon=ffKonkret(P,R,o,id,wv),konH=kon?'<span class="ffkon"><b>Im Chart:</b> '+esc(kon)+'</span>':''; // konkreter Fehler (07.12.2026)
 const solution=()=>konH+'Gesucht war: Welle '+inv.join(' oder ')+', Regel „'+ffMt(P,R,id,wv,SR[id].name)+'“'+tagIn({rules:SR},id,' (',')')+'. '+ffMt(P,R,id,wv,SR[id].ex)+whyLink(id,{Q:P});
 const FX={}; // aufgefüllte Regelauswahl je Welle
 const render=fb=>{
  let rl=m.w?[...new Set(all.filter(x=>x.wave===m.w||x.wave==='*').map(x=>x.id))]:[];
  if(m.w&&rl.length<3)rl=FX[m.w]||(FX[m.w]=shuffle(rl.concat(shuffle([...new Set(all.map(x=>x.id))].filter(x=>!rl.includes(x))).slice(0,3-rl.length))));
  $('#view').classList.remove('fft-typing');
  // Schritte (15.12.2026, Lenny, Vorlage „Fehler finden · Schritt-Button“): 1 Welle, 2 Text bzw. Regel; der aktuelle Kasten blau umrandet, der Hauptknopf
  // zeigt immer den nächsten Schritt („Welle wählen ↓“, „Fehler beschreiben ↓“/„Regel wählen ↓“, „Auswerten“). Nach dem Auswerten keine Schritt-Leiste mehr.
  const stp=fb?0:!m.w?1:2,lq=m.w?P.labels.indexOf(m.w):-1,hl=!fb&&lq>0?[R.mp[lq-1],R.mp[lq]]:null,ph=innerWidth<=600;
  const cw=m.cw||Math.max(200,Math.min(($('#view').clientWidth||innerWidth)-2,ph?innerWidth:820)); // m.cw: gemessene Breite (Kreise genau 22 px)
  const box=(n,cls,head,body)=>'<div class="card ffs '+cls+(stp===n?' now':'')+(n===2&&!m.w&&!fb?' off':'')+'"'+(stp===n?stepAt(m,'b'+n):'')+'><p class="ffsh"><span class="ffn">'+n+' ·</span> '+head+'</p>'+body+'</div>';
  const w1=box(1,'ffw','<b>Welche Welle?</b>','<div class="ffwb">'+P.waves.map(w=>'<button data-w="'+w+'" class="'+(m.w===w?'on':'')+'" '+(fb?'disabled':'')+' aria-pressed="'+(m.w===w)+'"><span class="ffwl">Welle </span>'+w+'</button>').join('')+'</div>');
  const w2=hard?box(2,'ffw2','<label for="fft"><b>Was ist falsch?</b> <span class="mut">(1–2 Sätze)</span></label>','<textarea id="fft" class="ffta" rows="2" maxlength="280" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" placeholder="Beschreibe den Regelverstoß in eigenen Worten" '+(fb||!m.w?'disabled':'')+'>'+esc(m.txt||'')+'</textarea>'+(fb||!m.w?'':'<div class="fftb"><button class="p fftgo" id="fftgo" type="button">Auswerten</button><button class="fftdk" id="dk2" type="button">'+(MT?'Überspringen':'Ich weiß nicht')+'</button></div>'))
   :box(2,'ffw2','<b>Welche Regel?</b>'+(m.w?' <span class="mut">'+t('(Regeln zu Welle {0} und ihren Subwellen)',m.w)+'</span>':''),m.w?'<div class="ffrb">'+(rl.length?rl.map(x=>'<button data-r="'+x+'" class="'+(m.r===x?'on':'')+'" '+(fb?'disabled':'')+'>'+ffMt(P,R,x,m.w,SR[x].name)+'</button>').join(''):'<span class="mut">Zu dieser Welle gibt es in diesem Muster keinen Regelverstoß.</span>')+'</div>':'<p class="mut ffpre">Klicke zuerst die Welle an, in der du den Fehler vermutest. Danach siehst du die Regeln zur Auswahl.</p>');
  $('#view').innerHTML='<p class="kick">'+(hard?'Fehler finden · Schwer':'Fehler finden · Leicht')+'</p>'+ffChip(P)+'<p class="task fftask">'+FFTASK(hard)+'</p><div class="chart ffc">'+drawS(R,pts(fb),null,null,{H:ph?(LSU?250:280):0,cw,hl})+
   '</div>'+w1+w2+
   (fb?'<div class="dock"></div>':'<div class="dock"><button class="p" id="go"></button><button id="dk">'+(MT?'Überspringen':'Ich weiß nicht')+'</button></div>')+'<div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
  {const sv=$('#view .chart svg'),rw=sv&&sv.getBoundingClientRect().width;if(rw&&Math.abs(rw-cw)>3&&!m.cw){m.cw=rw;return render(fb)}}
  if(fb)return;
  const pickW=w=>{m.w=w;if(!all.some(x=>(x.wave===m.w||x.wave==='*')&&x.id===m.r))m.r=null;render()};
  document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>pickW(b.dataset.w));
  $('#view .chart').onclick=e=>{const g=e.target.closest&&e.target.closest('[data-fw]');if(g)pickW(g.dataset.fw)}; // Tipp aufs Label im Chart (15.12.2026)
  document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{m.r=b.dataset.r;render()});
  // Hauptknopf = nächster Schritt; Pfeil ↓ holt den Kasten ins Bild (Schwer: Fokus ins Textfeld)
  const go=$('#go'),toBox=sel=>stepGo(sel); // zentrale Hilfe (17.12.2026)
  const goUpd=()=>{const c=canGo();go.textContent=t(c?'Auswerten':!m.w?'Welle wählen ↓':hard?'Fehler beschreiben ↓':'Regel wählen ↓');go.dataset.step=c?'go':!m.w?'w':'2';
   const b2=$('#view .ffw2');if(b2){b2.classList.toggle('now',!!m.w&&!c);$('#view .ffw').classList.toggle('now',!m.w)}};goUpd();
  const step=()=>{if(!m.w)return toBox('.ffw');if(hard){const ta=$('#fft');toBox('.ffw2');ta.focus({preventScroll:true});return}toBox('.ffw2')};
  $('#dk').onclick=()=>{if(MT){$('#dk').disabled=true;return MT.send({skip:true}).then(()=>{lsF('f');render('<p class="bad">'+t('Übersprungen · 0 Punkte')+'</p><p class="mut ewmauto">'+t('Gleich geht es weiter.')+'</p>'+mtWhy(true));ewmFindEnd('',EWMAUTO)},()=>{$('#dk').disabled=false;toast(esc(t('Keine Verbindung. Prüfe dein Internet und versuche es erneut.')))})}
   pathMark('find');lsF('f');render('<p class="mut">Kein Problem, hier die Auflösung (keine Punkte, deine Serie bleibt).</p><p>'+(hard?hsol():solution())+'</p><button class="p" id="nxt">Nächster Chart</button>');$('#nxt').onclick=()=>tutNext(()=>findSub(key,lvl));};
  if(hard){const ta=$('#fft');if(!m.w){go.onclick=step;return}
   const upd=()=>{m.txt=ta.value;goUpd();const g=$('#fftgo');if(g)g.disabled=!canGo()};upd();
   ta.oninput=upd;ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(canGo())goHard()}};
   if(matchMedia('(pointer:coarse)').matches){ta.onfocus=()=>ffTyping(true);ta.onblur=()=>setTimeout(()=>{if(document.activeElement!==ta)ffTyping(false)},150)}
   $('#fftgo').onpointerdown=e=>e.preventDefault(); // Tastatur bleibt offen, bis ausgewertet ist
   $('#dk2').onclick=()=>{ta.blur();$('#dk').click()}; // „Überspringen“ auch beim Tippen (18.12.2026, Lenny)
   $('#fftgo').onclick=()=>{if(canGo())goHard()};go.onclick=()=>canGo()?goHard():step();return}
  go.onclick=()=>{if(!canGo())return step();pathMark('find');const wOk=inv.includes(m.w),rOk=m.r===id,ok=wOk&&rOk;
   if(ok){st.streak++;st.pts+=10;exSolved(P.key,0)}else st.streak=0;stats();lsF(ok?'e':'f');
   render('<p class="'+(ok?'ok':'bad')+'">'+(ok?'Richtig! +10 Punkte':wOk?'Die Welle stimmt, die Regel nicht.':rOk?'Die Regel stimmt, die Welle nicht.':'Leider daneben.')+'</p><p>'+solution()+'</p><button class="p" id="nxt">Nächster Chart</button>');
   $('#nxt').onclick=()=>tutNext(()=>findSub(key,lvl));};
 };
 // Schwer: Freitext prüfen. Richtung der Bezugswelle: Hauptebene = erste Welle des Musters, Subwellen = die Welle, in der sie liegen.
 function canGo(){return hard?!!(m.w&&(m.txt||'').trim().length>=3):!!(m.w&&m.r)}
 const einf=()=>(hard&&FFT.einfach(FFJ,id,LANG))||tx(ffMt(P,R,id,wv,SR[id].ex)),wtxt=()=>inv.join(' oder ');
 // „Anders gesagt“ (15.11.2026): derselbe Verstoß aus dem Blickwinkel der anderen beteiligten Welle
 const anders=()=>{if(inv.length<2)return'';const h=m.w===wv,t=FFT.anders(FFJ,id,h?'haupt':'partner',LANG);
  return t?'<p class="mut">Anders gesagt: '+esc(t.split('{welle}').join(wv).split('{partner}').join(h?inv.slice(1).join(LANG==='en'?' or ':' bzw. '):m.w))+'</p>':''};
 const hsol=()=>konH+'Gesucht war Welle '+wtxt()+'. <b>'+esc(einf())+'</b>'+tagIn({rules:SR},id,' <span class="mut">(',')</span>')+whyLink(id,{Q:P})+'';
 // EW-Marathon (28.12.2026, Lenny): Lösung nur in der „Kurzen Erklärung“: 1. was im Chart passiert, 2. die Regel in einfachen Worten; ohne Fundstelle, ohne „Anders gesagt“
 const mtWhy=open=>ewmWhy('<p>'+(kon?'<b>'+t('Im Chart:')+'</b> '+esc(kon):t('Gesucht war Welle {0}.',tx(wtxt())))+'</p><p>'+t('Die Regel in einfachen Worten:')+' <b>'+esc(einf())+'</b></p>',open);
 function goHard(){
  const txt=(m.txt||'').trim();if(!txt||!m.w)return;pathMark('find');if(document.activeElement)document.activeElement.blur();
  const {wOk,ok}=ffHardOk(G,m.w,txt),you='<p class="mut">Deine Antwort: „'+esc(txt)+'“</p>',nx='<button class="p" id="nxt">Nächster Chart</button>';
  // vd = Wertung der App (für „Wertung falsch?“): ok, welle, meinte, daneben
  if(MT)return ffMarathon(txt);
  const done=(h,vd)=>{render(h+ffRepHtml());$('#nxt').onclick=()=>tutNext(()=>findSub(key,lvl));ffRepBind({rule:id,wave:wv,chosen:m.w,verdict:vd,answer:txt,pattern:P.key})};
  if(!wOk){st.streak=0;stats();lsF('f');return done('<p class="bad">'+(ok?'Die Regel stimmt, die Welle nicht.':'Leider daneben.')+'</p>'+you+'<p>'+hsol()+'</p>'+nx,'welle')}
  if(ok){st.streak++;st.pts+=10;stats();exSolved(P.key,0);lsF('e');return done('<p class="ok">Richtig erkannt! +10 Punkte</p>'+you+konH+'<p>Die Regel in einfachen Worten: <b>'+esc(einf())+'</b>'+tagIn({rules:SR},id,' <span class="mut">(',')</span>')+whyLink(id,{Q:P})+'</p>'+anders()+nx,'ok')}
  // nicht sicher zugeordnet: richtige Regel zeigen, der Spieler entscheidet selbst; die Antwort wird für die Begriffslisten gemerkt
  const log=ffLogGet(),e={d:new Date().toISOString(),m:P.title,w:m.w,id,th:FFT.thema(FFJ,id)||SR[id].name,t:txt,e:'offen'};log.push(e);ffLogSet(log);
  const mark=v=>{const a=ffLogGet(),x=a.find(q=>q.d===e.d&&q.t===e.t);if(x){x.e=v;ffLogSet(a)}};
  const ask='<p class="bad">Das konnte ich nicht sicher zuordnen.</p>'+you+konH+'<p>Gesucht war in Welle '+wtxt()+': <b>'+esc(einf())+'</b>'+tagIn({rules:SR},id,' <span class="mut">(',')</span>')+whyLink(id,{Q:P})+'</p>';
  lsRec({id:m.ls||(m.ls=lsId()),p:P.key,r:'f',x:[id],n:PAT[key].rules[id]?null:{[id]:ffMt(P,R,id,wv,SR[id].name)},w:wv,c:lsMini(R.pr,R.mp,P.labels)}); // vorläufig falsch, bis der Spieler entscheidet
  render(ask+'<p>Hast du das gemeint?</p><p class="ffb"><button class="p" id="ffy">Das meinte ich</button><button id="ffn">Lag daneben</button></p>');
  // „Das meinte ich“ (seit 07.12.2026, Lenny): richtig mit Hilfe wie ein Lösen mit Tipps: Serie läuft weiter, zählt für die Ränge (ohne Tipp nicht),
  // im Lernstand „mit Tipps“ ohne Regel, Welle und Fehler-Chart (xs, nc), also nie bei „Häufigste Fehler“ oder „Gezielt üben“
  $('#ffy').onclick=()=>{mark('meinte');st.streak++;st.pts+=5;stats();exSolved(P.key,1);lsRec({id:m.ls,p:P.key,r:'t',xs:true,nc:true,fin:true});done(ask+'<p class="ok">Richtig mit Hilfe: +5 Punkte, deine Serie läuft weiter</p>'+nx,'meinte')};
  $('#ffn').onclick=()=>{mark('daneben');st.streak=0;stats();lsF('f');done(ask+'<p class="mut">Keine Punkte. Schau dir die Regel oben noch einmal an.</p>'+nx,'daneben')};
 }
 // EW-Marathon: der Server entscheidet (gleiche Prüfung ffHardOk). Erkannt: Punkte und Lösung. Nicht erkannt: keine Lösung, kein „Im Chart“, kein
 // „Gesucht war“, nur „Nicht erkannt“ und „Das meinte ich“; danach drei Regeln (richtige + zwei falsche); erst nach der Auswahl die Lösung.
 // Seit 11.12.2026 (Lenny) heißt der Knopf im Marathon „Falsch erkannt“ (ohne gezeigte Lösung ergibt „Das meinte ich“ keinen Sinn); außerhalb bleibt „Das meinte ich“.
 function ffMarathon(txt){const you='<p class="mut">'+t('Deine Antwort: „{0}“',esc(txt))+'</p>';
  const busy=b=>{document.querySelectorAll('#go,#fftgo,#dk,#ffy,#ffn,[data-pk]').forEach(x=>x.disabled=b)};busy(true);
  const net=()=>{busy(false);toast(esc(t('Keine Verbindung. Prüfe dein Internet und versuche es erneut.')))};
  MT.send({w:m.w,txt}).then(v=>{
   if(v.ok){lsF('e');render('<p class="ok">'+t('Richtig erkannt!')+'</p>'+you+mtWhy(false));return ewmFindEnd('')}
   m.mtHide=true; // Musternamen an den Wellen erst nach der Auswahl (sie verraten sonst die Lösung)
   render('<p class="bad">'+t('Nicht erkannt')+'</p>'+you+'<p class="ffb"><button class="p" id="ffy">'+t('Falsch erkannt')+'</button><button id="ffn">'+t('Lag daneben')+'</button></p>');
   // „Lag daneben“ wie im normalen Modus (seit 09.12.2026 abends): 0 Punkte, gleich die Lösung
   $('#ffn').onclick=()=>{busy(true);$('#ffn').disabled=true;MT.send({skip:true}).then(()=>{lsF('f');m.mtHide=false;render('<p class="bad">'+t('Nicht erkannt')+'</p>'+you+'<p class="mut">'+t('Keine Punkte. Schau dir die Regel noch einmal an.')+'</p>'+mtWhy(true));ewmFindEnd('')},()=>{$('#ffn').disabled=false;net()})};
   $('#ffy').onclick=()=>{const opts=(v.opts||[]).filter(x=>SR[x]);
    render('<p class="bad">'+t('Nicht erkannt')+'</p>'+you+'<p><b>'+t('Welche Regel meintest du?')+'</b></p><p class="ffopt">'+opts.map(x=>'<button data-pk="'+esc(x)+'">'+ffMt(P,R,x,m.w,SR[x].name)+'</button>').join('')+'</p>');
    document.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const pk=b.dataset.pk;busy(true);
     MT.send({pick:pk}).then(w=>{lsF(w.ok?'t':'f');m.mtHide=false;render('<p class="'+(w.ok?'ok':'bad')+'">'+(w.ok?t('Richtig mit Hilfe: halbe Punktzahl'):t('Leider falsch'))+'</p>'+you+
      '<p class="ffopt">'+opts.map(x=>'<button disabled class="'+(x===id?'qok':x===pk?'qbad':'')+'">'+ffMt(P,R,x,m.w,SR[x].name)+'</button>').join('')+'</p>'+mtWhy(!w.ok));ewmFindEnd('')},net)})};
  },net)}
 window.FFS={id,wv,inv,hard,P,R,o,tries};tutCtx(hard?'find-schwer':'find',()=>findSub(key,lvl)); // Testzugriff (tests/fehler-schwer-ui.js): gesuchte Regel und Welle der laufenden Runde
 fbReg({k:key,get:()=>({w:m.w,r:m.r}),set:a=>{m.w=a.w;m.r=a.r;render()},txt:()=>m.w?'Welle '+m.w+' gewählt'+(m.r?', Regel '+m.r:''):''}); // Feedback (30.11.2026): Freitext wird nicht mitgeschickt
 render();
}
