/* js/community/galerie.js – Chart-Galerie „Meine Charts“, Teilen und eigene Zählungen (04.12.2026, Lenny). Übersicht: docs/community.md,
   Abschnitt „Chart-Galerie“. Nur Konten. Gespeichert wird in Supabase: Bild ohne Labels (verkleinert, privater Bucket „charts“), Zählung als Daten
   (ocData), erkannter Verlauf samt Kerzen (glPathOut, damit beim Öffnen keine neue Bilderkennung nötig ist), Prüfstatus, Titel, Datum.
   - charts(): Galerie mit Kacheln (Vorschau live mit zlSvg), Öffnen (glOpen → progn mit IMG.gal), Umbenennen, Teilen, Löschen; höchstens GL_MAX.
   - glSave(): Knopf „Speichern“ in „Eigenen Chart prüfen“ (neu oder den geöffneten Chart aktualisieren; bei einer Gegenzählung zusätzlich an
     den Beitrag hängen, counter_set).
   - Teilen ist immer eine Kopie: an Freunde als Nachricht mit Karte (dm_send mit p_chart, Bild im Bucket dm, 90-Tage-Regel), als Beitrag über
     „Neuer Beitrag“ (cmShareCount mit Verlauf).
   - glMine(src): „Eigene Zählung erstellen“ bzw. „Gegenzählung posten“ bei fremden Charts: Kopie in der eigenen Galerie (gleiches Bild, leere
     Zählung, Vorlage = fremde Zählung, Titel „<Original> · meine Zählung“), öffnet sie direkt in „Eigenen Chart prüfen“.
   Blätter (Titel, Teilen, Anmelden) liegen über der Seite (glSheet), damit die laufende Zählung unverändert bleibt. */
const GL_MAX=50,GL_WARN=45,GL_BUCKET='charts',GL_MAXIMG=380*1024;
const GLS={list:null,err:'',busy:false,url:new Map()}; // Zustand der Galerie; url: signierte Links je Bildpfad {u, t}
let GLSH=null; // offenes Blatt {el, t, o}

// ---- Verlauf und Kerzen als Daten (Int16/Uint8 als base64, Kerzen als Zahlenreihen)
const glB64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const glUnB64=(s,T)=>{const b=atob(s||''),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function glPathOut(I){if(!I||!I.path)return null;const P=I.path,man=P.man.some(v=>v);
 return{v:1,w:I.w,hi:glB64(P.hi),lo:glB64(P.lo),man:man?glB64(P.man):null,ahi:man&&I.auto?glB64(I.auto.hi):null,alo:man&&I.auto?glB64(I.auto.lo):null,
  cdl:I.cdl?I.cdl.map(k=>[k.a,k.b,k.xc,k.hi,k.lo,k.o,k.c,k.up?1:0]):null,cw:I.cw||null,uns:I.uns||[],q:I.q||null,kz:I.kz&&I.kz.ok?{ok:true}:null}}
function glPathIn(I,d){try{if(!d||!d.hi||d.w!==I.w)return false;const hi=glUnB64(d.hi,Int16Array),lo=glUnB64(d.lo,Int16Array);if(hi.length!==I.w||lo.length!==I.w)return false;
  I.path={hi,lo,man:d.man?glUnB64(d.man,Uint8Array):new Uint8Array(I.w)};I.auto={hi:d.ahi?glUnB64(d.ahi,Int16Array):hi.slice(),lo:d.alo?glUnB64(d.alo,Int16Array):lo.slice()};
  I.cdl=d.cdl?d.cdl.map(a=>({a:a[0],b:a[1],xc:a[2],hi:a[3],lo:a[4],o:a[5],c:a[6],up:!!a[7]})):null;I.cw=d.cw||null;I.uns=d.uns||[];I.q=d.q||null;I.kz=d.kz||null;I.ip=null;return true}
 catch(_){return false}}
// Bild (Blob) → IMG wie nach dem Zuschneiden, in der Größe der Zählung (w × h); das gespeicherte Bild ist verkleinert und wird hochgerechnet
async function glImg(blob,w,h){let bm;try{bm=await createImageBitmap(blob)}catch(_){bm=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('bild'));im.src=URL.createObjectURL(blob)})}
 w=w||bm.width;h=h||bm.height;const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(bm,0,0,w,h);
 let fade=.25;try{const v=localStorage.getItem('waveChecker.ocFade');if(v!==null)fade=+v/100}catch(_){}
 return{cv,data:g.getImageData(0,0,w,h).data,w,h,url:URL.createObjectURL(blob),fade,crop:{x:0,y:0,f:1}}}

