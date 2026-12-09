/* js/community/mitteilungen.js – Push-Mitteilungen und installierbare Web-App (02.12.2026, Lenny). Gestaltung: DESIGN.md, Abschnitt „Mitteilungen“.
   · Service Worker /sw.js (nur Push und Öffnen beim Antippen, kein Zwischenspeicher), Manifest /manifest.webmanifest, Symbole in icons/.
   · Erlaubnis nie beim Laden: Erst beim Öffnen eines Privatchats bzw. nach dem Senden einer Freundschaftsanfrage fragt ein kleiner Hinweis
     „Mitteilungen bei neuen Nachrichten?“ (pushAskShow, Ja/Später); erst „Ja“ startet die Abfrage des Browsers (pushOn). iPhone/iPad ohne
     Home-Bildschirm: statt der Abfrage die Anleitung zum Hinzufügen (pushHowTo).
   · Konto-Bereich im Rang-Blatt (rkAcctHtml, js/ui/raenge.js): „Mitteilungen“ mit Schaltern Privatnachrichten · Freundschaftsanfragen · Antworten
     auf meine Beiträge und „Alle Mitteilungen aus“ (pushPanelFill), dazu „Als App installieren“ mit Anleitung je Gerät (pushInstHtml).
   · Antippen einer Mitteilung öffnet genau den Chat bzw. Beitrag (pushGo; Adresse ?community=1&dm=…, &post=…, &freunde=anfragen).
   · „Chat gerade offen“ meldet pushHere alle 15 Sekunden an die Datenbank (dm_here), dann kommt für diesen Chat keine Mitteilung.
   Abos und Einstellungen: supabase/schema.sql (Abschnitt „Push-Mitteilungen“), Versand: supabase/functions/push-senden. Übersicht: docs/community.md.
   localStorage: waveChecker.pushAsk ({later: Zeitpunkt „Später“, off: „Alle aus“}), waveChecker.pushEp (Adresse des eigenen Abos auf diesem Gerät). */
const PUSH_KEY='BDpp_uvw3FeQczR3Xn1AC3ZP_aJ0sYK_b7TMlOBgOXhtnOnwFiCRVRbk3gqKGsw_JKlz_nkjNDiWmsKLv34BSQQ'; // öffentlicher VAPID-Schlüssel (der private steht nur als Secret in Supabase)
const PUSH_ASK='waveChecker.pushAsk',PUSH_EP='waveChecker.pushEp',PUSH_LATER=14*864e5; // „Später“: frühestens nach 14 Tagen wieder fragen
const PSI={bell:ico('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
 share:ico('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/>'),install:ico('<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M5 19h14"/>')};
let PUSHREG=null,PUSHBIP=null,PUSHHT=0,PUSHHC=null,PUSHSYNC=false,PUSHSHEET=null;

// ---------------------------------------------------------------- Gerät und Browser
const pushIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const pushAndroid=()=>/Android/i.test(navigator.userAgent);
const pushStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;
const pushNeedHome=()=>pushIOS()&&!pushStandalone(); // iPhone/iPad: Mitteilungen nur als App vom Home-Bildschirm (ab iOS 16.4)
const pushDev=()=>pushIOS()?(/iPhone|iPod/.test(navigator.userAgent)?'iPhone':'iPad'):pushAndroid()?(/Mobile/.test(navigator.userAgent)?'Handy':'Tablet'):'PC';
const pushPerm=()=>'Notification' in window?Notification.permission:'denied';
const pushAskLoad=()=>{try{return JSON.parse(localStorage.getItem(PUSH_ASK))||{}}catch(_){return{}}};
const pushAskSave=o=>{try{localStorage.setItem(PUSH_ASK,JSON.stringify(Object.assign(pushAskLoad(),o)))}catch(_){}};
const pushEp=()=>{try{return localStorage.getItem(PUSH_EP)}catch(_){return null}};
function pushKeyBytes(){const s=atob(PUSH_KEY.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-PUSH_KEY.length%4)%4)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}

// Service Worker beim Laden anmelden (nur eigener Server, lädt nichts zwischen); nötig für Mitteilungen und das Öffnen beim Antippen
function pushReg(){if(!('serviceWorker' in navigator)||!window.isSecureContext)return Promise.resolve(null);
 return PUSHREG||(PUSHREG=navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{PUSHREG=null;return null}))}
