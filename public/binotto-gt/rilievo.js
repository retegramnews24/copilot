// Binotto GT, il terreno attorno alle piste con le quote vere (docs/binotto-gt.md, «Salite e discese»). Ai lati della
// pista un prato alla sua quota fino a poco oltre le barriere, poi una scarpata e le colline: una griglia che prende la
// quota dai pezzi di pista lì attorno (più vicini, più contano) e resta sempre sotto l'asfalto.
import * as THREE from 'three';
import { modellaTerreno, stileDi } from './particolari.js?v=96bcc4a722';
import { largoCordolo, rialzo } from './cordoli.js?v=e8783da76e';
import { alzata } from './pista.js?v=8cf02fb97a';

const CELLA = 12; // metri tra due punti della griglia vicino alla pista
const CELLA_LUNGA = 20; // sulle piste da 20 km e più, che stanno in un riquadro di 8 km
const MARGINE = 0.25; // quanto il terreno sta sotto al prato della pista
const OLTRE = 1.2; // prato oltre la barriera

// righe della griglia: fitte sopra la pista, sempre più rade fino a oltre un chilometro fuori
function righe(da, a, cella) {
  const r = [];
  for (let x = da; x < a + cella; x += cella) r.push(x);
  const fine = r.at(-1);
  for (let passo = cella * 1.5, via = passo; via < 1400; passo *= 1.35, via += passo) {
    r.push(fine + via);
    r.unshift(da - via);
  }
  return r;
}

// il terreno vero della zona (piste lunghe): quota misurata col laser, a maglie larghe, rispetto al traguardo
function terrenoVero({ mappa: { x0, z0, ang, terreno: T }, altitudine }) {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    righe = T.h.length / T.nx,
    entro = (v, m) => Math.max(0, Math.min(m - 1.001, v));
  return (x, z) => {
    const u = entro((x0 + x * c - z * s - T.x0) / T.passo, T.nx),
      v = entro((z0 + x * s + z * c - T.z0) / T.passo, righe),
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      k = j * T.nx + i;
    return (
      (T.h[k] * (1 - f) + T.h[k + 1] * f) * (1 - g) +
      (T.h[k + T.nx] * (1 - f) + T.h[k + T.nx + 1] * f) * g -
      altitudine
    );
  };
}