// ---- Verbindung
const glAcct=async()=>{const s=await cmSession();return s&&s.user&&!s.user.is_anonymous?s:null};
async function glSign(paths){const P=[...new Set(paths.filter(p=>p&&!(GLS.url.has(p)&&GLS.url.get(p).t>Date.now()+6e4)))];if(!P.length)return;
 try{const sb=await cmSb(),r=await sb.storage.from(GL_BUCKET).createSignedUrls(P,3600);(r.data||[]).forEach(x=>{if(x&&x.signedUrl)GLS.url.set(x.path,{u:x.signedUrl,t:Date.now()+3600e3})})}catch(_){}}
const glUrl=p=>p&&GLS.url.has(p)?GLS.url.get(p).u:'';
async function glBlob(u){const r=await fetch(u);if(!r.ok)throw new Error('network');return r.blob()}
// Bild in den eigenen Ordner hochladen (höchstens 380 KB als JPEG; größere werden verkleinert)
async function glUpload(blob,s){if(blob.size>GL_MAXIMG||blob.type!=='image/jpeg')blob=(await cmShrink(blob,GL_MAXIMG)).blob;const sb=await cmSb(),p=s.user.id+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg';
 const r=await sb.storage.from(GL_BUCKET).upload(p,blob,{contentType:'image/jpeg',upsert:false});
 if(r.error){const m=String(r.error.message||'');throw new Error(/security|policy|row-level/i.test(m)?'upload_denied':m||'network')}return p}
async function glUnload(p){if(!p)return;try{const sb=await cmSb();await sb.storage.from(GL_BUCKET).remove([p])}catch(_){}}
function glErr(e){const m=String(e&&e.message||e||'');
 return /limit_charts/.test(m)?'Lösche alte Charts, um neue zu speichern.':/need_account|not_signed_in/.test(m)?'Melde dich an, um Charts zu speichern.':
  /need_points/.test(m)?'Setz zuerst mindestens einen Punkt.':/no_chart/.test(m)?'Diesen Chart gibt es nicht mehr.':/upload_denied/.test(m)?'Das Bild ließ sich nicht speichern (höchstens 50 Charts).':
  cmMissing(e)?'Diese Funktion ist auf dem Server noch nicht eingerichtet.':cmErrText(e)}

// ---- Blatt über der Seite (gleiche Gestaltung wie die Blätter der Community)
function glSheet(t,o,html){glSheetClose();if(!t)return;const ts=$('#toast');if(ts)ts.className=''; // Meldung unten würde die Knöpfe des Blatts verdecken (Handy)
 const el=document.createElement('div');el.className='cmsheet glsheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML='<div class="cmsh-in">'+html+'</div>';el.onclick=e=>{if(e.target===el)glSheetClose()};document.body.appendChild(el);GLSH={el,t,o:o||{}};
 const k=e=>{if(e.key==='Escape'&&GLSH&&GLSH.el===el){e.stopPropagation();glSheetClose()}};GLSH.k=k;addEventListener('keydown',k,true);
 const f=el.querySelector('input,button.p,button');if(f)f.focus();return el}
