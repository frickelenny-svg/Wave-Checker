/* js/community/erfassung.js – Nutzungsstatistik, Erfassung im Browser (05.12.2026, Lenny). Kein externer Dienst, keine Cookies, keine IP, kein Seitenverlauf.
   · „aktiv“: einmal pro Tag und Gerät stat_ping mit zufälliger Geräte-Kennung (localStorage waveChecker.statDev) und Gerätetyp (Handy/Tablet/PC);
     die Konto-ID bestimmt der Server aus der Anmeldung (nie aus dem Browser). Nach einer Anmeldung am selben Tag einmal erneut (ergänzt das Konto).
   · Zähler ohne Personenbezug: Runden je Modus (nsHit('r:count') aus fbRound bzw. quizAsk), geprüfte eigene Charts (nsHit('chart') aus progn).
     Gesammelt in waveChecker.statQ und gebündelt geschickt (20 s nach dem letzten Zählen, beim Verlassen der Seite mit keepalive).
   · „Gerade online“: Supabase Realtime Presence im Kanal „online“ (zählt Geräte, speichert nichts). Seit 24.12.2026 (Lenny) nur, wer die Seite wirklich
     nutzt: abgemeldet nach 1 min verborgenem Tab oder 5 min ohne Eingabe, wieder an, sobald der Tab sichtbar ist und benutzt wird (NSO, nsOnSync).
   · Herkunft über eigene Links ?von=… (24.12.2026, Lenny): Liste NSVON, Zähler von:… (Besuch) und vonr:… (Besuch mit Runde), unten bei nsVon….
   Nicht auf localhost/127.0.0.1 (Tests setzen window.NS_TEST), nur mit APP_CFG.statistik. Server: supabase/schema.sql, Abschnitt „Nutzungsstatistik“.
   Admin zählt nicht (18.12.2026, Lenny): Gerätevermerk waveChecker.statOff ('1' = dieses Gerät nicht zählen, '0' = von Hand wieder an, fehlt = zählen).
     Automatisch '1' beim Anmelden als Admin (cmMeSave) bzw. wenn der Server das Gerät als Admin-Gerät kennt; Schalter auf der Seite „Statistik“.
     Mit '1' schickt stat_ping p_off (Server merkt das Gerät und Gast-Anmeldungen darauf, zählt nichts), „Gerade online“ meldet das Gerät nicht an.
     Runden im EW-Marathon zählen als r:marathon (ewmPlay), nicht als Runden der Modi (fbRound).
   Einstufung beim ersten Besuch (20.12.2026): Zähler ein:a … ein:d, ein:u (js/ui/einstieg.js). Verweildauer je Besuch und Bereich: unten (nsVis…).
   Messfehler behoben (23.12.2026, Lenny: 14 Gäste, aber nur 4 Besuche): Die Zeit seit dem letzten 5-s-Takt ging beim Verbergen des Tabs verloren (am Handy
     fehlten Besuche unter 5 s ganz). Jetzt zählt sie mit, und jeder Besuch geht gleich nach „aktiv“ einmal hinaus. Seiten, die nie sichtbar waren (Vorladen,
     Hintergrund-Tab), und Programme, die sich zu erkennen geben (NS_BOT), zählen nicht mehr als Gast. Zähler ein:q = Einstufungsfrage angezeigt.
   Im Admin-Testmodus (21.12.2026, js/testmodus.js) ist NS_ON aus: nichts wird gesammelt oder geschickt.
   Anzeige: js/community/statistik.js. Übersicht: docs/community.md, Abschnitt „Statistik“. */
