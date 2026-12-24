/* js/community/prognosen.js – Prognosen in der Community (05.12.2026, Lenny): Schalter „Als Prognose markieren“ in „Neuer Beitrag“ (fcFormHtml, fcBind),
   Anlegen über die Edge Function prognosen (fcCreate: Kurs abfragen, Reihenfolge prüfen, Beitrag anlegen), Prognose-Kasten im Beitrag und in der
   Chat-Liste (fcBox), Profil mit Trefferquote je Zeitraum (fcProfile, fcStatsHtml; für alle, per Tipp auf einen Namen). Keine Kurs-Charts, keine Live-Kurse.
   Nur Konten, nur in # Aktien und # Crypto (Rohstoffe: „Für Rohstoffe bald“). Auswertung und Kursquellen: supabase/functions/prognosen/index.ts,
   Datenbank: supabase/schema.sql (Abschnitt „Prognosen“), Übersicht: docs/community.md (Abschnitt „Prognosen“). */
const FC_FN='prognosen';
const FC_CH=['all-aktien','all-crypto','gold-aktien','gold-crypto'],FC_SOON=['all-rohstoffe','gold-rohstoffe'];
const FC_HZ=[['1w','1 Woche'],['1m','1 Monat'],['3m','3 Monate'],['6m','6 Monate'],['1y','1 Jahr'],['2y','2 Jahre']];
const FC_PER=[['kurz','Kurz','bis 1 Monat'],['mittel','Mittel','bis 6 Monate'],['lang','Lang','länger als 6 Monate']];
const FC_MIN=5; // Trefferquote erst ab 5 aufgelösten Prognosen im Zeitraum
const FC_ST={open:'offen',hit:'Ziel erreicht',invalid:'invalidiert',expired:'abgelaufen',unclear:'unklar',withdrawn:'zurückgezogen'};
const FC_MK={crypto:'Krypto',us:'US-Aktie/ETF',fx:'Forex'};
// Vorschläge ohne Abfrage (sofort beim Tippen); weitere kommen aus der Symbolsuche der Edge Function
const FC_POP=[['BTCUSD','crypto','Bitcoin'],['ETHUSD','crypto','Ethereum'],['SOLUSD','crypto','Solana'],['XRPUSD','crypto','XRP'],['BNBUSD','crypto','BNB'],
 ['ADAUSD','crypto','Cardano'],['DOGEUSD','crypto','Dogecoin'],['AVAXUSD','crypto','Avalanche'],['LINKUSD','crypto','Chainlink'],['DOTUSD','crypto','Polkadot'],['LTCUSD','crypto','Litecoin'],
 ['AAPL','us','Apple Inc'],['MSFT','us','Microsoft Corp'],['NVDA','us','NVIDIA Corp'],['AMZN','us','Amazon.com Inc'],['GOOGL','us','Alphabet Inc (A)'],['META','us','Meta Platforms Inc'],
 ['TSLA','us','Tesla Inc'],['SPY','us','SPDR S&P 500 ETF'],['QQQ','us','Invesco QQQ (Nasdaq 100)'],['IWM','us','iShares Russell 2000 ETF'],['DIA','us','SPDR Dow Jones ETF'],
 ['EURUSD','fx','Euro / US-Dollar'],['GBPUSD','fx','Britisches Pfund / US-Dollar'],['USDJPY','fx','US-Dollar / Japanischer Yen'],['USDCHF','fx','US-Dollar / Schweizer Franken'],
 ['AUDUSD','fx','Australischer Dollar / US-Dollar'],['USDCAD','fx','US-Dollar / Kanadischer Dollar']].map(([symbol,market,name])=>({symbol,market,name}));
