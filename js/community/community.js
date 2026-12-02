/* js/community/community.js – Community (Chats), Oberfläche nach dem Prototyp „Community · Prototyp“ (Design-Canvas) und DESIGN.md.
   Bildschirme: Chat-Liste (cmList), Chat (cmFeed), Beitrag mit Kommentaren (cmPost), Beitrag verfassen (cmCreateHtml, eigene Ansicht ohne Kopfzeile), Moderation (cmAdmin),
   dazu Blätter von unten (cmSheet): Anmelden/Konto, Melden. Geteilte Zählung aus „Eigenen Chart prüfen“: cmShareCount.
   Einstieg: community() – nur über ?community=1 (js/start.js), keine Insel im Hauptmenü bis zur Freischaltung.
   Neu am 30.11.2026 (Lenny). Daten: js/community/daten.js, Regeln: supabase/schema.sql, Übersicht: docs/community.md */
let CMS={v:'list',ch:null,chans:null,posts:null,more:false,p:null,me:null,admin:null,sheet:null,busy:false,err:'',chpick:false,
 form:{kind:'text',title:'',body:'',name:'',ch:null},img:null,rep:null,listen:false};
// Links unter „Chart teilen“ und „Kommentieren“ (30.11.2026)
const CM_RL='Es gelten die '+rechtA('community-regeln')+' und die '+rechtA('datenschutz')+'.';
let CM_DRAFT=null; // geteilte Zählung {blob, url, state, text}

function community(go){CMS.err='';pathMark('community');if(!CMS.listen){CMS.listen=true;cmSb().then(sb=>sb.auth.onAuthStateChange(ev=>{
  // nach dem E-Mail-Link (bzw. Abmelden) Profil neu laden; nicht mitten im Absenden
  if((ev==='SIGNED_IN'||ev==='SIGNED_OUT')&&!CMS.busy&&$('#view .cmw'))cmLoadMe().then(()=>{if(CMS.me&&!CMS.me.anon&&CMS.me.handle===null&&!CMS.hdAsked&&CMS.v!=='handle'){CMS.hdAsked=true;CMS.sheet=null;return dmHandle('first')}if(CMS.me&&!CMS.me.anon&&!CMS.me.name)CMS.sheet={t:'acct'};cmRender()},()=>{})})).catch(()=>{})}
 if(go==='create'){CMS.v='create';cmRender();Promise.all([cmLoadMe().catch(()=>null),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c)]).then(cmRender,e=>{CMS.err=cmErrText(e);cmRender()});return}
 cmList()}

async function cmLoadMe(){const s=await cmSession();if(!s){CMS.me=null;dmStop();dmBadgeSet(0);return null}
 let me=await cmRpc('community_me');
 if(me&&!me.anon&&me.level<cmLevel()){await cmRpc('sync_level',{p_level:cmLevel()});me=await cmRpc('community_me')} // Level aus der App übernehmen
 CMS.me=me;dmBadgeSet(me&&me.badge||0);dmLive(); // Freunde: Zähler und Echtzeit (01.12.2026)
 return me}

const cmChan=id=>(CMS.chans||[]).find(c=>c.id===id)||{id,section:String(id||'').split('-')[0],label:'',min_rank:String(id||'').startsWith('gold')?3:0};
const cmCan=c=>!c.min_rank||!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&CMS.me.rank>=c.min_rank);
const cmCanUp=(rk,anon,id)=>!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&!anon&&id!==CMS.me.id&&rk<CMS.me.rank);
const cmLock='<svg class="cmlock" role="img" aria-label="Nur lesen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
function cmMeBtn(){const m=CMS.me; // seit 01.12.2026 mit Sprechblase für Freunde (dmBtn, js/community/freunde.js)
 return '<span class="cmtopr">'+dmBtn()+'<button class="pill cmme" onclick="cmSheet(\'acct\')">'+(m&&!m.anon?esc(m.name||'Konto')+' · Level '+m.level+(m.rank?' · '+RNAME[m.rank]:''):'Als Gast · Anmelden')+'</button></span>'}
