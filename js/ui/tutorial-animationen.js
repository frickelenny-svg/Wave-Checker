/* Tutorial-Animationen „Blaue Bühne“ (Entwurf 27.12.2026, Fibo). Keine Videos: alles wird live gezeichnet (Canvas), deshalb klein, scharf und zweisprachig.
   Nutzung: TA.play(canvas, 'count', 'de') → {stop, restart}. Einzelbild: TA.draw(ctx, key, sekunde, lang) auf einer Bühne von 640 × 420.
   Bildsprache: eine dicke weiße Linie auf Blau und EIN gelber Punkt mit W-Gesicht (Mund = W wie Wave), der springt, tippt und zeichnet.
   Stimmung: '' normal, 'ok' lacht (nach „Regelkonform“), 'bad' Mund umgedreht (Fehlversuch). Größe: Radius 13 wie der frühere Punkt. */
const TA=(()=>{
const W=640,H=420,BLUE='#1E5EFF',DEEP='#1238C9',PALE='#8FB0FF',INK='#0B1B3A',SUN='#FFD24A',GREEN='#0E8A5F',RED='#B3261E',WH='#FFFFFF';
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ez=x=>{x=cl(x);return x*x*(3-2*x)},sg=(t,a,b)=>ez((t-a)/(b-a)),mx=(a,b,p)=>a+(b-a)*p,
 pop=(t,a)=>{const p=cl((t-a)/.35);return p<=0?0:1+Math.sin(p*Math.PI)*.28-(1-p)*(1-p)};
let g,LG='de';const T=(d,e)=>LG==='en'?e:d;
const F=(s,w=700)=>g.font=w===800?`800 ${s}px "Bricolage Grotesque",system-ui,sans-serif`:`${w} ${s}px "DM Sans",system-ui,sans-serif`;
const P={ // Punkte x,Preis; Längen gegen das Regelwerk geprüft
 imp:[[0,0],[14,22],[24,10],[55,65],[68,44],[96,88]],bad:[[0,0],[17,30],[29,12],[54,62],[73,24],[97,72]],
 fe:[[0,72],[30,34],[60,84],[96,14]],zig:[[0,90],[34,45],[58,70],[96,25]],trk:[[0,92],[20,20],[42,78],[62,32],[80,68],[96,42]]};
const map=(p,r=[60,90,520,230])=>{const a=p.map(q=>q[1]),lo=Math.min(...a),hi=Math.max(...a);return p.map(([x,y])=>[r[0]+x/100*r[2],r[1]+(hi-y)/(hi-lo)*r[3]])};
const rr=(x,y,w,h,r,c)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(c){g.fillStyle=c;g.fill()}};
// Linie bis zum Anteil p zeichnen, gibt die Spitze zurück
function line(q,p=1,c=WH,w=9){let L=0,ls=[];for(let i=1;i<q.length;i++){const d=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);ls.push(d);L+=d}
 let left=L*cl(p),e=q[0];g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(...q[0]);
 for(let i=1;i<q.length&&left>0;i++){const k=Math.min(1,left/ls[i-1]);e=[mx(q[i-1][0],q[i][0],k),mx(q[i-1][1],q[i][1],k)];g.lineTo(...e);left-=ls[i-1]}
 if(p>0)g.stroke();return e}
let MOOD='',TT=0;
const dot=(x,y,r=13,a=1,m=MOOD)=>{if(a<=0||r<=0)return;g.globalAlpha=a;g.fillStyle=DEEP+'55';g.beginPath();g.ellipse(x,y+r+5,r*.8,3.5,0,0,7);g.fill();g.fillStyle=SUN;g.beginPath();g.arc(x,y,r,0,7);g.fill();face(x,y,r,m);g.globalAlpha=1};
// Gesicht: Augen und W-Mund, kräftig genug für rund 14 px am Handy
function face(x,y,r,m){g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=g.strokeStyle=INK;g.lineCap=g.lineJoin='round';const bl=(TT%3.1)<.12?.2:1;
 for(const s of[-1,1]){g.beginPath();if(m==='ok'){g.lineWidth=.15;g.moveTo(s*.38-.17,-.13);g.lineTo(s*.38,-.32);g.lineTo(s*.38+.17,-.13);g.stroke()}else{g.ellipse(s*.38,-.22,.14,.21*bl,0,0,7);g.fill()}}
 const w=m==='ok'?.54:.44,h=m==='ok'?.17:.13,q=m==='bad'?-1:1,c=.36;g.lineWidth=.17;g.beginPath();[[-w,-h],[-w/2,h],[0,-h*.35],[w/2,h],[w,-h]].forEach((p,i)=>i?g.lineTo(p[0],c+p[1]*q):g.moveTo(p[0],c+p[1]*q));g.stroke();g.restore()}
