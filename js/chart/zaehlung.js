/* js/chart/zaehlung.js – Geteilte Zählung live zeichnen (03.12.2026, Lenny). Geteilt wird das Bild ohne Labels plus die Zählung als Daten
   (ocData in js/modi/prognose.js). zlSvg zeichnet Bild, Punkte, Labels, Linien und hervorgehobene Wellen; zlFill setzt alle Platzhalter
   .zl[data-zl] einer Seite (Übersicht, Beitrag, Vorschau beim Verfassen); zlOpen öffnet die Vollbild-Ansicht mit Zoom und Wischen (nur ansehen).
   Darstellung wie in „Eigenen Chart prüfen“: Schreibweise pgTxt/pgLab/PGZL, Farben wlv/wt je Wellengröße, Stapel an gemeinsamen Pivots mit
   labFit (Hoch: größere Welle oben, Tief: größere unten), Sichtbarkeit je Zählung gestaffelt wie in progn (Größe 1 immer, kleinere ab
   18/20/22/24/26 px Wellenbreite im Schnitt und nur, wenn die Größe darüber sichtbar ist). In der Übersicht nur Größe 1. */
const ZLTH=[0,0,18,20,22,24,26],ZLD={}; // ZLD[id] = {D: Daten, url: Bild}
let ZLV=null; // offene Vollbild-Ansicht (Testzugriff ZLS)
// ZLD[id].title = Überschrift im Vollbild, .act = {t, k}: Knopf „Eigene Zählung erstellen“ (glMine mit Quelle k, js/community/galerie.js, 04.12.2026)
// D = Daten, o = {W, H, s (Bildschirmpixel je Bildpixel), ox, oy (Lage der linken oberen Bildecke), url, all (Unterteilungen erlaubt), lt (Text an Linien)}
function zlSvg(D,o){const s=o.s,W=o.W,H=o.H,X=t=>o.ox+(t+.5)*s,Y=p=>o.oy+(D.h-p)*s,f1=v=>(+v).toFixed(1),iw=D.w*s,ih=D.h*s;
 let g='<svg class="zlsvg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Chart mit Wellenzählung">'+
  '<image href="'+esc(o.url)+'" x="'+f1(o.ox)+'" y="'+f1(o.oy)+'" width="'+f1(iw)+'" height="'+f1(ih)+'" preserveAspectRatio="none"/>';
 const band=(a,c)=>(a||[]).forEach(w=>{const x0=X(Math.min(w[0],w[1])),x1=X(Math.max(w[0],w[1]));g+='<rect class="'+c+'" x="'+f1(x0)+'" y="'+f1(o.oy)+'" width="'+f1(Math.max(1,x1-x0))+'" height="'+f1(ih)+'"/>'});
 band(D.ew,'pgeb');band(D.zzw,'pgwb');
 (D.zz||[]).forEach(z=>{g+='<polyline class="pgzz" points="'+z.map(q=>f1(X(q[0]))+','+f1(Y(q[1]))).join(' ')+'"/>'});
 (D.lines||[]).forEach(z=>{const x1=X(z.t),y=Y(z.p);g+='<line class="pgil" x1="'+f1(x1)+'" x2="'+f1(Math.max(x1+30,o.ox+iw))+'" y1="'+f1(y)+'" y2="'+f1(y)+'"/><circle cx="'+f1(x1)+'" cy="'+f1(y)+'" r="3.5" fill="var(--dn)"/>';
  if(o.lt)g+='<text class="lab pgilt" x="'+f1(x1+7)+'" y="'+f1(y+(z.below?14:-6))+'">'+esc(z.txt)+'</text>'});
 const L=c=>Math.max(1,Math.min(PGMAXL,(D.lev||{})[c]||1)),err={},by={};(D.err||[]).forEach(i=>err[i]=1);
 const P=(D.pts||[]).map(a=>({id:a[0],c:a[1],z:a[2],i:a[3],t:+a[4],p:+a[5],lev:L(a[1])})).filter(q=>PGZL[q.z]);P.forEach(q=>(by[q.c]=by[q.c]||[]).push(q));
 // Sichtbarkeit je Zählung (wie progn): von groß nach klein
 const vis={},on={};Object.keys(by).map(Number).sort((a,b)=>L(a)-L(b)).forEach(c=>{const a=by[c].sort((x,y)=>x.t-y.t),n=Math.max(1,a.length-1),avg=a.length>1?(a[a.length-1].t-a[0].t)/n*s:1e9;
  const v=L(c)===1||(o.all&&on[L(c)-1]&&avg>=ZLTH[L(c)]);vis[c]=v;if(v)on[L(c)]=true});
 // Richtung je Pivot: Hoch oder Tief aus Sicht der größten Welle dort (wie progn upK)
 const key=q=>q.t.toFixed(1)+','+q.p.toFixed(1),upK={};
 P.forEach(q=>{if(!q.i)return;const nb=by[q.c].filter(x=>x!==q).sort((a,b)=>Math.abs(a.t-q.t)-Math.abs(b.t-q.t))[0],k=key(q);if(!upK[k]||upK[k].lev>q.lev)upK[k]={lev:q.lev,up:!nb||q.p>=nb.p}});
 // Punkte (unsichtbare Zählungen in der Vollbild-Ansicht als kleiner Marker)
 P.slice().sort((a,b)=>b.lev-a.lev).forEach(q=>{const v=vis[q.c],er=err[q.id];if(!v&&!o.all)return;
  g+='<circle class="'+(er?'':'wpt'+q.lev)+'" cx="'+f1(X(q.t))+'" cy="'+f1(Y(q.p))+'" r="'+(v&&q.i?4.5:2.5)+'" fill="'+(er?'var(--dn)':'var(--accent)')+'" stroke="var(--surface)" stroke-width="1.5"/>'});
 // Labels: je Pivot ein Stapel, kleinste Welle innen, größte außen (labFit); große Wellen zuerst, kleinere weichen aus oder entfallen
 const U={};P.forEach(q=>{if(!q.i||!(vis[q.c]||err[q.id]))return;const qx=X(q.t);if(qx<-6||qx>W+6)return; // Punkt außerhalb der Ansicht: kein Label (sonst stapeln sie sich am Rand)
 const k=key(q),t=pgTxt(q.lev,pgLab(PGZL[q.z],q.i)),c=pgCirc(q.lev);
  (U[k]=U[k]||[]).push({x:X(q.t),py:Y(q.p),t,c,lev:q.lev,er:!!err[q.id],w:c?24:t.length*7.6})});
 const done=[],hit=a=>done.some(b=>Math.abs(b.x-a.x)<(a.w+b.w)/2+3&&Math.abs(b.y-a.y)<(a.c||b.c?22:17)),lo=16,hi=H-4;
 Object.keys(U).map(k=>({k,A:U[k].sort((a,b)=>b.lev-a.lev)})).sort((a,b)=>a.A[a.A.length-1].lev-b.A[b.A.length-1].lev).forEach(({k,A})=>{
  const up=upK[k]?upK[k].up:true,lay=(B,sh)=>labFit(B[0].py+(up?-sh:sh),up,B.map((a,i)=>i?(a.c||B[i-1].c?19:15):(a.c?(up?14:22):(up?12:20))),lo,hi);
  for(let tries=0;tries<2;tries++){let ok=-1,pv=null;for(let n=0;n<8;n++){const ys=lay(A,15*n);if(n&&ys[0]===pv)break;pv=ys[0];if(!A.some((a,i)=>hit({x:a.x,y:ys[i],w:a.w,c:a.c}))){ok=n;break}}
   if(ok<0&&A.some(a=>a.lev>1)){A=A.filter(a=>a.lev===1);if(!A.length)return;continue} // kleinere Labels entfallen, Größe 1 bleibt
   const ys=lay(A,Math.max(0,ok));A.forEach((a,i)=>{a.y=ys[i];a.x=Math.max(a.w/2+4,Math.min(W-a.w/2-4,a.x));done.push(a);
    const fz=a.lev>=4?'font-size:11px;':a.lev===3?'font-size:12px;':'';
    if(a.c)g+='<circle class="pgc1'+(a.er?'':' wlv'+a.lev)+'" cx="'+f1(a.x)+'" cy="'+f1(a.y-4)+'" r="10"/>';
    else g+='<rect class="'+(a.er?'pglbg':'wlv'+a.lev)+'" x="'+f1(a.x-a.w/2-4)+'" y="'+f1(a.y-15)+'" width="'+f1(a.w+8)+'" height="20" rx="6"/>';
    g+='<text class="lab'+(a.c?' l1':'')+(a.er?'':' wt'+a.lev)+'" style="'+fz+(a.er?'fill:var(--dn);':'')+'" x="'+f1(a.x)+'" y="'+f1(a.y)+'" data-lev="'+a.lev+'">'+esc(a.t)+'</text>'});break}});
 return g+'</svg>'}
