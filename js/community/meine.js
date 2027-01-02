/* js/community/meine.js – Bereich „Meine Charts & Prognosen“ (05.12.2026 abends, Lenny). Übersicht: docs/community.md, Abschnitt „Private Prognosen“.
   - Reiter „Chart prüfen“ (ownChart) · „Meine Charts“ (charts) · „Prognosen“ (prognosen): mcTabs(k), nur mit CM_ON (Galerie und Prognosen brauchen Supabase).
   - prognosen(): eigene Prognosen (privat und öffentlich) mit Filter offen · ausgewertet · alle (fc_mine), oben die eigene Trefferquote inkl. privater
     (forecast_stats → ka, nur für mich). Je Eintrag Symbol, Richtung, Start, Ziel, Invalidierung (mit Währung), Frist bzw. Restzeit, Status, „privat“/
     „öffentlich“, Notiz, Vorschau des angehängten Charts.
   - fpNew(o): Formular „Neue Prognose“ (gleiche Felder wie im Beitrag, fcFieldsHtml/fcBind mit FCP, dazu Notiz). Standard privat: Anlegen über die Edge
     Function prognosen (create mit private: true, Kurs vom Server). Schalter „Direkt öffentlich teilen“: Chat wählen, dann „Neuer Beitrag“ mit allem
     ausgefüllt (öffentliche Prognose, zählt für die öffentliche Quote). o.chart = Chart aus „Meine Charts“ (nach „Als Prognose speichern“).
   - Später teilen (fpShare): als Beitrag (CMS.form.fcShare → forecast_share_post nach dem Posten; Kasten „Privat erstellt am …, veröffentlicht am …“)
     oder an einen Freund (forecast_share_dm, Karte im Privatchat). Löschen (fc_private_delete): offene zählen als „zurückgezogen“.
   Nicht änderbar nach dem Anlegen. */
const MC_TABS=[['own','Chart prüfen','ownChart()'],['gal','Meine Charts','charts()'],['fc','Prognosen','prognosen()']];
const MC_KICK='<p class="kick">Meine Charts &amp; Prognosen</p>';
function mcTabs(on){if(!CM_ON)return '';
 return '<nav class="ltabs mctabs" aria-label="Meine Charts und Prognosen">'+MC_TABS.map(([k,t,f])=>'<button data-mct="'+k+'"'+(k===on?' class="on" aria-current="page"':'')+' onclick="'+f+'">'+t+'</button>').join('')+'</nav>'}

// ---------------------------------------------------------------- Reiter „Prognosen“
const FPL={f:'open',list:null,st:null,err:'',guest:false,uid:null};
const FPL_F=[['open','Offen'],['done','Ausgewertet'],['all','Alle']];
async function prognosen(){TUTCTX=null;FCP=null;FPL.err='';FPL.list=null;FPL.st=null;FPL.guest=false;fplRender();window.scrollTo(0,0);
 let s=null;try{s=await glAcct()}catch(_){}
 if(!s){FPL.guest=true;return fplRender()}FPL.uid=s.user.id;fplLoad()}
async function fplLoad(){const f=FPL.f;
 try{const [L,st]=await Promise.all([cmRpc('fc_mine',{p_filter:f}),cmRpc('forecast_stats',{p_user:FPL.uid})]);if(FPL.f!==f)return;
  const ims=(L||[]).filter(x=>x.chart&&x.chart.image).map(x=>x.chart.image);if(ims.length)try{await glSign(ims)}catch(_){}
  FPL.list=L||[];FPL.st=st}
 catch(e){FPL.err=cmMissing(e)?'Private Prognosen sind auf dem Server noch nicht eingerichtet.':glErr(e)}
 if($('#view .fplw'))fplRender()}
const fplById=id=>(FPL.list||[]).find(x=>x.id===id);
function fplLeft(fc){const d=Math.ceil((Date.parse(fc.until)-Date.now())/864e5);
 return fc.status==='open'?'bis '+fcDate(fc.until)+' · '+(d<=1?'noch 1 Tag':'noch '+d+' Tage'):'Frist bis '+fcDate(fc.until)}