const ring=(x,y,t,t0,c=SUN)=>{const p=(t-t0)/.5;if(p<=0||p>=1)return;g.globalAlpha=1-p;g.strokeStyle=c;g.lineWidth=5*(1-p)+1;g.beginPath();g.arc(x,y,14+p*34,0,7);g.stroke();g.globalAlpha=1};
// der gelbe Punkt springt durch Stationen [[Zeit, x, y], …]; Sprung dauert höchstens .45 s
function hop(t,S,al=1){let i=0;while(i<S.length-1&&t>=S[i+1][0])i++;const a=S[i],b=S[i+1];let x=a[1],y=a[2],sq=1;
 if(b){const d=Math.min(.45,b[0]-a[0]),p=cl((t-(b[0]-d))/d);if(p>0){const e=ez(p);x=mx(a[1],b[1],e);y=mx(a[2],b[2],e)-Math.sin(p*Math.PI)*Math.min(64,20+Math.hypot(b[1]-a[1],b[2]-a[2])*.3);sq=1+Math.sin(p*Math.PI)*.18}}
 S.slice(1).forEach(s=>ring(s[1],s[2],t,s[0]));dot(x,y,13*sq,al);return[x,y]}
const top=(q,i)=>i===0?false:q[i][1]<q[i-1][1];
function lab(q,i,tx,s,o={}){if(s<=0)return;const up=top(q,i),r=(o.r||18)*s,x=q[i][0],y=q[i][1]+(up?-1:1)*((o.r||18)+17);g.fillStyle=o.c||WH;g.beginPath();g.arc(x,y,r,0,7);g.fill();
 g.fillStyle=o.f||BLUE;F((o.r||18)*1.15*s);g.textAlign='center';g.textBaseline='middle';g.fillText(tx,x,y+1);g.textBaseline='alphabetic'}
