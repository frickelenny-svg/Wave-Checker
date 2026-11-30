/* js/community/community.js – Community (Chats), Oberfläche nach dem Prototyp „Community · Prototyp“ (Design-Canvas) und DESIGN.md.
   Bildschirme: Chat-Liste (cmList), Chat (cmFeed), Beitrag mit Kommentaren (cmPost), Beitrag schreiben (cmCreate), Moderation (cmAdmin),
   dazu Blätter von unten (cmSheet): Anmelden/Konto, Melden. Geteilte Zählung aus „Eigenen Chart prüfen“: cmShareCount.
   Einstieg: community() – nur über ?community=1 (js/start.js), keine Insel im Hauptmenü bis zur Freischaltung.
   Neu am 30.11.2026 (Lenny). Daten: js/community/daten.js, Regeln: supabase/schema.sql, Übersicht: docs/community.md */
let CMS={v:'list',ch:null,chans:null,posts:null,more:false,p:null,me:null,admin:null,sheet:null,busy:false,err:'',
 form:{kind:'count',title:'',body:'',name:'',ch:null},img:null,rep:null,listen:false};
// Links unter „Chart teilen“ und „Kommentieren“ (30.11.2026)
const CM_RL='Es gelten die '+rechtA('community-regeln')+' und die '+rechtA('datenschutz')+'.';
let CM_DRAFT=null; // geteilte Zählung {blob, url, state, text}

function community(go){CMS.err='';pathMark('community');if(!CMS.listen){CMS.listen=true;cmSb().then(sb=>sb.auth.onAuthStateChange(ev=>{
  // nach dem E-Mail-Link (bzw. Abmelden) Profil neu laden; nicht mitten im Absenden
  if((ev==='SIGNED_IN'||ev==='SIGNED_OUT')&&!CMS.busy&&$('#view .cmw'))cmLoadMe().then(()=>{if(CMS.me&&!CMS.me.anon&&!CMS.me.name)CMS.sheet={t:'acct'};cmRender()},()=>{})})).catch(()=>{})}
 if(go==='create'){CMS.v='create';cmRender();Promise.all([cmLoadMe().catch(()=>null),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c)]).then(cmRender,e=>{CMS.err=cmErrText(e);cmRender()});return}
 cmList()}

async function cmLoadMe(){const s=await cmSession();if(!s){CMS.me=null;return null}
 let me=await cmRpc('community_me');
 if(me&&!me.anon&&me.level<cmLevel()){await cmRpc('sync_level',{p_level:cmLevel()});me=await cmRpc('community_me')} // Level aus der App übernehmen
 return CMS.me=me}

const cmChan=id=>(CMS.chans||[]).find(c=>c.id===id)||{id,section:String(id||'').split('-')[0],label:'',min_rank:String(id||'').startsWith('gold')?3:0};
const cmCan=c=>!c.min_rank||!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&CMS.me.rank>=c.min_rank);
const cmCanUp=(rk,anon,id)=>!!(CMS.me&&!CMS.me.anon&&!CMS.me.banned&&!anon&&id!==CMS.me.id&&rk<CMS.me.rank);
const cmLock='<svg class="cmlock" role="img" aria-label="Nur lesen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
function cmMeBtn(){const m=CMS.me;
 return '<button class="pill cmme" onclick="cmSheet(\'acct\')">'+(m&&!m.anon?esc(m.name||'Konto')+' · Level '+m.level+(m.rank?' · '+RNAME[m.rank]:''):'Als Gast · Anmelden')+'</button>'}
function cmChk(s,big){if(!s)return '';const t=s==='ok'?'✓ Regelkonform geprüft':s==='warn'?ICON.warn+'Subwellen prüfen':'✗ Verstößt gegen eine Regel';
 return '<span class="cmchk c-'+s+'">'+t+'</span>'}