function fplItem(fc){const st=fc.status||'open',up=fc.dir==='up',c=' '+fcCur(fc.symbol,fc.market),v=x=>fcFmt(x)+c,ch=fc.chart;
 const lab=fc.private?(fc.post?'<span class="fcpl pub">privat · als Beitrag geteilt</span>':'<span class="fcpl">privat</span>'):'<span class="fcpl pub">öffentlich</span>';
 if(ch&&ch.image)ZLD['f'+fc.id]={D:ch.count&&ch.count.w?ch.count:{v:1,w:1,h:1,pts:[]},url:glUrl(ch.image),pathLoad:ch.has_path?()=>cmRpc('chart_get',{p_id:ch.id}).then(g=>g&&g.path):null};
 return '<article class="card fpli" data-fc="'+fc.id+'">'+
  '<div class="fplhd"><span class="fcsym"><b>'+esc(fcShort(fc))+'</b> <span class="fcdir d-'+fc.dir+'">'+(up?'▲ steigt':'▼ fällt')+'</span></span>'+lab+'<span class="fcst s-'+st+'">'+FC_ST[st]+'</span></div>'+
  '<div class="fplbd">'+(ch&&ch.image?'<span class="zl zlsm fplzl" data-zl="f'+fc.id+'" role="button" tabindex="0" aria-label="Chart „'+esc(ch.title)+'“ öffnen" onclick="glOpen('+ch.id+')" onkeydown="if(event.key===\'Enter\'){glOpen('+ch.id+')}"></span>':'')+
   '<dl class="fcdl"><div><dt>Start</dt><dd>'+v(fc.start)+'</dd></div><div><dt>Ziel</dt><dd>'+v(fc.target)+'</dd></div><div><dt>Invalidierung</dt><dd>'+v(fc.inval)+'</dd></div>'+
   '<div><dt>Frist</dt><dd>'+fplLeft(fc)+'</dd></div></dl></div>'+
  (st!=='open'&&fc.resolved_at?'<p class="fcres">'+(fc.resolved_price?t('{0} am {1} bei {2}',tx(FC_ST[st]),fcDate(fc.resolved_at),v(fc.resolved_price)):t('{0} am {1}',tx(FC_ST[st]),fcDate(fc.resolved_at)))+'</p>':'')+
  (fc.note?'<p class="fpnote">'+esc(fc.note)+'</p>':'')+
  '<p class="cmsmall mut">'+t('Erstellt am {0}',fcDate(fc.created_at))+(fc.shared_at?' '+t('· veröffentlicht am {0}',fcDate(fc.shared_at)):'')+'</p>'+
  '<div class="glact">'+(fc.post?'<button onclick="community({post:'+fc.post+'})">Beitrag öffnen</button>':'')+'<button class="fpshare" onclick="fpShare('+fc.id+')">Teilen</button>'+
   (fc.private?'<button class="cmdn fpdel" onclick="fpDel('+fc.id+')" aria-label="Prognose '+esc(fcShort(fc))+' löschen">Löschen</button>':'')+'</div></article>'}
