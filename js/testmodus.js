/* js/testmodus.js – Admin-Testmodus (21.12.2026, Lenny). ERSTES Skript, vor js/konfig.js. Übersicht: docs/testmodus.md.
   Lenny probiert die App aus wie ein neuer Besucher bzw. mit seinem Konto, ohne dass etwas gezählt wird oder sich etwas ändert. Gilt nur für diesen Tab.
   Bewusst unterhalb der App gebaut, damit auch künftige Funktionen ohne Zutun dabei sind:
   · Speicher: localStorage und sessionStorage sind im Testmodus Ersatzspeicher (tmStore). Sie liegen im echten sessionStorage dieses Tabs unter wcTest.…,
     beim Beenden (oder Schließen des Tabs) sind sie weg. „neu“ startet leer, „konto“ mit einer Kopie. Der echte localStorage wird nie beschrieben;
     einzige Ausnahme: frischt Supabase die Anmeldung des Admins auf, geht die neue Sitzung zurück (sonst wäre er nach dem Test abgemeldet).
   · Server: fetch ist umgeleitet (tmFetch). Jeder Funktionsaufruf läuft über test_rpc (supabase/schema.sql): echt ausgeführt, danach zurückgenommen.
     Dateien, direkte Schreibzugriffe und Edge Functions, die nicht in TMFN stehen, sind gesperrt (Fehler test_mode).
   · EW-Marathon braucht einen gespeicherten Lauf: läuft über einen Wegwerf-Gast (test_guests), der nie zählt, nie in die Rangliste kommt und beim
     Beenden gelöscht wird.
   · Statistik zusätzlich ganz aus: NS_ON und nsOff (js/community/erfassung.js) fragen TM.on.
   Start nur über test_start auf dem Server (nur Admin-Konto). Neue Edge Function, die im Test laufen soll: in TMFN eintragen. */
const TMKEY='wcTest',TMAUTH='waveChecker.commAuth'; // TMAUTH = CM_AUTHKEY (js/community/daten.js)
const TM={on:false,dead:false,s:null,ss:null,ls:null,fetch:window.fetch?window.fetch.bind(window):null,H:36}; // s = {m: 'neu'|'konto', tok, uid, own, g: Wegwerf-Gast, gs: Kennungen der Gäste}
const tmJson=s=>{try{return JSON.parse(s)}catch(_){return null}};
const tmSave=()=>{if(!TM.dead)try{TM.ss.setItem(TMKEY,JSON.stringify(TM.s))}catch(_){}};
const tmWipe=()=>{for(const k of Object.keys(TM.ss))if(k.startsWith(TMKEY))TM.ss.removeItem(k)};

// ---- Ersatzspeicher mit denselben Methoden wie localStorage (auch Object.keys, length, key(i)). auth = Anmeldung des Admins durchreichen („konto“)
function tmStore(pre,auth){const M=new Map();for(const k of Object.keys(TM.ss))if(k.startsWith(pre))M.set(k.slice(pre.length),TM.ss.getItem(k));
 const put=(k,v)=>{M.set(k,v);try{TM.ss.setItem(pre+k,v)}catch(_){}},del=k=>{M.delete(k);TM.ss.removeItem(pre+k)}; // Speicher voll: gilt bis zum Neuladen
 const thru=k=>auth&&k===TMAUTH&&!TM.s.own,keys=()=>{const a=[...M.keys()];if(auth&&!TM.s.own&&TM.ls.getItem(TMAUTH)!=null)a.push(TMAUTH);return a};
 const api={
  getItem(k){k=String(k);if(thru(k))return TM.ls.getItem(k);return M.has(k)?M.get(k):null},
  setItem(k,v){k=String(k);v=String(v);if(TM.dead)return;
   if(thru(k)){const n=tmJson(v),o=tmJson(TM.ls.getItem(k)); // aufgefrischte Sitzung desselben Kontos: echt speichern (nur neuere); anderes Konto: nur im Test
    if(n&&n.user&&n.user.id===TM.s.uid){if(!o||(n.expires_at||0)>(o.expires_at||0))TM.ls.setItem(k,v);return}
    TM.s.own=1;tmSave()}
   put(k,v)},
  removeItem(k){k=String(k);if(TM.dead)return;if(thru(k)){TM.s.own=1;tmSave()}del(k)}, // im Test abgemeldet: echte Anmeldung bleibt
  clear(){if(!TM.dead)[...M.keys()].forEach(del)},
  key(i){const a=keys();return i>=0&&i<a.length?a[i]:null}};
 return new Proxy({},{get:(_,k)=>k==='length'?keys().length:typeof k!=='string'?undefined:Object.prototype.hasOwnProperty.call(api,k)?api[k]:api.getItem(k)==null?undefined:api.getItem(k),
  set:(_,k,v)=>{api.setItem(k,v);return true},has:(_,k)=>typeof k==='string'&&(k in api||api.getItem(k)!=null),deleteProperty:(_,k)=>{api.removeItem(k);return true},
  ownKeys:keys,getOwnPropertyDescriptor:(_,k)=>{const v=typeof k==='string'?api.getItem(k):null;return v==null?undefined:{value:v,writable:true,enumerable:true,configurable:true}}})}

