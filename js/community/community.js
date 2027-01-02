/* js/community/community.js – Community (Chats), Oberfläche nach dem Prototyp „Community · Prototyp“ (Design-Canvas) und DESIGN.md.
   Bildschirme: Chat-Liste (cmList), Chat (cmFeed), Beitrag mit Kommentaren (cmPost), Beitrag verfassen (cmCreateHtml, eigene Ansicht ohne Kopfzeile), Moderation (cmAdmin),
   dazu Blätter von unten (cmSheet): Anmelden/Konto, Melden. Geteilte Zählung aus „Eigenen Chart prüfen“: cmShareCount.
   Einstieg: community() – nur über ?community=1 (js/start.js), keine Insel im Hauptmenü bis zur Freischaltung.
   Neu am 30.11.2026 (Lenny). Daten: js/community/daten.js, Regeln: supabase/schema.sql, Übersicht: docs/community.md */
let CMS={v:'list',ch:null,chans:null,posts:null,more:false,p:null,me:null,admin:null,sheet:null,busy:false,err:'',chpick:false,
 form:{kind:'text',title:'',body:'',name:'',ch:null},img:null,rep:null,listen:false};
// Links unter „Chart teilen“ und „Kommentieren“ (30.11.2026)
const CM_RL=satz('Es gelten die {0} und die {1}.',rechtA('community-regeln'),rechtA('datenschutz')); // ganzer Satz (31.12.2026, Lenny, Großtest: blieb auf Englisch deutsch)
let CM_DRAFT=null; // geteilte Zählung {blob, url (fertiges Bild, Rückfall), state, text, raw/rawUrl (Bild ohne Labels), data (Zählung, 03.12.2026)}
const cmDraftDrop=()=>{if(!CM_DRAFT)return;URL.revokeObjectURL(CM_DRAFT.url);if(CM_DRAFT.rawUrl)URL.revokeObjectURL(CM_DRAFT.rawUrl);delete ZLD.draft;CM_DRAFT=null};

function community(go){CMS.err='';pathMark('community');
 if(CM_AUTHERR&&!CMS.authErrShown){CMS.authErrShown=true;CMS.sheet={t:'acct',o:{},msg:cmAuthErrText(CM_AUTHERR)}} // Anmelde-Link abgelaufen bzw. ungültig (09.12.2026)
if(!CMS.listen){CMS.listen=true;cmSb().then(sb=>sb.auth.onAuthStateChange(ev=>{
  // nach dem E-Mail-Link (bzw. Abmelden) Profil neu laden; nicht mitten im Absenden
  if((ev==='SIGNED_IN'||ev==='SIGNED_OUT')&&!CMS.busy&&$('#view .cmw'))cmAfterLogin().catch(()=>{})})).catch(()=>{})}
 // Antippen einer Push-Mitteilung (02.12.2026): genau den Chat, Beitrag bzw. die Anfragen öffnen (js/community/mitteilungen.js, pushGo/pushDeep)
 if(go&&go.adm){CMS.admTab=go.adm;CMS.v='admin';cmRender();cmLoadMe().catch(()=>null).then(()=>cmAdmin());return} // Push „Neue Wertungsmeldung“ → Moderation, Reiter Wertungen (08.12.2026)
 if(go&&typeof go==='object'){CMS.v=go.dm?'dm':go.post?'post':'friends';if(go.dm)CMS.dm={chat:go.dm};cmRender();cmLoadMe().catch(()=>null).then(()=>go.dm?dmChat(go.dm):go.post?cmPost(go.post):dmFriends(go.fr));return}
 if(go==='create'){CMS.v='create';cmRender();Promise.all([cmLoadMe().catch(()=>null),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c)]).then(cmRender,e=>{CMS.err=cmErrText(e);cmRender()});return}
 cmList()}

// Nach der Anmeldung (Link oder Code, 15.12.2026 aus dem Beobachter oben herausgezogen): Profil laden (übernimmt über cmMeSave Fortschritt, Lernstand
// und das Gast-Ergebnis im EW-Marathon), beim ersten Mal nach dem @Namen fragen, ohne Anzeigenamen das Konto-Blatt zeigen
// Seit 24.12.2026 (Lenny): Trägt die Anmeldung gerade ein Gast-Ergebnis im EW-Marathon ein (ewmGoSoon), geht es ohne Namensfrage zur Rangliste; dort steht
// der Hinweis „Namen wählen“. Vorher ersetzte die Rangliste die eben geöffnete Namenswahl, und das Konto blieb ohne Namen.
async function cmAfterLogin(){const mt=ewmGoSoon();await cmLoadMe();if($('#view .ewm'))return;
 if(mt&&CMS.me&&!CMS.me.anon){CMS.sheet=null;return cmRender()}
 if(CMS.me&&!CMS.me.anon&&CMS.me.handle===null&&!CMS.hdAsked&&CMS.v!=='handle'){CMS.hdAsked=true;CMS.sheet=null;return dmHandle('first')}
 if(CMS.me&&!CMS.me.anon&&!CMS.me.name)CMS.sheet={t:'acct'};cmRender()}

async function cmLoadMe(){const s=await cmSession();if(!s){CMS.me=null;dmStop();dmBadgeSet(0);cmMeSave(null);return null}
 let me=await cmRpc('community_me');
 if(me&&!me.anon&&me.level<cmLevel()){await cmRpc('sync_level',{p_level:cmLevel()});me=await cmRpc('community_me')} // Level aus der App übernehmen
 CMS.me=me;dmBadgeSet(me&&me.badge||0);dmLive(); // Freunde: Zähler und Echtzeit (01.12.2026)
 cmMeSave(me,s);if(me&&!me.anon)pushSync();return me}

// ---------------------------------------------------------------- Konto im Rang-Blatt (02.12.2026, Lenny)
// Das Rang-Symbol der Kopfzeile zeigt angemeldet @Name und Level. Die Kopfzeile lädt dafür nichts von Supabase: Nach jedem Laden des Profils
// merkt sich die App {id, handle, next, email} in waveChecker.commMe (nur Konten; Gäste und Abmelden löschen den Eintrag).
const CM_ME='waveChecker.commMe';
function cmMeSave(me,s){if(me&&me.admin)nsOffAuto(); // Admin: dieses Gerät ab jetzt nicht zählen, auch nach dem Abmelden (18.12.2026)
 try{if(me&&!me.anon)localStorage.setItem(CM_ME,JSON.stringify({id:me.id,adm:!!me.admin||undefined,handle:me.handle||null,next:me.handle_next||null,email:s&&s.user&&s.user.email||cmMeLoad()&&cmMeLoad().email||null}));
 else localStorage.removeItem(CM_ME)}catch(_){}rkBtn();if(me&&!me.anon)fsLogin(me.id);if(typeof lsAcct==='function')lsAcct();if(me&&!me.anon&&typeof ewmClaimSoon==='function')ewmClaimSoon();nsPing()} // ewmClaimSoon: Gast-Ergebnis im EW-Marathon eintragen (09.12.2026) // lsAcct: Lernstand dem Konto zuordnen bzw. nach Abmelden aus dem Browser entfernen (05.12.2026) // Nutzungsstatistik: nach Anmeldung „aktiv“ mit Konto (05.12.2026) // Fortschritt im Konto (03.12.2026)
const cmMeLoad=()=>{try{return JSON.parse(localStorage.getItem(CM_ME))}catch(_){return null}}; // gleicher Schlüssel wie rkAcct (js/ui/raenge.js)
// Ziele aus dem Rang-Blatt: Anmelden (Blatt mit E-Mail-Link in der Community), @Name ändern
async function cmGo(what){if(what==='login'){CMS.sheet={t:'acct',o:{},msg:''};return community()}
 community();try{await cmLoadMe()}catch(_){}
 if(what==='handle'&&CMS.me&&!CMS.me.anon){CMS.hdAsked=true;CMS.sheet=null;dmHandle(CMS.me.handle?'change':'first')}
 if(what==='fc'&&CMS.me&&!CMS.me.anon)fcProfile(CMS.me.id)} // eigene Trefferquote (05.12.2026)
async function cmLogout(){try{await pushLeave()}catch(_){} // Push-Abo dieses Geräts löschen (02.12.2026), solange die Sitzung noch gilt
 try{const sb=await cmSb();await sb.auth.signOut()}catch(_){}
 pushHereOff();pushAskDone();
 CMS.me=null;CMS.sheet=null;dmStop();dmBadgeSet(0);cmMeSave(null);if(/^(friends|dm|handle|admin|stats)$/.test(CMS.v))CMS.v='list';if($('#view .cmw'))cmRender();
 // „Meine Charts“ und „Prognosen“ gehören zum Konto: sofort neu laden (31.12.2026, Lenny, Großtest: private Prognosen blieben bis zum nächsten Reiterwechsel sichtbar)
 else if($('#view .glw'))charts();else if($('#view .fplw'))prognosen();toast('Abgemeldet')}
// Konto löschen: eigene Bilder im Storage (Ordner <Nutzer-ID>/) über die Storage-API, dann account_delete (löscht Nutzer, Profil, Beiträge, Chats)
async function cmAcctDelete(){if(!confirm('Konto wirklich löschen? Deine Beiträge, Kommentare, Gegenzählungen, gespeicherten Charts, Freunde und Privatchats werden gelöscht. Das lässt sich nicht rückgängig machen. Dein Spielstand in der App bleibt.'))return false;
 try{const sb=await cmSb(),s=await cmSession();if(!s)throw new Error('not_signed_in');
  try{const L=await sb.storage.from(CM_CFG.bucket).list(s.user.id,{limit:1000});const P=(L.data||[]).map(x=>s.user.id+'/'+x.name);if(P.length)await sb.storage.from(CM_CFG.bucket).remove(P)}catch(_){}
  try{const L=await sb.storage.from(GL_BUCKET).list(s.user.id,{limit:1000});const P=(L.data||[]).map(x=>s.user.id+'/'+x.name);if(P.length)await sb.storage.from(GL_BUCKET).remove(P)}catch(_){} // „Meine Charts“ (04.12.2026)
  try{await pushLeave()}catch(_){}await cmRpc('account_delete');try{await sb.auth.signOut({scope:'local'})}catch(_){}
  CMS.me=null;CMS.sheet=null;dmStop();dmBadgeSet(0);cmMeSave(null);if(/^(friends|dm|handle|admin|stats)$/.test(CMS.v))CMS.v='list';if($('#view .cmw'))cmRender();toast('Dein Konto ist gelöscht');return true}
 catch(e){toast(esc(cmErrText(e,CMS.me)));return false}}

