/* js/ui/meine-raenge.js – Seite „Meine Ränge“ (ranks): Basis, Krone „Elliott-Meister“, Kategorien mit Rang und eingegliedertes „Mein Lernstand“.
   Neu am 07.12.2026 (Lenny; vorher Karten je Kategorie in js/ui/raenge.js, Lernstand als eigene Seite). Gestaltung: DESIGN.md, Abschnitt „Meine Ränge“.
   Neu gestaltet am 07.12.2026 abends (Lenny, Entwurf): keine Blautöne, weiße Karten, Gold als einziger Akzent, gedämpfte Rangfarben (Palette in css/app.css,
   body:has(#view .mr)); keine Baum-Begriffe mehr, stattdessen „Basis“, „Kategorien“, „mit Rang“.
   - Oben die Karte „Grundbegriffe & Fibonacci“ als Basis (die 7. Kategorie, nur Quiz), gepunktete Goldlinie zur Krone in der Mitte.
   - Krone: 7 Zacken = die 7 Kategorien aus RCATS (js/speicher.js), ein Zacken wird gold ab Gold. Alle 7 = Elliott-Meister (wie o.master in rankCheck).
   - Links die 6 Muster-Kategorien, rechts die 6 Spielmodi (MONAME) als Karten; geschwungene Linien von der Krone zu jeder Karte in der Rangfarbe,
     offene grau und gestrichelt (mrLines, SVG über der Fläche, nach jedem Größenwechsel neu gemessen). PC: Krone zwischen den Spalten, Handy: darüber.
   - Vorschlagskarte (lsFocus wie „Größte Baustelle / Nächster Schritt“), „Üben“ startet „Gezielt üben“ für dieses Muster.
   - Tipp auf eine Karte: Blatt mit Fortschritt zum nächsten Rang, Lernstand der Muster, häufigsten Fehlern und „Gezielt üben“ (mrOpen).
   - Darunter der Rest von „Mein Lernstand“ (Kacheln, Heute fällig, Schwächstes Muster üben, Deine Woche). lernstand() leitet hierher um,
     lsShow(p) bleibt die Detailseite eines Musters (Verlauf, letzte Fehler) und führt mit „← Meine Ränge“ zurück zu seiner Karte. */
const MRPAT=['Impuls','Zigzag','Flats','Diagonalen','Dreiecke','Komplexe Korrekturen'],MRROOT='Grundbegriffe & Fibonacci';
const MRCROWN=['Impuls','Zigzag','Flats',MRROOT,'Diagonalen','Dreiecke','Komplexe Korrekturen']; // Reihenfolge der Zacken, Grundlage in der Mitte
const mrPats=c=>Object.keys(RCAT).filter(k=>RCAT[k]===c);
const mrUp=s=>s.charAt(0).toUpperCase()+s.slice(1);
// Stand einer Kategorie bzw. eines Modus: Rang, Fortschritt 0–1 zum nächsten Rang, offene Anforderungen (Text)
function mrCat(c){const o=rLoad(),lv=(o.rank||{})[c]||0,nx=lv<4?rNeeds(c,lv+1):null;
 const prog=nx?(nx.or?Math.max(...nx.list.map(r=>Math.min(1,r.have/r.need))):nx.list.reduce((s,r)=>s+Math.min(1,r.have/r.need),0)/nx.list.length):1;
 return{k:'c:'+c,c,lv,t:c,prog,or:!!(nx&&nx.or),open:nx?nx.list.filter(r=>r.have<r.need).map(r=>mrUp(r.txt)):[]}}
function mrMo(id){const lv=moRank(id),x=(rLoad().mo||{})[id]||{solved:0,noTip:0},q=lv<4?MOREQ[lv+1]:null;
 const prog=q?Math.min(1,(q.t?(Math.min(1,x.solved/q.n)+Math.min(1,x.noTip/q.t))/2:Math.min(1,x.solved/q.n))):1;
 const open=q?[x.solved<q.n?'Noch '+(q.n-x.solved)+' gelöste Runden':null,q.t&&x.noTip<q.t?'Noch '+(q.t-x.noTip)+' Runden ohne Tipp':null].filter(Boolean):[];
 return{k:'mo:'+id,id,lv,t:MONAME[id],prog,or:false,open,x}}