function glSheetClose(){if(!GLSH)return;removeEventListener('keydown',GLSH.k,true);GLSH.el.remove();GLSH=null}
const glSheetErr=t=>{const e=GLSH&&GLSH.el.querySelector('.glerr');if(e){e.textContent=t||'';e.hidden=!t}};
function glLogin(why){glSheet('login',{},'<h2>Anmelden</h2><p>'+esc(why||'Melde dich an, um Charts zu speichern.')+'</p><p class="mut cmsmall">Mit einem Konto speicherst du bis zu '+GL_MAX+' Charts in „Meine Charts“ und kannst sie an Freunde schicken. Kein Passwort nötig.</p>'+
 '<div class="cmrow"><button onclick="glSheetClose()">Später</button><button class="p" onclick="glSheetClose();cmGo(\'login\')">Anmelden</button></div>')}

// ---------------------------------------------------------------- Galerie
const glDate=ts=>ts?new Date(ts).toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'}):'';
const glChip=s=>cmChk(s||'none');
async function charts(){TUTCTX=null;GLS.err='';GLS.list=null;glRender();window.scrollTo(0,0);
 let s=null;try{s=await glAcct()}catch(_){}
 if(!s){GLS.guest=true;return glRender()}GLS.guest=false;
 try{const r=await cmRpc('chart_list');await glSign(r.list.map(c=>c.image));GLS.list=r.list;GLS.max=r.max||GL_MAX}catch(e){GLS.err=glErr(e)}
 if($('#view .glw'))glRender()}
function glRender(){const v=$('#view');if(!v)return;const L=GLS.list,n=L?L.length:0,mx=GLS.max||GL_MAX;
 let h='<div class="glw">'+MC_KICK+mcTabs('gal')+'<h1 class="cmh1">Meine Charts</h1>';
 if(GLS.guest)h+='<div class="card glguest"><p>Melde dich an, um Charts zu speichern.</p><p class="mut cmsmall">Mit einem Konto speicherst du geprüfte Charts samt Zählung, öffnest sie später wieder und schickst sie an Freunde.</p><button class="p" onclick="cmGo(\'login\')">Anmelden</button></div>';
 else if(GLS.err)h+='<p class="cmerr" role="alert">'+esc(GLS.err)+'</p><button onclick="charts()">Noch einmal versuchen</button>';
 else if(!L)h+=cmLoading;
 else{h+='<p class="mut glcount" id="glcount">'+n+' von '+mx+' gespeichert</p>'+
   (n>=mx?'<p class="cmerr gllim" role="status">Lösche alte Charts, um neue zu speichern.</p>':n>=GL_WARN?'<p class="ocwarn gllim" role="status">'+ICON.warn+'<span>Noch '+(mx-n)+(mx-n===1?' Platz':' Plätze')+' frei. Bei '+mx+' Charts musst du alte löschen, um neue zu speichern.</span></p>':'');
  if(!n)h+='<div class="card glempty"><p>Noch keine Charts gespeichert.</p><p class="mut cmsmall">Lade in „Eigenen Chart prüfen“ ein Bild hoch, zähle es und tippe auf „Speichern“.</p><button class="p" onclick="ownChart()">Chart hochladen</button></div>';
  else h+='<div class="glgrid">'+L.map(c=>{ZLD['g'+c.id]={D:c.count&&c.count.w?c.count:{v:1,w:1,h:1,pts:[]},url:glUrl(c.image),pathLoad:c.has_path?()=>cmRpc('chart_get',{p_id:c.id}).then(g=>g&&g.path):null};
   return '<article class="card glt" data-g="'+c.id+'"><span class="zl zlsm glzl" data-zl="g'+c.id+'" role="button" tabindex="0" aria-label="'+esc(c.title)+' öffnen" onclick="glOpen('+c.id+')" onkeydown="if(event.key===\'Enter\'){glOpen('+c.id+')}"></span>'+
    '<div class="glti"><b class="gltt">'+esc(c.title)+'</b><span class="mut">'+glDate(c.updated_at)+(c.counter_post?' · Gegenzählung':c.tmpl_by?' · nach @'+esc(c.tmpl_by):'')+'</span>'+glChip(c.check_state)+'</div>'+
    '<div class="glact"><button class="p" onclick="glOpen('+c.id+')">Öffnen</button><button onclick="glShare('+c.id+')">Teilen</button><button onclick="glRen('+c.id+')">Umbenennen</button><button class="cmdn gldel" onclick="glDel('+c.id+')" aria-label="'+esc(c.title)+' löschen">Löschen</button></div></article>'}).join('')+'</div>'}
 v.innerHTML=h+'</div>';zlFill(v)}