// Platzhalter füllen: ganzes Bild, Seitenverhältnis bleibt, oben und unten Platz für Labels; Übersicht höchstens 380 px hoch, nur Größe 1
const ZLPAD=26;
function zlFill(root){(root||document).querySelectorAll('.zl[data-zl]').forEach(el=>{const z=ZLD[el.dataset.zl];if(!z)return;const D=z.D,W=Math.max(120,el.clientWidth||300),
  mh=el.classList.contains('zlbig')?Math.max(260,Math.min(innerHeight*.7,760)):el.classList.contains('zlsm')?200:380,s=Math.min(W/D.w,(mh-2*ZLPAD)/D.h),H=Math.round(D.h*s+2*ZLPAD);
 el.innerHTML=zlSvg(D,{W,H,s,ox:(W-D.w*s)/2,oy:ZLPAD,url:z.url,all:false,lt:el.classList.contains('zlbig')});el.dataset.w=W})}
addEventListener('resize',()=>{clearTimeout(zlFill.t);zlFill.t=setTimeout(()=>document.querySelectorAll('.zl[data-zl]').forEach(el=>{if(+el.dataset.w!==el.clientWidth)zlFill(el.parentNode)}),150)});
// Vollbild-Ansicht: Zoom (zwei Finger, Mausrad, + / −), Wischen (ein Finger, Maus), Doppeltipp = hineinzoomen bzw. zurück; keine Bearbeitung
function zlOpen(id){const z=ZLD[id];if(!z)return;zlClose();const D=z.D,ov=document.createElement('div');ov.className='zlv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Zählung im Vollbild');
 ov.innerHTML='<div class="zlvbar"><span class="zlvt">'+esc(z.title||'Zählung')+'</span><span class="mut zlvh">Hineinzoomen zeigt die Subwellen</span><span class="zlvb"><button data-zv="-" aria-label="Herauszoomen">−</button><button data-zv="+" aria-label="Hineinzoomen">+</button><button data-zv="0" aria-label="Ansicht zurücksetzen">'+ICON.reset+'</button><button class="zlvx" data-zv="x" aria-label="Schließen">'+ICON.x+'</button></span>'+(z.act?'<button class="p zlvact" data-zv="m">'+esc(z.act.t)+'</button>':'')+'</div><div class="zlvc"></div>';
 document.body.appendChild(ov);document.documentElement.classList.add('zlvopen');
 const c=ov.querySelector('.zlvc'),V=ZLV={id,ov,s:0,ox:0,oy:0,s0:0};
 const fit=()=>{const W=c.clientWidth,H=c.clientHeight;V.s0=Math.min(W/D.w,(H-2*ZLPAD)/D.h);V.s=V.s0;V.ox=(W-D.w*V.s)/2;V.oy=(H-D.h*V.s)/2};
 const clamp=()=>{const W=c.clientWidth,H=c.clientHeight;V.s=Math.max(V.s0,Math.min(V.s0*16,V.s));const iw=D.w*V.s,ih=D.h*V.s;
  V.ox=iw<=W?(W-iw)/2:Math.max(W-iw,Math.min(0,V.ox));V.oy=ih<=H-2*ZLPAD?(H-ih)/2:Math.max(H-ZLPAD-ih,Math.min(ZLPAD,V.oy))};
 const draw=()=>{clamp();c.innerHTML=zlSvg(D,{W:c.clientWidth,H:c.clientHeight,s:V.s,ox:V.ox,oy:V.oy,url:z.url,all:V.s>V.s0*1.05,lt:true})}; // Startansicht wie die Übersicht (nur Größe 1), Subwellen erst beim Hineinzoomen
 const zoom=(f,px,py)=>{const s1=Math.max(V.s0,Math.min(V.s0*16,V.s*f)),k=s1/V.s;V.ox=px-(px-V.ox)*k;V.oy=py-(py-V.oy)*k;V.s=s1;draw()};
 V.zoom=zoom;V.draw=draw;fit();draw();
 ov.querySelectorAll('[data-zv]').forEach(b=>b.onclick=()=>{const a=b.dataset.zv,W=c.clientWidth/2,H=c.clientHeight/2;if(a==='x')zlClose();else if(a==='m')glMine(z.act.k);else if(a==='0'){fit();draw()}else zoom(a==='+'?1.6:1/1.6,W,H)});
 const P=new Map();let last=null,tap=null,dn=null; // tap: letzter kurzer Tipp ohne Bewegung (Doppeltipp)
 const pos=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,pos(e));last=null;dn=P.size===1?{t:performance.now(),p:pos(e),mv:0}:null});
 c.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),n=pos(e);P.set(e.pointerId,n);if(dn)dn.mv=Math.max(dn.mv,Math.hypot(n[0]-dn.p[0],n[1]-dn.p[1]));
  if(P.size===1){V.ox+=n[0]-o[0];V.oy+=n[1]-o[1];draw()}
  else if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   if(last){V.ox+=mx-last.mx;V.oy+=my-last.my;zoom(d/last.d,mx,my)}last={d,mx,my}}});
 const up=e=>{P.delete(e.pointerId);last=null;if(e.type!=='pointerup'||!dn||P.size)return;const n=performance.now(),q=dn;dn=null;
  if(q.mv>8||n-q.t>350){tap=null;return}if(tap&&n-tap.t<350&&Math.hypot(q.p[0]-tap.p[0],q.p[1]-tap.p[1])<30){tap=null;if(V.s>V.s0*1.05){fit();draw()}else zoom(2.5,q.p[0],q.p[1])}else tap={t:n,p:q.p}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=pos(e);if(!e.ctrlKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){V.ox-=e.deltaX;draw();return}zoom(Math.exp(-e.deltaY*.0022),x,y)},{passive:false});
 V.rs=()=>{fit();draw()};addEventListener('resize',V.rs);V.key=e=>{if(e.key==='Escape'){e.stopPropagation();zlClose()}};addEventListener('keydown',V.key,true);
 ov.querySelector('.zlvx').focus()}
function zlClose(){if(!ZLV)return;removeEventListener('resize',ZLV.rs);removeEventListener('keydown',ZLV.key,true);ZLV.ov.remove();document.documentElement.classList.remove('zlvopen');ZLV=null}
// Testzugriff: Zustand der Vollbild-Ansicht (Maßstab je Startansicht, sichtbare Labels mit Wellengröße und Lage)
const ZLS=()=>ZLV&&{s:ZLV.s/ZLV.s0,labs:[...ZLV.ov.querySelectorAll('text.lab[data-lev]')].map(t=>({t:t.textContent,lev:+t.dataset.lev,x:+t.getAttribute('x'),y:+t.getAttribute('y')}))};
