/* js/sprache.js – Sprache der Oberfläche: Deutsch (Standard) oder English. Neu am 08.12.2026 (Lenny), zweites Skript direkt nach js/konfig.js.
   Übersicht: docs/sprache.md. Kurz:
   · Schlüssel = deutscher Text. lang/en.json ordnet jedem deutschen Text den englischen zu ({0}, {1} … für Zahlen, Namen usw.).
     Deutsch braucht keine Datei (der Schlüssel ist der Text); lang/de.json ist die Liste aller Schlüssel (für die Prüfung, wird nicht geladen).
     Fehlt ein englischer Text, bleibt der deutsche stehen.
   · t('Text', a, b) im Code: übersetzt den Schlüssel und setzt {0}, {1} … ein (für confirm, Canvas, document.title und Sätze mit Namen).
   · Alles, was als HTML bzw. Text ins Dokument kommt, übersetzt sprTree beim Einfügen (innerHTML, insertAdjacentHTML, textContent, innerText
     und ein MutationObserver als Netz): je Textknoten der ganze Text bzw. ein Muster aus lang/en.json („Noch {0} Wellen“). Werte in der Logik
     (Musternamen, Regel-IDs, gespeicherte Daten) bleiben deutsch, übersetzt wird nur die Anzeige. Elemente mit translate="no" bleiben
     unverändert (Beiträge, Namen, Lerninhalte, Impressum/Datenschutz).
   · Wahl: localStorage waveChecker.lang = {de: Zeitpunkt, en: Zeitpunkt}, die jüngere gilt; ohne Wahl die erste Browsersprache, die Deutsch oder
     Englisch ist (auch de-AT, en-GB), sonst English (seit 27.12.2026, Lenny; vorher sonst Deutsch).
     Angemeldet über den Fortschritt im Konto abgeglichen (FSKEYS 'lang', js/community/fortschritt.js), so gilt sie auf allen Geräten.
     ?lang=en bzw. ?lang=de setzt die Wahl. Automatisierte Browser (navigator.webdriver, die Tests) starten ohne Wahl auf Deutsch.
   Nicht übersetzte deutsche Texte sammelt SPR_MISS (Testzugriff, tests/sprache.js). */
const SPR_KEY='waveChecker.lang';
const sprLoad=()=>{try{const o=JSON.parse(localStorage.getItem(SPR_KEY));return o&&typeof o==='object'?o:{}}catch(_){return {}}};
const sprWahl=o=>{const d=+(o&&o.de)||0,e=+(o&&o.en)||0;return d||e?(e>d?'en':'de'):null};
const LANG=(()=>{let q=null;try{q=new URLSearchParams(location.search).get('lang')}catch(_){}
 if(q==='en'||q==='de'){const o=sprLoad();o[q]=Date.now();try{localStorage.setItem(SPR_KEY,JSON.stringify(o))}catch(_){}}
 const w=sprWahl(sprLoad());if(w)return w;
 if(navigator.webdriver)return 'de';
 const N=navigator.languages&&navigator.languages.length?[...navigator.languages]:[navigator.language||''];
 for(const l of N){const m=/^(de|en)(?![a-z])/i.exec(l);if(m)return m[1].toLowerCase()}return 'en'})(); // 27.12.2026 (Lenny): weder Deutsch noch Englisch → Englisch
const LOC=LANG==='en'?'en-US':'de-DE'; // für toLocaleDateString usw.
document.documentElement.lang=LANG;
// Titel, Beschreibung, Vorschau-Texte und Manifest auf Englisch (09.12.2026). Vorschau-Dienste lesen kein JavaScript: für sie gibt es en/index.html
if(LANG==='en'){const T='Wave Checker – Elliott Wave Trainer',D='Learn and practice Elliott waves and check your own counts against the rulebook. Free in your browser, no sign-up.';
 document.title=T;const m=(s,v)=>{const e=document.head.querySelector(s);if(e)e.setAttribute('content',v)};
 m('meta[name="description"]',D);m('meta[property="og:title"]',T);m('meta[property="og:description"]',D);m('meta[property="og:locale"]','en_US');m('meta[property="og:locale:alternate"]','de_DE');
 m('meta[property="og:image"]',location.origin+'/icons/og-en.png');m('meta[property="og:url"]',location.origin+'/en/');
 const mf=document.head.querySelector('link[rel="manifest"]');if(mf)mf.setAttribute('href','/manifest.en.webmanifest')}