const fcNew=()=>({on:false,sym:null,q:'',dir:'up',target:'',inval:'',h:'1m',px:null,pxErr:'',tch:{},show:false}); // px = {p, at, cur, sym}: aktueller Kurs fürs Formular
// Formular-Zustand: im Beitrag CMS.form.fc, im Formular „Neue Prognose“ (privat, js/community/meine.js) FCP.F (05.12.2026 abends)
let FCP=null; // {F, err, img, share, ...} solange „Neue Prognose“ offen ist
const fcF=()=>{if(FCP)return FCP.F;const f=CMS.form;if(!f.fc)f.fc=fcNew();return f.fc};
const fcS=()=>FCP?FCP.F:CMS.form&&CMS.form.fc;
const fcRe=()=>{if(FCP)return fpRender();cmKeep();cmRender()};
// Zahl aus dem Feld: „110.000“, „110000“, „1,0835“, „1.234,5“ und „1234.5“ (Punkt mit genau drei Ziffern danach = Tausender)
function fcNum(s){let t=String(s||'').replace(/[\s'’]/g,'');if(!t)return NaN;
 if(t.includes(',')&&t.includes('.'))t=t.replace(/\./g,'').replace(',','.');else if(t.includes(','))t=t.replace(/,/g,'.');
 else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');
 return /^\d*\.?\d+$/.test(t)?parseFloat(t):NaN}
const fcFmt=v=>{const x=+v;return Number.isFinite(x)?x.toLocaleString(LOC,{maximumFractionDigits:x>=100?2:x>=1?4:6}):'–'};
const fcDate=ts=>new Date(ts).toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'});
const fcShort=f=>f.market==='crypto'?f.symbol.replace(/USD$/,''):f.symbol;

// ---------------------------------------------------------------- Formular in „Neuer Beitrag“
// Seit 05.12.2026 abends (Lenny, Screenshot ETHUSD „fällt“ mit Ziel 1150 und Invalidierung 500): nach der Symbolwahl der aktuelle Kurs mit Uhrzeit
// und Währung (fcPx, Aktion price der Edge Function), Währung und Abstand zum Kurs in Prozent neben Ziel und Invalidierung, Prüfung je Feld
// (falsches Feld rot mit Satz, fcFE), Skizze „fällt: Invalidierung ↑ · aktueller Kurs · Ziel ↓“.
const fcCur=(symbol,market)=>market==='fx'&&/^[A-Z]{6}$/.test(symbol)?symbol.slice(3):'USD'; // wie currency() in der Edge Function
const fcCurOf=F=>F.px&&F.sym&&F.px.sym===F.sym.symbol&&F.px.cur||(F.sym?fcCur(F.sym.symbol,F.sym.market):'USD');
const fcP=F=>F.px&&F.sym&&F.px.sym===F.sym.symbol&&F.px.p>0?F.px.p:0;
const fcTime=ts=>new Date(ts).toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'})+(LANG==='en'?'':' Uhr'); // Englisch ohne „Uhr“ (09.12.2026, Lenny)
function fcPct(F,k){const p=fcP(F),v=fcNum(k==='tg'?F.target:F.inval);if(!(p>0)||!(v>0))return '';const x=(v/p-1)*100;
 return (x>0?'+':x<0?'−':'±')+Math.abs(x).toLocaleString(LOC,{minimumFractionDigits:1,maximumFractionDigits:1})+' % zum Kurs'}
// Fehler je Feld: nur für Felder, die man schon verlassen hat (tch), bzw. alle nach „Posten“ (show)
function fcFE(F,all){const o={tg:'',iv:''},p=fcP(F),dn=F.dir==='down',R=dn?'„fällt“':'„steigt“',t=fcNum(F.target),i=fcNum(F.inval),tch=F.tch||{};all=all||F.show;
 const chk=(k,raw,v,name,above)=>{if(!(all||tch[k])||!String(raw||'').trim())return;
  if(!(v>0)){o[k]='Keine gültige Zahl. Schreib zum Beispiel 1374,18 oder 1374.18.';return}
  if(!p)return;
  if(above&&!(v>p))o[k]=fcFmt(v)+(v===p?' entspricht dem':' liegt unter dem')+' aktuellen Kurs. Bei '+R+' muss '+name+' darüber liegen.';
  if(!above&&!(v<p))o[k]=fcFmt(v)+(v===p?' entspricht dem':' liegt über dem')+' aktuellen Kurs. Bei '+R+' muss '+name+' darunter liegen.'};
 chk('tg',F.target,t,'das Ziel',!dn);chk('iv',F.inval,i,'die Invalidierung',dn);
 if(!p&&t>0&&i>0&&!o.tg&&!o.iv&&(all||tch.tg&&tch.iv)&&(dn?!(t<i):!(t>i)))o.tg=dn?'Bei „fällt“ muss das Ziel unter der Invalidierung liegen.':'Bei „steigt“ muss das Ziel über der Invalidierung liegen.';
 return o}
const fcOrderMsg=F=>{const p=fcP(F),k=p?' ('+fcFmt(p)+' '+fcCurOf(F)+')':'';
 return F.dir==='down'?'Das Ziel muss unter dem aktuellen Kurs'+k+' liegen, die Invalidierung darüber.':'Das Ziel muss über dem aktuellen Kurs'+k+' liegen, die Invalidierung darunter.'};
function fcPxHtml(F){if(!F.sym)return '';const p=fcP(F);
 if(p)return 'Aktueller Kurs: <b>'+fcFmt(p)+' '+fcCurOf(F)+'</b> <span class="mut">· Stand '+fcTime(F.px.at)+'</span>';
 return '<span class="mut">'+(F.pxErr?esc(F.pxErr):'Aktueller Kurs wird abgefragt …')+'</span>'}
const fcSketch=F=>F.dir==='down'?'fällt: Invalidierung ↑ · aktueller Kurs · Ziel ↓':'steigt: Ziel ↑ · aktueller Kurs · Invalidierung ↓';
function fcFld(F,k,lab){const e=fcFE(F)[k],v=k==='tg'?F.target:F.inval;
 return '<div class="fcfld'+(e?' bad':'')+'" data-fcf="'+k+'"><label class="cmlab" for="fc'+k+'">'+lab+'</label><div class="fcin"><input id="fc'+k+'" inputmode="decimal" autocomplete="off" placeholder="Preis" value="'+esc(v)+'" aria-invalid="'+!!e+'" aria-describedby="fc'+k+'m">'+
  '<span class="fccur" aria-hidden="true">'+fcCurOf(F)+'</span></div><p class="fcmsg cmsmall" id="fc'+k+'m" aria-live="polite">'+esc(e||fcPct(F,k))+'</p></div>'}
// Hinweis über dem Formular weg, sobald man etwas ändert (er gehört zum letzten Posten-Versuch)
const fcClr=()=>{if(FCP){if(FCP.err){FCP.err='';const e=$('#view .fpw .cmerr');if(e)e.remove()}return}if(CMS.err){CMS.err='';const e=$('.cmcw .cmerr');if(e)e.remove()}};
// Felder ohne Neuaufbau auffrischen (Tippen, Kurs kommt an)
function fcUpd(){const F=fcS();if(!F||!F.on)return;const E=fcFE(F),px=$('#fcpx');if(px)px.innerHTML=fcPxHtml(F);
 ['tg','iv'].forEach(k=>{const w=document.querySelector('[data-fcf="'+k+'"]');if(!w)return;const e=E[k];w.classList.toggle('bad',!!e);
  const i=w.querySelector('input'),m=w.querySelector('.fcmsg'),c=w.querySelector('.fccur');if(i)i.setAttribute('aria-invalid',!!e);if(m)m.textContent=e||fcPct(F,k);if(c)c.textContent=fcCurOf(F)})}
async function fcPx(){const F=fcF(),s=F.sym;if(!s)return;F.px=null;F.pxErr='';F.pxq=s.symbol;fcUpd();
 try{const r=await fcInvoke({action:'price',symbol:s.symbol,market:s.market});if(F.sym!==s)return;F.px={p:+r.price,at:r.at||Date.now(),cur:r.currency||fcCur(s.symbol,s.market),sym:s.symbol}}
 catch(e){if(F.sym!==s)return;F.pxErr=fcErr(e)||'Der aktuelle Kurs ließ sich gerade nicht abrufen. Beim Posten wird er noch einmal abgefragt.'}
 F.pxq='';fcUpd()}
function fcFormHtml(f){const ch=f.ch,m=CMS.me,guest=!m||m.anon;
 if(f.fcShare)return '<div class="fcsec fcshr"><p class="cmlab">Diese Prognose wird angehängt</p>'+fcBox(f.fcShare)+(FC_CH.includes(ch)?'':'<p class="cmerr">Prognosen gibt es nur in # Aktien und # Crypto. Wähle oben einen dieser Chats.</p>')+
  '<p class="mut cmsmall">Im Beitrag steht, wann du sie privat erstellt und wann du sie veröffentlicht hast. Sie zählt nicht für deine öffentliche Trefferquote.</p></div>'; // später teilen (05.12.2026 abends)
 if(FC_SOON.includes(ch))return '<div class="fcsec"><button class="pssw fcsw" role="switch" aria-checked="false" disabled aria-disabled="true" aria-describedby="fcsoon"><span><b>Als Prognose markieren</b><span class="mut cmsmall" id="fcsoon">Für Rohstoffe bald</span></span><i aria-hidden="true"></i></button></div>';
 if(!FC_CH.includes(ch))return '';
 if(guest)return '<div class="fcsec"><button class="pssw fcsw" role="switch" aria-checked="false" disabled aria-disabled="true" aria-describedby="fcacc"><span><b>Als Prognose markieren</b><span class="mut cmsmall" id="fcacc">Nur mit Konto. Prognosen werden ausgewertet und zählen für deine Trefferquote.</span></span><i aria-hidden="true"></i></button>'+
  '<button class="cmtx fclogin" id="fclogin">Anmelden</button></div>';
 const F=fcF();
 let h='<div class="fcsec'+(F.on?' on':'')+'"><button class="pssw fcsw" id="fcon" role="switch" aria-checked="'+F.on+'"><span><b>Als Prognose markieren</b><span class="mut cmsmall">Wird automatisch ausgewertet und zählt für deine Trefferquote.</span></span><i aria-hidden="true"></i></button>';
 if(!F.on)return h+'</div>';
 return h+fcFieldsHtml(F)+'</div>'}
// Felder: Symbol mit Kurs, Richtung, Ziel, Invalidierung, Skizze, Frist (Beitrag und private Prognose)
function fcFieldsHtml(F){
 let h='<div class="fcf"><label class="cmlab" for="fcsym">Symbol</label>';
 if(F.sym)h+='<div class="fcchosen"><span><b>'+esc(F.sym.symbol)+'</b> <span class="mut">'+esc(F.sym.name||'')+' · '+FC_MK[F.sym.market]+'</span></span><button class="cmtx" id="fcsymx" aria-label="Symbol ändern">Ändern</button></div>'+
  '<p class="fcpx" id="fcpx" aria-live="polite">'+fcPxHtml(F)+'</p>';
 else h+='<div class="fcsymw"><input id="fcsym" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="z. B. BTCUSD, AAPL, SPY, EURUSD" value="'+esc(F.q)+'" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fcsug">'+
  '<div id="fcsug" class="fcsug" role="listbox" aria-label="Vorschläge"></div></div>';
 h+='<span class="cmlab" id="fcdirl">Richtung</span><div class="fcseg" role="radiogroup" aria-labelledby="fcdirl">'+[['up','▲ steigt'],['down','▼ fällt']].map(([k,t])=>
   '<button role="radio" class="fcopt d-'+k+(F.dir===k?' on':'')+'" aria-checked="'+(F.dir===k)+'" data-fcdir="'+k+'">'+t+'</button>').join('')+'</div>'+
  '<div class="fcnums">'+fcFld(F,'tg','Ziel')+fcFld(F,'iv','Invalidierung')+'</div>'+
  '<p class="fcsk" id="fcsk"><span class="mut">So muss es liegen:</span> '+fcSketch(F)+'</p>'+
  '<span class="cmlab" id="fchzl">Frist</span><div class="fchz" role="radiogroup" aria-labelledby="fchzl">'+FC_HZ.map(([k,t])=>
   '<button role="radio" class="fcopt'+(F.h===k?' on':'')+'" aria-checked="'+(F.h===k)+'" data-fchz="'+k+'">'+t+'</button>').join('')+'</div>'+
  '<p class="mut cmsmall">Beim '+(FCP?'Speichern':'Posten')+' wird der aktuelle Kurs noch einmal abgefragt und als Startkurs gespeichert. Danach lassen sich Symbol, Richtung, Ziel, Invalidierung und Frist nicht mehr ändern.</p></div>';
 return h}
// Vorschläge: sofort aus FC_POP, nach kurzer Pause zusätzlich aus der Symbolsuche (Twelve Data bzw. Binance, zwischengespeichert)
let FCSQ=0,FCSR={};
function fcSug(){const inp=$('#fcsym'),box=$('#fcsug');if(!inp||!box)return;const F=fcF(),q=F.q.trim().toUpperCase().replace(/[^A-Z0-9./ ]/g,'');
 if(!q){box.innerHTML='';inp.setAttribute('aria-expanded','false');return}
 const key=q.replace(/[^A-Z0-9]/g,''),loc=FC_POP.filter(s=>s.symbol.startsWith(key)||s.name.toUpperCase().includes(q)),srv=FCSR[q]||[];
 const L=[],seen={};loc.concat(srv).forEach(s=>{const k=s.symbol+'|'+s.market;if(!seen[k]&&L.length<8){seen[k]=1;L.push(s)}});
 box.innerHTML=L.length?L.map((s,i)=>'<button role="option" class="fcsugi" data-fci="'+i+'" aria-selected="false"><b>'+esc(s.symbol)+'</b><span>'+esc(s.name||'')+'</span><span class="fcmk">'+FC_MK[s.market]+'</span></button>').join(''):
  (FCSR[q]?'<p class="mut cmsmall fcnone">Kein unterstütztes Symbol gefunden. Möglich sind Kryptowährungen gegen USD, US-Aktien, ETFs und Forex.</p>':'<p class="mut cmsmall fcnone">Sucht …</p>');
 inp.setAttribute('aria-expanded',L.length?'true':'false');
 box.querySelectorAll('.fcsugi').forEach(b=>b.onclick=()=>{F.sym=L[+b.dataset.fci];F.q='';F.px=null;F.pxErr='';CMS.err='';if(FCP)FCP.err='';fcRe();const t=$('#fctg');if(t&&matchMedia('(hover:hover)').matches)t.focus()});
 if(q.length>=2&&!FCSR[q]){const my=++FCSQ;setTimeout(async()=>{if(my!==FCSQ)return;
  try{const r=await fcInvoke({action:'search',q});FCSR[q]=(r&&r.list||[]).filter(s=>FC_MK[s.market])}catch(_){FCSR[q]=[]}
  if(my===FCSQ&&fcF().q.trim().toUpperCase().replace(/[^A-Z0-9./ ]/g,'')===q)fcSug()},350)}}
function fcBind(){const F=fcS(),on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#fcon',()=>{cmKeep();const G=fcF();G.on=!G.on;CMS.err='';cmRender();if(G.on){const s=$('#fcsym');if(s&&matchMedia('(hover:hover)').matches)s.focus()}});
 on('#fclogin',()=>cmSheet('acct',{why:'Prognosen posten nur angemeldete Mitglieder.'}));
 if(!F||!F.on)return;
 on('#fcsymx',()=>{F.q=F.sym?F.sym.symbol:'';F.sym=null;F.px=null;fcRe();const s=$('#fcsym');if(s){s.focus();fcSug()}});
 document.querySelectorAll('[data-fcdir]').forEach(b=>b.onclick=()=>{F.dir=b.dataset.fcdir;CMS.err='';if(FCP)FCP.err='';fcRe()});
 document.querySelectorAll('[data-fchz]').forEach(b=>b.onclick=()=>{F.h=b.dataset.fchz;fcRe()});
 const s=$('#fcsym');if(s){s.oninput=()=>{F.q=s.value;fcSug()};s.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('.fcsugi');if(b)b.click()}};if(F.q)fcSug()}
 if(!F.tch)F.tch={};
 [['tg','target'],['iv','inval']].forEach(([k,p])=>{const i=$('#fc'+k);if(!i)return;i.oninput=()=>{F[p]=i.value;fcClr();fcUpd()};i.onblur=()=>{F[p]=i.value;if(i.value.trim())F.tch[k]=true;fcUpd()}});
 // Kurs fehlt (z. B. nach dem Zurückkehren in den Entwurf) oder ist älter als 5 Minuten: neu abfragen
 if(F.sym&&!F.pxq&&!F.pxErr&&(!fcP(F)||Date.now()-F.px.at>3e5))fcPx()}
