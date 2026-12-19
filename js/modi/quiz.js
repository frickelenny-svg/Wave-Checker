/* js/modi/quiz.js – Lern-Quiz zum Regelwerk (quiz/fragen.json): quizMenu, quizStart, quizAsk, quizEnd; Speicher waveChecker.quiz (QKEY).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- 7) Lern-Quiz zum Regelwerk (im Lernbereich). Fragen: quiz/fragen.json, Quelle ausschließlich die Lernversion.
// Runden mit 5 Fragen aus einer Kategorie oder gemischt. Pro Kategorie gespeichert: beantwortet, richtig, letzte 10
// Ergebnisse (Grundlage für spätere Ränge). Falsch beantwortete Fragen kommen bevorzugt wieder, bis sie zweimal richtig waren.
const QKEY='waveChecker.quiz',QPTS=5; // Punkte je richtiger Antwort (gleiches Punktekonto wie die Spielmodi)
let QZ=null,QZNOW=null; // geladene Fragen; QZNOW = gerade gestellte Frage (Testzugriff, 19.12.2026)
const qLoad=()=>{try{return JSON.parse(localStorage.getItem(QKEY))||{}}catch(_){return{}}}; // {cats:{Kategorie:{answered,correct,last:[1,0,…]}}, rep:{id:noch nötige richtige Antworten}, seen:{Kategorie:true}}
const qSave=o=>{try{localStorage.setItem(QKEY,JSON.stringify(o))}catch(_){};if(typeof fsSoon==='function')fsSoon()};
const QBEI={'Grundbegriffe & Fibonacci':'Bei den Grundbegriffen','Impuls':'Beim Impuls','Zigzag':'Beim Zigzag','Flats':'Bei den Flats','Dreiecke':'Bei Dreiecken','Diagonalen':'Bei Diagonalen','Komplexe Korrekturen':'Bei komplexen Korrekturen'};
const qChap=cat=>(QUIZKAP.find(x=>x[1]===cat)||[])[0]; // Kapitel der Lernseite zu einer Kategorie
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
// Quiz läuft im Lernbereich: Lernbereich betreten (falls nötig) und Fragen laden
async function qReady(){PEEK=null;closeZoom();if(!LEARN)enterLearn();$('#tolearn').hidden=true;$('#menu').hidden=false;window.scrollTo(0,0);
 try{if(!QZ){const r=await fetch('quiz/fragen.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);QZ=await r.json();
  if(LANG==='en'){const e=await fetch('quiz/fragen.en.json',{cache:'no-cache'});if(!e.ok)throw new Error(e.status);const E=await e.json(); // Englisch (08.12.2026): nur die angezeigten Texte
   QZ=QZ.map(x=>E[x.id]?{...x,frage:E[x.id].frage,antworten:E[x.id].antworten,erklaerung:E[x.id].erklaerung}:x)}
  QZ=QZ.filter(q=>q.freigegeben!==false)}return true} // neue Fragen erst nach Lennys Freigabe (19.12.2026, docs/quiz-grundbegriffe-neu.md)
 catch(_){$('#view').innerHTML='<div class="card"><p class="bad">Das Quiz konnte nicht geladen werden.</p><button onclick="showLearn()">← Zum Regelwerk</button></div>';return false}}
async function quizMenu(){if(!await qReady())return;
 const c=qLoad().cats||{},cats=[...new Set(QZ.map(q=>q.kategorie))];
 $('#view').innerHTML=lernTabs('quiz')+'<div class="card qmenu"><h2>Quiz zum Regelwerk</h2><p class="mut">Runden mit 5 Fragen. Wähle ein Kapitel oder „Gemischt“.</p>'+
  cats.map(k=>{const s=c[k];return '<p><button class="p" data-qc="'+esc(k)+'">'+esc(k)+'</button> <span class="mut">'+(s&&s.answered?s.correct+' von '+s.answered+' richtig':'noch nicht gespielt')+'</span></p>'}).join('')+
  '<p><button class="p" data-qc="">Gemischt</button></p><p><button onclick="showLearn()">← Zum Regelwerk</button></p></div>';
 document.querySelectorAll('[data-qc]').forEach(b=>{b.onclick=()=>quizStart(b.dataset.qc||null);lockTap(b)});}
// direct: von „Kapitel abfragen“ (man kommt gerade aus dem Kapitel), dann ohne Lese-Hinweis
async function quizStart(cat,direct){if(!await qReady())return;
 if(cat&&!direct&&!(qLoad().seen||{})[cat]){ // vor dem ersten Quiz einer Kategorie
  $('#view').innerHTML='<div class="card"><h2>'+esc(cat)+'</h2><p>Lies zuerst das Kapitel, dann festigst du es im Quiz.</p><button class="p" id="qkap">Kapitel lesen</button><button class="p" id="qlos">Quiz starten</button><p><button onclick="quizMenu()">← Andere Kategorie</button></p></div>';
  $('#qkap').onclick=()=>peek(qChap(cat));$('#qlos').onclick=()=>quizRound(cat);document.querySelectorAll('#view button').forEach(lockTap);return}
 quizRound(cat);}
// ---- Rechenfragen mit Zufallszahlen (19.12.2026, Lenny): nur Fibonacci-Niveaus aus dem Regelwerk (FIB-2, FIB-5), auf- und abwärts.
// id = 'calc:<Vorlage>:<Startwert>', daraus wird die Frage jederzeit gleich neu gebaut (Fortsetzen, ?chart=). Falsche Antworten = typische Fehler:
// falsche Richtung, falscher Bezugspunkt, sonst ein Nachbar-Niveau. Vorlagen: ret = Retracement von Welle 1, ext3 = Welle 3 (wie W3-4), extc = Welle C ab dem Ende von B.
const QCAT='Grundbegriffe & Fibonacci',QCALC=['ret-u','ret-d','ext3-u','ext3-d','extc-u','extc-d'];
const QRET=[.236,.382,.5,.618,.786,.887],QEXT3=[1,1.236,1.382,1.618,2.618],QEXTC=[.618,1,1.236,1.382,1.618,2.618];
function qCalc(id){const m=/^calc:((ret|ext3|extc)-([ud])):(\d+)$/.exec(id);if(!m)return null;
 let s=+m[4]>>>0;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let x=s;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296},pk=a=>a[Math.floor(rnd()*a.length)];
 const kind=m[2],up=m[3]==='u',sg=up?1:-1,r2=v=>Math.round(v*100)/100,nf=v=>r2(v).toLocaleString(LOC,{maximumFractionDigits:2}),pf=v=>nf(v*100)+' %';
 const L=pk([50,100,200]),lv=pk(kind==='ret'?QRET:kind==='ext3'?QEXT3:QEXTC),d=r2(lv*L);
 let q,ok,bad,ex;
 if(kind==='ret'){const S=up?pk([100,120,150,200]):pk([300,350,400,450]),E=S+sg*L;ok=r2(E-sg*d);
  const nb=QRET.filter(x=>x!==lv).sort((a,b)=>Math.abs(a-lv)-Math.abs(b-lv)).map(x=>r2(E-sg*x*L));
  bad=[r2(E+sg*d),r2(S+sg*d),r2(S-sg*d),...nb];
  q=t('Welle 1 läuft von {0} auf {1}. Bei welchem Kurs liegt das {2}-Retracement von Welle 1?',nf(S),nf(E),pf(lv));
  ex=t('Welle 1 ist {0} Punkte lang, {1} davon sind {2} Punkte. Das Retracement läuft vom Ende der Welle 1 zurück: {3} {4} {2} = {5}.',nf(L),pf(lv),nf(d),nf(E),up?'−':'+',nf(ok))}
 else if(kind==='ext3'){const S=up?pk([100,120,150,200]):pk([700,800,900,1000]),E=S+sg*L,B=r2(E-sg*pk([.4,.5,.6])*L);ok=r2(B+sg*d);
  bad=[r2(E+sg*d),r2(S+sg*d),r2(B-sg*d),...QEXT3.filter(x=>x!==lv).map(x=>r2(B+sg*x*L))];
  q=t('Welle 1 läuft von {0} auf {1}, Welle 2 endet bei {2}. Wo liegt das Expansionsniveau {3} für Welle 3 (gezogen über Start und Ende von Welle 1 und das Ende von Welle 2)?',nf(S),nf(E),nf(B),pf(lv));
  ex=t('Welle 1 ist {0} Punkte lang, {1} davon sind {2} Punkte. Welle 3 startet am Ende von Welle 2: {3} {4} {2} = {5}.',nf(L),pf(lv),nf(d),nf(B),up?'+':'−',nf(ok))}
 else{const S=up?pk([100,120,150,200]):pk([700,800,900,1000]),E=S+sg*L,B=r2(E-sg*pk([.5,.6])*L);ok=r2(B+sg*d);
  bad=[r2(B-sg*d),r2(E+sg*d),r2(S+sg*d),...QEXTC.filter(x=>x!==lv).map(x=>r2(B+sg*x*L))];
  q=t('Welle A läuft von {0} auf {1} ({2} Punkte), Welle B endet bei {3}. Wo endet Welle C, wenn sie {4} von Welle A lang ist (gemessen ab dem Ende von Welle B)?',nf(S),nf(E),nf(L),nf(B),pf(lv));
  ex=t('{0} von {1} Punkten sind {2} Punkte. Welle C startet am Ende von Welle B und läuft in die Richtung von Welle A: {3} {4} {2} = {5}.',pf(lv),nf(L),nf(d),nf(B),up?'+':'−',nf(ok))}
 const wr=[...new Set(bad.filter(v=>v>0&&Math.abs(v-ok)>.001))].slice(0,3);
 return {id,calc:m[1],kategorie:QCAT,typ:'mc',frage:q,antworten:[ok,...wr].map(nf),richtig:0,erklaerung:ex,abschnitt:'Grundbegriffe und Fibonacci',ok,wr}}
const qById=id=>QZ&&QZ.find(q=>q.id===id)||qCalc(id);
// ---- Reihenfolge (19.12.2026, Lenny): Keine Frage kommt wieder, bevor alle anderen der Auswahl dran waren. Gespeichert je Nutzer in waveChecker.quiz:
// qn = Zähler der beantworteten Fragen, last {Frage bzw. 'calc:<Vorlage>': qn beim letzten Beantworten} (nur Zahlen, damit der Abgleich im Konto per Maximum stimmt).
// Falsch beantwortete (rep) kommen früher wieder: höchstens 2 je Runde, frühestens QGAP Fragen später (also nicht gleich in der nächsten Runde).
// Je Runde gemischt: „Grundbegriffe & Fibonacci“ 3 feste + 2 Rechenfragen, „Gemischt“ 4 + 1, andere Kategorien 5 feste.
const QGAP=5,qKey=q=>q.calc?'calc:'+q.calc:q.id;
const QCALCP=.5; // Anteil der Runden mit (genau) einer Rechenfrage
function qPick(cat){const o=qLoad(),L=o.last||{},n=o.qn||0,rep=o.rep||{},age=k=>L[k]==null?-1:L[k];
 const byAge=a=>shuffle(a).sort((x,y)=>age(x)-age(y)); // länger her zuerst, Gleichstand zufällig
 const nc=cat&&cat!==QCAT?0:Math.random()<QCALCP?1:0, // höchstens eine Rechenfrage je 5er-Runde, manche Runden ohne (Grundbegriffe und Gemischt; vorher Grundbegriffe 2, Lenny 19.12.2026)
 nf=5-nc,pool=QZ.filter(q=>!cat||q.kategorie===cat).map(q=>q.id);
 const due=byAge(pool.filter(k=>rep[k]&&age(k)>=0&&n-age(k)>=QGAP)).slice(0,2);
 const fix=[...due,...byAge(pool.filter(k=>!due.includes(k)))].slice(0,nf).map(qById);
 const cd=byAge(QCALC.filter(k=>rep['calc:'+k]&&age('calc:'+k)>=0&&n-age('calc:'+k)>=QGAP).map(k=>'calc:'+k)).map(k=>k.slice(5)).slice(0,nc);
 const calc=[...cd,...byAge(QCALC.map(k=>'calc:'+k)).map(k=>k.slice(5)).filter(k=>!cd.includes(k))].slice(0,nc).map(k=>qCalc('calc:'+k+':'+Math.floor(Math.random()*1e9)));
 return shuffle([...fix,...calc])}
function quizRound(cat){const o=qLoad();o.seen=o.seen||{};if(cat)o.seen[cat]=true;qSave(o);
 quizAsk({cat,qs:qPick(cat),i:0,res:[]});}
const quizKeep=(R,i)=>resSave({t:'quiz',cat:R.cat,ids:R.qs.map(q=>q.id),i,res:R.res.map(x=>({id:x.q.id,ok:x.ok}))});
function quizAsk(R){quizKeep(R,R.i);if(R.i===0)nsHit('r:quiz'); // Nutzungsstatistik: eine Quiz-Runde (05.12.2026)
 fbRound('quiz',{c:R.cat,q:R.qs[R.i].id},true);tutCtx('quiz',()=>{const o=resLoad();o&&o.t==='quiz'?resume():quizRound(R.cat)},{q:R.qs[R.i]});const q=QZNOW=R.qs[R.i],ord=q.typ==='mc'?shuffle(q.antworten.map((_,j)=>j)):q.antworten.map((_,j)=>j);let sel=null; // Multiple Choice: Antworten gemischt
 // Typ „folge“ (19.12.2026, Lenny): Anfang vorgegeben (vorgabe), die fehlenden Zahlen (loesung) tippt man selbst ein; Leerzeichen, Komma, Enter = nächstes Feld
 const fo=q.typ==='folge',val=fo?q.loesung.map(()=>''):null,foOk=j=>val[j]!==''&&+val[j]===q.loesung[j],foFull=()=>fo&&val.every(v=>v!=='');
 const seq=done=>'<p class="qseq">'+q.vorgabe.map(n=>'<span>'+n+'</span>').join('')+q.loesung.map((n,j)=>done?'<span class="qin '+(foOk(j)?'qok':'qbad')+'">'+esc(val[j]||'–')+'</span>':
  '<input class="qin" data-i="'+j+'" inputmode="numeric" autocomplete="off" maxlength="4" value="'+esc(val[j])+'" aria-label="'+t('Zahl {0}',j+1)+'">').join('')+'<span aria-hidden="true">…</span></p>';
 const render=fb=>{const done=fb!==undefined;
  $('#view').innerHTML='<p class="kick">Quiz · '+(R.cat?esc(R.cat):'Gemischt')+' · Frage '+(R.i+1)+' von '+R.qs.length+'</p><div class="card"><div'+SPRLRN+'><p><b>'+esc(q.frage)+'</b></p>'+(fo?seq(done):'')+
   (fo?[]:ord).map(j=>'<button class="qa'+(done?(j===q.richtig?' qok':j===sel?' qbad':''):sel===j?' on':'')+'" data-a="'+j+'" '+(done?'disabled':'')+'>'+esc(q.antworten[j])+'</button>').join('')+'</div></div>'+ /* Fragen in der gewählten Sprache (fragen.en.json, 08.12.2026) */
   (done?'<div class="card">'+fb+'</div>':'')+
   '<div class="dock">'+(done?'<button class="p" id="qn">'+(R.i<R.qs.length-1?'Weiter':'Runde auswerten')+'</button>':'<button class="p" id="qg" '+((fo?!foFull():sel===null)?'disabled':'')+'>Antworten</button>')+'</div>';
  if(done){$('#qr').onclick=e=>{e.preventDefault();peek(q.abschnitt)};$('#qn').onclick=()=>{R.i++;R.i<R.qs.length?quizAsk(R):quizEnd(R)};return}
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{sel=+b.dataset.a;render()});
  if(fo){const ins=[...document.querySelectorAll('#view .qin')]; // ohne Neuaufbau beim Tippen (Fokus und Tastatur bleiben)
   ins.forEach((e,j)=>{e.oninput=()=>{const v=e.value.replace(/\D/g,'');if(v!==e.value)e.value=v;val[j]=v;$('#qg').disabled=!foFull()};
    e.onkeydown=ev=>{if(ev.key===' '||ev.key===','||ev.key==='Enter'){ev.preventDefault();if(ev.key==='Enter'&&foFull())$('#qg').click();else if(ins[j+1])ins[j+1].focus()}}})}
  $('#qg').onclick=()=>{if(fo&&!foFull())return;const ok=fo?val.every((_,j)=>foOk(j)):sel===q.richtig,o=qLoad();o.cats=o.cats||{};o.rep=o.rep||{};
   const c=o.cats[q.kategorie]=o.cats[q.kategorie]||{answered:0,correct:0,last:[]};
   c.answered++;if(ok)c.correct++;c.last=c.last.concat(ok?1:0).slice(-30); // letzte 30 für die Ränge, die Schwäche nutzt die letzten 10
   const qk=qKey(q);o.qn=(o.qn||0)+1;o.last=o.last||{};o.last[qk]=o.qn; // Reihenfolge (19.12.2026, qPick)
   if(!ok)o.rep[qk]=2;else if(o.rep[qk]&&!--o.rep[qk])delete o.rep[qk]; // bis zweimal richtig beantwortet
   qSave(o);if(ok){st.streak++;st.pts+=QPTS}else st.streak=0;stats();R.res.push({q,ok});quizKeep(R,R.i+1);rankCheck();
   const qp=lsQuizPat(q);if(qp)lsRec({p:qp,r:ok?'e':'f',x:!ok&&q.regel?[q.regel]:null,w:!ok&&q.welle?q.welle:null,fin:true}); // Lernstand (05.12.2026): Felder muster/regel/welle der Frage
   render((ok?'<p class="ok">Richtig! +'+QPTS+' Punkte</p>':'<p class="bad">Leider falsch.</p><p>'+(q.typ==='rf'?'Die Aussage ist <b'+SPRLRN+'>'+esc(q.antworten[q.richtig]).toLowerCase()+'</b>.':'Richtig ist: <b'+SPRLRN+'>'+esc(q.antworten[q.richtig])+'</b>')+'</p>')+
    '<p'+SPRLRN+'>'+esc(q.erklaerung)+'</p><p><a href="#" id="qr" class="qlink">Im Regelwerk nachlesen →</a></p>');};
 };
 render();window.scrollTo(0,0);document.querySelectorAll('[data-a]').forEach(lockTap);if(fo&&matchMedia('(hover:hover)').matches)$('#view .qin').focus({preventScroll:true});}
