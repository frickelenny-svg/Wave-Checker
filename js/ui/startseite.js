/* js/ui/startseite.js – Startseite und Navigation (30.11.2026, Lenny; Vorlagen „StartC“ und „DesktopNeu“ auf dem Design-Canvas, DESIGN.md
   „Startseite“, „Tab-Leiste“): Handy (unter 700 px) Start mit Tagesaufgabe, „Eigenen Chart prüfen“ und „Neu in der Community“ plus Tab-Leiste
   (Start · Lernen · Spielmodi · Community, tabSync); PC/iPad Inseln (Lernen, Spielmodi, Eigenen Chart prüfen, Community) um Leitsatz und
   Tagesaufgabe, Hintergrund-Chart. Fortsetzen-Karte (resume), Fußbereich Impressum · Datenschutz · Feedback (startFuss).
   Bis 30.11.2026 Handy-Wellen-Pfad mit Stationen (STN, wpDraw) und eine Insel je Modus; der Schlüssel waveChecker.path (pathMark) bleibt. */
function resumeCard(){const o=resLoad();if(!o)return '';
 const what=o.t==='quiz'?'Quiz '+esc(o.cat||'Gemischt')+' · Frage '+Math.min(o.i+1,o.ids.length)+' von '+o.ids.length:'Blitz-Erkennen '+esc(o.opt.name)+' · Chart '+(o.m.i+1)+' von '+(o.opt.n||BZN);
 return '<div class="card rsm"><p><b>Weitermachen?</b> '+what+'</p><p><button class="p" onclick="resume()">Weitermachen</button><button onclick="resDrop();home()">Verwerfen</button></p></div>'}
async function resume(){const o=resLoad();if(!o)return home();
 if(o.t==='quiz'){if(!await qReady())return;const f=id=>qById(id),R={cat:o.cat,qs:o.ids.map(f).filter(Boolean),i:o.i,res:o.res.map(r=>({q:f(r.id),ok:r.ok})).filter(r=>r.q)};
  return R.i<R.qs.length?quizAsk(R):quizEnd(R)}
 blitz(o.opt,o.lvl,o);}
function pathMark(id){const o=pLoad();if(o[id])return;o[id]=1;try{localStorage.setItem(PKEY,JSON.stringify(o))}catch(_){}} // erledigte Bereiche (früher Stationen am Pfad)
// Blitz: welche Muster
function pathBlitz(){$('#view').innerHTML='<div class="card tutpre"><h2>Blitz-Erkennen</h2><p class="mut">Muster in Sekunden erkennen. Welche Muster?</p><p><button class="p" onclick="blitz(\'easy\')">Einsteiger</button><button class="p" onclick="blitz(\'all\')">Alle Muster</button></p></div>';tutPre('blitz',pathBlitz);window.scrollTo(0,0)} // „So geht's“ in der Vorstufe, „← Spielmodi“ oben (05.12.2026, Lenny)
const isPath=()=>innerWidth<700;let HOMEW=isPath();
addEventListener('resize',()=>{const p=isPath();if(p!==HOMEW&&($('.home')||$('.hstart'))&&!G){HOMEW=p;home()}HOMEW=p;tabSync()});
// Fußbereich der Startseite und des Spielmodi-Ordners
const startFuss=()=>'<footer class="rfuss sfuss"><nav aria-label="Rechtliches und Feedback">'+rechtA('impressum')+rechtA('datenschutz','Datenschutz')+'<a href="#feedback" onclick="fbOpen();return false">Feedback</a></nav></footer>';
// Großer blauer Kasten oben (seit 09.12.2026 abends, Lenny): EW-Marathon als Hauptteil (links bzw. am Handy oben, ewmHeroHtml in
// js/marathon/marathon.js), Tagesaufgabe kleiner daneben (rechts) bzw. am Handy als kompakte Zeile darunter. Ohne Community nur die Tagesaufgabe.
// Ersetzt die frühere Karte dailyCard (PC), die Zeile dailyMini (Handy) und die eigene Marathon-Kachel.
function heroHtml(phone){const today=berlinDate(),o=dLoad(),d=o.day&&o.day.date===today?o.day:null,s=dStreak(o,today);
 const st=d&&d.done?(d.solved?'✓ Heute gelöst':'✗ Heute nicht gelöst'):'Heute noch offen',ser=s===1?t('Tages-Serie: {0} Tag',s):t('Tages-Serie: {0} Tage',s);
 const cal='<button class="hdc" onclick="dailyCal()" aria-label="Kalender" title="Kalender">'+ico('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')+(phone?'':'<span>Kalender</span>')+'</button>';
 const dl='<div class="hdl" data-g="daily"><p class="hk">'+t('Tagesaufgabe #{0}',dayNo(today))+'</p><p class="hdh">'+st+'</p>'+
  '<p class="hds">'+(d&&!d.done&&d.tries?t('{0} von 3 Versuchen verbraucht',d.tries)+' · ':'')+ser+'</p>'+
  '<p class="hdb"><button class="p" id="hdgo" onclick="daily()">'+(d&&d.done?'Ergebnis ansehen':'Jetzt spielen')+'</button>'+cal+'</p></div>';
 return '<section class="daily hero'+(CM_ON?'':' hsolo')+'">'+(CM_ON?ewmHeroHtml():'')+dl+'</section>'}
