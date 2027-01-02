/* js/community/freunde.js – Community: Freunde und Privatchats (01.12.2026, Lenny), nach der Vorlage „Freunde“ auf dem Design-Canvas und DESIGN.md.
   Bildschirme (als CMS.v in cmRender, js/community/community.js): @Name wählen bzw. ändern (dmHandle, 'handle'), Freunde mit Reitern Chats · Anfragen ·
   Suchen (dmFriends, 'friends'), Privatchat (dmChat, 'dm', eigene Ansicht ohne Kopfzeile wie „Beitrag verfassen“). Dazu: Sprechblase mit rotem Zähler
   oben in der Community (dmBtn), Symbol „Person +“ neben Namen in Beiträgen und Kommentaren (dmPa), Echtzeit über Supabase Realtime (dmLive),
   Anhänge (Bilder verkleinert, PDF bis 5 MB) im privaten Bucket „dm“ mit signierten Links, gemeldete Chats in der Moderation (dmAdmHtml).
   Nur für Konten; Gäste sehen „Melde dich an, um Freunde hinzuzufügen“. Regeln: supabase/schema.sql (Abschnitt Freunde und Privatchats),
   Übersicht: docs/community.md. */
const DM_BUCKET='dm',DM_MAXPDF=5*1024*1024,DM_MAXIMG=900*1024; // PDF höchstens 5 MB (wie der Bucket), Bilder werden auf höchstens 900 KB verkleinert
const DM_NOTE='Dateien werden nach 90 Tagen ohne Aktivität in diesem Chat gelöscht.';
const DMI={
 add:ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>'), // Person +
 clock:ico('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
 people:ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="16.5" cy="9" r="2.8"/><path d="M15.3 14.3a5.5 5.5 0 0 1 6.2 5.7"/>'), // zwei Personen: Freunde (02.12.2026)
 bubble:ico('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/>'),
 back:ico('<path d="M15 5l-7 7 7 7"/>'),
 more:ico('<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'),
 send:ico('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>'),
 clip:ico('<path d="M21 12.5L12.5 21a6 6 0 0 1-8.5-8.5L12.5 4a4 4 0 0 1 5.7 5.7l-8.5 8.5a2 2 0 0 1-2.8-2.8L15 7.3"/>'),
 file:ico('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>')};
let DMRT=null,DMOVT=0,DMHT=0; // Echtzeit-Kanal {uid, ch}; Zeitgeber Übersicht neu laden bzw. @Name prüfen
const DMURL=new Map(); // signierte Links: Pfad → {u, t}

// ---------------------------------------------------------------- Bausteine
const dmH=u=>'@'+esc(String(u&&(u.handle||u.name)||'?'));
const dmRk=r=>r?'<span class="dmrk r'+r+'">'+RNAME[r]+'</span>':'';
const dmAv=u=>'<span class="dmav r'+(u.rank||0)+'" aria-hidden="true">'+esc(String(u.handle||u.name||'?').charAt(0).toUpperCase())+'</span>';
const dmAcct=()=>!!(CMS.me&&!CMS.me.anon);
function dmTime(ts){const d=new Date(ts),n=new Date(),hm=d.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'});
 if(d.toDateString()===n.toDateString())return hm;const y=new Date(n);y.setDate(n.getDate()-1);
 return (d.toDateString()===y.toDateString()?'gestern':d.toLocaleDateString(LOC,{day:'numeric',month:'short'}))+' '+hm}
const dmSize=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';

// Freunde-Symbol (zwei Personen, seit 02.12.2026; vorher Sprechblase) oben in der Community: offene Anfragen + ungelesene Nachrichten (roter Zähler, --notify)
function dmBtn(){const n=CMS.badge||0;
 return '<button class="cmfrb" onclick="dmFriends()" aria-label="'+dmBtnLbl(n)+'" title="Freunde">'+DMI.people+'<span class="cmfrn"'+(n?'':' hidden')+'>'+(n>9?'9+':n)+'</span></button>'}
const dmBtnLbl=n=>'Freunde'+(n?', '+n+' neu':'');
function dmBadgeSet(n){CMS.badge=n||0;document.querySelectorAll('.cmfrb').forEach(b=>{const s=b.querySelector('.cmfrn');s.hidden=!n;s.textContent=n>9?'9+':n;b.setAttribute('aria-label',dmBtnLbl(n))})}
async function dmBadge(){if(!dmAcct())return dmBadgeSet(0);try{dmBadgeSet(await cmRpc('friends_badge'))}catch(_){}}

// ---------------------------------------------------------------- Echtzeit (Supabase Realtime; RLS liefert nur eigene Chats und Anfragen an mich)
function dmLive(){const m=CMS.me;if(!m||m.anon||!m.handle){dmStop();return}if(DMRT&&DMRT.uid===m.id)return;dmStop();
 const uid=m.id;cmSb().then(sb=>{if(!sb.channel||(DMRT&&DMRT.uid===uid))return;
  const ch=sb.channel('dm-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'dm_messages'},p=>dmOnMsg(p.new))
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'friend_requests',filter:'to_id=eq.'+uid},p=>dmOnReq(p.new)).subscribe();
  DMRT={uid,ch}}).catch(()=>{})}
function dmStop(){if(!DMRT)return;const c=DMRT.ch;DMRT=null;cmSb().then(sb=>{try{sb.removeChannel(c)}catch(_){}}).catch(()=>{})}
const dmRow=r=>({id:r.id,chat:r.chat_id,mine:!!(CMS.me&&r.sender_id===CMS.me.id),sender:r.sender_id,body:r.body||'',at:r.created_at,
 file:r.file_type?{path:r.file_gone?null:r.file_path,name:r.file_name,type:r.file_type,size:r.file_size,gone:r.file_gone}:null,
 chart:r.chart?(r.file_gone?{title:r.chart.title,gone:true}:r.chart):null}); // geteilter Chart (04.12.2026)
