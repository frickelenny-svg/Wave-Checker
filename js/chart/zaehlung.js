/* js/chart/zaehlung.js – Geteilte Zählung live zeichnen (03.12.2026, Lenny). Geteilt wird das Bild ohne Labels plus die Zählung als Daten
   (ocData in js/modi/prognose.js). zlSvg zeichnet Bild, Punkte, Labels, Linien und hervorgehobene Wellen; zlFill setzt alle Platzhalter
   .zl[data-zl] einer Seite (Übersicht, Beitrag, Chat-Karte, Galerie, Vorschau beim Verfassen); zlOpen öffnet die Vollbild-Ansicht (nur ansehen).
   Darstellung wie in „Eigenen Chart prüfen“: Schreibweise pgTxt/pgLab/PGZL, Farben wlv/wt je Wellengröße, Stapel an gemeinsamen Pivots mit
   labFit (Hoch: größere Welle oben, Tief: größere unten).
   Seit 04.12.2026 (Lenny, Video: fremde Zeichnungen im Bild überdeckten die Zählung, beim Zoomen sammelten sich Labels am Rand):
   · Ohne Zoom die drei größten Wellengrößen (ZLTOP), in Vorschau und Vollbild; kleinere erst beim Hineinzoomen (Vollbild, gestaffelt wie in progn:
     im Schnitt 18/20/22/24/26 px Wellenbreite und die Größe darüber sichtbar). Passt ein Stapel nicht ohne Überlappung, entfällt zuerst die kleinste Größe.
   · Vollbild mit der Steuerung von „Eigenen Chart prüfen“: Mausrad = Zeitachse strecken/stauchen um die Maus, Strg/Cmd + Mausrad und + / − =
     Zoom, Ziehen = verschieben, zwei Finger = Zoom, „Ansicht zurücksetzen“, Doppelklick = hinein bzw. zurück. Zeit und Preis eigener Maßstab (sx, sy).
   · Streifen „↔ Zeitachse ziehen“ unter der Chartfläche (axStrip/axDrag aus js/chart/zeichnen.js, dieselbe Komponente wie „Eigenen Chart prüfen“):
     Finger bzw. Maus nach rechts strecken, nach links stauchen, Doppeltipp = Startansicht (vor allem für Handy und iPad).
   · Regler „Original ausblenden“ 0–100 % (wie „Bild blasser“, localStorage waveChecker.zlFade): weiße Fläche über dem Bild, darüber die
     nachgezeichneten Kerzen (Verlauf der Bilderkennung, path_data) und die Zählung; ab 50 % helle Farben auch im dunklen Design (.zlw).
   · Punkte außerhalb der Ansicht (auch oben/unten) bekommen kein Label. Plaketten im Stapel 22 px auseinander (20 px hoch; vorher 15 px, sie lagen
     übereinander), zwischen Stapeln mindestens 2 px Luft. Ausweichen: gezeichnet wird jetzt die geprüfte Lage (15 px je Schritt; vorher nur 1 px je Schritt).*/
const ZLAX=26,ZLTH=[0,0,18,20,22,24,26],ZLTOP=3,ZLD={},ZLFK='waveChecker.zlFade'; // ZLD[id] = {D: Daten, url: Bild, path: Verlauf, pathLoad: () => Promise(Verlauf)}
let ZLV=null; // offene Vollbild-Ansicht (Testzugriff ZLS)
// Bild kopieren bzw. teilen im Vollbild: tbZlGo (js/ui/bild-teilen.js, 23.12.2026)
// ZLD[id].title = Überschrift im Vollbild, .act = {t, k}: Knopf „Eigene Zählung erstellen“ (glMine mit Quelle k, js/community/galerie.js, 04.12.2026)
const zlFadeGet=()=>{const v=+localStorage.getItem(ZLFK);return v>=0&&v<=100?v:0};
// Verlauf (path_data wie glPathOut) für das Zeichnen der Kerzen lesen; passt er nicht zur Zählung (Breite), null
function zlPath(d,w){try{if(!d||!d.hi||d.w!==w)return null;const hi=glUnB64(d.hi,Int16Array),lo=glUnB64(d.lo,Int16Array);if(hi.length!==w||lo.length!==w)return null;
  return{hi,lo,man:d.man?glUnB64(d.man,Uint8Array):new Uint8Array(w),cdl:d.cdl?d.cdl.map(a=>({a:a[0],b:a[1],xc:a[2],hi:a[3],lo:a[4],o:a[5],c:a[6],up:!!a[7]})):null}}catch(_){return null}}