const NS_DEV='waveChecker.statDev',NS_DAY='waveChecker.statDay',NS_Q='waveChecker.statQ',NS_OFF='waveChecker.statOff';
// Suchmaschinen, Vorschau- und Testprogramme, die sich selbst zu erkennen geben (23.12.2026); „Cubot“ ist eine Handymarke
const NS_BOT=!!navigator.webdriver||/bot\b|crawl|spider|slurp|headless|lighthouse|bingpreview|facebookexternalhit|vercel/i.test(navigator.userAgent.replace(/cubot/gi,''));
const NS_ON=()=>!!(!TM.on&&APP_CFG.statistik&&CM_CFG.url&&(window.NS_TEST||!NS_BOT&&!/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname)));
const NS={ch:null,join:false,on:false,online:null,sync:null,t:0,uid:'',tok:null,offU:null,seen:false,lauf:null,neu:false}; // Presence-Kanal, verbunden, dieses Gerät (dieser Tab) angemeldet, Anzahl online, Rückruf der Statistik-Seite, Zeitgeber, Anmeldung, gemeldete Gast-Anmeldung, laufendes Senden, Seite lädt gleich neu
// war die Seite schon einmal sichtbar? Vorher zählt sie nicht als Gast (23.12.2026)
const nsSeen=()=>NS.seen||(NS.seen=document.visibilityState==='visible');
// Gerätevermerk „nicht zählen“: nsOff() = an; nsOffSet('1'|'0') von Hand, nsOffAuto() nur, solange nichts gesetzt ist (eine Wahl von Hand bleibt)
const nsOffV=()=>{try{return localStorage.getItem(NS_OFF)}catch(_){return null}},nsOff=()=>TM.on||nsOffV()==='1'; // TM.on: Admin-Testmodus (21.12.2026, js/testmodus.js)
function nsOffSet(v){try{localStorage.setItem(NS_OFF,v)}catch(_){}nsOnSync()}
function nsOffAuto(){if(nsOffV()==null)nsOffSet('1')}
function nsDev(){let d=null;try{d=localStorage.getItem(NS_DEV)}catch(_){}
 if(!d||!/^[a-z0-9-]{8,40}$/.test(d)){d=(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase();
  try{localStorage.setItem(NS_DEV,d)}catch(_){}}return d}
const nsTyp=()=>{const g=fbDevice();return g.startsWith('Handy')?'h':g.startsWith('Tablet')?'t':'p'}; // gleiche Einteilung wie das Feedback
// Tag nach deutscher Zeit wie auf dem Server (_stat_day), auch auf Geräten in anderen Zeitzonen (18.12.2026)
const nsToday=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Berlin'})}catch(_){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}};
const nsQ=()=>{try{const q=JSON.parse(localStorage.getItem(NS_Q)||'{}');return q&&typeof q==='object'?q:{}}catch(_){return{}}};
// Zählen: nie in der Übungsrunde des Tutorials
function nsHit(k){if(!NS_ON()||document.body.classList.contains('tut-on'))return;if(k.startsWith('r:'))nsVonHit('vonr');const q=nsQ();q[k]=Math.min((q[k]||0)+1,200);
 try{localStorage.setItem(NS_Q,JSON.stringify(q))}catch(_){}clearTimeout(NS.t);NS.t=setTimeout(nsSend,2e4)}
// schicken: „aktiv“ (falls heute bzw. mit dieser Anmeldung noch nicht) und gesammelte Zähler; bei Fehler bleiben die Zähler für den nächsten Versuch
// keep: true = beim Verlassen (keepalive, Antwort egal), 'neu' = vor dem Neuladen (keepalive, Antwort wird gelesen)
function nsSend(keep){const p=nsSend1(keep);NS.lauf=Promise.allSettled([NS.lauf,p]);return p}
// Vor dem Neuladen nach einem Sprachwechsel (27.12.2026, Lenny; sprSet in js/sprache.js): laufendes Senden abwarten und den Rest schicken, höchstens 2 s.
// Sonst bricht das Neuladen eine Anfrage ab, die der Server schon gezählt hat, und die neue Seite schickt dieselben Zähler noch einmal.
async function nsVorNeu(){if(!NS_ON())return;try{await Promise.race([(async()=>{await NS.lauf;await nsSend('neu')})(),new Promise(r=>setTimeout(r,2000))])}catch(_){}NS.neu=true}
async function nsSend1(keep){if(!NS_ON()||!nsSeen())return false;clearTimeout(NS.t);
 const q=nsQ(),von=nsVonW(),hits={...q};von.forEach(x=>hits[x]=1);const has=Object.keys(hits).length,day=nsToday();let mk=null;try{mk=JSON.parse(localStorage.getItem(NS_DAY)||'null')}catch(_){}
 const need=!mk||mk.d!==day||mk.a!==NS.uid;if(!has&&!need)return true;
 try{localStorage.removeItem(NS_Q)}catch(_){}nsVonW([]);
 const args={p_dev:nsDev(),p_typ:nsTyp(),p_hits:has?hits:null};if(nsOff())args.p_off=true; // Server zählt dann nichts (außer ein anderes, normales Konto ist angemeldet)
 try{let a=null;if(window.CM_FAKE_SB){const r=await window.CM_FAKE_SB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message);a=r.data}
  else if(keep||!CMSB){const H={apikey:CM_CFG.key,'Content-Type':'application/json'},tk=cmTok()||NS.tok;if(tk)H.Authorization='Bearer '+tk;
   const r=await fetch(CM_CFG.url+'/rest/v1/rpc/stat_ping',{method:'POST',headers:H,body:JSON.stringify(args),keepalive:!!keep});if(!r.ok)throw new Error('http '+r.status);if(keep!==true)try{a=await r.json()}catch(_){}}
  else{const r=await CMSB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message);a=r.data}
  if(a&&(a.adm||a.dev))nsOffAuto(); // Admin-Konto bzw. dem Server bekanntes Admin-Gerät: ab jetzt nicht zählen (eine Wahl von Hand bleibt)
  try{localStorage.setItem(NS_DAY,JSON.stringify({d:day,a:NS.uid}))}catch(_){}return true}
 catch(e){if(NS.neu)return false; // beim Neuladen abgebrochen: könnte schon gezählt sein, nicht noch einmal schicken
  const b=nsQ();Object.keys(q).forEach(k=>b[k]=Math.min((b[k]||0)+q[k],200));try{localStorage.setItem(NS_Q,JSON.stringify(b))}catch(_){}if(von.length)nsVonW([...new Set([...nsVonW(),...von])]);return false}}
