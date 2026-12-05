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
const fcNew=()=>({on:false,sym:null,q:'',dir:'up',target:'',inval:'',h:'1m'});
const fcF=()=>{const f=CMS.form;if(!f.fc)f.fc=fcNew();return f.fc};
// Zahl aus dem Feld: „110.000“, „110000“, „1,0835“, „1.234,5“ und „1234.5“ (Punkt mit genau drei Ziffern danach = Tausender)
function fcNum(s){let t=String(s||'').replace(/[\s'’]/g,'');if(!t)return NaN;
 if(t.includes(',')&&t.includes('.'))t=t.replace(/\./g,'').replace(',','.');else if(t.includes(','))t=t.replace(/,/g,'.');
 else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');
 return /^\d*\.?\d+$/.test(t)?parseFloat(t):NaN}
const fcFmt=v=>{const x=+v;return Number.isFinite(x)?x.toLocaleString('de-DE',{maximumFractionDigits:x>=100?2:x>=1?4:6}):'–'};
const fcDate=ts=>new Date(ts).toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'});
const fcShort=f=>f.market==='crypto'?f.symbol.replace(/USD$/,''):f.symbol;

// ---------------------------------------------------------------- Formular in „Neuer Beitrag“
function fcFormHtml(f){const ch=f.ch,m=CMS.me,guest=!m||m.anon;
 if(FC_SOON.includes(ch))return '<div class="fcsec"><button class="pssw fcsw" role="switch" aria-checked="false" disabled aria-disabled="true" aria-describedby="fcsoon"><span><b>Als Prognose markieren</b><span class="mut cmsmall" id="fcsoon">Für Rohstoffe bald</span></span><i aria-hidden="true"></i></button></div>';
 if(!FC_CH.includes(ch))return '';
 if(guest)return '<div class="fcsec"><button class="pssw fcsw" role="switch" aria-checked="false" disabled aria-disabled="true" aria-describedby="fcacc"><span><b>Als Prognose markieren</b><span class="mut cmsmall" id="fcacc">Nur mit Konto. Prognosen werden ausgewertet und zählen für deine Trefferquote.</span></span><i aria-hidden="true"></i></button>'+
  '<button class="cmtx fclogin" id="fclogin">Anmelden</button></div>';
 const F=fcF();
 let h='<div class="fcsec'+(F.on?' on':'')+'"><button class="pssw fcsw" id="fcon" role="switch" aria-checked="'+F.on+'"><span><b>Als Prognose markieren</b><span class="mut cmsmall">Wird automatisch ausgewertet und zählt für deine Trefferquote.</span></span><i aria-hidden="true"></i></button>';
 if(!F.on)return h+'</div>';
 h+='<div class="fcf"><label class="cmlab" for="fcsym">Symbol</label>';
 if(F.sym)h+='<div class="fcchosen"><span><b>'+esc(F.sym.symbol)+'</b> <span class="mut">'+esc(F.sym.name||'')+' · '+FC_MK[F.sym.market]+'</span></span><button class="cmtx" id="fcsymx" aria-label="Symbol ändern">Ändern</button></div>';
 else h+='<div class="fcsymw"><input id="fcsym" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="z. B. BTCUSD, AAPL, SPY, EURUSD" value="'+esc(F.q)+'" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fcsug">'+
  '<div id="fcsug" class="fcsug" role="listbox" aria-label="Vorschläge"></div></div>';
 h+='<span class="cmlab" id="fcdirl">Richtung</span><div class="fcseg" role="radiogroup" aria-labelledby="fcdirl">'+[['up','▲ steigt'],['down','▼ fällt']].map(([k,t])=>
   '<button role="radio" class="fcopt d-'+k+(F.dir===k?' on':'')+'" aria-checked="'+(F.dir===k)+'" data-fcdir="'+k+'">'+t+'</button>').join('')+'</div>'+
  '<div class="fcnums"><label class="cmlab">Ziel<input id="fctg" inputmode="decimal" autocomplete="off" placeholder="Preis" value="'+esc(F.target)+'"></label>'+
  '<label class="cmlab">Invalidierung<input id="fciv" inputmode="decimal" autocomplete="off" placeholder="Preis" value="'+esc(F.inval)+'"></label></div>'+
  '<p class="mut cmsmall fcprev" id="fcprev" aria-live="polite">'+fcPrev(F)+'</p>'+
  '<span class="cmlab" id="fchzl">Frist</span><div class="fchz" role="radiogroup" aria-labelledby="fchzl">'+FC_HZ.map(([k,t])=>
   '<button role="radio" class="fcopt'+(F.h===k?' on':'')+'" aria-checked="'+(F.h===k)+'" data-fchz="'+k+'">'+t+'</button>').join('')+'</div>'+
  '<p class="mut cmsmall">Beim Posten wird der aktuelle Kurs als Startkurs gespeichert. '+(F.dir==='up'?'Bei „steigt“ muss das Ziel über dem Kurs liegen und die Invalidierung darunter.':'Bei „fällt“ muss das Ziel unter dem Kurs liegen und die Invalidierung darüber.')+
  ' Danach lassen sich Symbol, Richtung, Ziel, Invalidierung und Frist nicht mehr ändern.</p></div></div>';
 return h}
function fcPrev(F){const t=fcNum(F.target),i=fcNum(F.inval);if(!(t>0)&&!(i>0))return '';
 return (F.dir==='up'?'▲ steigt':'▼ fällt')+' · Ziel '+(t>0?fcFmt(t):'–')+' · Invalidierung '+(i>0?fcFmt(i):'–')}
// Vorschläge: sofort aus FC_POP, nach kurzer Pause zusätzlich aus der Symbolsuche (Twelve Data bzw. Binance, zwischengespeichert)
let FCSQ=0,FCSR={};
function fcSug(){const inp=$('#fcsym'),box=$('#fcsug');if(!inp||!box)return;const F=fcF(),q=F.q.trim().toUpperCase().replace(/[^A-Z0-9./ ]/g,'');
 if(!q){box.innerHTML='';inp.setAttribute('aria-expanded','false');return}
 const key=q.replace(/[^A-Z0-9]/g,''),loc=FC_POP.filter(s=>s.symbol.startsWith(key)||s.name.toUpperCase().includes(q)),srv=FCSR[q]||[];
 const L=[],seen={};loc.concat(srv).forEach(s=>{const k=s.symbol+'|'+s.market;if(!seen[k]&&L.length<8){seen[k]=1;L.push(s)}});
 box.innerHTML=L.length?L.map((s,i)=>'<button role="option" class="fcsugi" data-fci="'+i+'" aria-selected="false"><b>'+esc(s.symbol)+'</b><span>'+esc(s.name||'')+'</span><span class="fcmk">'+FC_MK[s.market]+'</span></button>').join(''):
  (FCSR[q]?'<p class="mut cmsmall fcnone">Kein unterstütztes Symbol gefunden. Möglich sind Kryptowährungen gegen USD, US-Aktien, ETFs und Forex.</p>':'<p class="mut cmsmall fcnone">Sucht …</p>');
 inp.setAttribute('aria-expanded',L.length?'true':'false');
 box.querySelectorAll('.fcsugi').forEach(b=>b.onclick=()=>{F.sym=L[+b.dataset.fci];F.q='';cmKeep();cmRender();const t=$('#fctg');if(t&&matchMedia('(hover:hover)').matches)t.focus()});
 if(q.length>=2&&!FCSR[q]){const my=++FCSQ;setTimeout(async()=>{if(my!==FCSQ)return;
  try{const r=await fcInvoke({action:'search',q});FCSR[q]=(r&&r.list||[]).filter(s=>FC_MK[s.market])}catch(_){FCSR[q]=[]}
  if(my===FCSQ&&fcF().q.trim().toUpperCase().replace(/[^A-Z0-9./ ]/g,'')===q)fcSug()},350)}}
function fcBind(){const F=CMS.form&&CMS.form.fc,on=(s,f)=>{const e=$(s);if(e)e.onclick=f};
 on('#fcon',()=>{cmKeep();const G=fcF();G.on=!G.on;CMS.err='';cmRender();if(G.on){const s=$('#fcsym');if(s&&matchMedia('(hover:hover)').matches)s.focus()}});
 on('#fclogin',()=>cmSheet('acct',{why:'Prognosen posten nur angemeldete Mitglieder.'}));
 if(!F||!F.on)return;
 on('#fcsymx',()=>{cmKeep();F.q=F.sym?F.sym.symbol:'';F.sym=null;cmRender();const s=$('#fcsym');if(s){s.focus();fcSug()}});
 document.querySelectorAll('[data-fcdir]').forEach(b=>b.onclick=()=>{cmKeep();F.dir=b.dataset.fcdir;cmRender()});
 document.querySelectorAll('[data-fchz]').forEach(b=>b.onclick=()=>{cmKeep();F.h=b.dataset.fchz;cmRender()});
 const s=$('#fcsym');if(s){s.oninput=()=>{F.q=s.value;fcSug()};s.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('.fcsugi');if(b)b.click()}};if(F.q)fcSug()}
 const tg=$('#fctg'),iv=$('#fciv'),pv=()=>{const p=$('#fcprev');if(p)p.textContent=fcPrev(F)};
 if(tg)tg.oninput=()=>{F.target=tg.value;pv()};if(iv)iv.oninput=()=>{F.inval=iv.value;pv()}}
