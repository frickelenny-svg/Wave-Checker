/* js/chart/zeichnen.js – Kleiner Chart der Übungsmodi: Zeichenfläche (W, H, chartSize), Ziehen von Punkten (startDrag, DRAGK, ordHint),
   Labels (L0, labX) und draw().
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- 3) Zeichnen: nur kleine Zahlen an den Extremen, keine Punkte.
// Zeichenfläche: Desktop breit (720×340). Am Handy schmaler und höher (440×420), damit der Chart etwa doppelt so hoch
// erscheint (Lenny, 26.10.2026). Wird bei jedem Zeichnen neu bestimmt; Tippen rechnet mit denselben Werten.
let W=720,H=340,X0=30,DX=660/45;
// Niedrige Handys (17.12.2026, Lenny): große Fensterhöhe (100lvh, ändert sich nicht mit der Safari-Leiste) unter 760 px: Chart 340 statt 420 hoch,
// damit Chart und erstes Aktionsfeld zusammen ins Bild passen. Einmal gemessen, damit der Chart in einer Runde nie die Höhe wechselt.
let LVH0=0;const lvhPx=()=>{if(!LVH0&&document.body){const p=document.createElement('div');p.style.cssText='position:fixed;top:0;height:100vh;height:100lvh;width:0;visibility:hidden';document.body.appendChild(p);LVH0=p.offsetHeight||innerHeight;p.remove()}return LVH0||innerHeight};
const chartSize=()=>{const m=innerWidth<=600;W=m?440:720;H=m?(lvhPx()<760?340:420):340;X0=m?22:30;DX=(W-2*X0)/45};chartSize();
// Ziehen von Punkten (PC und Handy). Wichtig fürs Handy: Das SVG-Element bleibt während des Ziehens bestehen
// (nur sein Inhalt wird neu gezeichnet) und hält den Finger per Pointer-Capture fest. Früher wurde das ganze SVG ersetzt;
// dann kam auf dem Handy das "Loslassen" nicht mehr an, und der alte Punkt "klebte" am Finger.
let DRAG=null; // Aufräumfunktion der laufenden Ziehaktion
function startDrag(svg,e,move,end){
 if(DRAG)DRAG();
 try{svg.setPointerCapture(e.pointerId)}catch(_){}
 let on=true;
 const stop=()=>{if(!on)return;on=false;DRAG=null;['pointermove','pointerup','pointercancel','lostpointercapture'].forEach((t,i)=>svg.removeEventListener(t,i?up:move))};
 const up=()=>{if(!on)return;stop();end()};
 svg.addEventListener('pointermove',move);['pointerup','pointercancel','lostpointercapture'].forEach(t=>svg.addEventListener(t,up));
 DRAG=stop;
}
// Ziehen in allen Modi (18.11.2026, Lenny): Ein Punkt behält beim Ziehen immer sein Label und bleibt zwischen seinem Vorgänger und
// Nachfolger. Will man ihn weiter schieben, stoppt er an der Grenze, und es erscheint kurz dieser Hinweis (auch in der Übungsrunde).
// DRAGK = Index des gerade gezogenen Punkts (wird hervorgehoben, die anderen bleiben normal sichtbar), -1 = keiner.
let DRAGK=-1,ORDT=-1e9;
function ordHint(){const nw=performance.now();if(nw-ORDT<1500)return;ORDT=nw;
 let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}
 t.innerHTML='Punkte bleiben in ihrer Reihenfolge.';t.className='show';clearTimeout(t.tm);t.tm=setTimeout(()=>t.className='',2500);t.onclick=()=>t.className=''}
const redraw=(svg,html)=>{svg.innerHTML=html.slice(html.indexOf('>')+1,html.lastIndexOf('</svg>'))}; // nur den Inhalt tauschen
const TOL=2; // erlaubte Abweichung beim Setzen eines Punktes, in Kerzen
// Beschriftung (15.11.2026, Lenny): Der Start einer Zählung hat kein „0“ mehr, im Chart steht ein kleiner Marker, im Text „Start“.
// Labels bleiben ganz im Bild: nahe am Rand rücken sie nach innen (Breite grob aus Zeichenzahl und Schriftgröße).
const L0=l=>l==='0'?'Start':l;
const LFS=()=>innerWidth<=600?14:11;
// Gemeinsame Pivots (03.12.2026, Lenny; vorher nur in „Wie geht es weiter?“): Labels an einem Punkt bilden einen Stapel untereinander,
// die kleinste Welle innen am Punkt, die größte außen (Hoch: nach oben, Tief: nach unten). gaps = Abstände, sortiert von klein nach groß:
// erster vom Punkt, jeder weitere vom vorigen Label (Mitte zu Mitte bzw. Grundlinie zu Grundlinie). Ergebnis: y je Label.
// Genutzt von progn (lay) und drawS („Subwellen zählen“).
const labStack=(py,up,gaps)=>{let y=py;return gaps.map(g=>y+=(up?-1:1)*g)};
// labFit (03.12.2026, Lenny): wie labStack, passt der Stapel nicht in lo…hi, wird er als Ganzes nach innen geschoben. Seite und Reihenfolge bleiben
// immer (Hoch: größere Welle oben, Tief: größere unten); früher klappte progn den Stapel am Rand auf die andere Seite, dann stand z. B. (C) über 2.
// Genutzt von progn, drawS und den geteilten Zählungen in der Community (zlSvg).
const labFit=(py,up,gaps,lo,hi)=>{const ys=labStack(py,up,gaps);if(lo===undefined)return ys;const mn=Math.min(...ys),mx=Math.max(...ys),d=mn<lo?lo-mn:mx>hi?hi-mx:0;return ys.map(y=>y+d)};
const labX=(x,t,fs)=>{const w=String(t).length*fs*.6;return Math.max(w/2+3,Math.min(W-w/2-3,x))};
// Beschriftung mit Musternamen („2 Dreieck“): Name in der gewählten Sprache (08.12.2026), Ziffer bzw. Buchstabe bleibt
const labTx=l=>typeof l==='string'&&l.includes(' ')?l.replace(/ (.+)$/,(m,n)=>' '+tx(n)):l;
function draw(R,marks,showPiv,tl){ // tl: gesetzte Dreieckspunkte (0,A,B,C,D,E) für die Trendlinien, sonst null
 chartSize();const lo=Math.min(...R.pr),hi=Math.max(...R.pr),Y=p=>44+(hi-p)/(hi-lo)*(H-88),X=i=>X0+i*DX; // oben und unten Platz für die Punkt-Kreise
 let s='<svg id="svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Preischart">';
 for(let g=0;20+g*50<H;g++)s+='<line x1="0" x2="'+W+'" y1="'+(20+g*50)+'" y2="'+(20+g*50)+'" stroke="var(--line)" stroke-width=".6"/>';
 s+='<polyline fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round" points="'+R.pr.map((p,i)=>X(i)+','+Y(p)).join(' ')+'"/>';
 if(tl&&tl.length===6){ // Trendlinien eines Dreiecks: A-C-E-Seite und B-D-Seite, gestrichelt, bis kurz hinter E verlängert
  const end=tl[5]+1.5,ln=(a,b)=>{const x1=X(tl[a]),y1=Y(R.pr[tl[a]]),x2=X(tl[b]),y2=Y(R.pr[tl[b]]),xe=X(end);
   return '<line x1="'+x1+'" y1="'+y1+'" x2="'+xe+'" y2="'+(y1+(y2-y1)/(x2-x1)*(xe-x1))+'" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="5 4" opacity=".55"/>'};
  s+=ln(1,3)+ln(2,4);}
 const list=showPiv?R.piv.map((i,k)=>[i,k]):marks.map((i,k)=>[i,k]);
 const pr=innerWidth<=600?17:14; // gesetzte Punkte: blaue Kreise (ca. 28 px) mit weißer Beschriftung
 list.forEach(([i,k])=>{const up=R.pr[i]>=(R.pr[i-1]??-1e9)&&R.pr[i]>=(R.pr[i+1]??-1e9),l=R.lab?labTx(R.lab[k]):R.P.labels[k];
  if(l==='0'){s+=showPiv?'<circle cx="'+X(i)+'" cy="'+Y(R.pr[i])+'" r="3.5" fill="var(--muted)"/>':'<g class="pt'+(k===DRAGK?' drag':'')+'"><circle cx="'+X(i)+'" cy="'+Y(R.pr[i])+'" r="8"/></g>';return} // Start: Marker statt „0“
  if(showPiv)s+='<text class="lab" x="'+labX(X(i),l,LFS())+'" y="'+(Y(R.pr[i])+(up?-7:15))+'">'+l+'</text>';
  else s+='<g class="pt'+(k===DRAGK?' drag':'')+'"><circle cx="'+Math.max(pr+2,Math.min(W-pr-2,X(i)))+'" cy="'+(Y(R.pr[i])+(up?-pr-4:pr+4))+'" r="'+pr+'"/><text x="'+Math.max(pr+2,Math.min(W-pr-2,X(i)))+'" y="'+(Y(R.pr[i])+(up?-pr-4:pr+4))+'">'+l+'</text></g>';});
 return s+'</svg>';
}
// Streifen „↔ Zeitachse ziehen“ unten am Chart (04.12.2026, Lenny; vorher nur in progn): eine Komponente für „Eigenen Chart prüfen“ bzw. „Wie geht es
// weiter?“ (progn) und das Vollbild geteilter Zählungen (zlOpen, js/chart/zaehlung.js). axStrip(W, H, h) = Linie, Text und unsichtbare Fläche der Höhe h
// am unteren Rand; axF(dx) = Faktor beim Ziehen (nach rechts strecken, nach links stauchen); axDrag(e, o) = Ziehen ab 4 px, kurzer Doppeltipp (< 400 ms)
// = zurücksetzen; o = {move(f), reset(), end(), st (Objekt, merkt den letzten Tipp)}. Gibt die Funktion zum Abbrechen zurück.
const axStrip=(W,H,h)=>'<g class="ocax"><line x1="0" x2="'+W+'" y1="'+(H-h+.5)+'" y2="'+(H-h+.5)+'"/><text x="'+W/2+'" y="'+(H-8)+'">↔ Zeitachse ziehen</text></g><rect class="pgax" x="0" y="'+(H-h)+'" width="'+W+'" height="'+h+'" fill="transparent" style="cursor:ew-resize"/>';
const axF=dx=>Math.exp(dx*.006);
function axDrag(e,o){const id=e.pointerId,x0=e.clientX,T0=performance.now(),st=o.st||{};let moved=false;
 const mv=ev=>{if(ev.pointerId!==id)return;const dx=ev.clientX-x0;if(!moved&&Math.abs(dx)<4)return;moved=true;o.move(axF(dx))};
 const end=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',fin);removeEventListener('pointercancel',fin);if(o.end)o.end()};
 const fin=ev=>{if(ev.pointerId!==id)return;end();if(moved||ev.type!=='pointerup'||performance.now()-T0>500)return;
  const now=performance.now();if(now-(st.last||0)<400){st.last=0;o.reset()}else st.last=now};
 addEventListener('pointermove',mv);addEventListener('pointerup',fin);addEventListener('pointercancel',fin);return end}