function dmOnMsg(r){if(!r||!CMS.me)return;const D=CMS.dm;
 if(CMS.v==='dm'&&D&&D.chat===r.chat_id&&$('#view .cmdm')){dmAppend(dmRow(r));if(r.sender_id!==CMS.me.id&&document.visibilityState==='visible')cmRpc('dm_read',{p_chat:D.chat}).catch(()=>{});return} // gelesen nur, wenn sichtbar (sonst kommt eine Push-Mitteilung, 02.12.2026)
 if(r.sender_id!==CMS.me.id){dmBadge();dmOvSoon()}}
function dmOnReq(r){if(!r||!CMS.me||r.to_id!==CMS.me.id)return;dmBadge();dmOvSoon()}
function dmOvSoon(){if(CMS.v!=='friends')return;clearTimeout(DMOVT);DMOVT=setTimeout(()=>dmOvLoad(),150)}

// ---------------------------------------------------------------- @Name (einmal nach der Anmeldung, später in den Einstellungen; höchstens alle 30 Tage)
// then.mt (24.12.2026): aus dem EW-Marathon bzw. von der Startseite geöffnet, danach dorthin zurück (ewmNameBack, js/marathon/marathon.js)
function dmHandle(mode,then){const mt=then&&then.mt;if(CMS.v!=='handle'||mt!=null)CMS.hdPrev={v:CMS.v,ch:CMS.ch,p:CMS.p&&CMS.p.id,mt};CMS.v='handle';CMS.hd={mode:mode||'first',st:'hint',val:mode==='change'&&CMS.me?CMS.me.handle||'':'',msg:''};if(then)CMS.hdThen=then;
 CMS.err='';cmRender();window.scrollTo(0,0);if(matchMedia('(hover:hover)').matches){const i=$('#dmhdin');if(i)i.focus()}}
// Status unter dem Feld (02.12.2026, Lenny: konkreter; Prüfung fehlgeschlagen wird gesagt statt still der Hinweis)
const DMHST={hint:['3–20 Zeichen: Buchstaben, Zahlen, _',''],bad:['✕ Nicht erlaubt: 3 bis 20 Zeichen, nur Buchstaben, Zahlen und _ (manche Namen sind reserviert)','bad'],
 chars:['✕ Ungültige Zeichen: nur Buchstaben A–Z (ohne Umlaute), Zahlen und _','bad'],short:['✕ Zu kurz: mindestens 3 Zeichen','bad'],
 taken:['✕ Name schon vergeben','bad'],mine:['Das ist dein jetziger @Name',''],wait:['Prüfe …',''],
 net:['✕ Verbindung fehlgeschlagen: Ob der Name frei ist, lässt sich gerade nicht prüfen.','bad'],
 setup:['✕ Die @Namen sind auf dem Server noch nicht eingerichtet.','bad']};
// Grund für einen ungültigen @Namen schon im Browser (dieselbe Regel wie _handle_ok in schema.sql, ohne die reservierten Namen)
const dmHdLocal=v=>!v?'hint':/[^A-Za-z0-9_]/.test(v)?'chars':v.length<3?'short':v.length>20?'bad':'';
const dmHdErrSt=e=>cmMissing(e)?'setup':/network/.test(e&&e.message)?'net':/handle_taken/.test(e&&e.message)?'taken':/handle_bad/.test(e&&e.message)?'bad':'';
function dmHdStatus(){const H=CMS.hd;if(H.st==='ok')return['✓ @'+esc(H.val)+' ist frei','ok'];const s=DMHST[H.st]||DMHST.hint;return[s[0],s[1]]}
function dmHandleHtml(){const H=CMS.hd||{mode:'first',st:'hint',val:''},m=CMS.me,ch=H.mode==='change',st=dmHdStatus();
 const mt=CMS.hdPrev&&CMS.hdPrev.mt,wait=ch&&m&&m.handle_next&&new Date(m.handle_next)>new Date()?new Date(m.handle_next).toLocaleDateString(LOC,{day:'numeric',month:'long',year:'numeric'}):'';
 return '<div class="cmtop"><button class="pill bk" onclick="dmHdBack()">'+(mt==null?'← Community':mt==='home'?'← Zurück':'← EW-Marathon')+'</button></div>'+
  '<div class="card dmhd"><p class="kick">'+(ch?'Einstellungen':'Einmalig')+'</p><h1 class="cmh1">'+(ch?'@Namen ändern':'Wähle deinen @Namen')+'</h1>'+
  '<p class="mut">Unter diesem Namen können andere dich finden und dir eine Freundschaftsanfrage schicken.</p>'+
  '<label class="cmlab" for="dmhdin">@Name</label><div class="dmhdw"><span aria-hidden="true">@</span><input id="dmhdin" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(H.val||'')+'"></div>'+
  '<p id="dmhdst" class="dmhdst '+st[1]+'" role="status" aria-live="polite">'+st[0]+'</p>'+
  (H.msg?'<p class="cmerr" role="alert">'+esc(H.msg)+'</p>':'')+
  (ch?'<p class="mut cmsmall">Du kannst deinen @Namen höchstens alle 30 Tage ändern.'+(wait?' Nächste Änderung ab '+wait+'.':'')+'</p>':'')+
  '<button class="p" id="dmhdgo">Speichern</button><button class="cmtx" onclick="dmHdBack()">'+(ch?'Abbrechen':'Später')+'</button></div>'}