// Rundenende. Schwäche: 2 Fehler einer Kategorie in dieser Runde oder unter 60 % in den letzten 10 Antworten (ab 5 Antworten)
function quizEnd(R){resDrop();pathMark('quiz');const o=qLoad(),n=R.res.filter(x=>x.ok).length,wrong={};
 R.res.forEach(x=>{if(!x.ok)wrong[x.q.kategorie]=(wrong[x.q.kategorie]||0)+1});
 const weak=[...new Set(R.res.map(x=>x.q.kategorie))].find(k=>{const l=(((o.cats||{})[k]||{}).last||[]).slice(-10);return (wrong[k]||0)>=2||(l.length>=5&&l.reduce((a,b)=>a+b,0)/l.length<.6)});
 $('#view').innerHTML='<div class="card"><h2>Runde geschafft</h2><p class="'+(n>=4?'ok':'')+'">'+n+' von '+R.res.length+' richtig · +'+n*QPTS+' Punkte</p></div>'+
  (weak?'<div class="card hint"><p><b>'+(QBEI[weak]||'Bei '+esc(weak))+' hakt es noch.</b> Lies das Kapitel nochmal, dann probier es erneut.</p><button class="p" id="qk">Zum Kapitel</button><button class="p" id="qw">Wiederholungsrunde</button></div>':'')+
  '<p><button class="p" id="qnr">Neue Runde</button><button onclick="quizMenu()">Andere Kategorie</button><button onclick="showLearn()">← Zum Regelwerk</button></p>';
 if(weak){$('#qk').onclick=()=>peek(qChap(weak));$('#qw').onclick=()=>quizRound(weak)}
 $('#qnr').onclick=()=>quizRound(R.cat);window.scrollTo(0,0);}
