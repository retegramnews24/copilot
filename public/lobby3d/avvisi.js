export function buildNotices(kit) {
  const { el, radioVolume } = kit;
  // Avvisi dentro la 3D (prima gli errori finivano nella pagina sotto, coperta): un messaggio che resta qualche secondo
  // e, finché il collegamento della Lobby è caduto, «Riconnessione…» (gli altri si fermano: ora si capisce perché)
  // al posto della scritta in alto (dove sei e saldo), che intanto si nasconde (stile.js): così non coprono mai un
  // tasto (docs/tasti.md, Plancia)
  const alerts = document.createElement('div');
  alerts.setAttribute('role', 'alert');
  alerts.style.cssText =
    'position:absolute;left:var(--mezzo,50%);transform:translateX(-50%);top:calc(var(--ui-safe-top,0px) + 8px);display:grid;gap:6px;justify-items:center;max-width:88vw;pointer-events:none;z-index:6';
  const noticeBox = document.createElement('div'),
    linkBox = document.createElement('div');
  const chip =
    'padding:8px 14px;border-radius:12px;font:600 14px/1.35 system-ui,sans-serif;text-align:center;color:#fff;box-shadow:0 4px 18px rgba(0,0,0,.35)';
  noticeBox.style.cssText = chip + ';background:rgba(150,28,40,.92)';
  linkBox.style.cssText = chip + ';background:rgba(20,16,30,.85)';
  noticeBox.hidden = linkBox.hidden = true;
  linkBox.textContent = 'Riconnessione…';
  alerts.append(noticeBox, linkBox);
  el.append(alerts);
  let noticeTimer = 0;
  // kind 'info': avviso neutro (scuro) invece che di errore (rosso)
  function notice(text, kind) {
    noticeBox.textContent = String(text || '');
    noticeBox.hidden = !text;
    noticeBox.style.background = kind === 'info' ? 'rgba(20,16,30,.85)' : 'rgba(150,28,40,.92)';
    clearTimeout(noticeTimer);
    if (text)
      noticeTimer = setTimeout(
        () => {
          noticeBox.hidden = true;
        },
        kind === 'info' ? 3500 : 5000
      );
  }
  // la prima volta che il mouse si aggancia alla vista: come si libera (non era scritto da nessuna parte)
  let escHint = false;
  document.addEventListener('pointerlockchange', () => {
    if (kit.active && !escHint && document.pointerLockElement) {
      escHint = true;
      notice('Esc libera il mouse', 'info');
    }
  });
  function connection(on) {
    linkBox.hidden = !!on;
  }
  window.addEventListener('club-volume-change', radioVolume.sync);
  return { connection, notice };
}
