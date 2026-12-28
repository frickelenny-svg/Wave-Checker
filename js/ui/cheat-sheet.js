/* js/ui/cheat-sheet.js – Cheat Sheet „Alle Muster auf einen Blick“ im Regelwerk (27.12.2026, Lenny): alle 12 Muster mit Zeichnung, ersetzt die Tabelle.
   Platz im Text: Zeile [[cheatsheet]] in lernen/regelwerk-lernversion(.en).md, mdToHtml (js/ui/lernen.js) setzt csHtml() ein, csBind hängt die Knöpfe an.
   - CSL: gemeinsame Datenliste (Punkte, Teile, Texte; deutsche Texte = Schlüssel in lang/en.json). Namen und Labels kommen aus PAT.
     Die Punkte prüft tests/cheat-sheet.js gegen die harten Regeln in PAT.
   - csGeo(k, art): rechnet eine Zeichnung aus (Linien, Punkte, Labels), Ausgabe als SVG (csSvg) oder auf die Leinwand (csMal).
     art: k = Kachel (nur Hauptwellen), g = groß in der Detailansicht (Innenleben, Hauptwellen breit dahinter), c = Karte und Bild (Innenleben).
   - Unter 700 px Kacheln, Tipp öffnet die Detailansicht (csOpen); darüber alle Karten im Raster. Umgeschaltet wird nur in css/app.css.
   - Detailansicht: eigener Eintrag im Browserverlauf, damit die Zurück-Geste sie schließt. Die Seite darunter bleibt stehen.
   - „Als Bild speichern“: csPng malt das Poster (immer 4 Spalten, hell, Sprache der App), Weg über tbShare/tbSave (js/ui/bild-teilen.js). */
