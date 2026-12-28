/* js/marathon/marathon.js – EW-Marathon: Oberfläche (09.12.2026, Lenny; Vorlage „EW-Marathon“ auf dem Design-Canvas, Gestaltung DESIGN.md „EW-Marathon“).
   Start (diese Woche, Etappen, Rangliste), Bereit-Seite vor jeder Etappe, Runden (die normalen Modi mit Haken: recogHard mit D.mt, findSub mit FFPRE/FFMT,
   progn mit {mt}, blitz mit opt.mt; seit 09.12.2026 abends auch Blitz und die Musterfrage wie im normalen Modus), Ergebnis mit Rangliste, Archiv, Dialog beim Verlassen, Fortsetzen nach Neuladen, Gast nach der Anmeldung
   eintragen, Ergebnis teilen. Wertung nur auf dem Server (Edge Function marathon, Logik js/marathon/wertung.js); hier werden Punkte nur angezeigt.
   localStorage waveChecker.marathon: {week, act (Lauf offen), claim (Gast), pts, time, fin, claimed, go (nach der Anmeldung öffnen)}. */
const EWM={s:null,on:false,i:-1,X:null,q:Promise.resolve(),err:null,fails:0,last:null,lastTry:null,board:null,busy:false,wx:null,hold:false,auto:0};
const EWMKEY='waveChecker.marathon';
const ewmLoc=()=>{try{return JSON.parse(localStorage.getItem(EWMKEY))||{}}catch(_){return{}}};
const ewmLocSet=o=>{try{localStorage.setItem(EWMKEY,JSON.stringify({...ewmLoc(),...o}))}catch(_){}};
// Namen der Etappen (Modus, Schwierigkeit)
const EWMMODE={recog:['Muster erkennen','Schwer'],find:['Fehler finden','Schwer'],blitz:['Blitz-Erkennen','Mittel'],progn:['Wie geht es weiter?','Leicht']};
const ewmKw=wk=>t('KW {0}',+String(wk||'').slice(-2));
const ewmFmt=n=>Number(n||0).toLocaleString(LOC);
// „endet in 4 Tagen“ (Startseite und Start)
function ewmEnds(end){const d=end-Date.now(),day=Math.floor(d/864e5);if(d<=0)return t('beendet');
 return day>=2?t('endet in {0} Tagen',day):day===1?t('endet morgen'):t('endet heute')}
