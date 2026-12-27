/* js/ui/bild-teilen.js – Zählung als Bild kopieren, teilen, herunterladen (23.12.2026, Lenny). Ein Weg für alle Stellen: nach dem Prüfen in „Eigenen Chart
   prüfen“, Teilen-Blatt in „Meine Charts“, Chart-Karte im Privatchat und Vollbild (zlOpen). Vorher steckte das in progn und ging nur nach dem Prüfen.
   Anlass: „Bild kopieren“ per Rechtsklick auf Chat-Karte und Vollbild kopiert in Chrome gar nichts (die Zählung ist dort ein SVG, kein Bild; der alte
   Inhalt der Zwischenablage bleibt). Jetzt liefern alle Wege ein PNG von ocPng.
   - Auftrag (job) = {png: () => Promise(Blob), text: () => Text oder Promise(Text), log: Objekt für die Tests (lastPng, lastShare),
     name: Dateiname, ohne Angabe wave-checker-zaehlung.png}. Auch das Cheat Sheet nutzt den Weg (js/ui/cheat-sheet.js, 27.12.2026).
   - tbJob(load, id): Auftrag für eine gespeicherte bzw. geteilte Zählung; load() → Promise({D, blob, path}). Zeichnet mit progn({img, count, still:true})
     außerhalb der Seite: dieselbe Prüfung und dasselbe Bild wie nach dem Prüfen, ohne Lernstand, Statistik und Pfad. Ohne gespeichertes Prüfergebnis
     (D.res) wird nicht geprüft; Bild und Text sagen dann „noch nicht geprüft“.
   - tbFit: Obergrenze TBPX (längste Seite) und TBBYTES (Dateigröße), verkleinert schrittweise, nie unter die Größe am Bildschirm (Labels bleiben lesbar). */
const TBPX=2400,TBBYTES=3*1024*1024,TBLOG={}; // X nimmt Bilder bis 5 MB; 2400 px reichen für scharfe Labels
// draw(k) → Leinwand im Maßstab k; w/h = Größe am Bildschirm
async function tbFit(w,h,k,draw){k=Math.max(1,Math.min(k,TBPX/Math.max(w,h)));
 for(;;){const cv=draw(k),b=await new Promise((res,rej)=>cv.toBlob(x=>x?res(x):rej(new Error('png')),'image/png'));
  if(b.size<=TBBYTES||k<=1)return b;k=Math.max(1,k*Math.min(.9,Math.sqrt(TBBYTES/b.size)))}}
const ocFile=(b,n)=>new File([b],n||'wave-checker-zaehlung.png',{type:'image/png'});
const ocCopy0=txt=>{try{const ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok}catch(_){return false}};
const ocCopy=txt=>{try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).then(()=>true,()=>ocCopy0(txt))}catch(_){}return Promise.resolve(ocCopy0(txt))};
// PC (20.12.2026, Lenny: Windows/Chrome öffnete das Windows-Teilen-Fenster, das nur den Text übernahm; sein Kopier-Symbol leerte die Zwischenablage sogar):
// System-Teilen nur auf Touch-Geräten, die Dateien teilen können (ocSys). Sonst eigene Auswahl: Bild kopieren · Text kopieren · Bild herunterladen.
const ocSys=()=>{try{return matchMedia('(pointer:coarse)').matches&&!!navigator.share&&!!navigator.canShare&&navigator.canShare({files:[ocFile(new Blob([''],{type:'image/png'}))]})}catch(_){return false}};
const ocDl=(b,n)=>{const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n||'wave-checker-zaehlung.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)};
const tbFail=e=>toast(/network|Failed to fetch|Load failed|NetworkError/i.test(String(e&&e.message))?'Das Bild ließ sich nicht laden. Prüfe deine Verbindung und öffne die Seite neu.':'Das Bild ließ sich nicht erzeugen.');
const tbHold=(ms,sel,fn)=>{const x=$('#toast');if(x){clearTimeout(x.tm);x.tm=setTimeout(()=>x.className='',ms)}const b=$(sel);if(b)b.onclick=e=>{e.stopPropagation();fn()}}; // Meldung mit Knopf länger zeigen
async function tbSave(job){try{const b=await job.png();job.log.lastPng=b;ocDl(b,job.name);return true}catch(e){tbFail(e)}}
// Bild in die Zwischenablage: ClipboardItem mit dem PNG als Promise, damit write() noch im Klick aufgerufen wird (sonst lehnt der Browser ab).
// Nicht erlaubt bzw. nicht unterstützt: Bild herunterladen, mit kurzem Hinweis.
async function tbCopy(job){const L=job.log;L.lastShare={text:null,via:null};const pb=job.png();pb.then(b=>L.lastPng=b,()=>{});
 let ok=false;try{if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write){await navigator.clipboard.write([new ClipboardItem({'image/png':pb})]);ok=true}}catch(_){}
 try{const b=await pb,txt=await job.text();L.lastShare.text=txt;
  if(!ok){L.lastShare.via='save';ocDl(b);return toast('Bild kopieren ist in diesem Browser nicht erlaubt. Das Bild wurde heruntergeladen.')}
  L.lastShare.via='image';if(!txt)return toast('Bild kopiert');
  toast(t('Bild kopiert. In X einfügen (Strg+V), dann Text kopieren?')+' <button id="octxt2" class="tbtn">Text kopieren</button>');tbHold(12000,'#octxt2',()=>tbText(job)) /* Zeit für den Wechsel zu X */}
 catch(e){tbFail(e)}}
