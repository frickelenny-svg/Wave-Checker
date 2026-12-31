/* js/modi/subwellen.js – Modus „Subwellen zählen“ (sub, pickSub, drawS: Chart mit Haupt- und Subwellen).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny).
   Seit 02.12.2026 (Lenny, Screenshot Handy: Labels von Welle 1 überlagerten sich): Zoom und Wischen, automatisch in die zu zählende Welle,
   Subwellen-Labels ohne Klammern als kleine Plakette in Größe 2 der Farbskala, Labels überlappen nicht. */
// · Ansicht vw = {a, b} (sichtbare Kerzen, auch Bruchteile). Die Preisachse passt sich dem sichtbaren Teil an. Ohne vw: ganzer Chart.
// · Subwellen-Labels ohne Klammern (i … v, a b c), kleiner als die Hauptwellen, als Plakette in Größe 2 der Farbskala (#4A7DFF, Schrift #0B1B3A,
//   wie in „Wie geht es weiter?“). Hauptwellen unverändert.
// · Labels überlappen nicht: Hauptwellen zuerst, jedes Subwellen-Label rückt in seiner Richtung (über bzw. unter dem Punkt) nach außen bzw. zur Seite.
// SUBG = Geometrie des letzten Zeichnens (X, Y, Label-Mitte je Kerze der laufenden Punkte), damit Tippen und Ziehen genau dasselbe treffen.
let SUBG=null;
const SUBMIN=8, // kleinste Ansicht in Kerzen
 subFs=()=>innerWidth<=600?12:10,subTxt=l=>String(l).replace(/[()]/g,'');