function dmHdBack(){CMS.hdThen=null;dmHdReturn()}
// zurück dorthin, wo man vorher war (Chat, Beitrag), sonst Chat-Liste
function dmHdReturn(){const P=CMS.hdPrev||{};CMS.hdPrev=null;if(P.mt!=null)return ewmNameBack(P.mt);if(P.v==='feed'&&P.ch)return cmFeed(P.ch);if(P.v==='post'&&P.p)return cmPost(P.p);if(P.v==='admin')return cmAdmin();cmList()}
function dmHdInput(){const i=$('#dmhdin'),H=CMS.hd;if(!i||!H)return;H.val=i.value.trim().replace(/^@/,'');clearTimeout(DMHT);
 const show=()=>{const s=$('#dmhdst');if(!s)return;const t=dmHdStatus();s.innerHTML=t[0];s.className='dmhdst '+t[1]};
 const lo=dmHdLocal(H.val);if(lo){H.st=lo;return show()}
 H.st='wait';show();const v=H.val;DMHT=setTimeout(async()=>{try{const r=await cmRpc('handle_check',{p_handle:v});if(H.val!==v)return;H.st=r}catch(e){if(H.val!==v)return;H.st=dmHdErrSt(e)||'net'}show()},250)}
async function dmHdSave(){const H=CMS.hd,i=$('#dmhdin');if(!H||!i||CMS.busy)return;H.val=i.value.trim().replace(/^@/,'');
 const lo=dmHdLocal(H.val);if(lo){H.st=lo==='hint'?'short':lo;H.msg='';return cmRender()}
 CMS.busy=true;try{const h=await cmRpc('handle_set',{p_handle:H.val});CMS.busy=false;await cmLoadMe();toast('Dein @Name: @'+esc(h));
  const t=CMS.hdThen;CMS.hdThen=null;if(t&&t.pa)return cmPost(t.post).then(()=>dmPaTap(t.pa));if(t&&t.friends)return dmFriends(t.friends);dmHdReturn()}
 catch(e){CMS.busy=false;const s=dmHdErrSt(e);if(s)H.st=s;
  H.msg=s==='taken'?'Diesen @Namen hat schon jemand. Wähle bitte einen anderen.':s==='bad'?'Ungültiger @Name: 3 bis 20 Zeichen, nur Buchstaben, Zahlen und _ (manche Namen wie „admin“ sind reserviert).':
   s==='net'?'Verbindung fehlgeschlagen. Prüf dein Internet und versuch es noch einmal.':cmErrText(e,CMS.me);cmRender()}}

// ---------------------------------------------------------------- Freunde: Chats · Anfragen · Suchen
async function dmFriends(tab){CMS.v='friends';CMS.frTab=tab||CMS.frTab||'chats';CMS.err='';if(!CMS.me)await cmLoadMe().catch(()=>null);
 if(dmAcct()&&CMS.me.handle===null)return dmHandle('first',{friends:CMS.frTab});
 cmRender();window.scrollTo(0,0);if(dmAcct())dmOvLoad()}
async function dmOvLoad(){try{const o=await cmRpc('friends_overview');CMS.fr=o;dmBadgeSet(o.badge)}catch(e){CMS.err=cmErrText(e,CMS.me)}
 if(CMS.v==='friends'){const q=$('#dmq'),f=q&&document.activeElement===q;cmRender();if(f){const n=$('#dmq');n.focus();n.setSelectionRange(n.value.length,n.value.length)}}}
function dmFriendsHtml(){const m=CMS.me,O=CMS.fr,tab=CMS.frTab||'chats';
 let h='<div class="cmtop"><button class="pill bk" onclick="cmList()">← Community</button>'+(dmAcct()&&m.handle?'<span class="dmme cmu">@'+esc(m.handle)+'</span>':'')+'</div>'+
  '<h1 class="cmh1">Freunde</h1>'+cmErrBox();
 if(!dmAcct())return h+'<div class="card dmguest"><p>Melde dich an, um Freunde hinzuzufügen.</p><p class="mut cmsmall">Mit Konto findest du andere über ihren @Namen, schickst Freundschaftsanfragen und schreibst private Nachrichten.</p><button class="p" onclick="cmSheet(\'acct\')">Anmelden</button></div>';
 const un=O?O.chats.reduce((a,c)=>a+(+c.unread||0),0):0,rq=O?O.req_in.length:0;
 h+='<div class="dmtabs" role="tablist" aria-label="Bereiche">'+[['chats','Chats'+(un?' ('+un+')':'')],['req','Anfragen'+(rq?' ('+rq+')':'')],['search','Suchen']].map(([k,l])=>
  '<button role="tab" id="dmt-'+k+'" aria-selected="'+(tab===k)+'" class="'+(tab===k?'on':'')+'" onclick="dmTab(\''+k+'\')">'+l+'</button>').join('')+'</div><div class="dmpane" role="tabpanel" aria-labelledby="dmt-'+tab+'">';
 if(tab==='search')h+='<input id="dmq" class="dmq" type="search" placeholder="@Name suchen" aria-label="@Name suchen" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(CMS.frQ||'')+'"><div id="dmres">'+dmResHtml()+'</div>';
 else if(!O)h+=CMS.err?'':cmLoading;
 else if(tab==='chats')h+=O.chats.length?O.chats.map(c=>{const l=c.last,lt=!l?'Neuer Chat':(l.mine?'Du: ':'')+(l.type==='chart'?'Chart':l.type==='image'?'Bild':l.type==='pdf'?'PDF':l.type==='fc'&&l.fc?esc(t(l.fc.dir==='up'?'Prognose {0} ▲ steigt':'Prognose {0} ▼ fällt',l.fc.symbol||'')):'<span class="dmt">'+esc(l.body)+'</span>'); // Prognose als Ereignis, Nutzertext nie übersetzen (09.12.2026)
   return '<button class="dmrow" data-chat="'+c.chat+'" onclick="dmChat('+c.chat+')">'+dmAv(c)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(c)+'</b>'+dmRk(c.rank)+'</span><span class="dmrl">'+lt+'</span></span>'+
    (c.unread?'<span class="dmun" aria-label="'+c.unread+' ungelesen">'+(c.unread>99?'99+':c.unread)+'</span>':'')+'</button>'}).join(''):'<p class="mut cmempty dmempty">Noch keine Freunde. Such nach einem @Namen.</p>';
 else{h+=O.req_in.length?O.req_in.map(u=>'<div class="dmrow dmreq" data-req="'+u.id+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b>'+dmRk(u.rank)+'</span><span class="dmrl">möchte mit dir befreundet sein</span></span>'+
   '<span class="dmbtns"><button class="dmno" onclick="dmDecline(\''+u.id+'\')">Ablehnen</button><button class="p dmyes" onclick="dmAccept(\''+u.id+'\')">Annehmen</button></span></div>').join(''):'<p class="mut cmempty dmempty">Keine offenen Anfragen.</p>';
  if(O.req_out.length)h+='<h2 class="cmcmh">Gesendet ('+O.req_out.length+' von 20)</h2>'+O.req_out.map(u=>'<div class="dmrow dmreq" data-out="'+u.id+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b>'+dmRk(u.rank)+'</span><span class="dmrl">angefragt</span></span>'+
   '<span class="dmbtns"><button class="dmno" onclick="dmDecline(\''+u.id+'\',1)">Zurückziehen</button></span></div>').join('');
  if(O.blocked.length)h+='<h2 class="cmcmh">Blockiert</h2>'+O.blocked.map(u=>'<div class="dmrow dmreq" data-blk="'+u.id+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b></span><span class="dmrl">keine Anfragen und Nachrichten</span></span>'+
   '<span class="dmbtns"><button class="dmno" onclick="dmUnblock(\''+u.id+'\')">Aufheben</button></span></div>').join('')}
 return h+'</div>'}
