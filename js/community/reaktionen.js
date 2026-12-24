/* js/community/reaktionen.js – Emoji-Reaktionen auf Beiträge, Kommentare (Antworten) und Privatnachrichten (07.12.2026, Lenny).
   Feste Auswahl von 6 Emojis (RXE), keine freie Emoji-Tastatur. Handy: Beitrag, Kommentar oder Nachricht lange drücken → Leiste mit den 6 Emojis (.rxbar).
   PC: beim Darüberfahren erscheint ein kleiner Smiley-Knopf (.rxadd), der dieselbe Leiste öffnet. Unter dem Inhalt Chips „🔥 3“ (.rxc, eigene Reaktion
   hervorgehoben); Tipp setzt bzw. nimmt die eigene Reaktion zurück, langer Druck bzw. Darüberfahren zeigt, wer reagiert hat (.rxwho). Nur Konten reagieren,
   Gäste sehen alles und bekommen beim Tippen „Zum Reagieren anmelden“. Im Chat-Feed nur eine Zusammenfassung (.rxsum, nicht antippbar).
   Einbau: rxHtml(typ, id) an der Stelle der Chips (Ziel-Element mit Klasse rxt), rxSum(typ, id) im Feed; geladen wird von selbst (rxScan nach cmRender).
   Daten: react_list / react_toggle (supabase/schema.sql, Abschnitt „Emoji-Reaktionen“), Echtzeit über Supabase Realtime (Tabelle reactions).
   Ohne neues schema.sql (Funktion fehlt) bleibt alles unsichtbar (RXOFF). Keine Push-Mitteilungen. Übersicht: docs/community.md */
const RXE=[['like','👍','Daumen hoch'],['heart','❤️','Herz'],['lol','😂','Lachen'],['fire','🔥','Feuer'],['target','🎯','Volltreffer'],['think','🤔','Nachdenklich']];
const RXSMILE=ico('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>');
const RX={},RXP=new Set(); // Schlüssel 'post:12' → {d: {emoji: {n, me, who}}, t: Ladezeit}; RXP = wird gerade geladen
let RXOFF=false,RXRT=null,RXRTT=0,RXW=null,RXB=null,RXLP=null,RXEAT=0; // Server ohne Funktion; Echtzeit-Kanal; Zeitgeber; Wer-Blase; Leiste; langer Druck; Klick schlucken bis
const rxK=(t,id)=>t+':'+id;
const rxAcct=()=>!!(CMS.me&&!CMS.me.anon);
const rxLbl=e=>(RXE.find(x=>x[0]===e)||[])[2]||e;

// Chips unter einem Inhalt (dazu der Smiley-Knopf für den PC); das Ziel-Element bekommt die Klasse rxt
function rxHtml(t,id){return rxBox(t,id)+rxAdd(t,id)}
const rxBox=(t,id)=>RXOFF?'':'<div class="rxs" data-rx="'+rxK(t,id)+'">'+rxChips(rxK(t,id))+'</div>';
const rxAdd=(t,id)=>RXOFF?'':'<button class="rxadd" data-rxa="'+rxK(t,id)+'" aria-label="Reaktion hinzufügen" title="Reagieren">'+RXSMILE+'</button>';
// Privatnachricht: Smiley-Knopf in der Sprechblase (daneben eingeblendet), Chips unter der Sprechblase
const rxDm=(h,id)=>RXOFF?h:h.replace('<div class="dmm ','<div class="dmm rxt ').replace(/<\/div><\/div>$/,rxAdd('msg',id)+'</div>'+rxBox('msg',id)+'</div>');
const rxNm=L=>L.map(n=>n==='Mitglied'?t('Mitglied'):n); // Namen aus react_list; „Mitglied“ ist der Platzhalter für Konten ohne Namen
function rxChips(k){const d=RX[k]&&RX[k].d||{};
 return RXE.filter(([e])=>d[e]&&d[e].n>0).map(([e,s,l])=>{const x=d[e],W=x.who||[],who=rxNm(W).join(', ')+(W.length&&x.n>W.length?' '+t('und {0} weitere',x.n-W.length):'');
  return '<button class="rxc cmu'+(x.me?' on':'')+'" data-e="'+e+'" aria-pressed="'+!!x.me+'" aria-label="'+esc(who?x.n===1?t('{0}: 1 Reaktion von {1}',t(l),who):t('{0}: {1} Reaktionen von {2}',t(l),x.n,who):x.n===1?t('{0}: 1 Reaktion',t(l)):t('{0}: {1} Reaktionen',t(l),x.n))+'">'+ // ganze Sätze, Namen nie übersetzt (.cmu, 24.12.2026)
   '<span class="rxem" aria-hidden="true">'+s+'</span><span class="rxn">'+x.n+'</span></button>'}).join('')}
