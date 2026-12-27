// Binotto GT, chi guida le altre auto con la fisica nuova (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina
// di prova. Una volta per pista calcola la traiettoria (larga, dentro, larga) e quanto forte si può andare in ogni punto,
// contando la spinta dell'aria, i dossi e le salite; poi la segue. Solo conti.
import { LARGHEZZA } from '/binotto-gt/pista.js';

const G = 9.81;
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const SCATTO = 2.2, // quanto in fretta torna sulla traiettoria
  SENTE = 0.12;
const fatte = new WeakMap();

// traiettoria: spostamento a sinistra del centro (m) per ogni punto della pista, e quanto curva lì
export function traiettoria(pista) {
  if (fatte.has(pista)) return fatte.get(pista);
  const P = pista.punti,
    n = P.length,
    bordo = LARGHEZZA / 2 - 1.6, // le ruote esterne arrivano alla riga
    e = new Float64Array(n);
  // una canna di bambù piegata tra i bordi: cerca le curve più larghe possibili, prima a grandi pezzi e poi da vicino
  for (const [passo, giri] of [
    [40, 260],
    [24, 260],
    [14, 260],
    [8, 260],
    [5, 200],
    [3, 120]
  ])
    for (let giro = 0; giro < giri; giro++)
      for (let i = 0; i < n; i++) {
        const p = P[i];
        let mx = -p.x,
          mz = -p.z;
        for (const [q, peso] of [
          [-2, -1 / 6],
          [-1, 4 / 6],
          [1, 4 / 6],
          [2, -1 / 6]
        ]) {
          const a = (i + q * passo + 2 * n) % n;
          mx += peso * (P[a].x + P[a].sx * e[a]);
          mz += peso * (P[a].z + P[a].sz * e[a]);
        }
        const lato = p.stretto ? 1.2 : bordo;
        e[i] = limita(e[i] + 0.8 * (mx * p.sx + mz * p.sz - e[i]), -lato, lato);
      }
  const curva = new Float64Array(n),
    verso = new Float64Array(n), // dove punta la traiettoria
    k = 5;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [(i - k + n) % n, i, (i + k) % n].map(j => [
        P[j].x + P[j].sx * e[j],
        P[j].z + P[j].sz * e[j]
      ]),
      area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      lati =
        Math.hypot(b[0] - a[0], b[1] - a[1]) *
        Math.hypot(c[0] - b[0], c[1] - b[1]) *
        Math.hypot(c[0] - a[0], c[1] - a[1]);
    verso[i] = Math.atan2(c[0] - a[0], c[1] - a[1]);
    curva[i] = (-2 * area) / lati; // positiva = a sinistra
  }
  const fatta = { e, curva, verso };
  fatte.set(pista, fatta);
  return fatta;
}

// velocità in ogni punto (m/s) per quell'auto; bravura = quanta della presa usa
export function velocita(pista, auto, bravura) {
  const { curva } = traiettoria(pista),
    P = pista.punti,
    n = P.length,
    D = auto.def,
    // presa di fianco misurata sulla GT: 1,37 g a 70 km/h, 1,85 a 215
    tiene = 0.84 * D.presa * auto.guida.presa * bravura,
    aria = (1.7 * 0.6 * D.deportanza) / D.massa,
    v = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    // presa = peso + aria (cresce con la velocità) + dossi e avvallamenti
    const serve = Math.abs(curva[i]) - tiene * (aria + 0.7 * limita(P[i].dosso || 0, -0.01, 0.004));
    v[i] = serve > 1e-5 ? Math.min(90, Math.sqrt((tiene * G) / serve)) : 90;
  }
  // all'indietro: quanto prima bisogna frenare; in curva resta meno presa per farlo
  for (let i = 2 * n - 1; i >= 0; i--) {
    const a = i % n,
      b = (i + 1) % n,
      lato = limita((v[b] ** 2 * Math.abs(curva[b])) / (tiene * (G + aria * v[b] ** 2)), 0, 1),
      frena =
        0.76 * Math.min(1.25, tiene) * (G + aria * v[b] ** 2) * Math.sqrt(1 - 0.85 * lato ** 2) +
        G * (P[a].pend || 0);
    v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * Math.max(2, frena) * pista.passo));
  }
  return v;
}