const mrKey=k=>k.startsWith('mo:')?mrMo(k.slice(3)):mrCat(k.slice(2));
const mrRk=lv=>lv?RNAME[lv]:'ohne Rang';
// Karte einer Kategorie bzw. eines Spielmodus (Klasse r0…r4 = Rang; side l = Muster, r = Spielmodus, w = Basis)
function mrNode(n,side,hl){const nx=n.lv<4?RNAME[n.lv+1]:'';
 return '<button class="mrn '+side+' r'+n.lv+(hl.includes(n.k.startsWith('c:')?n.c:n.k)?' rkhl':'')+'" data-mn="'+esc(n.k)+'" aria-label="'+esc(n.t)+': '+(n.lv?'Rang '+RNAME[n.lv]:'noch kein Rang')+
  (nx?', '+Math.round(n.prog*100)+' % bis '+nx:', höchster Rang')+'. Details anzeigen">'+
  '<span class="mrm">'+ICON.medal+'</span><span class="mrx"><b>'+esc(n.t)+'</b><span class="mrr">'+mrRk(n.lv)+'</span>'+
  '<span class="mrp" aria-hidden="true"><i class="r'+(nx?n.lv+1:n.lv)+'" style="width:'+Math.round(n.prog*100)+'%"></i></span></span></button>'}
// Krone mit 7 Zacken: x-Mitte je Zacken 40…280, Spitze in der Mitte am höchsten
function mrCrown(gold,full){const H=[40,30,20,10,20,30,40];
 return '<svg class="mrcs" viewBox="0 0 320 132" role="img" aria-label="Krone: '+gold.filter(Boolean).length+' von 7 Kategorien in Gold">'+
  MRCROWN.map((c,i)=>{const x=40+40*i,y=H[i]+8;return '<g class="mrz'+(gold[i]?' on':'')+'" data-mz="'+esc(c)+'"><title>'+esc(c)+(gold[i]?': Gold erreicht':': noch nicht Gold')+'</title>'+
   '<path d="M'+(x-20)+' 92 L'+x+' '+y+' L'+(x+20)+' 92 Z"/><circle cx="'+x+'" cy="'+(y-7)+'" r="7"/></g>'}).join('')+
  '<rect class="mrband'+(full?' on':'')+'" x="16" y="90" width="288" height="30" rx="8"/>'+
  [0,1,2,3,4,5,6].map(i=>'<circle class="mrgem'+(gold[i]?' on':'')+'" cx="'+(40+40*i)+'" cy="105" r="5"/>').join('')+'</svg>'}
// Linien: gepunktete Goldlinie Basis → Krone, geschwungene Linie Krone → jede Karte (Rangfarbe, offen grau gestrichelt). Neu gemessen bei jeder Größenänderung.
let MRRO=null;
function mrLines(){const m=$('#mrmap');if(!m)return;const sv=m.querySelector('.mrlines'),M=m.getBoundingClientRect(),rel=e=>{const r=e.getBoundingClientRect();
  return{l:r.left-M.left,t:r.top-M.top,r:r.right-M.left,b:r.bottom-M.top,cx:(r.left+r.right)/2-M.left,cy:(r.top+r.bottom)/2-M.top}};
 const C=rel(m.querySelector('.mrcr')),B=rel(m.querySelector('.mrn.w')),f=v=>Math.round(v*10)/10;
 sv.setAttribute('viewBox','0 0 '+f(M.width)+' '+f(M.height));sv.setAttribute('width',f(M.width));sv.setAttribute('height',f(M.height));
 let h='<path class="mrbl" d="M'+f(B.cx)+' '+f(B.b)+' L'+f(C.cx)+' '+f(C.t)+'"/>';
 const side=[];['l','r'].forEach(sd=>m.querySelectorAll('.mrcol.'+sd+' .mrn').forEach((b,i)=>side.push({b,sd,i,R:rel(b)})));
 const beside=side.length&&side[0].R.r<=C.l+1; // PC: Krone zwischen den Spalten; Handy: Krone über den Spalten
 // offene zuerst, damit Linien mit Rang darüber liegen
 side.sort((a,b)=>(a.b.classList.contains('r0')?0:1)-(b.b.classList.contains('r0')?0:1)).forEach(({b,sd,i,R})=>{const lv=(b.className.match(/\br(\d)\b/)||[0,0])[1],L=sd==='l';let d;
  if(beside){const sx=L?C.l:C.r,sy=C.cy+(i-2.5)*Math.min(10,(C.b-C.t)/8),ex=L?R.r:R.l,ey=R.cy,mx=(sx+ex)/2;
   d='M'+f(sx)+' '+f(sy)+' C'+f(mx)+' '+f(sy)+' '+f(mx)+' '+f(ey)+' '+f(ex)+' '+f(ey)}
  else{const ex=L?R.r:R.l,gap=Math.abs(C.cx-ex),o=4+i*(gap-7)/5,xl=L?ex+o:ex-o,sy=C.b,ey=R.cy;
   d='M'+f(C.cx)+' '+f(sy)+' C'+f(C.cx)+' '+f(sy+12)+' '+f(xl)+' '+f(sy+8)+' '+f(xl)+' '+f(sy+22)+' L'+f(xl)+' '+f(ey-10)+' Q'+f(xl)+' '+f(ey)+' '+f(ex)+' '+f(ey)}
  h+='<path class="mrln r'+lv+'" data-k="'+esc(b.dataset.mn)+'" d="'+d+'"/>'});
 sv.innerHTML=h}