// Kerzen wie ocCandles in progn: erkannte Kerzen je einmal, sonst (Linienchart, nachgezeichnete Spalten) Gruppen von G Spalten; steigend gefüllt, fallend Umriss
function zlCandles(PA,w,X,Yr,sx,W){const f1=v=>v.toFixed(1),G=Math.max(1,Math.ceil(3/sx)),CD=PA.cdl,t0=Math.floor(-X(-.5)/sx)-2,t1=t0+Math.ceil(W/sx)+4;let wk='',up='',dn='',pc=null;
 const manIn=(a,b)=>{for(let x=a;x<=b;x++)if(PA.man[x])return true;return false};
 if(CD)CD.forEach(k=>{if(k.b<t0||k.a>t1||manIn(k.a,k.b))return;const cx=X(k.xc);wk+='M'+f1(cx)+' '+f1(Yr(k.hi)-.5)+'V'+f1(Yr(k.lo)+.5);
  if(k.o===null||k.c===null)return;const kw=Math.max(1,(k.b-k.a+1)*sx),x0=X(k.a-.5),yt=Yr(Math.min(k.o,k.c)),yb=Yr(Math.max(k.o,k.c)),hh=Math.max(1,yb-yt),
   r='M'+f1(k.b>k.a?x0:cx-kw/2)+' '+f1(yt-(yb-yt<1?.5:0))+'h'+f1(kw)+'v'+f1(hh)+'h'+f1(-kw)+'z';if(k.up)up+=r;else dn+=r});
 const g0=Math.max(0,Math.floor(t0/G)),g1=Math.min(Math.floor((w-1)/G),Math.ceil(t1/G)),bw=Math.max(1,G*sx*.7);
 for(let x=g0*G-1;x>=0;x--)if(PA.hi[x]>=0){pc=(PA.hi[x]+PA.lo[x])/2;break}
 for(let g=g0;g<=g1;g++){let h=1e9,l=-1,cl=null;for(let x=g*G;x<Math.min(w,g*G+G);x++)if(PA.hi[x]>=0&&(!CD||PA.man[x])){h=Math.min(h,PA.hi[x]);l=Math.max(l,PA.lo[x]);cl=(PA.hi[x]+PA.lo[x])/2}
  if(cl===null)continue;const op=pc===null?cl:Math.max(h,Math.min(l,pc)),cx=X((g*G+Math.min(w,g*G+G)-1)/2);pc=cl;wk+='M'+f1(cx)+' '+f1(Yr(h)-.5)+'V'+f1(Yr(l)+.5);
  const yt=Yr(Math.min(op,cl)),yb=Yr(Math.max(op,cl)),r='M'+f1(cx-bw/2)+' '+f1(yt-(yb-yt<1?.5:0))+'h'+f1(bw)+'v'+f1(Math.max(1,yb-yt))+'h'+f1(-bw)+'z';if(cl<=op)up+=r;else dn+=r}
 return '<g class="occ zlcd"><path class="occw" d="'+wk+'"/><path class="occu" d="'+up+'"/><path class="occd" d="'+dn+'"/></g>'}
