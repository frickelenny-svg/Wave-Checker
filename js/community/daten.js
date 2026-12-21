/* js/community/daten.js – Community (Chats): Verbindung zu Supabase. Einstellungen (CM_CFG), Laden von supabase-js erst beim Öffnen,
   Aufrufe der Datenbank-Funktionen (cmRpc, Fehlertexte cmErrText), Gast-Anmeldung (cmAuth), Bot-Schutz-Haken (cmCaptcha, Turnstile),
   Bilder verkleinern und hochladen (cmShrink, cmUpload), Links erkennen (CM_LINK), Zeit- und Rang-Anzeige.
   Die Regeln selbst stehen in supabase/schema.sql (Row Level Security); hier wird nur vorab geprüft, damit die Meldung schneller kommt.
   Neu am 30.11.2026 (Lenny). Übersicht: docs/community.md */
const CM_CFG={
 url:'https://yepybpgsnlxfeaqidkqj.supabase.co',
 key:'sb_publishable_vG_sRRJgG3a8d3celZC9OQ_IUJ4yOKy', // öffentlicher Schlüssel (darf im Browser stehen; Schutz über RLS)
 bucket:'community',
 // Cloudflare Turnstile (01.12.2026), Modus „Managed“: Site-Key (öffentlich). Gast-Beiträge und -Kommentare gehen mit dem Token an die
 // Edge Function gast-schreiben (supabase/functions/), die es mit dem Secret TURNSTILE_SECRET prüft. Leer = Gäste schreiben direkt (alte Datenbank).
 turnstile:'0x4AAAAAAGZfZIlKMzY-5E9W',
 fn:'gast-schreiben',
 // Anmelde-Code (15.12.2026, Lenny): Gültigkeit wie „Email OTP Expiration“ im Supabase-Dashboard (Minuten; nur für die Meldung „abgelaufen“,
 // Supabase meldet falsch und abgelaufen gleich), Wartezeit bis „Code erneut senden“ (Sekunden, Supabase erlaubt eine Mail je 60 s), falsche Versuche je Code
 otpMin:60,otpWait:60,otpMax:5,
 authCaptcha:false, // true nur, wenn zusätzlich Supabase Auth → Attack Protection → Captcha eingeschaltet ist (Token auch bei der Anmeldung)
 // supabase-js 2.115.0 (UMD) liegt im Projekt, keine Verbindung zu einem CDN (30.11.2026); lädt erst beim Öffnen der Community
 sbjs:'js/community/supabase-js.js'};
