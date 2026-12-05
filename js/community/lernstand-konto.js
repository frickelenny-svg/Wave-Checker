/* js/community/lernstand-konto.js – „Mein Lernstand“ im Konto (05.12.2026, Lenny). Angemeldet (Konto, nicht Gast) gehen neue bzw. geänderte
   Einträge aus waveChecker.lernstand an Supabase (learn_save, gebündelt 2 s nach dem letzten Ergebnis), beim Start und beim Öffnen des Lernstands
   kommen geänderte Einträge vom Server (learn_list seit dem letzten Abruf, s.pt). Gäste speichern nur im Browser.
   Zuordnung (s.a = Konto, dem die Einträge im Browser gehören):
   · Gast meldet sich an (s.a leer): alle lokalen Einträge stehen schon in der Warteschlange s.q und werden ins Konto übernommen, s.a = Konto.
   · Abgemeldet oder anderes Konto (s.a ≠ aktuelles Konto): Einträge im Browser löschen (Dritte am selben Gerät sehen nichts), dann neu abrufen.
   Tabelle und Funktionen: supabase/schema.sql, Abschnitt „Mein Lernstand“. Ohne Verbindung bleibt alles lokal und wird später geschickt. */
let LST=null,LSB=false,LSMORE=false; // Zeitgeber, Abgleich läuft, Warteschlange noch nicht leer (mehr als 500)
const lsMe=()=>typeof fsMe==='function'?fsMe():null;
// Konto prüfen (beim Laden, nach Anmeldung/Abmeldung über cmMeSave): fremde Einträge entfernen, eigene behalten
function lsAcct(){const me=lsMe(),s=lsLoad(),id=me&&me.id||null;
 if(s.a&&s.a!==id){try{localStorage.removeItem(LSKEY)}catch(_){}if(typeof lsuStop==='function')lsuStop();if(id){const n=lsLoad();n.a=id;lsSave(n);lsSync()}return}
 if(id&&!s.a){s.a=id;s.q=s.l.map(e=>e.i);lsSave(s);lsSync()}} // Gast meldet sich an: alle lokalen Einträge ins Konto übernehmen
const lsOff=()=>!CM_ON||!lsMe()||(typeof TUT!=='undefined'&&TUT);
function lsSoon(){if(lsOff())return;clearTimeout(LST);LST=setTimeout(()=>lsSync(),2000)}
// Abgleich: erst schicken (Warteschlange), dann holen. pull=false: nur schicken.
async function lsSync(pull){if(lsOff())return false;if(LSB){LSB='again';return false}LSB=true;const me=lsMe();
 try{const ses=await cmSession();if(!ses||!ses.user||ses.user.id!==me.id||ses.user.is_anonymous)return false;
  let s=lsLoad();if(s.a&&s.a!==me.id)return false;
  const ids=(s.q||[]).slice(0,500),rows=ids.map(i=>s.l.find(e=>e.i===i)).filter(Boolean);
  if(rows.length){await cmRpc('learn_save',{p_rows:rows});s=lsLoad();const cur=new Map(s.l.map(e=>[e.i,JSON.stringify(e)]));
   s.q=(s.q||[]).filter(i=>!ids.includes(i)||rows.some(r=>r.i===i&&JSON.stringify(r)!==cur.get(i)));s.a=me.id;lsSave(s);LSMORE=s.q.length>0} // während des Sendens geänderte bleiben in der Warteschlange
  if(pull!==false){const r=await cmRpc('learn_list',{p_since:s.pt||null});if(r&&Array.isArray(r.rows)){s=lsLoad();const by=new Map(s.l.map(e=>[e.i,e]));
   r.rows.forEach(e=>{if(e&&e.i&&!(s.q||[]).includes(e.i))by.set(e.i,e)});s.l=[...by.values()].sort((a,b)=>a.t-b.t);s.pt=r.now;s.a=me.id;lsSave(s)}}
  return true}
 catch(e){return false} // ohne Verbindung bzw. Server ohne learn_save: lokal weiter
 finally{const again=LSB==='again'||LSMORE;LSB=false;LSMORE=false;if(again)lsSoon()}}
async function lsResetAcct(){if(lsOff())return;try{await cmRpc('learn_reset',{})}catch(_){}}
// Start: Konto prüfen, angemeldet abgleichen
setTimeout(()=>{lsAcct();if(!lsOff())lsSync()},600);
