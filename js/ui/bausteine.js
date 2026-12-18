/* js/ui/bausteine.js – Design-Bausteine (DESIGN.md): $, Strich-Icons (ico, ICON), Regelstufen-Abzeichen (stufe, lvlNote), Tipp-Zeilen,
   Weiter-Knopf in die Leiste unten (MutationObserver), Kopfzeile (stats), Insel (isl), Einblendung (toast).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
const $=q=>document.querySelector(q);
// Neuaufbau eines Spielbildschirms ohne Verrutschen (26.11.2026, Lenny, nach Video vom iPhone: „bei jedem Punkt springt die Seite nach oben“).
// Ursache: #view wird bei jedem Punkt neu geschrieben; dabei ist die Seite kurz kürzer (der Chart wird erst danach gezeichnet bzw. Knöpfe
// über dem Chart fallen weg), und der Browser schneidet die Scrollposition ab. keepView(key, fn) hält #view während fn mindestens so hoch
// wie vorher und stellt danach die Scrollposition so her, dass der Chart an derselben Stelle im Bild steht. key = Runde: nur innerhalb
// derselben Runde wird ausgeglichen, ein neuer Bildschirm beginnt normal. Scrollt nie von selbst woandershin.
// Dazu Mindesthöhe über dem Chart: Der Abstand des Charts vom Anfang von #view wächst innerhalb einer Runde nur (Text, Knöpfe und Leisten darüber
// ändern ihre Höhe je Zustand). Wird es darüber kürzer, füllt ein leerer Abstandshalter (.kvsp) die Lücke, statt dass der Chart nach oben springt
// und die Scrollposition sich ändert. Neue Breite (Handy gedreht): neu messen.
// Ebenso wird die Seite innerhalb einer Runde nie kürzer (KVH): Wird es unter dem Chart kürzer (Rückmeldung, Leiste), füllt ein Abstandshalter
// am Ende von #view (.kvsp) auf. Sonst schneidet Safari die Scrollposition ab, wenn man ganz unten ist (im WebKit-Test 24 bzw. 76 px Sprung).
let KVKEY=null,KVTOP=0,KVW=0,KVH=0;
// Mindesthöhe des Aufgabentexts (#view .task) für alle Texte, die in dieser Runde vorkommen können (der längste zählt). So reserviert der Text
// seine Höhe von Anfang an, und der Chart darunter springt auch beim ersten längeren Text nicht (26.11.2026, Lenny).
function taskMin(variants){const t=$('#view .task');if(!t||!variants.length)return;const c=t.cloneNode(false);c.removeAttribute('id');
 c.style.cssText='position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:'+t.getBoundingClientRect().width+'px;min-height:0';t.parentNode.appendChild(c);
 let h=0;variants.forEach(v=>{c.innerHTML=v;h=Math.max(h,c.getBoundingClientRect().height)});c.remove();if(h>t.getBoundingClientRect().height+.5)t.style.minHeight=h+'px'}
function keepView(key,fn){const v=$('#view'),same=KVKEY===key&&v&&KVW===innerWidth,c0=same&&v.querySelector('.chart'),t0=c0?c0.getBoundingClientRect().top:null;
 const dh=()=>document.documentElement.scrollHeight;
 if(!same)KVTOP=KVH=0;else KVH=Math.max(KVH,dh());
 if(same)v.style.minHeight=v.offsetHeight+'px';
 try{return fn()}finally{KVKEY=key;KVW=innerWidth;
  const c1=v&&v.querySelector('.chart');
  if(c1){const off=()=>c1.getBoundingClientRect().top-v.getBoundingClientRect().top;let tp=off();
   if(KVTOP>tp+.5){const sp=document.createElement('div');sp.className='kvsp';sp.setAttribute('aria-hidden','true');sp.style.height=(KVTOP-tp)+'px';c1.before(sp);
    const d=off()-KVTOP;if(Math.abs(d)>.5)sp.style.height=Math.max(0,KVTOP-tp-d)+'px';tp=off()} // Außenabstände: einmal nachmessen
   KVTOP=Math.max(KVTOP,tp)}
  if(v)v.style.minHeight='';
  if(v&&same&&dh()<KVH-.5){const sp=document.createElement('div');sp.className='kvsp';sp.setAttribute('aria-hidden','true');v.appendChild(sp); // Seite nicht kürzer als vorher
   for(let i=0;i<2&&dh()<KVH-.5;i++)sp.style.height=((parseFloat(sp.style.height)||0)+KVH-dh())+'px'}
  if(c1&&t0!==null){const y=scrollY+c1.getBoundingClientRect().top-t0; /* vom aktuellen Wert aus: Safari verschiebt die Scrollposition schon beim Neuaufbau */if(Math.abs(scrollY-y)>.5)window.scrollTo(0,Math.max(0,y))}}}