async function tbText(job){try{const x=job.text();let txt=x,ok=false;
  if(typeof x!=='string'){ // Text entsteht erst: Promise in die Zwischenablage, damit der Klick noch gilt (Safari)
   try{await navigator.clipboard.write([new ClipboardItem({'text/plain':x.then(s=>new Blob([s],{type:'text/plain'}))})]);ok=true}catch(_){}txt=await x}
  job.log.lastShare={text:txt,via:'text'};if(!ok)ok=await ocCopy(txt);toast(ok?'Text kopiert':'Text ließ sich nicht kopieren.')}catch(e){tbFail(e)}}
// System-Teilen (Handy): Bild und Kurzfassung zusammen; die Kurzfassung kommt zusätzlich in die Zwischenablage (manche Apps übernehmen nur das Bild).
// Hat das Erzeugen zu lange gedauert (Browser verlangt einen frischen Tipp), erscheint „Das Bild ist fertig.“ mit Knopf „Teilen“.
async function tbShare(job){const L=job.log;L.lastShare={text:null,via:null};let cp=null;const x=job.text();if(typeof x!=='string')x.catch(()=>{});if(typeof x==='string'){L.lastShare.text=x;cp=x?ocCopy(x):Promise.resolve(false)}
 try{const b=await job.png(),txt=await x;L.lastPng=b;L.lastShare.text=txt;if(!cp)cp=txt?ocCopy(txt):Promise.resolve(false);
  const o={files:[ocFile(b,job.name)],...(txt?{text:txt}:{})};let can=false;try{can=!!(navigator.share&&navigator.canShare&&navigator.canShare(o))}catch(_){}
  const go=async()=>{L.lastShare.via='share';try{await navigator.share({...o,title:'Wave Checker'})}catch(e){if(e&&e.name==='AbortError')return;
    if(e&&e.name==='NotAllowedError'){toast(t('Das Bild ist fertig.')+' <button id="tbgo" class="tbtn">Teilen</button>');tbHold(12000,'#tbgo',go);return}}if(await cp)toast('Text kopiert')};
  if(can)return go();
  L.lastShare.via='save';ocDl(b,job.name);toast((await cp)?'Bild gespeichert · Text kopiert':'Bild gespeichert')}
 catch(e){if(cp&&await cp)toast('Text kopiert');else tbFail(e)}}
// Auftrag für eine gespeicherte bzw. geteilte Zählung (einmal berechnet; nach einem Fehler neu)
function tbJob(load){let p=null;const run=()=>p||(toast('Bild wird erstellt …'),p=load().then(async s=>{const D=s.D&&s.D.w?s.D:null,I=await glImg(s.blob,D?D.w:0,D?D.h:0);if(!glPathIn(I,s.path))ocPath(I);
  const g=PGS;try{const r=prognStill({img:I,count:D||{pts:[]},still:true},'schwer');return{text:r.text,png:await r.png}}finally{PGS=g;URL.revokeObjectURL(I.url)}}).catch(e=>{p=null;throw e}));
 return{png:()=>run().then(r=>r.png),text:()=>run().then(r=>r.text),log:TBLOG}}
// Auftrag für eine Karte bzw. das Vollbild (Eintrag in ZLD, js/chart/zaehlung.js)
const tbZl=k=>{const z=ZLD[k];return z&&tbJob(async()=>({D:z.D,blob:await glBlob(z.url),path:z.path||(z.pathLoad?await z.pathLoad().catch(()=>null):null)}))};
const tbZlT=()=>ocSys()?'Bild teilen':'Bild kopieren';
function tbZlGo(k){const j=tbZl(k);if(j)return ocSys()?tbShare(j):tbCopy(j)}
