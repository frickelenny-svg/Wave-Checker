/* js/modi/blitz.js – Modus „Blitz“ (blitz, bzCard, blitzKap), Speicher waveChecker.blitz*.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Modus 7: „Blitz-Erkennen“ (schnelles Mustererkennen nach dem Vorbild von Perceptual-Learning-Trainings).
// 20 Charts je Runde, jeder nur kurz sichtbar, dann 4 Antworten. Anzeigedauer passt sich an: nach 3 richtigen in Folge
// 0,5 s kürzer (mind. 1,5 s), nach einer falschen 0,5 s länger (höchstens 5 s). Falsch erkannte Muster kommen 1–2 Mal wieder.
// Richtig ist auch jede Antwort, zu der der Chart regelkonform ist (misfit, wie in „Muster erkennen“).
const BZCONF=[['fr','fe'],['fe','fru'],['fr','fru'],['trk','tre'],['dl','db'],['db','tz'],['zig','dz']]; // Verwechslungspaare
const bzPartners=k=>BZCONF.filter(p=>p.includes(k)).map(p=>p[0]===k?p[1]:p[0]);
const BZKEY='waveChecker.blitz',BZN=20,BZPTS=5,BZFAST=3; // Speicher, Charts je Runde, Punkte je richtige, Extra unter 2 s
const bzLoad=()=>{try{return JSON.parse(localStorage.getItem(BZKEY))||{}}catch(_){return{}}}; // {best:{Runden-Art:{pts,acc,minDur}}}
const bzSave=o=>{try{localStorage.setItem(BZKEY,JSON.stringify(o))}catch(_){}};
// Falsch erkanntes Muster key (Chart i) kommt 1–2 Mal wieder (gemischt, nie zweimal dasselbe Muster direkt hintereinander). rnd = Zufall:
// im normalen Spiel Math.random, im EW-Marathon aus dem Wochen-Seed (der Server spielt den Durchgang damit nach, js/marathon/wertung.js mtBzPlay).
function bzAgain(q,forced,i,key,rnd,n){n=n||BZN;const free=j=>j>i+1&&j<n&&!forced.has(j)&&q[j-1]!==key&&q[j+1]!==key,d=[2,3,4,5,6,7].map(x=>i+x);
 for(let k=d.length-1;k>0;k--){const j=Math.floor(rnd()*(k+1));[d[k],d[j]]=[d[j],d[k]]}
 for(let n=1+(rnd()<.5?1:0);n>0;n--){const s=d.find(free);if(s!==undefined){q[s]=key;forced.add(s)}}}
// Uhr der Runde (27.12.2026, Lenny): Solange das Blatt „So geht's“ offen ist (js/ui/tutorial.js), steht sie still und der Chart ist verdeckt, damit niemand
// länger hinschauen kann. bzPause() gibt die Funktion zum Weiterlaufen zurück; bzNow ist die Zeit ohne Pausen (Antwortzeit).
let BZT=null,BZPZ=0;const bzNow=()=>performance.now()-BZPZ;
function bzWait(fn,ms){const T=BZT={ms};T.go=()=>{T.t0=performance.now();T.id=setTimeout(()=>{if(BZT===T)BZT=null;fn()},T.ms)};T.go()}
function bzPause(){const T=BZT,p0=performance.now(),b=$('#bz'),i=$('.bztime i');if(T){clearTimeout(T.id);T.ms=Math.max(0,T.ms-(p0-T.t0))}
 if(i){const w=getComputedStyle(i).width;i.style.transition='none';i.style.width=w}b.classList.add('bzp');
 return()=>{BZPZ+=performance.now()-p0;b.classList.remove('bzp');if(!T)return;if(i){void i.offsetWidth;i.style.transition='width '+T.ms/1000+'s linear';i.style.width='0%'}T.go()}}
let BZ=0; // Nummer der laufenden Runde: alte Zeitgeber erkennen daran, dass sie nicht mehr gelten
// opt: {id: Art der Runde (Bestleistung), name, keys: Muster, mt: EW-Marathon}
// EW-Marathon (seit 09.12.2026 abends, Lenny: „1 Runde“ = ein ganzer Durchgang wie im normalen Modus): opt.mt = {X (Runde aus mtGen), end(sels, html)}.
// Gleicher Ablauf und gleiche Zeitregeln; Charts, Antworten und Wiederholungen kommen aus dem Wochen-Seed (mtBzQ, mtBzChart), keine Punkte, Serie,
// Bestleistung oder Fortsetzen; am Ende schickt end die Antworten an den Server.
// Schwierigkeit (Lenny, 26.10.2026): Anzeigedauer am Start, kürzeste und längste Dauer, Rückmeldung in Sekunden (0 = bleibt, bis man „Weiter“ tippt).
const BZLV={leicht:{name:'Leicht',start:7,min:3,max:10,fb:0,txt:'Chart 7 Sekunden, die Lösung bleibt stehen, bis du weitertippst.'},
 mittel:{name:'Mittel',start:4,min:1.5,max:5,fb:1.2,txt:'Chart 4 Sekunden, wird schneller, wenn du gut bist.'},
 schwer:{name:'Schwer',start:2.5,min:1,max:3.5,fb:.8,txt:'Chart 2,5 Sekunden, bis hinunter zu 1 Sekunde.'}};
function blitz(opt,lvl,saved){const MT=opt&&opt.mt||null;
 if(typeof opt==='string')opt=opt==='easy'?{id:'einsteiger',name:'Einsteiger',keys:['imp','zig','fr','fe','fru']}:{id:'alle',name:'Alle Muster',keys:Object.keys(PAT).filter(k=>!PAT[k].noRecog)};
 const NB=MT?MT_CFG.blitzN:opt.n||BZN; // Charts je Durchgang: im EW-Marathon MT_CFG.blitzN (seit 11.12.2026 10, Lenny), kurze Runde opt.n (Einstieg, 20.12.2026), sonst BZN = 20
 if(!BZLV[lvl]){ // zuerst die Schwierigkeit wählen
  $('#view').innerHTML='<div class="card tutpre"><p class="kick">Blitz-Erkennen · '+esc(opt.name)+'</p><h2>Wie schwer?</h2>'+
   Object.entries(BZLV).map(([k,l])=>'<p><button class="p" data-lv="'+k+'">'+l.name+'</button> <span class="mut">'+l.txt+'</span></p>').join('')+'</div>';
  document.querySelectorAll('[data-lv]').forEach(b=>{b.onclick=()=>{if(opt.id==='einsteiger'||opt.id==='alle')tutSet('blitz',{o:opt.id==='alle'?'all':'easy',l:b.dataset.lv});blitz(opt,b.dataset.lv)};lockTap(b)});
  tutPre('blitz',()=>blitz(opt));window.scrollTo(0,0);return} // „So geht's“ in der Vorstufe (05.12.2026, Lenny)
 const LV=BZLV[lvl],bid=opt.id+(lvl==='mittel'?'':'-'+lvl); // Bestleistung je Stufe („Mittel“ behält die bisherigen Werte)
 const run=++BZ,pool=opt.keys,pick=a=>a[Math.floor(Math.random()*a.length)],q=saved?saved.q:[];
 if(MT)q.push(...mtBzQ(MT.X));else if(!saved)for(let i=0;i<NB;i++){let k;do k=pick(pool);while(pool.length>1&&k===q[i-1]);q.push(k)} // nie zweimal dasselbe direkt hintereinander
 const m=saved?{...saved.m,forced:new Set(saved.m.forced)}:{i:0,dur:LV.start,row:0,ok:0,pts:0,times:[],minDur:LV.start,conf:{},forced:new Set(),sels:[]};
 const alive=()=>run===BZ&&$('#bz');
 const head=()=>'<div id="bz"><div class="bzhead"><span class="kick">'+esc(opt.name)+' · '+LV.name+' · Chart '+(m.i+1)+'/'+NB+' · Anzeige '+String(m.dur).replace('.',',')+' s</span>'+(MT?'':'<button id="bzx">Abbrechen</button>')+'</div><div class="bar"><i style="width:'+(m.i/NB*100)+'%"></i></div>';
 const show=()=>{if(!MT)resSave({t:'blitz',opt,lvl,q,m:{...m,forced:[...m.forced]}});fbRound('blitz',{k:q[m.i],lv:lvl});const C=MT?mtBzChart(MT.X,m.i,q[m.i]):null,P=PAT[q[m.i]],R=C?C.R:makeRound(P,null);fbReg({k:P.key});
  if(!MT)tutCtx('blitz',()=>{const o=resLoad();o&&o.t==='blitz'?resume():blitz(opt,lvl)},{P});
  // Antworten: die richtige, mindestens ein Verwechslungspartner (falls es einen gibt), Rest aus der Runde, sonst aus allen Mustern
  const all=Object.keys(PAT).filter(k=>!PAT[k].noRecog),opts=[P.key],add=k=>{if(k&&!opts.includes(k))opts.push(k)};
  add(pick(bzPartners(P.key).length?bzPartners(P.key):[null]));
  shuffle(pool).forEach(k=>opts.length<4&&add(k));shuffle(all).forEach(k=>opts.length<4&&add(k));
  const ans=C?C.ans:shuffle(opts);
  $('#view').innerHTML=head()+'<div class="chart bzc">'+draw(R,[],false,null)+'</div><div class="bztime"><i style="transition:width '+m.dur+'s linear"></i></div></div>'+
   '<div class="bzans"'+stepAt(m,'c'+m.i)+'><p class="mut">Schau genau hin …</p></div>'; // Schritt-Fokus: Chart und Antworten zusammen im Bild (17.12.2026)
  if(!MT)$('#bzx').onclick=()=>{BZ++;resDrop();home()};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const t=$('.bztime i');if(t)t.style.width='0%'})); // Zeitbalken läuft ab
  bzWait(()=>{if(!alive())return;
   $('.bzc').innerHTML='<div class="bzq">?</div>';$('.bztime').style.visibility='hidden';
   $('.bzans').innerHTML=ans.map(k=>'<button class="p" data-bz="'+k+'">'+(MT?t(PAT[k].title):PAT[k].title)+'</button>').join('');
   stepFocus($('.bzans'));const t0=bzNow();
   document.querySelectorAll('[data-bz]').forEach(b=>b.onclick=()=>answer(P,R,b.dataset.bz,(bzNow()-t0)/1000));},m.dur*1000);
 };
 const answer=(P,R,sel,t)=>{if(!alive())return;
  const ok=sel===P.key||!misfit(PAT[sel],R),fast=ok&&t<2,gain=ok&&!MT?BZPTS+(fast?BZFAST:0):0;m.times.push(t);if(MT)m.sels.push(sel);
  lsRec({p:P.key,r:ok?'e':'f',g:ok?null:sel,c:ok?null:lsMini(R.pr,R.piv,P.labels),fin:true}); // Lernstand (05.12.2026): gewählt vs. richtig
  document.querySelectorAll('[data-bz]').forEach(b=>{b.disabled=true;if(b.dataset.bz===sel)b.classList.add(ok?'qok':'qbad');if(b.dataset.bz===P.key)b.classList.add('qok')});
  if(ok){m.ok++;m.pts+=gain;if(!MT){st.streak++;st.pts+=gain;stats();exSolved(P.key,0)} // zählt für die Ränge (nicht im EW-Marathon)
   if(++m.row>=3){m.row=0;m.dur=Math.max(LV.min,m.dur-.5)}
   $('.bzc').innerHTML='<div class="bzq ok">✓ Richtig'+(sel!==P.key?'<br><small>Alternativ passt auch: '+P.title+'</small>':'')+(MT?'':'<br><small>+'+gain+(fast?' <span>· schnell!</span>':'')+'</small>')+'</div>';}
  else{if(!MT){st.streak=0;stats()}m.row=0;m.dur=Math.min(LV.max,m.dur+.5);const c=P.key+'>'+sel;m.conf[c]=(m.conf[c]||{n:0,k:P.key});m.conf[c].n++;
   bzAgain(q,m.forced,m.i,P.key,MT?mtRng(MT.X.seed+' Wiederholung '+m.i):Math.random,NB); // falsch erkanntes Muster kommt 1–2 Mal wieder
   $('.bzc').innerHTML=draw(R,[],true,P.tri?R.piv:null)+'<div class="bzq bad bzover">✗ Richtig wäre: '+P.title+'</div>';}
  m.minDur=Math.min(m.minDur,m.dur);
  const next=()=>{if(!alive())return;if(++m.i<NB)show();else if(MT)mtEnd();else end()};
  if(LV.fb)bzWait(next,LV.fb*1000); // Rückmeldung kurz stehen lassen
  else{$('.bzans').insertAdjacentHTML('beforeend','<button class="p" id="bzn">Weiter</button>');$('#bzn').onclick=next;lockTap($('#bzn'));stepFocus($('#bzn'))} // Leicht: bleibt, bis man tippt
 };
 // Bestleistung: zuerst die Zahl der richtigen Antworten, bei gleicher Zahl entscheiden die Punkte (also das Tempo)
 const end=()=>{resDrop();pathMark('blitz');const o=bzLoad();o.best=o.best||{};const b=o.best[bid],acc=m.ok/NB,avg=m.times.reduce((a,c)=>a+c,0)/m.times.length,
   bOk=b?(b.ok!==undefined?b.ok:Math.round(b.acc*NB)):0,more=!b||m.ok>bOk,faster=b&&m.ok===bOk&&m.pts>b.pts,isBest=more||faster;
  const bestTxt=!b?'Deine erste Bestleistung in „'+esc(opt.name)+' · '+LV.name+'“.':more?'Neue Bestleistung: '+m.ok+' von '+NB+' richtig (vorher '+bOk+').':
   faster?'Neue Bestleistung: gleich viele richtig, aber schneller ('+m.pts+' statt '+b.pts+' Punkte).':'Bestleistung „'+esc(opt.name)+'“: '+bOk+' von '+NB+' richtig, '+b.pts+' Punkte.';
  if(isBest&&!opt.n){o.best[bid]={ok:m.ok,pts:m.pts,acc,minDur:m.minDur};bzSave(o);if(b)toast(bestTxt)}
  const kap=k=>(UEBEN.find(e=>e[1].includes(k))||[])[0],list=Object.entries(m.conf).sort((a,c)=>c[1].n-a[1].n);
  if(typeof einDone==='function'&&einDone({pts:m.pts}))return; // erste Runde nach der Einstufung: „Stark, erste Runde geschafft!“ (20.12.2026)
  $('#view').innerHTML='<div class="card"><h2>Blitz-Runde geschafft</h2><p class="'+(acc>=.8?'ok':'')+'">'+m.ok+' von '+NB+' richtig ('+Math.round(acc*100)+' %) · +'+m.pts+' Punkte</p>'+
   '<p>Durchschnittliche Antwortzeit: '+avg.toFixed(1).replace('.',',')+' s · Kürzeste Anzeigedauer: '+String(m.minDur).replace('.',',')+' s</p>'+
   '<p class="'+(isBest&&b?'ok':'mut')+'">'+bestTxt+'</p></div>'+
   (list.length?'<div class="card"><b>Verwechselt</b>'+list.map(([c,v])=>'<p>'+bzConf(c,v.n)+' '+(kap(v.k)?'<a href="#" class="qlink" data-kap="'+kap(v.k)+'">Kapitel lesen →</a>':'')+'</p>').join('')+'</div>':'')+
   '<p><button class="p" id="bzagain">Neue Runde</button><button onclick="home()">Hauptmenü</button></p>';
  document.querySelectorAll('[data-kap]').forEach(a=>a.onclick=e=>{e.preventDefault();learn(a.dataset.kap)});
  $('#bzagain').onclick=()=>blitz(opt,lvl);window.scrollTo(0,0);};
 // EW-Marathon: Zusammenfassung wie im normalen Modus (ohne Bestleistung und „Neue Runde“), dann schickt der Marathon die Antworten an den Server
 const mtEnd=()=>{const avg=m.times.reduce((a,c)=>a+c,0)/m.times.length,list=Object.entries(m.conf).sort((a,c)=>c[1].n-a[1].n);
  $('#view').innerHTML='<div id="bz"><div class="card"><h2>'+t('Blitz-Runde geschafft')+'</h2><p class="'+(m.ok/NB>=.8?'ok':'')+'">'+t('{0} von {1} richtig ({2} %)',m.ok,NB,Math.round(m.ok/NB*100))+'</p>'+
   '<p>'+t('Durchschnittliche Antwortzeit: {0} s · Kürzeste Anzeigedauer: {1} s',avg.toLocaleString(LOC,{maximumFractionDigits:1,minimumFractionDigits:1}),m.minDur.toLocaleString(LOC))+'</p></div>'+
   (list.length?'<div class="card"><b>'+t('Verwechselt')+'</b>'+list.map(([c,v])=>'<p>'+bzConf(c,v.n)+'</p>').join('')+'</div>':'')+'</div>';
  window.scrollTo(0,0);MT.end(m.sels.slice())};
 window.scrollTo(0,0);show();
}

// Zeile unter „Verwechselt“ aus dem Paar „imp>zz“ (31.12.2026, Lenny, Großtest: blieb auf Englisch deutsch). Angefangene Runden von vorher haben noch den Satz.
function bzConf(c,n){const [a,b]=c.split('>');return esc(PAT[a]&&PAT[b]?t('{0} → als {1} erkannt: {2}×',t(PAT[a].title),t(PAT[b].title),n):c+': '+n+'×')}

// Karte im Hauptmenü mit den Bestleistungen
function bzCard(){const b=bzLoad().best||{},t=k=>(b[k].ok!==undefined?b[k].ok:Math.round(b[k].acc*BZN))+'/'+BZN;
 return isl('bolt','Blitz-Erkennen','Muster in Sekunden erkennen.'+(b.einsteiger||b.alle?' Beste: '+[b.einsteiger?'Einsteiger '+t('einsteiger'):'',b.alle?'Alle '+t('alle'):''].filter(Boolean).join(', '):''),null,
  '<span class="sb"><button class="p" onclick="blitz(\'easy\')">Einsteiger</button><button class="p" onclick="blitz(\'all\')">Alle Muster</button></span>')}
// Blitz-Training aus einem Kapitel: Muster des Kapitels plus ihre Verwechslungspartner
function blitzKap(prefix){const e=UEBEN.find(x=>x[0]===prefix),keys=[...new Set(e[1].concat(...e[1].map(bzPartners)))];
 blitz({id:'kap-'+prefix,name:'Blitz-Training: '+e[1].map(k=>PAT[k].title).join(', ').replace(/ \(.*?\)/g,''),keys});}