function dmTab(k){CMS.frTab=k;CMS.err='';cmRender();if(k==='search'){const q=$('#dmq');if(q&&matchMedia('(hover:hover)').matches)q.focus();if(!CMS.frRes&&CMS.frQ)dmSearch()}}
const DMACT={none:['Anfrage senden','p'],sent:['Angefragt','dmno'],received:['Annehmen','p'],friend:['Chat öffnen','p'],blocked:['Blockierung aufheben','dmno']};
function dmResHtml(){const R=CMS.frRes,q=(CMS.frQ||'').trim();
 if(!q)return '<p class="mut cmempty">Gib einen Teil eines @Namens ein.</p>';if(!R)return cmLoading;
 if(!R.length)return '<p class="mut cmempty">Niemand gefunden.</p>';
 return R.map(u=>{const a=DMACT[u.rel]||DMACT.none;return '<div class="dmrow dmreq" data-user="'+u.id+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b>'+dmRk(u.rank)+'</span></span>'+
  '<span class="dmbtns"><button class="'+a[1]+' dmact" data-rel="'+u.rel+'" onclick="dmResTap(\''+u.id+'\')">'+a[0]+'</button></span></div>'}).join('')}
function dmSearch(){const q=$('#dmq');if(q)CMS.frQ=q.value;clearTimeout(DMOVT);const v=(CMS.frQ||'').trim();CMS.frRes=null;
 const box=()=>{const b=$('#dmres');if(b)b.innerHTML=dmResHtml()};box();if(!v)return;
 DMOVT=setTimeout(async()=>{try{const r=await cmRpc('user_search',{p_q:v});if((CMS.frQ||'').trim()!==v)return;CMS.frRes=r}catch(e){CMS.frRes=[];CMS.err=cmErrText(e,CMS.me)}box()},250)}
async function dmResTap(id){const u=(CMS.frRes||[]).find(x=>x.id===id);if(!u)return;
 try{if(u.rel==='friend')return dmOpenWith(id);
  if(u.rel==='sent')return toast('Anfrage an '+dmH(u)+' ist schon unterwegs.');
  if(u.rel==='blocked'){await cmRpc('user_unblock',{p_user:id});u.rel='none';toast('Blockierung aufgehoben');}
  else{const r=await cmRpc('friend_request',{p_user:id});u.rel=r;toast(r==='friend'?dmH(u)+' ist jetzt dein Freund':'Anfrage an '+dmH(u)+' gesendet');pushAskShow()}
  const b=$('#dmres');if(b)b.innerHTML=dmResHtml();dmBadge();cmRpc('friends_overview').then(o=>{CMS.fr=o},()=>{})}
 catch(e){toast(esc(cmErrText(e,CMS.me)))}}
async function dmAccept(id){try{await cmRpc('friend_accept',{p_user:id});const u=CMS.fr&&CMS.fr.req_in.find(x=>x.id===id);toast((u?dmH(u):'Ihr')+' ist jetzt dein Freund');}catch(e){toast(esc(cmErrText(e,CMS.me)))}dmOvLoad()}
async function dmDecline(id,own){try{await cmRpc('friend_decline',{p_user:id});toast(own?'Anfrage zurückgezogen':'Anfrage abgelehnt')}catch(e){toast(esc(cmErrText(e,CMS.me)))}dmOvLoad()}
async function dmUnblock(id){try{await cmRpc('user_unblock',{p_user:id});toast('Blockierung aufgehoben')}catch(e){toast(esc(cmErrText(e,CMS.me)))}dmOvLoad()}
async function dmOpenWith(id){try{dmChat(await cmRpc('dm_open',{p_user:id}))}catch(e){toast(esc(cmErrText(e,CMS.me)))}}

// ---------------------------------------------------------------- „Person +“ neben Namen in Beiträgen und Kommentaren (nur Konten, nie beim eigenen Namen)
async function dmRelLoad(ids){const L=[...new Set(ids.filter(Boolean))];if(!L.length){CMS.rel={};return}
 try{CMS.rel=await cmRpc('user_rel',{p_ids:L})}catch(_){CMS.rel={}}}