const cmChan=id=>(CMS.chans||[]).find(c=>c.id===id)||{id,section:String(id||'').split('-')[0],label:'',min_rank:String(id||'').startsWith('gold')?3:0};
const cmCan=c=>!c.min_rank||!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&CMS.me.rank>=c.min_rank);
const cmCanUp=(rk,anon,id)=>!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&!anon&&id!==CMS.me.id&&rk<CMS.me.rank);
const cmLock='<svg class="cmlock" role="img" aria-label="Nur lesen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
// Oben rechts nur noch das Freunde-Symbol (dmBtn, js/community/freunde.js). Der Namens-Knopf „Name · Level · Rang“ bzw. „Als Gast · Anmelden“ entfällt
// seit 02.12.2026 (Lenny): Konto und Anmelden stehen im Rang-Blatt der Kopfzeile (rankSheet, js/ui/raenge.js).
function cmMeBtn(){return '<span class="cmtopr">'+dmBtn()+'</span>'}
// Prüfergebnis unter dem Bild (03.12.2026, Lenny): Überschrift und je Zählung eine Zeile (rows aus den Zählungsdaten); alte Beiträge: ihr Text
function cmCheckCard(st,rows,txt){if(!st)return '';rows=Array.isArray(rows)?rows.filter(r=>r&&typeof r.n==='string'&&typeof r.t==='string').map(r=>({...r,s:String(r.s||'')})):null; // nur vollständige Zeilen (02.01.2027)
 // Alte Beiträge ohne Zählungsdaten (09.12.2026): gespeicherter Satz „Welle 1: …; Welle 3: …“ wird beim Anzeigen wieder in Zeilen zerlegt,
 // jede Zeile ist ein Schlüssel aus lang/en.json und erscheint so in der Sprache des Lesers
 if(!(rows&&rows.length)&&txt){const r=String(txt).replace(/^(Deine Zählung ist regelkonform\.|Deine Zählung verstößt gegen das Regelwerk\.|Prüfe die Subwellen\.)\s*/,'').split('; ').map(x=>{const i=x.indexOf(': ');return i>0&&i<40?{n:x.slice(0,i),t:x.slice(i+2)}:null});
  if(r.length&&r.every(Boolean))rows=r}
 const body=rows&&rows.length?'<ul class="cmrows">'+rows.map(r=>'<li class="c-'+esc(r.s||'')+'"><span class="cmrn">'+esc(r.n)+'</span><span class="cmrt">'+esc(r.t)+(r.r&&typeof whyLink==='function'?whyLink(r.r,{p:r.p,lv:r.s==='bad'?'r':'w',from:'post'}):'')+'</span></li>').join('')+'</ul>':
  txt?'<p>'+esc(String(txt).replace(/^(Deine Zählung ist regelkonform\.|Deine Zählung verstößt gegen das Regelwerk\.|Prüfe die Subwellen\.)\s*/,''))+'</p>':'';
 return '<div class="cmcheck c-'+st+'">'+cmChk(st)+body+'<p class="mut">Mit Wave Checker nach dem Regelwerk geprüft, keine Kursprognose oder Anlageempfehlung.</p></div>'}
// Bild eines Beitrags: geteilte Zählung live (zlSvg), sonst das Bild ganz (nicht beschnitten)
function cmZl(p){if(!p.count||!p.image)return null;ZLD[p.id]={D:p.count,url:cmImg(p.image),path:p.path, // Verlauf für „Original ausblenden“ (04.12.2026): in der Übersicht erst beim Bedarf
  pathLoad:p.path===undefined?()=>cmRpc('post_get',{p_id:p.id}).then(x=>x&&x.path):null};return p.id}
// Beitragsansicht: Reiter und die gewählte Zählung (Original bzw. Gegenzählung) im großen Chart, im Vollbild der Knopf „Eigene Zählung erstellen“
function cmPostZl(p){const K=cmCtab(p),m=CMS.me;ZLD[p.id]={D:K?K.count:p.count,url:cmImg(p.image),path:p.path||null,title:K?t('Gegenzählung von {0}',cmKn(K)):t('Zählung von {0}',p.handle?'@'+p.handle:p.author), // t(): Titel steht in .zlvt (Nutzertext, nicht nachübersetzt)
  act:(K?K.mine:p.mine)?null:{t:'Eigene Zählung erstellen',k:'p'+p.id+'-'+(K?K.id:0)}};return cmTabs(p)}
// Gegenzählungen (04.12.2026, Lenny): Reiter „Original · @Name …“ über dem Chart; CMS.ptab = 0 (Original), Id einer Gegenzählung oder 'me' (eigene, nach dem Posten)
function cmCtab(p){const L=p.counter_list||[];if(CMS.ptab==='me'){const k=L.find(x=>x.mine);CMS.ptab=k?k.id:0}if(CMS.ptab&&!L.some(x=>x.id===CMS.ptab))CMS.ptab=0;return CMS.ptab?L.find(x=>x.id===CMS.ptab):null}
const cmKn=k=>k.handle?'@'+k.handle:k.author&&k.author!=='Mitglied'?k.author:t('Mitglied');
function cmTabs(p){const L=p.counter_list||[];if(!L.length)return '';
 return '<div class="dmtabs cmtabs" role="tablist" aria-label="Zählungen">'+[[0,'Original']].concat(L.map(k=>[k.id,cmKn(k)])).map(([id,l])=>
  '<button role="tab" data-ct="'+id+'" aria-selected="'+(CMS.ptab===id)+'" class="'+(CMS.ptab===id?'on':'')+(id?' cmu':'')+'" onclick="cmTab('+id+')">'+esc(l)+'</button>').join('')+'</div>'}
function cmTab(id){CMS.ptab=id;cmRender()}
// Knöpfe unter einem fremden Chart: „Eigene Zählung erstellen“ (alle) und „Gegenzählung posten“ (nur Konten, wer kommentieren darf)
// Seit 07.12.2026 (Lenny: „finde ich nirgends“) als eigener Kasten „Siehst du es anders?“ direkt unter dem Chart; „Gegenzählung posten“ auch für Gäste
// (glMine bittet dann um Anmeldung), nur nicht für Gesperrte, ohne Postrecht im Chat oder mit schon geposteter eigener Gegenzählung.
function cmMineBtns(p,k){const m=CMS.me,D=k?k.count:p.count,by=k?k.handle:p.handle,mine=k?k.mine:p.mine;if(!D||!D.w||!p.image)return '';
 const src={kind:k?'counter':'post',id:k?k.id:p.id,title:p.title,by:by||'',url:cmImg(p.image),D,path:p.path||null},c=cmChan(p.channel);
 const post=!p.mine&&!(m&&m.banned)&&(m&&!m.anon?cmCan(c):true)&&!(p.counter_list||[]).some(x=>x.mine);
 let h=(post?glMineBtn('c'+p.id,{...src,kind:'post',id:p.id,D:p.count,by:p.handle||'',post:p.id},true):'')+(mine?'':glMineBtn('p'+p.id+'-'+(k?k.id:0),src));
 if(!h)return '';
 return '<div class="glmbox"><p class="glmh">Siehst du es anders?</p><p class="mut">'+(post?'Übernimm '+(k?'diese':'die')+' Zählung als Vorlage, zähl selbst und poste deine Zählung als Antwort unter diesem Beitrag.':'Übernimm die Zählung als Vorlage und zähl selbst in „Meine Charts“.')+'</p><div class="glmines">'+h+'</div></div>'}
function cmChk(s,big){if(!s)return '';if(!['ok','warn','bad'].includes(s))s='none';const t=s==='ok'?'✓ Zählung regelkonform':s==='warn'?ICON.warn+'Subwellen prüfen':s==='none'?'Nicht geprüft':'✗ Regelverstoß'; // Überschriften seit 03.12.2026 ohne „Deine …“
 return '<span class="cmchk c-'+s+'">'+t+'</span>'}

// ---------------------------------------------------------------- Zeichnen
function cmRender(){const v=$('#view');if(!v)return;if($('#view .recht')){CMS.stale=true;return} // Rechtliches offen: nach „← Zurück“ neu zeichnen (rechtBack)
 CMS.stale=false;
 // Getippte E-Mail-Adresse behalten, auch wenn während des Tippens neu gezeichnet wird, z. B. weil die Chats fertig laden (31.12.2026, Lenny, Großtest:
 // bei langsamem Netz war das Feld plötzlich leer und die Tastatur zu)
 const mi=$('#cmmail'),mf=mi&&document.activeElement===mi;if(mi&&CMS.sheet)CMS.sheet.mail=mi.value;
 const h=CMS.v==='feed'?cmFeedHtml():CMS.v==='post'?cmPostHtml():CMS.v==='create'?cmCreateHtml():CMS.v==='admin'?cmAdminHtml():CMS.v==='friends'?dmFriendsHtml():CMS.v==='dm'?dmChatHtml():CMS.v==='handle'?dmHandleHtml():CMS.v==='stats'?nsHtml():cmListHtml(); // Statistik (05.12.2026, js/community/statistik.js)
 v.innerHTML='<div class="cmw">'+pushAskIn(h)+'</div>'+cmSheetHtml();cmBind();const mn=mf&&$('#cmmail');if(mn){mn.focus({preventScroll:true});const x=mn.value;mn.value='';mn.value=x} // Schreibmarke ans Ende
 zlFill(v);if(CMS.v==='stats')nsLineBind();rxScan()} // rxScan: Emoji-Reaktionen der sichtbaren Inhalte laden (07.12.2026) // pushAskIn: Hinweis „Mitteilungen bei neuen Nachrichten?“ (02.12.2026)