// ---------------------------------------------------------------- Zeichnen
function cmRender(){const v=$('#view');if(!v)return;if($('#view .recht')){CMS.stale=true;return} // Rechtliches offen: nach „← Zurück“ neu zeichnen (rechtBack)
 CMS.stale=false;
 const h=CMS.v==='feed'?cmFeedHtml():CMS.v==='post'?cmPostHtml():CMS.v==='create'?cmCreateHtml():CMS.v==='admin'?cmAdminHtml():cmListHtml();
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
  '<article class="card cmart"><p class="cmby"><span><b>'+esc(p.author)+'</b> '+cmBadge(p.rank,p.author_anon)+' <span class="mut">· '+cmAgo(p.created_at)+'</span></span></p>'+
  '<h1 class="cmh1 cmpt">'+esc(p.title)+'</h1>'+(p.hidden?'<p class="cmchk hid">Ausgeblendet, wird von der Moderation geprüft. Nur du'+(adm?' und die Moderation sehen':' siehst')+' ihn.</p>':'')+
  (p.image?'<div class="cmimgw"><img class="cmimg" src="'+esc(cmImg(p.image))+'" alt="Bild zum Beitrag" onclick="zoom(this)"><span class="mut">Antippen zum Vergrößern</span></div>':'')+
  (p.body?'<p class="cmbody">'+cmTxt(p.body)+'</p>':'')+
  (p.check_state?'<div class="cmcheck c-'+p.check_state+'">'+cmChk(p.check_state)+'<p>'+esc(p.check_text||'')+'</p><p class="mut">Mit Wave Checker nach dem Regelwerk geprüft, keine Kursprognose oder Anlageempfehlung.</p></div>':'')+
  '<div class="cmacts">'+act(p.author_id,p.author_anon,p.rank,p.mine,'post',p.id)+'</div></article>'+
  '<h2 class="cmcmh">'+p.list.length+(p.list.length===1?' Kommentar':' Kommentare')+'</h2>';
 h+=p.list.map(k=>'<div class="cmcm" data-cm="'+k.id+'"><p class="cmby"><span><b>'+esc(k.author)+'</b> '+cmBadge(k.rank,k.author_anon)+' <span class="mut">· '+cmAgo(k.created_at)+'</span></span></p>'+
  (k.hidden?'<p class="cmchk hid">Ausgeblendet, wird geprüft</p>':'')+'<p class="cmbody">'+cmTxt(k.body)+'</p><div class="cmacts">'+act(k.author_id,k.author_anon,k.rank,k.mine,'comment',k.id)+'</div></div>').join('');
 if(p.hidden&&!adm)return h;
 if(can&&!(m&&m.banned)){const guest=!m||m.anon;
  h+='<div class="card cmcomp"><label class="cmlab" for="cmcbody">Dein Kommentar</label><textarea id="cmcbody" rows="3" maxlength="1000" placeholder="Was meinst du zur Zählung?">'+esc(CMS.form.cbody||'')+'</textarea>'+
   (guest?'<label class="cmlab" for="cmcname">Dein Name</label><input id="cmcname" maxlength="24" autocomplete="nickname" value="'+esc(cmNick())+'"><p class="mut cmsmall">Ohne Anmeldung. Links sind nicht erlaubt. Löschen kannst du ihn von diesem Gerät aus. Schutz vor Bots: Cloudflare Turnstile.</p>':'')+
   '<p class="mut cmsmall">'+CM_RL+'</p><div id="cmtsl" class="cmtsl"></div><button class="p" id="cmsend"'+(CMS.busy?' disabled':'')+'>Kommentieren</button></div>'}
 else h+='<div class="card cmcomp"><p class="mut">'+(m&&m.banned?'Dieses Gerät bzw. Konto ist gesperrt.':'Kommentieren in Gold+: Mitglieder ab Rang Gold.')+'</p>'+(!m||m.anon?'<button onclick="cmSheet(\'acct\')">Anmelden</button>':'')+'</div>';
 return h}