function dmPa(id,anon,mine){if(anon||mine||!id||(CMS.me&&CMS.me.id===id))return '';const r=CMS.rel&&CMS.rel[id];if(!r||r.rel==='blocked')return '';
 const h=r.handle?'@'+esc(r.handle):t('Mitglied'),[ic,l]=r.rel==='friend'?[DMI.bubble,'Chat mit '+h+' öffnen']:r.rel==='sent'?[DMI.clock,'Anfrage an '+h+' gesendet']:[DMI.add,'Freundschaftsanfrage an '+h+' senden'];
 return '<button class="dmpa s-'+r.rel+'" data-pa="'+id+'" onclick="dmPaTap(\''+id+'\')" aria-label="'+l+'" title="'+l+'">'+ic+'</button>'}
async function dmPaTap(id){const r=CMS.rel&&CMS.rel[id];if(!r)return;
 if(!dmAcct())return cmSheet('acct',{why:'Melde dich an, um Freunde hinzuzufügen.'});
 if(!CMS.me.handle)return dmHandle('first',{pa:id,post:CMS.p&&CMS.p.id});
 const h=r.handle?'@'+esc(r.handle):t('Mitglied');
 if(r.rel==='friend')return dmOpenWith(id);
 if(r.rel==='sent')return toast('Anfrage an '+h+' ist schon unterwegs.');
 try{const x=await cmRpc('friend_request',{p_user:id});r.rel=x;toast(x==='friend'?h+' ist jetzt dein Freund':'Anfrage an '+h+' gesendet');pushAskShow();if(CMS.v==='post')cmRender();dmBadge()}
 catch(e){toast(esc(cmErrText(e,CMS.me)))}}

// ---------------------------------------------------------------- Privatchat
async function dmChat(chat){CMS.v='dm';CMS.dm={chat,list:null,user:null,friend:true,menu:false,draft:'',busy:false,err:'',more:false};CMS.err='';cmRender();window.scrollTo(0,0);
 try{const r=await cmRpc('dm_list',{p_chat:chat});if(!CMS.dm||CMS.dm.chat!==chat)return;await dmSign(r.list);
  Object.assign(CMS.dm,{list:r.list,user:r.user,friend:r.friend,blocked:r.blocked,more:r.list.length>=50})}catch(e){CMS.dm.err=cmErrText(e,CMS.me)}
 if(CMS.v==='dm'&&CMS.dm&&CMS.dm.chat===chat){pushHere(chat);pushAskShow();cmRender();dmBottom()}dmBadge()} // Chat offen melden, Hinweis zu Mitteilungen (02.12.2026)
async function dmSign(list){const P=(list||[]).map(m=>m.file&&m.file.path).filter(p=>p&&!(DMURL.has(p)&&DMURL.get(p).t>Date.now()+6e4));if(!P.length)return;
 try{const sb=await cmSb(),r=await sb.storage.from(DM_BUCKET).createSignedUrls(P,3600);(r.data||[]).forEach(x=>{if(x&&x.signedUrl)DMURL.set(x.path,{u:x.signedUrl,t:Date.now()+3600e3})})}catch(_){}}
const dmUrl=p=>p&&DMURL.has(p)?DMURL.get(p).u:'';
// Emoji-Reaktionen (07.12.2026): rxDm (js/community/reaktionen.js) hängt Chips und Smiley-Knopf an jede Nachricht
const dmMsgHtml=m=>rxDm(dmMsgHtml0(m),m.id);
function dmMsgHtml0(m){const f=m.file;let a='';
 if(m.chart)return dmChartHtml(m); // geteilter Chart (04.12.2026)
 if(m.fc)return dmFcHtml(m); // geteilte Prognose (05.12.2026 abends, Momentaufnahme)
 if(f&&(f.gone||!f.path))a='<span class="dmgone">'+(f.type==='pdf'?'PDF':'Bild')+' gelöscht (90 Tage ohne Aktivität)</span>';
 else if(f&&f.type==='image')a='<img class="dmimg" src="'+esc(dmUrl(f.path))+'" alt="Bild von '+(m.mine?'dir':esc(CMS.dm&&CMS.dm.user?dmH(CMS.dm.user):''))+'" loading="lazy" tabindex="0" role="button" onclick="bvOpen(this)" onkeydown="bvKey(event,this)">'; // ganzes Bild, Antippen = Vollbild mit Zoom (bvOpen, 07.12.2026)
 else if(f)a='<a class="dmpdf" href="'+esc(dmUrl(f.path))+'" target="_blank" rel="noopener" download="'+esc(f.name||'Datei.pdf')+'">'+DMI.file+'<span>'+esc(f.name||'Datei.pdf')+' · '+dmSize(f.size||0)+'</span></a>';
 return '<div class="dmm '+(m.mine?'me':'you')+'" data-m="'+m.id+'"><div class="dmb'+(f&&f.type==='image'&&!f.gone&&f.path?' pic':'')+'">'+a+(m.body?trEl('span','dmt','dm',m.id,'body',m.body)+(m.mine?'':trBtn('dm',m.id,m.lang)):'')+ // Übersetzen (09.12.2026)
  '<span class="dmtm">'+dmTime(m.at)+'</span></div></div>'}
