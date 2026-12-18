/* js/chart/punkte.js – Punkte setzen und verschieben im kleinen Chart (bindPoints), gemeinsam für „Chart durchzählen“,
   „Muster erkennen – Schwer“ und die Tagesaufgabe.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Punkte setzen und verschieben (Maus oder Finger), gemeinsam für „Chart durchzählen“ und „Muster erkennen – Schwer“.
// Antippen in der Nähe eines gesetzten Punktes greift ihn, sonst wird ein neuer Punkt gesetzt. pic() liefert das SVG mit den aktuellen Punkten.
function bindPoints(m,n,pic,render){
 const svg=$('#svg'),xAt=ev=>{const r=$('#svg').getBoundingClientRect();return (ev.clientX-r.left)/r.width*W};
 const idxOf=x=>Math.max(0,Math.min(45,Math.round((x-X0)/DX)));
 // Seit 17.12.2026 (Lenny): am Handy scrollt senkrechtes Wischen auf dem Chart die Seite (chTouch, touch-action pan-y). Ein Finger setzt den Punkt
 // daher erst beim Loslassen, wenn er sich kaum bewegt hat (scrollt die Seite, kommt pointercancel und es passiert nichts). Gegriffene Punkte halten
 // die Geste (svg._hold), dann scrollt nichts. Maus wie bisher sofort beim Drücken.
 chTouch(svg);
 const add=i=>{if(m.done||m.sel.length>=n)return;
   if(m.sel.length&&i<=m.sel[m.sel.length-1])return render('<span class="warn">Der Punkt muss rechts vom vorherigen liegen.</span>');
   m.sel.push(i);render()};
 svg.onpointerdown=e=>{if(m.done)return;const touch=e.pointerType!=='mouse';if(!touch)e.preventDefault();
  const f=(xAt(e)-X0)/DX;let k=-1,best=1.2;
  m.sel.forEach((i,j)=>{if(Math.abs(f-i)<=best){best=Math.abs(f-i);k=j}});
  if(k>=0){ // gesetzten Punkt verschieben, er bleibt zwischen seinen Nachbarpunkten
   svg._hold=true;e.preventDefault();
   const mv=ev=>{const lo=k>0?m.sel[k-1]+1:0,hi=k<m.sel.length-1?m.sel[k+1]-1:45,w=idxOf(xAt(ev)),nw=Math.max(lo,Math.min(hi,w));
    if(w!==nw)ordHint(); // stoppt an der Grenze, Label bleibt
    if(nw!==m.sel[k]){m.sel[k]=nw;redraw(svg,pic());}};
   DRAGK=k;redraw(svg,pic());
   startDrag(svg,e,mv,()=>{svg._hold=false;DRAGK=-1;render()});
  }else if(m.sel.length<n){
   if(!touch)return add(idxOf(xAt(e)));
   const x0=e.clientX,y0=e.clientY,id=e.pointerId,T0=performance.now();let far=false;
   const mv=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>10)far=true};
   const up=ev=>{if(ev.pointerId!==id)return;svg.removeEventListener('pointermove',mv);svg.removeEventListener('pointerup',up);svg.removeEventListener('pointercancel',up);
    if(ev.type==='pointerup'&&!far&&performance.now()-T0<900)add(idxOf(xAt(e)))};
   svg.addEventListener('pointermove',mv);svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
  }};
}
