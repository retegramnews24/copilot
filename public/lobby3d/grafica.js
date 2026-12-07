// Grafica della Lobby 3D: Alta · Media · Bassa, scelta nelle Impostazioni e ricordata sul telefono, come la grafica
// del Biliardo (docs/finiture-lobby.md, «Grafica»). Niente scelta automatica per i telefoni lenti: decide la persona.
// Alta: risoluzione fino a 2. Media: fino a 1,5. Bassa: risoluzione 1 e, dall'atrio, solo le luci dell'atrio.
// Di base, come nel Biliardo, Media sul telefono e Alta sul computer: la Lobby di prima della scelta.
import { pref, setPref } from '../prefs.js?v=bd123656a4';

export const GRAFICA_KEY = 'binottoland-lobby3d-grafica';
export const LIVELLI = ['bassa', 'media', 'alta'];
// punti dello schermo per ogni punto del disegno, al massimo (lo schermo può averne meno)
export const RISOLUZIONE = { alta: 2, media: 1.5, bassa: 1 };

export function livelloGrafica() {
  const scelto = pref(GRAFICA_KEY, '');
  if (LIVELLI.includes(scelto)) return scelto;
  return /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'media' : 'alta';
}

export function scegliGrafica(livello) {
  if (LIVELLI.includes(livello)) setPref(GRAFICA_KEY, livello);
}

// Lobby 3D (lobby3d.js): mette risoluzione e luci del livello scelto, se è cambiato da «prima», e lo restituisce.
// Si chiama alla creazione (senza luci: luci.js le riceve già giuste) e a ogni ritorno nella Lobby (show), così
// la scelta vale appena si esce dalle Impostazioni.
export function applicaGrafica(renderer, luci, prima) {
  const livello = livelloGrafica();
  if (livello === prima) return livello;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, RISOLUZIONE[livello]));
  luci?.setOnlyRoom(livello === 'bassa');
  return livello;
}