// ---- Aufrufe an den Server
const TMRX=/^https?:\/\/([^/]+)\/(rest|auth|storage|functions)\/v1\/([^?#]*)/;
const tmRes=(status,o)=>new Response(status===204?null:JSON.stringify(o),{status,headers:{'Content-Type':'application/json'}});
const tmBlock=()=>tmRes(403,{message:'test_mode',error:'test_mode',code:'test_mode',msg:'test_mode'});
// Edge Functions im Testmodus: true bzw. Prüfung = normal durchlassen, 'guest' = als Wegwerf-Gast; alles andere ist gesperrt
const TMFN={uebersetzen:true,prognosen:b=>b.action==='search'||b.action==='price',marathon:'guest'};
const tmSub=h=>{try{const p=String(h||'').replace(/^Bearer\s+/i,'').split('.')[1];return JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/'))).sub||null}catch(_){return null}};
const tmPost=(path,body,tok,x)=>TM.fetch(CM_CFG.url+path,{method:'POST',headers:{apikey:CM_CFG.key,'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:JSON.stringify(body||{}),...(x||{})});
// Gast-Anmeldung als Wegwerf-Gast der Testsitzung eintragen, bevor sie benutzt wird
async function tmReg(j){const u=j&&j.user&&j.user.id;if(!u)return false;const r=await tmPost('/rest/v1/rpc/test_guest',{p_token:TM.s.tok},j.access_token);if(!r.ok)return false;
 TM.s.gs=[...(TM.s.gs||[]),u];tmSave();return true}
let TMG=null; // laufende Anmeldung des Wegwerf-Gasts
function tmGuest(){const g=TM.s.g;if(g&&g.exp*1000>Date.now()+6e4)return Promise.resolve(g.tok);
 return TMG||(TMG=(async()=>{let r=g?await tmPost('/auth/v1/token?grant_type=refresh_token',{refresh_token:g.ref}):null,neu=false;if(!r||!r.ok){r=await tmPost('/auth/v1/signup',{});neu=true}
  const j=await r.json();if(!r.ok||!j.access_token||neu&&!await tmReg(j))throw new Error('network');
  TM.s.g={tok:j.access_token,ref:j.refresh_token,exp:j.expires_at||Date.now()/1000+(j.expires_in||3600)};tmSave();return j.access_token})().finally(()=>{TMG=null}))}
async function tmFn(url,init,name,body){const how=TMFN[name];if(!how||typeof how==='function'&&!how(body))return tmBlock();if(how!=='guest')return TM.fetch(url,init);
 if(body.action==='claim')return tmRes(400,{error:'mt_claim'}); // nie in die echte Rangliste
 const h=new Headers(init.headers);if((TM.s.gs||[]).includes(tmSub(h.get('Authorization'))))return TM.fetch(url,{...init,headers:h});
 h.set('Authorization','Bearer '+await tmGuest());const r=await TM.fetch(url,{...init,headers:h}),d=await r.json().catch(()=>null);
 if(d&&d.guest){d.guest=false;if(d.run){d.run.guest=false;d.run.claim=null}} // angemeldet: Ansicht wie mit Konto
 return tmRes(r.status,d)}
async function tmFetch(input,init){const url=typeof input==='string'?input:input&&input.url||String(input),m=TMRX.exec(url);if(!m||m[1]===location.host)return TM.fetch(input,init);
 if(typeof input==='object'&&input.method)init={method:input.method,headers:input.headers,body:/^(GET|HEAD)$/.test(input.method)?undefined:await input.clone().text(),...(init||{})};
 init=init||{};if(TM.dead)return tmBlock();
 const art=m[2],path=m[3],meth=String(init.method||'GET').toUpperCase(),read=meth==='GET'||meth==='HEAD',body=typeof init.body==='string'&&tmJson(init.body)||{};
 if(art==='rest'){if(read)return TM.fetch(url,init);const fn=/^rpc\/(\w+)$/.exec(path);if(!fn||meth!=='POST')return tmBlock();
  const r=await TM.fetch(url.slice(0,m[0].length-fn[1].length)+'test_rpc',{...init,body:JSON.stringify({p_token:TM.s.tok,p_fn:fn[1],p_args:body})});
  if(!r.ok&&/test_expired/.test(await r.clone().text()))tmEnd(); // Schlüssel abgelaufen (24 h) oder nie echt gewesen
  return r}
 if(art==='auth'){if(path==='logout')return tmRes(204); // sonst wären alle Geräte des Kontos abgemeldet; gelöscht wird nur die Anmeldung im Test
  if(path==='otp')return TM.fetch(url,{...init,body:JSON.stringify({...body,create_user:false})}); // keine neuen Konten
  if(path==='signup'){if(body.email||body.phone)return tmBlock();const r=await TM.fetch(url,init);if(!r.ok)return r;return await tmReg(await r.clone().json().catch(()=>null))?r:tmBlock()}
  return read||/^(token|verify)$/.test(path)?TM.fetch(url,init):tmBlock()}
 if(art==='storage')return read||meth==='POST'&&/^object\/(sign|list|list-v2|info)\//.test(path)?TM.fetch(url,init):tmBlock();
 return tmFn(url,init,path.split('/')[0],body)}

// ---- Beim Laden: läuft in diesem Tab ein Test?
(()=>{try{TM.ss=window.sessionStorage;TM.ls=window.localStorage;TM.s=tmJson(TM.ss.getItem(TMKEY))}catch(_){return}
 if(!TM.s||!TM.s.tok||!/^(neu|konto)$/.test(TM.s.m)){TM.s=null;return}
 const konto=TM.s.m==='konto';
 if(konto&&!TM.s.cp){for(const k of Object.keys(TM.ls))if(k!==TMAUTH)try{TM.ss.setItem(TMKEY+'.l.'+k,TM.ls.getItem(k))}catch(_){}TM.s.cp=1;tmSave()} // Kopie des Spielstands, einmal
 const L=tmStore(TMKEY+'.l.',konto),S=tmStore(TMKEY+'.s.');
 try{Object.defineProperty(window,'localStorage',{value:L,configurable:true});Object.defineProperty(window,'sessionStorage',{value:S,configurable:true})}catch(_){}
 if(window.localStorage!==L||window.sessionStorage!==S){tmWipe();TM.s=null;if(window.localStorage===L)location.reload();return} // Browser lässt keinen Ersatz zu: lieber kein Testmodus als echte Daten anfassen
 TM.on=true;window.fetch=tmFetch;
 if(navigator.sendBeacon)navigator.sendBeacon=u=>!!u; // nichts nebenbei schicken
 try{delete window.PushManager}catch(_){} // das Push-Abo gehört dem Browser, nicht dem Test
 if(window.BroadcastChannel){const B=window.BroadcastChannel;window.BroadcastChannel=class extends B{constructor(n){super(TMKEY+'.'+n)}}} // „abgemeldet“ im Test darf andere Tabs nicht erreichen
 const R=document.documentElement,th=L.getItem('waveChecker.theme');R.classList.add('tm');R.style.setProperty('--tmh',TM.H+'px');if(th)R.dataset.theme=th;else delete R.dataset.theme;
 const bar=()=>{if(document.getElementById('tmbar'))return;const b=document.createElement('div');b.id='tmbar';b.className='tmbar';b.setAttribute('role','status');
  b.innerHTML='<span>'+t('Testmodus · wird nicht gezählt')+'</span><button type="button" id="tmend">'+t('Beenden')+'</button>';document.body.appendChild(b);b.querySelector('button').onclick=()=>tmEnd()};
 document.addEventListener('DOMContentLoaded',bar)})();

// ---- Starten (nur Moderation bzw. „Statistik“) und Beenden
const tmBtn=()=>TM.on||!(CMS.me&&CMS.me.admin)?'':'<button class="cmadm nsgo" id="tmgo" onclick="cmSheet(\'test\')">'+ICON.scan+t('Testmodus starten')+'</button>';
function tmSheetHtml(S){const o=(m,a,b)=>'<button class="tmopt" data-tm="'+m+'" onclick="tmStart(\''+m+'\')"'+(S.busy?' disabled':'')+'><b>'+t(a)+'</b><span>'+t(b)+'</span></button>';
 return '<h2>'+t('Testmodus starten')+'</h2><p class="mut">'+t('Nichts wird gezählt, deine echten Daten bleiben unberührt. Beim Beenden wird alles aus dem Test verworfen.')+'</p>'+
  o('neu','Wie ein neuer Besucher','Erster Besuch mit Einstufungsfrage, nicht angemeldet')+o('konto','Mit meinem Konto','Angemeldet, mit einer Kopie deines Fortschritts')+
  '<p class="mut cmsmall">'+t('Gilt nur für diesen Tab. Beiträge, Nachrichten und gespeicherte Charts werden im Testmodus nicht angelegt.')+'</p><button class="cmtx" onclick="cmSheet()">'+t('Abbrechen')+'</button>'}
async function tmStart(m){const S=CMS.sheet;if(!S||S.busy||TM.on)return;S.busy=true;S.msg='';cmRender();
 try{const r=await cmRpc('test_start');tmWipe();TM.ss.setItem(TMKEY,JSON.stringify({m,tok:r.token,uid:r.user}));location.replace(location.pathname)} // ohne Adresszusätze, sonst gilt der Besuch als geteilter Link
 catch(e){S.busy=false;S.msg=cmErrText(e);if(CMS.sheet===S)cmRender()}}
async function tmEnd(){if(!TM.on||TM.dead)return;const tok=TM.s.tok;TM.dead=true;const b=document.getElementById('tmend');if(b)b.disabled=true; // ab hier schreibt und schickt die Seite nichts mehr
 try{await Promise.race([tmPost('/rest/v1/rpc/test_end',{p_token:tok},null,{keepalive:true}),new Promise(r=>setTimeout(r,2500))])}catch(_){} // ohne Verbindung: der Server räumt nach 24 h selbst auf
 tmWipe();location.replace(location.pathname)}
