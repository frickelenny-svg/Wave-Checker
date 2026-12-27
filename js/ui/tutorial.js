/* js/ui/tutorial.js – Kurz-Tutorials „So geht's“ (TUTDEF, tutStart, tutTick, tutEnd), Texte aus tutorials.json. Siehe CLAUDE.md.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- Kurz-Tutorials „So geht's“ (18.11.2026, Lenny; DESIGN.md „Tutorial“). Texte: tutorials.json, hier nur die Technik.
// Seit 27.12.2026 (Lenny) kommt davor ein Blatt mit kurzem Clip (tutBlatt).
// Startet nie von selbst, nur über den Knopf „So geht's“ oben rechts im Spielbildschirm jedes Modus (beim ersten Besuch pulsiert er einmal,
// gemerkt in waveChecker.tutSeen). Jeder Schritt zeigt auf ein echtes Element der App (TUTDEF). Fehlt es, wird der Schritt übersprungen.
// Schritte mit Handlung (done/click) zeigen einmal eine Hand und warten, bis der Spieler es selbst gemacht hat.
// Sandbox: Die Tutorial-Runde nutzt festen Zufall (seeded), am Ende werden Punkte, Serie und der ganze localStorage zurückgesetzt.
// Danach startet eine normale Runde (bei Quiz und Blitz die unterbrochene, falls vorhanden). Testzugriff: TUTS(), tests/tutorial.js.
// Seit 05.12.2026 (Lenny): Knopf auch in den Vorstufen (tutPre), offene Übungsrunde nach „Los geht's“ weiterspielen, Blase verdeckt ihr Ziel nie (tutFit/tutPlace).
let TUT=null,TUTCTX=null,TUTJ=null;
const TUTKEY='waveChecker.tutSeen',TUTFB={knopf:"So geht's",weiter:'Weiter',ueberspringen:'Überspringen',los:"Los geht's",jetzt_du:'Jetzt du.',
 fehler_laden:'Das Tutorial konnte nicht geladen werden. Prüfe die Internetverbindung.',keine_punkte:'keine Punkte (Übungsrunde)',
 weiter_zaehlen:'Mach jetzt weiter, deine Punkte bleiben stehen.'}; // nur falls tutorials.json fehlt
const tutTxt=k=>(TUTJ&&typeof TUTJ[k]==='string'?TUTJ[k]:TUTFB[k]);
async function tutLoad(){if(TUTJ)return true;try{const r=await fetch(LANG==='en'?'tutorials.en.json':'tutorials.json',{cache:'no-cache'}) /* Englisch seit 08.12.2026 */;if(!r.ok)throw new Error(r.status);TUTJ=await r.json();
 document.querySelectorAll('.tutbtn span').forEach(s=>s.textContent=tutTxt('knopf'));return true}catch(_){return false}}
// Jeder Spielbildschirm meldet sich hier an: Tutorial-Schlüssel, normale neue Runde, Daten der Runde für die Ziele (R, m …)
function tutCtx(key,restart,data){TUTCTX={key,restart,data:data||{}}}
// ---- Vorstufen und Fortsetzen (05.12.2026, Lenny). Die Auswahl von Muster bzw. Schwierigkeit (pick, recognize, pathBlitz, Blitz- und Prognose-
// Schwierigkeit) meldet sich mit tutPre(modus, zurück) an; der Knopf steht dann oben rechts in der Karte (.tutpre, Klasse .tpre) und startet das
// Tutorial der zuletzt gewählten Schwierigkeit. Zuletzt gewählte Einstellung je Modus: localStorage waveChecker.tutLast (tutSet beim Start aus der
// Vorstufe). „Los geht's“: Ist die Übungsrunde noch offen, spielt man sie weiter (zählt dann wie eine normale Runde); sonst startet tutNorm eine
// normale Runde mit der zuletzt gewählten Einstellung. Danach führt „Nächster Chart“ der fortgesetzten Runde ebenfalls dorthin (tutNext, TUTNX).
let TUTNX=null;
const TUTLS='waveChecker.tutLast',TUTMODE={count:'count',find:'find','find-schwer':'find',sub:'sub',recog:'recog','recog-schwer':'recog',progn:'progn','progn-schwer':'progn',blitz:'blitz'};
const TUTCONT=['count','recog-schwer','sub','progn','progn-schwer']; // Modi mit gesetzten Punkten: die Übungsrunde lässt sich zu Ende spielen
const tutLs=()=>{try{return JSON.parse(localStorage.getItem(TUTLS))||{}}catch(_){return{}}};
function tutSet(mode,v){if(TUT)return;const o=tutLs();o[mode]=v;try{localStorage.setItem(TUTLS,JSON.stringify(o))}catch(_){}}
function tutNorm(mode){const v=tutLs()[mode],k=typeof v==='string'&&PAT[v]?v:'imp';
 return({count:()=>count(PAT[k]),find:()=>go('find',k),sub:()=>sub(k),recog:()=>v==='s'?recogHard():recogNormal(),
  progn:()=>progn(v&&v.a||undefined,v&&v.l==='schwer'?'schwer':'leicht'),blitz:()=>blitz(v&&v.o==='all'?'all':'easy',v&&BZLV[v.l]?v.l:'leicht')})[mode]}
