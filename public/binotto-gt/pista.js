// Binotto GT: la pista (docs/binotto-gt.md). Solo conti, niente three.js: la usano anche le prove in node e, più
// avanti, il server. La pista è una linea di mezzo chiusa (punti di controllo in metri, curva morbida che passa da
// tutti) campionata ogni PASSO metri; ogni campione sa dove si trova, che direzione ha e quanto spazio c'è di lato
// prima delle barriere.

export const LARGHEZZA = 12; // asfalto, da bordo a bordo
export const CORDOLO = 1.4; // cordoli fuori dall'asfalto, nelle curve
const PASSO = 2;
const ALTO_PONTE = 4.5; // due pezzi di pista incrociati con almeno questo dislivello: uno passa sopra l'altro
const ERBA = 24; // erba tra il bordo e le barriere, dove c'è posto

// Autodromo Binotto, in senso orario visto dall'alto (x verso destra, z verso il basso della mappa). Si parte sul
// rettilineo dei box (z = 0) verso +x. Settori a un terzo e due terzi del giro.
export const AUTODROMO = {
  nome: 'Autodromo Binotto',
  punti: [
    [0, 0],
    [130, 0],
    [210, 0],
    [260, 0],
    [340, 22],
    [378, 92],
    [366, 168],
    [312, 214],
    [220, 226],
    [160, 250],
    [112, 236],
    [56, 252],
    [-4, 300],
    [-36, 380],
    [-20, 462],
    [-50, 530],
    [-118, 548],
    [-172, 508],
    [-186, 432],
    [-236, 372],
    [-312, 336],
    [-376, 268],
    [-398, 170],
    [-384, 74],
    [-334, 14],
    [-260, 0],
    [-210, 0],
    [-130, 0]
  ],
  // lato delle tribune e lato dei box sul rettilineo (spazio più stretto: recinzione e muretto dei box)
  rettilineo: { da: -250, a: 250, tribune: 9, box: 14 }
};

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

// Quote (centimetri sul livello del mare, a passo uguale lungo il giro) → curva morbida che non ha scalini nemmeno
// nella pendenza e nei dossi (B-spline cubica): torna quota, pendenza (metri in su per metro avanti) e curvatura in
// verticale (positiva = avvallamento, negativa = dosso) a una parte t del giro (0-1).
function quotaA(q, t, lunghezza) {
  const n = q.length,
    x = t * n,
    i = Math.floor(x),
    f = x - i,
    g = 1 - f,
    [a, b, c, d] = [-1, 0, 1, 2].map(k => q[(i + k + n) % n] / 100),
    passo = lunghezza / n;
  return {
    y: (g ** 3 * a + (3 * f ** 3 - 6 * f * f + 4) * b + (3 * g ** 3 - 6 * g * g + 4) * c + f ** 3 * d) / 6,
    pend: (-g * g * a + (3 * f * f - 4 * f) * b + (1 + 2 * f - 3 * f * f) * c + f * f * d) / 2 / passo,
    dosso: (g * (a - 2 * b + c) + f * (b - 2 * c + d)) / passo ** 2
  };
}