// Seite „Meine Ränge“; fromLearn: aus dem Lernbereich geöffnet (Zurück führt zum Regelwerk); hl: gerade aufgestiegene Kategorien (kurz hervorgehoben)
function ranks(fromLearn,hl){pathMark('ranks');rankCheck();
 if(fromLearn){PEEK=null;if(!LEARN)enterLearn();$('#tolearn').hidden=true;$('#menu').hidden=false}
 mrPage(fromLearn,hl||[],true);window.scrollTo(0,0);
 const h=$('#view .rkhl');if(h)setTimeout(()=>h.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'}),60); // erste neue Rangkarte ins Bild
 lsPull(()=>{if($('#view .mr')&&!MRS)mrPage(fromLearn,[],false)})} // angemeldet: Lernstand vom Konto holen, dann neu zeichnen (Scrollposition bleibt)
function mrPage(fromLearn,hl,party){const o=rLoad(),R=o.rank||{},gold=MRCROWN.map(c=>(R[c]||0)>=3),ng=gold.filter(Boolean).length,full=!!o.master||ng===7;
 const L=MRPAT.map(mrCat),M=Object.keys(MONAME).map(mrMo),root=mrCat(MRROOT),all=[root,...L,...M],has=all.filter(n=>n.lv).length;
 const S=lsStats(),F=lsFocus(),weak=F&&F.p,tile=(l,x,sub)=>'<div class="card lstile"><span class="lstl">'+l+'</span><b class="lstv">'+x+'</b>'+(sub?'<span class="mut">'+sub+'</span>':'')+'</div>';
 // Kachel „Größte Baustelle“ bzw. „Nächster Schritt“ (lsFocus); Antippen = „Gezielt üben“ für genau dieses Muster
 const fx=F&&F.x,ftile=F?'<button class="card lstile lsfoc" id="lsfoc" data-p="'+F.p+'"><span class="lstl">'+(F.k==='new'?'Nächster Schritt':'Größte Baustelle')+'</span><b class="lstv">'+lsTitle(F.p)+'</b>'+
  '<span class="mut">'+(F.k==='new'?'noch nicht geübt':fx.lvl==='neu'?satz('Noch zu wenig Runden ({0} von {1})',fx.n,LS_CFG.neuUnter):fx.pct+' % · '+LSLV[fx.lvl].t)+'</span><span class="lsfg">'+ICON.trend+'Gezielt üben</span></button>':tile('Größte Baustelle','–','');
 const best=S.best&&!(F&&F.k!=='new'&&F.p===S.best.p)?S.best:null; // nie dasselbe Muster als stärkstes und als Baustelle
 // Vorschlagskarte: dieselbe Logik (lsFocus), Medaille in der Rangfarbe der Kategorie des Musters
 const sg=F?{lv:R[RCAT[F.p]]||0,why:F.k==='new'?'Nächster Schritt · noch nicht geübt':(F.k==='weak'?'Größte Baustelle':'Schwächstes Muster')+' · '+(fx.lvl==='neu'?'erst '+lsRunden(fx.n):fx.pct+' % sicher')}:null;
 $('#view').innerHTML='<section class="mr">'+
  '<h1 class="cmh1">Meine Ränge</h1><p class="mut mri">Verdiene Ränge pro Muster und Übung.</p>'+
  '<p class="mrsum"><b>Kategorien</b><span>'+has+' von '+all.length+' mit Rang</span></p>'+
  '<div class="mrmap" id="mrmap"><svg class="mrlines" aria-hidden="true"></svg>'+
   '<div class="mrbase'+(root.lv?'':' open')+'"><span class="mrth">Basis</span>'+mrNode(root,'w',hl)+'</div>'+
   '<div class="mrcol l"><span class="mrth">Muster</span>'+L.map(n=>mrNode(n,'l',hl)).join('')+'</div>'+
   // Krone „Elliott-Meister“
   '<div class="mrmid"><div class="mrcr'+(full?' full':'')+(hl.includes('m')?' rkhl':'')+'" id="mrcr">'+mrCrown(gold,full)+
    '<p class="mrcn"><b>'+ng+' / 7</b> in Gold</p><p class="mrct'+(full?'':' off')+'">Elliott-Meister</p>'+
    (full?'<p><button data-share="m">Rang teilen</button></p>':'')+'</div></div>'+
   '<div class="mrcol r"><span class="mrth">Spielmodi</span>'+M.map(n=>mrNode(n,'r',hl)).join('')+'</div></div>'+
  '<p class="mut mrhint">Tippe auf eine Karte: Fortschritt, häufigste Fehler und gezielt üben.</p>'+
  '<p class="mrleg" aria-hidden="true">'+[1,2,3,4].map(lv=>'<span class="r'+lv+'"><i></i>'+RNAME[lv]+'</span>').join('')+'<span class="r0"><i></i>noch offen</span></p>'+
  (sg?'<div class="mrsug" id="mrsug"><span class="mrsm2 r'+sg.lv+'">'+ICON.medal+'</span><span class="mrsx"><b>'+lsTitle(F.p)+'</b><span>'+sg.why+'</span></span>'+
   '<button id="mrsugb" data-p="'+F.p+'" aria-label="Gezielt üben: '+lsTitle(F.p)+'">Üben</button></div>':'')+
  // Mein Lernstand (bis 07.12.2026 eigene Seite)
  '<div class="mrls"><p class="kick">Nur für dich sichtbar</p><h2>Mein Lernstand</h2>'+
   '<p class="mut">Wie sicher du jedes Muster beherrschst, aus deinen Ergebnissen in allen Spielmodi, im Quiz und bei eigenen Charts. Jüngere Runden zählen stärker.</p>'+
   '<div class="lstiles">'+tile('Stärkstes Muster',best?lsTitle(best.p):'–',best?best.pct+' % · '+LSLV[best.lvl].t:LSLV.neu.s)+ftile+tile('Runden',String(S.n),'insgesamt erfasst')+'</div>'+
   lsDueHtml()+
   '<p><button class="p" id="lsweak"'+(weak?'':' disabled')+'>'+ICON.trend+(weak?'Gezielt üben: '+lsTitle(weak):'Gezielt üben')+'</button></p>'+
   lsWeekHtml()+
   '<p class="mut lsfoot">Stufen: '+['neu','lern','sicher','gem'].map(lsChip).join(' ')+' · neu unter '+LS_CFG.neuUnter+' Runden, sicher ab '+LS_CFG.sicherAb+' %, gemeistert bei '+LS_CFG.gemeistertAb+' % und ab '+LS_CFG.gemeistertMin+' Runden.</p></div>'+
  '<p id="shareMsg" class="mut"></p>'+(fromLearn?'<p><button onclick="showLearn()">← Zum Regelwerk</button></p>':'')+'</section>';
 const v=$('#view');
 v.querySelectorAll('[data-mn]').forEach(b=>b.onclick=()=>mrOpen(b.dataset.mn));
 if(weak){$('#lsweak').onclick=()=>lsuStart(weak);$('#lsfoc').onclick=()=>lsuStart(weak);$('#mrsugb').onclick=()=>lsuStart(weak)}
 v.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>shareOut(t('Ich bin Elliott-Meister im Wave Checker 🏆')+' '+shareUrl(),$('#shareMsg'))); // Sprache des Teilenden (09.12.2026)
 mrLines();if(MRRO)MRRO.disconnect();if(window.ResizeObserver){MRRO=new ResizeObserver(()=>mrLines());MRRO.observe($('#mrmap'))}
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mrLines);
 if(full&&party)mrParty($('#mrcr'))}
