// Binotto GT: dove passano le auto (docs/binotto-gt.md, «Asfalto»). Solo conti, niente three.js. Dalla pista esce, per
// ogni campione, di quanto la linea di corsa sta a sinistra del mezzo (`lato`, metri), quanta gomma c'è per terra
// (`gomma`, 0-1) e quanto si frena (`frena`, 0-1). Serve a disegnare la strada: non tocca la guida.

// quanto il mezzo dell'auto può stare di lato: dentro le righe bianche e lontano dai muri (la strada non è larga uguale
// dappertutto)
const libero = (p, erba) => Math.max(0, p.mezza - 1.3 + Math.min(0, erba - 0.3));

// La linea che gira il meno possibile: si rende minima la curvatura (differenze seconde) spostando i punti solo di
// lato. Prima pochi punti lontani, poi sempre più fitti: così bastano pochi giri di conti anche su 7 km.
function linea(pista) {
  const P = pista.punti,
    n = P.length;
  let prima = null;
  for (const salto of [16, 8, 4]) {
    const m = Math.round(n / salto);
    const Q = Array.from({ length: m }, (_, i) => P[Math.round((i * n) / m) % n]);
    const o = new Float64Array(m);
    if (prima) for (let i = 0; i < m; i++) o[i] = leggi(prima, i / m);
    const x = i => Q[i].x + Q[i].sx * o[i],
      z = i => Q[i].z + Q[i].sz * o[i];
    for (let giro = 0; giro < 400; giro++)
      for (let i = 0; i < m; i++) {
        const a = (i - 2 + m) % m,
          b = (i - 1 + m) % m,
          c = (i + 1) % m,
          d = (i + 2) % m;
        const gx = x(a) - 4 * x(b) + 6 * x(i) - 4 * x(c) + x(d),
          gz = z(a) - 4 * z(b) + 6 * z(i) - 4 * z(c) + z(d);
        const nuovo = o[i] - (1.4 * (gx * Q[i].sx + gz * Q[i].sz)) / 6;
        o[i] = Math.max(-libero(Q[i], Q[i].erbaDx), Math.min(libero(Q[i], Q[i].erbaSx), nuovo));
      }
    prima = o;
  }
  return Float32Array.from(P, (_, i) => leggi(prima, i / n));
}

// valore in un giro chiuso di campioni, a una frazione del giro (curva morbida tra un campione e l'altro)
function leggi(v, f) {
  const m = v.length,
    k = f * m,
    i = Math.floor(k),
    t = k - i;
  const a = v[(i - 1 + m) % m],
    b = v[i % m],
    c = v[(i + 1) % m],
    d = v[(i + 2) % m];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// media dei vicini, per sfumare
function sfuma(v, raggio) {
  const n = v.length,
    r = new Float32Array(n);
  let somma = 0;
  for (let k = -raggio; k <= raggio; k++) somma += v[(k + n) % n];
  for (let i = 0; i < n; i++) {
    r[i] = somma / (2 * raggio + 1);
    somma += v[(i + raggio + 1) % n] - v[(i - raggio + n) % n];
  }
  return r;
}

export function traiettoria(pista) {
  const P = pista.punti,
    n = P.length,
    passo = pista.passo;
  const lato = linea(pista);
  // velocità lungo la linea: quella delle curve, poi quanto si accelera in avanti e quanto si frena all'indietro
  const vel = new Float32Array(n),
    curva = new Float32Array(n);
  const px = i => P[i].x + P[i].sx * lato[i],
    pz = i => P[i].z + P[i].sz * lato[i];
  for (let i = 0; i < n; i++) {
    const a = (i - 4 + n) % n,
      b = (i + 4) % n;
    const ax = px(i) - px(a),
      az = pz(i) - pz(a),
      bx = px(b) - px(i),
      bz = pz(b) - pz(i);
    curva[i] = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (4 * passo);
    vel[i] = Math.min(75, Math.sqrt(11 / Math.max(1e-4, curva[i])));
  }
  for (let k = 0; k < 2 * n; k++) {
    const i = k % n,
      j = (k + 1) % n;
    vel[j] = Math.min(vel[j], Math.sqrt(vel[i] ** 2 + 2 * passo * 6 * (1 - vel[i] / 85)));
  }
  const frena = new Float32Array(n);
  for (let k = 2 * n; k > 0; k--) {
    const i = k % n,
      j = (k - 1) % n;
    const massima = Math.sqrt(vel[i] ** 2 + 2 * passo * 9);
    if (vel[j] > massima) {
      vel[j] = massima;
      frena[j] = 1;
    }
  }
  const gomma = Float32Array.from(vel, (v, i) =>
    Math.min(1, 0.6 + 0.4 * Math.min(1, (v * v * curva[i]) / 11) + 0.35 * frena[i])
  );
  return { lato, gomma: sfuma(gomma, 8), frena: sfuma(frena, 5) };
}