// soloLinea: solo i punti della linea di mezzo (per disegnare la pianta, per esempio sugli schermi dei cabinati),
// senza lo spazio ai lati che costa di più
export function costruisciPista(def = AUTODROMO, { soloLinea = false } = {}) {
  const P = def.punti,
    n = P.length;
  // linea fitta, poi ricampionata a passo fisso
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
  if (soloLinea) return { nome: def.nome, punti, passo, lunghezza: totale };
  // direzione, sinistra (y in su: sinistra = (tz, -tx)) e curvatura (positiva = curva a sinistra)
  for (let i = 0; i < quanti; i++) {
    const a = punti[(i - 1 + quanti) % quanti],
      b = punti[(i + 1) % quanti],
      p = punti[i];
    const tx = b.x - a.x,
      tz = b.z - a.z,
      l = Math.hypot(tx, tz) || 1;
    p.tx = tx / l;
    p.tz = tz / l;
    p.sx = p.tz;
    p.sz = -p.tx;
  }
  for (let i = 0; i < quanti; i++) {
    const a = punti[(i - 3 + quanti) % quanti],
      b = punti[(i + 3) % quanti];
    let d = Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    punti[i].curva = d / (6 * passo);
  }
  // salite e discese: quota di ogni punto rispetto al traguardo (che resta a 0). Senza quote la pista è piana
  const base = def.quote ? quotaA(def.quote, 0, totale).y : 0;
  for (const p of punti) {
    const q = def.quote ? quotaA(def.quote, p.s / totale, totale) : { y: 0, pend: 0, dosso: 0 };
    p.y = q.y - base;
    p.pend = q.pend;
    p.dosso = q.dosso;
  }
  // dove la pista passa sopra sé stessa (il ponte di Suzuka): { sotto, sopra } sono i due punti all'incrocio
  const ponti = [];
  if (def.quote)
    for (let i = 0; i < quanti; i++)
      for (let k = i + Math.round(200 / passo); k < quanti; k++) {
        const a = punti[i],
          b = punti[k];
        if (Math.abs(a.x - b.x) > 2 * passo) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 2 * passo || Math.abs(a.y - b.y) < ALTO_PONTE) continue;
        const gia = ponti.find(q => Math.abs(q.i - i) < 20 && Math.abs(q.k - k) < 20);
        if (!gia) ponti.push({ i, k, dist });
        else if (dist < gia.dist) Object.assign(gia, { i, k, dist });
      }
  const incrocio = (i, k) =>
    ponti.some(q => {
      const vicini = (a, b) => Math.abs(a - b) * passo < 60;
      return (vicini(i, q.i) && vicini(k, q.k)) || (vicini(i, q.k) && vicini(k, q.i));
    });
  // spazio di lato: metà della distanza dal pezzo di pista più vicino che non sia lì accanto, al massimo ERBA
  const lontano = 120 / passo;
  for (let i = 0; i < quanti; i++) {
    const p = punti[i];
    let sx = ERBA,
      dx = ERBA;
    for (let k = 0; k < quanti; k++) {
      let gap = Math.abs(k - i);
      gap = Math.min(gap, quanti - gap);
      if (gap < lontano) continue;
      const q = punti[k],
        ex = q.x - p.x,
        ez = q.z - p.z,
        dist = Math.hypot(ex, ez);
      if (dist > 2 * (ERBA + LARGHEZZA)) continue;
      if (incrocio(i, k)) continue;
      const lim = dist / 2 - LARGHEZZA / 2 - 1;
      if (ex * p.sx + ez * p.sz > 0) sx = Math.min(sx, lim);
      else dx = Math.min(dx, lim);
    }
    // con le salite il prato si ferma prima del punto in cui è più vicino un altro pezzo di pista, anche della stessa
    // curva: dentro un tornante due prati a quote diverse finirebbero uno sull'altro. liberoSx e liberoDx: lo spazio
    // che c'è davvero (per il prato sotto tribune e box, rilievo.js)
    if (def.quote) {
      let vSx = 60,
        vDx = 60,
        minimo = 3;
      for (let k = 0; k < quanti; k += 2) {
        const q = punti[k],
          ex = q.x - p.x,
          ez = q.z - p.z,
          dist2 = ex * ex + ez * ez;
        if (dist2 > 22000) continue; // oltre 148 m non stringe
        const lat = ex * p.sx + ez * p.sz;
        if (Math.abs(k - i) * passo < 8 || Math.abs(lat) < 0.05 || incrocio(i, k)) continue;
        const lim = (0.45 * dist2) / Math.abs(lat) - LARGHEZZA / 2;
        // nel tornante di Monaco i due rami stanno a 15 m, uno molto più in alto: tra loro c'è posto per un metro
        if (dist2 < 400 && Math.abs(q.y - p.y) > 3) minimo = 1;
        if (lat > 0) vSx = Math.min(vSx, lim);
        else vDx = Math.min(vDx, lim);
      }
      sx = Math.min(sx, vSx);
      dx = Math.min(dx, vDx);
      // e sulla punta, più stretta della strada, il muro interno ne mangia un pezzo: oltre comincia l'altro ramo
      if (Math.min(vSx, vDx) < 0) minimo = 1.5 - LARGHEZZA / 2;
      p.stretto = minimo < 3;
      p.liberoSx = Math.max(minimo, vSx);
      p.liberoDx = Math.max(minimo, vDx);
      // sul ponte e lì sotto barriere vicine: la campata resta corta
      if (ponti.some(q => Math.min(Math.abs(i - q.i), Math.abs(i - q.k)) * passo < 16)) sx = dx = 3;
      sx = Math.max(minimo, sx);
      dx = Math.max(minimo, dx);
    }
    // circuito cittadino (Monaco): muri vicini su tutto il giro, più larghi solo nelle vie di fuga
    if (def.muri) {
      const largo = lato =>
        Math.max(
          def.muri.metri,
          ...def.muri.fughe.filter(f => f[2] === lato && p.s >= f[0] && p.s <= f[1]).map(f => f[3])
        );
      sx = Math.min(sx, largo('sx'));
      dx = Math.min(dx, largo('dx'));
    }
    // in galleria (il tunnel di Monaco) i muri stanno a due passi dalla strada
    p.galleria = (def.gallerie || []).some(([da, a]) => p.s >= da && p.s <= a);
    if (p.galleria) sx = dx = 3;
    p.erbaSx = def.quote ? sx : Math.max(3, sx);
    p.erbaDx = def.quote ? dx : Math.max(3, dx);
  }
  // e le barriere si avvicinano piano, senza gradini
  if (def.quote)
    for (const lato of ['erbaSx', 'erbaDx'])
      for (const verso of [1, -1])
        for (let k = 0; k < 2 * quanti; k++) {
          const i = (((verso * k) % quanti) + quanti) % quanti,
            prima = punti[(i - verso + quanti) % quanti];
          punti[i][lato] = Math.min(punti[i][lato], prima[lato] + 0.4 * passo);
        }
  // rettilineo: tribune a sinistra (verso -z), box a destra. Sulle piste vere (circuiti.js, rettilineo «auto») è il
  // pezzo dritto attorno al traguardo, misurato qui: avanti e indietro dal traguardo finché la pista resta sulla riga
  // z = 0 (al massimo 300 m per parte)
  let r = def.rettilineo;
  if (r === 'auto') {
    const dritto = p => Math.abs(p.z) < 1.5 && Math.abs(p.tz) < 0.06;
    let a = 0,
      da = 0;
    for (let i = 0; i < quanti && dritto(punti[i]) && punti[i].x < 300; i++) a = punti[i].x;
    for (let i = quanti - 1; i > 0 && dritto(punti[i]) && punti[i].x > -300; i--) da = punti[i].x;
    r = { da: da + 10, a: a - 10, tribune: 9, box: 14 };
  }
  // (troppo corto per tribune e box, come a Imola e Monaco: le barriere restano dove sono)
  if (r && r.a - r.da >= 100)
    for (let i = 0; i < quanti; i++) {
      const p = punti[i];
      // (solo il pezzo attaccato al traguardo: un altro pezzo di pista che passa per z = 0 non è il rettilineo)
      const vicinoAlVia = p.s < r.a + 20 || p.s > totale + r.da - 20;
      if (vicinoAlVia && Math.abs(p.z) < 2 && p.x > r.da && p.x < r.a) {
        p.erbaSx = Math.min(p.erbaSx, r.tribune);
        p.erbaDx = Math.min(p.erbaDx, r.box);
        p.rettilineo = true;
      }
    }
  // cordoli dove la curva è stretta (raggio sotto 160 m), allungati un po' prima e dopo
  for (let i = 0; i < quanti; i++)
    if (Math.abs(punti[i].curva) > 1 / 160)
      for (let k = -4; k <= 4; k++) punti[(i + k + quanti) % quanti].cordolo = true;
  // riquadro della pista (per il prato e gli alberi della scena)
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const p of punti) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  return {
    nome: def.nome,
    punti,
    passo,
    lunghezza: totale,
    salite: !!def.quote,
    ponti: ponti.map(({ i, k }) =>
      punti[i].y < punti[k].y ? { sotto: i, sopra: k } : { sotto: k, sopra: i }
    ),
    altitudine: base, // del traguardo, sul livello del mare
    settori: [0, Math.round(quanti / 3), Math.round((2 * quanti) / 3)],
    rettilineo: r ? { da: r.da, a: r.a } : null,
    riquadro: { x0, x1, z0, z1 }
  };
}

