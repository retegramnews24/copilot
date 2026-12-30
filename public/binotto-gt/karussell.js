// Binotto GT, l'asfalto della Nordschleife (docs/binotto-gt.md, «Nürburgring: tre configurazioni»): le due curve
// inclinate con le lastre di cemento (il Karussell e il piccolo Karussell) e le scritte dei tifosi per terra.
// Le scritte sono inventate o del circolo: niente nomi di persone né marchi veri. Le lettere sono tratti di pennello,
// così sembrano fatte a mano e sono uguali su tutti i telefoni.
import * as THREE from 'three';
import { alzata } from './pista.js?v=1d5206eb67';
import { tela, caso } from './disegni.js?v=59702b44c3';

function geometria(pos, uv, idx, colori) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (colori) g.setAttribute('color', new THREE.Float32BufferAttribute(colori, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// l'asfalto è una striscia larga quanto la strada: dove la curva è inclinata si toglie e si rifà a pezzi, con lo spigolo
// tra asfalto, cemento e cunetta. Dove non c'è niente di inclinato la geometria torna com'era
export function asfaltoInclinato(pista, geo) {
  const P = pista.punti,
    n = P.length;
  if (!P.some(p => p.banca)) return geo;
  const pos = [...geo.attributes.position.array],
    uv = [...geo.attributes.uv.array],
    punto = [...geo.attributes.punto.array],
    idx = [];
  const colonne = p => {
    const { lato, da, a } = p.banca,
      m = p.mezza;
    // dritte: da sinistra a destra, come la striscia
    const c = [m, a, (a + da) / 2, da, da - 0.6, da / 2 - m / 2, -m];
    return lato > 0 ? c : c.map(v => -v).reverse();
  };
  const fila = i => {
    const p = P[i],
      primo = pos.length / 3,
      v = geo.attributes.uv.getY(2 * i);
    for (const l of colonne(p)) {
      pos.push(p.x + p.sx * l, p.y + alzata(p, l) + 0.02, p.z + p.sz * l);
      uv.push((p.mezza - l) / (2 * p.mezza), v);
      punto.push(l, i, p.mezza);
    }
    return primo;
  };
  let prima = null;
  for (let j = 0; j < n; j++) {
    if (!P[j].banca || !P[(j + 1) % n].banca || j === n - 1) {
      prima = null;
      for (let k = j * 6; k < j * 6 + 6; k++) idx.push(geo.index.getX(k));
      continue;
    }
    const a = prima ?? fila(j),
      b = fila(j + 1);
    for (let k = 0; k < 6; k++) idx.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
    prima = b;
  }
  geo.dispose();
  const nuova = geometria(pos, uv, idx);
  nuova.setAttribute('punto', new THREE.Float32BufferAttribute(punto, 3));
  return nuova;
}

// le lastre di cemento: di 4 m, una più chiara e una più scura, con le fughe e lo sporco delle gomme
const LASTRA = 4,
  LASTRE = 12;
function cemento(anis) {
  const t = tela(
    128,
    LASTRE * 128,
    (g, w, h) => {
      const r = caso(29),
        lungo = h / LASTRE;
      for (let k = 0; k < LASTRE; k++) {
        const c = 158 + Math.round(r() * 78);
        g.fillStyle = `rgb(${c},${c - 3},${c - 12})`;
        g.fillRect(0, k * lungo, w, lungo);
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() > 0.55 ? 'rgba(60,58,52,0.16)' : 'rgba(240,238,228,0.14)';
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 3);
      }
      // segni delle gomme lungo la curva
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(35,34,33,${0.03 + r() * 0.05})`;
        g.fillRect(w * (0.18 + r() * 0.6), 0, 3 + r() * 9, h);
      }
      // crepe riempite di bitume
      g.strokeStyle = 'rgba(70,67,62,0.6)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        let x = r() * w,
          y = r() * h;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) g.lineTo((x += (r() - 0.5) * 34), (y += 8 + r() * 16));
        g.stroke();
      }
      // fughe
      g.fillStyle = '#4b4945';
      for (let k = 0; k < LASTRE; k++) g.fillRect(0, k * lungo - 2, w, 5);
      g.fillRect(0, 0, 3, h);
      g.fillRect(w - 3, 0, 3, h);
    },
    true
  );
  t.anisotropy = anis;
  return t;
}

export function karussell(pista, anis = 4) {
  const P = pista.punti,
    n = P.length,
    pezzi = [];
  for (let i = 0; i < n; i++) {
    if (!P[i].banca?.lastre || P[(i - 1 + n) % n].banca?.lastre) continue;
    const pos = [],
      uv = [],
      idx = [];
    for (let j = i, k = 0; P[j % n].banca?.lastre; j++, k++) {
      const p = P[j % n],
        { lato, da, a, metri } = p.banca;
      // le stesse colonne e gli stessi triangoli dell'asfalto sotto, se no lui spunta dove la pendenza cambia
      const c = [a, (a + da) / 2, da];
      if (lato < 0) c.reverse();
      for (const l of c) {
        const lat = l * lato;
        pos.push(p.x + p.sx * lat, p.y + alzata(p, lat) + 0.03, p.z + p.sz * lat);
        uv.push((a - l) / (a - da), metri / (LASTRA * LASTRE));
      }
      const v = 3 * k;
      if (k) for (const w of [v - 3, v - 2]) idx.push(w, w + 1, w + 3, w + 1, w + 4, w + 3);
    }
    pezzi.push(geometria(pos, uv, idx));
  }
  if (!pezzi.length) return [];
  const m = new THREE.MeshLambertMaterial({
    map: cemento(anis),
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8
  });
  return pezzi.map(g => new THREE.Mesh(g, m));
}

// --- le scritte ---

// lettere a tratti: colonna 0-4 e riga 0-6 (dall'alto); lo spazio stacca il pennello
const L = {
  A: '06 20 46|14 34',
  B: '00 06 36 45 44 33 03|33 42 41 30 00',
  C: '41 30 10 01 05 16 36 45',
  D: '00 06 26 44 42 20 00',
  E: '40 00 06 46|03 33',
  F: '40 00 06|03 33',
  G: '41 30 10 01 05 16 36 45 43 23',
  H: '00 06|40 46|03 43',
  I: '20 26',
  J: '40 45 36 16 05',
  K: '00 06|40 03 46',
  L: '00 06 46',
  M: '06 00 23 40 46',
  N: '06 00 46 40',
  O: '10 01 05 16 36 45 41 30 10',
  P: '06 00 30 41 42 33 03',
  Q: '10 01 05 16 36 45 41 30 10|24 46',
  R: '06 00 30 41 42 33 03|23 46',
  S: '41 30 10 01 02 13 33 44 45 36 16 05',
  T: '00 40|20 26',
  U: '00 05 16 36 45 40',
  V: '00 26 40',
  W: '00 16 22 36 40',
  X: '00 46|40 06',
  Y: '00 23 40|23 26',
  Z: '00 40 06 46',
  0: '10 01 05 16 36 45 41 30 10',
  1: '02 20 26',
  2: '01 10 30 41 42 06 46',
  3: '00 40 22 33 44 45 36 16 05',
  4: '30 04 44|30 36',
  5: '40 00 03 33 44 45 36 16 05',
  6: '30 02 05 16 36 45 44 33 03',
  7: '00 40 16',
  8: '10 01 02 13 33 44 45 36 16 05 04 13|33 42 41 30 10',
  9: '43 13 02 01 10 30 41 43 16',
  '!': '20 24|26 26',
  '&': '46 02 01 10 21 04 05 16 26 44',
  '-': '13 33',
  '#': '10 06|40 36|02 42|04 44'
};
const PAROLE = (
  'BINOTTO|SBINNO|BIRZEBUGIA|FORZA BINOTTO|RUGGINE 89|ACQUEDOTTO!|BINOTTOLAND|KARUSSELL|GRUNE HOLLE|NORDSCHLEIFE|' +
  'EIFEL|VOLLGAS|GAS!|LOS LOS!|RING|HALLO|24H|KING|23|89|46|NL|DK|PL|IT|CZ|CIAO MAMMA|VAI!|FRENA!|TUTTO GAS|' +
  'SLOW|LOVE RING|TEAM GATTA|FAN CLUB|NBR|OLE!|2026|BRUM BRUM|PIZZA|GG'
).split('|');

function pennello(g, r, punti, grosso, trema) {
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = grosso;
  g.beginPath();
  punti.forEach(([x, y], i) => {
    const a = x + (r() - 0.5) * trema,
      b = y + (r() - 0.5) * trema;
    if (i) g.lineTo(a, b);
    else g.moveTo(a, b);
  });
  if (punti.length === 2 && punti[0].join() === punti[1].join()) g.lineTo(punti[0][0] + 0.1, punti[0][1]);
  g.stroke();
}
function parola(g, r, testo, x, y, w, h) {
  const passo = w / (testo.length - 0.2),
    lw = passo * 0.72;
  [...testo].forEach((c, k) => {
    const su = (r() - 0.5) * h * 0.06;
    for (const tratto of (L[c] || '').split('|').filter(Boolean))
      pennello(
        g,
        r,
        tratto.split(' ').map(q => [x + k * passo + (+q[0] / 4) * lw, y + su + (+q[1] / 6) * h]),
        Math.min(17, Math.max(9, lw * 0.24)),
        3
      );
  });
}
const cerchio = (x, y, r, da = 0, a = 6.4) =>
  Array.from({ length: 21 }, (_, i) => {
    const t = da + ((a - da) * i) / 20;
    return [x + Math.cos(t) * r, y + Math.sin(t) * r];
  });
// i disegni grandi, in un quadrato da 256: la sagoma della pista, il cuore, la faccina, lo stemma, il pollice, la gatta
const GRANDI = [
  (g, r, pista) => {
    const p = pista.punti.filter((_, i) => i % 60 === 0),
      xs = p.map(q => q.x),
      zs = p.map(q => q.z),
      x0 = Math.min(...xs),
      z0 = Math.min(...zs),
      k = 222 / Math.max(Math.max(...xs) - x0, Math.max(...zs) - z0);
    pennello(
      g,
      r,
      [...p, p[0]].map(q => [17 + (q.x - x0) * k, 17 + (q.z - z0) * k]),
      9,
      1
    );
  },
  (g, r) => {
    const c = Array.from({ length: 33 }, (_, i) => {
      const t = (i / 32) * 2 * Math.PI;
      return [
        128 + 6.8 * 16 * Math.sin(t) ** 3,
        118 - 6.8 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      ];
    });
    pennello(g, r, c, 11, 4);
  },
  (g, r) => {
    pennello(g, r, cerchio(128, 128, 108), 11, 4);
    for (const x of [90, 166])
      pennello(
        g,
        r,
        [
          [x, 88],
          [x, 112]
        ],
        15,
        2
      );
    pennello(g, r, cerchio(128, 130, 66, 0.3, 2.84), 11, 3);
  },
  (g, r) => {
    pennello(g, r, cerchio(128, 128, 112), 12, 2);
    pennello(g, r, cerchio(128, 128, 88), 6, 2);
    parola(g, r, 'B', 90, 76, 76, 104);
  },
  (g, r) => {
    pennello(
      g,
      r,
      [
        [60, 230],
        [60, 120],
        [96, 120],
        [128, 30],
        [156, 34],
        [150, 104],
        [226, 104]
      ],
      12,
      4
    );
    pennello(
      g,
      r,
      [
        [226, 104],
        [220, 224],
        [96, 224],
        [60, 230]
      ],
      12,
      4
    );
    for (const y of [136, 166, 196])
      pennello(
        g,
        r,
        [
          [164, y],
          [222, y]
        ],
        7,
        3
      );
  },
  (g, r) => {
    pennello(
      g,
      r,
      [
        [48, 110],
        [44, 22],
        [96, 62],
        [160, 62],
        [212, 22],
        [208, 110]
      ],
      11,
      4
    );
    pennello(g, r, cerchio(128, 130, 82, 0, 3.15), 11, 4);
    for (const x of [96, 160])
      pennello(
        g,
        r,
        [
          [x, 112],
          [x, 128]
        ],
        14,
        2
      );
    for (const v of [-1, 1])
      for (const d of [-12, 8])
        pennello(
          g,
          r,
          [
            [128 + v * 38, 160 + d / 2],
            [128 + v * 112, 160 + d * 2]
          ],
          5,
          3
        );
    pennello(
      g,
      r,
      [
        [116, 152],
        [140, 152],
        [128, 166],
        [116, 152]
      ],
      7,
      2
    );
  }
];
const LATO = 2048;
function atlante(pista, anis) {
  const t = tela(LATO, 1024, g => {
    const r = caso(17);
    g.strokeStyle = '#ffffff';
    // sopra le parole (caselle 256 × 128), sotto i disegni grandi (256 × 256) e la riga a scacchi
    PAROLE.forEach((p, i) => parola(g, r, p, (i % 8) * 256 + 14, Math.floor(i / 8) * 128 + 16, 226, 94));
    GRANDI.forEach((d, i) => {
      g.save();
      g.translate(i * 256, 640);
      d(g, r, pista);
      g.restore();
    });
    g.fillStyle = '#fff';
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 2; y++) if ((x + y) % 2) g.fillRect(8 + x * 32, 912 + y * 32, 32, 32);
    // vernice consumata dalle gomme e dall'asfalto ruvido
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 52000; i++) {
      g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`;
      g.fillRect(r() * LATO, r() * 1024, 1 + r() * 2.5, 1 + r() * 2.5);
    }
  });
  t.anisotropy = anis;
  return t;
}