// bravura() = quanta della presa usa, 0.7 tranquillo, 0.92 forte, oltre 1 esce
export function creaPilota(pista, bravura = () => 0.92) {
  const { e, curva, verso } = traiettoria(pista),
    P = pista.punti,
    n = P.length;
  let v = null,
    chiave = '';
  // spostato = metri a sinistra della traiettoria (per scansarsi)
  return (auto, spostato = 0) => {
    const D = auto.def,
      K = auto.guida,
      brava = bravura(),
      ora = K.presa + '/' + brava;
    if (ora !== chiave) ((v = velocita(pista, auto, brava)), (chiave = ora));
    const vel = Math.hypot(auto.u, auto.v),
      i = auto.indice,
      p = P[i],
      avanti = (auto.x - p.x) * p.tx + (auto.z - p.z) * p.tz,
      // quanto manca alla traiettoria (a sinistra +) e di quanto si sta andando storti rispetto a lei
      manca =
        limita(e[i] + spostato, -LARGHEZZA / 2 + 1.6, LARGHEZZA / 2 - 1.6) -
        ((auto.x - p.x) * p.sx + (auto.z - p.z) * p.sz),
      h = auto.h + (vel > 3 ? Math.atan2(auto.v, auto.u) : 0),
      storto = Math.atan2(Math.sin(verso[i] - h), Math.cos(verso[i] - h)) + (curva[i] * avanti || 0),
      v2 = Math.max(60, vel * vel),
      // la curva della strada tra un attimo, più quella che serve a rientrare
      piega =
        curva[(i + Math.round((2 + vel * 0.1) / pista.passo)) % n] +
        limita((SCATTO * SCATTO * manca) / v2, -6 / v2, 6 / v2) +
        (1.8 * SCATTO * storto) / Math.sqrt(v2),
      g = D.presa * K.presa * (G + (0.6 * D.deportanza * vel * vel) / D.massa),
      L = D.a + D.b,
      corsa = Math.min(D.sterzoMax, (D.presa * K.presa * G * L) / Math.max(1, vel * vel) + D.picco * 0.8),
      chiede = limita((vel * vel * piega) / g, -1, 1),
      // se l'auto gira meno di quanto serve si aggiunge sterzo, se gira di più si toglie
      angolo =
        piega * L +
        chiede * (0.45 + 0.55 * chiede * chiede) * D.picco * 0.25 +
        SENTE * (vel * piega - auto.r) * Math.min(1, vel / 10),
      sterzo = limita(angolo / corsa, -1, 1);
    // guarda appena avanti: il pedale ci mette un attimo
    // fuori dalla sua traiettoria la curva è più stretta: ci va più piano
    const limite =
        v[(i + Math.round((vel * 0.2) / pista.passo)) % n] * (1 - 0.04 * Math.min(4, Math.abs(spostato))),
      troppo = vel - limite,
      // in curva resta la presa che non serve a girare; chi scivola alza il piede
      usa = limita((vel * vel * Math.abs(curva[i])) / g, 0, 1),
      piede = limita(0.35 + 1.5 * Math.sqrt(1 - usa * usa) - 4 * Math.max(0, auto.traverso - 0.08), 0.12, 1);
    return {
      sterzo,
      gas: limita(-troppo * 0.8 + 0.25, 0, 1) * piede,
      freno: troppo > 0.6 ? limita(0.35 + troppo * 0.3, 0, 1) * (1 - 0.5 * Math.abs(sterzo)) : 0,
      manoFreno: false
    };
  };
}