// largo(p, lato): fin dove arriva il prato della pista da quel lato (1 sinistra, -1 destra), dal mezzo
export function creaRilievo(pista, largo) {
  const P = pista.punti,
    n = P.length,
    R = pista.riquadro;
  const cella = pista.mappa ? CELLA_LUNGA : CELLA,
    X = righe(R.x0 - 120, R.x1 + 120, cella),
    Z = righe(R.z0 - 120, R.z1 + 120, cella),
    nx = X.length,
    h = new Float32Array(nx * Z.length);
  const mosse = stileDi(pista)?.onde ?? 1; // colline lontane: alte come sono lì attorno davvero
  const vero = pista.mappa && terrenoVero(pista);
  if (vero)
    // vicino alla pista la sua quota, oltre i 40 m sempre più quella del terreno vero, da 150 m solo quella
    Z.forEach((z, j) =>
      X.forEach((x, i) => {
        let somma = 0,
          pesi = 0,
          vicino = Infinity;
        for (const k of pista.attorno({ x, z })) {
          if (k % 4) continue;
          const d = (P[k].x - x) ** 2 + (P[k].z - z) ** 2,
            w = 1 / (d + 20) ** 2;
          somma += w * P[k].y;
          pesi += w;
          if (d < vicino) vicino = d;
        }
        const t = Math.min(1, Math.max(0, (Math.sqrt(vicino) - 40) / 110)),
          via = t * t * (3 - 2 * t);
        h[j * nx + i] = (via < 1 ? (somma / pesi) * (1 - via) : 0) + (via ? vero(x, z) * via : 0);
      })
    );
  else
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
        h[j * nx + i] = somma / pesi + mosse * via * (12 + 16 * onde);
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
  const livelli = modellaTerreno(pista, X, Z, h, quota); // monti e laghi dei luoghi veri
  // il terreno non passa mai sopra la pista e il suo prato: dove sale troppo si abbassa
  for (const p of P)
    for (const lato of [1, -1]) {
      const fin = largo(p, lato);
      for (let l = 0; ; l += 3) {
        const lat = lato * Math.min(l, fin);
        quota(p.x + p.sx * lat, p.z + p.sz * lat, p.y + alzata(p, lat) - MARGINE);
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
  // a Monaco fuori dalle barriere c'è la città: vicino pietra chiara, sui monti la macchia
  let tinte;
  if (stileDi(pista)?.pietra) {
    tinte = new Float32Array(h.length * 3);
    const vicino = new THREE.Color('#b3aa9a'),
      monte = new THREE.Color('#7f9468'),
      c = new THREE.Color();
    for (let k = 0; k < h.length; k++) {
      const x = pos[k * 3],
        z = pos[k * 3 + 2];
      let d = Infinity;
      for (let i = 0; i < n; i += 12) d = Math.min(d, (P[i].x - x) ** 2 + (P[i].z - z) ** 2);
      c.lerpColors(vicino, monte, Math.min(1, Math.max(0, Math.sqrt(d) - 260) / 260));
      tinte.set([c.r, c.g, c.b], k * 3);
    }
  }
  const colline = new THREE.BufferGeometry();
  if (tinte) colline.setAttribute('color', new THREE.BufferAttribute(tinte, 3));
  colline.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  colline.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  colline.setIndex(idx);
  colline.computeVertexNormals();
  const muri = [];
  const prati = [1, -1].map(lato => prato(pista, lato, largo, quota, muri));
  return {
    colline,
    quota,
    livelli,
    prati,
    muri: unisci([...muri, ...pista.ponti.map(q => ponte(pista, q, largo, quota))])
  };
}

const SPESSO = 1.1; // campata del ponte, dall'asfalto a sotto

// di quanto un punto della pista di sopra sta sopra la strada di sotto (vero = lì c'è la campata, non il terrapieno)
function sullaCampata(pista, p, larga = 0) {
  return pista.ponti.some(q => {
    const s = pista.punti[q.sotto];
    if (p.y - s.y < 3 || (p.x - s.x) ** 2 + (p.z - s.z) ** 2 > 3600) return false;
    // la strada di sotto lì è dritta: conta la distanza dal suo mezzo, anche ai due bordi del ponte
    return [1, 0, -1].some(l => {
      const x = p.x + p.sx * l * larga - s.x,
        z = p.z + p.sz * l * larga - s.z;
      return Math.abs(x * s.sx + z * s.sz) < s.mezza + Math.max(s.erbaSx, s.erbaDx) + OLTRE + 2;
    });
  });
}

// quadrilateri in cemento: ogni pezzo è [a, b, c, d], quattro punti in giro; si vedono da tutte e due le parti
function cemento(pezzi) {
  const pos = [],
    uv = [];
  for (const q of pezzi) {
    const lungo = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]);
    const alto = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]);
    const u = [
      [0, 0],
      [lungo / 4, 0],
      [lungo / 4, alto / 4],
      [0, alto / 4]
    ];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      pos.push(...q[k]);
      uv.push(...u[k]);
    }
  }
  return { pos, uv };
}

