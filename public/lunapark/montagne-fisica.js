// Lunapark, montagne russe: la fisica del treno (docs/lunapark.md, «Montagne russe»). Solo conti, senza three.js, così
// si prova anche fuori dal gioco (node). Il binario è percorso.json: un punto ogni 0,5 m nell'ordine di marcia, con la
// direzione «su» del carrello (già inclinata nelle curve e girata nel giro della morte).
//
// Il treno è un corpo solo (due vagoni agganciati) che corre lungo il binario. La velocità non è scritta da nessuna
// parte: nasce dalle forze, passo dopo passo (1/240 s):
// - gravità lungo il binario, vagone per vagone (ognuno sta su un pezzo di binario diverso);
// - attrito delle ruote: μ·N, dove N è la forza vera con cui il binario spinge il vagone (nel giro della morte e nelle
//   valli è molto più del peso, sulle gobbe meno: le ruote di sotto tengono il treno sul binario);
// - aria: ½·ρ·Cd·A·v², quasi tutta sul primo vagone;
// - catena solo sulla salita: ogni vagone ha il suo dente, la catena tira finché un dente è agganciato e il treno è più
//   lento di lei (non frena mai);
// - ruote motrici in stazione (spingono piano in partenza, accompagnano e fermano il treno all'arrivo) e freni a
//   pinza sul rettilineo prima della stazione.
// Le forze sul corpo di chi è seduto: la forza che il sedile fa su di te, per unità di massa, è f = a − g, cioè
// v²·K (curvatura del binario) + a·T (accelerazione lungo il binario) + (0, g, 0). Da ferma vale 1 g verso l'alto.

export const G = 9.81;
const RHO = 1.2; // aria, kg/m³
const MU = 0.015; // ruote di poliuretano su acciaio, con i cuscinetti
export const CAR = 620; // vagone vuoto, kg
export const RIDER = 75; // una persona, kg
const CDA = [1.05, 0.35]; // Cd·A del primo vagone (prende l'aria) e del secondo (in scia), m²
const CHAIN = 3.2; // velocità della catena, m/s
const TIRES_OUT = 1.6; // le ruote motrici portano il treno alla catena
const TIRES_IN = 2.0; // e lo riportano in stazione
const TIRE_ACC = 1.0; // quanto spingono o frenano le ruote motrici, m/s²
const BRAKE = 5.0; // pinze sul rettilineo: decelerazione di ogni vagone frenato, m/s²
const BRAKE_TO = 5; // le pinze di rallentamento lasciano andare il treno a questa velocità (poi c'è l'elica)
const STATION_BRAKE = 3.5; // pinze della stazione: al massimo 0,36 g
export const GAP = 2.6; // tra l'origine del primo vagone e quella del secondo, lungo il binario

// ---------- il binario: posizione, direzione, «su» e curvatura in ogni punto ----------
export function makeTrack(punti) {
  const n = punti.length;
  const P = punti.map(p => [p[0], p[1], p[2]]);
  const U = punti.map(p => norm([p[3], p[4], p[5]]));
  const S = new Float64Array(n + 1);
  for (let i = 1; i <= n; i++) S[i] = S[i - 1] + dist(P[i - 1], P[i % n]);
  const total = S[n];
  const at = i => P[((i % n) + n) % n];
  // direzione: differenza centrata; curvatura K = dT/ds su ±2 m (i carrelli hanno le ruote a 1,8 m l'una dall'altra:
  // il treno non sente le increspature più corte)
  const T = [];
  const K = [];
  const W = 4;
  for (let i = 0; i < n; i++) {
    T.push(norm(sub(at(i + 1), at(i - 1))));
    const a = at(i - W);
    const b = at(i);
    const c = at(i + W);
    const h1 = dist(a, b);
    const h2 = dist(b, c);
    K.push([0, 1, 2].map(k => (2 * ((c[k] - b[k]) / h2 - (b[k] - a[k]) / h1)) / (h1 + h2)));
  }
  // un punto qualsiasi del binario (s in metri, anche fuori da 0…total): interpolato tra i due punti vicini
  function find(s) {
    s = ((s % total) + total) % total;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (S[m] <= s) lo = m;
      else hi = m;
    }
    return [lo, (s - S[lo]) / (S[lo + 1] - S[lo] || 1)];
  }
  const mix = (A, i, f) => {
    const a = A[i];
    const b = A[(i + 1) % n];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  return {
    total,
    n,
    S,
    pos: s => mix(P, ...find(s)),
    tan: s => norm(mix(T, ...find(s))),
    up: s => norm(mix(U, ...find(s))),
    curv: s => mix(K, ...find(s)),
    height: s => mix(P, ...find(s))[1],
    // il punto del binario più vicino a p (per la stazione)
    nearest(p) {
      let best = 0;
      let bd = Infinity;
      for (let i = 0; i < n; i++) {
        const a = P[i];
        const b = P[(i + 1) % n];
        const ab = sub(b, a);
        const l2 = dot(ab, ab) || 1;
        const f = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
        const q = [a[0] + ab[0] * f, a[1] + ab[1] * f, a[2] + ab[2] * f];
        const d = dist(p, q);
        if (d < bd) {
          bd = d;
          best = S[i] + f * (S[i + 1] - S[i]);
        }
      }
      return best;
    }
  };
}