function fplRender(){const v=$('#view');if(!v)return;const L=FPL.list;
 let h='<div class="fplw">'+MC_KICK+mcTabs('fc')+'<div class="fplh"><h1 class="cmh1">Prognosen</h1>'+(FPL.guest?'':'<button class="p" id="fpnew" onclick="fpNew()">+ Neue Prognose</button>')+'</div>';
 if(FPL.guest)h+='<div class="card glguest"><p>Melde dich an, um Prognosen zu speichern.</p><p class="mut cmsmall">Mit einem Konto legst du private Prognosen an. Sie werden automatisch ausgewertet, nur du siehst sie, bis du sie teilst.</p><button class="p" onclick="cmGo(\'login\')">Anmelden</button></div>';
 else if(FPL.err)h+='<p class="cmerr" role="alert">'+esc(FPL.err)+'</p><button onclick="prognosen()">Noch einmal versuchen</button>';
 else{const st=FPL.st;
  h+='<section class="card fplst"><p class="rkh fch">Deine Trefferquote</p><p class="mut cmsmall">Private und öffentliche Prognosen zusammen. Nur du siehst diese Zahlen.</p>'+(st?fcStatsHtml(st.ka||st.k):cmLoading)+'</section>';
  h+='<div class="fplf" role="group" aria-label="Filter">'+FPL_F.map(([k,t])=>'<button data-fpf="'+k+'" aria-pressed="'+(FPL.f===k)+'"'+(FPL.f===k?' class="on"':'')+'>'+t+'</button>').join('')+'</div>';
  if(!L)h+=cmLoading;
  else if(!L.length)h+='<div class="card glempty"><p>'+(FPL.f==='open'?'Keine offenen Prognosen.':FPL.f==='done'?'Noch keine ausgewerteten Prognosen.':'Noch keine Prognosen.')+'</p><p class="mut cmsmall">Tippe auf „Neue Prognose“ oder prüfe einen Chart und tippe auf „Als Prognose speichern“.</p></div>';
  else h+='<div class="fpll">'+L.map(fplItem).join('')+'</div>'}
 v.innerHTML=h+'</div>';zlFill(v);
 v.querySelectorAll('[data-fpf]').forEach(b=>b.onclick=()=>{if(FPL.f===b.dataset.fpf)return;FPL.f=b.dataset.fpf;FPL.list=null;fplRender();fplLoad()})}

// ---------------------------------------------------------------- Formular „Neue Prognose“
// o = {chart: {id, title}, back: Funktion (Abbrechen)}
async function fpNew(o){o=o||{};let s=null;try{s=await glAcct()}catch(_){}
 if(!s)return glLogin('Melde dich an, um Prognosen zu speichern.');
 const F=fcNew();F.on=true;FCP={F,err:'',note:'',share:false,ch:null,chart:o.chart||null,back:o.back||prognosen,busy:false};fpRender();window.scrollTo(0,0)}
const fpCh=F=>F.sym&&F.sym.market==='crypto'?'all-crypto':'all-aktien';
function fpRender(){const v=$('#view');if(!v||!FCP)return;const P=FCP,F=P.F,ch=P.ch||fpCh(F);
 const a=document.activeElement,fid=a&&a.id&&v.contains(a)?a.id:null,sel=fid&&a.setSelectionRange?[a.selectionStart,a.selectionEnd]:null;
 let h='<div class="fpw">'+MC_KICK+'<div class="fplh"><h1 class="cmh1">Neue Prognose</h1></div>'+
  (P.chart?'<p class="fpchart">'+ICON.image+'<span>Chart: <b>'+esc(P.chart.title)+'</b></span></p>':'')+
  '<div class="fcsec on">'+fcFieldsHtml(F)+'</div>'+
  '<label class="cmlab" for="fpnote">Notiz <span class="mut">'+(P.share?'(optional, wird zum Text deines Beitrags)':'(optional, nur für dich)')+'</span></label><textarea id="fpnote" maxlength="500" rows="2" placeholder="Warum erwartest du das? z. B. Welle 4 abgeschlossen">'+esc(P.note)+'</textarea>'+
  '<button class="pssw fcsw fpsw" id="fpshr" role="switch" aria-checked="'+P.share+'"><span><b>Direkt öffentlich teilen</b><span class="mut cmsmall">'+(P.share?'Du postest sie als Beitrag. Sie zählt dann für deine öffentliche Trefferquote.':'Aus: Nur du siehst sie. Sie wird trotzdem automatisch ausgewertet.')+'</span></span><i aria-hidden="true"></i></button>'+
  (P.share?'<div class="fpchs" role="radiogroup" aria-label="Chat">'+[['all-aktien','# Aktien'],['all-crypto','# Crypto']].map(([k,t])=>'<button role="radio" data-fpch="'+k+'" aria-checked="'+(ch===k)+'"'+(ch===k?' class="on"':'')+'>'+t+'</button>').join('')+'</div>':'')+
  (P.err?'<p class="cmerr" role="alert">'+esc(P.err)+'</p>':'')+
  '<div class="cmrow fpbtns"><button id="fpcancel">Abbrechen</button><button class="p" id="fpgo"'+(P.busy?' disabled':'')+'>'+(P.busy?'Wird gespeichert …':P.share?'Weiter zum Beitrag':'Privat speichern')+'</button></div>'+
  '<p class="mut cmsmall">Nach dem Speichern lässt sich die Prognose nicht mehr ändern, nur löschen. Meinung, keine Anlageberatung.</p></div>';
 v.innerHTML=h;fcBind();
 const n=$('#fpnote');n.oninput=()=>{P.note=n.value};
 $('#fpshr').onclick=()=>{P.share=!P.share;P.err='';fpRender()};
 v.querySelectorAll('[data-fpch]').forEach(b=>b.onclick=()=>{P.ch=b.dataset.fpch;fpRender()});
 $('#fpcancel').onclick=()=>{const b=P.back;FCP=null;b()};$('#fpgo').onclick=fpSave;
 if(fid){const e=document.getElementById(fid);if(e){e.focus();if(sel&&e.setSelectionRange)try{e.setSelectionRange(sel[0],sel[1])}catch(_){}}}}