// Dove si trova un punto rispetto alla pista: campione più vicino (cercato attorno a `vicino` se c'è), distanza dal
// mezzo verso sinistra (`lat`) e metri percorsi dal traguardo (`s`).
export function localizza(pista, x, z, vicino) {
  const P = pista.punti,
    n = P.length;
  let best = -1,
    bestD = Infinity;
  if (vicino === undefined || vicino < 0) {
    for (let i = 0; i < n; i++) {
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < bestD) ((bestD = d), (best = i));
    }
  } else {
    for (let k = -12; k <= 12; k++) {
      const i = (vicino + k + n) % n;
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < bestD) ((bestD = d), (best = i));
    }
  }
  const p = P[best];
  const ex = x - p.x,
    ez = z - p.z;
  const avanti = ex * p.tx + ez * p.tz;
  let s = p.s + avanti;
  if (s < 0) s += pista.lunghezza;
  if (s >= pista.lunghezza) s -= pista.lunghezza;
  return { i: best, lat: ex * p.sx + ez * p.sz, s, p };
}

// Il terreno sotto un punto: quota (rispetto al traguardo) e da che parte sale (metri in su per metro verso x e z).
// Di traverso la pista è in piano; prato e barriere stanno alla quota della pista lì accanto.
export function terreno(pista, x, z, vicino) {
  const { p, i } = localizza(pista, x, z, vicino);
  const avanti = (x - p.x) * p.tx + (z - p.z) * p.tz;
  return { y: p.y + limita(avanti, 4) * p.pend, gx: p.pend * p.tx, gz: p.pend * p.tz, i };
}
const limita = (v, m) => Math.max(-m, Math.min(m, v));