function tutPre(mode,back){TUTNX=null;const v=tutLs()[mode];
 const key=mode==='find'?(FLV()==='schwer'?'find-schwer':'find'):mode==='recog'?(v==='s'?'recog-schwer':'recog'):mode==='progn'?(v&&v.l==='schwer'?'progn-schwer':'progn'):mode;
 TUTCTX={key,pre:mode,back,restart:()=>tutNorm(mode)(),data:{}}}
function tutNext(f){if(typeof lsuNext==='function'&&lsuNext())return;const g=TUTNX;TUTNX=null;(g||f)()} // lsuNext: „Gezielt üben“ im Lernstand führt zur nächsten Runde der Serie (05.12.2026)
const tutFin=()=>{const n=$('#view #nxt');return !!(n&&/Nächster/.test(n.textContent))}; // Runde abgeschlossen („Nächster Chart“ steht da)
const tutCont=T=>TUTCONT.includes(T.ctx.key)&&!tutFin();
const TD=()=>(TUTCTX&&TUTCTX.data)||{},tutOn=s=>!!$('#view '+s);
const tutRes=()=>!!$('#view #fb:not([hidden]) .ok, #view #fb:not([hidden]) .bad'); // Ergebnis nach Prüfen/Auswerten steht da
// Bildschirmpunkt des Kurses an Kerze i (einfache Charts: erste Linie im SVG ist der Kurs)
function tutSvgPt(i){const s=$('#view #svg'),pl=s&&s.querySelector('polyline');if(!pl||i==null)return null;const q=pl.getAttribute('points').split(' ')[i];if(!q)return null;
 const [x,y]=q.split(',').map(Number),r=s.getBoundingClientRect(),vb=s.viewBox.baseVal;return{x:r.left+x/vb.width*r.width,y:r.top+y/vb.height*r.height}}
// „Wie geht es weiter?“: Zeit t (Stunden) und Preis p auf dem Bildschirm, im Chart gehalten
function tutPgPt(t,p){const s=$('#pgc #svg');if(!s||!PGS)return null;const r=s.getBoundingClientRect();
 return{x:Math.max(r.left+14,Math.min(r.right-14,r.left+PGS.X(t))),y:Math.max(r.top+14,Math.min(r.bottom-34,r.top+PGS.Y(p)))}}
function tutZone(){const s=$('#pgc #svg');if(!s||!PGS)return null;const r=s.getBoundingClientRect(),x=Math.max(r.left,Math.min(r.right-40,r.left+PGS.X(PGS.R.mp[PGS.cut]+.5)));
 return{left:x,top:r.top,right:r.right,bottom:r.bottom,width:r.right-x,height:r.height}}
const tutCard=s=>()=>{const e=$('#view '+s);return e&&e.closest('.card')};
const TUTZW=()=>ZW.findIndex(z=>z.pats.includes(TD().P.key));
// Ziele je Modus. mark: Element, an dem der Spielbildschirm erkannt wird; anchor: wohin der Knopf kommt (sonst oben rechts in #view).
// Schritt: el (Selektor, Funktion → Element oder Rechteck), hand (wohin die Hand tippt), done (Bedingung) bzw. click (Tipp aufs Ziel),
// allow (weitere erlaubte Elemente), opt (erscheint nur, wenn es passt), wait (ms, so lange auf das Element warten).
const TUTEASY={id:'einsteiger',name:'Einsteiger',keys:['imp','zig','fr','fe','fru']};
const tutRecogPts={el:'#view .chart',hand:()=>{const d=TD();return d.R&&tutSvgPt(d.R.piv[Math.min(d.m.sel.length,d.R.piv.length-1)])},
 done:()=>{const d=TD(),z=ZW[d.m.z];return !!z&&d.m.sel.length>=z.labels.length}};
const tutRecogSteps={zaehlweise:{el:tutCard('[data-z]'),hand:()=>'[data-z="'+TUTZW()+'"]',done:()=>tutOn('[data-z].on')},
 punkte:tutRecogPts,pruefen:{el:'#chk',hand:'#chk',done:tutRes},
 bonus:{el:()=>$('#view [data-b]')&&$('#view #fb'),opt:1,hand:()=>'[data-b="'+TD().P.key+'"]',done:()=>!tutOn('[data-b]')},
 ergebnis:{el:'#fb'}};
