/* js/ui/warum.js – „Warum? Regel ansehen →“ (seit 05.12.2026, Lenny): vom Befund direkt zur Stelle im Regelwerk (Lernversion), die Stelle wird
   kurz hervorgehoben, „← Zurück zu meiner Zählung“ setzt die Runde unverändert wieder ein (gleicher Weg wie peek aus dem Quiz: die Ansicht wird
   als DOM-Knoten aufgehoben, nichts neu aufgebaut). Darunter „Noch unklar? Frag die Community“: „Neuer Beitrag“ in # Fragen & Antworten mit der
   Zählung als Bild bzw. geteilter Chart und vorausgefülltem Titel.
   Zuordnung Regel-ID → Stelle: regel-anker.json (Anleitung oben in der Datei). Link: whyLink(id, {p: Musterschlüssel, lv: 'r'|'w'|'f'}). */
const WHYF=LANG==='en'?'regel-anker.en.json':'regel-anker.json';let WHYA=null; // geladene Zuordnung; Englisch (08.12.2026): Stellen in der englischen Lernversion
const whyLoad=()=>WHYA?Promise.resolve(WHYA):fetch(WHYF,{cache:'no-cache'}).then(r=>r.json()).then(j=>WHYA=j.regeln||{}).catch(()=>WHYA={});
// Link hinter einem Befund. lv: r = Regel, w = Warnsignal, f = Faustregel (dezenter). from: 'post' = aus einem Beitrag (ohne eigene Zählung)
const whyKey=Q=>Q?Object.keys(PAT).find(k=>PAT[k]===Q):'';
// Im EW-Marathon nirgends (28.12.2026, Lenny): Wettbewerb, nichts verlässt ihn; dort „Kurze Erklärung“ (ewmWhy, js/marathon/marathon.js)
const whyLink=(id,o)=>{if(typeof EWM!=='undefined'&&EWM.on)return '';const ok=x=>/^[A-Za-z0-9:-]{1,24}$/.test(String(x||''));if(!ok(id))return '';o=o||{};if(o.Q&&!o.p)o.p=whyKey(o.Q);if(o.p&&!ok(o.p))o.p='';return ' <button type="button" class="why'+(o.lv==='f'?' f':'')+'" data-why="'+id+'"'+(o.p?' data-pat="'+o.p+'"':'')+' data-lv="'+(o.lv||'r')+'"'+(o.from?' data-from="'+o.from+'"':'')+'>Warum? Regel ansehen →</button>'};
// Stelle zu einer Regel: zuerst die Abweichung je Muster, s:… ohne eigene Stelle wie die Regel ohne s:
const whyAnc=(id,p)=>{const A=WHYA||{};let a=A[id]||(id.startsWith('s:')?A[id.slice(2)]:null);if(a&&p&&a.je_muster&&a.je_muster[p])a={...a,...a.je_muster[p]};return a};
// Chart der laufenden Runde als Bild (für die Community-Frage). Muss beim Tipp passieren, solange der Chart noch im Dokument steht
// (Stile werden aus der Seite übernommen); danach liegt die Ansicht als Fragment außerhalb.
function chartPng(svg){if(!svg)return Promise.resolve(null);
 const r=svg.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(!w||!h)return Promise.resolve(null);
 const cl=svg.cloneNode(true),PR=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-linejoin','stroke-linecap','opacity','font-family','font-size','font-weight','text-anchor','paint-order','visibility','display'];
 const a=[svg,...svg.querySelectorAll('*')],b=[cl,...cl.querySelectorAll('*')];a.forEach((el,i)=>{const cs=getComputedStyle(el);b[i].setAttribute('style',PR.map(p=>p+':'+cs.getPropertyValue(p)).join(';'))});
 cl.setAttribute('xmlns','http://www.w3.org/2000/svg');cl.setAttribute('width',w);cl.setAttribute('height',h);if(!cl.getAttribute('viewBox'))cl.setAttribute('viewBox','0 0 '+w+' '+h);
 cl.querySelectorAll('foreignObject').forEach(f=>f.remove());
 const bg=getComputedStyle(svg.closest('.chart')||document.body).backgroundColor||'#fff',xml=new XMLSerializer().serializeToString(cl);
 return new Promise(res=>{const im=new Image(),k=2;im.onload=()=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);g.fillStyle=bg;g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);c.toBlob(x=>res(x),'image/png')};
  im.onerror=()=>res(null);im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)})}
function whyShot(){try{const p=$('#view #pgc')&&typeof PGS!=='undefined'&&PGS.share?PGS.share():null;if(p)return p; // „Eigenen Chart prüfen“ nach dem Prüfen: wie „In Community teilen“
  const s=$('#view #pgc svg')||$('#view .chart svg')||$('#view svg');return s?chartPng(s).then(b=>b&&{blob:b}):Promise.resolve(null)}catch(_){return Promise.resolve(null)}}
