// Binotto GT, la scia (docs/binotto-gt.md, «Fisica da pista»): dietro un'auto l'aria è
// già smossa e ne resta meno da spostare. Forte in coda, poi si perde allontanandosi o uscendo di lato. Vale per tutti.
import { PASSO } from './fisica-pista.js?v=ee6c883e4f';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));
// Misure vere: il massimo a circa 5 m, ancora qualcosa a 31 m, sulle stock car fino a 4 lunghezze. Qui comincia appena a
// 45 m (dieci auto) e cresce poco per volta, senza scalini.
export const PIENA = 5, // metri tra i paraurti: fin qui è tutta
  COMINCIA = 45,
  LARGA = 1.25;

// fin dove può andare il centro dell'auto: nelle curve con le ruote sul cordolo, come fa chi va forte
function bordi(pista, lato) {
  const P = pista.punti,
    n = P.length;
  const b = P.map((p, i) => {
    if (p.stretto) return Math.min(1.2, p.mezza - 1.3);
    let c = 0;
    for (let k = -8; k <= 8; k++) c += P[(i + k + n) % n].cordoli?.[lato] ? 1 : 0;
    // sulle strade strette (la Nordschleife) il guardrail è a un passo: più margine
    return (
      p.mezza -
      (p.mezza < 5.7 ? 1.75 : 1.3) +
      Math.max(0, (c - 12) / 5) * Math.max(0, Math.min(1.4, p.cordoli?.[lato]?.largo || 0) - 0.3)
    );
  });
  // niente scalini: si stringe e si allarga un po' per volta
  for (let i = 0; i < 2 * n; i++) b[i % n] = Math.min(b[i % n], b[(i + n - 1) % n] + 0.12 * pista.passo);
  for (let i = 2 * n; i-- > 0;) b[i % n] = Math.min(b[i % n], b[(i + 1) % n] + 0.12 * pista.passo);
  return b;
}

// traiettoria: spostamento a sinistra del centro (m) per ogni punto della pista. Sulle piste lunghe i conti durano un
// secondo: si fanno a pezzi, un po' per fotogramma (preparaScia), così la corsa non si ferma mai
const fatte = new WeakMap();
function* conta(pista) {
  const P = pista.punti,
    n = P.length,
    sx = bordi(pista, 1), // fin dove si può andare, a sinistra e a destra
    dx = bordi(pista, -1),
    e = new Float64Array(n),
    X = Float64Array.from(P, p => p.x),
    Z = Float64Array.from(P, p => p.z);
  // una canna di bambù piegata tra i bordi: cerca le curve più larghe possibili, prima a grandi pezzi e poi da vicino
  for (const [passo, giri] of [
    [40, 260],
    [24, 260],
    [14, 260],
    [8, 260],
    [5, 200],
    [3, 120]
  ])
    for (let giro = 0; giro < giri; giro++) {
      for (let i = 0; i < n; i++) {
        const p = P[i],
          a = (i - 2 * passo + n) % n,
          b = (i - passo + n) % n,
          c = (i + passo) % n,
          d = (i + 2 * passo) % n,
          mx = (4 * (X[b] + X[c]) - X[a] - X[d]) / 6 - p.x,
          mz = (4 * (Z[b] + Z[c]) - Z[a] - Z[d]) / 6 - p.z;
        e[i] = limita(e[i] + 0.8 * (mx * p.sx + mz * p.sz - e[i]), -dx[i], sx[i]);
        X[i] = p.x + p.sx * e[i];
        Z[i] = p.z + p.sz * e[i];
      }
      yield;
    }
  return e;
}
// ogni fotogramma finché serve: al massimo ms millesimi di conti. Vero quando la traiettoria è pronta
export function preparaScia(pista, ms = 4) {
  let c = fatte.get(pista);
  if (!c) fatte.set(pista, (c = { conti: conta(pista), e: null }));
  for (const fino = performance.now() + ms; !c.e && performance.now() < fino;) {
    const { done, value } = c.conti.next();
    if (done) c.e = value;
  }
  return !!c.e;
}

// dove sta un'auto lungo la pista: metri dal traguardo e metri a sinistra della traiettoria (non del centro: in curva chi sta
// davanti è già dall'altra parte della strada, ma l'aria che ha smosso è ancora qui)
function posto(pista, q) {
  const p = pista.punti[q.indice],
    dx = q.x - p.x,
    dz = q.z - p.z;
  return [
    p.s + dx * p.tx + dz * p.tz,
    dx * p.sx + dz * p.sz - (fatte.get(pista)?.e?.[q.indice] ?? 0),
    q.u * Math.cos(q.h - Math.atan2(p.tx, p.tz))
  ];
}
// quanta scia prende q (0-1) da un'altra auto. L'aria smossa resta sulla strada fatta, quindi si misura lungo la pista
export function sciaDa(pista, q, o) {
  const [sq, lq, vq] = posto(pista, q),
    [so, lo, vo] = posto(pista, o);
  if (vq < 20 || vo < 20) return 0;
  const giro = pista.lunghezza;
  let avanti = (so - sq) % giro;
  if (avanti < -giro / 2) avanti += giro;
  if (avanti > giro / 2) avanti -= giro;
  const vuoto = avanti - o.def.sagoma.dietro - q.def.sagoma.davanti;
  if (vuoto < -1.5 || vuoto > COMINCIA) return 0;
  const largo = LARGA + 0.022 * Math.max(0, vuoto),
    d = Math.min(1, (COMINCIA - vuoto) / (COMINCIA - PIENA)),
    cresce = d * d * (3 - 2 * d);
  return Math.exp(-(((lq - lo) / largo) ** 2)) * cresce * Math.min(1, (vo - 20) / 15);
}
// a ogni passo, per ogni auto: la più forte tra quelle davanti. L'aria non cambia di colpo
export function mettiScia(pista, q, tutte) {
  let forte = 0;
  for (const o of tutte) if (o !== q) forte = Math.max(forte, sciaDa(pista, q, o));
  q.scia += (forte - q.scia) * Math.min(1, PASSO / 0.25);
}
