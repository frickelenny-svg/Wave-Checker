/* js/ui/einstieg.js – Erster Besuch (20.12.2026, Lenny; Vorlage „Erster Besuch · Einstufung (klickbar)“ auf dem Design-Canvas, project/Einstieg.dc.html;
   Gestaltung DESIGN.md „Erster Besuch“). Anlass: 7 Gäste an einem Tag, aber nur 3 Runden; die volle Startseite führte in keine erste Runde.
   · Einstufung (einFrage): nur auf einem neuen Gerät (EIN_NEU aus js/konfig.js: noch kein Schlüssel waveChecker.*), ohne Anmeldung und ohne geteilten Link
     (einDeep: jeder Adressparameter außer lang und von (Herkunft, js/community/erfassung.js), jeder #Anker). Eine Frage, vier Karten, ein Tipp startet sofort die erste Runde (einGo):
     A Chart durchzählen · Impuls, B Muster erkennen · Einsteiger, C Blitz-Erkennen · Mittel (kurze Runde), D EW-Marathon (gleich die erste Runde);
     „Erst mal umschauen“ = reduzierte Startseite. Gespeichert in waveChecker.einstieg (im Konto über FSKEYS), kein Knopf zum Ändern; die Empfehlung
     passt sich über den Lernstand an (einLvl).
   · Nach der ersten Runde (einDone): „Stark, erste Runde geschafft!“, Punkte, Hinweis aufs Konto, zwei nächste Schritte (EINNEXT). Abgefangen wird
     „Nächster Chart“ (#nxt, Klick in der Capture-Phase), das Ende einer Blitz-Runde (blitz.js) bzw. im Marathon die Bereit-Seite nach Etappe 1 (ewmReady).
   · Reduzierte Startseite (einStart) bis zum EIN_CFG.neuBis. Besuch, solange niemand angemeldet ist: „Für dich“ (blau), „Oder probier“ (weiß), drei Kacheln,
     ab dem EIN_CFG.communityAb. Besuch „Neu für dich“ (Community), „Alle Bereiche anzeigen“ (volle Startseite für diese Sitzung).
   · Besuch = Browser-Sitzung (sessionStorage waveChecker.besuch). Automatisierte Browser (Tests) gelten als bekanntes Gerät, außer mit window.EIN_TEST.
   · Statistik: Wahl als anonymer Zähler ein:a … ein:u (nsHit, js/community/erfassung.js); seit 23.12.2026 auch ein:q = Frage angezeigt (einShown), einmal je Gerät. */
const EIN_KEY='waveChecker.einstieg',EIN_CFG={neuBis:3,communityAb:2,blitzKurz:5};
let EIN=null; // {o: Speicher {n, v, lvl, at, r1, skip}, ask: Frage zeigen, full: volle Startseite, run: erste Runde läuft (Stufe), p0: Punkte davor}; o.q: „Frage angezeigt“ schon gezählt
const einLoad=()=>{try{const o=JSON.parse(localStorage.getItem(EIN_KEY));return o&&typeof o==='object'?o:null}catch(_){return null}};
function einSave(o){try{localStorage.setItem(EIN_KEY,JSON.stringify(o))}catch(_){}if(typeof fsSoon==='function')fsSoon()}
const einDeep=()=>{const q=new URLSearchParams(location.search);return [...q.keys()].some(k=>k!=='lang'&&k!=='von')||location.hash.length>1};
const einNew=()=>!!(EIN&&EIN.o.n&&!rkAcct()); // neues Gerät, nicht angemeldet
const einCmOk=()=>!einNew()||EIN.o.v>=EIN_CFG.communityAb; // Community-Karte bzw. -Insel erst ab dem 2. Besuch
// Start (js/start.js, vor home()): Besuch zählen, entscheiden, ob die Frage kommt
function einBoot(){let o=einLoad();const test=navigator.webdriver&&!window.EIN_TEST;
 if(!o){if(!EIN_NEU||test){EIN={o:{},ask:false};return}o={n:1,v:0,lvl:null,at:Date.now()}}
 let first=true;try{first=!sessionStorage.getItem('waveChecker.besuch');sessionStorage.setItem('waveChecker.besuch','1')}catch(_){}
 if(first&&o.n)o.v=(o.v||0)+1;
 const deep=einDeep();if(o.n&&o.lvl==null&&deep)o.skip=1; // über einen geteilten Link gekommen: direkt der Inhalt, keine Frage
 EIN={o,ask:!!(o.n&&o.lvl==null&&!o.skip&&o.v<=1&&!rkAcct())};if(o.n)einSave(o)}
