/* js/ui/feedback.js – Feedback-Knopf (Kopfzeile, überall), Tally-Formular als Fenster (am Handy Vollbild), Hidden fields modus/chart/geraet/version,
   Zufall mit Startwert je Runde (fbRound) und Entwickler-Adresse ?chart=<Code> (fbLoad), die eine Runde samt Punkten wiederherstellt.
   Neu am 30.11.2026 (Lenny). Tally wird erst beim Tippen auf „Feedback“ geladen (iframe, kein Skript). Datenschutz: js/ui/rechtliches.js.
   Jeder Spielbildschirm meldet sich zweimal: fbRound(modus, args) ganz am Anfang, bevor irgendetwas gelost wird (setzt den Startwert),
   fbReg({k, get, set, txt}) nach dem Aufbau (Muster, Punkte lesen/setzen, Punkte als Text). */
// Tally-Formular https://tally.so/r/7XxG1A (Hidden fields: modus, chart, geraet, version, seit 09.12.2026 sprache). Englisch: eigenes Formular, falls in
// APP_CFG.feedbackEn (js/konfig.js) eingetragen, sonst dasselbe deutsche Formular (Feld sprache = en).
const FB_FORM=LANG==='en'&&APP_CFG.feedbackEn?APP_CFG.feedbackEn:'7XxG1A';
// ---- Zufall mit Startwert: Math.random ist für die ganze App dieser Generator (mulberry32); fbRound setzt ihn je Runde neu.
let FBA=(()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]|0}catch(_){return Date.now()|0}})();
const FBRND=()=>{FBA=FBA+0x6D2B79F5|0;let t=Math.imul(FBA^FBA>>>15,1|FBA);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
Math.random=FBRND;
const fbHash=s=>{let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return h|0};
const fbSeedNew=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0].toString(36)}catch(_){return(Date.now()%1e9).toString(36)}};
let FB=null,FBREG=null,FBLOAD=null; // FB: laufende Runde {m,a,s,tut}; FBREG: ihr Zustand; FBLOAD: Startwert aus ?chart= für die nächste Runde
// mode: Schlüssel wie bei tutCtx (count, find-schwer, progn …); a: Angaben zum Nachbauen; noSeed: Runde lost nicht selbst (Tagesaufgabe, Quiz, Bild)
function fbRound(mode,a,noSeed){let s=null;
 if(!noSeed){s=FBLOAD&&FBLOAD.s||fbSeedNew();if(FBLOAD)FBLOAD.s=null;FBA=fbHash('wave-checker '+s)}
 FB={m:mode,a:a||{},s,tut:document.body.classList.contains('tut-on')};FBREG=null;
 if(mode!=='own'&&mode!=='quiz'&&!(typeof EWM==='object'&&EWM.on&&EWM.i>=0))nsHit('r:'+mode.replace('-schwer',''))} // Nutzungsstatistik: Runden je Modus (05.12.2026, js/community/erfassung.js); im EW-Marathon zählt ewmPlay (18.12.2026)
function fbReg(o){FBREG={dir:typeof FLIP==='boolean'?(FLIP?'abwärts':'aufwärts'):null,...o}} // FLIP: Richtung aus makeRound (sonst o.dir)
const FBN={count:'Chart durchzählen',find:'Fehler finden · Leicht','find-schwer':'Fehler finden · Schwer',recog:'Muster erkennen · Normal',
 'recog-schwer':'Muster erkennen · Schwer',daily:'Tagesaufgabe',sub:'Subwellen zählen',blitz:'Blitz-Erkennen',progn:'Wie geht es weiter? · Leicht',
 'progn-schwer':'Wie geht es weiter? · Schwer',quiz:'Quiz',own:'Eigenen Chart prüfen'};