async function fpSave(){const P=FCP;if(!P||P.busy)return;const F=P.F,x=fcCheckF(F);
 if(x){P.err=x;fpRender();const e=$('#view .cmerr');if(e)e.scrollIntoView({block:'nearest'});return}
 if(P.share)return fpPublic();
 P.busy=true;P.err='';fpRender();
 try{const r=await fcInvoke({action:'create',private:true,note:P.note.trim(),chart:P.chart?P.chart.id:null,
   fc:{symbol:F.sym.symbol,market:F.sym.market,name:F.sym.name||'',dir:F.dir,target:fcNum(F.target),inval:fcNum(F.inval),horizon:F.h}});
  if(r&&r.error)throw new Error(r.error);FCP=null;FPL.f='open';toast('Prognose privat gespeichert');prognosen()}
 catch(e){P.busy=false;P.err=fcErr(e)||glErr(e);fpRender()}}
// „Direkt öffentlich teilen“: „Neuer Beitrag“ mit Prognose, Chat, Titel und Notiz als Text (mit Chart als Zählung)
async function fpPublic(){const P=FCP,F=P.F,ch=P.ch||fpCh(F),title=t(F.dir==='up'?'Prognose {0} ▲ steigt':'Prognose {0} ▼ fällt',fcShort({symbol:F.sym.symbol,market:F.sym.market})).slice(0,80);
 const fc=Object.assign({},F,{on:true,show:false,tch:{}});
 try{if(P.chart){P.busy=true;fpRender();const g=await cmRpc('chart_get',{p_id:P.chart.id});await glSign([g.image]);const blob=await glBlob(glUrl(g.image));
   cmShareCount(blob,{state:g.check_state},{raw:blob,data:g.count,path:g.path||null})}
  else{cmDraftDrop();CMS.form={kind:'text',title:'',body:'',name:'',ch};CMS.img=null;CMS.chpick=false;community('create')}
  Object.assign(CMS.form,{ch,title,body:P.note.trim(),fc});FCP=null;cmRender();window.scrollTo(0,0)}
 catch(e){P.busy=false;P.err=glErr(e);fpRender()}}

