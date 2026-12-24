/* js/community/statistik.js – Seite „Statistik“ nur für den Admin (05.12.2026, Lenny). Erreichbar aus der Moderation und dem Konto-Teil des Rang-Blatts.
   Ansicht der Community (CMS.v = 'stats'): Kacheln (Gerade online · Aktiv heute · 7 Tage · 30 Tage, je gesamt und davon angemeldet/Gäste),
   Linie täglich aktive Nutzer (30/90 Tage, Fadenkreuz mit Wert), Balken Runden je Modus und Geräte (7/30 Tage), Tabelle je Woche.
   Daten: admin_stats (supabase/schema.sql, prüft is_admin), „Gerade online“ aus dem Presence-Kanal (NS, js/community/erfassung.js).
   Gestaltung: DESIGN.md, Abschnitt „Statistik“.
   Bereich „Marathon“ (11.12.2026, Lenny): anonyme Zähler je Woche aus admin_marathon_stats (gestartet, Etappe 1–4 abgeschlossen, beendet komplett/vorzeitig,
   Gäste danach eingetragen, Ø Punkte der beendeten Läufe), je Gast und angemeldet; diese Woche als Tabelle, darunter die Vorwochen (nsMtHtml).
   Runden pro Tag (18.12.2026, Lenny): Runden je Modus und Geräte für Tag / Woche / 30 Tage bis zum gewählten Datum (NSS.day, admin_stats(p_day)),
   Tabelle „Letzte 14 Tage“ (nsDaysHtml: Runden je Modus samt Marathon und Tagesaufgabe, aktive angemeldet/Gäste). Tage nach deutscher Zeit.
   Schalter „Dieses Gerät nicht zählen“ (nsOffToggle, Vermerk waveChecker.statOff, js/community/erfassung.js) und Hinweis zum einmaligen Aufräumen (D.clean).
   „Herkunft“ (24.12.2026, Lenny; nsVonHtml): Besuche über eigene Links ?von=… (NSVON, js/community/erfassung.js), davon mit Runde und Anteil. */
ICON.chart=ico('<path d="M4 4v16h16"/><path d="M7 15l4-5 3 3 5-6"/>'); // Strich-Icon Linie (Knopf „Statistik“)
const NSS={d:null,span:30,per:'d1',day:null,busy:false,mt:null,mtErr:''};
// Marathon-Zähler: Schlüssel aus marathon_stats (supabase/schema.sql) und Zeilenname
const NSMT=[['start','Gestartet'],['e1','Etappe 1 abgeschlossen'],['e2','Etappe 2 abgeschlossen'],['e3','Etappe 3 abgeschlossen'],['e4','Etappe 4 abgeschlossen'],
 ['done','Beendet: komplett'],['quit','Beendet: vorzeitig'],['claim','Danach angemeldet und eingetragen'],['avg','Ø Punkte (beendete Läufe)']];
const NSMODE={count:'Chart durchzählen',find:'Fehler finden',recog:'Muster erkennen',daily:'Tagesaufgabe',sub:'Subwellen zählen',blitz:'Blitz-Erkennen',
 progn:'Wie geht es weiter?',quiz:'Quiz',marathon:'EW-Marathon'};
const NSTYP=[['h','Handy'],['t','Tablet'],['p','PC']];
const nsNum=n=>(+n||0).toLocaleString(LOC),nsGast=n=>nsNum(n)+((+n||0)===1?' Gast':' Gäste');
const nsDate=(s,o)=>new Date(s+'T12:00:00').toLocaleDateString(LOC,o||{day:'numeric',month:'short'});

async function statistik(){CMS.v='stats';CMS.err='';CMS.sheet=null;NSS.d=null;NSS.day=null;NSS.mt=null;NSS.mtErr='';cmRender();window.scrollTo(0,0);
 NS.sync=()=>{const e=$('#nson');if(e)e.textContent=NS.online==null?'–':nsNum(NS.online)};
 cmSb().then(nsOnline).catch(()=>{});
 try{if(!CMS.me)await cmLoadMe();if(!(CMS.me&&CMS.me.admin))throw new Error('not_admin');NSS.d=await cmRpc('admin_stats');
  try{NSS.mt=await cmRpc('admin_marathon_stats',{p_weeks:12})}catch(e){NSS.mtErr=cmMissing(e)?'Die Marathon-Zahlen sind auf dem Server noch nicht eingerichtet (schema.sql erneut ausführen).':cmErrText(e)}}
 catch(e){CMS.err=e&&e.message==='not_admin'?'Diese Seite gibt es nur für den Admin.':cmMissing(e)?'Die Statistik ist auf dem Server noch nicht eingerichtet (schema.sql erneut ausführen).':cmErrText(e)}
 if(CMS.v==='stats')cmRender()}