// Läuft gerade ein Spielbildschirm? (Spielbildschirme haben „So geht's“, „Eigenen Chart prüfen“ den Chart #pgc)
const fbOnGame=()=>!!(FB&&($('#view .tutbtn:not(.tpre)')||FB.m==='own'&&$('#view #pgc')));
function fbScreen(){if($('#view .hstart,#view .home'))return 'Startseite';if($('#view .smo'))return 'Spielmodi';if($('#view .learn'))return 'Lernbereich';if($('#view .cmw'))return 'Community';
 if($('#view .recht'))return 'Rechtliches: '+$('#view .recht h1').textContent;
 const h=$('#view .kick,#view h2,#view h1');return h?'Sonstiges: '+h.textContent.trim().slice(0,80):'Sonstiges'}
const fbB64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fbUnB64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
// Hidden fields. Nichts Persönliches: keine Texte des Spielers, kein Bild, keine IDs, kein vollständiger User-Agent.
function fbData(){const game=fbOnGame();let modus,chart='';
 if(game){modus=FBN[FB.m]||FB.m;if(FB.m==='blitz'&&BZLV[FB.a.lv])modus+=' · '+BZLV[FB.a.lv].name;if(FB.tut)modus+=' (Übungsrunde im Tutorial)';else if(FB.tutx)modus+=' (Übungsrunde aus dem Tutorial, weitergespielt)';
  const R=FBREG||{},k=R.k||FB.a.k,st=R.get?R.get():null,tfn=st&&st.tf?(PGTF.find(x=>x[1]===st.tf)||[])[0]:null,parts=[];
  if(k&&PAT[k])parts.push('Muster: '+PAT[k].title+' ('+k+')');if(R.dir)parts.push('Richtung: '+R.dir);if(tfn)parts.push('Zeiteinheit: '+tfn);
  if(FB.m==='daily')parts.push('Tag: '+FB.a.d);if(FB.m==='quiz')parts.push('Frage: '+FB.a.q);if(FB.s)parts.push('Seed: '+FB.s);
  const tx=R.txt?R.txt():'';parts.push('Punkte: '+(tx||'keine'));
  if(FB.m==='own')parts.push('eigenes Bild, wird nicht übertragen');
  else parts.push('Code: '+fbB64(JSON.stringify({v:1,m:FB.m,a:FB.a,s:FB.s,p:st,k})));
  chart=parts.join(' · ')}
 else modus=fbScreen();
 return{modus,chart,geraet:fbDevice(),version:fbVersion(),sprache:LANG}} // sprache = de | en (Hidden field, 09.12.2026)
function fbDevice(){const u=navigator.userAgent,coarse=matchMedia('(pointer:coarse)').matches,s=Math.min(screen.width,screen.height);
 const ios=/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1,t=coarse||ios?(s<600?'Handy':'Tablet'):'PC';
 const v=(re,n)=>{const x=re.exec(u);return x?n+' '+x[1]:null};
 const br=v(/Edg(?:A|iOS)?\/(\d+)/,'Edge')||v(/SamsungBrowser\/(\d+)/,'Samsung Internet')||v(/OPR\/(\d+)/,'Opera')||v(/FxiOS\/(\d+)/,'Firefox')||v(/Firefox\/(\d+)/,'Firefox')||
  v(/CriOS\/(\d+)/,'Chrome')||v(/Chrome\/(\d+)/,'Chrome')||v(/Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/,'Safari')||'anderer Browser';
 const os=ios?'iOS/iPadOS':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS X/.test(u)?'macOS':/Linux/.test(u)?'Linux':'';
 return t+' · Fenster '+innerWidth+' px breit, Bildschirm '+screen.width+' × '+screen.height+' · '+br+(os?' · '+os:'')}