// Prüfung vor dem Posten (der Server prüft dasselbe noch einmal mit dem aktuellen Kurs)
function fcCheck(f){const F=f.fc;if(!F||!F.on)return '';
 if(!FC_CH.includes(f.ch))return 'Prognosen gibt es nur in # Aktien und # Crypto.';
 if(!CMS.me||CMS.me.anon)return 'Prognosen posten nur angemeldete Mitglieder.';
 return fcCheckF(F)}
// Felder prüfen (Beitrag und private Prognose)
function fcCheckF(F){
 if(!F.sym)return 'Wähle ein Symbol aus den Vorschlägen.';
 const t=fcNum(F.target),i=fcNum(F.inval);F.show=true;
 if(!(t>0))return 'Gib ein Ziel als Preis ein, zum Beispiel 1374,18 oder 1374.18.';
 if(!(i>0))return 'Gib eine Invalidierung als Preis ein.';
 const E=fcFE(F,true);if(E.tg||E.iv)return fcOrderMsg(F);
 return ''}
async function fcInvoke(body){const s=await cmAuth(),sb=await cmSb();let r;
 try{r=await sb.functions.invoke(FC_FN,{body,region:'eu-central-1'})}catch(e){throw new Error('network')}
 if(r.error){let j=null;try{j=await r.error.context.json()}catch(_){}const e=new Error(j&&j.error||r.error.message||'error');if(j&&j.price){e.price=j.price;e.currency=j.currency}
  if(/failed to send|fetch/i.test(e.message))e.message='network';throw e}
 return r.data}