// Geteilter Chart (04.12.2026, Lenny): Karte mit Vorschau (Labels live, zlSvg), Titel und Prüfstatus; Antippen = Vollbild mit Zoom/Wischen,
// bei fremden Charts „Eigene Zählung erstellen“. Nach dem Löschjob (90 Tage) bleibt nur der Titel.
function dmChartHtml(m){const f=m.file,C={...m.chart,title:String(m.chart.title||'Chart')},k='dm'+m.id,ok=!C.gone&&C.count&&C.count.w&&f&&f.path&&!f.gone;let a;
 if(!ok)a='<span class="dmgone">Chart „'+esc(C.title||'Chart')+'“ gelöscht (90 Tage ohne Aktivität)</span>';
 else{const by=CMS.dm&&CMS.dm.user&&CMS.dm.user.handle||'',src={kind:'dm',id:m.id,title:C.title,by,url:dmUrl(f.path),D:C.count,path:C.path||null};
  ZLD[k]={D:C.count,url:dmUrl(f.path),path:C.path||null,title:C.title,act:m.mine?null:{t:'Eigene Zählung erstellen',k}};if(!m.mine)GLSRC[k]=src;
  a='<span class="zl zlsm dmzl" data-zl="'+k+'" role="button" tabindex="0" aria-label="Chart „'+esc(C.title)+'“ im Vollbild öffnen" onclick="zlOpen(\''+k+'\')" onkeydown="if(event.key===\'Enter\')zlOpen(\''+k+'\')"></span>'+
   '<span class="dmct"><b>'+esc(C.title)+'</b>'+cmChk(C.state||'none')+'</span>'+(m.mine?'':glMineBtn(k,src))+
   '<button class="dmimgb" onclick="event.stopPropagation();tbZlGo(\''+k+'\')">'+tbZlT()+'</button>'} // fertiges PNG mit Labels (23.12.2026, Lenny; Rechtsklick auf die Karte kopiert nichts, sie ist ein SVG)
 return '<div class="dmm '+(m.mine?'me':'you')+'" data-m="'+m.id+'"><div class="dmb dmchart">'+a+(m.body?'<span class="dmt">'+cmTxt(m.body)+'</span>':'')+'<span class="dmtm">'+dmTime(m.at)+'</span></div></div>'}
function dmChatHtml(){const D=CMS.dm||{},u=D.user||{},busy=D.busy;
 let h='<div class="cmdm" role="region" aria-label="Chat'+(D.user?' mit '+dmH(u):'')+'"><div class="dmhead"><button class="cmcx" id="dmback" aria-label="Zurück">'+DMI.back+'</button>'+
  (D.user?dmAv(u)+'<span class="dmht"><b class="cmu">'+dmH(u)+'</b>'+dmRk(u.rank)+'</span>':'<span class="dmht"></span>')+
  '<button class="cmcx" id="dmmenu" aria-label="Optionen" aria-haspopup="menu" aria-expanded="'+!!D.menu+'"'+(D.user?'':' disabled')+'>'+DMI.more+'</button></div>';
 if(D.menu)h+='<div class="dmmenu" role="menu">'+(D.friend?'<button role="menuitem" id="dmunf">Freundschaft beenden</button>':'')+
  '<button role="menuitem" class="dn" id="dmblk">Blockieren</button><button role="menuitem" class="dn" id="dmrep">Chat melden</button></div>';
 h+='<div class="dmlist" id="dmlist"><p class="dmnote">'+DM_NOTE+'</p>'+(D.more?'<button class="cmtx dmolder" id="dmolder">Ältere Nachrichten laden</button>':'')+
  (D.list?D.list.map(dmMsgHtml).join(''):D.err?'':cmLoading)+'</div>';
 h+='<p class="cmerr dmerr" id="dmerr" role="alert"'+(D.err?'':' hidden')+'>'+esc(D.err||'')+'</p>';
 if(D.list&&(!D.friend||D.blocked))h+='<p class="dmoff">'+(D.blocked?'Du hast '+dmH(u)+' blockiert. Aufheben kannst du das unter Freunde → Anfragen.':'Ihr seid nicht mehr befreundet. Nachrichten gehen erst wieder nach einer neuen Freundschaftsanfrage.')+'</p>';
 else h+='<div class="dmbar"><label class="dmtool" for="dmimgf" role="button" tabindex="0" aria-label="Bild senden" title="Bild senden"'+(busy?' aria-disabled="true"':'')+'>'+ICON.image+'</label>'+
  '<label class="dmtool" for="dmpdff" role="button" tabindex="0" aria-label="PDF senden" title="PDF senden (bis 5 MB)"'+(busy?' aria-disabled="true"':'')+'>'+DMI.clip+'</label>'+
  '<input id="dmin" maxlength="2000" placeholder="Nachricht" aria-label="Nachricht" autocomplete="off" value="'+esc(D.draft||'')+'">'+
  '<button class="p dmgo" id="dmgo" aria-label="Senden"'+(busy?' disabled aria-busy="true"':'')+'>'+DMI.send+'</button>'+
  '<input type="file" id="dmimgf" accept="image/png,image/jpeg,image/webp" hidden'+(busy?' disabled':'')+'><input type="file" id="dmpdff" accept="application/pdf,.pdf" hidden'+(busy?' disabled':'')+'></div>'+
  (busy?'<p class="mut dmup" role="status">'+esc(busy)+'</p>':'');
 return h+'</div>'}
function dmBottom(){const l=$('#dmlist');if(l)l.scrollTop=l.scrollHeight}
function dmAppend(m){const D=CMS.dm;if(!D||!D.list||D.list.some(x=>x.id===m.id))return;D.list.push(m);
 const add=()=>{const l=$('#dmlist');if(!l||l.querySelector('[data-m="'+m.id+'"]'))return;const near=m.mine||l.scrollHeight-l.scrollTop-l.clientHeight<120;
  l.insertAdjacentHTML('beforeend',dmMsgHtml(m));if(m.chart)zlFill(l.querySelector('[data-m="'+m.id+'"]'));if(near)dmBottom();rxScan();const im=l.querySelector('[data-m="'+m.id+'"] img');if(im&&near)im.onload=dmBottom};
 if(m.file&&m.file.path&&!dmUrl(m.file.path))dmSign([m]).then(add);else add()}
