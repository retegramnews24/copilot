// Il meccanismo del jukebox (docs/jukebox.md): dove stanno giostra, braccio, piatto e puntina in ogni momento. Solo
// conti, senza disegno: lo usa public/lobby3d/jukebox.js e lo prova tests/jukebox.test.mjs. Le misure sono quelle di
// blender/jukebox_build.py (MECCANISMO), in metri; qui y è in alto e +z verso chi guarda.
export const DISCHI = 30; // posti nella giostra
export const R_DISCO = 0.1;
export const GIOSTRA = { x: -0.115, y: 1.36, r: 0.14 };
export const ASSE_Y = 1.65; // l'albero in alto, dove scorre il braccio e pende la culla del piatto
export const PIATTO_X = 0.235;
export const INCLINA = (20 * Math.PI) / 180;
const PERNO = { x: 0.145, y: 0.06 }; // della puntina, dal centro del piatto
const L_PUNTINA = 0.135;
const RIPOSO = (142 * Math.PI) / 180;
const ALTO = ASSE_Y - GIOSTRA.y;
export const PRESA_X = GIOSTRA.x + GIOSTRA.r; // qui il braccio prende il disco
const ATTESA_X = 0.1;
// i tempi, in secondi: la giostra cerca il disco, il braccio lo prende e lo porta davanti al piatto, il mozzo entra nel
// foro, il braccio lo lascia, la culla si gira verso chi guarda, la puntina si appoggia
export const TEMPI = {
  cerca: 2,
  scende: 2.8,
  prende: 3,
  porta: 4,
  mozzo: 4.4,
  lascia: 4.7,
  gira: 5.6,
  puntina: 6.6
};
export const DURATA = TEMPI.puntina;

const tra = (t, a, b) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const mix = (a, b, k) => a + (b - a) * k;

// angolo della puntina quando la punta è a r metri dal centro del disco
export function angoloPuntina(r) {
  const d = Math.hypot(PERNO.x, PERNO.y);
  const c = (d * d + L_PUNTINA ** 2 - r * r) / (2 * d * L_PUNTINA);
  return Math.atan2(-PERNO.y, -PERNO.x) + 2 * Math.PI - Math.acos(Math.max(-1, Math.min(1, c)));
}
// dove cade la punta, dal centro del disco (per la prova)
export const punta = a => ({ x: PERNO.x + L_PUNTINA * Math.cos(a), y: PERNO.y + L_PUNTINA * Math.sin(a) });

// t: da 0 (disco nella giostra) a DURATA (puntina sul disco); per riportarlo indietro si va da DURATA a 0.
// suonato: quanto del brano è passato, da 0 a 1 (la puntina va verso il centro)
export function meccanica(t, suonato = 0) {
  const T = TEMPI;
  const x =
    t < T.prende
      ? mix(ATTESA_X, PRESA_X, tra(t, T.cerca, T.scende))
      : mix(PRESA_X, PIATTO_X, tra(t, T.prende, T.porta));
  const apre = t < T.prende ? 1 - tra(t, T.scende, T.prende) : tra(t, T.mozzo, T.lascia);
  const inclina = INCLINA * tra(t, T.lascia, T.gira);
  const solco = angoloPuntina(mix(0.092, 0.048, Math.max(0, Math.min(1, suonato))));
  const portato = t > T.prende; // fuori dalla giostra
  return {
    braccio: x,
    dita: apre, // 0 chiuse sul disco, 1 aperte
    mozzo: tra(t, T.porta, T.mozzo), // 0 dietro, 1 dentro il foro
    inclina,
    puntina: mix(RIPOSO, solco, tra(t, T.gira, T.puntina)),
    gira: tra(t, T.gira - 0.3, T.puntina - 0.2), // quanto va veloce il piatto (1 = 45 giri)
    disco: {
      x: portato ? Math.min(x, PIATTO_X) : PRESA_X,
      y: ASSE_Y - ALTO * Math.cos(inclina),
      z: ALTO * Math.sin(inclina)
    }
  };
}

// il giro della giostra per portare il posto p davanti al braccio, partendo da «ora»: sempre almeno un terzo di giro
export function giroGiostra(ora, p) {
  const giro = 2 * Math.PI;
  let verso = -(p * giro) / DISCHI;
  verso += Math.ceil((ora + giro / 3 - verso) / giro) * giro;
  return verso;
}
// la sigla del disco sui cartoncini: A1…A10, B1…B10, C1…C10
export const sigla = p => 'ABC'[Math.floor(p / 10)] + ((p % 10) + 1);