const cmErrBox=()=>CMS.err?'<p class="cmerr" role="alert">'+esc(CMS.err)+'</p>':'';
const cmLoading='<p class="mut cmload">Lädt …</p>';

function cmListHtml(){const C=CMS.chans;
 let h='<div class="cmtop"><p class="kick">Community</p>'+cmMeBtn()+'</div><h1 class="cmh1">Chats</h1>'+
  '<p class="mut cmsub">Lesen kann jeder alles. In Gold+ posten Mitglieder ab Rang Gold oder per Uprank.</p>'+cmErrBox();
 if(CMS.me&&CMS.me.admin){h+='<button class="cmadm" onclick="cmAdmin()">Moderation'+ffBadge(CMS.ffOpen)+'</button>';if(CMS.ffOpen===undefined){CMS.ffOpen=0;ffAdmCount().then(n=>{if(n&&CMS.v==='list')cmRender()})}} // Zähler gemeldeter Wertungen (08.12.2026)
 if(!C)return h+(CMS.err?'<button onclick="cmList()">Noch einmal versuchen</button>':cmLoading);
 h+='<div class="card cmchats">';
 ['lernen','all','gold'].forEach(s=>{const L=C.filter(c=>c.section===s);if(!L.length)return;
  h+='<section class="cmsec cms-'+s+'"><h2 class="cmsh"><i></i>'+CM_SECT[s].t+' <span>'+CM_SECT[s].h+'</span></h2>'+
   L.map(c=>{const u=(CMS.unread||{})[c.id]||0; // Zahl = ungelesen seit dem letzten Besuch (04.12.2026), fett nur mit Ungelesenem
    return '<button class="cmch'+(u?' has':'')+'" data-ch="'+c.id+'" onclick="cmFeed(\''+c.id+'\')"><span class="cmchn"><span class="cmhash">#</span>'+esc(c.label)+'</span>'+
    '<span class="cmchc">'+(u?'<span class="cmun" aria-label="'+u+(u===1?' neuer Beitrag':' neue Beiträge')+'">'+u+'</span>':'')+(cmCan(c)?'':cmLock)+'</span></button>'}).join('')+'</section>'});
 return h+'</div>'+rechtFuss()}

function cmPostCard(p){const z=cmZl(p),img=z?'<span class="zlwr"><span class="zl cmzl" data-zl="'+z+'" onclick="event.stopPropagation();zlOpen('+z+')" title="Vollbild mit Zoom"></span>'+
  '<span class="zlgo" title="Chart vergrößern" onclick="event.stopPropagation();zlOpen('+z+')">'+ICON.expand+'Vergrößern</span></span>':p.image?'<img class="cmthumb" src="'+esc(cmImg(p.image))+'" alt="" loading="lazy">':'';
 return '<button class="cmpost" data-post="'+p.id+'" onclick="cmPost('+p.id+')"><span class="cmby"><span><b class="cmu">'+esc(p.author)+'</b> '+cmBadge(p.rank,p.author_anon)+'</span><span class="mut">'+cmAgo(p.created_at)+'</span></span>'+
  img+'<span class="cmtitle">'+esc(p.title)+'</span>'+fcBox(p.forecast,true)+(p.kind==='text'&&p.body?'<span class="cmexc">'+esc(p.body.slice(0,160))+(p.body.length>160?' …':'')+'</span>':'')+
  '<span class="cmmeta">'+cmChk(p.check_state)+(p.hidden?'<span class="cmchk hid">Ausgeblendet, wird geprüft</span>':'')+'<span class="mut">'+p.comments+(p.comments===1?' Kommentar':' Kommentare')+(p.counters?' · '+p.counters+(p.counters===1?' Gegenzählung':' Gegenzählungen'):'')+'</span>'+(z&&!p.mine?'<span class="cmgz">'+ICON.count+'Gegenzählung möglich</span>':'')+(p.hidden?'':rxSum('post',p.id))+'</span></button>'}

function cmFeedHtml(){const c=cmChan(CMS.ch),S=CM_SECT[c.section]||CM_SECT.all,can=cmCan(c),m=CMS.me;
 let h='<div class="cmtop"><button class="pill bk" onclick="cmList()">← Chats</button>'+cmMeBtn()+'</div>'+
  '<p class="kick cmk-'+c.section+'">'+S.t+'</p><h1 class="cmh1"># '+esc(c.label)+'</h1>'+
  '<p class="cminfo">'+(c.min_rank?'Lesen: alle. Posten: Mitglieder ab Rang Gold (Level 35) oder per Uprank.':'Offen für alle, auch ohne Anmeldung.')+'</p>'+cmErrBox();
 if(!CMS.posts)h+=CMS.err?'<button onclick="cmFeed(CMS.ch)">Noch einmal versuchen</button>':cmLoading;
 else if(!CMS.posts.length)h+='<p class="mut cmempty">Noch keine Beiträge. '+(can?'Mach den Anfang!':'')+'</p>';
 else h+='<div class="cmposts">'+CMS.posts.map(cmPostCard).join('')+'</div>'+(CMS.more?'<button class="cmmore" onclick="cmMore()">Ältere Beiträge laden</button>':'');
 const lbl=can?(c.section==='lernen'?'+ Frage stellen':'+ Chart teilen'):!m||m.anon?'Anmelden, um hier zu posten':m.banned?'Gesperrt':'Posten ab Gold (Level 35)';
 return h+'<div class="dock cmdock"><button class="p cmpostbtn" id="cmnew"'+(m&&m.banned&&!can?' disabled':'')+'>'+lbl+'</button></div>'}

function cmPostHtml(){const p=CMS.p,m=CMS.me,K=p?cmCtab(p):null;if(!p)return '<div class="cmtop"><button class="pill bk" onclick="cmFeed(CMS.ch)">← Chat</button></div>'+cmErrBox()+(CMS.err?'':cmLoading);
 const c=cmChan(p.channel),can=cmCan(c),adm=m&&m.admin,act=(id,anon,rk,mine,type,oid)=>
  (cmCanUp(rk,anon,id)?'<button class="cmup" onclick="cmUprank(\''+id+'\')">↑ Upranken</button>':'')+
  (mine||adm?'<button class="cmtx dn" onclick="cmDel(\''+type+'\','+oid+')">Löschen</button>':'')+
  (!mine?'<button class="cmtx" onclick="cmSheet(\'report\',{type:\''+type+'\',id:'+oid+'})" aria-label="'+(type==='post'?'Beitrag':type==='counter'?'Gegenzählung':'Kommentar')+' melden">Melden</button>':'')+
  (adm&&!mine?'<button class="cmtx dn" onclick="cmBan(\''+id+'\',true)">Sperren</button>':'');
 let h='<div class="cmtop"><button class="pill bk" onclick="cmFeed(\''+p.channel+'\')">← # '+esc(tx(c.label||'Chat'))+'</button>'+cmMeBtn()+'</div>'+cmErrBox()+
  '<article class="card cmart'+(p.hidden?'':' rxt')+'"><p class="cmby"><span>'+cmWho(p.author_id,p.author,p.author_anon)+' '+cmBadge(p.rank,p.author_anon)+dmPa(p.author_id,p.author_anon,p.mine)+' <span class="mut">· '+cmAgo(p.created_at)+'</span></span></p>'+
  trEl('h1','cmh1 cmpt','post',p.id,'title',p.title)+fcBox(p.forecast)+(p.hidden?'<p class="cmchk hid">Ausgeblendet, wird von der Moderation geprüft. Nur du'+(adm?' und die Moderation sehen':' siehst')+' ihn.</p>':'')+
  (cmZl(p)?cmPostZl(p)+'<div class="cmimgw"><span class="zl zlbig cmzl" data-zl="'+p.id+'" role="button" tabindex="0" aria-label="Zählung im Vollbild öffnen" onclick="zlOpen('+p.id+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();zlOpen('+p.id+')}"></span><span class="mut">Antippen: Vollbild mit Zoom, beim Hineinzoomen erscheinen die Subwellen</span></div>':
   p.image?'<div class="cmimgw"><img class="cmimg" src="'+esc(cmImg(p.image))+'" alt="Bild zum Beitrag" tabindex="0" role="button" onclick="bvOpen(this)" onkeydown="bvKey(event,this)"><span class="mut">Antippen zum Vergrößern</span></div>':'')+
  (p.body?trEl('p','cmbody','post',p.id,'body',p.body):'')+(p.mine?'':trBtn('post',p.id,p.lang))+ // Übersetzen (09.12.2026)
  
  (K?cmCheckCard(K.check_state||'none',K.count&&K.count.res&&K.count.res.rows,'')+'<p class="cmby cmkby"><span>Gegenzählung von '+cmWho(K.author_id,cmKn(K),false)+' '+cmBadge(K.rank)+' <span class="mut">· '+cmAgo(K.created_at)+'</span></span></p>'+(K.hidden?'<p class="cmchk hid">Ausgeblendet, wird geprüft</p>':'')+'<div class="cmacts">'+act(K.author_id,false,K.rank,K.mine,'counter',K.id)+'</div>'
   :cmCheckCard(p.check_state,p.count&&p.count.res&&p.count.res.rows,p.check_text))+cmMineBtns(p,K)+(p.hidden?'':rxHtml('post',p.id))+ // Emoji-Reaktionen (07.12.2026)
  '<div class="cmacts">'+act(p.author_id,p.author_anon,p.rank,p.mine,'post',p.id)+'</div></article>'+
  '<h2 class="cmcmh">'+p.list.length+(p.list.length===1?' Kommentar':' Kommentare')+'</h2>';
 h+=p.list.map(k=>'<div class="cmcm'+(k.hidden?'':' rxt')+'" data-cm="'+k.id+'"><p class="cmby"><span>'+cmWho(k.author_id,k.author,k.author_anon)+' '+cmBadge(k.rank,k.author_anon)+dmPa(k.author_id,k.author_anon,k.mine)+' <span class="mut">· '+cmAgo(k.created_at)+'</span></span></p>'+
  (k.hidden?'<p class="cmchk hid">Ausgeblendet, wird geprüft</p>':'')+trEl('p','cmbody','comment',k.id,'body',k.body)+(k.mine?'':trBtn('comment',k.id,k.lang))+(k.hidden?'':rxHtml('comment',k.id))+'<div class="cmacts">'+act(k.author_id,k.author_anon,k.rank,k.mine,'comment',k.id)+'</div></div>').join('');
 if(p.hidden&&!adm)return h;
 if(can&&!(m&&m.banned)){const guest=!m||m.anon;
  h+='<div class="card cmcomp"><label class="cmlab" for="cmcbody">Dein Kommentar</label><textarea id="cmcbody" rows="3" maxlength="1000" placeholder="Was meinst du zur Zählung?">'+esc(CMS.form.cbody||'')+'</textarea>'+
   (guest?'<label class="cmlab" for="cmcname">Dein Name</label><input id="cmcname" maxlength="24" autocomplete="nickname" value="'+esc(cmNick())+'"><p class="mut cmsmall">Ohne Anmeldung. Links sind nicht erlaubt. Löschen kannst du ihn von diesem Gerät aus. Schutz vor Bots: Cloudflare Turnstile.</p>':'')+
   '<p class="mut cmsmall">'+CM_RL+'</p><div id="cmtsl" class="cmtsl"></div><button class="p" id="cmsend"'+(CMS.busy?' disabled':'')+'>Kommentieren</button></div>'}
 else h+='<div class="card cmcomp"><p class="mut">'+(m&&m.banned?'Dieses Gerät bzw. Konto ist gesperrt.':'Kommentieren in Gold+: Mitglieder ab Rang Gold.')+'</p>'+(!m||m.anon?'<button onclick="cmSheet(\'acct\')">Anmelden</button>':'')+'</div>';
 return h}

