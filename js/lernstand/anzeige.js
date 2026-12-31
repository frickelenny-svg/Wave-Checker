/* js/lernstand/anzeige.js – Ansicht „Mein Lernstand“ (lernstand, lsShow), kleiner Fehler-Chart (lsMiniSvg) mit Vollbild (lsZoom) und
   „Gezielt üben“ (LSU: Serie aus LS_CFG.serie Runden „Chart durchzählen“ und „Fehler finden“ mit einem Muster, am Ende Vorher/Nachher).
   Neu am 05.12.2026 (Lenny). Seit 07.12.2026 ist die Übersicht Teil von „Meine Ränge“ (js/ui/meine-raenge.js); hier bleiben Detail, Serien und Karten. Nur für den Nutzer selbst sichtbar.
   Daten und Bewertung: js/lernstand/erfassung.js; Gestaltung: DESIGN.md, Abschnitt „Mein Lernstand“. */
// Stufen: Farbe nie allein, immer Symbol + Name
const LSIC={neu:ico('<circle cx="12" cy="12" r="8" stroke-dasharray="3 3.2"/>'),
 lern:ico('<path d="M12 21v-9"/><path d="M12 12c0-4.4 3-7 8-7 0 4.4-3 7-8 7z"/><path d="M12 14.5c0-3.3-2.2-5.5-6.5-5.5 0 3.3 2.2 5.5 6.5 5.5z"/>'),
 sicher:ico('<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'),
 gem:ico('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.8l6.1-.9z"/>')};
// Pfeil am Ende antippbarer Muster-Zeilen (.lsrow), seit 19.12.2026 überall gleich („Wiederholung geschafft“, Blatt in „Meine Ränge“)
const LSARR='<span class="lsar">'+ico('<path d="M9 6l6 6-6 6"/>')+'</span>';
const lsChip=lv=>'<span class="lsch ls-'+lv+'">'+LSIC[lv]+LSLV[lv].t+'</span>';
const LSTR={up:['besser','<path d="M12 19V5M6 11l6-6 6 6"/>'],eq:['gleich','<path d="M5 12h14M13 6l6 6-6 6"/>'],down:['schlechter','<path d="M12 5v14M6 13l6 6 6-6"/>']};
const lsTr=t=>t?'<span class="lstr t-'+t+'" title="Trend der letzten '+LS_CFG.trendTage+' Tage">'+ico(LSTR[t][1])+LSTR[t][0]+'</span>':'';
const lsRunden=n=>n===1?'1 Runde':n+' Runden';
const lsPctTxt=x=>x.lvl==='neu'?'<span class="mut">'+LSLV.neu.s+(x.n?' ('+x.n+' von '+LS_CFG.neuUnter+')':'')+'</span>':'<b class="lspc">'+x.pct+' %</b>';
const lsTitle=p=>PAT[p]?PAT[p].title:p;
// ---- Übersicht
// Seit 07.12.2026 (Lenny) ist die Übersicht Teil von „Meine Ränge“ (js/ui/meine-raenge.js): lernstand() leitet dorthin um, lernstand(p) zeigt ein Muster.
function lernstand(p){if(p&&PAT[p])return lsShow(p);return ranks()}
// Muster für „Gezielt üben“: seit 07.12.2026 dieselbe Logik wie die Kachel (lsFocus in js/lernstand/erfassung.js)
const lsWeak=()=>{const f=lsFocus();return f&&f.p};
// Angemeldet: neue Einträge vom Konto holen und danach neu zeichnen, falls sich die Einträge geändert haben. Die Scrollposition bleibt.
// Fehlersuche 06.12.2026 (Lenny, Video: im Lernstand ließ sich nicht runterscrollen): Verglichen wurde auch der Abrufzeitpunkt s.pt, der nach jedem
// Abruf neu ist. Jedes Neuzeichnen holte wieder ab, zeichnete wieder neu und sprang dabei nach oben (Hauptmenü-Hülle in js/start.js), ohne Ende.
const lsSig=()=>lsLoad().l.map(e=>e.i+e.r+(e.x||[]).length+(e.w||'')+(e.g||'')).join();
function lsPull(done){if(typeof lsSync!=='function'||typeof lsOff!=='function'||lsOff())return;const h=lsSig();
 lsSync().then(ok=>{if(ok&&lsSig()!==h){const y=window.scrollY;done();window.scrollTo(0,y)}})}
