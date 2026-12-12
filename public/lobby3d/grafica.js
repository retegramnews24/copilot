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
  prova = null;
  inutileFino = 0;
  renderer.setPixelRatio(massimo);
  luci?.setOnlyRoom(livello === 'bassa'); // le luci nuove arrivano quando i programmi sono pronti (luci.js)
  return livello;
}

// Ritmo dei fotogrammi (12 dicembre 2026, misurato su Telegram per computer con uno schermo a 144 Hz): prima si
// disegnava quando erano passati almeno 60 al secondo meno 2 ms, cioè a 144 Hz uno ogni tre giri dello schermo = 48
// fotogrammi al secondo. Ora si stima il giro dello schermo e si disegna ogni n giri, con n il più piccolo che non
// supera di troppo il tetto: 144 Hz → ogni 2 (72), 120 → 2 (60), 90 → 1 (90), 60 → 1 (60); da fermi (tetto 30) 144 →
// ogni 4 (36), 60 → ogni 2 (30). Passi sempre uguali: niente salti tra un fotogramma e l'altro.
// Anche col tempo: se per un attimo girano due cicli di disegno (succede tornando nella Lobby), il secondo non disegna
// in più (su Telegram per computer la tabella diceva 100 fotogrammi al secondo con il tetto a 60).
// Il giro dello schermo è il più corto tra quelli visti (12 dicembre 2026 notte, misurato su Telegram per computer):
// con la Lobby che lavora 8 ms a fotogramma, a 144 Hz i giri arrivano misti da 6,9 e 13,8 ms; la media diceva «90 Hz»
// e si disegnava a ogni giro, 90-98 volte al secondo a passi diseguali. Ora il giro scende subito verso quello più
// corto e risale piano (se lo schermo cambia davvero), e si decide solo col tempo passato dall'ultimo disegno, non
// contando i giri (che con la pagina occupata se ne saltano da soli).
let giroPrima = 0,
  giroMs = 16.7,
  disegnato = 0;
export function toccaDisegnare(ora, tetto) {
  if (ora <= giroPrima) return false; // stesso giro dello schermo: un altro ciclo ha già deciso
  const passato = Math.min(ora - giroPrima, 50);
  if (giroPrima && passato > 3) giroMs += (passato - giroMs) * (passato < giroMs ? 0.3 : 0.01);
  giroPrima = ora;
  const ogni = Math.max(1, Math.floor(tetto / giroMs + 0.05));
  if (ora - disegnato < ogni * giroMs - giroMs / 2) return false;
  disegnato = ora;
  return true;
}

// Fotogrammi stabili (docs/prestazioni.md, proposta 3; scelta del proprietario, 12 dicembre 2026): ogni 2 secondi si
// guarda quanto ci mettono i fotogrammi. Se il telefono non tiene il ritmo voluto (60 al secondo, 30 da fermi:
// lobby3d.js) la risoluzione scende di un decimo, fino a 6 decimi di quella del livello scelto (mai sotto 0,75);
// dopo 6 secondi buoni risale. Il livello resta quello scelto: cambia solo quanti punti si disegnano.
const SCALA_MIN = 0.6,
  PASSO = 0.1;
// Dopo un cambio non si conta per 1,5 s (12 dicembre 2026 notte, sala poker su Telegram per computer): cambiare
// risoluzione rifà tutte le immagini intermedie (bagliore, vetro vero, specchi) e il blocco che ne viene (fino a 51 ms)
// faceva scendere ancora la risoluzione: 0,9, 0,8, 0,75 di fila.
// Scende solo se serve (12 dicembre 2026 notte, sala giochi su Telegram per computer: risoluzione ferma a 0,75 con la
// scheda video quasi ferma, perché il limite erano i 1.445 disegni del processore). Dopo ogni discesa la finestra
// seguente dice se i fotogrammi sono migliorati almeno dell'8%; se no la risoluzione torna com'era e per 30 secondi
// non si riprova (lì il limite non è la scheda video).
let massimo = 1,
  scala = 1,
  somma = 0,
  conti = 0,
  inizio = 0,
  buone = 0,
  fermoFino = 0,
  prova = null, // dopo una discesa: { scala, media } di prima
  inutileFino = 0;
export function adattaRisoluzione(renderer, dt, obiettivo, ora = performance.now()) {
  if (!(dt > 0) || dt > 250) return; // le pause vere (sala nuova, app nascosta) non dicono come gira
  if (ora < fermoFino) return;
  if (!inizio) inizio = ora;
  somma += dt;
  conti++;
  if (ora - inizio < 2000) return;
  const media = somma / conti;
  somma = conti = 0;
  inizio = ora;
  let nuova = scala;
  const p = prova;
  prova = null;
  if (p && media > p.media * 0.92) {
    nuova = p.scala; // scendere non è servito
    inutileFino = ora + 30000;
    buone = 0;
  } else if (media > obiettivo * 1.25) {
    if (ora >= inutileFino && punti(Math.max(SCALA_MIN, scala - PASSO)) < punti(scala) - 0.001) {
      nuova = Math.max(SCALA_MIN, scala - PASSO);
      prova = { scala, media };
    }
    buone = 0;
  } else if (media < obiettivo * 1.08 && scala < 1) {
    if (++buone >= 3) {
      nuova = Math.min(1, scala + PASSO);
      buone = 0;
    }
  } else buone = 0;
  if (nuova === scala) return;
  scala = nuova;
  fermoFino = ora + 1500;
  inizio = 0;
  renderer.setPixelRatio(punti(scala));
}
// la risoluzione vera per una scala: mai sotto 0,75 (se il livello non è già più basso)
const punti = s => Math.max(Math.min(0.75, massimo), massimo * s);