// Beitrag verfassen (seit 01.12.2026, Lenny, nach dem Vorbild X/Discord): eigene schlanke Ansicht ohne Kopfzeile. Oben ✕ · „Neuer Beitrag“ · Posten,
// darunter Name + Abzeichen „→ in Bereich · # Chat ▾“ (kompakte Auswahl, Chats ohne Postrecht gesperrt), Titel, Text (wächst mit), Werkzeugleiste
// Bild / Geprüfte Zählung mit Vorschau und ✕, ganz unten eine Zeile Community-Regeln/Datenschutz. Ohne Anhang = Textbeitrag (f.kind 'text').
function cmCreateHtml(){const f=CMS.form,m=CMS.me,guest=!m||m.anon,A=CMS.chans||[],C=A.filter(cmCan);
 if(!f.ch||A.length&&!C.some(c=>c.id===f.ch))f.ch=C.some(c=>c.id===CMS.ch)?CMS.ch:C.length?C[0].id:CMS.ch; // solange die Chats laden, bleibt ein vorgewählter Chat (05.12.2026 abends)
 if(f.kind==='count'&&!CM_DRAFT)f.kind='text';if(f.kind==='image'&&!CMS.img)f.kind='text';
 const c=cmChan(f.ch),S=CM_SECT[c.section]||CM_SECT.all,busy=CMS.busy;
 const who=guest?'<input id="cmname" class="cmcname" maxlength="24" autocomplete="nickname" placeholder="Dein Name" aria-label="Dein Name" value="'+esc(f.name||cmNick())+'">'+cmBadge(0,true)
  :'<b class="cmcwho'+(m.name?' cmu':'')+'">'+esc(m.name||'Du')+'</b>'+cmBadge(m.rank);
 let pick='';
 if(CMS.chpick)pick='<div class="cmchp" role="listbox" aria-label="Chat wählen">'+['lernen','all','gold'].map(s=>{const L=A.filter(x=>x.section===s);if(!L.length)return '';
  return '<p class="cmchph cms-'+s+'"><i></i>'+CM_SECT[s].t+'</p>'+L.map(x=>{const ok=cmCan(x);return '<button role="option" class="cmcho'+(x.id===f.ch?' on':'')+'" data-cho="'+x.id+'" aria-selected="'+(x.id===f.ch)+'"'+(ok?'':' disabled aria-disabled="true"')+'><span><span class="cmhash">#</span>'+esc(x.label)+'</span>'+(ok?(x.id===f.ch?'<span aria-hidden="true">✓</span>':''):cmLock)+'</button>'}).join('')}).join('')+'</div>';
 let att='';
 if(f.kind==='count')att='<div class="cmatt">'+(CM_DRAFT.data?'<span class="zl zlsm" data-zl="draft" aria-label="Vorschau deiner geprüften Zählung"></span>':'<img src="'+CM_DRAFT.url+'" alt="Vorschau deiner geprüften Zählung">')+'<span class="cmattb">'+cmChk(CM_DRAFT.state)+'</span><button class="cmattx" id="cmattx" aria-label="Geprüfte Zählung entfernen">'+ICON.x+'</button></div>';
 else if(f.kind==='image')att='<div class="cmatt"><img src="'+CMS.img.url+'" alt="Vorschau deines Bilds"><button class="cmattx" id="cmattx" aria-label="Bild entfernen">'+ICON.x+'</button></div>';
 return '<div class="cmcw" role="dialog" aria-modal="true" aria-labelledby="cmch1"><div class="cmcbar">'+
   '<button class="cmcx" id="cmcx" aria-label="Abbrechen">'+ICON.x+'</button><h1 id="cmch1">Neuer Beitrag</h1>'+
   '<button class="p cmpub" id="cmpub"'+(busy||!f.title.trim()?' disabled':'')+(busy?' aria-busy="true"':'')+'>'+(busy?'Sendet …':'Posten')+'</button></div>'+
  '<div class="cmcin"><div class="cmcto">'+who+'<button class="cmchb" id="cmchb" aria-haspopup="listbox" aria-expanded="'+!!CMS.chpick+'">'+
   '<span class="mut"><span aria-hidden="true">→ </span>in '+esc(S.t)+' ·</span> <b># '+esc(c.label||'Chat')+'</b> <span aria-hidden="true">▾</span></button></div>'+pick+cmErrBox()+
  '<input id="cmtitle" class="cmctitle" maxlength="120" placeholder="Titel" aria-label="Titel" value="'+esc(f.title)+'">'+
  '<textarea id="cmbody" class="cmcbody" rows="3" maxlength="4000" placeholder="Beschreib deine Zählung oder Frage …" aria-label="Text">'+esc(f.body)+'</textarea>'+att+
  '<div class="cmtools" role="toolbar" aria-label="Anhang"><label class="cmtool" for="cmfile" id="cmtimg" role="button" tabindex="0">'+ICON.image+'<span>Bild</span></label>'+
   '<button class="cmtool" id="cmtcnt"'+(f.kind==='count'?' aria-pressed="true"':'')+'>'+ICON.count+'<span>Geprüfte Zählung</span></button></div>'+fcFormHtml(f)+ // Prognose (05.12.2026)
  '<input type="file" id="cmfile" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<div id="cmtsl" class="cmtsl"></div><p class="mut cmcrl">'+CM_RL+'</p></div></div>'}

function cmAdminHtml(){const A=CMS.admin,tab=CMS.admTab||'rep',B=CMS.banned;
 let h='<div class="cmtop"><button class="pill bk" onclick="cmList()">← Chats</button>'+cmMeBtn()+'</div><h1 class="cmh1">Moderation</h1>'+
  // Reiter Meldungen · Gesperrt (02.12.2026, Lenny)
  '<div class="dmtabs cmatabs" role="tablist" aria-label="Moderation">'+[['rep','Meldungen'],['ff','Wertungen'+ffBadge(CMS.ffOpen)],['ban','Gesperrt'+(B&&B.length?' ('+B.length+')':'')]].map(([k,l])=> // Wertungen: „Wertung falsch?“ aus „Fehler finden“ (08.12.2026)
   '<button role="tab" id="cmat-'+k+'" aria-selected="'+(tab===k)+'" class="'+(tab===k?'on':'')+'" onclick="cmAdmTab(\''+k+'\')">'+l+'</button>').join('')+'</div>'+
  '<button class="cmadm nsgo" onclick="statistik()">'+ICON.chart+'Statistik</button> '+tmBtn()+ // Nutzungsstatistik (05.12.2026)
  (tab==='ban'?'<p class="mut cmsub">Gesperrte Konten und Geräte können nichts mehr posten, kommentieren, melden oder schreiben.</p>':tab==='ff'?'<p class="mut cmsub">Gemeldete Wertungen aus „Fehler finden – Schwer“ („Wertung falsch?“). Neue kommen auch als Mitteilung.</p>':'<p class="mut cmsub">Gemeldete Inhalte. Ab 3 Meldungen sind sie ausgeblendet, bis du entscheidest.</p>')+cmErrBox();
 if(tab==='ban')return h+cmBannedHtml();
 if(tab==='ff')return h+ffAdmHtml();
 if(!A)return h+(CMS.err?'':cmLoading);
 h+=dmAdmHtml(); // gemeldete Privatchats (01.12.2026)
 if(!A.length)return h+(CMS.admdm&&CMS.admdm.length?'':'<p class="mut cmempty">Nichts zu tun.</p>');
 if(CMS.admdm&&CMS.admdm.length)h+='<h2 class="cmcmh">Beiträge und Kommentare</h2>';
 const RS=Object.fromEntries(CM_REASONS);
 return h+A.map(x=>{const u=x.user||{},why=Object.entries(x.reasons||{}).map(([k,n])=>'<span class="cmchip">'+esc(RS[k]||k)+' · '+n+'</span>').join('');
  return '<div class="card cmad" data-ad="'+x.type+'-'+x.id+'"><p class="cmby"><span><b>'+(x.type==='post'?'Beitrag':'Kommentar')+'</b> in # '+esc(cmChan(x.channel).label||x.channel)+(x.hidden?' · <span class="cmchk hid">ausgeblendet</span>':'')+'</span><span class="mut">'+cmAgo(x.created_at)+'</span></p>'+
   '<p class="cmtitle">'+esc(x.type==='post'?x.title:t('Zu: {0}',x.title))+'</p>'+(x.type==='counter'?'<p class="mut">Gegenzählung</p>':x.body?'<p class="cmbody">'+cmTxt(x.body)+'</p>':'')+(x.image?'<img class="cmthumb" src="'+esc(cmImg(x.image))+'" alt="">':'')+
   '<p class="cmwhy">'+why+'</p>'+(x.notes&&x.notes.length?'<p class="mut">„'+x.notes.map(esc).join('“, „')+'“</p>':'')+
   '<p class="cmby"><span>Von '+cmWho(u.id,cmKn({author:x.author}))+' '+cmBadge(u.rank,u.anon)+(u.anon?' (Gerät)':' (Konto, Level '+u.level+')')+(u.banned?' · <b class="bad">gesperrt</b>':'')+(u.capped?' · Rang zurückgesetzt':'')+'</span></p>'+
   '<div class="cmacts"><button onclick="cmRel(\''+x.type+'\','+x.id+')">Freigeben</button><button class="cmdn" onclick="cmDel(\''+x.type+'\','+x.id+')">Löschen</button>'+
   '<button onclick="cmBan(\''+u.id+'\','+!u.banned+')">'+(u.banned?'Entsperren':u.anon?'Gerät sperren':'Konto sperren')+'</button>'+
   (u.anon?'':'<button onclick="cmRank(\''+u.id+'\','+!u.capped+')">'+(u.capped?'Rang-Sperre aufheben':'Rang zurücksetzen')+'</button>')+
   '<button onclick="cmPost('+x.post_id+')">Ansehen</button></div></div>'}).join('')}