const OWNPV='<span class="ownpv" aria-hidden="true"><svg viewBox="0 0 300 70" preserveAspectRatio="none"><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" points="0,65 40,40 60,52 110,18 130,32 170,24 210,46 250,12 300,4"/></svg><span class="ownok">✓ Regelkonform</span></span>';
// Community-Vorschau: neuester Beitrag und „x neu“ seit dem letzten Besuch (cmTeaser in js/community/daten.js); nicht erreichbar → bleibt verborgen
let CMNEU=0;
function cmTeaseHtml(r){const p=r.post,c=r.chan;if(!p)return '';
 return '<span class="cmzby"><b class="cmu">'+esc(p.author||'')+'</b> '+(p.author_anon?'<span class="cmzg">Gast</span>':p.rank?'<span class="cmzr r'+p.rank+'">'+RNAME[p.rank]+'</span>':'')+' · # '+esc(c.label||'')+'</span><span class="cmzt">'+esc(p.title||'')+'</span>'}
// Community erst ab dem 2. Besuch eines neuen Geräts (einCmOk, js/ui/einstieg.js, 20.12.2026)
function cmTeaseFill(){if(!CM_ON||!einCmOk())return;cmTeaser().then(r=>{CMNEU=cmUnSum(r.u);tabDot();const h=cmTeaseHtml(r);
  const z=$('#view .hstart #cmz');if(z&&h){z.innerHTML='<p class="hsec">Neu in der Community</p><button class="cmzc" onclick="community();cmPost('+(+r.post.id)+')">'+h+'</button>';z.hidden=false}
  const i=$('#view .home .icm');if(i){const pv=i.querySelector('.cmpv'),nb=i.querySelector('.cmnb');if(h){pv.innerHTML=h;pv.hidden=false}if(CMNEU){nb.textContent=CMNEU+' neu';nb.hidden=false}
   i.setAttribute('aria-label','Community'+(CMNEU?', '+CMNEU+' neue Beiträge':'')+(r.post?'. Neuester Beitrag: '+r.post.title:''))}
 },()=>{})}
function phoneStart(){
 $('#view').innerHTML='<section class="hstart"><h1>Hallo! Was steht heute an?</h1>'+heroHtml(true)+ // EW-Marathon und Tagesaufgabe in einem Kasten (09.12.2026 abends)
  lsDueHtml()+resumeCard()+ // „Heute fällig“ (Mein Lernstand, 05.12.2026): nur wenn etwas fällig ist
  '<button class="ownc" data-g="own" onclick="ownChart()"><span class="ownh"><span class="ownic">'+ICON.scan+'</span><b>'+(CM_ON?'Meine Charts &amp; Prognosen':'Eigenen Chart prüfen')+'</b></span>'+OWNPV+'<span class="mut">'+(CM_ON?'Chart prüfen, speichern, Prognosen verfolgen':'Lade einen Screenshot hoch und lass deine Zählung prüfen.')+'</span></button>'+
  '<div id="cmz" class="cmz" hidden></div>'+
  '<p class="hreset"><button class="lnk" onclick="guideStart()">'+t(guideSeen()?'Einführung erneut ansehen':'Einführung ansehen')+'</button></p>'+startFuss()+'</section>'; // „Fortschritt zurücksetzen“ seit 05.12.2026 im Rang-Blatt (rkResetAsk)
 cmTeaseFill();intro();}