const TUTDEF={
 count:{mark:'#chk',start:()=>count(PAT.imp),steps:{
  punkt:{el:'#view .chart',hand:()=>tutSvgPt(TD().R.piv[0]),done:()=>TD().m.sel.length>=1},
  rest:{el:'#view .chart',hand:()=>{const d=TD();return tutSvgPt(d.R.piv[Math.min(d.m.sel.length,d.n-1)])},done:()=>TD().m.sel.length>=TD().n},
  pruefen:{el:'#chk',hand:'#chk',done:tutRes},
  tipp:{el:'#tip',opt:1,hand:'#tip',click:1},
  ergebnis:{el:'#fb'}}},
 find:{mark:'[data-w]',start:()=>findSub('imp','leicht'),steps:{
  chart:{el:'#view .chart'},
  welle:{el:'#view .ffw',hand:()=>'[data-w="'+FFS.wv+'"]',done:()=>tutOn('[data-w].on')},
  regel:{el:'#view .ffw2',hand:()=>'[data-r="'+FFS.id+'"]',done:()=>tutOn('[data-r].on')},
  auswerten:{el:'#go',hand:'#go',done:tutRes},
  ergebnis:{el:'#fb'}}},
 'find-schwer':{mark:'[data-w]',start:()=>findSub('imp','schwer'),steps:{
  chart:{el:'#view .chart',wait:6000},
  welle:{el:'#view .ffw',hand:()=>'[data-w="'+FFS.wv+'"]',done:()=>tutOn('#fft:not(:disabled)')},
  text:{el:'#view .ffw2',hand:'#fft',allow:'#go',done:tutRes},
  ergebnis:{el:'#fb'}}},
 recog:{mark:'[data-k]',start:()=>recogNormal('imp'),steps:{
  chart:{el:'#view .chart'},
  muster:{el:tutCard('[data-k]'),hand:()=>'[data-k="'+TD().P.key+'"]',done:()=>tutOn('[data-k].on')},
  antworten:{el:'#go',hand:'#go',done:()=>tutOn('#nxt')},
  ergebnis:{el:'#fb'}}},
 'recog-schwer':{mark:'[data-z]',start:()=>recogHard(null,undefined,'imp'),steps:tutRecogSteps},
 daily:{mark:'[data-z]',start:()=>tutDaily(),steps:{aufgabe:{el:'#view > .kick'},...tutRecogSteps}},
 sub:{mark:'#chk',start:()=>sub('imp'),steps:{
  haupt:{el:'#view .chart',hand:()=>{const d=TD();return tutSvgPt(d.R.mp[Math.min(d.m.sel.length,d.R.mp.length-1)])},done:()=>{const d=TD();return d.m.s>0||d.m.sel.length>=d.stages[0].labels.length}},
  pruefen:{el:'#chk',hand:'#chk',done:tutRes},
  tipp:{el:'#tip',opt:1,hand:'#tip',click:1},
  weiter:{el:()=>TD().m.s===0&&$('#view #nxt'),opt:1,hand:'#nxt',click:1},
  ende:{el:'#view .chart'}}},
 blitz:{mark:'#bz',anchor:'#bz .bzhead',start:()=>blitz(TUTEASY,'leicht'),steps:{
  chart:{el:'#view .bzc'},
  antwort:{el:'#view .bzans',hand:()=>'[data-bz="'+TD().P.key+'"]',done:()=>tutOn('[data-bz]:disabled')},
  ergebnis:{el:'#view .bzc'},
  runde:{el:'#view .bzhead'}}},
 progn:{mark:'#pgc',start:()=>progn('imp','leicht'),steps:{
  aufgabe:{el:'#view > .task'},
  zaehlweise:{el:'#view .pgk',hand:()=>{const t=PGS.truth()[0];return '[data-ch="'+(t?t.kind:'N')+'"]'},done:()=>Object.keys(PGS.m.ch).length>0},
  punkt:{el:'#pgc',hand:()=>{const t=PGS.truth()[0],q=t&&t.pts[0];return q&&tutPgPt(q.t,q.p)},done:()=>PGS.m.pts.length>=1},
  zeit:{el:'#pgc .pgtf'},
  pruefen:{el:'#view .dock'}}},
 'progn-schwer':{mark:'#pgc',start:()=>{try{localStorage.setItem('waveChecker.pgTools','1')}catch(_){}progn('imp','schwer')},steps:{
  zaehlweise:{el:'#view .pgbar',hand:'[data-fz="N"]',click:'[data-fz]'},
  punkt:{el:'#pgc',hand:()=>{const R=PGS.R,n=PGS.FR().pts.length,t=R.mp[Math.min(n,R.mp.length-1)];return tutPgPt(t,R.pr[t])},done:()=>PGS.FR().pts.length>=2},
  werkzeug:{el:'#pgc .pgtool',hand:'[data-md="sel"]',done:()=>PGS.mode()==='sel'},
  auswahl:{el:'#pgc',hand:()=>{const q=PGS.FR().pts[0];return q&&tutPgPt(q.t,q.p)},done:()=>PGS.FR().sel!=null},
  zeit:{el:'#pgc .pgtf'},
  zone:{el:tutZone}}},
 quiz:{mark:'[data-a]',start:async()=>{if(!await qReady())return;const qs=QZ.filter(q=>q.typ==='mc').slice(0,5);quizAsk({cat:null,qs:qs.length?qs:QZ.slice(0,5),i:0,res:[]})},steps:{
  antwort:{el:tutCard('[data-a]'),hand:()=>'[data-a="'+TD().q.richtig+'"]',done:()=>tutOn('[data-a].on')},
  antworten:{el:'#qg',hand:'#qg',done:()=>tutOn('#qn')},
  erklaerung:{el:tutCard('#qr')},
  runde:{el:'#view > .kick'}}}};
// Tagesaufgabe zum Üben: fester Beispielchart statt des echten Tages, nichts wird gespeichert
function tutDaily(){const P=PAT.imp,J=(TUTJ.modi.daily||{});
 recogHard({P,R:makeRound(P,null),no:'1',tries:0,tips:0,z:null,sel:null,fb:'',save(){},solvedNow(){},
  finish(r){$('#view').innerHTML='<p class="kick">'+esc(J.titel||'Tagesaufgabe')+'</p><div class="card" id="fb"><p class="'+(r.solved?'ok':'bad')+'">'+esc(r.solved?J.geloest||'Gelöst!':J.nicht_geloest||'Diesmal nicht gelöst.')+'</p><p class="mut">'+esc(J.abschluss||'')+'</p></div>'}})}
