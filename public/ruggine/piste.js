// Le piste di Ruggine 89 senza grafica: misure della strada, regole di forma e il generatore delle piste dei livelli.
// Niente three qui: il file lo usano il gioco (world.js), le prove in Node e la pagina delle piste.

export const N = 520; // punti del tracciato
export const HALF = 4.9; // metà larghezza della carreggiata
export const WALL = 6.2; // oltre questa distanza dal centro c'è il muro di gomme
// la raffineria (oggetti fissi tra x -40 e 41, z -16 e 10) resta nel prato: le piste dei livelli le girano intorno,
// dentro il deserto fino a BOUND
export const KEEP = { x: 46, z: 22 };
export const BOUND = { x: 110, z: 90 };
export const outsideKeep = p => Math.abs(p.x) > KEEP.x || Math.abs(p.z) > KEEP.z;

// Raggio di curvatura minimo. Nelle curve più strette del muro (WALL) il muro interno si accartocciava e le auto si
// incagliavano: 4 curve della pista di sempre avevano raggio 4-5. Sui livelli alti il minimo scende, ma mai sotto 8.
export const minRadius = level => Math.max(8, 11 - (level - 1) * 0.4);
const wrap = (i, n) => ((i % n) + n) % n;
export function radii(P) {
  const n = P.length,
    p = i => P[wrap(i, n)],
    ang = i => Math.atan2(p(i + 1).z - p(i).z, p(i + 1).x - p(i).x);
  return P.map((_, i) => {
    const a = ang(i - 4),
      b = ang(i + 4),
      da = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    let len = 0;
    for (let k = i - 4; k < i + 4; k++) len += Math.hypot(p(k + 1).x - p(k).x, p(k + 1).z - p(k).z);
    return da < 1e-4 ? Infinity : len / da;
  });
}
// punti a passo uguale lungo la linea chiusa
export function respace(P, n) {
  const m = P.length,
    acc = [0];
  for (let i = 1; i <= m; i++)
    acc.push(acc[i - 1] + Math.hypot(P[i % m].x - P[i - 1].x, P[i % m].z - P[i - 1].z));
  const L = acc[m],
    out = [];
  let k = 0;
  for (let j = 0; j < n; j++) {
    const s = (j / n) * L;
    while (acc[k + 1] < s) k++;
    const t = (s - acc[k]) / (acc[k + 1] - acc[k]),
      a = P[k],
      b = P[(k + 1) % m];
    out.push({ x: a.x + (b.x - a.x) * t, y: 0, z: a.z + (b.z - a.z) * t });
  }
  return out;
}
// allarga le curve sotto rMin spostando i punti verso la media dei vicini, poco alla volta
export function relax(P, rMin) {
  for (let round = 0; round < 400; round++) {
    const R = radii(P);
    if (Math.min(...R) >= rMin) return P;
    const n = P.length,
      next = P.map(p => ({ ...p }));
    R.forEach((r, i) => {
      if (r >= rMin) return;
      for (let d = -6; d <= 6; d++) {
        const j = wrap(i + d, n),
          a = P[wrap(j - 1, n)],
          b = P[(j + 1) % n],
          w = 0.25 * (1 - Math.abs(d) / 7);
        next[j].x += ((a.x + b.x) / 2 - P[j].x) * w;
        next[j].z += ((a.z + b.z) / 2 - P[j].z) * w;
      }
    });
    P = respace(next, n);
  }
  return P;
}
// distanza minima tra due parti lontane della pista (le due strade e i loro muri non devono toccarsi)
export function selfGap(P) {
  let min = Infinity;
  for (let i = 0; i < P.length; i += 2)
    for (let j = i + 40; j < P.length; j += 2)
      if (P.length - (j - i) >= 40) min = Math.min(min, Math.hypot(P[i].x - P[j].x, P[i].z - P[j].z));
  return min;
}
export const length = P =>
  P.reduce((s, p, i) => s + Math.hypot(P[(i + 1) % P.length].x - p.x, P[(i + 1) % P.length].z - p.z), 0);

// ---------- piste dei livelli ----------
// Una pista è il bordo di una «macchia» di blocchi su una griglia intorno alla raffineria: la macchia parte dal
// blocco della raffineria e cresce a caso di qualche blocco. Il bordo ha rettilinei veri; un blocco che sporge fa un
// braccio col tornante in fondo, due bracci vicini lasciano una rientranza. Poi alcuni angoli si tagliano in
// diagonale, sui rettilinei lunghi può esserci una chicane e gli angoli diventano curve di raggio costante (strette o
// curvoni). Tutto dal numero del livello: sempre la stessa pista per lo stesso livello.
const rng = seed => {
  let s = seed >>> 0;
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
};