// Beitrag mit Prognose anlegen; gibt die Beitrags-Id zurück
async function fcCreate(args,f){const F=f.fc;
 const r=await fcInvoke({action:'create',args,fc:{symbol:F.sym.symbol,market:F.sym.market,name:F.sym.name||'',dir:F.dir,target:fcNum(F.target),inval:fcNum(F.inval),horizon:F.h}});
 if(r&&r.error)throw new Error(r.error);return r.id}
// Fehlertexte (in cmPublish vor cmErrText); fc_order bringt den gerade abgefragten Kurs mit: Felder rot markieren
function fcErr(e){const m=String(e&&e.message||''),F=fcS();
 if(/fc_order/.test(m)){if(F&&F.sym&&e.price)F.px={p:+e.price,at:Date.now(),cur:e.currency||fcCur(F.sym.symbol,F.sym.market),sym:F.sym.symbol};if(F)F.show=true;return F?fcOrderMsg(F):'Ziel und Invalidierung passen nicht zum aktuellen Kurs.'}
 const T={fc_symbol:'Dieses Symbol wird (noch) nicht unterstützt. Wähle eins aus den Vorschlägen.',fc_busy:'Die Kursabfrage ist gerade ausgelastet. Versuch es in einer Minute noch einmal.',
  fc_price:'Der aktuelle Kurs ließ sich gerade nicht abrufen. Versuch es später noch einmal.',fc_channel:'Prognosen gibt es nur in # Aktien und # Crypto.',fc_bad:'Prüf Ziel, Invalidierung und Frist.',
  bad_chart:'Der Chart ist nicht mehr in „Meine Charts“.',limit_fc:'Du hast heute schon 30 private Prognosen angelegt. Morgen geht es weiter.',fc_shared:'Diese Prognose ist schon als Beitrag geteilt.',
  fc_priv_wait:'Wieder einschalten geht erst 30 Tage nach dem Ausschalten.',fc_public:'Öffentliche Prognosen stehen schon in ihrem Beitrag.'};
 for(const k in T)if(m.includes(k))return T[k];return ''}