function cmChk(s,big){if(!s)return '';const t=s==='ok'?'✓ Regelkonform geprüft':s==='warn'?ICON.warn+'Subwellen prüfen':'✗ Verstößt gegen eine Regel';
 return '<span class="cmchk c-'+s+'">'+t+'</span>'}

// ---------------------------------------------------------------- Zeichnen
function cmRender(){const v=$('#view');if(!v)return;if($('#view .recht')){CMS.stale=true;return} // Rechtliches offen: nach „← Zurück“ neu zeichnen (rechtBack)
 CMS.stale=false;
 const h=CMS.v==='feed'?cmFeedHtml():CMS.v==='post'?cmPostHtml():CMS.v==='create'?cmCreateHtml():CMS.v==='admin'?cmAdminHtml():CMS.v==='friends'?dmFriendsHtml():CMS.v==='dm'?dmChatHtml():CMS.v==='handle'?dmHandleHtml():cmListHtml();
 v.innerHTML='<div class="cmw">'+h+'</div>'+cmSheetHtml();cmBind()}
const cmErrBox=()=>CMS.err?'<p class="cmerr" role="alert">'+esc(CMS.err)+'</p>':'';
const cmLoading='<p class="mut cmload">Lädt …</p>';

function cmListHtml(){const C=CMS.chans;
 let h='<div class="cmtop"><p class="kick">Community</p>'+cmMeBtn()+'</div><h1 class="cmh1">Chats</h1>'+
  '<p class="mut cmsub">Lesen kann jeder alles. In Gold+ posten Mitglieder ab Rang Gold oder per Uprank.</p>'+cmErrBox();
 if(CMS.me&&CMS.me.admin)h+='<button class="cmadm" onclick="cmAdmin()">Moderation</button>';
 if(!C)return h+(CMS.err?'<button onclick="cmList()">Noch einmal versuchen</button>':cmLoading);
 h+='<div class="card cmchats">';
 ['lernen','all','gold'].forEach(s=>{const L=C.filter(c=>c.section===s);if(!L.length)return;
  h+='<section class="cmsec cms-'+s+'"><h2 class="cmsh"><i></i>'+CM_SECT[s].t+' <span>'+CM_SECT[s].h+'</span></h2>'+
   L.map(c=>'<button class="cmch'+(c.n?' has':'')+'" data-ch="'+c.id+'" onclick="cmFeed(\''+c.id+'\')"><span class="cmchn"><span class="cmhash">#</span>'+esc(c.label)+'</span>'+
    '<span class="cmchc">'+(c.n?'<span aria-label="'+c.n+' Beiträge">'+c.n+'</span>':'')+(cmCan(c)?'':cmLock)+'</span></button>').join('')+'</section>'});
 return h+'</div>'+rechtFuss()}

function cmPostCard(p){const img=p.image?'<img class="cmthumb" src="'+esc(cmImg(p.image))+'" alt="" loading="lazy">':'';
 return '<button class="cmpost" data-post="'+p.id+'" onclick="cmPost('+p.id+')"><span class="cmby"><span><b>'+esc(p.author)+'</b> '+cmBadge(p.rank,p.author_anon)+'</span><span class="mut">'+cmAgo(p.created_at)+'</span></span>'+
  img+'<span class="cmtitle">'+esc(p.title)+'</span>'+(p.kind==='text'&&p.body?'<span class="cmexc">'+esc(p.body.slice(0,160))+(p.body.length>160?' …':'')+'</span>':'')+
  '<span class="cmmeta">'+cmChk(p.check_state)+(p.hidden?'<span class="cmchk hid">Ausgeblendet, wird geprüft</span>':'')+'<span class="mut">'+p.comments+(p.comments===1?' Kommentar':' Kommentare')+'</span></span></button>'}

