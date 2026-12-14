// Prüfung der Ergebnis-Leiste nach dem Prüfen/Auswerten (14.12.2026, Lenny): gemeinsam für tests/ergebnis-leiste.js und tests/marathon.js.
// Liefert eine Liste von Befunden (leer = in Ordnung). Geprüft im Browser:
//  - genau eine sichtbare Leiste (#ewmbar im Marathon, sonst #view .dock), ganz deckend (keine verblasste Leiste, auch keine Vorfahren mit opacity < 1)
//  - im Marathon ist die Leiste des Modus ganz ausgeblendet
//  - sichtbare Knöpfe nur: genau ein Weiter-Knopf (#nxt bzw. #ewmnx), optional „Tatsächlichen Verlauf zeigen“ (#real bzw. #ewmreal); keine alten Knöpfe
//  - nichts in der Leiste überlappt sich, jeder Knopf ist an seiner Mitte wirklich oben (elementFromPoint), alles im Fenster
async function leisteCheck(page, mt) {
  return page.evaluate(mt => {
    const P = [], vis = e => { if (!e || !e.isConnected) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const docks = [...document.querySelectorAll('.dock')].filter(vis);
    if (docks.length !== 1) P.push(docks.length + ' sichtbare Leisten (' + docks.map(d => d.id || d.className).join(', ') + ')');
    const d = mt ? document.querySelector('#ewmbar') : document.querySelector('#view .dock');
    if (!vis(d)) { P.push('keine Ergebnis-Leiste sichtbar'); return P; }
    for (let e = d; e && e !== document; e = e.parentElement) { const o = +getComputedStyle(e).opacity; if (o < 1) { P.push('Leiste verblasst (opacity ' + o + ' an ' + (e.id || e.className || e.tagName) + ')'); break; } }
    const kids = [...d.children].filter(vis), btn = kids.filter(e => e.tagName === 'BUTTON');
    const nx = btn.filter(b => /^(nxt|ewmnx|bzn)$/.test(b.id)), extra = btn.filter(b => !/^(nxt|ewmnx|real|ewmreal|bzn)$/.test(b.id));
    if (nx.length !== 1) P.push(nx.length + ' Weiter-Knöpfe');
    if (extra.length) P.push('alte Knöpfe sichtbar: ' + extra.map(b => '„' + b.textContent.trim() + '“').join(', '));
    btn.filter(b => b.disabled).forEach(b => P.push('gesperrter Knopf sichtbar: „' + b.textContent.trim() + '“'));
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) { const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) P.push('Überlappung: „' + kids[i].textContent.trim().slice(0, 30) + '“ und „' + kids[j].textContent.trim().slice(0, 30) + '“'); }
    btn.forEach(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1) P.push('Knopf „' + b.textContent.trim() + '“ ragt aus dem Fenster');
      const e = document.elementFromPoint(x, y); if (!e || !(e === b || b.contains(e))) P.push('Knopf „' + b.textContent.trim() + '“ verdeckt von ' + (e ? (e.id || e.className || e.tagName) : 'nichts')); });
    if (mt) { const old = document.querySelector('#view .dock'); if (old && vis(old)) P.push('Leiste des Modus im Marathon noch sichtbar'); }
    return P;
  }, !!mt);
}
module.exports = { leisteCheck };