function cmCreateHtml(){const f=CMS.form,m=CMS.me,guest=!m||m.anon,C=(CMS.chans||[]).filter(cmCan);
 if(!f.ch||!C.some(c=>c.id===f.ch))f.ch=C.some(c=>c.id===CMS.ch)?CMS.ch:C.length?C[0].id:CMS.ch;
 const c=cmChan(f.ch),kinds=[['count','Geprüfte Zählung','aus „Eigenen Chart prüfen“, mit Labels und Ergebnis'],['image','Bild','Screenshot hochladen und um Meinungen bitten'],['text','Nur Text','Frage oder Gedanke ohne Bild']];
 let prev='';
 if(f.kind==='count')prev=CM_DRAFT?'<div class="cmprev"><img src="'+CM_DRAFT.url+'" alt="Vorschau deiner geprüften Zählung">'+cmChk(CM_DRAFT.state)+'</div>'
  :'<div class="cmprev empty"><p>Noch keine geprüfte Zählung. Zähle deinen Chart in „Eigenen Chart prüfen“, danach kommst du mit „In Community teilen“ hierher zurück.</p><button onclick="cmToOwn()">Zu „Eigenen Chart prüfen“</button></div>';
 else if(f.kind==='image')prev=CMS.img?'<div class="cmprev"><img src="'+CMS.img.url+'" alt="Vorschau deines Bilds"><span class="mut">'+Math.round(CMS.img.blob.size/1024)+' KB · <label class="cmrepick" for="cmfile">anderes Bild</label></span></div>'
  :'<label class="cmprev empty cmdrop" for="cmfile">'+ICON.image+'<span>Bild auswählen (z. B. Screenshot aus TradingView)</span></label>';
 return '<div class="cmtop"><button class="pill" onclick="cmCancel()">← Abbrechen</button>'+cmMeBtn()+'</div>'+
  '<h1 class="cmh1">'+(c.section==='lernen'?'Frage stellen':'Beitrag schreiben')+'</h1>'+cmErrBox()+
  '<label class="cmlab" for="cmchsel">Chat</label><select id="cmchsel">'+C.map(x=>'<option value="'+x.id+'"'+(x.id===f.ch?' selected':'')+'>'+CM_SECT[x.section].t+' · # '+esc(x.label)+'</option>').join('')+'</select>'+
  '<div class="cmkinds" role="radiogroup" aria-label="Art des Beitrags">'+kinds.map(k=>'<button role="radio" aria-checked="'+(f.kind===k[0])+'" class="cmkind'+(f.kind===k[0]?' on':'')+'" data-kind="'+k[0]+'"><b>'+k[1]+'</b><span>'+k[2]+'</span></button>').join('')+'</div>'+
  prev+'<input type="file" id="cmfile" accept="image/png,image/jpeg,image/webp" hidden>'+
  (guest?'<label class="cmlab" for="cmname">Dein Name</label><input id="cmname" maxlength="24" autocomplete="nickname" value="'+esc(f.name||cmNick())+'">':'')+
  '<label class="cmlab" for="cmtitle">Titel</label><input id="cmtitle" maxlength="120" placeholder="z. B. BTC: Welle 4 fertig?" value="'+esc(f.title)+'">'+
  '<label class="cmlab" for="cmbody">Text'+(f.kind==='text'?'':' (optional)')+'</label><textarea id="cmbody" rows="4" maxlength="4000" placeholder="Was willst du wissen?">'+esc(f.body)+'</textarea>'+
  '<p class="mut cmsmall">'+(guest?'Keine Anmeldung nötig. Links sind in Gastbeiträgen nicht erlaubt. Deine Beiträge kannst du von diesem Gerät aus wieder löschen. Höchstens '+CM_LIM.guest.post+' Beiträge am Tag. Schutz vor Bots: Cloudflare Turnstile.':'Du postest als '+esc(m.name||'')+'.')+' Bitte keine Anlageversprechen.</p><p class="mut cmsmall">'+CM_RL+'</p>'+
  '<div id="cmtsl" class="cmtsl"></div><div class="dock cmdock"><button class="p cmpostbtn" id="cmpub"'+(CMS.busy?' disabled':'')+'>'+(CMS.busy?'Wird veröffentlicht …':'Veröffentlichen')+'</button></div>'}

function cmAdminHtml(){const A=CMS.admin;
 let h='<div class="cmtop"><button class="pill" onclick="cmList()">← Chats</button>'+cmMeBtn()+'</div><h1 class="cmh1">Moderation</h1>'+
  '<p class="mut cmsub">Gemeldete Inhalte. Ab 3 Meldungen sind sie ausgeblendet, bis du entscheidest.</p>'+cmErrBox();
 if(!A)return h+(CMS.err?'':cmLoading);
 if(!A.length)return h+'<p class="mut cmempty">Nichts zu tun.</p>';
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
  '<label class="cmlab" for="cmacname">Name in der Community</label><input id="cmacname" maxlength="24" value="'+esc(m.name||cmNick())+'">'+(m.name?'':'<p class="cmsmall">Wähle einen Namen, unter dem andere deine Beiträge sehen.</p>')+
  '<button class="p" id="cmacsave">Namen speichern</button><button id="cmlogout">Abmelden</button><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 else if(S.t==='acct')h='<h2>Anmelden</h2><p class="mut">Für Gold+ und Upranken. Dein Level aus der App wird ins Konto übernommen. Kein Passwort nötig.</p>'+
  (S.sent?'<p class="cmok" role="status">Schau in dein Postfach: Wir haben dir einen Anmelde-Link an '+esc(S.sent)+' geschickt.</p>':
  '<label class="cmlab" for="cmmail">E-Mail-Adresse</label><input id="cmmail" type="email" autocomplete="email" inputmode="email">'+
  '<button class="p" id="cmmailgo">Anmelde-Link per E-Mail</button><p class="mut cmsmall">Mit der Anmeldung akzeptierst du die '+rechtA('community-regeln')+' und die '+rechtA('datenschutz')+'.</p>')+'<button class="cmtx" onclick="cmSheet()">'+(S.sent?'Schließen':'Später')+'</button>';
 else if(S.t==='report')h='<h2>'+(S.o.type==='post'?'Beitrag':'Kommentar')+' melden</h2><p class="mut">Nach mehreren Meldungen wird er ausgeblendet, bis er geprüft ist.</p>'+
  '<div role="radiogroup" aria-label="Grund">'+CM_REASONS.map(r=>'<button role="radio" aria-checked="'+(S.o.reason===r[0])+'" class="cmreason'+(S.o.reason===r[0]?' on':'')+'" data-r="'+r[0]+'">'+r[1]+'</button>').join('')+'</div>'+
  (S.o.reason==='sonstiges'?'<label class="cmlab" for="cmnote">Was ist los? (optional)</label><input id="cmnote" maxlength="300">':'')+
  '<div class="cmrow"><button onclick="cmSheet()">Abbrechen</button><button class="cmdn p" id="cmrepgo"'+(S.o.reason?'':' disabled')+'>Melden</button></div>';
 return '<div class="cmsheet" role="dialog" aria-modal="true" onclick="if(event.target===this)cmSheet()"><div class="cmsh-in">'+(S.msg?'<p class="cmerr" role="alert">'+esc(S.msg)+'</p>':'')+h+'</div></div>'}

