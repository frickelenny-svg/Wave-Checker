/* js/ui/spielmodi.js – Ordner „Spielmodi“ (modes, MODI, moGo): die sechs Übungsmodi als Kacheln mit dem Rang des Modus, „← Start“ zurück.
   Neu am 30.11.2026 (Lenny, Vorlage „Spielmodi.dc.html“ auf dem Design-Canvas; DESIGN.md „Spielmodi-Ordner“). Ränge je Modus: js/speicher.js (moRank). */
const MODI=[
 {id:'count',ic:'count',d:'Wellenpunkte setzen, das Regelwerk prüft'},
 {id:'find',ic:'search',d:'Den Regelverstoß entdecken'},
 {id:'recog',ic:'eye',d:'Welches Muster ist das?'},
 {id:'sub',ic:'layers',d:'Haupt- und Subwellen zählen'},
 {id:'progn',ic:'trend',d:'Den Verlauf nach den Regeln planen'},
 {id:'blitz',ic:'bolt',d:'Muster in Sekunden erkennen'}];
// Einstieg je Modus (die bisherigen Auswahlseiten: Muster, Schwierigkeit)
function moGo(id){({count:()=>pick('count'),find:()=>pick('find'),recog:()=>recognize(),sub:()=>pickSub(),progn:()=>progn(),blitz:()=>pathBlitz()})[id]()}
function modes(){LEARN=PEEK=null;TUTCTX=null;TUTNX=null;$('#menu').hidden=true;$('#tolearn').hidden=true;closeZoom();
 $('#view').innerHTML='<section class="smo"><button class="pill smback" onclick="home()">← Start</button><h1>Spielmodi</h1><p class="mut">Übe die Regeln in kurzen Runden.</p>'+
  '<div class="smgrid">'+MODI.map(m=>{const lv=moRank(m.id);
   return '<button class="mot" data-mo="'+m.id+'" onclick="moGo(\''+m.id+'\')" aria-label="'+MONAME[m.id]+', '+(lv?'Rang '+RNAME[lv]:'noch kein Rang')+': '+m.d+'">'+
    '<span class="motop"><span class="ico">'+ICON[m.ic]+'</span>'+(lv?'<span class="morank r'+lv+'">'+ICON.medal+RNAME[lv]+'</span>':'<span class="morank r0">ohne Rang</span>')+'</span>'+
    '<span class="motx"><b>'+MONAME[m.id]+'</b><span>'+m.d+'</span></span></button>'}).join('')+'</div>'+startFuss()+'</section>';
 window.scrollTo(0,0);}