function nsSet(k,v){NSS[k]=v;if(CMS.v==='stats')cmRender()}
// anderes Datum für Runden je Modus und Geräte: neu laden (Server rechnet die Zeiträume nach deutscher Zeit)
async function nsDay(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v||''))return;NSS.day=v;try{const d=await cmRpc('admin_stats',{p_day:v});NSS.d=d;NSS.day=d.day}catch(e){toast(esc(cmErrText(e)))}if(CMS.v==='stats')cmRender()}
// Schalter „Dieses Gerät nicht zählen“: an = Vermerk setzen und dem Server melden; aus = Vermerk '0' (bleibt, auch beim nächsten Anmelden) und Gerät beim Server austragen
async function nsOffToggle(){const on=!nsOff();
 if(on){nsOffSet('1');try{localStorage.removeItem(NS_DAY)}catch(_){}await nsSend()}
 else{nsOffSet('0');try{await cmRpc('stat_skip_off',{p_dev:nsDev()})}catch(e){toast(esc(cmErrText(e)))}try{localStorage.removeItem(NS_DAY)}catch(_){}}
 toast(esc(on?t('Dieses Gerät wird nicht mehr gezählt.'):t('Dieses Gerät wird wieder gezählt, wenn du nicht angemeldet bist.')));if(CMS.v==='stats')cmRender()}

