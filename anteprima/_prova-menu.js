// Giro dei menu di tutti i giochi (si carica in /_prova-tavolo.html, l'app con server finto): per ogni tasto della
// pagina Giochi lo preme, guarda quale menu si apre (foglio della pagina Giochi, scheda della pagina, gioco nel suo
// riquadro), elenca i tasti del primo menu e dice se ognuno è in vista e cliccabile (non coperto, non fuori schermo).
// Poi torna indietro col tasto Indietro di Telegram finto. Il risultato finisce in window.__giro (righe di testo).
window.giroMenu = async function giroMenu() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const vis = el =>
    !!el &&
    !el.closest('[hidden]') &&
    getComputedStyle(el).display !== 'none' &&
    getComputedStyle(el).visibility !== 'hidden' &&
    el.getBoundingClientRect().width > 0;
  // i tasti visibili dentro root: «ok» se in vista e cliccabili, «NO» con il perché
  const controlla = (root, doc, win) =>
    [...root.querySelectorAll('button')].filter(vis).map(b => {
      const r = b.getBoundingClientRect(),
        dentro = r.top >= 0 && r.left >= 0 && r.bottom <= win.innerHeight + 0.5 && r.right <= win.innerWidth + 0.5,
        top = dentro ? doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null,
        ok = dentro && top && (top === b || b.contains(top)),
        nome = (b.textContent.trim() || b.getAttribute('aria-label') || b.title || '?').replace(/\s+/g, ' ').slice(0, 36);
      return (
        '    ' +
        (ok ? 'ok ' : 'NO ') +
        nome +
        (ok ? '' : dentro ? ' (coperto da ' + (top?.id || top?.className || top?.tagName) + ')' : ' (fuori schermo)')
      );
    });
  const out = (window.__giro = ['schermo ' + innerWidth + '×' + innerHeight]);
  const tasti = [...document.querySelectorAll('#page-games .catalog-card')].flatMap(card =>
    [...card.querySelectorAll('.catalog-card-content button')].map(b => ({ card, b }))
  );
  for (const { card, b } of tasti) {
    const gioco = card.dataset.game,
      tasto = b.textContent.trim().replace(/\s+/g, ' ');
    if (b.disabled) {
      out.push('== ' + gioco + ' · «' + tasto + '»: tasto spento');
      continue;
    }
    b.click();
    await wait(5000);
    out.push('== ' + gioco + ' · «' + tasto + '»');
    const sheet = document.getElementById('game-sheet'),
      modale = [...document.querySelectorAll('.modal-backdrop')].find(vis),
      overlay = [...document.querySelectorAll('[id$="-overlay"]')].find(o => !o.hidden);
    if (vis(sheet)) out.push('  menu: foglio della pagina Giochi', ...controlla(sheet, document, window));
    if (modale)
      out.push(
        '  menu: scheda «' + (modale.querySelector('h2,h3')?.textContent.trim() || modale.id) + '»',
        ...controlla(modale, document, window)
      );
    if (overlay) {
      const f = overlay.querySelector('iframe');
      out.push('  si apre: ' + overlay.id + (f ? ' · ' + (f.getAttribute('src') || '').split('?')[0] : ''));
      const d = f?.contentDocument,
        w = f?.contentWindow;
      if (d && w) {
        out.push('  titoli: ' + [...d.querySelectorAll('h1,h2,h3')].filter(vis).map(h => h.textContent.trim()).slice(0, 4).join(' | '));
        out.push(...controlla(d.body, d, w));
      } else out.push(...controlla(overlay, document, window));
    }
    if (!vis(sheet) && !modale && !overlay)
      out.push('  NIENTE si è aperto (pagine in vista: ' + [...document.querySelectorAll('.page')].filter(vis).map(p => p.id).join(',') + ')');
    // indietro: scheda, foglio, riquadro
    document.getElementById('cancel-creation')?.click();
    for (const m of document.querySelectorAll('.modal-backdrop')) m.hidden = true;
    if (vis(sheet)) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    for (let i = 0; i < 3 && [...document.querySelectorAll('[id$="-overlay"]')].some(o => !o.hidden); i++) {
      window.__tgEventi?.backButtonClicked?.();
      await wait(700);
    }
    document.getElementById('tab-games')?.click();
    await wait(400);
  }
  out.push('FINE');
  return out.length;
};