function cmFeedHtml(){const c=cmChan(CMS.ch),S=CM_SECT[c.section]||CM_SECT.all,can=cmCan(c),m=CMS.me;
 let h='<div class="cmtop"><button class="pill" onclick="cmList()">← Chats</button>'+cmMeBtn()+'</div>'+
  '<p class="kick cmk-'+c.section+'">'+S.t+'</p><h1 class="cmh1"># '+esc(c.label)+'</h1>'+
  '<p class="cminfo">'+(c.min_rank?'Lesen: alle. Posten: Mitglieder ab Rang Gold (Level 35) oder per Uprank.':'Offen für alle, auch ohne Anmeldung.')+'</p>'+cmErrBox();
 if(!CMS.posts)h+=CMS.err?'<button onclick="cmFeed(CMS.ch)">Noch einmal versuchen</button>':cmLoading;
 else if(!CMS.posts.length)h+='<p class="mut cmempty">Noch keine Beiträge. '+(can?'Mach den Anfang!':'')+'</p>';
 else h+='<div class="cmposts">'+CMS.posts.map(cmPostCard).join('')+'</div>'+(CMS.more?'<button class="cmmore" onclick="cmMore()">Ältere Beiträge laden</button>':'');
 const lbl=can?(c.section==='lernen'?'+ Frage stellen':'+ Chart teilen'):!m||m.anon?'Anmelden, um hier zu posten':m.banned?'Gesperrt':'Posten ab Gold (Level 35)';
 return h+'<div class="dock cmdock"><button class="p cmpostbtn" id="cmnew"'+(m&&m.banned&&!can?' disabled':'')+'>'+lbl+'</button></div>'}

