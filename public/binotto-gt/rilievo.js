// Binotto GT, il terreno attorno alle piste con le quote vere (docs/binotto-gt.md, «Salite e discese»). Ai lati della
// pista un prato alla sua quota fino a poco oltre le barriere, poi una scarpata e le colline: una griglia che prende la
// quota dai pezzi di pista lì attorno (più vicini, più contano) e resta sempre sotto l'asfalto.
import * as THREE from 'three';
import { LARGHEZZA } from './pista.js?v=528e48f160';

const M = LARGHEZZA / 2;
const CELLA = 12; // metri tra due punti della griglia vicino alla pista
const MARGINE = 0.25; // quanto il terreno sta sotto al prato della pista
const OLTRE = 1.2; // prato oltre la barriera

// righe della griglia: fitte sopra la pista, sempre più rade fino a oltre un chilometro fuori
function righe(da, a) {
  const r = [];
  for (let x = da; x < a + CELLA; x += CELLA) r.push(x);
  const fine = r.at(-1);
  for (let passo = CELLA * 1.5, via = passo; via < 1400; passo *= 1.35, via += passo) {
    r.push(fine + via);
    r.unshift(da - via);
  }
  return r;
}

// largo(p, lato): fin dove arriva il prato della pista da quel lato (1 sinistra, -1 destra), dal mezzo
export function creaRilievo(pista, largo) {
  const P = pista.punti,
    n = P.length,
    R = pista.riquadro;
  const X = righe(R.x0 - 120, R.x1 + 120),
    Z = righe(R.z0 - 120, R.z1 + 120),
    nx = X.length,
    h = new Float32Array(nx * Z.length);
  Z.forEach((z, j) =>
    X.forEach((x, i) => {
      let somma = 0,
        pesi = 0,
        vicino = Infinity;
      for (let k = 0; k < n; k += 6) {
        const d = (P[k].x - x) ** 2 + (P[k].z - z) ** 2,
          w = 1 / (d + 20) ** 1.6;
        somma += w * P[k].y;
        pesi += w;
        if (d < vicino) vicino = d;
      }
      // lontano dalla pista le colline continuano per conto loro
      const via = Math.min(1, Math.max(0, Math.sqrt(vicino) - 70) / 500);
      const onde = Math.sin(x / 210 + 1.3) * Math.cos(z / 260) + 0.6 * Math.sin((x + z) / 130 + 0.4);
      h[j * nx + i] = somma / pesi + via * (12 + 16 * onde);
    })
  );
  const trova = (r, v) => {
    let a = 0,
      b = r.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (r[m] <= v) a = m;
      else b = m;
    }
    return a;
  };
  function quota(x, z, abbassa) {
    const i = trova(X, x),
      j = trova(Z, z),
      k = j * nx + i,
      f = (x - X[i]) / (X[i + 1] - X[i]),
      g = (z - Z[j]) / (Z[j + 1] - Z[j]);
    // gli stessi due triangoli del disegno
    const y =
      f + g < 1
        ? h[k] + f * (h[k + 1] - h[k]) + g * (h[k + nx] - h[k])
        : h[k + nx + 1] + (1 - f) * (h[k + nx] - h[k + nx + 1]) + (1 - g) * (h[k + 1] - h[k + nx + 1]);
    if (abbassa !== undefined && y > abbassa)
      for (const c of [k, k + 1, k + nx, k + nx + 1]) h[c] -= y - abbassa;
    return y;
  }
  // il terreno non passa mai sopra la pista e il suo prato: dove sale troppo si abbassa
  for (const p of P)
    for (const lato of [1, -1]) {
      const fin = largo(p, lato);
      for (let l = 0; ; l += 3) {
        const lat = lato * Math.min(l, fin);
        quota(p.x + p.sx * lat, p.z + p.sz * lat, p.y - MARGINE);
        if (l >= fin) break;
      }
    }

  const pos = new Float32Array(h.length * 3),
    uv = new Float32Array(h.length * 2),
    idx = [];
  for (let j = 0, k = 0; j < Z.length; j++)
    for (let i = 0; i < nx; i++, k++) {
      pos.set([X[i], h[k], Z[j]], k * 3);
      uv.set([X[i] / 20, -Z[j] / 20], k * 2);
      if (i && j) idx.push(k - nx - 1, k - 1, k - nx, k - nx, k - 1, k);
    }
  const colline = new THREE.BufferGeometry();
  colline.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  colline.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  colline.setIndex(idx);
  colline.computeVertexNormals();
  return { colline, quota, prati: [1, -1].map(lato => prato(pista, lato, largo, quota)) };
}

// il prato di un lato: dal bordo dell'asfalto a oltre la barriera, poi la scarpata fin sotto il terreno
function prato(pista, lato, largo, quota) {
  const P = pista.punti,
    n = P.length,
    pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= n; j++) {
    const p = P[j % n],
      fin = largo(p, lato),
      punto = (l, y) => {
        const x = p.x + p.sx * lato * l,
          z = p.z + p.sz * lato * l;
        pos.push(x, y ?? Math.min(p.y, quota(x, z)) - 0.8, z);
        uv.push(x / 20, -z / 20);
      };
    punto(M - 0.1, p.y - 0.02);
    punto(fin, p.y - 0.02);
    punto(fin, p.y - 0.02); // ripetuto: lo spigolo resta netto
    punto(fin + 0.6);
    if (!j) continue;
    for (const a of [0, 2]) {
      const b = 4 * j + a,
        c = b - 4;
      if (lato > 0) idx.push(c, b, c + 1, c + 1, b, b + 1);
      else idx.push(c, c + 1, b, c + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// quanto è largo il prato della pista: fino a poco oltre la barriera; sul rettilineo anche sotto tribune e box
export const largoPrato = conCase => (p, lato) => {
  const barriera = M + (lato > 0 ? p.erbaSx : p.erbaDx) + OLTRE;
  if (!conCase || !p.rettilineo) return barriera;
  return Math.max(barriera, lato > 0 ? Math.min(34, M + p.liberoSx) : Math.min(43, M + p.liberoDx));
};

// tribune e box lungo il rettilineo (fatti in piano): ogni punto sale quanto la pista lì davanti, i muri restano dritti
export function seguiPista(gruppo, pista) {
  const P = pista.punti,
    n = P.length;
  const alto = x => {
    const i = Math.round(x / pista.passo);
    const p = P[((i % n) + n) % n];
    return p.y + (x - i * pista.passo) * p.pend;
  };
  gruppo.updateMatrixWorld(true);
  gruppo.traverse(o => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld),
      q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + alto(q.getX(i)));
    o.geometry = geo;
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
  });
}