// Prüfung vor dem Posten (der Server prüft dasselbe noch einmal mit dem aktuellen Kurs)
function fcCheck(f){const F=f.fc;if(!F||!F.on)return '';
 if(!FC_CH.includes(f.ch))return 'Prognosen gibt es nur in # Aktien und # Crypto.';
 if(!CMS.me||CMS.me.anon)return 'Prognosen posten nur angemeldete Mitglieder.';
 if(!F.sym)return 'Wähle ein Symbol aus den Vorschlägen.';
 const t=fcNum(F.target),i=fcNum(F.inval);
 if(!(t>0))return 'Gib ein Ziel als Preis ein, z. B. 110000 oder 1,0835.';
 if(!(i>0))return 'Gib eine Invalidierung als Preis ein.';
 if(F.dir==='up'&&!(t>i))return 'Bei „steigt“ muss das Ziel über der Invalidierung liegen.';
 if(F.dir==='down'&&!(t<i))return 'Bei „fällt“ muss das Ziel unter der Invalidierung liegen.';
 return ''}
async function fcInvoke(body){const s=await cmAuth(),sb=await cmSb();let r;
 try{r=await sb.functions.invoke(FC_FN,{body,region:'eu-central-1'})}catch(e){throw new Error('network')}
 if(r.error){let j=null;try{j=await r.error.context.json()}catch(_){}const e=new Error(j&&j.error||r.error.message||'error');if(j&&j.price)e.price=j.price;
  if(/failed to send|fetch/i.test(e.message))e.message='network';throw e}
 return r.data}