// ---------------------------------------------------------------- Bedienung
function cmBind(){const on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#cmnew',()=>{const c=cmChan(CMS.ch),m=CMS.me;if(cmCan(c)){CMS.form={kind:c.section==='lernen'?'text':(CM_DRAFT?'count':'image'),title:'',body:'',name:'',ch:CMS.ch};CMS.img=null;CMS.v='create';cmRender();window.scrollTo(0,0)}
  else if(!m||m.anon)cmSheet('acct');else toast('Dafür fehlt dir noch Rang Gold. Ein Mitglied ab Gold kann dich upranken.')});
 on('#cmsend',cmComment);on('#cmpub',cmPublish);on('#cmmailgo',cmMailGo);on('#cmacsave',cmNameSave);on('#cmrepgo',cmReport);
 on('#cmlogout',async()=>{try{const sb=await cmSb();await sb.auth.signOut()}catch(_){}CMS.me=null;CMS.sheet=null;cmRender()});
 document.querySelectorAll('.cmkind').forEach(b=>b.onclick=()=>{cmKeep();CMS.form.kind=b.dataset.kind;CMS.err='';cmRender();if(b.dataset.kind==='image'&&!CMS.img)$('#cmfile').click()});
 document.querySelectorAll('.cmreason').forEach(b=>b.onclick=()=>{CMS.sheet.o.reason=b.dataset.r;cmRender()});
 const sel=$('#cmchsel');if(sel)sel.onchange=()=>{cmKeep();CMS.form.ch=sel.value};
 const fi=$('#cmfile');if(fi)fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;cmKeep();CMS.err='';
  try{const r=await cmShrink(f);if(CMS.img)URL.revokeObjectURL(CMS.img.url);CMS.img={blob:r.blob,url:URL.createObjectURL(r.blob)};CMS.form.kind='image'}catch(_){CMS.err='Dieses Bild ließ sich nicht lesen. Nimm bitte ein PNG oder JPG.'}cmRender()};
 const cb=$('#cmcbody');if(cb)cb.oninput=()=>{CMS.form.cbody=cb.value}}
function cmKeep(){const g=id=>{const e=$(id);return e?e.value:null},f=CMS.form,t=g('#cmtitle'),b=g('#cmbody'),n=g('#cmname');if(t!==null)f.title=t;if(b!==null)f.body=b;if(n!==null)f.name=n}

async function cmList(){CMS.v='list';CMS.err='';cmRender();window.scrollTo(0,0);
 try{const[c]=await Promise.all([cmRpc('channel_list'),cmLoadMe().catch(()=>null)]);CMS.chans=c;cmSeenSave(c);CMNEU=0;tabDot()}catch(e){CMS.err=cmErrText(e)}cmRender()} // gesehen: kein roter Punkt mehr (30.11.2026)