// Kleine Feier, wenn die Krone voll ist (Konfetti aus der Krone, 1,8 s; nicht bei reduzierter Bewegung)
function mrParty(el){if(!el||calm())return;const b=document.createElement('div');b.className='mrconf';b.setAttribute('aria-hidden','true');
 const C=['--r3','--r4','--accent','--r1','--r2'];
 b.innerHTML=Array.from({length:24},(_,i)=>{const a=(i/24)*Math.PI*2-Math.PI/2,d=70+(i%3)*28;
  return '<i style="--x:'+Math.round(Math.cos(a)*d*1.4)+'px;--y:'+Math.round(Math.sin(a)*d)+'px;--r:'+(i*47%360)+'deg;--d:'+(i%4)*.06+'s;background:var('+C[i%C.length]+')"></i>'}).join('');
 el.appendChild(b);setTimeout(()=>b.remove(),2400)}
// ---- Blatt mit den Details einer Karte
let MRS=null;
// Häufigste Fehler einer Liste von Lernstand-Einträgen (über mehrere Muster): [{id, p, n, name}]
function mrErr(list){const c={};list.filter(e=>e.r!=='e').forEach(e=>(e.x||[]).forEach(id=>{const k=e.p+'|'+id;(c[k]=c[k]||{id,p:e.p,n:0,e}).n++}));
 return Object.values(c).sort((a,b)=>b.n-a.n).slice(0,3).map(r=>({id:r.id,p:r.p,n:r.n,name:lsRuleName(r.id,r.p,r.e)})).filter(r=>!/^Regel /.test(r.name))} // nie eine Regel-ID zeigen