function nsHtml(){const D=NSS.d,adm=CMS.me&&CMS.me.admin;
 let h='<div class="cmtop"><button class="pill bk" onclick="cmAdmin()">← Moderation</button>'+cmMeBtn()+'</div><h1 class="cmh1">Statistik</h1>'+
  '<p class="mut cmsub">Nur für dich als Admin sichtbar. Ohne Cookies, ohne IP-Adressen, ohne Seitenverlauf.</p>'+cmErrBox();
 if(adm)h+=tmBtn()+nsOffHtml(D); // Admin-Testmodus (21.12.2026)
 if(!D)return h+(CMS.err?(adm?'<button onclick="statistik()">Noch einmal versuchen</button>':''):cmLoading);
 const A=D.active||{},tile=(id,l,o,sub)=>'<div class="card nstile"><span class="nstl">'+l+'</span><b class="nstn"'+(id?' id="'+id+'"':'')+'>'+o+'</b><span class="nsts mut">'+sub+'</span></div>',
  part=x=>nsNum(x&&x.acct)+' angemeldet · '+nsGast(x&&x.guest);
 h+='<div class="nstiles">'+tile('nson','Gerade online',NS.online==null?'–':nsNum(NS.online),t('nutzen die Seite gerade'))+
  tile('','Aktiv heute',nsNum(A.d1&&A.d1.all),part(A.d1))+tile('','Aktiv 7 Tage',nsNum(A.d7&&A.d7.all),part(A.d7))+tile('','Aktiv 30 Tage',nsNum(A.d30&&A.d30.all),part(A.d30))+'</div>';
 const seg=(k,opts)=>'<div class="nsseg" role="group">'+opts.map(([v,l])=>'<button aria-pressed="'+(NSS[k]===v)+'" class="'+(NSS[k]===v?'on':'')+'" onclick="nsSet(\''+k+'\','+JSON.stringify(v).replace(/"/g,"'")+')">'+l+'</button>').join('')+'</div>';
 h+='<section class="card nsbox"><div class="nshd"><h2>Täglich aktive Nutzer</h2>'+seg('span',[[30,'30 Tage'],[90,'90 Tage']])+'</div>'+nsLine((D.days||[]).slice(-NSS.span))+'</section>';
 const per=NSS.per,R=(D.rounds||{})[per]||{},rows=Object.keys(NSMODE).map(k=>[NSMODE[k],+R[k]||0]).sort((a,b)=>b[1]-a[1]);
 const T=(D.devices||{})[per]||{},tot=NSTYP.reduce((s,[k])=>s+(+T[k]||0),0);
 const today=D.today,sel=D.day||today,min=nsAdd(today,-89),cap=per==='d1'?t('am {0}',nsDate(sel,{weekday:'short',day:'numeric',month:'short'})):t('{0} Tage bis {1}',per==='d7'?7:30,nsDate(sel));
 h+='<section class="card nsbox" id="nsrd"><div class="nshd"><h2>Runden je Modus</h2>'+seg('per',[['d1','Tag'],['d7','Woche'],['d30','30 Tage']])+'</div>'+
  '<div class="nsdayr"><label for="nsday">'+t('Datum')+'</label><input type="date" id="nsday" value="'+esc(sel)+'" min="'+min+'" max="'+today+'" onchange="nsDay(this.value)">'+
  (sel!==today?'<button class="pill" onclick="nsDay(\''+today+'\')">'+t('Heute')+'</button>':'')+'<span class="mut nscap" id="nscap">'+esc(cap)+' · '+t('{0} Runden',nsNum(rows.reduce((a,x)=>a+x[1],0)))+'</span></div>'+
  nsBars(rows,v=>nsNum(v))+
  '<h2 class="nsh2">Geräte</h2><p class="mut nsnote">Geräte, die die App in diesem Zeitraum genutzt haben</p>'+
  nsBars(NSTYP.map(([k,l])=>[l,+T[k]||0]),v=>tot?Math.round(v/tot*100)+' %':'0 %',v=>nsNum(v)+' Geräte')+nsDaysHtml(D,sel)+'</section>';
 h+=nsFirstHtml(D); // Erster Besuch und Verweildauer (20.12.2026)
 h+=nsVonHtml(D); // Herkunft (24.12.2026)
 h+='<section class="card nsbox"><h2>Pro Woche</h2><div class="nstw"><table class="nstab"><thead><tr><th scope="col">Woche ab</th><th scope="col">Neue Konten</th><th scope="col">Beiträge</th>'+
  '<th scope="col">Kommentare</th><th scope="col">Prognosen</th><th scope="col">Geprüfte Charts</th></tr></thead><tbody>'+
  (D.weeks||[]).map(w=>'<tr><th scope="row">'+nsDate(w.w,{day:'numeric',month:'short',year:'2-digit'})+'</th>'+['konto','post','comment','fc','chart'].map(k=>'<td>'+nsNum(w[k])+'</td>').join('')+'</tr>').join('')+
  '</tbody></table></div><p class="mut nsnote">Nach 90 Tagen bleiben nur Tageszahlen, die Einträge je Gerät werden gelöscht.</p></section>';
 return h+nsMtHtml()}

const nsAdd=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
// Schalter und Hinweis zum einmaligen Aufräumen (oben auf der Seite)
function nsOffHtml(D){const on=nsOff(),c=D&&D.clean;
 let h='<div class="card nsbox nsoff"><button class="pssw fcsw" id="nsoff" role="switch" aria-checked="'+on+'" onclick="nsOffToggle()"><span><b>'+t('Dieses Gerät nicht zählen')+'</b><span class="mut cmsmall">'+
  t('Dein Admin-Konto zählt nie mit. Dieser Schalter gilt für dieses Gerät, wenn du nicht angemeldet bist; beim Anmelden als Admin geht er von selbst an.')+'</span></span><i aria-hidden="true"></i></button>';
 if(c)h+='<p class="mut nsnote" id="nsclean">'+esc(t('Rückwirkend entfernt am {0}: {1} Tageseinträge von dir ({2} Geräte), {3} Beiträge, {4} Kommentare, {5} Prognosen.',nsDate(String(c.at).slice(0,10),{day:'numeric',month:'short',year:'numeric'}),nsNum(c.rows),nsNum(c.devs),nsNum(c.post),nsNum(c.comment),nsNum(c.fc)))+' '+
  t('Runden und geprüfte Charts aus der Zeit davor lassen sich keinem Konto zuordnen und bleiben.')+'</p>';
 return h+'</div>'}
// Tabelle der letzten 14 Tage bis zum gewählten Tag: Runden gesamt (mit Balken) und je Modus, aktive angemeldet und Gäste
function nsDaysHtml(D,sel){const L=(D.days||[]).filter(x=>x.d<=sel).slice(-14).reverse();if(!L.length)return '';
 const ks=Object.keys(NSMODE),sum=x=>ks.reduce((a,k)=>a+(+(x.r||{})[k]||0),0),mx=Math.max(1,...L.map(sum));
 return '<h2 class="nsh2">'+t('Letzte 14 Tage')+'</h2><p class="mut nsnote">'+t('Runden je Modus und aktive Nutzer pro Tag (deutsche Zeit).')+'</p><div class="nstw"><table class="nstab nsdays"><thead><tr><th scope="col">'+t('Tag')+'</th><th scope="col">'+t('Runden')+'</th>'+
  ks.map(k=>'<th scope="col">'+NSMODE[k]+'</th>').join('')+'<th scope="col">'+t('Angemeldet')+'</th><th scope="col">'+t('Gäste')+'</th></tr></thead><tbody>'+
  L.map(x=>{const n=sum(x);return '<tr data-d="'+esc(x.d)+'"'+(x.d===sel?' class="on"':'')+'><th scope="row">'+nsDate(x.d,{weekday:'short',day:'numeric',month:'short'})+'</th><td class="nsdt"><span><i style="width:'+(n?Math.max(4,n/mx*48):0).toFixed(0)+'px"></i><b>'+nsNum(n)+'</b></span></td>'+
   ks.map(k=>'<td data-k="'+k+'">'+nsNum((x.r||{})[k])+'</td>').join('')+'<td data-a>'+nsNum(x.a)+'</td><td data-g>'+nsNum(x.g)+'</td></tr>'}).join('')+'</tbody></table></div>'}

// Herkunft: je eigenem Link Besuche, Besuche mit mindestens einer Runde und Anteil für den gewählten Tag, 7 und 30 Tage bis dahin (admin_stats → von)
const nsVonUrl=k=>{const s=(NSVON.find(x=>x[0]===k)||[])[2];return s?location.origin+'/'+s:shareUrl()+'?von='+k}; // kurze Adresse (z. B. /x), falls eingetragen
function nsVonCopy(k){const u=nsVonUrl(k);ocCopy(u).then(ok=>ok?toast(t('Link kopiert.')):window.prompt(t('Zum Kopieren markieren:'),u))}
function nsVonHtml(D){const V=D.von;let h='<section class="card nsbox" id="nsvon"><h2>'+t('Herkunft')+'</h2><p class="mut nsnote">'+t('Gezählt werden nur Besuche über diese Links, nicht alle Besuche.')+'</p>';
 h+=V?'<p class="mut nsnote">'+esc(t('Tag = {0}, 7 und 30 Tage = bis dahin. Ein Besuch = bis der Tab geschlossen wird.',nsDate(D.day||D.today,{weekday:'short',day:'numeric',month:'short'})))+'</p>':
  '<p class="mut">'+t('Diese Zahlen sind auf dem Server noch nicht eingerichtet (schema.sql erneut ausführen).')+'</p>';
 return h+NSVON.map(([k,l])=>'<div class="nsvl" data-von="'+k+'"><div class="nshd"><span class="nsvn"><b>'+t(l)+'</b><span class="mut nsnote" translate="no">'+esc(nsVonUrl(k).replace(/^https?:\/\//,''))+'</span></span>'+
   '<button class="pill" onclick="nsVonCopy(\''+k+'\')">'+t('Link kopieren')+'</button></div>'+
   (V?'<table class="nstab"><thead><tr><th scope="col"></th><th scope="col">'+t('Besuche')+'</th><th scope="col">'+t('mit Runde')+'</th><th scope="col">'+t('Anteil')+'</th></tr></thead><tbody>'+
    [['d1','Tag'],['d7','7 Tage'],['d30','30 Tage']].map(([p,n])=>{const x=(V[p]||{})[k]||{};return '<tr data-p="'+p+'"><th scope="row">'+t(n)+'</th><td>'+nsNum(x.b)+'</td><td>'+nsNum(x.r)+'</td><td>'+nsPct(x.r,+x.b||0)+'</td></tr>'}).join('')+'</tbody></table>':'')+'</div>').join('')+'</section>'}

// Marathon: Wert einer Zeile (Ø Punkte aus Punktsumme / beendete Läufe; „eingetragen“ gibt es nur bei Gästen)
function nsMtVal(z,k,gast){z=z||{};if(k==='claim'&&!gast)return '–';
 if(k==='avg'){const n=(+z.done||0)+(+z.quit||0);return n?nsNum(Math.round((+z.pts||0)/n)):'–'}return nsNum(z[k])}
function nsMtHtml(){const M=NSS.mt;
 let h='<section class="card nsbox nsmt" id="nsmt"><h2>'+t('Marathon diese Woche')+'</h2><p class="mut nsnote">'+t('Anonyme Zähler je Woche, ohne deine eigenen Admin-Durchläufe.')+'</p>';
 if(!M)return h+(NSS.mtErr?'<p class="mut">'+esc(NSS.mtErr)+'</p>':cmLoading)+'</section>';
 const W=M.weeks||[],cur=W.find(w=>w.week===M.week)||{week:M.week,g:{},a:{}},prev=W.filter(w=>w.week!==M.week);
 h+='<div class="nstw"><table class="nstab"><thead><tr><th scope="col">'+ewmKw(cur.week)+'</th><th scope="col">'+t('Gäste')+'</th><th scope="col">'+t('Angemeldet')+'</th></tr></thead><tbody>'+
  NSMT.map(([k,l])=>'<tr data-mt="'+k+'"><th scope="row">'+t(l)+'</th><td data-g>'+nsMtVal(cur.g,k,true)+'</td><td data-a>'+nsMtVal(cur.a,k,false)+'</td></tr>').join('')+'</tbody></table></div>';
 h+='<h2 class="nsh2">'+t('Marathon: Vorwochen')+'</h2>';
 if(!prev.length)return h+'<p class="mut">'+t('Noch keine Daten.')+'</p></section>';
 const head=['Gestartet','Etappe 1','Etappe 2','Etappe 3','Etappe 4','Komplett','Vorzeitig','Eingetragen','Ø Punkte'],ks=['start','e1','e2','e3','e4','done','quit','claim','avg'];
 h+='<div class="nstw"><table class="nstab nsmtw"><thead><tr><th scope="col">'+t('Woche')+'</th><th scope="col">'+t('Art')+'</th>'+head.map(x=>'<th scope="col">'+t(x)+'</th>').join('')+'</tr></thead><tbody>'+
  prev.map(w=>[['g','Gäste',true],['a','Angemeldet',false]].map(([s,l,g],j)=>'<tr data-w="'+esc(w.week)+'" data-s="'+s+'">'+(j?'':'<th scope="row" rowspan="2">'+ewmKw(w.week)+'</th>')+
   '<td class="nsmta">'+t(l)+'</td>'+ks.map(k=>'<td data-k="'+k+'">'+nsMtVal(w[s],k,g)+'</td>').join('')+'</tr>').join('')).join('')+'</tbody></table></div></section>';
 return h}

// Balken (eine Reihe, eine Farbe): Name, Balken, Wert; Tooltip über title
function nsBars(rows,val,tip){const mx=Math.max(1,...rows.map(r=>r[1]));
 return '<div class="nsbars">'+rows.map(([l,v],i)=>'<div class="nsbar" title="'+esc(l)+': '+(tip?tip(v,i):nsNum(v))+'"><span class="nsbl">'+esc(l)+'</span><span class="nsbt"><i style="width:'+
  (v?Math.max(2,v/mx*100):0).toFixed(1)+'%"></i></span><b class="nsbv">'+val(v,i)+'</b></div>').join('')+'</div>'}

// Linie: täglich aktive Nutzer, Fadenkreuz mit Datum und Wert (Maus und Finger); Breite fest im viewBox, skaliert mit der Karte
function nsLine(L){if(!L.length)return '<p class="mut">Noch keine Daten.</p>';
 const cw=(($('#view .cmw')||{}).clientWidth||640)-34,W=Math.round(Math.max(280,Math.min(760,cw))),H=W<480?180:200,pl=34,pr=10,pt=10,pb=24,mx=Math.max(4,...L.map(x=>x.n)),st=Math.pow(10,Math.floor(Math.log10(mx/2))),stp=[1,2,5,10].map(f=>f*st).find(s=>mx/s<=4)||st*10,top=Math.ceil(mx/stp)*stp;
 const X=i=>pl+(L.length<2?0:i/(L.length-1))*(W-pl-pr),Y=v=>pt+(1-v/top)*(H-pt-pb);
 let g='';for(let v=0;v<=top;v+=stp)g+='<line class="nsgr" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text class="nsax" x="'+(pl-6)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+nsNum(v)+'</text>';
 const ix=[0,Math.floor((L.length-1)/2),L.length-1];ix.forEach((i,j)=>{g+='<text class="nsax" x="'+X(i)+'" y="'+(H-6)+'" text-anchor="'+(j===0?'start':j===2?'end':'middle')+'">'+nsDate(L[i].d)+'</text>'});
 const d=L.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x.n).toFixed(1)).join(''),sum=L.reduce((s,x)=>s+x.n,0),last=L[L.length-1];
 NSS.line={L,X,Y,W,H,pt,pb};
 return '<div class="nsline"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Täglich aktive Nutzer, letzte '+L.length+' Tage: heute '+last.n+', im Schnitt '+(sum/L.length).toFixed(1).replace('.',',')+'">'+g+
  '<path class="nsln" d="'+d+'"/><line class="nsxh" id="nsxh" y1="'+pt+'" y2="'+(H-pb)+'" hidden/><circle class="nsdot" id="nsdot" r="4.5" hidden/>'+
  '<rect class="nshit" x="'+pl+'" y="0" width="'+(W-pl-pr)+'" height="'+H+'"/></svg><div class="nstip" id="nstip" hidden></div></div>'}
function nsLineBind(){const S=NSS.line,svg=$('.nsline svg'),tip=$('#nstip'),xh=$('#nsxh'),dot=$('#nsdot');if(!S||!svg)return;
 const show=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*S.W;let i=0,b=1e9;S.L.forEach((_,j)=>{const dd=Math.abs(S.X(j)-x);if(dd<b){b=dd;i=j}});
  const p=S.L[i],px=S.X(i),py=S.Y(p.n);xh.setAttribute('x1',px);xh.setAttribute('x2',px);dot.setAttribute('cx',px);dot.setAttribute('cy',py);xh.hidden=dot.hidden=false;
  tip.innerHTML='<b>'+nsDate(p.d,{weekday:'short',day:'numeric',month:'short'})+'</b><span>'+nsNum(p.n)+' aktiv</span><span class="mut">'+nsNum(p.a)+' angemeldet · '+nsGast(p.g)+'</span>';tip.hidden=false;
  const tx=px/S.W*r.width,tw=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(r.width-tw,tx-tw/2))+'px';tip.style.top=Math.max(0,py/S.H*r.height-tip.offsetHeight-12)+'px'};
 const hide=()=>{tip.hidden=xh.hidden=dot.hidden=true};
 svg.addEventListener('pointermove',show);svg.addEventListener('pointerdown',show);svg.addEventListener('pointerleave',hide)}