function cmPostHtml(){const p=CMS.p,m=CMS.me;if(!p)return '<div class="cmtop"><button class="pill" onclick="cmFeed(CMS.ch)">← Chat</button></div>'+cmErrBox()+(CMS.err?'':cmLoading);
 const c=cmChan(p.channel),can=cmCan(c),adm=m&&m.admin,act=(id,anon,rk,mine,type,oid)=>
  (cmCanUp(rk,anon,id)?'<button class="cmup" onclick="cmUprank(\''+id+'\')">↑ Upranken</button>':'')+
  (mine||adm?'<button class="cmtx dn" onclick="cmDel(\''+type+'\','+oid+')">Löschen</button>':'')+
  (!mine?'<button class="cmtx" onclick="cmSheet(\'report\',{type:\''+type+'\',id:'+oid+'})" aria-label="'+(type==='post'?'Beitrag':'Kommentar')+' melden">Melden</button>':'')+
  (adm&&!mine?'<button class="cmtx dn" onclick="cmBan(\''+id+'\',true)">Sperren</button>':'');
 let h='<div class="cmtop"><button class="pill" onclick="cmFeed(\''+p.channel+'\')">← # '+esc(c.label||'Chat')+'</button>'+cmMeBtn()+'</div>'+cmErrBox()+
  '<article class="card cmart"><p class="cmby"><span><b>'+esc(p.author)+'</b> '+cmBadge(p.rank,p.author_anon)+dmPa(p.author_id,p.author_anon,p.mine)+' <span class="mut">· '+cmAgo(p.created_at)+'</span></span></p>'+
  '<h1 class="cmh1 cmpt">'+esc(p.title)+'</h1>'+(p.hidden?'<p class="cmchk hid">Ausgeblendet, wird von der Moderation geprüft. Nur du'+(adm?' und die Moderation sehen':' siehst')+' ihn.</p>':'')+
  (p.image?'<div class="cmimgw"><img class="cmimg" src="'+esc(cmImg(p.image))+'" alt="Bild zum Beitrag" onclick="zoom(this)"><span class="mut">Antippen zum Vergrößern</span></div>':'')+
  (p.body?'<p class="cmbody">'+cmTxt(p.body)+'</p>':'')+
  (p.check_state?'<div class="cmcheck c-'+p.check_state+'">'+cmChk(p.check_state)+'<p>'+esc(p.check_text||'')+'</p><p class="mut">Mit Wave Checker nach dem Regelwerk geprüft, keine Kursprognose oder Anlageempfehlung.</p></div>':'')+
  '<div class="cmacts">'+act(p.author_id,p.author_anon,p.rank,p.mine,'post',p.id)+'</div></article>'+
  '<h2 class="cmcmh">'+p.list.length+(p.list.length===1?' Kommentar':' Kommentare')+'</h2>';
 h+=p.list.map(k=>'<div class="cmcm" data-cm="'+k.id+'"><p class="cmby"><span><b>'+esc(k.author)+'</b> '+cmBadge(k.rank,k.author_anon)+dmPa(k.author_id,k.author_anon,k.mine)+' <span class="mut">· '+cmAgo(k.created_at)+'</span></span></p>'+
  (k.hidden?'<p class="cmchk hid">Ausgeblendet, wird geprüft</p>':'')+'<p class="cmbody">'+cmTxt(k.body)+'</p><div class="cmacts">'+act(k.author_id,k.author_anon,k.rank,k.mine,'comment',k.id)+'</div></div>').join('');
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
 if(!f.ch||!C.some(c=>c.id===f.ch))f.ch=C.some(c=>c.id===CMS.ch)?CMS.ch:C.length?C[0].id:CMS.ch;
 if(f.kind==='count'&&!CM_DRAFT)f.kind='text';if(f.kind==='image'&&!CMS.img)f.kind='text';
 const c=cmChan(f.ch),S=CM_SECT[c.section]||CM_SECT.all,busy=CMS.busy;
 const who=guest?'<input id="cmname" class="cmcname" maxlength="24" autocomplete="nickname" placeholder="Dein Name" aria-label="Dein Name" value="'+esc(f.name||cmNick())+'">'+cmBadge(0,true)
  :'<b class="cmcwho">'+esc(m.name||'Du')+'</b>'+cmBadge(m.rank);
 let pick='';
 if(CMS.chpick)pick='<div class="cmchp" role="listbox" aria-label="Chat wählen">'+['lernen','all','gold'].map(s=>{const L=A.filter(x=>x.section===s);if(!L.length)return '';
  return '<p class="cmchph cms-'+s+'"><i></i>'+CM_SECT[s].t+'</p>'+L.map(x=>{const ok=cmCan(x);return '<button role="option" class="cmcho'+(x.id===f.ch?' on':'')+'" data-cho="'+x.id+'" aria-selected="'+(x.id===f.ch)+'"'+(ok?'':' disabled aria-disabled="true"')+'><span><span class="cmhash">#</span>'+esc(x.label)+'</span>'+(ok?(x.id===f.ch?'<span aria-hidden="true">✓</span>':''):cmLock)+'</button>'}).join('')}).join('')+'</div>';
 let att='';
 if(f.kind==='count')att='<div class="cmatt"><img src="'+CM_DRAFT.url+'" alt="Vorschau deiner geprüften Zählung"><span class="cmattb">'+cmChk(CM_DRAFT.state)+'</span><button class="cmattx" id="cmattx" aria-label="Geprüfte Zählung entfernen">'+ICON.x+'</button></div>';
 else if(f.kind==='image')att='<div class="cmatt"><img src="'+CMS.img.url+'" alt="Vorschau deines Bilds"><button class="cmattx" id="cmattx" aria-label="Bild entfernen">'+ICON.x+'</button></div>';
 return '<div class="cmcw" role="dialog" aria-modal="true" aria-labelledby="cmch1"><div class="cmcbar">'+
   '<button class="cmcx" id="cmcx" aria-label="Abbrechen">'+ICON.x+'</button><h1 id="cmch1">Neuer Beitrag</h1>'+
   '<button class="p cmpub" id="cmpub"'+(busy||!f.title.trim()?' disabled':'')+(busy?' aria-busy="true"':'')+'>'+(busy?'Sendet …':'Posten')+'</button></div>'+
  '<div class="cmcin"><div class="cmcto">'+who+'<button class="cmchb" id="cmchb" aria-haspopup="listbox" aria-expanded="'+!!CMS.chpick+'">'+
   '<span class="mut"><span aria-hidden="true">→ </span>in '+esc(S.t)+' ·</span> <b># '+esc(c.label||'Chat')+'</b> <span aria-hidden="true">▾</span></button></div>'+pick+cmErrBox()+
  '<input id="cmtitle" class="cmctitle" maxlength="120" placeholder="Titel" aria-label="Titel" value="'+esc(f.title)+'">'+
  '<textarea id="cmbody" class="cmcbody" rows="3" maxlength="4000" placeholder="Beschreib deine Zählung oder Frage …" aria-label="Text">'+esc(f.body)+'</textarea>'+att+
  '<div class="cmtools" role="toolbar" aria-label="Anhang"><label class="cmtool" for="cmfile" id="cmtimg" role="button" tabindex="0">'+ICON.image+'<span>Bild</span></label>'+
   '<button class="cmtool" id="cmtcnt"'+(f.kind==='count'?' aria-pressed="true"':'')+'>'+ICON.count+'<span>Geprüfte Zählung</span></button></div>'+
  '<input type="file" id="cmfile" accept="image/png,image/jpeg,image/webp" hidden>'+
  '<div id="cmtsl" class="cmtsl"></div><p class="mut cmcrl">'+CM_RL+'</p></div></div>'}

