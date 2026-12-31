/* js/ui/lernen.js – Lernbereich: zeigt lernen/regelwerk-lernversion.md (mdToHtml, showLearn, learn, peek), Bild-Zoom.
   Zeile [[cheatsheet]] in der Datei: Cheat Sheet mit allen Mustern (js/ui/cheat-sheet.js, 27.12.2026).
   Aufgeteilt aus index.html am 26.11.2026 (Lenny). */
// ---- 5) Lernbereich: zeigt lernen/regelwerk-lernversion.md (die menschenlesbare Fassung des Regelwerks) 1:1 als Seite.
// Die Markdown-Datei ist die Quelle: Text nur dort ändern, die Seite liest sie bei jedem Öffnen neu.
// Unterstützt wird genau das, was die Datei nutzt: Überschriften, Absätze, fett/kursiv, Listen, Tabellen,
// Bilder mit kursiver Bildunterschrift in der Zeile darunter.
// Englisch (08.12.2026, Lenny): eigene Datei lernen/regelwerk-lernversion.en.md, inhaltlich identisch. Kapitel und Unterkapitel werden
// im Code weiter mit den deutschen Überschriften angesprochen (Quiz-Abschnitte, Blitz, „Jetzt üben“); lrnEn übersetzt sie für die Suche.
const LMD=LANG==='en'?'lernen/regelwerk-lernversion.en.md':'lernen/regelwerk-lernversion.md';
const LRN_EN={'Was sind Elliott-Wellen?':'What are Elliott waves?','So liest du dieses Regelwerk':'How to read this rulebook','Grundbegriffe und Fibonacci':'Basics and Fibonacci',
 'Alle Muster auf einen Blick':'All patterns at a glance','Der Impuls (1-2-3-4-5)':'The Impulse (1-2-3-4-5)','Das Zigzag (A-B-C)':'The Zigzag (A-B-C)',
 'Die Flats (A-B-C, 3-3-5)':'The Flats (A-B-C, 3-3-5)','Dreiecke (A-B-C-D-E)':'Triangles (A-B-C-D-E)','Diagonalen (1-2-3-4-5)':'Diagonals (1-2-3-4-5)',
 'Komplexe Korrekturen: W-X-Y und W-X-Y-X-Z':'Complex corrections: W-X-Y and W-X-Y-X-Z','Quelle':'Source',
 'Die Regeln des Impulses':'The rules of the impulse','Was für alle Flats gilt':'What applies to all flats','Die drei Varianten im Vergleich':'The three variants compared',
 'Wo Dreiecke vorkommen':'Where triangles occur','Die zwei Arten':'The two types','Was für alle Diagonalen gilt':'What applies to all diagonals',
 'Leading Diagonale':'Leading Diagonal','Beendende Diagonale':'Ending Diagonal','Expandierende Diagonale':'Expanding Diagonal'};
// Deutsche Überschrift (ganz oder Anfang, klein geschrieben wie in UEBEN/QUIZKAP) → englische; auf Deutsch unverändert
const lrnEn=s=>{if(LANG!=='en'||!s)return s;if(LRN_EN[s])return LRN_EN[s];const w=s.match(/^Welle (\w)$/);if(w)return 'Wave '+w[1];
 const l=s.toLowerCase(),k=Object.keys(LRN_EN).find(x=>x.toLowerCase().startsWith(l));return k?LRN_EN[k]:s};

