/* js/modi/prognose.js – Modus „Wie geht es weiter?“ (progn, Leicht und Schwer) und die Zähl-Ansicht von „Eigenen Chart prüfen“ (progn({img})).
   Eine einzige große Funktion, weil alle Teile denselben Zustand teilen. Reihenfolge innen: Ansicht und Zoom (zoomAt, zoomX,
   clampSc), Bild (imFit, imClamp, ocG, ocCandles), Einrasten (imgSnap, snapPt, wantOf), Unterteilung prüfen (ocZig, ocFit,
   ocSub), Zeichnen (pic, render), Gesten (bindChart), Prüfung (frCheck, frSeries, imgVerify), Export (ocPng),
   Zählen (frAdd, frStartSub, frTap, frDel), Oberfläche (frRender, toolBar, tipUI, verify).
   Dazu Gestenzustand (PGS = Testzugriff, PGTAPT, GEST).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Erlaubte Unterteilungen beim PRÜFEN (28.12.2026, Lenny): wie PGSUB, dazu Double Zigzag (W-X-Y) in Welle 1, 3 und 5 der Diagonalen (Leading nur in der Form
// 3-3-3-3-3), nie die Dreifache Form. PGSUB selbst bleibt unverändert: Es steuert den Generator (soll die seltene Form nicht erzeugen) und steckt im Bündel
// der Edge Function marathon. PGSUB.dlW/dbW/deW (mit PGTER): dieselbe Tabelle für evalQ, das über den Musterschlüssel nachschlägt (pgMitWXY).
const PGCHK=(()=>{const w=V=>V.map((l,i)=>i%2||!l.includes('zig')?l:[...l,'dz']),o={...PGSUB};['dl','db','de'].forEach(k=>{o[k]=PGSUB[k].map(w);PGSUB[k+'W']=o[k];PGTER[k+'W']=PGTER[k]});return o})();
const pgMitWXY=Q=>PGSUB[Q.key+'W']?{...Q,key:Q.key+'W'}:Q;
// Faustregel dazu: Welle w (Label) ist selbst als W-X-Y gezählt und regelkonform; imp = im Muster ist dort auch ein Impuls üblich (Leading Diagonale)
const pgWxyTxt=(w,imp)=>satz(imp?'Welle {0} ist hier ein Double Zigzag. Das ist erlaubt, aber selten. Üblich ist ein Zigzag oder ein Impuls.':'Welle {0} ist hier ein Double Zigzag. Das ist erlaubt, aber selten. Üblich ist ein einfaches Zigzag.',w);
let PGS=null; // Stand der laufenden Runde (liest der automatische Dauertest)
let PGTAPT=-1e9; // Zeitpunkt des letzten Touch-Tipps im Prognose-Chart. Der Browser schickt danach noch einen Click an das Element, das dann
// unter dem Finger liegt; nach dem Neuaufbau der Seite kann das ein Knopf sein. Solche Clicks (bis 400 ms danach, außerhalb des Charts) werden verschluckt.
addEventListener('click',e=>{if(performance.now()-PGTAPT<400&&e.isTrusted&&!(e.target.closest&&e.target.closest('#svg'))){e.stopPropagation();e.preventDefault()}},true);
let GEST=null; // Aufräumfunktion der laufenden Wisch-/Tipp-Geste im Prognose-Chart
// arg: leer = alle Muster; sonst ein Muster oder mehrere mit Komma (von „Prognose üben“ aus einem Kapitel). lvl: 'leicht' oder 'schwer'.
// Chart (DESIGN.md Abschnitt 11): groß, länger als der Bildschirm und seitlich verschiebbar, Kerzen in vier Zeiteinheiten, drei Wellenebenen.
// Wischen auf freier Fläche verschiebt, Tippen setzt einen Punkt, ein gesetzter Punkt wird nur verschoben, wenn man direkt auf ihm ansetzt.
// Leicht: der sichtbare Verlauf ist beschriftet, man setzt nur fort. Schwer: erst den sichtbaren Verlauf selbst zählen (Ebene 1 und 2), dann fortsetzen.
function progn(arg,lvl){
 if(lvl!=='leicht'&&lvl!=='schwer'){ // zuerst die Schwierigkeit wählen
  $('#view').innerHTML='<div class="card tutpre"><p class="kick">Wie geht es weiter?</p><h2>Wie schwer?</h2>'+
   '<p><button class="p" data-pl="leicht">Leicht</button> <span class="mut">Der sichtbare Verlauf ist in allen Wellengrößen beschriftet. Du setzt nur fort.</span></p>'+
   '<p><button class="p" data-pl="schwer">Schwer</button> <span class="mut">Keine Beschriftung: Du zählst frei, so grob oder fein du willst, und setzt mindestens die nächste Welle in die Zukunftszone. Die Wellengröße ergibt sich aus der Verschachtelung, in beliebiger Reihenfolge: Liegt eine Zählung in einer Welle einer anderen, ist sie eine Größe kleiner.</span></p></div>';
  document.querySelectorAll('[data-pl]').forEach(b=>{b.onclick=()=>{tutSet('progn',{a:arg||null,l:b.dataset.pl});progn(arg,b.dataset.pl)};lockTap(b)});
  tutPre('progn',()=>progn(arg));window.scrollTo(0,0);return} // „So geht's“ in der Vorstufe (05.12.2026, Lenny)
 // „Eigenen Chart prüfen“ (20.11.2026, Lenny): arg = {img} → statt erzeugter Kerzen das zugeschnittene Bild. Zeit = Bildspalte (t = 0 … w-1),
 // Preis = Pixelhöhe von unten (p = h - Zeile - 0,5, immer linear). Keine Zukunftszone, keine Zeiteinheiten, keine Punkte oder Ränge.
 const IMG=arg&&typeof arg==='object'&&arg.img?arg.img:null;if(IMG&&!IMG.path)ocPath(IMG);
 // EW-Marathon (09.12.2026, Lenny): arg = {mt:{P, R, cut0, tryR}} → Runde aus dem Wochen-Seed (js/marathon/wertung.js), jede Prüfung geht an den Server
 const MT=!IMG&&arg&&typeof arg==='object'&&arg.mt?arg.mt:null;
 const ST=!!(IMG&&arg.still); // still (23.12.2026, Lenny): nur Bild und Kurzfassung einer gespeicherten Zählung (tbJob, js/ui/bild-teilen.js), ohne Seite, Lernstand, Statistik
 if(!ST)fbRound(IMG?'own':lvl==='schwer'?'progn-schwer':'progn',IMG?{}:{a:MT?null:arg||null,l:lvl},!!IMG); // Startwert der Runde (Feedback, 30.11.2026)
 const pool=IMG?['imp']:MT?[MT.P.key]:arg?String(arg).split(','):Object.keys(PAT),key=pool[Math.floor(Math.random()*pool.length)],P=PAT[key],R=IMG?{o:[],h:[],l:[],c:[],pr:[0,IMG.h],N:IMG.w-1,mp:[0,IMG.w-1],piv:[],tree:{kids:null},T0:0}:MT?MT.R:pgData(P);
 const cuts=P.waves.length===5?[2,3,4]:[2],cut0=MT?MT.cut0:cuts[Math.floor(Math.random()*cuts.length)],c0=IMG?IMG.w-1:R.mp[cut0],N=R.N;
 // Zählung des sichtbaren Teils: lab = Beschriftung der Ebene 1, t/p = Hauptpunkte, vk = Unterteilung je Welle, wp[w] = Punkte der Welle w
 // (Start, Teilpunkte, Ende), sub = Beschriftung der Ebenen 2 und 3. Leicht: die erzeugte Zählung. Schwer: die des Spielers, nach dem Prüfen.
 const truthCount=()=>pgTruth(P,R,cut0); // seit 09.12.2026 in js/modi/prognose-pruefen.js
 let CNT=lvl==='leicht'?truthCount():null; // Schwer: keine Vorgabe, frei zählen (FR)
 // FR.pts: Punkte mit Zählung c; FR.ac = Zählung, die gerade fortgesetzt wird (null: das nächste Tippen beginnt eine neue), FR.cn = Zähler der Zählungen
 // FR.cm[c] = {lev, par, pk}: feste Wellengröße je Zählung (seit 12.11.2026), par/pk = gewählte übergeordnete Zählung und Welle (sonst aus der Lage)
 // FR.pw = {c,k}: ausgewählte übergeordnete Welle, die die nächste Zählweise unterteilt
 // FR.md: Werkzeug 'draw' (Zeichnen: jeder Tipp setzt einen Punkt) oder 'sel' (Auswählen: Punkte wählen, verschieben, löschen)
 const FR=lvl==='schwer'?{pts:[],n:0,cn:0,ac:null,z:'N',i:0,sel:null,pw:null,cm:{},md:'draw',err:{},errs:[],tips:0,done:false}:null;
 const fseed=Math.random()*1e4,hrn=i=>{const x=Math.sin((i+fseed)*12.9898)*43758.5453;return 2*(x-Math.floor(x))-1}; // fester Zufall je Stunde (Prognose-Kerzen)
 const m={ch:{},pts:[],tips:0,failed:false,done:false,chErr:false,shown:false,lines:[],cz:null,cs:null,cw:[],cfail:0,cntShown:false};
 const fam=()=>pgFam(CNT); // Muster mit derselben Beschriftung (js/modi/prognose-pruefen.js)
 const waves=()=>pgWaves(CNT); // fehlende Hauptwellen (1 = erste Welle)
 // Ansicht: W×H in Bildschirmpixeln, BW Pixel je Kerze, tf Stunden je Kerze, sc = wie weit der Chart nach links geschoben ist.
 // Die Zukunftszone endet bei Stunde ZE: Platz für gut das Anderthalbfache des echten Rests, mindestens die halbe Musterlänge.
 const mob=innerWidth<=600,TP=IMG?54:26,BP=IMG?26:30; /* Bild: unten ein Streifen zum Strecken/Stauchen (24.11.2026) */let BW=5,ZE=IMG?c0:c0+Math.round(Math.max(1.6*(N-c0),.5*(N-R.mp[0])));
 const s0=CNT&&R.ctx?R.ctx.mp[0]:R.mp[0]; // Leicht: ab dem Start der Vorgeschichte (seit 09.12.2026 ganz gezählt)
 const pat=R.pr.slice(s0,c0+1),patLo=Math.min(...pat),patHi=Math.max(...pat),patRg=patHi-patLo; // sichtbarer Teil des Musters
 let W=0,H=0,sc=null,tf=24,yr=[0,1],fbLast,peek=null,FRVIS={}; // FRVIS: Sichtbarkeit je Zählung beim letzten Zeichnen (Test)
 let HOST=null;const pgcEl=()=>HOST||$('#pgc'); // still: Chartfläche außerhalb der Seite
 const size=()=>{W=Math.max(280,pgcEl().clientWidth);if(!H&&IMG){const ph=W*IMG.h/IMG.w; /* Bild füllt die Fläche (25.11.2026) */H=TP+BP+Math.round(Math.max(220,Math.min(ph,mob?innerHeight*.6:Math.min(700,innerHeight*.68))))} // Bild: Höhe nach Seitenverhältnis
  if(!H)H=mob?Math.max(340,Math.round(innerHeight*.52)):Math.max(380,Math.min(620,Math.round(innerHeight*.58)))};
 const EP=24; // Innenabstand links und rechts (px): Start-Ansicht beginnt nicht direkt am Rand
 const half=()=>(mob?.5:.45)*W,clampSc=x=>IMG?Math.max(0,Math.min(IMG.w*BW-W,x)) /* Bild: Kanten nie in der Fläche */:Math.max(-Math.max(EP,W/2-BW/2),Math.min(Math.max(0,(ZE+.5)*BW/tf-W/2),x)) /* seit 13.11.2026: jede Kerze lässt sich bis in die Mitte wischen */,homeSc=()=>clampSc((c0+.5)*BW/tf-half()); // Grundstellung: Ende des Verlaufs etwa in der Mitte
 // Ansicht je Zeiteinheit (seit 12.11.2026, Lenny): VW[tf] = {BW, sc, yr}. Die Preisachse ist fest (ganzes Muster + Luft für die Prognose)
 // und ändert sich nur durch Zoom oder wenn ein Punkt an den Rand gesetzt bzw. gezogen wird (grow). Wischen ändert den Maßstab nie.
 const VW={},tA=Math.max(0,s0-Math.round(.04*(c0-s0))); // tA: linker Rand der Start-Ansicht, kurz vor dem Muster (Leicht: vor der Vorgeschichte)
 // Bild (25.11.2026, Lenny): Die Startansicht füllt die Chartfläche ganz aus (Breite W, Höhe von TP bis H-BP; nur bei sehr hohen bzw. flachen Bildern
 // leicht gestreckt). Kleiner geht es nicht, verschieben nur, wo durch Zoom bzw. Strecken mehr Bild da ist; die Bildkanten rutschen nie in die Fläche.
 const imFit=()=>W/IMG.w; // Bildschirmpixel je Bildspalte in der Startansicht
 const imClamp=()=>{BW=Math.max(BW,imFit());sc=clampSc(sc);const sp=Math.min(yr[1]-yr[0],IMG.h),a=Math.max(0,Math.min(IMG.h-sp,yr[0]));yr=[a,a+sp]};
 const ocG=()=>IMG.G0||(IMG.G0=Math.max(1,Math.round(Math.max((IMG.cw||3)*imFit(),2)/imFit()))); // Bildspalten je gezeichneter Kerze für Rückfall und Nachgezeichnetes: fest aus der Startansicht
 // (seit 26.11.2026 nicht mehr je Zoom: die Anzahl der Kerzen ändert sich beim Strecken nie)
 // Seit 26.11.2026 (Lenny): erkannte Kerzen 1:1 (IMG.cdl: gleiche Stelle, Hoch, Tief, Körper, Richtung); Zoom ändert nur Breite und Abstand. Spalten-
 // gruppen mit fester Breite (ocG) nur im Rückfall (keine Kerzen gefunden) und für nachgezeichnete Stellen.
 const ocCandles=()=>{const PA=IMG.path,G=ocG(),Yr=r=>Y(IMG.h-r-.5),g0=Math.max(0,Math.floor(Tof(0)/G)-1),g1=Math.min(Math.floor((IMG.w-1)/G),Math.ceil(Tof(W)/G)+1);
  let wk='',up='',dn='',pc=null;const bw=Math.max(1,G*BW*.7),f1=v=>v.toFixed(1),CD=IMG.cdl,manIn=(a,b)=>{for(let x=a;x<=b;x++)if(PA.man[x])return true;return false};
  if(CD){const t0=Tof(0)-2,t1=Tof(W)+2;CD.forEach(k=>{if(k.b<t0||k.a>t1||manIn(k.a,k.b))return;const cx=X(k.xc);wk+='M'+f1(cx)+' '+f1(Yr(k.hi)-.5)+'V'+f1(Yr(k.lo)+.5);
    if(k.o===null||k.c===null)return;const kw=Math.max(1,(k.b-k.a+1)*BW),x0=X(k.a-.5),yt=Yr(Math.min(k.o,k.c)),yb=Yr(Math.max(k.o,k.c)),hh=Math.max(1,yb-yt),
     r='M'+f1(k.b>k.a?x0:cx-kw/2)+' '+f1(yt-(yb-yt<1?.5:0))+'h'+f1(kw)+'v'+f1(hh)+'h'+f1(-kw)+'z';if(k.up)up+=r;else dn+=r})}
  // Eröffnung der ersten sichtbaren Kerze: Schluss der letzten Spalte mit Verlauf davor
  for(let x=g0*G-1;x>=0;x--)if(PA.hi[x]>=0){pc=(PA.hi[x]+PA.lo[x])/2;break}
  for(let g=g0;g<=g1;g++){let h=1e9,l=-1,cl=null;for(let x=g*G;x<Math.min(IMG.w,g*G+G);x++)if(PA.hi[x]>=0&&(!CD||PA.man[x])){h=Math.min(h,PA.hi[x]);l=Math.max(l,PA.lo[x]);cl=(PA.hi[x]+PA.lo[x])/2}
   if(cl===null)continue;const op=pc===null?cl:Math.max(h,Math.min(l,pc)),cx=X((g*G+Math.min(IMG.w,g*G+G)-1)/2);pc=cl;
   wk+='M'+f1(cx)+' '+f1(Yr(h)-.5)+'V'+f1(Yr(l)+.5);
   const yt=Yr(Math.min(op,cl)),yb=Yr(Math.max(op,cl)),hh=Math.max(1,yb-yt),r='M'+f1(cx-bw/2)+' '+f1(yt-(yb-yt<1?.5:0))+'h'+f1(bw)+'v'+f1(hh)+'h'+f1(-bw)+'z';
   if(cl<=op)up+=r;else dn+=r} // Zeile kleiner = höher: steigend
  return'<g clip-path="url(#pgclip)" class="occ"><path class="occw" d="'+wk+'"/><path class="occu" d="'+up+'"/><path class="occd" d="'+dn+'"/></g>'};
 // Unsichere Stellen der Kerzensuche (25.11.2026, Lenny): orange hinterlegt, damit man dort gezielt nachzeichnet; Nachgezeichnetes gilt als geklärt
 const ocUns=()=>{let r='',m='';const yT=Y(IMG.h),yB=Y(0);ocUnsR(IMG).forEach(([a,b])=>{let x0=X(a-.5),x1=X(b+.5);if(x1-x0<6){const c=(x0+x1)/2;x0=c-3;x1=c+3}if(x1<0||x0>W)return;
   r+='<rect x="'+x0.toFixed(1)+'" y="'+yT.toFixed(1)+'" width="'+(x1-x0).toFixed(1)+'" height="'+(yB-yT).toFixed(1)+'"/>';m+='<rect class="ocunm" x="'+x0.toFixed(1)+'" y="'+(yB-6).toFixed(1)+'" width="'+(x1-x0).toFixed(1)+'" height="6"/>'});
  return r?'<g clip-path="url(#pgclip)" class="ocun">'+r+m+'</g>':''}; // ganze Bildhöhe blass, unten ein kräftiger Streifen; mindestens 6 px breit
 const bwFit=h=>IMG?imFit():(W-2*EP)/((ZE-tA)/h+2),bwMin=()=>IMG?imFit():Math.max(.5,W/(ZE/tf+2)),bwMax=()=>IMG?Math.max(8,imFit()*12):Math.max(60,bwFit(tf)*1.01);
 let baseY=null; // gemeinsame Grundachse: sichtbares Muster + Luft für die Prognose
 const yBase=()=>{if(!baseY){let lo=patLo-(FR?.8:.5)*patRg,hi=patHi+(FR?.8:.5)*patRg;room().forEach(p=>{lo=Math.min(lo,p);hi=Math.max(hi,p)});const pad=(hi-lo)*.04;baseY=[lo-pad,hi+pad]}return baseY.slice()};
 const startView=h=>{if(IMG){BW=imFit();sc=0;yr=[0,IMG.h];baseY=yr.slice();return} // Bild füllt die Fläche
  const bw=Math.min(40,bwFit(h));if(bw>=1){BW=bw;sc=clampSc((tA+.5)*BW/h-EP)}else{BW=2;sc=homeSc()}yr=yBase()};
 const saveV=()=>{VW[tf]={BW,sc,yr:yr.slice()}};
 const loadV=h=>{tf=h;const v=VW[h];if(v){BW=v.BW;sc=clampSc(v.sc);yr=v.yr.slice()}else startView(h)};
 // Achse so erweitern, dass Preis p mit etwas Rand im Bild liegt (alle Zeiteinheiten); verkleinert nie
 const grow=p=>{if(IMG)return;const f=v=>{const s=v[1]-v[0],m=.08*s;if(p>v[1]-m)v[1]=p+m;if(p<v[0]+m)v[0]=p-m};f(yr);Object.values(VW).forEach(v=>f(v.yr));if(baseY)f(baseY)};
 // Zoomen um Bildpunkt (px, py): Zeit und Preis unter dem Finger bzw. der Maus bleiben stehen
 const zoomAt=(f,px,py)=>{const nb=Math.max(bwMin(),Math.min(bwMax(),BW*f)),g=nb/BW;if(Math.abs(g-1)<1e-4)return;const t=Tof(px),p=Pof(py),sp=Math.min(6*(yBase()[1]-yBase()[0]),(yr[1]-yr[0])/g),r=(py-TP)/(H-TP-BP);
  BW=nb;sc=clampSc((t+.5)*BW/tf-px);yr=[p+r*sp-sp,p+r*sp]};
 // Nur die Zeitachse strecken/stauchen (seit 13.11.2026, Lenny): Kerzenbreite ändern, die Zeit unter px bleibt stehen, Preisachse unverändert
 // Seit 24.11.2026 auch im Bild (Lenny): Bild, Kerzen, Punkte und Labels hängen alle an X/Y und strecken sich gemeinsam
 const zoomX=(f,px)=>{const nb=Math.max(bwMin(),Math.min(bwMax(),BW*f));if(Math.abs(nb/BW-1)<1e-4)return;const t=Tof(px);BW=nb;sc=clampSc((t+.5)*BW/tf-px)};
 const resetX=()=>{if(IMG){startView(1);return}const bw=Math.min(40,bwFit(tf)),t=Tof(W/2);BW=Math.max(bwMin(),bw>=1?bw:2);sc=clampSc((t+.5)*BW/tf-W/2)}; // Doppeltipp auf die Zeitachse: Breite der Start-Ansicht
 const zoomedY=()=>yr[1]-yr[0]<.97*(yBase()[1]-yBase()[0]); // hineingezoomt: dann darf man auch senkrecht verschieben
 const panY=dy=>{const d=dy*(yr[1]-yr[0])/(H-TP-BP);yr=[yr[0]+d,yr[1]+d]};
 const X=t=>(t+.5)*BW/tf-sc,Tof=x=>(x+sc)*tf/BW-.5,Y=p=>TP+(yr[1]-p)/(yr[1]-yr[0])*(H-TP-BP),Pof=y=>yr[1]-(y-TP)/(H-TP-BP)*(yr[1]-yr[0]);
 // Rechtes Ende der Zukunftszone (seit 11.12.2026, Lenny): die graue Zone reicht immer bis an den rechten Rand des Charts, also mindestens bis ZE und so weit, wie man sieht
 const ZR=()=>IMG?c0:Math.max(ZE,Tof(W));
 // Kerzen der Zeiteinheit: aus den Stundenkerzen zusammengefasst (all = mit dem wahren Rest, sonst nur bis zum Abbruch)
 const AG={},agg=all=>{const id=tf+(all?'a':'v');if(AG[id])return AG[id];const n=all?N:c0,o=[],h=[],l=[],c=[];
  for(let i=0;i<=n;i++){const g=Math.floor(i/tf);if(o[g]===undefined){o[g]=R.o[i];h[g]=R.h[i];l[g]=R.l[i]}else{if(R.h[i]>h[g])h[g]=R.h[i];if(R.l[i]<l[g])l[g]=R.l[i]}c[g]=R.c[i]}
  return AG[id]={o,h,l,c}};
 // Prognose-Kerzen (seit 11.11.2026, Lenny): Stundenwerte von der letzten echten Kerze durch die eigenen Prognose-Punkte (zeitlich sortiert),
 // mit leichtem Rauschen (Brownsche Brücke, fester Zufall je Stunde, damit nichts flackert). Zwischen zwei Punkten bleibt der Kurs in deren
 // Preisspanne, so ist jeder Punkt das Hoch bzw. Tief seiner Kerze. Zusammengefasst wie agg, gezeichnet als gestrichelte Umrisse.
 const fcNodes=()=>FR?FR.pts.filter(q=>q.t>c0+.5).map(q=>({t:q.t,p:q.p})).sort((a,b)=>a.t-b.t):m.pts.map(q=>({t:q.x,p:q.p}));
 let FC={};
 const fcAgg=nodes=>{const id=tf+':'+nodes.map(q=>q.t.toFixed(2)+','+q.p).join(';');if(FC.id===id)return FC.a;
  const v=[],sl=[],sh=[];let pt={t:c0,p:R.c[c0]};
  nodes.forEach(q=>{const t1=Math.round(q.t);if(t1<=pt.t)return; // zweiter Punkt in derselben Stunde: übergehen
   const n=t1-pt.t,d=q.p-pt.p,lo=Math.min(pt.p,q.p),hi=Math.max(pt.p,q.p),w=[0];let s=0;
   for(let j=1;j<=n;j++){s+=hrn(pt.t+j);w.push(s)}
   const br=w.map((x,j)=>x-j/n*s),mx=Math.max(...br.map(Math.abs))||1,amp=.16*Math.abs(d);
   for(let j=1;j<=n;j++){const i=pt.t+j;v[i]=Math.max(lo,Math.min(hi,pt.p+d*j/n+br[j]/mx*amp));sl[i]=lo;sh[i]=hi}
   pt={t:t1,p:q.p}});
  const o=[],h=[],l=[],c=[];
  for(let i=c0+1;i<v.length;i++){const op=i>c0+1?v[i-1]:R.c[c0],cl=v[i],wk=Math.abs(hrn(i*7.3))*.04*(sh[i]-sl[i]);
   const hh=Math.min(sh[i],Math.max(op,cl)+wk),ll=Math.max(sl[i],Math.min(op,cl)-wk),g=Math.floor(i/tf);
   if(o[g]===undefined){o[g]=op;h[g]=hh;l[g]=ll}else{if(hh>h[g])h[g]=hh;if(ll<l[g])l[g]=ll}c[g]=cl}
  FC={id,a:{o,h,l,c}};return FC.a};
 // Preisachse fest (siehe VW); fitY erweitert nur, z. B. für eine Stelle, die PGS.show ins Bild holt
 const fitY=()=>{if(peek!==null){grow(peek);peek=null}};
 const truthPlan=()=>{const o=[];for(let k=cut0+1;k<P.labels.length;k++){const kid=R.tree.kids&&R.tree.kids[k-1];
  o.push({k,kind:kid?PGKOF[kid.key]:'ABC',pts:R.piv.filter(q=>q.lev===2&&q.w1===k).sort((a,b)=>a.t-b.t).map(q=>({t:q.t,p:q.p}))})}return o};
 PGS={share:()=>{if(!IMG||!FR||!FR.done||!IMG.res)return null;const b=ocPng(),r=ocRaw();return Promise.all([b,r]).then(([blob,raw])=>({blob,res:IMG.res,live:{raw,data:ocData(),path:glPathOut(IMG)}}))}, /* „Warum?“ → Community-Frage (05.12.2026, Lenny): geprüfte eigene Zählung wie „In Community teilen“ */data:()=>ocData(),his:()=>({u:HIS.u.length,r:HIS.r.length}),undo:()=>frUndo(),redo:()=>frRedo(),vis:()=>({...FRVIS}),P,R,cut:cut0,m,lvl,img:IMG,ocG:()=>IMG?ocG():0,setOCF:v=>{OCF=v},X:t=>X(t),Y:p=>Y(p),plot:()=>({W,H:H-BP}),tf:()=>tf,setTf:h=>{const b=document.querySelector('[data-tf="'+h+'"]');if(b)b.click()},truth:truthPlan,FR:()=>FR,mode:()=>FR&&FR.md,fadd:(z,i,t,p,c)=>{const r=frAdd(z,i,t,p,c);frRender();return r},levels:()=>{const o={};frSeries().forEach(S=>o[S.c]=S.lev);return o},fc:()=>fcAgg(fcNodes()),lbx:()=>LBX.slice(),snapAt:(px,py,o)=>snapPt(px,py,o),ring:()=>SNAPR,
  view:()=>({BW,sc,yr:yr.slice(),tf,W,H}),Tof:x=>Tof(x),Pof:y=>Pof(y),zoom:(f,px,py)=>{zoomAt(f,px,py);saveV();redraw($('#svg'),pic())},
  show:(t,p)=>{sc=clampSc((t+.5)*BW/tf-W/2);peek=p===undefined?null:p;fitY();redraw($('#svg'),pic())}}; // show: Stelle (und Preis) ins Bild holen
 if(!IMG&&!MT)tutCtx(lvl==='schwer'?'progn-schwer':'progn',()=>progn(arg,lvl));
 const segs=()=>pgSegs(CNT,m.ch,m.pts); // geplante Wellen (js/modi/prognose-pruefen.js, 09.12.2026)
 const cur=()=>{for(const g of segs())if(g.pts.length<g.n)return{k:g.k,kind:g.kind,n:g.n,have:g.pts.length};const k=waves().find(k=>!m.ch[k]);return k?{k,needChar:true}:null};
 const mainP=()=>pgMainP(CNT,segs()); // Hauptpunkte: gezählt + fertig geplante Wellen (js/modi/prognose-pruefen.js)
 const room=()=>{if(!CNT||m.done)return[];const c=cur();if(!c)return[];const mp=mainP(),k=c.k,Lj=j=>Math.abs(mp[j]-mp[j-1]),d=-Math.sign(mp[k-1]-mp[k-2])||1,b=fam()[0].key;
  const f=/^(imp|dl|db|de)$/.test(b)?[0,0,Lj(1),3.5*Lj(1),Lj(3),2.618*Math.abs(mp[3]-mp[0])][k]:/^(zig|fr|fe|fru)$/.test(b)?[0,0,1.618*Lj(1),2.618*Lj(1)][k]:
   /^tr/.test(b)?1.618*Lj(k-1):[0,0,Lj(1),2.618*Lj(1),Lj(3),1.618*Lj(1)][k];
  const F=f||Lj(k-1),s0=mp[k-1];
  // Ziel in Wellenrichtung, dazu etwas Platz gegen die Richtung (Teilwellen dürfen über den Start hinauslaufen, z. B. B eines Expanded Flat),
  // der Start selbst und alle schon geplanten Punkte, damit der Maßstab beim Weiterplanen nicht springt
  return[s0,s0+d*1.45*F,s0-d*.8*F] /* 45 % Reserve über die Zielzone hinaus, für überschießende Teilwellen */.concat(m.pts.map(q=>q.p),m.pts.slice(-1).map(q=>q.p+d*.3*F))};
 // Einrasten (Neubau 16.11.2026, Lenny): Ein Punkt springt beim Setzen und Ziehen auf das nächstgelegene Wendehoch bzw. Wendetief der
 // Kerzen der aktuellen Zeiteinheit (lokales Hoch/Tief: höchste bzw. tiefste Kerze in einem Fenster von ±K Kerzen, mindestens ±1 und
 // mindestens ca. 18 px am Handy bzw. 8 px am PC), nicht mehr auf irgendeine Kerze in der Nähe.
 // Reihenfolge: 1) bestehende Punkte (gemeinsame Pivots) im Fangbereich, 2) Zukunftszone: frei, 3) Wendepunkte im Fangbereich
 // (Handy 40 px, PC 15 px; want = 'h' nur Hochs, 'l' nur Tiefs, 'H'/'L' nur bevorzugt, sonst das nächste von beiden), 4) sonst Hoch bzw. Tief der Kerze unter dem
 // Finger. alt (PC, Alt gedrückt): frei platzieren. tmin: nur rechts davon. self: der Punkt, der gezogen wird (rastet nicht auf sich
 // selbst oder seine eigene Zählung ein). Ergebnis {t, p, kind: 'pt' | 'piv' | 'cdl' | 'free'}; t ist die Stunde des Extrems in der Kerze.
 const hourOf=(g,hi,tn)=>{let b=-1;const a=g*tf,e=Math.min(c0,a+tf-1);for(let i=a;i<=e;i++){if(b<0){b=i;continue}const v=hi?R.h[i]:-R.l[i],w=hi?R.h[b]:-R.l[b],ci=R.c[i]===(hi?R.h[i]:R.l[i]),cb=R.c[b]===(hi?R.h[b]:R.l[b]);if(v>w||(v===w&&(ci!==cb?ci:Math.abs(i-tn)<Math.abs(b-tn))))b=i}return b}; // gleich hoch: zuerst die Kerze, die am Extrem schließt (die Wendekerze), dann die nächste am Finger
 // Einrasten im Bild (Eigenen Chart prüfen; seit 23.11.2026 auf dem erkannten Kursverlauf IMG.path, Lenny), ohne KI: Profil je Bildspalte
 // (höchstes bzw. tiefstes Pixel von Kerzen oder Linie, siehe ocPath, nachgezeichnete Stellen eingeschlossen). Ein Docht-Hoch ist eine
 // Spalte, die in ±K Spalten (am Handy ca. 18 px, am PC 8 px) am höchsten reicht; gleich hohe Nachbarspalten zählen als eine (Mitte).
 // Wie beim Einrasten auf Kerzen: im Fangbereich (Handy/iPad 40 px, PC 15 px) das nächste Wendehoch bzw. -tief am Finger, markante
 // (über eine breite Strecke das Extrem) mit Bonus bis 27 px, Richtung aus wantOf. Kein Treffer: der Punkt bleibt, wo getippt.
 const imgSnap=(px,py,o)=>{const PA=IMG.path,w=IMG.w,h=IMG.h,rad=o.touch?40:15,R=Math.max(2,Math.round(rad/BW)),cx=Math.round(Tof(px)),
   free={t:Math.max(0,Math.min(c0,Tof(px))),p:Pof(Math.max(4,Math.min(H-BP-2,py))),kind:'free'};
  if(o.tmin!==undefined&&!(free.t>o.tmin))free.t=o.tmin+.02;if(o.tmax!==undefined&&!(free.t<o.tmax))free.t=o.tmax-.02;
  let x0=cx-R,x1=cx+R;if(o.tmin!==undefined)x0=Math.max(x0,Math.floor(o.tmin)+1);if(o.tmax!==undefined)x1=Math.min(x1,Math.ceil(o.tmax)-1);
  x0=Math.max(0,x0);x1=Math.min(w-1,x1);if(x0>x1)return free;
  const K=Math.max(1,Math.ceil((o.touch?18:8)/BW)),M2=Math.ceil(60/BW);
  const find=hi=>{const A=hi?PA.hi:PA.lo,val=x=>x<0||x>=w||A[x]<0?-1e9:hi?-A[x]:A[x],out=[];
   for(let x=x0;x<=x1;x++){if(A[x]<0)continue;const v=val(x);if(x>x0&&val(x-1)===v)continue; // nur der Anfang einer flachen Spitze
    let e=x;while(e+1<w&&val(e+1)===v)e++;let ok=true;for(let j=x-K;j<=e+K&&ok;j++)if(val(j)>v)ok=false;if(!ok)continue;
    let wl=0,wr=0;while(wl<M2&&x-wl-1>=0&&val(x-wl-1)<=v)wl++;while(wr<M2&&e+wr+1<w&&val(e+wr+1)<=v)wr++;
    const t=Math.round((x+e)/2);if((o.tmin!==undefined&&!(t>o.tmin))||(o.tmax!==undefined&&!(t<o.tmax)))continue;
    const p=h-A[x]-.5,d=Math.hypot(X(t)-px,Y(p)-py);if(d>rad*1.5)continue;
    out.push({t,p,kind:'img',hl:hi?'h':'l',s:d-.3*Math.min(90,((x-wl-1<0?M2:wl)+(e+wr+1>=w?M2:wr))*BW)-(o.want===(hi?'H':'L')?14:0)})}
   return out};
  const want=o.want,all=(want==='l'?[]:find(true)).concat(want==='h'?[]:find(false));
  IMG.cand=all; // Testzugriff: Kandidaten des letzten Einrastens
  if(!all.length)return free;all.sort((a,b)=>a.s-b.s);const r=all[0];
  // erkannte Kerze (26.11.2026): Punkt auf ihren Docht (Zeit) und ihr Hoch bzw. Tief; nachgezeichnete Stellen bleiben spaltengenau
  const k=IMG.cdl&&!PA.man[r.t]&&IMG.cdl.find(q=>q.a<=r.t&&r.t<=q.b);if(k&&!((o.tmin!==undefined&&!(k.xc>o.tmin))||(o.tmax!==undefined&&!(k.xc<o.tmax))))return{...r,t:k.xc,p:h-(r.hl==='h'?k.hi:k.lo)-.5};return r};
 // Nachzeichnen (23.11.2026): Strich glätten (gleitendes Mittel über 3 Messpunkte) und Spalte für Spalte in den Verlauf schreiben.
 // Mehrere Werte in einer Spalte (Hin und Her): oben und unten wie bei einer Kerze. Markiert als nachgezeichnet (man).
 const ocApply=S=>{if(S.length<2)return;const PA=IMG.path,w=IMG.w,h=IMG.h,sm=S.map((q,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)];return{t:(a.t+q.t+b.t)/3,p:(a.p+q.p+b.p)/3}});
  sm[0]=S[0];sm[sm.length-1]=S[S.length-1];const hi={},lo={};
  for(let i=1;i<sm.length;i++){const a=sm[i-1],b=sm[i],xa=Math.round(Math.min(a.t,b.t)),xb=Math.round(Math.max(a.t,b.t));
   for(let x=Math.max(0,xa);x<=Math.min(w-1,xb);x++){const f=b.t===a.t?1:(x-a.t)/(b.t-a.t),p=a.p+(b.p-a.p)*Math.max(0,Math.min(1,f)),r=Math.max(0,Math.min(h-1,Math.round(h-p-.5)));
    hi[x]=hi[x]===undefined?r:Math.min(hi[x],r);lo[x]=lo[x]===undefined?r:Math.max(lo[x],r)}}
  Object.keys(hi).forEach(x=>{PA.hi[x]=hi[x];PA.lo[x]=lo[x];PA.man[x]=1})};
 let TRS=null,SPK=false; // TRS: Strich, der gerade nachgezeichnet wird; SPK: Leertaste gehalten (Bild: Ziehen verschiebt, auch beim Nachzeichnen)
 // ---- Unterteilung prüfen (23.11.2026, Lenny): Für jede gezählte Welle ohne eigene Unterteilung sucht ein ZigZag-Filter die Wendepunkte im
 // erkannten Verlauf (feine Schwelle: 4 % der Wellenlänge). Daraus wird eine Auswahl gesucht, die eine Unterteilung ergibt, die die Welle laut
 // Regelwerk haben darf (PGSUB) und die die harten Regeln dieses Teilmusters erfüllt: Hoch und Tief wechseln sich ab, jede Teilwelle ist
 // mindestens 8 % der Welle lang, jeder gewählte Wendepunkt ist das Extrem seiner beiden Teilwellen (bis auf 3 % der Welle, ocFit). Gibt es keine, folgt ein
 // Warnsignal (keine harte Regel) mit den Wendepunkten des ZigZag-Filters (Schwellen 5 % bis 35 %) gestrichelt im Chart. Zeigt die Welle
 // weniger Schwünge, als ihre Unterteilung braucht (z. B. zu wenige Kerzen), wird sie nicht beurteilt.
 let OCNZ=.02; // ab dieser Kerzenspanne (Anteil der Welle) gilt die automatische Unterteilung als unsicher (20.12.2026)
 let OCF=1.5; // Größenordnung (ocFit): 1,5 = höchstens 5 % Fehlalarme im Strukturtest (Stand 23.11.2026)
 const OCZZ=[.05,.075,.1,.125,.15,.2,.25,.3,.35];
 // Seit 20.12.2026 (Lenny, Gold-Chart von ElliottWaveSpot: Fünfer-Unterteilung in Welle 3 nicht gefunden, nachgezeichnet schon): Bei vielen Kerzen mit großer
 // Spanne sah der ZigZag schon innerhalb einer Kerze (Hoch der einen Spalte, Tief der nächsten) eine Gegenbewegung. Jetzt wendet er nie innerhalb der Kerze,
 // die das Extrem gesetzt hat (ocCix: Kerze je Spalte, nachgezeichnete Spalten zählen einzeln). sm: geglätteter Verlauf (ocSmooth) statt Hoch/Tief.
 const ocCix=()=>{if(IMG.cix&&IMG.cix.cd===IMG.cdl)return IMG.cix;const c=new Int32Array(IMG.w).fill(-1);(IMG.cdl||[]).forEach((k,i)=>{for(let x=k.a;x<=k.b;x++)c[x]=i});c.cd=IMG.cdl;return IMG.cix=c};
 const ocZig=(ta,tb,pa,pb,thr,sm)=>{const PA=IMG.path,h=IMG.h,cx=ocCix(),z=[{t:ta,p:pa}];let dir=Math.sign(pb-pa)||1,ex={t:ta,p:pa},ec=-2;
  const push=q=>{if(q.t===ta&&z.length===1)return;z.push(q)};
  for(let x=ta+1;x<tb;x++){if(PA.hi[x]<0)continue;const Hp=sm?sm[x]:h-PA.hi[x]-.5,Lp=sm?sm[x]:h-PA.lo[x]-.5;if(Hp!==Hp)continue;const ci=sm||PA.man[x]?-1:cx[x],same=ci>=0&&ci===ec;
   if(dir>0){if(Hp>ex.p){ex={t:x,p:Hp};ec=ci}else if(!same&&ex.p-Lp>=thr){push(ex);dir=-1;ex={t:x,p:Lp};ec=ci}}
   else{if(Lp<ex.p){ex={t:x,p:Lp};ec=ci}else if(!same&&Hp-ex.p>=thr){push(ex);dir=1;ex={t:x,p:Hp};ec=ci}}}
  if(ex.t!==ta&&ex.t!==z[z.length-1].t)z.push(ex);z.push({t:tb,p:pb});
  // aufräumen: Punkte ohne Richtungswechsel fallen weg, eine zu kleine letzte Gegenbewegung (unter halber Schwelle) ebenso
  for(let ch=true;ch;){ch=false;for(let i=1;i<z.length-1;i++){const a=z[i].p-z[i-1].p,b=z[i+1].p-z[i].p;if(!a||!b||Math.sign(a)===Math.sign(b)){z.splice(i,1);ch=true;break}}
   if(!ch&&z.length>2&&Math.abs(z[z.length-1].p-z[z.length-2].p)<thr*.5){z.splice(z.length-2,1);ch=true}}
  return z};
 // Toleranz der Messung (26.11.2026, Lenny, Screenshot: Expandierendes Dreieck, Welle B): Auf einem Bild sind Wendepunkte nur pixelgenau. Endet eine
 // Teilwelle genau auf Höhe eines anderen Punkts (z. B. (b) auf dem Start von (a)), scheiterten Regular Flat („unter dem Start“) und Expanded Flat
 // („über dem Start“) beide. Ein Muster passt, wenn seine harten Regeln mit den Punkten oder mit einem Punkt bis OCTOL px höher bzw. tiefer gelten.
 const OCTOL=1.5,ocFails=(D,q)=>{const t=u=>D.struct&&!D.struct(u)?['struct']:hardFails(D,u);let f=t(norm(D,q));if(!f.length)return f;
  for(let i=1;i<q.length;i++)for(const e of[OCTOL,-OCTOL]){const r=q.slice();r[i]+=e;const g=t(norm(D,r));if(!g.length)return g}return f};
 const ocFit=(z,allow,d,minL)=>{const q=z.map(x=>x.p),n0=q.length-1;
  const tl=minL*.375,clean=(i,j)=>{const lo=Math.min(q[i],q[j]),hi=Math.max(q[i],q[j]);for(let k=i+1;k<j;k++)if(q[k]<lo-tl||q[k]>hi+tl)return false;return true}; // Toleranz 3 % der Welle (Rauschen auf Fotos)
  // eine Größenordnung: jede nicht gewählte Gegenbewegung innerhalb einer Teilwelle ist höchstens OCF-mal so groß wie die kleinste gewählte
  // Korrekturwelle (sonst ließe sich aus fast jedem verrauschten Zigzag eine Fünfer-Unterteilung herauspicken)
  const inner=(i,j)=>{const up=q[j]>q[i];let ex=q[i],m=0;for(let k=i+1;k<j;k++){if(up?q[k]>ex:q[k]<ex)ex=q[k];else m=Math.max(m,Math.abs(ex-q[k]))}return m};
  const scale=sel=>{let cmin=1e18,imax=0;for(let j=1;j<sel.length;j++){const a=sel[j-1],b=sel[j];if(Math.sign(q[b]-q[a])!==d)cmin=Math.min(cmin,Math.abs(q[b]-q[a]));imax=Math.max(imax,inner(a,b))}return imax<=OCF*cmin};
  for(const key of allow){const D=PAT[key],m=D.labels.length-1,sel=[0];
   const dfs=(j,prev)=>{const lastStep=j===m-1;
    for(let idx=prev+1;idx<=n0;idx+=2){if(lastStep&&idx!==n0)continue;if(!lastStep&&idx===n0)break;
     if(Math.abs(q[idx]-q[prev])<minL||Math.sign(q[idx]-q[prev])!==(j%2?-d:d)||!clean(prev,idx))continue;
     sel.push(idx);let ok=false;
     if(lastStep){ok=!ocFails(D,sel.map(i=>q[i])).length&&scale(sel)}else ok=dfs(j+1,idx);
     sel.pop();if(ok)return true}
    return false};
   if(dfs(0,0))return true}
  return false};
 // Geglätteter Verlauf (20.12.2026): Mitte je Spalte, gleitendes Mittel über rund 3 Kerzen, wie ein nachgezeichneter Strich. Nur für unruhige Wellen.
 const ocSmooth=(ta,tb)=>{const PA=IMG.path,h=IMG.h,P=Math.max(2,Math.round((IMG.kz&&IMG.kz.P)||IMG.cw||4)),r=Math.round(1.5*P),o=new Float64Array(IMG.w).fill(NaN);
  for(let x=ta;x<=tb;x++){if(PA.hi[x]<0)continue;let s=0,n=0;for(let q=Math.max(ta,x-r);q<=Math.min(tb,x+r);q++)if(PA.hi[q]>=0){s+=h-(PA.hi[q]+PA.lo[q])/2-.5;n++}o[x]=s/n}return o};
 // Wie sicher ist der Verlauf in einer Welle? nz = typische Spanne einer Kerze im Verhältnis zur Welle (Median), nc = Kerzen, man = Anteil nachgezeichnet,
 // un = Anteil unsicherer bzw. ergänzter Spalten (IMG.uns, IMG.ip)
 const ocNoise=(ta,tb,L)=>{const PA=IMG.path,rg=[];let n=0,man=0,un=0,nc=0;const U=ocUnsR(IMG);
  for(let x=ta;x<=tb;x++){if(PA.man[x]){man++;n++;continue}if(PA.hi[x]>=0)n++;if((IMG.ip&&IMG.ip[x])||U.some(([p,q])=>x>=p&&x<=q))un++}
  if(IMG.cdl)IMG.cdl.forEach(k=>{if(k.a>=ta&&k.b<=tb&&!PA.man[k.xc]){rg.push(k.lo-k.hi);nc++}}); // Linienchart: die Spanne einer Spalte ist nur die Strichstärke, kein Rauschen
  rg.sort((p,q)=>p-q);return{nz:(rg[rg.length>>1]||0)/Math.max(1,L),nc,man:n?man/n:0,un:un/Math.max(1,tb-ta+1)}};
 const ocSub=(S,all)=>{const o=frO(S),ps=S.ps,last=o+ps.length-1,out=[]; // Teil-Zählung (20.12.2026): Welle k liegt zwischen ps[k-1-o] und ps[k-o]
  const fams=Object.keys(PAT).filter(k=>PAT[k].labels.join()===frSeq(S.z).join()).map(k=>PAT[k]).filter(Q=>{const P=frPv(S,Q);
   return Object.keys(Q.rules).every(id=>{const r=Q.rules[id];if(!r.hard)return true;return frRule(r,P)!=='bad'})});
  for(let k=o+1;k<=last;k++){
   if(all.some(C=>C.par===S&&C.pk===k&&C.ps&&C.ps.length>=2))continue; // selbst unterteilt: das prüft frCheck (nur der Start gesetzt zählt nicht, 26.11.2026)
   const allow=[...new Set(fams.flatMap(Q=>PGCHK[Q.key].flatMap(V=>V[k-1]||[])))];if(!allow.length)continue;
   const a=ps[k-1-o],b=ps[k-o],ta=Math.round(a.t),tb=Math.round(b.t),d=Math.sign(b.p-a.p);if(tb-ta<8||!d)continue;
   const L=Math.abs(b.p-a.p),zf=ocZig(ta,tb,a.p,b.p,.04*L);if(zf.length-1<3)continue; /* ohne Gegenbewegung: nicht beurteilen */IMG.subJ++;
   if(ocFit(zf,allow,d,.08*L))continue;
   // Unruhiger Verlauf (viele Kerzen mit großer Spanne): zweiter Versuch auf dem geglätteten Verlauf, wie nach dem Nachzeichnen (20.12.2026)
   const nq=ocNoise(ta,tb,L);if(nq.nz>=.012&&nq.man<.5){const zs=ocZig(ta,tb,a.p,b.p,.04*L,ocSmooth(ta,tb));if(zs.length-1>=3&&ocFit(zs,allow,d,.08*L))continue}
   // Befund je Schwelle (23.11.2026, Lenny): Zahl der Teilwellen; ist sie für die Welle erlaubt, das am besten passende Teilmuster
   // und seine verletzte Regel. Passt bei einer Schwelle genau eine regelkonforme Unterteilung, gibt es kein Warnsignal.
   const res=OCZZ.map(f=>ocZig(ta,tb,a.p,b.p,f*L)),ev=res.map((z,i)=>{const n=z.length-1,q=z.map(x=>x.p);if(n<1||Math.sign(q[1]-q[0])!==d)return{z,n,i,bad:true};let best=null;
    for(const key of allow){const D=PAT[key];if(D.labels.length!==n+1)continue;const f=ocFails(D,q);if(!f.length)return{z,n,i,ok:true};if(!best||f.length<best.f.length)best={D,f,q}}
    return{z,n,i,best}});
   if(ev.some(e=>e.ok))continue;
   const five=allow.every(key=>PAT[key].labels.length===6),three=allow.every(key=>PAT[key].labels.length===4),need=five?5:three?3:0;
   // Text je Befund (statt „keine Fünfer-Unterteilung, wirkt eher fünfteilig“): 1) Teilwellen in der passenden Zahl gefunden, aber eine Regel
   // verletzt; 2) die andere Zahl gefunden (3 statt 5 bzw. 5 statt 3): wirkt eher drei- bzw. fünfteilig; 3) sonst: unruhiger, mehr Teilwellen
   const rb=ev.filter(e=>e.best&&(!need||e.n===need)).sort((x,y)=>x.best.f.length-y.best.f.length||y.i-x.i)[0],
    other=need?ev.filter(e=>!e.bad&&e.n===(need===5?3:5)).sort((x,y)=>y.i-x.i)[0]:null;
   let kind,wy='',rule=null,z;
   // Seit 26.11.2026 (Lenny): Teilwellen mit ihrer Ebene benennen („Teilwelle (b) in Welle B …“) und jedes erlaubte Muster mit seinem Grund nennen
   const wk=frHtml(S.lev,S.z,k),sub=(D,q,id)=>subRule(D,q,id,S.lev,wk);
   const tried=allow.map(key=>{const D=PAT[key],m=D.labels.length-1;let bb=null;ev.forEach(e=>{if(e.bad||e.n!==m)return;const q=e.z.map(x=>x.p),f=ocFails(D,q);if(!bb||f.length<bb.f.length)bb={f,q}});
    return{key,t:D.title,why:!bb?satz('keine {0} Teilwellen gefunden',m):bb.f.length?sub(D,bb.q,bb.f[0]):satz('nicht in einer Größenordnung')}});
   let sh;if(rb){kind='regel';z=rb.z;rule=rb.best.f[0];sh=subRule(rb.best.D,rb.best.q,rule,S.lev,wk,1);wy=sub(rb.best.D,rb.best.q,rule)}
   else if(other){kind=other.n===3?'drei':'fuenf';z=other.z;sh=other.n===3?'wirkt eher dreiteilig':'wirkt eher fünfteilig'}
   else{kind='unruhig';z=ev.filter(e=>!e.bad&&e.n>1).sort((x,y)=>Math.abs(x.n-(need||5))-Math.abs(y.n-(need||5)))[0];z=z?z.z:zf;sh='wirkt unruhiger, mit mehr Teilwellen'}
   // Unsicher (20.12.2026, Lenny): kein Warnsignal, sondern ein neutraler Hinweis mit „Nachzeichnen“, wenn der Verlauf der Welle unruhig ist (Kerzen-
   // spanne ab OCNZ der Welle), viele Spalten unsicher bzw. ergänzt sind, zu wenige Kerzen da sind oder die Erkennung insgesamt unsicher ist. Nachgezeichnet = sicher.
   const uns=nq.man<.5&&(nq.nz>=OCNZ||nq.un>=.15||(IMG.cdl&&nq.nc<4*(need||3))||!!(IMG.q&&IMG.q.low));
   out.push({k,need,n:z.length-1,kind,rule,sh,uns,t0:a.t,t1:b.t,pts:z.map(q=>({t:q.t,p:q.p})),
    tried,txt:satz(({5:{regel:'In Welle {0} finde ich keine regelkonforme Fünfer-Unterteilung: Die gefundenen {1} Teilwellen verletzen eine Regel ({2}).',drei:'In Welle {0} finde ich keine regelkonforme Fünfer-Unterteilung, sie wirkt eher dreiteilig.',unruhig:'In Welle {0} finde ich keine regelkonforme Fünfer-Unterteilung, sie wirkt unruhiger, mit mehr Teilwellen.'},
      3:{regel:'In Welle {0} finde ich keine regelkonforme dreiteilige Unterteilung: Die gefundenen {1} Teilwellen verletzen eine Regel ({2}).',fuenf:'In Welle {0} finde ich keine regelkonforme dreiteilige Unterteilung, sie wirkt eher fünfteilig.',unruhig:'In Welle {0} finde ich keine regelkonforme dreiteilige Unterteilung, sie wirkt unruhiger, mit mehr Teilwellen.'},
      0:{regel:'In Welle {0} finde ich keine regelkonforme Unterteilung: Die gefundenen {1} Teilwellen verletzen eine Regel ({2}).',unruhig:'In Welle {0} finde ich keine regelkonforme Unterteilung, sie wirkt unruhiger, mit mehr Teilwellen.'}})[need][kind],wk,rb?rb.n:'',wy)+
     (tried.length>1||kind!=='regel'?' '+satz('Geprüft: {0}.',satzKette(tried.map(x=>satz('als {0} nicht ({1})',x.t,x.why)),'; ')):'')+' '+satz('Prüf das mal genauer.')})}
  return out};
 const snapPt=(px,py,o)=>{o=o||{};const rad=o.touch?40:15,t=Tof(px),yc=Math.max(6,Math.min(H-BP-2,py));
  if(o.alt)return{t:Math.max(0,Math.min(ZR(),t)),p:Pof(yc),kind:'free'};
  let best=null;const take=(tt,p,kind,x,hl,bon)=>{const d=Math.hypot(x-px,Y(p)-py),s=d-(bon||0);if(d<=rad&&(!best||s<best.s))best={t:tt,p,kind,d,s,hl}}; // hl: Hoch ('h') oder Tief ('l')
  if(FR)FR.pts.forEach(q=>{if(o.self?(q===o.self||q.c===o.self.c):(FR.ac!==null&&q.c===FR.ac))return;if(o.tmin!==undefined&&!(q.t>o.tmin+1e-6))return;if(o.tmax!==undefined&&!(q.t<o.tmax-1e-6))return;take(q.t,q.p,'pt',X(q.t),q.hl)});
  if(best)return best;
  if(IMG)return imgSnap(px,py,o);
  if(t>ZR())return null;const fut=t>c0+.5,free={t,p:Pof(yc),kind:'free'}; // Zukunftszone: frei; nur direkt an der Grenze rastet noch das letzte Pivot ein
  const a=agg(false),gm=Math.floor(c0/tf),K=Math.max(1,Math.ceil((o.touch?18:8)/BW)),g0=Math.max(0,Math.floor(Tof(px-rad)/tf)),g1=Math.min(gm,Math.floor(Tof(px+rad)/tf));
  for(let g=g0;g<=g1;g++)for(const hi of[true,false]){if((o.want==='h'||o.want==='l')&&(o.want==='h')!==hi)continue;const v=hi?a.h[g]:-a.l[g];let ok=true;
    for(let j=Math.max(0,g-K);j<=Math.min(gm,g+K)&&ok;j++){if(j===g)continue;const w=hi?a.h[j]:-a.l[j];if(w>v)ok=false}
    if(!ok)continue;
    // flache Spitze (mehrere Kerzen mit demselben Extrem): zuerst die Stunde, die am Extrem schließt (die Wendekerze), dann die nächste am Finger
    const val=hi?a.h[g]:a.l[g];let bi=-1,bc=false;for(let i=Math.max(0,(g-K)*tf),e=Math.min(c0,(g+K+1)*tf-1);i<=e;i++){if((hi?R.h[i]:R.l[i])!==val)continue;const ci=R.c[i]===val;if(bi<0||(ci!==bc?ci:Math.abs(i-t)<Math.abs(bi-t))){bi=i;bc=ci}}
    if(bi<0||(o.tmin!==undefined&&bi<=o.tmin)||(o.tmax!==undefined&&bi>=o.tmax))continue; // tmax (18.11.2026): beim Ziehen nicht hinter den Nachfolger// Markante Wendepunkte zählen mehr: Je breiter die Strecke (bis 60 px je Seite), über die diese Kerze links und rechts zusammen das Extrem ist, desto eher
    // gewinnt sie gegen einen kleinen Neben-Wendepunkt, der dem Finger zufällig näher liegt (Bonus bis 27 px).
    let wl=0,wr=0;const M=Math.ceil(60/BW);while(wl<M&&g-wl-1>=0&&(hi?a.h[g-wl-1]:-a.l[g-wl-1])<=v)wl++;while(wr<M&&g+wr+1<=gm&&(hi?a.h[g+wr+1]:-a.l[g+wr+1])<=v)wr++;
    take(bi,val,'piv',X(bi),hi?'h':'l',.3*Math.min(90,((g-wl-1<0?M:wl)+(g+wr+1>gm?M:wr))*BW)+((o.want==='H')===hi&&(o.want==='H'||o.want==='L')?14:0))}
  if(best)return best;if(fut)return free;
  for(let g=Math.max(0,Math.min(gm,Math.floor(t/tf)));g<=gm;g++){const hi=o.want==='h'||o.want==='l'?o.want==='h':Math.abs(Y(a.h[g])-py)<=Math.abs(Y(a.l[g])-py),i=hourOf(g,hi,t);
   if(o.tmin!==undefined&&i<=o.tmin)continue;if(o.tmax!==undefined&&i>=o.tmax)break;return{t:i,p:hi?R.h[i]:R.l[i],kind:'cdl',hl:hi?'h':'l'}}
  return null};
 // Erwartet die Zählung als Nächstes ein Hoch oder ein Tief? Aus den letzten beiden Punkten (Hoch und Tief wechseln sich ab); beim Start unklar.
 const wantOf=(c,i)=>{const a=FR.pts.filter(q=>q.c===c).sort((x,y)=>x.i-y.i),k=i===undefined?a.length:a.findIndex(q=>q.i===i);if(k<0)return null;
  const p1=a[k-1],p2=a[k-2],n1=a[k+1];if(p1&&p2&&p1.p!==p2.p)return p1.p>p2.p?'l':'h';if(p1&&!p2&&p1.hl)return p1.hl==='h'?'L':'H'; /* nach dem Start: war er ein Tief, kommt eher ein Hoch (Großbuchstabe = nur bevorzugt, nicht erzwungen) */if(i!==undefined&&p1&&a[k].p!==p1.p)return a[k].p>p1.p?'h':'l';if(i!==undefined&&n1&&a[k].p!==n1.p)return a[k].p>n1.p?'h':'l';return null};
 const buzz=()=>{try{if(navigator.vibrate)navigator.vibrate(8)}catch(_){}}; // kurze Vibration beim Einrasten (Handy, falls verfügbar)
 let EXR=[0,0]; // Export: oberster und unterster Rand aller Labels (27.12.2026)
 let SNAPR=null,EXP=false; // EXP: Zeichnen für den Bild-Export (Eigenen Chart prüfen) // Vorschau beim Ziehen: Stelle, an der der Punkt einrasten wird (kleiner Ring)
 // Zeitachse: Abstand der Beschriftung je Zeiteinheit (in Stunden), Datum bzw. Uhrzeit in deutscher Schreibweise (Zeiten in UTC, ohne Sommerzeit)
 const MON=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'],p2=n=>(n<10?'0':'')+n;
 // Abstand der Beschriftung nach Pixeln (mindestens ca. 64 px), passend zum Zoom
 const axis=()=>{if(IMG)return'';const st=[1,2,3,6,12,24,48,96,168,336,672,1344,2184,4368,8736].find(h=>h>=tf&&h*BW/tf>=64)||8736,t0=Math.max(0,Tof(0)),t1=Tof(W);let s='';
  for(let t=Math.ceil(t0/st)*st;t<=t1;t+=st){const d=new Date(R.T0+t*36e5),x=X(t-.5),hr=d.getUTCHours();
   const txt=st>=1344?MON[d.getUTCMonth()]+' '+String(d.getUTCFullYear()).slice(2):st<24&&hr?p2(hr)+':00':p2(d.getUTCDate())+'.'+p2(d.getUTCMonth()+1)+'.';
   s+='<line x1="'+x+'" x2="'+x+'" y1="'+(H-BP+4)+'" y2="'+(H-BP+9)+'" stroke="var(--mut)" stroke-width="1"/><text class="lab ax" x="'+x+'" y="'+(H-8)+'">'+txt+'</text>'}
  return s};
 let LBX=[]; // Flächen der Labels im Schwer-Modus (Punkt-id, Mitte, Breite, Höhe): Antippen eines Labels wählt genau dieses
 const pic=()=>{if(IMG&&!EXP)imClamp(); // Bild: harte Grenzen nach jeder Änderung der Ansicht (Ziehen, Zoom, Strecken, zwei Finger)
  const t0=Math.max(0,Tof(0)),t1=Tof(W),bw=Math.max(1,BW-2);
  let s='<svg id="svg" class="pgsvg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Kerzenchart mit Zukunftszone, seitlich verschiebbar und zoombar"><defs><clipPath id="pgclip"><rect x="0" y="0" width="'+W+'" height="'+(H-BP)+'"/></clipPath></defs>';
  // Bild (Eigenen Chart prüfen): unverzerrt an Zeit und Preis gebunden, darüber eine weiße Fläche („Bild blasser“, seit 23.11.2026 0–100 %, Lenny;
  // bei 100 % ist die ganze Chartfläche weiß mit hellen Farben, Klasse .ocw). Beim Export (EXP) ohne Bild, das kommt direkt auf die Leinwand.
  if(IMG&&!EXP){const x0=X(-.5),y0=Y(IMG.h),iw=IMG.w*BW,ih=Y(0)-y0;s+='<g clip-path="url(#pgclip)"><image href="'+IMG.url+'" x="'+x0.toFixed(2)+'" y="'+y0.toFixed(2)+'" width="'+iw.toFixed(2)+'" height="'+ih.toFixed(2)+'" preserveAspectRatio="none" style="image-rendering:'+(BW>2.5?'pixelated':'auto')+'"/><rect id="ocfade" x="'+x0.toFixed(2)+'" y="'+y0.toFixed(2)+'" width="'+iw.toFixed(2)+'" height="'+ih.toFixed(2)+'" fill="#FFFFFF" opacity="'+IMG.fade+'"/></g>'}
  // Befunde (20.12.2026, Lenny): jede betroffene Welle in der Farbe ihres Befunds hinterlegt (Regelverstoß Rot, Warnsignal Orange/Gelb), der gewählte kräftiger
  if(IMG&&FR&&FR.done&&m.F)m.F.forEach((x,i)=>{if(!x.band)return;const a=X(x.band[0]),b=X(x.band[1]),on=m.hf===i&&!EXP;
   if(EXP){s+='<rect x="'+Math.min(a,b).toFixed(1)+'" y="'+Math.max(0,Y(IMG.h)-6).toFixed(1)+'" width="'+Math.max(2,Math.abs(b-a)).toFixed(1)+'" height="5" rx="2" style="fill:'+x.c+'"/>';return} // Export: Streifen über der Welle, Fläche bleibt frei
   s+='<rect class="ocfb'+(x.zi!==undefined?' pgwb':'')+(x.ew?' pgeb':'')+(on?' on':'')+'" data-f="'+i+'"'+(x.zi!==undefined?' data-i="'+x.zi+'"':'')+' x="'+Math.min(a,b).toFixed(1)+'" y="0" width="'+Math.max(2,Math.abs(b-a)).toFixed(1)+'" height="'+(H-BP)+'" style="fill:'+x.c+';fill-opacity:'+(on?.26:.12)+'"/>'});
  if(IMG&&IMG.trace&&m.trw&&!EXP){const a=X(m.trw.t0),b=X(m.trw.t1);s+='<rect class="octrw" x="'+Math.min(a,b).toFixed(1)+'" y="0" width="'+Math.max(2,Math.abs(b-a)).toFixed(1)+'" height="'+(H-BP)+'"/>'} // Welle zum Nachzeichnen (Hinweis „nicht sicher erkennbar“, 20.12.2026)
  const zx=Math.max(0,X(c0+.5)),zw=(IMG?Math.min(W,X(ZE+.5)):W)-zx;if(zw>0)s+='<rect x="'+zx+'" y="0" width="'+zw+'" height="'+(H-BP)+'" fill="var(--line)" opacity=".35"/>';
  const hl=EXP?null:focus();if(hl){const a=Math.max(0,X(hl[0])),b=Math.min(W,X(hl[1]));if(b>a)s+='<rect class="pgfoc" x="'+a+'" y="0" width="'+(b-a)+'" height="'+(H-BP)+'"/>'} // Welle, die gerade dran ist
  const cx=IMG?-1e9:X(c0+.5);if(cx>-2&&cx<W+2)s+='<line class="pgcut" x1="'+cx+'" x2="'+cx+'" y1="0" y2="'+(H-BP)+'"/>';
  if(!IMG)for(let y=20;y<H-BP;y+=50)s+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-width=".6"/>';
  if(IMG&&!EXP)s+=axStrip(W,H,BP); // Bild: Streifen (seit 04.12.2026 gemeinsame Komponente mit dem Vollbild geteilter Zählungen, js/chart/zeichnen.js) zum Strecken/Stauchen
  if(!IMG)s+='<line x1="0" x2="'+W+'" y1="'+(H-BP+4)+'" y2="'+(H-BP+4)+'" stroke="var(--line)" stroke-width="1"/>'+axis()+'<rect class="pgax" x="0" y="'+(H-BP)+'" width="'+W+'" height="'+BP+'" fill="transparent" style="cursor:ew-resize"/>';
  // Kerzen: steigend blau gefüllt, fallend weiß mit blauem Rand (wie im Wellen-Pfad); der wahre Rest nach dem Auflösen blass
  const thin=BW<2.5; // sehr weit herausgezoomt: nur Dochte
  const candles=(a,g0,g1,cls)=>{let o='<g class="'+cls+'" clip-path="url(#pgclip)">';for(let g=Math.max(0,g0);g<=Math.min(a.c.length-1,g1);g++){if(a.c[g]===undefined)continue;const x=(g+.5)*BW-sc,up=a.c[g]>=a.o[g],yt=Y(Math.max(a.o[g],a.c[g])),yb=Y(Math.min(a.o[g],a.c[g]));
    o+='<line x1="'+x.toFixed(1)+'" x2="'+x.toFixed(1)+'" y1="'+Y(a.h[g]).toFixed(1)+'" y2="'+Y(a.l[g]).toFixed(1)+'"/>';if(thin)continue;o+='<rect class="'+(up?'u':'d')+'" x="'+(x-bw/2).toFixed(1)+'" y="'+yt.toFixed(1)+'" width="'+bw+'" height="'+Math.max(1,yb-yt).toFixed(1)+'"/>'}return o+'</g>'};
  const gc=Math.floor(c0/tf);s+=candles(agg(false),Math.floor(t0/tf),Math.min(gc,Math.floor(t1/tf)),'pgcd');
  s+=candles(fcAgg(fcNodes()),Math.max(gc+1,Math.floor(t0/tf)),Math.floor(t1/tf),'pgfc'); // Prognose: gestrichelte Kerzen
  if(m.shown)s+=candles(agg(true),gc+1,Math.floor(t1/tf),'pgcd fut'); // echter Verlauf darüber
  // Invalidierungslinien: gestrichelt ab dem Pivot nach rechts, kurzes Etikett an der Linie
  // Eigenen Chart prüfen (20.12.2026, Lenny): dünn, ohne langen Text, nur die gewählte Wellengröße (m.lv, 0 = aus) bzw. die Linien des gewählten Befunds;
  // kleines Kürzel (Welle) am Anfang, der Text als Tooltip und beim Antippen (ocHit)
  m.LB=[];m.lines.forEach((z,i)=>{const x1=X(z.t),y=Y(z.p),x2=Math.max(x1+40,W);
   if(IMG){const fz=z.f!==undefined&&m.F?m.F[z.f]:null;if(!(fz&&m.hf===z.f)&&(z.lev||1)!==m.lv)return;const col=fz?fz.cl:'var(--dn)';m.LB.push({x1,y,i});
    s+='<g class="pgilg"><title>'+esc(tx(z.txt))+'</title><line class="pgil oc" x1="'+x1+'" x2="'+x2+'" y1="'+y+'" y2="'+y+'" style="stroke:'+col+'"/><circle cx="'+x1+'" cy="'+y+'" r="2.5" style="fill:'+col+'"/>'+
     (z.lab?'<text class="pgilk" x="'+(x1+6)+'" y="'+(y+(z.below?11:-4))+'" style="fill:'+col+'">'+esc(z.lab)+'</text>':'')+'</g>';return}
   s+='<line class="pgil" x1="'+x1+'" x2="'+x2+'" y1="'+y+'" y2="'+y+'"/><circle cx="'+x1+'" cy="'+y+'" r="3.5" fill="var(--dn)"/>'+
    '<text class="lab pgilt" x="'+(x1+7)+'" y="'+(y+(z.below?14:-6))+'">'+esc(z.txt)+'</text>'});
  // Beschriftungen sammeln und so verschieben, dass sie sich nicht überlappen (nach außen, weg vom Punkt). c: Ebene 1 im Kreis.
  // Seit 12.11.2026 (Lenny): Labels an einem gemeinsamen Pivot (stk) bilden einen Stapel, die kleinste Welle steht innen am Punkt,
  // die größte außen (Hoch: größere darüber, Tief: größere darunter). Der Stapel wird als Ganzes platziert.
  // Große Wellen (c) kommen zuerst und sind immer sichtbar; kleinere Labels, die auch versetzt noch überlappen, werden ausgeblendet.
  LBX=[];
  const labs=[],lab=(x,py,up,t,st,c,stk,rank,gap,id,lv)=>{if(x>-30&&x<W+30)labs.push({x,py,up,t,st,c,stk,rank:rank||0,gap,id,lv})},put=()=>{const done=[],hit=(a,w)=>done.some(b=>Math.abs(b.x-a.x)<(w+b.w)/2+3&&Math.abs(b.y-a.y)<(a.c||b.c?22:17));
   const U={},ord=[];labs.forEach((a,i)=>{const k=a.stk!==undefined?'s'+a.stk:'#'+i;if(!U[k]){U[k]=[];ord.push(k)}U[k].push(a)});
   const units=ord.map(k=>U[k].sort((a,b)=>a.rank-b.rank)).sort((A,B)=>(B.some(a=>a.c)?1:0)-(A.some(a=>a.c)?1:0));
   const wOf=a=>a.c?24:String(a.t).replace(/<[^>]*>/g,'').length*7.6;
   // y-Werte eines Stapels in Richtung up, um sh weiter nach außen geschoben
   // Bild-Export (27.12.2026, Lenny): Stapel dürfen über den Rand hinaus, ocPng vergrößert dann das Bild (EXR); sonst deckten sie den Punkt zu bzw. wurden abgeschnitten
   EXR=[H,0];const yLo=EXP?-1e4:16,yHi=EXP?1e4:IMG?H-7:H-BP-4,lay=(A,up,sh)=>labFit(A[0].py+(up?-sh:sh),up,A.map((a,i)=>{const g=a.gap||(a.c?[14,22]:[10,18]);return i?(a.c||A[i-1].c?(EXP?24:19):EXP?22:15):(up?g[0]:g[1])}),yLo,yHi); // gemeinsame Funktion (03.12.2026): Seite und Reihenfolge bleiben, am Rand nach innen geschoben
   // Eigenes Bild: Stapel nahe am linken bzw. rechten Rand rückt als Ganzes nach innen (27.12.2026, vorher seitlich angeschnitten), nur wenn sein Punkt zu sehen ist
   if(IMG)units.forEach(A=>{const x=A[0].x,h=Math.max(...A.map(a=>wOf(a)))/2+5;if(x>=-1&&x<=W+1)A.forEach(a=>a.x=Math.max(h,Math.min(W-h,x)))});
   units.forEach(A0=>{let A=A0;const big=A[A.length-1];let up=big.up;
    for(let tries=0;tries<2;tries++){
     let ys,ok=-1,pv=null;for(let n=0;n<8;n++){const y2=lay(A,up,15*n);if(n&&y2[0]===pv)break;pv=y2[0];if(!A.some((a,i)=>hit({x:a.x,y:y2[i],c:a.c},wOf(a)))){ok=n;break}}
     if(ok<0&&A.some(a=>!a.c)){if(!A.some(a=>a.c))return;A=A.filter(a=>a.c);continue} // kleine Labels weglassen, große bleiben
     ys=lay(A,up,Math.max(0,ok));
     A.forEach((a,i)=>{a.y=ys[i];a.w=wOf(a);done.push(a);EXR=[Math.min(EXR[0],a.y-15),Math.max(EXR[1],a.y+6)];const hs=a.id!==undefined&&FR&&FR.sel===a.id&&!FR.done; // gewähltes Label hervorgehoben
      if(a.id!==undefined)LBX.push({id:a.id,x:a.x,y:a.y-4,w:Math.max(20,a.w),h:a.c?20:16});
      if(a.c)s+='<circle class="pgc1'+(a.lv?' wlv'+a.lv:'')+(hs?' pgls':'')+'" cx="'+a.x+'" cy="'+(a.y-4)+'" r="10"/>';else{if(a.lv)s+='<rect class="wlv'+a.lv+'" x="'+(a.x-a.w/2-4)+'" y="'+(a.y-15)+'" width="'+(a.w+8)+'" height="20" rx="6"/>';else if(IMG)s+='<rect class="pglbg" x="'+(a.x-a.w/2-4)+'" y="'+(a.y-15)+'" width="'+(a.w+8)+'" height="20" rx="6"/>';if(hs)s+='<rect class="pglsr" x="'+(a.x-a.w/2-4)+'" y="'+(a.y-15)+'" width="'+(a.w+8)+'" height="20" rx="6"/>'}s+='<text class="lab'+(a.c?' l1':'')+(a.lv?' wt'+a.lv:'')+'"'+(a.st?' style="'+a.st+'"':'')+' x="'+a.x+'" y="'+a.y+'">'+a.t+'</text>'});break}})};
  const upAt=(i,list)=>{const p=list[i].p,a=list[i-1],b=list[i+1];return a?p>=a.p:(b?p>b.p:true)};
  const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="var(--mut)"/>'; // Start einer Zählung bzw. zu schmale Welle: nur ein kleiner Marker
  const PL=CNT&&R.ctx&&R.ctx.par; // Leicht: Labels der übergeordneten Welle (PGPAR, seit 11.12.2026)
  if(m.shown)for(let k=cut0+1;k<R.mp.length;k++){const i=R.mp[k],up=R.pr[i]>=R.pr[R.mp[k-1]];
   if(PL){lab(X(i),Y(R.pr[i]),up,pgTxt(2,pgLab(P.key,k)),'',0,'t'+i,0,undefined,undefined,2); // Musterlösung in Leicht: Größe 2 wie die Zählung, am Ende die übergeordnete Welle
    if(k===R.mp.length-1)lab(X(i),Y(R.pr[i]),up,PL[1],'',1,'t'+i,9,undefined,undefined,1)}
   else lab(X(i),Y(R.pr[i]),up,pgLab(P.key,k),'fill:var(--mut)',1)}
  if(CNT){ // gezählter sichtbarer Teil (seit 09.12.2026, Lenny) über den ganzen Verlauf: erst die Vorgeschichte (R.ctx), dann das Muster bis zum Schnitt.
   // Seit 11.12.2026 (Lenny) in zwei Größen: Vorgeschichte und Muster sind Teilwellen (Größe 2: (1)…(5), (A)…(C)) zweier Wellen einer übergeordneten
   // Zählung; am Ende der Vorgeschichte steht zusätzlich deren Label (Größe 1 im Kreis, z. B. Ⓐ), außen im Stapel. Keine kleineren Labels. Start nur als Marker.
   const H=R.ctx?R.ctx.mp.map((t,k)=>({t,p:R.pr[t],l:k?pgLab(R.ctx.key,k):null})):[{t:CNT.t[0],p:CNT.p[0],l:null}];
   const L=H.concat(CNT.t.slice(1).map((t,k)=>({t,p:CNT.p[k+1],l:pgLab(CNT.key0,k+1)})));
   L.forEach((q,k)=>{if(!q.l){s+=dot(X(q.t),Y(q.p));return}lab(X(q.t),Y(q.p),upAt(k,L),pgTxt(2,q.l),'',0,'t'+q.t,0,undefined,undefined,2)});
   if(PL){const k=H.length-1,q=L[k];lab(X(q.t),Y(q.p),upAt(k,L),PL[0],'',1,'t'+q.t,9,undefined,undefined,1)}}
   else if(FR){ // Schwer: frei gesetzte Punkte; Fehler rot, ausgewählter Punkt mit Ring.
    // Wellengröße (lev) je Zählung steht fest (FR.cm). Sichtbarkeit je Zählung: alle Labels einer Zählung oder keins (laufende und
    // ausgewählte Zählung immer). Gemeinsame Pivots: größte Welle außen.
    const lv={},vis={},ser=frSeries(),selQ=FR.sel&&FR.pts.find(x=>x.id===FR.sel);
    // Staffelung für sechs Größen (seit 26.11.2026): je kleiner, desto breiter müssen die Wellen im Schnitt sein (18 … 26 px), und eine Unterteilung
    // erscheint erst, wenn die Zählung darüber sichtbar ist. Größe 1, laufende und ausgewählte Zählung immer.
    const TH=[0,0,18,20,22,24,26],sv={};FRVIS={};
    ser.slice().sort((a,b)=>a.lev-b.lev).forEach(S=>{const a=S.ps||S.own,n=Math.max(1,a.length-1),avg=a.length>1?(a[a.length-1].t-a[0].t)/n:1e9,pv=!S.par||sv[S.par.c]!==false;
     const v=S.lev===1||(pv&&avg*BW/tf>=TH[Math.min(PGMAXL,S.lev)])||S.c===FR.ac||(selQ&&selQ.c===S.c);sv[S.c]=v;FRVIS[S.c]=v;S.pts.forEach(q=>{lv[q.id]=S.lev;vis[q.id]=v})});
    const selC=selQ&&selQ.c; // ausgewählte Zählung hervorheben
    const byT=FR.pts.map(q=>({...q,lev:lv[q.id]||1,o:q})).sort((a,b)=>a.t-b.t||a.lev-b.lev);
    const key=q=>q.t.toFixed(3)+','+q.p.toFixed(4),upK={};
    byT.forEach(q=>{const nb=byT.filter(o=>o.c===q.c&&o!==q).sort((a,b)=>Math.abs(a.t-q.t)-Math.abs(b.t-q.t))[0],up=!nb||q.p>=nb.p,k=key(q);if(q.i>0&&(!upK[k]||upK[k].lev>q.lev))upK[k]={lev:q.lev,up}});
    byT.forEach(q=>{const x=X(q.t),y=Y(q.p),er=FR.err[q.id],sl=FR.sel===q.id,big=vis[q.id];
     if(selC!==undefined&&q.c===selC&&!sl)s+='<circle cx="'+x+'" cy="'+y+'" r="8" fill="var(--accent)" opacity=".22"/>';
     const ec=er&&FR.done&&m.pc&&m.pc[q.id]||'var(--dn)'; // Farbe des Befunds (20.12.2026)
     s+='<circle class="'+(er?'':'wpt'+Math.min(PGMAXL,q.lev||1))+'" cx="'+x+'" cy="'+y+'" r="'+(sl?7:big&&q.i?4.5:2.5)+'" fill="'+(er?ec:'var(--accent)')+'" stroke="'+(sl?'var(--ink)':'var(--surface)')+'" stroke-width="'+(sl?2:1.5)+'"/>';
     if(er)s+='<circle cx="'+x+'" cy="'+y+'" r="11" fill="none" stroke="'+ec+'" stroke-width="2"/>';
     if(!q.i)return; // Start einer Zählung: kein Label (0), nur der Punkt
     const k=key(q),up=upK[k]?upK[k].up:true;
     if(big||er)lab(x,y,up,frTxt(q.lev,q.z,q.i),(er?'fill:var(--dn);':'')+LFZ(q.lev),pgCirc(q.lev)?1:0,k,7-q.lev,[12,20],q.id,er?0:q.lev)})}
  // geplante Fortsetzung: grüne Punkte, Ebene 2 in Klammern, Ende der Hauptwelle im Kreis (außen am selben Pivot)
  if(CNT){const all=[{x:CNT.t[CNT.cut],p:CNT.p[CNT.cut]}].concat(m.pts);
   if(m.pts.length)s+='<polyline fill="none" stroke="var(--up)" stroke-width="2" stroke-dasharray="6 4" points="'+all.map(q=>X(q.x)+','+Y(q.p)).join(' ')+'"/>';
   let j=0;segs().forEach(g=>g.pts.forEach((q,t)=>{j++;const prv=all[j-1],nx=all[j+1],up=q.p>=prv.p&&(!nx||q.p>=nx.p)||(!nx&&q.p>=prv.p);
    // seit 11.12.2026 eine Größe kleiner als das Muster (das Muster ist Größe 2, siehe oben): Teilwellen Größe 3 (1, A), Ende der Welle Größe 2 ((C)) außen
    s+='<circle cx="'+X(q.x)+'" cy="'+Y(q.p)+'" r="5" fill="var(--up)" stroke="var(--surface)" stroke-width="1.5"/>';lab(X(q.x),Y(q.p),up,pgSubL(g.kind,t),LFZ(3),0,'m'+j,0,[10,20],undefined,3);
    if(t===g.n-1)lab(X(q.x),Y(q.p),up,pgTxt(2,wn(g.k)),'',0,'m'+j,1,undefined,undefined,2);}))}
  // erkannter bzw. nachgezeichneter Kursverlauf als Kerzen (24.11.2026, Lenny; vorher Zickzack aus Hoch und Tief, wirkte wie eine Doppelspur):
  // G Bildspalten je Kerze, so dass die Kerzen bei der Start-Ansicht etwa so breit sind wie im Original (IMG.cw, mindestens 2 Bildschirmpixel);
  // beim Hineinzoomen feiner, beim Herauszoomen gröber. Hoch/Tief = exaktes Extrem der Gruppe, Schluss = Mitte der letzten Spalte, Eröffnung =
  // Schluss der Kerze davor. Steigend gefüllt, fallend als Umriss. Das Einrasten nutzt weiter die einzelnen Spalten (imgSnap).
  // Bei „Bild blasser“ 100 % immer, auch im Ergebnis und im Export, sonst wäre die Fläche leer
  if(IMG&&!EXP&&!FR.done&&(IMG.show!==false||IMG.trace||IMG.fade>=1))s+=ocUns();
  if(IMG&&(IMG.fade>=1||!EXP&&(IMG.show!==false||IMG.trace)&&!FR.done))s+=ocCandles();
  if(IMG&&IMG.tmpl&&IMG.tmpl.on&&!EXP)s+=glTpl(IMG.tmpl.D,X,Y); // Vorlage: Zählung des Originals (04.12.2026), blass, nicht anklickbar
  if(IMG&&TRS&&TRS.length>1)s+='<polyline class="octrs" points="'+TRS.map(q=>X(q.t).toFixed(1)+','+Y(q.p).toFixed(1)).join(' ')+'"/>';
  if(IMG&&FR.done&&m.zz)m.zz.forEach((z,i)=>{const fx=(m.F||[]).find(x=>x.zi===i),c=fx?' style="stroke:'+fx.cl+'"':'',cf=fx?' style="fill:'+fx.cl+'"':'';
   s+='<polyline class="pgzz" points="'+z.map(q=>X(q.t).toFixed(1)+','+Y(q.p).toFixed(1)).join(' ')+'"'+c+'/>'+z.slice(1,-1).map(q=>'<circle class="pgzzp" cx="'+X(q.t).toFixed(1)+'" cy="'+Y(q.p).toFixed(1)+'" r="3"'+cf+'/>').join('')}); // gefundene Wendepunkte (Warnsignal Unterteilung)
  put();
  if(IMG&&FR.done&&m.F)s+=ocBadges();
  s+=frSelBar(); // Größer/Kleiner/Löschen am gewählten Label (Auswählen)
  if(SNAPR&&!EXP)s+='<circle class="pgsnap" cx="'+X(SNAPR.t)+'" cy="'+Y(SNAPR.p)+'" r="10"/><circle cx="'+X(SNAPR.t)+'" cy="'+Y(SNAPR.p)+'" r="2.2" fill="var(--accent)"/>'; // Vorschau: hier rastet der Punkt ein
  // „Ab hier: deine Prognose“ an die erste Höhe, an der kein Label steht (sonst weglassen, die gestrichelte Linie bleibt)
  if(cx>-2&&cx<W+2){const right=cx+165<W,x0=right?cx+6:cx-150,lb=labs.filter(a=>a.w);for(let y=TP+44;y<H-BP-10;y+=20)if(!lb.some(a=>a.x+a.w/2+3>x0&&a.x-a.w/2-3<x0+146&&Math.abs(a.y-y)<(a.c?24:19))){
   s+='<text class="lab pgcutt" x="'+(right?cx+6:cx-6)+'" y="'+y+'"'+(right?'':' style="text-anchor:end"')+'>Ab hier: deine Prognose</text>';break}}
  return s+'</svg>';};
 // Nummern der Befunde im Chart (20.12.2026, Lenny): Kreis in der Farbe des Befunds mit seiner Nummer; über der Welle oben im Chart (nebeneinander, bei
 // Platzmangel eine Reihe tiefer), bei einem Punkt-Befund am Punkt. m.FB = Lage für den Tipp im Chart (ocHit).
 // Markierungen der Befunde (20.12.2026, Lenny: die Kreise ①②③ sahen aus wie Teil der Zählung): alle in einer Reihe auf gleicher Höhe am oberen Rand des
 // Charts, je über der betroffenen Stelle, als Fähnchen (abgerundetes Rechteck mit Spitze nach unten, „!“ und Nummer) in der Farbe der Liste. Von jedem
 // Fähnchen führt eine dünne gestrichelte Linie in derselben Farbe senkrecht hinunter zur Welle bzw. zum Punkt. Überlappen sich Fähnchen, rücken sie seitlich
 // auseinander (Höhe bleibt); die Linie knickt dann kurz unter dem Fähnchen zur Stelle ab. Gilt auch im Bild zum Teilen (EXP).
 const OCMW=30,OCMH=20,ocMarkY=()=>TP+5; // Oberkante der Fähnchen
 const ocBadges=()=>{const y0=ocMarkY(),yb=y0+OCMH+5,h=IMG.h,PA=IMG.path;let o='';m.FB=[];
  // Ziel je Befund: Punkt (Regelverstoß an Punkten) bzw. Mitte der Welle, dort der Kurs (oberster Kurspunkt der Spalte)
  const T=[];m.F.forEach((x,i)=>{let pt=null;if(x.pids&&x.pids.length){const q=FR.pts.find(p=>p.id===x.pids[x.pids.length-1]);if(q)pt=q}
   if(!pt&&!x.band&&x.pt)pt=x.pt;let tx0,ty;
   if(pt){tx0=X(pt.t);ty=Y(pt.p)-9}
   else if(x.band){const tm=(x.band[0]+x.band[1])/2;tx0=X(tm);let c=Math.round(tm),best=-1;for(let d=0;d<40&&best<0;d++)for(const q of[c-d,c+d])if(q>=0&&q<IMG.w&&PA.hi[q]>=0){best=q;break}
    ty=best>=0?Y(h-PA.hi[best]-.5)-5:H-BP-6}else return;
   T.push({i,x,tx:tx0,ty:Math.max(yb+6,Math.min(H-BP-2,ty))})});
  // seitlich auseinander: nach Ziel sortiert, Mindestabstand Breite + 4, danach ins Bild schieben
  T.sort((a,b)=>a.tx-b.tx);const gap=OCMW+4,lo=OCMW/2+2,hi=W-OCMW/2-2;T.forEach((q,j)=>{q.bx=Math.max(lo,Math.min(hi,q.tx));if(j)q.bx=Math.max(q.bx,T[j-1].bx+gap)});
  for(let j=T.length-1;j>=0;j--){const mx=j===T.length-1?hi:T[j+1].bx-gap;if(T[j].bx>mx)T[j].bx=mx}
  T.forEach(q=>{const x=q.x,i=q.i,bx=q.bx,on=m.hf===i&&!EXP,f=v=>v.toFixed(1),L=bx-OCMW/2,R=bx+OCMW/2,B=y0+OCMH,tx0=Math.max(2,Math.min(W-2,q.tx)),kn=Math.min(q.ty,yb+8);
   const ln=Math.abs(tx0-bx)<1?'M'+f(bx)+' '+f(B+5)+'V'+f(q.ty):'M'+f(bx)+' '+f(B+5)+'L'+f(tx0)+' '+f(kn)+'V'+f(q.ty);
   const tag='M'+f(L+4)+' '+y0+'H'+f(R-4)+'Q'+f(R)+' '+y0+' '+f(R)+' '+(y0+4)+'V'+(B-4)+'Q'+f(R)+' '+B+' '+f(R-4)+' '+B+'H'+f(bx+4)+'L'+f(bx)+' '+(B+5)+'L'+f(bx-4)+' '+B+'H'+f(L+4)+'Q'+f(L)+' '+B+' '+f(L)+' '+(B-4)+'V'+(y0+4)+'Q'+f(L)+' '+y0+' '+f(L+4)+' '+y0+'Z';
   o+='<g class="ocbg'+(on?' on':'')+'" data-f="'+i+'" role="img" aria-label="'+(x.k==='bad'?'Regelverstoß':'Warnsignal')+' '+x.n+'">'+
    '<path class="ocml" d="'+ln+'" fill="none" stroke="'+x.cl+'" stroke-width="'+(on?2:1.25)+'" stroke-dasharray="4 3"/>'+
    (on?'<rect x="'+f(L-3)+'" y="'+(y0-3)+'" width="'+(OCMW+6)+'" height="'+(OCMH+6)+'" rx="7" fill="none" stroke="'+x.cl+'" stroke-width="2"/>':'')+
    '<path class="ocmk" d="'+tag+'" fill="'+x.c+'" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>'+
    '<text x="'+f(bx)+'" y="'+(y0+14.5)+'" text-anchor="middle" font-size="12" font-weight="700" fill="'+x.tc+'">!'+x.n+'</text></g>';
   m.FB.push({x:bx,y:y0+OCMH/2,f:i})});
  return o};
 // Tipp im Chart nach dem Prüfen: Nummer bzw. Welle eines Befunds → Eintrag in der Liste; Grenzlinie → ihr Text als kurze Meldung
 const ocHit=(px,py)=>{if(!m.F||!m.F.length&&!(m.LB||[]).length)return false;const b=(m.FB||[]).find(b=>Math.abs(b.x-px)<=OCMW/2+4&&Math.abs(b.y-py)<=OCMH/2+8);if(b){ocFocus(b.f,true);return true}
  const l=(m.LB||[]).find(l=>px>=l.x1-6&&Math.abs(l.y-py)<9);if(l){toast(tx(m.lines[l.i].txt));return true}
  const bs=(m.F||[]).map((x,i)=>({x,i})).filter(o=>o.x.band&&px>=Math.min(X(o.x.band[0]),X(o.x.band[1]))&&px<=Math.max(X(o.x.band[0]),X(o.x.band[1]))).sort((a,b)=>Math.abs(a.x.band[1]-a.x.band[0])-Math.abs(b.x.band[1]-b.x.band[0]));
  if(bs.length){ocFocus(bs[0].i,true);return true}return false};
 // Befund i hervorheben: im Chart kräftiger mit Ring, in der Liste markiert; toList = zum Eintrag springen, sonst den Chart ins Bild holen
 // Markierungen in der Liste sind keine neue Rückmeldung: sonst holte der Schritt-Fokus (stepSync) die Liste wieder ins Bild
 const ocQuiet=()=>{const f=$('#fb');if(f&&typeof STEP!=='undefined')STEP.fb=f.innerHTML};
 const ocFocus=(i,toList)=>{m.hf=i;const x=m.F[i];if(x&&x.band){const a=X(x.band[0]),b=X(x.band[1]);if(Math.max(a,b)<0||Math.min(a,b)>W){startView(1);saveV()}}const sv=$('#svg');if(sv)redraw(sv,pic());
  document.querySelectorAll('#fb .ocf').forEach(el=>el.classList.toggle('on',+el.dataset.f===i));const el=document.querySelector('#fb .ocf[data-f="'+i+'"]');
  if(toList&&el){el.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'});el.classList.remove('blink');void el.offsetWidth;el.classList.add('blink')}else if(el)el.classList.remove('blink');ocQuiet();
  if(!toList){const pc=$('#pgc');requestAnimationFrame(()=>{if(pc.isConnected)pc.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})}); /* nach dem Tipp (ein laufendes sanftes Scrollen schluckte den Sprung) */const g=document.querySelector('#svg .ocbg[data-f="'+i+'"]'),r=document.querySelector('#svg .ocfb[data-f="'+i+'"]');
   [g,r].forEach(e=>{if(e){e.classList.remove('blink');void e.getBoundingClientRect();e.classList.add('blink')}})}};
 const zoneMsg='Setze den Punkt in die graue Zone, rechts vom vorherigen Punkt.';
 // Zeitbereich der Welle, die gerade dran ist (leicht hinterlegt): beim Zählen ab ihrem Startpunkt bis zum Ende des sichtbaren Teils,
 // beim Planen ab ihrem Start bis zum Ende der Zukunftszone
 const focus=()=>{if(FR)return frBand();if(!CNT)return null;
  if(m.done)return null;const c=cur();if(!c)return null;const g=segs().filter(x=>x.k<c.k).pop();return[g?g.pts.slice(-1)[0].x:CNT.t[CNT.cut],ZR()]};
 const C1=l=>'<span class="c1">'+l+'</span>'; // Beschriftung der Ebene 1 im Kreis (wie im Chart)
 const SUBS='Teilwellen: 1–5, A–C, A–E, W–Y oder W–Z'; // seit 11.12.2026 Größe 3 (eine Größe kleiner als das Muster, das Größe 2 hat)
 const W2=k=>'<b>'+pgTxt(2,wn(k))+'</b>'; // Welle des Musters im Text in Größe 2, z. B. (B) (seit 11.12.2026; vorher im Kreis)
 const tfBar=()=>(IMG?'':'<div class="pgtf" role="group" aria-label="Zeiteinheit">'+PGTF.map(([n,h])=>'<button data-tf="'+h+'" class="'+(h===tf?'on':'')+'" aria-pressed="'+(h===tf)+'">'+n+'</button>').join('')+'</div>')+
  '<div class="pgzm" role="group" aria-label="Zoom">'+(IMG?'<button data-zr aria-label="Ansicht zurücksetzen" title="Ansicht zurücksetzen">'+ICON.reset+'</button>':'')+'<button data-zm="-" aria-label="Herauszoomen">−</button><button data-zm="+" aria-label="Hineinzoomen">+</button></div>';
 // Legende der Wellengrößen (seit 27.11.2026, Lenny; sechs seit 26.11.2026 abends): kompakt, auf dem Handy eingeklappt (Tipp auf „Wellengrößen“ klappt auf)
 const legend='<details class="pglg"'+(innerWidth>=600?' open':'')+'><summary>Wellengrößen</summary><span class="pglgl" aria-label="Beschriftung der Wellengrößen">'+[1,2,3,4,5,6].map(l=>'<span class="pglgi"><span class="wlg wlg'+l+'">'+pgTxt(l,'1')+'</span> '+['','sehr groß','groß','mittel','klein','sehr klein','kleinste'][l]+'</span>').join('<span class="mut" aria-hidden="true"> · </span>')+'</span> <span class="mut">· kleinere Labels erscheinen beim Hineinzoomen</span></details>';
 const LFZ=lev=>lev>=4?'font-size:11px;':lev===3?'font-size:12px;':''; // Schriftgröße je Wellengröße (Größe 1 im Kreis, eigene Größe)
 const wn=k=>pgLab(fam()[0].key,k);
 // Ansicht einrichten (Breite am fertigen Rahmen messen; beim ersten Mal Zeiteinheit und Kerzenbreite wählen)
 const initView=()=>{size();
  if(sc===null){ // erste Anzeige: feinste Zeiteinheit (4h, D, W), in der sichtbarer Teil + Zukunftszone mit mindestens 4 px je Kerze die Breite füllen
   tf=IMG?1:[4,24,168].find(h=>bwFit(h)>=4)||168;startView(tf)}
  sc=clampSc(sc);if(!CNT||m.done)return;room().forEach(grow)}; // Leicht: Platz für die Welle, die gerade dran ist (erweitert nur)
 // keepView: kein Verrutschen beim Punktsetzen, der Chart rückt innerhalb einer Runde nie nach oben (26.11.2026, Lenny)
 const render=fb=>FR?frRender(fb):keepView(m,()=>render0(fb)),render0=fb=>{fbLast=fb;
  {const cu=cur(),ws=waves();
   // Erster Satz als ganzer Satz über t() in eigenem span (19.12.2026, Lenny): vorher zerfiel er an den Wellen-Labels in Bruchstücke ohne Übersetzung,
   // und das Ende verschmolz mit dem nächsten Satz („in der grauen Zone. Welle“)
   const ltask=cu=>'<span>'+t(ws.length>1?'Der Chart bricht nach Welle {0} ab. Plane die fehlenden Wellen {1} in der grauen Zone.':'Der Chart bricht nach Welle {0} ab. Plane die fehlende Welle {1} in der grauen Zone.',W2(CNT.cut),ws.length>1?ws.map(W2).join(', '):W2(ws[0]))+'</span> '+
    (m.done?'':cu?(cu.needChar?'<b>Jetzt die Welle '+W2(cu.k)+'.</b> Wähle zuerst, wie sie sich unterteilt ('+SUBS+'), und tippe dann ihre Punkte in die graue Zone.':'Welle '+W2(cu.k)+' als '+PGK[cu.kind].t+': Setze ihre Teilwellen rechts der Grenze. Nächster Punkt <span class="nextpt">'+pgSubL(cu.kind,cu.have)+'</span>'+(cu.have===cu.n-1?', er ist zugleich das Ende von Welle '+W2(cu.k)+'.':'.')):'Alle Wellen gesetzt. Prüfe deine Planung.');
   $('#view').innerHTML='<p class="kick">Wie geht es weiter?'+(lvl==='schwer'?' · Schwer':'')+'</p><p class="task">'+ltask(cu)+'</p>'+
    '<div class="pgk" role="group" aria-label="Zählweise der Welle"'+(cu&&cu.needChar&&!m.done?stepAt(m,'zw'+cu.k):'')+'>'+Object.keys(PGK).map(k=>{const on=cu&&!cu.needChar&&cu.kind===k,ok=cu&&cu.needChar&&!m.done;return'<button data-ch="'+k+'"'+(on?' class="on" aria-pressed="true"':'')+(ok?'':' disabled')+'>'+PGK[k].t+'</button>'}).join('')+'</div>'+ // immer da, sonst ändert sich die Höhe über dem Chart (26.11.2026)
    '<div class="chart pgc" id="pgc"'+(cu&&!cu.needChar&&!m.done?stepAt(m,'pt'+cu.k):'')+'></div>'+legend+
    '<div class="dock">'+(m.done?'<button class="p" id="real" '+(m.shown?'disabled':'')+'>Tatsächlichen Verlauf zeigen</button><button class="p" id="nxt">Nächster Chart</button>':
     '<button class="p" id="chk" '+(cu?'disabled':'')+'>Prüfen</button><button id="idk">'+(MT?'Überspringen':'Ich weiß nicht')+'</button><button id="und">Rückgängig</button><button id="rst">Neu setzen</button>')+'</div>'+
    '<div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
   // Höhe des längsten Aufgabentexts dieser Runde reservieren: je fehlende Welle die Frage nach der Zählweise und der Text beim letzten Punkt (26.11.2026)
   if(!m.done)taskMin(ws.flatMap(k=>[ltask({k,needChar:true})].concat(Object.keys(PGK).map(kind=>ltask({k,kind,n:PGK[kind].l.length,have:PGK[kind].l.length-1})))))}
  initView();
  $('#pgc').innerHTML=pic()+tfBar()+'<button id="pgend" class="pgend" hidden>Zum Ende springen</button>'; // Hinweis beim Rundenstart (17.12.2026)
  bindChart();
  if(m.done){$('#real').onclick=()=>{m.shown=true;render(fb+'<p class="mut">Darübergelegt: der tatsächliche Verlauf, im selben Maßstab. Gestrichelt darunter: deine Prognose. Nur zum Vergleich: Punkte gibt es für regelkonformes Planen, nicht für Treffer.</p>')};$('#nxt').onclick=()=>tutNext(()=>progn(arg,lvl));return}
  const cu=cur();
  document.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{m.ch[cu.k]=b.dataset.ch;render()});
  $('#und').onclick=()=>{const g=segs().pop();if(!g)return;if(g.pts.length)m.pts.pop();else delete m.ch[g.k];m.lines=[];render()};
  $('#rst').onclick=()=>{m.ch={};m.pts=[];m.lines=[];render()};
  $('#chk').onclick=verify;
  $('#idk').onclick=idk;
 };
 // Tippen: beim Zählen rastet der Punkt am Chart ein; beim Planen setzt er den nächsten Punkt in der Zukunftszone
 const tap=(px,py,touch,alt)=>{
  if(FR)return frTap(px,py,touch,alt);
  const c=cur(),t=Tof(px),last=m.pts.length?m.pts[m.pts.length-1].x:CNT.t[CNT.cut];
  if(!c)return;
  if(c.needChar)return toast('Wähle zuerst die Zählweise von Welle '+wn(c.k)+'.');
  if(t<=last+.3||t>ZR())return toast(zoneMsg);
  m.pts.push({x:t,p:Pof(Math.max(6,Math.min(H-BP-2,py)))});if(py<TP+24||py>H-BP-24)grow(m.pts[m.pts.length-1].p);m.lines=[];render()}; // am Rand: Achse erweitern
 // Gesten trennen: auf einem Punkt ansetzen und ziehen = Punkt verschieben; auf freier Fläche bewegen = Chart verschieben; kurz tippen = Punkt setzen.
 // Wischen im eigenen Bild (20.12.2026, Lenny): Ein Finger verschiebt zuerst den Chart; ist sein oberes bzw. unteres Ende erreicht, scrollt dieselbe Bewegung
 // die Seite weiter (Rest der senkrechten Bewegung), beim Loslassen mit Schwung wie beim normalen Scrollen. Waagerecht bleibt die Zeitachse.
 const OCPG={s:[],raf:0};
 const ocPage=(d,ts)=>{cancelAnimationFrame(OCPG.raf);OCPG.raf=0;window.scrollBy(0,d);OCPG.s.push({d,ts});while(OCPG.s.length&&ts-OCPG.s[0].ts>100)OCPG.s.shift()};
 const ocFling=ts=>{const s=OCPG.s.filter(q=>ts-q.ts<=100);OCPG.s=[];if(!s.length||ts-s[s.length-1].ts>60||calm())return;let v=s.reduce((p,q)=>p+q.d,0)/Math.max(16,ts-s[0].ts); // Pixel je ms
  let last=performance.now();const step=now=>{const dt=Math.min(40,now-last);last=now;const y0=scrollY;window.scrollBy(0,v*dt);v*=Math.pow(.995,dt);
   if(Math.abs(v)<.03||scrollY===y0){OCPG.raf=0;return}OCPG.raf=requestAnimationFrame(step)};OCPG.raf=requestAnimationFrame(step)};
 const bindChart=()=>{const svg=$('#svg'),eb=$('#pgend');
  const loc=ev=>{const b=svg.getBoundingClientRect();return[ev.clientX-b.left,ev.clientY-b.top]};
  const endBtn=()=>{eb.hidden=!!IMG||X(c0)<=W-24};                         // Ende des Verlaufs nicht mehr im Bild
  const upd=()=>{fitY();redraw(svg,pic());endBtn()};
  endBtn();eb.onclick=()=>{sc=homeSc();upd()};
  // Zeiteinheit umschalten: die Bildmitte bleibt an derselben Stelle der Zeitachse, Punkte behalten Zeit und Preis
  document.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{saveV();loadV(+b.dataset.tf); // jede Zeiteinheit hat ihre eigene Ansicht (beim ersten Mal die Start-Ansicht)
   document.querySelectorAll('[data-tf]').forEach(x=>{const on=+x.dataset.tf===tf;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});upd()});
  const cur0=FR&&!FR.done?(FR.md==='draw'?'crosshair':'default'):'grab'; // Mauszeiger je Werkzeug
  if(IMG)svg.style.touchAction='none';else chTouch(svg); /* Spielmodus: senkrecht wischen scrollt die Seite nativ (17.12.2026, Lenny), waagerecht verschiebt; eigenes Bild: ein Finger verschiebt in alle Richtungen */svg.style.display='block';svg.style.cursor=cur0;
  if(FR&&!FR.done&&FR.md==='sel')svg.onpointermove=e=>{if(GEST||e.pointerType==='touch')return;const [x,y]=loc(e);svg.style.cursor=FR.pts.some(q=>Math.hypot(X(q.t)-x,Y(q.p)-y)<12)?'move':'default'};
  // Zoom-Knöpfe: um die Bildmitte
  document.querySelectorAll('[data-zm]').forEach(b=>b.onclick=()=>{zoomAt(b.dataset.zm==='+'?1.5:1/1.5,W/2,(H-BP)/2);saveV();redraw(svg,pic());endBtn()});
  // Bild (24.11.2026): Startansicht über den Knopf oder Doppelklick auf die freie Fläche (im Werkzeug Zeichnen setzt ein Klick einen Punkt,
  // daher nur beim Auswählen und im fertigen Ergebnis; seit 25.11.2026 auch nicht mehr auf dem Streifen, dort setzt ein Tipp jetzt einen Punkt)
  const rv=$('[data-zr]');if(rv)rv.onclick=()=>{startView(1);saveV();upd()};
  if(IMG)svg.ondblclick=e=>{const [px,py]=loc(e);if(FR&&!FR.done&&FR.md==='draw')return;if(FR&&FR.pts.some(q=>Math.hypot(X(q.t)-px,Y(q.p)-py)<14))return;startView(1);saveV();upd()};
  // Strg/Cmd + Mausrad bzw. Trackpad-Zoom: um die Mausposition. Sonst verschieben Mausrad und Trackpad den Chart; am Anschlag scrollt die Seite normal weiter
  // Mausrad (seit 13.11.2026): ohne Taste nur die Zeitachse strecken (nach oben) bzw. stauchen (nach unten), um die Mausposition;
  // Strg/Cmd + Mausrad zoomt in alle Richtungen; waagerechtes Wischen am Trackpad verschiebt. Über dem Chart scrollt die Seite nie.
  svg.onwheel=e=>{e.preventDefault();const [x,y]=loc(e),k=e.deltaMode===1?33:e.deltaMode===2?400:1,dx=e.deltaX*k,dy=e.deltaY*k;
   if(e.ctrlKey||e.metaKey){zoomAt(Math.exp(-Math.max(-60,Math.min(60,dy))*.004),x,y);saveV();redraw(svg,pic());endBtn();return}
   if(Math.abs(dx)>Math.abs(dy)){const n=clampSc(sc+dx);if(n!==sc){sc=n;upd()}return}
   zoomX(Math.exp(-Math.max(-120,Math.min(120,dy))*.002),x);saveV();upd()};
  // Schwebende Leiste am gewählten Label: Knöpfe bekommen den Tipp, der Chart nicht (keine Auswahl, kein Verschieben)
  svg.onclick=e=>{const b=e.target.closest&&e.target.closest('[data-sb]');if(!b||b.disabled||!FR||FR.done)return;e.preventDefault();e.stopPropagation();const q=FR.pts.find(x=>x.id===FR.sel);if(!q)return;
   if(b.dataset.sb==='del')frDel();else frSize(q.c,b.dataset.sb==='big'?-1:1)};
  if(IMG)svg.oncontextmenu=e=>e.preventDefault(); // rechte Maustaste verschiebt den Chart (27.11.2026), kein Kontextmenü
  svg.onpointerdown=e=>{if(e.button&&!(IMG&&e.button===2))return;if(e.target.closest&&e.target.closest('.pgsb'))return;
   if(OCPG.raf){cancelAnimationFrame(OCPG.raf);OCPG.raf=0} // Schwung anhalten, sobald der Finger wieder aufsetzt
   if(GEST){const g=GEST;if(e.pointerType==='touch'&&g.touch&&!g.pinch){e.preventDefault();const a=g.pos();g();pinch(a,{id:e.pointerId,x:e.clientX,y:e.clientY})}else g();return} // zweiter Finger: Zwei-Finger-Zoom, nichts setzen
   // Fangradius: Finger größer als Maus. Läuft eine Zählung, wird ein Punkt nicht ausgewählt oder verschoben: Tippen setzt dann das
   // nächste Label genau auf diesen Pivot (sk), Ziehen verschiebt den Chart.
   e.preventDefault();const [px,py]=loc(e),touch=e.pointerType==='touch',panB=!!IMG&&(e.button===2||SPK); // panB: nur verschieben (rechte Maustaste, Leertaste)
   // Verlauf nachzeichnen (23.11.2026): ein Finger bzw. die Maus zeichnet, ein zweiter Finger zoomt (Strich verworfen)
   // Seit 27.11.2026 (Lenny, Video): Streifen unten streckt/staucht auch beim Nachzeichnen, rechte Maustaste bzw. Leertaste + Ziehen verschiebt
   if(IMG&&IMG.trace&&FR&&!FR.done&&!panB&&py<H-BP){const id=e.pointerId,S=[{t:Tof(px),p:Pof(py)}];let lx=e.clientX,ly=e.clientY;TRS=S;
    const mv=ev=>{if(ev.pointerId!==id)return;lx=ev.clientX;ly=ev.clientY;const [x,y]=loc(ev);S.push({t:Math.max(0,Math.min(c0,Tof(x))),p:Pof(Math.max(TP,Math.min(H-BP,y)))});redraw(svg,pic())};
    const stop=()=>{GEST=null;TRS=null;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
    const up=ev=>{if(ev.pointerId!==id)return;stop();if(ev.type==='pointerup')frDo(()=>ocApply(S));frRender(fbLast)}; // ein Strich = ein Schritt für Rückgängig
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);GEST=stop;stop.touch=touch;stop.pos=()=>({id,x:lx,y:ly});return}
   if(py>=H-BP&&!IMG)return axisDrag(e,px); // Bild: der Streifen unten streckt nur beim Ziehen (Modus 'ax'); ein Tipp dort wirkt wie im Chart (25.11.2026) // Zeitachse: ziehen staucht/streckt, Doppeltipp setzt zurück, nie einen Punkt setzen
   let k=-1,sk=-1,lk=-1,best=touch?28:12,grp=[],gs=[],mq=null;
   // Werkzeug (seit 13.11.2026, Lenny): Zeichnen = Tipp auf einen Punkt setzt den neuen Punkt genau auf diesen Pivot (sk), Ziehen verschiebt
   // nur den Chart; Auswählen = Tipp wählt aus, Ziehen auf einem Punkt verschiebt ihn (k). Kein Werkzeug tut, was das andere tut.
   if(FR&&!FR.done&&!panB&&!(IMG&&IMG.trace)){const dr=FR.md==='draw';FR.pts.forEach((q,j)=>{if(dr&&FR.ac!==null&&q.c===FR.ac)return;const d=Math.hypot(X(q.t)-px,Y(q.p)-py);if(d<best){best=d;k=j}});
    if(k>=0){const q0=FR.pts[k];grp=FR.pts.filter(q=>q.t===q0.t&&q.p===q0.p);if(dr)k=-1} // grp: alle Punkte auf demselben Pivot
    // Seit 14.11.2026 (Lenny): Auswählen. Tipp direkt auf ein Label wählt genau dieses (lk). Am gemeinsamen Pivot: kleinste Welle zuerst,
    // erneutes Tippen die nächstgrößere. Ziehen verschiebt nur das gewählte Label (mq), die anderen auf dem Pivot bleiben stehen.
    if(!dr){const hitL=pad=>LBX.filter(b=>Math.abs(b.x-px)<=b.w/2+pad&&Math.abs(b.y-py)<=b.h/2+pad).sort((a,b)=>Math.hypot(a.x-px,a.y-py)-Math.hypot(b.x-px,b.y-py))[0];
     const L=hitL(0)||(k<0?hitL(touch?8:3):null); // genau auf dem Label: immer dieses Label; knapp daneben nur, wenn dort kein Punkt liegt
     if(L)lk=FR.pts.findIndex(q=>q.id===L.id);
     if(lk>=0){k=-1;grp=[]}
     else if(k>=0){const lvc=c=>(FR.cm[c]||{lev:1}).lev;gs=grp.slice().sort((a,b)=>lvc(b.c)-lvc(a.c)||b.i-a.i);mq=gs.find(q=>q.id===FR.sel)||gs[0]}}}
   if(CNT&&!m.done)m.pts.forEach((q,j)=>{const d=Math.hypot(X(q.x)-px,Y(q.p)-py);if(d<best){best=d;k=j}}); // k: geplanter Punkt direkt unter dem Finger
   if(touch&&!IMG)svg._hold=k>=0||!!mq; // Punkt gegriffen: die Geste gehört dem Chart, die Seite scrollt nicht
   const x0=e.clientX,y0=e.clientY,s0=sc,B0=BW,ta=Tof(px),T0=performance.now(),id=e.pointerId,zy=zoomedY(),inAx=IMG&&py>=H-BP;let mode='',ly=y0,lx=x0,dw=null,lsn=null,lkey='',t00=0,p00=0,hs0=null; // hs0: Stand vor dem Verschieben (Rückgängig)
   const stop=()=>{GEST=null;svg._hold=false;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);svg.style.cursor=cur0;saveV()};
   const mv=ev=>{if(ev.pointerId!==id)return;const dx=ev.clientX-x0,dy=ev.clientY-y0;
    if(!mode&&Math.hypot(dx,dy)>(k>=0||!touch?5:8)){mode=panB?'h':inAx?'ax':k>=0?'p':touch&&!IMG&&Math.abs(dy)>Math.abs(dx)?'v':'h'; /* Maus: ab 5 px ziehen statt klicken; Bild: ein Finger verschiebt in alle Richtungen */svg.style.cursor='grabbing';if(mode==='p'){m.lines=[];if(FR&&mq){hs0=frSnap();FR.sel=mq.id;FR.pw={c:mq.c,k:Math.max(1,mq.i)};dw=wantOf(mq.c,mq.i);t00=mq.t;p00=mq.p}}}
    // nur das gewählte Label bewegt sich. Seit 16.11.2026: Der Punkt folgt dem Finger (am Handy 34 px darüber, damit man ihn sieht),
    // ein Ring zeigt, wo er einrasten wird (snapPt); wechselt das Ziel, vibriert das Handy kurz. Alt (PC): frei, ohne Einrasten.
    // Seit 18.11.2026 (Lenny): Der Punkt bleibt zwischen Vorgänger und Nachfolger seiner Zählung (gleiches Label, nie umsortiert).
    // Darüber hinaus stoppt er an der Grenze; eingerastet wird nur innerhalb (tmin/tmax), sonst bleibt das letzte gültige Ziel.
    if(mode==='p'&&FR){const [x,yf]=loc(ev),y=yf-(touch?34:0),nb=FR.pts.filter(q=>q.c===mq.c&&q!==mq),pv=nb.filter(q=>q.i<mq.i).sort((a,b)=>b.i-a.i)[0],nx=nb.filter(q=>q.i>mq.i).sort((a,b)=>a.i-b.i)[0];
     const t0=Tof(x),lo3=pv?pv.t+.02:0,hi3=nx?nx.t-.02:ZR(),t=Math.max(lo3,Math.min(hi3,t0)),p=Pof(Math.max(6,Math.min(H-BP-2,y)));if(t0<lo3||t0>hi3)ordHint();mq.t=t;mq.p=p;
     let sn=snapPt(X(t),y,{touch,want:dw,alt:ev.altKey,self:mq,tmin:pv?pv.t:undefined,tmax:nx?nx.t:undefined});if(sn&&((pv&&!(sn.t>pv.t))||(nx&&!(sn.t<nx.t))))sn=null;if(!sn)sn=lsn||{t:t00,p:p00,hl:mq.hl,kind:'pt'};const key=sn&&sn.kind!=='free'?sn.t+','+sn.p:'';if(key&&key!==lkey&&touch)buzz();lkey=key;lsn=sn;SNAPR=key?sn:null;
     if(y<TP+24||y>H-BP-24)grow(p);redraw(svg,pic())}
    else if(mode==='p'){const [x,y]=loc(ev),lo2=(k?m.pts[k-1].x:CNT.t[CNT.cut])+.3,hi2=k<m.pts.length-1?m.pts[k+1].x-.3:ZR(); // nur dieser Punkt bewegt sich; Punkte bleiben zeitlich in Reihenfolge
     if(Tof(x)<lo2||Tof(x)>hi2)ordHint();
     m.pts[k]={x:Math.max(lo2,Math.min(hi2,Tof(x))),p:Pof(Math.max(6,Math.min(H-BP-2,y)))};if(y<TP+24||y>H-BP-24)grow(m.pts[k].p);redraw(svg,pic())} // am Rand: Achse erweitern
    else if(mode==='h'){sc=clampSc(s0-dx);if(zy||IMG){panY(ev.clientY-ly);if(IMG&&touch){const sp=Math.min(yr[1]-yr[0],IMG.h),a=Math.max(0,Math.min(IMG.h-sp,yr[0])),rest=(yr[0]-a)*(H-TP-BP)/sp;if(Math.abs(rest)>.01){yr=[a,a+sp];ocPage(-rest,ev.timeStamp)}}}upd()}
    else if(mode==='ax'){BW=Math.max(bwMin(),Math.min(bwMax(),B0*axF(dx)));sc=clampSc((ta+.5)*BW/tf-px);redraw(svg,pic())} // Bild: Streifen ziehen streckt/staucht // waagerecht verschieben, hineingezoomt auch senkrecht; der Maßstab bleibt
    else if(mode==='v'){} // senkrecht wischen: die Seite scrollt nativ (touch-action pan-y, seit 17.12.2026; vorher scrollBy)
    ly=ev.clientY;lx=ev.clientX};
   // Loslassen ohne Bewegung = Tippen (auch dicht neben einem Punkt: dann entsteht der nächste Punkt, der alte bleibt, wo er ist)
   const up=ev=>{if(ev.pointerId!==id)return;stop();if(mode==='h'&&IMG&&touch&&ev.type==='pointerup')ocFling(ev.timeStamp);
    if(mode==='p'&&FR){SNAPR=null;if(lsn){mq.t=lsn.t;mq.p=lsn.p;mq.hl=lsn.hl}if(!frRelevel(mq.c))toast(FRTOO);if(hs0&&frSnapKey(hs0)!==frSnapKey(frSnap()))frPush(hs0);FR.err={};m.lines=[];return frRender()} // loslassen: der Punkt springt an die Stelle des Rings
    if(mode==='p')return render();
    if(panB||(IMG&&IMG.trace))return; // Verschiebe-Taste bzw. Nachzeichnen: ein Tipp setzt nichts
    if(ev.type==='pointerup'&&!mode&&performance.now()-T0<800){
     // doppelt ausgelöster Tipp (Touch): derselbe Fleck innerhalb von 350 ms zählt nur einmal
     const nw=performance.now();if(FR&&lastTap&&nw-lastTap.t<350&&Math.hypot(px-lastTap.x,py-lastTap.y)<12)return;lastTap={t:nw,x:px,y:py};
     if(touch)PGTAPT=nw; // der nachlaufende Click dieses Tipps darf keinen Knopf treffen (siehe PGTAPT)
     if(FR&&!FR.done&&lk>=0){const q=FR.pts[lk];FR.sel=q.id;FR.pw={c:q.c,k:Math.max(1,q.i)};return frRender(fbLast)} // Tipp direkt auf ein Label: genau dieses
     if(FR&&!FR.done&&k>=0){ // auswählen; mehrere Punkte auf demselben Pivot: erst die kleinste Welle, erneutes Tippen wechselt zur nächstgrößeren
      const cur=gs.findIndex(q=>q.id===FR.sel),q=gs[(cur+1)%gs.length];
      FR.sel=q.id;FR.pw={c:q.c,k:Math.max(1,q.i)};return frRender(fbLast)}
     if(IMG&&FR&&FR.done){ocHit(px,py);return} // nach dem Prüfen: Befunde und Grenzlinien antippen (20.12.2026)
     if(!m.done)tap(px,IMG?Math.min(py,H-BP-1):py,touch,ev.altKey)}};
   addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);GEST=stop;stop.touch=touch;stop.pos=()=>({id,x:lx,y:ly})};
  // Zeitachse ziehen (alle Geräte): nach rechts strecken, nach links stauchen, um die Stelle, an der man ansetzt. Doppeltipp: zurücksetzen.
  const AXST={last:0};let lastTap=null; // Ziehen und Doppeltipp: axDrag (js/chart/zeichnen.js, seit 04.12.2026 gemeinsam mit zlOpen)
  const axisDrag=(e,px)=>{const B0=BW,t0=Tof(px);
   const end=axDrag(e,{st:AXST,move:f=>{BW=Math.max(bwMin(),Math.min(bwMax(),B0*f));sc=clampSc((t0+.5)*BW/tf-px);redraw(svg,pic());endBtn()},
    end:()=>{GEST=null;saveV()},reset:()=>{resetX();saveV();upd()}});
   GEST=end;end.touch=e.pointerType==='touch';end.pos=()=>({id:e.pointerId,x:e.clientX,y:e.clientY})};
  // Zwei Finger: Abstand ändert den Zoom (um die Mitte zwischen den Fingern), die Mitte verschiebt den Chart
  const pinch=(a,b)=>{const r0=svg.getBoundingClientRect(),V0={BW,sc,yr:yr.slice()},cur={[a.id]:{x:a.x,y:a.y},[b.id]:{x:b.x,y:b.y}},d0=Math.hypot(a.x-b.x,a.y-b.y)||1,mx0=(a.x+b.x)/2-r0.left,my0=(a.y+b.y)/2-r0.top;
   const mv=ev=>{if(!cur[ev.pointerId])return;ev.preventDefault();cur[ev.pointerId]={x:ev.clientX,y:ev.clientY};const A=cur[a.id],B=cur[b.id],d=Math.hypot(A.x-B.x,A.y-B.y)||1;
    BW=V0.BW;sc=V0.sc;yr=V0.yr.slice();zoomAt(d/d0,mx0,my0);sc=clampSc(sc-((A.x+B.x)/2-r0.left-mx0));panY((A.y+B.y)/2-r0.top-my0);redraw(svg,pic());endBtn()};
   const end=()=>{GEST=null;removeEventListener('pointermove',mv);removeEventListener('pointerup',fin);removeEventListener('pointercancel',fin);saveV()},fin=ev=>{if(cur[ev.pointerId])end()};
   addEventListener('pointermove',mv,{passive:false});addEventListener('pointerup',fin);addEventListener('pointercancel',fin);GEST=end;end.pinch=true};
 };
 // Fensterbreite geändert (z. B. Handy gedreht): neu zeichnen. Die Höhe bleibt, damit der Chart beim Scrollen am Handy nicht springt.
 const onRs=()=>{if(PGS.m!==m||!$('#svg.pgsvg'))return removeEventListener('resize',onRs);const w=W;size();if(W!==w&&!GEST)render(fbLast)};
 if(!ST)addEventListener('resize',onRs);
 const fail=()=>{m.failed=true;if(st.streak&&!MT)st.streak=0,stats()};
 const {extVis,terFails,fitsK,reads,subFail,altInfo,evalQ}=pgPruefer(()=>({CNT,R})); // seit 09.12.2026 in js/modi/prognose-pruefen.js (EW-Marathon)
 // ---- Schwer (Neubau 11.11.2026, Lenny): frei zählen und prognostizieren. Die App gibt nichts vor und schließt nichts selbst ab.
 // Seit dem zweiten Umbau am selben Tag wählt man keine Ebene mehr: Man wählt nur die Zählweise und setzt Punkte. Jede Folge von Punkten,
 // die man hintereinander setzt, ist eine Zählung (FR.pts[].c). Welche Zählung die größere Welle ist, bestimmt frSeries aus der Lage:
 // Liegt eine Zählung ganz in einer Welle einer anderen, ist sie eine Wellengröße kleiner. Die Beschriftung folgt automatisch
 // (größte ①, mittlere (1), kleinste 1) und stellt sich um, wenn später eine größere Zählung dazukommt.
 const frSeq=z=>PAT[PGZL[z]].labels; // Labels 0..n einer Zählweise
 // Regelname eines Teilmusters mit Ebene (26.11.2026, Lenny): „Welle B überschreitet den Start von Welle A“ → „Teilwelle (b) in Welle B überschreitet
 // den Start von Teilwelle (a)“ (die erste Nennung mit der übergeordneten Welle)
 const subRule=(D,q,id,lev,wk,noIn)=>{if(id==='struct')return satz('die Richtungen der Teilwellen passen nicht');const fl=FLIP;FLIP=D.sign(q)<0;
  // Englisch (20.12.2026): Satz aus dem übersetzten Regelnamen bauen (das Dokument übersetzt sonst nur Bruchstücke wie „Subwave (4) überschneidet Teilwelle (1)“)
  // Seit 23.12.2026 als Satz in beiden Sprachen (gespeichert wird immer der deutsche)
  const nm=mt(D.rules[id].name),mk=en=>{let first=true;return(en?tx(nm):nm).replace(en?/\b([Ww])ave[\s\u00a0]+([A-Z]|\d)\d?(?![\w])/g:/(W)elle[\s\u00a0]+([A-Z]|\d)\d?(?![\w])/g,(m0,W,l,ix)=>{
   const r=(en?(ix?'subwave ':'Subwave '):'Teilwelle ')+pgTxt(Math.min(PGMAXL,lev+1),l)+(first&&!noIn?(en?' in wave ':' in Welle ')+wk:'');first=false;return r})},t=new Satz(mk(false),SPR_ON?mk(true):'');FLIP=fl;return t};
 const frTxt=(lev,z,i)=>pgTxt(lev,pgLab(PGZL[z],i)),frHtml=(lev,z,i)=>!i?'Start':pgCirc(lev)?C1(frTxt(lev,z,i)):frTxt(lev,z,i); // Start (0) ohne Label (seit 12.11.2026)
 const SIZE=PGSIZE; // Namen der sechs Wellengrößen
 // Zählungen mit Wellengröße. Je Zählung: own = eigene Punkte (nach Zeit), ps = Punkte ab Start 0 (fehlender Start bzw. fehlendes letztes Label
 // aus der Welle darüber ergänzt, impl), par/pk = Zählung und Welle darüber, lev = Wellengröße (1 = größte), bad = Labels folgen nicht aufeinander.
 // Seit 12.11.2026 (Lenny) feste Reihenfolge der Wellengrößen: Die Größe jeder Zählung wird beim Start festgelegt (FR.cm, siehe frMeta)
 // und nicht mehr aus der Lage erraten. frSeries sucht nur noch die übergeordnete Zählung: gewählt (par/pk) oder die Welle einer Zählung
 // genau eine Größe größer, in der die Zählung liegt.
 const frSeries=()=>{const by={};FR.pts.forEach(q=>(by[q.c]=by[q.c]||[]).push(q));
  const out=Object.keys(by).map(c=>{const pts=by[c].slice().sort((a,b)=>a.t-b.t||a.i-b.i),cm=FR.cm[c]||{lev:1};
   return{c:+c,z:pts[0].z,pts,own:pts.map(q=>({t:q.t,p:q.p,id:q.id})),par:null,pk:0,open:false,ps:null,endImpl:false,bad:null,lev:Math.max(1,Math.min(PGMAXL,cm.lev||1)),cm}});
  out.forEach(S=>{for(let j=1;j<S.pts.length;j++)if(S.pts[j].i!==S.pts[j-1].i+1){S.bad={a:S.pts[j-1],b:S.pts[j]};break}});
  const P_=S=>S.ps||S.own,i0=S=>S.ps?(S.o||0):S.pts[0].i,len=S=>{const a=P_(S);return a[a.length-1].t-a[0].t};
  // Welle von S (Label-Index ihres Endes), in der C ganz liegt; 0 = keine. Beginnt C mit 0, darf C am Start der Welle beginnen, sonst danach.
  const waveOf=(C,S)=>{if(C===S)return 0;const P=P_(S),f=C.own[0].t,l=C.own[C.own.length-1].t,z0=C.pts[0].i===0;
   for(let j=1;j<P.length;j++){const a=P[j-1].t,b=P[j].t;if((z0?a<=f:a<f)&&l<=b&&(f>a||l<b||C.own.length>2))return i0(S)+j}return 0};
  // von groß nach klein: so steht die Zählung darüber (samt ergänztem Start bzw. Ende) schon fest
  Array.from({length:PGMAXL},(_,i)=>i+1).forEach(L=>out.filter(C=>C.lev===L).forEach(C=>{let best=null;
   const ex=C.cm.par!=null&&out.find(S=>S.c===C.cm.par&&S.lev===L-1);
   if(ex)best={S:ex,k:C.cm.pk,open:!P_(ex)[C.cm.pk-i0(ex)]};
   else if(L>1){out.forEach(S=>{if(S.lev!==L-1)return;const k=waveOf(C,S);if(!k)return;const P=P_(S),j=k-i0(S),d=P[j].t-P[j-1].t;if(!best||d<best.d)best={S,k,d}});
    if(!best&&!C.bad&&C.pts[0].i<=1){ // offene Welle: C unterteilt die nächste, noch nicht gesetzte Welle einer unfertigen Zählung eine Größe darüber
     const f=C.own[0].t;let o=null;
     out.forEach(S=>{if(S.lev!==L-1||S.bad||S.endImpl)return;const n=frSeq(S.z).length-1,li=S.pts[S.pts.length-1].i;if(li>=n)return;
      const P=P_(S),lt=P[P.length-1].t;if(C.pts[0].i?lt<f:Math.abs(lt-f)<1e-6)if(!o||lt>o.lt)o={S,lt,k:li+1}});
     if(o)best={...o,open:true}}}
   C.par=best?best.S:null;C.pk=best?best.k:0;C.open=!!(best&&best.open);
   const own=C.own,P=C.par&&P_(C.par),j=C.par&&C.pk-i0(C.par);let ps=null;
   if(C.pts[0].i===0)ps=own.slice();
   else if(C.pts[0].i===1&&C.par){const st=C.open?P[P.length-1]:P[j-1];if(st)ps=[{t:st.t,p:st.p,impl:1}].concat(own)}
   // Teil-Zählung (20.12.2026, Lenny; nur im eigenen Bild): beginnt mit einer späteren Welle („Ende 2 → 3 → 4“), o = Label des ersten Punkts
   if(!ps&&IMG&&!C.bad&&C.pts[0].i>=1){ps=own.slice();C.o=C.pts[0].i}
   // letztes Label weggelassen: Die Zählung endet am Ende der Welle darüber
   if(ps&&C.par&&!C.open&&!C.bad&&P[j]&&C.pts[C.pts.length-1].i===frSeq(C.z).length-2&&own[own.length-1].t<P[j].t){ps=ps.concat({t:P[j].t,p:P[j].p,impl:1});C.endImpl=true}
   C.ps=ps}));
  out.forEach(C=>{C.depth=C.lev});
  // Nicht eindeutig: zwei Zählungen derselben Größe überschneiden sich, oder eine kleinere liegt nicht in einer Welle der größeren
  const sp=S=>{const a=P_(S);return[a[0].t,a[a.length-1].t]};
  out.conf=[];out.forEach((A,x)=>out.forEach((B,y)=>{if(y<=x||A.bad||B.bad)return;const[a0,a1]=sp(A),[b0,b1]=sp(B);if(Math.min(a1,b1)-Math.max(a0,b0)<=.5)return;
   if(A.lev===B.lev||(A.lev===B.lev-1&&B.par!==A&&!B.par)||(B.lev===A.lev-1&&A.par!==B&&!A.par))out.conf.push([A,B])}));
  out.i0=i0;out.P_=P_;out.waveOf=waveOf;
  return out};
 // Wellengröße einer neuen Zählung ohne gewählte Welle (erster Punkt bei Zeit t):
 // a) die erste Zählung ist die große Welle; b) beginnt sie in einer Welle einer bestehenden Zählung (auch an deren Start), ist sie
 // eine Größe kleiner; c) sonst (außerhalb aller Wellen, z. B. am Ende einer Zählung) dieselbe Größe wie die Zählung, an die sie anschließt.
 const frMeta=t=>{const all=frSeries();if(!all.length)return{lev:1,par:null,pk:0};let inn=null,near=null;
  all.forEach(S=>{const P=all.P_(S);for(let j=1;j<P.length;j++){const a=P[j-1].t,b=P[j].t;if(a-1e-6<=t&&t<b-1e-6){const d=b-a;if(!inn||d<inn.d||(d===inn.d&&S.lev>inn.S.lev))inn={S,d,k:all.i0(S)+j}}}
   const [a0,a1]=[P[0].t,P[P.length-1].t],dd=t>=a1?t-a1:a0-t;if(dd>=-1e-6&&(!near||dd<near.d))near={S,d:dd}});
  if(inn)return inn.S.lev>=PGMAXL?{lev:PGMAXL,par:null,pk:0,over:true}:{lev:inn.S.lev+1,par:inn.S.c,pk:inn.k}; // über: Größe 7 gibt es nicht, vorläufig gleich groß (nur Hinweis)
  return{lev:near?near.S.lev:1,par:null,pk:0}};
 // Wellengröße aus der Verschachtelung, Reihenfolge frei (seit 27.11.2026, Lenny). Nach jeder Änderung an Zählung c:
 // a) Läuft c über die Welle ihrer übergeordneten Zählung P hinaus (und ist nicht deren offene nächste Welle), überschneiden sich beide nur
 //    teilweise: c bekommt vorläufig dieselbe Größe wie P (Hinweis am Chart über out.conf).
 // b) Liegt eine bestehende Zählung S, die nicht kleiner als c ist, ganz in einer Welle von c, wird c größer: S rückt samt Unterteilungen unter c.
 // c) Normalisieren: die größte Zählung ist Größe 1. Mehr als sechs Größen: auf Größe 6 begrenzen und false (nur Hinweis, seit 26.11.2026:
 //    vorher wurde alles zurückgenommen und frAdd nahm den Punkt wieder weg, Video: iv und v einer laufenden Zählung ließen sich nicht setzen).
 const frDesc=(all,S)=>all.filter(x=>{let p=x.par;const seen=new Set();while(p&&!seen.has(p)){if(p===S)return true;seen.add(p);p=p.par}return false});
 const frNormLev=()=>{const v=Object.values(FR.cm);if(!v.length)return true;const mn=Math.min(...v.map(o=>o.lev));if(mn!==1)v.forEach(o=>o.lev-=mn-1);return Math.max(...v.map(o=>o.lev))<=PGMAXL};
 const frRelevel=c=>{const cm0=JSON.stringify(FR.cm);let all=frSeries(),C=all.find(S=>S.c===c);
  if(C&&!C.bad&&C.par&&!C.open&&!all.waveOf(C,C.par)&&C.own.length>1){const P=C.par,pc=FR.cm[P.c],d=P.lev-C.lev;
   [C,...frDesc(all,C)].forEach(x=>{FR.cm[x.c].lev+=d});FR.cm[c].par=pc.par!=null?pc.par:null;FR.cm[c].pk=pc.par!=null?pc.pk:0;all=frSeries();C=all.find(S=>S.c===c)}
  if(C&&!C.bad)all.forEach(S=>{if(S===C||S.bad||S.lev>C.lev||frDesc(all,S).includes(C))return;const k=all.waveOf(S,C);if(!k)return;
   const d=C.lev+1-S.lev;[S,...frDesc(all,S)].forEach(x=>{FR.cm[x.c].lev+=d});FR.cm[S.c].par=c;FR.cm[S.c].pk=k});
  if(!frNormLev()){Object.values(FR.cm).forEach(o=>{if(o.lev>PGMAXL)o.lev=PGMAXL});return false}return true};
 // Prüfen geht, sobald eine Zählung der größten Wellengröße mindestens einen Punkt in der Zukunftszone hat
 // Bild (25.11.2026, Lenny): Warum „Prüfen“ noch nicht geht, konkret (Nachzeichnen läuft, Werkzeug Auswählen, wie viele Labels fehlen)
 const ocWhy=()=>{const big=frSeries().filter(S=>S.lev===1),n=big.length?Math.max(...big.map(S=>S.pts.length)):0,need=3-n;
  if(IMG.trace)return'Du zeichnest gerade den Verlauf nach. Tippe auf „Nachzeichnen beenden“, dann kannst du Punkte setzen.';
  if(!FR.pts.length)return FR.md==='sel'?'Noch keine Punkte: Wähle links das Werkzeug Zeichnen (Fadenkreuz) und tippe auf den Chart, zuerst auf den Start.':'Noch keine Punkte: Tippe auf den Chart, zuerst auf den Start deiner Zählung.';
  return satz(!n?'Setze zuerst die große Zählung (Start und zwei Labels).':need===1?'Setze noch mindestens ein Label in deiner größten Zählung (Start und zwei Labels reichen zum Prüfen).':'Setze noch zwei Labels in deiner größten Zählung (Start und zwei Labels reichen zum Prüfen).')+(FR.md==='sel'?' '+satz('Dafür links das Werkzeug Zeichnen (Fadenkreuz) wählen.'):'')};
 const frReady=()=>FR.pts.length>0&&frSeries().some(S=>S.lev===1&&(IMG?S.pts.length>=3:S.pts.some(q=>q.t>c0+.5))); // Bild: eine Zählung mit mindestens drei Punkten
 // Teil-Zählungen (20.12.2026, Lenny; nur „Eigenen Chart prüfen“): Eine Zählung darf mit einer späteren Welle beginnen, z. B. „Ende 2 → 3 → 4“ oder
 // „Ende A → B → C“. frPv = Preise als volle Reihe (Lücken vorn undefined), normalisiert wie norm(): Richtung aus der ersten gezählten Welle (die Muster
 // wechseln immer ab, Welle k läuft normalisiert in Richtung Q.sign([0,1]) · (−1)^(k−1)), Bezug = erster gezählter Punkt (alle Regeln vergleichen nur
 // Abstände). frRule: 'ok' | 'bad' | 'na' (braucht Punkte vor dem ersten gezählten, nicht prüfbar) | 'later' (braucht noch nicht gezählte Punkte, kann noch gelten).
 const frO=S=>S.o||0;
 const frPv=(S,Q)=>{const o=frO(S),pr=Array(o).fill(undefined).concat(S.ps.map(q=>q.p));if(!o){const s=Q.sign(pr);return{pr,v:norm(Q,pr),s,base:pr[0],o,last:pr.length-1}}
  const d=Math.sign(pr[o+1]-pr[o])||1,s=d*Q.sign([0,1])*(o%2?-1:1),base=pr[o];return{pr,v:pr.map(x=>x===undefined?undefined:s*(x-base)),s,base,o,last:pr.length-1}};
 const frRule=(r,P)=>{const ix=pgRuleIdx(r);if(P.o&&(!ix||(ix.length&&ix[0]<P.o)))return'na';const mx=ix?(ix.length?ix[ix.length-1]:0):99;
  try{if(mx<=P.last)return r.ok(P.v)?'ok':'bad';if(!r.hard||mx>=99)return'later';return pgCanHold(r,P.v.map(x=>x===undefined?0:x),P.last,mx)?'later':'bad'}catch(_){return'later'}};
 // Eine Zählung gegen das Regelwerk prüfen: null = regelkonform, sonst der Befund (pid = betroffener Punkt) der Musterart, die am weitesten kommt.
 // Im eigenen Bild seit 24.12.2026 (Lenny): e.more = weitere Befunde derselben Zählung (jede Unterteilung einzeln, vorher nur der erste). Verletzt eine
 // Unterteilung schon für sich eine harte Regel (frOwn), meldet sie das selbst; hier entfällt die zweite Meldung „Welle X, innen“ für dieselben Punkte.
 const frOwn=(C,all)=>{if(!C.chk)C.chk={e:frCheck(C,all)};return C.chk.e},frOwnBad=(C,all)=>{const e=IMG&&frOwn(C,all);return!!e&&e.st<=3};
 // Diagonalen, die an der Stelle von S erlaubt sind (Welle pk der Zählung darüber); null ohne Welle darüber. Regelwerk: Leading nur in Welle 1,
 // Beendende nur in Welle 5 und C, Expandierende in 1, 5 und C (28.12.2026, Lenny)
 const frDiaAl=S=>S.par?Object.keys(PAT).filter(p=>PAT[p].labels.join()===frSeq(S.par.z).join()).flatMap(p=>PGCHK[p].flatMap(V=>V[S.pk-1]||[])).filter(d=>/^d[lbe]$/.test(d)):null;
 const frCheck=(S,all)=>{const lab=frSeq(S.z),n=lab.length-1,nm=j=>frHtml(S.lev,S.z,j);
  if(S.bad)return{st:0,pid:S.bad.b.id,msg:satz('In einer Zählung folgt auf {0} nicht {1}, sondern {2}. Benenne den Punkt um, setze das fehlende Label oder beginne eine neue Zählung (Zählweise antippen).',nm(S.bad.a.i),nm(S.bad.a.i+1),nm(S.bad.b.i))};
  if(!S.ps){const f=S.pts[0];return{st:0,pid:f.id,msg:f.i>1?satz('Die Zählung beginnt mit {0}, davor fehlt {1}. Eine Zählung beginnt mit ihrem Startpunkt oder mit {2}.',nm(f.i),nm(f.i-1),nm(1)):satz('Vor {0} fehlt der Startpunkt: Setze den Start (Label „Start“ in der Leiste), oder unterteile damit eine Welle einer größeren Zählung (Welle antippen, dann Zählweise).',nm(1))}}
  // Teil-Zählung (20.12.2026): o = Label des ersten Punkts, at(j) = Punkt mit Label j, pr volle Reihe mit Lücken vorn
  const o=frO(S),ps=S.ps,last=o+ps.length-1,at=j=>ps[j-o],pr=Array(o).fill(undefined).concat(ps.map(q=>q.p)),idOf=j=>{j=Math.max(o,Math.min(last,j));const a=at(j),b=at(j+1),c=at(j-1);return a&&a.id||b&&b.id||c&&c.id||S.pts[0].id};
  for(let j=o+1;j<=last;j++){const d=Math.sign(pr[j]-pr[j-1]);if(!d||(j>o+1&&d===Math.sign(pr[j-1]-pr[j-2])))return{st:1,pid:idOf(j),msg:satz('Bei {0} wechselt die Richtung nicht. Hoch und Tief müssen sich abwechseln.',nm(j))}}
  // Jeder sichtbare Punkt ist das Hoch bzw. Tief seiner Umgebung (je ein Fünftel der angrenzenden Wellen). Weiter weg darf eine Teilwelle
  // überschießen (z. B. B eines Expanded Flat über den Start hinaus), das ist regelkonform.
  for(let j=0;j<=last&&!IMG;j++){const q=ps[j];if(q.impl||q.t>c0)continue;/* Bild: keine Kerzendaten, nur die Punkte zählen */const a=j?Math.floor(q.t-.2*(q.t-ps[j-1].t)):q.t,b=Math.min(c0+1,j<last?Math.ceil(q.t+.2*(ps[j+1].t-q.t))+1:q.t),peak=j?q.p>pr[j-1]:(last?q.p>pr[1]:true);
   for(let t=a+(j?1:0);t<b;t++)if(t<=c0&&(peak?R.h[t]>q.p+1e-9:R.l[t]<q.p-1e-9))return{st:1,pid:q.id,msg:satz(peak?'{0} sitzt nicht am Hoch zwischen seinen Nachbarn. Setze ihn dorthin, wo die Bewegung wirklich dreht.':'{0} sitzt nicht am Tief zwischen seinen Nachbarn. Setze ihn dorthin, wo die Bewegung wirklich dreht.',nm(j))}}
  // Unterteilungen der Welle k: Zählungen eine Wellengröße kleiner, die in Welle k liegen und an ihrem Start beginnen
  // Seit 26.11.2026 (Lenny): nur Unterteilungen mit mindestens einer Teilwelle (nach Welle antippen + Zählweise steht zuerst nur der Start; das ist
  // keine erste Teilwelle, die Richtungsprüfung meldete trotzdem „falsche Richtung“)
  const kids=k=>all.filter(C=>C.par===S&&C.pk===k&&C.ps&&C.ps.length>=2&&at(k-1)&&C.ps[0].t===at(k-1).t).map(C=>({C,full:C.ps,complete:C.ps.length===frSeq(C.z).length}));
  const okKind=(V,k,z)=>V[k-1].some(d=>PGKOF[d]===z||(z==='ABC'&&PGKOF[d]==='WXY')||(z==='WXY'&&PGKOF[d]==='ABC'));
  const fam=Object.keys(PAT).filter(k=>PAT[k].labels.join()===lab.join()).map(k=>PAT[k]),Q0=PAT[PGZL[S.z]],runs=[],fits=[];let best=null,prim=null;S.dia=null;
  // Befund zu einer selbst gezählten Unterteilung x der Welle k (Variante V des Musters), null = passt
  const kidErr=(Q,V,k,x)=>{const z=x.C.z,fp=x.full.map(q=>q.p),dk=k<=last?Math.sign(pr[k]-pr[k-1]):(last>o?-Math.sign(pr[last]-pr[last-1]):0);
   const wn2=nm(k),pid=x.C.pts[0].id,hl={S,k,sub:x.C,pids:x.C.pts.map(q=>q.id)}; // hl: Welle k von S und ihre Teilwellen im Chart hervorheben (26.11.2026)
   if(!okKind(V,k,z))return{st:4,pid,msg:satz('Welle {0} kann sich nicht als {1} unterteilen.',wn2,PGK[z].t),sh:satz('Unterteilung als {0} nicht möglich',PGK[z].t),rid:'SUB-K',unt:z,...hl}
   if(dk&&Math.sign(fp[1]-fp[0])!==dk)return{st:4,pid,msg:satz('Die Unterteilung von Welle {0} beginnt in die falsche Richtung: Die erste Teilwelle läuft gegen die Welle. Sie muss in dieselbe Richtung laufen wie die Welle selbst.',wn2),sh:satz('beginnt in die falsche Richtung'),rid:'IMP-4',...hl}
   if(k<=last&&x.complete&&x.full[x.full.length-1].t!==at(k).t)return{st:4,pid,msg:satz('Die Unterteilung von Welle {0} endet nicht am Ende dieser Welle.',wn2),sh:satz('endet nicht am Ende der Welle'),...hl}
   // Seit 14.11.2026 (Lenny): Erreicht der letzte gesetzte Punkt einer Unterteilung das Ende der Welle darüber, muss sie vollständig sein
   // (alle Labels der Zählweise, z. B. ZZ-1/WC-1: Welle C fünfteilig). Hört sie vorher auf, bleibt sie als angefangene Zählung erlaubt.
   if(k<=last&&!x.complete){const lp=x.C.pts[x.C.pts.length-1],nC=frSeq(z).length-1,miss=[];for(let j=lp.i+1;j<=nC;j++)miss.push(frHtml(x.C.lev,z,j));
    if(lp.t>=at(k).t-1e-6&&miss.length)return{st:4,pid:lp.id,sh:satz('unvollständig, noch offen: {0}',miss.join(', ')),msg:satz(lp.t>at(k).t+1e-6?(miss.length>1?'Die Unterteilung von Welle {0} läuft über das Ende dieser Welle hinaus und ist noch nicht vollständig: Es fehlen Welle {1} und {2}.':'Die Unterteilung von Welle {0} läuft über das Ende dieser Welle hinaus und ist noch nicht vollständig: Es fehlt Welle {2}.'):
      miss.length>1?'Welle {0} endet hier, ihre Unterteilung braucht noch Welle {1} und {2}.':'Welle {0} endet hier, ihre Unterteilung braucht noch Welle {2}.',wn2,miss.slice(0,-1).join(', '),miss[miss.length-1])+' '+satz('Eine Welle, die als {0} gezählt wird, ist erst mit dem letzten Label fertig.',PGK[z].t),...hl,pid:lp.id}}
   // Diagonale an der falschen Stelle (28.12.2026, Lenny; nur im Bild): Nach ihren Unterteilungen bleibt nur eine Art, die es in dieser Welle nicht gibt.
   // Stellen ganz ohne Diagonale (z. B. Welle 3) meldet die Prüfung darunter wie bisher.
   if(IMG&&z==='N'){frOwn(x.C,all);const d=x.C.dia,al=V[k-1].filter(a=>/^d[lbe]$/.test(a));
    if(d&&al.length&&!d.some(a=>al.includes(a))){const lead=d.includes('dl');return{st:4,pid,msg:satz(lead?'Welle {0} ist hier eine Leading Diagonale. Die gibt es nur in Welle 1.':'Welle {0} ist hier eine Beendende Diagonale. Die gibt es nur in Welle 5 und C.',wn2),
     sh:satz(lead?'Eine Leading Diagonale gibt es nur in Welle 1':'Eine Beendende Diagonale gibt es nur in Welle 5 und C'),rid:lead?'DL-1':'DB-1',...hl}}}
   const dia=/^d[lbe]$/.test(Q.key)&&k%2; // Diagonale, Welle 1/3/5: Double Zigzag nur, wenn W-X-Y gezählt ist (ein A-B-C mit zu kurzem C bleibt ein Fehler)
   const lk=fp.length-1,cands=V[k-1].filter(d=>PGKOF[d]===z||(z==='ABC'&&PGKOF[d]==='WXY'&&!dia)),why=cands.map(d=>{const D=PAT[d],u=norm(D,fp),f=Object.keys(D.rules).find(id=>{const r=D.rules[id],mx=pgRuleMax(r);return r.hard&&(x.complete||mx<=lk?!r.ok(u):!pgCanHold(r,u,lk,mx))});return{t:D.title,f:f?subRule(D,fp,f,S.lev,wn2):null,fs:f?subRule(D,fp,f,S.lev,wn2,1):null}}),good=why.some(q=>!q.f);
   if(!good&&!frOwnBad(x.C,all))return{st:4,pid,msg:satz('Die Unterteilung von Welle {0} als {1} verletzt eine harte Regel des Teilmusters: {2}.',wn2,PGK[z].t,satzKette(why.map(q=>satz('als {0} nicht ({1})',q.t,q.f)),'; ')),sh:(why.find(q=>q.fs)||{}).fs,...hl}; // seit 26.11.2026 jedes erlaubte Muster mit Grund
   return null};
  for(const Q of fam){const PV=IMG?frPv(S,Q):null,v=PV?PV.v:norm(Q,pr),s=PV?PV.s:Q.sign(pr);
   for(const V of PGCHK[Q.key]){let e=null;
    const f=Object.keys(Q.rules).filter(id=>{const r=Q.rules[id];if(!r.hard)return false;if(PV)return frRule(r,PV)==='bad';const mx=pgRuleMax(r);return mx<=last?!r.ok(v):!pgCanHold(r,v,last,mx)});
    if(f.length){const w=Math.min(last,Q.waves.indexOf(Q.rules[f[0]].wave)+1||last);e={st:3,pid:idOf(w),Q,id:f[0],w,S}}
    if(!e)for(const [w,b,id,must] of PGTER[Q.key]||[]){if(w>last||w-1<o||b<o)continue;const d=Math.sign(pr[w]-pr[w-1]);let ext;
     if(!IMG&&at(w).t<=c0){ext=pr[w];for(let t=Math.ceil(at(w-1).t);t<=at(w).t;t++)ext=d>0?Math.max(ext,R.h[t]):Math.min(ext,R.l[t])}
     else{const pts=[pr[w-1],pr[w]].concat(...kids(w).map(x=>x.full.map(q=>q.p)));ext=d>0?Math.max(...pts):Math.min(...pts)}
     if(!pgTerOk(Math.sign(v[w]-v[w-1]),s*(ext-(PV?PV.base:pr[0])),v[b],must)){e={st:3,pid:idOf(w),Q,id,w,S};break}}
    // Unterteilungen: im Spiel der erste Befund, im Bild alle (L), auch neben einem Regelverstoß der Zählung selbst
    const L=[];if(IMG||!e)for(let k=o+1;k<=Math.min(n,last+1)&&(IMG||!L.length);k++)for(const x of kids(k)){const y=kidErr(Q,V,k,x);if(y){L.push({...y,nq:Q});if(!IMG)break}}
    const hard=e;if(!IMG&&!e&&L.length)e=L[0];
    if(!e&&Q.key==='imp'){const a=kids(2).find(x=>x.complete),b=kids(4).find(x=>x.complete);
     if(a&&b){const r2=reads(V[1],a.C.z,a.full.map(q=>q.p)).filter(x=>x.s&&!x.f.length),r4=reads(V[3],b.C.z,b.full.map(q=>q.p)).filter(x=>x.s&&!x.f.length);
      if(r2.length&&r4.length&&!r2.some(p=>r4.some(q=>p.D!==q.D)))e={st:5,pid:b.C.pts[0].id,msg:satz('Alternation: Welle {0} bildet dasselbe Korrekturmuster wie Welle {1}. Welle 4 muss ein anderes Muster sein.',nm(4),nm(2)),sh:satz('Alternation: Welle 4 bildet dasselbe Korrekturmuster wie Welle 2'),rid:'W4-3',S,nq:Q}}}
    // Im Bild weiter prüfen, wenn eine Diagonale passt: Für den Hinweis „Diagonale erkannt“ zählen alle, die passen (28.12.2026, Lenny)
    if(!e&&!L.length){if(IMG&&/^d[lbe]$/.test(Q.key)){fits.push(Q);break}if(!fits.length){S.fitQ=Q;return null}continue}if(IMG){runs.push({Q,L,l:hard?null:e?[...L,e]:L,hard});continue}if(Q===Q0&&(!prim||e.st>prim.st))prim=e;if(!best||e.st>best.st)best=e}}
  // Bild: Befunde gegen das Muster der Zählweise (Q0). Verletzt die Zählung selbst dessen harte Regeln, ein anderes Muster derselben Zählweise aber nicht
  // (Diagonale statt Impuls, Flat statt Zigzag, Expandierendes statt Kontrahierendes Dreieck), gilt dieses, bei mehreren das mit den wenigsten Befunden
  // (28.12.2026, Lenny; vorher „Impuls: Welle 4 überschneidet Welle 1“ bei jeder Diagonale mit einem Befund in einer Unterteilung). Verletzen alle Muster
  // eine harte Regel, steht das Muster nicht fest: Dann zählen nur Befunde zu Unterteilungen, die bei jedem Muster dieser Zählweise bleiben
  const al=frDiaAl(S),fehl=Q=>al&&/^d[lbe]$/.test(Q.key)&&!al.includes(Q.key)?1:0; // bei mehreren passenden zuerst die, die es an der Stelle gibt
  if(fits.length){S.fitQ=fits.find(Q=>!fehl(Q))||fits[0];S.dia=fits.map(Q=>Q.key);return null}
  if(IMG){let R0=runs.find(r=>r.Q===Q0);if(R0.hard)R0=runs.filter(r=>!r.hard).sort((a,b)=>a.l.length-b.l.length||fehl(a.Q)-fehl(b.Q))[0]||R0;const l=R0.hard?[R0.hard,...R0.L.filter(y=>runs.every(r=>r.L.some(z=>z.sub===y.sub)))]:R0.l;// S.dia: Diagonalen mit denselben Befunden wie das gewählte Muster, nur wenn die Hauptwellen ihre harten Regeln erfüllen
   const sig=r=>r.l.map(y=>y.st+':'+(y.sub?y.sub.c:'')+':'+(y.k||'')).join();
   if(!R0.hard&&/^d[lbe]$/.test(R0.Q.key))S.dia=[...new Set(runs.filter(r=>!r.hard&&/^d[lbe]$/.test(r.Q.key)&&sig(r)===sig(R0)).map(r=>r.Q.key))];
   return{...l[0],more:l.slice(1)}}
  return prim||best};
 // Grenzlinien zu einem Regelbefund (Muster Q, Welle w) aus PGLINE
 const frLines=e=>{const S=e.S,o=frO(S),ps=S.ps,at=j=>ps[j-o],PV=IMG?frPv(S,e.Q):null,pr=PV?PV.pr:ps.map(q=>q.p),v=PV?PV.v:norm(e.Q,pr),s=PV?PV.s:e.Q.sign(pr),base=PV?PV.base:pr[0],fl=FLIP;FLIP=s<0;
  const out=(PGLINE[e.Q.key]||[]).filter(z=>z.w===e.w).map(z=>{const j=z.j!==undefined?z.j:z.w-1;let p=null;try{p=z.j!==undefined?pr[z.j]:(z.f(v)===null?null:base+s*z.f(v))}catch(_){}
   if(p===null||p===undefined||isNaN(p)||!at(j))return null;return{t:at(j).t,p,txt:mt(z.t),below:Math.sign(pr[z.w]-pr[z.w-1])<0,lev:S.lev,lab:frTxt(S.lev,S.z,z.w)}}).filter(Boolean);
  FLIP=fl;return out};
 const frLab=S=>{const a=S.pts[0],b=S.pts[S.pts.length-1];return frHtml(S.lev,S.z,a.i)+(b!==a?'–'+frHtml(S.lev,S.z,b.i):'')};
 // Faustregel „Double Zigzag in Welle 1, 3 oder 5 einer Diagonale ist selten“ (28.12.2026, Lenny): Texte zu jeder selbst gezählten, vollständigen und
 // regelkonformen W-X-Y-Unterteilung. Liegt die Diagonale in einer Welle, in der keine Leading Diagonale stehen kann (5, C), ist dort nur ein Zigzag üblich.
 const frWxy=(S,all)=>{const Q=S.fitQ;if(!Q||!/^d[lbe]$/.test(Q.key))return[];
  const imp=Q.key==='dl'&&(!S.par||Object.keys(PGCHK).some(k=>PAT[k].labels.join()===frSeq(S.par.z).join()&&PGCHK[k].some(V=>(V[S.pk-1]||[]).includes('dl'))));
  return all.filter(C=>C.par===S&&C.pk%2&&C.z==='WXY'&&C.ps&&C.ps.length===4&&C.fitQ).sort((a,b)=>a.pk-b.pk).map(C=>pgWxyTxt(frHtml(S.lev,S.z,C.pk),imp))};
 // Name einer Zählung (24.12.2026, Lenny): im eigenen Bild der Name des geprüften Musters („Impuls“ statt „Start–5“), S.nm aus frNames. Teil-Zählungen
 // („2–4“) und „Wie geht es weiter?“ behalten die Labels. frZw = vor dem Prüfen: das Muster steht noch nicht fest, daher die Zählweise („1-2-3-4-5“).
 const frName=S=>S.nm||frLab(S),frZw=S=>IMG&&!S.pts[0].i?PGK[S.z].t:frLab(S);
 const frPatN=Q=>Q.title.replace(/ \([^)]*\)$/,''); // „Double Zigzag (W-X-Y)“ → „Double Zigzag“
 // Neutral, wenn kein Muster geprüft wurde (nur der Start gesetzt, Labels fehlen, Richtung wechselt nicht)
 const FRNEU={N:'Zählung 1-2-3-4-5',ABC:'Zählung A-B-C',TRI:'Dreieck',WXY:'Double Zigzag',TZ:'Dreifache Form'};
 // Welle über einer Zählung, d Ebenen hoch: „(3)“, „3 von Welle (5)“
 const frPath=(S,d)=>{const w=frHtml(S.par.lev,S.par.z,S.pk);return d>1&&S.par.par?satz('{0} von Welle {1}',w,frPath(S.par,d-1)):w};
 // Gleiche Namen bekommen die Welle darüber dazu („Impuls in Welle (3)“), wenn nötig noch eine Ebene mehr; ohne Welle darüber eine Nummer nach der Zeit
 const frNames=all=>{const dep=S=>{let n=0;while(S.par){n++;S=S.par}return n},nm=S=>satzDe(S.nm),dup=S=>all.filter(T=>nm(T)===nm(S));
  all.forEach(S=>{const e=S.chk&&S.chk.e,Q=S.ps&&S.ps.length>1&&!S.bad?(e?e.Q||e.nq:S.fitQ):null;S.nb=S.pts[0].i&&(S.o||!S.ps||S.bad)?frLab(S):Q?frPatN(Q):FRNEU[S.z];S.nm=new Satz(S.nb,String(tx(S.nb)));S.nd=0});
  for(let d=1;d<PGMAXL;d++)all.filter(S=>dup(S).length>1&&dep(S)>=d).forEach(S=>S.nd=d),all.forEach(S=>{if(S.nd)S.nm=satz('{0} in Welle {1}',S.nb,frPath(S,S.nd))});
  all.map(S=>dup(S)).filter(l=>l.length>1).forEach(l=>l.sort((a,b)=>a.pts[0].t-b.pts[0].t||a.c-b.c).forEach((S,i)=>S.nr=i+1));
  all.forEach(S=>{if(S.nr)S.nm=satz('{0} Nr. {1}',S.nm,S.nr)})};
 // Kopf eines Befunds: ohne Namen, wenn der Satz schon mit dem Muster beginnt („Die Dreifache Form kommt nicht voran“), dann höchstens „In Welle (3)“
 const frWho=(S,txt)=>{const w=String(S.nb||'').split(' ').pop();return S.o||S.nr||!S.nb||!new RegExp('^((Der|Die|Das|Im|Ein|Eine) )?([A-ZÄÖÜ][a-zäöü]+ )?'+w+'(?![\\wäöüß-])').test(ocPlain(txt))?frName(S):S.nd?satz('In Welle {0}',frPath(S,S.nd)):''};
 const frErrs=all=>{const errs=[];
  if(IMG){all.forEach(S=>frOwn(S,all));frNames(all);
   all.conf.forEach(([A,B])=>{const rt=satz(A.lev===B.lev?'{0} und {1} überschneiden sich, sind aber gleich groß ({2}).':'{0} und {1} überschneiden sich, aber die kleinere Zählung liegt nicht ganz in einer Welle der größeren.',A.nm,B.nm,SIZE[A.lev]);
    errs.push({st:0,pids:[A.pts[0].id,B.pts[0].id],lev:Math.min(A.lev,B.lev),rt,msg:satzKette([rt,satz('Liegt eine Zählung ganz in einer Welle einer anderen, ist sie eine Größe kleiner. Passe die Punkte an, oder wähle die Zählung aus und stelle ihre Größe mit „Größer“ bzw. „Kleiner“ ein.')])})});
   all.forEach(S=>{const e=S.chk.e;if(e)[e,...(e.more||[])].forEach(x=>errs.push({...x,S}))});return errs}
  // Zuordnung nicht eindeutig: freundlich darauf hinweisen, nicht raten
  all.conf.forEach(([A,B])=>{const rt=satz(A.lev===B.lev?'Die Zählungen {0} ({1}) und {2} ({3}) überschneiden sich, sind aber gleich groß ({4}).':'Die Zählungen {0} ({1}) und {2} ({3}) überschneiden sich, aber die kleinere liegt nicht ganz in einer Welle der größeren.',frName(A),PGK[A.z].t,frName(B),PGK[B.z].t,SIZE[A.lev]);errs.push({st:0,pids:[A.pts[0].id,B.pts[0].id],rt,msg:rt+' '+ // rt: nur der Befund, für die gespeicherte Zeile
   satz('Liegt eine Zählung ganz in einer Welle einer anderen, ist sie eine Größe kleiner. Passe die Punkte an, oder wähle die Zählung aus und stelle ihre Größe mit „Größer“ bzw. „Kleiner“ ein.')})});
  const deep=all.find(S=>S.depth>PGMAXL);if(deep)errs.push({st:0,pid:deep.pts[0].id,msg:'Mehr als sechs Wellengrößen werden nicht unterstützt. Lass die feinste Zählung weg.'});
  all.forEach(S=>{const e=frCheck(S,all);if(e)errs.push(e)});return errs};
 const frVerify=()=>{if(IMG){nsHit('chart');return imgVerify()} // Nutzungsstatistik: geprüfte eigene Charts (05.12.2026)
 const all=frSeries(),errs=frErrs(all);FR.err={};m.lines=[];
  if(errs.length){m.failed=true;if(st.streak)st.streak=0,stats();FR.errs=errs;lsFail(m,{p:P.key,...lsErrs(errs),c:lsMini(R.c.slice(0,c0+1),R.mp.slice(0,cut0+1),P.labels)});/* Lernstand (05.12.2026) */errs.forEach(e=>{(e.pids||[e.pid]).forEach(id=>FR.err[id]=1);if(e.Q)m.lines.push(...frLines(e))});FR.tips=0;return frTips()}
  const lv=new Set(all.map(S=>S.lev)).size,gain=Math.min(40,4+FR.pts.length+3*(lv-1))-(m.failed?3:0);
  m.done=FR.done=true;if(!m.failed)st.streak++;st.pts+=gain;stats();exSolved(key,FR.tips||0);m.ls=lsRec({id:m.ls,p:P.key,r:m.failed||FR.tips?'t':'e',fin:true})||m.ls;pathMark('progn');
  frRender('<p class="ok">'+satz('Regelkonform! +{0} Punkte',gain)+'</p><p>'+satz(FR.pts.length===1?'Deine Zählung: 1 Punkt in einer Wellengröße.':lv>1?'Deine Zählung: {0} Punkte in {1} Wellengrößen.':'Deine Zählung: {0} Punkte in einer Wellengröße.',FR.pts.length,lv)+' '+
   satz('Mehr korrekt gezählte Wellen und feinere Unterteilungen geben mehr Punkte.')+' '+satz('Generiert wurde übrigens: {0}.','<b>'+P.title+'</b>')+'</p>'+all.flatMap(S=>frWxy(S,all)).map(x=>'<p class="rnote f">'+stufe('faust')+'<span>'+x+'</span></p>').join(''))};
 // ---- Eigenen Chart prüfen (20.11.2026, Lenny): alle Befunde auf einmal, ohne Tipps, Punkte, Serie oder Ränge. Formulierung: regelkonform bzw.
 // verstößt gegen, nie „richtige Zählung“.
 // Neu am 20.12.2026 (Lenny: zum Prüfen fremder Zählungen auf X war das Ergebnis zu lang, z. B. Gold mit Double Zigzag: 7 Zeilen „verletzt keine harte
 // Regel“, 10 Faustregeln, lange Texte an den Grenzlinien): oben eine Zusammenfassung („✓ Keine Regel verletzt · 2 Warnsignale“), darunter nur
 // Regelverstöße und Warnsignale, je ein kurzer Satz mit Nummer und eigener Farbe (OCFB kräftige Rottöne, OCFW Orange/Gelb). Dieselbe Nummer und Farbe
 // steht im Chart an der betroffenen Welle; Tipp auf einen Eintrag hebt ihn im Chart hervor, Tipp auf die Nummer im Chart springt zum Eintrag.
 // Faustregeln, geprüfte Muster und nicht prüfbare Regeln (Teil-Zählungen) stehen eingeklappt unter „Details (Faustregeln)“.
 const OCFB=[['#C62828','#FFFFFF'],['#8E1B3A','#FFFFFF'],['#AD1457','#FFFFFF'],['#B23A12','#FFFFFF']],OCFW=[['#E67700','#1F1300','#B35A00'],['#E0B000','#1F1A00','#8A6A00'],['#A85A00','#FFFFFF','#A85A00'],['#F59E42','#1F1300','#B86E00']]; // dritte Farbe: Linien (≥ 3:1 auf Weiß)
 const ocPlain=h=>String(h==null?'':h).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 const imgFaust=(Q,v,last)=>{const o=[],fr=(ok,txt)=>{if(!ok)o.push(txt)},d=(...k)=>k.every(i=>i<=last&&v[i]!==undefined); // Teil-Zählung: nur mit allen Punkten
  if(Q.key==='imp'){if(d(0,1,2,3)){const r=L(v,3)/L(v,1);fr(r>=1.618-.02&&r<=2.618+.02,satz('Welle 3 erreicht {0} von Welle 1. Am häufigsten sind 161,8 % bis 261,8 %.',pct(r)))}
   if(d(2,3,4)){const r=L(v,4)/L(v,3);fr(Math.abs(r-.382)<=.02||Math.abs(r-.5)<=.02,satz('Welle 4 läuft {0} von Welle 3 zurück. Am häufigsten sind 38,2 % oder 50 %.',pct(r)))}
   if(d(0,3,4,5)){const r=L(v,5)/Math.abs(v[3]-v[0]);fr(r>=.618-.02&&r<=2.618+.02,satz('Welle 5 erreicht {0} (gemessen über Start von Welle 1 bis Ende von Welle 3). Am häufigsten sind 61,8 % bis 261,8 %.',pct(r)))}}
  if(Q.key==='zig'&&d(0,1,2,3)){const r=L(v,3)/L(v,1);fr(r>=.618-.02&&r<=1.618+.02,satz('Welle C erreicht {0} von Welle A. Üblich sind 61,8 % bis 161,8 %, am häufigsten 100 %.',pct(r)))}
  return o};
 // Grenzlinien des passenden Musters für eine regelkonforme Zählung: alle Wellen bis zur nächsten, noch nicht gezählten (seit 20.12.2026 jede Wellengröße,
 // angezeigt wird nur die gewählte, m.lv; Teil-Zählungen über frPv)
 const imgLines=(S,Q)=>{const o=frO(S),ps=S.ps,at=j=>ps[j-o],P=frPv(S,Q),pr=P.pr,last=P.last,v=P.v,s=P.s,fl=FLIP;FLIP=s<0;
  const dn=w=>w<=last?Math.sign(pr[w]-pr[w-1])<0:last>o&&Math.sign(pr[last]-pr[last-1])>0;
  const out=(PGLINE[Q.key]||[]).filter(z=>z.w<=last+1&&z.w<=Q.waves.length).map(z=>{const j=z.j!==undefined?z.j:z.w-1;if(!at(j))return null;let p=null;
   try{p=z.j!==undefined?pr[z.j]:(z.f(v)===null?null:P.base+s*z.f(v))}catch(_){}if(p===null||p===undefined||isNaN(p))return null;
   return{t:at(j).t,p,txt:mt(z.t),below:dn(z.w),lev:S.lev,lab:frTxt(S.lev,S.z,z.w)}}).filter(Boolean);
  FLIP=fl;return out};
 // Hinweis „Diagonale erkannt“ (28.12.2026, Lenny): jede Zählung 1-2-3-4-5 mit gesetzter Welle 5, die als Diagonale geprüft wurde (S.dia aus frCheck).
 // Kein Warnsignal, nicht im Bild zum Teilen und nicht in der Kurzfassung. Die Lage (Welle darüber) entscheidet zwischen Leading und Beendender
 // Diagonale. Gibt es die Art in dieser Welle nicht (Verstoß, siehe frCheck, bzw. Welle 3), gibt es keinen Hinweis.
 const frDia=all=>all.filter(S=>S.z==='N'&&S.dia&&!S.o&&S.ps&&S.ps.length===6&&S.pts[S.pts.length-1].i===5).map(S=>{let k=S.dia;
   const al=frDiaAl(S);if(al){k=k.filter(d=>al.includes(d));if(!k.length)return null}
   return{S,art:k.includes('de')?'de':k.includes('dl')&&k.includes('db')?'dlb':k[0]}}).filter(Boolean).sort((a,b)=>a.S.lev-b.S.lev||a.S.pts[0].t-b.S.pts[0].t);
 const FRDIA={dl:'Leading Diagonale erkannt',db:'Beendende Diagonale erkannt',dlb:'Diagonale erkannt (Leading oder Beendende)',de:'Expandierende Diagonale erkannt'};
 const frDiaH=D=>D.length?'<div class="ocdia" role="note">'+D.map((x,i)=>{const S=x.S,w=j=>frTxt(S.lev,S.z,j),ti=satz(FRDIA[x.art]);
   return'<p><b>'+(D.length<2?ti:S.par?satz('Welle {0}: {1}',frPath(S,S.nd||1),ti):satz('Nr. {0}: {1}',i+1,ti))+'</b><span>'+satz('Welle {0} überschneidet Welle {1}. Bei einer Diagonale ist das erlaubt.',w(4),w(1))+'</span></p>'}).join('')+'</div>':'';
 const imgVerify=()=>{const all=frSeries(),errs=frErrs(all);FR.err={};m.lines=[];m.ew=[];m.zz=[];m.zzw=[];m.hf=null;IMG.trace=false;IMG.subJ=0;
  const fam=S=>Object.keys(PAT).filter(k=>PAT[k].labels.join()===frSeq(S.z).join()).length;
  const band=(S,w)=>{if(!S||!S.ps||!w)return null;const o=frO(S),a=S.ps[w-1-o],b=S.ps[w-o];return a&&b?[a.t,b.t]:null};
  const inner=(S,k)=>satz('Welle {0}, innen',frTxt(S.lev,S.z,k)); // Ort eines Befunds in einer Unterteilung, z. B. „Welle 3, innen“
  // 1) Regelverstöße (harte Regeln, Aufbau, Unterteilungen)
  const bad=errs.map(e=>{(e.pids||[e.pid]).forEach(id=>FR.err[id]=1);const x={k:'bad',pids:e.pids||[e.pid],rid:e.id||e.rid||'',lev:e.sub?e.sub.lev:e.S?e.S.lev:e.lev||1,S:e.S||null}; // lev: betroffene Zählung, bei „innen“ die Unterteilung (24.12.2026)
   if(e.sub&&e.S&&e.S.ps){const o=frO(e.S),a=e.S.ps[e.k-1-o],b=e.S.ps[e.k-o];if(a){const t1=Math.max(b?b.t:a.t,e.sub.ps[e.sub.ps.length-1].t);x.band=[a.t,t1];x.ew=true;m.ew.push({t0:a.t,t1})}
    x.who=inner(e.S,e.k);x.ik=e.k;x.txt=e.sh||ocPlain(e.msg)}
   else if(e.Q){const fl=FLIP;FLIP=frPv(e.S,e.Q).s<0;x.txt=mt(e.Q.rules[e.id].name);x.who=frWho(e.S,x.txt);FLIP=fl;x.Q=e.Q;x.band=band(e.S,e.w);x.lines=frLines(e);
}
   else{x.who=e.S&&e.st?frName(e.S):'';if(e.rt)x.kz=ocPlain(e.rt);x.txt=e.sh||ocPlain(e.msg);if(e.rid==='W4-3')x.band=band(e.S,4)}
   return x});
  const okS=all.filter(S=>S.fitQ&&S.ps&&!errs.some(e=>e.S?e.S===S:(e.pids||[e.pid]).some(id=>S.pts.some(q=>q.id===id)))); // „Welle X, innen“ gehört zur Zählung darüber: die Unterteilung behält ihre eigenen Warnsignale (24.12.2026)
  // 2) Warnsignale: zuerst die Unterteilung (automatisch erkannt), dann die übrigen; Faustregeln und nicht prüfbare Regeln in die Details
  const subF=[],warnF=[],faust=[],na=[],fit=[],hintF=[]; // hintF: unsichere automatische Erkennung (20.12.2026), kein Befund
  okS.forEach(S=>{const Q=S.fitQ,P=frPv(S,Q),fl=FLIP,miss={};FLIP=P.s<0;fit.push({S,Q});
   Object.keys(Q.rules).forEach(id=>{const r=Q.rules[id],st=frRule(r,P);
    if(st==='na'){if(id==='IMP-4')return;const ix=pgRuleIdx(r),w=frTxt(S.lev,S.z,Math.max(1,ix&&ix.length?ix[0]:1));(miss[w]=miss[w]||[]).push(mt(r.name));return} // Teil-Zählung: Punkte fehlen
    if(r.hard||st!=='bad')return;
    if(r.lvl==='o')faust.push({S,txt:mt(r.ex),id,Q,tg:tagIn(Q,id,' <span class="mut">(',')</span>')});
    else{const wi=Q.waves.indexOf(r.wave)+1;warnF.push({k:'warn',who:frWho(S,mt(r.name)),txt:mt(r.name),rid:id,Q,lv:'w',band:band(S,wi),pids:[],lev:S.lev,S})}});
   Object.keys(miss).forEach(w=>na.push({S,w,list:miss[w]}));
   imgFaust(Q,P.v,P.last).forEach(t=>faust.push({S,txt:t}));
   frWxy(S,all.filter(C=>okS.includes(C))).forEach(t=>faust.push({S,txt:t}));
   FLIP=fl;m.lines.push(...imgLines(S,Q));
   ocSub(S,all).forEach(x=>x.uns?hintF.push({S,k:x.k,t0:x.t0,t1:x.t1,w:frTxt(S.lev,S.z,x.k)}):subF.push({k:'warn',auto:true,who:inner(S,x.k),ik:x.k,txt:x.sh,rid:x.kind==='regel'&&x.rule?x.rule:x.need===3?'SUB-3':'SUB-5',lv:'w',band:[x.t0,x.t1],zz:x.pts,pids:[],lev:S.lev,S,
    sub:{c:S.c,k:x.k,need:x.need,n:x.n,kind:x.kind,rule:x.rule,txt:ocPlain(x.txt)},subW:{h:frHtml(S.lev,S.z,x.k),p:frTxt(S.lev,S.z,x.k)}}))});
  // Nummern und Farben: Regelverstöße zuerst
  const F=bad.concat(subF,warnF);
  // „Welle 3, innen“ in zwei verschiedenen Zählungen: mit der Welle darüber („Welle 3 von Welle (5), innen“, 24.12.2026)
  F.filter(x=>x.ik&&x.S.par&&F.some(y=>y.ik&&y.S!==x.S&&satzDe(y.who)===satzDe(x.who))).forEach(x=>x.wd=1);
  F.forEach(x=>{if(x.wd)x.who=satz('Welle {0} von Welle {1}, innen',frTxt(x.S.lev,x.S.z,x.ik),frPath(x.S,9))});let nb=0,nw=0;m.pc={};
  F.forEach((x,i)=>{x.n=i+1;const c=x.k==='bad'?OCFB[nb++%OCFB.length]:OCFW[nw++%OCFW.length];x.c=c[0];x.tc=c[1];x.cl=c[2]||c[0];x.pids.forEach(id=>{if(!m.pc[id])m.pc[id]=x.c});
   if(x.zz){x.zi=m.zz.length;m.zz.push(x.zz);m.zzw.push({t0:x.band[0],t1:x.band[1]})}
   if(x.lines){x.lines.forEach(l=>{l.f=i});m.lines.push(...x.lines)}
   if(!x.band&&!x.pids.length&&x.S&&x.S.ps)x.pt=x.S.ps[x.S.ps.length-1]}); // ohne Welle und Punkt: Nummer am Ende der Zählung
  m.F=F;m.lv=m.lines.length?Math.min(...m.lines.map(l=>l.lev||1)):1; // Grenzlinien: zuerst die größte Wellengröße
  const sub=subF.map(x=>x.sub),subW=subF.map(x=>x.subW),wl=a=>(a.length>1?satz('Subwellen in Welle {0} und {1} prüfen',a.slice(0,-1).join(', '),a[a.length-1]):satz('Subwellen in Welle {0} prüfen',a[0])).de;
  const ok=!errs.length,state=!ok?'bad':sub.length?'warn':'ok',nB=bad.length,nW=subF.length+warnF.length;
  // Zusammenfassung: je Teil ein eigenes Element (Übersetzung je Textknoten)
  const sumP=[ok?'Keine Regel verletzt':(nB===1?'1 Regelverstoß':nB+' Regelverstöße'),nW?(nW===1?'1 Warnsignal':nW+' Warnsignale'):'keine Warnsignale'];
  // Je Zählung eine Zeile (03.12.2026, Lenny): für die Ergebnis-Karte geteilter Zählungen in der Community; m = Muster der Zählung (Titel in „Meine Charts“, 20.12.2026)
  const rows=all.filter(S=>S.pts.some(q=>q.i>0)).sort((a,b)=>a.lev-b.lev||a.pts[0].t-b.pts[0].t).map(S=>{const a=S.pts[0],b=S.pts[S.pts.length-1],
    n=satz('Welle {0} ({1})',frTxt(S.lev,S.z,Math.max(1,a.i))+(b.i>Math.max(1,a.i)?'–'+frTxt(S.lev,S.z,b.i):''),SIZE[S.lev]).de, // gespeichert wird deutsch (.de), übersetzt wird beim Leser
    e=errs.find(e=>e.S===S)||errs.find(e=>(e.pids||[e.pid]).some(id=>S.pts.some(q=>q.id===id))),mm=e&&(e.Q||e.S===S&&e.nq)?(e.Q||e.nq).title:S.fitQ?S.fitQ.title:PAT[PGZL[S.z]].title;
   if(e){let t;if(e.Q){const fl=FLIP;FLIP=frPv(e.S,e.Q).s<0;t=satz('verstößt gegen „{0}“',mt(e.Q.rules[e.id].name)).de;FLIP=fl}else t=satzDe(e.sh||e.rt||e.msg);
    return{n,s:'bad',t:ocPlain(t).slice(0,300),r:e.id||e.rid||'',p:e.Q?whyKey(e.Q):'',m:mm}}
   const w=sub.filter(x=>x.c===S.c);if(w.length)return{n,s:'warn',t:wl([...new Set(w.map(x=>frTxt(S.lev,S.z,x.k)))]),r:w[0].kind==='regel'&&w[0].rule?w[0].rule:w[0].need===3?'SUB-3':'SUB-5',m:mm};
   return S.fitQ?{n,s:'ok',t:satz('regelkonform als {0}',S.fitQ.title).de,m:mm}:{n,s:'',t:'nicht geprüft (zu wenige Punkte)',m:mm}});
  IMG.res={rows,ok,state,sum:sumP,head:(ok?'✓ ':'✗ ')+sumP.join(' · '),
   lines:F.map(x=>x.n+'. '+(x.who?ocPlain(x.who)+': ':'')+ocPlain(x.txt)),
   F:F.map(x=>({n:x.n,k:x.k,c:x.c,tc:x.tc,who:ocPlain(x.who),txt:ocPlain(x.txt),kz:x.kz,lev:x.lev}))};
  const dia=frDia(all);
  PGS.res={dia:dia.map(x=>x.art),hint:hintF.map(x=>({c:x.S.c,k:x.k})),ok,state,errs:errs.map(e=>e.id||'msg'),notes:subF.length+warnF.length+faust.length,warn:subF.length+warnF.length,faust:faust.length,na:na.length,lines:m.lines.length,sub,subJ:IMG.subJ,
   F:IMG.res.F,share:()=>ocShareText()};
  FR.done=true;FR.sel=null;FR.pw=null;if(ST)return;pathMark('own');
  // Lernstand (05.12.2026): je geprüfter Zählung ein Eintrag mit Gewicht LS_CFG.gewichtEigen; erneutes Prüfen ersetzt ihn (gleiche ID je Zählung)
  m.lsown=m.lsown||lsId();all.forEach(S=>{const e=errs.find(e=>e.S===S&&e.Q),p=e?e.Q.key:S.fitQ&&S.fitQ.key;if(!p||!S.ps)return;
   lsRec({id:m.lsown+'-'+S.c,m:'own',p,r:e?'f':'e',xs:true,...(e?lsErrs([e]):{})})});
  const li=x=>'<li class="ocf '+(x.k==='bad'?'b':'w')+' rnote'+(x.k==='bad'?'':' w')+(x.auto?' ocsubn':'')+'" id="ocf'+x.n+'" data-f="'+(x.n-1)+'"'+(x.zi!==undefined?' data-zz="'+x.zi+'"':'')+' role="button" tabindex="0" title="Im Chart zeigen">'+
   '<span class="ocfn" style="background:'+x.c+';color:'+x.tc+'" aria-label="'+(x.k==='bad'?'Regelverstoß':'Warnsignal')+' '+x.n+'">'+x.n+'</span><span class="ocft">'+(x.who?'<b>'+x.who+'</b> ':'')+'<span>'+x.txt+'</span>'+
   (x.auto?' <span class="ocfa">Automatisch erkannt</span>':'')+(x.tag?' <span class="mut ocftg">('+x.tag+')</span>':'')+'</span>'+(x.rid?whyLink(x.rid,x.Q?{Q:x.Q,lv:x.lv}:{lv:x.lv}):'')+'</li>';
  const sumH='<p class="ocsum '+(ok?'y':'n')+'" role="status"><span class="ocsm">'+(ok?'✓':'✗')+'</span> <span>'+sumP[0]+'</span> <span class="mut" aria-hidden="true">·</span> <span class="'+(nW?'ocsw':'mut')+'">'+sumP[1]+'</span></p>';
  const levs=[...new Set(m.lines.map(l=>l.lev||1))].sort((a,b)=>a-b);
  const glH=m.lines.length?'<p class="ocgl" role="group" aria-label="Grenzlinien"><span class="mut">Grenzlinien:</span>'+levs.map(l=>'<button data-gl="'+l+'" aria-pressed="'+(m.lv===l)+'" class="'+(m.lv===l?'on':'')+'">'+SIZE[l]+'</button>').join('')+'<button data-gl="0" aria-pressed="false">aus</button></p>':'';
  const det=faust.map(x=>'<p class="rnote f">'+stufe('faust')+(w=>w?'<b>'+w+'</b>: ':'')(frWho(x.S,x.txt))+'<span>'+x.txt+'</span>'+(x.tg||'')+(x.id?whyLink(x.id,{Q:x.Q,lv:'f'}):'')+'</p>').join('')+
   na.map(x=>'<p class="ocna"><b>'+frName(x.S)+'</b> <span>'+satz('Nicht prüfbar ohne Welle {0}:',x.w)+'</span> '+x.list.map(n=>'<span>'+n+'</span>').join(', ')+'</p>').join('')+
   fit.filter(x=>x.S.ps.length>1).map(x=>'<p class="ocfit">'+(frO(x.S)?'<b>'+frName(x.S)+'</b> <span>'+satz('Teil-Zählung, geprüft als {0}',x.Q.title):'<span>'+satz('Geprüft als {0}',frName(x.S)))+'</span></p>').join(''); // Name nur einmal; nur der Start gesetzt: nichts geprüft (24.12.2026)
  // Neutraler Hinweis (20.12.2026, Lenny): nicht nummeriert, nicht im Chart, nicht im Bild und nicht in der Kurzfassung; „Nachzeichnen“ startet es sofort
  m.hint=hintF.map(x=>({t0:x.t0,t1:x.t1}));
  const hintH=hintF.map((x,i)=>'<p class="ochint" role="note"><span>'+t('Teilstruktur von Welle {0} nicht sicher erkennbar. Zum Prüfen nachzeichnen?',x.w)+'</span> <button class="ochb" data-ocnz="'+i+'">Nachzeichnen</button></p>').join('');
  frRender(sumH+frDiaH(dia)+(F.length?'<ol class="ocfl" aria-label="Befunde">'+F.map(li).join('')+'</ol>':'')+hintH+glH+
   (det?'<details class="ocdet"><summary>Details (Faustregeln)</summary>'+det+'</details>':'')+OCNOTE+(IMG.gal?'':'<p class="ocnewp"><button id="ocnew">Neues Bild</button></p>'))};
 // Kurzfassung zum Teilen (20.12.2026, Lenny): in der Sprache der App, ohne Link und Regel-IDs, höchstens rund 250 Zeichen
 const ocNotChk=()=>t('Elliott-Wellen-Zählung, noch nicht geprüft');
 const ocShareText=()=>{const r=IMG.res;if(!r||!r.F)return'';const one=x=>(x.k==='bad'?'✗ ':'⚠ ')+(x.who?tx(x.who)+': ':'')+tx(x.kz||x.txt); // kz: nur der Befund ohne Ratschlag (überschneidende Zählungen, 24.12.2026)
  const mainOk=!r.F.some(x=>x.k==='bad'&&x.lev===1);let s=t('Regelcheck:')+' '+(mainOk?t('Hauptwellen regelkonform')+' ✓':t('Hauptwellen verletzen eine Regel')+' ✗'),n=0;
  if(!r.F.length)return s+' · '+t('keine Warnsignale');
  for(const x of r.F){const add=' · '+one(x),rest=r.F.length-n-1;if((s+add).length>(rest?238:250))break;s+=add;n++}
  if(n<r.F.length)s+=' · '+t('+{0} weitere',r.F.length-n);return s};
 // Ergebnis als Bild (PNG): Bild in voller Ansicht, darüber Labels, Punkte und Linien (SVG mit eingesetzten Stilen), unten kurzes Fazit und „Wave Checker“
 // Leiste nach dem Prüfen (20.12.2026, Lenny: sieben Knöpfe nahmen am Handy fast die halbe Höhe ein): „Speichern“ und „Teilen“ je mit Auswahl, dazu
 // „Zählung ändern“; eine Zeile. Gibt es nur eine Möglichkeit (ohne Community), ist der Knopf direkt diese. „Neues Bild“ steht nur bei einem noch nicht
 // gespeicherten Chart, unter dem Ergebnis (gespeicherte löscht man in „Meine Charts“). Die Einträge behalten ihre ids (ocgal, ocsave, ocfc, ocshare, occm).
 const ocDock=()=>{const cnt=IMG.gal&&IMG.gal.counter,sv=[CM_ON&&['ocgal',cnt?'Gegenzählung posten':'In „Meine Charts“ speichern'],['ocsave','Als Bild speichern'],CM_ON&&['ocfc','Als Prognose speichern']].filter(Boolean),
   sh=(ocSys()?[['ocshare','Teilen']]:[['ocimg','Bild kopieren'],['octxt','Text kopieren'],['ocdl','Bild herunterladen']]).concat(CM_ON?[['occm','In Community teilen']]:[]);
  const menu=(id,lab,it,p)=>it.length===1?'<button class="'+p+'" id="'+it[0][0]+'" aria-label="'+it[0][1]+'">'+lab+'</button>':
   '<span class="ocmw"><button class="'+p+' ocmb" id="'+id+'" aria-haspopup="menu" aria-expanded="false" aria-controls="'+id+'p"><span>'+lab+'</span> <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
   '<span class="ocpop" id="'+id+'p" role="menu" hidden>'+it.map(x=>'<button role="menuitem" id="'+x[0]+'">'+x[1]+'</button>').join('')+'</span></span>';
  return menu('ocsvm','Speichern',sv,'p')+menu('ocshm','Teilen',sh,'')+'<button id="ocedit"><span class="ocel">Zählung ändern</span><span class="ocek">Ändern</span></button>'}; // schmal nur „Ändern“ (CSS, 28.12.2026)
 // Auswahl öffnen/schließen: Tipp auf den Knopf, Tipp daneben, Esc; Pfeiltasten wandern durch die Einträge
 const ocMenuBind=()=>{const close=()=>{document.querySelectorAll('.ocmb[aria-expanded="true"]').forEach(b=>{b.setAttribute('aria-expanded','false');const p=$('#'+b.getAttribute('aria-controls'));if(p)p.hidden=true});document.removeEventListener('pointerdown',out,true);document.removeEventListener('keydown',key,true)},
   out=e=>{if(!e.target.closest('.ocmw'))close()},key=e=>{if(e.key==='Escape'){const b=document.querySelector('.ocmb[aria-expanded="true"]');close();if(b)b.focus();e.preventDefault();e.stopPropagation()}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){const p=document.querySelector('.ocpop:not([hidden])');if(!p)return;const it=[...p.querySelectorAll('button')],i=it.indexOf(document.activeElement);it[(i+(e.key==='ArrowDown'?1:it.length-1))%it.length].focus();e.preventDefault()}};
  document.querySelectorAll('.ocmb').forEach(b=>b.onclick=()=>{const on=b.getAttribute('aria-expanded')==='true';close();if(on)return;const p=$('#'+b.getAttribute('aria-controls'));b.setAttribute('aria-expanded','true');p.hidden=false;p.style.transform='';const r=p.getBoundingClientRect(),dx=r.left<8?8-r.left:r.right>innerWidth-8?innerWidth-8-r.right:0;if(dx)p.style.transform='translateX('+dx+'px)';
   document.addEventListener('pointerdown',out,true);document.addEventListener('keydown',key,true);const f=p.querySelector('button');if(f&&!matchMedia('(hover:none)').matches)f.focus()});
  document.querySelectorAll('.ocpop button').forEach(x=>x.addEventListener('click',close))};
 const ocPng=()=>new Promise((res,rej)=>{const sv={BW,sc,yr:yr.slice(),SNAPR};SNAPR=null;startView(1);EXP=true;const str=pic();EXP=false;
  const tmp=document.createElement('div');tmp.style.cssText='position:absolute;left:-99999px;top:0;visibility:hidden';tmp.innerHTML=str;pgcEl().appendChild(tmp);
  const sv0=tmp.firstChild,PR=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-linejoin','stroke-linecap','opacity','font-family','font-size','font-weight','text-anchor','paint-order'];
  sv0.querySelectorAll('*').forEach(el=>{const cs=getComputedStyle(el);el.setAttribute('style',PR.map(p=>p+':'+cs.getPropertyValue(p)).join(';'))});
  sv0.setAttribute('xmlns','http://www.w3.org/2000/svg');sv0.removeAttribute('class');sv0.removeAttribute('id');
  tmp.remove();
  const x0=X(-.5),y0=Y(IMG.h),iw=IMG.w*BW,ih=Y(0)-y0;BW=sv.BW;sc=sv.sc;yr=sv.yr;SNAPR=sv.SNAPR;
  // Ausschnitt: nur das Bild mit etwas Rand für Labels (ohne den Streifen mit Werkzeugen und Zoom)
  const css=getComputedStyle(document.documentElement),col=n=>css.getPropertyValue(n).trim(),k0=Math.max(2,Math.min(3,IMG.w/iw)),T0=Math.floor(Math.min(Math.max(0,y0-44),EXR[0]-5)),PH=Math.ceil(Math.max(Math.min(H,y0+ih+14),EXR[1]+5))-T0; // mindestens 44 px oben und 14 px unten, bei Label-Stapeln am Rand mehr (27.12.2026)
  sv0.setAttribute('viewBox','0 '+T0+' '+W+' '+PH);sv0.setAttribute('height',PH);const xml=new XMLSerializer().serializeToString(sv0);
  let cv=document.createElement('canvas'),g=cv.getContext('2d');const F='"DM Sans",system-ui,sans-serif';
  // Fazit umbrechen (Breite W − 32)
  const wrap=(t,f,mw)=>{g.font=f;const out=[];let ln='';t.split(' ').forEach(wd=>{const s=ln?ln+' '+wd:wd;if(g.measureText(s).width>(mw||W-32)&&ln){out.push(ln);ln=wd}else ln=s});if(ln)out.push(ln);return out};
  // Seit 20.12.2026 (Lenny): Zusammenfassung und dieselben farbigen Nummern wie in der Liste, höchstens 6 Befunde (Rest „+N weitere“)
  // Nicht geprüft (23.12.2026, Lenny, Teilen aus „Meine Charts“ und Chat): kein Häkchen, kein Fazit, kein Hinweis auf die Prüfung, nur ocNotChk
  const r=IMG.res||{ok:true,F:[]},rst=r.ok?'ok':'bad',head=!IMG.res?[]:wrap((r.ok?'✓ ':'✗ ')+(r.sum?r.sum.map(x=>tx(x)).join(' · '):tx(r.head)),'700 16px '+F), // tx: Bild in der Sprache des Teilenden (09.12.2026)
   FL=(r.F||[]).slice(0,6),body=[];FL.forEach(x=>wrap((x.who?tx(x.who)+': ':'')+tx(x.txt),'14px '+F,W-56).slice(0,2).forEach((ln,j)=>body.push({ln,x:j?null:x})));
  if((r.F||[]).length>6)body.push({ln:t('+{0} weitere',r.F.length-6),x:null});if(!IMG.res&&FR.pts.length)wrap(ocNotChk(),'14px '+F).forEach(ln=>body.push({ln,x:null,m:1}));
  const disc=!IMG.res?[]:wrap(t('Prüfung nach dem Regelwerk, keine Kursprognose oder Anlageempfehlung.'),'11px '+F),FH=18+head.length*21+6+body.length*20+14+disc.length*15+24;
  const paint=(im,k)=>{cv=document.createElement('canvas');g=cv.getContext('2d');cv.width=Math.round(W*k);cv.height=Math.round((PH+FH)*k);g.scale(k,k);g.fillStyle=col('--surface');g.fillRect(0,0,W,PH+FH);
  g.save();g.beginPath();g.rect(0,0,W,PH);g.clip();g.translate(0,-T0);g.drawImage(IMG.cv,x0,y0,iw,ih);g.globalAlpha=IMG.fade;g.fillStyle='#FFFFFF';g.fillRect(x0,y0,iw,ih);g.restore();if(IMG.fade>=1){g.fillStyle='#FFFFFF';g.fillRect(0,0,W,PH)}
   g.save();g.beginPath();g.rect(0,0,W,PH);g.clip();g.drawImage(im,0,0,W,PH);g.restore();g.fillStyle=col('--line');g.fillRect(0,PH,W,1);
   let y=PH+18;g.textBaseline='alphabetic';g.font='700 16px '+F;g.fillStyle=rst==='ok'?col('--ok'):rst==='warn'?col('--warn-text'):col('--bad');head.forEach(t=>{y+=21;g.fillText(t,16,y)});y+=6;
   body.forEach(b=>{y+=20;if(b.x){g.fillStyle=b.x.c;g.beginPath();g.arc(25,y-5,8.5,0,7);g.fill();g.font='700 11px '+F;g.textAlign='center';g.fillStyle=b.x.tc;g.fillText(String(b.x.n),25,y-1);g.textAlign='left'}
    g.font='14px '+F;g.fillStyle=col('--text');g.fillText(b.ln,b.m?16:40,y)});y+=14;
   g.font='11px '+F;g.fillStyle=col('--muted');disc.forEach(t=>{y+=15;g.fillText(t,16,y)});
   g.font='700 12px '+F;g.fillStyle=col('--accent-text');g.textAlign='right';g.fillText('Wave Checker',W-16,PH+FH-9);
   return cv};
  const im=new Image();im.onload=()=>tbFit(W,PH+FH,k0,k=>paint(im,k)).then(res,rej); // Obergrenze für Maße und Dateigröße (23.12.2026)
  im.onerror=()=>rej(new Error('svg'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml)});
 // Zählung als Daten für die Community (03.12.2026, Lenny): Punkte [id, Zählung, Zählweise, Label-Index, Zeit, Preis], Wellengröße je Zählung,
 // Punkte mit Fehler, Invalidierungslinien, hervorgehobene Wellen, gefundene Wendepunkte, Prüfergebnis je Zählung. Zeit/Preis in Bildpixeln
 // (wie IMG, unabhängig von der späteren Verkleinerung des Bilds). Gezeichnet von zlSvg (js/chart/zaehlung.js).
 // Seit 04.12.2026 auch vor dem Prüfen (Galerie „Speichern“ jederzeit): dann ohne Befunde und ohne Prüfergebnis (res null)
 const ocData=()=>{const lev={},r1=v=>Math.round(v*10)/10,tx=v=>String(v||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim(),dn=FR.done&&IMG.res;frSeries().forEach(S=>lev[S.c]=S.lev);
  return{v:1,w:IMG.w,h:IMG.h,pts:FR.pts.map(q=>[q.id,q.c,q.z,q.i,r1(q.t),r1(q.p)]),lev,err:dn?Object.keys(FR.err).map(Number):[],
   lines:dn?m.lines.map(z=>({t:r1(z.t),p:r1(z.p),txt:tx(z.txt).slice(0,90),below:!!z.below,lev:z.lev||1})):[],ew:dn?(m.ew||[]).map(w=>[r1(w.t0),r1(w.t1)]):[],
   zzw:dn?(m.zzw||[]).map(w=>[r1(w.t0),r1(w.t1)]):[],zz:dn?(m.zz||[]).map(z=>z.map(q=>[r1(q.t),r1(q.p)])):[],
   res:dn?{state:IMG.res.state,rows:(IMG.res.rows||[]).map(x=>({n:x.n.slice(0,80),s:x.s,t:x.t.slice(0,300),r:x.r||undefined,p:x.p||undefined,m:x.m||undefined}))}:null}}; // m: Muster der Zählung (Titel in „Meine Charts“, 20.12.2026)
 const ocRaw=()=>new Promise((res,rej)=>IMG.cv.toBlob(b=>b?res(b):rej(new Error('png')),'image/png')); // Bild ohne Labels
 // Kopieren, Teilen, Herunterladen: js/ui/bild-teilen.js (23.12.2026 ausgelagert, dieselben Funktionen für „Meine Charts“, Privatchat und Vollbild)
 const ocJob={png:ocPng,text:ocShareText,log:PGS};
 // Befunde mit gestuften Tipps (Regelbefunde: Hinweis, Regelname, Quelle)
 const frTips=()=>{const e=FR.errs[0],more=FR.errs.length-1,lines=[e.msg||(e.Q?satz('Diese Zählung verletzt eine Regel des Musters „{0}“.',e.Q.title):satz('Diese Zählung verletzt eine Regel.'))];
  if(e.Q){const rl=e.Q.rules[e.id];if(FR.tips>=1)lines.push(satz('Tipp 1: {0}',mt(rl.hint)));if(FR.tips>=2)lines.push(satz('Tipp 2: {0}Es geht um die Regel „{1}“.',stufe('regel'),mt(rl.name)));if(FR.tips>=3)lines.push(satz('Tipp 3: {0}',tx(tagIn(e.Q,e.id,'','. '))+tx(mt(rl.ex))+whyLink(e.id,{Q:e.Q})))}
  else if(FR.tips>=1)lines.push(satz('Tipp: Der rot markierte Punkt gehört zu der Stelle, die nicht passt. Ändere ihn, benenne ihn um oder lösche ihn.'));
  frRender('<p class="bad">Noch nicht ganz.</p>'+lines.map(tipLine).join('')+(more?'<p class="mut">'+satz(more>1?'Dazu {0} weitere Stellen, ebenfalls rot markiert.':'Dazu 1 weitere Stelle, ebenfalls rot markiert.',more)+'</p>':'')+((e.Q?FR.tips<3:FR.tips<1)?'<button id="ftip">Tipp anzeigen</button>':''));
  const b=$('#ftip');if(b)b.onclick=()=>{FR.tips++;frTips()}};
 // Punkt setzen. c: Zahl = an diese Zählung anhängen, 'neu' = neue Zählung, sonst automatisch: Der Punkt setzt die laufende Zählung fort,
 // wenn er deren nächstes Label trägt und rechts von ihr liegt; sonst beginnt er eine neue (Wellengröße nach frMeta). Nach dem letzten Label endet die Zählung.
 // Seit 13.11.2026 (Lenny): Eine laufende Zählung vergibt die Labels strikt in ihrer Reihenfolge und nur vorwärts. Liegt der Punkt nicht
 // rechts vom letzten Punkt der Zählung, wird nichts gesetzt (vorher begann still eine neue Zählung, daher sprangen die Labels).
 const FRTOO='Mehr als sechs Wellengrößen werden nicht unterstützt. Die feinste Zählung hat vorläufig die kleinste Größe.';
 // Höchstes Label, mit dem eine neue Zählung beginnen darf: Start bzw. 1, im eigenen Bild jede Welle außer der letzten (Teil-Zählung, 20.12.2026)
 const frImax=z=>IMG?frSeq(z).length-2:1;
 const frLast=()=>{if(FR.ac===null)return null;const a=FR.pts.filter(q=>q.c===FR.ac);return a.length?a.reduce((x,y)=>y.i>x.i?y:x):null};
 const frAdd=(...a)=>frDo(()=>frAdd0(...a)),frAdd0=(z,i,t,p,c,hl)=>{if(typeof c!=='number'){
   // Seit 14.11.2026 (Lenny): Das Label einer laufenden Zählung ist immer genau das nächste (lst.i+1), unabhängig von FR.i. Vorher galt
   // max(FR.i, lst.i+1): Stand die Leiste weiter vorn (Knopf der Label-Leiste, auch durch einen nachlaufenden Click nach einem Tipp, wenn
   // die Seite beim Neuaufbau verrutscht), wurden Labels übersprungen und die Zählung galt als fertig. Eine neue Zählung beginnt mit Start oder 1.
   if(c!=='neu'&&FR.ac!==null){const lst=frLast();if(lst){if(!(t>lst.t+1e-6)){toast('Punkte bitte von links nach rechts setzen.');return null}z=lst.z;i=lst.i+1}else i=Math.min(i,1);c=FR.ac}
   else{c=++FR.cn;i=Math.min(i,frImax(z))}}
  // Seit 26.11.2026 (Lenny, Video): Ein Punkt wird immer gesetzt. Die Größen werden danach neu berechnet (frRelevel); bräuchte die Verschachtelung
  // mehr als sechs Größen, kommt nur ein Hinweis, die feinste Zählung bekommt vorläufig Größe 6.
  if(!FR.cm[c]){const mt=frMeta(t);if(mt.over){toast(FRTOO);delete mt.over}FR.cm[c]=mt}
  const cmB=JSON.stringify(FR.cm);FR.pts.push({id:++FR.n,c,z,i,t,p,hl,cm0:cmB}); // hl: beim Einrasten gemerkt, ob der Punkt ein Hoch oder Tief ist (Richtung des nächsten Labels); cm0: Größen davor (Zurück)
  if(!frRelevel(c))toast(FRTOO);
  if(i>=frSeq(z).length-1){FR.ac=null;FR.i=0}else{FR.ac=c;FR.i=i+1}FR.z=z;
  FR.sel=null;FR.pw=null;FR.err={};m.lines=[];return c};
 // Unterteilung der gewählten Welle FR.pw beginnen: eine Größe kleiner, Start (0) automatisch am Start dieser Welle
 const frStartSub=z=>frDo(()=>frStartSub0(z)),frStartSub0=z=>{const all=frSeries(),S=all.find(x=>x.c===FR.pw.c),k=FR.pw.k;FR.pw=null;FR.sel=null;if(!S)return;
  if(S.lev>=PGMAXL){FR.z=z;return toast('Mehr als sechs Wellengrößen werden nicht unterstützt: Die kleinste Welle lässt sich nicht weiter unterteilen.')}
  const P=all.P_(S),st=P[k-1-all.i0(S)],c=++FR.cn;FR.cm[c]={lev:S.lev+1,par:S.c,pk:k};FR.z=z;
  if(st){FR.pts.push({id:++FR.n,c,z,i:0,t:st.t,p:st.p,hl:(FR.pts.find(x=>x.id===st.id)||{}).hl});FR.ac=c;FR.i=1}else{FR.ac=c;FR.i=0}FR.err={};m.lines=[]};
 // Laufende Zählung beenden (sie bleibt unfertig stehen); danach lassen sich Punkte wieder auswählen
 const frEnd=()=>{FR.ac=null;FR.i=0;FR.pw=null};
 // Tippen auf freie Fläche: das markierte Label setzen (im sichtbaren Teil am nächsten Hoch oder Tief, in der Zukunftszone frei)
 const frTap=(px,py,touch,alt)=>{if(FR.done)return;const t=Tof(px);let q;
  if(FR.md==='sel'){if(FR.sel||FR.pw){FR.sel=null;FR.pw=null;frRender(fbLast)}return} // Auswählen: Tipp ins Leere hebt nur die Auswahl auf
  const lst=frLast();if(lst&&t<=lst.t)return toast('Punkte bitte von links nach rechts setzen.');
  // Einrasten (snapPt): bestehender Punkt, sonst Wendehoch/-tief in der erwarteten Richtung, sonst die Kerze unter dem Finger; Zukunftszone frei
  if(IMG&&(px<X(-.5)-(touch?40:15)||px>X(c0+.5)+(touch?40:15)))return toast('Setze den Punkt auf das Bild.'); // knapp neben dem Bildrand rastet er noch am Rand ein
  if(!IMG&&t>ZR())return toast('Setze den Punkt in den Chart oder in die graue Zone.');
  q=snapPt(px,py,{touch,alt,tmin:lst?lst.t:undefined,want:FR.ac!==null?wantOf(FR.ac):null});if(!q||(lst&&q.t<=lst.t))return toast('Punkte bitte von links nach rechts setzen.');
  if(touch&&q.kind!=='free')buzz();
  if(py<TP+24||py>H-BP-24)grow(q.p);frAdd(FR.z,FR.i,q.t,q.p,undefined,q.hl);frRender()};
 // Löschen (seit 12.11.2026): immer die ganze Zählung des ausgewählten Punkts. Ihre Unterteilungen bleiben stehen und rücken eine Größe auf.
 // Danach kurz „Zählung gelöscht · Rückgängig“.
 const frDel=()=>frDo(frDel0),frDel0=()=>{const q=FR.pts.find(x=>x.id===FR.sel);if(!q||FR.done)return;const all=frSeries(),gone=FR.pts.filter(x=>x.c===q.c),st0={ac:FR.ac,z:FR.z,i:FR.i},cm0=JSON.parse(JSON.stringify(FR.cm));
  const anc=(S,c)=>{let x=S.par;const seen=new Set();while(x&&!seen.has(x)){if(x.c===c)return true;seen.add(x);x=x.par}return false};
  const desc=all.filter(S=>anc(S,q.c)),pm=FR.cm[q.c]||{};
  desc.forEach(S=>{const o=FR.cm[S.c]=FR.cm[S.c]||{lev:S.lev,par:null,pk:0};o.lev=Math.max(1,S.lev-1);if(S.par&&S.par.c===q.c){o.par=pm.par!=null?pm.par:null;o.pk=pm.par!=null?pm.pk:0}});
  delete FR.cm[q.c];frNormLev();FR.pts=FR.pts.filter(x=>x.c!==q.c);if(FR.ac===q.c){FR.ac=null;FR.i=0}FR.sel=null;FR.pw=null;FR.err={};m.lines=[];frRender();
  toast(satz(gone.length>1?(desc.length?'Zählung gelöscht ({0} Punkte), Unterteilungen eine Größe größer':'Zählung gelöscht ({0} Punkte)'):desc.length?'Zählung gelöscht (1 Punkt), Unterteilungen eine Größe größer':'Zählung gelöscht (1 Punkt)',gone.length)+' · <button id="fundel" class="tbtn">Rückgängig</button>');
  const b=$('#fundel');if(b)b.onclick=e=>{e.stopPropagation();if(PGS.m!==m||FR.done)return;$('#toast').className='';frUndo()}}; // derselbe Schritt wie „Rückgängig“ in der Werkzeugleiste (27.11.2026)
 // Tasten (PC): Entf/Rücktaste löschen die ausgewählte Zählung (Auswählen), V = Auswählen, C = Zeichnen,
 // Esc = laufende Zählung beenden und zu Auswählen wechseln (sonst Auswahl aufheben)
 const onKey=e=>{if(PGS.m!==m)return removeEventListener('keydown',onKey);if(!FR||FR.done||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;
  if((e.key==='Delete'||e.key==='Backspace')&&FR.sel&&FR.md==='sel'){e.preventDefault();frDel();return}
  if((e.ctrlKey||e.metaKey)&&!e.altKey){const k0=e.key.toLowerCase();if(k0==='z'&&!e.shiftKey){e.preventDefault();frUndo();return}if(k0==='y'||(k0==='z'&&e.shiftKey)){e.preventDefault();frRedo();return}}
  if(e.code==='Space'&&IMG){e.preventDefault();if(!SPK){SPK=true;const sv=$('#svg');if(sv&&!GEST)sv.style.cursor='grab'}return} // Leertaste halten = verschieben
  if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();
  if(k==='v'&&FR.md!=='sel'){frMode('sel')}else if(k==='c'&&FR.md!=='draw'){frMode('draw')}
  else if(e.key==='Escape'){if(FR.ac!==null){frEnd();FR.md='sel';frRender(fbLast)}else if(FR.sel||FR.pw){FR.sel=null;FR.pw=null;frRender(fbLast)}else if(FR.md!=='sel')frMode('sel')}};
 // Werkzeug wechseln. Zeichnen hebt eine Auswahl auf (sonst bliebe unklar, was der nächste Tipp tut).
 const frMode=md=>{FR.md=md;if(md==='draw'){FR.sel=null;FR.pw=null}frRender(fbLast)};
 if(!ST)addEventListener('keydown',onKey);
 const onKeyUp=e=>{if(PGS.m!==m)return removeEventListener('keyup',onKeyUp);if(e.code==='Space'&&SPK){SPK=false;const sv=$('#svg');if(sv&&!GEST)sv.style.cursor=FR&&!FR.done?(FR.md==='draw'||(IMG&&IMG.trace)?'crosshair':'default'):'grab'}};
 if(!ST){addEventListener('keyup',onKeyUp);addEventListener('blur',()=>{SPK=false})}
 // Leiste: Zählweise (antippen = neue Zählung beginnen bzw. die ausgewählte Welle unterteilen) und nächstes Label.
 // Während eine Zählung läuft: kleiner Knopf „Zählung beenden“.
 const frBar=()=>{{const l=frLast();if(l)FR.i=l.i+1;else if(FR.i>(FR.ac===null?frImax(FR.z):1))FR.i=FR.ac!==null?1:0} // die Leiste zeigt immer genau das nächste Label
  const all=frSeries(),S=FR.ac!==null&&all.find(x=>x.c===FR.ac),lv=S?S.lev:(FR.ac!==null&&FR.cm[FR.ac]?FR.cm[FR.ac].lev:0),cont=S&&S.z===FR.z&&S.pts[S.pts.length-1].i===FR.i-1,
   pw=FR.pw&&all.find(x=>x.c===FR.pw.c),lb=i=>!i?'Start':lv?frHtml(lv,FR.z,i):pgLab(PGZL[FR.z],i);
  const stx=pw?satz(pw.lev<PGMAXL?'Zählweise antippen: unterteilt Welle {0} ({1})':'Zählweise antippen: unterteilt Welle {0}',frHtml(pw.lev,pw.z,FR.pw.k),SIZE[pw.lev+1]):cont?satz('setzt die Zählung {0} fort ({1})',frZw(S),SIZE[lv]):FR.ac!==null&&lv?satz('neue Unterteilung ({0})',SIZE[lv]):IMG&&FR.i>1?satz('Teil-Zählung: beginnt am Ende von Welle {0}',lb(FR.i)):satz('beginnt eine neue Zählung');
  return'<div class="pgbar"><div class="pgk" role="group" aria-label="Zählweise (antippen beginnt eine neue Zählung)">'+Object.keys(PGK).map(z=>'<button data-fz="'+z+'" class="'+(FR.z===z&&!pw?'on':'')+'" aria-pressed="'+(FR.z===z)+'">'+PGK[z].t+'</button>').join('')+'</div>'+
  '<div class="pgk pgnx" role="group" aria-label="Nächstes Label"><span class="mut">'+(IMG&&!frLast()?'Beginnt mit:':'Nächstes Label:')+'</span>'+frSeq(FR.z).map((_,i)=>'<button data-fi="'+i+'" class="'+(FR.i===i?'on':'')+'" aria-pressed="'+(FR.i===i)+'"'+((frLast()?i!==FR.i:i>frImax(FR.z))?' disabled':'')+'>'+lb(i)+'</button>').join('')+
  '<span class="mut pgst">'+stx+'</span>'+(FR.ac!==null?' <button id="fend" class="pgendc" title="Esc">Zählung beenden</button>':'')+'</div></div>'};
 // Ausgewählte Welle (oder die Welle über der laufenden Unterteilung): Zeitbereich für die Hervorhebung im Chart
 const frBand=()=>{if(!FR||FR.done)return null;const all=frSeries();let S,k;
  if(FR.pw){S=all.find(x=>x.c===FR.pw.c);k=FR.pw.k}else if(FR.ac!==null){const C=all.find(x=>x.c===FR.ac),cm=FR.cm[FR.ac];if(C&&C.par){S=C.par;k=C.pk}else if(cm&&cm.par!=null){S=all.find(x=>x.c===cm.par);k=cm.pk}}
  if(!S)return null;const P=all.P_(S),j=k-all.i0(S),a=P[j-1];if(!a)return null;return[a.t,P[j]?P[j].t:ZR()]};
 // Größe von Hand (seit 27.11.2026): Größer/Kleiner verschiebt die Zählung samt Unterteilungen um eine Stufe, nur innerhalb 1–6.
 // Seit 26.11.2026 abends (Lenny): als kleine schwebende Leiste direkt am gewählten Label im Chart (frSelBar), mit Löschen; nicht mehr in der Karte.
 // Kleiner geht nicht, wenn sie die einzige größte Zählung ist (die größte ist immer Größe 1).
 // Hinweis am Chart (27.11.2026): Zählungen überschneiden sich nur teilweise, die Größe ist unklar (keine Vermutung)
 const frConfNote=()=>{if(FR.done)return'';const all=frSeries();if(!all.conf.length)return'';const[A,B]=all.conf[0];
  return'<p class="ocq pgconf" role="note">'+ICON.warn+'<span>'+satz(IMG&&frZw(A)===frZw(B)?'Zwei Zählungen {0} überschneiden sich nur teilweise, ihre Wellengröße ist unklar. Sie haben vorläufig dieselbe Größe. Verschiebe Punkte so, dass eine Zählung ganz in einer Welle der anderen liegt, oder stelle die Größe unter Auswählen mit „Größer“ bzw. „Kleiner“ ein.':'Die Zählungen {0} und {1} überschneiden sich nur teilweise, ihre Wellengröße ist unklar. Sie haben vorläufig dieselbe Größe. Verschiebe Punkte so, dass eine Zählung ganz in einer Welle der anderen liegt, oder stelle die Größe unter Auswählen mit „Größer“ bzw. „Kleiner“ ein.',frZw(A),frZw(B))+'</span></p>'};
 const frSizeUI=S=>{if(!S)return'';const all=frSeries(),T=all.find(x=>x.c===S.c)||S,mx=Math.max(T.lev,...frDesc(all,T).map(x=>x.lev)),solo=T.lev===1&&all.filter(x=>x.lev===1).length===1;
  return'<button id="fbig"'+(T.lev<=1?' disabled':'')+' title="Wellengröße eine Stufe größer">Größer</button><button id="fsmall"'+(mx>=PGMAXL||solo?' disabled':'')+' title="Wellengröße eine Stufe kleiner">Kleiner</button>'}; // in der Zeile mit Löschen: die Karte wird nicht höher (sonst verrutscht die Seite beim Tippen)
 const frSelUI=()=>{const q=FR.pts.find(x=>x.id===FR.sel);if(!q)return'';const S=frSeries().find(x=>x.c===q.c),lv=S?S.lev:1,n=frSeq(q.z).length-1,top=S?S.pts[S.pts.length-1].i:q.i,k=FR.pw?FR.pw.k:Math.max(1,q.i);
  return'<div class="card pgsel"><p><b>'+satz('Punkt {0}',q.i?frHtml(lv,q.z,q.i):'Start')+'</b> <span class="mut">'+'('+tx(SIZE[lv])+', '+PGK[q.z].t+')'+'</span></p>'+
   (lv>=PGMAXL?'<p class="mut">Mehr als sechs Wellengrößen werden nicht unterstützt: Diese Welle lässt sich nicht weiter unterteilen.</p>':'')+(lv<PGMAXL?'<p>'+satz('Welle {0} ist hervorgehoben. <b>Zählweise oben antippen</b>, um sie zu unterteilen ({1}): Der Start wird automatisch an den Start dieser Welle gesetzt.',frHtml(lv,q.z,k),SIZE[lv+1])+
    (top<n&&q.i===top&&k===top?' <button id="fopen">'+satz('Stattdessen die nächste Welle {0} unterteilen',frHtml(lv,q.z,top+1))+'</button>':'')+'</p>':'')+
   (top<n?'<p><button id="fcont">'+satz('Diese Zählung ab {0} fortsetzen',frHtml(lv,q.z,top+1))+'</button></p>':'')+
   '<p><span class="mut">Umbenennen:</span> '+frSeq(q.z).map((_,i)=>'<button data-fren="'+i+'" class="'+(q.i===i?'on':'')+'">'+(i?frHtml(lv,q.z,i):'Start')+'</button>').join('')+'</p>'+
   '<p><button id="fdel">Ganze Zählung löschen</button><button id="fsx">Schließen</button></p></div>'};
 // Schwebende Leiste am gewählten Label (Auswählen): Größer, Kleiner, Löschen. Platz über bzw. unter dem Label, wo sie am wenigsten andere Labels
 // und Punkte verdeckt; innerhalb der Zeichenfläche. Als foreignObject im SVG, damit sie beim Verschieben und Zoomen mitwandert (pic zeichnet sie).
 const frSelBar=()=>{if(!FR||FR.done||FR.md!=='sel'||!FR.sel)return'';const q=FR.pts.find(x=>x.id===FR.sel);if(!q)return'';const S=frSeries().find(x=>x.c===q.c);if(!S)return'';
  const L=LBX.find(b=>b.id===q.id),px=X(q.t),py=Y(q.p),ax=L?L.x:px,top=L?Math.min(L.y-L.h/2,py-6):py-8,bot=L?Math.max(L.y+L.h/2,py+6):py+8;
  const w=mob?168:184,h=38,cand=[[ax-w/2,top-8-h],[ax-w/2,bot+8],[ax+14,py-h/2],[ax-14-w,py-h/2]].map(([x,y])=>[Math.max(4,Math.min(W-w-4,x)),Math.max(TP-20,Math.min(H-BP-h-4,y))]);
  const cover=([x,y])=>LBX.reduce((s,b)=>b.id===q.id?s:s+Math.max(0,Math.min(x+w,b.x+b.w/2)-Math.max(x,b.x-b.w/2))*Math.max(0,Math.min(y+h,b.y+b.h/2)-Math.max(y,b.y-b.h/2)),0)
   +FR.pts.reduce((s,o)=>{const ox=X(o.t),oy=Y(o.p);return s+(ox>x-6&&ox<x+w+6&&oy>y-6&&oy<y+h+6?400:0)},0)+(Math.abs((x+w/2)-ax)>w?100:0);
  const [bx,by]=cand.reduce((a,b)=>cover(b)<cover(a)-1?b:a);
  return'<foreignObject class="pgsbf" x="'+bx.toFixed(1)+'" y="'+by.toFixed(1)+'" width="'+w+'" height="'+h+'"><div xmlns="http://www.w3.org/1999/xhtml" class="pgsb" role="toolbar" aria-label="Ausgewählte Zählung">'+frSizeUI(S).replace('id="fbig"','data-sb="big"').replace('id="fsmall"','data-sb="small"')+
   '<button data-sb="del" title="Ganze Zählung löschen (Entf)" aria-label="Ganze Zählung löschen"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></foreignObject>'};
 // Größe der ganzen Zählung c um d Stufen ändern (−1 größer, +1 kleiner), samt Unterteilungen
 const frSize=(c,d)=>frDo(()=>frSize0(c,d)),frSize0=(c,d)=>{const all=frSeries(),S=all.find(x=>x.c===c);if(!S)return;[S,...frDesc(all,S)].forEach(x=>{(FR.cm[x.c]=FR.cm[x.c]||{lev:x.lev,par:null,pk:0}).lev+=d});FR.cm[c].man=1;
  if(d<0){FR.cm[c].par=null;FR.cm[c].pk=0}frNormLev();FR.err={};m.lines=[];frRender(fbLast)};
 // Rückgängig / Wiederherstellen (27.11.2026, Lenny, Video aus „Eigenen Chart prüfen“): Schnappschüsse des ganzen Zustands (Punkte, Größen,
 // laufende Zählung, im Bild auch der Verlauf). Vor jeder Aktion (Punkt setzen, verschieben, umbenennen, Unterteilung beginnen, Größe ändern,
 // Zählung löschen, Neu setzen, Nachzeichnen je Strich, Verlauf wiederherstellen) merkt frDo den Stand, aber nur wenn sich etwas ändert.
 // Bis 100 Schritte, gilt für dieses Bild bzw. diese Runde (HIS lebt in progn). Testzugriff PGS.his().
 const HIS={u:[],r:[]},HMAX=100;
 const frSnap=()=>({pts:FR.pts.map(q=>({...q})),cm:JSON.stringify(FR.cm),cn:FR.cn,n:FR.n,ac:FR.ac,i:FR.i,z:FR.z,
  path:IMG?{hi:IMG.path.hi.slice(),lo:IMG.path.lo.slice(),man:IMG.path.man.slice()}:null});
 const frSnapKey=s=>JSON.stringify([s.pts.map(q=>[q.id,q.c,q.z,q.i,q.t,q.p]),s.cm])+(s.path?'|'+s.path.hi.join(',')+'|'+s.path.lo.join(',')+'|'+s.path.man.join(','):'');
 const frPush=s=>{HIS.u.push(s);if(HIS.u.length>HMAX)HIS.u.shift();HIS.r=[]};
 const frDo=fn=>{const s=frSnap(),k=frSnapKey(s),r=fn();if(frSnapKey(frSnap())!==k)frPush(s);return r};
 const frLoad=s=>{FR.pts=s.pts.map(q=>({...q}));FR.cm=JSON.parse(s.cm);FR.cn=s.cn;FR.n=s.n;FR.ac=s.ac;FR.i=s.i;FR.z=s.z;
  if(s.path){IMG.path.hi.set(s.path.hi);IMG.path.lo.set(s.path.lo);IMG.path.man.set(s.path.man)}FR.sel=null;FR.pw=null;FR.err={};m.lines=[];SNAPR=null};
 const frUndo=()=>{if(!HIS.u.length||FR.done)return;HIS.r.push(frSnap());frLoad(HIS.u.pop());frRender(fbLast)};
 const frRedo=()=>{if(!HIS.r.length||FR.done)return;HIS.u.push(frSnap());frLoad(HIS.r.pop());frRender(fbLast)};
 // Werkzeugleiste (DESIGN.md, Werkzeugleiste): Strich-Icons, aktives Werkzeug blau
 const MHKEY='waveChecker.pgTools',mhSeen=()=>{try{return!!localStorage.getItem(MHKEY)}catch(_){return true}};
 const urBtns=()=>[['u','Rückgängig ('+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Strg+')+'Z)','<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',HIS.u.length],['r','Wiederherstellen ('+(/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Strg+')+'Y)','<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',HIS.r.length]]
  .map(([k,t,ic,n])=>'<button data-ur="'+k+'" title="'+t+'" aria-label="'+t+'"'+(n?'':' disabled')+'><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ic+'</svg></button>').join(''); // Rückgängig/Wiederherstellen: im Bild in der Werkzeugleiste, sonst in der Leiste unten (verdeckt so nichts im Chart)
 const toolBar=()=>FR.done?'':'<div class="pgtool" role="group" aria-label="Werkzeug">'+[['draw','Zeichnen (C)','<path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>'],['sel','Auswählen (V)','<path d="M6 3l12 9-5.5 1.2L15.5 20l-2.6 1.1-2.6-6.6L6 18z"/>']]
  .map(([md,t,ic])=>'<button data-md="'+md+'" class="'+(FR.md===md?'on':'')+'" aria-pressed="'+(FR.md===md)+'" title="'+t+'" aria-label="'+t+'"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ic+'</svg></button>').join('')+
  (IMG?'<span class="pgtsep" aria-hidden="true"></span>'+urBtns():'')+'</div>';
 // Ergebnis „Eigenen Chart prüfen“ (20.12.2026): eigener Schlüssel, sonst hielt der Abstandshalter über dem Chart den Platz des langen Zähl-Texts (leere Fläche)
 const frRender=fb=>keepView(IMG&&FR.done?(m.kvd=m.kvd||{}):m,()=>frRender0(fb)),frRender0=fb=>{fbLast=fb;const ready=frReady();
  $('#view').innerHTML='<p class="kick">'+(IMG?'Eigenen Chart prüfen':'Wie geht es weiter? · Schwer')+'</p><p class="task">'+(FR.done?(IMG?'Geprüft. Du kannst die Zählung weiter ändern oder das Ergebnis als Bild speichern.':'Geprüft.'):IMG&&IMG.trace?'<b>Verlauf nachzeichnen.</b> '+satz('Fahre mit dem Finger oder der Maus den Kursverlauf entlang: Was du zeichnest, ersetzt dort den erkannten Verlauf, zum Nachbessern fährst du einfach noch einmal über die Stelle.')+' '+satz('Verschieben: Leertaste oder rechte Maustaste halten und ziehen, am Handy zwei Finger; der Streifen unten streckt und staucht.')+' '+satz('Verzeichnet? „Rückgängig“ oben am Chart.'):IMG&&!FR.pts.length?'<b>Zähle deinen Chart.</b> '+satz('Die blaue Linie zeigt den erkannten Kursverlauf, darauf rasten die Punkte ein. Passt sie nicht, zeichne den Verlauf nach.')+' '+satz(mob?'Wähle eine Zählweise und tippe auf den Chart: Das markierte Label wird gesetzt, der Punkt rastet am Docht-Hoch bzw. -Tief in der Nähe ein.':'Wähle eine Zählweise und tippe auf den Chart: Das markierte Label wird gesetzt, der Punkt rastet am Docht-Hoch bzw. -Tief in der Nähe ein (mit gedrückter Alt-Taste frei).')+' '+satz('Die Wellengröße ergibt sich aus der Verschachtelung, in beliebiger Reihenfolge: Liegt eine Zählung in einer Welle einer anderen, ist sie eine Größe kleiner. Du kannst also auch erst die Teilwellen und dann die Welle darüber zählen.'):FR.md==='sel'?'<b>Auswählen.</b> Tippe einen Punkt an: Seine Zählung wird hervorgehoben, du kannst ihn verschieben, umbenennen oder die Zählung löschen. Für eine Unterteilung wähle die übergeordnete Welle (ihren Endpunkt) und dann die Zählweise.':FR.ac!==null?'<b>Zeichnen, Zählung läuft.</b> Jeder Tipp setzt das nächste Label (im sichtbaren Teil am nächsten Hoch oder Tief), ein Tipp auf einen bestehenden Punkt setzt es genau auf diesen Pivot.':FR.pts.length?'<b>Zeichnen.</b> Der nächste Tipp beginnt eine neue Zählung, auch genau auf einem bestehenden Pivot. Sie ist so groß wie die Zählung, an die sie anschließt, und wird größer, sobald eine bestehende Zählung ganz in einer ihrer Wellen liegt. Für eine Unterteilung wechsle zu Auswählen, tippe die übergeordnete Welle an und dann die Zählweise.':'<b>Zähle frei und plane die Fortsetzung.</b> Wähle eine Zählweise und tippe auf den Chart: Das markierte Label wird gesetzt, danach springt die Leiste weiter. Im sichtbaren Teil rastet der Punkt am nächsten Hoch oder Tief ein, in der grauen Zone setzt du frei. Die Wellengröße ergibt sich aus der Verschachtelung, in beliebiger Reihenfolge: Liegt eine Zählung in einer Welle einer anderen, ist sie eine Größe kleiner. Du kannst also auch erst die Teilwellen und dann die Welle darüber zählen.')+'</p>'+
   (FR.done?'':IMG?frBar():frBar().replace('<div class="pgbar"','<div class="pgbar"'+stepAt(m,'fr')))+(FR.done||mhSeen()?'':'<p class="pgmh card"><span>Zwei Werkzeuge links am Chart: <b>Zeichnen</b> (Fadenkreuz) setzt mit jedem Tipp einen Punkt, <b>Auswählen</b> (Pfeil) wählt Punkte zum Verschieben, Umbenennen und Löschen.</span><button id="pgmhok">OK</button></p>')+'<div class="chart pgc'+(IMG?' ocimg'+(IMG.fade>=1?' ocw':''):'')+'" id="pgc"></div>'+frConfNote()+(IMG&&(IMG.tmpl||IMG.gal&&IMG.gal.counter)?'<p class="ocfd gltb">'+(IMG.gal&&IMG.gal.counter?'<span class="mut">'+(IMG.gal.origin?satz('Gegenzählung zu „{0}“: Nach dem Prüfen hängt „Gegenzählung posten“ sie an den Beitrag.','<span translate="no">'+esc(IMG.gal.origin)+'</span>'):satz('Gegenzählung zum Beitrag: Nach dem Prüfen hängt „Gegenzählung posten“ sie an den Beitrag.'))+'</span>':'')+(IMG.tmpl?'<button id="chtpl" class="pssw glsw" role="switch" aria-checked="'+!!IMG.tmpl.on+'"><span>'+(IMG.tmpl.by?satz('Zählung von @{0} als Vorlage einblenden','<span translate="no">'+esc(IMG.tmpl.by)+'</span>'):satz('Zählung des Originals als Vorlage einblenden'))+'</span><i aria-hidden="true"></i></button>':'')+'</p>':'')+(IMG?'<p class="ocfd"><label for="ocfr">Bild blasser</label><input type="range" id="ocfr" min="0" max="100" step="5" value="'+Math.round(IMG.fade*100)+'" aria-valuetext="'+Math.round(IMG.fade*100)+' %"><output id="ocfv" for="ocfr">'+Math.round(IMG.fade*100)+' %</output></p>'+(FR.done?'':'<p class="ocfd ocpt"><label><input type="checkbox" id="ocsh"'+(IMG.show!==false||IMG.trace||IMG.fade>=1?' checked':'')+(IMG.trace?' disabled':'')+'> Erkannten Verlauf zeigen</label><button id="octr" class="'+(IMG.trace?'on':'')+'" aria-pressed="'+!!IMG.trace+'">'+(IMG.trace?'Nachzeichnen beenden':'Verlauf nachzeichnen')+'</button>'+(IMG.path.man.some(v=>v)?'<button id="ocrs">Erkannten Verlauf wiederherstellen</button>':'')+'</p>'+ocQS(IMG)):'')+legend+(IMG&&!FR.done&&IMG.q&&IMG.q.low?'<p class="ocq" role="note">'+ICON.warn+'<span>Viele Zeichnungen im Bild, die Erkennung ist unsicher. Tipp: In TradingView vorher alle Zeichnungen ausblenden (Augen-Symbol links) und nur den Chart abfotografieren. Passt der erkannte Verlauf an einer Stelle nicht, zeichne ihn dort nach.</span></p>':'')+(IMG&&!FR.done?OCNOTE:'')+(FR.sel&&!FR.done?frSelUI():'')+
   '<div class="dock'+(FR.done&&IMG?' ocdock':'')+'">'+(FR.done&&IMG?ocDock():FR.done?'<button class="p" id="real" '+(m.shown?'disabled':'')+'>Tatsächlichen Verlauf zeigen</button><button class="p" id="nxt">Nächster Chart</button>':
    '<button class="p" id="fchk" '+(ready?'':'disabled')+'>Prüfen</button>'+(IMG?'':'<button id="idk">'+(MT?'Überspringen':'Ich weiß nicht')+'</button>')+(IMG&&CM_ON?'<button id="ocgal" aria-label="In „Meine Charts“ speichern">Speichern</button>':'')+'<button id="ftrash" class="pgtrash" '+(FR.sel&&FR.md==='sel'?'':'disabled')+' aria-label="Ausgewählte Zählung löschen" title="Ausgewählte Zählung löschen (Entf)"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+(IMG?'':urBtns())+'<button id="frst">Neu setzen</button>'+(ready?'':'<p class="mut pghint" id="pgwhy">'+(IMG?ocWhy():'Prüfen geht, sobald mindestens die nächste Welle deiner größten Zählung in der grauen Zone steht.')+'</p>'))+'</div>'+
   '<div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
  initView();$('#pgc').innerHTML=pic()+tfBar()+toolBar()+'<button id="pgend" class="pgend" hidden>Zum Ende springen</button>';bindChart();
  // Seit 14.11.2026: Ändert sich die Höhe von Text oder Leiste, bleibt der Chart an seiner Stelle im Bild; seit 26.11.2026 über keepView/topFix
  const osh=$('#ocsh');if(osh)osh.onchange=()=>{IMG.show=osh.checked;frRender(fbLast)};
  // Galerie (04.12.2026, Lenny): Speichern jederzeit; Vorlage (Zählung des Originals) ein- und ausblenden
  const ogl=$('#ocgal');if(ogl)ogl.onclick=()=>glSave(IMG,ocData());const otp=$('#chtpl');if(otp)otp.onclick=()=>{IMG.tmpl.on=!IMG.tmpl.on;frRender(fbLast)};
  const otr=$('#octr');if(otr)otr.onclick=()=>{IMG.trace=!IMG.trace;if(!IMG.trace&&!FR.done)FR.md='draw';frRender(fbLast);if(IMG.trace)toast('Zum Verschieben: Leertaste halten bzw. mit zwei Fingern ziehen.')}; // danach gleich wieder Punkte setzen (25.11.2026)
  const ors=$('#ocrs');if(ors)ors.onclick=()=>{frDo(()=>{IMG.path.hi.set(IMG.auto.hi);IMG.path.lo.set(IMG.auto.lo);IMG.path.man.fill(0)});frRender(fbLast)};
  // Regler 0–100 % (23.11.2026): stufenlos zur weißen Fläche hin; ab 100 % weiße Chartfläche (.ocw), Verlauf wird eingeblendet
  const ofr=$('#ocfr');if(ofr)ofr.oninput=()=>{const w0=IMG.fade>=1;IMG.fade=+ofr.value/100;const r=$('#ocfade');if(r)r.setAttribute('opacity',IMG.fade);
   const fv=$('#ocfv');if(fv)fv.textContent=ofr.value+' %';ofr.setAttribute('aria-valuetext',ofr.value+' %');
   if(w0!==(IMG.fade>=1)){$('#pgc').classList.toggle('ocw',IMG.fade>=1);const sh=$('#ocsh');if(IMG.fade>=1&&sh&&!sh.checked){sh.checked=true;IMG.show=true}redraw($('#svg'),pic())}
   try{localStorage.setItem('waveChecker.ocFade',ofr.value)}catch(_){}};
  // Befunde (20.12.2026, Lenny): Tipp auf einen Eintrag hebt Welle und Nummer im Chart hervor; Grenzlinien je Wellengröße bzw. aus
  if(FR.done&&IMG){document.querySelectorAll('#fb .ocf').forEach(el=>{const go=e=>{if(e&&e.target.closest('[data-why],a'))return;ocFocus(+el.dataset.f,false)};
    el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}});if(m.hf!==null&&m.hf!==undefined){const el=document.querySelector('#fb .ocf[data-f="'+m.hf+'"]');if(el)el.classList.add('on')}
   // „Nachzeichnen“ am Hinweis (20.12.2026): Zählung bleibt, Werkzeug Nachzeichnen an, die Welle ist hinterlegt und steht im Bild
   document.querySelectorAll('#fb [data-ocnz]').forEach(bt=>{bt.onclick=()=>{const h=(m.hint||[])[+bt.dataset.ocnz];if(!h)return;FR.done=false;FR.err={};m.lines=[];m.F=null;m.kvd=null;m.hf=null;m.pc={};FR.md='draw';IMG.trace=true;m.trw=h;
    const a=X(h.t0),b=X(h.t1);if(Math.min(a,b)<0||Math.max(a,b)>W){startView(1);saveV()}frRender();toast('Zeichne den Verlauf der Welle nach, dann „Prüfen“.');
    requestAnimationFrame(()=>{const pc=$('#pgc');if(pc)pc.scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})})}});
   document.querySelectorAll('#fb [data-gl]').forEach(bt=>{bt.onclick=()=>{m.lv=+bt.dataset.gl;document.querySelectorAll('#fb [data-gl]').forEach(x=>{const on=+x.dataset.gl===m.lv;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});ocQuiet();redraw($('#svg'),pic())}})}
  if(FR.done&&IMG){$('#ocsave').onclick=()=>tbSave(ocJob);const ofc=$('#ocfc');if(ofc)ofc.onclick=()=>mcFcFromCheck(IMG,ocData()); // private Prognose mit Chart (05.12.2026 abends)
   const cmb=$('#occm');if(cmb)cmb.onclick=async()=>{try{cmShareCount(await ocPng(),IMG.res,{raw:await ocRaw(),data:ocData(),path:glPathOut(IMG)})}catch(e){toast('Das Bild ließ sich nicht erzeugen.')}}; // Community (30.11.2026): Zählung mit Prüfergebnis teilen
  const sh=$('#ocshare');if(sh)sh.onclick=()=>tbShare(ocJob);const oi=$('#ocimg');if(oi)oi.onclick=()=>tbCopy(ocJob);const ot=$('#octxt');if(ot)ot.onclick=()=>tbText(ocJob);const od=$('#ocdl');if(od)od.onclick=()=>tbSave(ocJob);$('#ocedit').onclick=()=>{FR.done=false;FR.err={};m.lines=[];m.F=null;m.kvd=null;m.hf=null;m.pc={};FR.md='sel';frRender()};
   const onw=$('#ocnew');if(onw){onw.hidden=!!IMG.gal;onw.onclick=()=>ownChart()}ocMenuBind();return}
  if(FR.done){$('#real').onclick=()=>{m.shown=true;frRender(fb+'<p class="mut">Darübergelegt: der tatsächliche Verlauf mit der erzeugten Zählung der großen Welle. Gestrichelt darunter: deine Prognose. Nur zum Vergleich: Punkte gibt es für regelkonformes Zählen, nicht für Treffer.</p>')};$('#nxt').onclick=()=>tutNext(()=>progn(arg,lvl));return}
  document.querySelectorAll('[data-fz]').forEach(b=>b.onclick=()=>{if(FR.pw)frStartSub(b.dataset.fz);else{FR.z=b.dataset.fz;FR.ac=null;FR.i=0;FR.sel=null}FR.md='draw';frRender(fbLast)}); // Zählweise wählen: immer Zeichnen // Unterteilung der ausgewählten Welle bzw. neue Zählung
  const fe=$('#fend');if(fe)fe.onclick=()=>{frEnd();FR.md='sel';frRender(fbLast)};
  document.querySelectorAll('[data-md]').forEach(b=>b.onclick=()=>frMode(b.dataset.md));
  document.querySelectorAll('[data-ur]').forEach(b=>b.onclick=()=>b.dataset.ur==='u'?frUndo():frRedo());
  const hk=$('#pgmhok');if(hk)hk.onclick=()=>{try{localStorage.setItem(MHKEY,'1')}catch(_){}hk.parentNode.remove()};
  document.querySelectorAll('[data-fi]').forEach(b=>b.onclick=()=>{const v=+b.dataset.fi;if(frLast()||v>frImax(FR.z))return;FR.i=v;frRender(fbLast)}); // läuft eine Zählung, zeigt die Leiste nur an (kein Springen); sonst Start oder 1
  const q=FR.pts.find(x=>x.id===FR.sel);
  if(q){
   const fc=$('#fcont');if(fc)fc.onclick=()=>{const top=FR.pts.filter(x=>x.c===q.c).reduce((a,b)=>Math.max(a,b.i),0);FR.ac=q.c;FR.z=q.z;FR.i=top+1;FR.sel=null;FR.pw=null;FR.md='draw';frRender(fbLast)};
   const fo=$('#fopen');if(fo)fo.onclick=()=>{const top=FR.pts.filter(x=>x.c===q.c).reduce((a,b)=>Math.max(a,b.i),0);FR.pw={c:q.c,k:top+1};frRender(fbLast)};
   document.querySelectorAll('[data-fren]').forEach(b=>b.onclick=()=>{frDo(()=>{q.i=+b.dataset.fren});FR.sel=null;FR.err={};m.lines=[];frRender()});
   $('#fdel').onclick=frDel;$('#fsx').onclick=()=>{FR.sel=null;FR.pw=null;frRender(fbLast)}}
  $('#ftrash').onclick=frDel;
  // „Zurück“ (letzten Punkt entfernen) entfällt seit 27.11.2026: Rückgängig in der Werkzeugleiste macht dasselbe und mehr
  $('#frst').onclick=()=>{frDo(()=>{FR.pts=[];FR.cm={};FR.ac=null;FR.i=0});FR.sel=null;FR.pw=null;FR.err={};m.lines=[];frRender()};
  const ik=$('#idk');if(ik)ik.onclick=idk;
  $('#fchk').onclick=frVerify};
 // Faustregeln und Warnsignale für die gezeichneten Wellen (nur Hinweise, kein Fehler)
 const hints=(Q,v,gs)=>{const out=[];let inR=true,pc=x=>pct(x);const key=Q.key;
  const fr=(ok,txt)=>{if(!ok){inR=false;out.push('<p class="rnote f">'+stufe('faust')+txt.replace(' (Faustregel)','')+'</p>')}};
  gs.forEach(g=>{const k=g.k;
   if(key==='imp'&&k===3){const r=L(v,3)/L(v,1);if(r<1.236){inR=false;out.push('<p class="rnote w">'+stufe('warn')+'Welle 3 erreicht nur '+pc(r)+' von Welle 1, sie sollte mindestens 123,6 % erreichen.</p>')}
    fr(r>=1.618-.02&&r<=2.618+.02,'Welle 3 erreicht '+pc(r)+' von Welle 1. Am häufigsten sind 161,8 % bis 261,8 % (Faustregel).')}
   if(key==='imp'&&k===4){const r=L(v,4)/L(v,3);fr(Math.abs(r-.382)<=.02||Math.abs(r-.5)<=.02,'Welle 4 läuft '+pc(r)+' von Welle 3 zurück. Am häufigsten sind 38,2 % oder 50 % (Faustregel).')}
   if(key==='imp'&&k===5){const r=L(v,5)/Math.abs(v[3]-v[0]);if(r<.382){inR=false;out.push('<p class="rnote w">'+stufe('warn')+'Welle 5 erreicht nur '+pc(r)+' (gemessen über Start von Welle 1 bis Ende von Welle 3), sie sollte mindestens 38,2 % erreichen.</p>')}
    fr(r>=.618-.02&&r<=2.618+.02,'Welle 5 erreicht '+pc(r)+' (gemessen über Start von Welle 1 bis Ende von Welle 3). Am häufigsten sind 61,8 % bis 261,8 % (Faustregel).')}
   if(key==='zig'&&k===3){const r=L(v,3)/L(v,1);fr(r>=.618-.02&&r<=1.618+.02,'Welle C erreicht '+pc(r)+' von Welle A. Üblich sind 61,8 % bis 161,8 %, am häufigsten 100 % (Faustregel).')}});
  if(/^d[lbe]$/.test(key))gs.forEach(g=>{if(g.k%2&&g.kind==='WXY')fr(false,pgWxyTxt(wn(g.k),key==='dl')+'')}); // Double Zigzag in Welle 1, 3, 5 einer Diagonale (28.12.2026)
  if(key!=='imp')warns(Q,v).forEach(id=>{inR=false;out.push(lvlNote(Q,id))}); // übrige Muster: Warnsignale und Faustregeln aus den Regeltabellen
  const al=altInfo(Q,mainP(),gs);if(al.note){inR=false;out.push('<p class="rnote w">'+stufe('warn')+al.note+'</p>')}
  return{html:out.join(''),inR}};
 // Planungs-Hinweis für Regeln, die erst mit der ganzen Zählung prüfbar sind (IMP-2)
 const plan=(Q,v)=>Q.key==='imp'&&waves().includes(5)&&L(v,3)<L(v,1)?'<p>Weil Welle 3 kürzer als Welle 1 ist, darf Welle 5 nicht länger als Welle 3 werden (Welle 3 ist nie die kürzeste).</p>':'';
 // Invalidierungslinien des angenommenen Musters Q, nur für geplante Wellen
 const lines=(Q,mp,gs)=>{const v=norm(Q,mp),s=Q.sign(mp),tOf=j=>j<=CNT.cut?CNT.t[j]:(gs.find(g=>g.k===j)||{pts:[{x:CNT.t[CNT.cut]}]}).pts.slice(-1)[0].x,fl=FLIP;FLIP=s<0;
  const o=(PGLINE[Q.key]||[]).filter(z=>z.w>CNT.cut&&z.w<mp.length).map(z=>{const p=z.j!==undefined?mp[z.j]:z.f(v)===null?null:mp[0]+s*z.f(v);if(p===null)return null;
   const t=z.j!==undefined?tOf(z.j):tOf(z.w-1),d=Math.sign(mp[z.w]-mp[z.w-1]);return{t,p,txt:mt(z.t),below:d<0}}).filter(Boolean);FLIP=fl;return o};
 const redoBtn=g=>'<button class="p" id="redo" data-k="'+g.k+'">Welle '+wn(g.k)+' neu zeichnen</button>';
 // EW-Marathon, letzter Fehlversuch: Rückmeldung als „Kurze Erklärung“ (28.12.2026, Lenny)
 const mtF=h=>MT?ewmFailWhy(h):h;
 const untAl=r=>[...new Set(fam().flatMap(Q=>(MT?PGSUB:PGCHK)[Q.key].filter(V=>fitsK(V,CNT.vk)).flatMap(V=>V[r.g.k-1].map(d=>PGKOF[d]))))].map(k=>PGK[k].t); // erlaubte Zählweisen der Welle
 const mtTip=x=>{const r=x.r,w=r.g?wn(r.g.k):'',p=(...l)=>l.map(s=>'<p>'+s+'</p>').join('');
  if(r.kind==='unt'){const al=untAl(r);return p(satz('Welle {0} kann sich hier nicht als {1} unterteilen.',w,PGK[r.g.kind].t),satz(al.length>1?'Für Welle {0} sind diese Zählweisen möglich: {1}.':'Für Welle {0} ist nur diese Zählweise möglich: {1}.',w,satzKette(al,', ')))}
  if(r.kind==='alt')return p(satz('Es geht um die Regel „{0}“.','Welle 2 und Welle 4 bilden dasselbe Korrekturmuster aus'),t('Welle 4 muss ein anderes Korrekturmuster ausbilden als Welle 2 derselben Wellenebene.'));
  return r.kind==='sub'?ewmRegel(r.D.rules[r.id],w):ewmRegel(x.Q.rules[r.id])};
 const tipUI=x=>{if(MT&&ewmLast())return render('<p class="bad">Noch nicht ganz.</p>'+ewmWhy(mtTip(x),true));
  const lines=['Die Planung ist noch nicht regelkonform.'],r=x.r,w=r.g?wn(r.g.k):'';let extra='';
  if(r.kind==='unt'){const al=untAl(r);
   if(m.tips>=1)lines.push('Tipp 1: Überlege, wie sich Welle '+w+' unterteilen darf. Läuft sie mit der Bewegung des Musters oder dagegen?');
   if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Welle '+w+' kann sich hier nicht als '+PGK[r.g.kind].t+' unterteilen.');
   if(m.tips>=3)lines.push('Tipp 3: Regelwerk. Für Welle '+w+' '+(al.length>1?'sind diese Zählweisen möglich: ':'ist nur diese Zählweise möglich: ')+al.join(', ')+'.');
   extra=redoBtn(r.g);
  }else if(r.kind==='alt'){
   if(m.tips>=1)lines.push('Tipp 1: Vergleiche das Muster deiner Welle 4 mit dem von Welle 2 ('+r.t2+').');
   if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Es geht um die Regel „Welle 2 und Welle 4 bilden dasselbe Korrekturmuster aus“ (Alternation).'+whyLink('W4-3'));
   if(m.tips>=3)lines.push('Tipp 3: Regelwerk, Abschnitt Welle 4. Welle 4 muss ein anderes Korrekturmuster ausbilden als Welle 2 derselben Wellenebene.');
   extra=redoBtn(r.g);
  }else{const sub=r.kind==='sub',X=sub?r.D:x.Q,rl=X.rules[r.id];
   if(m.tips>=1)lines.push('Tipp 1: '+(sub?'In den Subwellen von Welle '+w+': ':'')+mt(rl.hint));
   if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Es geht um die Regel „'+mt(rl.name)+'“.');
   if(m.tips>=3)lines.push('Tipp 3: '+tagIn(X,r.id,'','. ')+mt(rl.ex)+whyLink(r.id,{Q:X}));
   if(sub)extra=redoBtn(r.g);}
  render('<p class="bad">Noch nicht ganz.</p>'+lines.map(tipLine).join('')+(x.plan||'')+(m.tips<3?'<button id="tip">Tipp anzeigen</button>':'')+extra);
  const t=$('#tip');if(t)t.onclick=()=>{m.tips++;tipUI(x)};bindRedo()};
 const bindRedo=()=>{const rd=$('#redo');if(rd)rd.onclick=()=>{const gs=segs(),i=gs.findIndex(g=>g.k===+rd.dataset.k),keep=gs.slice(0,i).reduce((a,g)=>a+g.n,0); // diese und alle späteren Wellen neu
   gs.slice(i).forEach(g=>delete m.ch[g.k]);m.pts=m.pts.slice(0,keep);m.lines=[];render()}};
 // „Ich weiß nicht“ (seit 11.12.2026, Lenny; Leicht, Schwer und EW-Marathon): kurz die Musterlösung (tatsächlicher Verlauf mit der erzeugten Zählung),
 // dann von selbst der nächste Chart. 0 Punkte; im normalen Modus ist die Serie weg, im Marathon zählt die Runde als falsch (Antwort {skip}).
 const IDKMS=5000;
 const idk=()=>{if(m.done)return;fail();m.idk=true;m.done=true;m.shown=true;m.lines=[];if(FR){FR.done=true;FR.err={};FR.sel=null}
  lsFail(m,{p:P.key,x:null,w:null,c:lsMini(R.c.slice(0,c0+1),R.mp.slice(0,cut0+1),P.labels)});
  if(MT)MT.tryR({skip:true},m.tips,false,false,true); // EW-Marathon: Runde beenden, der Marathon zeigt danach „Weiter“ und geht von selbst weiter
  const fb='<p class="bad">'+(MT?t('Übersprungen · 0 Punkte'):t('Musterlösung · 0 Punkte'))+'</p><p>'+(MT?t('So geht es weiter: {0}. Die Runde zählt als falsch.',t(P.title)):t('So geht es weiter: {0}. Deine Serie ist unterbrochen.',t(P.title)))+'</p><p class="mut">'+(MT?t('Gleich geht es weiter.'):t('Gleich kommt der nächste Chart.'))+'</p>';
  if(FR)frRender(fb);else render(fb);
  if(!MT)setTimeout(()=>{const b=$('#nxt');if(PGS&&PGS.m===m&&b)b.click()},IDKMS)};
 // dritter Satz der „Kurzen Erklärung“ im EW-Marathon: ein Hinweis aus einem Satz (Warnsignal vor Faustregel), sonst die Legende der gestrichelten Linien
 const mtNote=(h,Q)=>{const l=(h.match(/<p class="rnote [wf]">[\s\S]*?<\/p>/g)||[]).map(x=>x.replace(/\(Regelwerk[^)]*\)\s*/,'')).filter(x=>(x.replace(/<[^>]+>/g,'').match(/[.!?](?=\s|$)/g)||[]).length<2);
  return l.find(x=>x.includes('rnote w'))||l[0]||(m.lines.length?'<p class="mut">Gestrichelte Linien: Grenzen aus den harten Regeln des Musters „'+Q.title+'“.</p>':'')};
 const verify=()=>{const gs=segs(),mp=mainP(),res=fam().map(Q=>({Q,r:evalQ(MT?Q:pgMitWXY(Q),gs,mp)})),ok=res.filter(x=>!x.r);m.lines=[];
  // EW-Marathon: weiter ohne W-X-Y in Diagonalen, weil die Edge Function so wertet (28.12.2026)
  if(MT)MT.tryR({ch:{...m.ch},pts:m.pts.map(q=>({x:q.x,p:q.p}))},m.tips,ok.length>0); // EW-Marathon: der Server prüft dieselbe Planung (pgLeichtOk)
  if(!ok.length){ // Befund des Musters, das am weitesten kommt (bei Gleichstand das generierte)
   const x=res.sort((a,b)=>(b.r.st+(b.Q===P?.5:0))-(a.r.st+(a.Q===P?.5:0)))[0],r=x.r,v=norm(x.Q,mp);fail();
   { const rid=r.kind==='unt'?'SUB-K':r.kind==='alt'?'W4-3':r.id||null; // Lernstand (05.12.2026): Unterteilung je Welle (Welle aus r.g), Muster = generiertes
    lsFail(m,{p:P.key,x:rid?[rid]:null,w:r.g?wn(r.g.k):rid?lsWave(rid,x.Q.key):null,c:lsMini(R.c.slice(0,c0+1),R.mp.slice(0,cut0+1),P.labels)});}
   if(r.kind==='unt')m.chErr=true;
   if(r.kind==='struct')return render(mtF('<p class="bad">Noch nicht ganz.</p><p>'+(x.Q.structMsg||'Die Hauptwellen wechseln von Welle zu Welle die Richtung. Prüfe, wo deine Wellen enden.')+'</p>'));
   if(r.kind==='dir'||(r.kind==='sub'&&!r.id)){render(mtF('<p class="bad">Noch nicht ganz.</p><p>Welle '+wn(r.g.k)+' als '+PGK[r.g.kind].t+': Die erste Subwelle läuft in dieselbe Richtung wie Welle '+wn(r.g.k)+' selbst, danach wechselt die Richtung von Punkt zu Punkt. Prüfe die Richtung deiner Punkte.</p>'+redoBtn(r.g)));return bindRedo()}
   return tipUI({Q:x.Q,r,plan:r.kind==='main'?plan(x.Q,v):''})}
  // angenommen: das Muster, zu dem die Planung passt (das generierte, wenn es passt). Die Grenzlinien gehören zu diesem Muster.
  const Q=(ok.find(x=>x.Q===P)||ok[0]).Q,v=norm(Q,mp);m.lines=lines(Q,mp,gs);
  const h=hints(Q,v,gs),gain=Math.max(4,10-3*m.tips)-(m.failed?2:0),bF=h.inR?5:0,bC=m.chErr?0:5;
  const passt=satz('Deine Fortsetzung passt zum Muster {0}.','<b>'+t(Q.title)+'</b>')+' '+satz('Generiert wurde übrigens: {0}.',P.title); // ganze Sätze (28.12.2026): der zweite blieb auf Englisch deutsch
  if(MT){m.done=true;lsOk(m,{p:P.key});return render('<p class="ok">'+t('Regelkonform!')+'</p>'+ewmWhy('<p>'+passt+'</p>'+mtNote(h.html,Q),false))} // EW-Marathon: Punkte vom Server; sonst wie im normalen Modus
  m.done=true;if(!m.failed)st.streak++;st.pts+=gain+bF+bC;stats();exSolved(key,m.tips);lsOk(m,{p:P.key});pathMark('progn'); // zählt für die Ränge und den Lernstand
  render('<p class="ok">Regelkonform! +'+gain+' Punkte</p><p>'+passt+'</p>'+
   (bF?'<p class="ok">Bonus +5: Keine Warnsignale, alle gezeichneten Wellen liegen in den Faustregel-Bereichen.</p>':'')+(bC?'<p class="ok">Bonus +5: Zählweise aller Wellen beim ersten Versuch passend.</p>':'')+
   h.html+plan(Q,v)+(m.lines.length?'<p class="mut">Gestrichelte Linien: Grenzen aus den harten Regeln des Musters „'+Q.title+'“.</p>':''));
 };
 // Feedback (30.11.2026): Zeiteinheit und Punkte lesen bzw. wiederherstellen (?chart=)
 const fbPts=()=>FR?FR.pts.map(({cm0,...q})=>q):m.pts.map(q=>({...q}));
 // Gespeicherte Zählung wiederherstellen (Galerie, 04.12.2026, Lenny): Punkte und Größen; eine unfertige letzte Zählung läuft weiter
 if(FR&&IMG&&arg.count&&arg.count.pts&&arg.count.pts.length){const D=arg.count,cm={};let n=0,cn=0;
  const pts=D.pts.map(a=>({id:+a[0],c:+a[1],z:a[2],i:+a[3],t:+a[4],p:+a[5]})).filter(q=>PGZL[q.z]);
  pts.forEach(q=>{n=Math.max(n,q.id);cn=Math.max(cn,q.c);cm[q.c]=cm[q.c]||{lev:Math.max(1,Math.min(PGMAXL,(D.lev||{})[q.c]||1)),par:null,pk:0};
   const nb=pts.filter(x=>x.c===q.c&&x!==q).sort((a,b)=>Math.abs(a.i-q.i)-Math.abs(b.i-q.i))[0];q.hl=!nb||q.p>=nb.p?'h':'l'});
  const lc=pts.filter(q=>q.c===cn),mi=lc.reduce((a,q)=>Math.max(a,q.i),0),z=lc.length?lc[0].z:'N',open=lc.length&&mi<frSeq(z).length-1;
  frLoad({pts,cm:JSON.stringify(cm),cn,n,ac:open?cn:null,i:open?mi+1:0,z,path:null})}
 // still: Fläche wie auf der Seite (main, gleiche Breite), nur wenn die Zählung geprüft gespeichert ist noch einmal prüfen, dann Bild (ocPng) und Kurzfassung
 if(ST){const hs=document.createElement('main');hs.setAttribute('aria-hidden','true');hs.style.cssText='position:absolute;left:-99999px;top:0;width:'+document.documentElement.clientWidth+'px';
  hs.innerHTML='<div class="chart pgc ocimg'+(IMG.fade>=1?' ocw':'')+'"></div>';HOST=hs.firstChild;document.body.appendChild(hs);
  try{initView();if(arg.count.res&&FR.pts.length)imgVerify();return{png:ocPng(),text:IMG.res?ocShareText():FR.pts.length?ocNotChk():''}}finally{hs.remove()}}
 fbReg({k:P.key,dir:IMG?null:R.c[R.mp[1]]>R.c[R.mp[0]]?'aufwärts':'abwärts',get:()=>({tf,...(FR?{f:{pts:fbPts(),cm:JSON.stringify(FR.cm),cn:FR.cn,n:FR.n,ac:FR.ac,i:FR.i,z:FR.z}}:{ch:{...m.ch},pts:fbPts()})}),
  set:a=>{if(a.tf&&!IMG)PGS.setTf(a.tf);if(FR&&a.f){frLoad({...a.f,path:null});frRender()}else if(!FR&&a.pts){m.ch={...a.ch};m.pts=a.pts.map(q=>({...q}));render()}},
  txt:()=>FR?[...new Set(FR.pts.map(q=>q.c))].map(c=>{const L=FR.pts.filter(q=>q.c===c);return 'Zählung '+c+' ('+L[0].z+'): '+L.map(q=>frSeq(q.z)[q.i]+' t'+Math.round(q.t*10)/10+' p'+(Math.round(q.p*100)/100)).join(', ')}).join('; ')
   :Object.keys(m.ch).map(k=>'Welle '+P.labels[k]+': '+m.ch[k]).join(', ')+(m.pts.length?'; Prognose: '+m.pts.map(q=>'t'+Math.round(q.x*10)/10+' p'+Math.round(q.p*100)/100).join(', '):'')});
 render();
}
const prognStill=progn; // ohne die Hüllen aus js/start.js (Menü-Knopf, Scrollen, Bereich): für progn({…, still:true}), siehe js/ui/bild-teilen.js