// Anmeldung prüfen (supabase-js frischt eine abgelaufene Sitzung dabei auf) und „aktiv“ schicken; auch nach Anmelden/Abmelden (cmMeSave)
async function nsPing(){if(!NS_ON())return;try{const s=await cmSession();NS.uid=s&&s.user&&!s.user.is_anonymous?s.user.id:'';NS.tok=s&&s.access_token||null}catch(_){}return nsSend()}
// Gast-Anmeldung auf einem Gerät mit „nicht zählen“ dem Server melden (vor dem Start eines Marathons bzw. Gast-Schreiben), damit deren Zähler entfallen
async function nsOffReg(){if(!NS_ON()||!nsOff())return;try{const s=await cmSession(),u=s&&s.user;if(!u||!u.is_anonymous||NS.offU===u.id)return;
 const args={p_dev:nsDev(),p_typ:nsTyp(),p_off:true},sb=window.CM_FAKE_SB||CMSB||await cmSb(),r=await sb.rpc('stat_ping',args);if(!r.error)NS.offU=u.id}catch(_){}}
// „Gerade online“: jedes Gerät meldet sich im Presence-Kanal an (Schlüssel = Geräte-Kennung, mehrere Tabs zählen einmal); mit „nicht zählen“ nur zuhören.
// Seit 24.12.2026 (Lenny; ein vergessener Tab zählte stundenlang): Jeder Tab meldet nur sich selbst an und ab, das Gerät ist also online, solange einer seiner
// Tabs genutzt wird. Genutzt = sichtbar (oder höchstens NSO.hid verborgen) und die letzte Eingabe höchstens NSO.idle her; Zurückwechseln zum Tab zählt als
// Eingabe. Gerechnet wird mit der Uhrzeit, gebremste Zeitgeber im Hintergrund verspäten das Abmelden nur etwas. Unabhängig von der Verweildauer (NSV).
const NSO={hid:6e4,idle:3e5,act:Date.now(),hidAt:0,t:0,ev:false}; // Grenzen in ms (Tests setzen kürzere), letzte Eingabe, verborgen seit, Zeitgeber
const nsLeft=()=>nsOff()||!nsSeen()?0:Math.min(NSO.act+NSO.idle,document.visibilityState==='visible'?Infinity:NSO.hidAt+NSO.hid)-Date.now(); // ms, bis der Tab als ungenutzt gilt
function nsOnSync(){clearTimeout(NSO.t);if(!NS.ch||!NS.join)return;const left=nsLeft(),on=left>0;if(on)NSO.t=setTimeout(nsOnSync,left+50);if(on===NS.on)return;NS.on=on;
 // nicht angekommen (Verbindung hängt): in 10 s noch einmal
 const bad=()=>{if(NS.on===on){NS.on=null;clearTimeout(NSO.t);NSO.t=setTimeout(nsOnSync,1e4)}};
 try{Promise.resolve(on?NS.ch.track({t:nsTyp()}):NS.ch.untrack()).then(r=>{if(r&&r!=='ok')bad()},bad)}catch(_){bad()}}