// Freigeschaltet am 30.11.2026 (Lenny), Schalter APP_CFG.community in js/konfig.js: Insel im Hauptmenü und Station am Handy-Pfad. false = wieder verstecken (Insel, Station, Teilen-Knopf,
// Link „Community-Regeln“ im Fußbereich weg). ?community=1 öffnet die Community direkt (Ziel des Anmelde-Links aus der E-Mail).
const CM_ON=APP_CFG.community,CM_DIRECT=/[?&]community=1(&|#|$)/.test(location.search);
// Fehler aus dem Anmelde-Link (09.12.2026, Lenny): Supabase leitet bei abgelaufenem bzw. ungültigem Link mit #error=…&error_code=otp_expired&error_description=…
// (bzw. ?error=… beim PKCE-Ablauf) zurück. Früher erschien dazu nichts bzw. der rohe englische Text. Jetzt: Code merken, Adresse säubern (bevor supabase-js
// sie liest), Community mit dem Anmelde-Blatt und einer Meldung in der Sprache der App öffnen (community(), js/start.js).
const CM_AUTHERR=(()=>{try{const h=new URLSearchParams(location.hash.replace(/^#/,'')),q=new URLSearchParams(location.search),g=k=>h.get(k)||q.get(k);
 const e=g('error'),c=g('error_code');if(!e&&!c)return null;const d=g('error_description')||'';
 const u=new URL(location.href);['error','error_code','error_description'].forEach(k=>u.searchParams.delete(k));u.hash='';history.replaceState(null,'',u.pathname+u.search);
 return {code:String(c||e),desc:d}}catch(_){return null}})();
function cmAuthErrText(x){const s=String(x&&(x.code+' '+x.desc)||'');
 if(/otp_expired|expired/i.test(s))return 'Der Anmelde-Link ist abgelaufen oder wurde schon benutzt. Fordere hier einen neuen an.';
 if(/bad_code_verifier|flow_state|code verifier|both auth code and code verifier/i.test(s))return 'Öffne den Anmelde-Link im selben Browser, in dem du ihn angefordert hast, oder fordere hier einen neuen an.';
 if(/invalid|access_denied|otp/i.test(s))return 'Der Anmelde-Link ist ungültig. Fordere hier einen neuen an.';
 return 'Die Anmeldung hat nicht geklappt. Fordere hier einen neuen Anmelde-Link an.'}
const CM_LIM={guest:{post:5,comment:30},acct:{post:20,comment:100}}; // Tageslimits, gleich wie in schema.sql
const CM_MAXIMG=200*1024; // Bilder werden vorher auf höchstens 200 KB verkleinert (Bucket erlaubt 256 KB)
// Links (Gäste): dieselbe Regel wie has_link() in schema.sql
const CM_LINK=/(https?:|www\.|[a-z0-9-]\.(com|de|net|org|io|ly|me|co|info|xyz|app|gg|to|ru|cn|tk|eu|at|ch|uk|us|biz|link|site|online|shop|club|top|live|pro|vip|cc|tv|ai|bit)([^a-z0-9]|$))/i;
const CM_REASONS=[['spam','Spam oder Werbung'],['beleidigend','Beleidigend'],['anlage','Falsche Anlageversprechen'],['sonstiges','Sonstiges']];
const CM_SECT={lernen:{t:'Elliott-Wellen lernen',h:'Fragen zu den Regeln, für alle'},all:{t:'Allgemein',h:'offen für alle'},
 gold:{t:'Gold+',h:'posten ab Rang Gold oder per Uprank'}};
const CM_NICK='waveChecker.commNick',CM_AUTHKEY='waveChecker.commAuth'; // Spitzname der Gäste; Anmeldung (Supabase-Sitzung, auch die zufällige Gast-ID)

let CMSB=null,CMSBP=null;
// supabase-js erst laden, wenn die Community geöffnet wird (Tests setzen window.CM_FAKE_SB)
function cmSb(){if(CMSB)return Promise.resolve(CMSB);if(window.CM_FAKE_SB)return Promise.resolve(CMSB=window.CM_FAKE_SB);
 return CMSBP||(CMSBP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=CM_CFG.sbjs;s.async=true;
  s.onload=()=>{try{CMSB=window.supabase.createClient(CM_CFG.url,CM_CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:CM_AUTHKEY}});res(CMSB)}catch(e){CMSBP=null;rej(e)}};
  s.onerror=()=>{CMSBP=null;s.remove();rej(new Error('network'))};document.head.appendChild(s)}))}

// ---- Startseite (30.11.2026): neuester Beitrag und neue Beiträge seit dem letzten Besuch der Chat-Liste. Ohne supabase-js: zwei kleine Abfragen
// per REST (channel_list, post_list mit 1 Beitrag), höchstens einmal pro Minute.
// Ungelesen (seit 04.12.2026, Lenny): letzter Besuch je Chat als Zeitpunkt (localStorage waveChecker.commSeen = {t: {Chat: Zeitpunkt}};
// das alte Format {n: Anzahl} wird nicht mehr gelesen), Konten zusätzlich im Konto (channel_unread führt beides zusammen, channel_seen_set beim Öffnen).
const CM_SEEN='waveChecker.commSeen';let CMTZ=null;
async function cmRest(fn,args){if(window.CM_FAKE_SB){const r=await window.CM_FAKE_SB.rpc(fn,args||{});if(r.error)throw new Error(r.error.message||'error');return r.data}
 const H={apikey:CM_CFG.key,'Content-Type':'application/json'},tk=cmTok();if(tk)H.Authorization='Bearer '+tk; // mit Anmeldung: Ungelesen aus dem Konto (04.12.2026)
 const r=await fetch(CM_CFG.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:H,body:JSON.stringify(args||{})});
 if(!r.ok){let m='network';try{const j=await r.json();if(j&&j.message)m=String(j.message)}catch(_){}throw new Error(m)} // Fehlertext des Servers (z. B. limit_user, 08.12.2026)
 return r.json()}