function cmAdminHtml(){const A=CMS.admin;
 let h='<div class="cmtop"><button class="pill" onclick="cmList()">← Chats</button>'+cmMeBtn()+'</div><h1 class="cmh1">Moderation</h1>'+
  '<p class="mut cmsub">Gemeldete Inhalte. Ab 3 Meldungen sind sie ausgeblendet, bis du entscheidest.</p>'+cmErrBox();
 if(!A)return h+(CMS.err?'':cmLoading);
 h+=dmAdmHtml(); // gemeldete Privatchats (01.12.2026)
 if(!A.length)return h+(CMS.admdm&&CMS.admdm.length?'':'<p class="mut cmempty">Nichts zu tun.</p>');
 if(CMS.admdm&&CMS.admdm.length)h+='<h2 class="cmcmh">Beiträge und Kommentare</h2>';
 const RS=Object.fromEntries(CM_REASONS);
 return h+A.map(x=>{const u=x.user||{},why=Object.entries(x.reasons||{}).map(([k,n])=>'<span class="cmchip">'+esc(RS[k]||k)+' · '+n+'</span>').join('');
  return '<div class="card cmad" data-ad="'+x.type+'-'+x.id+'"><p class="cmby"><span><b>'+(x.type==='post'?'Beitrag':'Kommentar')+'</b> in # '+esc(cmChan(x.channel).label||x.channel)+(x.hidden?' · <span class="cmchk hid">ausgeblendet</span>':'')+'</span><span class="mut">'+cmAgo(x.created_at)+'</span></p>'+
   '<p class="cmtitle">'+esc(x.type==='post'?x.title:'Zu: '+x.title)+'</p>'+(x.body?'<p class="cmbody">'+cmTxt(x.body)+'</p>':'')+(x.image?'<img class="cmthumb" src="'+esc(cmImg(x.image))+'" alt="">':'')+
   '<p class="cmwhy">'+why+'</p>'+(x.notes&&x.notes.length?'<p class="mut">„'+x.notes.map(esc).join('“, „')+'“</p>':'')+
   '<p class="cmby"><span>Von <b>'+esc(x.author)+'</b> '+cmBadge(u.rank,u.anon)+(u.anon?' (Gerät)':' (Konto, Level '+u.level+')')+(u.banned?' · <b class="bad">gesperrt</b>':'')+(u.capped?' · Rang zurückgesetzt':'')+'</span></p>'+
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
  (m.handle===undefined?'':'<p class="cmhdrow"><span>Dein @Name: <b>'+(m.handle?'@'+esc(m.handle):'noch keiner')+'</b></span><button class="cmtx" id="cmhdchg">'+(m.handle?'Ändern':'Wählen')+'</button></p>')+
  '<label class="cmlab" for="cmacname">Name in der Community</label><input id="cmacname" maxlength="24" value="'+esc(m.name||cmNick())+'">'+(m.name?'':'<p class="cmsmall">Wähle einen Namen, unter dem andere deine Beiträge sehen.</p>')+
  '<button class="p" id="cmacsave">Namen speichern</button><button id="cmlogout">Abmelden</button><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 else if(S.t==='acct')h=(S.o.why?'<p class="cminfo dmwhy">'+esc(S.o.why)+'</p>':'')+'<h2>Anmelden</h2><p class="mut">Für Gold+ und Upranken. Dein Level aus der App wird ins Konto übernommen. Kein Passwort nötig.</p>'+
  (S.sent?'<p class="cmok" role="status">Schau in dein Postfach: Wir haben dir einen Anmelde-Link an '+esc(S.sent)+' geschickt.</p>':
  '<label class="cmlab" for="cmmail">E-Mail-Adresse</label><input id="cmmail" type="email" autocomplete="email" inputmode="email">'+
  '<button class="p" id="cmmailgo">Anmelde-Link per E-Mail</button><p class="mut cmsmall">Mit der Anmeldung akzeptierst du die '+rechtA('community-regeln')+' und die '+rechtA('datenschutz')+'.</p>')+'<button class="cmtx" onclick="cmSheet()">'+(S.sent?'Schließen':'Später')+'</button>';
 else if(S.t==='discard')h='<h2>Beitrag verwerfen?</h2><p class="mut">Dein Entwurf geht verloren.</p><div class="cmrow"><button id="cmkeepw" onclick="cmSheet()">Weiter schreiben</button><button class="cmdn p" id="cmdisc" onclick="cmDiscard()">Verwerfen</button></div>';
 else if(S.t==='dmrep')h=dmSheetHtml(S);
 else if(S.t==='report')h='<h2>'+(S.o.type==='post'?'Beitrag':'Kommentar')+' melden</h2><p class="mut">Nach mehreren Meldungen wird er ausgeblendet, bis er geprüft ist.</p>'+
  '<div role="radiogroup" aria-label="Grund">'+CM_REASONS.map(r=>'<button role="radio" aria-checked="'+(S.o.reason===r[0])+'" class="cmreason'+(S.o.reason===r[0]?' on':'')+'" data-r="'+r[0]+'">'+r[1]+'</button>').join('')+'</div>'+
  (S.o.reason==='sonstiges'?'<label class="cmlab" for="cmnote">Was ist los? (optional)</label><input id="cmnote" maxlength="300">':'')+
  '<div class="cmrow"><button onclick="cmSheet()">Abbrechen</button><button class="cmdn p" id="cmrepgo"'+(S.o.reason?'':' disabled')+'>Melden</button></div>';
 return '<div class="cmsheet" role="dialog" aria-modal="true" onclick="if(event.target===this)cmSheet()"><div class="cmsh-in">'+(S.msg?'<p class="cmerr" role="alert">'+esc(S.msg)+'</p>':'')+h+'</div></div>'}

// ---------------------------------------------------------------- Bedienung
function cmBind(){const on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#cmnew',()=>{const c=cmChan(CMS.ch),m=CMS.me;if(cmCan(c)){CMS.form={kind:c.section!=='lernen'&&CM_DRAFT?'count':'text',title:'',body:'',name:'',ch:CMS.ch};CMS.img=null;CMS.chpick=false;CMS.v='create';cmRender();window.scrollTo(0,0);cmFocus()}
  else if(!m||m.anon)cmSheet('acct');else toast('Dafür fehlt dir noch Rang Gold. Ein Mitglied ab Gold kann dich upranken.')});
 on('#cmsend',cmComment);on('#cmpub',cmPublish);on('#cmmailgo',cmMailGo);on('#cmacsave',cmNameSave);on('#cmrepgo',cmReport);
 on('#cmlogout',async()=>{try{const sb=await cmSb();await sb.auth.signOut()}catch(_){}CMS.me=null;CMS.sheet=null;dmStop();dmBadgeSet(0);if(/^(friends|dm|handle)$/.test(CMS.v))CMS.v='list';cmRender()});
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
 on('#cmhdchg',()=>{CMS.sheet=null;dmHandle(CMS.me&&CMS.me.handle?'change':'first')});dmBind()}