// ---------------------------------------------------------------- Prognose-Kasten (Beitrag und Chat-Liste)
function fcBox(fc,small){if(!fc)return '';const st=fc.status||'open',up=fc.dir==='up',c=' '+fcCur(fc.symbol,fc.market),v=x=>fcFmt(x)+c; // Werte immer mit Währung (05.12.2026)
 const badge='<span class="fcst s-'+st+'">'+FC_ST[st]+'</span>',res=st==='open'?'':fc.resolved_at?t('{0} am {1}',tx(FC_ST[st]),fcDate(fc.resolved_at)):FC_ST[st]; // t()/tx(): Datum im Satz der Sprache (09.12.2026, Lenny)
 const hz=(FC_HZ.find(x=>x[0]===fc.horizon)||[0,''])[1];
 // nachträglich geteilt (05.12.2026 abends): wann privat erstellt, wann veröffentlicht, Status beim Veröffentlichen; zählt nicht für die öffentliche Quote
 const late=fc.private&&fc.shared_at,sent=fc.sent_at,pv=late?t('Privat erstellt am {0}, veröffentlicht am {1}',fcDate(fc.created_at),fcDate(fc.shared_at))+' · '+t('Status beim Veröffentlichen: {0}',tx(FC_ST[fc.shared_status||'open'])):
  sent?t(fc.private?'Privat erstellt am {0}, geteilt am {1}':'Erstellt am {0}, geteilt am {1}',fcDate(fc.created_at),fcDate(sent))+' · '+t('Status beim Teilen: {0}',tx(FC_ST[fc.sent_status||'open'])):'';
 if(small)return '<span class="fcbox sm"><span class="fchd"><b>'+esc(fc.symbol)+'</b><span class="fcdir d-'+fc.dir+'">'+(up?'▲ steigt':'▼ fällt')+'</span>'+badge+'</span>'+
  '<span class="fcsm mut">'+t('Ziel {0} · Invalidierung {1} · bis {2}',v(fc.target),v(fc.inval),fcDate(fc.until))+'</span>'+(late?'<span class="fcsm fclate">'+t('Privat erstellt am {0}, veröffentlicht am {1}',fcDate(fc.created_at),fcDate(fc.shared_at))+'</span>':'')+'</span>';
 return '<div class="fcbox" aria-label="Prognose"><div class="fchd"><span class="fckick">'+t('Prognose')+(late?' '+t('· nachträglich geteilt'):'')+'</span><b>'+esc(fc.symbol)+'</b>'+(fc.name?'<span class="mut fcnm">'+esc(fc.name)+'</span>':'')+
   '<span class="fcdir d-'+fc.dir+'">'+(up?'▲ steigt':'▼ fällt')+'</span>'+badge+'</div>'+
  '<dl class="fcdl"><div><dt>Startkurs</dt><dd>'+v(fc.start)+'</dd></div><div><dt>Ziel</dt><dd>'+v(fc.target)+'</dd></div><div><dt>Invalidierung</dt><dd>'+v(fc.inval)+'</dd></div>'+
   '<div><dt>Frist</dt><dd>'+t('bis {0}',fcDate(fc.until))+' <span class="mut">('+t(hz)+')</span></dd></div></dl>'+
  (st!=='open'?'<p class="fcres">'+res+(st==='unclear'?' '+t('(Ziel und Invalidierung am selben Tag)'):'')+'</p>':'')+
  (pv?'<p class="fcpriv">'+pv+(late?'. '+t('Zählt nicht für die öffentliche Trefferquote.'):'')+'</p>':'')+
  '<p class="fcfine mut">Meinung des Verfassers, keine Anlageberatung.</p></div>'}

