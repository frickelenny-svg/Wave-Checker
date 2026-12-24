/* js/ui/raenge.js – Ränge anzeigen: Abzeichen für neue Aufstiege (rnBadge, rnPop; Rang-Symbol rkBtn, Rang-Blatt rankSheet seit 30.11.2026), Aufstiegs-Ansicht (rankUp), Seite „Meine Ränge“
   (ranks, ranksOpen). Berechnung und Speicher: js/speicher.js.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
const rnLabel=()=>{const n=rnCount();return n===1?'1 neuer Rangaufstieg':n+' neue Rangaufstiege'};
const rnBadge=()=>{const n=rnCount();return n?'<span class="nbdg" aria-hidden="true">'+(n>9?'9+':n)+'</span>':''};
// ---- Rang-Symbol in der Kopfzeile (30.11.2026, Lenny; DESIGN.md „Rang-Symbol“): Medaille in der Farbe des Level-Rangs, „Lv 12“ (PC dazu der Rangname),
// rotes Abzeichen für neue Aufstiege. Antippen: mit neuen Aufstiegen erst die Aufstiegs-Ansicht, sonst das Rang-Blatt (rankSheet).
const rkBadge=(lv,t)=>'<span class="badge r'+lv+'">'+(lv?ICON.medal:'')+(t||RNAME[lv])+'</span>';
// Seit 02.12.2026 (Lenny) zugleich der Konto-Knopf: angemeldet Medaille + @Name + „Lv 54“, sonst Medaille + „Lv 54“ (kein Rangname mehr).
// Konto aus waveChecker.commMe (rkAcct, geschrieben von cmMeSave in js/community/community.js), die Kopfzeile fragt Supabase dafür nicht.
// rkBtn läuft schon beim Laden (js/ui/bausteine.js), also hier nichts aus späteren Dateien (CM_ON, esc, cmMeLoad) benutzen.
const rkAcct=()=>{if(!APP_CFG.community)return null;try{const a=JSON.parse(localStorage.getItem('waveChecker.commMe'));return a&&a.id?a:null}catch(_){return null}};
// rknew (07.12.2026): am Handy wird die Medaille rot statt der Zahl im roten Kreis
function rkBtn(){const b=$('#rkb');if(!b)return;const l=lvNow(),r=lvRank(l),n=rnCount(),a=rkAcct(),h=a&&a.handle&&String(a.handle).replace(/[^A-Za-z0-9_]/g,'');
 b.className='pill rkb r'+r+(h?' rkacc':'')+(n?' rknew':'');b.innerHTML='<span class="rkm0">'+ICON.medal+'</span>'+'<span class="rktx">'+(h?'<span class="rkhn cmu">@'+h+'</span>':'')+'<span class="rklv">Lv <b id="lv">'+l+'</b></span></span>'+rnBadge();
 b.setAttribute('aria-label',(h?'@'+h+', ':'')+(r?'Rang '+RNAME[r]:'Noch kein Rang')+', Level '+l+(n?', '+rnLabel():'')+'. Rang, Statistik und '+(a?'Konto':'Anmelden')+' anzeigen');}
// Seit 07.12.2026 (Lenny): öffnet immer das Rang-Blatt; neue Aufstiege stehen oben als Hinweis und gelten damit als gesehen („Ansehen“ zeigt die Karten).
// Vorher öffnete es bei neuen Aufstiegen die Karten, und weil der Abgleich „gesehen“ überschrieb, hing man in einer Schleife.
function rkOpen(){rankCheck(true);rankSheet()}
const rnTxt=e=>{const m=e.c==='m',mo=e.c.startsWith('mo:')&&MONAME[e.c.slice(3)];return m?'Elliott-Meister':RNAME[e.t]+' '+(mo?'in „'+mo+'“':RIM[e.c]||esc(e.c))};
let RKS=null; // offenes Rang-Blatt
function rankSheet(){if(RKS)return;const NL=rnList();rnSeenAll(NL);const l=lvNow(),r=lvRank(l),nx=r<4?LVR[r+1]:null,lo=LVR[r]||1,pr=nx?Math.max(0,Math.min(1,(st.pts/50+1-lo)/(nx-lo))):1,y=window.scrollY;
 const o=document.createElement('div');o.className='cmsheet rks';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','rksh');o.tabIndex=-1;
 o.innerHTML='<div class="cmsh-in"><div class="rkhd"><span class="rkbig r'+r+'">'+ICON.medal+'</span><span><span class="rkkick r'+r+'">Dein Rang</span><h2 id="rksh">'+RNAME[r]+'</h2></span>'+
  '<button class="rkx" aria-label="Schließen">'+ICON.x+'</button></div>'+
  (NL.length?'<div class="rknewh" role="status"><span><span class="rksm">'+(NL.length===1?'Neuer Rangaufstieg':NL.length+' neue Rangaufstiege')+'</span><b>'+NL.map(rnTxt).join(' · ')+'</b></span><button id="rkup">Ansehen</button></div>':'')+
  '<div class="rkpr"><span><span>Level '+l+'</span><span>'+(nx?RNAME[r+1]+' ab Level '+nx:'Höchster Rang')+'</span></span><span class="rkbar" role="progressbar" aria-label="Fortschritt bis zum nächsten Rang" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(pr*100)+'"><i class="r'+r+'" style="width:'+Math.round(pr*100)+'%"></i></span></div>'+
  '<div class="rkst"><div><b id="rklv">'+l+'</b><span>Level</span></div><div><b id="pt">'+st.pts+'</b><span>Punkte</span></div><div><b id="sr">'+st.streak+'</b><span>Serie</span></div></div>'+
  '<p class="rkh">Ränge je Modus</p><div class="rkml">'+Object.keys(MONAME).map(id=>'<span><span>'+MONAME[id]+'</span>'+rkBadge(moRank(id))+'</span>').join('')+'</div>'+
  '<button class="rkall">Meine Ränge &amp; Lernstand</button>'+ // seit 07.12.2026 ein Einstieg: „Mein Lernstand“ ist in „Meine Ränge“ eingegliedert (vorher eigene Zeile #rkls)
  lsDueHtml()+sprPickHtml()+ // Sprache Deutsch / English (08.12.2026, js/sprache.js)
  rkAcctHtml()+rkResetHtml()+'</div>';
 const close=()=>rkClose();o.querySelector('.rkx').onclick=close;o.onclick=e=>{if(e.target===o)close()};
 o.querySelector('.rkall').onclick=()=>{rkClose();$('#menu').hidden=false;ranks()};
 const on=(q,fn)=>{const e=o.querySelector(q);if(e)e.onclick=fn};
 on('#rkup',()=>{rkClose();$('#menu').hidden=false;rankUp(0,false,NL)});on('#rklogin',()=>{rkClose();cmGo('login')});on('#rkgal',()=>{rkClose();charts()});on('#rkst',()=>{rkClose();statistik()});on('#rkfc',()=>{rkClose();cmGo('fc')});on('#rkhd',()=>{rkClose();cmGo('handle')});
 on('#rkout',async()=>{rkClose();await cmLogout()});on('#psinstb',()=>PUSHBIP&&!pushIOS()?pushInstall():pushHowTo());on('#rkdel',async()=>{if(await cmAcctDelete())rkClose()});rkResetBind(o);sprPickBind(o);
 const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close()}};addEventListener('keydown',key,true);
 RKS={o,key,y,btn:document.activeElement};document.documentElement.classList.add('fbo-on');document.body.appendChild(o);o.focus({preventScroll:true});
 if(o.querySelector('#rkpush'))pushPanelFill(o);if(o.querySelector('#ewmbg')&&typeof ewmBadgeFill==='function')ewmBadgeFill(o.querySelector('#ewmbg'),rkAcct().id);if(o.querySelector('#rkfcp')&&typeof mcPrivFill==='function')mcPrivFill(o);}
// Teil „Konto“ unter den Rängen (02.12.2026, Lenny): angemeldet @Name (ändern höchstens alle 30 Tage), E-Mail, Abmelden, Konto löschen; sonst „Anmelden“.
// Nur mit freigeschalteter Community (CM_ON).
function rkAcctHtml(){if(!CM_ON)return '';const a=rkAcct();
 const inst=typeof pushInstHtml==='function'?pushInstHtml():''; // „Als App installieren“ und „Mitteilungen“ (02.12.2026, js/community/mitteilungen.js)
 if(!a)return '<div class="rkacct"><p class="rkh">Konto</p><p class="mut rksm">Mit Konto: Community ab Gold+, Freunde und Privatchats. Kein Passwort nötig.</p><button class="p" id="rklogin">Anmelden</button>'+inst+'</div>';
 const wait=a.handle&&a.next&&new Date(a.next)>new Date()?new Date(a.next).toLocaleDateString(LOC,{day:'numeric',month:'long',year:'numeric'}):'';
 return '<div class="rkacct"><p class="rkh">Konto</p>'+
  '<div class="rkrow"><span><span class="rksm mut">@Name</span><b>'+(a.handle?cmuH('@'+a.handle):'noch keiner')+'</b><span class="rksm mut">'+(a.handle?wait?'Wieder änderbar ab '+wait:'Änderbar höchstens alle 30 Tage':'Unter diesem Namen finden dich andere')+'</span></span>'+
   '<button id="rkhd"'+(wait?' disabled':'')+'>'+(a.handle?'Ändern':'Wählen')+'</button></div>'+
  (a.email?'<div class="rkrow"><span><span class="rksm mut">E-Mail</span><b class="rkmail">'+esc(a.email)+'</b></span></div>':'')+
  '<div class="rkrow ewmbgr" id="ewmbg" hidden></div>'+ // Abzeichen EW-Marathon (09.12.2026, ewmBadgeFill)
  '<div class="rkrow"><span><span class="rksm mut">Chart-Galerie</span><b>Meine Charts</b><span class="rksm mut">Gespeicherte Charts öffnen, teilen, löschen</span></span><button id="rkgal">Öffnen</button></div>'+ // 04.12.2026
  '<div class="rkrow"><span><span class="rksm mut">Prognosen</span><b>Meine Trefferquote</b><span class="rksm mut">Kurz, mittel und lang, offen und zurückgezogen</span></span><button id="rkfc">Ansehen</button></div>'+ // 05.12.2026
  '<div class="rkrow rkfcp" id="rkfcp" aria-live="polite"></div>'+ // Schalter „Trefferquote inkl. privater Prognosen im Profil zeigen“ (05.12.2026 abends, mcPrivFill in js/community/meine.js)
  (a.adm?'<div class="rkrow"><span><span class="rksm mut">Admin</span><b>Statistik</b><span class="rksm mut">Aktive Nutzer, Runden, Geräte</span></span><button id="rkst">Öffnen</button></div>':'')+ // nur Admin (05.12.2026)
  '<div id="rkpush" class="pspanel"></div>'+inst+
  '<div class="rkbtns"><button id="rkout">Abmelden</button><button class="cmdn" id="rkdel">Konto löschen</button></div></div>'}
// „Fortschritt zurücksetzen“ ganz unten im Rang-Blatt (05.12.2026, Lenny; vorher auf der Startseite), Rückfrage direkt im Blatt (kein Browser-Fenster).
const RKRSB='<button class="lnk" id="rkrsb">Fortschritt zurücksetzen</button>';
function rkResetHtml(){return '<div class="rkrs" id="rkrs" aria-live="polite">'+RKRSB+'</div>'}
function rkResetBind(o){const box=o.querySelector('#rkrs');if(!box)return;const ask=()=>{const acc=typeof rkAcct==='function'&&rkAcct();
 box.innerHTML='<p class="rkrsq">Wirklich alles zurücksetzen? Das lässt sich nicht rückgängig machen.</p>'+(acc?'<p class="mut rksm">Auch der Fortschritt in deinem Konto wird zurückgesetzt.</p>':'')+
  '<div class="rkbtns"><button class="cmdn" id="rkrsy">Ja, alles zurücksetzen</button><button class="p" id="rkrsn">Abbrechen</button></div>';
 box.querySelector('#rkrsn').onclick=()=>{box.innerHTML=RKRSB;box.querySelector('#rkrsb').onclick=ask};
 box.querySelector('#rkrsy').onclick=async e=>{e.target.disabled=true;await resetDo();location.reload()}; // neu laden: alle Anzeigen und Zwischenstände von vorn
 box.querySelector('#rkrsn').focus()};
 box.querySelector('#rkrsb').onclick=ask}
function rkClose(){if(!RKS)return;const k=RKS;RKS=null;removeEventListener('keydown',k.key,true);k.o.remove();document.documentElement.classList.remove('fbo-on');window.scrollTo(0,k.y);if(k.btn&&k.btn.focus)k.btn.focus({preventScroll:true})}
// Abzeichen ploppt einmal auf, wenn es erscheint (bzw. die Zahl steigt) und ins Bild kommt; danach ruhig
// Seit 07.12.2026: „schon aufgeploppt“ = Zeitpunkt des neuesten Aufstiegs (pa), damit der Abgleich im Konto es nicht zurückdreht. Handy: die Medaille ploppt (keine Zahl).
const rnPopEl=()=>document.querySelector(isPath()?'#rkb.rknew .rkm0':'#rkb .nbdg');
function rnPop(){const o=rnLoad(),L=rnList(o);if(!L.length)return;const mx=Math.max(...L.map(e=>e.a));if(mx<=(+o.pa||0))return;
 const b=rnPopEl();if(!b)return;
 const go=()=>{const p=rnLoad();p.pa=Math.max(+p.pa||0,mx);rnSave(p);const n=rnPopEl();if(n)n.classList.add('pop')}; // rnSave zeichnet das Rang-Symbol neu: Klasse erst danach setzen
 if(!window.IntersectionObserver)return go();
 const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();setTimeout(go,calm()?0:200)}});io.observe(b);}
// Insel bzw. Station: mit neuen Aufstiegen erst die Aufstiegs-Ansicht, sonst direkt die Ränge-Seite
function ranksOpen(fromLearn){rankCheck(true);return rnCount()?rankUp(0,fromLearn):ranks(fromLearn)}
const RIM={'Grundbegriffe & Fibonacci':'bei Grundbegriffen & Fibonacci','Impuls':'im Impuls','Zigzag':'im Zigzag','Flats':'bei Flats','Dreiecke':'bei Dreiecken','Diagonalen':'bei Diagonalen','Komplexe Korrekturen':'bei komplexen Korrekturen'};
// L: Liste beim Öffnen (bleibt beim Blättern gleich, auch wenn gezeigte Karten schon als gesehen gelten). Jede Karte gilt beim Zeigen als gesehen (07.12.2026).
function rankUp(i,fromLearn,L){L=L||rnList();if(!L.length)return ranks(fromLearn);i=Math.max(0,Math.min(L.length-1,i||0));
 if(fromLearn){PEEK=null;if(!LEARN)enterLearn();$('#tolearn').hidden=true;$('#menu').hidden=false}
 const e=L[i],m=e.c==='m',mo=e.c.startsWith('mo:')&&MONAME[e.c.slice(3)],col=lv=>lv?'var(--r'+lv+')':'var(--muted)',bd=(lv,t)=>'<span class="badge r'+lv+'">'+(lv?ICON.medal:'')+(t||RNAME[lv])+'</span>';
 const last=i===L.length-1;
 const txt=m?'Elliott-Meister! Alle Kategorien mindestens Gold.':RNAME[e.t]+' '+(mo?'in „'+mo+'“':RIM[e.c])+'! '+(e.t<4?'Nächstes Ziel: '+RNAME[e.t+1]:'Höchster Rang erreicht.');
 $('#view').innerHTML='<section class="rku" id="rku"><div class="card" role="group" aria-roledescription="Karte" aria-label="Rangaufstieg '+(i+1)+' von '+L.length+'">'+
  '<p class="kat">'+(L.length>1?'Rangaufstieg '+(i+1)+' von '+L.length:'Rangaufstieg')+'</p><h2>'+(m?'Gesamtrang':mo?esc(mo):esc(e.c))+'</h2>'+
  '<div class="rkm" style="--a:'+col(e.f)+';--b:'+col(e.t)+'">'+ICON.medal+'</div>'+
  '<p class="rkft">'+(m?'':bd(e.f)+ico('<path d="M5 12h14M13 6l6 6-6 6"/>').replace('<svg','<svg class="ar"'))+bd(e.t,m?'Elliott-Meister':'')+'</p>'+
  '<div class="bar"><i></i></div><p class="rkt" aria-live="polite">'+txt+'</p>'+
  (L.length>1?'<div class="rkdots" aria-hidden="true">'+L.map((_,j)=>'<i'+(j===i?' class="on"':'')+'></i>').join('')+'</div>':'')+
  '<div class="rknav">'+(i?'<button id="rkb">Zurück</button>':'')+(last?'<button class="p" id="rkall">Alle Ränge ansehen</button>':'<button class="p" id="rkn">Weiter</button>')+'</div></div></section>';
 rnSeen(e.c,e.t);
 if(last){const hl=L.map(x=>x.c);$('#rkall').onclick=()=>ranks(fromLearn,hl)}
 else $('#rkn').onclick=()=>rankUp(i+1,fromLearn,L);
 if(i)$('#rkb').onclick=()=>rankUp(i-1,fromLearn,L);
 // Wischen: nach links = weiter, nach rechts = zurück
 const box=$('#rku');let sx=null,sy=0;
 box.onpointerdown=ev=>{sx=ev.clientX;sy=ev.clientY};
 box.onpointerup=ev=>{if(sx===null)return;const dx=ev.clientX-sx,dy=ev.clientY-sy;sx=null;if(Math.abs(dx)<50||Math.abs(dx)<Math.abs(dy)*1.5)return;
  if(dx<0&&!last)rankUp(i+1,fromLearn,L);else if(dx>0&&i)rankUp(i-1,fromLearn,L)};
 box.onpointercancel=()=>{sx=null};
 window.scrollTo(0,0);}
// Seite „Meine Ränge“ (ranks): seit 07.12.2026 in js/ui/meine-raenge.js (Fähigkeitenbaum, Krone, Lernstand).