// gespeicherte Sitzung (supabase-js) für die REST-Abfragen der Startseite, nur solange gültig
function cmTok(){try{const s=JSON.parse(localStorage.getItem(CM_AUTHKEY)||'null');return s&&s.access_token&&(s.expires_at||0)*1000>Date.now()+6e4?s.access_token:null}catch(_){return null}}
// {t: Besuche je Chat, i: erster Start auf diesem Gerät} – der erste Start ist kein Besuch (überdeckt nie den Stand im Konto)
function cmSeenRaw(){try{const s=JSON.parse(localStorage.getItem(CM_SEEN)||'null');return s&&typeof s==='object'?s:{}}catch(_){return{}}}
function cmSeenMap(){const s=cmSeenRaw();return s.t&&typeof s.t==='object'?s.t:{}}
function cmSeenPut(m,set,init){try{const s=cmSeenRaw(),t=cmSeenMap();Object.keys(m||{}).forEach(k=>{if(set||!t[k]||Date.parse(m[k])>Date.parse(t[k]))t[k]=m[k]});
  localStorage.setItem(CM_SEEN,JSON.stringify({t,i:typeof s.i==='string'?s.i:init||undefined}))}catch(_){}}
// Ungelesen je Chat holen: {Chat: Anzahl}; Server ohne channel_unread (schema.sql noch nicht ausgeführt) → keine Zahlen
async function cmUnread(rest){try{const i=cmSeenRaw().i,r=await(rest?cmRest:cmRpc)('channel_unread',{p_seen:cmSeenMap(),p_init:typeof i==='string'?i:null});if(r)cmSeenPut(r.seen||{},false,r.init);return r&&r.u||{}}catch(e){return{}}}
const cmUnSum=u=>Object.values(u||{}).reduce((a,n)=>a+(+n||0),0);
// Chat geöffnet: sofort im Browser (Uhr des Geräts), dann der Zeitpunkt des Servers (Konten: im Konto gespeichert)
function cmSeenNow(ch){cmSeenPut({[ch]:new Date().toISOString()},true);if(CMS.unread)delete CMS.unread[ch];CMNEU=cmUnSum(CMS.unread);tabDot();
 cmRpc('channel_seen_set',{p_channel:ch}).then(t=>{if(t)cmSeenPut({[ch]:t},true)},()=>{})}
function cmTeaser(){if(CMTZ&&Date.now()-CMTZ.t<6e4)return CMTZ.p;
 const p=(async()=>{const[ch,u]=await Promise.all([cmRest('channel_list'),cmUnread(true)]),last=(ch||[]).filter(c=>c.last).sort((a,b)=>a.last<b.last?1:-1)[0];
  const post=last?((await cmRest('post_list',{p_channel:last.id,p_limit:1}))||[])[0]||null:null;return{ch:ch||[],post,chan:last,u}})();
 CMTZ={t:Date.now(),p};p.catch(()=>{CMTZ=null});return p}

