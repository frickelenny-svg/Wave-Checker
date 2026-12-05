/* js/community/erfassung.js – Nutzungsstatistik, Erfassung im Browser (05.12.2026, Lenny). Kein externer Dienst, keine Cookies, keine IP, kein Seitenverlauf.
   · „aktiv“: einmal pro Tag und Gerät stat_ping mit zufälliger Geräte-Kennung (localStorage waveChecker.statDev) und Gerätetyp (Handy/Tablet/PC);
     die Konto-ID bestimmt der Server aus der Anmeldung (nie aus dem Browser). Nach einer Anmeldung am selben Tag einmal erneut (ergänzt das Konto).
   · Zähler ohne Personenbezug: Runden je Modus (nsHit('r:count') aus fbRound bzw. quizAsk), geprüfte eigene Charts (nsHit('chart') aus progn).
     Gesammelt in waveChecker.statQ und gebündelt geschickt (20 s nach dem letzten Zählen, beim Verlassen der Seite mit keepalive).
   · „Gerade online“: Supabase Realtime Presence im Kanal „online“ (zählt offene Verbindungen je Gerät, speichert nichts).
   Nicht auf localhost/127.0.0.1 (Tests setzen window.NS_TEST), nur mit APP_CFG.statistik. Server: supabase/schema.sql, Abschnitt „Nutzungsstatistik“.
   Anzeige: js/community/statistik.js. Übersicht: docs/community.md, Abschnitt „Statistik“. */
const NS_DEV='waveChecker.statDev',NS_DAY='waveChecker.statDay',NS_Q='waveChecker.statQ';
const NS_ON=()=>!!(APP_CFG.statistik&&CM_CFG.url&&(window.NS_TEST||!/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname)));
const NS={ch:null,online:null,sync:null,t:0,uid:'',tok:null}; // Presence-Kanal, Anzahl online, Rückruf der Statistik-Seite, Zeitgeber, Anmeldung
function nsDev(){let d=null;try{d=localStorage.getItem(NS_DEV)}catch(_){}
 if(!d||!/^[a-z0-9-]{8,40}$/.test(d)){d=(crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')).toLowerCase();
  try{localStorage.setItem(NS_DEV,d)}catch(_){}}return d}
const nsTyp=()=>{const g=fbDevice();return g.startsWith('Handy')?'h':g.startsWith('Tablet')?'t':'p'}; // gleiche Einteilung wie das Feedback
const nsToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const nsQ=()=>{try{const q=JSON.parse(localStorage.getItem(NS_Q)||'{}');return q&&typeof q==='object'?q:{}}catch(_){return{}}};
// Zählen: nie in der Übungsrunde des Tutorials
function nsHit(k){if(!NS_ON()||document.body.classList.contains('tut-on'))return;const q=nsQ();q[k]=Math.min((q[k]||0)+1,200);
 try{localStorage.setItem(NS_Q,JSON.stringify(q))}catch(_){}clearTimeout(NS.t);NS.t=setTimeout(nsSend,2e4)}
// schicken: „aktiv“ (falls heute bzw. mit dieser Anmeldung noch nicht) und gesammelte Zähler; bei Fehler bleiben die Zähler für den nächsten Versuch
async function nsSend(keep){if(!NS_ON())return false;clearTimeout(NS.t);
 const q=nsQ(),has=Object.keys(q).length,day=nsToday();let mk=null;try{mk=JSON.parse(localStorage.getItem(NS_DAY)||'null')}catch(_){}
 const need=!mk||mk.d!==day||mk.a!==NS.uid;if(!has&&!need)return true;
 try{localStorage.removeItem(NS_Q)}catch(_){}
 const args={p_dev:nsDev(),p_typ:nsTyp(),p_hits:has?q:null};
 try{if(window.CM_FAKE_SB){const r=await window.CM_FAKE_SB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message)}
  else if(keep||!CMSB){const H={apikey:CM_CFG.key,'Content-Type':'application/json'},tk=cmTok()||NS.tok;if(tk)H.Authorization='Bearer '+tk;
   const r=await fetch(CM_CFG.url+'/rest/v1/rpc/stat_ping',{method:'POST',headers:H,body:JSON.stringify(args),keepalive:!!keep});if(!r.ok)throw new Error('http '+r.status)}
  else{const r=await CMSB.rpc('stat_ping',args);if(r.error)throw new Error(r.error.message)}
  try{localStorage.setItem(NS_DAY,JSON.stringify({d:day,a:NS.uid}))}catch(_){}return true}
 catch(e){const b=nsQ();Object.keys(q).forEach(k=>b[k]=Math.min((b[k]||0)+q[k],200));try{localStorage.setItem(NS_Q,JSON.stringify(b))}catch(_){}return false}}
// Anmeldung prüfen (supabase-js frischt eine abgelaufene Sitzung dabei auf) und „aktiv“ schicken; auch nach Anmelden/Abmelden (cmMeSave)
async function nsPing(){if(!NS_ON())return;try{const s=await cmSession();NS.uid=s&&s.user&&!s.user.is_anonymous?s.user.id:'';NS.tok=s&&s.access_token||null}catch(_){}return nsSend()}
// „Gerade online“: jedes Gerät meldet sich im Presence-Kanal an (Schlüssel = Geräte-Kennung, mehrere Tabs zählen einmal)
function nsOnline(sb){if(NS.ch||!sb||typeof sb.channel!=='function')return NS.ch;
 try{const ch=sb.channel('online',{config:{presence:{key:nsDev()}}});NS.ch=ch;
  ch.on('presence',{event:'sync'},()=>{try{NS.online=Object.keys(ch.presenceState()||{}).length}catch(_){NS.online=null}if(NS.sync)NS.sync()});
  ch.subscribe(st=>{if(st==='SUBSCRIBED')ch.track({t:nsTyp()})})}catch(_){NS.ch=null}return NS.ch}
// Start (js/start.js): kurz nach dem Laden, damit die Startseite zuerst steht
function nsStart(){if(!NS_ON())return;
 addEventListener('pagehide',()=>nsSend(true));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&Object.keys(nsQ()).length)nsSend(true)});
 setTimeout(()=>cmSb().then(sb=>{nsOnline(sb);return nsPing()}).catch(()=>{}),1500)}