const CSL={
 imp:{p:[0,0,14,22,24,10,55,65,68,44,96,88],teile:'53535',bau:'5-3-5-3-5',merk:'Trendbewegung. Welle 4 bleibt außerhalb von Welle 1.',
  regeln:['Welle 2 läuft nicht unter den Start von Welle 1','Welle 3 ist nie die kürzeste von 1, 3 und 5','Welle 4 schneidet Welle 1 nicht'],
  orient:'Welle 3 sollte mindestens 123,6 % von Welle 1 erreichen',vor:'Welle 1, 3, 5 und C, Welle A nur im Zigzag'},
 dl:{p:[0,0,22,50,38,20,60,62,74,36,96,72],teile:'53535',bau:'5-3-5-3-5 oder 3-3-3-3-3',merk:'Keil am Anfang. Welle 4 überlappt Welle 1.',
  regeln:['Welle 1 länger als 3, Welle 3 länger als 5','Welle 3 endet über 1, Welle 5 über 3','Welle 2 und 4 sind kein Dreieck'],
  orient:'Welle 2 und 4 laufen am häufigsten 61,8 % zurück',vor:'nur Welle 1'},
 db:{p:[0,0,24,44,38,18,62,57,74,33,96,66],teile:'33333',bau:'3-3-3-3-3',merk:'Keil am Ende. Alle fünf Wellen sind dreiteilig.',
  regeln:['Welle 1 länger als 3, Welle 3 länger als 5','Welle 3 endet über 1, Welle 5 über 3','Wellen 1, 3 und 5 sind Zigzags, selten Double Zigzags'],
  orient:'Welle 4 läuft häufig 61,8 % zurück',vor:'nur Welle 5 und C'},
 de:{p:[0,0,20,24,34,9,58,42,72,22,96,62],teile:'33333',bau:'3-3-3-3-3',merk:'Der Keil öffnet sich. Äußerst selten.',
  regeln:['Welle 1 kürzer als 3, Welle 3 kürzer als 5','Welle 3 endet über 1, Welle 5 über 3','Welle 4 läuft höchstens 99,9 % von Welle 3 zurück'],
  orient:'Welle 3 und 5 erreichen meist 138,2 %',vor:'nur Welle 1, 5 und C'},
 zig:{p:[0,90,34,45,58,70,96,25],teile:'535',bau:'5-3-5',merk:'Steile Korrektur. B bleibt klar unter dem Start.',
  regeln:['Welle B läuft höchstens 99,9 % von A zurück','Welle C endet unter dem Ende von A','Welle A ist nie eine Diagonale'],
  orient:'Welle C ist am häufigsten so lang wie A',vor:'Welle 2, 4, A, B, W, X, Y, Z, in Dreiecken und Diagonalen'},
 fr:{p:[0,80,32,35,62,77,96,30],teile:'335',bau:'3-3-5',merk:'Seitwärts. B kommt fast bis zum Start.',
  regeln:['Welle B bleibt unter dem Start von A','Welle C endet leicht unter dem Tief von A'],
  orient:'Welle B sollte mindestens 88,7 % von A zurücklaufen',vor:'Welle 2, 4, A, B, W, X, Y, Z und in Dreiecken'},
 fe:{p:[0,72,30,34,60,84,96,14],teile:'335',bau:'3-3-5',merk:'B schießt über den Start, C bricht das Tief.',
  regeln:['Welle B endet über dem Start von A','Welle C endet unter dem Tief von A'],
  orient:'Welle B sollte höchstens 161,8 % von A erreichen',vor:'Welle 2, 4, A, B, W, X, Y, Z und in Dreiecken'},
 fru:{p:[0,66,30,25,62,84,96,37],teile:'335',bau:'3-3-5',merk:'B schießt über den Start, C schafft kein neues Tief.',
  regeln:['Welle B endet über dem Start von A','Welle C endet nicht unter dem Tief von A'],
  orient:'Welle B sollte höchstens 161,8 % von A erreichen',vor:'Welle 2, 4, A, B, W, X, Y, Z und in Dreiecken'},
 trk:{p:[0,92,20,20,42,78,62,32,80,68,96,42],teile:'33333',bau:'3-3-3-3-3',merk:'Wird immer enger.',
  regeln:['Welle A ist die längste','Jede Welle ist kürzer als die vorige','Alle fünf Wellen sind dreiteilig'],
  orient:'Kommt häufig in Welle 4 vor',vor:'Welle 4, B und X, selten Y und Z, nie 2, C und W'},
 tre:{p:[0,58,16,40,34,66,54,31,74,75,96,18],teile:'33333',bau:'3-3-3-3-3',merk:'Wird immer weiter.',
  regeln:['Welle A ist die kürzeste','Jede Welle ist länger als die vorige','Alle fünf Wellen sind dreiteilig'],
  orient:'Kommt häufig in Welle 4 vor',vor:'Welle 4, B und X, selten Y und Z, nie 2, C und W'},
 dz:{p:[0,92,34,52,56,74,96,26],teile:'333',bau:'W-X-Y',merk:'Zwei Korrekturen, verbunden durch X.',
  regeln:['Welle X läuft weniger als 100 % von W zurück','W, X und Y sind selbst Korrekturen','Welle W ist kein Dreieck'],
  orient:'Welle X sollte zwischen 38,2 % und 88,7 % zurücklaufen',vor:'Welle 2, 4, A, B, W, X, Y, Z, in Dreiecken und Diagonalen'},
 tz:{p:[0,94,22,66,38,82,60,46,74,64,96,24],teile:'33333',bau:'W-X-Y-X-Z',merk:'Drei Korrekturen, verbunden durch zwei X.',
  regeln:['Jede Welle X läuft weniger als 100 % zurück','Y und Z dürfen nicht beide ohne neues Tief enden','Welle W ist kein Dreieck'],
  orient:'Y sollte unter W enden, Z unter Y',vor:'Welle 2 und 4, auch in Diagonalen, und Welle B von Flats'}};