// Fehler der Datenbank (Code aus raise exception) bzw. von Supabase in einen Satz für die Oberfläche
function cmErrText(e,me){const m=String(e&&(e.message||e.error_description||e)||''),acct=me&&!me.anon,L=acct?CM_LIM.acct:CM_LIM.guest;
 const T={not_signed_in:'Bitte melde dich zuerst an.',banned:'Dieses Gerät bzw. Konto ist für die Community gesperrt.',
  need_account:'Hier posten nur angemeldete Mitglieder ab Rang Gold.',need_rank:'Hier posten erst Mitglieder ab Rang Gold. Ein Mitglied ab Gold kann dich upranken.',
  need_name:'Wähle zuerst deinen Namen.',bad_name:'Der Name muss 2 bis 24 Zeichen lang sein.',no_links:'Links sind in Gastbeiträgen nicht erlaubt.',
  limit_post:'Für heute hast du die Grenze von '+L.post+' Beiträgen erreicht. Morgen geht es weiter.',
  limit_comment:'Für heute hast du die Grenze von '+L.comment+' Kommentaren erreicht. Morgen geht es weiter.',
  name_taken:'Diesen Namen hat schon jemand. Wähle bitte einen anderen.',rank_too_low:'Du kannst andere nur bis zu deinem eigenen Rang upranken.',
  target_capped:'Der Rang dieses Mitglieds wurde von der Moderation zurückgesetzt.',target_not_account:'Gäste kann man nicht upranken.',
  own_content:'Eigene Beiträge kannst du nicht melden.',no_post:'Diesen Beitrag gibt es nicht mehr.',no_comment:'Diesen Kommentar gibt es nicht mehr.',
  not_allowed:'Das darfst du nicht.',not_admin:'Nur für die Moderation.',need_body:'Schreib noch einen Text.',need_image:'Wähle noch ein Bild.',
  bad_image:'Das Bild ließ sich nicht zuordnen. Bitte lade es noch einmal hoch.',no_channel:'Diesen Chat gibt es nicht.',target_banned:'Dieses Mitglied ist gesperrt.',
  // Freunde und Privatchats (01.12.2026)
  need_handle:'Wähle zuerst deinen @Namen.',handle_bad:'Der @Name braucht 3 bis 20 Zeichen: Buchstaben, Zahlen und _.',handle_taken:'Diesen @Namen hat schon jemand.',
  handle_wait:'Deinen @Namen kannst du nur alle 30 Tage ändern.',limit_requests:'Du hast schon 20 offene Anfragen. Warte, bis welche angenommen werden, oder zieh welche zurück.',
  blocked:'Das geht nicht: Einer von euch hat den anderen blockiert.',not_friends:'Ihr seid nicht befreundet. Schick zuerst eine Freundschaftsanfrage.',
  no_request:'Diese Anfrage gibt es nicht mehr.',no_chat:'Diesen Chat gibt es nicht.',limit_dm:'Du schreibst sehr schnell. Warte kurz (höchstens 60 Nachrichten pro Minute).',
  too_long:'Die Nachricht ist zu lang (höchstens 2000 Zeichen).',file_big:'Die Datei ist größer als 5 MB.',file_type:'Nur Bilder (PNG, JPG, WebP) und PDF-Dateien.',
  bad_file:'Die Datei ließ sich nicht zuordnen. Bitte noch einmal senden.',upload_denied:'Die Datei ließ sich nicht hochladen. Höchstens 50 Dateien am Tag, nur an Freunde.',not_self:'Das geht nicht mit dir selbst.',
  // Emoji-Reaktionen (07.12.2026)
  limit_react:'Du reagierst sehr schnell. Warte kurz (höchstens 60 Reaktionen pro Minute).',no_target:'Darauf kann man gerade nicht reagieren.',bad_emoji:'Diese Reaktion gibt es nicht.',
  // Admin-Testmodus (21.12.2026)
  test_mode:'Im Testmodus wird nichts auf dem Server gespeichert.',test_expired:'Der Testmodus ist abgelaufen.'};
 for(const k in T)if(m.includes(k))return T[k];
 if(cmMissing(e))return 'Diese Funktion ist auf dem Server noch nicht eingerichtet. Versuch es später noch einmal.';
 if(/anonymous sign-ins are disabled/i.test(m))return 'Gastbeiträge sind gerade nicht möglich. Melde dich per E-Mail-Link an.';
 if(/not_guest|config/.test(m))return 'Die Community ist gerade nicht erreichbar. Versuch es später noch einmal.';
 if(/captcha/i.test(m))return 'Der Bot-Schutz hat nicht geklappt. Tippe noch einmal auf den Knopf. Klappt es wieder nicht: Werbe- bzw. Tracking-Blocker für diese Seite ausschalten oder einen anderen Browser nehmen.';
 // Anmelde-Link (01.12.2026, Lenny: Schul-E-Mail zeigte nur „Das hat nicht geklappt“): Fehler von Supabase Auth genauer benennen
 if(/error sending|sending (confirmation|magic link)/i.test(m))return 'Die Anmelde-Mail ließ sich gerade nicht verschicken. Versuch es später noch einmal.';
 if(/only request this after|after \d+ seconds/i.test(m))return 'Ein Anmelde-Link ist schon unterwegs. Schau in dein Postfach (auch Spam) oder warte eine Minute.';
 if(/email.*(invalid|format)|validate email/i.test(m))return 'Diese E-Mail-Adresse wird nicht angenommen. Prüf die Schreibweise.';
 if(/signups? not allowed|signup.*disabled/i.test(m))return 'Neue Konten sind gerade nicht möglich.';
 if(/rate limit|too many/i.test(m))return 'Zu viele Versuche in kurzer Zeit. Warte bitte etwas.';
 if(/maximum allowed size|payload too large|413/i.test(m))return 'Das Bild ist zu groß.';
 // Weitere Meldungen von Supabase Auth und Storage (09.12.2026), damit nie der rohe englische Text erscheint
 if(/otp_expired|token has expired|link.*expired|expired.*link/i.test(m))return cmAuthErrText({code:'otp_expired',desc:''});
 if(/jwt expired|invalid jwt|session.*(missing|not found)|refresh token/i.test(m))return 'Deine Anmeldung ist abgelaufen. Lade die Seite neu und melde dich wieder an.';
 if(/email not confirmed/i.test(m))return 'Deine E-Mail-Adresse ist noch nicht bestätigt. Tippe auf den Link in der E-Mail.';
 if(/user.*(banned|not found)/i.test(m))return 'Dieses Konto gibt es nicht oder es ist gesperrt.';
 if(/database error|unexpected_failure|internal server error/i.test(m))return 'Beim Server ist ein Fehler aufgetreten. Versuch es später noch einmal.';
 if(/row-level security|violates|permission denied|42501/i.test(m))return 'Das darfst du nicht.';
 if(/already exists|duplicate/i.test(m))return 'Das gibt es schon. Versuch es bitte noch einmal.';
 if(/network|failed to fetch|load failed|networkerror/i.test(m))return 'Keine Verbindung zur Community. Prüf dein Internet und versuch es noch einmal.';
 return 'Das hat nicht geklappt. Versuch es bitte noch einmal.'}

