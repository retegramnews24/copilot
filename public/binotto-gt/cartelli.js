// Binotto GT, i cartelli a bordo pista (docs/binotto-gt.md): i numeri 200, 150, 100 e 50 prima delle frenate e i
// cartelloni del circolo all'esterno delle curve. Ognuno va nel primo posto dove chi guida lo vede davvero: niente palazzi,
// tribune, terreno o alberi in mezzo.
import * as THREE from 'three';
import { alzata } from './pista.js?v=b092770387';
import { scritta, tela } from './disegni.js?v=59702b44c3';

const OCCHIO = 1.2;

// i due segmenti si incrociano?
const incrocia = (ax, az, bx, bz, cx, cz, dx, dz) => {
  const lato = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  return (
    lato(ax, az, bx, bz, cx, cz) * lato(ax, az, bx, bz, dx, dz) < 0 &&
    lato(cx, cz, dx, dz, ax, az) * lato(cx, cz, dx, dz, bx, bz) < 0
  );
};

// i muri di palazzi e tribune, a segmenti
function ostacoli(L) {
  const o = [];
  for (const [, alto, ...q] of L?.ed || [])
    for (let i = 0; alto > 2 && i < q.length; i += 2) {
      const k = (i + 2) % q.length;
      o.push([q[i], q[i + 1], q[k], q[k + 1]]);
    }
  for (const [x, z, lunga, fonda, gradi] of L?.tr || []) {
    const a = (gradi * Math.PI) / 180,
      v = (l, d) => [
        x + (Math.cos(a) * l * lunga) / 2 + (Math.sin(a) * d * fonda) / 2,
        z - (Math.sin(a) * l * lunga) / 2 + (Math.cos(a) * d * fonda) / 2
      ],
      q = [v(-1, -1), v(1, -1), v(1, 1), v(-1, 1)];
    q.forEach((a, i) => o.push([...a, ...q[(i + 1) % 4]]));
  }
  return o;
}