// Che fondo c'è in un punto: asfalto, cordolo o erba (con la presa delle gomme e il rotolamento);
// p è il punto della pista lì accanto, con la sua pendenza.
export function fondo(pista, x, z, vicino) {
  const l = localizza(pista, x, z, vicino);
  const a = Math.abs(l.lat),
    m = LARGHEZZA / 2;
  if (a <= m) return { tipo: 'asfalto', presa: 1, rotola: 0.012, i: l.i, p: l.p };
  if (a <= m + CORDOLO && l.p.cordolo) return { tipo: 'cordolo', presa: 0.92, rotola: 0.02, i: l.i, p: l.p };
  return { tipo: 'erba', presa: 0.55, rotola: 0.09, i: l.i, p: l.p };
}

// Barriere: se il mezzo dell'auto va oltre la barriera (meno mezza auto), la rimette dentro e le fa perdere velocità
// verso il muro (rimbalzo piccolo) e un po' di quella lungo il muro. Torna la forza dell'urto (m/s), 0 se niente.
export function urtaBarriere(pista, auto) {
  const l = localizza(pista, auto.x, auto.z, auto.indice);
  auto.indice = l.i;
  const p = l.p,
    mezza = 1.0;
  const limSx = LARGHEZZA / 2 + p.erbaSx - mezza,
    limDx = LARGHEZZA / 2 + p.erbaDx - mezza;
  let fuori = 0,
    nx = 0,
    nz = 0;
  if (l.lat > limSx) ((fuori = l.lat - limSx), (nx = -p.sx), (nz = -p.sz));
  else if (l.lat < -limDx) ((fuori = -limDx - l.lat), (nx = p.sx), (nz = p.sz));
  if (!fuori) return 0;
  auto.x += nx * fuori;
  auto.z += nz * fuori;
  // velocità nel mondo
  const fx = Math.sin(auto.h),
    fz = Math.cos(auto.h);
  let vx = fx * auto.u + fz * auto.v,
    vz = fz * auto.u - fx * auto.v;
  const vn = vx * nx + vz * nz; // negativa se va contro il muro
  if (vn >= 0) return 0;
  vx -= 1.3 * vn * nx;
  vz -= 1.3 * vn * nz;
  vx *= 0.9;
  vz *= 0.9;
  auto.u = fx * vx + fz * vz;
  auto.v = fz * vx - fx * vz;
  auto.r *= 0.5;
  return -vn;
}

// Punto di partenza: `metri` prima del traguardo, nel mezzo, guardando avanti.
export function partenza(pista, metri = 60) {
  const P = pista.punti,
    n = P.length;
  const i = (n - Math.round(metri / pista.passo)) % n;
  const p = P[i];
  return { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: i };
}

// Posto k in griglia (corsa in più giocatori): dietro il traguardo, a coppie sfalsate a destra e a sinistra.
export function postoGriglia(pista, k) {
  const P = pista.punti,
    n = P.length;
  const i = (((n - Math.round((10 + 8 * k) / pista.passo)) % n) + n) % n;
  const p = P[i];
  const lat = (k % 2 ? -1 : 1) * (LARGHEZZA / 4);
  return { x: p.x + p.sx * lat, z: p.z + p.sz * lat, h: Math.atan2(p.tx, p.tz), indice: i };
}