// Echten Fehler in der Browser-Konsole zeigen (02.12.2026, Lenny: @Name speichern meldete nur „Das hat nicht geklappt“)
async function cmRpc(name,args){const sb=await cmSb();let r;try{r=await sb.rpc(name,args||{})}catch(e){console.warn('[Community] '+name+': keine Verbindung',e);throw new Error('network')}
 if(r.error){console.warn('[Community] '+name+':',r.error.code||'',r.error.message||r.error,r.error.details||'');
  const e=new Error(r.error.message||'error');e.code=r.error.code;throw e}return r.data}
// Funktion oder Spalte fehlt in der Datenbank (schema.sql noch nicht ausgeführt)
const cmMissing=e=>/PGRST202|could not find the function|schema cache|does not exist|42883|42703/i.test(String(e&&(e.code+' '+e.message)||''));

async function cmSession(){const sb=await cmSb();try{const r=await sb.auth.getSession();return r.data&&r.data.session||null}catch(_){return null}}

// Bot-Schutz Cloudflare Turnstile (Modus „Managed“, appearance interaction-only): Das Feld bleibt unsichtbar und erscheint nur bei Verdacht
// im Platzhalter #cmtsl über dem Knopf (sonst unten mittig). Liefert ein frisches Token (gilt einmal, 5 Minuten). Das Skript von Cloudflare
// lädt erst hier, also nur, wenn ein Gast etwas abschickt.
function cmCaptcha(){if(!CM_CFG.turnstile)return Promise.resolve(undefined);
 const run=()=>new Promise((res,rej)=>{let box=$('#cmtsl');if(!box){box=$('#cmts');if(!box){box=document.createElement('div');box.id='cmts';box.className='cmts';document.body.appendChild(box)}}
  box.innerHTML='';const el=document.createElement('div');box.appendChild(el);let id=null,done=false,errs=0;
  const end=(f,v)=>{if(done)return;done=true;clearTimeout(tm);try{window.turnstile.remove(id)}catch(_){}el.remove();f(v)};
  const tm=setTimeout(()=>end(rej,new Error('captcha')),120000);
  // Fehler (z. B. 600010, Prüfung fehlgeschlagen): bis zu zweimal neu versuchen, selbst gesteuert (retry: never), erst dann aufgeben.
  // Vorher (01.12.2026) gab die App beim ersten Fehler auf, und Turnstiles eigene Wiederholung fand das entfernte Feld nicht mehr.
  try{id=window.turnstile.render(el,{sitekey:CM_CFG.turnstile,appearance:'interaction-only',language:LANG, // Sprache der App (09.12.2026)
   retry:'never',
   callback:t=>end(res,t),
   'error-callback':c=>{if(++errs<=2)setTimeout(()=>{if(!done)try{window.turnstile.reset(id)}catch(_){end(rej,new Error('captcha'))}},1500);
    else end(rej,new Error('captcha '+c));return true},
   'expired-callback':()=>end(rej,new Error('captcha')),'timeout-callback':()=>end(rej,new Error('captcha')),
   'before-interactive-callback':()=>box.scrollIntoView({block:'center'})})}catch(e){end(rej,new Error('captcha'))}});
 if(window.turnstile)return run();
 return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.onload=()=>run().then(res,rej);s.onerror=()=>{s.remove();rej(new Error('captcha'))};document.head.appendChild(s)})}