// ---------------------------------------------------------------- Profil mit Trefferquote (Blatt, für alle)
async function fcProfile(id){CMS.sheet={t:'fcp',o:{id,s:null,b:null},msg:''};cmRender();
 cmRpc('marathon_badges',{p_user:id}).then(b=>{if(CMS.sheet&&CMS.sheet.t==='fcp'&&CMS.sheet.o.id===id&&b&&b.length){CMS.sheet.o.b=b;cmRender()}},()=>{}); // Abzeichen EW-Marathon (09.12.2026)
 try{const s=await cmRpc('forecast_stats',{p_user:id});if(CMS.sheet&&CMS.sheet.t==='fcp'&&CMS.sheet.o.id===id){CMS.sheet.o.s=s;cmRender()}}
 catch(e){if(CMS.sheet&&CMS.sheet.t==='fcp'){CMS.sheet.msg=cmMissing(e)?'Prognosen sind auf dem Server noch nicht eingerichtet.':cmErrText(e);cmRender()}}}
function fcStatsHtml(k,pre,cls){return '<div class="fcstats'+(cls?' '+cls:'')+'">'+FC_PER.map(([p,t,sub])=>{const x=(k||{})[p]||{},hit=+x.hit||0,miss=+x.miss||0,n=hit+miss;
  return '<div class="fcper" data-per="'+p+'"><p class="fcpt"><b>'+t+'</b> <span class="mut">'+sub+'</span></p>'+
   (n>=FC_MIN?'<p class="fcq">'+(pre?'<span class="fcqp">'+pre+'</span> ':'')+'<b>'+hit+' von '+n+'</b> · '+Math.round(hit/n*100)+' %</p>':'<p class="fcq mut">'+(n?'Noch zu wenige ausgewertet ('+n+' von '+FC_MIN+')':'Noch keine ausgewertet')+'</p>')+
   '<p class="cmsmall mut fcsub">'+(+x.open||0)+' offen · '+(+x.withdrawn||0)+' zurückgezogen'+(+x.unclear?' · '+x.unclear+' unklar':'')+'</p></div>'}).join('')+'</div>'+
  '<p class="cmsmall mut">Treffer = Ziel erreicht. Invalidiert und abgelaufen zählen als kein Treffer, unklar zählt nicht. Die Quote erscheint ab '+FC_MIN+' ausgewerteten Prognosen im Zeitraum.</p>'}