async function pushSub(){const r=await pushReg();if(!r||!r.pushManager)return null;try{return await r.pushManager.getSubscription()}catch(_){return null}}

// ---------------------------------------------------------------- Ein- und ausschalten
// Ja bzw. „Mitteilungen einschalten“: Abfrage des Browsers (direkt im Tipp, Safari verlangt das), Abo anlegen, in Supabase speichern
async function pushOn(){if(pushNeedHome()){pushHowTo();return false}
 if(!pushOk()){toast('Dieser Browser kann keine Mitteilungen empfangen.');return false}
 let p=pushPerm();if(p==='default'){try{p=await Notification.requestPermission()}catch(_){p='denied'}}
 if(p!=='granted'){pushAskSave({later:Date.now()});toast('Mitteilungen sind im Browser blockiert. Du kannst sie in den Website-Einstellungen erlauben.');return false}
 try{const r=await pushReg();if(!r)throw new Error('sw');await navigator.serviceWorker.ready;
  let s=await r.pushManager.getSubscription();if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKeyBytes()});
  const j=s.toJSON();await cmRpc('push_sub_save',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_device:pushDev()});
  try{localStorage.setItem(PUSH_EP,j.endpoint)}catch(_){}pushAskSave({off:false,later:0});toast('Mitteilungen sind an');return true}
 catch(e){toast(esc(cmMissing(e)?'Mitteilungen sind auf dem Server noch nicht eingerichtet.':e&&e.message==='sw'?'Mitteilungen gehen in diesem Browser gerade nicht.':cmErrText(e,CMS.me)));return false}}
// aus: dieses Gerät (all = false; beim Abmelden) bzw. alle Geräte des Kontos („Alle Mitteilungen aus“). Das Abo wird gelöscht.
async function pushOff(all){const s=await pushSub(),ep=s&&s.endpoint||pushEp();
 if(all||ep){try{await cmRpc('push_sub_delete',{p_endpoint:all?null:ep})}catch(_){}}
 if(s){try{await s.unsubscribe()}catch(_){}}try{localStorage.removeItem(PUSH_EP)}catch(_){}if(all)pushAskSave({off:true})}
// Beim Abmelden bzw. Konto löschen: Abo dieses Geräts weg, damit der nächste Nutzer am Gerät nichts vom vorigen bekommt
async function pushLeave(){if(!pushEp()&&!(PUSHREG&&await pushSub()))return;await pushOff(false)}
// Nach dem Laden des Profils (einmal je Seitenaufruf): Hat der Browser das Abo erneuert oder entzogen, die Datenbank nachziehen
async function pushSync(){if(PUSHSYNC||!pushOk()||!dmAcct())return;PUSHSYNC=true;const old=pushEp();if(!old)return;
 const s=pushPerm()==='granted'?await pushSub():null;if(s&&s.endpoint===old)return;
 try{if(s){const j=s.toJSON();await cmRpc('push_sub_save',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_device:pushDev()});localStorage.setItem(PUSH_EP,j.endpoint)}
  await cmRpc('push_sub_delete',{p_endpoint:old});if(!s)localStorage.removeItem(PUSH_EP)}catch(_){}}

// ---------------------------------------------------------------- Hinweis „Mitteilungen bei neuen Nachrichten?“
// Erst beim Öffnen eines Privatchats bzw. nach einer gesendeten Anfrage; nicht nach „Alle aus“, nicht 14 Tage nach „Später“, nicht wenn schon an
function pushAskWant(){if(!CM_ON||!dmAcct())return null;const A=pushAskLoad();if(A.off||(A.later&&Date.now()-A.later<PUSH_LATER))return null;
 if(pushNeedHome())return 'ios';if(!pushOk()||pushPerm()==='denied')return null;if(pushPerm()==='granted'&&pushEp())return null;return 'ask'}
function pushAskShow(){const w=pushAskWant();if(!w||CMS.pushAsk)return;CMS.pushAsk=w;pushAskPut()}
function pushAskHtml(){const w=CMS.pushAsk;if(!w)return '';
 return '<div class="psask" role="region" aria-label="Mitteilungen"><span class="psico">'+PSI.bell+'</span><span class="pstx"><b>Mitteilungen bei neuen Nachrichten?</b><span>'+
  (w==='ios'?'Auf dem iPhone gehen Mitteilungen nur, wenn Wave Checker auf dem Home-Bildschirm liegt.':'Du erfährst sofort von Privatnachrichten, Freundschaftsanfragen und Antworten.')+
  '</span></span><span class="psbt"><button class="cmtx" data-ps="later">Später</button><button class="p" data-ps="'+(w==='ios'?'howto':'yes')+'">'+(w==='ios'?'So geht’s':'Ja')+'</button></span></div>'}