// Zusammenfassung im Feed (der ganze Beitrag ist dort ein Knopf, deshalb keine Chips)
function rxSum(t,id){if(RXOFF)return '';return '<span class="rxsum" data-rxs="'+rxK(t,id)+'"'+rxSumAttr(rxK(t,id))+'>'+rxSumIn(rxK(t,id))+'</span>'}
function rxSumIn(k){const d=RX[k]&&RX[k].d||{};return RXE.filter(([e])=>d[e]&&d[e].n>0).map(([e,s])=>'<span><span aria-hidden="true">'+s+'</span> '+d[e].n+'</span>').join('')}
function rxSumAttr(k){const d=RX[k]&&RX[k].d||{},L=RXE.filter(([e])=>d[e]&&d[e].n>0).map(([e,s,l])=>l+' '+d[e].n);return L.length?' aria-label="Reaktionen: '+L.join(', ')+'"':' hidden'}
function rxPaint(k){document.querySelectorAll('[data-rx="'+k+'"]').forEach(el=>{el.innerHTML=rxChips(k)});
 document.querySelectorAll('[data-rxs="'+k+'"]').forEach(el=>{el.innerHTML=rxSumIn(k);const a=rxSumAttr(k);el.hidden=/hidden/.test(a);if(!el.hidden)el.setAttribute('aria-label',a.slice(13,-1))})}

// ---------------------------------------------------------------- Laden (nach jedem Zeichnen: was im Bild ist und fehlt bzw. älter als 60 s ist)
function rxKeys(){const S=new Set();document.querySelectorAll('[data-rx],[data-rxs]').forEach(el=>S.add(el.dataset.rx||el.dataset.rxs));return [...S]}
function rxScan(){rxGone();if(RXOFF||!$('#view .cmw'))return;rxLive();const now=Date.now();rxLoad(rxKeys().filter(k=>!RXP.has(k)&&!(RX[k]&&now-RX[k].t<6e4)))}
async function rxLoad(keys){if(!keys.length)return;const by={};keys.forEach(k=>{const[t,id]=k.split(':');(by[t]=by[t]||[]).push(+id);RXP.add(k)});
 await Promise.all(Object.entries(by).map(async([t,ids])=>{for(let i=0;i<ids.length;i+=200){const part=ids.slice(i,i+200);
  try{const r=await cmRpc('react_list',{p_type:t,p_ids:part})||{};const now=Date.now();part.forEach(id=>{const k=rxK(t,id);RX[k]={d:r[id]||{},t:now};rxPaint(k)})}
  catch(e){if(cmMissing(e)){RXOFF=true;document.querySelectorAll('.rxs,.rxadd,.rxsum').forEach(x=>x.remove())}}
  part.forEach(id=>RXP.delete(rxK(t,id)))}}))}
// Echtzeit: jede Änderung an reactions (INSERT nur, wenn RLS es erlaubt; DELETE nur mit id) → sichtbare Inhalte kurz danach neu laden
function rxLive(){if(RXRT)return;RXRT={};cmSb().then(sb=>{if(!sb.channel)return;
 RXRT.ch=sb.channel('reaktionen').on('postgres_changes',{event:'*',schema:'public',table:'reactions'},()=>{clearTimeout(RXRTT);RXRTT=setTimeout(()=>{if($('#view .cmw'))rxLoad(rxKeys().filter(k=>!RXP.has(k)))},250)}).subscribe()}).catch(()=>{RXRT=null})}