// ---- Stufen
const EINL={A:{t:'Noch nie gemacht',s:'Chart durchzählen · Impuls'},B:{t:'Leichte Kenntnisse',s:'Muster erkennen · Einsteiger'},
 C:{t:'Ich kenne die Regeln',s:'Blitz-Erkennen · Mittel'},D:{t:'Profi',s:'EW-Marathon dieser Woche'}};
const EINEASY=['imp','zig','fr','fe','fru'],EINF2=['fr','fe','fru','trk','tre','dl','db','de']; // Einsteiger-Muster (wie Blitz „Einsteiger“), Stufe 2
const einPickK=a=>a[Math.floor(Math.random()*a.length)];
// Modus starten: „← Hauptmenü“ sichtbar wie bei den Modi aus dem Menü
function einMode(f){$('#menu').hidden=false;window.scrollTo(0,0);f()}
function einFind(lvl,keys){try{localStorage.setItem('waveChecker.findLvl',lvl)}catch(_){}einMode(()=>go('find',einPickK(keys)))}
const einBlitzKurz=lvl=>einMode(()=>blitz({id:'kurz',name:t('Einsteiger'),keys:EINEASY,n:EIN_CFG.blitzKurz},lvl||'mittel'));
const einBlitzKurzC=()=>einMode(()=>blitz({id:'kurz-alle',name:t('Alle Muster'),keys:Object.keys(PAT).filter(k=>!PAT[k].noRecog),n:EIN_CFG.blitzKurz},'mittel'));
const EINGO={A:()=>einMode(()=>count(PAT.imp)),B:()=>einMode(()=>recogNormal(EINEASY)),C:einBlitzKurzC,D:()=>einMarathon(),u:()=>einBlitzKurz()};
// erste Runde: von hier an zählt der nächste „Nächster Chart“ bzw. das Ende der Blitz-Runde als „erste Runde geschafft“
function einRun(k){if(!EIN.o.r1){EIN.run=k;EIN.p0=st.pts}EINGO[k]()}
// ---- 1. Die Frage
// „Frage angezeigt“ zählen (23.12.2026, Lenny): einmal je Gerät (Neuladen zählt nicht erneut) und erst, wenn die Seite wirklich sichtbar ist
function einShown(){if(!EIN||!EIN.ask||EIN.o.q)return;
 if(document.visibilityState!=='visible')return document.addEventListener('visibilitychange',einShown,{once:true});
 EIN.o.q=1;einSave(EIN.o);if(typeof nsHit==='function')nsHit('ein:q')}
function einFrage(){NAVTAB='start';
 $('#view').innerHTML='<section class="ein einq"><div class="hbg">'+bgChart()+'</div><div class="einc"><h1 class="einh">'+t('Wie gut kennst du Elliott-Wellen?')+'</h1>'+
  '<p class="mut einsub">'+t('Tippe an, wir starten sofort eine passende erste Runde. Dauert unter einer Minute.')+'</p>'+
  Object.entries(EINL).map(([k,l])=>'<button class="einl" data-ein="'+k+'"><span class="eink" aria-hidden="true">'+k+'</span><span class="einx"><b>'+t(l.t)+'</b><span>'+
   t('Start: {0}',t(l.s))+'</span></span><span class="einar" aria-hidden="true">→</span></button>').join('')+
  '<p class="einbk"><button class="lnk" data-ein="u">'+t('Erst mal umschauen')+'</button></p></div></section>';
 document.querySelectorAll('[data-ein]').forEach(b=>b.onclick=()=>einPick(b.dataset.ein));window.scrollTo(0,0);einShown()}
function einPick(k){const o=EIN.o;if(!EIN.ask)return;EIN.ask=false;o.lvl=k;o.at=Date.now();einSave(o);if(typeof nsHit==='function')nsHit('ein:'+k.toLowerCase());
 if(k==='u')return home();einRun(k)}
