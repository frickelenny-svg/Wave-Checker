/* js/modi/prognose-pruefen.js – Prüfung der Planung in „Wie geht es weiter?“ (Leicht und Schwer), aus progn herausgelöst am 09.12.2026 (Lenny)
   für den EW-Marathon: Browser (progn) und Edge Function (supabase/functions/marathon) prüfen mit denselben Funktionen.
   pgTruth = sichtbare Zählung (Leicht), pgPruefer(get) = Prüffunktionen zu CNT und R aus get(), pgSegs/pgMainP = geplante Wellen, pgLeichtOk = ganze Planung prüfen. */
// Zählung des sichtbaren Teils: lab = Beschriftung der Ebene 1, t/p = Hauptpunkte, vk = Unterteilung je Welle, wp[w] = Punkte der Welle w
// (Start, Teilpunkte, Ende), sub = Beschriftung der Ebenen 2 und 3.
function pgTruth(P,R,cut0){const c0=R.mp[cut0];const L1=R.mp.slice(0,cut0+1),wp={};for(let w=1;w<=cut0;w++)wp[w]=[R.pr[L1[w-1]]].concat(R.piv.filter(q=>q.lev===2&&q.w1===w).sort((a,b)=>a.t-b.t).map(q=>q.p));
  return{lab:P.labels,key0:P.key,t:L1,p:L1.map(i=>R.pr[i]),vk:R.tree.kids?R.tree.kids.slice(0,cut0).map(x=>PGKOF[x.key]):[],cut:cut0,wp,
   sub:R.piv.filter(q=>q.lev>1&&q.t<=c0).map(q=>({lev:q.lev,t:q.t,p:q.p,l:pgTxt(q.lev,q.l),g:q.g,t0:q.t0}))}};