// „5 Charts · 100 Punkte je Chart“ bzw. Blitz „1 Runde mit 10 Charts · bis zu 200 Punkte“ (seit 09.12.2026 abends ein ganzer Durchgang, seit 11.12.2026 10 statt 20 Charts, MT_CFG.blitzN)
const ewmSize=e=>e.m==='blitz'?t('1 Runde mit {0} Charts',MT_CFG.blitzN):e.n===1?t('1 Chart'):t('{0} Charts',e.n);
const ewmPer=e=>e.m==='blitz'?t('bis zu {0} Punkte',MT_CFG.pkt[e.m]):t('{0} Punkte je Chart',MT_CFG.pkt[e.m]);
const ewmDur=ms=>{const s=Math.round((ms||0)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

// ---- Server
async function ewmApi(action,x){await cmAuth();if(action==='start')await nsOffReg();const sb=await cmSb();let r; // nsOffReg: Gast-Lauf auf einem Admin-Gerät zählt nicht (18.12.2026)
 try{r=await sb.functions.invoke('marathon',{body:{action,...(x||{})},region:'eu-central-1'})}catch(e){throw new Error('network')}
 if(r.error){let j=null;try{j=await r.error.context.json()}catch(_){}const st=r.error.context&&r.error.context.status;
  const e=new Error(j&&j.error||(st===404||j&&j.code==='NOT_FOUND'?'not_configured':r.error.message||'error'));if(/failed to send|fetch/i.test(e.message))e.message='network';throw e}
 const d=r.data;if(d&&d.week){EWM.s=d;ewmSync(d)}return d}
// Stand im Browser merken (Fortsetzen nach Neuladen, Gast-Ergebnis bis Sonntag, Schlüssel zum Eintragen)
function ewmSync(d){const l=ewmLoc(),run=d.run,same=l.week===d.week;
 ewmLocSet({week:d.week,end:d.end,act:!!(run&&run.state==='run'),claim:run&&run.claim||(same?l.claim:null),claimed:same?l.claimed:false,go:same?l.go:false,place:same?l.place:null,n:same?l.n:null,
  pts:run&&!d.rep?run.points:d.result?d.result.points:same?l.pts:null,time:run&&!d.rep?run.time:d.result?d.result.time:same?l.time:null, // Wiederholung (Admin): Startseite zeigt den gewerteten Durchgang
 fin:!!(run&&run.state!=='run'||d.result)})}
const ewmErr=e=>{const m=String(e&&e.message||e);return m==='network'?t('Keine Verbindung. Prüfe dein Internet und versuche es erneut.'):
 /mt_used/.test(m)?t('Du hast den Marathon dieser Woche schon gespielt.'):/not_configured|Could not find/.test(m)||e&&e.code==='PGRST202'?t('Der EW-Marathon ist auf dem Server noch nicht eingerichtet.'):t('Das hat nicht geklappt. Versuche es erneut.')};

// ---- Einstieg
function marathon(){EWM.on=true;document.body.classList.add('ewm-on');window.scrollTo(0,0);
 if(!CM_ON){$('#view').innerHTML='<div class="ewm card"><p>'+t('Der EW-Marathon braucht die Community. Sie ist gerade ausgeschaltet.')+'</p></div>';return}
 $('#view').innerHTML=ewmHead('start')+'<div class="ewm card"><p class="mut">'+t('Lädt …')+'</p></div>';
 ewmApi('state',{resume:true}).then(()=>ewmShow()).catch(e=>ewmFail(e,marathon))}
function ewmFail(e,retry){ewmHeadOff();$('#view').innerHTML='<div class="ewm card"><p class="bad">'+esc(ewmErr(e))+'</p><button class="p" id="ewmre">'+t('Erneut versuchen')+'</button></div>';$('#ewmre').onclick=retry}
// Welcher Bildschirm? Kein Lauf → Start, Lauf offen → Bereit bzw. nächste Runde, fertig/beendet bzw. eingetragen → Ergebnis
function ewmShow(){const d=EWM.s,run=d&&d.run;
 if(run&&run.state==='run')return run.ready?ewmPlay(run.rounds.length):ewmReady();
 if(run||d.result||(ewmLoc().fin&&ewmLoc().week===d.week))return ewmEnd();
 ewmStart()}
const ewmRun=()=>EWM.s&&EWM.s.run&&EWM.s.run.state==='run';

// ---- Kopf: „EW-MARATHON · KW 50“, Titel, vier Balken (fertig grün, aktuell blau); in Runden Modus · Stufe, Runde x / y, Punkte gesamt
function ewmHead(kind,o){o=o||{};const d=EWM.s,run=d&&d.run,st=run?run.stage:0,done=!!(run&&run.state!=='run');
 const title=kind==='start'?t('Wochen-Marathon'):kind==='ready'?t('Bereit?'):kind==='end'?t('Dein Ergebnis'):kind==='arch'?t('Archiv'):t(EWMMODE[o.m][0]);
 const bars=MT_CFG.etappen.map((e,s)=>'<i class="'+(done||s<st?'ok':s===st&&kind!=='start'?'cur':'')+'"></i>').join('');
 let h='<div class="ewmh" id="ewmh"><p class="kick">'+t('EW-MARATHON · {0}',ewmKw(d&&d.week||mtWeek().id).toUpperCase())+'</p><h2>'+title+'</h2><div class="ewmbars" aria-hidden="true">'+bars+'</div>';
 if(kind==='play'){const x=MT_LIST[o.i],n=MT_CFG.etappen[x.s].n;
  h+='<div class="ewmrow"><span>'+t(EWMMODE[x.m][0])+' · '+t(EWMMODE[x.m][1])+'</span><span>'+t('Runde {0} / {1}',x.j+1,n)+'</span></div><p class="ewmsum">'+t('Punkte gesamt')+' <b id="ewmpts">'+ewmFmt(run?run.points:0)+'</b></p>'}
 return h+'</div>'}
// Kopf über einer Runde: eigenes Element vor #view (die Modi bauen #view selbst neu auf)
function ewmHeadPlay(i){ewmHeadOff();const v=$('#view');v.insertAdjacentHTML('beforebegin',ewmHead('play',{i,m:MT_LIST[i].m}))}
function ewmHeadOff(){const h=document.querySelector('main > #ewmh');if(h)h.remove()}
function ewmOff(){EWM.on=false;EWM.i=-1;FFMT=null;document.body.classList.remove('ewm-on');ewmHeadOff();ewmUnlock()}

// ---- Startseite des Marathons
function ewmStart(){ewmHeadOff();const d=EWM.s,l=ewmLoc();
 const stages=MT_CFG.etappen.map((e,s)=>'<li><span class="ewmn">'+(s+1)+'</span><span><b>'+t(EWMMODE[e.m][0])+'</b><br><span class="mut">'+t(EWMMODE[e.m][1])+' · '+ewmSize(e)+' · '+ewmPer(e)+'</span></span></li>').join('');
 $('#view').innerHTML=ewmHead('start')+'<div class="ewm"><div class="card ewmweek"><p class="kick">'+t('Diese Woche')+'</p><p class="ewmend">'+esc(ewmEnds(d.end))+' · '+t('Mo 0 Uhr')+'</p>'+
  '<ol class="ewmst">'+stages+'</ol><p class="mut">'+t('Alle spielen dieselben 12 Charts. Ein Versuch pro Woche, die Etappen laufen hintereinander. Vor jeder Etappe bestätigst du, dass du bereit bist.')+'</p>'+
  (d.guest?'<p class="mut ewmgh">'+t('Du spielst als Gast. Dein Ergebnis kommt erst nach der Anmeldung in die Rangliste.')+'</p>':'')+
  '<button class="p ewmgo" id="ewmgo">'+t('Marathon starten')+'</button></div><div id="ewmb"></div><p><button id="ewmar" class="ewmlink">'+t('Archiv vergangener Wochen')+'</button></p></div>';
 $('#ewmgo').onclick=()=>{if(EWM.busy)return;EWM.busy=true;$('#ewmgo').disabled=true;ewmApi('start').then(()=>{EWM.busy=false;ewmShow()}).catch(e=>{EWM.busy=false;ewmFail(e,marathon)})};
 $('#ewmar').onclick=ewmArchive;ewmBoardLoad()}

// ---- Bereit-Seite vor jeder Etappe (Pause, so lange man will; die Zeit läuft erst ab der ersten Runde)
function ewmReady(){if(typeof einMtReady==='function'&&einMtReady())return; // erste Runde nach der Einstufung D: nach Etappe 1 die Karte „erste Runde geschafft“ (20.12.2026)
 ewmHeadOff();const run=EWM.s.run,s=run.stage,e=MT_CFG.etappen[s],prev=s?MT_CFG.etappen[s-1]:null;
 $('#view').innerHTML=ewmHead('ready')+'<div class="ewm"><div class="card ewmrd">'+(prev?'<p class="ok ewmdone">'+t('✓ Etappe {0} geschafft: {1}',s,t(EWMMODE[prev.m][0]))+'</p>':'')+
  '<p class="kick">'+t('ETAPPE {0} VON {1}',s+1,MT_CFG.etappen.length)+'</p><h2>'+t(EWMMODE[e.m][0])+'</h2><p class="mut">'+t(EWMMODE[e.m][1])+' · '+ewmSize(e)+'</p>'+
  '<p class="ewmsofar">'+t('Bisher: {0} Punkte',ewmFmt(run.points))+'</p><p class="mut">'+t('Nimm dir eine Pause, so lange du willst. Die Zeit läuft erst, wenn du bereit bist.')+'</p>'+
  '<button class="p ewmgo" id="ewmok">'+t('Ich bin bereit')+'</button></div></div>';
 $('#ewmok').onclick=()=>{if(EWM.busy)return;EWM.busy=true;$('#ewmok').disabled=true;ewmApi('ready',{stage:s}).then(()=>{EWM.busy=false;ewmShow()}).catch(e=>{EWM.busy=false;ewmFail(e,()=>ewmApi('state').then(ewmShow).catch(x=>ewmFail(x,marathon)))})};
 window.scrollTo(0,0)}

// ---- Runde i spielen: beim Server öffnen (Zeit läuft), dann den Modus mit der Runde aus dem Wochen-Seed starten
function ewmPlay(i){ewmUnlock(); // neue Runde immer bedienbar, auch wenn ein spätes Rundenende der vorigen gesperrt hätte (14.12.2026)
 const d=EWM.s;EWM.i=i;EWM.fails=0;EWM.wx=null;EWM.hold=false;clearTimeout(EWM.auto);EWM.last=null;EWM.err=null;EWM.q=Promise.resolve();EWM.X=mtGen(d.week,i);const X=EWM.X;
 if(EWM.ns!==d.week+':'+i){EWM.ns=d.week+':'+i;nsHit('r:marathon')} // Nutzungsstatistik: eine Marathon-Runde (18.12.2026; Neuversuch nach Fehler zählt nicht doppelt)
 ewmApi('open',{i}).then(()=>{if(EWM.i!==i)return;
  if(X.m==='recog')recogHard({mt:{tryR:ewmTry},P:X.P,R:X.R,no:0,tries:0,tips:0,z:null,sel:[],fb:'',save(){},solvedNow(){},finish(){}});
  else if(X.m==='find'){const go=()=>{if(EWM.i!==i)return;FFPRE=X.G;FFMT={send:ewmFind};findSub(X.key,'schwer');ewmAfter(i)};if(FFJ)go();else return ffLoad().then(ok=>ok?go():ewmFail(new Error('network'),()=>ewmPlay(i)))}
  else if(X.m==='blitz')blitz({id:'mt',name:t('Alle Muster'),keys:X.pool,mt:{X,end:sels=>ewmTry({sels},0,true)}},MT_CFG.blitzLv); // normaler Ablauf (09.12.2026 abends)
  else progn({mt:{P:X.P,R:X.R,cut0:X.cut0,tryR:ewmTry}},'leicht');
  ewmAfter(i)}).catch(e=>ewmFail(e,()=>ewmApi('state').then(ewmShow).catch(x=>ewmFail(x,marathon))))}
// nach dem Start eines Modus: Kopf, kein Tutorial, kein „← Zurück“ in die Spielmodi
function ewmAfter(i){EWM.on=true;document.body.classList.add('ewm-on');ewmHeadPlay(i);TUTCTX=null;SCR=null;backSync();window.scrollTo(0,0)}
// Antwort an den Server (Muster erkennen, Wie geht es weiter?, Blitz). Die Anzeige im Modus prüft lokal mit derselben Logik; Punkte kommen vom Server.
// Richtig oder dritter Fehlversuch (Blitz: ganzer Durchgang in einer Antwort) beendet die Runde. more = richtig, aber es folgt noch ein Schritt
// (Muster erkennen: „Welches Muster genau?“, die Antwort darauf kommt mit a.b und beendet die Runde).
// end = Runde sofort beenden („Ich weiß nicht“ in Wie geht es weiter?, seit 11.12.2026): falsch, danach geht es nach EWMAUTO ms von selbst weiter
function ewmTry(a,tips,okLocal,more,end){const i=EWM.i,body={i,a,tips:tips|0};EWM.lastTry=body;
 EWM.q=EWM.q.then(()=>ewmApi('try',body)).then(d=>{EWM.last=d.verdict;ewmPts()},e=>{EWM.err=e});
 const fin=end||(okLocal?!more:MT_LIST[i].m==='blitz'||++EWM.fails>=MT_CFG.versuche);if(fin)setTimeout(()=>ewmRoundEnd(i,okLocal,'',end?EWMAUTO:0),0)}
const EWMAUTO=5000;
// ---- „Kurze Erklärung“ in der Ergebnis-Karte (28.12.2026, Lenny): statt „Warum? Regel ansehen →“, ausklappbar auf derselben Seite, höchstens drei Sätze:
// was in diesem Chart passiert, was die Regel sagt. Nach richtiger Antwort zu, nach falscher bzw. übersprungener offen (open). Blitz hat keine.
// <details>/<summary>: Tastatur und Screenreader ohne Zusatz, ewmLock sperrt es nicht. EWM.wx = vom Spieler gewählter Zustand (bleibt beim Neuzeichnen).
const ewmWhy=(h,open)=>h?'<details class="ewmwhy"'+(open?' open':'')+'><summary>'+t('Kurze Erklärung')+'</summary><div>'+h+'</div></details>':'';
// letzter Fehlversuch der Runde? (Muster erkennen, Wie geht es weiter?; nach ewmTry)
const ewmLast=()=>EWM.fails>=MT_CFG.versuche;
// vorhandene Rückmeldung nach dem letzten Fehlversuch: Überschrift bleibt, der Text darunter wird die Erklärung (ohne Knöpfe)
const ewmFailWhy=h=>ewmLast()?String(h).replace(/^(<p class="bad">[\s\S]*?<\/p>)([\s\S]+)$/,(_,a,b)=>a+ewmWhy(b.replace(/<button[\s\S]*?<\/button>/g,''),true)):h;
// die ersten n Sätze eines (schon übersetzten) Texts
const ewmKurz=(s,n)=>(String(s).match(/[\s\S]*?[.!?](?=\s+[A-ZÄÖÜ(]|\s*$)/g)||[String(s)]).slice(0,n).join('');
// Regel nennen und mit ihrem vorhandenen Text erklären; w = Welle, wenn es um deren Subwellen geht
const ewmRegel=(r,w)=>'<p>'+(w?satz('In den Subwellen von Welle {0} geht es um die Regel „{1}“.',w,mt(r.name)):satz('Es geht um die Regel „{0}“.',mt(r.name)))+'</p><p>'+esc(ewmKurz(tx(mt(r.ex)),2))+'</p>';
// Tipp auf „Kurze Erklärung“: Zustand merken, automatisches Weiter anhalten (dann nur noch über „Weiter“), Text ins Bild holen
document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.ewmwhy>summary');if(!s)return;
 EWM.hold=true;clearTimeout(EWM.auto);document.querySelectorAll('#view .ewmauto').forEach(x=>x.remove());
 setTimeout(()=>{const d=s.parentNode,f=$('#view #fb');EWM.wx=d.open;if(f)STEP.fb=f.innerHTML;if(d.open)stepFocus(d,{chart:false,force:true})},0)});
const ewmPts=()=>{const b=$('#ewmpts');if(b&&EWM.s.run)b.textContent=ewmFmt(EWM.s.run.points)};
// Rundenende: auf den Server warten, Ergebnis unter den Chart, Bedienung sperren, „Weiter“
async function ewmRoundEnd(i,okLocal,html,auto){await EWM.q;if(EWM.i!==i)return;
 const v=EWM.s.run&&EWM.s.run.rounds[i];
 if(EWM.err||!v||v.open){ // Verbindung weg: Stand holen, Antwort ggf. noch einmal schicken
  const box=ewmResBox();box.innerHTML='<p class="bad">'+esc(ewmErr(EWM.err||'network'))+'</p><button class="p" id="ewmrt">'+t('Erneut versuchen')+'</button>';
  $('#ewmrt').onclick=()=>{EWM.err=null;EWM.q=ewmApi('state').then(d=>{const r=d.run&&d.run.rounds[i];if(r&&r.open&&EWM.lastTry)return ewmApi('try',EWM.lastTry).then(x=>{EWM.last=x.verdict})}).then(ewmPts,e=>{EWM.err=e});ewmRoundEnd(i,okLocal,html,auto)};return}
 const X=EWM.X,ok=v.r==='ok'||v.r==='half';
 // Seit 14.12.2026 (Lenny: alte Leiste blieb verblasst stehen und überlagerte „+80 Punkte“, „Zum Ergebnis“, „Nächster Chart“): Die Leiste des Modus
 // verschwindet ganz (#view.ewmlock .dock), unten steht nur die Ergebnis-Leiste #ewmbar mit Punkten, optional „Tatsächlichen Verlauf zeigen“ und
 // genau einem Weiter-Knopf. Sie liegt außerhalb von #view, damit sie bleibt, wenn der Modus neu zeichnet (Verlauf zeigen). Lösungstext als Karte darunter.
 // Seit 17.12.2026 (Lenny) kein eigenes Feld „Generiert wurde“ mehr: Muster erkennen nennt das Muster in seiner Ergebnis-Box; nur ungelöste
 // Runden (drei Fehlversuche, Überspringen) nennen es klein in der Leiste unten.
 const gen=X.m==='recog'&&!ok?'<p class="mut ewmgen">'+t('Generiert wurde: {0}',esc(t(X.P.title)))+'</p>':'';
 let box=$('#ewmres');if(html){box=ewmResBox();box.innerHTML=html}else if(box){box.remove();box=null}
 const rl=$('#view #real'),real=!!(rl&&!rl.disabled&&!rl.hidden);
 ewmBar((ok?'<p class="ok ewmp">'+t('+{0} Punkte',ewmFmt(v.p))+'</p>':'<p class="bad ewmp">'+t('Nicht gelöst · 0 Punkte')+'</p>')+gen+
  (real?'<button id="ewmreal">'+t('Tatsächlichen Verlauf zeigen')+'</button>':'')+ewmNextBtn());
 stepTrim();ewmLock();ewmPts();$('#ewmnx').onclick=ewmNext; // stepTrim: kein leerer Platz unter dem Ergebnis (17.12.2026)
 if(real)$('#ewmreal').onclick=()=>{const r=$('#view #real');$('#ewmreal').disabled=true;if(r){r.disabled=false;r.click();const w=$('#view .ewmwhy');if(w&&EWM.wx!==null)w.open=EWM.wx}};
 if(auto&&!EWM.hold){const nb=$('#ewmnx');EWM.auto=setTimeout(()=>{if(nb.isConnected&&!nb.disabled)nb.click()},auto)}if(box)setTimeout(()=>stepFocus(box),60)} // zentrale Hilfe (17.12.2026)
function ewmBar(h){let b=$('#ewmbar');if(!b){($('main')||document.body).insertAdjacentHTML('beforeend','<div class="dock ewmbar" id="ewmbar" role="status"></div>');b=$('#ewmbar')}b.innerHTML=h;return b}
function ewmResBox(){let b=$('#ewmres');if(!b){$('#view').insertAdjacentHTML('beforeend','<div class="card ewmres" id="ewmres" role="status"></div>');b=$('#ewmres')}return b}
// „Weiter“: nächste Runde, nächste Etappe (Bereit-Seite) oder Ergebnis
function ewmNextBtn(){const run=EWM.s.run;return '<button class="p ewmgo" id="ewmnx">'+(run.state!=='run'?t('Zum Ergebnis'):!run.ready?t('Weiter zur nächsten Etappe'):t('Weiter'))+'</button>'}
function ewmNext(){ewmUnlock();ewmShow()}
// Bedienung der Runde sperren (Chart, Leisten, Knöpfe), Ergebnis-Karte und „Kurze Erklärung“ (summary, kein button) bleiben bedienbar
function ewmLock(){const v=$('#view');v.classList.add('ewmlock');v.querySelectorAll('button,textarea,input').forEach(b=>{if(!b.closest('#ewmres'))b.disabled=true})}
const ewmUnlock=()=>{$('#view').classList.remove('ewmlock');const b=$('#ewmbar');if(b)b.remove()};

// ---- „Fehler finden“ Schwer im Marathon (Haken in goHard, js/modi/fehler-finden.js): erst der Server sagt, ob erkannt
function ewmFind(a){const i=EWM.i,body={i,a,tips:0};EWM.lastTry=body;
 return ewmApi('try',body).then(d=>{EWM.last=d.verdict;ewmPts();return d.verdict})}
// vom Modus aufgerufen, wenn die Runde fertig ist (html = Lösung, die der Modus zeigt)
function ewmFindEnd(html,auto){const i=EWM.i;EWM.q=Promise.resolve();ewmRoundEnd(i,false,html,auto)} // auto: „Überspringen“ geht von selbst weiter (14.12.2026)

// ---- Ergebnis mit Rangliste
function ewmEnd(){ewmHeadOff();const d=EWM.s,run=d.run,l=ewmLoc(),res=d.result,quit=run&&run.state==='quit',rep=!!d.rep;
 const pts=run?run.points:res?res.points:l.pts||0,time=run?run.time:res?res.time:l.time||0;
 // Admin (17.12.2026, Lenny): „Erneut spielen“; eine Wiederholung zeigt ihre Punkte, die Rangliste behält den ersten Durchgang
 const adm=d.again?'<div class="ewmadm"><p class="mut">'+(rep?t('Wiederholung als Admin: zählt nicht für die Rangliste. Dort steht dein erster Durchgang ({0} Punkte).',ewmFmt(res?res.points:0)):
   t('Als Admin kannst du den Marathon beliebig oft spielen. Nur dein erster Durchgang zählt für die Rangliste.'))+'</p><button class="p" id="ewmagain">'+t('Erneut spielen')+'</button></div>':'';
 $('#view').innerHTML=ewmHead('end')+'<div class="ewm"><div class="card ewmfin"><p class="kick">'+(quit?t('MARATHON BEENDET'):t('MARATHON GESCHAFFT'))+'</p><p class="ewmbig">'+ewmFmt(pts)+'</p>'+
  '<p class="ewmplace" id="ewmplace">'+t('Punkte')+' · '+t('Zeit {0}',ewmDur(time))+'</p>'+adm+
  (d.guest?'<div class="ewmguest"><p>'+t('Du spielst als Gast. Melde dich an, damit dein Ergebnis in der Rangliste eingetragen wird. Es bleibt bis Sonntag gespeichert.')+'</p><button class="p" id="ewmlogin">'+t('Anmelden und eintragen')+'</button></div>':'')+
  '<p><button id="ewmshare">'+t('Ergebnis teilen')+'</button></p></div><div id="ewmb"></div><p><button id="ewmar" class="ewmlink">'+t('Archiv vergangener Wochen')+'</button></p></div>';
 const lg=$('#ewmlogin');if(lg)lg.onclick=()=>{ewmLocSet({go:true});ewmOff();cmGo('login')};
 $('#ewmshare').onclick=()=>ewmShare(rep&&res?res.points:pts);$('#ewmar').onclick=ewmArchive;
 const ag=$('#ewmagain');if(ag)ag.onclick=()=>{if(EWM.busy)return;EWM.busy=true;ag.disabled=true;ewmApi('start').then(()=>{EWM.busy=false;ewmShow()}).catch(e=>{EWM.busy=false;ewmFail(e,marathon)})};
 ewmBoardLoad({pts,time,guest:d.guest&&!res}).then(b=>{const p=$('#ewmplace');if(!p||!b||rep)return;const me=b.mine;
  if(me&&!(d.guest&&!res))ewmLocSet({place:me.place,n:b.n}); // Platz für die Startseite (ewmHeroHtml)
  if(me)p.textContent=d.guest&&!res?t('Punkte · damit wärst du auf Platz {0} von {1}',me.place,b.n+1):t('Punkte · Platz {0} von {1}',me.place,b.n)})}
// Rangliste laden und zeigen. mine = eigene Zeile (Gast: gestrichelt an der Stelle, an der er stünde)
async function ewmBoardLoad(g){const box=$('#ewmb');if(!box)return null;box.innerHTML='<div class="card ewmbd"><p class="mut">'+t('Rangliste lädt …')+'</p></div>';
 let b;try{b=await cmRpc('marathon_board',{p_week:EWM.s.week,p_limit:100})}catch(e){if($('#ewmb'))$('#ewmb').innerHTML='<div class="card ewmbd"><p class="mut">'+esc(ewmErr(e))+'</p></div>';return null}
 if(!$('#ewmb'))return null;EWM.board=b;b.mine=b.me||null;if(b.me)ewmNameSync(b.me);
 if(g&&g.guest){const place=1+b.rows.filter(r=>r.points>g.pts||(r.points===g.pts&&r.time<g.time)).length;b.mine={place,guest:true,points:g.pts,time:g.time}}
 $('#ewmb').innerHTML=ewmBoardHtml(b,t('Rangliste {0}',ewmKw(b.week)));if(EWM.toBoard){EWM.toBoard=false;stepFocus($('#ewmb'),{chart:false,force:true})}return b} // toBoard: nach der Namenswahl die Rangliste zeigen
// ---- Namen in der Rangliste (24.12.2026, Lenny). _mt_name liefert @Name, sonst den Anzeigenamen, sonst „Mitglied“ (Konto ganz ohne Namen): dafür steht
// dezent „Ohne Namen“. Wer selbst in der Rangliste steht und keinen @Namen hat, sieht darüber den Hinweis mit „Namen wählen“ (freiwillig, vorhandene
// Namenswahl dmHandle), auf der Startseite klein im blauen Kasten (ewmHeroHtml). Gäste sehen beides nie.
const ewmNm=n=>n==='Mitglied'?'<span class="ewmnn">'+t('Ohne Namen')+'</span>':cmuH(n);
const ewmNmBtn=(cls,back)=>'<div class="'+cls+'"><p>'+t('Wähle deinen @Namen, damit du in der Rangliste zu erkennen bist.')+'</p><button class="ewmnb" onclick="ewmNameGo(\''+esc(back)+'\')">'+t('Namen wählen')+'</button></div>';
// back = wohin danach: '' Rangliste dieser Woche, 'home' Startseite, sonst die Vorwoche (z. B. 2026-W51) im Archiv
function ewmNameGo(back){ewmOff();CMS.hdAsked=true;CMS.sheet=null;$('#menu').hidden=false;dmHandle('first',{mt:back});SCR='cm';backSync()}
function ewmNameBack(back){CMS.v='list';if(back==='home')return home();EWM.toBoard=!back;if(!back)return marathon();
 EWM.on=true;document.body.classList.add('ewm-on');SCR=null;ewmArchive().then(()=>ewmArchWeek(back));backSync()}
// Name auf einem anderen Gerät gewählt: Merker im Browser nachziehen, sonst bliebe der Hinweis auf der Startseite stehen
function ewmNameSync(me){const a=rkAcct();if(!a||a.handle||a.id!==me.user||me.name[0]!=='@')return;try{localStorage.setItem(CM_ME,JSON.stringify({...a,handle:me.name.slice(1)}))}catch(_){}rkBtn()}
function ewmBoardHtml(b,title){const me=b.mine,rows=b.rows.slice();
 let list=rows.slice(0,10);if(me&&me.guest)list.splice(Math.min(me.place-1,list.length),0,me);
 const row=r=>'<li class="'+(r.guest?'me guest':me&&!me.guest&&r.user===me.user?'me':'')+'"><span class="ewmpl m'+(r.place<=3?r.place:0)+'">'+r.place+'</span><span class="ewmnm">'+(r.guest?t('Du (Gast, nicht eingetragen)'):ewmNm(r.name))+'</span><span class="ewmps">'+ewmFmt(r.points)+'</span></li>';
 let h=(me&&!me.guest&&me.name[0]!=='@'?ewmNmBtn('ewmnh',b.live?'':b.week):'')+'<div class="card ewmbd"><div class="ewmbt"><b>'+title+'</b><span class="mut">'+(b.n===1?t('1 Teilnehmer'):t('{0} Teilnehmer',b.n))+'</span></div>';
 if(!list.length)return h+'<p class="mut">'+t('Noch niemand eingetragen. Sei die oder der Erste!')+'</p></div>';
 h+='<ol class="ewmlist">'+list.map(row).join('')+'</ol>';
 if(me&&!me.guest&&me.place>10)h+='<p class="mut ewmdots">…</p><ol class="ewmlist">'+row(me)+'</ol>';
 return h+'</div>'}

// ---- Archiv vergangener Wochen
async function ewmArchive(){ewmHeadOff();$('#view').innerHTML=ewmHead('arch')+'<div class="ewm"><p><button class="bk" id="ewmbk">'+t('← EW-Marathon')+'</button></p><div id="ewmal" class="card"><p class="mut">'+t('Lädt …')+'</p></div></div>';
 $('#ewmbk').onclick=()=>ewmShow();let w;try{w=await cmRpc('marathon_weeks',{p_limit:20})}catch(e){$('#ewmal').innerHTML='<p class="mut">'+esc(ewmErr(e))+'</p>';return}
 if(!$('#ewmal'))return;
 $('#ewmal').innerHTML=w.length?w.map(x=>'<button class="ewmwk" data-wk="'+esc(x.week)+'"><b>'+ewmKw(x.week)+' · '+esc(x.week.slice(0,4))+'</b><span class="mut">'+(x.n===1?t('1 Teilnehmer'):t('{0} Teilnehmer',x.n))+'</span><span class="ewmtop">'+
  (x.top||[]).map(r=>'<span class="ewmpl m'+r.place+'">'+r.place+'</span> '+ewmNm(r.name)).join(' ')+'</span></button>').join(''):'<p class="mut">'+t('Noch keine abgeschlossene Woche.')+'</p>';
 document.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>ewmArchWeek(b.dataset.wk))}