// Beitrag mit Prognose anlegen; gibt die Beitrags-Id zurück
async function fcCreate(args,f){const F=f.fc;
 const r=await fcInvoke({action:'create',args,fc:{symbol:F.sym.symbol,market:F.sym.market,name:F.sym.name||'',dir:F.dir,target:fcNum(F.target),inval:fcNum(F.inval),horizon:F.h}});
 if(r&&r.error)throw new Error(r.error);return r.id}
// Fehlertexte (in cmErrText eingebunden); fc_order mit dem gerade abgefragten Kurs
function fcErr(e){const m=String(e&&e.message||''),F=CMS.form&&CMS.form.fc,p=e&&e.price?fcFmt(e.price):null;
 if(/fc_order/.test(m))return F&&F.dir==='down'?'Bei „fällt“ muss das Ziel unter dem aktuellen Kurs'+(p?' ('+p+')':'')+' liegen und die Invalidierung darüber. Pass Ziel oder Invalidierung an.':
  'Bei „steigt“ muss das Ziel über dem aktuellen Kurs'+(p?' ('+p+')':'')+' liegen und die Invalidierung darunter. Pass Ziel oder Invalidierung an.';
 const T={fc_symbol:'Dieses Symbol wird (noch) nicht unterstützt. Wähle eins aus den Vorschlägen.',fc_busy:'Die Kursabfrage ist gerade ausgelastet. Versuch es in einer Minute noch einmal.',
  fc_price:'Der aktuelle Kurs ließ sich gerade nicht abrufen. Versuch es später noch einmal.',fc_channel:'Prognosen gibt es nur in # Aktien und # Crypto.',fc_bad:'Prüf Ziel, Invalidierung und Frist.'};
 for(const k in T)if(m.includes(k))return T[k];return ''}

