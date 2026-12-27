// Binotto GT, chi guida le altre auto con la fisica nuova (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina
// di prova. Una volta per pista calcola la traiettoria (larga, dentro, larga) e quanto forte si può andare in ogni punto,
// contando la spinta dell'aria, i dossi e le salite; poi la segue. Solo conti.
import { IMPARATO } from '/_prova-gt-giri.js';
import { alzata } from '/binotto-gt/pista.js';

const G = 9.81;
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const SCATTO = 3, // quanto in fretta torna sulla traiettoria
  SENTE = 0.12;
const fatte = new WeakMap();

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

// traiettoria: spostamento a sinistra del centro (m) per ogni punto della pista, e quanto curva lì
export function traiettoria(pista) {
  if (fatte.has(pista)) return fatte.get(pista);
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
    for (let giro = 0; giro < giri; giro++)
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
  const fatta = { e, curva, verso, sx, dx };
  fatte.set(pista, fatta);
  return fatta;
}

// velocità in ogni punto (m/s) per quell'auto; bravura = quanta della presa usa
// quanto osa di più o di meno in ogni tratto lungo TRATTO metri: imparato girando (scripts/impara-piste-gt.mjs)
export const TRATTO = 25;
export function velocita(pista, auto, bravura, imparato = IMPARATO[pista.id]) {
  const { curva, e } = traiettoria(pista),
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
    // nelle curve inclinate (il Karussell) la strada aiuta a girare
    const conca = P[i].banca
      ? Math.max(0, (alzata(P[i], e[i] - 0.8) - alzata(P[i], e[i] + 0.8)) / 1.6) * (curva[i] > 0 ? 1 : 0)
      : 0;
    v[i] = serve > 1e-5 ? Math.min(90, Math.sqrt(((tiene + conca) * G) / serve)) : 90;
    if (imparato) {
      const t = P[i].s / TRATTO,
        k = Math.floor(t),
        m = imparato.length;
      v[i] = Math.min(90, (v[i] * ((1 - t + k) * imparato[k % m] + (t - k) * imparato[(k + 1) % m])) / 100);
    }
  }
  // all'indietro: quanto prima bisogna frenare; in curva resta meno presa per farlo
  for (let i = 2 * n - 1; i >= 0; i--) {
    const a = i % n,
      b = (i + 1) % n,
      lato = limita((v[b] ** 2 * Math.abs(curva[b])) / (tiene * (G + aria * v[b] ** 2)), 0, 1),
      frena =
        0.9 * Math.min(1.25, tiene) * (G + aria * v[b] ** 2) * Math.sqrt(1 - 0.85 * lato ** 2) +
        G * (P[a].pend || 0);
    v[a] = Math.min(v[a], Math.sqrt(v[b] ** 2 + 2 * Math.max(2, frena) * pista.passo));
  }
  return v;
}

// bravura() = quanta della presa usa: 1 è il limite imparato, 0.7 tranquillo
export function creaPilota(pista, bravura = () => 1, imparato = undefined) {
  const { e, curva, verso, sx, dx } = traiettoria(pista),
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
    if (ora !== chiave) ((v = velocita(pista, auto, brava, imparato)), (chiave = ora));
    const vel = Math.hypot(auto.u, auto.v),
      i = auto.indice,
      p = P[i],
      avanti = (auto.x - p.x) * p.tx + (auto.z - p.z) * p.tz,
      // quanto manca alla traiettoria (a sinistra +) e di quanto si sta andando storti rispetto a lei
      manca = limita(e[i] + spostato, -dx[i], sx[i]) - ((auto.x - p.x) * p.sx + (auto.z - p.z) * p.sz),
      h = auto.h + (vel > 3 ? Math.atan2(auto.v, auto.u) : 0),
      storto = Math.atan2(Math.sin(verso[i] - h), Math.cos(verso[i] - h)) + (curva[i] * avanti || 0),
      v2 = Math.max(60, vel * vel),
      // la curva della strada tra un attimo, più quella che serve a rientrare
      piega =
        curva[(i + Math.round((2 + vel * 0.05) / pista.passo)) % n] +
        limita((SCATTO * SCATTO * manca) / v2, -7 / v2, 7 / v2) +
        (2 * SCATTO * storto) / Math.sqrt(v2),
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
      dopo = v[(i + Math.round((vel * 0.2) / pista.passo) + 4) % n],
      // la frenata che serve per la prossima curva, più quella per correggere
      serve = Math.max(0, (limite * limite - dopo * dopo) / (8 * pista.passo)) / (13 + 0.0008 * vel * vel),
      troppo = vel - limite,
      // in curva resta la presa che non serve a girare; chi scivola alza il piede
      usa = limita((vel * vel * Math.abs(curva[i])) / g, 0, 1),
      piede = limita(0.35 + 1.5 * Math.sqrt(1 - usa * usa) - 4 * Math.max(0, auto.traverso - 0.08), 0.12, 1);
    return {
      sterzo,
      gas: limita(-troppo * 0.8 + 0.25, 0, 1) * piede,
      freno: troppo > -0.5 && serve + troppo * 0.3 > 0.12 ? limita(serve + troppo * 0.3, 0, 1) : 0,
      manoFreno: false
    };
  };
}