function dmErr(t){const D=CMS.dm;if(D)D.err=t||'';const e=$('#dmerr');if(e){e.textContent=t||'';e.hidden=!t}}
function dmBusy(t){const D=CMS.dm;if(!D)return;D.busy=t||false;const i=$('#dmin');if(i)D.draft=i.value;const f=i&&document.activeElement===i;cmRender();dmBottom();if(f){const n=$('#dmin');if(n)n.focus()}}
async function dmSend(){const D=CMS.dm,i=$('#dmin');if(!D||!i||D.busy||D.sending)return;const t=i.value.trim();if(!t)return;
 if(t.length>2000)return dmErr('Die Nachricht ist zu lang (höchstens 2000 Zeichen).');
 dmErr('');D.sending=true;i.value='';D.draft='';
 try{dmAppend(await cmRpc('dm_send',{p_chat:D.chat,p_body:t}))}catch(e){const n=$('#dmin');if(n&&!n.value)n.value=t;D.draft=t;dmErr(cmErrText(e,CMS.me))}D.sending=false}
// Anhang: Bild (PNG/JPG/WebP, wird verkleinert) oder PDF (bis 5 MB, beginnt mit %PDF). Hochladen in <Chat>/<ich>/…, dann Nachricht mit Datei.
async function dmFile(f,kind){const D=CMS.dm;if(!f||!D||D.busy)return;dmErr('');
 let blob=f,name=String(f.name||'').replace(/[\\/]/g,'_').slice(0,100),type,ext,ct;
 try{if(kind==='image'){if(!/^image\/(png|jpe?g|webp)$/.test(f.type))return dmErr('Nur Bilder (PNG, JPG, WebP) und PDF-Dateien.');
   dmBusy('Bild wird verkleinert …');blob=(await cmShrink(f,DM_MAXIMG)).blob;type='image';ext='jpg';ct='image/jpeg';name=(name.replace(/\.[a-z0-9]+$/i,'')||'Bild')+'.jpg'}
  else{const pdf=f.type==='application/pdf'||/\.pdf$/i.test(name);if(!pdf)return dmErr('Nur Bilder (PNG, JPG, WebP) und PDF-Dateien.');
   if(f.size>DM_MAXPDF)return dmErr('Die Datei ist größer als 5 MB. Bitte schick eine kleinere PDF-Datei.');
   const head=new Uint8Array(await f.slice(0,5).arrayBuffer());if(String.fromCharCode(...head)!=='%PDF-')return dmErr('Das ist keine gültige PDF-Datei.');
   type='pdf';ext='pdf';ct='application/pdf';if(!/\.pdf$/i.test(name))name+='.pdf'}
 }catch(_){dmBusy(false);return dmErr('Diese Datei ließ sich nicht lesen.')}
 if(blob.size>DM_MAXPDF){dmBusy(false);return dmErr('Die Datei ist größer als 5 MB.')}
 dmBusy(type==='image'?'Bild wird gesendet …':'PDF wird gesendet …');let path=null;
 try{const s=await cmSession(),sb=await cmSb();if(!s)throw new Error('not_signed_in');
  path=D.chat+'/'+s.user.id+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.'+ext;
  const r=await sb.storage.from(DM_BUCKET).upload(path,blob,{contentType:ct,upsert:false});
  if(r.error){const m=String(r.error.message||'');throw new Error(/size|large/i.test(m)?'file_big':/mime|type/i.test(m)?'file_type':/security|policy|row-level/i.test(m)?'upload_denied':m)}
  const m=await cmRpc('dm_send',{p_chat:D.chat,p_body:'',p_file_path:path,p_file_name:name,p_file_type:type,p_file_size:blob.size});path=null;
  DMURL.delete(m.file&&m.file.path);dmBusy(false);dmAppend(m)}
 catch(e){if(path){try{const sb=await cmSb();await sb.storage.from(DM_BUCKET).remove([path])}catch(_){}}dmBusy(false);dmErr(cmErrText(e,CMS.me))}}
async function dmOlder(){const D=CMS.dm;if(!D||!D.list||!D.list.length)return;
 try{const r=await cmRpc('dm_list',{p_chat:D.chat,p_before:D.list[0].id});await dmSign(r.list);D.list=r.list.concat(D.list);D.more=r.list.length>=50;
  const l=$('#dmlist'),h0=l?l.scrollHeight-l.scrollTop:0;cmRender();const n=$('#dmlist');if(n)n.scrollTop=n.scrollHeight-h0}catch(e){dmErr(cmErrText(e,CMS.me))}}