function fcProfileHtml(S){const s=S.o.s;if(!s)return '<h2>Profil</h2>'+(S.msg?'':cmLoading)+'<button class="cmtx" onclick="cmSheet()">Schließen</button>';
 const u=s.user;if(!u)return '<h2>Profil</h2><p class="mut">Dieses Mitglied gibt es nicht mehr.</p><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 const me=CMS.me&&CMS.me.id===u.id;
 return '<h2>'+(u.handle?cmuH('@'+u.handle):u.name?cmuH(u.name):'Mitglied')+'</h2><p class="mut">'+(u.handle&&u.name&&u.name!==u.handle?cmuH(u.name,' · '):'')+(me?'Das bist du':'Mitglied')+' '+cmBadge(u.rank,u.anon)+'</p>'+(S.o.b?ewmBadgesHtml(S.o.b):'')+
  '<p class="rkh fch">'+(me?'Deine Prognosen':'Prognosen')+'</p>'+fcStatsHtml(s.k)+
  // Schalter „Trefferquote inkl. privater Prognosen im Profil zeigen“ (05.12.2026 abends): zusätzliche Zeile, nur Zahlen
  (s.priv_on&&s.ka?'<p class="rkh fch">Inklusive privater Prognosen</p>'+fcStatsHtml(s.ka,'Inklusive privater Prognosen:','fcka'):'')+
  (me?'<p class="cmsmall mut">Öffentlich zählen nur Prognosen, die beim Erstellen öffentlich waren. Alle deine Prognosen siehst du in „Meine Charts &amp; Prognosen“.</p>':'')+
  (CMS.me&&CMS.me.admin&&!me?'<button onclick="cmUser(\''+u.id+'\')">Moderation: Profil und Sperren</button>':'')+'<button class="cmtx" onclick="cmSheet()">Schließen</button>'}