function nsOnBind(){if(NSO.ev)return;NSO.ev=true;const act=()=>{NSO.act=Date.now();if(!NS.on)nsOnSync()};
 ['pointerdown','keydown','wheel','touchstart','scroll'].forEach(e=>addEventListener(e,()=>{if(document.visibilityState==='visible')act()},{passive:true,capture:true}));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')act();else NSO.hidAt=Date.now();nsOnSync()})}
function nsOnline(sb){if(NS.ch||!sb||typeof sb.channel!=='function')return NS.ch;
 try{const ch=sb.channel('online',{config:{presence:{key:nsDev()}}});NS.ch=ch;
  ch.on('presence',{event:'sync'},()=>{try{NS.online=Object.keys(ch.presenceState()||{}).length}catch(_){NS.online=null}if(NS.sync)NS.sync()});
  nsOnBind();ch.subscribe(st=>{NS.join=st==='SUBSCRIBED';NS.on=false;nsOnSync()})}catch(_){NS.ch=null}return NS.ch} // auch nach jedem Wiederverbinden: neu anmelden, falls genutzt
// Start (js/start.js): kurz nach dem Laden, damit die Startseite zuerst steht; im Hintergrund geladen: erst, wenn die Seite sichtbar wird (23.12.2026).
// Der Besuch geht gleich mit „aktiv“ hinaus (NSV.sent = 0: nach 5 s der nächste Stand), damit zu jedem Gast ein Besuch gehört
function nsStart(){if(!NS_ON())return;nsVisStart(); // Verweildauer (20.12.2026)
 addEventListener('pagehide',()=>nsSend(true));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&Object.keys(nsQ()).length)nsSend(true)});
 const go=()=>{nsVonHit('von');setTimeout(()=>cmSb().then(sb=>{nsOnline(sb);return nsPing()}).then(()=>nsVisSend()).then(()=>{NSV.sent=0}).catch(()=>{}),1500)};
 if(nsSeen())return go();const vis=()=>{if(nsSeen()){document.removeEventListener('visibilitychange',vis);go()}};document.addEventListener('visibilitychange',vis)}

