// Binotto GT: la linea di mezzo di una pista, coi soli punti (prima in pista.js, 30 dicembre 2026). Sta per conto suo perché
// i cabinati della Lobby 3D disegnano solo la pianta: con pista.js si portavano dietro i cordoli e otto piste intere già
// nel codice d'avvio dell'app.

const PASSO = 2; // metri tra un campione e l'altro

// Curva di Catmull-Rom centripeta chiusa che passa dai punti di controllo.
function catmull(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0,
    t1 = t0 + d(p0, p1),
    t2 = t1 + d(p1, p2),
    t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => [
    ((tb - u) * a[0] + (u - ta) * b[0]) / (tb - ta),
    ((tb - u) * a[1] + (u - ta) * b[1]) / (tb - ta)
  ];
  const a1 = mix(p0, p1, t0, t1),
    a2 = mix(p1, p2, t1, t2),
    a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2),
    b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

// la linea fitta che passa dai punti di controllo, poi ricampionata a passo fisso: punti { x, z, s }
export function lineaDiMezzo(def) {
  const P = def.punti,
    n = P.length;
  const fitta = [];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 40; k++)
      fitta.push(catmull(P[(i - 1 + n) % n], P[i], P[(i + 1) % n], P[(i + 2) % n], k / 40));
  const lung = [0];
  for (let i = 1; i <= fitta.length; i++) {
    const a = fitta[i - 1],
      b = fitta[i % fitta.length];
    lung.push(lung[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const totale = lung[fitta.length];
  const quanti = Math.round(totale / PASSO);
  const passo = totale / quanti;
  const punti = [];
  let j = 0;
  for (let i = 0; i < quanti; i++) {
    const s = i * passo;
    while (lung[j + 1] < s) j++;
    const f = (s - lung[j]) / (lung[j + 1] - lung[j] || 1);
    const a = fitta[j],
      b = fitta[(j + 1) % fitta.length];
    punti.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  return { punti, passo, totale };
}