// in die gerade sichtbare Ansicht setzen (Chat: unter den Kopf, sonst oben); cmRender setzt ihn danach selbst (pushAskIn)
function pushAskPut(){const v=$('#view .cmw');if(!v||v.querySelector('.psask'))return;const h=pushAskHtml();if(!h)return;
 const head=v.querySelector('.cmdm .dmhead');if(head)head.insertAdjacentHTML('afterend',h);else v.insertAdjacentHTML('afterbegin',h)}
function pushAskIn(html){if(!CMS.pushAsk||!/^(dm|friends|post|list|feed)$/.test(CMS.v))return html;
 return CMS.v==='dm'?html.replace(/(<div class="dmhead">[\s\S]*?<\/div>)(<div class="dm)/,'$1'+pushAskHtml()+'$2'):pushAskHtml()+html}
function pushAskDone(){CMS.pushAsk=null;document.querySelectorAll('.psask').forEach(e=>e.remove())}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ps]');if(!b)return;const k=b.dataset.ps;
 if(k==='later'){pushAskSave({later:Date.now()});pushAskDone()}
 else if(k==='howto'){pushHowTo()}
 else if(k==='yes'){pushAskDone();pushOn()}}); // pushOn direkt im Tipp: die Abfrage des Browsers braucht die Nutzer-Geste

// ---------------------------------------------------------------- Anleitung „Als App installieren“ (Blatt über allem)
const PUSHSTEPS={
 ios:['Tippe in Safari unten auf Teilen '+'<span class="psk">'+PSI.share+'</span>.','Wähle „Zum Home-Bildschirm“ (eventuell etwas nach unten scrollen) und tippe auf „Hinzufügen“.',
  'Öffne Wave Checker über das neue Symbol auf dem Home-Bildschirm, melde dich an und schalte im Rang-Symbol unter „Mitteilungen“ die Mitteilungen ein.'],
 android:['Tippe in Chrome oben rechts auf das Menü ⋮.','Wähle „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ und bestätige.','Wave Checker liegt dann wie eine App auf deinem Startbildschirm.'],
 pc:['Klicke in Chrome oder Edge rechts in der Adressleiste auf das Installieren-Symbol '+'<span class="psk">'+PSI.install+'</span>.','Oder: Menü ⋮ → „App installieren“ (Edge: „Apps“ → „Diese Website als App installieren“).','Wave Checker öffnet sich dann in einem eigenen Fenster.']};
const pushKind=()=>pushIOS()?'ios':pushAndroid()?'android':'pc';
function pushHowTo(){if(PUSHSHEET)return;const k=pushKind(),y=window.scrollY;
 const o=document.createElement('div');o.className='cmsheet pshow';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','pshh');o.tabIndex=-1;
 o.innerHTML='<div class="cmsh-in"><div class="pshd"><h2 id="pshh">Als App installieren</h2><button class="rkx" aria-label="Schließen">'+ICON.x+'</button></div>'+
  (k==='ios'?'<p class="mut">Auf dem iPhone und iPad kommen Mitteilungen nur, wenn Wave Checker auf dem Home-Bildschirm liegt (ab iOS 16.4).</p>':'<p class="mut">Wave Checker startet dann wie eine App, ohne Adressleiste.</p>')+
  '<ol class="pssteps">'+PUSHSTEPS[k].map(t=>'<li>'+t+'</li>').join('')+'</ol>'+
  (k!=='ios'&&PUSHBIP?'<button class="p" id="psinst">Jetzt installieren</button>':'')+'<button id="psok">Verstanden</button></div>';
 const close=()=>{removeEventListener('keydown',key,true);o.remove();PUSHSHEET=null;if(!RKS)document.documentElement.classList.remove('fbo-on');window.scrollTo(0,y)};
 const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close()}};addEventListener('keydown',key,true);
 o.onclick=e=>{if(e.target===o)close()};o.querySelector('.rkx').onclick=close;o.querySelector('#psok').onclick=close;
 const ib=o.querySelector('#psinst');if(ib)ib.onclick=()=>{close();pushInstall()};
 PUSHSHEET=o;document.documentElement.classList.add('fbo-on');document.body.appendChild(o);o.focus({preventScroll:true})}