// Blätter von unten: Anmelden/Konto, Melden
function cmSheet(t,o){CMS.sheet=t?{t,o:o||{},msg:''}:null;CMS.err='';cmRender();const f=$('.cmsheet input,.cmsheet button');if(f)f.focus()}
function cmSheetHtml(){const S=CMS.sheet;if(!S)return '';const m=CMS.me;let h='';
 if(S.t==='acct'&&m&&!m.anon)h='<h2>Dein Konto</h2><p class="mut">Level '+m.level+' · '+(m.rank?cmBadge(m.rank):'noch kein Rang')+(m.capped?' · von der Moderation zurückgesetzt':'')+'</p>'+
  '<p class="mut cmsmall">Dein Level kommt aus der App (Bronze ab 5, Silber ab 20, Gold ab 35, Platin ab 55) und wird bei jedem Besuch übernommen.</p>'+
  // Zeile nur, wenn die Datenbank @Namen kennt (02.12.2026: ohne neues schema.sql fehlt das Feld, Speichern ginge nicht)
  (m.handle===undefined?'':'<p class="cmhdrow"><span>Dein @Name: <b>'+(m.handle?cmuH('@'+m.handle):'noch keiner')+'</b></span><button class="cmtx" id="cmhdchg">'+(m.handle?'Ändern':'Wählen')+'</button></p>')+
  '<label class="cmlab" for="cmacname">Name in der Community</label><input id="cmacname" maxlength="24" value="'+esc(m.name||cmNick())+'">'+(m.name?'':'<p class="cmsmall">Wähle einen Namen, unter dem andere deine Beiträge sehen.</p>')+
  '<button class="p" id="cmacsave">Namen speichern</button><button id="cmlogout">Abmelden</button><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 else if(S.t==='acct')h=(S.o.why?'<p class="cminfo dmwhy">'+esc(S.o.why)+'</p>':'')+'<h2>Anmelden</h2><p class="mut">Für Gold+ und Upranken. Dein Level aus der App wird ins Konto übernommen. Kein Passwort nötig.</p>'+
  (S.sent?cmOtpHtml(S):
  '<label class="cmlab" for="cmmail">E-Mail-Adresse</label><input id="cmmail" type="email" autocomplete="email" inputmode="email" value="'+esc(S.mail||'')+'">'+
  '<button class="p" id="cmmailgo">Anmelde-Mail schicken</button><p class="mut cmsmall">Du bekommst einen Link und einen 6-stelligen Code. Den Code kannst du auf jedem Gerät eingeben, zum Beispiel hier, auch wenn du die Mail woanders liest.</p><p class="mut cmsmall">'+satz('Mit der Anmeldung akzeptierst du die {0} und die {1}.',rechtA('community-regeln'),rechtA('datenschutz'))+'</p>')+'<button class="cmtx" onclick="cmSheet()">'+(S.sent?'Schließen':'Später')+'</button>';
 else if(S.t==='discard')h='<h2>Beitrag verwerfen?</h2><p class="mut">Dein Entwurf geht verloren.</p><div class="cmrow"><button id="cmkeepw" onclick="cmSheet()">Weiter schreiben</button><button class="cmdn p" id="cmdisc" onclick="cmDiscard()">Verwerfen</button></div>';
 else if(S.t==='test')h=tmSheetHtml(S); // Admin-Testmodus (21.12.2026, js/testmodus.js)
 else if(S.t==='dmrep')h=dmSheetHtml(S);
 else if(S.t==='user')h=cmUserHtml(S);
 else if(S.t==='fcp')h=fcProfileHtml(S); // Profil mit Trefferquote (05.12.2026)
 else if(S.t==='ban')h='<h2>'+(S.o.u&&S.o.u.anon?'Gerät':'Mitglied')+' sperren?</h2><p class="mut">Gesperrt kann man nichts mehr posten, kommentieren, melden oder privat schreiben. Lesen bleibt möglich.</p>'+
  '<label class="cmlab" for="cmbanr">Grund (optional, nur für dich sichtbar)</label><input id="cmbanr" maxlength="200" placeholder="z. B. Spam in mehreren Chats">'+
  '<div class="cmrow"><button onclick="'+(S.o.from?'cmUser(\''+S.o.from+'\')':'cmSheet()')+'">Abbrechen</button><button class="cmdn p" id="cmbango"'+(CMS.busy?' disabled':'')+'>Sperren</button></div>';
 else if(S.t==='report')h='<h2>'+(S.o.type==='post'?'Beitrag':S.o.type==='counter'?'Gegenzählung':'Kommentar')+' melden</h2><p class="mut">Nach mehreren Meldungen wird er ausgeblendet, bis er geprüft ist.</p>'+
  '<div role="radiogroup" aria-label="Grund">'+CM_REASONS.map(r=>'<button role="radio" aria-checked="'+(S.o.reason===r[0])+'" class="cmreason'+(S.o.reason===r[0]?' on':'')+'" data-r="'+r[0]+'">'+r[1]+'</button>').join('')+'</div>'+
  (S.o.reason==='sonstiges'?'<label class="cmlab" for="cmnote">Was ist los? (optional)</label><input id="cmnote" maxlength="300">':'')+
  '<div class="cmrow"><button onclick="cmSheet()">Abbrechen</button><button class="cmdn p" id="cmrepgo"'+(S.o.reason?'':' disabled')+'>Melden</button></div>';
 return '<div class="cmsheet" role="dialog" aria-modal="true" onclick="if(event.target===this)cmSheet()"><div class="cmsh-in">'+(S.msg?'<p class="cmerr" role="alert">'+esc(S.msg)+'</p>':'')+h+'</div></div>'}

// ---------------------------------------------------------------- Bedienung
function cmBind(){const on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#cmnew',()=>{const c=cmChan(CMS.ch),m=CMS.me;if(cmCan(c)){CMS.form={kind:c.section!=='lernen'&&CM_DRAFT?'count':'text',title:'',body:'',name:'',ch:CMS.ch};CMS.img=null;CMS.chpick=false;CMS.v='create';cmRender();window.scrollTo(0,0);cmFocus()}
  else if(!m||m.anon)cmSheet('acct');else toast('Dafür fehlt dir noch Rang Gold. Ein Mitglied ab Gold kann dich upranken.')});
 on('#cmsend',cmComment);on('#cmpub',cmPublish);on('#cmmailgo',cmMailGo);on('#cmotpgo',cmOtpGo);on('#cmotpre',cmOtpResend);on('#cmotpmail',cmOtpMail);
 {const mi=$('#cmmail');if(mi)mi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cmMailGo()}};
  const oi=$('#cmotp');if(oi){oi.oninput=()=>cmOtpInput(oi);oi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cmOtpGo()}}}cmOtpTick()} // Anmelde-Code (15.12.2026)
 on('#cmacsave',cmNameSave);on('#cmrepgo',cmReport);on('#cmbango',cmBanGo);
 on('#cmlogout',cmLogout);
  document.querySelectorAll('.cmreason').forEach(b=>b.onclick=()=>{CMS.sheet.o.reason=b.dataset.r;cmRender()});
 on('#cmcx',cmCancel);on('#cmchb',()=>{CMS.chpick=!CMS.chpick;cmRender();const o=$(CMS.chpick?'.cmcho.on,.cmcho:not(:disabled)':'#cmchb');if(o)o.focus()});
 document.querySelectorAll('.cmcho').forEach(b=>b.onclick=()=>{CMS.form.ch=b.dataset.cho;CMS.chpick=false;CMS.err='';cmRender();const x=$('#cmchb');if(x)x.focus()});
 on('#cmattx',()=>{CMS.form.kind='text';if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}cmRender()});
 on('#cmtcnt',()=>{if(CM_DRAFT){CMS.form.kind='count';CMS.err='';cmRender()}else{toast('Zähle und prüfe deinen Chart, dann „In Community teilen“.');cmToOwn()}});
 const ti=$('#cmtimg');if(ti)ti.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#cmfile').click()}};
 const tt=$('#cmtitle'),tb=$('#cmbody'),tn=$('#cmname'),pb=$('#cmpub');
 if(tt)tt.oninput=()=>{CMS.form.title=tt.value;if(pb&&!CMS.busy)pb.disabled=!tt.value.trim()};
 if(tb){tb.oninput=()=>{CMS.form.body=tb.value;cmGrow(tb)};cmGrow(tb)}if(tn)tn.oninput=()=>{CMS.form.name=tn.value};
 if($('#view .cmcw'))cmVV();
 const fi=$('#cmfile');if(fi)fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;cmKeep();CMS.err='';
  try{const r=await cmShrink(f);if(CMS.img)URL.revokeObjectURL(CMS.img.url);CMS.img={blob:r.blob,url:URL.createObjectURL(r.blob)};CMS.form.kind='image'}catch(_){CMS.err='Dieses Bild ließ sich nicht lesen. Nimm bitte ein PNG oder JPG.'}cmRender()};
 const cb=$('#cmcbody');if(cb)cb.oninput=()=>{CMS.form.cbody=cb.value}
 on('#cmhdchg',()=>{CMS.sheet=null;dmHandle(CMS.me&&CMS.me.handle?'change':'first')});dmBind();if($('#view .cmcw'))fcBind()}