// op (seit 15.12.2026, nur „Fehler finden“): {H: Höhe der Zeichenfläche, cw: Breite des Charts in px, hl: [von, bis] = gewählte Welle blau,
//  dicker}; Punkte mit pk = Welle als runde Labels (22 px, Tippfläche 44 px, data-fw), pon = gewählt (gefüllt). Ohne op unverändert.
function drawS(R,pts,band,vw,op){
 chartSize();if(op&&op.H)H=op.H;const N=R.pr.length-1,va=vw?vw.a:0,vb=vw?vw.b:N,DXs=(W-2*X0)/(vb-va);
 // Preisachse über die ganze Zeichenfläche samt Rand (auch Punkte im Randstreifen bleiben im Bild)
 const i0=Math.max(0,Math.floor(va-X0/DXs)),i1=Math.min(N,Math.ceil(vb+X0/DXs)),pv=R.pr.slice(i0,i1+1),lo=Math.min(...pv),hi=Math.max(...pv),
  pad=band?62:46, // Subwellen-Schritte: mehr Rand oben/unten für Subwellen-Plakette und Hauptlabel übereinander
  Y=p=>pad+(hi-p)/((hi-lo)||1)*(H-2*pad+2),X=i=>X0+(i-va)*DXs; // mehr Rand, damit die äußeren Hauptlabels nicht abgeschnitten werden
 let s='<svg id="svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Preischart">';
 if(band)s+='<rect x="'+X(band[0])+'" y="0" width="'+(X(band[1])-X(band[0]))+'" height="'+H+'" fill="var(--line)" opacity=".35"/>';
 for(let g=0;20+g*50<H;g++)s+='<line x1="0" x2="'+W+'" y1="'+(20+g*50)+'" y2="'+(20+g*50)+'" stroke="var(--line)" stroke-width=".6"/>';
 s+='<polyline fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" points="'+R.pr.map((p,i)=>X(i)+','+Y(p)).join(' ')+'"/>';
 if(op&&op.hl)s+='<polyline class="ffhl" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="'+R.pr.slice(op.hl[0],op.hl[1]+1).map((p,k)=>X(op.hl[0]+k)+','+Y(p)).join(' ')+'"/>';
 const u=op&&op.cw?W/op.cw:1; // Zeichen-Einheiten je Bildschirmpixel
 const labs=[],dots=[],L={};
 pts.forEach(q=>{const i=q.i,up=R.pr[i]>=(R.pr[i-1]??-1e9)&&R.pr[i]>=(R.pr[i+1]??-1e9),x=X(i),y=Y(R.pr[i]);
  if(q.set)dots.push('<circle '+(q.sub&&!q.drag?'class="wpt2" ':'')+'cx="'+x+'" cy="'+y+'" r="'+(q.drag?8:6)+'" fill="'+(q.drag?'var(--accent)':'var(--text)')+'" stroke="var(--surface)" stroke-width="'+(q.drag?2.5:1.5)+'"/>'); // gezogener Punkt hervorgehoben (18.11.2026)
  if(q.l==='0'){if(!q.set&&!q.sol)dots.push('<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="var(--muted)"/>');return} // Start: Marker statt „0“
  if(x<-2||x>W+2)return; // Punkt außerhalb der Ansicht: kein Label (sonst stapeln sie sich am Rand)
  if(q.mk&&!q.set)dots.push('<circle class="'+(q.sub?'wpt2 ':'')+'fmk" cx="'+x+'" cy="'+y+'" r="'+(q.sub?2.6:3.2)+'"/>'); // Fehler finden (07.12.2026): Punkt genau auf dem Wendepunkt
  if(q.sol){const fs=subFs(),t=subTxt(q.l),w=t.length*fs*.62+10,h=fs+7; // Musterlösung (03.12.2026): grau, gestrichelt, ohne Füllung
   dots.push('<circle class="wsolp" cx="'+x+'" cy="'+y+'" r="4.5"/>');
   labs.push({q,sol:1,t,fs,w,h,x:labX(x,t,fs+3),cy:y+(up?-(12+h/2):12+h/2),dir:up?-1:1});return}
  if(q.sub){const fs=subFs(),t=subTxt(q.l),w=t.length*fs*.62+8,h=fs+6;
   labs.push({q,sub:1,t,fs,w,h,x:labX(x,t,fs+3),cy:y+(up?-(9+h/2):9+h/2),dir:up?-1:1})}
  else if(q.pk){const r=11*u;labs.push({q,t:q.l,fs:12*u,w:2*r,h:2*r,x:Math.max(r+2,Math.min(W-r-2,x)),cy:Math.max(r+2,Math.min(H-r-2,y+(up?-1:1)*(r+8*u))),dir:up?-1:1,pk:1})}
  else{const fs=q.set?20:LFS(),w=String(q.l).length*fs*.66+6,h=fs*1.3,by=y+(up?(q.set?-11:-6)-(q.far?13:0):(q.set?24:14)+(q.far?13:0));
   labs.push({q,t:q.l,fs,w,h,x:labX(x,q.l,fs),cy:by-fs*.35,dir:up?-1:1})}});
 // Gemeinsame Pivots (03.12.2026, Lenny, Screenshot: „v“ und „1“ nebeneinander am Tief): Subwellen- und Hauptwellen-Label am selben Punkt
 // stehen untereinander, das Subwellen-Label innen am Punkt, das Hauptlabel außen (Tief: darunter, Hoch: darüber); labFit wie in progn (Seite und Reihenfolge bleiben, am Rand nach innen geschoben).
 const half=b=>b.sub||b.pk?b.h/2:b.fs*.5,byI={};labs.forEach(b=>{if(!b.sol)(byI[b.q.i]=byI[b.q.i]||[]).push(b)});
 Object.values(byI).forEach(A=>{if(A.length<2)return;A.sort((a,b)=>(b.sub?1:0)-(a.sub?1:0));const up=A[A.length-1].dir<0,py=Y(R.pr[A[0].q.i]),x=A[A.length-1].x;
  const ys=labFit(py,up,A.map((b,k)=>k?half(A[k-1])+3+half(b):(b.sub?9:8)+half(b)),half(A[up?A.length-1:0])+1,H-half(A[up?0:A.length-1])-1);A.forEach((b,k)=>{b.cy=ys[k];b.x=x;b.stk=1})});
 // Überlappung auflösen: Hauptwellen und Stapel stehen fest, Subwellen und Musterlösung weichen aus (erst weiter nach außen, dann schräg zur Seite)
 const box=[],hit=(b,o)=>Math.abs(b.x-o.x)<(b.w+o.w)/2+2&&Math.abs(b.cy-o.cy)<(b.h+o.h)/2+2,mv=b=>(b.sub&&!b.stk)||b.sol;
 labs.filter(b=>!mv(b)).concat(labs.filter(b=>b.sub&&!b.stk),labs.filter(b=>b.sol)).forEach(b=>{
  // Kandidaten: weiter außen, schräg, waagerecht daneben; nur innerhalb der Chartfläche. Passt nichts frei, die erste Stelle im Bild.
  if(mv(b)){const y0=b.cy,x0=b.x,tries=[[0,0]],inY=c=>c-b.h/2>=1&&c+b.h/2<=H-1;
   for(let k=1;k<=4;k++)tries.push([0,k*b.h*.55],[k*b.w*.5,k*b.h*.3],[-k*b.w*.5,k*b.h*.3],[k*(b.w*.55+6),-b.h*.4],[-k*(b.w*.55+6),-b.h*.4]);
   let first=null;
   for(const[dx,dy]of tries){b.x=Math.max(b.w/2+2,Math.min(W-b.w/2-2,x0+dx));b.cy=y0+b.dir*dy;if(!inY(b.cy))continue;if(!first)first=[b.x,b.cy];if(!box.some(o=>hit(b,o))){first=null;break}}
   if(first)[b.x,b.cy]=first;else if(!inY(b.cy))b.cy=Math.max(b.h/2+1,Math.min(H-b.h/2-1,b.cy))}
  box.push(b)});
 // Fehler finden (07.12.2026, Lenny: Labels saßen nicht auf den Wendepunkten): Label, das ausweichen musste, mit feiner Linie zu seinem Punkt
 const lead=[];labs.forEach(b=>{if(!b.q.mk||b.stk||b.sol)return;const px=X(b.q.i),py=Y(R.pr[b.q.i]),ex=Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,px)),ey=Math.max(b.cy-b.h/2,Math.min(b.cy+b.h/2,py));
  if(Math.abs(b.x-px)>b.w*.3||Math.hypot(ex-px,ey-py)>(b.sub?14:22))lead.push('<line class="flead" x1="'+px+'" y1="'+py+'" x2="'+ex+'" y2="'+ey+'"/>')});
 // Punkte und Marker vor den Labels (18.12.2026, Lenny: ein Marker lag über dem Subwellen-Label „v“): Labels werden nie verdeckt
 s+=lead.join('')+dots.join('');
 let pkS='';labs.forEach(b=>{const q=b.q,d=q.drag?' drg':'';if(q.set)L[q.i]={x:b.x,y:b.cy};
  // Fehler finden (15.12.2026): Welle per Tipp aufs Label wählen, Kreis 22 px, unsichtbare Tippfläche 44 px; gewählt = gefüllt
  if(b.pk){pkS+='<g class="fwl'+(q.pon?' on':'')+'" data-fw="'+q.pk+'" role="button" aria-label="'+t('Welle {0} wählen',q.pk)+'"><circle class="fwhit" cx="'+b.x+'" cy="'+b.cy+'" r="'+(22*u)+'"/><circle class="fwc" cx="'+b.x+'" cy="'+b.cy+'" r="'+(b.h/2)+'" stroke-width="'+(1.5*u)+'"/><text class="fwt" x="'+b.x+'" y="'+b.cy+'" style="font-size:'+b.fs+'px">'+b.t+'</text></g>';return}
  // Richtig gezählt (03.12.2026): die eigenen Labels kurz grün umrandet (.okr), keine zweite Zählung
  if(b.sol)s+='<g class="subsol"><rect class="wsol" x="'+(b.x-b.w/2)+'" y="'+(b.cy-b.h/2)+'" width="'+b.w+'" height="'+b.h+'" rx="4"/><text class="lab wsolt" style="font-size:'+b.fs+'px;dominant-baseline:central" x="'+b.x+'" y="'+b.cy+'">'+b.t+'</text></g>';
  else if(b.sub)s+='<g class="subl'+d+'"><rect class="wlv2'+(q.ok?' okr':'')+'" x="'+(b.x-b.w/2)+'" y="'+(b.cy-b.h/2)+'" width="'+b.w+'" height="'+b.h+'" rx="4"/><text class="lab wt2" style="font-size:'+b.fs+'px;dominant-baseline:central" x="'+b.x+'" y="'+b.cy+'">'+b.t+'</text></g>';
  else s+=(q.ok?'<rect class="okr okm" x="'+(b.x-b.w/2-3)+'" y="'+(b.cy-b.h/2)+'" width="'+(b.w+6)+'" height="'+b.h+'" rx="6"/>':'')+'<text class="lab'+d+'" '+(q.set?'style="font-size:20px;font-weight:800;paint-order:stroke;stroke:var(--surface);stroke-width:5px" ':'')+'x="'+b.x+'" y="'+(b.cy+b.fs*.35)+'">'+b.t+'</text>'});
 SUBG={X,Y,L,DXs,va,vb,box:labs.map(b=>({t:b.t,i:b.q.i,sub:!!b.sub,sol:!!b.sol,set:!!b.q.set,stk:!!b.stk,x:b.x,y:b.cy,w:b.w,h:b.h}))};
 return s+pkS+'</svg>';
}
function pickSub(){pick('sub')} // gleiche Musterliste wie bei den anderen Modi
function sub(key){fbRound('sub',{k:key||'imp'}); // Startwert der Runde (Feedback, 30.11.2026)
 const P=PAT[key||'imp'],R=makeSubRound(P),N=R.pr.length-1,IM=PAT.imp;
 const stages=[{labels:P.labels,lo:0,hi:N,truth:R.mp,t:'Zähle zuerst die Hauptwellen: Tippe auf ihre Wendepunkte im Chart.'}];
 Object.keys(R.sp).forEach(k=>{k=+k;const t=R.sp[k],five=t.length===5,nm=P.waves[k-1];
  stages.push({w:k,nm,five,labels:five?['i','ii','iii','iv','v']:['a','b','c'],lo:R.mp[k-1],hi:R.mp[k],truth:t,
   t:'Zähle jetzt die Subwellen von Welle '+nm+' (grau hinterlegt): Tippe auf ihre Wendepunkte. Sie besteht aus '+(five?'fünf':'drei')+' Wellen, setze auch „'+(five?'v':'c')+'“ an das Ende der Welle (die Hauptbeschriftung steht etwas weiter außen).'});});
 // Ansicht (02.12.2026): Schritt 1 ganzer Chart; Subwellen: die Welle füllt etwa die halbe Breite, daneben etwa die Hälfte des übrigen Charts
 const vfit=g=>{if(!g.w)return{a:0,b:N};const sp=Math.min(N,Math.max(2*(g.hi-g.lo),SUBMIN));let a=(g.lo+g.hi)/2-sp/2;a=Math.max(0,Math.min(N-sp,a));return{a,b:a+sp}};
 const m={s:0,sel:[],tips:0,failed:false,fixed:[],gain:0,vw:vfit(stages[0])};tutCtx('sub',()=>sub(P.key),{R,m,stages});
 const vset=(a,sp)=>{sp=Math.max(SUBMIN,Math.min(N,sp));a=Math.max(0,Math.min(N-sp,a));m.vw={a,b:a+sp}};
 const vzoom=(f,ix)=>{const v=m.vw,sp=v.b-v.a,ns=Math.max(SUBMIN,Math.min(N,sp/f));vset(ix-(ix-v.a)/sp*ns,ns)};
 const fx=()=>m.fixed.map(q=>q.sub?q:{...q,far:m.s>0}); // Hauptbeschriftung rückt in den Subwellen-Schritten nach außen
 // alle Punkte des Schritts, auch beim Ziehen in voller Größe mit Markierung; nur der gezogene ist hervorgehoben (18.11.2026)
 // Seit 03.12.2026 (Lenny, Screenshot): Nach „Prüfen“ standen die eigenen Punkte doppelt im Chart (schon in m.fixed und noch in m.sel),
 // die zweite Kopie wich versetzt aus und sah aus wie eine zweite Zählung. Jetzt kommen sie erst beim „Weiter“ in m.fixed.
 // Richtig: eigene Labels kurz grün umrandet (m.okT). Musterlösung nur nach einem Fehlversuch über den Schalter „Musterlösung zeigen“ (m.sol).
 const cur=g=>{const ok=m.done&&performance.now()<m.okT,so=m.sol&&!m.done?g.truth.map((i,k)=>({i,l:g.labels[k],sol:1})):[];
  return fx().concat(m.sel.map((i,k)=>({i,l:g.labels[k],sub:!!g.w,set:1,ok,drag:k===DRAGK})),so)};
 const solBtn=()=>'<button id="sol" role="switch" aria-checked="'+!!m.sol+'" class="pssw solsw"><span>Musterlösung zeigen</span><i aria-hidden="true"></i></button>';
 const render=fb=>keepView(m,()=>render0(fb)),render0=fb=>{ // keepView: kein Verrutschen beim Punktsetzen (26.11.2026)
  const g=stages[m.s],n=g.labels.length,band=g.w?[g.lo,g.hi]:null;if(!fb)m.sol=false; // ohne Rückmeldung (Punkte geändert) keine Musterlösung
  $('#view').innerHTML='<p class="kick">Subwellen zählen · '+P.title+' · Schritt '+(m.s+1)+' von '+stages.length+'</p><p class="task">'+g.t+' Nächster Punkt: <span class="nextpt">'+(m.sel.length<n?L0(g.labels[m.sel.length]):'fertig')+'</span></p>'+
   '<div class="subzm" role="group" aria-label="Zoom"><span class="mut">'+(matchMedia('(hover:hover)').matches?'Ziehen verschiebt, Mausrad zoomt':'Wischen verschiebt, zwei Finger zoomen')+'</span><button data-sz="fit" aria-label="'+(g.w?'Welle zeigen':'Ganzen Chart zeigen')+'" title="'+(g.w?'Welle zeigen':'Ganzen Chart zeigen')+'">'+ICON.reset+'</button><button data-sz="-" aria-label="Herauszoomen">−</button><button data-sz="+" aria-label="Hineinzoomen">+</button></div>'+
   '<div class="chart"'+(m.done?'':stepAt(m,'s'+m.s))+'>'+drawS(R,cur(g),band,m.vw)+'</div><div class="dock"><button class="p" id="chk" '+(m.sel.length<n||m.done?'disabled':'')+'>Prüfen</button><button id="und" '+(m.done?'disabled':'')+'>Rückgängig</button><button id="rst" '+(m.done?'disabled':'')+'>Neu setzen</button></div><div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
  const svg=$('#svg'),rd=()=>redraw(svg,drawS(R,cur(g),band,m.vw));
  const xIn=cx=>{const r=svg.getBoundingClientRect();return (cx-r.left)/r.width*W},fracAt=cx=>SUBG.va+(xIn(cx)-X0)/SUBG.DXs,
   idxOf=cx=>Math.max(0,Math.min(N,Math.round(fracAt(cx))));
  chTouch(svg); // senkrecht wischen scrollt die Seite, waagerecht verschiebt den Chart, gegriffene Punkte halten die Geste (17.12.2026, Lenny)
  const top=g.w?Math.min(N,g.hi+TOL):N; // der letzte Subpunkt darf auf dem Hauptpunkt liegen
  const bounds=k=>[k>0?m.sel[k-1]+1:(g.w?g.lo+1:0),k<m.sel.length-1?m.sel[k+1]-1:top];
  // Punkt unter dem Finger: solange Punkte fehlen nur sehr nah (16 px), sind alle gesetzt bis 44 px (sonst wischt man den Chart).
  // Seit 18.11.2026 (Lenny): Treffer über die Lage jedes gesetzten Punkts und seines Labels (gleiche Geometrie wie drawS, SUBG). Früher wurden
  // die Labels im SVG abgezählt; der Start hat aber kein Label, daher griff z. B. ein Tipp auf die 2 die 1 („springt zurück“, „aus 2 wird 1“).
  const hitK=(cx,cy)=>{const r=svg.getBoundingClientRect(),sc=r.width/W,px=cx-r.left,py=cy-r.top;let k=-1,best=m.sel.length<n?16:44;
   if(m.sel.length&&!(m.sel.length<n&&idxOf(cx)>m.sel[m.sel.length-1]))m.sel.forEach((i,j)=>{ // Tipp rechts vom letzten Punkt setzt immer einen neuen (am Handy liegen Punkte eng)
    const x=SUBG.X(i),y=SUBG.Y(R.pr[i]),l=SUBG.L[i]||{x,y};if(x<-4||x>W+4)return; // außerhalb der Ansicht
    const d=Math.min(Math.hypot(x*sc-px,y*sc-py),Math.hypot(l.x*sc-px,l.y*sc-py)); // Punkt oder seine Beschriftung
    if(d<best){best=d;k=j}});return k};
  const place=cx=>{if(m.done||m.sel.length>=n)return;const i=idxOf(cx),lo=m.sel.length?m.sel[m.sel.length-1]+1:(g.w?g.lo+1:0);
   if(i<lo||i>top)return render('<span class="warn">'+(g.w?'Der Punkt muss innerhalb der grauen Welle und rechts vom vorherigen liegen.':'Der Punkt muss rechts vom vorherigen liegen.')+'</span>');
   m.sel.push(i);render()};
  // Gesten (02.12.2026, wie „Wie geht es weiter?“): Tipp setzt einen Punkt, Wischen verschiebt (ab 8 px Finger bzw. 5 px Maus),
  // zwei Finger zoomen, Mausrad streckt bzw. staucht die Zeitachse um die Maus (waagerecht wischen verschiebt), Punkt greifen zieht ihn.
  const G={p:new Map(),mode:null};
  svg.onpointerdown=e=>{e.preventDefault();G.p.set(e.pointerId,[e.clientX,e.clientY]);try{svg.setPointerCapture(e.pointerId)}catch(_){}
   if(G.p.size>=2){if(G.mode==='pt'&&DRAG){DRAG();DRAGK=-1}const[p1,p2]=[...G.p.values()];
    G.mode='pinch';G.d0=Math.hypot(p1[0]-p2[0],p1[1]-p2[1])||1;G.v0={...m.vw};G.ix=fracAt((p1[0]+p2[0])/2);return}
   const k=m.done?-1:hitK(e.clientX,e.clientY);
   if(k>=0){G.mode='pt';const mv=ev=>{if(G.mode!=='pt')return;const[lo,hi]=bounds(k),w=idxOf(ev.clientX),nw=Math.max(lo,Math.min(hi,w));
     if(w!==nw)ordHint(); // stoppt an der Grenze, das Label bleibt
     if(nw!==m.sel[k]){m.sel[k]=nw;rd()}};
    svg._hold=true;DRAGK=k;rd();startDrag(svg,e,mv,()=>{svg._hold=false;G.mode=null;DRAGK=-1;render()});return}
   G.mode='tap';G.s=[e.clientX,e.clientY];G.v0={...m.vw};G.tch=e.pointerType!=='mouse'};
  svg.onpointermove=e=>{if(!G.p.has(e.pointerId))return;G.p.set(e.pointerId,[e.clientX,e.clientY]);
   if(G.mode==='pinch'&&G.p.size>=2){const[p1,p2]=[...G.p.values()],d=Math.hypot(p1[0]-p2[0],p1[1]-p2[1])||1,ns=Math.max(SUBMIN,Math.min(N,(G.v0.b-G.v0.a)*G.d0/d));
    vset(G.ix-(xIn((p1[0]+p2[0])/2)-X0)/(W-2*X0)*ns,ns);rd();return} // Mitte zwischen den Fingern bleibt auf derselben Kerze
   if(G.mode==='tap'||G.mode==='pan'){const dx=e.clientX-G.s[0],dy=e.clientY-G.s[1];if(G.mode==='tap'&&Math.hypot(dx,dy)<(G.tch?8:5))return;
    G.mode='pan';const r=svg.getBoundingClientRect(),sp=G.v0.b-G.v0.a;vset(G.v0.a-dx/r.width*W/((W-2*X0)/sp),sp);rd()}};
  const pup=e=>{if(!G.p.delete(e.pointerId))return;const md=G.mode;
   if(md==='pinch'||md==='rest'){G.mode=G.p.size?'rest':null;return}
   if(md==='pt')return; // Ende über startDrag
   G.mode=null;if(md==='tap'&&e.type==='pointerup')place(G.s[0])};
  svg.onpointerup=pup;svg.onpointercancel=pup;
  svg.onwheel=e=>{e.preventDefault();const r=svg.getBoundingClientRect(),sp=m.vw.b-m.vw.a;
   if(Math.abs(e.deltaX)>Math.abs(e.deltaY))vset(m.vw.a+e.deltaX/r.width*W/SUBG.DXs,sp);else vzoom(Math.exp(-e.deltaY*.0015),fracAt(e.clientX));rd()};
  document.querySelectorAll('[data-sz]').forEach(b=>b.onclick=()=>{const z=b.dataset.sz,c=(m.vw.a+m.vw.b)/2;
   if(z==='fit')m.vw=vfit(g);else vzoom(z==='+'?1.5:1/1.5,c);rd()});
  $('#und').onclick=()=>{m.sel.pop();render()};$('#rst').onclick=()=>{m.sel=[];render()};
  $('#chk').onclick=verify;
  const sb=$('#sol');if(sb)sb.onclick=()=>{m.sol=!m.sol;sb.setAttribute('aria-checked',m.sol);rd()};
  if(m.done&&performance.now()<m.okT)setTimeout(()=>{if($('#svg')===svg&&m.done)rd()},m.okT-performance.now()+30); // grüner Rand verschwindet
 };
 const fail=o=>{m.failed=true;if(st.streak)st.streak=0,stats();lsFail(m,{p:P.key,c:lsMini(R.pr,R.mp,P.labels),...o})}; // Lernstand (05.12.2026): Regeln der Subwellen als s:…
 const msg=(h,o)=>{fail(o);render('<p class="bad">Noch nicht ganz.</p>'+h+solBtn())};
 const tipUI=f=>{const r=IM.rules[f[0]],pre='In den Subwellen von Welle '+stages[m.s].nm+': ';
  const lines=['Die Zählung ist noch nicht regelkonform.'];
  if(m.tips>=1)lines.push('Tipp 1: '+pre+mt(r.hint));
  if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Es geht um die Regel „'+mt(r.name)+'“.'+whyLink(f[0],{Q:IM}));
  if(m.tips>=3)lines.push('Tipp 3: '+tagIn(IM,f[0],'','. ')+mt(r.ex));
  render('<p class="bad">Noch nicht ganz.</p>'+lines.map(tipLine).join('')+(m.tips<3?'<button id="tip">Tipp anzeigen</button>':'')+solBtn());
  const t=$('#tip');if(t)t.onclick=()=>{m.tips++;tipUI(f)};
 };
 const tipMain=f=>{const r=P.rules[f[0]];
  const lines=['Die Zählung ist noch nicht regelkonform.'];
  if(m.tips>=1)lines.push('Tipp 1: '+mt(r.hint));
  if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Es geht um die Regel „'+mt(r.name)+'“.'+whyLink(f[0],{Q:P}));
  if(m.tips>=3)lines.push('Tipp 3: '+tagIn(P,f[0],'','. ')+mt(r.ex));
  render('<p class="bad">Noch nicht ganz.</p>'+lines.map(tipLine).join('')+(m.tips<3?'<button id="tip">Tipp anzeigen</button>':'')+solBtn());
  const t=$('#tip');if(t)t.onclick=()=>{m.tips++;tipMain(f)};
 };
 const verify=()=>{
  const g=stages[m.s],n=g.labels.length,main=!g.w;
  // Platzierung ist eine App-Vorgabe: jeder Punkt muss am echten Wendepunkt sitzen (Toleranz TOL Kerzen)
  const bad=m.sel.findIndex((i,k)=>(main?k>0:true)&&Math.abs(i-g.truth[k])>TOL);
  if(bad>=0){
   if(main&&bad===n-1)return msg('<p>'+P.endMsg+'</p>',{w:P.labels[n-1]});
   return msg('<p>Punkt '+g.labels[bad]+' sitzt nicht am relevanten Wendepunkt. Setze ihn an das Hoch bzw. Tief, wo die Bewegung wirklich dreht, nicht an eine kleinere Zwischenspitze.</p>',{w:main?P.labels[bad+(bad?0:1)]:g.nm});}
  let v,f=[],w='';
  if(main){v=norm(P,m.sel.map(i=>R.pr[i]));
   if(P.struct&&!P.struct(v))return msg('<p>'+P.structMsg+'</p>');
   f=hardFails(P,v);if(f.length){fail({x:f,w:lsWave(f[0],P.key)});return tipMain(f)}
   w=warns(P,v).map(id=>lvlNote(P,id)).join('')+P.info(v);
  }else{
   const pts=[g.lo].concat(m.sel),sg=Math.sign(R.pr[g.hi]-R.pr[g.lo]);v=pts.map(i=>sg*(R.pr[i]-R.pr[pts[0]])); // in Richtung der Welle gemessen
   // Diagonale möglich (Impuls Welle 1/5, Zigzag-/Flat-C): Überlappung IMP-3 ist dort kein Fehler, die Diagonalen-Regeln prüft diese Stufe noch nicht
   const diag=(key==='imp'?(g.w===1||g.w===5):key==='dl'?false:P.waves[g.w-1]==='C'),olap=!IM.rules['IMP-3'].ok(v);
   if(g.five){f=hardFails(IM,v).filter(id=>!(diag&&id==='IMP-3'));if(f.length){fail({x:f.map(id=>'s:'+id),w:g.nm});return tipUI(f)}
    if(diag&&olap)w+='<p class="mut">Welle '+g.nm+' überlappt sich: Das wäre nur als Diagonale zulässig (Ending Diagonale in C bzw. Diagonale in Welle 1 oder 5). Die Diagonalen-Regeln prüft diese Stufe noch nicht.</p>';
    w+=warns(IM,v).map(id=>lvlNote(IM,id)).join('');}
   else if(!(v[1]>v[0]&&v[2]<v[1]&&v[3]>v[2]))return msg('<p>Eine dreiteilige Welle läuft a in Richtung der Welle, b dagegen und c wieder in Richtung der Welle. Prüfe die Richtung deiner Punkte.</p>',{w:g.nm});
  }
  m.done=true;m.sol=false;m.okT=performance.now()+2200;const gain=Math.max(2,5-2*m.tips);m.gain+=gain;st.pts+=gain;stats();
  const last=m.s===stages.length-1;
  const done=(main?'Hauptwellen':'Subwellen von Welle '+g.nm)+' regelkonform! +'+gain+' Punkte';
  if(last&&!m.failed){st.streak++;stats();}
  if(last){exSolved(P.key,(m.tt||0)+m.tips);m.ls=lsRec({id:m.ls,p:P.key,r:m.failed||(m.tt||0)+m.tips?'t':'e',fin:true})||m.ls;pathMark('sub')} // Rang: Tipps aller Stufen zusammen; Lernstand
  render('<p class="ok">'+done+'</p>'+w+(last?'<p class="mut">Runde geschafft: '+m.gain+' Punkte.</p>':'')+'<button class="p" id="nxt">'+(last?'Nächster Chart':'Weiter')+'</button>');
  // nächster Schritt: automatisch in die nächste Welle zoomen bzw. schwenken
  $('#nxt').onclick=()=>{if(last)return tutNext(()=>sub(P.key));m.fixed=m.fixed.concat(m.sel.map((i,k)=>({i,l:g.labels[k],sub:!main})));m.s++;m.sel=[];m.tt=(m.tt||0)+m.tips;m.tips=0;m.done=false;m.vw=vfit(stages[m.s]);render();};
 };
 fbReg({k:P.key,get:()=>({s:m.s,sel:m.sel.slice(),fixed:m.fixed}),set:a=>{m.s=a.s;m.sel=a.sel.slice();m.fixed=a.fixed;m.vw=vfit(stages[m.s]);render()}, // Feedback (30.11.2026)
  txt:()=>'Schritt '+(m.s+1)+': '+m.fixed.filter(q=>q.l!=='0').map(q=>q.l+' Kerze '+q.i).concat(m.sel.map((i,k)=>L0(stages[m.s].labels[k])+' Kerze '+i)).join(', ')});
 render();
}