function dmBack(){pushHereOff();CMS.dm=null;dmFriends('chats')}
async function dmUnfriend(){const D=CMS.dm;if(!D||!D.user||!confirm('Freundschaft mit '+dmH(D.user).replace(/&[a-z#0-9]+;/g,'')+' beenden? Ihr könnt euch dann keine Nachrichten mehr schicken.'))return;
 try{await cmRpc('friend_remove',{p_user:D.user.id});toast('Freundschaft beendet');dmBack()}catch(e){D.menu=false;cmRender();dmErr(cmErrText(e,CMS.me))}}
async function dmBlock(){const D=CMS.dm;if(!D||!D.user||!confirm(dmH(D.user).replace(/&[a-z#0-9]+;/g,'')+' blockieren? Ihr könnt euch dann weder Anfragen noch Nachrichten schicken, in beide Richtungen.'))return;
 try{await cmRpc('user_block',{p_user:D.user.id});toast(dmH(D.user)+' blockiert');dmBack()}catch(e){D.menu=false;cmRender();dmErr(cmErrText(e,CMS.me))}}
async function dmReport(){const S=CMS.sheet,D=CMS.dm;if(!S||!S.o.reason||!D)return;const nt=$('#cmnote');
 try{await cmRpc('dm_report',{p_chat:D.chat,p_reason:S.o.reason,p_note:nt?nt.value:null});CMS.sheet=null;D.menu=false;toast('Chat gemeldet. Die Moderation sieht sich die Nachrichten an.');cmRender();dmBottom()}
 catch(e){S.msg=cmErrText(e,CMS.me);cmRender()}}
function dmSheetHtml(S){return '<h2>Chat melden</h2><p class="mut">Die Moderation sieht danach die Nachrichten dieses Chats bis jetzt, sonst nichts.</p>'+
 '<div role="radiogroup" aria-label="Grund">'+CM_REASONS.map(r=>'<button role="radio" aria-checked="'+(S.o.reason===r[0])+'" class="cmreason'+(S.o.reason===r[0]?' on':'')+'" data-r="'+r[0]+'">'+r[1]+'</button>').join('')+'</div>'+
 (S.o.reason==='sonstiges'?'<label class="cmlab" for="cmnote">Was ist los? (optional)</label><input id="cmnote" maxlength="300">':'')+
 '<div class="cmrow"><button onclick="cmSheet()">Abbrechen</button><button class="cmdn p" id="dmrepgo"'+(S.o.reason?'':' disabled')+'>Melden</button></div>'}

// Bedienung (aus cmBind nach jedem Zeichnen)
function dmBind(){const on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#dmhdgo',dmHdSave);const hi=$('#dmhdin');if(hi){hi.oninput=dmHdInput;hi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();dmHdSave()}}}
 const q=$('#dmq');if(q)q.oninput=dmSearch;
 if(!$('#view .cmdm'))return;cmVV();
 on('#dmback',dmBack);on('#dmmenu',()=>{CMS.dm.menu=!CMS.dm.menu;const i=$('#dmin');if(i)CMS.dm.draft=i.value;cmRender();dmBottom();const b=$(CMS.dm.menu?'.dmmenu button':'#dmmenu');if(b)b.focus()});
 on('#dmunf',dmUnfriend);on('#dmblk',dmBlock);on('#dmrep',()=>{CMS.dm.menu=false;cmSheet('dmrep',{})});on('#dmrepgo',dmReport);on('#dmolder',dmOlder);
 on('#dmgo',dmSend);const i=$('#dmin');if(i){i.oninput=()=>{CMS.dm.draft=i.value};i.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();dmSend()}}}
 [['#dmimgf','image'],['#dmpdff','pdf']].forEach(([s,k])=>{const f=$(s);if(f)f.onchange=()=>{const x=f.files&&f.files[0];f.value='';dmFile(x,k)}});
 document.querySelectorAll('.dmtool').forEach(l=>l.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();l.click()}})}
addEventListener('keydown',e=>{if(e.key!=='Escape'||CMS.v!=='dm'||!$('#view .cmdm')||$('#lb'))return;
 if(CMS.sheet){cmSheet();return}if(CMS.dm&&CMS.dm.menu){CMS.dm.menu=false;cmRender();dmBottom();return}dmBack()});

// ---------------------------------------------------------------- Moderation: gemeldete Privatchats (nur diese, nur bis zur Meldung)
function dmAdmHtml(){const A=CMS.admdm;if(!A||!A.length)return '';const RS=Object.fromEntries(CM_REASONS);
 return '<h2 class="cmcmh">Gemeldete Privatchats</h2>'+A.map(x=>{const U=x.users||[],nm=id=>{const u=U.find(v=>v.id===id);return u?dmH(u):'?'};
  return '<div class="card cmad dmad" data-dm="'+x.chat+'"><p class="cmby"><span><b>Privatchat</b> '+U.map(u=>dmH(u)+(u.banned?' <b class="bad">gesperrt</b>':'')).join(' ↔ ')+'</span><span class="mut">'+cmAgo(x.last)+'</span></p>'+
   '<p class="cmwhy">'+Object.entries(x.reasons||{}).map(([k,n])=>'<span class="cmchip">'+esc(RS[k]||k)+' · '+n+'</span>').join('')+'</p>'+
   (x.notes&&x.notes.length?'<p class="mut">„'+x.notes.map(esc).join('“, „')+'“</p>':'')+
   '<p class="mut cmsmall">Gemeldet von '+(x.reporters||[]).map(nm).join(', ')+'. Du siehst die Nachrichten bis zur Meldung.</p>'+
   '<div class="dmadl">'+x.list.map(m=>{const f=m.file;return '<p class="dmadm"><b class="cmu">'+nm(m.sender)+'</b> <span class="mut">'+dmTime(m.at)+'</span><br>'+(m.body?cmTxt(m.body):'')+
    (f?' <span class="dmadf">'+(f.gone||!f.path?(f.type==='pdf'?'PDF':'Bild')+' gelöscht':'<a href="'+esc(dmUrl(f.path))+'" target="_blank" rel="noopener">'+(f.type==='pdf'?'PDF':'Bild')+' öffnen: '+esc(f.name||'')+'</a>')+'</span>':'')+'</p>'}).join('')+'</div>'+
   '<div class="cmacts"><button onclick="dmAdmDone('+x.chat+')">Erledigt</button>'+U.map(u=>'<button class="cmdn" onclick="cmBan(\''+u.id+'\','+!u.banned+')">'+dmH(u)+' '+(u.banned?'entsperren':'sperren')+'</button>').join('')+'</div></div>'}).join('')}
async function dmAdmLoad(){try{CMS.admdm=await cmRpc('admin_dm_reports');await dmSign([].concat(...CMS.admdm.map(x=>x.list)))}catch(_){CMS.admdm=[]}}
async function dmAdmDone(chat){try{await cmRpc('admin_dm_resolve',{p_chat:chat});toast('Erledigt');cmAdmin()}catch(e){CMS.err=cmErrText(e);cmRender()}}