// D = Daten, o = {W, H, sx, sy (Bildschirmpixel je Bildpixel waagerecht/senkrecht; alt: s für beide), ox, oy (linke obere Bildecke), url,
//   all (gezoomt: Größen über ZLTOP nach Wellenbreite), lt (Text an Linien), fade (0–1, weiße Fläche), path (zlPath, Kerzen auf der weißen Fläche)}
function zlSvg(D,o){const sx=o.sx||o.s,sy=o.sy||o.s,W=o.W,H=o.H,X=t=>o.ox+(t+.5)*sx,Y=p=>o.oy+(D.h-p)*sy,f1=v=>(+v).toFixed(1),iw=D.w*sx,ih=D.h*sy,fd=Math.max(0,Math.min(1,o.fade||0));
 let g='<svg class="zlsvg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Chart mit Wellenzählung">'+
  '<image href="'+esc(o.url)+'" x="'+f1(o.ox)+'" y="'+f1(o.oy)+'" width="'+f1(iw)+'" height="'+f1(ih)+'" preserveAspectRatio="none"/>';
 if(fd>0){g+='<rect class="zlfade" x="0" y="0" width="'+W+'" height="'+H+'" fill="#FFFFFF" opacity="'+fd+'"/>';
  if(o.path)g+='<g opacity="'+Math.min(1,fd*1.6).toFixed(2)+'">'+zlCandles(o.path,D.w,X,r=>o.oy+(r+.5)*sy,sx,W)+'</g>'}
 const band=(a,c)=>(a||[]).forEach(w=>{const x0=X(Math.min(w[0],w[1])),x1=X(Math.max(w[0],w[1]));g+='<rect class="'+c+'" x="'+f1(x0)+'" y="'+f1(o.oy)+'" width="'+f1(Math.max(1,x1-x0))+'" height="'+f1(ih)+'"/>'});
 band(D.ew,'pgeb');band(D.zzw,'pgwb');
 (D.zz||[]).forEach(z=>{g+='<polyline class="pgzz" points="'+z.map(q=>f1(X(q[0]))+','+f1(Y(q[1]))).join(' ')+'"/>'});
 // Grenzlinien (20.12.2026, Lenny): dünn und dezent, ohne Text (der steht als Tooltip daran); nur die größte Wellengröße (lev, ältere Daten ohne lev: alle)
 const LS=D.lines||[],l0=Math.min(...LS.map(z=>z.lev||1));
 LS.filter(z=>(z.lev||1)===l0).forEach(z=>{const x1=X(z.t),y=Y(z.p);g+='<g><title>'+esc(tx(z.txt))+'</title><line class="pgil oc" x1="'+f1(x1)+'" x2="'+f1(Math.max(x1+30,o.ox+iw))+'" y1="'+f1(y)+'" y2="'+f1(y)+'"/><circle cx="'+f1(x1)+'" cy="'+f1(y)+'" r="2.5" fill="var(--dn)"/></g>'});
 const L=c=>Math.max(1,Math.min(PGMAXL,(D.lev||{})[c]||1)),err={},by={};(D.err||[]).forEach(i=>err[i]=1);
 const P=(D.pts||[]).map(a=>({id:a[0],c:a[1],z:a[2],i:a[3],t:+a[4],p:+a[5],lev:L(a[1])})).filter(q=>PGZL[q.z]);P.forEach(q=>(by[q.c]=by[q.c]||[]).push(q));
 // Sichtbarkeit je Zählung: Größe 1–ZLTOP immer (die drei größten), kleinere nur gezoomt, breit genug und mit sichtbarer Größe darüber
 const vis={},on={};Object.keys(by).map(Number).sort((a,b)=>L(a)-L(b)).forEach(c=>{const a=by[c].sort((x,y)=>x.t-y.t),n=Math.max(1,a.length-1),avg=a.length>1?(a[a.length-1].t-a[0].t)/n*sx:1e9;
  const v=L(c)<=ZLTOP||(o.all&&on[L(c)-1]&&avg>=ZLTH[L(c)]);vis[c]=v;if(v)on[L(c)]=true});
 // Richtung je Pivot: Hoch oder Tief aus Sicht der größten Welle dort (wie progn upK)
 const key=q=>q.t.toFixed(1)+','+q.p.toFixed(1),upK={};
 P.forEach(q=>{if(!q.i)return;const nb=by[q.c].filter(x=>x!==q).sort((a,b)=>Math.abs(a.t-q.t)-Math.abs(b.t-q.t))[0],k=key(q);if(!upK[k]||upK[k].lev>q.lev)upK[k]={lev:q.lev,up:!nb||q.p>=nb.p}});
 // Punkte (unsichtbare Zählungen im gezoomten Vollbild als kleiner Marker)
 P.slice().sort((a,b)=>b.lev-a.lev).forEach(q=>{const v=vis[q.c],er=err[q.id];if(!v&&!o.all)return;
  g+='<circle class="'+(er?'':'wpt'+q.lev)+'" cx="'+f1(X(q.t))+'" cy="'+f1(Y(q.p))+'" r="'+(v&&q.i?4.5:2.5)+'" fill="'+(er?'var(--dn)':'var(--accent)')+'" stroke="var(--surface)" stroke-width="1.5"/>'});
 // Labels: je Pivot ein Stapel, kleinste Welle innen, größte außen (labFit); große Wellen zuerst, kleinere weichen aus oder entfallen
 const U={};P.forEach(q=>{if(!q.i||!(vis[q.c]||err[q.id]))return;const qx=X(q.t),qy=Y(q.p);if(qx<-6||qx>W+6||qy<-6||qy>H+6)return; // außerhalb der Ansicht: kein Label
  const k=key(q),t=pgTxt(q.lev,pgLab(PGZL[q.z],q.i)),c=pgCirc(q.lev);
  const w=c?24:t.length*7.6;(U[k]=U[k]||[]).push({x:Math.max(w/2+4,Math.min(W-w/2-4,qx)),py:qy,t,c,lev:q.lev,er:!!err[q.id],w})}); // am Rand nach innen, vor der Prüfung auf Überlappung
 const done=[],hit=a=>done.some(b=>Math.abs(b.x-a.x)<(a.w+b.w)/2+10&&Math.abs(b.y-a.y)<(a.c||b.c?24:22)),lo=16,hi=H-8; // Kreis reicht 6 px unter die Grundlinie, dazu der Rand (27.12.2026, vorher unten angeschnitten)
 Object.keys(U).map(k=>({k,A:U[k].sort((a,b)=>b.lev-a.lev)})).sort((a,b)=>a.A[a.A.length-1].lev-b.A[b.A.length-1].lev).forEach(({k,A})=>{
  const up=upK[k]?upK[k].up:true,lay=(B,sh)=>labFit(B[0].py+(up?-sh:sh),up,B.map((a,i)=>i?(a.c||B[i-1].c?24:22):(a.c?(up?14:22):(up?12:20))),lo,hi);
  for(;;){let ok=-1,pv=null;const nm=A.some(a=>a.lev>1)?3:8;for(let n=0;n<nm;n++){ // Subwellen weichen höchstens 30 px aus (sonst stehen sie weit weg vom Punkt)
   const ys=lay(A,15*n);if(n&&ys[0]===pv)break;pv=ys[0];if(!A.some((a,i)=>hit({x:a.x,y:ys[i],w:a.w,c:a.c}))){ok=n;break}}
   if(ok<0&&A.some(a=>a.lev>1)){const mx=Math.max(...A.map(a=>a.lev));A=A.filter(a=>a.lev<mx);if(!A.length)return;continue} // zuerst entfällt die kleinste Größe; Größe 1 bleibt
   const ys=lay(A,15*Math.max(0,ok));A.forEach((a,i)=>{a.y=ys[i];done.push(a);
    const fz=a.lev>=4?'font-size:11px;':a.lev===3?'font-size:12px;':'';
    if(a.c)g+='<circle class="pgc1'+(a.er?'':' wlv'+a.lev)+'" cx="'+f1(a.x)+'" cy="'+f1(a.y-4)+'" r="10"/>';
    else g+='<rect class="'+(a.er?'pglbg':'wlv'+a.lev)+'" x="'+f1(a.x-a.w/2-4)+'" y="'+f1(a.y-15)+'" width="'+f1(a.w+8)+'" height="20" rx="6"/>';
    g+='<text class="lab'+(a.c?' l1':'')+(a.er?'':' wt'+a.lev)+'" style="'+fz+(a.er?'fill:var(--dn);':'')+'" x="'+f1(a.x)+'" y="'+f1(a.y)+'" data-lev="'+a.lev+'">'+esc(a.t)+'</text>'});break}});
 return g+'</svg>'}