function cap(t,L){let i=0;while(i<L.length-1&&t>=L[i+1][0])i++;const a=sg(t,L[i][0],L[i][0]+.25);g.globalAlpha=t<.25&&i===0?1:a;g.fillStyle=WH;F(27,800);g.textAlign='center';g.fillText(T(L[i][1],L[i][2]),W/2,46+(1-a)*(i?8:0));g.globalAlpha=1}
function pill(tx,x,y,s,c=WH,f=INK,fs=22){if(s<=0)return 0;F(fs);const w=g.measureText(tx).width+fs*1.8,h=fs*2;g.save();g.translate(x,y);g.scale(s,s);rr(-w/2,-h/2,w,h,h/2,c);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';g.fillText(tx,0,1);g.restore();return w}
const ok=(t,t0,tx)=>{const s=pop(t,t0);if(s>0){const w=pill(tx,W/2,376,s,GREEN,WH,23);dot(W/2+w/2+26,374-Math.abs(Math.sin((t-t0)*5))*12,13*s,1,'ok')}};
const btn=(tx,x,y,t,tap)=>{const d=tap&&t>tap&&t<tap+.18?.94:1;pill(tx,x,y,d,t>(tap||99)+.05?SUN:WH,INK,22)};
const chips=(A,t,t0,right,tap)=>A.map((tx,i)=>{const n=A.length,x=W/2+(i-(n-1)/2)*(n===3?190:150),s=pop(t,t0+i*.08);const hit=tap&&t>tap;pill(tx,x,372,s,hit&&i===right?GREEN:hit?'#4A7DFF':WH,hit&&i===right?WH:hit?'#DCE7FF':INK,18);return[x,372]});
const fade=(t,D)=>Math.min(1,sg(t,0,.01),1-sg(t,D-.35,D));
const OKT=()=>T('Regelkonform','Fits the rules');
const S={
count:{d:8,f(t){const q=map(P.imp);cap(t,[[0,'Tippe die Wendepunkte an','Tap the turning points'],[4.6,'Dann prüfen','Then check'],[5.7,'Fertig!','Done!']]);
 line(q);const st=[[0,q[0][0],q[0][1]]];for(let i=1;i<6;i++){st.push([.5+i*.7,...q[i]]);lab(q,i,''+i,pop(t,.5+i*.7))}
 st.push([5.2,W/2,376]);if(t<5.75)btn(T('Prüfen','Check'),W/2,376,t,5.2);else{line(q,(t-5.7)/.8,SUN,9);for(let i=1;i<6;i++)lab(q,i,''+i,1)}
 ok(t,5.75,OKT());if(t<5.9)hop(t,st,1-sg(t,5.6,5.8))}},
find:{d:8,f(t){const q=map(P.bad);cap(t,[[0,'Eine Welle bricht eine Regel','One wave breaks a rule'],[3.4,'Tippe sie an','Tap it'],[5,'Gefunden!','Found it!']]);
 line(q);const s=sg(t,4.6,5.1);if(s>0){g.fillStyle=SUN;const y=q[1][1];g.fillRect(q[1][0],y-2.5,(q[4][0]-q[1][0])*s,5)}
 const hit=t>4.5;if(hit)line([q[3],q[4]],1,SUN,11);[1,2,3,4,5].forEach(i=>lab(q,i,''+i,i===4&&hit?1+Math.sin(cl((t-4.5)/.4)*3.14)*.25:1,(i===4||i===1)&&hit?{c:SUN,f:INK}:{}));
 // Punkt sucht die Linie ab
 if(t<3.2){g.globalAlpha=0;const e=line(q,.02+.98*sg(t,.3,3.2),WH,1);g.globalAlpha=1;g.strokeStyle=SUN;g.lineWidth=5;g.beginPath();g.arc(e[0],e[1],24,0,7);g.stroke();dot(...e,10)}
 else{const m=[(q[3][0]+q[4][0])/2,(q[3][1]+q[4][1])/2];hop(t,[[3.2,...q[5]],[4.5,...m]],1-sg(t,5,5.3))}
 const p=pop(t,5.1);if(p>0)pill(T('Welle 4 überlappt Welle 1','Wave 4 overlaps wave 1'),W/2,384,p,WH,RED,21);if(p>0)dot(W/2+172,382-Math.abs(Math.sin((t-5.1)*5))*12,13*p,1,'ok')}},
recog:{d:8,f(t){const q=map(P.fe,[90,124,460,172]);cap(t,[[0,'Welches Muster ist das?','Which pattern is this?'],[4.1,'B über dem Start, C unter A','B above the start, C below A']]);
 const h=sg(t,4.1,4.8);if(h>0){g.setLineDash([10,9]);g.strokeStyle='#BFD2FF';g.lineWidth=3;[[0,q[0][1]],[1,q[1][1]]].forEach(([i,y])=>{g.beginPath();g.moveTo(q[i][0],y);g.lineTo(mx(q[i][0],560,h),y);g.stroke()});g.setLineDash([])}
 const e=line(q,cl((t-.2)/1.9));['A','B','C'].forEach((x,i)=>lab(q,i+1,x,pop(t,4.2+i*.15)));
 const c=chips(['Zigzag','Expanded Flat',T('Dreieck','Triangle')],t,2.2,1,3.7);if(t<2.2)dot(...e);else hop(t,[[2.2,...q[3]],[2.9,c[0][0],c[0][1]-38],[3.7,c[1][0],c[1][1]]],1-sg(t,4,4.2))}},
daily:{d:9,f(t){cap(t,[[0,'Jeden Tag ein neuer Chart','A new chart every day'],[2.2,'Du hast 3 Versuche','You have 3 tries'],[6.3,'Deine Serie wächst','Your streak grows']]);
 const fl=sg(t,1.2,1.9),x=150,y=88,w=340,h=226;rr(x+8,y+8,w,h,22,DEEP);rr(x,y,w,h,22,WH);const q=map(P.imp,[x+40,y+94,w-80,h-142]);
 line(q,1,BLUE,6);[1,2,3,4,5].forEach(i=>{const a=pop(t,4.6+i*.16);if(a>0)lab(q,i,''+i,a*.8,{r:14,c:BLUE,f:WH})});
 // erster Versuch daneben: Punkt springt zu früh ab
 rr(x,y,w,44,[22,22,0,0],SUN);g.fillStyle=INK;F(20,800);g.textAlign='center';g.fillText(T('HEUTE','TODAY'),x+w/2,y+30);
 if(fl<1){g.save();g.translate(x+w/2,y);g.scale(1,1-fl);rr(-w/2,0,w,h,22,'#DDE8FF');rr(-w/2,0,w,44,[22,22,0,0],PALE);g.fillStyle=INK;F(20,800);g.fillText(T('GESTERN','YESTERDAY'),0,30);g.restore()}
 for(let i=0;i<3;i++){const used=i===2&&t>3.6;g.globalAlpha=sg(t,2.1,2.4);g.lineWidth=4;g.strokeStyle=WH;g.fillStyle=WH;g.beginPath();g.arc(560+(used&&t<4?Math.sin(t*50)*3:0),140+i*44,13,0,7);used?g.stroke():g.fill();g.globalAlpha=1}
 MOOD=t>3.6&&t<4.4?'bad':'';if(t>2.4&&t<4.4)hop(t,[[2.4,x+w/2,y+h],[3.5,q[3][0]-34,q[3][1]+44]],1-sg(t,4.1,4.3));const z=pop(t,3.6)*(1-sg(t,4.2,4.4));if(z>0)pill(T('Noch nicht','Not yet'),W/2,372,z,WH,RED,21);
 if(t>4.4&&t<6)hop(t,[[4.4,...q[0]],...[1,2,3,4,5].map(i=>[4.55+i*.17,...q[i]])],1-sg(t,5.7,5.9));
 MOOD='';const n=pop(t,6.3);if(n>0)dot(W/2+136,370-Math.abs(Math.sin((t-6.3)*5))*12,13*n,1,'ok');if(n>0)pill(T('Serie: ','Streak: ')+(t>6.9?5:4)+T(' Tage',' days'),W/2,372,n*(1+.12*Math.sin(cl((t-6.9)/.35)*3.14)),t>6.9?SUN:WH,INK,24)}},
sub:{d:8.5,f(t){cap(t,[[0,'Jede Welle hat ein Innenleben','Every wave has waves inside'],[2.4,'Hier Welle 3','Here is wave 3'],[4.3,'Zähl sie Welle für Welle','Count them one by one']]);
 const z=sg(t,2.2,3.4),q0=map(P.imp,[60,112,520,205]),A=q0[2],B=q0[3],k=mx(1,1.6,z),cx=mx(W/2,(A[0]+B[0])/2,z),cy=mx(222,(A[1]+B[1])/2,z),tr=p=>[(p[0]-cx)*k+W/2,(p[1]-cy)*k+222],q=q0.map(tr);
 g.save();g.beginPath();g.rect(0,62,W,H-62);g.clip();if(z>0){g.globalAlpha=z*.22;g.fillStyle=WH;g.fillRect(q[2][0],62,q[3][0]-q[2][0],280);g.globalAlpha=1}
 g.globalAlpha=1-z*.55;line(q);g.globalAlpha=1;const o=sg(t,3.4,4.2),I=[[0,0],[.18,.28],[.3,.12],[.64,.76],[.77,.55],[1,1]];const s=I.map(([u,v])=>{const m=o;return[mx(q[2][0],q[3][0],u),mx(mx(q[2][1],q[3][1],u),mx(q[2][1],q[3][1],v),m)]});
 if(z>0){line([q[2],q[3]],1,z>.5?'#7FA3FF':WH,9);line(s,1,WH,8)}
 if(t<3)[1,2,3,4,5].forEach(i=>lab(q,i,''+i,1-sg(t,2.2,2.6)));if(z>=1){lab(q,2,'2',pop(t,3.4));lab(q,3,'3',pop(t,3.4))}
 g.restore();if(t>4.3){const L=['i','ii','iii','iv','v'];const st=[[4.3,...s[0]]];for(let i=1;i<6;i++){st.push([4.3+i*.55,...s[i]]);if(i<5)lab(s,i,L[i-1],pop(t,4.3+i*.55),{r:15,c:'#DDE8FF',f:INK})}
  if(pop(t,7.05)>0){g.fillStyle='#DDE8FF';g.beginPath();const px=s[5][0]+38,py=s[5][1]+4;g.arc(px,py,15*pop(t,7.05),0,7);g.fill();g.fillStyle=INK;F(17);g.textAlign='center';g.fillText('v',px,py+6)}
  hop(t,st,1-sg(t,7.5,7.8))}}},
blitz:{d:8,f(t){cap(t,[[0,'Kurz hinschauen …','Take a quick look …'],[1.7,'… und sofort antippen','… and tap right away'],[4,'Nochmal!','Again!'],[5.2,'So trainierst du dein Auge','This trains your eye']]);
 [[0,P.trk,[T('Dreieck','Triangle'),T('Impuls','Impulse'),'Zigzag'],0],[4,P.zig,['Flat',T('Impuls','Impulse'),'Zigzag'],2]].forEach(([a,p,A,r],n)=>{const u=t-a;if(u<0||u>=4)return;const q=map(p,[110,92,420,200]),sh=sg(u,1.25,1.5);
  if(u<1.6){line(q,cl(u/.35+.02));rr(110,330,420,12,6,DEEP);if(u<1.4)rr(110,330,420*(1-cl(u/1.35)),12,6,SUN)}
  if(sh>0&&u<3.9){const h=125*sh;rr(90,74,460,h,[18,18,0,0],DEEP);rr(90,324-h,460,h,[0,0,18,18],DEEP);if(sh>=1){g.fillStyle=u>2.5?WH:PALE;F(u>2.5?60:84,800);g.textAlign='center';g.fillText(u>2.5?'×'+(n+2):'?',W/2,u>2.5?220:228)}}
  if(u>1.5){const c=chips(A,u,1.5,r,2.4);hop(u,[[1.5,W/2,330],[2.4,...c[r]]],1-sg(u,2.7,2.9))}})}},
progn:{d:8,f(t){const q=map(P.imp,[50,108,540,213]),X=q[3][0]+27;cap(t,[[0,'Hier bricht der Chart ab','The chart stops here'],[2.2,'Plane die fehlenden Wellen','Plan the missing waves'],[5.6,'Passt zu den Regeln?','Does it fit the rules?']]);
 const z=sg(t,1.4,2);g.globalAlpha=.2*z;g.fillStyle=WH;g.fillRect(X,74,W-X-22,262);g.globalAlpha=z;g.setLineDash([9,9]);g.strokeStyle=WH;g.lineWidth=3;g.beginPath();g.moveTo(X,74);g.lineTo(X,336);g.stroke();g.setLineDash([]);g.globalAlpha=1;
 const e=line(q.slice(0,4),cl((t-.1)/1.3));[1,2,3].forEach(i=>lab(q,i,''+i,pop(t,.35+i*.38)));
 const a=sg(t,2.75,3.2),b=sg(t,4.05,4.5);g.setLineDash([3,16]);if(a>0)line([q[3],q[4]],a,SUN,8);if(b>0)line([q[4],q[5]],b,SUN,8);g.setLineDash([]);if(t>5.9){line(q.slice(3),cl((t-5.9)/.6),WH,9)}
 lab(q,4,'4',pop(t,3.2),{c:SUN,f:INK});lab(q,5,'5',pop(t,4.5),{c:SUN,f:INK});if(t<1.5)dot(...e);else hop(t,[[1.5,...q[3]],[3.2,...q[4]],[4.5,...q[5]]],1-sg(t,5.7,6));ok(t,6.4,OKT())}},
quiz:{d:7.5,f(t){cap(t,[[0,'Welche darf nie die kürzeste sein?','Which may never be the shortest?'],[4,'Welle 3!','Wave 3!']]);const h=[92,210,150],n=['1','3','5'];
 g.fillStyle=PALE;rr(110,322,420,6,3,PALE);const X=[185,320,455];X.forEach((x,i)=>{const s=sg(t,.3+i*.25,.9+i*.25),hit=t>3.6,y=322-h[i]*s;
  g.strokeStyle=hit?(i===1?SUN:PALE):WH;g.lineWidth=16;g.lineCap='round';if(s>0){g.beginPath();g.moveTo(x-26,314);g.lineTo(x+26,y+8);g.stroke()}
  const p=pop(t,.9+i*.25);if(p>0){g.fillStyle=hit&&i===1?GREEN:WH;g.beginPath();g.arc(x,364,25*p,0,7);g.fill();g.fillStyle=hit&&i===1?WH:INK;F(25*p,800);g.textAlign='center';g.fillText(n[i],x,373)}});
 hop(t,[[0,60,364],[1.9,X[0],364-44],[2.7,X[2],364-44],[3.6,X[1],364]],sg(t,1.2,1.4)*(1-sg(t,4,4.2)));const p=pop(t,4.6);if(p>0){pill(T('Von 1, 3 und 5','Out of 1, 3 and 5'),W/2-150,105,p,WH,INK,19)}}},
own:{d:9,f(t){cap(t,[[0,'Lade deinen Chart hoch','Upload your own chart'],[1.7,'Setz deine Zählung','Place your count'],[4.9,'Die App prüft die Regeln','The app checks the rules'],[6.9,'Ergebnis teilen','Share the result']]);
 const u=sg(t,.2,1),out=sg(t,7.2,8.4),x=mx(120,120,1),y=mx(440,82,u)-out*18,w=400,h=250;g.save();g.translate(W/2,y+h/2);g.rotate((1-u)*.12-out*.05);g.scale(1-out*.1,1-out*.1);g.translate(-W/2,-(y+h/2));
 rr(x+8,y+8,w,h,16,DEEP);rr(x,y,w,h,16,WH);const q=map(P.imp,[x+34,y+54,w-68,h-104]);
 // Kerzen als Bildinhalt
 for(let i=0;i<44;i++){const f=i/43*96;let j=1;while(P.imp[j][0]<f)j++;const a=P.imp[j-1],b=P.imp[j],v=mx(a[1],b[1],(f-a[0])/(b[0]-a[0])),X=q[0][0]+f/100*(w-68),Y=y+54+(88-v)/88*(h-104),up=b[1]>a[1],k=9+((i*37)%11);g.fillStyle=up?'#9DB8FF':'#C3CBDC';g.fillRect(X-2.6,Y-k/2,5.2,k);g.fillRect(X-.8,Y-k/2-4,1.6,k+8)}
 for(let i=1;i<6;i++)lab(q,i,''+i,pop(t,1.7+i*.5),{r:14,c:BLUE,f:WH});
 const sc=(t-4.9)/1.2;if(sc>0&&sc<1){const X=x+w*ez(sc);g.fillStyle=SUN;g.fillRect(X-3,y,6,h);g.globalAlpha=.18;g.fillRect(x,y,X-x,h);g.globalAlpha=1}
 g.restore();if(t>1.2)hop(t,[[1.2,q[0][0],q[0][1]],...[1,2,3,4,5].map(i=>[1.7+i*.5,...q[i]])],1-sg(t,4.6,4.8));
 ok(t,6.2,T('Keine Regel verletzt','No rule broken'));const p=sg(t,7.2,8);if(p>0){g.save();g.translate(556,300-p*70);g.globalAlpha=p;g.fillStyle=SUN;g.beginPath();g.arc(0,0,32,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=5;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(0,13);g.lineTo(0,-13);g.moveTo(-10,-4);g.lineTo(0,-14);g.lineTo(10,-4);g.stroke();g.restore();g.globalAlpha=1}}}};
function draw(ctx,key,t,lang='de'){g=ctx;LG=lang;MOOD='';TT=t;const s=S[key];g.save();g.fillStyle=BLUE;g.fillRect(0,0,W,H);const sh=g.globalAlpha;s.f(Math.min(t,s.d));const a=1-Math.min(1,sg(t,s.d-.3,s.d)*-1+1);if(a>0){g.globalAlpha=a;g.fillStyle=BLUE;g.fillRect(0,0,W,H)}g.restore();g.globalAlpha=1}
// ruhiges Bild (reduzierte Bewegung, Vorschau): kurz vor dem Ende
const still=k=>S[k].d-.7;
function play(cv,key,lang='de'){const x=cv.getContext('2d'),mq=matchMedia('(prefers-reduced-motion: reduce)');let t0=performance.now(),id=0,vis=true,off=false,last=0;
 const fit=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*d));if(cv.width!==w){cv.width=w;cv.height=Math.round(w*H/W)}x.setTransform(cv.width/W,0,0,cv.width/W,0,0)};
 const run=n=>{id=0;if(off)return;fit();if(mq.matches)return draw(x,key,still(key),lang);if(!vis)return;last=((n-t0)/1000)%S[key].d;draw(x,key,Math.max(0,last),lang);id=requestAnimationFrame(run)};
 const go=()=>{if(!id)id=requestAnimationFrame(run)};const io=new IntersectionObserver(e=>{const v=e[0].isIntersecting;if(v&&!vis)t0=performance.now()-last*1000;vis=v;if(v)go()});io.observe(cv);mq.addEventListener('change',go);addEventListener('resize',go);go();
 return{stop(){off=true;cancelAnimationFrame(id);io.disconnect()},restart(){t0=performance.now();go()}}}
return{W,H,keys:Object.keys(S),dur:k=>S[k].d,draw,play,still}})();