// „Jetzt üben“ am Ende eines Kapitels: Anfang der Kapitelüberschrift (klein geschrieben) → Muster für „Chart durchzählen“
const UEBEN=[['der impuls',['imp']],['das zigzag',['zig']],['die flats',['fr','fe','fru']],['dreiecke',['trk','tre']],['diagonalen',['dl','db','de']],['komplexe korrekturen',['dz','tz']]];
// „Kapitel abfragen“: Anfang der Kapitelüberschrift → Quiz-Kategorie in quiz/fragen.json (gilt auch umgekehrt für „Kapitel lesen“)
const QUIZKAP=[['grundbegriffe','Grundbegriffe & Fibonacci'],['der impuls','Impuls'],['das zigzag','Zigzag'],['die flats','Flats'],['dreiecke','Dreiecke'],['diagonalen','Diagonalen'],['komplexe korrekturen','Komplexe Korrekturen']];
let LEARN=null; // gemerkte Ansicht (DOM-Knoten, Hauptmenü-Button, Scrollposition), zu der „Zurück“ führt
let PEEK=null;  // Quiz-Ansicht, zu der „← Zurück zum Quiz“ führt, während man im Regelwerk nachliest
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>');
// Listenpunkte, die mit „Regel“, „Warnsignal“ oder „Faustregel“ beginnen, werden Karten mit Stufen-Abzeichen.
// Der Text bleibt 1:1: Das Abzeichen zeigt genau das Anfangswort, ein folgender Doppelpunkt bleibt (unsichtbar) erhalten.
function lvLi(x){const m=x.match(/^(Regel|Warnsignal|Faustregel|Rule of thumb|Warning sign|Rule)(:?)/);if(!m)return '<li>'+inl(x)+'</li>';
 const s={Regel:'regel',Warnsignal:'warn',Faustregel:'faust',Rule:'regel','Warning sign':'warn','Rule of thumb':'faust'}[m[1]];
 return '<li class="lv '+{regel:'r',warn:'w',faust:'f'}[s]+'"><span class="stufe s-'+s+'">'+m[1]+(m[2]?'<span class="c">:</span>':'')+'</span>'+inl(x.slice(m[0].length).replace(/^,? /,' '))+'</li>'} // „Regel, **Alternation:** …“: kein Komma hinter dem Abzeichen (31.12.2026, Lenny, Großtest)
// Kapitel-Reiter: der Reiter des Kapitels, das gerade oben steht, ist blau
// Kapitelleiste (Lenny, 26.10.2026): eine Zeile innerhalb der Textkanten. Sichtbar ist ein Fenster aufeinanderfolgender Kapitel,
// die vollständig hineinpassen; das aktuelle Kapitel ist immer dabei. Beim Scrollen nach unten wandert das Fenster nach rechts.
function tocWatch(v){const tabs=[...v.querySelectorAll('.toc a')],hs=[...v.querySelectorAll('.learn h2')],bar=v.querySelector('.toc');
 let s=0,wd=[],lastW=0;
 const measure=()=>{tabs.forEach(a=>a.classList.remove('out'));wd=tabs.map(a=>a.getBoundingClientRect().width);lastW=bar.clientWidth};
 const fits=(i,j)=>{let w=0;for(let x=i;x<=j;x++)w+=wd[x]+(x>i?6:0);return w<=bar.clientWidth+.5};
 const win=k=>{if(bar.clientWidth!==lastW)measure();
  if(k<s)s=k;while(s<k&&!fits(s,k))s++;                               // aktuelles Kapitel muss ins Fenster
  let e=s;while(e+1<tabs.length&&fits(s,e+1))e++;                      // nach rechts auffüllen
  while(s>0&&fits(s-1,e))s--;                                          // am Ende: Platz links nutzen
  tabs.forEach((a,i)=>a.classList.toggle('out',i<s||i>e))};
 measure();
 const upd=()=>{let k=0;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<120)k=i});tabs.forEach((a,i)=>a.classList.toggle('act',i===k));win(k)};
 window.onresize=()=>{if(!document.contains(bar))return window.onresize=null;measure();upd()};
 window.onscroll=()=>{if(!document.contains(v.querySelector('.toc')))return window.onscroll=null;upd()};upd();}