// Charts robuster zeichnen (02.01.2027, Lenny): Jeder Chart steht für sich. Lässt sich eine Zählung nicht zeichnen, bleibt ihr Bild ohne Labels, alle anderen
// Charts der Seite sind davon unabhängig. zlDraw: ganz → ohne nachgezeichnete Kerzen → nur das Bild. zlDim: Maße des Bilds (ohne brauchbare Maße 16:9).
const ZLMAXP=3000,zlDim=D=>D&&D.w>0&&D.h>0&&D.w<1e5&&D.h<1e5?D:{w:1600,h:900,pts:[]}; // ZLMAXP: mehr Punkte kann die App nicht speichern
function zlDraw(D,o){const only={w:D.w,h:D.h,pts:[]};
 for(const [d,x] of [[Array.isArray(D.pts)&&D.pts.length>ZLMAXP?only:D,o],[D,{...o,path:null}],[only,{...o,path:null}]])try{return zlSvg(d,x)}catch(e){console.warn('[Chart] vereinfacht gezeichnet:',e&&e.message)}
 return ''}
// Platzhalter füllen: ganzes Bild, Seitenverhältnis bleibt, oben und unten Platz für Labels; Übersicht höchstens 380 px hoch
const ZLPAD=26;
// Vorschau (Feed, Galerie, seit 20.12.2026, Lenny): wie die große Ansicht gezeichnet (Bezugsbreite RW) und als Ganzes verkleinert, damit Labels auf ihren Punkten
// bleiben und Schrift, Kreise und Linien mitschrumpfen (vorher volle Schriftgröße auf kleiner Fläche: zu groß, überlappend, über den Rand). Nichts ragt hinaus.
function zlFill(root){(root||document).querySelectorAll('.zl[data-zl]').forEach(el=>{const z=ZLD[el.dataset.zl];if(!z)return;const D=zlDim(z.D),W=Math.max(120,el.clientWidth||300),big=el.classList.contains('zlbig'),
  mh=big?Math.max(260,Math.min(innerHeight*.7,760)):el.classList.contains('zlsm')?200:380,s=Math.min(W/D.w,(mh-2*ZLPAD)/D.h),H=Math.round(D.h*s+2*ZLPAD),
  k=big?1:W/Math.max(W,Math.min(720,W*2.2)),RW=W/k,RH=H/k;
 let g=zlDraw(D,{W:RW,H:RH,s:s/k,ox:(RW-D.w*s/k)/2,oy:ZLPAD/k,url:z.url,all:false});
 if(k<1)g=g.replace(/^<svg class="zlsvg" width="[^"]*" height="[^"]*"/,'<svg class="zlsvg zlpre" width="'+W+'" height="'+H+'" overflow="hidden"');
 el.innerHTML=g;el.dataset.w=W})}