// Angemeldet sein (Gast: anonyme Anmeldung = zufällige Geräte-ID, gespeichert im Browser)
async function cmAuth(){const s=await cmSession();if(s)return s;const sb=await cmSb(),tk=CM_CFG.authCaptcha?await cmCaptcha():undefined;
 const r=await sb.auth.signInAnonymously(tk?{options:{captchaToken:tk}}:undefined);if(r.error)throw new Error(r.error.message);return r.data.session}

// Beitrag (post_create) bzw. Kommentar (comment_create) schreiben. Gäste: über die Edge Function mit Turnstile-Token, Konten direkt.
async function cmWrite(what,args){const s=await cmAuth();await nsOffReg(); // Gast-Beitrag auf einem Admin-Gerät zählt nicht (18.12.2026)
 if(!(s.user&&s.user.is_anonymous)||!CM_CFG.turnstile)return cmRpc(what+'_create',args);
 const tk=await cmCaptcha(),sb=await cmSb();let r;
 try{r=await sb.functions.invoke(CM_CFG.fn,{body:{action:what,args,token:tk}})}catch(e){throw new Error('network')}
 if(r.error){let m=r.error.message||'error';try{const j=await r.error.context.json();if(j&&j.error)m=j.error}catch(_){}
  if(/failed to send|fetch/i.test(m))m='network';throw new Error(m)}
 if(r.data&&r.data.error)throw new Error(r.data.error);return r.data.id}

