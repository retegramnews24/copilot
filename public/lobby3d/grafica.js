// Grafica della Lobby 3D: Alta · Media · Bassa, scelta nelle Impostazioni e ricordata sul telefono, come la grafica
// del Biliardo (docs/finiture-lobby.md, «Grafica»). Niente scelta automatica per i telefoni lenti: decide la persona.
// Alta: risoluzione fino a 2. Media: fino a 1,5. Bassa: risoluzione 1 e, dall'atrio, solo le luci dell'atrio.
// Di base Bassa, per tutti (scelta del proprietario, 12 dicembre 2026: l'app parte leggera, Media e Alta si scelgono).
import { pref, setPref } from '../prefs.js?v=bd123656a4';

export const GRAFICA_KEY = 'binottoland-lobby3d-grafica';
export const LIVELLI = ['bassa', 'media', 'alta'];
// punti dello schermo per ogni punto del disegno, al massimo (lo schermo può averne meno)
export const RISOLUZIONE = { alta: 2, media: 1.5, bassa: 1 };

export function livelloGrafica() {
  const scelto = pref(GRAFICA_KEY, '');
  return LIVELLI.includes(scelto) ? scelto : 'bassa';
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
  massimo = Math.min(window.devicePixelRatio || 1, RISOLUZIONE[livello]);
  scala = 1;
  renderer.setPixelRatio(massimo);
  luci?.setOnlyRoom(livello === 'bassa'); // le luci nuove arrivano quando i programmi sono pronti (luci.js)
  return livello;
}

// Fotogrammi stabili (docs/prestazioni.md, proposta 3; scelta del proprietario, 12 dicembre 2026): ogni 2 secondi si
// guarda quanto ci mettono i fotogrammi. Se il telefono non tiene il ritmo voluto (60 al secondo, 30 da fermi:
// lobby3d.js) la risoluzione scende di un decimo, fino a 6 decimi di quella del livello scelto (mai sotto 0,75);
// dopo 6 secondi buoni risale. Il livello resta quello scelto: cambia solo quanti punti si disegnano.
const SCALA_MIN = 0.6,
  PASSO = 0.1;
let massimo = 1,
  scala = 1,
  somma = 0,
  conti = 0,
  inizio = 0,
  buone = 0;
export function adattaRisoluzione(renderer, dt, obiettivo, ora = performance.now()) {
  if (!(dt > 0) || dt > 250) return; // le pause vere (sala nuova, app nascosta) non dicono come gira
  if (!inizio) inizio = ora;
  somma += dt;
  conti++;
  if (ora - inizio < 2000) return;
  const media = somma / conti;
  somma = conti = 0;
  inizio = ora;
  let nuova = scala;
  if (media > obiettivo * 1.25) {
    nuova = Math.max(SCALA_MIN, scala - PASSO);
    buone = 0;
  } else if (media < obiettivo * 1.08 && scala < 1) {
    if (++buone >= 3) {
      nuova = Math.min(1, scala + PASSO);
      buone = 0;
    }
  } else buone = 0;
  if (nuova === scala) return;
  scala = nuova;
  renderer.setPixelRatio(Math.max(Math.min(0.75, massimo), massimo * scala));
}