async function ewmArchWeek(wk){let r;try{r=await cmRpc('marathon_board',{p_week:wk,p_limit:100})}catch(e){return toast(esc(ewmErr(e)))}
  if(!$('#ewmal'))return;r.mine=r.me||null;$('#ewmal').outerHTML='<div id="ewmal">'+ewmBoardHtml(r,t('Rangliste {0}',ewmKw(wk)+' · '+wk.slice(0,4)))+'</div>'}

// ---- Verlassen während des Marathons: Dialog „Marathon wirklich beenden?“ (Zurück, Hauptmenü, Logo, Tab-Leiste, Rang-Symbol)
const EWMNAV='#menu,#back,.logo,#tabs button,#tabs a,#rkb,.bk:not(#ewmbk)';
document.addEventListener('click',e=>{if(!EWM.on)return;const b=e.target.closest&&e.target.closest(EWMNAV);if(!b||b.closest('.ewmdlg'))return;
 if(!ewmRun()){ewmOff();return} // nach dem Ende frei
 e.preventDefault();e.stopImmediatePropagation();ewmAsk(()=>b.click())},true);
function ewmAsk(after){if($('.ewmdlg'))return;
 document.body.insertAdjacentHTML('beforeend','<div class="ewmdlg" role="dialog" aria-modal="true" aria-labelledby="ewmdt"><div class="ewmdc"><h2 id="ewmdt">'+t('Marathon wirklich beenden?')+'</h2><p>'+t('Ein Wiederbeitritt ist nicht möglich.')+'</p>'+
  '<p class="mut">'+t('Deine Punkte bis hierhin zählen, die laufende Runde zählt als falsch.')+'</p><p class="ewmdb"><button class="p" id="ewmstay">'+t('Weiterspielen')+'</button><button id="ewmquit">'+t('Beenden')+'</button></p></div></div>');
 const close=()=>{const x=$('.ewmdlg');if(x)x.remove();document.removeEventListener('keydown',key,true)},key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
 document.addEventListener('keydown',key,true);$('#ewmstay').onclick=close;$('#ewmstay').focus();
 $('#ewmquit').onclick=()=>{$('#ewmquit').disabled=true;EWM.i=-1;ewmApi('quit').then(()=>{close();ewmUnlock();EWM.on=true;ewmEnd()}).catch(e=>{close();toast(esc(ewmErr(e)))})}}

