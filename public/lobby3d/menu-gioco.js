// Menu standard davanti a un gioco nella Lobby 3D (docs/menu-giochi.md, scelte del proprietario del 14 dicembre 2026):
// «Gioca» al cabinato, al tavolo o al biliardo apre qui nella 3D la scelta «Da solo» / «Online», stile «Scuro e oro»;
// poi parte il gioco, senza passare dal foglio o dalle schede della 2D. Si chiude con «✕», con Esc o allontanandosi.
// Solo per i giochi che hanno tutti e due i modi (modi in app.js, dalla scheda del gioco nella pagina Giochi).
// La partenza è quella di sempre (lobby3d.js, launch): gettone (solo «Da solo»; online paga chi crea), posto al
// cabinato, 3D chiusa, gioco aperto da app.gioca nel modo scelto.
export function createMenuGioco({ dock, app, pos, payGame, hide, park }) {
  function avvia(s, modo) {
    const key = s.station || s.key;
    if (modo === 'solo' && !s.gratis && !payGame(key)) return;
    if (s.station) park(s);
    hide();
    app.gioca(key, modo, modo === 'solo');
    app.launched?.(s);
  }
  const box = document.createElement('div');
  box.className = 'l3d-mosse l3d-menu-gioco';
  box.hidden = true;
  const titolo = document.createElement('div');
  titolo.className = 'l3d-stato';
  const solo = document.createElement('button'),
    online = document.createElement('button'),
    chiudi = document.createElement('button');
  solo.type = online.type = chiudi.type = 'button';
  solo.className = 'l3d-oro';
  solo.textContent = 'Da solo';
  online.textContent = 'Online';
  chiudi.className = 'tondo';
  chiudi.textContent = '✕';
  chiudi.setAttribute('aria-label', 'Chiudi il menu');
  box.append(solo, online, chiudi);
  dock.append(titolo, box);
  titolo.hidden = true;
  let aperto = null,
    timer = 0;
  function close() {
    aperto = null;
    box.hidden = titolo.hidden = true;
    clearInterval(timer);
  }
  function pick(modo) {
    const s = aperto;
    close();
    if (s) avvia(s, modo);
  }
  solo.onclick = () => pick('solo');
  online.onclick = () => pick('online');
  chiudi.onclick = close;
  addEventListener('keydown', e => {
    if (aperto && e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  });
  return {
    get aperto() {
      return !!aperto;
    },
    close,
    // true se il gioco ha i due modi: il menu si apre e il gioco aspetta la scelta
    apri(s) {
      const key = s.station || s.key,
        modi = key && app.modi?.(key);
      if (!modi?.solo || !modi?.online) return false;
      aperto = s;
      titolo.textContent = s.label.replace(/ \(\d+ posti\)$/, '') + ' · scegli come giocare';
      solo.textContent = 'Da solo';
      online.textContent = 'Online';
      box.hidden = titolo.hidden = false;
      clearInterval(timer);
      // allontanandosi dal gioco (più di 2,5 m da dove si è aperto) il menu si chiude; girare la vista non conta
      const da = { x: pos().x, z: pos().z };
      timer = setInterval(() => {
        if (Math.hypot(pos().x - da.x, pos().z - da.z) > 2.5) close();
      }, 300);
      return true;
    }
  };
}