// ---- Erster Besuch und Verweildauer (20.12.2026, Lenny; admin_stats → first und days[].gr/e/vg/va). Bezug: gewählter Tag (Datum oben bei „Runden je Modus“)
// und die 7 Tage bis dahin. Gäste mit mindestens einer Runde, Einstufungen A–D und „umschauen“, Verweildauer je Besuch (Median, Durchschnitt; Gast/angemeldet),
// Zeit je Bereich, die 10 Lernseiten mit der meisten Zeit, Tabelle der letzten 14 Tage.
const NSAREA=[['start','Startseite'],['lern','Lernen'],['modi','Spielmodi'],['mt','EW-Marathon'],['own','Eigenen Chart prüfen'],['cm','Community']];
const NSEIN=[['a','A · Noch nie gemacht'],['b','B · Leichte Kenntnisse'],['c','C · Ich kenne die Regeln'],['d','D · Profi'],['u','Erst mal umschauen']];
const NSEINQ='2026-12-23',nsEinQ=(d,n)=>d<NSEINQ?'–':nsNum(n); // „Frage angezeigt“ (ein:q) wird erst seit diesem Tag gezählt, davor „–“
const nsDur=s=>{if(s==null)return '–';s=Math.round(+s||0);if(s<60)return t('{0} s',s);const m=Math.floor(s/60);
 return m<60?t('{0}:{1} min',m,String(s%60).padStart(2,'0')):t('{0} h {1} min',Math.floor(m/60),String(m%60).padStart(2,'0'))};