// un albero in (x, z) starebbe davanti a un cartello?
export const davanti = (sguardi, x, z) =>
  sguardi.some(([ax, az, bx, bz]) => {
    const dx = bx - ax,
      dz = bz - az,
      t = Math.max(0, Math.min(1.05, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < 25;
  });

// mette i cartelli e restituisce le linee di vista [occhio, cartello], che gli alberi lasciano libere
export function cartelli(scena, pista, suolo, L) {
  const P = pista.punti,
    n = P.length,
    muri = ostacoli(L),
    sguardi = [];
  const largo = (p, lato) => p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx);
  // si vede tutto, da un lato all'altro, da ognuna di queste distanze (metri di strada prima)?
  const linee = (i, estremi, prima) =>
    prima.flatMap(m => {
      const o = P[(((i - Math.round(m / pista.passo)) % n) + n) % n];
      return estremi.map(([x, y, z]) => [o.x, o.z, x, z, o.y + OCCHIO, y]);
    });
  const libere = righe =>
    righe.every(([ax, az, bx, bz, ya, yb]) => {
      if (muri.some(m => incrocia(ax, az, bx, bz, ...m))) return false;
      for (let t = 0.3; t <= 1; t += 0.1)
        if (suolo(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t) return false;
      return true;
    });

  // finisce sulla strada (anche su un altro tratto della pista)?
  const suStrada = (x, z, d) => P.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < d * d);

  const pali = [],
    palo = (x, z, y0, y1) => pali.push([x, z, Math.min(y0, suolo(x, z)) - 0.5, y1]);

  // --- frenate: 3 m per 2,4, di fronte a chi arriva
  const pos = [],
    uv = [];
  for (const { i, lato } of pista.frenate)
    [200, 150, 100, 50].forEach((metri, k) => {
      const j = (((i - Math.round(metri / pista.passo)) % n) + n) % n,
        p = P[j];
      // un'altra curva stretta prima della frenata: il numero qui confonderebbe (il tornante di Monaco)
      let curva = false;
      for (let m = 0; m < metri - 20; m += pista.passo)
        curva ||= Math.abs(P[(j + Math.round(m / pista.passo)) % n].curva) > 1 / 40;
      if (curva) return;
      let scelto;
      // all'esterno della curva dietro la barriera; se non si vede davanti, poi dall'altra parte
      for (const [l, oltre] of p.galleria
        ? [[lato, -1.1]]
        : [
            [lato, 1.9],
            [lato, 0.4], // sopra il guardrail
            [-lato, 1.9],
            [-lato, 0.4],
            [lato, -0.8],
            [-lato, -0.8]
          ]) {
        const a = largo(p, l) + oltre,
          x = p.x + p.sx * l * a,
          z = p.z + p.sz * l * a,
          y = p.y + alzata(p, l * a) + (p.galleria ? 1.1 : 1.3),
          v = (t, su) => [x + p.sx * t - p.tx * 0.2, y + su, z + p.sz * t - p.tz * 0.2],
          righe = linee(j, [v(1.5, 0.3), v(-1.5, 0.3)], [60, 40, 25]),
          posto = { x, z, y, v, righe };
        scelto ||= posto;
        if (a - 1.5 > p.mezza + 1.4 && !suStrada(x, z, p.mezza + 1.7) && libere(righe)) {
          scelto = posto;
          break;
        }
      }
      const { x, z, y, v, righe } = scelto;
      sguardi.push(...righe);
      palo(x, z, y - 1.3, y + 2.4);
      const giro = [v(1.5, 0), v(-1.5, 0), v(-1.5, 2.4), v(1.5, 2.4)],
        q = [
          [0, 1 - (k + 1) / 4],
          [1, 1 - (k + 1) / 4],
          [1, 1 - k / 4],
          [0, 1 - k / 4]
        ];
      for (const t of [0, 1, 2, 0, 2, 3]) {
        pos.push(...giro[t]);
        uv.push(...q[t]);
      }
    });
  if (pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const numeri = tela(128, 512, c => {
      ['200', '150', '100', '50'].forEach((t, k) => {
        c.fillStyle = '#f6f6f2';
        c.fillRect(0, k * 128, 128, 128);
        c.strokeStyle = '#111';
        c.lineWidth = 6;
        c.strokeRect(5, k * 128 + 5, 118, 118);
        c.fillStyle = '#111';
        c.font = 'bold 74px Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(t, 64, k * 128 + 68, 112);
      });
    });
    const fronte = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: numeri }));
    fronte.name = 'frenate';
    scena.add(
      fronte,
      new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x6d7076, side: THREE.BackSide }))
    );
  }

  // --- cartelloni del circolo: 12 m per 3, uno ogni tanto, girati verso la strada
  const testi = [
    ['BINOTTOLAND', 'il circolo', '#14151a', '#f2c230'],
    ['BINOTTO GT', null, '#c8102e', '#ffffff'],
    ['CIRCOLO BINOTTO', 'dal 1998 in pista', '#f2f0ea', '#14151a'],
    ['GETTONI', 'alla cassa', '#1f5fbf', '#ffffff']
  ].map(t => scritta(...t));
  const quanti = Math.max(10, Math.round(pista.lunghezza / 800));
  let fatti = 0;
  for (let i = 0; i < n && fatti < quanti; i += 5) {
    const p = P[i];
    if (Math.abs(p.curva) < 1 / 90 || p.rettilineo || p.galleria) continue;
    const fuori = p.curva > 0 ? -1 : 1;
    // fuori dalla curva, dietro la barriera; se lì non si vede (o non c'è posto) alla prossima curva
    const lat = fuori * (largo(p, fuori) + 3),
      x = p.x + p.sx * lat,
      z = p.z + p.sz * lat,
      base = p.y + alzata(p, lat),
      v = (t, su) => [x + p.tx * t, base + su, z + p.tz * t],
      righe = linee(i, [v(-6, 2.7), v(6, 2.7), v(0, 2.7)], [60, 40]);
    // niente cartelloni piantati in una scarpata (a Interlagos sopra passa un altro tratto della pista)
    const scarpata = [-9, -6, 0, 6, 9].some(t =>
      [0, 3, 6].some(
        d => suolo(x + p.tx * t + p.sx * fuori * d, z + p.tz * t + p.sz * fuori * d) > base + 2.2
      )
    );
    // né davanti agli oggetti famosi (oggetti-posti.js)
    const copre = (L?.vuoti || []).some(q =>
      q.some((_, k) => k % 2 === 0 && Math.hypot(q[k] - x, q[k + 1] - z) < 22)
    );
    if (
      copre ||
      !libere(righe) ||
      scarpata ||
      [-6, 0, 6].some(t => suStrada(v(t, 0)[0], v(t, 0)[2], p.mezza + 1))
    )
      continue;
    const tavola = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshLambertMaterial({ map: testi[fatti % testi.length], side: THREE.DoubleSide })
    );
    tavola.name = 'cartellone';
    tavola.position.set(x, base + 3.7, z);
    tavola.lookAt(p.x, base + 3.7, p.z);
    scena.add(tavola);
    for (const t of [-4.5, 4.5]) palo(...[v(t, 0)].flatMap(q => [q[0], q[2]]), base, base + 3.7);
    sguardi.push(...righe);
    fatti++;
    i += 60;
  }

  const mazzo = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.2, 1, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x3a3d42 }),
      pali.length || 1
    ),
    m = new THREE.Matrix4();
  pali.forEach(([x, z, y0, y1], i) =>
    mazzo.setMatrixAt(i, m.makeScale(1, y1 - y0, 1).setPosition(x, (y0 + y1) / 2, z))
  );
  mazzo.count = pali.length;
  mazzo.frustumCulled = false;
  scena.add(mazzo);
  return sguardi;
}