function cmKeep(){const g=id=>{const e=$(id);return e?e.value:null},f=CMS.form,t=g('#cmtitle'),b=g('#cmbody'),n=g('#cmname');if(t!==null)f.title=t;if(b!==null)f.body=b;if(n!==null)f.name=n}

async function cmList(){CMS.v='list';CMS.err='';cmRender();window.scrollTo(0,0);
 try{const[c]=await Promise.all([cmRpc('channel_list'),cmLoadMe().catch(()=>null)]);CMS.chans=c;cmSeenSave(c);CMNEU=0;tabDot()}catch(e){CMS.err=cmErrText(e)}
 if(CMS.v==='list'&&CMS.me&&!CMS.me.anon&&CMS.me.handle===null&&!CMS.hdAsked){CMS.hdAsked=true;return dmHandle('first')} // @Name einmal abfragen (01.12.2026)
 cmRender()} // gesehen: kein roter Punkt mehr (30.11.2026)
async function cmFeed(id){CMS.v='feed';CMS.ch=id;CMS.posts=null;CMS.err='';cmRender();window.scrollTo(0,0);
 try{const[L]=await Promise.all([cmRpc('post_list',{p_channel:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(CMS.ch!==id)return;CMS.posts=L;CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmMore(){try{const L=await cmRpc('post_list',{p_channel:CMS.ch,p_before:CMS.posts[CMS.posts.length-1].id});CMS.posts=CMS.posts.concat(L);CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmPost(id,keep){CMS.v='post';if(!keep){CMS.p=null;CMS.form.cbody=''}CMS.err='';cmRender();if(!keep)window.scrollTo(0,0);
 try{const[p]=await Promise.all([cmRpc('post_get',{p_id:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(!p)CMS.err='Diesen Beitrag gibt es nicht mehr.';else{await dmRelLoad([p].concat(p.list).filter(x=>!x.author_anon).map(x=>x.author_id));CMS.p=p;CMS.ch=p.channel}}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmAdmin(){CMS.v='admin';CMS.admin=null;CMS.err='';cmRender();window.scrollTo(0,0);
 try{CMS.admin=await cmRpc('admin_reports');await dmAdmLoad();if(!CMS.chans)CMS.chans=await cmRpc('channel_list')}catch(e){CMS.err=cmErrText(e)}cmRender()}
// Abbrechen: mit Eingaben erst kurz nachfragen (Blatt „Beitrag verwerfen?“), dann Entwurf weg (01.12.2026)
const cmDirty=()=>{const f=CMS.form;return !!((f.title||'').trim()||(f.body||'').trim()||f.kind!=='text')};
function cmCancel(){cmKeep();if(cmDirty()&&!(CMS.sheet&&CMS.sheet.t==='discard'))return cmSheet('discard');cmDiscard()}
function cmDiscard(){CMS.sheet=null;CMS.err='';CMS.chpick=false;if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}
 if(CMS.form.kind==='count'&&CM_DRAFT){URL.revokeObjectURL(CM_DRAFT.url);CM_DRAFT=null}CMS.form={kind:'text',title:'',body:'',name:'',ch:null};if(CMS.ch)cmFeed(CMS.ch);else cmList()}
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
function cmShareCount(blob,res){if(CM_DRAFT&&CM_DRAFT.url)URL.revokeObjectURL(CM_DRAFT.url);
 const r=res||{},state=r.state||(r.ok?'ok':'bad'),text=[r.head].concat(r.lines||[]).filter(Boolean).join(' ').replace(/\s+/g,' ').slice(0,600);
 CM_DRAFT={blob,url:URL.createObjectURL(blob),state,text};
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
 CMS.busy=true;CMS.err='';cmRender();let path=null;
 try{await cmAuth();if(!CMS.me)await cmLoadMe();if(guest)cmNickSave(name);
  if(f.kind!=='text'){const b=f.kind==='image'?CMS.img.blob:(await cmShrink(CM_DRAFT.blob)).blob;path=await cmUpload(b)}
  const id=await cmWrite('post',{p_channel:f.ch,p_name:name,p_title:f.title.trim(),p_body:f.body.trim(),p_kind:f.kind,p_image:path,
   p_check_state:f.kind==='count'?CM_DRAFT.state:null,p_check_text:f.kind==='count'?CM_DRAFT.text:null});
  if(f.kind==='count'){URL.revokeObjectURL(CM_DRAFT.url);CM_DRAFT=null}if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}
  CMS.form={kind:'text',title:'',body:'',name:'',ch:null};CMS.chpick=false;CMS.busy=false;CMS.ch=f.ch;CMS.chans=null;toast('Beitrag veröffentlicht');cmPost(id)}
 catch(e){if(path)cmUnload(path);try{await cmLoadMe()}catch(_){}fail(cmErrText(e,CMS.me))}}

async function cmComment(){if(CMS.busy)return;const t=$('#cmcbody'),n=$('#cmcname'),body=(t.value||'').trim(),m=CMS.me,guest=!m||m.anon,name=n?n.value.trim():'';
 const fail=x=>{CMS.err=x;CMS.busy=false;CMS.form.cbody=t.value;cmRender();const e=$('.cmerr');if(e)e.scrollIntoView({block:'center'})};
 if(!body)return fail('Schreib erst einen Kommentar.');
 if(guest&&(name.length<2||name.length>24))return fail('Gib einen Namen mit 2 bis 24 Zeichen ein.');
 if(guest&&(CM_LINK.test(body)||CM_LINK.test(name)))return fail('Links sind in Gastbeiträgen nicht erlaubt.');
 CMS.busy=true;CMS.form.cbody=t.value;
 try{await cmAuth();if(!CMS.me)await cmLoadMe();if(guest)cmNickSave(name);await cmWrite('comment',{p_post:CMS.p.id,p_name:name,p_body:body});
  CMS.busy=false;CMS.form.cbody='';await cmPost(CMS.p.id,true)}
 catch(e){try{await cmLoadMe()}catch(_){}fail(cmErrText(e,CMS.me))}}

async function cmDel(type,id){if(!confirm(type==='post'?'Beitrag wirklich löschen? Das lässt sich nicht rückgängig machen.':'Kommentar wirklich löschen?'))return;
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
 try{await cmMailLink(e);S.sent=e;S.msg=''}catch(x){S.msg=cmErrText(x)}cmRender()}

async function cmNameSave(){const n=($('#cmacname').value||'').trim(),S=CMS.sheet;
 try{await cmRpc('profile_set_name',{p_name:n});await cmLoadMe();CMS.sheet=null;toast('Name gespeichert');cmRender()}catch(e){S.msg=cmErrText(e,CMS.me);cmRender()}}

// Moderation
async function cmRel(type,id){try{await cmRpc('admin_release',{p_type:type,p_id:id});toast('Freigegeben');cmAdmin()}catch(e){CMS.err=cmErrText(e);cmRender()}}
async function cmBan(uid,ban){if(ban&&!confirm('Dieses Gerät bzw. Konto für die Community sperren? Es kann dann nichts mehr posten, kommentieren oder melden.'))return;
 try{await cmRpc('admin_ban',{p_user:uid,p_ban:ban});toast(ban?'Gesperrt':'Entsperrt');CMS.v==='admin'?cmAdmin():cmPost(CMS.p.id,true)}catch(e){CMS.err=cmErrText(e);cmRender()}}
async function cmRank(uid,reset){try{await cmRpc('admin_rank',{p_user:uid,p_reset:reset});toast(reset?'Rang zurückgesetzt':'Rang-Sperre aufgehoben');cmAdmin()}catch(e){CMS.err=cmErrText(e);cmRender()}}
