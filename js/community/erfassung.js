/* js/community/erfassung.js – Nutzungsstatistik, Erfassung im Browser (05.12.2026, Lenny). Kein externer Dienst, keine Cookies, keine IP, kein Seitenverlauf.
   · „aktiv“: einmal pro Tag und Gerät stat_ping mit zufälliger Geräte-Kennung (localStorage waveChecker.statDev) und Gerätetyp (Handy/Tablet/PC);
     die Konto-ID bestimmt der Server aus der Anmeldung (nie aus dem Browser). Nach einer Anmeldung am selben Tag einmal erneut (ergänzt das Konto).
   · Zähler ohne Personenbezug: Runden je Modus (nsHit('r:count') aus fbRound bzw. quizAsk), geprüfte eigene Charts (nsHit('chart') aus progn).
     Gesammelt in waveChecker.statQ und gebündelt geschickt (20 s nach dem letzten Zählen, beim Verlassen der Seite mit keepalive).
   · „Gerade online“: Supabase Realtime Presence im Kanal „online“ (zählt offene Verbindungen je Gerät, speichert nichts).
   Nicht auf localhost/127.0.0.1 (Tests setzen window.NS_TEST), nur mit APP_CFG.statistik. Server: supabase/schema.sql, Abschnitt „Nutzungsstatistik“.
   Admin zählt nicht (18.12.2026, Lenny): Gerätevermerk waveChecker.statOff ('1' = dieses Gerät nicht zählen, '0' = von Hand wieder an, fehlt = zählen).
     Automatisch '1' beim Anmelden als Admin (cmMeSave) bzw. wenn der Server das Gerät als Admin-Gerät kennt; Schalter auf der Seite „Statistik“.
     Mit '1' schickt stat_ping p_off (Server merkt das Gerät und Gast-Anmeldungen darauf, zählt nichts), „Gerade online“ meldet das Gerät nicht an.
     Runden im EW-Marathon zählen als r:marathon (ewmPlay), nicht als Runden der Modi (fbRound).
   Anzeige: js/community/statistik.js. Übersicht: docs/community.md, Abschnitt „Statistik“. */
const NS_DEV='waveChecker.statDev',NS_DAY='waveChecker.statDay',NS_Q='waveChecker.statQ',NS_OFF='waveChecker.statOff';
const NS_ON=()=>!!(APP_CFG.statistik&&CM_CFG.url&&(window.NS_TEST||!/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname)));
const NS={ch:null,online:null,sync:null,t:0,uid:'',tok:null,offU:null}; // Presence-Kanal, Anzahl online, Rückruf der Statistik-Seite, Zeitgeber, Anmeldung, gemeldete Gast-Anmeldung
// Gerätevermerk „nicht zählen“: nsOff() = an; nsOffSet('1'|'0') von Hand, nsOffAuto() nur, solange nichts gesetzt ist (eine Wahl von Hand bleibt)
const nsOffV=()=>{try{return localStorage.getItem(NS_OFF)}catch(_){return null}},nsOff=()=>nsOffV()==='1';
function nsOffSet(v){try{localStorage.setItem(NS_OFF,v)}catch(_){}if(v==='1'&&NS.ch&&NS.ch.untrack)try{NS.ch.untrack()}catch(_){}}
function nsOffAuto(){if(nsOffV()==null)nsOffSet('1')}
function nsDev(){let d=null;try{d=localStorage.getItem(NS_DEV)}catch(_){}
 if(!d||!/^[a-z0-9-]{8,40}$/.test(d)){d=(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase();
  try{localStorage.setItem(NS_DEV,d)}catch(_){}}return d}
const nsTyp=()=>{const g=fbDevice();return g.startsWith('Handy')?'h':g.startsWith('Tablet')?'t':'p'}; // gleiche Einteilung wie das Feedback
// Tag nach deutscher Zeit wie auf dem Server (_stat_day), auch auf Geräten in anderen Zeitzonen (18.12.2026)
const nsToday=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Berlin'})}catch(_){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}};
const nsQ=()=>{try{const q=JSON.parse(localStorage.getItem(NS_Q)||'{}');return q&&typeof q==='object'?q:{}}catch(_){return{}}};
// Zählen: nie in der Übungsrunde des Tutorials
function nsHit(k){if(!NS_ON()||document.body.classList.contains('tut-on'))return;const q=nsQ();q[k]=Math.min((q[k]||0)+1,200);
 try{localStorage.setItem(NS_Q,JSON.stringify(q))}catch(_){}clearTimeout(NS.t);NS.t=setTimeout(nsSend,2e4)}
// schicken: „aktiv“ (falls heute bzw. mit dieser Anmeldung noch nicht) und gesammelte Zähler; bei Fehler bleiben die Zähler für den nächsten Versuch
async function nsSend(keep){if(!NS_ON())return false;clearTimeout(NS.t);
 const q=nsQ(),has=Object.keys(q).length,day=nsToday();let mk=null;try{mk=JSON.parse(localStorage.getItem(NS_DAY)||'null')}catch(_){}
 const need=!mk||mk.d!==day||mk.a!==NS.uid;if(!has&&!need)return true;
 try{localStorage.removeItem(NS_Q)}catch(_){}
 const args={p_dev:nsDev(),p_typ:nsTyp(),p_hits:has?q:null};if(nsOff())args.p_off=true; // Server zählt dann nichts (außer ein anderes, normales Konto ist angemeldet)
 try{let a=null;if(window.CM_FAKE_SB){const r=await window.CM_FAKE_SB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message);a=r.data}
  else if(keep||!CMSB){const H={apikey:CM_CFG.key,'Content-Type':'application/json'},tk=cmTok()||NS.tok;if(tk)H.Authorization='Bearer '+tk;
   const r=await fetch(CM_CFG.url+'/rest/v1/rpc/stat_ping',{method:'POST',headers:H,body:JSON.stringify(args),keepalive:!!keep});if(!r.ok)throw new Error('http '+r.status);if(!keep)try{a=await r.json()}catch(_){}}
  else{const r=await CMSB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message);a=r.data}
  if(a&&(a.adm||a.dev))nsOffAuto(); // Admin-Konto bzw. dem Server bekanntes Admin-Gerät: ab jetzt nicht zählen (eine Wahl von Hand bleibt)
  try{localStorage.setItem(NS_DAY,JSON.stringify({d:day,a:NS.uid}))}catch(_){}return true}
 catch(e){const b=nsQ();Object.keys(q).forEach(k=>b[k]=Math.min((b[k]||0)+q[k],200));try{localStorage.setItem(NS_Q,JSON.stringify(b))}catch(_){}return false}}