// la griglia: colonne e righe del blocco della raffineria (fisse, coprono KEEP) e due giri di blocchi intorno,
// larghi 24-28 m (un braccio largo un blocco ci fa stare un tornante senza toccare l'altra strada)
function grid(r) {
  const outer = () => 24 + Math.round(r() * 4);
  const xs = [-50, -25 + Math.round(r() * 8 - 4), Math.round(r() * 8 - 4), 25 + Math.round(r() * 8 - 4), 50];
  const zs = [-30, Math.round(r() * 10 - 5), 30];
  const out = (e, n) => {
    const a = [...e];
    for (let k = 0; k < n; k++) {
      a.unshift(a[0] - outer());
      a.push(a.at(-1) + outer());
    }
    return a;
  };
  return { xs: out(xs, 2), zs: out(zs, 2), core: { a0: 2, a1: 6, b0: 2, b1: 4 } };
}
const key = (a, b) => a + ',' + b;

// la macchia è buona se è un pezzo solo senza buchi e senza blocchi che si toccano solo d'angolo
function sound(cells, na, nb) {
  const has = (a, b) => cells.has(key(a, b));
  for (let a = -1; a < na; a++)
    for (let b = -1; b < nb; b++) {
      const p = has(a, b),
        q = has(a + 1, b),
        s = has(a, b + 1),
        t = has(a + 1, b + 1);
      if ((p && t && !q && !s) || (q && s && !p && !t)) return false;
    }
  // buchi: dal bordo esterno si deve arrivare a tutti i posti vuoti
  const seen = new Set(),
    todo = [[-1, -1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    if (a < -1 || b < -1 || a > na || b > nb || has(a, b) || seen.has(key(a, b))) continue;
    seen.add(key(a, b));
    todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
  }
  return (na + 2) * (nb + 2) - cells.size === seen.size;
}

// il bordo della macchia, girando con la macchia a sinistra: solo gli angoli
function outline(cells, g) {
  const next = new Map();
  const edge = (a1, b1, a2, b2) => next.set(key(a1, b1), [a2, b2]);
  for (const k of cells) {
    const [a, b] = k.split(',').map(Number);
    if (!cells.has(key(a, b - 1))) edge(a, b, a + 1, b);
    if (!cells.has(key(a + 1, b))) edge(a + 1, b, a + 1, b + 1);
    if (!cells.has(key(a, b + 1))) edge(a + 1, b + 1, a, b + 1);
    if (!cells.has(key(a - 1, b))) edge(a, b + 1, a, b);
  }
  const start = next.keys().next().value.split(',').map(Number),
    pts = [];
  let cur = start;
  do {
    pts.push({ x: g.xs[cur[0]], z: g.zs[cur[1]] });
    cur = next.get(key(...cur));
  } while (key(...cur) !== key(...start) && pts.length < 400);
  // solo gli angoli (i punti dove la strada gira)
  return pts.filter((p, i) => {
    const o = pts[(i - 1 + pts.length) % pts.length],
      q = pts[(i + 1) % pts.length];
    return (p.x - o.x) * (q.z - p.z) - (p.z - o.z) * (q.x - p.x) !== 0;
  });
}

// angoli tagliati in diagonale e chicane sui rettilinei lunghi
function shapes(r, level, V) {
  const out = [];
  const cut = 0.25 + Math.min(0.2, level * 0.01),
    chic = level < 4 ? 0 : 0.2 + Math.min(0.3, level * 0.015);
  V.forEach((v, i) => {
    const p = V[(i - 1 + V.length) % V.length],
      q = V[(i + 1) % V.length],
      l1 = Math.hypot(v.x - p.x, v.z - p.z),
      l2 = Math.hypot(q.x - v.x, q.z - v.z);
    if (l1 >= 44 && l2 >= 44 && r() < cut) {
      const d = 14 + r() * 10;
      out.push(
        { x: v.x + ((p.x - v.x) / l1) * d, z: v.z + ((p.z - v.z) / l1) * d },
        { x: v.x + ((q.x - v.x) / l2) * d, z: v.z + ((q.z - v.z) / l2) * d }
      );
    } else out.push(v);
    // chicane a metà del lato verso l'angolo dopo: un colpo di sterzo da una parte e uno dall'altra
    if (l2 >= 70 && r() < chic) {
      const ex = (q.x - v.x) / l2,
        ez = (q.z - v.z) / l2,
        o = (r() < 0.5 ? -1 : 1) * 3.5,
        m = l2 * (0.4 + r() * 0.2);
      const at = f => ({ x: v.x + ex * (m + f), z: v.z + ez * (m + f) });
      const c1 = at(-7),
        c2 = at(7);
      out.push(
        { x: c1.x - ez * o, z: c1.z + ex * o, chicane: true },
        { x: c2.x + ez * o, z: c2.z - ex * o, chicane: true }
      );
    }
  });
  return out;
}

// angoli arrotondati: ogni angolo diventa un arco di cerchio, i lati restano dritti
function rounded(V, r, rMin, level) {
  const n = V.length,
    info = V.map((v, i) => {
      const p = V[wrap(i - 1, n)],
        q = V[(i + 1) % n];
      const l1 = Math.hypot(v.x - p.x, v.z - p.z),
        l2 = Math.hypot(q.x - v.x, q.z - v.z);
      const d1 = { x: (v.x - p.x) / l1, z: (v.z - p.z) / l1 },
        d2 = { x: (q.x - v.x) / l2, z: (q.z - v.z) / l2 };
      const th = Math.acos(Math.max(-1, Math.min(1, d1.x * d2.x + d1.z * d2.z))),
        side = Math.sign(d1.x * d2.z - d1.z * d2.x) || 1;
      // raggio voluto: ai livelli bassi più curvoni, ai livelli alti più curve strette
      const wide = Math.max(rMin + 4, 32 - level * 0.6);
      const rad = v.chicane ? 40 : th < 1 ? wide + r() * 14 : rMin + r() * (wide - rMin);
      return { v, d1, d2, th, side, rad, l2 };
    });
  // ogni lato deve contenere i due pezzi di curva ai suoi capi: se no le due curve si stringono (fino al minimo)
  for (let round = 0; round < 3; round++)
    info.forEach((a, i) => {
      const b = info[(i + 1) % n],
        ta = a.rad * Math.tan(a.th / 2),
        tb = b.rad * Math.tan(b.th / 2);
      if (ta + tb > a.l2) {
        const k = a.l2 / (ta + tb);
        a.rad *= k;
        b.rad *= k;
      }
    });
  if (info.some(a => a.th > 0.02 && a.rad < rMin - 1e-6)) return null;
  const out = [];
  for (const a of info) {
    const T = a.rad * Math.tan(a.th / 2),
      A = { x: a.v.x - a.d1.x * T, z: a.v.z - a.d1.z * T };
    const C = { x: A.x - a.d1.z * a.side * a.rad, z: A.z + a.d1.x * a.side * a.rad },
      f0 = Math.atan2(A.z - C.z, A.x - C.x),
      steps = Math.max(1, Math.ceil((a.th * a.rad) / 0.5));
    for (let k = 0; k <= steps; k++) {
      const f = f0 + a.side * a.th * (k / steps);
      out.push({ x: C.x + Math.cos(f) * a.rad, y: 0, z: C.z + Math.sin(f) * a.rad });
    }
  }
  return out;
}

// la partenza (punto 0, con il portale) alla fine del rettilineo più lungo, così la griglia sta sul dritto
export function startOnStraight(P) {
  const R = radii(P),
    n = P.length;
  let best = 0,
    straight = -1;
  for (let i = 0; i < n; i++) {
    let m = Infinity;
    for (let d = -50; d <= 10; d++) m = Math.min(m, R[wrap(i + d, n)]);
    if (m > straight) [straight, best] = [m, i];
  }
  return P.slice(best).concat(P.slice(0, best));
}

export function generatedTrack(level) {
  const rMin = minRadius(level),
    fits = p => outsideKeep(p) && Math.abs(p.x) < BOUND.x && Math.abs(p.z) < BOUND.z;
  for (let attempt = 0; attempt < 300; attempt++) {
    const r = rng(level * 7919 + attempt * 104729 + 17);
    const g = grid(r),
      na = g.xs.length - 1,
      nb = g.zs.length - 1,
      cells = new Set();
    for (let a = g.core.a0; a < g.core.a1; a++)
      for (let b = g.core.b0; b < g.core.b1; b++) cells.add(key(a, b));
    // la macchia cresce: più blocchi ai livelli alti (più bracci, più curve)
    const grow = 2 + Math.floor(r() * 3) + Math.floor(level / 6);
    for (let k = 0, tries = 0; k < grow && tries < 60; tries++) {
      const list = [...cells].map(c => c.split(',').map(Number));
      const [a, b] = list[Math.floor(r() * list.length)],
        dir = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ][Math.floor(r() * 4)],
        na2 = a + dir[0],
        nb2 = b + dir[1];
      if (na2 < 0 || nb2 < 0 || na2 >= na || nb2 >= nb || cells.has(key(na2, nb2))) continue;
      cells.add(key(na2, nb2));
      if (!sound(cells, na, nb)) {
        cells.delete(key(na2, nb2));
        continue;
      }
      k++;
    }
    if (cells.size < 9) continue; // almeno un blocco in più del blocco della raffineria
    const V = shapes(r, level, outline(cells, g));
    const line = rounded(V, r, rMin, level);
    if (!line) continue;
    let P = respace(line, N);
    if (!P.every(fits) || selfGap(P) < 2 * WALL + 3) continue;
    const L = length(P);
    if (L < 320 || L > 580) continue;
    P = relax(P, rMin);
    if (!P.every(fits) || selfGap(P) < 2 * WALL + 3) continue;
    // un livello sì e uno no si corre nell'altro verso
    if (level % 2) P.reverse();
    return startOnStraight(P);
  }
  return null; // non dovrebbe succedere: si corre sulla pista di sempre
}
