/* js/ui/rechtliches.js – Impressum, Datenschutzerklärung und Community-Regeln als eigene Seiten (recht), Fußbereich mit den Links
   (rechtFuss, rechtLinks). Texte 1:1 von Lenny, nur hier ändern. Der Abschnitt „Feedback-Formular“ erscheint erst mit APP_CFG.feedback
   (js/konfig.js); die Nummern danach rücken sonst auf. Direkt aufrufbar über #impressum, #datenschutz, #community-regeln (js/start.js).
   Neu am 30.11.2026 (Lenny). Gestaltung: DESIGN.md, Abschnitt „Rechtliches“. */
const RECHT_STAND='1. Dezember 2026'; // „Stand“ der Datenschutzerklärung: beim Veröffentlichen einer Textänderung anpassen
const RECHT_MAIL='<a href="mailto:wavechecker.info@gmail.com">wavechecker.info@gmail.com</a>';
// Abschnitte: [Überschrift, HTML]; Datenschutz-Abschnitte mit drittem Feld 'feedback' nur bei APP_CFG.feedback
const RECHT={
 impressum:{t:'Impressum',s:[
  ['Angaben gemäß § 5 DDG','<p>Lenny Fricke<br>Das Lind 1<br>31693 Hespe</p>'],
  ['Kontakt','<p>E-Mail: '+RECHT_MAIL+'</p>'],
  ['Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV','<p>Lenny Fricke, Anschrift wie oben</p>'],
  ['Keine Anlageberatung','<p>Wave Checker ist ein Lern- und Übungsangebot zur Elliott-Wellen-Theorie. Die Inhalte, Prüfergebnisse und Community-Beiträge sind keine Anlageberatung und keine Empfehlung zum Kauf oder Verkauf von Finanzinstrumenten.</p>'],
  ['Inhalte von Nutzerinnen und Nutzern','<p>Beiträge und Kommentare in der Community geben die Meinung der jeweiligen Verfasser wieder. Ich prüfe sie nicht vor der Veröffentlichung. Sobald ich von rechtswidrigen Inhalten erfahre, entferne ich sie umgehend. Hinweise bitte über die Melden-Funktion oder per E-Mail.</p>'],
  ['Links','<p>Für Inhalte externer Seiten, auf die verlinkt wird, sind ausschließlich deren Betreiber verantwortlich.</p>']]},
 datenschutz:{t:'Datenschutzerklärung',num:true,s:[
  ['Verantwortlicher','<p>Lenny Fricke, Das Lind 1, 31693 Hespe<br>E-Mail: '+RECHT_MAIL+'</p>'],
  ['Grundsatz','<p>Wave Checker soll mit so wenig Daten wie möglich auskommen. Es gibt keine Werbung, keine Analyse-Tools und kein Tracking. Die Lern- und Übungsbereiche funktionieren ohne Anmeldung.</p>'],
  ['Hosting','<p>Die Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf verarbeitet Vercel technisch notwendige Daten (z. B. IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser-Typ) in Server-Logfiles, um die Seite auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb). Eine Übermittlung in die USA kann stattfinden; sie stützt sich auf das EU-US Data Privacy Framework bzw. auf Standardvertragsklauseln der EU-Kommission.</p>'],
  ['Speicherung auf deinem Gerät','<p>Dein Lernfortschritt (z. B. Level, Punkte, Ränge, Einstellungen) wird nur lokal in deinem Browser gespeichert (localStorage) und nicht an mich übertragen. Für die Community wird zusätzlich eine zufällige Geräte-Kennung gespeichert, damit du eigene Beiträge von diesem Gerät aus löschen kannst und Missbrauch begrenzt wird. Diese Speicherung ist für die von dir genutzten Funktionen unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Du kannst die Daten jederzeit über die Browser-Einstellungen löschen.</p>'],
  ['„Eigenen Chart prüfen“','<p>Hochgeladene Chartbilder werden ausschließlich in deinem Browser verarbeitet und nicht übertragen, außer du teilst sie ausdrücklich in der Community.</p>'],
  ['Community','<p>Für die Community nutze ich Supabase (Supabase Inc., 970 Toa Payoh North #07-04, Singapur 318992), Server-Standort Frankfurt am Main. Gespeichert werden: von dir gewählter Name, Beiträge, Kommentare, geteilte Bilder und Zählungen, Zeitpunkte, die Geräte-Kennung, Meldungen sowie bei einem Konto deine E-Mail-Adresse, dein Level, dein Rang und Rang-Änderungen (Upranks). Beiträge und Kommentare sind öffentlich für alle Besucher sichtbar. Zweck ist der Betrieb der Community, Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO (Nutzung der Community) und Art. 6 Abs. 1 lit. f DSGVO (Schutz vor Missbrauch, Moderation). Eigene Beiträge kannst du jederzeit löschen. Ein Konto und die zugehörigen Daten lösche ich auf Anfrage per E-Mail.</p><p>Die Startseite lädt beim Aufruf den neuesten Community-Beitrag und die Anzahl der Beiträge je Bereich von Supabase, damit du siehst, was neu ist. Dabei werden technisch notwendige Daten wie deine IP-Adresse an Supabase übermittelt. Welche Beiträge du schon gesehen hast, merkt sich nur dein Browser. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse, auf neue Beiträge hinzuweisen).<p>Freunde und Privatnachrichten: Angemeldete Nutzer können sich über ihren @Namen finden, Freundschaftsanfragen senden und sich private Nachrichten, Bilder und PDF-Dateien schicken. Gespeichert werden @Name, Freundschaften, Anfragen, Blockierungen sowie Nachrichten und Dateien mit Zeitpunkt. Nachrichten und Dateien sind nur für die beiden Teilnehmer sichtbar. Sie werden nicht Ende-zu-Ende-verschlüsselt; als Betreiber habe ich technisch Zugriff, sehe Nachrichten aber nur ein, wenn ein Chat gemeldet wird. Dateien werden 90 Tage nach der letzten Aktivität im jeweiligen Chat automatisch gelöscht, alle Nachrichten und Dateien zudem bei Löschung des Kontos. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.</p>'], // Absatz Startseite ergänzt am 30.11.2026, Absatz „Freunde und Privatnachrichten“ am 01.12.2026 (Lenny)
  ['Anmeldung per E-Mail-Link','<p>Für Rang-Bereiche kannst du dich mit deiner E-Mail-Adresse anmelden. Der Anmelde-Link wird über ein Google-Mail-Konto versendet (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland). Dabei werden deine E-Mail-Adresse und der Inhalt der Mail verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.</p>'],
  ['Schutz vor Spam (Cloudflare Turnstile)','<p>Wenn du ohne Konto postest oder kommentierst, nutze ich Cloudflare Turnstile (Cloudflare Inc., 101 Townsend St., San Francisco, CA 94107, USA), um automatisierte Spam-Beiträge zu verhindern. Dabei werden technische Daten wie IP-Adresse und Browser-Informationen an Cloudflare übermittelt. Turnstile wird nur im Community-Bereich geladen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer spamfreien Community). Eine Übermittlung in die USA stützt sich auf das EU-US Data Privacy Framework.</p>'],
  ['Feedback-Formular','<p>Für Feedback nutze ich Tally (Tally BV, Belgien). Neben deinen Eingaben werden automatisch der aktuelle Modus, Angaben zum Chart, Gerätetyp, Bildschirmbreite, Browser und App-Version übermittelt, damit ich Fehler nachstellen kann. Eine E-Mail-Adresse ist freiwillig. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Verbesserung der App).</p>','feedback'],
  ['Schriften','<p>Alle Schriften werden von diesem Server geladen. Es besteht keine Verbindung zu Google Fonts.</p>'],
  ['Speicherdauer','<p>Daten werden gelöscht, sobald sie für den Zweck nicht mehr nötig sind, spätestens wenn du deine Inhalte oder dein Konto löschst. Server-Logfiles werden vom Hosting-Anbieter nach kurzer Zeit automatisch gelöscht.</p>'],
  ['Deine Rechte','<p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch gegen Verarbeitungen nach Art. 6 Abs. 1 lit. f DSGVO. Schreib dazu an '+RECHT_MAIL+'. Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Landesbeauftragten für den Datenschutz Niedersachsen.</p>']],
  end:()=>'<p class="mut">Stand: '+RECHT_STAND+'</p>'},
 'community-regeln':{t:'Community-Regeln',s:[
  [null,'<p>Die Community ist zum Lernen und Diskutieren von Elliott-Wellen-Zählungen da.</p><ol>'+
   '<li>Respektvoll bleiben: keine Beleidigungen, keine persönlichen Angriffe.</li>'+
   '<li>Keine Werbung, kein Spam, keine Links zu Signal-Gruppen oder Bezahl-Angeboten.</li>'+
   '<li>Keine Anlageversprechen („garantiert“, „sicherer Gewinn“). Zählungen sind Meinungen, keine Empfehlungen.</li>'+
   '<li>Nur eigene Charts oder Bilder, die du teilen darfst (z. B. eigene TradingView-Screenshots).</li>'+
   '<li>Verstöße bitte melden. Ich kann Beiträge löschen und Geräte oder Konten sperren.</li></ol>']]}};
