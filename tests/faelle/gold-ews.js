// Nachbau eines Gold-Charts im Stil von ElliottWaveSpot (20.12.2026, Lenny: „Gold, ElliottWaveSpot: die 5-teilige Bewegung in Welle 3 wurde nicht gefunden,
// nachgezeichnet schon“). Das Original-Bild liegt nicht im Projekt; dieser Nachbau hat dieselben Störungen: viele dünne Kerzen, Wellen-Labels zweier Größen
// direkt an den Wendepunkten (auch die Teilwellen i–v in Welle 3), ein großes blasses Wasserzeichen quer über den Kursen, Kanal- und Preislinien mit Text,
// Legende oben. Wird im Browser ausgeführt (page.evaluate), liefert {url, piv (Hauptwendepunkte), sub (Teilwendepunkte von Welle 3), W, H}.
// Optional o.clean = true: derselbe Chart ohne Labels, Linien und Texte (Vergleich).
module.exports = String.raw`(o)=>{o=o||{};let sd=o.seed||7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();
 const W0=1400,H0=800,PL=20,PT=70,PR=1300,PB=740;
 // Wendepunkte: Start, 1, 2, 3 (mit i–v), 4, 5; Preise wie Gold (USD)
 const M=[1810,1905,1858,2075,2010,2135],S3=o.s3||[1858,1925,1895,2010,1972,2075]; // Welle 3 innen: i, ii, iii, iv, v
 const leg=[];const add=(a,b,n)=>leg.push({a,b,n:Math.round(n*(o.k||2.2))});
 // Welle 1 und 2 grob, Welle 3 aus fünf Teilwellen, Welle 4 und 5 grob (je Teilwelle 7–12 Kerzen)
 add(M[0],1860,9);add(1860,1838,6);add(1838,M[1],9);add(M[1],1872,6);add(1872,1889,5);add(1889,M[2],6);
 for(let i=1;i<S3.length;i++)add(S3[i-1],S3[i],i%2?Math.round(rr(10,13)):Math.round(rr(7,9)));
 add(M[3],2032,6);add(2032,2052,5);add(2052,M[4],6);add(M[4],2070,7);add(2070,2050,5);add(2050,M[5],9);
 const cand=[],sub=[];let last=M[0]+12;for(let i=0;i<10;i++){const c=M[0]+rr(8,30),op=last;cand.push({o:op,c,h:Math.max(op,c)+3,l:Math.max(M[0]+2,Math.min(op,c)-4)});last=c}cand.push({o:last,c:M[0]+4,h:last+2,l:M[0]});last=M[0]+4;const piv=[cand.length-1];
 leg.forEach((L,k)=>{const lo=Math.min(L.a,L.b),hi=Math.max(L.a,L.b),rg=hi-lo;
  for(let i=1;i<=L.n;i++){const c=i===L.n?L.b:Math.max(lo+rg*.04,Math.min(hi-rg*.04,L.a+(L.b-L.a)*i/L.n+(rnd()-.5)*rg*(o.nz||.16))),op=last;
   let h=Math.max(op,c)+rnd()*rg*.05,l=Math.min(op,c)-rnd()*rg*.05;h=Math.min(h,hi);l=Math.max(l,lo);if(i===L.n){if(L.b>L.a)h=L.b;else l=L.b}
   cand.push({o:op,c,h,l});last=c}
  const e=cand.length-1;if(M.includes(L.b)&&!(k>=6&&k<=10&&L.b!==M[3]))piv.push(e);if(k>=6&&k<=10)sub.push(e)});
 for(let i=0;i<8;i++){const c=M[5]-rr(5,30),op=last;cand.push({o:op,c,h:Math.min(M[5]-1,Math.max(op,c)+3),l:Math.min(op,c)-4});last=c}
 const all=cand.flatMap(k=>[k.h,k.l]),lo=Math.min(...all)-25,hi=Math.max(...all)+25,N=cand.length,sp=(PR-PL-30)/N,bw=Math.max(3,Math.round(sp*.6)|1);
 const yOf=p=>PT+(hi-p)/(hi-lo)*(PB-PT),xOf=i=>Math.round(PL+15+(i+.5)*sp);
 const cv=document.createElement('canvas');cv.width=W0;cv.height=H0;const g=cv.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,W0,H0);
 g.strokeStyle='#f0f3fa';for(let y=PT+20;y<PB;y+=60){g.beginPath();g.moveTo(PL,y+.5);g.lineTo(PR,y+.5);g.stroke()}
 g.fillStyle='#131722';g.font='12px sans-serif';for(let y=PT+20;y<PB;y+=60)g.fillText((hi-(y-PT)/(PB-PT)*(hi-lo)).toFixed(0),PR+14,y+4);
 for(let xx=PL+80;xx<PR;xx+=140)g.fillText(['Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt'][Math.floor(xx/140)%9],xx,PB+24);
 g.strokeStyle='#b2b5be';g.strokeRect(PR+.5,PT-20,0,PB-PT+20);
 if(!o.clean){g.font='bold 15px sans-serif';g.fillStyle='#131722';g.fillText('Gold Spot / U.S. Dollar · 4h · OANDA',PL+8,30);g.font='13px sans-serif';g.fillStyle='#089981';g.fillText('O 2 131,40  H 2 138,12  L 2 128,90  C 2 133,55',PL+300,30);
  g.save();g.globalAlpha=.10;g.fillStyle='#1E3A8A';g.font='bold 96px sans-serif';g.textAlign='center';g.fillText('ElliottWaveSpot',(PL+PR)/2,(PT+PB)/2+30);g.restore()} // Wasserzeichen
 cand.forEach((k,i)=>{const X=xOf(i),up=k.c>=k.o;g.fillStyle=up?'#26a69a':'#ef5350';g.fillRect(X,Math.round(yOf(k.h)),1,Math.round(yOf(k.l))-Math.round(yOf(k.h))+1);
  const yt=Math.round(yOf(Math.max(k.o,k.c))),yb=Math.round(yOf(Math.min(k.o,k.c)));g.fillRect(X-(bw-1)/2,yt,bw,Math.max(1,yb-yt))});
 const P=i=>({x:xOf(i),y:yOf(cand[i].h)}),Q=i=>({x:xOf(i),y:yOf(cand[i].l)});
 if(!o.clean){
  // Kanal (blau) durch 2 und 4, Parallele durch 3; Preislinien mit Text
  g.strokeStyle='#2962FF';g.lineWidth=1.5;const a=Q(piv[2]),b=Q(piv[4]),sl=(b.y-a.y)/(b.x-a.x),c=P(piv[3]);
  g.beginPath();g.moveTo(a.x-80,a.y-80*sl);g.lineTo(PR,a.y+sl*(PR-a.x));g.stroke();g.beginPath();g.moveTo(c.x-200,c.y-200*sl);g.lineTo(PR,c.y+sl*(PR-c.x));g.stroke();
  g.strokeStyle='#ef5350';g.setLineDash([6,4]);const yi=Math.round(yOf(M[4]))+.5;g.beginPath();g.moveTo(xOf(piv[4]),yi);g.lineTo(PR,yi);g.stroke();g.setLineDash([]);
  g.fillStyle='#ef5350';g.font='12px sans-serif';g.fillText('Invalidation 2 010',PR-120,yi-6);
  // Labels: Hauptwellen (rot, Klammern, größer) und Teilwellen in Welle 3 (blau, i–v), direkt an den Wendepunkten
  const lab=(t,i,up,col,fs)=>{g.font='bold '+fs+'px sans-serif';g.fillStyle=col;g.textAlign='center';const q=up?P(i):Q(i);g.fillText(t,q.x,up?q.y-(o.tight?1:7):q.y+fs+(o.tight?-2:4));g.textAlign='left'};
  ['(1)','(2)','(3)','(4)','(5)'].forEach((t,k)=>lab(t,piv[k+1],k%2===0,'#d32f2f',17));
  ['i','ii','iii','iv','v'].forEach((t,k)=>{if(k<4)lab(t,sub[k],k%2===0,o.lc?(k%2?'#ef5350':'#26a69a'):'#1565C0',o.fs||14)});
  g.fillStyle='#1565C0';g.font='12px sans-serif';g.fillText('Welle (3) = 1,618 × (1)',xOf(sub[2])+14,yOf(S3[3])+30)}
 return {url:cv.toDataURL('image/png'),W:W0,H:H0,piv:piv.map((i,k)=>({x:xOf(i),hl:k%2?'h':'l'})).map((q,k)=>({...q,hl:k===0?'l':k%2?'h':'l'})),sub:[piv[2]].concat(sub).map((i,k)=>({x:xOf(i),hl:k%2?'h':'l'}))}}`;