// D: EW-Marathon der Woche, gleich die erste Runde (Start und „bereit“ ohne eigene Seite). Geht das nicht (Server, schon gespielt): Muster erkennen · Schwer
function einMarathon(){const fb=()=>{ewmOff();EIN.mtx=1;einMode(()=>recogHard())};
 if(!CM_ON)return fb();
 EWM.on=true;document.body.classList.add('ewm-on');$('#menu').hidden=false;SCR=null;
 $('#view').innerHTML=ewmHead('start')+'<div class="ewm card"><p class="mut">'+t('Lädt …')+'</p></div>';
 ewmApi('state',{resume:true}).then(async d=>{if(d.result||d.run&&d.run.state!=='run')return fb();
   if(!d.run)await ewmApi('start');const r=EWM.s.run;if(r&&r.state==='run'&&!r.ready&&!r.stage)await ewmApi('ready',{stage:0});ewmShow()})
  .catch(fb)}
// Marathon: Bereit-Seite nach der ersten Etappe = erste Runde geschafft (aus ewmReady)
function einMtReady(){const r=EWM.s&&EWM.s.run;if(!EIN||EIN.run!=='D'||!r||!r.stage)return false;const p=r.points;ewmOff();return einDone({pts:p})}
// ---- 2. Nach der ersten Runde
const EINNEXT={
 A:[{t:'Regeln des Impulses lesen',s:'3 Regeln, 2 Minuten',go:()=>learn('lk-5')},{t:'Noch ein Impuls',s:'Chart durchzählen',go:EINGO.A}],
 B:[{t:'Fehler finden · Leicht',s:'Wo bricht die Zählung eine Regel?',go:()=>einFind('leicht',['imp','zig'])},{t:'Chart durchzählen · Zigzag',s:'Die erste Korrektur',go:()=>einMode(()=>count(PAT.zig))}],
 C:[{t:'Eigenen Chart prüfen',s:'Lade deinen Chart hoch, wir prüfen die Regeln.',go:()=>ownChart()},{t:'Fehler finden · Schwer',s:'Beschreibe den Fehler in eigenen Worten.',go:()=>einFind('schwer',EINF2)}],
 D:[{t:'Marathon weiterspielen',s:'Etappe 2 von 4 · Rangliste',go:()=>marathon()},{t:'Eigenen Chart prüfen',s:'Regelcheck für deine Zählung',go:()=>ownChart()}],
 Dx:[{t:'Fehler finden · Schwer',s:'Beschreibe den Fehler in eigenen Worten.',go:()=>einFind('schwer',EINF2)},{t:'Eigenen Chart prüfen',s:'Regelcheck für deine Zählung',go:()=>ownChart()}],
 u:[{t:'Chart durchzählen · Impuls',s:'Setz die Wendepunkte, Tipps helfen dir.',go:EINGO.A},{t:'Muster erkennen · Einsteiger',s:'Sieh dir einen Chart an und wähle das Muster.',go:EINGO.B}]};
const einBtn=(n,i,cls)=>'<button class="einn'+(i?'':' on')+(cls||'')+'" data-en="'+i+'"><span class="einx"><b>'+t(n.t)+'</b><span>'+t(n.s)+'</span></span><span class="einar" aria-hidden="true">→</span></button>';
// x = {pts}; liefert true, wenn die Karte gezeigt wurde (sonst läuft der Modus normal weiter)
function einDone(x){if(!EIN||!EIN.run||document.body.classList.contains('tut-on'))return false;
 const k=EIN.run,pts=x&&x.pts!=null?x.pts:Math.max(0,st.pts-(EIN.p0||0)),N=EINNEXT[k==='D'&&EIN.mtx?'Dx':k]||EINNEXT.u;EIN.run=null;EIN.o.r1=1;einSave(EIN.o);
 if(EWM.on)ewmOff();TUTCTX=null;TUTNX=null;NAVTAB='start';SCR=null;$('#menu').hidden=false;
 $('#view').innerHTML='<section class="ein eind"><div class="hbg">'+bgChart()+'</div><div class="einc"><div class="card eindh"><span class="einok" aria-hidden="true">'+
   ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>')+'</span><h1 class="einh">'+t('Stark, erste Runde geschafft!')+'</h1><p class="mut"><b class="einpts">'+t('+{0} Punkte',pts)+'</b>'+
   (CM_ON&&!rkAcct()?' · '+t('mit Konto behältst du deinen Fortschritt')+'</p><p><button class="lnk" id="einacc">'+t('Konto anlegen')+'</button>':'')+'</p></div>'+
  '<p class="einh2">'+t('So geht es für dich weiter')+'</p>'+N.map((n,i)=>einBtn(n,i)).join('')+
  '<p class="einbk"><button class="lnk" id="einhm">'+t('Zur Startseite')+'</button></p></div></section>';
 document.querySelectorAll('.eind [data-en]').forEach(b=>b.onclick=()=>N[+b.dataset.en].go());
 $('#einhm').onclick=()=>home();const a=$('#einacc');if(a)a.onclick=()=>cmGo('login');
 backSync();tabSync();window.scrollTo(0,0);return true}
