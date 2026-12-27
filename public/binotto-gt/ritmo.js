// Binotto GT, movimento regolare (docs/binotto-gt.md, «Movimento regolare»). Solo conti, niente three.js: si prova in
// node. La fisica va a passi fissi di 1/240 di secondo e lo schermo quasi mai: a 144 Hz ne capitavano uno o due per
// fotogramma e il mondo avanzava a passi diseguali. Qui: dove si disegna l'auto tra un passo e l'altro, e quando si disegna.

const CHIAVI = ['x', 'z', 'h', 'pitch', 'roll'];
const LONTANO = 1.5; // metri: di più in un passo solo non si fa, l'auto è stata spostata (rimessa in pista, griglia)

// Prima di ogni passo: segna(auto). Per disegnare: sposta(auto, quanto) mette l'auto tra gli ultimi due passi (quanto = parte
// del passo dopo già trascorsa, 0-1); rimetti(auto) le ridà i valori veri, che servono alla fisica e alla rete
export function creaMezzo() {
  let chi = null;
  const prima = {},
    vera = {};
  return {
    segna(auto) {
      chi = auto;
      for (const k of CHIAVI) prima[k] = auto[k];
    },
    sposta(auto, quanto) {
      for (const k of CHIAVI) vera[k] = auto[k];
      if (chi !== auto || Math.hypot(auto.x - prima.x, auto.z - prima.z) > LONTANO) return;
      for (const k of CHIAVI) auto[k] = prima[k] + (auto[k] - prima[k]) * quanto;
    },
    rimetti(auto) {
      for (const k of CHIAVI) auto[k] = vera[k];
    }
  };
}

// Tetto ai fotogrammi, come nella Lobby 3D (lobby3d/grafica.js, toccaDisegnare): sempre un numero intero di giri dello
// schermo, quindi a passi uguali. 144 Hz → 72 al secondo, 120 → 60, 90 → 90, 60 → 60
export function creaRitmo(tetto = 1000 / 60) {
  let prima = 0,
    giro = 1000 / 60,
    disegnato = 0;
  return ora => {
    if (ora <= prima) return false;
    const passato = Math.min(ora - prima, 50);
    if (prima && passato > 3) giro += (passato - giro) * (passato < giro ? 0.3 : 0.01);
    prima = ora;
    const ogni = Math.max(1, Math.floor(tetto / giro + 0.05));
    if (ora - disegnato < ogni * giro - giro / 2) return false;
    disegnato = ora;
    return true;
  };
}