const glById=id=>(GLS.list||[]).find(c=>c.id===id);

// Öffnen und weiterbearbeiten: Bild laden, Verlauf übernehmen (sonst neu erkennen), Zählung wiederherstellen
async function glOpen(id){if(GLS.busy)return;GLS.busy=true;toast('Chart wird geöffnet …');
 try{const c=await cmRpc('chart_get',{p_id:id});await glSign([c.image]);const u=glUrl(c.image);if(!u)throw new Error('network');
  const D=c.count&&c.count.w?c.count:null,IMG=await glImg(await glBlob(u),D?D.w:0,D?D.h:0);if(!glPathIn(IMG,c.path))ocPath(IMG);
  IMG.gal={id:c.id,title:c.title,counter:c.counter_post||null,origin:c.origin_title||null};
  IMG.tmpl=c.tmpl&&c.tmpl.pts&&c.tmpl.pts.length?{D:c.tmpl,by:c.tmpl_by||'',on:false}:null;
  GLS.busy=false;progn({img:IMG,count:D&&D.pts&&D.pts.length?D:null},'schwer')}
 catch(e){GLS.busy=false;toast(glErr(e))}}

function glRen(id){const c=glById(id);if(!c)return;
 const el=glSheet('ren',{id},'<h2>Umbenennen</h2><label class="cmlab" for="glname">Titel</label><input id="glname" maxlength="80" value="'+esc(c.title)+'"><p class="cmerr glerr" role="alert" hidden></p>'+
  '<div class="cmrow"><button onclick="glSheetClose()">Abbrechen</button><button class="p" id="glrengo">Speichern</button></div>');
 const go=async()=>{const t=$('#glname').value.trim();if(!t)return glSheetErr('Gib einen Titel ein.');
  try{await cmRpc('chart_rename',{p_id:id,p_title:t});c.title=t;glSheetClose();glRender();toast('Umbenannt')}catch(e){glSheetErr(glErr(e))}};
 $('#glrengo').onclick=go;$('#glname').onkeydown=e=>{if(e.key==='Enter')go()};const i=$('#glname');i.select()}
async function glDel(id){const c=glById(id);if(!c||!confirm('„'+c.title+'“ wirklich löschen? Das lässt sich nicht rückgängig machen. Bereits geteilte Kopien bleiben.'))return;
 try{const p=await cmRpc('chart_delete',{p_id:id});await glUnload(p);GLS.list=GLS.list.filter(x=>x.id!==id);glRender();toast('Chart gelöscht')}catch(e){toast(glErr(e))}}

// ---------------------------------------------------------------- Speichern (aus „Eigenen Chart prüfen“)
// Titelvorschlag: Muster der größten Zählung (Wellengröße 1) und Datum, sonst „Chart vom …“. Seit 20.12.2026 (Lenny: „Impuls · 19. Dez.“, obwohl oben ein
// Double Zigzag gezählt war): vorher die erste Zeile mit „als“, das konnte eine kleinere Zählung sein. Jetzt Feld m der größten Zeile bzw. die Zählweise der größten Zählung.
function glTitle(D){const d=new Date().toLocaleDateString(LOC,{day:'numeric',month:'short'}),rows=D&&D.res&&D.res.rows||[];let m=rows[0]&&rows[0].m;
 if(!m&&D&&D.pts&&D.pts.length){const lv=c=>(D.lev||{})[c]||1,q=D.pts.slice().sort((a,b)=>lv(a[1])-lv(b[1])||a[4]-b[4])[0];if(q&&PGZL[q[2]])m=PAT[PGZL[q[2]]].title}
 if(!m){const r=rows.find(x=>/ als /.test(x.t||''));if(r)m=r.t.split(' als ').pop()}
 return m?(tx(m)+' · '+d).slice(0,80):t('Chart vom {0}',d)}