// ---- Fortsetzen nach Neuladen bzw. nach der Anmeldung (aus js/start.js)
function ewmBoot(){const l=ewmLoc();if(!CM_ON||!l.week||l.week!==mtWeek().id)return;if(l.act)marathon()}
// Gast hat gespielt und meldet sich an (cmMeSave): Ergebnis eintragen, gleiche Woche, einmal
let EWMCL=false;
// Wird das Gast-Ergebnis nach der Anmeldung gleich eingetragen und danach die Rangliste gezeigt? (cmAfterLogin, cmList)
const ewmGoSoon=()=>{const l=ewmLoc();return !!(l.go&&l.claim&&!l.claimed&&l.week===mtWeek().id)};
function ewmClaimSoon(){const l=ewmLoc();if(EWMCL||!l.claim||l.claimed||l.week!==mtWeek().id)return;EWMCL=true;
 ewmApi('claim',{claim:l.claim}).then(()=>{ewmLocSet({claimed:true});toast(esc(t('Dein Marathon-Ergebnis ist in der Rangliste eingetragen.')));
  if(ewmLoc().go){ewmLocSet({go:false});marathon()}}).catch(e=>{if(/mt_claim|mt_week/.test(e.message))ewmLocSet({claim:null});else EWMCL=false})}

// ---- Ergebnis teilen: Karte mit Punkten, Platz und KW in der Sprache des Teilenden
async function ewmShare(pts){const b=EWM.board,me=b&&b.mine,wk=EWM.s.week,W=1080,H=1080,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#1E5EFF');g.addColorStop(1,'#1238C9');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle='rgba(255,255,255,.12)';for(let k=0;k<6;k++){x.beginPath();x.arc(W*(.15+.15*k),H*(.75-(k%2)*.12),8,0,7);x.fill()}
 x.fillStyle='#fff';x.textAlign='center';x.font='700 44px "Bricolage Grotesque",system-ui,sans-serif';x.fillText(t('EW-MARATHON · {0}',ewmKw(wk).toUpperCase())+' · '+wk.slice(0,4),W/2,190);
 x.font='800 240px "Bricolage Grotesque",system-ui,sans-serif';x.fillText(ewmFmt(pts),W/2,520);
 x.font='500 56px "DM Sans",system-ui,sans-serif';x.fillText(t('Punkte'),W/2,600);
 if(me){x.font='700 64px "DM Sans",system-ui,sans-serif';x.fillText(me.guest?t('Platz {0} von {1}',me.place,b.n+1):t('Platz {0} von {1}',me.place,b.n),W/2,730)}
 x.font='500 40px "DM Sans",system-ui,sans-serif';x.fillText(t('Wave Checker · Elliott-Wellen'),W/2,960);
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),name='ew-marathon-'+wk+'.png',txt=t('Ich habe im EW-Marathon ({0}) {1} Punkte geholt.',ewmKw(wk),ewmFmt(pts));
 window.EWMSHARE={txt,name}; // Testzugriff
 try{const f=new File([blob],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:txt,url:shareUrl()});return}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();toast(esc(t('Bild gespeichert')))}