// Anmelde-Link per E-Mail (ohne Passwort). Zurück kommt man auf ?community=1.
async function cmMailLink(email){const sb=await cmSb(),tk=CM_CFG.authCaptcha?await cmCaptcha():undefined;
 const r=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname+'?community=1'+(LANG==='en'?'&lang=en':''), // Link öffnet in der Sprache, in der er angefordert wurde (09.12.2026)
  shouldCreateUser:true,captchaToken:tk}});
 if(r.error)throw new Error(r.error.message)}
// Anmelde-Code aus derselben Mail (15.12.2026, Lenny: Link meldet nur das Gerät an, auf dem man die Mail öffnet, z. B. Schul-Mail nur am iPad).
// type 'email' gilt für bestehende und neue Konten. Wirft einen Fehler mit code (otp_expired, over_request_rate_limit …) für cmOtpErr.
async function cmOtpCheck(email,token){const sb=await cmSb();let r;
 try{r=await sb.auth.verifyOtp({email,token,type:'email'})}catch(e){throw new Error('network')}
 if(r.error){const e=new Error(r.error.message||'error');e.code=r.error.code||'';e.status=r.error.status||0;throw e}
 return r.data&&r.data.session}

// Bild verkleinern: lange Seite höchstens 1600 px, JPEG, Qualität bzw. Größe sinken, bis es unter 200 KB ist
async function cmShrink(file,max=CM_MAXIMG){let bm;try{bm=await createImageBitmap(file)}catch(_){bm=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('bild'));im.src=URL.createObjectURL(file)})}
 const w0=bm.width,h0=bm.height;let s=Math.min(1,1600/Math.max(w0,h0));
 for(let k=0;k<12;k++){const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w0*s));cv.height=Math.max(1,Math.round(h0*s));
  const g=cv.getContext('2d');g.fillStyle='#FFFFFF';g.fillRect(0,0,cv.width,cv.height);g.drawImage(bm,0,0,cv.width,cv.height);
  for(const q of[.85,.72,.6]){const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));if(b&&b.size<=max)return{blob:b,w:cv.width,h:cv.height}}
  s*=.8}
 throw new Error('bild')}

async function cmUpload(blob){const s=await cmAuth(),sb=await cmSb(),p=s.user.id+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+'.jpg';
 const r=await sb.storage.from(CM_CFG.bucket).upload(p,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'31536000'});
 if(r.error)throw new Error(r.error.message);return p}
async function cmUnload(p){if(!p)return;try{const sb=await cmSb();await sb.storage.from(CM_CFG.bucket).remove([p])}catch(_){}}
const cmImg=p=>CMSB&&p?CMSB.storage.from(CM_CFG.bucket).getPublicUrl(p).data.publicUrl:'';

// Anzeige
const cmLevel=()=>Math.floor(st.pts/50)+1; // Level der App (wie stats())
const cmRankOf=l=>l>=55?4:l>=35?3:l>=20?2:l>=5?1:0; // wie rank_of_level() in schema.sql
const cmBadge=(rk,anon)=>anon?'<span class="badge cmguest">Gast</span>':rk?'<span class="badge r'+rk+'">'+ICON.medal+RNAME[rk]+'</span>':'';
function cmAgo(ts){const d=(Date.now()-new Date(ts).getTime())/1000;if(d<60)return 'gerade eben';if(d<3600)return 'vor '+Math.floor(d/60)+' Min.';
 if(d<86400)return 'vor '+Math.floor(d/3600)+' Std.';if(d<172800)return 'gestern';if(d<7*86400)return 'vor '+Math.floor(d/86400)+' Tagen';
 return new Date(ts).toLocaleDateString(LOC,{day:'numeric',month:'short',year:'numeric'})}
const cmTxt=s=>esc(String(s||'')).replace(/\n/g,'<br>');
const cmNick=()=>{try{return localStorage.getItem(CM_NICK)||''}catch(_){return ''}};
const cmNickSave=n=>{try{localStorage.setItem(CM_NICK,n)}catch(_){}};
