// Binotto Rally: i numeri dell'auto da rally anni '70 per la fisica di Binotto GT (public/binotto-gt/fisica.js,
// nuovaAuto(x, z, h, RALLY)). Più leggera della GT, circa 190 CV, trazione integrale 75% dietro e 25% davanti (scelta
// del proprietario, 17 dicembre 2026: «deve scodare bene»), 5 marce corte, sospensioni morbide
// (docs/binotto-rally.md, «Guida»).
import { GT } from '../binotto-gt/fisica.js?v=fadb298910';
import { localizza } from '../binotto-gt/pista.js?v=8016fb0979';

export const RALLY = {
  ...GT,
  massa: 1000,
  inerzia: 1250,
  a: 1.2,
  b: 1.1,
  carreggiata: 1.45,
  altezza: 0.5,
  raggio: 0.3,
  presa: 1.05,
  presaDietro: 1.0, // dietro tiene come davanti: col gas il dietro parte (scoda)
  trazioneDavanti: 0.25, // trazione integrale: 75% della spinta dietro e 25% davanti (scelta del proprietario)
  cx: 0.8,
  coppia: [
    [800, 140],
    [2500, 185],
    [4500, 215],
    [6500, 205],
    [7600, 175],
    [8200, 155]
  ],
  minimo: 900,
  limitatore: 8200,
  rapporti: [3.2, 2.2, 1.6, 1.25, 1.0],
  retro: 3.2,
  finale: 4.6,
  frenata: 1.0,
  ripartizione: 0.62,
  rollioDavanti: 0.55,
  sterzoMax: 0.6,
  beccheggio: { k: 110000, c: 13000, i: 1400 },
  rollio: { k: 70000, c: 5200, i: 380 },
  mollaRuota: 22000
};

// Aiuti del gioco (non fisica), scelti nella pagina di prova (anteprima/_prova-rally.html):
// - derapata: l'auto si raddrizza da sola quando non la si tiene di traverso e oltre 40° (60° col freno a mano) non
//   gira di più, niente testacoda;
// - controsterzo: coi tasti lo sterzo gira un po' da solo verso dove va l'auto.
export const AIUTI = { derapata: 0.6, controsterzo: 0.7 };

export function aiutoDerapata(a, c, dt, aiuto = AIUTI.derapata) {
  const vel = Math.hypot(a.u, a.v);
  if (!(aiuto > 0 && vel > 3 && a.u > 0)) return;
  let beta = Math.atan2(a.v, a.u);
  const molla = aiuto * (c.manoFreno ? 0.3 : 1);
  a.r += 5 * molla * beta * dt;
  beta -= beta * Math.min(1, 1.6 * molla * dt);
  const lim = c.manoFreno ? 1.05 : 0.7;
  const fuori = Math.abs(beta) - lim;
  if (fuori > 0) {
    if (beta * a.r < 0) a.r *= Math.exp(-dt * (6 + 40 * fuori) * aiuto);
    beta -= Math.sign(beta) * Math.min(fuori, dt * (1.5 + 10 * fuori) * aiuto);
  }
  a.u = vel * Math.cos(beta);
  a.v = vel * Math.sin(beta);
}

// Pilota automatico (prove in node, misure, ?pilota): segue il mezzo della strada e frena prima delle curve, restando
// sotto il 60% della presa della prova; guida col controllo di trazione (non sa controsterzare).
export function pilota(strada, a, presaProva) {
  const P = strada.punti,
    n = P.length;
  const l = localizza(strada, a.x, a.z, a.indice);
  const vel = Math.hypot(a.u, a.v);
  const q = P[Math.min(n - 1, l.i + Math.round((5 + vel * 0.4) / strada.passo))];
  const dx = q.x - a.x,
    dz = q.z - a.z;
  const fx = Math.sin(a.h),
    fz = Math.cos(a.h);
  const ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
  const sterzo = Math.atan((2 * (RALLY.a + RALLY.b) * Math.sin(ang)) / Math.hypot(dx, dz)) / RALLY.sterzoMax;
  const presa = 9.81 * RALLY.presa * presaProva * 0.6;
  let limite = 60;
  for (let k = 1; k < 90; k++) {
    const p = P[Math.min(n - 1, l.i + k)];
    const vc = Math.sqrt(presa / Math.max(1e-4, Math.abs(p.curva)));
    limite = Math.min(limite, Math.sqrt(vc * vc + 2 * 4.5 * k * strada.passo));
  }
  return {
    sterzo: Math.max(-1, Math.min(1, sterzo)),
    gas: vel < limite - 1 ? 1 : vel < limite ? 0.3 : 0,
    freno: vel > limite + 1.5 ? 1 : 0,
    manoFreno: false
  };
}

// coi tasti: aggiunge allo sterzo un po' di controsterzo quando il dietro scappa
export function conControsterzo(a, sterzo, aiuto = AIUTI.controsterzo) {
  const vel = Math.hypot(a.u, a.v);
  if (vel <= 4 || a.u <= 0) return sterzo;
  const beta = Math.atan2(a.v, a.u);
  return Math.max(-1, Math.min(1, sterzo + (aiuto * beta) / RALLY.sterzoMax));
}