function deskStart(){
 $('#view').innerHTML='<section class="home hnew"><div class="hbg">'+bgChart()+'</div>'+
  '<div class="hc"><p class="hkick">Elliott-Wellen</p><h1 class="lead">Lies den Markt wie ein Profi.</h1>'+heroHtml(false)+resumeCard()+
   '<p class="hreset"><button class="lnk" onclick="guideStart()">'+t(guideSeen()?'Einführung erneut ansehen':'Einführung ansehen')+'</button></p></div>'+
  '<div class="hl"><button class="isl" data-g="learn" onclick="learn()"><span class="ico">'+ICON.book+'</span><b>Elliott-Wellen lernen</b><span class="d">Regelwerk, Beispielcharts und Quiz</span></button></div>'+
  '<div class="hrr"><button class="isl ismo" data-g="modes" onclick="modes()"><span class="ismh"><span class="ico">'+ICON.pad+'</span><span><b>Spielmodi</b><span class="d">6 Modi zum Üben</span></span></span>'+
   '<span class="tags">'+MODI.map(m=>'<span>'+MONAME[m.id]+'</span>').join('')+'</span></button></div>'+
  '<div class="hb"><button class="isl iown" data-g="own" onclick="ownChart()"><span class="iownk">'+ICON.scan+'Kostenlos · ohne KI</span><b>'+(CM_ON?'Meine Charts &amp; Prognosen':'Eigenen Chart prüfen')+'</b>'+ // Bereich seit 05.12.2026 abends (Lenny)
   '<span class="d">'+(CM_ON?'Chart prüfen, speichern, Prognosen verfolgen':'Screenshot hochladen, Wellen setzen, das Regelwerk prüft deine Zählung.')+'</span><span class="iownb">Chart hochladen</span>'+
   '<svg class="iownc" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="3" points="0,110 40,70 60,85 110,30 130,55 170,40 210,75 250,20 300,5"/></svg></button>'+
   (CM_ON&&einCmOk()?'<button class="isl icm" data-g="community" onclick="community()" aria-label="Community"><span class="icmh"><span class="icmi">'+ICON.users+'</span><b>Community</b><span class="cmnb" hidden></span></span>'+
   '<span class="d">Zählungen teilen und besprechen</span><span class="cmpv" hidden></span></button>':'')+'</div></section>'+startFuss();
 cmTeaseFill();intro();}
function home(){if(typeof einHome==='function'&&einHome())return; // erster Besuch: Einstufung bzw. reduzierte Startseite (js/ui/einstieg.js, 20.12.2026)
 isPath()?phoneStart():deskStart();rnPop()}
// ---- Tab-Leiste am Handy (Vorlage „Vorschlag C“): nur auf Übersichtsseiten, in Spielrunden ausgeblendet (dort braucht die Leiste unten den Platz).
// NAVTAB setzt js/start.js beim Aufruf der Bereichs-Funktionen (home, learn, quizMenu, modes, pick …, community).
let NAVTAB='start';
const TABS=[['start','Start','<polyline points="3,18 8,10 11,14 16,5 21,11"/>','home()'],['learn','Lernen','<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>','learn()'],
 ['modes','Spielmodi','<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r=".8"/><circle cx="17.5" cy="13" r=".8"/>','modes()'],
 ['community','Community','<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>','community()']];
function tabInit(){const t=$('#tabs');if(!t)return;
 t.innerHTML=TABS.filter(x=>x[0]!=='community'||CM_ON).map(([k,n,ic,act])=>'<button data-tab="'+k+'" data-g="tab-'+k+'" onclick="'+act+'">'+ico(ic)+'<span>'+n+'</span>'+(k==='community'?'<i class="tdot" hidden></i>':'')+'</button>').join('');
 let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;tabSync()})}).observe($('#view'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});tabSync()}
function tabSync(){if(typeof backSync==='function')backSync();const t=$('#tabs');if(!t)return; // backSync: „← Zurück“ in der Kopfzeile (02.12.2026; js/ui/kopfzeile.js lädt später, tabSync kann schon beim Laden laufen)
 const game=!!$('#view .einq,#view .eind,#view .tutbtn:not(.tpre),#view #pgc,#view .dock,#view #bz,#view .rku,#view .cmcw,#view .cmdm')||$('#view').classList.contains('fft-typing');
 const on=isPath()&&!game&&['start','learn','modes','community'].includes(NAVTAB);
 if(t.hidden===on)t.hidden=!on;document.body.classList.toggle('tabs-on',on);
 t.querySelectorAll('[data-tab]').forEach(b=>{const a=b.dataset.tab===NAVTAB;b.classList.toggle('on',a);if(a)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
function tabDot(){const d=$('#tabs .tdot');if(d)d.hidden=!CMNEU;const b=$('#tabs [data-tab="community"]');if(b)b.setAttribute('aria-label','Community'+(CMNEU?', '+CMNEU+' neue Beiträge':''))}