// „Gezielt üben“ und „Häufigste Fehler“ im Blatt (07.12.2026): dasselbe Muster wie die Kachel (lsFocus), die Fehler genau dieses Musters
// (der erste ist die Regel, die „Gezielt üben“ in „Fehler finden“ übt, lsTopRule). Spielmodus: Fokus aus den Runden dieses Modus, ohne Baustelle dort der allgemeine.
const mrFocTxt=f=>f.k==='new'?'noch nicht geübt':f.x.lvl==='neu'?LSLV.neu.s:f.x.pct+' % · '+LSLV[f.x.lvl].t;
function mrOpen(k){if(MRS)mrClose();const n=mrKey(k),mo=k.startsWith('mo:'),isRoot=!mo&&n.c===MRROOT,l=lsLoad().l,y=window.scrollY;
 const sec=(t,h)=>'<div class="mrsec"><p class="rkh">'+t+'</p>'+h+'</div>',none='<p class="mut">Noch keine Fehler erfasst.</p>';
 const errs=(E,multi)=>E.length?'<ol class="lsrl">'+E.map(r=>'<li><span>'+esc(r.name)+' <span class="mut">('+(multi?esc(lsTitle(r.p))+', ':'')+r.n+' ×)</span></span>'+whyLink(r.id,{p:r.p,from:'ls'})+'</li>').join('')+'</ol>':none;
 const row=x=>'<button class="lsrow" data-lsp="'+x.p+'"><span class="lsn"><b>'+lsTitle(x.p)+'</b><span class="mut">'+lsRunden(x.n)+'</span></span><span class="lsv">'+lsChip(x.lvl)+lsPctTxt(x)+lsTr(x.trend)+'</span>'+LSARR+'</button>';
 // Fortschritt zum nächsten Rang
 let h=sec(n.lv<4?'Bis '+RNAME[n.lv+1]:'Rang',n.lv<4?'<span class="rkbar" role="progressbar" aria-label="Fortschritt bis '+RNAME[n.lv+1]+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(n.prog*100)+'"><i class="r'+(n.lv+1)+'" style="width:'+Math.round(n.prog*100)+'%"></i></span>'+
  (n.open.length?(n.or&&n.open.length>1?'<p class="mut mrsm">Eins davon reicht:</p>':'')+'<ul class="mrol">'+n.open.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')
  :'<p class="ok">Höchster Rang erreicht.</p>');
 if(mo){h+='<p class="mut mrsm">'+n.x.solved+' gelöste Runden, '+n.x.noTip+' ohne Tipp</p>';
  const ml=l.filter(e=>MOMAP[e.m]===n.id),fm=ml.length?lsFocus(ml):null,f=fm&&fm.k!=='new'?fm:lsFocus(l),wk=f&&f.p,here=f===fm;
  h+=sec('Mein Lernstand in diesem Modus',ml.length?'<p>'+(here?satz(f.k==='weak'?'{0} · größte Baustelle hier: {1} ({2})':'{0} · schwächstes Muster hier: {1} ({2})',lsRunden(ml.length),'<b>'+tx(lsTitle(wk))+'</b>',mrFocTxt(f)):lsRunden(ml.length))+'</p>':'<p class="mut">Noch keine Runden erfasst.</p>')+
   sec('Häufigste Fehler'+(wk?' · '+lsTitle(wk):''),errs(mrErr((here?ml:l).filter(e=>e.p===wk)),false))+
   '<div class="mrbtns"><button class="p" id="mrplay">'+satz('{0} spielen',esc(MONAME[n.id]))+'</button>'+(wk?'<button id="mrgo" data-p="'+wk+'">'+ICON.trend+'Gezielt üben: '+lsTitle(wk)+'</button>':'')+'</div>'}
 else if(isRoot){const q=(qLoad().cats||{})[n.c]||{},ql=q.last||[];
  h+='<p class="mut mrsm">Quiz: '+(q.correct||0)+' richtig'+(ql.length?', '+Math.round(ql.reduce((a,b)=>a+b,0)/ql.length*100)+' % der letzten '+ql.length:'')+'. Hier zählt nur das Quiz.</p>'+
   '<div class="mrbtns"><button class="p" data-eq="'+esc(n.c)+'">Quiz: '+esc(n.c)+'</button></div>'}
 else{const ps=mrPats(n.c),e=(rLoad().ex||{})[n.c]||{solved:0,noTip:0,hard:0},q=(qLoad().cats||{})[n.c]||{},f=lsFocus(l,ps),wk=f.p;
  h+='<p class="mut mrsm">Quiz: '+(q.correct||0)+' richtig · Übungen: '+e.solved+' gelöst, '+e.noTip+' ohne Tipp, '+e.hard+' schwer/Tagesaufgabe</p>'+
   sec('Mein Lernstand','<div class="lsgrp">'+ps.map(p=>row(lsPat(p,l))).join('')+'</div>')+
   sec('Häufigste Fehler'+(ps.length>1?' · '+lsTitle(wk):''),f.k==='new'?'<p class="mut">'+lsTitle(wk)+': noch nicht geübt.</p>':errs(mrErr(l.filter(x=>x.p===wk)),false))+
   '<div class="mrbtns"><button class="p" id="mrgo" data-p="'+wk+'">'+ICON.trend+'Gezielt üben'+(ps.length>1?': '+lsTitle(wk):'')+'</button></div>'+
   (ps.length>1?'<p class="mut mrsm">'+satz('{0} in dieser Kategorie: {1} ({2}).',f.k==='weak'?'Größte Baustelle':f.k==='new'?'Nächster Schritt':'Niedrigste Quote',lsTitle(wk),mrFocTxt(f))+'</p>':'')+
   (n.lv<4?'<details class="mrmore"><summary>Weitere Übungen für diesen Rang</summary><p class="mrbtns"><button data-eq="'+esc(n.c)+'">Quiz: '+esc(n.c)+'</button>'+
    ps.map(p=>'<button data-ec="'+p+'">Chart durchzählen: '+PAT[p].title+'</button>').join('')+(n.lv===3?'<button data-ec="hard">Muster erkennen – Schwer</button>':'')+'</p>'+
    '<p class="mut mrsm">Auch Fehler finden, Muster erkennen, Subwellen zählen und die Tagesaufgabe zählen, wenn der Chart '+(ps.length>1?'eines dieser Muster':'dieses Muster')+' zeigt.'+
    (n.lv===3?' Für Platin zählen bei „schwer“ nur Muster erkennen – Schwer und die Tagesaufgabe.':'')+'</p></details>':'')}
 if(n.lv&&!mo)h+='<p><button class="lnk" data-shc="'+esc(n.c)+'">Rang teilen</button></p><p class="mut mrsm" id="mrmsg"></p>';
 const o=document.createElement('div');o.className='cmsheet rks mrs';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','mrsh');o.tabIndex=-1;
 o.innerHTML='<div class="cmsh-in"><div class="rkhd"><span class="rkbig r'+n.lv+'">'+ICON.medal+'</span><span><span class="rkkick r'+n.lv+'">'+(mo?'Spielmodus':isRoot?'Basis':'Muster')+' · '+mrRk(n.lv)+'</span><h2 id="mrsh">'+esc(n.t)+'</h2></span>'+
  '<button class="rkx" aria-label="Schließen">'+ICON.x+'</button></div>'+h+'</div>';
 const go=fn=>()=>{mrClose(true);fn()};
 o.querySelector('.rkx').onclick=()=>mrClose();o.onclick=ev=>{if(ev.target===o)mrClose()};
 o.querySelectorAll('[data-lsp]').forEach(b=>b.onclick=go(()=>lsShow(b.dataset.lsp)));
 o.querySelectorAll('[data-why]').forEach(b=>b.addEventListener('click',()=>mrClose(true))); // whyGo (Capture in js/ui/warum.js) hebt #view auf, das Blatt schließt hier
 const g=o.querySelector('#mrgo');if(g)g.onclick=go(()=>lsuStart(g.dataset.p));
 const pl=o.querySelector('#mrplay');if(pl)pl.onclick=go(()=>moGo(n.id));
 o.querySelectorAll('[data-eq]').forEach(b=>b.onclick=go(()=>quizStart(b.dataset.eq)));
 o.querySelectorAll('[data-ec]').forEach(b=>b.onclick=go(()=>{LEARN=PEEK=null;$('#menu').hidden=false;$('#tolearn').hidden=true;window.scrollTo(0,0);b.dataset.ec==='hard'?recogHard():count(PAT[b.dataset.ec])}));
 o.querySelectorAll('[data-shc]').forEach(b=>b.onclick=()=>shareOut((LANG==='en'?'I am '+tx(RNAME[n.lv])+' in '+tx(n.c)+' on Wave Checker ':'Ich bin '+RNAME[n.lv]+' '+RIN[n.c]+' im Wave Checker ')+REMO[n.lv]+' '+shareUrl(),o.querySelector('#mrmsg')));
 const key=ev=>{if(ev.key==='Escape'){ev.stopImmediatePropagation();mrClose()}};addEventListener('keydown',key,true);
 MRS={o,key,y,k,btn:document.activeElement};document.documentElement.classList.add('fbo-on');document.body.appendChild(o);o.focus({preventScroll:true})}
// leave: Blatt schließt, weil eine andere Ansicht folgt (keine Scrollposition und kein Fokus zurück)
function mrClose(leave){if(!MRS)return;const k=MRS;MRS=null;removeEventListener('keydown',k.key,true);k.o.remove();document.documentElement.classList.remove('fbo-on');
 if(leave)return;window.scrollTo(0,k.y);if(k.btn&&k.btn.focus)k.btn.focus({preventScroll:true})}
// Zurück aus der Detailseite eines Musters (lsShow): „Meine Ränge“ mit der Karte seiner Kategorie
function mrBack(p){ranks();const c=RCAT[p];if(c){const b=$('#view [data-mn="c:'+c+'"]');if(b)b.scrollIntoView({block:'center'});mrOpen('c:'+c)}}
