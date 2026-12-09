/* js/community/uebersetzen.js – Nutzertexte übersetzen mit DeepL (09.12.2026, Lenny). Beiträge, Kommentare und Privatnachrichten tragen ihre Sprache (lang,
   beim Absenden in der Datenbank erkannt, supabase/schema.sql Abschnitt „Übersetzen mit DeepL“). Ist sie anders als die Sprache der App, steht unter dem Text
   ein kleiner Knopf „Übersetzen“ (Gäste: „Zum Übersetzen anmelden“). Ein Tipp holt die Übersetzung über die Edge Function uebersetzen (nie automatisch),
   zeigt sie an Stelle des Originals und darunter „Übersetzt mit DeepL · Original anzeigen“. Übersetzungen bleiben in dieser Sitzung (TRX); der Server
   speichert sie je Text und Sprache für alle, höchstens 50 neue je Nutzer am Tag.
   Einbau: Text über trEl(Tag, Klasse, Art, Id, 'title'|'body', Original) (Klasse aus SPR_USER, damit nichts nachübersetzt wird), danach trBtn(Art, Id, lang).
   Klicks über einen Capture-Listener; Testzugriff TRX. */
const TRX={}; // 'post:5' → {title, body, on, busy}
const trK=(k,id)=>k+':'+id;
// Text-Element: Übersetzung (falls eingeschaltet) bzw. Original; das Original steht im Attribut data-tr0 (zum Zurückschalten ohne Neuaufbau)
function trEl(tag,cls,k,id,f,orig){const x=TRX[trK(k,id)],s=x&&x.on&&x[f]!=null?x[f]:orig;
 return '<'+tag+' class="'+cls+'" data-trt="'+trK(k,id)+':'+f+'" data-tr0="'+esc(orig||'')+'"'+(x&&x.on?' lang="'+LANG+'"':'')+'>'+cmTxt(s)+'</'+tag+'>'}
// Knopf bzw. Hinweis unter dem Text; nichts bei gleicher bzw. unbekannter Sprache oder ausgeschalteter Community
function trBtn(k,id,lang){if(!CM_ON||!lang||lang===LANG)return '';const key=trK(k,id),x=TRX[key],a=' data-trw="'+key+'" data-lang="'+lang+'"';
 if(x&&x.on)return '<p class="trw on"'+a+'><span class="trn">Übersetzt mit DeepL</span> · <button type="button" class="trb" data-tro="'+key+'">Original anzeigen</button></p>';
 if(!CMS.me||CMS.me.anon)return '<p class="trw"'+a+'><button type="button" class="trb" data-trlogin="1">Zum Übersetzen anmelden</button></p>';
 return '<p class="trw"'+a+'><button type="button" class="trb" data-tr="'+key+'"'+(x&&x.busy?' disabled':'')+'>'+(x&&x.busy?'Übersetze …':'Übersetzen')+'</button></p>'}
// Anzeige an dieser Stelle neu setzen, ohne den Bildschirm neu aufzubauen (Scrollposition und Eingaben bleiben)
function trPaint(key){const x=TRX[key];
 document.querySelectorAll('[data-trt^="'+key+':"]').forEach(el=>{const f=el.dataset.trt.split(':')[2],on=x&&x.on&&x[f]!=null;
  el.innerHTML=cmTxt(on?x[f]:el.dataset.tr0);if(on)el.setAttribute('lang',LANG);else el.removeAttribute('lang')});
 document.querySelectorAll('[data-trw="'+key+'"]').forEach(w=>{const[k,id]=key.split(':');w.outerHTML=trBtn(k,+id,w.dataset.lang)})}
// Fehler der Function bzw. Datenbank in einen Satz (Codes aus supabase/functions/uebersetzen und tr_source)
function trErr(e){const m=String(e&&e.message||e||'');
 const T={limit_translate:'Du hast heute schon 50 Texte übersetzt. Morgen geht es weiter.',same_lang:'Dieser Text ist schon in deiner Sprache.',
  need_account:'Zum Übersetzen anmelden.',not_signed_in:'Zum Übersetzen anmelden.',no_target:'Diesen Text gibt es nicht mehr.',not_found:'Diesen Text gibt es nicht mehr.',
  tr_quota:'Die Übersetzungen sind für diesen Monat aufgebraucht. Versuch es später noch einmal.',tr_busy:'Gerade wird viel übersetzt. Versuch es gleich noch einmal.',
  tr_config:'Übersetzen ist auf dem Server noch nicht eingerichtet.',tr_failed:'Die Übersetzung hat nicht geklappt. Versuch es bitte noch einmal.'};
 for(const k in T)if(m.includes(k))return T[k];
 if(/non-2xx|404|not found/i.test(m))return T.tr_config; // Function noch nicht veröffentlicht
 return cmErrText(e,CMS.me)}
async function trGo(key){const x=TRX[key]||(TRX[key]={});if(x.busy)return;
 if(x.title!==undefined||x.body!==undefined){x.on=true;trPaint(key);return} // schon geholt: kein neuer Aufruf
 const[k,id]=key.split(':');x.busy=true;trPaint(key);
 try{const sb=await cmSb();let r;try{r=await sb.functions.invoke('uebersetzen',{body:{kind:k,id:+id,lang:LANG}})}catch(_){throw new Error('network')}
  if(r.error){let m=r.error.message||'error';try{const j=await r.error.context.json();if(j&&j.error)m=j.error}catch(_){}if(/failed to send|fetch/i.test(m))m='network';throw new Error(m)}
  const d=r.data||{};if(d.error)throw new Error(d.error);x.title=d.title;x.body=d.body;x.on=true}
 catch(e){toast(trErr(e))}
 finally{x.busy=false;trPaint(key)}}
// Klicks (ein Weg für Beitrag, Kommentare und Privatchat); Capture, damit Tipps auf Beitrag bzw. Sprechblase nichts anderes auslösen
addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tr],[data-tro],[data-trlogin]');if(!b)return;e.preventDefault();e.stopPropagation();
 if(b.dataset.trlogin){cmGo('login');return}
 if(b.dataset.tro){const x=TRX[b.dataset.tro];if(x){x.on=false;trPaint(b.dataset.tro)}return}
 trGo(b.dataset.tr)},true);