// Muster mit derselben Beschriftung, fehlende Hauptwellen (1 = erste Welle)
const pgFam=CNT=>Object.keys(PAT).filter(k=>PAT[k].labels.join()===CNT.lab.join()).map(k=>PAT[k]);
const pgWaves=CNT=>{const o=[];for(let k=CNT.cut+1;k<CNT.lab.length;k++)o.push(k);return o};
// Geplante Wellen: ch = Zählweise je Welle, pts = alle gesetzten Punkte der Reihe nach; mainP = Hauptpunkte (gezählt + fertig geplante Wellen)
const pgSegs=(CNT,ch,pts)=>{let o=0;return pgWaves(CNT).filter(k=>ch[k]).map(k=>{const kind=ch[k],n=PGK[kind].l.length,g={k,kind,n,pts:pts.slice(o,o+n)};o+=n;return g})};
const pgMainP=(CNT,gs)=>CNT.p.concat(gs.filter(g=>g.pts.length===g.n).map(g=>g.pts[g.n-1].p));
// Prüffunktionen; get() liefert {CNT, R} (in progn ändert sich CNT in Schwer nach dem Zählen)
function pgPruefer(get){
 // Äußerster Punkt einer Welle in ihrer eigenen Richtung (Rohpreis). Gezählte Wellen: aus den Kerzen zwischen ihren Hauptpunkten.
 const extVis=w=>{const {CNT,R}=get();const a=CNT.t[w-1],b=CNT.t[w],d=Math.sign(CNT.p[w]-CNT.p[w-1]);let e=CNT.p[w];for(let i=a;i<=b;i++)e=d>0?Math.max(e,R.h[i]):Math.min(e,R.l[i]);return e};
 // Wellengebiet prüfen (PGTER) mit Kerzen bzw. gezeichneten Punkten; gibt die verletzten Regeln zurück
 const terFails=(Q,v,mp,gs,upTo)=>{const {CNT,R}=get();const s=Q.sign(mp);return(PGTER[Q.key]||[]).filter(([w,b,,must])=>{if(w>upTo)return false;
   let raw;const g=gs&&gs.find(x=>x.k===w);
   if(w<=CNT.cut)raw=extVis(w);else if(g){const ps=[mp[w-1]].concat(g.pts.map(q=>q.p)),d=Math.sign(mp[w]-mp[w-1]);raw=d>0?Math.max(...ps):Math.min(...ps)}else return false;
   const d=Math.sign(v[w]-v[w-1]);return !pgTerOk(d,s*(raw-mp[0]),v[b],must)}).map(x=>x[2])};
 // Passt eine Variante V des Musters zur Unterteilung der gezählten Wellen? (dreiteilige Wellen können A-B-C oder W-X-Y sein)
 const fitsK=(V,vk)=>vk.every((kd,i)=>V[i]&&V[i].some(d=>PGKOF[d]===kd||(kd==='ABC'&&PGKOF[d]==='WXY')||(kd==='WXY'&&PGKOF[d]==='ABC')));
 // Teilmuster einer Welle: Punkte ps (Start bis Ende) gegen die erlaubten Muster der Zählweise kind. ok = harte Regeln erfüllt.
 const reads=(list,kind,ps)=>list.filter(d=>PGKOF[d]===kind).map(d=>{const D=PAT[d],u=norm(D,ps),s=!(D.struct&&!D.struct(u));return{D,s,f:s?hardFails(D,u):[],w:s?warns(D,u):[]}});
 const subFail=(V,k,kind,ps)=>{ // null = passt; sonst Befund
  if(Math.sign(ps[1]-ps[0])!==Math.sign(ps[ps.length-1]-ps[0]))return{kind:'dir'}; // erste Subwelle läuft wie die Welle selbst
  const res=reads(V[k-1],kind,ps);if(res.some(x=>x.s&&!x.f.length))return null;
  const b=res.sort((a,c)=>(a.s?a.f.length:99)-(c.s?c.f.length:99))[0];return b?{kind:'sub',D:b.D,id:b.s?b.f[0]:null}:{kind:'unt'}};
 // Alternation (W4-3, nur Impuls): mögliche Muster von Welle 2 und Welle 4 nach den harten Regeln. Verstoß, wenn kein Paar verschieden ist.
 // Hinweis (Warnsignal), wenn ein verschiedenes Paar nur mit Warnsignal gelingt oder es zwei verschiedene Flat-Varianten sind.
 const altInfo=(Q,mp,gs)=>{const {CNT,R}=get();if(Q.key!=='imp')return{};const g4=gs.find(x=>x.k===4);if(!g4||!CNT.wp[2])return{};
  const r2=reads(PGSUB.imp[0][1],CNT.vk[1],CNT.wp[2]).filter(x=>x.s&&!x.f.length),r4=reads(PGSUB.imp[0][3],g4.kind,[mp[3]].concat(g4.pts.map(q=>q.p))).filter(x=>x.s&&!x.f.length);
  if(!r2.length||!r4.length)return{};
  const pairs=[];r2.forEach(a=>r4.forEach(b=>{if(a.D!==b.D)pairs.push([a,b])}));
  if(!pairs.length)return{viol:true,t2:r2.map(x=>x.D.title).join(' oder ')};
  const clean=pairs.filter(([a,b])=>!a.w.length&&!b.w.length);
  if(!clean.length){const [a,b]=pairs[0];return{note:'Alternation: Welle 2 ist ein '+a.D.title+'. Deine Welle 4 ist nur als '+b.D.title+' ein anderes Muster, und das nur mit Warnsignal ('+mt((b.w.length?b:a).D.rules[(b.w.length?b:a).w[0]].name)+').'}}
  if(clean.every(([a,b])=>isFl(a.D.key)&&isFl(b.D.key)))return{note:'Alternation: Welle 2 und Welle 4 sind zwei verschiedene Flat-Varianten ('+clean[0][0].D.title+', '+clean[0][1].D.title+'). Das ist erlaubt, aber nicht ganz sauber.'};
  return{}};
 // Planung gegen ein Muster Q prüfen: null = regelkonform, sonst der Befund der Variante, die am weitesten kommt.
 // Reihenfolge: 1) Unterteilung je Welle erlaubt, 2) Richtung und harte Regeln der Hauptwellen inkl. Wellengebiet, 3) jede Unterteilung, 4) Alternation.
 const evalQ=(Q,gs,mp)=>{const {CNT,R}=get();const v=norm(Q,mp);let best={st:0};
  for(const V of PGSUB[Q.key]){if(!fitsK(V,CNT.vk))continue;let r=null;
   const bad=gs.find(g=>!V[g.k-1].some(d=>PGKOF[d]===g.kind));
   if(bad)r={st:1,kind:'unt',g:bad};
   else if(Q.struct&&!Q.struct(v))r={st:2,kind:'struct'};
   else{const f=[...new Set(hardFails(Q,v).concat(terFails(Q,v,mp,gs,99)))];if(f.length)r={st:3,kind:'main',id:f[0]};
    else for(const g of gs){const x=subFail(V,g.k,g.kind,[mp[g.k-1]].concat(g.pts.map(q=>q.p)));if(x){r={st:4,...x,g};break}}}
   if(!r&&altInfo(Q,mp,gs).viol)r={st:5,kind:'alt',g:gs.find(g=>g.k===4),t2:altInfo(Q,mp,gs).t2};
   if(!r)return null;if(r.st>best.st)best=r}
  return best};
 return{extVis,terFails,fitsK,reads,subFail,altInfo,evalQ}}
// Ganze Leicht-Planung prüfen (EW-Marathon, Server und Browser): alle fehlenden Wellen mit Zählweise und allen Punkten, regelkonform zu einem Muster der Familie.
// Rückgabe {ok, full, key}: full = Planung vollständig, key = angenommenes Muster (das generierte, wenn es passt).
function pgLeichtOk(P,R,cut0,ch,pts){const CNT=pgTruth(P,R,cut0),X=pgPruefer(()=>({CNT,R}));pts=pts||[];
 // Punkte wie in der Oberfläche: Zahlen, zeitlich nach dem letzten gezählten Punkt und streng nacheinander
 if(pts.some((q,i)=>!q||!isFinite(q.p)||!isFinite(q.x)||q.x<=(i?pts[i-1].x:CNT.t[CNT.cut])))return{ok:false,full:false};
 const gs=pgSegs(CNT,ch||{},pts);
 const full=pgWaves(CNT).every(k=>gs.some(g=>g.k===k&&g.pts.length===g.n))&&gs.reduce((a,g)=>a+g.n,0)===pts.length;if(!full)return{ok:false,full};
 const mp=pgMainP(CNT,gs),ok=pgFam(CNT).filter(Q=>!X.evalQ(Q,gs,mp));return{ok:ok.length>0,full,key:ok.length?(ok.find(Q=>Q===P)||ok[0]).key:null}}