// Installieren-Knopf des Browsers (Chrome/Edge auf Android und PC): Ereignis merken, Leiste des Browsers bleibt wie sie ist
addEventListener('beforeinstallprompt',e=>{PUSHBIP=e});
addEventListener('appinstalled',()=>{PUSHBIP=null});
async function pushInstall(){const e=PUSHBIP;if(!e)return pushHowTo();PUSHBIP=null;try{await e.prompt()}catch(_){pushHowTo()}}

// ---------------------------------------------------------------- Konto-Bereich im Rang-Blatt
function pushInstHtml(){if(pushStandalone())return '';
 return '<div class="rkrow psinst"><span><b>Als App installieren</b><span class="rksm mut">'+(pushIOS()?'Teilen → „Zum Home-Bildschirm“. Auf dem iPhone nötig für Mitteilungen.':
  'Mit dem Installieren-Knopf deines Browsers, startet dann wie eine App.')+'</span></span><button id="psinstb">'+(PUSHBIP&&!pushIOS()?'Installieren':'Anleitung')+'</button></div>'}
const PUSHPREF=[['dm','Privatnachrichten'],['req','Freundschaftsanfragen'],['reply','Antworten auf meine Beiträge'],['fc','Meine Prognosen ausgewertet'],['wk','Wochenrückblick am Sonntagabend'],['mt','Neuer EW-Marathon am Montag']]; // mt: EW-Marathon (09.12.2026, anfangs an)
// fc seit 05.12.2026, wk („Mein Lernstand“, anfangs aus) seit 05.12.2026
// Teil „Mitteilungen“ (nur Konten). Zuerst sofort aus dem Browser, dann der Stand aus Supabase (push_state)
async function pushPanelFill(root){const el=root&&root.querySelector('#rkpush');if(!el)return;
 const set=h=>{if(el.isConnected||root.isConnected)el.innerHTML='<p class="rkh">Mitteilungen</p>'+h;bind()};
 const btn=(id,t,c)=>'<button id="'+id+'"'+(c?' class="'+c+'"':'')+'>'+t+'</button>';
 function bind(){const on=(q,f)=>{const b=el.querySelector(q);if(b)b.onclick=f};
  on('#pson',async()=>{if(await pushOn())pushPanelFill(root)});on('#pshow',pushHowTo);
  on('#psoff',async()=>{if(!confirm('Alle Mitteilungen ausschalten? Das Abo wird auf allen deinen Geräten gelöscht.'))return;await pushOff(true);toast('Mitteilungen sind aus');pushPanelFill(root)});
  el.querySelectorAll('[data-pp]').forEach(b=>b.onclick=async()=>{const S=el.__st;if(!S)return;const k=b.dataset.pp,v=!S[k];S[k]=v;b.setAttribute('aria-checked',v);
   try{await cmRpc('push_prefs_set',{p_dm:S.dm,p_req:S.req,p_reply:S.reply,p_fc:S.fc,...('wk' in S?{p_wk:S.wk}:{}),...('mt' in S?{p_mt:S.mt}:{})})}catch(e){S[k]=!v;b.setAttribute('aria-checked',!v);toast(esc(cmErrText(e,CMS.me)))}})}
 if(pushNeedHome())return set('<p class="mut rksm">Auf dem iPhone und iPad kommen Mitteilungen nur, wenn Wave Checker auf dem Home-Bildschirm liegt.</p>'+btn('pshow','So geht’s','p'));
 if(!pushOk())return set('<p class="mut rksm">Dieser Browser kann keine Mitteilungen empfangen.</p>');
 set('<p class="mut rksm">Lädt …</p>');
 const s=pushPerm()==='granted'?await pushSub():null;let st;
 try{st=await cmRpc('push_state',{p_endpoint:s&&s.endpoint||null})}
 catch(e){return set('<p class="mut rksm">'+(cmMissing(e)?'Mitteilungen sind auf dem Server noch nicht eingerichtet.':'Mitteilungen lassen sich gerade nicht laden.')+'</p>')}
 el.__st=st;
 if(!st.on){if(s&&pushEp()===s.endpoint)try{localStorage.removeItem(PUSH_EP)}catch(_){} // auf einem anderen Gerät „Alle aus“ gewählt
  return set(pushPerm()==='denied'?'<p class="mut rksm">Mitteilungen sind für diese Seite im Browser blockiert. Erlaube sie in den Website-Einstellungen (Symbol links neben der Adresse) und tippe dann hier.</p>'+btn('pson','Mitteilungen einschalten','p'):
   '<p class="mut rksm">Erfahre sofort von neuen Privatnachrichten, Freundschaftsanfragen und Antworten auf deine Beiträge.</p>'+btn('pson','Mitteilungen einschalten','p'))}
 set('<div class="pssws">'+PUSHPREF.filter(([k])=>!/^(fc|wk|mt)$/.test(k)||k in st).map(([k,t])=>'<button class="pssw" role="switch" aria-checked="'+!!st[k]+'" data-pp="'+k+'"><span>'+t+'</span><i aria-hidden="true"></i></button>').join('')+'</div>'+
  '<p class="mut rksm">An auf '+(st.devices>1?st.devices+' Geräten':'diesem Gerät')+'. Du kannst Mitteilungen auch im Browser abschalten.</p>'+btn('psoff','Alle Mitteilungen aus','cmdn'))}

