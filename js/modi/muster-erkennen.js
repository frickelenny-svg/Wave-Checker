/* js/modi/muster-erkennen.js – Modus „Muster erkennen“: Leicht (recogNormal, recognize) und Schwer (recogHard, fitPts, ZW).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// Modus 3: Muster erkennen – zufälliges Muster, ohne Beschriftung im Chart.
// Richtig ist jedes Muster, zu dem der Chart regelkonform ist (Entscheidung Lenny 21.10.2026), nicht nur das generierte.
const fmtSub=s=>s.split('').join('-');
// Passt der Chart R regelkonform zum Muster Q? Liefert null (passt) oder den Grund in Worten für den Nutzer (ohne Regel-IDs).
// Geprüft werden: gleiche Punktanzahl, Richtung/Struktur, alle HARTEN Regeln von Q an den Wendepunkten, Teilstruktur (subs).
function misfit(Q,R){
 const sel='beim Muster „'+Q.title+'“';
 if(Q.labels.length!==R.piv.length)return 'Der Chart hat '+(R.piv.length-1)+' Wellen, '+sel+' sind es '+(Q.labels.length-1)+'.';
 const v=norm(Q,R.piv.map(i=>R.pr[i]));
 if(Q.struct&&!Q.struct(v))return 'Die Richtung der Wellen passt nicht '+sel+'.';
 const f=hardFails(Q,v);
 if(f.length)return 'Verletzte Regel '+sel+': '+f.map(id=>tx('„'+mt(Q.rules[id].name)+'“'+tagIn(Q,id,' (',')'))).join(', ')+'.';
 if(!Q.subs.includes(R.P.subs[0]))return 'Die Teilwellen passen nicht: Hier sind sie '+fmtSub(R.P.subs[0])+' aufgebaut, '+sel+' '+Q.subs.map(fmtSub).join(' oder ')+'.';
 return null;
}
// Ein Satz, woran man zwei auf dem Chart gleich regelkonforme Muster unterscheidet
const diffMsg=(P,Q)=>P.ctx&&Q.ctx?satz('Unterschied: Auf dem Chart allein passen beide, entscheidend ist die Stelle im größeren Trend ({0}: {1}; {2}: {3}).',t(P.title),t(P.ctx),t(Q.title),t(Q.ctx)):'Unterschied: Vergleiche die beiden Beschreibungen unten.';
// Muster erkennen: zuerst den Schwierigkeitsgrad wählen
function recognize(){
 $('#view').innerHTML='<div class="card tutpre"><h2>Muster erkennen</h2><p class="mut">Wähle den Schwierigkeitsgrad.</p>'+
  '<p><button class="p" onclick="tutSet(\'recog\',\'n\');recogNormal()">Normal</button><br><span class="mut">Das Muster aus einer Liste wählen (+10 Punkte).</span></p>'+
  '<p><button class="p" onclick="tutSet(\'recog\',\'s\');recogHard()">Schwer: Chart selbst zählen</button><br><span class="mut">Zählweise wählen, Punkte setzen, dann das genaue Muster bestimmen (+20 Punkte, Bonus +10).</span></p></div>';
 tutPre('recog',recognize); // „So geht's“ in der Vorstufe, „← Spielmodi“ oben (05.12.2026, Lenny)
}
// Nächster Schritt: Kasten ins Bild holen und kurz aufleuchten lassen (15.12.2026)
// Seit 17.12.2026 über die zentrale Hilfe stepGo (js/ui/bausteine.js)
const rgStep=sel=>stepGo(sel);
function recogNormal(k0){ // k0: festes Muster (Tutorial) bzw. Liste von Mustern (Einsteiger, Einstieg 20.12.2026: nur diese als Chart und als Antwort)
 fbRound('recog',{}); // Startwert der Runde (Feedback, 30.11.2026)
 const pool=Array.isArray(k0)?k0.filter(k=>PAT[k]):null,keys=pool&&pool.length?pool:Object.keys(PAT).filter(k=>!PAT[k].noRecog),P=PAT[typeof k0==='string'&&PAT[k0]?k0:keys[Math.floor(Math.random()*keys.length)]],R=makeRound(P,null),m={sel:null};tutCtx('recog',recogNormal,{P,m});
 const render=(fb)=>{
  $('#view').innerHTML='<p class="kick">'+(pool?t('Muster erkennen · Einsteiger'):'Muster erkennen · Normal')+'</p><p class="task">Welches Muster zeigt dieser Chart? Achte auf die Teilbewegungen und die Wendepunkte und wähle das Muster unten aus.</p><div class="chart">'+draw(R,[],!!fb,fb&&P.tri?R.piv:null)+'</div>'+(fb&&P.tri?'<p class="mut">Gestrichelt: die Trendlinien des Musters.</p>':'')+
  // Hauptknopf zeigt den nächsten Schritt (15.12.2026, Lenny, wie „Fehler finden“): ohne Auswahl „Muster wählen ↓“ (holt die Liste ins Bild), dann „Antworten“
  '<div class="card ffs rgk'+(!fb&&!m.sel?' now':'')+'"'+(fb?'':stepAt(m,'muster'))+'><b>Muster</b><br>'+keys.map(k=>'<button data-k="'+k+'" class="'+(m.sel===k?'on':'')+'" '+(fb?'disabled':'')+'>'+PAT[k].title+'</button>').join('')+
  '</div><div class="dock">'+(fb?fb.v+'<button class="p" id="nxt">Nächster Chart</button>':'<button class="p" id="go">'+(m.sel?'Antworten':'Muster wählen ↓')+'</button>')+'</div>'+(fb?'<div class="card" id="fb">'+fb.d+'</div>':'');
  if(fb)return;
  document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{m.sel=b.dataset.k;render()});
  $('#go').onclick=()=>{if(!m.sel)return rgStep('.rgk');pathMark('recog');const Q=PAT[m.sel],same=m.sel===P.key,why=same?null:misfit(Q,R),ok=!why;
   if(ok){st.streak++;st.pts+=10;exSolved(P.key,0)}else st.streak=0;stats(); // Rang: zählt für das generierte Muster
   lsRec({p:P.key,r:ok?'e':'f',g:ok?null:m.sel,c:ok?null:lsMini(R.pr,R.piv,P.labels),fin:true}); // Lernstand (05.12.2026): gewählt vs. richtig
   render({v:same?'<p class="ok">Richtig! +10 Punkte</p>':ok?'<p class="ok">Richtig! +10 Punkte. Alternativ passt auch: '+P.title+'.</p>':'<p class="bad">Nicht ganz. Das Muster war: '+P.title+'.</p>',
    d:(same?'':'<p>'+(ok?diffMsg(P,Q):why)+'</p>')+'<p>'+mt(P.recog)+'</p>'+(same?'':'<p class="mut">Deine Wahl war: '+mt(Q.recog)+'</p>')});
   $('#nxt').onclick=()=>tutNext(()=>recogNormal(pool));};
 };
 fbReg({k:P.key,get:()=>m.sel,set:a=>{m.sel=a;render()},txt:()=>m.sel?'gewählt: '+PAT[m.sel].title:''}); // Feedback (30.11.2026)
 render();
}
// Muster erkennen – Schwer: Chart selbst zählen. Erst die Zählweise wählen, dann Punkte setzen wie in „Chart durchzählen“.
// Richtig ist die Zählung, wenn die Punkte für mindestens ein Muster dieser Zählweise alle harten Regeln erfüllen
// (inklusive Richtung und Teilstruktur, wie bei misfit). Danach Bonusfrage: welches Muster genau?
const ZW=[
 {name:'1-2-3-4-5',hint:'Impuls und Diagonalen',labels:PAT.imp.labels,pats:['imp','dl','db','de']},
 {name:'A-B-C',hint:'Zigzag und Flats',labels:PAT.zig.labels,pats:['zig','fr','fe','fru']},
 {name:'W-X-Y',hint:'Double Zigzag',labels:PAT.dz.labels,pats:['dz']},
 {name:'W-X-Y-X-Z',hint:'Dreifache Form',labels:PAT.tz.labels,pats:['tz']},
 {name:'A-B-C-D-E',hint:'Dreiecke',labels:PAT.trk.labels,pats:['trk','tre']}];
// Gesetzte Punkte (Kerzenindizes idx) des Charts R gegen Muster Q prüfen: null = regelkonform, sonst {kind:'subs'|'struct'|'rules', f}
function fitPts(Q,R,idx){
 if(!Q.subs.includes(R.P.subs[0]))return{kind:'subs'};
 const v=norm(Q,idx.map(i=>R.pr[i]));
 if(Q.struct&&!Q.struct(v))return{kind:'struct'};
 const f=hardFails(Q,v);return f.length?{kind:'rules',f}:null;
}
// Prüfung einer Zählung in „Muster erkennen – Schwer“ ohne Oberfläche (09.12.2026, Lenny; EW-Marathon: Browser und Server prüfen gleich).
// zi = Index in ZW, sel = Kerzen-Indizes. k: null = regelkonform (okQ), 'n' = falsche Punktzahl, 'zw' = Zählweise passt nicht zum Chart,
// 'pt' = Punkt bad nicht am Wendepunkt (Toleranz TOL), 'rules' = kein Muster der Zählweise regelkonform (res je Muster)
function recogChk(P,R,zi,sel){const z=ZW[zi];if(!z||!Array.isArray(sel))return{k:'n'};const n=z.labels.length;
 if(n!==R.piv.length||sel.length!==n||sel.some(i=>!Number.isInteger(i)||R.pr[i]==null))return{k:'n'};
 if(!z.pats.some(k=>!fitPts(PAT[k],R,R.piv)))return{k:'zw'};
 const bad=sel.findIndex((i,k)=>k>0&&Math.abs(i-R.piv[k])>TOL);if(bad>0)return{k:'pt',bad};
 const res=z.pats.map(k=>({Q:PAT[k],r:fitPts(PAT[k],R,sel)})),okQ=res.filter(x=>!x.r).map(x=>x.Q);
 return okQ.length?{k:null,okQ}:{k:'rules',res}}
const fitWhy=(Q,r,P)=>r.kind==='subs'?'Die Teilwellen passen nicht: Hier sind sie '+fmtSub(P.subs[0])+' aufgebaut, beim Muster „'+Q.title+'“ '+Q.subs.map(fmtSub).join(' oder ')+'.':
 r.kind==='struct'?'Die Richtung der Wellen passt nicht zum Muster „'+Q.title+'“.':'Verletzte Regel beim Muster „'+Q.title+'“: '+r.f.map(id=>tx('„'+mt(Q.rules[id].name)+'“'+tagIn(Q,id,' (',')'))).join(', ') /* tx: Liste je Regel übersetzen (Englisch, 08.12.2026) */+'.';
