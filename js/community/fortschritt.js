/* js/community/fortschritt.js – Lernfortschritt im Konto (03.12.2026, Lenny; Anlass: Handy Level 20, PC Level 54 im selben Konto).
   Angemeldet (Konto, nicht Gast) werden Punkte/Serie (waveChecker.progress), Ränge (.ranks), Tagesaufgabe (.daily), Rangaufstiege (.rankNew)
   und Quiz (.quiz ohne rep) mit Supabase abgeglichen (progress_save in supabase/schema.sql). localStorage bleibt Zwischenspeicher bzw.
   für Gäste der einzige Speicher. Pro Wert gilt immer der höhere Stand (Server, _jmax): so geht bei zwei Geräten nie Fortschritt verloren.
   Abläufe: Start der App → 'pull'; nach jedem Speichern (saveProgress, dSave, rSave, rnSave, qSave rufen fsSoon) gebündelt nach 1,5 s → 'save'
   (Serie von diesem Gerät, sie darf enden); erste Anmeldung eines Kontos auf diesem Gerät (waveChecker.progSync ≠ Konto) → 'merge' mit Hinweis
   „Dein Fortschritt wurde zusammengeführt.“, wenn beide Seiten etwas hatten und sich unterschieden; „Fortschritt zurücksetzen“ → 'reset'.
   Nie während eines Tutorials (die Übungsrunde rechnet in einer Sandbox). */
const FSKEYS=['progress','ranks','daily','rankNew','quiz'],FSFLAG='waveChecker.progSync';
let FST=null,FSB=false,FSQ=null,FSA=false; // Zeitgeber, läuft gerade, wartender Modus, Übernahme läuft (dann kein neues Speichern)
const fsMe=()=>{try{const m=JSON.parse(localStorage.getItem('waveChecker.commMe'));return m&&m.id?m:null}catch(_){return null}};
const fsOff=()=>!CM_ON||!fsMe()||FSA||(typeof TUT!=='undefined'&&TUT);
const fsLocal=()=>{const o={};FSKEYS.forEach(k=>{try{const v=JSON.parse(localStorage.getItem('waveChecker.'+k));if(v&&typeof v==='object')o[k]=v}catch(_){}});
 if(o.quiz){o.quiz={...o.quiz};delete o.quiz.rep}return o};
const fsStr=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((a,y)=>(a[y]=x[y],a),{}):x);
const fsHas=o=>!!(o.progress&&(o.progress.pts>0||o.progress.streak>0))||Object.keys(o).some(k=>k!=='progress'&&Object.keys(o[k]||{}).length);
function fsApply(d){FSA=true;try{FSKEYS.forEach(k=>{if(!d[k]||typeof d[k]!=='object')return;let v=d[k];if(k==='quiz'){const q=qLoad();v={...v};if(q.rep)v.rep=q.rep}
  try{localStorage.setItem('waveChecker.'+k,JSON.stringify(v))}catch(_){}});
 if(d.progress){st.pts=Math.max(0,+d.progress.pts||0);st.streak=Math.max(0,+d.progress.streak||0)}stats()}finally{FSA=false}}
const FSPRIO={reset:4,merge:3,save:2,pull:1};
async function fsRun(mode){if(fsOff())return;if(FSB){if(!FSQ||FSPRIO[mode]>FSPRIO[FSQ])FSQ=mode;return}const me=fsMe();FSB=true;
 try{const s=await cmSession();if(!s||!s.user||s.user.id!==me.id||s.user.is_anonymous)return;
  let first=false;try{first=localStorage.getItem(FSFLAG)!==me.id}catch(_){}
  const loc=fsLocal(),r=await cmRpc('progress_save',{p_data:loc,p_mode:first&&mode!=='reset'?'merge':mode});
  if(!r||!r.data||(typeof TUT!=='undefined'&&TUT))return;fsApply(r.data);
  if(first){try{localStorage.setItem(FSFLAG,me.id)}catch(_){}if(r.had&&fsHas(loc)&&fsStr(loc)!==fsStr(r.data))toast('Dein Fortschritt wurde zusammengeführt.')}}
 catch(e){} // ohne Verbindung bzw. Server ohne progress_save: lokal weiter, beim nächsten Speichern erneut
 finally{FSB=false;if(FSQ){const q=FSQ;FSQ=null;fsRun(q)}}}
function fsSoon(){if(fsOff())return;clearTimeout(FST);FST=setTimeout(()=>fsRun('save'),1500)}
async function fsReset(){if(fsOff())return;clearTimeout(FST);for(let i=0;FSB&&i<100;i++)await new Promise(r=>setTimeout(r,100));await fsRun('reset')} // wartet auf ein laufendes Speichern (05.12.2026)
// Anmeldung: cmMeSave ruft fsLogin mit dem Konto; beim ersten Mal auf diesem Gerät zusammenführen
function fsLogin(id){let f=null;try{f=localStorage.getItem(FSFLAG)}catch(_){}if(f!==id)fsRun('merge')}
// Start: angemeldet → Stand vom Server holen (lädt supabase-js vom eigenen Server; Gäste und Abgemeldete kontaktieren dafür nichts)
if(CM_ON&&fsMe())setTimeout(()=>fsRun('pull'),400);