// ---- Herkunft über eigene Links (24.12.2026, Lenny): /?von=x-post, auch /en/?von=… und mit ?lang=…. Nur Werte aus NSVON, alles andere wird ignoriert.
// Neuer Link: hier eintragen (a–z, 0–9, Bindestrich, höchstens 19 Zeichen; Name in lang/) UND in _stat_von in supabase/schema.sql, danach schema.sql ausführen.
// Zwei anonyme Tageszähler je Link: von:<Link> = Besuche (einmal je Browser-Sitzung, erst wenn die Seite sichtbar ist), vonr:<Link> = Besuche mit mindestens
// einer Runde (bei der ersten Runde der Sitzung, egal in welchem Modus). Gemerkt nur in sessionStorage waveChecker.von: {k: Link, von: 1, vonr: 1, w: noch zu
// schicken}; nie in localStorage. Der Server zählt nur hoch, ohne Bezug zu Gerät oder Konto. Der erste Link der Sitzung gilt.
// Drittes Feld = kurze Adresse, falls es eine gibt: 'x' = /x (x/index.html leitet auf /?von=x-profil weiter); nur für Anzeige und Kopieren in der Statistik.
const NS_VON='waveChecker.von',NSVON=[['x-profil','X · Profil','x'],['x-post','X · Beitrag'],['x-antwort','X · Antwort']];
function nsVonLoad(){try{const o=JSON.parse(sessionStorage.getItem(NS_VON));return o&&NSVON.some(x=>x[0]===o.k)?o:null}catch(_){return null}}
const nsVonSave=o=>{try{sessionStorage.setItem(NS_VON,JSON.stringify(o))}catch(_){}};
function nsVonHit(x){const o=nsVonLoad();if(!o||o[x])return;o[x]=1;o.w=[...(o.w||[]),x+':'+o.k];nsVonSave(o)}
// noch nicht geschickte Zähler lesen bzw. (mit Liste) setzen; gehen in nsSend mit
function nsVonW(w){const o=nsVonLoad();if(!o)return [];if(w){o.w=w;nsVonSave(o)}return Array.isArray(o.w)?o.w:[]}
// Beim Laden: lesen, merken, aus der Adresse nehmen (andere Parameter und #Anker bleiben unverändert); läuft vor einBoot (js/start.js)
(()=>{const p=location.search.slice(1).split('&'),v=p.filter(x=>/^von(=|$)/.test(x));if(!v.length)return;
 const k=v[0].slice(4),rest=p.filter(x=>!v.includes(x)).join('&');if(NSVON.some(x=>x[0]===k)&&NS_ON()&&!nsVonLoad())nsVonSave({k,w:[]});
 try{history.replaceState(history.state,'',location.pathname+(rest?'?'+rest:'')+location.hash)}catch(_){}})();