// ---- Detail eines Musters
function lsShow(p){const s=lsLoad(),x=lsPat(p,s.l),d=lsDetail(p,s.l),v=$('#view'),fmt=t=>new Date(t).toLocaleDateString(LOC,{day:'numeric',month:'short'});
 const sec=(t,h)=>'<div class="card lssec"><h2>'+t+'</h2>'+h+'</div>',none='<p class="mut">Noch keine Fehler erfasst.</p>';
 v.innerHTML='<div class="lsw lsd"><button class="bk" id="lsbk">← Meine Ränge</button><p class="kick">Mein Lernstand</p><h1 class="cmh1">'+lsTitle(p)+'</h1>'+
  '<p class="lsdh">'+lsChip(x.lvl)+lsPctTxt(x)+lsTr(x.trend)+'<span class="mut">'+lsRunden(x.n)+'</span></p>'+
  '<p><button class="p" id="lsgo">'+ICON.trend+'Dieses Muster üben</button></p>'+
  sec('Verlauf',lsHist(d.hist))+
  sec('Häufigste Fehler',d.rules.length?'<ol class="lsrl">'+d.rules.map(r=>'<li><span>'+esc(r.name)+' <span class="mut">('+r.n+' ×)</span></span>'+whyLink(r.id,{p,from:'ls'})+'</li>').join('')+'</ol>':none)+
  sec('Häufigste Problem-Welle',d.wave?'<p><b class="lsbig">Welle '+esc(d.wave.w)+'</b> <span class="mut">'+d.wave.n+' × bei Fehlern beteiligt</span></p>':none)+
  (d.conf.length?sec('Verwechslungen','<p>Du hältst es oft für: <b>'+d.conf.map(c=>lsTitle(c.k)+'</b> <span class="mut">('+c.n+' ×)</span>').join(', <b>')+'</p><p class="mut">Aus „Muster erkennen“ und „Blitz-Erkennen“.</p>'):'')+
  sec('Letzte Fehler',d.fails.length?'<div class="lsfl">'+d.fails.map((e,i)=>'<button class="lsfc" data-lsf="'+i+'" aria-label="Fehler vom '+fmt(e.t)+' vergrößern">'+lsMiniSvg(e,p)+'<span class="mut">'+fmt(e.t)+' · '+esc(lsMode(e.m))+'</span></button>').join('')+'</div>':none)+'</div>';
 $('#lsbk').onclick=()=>{window.scrollTo(0,0);mrBack(p)};$('#lsgo').onclick=()=>lsuStart(p);
 v.querySelectorAll('[data-lsf]').forEach(b=>b.onclick=()=>lsZoom(d.fails[+b.dataset.lsf],p));
 lsPull(()=>{if($('#view .lsd'))lsShow(p)})}
const lsMode=m=>(typeof FBN!=='undefined'&&FBN[m])||({own:'Eigenen Chart prüfen'})[m]||m;
// Verlauf als kleines Liniendiagramm (Prozentwert nach jedem Ergebnis), Linien bei „sicher“ und „gemeistert“
function lsHist(h){if(h.length<2)return '<p class="mut">'+LSLV.neu.s+'</p>';const W=320,H=96,L=30,Y=v=>8+(100-v)/100*(H-20),X=i=>L+i*(W-L-6)/(h.length-1);
 const ref=(v,t)=>'<line x1="'+L+'" x2="'+(W-6)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" class="lsref"/><text x="'+(L-4)+'" y="'+(Y(v)+3.5)+'" text-anchor="end" class="lsax">'+t+'</text>';
 return '<svg class="lshist" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Verlauf: zuletzt '+h[h.length-1].v+' %, davor '+h[0].v+' %">'+ref(0,'0')+ref(LS_CFG.sicherAb,LS_CFG.sicherAb)+ref(100,'100')+
  '<polyline points="'+h.map((q,i)=>X(i).toFixed(1)+','+Y(q.v).toFixed(1)).join(' ')+'" class="lsline"/><circle cx="'+X(h.length-1)+'" cy="'+Y(h[h.length-1].v)+'" r="3.5" class="lsdot"/></svg>'}