const TINTE = [
  [0.93, 0.93, 0.9],
  [0.93, 0.93, 0.9],
  [0.93, 0.93, 0.9],
  [0.93, 0.93, 0.9],
  [0.93, 0.93, 0.9],
  [0.95, 0.78, 0.2],
  [0.93, 0.93, 0.9],
  [0.93, 0.42, 0.3],
  [0.6, 0.8, 0.95]
];

export function scritte(pista, anis = 4) {
  const P = pista.punti,
    n = P.length,
    r = caso(41),
    pos = [],
    uv = [],
    idx = [],
    colori = [];
  // punto della strada a `s` metri dal traguardo e a `parte` di mezza strada
  const sulla = (s, lat, alto) => {
    const q = (((s / pista.lunghezza) % 1) + 1) % 1,
      i = Math.floor(q * n),
      f = q * n - i,
      a = P[i % n],
      b = P[(i + 1) % n],
      v = p => [p.x + p.sx * lat, p.y + alzata(p, lat) + alto, p.z + p.sz * lat],
      A = v(a),
      B = v(b);
    return A.map((x, k) => x + (B[k] - x) * f);
  };
  // una scritta: casella dell'atlante [x, y, w, h], metri dal traguardo, di lato, larga e lunga. Chi arriva la legge
  const scrivi = ([cx, cy, cw, ch], s, lat, largo, lungo, storta, colore, forza) => {
    const C = Math.max(1, Math.ceil(largo / 1.2)),
      R = Math.max(1, Math.ceil(lungo / 1.2)),
      primo = pos.length / 3;
    for (let y = 0; y <= R; y++)
      for (let x = 0; x <= C; x++) {
        const a = (x / C - 0.5) * largo,
          b = (y / R - 0.5) * lungo;
        pos.push(
          ...sulla(
            s + b * Math.cos(storta) + a * Math.sin(storta),
            lat - a * Math.cos(storta) + b * Math.sin(storta),
            0.035
          )
        );
        uv.push((cx + (cw * x) / C) / LATO, 1 - (cy + ch * (1 - y / R)) / 1024);
        colori.push(...colore, forza);
        if (x && y) {
          const v = primo + y * (C + 1) + x;
          idx.push(v - C - 2, v - C - 1, v - 1, v - C - 1, v, v - 1);
        }
      }
  };
  const casellaParola = i => [(i % 8) * 256, Math.floor(i / 8) * 128, 256, 128],
    casellaGrande = i => [i * 256, 640, 256, 256];
  let giroParole = 0,
    giroGrandi = 0;
  for (const [da, a, l0, l1, fitto] of pista.scritte || []) {
    const lungo = ((((a - da) % 1) + 1) % 1) * pista.lunghezza,
      inizio = da * pista.lunghezza;
    // a file di traverso, come sulle foto: ogni 4-9 m una o due scritte, ogni quarta fila un disegno grande
    let fila = 0;
    for (let s = 2; s < lungo; s += (2.1 + r() * 1.7) / fitto, fila++) {
      const p = P[Math.floor((((inizio + s) / pista.lunghezza) % 1) * n)],
        x0 = l0 * p.mezza,
        x1 = l1 * p.mezza,
        spazio = x1 - x0,
        tinta = () => TINTE[Math.floor(r() * TINTE.length)],
        forza = () => 0.6 + r() * 0.38;
      if (fitto > 0.5 && fila % 5 === 1) {
        const d = Math.min(spazio, 3.4 + r() * 1.6);
        scrivi(
          casellaGrande(giroGrandi++ % GRANDI.length),
          inizio + s + 1,
          x0 + d / 2 + r() * (spazio - d),
          d,
          d * 1.15,
          0,
          tinta(),
          0.85
        );
        s += 3.2;
        continue;
      }
      if (fitto > 0.5 && fila % 14 === 8) {
        scrivi([8, 912, 1024, 64], inizio + s, (x0 + x1) / 2, spazio, 0.9, 0, TINTE[0], 0.8);
        continue;
      }
      const quante = fitto > 0.5 && spazio > 5 && r() > 0.3 ? 2 : 1;
      for (let k = 0; k < quante; k++) {
        const parte = spazio / quante,
          i = giroParole++ % PAROLE.length,
          w = Math.min(parte - 0.3, 1.3 + PAROLE[i].length * 0.36 + r() * 0.8);
        scrivi(
          casellaParola(i),
          inizio + s + r() * 1.2,
          x0 + parte * k + w / 2 + r() * (parte - w),
          w,
          1.3 + r() * 1.3,
          (r() - 0.5) * 0.2,
          tinta(),
          forza()
        );
      }
    }
  }
  const o = new THREE.Mesh(
    geometria(pos, uv, idx, colori),
    new THREE.MeshLambertMaterial({
      map: atlante(pista, anis),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -12
    })
  );
  o.name = 'scritte';
  return o;
}