// ---------- le zone del binario, misurate dal percorso ----------
// s0: dove sta il primo vagone in stazione. Tutto in «d», i metri fatti dal primo vagone dalla stazione (0…total).
export function makeZones(track, s0) {
  const L = track.total;
  const y0 = track.height(s0);
  // la salita: comincia dove il binario sale di 25 cm sopra la stazione (la catena parte 4 m prima, ai piedi della
  // salita) e finisce in cima, nel punto più alto
  let d = 0;
  while (d < L * 0.5 && track.height(s0 + d) < y0 + 0.25) d += 0.25;
  const chainA = Math.max(2, d - 4);
  let top = chainA;
  let hTop = -Infinity;
  for (let k = chainA; k < L * 0.5; k += 0.25) {
    const h = track.height(s0 + k);
    if (h > hTop) {
      hTop = h;
      top = k;
    }
  }
  // le pinze: sul tratto dritto più lungo negli ultimi 150 m prima della stazione (il rettilineo basso lungo il bordo
  // est, prima dell'ultima curva); dalla sua fine le ruote motrici portano il treno in stazione
  let best = [0, 0];
  let start = -1;
  for (let k = L - 150; k <= L - 20; k += 0.5) {
    const straight = Math.hypot(...track.curv(s0 + k)) < 0.02;
    if (straight && start < 0) start = k;
    if ((!straight || k + 0.5 > L - 20) && start >= 0) {
      if (k - start > best[1] - best[0]) best = [start, k];
      start = -1;
    }
  }
  // altre salite a catena (dopo la prima): tratti dritti in salita tra 17° e 53° lunghi almeno 10 m; la catena
  // comincia 4 m prima, ai piedi, e lascia il dente in cima
  const chains = [[chainA, top]];
  let run0 = -1;
  for (let k = top + 20; k < L - 10; k += 0.5) {
    const t = track.tan(s0 + k);
    const lift = t[1] > 0.3 && t[1] < 0.8 && Math.hypot(...track.curv(s0 + k)) < 0.04;
    if (lift && run0 < 0) run0 = k;
    if (!lift && run0 >= 0) {
      if (k - run0 >= 10) {
        let c = k;
        let hc = track.height(s0 + k);
        for (let j = k; j < Math.min(L, k + 30); j += 0.25) {
          const h = track.height(s0 + j);
          if (h >= hc) {
            hc = h;
            c = j;
          } else break;
        }
        chains.push([run0 - 4, c]);
      }
      run0 = -1;
    }
  }
  // l'ultimo rettilineo, quello che entra in stazione: freni e ruote motrici d'arrivo
  let st = L - 1;
  while (st > L - 120 && Math.hypot(...track.curv(s0 + st)) < 0.02) st -= 0.5;
  // senza un rettilineo per le pinze (finale a spirale): le pinze magnetiche stanno sugli ultimi 26 m prima del
  // rettilineo della stazione, nella parte bassa della spirale
  if (best[1] - best[0] < 10) best = [st - 28, st + 1];
  return {
    L,
    chainA,
    chainB: top, // la catena lascia il dente in cima
    chains,
    top,
    hTop,
    brakeA: best[0] + 2,
    brakeB: best[1] - 1,
    tiresOut: chainA + 2, // le ruote motrici di partenza fino ai piedi della salita
    tiresIn: st + 2 // freni e ruote motrici d'arrivo sul rettilineo della stazione
  };
}

