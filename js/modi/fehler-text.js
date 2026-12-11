/* js/modi/fehler-text.js – „Fehler finden“ Schwer: Prüfung der Freitext-Antwort per Schlüsselwörtern (FFT), ohne Bezug auf den Rest der App.
   Begriffe: fehler-schluesselwoerter.json. tests/fehler-text.js führt den Block FFT-START … FFT-END direkt aus.
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- „Fehler finden“ Schwer (14.11.2026, Lenny): Freitext „Was ist falsch?“ per Schlüsselwörtern prüfen, ohne KI, alles hier im Code.
// Die Begriffe stehen in fehler-schluesselwoerter.json (Anleitung oben in der Datei). Der Test tests/fehler-text.js führt den Block
// zwischen FFT-START und FFT-END direkt aus, deshalb bleibt er ohne Bezug auf den Rest der App.
// FFT-START
const FFT=(()=>{
 // Umlaute (15.11.2026, Lenny): ä, ae und a gelten gleich (ebenso ö/oe/o, ü/ue/u). Antwort und Begriffe werden gleich vereinfacht.
 const st=s=>s.replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u');
 const FEST=new Set('unter ueber den dem das die der des als von vom zu ist hat in im ins an am auf aus mit nach vor bei bis nur wie so ein eine auch und the than not its was are has have and for'.split(' ').map(st)); // nur genau so
 // Englisch (08.12.2026, Lenny): Antworten werden in beiden Sprachen erkannt, egal welche Sprache eingestellt ist
 const NUM={eins:'1',zwei:'2',drei:'3',dri:'3',drie:'3',vier:'4',funf:'5',funv:'5',i:'1',ii:'2',iii:'3',iv:'4',v:'5',
  one:'1',two:'2',three:'3',four:'4',five:'5',first:'1',second:'2',third:'3',fourth:'4',fifth:'5',percent:'prozent',pct:'prozent'} /* römisch (Subwellen (i)–(v), seit 27.11.2026) */,ORD=/^(erst|zweit|dritt|viert|funft)(e|er|en|es|em)?$/,ORDN={erst:'1',zweit:'2',dritt:'3',viert:'4',funft:'5'};
 const NUMF=[['erste','1'],['zweite','2'],['dritte','3'],['vierte','4'],['fuenfte','5'],['fuenf','5'],['zweiten','2'],['dritten','3'],['vierten','4'],['fuenften','5']].map(([w,d])=>[st(w),d]);
 const SPLIT=new Set('und aber sondern oder doch jedoch waehrend weil denn obwohl deshalb daher also but however whereas while because although therefore and or'.split(' ').map(st)),STATT=new Set(['statt','anstatt','anstelle','instead']);
 const NEG=t=>/^(nicht|kein)/.test(t)||/^(nie|niemals|weder|ohne|fehlt|fehlen|fehlend|fehlende|hochstens|maximal|max|not|no|never|neither|nor|without|missing|lacks|lacking|fails|fail|failed|failing)$/.test(t)||(t.length>=4&&t.length<=6&&osa(t,'nicht')<=1);
 const MODAL=t=>/^(muss|soll|darf|durf)/.test(t)||/^(kann|kannst|konnen|must|mustn|should|shouldn|may|might|can|could|allowed)$/.test(t);
 // Spiegeln (Chart in der Gegenrichtung zur Schreibweise der Begriffe): oben und unten tauschen
 const SW0={unter:'ueber',ueber:'unter',unterhalb:'oberhalb',oberhalb:'unterhalb',darunter:'darueber',darueber:'darunter',drunter:'drueber',drueber:'drunter',
  tief:'hoch',hoch:'tief',tiefer:'hoeher',hoeher:'tiefer',niedriger:'hoeher',tiefe:'hohe',hohe:'tiefe',tiefen:'hohen',hohen:'tiefen',tiefs:'hochs',hochs:'tiefs',
  unten:'oben',oben:'unten',abwaerts:'aufwaerts',aufwaerts:'abwaerts',faellt:'steigt',steigt:'faellt',sinkt:'steigt',fallen:'steigen',steigen:'fallen',fiel:'stieg',stieg:'fiel',
  gefallen:'gestiegen',gestiegen:'gefallen',top:'boden',spitze:'boden',gipfel:'boden',boden:'top',
  // Englisch (08.12.2026): unter/über = below/above (under/over nicht, „over 100“ bleibt)
  below:'above',above:'below',low:'high',high:'low',lows:'highs',highs:'lows',lower:'higher',higher:'lower',lowest:'highest',highest:'lowest',deeper:'higher',
  falls:'rises',rises:'falls',fall:'rise',rise:'fall',falling:'rising',rising:'falling',fell:'rose',rose:'fell',drops:'rises',down:'up',up:'down',
  downward:'upward',upward:'downward',downtrend:'uptrend',uptrend:'downtrend',peak:'bottom',bottom:'top'},SW={};for(const k in SW0)SW[st(k)]=st(SW0[k]);
 const SWP=[['unterschreit','ueberschreit'],['ueberschreit','unterschreit'],['unterbiet','ueberbiet'],['ueberbiet','unterbiet'],['tiefpunkt','hochpunkt'],['hochpunkt','tiefpunkt'],['tiefst','hoechst'],['hoechst','tiefst']].map(([a,b])=>[st(a),st(b)]);
 // Abstand mit Vertauschung (ein vertauschtes Buchstabenpaar zählt als ein Fehler)
 function osa(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>1)return 9;const d=[];for(let i=0;i<=m;i++){d[i]=[i];for(let j=1;j<=n;j++)d[i][j]=i?0:j}
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){const c=a[i-1]===b[j-1]?0:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c);
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
 const base=s=>st(String(s).toLowerCase().replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ß/g,'ss')).replace(/(\d)[.,](\d)/g,'$1 $2').replace(/%/g,' prozent ')
  .replace(/(\d)([a-z])/g,'$1 $2').replace(/([a-z])(\d)/g,'$1 $2').replace(/(eins|zwei|drei|drie|dri|vier|funf|funv)(teil|wellig|er\b|gliedr|schritt)/g,'$1 $2');
 const num=t=>{if(NUM[t])return NUM[t];const o=t.match(ORD);if(o)return ORDN[o[1]];if(t.length>=5)for(const[w,d]of NUMF)if(osa(t,w)<=1)return d;return t};
 const swap=t=>{if(SW[t])return SW[t];for(const[a,b]of SWP)if(t.startsWith(a))return b+t.slice(a.length);return t};
 // Antwort → Wörter mit Satzteil-Nummer; je Satzteil: Zahl der Verneinungen und ob eine Regel-Formulierung (muss, darf …) darin steht
 // Aufzählungen („Welle 1 und 4“, „A oder C“) trennen keine Satzteile. Regel-Formulierungen ohne muss/darf: „geht nicht“, „nicht erlaubt“,
 // „gibt es nie“, „kommt nie vor“, „jede Welle ist …“
 const ITEM=w=>/^\d+$/.test(w)||w.length===1,ITEM2=w=>ITEM(w)||/^(welle|wellen|subwelle|subwellen|unterwelle|unterwellen|wave|waves|subwave|subwaves)$/.test(w);
 // Englisch (08.12.2026, Lenny): „doesn't“ → „does not“; kleines „a“ vor einem Wort, das kein Verb ist, ist ein Artikel (nicht Welle A),
 // „I“ ist nur nach „Welle“/„wave“ eine Subwelle (sonst „ich“). Großes „A“ bleibt immer Welle A.
 const WVW=/^(welle|wellen|wave|waves|subwelle|subwellen|subwave|subwaves|teilwelle|unterwelle)$/i,
  VB=/^(and|or|und|oder|bis|to|is|ist|has|hat|had|ends|endet|end|falls|rises|fall|rise|goes|retraces|runs|does|was|were|are|should|must|can|may|will|would|could|overlaps|not|nicht|than|als|unter|below|above|exceeds|breaks|makes|reaches|starts|stays|remains)$/i;
 const pre=t=>{t=String(t).replace(/n['’]t\b/gi,' not').replace(/\bcannot\b/gi,'can not');const w=t.split(/(\s+)/);
  if(!/\b(the|is|are|wave|waves|than|not|does|of|it|its|below|above|think|new|makes|make|goes|beyond|reaches)\b/i.test(t))return t; // nur englische Antworten (deutsche bleiben wie bisher; new/makes … seit 09.12.2026 für „C makes a new high“)
  for(let i=0;i<w.length;i+=2){const core=w[i].replace(/[^A-Za-z0-9äöüÄÖÜß]/g,''),prev=(w[i-2]||'').replace(/[^A-Za-zäöüÄÖÜß]/g,''),next=(w[i+2]||'').replace(/[^A-Za-zäöüÄÖÜß]/g,'');
   if((core==='I'||core==='i')&&!/^\(/.test(w[i])&&!WVW.test(prev))w[i]=w[i].replace(/[Ii]/,'ich');
   else if(core==='a'&&!WVW.test(prev)&&next.length>=2&&!VB.test(next))w[i]=w[i].replace('a','ein')}
  return w.join('')};
 function prep(text,spiegel){const toks=[],cl=[];
  base(pre(text)).split(/[.;:!?,\n–—]+/).forEach(part=>{let c={neg:0,modal:false};cl.push(c);
   const ws=part.replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean).map(num);
   ws.forEach((w,i)=>{
    if((SPLIT.has(w)&&!(/^(und|oder|and|or)$/.test(w)&&i&&ITEM(ws[i-1])&&ITEM2(ws[i+1]||'')))||STATT.has(w)){c={neg:STATT.has(w)?1:0,modal:false};cl.push(c);return} // „statt“: der Teil danach ist verneint
    const p=ws[i-1]||'',q=ws[i+1]||'';
    if(NEG(w)){c.neg++;
     if((/^(geht|gehen)$/.test(p)&&!q)||/^(erlaubt|zulassig|moglich|gestattet|regelkonform|allowed|permitted|possible|valid)/.test(q)||(/^(nie|niemals|never)$/.test(w)&&ws.some(x=>/^(gibt|gibts|kommt|kommen|tritt|treten|vorkommen|auftreten|occurs|occur|appears|appear|happens|happen|exists)$/.test(x))))c.modal=true}
    if(MODAL(w)||/^(jede|jeder|jedes|alle|stets|each|every|always)$/.test(w))c.modal=true;
    if(spiegel)w=swap(w);toks.push({w,c:cl.length-1})})});
  return{toks,cl}}
 const wm=(tw,tok)=>{if(tw===tok)return true;if(/^\d+$/.test(tw)||tw.length<=2||FEST.has(tw))return false;if(tok.startsWith(tw))return true;
  if(tw.length>=6&&tok.includes(tw))return true;
  if(tw.length>=5&&tok.length>=tw.length-1)for(const L of [tw.length-1,tw.length,tw.length+1])if(osa(tw,tok.slice(0,L))<=1)return true;return false};
 // Begriff → Wortliste (wie die Antwort aufbereitet, * = bis zu 3 beliebige Wörter)
 // {welle} = Welle der Regel, {partner} = jede andere beteiligte Welle (der Begriff gilt dann je Partner einmal)
 // Seit 09.12.2026 (Lenny): @LISTE auch mitten im Begriff („4 * @PUNKT_JENSEITS“ = je Eintrag der Liste ein Begriff),
 // {vorher} = die Welle vor jeder Partnerwelle (Ende der Welle davor = Start der Partnerwelle, z. B. Ende von 2 = Start von 3)
 const flat=(n,J)=>{const l=J.listen&&J.listen[n];if(!l){console.warn('Liste fehlt: @'+n);return[]}return l.flatMap(x=>x[0]==='@'?flat(x.slice(1),J):[x])};
 const terms=(list,J,O)=>{const out=[];(list||[]).forEach(t=>{if(t[0]==='@'&&!/\s/.test(t)){/* ganze Liste; „@LISTE * w“ (Liste am Anfang, seit 11.12.2026) wie mitten im Begriff */const l=J.listen&&J.listen[t.slice(1)];if(!l)console.warn('Liste fehlt: '+t);else out.push(...terms(l,J,O));return}
  const ml=t.match(/@([A-Z0-9_]+)/);if(ml){out.push(...terms(flat(ml[1],J).map(x=>t.replace(ml[0],x)),J,O));return}
  if(t.includes('{vorher}')){(O.vorher||[]).forEach(p=>out.push(...terms([t.split('{vorher}').join(p)],J,O)));return}
  if(t.includes('{partner}')){(O.partner||[]).forEach(p=>out.push(...terms([t.split('{partner}').join(p)],J,O)));return}
  if(t.includes('{welle}')){if(!O.welle)return;t=t.split('{welle}').join(O.welle)}
  const w=base(t).replace(/[^a-z0-9*]+/g,' ').trim().split(' ').filter(Boolean).map(x=>x==='*'?x:num(x));if(w.length)out.push(w)});return out};
 const LBL=w=>/^[1-5]$/.test(w)||/^[a-ez]$/.test(w)||w==='w'||w==='x'||w==='y';
 // Fundstellen eines Begriffs: [Anfang, Ende] im selben Satzteil, ohne gesperrte Wörter
 function find(tw,T,mask){const res=[];
  const go=(i,k,s)=>{if(k===tw.length)return res.push([s,i-1]);
   if(tw[k]==='*'){for(let g=0;g<=4;g++){if(g&&(i+g-1>=T.length||T[i+g-1].c!==T[s].c||LBL(T[i+g-1].w)))break;go(i+g,k+1,s)}return} // * springt nie über eine Wellenbezeichnung
   if(i<T.length&&T[i].c===T[s].c&&!(mask&&mask[i])&&wm(tw[k],T[i].w))go(i+1,k+1,s)};
  for(let s=0;s<T.length;s++)if(!(mask&&mask[s])&&wm(tw[0],T[s].w))go(s,0,s);
  const seen={};return res.filter(([a])=>seen[a]?false:(seen[a]=1))} // je Anfang eine Fundstelle
 // Varianten einer Regel einsammeln (wie, je_welle)
 function variants(J,id,welle,seen){seen=seen||{};if(seen[id])return[];seen[id]=1;const r=J.regeln&&J.regeln[id];if(!r)return[];const out=[];
  if(r.je_welle&&welle&&r.je_welle[welle])out.push(...variants(J,r.je_welle[welle],welle,seen));
  if(r.wie)out.push(...variants(J,r.wie,welle,seen));
  (r.varianten||(r.pflicht?[r]:[])).forEach(v=>out.push({pflicht:v.pflicht,sinn:v.sinn,richtung:v.richtung||r.richtung,welle:v.welle}));return out}
 function tryVar(v,P,J,welle){const T=P.toks; // welle: Platzhalter {welle}/{partner}
  for(let g=0;g<v.pflicht.length;g++){const s=v.sinn&&v.sinn.gruppe===g+1;
   if(!s){if(!terms(v.pflicht[g],J,welle).some(t=>find(t,T).length))return{ok:false,why:'Gruppe '+(g+1)+' fehlt'};continue}
   // Sinn: zuerst Gegenteil-Begriffe (sperren ihre Wörter), dann die übrigen; jede Fundstelle braucht die passende Verneinung
   const mask=[],geg=terms(v.sinn.gegenteil,J,welle),nor=terms(v.pflicht[g],J,welle),hit=[],ver=v.sinn.fehler==='verneint';
   geg.forEach(t=>find(t,T,mask).forEach(([a,b])=>{for(let i=a;i<=b;i++)mask[i]=1;hit.push([a,true])}));
   nor.forEach(t=>find(t,T,mask).forEach(([a,b])=>{for(let i=a;i<=b;i++)mask[i]=1;hit.push([a,false])}));
   if(!hit.length)return{ok:false,why:'Gruppe '+(g+1)+' fehlt'};
   let good=0,bad=0;hit.forEach(([a,isG])=>{const c=P.cl[T[a].c],N=(c.neg%2===1)!==c.modal;(N===(ver!==isG))?good++:bad++});
   if(good<=bad)return{ok:false,why:'Sinn in Gruppe '+(g+1)+' passt nicht ('+good+' passend, '+bad+' umgekehrt)'}}
  return{ok:true}}
 // opts: welle = Welle der Regel (für {welle} und je_welle), partner = die anderen beteiligten Wellen ({partner}), bezug = Wellen, die die Regel
 // außerdem nennt (z. B. 1 und 5 bei IMP-2, gelten nicht als unbeteiligt), gewaehlt = die Welle,
 // die der Spieler gewählt hat, dir = 'auf'/'ab': Richtung der Welle, auf die sich die Regel bezieht.
 // Nennt die Antwort die gewählte Welle nicht, ist sie der Satzgegenstand („nicht die längste“ bei Welle 1 = „Welle 1 nicht die längste“).
 // Varianten mit „welle“ gelten nur, wenn die gewählte Welle dazu passt (Blickwinkel).
 const lab=x=>base(x).replace(/[^a-z0-9]+/g,' ').trim();
 const PREV={2:'1',3:'2',4:'3',5:'4',b:'a',c:'b',d:'c',e:'d',x:'w',y:'x',z:'y'};
 // „bezug“ der Regel (auch über „wie“): Wellen, die eine gleichwertige Punktbeschreibung nennt (Welle 2 bei DE-9: „über das Ende von Welle 2“)
 const bezR=(J,id,O,seen)=>{seen=seen||{};if(seen[id])return[];seen[id]=1;const r=J.regeln&&J.regeln[id];if(!r)return[];
  return(r.bezug||[]).flatMap(b=>b==='{vorher}'?O.vorher:b==='{welle}'?[O.welle]:[lab(b)]).concat(r.wie?bezR(J,r.wie,O,seen):[])};
 // ---- Punkt-Formulierungen aus der Struktur ableiten (11.12.2026, Lenny: „überschreitet den Endpunkt der X1“ bei Welle X2 wurde nicht erkannt).
 // Regel mit „punkt“ = {nach, fehler}: Welle N (= Welle der Regel) läuft über den Wendepunkt am Ende der Welle „nach“ („0“ = Start des Musters).
 // Gleichwertig sind dann: „N über/unter das Ende (Endpunkt, Hoch, Tief …) von <Welle, die dort endet>“, „N über/unter den Start von <Welle, die
 // dort beginnt>“ und, wenn diese Welle direkt vor N liegt, „N läuft mehr als 100 % von ihr zurück“. Namen aus dem Muster (opts.waves: 1–5, A–E,
 // W/X/Y/Z, X1/X2 auch als „X 1“, „erste X“, „first X“), Hoch und Tief in beiden Richtungen. „punkt“ gilt auch über „wie“, nie für Subwellen (s:…).
 const ENDW=['ende','endpunkt','end','endpoint','end point','hoch','high','tief','low','top','bottom','extrem','extreme','spitze','peak','gipfel','boden','hochpunkt','tiefpunkt'],
  PCT=['mehr als 100','über 100','100 prozent','more than 100','over 100','beyond 100','komplett','vollständig','completely','fully','ganz zurück','all the way back'],
  LESS=['weniger als','less than','unter 100','under 100','below 100'];
 const punktOf=(J,id,seen)=>{seen=seen||{};if(/^s:/.test(id)||seen[id])return null;seen[id]=1;const r=J.regeln&&J.regeln[id];return r?(r.punkt||(r.wie?punktOf(J,r.wie,seen):null)):null};
 const nm=l=>{const m=l.match(/^([a-z]) (\d)$/);return m?[l,m[2]+' '+m[1]]:[l]}; // „x 1“ auch „1 x“ (= „erste X“, „first X“ über num)
 function abl(J,id,O,waves){const pk=punktOf(J,id),W=(waves||[]).map(lab);if(!pk||!W.length||!O.welle)return{vs:[],names:[]};
  const N=O.welle,iN=W.indexOf(N),ip=pk.nach==='0'?0:W.indexOf(lab(pk.nach))+1;if(iN<0||ip<0||ip>=iN+1)return{vs:[],names:[]};
  const nf=nm(N).concat(N.includes(' ')?[N.split(' ')[0]]:[]),end=ip>0?W[ip-1]:null,sw=W[ip],pw=iN===ip+1?sw:null,vs=[],
   sinn={gruppe:1,fehler:pk.fehler,gegenteil:nf.map(n=>n+' * @PUNKT_DIESSEITS')},
   // Diesseits am Ende einer Welle: Läuft N in dieselbe Richtung wie die Welle, die dort endet (C nach A, X2 nach X1), heißt „über dem Tief“ bzw.
   // „unter dem Hoch“ diesseits; läuft N dagegen (4 gegen 1), ist es umgekehrt. Sonst gelten Hoch und Tief in beiden Richtungen.
   same=(iN-(ip-1))%2===0,DS=same?['über * tief','oberhalb * tief','above * low','above * bottom','unter * hoch','unterhalb * hoch','below * high','below * top','below * peak']
    :['über * hoch','oberhalb * hoch','above * high','above * top','above * peak','unter * tief','unterhalb * tief','below * low','below * bottom'];
  if(end)vs.push({pflicht:[nf.map(n=>n+' * @PUNKT_JENSEITS'),ENDW,nm(end)],sinn:{...sinn,gegenteil:sinn.gegenteil.concat(nf.flatMap(n=>DS.map(x=>n+' * '+x)))}});
  if(sw&&sw!==N)vs.push({pflicht:[nf.map(n=>n+' * @PUNKT_JENSEITS'),['@START'],nm(sw)],sinn});
  // „N korrigiert M komplett“ bzw. „N retraced more than 100 % of M“ (M steht im Begriff, weil * nie über eine Wellenbezeichnung springt)
  const pm=L=>nf.flatMap(n=>nm(pw).flatMap(m=>L.flatMap(p=>[n+' * '+m+' * '+p,n+' * '+p+' * '+m])));
  if(pw)vs.push({pflicht:[pm(PCT)],sinn:{gruppe:1,fehler:pk.fehler,gegenteil:pm(LESS)}});
  return{vs,names:[end,sw].filter(Boolean)}}
 // kommt die Welle l (z. B. „x 2“) in der Antwort vor? (alle Wörter nacheinander, auch umgekehrt „2 x“)
 const hasW=(T,l)=>nm(l).some(f=>{const w=f.split(' ');return T.some((t,i)=>w.every((x,k)=>T[i+k]&&T[i+k].w===x))});
 function check(J,id,text,opts){opts=opts||{};const O={welle:opts.welle?lab(opts.welle):'',partner:(opts.partner||[]).map(lab)},vs=variants(J,id,opts.welle),g=opts.gewaehlt?lab(opts.gewaehlt):'';
  O.vorher=O.partner.map(p=>PREV[p.split(' ')[0]]).filter(Boolean);
  const A=abl(J,id,O,opts.waves);vs.push(...A.vs);
  if(!vs.length)return{ok:false,why:'Regel nicht in der Liste'};
    // Blickwinkel-Varianten nur für die passende gewählte Welle und nur, wenn die Antwort keine unbeteiligte Welle nennt.
  // Die gewählte Welle wird nur dann als Satzgegenstand ergänzt, wenn die Antwort sie nicht nennt und keine unbeteiligte Welle vorkommt.
  // Seit 11.12.2026: Wellen aus mehreren Wörtern („x 1“) zählen mit allen Wörtern als beteiligt, die abgeleiteten Punkt-Wellen ebenso.
  const f1=x=>x.split(' ')[0],all=x=>x.split(' '),own0=new Set([O.welle].concat(O.partner,g,(opts.bezug||[]).map(lab)).filter(Boolean).flatMap(all)),bz=bezR(J,id,O).filter(Boolean).map(f1),
   own=new Set([...own0,...bz,...bezR(J,id,O).concat(A.names).filter(x=>x&&x.includes(' ')).flatMap(all)]),/* einwortige Punkt-Wellen („2“) zählen nicht als beteiligt */T0=prep(text,false).toks,fremd=T0.some(t=>LBL(t.w)&&!own.has(t.w)),
   subj=(T0.find(t=>!/^(die|der|das|the|welle|wellen|wave|waves)$/.test(t.w))||{}).w; // steht eine Bezugswelle vorn, ist sie der Satzgegenstand (dann nichts ergänzen)
  if(g&&!fremd&&!(bz.includes(subj)&&!own0.has(subj))){if(!hasW(T0,g))text='Welle '+f1(g)+' '+text}
  const P={},why=[];
  for(const v of vs){if(v.welle&&(!g||fremd||!v.welle.some(x=>x==='{welle}'?g===O.welle:x==='{partner}'?O.partner.includes(g):lab(x)===g)))continue;
   const sp=!!(v.richtung&&opts.dir&&v.richtung!==opts.dir);P[sp]=P[sp]||prep(text,sp);const r=tryVar(v,P[sp],J,O);if(r.ok)return r;why.push(r.why)}
  return{ok:false,why:why.join('; ')||'keine passende Variante'}}
 // „Anders gesagt“: derselbe Verstoß aus dem Blickwinkel der anderen beteiligten Welle (rolle 'haupt' = Welle der Regel gewählt, sonst 'partner')
 // l = 'en': englische Fassung (einfach_en, anders_en; seit 08.12.2026), fehlt sie, gilt die deutsche
 const anders=(J,id,rolle,l)=>{const r=J.regeln&&J.regeln[id];if(!r)return'';const a=l==='en'&&r.anders_en||r.anders;return(a&&a[rolle])||(r.wie?anders(J,r.wie,rolle,l):'')};
 const einfach=(J,id,l)=>{const r=J.regeln&&J.regeln[id];return r?((l==='en'&&r.einfach_en)||r.einfach||(r.wie?einfach(J,r.wie,l):'')):''};
 const thema=(J,id)=>{const r=J.regeln&&J.regeln[id];return r&&r.thema||''};
 return{check,einfach,thema,prep,anders};
})();
// FFT-END