// ---- Hauptteil des Startseiten-Kastens (seit 09.12.2026 abends, Lenny: Marathon und Tagesaufgabe in einem blauen Kasten, heroHtml in
// js/ui/startseite.js): KW, Status (offen / läuft / gespielt mit Punkten und Platz), Countdown bis Montag 0 Uhr, Knopf. Stand aus dem Browser.
// Vorher eigene Kachel .ewmtile ohne CSS: die Zeilen klebten aneinander („1.390 Punkteendet in 4 Tagen“).
function ewmHeroHtml(){const a=rkAcct(),w=mtWeek(),l=ewmLoc(),mine=l.week===w.id,st=mine&&l.act?'run':mine&&l.fin?'fin':'';
 const sub=st==='fin'?(l.place?t('Platz {0} von {1}',l.place,l.n):t('Ergebnis in der Rangliste')):st==='run'?t('Mach dort weiter, wo du aufgehört hast.'):t('4 Etappen · bis zu {0} Punkte',ewmFmt(MT_MAX));
 return '<div class="hmt" data-g="marathon"><p class="hk">'+t('EW-MARATHON · {0}',ewmKw(w.id).toUpperCase())+'</p>'+
  '<p class="hmh">'+(st==='fin'?t('✓ Gespielt · {0} Punkte',ewmFmt(l.pts)):st==='run'?t('Dein Marathon läuft'):t('12 Charts, eine Rangliste'))+'</p>'+
  '<p class="hms">'+sub+'</p><p class="hmd">'+ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')+'<span>'+esc(ewmEnds(w.end))+'</span></p>'+
  '<button class="p hmb" id="hmgo" onclick="marathon()">'+(st==='fin'?t('Rangliste'):st==='run'?t('Weiterspielen'):t('Mitmachen'))+'</button>'+(a&&!a.handle?ewmNmBtn('hmn',st==='fin'?'':'home'):'')+'</div>'}

// ---- Abzeichen (Platz 1–3 einer vergangenen Woche): im Profil (fcProfile) und im Rang-Blatt (rankSheet)
function ewmBadgesHtml(b){return '<p class="ewmbadges">'+b.map(x=>'<span class="ewmbadge m'+x.place+'" title="'+esc(t('EW-Marathon {0}, Platz {1}',ewmKw(x.week)+' · '+x.week.slice(0,4),x.place))+'"><span class="ewmpl m'+x.place+'">'+x.place+'</span>'+
 esc([t('Gold'),t('Silber'),t('Bronze')][x.place-1]+' · '+ewmKw(x.week))+'</span>').join('')+'</p>'}
function ewmBadgeFill(el,uid){if(!uid)return;cmRpc('marathon_badges',{p_user:uid}).then(b=>{if(!b||!b.length||!el.isConnected)return;
 el.innerHTML='<span><span class="rksm mut">'+t('EW-Marathon')+'</span><b>'+t('Deine Abzeichen')+'</b>'+ewmBadgesHtml(b)+'</span>';el.hidden=false},()=>{})}