// „Nächster Chart“ nach der ersten Runde führt zur Karte (Capture-Phase: vor dem Klick des Modus)
document.addEventListener('click',e=>{if(!EIN||!EIN.run||EIN.run==='D'&&!EIN.mtx)return;const b=e.target&&e.target.closest&&e.target.closest('#nxt');
 if(!b||!$('#view').contains(b)||document.body.classList.contains('tut-on'))return;if(einDone()){e.preventDefault();e.stopImmediatePropagation()}},true);
// ---- 3. Reduzierte Startseite
// Empfohlene Stufe: gewählte Stufe, höher, sobald der Lernstand es zeigt (ab 1 / 4 / 8 sicheren Mustern B / C / D)
function einLvl(){const R='ABCD',b=R.includes(EIN.o.lvl)?EIN.o.lvl:null;let s=0;
 try{const l=lsLoad().l;s=LSTREE.flatMap(g=>g.k).filter(k=>['sicher','gem'].includes(lsPat(k,l).lvl)).length}catch(_){}
 const up=s>=8?'D':s>=4?'C':s>=1?'B':null;return !b?up:up&&R.indexOf(up)>R.indexOf(b)?up:b}
const EINMAIN={A:{t:'Weiter mit Impulsen',s:'Setz die fünf Wendepunkte, Tipps helfen dir.',go:'A'},B:{t:'Muster sicher erkennen',s:'Muster erkennen · Einsteiger',go:'B'},
 C:{t:'Dein Auge trainieren',s:'Blitz-Erkennen · Mittel',go:'C'},D:{t:'EW-Marathon',s:'12 Charts, eine Rangliste',go:'D'},
 u:{t:'Teste dein Auge in 30 Sekunden',s:'Eine kurze Runde Blitz-Erkennen',go:'u'}};
const EINSEC={A:{t:'Muster erkennen · Einsteiger',s:'Sieh dir einen Chart an und wähle das Muster.',go:EINGO.B},
 B:{t:'Blitz-Erkennen · Einsteiger',s:'Schnell erkennen, Auge trainieren.',go:()=>einMode(()=>blitz('easy','leicht'))},
 C:{t:'Fehler finden · Leicht',s:'Flats, Dreiecke und Diagonalen',go:()=>einFind('leicht',EINF2)},
 D:{t:'Fehler finden · Schwer',s:'Beschreibe den Fehler in eigenen Worten.',go:()=>einFind('schwer',EINF2)},
 u:{t:'Chart durchzählen · Impuls',s:'Setz die Wendepunkte, Tipps helfen dir.',go:EINGO.A}};
// drei kleine Kacheln je Stufe: [data-g, Titel, Zeile, Aktion, Icon]
function einTiles(k){const today=berlinDate(),o=dLoad(),d=o.day&&o.day.date===today?o.day:null,dt=d&&d.done?(d.solved?'✓ Heute gelöst':'✗ Heute nicht gelöst'):'Heute noch offen'; // wie auf der vollen Startseite (31.12.2026)
 const T={rw:['learn','Regelwerk','Impuls',()=>learn('lk-5'),ICON.book],kr:['learn','Lernen','Korrekturen',()=>learn('lk-6'),ICON.book],
  dl:['daily','Tagesaufgabe',dt,()=>daily(),ico('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')],
  own:['own','Chart prüfen','Eigene Zählung',()=>ownChart(),ICON.scan],ff:['ff','Fehler finden','Schwer',()=>einFind('schwer',EINF2),ICON.pad],
  mt:['marathon','EW-Marathon',ewmKw(mtWeek().id),()=>marathon(),ico('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>')],mo:['modes','Alle Modi','6 Spielmodi',()=>modes(),ICON.pad]};
 const L={A:['rw','dl','mo'],B:['dl','kr','mo'],C:['own',CM_ON?'mt':'dl','mo'],D:['own','ff','mo'],u:['rw','dl','mo']}[k];return L.map(x=>T[x])}