function recogHard(D,fb0,k0){ // D: Tagesaufgabe (fester Chart, höchstens 3 Versuche, siehe Abschnitt 6), sonst zufällig; k0: festes Muster (Tutorial)
 if(!D)fbRound('recog-schwer',{}); // Startwert der Runde (Feedback, 30.11.2026); Tagesaufgabe: daily()
 const keys=Object.keys(PAT).filter(k=>!PAT[k].noRecog),P=D?D.P:PAT[typeof k0==='string'&&PAT[k0]?k0:keys[Math.floor(Math.random()*keys.length)]],R=D?D.R:makeRound(P,null),
  m={z:D&&D.z!=null?D.z:null,sel:D&&D.sel?D.sel.slice():[],tips:D?D.tips:0,failed:D?D.tries>0:false,done:false};
 const Z=()=>ZW[m.z],pic=()=>draw({...R,P:{labels:Z()?Z().labels:[]}},m.sel,false,null);if(!(D&&D.mt))tutCtx(D?'daily':'recog-schwer',D?daily:()=>recogHard(),{R,m,P}); // nackter Chart, Beschriftung nur an gesetzten Punkten
 const fail=(html,o)=>{m.failed=true;m.sig=JSON.stringify([m.z,m.sel]);if(st.streak&&!(D&&D.mt))st.streak=0,stats();if(D){D.tries++;D.save()}lsFail(m,{p:P.key,c:lsMini(R.pr,R.piv,P.labels),...o});return D&&D.mt?ewmFailWhy(html):html}; // Lernstand (05.12.2026) // m.sig: Prüfen bleibt gesperrt, bis sich etwas ändert (Doppeltipp kostet keinen Versuch) // Tagesaufgabe: jeder Fehlversuch zählt
 const render=fb=>keepView(m,()=>render0(fb)),render0=(fb)=>{ // keepView: kein Verrutschen beim Punktsetzen (26.11.2026)
  const z=Z(),n=z?z.labels.length:0;
  if(D&&!m.done){D.z=m.z;D.sel=m.sel.slice();D.fb=(fb||'').replace(/<button id="tip">[^<]*<\/button>/,'');D.save()} // Stand der Tagesaufgabe merken
  $('#view').innerHTML='<p class="kick">'+(D&&D.mt?t('Versuch {0} von {1}',Math.min(3,D.tries+1),3):D?'Tagesaufgabe #'+D.no+' · Versuch '+Math.min(3,D.tries+1)+' von 3':'Muster erkennen · Schwer')+'</p><p class="task">'+(z?'Zählweise '+z.name+': Tippe '+z.labels.map(L0).join(', ')+' auf den Chart. Nächster Punkt: <span class="nextpt">'+(m.sel.length<n?L0(z.labels[m.sel.length]):'fertig')+'</span>':'Wähle zuerst die Zählweise und tippe dann auf die Wendepunkte.')+'</p>'+
   '<div class="chart"'+(z&&!m.done?stepAt(m,'chart'):'')+'>'+pic()+'</div><div class="card ffs rgz'+(!z&&!m.done?' now':'')+'"'+(!z&&!m.done?stepAt(m,'zw'):'')+'><b>Zählweise</b><br>'+ZW.map((w,i)=>'<button data-z="'+i+'" class="'+(m.z===i?'on':'')+'" '+(m.done?'disabled':'')+'>'+w.name+' · '+w.hint+'</button>').join('')+'</div>'+
   // EW-Marathon (14.12.2026, Lenny): Leiste ab Rundenbeginn mit „Überspringen“ neben „Prüfen“ (Runde falsch, 0 Punkte, kurz die Musterlösung)
   // Ohne Zählweise heißt der Hauptknopf „Zählweise wählen ↓“ und holt die Auswahl ins Bild (15.12.2026, Lenny)
   ('<div class="dock"><button class="p" id="chk" '+(z&&(m.sel.length<n||m.sig===JSON.stringify([m.z,m.sel]))||m.done?'disabled':'')+'>'+(z||m.done?'Prüfen':'Zählweise wählen ↓')+'</button>'+(D&&D.mt?'<button id="idk" '+(m.done?'disabled':'')+'>Überspringen</button>':'')+(z?'<button id="und" '+(m.done?'disabled':'')+'>Rückgängig</button><button id="rst" '+(m.done?'disabled':'')+'>Neu setzen</button>':'')+'</div>')+
   '<div class="card" id="fb" '+(fb?'':'hidden')+'>'+(fb||'')+'</div>';
  taskMin(ZW.map(w=>'Zählweise '+w.name+': Tippe '+w.labels.map(L0).join(', ')+' auf den Chart. Nächster Punkt: <span class="nextpt">fertig</span>').concat('Wähle zuerst die Zählweise und tippe dann auf die Wendepunkte.')); // Höhe des längsten Texts (26.11.2026)
  if(m.done)return;
  if(D&&D.mt)$('#idk').onclick=skip;
  // Neue Zählweise: Punkte bleiben nur, wenn die Punktanzahl gleich bleibt
  document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{const i=+b.dataset.z;if(!z||ZW[i].labels.length!==n)m.sel=[];m.z=i;render()});
  if(!z){$('#chk').onclick=()=>rgStep('.rgz');return}
  bindPoints(m,n,pic,render);
  $('#und').onclick=()=>{m.sel.pop();render()};$('#rst').onclick=()=>{m.sel=[];render()};
  $('#chk').onclick=()=>{verify();if(D&&D.tries>=3&&!m.done)D.finish({solved:false,tips:m.tips})}; // 3. Fehlversuch beendet die Tagesaufgabe
 };
 // Überspringen (EW-Marathon, 14.12.2026): Runde falsch, 0 Punkte; im Chart die Musterlösung (Zählweise des Musters an den echten Wendepunkten),
 // nach EWMAUTO geht der Marathon von selbst weiter (nächste Runde bzw. Bereit-Seite der nächsten Etappe).
 const skip=()=>{if(m.done)return;m.done=true;m.skip=true;lsFail(m,{p:P.key,c:lsMini(R.pr,R.piv,P.labels)});D.mt.tryR({skip:true},m.tips,false,false,true);
  const zi=ZW.findIndex(w=>w.pats.includes(P.key));if(zi>=0){m.z=zi;m.sel=R.piv.slice()}
  render('<p class="bad">'+t('Übersprungen · 0 Punkte')+'</p><p>'+t('Im Chart siehst du die Musterlösung. Die Runde zählt als falsch.')+'</p><p class="mut">'+t('Gleich geht es weiter.')+'</p>')};
 const verify=()=>{
  const z=Z(),n=z.labels.length,c=recogChk(P,R,m.z,m.sel); // Prüfung ohne Oberfläche, auch für den EW-Marathon (09.12.2026)
  if(D&&D.mt)D.mt.tryR({z:m.z,sel:m.sel.slice()},m.tips,!c.k,!c.k&&z.pats.length>1); // EW-Marathon: Antwort an den Server (wertet selbst); danach ggf. noch die Musterfrage
  if(c.k==='n')return render(fail('<p class="bad">Noch nicht ganz.</p><p>Die Zählweise '+z.name+' passt nicht zu diesem Chart. Zähle die großen Wendepunkte: Wie viele Wellen hat der Chart? Wähle dann eine andere Zählweise.</p>'));
  // Passt die Zählweise grundsätzlich? Geprüft an den echten Wendepunkten, bevor es um einzelne Punkte geht (Lenny, 26.10.2026)
  if(c.k==='zw')return render(fail('<p class="bad">Noch nicht ganz.</p><p>Die Zählweise '+z.name+' passt nicht zu diesem Chart. Achte auf den Aufbau der Wellen: Welche sind dreiteilig, welche fünfteilig? Wähle dann eine andere Zählweise.</p>'));
  // Platzierung wie in „Chart durchzählen“: jeder Punkt am echten Extrem (Toleranz TOL Kerzen)
  const bad=c.k==='pt'?c.bad:-1;
  if(bad===n-1)return render(fail('<p class="bad">Noch nicht ganz.</p><p>Der Chart endet im Extrem der letzten Welle. Setze Punkt '+z.labels[n-1]+' an das letzte Hoch bzw. Tief des Charts.</p>',{w:P.labels[n-1]}));
  if(bad>0)return render(fail('<p class="bad">Noch nicht ganz.</p><p>Punkt '+z.labels[bad]+' sitzt nicht am relevanten Wendepunkt. Setze ihn an das Hoch bzw. Tief, wo die Bewegung wirklich dreht, nicht an eine kleinere Zwischenspitze.</p>',{w:P.labels[bad]}));
  const res=c.res||[],okQ=c.okQ||[];
  if(!okQ.length){ // Tipps zum Muster, das am nächsten dran ist (zuerst Teilstruktur, dann Richtung, dann wenigste Regelverstöße)
   const rank=x=>({subs:300,struct:200,rules:100})[x.r.kind]+(x.r.f?x.r.f.length:0)-(x.Q===P?.5:0),bst=res.sort((a,b)=>rank(a)-rank(b))[0];
   fail('',bst.r.f&&bst.Q===P?{x:bst.r.f,w:lsWave(bst.r.f[0],P.key)}:{}); // Lernstand: Regeln nur, wenn sie zum generierten Muster gehören
   return tipUI(bst);}
  m.done=true;m.ok=okQ;if(D&&D.mt){lsOk(m,{p:P.key});return bonus('<p class="ok">'+t('Regelkonform!')+'</p>')} // EW-Marathon: Punkte vom Server; Musterfrage wie im normalen Modus (seit 09.12.2026 abends)
  if(D)D.solvedNow(m.tips);const gain=Math.max(8,20-6*m.tips)-(m.failed?4:0);
  if(!m.failed)st.streak++;st.pts+=gain;stats();exSolved(P.key,m.tips,true);lsOk(m,{p:P.key});if(!D)pathMark('recog'); // Rang: Schwer bzw. Tagesaufgabe; Lernstand
  bonus('<p class="ok">Regelkonform! +'+gain+' Punkte</p>');
 };
 const mtFit=(Q,r)=>fitWhy(Q,r,P).replace(/ \((Regelwerk|rulebook)[^)]*\)/gi,''); // EW-Marathon: ohne Fundstelle (28.12.2026; fitWhy selbst steckt im Bündel der Edge Function)
 const tipUI=({Q,r})=>{const z=Z();
  if(D&&D.mt&&ewmLast())return render('<p class="bad">Noch nicht ganz.</p>'+ewmWhy(r.kind==='rules'?ewmRegel(Q.rules[r.f[0]]):'<p>'+(r.kind==='struct'&&Q.structMsg||mtFit(Q,r))+'</p>',true)); // letzter Versuch: „Kurze Erklärung“ (28.12.2026)
  if(r.kind==='struct')return render('<p class="bad">Noch nicht ganz.</p><p>'+(Q.structMsg||'Prüfe die Richtung deiner Punkte.')+'</p>');
  const lines=['Die Zählung ist noch nicht regelkonform.'];
  if(r.kind==='subs'){
   if(m.tips>=1)lines.push('Tipp 1: Achte auf die Teilwellen: Welche Wellen sind dreiteilig, welche fünfteilig?');
   if(m.tips>=2)lines.push('Tipp 2: Die Teilwellen dieses Charts sind '+fmtSub(P.subs[0])+' aufgebaut.');
   if(m.tips>=3){const g={};z.pats.forEach(k=>{const s=PAT[k].subs.map(fmtSub).join(' oder ');(g[s]=g[s]||[]).push(PAT[k].title)}); // Muster mit gleicher Teilstruktur zusammenfassen
    lines.push('Tipp 3: Bei der Zählweise '+z.name+' sind sie '+Object.entries(g).map(([s,t])=>s+' ('+t.join(', ')+')').join(', ')+' aufgebaut. Wähle eine andere Zählweise.');}
  }else{const id=r.f[0],x=Q.rules[id];
   if(m.tips>=1)lines.push('Tipp 1: '+mt(x.hint));
   if(m.tips>=2)lines.push('Tipp 2: '+stufe('regel')+'Es geht um die Regel „'+mt(x.name)+'“.'+whyLink(id,{Q}));
   if(m.tips>=3)lines.push('Tipp 3: '+tagIn(Q,id,'','. ')+mt(x.ex));}
  render('<p class="bad">Noch nicht ganz.</p>'+lines.map(tipLine).join('')+(m.tips<3?'<button id="tip">Tipp anzeigen</button>':''));
  const t=$('#tip');if(t)t.onclick=()=>{m.tips++;if(D){D.tips=m.tips;D.save()}tipUI({Q,r})}; // Tagesaufgabe: Tipps werden vermerkt
 };
 // Bonusfrage: Welches Muster genau? Gibt es in der Zählweise nur ein Muster, ist es eindeutig: Bonus ohne Frage.
 // Ein falscher Bonus kostet keine Serie, die Zählung selbst war ja richtig.
 // EW-Marathon (MT): dieselbe Frage ohne Punkte im Text, die Antwort geht an den Server (a.b) und beendet die Runde; er rechnet sie in die Punkte ein.
 const bonus=head=>{const z=Z(),MT=D&&D.mt;
  if(z.pats.length===1){if(!MT){st.pts+=10;stats()}return end(head+'<p class="ok">'+(MT?t('Die Zählweise {0} gehört nur zum Muster „{1}“.',z.name,t(PAT[z.pats[0]].title)):'Bonus +10: Die Zählweise '+z.name+' gehört nur zum Muster „'+PAT[z.pats[0]].title+'“.')+'</p>',true)}
  render(head+'<p><b>'+(MT?t('Welches Muster genau?'):'Bonusfrage (+10): Welches Muster genau?')+'</b></p>'+z.pats.map(k=>'<button data-b="'+k+'">'+PAT[k].title+'</button>').join(''));
  document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const Q=PAT[b.dataset.b],ok=m.ok.includes(Q);
   if(MT){document.querySelectorAll('[data-b]').forEach(x=>x.disabled=true);MT.tryR({z:m.z,sel:m.sel.slice(),b:Q.key},m.tips,true)}
   else if(ok){st.pts+=10;stats()}
   if(!ok)lsRec({id:m.ls,p:P.key,g:Q.key}); // Lernstand: falsche Bonus-Antwort ist eine Verwechslung
   let gen=Q===P?'':'<p>'+(ok?t('Deine Zählung passt zu {0}, generiert wurde {1}.',t(Q.title),t(P.title))+' '+(MT&&!(P.ctx&&Q.ctx)?'':diffMsg(P,Q)):(MT?mtFit:fitWhy)(Q,fitPts(Q,R,m.sel),P))+'</p>'; // ohne ctx verweist diffMsg auf Beschreibungen, die es im Marathon nicht gibt
   if(MT)gen=ewmWhy(gen,!ok);
   end(head+(MT?(ok?'<p class="ok">'+t('Muster richtig bestimmt: {0}',t(Q===P?P.title:Q.title))+'</p>'+gen:'<p class="bad">'+t('Muster leider falsch: {0} passt nicht, generiert wurde {1}.',t(Q.title),t(P.title))+'</p>'+gen):
    ok?'<p class="ok">'+t('Muster richtig bestimmt: {0} · Bonus +10 Punkte',t(Q.title))+'</p>'+gen:'<p class="bad">'+t('Muster leider falsch: {0} passt nicht, generiert wurde {1}.',t(Q.title),t(P.title))+'</p>'+gen),ok);});
 };
 // Erst am Ende verraten, welches Muster generiert wurde (sonst wäre die Bonusfrage vorweggenommen). Seit 17.12.2026 (Lenny) steht das Muster in der
 // Ergebnis-Zeile („Muster richtig bestimmt: Zigzag“ bzw. „… passt nicht, generiert wurde …“), kein eigenes „Generiert wurde“ mehr.
 const end=(html,bonusOk)=>{if(D&&D.mt)return render(html); // EW-Marathon: „Weiter“ zeigt der Marathon
  if(D)return D.finish({solved:true,bonus:bonusOk,tips:m.tips});
  render(html+'<p class="mut">'+mt(P.recog)+'</p><button class="p" id="nxt">Nächster Chart</button>');$('#nxt').onclick=()=>tutNext(()=>recogHard())};
 fbReg({k:P.key,get:()=>({z:m.z,sel:m.sel.slice()}),set:a=>{m.z=a.z;m.sel=a.sel.slice();render()}, // Feedback (30.11.2026)
  txt:()=>m.z==null?'':ZW[m.z].name+': '+m.sel.map((i,k)=>L0(ZW[m.z].labels[k])+' Kerze '+i).join(', ')});
 render(fb0);
}