// ---------- la corsa: tutta, dal via alla fermata in stazione ----------
// riders: quante persone su ogni vagone (cambiano massa e attrito, non l'aria). Restituisce i campioni ogni 1/30 s di
// d (metri), v (m/s) e a (accelerazione lungo il binario), più la durata e le forze più forti.
export function simulate(track, zones, s0, riders = [0, 0]) {
  const m = [CAR + RIDER * riders[0], CAR + RIDER * riders[1]];
  const M = m[0] + m[1];
  const off = [0, GAP];
  const { L } = zones;
  const h = 1 / 240;
  const every = 8; // un campione ogni 8 passi = 1/30 s
  const D = [];
  const V = [];
  const A = [];
  let d = 0;
  let v = 0;
  let t = 0;
  let stopped = false;
  const peak = { gMax: 0, gMin: Infinity, latMax: 0, vMax: 0 };
  for (let step = 0; step < 240 * 400 && !stopped; step++) {
    let F = 0; // forza lungo il binario, N
    let fric = 0; // attrito delle ruote (sempre contro il moto), N
    for (let i = 0; i < 2; i++) {
      const s = s0 + d - off[i];
      const T = track.tan(s);
      const K = track.curv(s);
      F += -m[i] * G * T[1];
      // forza del binario sul vagone, per unità di massa, senza la parte lungo il binario: v²K − g⊥
      const nx = v * v * K[0] + G * (0 - T[1] * T[0]);
      const ny = v * v * K[1] + G * (1 - T[1] * T[1]);
      const nz = v * v * K[2] + G * (0 - T[1] * T[2]);
      fric += MU * m[i] * Math.hypot(nx, ny, nz);
    }
    F -= 0.5 * RHO * (CDA[0] + CDA[1]) * v * Math.abs(v);
    // attrito: contro il moto; da fermo tiene il treno se la spinta è minore (attrito statico)
    let a;
    if (Math.abs(v) > 0.01) a = (F - Math.sign(v) * fric) / M;
    else a = Math.abs(F) <= fric ? 0 : (F - Math.sign(F) * fric) / M;
    // catena: un dente agganciato (vagone sulla salita) e il treno più lento della catena
    const onChain = [0, 1].some(i => (zones.chains || [[zones.chainA, zones.chainB]]).some(([a, b]) => d - off[i] >= a && d - off[i] <= b));
    // ruote motrici: in partenza fino alla catena, in arrivo dalla fine delle pinze fino al punto di fermata
    let tire = null;
    if (d < zones.tiresOut) tire = TIRES_OUT;
    if (d >= zones.tiresIn) tire = Math.min(TIRES_IN, Math.sqrt(2 * 0.8 * Math.max(0, L - d)));
    // pinze: ogni vagone sul rettilineo dei freni frena il suo pezzo, finché il treno scende a BRAKE_TO
    const braked = [0, 1].filter(i => d - off[i] >= zones.brakeA && d - off[i] <= zones.brakeB).length;
    let vn = v + a * h;
    if (tire !== null) {
      // le ruote spingono o frenano verso la loro velocità, con la loro forza (più la gravità e l'attrito di prima);
      // all'arrivo ci sono anche le pinze della stazione, che fermano il treno al punto giusto
      const want = tire - vn;
      const down = d >= zones.tiresIn ? Math.max(TIRE_ACC, (vn * vn) / (2 * Math.max(0.5, L - d))) : TIRE_ACC;
      vn += Math.max(-Math.min(STATION_BRAKE, down) * h, Math.min(TIRE_ACC * h, want));
    }
    if (braked && vn > BRAKE_TO) vn = Math.max(BRAKE_TO, vn - ((BRAKE * braked) / 2) * h);
    if (onChain && vn < CHAIN) vn = Math.min(CHAIN, v < CHAIN - 0.05 ? v + 2.5 * h : CHAIN); // il dente aggancia
    const aEff = (vn - v) / h;
    v = vn;
    d += v * h;
    t += h;
    if (d >= L - 0.003 && v < 0.08) {
      d = L;
      v = 0;
      stopped = true;
    }
    if (step % every === 0 || stopped) {
      D.push(d);
      V.push(v);
      A.push(aEff);
      // forze sul corpo nel primo vagone: verticale (lungo il «su» del carrello) e laterale, in g
      const s = s0 + d;
      const K = track.curv(s);
      const T = track.tan(s);
      const Up = track.up(s);
      const f = [v * v * K[0] + aEff * T[0], v * v * K[1] + aEff * T[1] + G, v * v * K[2] + aEff * T[2]];
      const X = cross(Up, T);
      const gv = dot(f, Up) / G;
      const gl = dot(f, X) / G;
      if (d > 1) {
        peak.gMax = Math.max(peak.gMax, gv);
        peak.gMin = Math.min(peak.gMin, gv);
        peak.latMax = Math.max(peak.latMax, Math.abs(gl));
        peak.vMax = Math.max(peak.vMax, v);
      }
    }
  }
  const dtS = h * every;
  return {
    duration: t,
    peak,
    // dove sta il treno dopo «sec» secondi dalla partenza
    at(sec) {
      if (sec <= 0) return { d: 0, v: 0, a: 0 };
      const k = sec / dtS;
      const i = Math.floor(k);
      if (i >= D.length - 1) return { d: L, v: 0, a: 0 };
      const f = k - i;
      return {
        d: D[i] + (D[i + 1] - D[i]) * f,
        v: V[i] + (V[i + 1] - V[i]) * f,
        a: A[i] + (A[i + 1] - A[i]) * f
      };
    },
    samples: { D, V, A, dt: dtS }
  };
}

// ---------- piccoli conti sui vettori [x, y, z] ----------
function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function norm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