async function glSave(IMG,D,ask){let s=null;try{s=await glAcct()}catch(_){}
 if(!s)return glLogin('Melde dich an, um Charts zu speichern.');
 if(!D.pts.length)return toast('Setz zuerst mindestens einen Punkt.');
 const st=D.res?D.res.state:null,path=glPathOut(IMG),G=IMG.gal;
 // schon in der Galerie: Zählung, Verlauf und Prüfstatus ersetzen (Gegenzählung: danach an den Beitrag hängen)
 if(G&&G.id&&!ask){try{await cmRpc('chart_save',{p_id:G.id,p_title:'',p_image:null,p_count:D,p_path:path,p_state:st});
   if(G.counter)return D.res?glCounter(G):toast('Gespeichert. Prüf deine Zählung, dann kannst du sie als Gegenzählung posten.');toast('Gespeichert in „Meine Charts“')}catch(e){toast(glErr(e))}return}
 glSheet('save',{},'<h2>In „Meine Charts“ speichern</h2><label class="cmlab" for="glname">Titel</label><input id="glname" maxlength="80" value="'+esc(G&&G.title||glTitle(D))+'">'+
  '<p class="mut cmsmall">Gespeichert werden das Bild ohne Labels, deine Zählung und '+(st?'das Prüfergebnis':'der Stand (noch nicht geprüft)')+'. Nur du siehst den Chart, bis du ihn teilst.</p><p class="cmerr glerr" role="alert" hidden></p>'+
  '<div class="cmrow"><button onclick="glSheetClose()">Abbrechen</button><button class="p" id="glsavego">Speichern</button></div>');
 const go=async()=>{const b=$('#glsavego'),t=$('#glname').value.trim();if(!t)return glSheetErr('Gib einen Titel ein.');if(b.disabled)return;b.disabled=true;glSheetErr('');let p=null;
  try{p=await glUpload(await new Promise((res,rej)=>IMG.cv.toBlob(x=>x?res(x):rej(new Error('bild')),'image/jpeg',.85)),s);
   const r=await cmRpc('chart_save',{p_id:null,p_title:t,p_image:p,p_count:D,p_path:path,p_state:st});p=null;
   IMG.gal={id:r.id,title:t,counter:null};glSheetClose();const onw=$('#ocnew');if(onw)onw.hidden=true;GLS.list=null; // gespeichert: kein „Neues Bild“ mehr (20.12.2026)
   toast(r.n>=GL_MAX?'Gespeichert. „Meine Charts“ ist jetzt voll ('+GL_MAX+').':r.n>=GL_WARN?'Gespeichert. Noch '+(GL_MAX-r.n)+' Plätze frei.':'Gespeichert in „Meine Charts“')}
  catch(e){if(p)glUnload(p);b.disabled=false;glSheetErr(glErr(e))}};
 $('#glsavego').onclick=go;$('#glname').onkeydown=e=>{if(e.key==='Enter')go()}}
// Gegenzählung an den Beitrag hängen und den Beitrag mit ihrem Reiter öffnen
async function glCounter(G){try{await cmRpc('counter_set',{p_post:G.counter,p_chart:G.id});toast('Gegenzählung gepostet');CMS.ptab='me';CMS.p=null;community({post:G.counter})}
 catch(e){toast(/not_allowed|need_rank|need_account/.test(String(e&&e.message))?'In diesem Chat darfst du keine Gegenzählung posten.':glErr(e))}}