// ---- Schritt-Fokus (17.12.2026, Lenny: am Handy musste man ständig selbst scrollen, viele Spieler steigen aus). Eine Hilfe für alle Modi:
// Ein Modus markiert das Feld des aktuellen Schritts mit stepAt(m,'name') (m = Rundenobjekt). Ändert sich Runde oder Schritt, holt stepSync
// (aus dem Beobachter unten) das Feld weich ins Bild, zusammen mit möglichst viel vom Chart (stepFocus). Neue bzw. geänderte Rückmeldung in #fb
// zählt ebenso als neuer Schritt. Nie gegen den Nutzer: hat er in den letzten STEPU ms selbst gescrollt (Finger, Mausrad, Tasten), passiert
// nichts; ein Tipp/Klick beendet das. Reduzierte Bewegung: springen statt gleiten. Im Tutorial steuert die Sprechblase das Scrollen.
let STEPN=0;const STEPID=new WeakMap(),STEP={k:'',fb:'',u:-1e9},STEPU=2500;
const stepAt=(m,s)=>' data-stp="'+s+'" data-sr="'+(STEPID.get(m)||(STEPID.set(m,++STEPN),STEPN))+'"';
addEventListener('touchmove',()=>{STEP.u=performance.now()},{passive:true,capture:true});
addEventListener('wheel',()=>{STEP.u=performance.now()},{passive:true,capture:true});
addEventListener('keydown',e=>{if(/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.key))STEP.u=performance.now()},true);
addEventListener('click',()=>{STEP.u=-1e9},true);
const stepReduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Unterkante des sichtbaren Bereichs: über der festen Leiste unten (.dock, #ewmbar, Tab-Leiste)
function stepBottom(){let b=innerHeight;document.querySelectorAll('.dock,#ewmbar,#tabs').forEach(d=>{if(!d.offsetHeight||getComputedStyle(d).position!=='fixed')return;const r=d.getBoundingClientRect();if(r.bottom>=innerHeight-2&&r.top<b)b=r.top});return b}
// el ganz ins Bild, dazu der Chart (o.chart, sonst #view .chart), wenn beides zusammen passt; sonst el ganz und vom Chart der angrenzende Teil.
// o.force: auch kurz nach eigenem Scrollen (Knopf „… wählen ↓“). Liefert die Verschiebung in px.
function stepFocus(el,o={}){if(!el||!el.isConnected||!el.getClientRects().length)return 0;
 if(!o.force&&(performance.now()-STEP.u<STEPU||typeof TUT!=='undefined'&&TUT))return 0;
 const top=8,bot=stepBottom()-8,av=bot-top,r=el.getBoundingClientRect(),c=o.chart===false?null:o.chart||$('#view .chart');
 let a=r.top,b=r.bottom;
 if(c&&c!==el&&!c.contains(el)&&!el.contains(c)&&c.getClientRects().length){const q=c.getBoundingClientRect(),A=Math.min(a,q.top),B=Math.max(b,q.bottom);
  if(B-A<=av){a=A;b=B}else if(r.height<av){if(q.top<r.top)a=b-av;else b=a+av}} // passt nicht zusammen: Feld an den Rand, Chart auf der anderen Seite
 let d=b-a>av||a<top?a-top:b>bot?b-bot:0;d=Math.round(d);
 if(Math.abs(d)>2)window.scrollTo({top:Math.max(0,scrollY+d),behavior:stepReduce()?'auto':'smooth'});return d}
// Aufräumen beim Ergebnis: der Abstandshalter am Ende (keepView, KVH) hielt die Seite lang, als Rückmeldung darunter leerer Platz (Bild 3, 17.12.2026)
function stepTrim(){const v=$('#view');if(!v)return;let l=v.lastElementChild;while(l&&l.classList.contains('kvsp')){const p=l.previousElementSibling;l.remove();l=p}KVH=0}
let STEPQ=0;
function stepSync(){STEPQ=0;const v=$('#view');if(!v)return;
 const f=v.querySelector('#fb:not([hidden])'),h=f&&f.textContent.trim()?f.innerHTML:'',el=v.querySelector('[data-stp]'),k=el?el.dataset.sr+':'+el.dataset.stp:'';
 if(h&&h!==STEP.fb){STEP.fb=h;STEP.k=k;if(f.querySelector('#nxt,.ok')||v.querySelector('.dock #nxt'))stepTrim();stepFocus(f);return}
 STEP.fb=h;if(!el||k===STEP.k)return;STEP.k=k;stepFocus(el,{chart:el.dataset.stp==='chart'?false:undefined})}
const stepSoon=()=>{if(!STEPQ)STEPQ=requestAnimationFrame(()=>requestAnimationFrame(stepSync))};
// Knopf „… wählen ↓“: Feld ins Bild holen (auch direkt nach eigenem Scrollen) und kurz aufleuchten lassen
function stepGo(sel){const b=typeof sel==='string'?$('#view '+sel):sel;if(!b)return;stepFocus(b,{force:true});b.classList.remove('ffping');void b.offsetWidth;b.classList.add('ffping')}
// ---- Hinweis im Chart beim Rundenstart (17.12.2026): kurzer Satz oben im Chart, verschwindet nach der ersten Aktion (Tipp/Klick irgendwo in #view).
// (click statt pointerdown: Wischen und Scrollen auf dem Chart zählen nicht als Aktion.) Bei Erstspielern (weniger als 3 gelöste Runden in diesem Modus) deutlicher (.chhint.on, blau). chHint(m, text, modus) liefert das HTML.
let CHHM=null;const CHHD=new WeakSet();
function chHint(m,txt,mo){if(CHHD.has(m)||typeof TUT!=='undefined'&&TUT)return'';CHHM=m;let n=99;try{n=((rLoad().mo||{})[MOMAP[mo]||mo]||{solved:0}).solved}catch(_){}
 return '<p class="chhint'+(n<3?' on':'')+'" role="note">'+txt+'</p>'}
// Weg nach der ersten Aktion: Klick oder kurzer Tipp (unter 10 px Bewegung) in #view. pointerup zusätzlich, weil Modi beim Drücken neu aufbauen
// (die Maus setzt den Punkt bei pointerdown, das Ziel des Klicks ist danach weg und der Klick kommt nie an).
function chHintOff(e){const h=$('#view .chhint');if(!h||!e.target.closest||!e.target.closest('#view'))return;if(CHHM)CHHD.add(CHHM);h.classList.add('off');setTimeout(()=>h.remove(),250)}
let CHHP=null;addEventListener('pointerdown',e=>{CHHP=[e.clientX,e.clientY]},true);
addEventListener('pointerup',e=>{if(CHHP&&Math.hypot(e.clientX-CHHP[0],e.clientY-CHHP[1])<10)chHintOff(e);CHHP=null},true);
addEventListener('click',chHintOff,true);
// ---- Chart am Handy (17.12.2026, Lenny): senkrecht wischen scrollt die Seite (touch-action pan-y), waagerecht bleibt für den Modus (Punkt ziehen,
// Chart verschieben), kurzes Tippen setzt Punkte. Hält der Modus die Geste (Punkt gegriffen: el._hold = true) oder liegen zwei Finger auf, wird das
// Scrollen unterbunden (touchmove preventDefault), dann gehören alle Richtungen dem Modus (Punkt ziehen, Zoom).
function chTouch(el){if(!el)return;el.style.touchAction='pan-y';if(el._cht)return;el._cht=1;
 const tm=e=>{if((el._hold||e.touches.length>1)&&e.cancelable)e.preventDefault()};
 el.addEventListener('touchmove',tm,{passive:false});
 // Zeichnet der Modus beim Ziehen neu (innerHTML), ist das berührte Element danach abgehängt: seine touchmove erreichen el nicht mehr.
 // Deshalb hört zusätzlich das berührte Element selbst mit.
 el.addEventListener('touchstart',e=>{const t=e.target;if(t&&t!==el&&!t._chtm){t._chtm=1;t.addEventListener('touchmove',tm,{passive:false});t.addEventListener('touchend',e=>{if(!e.touches.length)el._hold=false})}},{passive:true});
 const rel=()=>{el._hold=false};el.addEventListener('touchend',e=>{if(!e.touches.length)rel()});el.addEventListener('touchcancel',rel)}
// ---- Design-Bausteine (DESIGN.md): Strich-Icons (2 px, runde Enden), Regelstufen-Abzeichen, Tipp-Zeilen
const ico=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const ICON={
 book:ico('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>'),
 quiz:ico('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17h.01"/>'),
 medal:ico('<circle cx="12" cy="14" r="6"/><path d="M8 3l2.5 5M16 3l-2.5 5"/><path d="M12 11.5v5"/>'),
 bolt:ico('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
 count:ico('<polyline points="3,17 8,8 12,13 17,5 21,10"/><circle cx="8" cy="8" r="1.2"/><circle cx="17" cy="5" r="1.2"/>'),
 search:ico('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
 eye:ico('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
 layers:ico('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
 trend:ico('<polyline points="3,17 9,11 13,15 21,7"/><path d="M15 7h6v6"/>'),
 cal:ico('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>'),
 image:ico('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>'),
 warn:ico('<path d="M12 3.5L22 20.5H2z"/><path d="M12 10v5M12 17.8h.01"/>'),
 reset:ico('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
 chat:ico('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14.5h4"/>'), // Feedback (30.11.2026)
 x:ico('<path d="M6 6l12 12M18 6L6 18"/>'),
 expand:ico('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'), // „Vergrößern“ (04.12.2026)
 scan:ico('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><polyline points="7,15 10,11 12,13 16,8"/>'), // Eigenen Chart prüfen (30.11.2026)
 pad:ico('<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r=".8"/><circle cx="17.5" cy="13" r=".8"/>'), // Spielmodi
 users:ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>'), // Community (30.11.2026)
 bulb:ico('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>')};
const tipLine=t=>t.startsWith('Tipp')?'<p class="tip">'+ICON.bulb+'<span>'+t+'</span></p>':'<p>'+t+'</p>'; // Tipps mit Glühbirne
const stufe=s=>'<span class="stufe s-'+s+'">'+{regel:'Regel',warn:'Warnsignal',faust:'Faustregel'}[s]+'</span>';
const lvlNote=(X,id)=>{const o=X.rules[id].lvl==='o';return '<p class="rnote '+(o?'f':'w')+'">'+stufe(o?'faust':'warn')+tagIn(X,id,'(',') ')+mt(X.rules[id].ex)+whyLink(id,{Q:X,lv:o?'f':'w'})+'</p>'};
// „Nächster Chart“/„Weiter“ wandert in die feste Leiste unten, damit es am Handy ohne Scrollen erreichbar ist
// Neu erscheinende Weiter-Buttons sind kurz gesperrt, damit ein schnelles Doppeltippen die Rückmeldung nicht überspringt
const lockTap=b=>{if(!b||b.dataset.lk)return;b.dataset.lk=1;b.style.pointerEvents='none';setTimeout(()=>b.style.pointerEvents='',450)};

new MutationObserver(()=>{const n=$('#view #nxt'),d=$('#view .dock');
 if(n&&d&&!d.contains(n)){d.querySelectorAll('button:disabled').forEach(b=>b.hidden=true);d.prepend(n)}
 // Ergebnis-Leiste aufräumen (14.12.2026, Lenny): Steht „Nächster Chart“ in der Leiste, bleiben nur er, „Tatsächlichen Verlauf zeigen“ (#real) und Text
 // (Punkte). Alte Knöpfe der Runde (Prüfen, Ich weiß nicht, Rückgängig, Neu setzen …) verschwinden ganz, auch wenn sie noch nicht gesperrt sind.
 if(n&&d&&d.contains(n))d.querySelectorAll(':scope>button').forEach(b=>{if(b!==n&&!(b.id==='real'&&!b.disabled)&&!b.hidden)b.hidden=true});
 lockTap(n);lockTap($('#view #qn'));
 stepSoon(); // Schritt-Fokus: Rückmeldung bzw. neuer Schritt ins Bild (17.12.2026; vorher hier scrollIntoView nur für #fb)
}).observe(document.getElementById('view'),{childList:true,subtree:true});
function stats(){if(TUT)return;saveProgress(); // Tutorial: Anzeige bleibt (Punkte zählen dort nicht)
rkBtn(); // Rang-Symbol in der Kopfzeile (30.11.2026); Level, Punkte, Serie stehen im Rang-Blatt
 const p=$('#pt'),r=$('#sr'),l=$('#rklv');if(p)p.textContent=st.pts;if(r)r.textContent=st.streak;if(l)l.textContent=lvNow();}
// Startseite (DESIGN.md, Abschnitt 4 und 5): Modi als Inseln an den Bildschirmrändern, in der Mitte Leitsatz und Tagesaufgabe,
// dahinter der impulsive Hintergrund-Chart. Links Lernen, Quiz, Ränge (Handy: auch Blitz), rechts die Übungsmodi, unten die Prognose
// (Desktop: auch Blitz). Neue Modi bekommen ebenfalls eine Insel.
const isl=(icon,title,desc,act,extra)=>(act?'<button class="isl" aria-label="'+title+': '+desc+'" onclick="'+act+'">':'<div class="isl">')+'<span class="ico">'+ICON[icon]+'</span><b>'+title+'</b><span class="d">'+desc+'</span>'+(extra||'')+(act?'</button>':'</div>');
function toast(html){if(TUT)return; // keine Rang-Meldungen aus der Übungsrunde
let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}
 t.innerHTML=html;t.className='show';clearTimeout(t.tm);t.tm=setTimeout(()=>t.className='',4500);t.onclick=()=>t.className='';}