// ---------------------------------------------------------------- Später teilen, löschen
function fpShare(id){const fc=fplById(id);if(!fc)return;
 const canPost=fc.private&&!fc.post;
 const el=glSheet('fcshare',{id},'<h2>Prognose teilen</h2>'+
  (canPost?'<button class="p" id="fpcm">Als Community-Beitrag</button><p class="mut cmsmall">Im Beitrag steht „Privat erstellt am '+fcDate(fc.created_at)+', veröffentlicht am …“ und der Status beim Veröffentlichen. Für deine öffentliche Trefferquote zählt sie nicht.</p>':
   fc.post?'<p class="mut cmsmall">'+(fc.private?'Schon als Beitrag geteilt.':'Öffentlich erstellt, sie steht schon in ihrem Beitrag.')+' <button class="cmtx" onclick="glSheetClose();community({post:'+fc.post+'})">Beitrag öffnen</button></p>':'')+
  '<h3 class="glsh3">An einen Freund</h3><div id="fpfr">'+cmLoading+'</div><p class="cmerr glerr" role="alert" hidden></p><button class="cmtx" onclick="glSheetClose()">Schließen</button>');
 const b=el.querySelector('#fpcm');if(b)b.onclick=()=>fpToPost(fc);
 cmRpc('friends_overview').then(O=>{const f=el.querySelector('#fpfr');if(!f||!GLSH||GLSH.el!==el)return;
  f.innerHTML=O.chats.length?O.chats.map(u=>'<button class="dmrow glfr" data-chat="'+u.chat+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b></span></span><span class="glsend">Senden</span></button>').join(''):
   '<p class="mut cmsmall">Noch keine Freunde. Freunde findest du in der Community über ihren @Namen.</p>';
  f.querySelectorAll('[data-chat]').forEach(x=>x.onclick=()=>fpToFriend(fc,+x.dataset.chat,x.querySelector('b').textContent))},
  e=>{const f=el.querySelector('#fpfr');if(f)f.innerHTML='<p class="mut">'+esc(glErr(e))+'</p>'})}
async function fpToFriend(fc,chat,who){const bs=GLSH?[...GLSH.el.querySelectorAll('button')]:[];bs.forEach(b=>b.disabled=true);glSheetErr('');
 try{await cmRpc('forecast_share_dm',{p_id:fc.id,p_chat:chat});glSheetClose();toast('An '+who+' gesendet')}
 catch(e){bs.forEach(b=>b.disabled=false);glSheetErr(/not_friends|blocked/.test(String(e&&e.message))?'Ihr seid nicht (mehr) befreundet.':glErr(e))}}
async function fpToPost(fc){const title=t(fc.dir==='up'?'Prognose {0} ▲ steigt':'Prognose {0} ▼ fällt',fcShort(fc)).slice(0,80),c=' '+fcCur(fc.symbol,fc.market),
  // die Notiz ist „nur für dich“ und kommt nie von selbst in den Beitrag (02.01.2027, Lenny, Großtest)
  body=t('Meine Prognose für {0}: {1} auf {2}{3}, Invalidierung {4}{5}, Frist bis {6}.',fcShort(fc),tx(fc.dir==='up'?'steigt':'fällt'),fcFmt(fc.target),c,fcFmt(fc.inval),c,fcDate(fc.until)),
  ch=fc.market==='crypto'?'all-crypto':'all-aktien',snap=Object.assign({},fc,{shared_at:new Date().toISOString(),shared_status:fc.status});
 try{if(fc.chart&&fc.chart.image){const g=await cmRpc('chart_get',{p_id:fc.chart.id});await glSign([g.image]);const blob=await glBlob(glUrl(g.image));glSheetClose();
   cmShareCount(blob,{state:g.check_state},{raw:blob,data:g.count,path:g.path||null})}
  else{glSheetClose();cmDraftDrop();CMS.form={kind:'text',title:'',body:'',name:'',ch};CMS.img=null;CMS.chpick=false;community('create')}
  Object.assign(CMS.form,{ch,title,body,fcShare:snap});cmRender();window.scrollTo(0,0)}
 catch(e){glSheetErr(glErr(e))}}
async function fpDel(id){const fc=fplById(id);if(!fc)return;
 if(!confirm('Prognose '+fcShort(fc)+' löschen?'+(fc.status==='open'?' Sie ist noch offen und zählt dann als „zurückgezogen“.':' Ihr Ergebnis bleibt in deiner Trefferquote.')+' Das lässt sich nicht rückgängig machen.'))return;
 try{await cmRpc('fc_private_delete',{p_id:id});toast('Prognose gelöscht');fplLoad()}catch(e){toast(glErr(e))}}

// ---------------------------------------------------------------- „Als Prognose speichern“ nach dem Prüfen (Eigenen Chart prüfen)
// Der Chart kommt still in „Meine Charts“ (falls noch nicht dort), dann das Formular mit angehängtem Chart; Abbrechen öffnet den Chart wieder.
async function mcFcFromCheck(IMG,D){let s=null;try{s=await glAcct()}catch(_){}
 if(!s)return glLogin('Melde dich an, um Prognosen zu speichern.');
 const st=D.res?D.res.state:null,path=glPathOut(IMG);let p=null;toast('Chart wird gespeichert …');
 try{let id=IMG.gal&&IMG.gal.id,title=IMG.gal&&IMG.gal.title;
  if(id)await cmRpc('chart_save',{p_id:id,p_title:'',p_image:null,p_count:D,p_path:path,p_state:st});
  else{title=glTitle(D);p=await glUpload(await new Promise((res,rej)=>IMG.cv.toBlob(x=>x?res(x):rej(new Error('bild')),'image/jpeg',.85)),s);
   const r=await cmRpc('chart_save',{p_id:null,p_title:title,p_image:p,p_count:D,p_path:path,p_state:st});p=null;id=r.id;IMG.gal={id,title,counter:null};GLS.list=null}
  fpNew({chart:{id,title},back:()=>glOpen(id)})}
 catch(e){if(p)glUnload(p);toast(glErr(e))}}

// ---------------------------------------------------------------- Karte im Privatchat (Momentaufnahme beim Teilen, ohne Notiz)
function dmFcHtml(m){return '<div class="dmm '+(m.mine?'me':'you')+' dmfc" data-m="'+m.id+'"><div class="dmb dmfcb">'+fcBox(m.fc)+'<span class="dmtm">'+dmTime(m.at)+'</span></div></div>'}

// ---------------------------------------------------------------- Konto: „Trefferquote inkl. privater Prognosen im Profil zeigen“
// Standard aus. Aus jederzeit, wieder an erst 30 Tage nach dem Ausschalten (fc_priv_set, Hinweis mit Datum). Die reine öffentliche Quote bleibt getrennt.
async function mcPrivFill(o){const el=o.querySelector('#rkfcp'),a=rkAcct();if(!el||!a||!a.id)return;
 let P=null;try{const s=await cmRpc('forecast_stats',{p_user:a.id});P=s&&s.priv}catch(e){if(cmMissing(e)){el.remove();return}}
 if(!P){el.remove();return}mcPrivDraw(el,P)}
function mcPrivDraw(el,P,err){const again=P.again_at&&new Date(P.again_at)>new Date()?new Date(P.again_at):null,dt=again?again.toLocaleDateString(LOC,{day:'numeric',month:'long',year:'numeric'}):'';
 const lock=!P.on&&!!again;
 el.innerHTML='<button class="pssw fcsw" id="rkfcpsw" role="switch" aria-checked="'+!!P.on+'"'+(lock?' disabled aria-disabled="true"':'')+'><span><b>Trefferquote inkl. privater Prognosen im Profil zeigen</b>'+
  '<span class="rksm mut">'+(P.on?'Andere sehen in deinem Profil zusätzlich „Inklusive privater Prognosen“, nur Zahlen. Ausschalten geht jederzeit.':lock?'Wieder einschaltbar ab '+dt+' (30 Tage nach dem Ausschalten).':'Aus: Im Profil steht nur die Quote der öffentlich erstellten Prognosen.')+'</span>'+
  (err?'<span class="rksm cmerr">'+esc(err)+'</span>':'')+'</span><i aria-hidden="true"></i></button>';
 const b=el.querySelector('#rkfcpsw');b.onclick=async()=>{if(b.disabled)return;
  if(P.on&&!confirm('Ausschalten? Wieder einschalten geht erst in 30 Tagen.'))return;b.disabled=true;
  try{const r=await cmRpc('fc_priv_set',{p_on:!P.on});mcPrivDraw(el,r)}catch(e){mcPrivDraw(el,P,fcErr(e)||glErr(e))}}}
