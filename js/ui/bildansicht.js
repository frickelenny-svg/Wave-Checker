/* js/ui/bildansicht.js – Bild im Vollbild ansehen (07.12.2026, Lenny): Bilder in Privatchats und Community-Beiträgen.
   bvOpen(img) öffnet das Bild ganz im Fenster (eingepasst, nie größer als 2 × Originalgröße), dann Zoom: zwei Finger, Mausrad (um die Maus),
   Doppeltipp bzw. Doppelklick (hinein an dieser Stelle bzw. zurück zum Einpassen), Knöpfe − / + / „Einpassen“, Tasten + − 0. Verschieben mit
   einem Finger bzw. der Maus, nur so weit, dass das Bild das Fenster nicht verlässt. Schließen: Knopf „Schließen ✕“, Esc, Tipp neben das Bild.
   Die Seite darunter bleibt unverändert (nichts wird neu aufgebaut, Scrollposition bleibt). Bilder im Regelwerk nutzen weiter zoom() (lernen.js).
   Testzugriff: BV (offene Ansicht: s = Maßstab, x/y = Lage, fit = eingepasster Maßstab). */
let BV=null;
function bvOpen(im){if(!im||!im.getAttribute('src'))return;bvClose();
 const o=document.createElement('div');o.className='bv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',im.alt||'Bild');o.tabIndex=-1;
 o.innerHTML='<div class="bvbar"><button class="bvb" data-bv="-" aria-label="Verkleinern">−</button><button class="bvb" data-bv="+" aria-label="Vergrößern">+</button>'+
  '<button class="bvb bvfit" data-bv="0">Einpassen</button><button class="bvx" data-bv="x">Schließen ✕</button></div>'+
  '<img class="bvi" src="'+esc(im.getAttribute('src'))+'" alt="'+esc(im.alt||'')+'" draggable="false">';
 const img=o.querySelector('.bvi'),V={o,img,s:1,x:0,y:0,fit:1,w:0,h:0,y0:window.scrollY,back:document.activeElement};BV=V;
 document.body.appendChild(o);document.documentElement.classList.add('fbo-on');o.focus({preventScroll:true});
 const area=()=>{const b=o.querySelector('.bvbar').getBoundingClientRect();return{t:b.bottom+8,W:innerWidth,H:innerHeight-b.bottom-16}};
 const apply=()=>{img.style.transform='translate('+V.x.toFixed(1)+'px,'+V.y.toFixed(1)+'px) scale('+V.s.toFixed(4)+')';o.classList.toggle('bvz',V.s>V.fit*1.01)};
 const clamp=()=>{const a=area(),w=V.w*V.s,h=V.h*V.s; // kleiner als die Fläche: mittig, sonst Kanten nie in die Fläche
  V.x=w<=a.W?(a.W-w)/2:Math.min(0,Math.max(a.W-w,V.x));V.y=h<=a.H?a.t+(a.H-h)/2:Math.min(a.t,Math.max(a.t+a.H-h,V.y))};
 const smax=()=>Math.max(V.fit*6,4),fit=()=>{const a=area();V.fit=Math.min(a.W/V.w,a.H/V.h,2);V.s=V.fit;V.x=0;V.y=0;clamp();apply()};
 const zoomAt=(f,px,py)=>{const s=Math.max(V.fit,Math.min(smax(),V.s*f)),k=s/V.s;V.x=px-(px-V.x)*k;V.y=py-(py-V.y)*k;V.s=s;clamp();apply()};
 V.fitNow=fit;V.zoomAt=zoomAt;
 const ready=()=>{V.w=img.naturalWidth||1;V.h=img.naturalHeight||1;img.style.width=V.w+'px';img.style.height=V.h+'px';fit();o.classList.add('bvon')};
 if(img.complete&&img.naturalWidth)ready();else img.onload=ready;
 o.querySelectorAll('[data-bv]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.bv,a=area();
  if(k==='x')bvClose();else if(k==='0')fit();else zoomAt(k==='+'?1.6:1/1.6,a.W/2,a.t+a.H/2)});
 // Gesten (Pointer): ein Zeiger verschiebt, zwei zoomen um ihre Mitte; Tipp neben das Bild schließt, Doppeltipp zoomt
 const P=new Map();let g=null,last=0,lastP=null;
 o.addEventListener('pointerdown',e=>{if(e.target.closest('.bvbar'))return;o.setPointerCapture&&o.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
  g={mv:0,t:Date.now(),p:[e.clientX,e.clientY],on:e.target===img,n:P.size,mouse:e.pointerType==='mouse'};if(P.size===2){const q=[...P.values()];g.d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]);g.m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2]}});
 o.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const old=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
  if(P.size>=2){const q=[...P.values()],d=Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]),m=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2];g.n=2;g.mv=99;
   if(g.d){V.x+=m[0]-g.m[0];V.y+=m[1]-g.m[1];zoomAt(d/g.d,m[0],m[1])}g.d=d;g.m=m;return}
  const dx=e.clientX-old[0],dy=e.clientY-old[1];g.mv+=Math.abs(dx)+Math.abs(dy);if(g.mv>(g.mouse?4:8)){V.x+=dx;V.y+=dy;clamp();apply()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size||!g)return;const q=g;g=null;if(q.n>1||q.mv>(q.mouse?4:8)||Date.now()-q.t>400)return;
  const n=Date.now(),pt=q.p;
  if(lastP&&n-last<320&&Math.hypot(pt[0]-lastP[0],pt[1]-lastP[1])<30){last=0;lastP=null;clearTimeout(V.tt);if(V.s>V.fit*1.05)fit();else zoomAt(2.5,pt[0],pt[1]);return}
  last=n;lastP=pt;if(!q.on){clearTimeout(V.tt);V.tt=setTimeout(()=>{if(BV===V)bvClose()},330)}}; // Tipp daneben schließt, außer es folgt ein Doppeltipp
 o.addEventListener('pointerup',up);o.addEventListener('pointercancel',e=>{P.delete(e.pointerId);g=null});
 o.addEventListener('wheel',e=>{e.preventDefault();const k=e.deltaMode===1?40:1;zoomAt(Math.exp(-e.deltaY*k*.0022),e.clientX,e.clientY)},{passive:false});
 V.key=e=>{if(BV!==V)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();bvClose()}else if(e.key==='+'||e.key==='='){const a=area();zoomAt(1.6,a.W/2,a.t+a.H/2)}
  else if(e.key==='-'){const a=area();zoomAt(1/1.6,a.W/2,a.t+a.H/2)}else if(e.key==='0')fit()};
 V.rs=()=>{if(BV===V&&V.w){const r=V.s/V.fit;const a=area();V.fit=Math.min(a.W/V.w,a.H/V.h,2);V.s=Math.max(V.fit,Math.min(smax(),V.fit*r));clamp();apply()}};
 addEventListener('keydown',V.key,true);addEventListener('resize',V.rs);}
function bvKey(e,im){if(e.key==='Enter'||e.key===' '){e.preventDefault();bvOpen(im)}} // Bild mit der Tastatur öffnen
function bvClose(){const V=BV;if(!V)return;BV=null;clearTimeout(V.tt);removeEventListener('keydown',V.key,true);removeEventListener('resize',V.rs);V.o.remove();
 document.documentElement.classList.remove('fbo-on');window.scrollTo(0,V.y0);if(V.back&&V.back.focus&&document.contains(V.back))V.back.focus({preventScroll:true})}