// Version = Zeitpunkt der Veröffentlichung (Vercel schickt das Änderungsdatum von index.html, kein Build-Schritt nötig)
function fbVersion(){const d=new Date(document.lastModified);return isNaN(d)?'unbekannt':'Veröffentlicht '+d.toISOString().slice(0,16).replace('T',' ')+' UTC'}
// ---- Fenster mit dem Formular (iframe von tally.so, erst jetzt geladen). Spielstand und Seite bleiben unverändert.
let FBO=null;
function fbOpen(){if(FBO)return;const d=fbData(),q=new URLSearchParams({hideTitle:'1',alignLeft:'1',...d}),y=window.scrollY,btn=document.activeElement;
 const o=document.createElement('div');o.className='fbo';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','fboh');o.tabIndex=-1;
 o.innerHTML='<div class="fbo-in"><div class="fbo-top"><h2 id="fboh">Feedback</h2><button class="fbx" aria-label="Feedback schließen">'+ICON.x+'Schließen</button></div>'+
  '<p class="fbo-note">Mitgeschickt werden nur Modus, Chart, Gerätetyp, Browser, App-Version und Sprache, damit ich Fehler nachstellen kann. '+rechtA('datenschutz','Datenschutz')+'</p>'+
  '<iframe src="https://tally.so/embed/'+FB_FORM+'?'+q+'" title="Feedback-Formular" loading="eager"></iframe></div>';
 const close=()=>{if(!FBO)return;removeEventListener('keydown',FBO.key,true);removeEventListener('message',FBO.msg);o.remove();document.documentElement.classList.remove('fbo-on');FBO=null;
  window.scrollTo(0,y);if(btn&&btn.focus)btn.focus({preventScroll:true})};
 const key=e=>{e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();close()}}; // Tasten erreichen die App nicht (Esc, Entf, V/C in „Wie geht es weiter?“)
 const msg=e=>{if(e.origin!=='https://tally.so')return;let x=e.data;try{if(typeof x==='string')x=JSON.parse(x)}catch(_){return}
  if(x&&x.event==='Tally.FormSubmitted'){FBO.sent=true;o.querySelector('.fbx').lastChild.textContent='Fertig'}};
 o.querySelector('.fbx').onclick=close;o.onclick=e=>{if(e.target===o)close()};
 o.querySelector('.fbo-note a').onclick=e=>{e.preventDefault();close();recht('datenschutz')};
 FBO={o,close,key,msg,data:d,sent:false};addEventListener('keydown',key,true);addEventListener('message',msg);
 document.documentElement.classList.add('fbo-on');document.body.appendChild(o);o.focus({preventScroll:true})}
// ---- Entwickler-Adresse ?chart=<Code>: dieselbe Runde (Startwert, Muster, Zeiteinheit) samt gesetzten Punkten
function fbLoad(code){let o;try{o=JSON.parse(fbUnB64(code))}catch(_){toast('Chart-Code ungültig.');return}
 const a=o.a||{};if(o.m==='find-schwer'&&!FFJ)return ffLoad().then(()=>fbLoad(code)); // Begriffsliste zuerst, sonst lost findSub zweimal
 FBLOAD={s:o.s};$('#menu').hidden=false;
 const set=()=>{if(o.p!=null&&FBREG&&FBREG.set)FBREG.set(o.p)};
 try{switch(o.m){
  case 'count':count(PAT[a.k]);break;
  case 'find':case 'find-schwer':findSub(a.k,a.l,a.w);break;
  case 'recog':recogNormal();break;
  case 'blitz':recogNormal(a.k);break; // Blitz-Chart in Ruhe ansehen (gleicher Startwert, gleiches Muster)
  case 'recog-schwer':recogHard();break;
  case 'daily':Math.random=seeded('chart '+a.d);try{recogHard(null,null,a.k)}finally{Math.random=FBRND}break; // wie dailyRound, ohne den Spielstand der Tagesaufgabe
  case 'sub':sub(a.k);break;
  case 'progn':case 'progn-schwer':progn(a.a,a.l);break;
  case 'quiz':return qReady().then(ok=>{const q=ok&&QZ.find(x=>x.id===a.q);if(q)quizAsk({cat:a.c,qs:[q],i:0,res:[]})});
  default:toast('Dieser Bildschirm lässt sich nicht nachbauen.');return}
 }finally{FBLOAD=null}
 set()}