// Knopf „So geht's“ einsetzen, sobald ein Spielbildschirm steht (nach jedem Neuzeichnen von #view)
const TUTICO=ico('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8"/><path d="M12 17.3h.01"/>');
function tutBtn(){const v=$('#view'),c=TUTCTX,d=c&&TUTDEF[c.key],pre=!!(d&&c.pre&&$('#view .tutpre')),ok=!!(d&&(pre||!c.pre&&$('#view '+d.mark)));
 v.classList.toggle('tutok',ok&&!pre&&!d.anchor);if(!ok||TUT)return;
 const host=pre?$('#view .tutpre'):d.anchor?$(d.anchor):v;if(!host||[...host.children].some(e=>e.classList.contains('tutbtn')))return;
 const b=document.createElement('button');b.type='button';b.className='tutbtn'+(pre?' tpre':'');b.title='Kurz-Tutorial zu diesem Modus';
 b.innerHTML=TUTICO+'<span>'+esc(tutTxt('knopf'))+'</span>';b.onclick=()=>tutBlatt(b);
 if(d.anchor&&!pre)host.insertBefore(b,host.querySelector('#bzx'));else host.insertBefore(b,host.firstChild);
 let s={};try{s=JSON.parse(localStorage.getItem(TUTKEY))||{}}catch(_){} // beim ersten Besuch des Modus einmal pulsieren
 if(!s[c.key]){s[c.key]=1;try{localStorage.setItem(TUTKEY,JSON.stringify(s))}catch(_){}b.classList.add('pulse')}}
new MutationObserver(tutBtn).observe($('#view'),{childList:true});
// ---- Blatt mit Clip vor dem Tutorial (27.12.2026, Lenny): „So geht's“ öffnet zuerst dieses Blatt (Titel, Clip in Schleife aus js/ui/tutorial-animationen.js,
// ein Satz, zwei Knöpfe). „Selbst ausprobieren“ startet die Übungsrunde (tutStart), „Überspringen“, Esc und die Zurück-Geste schließen es; die laufende Runde
// bleibt stehen, wie sie ist (Blitz hält seine Uhr an, bzPause). „Eigenen Chart prüfen“ hat keine Übungsrunde: tutOwn. Speichert und zählt nichts.
const TUTKURZ={count:'Setz die Punkte an die Wendepunkte und lass deine Zählung prüfen.',find:'Eine Welle verstößt gegen eine Regel. Finde sie und nenne die Regel.',
 recog:'Sieh dir den Chart an und wähle das passende Muster.',daily:'Jeden Tag derselbe Chart für alle. Drei Versuche, eine Serie.',sub:'Erst die großen Wellen, dann ihr Innenleben.',
 blitz:'Der Chart ist nur ein paar Sekunden zu sehen.',progn:'Plane die fehlenden Wellen so, dass keine Regel bricht.',quiz:'Fünf Fragen zum Regelwerk, mit kurzer Erklärung.',
 own:'Screenshot hochladen, Zählung setzen, Regeln prüfen lassen.'};
const tutClip=k=>k.replace('-schwer',''); // Schwer nutzt denselben Clip
let TUTB=null; // offenes Blatt
async function tutBlatt(von){if(TUT||TUTB||!TUTCTX)return;const k=TUTCTX.key;
 if(!await tutLoad()||!TUTJ.modi||!TUTJ.modi[k])return toast(esc(tutTxt('fehler_laden')));
 if(!TUT&&!TUTB&&TUTCTX&&TUTCTX.key===k)tutZeig(k,von,TUTJ.modi[k].titel||'',t('Selbst ausprobieren'),tutTxt('ueberspringen'),()=>tutZu(tutStart))}