function cmKeep(){const g=id=>{const e=$(id);return e?e.value:null},f=CMS.form,t=g('#cmtitle'),b=g('#cmbody'),n=g('#cmname');if(t!==null)f.title=t;if(b!==null)f.body=b;if(n!==null)f.name=n}

async function cmList(){const mt=ewmGoSoon();CMS.v='list';CMS.err='';cmRender();window.scrollTo(0,0);
 try{const[c]=await Promise.all([cmRpc('channel_list'),cmLoadMe().catch(()=>null)]);CMS.chans=c;CMS.unread=await cmUnread();CMNEU=cmUnSum(CMS.unread);tabDot()}catch(e){CMS.err=cmErrText(e)}
 if($('#view .ewm'))return; // inzwischen zur Rangliste des EW-Marathons gewechselt (ewmClaimSoon, 24.12.2026)
 if(!mt&&CMS.v==='list'&&CMS.me&&!CMS.me.anon&&CMS.me.handle===null&&!CMS.hdAsked){CMS.hdAsked=true;return dmHandle('first')} // @Name einmal abfragen (01.12.2026)
 cmRender()}
async function cmFeed(id){CMS.v='feed';CMS.ch=id;CMS.posts=null;CMS.err='';cmRender();window.scrollTo(0,0);cmSeenNow(id); // Zähler dieses Chats auf 0 (04.12.2026)
 try{const[L]=await Promise.all([cmRpc('post_list',{p_channel:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(CMS.ch!==id)return;CMS.posts=L;CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmMore(){try{const L=await cmRpc('post_list',{p_channel:CMS.ch,p_before:CMS.posts[CMS.posts.length-1].id});CMS.posts=CMS.posts.concat(L);CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmPost(id,keep){CMS.v='post';if(!keep){CMS.p=null;CMS.form.cbody='';if(CMS.ptab!=='me')CMS.ptab=0}CMS.err='';cmRender();if(!keep)window.scrollTo(0,0);
 try{const[p]=await Promise.all([cmRpc('post_get',{p_id:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(!p)CMS.err='Diesen Beitrag gibt es nicht mehr.';else{await dmRelLoad([p].concat(p.list).filter(x=>!x.author_anon).map(x=>x.author_id));CMS.p=p;CMS.ch=p.channel}}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmAdmin(keep){const y=window.scrollY;CMS.v='admin';CMS.admin=null;CMS.err='';cmRender();if(!keep)window.scrollTo(0,0);
 try{CMS.admin=await cmRpc('admin_reports');await Promise.all([dmAdmLoad(),cmBanLoad(),ffAdmLoad()]);if(!CMS.chans)CMS.chans=await cmRpc('channel_list')}catch(e){CMS.err=cmErrText(e)}cmRender();if(keep)window.scrollTo(0,y)}
function cmAdmTab(k){CMS.admTab=k;CMS.err='';cmRender();if(k==='ff')ffAdmLoad().then(cmRender)}

// ---------------------------------------------------------------- Gesperrte Nutzer (02.12.2026, Lenny): Liste in der Moderation, Profil-Blatt nur für den Admin
async function cmBanLoad(){try{CMS.banned=await cmRpc('admin_banned')}catch(e){CMS.banned=cmMissing(e)?'missing':[]}}
const cmDate=ts=>ts?new Date(ts).toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'}):'';
// Name eines Mitglieds: Konto = @Name (sonst Anzeigename), Gerät = Kennung (erste 8 Zeichen der Geräte-ID) und zuletzt benutzter Name
const cmUName=u=>u.anon?'Gerät '+String(u.id||'').slice(0,8):u.handle?cmuH('@'+u.handle):u.name?cmuH(u.name):'Konto';
// Name im Beitrag bzw. in der Moderation: für den Admin ein Knopf zum Profil, für alle anderen nur Text
// Seit 05.12.2026 (Prognosen): Namen von Konten sind für alle ein Knopf zum Profil mit Trefferquote (fcProfile); der Admin öffnet weiter cmUser (dort auch die Trefferquote)
const cmWho=(id,name,anon)=>CMS.me&&CMS.me.admin&&id?'<button class="cmwho cmu" data-uid="'+id+'" onclick="cmUser(\''+id+'\')" aria-label="'+esc(t('Profil von {0}',name))+'"><b>'+esc(name)+'</b></button>':
 id&&anon===false?'<button class="cmwho cmu" data-uid="'+id+'" onclick="fcProfile(\''+id+'\')" aria-label="'+esc(t('Profil von {0}',name))+'"><b>'+esc(name)+'</b></button>':'<b class="cmu">'+esc(name)+'</b>';
function cmBannedHtml(){const B=CMS.banned;
 if(B==='missing')return '<p class="cminfo">Diese Funktion ist auf dem Server noch nicht eingerichtet (schema.sql im SQL Editor ausführen).</p>';
 if(!B)return CMS.err?'':cmLoading;if(!B.length)return '<p class="mut cmempty">Niemand ist gesperrt.</p>';
 return B.map(u=>'<div class="card cmban" data-ban="'+u.id+'"><p class="cmby"><span>'+cmWhoU(u)+' <span class="cmchip">'+(u.anon?'Gerät':'Konto')+'</span></span><span class="mut">seit '+cmDate(u.since)+'</span></p>'+
  (u.anon&&u.last_name?'<p class="mut cmsmall">'+satz('zuletzt als „{0}“',satzRoh(cmuH(u.last_name)))+'</p>':'')+
  '<p class="cmsmall">'+(u.reason?'Grund: '+esc(u.reason):'<span class="mut">ohne Grund</span>')+'</p>'+
  '<div class="cmacts"><button class="cmunban" onclick="cmBan(\''+u.id+'\',false)">Entsperren</button></div></div>').join('')}
const cmWhoU=u=>'<button class="cmwho" data-uid="'+u.id+'" onclick="cmUser(\''+u.id+'\')"><b>'+cmUName(u)+'</b></button>';
async function cmUser(id){if(!(CMS.me&&CMS.me.admin))return;CMS.sheet={t:'user',o:{id,u:null},msg:''};cmRender();
 try{const u=await cmRpc('admin_user',{p_user:id});if(CMS.sheet&&CMS.sheet.t==='user'&&CMS.sheet.o.id===id){CMS.sheet.o.u=u||{id,gone:true};cmRender()}
  if(u&&!u.anon){const fs=await cmRpc('forecast_stats',{p_user:id}).catch(()=>null);if(fs&&CMS.sheet&&CMS.sheet.t==='user'&&CMS.sheet.o.id===id){CMS.sheet.o.fc=fs;cmRender()}}}
 catch(e){if(CMS.sheet&&CMS.sheet.t==='user'){CMS.sheet.msg=cmErrText(e);cmRender()}}}
function cmUserHtml(S){const u=S.o.u;if(!u)return '<h2>Profil</h2>'+(S.msg?'':cmLoading)+'<button class="cmtx" onclick="cmSheet()">Schließen</button>';
 if(u.gone)return '<h2>Profil</h2><p class="mut">Dieses Mitglied gibt es nicht mehr.</p><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 const bans=u.bans||[],cur=bans.find(b=>!b.until),old=bans.filter(b=>b.until);
 return '<h2>'+cmUName(u)+'</h2><p class="mut">'+(u.anon?'Gerät (Gast)'+(u.last_name?' '+satz('· zuletzt als „{0}“',satzRoh(cmuH(u.last_name))):''):(u.handle&&u.name&&u.name!==u.handle?cmuH(u.name,' · '):'')+'Konto · Level '+u.level)+' '+cmBadge(u.rank,u.anon)+'</p>'+
  '<div class="cmbanh"><p class="cmsmall mut">Nur für dich als Admin sichtbar</p>'+
  (u.banned?'<p class="cmbanst"><b class="bad">Gesperrt seit '+cmDate(cur&&cur.since)+'</b>'+(cur&&cur.reason?'<br><span class="cmsmall">Grund: '+esc(cur.reason)+'</span>':'')+'</p>':'')+
  old.map(b=>'<p class="cmbanold">Früher gesperrt ('+cmDate(b.since)+' bis '+cmDate(b.until)+')'+(b.reason?'<br><span class="cmsmall mut">Grund: '+esc(b.reason)+'</span>':'')+'</p>').join('')+
  (!u.banned&&!old.length?'<p class="cmsmall">Nie gesperrt.</p>':'')+'</div>'+(S.o.fc?'<p class="rkh fch">Prognosen</p>'+fcStatsHtml(S.o.fc.k):'')+
  (CMS.me&&u.id!==CMS.me.id?'<button class="'+(u.banned?'cmunban':'cmdn')+'" id="cmuban" onclick="cmBan(\''+u.id+'\','+!u.banned+')">'+(u.banned?'Entsperren':u.anon?'Gerät sperren':'Konto sperren')+'</button>':'')+
  '<button class="cmtx" onclick="cmSheet()">Schließen</button>'}
// Abbrechen: mit Eingaben erst kurz nachfragen (Blatt „Beitrag verwerfen?“), dann Entwurf weg (01.12.2026)
const cmDirty=()=>{const f=CMS.form;return !!((f.title||'').trim()||(f.body||'').trim()||f.kind!=='text'||(f.fc&&f.fc.on))};
function cmCancel(){cmKeep();if(cmDirty()&&!(CMS.sheet&&CMS.sheet.t==='discard'))return cmSheet('discard');cmDiscard()}
function cmDiscard(){CMS.sheet=null;CMS.err='';CMS.chpick=false;if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}
 if(CMS.form.kind==='count'&&CM_DRAFT)cmDraftDrop();CMS.form={kind:'text',title:'',body:'',name:'',ch:null};if(CMS.ch)cmFeed(CMS.ch);else cmList()}
// Textfeld wächst mit dem Text (höchstens bis zur halben Fensterhöhe, dann scrollt es)
function cmGrow(t){t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,Math.max(120,innerHeight*.5))+'px'}
// Handy: Ansicht folgt dem sichtbaren Bereich (offene Tastatur), damit „Posten“ oben erreichbar bleibt
function cmVV(){const v=window.visualViewport,d=document.documentElement.style;d.setProperty('--cvh',(v?v.height:innerHeight)+'px');d.setProperty('--cvt',(v?v.offsetTop:0)+'px')}
if(window.visualViewport){visualViewport.addEventListener('resize',cmVV);visualViewport.addEventListener('scroll',cmVV)}
function cmFocus(){if(matchMedia('(hover:hover)').matches){const t=$('#cmtitle');if(t)t.focus()}} // am PC gleich tippen; am Handy nicht (Tastatur erst auf Wunsch)
addEventListener('keydown',e=>{if(e.key!=='Escape'||CMS.v!=='create'||!$('#view .cmcw'))return;
 if(CMS.sheet){cmSheet();return}if(CMS.chpick){CMS.chpick=false;cmRender();return}cmCancel()});
function cmToOwn(){cmKeep();CMS.wantCount=true;ownChart()}

// geteilte Zählung aus „Eigenen Chart prüfen“ (prognose.js, Knopf „In Community teilen“): Bild mit Labels und Prüfergebnis
// Seit 03.12.2026 (Lenny): live = {raw: Bild ohne Labels, data: Zählung}; geteilt wird beides, die App zeichnet die Labels im Beitrag selbst.
// blob (fertiges Bild mit Labels) bleibt Rückfall, falls die Datenbank post_count_set noch nicht kennt.
function cmShareCount(blob,res,live){cmDraftDrop();
 const r=res||{},state=r.state||(r.ok?'ok':'bad'),rows=live&&live.data&&live.data.res&&live.data.res.rows,
  text=(rows&&rows.length?rows.map(x=>x.n+': '+x.t).join('; '):[r.head].concat(r.lines||[]).filter(Boolean).join(' ')).replace(/\s+/g,' ').slice(0,600);
 CM_DRAFT={blob,url:URL.createObjectURL(blob),state,text};
 if(live&&live.raw&&live.data){CM_DRAFT.raw=live.raw;CM_DRAFT.data=live.data;CM_DRAFT.path=live.path||null;CM_DRAFT.rawUrl=URL.createObjectURL(live.raw);ZLD.draft={D:live.data,url:CM_DRAFT.rawUrl,path:CM_DRAFT.path}}
 if(!CMS.wantCount)CMS.form={kind:'count',title:'',body:'',name:'',ch:CMS.ch&&!String(CMS.ch).startsWith('lernen')?CMS.ch:null};
 CMS.wantCount=false;CMS.form.kind='count';if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}CMS.chpick=false;community('create');window.scrollTo(0,0)}

async function cmPublish(){if(CMS.busy)return;cmKeep();const f=CMS.form,m=CMS.me,guest=!m||m.anon,c=cmChan(f.ch),name=(f.name||'').trim();
 const fail=t=>{CMS.err=t;CMS.busy=false;cmRender();const e=$('.cmerr');if(e)e.scrollIntoView({block:'nearest'})};
 if(!f.ch||!cmCan(c))return fail('In diesem Chat kannst du nicht posten.');
 if(guest&&(name.length<2||name.length>24))return fail('Gib einen Namen mit 2 bis 24 Zeichen ein.');
 if(f.title.trim().length<3)return fail('Gib einen Titel mit mindestens 3 Zeichen ein.');
 if(f.kind==='text'&&!f.body.trim())return fail('Schreib noch einen Text oder hänge ein Bild bzw. eine geprüfte Zählung an.');
 if(f.kind==='image'&&!CMS.img)return fail('Wähle noch ein Bild.');
 if(f.kind==='count'&&!CM_DRAFT)return fail('Noch keine geprüfte Zählung. Prüfe zuerst deinen Chart.');
 if(guest&&(CM_LINK.test(f.title)||CM_LINK.test(f.body)||CM_LINK.test(name)))return fail('Links sind in Gastbeiträgen nicht erlaubt.');
 if(f.fcShare&&!FC_CH.includes(f.ch))return fail('Prognosen gibt es nur in # Aktien und # Crypto. Wähle einen dieser Chats.'); // private Prognose später teilen (05.12.2026 abends)
 const useFc=!f.fcShare&&!!(f.fc&&f.fc.on&&FC_CH.includes(f.ch)); // Prognose (05.12.2026): Anlegen über die Edge Function prognosen (Kurs, Reihenfolge)
 if(useFc){const x=fcCheck(f);if(x)return fail(x)}
 CMS.busy=true;CMS.err='';cmRender();let path=null;
 try{await cmAuth();if(!CMS.me)await cmLoadMe();if(guest)cmNickSave(name);
  // Zählung live (03.12.2026): nur wenn der Server post_count_set kennt (Probe mit 0), sonst wie früher das fertige Bild
  let live=f.kind==='count'&&CM_DRAFT.data?await cmRpc('post_count_set',{p_post:0,p_data:{}}).then(()=>true,()=>false):false;
  if(f.kind!=='text'){const b=f.kind==='image'?CMS.img.blob:(await cmShrink(live?CM_DRAFT.raw:CM_DRAFT.blob)).blob;path=await cmUpload(b)}
  const pa={p_channel:f.ch,p_name:name,p_title:f.title.trim(),p_body:f.body.trim(),p_kind:f.kind,p_image:path,
   p_check_state:f.kind==='count'?CM_DRAFT.state:null,p_check_text:f.kind==='count'?CM_DRAFT.text:null};
  const id=useFc?await fcCreate(pa,f):await cmWrite('post',pa);
  if(live)try{await cmRpc('post_count_set',{p_post:id,p_data:CM_DRAFT.data,p_path:CM_DRAFT.path||null})}catch(e){ // mit Verlauf (04.12.2026); alter Server: ohne
   if(cmMissing(e))try{await cmRpc('post_count_set',{p_post:id,p_data:CM_DRAFT.data})}catch(e2){console.warn('[Community] Zählungsdaten:',e2&&e2.message)}else console.warn('[Community] Zählungsdaten:',e&&e.message)} // Bild und Ergebnis bleiben auch ohne
  if(f.fcShare)try{await cmRpc('forecast_share_post',{p_id:f.fcShare.id,p_post:id})}catch(e){console.warn('[Community] forecast_share_post:',e&&e.message);toast(fcErr(e)||'Die Prognose ließ sich nicht anhängen.')}
  if(f.kind==='count')cmDraftDrop();if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}
  CMS.form={kind:'text',title:'',body:'',name:'',ch:null};CMS.chpick=false;CMS.busy=false;CMS.ch=f.ch;CMS.chans=null;toast('Beitrag veröffentlicht');cmPost(id)}
 catch(e){if(path)cmUnload(path);try{await cmLoadMe()}catch(_){}fail(fcErr(e)||cmErrText(e,CMS.me))}}

async function cmComment(){if(CMS.busy)return;const t=$('#cmcbody'),n=$('#cmcname'),body=(t.value||'').trim(),m=CMS.me,guest=!m||m.anon,name=n?n.value.trim():'';
 const fail=x=>{CMS.err=x;CMS.busy=false;CMS.form.cbody=t.value;cmRender();const e=$('.cmerr');if(e)e.scrollIntoView({block:'center'})};
 if(!body)return fail('Schreib erst einen Kommentar.');
 if(guest&&(name.length<2||name.length>24))return fail('Gib einen Namen mit 2 bis 24 Zeichen ein.');
 if(guest&&(CM_LINK.test(body)||CM_LINK.test(name)))return fail('Links sind in Gastbeiträgen nicht erlaubt.');
 CMS.busy=true;CMS.form.cbody=t.value;
 try{await cmAuth();if(!CMS.me)await cmLoadMe();if(guest)cmNickSave(name);await cmWrite('comment',{p_post:CMS.p.id,p_name:name,p_body:body});
  CMS.busy=false;CMS.form.cbody='';await cmPost(CMS.p.id,true)}
 catch(e){try{await cmLoadMe()}catch(_){}fail(cmErrText(e,CMS.me))}}

async function cmDel(type,id){if(!confirm(type==='post'?'Beitrag wirklich löschen? Das lässt sich nicht rückgängig machen.':type==='counter'?'Gegenzählung wirklich löschen?':'Kommentar wirklich löschen?'))return;
  if(type==='counter')try{await cmRpc('counter_delete',{p_id:id});toast('Gegenzählung gelöscht');CMS.ptab=0;if(CMS.v==='admin')return cmAdmin();return cmPost(CMS.p.id,true)}catch(e){CMS.err=cmErrText(e,CMS.me);return cmRender()} // 04.12.2026
 try{if(type==='post'){const img=await cmRpc('post_delete',{p_id:id});await cmUnload(img);toast('Beitrag gelöscht');if(CMS.v==='admin')return cmAdmin();CMS.chans=null;return cmFeed(CMS.ch)}
  await cmRpc('comment_delete',{p_id:id});toast('Kommentar gelöscht');if(CMS.v==='admin')return cmAdmin();cmPost(CMS.p.id,true)}
 catch(e){CMS.err=cmErrText(e,CMS.me);cmRender()}}

async function cmReport(){const S=CMS.sheet;if(!S||!S.o.reason)return;const nt=$('#cmnote');
 try{await cmAuth();const r=await cmRpc('report_create',{p_type:S.o.type,p_id:S.o.id,p_reason:S.o.reason,p_note:nt?nt.value:null});
  CMS.sheet=null;toast(r.hidden?'Danke. Er ist jetzt ausgeblendet, bis die Moderation entscheidet.':'Danke, die Meldung ist angekommen.');
  if(r.hidden&&S.o.type==='post')return cmFeed(CMS.ch);cmPost(CMS.p.id,true)}
 catch(e){S.msg=cmErrText(e,CMS.me);cmRender()}}

async function cmUprank(id){try{const r=await cmRpc('uprank',{p_target:id});toast('Hochgerankt: jetzt '+RNAME[r]+'.');cmPost(CMS.p.id,true)}
 catch(e){CMS.err=cmErrText(e,CMS.me);cmRender()}}

async function cmMailGo(){const i=$('#cmmail'),e=(i.value||'').trim(),S=CMS.sheet;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){S.msg='Gib bitte eine gültige E-Mail-Adresse ein.';return cmRender()}
 try{await cmMailLink(e);S.sent=e;S.msg='';cmOtpReset(S)}catch(x){S.msg=cmErrText(x)}cmRender();const c=$('#cmotp');if(c)c.focus()}

// ---------------------------------------------------------------- Anmelde-Code (15.12.2026, Lenny)
// Der Link meldet nur das Gerät an, auf dem man die Mail öffnet. Dieselbe Mail enthält einen 6-stelligen Code ({{ .Token }}, docs/email-vorlagen.md),
// der hier eingegeben wird (verifyOtp, cmOtpCheck). Danach wie beim Link cmAfterLogin (Gast-Daten übernehmen). Zustand im Blatt: sent (Adresse), at (Versand),
// code (Eingabe), tries (falsche Versuche für diesen Code), lock (zu viele).
let CMOTPT=null;
const cmOtpReset=S=>{S.at=Date.now();S.code='';S.tries=0;S.lock=false};
const cmOtpWait=S=>Math.max(0,Math.ceil(((S.at||0)+CM_CFG.otpWait*1000-Date.now())/1000));
const cmOtpReTxt=n=>n>0?t('Code erneut senden (in {0} s)',n):t('Code erneut senden');
function cmOtpHtml(S){const n=cmOtpWait(S),busy=CMS.busy;
 return '<p class="cmok" role="status">Wir haben dir eine E-Mail an '+esc(S.sent)+' geschickt. Tippe auf den Link oder gib hier den 6-stelligen Code ein.</p>'+
  '<label class="cmlab" for="cmotp">6-stelliger Code</label>'+
  '<input id="cmotp" class="cmotp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="24" spellcheck="false" value="'+esc(S.code||'')+'"'+(S.lock||busy?' disabled':'')+'>'+
  '<button class="p" id="cmotpgo"'+(S.lock||busy?' disabled':'')+'>'+(busy?'Code wird geprüft …':'Mit Code anmelden')+'</button>'+
  '<div class="cmotpx"><button class="cmtx" id="cmotpre"'+(n>0||busy?' disabled':'')+'>'+esc(cmOtpReTxt(n))+'</button><button class="cmtx" id="cmotpmail"'+(busy?' disabled':'')+'>E-Mail ändern</button></div>'}
// Eingabe: nur Ziffern (Einfügen „123 456“ oder „Code: 123456“ geht), bei 6 Ziffern sofort prüfen
function cmOtpInput(i){const S=CMS.sheet;if(!S)return;const d=String(i.value||'').replace(/\D/g,'').slice(0,6);if(i.value!==d)i.value=d;S.code=d;
 const er=$('.cmsheet .cmerr');if(er&&d.length<6){er.remove();S.msg=''}
 if(d.length===6&&d!==S.last)cmOtpGo()}
async function cmOtpGo(){const S=CMS.sheet;if(!S||!S.sent||CMS.busy||S.lock)return;const c=String(S.code||'').replace(/\D/g,'');
 if(c.length!==6){S.msg='Gib die 6 Ziffern aus der E-Mail ein.';cmRender();const i=$('#cmotp');if(i)i.focus();return}
 S.last=c;S.msg='';CMS.busy=true;cmRender();
 try{await cmOtpCheck(S.sent,c)}
 catch(e){CMS.busy=false;S.msg=cmOtpErr(e,S);S.code='';S.last='';cmRender();const i=$('#cmotp');if(i&&!i.disabled)i.focus();return}
 CMS.busy=false;if(CMS.sheet===S)CMS.sheet=null;toast('Du bist angemeldet.');
 try{await cmAfterLogin()}catch(_){cmRender()}}
// Supabase meldet falsch, abgelaufen und schon benutzt gleich (otp_expired, „Token has expired or is invalid“): abgelaufen erkennt die App an der Zeit seit dem Versand
function cmOtpErr(e,S){const m=String(e&&((e.code||'')+' '+(e.status||'')+' '+e.message)||'');
 if(/over_request_rate_limit|rate.?limit|too many|\b429\b/i.test(m))return 'Zu viele Versuche in kurzer Zeit. Warte ein paar Minuten und versuch es dann noch einmal.';
 if(/otp_expired|expired|invalid|otp|token|\b403\b/i.test(m)){
  if(Date.now()-(S.at||0)>CM_CFG.otpMin*60000)return 'Der Code ist abgelaufen. Tippe auf „Code erneut senden“, dann bekommst du einen neuen.';
  S.tries=(S.tries||0)+1;
  if(S.tries>=CM_CFG.otpMax){S.lock=true;return 'Zu viele falsche Versuche. Tippe auf „Code erneut senden“, dann bekommst du einen neuen Code.'}
  return 'Der Code stimmt nicht. Prüf die 6 Ziffern und nimm den Code aus der neuesten E-Mail.'}
 return cmErrText(e)}
async function cmOtpResend(){const S=CMS.sheet;if(!S||!S.sent||CMS.busy||cmOtpWait(S)>0)return;
 try{await cmMailLink(S.sent);cmOtpReset(S);S.msg='';toast('Neue E-Mail ist unterwegs. Nimm den Code aus der neuesten Mail.')}
 catch(x){S.msg=cmErrText(x);const n=String(x&&x.message).match(/after (\d+) seconds?/i);if(n)S.at=Date.now()-(CM_CFG.otpWait-+n[1])*1000}
 cmRender();const i=$('#cmotp');if(i&&!i.disabled)i.focus()}
function cmOtpMail(){const S=CMS.sheet;if(!S||CMS.busy)return;S.mail=S.sent;S.sent=null;S.code='';S.msg='';cmRender();const i=$('#cmmail');if(i){i.focus();i.select()}}
// Wartezeit am Knopf „Code erneut senden“ jede Sekunde nachführen (ohne das Blatt neu zu zeichnen, sonst ginge die Eingabe verloren)
function cmOtpTick(){clearInterval(CMOTPT);CMOTPT=null;if(!$('#cmotpre'))return;
 CMOTPT=setInterval(()=>{const b=$('#cmotpre'),S=CMS.sheet;if(!b||!S||!S.sent){clearInterval(CMOTPT);CMOTPT=null;return}
  const n=cmOtpWait(S),x=cmOtpReTxt(n);if(b.textContent!==x)b.textContent=x;b.disabled=n>0||!!CMS.busy},1000)}

async function cmNameSave(){const n=($('#cmacname').value||'').trim(),S=CMS.sheet;
 try{await cmRpc('profile_set_name',{p_name:n});await cmLoadMe();CMS.sheet=null;toast('Name gespeichert');cmRender()}catch(e){S.msg=cmErrText(e,CMS.me);cmRender()}}

// Moderation
async function cmRel(type,id){try{await cmRpc('admin_release',{p_type:type,p_id:id});toast('Freigegeben');cmAdmin()}catch(e){CMS.err=cmErrText(e);cmRender()}}
// Sperren (seit 02.12.2026): Blatt mit Grund (optional, nur für den Admin sichtbar); Entsperren mit kurzer Rückfrage
async function cmBan(uid,ban){const from=CMS.sheet&&CMS.sheet.t==='user'?uid:null;
 if(ban)return cmSheet('ban',{id:uid,from});
 if(!confirm('Dieses Gerät bzw. Konto entsperren? Es kann dann wieder posten, kommentieren und schreiben.'))return;cmBanDo(uid,false,'',from)}
async function cmBanGo(){const S=CMS.sheet;if(!S||S.t!=='ban'||CMS.busy)return;const r=$('#cmbanr');cmBanDo(S.o.id,true,r?r.value.trim():'',S.o.from)}
async function cmBanDo(uid,ban,reason,from){CMS.busy=true;
 try{await cmRpc('admin_ban',ban?{p_user:uid,p_ban:true,p_reason:reason||null}:{p_user:uid,p_ban:false});toast(ban?'Gesperrt':'Entsperrt');CMS.busy=false;
  if(from)return cmUser(from).then(()=>CMS.v==='admin'?cmBanLoad().then(cmRender):null);
  CMS.sheet=null;CMS.v==='admin'?cmAdmin(true):CMS.v==='post'?cmPost(CMS.p.id,true):cmRender()}
 catch(e){CMS.busy=false;if(CMS.sheet)CMS.sheet.msg=cmErrText(e);else CMS.err=cmErrText(e);cmRender()}}
async function cmRank(uid,reset){try{await cmRpc('admin_rank',{p_user:uid,p_reset:reset});toast(reset?'Rang zurückgesetzt':'Rang-Sperre aufgehoben');cmAdmin(true)}catch(e){CMS.err=cmErrText(e);cmRender()}}