addEventListener('resize',()=>{clearTimeout(zlFill.t);zlFill.t=setTimeout(()=>document.querySelectorAll('.zl[data-zl]').forEach(el=>{if(+el.dataset.w!==el.clientWidth)zlFill(el.parentNode)}),150)});
// Vollbild-Ansicht (nur ansehen, keine Bearbeitung). Steuerung wie „Eigenen Chart prüfen“ (zoomX/zoomAt/clampSc), siehe Kopfkommentar.
function zlOpen(id){const z=ZLD[id];if(!z)return;zlClose();const D=zlDim(z.D),ov=document.createElement('div');ov.className='zlv';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Zählung im Vollbild');
 const fv=zlFadeGet();
 ov.innerHTML='<div class="zlvbar"><span class="zlvt">'+esc(z.title||'Zählung')+'</span><span class="mut zlvh">Mausrad streckt die Zeitachse, Strg + Mausrad zoomt, Ziehen verschiebt</span>'+
  '<span class="zlvb"><button data-zv="0" aria-label="Ansicht zurücksetzen" title="Ansicht zurücksetzen">'+ICON.reset+'</button><button data-zv="-" aria-label="Herauszoomen">−</button><button data-zv="+" aria-label="Hineinzoomen">+</button><button class="zlvx" data-zv="x" aria-label="Schließen">'+ICON.x+'</button></span>'+
  '<label class="zlvf"><span>Original ausblenden</span><input type="range" min="0" max="100" step="5" value="'+fv+'" aria-label="Original ausblenden in Prozent"><output class="zlvfv">'+fv+' %</output></label>'+
  '<span class="mut zlvnp" hidden>Für diesen Chart gibt es keine nachgezeichneten Kerzen.</span>'+
  '<button class="zlvimg" data-zv="i">'+tbZlT()+'</button>'+ // PNG mit Labels, ganzes Bild unabhängig vom Zoom (23.12.2026, Lenny)
  (z.act?'<button class="p zlvact" data-zv="m">'+esc(z.act.t)+'</button>':'')+'</div><div class="zlvc"></div><svg class="zlax" height="'+ZLAX+'" aria-label="Zeitachse ziehen"></svg>';
 document.body.appendChild(ov);document.documentElement.classList.add('zlvopen');
 const c=ov.querySelector('.zlvc'),V=ZLV={id,ov,sx:0,sy:0,ox:0,oy:0,s0:0,fade:fv/100,path:z.path?zlPath(z.path,D.w):null,pl:null};
 const fit=()=>{const W=c.clientWidth,H=c.clientHeight;V.s0=Math.min(W/D.w,(H-2*ZLPAD)/D.h);V.sx=V.sy=V.s0;V.ox=(W-D.w*V.sx)/2;V.oy=(H-D.h*V.sy)/2};
 // Grenzen: nie kleiner als die Startansicht; verschieben nur, wo durch Zoom mehr Bild da ist, bis zur Bildkante (Rand für Labels oben/unten)
 const clamp=()=>{const W=c.clientWidth,H=c.clientHeight;V.sx=Math.max(V.s0,Math.min(V.s0*40,V.sx));V.sy=Math.max(V.s0,Math.min(V.s0*16,V.sy));const iw=D.w*V.sx,ih=D.h*V.sy;
  V.ox=iw<=W?(W-iw)/2:Math.max(W-iw,Math.min(0,V.ox));V.oy=ih<=H-2*ZLPAD?(H-ih)/2:Math.max(H-ZLPAD-ih,Math.min(ZLPAD,V.oy))};
 const loadPath=()=>{if(V.path||V.pl||!(V.fade>0))return;if(!z.pathLoad){np();return}V.pl=z.pathLoad().then(d=>{V.path=zlPath(d,D.w);z.path=d||null;V.pd=true;if(ZLV===V){np();draw()}},()=>{V.pd=true;if(ZLV===V)np()})};
 const np=()=>{const e=ov.querySelector('.zlvnp');if(e)e.hidden=!(V.fade>0)||!!V.path||(!!z.pathLoad&&!V.pd)};
 const ax=ov.querySelector('.zlax'),AXS={last:0};
 const draw=()=>{clamp();c.classList.toggle('zlw',V.fade>=.5);const aw=c.clientWidth;if(+ax.dataset.w!==aw){ax.setAttribute('width',aw);ax.setAttribute('viewBox','0 0 '+aw+' '+ZLAX);ax.innerHTML=axStrip(aw,ZLAX,ZLAX);ax.dataset.w=aw}
  c.innerHTML=zlDraw(D,{W:c.clientWidth,H:c.clientHeight,sx:V.sx,sy:V.sy,ox:V.ox,oy:V.oy,url:z.url,all:V.sx>V.s0*1.05,lt:true,fade:V.fade,path:V.path})};
 // f = Faktor; ax = nur Zeitachse (Mausrad ohne Taste)
 const zoom=(f,px,py,ax)=>{const x1=Math.max(V.s0,Math.min(V.s0*40,V.sx*f)),kx=x1/V.sx;V.ox=px-(px-V.ox)*kx;V.sx=x1;
  if(!ax){const y1=Math.max(V.s0,Math.min(V.s0*16,V.sy*f)),ky=y1/V.sy;V.oy=py-(py-V.oy)*ky;V.sy=y1}draw()};
 V.zoom=zoom;V.draw=draw;fit();draw();loadPath();np();
 const rg=ov.querySelector('.zlvf input'),ro=ov.querySelector('.zlvfv');
 rg.oninput=()=>{V.fade=+rg.value/100;ro.textContent=rg.value+' %';try{localStorage.setItem(ZLFK,rg.value)}catch(_){}loadPath();np();draw()};
 ov.querySelectorAll('[data-zv]').forEach(b=>b.onclick=()=>{const a=b.dataset.zv,W=c.clientWidth/2,H=c.clientHeight/2;if(a==='x')zlClose();else if(a==='m')glMine(z.act.k);else if(a==='i')tbZlGo(id);else if(a==='0'){fit();draw()}else zoom(a==='+'?1.6:1/1.6,W,H)});
 const P=new Map();let last=null,tap=null,dn=null; // tap: letzter kurzer Tipp ohne Bewegung (Doppeltipp)
 const pos=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;c.setPointerCapture(e.pointerId);P.set(e.pointerId,pos(e));last=null;dn=P.size===1?{t:performance.now(),p:pos(e),mv:0,mouse:e.pointerType==='mouse'}:null});
 c.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),n=pos(e);P.set(e.pointerId,n);if(dn)dn.mv=Math.max(dn.mv,Math.hypot(n[0]-dn.p[0],n[1]-dn.p[1]));
  if(P.size===1){V.ox+=n[0]-o[0];V.oy+=n[1]-o[1];draw()}
  else if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   if(last){V.ox+=mx-last.mx;V.oy+=my-last.my;zoom(d/last.d,mx,my)}last={d,mx,my}}});
 const up=e=>{P.delete(e.pointerId);last=null;if(e.type!=='pointerup'||!dn||P.size)return;const n=performance.now(),q=dn;dn=null;
  if(q.mv>(q.mouse?5:8)||n-q.t>350){tap=null;return}if(tap&&n-tap.t<350&&Math.hypot(q.p[0]-tap.p[0],q.p[1]-tap.p[1])<30){tap=null;if(V.sx>V.s0*1.05||V.sy>V.s0*1.05){fit();draw()}else zoom(2.5,q.p[0],q.p[1])}else tap={t:n,p:q.p}};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 ax.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();const px=e.clientX-c.getBoundingClientRect().left,x0=V.sx,o0=V.ox;
  axDrag(e,{st:AXS,move:f=>{V.sx=Math.max(V.s0,Math.min(V.s0*40,x0*f));V.ox=px-(px-o0)*V.sx/x0;draw()},reset:()=>{fit();draw()}})});
 // Mausrad: ohne Taste nur die Zeitachse um die Maus, waagerecht verschieben (Trackpad), Strg/Cmd (auch Trackpad-Zusammenziehen) = Zoom in alle Richtungen
 c.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=pos(e),k=e.deltaMode===1?16:1;if(!e.ctrlKey&&!e.metaKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){V.ox-=e.deltaX*k;draw();return}
  zoom(Math.exp(-e.deltaY*k*.0022),x,y,!(e.ctrlKey||e.metaKey))},{passive:false});
 V.rs=()=>{fit();draw()};addEventListener('resize',V.rs);
 V.key=e=>{if(e.key==='Escape'){e.stopPropagation();zlClose();return}if(e.target&&e.target.tagName==='INPUT')return;const W=c.clientWidth/2,H=c.clientHeight/2;
  if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.6,W,H)}else if(e.key==='-'){e.preventDefault();zoom(1/1.6,W,H)}else if(e.key==='0'){e.preventDefault();fit();draw()}};addEventListener('keydown',V.key,true);
 ov.querySelector('.zlvx').focus()}
function zlClose(){if(!ZLV)return;removeEventListener('resize',ZLV.rs);removeEventListener('keydown',ZLV.key,true);ZLV.ov.remove();document.documentElement.classList.remove('zlvopen');ZLV=null}
// Testzugriff: Zustand der Vollbild-Ansicht (Maßstab je Startansicht waagerecht s/sx und senkrecht sy, Lage, Ausblenden, Kerzen, sichtbare Labels)
const ZLS=()=>ZLV&&{s:ZLV.sx/ZLV.s0,sx:ZLV.sx/ZLV.s0,sy:ZLV.sy/ZLV.s0,ox:ZLV.ox,oy:ZLV.oy,fade:ZLV.fade,path:!!ZLV.path,white:ZLV.ov.querySelector('.zlvc').classList.contains('zlw'),
 candles:ZLV.ov.querySelectorAll('.zlcd path').length?(ZLV.ov.querySelector('.zlcd .occw').getAttribute('d').match(/M/g)||[]).length:0,
 labs:[...ZLV.ov.querySelectorAll('text.lab[data-lev]')].map(t=>({t:t.textContent,lev:+t.dataset.lev,x:+t.getAttribute('x'),y:+t.getAttribute('y')}))};