// Startansicht von „Eigenen Chart prüfen“. Der Tipp auf das Dateifeld muss sofort kommen: Safari öffnet die Auswahl nur direkt aus dem Tipp heraus
function tutOwn(von){if(!TUT&&!TUTB)tutZeig('own',von,t('Eigenen Chart prüfen'),t('Eigenen Chart hochladen'),t('Schließen'),()=>{const f=$('#ocfile');if(f)f.click();tutZu()})}
const tutOwnBtn=()=>'<button type="button" class="tutbtn tpre tutown" onclick="tutOwn(this)">'+TUTICO+'<span>'+esc(tutTxt('knopf'))+'</span></button>'; // .tpre: zählt nicht als Spielbildschirm
function tutZeig(key,von,titel,ja,nein,start){const k=tutClip(key),s=t(TUTKURZ[k]),o=document.createElement('div'),t0=performance.now();
 o.className='cmsheet tutb';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','tutbh');o.dataset.clip=k;
 o.innerHTML='<div class="cmsh-in"'+SPRLRN+'><h2 id="tutbh">'+esc(titel)+'</h2><canvas width="640" height="420" role="img" aria-label="'+esc(s)+'"></canvas><p>'+esc(s)+'</p>'+
  '<div class="tutbk"><button type="button" class="p" data-tb="ja">'+esc(ja)+'</button><button type="button" data-tb="nein">'+esc(nein)+'</button></div></div>';
 const B=TUTB={o,von,y:window.scrollY,clip:null,hist:false,zu:false,weiter:$('#view #bz')?bzPause():null};
 o.querySelector('[data-tb="ja"]').onclick=start;o.querySelector('[data-tb="nein"]').onclick=()=>tutZu();
 o.onclick=e=>{if(e.target===o&&performance.now()-t0>400)tutZu()}; // Tipp daneben schließt (wie beim Rang-Blatt), ein Doppeltipp auf „So geht's“ nicht
 B.key=e=>{e.stopPropagation(); // Tasten erreichen die Runde dahinter nicht
  if(e.key==='Escape'){e.preventDefault();tutZu()}
  else if(e.key==='Tab'){const L=[...o.querySelectorAll('button')],a=document.activeElement,z=e.shiftKey?L[0]:L[L.length-1];if(a===z||!o.contains(a)){e.preventDefault();(e.shiftKey?L[L.length-1]:L[0]).focus()}}};
 B.pop=()=>{if(!B.zu)tutWeg(B);if(B.fertig)B.fertig();else tutNach(B)};
 addEventListener('keydown',B.key,true);addEventListener('popstate',B.pop);
 document.body.appendChild(o);document.documentElement.classList.add('fbo-on');o.querySelector('[data-tb="ja"]').focus({preventScroll:true});
 // Eintrag im Verlauf für die Zurück-Geste (wie im Cheat Sheet); „manual“, damit der Browser beim Zurück nicht selbst scrollt
 try{B.sr=history.scrollRestoration;history.scrollRestoration='manual';history.pushState({...(history.state||{}),tb:1},'');B.hist=true}catch(_){}
 const los=()=>{if(TUTB===B&&!B.zu&&!B.clip)B.clip=TA.play(o.querySelector('canvas'),k,LANG)}; // erst die Schriften, sonst springt der Text (höchstens 1,5 s warten)
 Promise.race([Promise.all(['800 27px "Bricolage Grotesque"','700 22px "DM Sans"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).then(los,los)}
// Schließen: Clip stoppen und Blatt sofort weg, dann den Verlaufseintrag zurücknehmen und erst danach weiter (then: Übungsrunde, sonst zurück zur Runde)
function tutWeg(B){B.zu=true;if(B.clip)B.clip.stop();removeEventListener('keydown',B.key,true);B.o.remove();document.documentElement.classList.remove('fbo-on')}
function tutNach(B,then){if(TUTB!==B)return;TUTB=null;clearTimeout(B.to);removeEventListener('popstate',B.pop);try{if(B.sr)history.scrollRestoration=B.sr}catch(_){}
 window.scrollTo(0,B.y);if(then)return then();if(B.weiter)B.weiter();const b=document.contains(B.von)?B.von:$('#view .tutbtn');if(b)b.focus({preventScroll:true})}
function tutZu(then){const B=TUTB;if(!B||B.zu)return;tutWeg(B);B.fertig=()=>tutNach(B,then);if(!B.hist)return B.fertig();history.back();B.to=setTimeout(B.fertig,600)}
async function tutStart(){if(TUT||!TUTCTX)return;const ctx=TUTCTX,d=TUTDEF[ctx.key];
 if(!await tutLoad()||!TUTJ.modi||!TUTJ.modi[ctx.key])return toast(esc(tutTxt('fehler_laden')));
 const J=TUTJ.modi[ctx.key],snap=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);snap.push([k,localStorage.getItem(k)])}}catch(_){}
 if(DRAG)DRAG();if(GEST)GEST();BZ++;$('#view').classList.remove('fft-typing');
 const ov=document.createElement('div');ov.className='tut';
 ov.innerHTML='<div class="tut-spot" hidden></div><div class="tut-rip"></div><div class="tut-hand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 9.5V4a2 2 0 0 0-4 0v10l-1.6-1.6a2 2 0 0 0-2.8 2.8l3.6 3.6C6.7 20.3 8.4 22 12 22h2a8 8 0 0 0 8-8v-3a2 2 0 0 0-4 0v-1a2 2 0 0 0-4 0V9a2 2 0 0 0-4 0z"/><path d="M14 10v1M18 11v1"/></svg></div>'+
  '<div class="gd-bub tut-bub" role="dialog" aria-live="polite" aria-labelledby="tutTxt" hidden><span class="gd-arr"></span><p class="tut-h"></p><p id="tutTxt"'+SPRLRN+'></p><p class="tut-do"></p><p class="tut-end"'+SPRLRN+' hidden></p>'+
  '<div class="gd-row"><span class="gd-n"></span><button type="button" class="gd-skip">'+esc(tutTxt('ueberspringen'))+'</button><button type="button" class="p gd-next">'+esc(tutTxt('weiter'))+'</button></div></div>';
 document.body.appendChild(ov);document.body.classList.add('tut-on');
 TUT={ctx,d,J,L:(Array.isArray(J.schritte)?J.schritte:[]).filter(s=>s&&d.steps[s.id]&&typeof s.text==='string'),i:-1,snap,pts:st.pts,streak:st.streak,rnd:Math.random,shown:0,ov,ids:[]};
 ov.querySelector('.tut-h').textContent=tutTxt('knopf')+' · '+(J.titel||'');
 ov.querySelector('.gd-next').onclick=()=>tutGo(TUT.i+1);ov.querySelector('.gd-skip').onclick=()=>tutEnd();
 ['pointerdown','mousedown','click','dblclick','contextmenu'].forEach(t=>addEventListener(t,tutBlock,true));addEventListener('keydown',tutKey,true);
 Math.random=seeded('tutorial '+ctx.key); // fester Beispielchart
 try{await d.start()}catch(e){console.error(e);return tutEnd()}
 if(!TUT)return;window.scrollTo(0,0);tutGo(0);TUT.iv=setInterval(tutTick,120);}
function tutGo(i){const T=TUT;if(!T)return;clearTimeout(T.nx);if(i>=T.L.length)return tutEnd('los');
 const s=T.L[i],d=T.d.steps[s.id];T.i=i;T.c={s,d,act:!!(d.done||d.click),t0:performance.now(),seen:false,hand:false,done:false,clk:false};
 T.ov.querySelector('.tut-bub').hidden=true;T.ov.querySelector('.tut-bub').classList.remove('in');T.ov.querySelector('.tut-spot').hidden=true;
 T.ov.querySelector('.tut-hand').classList.remove('go');T.ov.querySelector('.tut-rip').classList.remove('go');tutTick();}
function tutEl(e){try{e=typeof e==='function'?e():e;if(typeof e==='string')e=$(e.startsWith('#view')?e:'#view '+e)||$(e);
 if(!e)return null;if(e.getBoundingClientRect){const r=e.getBoundingClientRect();return r.width||r.height?e:null}return e}catch(_){return null}}
const tutRect=e=>e.getBoundingClientRect?e.getBoundingClientRect():e;
function tutPt(h){try{let v=typeof h==='function'?h():h;if(typeof v==='string')v=$('#view '+v)||$(v);if(!v)return null;
 if(v.getBoundingClientRect){const r=v.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2}:null}return isFinite(v.x)&&isFinite(v.y)?v:null}catch(_){return null}}
function tutTick(){const T=TUT;if(!T||!T.c)return;const c=T.c,d=c.d,now=performance.now();tutPts();
 if(c.act&&c.seen&&!c.done&&(c.clk||(d.done&&(()=>{try{return !!d.done()}catch(_){return false}})()))){c.done=true;
  T.ov.querySelector('.tut-do').textContent='✓';T.nx=setTimeout(()=>{if(TUT===T&&T.c===c)tutGo(T.i+1)},550);}
 const el=tutEl(d.el);
 if(!el){if(!c.seen&&now-c.t0>(d.wait||(d.opt?300:2500)))tutGo(T.i+1);return}
 const b=T.ov.querySelector('.tut-bub'),nx=b.querySelector('.gd-next');
 if(!c.seen){c.seen=true;c.ts=now;T.shown++;T.ids.push(c.s.id);
  b.querySelector('#tutTxt').textContent=c.s.text;
  const rest=T.L.slice(T.i+1).filter(s=>!T.d.steps[s.id].opt).length;b.querySelector('.gd-n').textContent=T.shown+' / '+(T.shown+rest);
  b.querySelector('.tut-do').textContent=c.act?tutTxt('jetzt_du'):'';b.querySelector('.tut-do').hidden=!c.act;
  nx.hidden=c.act;nx.textContent=T.i>=T.L.length-1?tutTxt('los'):tutTxt('weiter');
  b.querySelector('.tut-end').hidden=true;b.hidden=false;T.ov.querySelector('.tut-spot').hidden=false;tutFit(el,c.act&&d.hand?tutPt(d.hand):null);requestAnimationFrame(()=>b.classList.add('in'));
  if(!c.act)nx.focus({preventScroll:true});}
 const te=b.querySelector('.tut-end'),fin=T.i>=T.L.length-1&&!c.act&&tutCont(T);if(te.hidden===fin){te.hidden=!fin;te.textContent=fin?tutTxt('weiter_zaehlen'):'';c.bhm=null}
 const r=tutRect(el),hp=c.act&&d.hand?tutPt(d.hand):null; // kein freier Platz (z. B. nach Neuaufbau verschoben): noch einmal passend scrollen
 if(tutPlace(r,hp)&&(c.refit||0)<12){c.refit=(c.refit||0)+1;tutFit(el,hp)}
 if(c.act&&!c.hand&&!c.done&&hp&&now-c.ts>350){c.hand=true;tutHand(hp)}}
// Die Hand tippt einmal vor (bei reduzierter Bewegung: steht kurz still da)
function tutHand(p){const h=TUT.ov.querySelector('.tut-hand'),q=TUT.ov.querySelector('.tut-rip');
 h.style.left=(p.x-14)+'px';h.style.top=(p.y-3)+'px';q.style.left=p.x+'px';q.style.top=p.y+'px';
 [h,q].forEach(e=>{e.classList.remove('go');void e.offsetWidth;e.classList.add('go')});}
// Lage der Sprechblase (überarbeitet 05.12.2026, Lenny): Abdunkeln mit Aussparung („Spotlight“) um das Element; die Blase verdeckt es nie.
// PC/iPad: daneben, sonst darunter bzw. darüber; Handy (unter 700 px): nur darunter bzw. darüber. tutFit scrollt beim ersten Zeigen so, dass Element
// und Blase zusammen ins Bild passen. Ist das Element dafür zu hoch (großer Chart am Handy), steht die Blase am oberen bzw. unteren Rand,
// nie über dem Tipp-Punkt der Hand, und deckt möglichst wenig vom Element ab. Feste Leiste unten (.dock) zählt nicht als freier Platz.
function tutGeo(){const vv=window.visualViewport,vw=document.documentElement.clientWidth,vt=vv?vv.offsetTop:0,vh=vv?vv.height:innerHeight,M=12,gap=14,
  b=TUT.ov.querySelector('.tut-bub'),bw=Math.min(340,vw-2*M);return{vw,vt,vh,M,gap,b,bw,get bh(){return tutBH(b,bw)},side:vw>=700}}
const tutDockH=el=>{const k=$('.dock');return k&&k.offsetHeight&&!(el&&el.nodeType&&k.contains(el))&&getComputedStyle(k).position==='fixed'?k.offsetHeight:0};
function tutFit(el,pt){if(!el)return;const k=$('.dock'),isEl=!!el.getBoundingClientRect;if(isEl&&k&&k.contains(el))return; // Leiste steht fest; el auch Rechteck (tutZone)
 // Element muss über der Leiste liegen (bot), die Blase darf die Leiste überdecken (botB)
 const g=tutGeo(),r=isEl?el.getBoundingClientRect():el,top=g.vt+g.M,botB=g.vt+g.vh-g.M,bot=botB-tutDockH(el),room=bot-top;let d=0;
 const into=(y0,lo,hi)=>y0<lo?y0-lo:y0>hi?y0-hi:0; // Verschiebung, damit y0 in [lo, hi] liegt
 const beside=g.side&&r.height<=room&&(g.vw-g.M-(r.right+g.gap)>=TUTBMIN||r.left-g.gap-g.M>=TUTBMIN);
 const dnHi=Math.min(bot-r.height,botB-r.height-g.gap-g.bh),upLo=top+g.bh+g.gap,upHi=bot-r.height;
 if(beside)d=into(r.top,top,bot-r.height);
 else if(dnHi>=top||upHi>=upLo){const dn=dnHi>=top?into(r.top,top,dnHi):1e9,up=upHi>=upLo?into(r.top,upLo,upHi):1e9;
  // nur Lagen, die sich auch erscrollen lassen (17.12.2026, Lenny): ganz oben kann die Seite nicht weiter hoch, die Blase darüber verdeckte sonst das Element
  const mx=document.documentElement.scrollHeight-innerHeight-scrollY,can=v=>v>=-scrollY-1&&v<=mx+1;
  d=can(dn)!==can(up)?(can(dn)?dn:up):Math.abs(dn)<=Math.abs(up)?dn:up}
 else{const fy=pt?pt.y:r.top+Math.min(r.height,room-g.bh-g.gap)/2; // zu hoch: Tipp-Punkt (sonst Anfang des Elements) in den Teil ohne Blase
  d=pt?fy-(top+(room-g.bh-g.gap)/2):r.top-top}
 if(Math.abs(d)>1){window.scrollBy({top:d,left:0,behavior:'instant'})}}
const TUTBMIN=230; // schmalste Blase neben dem Element (PC/iPad), sonst darunter bzw. darüber
function tutBH(b,w){const c=TUT.c||{},m=c.bhm||(c.bhm={});if(b.style.width!==w+'px')b.style.width=w+'px';return m[w]||(m[w]=b.offsetHeight)} // Höhe je Breite, einmal je Schritt gemessen
function tutPlace(r,pt){const T=TUT,sp=T.ov.querySelector('.tut-spot'),a=T.ov.querySelector('.gd-arr'),pad=6,g=tutGeo(),b=g.b,vw=g.vw,gap=g.gap,M=g.M;
 const sl=Math.max(2,r.left-pad),sr=Math.min(vw-2,r.right+pad);
 Object.assign(sp.style,{left:sl+'px',top:(r.top-pad)+'px',width:Math.max(0,sr-sl)+'px',height:(r.height+2*pad)+'px'});
 const top=g.vt+M,bot=g.vt+g.vh-M;
 const hit=(x,y,w,h)=>{const ox=Math.max(0,Math.min(x+w,r.right+pad)-Math.max(x,r.left-pad)),oy=Math.max(0,Math.min(y+h,r.bottom+pad)-Math.max(y,r.top-pad));return ox*oy};
 const onPt=(x,y,w,h)=>pt&&pt.x>x-24&&pt.x<x+w+24&&pt.y>y-24&&pt.y<y+h+24;
 const cyf=(v,h)=>Math.max(top,Math.min(bot-h,v)),cxf=(v,w)=>Math.max(M,Math.min(vw-M-w,v));
 const C=[];
 if(g.side){const wl=Math.min(g.bw,vw-M-(r.right+gap)),wr=Math.min(g.bw,r.left-gap-M);
  if(wl>=TUTBMIN)C.push(['l',wl,h=>r.right+gap,h=>cyf(r.top+r.height/2-h/2,h)]);
  if(wr>=TUTBMIN)C.push(['r',wr,h=>r.left-gap-wr,h=>cyf(r.top+r.height/2-h/2,h)])}
 C.push(['t',g.bw,h=>cxf(r.left+r.width/2-g.bw/2,g.bw),h=>r.bottom+gap],['b',g.bw,h=>cxf(r.left+r.width/2-g.bw/2,g.bw),h=>r.top-gap-h]);
 let best=null;for(const [s,w,fx,fy] of C){const h=tutBH(b,w),x=fx(h),y=fy(h);if(x<M-1||x+w>vw-M+1||y<top-1||y+h>bot+1)continue;if(!hit(x,y,w,h)){best=[s,x,y,w,h];break}}
 if(!best){ // kein freier Platz: oberer oder unterer Rand, nie über dem Tipp-Punkt, möglichst wenig Überdeckung
  const w=g.bw,h=tutBH(b,w),x=cxf(r.left+r.width/2-w/2,w),o=[top,bot-h].map(y=>({y,c:(onPt(x,y,w,h)?1e9:0)+hit(x,y,w,h)}));best=['',x,(o[0].c<=o[1].c?o[0]:o[1]).y,w,h]}
 let [side,x,y,w,h]=best;tutBH(b,w);x=cxf(x,w);y=cyf(y,h);b.style.left=x+'px';b.style.top=y+'px';
 a.className='gd-arr '+side;a.hidden=!side;
 if(side==='l'||side==='r'){a.style.top=Math.max(16,Math.min(h-16,r.top+r.height/2-y))+'px';a.style.left=''}
 else{a.style.left=Math.max(18,Math.min(w-18,r.left+r.width/2-x))+'px';a.style.top=''}
 return !side}
// Nur die Sprechblase und (bei einer Handlung) das Ziel sind bedienbar
function tutBlock(e){const T=TUT;if(!T)return;const t=e.target;if(t&&t.closest&&t.closest('.tut'))return;const c=T.c;
 if(c&&c.act&&c.seen&&!c.done&&t&&t.closest){const el=tutEl(c.d.el),al=c.d.allow&&$(c.d.allow);
  if((el&&el.contains&&el.contains(t))||(al&&al.contains(t))){if(e.type==='click'&&c.d.click&&(c.d.click===1||t.closest(c.d.click)))c.clk=true;return}}
 e.stopPropagation();if(e.type!=='pointerdown'&&e.type!=='mousedown')e.preventDefault();}
function tutKey(e){const T=TUT;if(!T)return;const c=T.c;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();return tutEnd()}
 if(c&&c.act)return; // Handlung: Tasten wie gewohnt (Text tippen, Enter zum Auswerten …)
 if(e.key==='Enter'&&!e.target.closest('.tut')){e.preventDefault();e.stopPropagation();return tutGo(T.i+1)}
 if(e.key!=='Tab'&&!e.target.closest('.tut'))e.stopPropagation();}
