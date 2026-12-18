// Misure della sala bowling (docs/bowling.md). Sono le stesse di blender/bowling_build.py: lì nelle coordinate di
// Blender (x, y, z), qui in quelle della Lobby (x, z di Blender in alto, −y). Servono alla sala (sala-bowling.js), ai
// muri (atrio.js, lobby3d.js), alle luci per sala (luci.js), alle porte come finestre (portali.js) e poi al gioco.

// la porta ad arco nel muro di fondo della sala biliardo (x da 19 a 19,3): centro, mezza larghezza, cima dell'arco
export const ARCO = { x: 19.15, z: 1.6, mezza: 0.7, alto: 2.6 };
// rosso dei muri della sala: quello del biliardo, più scuro (qui le luci calcolate non ci sono ancora, e col rosso
// pieno sotto le luci del gioco i muri venivano chiari; nella foto sono quasi neri)
export const MURO_BOWLING = '#4a1c1e';

const X0 = 19.3; // faccia del muro d'ingresso dentro la sala
const SEDUTE = 6.0; // dal muro alla rincorsa: 4 m di passaggio e 2 m di divani
const RINCORSA = 4.57;
const PISTA = 18.29; // dalla linea di fallo al birillo di testa
const N = 8;
const L_PISTA = 1.066;
const CANALINA = 0.235;
const DIVISORE = 0.2;
const RITORNO = 0.32;
const XA = X0 + SEDUTE;
const XF = XA + RINCORSA;
const XH = XF + PISTA;
const XFONDO = XH + 2.3;
const MEZZA = (N * (L_PISTA + 2 * CANALINA) + 4 * RITORNO + 3 * DIVISORE) / 2; // dal centro al bordo delle piste

// centro di ogni pista (la 1 è a sinistra guardando i birilli: z più piccola) e di ogni coppia (dove sta il
// caricatore, fra la pista dispari e la pari)
const piste = [];
const coppie = [];
{
  let y = MEZZA;
  for (let i = 0; i < N; i++) {
    y -= CANALINA + L_PISTA / 2;
    piste.push(-y);
    y -= L_PISTA / 2 + CANALINA;
    if (i < N - 1) {
      const w = i % 2 === 0 ? RITORNO : DIVISORE;
      if (i % 2 === 0) coppie.push(-(y - w / 2));
      y -= w;
    }
  }
}

const PASSO_BIRILLI = 0.3048;
const R_PALLA = 0.109;
const PEND = (3.5 * Math.PI) / 180; // la rastrelliera sale appena verso il cofano
const XP = XA + 0.8; // centro del piatto verde del caricatore

export const BOWL = {
  x0: X0,
  xa: XA, // dove comincia la rincorsa (e finiscono i divani)
  xf: XF, // linea di fallo
  xh: XH, // birillo di testa
  xfondo: XFONDO, // faccia del muro di fondo
  mezza: MEZZA,
  lato: MEZZA + 0.7, // facce dei muri laterali a z = ±lato
  larghezzaPista: L_PISTA,
  piste,
  coppie,
  raggioPalla: R_PALLA,
  // muro LED: il piano, da terra e fin dove
  led: { x: XH - 0.615, y0: 0.55, y1: 2.5, mezza: MEZZA + 0.2 },
  // caricatore: dal piatto al fondo del cofano, mezza larghezza
  caricatore: {
    x0: XP - 0.24,
    x1: XP + 0.07 + 4 * 0.222 * Math.cos(PEND) + R_PALLA + 0.05 + 0.95,
    mezza: 0.33
  },
  divano: { lungo: 2.0, davanti: 1.03, dietro: 1.775 }, // dal centro della coppia: davanti della seduta, dietro
  tavolino: { x0: XA - 1.7, x1: XA - 0.5, mezza: 0.275 }
};

// i 10 birilli di una pista (centro z): [x, y, z] del loro baricentro, a triangolo, il primo verso chi tira
export function postiBirilli(z) {
  const posti = [];
  for (let fila = 0; fila < 4; fila++)
    for (let j = 0; j <= fila; j++)
      posti.push([XH + (fila * PASSO_BIRILLI * Math.sqrt(3)) / 2, 0.145, z - (fila / 2 - j) * PASSO_BIRILLI]);
  return posti;
}

// le 10 palle del caricatore di una coppia (centro z): due file di 5 dal piatto verso il cofano. lato −1: la fila
// dalla parte della pista dispari
export function postiPalle(z) {
  const posti = [];
  for (const lato of [-1, 1])
    for (let i = 0; i < 5; i++)
      posti.push({
        lato,
        i,
        p: [
          XP + 0.07 + i * (2 * R_PALLA + 0.004) * Math.cos(PEND),
          0.33 + R_PALLA + 0.002 + i * (2 * R_PALLA + 0.004) * Math.sin(PEND),
          z + lato * 0.119
        ]
      });
  return posti;
}

export const inBowling = (x, z) => x > ARCO.x && Math.abs(z) < BOWL.lato + 0.3;