// ---------------------------------------------------------------- Setzen bzw. zurücknehmen
async function rxToggle(k,e){if(!rxAcct())return toast('Zum Reagieren anmelden');if(CMS.me.banned)return toast(esc(cmErrText({message:'banned'})));
 const[t,id]=k.split(':'),busy=k+'/'+e;if(RXP.has(busy))return;RXP.add(busy);
 const old=RX[k]?JSON.parse(JSON.stringify(RX[k])):{d:{},t:0},d=JSON.parse(JSON.stringify(old.d)),x=d[e]||{n:0,me:false,who:[]},me=CMS.me.handle?'@'+CMS.me.handle:CMS.me.name||t('Du');
 if(x.me){x.n--;x.me=false;x.who=(x.who||[]).filter(w=>w!==me)}else{x.n++;x.me=true;x.who=(x.who||[]).concat(me)}d[e]=x;if(!x.n)delete d[e]; // sofort zeigen
 RX[k]={d,t:Date.now()};rxPaint(k);if(navigator.vibrate)try{navigator.vibrate(8)}catch(_){}
 try{const r=await cmRpc('react_toggle',{p_type:t,p_id:+id,p_emoji:e});RX[k]={d:r&&r.r||{},t:Date.now()}}
 catch(err){RX[k]=old;toast(esc(cmErrText(err,CMS.me)))}
 RXP.delete(busy);rxPaint(k)}

// ---------------------------------------------------------------- Leiste mit den 6 Emojis
function rxBar(k,r,x){rxClose();const d=RX[k]&&RX[k].d||{},b=document.createElement('div');b.className='rxbar';b.setAttribute('role','toolbar');b.setAttribute('aria-label','Reaktion wählen');b.dataset.k=k;
 b.innerHTML=RXE.map(([e,s,l])=>'<button class="rxe'+(d[e]&&d[e].me?' on':'')+'" data-e="'+e+'" aria-label="'+l+'" aria-pressed="'+!!(d[e]&&d[e].me)+'" title="'+l+'">'+s+'</button>').join('');
 document.body.appendChild(b);RXB=b;const w=b.offsetWidth,h=b.offsetHeight,top=Math.max(8,(window.visualViewport?visualViewport.offsetTop:0)+8);
 const y=r.top-h-8>=top?r.top-h-8:Math.min(r.bottom+8,innerHeight-h-8);
 b.style.left=Math.round(Math.max(8,Math.min((x==null?r.left+r.width/2:x)-w/2,innerWidth-w-8)))+'px';b.style.top=Math.round(y)+'px';
 b.addEventListener('click',ev=>{const q=ev.target.closest('.rxe');if(!q)return;ev.stopPropagation();const kk=b.dataset.k;rxClose(true);rxToggle(kk,q.dataset.e)})}
function rxClose(keepFocus){if(RXB){const k=RXB.dataset.k;RXB.remove();RXB=null;if(!keepFocus){const a=document.querySelector('.rxadd[data-rxa="'+k+'"]');if(a&&a.dataset.kb)a.focus()}}rxWhoHide()}
// Wer hat reagiert? (@Namen; Handy: langer Druck auf den Chip, PC: darüberfahren bzw. Fokus)
function rxWho(c){rxWhoHide();if(!document.contains(c))return;const s=c.closest('[data-rx]'),k=s&&s.dataset.rx,e=c.dataset.e,x=k&&RX[k]&&RX[k].d[e];if(!x)return;
 const L=x.who||[],more=x.n-L.length,w=document.createElement('div');w.className='rxwho';w.setAttribute('role','tooltip');
 w.innerHTML='<span class="rxwe" aria-hidden="true">'+(RXE.find(q=>q[0]===e)||[])[1]+'</span><span><span class="cmu">'+rxNm(L).map(esc).join(', ')+'</span>'+(more>0?' '+t('und {0} weitere',more):'')+'</span>';
 document.body.appendChild(w);RXW=w;w.a=c;const r=c.getBoundingClientRect(),ww=w.offsetWidth,hh=w.offsetHeight;
 w.style.left=Math.round(Math.max(8,Math.min(r.left+r.width/2-ww/2,innerWidth-ww-8)))+'px';w.style.top=Math.round(r.top-hh-8>=8?r.top-hh-8:r.bottom+8)+'px'}
function rxWhoHide(){if(RXW){RXW.remove();RXW=null}}
// nach einem Neuaufbau: Blase bzw. Leiste weg, wenn ihr Inhalt nicht mehr im Bild ist (sonst blieb sie nach einem Ansichtswechsel stehen)
function rxGone(){if(RXW&&!document.contains(RXW.a))rxWhoHide();if(RXB&&!document.querySelector('[data-rx="'+RXB.dataset.k+'"]'))rxClose(true)}
if($('#view'))new MutationObserver(()=>{if(RXW||RXB)rxGone()}).observe($('#view'),{childList:true}); // auch beim Verlassen der Community