// Englische Texte laden (nur auf Englisch; synchron, damit beim Laden berechnete Texte und die erste Ansicht schon englisch sind)
const SPR={ex:new Map(),raw:new Map(),pat:new Map(),pat0:[]};
let SPR_ON=false;const SPR_MISS=new Set();
const sprNz=s=>String(s).replace(/[\s  ]+/g,' ').trim();
if(LANG==='en'){try{const x=new XMLHttpRequest();x.open('GET','lang/en.json',false);x.send();
  if(x.status===200){const j=JSON.parse(x.responseText);
   Object.entries(j).forEach(([k,v])=>{if(k[0]==='_'||typeof v!=='string'||!v)return;SPR.raw.set(k,v);const n=sprNz(k);
    if(!/\{\d+\}/.test(n)){SPR.ex.set(n,v);return}
    // Muster: {n} trifft beliebigen Text (auch leer); einsortiert nach dem längsten festen Wort (schnelle Suche je Textknoten)
    const lit=n.replace(/\{\d+\}/g,' ').trim(),ids=[];const re=new RegExp('^'+n.split(/(\{\d+\})/).map(p=>{const m=p.match(/^\{(\d+)\}$/);if(m){ids.push(+m[1]);return '(.*?)'}return p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('')+'$');
    const ws=lit.match(/[A-Za-zÄÖÜäöüß]{2,}/g),p={re,ids,v,len:lit.replace(/\s/g,'').length};
    if(!ws){SPR.pat0.push(p);return}const a=ws.sort((x,y)=>y.length-x.length)[0].toLowerCase();if(!SPR.pat.has(a))SPR.pat.set(a,[]);SPR.pat.get(a).push(p)});
   SPR.pat.forEach(l=>l.sort((x,y)=>y.len-x.len));SPR.pat0.sort((x,y)=>y.len-x.len);SPR_ON=true}}catch(_){}}
// Zahl im englischen Format: 1,5 → 1.5; 1.234 → 1,234. Schon englisch formatierte Zahlen (toLocaleString(LOC): 65,000 bzw. 1,234.5) bleiben
// (09.12.2026: vorher wurde aus „65,000“ in einem Muster „65.000“). Deutsche Zahlen mit genau drei Nachkommastellen und ohne Tausenderpunkt
// erzeugt die App nicht (Prozente 1 Stelle, Kurse über toLocaleString).
const sprNum=s=>/^[+\-−]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)?s:/^[+\-−]?\d{1,3}(\.\d{3})+(,\d+)?$|^[+\-−]?\d+,\d+$/.test(s)?s.replace(/[.,]/g,c=>c===','?'.':','):s;
// Alle Zahlen in einem Text ("61,8 % von 1.234" → "61.8 % von 1,234")
const sprNums=s=>s.replace(/[+\-−]?\d+(?:[.,]\d+)+/g,sprNum);
// Link zum Teilen (09.12.2026): Startseite in der Sprache des Teilenden. /en/ hat englische Vorschau-Texte (Open Graph) und leitet auf /?lang=en
const shareUrl=()=>location.origin+(LANG==='en'?'/en/':'/');
// Regelsatz über Teilwellen („Teilwelle (4) in Welle 3 überschneidet Teilwelle (1)“, gespeicherte Prüfergebnisse, 23.12.2026): als Satz über Wellen
// nachschlagen („Welle 4 überschneidet Welle 1“) und die Labels wieder einsetzen. Labels jeder Größe: 4, (4), iv, (iv), A, (a) …
const SPR_ROM={i:'1',ii:'2',iii:'3',iv:'4',v:'5'};
function sprSub(core,dp){if(!/^Teilwelle \(?\w+\)?/.test(core))return null;const M={};
 const k=core.replace(/Teilwelle (\(?(\w+)\)?)( in Welle (\S+))?/g,(x,l,c,i,w)=>{const n=SPR_ROM[c]||c.toUpperCase();if(!M[n])M[n]={l,w};return 'Welle '+n}),v=sprTr(k,dp);if(v==null)return null;
 return v.replace(/\b([Ww])ave (\w+)/g,(x,W,n)=>{const m=M[n];if(!m)return x;const r=(W==='W'?'Subwave ':'subwave ')+m.l+(m.w?' in wave '+m.w:'');m.w='';return r})}
// Aneinandergesetzte Texte („Tipp 3: Regelwerk, Abschnitt Diagonale. Welle 4 …“, „(Regelwerk, Abschnitt …) …“, „· gerade eben“, „# Fragen & Antworten“;
// 31.12.2026, Lenny, Großtest: sie blieben halb deutsch, weil ein allgemeines Muster wie „{0} am {1}“ den ganzen Text zerteilte). Jeder Teil wird für sich
// nachgeschlagen; hat ein Teil keinen eigenen Eintrag, null: dann gelten die Muster wie bisher.
function sprTeile(c){let m;const ein=s=>{const e=SPR.ex.get(s),z=e==null&&SPR.raw.get(s+'{0}');return e!=null?e:z?z.replace('{0}',''):sprTeile(s)},zwei=(x,y,f)=>{const a=ein(x),b=a==null?null:ein(y)||sprTr(y,1);return b==null?null:f(a,b)};
 if(m=c.match(/^([·#]) (.+)$/)){const a=ein(m[2])||(/^vor \d+ /.test(m[2])?sprTr(m[2],1):null);return a==null?null:m[1]+' '+a}
 if(m=c.match(/^(.+) ·$/)){const a=ein(m[1]);return a==null?null:a+' ·'}
 if(m=c.match(/^Tipp (\d):$/))return 'Hint '+m[1]+':'; // danach folgt ein eigenes Element (Stufe „Regel“)
 if(m=c.match(/^Tipp (\d): (.+)$/)){const a=ein(m[2]);return a==null?null:'Hint '+m[1]+': '+a}
 if(m=c.match(/^In den Subwellen von Welle (\S+): (.+)$/)){const a=ein(m[2]),k=SPR.raw.get('In den Subwellen von Welle {0}:');return a==null||k==null?null:k.replace('{0}',m[1])+' '+a}
 if(m=c.match(/^\((Regelwerk, Abschnitt [^()]+)\) (.+)$/))return zwei(m[1],m[2],(a,b)=>'('+a+') '+b);
 if(m=c.match(/^(Regelwerk, Abschnitt [^.]+)\. (.+)$/))return zwei(m[1],m[2],(a,b)=>a+'. '+b);
 if(m=c.match(/^„([^„“]+)“ \((Regelwerk, Abschnitt [^()]+)\)$/))return zwei(m[1],m[2],(a,b)=>'“'+a+'” ('+b+')');
 return null}
// Text übersetzen (exakt, sonst Muster; Einsätze werden selbst übersetzt). null = nicht gefunden
function sprTr(core,dp){if(!SPR_ON||!core)return null;const e=SPR.ex.get(core);if(e!=null)return e;const u=sprSub(core,dp);if(u!=null)return u;const tl=sprTeile(core);if(tl!=null)return tl;if((dp|0)>2)return null;
 // Ganz in Anführungszeichen („Welle 2 unter dem Start von Welle 1“): erst das Innere übersetzen, sonst zerteilt es ein allgemeines Muster wie
 // „{0} von {1}“ (halb deutsch in „Muster erkennen“, 27.12.2026, Lenny)
 const q=core.match(/^„([^„“]+)“$/),qi=q&&sprTr(q[1].trim(),(dp|0)+1);if(qi!=null)return '“'+qi+'”';
 const ws=core.match(/[A-Za-zÄÖÜäöüß]{2,}/g);let L=[];if(ws){const s=new Set(ws.map(w=>w.toLowerCase()));s.forEach(w=>{const l=SPR.pat.get(w);if(l)L=L.concat(l)})}
 L=L.concat(SPR.pat0);if(L.length>1)L.sort((x,y)=>y.len-x.len);
 for(const p of L){const m=core.match(p.re);if(!m)continue;const cap=[];p.ids.forEach((id,i)=>{cap[id]=m[i+1]});
  return p.v.replace(/\{(\d+)\}/g,(x,i,at)=>{const c=cap[i];if(c==null)return '';const z=c.trim();if(!z||p.v[at-1]==='@')return c; // @{0}: @Name, nie übersetzen (24.12.2026)
   const r=/[A-Za-zÄÖÜäöüß]/.test(z)?sprTr(z,(dp|0)+1):null;
   if(r==null&&/[A-Za-zÄÖÜäöüß]/.test(z))sprMiss(z);return r!=null?c.replace(z,r):c.replace(z,sprNums(z))})}
 return null}
// Für beliebigen Text zur Laufzeit (z. B. Namen von Mustern): übersetzt, sonst unverändert
const tx=s=>{if(!SPR_ON||s==null)return s;const v=sprTr(sprNz(s));return v!=null?v:s};
// Im Code: t('Noch {0} Wellen', n)
function t(k,...a){let s=k;if(SPR_ON){const v=SPR.raw.get(k);if(v!=null)s=v;else{const w=sprTr(sprNz(k));if(w!=null)s=w}}
 return a.length?String(s).replace(/\{(\d+)\}/g,(m,i)=>a[i]!=null?a[i]:m):s}
// ---- Ganze Sätze mit Platzhaltern (23.12.2026, Lenny: „setzt die Zählung ③–④ fort“ blieb auf Englisch deutsch). Das Dokument wird je Textknoten übersetzt;
// steht mitten im Satz ein Element (Kreis-Label, <b>, Knopf), zerfällt er in Bruchstücke ohne Eintrag. satz('… {0} …', a, b) setzt deshalb den ganzen
// Satz vorher in beiden Sprachen zusammen (Schlüssel wie bei t(), exakt in lang/en.json): als Text die Sprache der App, .de = deutsch (für alles, was
// gespeichert wird). Einsätze: Text wird übersetzt, HTML bleibt, ein Satz bleibt ein Satz, satzRoh(x) wird nie übersetzt (Namen, Titel von Nutzern).
// Einzahl und Mehrzahl sind eigene Schlüssel. Nie Satzteile mit + verketten, nur ganze Sätze.
function Satz(de,en){this.de=de;this.en=en}Satz.prototype.toString=function(){return LANG==='en'?this.en:this.de};
const satzRoh=s=>new Satz(String(s),String(s)),satzDe=v=>v instanceof Satz?v.de:String(v==null?'':v),
 satzKette=(l,sep=' ')=>new Satz(l.map(satzDe).join(sep),l.map(x=>x instanceof Satz?x.en:tx(String(x))).join(sep)); // mehrere ganze Sätze bzw. eine Liste
const satz=(k,...a)=>{const fill=(s,en)=>s.replace(/\{(\d+)\}/g,(m,i,at)=>{const v=a[i];if(v==null)return '';if(v instanceof Satz)return en?v.en:v.de;const x=String(v);
  return !en||s[at-1]==='@'||x.includes('<')?x:/[A-Za-zÄÖÜäöüß]{2,}/.test(x)?String(tx(x)):sprNums(x)}),de=fill(k,false);if(!SPR_ON)return new Satz(de,de);
 const e=SPR.raw.get(k);if(e==null)sprMiss(k);return new Satz(de,e==null?de:fill(e,true))};
const SPR_DE=/[äöüßÄÖÜ„]|\b(der|die|das|den|dem|und|nicht|ist|mit|ein|eine|einen|du|dein|deine|noch|zum|zur|von|für|auf|bei|oder|wird|sind|Welle|Wellen|Zurück|Weiter|Punkte|Muster|Regel|Neu|Alle|Keine|Kein|Lernen|Spielmodi)\b/;
const sprMiss=s=>{if(SPR_DE.test(s)&&SPR_MISS.size<5000)SPR_MISS.add(s)};
// ---- Dokument übersetzen
const SPRT=new WeakMap(),SPRA=new WeakMap(),SPR_AT=['title','placeholder','aria-label','alt','aria-roledescription'];
// Inhalte der Nutzer (Titel, Texte, Kommentare, Privatnachrichten, Chart-Titel) bleiben, wie sie geschrieben wurden.
// .cmu = selbst gewählter Name (24.12.2026, Lenny: ein Anzeigename „Impuls“ wurde auf Englisch zu „Impulse“). Jede Stelle mit @Namen oder Anzeigenamen
// bekommt die Klasse (cmuH unten bzw. direkt am Element). Auch aria-label usw. am Element bleiben dann, wie sie sind: vorher mit t() bauen.
const SPR_USER='.cmu,.cmtitle,.cmexc,.cmpt,.cmbody,.dmt,.gltt,.zlvt,.cmzt,.fcnm,.fpnote';
const cmuH=(n,nach='')=>'<span class="cmu">'+esc(n)+nach+'</span>'; // nach: Trenner wie „ · “ gleich mit hinein
const sprSkip=el=>!el||(el.nodeType===1&&(/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(el.tagName)||el.getAttribute('translate')==='no'||el.isContentEditable||el.matches(SPR_USER)));
const sprNo=el=>{for(let e=el;e&&e.nodeType===1;e=e.parentNode)if(sprSkip(e))return true;return false};
function sprText(n){const d=n.data;if(SPRT.get(n)===d)return;let o=d;const c=sprNz(d);
 if(c&&/[A-Za-zÄÖÜäöüß]/.test(c)){const v=sprTr(c);if(v!=null){o=d.match(/^\s*/)[0]+v+d.match(/\s*$/)[0];if(o!==d)n.data=o}else sprMiss(c)}
 SPRT.set(n,o)}
function sprAttr(el,a){const v=el.getAttribute(a);if(v==null)return;let m=SPRA.get(el);if(m&&m[a]===v)return;if(!m)SPRA.set(el,m={});let o=v;const c=sprNz(v);
 if(c&&/[A-Za-zÄÖÜäöüß]/.test(c)){const r=sprTr(c);if(r!=null&&r!==v){o=r;el.setAttribute(a,r)}else if(r==null&&a!=='aria-label')sprMiss(c)}m[a]=o}
function sprWalk(n){if(n.nodeType===3){sprText(n);return}if(n.nodeType!==1&&n.nodeType!==11)return;if(n.nodeType===1){
  if(n.tagName==='TEXTAREA'&&n.getAttribute('translate')!=='no'){for(const a of SPR_AT)if(n.hasAttribute(a))sprAttr(n,a);return} // Eingabe nie, Platzhalter und Titel schon
  if(sprSkip(n))return;
  for(const a of SPR_AT)if(n.hasAttribute(a))sprAttr(n,a)}
 for(let c=n.firstChild;c;c=c.nextSibling)sprWalk(c)}
function sprTree(n){if(!SPR_ON||!n)return;if(n.nodeType===3){if(!sprNo(n.parentNode))sprText(n);return}if(n.nodeType===1&&n.parentNode&&sprNo(n.parentNode))return;sprWalk(n)}
if(SPR_ON){
 const wrap=(P,name,after)=>{const d=Object.getOwnPropertyDescriptor(P,name);if(!d||!d.set)return;
  Object.defineProperty(P,name,{configurable:true,enumerable:d.enumerable,get:d.get,set(v){d.set.call(this,v);after(this)}})};
 wrap(Element.prototype,'innerHTML',el=>sprTree(el));
 wrap(Node.prototype,'textContent',n=>sprTree(n));
 wrap(HTMLElement.prototype,'innerText',el=>sprTree(el));
 const ia=Element.prototype.insertAdjacentHTML;Element.prototype.insertAdjacentHTML=function(w,h){ia.call(this,w,h);sprTree(/^(beforebegin|afterend)$/i.test(w)&&this.parentNode?this.parentNode:this)};
 const sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(a,v){sa.call(this,a,v);if(SPR_AT.includes(a)&&!sprNo(this.tagName==='TEXTAREA'?this.parentNode:this))sprAttr(this,a)};
 new MutationObserver(rs=>{for(const r of rs){if(r.type==='childList')r.addedNodes.forEach(sprTree);else if(r.type==='characterData'){if(!sprNo(r.target.parentNode))sprText(r.target)}
  else if(r.type==='attributes'&&!sprNo(r.target))sprAttr(r.target,r.attributeName)}})
  .observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:SPR_AT});
 const w=window.confirm,al=window.alert,pr=window.prompt;window.confirm=m=>w(tx(m));window.alert=m=>al(tx(m));window.prompt=(m,d)=>pr(tx(m),d);
 sprTree(document.documentElement);
}
// ---- Hinweis auf Englisch: Rechtliches deutsch (Lerninhalte sind seit 08.12.2026 übersetzt, der Hinweis „coming soon“ entfällt)
const sprNoteLegal=()=>LANG==='en'?'<p class="sprnote" lang="en">Legal notice in German</p>':'';
// Inhalt, der deutsch bleibt (Lerninhalte, Rechtstexte, Beiträge): nicht übersetzen, Sprache für Vorlesen und Silbentrennung
const SPRDE=' translate="no" lang="de"';
// Lerninhalte (Lernversion, Quiz, Tutorials, seit 08.12.2026): kommen schon in der gewählten Sprache aus eigener Datei, werden nie nachgeschlagen
const SPRLRN=LANG==='en'?' translate="no" lang="en"':SPRDE;
// ---- Umschalter „Deutsch / English“ (Rang-Blatt, js/ui/raenge.js) und „DE | EN“ (Kopfzeile, js/ui/kopfzeile.js, 27.12.2026). Wahl speichern,
// angemeldet sofort ins Konto, offene Zähler der Statistik abschicken (nsVorNeu, sonst zählt das Neuladen doppelt), dann neu laden
const sprPickHtml=()=>'<div class="sprpick" translate="no"><p class="rkh">'+(LANG==='en'?'Language':'Sprache')+'</p><div class="sprsw" role="group" aria-label="'+(LANG==='en'?'Language':'Sprache')+'">'+
 [['de','Deutsch'],['en','English']].map(([l,n])=>'<button type="button" data-lang="'+l+'" lang="'+l+'" aria-pressed="'+(LANG===l)+'">'+n+'</button>').join('')+'</div></div>';
const sprHdHtml=()=>[['de','Deutsch'],['en','English']].map(([l,n])=>'<button type="button" data-lang="'+l+'" lang="'+l+'" aria-label="'+n+'" title="'+n+'" aria-pressed="'+(LANG===l)+'">'+l.toUpperCase()+'</button>').join('');
async function sprSet(l){if(l!=='de'&&l!=='en')return;const o=sprLoad();o[l]=Date.now();try{localStorage.setItem(SPR_KEY,JSON.stringify(o))}catch(_){}
 if(typeof fsRun==='function'){try{await Promise.race([fsRun('save'),new Promise(r=>setTimeout(r,3000))])}catch(_){}}
 if(l!==LANG){if(typeof nsVorNeu==='function')await nsVorNeu();const u=new URL(location.href);if(u.searchParams.has('lang')){u.searchParams.delete('lang');location.replace(u.pathname+u.search+u.hash)}else location.reload()}}
const SPRBT='.sprsw [data-lang],.sprhd [data-lang]';
function sprPickBind(o){o.querySelectorAll(SPRBT).forEach(b=>b.onclick=()=>{if(b.getAttribute('aria-pressed')==='true')return;
 o.querySelectorAll(SPRBT).forEach(x=>x.disabled=true);sprSet(b.dataset.lang)})}