function unisci(pezzi) {
  const pos = [],
    uv = [];
  for (const p of pezzi) {
    for (const v of p.pos) pos.push(v);
    for (const v of p.uv) uv.push(v);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// il ponte: soletta, travi ai due lati, spalle dove finisce il terrapieno
function ponte(pista, { sopra }, largo, quota) {
  const P = pista.punti,
    n = P.length,
    su = i => {
      const p = P[(i + n) % n];
      return sullaCampata(pista, p, largo(p, 1));
    };
  let a = sopra,
    b = sopra;
  while (su(a - 1) && sopra - a < 40) a--;
  while (su(b + 1) && b - sopra < 40) b++;
  const punto = (i, lato, y) => {
    const p = P[(i + n) % n],
      l = lato * (largo(p, lato) + 0.05);
    return [p.x + p.sx * l, p.y + y, p.z + p.sz * l];
  };
  const pezzi = [];
  for (let i = a - 1; i <= b; i++) {
    pezzi.push([
      punto(i, 1, -SPESSO),
      punto(i + 1, 1, -SPESSO),
      punto(i + 1, -1, -SPESSO),
      punto(i, -1, -SPESSO)
    ]);
    for (const lato of [1, -1])
      pezzi.push([
        punto(i, lato, -SPESSO),
        punto(i + 1, lato, -SPESSO),
        punto(i + 1, lato, 0.02),
        punto(i, lato, 0.02)
      ]);
  }
  for (const i of [a - 1, b + 1]) {
    const [s, d] = [punto(i, 1, -SPESSO), punto(i, -1, -SPESSO)],
      giu = q => [q[0], Math.min(q[1], quota(q[0], q[2])) - 8, q[2]];
    pezzi.push([giu(s), giu(d), d, s]);
  }
  return cemento(pezzi);
}

// il prato di un lato: dal bordo dell'asfalto a oltre la barriera, poi la scarpata fin sotto il terreno
function prato(pista, lato, largo, quota, muri) {
  const P = pista.punti,
    n = P.length,
    citta = stileDi(pista)?.pietra, // in città sempre muro
    alti = [],
    pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= n; j++) {
    const p = P[j % n],
      fin = largo(p, lato),
      bordo = p.y + alzata(p, lato * p.mezza), // (nelle curve inclinate l'interno è più in basso)
      punto = (l, y) => {
        const x = p.x + p.sx * lato * l,
          z = p.z + p.sz * lato * l;
        pos.push(x, y ?? Math.min(bordo, quota(x, z)) - 0.8, z);
        uv.push(x / 20, -z / 20);
      };
    punto(Math.min(p.mezza - 0.1, fin), bordo - 0.02);
    // dietro i cordoli che scendono il prato scende con loro, poi in 2 m torna alla quota della strada
    const c = Math.min(fin, p.mezza + largoCordolo(p, lato));
    punto(c, bordo - 0.02 + Math.min(0, rialzo(p, lato * (c + 1e-4)).h));
    punto(Math.min(fin, c + 2), bordo - 0.02);
    punto(fin, bordo - 0.02);
    punto(fin, bordo - 0.02); // ripetuto: lo spigolo resta netto
    punto(fin + (p.stretto ? 0.05 : 0.6));
    if (!j) continue;
    // sul ponte niente scarpata; dove il salto è alto e lì accanto c'è un altro pezzo di pista, muro invece che erba
    const campata = [p, P[j - 1]].some(q => sullaCampata(pista, q, largo(q, lato))),
      k = 18 * j + 6,
      muro = pos[k + 7] - pos[k + 10] > 2 && (citta || accanto(pista, p, j % n));
    if (muro && !campata) alti.push([-9, 9, 6, -12].map(v => pos.slice(k + v, k + v + 3)));
    for (const a of campata || muro ? [0, 1, 2] : [0, 1, 2, 4]) {
      const b = 6 * j + a,
        c = b - 6;
      if (lato > 0) idx.push(c, b, c + 1, c + 1, b, b + 1);
      else idx.push(c, c + 1, b, c + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  muri.push(cemento(alti));
  return geo;
}

// c'è un altro pezzo di pista a meno di 60 m, tanto più in alto o in basso che un prato in pendenza non ci starebbe?
function accanto(pista, p, j) {
  const P = pista.punti,
    n = P.length;
  for (let k = 0; k < n; k += 3) {
    const q = P[k];
    if (Math.abs(q.x - p.x) > 60 || Math.abs(q.z - p.z) > 60 || Math.abs(q.y - p.y) < 3) continue;
    const via = Math.abs(k - j),
      dist = Math.hypot(q.x - p.x, q.z - p.z);
    if (Math.min(via, n - via) > 20 && dist < 60 && Math.abs(q.y - p.y) > 0.32 * dist) return true;
  }
  return false;
}

// quanto è largo il prato della pista: fino a poco oltre la barriera; sul rettilineo anche sotto tribune e box
export const largoPrato = conCase => (p, lato) => {
  const barriera = p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx) + (p.stretto ? 0.3 : OLTRE);
  if (!conCase || !p.rettilineo) return barriera;
  return Math.max(
    barriera,
    lato > 0 ? Math.min(34, p.mezza + p.liberoSx) : Math.min(43, p.mezza + p.liberoDx)
  );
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