// ---------------------------------------------------------------- Bedienung (einmal für die ganze App, über Delegation)
document.addEventListener('click',ev=>{
 if(Date.now()<RXEAT&&ev.target.closest('.rxt')){ev.preventDefault();ev.stopPropagation();return} // Klick nach einem langen Druck schlucken
 const c=ev.target.closest('.rxc');if(c){ev.stopPropagation();rxWhoHide();const s=c.closest('[data-rx]');if(s)rxToggle(s.dataset.rx,c.dataset.e);return}
 const a=ev.target.closest('.rxadd');if(a){ev.stopPropagation();if(!rxAcct())return toast('Zum Reagieren anmelden');
  if(RXB&&RXB.dataset.k===a.dataset.rxa)return rxClose();a.dataset.kb=ev.detail===0?'1':'';rxBar(a.dataset.rxa,a.getBoundingClientRect());
  if(ev.detail===0){const f=RXB.querySelector('.rxe');if(f)f.focus()}return} // Tastatur: Fokus in die Leiste
 if(RXB&&!ev.target.closest('.rxbar'))rxClose(true)},true);
// langer Druck (Finger bzw. Stift): auf einem Chip → wer hat reagiert; sonst auf dem Inhalt → Leiste
document.addEventListener('pointerdown',ev=>{if(RXB&&!ev.target.closest('.rxbar,.rxadd'))rxClose(true);if(RXW&&!ev.target.closest('.rxc'))rxWhoHide();
 if(ev.pointerType==='mouse'||RXOFF)return;const tg=ev.target.closest('.rxt');if(!tg)return;
 const c=ev.target.closest('.rxc');if(!c&&ev.target.closest('button,a,input,textarea,select,label,.rxbar'))return;
 const x0=ev.clientX,y0=ev.clientY;clearTimeout(RXLP&&RXLP.t);
 RXLP={x0,y0,t:setTimeout(()=>{RXLP=null;RXEAT=Date.now()+700;if(navigator.vibrate)try{navigator.vibrate(12)}catch(_){}
  if(c)return rxWho(c);const s=tg.querySelector('[data-rx]');if(!s)return;if(!rxAcct())return toast('Zum Reagieren anmelden');
  rxBar(s.dataset.rx,tg.querySelector('.dmb')?tg.querySelector('.dmb').getBoundingClientRect():{top:y0-10,bottom:y0+10,left:x0,width:0},x0)},480)}},{passive:true});
const rxLpStop=()=>{if(RXLP){clearTimeout(RXLP.t);RXLP=null}};
document.addEventListener('pointermove',ev=>{if(RXLP&&Math.hypot(ev.clientX-RXLP.x0,ev.clientY-RXLP.y0)>10)rxLpStop()},{passive:true});
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,rxLpStop,{passive:true}));
document.addEventListener('contextmenu',ev=>{if(ev.target.closest('.rxt')&&(Date.now()<RXEAT||RXLP||matchMedia('(hover:none)').matches))ev.preventDefault()});
document.addEventListener('scroll',()=>{rxLpStop();if(RXB)rxClose(true);rxWhoHide()},{capture:true,passive:true});
// PC: wer hat reagiert beim Darüberfahren (kurz verzögert, nur Maus: Handys schicken nach jedem Tipp ein mouseover) bzw. beim Fokus mit der Tastatur
let RXHT=0;
document.addEventListener('pointerover',ev=>{if(ev.pointerType!=='mouse')return;const c=ev.target.closest('.rxc');if(!c||(RXW&&RXW.dataset.c===c.dataset.e))return;clearTimeout(RXHT);RXHT=setTimeout(()=>{rxWho(c);if(RXW)RXW.dataset.c=c.dataset.e},300)});
document.addEventListener('pointerout',ev=>{if(ev.pointerType!=='mouse')return;const c=ev.target.closest('.rxc');if(c&&!c.contains(ev.relatedTarget)){clearTimeout(RXHT);rxWhoHide()}});
document.addEventListener('focusin',ev=>{const c=ev.target.closest&&ev.target.closest('.rxc');if(c&&c.matches(':focus-visible'))rxWho(c)});
document.addEventListener('focusout',ev=>{if(ev.target.closest&&ev.target.closest('.rxc'))rxWhoHide()});
// Esc schließt Leiste bzw. Blase, bevor der Privatchat oder „Neuer Beitrag“ Esc auswertet
addEventListener('keydown',ev=>{if(ev.key!=='Escape'||!(RXB||RXW))return;ev.stopImmediatePropagation();ev.preventDefault();rxClose()},true);