function einStart(){const k=einLvl()||'u',M=EINMAIN[k],S=EINSEC[k],TL=einTiles(k),cm=CM_ON&&EIN.o.v>=EIN_CFG.communityAb;
 const kick=k==='u'?t('Neu hier'):t(EINL[k].t),mt=k==='D'?ewmLoc():null,mtDone=mt&&mt.fin&&mt.week===mtWeek().id;
 $('#view').innerHTML='<section class="ein einh0"><div class="hbg">'+bgChart()+'</div><div class="einc">'+
  '<div class="einm" data-g="fuerdich"><p class="hk">'+t('Für dich · {0}',kick)+'</p><p class="einmt">'+(k==='D'?t('EW-Marathon · {0}',ewmKw(mtWeek().id)):t(M.t))+'</p>'+
   '<p class="einms">'+(mtDone?t('✓ Gespielt · {0} Punkte',ewmFmt(mt.pts)):t(M.s))+'</p><button class="einmb" id="einmain">'+(mtDone?t('Rangliste'):t('Los geht\'s'))+'</button></div>'+
  '<div class="eins"><svg class="einsw" viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke" points="0,70 40,40 60,55 110,15 130,30 165,18 200,4"/></svg>'+
   '<p class="hk">'+t('Oder probier')+'</p><p class="einst">'+t(S.t)+'</p><p class="einss">'+t(S.s)+'</p><button class="einsb" id="einsec">'+t('Spielen')+'</button></div>'+
  '<div class="eint">'+TL.map((x,i)=>'<button class="eintl" data-g="'+x[0]+'" data-et="'+i+'"><span class="ico">'+x[4]+'</span><b>'+t(x[1])+'</b><span>'+t(x[2])+'</span></button>').join('')+'</div>'+
  (cm?'<button class="einc2" data-g="community" id="eincm" onclick="community()"><span class="hk">'+t('Neu für dich')+'</span><b>'+t('Community: Zählungen teilen und diskutieren')+'</b><span class="mut" id="eincms">'+
   t('Fragen stellen, Zählungen zeigen, mit anderen sprechen')+'</span></button>':'')+
  '<button class="einall" id="einall">'+t('Alle Bereiche anzeigen')+'</button>'+
  '<p class="hreset"><button class="lnk" onclick="einGuide()">'+t(guideSeen()?'Einführung erneut ansehen':'Einführung ansehen')+'</button></p></div></section>'+startFuss();
 $('#einmain').onclick=()=>mtDone?marathon():einRun(M.go);$('#einsec').onclick=()=>{if(!EIN.o.r1){EIN.run=k;EIN.p0=st.pts}S.go()};
 document.querySelectorAll('[data-et]').forEach(b=>b.onclick=()=>TL[+b.dataset.et][3]());
 $('#einall').onclick=()=>{EIN.full=true;home()};
 if(cm)cmTeaser().then(r=>{const e=$('#eincms');if(e&&r&&r.post)e.textContent=t('Neuester Beitrag: {0}',r.post.title||'')}).catch(()=>{});
 rnPop()}
// Einführung von der reduzierten Startseite: läuft auf dieser Seite (Schritte ohne Ziel fallen weg)
function einGuide(){guideStart()}
// aus home() (js/ui/startseite.js): true = Frage bzw. reduzierte Startseite gezeigt
function einHome(){if(!einNew())return false;EIN.run=null;
 if(EIN.ask){einFrage();return true}
 if(EIN.full||EIN.o.v>EIN_CFG.neuBis)return false;
 NAVTAB='start';einStart();return true}