// Tipp auf den Link: Zählung aufheben, Lernseite öffnen, Stelle hervorheben
async function whyGo(id,o){o=o||{};const shot=o.from==='post'||o.from==='ls'?null:whyShot(); // Lernstand (05.12.2026): kein Chart anhängen
 await whyLoad(); // eigene Zeile (28.12.2026): stand versehentlich im Kommentar, der Link sprang nicht zur Stelle
 const v=$('#view'),f=document.createDocumentFragment();while(v.firstChild)f.appendChild(v.firstChild);
 PEEK={f,y:window.scrollY,why:{id,p:o.p,lv:o.lv||'r',from:o.from,shot}};if(!LEARN)LEARN={f:document.createDocumentFragment(),menu:false,tolearn:true,y:0,why:1}; // showLearn braucht LEARN
 const a=whyAnc(id,o.p);await showLearn();if(!PEEK||!PEEK.why)return;whyHL(a)}
// Stelle suchen (Kapitel, ab Unterabschnitt, erstes Listenelement/Absatz/Tabellenzeile mit dem Text), hinscrollen, kurz hervorheben, darunter die Frage
const whyN=s=>String(s||'').replace(/\s+/g,' ').replace(/\s*:\s*/g,': ').trim().toLowerCase();
function whyFind(a){if(!a)return null;const h=[...document.querySelectorAll('.learn h2')].find(x=>whyN(x.textContent)===whyN(a.kapitel));if(!h)return null;
 const els=[];for(let n=h.nextElementSibling;n&&n.tagName!=='H2';n=n.nextElementSibling)els.push(n);
 let i=0;if(a.abschnitt){const j=els.findIndex(n=>n.tagName==='P'&&whyN(n.textContent).startsWith(whyN(a.abschnitt)));if(j>=0)i=j+1}
 const t=whyN(a.text);for(const n of els.slice(i)){const c=n.matches('p,li,tr')?[n]:[...n.querySelectorAll('li,tr')];for(const x of c)if(whyN(x.textContent).includes(t))return x}
 return h}
function whyHL(a){const el=whyFind(a),W=PEEK&&PEEK.why;if(!el||!W)return;
 if(!el.id)el.id='whyhl';el.classList.remove('whyhl');void el.offsetWidth;el.classList.add('whyhl');
 if(typeof CM_ON!=='undefined'&&CM_ON){const q=document.createElement('div');q.className='whyq';q.innerHTML='<button type="button" id="whyask">Noch unklar? Frag die Community</button>';
  (el.tagName==='TR'?el.closest('table'):el).insertAdjacentElement(el.tagName==='LI'?'beforeend':'afterend',q);q.querySelector('#whyask').onclick=whyAsk}
 learnGo(el.id)}
// Titel der Frage aus Regel und Welle
function whyTitle(W){const a=whyAnc(W.id,W.p)||{},w=a.welle;
 if(W.lv==='f')return t('Was bedeutet diese Faustregel für meine Zählung?');
 if(W.lv==='w')return w?t('Warum ist meine Welle {0} hier ein Warnsignal?',w):t('Warum zeigt meine Zählung hier ein Warnsignal?');
 return w?t('Warum verstößt meine Welle {0} gegen diese Regel?',w):t('Warum verstößt meine Zählung gegen diese Regel?')}
async function whyAsk(){const W=PEEK&&PEEK.why;if(!W)return;const btn=$('#whyask');if(btn){btn.disabled=true;btn.textContent='Einen Moment …'}
 const title=whyTitle(W),s=W.shot?await W.shot.catch(()=>null):null;PEEK=null;LEARN=null;$('#menu').hidden=false;
 const res=s&&s.res||{state:W.lv==='r'?'bad':'warn',head:W.lv==='r'?'Frage zu einem Regelverstoß':'Frage zu einem Warnsignal',lines:[]};
 if(s&&s.blob)cmShareCount(s.blob,res,s.live||null);else{CMS.form={kind:'text',title:'',body:'',name:'',ch:'lernen-fragen'};CMS.img=null;CMS.chpick=false;community('create')}
 CMS.form.ch='lernen-fragen';CMS.form.title=title.slice(0,80);CMS.chpick=false;cmRender()}
// ein gemeinsamer Klick-Weg für alle Links (sie entstehen in vielen Modi, oft per innerHTML)
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-why]');if(!b)return;e.preventDefault();e.stopPropagation();
 whyGo(b.dataset.why,{p:b.dataset.pat,lv:b.dataset.lv,from:b.dataset.from})},true);