// ---------------------------------------------------------------- Antippen einer Mitteilung: genau den Chat bzw. Beitrag öffnen
// Ziel aus der Adresse (?community=1&dm=12 | &post=34 | &freunde=anfragen|chats), für community(go) in js/community/community.js
function pushTarget(search){let q;try{q=new URLSearchParams(search)}catch(_){return null}const dm=+q.get('dm'),post=+q.get('post'),fr=q.get('freunde');
 return dm>0?{dm}:post>0?{post}:fr?{fr:fr==='anfragen'?'req':'chats'}:q.get('admin')==='wertungen'?{adm:'ff'}:null} // admin=wertungen: Wertungsmeldung (08.12.2026)
function pushGo(url){if(!CM_ON)return;let u;try{u=new URL(url,location.href)}catch(_){return}
 if(u.searchParams.has('lernstand')){if(PUSHSHEET)PUSHSHEET.querySelector('#psok').click();if(RKS)rkClose();if($('#view .recht'))RECHTBACK=null;lernstand();return} // Wochenrückblick (05.12.2026)
 if(u.searchParams.has('marathon')){if(PUSHSHEET)PUSHSHEET.querySelector('#psok').click();if(RKS)rkClose();if($('#view .recht'))RECHTBACK=null;if(!(typeof EWM!=='undefined'&&EWM.on))marathon();return} // EW-Marathon (09.12.2026); läuft er schon, bleibt alles, wie es ist
 const go=pushTarget(u.search);if(!go)return;
 if(PUSHSHEET)PUSHSHEET.querySelector('#psok').click();if(RKS)rkClose();if($('#view .recht'))RECHTBACK=null;window.community(go)}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.wc==='open')pushGo(e.data.url)});
// Startadresse aufräumen: nach dem Öffnen bleibt nur ?community=1 (Neuladen öffnet nicht noch einmal denselben Chat)
function pushDeep(){const go=pushTarget(location.search);if(go)try{history.replaceState(null,'',location.pathname+'?community=1'+location.hash)}catch(_){}return go}

// ---------------------------------------------------------------- „Chat gerade offen“ (keine Mitteilung für diesen Chat)
function pushHere(chat){if(!dmAcct())return;PUSHHC=chat;clearInterval(PUSHHT);
 const tick=()=>{const on=CMS.v==='dm'&&CMS.dm&&CMS.dm.chat===chat&&!!$('#view .cmdm');
  if(!on){pushHereOff();return}if(document.visibilityState==='visible')cmRpc('dm_here',{p_chat:chat,p_on:true}).catch(e=>{if(cmMissing(e))clearInterval(PUSHHT)})};
 tick();PUSHHT=setInterval(tick,15000)}
function pushHereOff(){clearInterval(PUSHHT);const c=PUSHHC;PUSHHC=null;if(c)cmRpc('dm_here',{p_chat:c,p_on:false}).catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(!PUSHHC)return;const c=PUSHHC;
 if(document.visibilityState==='hidden')cmRpc('dm_here',{p_chat:c,p_on:false}).catch(()=>{});
 else if(CMS.v==='dm'&&CMS.dm&&CMS.dm.chat===c){cmRpc('dm_here',{p_chat:c,p_on:true}).catch(()=>{});cmRpc('dm_read',{p_chat:c}).then(dmBadge,()=>{})}});

if(CM_ON)pushReg();