// Kleiner Chart eines Fehlers: Kurs, Wendepunkte mit Beschriftung, Problem-Welle hervorgehoben
function lsMiniSvg(e,p,big){const c=e.c;if(!c)return '';const W=big?640:200,H=big?360:110,pd=big?28:12,n=c.y.length,X=i=>pd+i*(W-2*pd)/Math.max(1,n-1),Y=y=>pd+(999-y)/999*(H-2*pd);
 const k=e.w&&c.b?c.b.indexOf(String(e.w)):-1,seg=k>0&&c.v[k-1]>=0&&c.v[k]>=0?[c.v[k-1],c.v[k]]:null;
 let s='<svg class="lsmini" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Chart: '+esc(lsTitle(p))+(e.w?', Problem-Welle '+esc(e.w):'')+'">';
 s+='<polyline class="lsml" points="'+c.y.map((y,i)=>X(i).toFixed(1)+','+Y(y).toFixed(1)).join(' ')+'"/>';
 if(seg)s+='<polyline class="lsmw" points="'+c.y.slice(seg[0],seg[1]+1).map((y,i)=>X(seg[0]+i).toFixed(1)+','+Y(y).toFixed(1)).join(' ')+'"/>';
 c.v.forEach((i,j)=>{if(i<0)return;const up=j>0&&c.y[i]>=c.y[c.v[j-1]]||j===0&&c.v[1]>=0&&c.y[i]<c.y[c.v[1]],x=X(i),y=Y(c.y[i]),l=c.b[j];
  s+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(big?4:2.5)+'" class="lsmp"/>';
  if(l&&l!=='0'&&(big||l.length<4))s+='<text x="'+x.toFixed(1)+'" y="'+(up?y-(big?10:5):y+(big?20:11)).toFixed(1)+'" text-anchor="middle" class="lsmt'+(seg&&j===k?' w':'')+'">'+esc(big?l:l.split(' ')[0])+'</text>'});
 return s+'</svg>'}