// Link auf eine der Seiten (für Fließtext, z. B. „Mit der Anmeldung akzeptierst du …“)
const rechtA=(k,txt)=>'<a href="#'+k+'" class="rlink" onclick="recht(\''+k+'\');return false">'+(txt||RECHT[k].t)+'</a>';
// Fußbereich (Startseite, Lernbereich, Community): Community-Regeln erst sichtbar, solange die Community erreichbar ist (CM_ON)
function rechtFuss(){return '<footer class="rfuss"><nav aria-label="Rechtliches">'+rechtA('impressum')+rechtA('datenschutz','Datenschutz')+
 (typeof CM_ON!=='undefined'&&CM_ON?rechtA('community-regeln'):'')+'</nav></footer>'}
let RECHTBACK=null; // Ansicht, zu der „← Zurück“ führt (DOM-Knoten, Scrollposition, Kopfzeilen-Knöpfe)
function recht(k){const P=RECHT[k];if(!P)return;const v=$('#view');closeZoom();
 if(!$('#view .recht')){const y=window.scrollY,f=document.createDocumentFragment();while(v.firstChild)f.appendChild(v.firstChild); // y vorher: ohne Inhalt springt die Seite auf 0
  RECHTBACK={f,y,menu:$('#menu').hidden,tolearn:$('#tolearn').hidden,on:window.onscroll,rs:window.onresize}}
 let n=0;const sec=P.s.filter(s=>s[2]!=='feedback'||APP_CFG.feedback).map(([h,html])=>(h?'<h2>'+(P.num?++n+'. ':'')+h+'</h2>':'')+html).join('');
 v.innerHTML='<article class="card recht"><button onclick="rechtBack()">← Zurück</button><h1>'+P.t+'</h1>'+sec+(P.end?P.end():'')+'</article>'+
  '<footer class="rfuss"><nav aria-label="Rechtliches">'+Object.keys(RECHT).filter(x=>x!==k&&(x!=='community-regeln'||CM_ON)).map(x=>rechtA(x,x==='datenschutz'?'Datenschutz':null)).join('')+'</nav></footer>';
 $('#menu').hidden=false;$('#tolearn').hidden=true;window.scrollTo(0,0);}
function rechtBack(){const b=RECHTBACK;RECHTBACK=null;if(!b)return home();
 const v=$('#view');v.innerHTML='';v.appendChild(b.f);$('#menu').hidden=b.menu;$('#tolearn').hidden=b.tolearn;window.onscroll=b.on;window.onresize=b.rs;
 if($('#view .learn'))tocWatch(v); // Kapitelleiste folgt wieder dem Scrollen
 if($('#view .cmw')&&CMS.stale)cmRender(); // Community hat inzwischen Daten geladen
 window.scrollTo(0,b.y);}