const CSG=[['Mit dem Trend',['imp','dl','db','de']],['Einfache Korrekturen',['zig','fr','fe','fru']],['Dreiecke und komplexe Korrekturen',['trk','tre','dz','tz']]];
const CSK=CSG.flatMap(g=>g[1]),CSFUSS='Trendmuster aufwärts, Korrekturen abwärts gezeichnet. Andersherum gilt alles spiegelbildlich.';
// Texte stehen im Lernbereich (translate="no"), deshalb hier übersetzen; reine Zählweisen wie „5-3-5“ oder „W-X-Y“ sind in beiden Sprachen gleich
const csT=s=>/[a-zäöü]{2}/.test(s)?t(s):s,csName=k=>csT(PAT[k].title.replace(/ \(.*$/,''));

// ---- Zeichnung ausrechnen. Maße je Art: Breite, Höhe, x-Bereich, oberer/unterer Rand der Kurve, Schrift, Abstand der Labels unter dem Punkt
const CSM={k:{w:156,h:104,x:128,o:24,u:80,f:12,lu:16,s:2.2},g:{w:340,h:210,x:312,o:26,u:184,f:14,lu:18,s:1.6,innen:1,breit:1},c:{w:290,h:140,x:262,o:25,u:115,f:13,lu:17,s:1.6,innen:1}};
// Innenleben einer Welle: Anteile an Zeit und Weg (Fünfteiler bzw. Dreiteiler)
const CSI={5:[[.2,.28],[.3,.12],[.62,.76],[.74,.56]],3:[[.4,.6],[.62,.3]]};
// Teilstücke einer Linie [x1,y1,x2,y2], die kein Label (Kästen B) berühren: gestrichelte Linien setzen an Labels aus
function csLuecke(l,B){const [x1,y1,x2,y2]=l,dx=x2-x1,dy=y2-y1,cut=[];
 B.forEach(b=>{let a=0,z=1;for(const [d,p,lo,hi] of [[dx,x1,b[0],b[2]],[dy,y1,b[1],b[3]]]){if(Math.abs(d)<1e-9){if(p<=lo||p>=hi)return;continue}
   const u=(lo-p)/d,v=(hi-p)/d;a=Math.max(a,Math.min(u,v));z=Math.min(z,Math.max(u,v))}if(z>a)cut.push([a,z])});
 cut.sort((a,b)=>a[0]-b[0]);const out=[];let s=0;[...cut,[1,1]].forEach(([a,z])=>{if((a-s)*Math.hypot(dx,dy)>3)out.push([x1+dx*s,y1+dy*s,x1+dx*a,y1+dy*a]);s=Math.max(s,z)});return out}
function csGeo(k,art){const M=CSM[art],D=CSL[k],P=[];for(let i=0;i<D.p.length;i+=2)P.push([D.p[i],D.p[i+1]]);
 const pr=P.map(q=>q[1]),mn=Math.min(...pr),mx=Math.max(...pr),X=x=>14+x/100*M.x,Y=v=>M.u-(v-mn)/(mx-mn)*(M.u-M.o);
 const H=P.map(([x,v])=>[X(x),Y(v)]),L=[H[0]];
 for(let i=1;i<H.length;i++){const [a,b]=H[i-1],[c,d]=H[i];if(M.innen)CSI[D.teile[i-1]].forEach(([u,v])=>L.push([a+(c-a)*u,b+(d-b)*v]));L.push([c,d])}
 const lab=PAT[k].labels.slice(1).map((n,j)=>{const i=j+1,hoch=pr[i]>pr[i-1];return{t:n.replace(/^X\d$/,'X'),x:H[i][0],y:H[i][1]+(hoch?-7:M.lu),hoch}});
 const B=lab.map(l=>[l.x-M.f*.45-2,l.y-M.f*.74-2,l.x+M.f*.45+2,l.y+2]); // Platz der Labels
 const waag=(i,x0)=>[x0,H[i][1],X(100),H[i][1]],trend=(i,j)=>{const x=X(98),[a,b]=H[i],[c,d]=H[j];return[a,b,x,b+(d-b)/(c-a)*(x-a)]};
 const S={imp:()=>[waag(1,H[1][0])],dz:()=>[waag(0,H[0][0])],tz:()=>[]};['zig','fr','fe','fru'].forEach(z=>S[z]=()=>[waag(0,H[0][0]),waag(1,H[1][0])]);
 const dia=/^d[lbe]$/.test(k),dash=(S[k]||(()=>[trend(1,3),trend(2,4)]))().flatMap(l=>csLuecke(l,B));
 return{M,H,L,lab,B,dash,ueber:dia?[H[1][0],H[1][1],H[4][0],H[1][1]]:null}}
const csN=n=>+n.toFixed(1),csPts=a=>a.map(p=>p.map(csN).join(',')).join(' ');
function csSvg(k,art){const G=csGeo(k,art),M=G.M,ln=(l,c)=>'<line class="'+c+'" x1="'+csN(l[0])+'" y1="'+csN(l[1])+'" x2="'+csN(l[2])+'" y2="'+csN(l[3])+'"/>';
 return '<svg class="csz" role="img" aria-label="'+esc(t('Zeichnung: {0}',csName(k)))+'" viewBox="0 0 '+M.w+' '+M.h+'">'+(G.ueber?ln(G.ueber,'cszu'):'')+G.dash.map(l=>ln(l,'cszd')).join('')+
  (M.breit?'<polyline class="cszb" points="'+csPts(G.H)+'"/>':'')+'<polyline class="cszl" stroke-width="'+M.s+'" points="'+csPts(G.L)+'"/>'+
  G.lab.map((l,i)=>'<circle cx="'+csN(l.x)+'" cy="'+csN(G.H[i+1][1])+'" r="2.8"/><text x="'+csN(l.x)+'" y="'+csN(l.y)+'" font-size="'+M.f+'">'+l.t+'</text>').join('')+'</svg>'}

// ---- Kapitel: Knopf, Kacheln (Handy) und Karten (iPad, PC)
const csRegeln=k=>'<ul>'+CSL[k].regeln.map(r=>'<li>'+esc(csT(r))+'</li>').join('')+'</ul>';
function csHtml(){return '<div class="csh"><div class="cshk"><p class="csht">'+t('Tippe ein Muster an, um die Regeln zu sehen.')+'</p><button type="button" class="csbild">'+ico('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>')+t('Als Bild speichern')+'</button></div>'+
 CSG.map(([g,K])=>'<h3>'+t(g)+'</h3><div class="cskn">'+K.map(k=>'<button type="button" class="csk" data-cs="'+k+'">'+csSvg(k,'k')+'<b>'+esc(csName(k))+'</b><span>'+esc(csT(CSL[k].bau)).replace(/[^ ]*-[^ ]*/g,'<i>$&</i>')+'</span></button>').join('')+'</div>'+
  '<div class="csr">'+K.map(k=>'<article class="csc" data-csc="'+k+'"><h4>'+esc(csName(k))+'</h4><span class="csb">'+esc(csT(CSL[k].bau))+'</span>'+csSvg(k,'c')+csRegeln(k)+'<p class="csv">'+t('Kommt vor in:')+' '+esc(csT(CSL[k].vor))+'</p></article>').join('')+'</div>').join('')+
 '<p class="csf">'+t(CSFUSS)+'</p></div>'}
function csBind(v){v.querySelectorAll('.csk').forEach(b=>b.onclick=()=>csOpen(b.dataset.cs,b));v.querySelectorAll('.csbild').forEach(b=>b.onclick=csBild)}

// ---- Detailansicht (Handy). CSD = offene Ansicht, i = Nummer des Musters
let CSD=null;
function csOpen(k,von){if(CSD)return;const o=document.createElement('div');o.className='csd';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
 o.innerHTML='<div class="csdi"'+SPRLRN+'><div class="csdk"><button type="button" class="csdz">'+t('← Übersicht')+'</button><span class="csdn" aria-live="polite"></span></div><div class="csdt"></div>'+
  '<div class="csdf"><button type="button" data-csn="11">'+t('Voriges')+'</button><button type="button" class="p" data-csn="1">'+t('Nächstes')+'</button></div></div>';
 CSD={o,i:CSK.indexOf(k),y:window.scrollY,von};o.querySelector('.csdz').onclick=csZu;
 o.querySelectorAll('[data-csn]').forEach(b=>b.onclick=()=>{CSD.i=(CSD.i+ +b.dataset.csn)%12;csZeig()});
 csZeig();document.body.appendChild(o);document.documentElement.classList.add('fbo-on');o.querySelector('.csdz').focus({preventScroll:true});
 try{history.pushState({...(history.state||{}),cs:1},'')}catch(_){}}
function csZeig(){const k=CSK[CSD.i],D=CSL[k],o=CSD.o,b=o.querySelector('.csdt');o.setAttribute('aria-label',csName(k));o.querySelector('.csdn').textContent=t('{0} von 12',CSD.i+1);
 b.innerHTML='<div class="csdb">'+csSvg(k,'g')+'</div><h2>'+esc(csName(k))+'</h2><span class="csb">'+esc(csT(D.bau))+'</span><p class="csdm">'+esc(csT(D.merk))+'</p><div class="csdr"><b>'+t('Feste Regeln')+'</b>'+csRegeln(k)+'</div>'+
  '<p class="csdo"><b>'+t('Orientierung:')+'</b> '+esc(csT(D.orient))+'<br><b>'+t('Kommt vor in:')+'</b> '+esc(csT(D.vor))+'</p>';b.scrollTop=0}
// Schließen läuft immer über den Verlauf (wie die Zurück-Geste), damit kein leerer Eintrag übrig bleibt; doppelter Tipp geht nicht zweimal zurück
function csZu(){const C=CSD;if(!C||C.zu)return;let st=null;try{st=history.state}catch(_){}if(!st||!st.cs)return csWeg();C.zu=true;history.back();setTimeout(()=>{if(CSD===C)csWeg()},600)}
function csWeg(){const C=CSD;if(!C)return;CSD=null;C.o.remove();document.documentElement.classList.remove('fbo-on');if(!document.contains(C.von))return;
 const hin=()=>window.scrollTo(0,C.y);hin();C.von.focus({preventScroll:true});requestAnimationFrame(hin)} // rAF: der Browser stellt nach „Zurück“ selbst eine Position her
addEventListener('popstate',e=>{if(CSD&&!(e.state&&e.state.cs))csWeg()});
document.addEventListener('keydown',e=>{if(!CSD)return;if(e.key==='Escape')csZu();else if(e.key==='Tab'){const B=[...CSD.o.querySelectorAll('button')],a=document.activeElement,z=e.shiftKey?B[0]:B[B.length-1]; // Fokus bleibt in der Ansicht
  if(a===z||!CSD.o.contains(a)){e.preventDefault();(e.shiftKey?B[B.length-1]:B[0]).focus()}}});

// ---- Poster als PNG: 1440 px breit, doppelt so scharf, immer hell (Farben fest, weil das Bild auch im Dunkelmodus hell ist)
const CSH={bg:'#EAF1FF',karte:'#FFFFFF',rand:'#C9D7F5',text:'#0B1B3A',mut:'#44557A',acc:'#1E5EFF',dunkel:'#1238C9',dash:'#7A8AA8',ueber:'#F5A55C'},CSLOG={};
function csMal(g,k,x,y){const G=csGeo(k,'c'),zug=(a,c,w,d)=>{g.beginPath();a.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=c;g.lineWidth=w;g.setLineDash(d||[]);g.stroke()};
 g.save();g.translate(x,y);g.lineJoin='round';const l2=l=>[[l[0],l[1]],[l[2],l[3]]];if(G.ueber)zug(l2(G.ueber),CSH.ueber,3);G.dash.forEach(l=>zug(l2(l),CSH.dash,1.2,[4,4]));zug(G.L,CSH.text,G.M.s);
 g.fillStyle=CSH.acc;g.textAlign='center';g.font='700 '+G.M.f+'px "DM Sans",system-ui,sans-serif';G.lab.forEach((l,i)=>{g.beginPath();g.arc(l.x,G.H[i+1][1],2.8,0,7);g.fill();g.fillText(l.t,l.x,l.y)});g.restore()}
async function csPng(){const F='px "DM Sans",system-ui,sans-serif',BG='px "Bricolage Grotesque",system-ui,sans-serif';
 try{await Promise.all(['400 14'+F,'700 14'+F,'800 20'+BG].map(f=>document.fonts.load(f)))}catch(_){}
 const cv=document.createElement('canvas');let g=cv.getContext('2d');
 const um=(s,f,w)=>{g.font=f;const out=[];let z='';s.split(' ').forEach(x=>{const n=z?z+' '+x:x;if(z&&g.measureText(n).width>w){out.push(z);z=x}else z=n});out.push(z);return out}; // Zeilen umbrechen
 const W=1440,R=48,KB=324,IN=290,rf='400 13.5'+F,vf='400 12.5'+F,nf='800 20'+BG;
 const K=Object.fromEntries(CSK.map(k=>{const D=CSL[k],n=um(csName(k),nf,IN),r=D.regeln.map(x=>um(csT(x),rf,IN-18)),v=um(t('Kommt vor in:')+' '+csT(D.vor),vf,IN);
  return[k,{n,r,v,h:14+n.length*22+6+21+6+140+6+r.reduce((s,z)=>s+z.length*19+4,0)+10+v.length*17+14}]}));
 const KH=Math.max(...CSK.map(k=>K[k].h)),H=40+44+18+CSG.length*(23+10+KH+18)+19+32,q=2;
 cv.width=W*q;cv.height=H*q;g=cv.getContext('2d');g.scale(q,q);g.fillStyle=CSH.bg;g.fillRect(0,0,W,H);g.textBaseline='alphabetic';
 const tx1=(s,x,y,f,c,al)=>{g.font=f;g.fillStyle=c;g.textAlign=al||'left';g.fillText(s,x,y)};
 tx1(t('Elliott-Wellen Cheat Sheet'),R,76,'800 44'+BG,CSH.text);tx1('Wave Checker',W-R,76,'800 22'+BG,CSH.acc,'right');
 let y=102;CSG.forEach(([gn,ks])=>{tx1(t(gn),R,y+17,'700 18'+F,CSH.text);y+=33;
  ks.forEach((k,i)=>{const x=R+i*(KB+16),C=K[k];g.beginPath();if(g.roundRect)g.roundRect(x+.5,y+.5,KB-1,KH-1,18);else g.rect(x+.5,y+.5,KB-1,KH-1);g.fillStyle=CSH.karte;g.fill();g.strokeStyle=CSH.rand;g.lineWidth=1;g.setLineDash([]);g.stroke();
   const xi=x+17;let z=y+14;C.n.forEach(s=>{z+=22;tx1(s,xi,z-5,nf,CSH.text)});z+=6;tx1(csT(CSL[k].bau),xi,z+15,'700 14'+F,CSH.dunkel);z+=27;csMal(g,k,xi,z);z+=146;
   C.r.forEach(Z=>{g.fillStyle=CSH.text;g.beginPath();g.arc(xi+7,z+9.5,2.2,0,7);g.fill();Z.forEach(s=>{tx1(s,xi+18,z+14,rf,CSH.text);z+=19});z+=4});
   z=y+KH-14-C.v.length*17;C.v.forEach(s=>{tx1(s,xi,z+13,vf,CSH.mut);z+=17})});y+=KH+18});
 tx1(t(CSFUSS),R,y+14,'400 14'+F,CSH.mut);tx1(location.host,W-R,y+14,'400 14'+F,CSH.mut,'right');
 return new Promise((ok,nein)=>cv.toBlob(b=>b?ok(b):nein(new Error('png')),'image/png'))}
let CSP=null; // fertiges Bild (Sprache wechselt nur mit Neuladen)
const CSJOB={name:'elliott-wellen-cheat-sheet.png',text:()=>'',log:CSLOG,png:()=>CSP||(CSP=csPng().catch(e=>{CSP=null;throw e}))};
async function csBild(){if(!CSP)toast('Bild wird erstellt …');if(ocSys())return tbShare(CSJOB);if(await tbSave(CSJOB))toast('Bild gespeichert')}