const nsPct=(a,b)=>b?Math.round((+a||0)/b*100)+' %':'–';
let NSLRN=null; // Kapitel des Regelwerks k1 … (Überschriften ## der deutschen Lernversion), einmal geladen
function nsLrnLoad(){if(NSLRN)return;NSLRN={};fetch('lernen/regelwerk-lernversion.md').then(r=>r.text()).then(md=>{let i=0;
 md.split('\n').forEach(l=>{const m=/^## (.+)/.exec(l);if(m)NSLRN['k'+(++i)]=m[1].trim()});if(CMS.v==='stats')cmRender()}).catch(()=>{})}
const nsLrnName=k=>k==='quiz'?t('Quiz'):k==='k0'?t('Regelwerk: Anfang und Inhalt'):NSLRN&&NSLRN[k]?t('Regelwerk: {0}',NSLRN[k]):t('Kapitel {0}',k.slice(1));
function nsFirstHtml(D){const F=D.first;let h='<section class="card nsbox nsfirst" id="nsfirst"><h2>'+t('Erster Besuch und Verweildauer')+'</h2>';
 if(!F)return h+'<p class="mut">'+t('Diese Zahlen sind auf dem Server noch nicht eingerichtet (schema.sql erneut ausführen).')+'</p></section>';
 nsLrnLoad();const sel=D.day||D.today,day=(D.days||[]).find(x=>x.d===sel)||{},de=day.e||{},vg=day.vg||{},va=day.va||{};
 h+='<p class="mut nsnote">'+esc(t('Tag = {0}, 7 Tage = bis dahin. Ohne Admin-Konto und Admin-Geräte.',nsDate(sel,{weekday:'short',day:'numeric',month:'short'})))+'</p>';
 const tile=(id,l,big,sub)=>'<div class="card nstile" id="'+id+'"><span class="nstl">'+l+'</span><b class="nstn">'+big+'</b><span class="nsts mut">'+sub+'</span></div>';
 h+='<div class="nstiles">'+tile('nsgr1',t('Gäste mit Runde · Tag'),nsPct(day.gr,day.g),t('{0} von {1} Gästen',nsNum(day.gr),nsNum(day.g)))+
  tile('nsgr7',t('Gäste mit Runde · 7 Tage'),nsPct(F.gr,F.g),t('{0} von {1} Gästen',nsNum(F.gr),nsNum(F.g)))+
  tile('nsvg',t('Verweildauer Gäste'),nsDur(F.vg&&F.vg.med),t('Median 7 Tage · Ø {0}',nsDur(F.vg&&F.vg.avg)))+
  tile('nsva',t('Verweildauer angemeldet'),nsDur(F.va&&F.va.med),t('Median 7 Tage · Ø {0}',nsDur(F.va&&F.va.avg)))+'</div>';
 const vr=(l,d,w)=>'<tr><th scope="row">'+l+'</th><td>'+nsDur(d.med)+'</td><td>'+nsDur(d.avg)+'</td><td>'+nsNum(d.n)+'</td><td>'+nsDur(w.med)+'</td><td>'+nsDur(w.avg)+'</td><td>'+nsNum(w.n)+'</td></tr>';
 h+='<h2 class="nsh2">'+t('Verweildauer je Besuch')+'</h2><p class="mut nsnote">'+t('Aktive Zeit: nur solange der Tab sichtbar ist, ohne Pausen über 2 Minuten.')+'</p>'+
  '<div class="nstw"><table class="nstab" id="nsvis"><thead><tr><th scope="col"></th><th scope="col">'+t('Median Tag')+'</th><th scope="col">'+t('Ø Tag')+'</th><th scope="col">'+t('Besuche Tag')+'</th>'+
  '<th scope="col">'+t('Median 7 Tage')+'</th><th scope="col">'+t('Ø 7 Tage')+'</th><th scope="col">'+t('Besuche 7 Tage')+'</th></tr></thead><tbody>'+
  vr(t('Gäste'),vg,F.vg||{})+vr(t('Angemeldet'),va,F.va||{})+'</tbody></table></div>';
 const ein=F.ein||{},en=NSEIN.reduce((s,[k])=>s+(+ein[k]||0),0);
 h+='<h2 class="nsh2">'+t('Einstufung beim ersten Besuch')+'</h2><p class="mut nsnote">'+t('7 Tage, {0}-mal angezeigt, {1} Antworten; in Klammern der gewählte Tag. „Angezeigt“ wird seit dem {2} gezählt.',nsEinQ(sel,ein.q),nsNum(en),nsDate(NSEINQ,{day:'numeric',month:'short',year:'numeric'}))+'</p><div id="nsein">'+
  nsBars([[t('Frage angezeigt'),+ein.q||0],...NSEIN.map(([k,l])=>[t(l),+ein[k]||0])],(v,i)=>i?nsNum(v)+' ('+nsNum(de[NSEIN[i-1][0]])+')':nsEinQ(sel,v)+' ('+nsEinQ(sel,de.q)+')')+'</div>';
 const A=F.areas||{},area=NSAREA.map(([k,l])=>[t(l),A['a:'+k]?+A['a:'+k].s:0]);
 h+='<h2 class="nsh2">'+t('Zeit pro Bereich')+'</h2><p class="mut nsnote">'+t('Summe der aktiven Zeit in 7 Tagen, alle Besuche.')+'</p><div id="nsarea">'+
  nsBars(area,v=>nsDur(v),(v,i)=>nsDur(v)+', '+t('{0} Besuche',nsNum((A['a:'+NSAREA[i][0]]||{}).n)))+'</div>';
 const L=Object.keys(A).filter(k=>k.startsWith('l:')).map(k=>[nsLrnName(k.slice(2)),+A[k].s||0,A[k].n]).sort((a,b)=>b[1]-a[1]).slice(0,10);
 h+='<h2 class="nsh2">'+t('Lernseiten: Top 10')+'</h2><p class="mut nsnote">'+t('Kapitel des Regelwerks und Quiz, nach aktiver Zeit in 7 Tagen.')+'</p><div id="nslrn">'+
  (L.length?nsBars(L,v=>nsDur(v),(v,i)=>nsDur(v)+', '+t('{0} Besuche',nsNum(L[i][2]))):'<p class="mut">'+t('Noch keine Daten.')+'</p>')+'</div>';
 const D14=(D.days||[]).filter(x=>x.d<=sel).slice(-14).reverse();
 h+='<h2 class="nsh2">'+t('Letzte 14 Tage')+'</h2><div class="nstw"><table class="nstab nsfd"><thead><tr><th scope="col">'+t('Tag')+'</th><th scope="col">'+t('Gäste')+'</th><th scope="col">'+t('mit Runde')+'</th>'+
  '<th scope="col">'+t('Anteil')+'</th><th scope="col">'+t('Median Gäste')+'</th><th scope="col">'+t('Median angemeldet')+'</th><th scope="col">'+t('Frage angezeigt')+'</th>'+NSEIN.map(([k])=>'<th scope="col">'+k.toUpperCase()+'</th>').join('')+'</tr></thead><tbody>'+
  D14.map(x=>'<tr data-d="'+esc(x.d)+'"'+(x.d===sel?' class="on"':'')+'><th scope="row">'+nsDate(x.d,{weekday:'short',day:'numeric',month:'short'})+'</th><td>'+nsNum(x.g)+'</td><td>'+nsNum(x.gr)+'</td><td>'+nsPct(x.gr,x.g)+'</td>'+
   '<td>'+nsDur((x.vg||{}).med)+'</td><td>'+nsDur((x.va||{}).med)+'</td><td data-k="q">'+nsEinQ(x.d,(x.e||{}).q)+'</td>'+NSEIN.map(([k])=>'<td data-k="'+k+'">'+nsNum((x.e||{})[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 return h+'<p class="mut nsnote">'+t('Anonym: zufällige Besuchs-ID, die mit dem Tab verfällt, keine IP-Adresse, kein Fingerabdruck. Nach 90 Tagen gelöscht.')+'</p></section>'}