// ---------------------------------------------------------------- Teilen (Kopie)
// „Als Bild“ (23.12.2026, Lenny): dieselben Wege wie nach dem Prüfen (js/ui/bild-teilen.js), ohne den Chart zu öffnen und neu zu prüfen. PC: Bild kopieren ·
// Text kopieren · Bild herunterladen, Handy: System-Teilen mit Bild · Bild herunterladen. Ohne Punkte gibt es keinen Text.
const glJob=id=>tbJob(async()=>{const g=await cmRpc('chart_get',{p_id:id});await glSign([g.image]);return{D:g.count,blob:await glBlob(glUrl(g.image)),path:g.path||null}});
async function glShare(id){const c=glById(id);if(!c)return;let O=null;const job=glJob(id),pt=c.count&&c.count.pts&&c.count.pts.length,
 BT=(ocSys()?[['glimg','Bild teilen',tbShare]]:[['glimg','Bild kopieren',tbCopy],pt&&['gltxt','Text kopieren',tbText]]).concat([['gldl','Bild herunterladen',tbSave]]).filter(Boolean);
 const el=glSheet('share',{id},'<h2>Teilen</h2><p class="mut cmsmall">Geteilt wird eine Kopie: Spätere Änderungen in „Meine Charts“ ändern sie nicht.</p>'+
  '<button class="p glcm" id="glcm"'+(c.check_state?'':' disabled')+'>Als Community-Beitrag</button>'+(c.check_state?'':'<p class="mut cmsmall">Für einen Beitrag prüfe den Chart zuerst.</p>')+
  '<h3 class="glsh3">Als Bild</h3><div class="glimgs">'+BT.map(x=>'<button id="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>'+
  '<h3 class="glsh3">An einen Freund</h3><div id="glfr">'+cmLoading+'</div><p class="cmerr glerr" role="alert" hidden></p><button class="cmtx" onclick="glSheetClose()">Schließen</button>');
 $('#glcm').onclick=()=>glToPost(c);
 BT.forEach(x=>{$('#'+x[0]).onclick=()=>{glSheetClose();x[2](job)}});
 try{O=await cmRpc('friends_overview')}catch(e){const f=el.querySelector('#glfr');if(f)f.innerHTML='<p class="mut">'+esc(glErr(e))+'</p>';return}
 const f=el.querySelector('#glfr');if(!f||!GLSH||GLSH.el!==el)return;
 f.innerHTML=O.chats.length?O.chats.map(u=>'<button class="dmrow glfr" data-chat="'+u.chat+'">'+dmAv(u)+'<span class="dmrt"><span class="dmrn"><b class="cmu">'+dmH(u)+'</b></span></span><span class="glsend">Senden</span></button>').join(''):
  '<p class="mut cmsmall">Noch keine Freunde. Freunde findest du in der Community über ihren @Namen.</p>';
 f.querySelectorAll('[data-chat]').forEach(b=>b.onclick=()=>glToFriend(c,+b.dataset.chat,b.querySelector('b').textContent))}
async function glToFriend(c,chat,who){if(GLS.busy)return;GLS.busy=true;glSheetErr('');let p=null;
 const bs=GLSH?[...GLSH.el.querySelectorAll('button')]:[];bs.forEach(b=>b.disabled=true);
 try{const s=await glAcct();if(!s)throw new Error('not_signed_in');const g=await cmRpc('chart_get',{p_id:c.id});await glSign([g.image]);const blob=await glBlob(glUrl(g.image)),sb=await cmSb();
  p=chat+'/'+s.user.id+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg';
  const r=await sb.storage.from(DM_BUCKET).upload(p,blob,{contentType:'image/jpeg',upsert:false});if(r.error)throw new Error(r.error.message||'network');
  await cmRpc('dm_send',{p_chat:chat,p_body:'',p_file_path:p,p_file_name:(g.title.replace(/[\\/]/g,'_').slice(0,60)||'Chart')+'.jpg',p_file_type:'image',p_file_size:blob.size,
   p_chart:{title:g.title,count:g.count,path:g.path||null,state:g.check_state||null}});p=null;GLS.busy=false;glSheetClose();toast('An '+who+' gesendet')}
 catch(e){if(p){try{const sb=await cmSb();await sb.storage.from(DM_BUCKET).remove([p])}catch(_){}}GLS.busy=false;bs.forEach(b=>b.disabled=false);glSheetErr(glErr(e))}}
async function glToPost(c){try{const g=await cmRpc('chart_get',{p_id:c.id});await glSign([g.image]);const blob=await glBlob(glUrl(g.image));glSheetClose();
  cmShareCount(blob,{state:g.check_state},{raw:blob,data:g.count,path:g.path||null});if(CMS.form&&!CMS.form.title){CMS.form.title=g.title.slice(0,80);cmRender()}}
 catch(e){glSheetErr(glErr(e))}}

// ---------------------------------------------------------------- Eigene Zählung zu einem fremden Chart
// src = {kind: 'dm' | 'post' | 'counter', id, title, by (@Name ohne @), url (Bild), D (Zählung), path (Verlauf), post (Gegenzählung zu diesem Beitrag)}
const GLSRC={}; // Quellen der Knöpfe, damit onclick nur einen Schlüssel braucht
async function glMine(k){const src=GLSRC[k];if(!src||GLS.busy)return;let s=null;try{s=await glAcct()}catch(_){}
 if(!s)return glLogin(src.post?'Melde dich an, um eine Gegenzählung zu posten.':'Melde dich an, um eine eigene Zählung zu erstellen.');
 GLS.busy=true;toast(src.post?'Gegenzählung wird vorbereitet …':'Eigene Zählung wird angelegt …');let p=null;
 try{const D=src.D,blob=await glBlob(src.url);p=await glUpload(blob,s);
  const r=await cmRpc('chart_save',{p_id:null,p_title:((src.title||'Chart').slice(0,64)+' · meine Zählung').slice(0,80),p_image:p,p_count:{v:1,w:D.w,h:D.h,pts:[],lev:{}},
   p_path:src.path||null,p_state:null,p_tmpl:D&&D.pts&&D.pts.length?{v:1,w:D.w,h:D.h,pts:D.pts,lev:D.lev||{}}:null,p_tmpl_by:src.by||null,p_origin_kind:src.kind,p_origin_id:src.id,
   p_origin_title:src.title||null,p_counter_post:src.post||null});p=null;zlClose();GLS.busy=false;GLS.list=null;glOpen(r.id)}
 catch(e){if(p)glUnload(p);GLS.busy=false;toast(glErr(e))}}
// Knopf „Eigene Zählung erstellen“ (bzw. „Gegenzählung posten“) für eine Quelle
function glMineBtn(k,src,post){GLSRC[k]=src;return '<button class="glmine'+(post?' p':'')+'" onclick="event.stopPropagation();glMine(\''+k+'\')">'+(post?'Gegenzählung posten':'Eigene Zählung erstellen')+'</button>'}

// Vorlage (fremde Zählung) im Chart von „Eigenen Chart prüfen“: blass, grau, gestrichelt, nicht anklickbar. X/Y = Umrechnung der Ansicht.
function glTpl(D,X,Y){if(!D||!D.pts)return '';const by={},f1=v=>(+v).toFixed(1);D.pts.forEach(a=>(by[a[1]]=by[a[1]]||[]).push(a));
 let g='<g class="gltpl" aria-hidden="true">';Object.keys(by).forEach(c=>{const A=by[c].sort((a,b)=>a[3]-b[3]||a[4]-b[4]),lev=Math.max(1,Math.min(PGMAXL,(D.lev||{})[c]||1));
  g+='<polyline points="'+A.map(a=>f1(X(+a[4]))+','+f1(Y(+a[5]))).join(' ')+'"/>';
  A.forEach((a,j)=>{if(!a[3]||!PGZL[a[2]])return;const nb=A[j-1]||A[j+1],up=!nb||+a[5]>=+nb[5],x=X(+a[4]),y=Y(+a[5]);
   g+='<circle cx="'+f1(x)+'" cy="'+f1(y)+'" r="3"/><text x="'+f1(x)+'" y="'+f1(up?y-9:y+17)+'">'+esc(pgTxt(lev,pgLab(PGZL[a[2]],a[3])))+'</text>'})});
 return g+'</g>'}