// Anmeldung prüfen (supabase-js frischt eine abgelaufene Sitzung dabei auf) und „aktiv“ schicken; auch nach Anmelden/Abmelden (cmMeSave)
async function nsPing(){if(!NS_ON())return;try{const s=await cmSession();NS.uid=s&&s.user&&!s.user.is_anonymous?s.user.id:'';NS.tok=s&&s.access_token||null}catch(_){}return nsSend()}
// Gast-Anmeldung auf einem Gerät mit „nicht zählen“ dem Server melden (vor dem Start eines Marathons bzw. Gast-Schreiben), damit deren Zähler entfallen
async function nsOffReg(){if(!NS_ON()||!nsOff())return;try{const s=await cmSession(),u=s&&s.user;if(!u||!u.is_anonymous||NS.offU===u.id)return;
 const args={p_dev:nsDev(),p_typ:nsTyp(),p_off:true},sb=window.CM_FAKE_SB||CMSB||await cmSb(),r=await sb.rpc('stat_ping',args);if(!r.error)NS.offU=u.id}catch(_){}}
// „Gerade online“: jedes Gerät meldet sich im Presence-Kanal an (Schlüssel = Geräte-Kennung, mehrere Tabs zählen einmal); mit „nicht zählen“ nur zuhören
function nsOnline(sb){if(NS.ch||!sb||typeof sb.channel!=='function')return NS.ch;
 try{const ch=sb.channel('online',{config:{presence:{key:nsDev()}}});NS.ch=ch;
  ch.on('presence',{event:'sync'},()=>{try{NS.online=Object.keys(ch.presenceState()||{}).length}catch(_){NS.online=null}if(NS.sync)NS.sync()});
  ch.subscribe(st=>{if(st==='SUBSCRIBED'&&!nsOff())ch.track({t:nsTyp()})})}catch(_){NS.ch=null}return NS.ch}
// Start (js/start.js): kurz nach dem Laden, damit die Startseite zuerst steht
function nsStart(){if(!NS_ON())return;
 addEventListener('pagehide',()=>nsSend(true));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&Object.keys(nsQ()).length)nsSend(true)});
 setTimeout(()=>cmSb().then(sb=>{nsOnline(sb);return nsPing()}).catch(()=>{}),1500)}