// Punkte-Meldungen der Übungsrunde umschreiben (es gibt keine Punkte)
function tutPts(){const v=$('#view');if(!v)return;const w=document.createTreeWalker(v,NodeFilter.SHOW_TEXT),k=tutTxt('keine_punkte');let n;
 while((n=w.nextNode())){const t=n.nodeValue;if(t.indexOf('+')<0)continue;
  const u=t.replace(/\+\d+ Punkte/g,k).replace(/Halbe Punkte: \+\d+/g,k).replace(/Bonusfrage \(\+\d+\)/g,'Bonusfrage').replace(/Bonus \+\d+/g,'Bonus').replace(/^\+\d+/,k);if(u!==t)n.nodeValue=u}}
// Ende. how = 'los' (letzter Schritt bzw. „Los geht's“), sonst Überspringen/Esc. Spielstand und localStorage der Übungsschritte werden zurückgesetzt.
// Seit 05.12.2026 (Lenny): Bei „Los geht's“ bleibt eine noch offene Übungsrunde stehen (Chart und gesetzte Punkte); sie zählt ab jetzt wie eine normale
// Runde (FB.tut aus, Punkte und Rang). Abgeschlossene Runde: normale Runde mit der zuletzt gewählten Einstellung. Überspringen aus der Vorstufe: zurück dorthin.
function tutEnd(how){const T=TUT;if(!T)return;clearInterval(T.iv);window.TUTLAST=T.ids.slice();clearTimeout(T.nx);
 ['pointerdown','mousedown','click','dblclick','contextmenu'].forEach(t=>removeEventListener(t,tutBlock,true));removeEventListener('keydown',tutKey,true);
 const cont=how==='los'&&tutCont(T);
 T.ov.remove();document.body.classList.remove('tut-on');Math.random=T.rnd;if(DRAG)DRAG();if(GEST)GEST();if(!cont)BZ++;
 try{localStorage.clear();T.snap.forEach(([k,v])=>localStorage.setItem(k,v))}catch(_){}
 TUT=null;st.pts=T.pts;st.streak=T.streak;stats();$('#view').classList.remove('fft-typing');
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 if(cont){if(FB){FB.tut=false;FB.tutx=true}TUTNX=T.ctx.pre?T.ctx.restart:null;window.TUTCONT=true;return} // weiterspielen (Testzugriff TUTCONT)
 window.TUTCONT=false;window.scrollTo(0,0);
 try{(!how&&T.ctx.pre&&T.ctx.back?T.ctx.back:T.ctx.restart)()}catch(e){console.error(e);home()}}