// ---------------------------------------------------------------- Prognose-Kasten (Beitrag und Chat-Liste)
function fcBox(fc,small){if(!fc)return '';const st=fc.status||'open',up=fc.dir==='up';
 const badge='<span class="fcst s-'+st+'">'+FC_ST[st]+'</span>',when=st!=='open'&&fc.resolved_at?' am '+fcDate(fc.resolved_at):'';
 const hz=(FC_HZ.find(x=>x[0]===fc.horizon)||[0,''])[1];
 if(small)return '<span class="fcbox sm"><span class="fchd"><b>'+esc(fc.symbol)+'</b><span class="fcdir d-'+fc.dir+'">'+(up?'▲ steigt':'▼ fällt')+'</span>'+badge+'</span>'+
  '<span class="fcsm mut">Ziel '+fcFmt(fc.target)+' · Invalidierung '+fcFmt(fc.inval)+' · bis '+fcDate(fc.until)+'</span></span>';
 return '<div class="fcbox" aria-label="Prognose"><div class="fchd"><span class="fckick">Prognose</span><b>'+esc(fc.symbol)+'</b>'+(fc.name?'<span class="mut fcnm">'+esc(fc.name)+'</span>':'')+
   '<span class="fcdir d-'+fc.dir+'">'+(up?'▲ steigt':'▼ fällt')+'</span>'+badge+'</div>'+
  '<dl class="fcdl"><div><dt>Startkurs</dt><dd>'+fcFmt(fc.start)+'</dd></div><div><dt>Ziel</dt><dd>'+fcFmt(fc.target)+'</dd></div><div><dt>Invalidierung</dt><dd>'+fcFmt(fc.inval)+'</dd></div>'+
   '<div><dt>Frist</dt><dd>bis '+fcDate(fc.until)+' <span class="mut">('+hz+')</span></dd></div></dl>'+
  (st!=='open'?'<p class="fcres">'+FC_ST[st]+when+(st==='unclear'?' (Ziel und Invalidierung am selben Tag)':'')+'</p>':'')+
  '<p class="fcfine mut">Meinung des Verfassers, keine Anlageberatung.</p></div>'}

// ---------------------------------------------------------------- Profil mit Trefferquote (Blatt, für alle)
async function fcProfile(id){CMS.sheet={t:'fcp',o:{id,s:null},msg:''};cmRender();
 try{const s=await cmRpc('forecast_stats',{p_user:id});if(CMS.sheet&&CMS.sheet.t==='fcp'&&CMS.sheet.o.id===id){CMS.sheet.o.s=s;cmRender()}}
 catch(e){if(CMS.sheet&&CMS.sheet.t==='fcp'){CMS.sheet.msg=cmMissing(e)?'Prognosen sind auf dem Server noch nicht eingerichtet.':cmErrText(e);cmRender()}}}
function fcStatsHtml(k){return '<div class="fcstats">'+FC_PER.map(([p,t,sub])=>{const x=(k||{})[p]||{},hit=+x.hit||0,miss=+x.miss||0,n=hit+miss;
  return '<div class="fcper" data-per="'+p+'"><p class="fcpt"><b>'+t+'</b> <span class="mut">'+sub+'</span></p>'+
   (n>=FC_MIN?'<p class="fcq"><b>'+hit+' von '+n+'</b> · '+Math.round(hit/n*100)+' %</p>':'<p class="fcq mut">'+(n?'Noch zu wenige ausgewertet ('+n+' von '+FC_MIN+')':'Noch keine ausgewertet')+'</p>')+
   '<p class="cmsmall mut fcsub">'+(+x.open||0)+' offen · '+(+x.withdrawn||0)+' zurückgezogen'+(+x.unclear?' · '+x.unclear+' unklar':'')+'</p></div>'}).join('')+'</div>'+
  '<p class="cmsmall mut">Treffer = Ziel erreicht. Invalidiert und abgelaufen zählen als kein Treffer, unklar zählt nicht. Die Quote erscheint ab '+FC_MIN+' ausgewerteten Prognosen im Zeitraum.</p>'}
function fcProfileHtml(S){const s=S.o.s;if(!s)return '<h2>Profil</h2>'+(S.msg?'':cmLoading)+'<button class="cmtx" onclick="cmSheet()">Schließen</button>';
 const u=s.user;if(!u)return '<h2>Profil</h2><p class="mut">Dieses Mitglied gibt es nicht mehr.</p><button class="cmtx" onclick="cmSheet()">Schließen</button>';
 const me=CMS.me&&CMS.me.id===u.id;
 return '<h2>'+(u.handle?'@'+esc(u.handle):esc(u.name||'Mitglied'))+'</h2><p class="mut">'+(u.handle&&u.name&&u.name!==u.handle?esc(u.name)+' · ':'')+(me?'Das bist du':'Mitglied')+' '+cmBadge(u.rank,u.anon)+'</p>'+
  '<p class="rkh fch">'+(me?'Deine Prognosen':'Prognosen')+'</p>'+fcStatsHtml(s.k)+
  (CMS.me&&CMS.me.admin&&!me?'<button onclick="cmUser(\''+u.id+'\')">Moderation: Profil und Sperren</button>':'')+'<button class="cmtx" onclick="cmSheet()">Schließen</button>'}
