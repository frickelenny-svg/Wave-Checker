/* js/ui/kopfzeile.js – Kopfzeile: Design hell/dunkel (isDark, themeBtn), Knöpfe Lernen und „Zurück zum Regelwerk“.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Hell/Dunkel umschalten (Knopf oben in der Kopfzeile). Ohne Wahl gilt die Systemeinstellung; die Wahl bleibt im Browser gespeichert.
const isDark=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
function themeBtn(){const d=isDark(),b=$('#theme');
 b.innerHTML=d?ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'):ico('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>');
 b.setAttribute('aria-label',d?'Zu hellem Design wechseln':'Zu dunklem Design wechseln');b.title=b.getAttribute('aria-label');}
$('#theme').onclick=()=>{const t=isDark()?'light':'dark',h=document.documentElement;h.classList.add('notr');h.dataset.theme=t;setTimeout(()=>h.classList.remove('notr'),50);try{localStorage.setItem('waveChecker.theme',t)}catch(_){}themeBtn()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',themeBtn);themeBtn();
// „← Zurück zum Regelwerk“: nur sichtbar, wenn man über „Jetzt üben“ in „Chart durchzählen“ gekommen ist
$('#tolearn').onclick=()=>learn($('#tolearn').dataset.kap);
// „← Zurück“ (02.12.2026, Lenny): eine Ebene zurück, links neben „← Hauptmenü“. SCR = zuletzt geöffneter Bildschirm (gesetzt in js/start.js um die
// Bereichs-Funktionen, der äußerste Aufruf gewinnt). Ziel je Bildschirm: Spielmodus und Auswahlseite → Spielmodi-Ordner, Quiz → Lernbereich (Reiter Quiz),
// Kalender → Tagesaufgabe, Zählen im eigenen Bild → Hochladen, Community → eine Ebene höher (Beitrag → Chat → Chat-Liste, Freunde → Chat-Liste).
// Gemerkte Ansichten haben Vorrang: Rechtliches → rechtBack, Regelwerk aus dem Quiz → learnBack. Wäre das Ziel die Startseite (wie „Hauptmenü“),
// gibt es den Knopf nicht; ebenso nicht neben „← Zurück zum Regelwerk“.
// Seit 03.12.2026 (Lenny, Screenshot Community: „← Zurück“, „← Hauptmenü“ und „← # Aktien“ zugleich): Hat die Ansicht selbst einen Zurück-Knopf
// (Klasse .bk, z. B. „← Chats“, „← # Aktien“, „← Spielmodi“, „← Zurück“ im Rechtlichen), entfällt „← Zurück“ oben. Höchstens Hauptmenü + ein Ziel.
let SCR=null;
function backTarget(){
 if(typeof EWM!=='undefined'&&EWM.on)return null; // EW-Marathon (09.12.2026): kein „← Zurück“, Verlassen nur über den Dialog
 if($('#view .recht'))return rechtBack;
 if($('#view .learn'))return PEEK?learnBack:null;
 if($('#view .rku'))return null; // Aufstiegs-Karten haben eigene Knöpfe
 if(typeof LSU!=='undefined'&&LSU&&SCR==='game')return ()=>{const p=LSU.p,mx=LSU.mix;lsuStop();mx?lernstand():lsShow(p)}; // Runde aus „Gezielt üben“ (05.12.2026): zurück zum Lernstand
 switch(SCR){
  case 'sel':case 'game':return modes;
  case 'quiz':return quizMenu;
  case 'cal':return daily;
  case 'own2':return PGS&&PGS.img&&PGS.img.gal?charts:ownChart; // geöffneter Chart aus „Meine Charts“ (04.12.2026): zurück zur Galerie
  case 'fpn':return ()=>{const b=FCP&&FCP.back||prognosen;FCP=null;b()}; // „Neue Prognose“ (05.12.2026 abends): zurück wie „Abbrechen“
  case 'cm':{if(!$('#view .cmw'))return null;const v=CMS.v;
   return v==='stats'?()=>cmAdmin():v==='feed'||v==='friends'||v==='admin'?cmList:v==='post'?(CMS.ch?()=>cmFeed(CMS.ch):cmList):v==='dm'?dmBack:v==='handle'?dmHdBack:null}}
 return null}
// Seit 05.12.2026 (Lenny): Ziel Spielmodi-Ordner heißt „← Spielmodi“ (ersetzt die Pille unten in den Vorstufen), sonst „← Zurück“.
function backSync(){const b=$('#back');if(!b)return;const f=backTarget(),on=!$('#menu').hidden&&$('#tolearn').hidden&&!$('#view .bk')&&!!f;if(b.hidden===on)b.hidden=!on;
 const t=f===modes?'← Spielmodi':'← Zurück';if(b.textContent!==t)b.textContent=t;sprHdSync()}
// Sprachumschalter „DE | EN“ (27.12.2026, Lenny): nur auf der Einstufungsfrage und der Startseite (voll und reduziert). Umschalten lädt neu (sprSet, js/sprache.js),
// deshalb nirgends, wo etwas offen ist: Runden, Marathon, Zählen im eigenen Chart, Karte nach der ersten Runde. Sonst Sprachwahl im Rang-Blatt.
function sprHdSync(){const s=$('#sprhd');if(!s)return;const on=$('#menu').hidden&&!(typeof EWM!=='undefined'&&EWM.on)&&!!$('#view .einq,#view .einh0,#view .hstart,#view .home');if(s.hidden===on)s.hidden=!on}
{const s=$('#sprhd');if(s){s.setAttribute('aria-label',LANG==='en'?'Language':'Sprache');s.innerHTML=sprHdHtml();sprPickBind(s.parentNode)}}
$('#back').onclick=()=>{const f=backTarget();if(f){window.scrollTo(0,0);f()}};