function mdToHtml(md){
 const L=md.replace(/\r/g,'').split('\n'),out=[],toc=[],subs=[];let i=0,chap=null,title='',tocAt=-1;
 // Inhaltsverzeichnis (02.12.2026, Lenny): automatisch aus den Kapitelüberschriften (##) und Unterkapiteln (Zeile nur aus **fett**),
 // steht direkt nach dem ersten Kapitel („Was sind Elliott-Wellen?“); jedes Kapitel danach endet mit „↑ Inhalt“.
 const upLink=()=>{if(chap&&tocAt>=0)out.push('<p class="lup"><a href="#inhalt" data-up="1">'+t('↑ Inhalt')+'</a></p>')};
 const cm=p=>{const c=chap.toLowerCase();return c.startsWith(p)||c.startsWith(lrnEn(p).toLowerCase())};
 const ueben=()=>{const e=chap&&UEBEN.find(([p])=>cm(p)),q=chap&&QUIZKAP.find(([p])=>cm(p));
  if(e||q)out.push('<p class="ueben">'+(e?e[1].map(k=>'<button class="p" data-ueben="'+k+'" data-kap="lk-'+toc.length+'">'+t('Jetzt üben')+(e[1].length>1?': '+tx(PAT[k].title):'')+'</button>').join(''):'')+
   (e?'<button data-blitz="'+e[0]+'" data-kap="lk-'+toc.length+'">'+t('Blitz-Training')+'</button>':'')+(e?'<button class="p" data-progn="'+e[1].join(',')+'" data-kap="lk-'+toc.length+'">'+t('Prognose üben')+'</button>':'')+(q?'<button data-quiz="'+esc(q[1])+'">'+t('Kapitel abfragen')+'</button>':'')+'</p>')};
 const isBlock=l=>/^(#{1,3} |\[\[|\||!\[|- |\d+\. )/.test(l);
 while(i<L.length){const l=L[i];
  if(!l.trim()){i++;continue}
  const h=l.match(/^(#{1,3}) (.*)/);
  if(h){i++;
   if(h[1].length===2){ueben();upLink();if(toc.length===1&&tocAt<0)tocAt=out.length;chap=h[2];toc.push(h[2]);subs.push([]);out.push('<h2 id="lk-'+toc.length+'">'+inl(h[2])+'</h2>')}
   else if(h[1].length===1)title='<h1>'+inl(h[2])+'</h1>'; // Titel steht über dem Inhaltsverzeichnis
   else out.push('<h3>'+inl(h[2])+'</h3>');
   continue}
  if(l.trim()==='[[cheatsheet]]'){i++;out.push(csHtml());continue}
  if(l.startsWith('|')){const rows=[],cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
   while(i<L.length&&L[i].startsWith('|'))rows.push(L[i++]);
   out.push('<table><thead><tr>'+cells(rows[0]).map(c=>'<th>'+inl(c)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.slice(2).map(r=>'<tr>'+cells(r).map(c=>'<td>'+inl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>');continue}
  const im=l.match(/^!\[(.*?)\]\((.*?)\)\s*$/);
  if(im){i++;while(i<L.length&&!L[i].trim())i++;
   const c=i<L.length&&L[i].match(/^\*(.+)\*\s*$/);if(c)i++; // Bildunterschrift (z. B. „Chart erstellt mit TradingView“) gehört direkt unter das Bild
   out.push('<figure><img src="lernen/'+esc(im[2])+'" alt="'+esc(im[1])+'" loading="lazy">'+(c?'<figcaption>'+inl(c[1])+'</figcaption>':'')+'</figure>');continue}
  if(/^- /.test(l)||/^\d+\. /.test(l)){const ol=/^\d/.test(l),re=ol?/^\d+\. /:/^- /,it=[];
   while(i<L.length&&re.test(L[i]))it.push(L[i++].replace(re,''));
   out.push('<'+(ol?'ol':'ul')+'>'+it.map(lvLi).join('')+'</'+(ol?'ol':'ul')+'>');continue}
  const sb=chap&&l.match(/^\*\*([^*]+)\*\*\s*$/);
  if(sb&&(i+1>=L.length||!L[i+1].trim()||isBlock(L[i+1]))){i++;const S=subs[subs.length-1];S.push(sb[1]);out.push('<p class="lsub" id="lk-'+toc.length+'-'+S.length+'"><b>'+inl(sb[1])+'</b></p>');continue}
  const p=[];do p.push(L[i++]);while(i<L.length&&L[i].trim()&&!isBlock(L[i]));out.push('<p>'+inl(p.join(' '))+'</p>');
 }
 ueben();upLink();
 if(tocAt>=0)out.splice(tocAt,0,'<nav class="ltoc" id="inhalt" aria-labelledby="ltoch"><p class="ltoch" id="ltoch">'+t('Inhalt')+'</p><ol>'+
  toc.map((t,j)=>'<li><a href="#lk-'+(j+1)+'" data-go="lk-'+(j+1)+'">'+inl(t)+'</a>'+(subs[j].length?'<ol>'+subs[j].map((u,k)=>'<li><a href="#lk-'+(j+1)+'-'+(k+1)+'" data-go="lk-'+(j+1)+'-'+(k+1)+'">'+inl(u)+'</a></li>').join('')+'</ol>':'')+'</li>').join('')+'</ol></nav>');
 return{html:out.join(''),toc,title};
}
// Lernbereich betreten: die aktuelle Ansicht (z. B. ein laufender Modus) wird samt Zustand aufgehoben, nicht neu gestartet
function enterLearn(){const v=$('#view'),f=document.createDocumentFragment();
 LEARN={f,menu:$('#menu').hidden,tolearn:$('#tolearn').hidden,y:window.scrollY};
 while(v.firstChild)f.appendChild(v.firstChild);}
// kap: Kapitel-ID (lk-…) oder Abschnitt wie in quiz/fragen.json („Kapitel › Unterabschnitt“), zu dem gesprungen wird
async function learn(kap){
 if(LEARN&&$('.learn'))return jumpTo(kap); // Lernseite ist schon offen
 if(!LEARN)enterLearn();
 await showLearn(kap);
}
async function showLearn(kap){pathMark('learn');const v=$('#view');
 $('#tolearn').hidden=true;$('#menu').hidden=false;closeZoom();v.innerHTML='<p class="mut">Lädt …</p>';window.scrollTo(0,0);
 let md;
 try{const r=await fetch(LMD,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);md=await r.text()}
 catch(_){if(LEARN)v.innerHTML='<div class="card"><p class="bad">Die Lernseite konnte nicht geladen werden.</p><button class="p" onclick="learnBack()">← Zurück</button></div>';return}
 if(!LEARN)return; // inzwischen woandershin gewechselt
 const {html,toc,title}=mdToHtml(md),back='<button onclick="learnBack()">'+(PEEK?(PEEK.why?(PEEK.why.from==='post'?'← Zurück zum Beitrag':PEEK.why.from==='ls'?'← Zurück zum Lernstand':'← Zurück zu meiner Zählung'):'← Zurück zum Quiz'):'← Zurück')+'</button>';
 v.innerHTML='<div class="learn">'+back+(PEEK?'':lernTabs('regel'))+'<div class="lrnde"'+SPRLRN+'>'+title+'<nav class="toc" aria-label="'+t('Kapitel')+'">'+
  toc.map((t,j)=>{const k=t.replace(/\s*\(.*?\)/g,'').replace(/:.*$/,''); /* Handy: Kurzname ohne Klammern (Lenny, 26.10.2026) */return '<a href="#lk-'+(j+1)+'" data-j="'+(j+1)+'">'+(k===t?inl(t):'<span class="tl">'+inl(t)+'</span><span class="ts">'+inl(k)+'</span>')+'</a>'}).join('')+'</nav>'+html+'</div><p>'+back+'</p>'+rechtFuss()+'</div>'; // Lernversion bleibt Deutsch (SPRDE, englische Version 08.12.2026, Lenny)
 tocWatch(v); // aktiver Reiter folgt dem Kapitel, das man gerade liest
 v.querySelectorAll('[data-j]').forEach(a=>a.onclick=e=>{e.preventDefault();$('#lk-'+a.dataset.j).scrollIntoView({behavior:'smooth'})});
 v.querySelectorAll('[data-go],[data-up]').forEach(a=>a.onclick=e=>{e.preventDefault();learnGo(a.dataset.up?'inhalt':a.dataset.go)});
 v.querySelectorAll('.learn figure img').forEach(im=>im.onclick=()=>zoom(im));csBind(v);
 jumpTo(kap); // z. B. direkt zum Kapitel des Musters, von dem man kam
 v.querySelectorAll('[data-ueben]').forEach(b=>b.onclick=()=>{LEARN=PEEK=null;$('#menu').hidden=false;$('#tolearn').hidden=false;$('#tolearn').dataset.kap=b.dataset.kap;window.scrollTo(0,0);count(PAT[b.dataset.ueben])});
 v.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>quizStart(b.dataset.quiz,true));
 v.querySelectorAll('[data-blitz]').forEach(b=>b.onclick=()=>{LEARN=PEEK=null;$('#menu').hidden=false;$('#tolearn').hidden=false;$('#tolearn').dataset.kap=b.dataset.kap;window.scrollTo(0,0);blitzKap(b.dataset.blitz)});
 v.querySelectorAll('[data-progn]').forEach(b=>b.onclick=()=>{LEARN=PEEK=null;$('#menu').hidden=false;$('#tolearn').hidden=false;$('#tolearn').dataset.kap=b.dataset.kap;window.scrollTo(0,0);progn(b.dataset.progn)}); // „Kapitel abfragen“: ohne Lese-Hinweis
}
// Sanft zu einem Kapitel bzw. zum Inhaltsverzeichnis scrollen: Ziel liegt knapp unter der mitlaufenden Kapitelleiste (.toc), nie verdeckt (02.12.2026)
// Bilder laden erst beim Vorbeiscrollen (loading=lazy) und schieben den Text nach unten: Nach dem Scrollen wird nachgemessen und höchstens
// viermal nachgeführt; ein Tipp, Wischen oder Mausrad des Nutzers beendet das sofort.
let LGT=0;
function learnGo(id){const el=document.getElementById(id);if(!el)return;const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const want=()=>{const bar=$('.learn .toc'),bh=bar?bar.getBoundingClientRect().height:0,max=document.documentElement.scrollHeight-innerHeight;
  return Math.max(0,Math.min(max,Math.round(el.getBoundingClientRect().top+window.scrollY-bh-12-(TM.on?TM.H:0))))};
 const go=()=>window.scrollTo({top:want(),behavior:rm?'auto':'smooth'});
 clearInterval(LGT);go();el.setAttribute('tabindex','-1');el.focus({preventScroll:true});
 let last=-1,still=0,n=0;const t0=Date.now(),stop=()=>{clearInterval(LGT);['wheel','touchstart','keydown'].forEach(e=>removeEventListener(e,stop,true))};
 ['wheel','touchstart','keydown'].forEach(e=>addEventListener(e,stop,true));
 LGT=setInterval(()=>{if(!document.contains(el)||Date.now()-t0>6000)return stop();const y=window.scrollY;
  if(y!==last){last=y;still=0;return}if(++still<3)return;
  if(Math.abs(want()-y)>2&&n++<4){still=0;go()}else stop()},50)}
function jumpTo(kap){let el=kap&&document.getElementById(kap);
 if(kap&&!el){const [c,sub]=kap.split(' › ').map(lrnEn),lc=c.toLowerCase();
  el=[...document.querySelectorAll('.learn h2')].find(h=>h.textContent===c||h.textContent.toLowerCase().startsWith(lc));
  // zuerst die fette Zwischenüberschrift, erst dann ein Absatz oder eine Liste, die so beginnt (31.12.2026: „Welle 2“ landete in der Regelliste davor)
  if(el&&sub){const N=[];for(let n=el.nextElementSibling;n&&n.tagName!=='H2';n=n.nextElementSibling)N.push(n);const st=x=>x&&x.textContent.trim().startsWith(sub);
   el=N.find(n=>n.tagName==='P'&&st(n.firstElementChild)&&st(n))||N.find(st)||el}}
 el?el.scrollIntoView():window.scrollTo(0,0);}
// Aus dem Quiz kurz im Regelwerk nachlesen: Quiz-Ansicht aufheben, „← Zurück zum Quiz“ setzt sie wieder ein
function peek(kap){const v=$('#view'),f=document.createDocumentFragment();while(v.firstChild)f.appendChild(v.firstChild);
 PEEK={f,y:window.scrollY};showLearn(kap);}
// Reiter im Lernbereich (30.11.2026): Regelwerk und Quiz (das Quiz wohnt jetzt hier, keine eigene Insel mehr)
const lernTabs=a=>'<nav class="ltabs" aria-label="Lernbereich">'+[['regel','Regelwerk','showLearn()'],['quiz','Quiz','quizMenu()']].map(([k,t,f])=>'<button'+(k===a?' class="on" aria-current="page"':' onclick="'+f+'"')+'>'+t+'</button>').join('')+'</nav>';
// Zurück dorthin, wo man vorher war (gemerkte Ansicht wieder einsetzen)
function learnBack(){closeZoom();
 if(PEEK){const p=PEEK;PEEK=null;if(p.why&&LEARN&&LEARN.why)LEARN=null; /* „Warum?“ (05.12.2026): Platzhalter wieder weg */const v=$('#view');v.innerHTML='';v.appendChild(p.f);window.scrollTo(0,p.y);return}
 const s=LEARN;LEARN=null;
 if(!s)return home();
 const v=$('#view');v.innerHTML='';v.appendChild(s.f);$('#menu').hidden=s.menu;$('#tolearn').hidden=s.tolearn;window.scrollTo(0,s.y);}
// Bild vergrößern: Vollbild mit Bildunterschrift, Tippen oder Escape schließt
function zoom(im){const fc=im.parentNode.querySelector('figcaption'),d=document.createElement('div');d.className='lb';d.id='lb';
 d.innerHTML='<button class="lbx">Schließen ✕</button><img src="'+esc(im.getAttribute('src'))+'" alt="'+esc(im.alt)+'">'+(fc?'<p>'+fc.innerHTML+'</p>':'');
 d.querySelector('.lbx').onclick=closeZoom;d.onclick=e=>{if(e.target===d)closeZoom()};document.body.appendChild(d);}
function closeZoom(){const d=$('#lb');if(d)d.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeZoom()});