async function cmFeed(id){CMS.v='feed';CMS.ch=id;CMS.posts=null;CMS.err='';cmRender();window.scrollTo(0,0);
 try{const[L]=await Promise.all([cmRpc('post_list',{p_channel:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(CMS.ch!==id)return;CMS.posts=L;CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmMore(){try{const L=await cmRpc('post_list',{p_channel:CMS.ch,p_before:CMS.posts[CMS.posts.length-1].id});CMS.posts=CMS.posts.concat(L);CMS.more=L.length>=30}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmPost(id,keep){CMS.v='post';if(!keep){CMS.p=null;CMS.form.cbody=''}CMS.err='';cmRender();if(!keep)window.scrollTo(0,0);
 try{const[p]=await Promise.all([cmRpc('post_get',{p_id:id}),CMS.chans?null:cmRpc('channel_list').then(c=>CMS.chans=c),CMS.me?null:cmLoadMe().catch(()=>null)]);
  if(!p)CMS.err='Diesen Beitrag gibt es nicht mehr.';else{CMS.p=p;CMS.ch=p.channel}}catch(e){CMS.err=cmErrText(e)}cmRender()}
async function cmAdmin(){CMS.v='admin';CMS.admin=null;CMS.err='';cmRender();window.scrollTo(0,0);
 try{CMS.admin=await cmRpc('admin_reports');if(!CMS.chans)CMS.chans=await cmRpc('channel_list')}catch(e){CMS.err=cmErrText(e)}cmRender()}
function cmCancel(){CMS.err='';if(CMS.ch)cmFeed(CMS.ch);else cmList()}
function cmToOwn(){cmKeep();CMS.wantCount=true;ownChart()}

// geteilte Zählung aus „Eigenen Chart prüfen“ (prognose.js, Knopf „In Community teilen“): Bild mit Labels und Prüfergebnis
function cmShareCount(blob,res){if(CM_DRAFT&&CM_DRAFT.url)URL.revokeObjectURL(CM_DRAFT.url);
 const r=res||{},state=r.state||(r.ok?'ok':'bad'),text=[r.head].concat(r.lines||[]).filter(Boolean).join(' ').replace(/\s+/g,' ').slice(0,600);
 CM_DRAFT={blob,url:URL.createObjectURL(blob),state,text};
 if(!CMS.wantCount)CMS.form={kind:'count',title:'',body:'',name:'',ch:CMS.ch&&!String(CMS.ch).startsWith('lernen')?CMS.ch:null};
 CMS.wantCount=false;CMS.form.kind='count';CMS.img=null;community('create');window.scrollTo(0,0)}

async function cmPublish(){if(CMS.busy)return;cmKeep();const f=CMS.form,m=CMS.me,guest=!m||m.anon,c=cmChan(f.ch),name=(f.name||'').trim();
 const fail=t=>{CMS.err=t;CMS.busy=false;cmRender();const e=$('.cmerr');if(e)e.scrollIntoView({block:'center'})};
 if(!f.ch||!cmCan(c))return fail('In diesem Chat kannst du nicht posten.');
 if(guest&&(name.length<2||name.length>24))return fail('Gib einen Namen mit 2 bis 24 Zeichen ein.');
 if(f.title.trim().length<3)return fail('Gib einen Titel mit mindestens 3 Zeichen ein.');
 if(f.kind==='text'&&!f.body.trim())return fail('Schreib noch einen Text.');
 if(f.kind==='image'&&!CMS.img)return fail('Wähle noch ein Bild.');
 if(f.kind==='count'&&!CM_DRAFT)return fail('Noch keine geprüfte Zählung. Wähle „Bild“ oder „Nur Text“ oder prüfe zuerst deinen Chart.');
 if(guest&&(CM_LINK.test(f.title)||CM_LINK.test(f.body)||CM_LINK.test(name)))return fail('Links sind in Gastbeiträgen nicht erlaubt.');
 CMS.busy=true;CMS.err='';cmRender();let path=null;
 try{await cmAuth();if(!CMS.me)await cmLoadMe();if(guest)cmNickSave(name);
  if(f.kind!=='text'){const b=f.kind==='image'?CMS.img.blob:(await cmShrink(CM_DRAFT.blob)).blob;path=await cmUpload(b)}
  const id=await cmWrite('post',{p_channel:f.ch,p_name:name,p_title:f.title.trim(),p_body:f.body.trim(),p_kind:f.kind,p_image:path,
   p_check_state:f.kind==='count'?CM_DRAFT.state:null,p_check_text:f.kind==='count'?CM_DRAFT.text:null});
  if(f.kind==='count'){URL.revokeObjectURL(CM_DRAFT.url);CM_DRAFT=null}if(CMS.img){URL.revokeObjectURL(CMS.img.url);CMS.img=null}
  CMS.form={kind:'count',title:'',body:'',name:'',ch:null};CMS.busy=false;CMS.ch=f.ch;CMS.chans=null;toast('Beitrag veröffentlicht');cmPost(id)}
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