// ---- Verweildauer je Besuch (20.12.2026, Lenny): aktive Zeit, solange der Tab sichtbar ist; nach NSV_IDLE (2 min) ohne Tippen, Scrollen, Klicken
// oder Taste zählt nichts mehr, bis wieder etwas passiert. Je Bereich (a:start, a:lern, a:modi, a:mt, a:own, a:cm) und im Regelwerk je Kapitel (l:k5)
// bzw. Quiz (l:quiz). Besuch = Tab-Sitzung mit zufälliger Besuchs-ID in sessionStorage waveChecker.visit (verfällt mit dem Tab, kein Bezug zur
// Geräte-Kennung; die Geräte-Kennung geht nur mit, damit der Server Admin-Geräte auslassen kann, gespeichert wird sie dabei nicht).
// Geschickt an stat_visit: alle 60 s, wenn sich etwas geändert hat, und beim Verbergen/Verlassen (keepalive). Server: Tabelle stat_visit.
const NS_VIS='waveChecker.visit',NSV_IDLE=12e4,NSV={act:Date.now(),tick:Date.now(),dirty:false,sent:0,iv:0};
function nsVisLoad(){let v=null;try{v=JSON.parse(sessionStorage.getItem(NS_VIS))}catch(_){}
 if(!v||typeof v!=='object'||!/^[a-z0-9-]{8,40}$/.test(v.id||'')||typeof v.a!=='object')
  v={id:(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase(),a:{},s:0};return v}
const nsVisSave=v=>{try{sessionStorage.setItem(NS_VIS,JSON.stringify(v))}catch(_){}};
// Bereich des aktuellen Bildschirms (NAVTAB aus js/ui/startseite.js); Runden ohne eigenen Bereich (Tagesaufgabe, erste Runde) zählen als Spielmodi
function nsArea(){if(typeof EWM!=='undefined'&&EWM.on)return 'mt';
 if($('#view .learn')||NAVTAB==='learn')return 'lern';
 if(NAVTAB==='own')return 'own';if(NAVTAB==='community')return 'cm';if(NAVTAB==='modes')return 'modi';
 if($('#view .dock,#view #bz,#view #pgc'))return 'modi';return 'start'}
// Lernseite: Kapitel des Regelwerks, das gerade oben im Bild steht (k0 = Anfang mit Inhaltsverzeichnis), sonst Quiz
function nsLearnKey(){if(!$('#view .learn'))return NAVTAB==='learn'?'quiz':null;let k='k0';
 document.querySelectorAll('#view .learn h2[id^="lk-"]').forEach(h=>{if(h.getBoundingClientRect().top<innerHeight*.4)k='k'+h.id.slice(3)});return k}
// leave = der Tab wird gerade verborgen (visibilityState ist dann schon „hidden“): die Zeit seit dem letzten Takt gehört noch zum Besuch (23.12.2026)
function nsVisTick(leave){const now=Date.now(),dt=Math.min(now-NSV.tick,15e3);NSV.tick=now;
 if(!leave&&document.visibilityState!=='visible'||now-NSV.act>NSV_IDLE||dt<(leave?100:1)||nsOff())return;
 const v=nsVisLoad(),s=dt/1000,add=k=>{v.a[k]=Math.round(((v.a[k]||0)+s)*10)/10},a=nsArea();v.s=Math.round((v.s+s)*10)/10;add('a:'+a);
 if(a==='lern'){const l=nsLearnKey();if(l)add('l:'+l)}nsVisSave(v);NSV.dirty=true}
async function nsVisSend(keep){if(!NS_ON()||nsOff())return;nsVisTick();if(!NSV.dirty)return;const v=nsVisLoad();if(!v.s)return;NSV.dirty=false;
 const a={};Object.keys(v.a).forEach(k=>{const n=Math.round(v.a[k]);if(n>0)a[k]=n});
 const args={p_id:v.id,p_dev:nsDev(),p_secs:Math.max(1,Math.round(v.s)),p_areas:a};
 try{if(window.CM_FAKE_SB){const r=await window.CM_FAKE_SB.rpc('stat_visit',args);if(r.error)throw new Error(r.error.message)}
  else if(keep||!CMSB){const H={apikey:CM_CFG.key,'Content-Type':'application/json'},tk=cmTok()||NS.tok;if(tk)H.Authorization='Bearer '+tk;
   const r=await fetch(CM_CFG.url+'/rest/v1/rpc/stat_visit',{method:'POST',headers:H,body:JSON.stringify(args),keepalive:!!keep});if(!r.ok)throw new Error('http '+r.status)}
  else{const r=await CMSB.rpc('stat_visit',args);if(r.error)throw new Error(r.error.message)}NSV.sent=Date.now()}
 catch(_){NSV.dirty=true}}
function nsVisStart(){if(NSV.iv||!NS_ON())return;const act=()=>{const now=Date.now();if(now-NSV.act>NSV_IDLE)NSV.tick=now;NSV.act=now};
 ['pointerdown','keydown','wheel','touchstart','scroll'].forEach(e=>addEventListener(e,act,{passive:true,capture:true}));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){NSV.tick=Date.now();NSV.act=Date.now()}else{nsVisTick(true);nsVisSend(true)}});
 addEventListener('pagehide',()=>nsVisSend(true));
 NSV.iv=setInterval(()=>{nsVisTick();if(NSV.dirty&&Date.now()-NSV.sent>6e4)nsVisSend()},5e3)}