// Vollbild eines Fehlers mit „Runde nachspielen“ (gleicher Startwert wie ?chart=)
function lsZoom(e,p){if(!e)return;const o=document.createElement('div');o.className='fbo lszo';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','lszh');o.tabIndex=-1;
 const rl=(e.x||[]).map(id=>lsRuleName(id,p,e));
 o.innerHTML='<div class="fbo-in"><div class="fbo-top"><h2 id="lszh">'+esc(lsTitle(p))+'</h2><button class="fbx" aria-label="Schließen">'+ICON.x+'Schließen</button></div>'+
  '<p class="mut">'+new Date(e.t).toLocaleString(LOC,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' · '+esc(lsMode(e.m))+' · '+(e.r==='t'?'mit Tipps gelöst':'nicht gelöst')+'</p>'+
  '<div class="lszc">'+lsMiniSvg(e,p,true)+'</div>'+(e.w?'<p>Problem-Welle: <b>Welle '+esc(e.w)+'</b> (rot)</p>':'')+(rl.length?'<p>'+rl.map(esc).join('<br>')+'</p>':'')+
  (e.k?'<p><button class="p" id="lszr">Diese Runde nachspielen</button></p>':'')+'</div>';
 const y=window.scrollY,close=()=>{removeEventListener('keydown',key,true);o.remove();document.documentElement.classList.remove('fbo-on');window.scrollTo(0,y)};
 const key=ev=>{if(ev.key==='Escape'){ev.stopImmediatePropagation();close()}};
 o.querySelector('.fbx').onclick=close;o.onclick=ev=>{if(ev.target===o)close()};addEventListener('keydown',key,true);
 const r=o.querySelector('#lszr');if(r)r.onclick=()=>{close();fbLoad(fbB64(JSON.stringify({v:1,m:e.k.m,a:e.k.a,s:e.k.s,p:null,k:e.p})))};
 document.documentElement.classList.add('fbo-on');document.body.appendChild(o);o.focus({preventScroll:true})}
// ---- „Heute fällig“ (Teil 2, 05.12.2026): Karte auf der Startseite (Handy), im Rang-Blatt und im Lernstand; leer = nichts anzeigen
function lsDueHtml(){const d=lsDueList();if(!d.length)return '';const s=d.slice(0,LS_CFG.faelligMax);
 return '<section class="lsdue" data-g="lsdue" aria-label="Heute fällig"><span class="lsdt"><span class="lsdk">'+ico('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 3h6"/>')+'Heute fällig</span>'+
  '<b>'+(d.length===1?'1 Muster wiederholen':d.length+' Muster wiederholen')+'</b><span class="lsdl">'+s.map(x=>esc(lsTitle(x.p))).join(' · ')+(d.length>s.length?' · …':'')+'</span></span>'+
  '<button class="p lsdb" onclick="lsDueStart()">Wiederholen<span class="lsdn">'+(s.length===1?'1 Runde':s.length+' Runden')+'</span></button></section>'}
// Ein Klick: gemischte Serie, eine Runde je fälligem Muster (höchstens LS_CFG.faelligMax), abwechselnd „Chart durchzählen“ und „Fehler finden“
function lsDueStart(){const d=lsDueList().slice(0,LS_CFG.faelligMax);if(!d.length)return lernstand();if(typeof RKS!=='undefined'&&RKS)rkClose();lsuStart(null,d.map(x=>x.p))}
// ---- „Deine Woche“ (Teil 2): seit Montag, mit Vorwoche; Hinweis auf die Mitteilung am Sonntagabend (nur Konten)
function lsWeekHtml(){const w=lsWeek(),c=(v,t,s)=>'<div><b class="lstv">'+v+'</b><span>'+t+'</span>'+(s?'<span class="mut">'+s+'</span>':'')+'</div>';
 const lv=a=>a.map(x=>'<b>'+esc(lsTitle(x.p))+'</b> ('+t(LSLV[x.lvl].t)+')').join(', '); // ganze Sätze (31.12.2026, Lenny, Großtest: blieb auf Englisch deutsch)
 return '<div class="card lswk"><h2>Deine Woche</h2><p class="mut">Seit Montag'+(w.days?', an '+(w.days===1?'1 Tag':w.days+' Tagen')+' geübt':'')+'</p>'+
  '<div class="lswg">'+c(String(w.n),w.n===1?'Runde':'Runden','Vorwoche: '+w.prev)+c(w.pct==null?'–':w.pct+' %','beim 1. Versuch richtig')+c(w.top?esc(lsTitle(w.top.p)):'–','am meisten geübt',w.top?lsRunden(w.top.n):'')+'</div>'+
  (w.up.length?'<p class="lswu">'+ico(LSTR.up[1])+satz('Aufgestiegen: {0}',lv(w.up))+'</p>':'')+(w.down.length?'<p class="lswd">'+ico(LSTR.down[1])+satz('Abgerutscht: {0}',lv(w.down))+'</p>':'')+
  (!w.n?'<p class="mut">Diese Woche noch keine Runde. Schon eine Runde am Tag hält dein Wissen frisch.</p>':'')+
  (typeof CM_ON!=='undefined'&&CM_ON&&rkAcct()?'<p class="mut lswh">Jeden Sonntagabend als Mitteilung: Rang-Symbol → Mitteilungen → „Wochenrückblick“.</p>':'')+'</div>'}
// ---- „Gezielt üben“: abwechselnd „Chart durchzählen“ und „Fehler finden“ (mit der häufigsten Fehler-Regel), LS_CFG.serie Runden
// Seit Teil 2 auch gemischt („Heute fällig“): ps = Muster je Runde, mix = true; sonst ps = LS_CFG.serie-mal dasselbe Muster.
let LSU=null; // {p (Muster der laufenden Runde), ps, mix, rules {Muster: Regel}, i, n, res:[], before {Muster: {pct,lvl,n}}, cur: ID der beendeten Runde, expect: Runde startet gerade}
function lsuStart(p,list){const l=lsLoad().l,ps=list&&list.length?list.slice():Array(LS_CFG.serie).fill(p),before={},rules={};
 [...new Set(ps)].forEach(k=>{const x=lsPat(k,l);before[k]={pct:x.pct,lvl:x.lvl,n:x.n};rules[k]=lsTopRule(k)});
 LSU={p:ps[0],ps,mix:!!(list&&list.length),rules,i:0,n:ps.length,res:[],before,cur:null};$('#menu').hidden=false;lsuRound()}
function lsuRound(){const U=LSU;U.cur=null;U.p=U.ps[U.i];U.expect=true;lsuBar();window.scrollTo(0,0);
 try{if(U.i%2===0)count(PAT[U.p]);else findSub(U.p,FLV(),U.rules[U.p])}finally{U.expect=false}}
// lsRec meldet jede beendete Runde; gezählt wird nur die laufende Runde der Serie (gleiches Muster, Modus der Serie)
function lsuDone(e){const U=LSU;if(!U||U.cur||e.p!==U.p||!/^(count|find|find-schwer)$/.test(e.m))return;U.cur=e.i;U.res[U.i]=e.r;lsuBar()}
// „Nächster Chart“ (tutNext): in der Serie die nächste Runde bzw. das Ende
function lsuNext(){const U=LSU;if(!U||!U.cur)return false;U.i++;if(U.i>=U.n)lsuEnd();else lsuRound();return true}
function lsuStop(){LSU=null;lsuBar()}
function lsuBar(){const b=$('#lsub');if(!b)return;const U=LSU;b.hidden=!U||U.i>=U.n;if(b.hidden)return;
 b.innerHTML='<span class="lsut"><b>'+(U.mix?'Heute fällig':'Gezielt üben')+'</b> · <span>'+lsTitle(U.p)+'</span> · '+(U.i+1)+'/'+U.n+'</span><span class="lsud" aria-hidden="true">'+Array.from({length:U.n},(_,i)=>'<i class="'+(U.res[i]?'r-'+U.res[i]:i===U.i?'now':'')+'"></i>').join('')+'</span><button id="lsux">Beenden</button>';
 b.querySelector('#lsux').onclick=()=>{lsuStop();U.mix?lernstand():lernstand(U.p)}}
function lsuEnd(){const U=LSU,ok=U.res.filter(r=>r==='e').length,tp=U.res.filter(r=>r==='t').length;LSU=null;lsuBar();window.scrollTo(0,0);
 if(U.mix)return lsuEndMix(U,ok,tp);const x=lsPat(U.p,lsLoad().l);U.before=U.before[U.p];
 const side=(t,y)=>'<div class="lsba"><span class="lstl">'+t+'</span>'+lsChip(y.lvl)+(y.lvl==='neu'?'<span class="mut">'+LSLV.neu.s+'</span>':'<b class="lstv">'+y.pct+' %</b>')+'</div>';
 const dlt=x.lvl!=='neu'&&U.before.lvl!=='neu'?x.pct-U.before.pct:null; // Vergleich nur, wenn vorher schon genug Runden da waren
 $('#view').innerHTML='<div class="lsw lsue"><p class="kick">Gezielt üben · '+lsTitle(U.p)+'</p><h1 class="cmh1">Serie geschafft</h1>'+
  '<p>'+ok+' von '+U.n+' Runden beim ersten Versuch richtig'+(tp?', '+tp+' mit Tipps':'')+'.</p>'+
  '<div class="card lsvn">'+side('Vorher',U.before)+'<span class="lsarr" aria-hidden="true">'+ico('<path d="M5 12h14M13 6l6 6-6 6"/>')+'</span>'+side('Nachher',x)+'</div>'+
  (dlt!=null?'<p class="'+(dlt>0?'ok':dlt<0?'bad':'mut')+'">'+(dlt>0?'+'+dlt+' Prozentpunkte. Weiter so!':dlt<0?dlt+' Prozentpunkte. Schau dir die häufigsten Fehler im Lernstand an.':'Unverändert.')+'</p>':'')+
  '<p><button class="p" id="lsua">Noch eine Serie</button><button id="lsub2">Zum Lernstand</button></p></div>';
 $('#lsua').onclick=()=>lsuStart(U.p);$('#lsub2').onclick=()=>{window.scrollTo(0,0);lsShow(U.p)}}
// Ende der gemischten Serie: je Muster Ergebnis, Stufe und nächste Wiederholung
function lsuEndMix(U,ok,tp){const l=lsLoad().l,R={e:'richtig',t:'mit Tipps',f:'nicht gelöst'},left=lsDueList(l).length;
 const when=d=>!d?'':d.in<=0?'heute':d.in===1?'morgen':'in '+d.in+' Tagen';
 $('#view').innerHTML='<div class="lsw lsue lsuem"><p class="kick">Heute fällig</p><h1 class="cmh1">Wiederholung geschafft</h1>'+
  '<p>'+ok+' von '+U.n+' Runden beim ersten Versuch richtig'+(tp?', '+tp+' mit Tipps':'')+'.</p>'+
  // Seit 19.12.2026 (Lenny) ist jede Zeile ein Knopf (ganze Zeile samt Stufe, Pfeil rechts) und startet „Gezielt üben“ für dieses Muster
  '<div class="card"><ul class="lsmx">'+U.ps.map((p,i)=>{const x=lsPat(p,l),d=lsDue(p,l);return '<li><button class="lsrow" data-lsg="'+p+'" aria-label="'+esc(t('Gezielt üben: {0}',tx(lsTitle(p))))+'"><span class="lsn"><b>'+esc(lsTitle(p))+'</b><span class="mut">'+R[U.res[i]||'f']+
   ' · nächste Wiederholung '+when(d)+'</span></span><span class="lsv">'+lsChip(x.lvl)+(x.lvl==='neu'?'':'<b class="lspc">'+x.pct+' %</b>')+'</span>'+LSARR+'</button></li>'}).join('')+'</ul></div>'+
  '<p>'+(left?'<button class="p" id="lsua">Weiter wiederholen ('+left+' fällig)</button>':'<span class="ok">Für heute ist nichts mehr fällig.</span><br>')+'<button id="lsub2">Zu meinen Rängen</button></p></div>';
 $('#view').querySelectorAll('[data-lsg]').forEach(b=>b.onclick=()=>lsuStart(b.dataset.lsg));
 const a=$('#lsua');if(a)a.onclick=lsDueStart;$('#lsub2').onclick=()=>{window.scrollTo(0,0);lernstand()}}
// Verlässt man die Serie (anderer Bildschirm), endet sie. Kurz warten: „Fehler finden – Schwer“ zeigt erst „Lädt …“, „Warum?“ öffnet das Regelwerk.
const lsuOk=()=>{const v=$('#view');return !!(v.querySelector('.lsue')||v.querySelector('.tutbtn:not(.tpre)')&&FB&&/^(count|find|find-schwer)$/.test(FB.m)||PEEK&&PEEK.why&&v.querySelector('.learn')||/Lädt/.test(v.textContent.slice(0,200)))};
let LSUW=null;new MutationObserver(()=>{if(!LSU||LSU.expect||lsuOk())return;clearTimeout(LSUW);LSUW=setTimeout(()=>{if(LSU&&!LSU.expect&&!lsuOk())lsuStop()},1200)}).observe($('#view'),{childList:true});
