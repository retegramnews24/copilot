// Binotto GT, i luoghi veri attorno alle piste (docs/binotto-gt.md, «Luoghi veri»): edifici, tribune, acqua, boschi,
// ghiaia e ponti presi dalle mappe (luoghi.js) e, fatti qui a mano, i simboli di ogni circuito: il tunnel di Monaco, la
// sopraelevata di Monza, la ruota di Suzuka, il toro del Red Bull Ring… Solo da vedere: urti e guida non cambiano.
// Tutto finisce in poche geometrie unite, una per materiale, così il telefono fa pochi disegni.
import * as THREE from 'three';
import { largoCordolo, rialzo } from './cordoli.js?v=257d90bee3';
import { LARGHEZZA, alzata } from './pista.js?v=1d5206eb67';
import { FASCE, PORTALI } from './lemans-tinte.js?v=b6516e698e';
import { CAMION, CHIESA, LUOGHI_AUTODROMO, PIAZZALE, VIGNE } from './autodromo.js?v=1958518afd';
import { LUOGHI } from './luoghi.js?v=29e4a4cf07';
import { barche, mettiOggetti, sopraelevata } from './oggetti.js?v=45f72f9ce8';
import { faiPosto, R_MONZA, sitiDi } from './oggetti-posti.js?v=2d4fe5cb35';
import { tela, caso, scritta, pubblico } from './disegni.js?v=59702b44c3';

const M = LARGHEZZA / 2;
const pronti = new Map();
export function luoghiDi(pista) {
  const id = pista.id ?? '';
  if (!pronti.has(id)) {
    // Nürburgring intero e Nordschleife hanno gli stessi luoghi, girati ognuno come la sua pista
    const L = pista.mappa
      ? gira(LUOGHI[pista.mappa.luoghi], pista.mappa)
      : Object.hasOwn(LUOGHI, id)
        ? LUOGHI[id]
        : id === 'autodromo'
          ? LUOGHI_AUTODROMO
          : null;
    pronti.set(id, L && faiPosto(pista, L)); // via le case dove stanno gli oggetti famosi (oggetti.js)
  }
  return pronti.get(id);
}
// dalle coordinate della zona a quelle della pista (circuiti.js, definizioneLunga)
const sullaMappa = ({ x0, z0, ang }, x, z) => {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  return [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s];
};
function gira(L, mappa) {
  const gradi = (mappa.ang * 180) / Math.PI,
    linea = q => {
      const r = [];
      for (let i = 0; i < q.length; i += 2) r.push(...sullaMappa(mappa, q[i], q[i + 1]));
      return r;
    };
  return {
    ed: (L.ed || []).map(([tipo, alto, ...q]) => [tipo, alto, ...linea(q)]),
    tr: (L.tr || []).map(([x, z, lunga, fonda, g, ...r]) => [
      ...linea([x, z]),
      lunga,
      fonda,
      g + gradi,
      ...r
    ]),
    ac: (L.ac || []).map(g => g.map(linea)),
    bo: (L.bo || []).map(g => g.map(linea)),
    al: linea(L.al || []),
    po: (L.po || []).map(([x, z, g, ...r]) => [...linea([x, z]), g + gradi, ...r]),
    ot: (L.ot || []).map(linea)
  };
}

// com'è fatto ogni posto: tinte delle case, alberi (t: tondi, c: conifere, p: palme), monti attorno (alti metri; verso:
// solo da quella parte), onde: quanto sono mosse le colline lontane
const CASE = {
  bosco: ['#e8e4d8', '#d8d2c4', '#c9c2b4', '#f0ece2', '#b9b4ac'],
  citta: ['#d9d4cc', '#c4c8cc', '#e6e2da', '#b8bfc6', '#cfc6b8'],
  mare: ['#f3e3c3', '#f0cfa8', '#f6ead2', '#e9b99a', '#fbf4e4', '#e8d5b0'],
  mattoni: ['#c98a62', '#d9a27c', '#e2c7a4', '#cfd6d0', '#b8745a', '#e8d9b8', '#a9c0c9']
};
const STILE = {
  autodromo: { case: 'mattoni', alberi: 'tct', monti: 46, onde: 1.1 }, // colline di vigne e cipressi
  spa: { case: 'bosco', alberi: 'cct', monti: 45, onde: 1.4 },
  monza: { case: 'citta', alberi: 'ttt', monti: 0, onde: 0.1 },
  imola: { case: 'mattoni', alberi: 'ttc', monti: 30, onde: 0.9 },
  suzuka: { case: 'citta', alberi: 'ttc', monti: 20, onde: 0.5 },
  canada: { case: 'citta', alberi: 'ttt', monti: 0, onde: 0.05 },
  melbourne: { case: 'citta', alberi: 'tttp', monti: 0, onde: 0.05 },
  barcellona: { case: 'mare', alberi: 'tct', monti: 50, onde: 0.8 },
  silverstone: { case: 'bosco', alberi: 'ttt', monti: 0, onde: 0.25 },
  hockenheim: { case: 'citta', alberi: 'cct', monti: 0, onde: 0.1 },
  nurburgring: { case: 'bosco', alberi: 'cct', monti: 60, onde: 1.2 },
  // (il terreno attorno è quello vero, rilievo.js: niente monti aggiunti)
  'nurburgring-intero': { case: 'bosco', alberi: 'cct', monti: 0, onde: 0 },
  nordschleife: { case: 'bosco', alberi: 'cct', monti: 0, onde: 0 },
  lemans: { case: 'citta', alberi: 'ctt', monti: 0, onde: 0 },
  lusail: { case: 'mare', alberi: 'p', monti: 0, onde: 0.05, deserto: true },
  bahrain: { case: 'mare', alberi: 'p', monti: 0, onde: 0.05, deserto: true },
  brandshatch: { case: 'mattoni', alberi: 'ttt', monti: 0, onde: 0.8 }, // il bosco inglese attorno alla conca
  magnycours: { case: 'mare', alberi: 'ttc', monti: 0, onde: 0.6 }, // la campagna del Nivernese, coi campi e il golf
  misano: { case: 'mare', alberi: 'tct', monti: 25, onde: 0.4 }, // la pianura della Riviera, con le colline dell'entroterra
  paulricard: { case: 'mare', alberi: 'cct', monti: 40, onde: 0.7 }, // l'altopiano di pini, coi monti attorno
  austin: { case: 'citta', alberi: 'tt', monti: 0, onde: 0.3 },
  fuji: { case: 'citta', alberi: 'cct', monti: 0, onde: 0.6 },
  interlagos: { case: 'mattoni', alberi: 'ttp', monti: 10, onde: 0.6 },
  redbullring: { case: 'bosco', alberi: 'ccct', monti: 230, onde: 1.6 },
  monaco: { case: 'mare', alberi: 'ptp', monti: 260, onde: 0.6, verso: [0.01, -1], pietra: true }
};
export const stileDi = pista => (luoghiDi(pista) ? STILE[pista.id] : null);

const dentro = (q, x, z) => {
  let si = false;
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2)
    if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i])
      si = !si;
  return si;
};
// dentro il contorno e fuori dai buchi
const inPoligono = (gruppo, x, z) =>
  dentro(gruppo[0], x, z) && !gruppo.slice(1).some(buco => dentro(buco, x, z));

// prima di disegnare il terreno (rilievo.js): i monti attorno e i letti dei laghi. X e Z sono le righe della griglia,
// h le quote, quota(x, z) la quota lì. Rende i livelli dell'acqua, uno per specchio
export function modellaTerreno(pista, X, Z, h, quota) {
  const L = luoghiDi(pista),
    S = stileDi(pista);
  if (!L) return [];
  const P = pista.punti,
    nx = X.length;
  if (S.monti || pista.id === 'nurburgring')
    Z.forEach((z, j) =>
      X.forEach((x, i) => {
        let vicino = Infinity,
          q;
        for (let k = 0; k < P.length; k += 12) {
          const d = (P[k].x - x) ** 2 + (P[k].z - z) ** 2;
          if (d < vicino) ((vicino = d), (q = P[k]));
        }
        const via = Math.sqrt(vicino);
        let su = Math.min(1, Math.max(0, via - 130) / 800);
        if (S.verso) su *= Math.max(0, ((x - q.x) * S.verso[0] + (z - q.z) * S.verso[1]) / (via || 1));
        const cime = 0.62 + 0.25 * Math.sin(x / 170 + z / 310) + 0.2 * Math.cos(z / 140 - x / 400);
        h[j * nx + i] += S.monti * su * su * (3 - 2 * su) * cime;
        // la collina del castello di Nürburg
        if (pista.id === 'nurburgring')
          h[j * nx + i] += 75 * Math.exp(-((x + 1032) ** 2 + (z - 560) ** 2) / 45000);
      })
    );
  // il colle del paese, all'Autodromo Binotto
  if (pista.id === 'autodromo')
    Z.forEach((z, j) =>
      X.forEach((x, i) => {
        h[j * nx + i] += 24 * Math.exp(-((x - CHIESA.x - 10) ** 2 + (z - CHIESA.z) ** 2) / 9000);
      })
    );
  return (L.ac || []).map(gruppo => {
    const q = gruppo[0];
    let livello = Infinity;
    for (let i = 0; i < q.length; i += 2)
      if (P.some(p => (p.x - q[i]) ** 2 + (p.z - q[i + 1]) ** 2 < 160000))
        livello = Math.min(livello, quota(q[i], q[i + 1]) - 0.7);
    for (const p of P) {
      if (p.y - 1.4 >= livello) continue;
      for (let i = 0; i < q.length; i += 2)
        if ((p.x - q[i]) ** 2 + (p.z - q[i + 1]) ** 2 < 3600) {
          livello = p.y - 1.4;
          break;
        }
    }
    if (livello === Infinity) livello = Math.min(...P.map(p => p.y)) - 1.4;
    Z.forEach((z, j) =>
      X.forEach((x, i) => {
        if (inPoligono(gruppo, x, z)) h[j * nx + i] = Math.min(h[j * nx + i], livello - 2.5);
      })
    );
    return livello;
  });
}

// raccoglie facce di un materiale solo: posizioni, disegno e tinta
class Mucchio {
  pos = [];
  uv = [];
  col = [];
  tinta = new THREE.Color();
  faccia(punti, uv, colore = '#ffffff') {
    this.tinta.set(colore);
    for (const k of punti.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...punti[k]);
      this.uv.push(...(uv ? uv[k] : [0, 0]));
      this.col.push(this.tinta.r, this.tinta.g, this.tinta.b);
    }
  }
  // scatola girata di `gira` attorno alla verticale; y è il suo fondo
  scatola(x, y, z, largo, alto, fondo, gira = 0, colore, passo = 0) {
    const c = Math.cos(gira),
      s = Math.sin(gira),
      v = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c],
      a = largo / 2,
      d = fondo / 2,
      facce = [
        [v(-a, 0, d), v(a, 0, d), v(a, alto, d), v(-a, alto, d), largo],
        [v(a, 0, -d), v(-a, 0, -d), v(-a, alto, -d), v(a, alto, -d), largo],
        [v(a, 0, d), v(a, 0, -d), v(a, alto, -d), v(a, alto, d), fondo],
        [v(-a, 0, -d), v(-a, 0, d), v(-a, alto, d), v(-a, alto, -d), fondo]
      ];
    for (const [p, q, r, t, l] of facce)
      this.faccia([p, q, r, t], passo && riquadro(l / passo, alto / 3.3), colore);
    this.faccia([v(-a, alto, d), v(a, alto, d), v(a, alto, -d), v(-a, alto, -d)], null, colore);
    this.faccia([v(-a, 0, -d), v(a, 0, -d), v(a, 0, d), v(-a, 0, d)], null, colore);
  }
  // asta da un punto a un altro
  asta(a, b, grosso, colore) {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      dir = B.clone().sub(A).normalize(),
      u = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.y) > 0.95) u.set(1, 0, 0);
    const l = dir
        .clone()
        .cross(u)
        .setLength(grosso / 2),
      m = dir
        .clone()
        .cross(l)
        .setLength(grosso / 2),
      v = (p, i, j) => p.clone().addScaledVector(l, i).addScaledVector(m, j).toArray();
    for (const [i, j, k, n] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1]
    ])
      this.faccia([v(A, k, n), v(A, i, j), v(B, i, j), v(B, k, n)], null, colore);
  }
  // una geometria di three già fatta, spostata e tinta
  forma(geo, matrice, colore) {
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(matrice),
      q = g.attributes.position;
    this.tinta.set(colore);
    for (let i = 0; i < q.count; i++) {
      this.pos.push(q.getX(i), q.getY(i), q.getZ(i));
      this.uv.push(0, 0);
      this.col.push(this.tinta.r, this.tinta.g, this.tinta.b);
    }
    geo.dispose();
    g.dispose();
  }
  mesh(materiale) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, materiale);
  }
}
const riquadro = (u, v) => [
  [0, 0],
  [u, 0],
  [u, v],
  [0, v]
];
const posa = (x, y, z, gira = 0, k = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), gira),
    Array.isArray(k) ? new THREE.Vector3(...k) : new THREE.Vector3(k, k, k)
  );

// un riquadro del disegno: una finestra larga 4 m e alta un piano
const finestre = () =>
  tela(
    64,
    64,
    (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.10)';
      g.fillRect(0, h - 5, w, 5);
      g.fillStyle = '#46525f';
      g.fillRect(17, 14, 30, 34);
      g.fillStyle = '#7f95a8';
      g.fillRect(19, 16, 12, 30);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.fillRect(14, 48, 36, 3);
    },
    true
  );

// box: porta del garage sotto, vetrata e terrazza sopra (6 m di facciata, alta quanto l'edificio)
const facciataBox = () =>
  tela(
    64,
    128,
    (g, w, h) => {
      g.fillStyle = '#e4e7ea';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8102e';
      g.fillRect(0, 66, w, 7);
      g.fillStyle = '#2b3037';
      g.fillRect(7, 78, w - 14, 50);
      g.fillStyle = '#4b535e';
      for (let y = 82; y < h; y += 7) g.fillRect(7, y, w - 14, 2);
      for (const y of [12, 40]) {
        g.fillStyle = '#33485a';
        g.fillRect(0, y, w, 18);
        g.fillStyle = '#7f9db3';
        g.fillRect(2, y + 2, 27, 7);
        g.fillRect(34, y + 2, 27, 7);
      }
    },
    true
  );

export function aggiungiLuoghi(scena, pista, suolo, livelli) {
  const L = luoghiDi(pista);
  if (!L) return;
  const S = stileDi(pista),
    P = pista.punti,
    n = P.length,
    muri = new Mucchio(), // facciate con le finestre
    pieni = new Mucchio(), // tutto quello che è a tinta unita
    folla = new Mucchio(),
    garage = new Mucchio(), // facciate dei box
    luci = new Mucchio(), // a tinta piena, senza luce del sole: lampade e sotto dei tetti
    r = caso(17);
  const indiceA = s => ((Math.round(s / pista.passo) % n) + n) % n;
  const vicinoA = (x, z) => {
    let best = 0,
      d0 = Infinity;
    for (let i = 0; i < n; i++) {
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < d0) ((d0 = d), (best = i));
    }
    return best;
  };
  const largo = (p, lato) => p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx);
  const sullaPista = (x, z, oltre = 0) => {
    const i = vicinoA(x, z),
      p = P[i],
      lat = (x - p.x) * p.sx + (z - p.z) * p.sz;
    return Math.hypot(x - p.x, z - p.z) < largo(p, Math.sign(lat) || 1) + oltre;
  };
  // un punto accanto alla pista: metri dal traguardo, lato (1 sinistra) e metri oltre la barriera
  const accanto = (s, lato, oltre) => {
    const p = P[indiceA(s)],
      l = lato * (largo(p, lato) + oltre),
      x = p.x + p.sx * l,
      z = p.z + p.sz * l;
    return {
      x,
      z,
      y: Math.min(p.y + alzata(p, l), suolo(x, z)),
      p,
      gira: Math.atan2(-lato * p.sx, -lato * p.sz)
    };
  };
  const K = {
    L,
    livelli,
    S,
    P,
    n,
    pista,
    suolo,
    muri,
    pieni,
    folla,
    garage,
    luci,
    r,
    indiceA,
    vicinoA,
    largo,
    sullaPista,
    accanto,
    scena
  };

  acqua(K, livelli);
  edifici(K);
  for (const t of L.tr || []) tribuna(K, t);
  const libere = insegnaTribuna(K);
  for (const p of L.po || []) ponte(K, p);
  fughe(K);
  if (P.some(p => p.galleria)) galleria(K);
  for (const q of L.ot || []) ottovolante(K, q);
  SIMBOLI[pista.id]?.(K);
  mettiOggetti(K);

  const lamb = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  if (muri.pos.length) scena.add(muri.mesh(lamb({ map: finestre() })));
  if (pieni.pos.length) scena.add(pieni.mesh(lamb({ side: THREE.DoubleSide })));
  if (folla.pos.length) scena.add(folla.mesh(lamb({ map: pubblico() })));
  if (garage.pos.length) scena.add(garage.mesh(lamb({ map: facciataBox() })));
  if (luci.pos.length)
    scena.add(luci.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  return libere;
}

function acqua({ L, scena }, livelli) {
  const pos = [];
  (L.ac || []).forEach((gruppo, k) => {
    const anelli = gruppo.map(q => {
      const a = [];
      for (let i = 0; i < q.length; i += 2) a.push(new THREE.Vector2(q[i], q[i + 1]));
      return a;
    });
    // sponde: il contorno si allarga di qualche metro e finisce sotto il terreno, così non resta il vuoto
    const largo = anelli[0].map((p, i, a) => {
      const u = a[(i - 1 + a.length) % a.length],
        v = a[(i + 1) % a.length],
        d = new THREE.Vector2(v.y - u.y, u.x - v.x);
      return d.lengthSq() ? p.clone().addScaledVector(d.normalize(), 9) : p.clone();
    });
    const tutti = [largo, ...anelli.slice(1)].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(largo, anelli.slice(1))) {
      const [a, b, c] = f.map(i => tutti[i]);
      const su = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0;
      for (const p of su ? [a, b, c] : [a, c, b]) pos.push(p.x, livelli[k], p.y);
    }
  });
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const uv = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 40, pos[i + 2] / 40);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const onde = tela(
    128,
    128,
    (c, w, h) => {
      c.fillStyle = '#3f7fa6';
      c.fillRect(0, 0, w, h);
      const r = caso(31);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = r() > 0.45 ? 'rgba(200,228,240,0.16)' : 'rgba(18,56,84,0.16)';
        c.fillRect(r() * w, r() * h, 6 + r() * 16, 1.4);
      }
    },
    true
  );
  scena.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: onde })));
}

function edifici({ L, S, P, muri, pieni, suolo, r, sullaPista, garage, luci }) {
  const tinte = CASE[S.case];
  for (const [tipo, alto, ...q] of L.ed || []) {
    const k = q.length / 2,
      v = i => [q[2 * (i % k)], q[2 * (i % k) + 1]];
    let basso = Infinity,
      cima = -Infinity;
    for (let i = 0; i < k; i++) {
      const y = suolo(...v(i));
      basso = Math.min(basso, y);
      cima = Math.max(cima, y);
    }
    basso -= 0.6;
    cima += alto;
    if (tipo === 3) {
      // sopra il tunnel di Monaco: l'albergo comincia dal tetto della galleria
      const p = P.filter(p => p.galleria);
      basso = Math.min(...p.map(p => p.y)) + SOFFITTO + 0.4;
      cima = basso + Math.max(alto, 12);
      // la pancia dell'albergo e le colonne dove sporge
      const giro = Array.from({ length: k }, (_, i) => new THREE.Vector2(...v(i)));
      for (const f of THREE.ShapeUtils.triangulateShape(giro, []))
        luci.faccia(
          f.map(i => [giro[i].x, basso, giro[i].y]),
          null,
          '#8f8a7c'
        );
      for (let i = 0; i < k; i++) {
        const [ax, az] = v(i),
          [bx, bz] = v(i + 1),
          l = Math.hypot(bx - ax, bz - az);
        for (let t = 0; t < l; t += 9) {
          const x = ax + ((bx - ax) * t) / l,
            z = az + ((bz - az) * t) / l,
            y = suolo(x, z) - 3;
          if (!sullaPista(x, z, 1.6)) pieni.asta([x, y, z], [x, basso, z], 1.1, '#e6dcc4');
        }
      }
    }
    const colore =
      tipo === 1
        ? '#dfe3e8'
        : tipo === 2 && S.case === 'citta'
          ? ['#aebccb', '#c9d2da', '#98a9ba'][(r() * 3) | 0]
          : tinte[(r() * tinte.length) | 0];
    let area = 0;
    for (let i = 0; i < k; i++) {
      const [ax, az] = v(i),
        [bx, bz] = v(i + 1),
        l = Math.hypot(bx - ax, bz - az);
      area += ax * bz - bx * az;
      // il disegno parte dall'alto: finestre intere sotto il tetto
      const u = Math.max(1, Math.round(l / 4)),
        w = (cima - basso) / 3.3;
      if (tipo === 1) {
        const b = Math.max(1, Math.round(l / 6));
        garage.faccia(
          [
            [bx, basso, bz],
            [ax, basso, az],
            [ax, cima, az],
            [bx, cima, bz]
          ],
          riquadro(b, 1)
        );
        continue;
      }
      muri.faccia(
        [
          [bx, basso, bz],
          [ax, basso, az],
          [ax, cima, az],
          [bx, cima, bz]
        ],
        [
          [0, -w],
          [u, -w],
          [u, 0],
          [0, 0]
        ],
        colore
      );
    }
    area = Math.abs(area) / 2;
    const tegole =
      S.case === 'mare' || S.case === 'mattoni'
        ? ['#b5654a', '#a85a40', '#c27a5a']
        : ['#7a4b3c', '#5f6066', '#6d5046'];
    // le case con quattro angoli hanno il tetto a due falde, gli altri edifici piatto
    if (k === 4 && area < 420 && tipo === 0 && alto < 11) {
      const lungo = (a, b) => Math.hypot(v(b)[0] - v(a)[0], v(b)[1] - v(a)[1]),
        i0 = lungo(0, 1) < lungo(1, 2) ? 0 : 1,
        c = Math.min(lungo(i0, i0 + 1) * 0.32, 4),
        m = (a, b) => [(v(a)[0] + v(b)[0]) / 2, cima + c, (v(a)[1] + v(b)[1]) / 2],
        a = m(i0, i0 + 1),
        b = m(i0 + 2, i0 + 3),
        y = i => [v(i)[0], cima, v(i)[1]],
        t = tegole[(r() * 3) | 0];
      pieni.faccia([y(i0 + 1), y(i0 + 2), b, a], null, t);
      pieni.faccia([y(i0 + 3), y(i0), a, b], null, t);
      pieni.faccia([y(i0), y(i0 + 1), a], null, colore);
      pieni.faccia([y(i0 + 2), y(i0 + 3), b], null, colore);
    } else {
      const giro = Array.from({ length: k }, (_, i) => new THREE.Vector2(...v(i)));
      const t = tipo === 1 ? '#f4f6f8' : S.case === 'mare' ? '#d8c3a5' : '#8f949b';
      for (const f of THREE.ShapeUtils.triangulateShape(giro, []))
        pieni.faccia(f.map(i => [giro[i].x, cima, giro[i].y]).reverse(), null, t);
    }
  }
}

// altezza del terreno di una tribuna, della prima fila e dell'ultima
function quoteTribuna({ suolo, P, vicinoA }, [x, z, , , , alta]) {
  const base = Math.max(suolo(x, z), Math.min(P[vicinoA(x, z)].y, suolo(x, z) + 3));
  return { davanti: base + 1.4, dietro: base + Math.max(5, alta) };
}
// gradinate rivolte alla pista, col pubblico; quelle grandi hanno il tetto
function tribuna(K, t) {
  const { folla, pieni, luci, suolo } = K,
    [x, z, lunga, fonda, gradi, , tetto] = t;
  const a = (gradi * Math.PI) / 180,
    vx = Math.sin(a),
    vz = Math.cos(a),
    ux = vz,
    uz = -vx;
  const v = (l, f, y) => [x + ux * l + vx * f, y, z + uz * l + vz * f];
  const { davanti, dietro } = quoteTribuna(K, t),
    sotto = Math.min(suolo(x, z), suolo(...[0, 2].map(i => v(0, -fonda / 2, 0)[i]))) - 4,
    m = lunga / 2,
    f = fonda / 2,
    salita = Math.hypot(fonda, dietro - davanti);
  folla.faccia(
    [v(-m, f, davanti), v(m, f, davanti), v(m, -f, dietro), v(-m, -f, dietro)],
    [
      [0, 0],
      [0, lunga / 32],
      [salita / 7.2, lunga / 32],
      [salita / 7.2, 0]
    ]
  );
  const g = '#8a9098';
  pieni.faccia([v(-m, f, sotto), v(m, f, sotto), v(m, f, davanti), v(-m, f, davanti)], null, '#b9bec4');
  pieni.faccia([v(m, -f, sotto), v(-m, -f, sotto), v(-m, -f, dietro), v(m, -f, dietro)], null, g);
  for (const l of [-m, m])
    pieni.faccia([v(l, f, sotto), v(l, f, davanti), v(l, -f, dietro), v(l, -f, sotto)], null, g);
  if (!tetto) return;
  const su = dietro + 3.6;
  luci.faccia(
    [v(-m, f * 0.7, su + 0.9), v(m, f * 0.7, su + 0.9), v(m, -f - 1, su - 0.1), v(-m, -f - 1, su - 0.1)],
    null,
    '#83898f'
  );
  pieni.faccia(
    [v(-m, f * 0.7, su + 1), v(m, f * 0.7, su + 1), v(m, -f - 1, su), v(-m, -f - 1, su)],
    null,
    '#eceff2'
  );
  for (let l = -m + 1; l <= m; l += Math.max(8, (lunga - 2) / Math.max(1, Math.round(lunga / 20))))
    pieni.asta(v(l, -f - 0.6, sotto), v(l, -f - 0.6, su), 0.5, '#6f757c');
}

// la tribuna centrale: la più vicina al traguardo tra quelle rivolte al rettilineo, entro 100 m. Monaco e la Nordschleife non
// ce l'hanno; a Fuji e in Bahrain è fatta in Blender, col nome sulle targhe (oggetti-posti.js)
export function tribunaCentrale(pista) {
  if (sitiDi(pista).some(s => s.targhe)) return null;
  const p = pista.punti[0];
  let scelta = null,
    meglio = [100, 0];
  for (const t of luoghiDi(pista)?.tr || []) {
    const [x, z, lunga, , gradi] = t,
      a = (gradi * Math.PI) / 180,
      d = Math.abs((x - p.x) * p.tx + (z - p.z) * p.tz),
      lat = (x - p.x) * p.sx + (z - p.z) * p.sz,
      guarda = -Math.sign(lat) * (Math.sin(a) * p.sx + Math.cos(a) * p.sz),
      manca = Math.max(0, d - lunga / 2);
    if (Math.abs(lat) > 70 || guarda < 0.95) continue;
    if (manca < meglio[0] || (manca === meglio[0] && d < meglio[1])) ((scelta = t), (meglio = [manca, d]));
  }
  return scelta;
}
// il nome del circuito sulla tribuna centrale: sul bordo del tetto o, dove non c'è, in cima alle gradinate; nel punto più
// vicino al traguardo. Restituisce le linee di vista [strada, cartello] che gli alberi lasciano libere
function insegnaTribuna({ pista, pieni, scena, suolo, P, vicinoA }) {
  const t = tribunaCentrale(pista);
  if (!t) return [];
  const [x, z, lunga, fonda, gradi, , tetto] = t,
    a = (gradi * Math.PI) / 180,
    vx = Math.sin(a),
    vz = Math.cos(a),
    largo = Math.min(40, lunga - 2),
    alto = Math.max(1.8, largo * 0.065),
    fine = (lunga - largo) / 2,
    l = Math.max(-fine, Math.min(fine, (P[0].x - x) * vz - (P[0].z - z) * vx)),
    { dietro } = quoteTribuna({ suolo, P, vicinoA }, t),
    f = tetto ? fonda * 0.35 + 0.15 : -fonda / 2 + 0.15,
    y = tetto ? dietro + 4 : dietro + 0.4 + alto / 2,
    v = (l, f, y) => [x + vz * l + vx * f, y, z - vx * l + vz * f];
  const cartello = new THREE.Mesh(
    new THREE.PlaneGeometry(largo, alto),
    new THREE.MeshBasicMaterial({
      map: scritta(
        pista.nome.toUpperCase(),
        null,
        '#14151a',
        '#f2c230',
        Math.min(1024, Math.round((64 * largo) / alto)),
        64
      )
    })
  );
  cartello.name = 'nome-tribuna';
  cartello.position.set(...v(l, f, y));
  cartello.rotation.y = a;
  scena.add(cartello);
  // il retro, e i paletti dove non c'è il tetto
  const m = largo / 2,
    q = f - 0.06;
  pieni.faccia(
    [
      v(l - m, q, y - alto / 2),
      v(l + m, q, y - alto / 2),
      v(l + m, q, y + alto / 2),
      v(l - m, q, y + alto / 2)
    ],
    null,
    '#2a2d33'
  );
  if (!tetto)
    for (const k of [-m + 1, 0, m - 1])
      pieni.asta(v(l + k, q - 0.1, dietro - 1), v(l + k, q - 0.1, y), 0.3, '#2a2d33');
  const qui = vicinoA(x + vz * l, z - vx * l);
  return [60, 40, 25, 0].flatMap(prima => {
    const o = P[(qui - Math.round(prima / pista.passo) + P.length) % P.length];
    return [1 - m, 0, m - 1].map(k => {
      const [cx, , cz] = v(l + k, f, y);
      return [o.x, o.z, cx, cz];
    });
  });
}

// una passerella appena prima della linea (Silverstone) coprirebbe il portale: fa lei da portale
const VICINO = 40;
export const ponteTraguardo = pista =>
  (luoghiDi(pista)?.po || []).some(([x, z]) => {
    const p = pista.punti[0],
      d = (x - p.x) * p.tx + (z - p.z) * p.tz;
    return d > -VICINO && d < 0 && Math.abs((x - p.x) * p.sx + (z - p.z) * p.sz) < 15;
  });
// ponti che passano sopra la pista: passerelle (0), strade (1), coperti (2)
function ponte(K, [x, z, gradi, largo, tipo]) {
  const { pieni, luci, scena, P, suolo, vicinoA, sullaPista } = K;
  const a = (gradi * Math.PI) / 180,
    dx = Math.sin(a),
    dz = Math.cos(a),
    fx = dz,
    fz = -dx,
    p = P[vicinoA(x, z)],
    sotto = p.y + 6.2,
    v = (t, l, y) => [x + dx * t + fx * l, y, z + dz * t + fz * l];
  // da una barriera all'altra, più un po'
  const fine = verso => {
    let t = 8;
    while (t < 70 && sullaPista(x + dx * t * verso, z + dz * t * verso, tipo === 1 ? 4 : 2)) t++;
    return t * verso;
  };
  const da = fine(-1),
    a2 = fine(1),
    m = largo / 2,
    spesso = tipo === 0 ? 0.7 : 1.2,
    colore = tipo === 0 ? '#c9ced4' : '#a9aaa5';
  const tratto = (t0, y0, t1, y1) => {
    pieni.faccia([v(t0, -m, y0), v(t0, m, y0), v(t1, m, y1), v(t1, -m, y1)], null, '#6a6d70');
    luci.faccia(
      [v(t0, m, y0 - spesso), v(t0, -m, y0 - spesso), v(t1, -m, y1 - spesso), v(t1, m, y1 - spesso)],
      null,
      '#6f726f'
    );
    for (const l of [-m, m])
      pieni.faccia(
        [v(t0, l, y0 - spesso), v(t1, l, y1 - spesso), v(t1, l, y1 + 1.1), v(t0, l, y0 + 1.1)],
        null,
        colore
      );
  };
  const su = sotto + spesso;
  tratto(da, su, a2, su);
  if (tipo === 2) {
    for (const l of [-m, m])
      pieni.faccia([v(da, l, su), v(a2, l, su), v(a2, l, su + 3.4), v(da, l, su + 3.4)], null, '#dfe5ea');
    pieni.faccia(
      [v(da, -m, su + 3.4), v(da, m, su + 3.4), v(a2, m, su + 3.4), v(a2, -m, su + 3.4)],
      null,
      '#f3f5f7'
    );
  }
  for (const t of [da, a2]) {
    const verso = Math.sign(t),
      giu = suolo(x + dx * t, z + dz * t) - 1;
    if (tipo !== 1) {
      // torre delle scale; se dietro c'è subito un altro pezzo di pista solo una colonna
      if (sullaPista(x + dx * (t + verso * 3), z + dz * (t + verso * 3), 1)) {
        pieni.asta(v(t, 0, giu), v(t, 0, su), 0.7, '#b4bac1');
        continue;
      }
      pieni.scatola(...v(t + verso * 1.5, 0, giu), Math.max(3, largo), su + 1.1 - giu, 3, a, '#b4bac1');
      continue;
    }
    pieni.scatola(...v(t, 0, giu), largo, sotto - giu, 1.6, a, '#9a9b96');
    // rampa della strada, finché non trova il terreno o un altro pezzo di pista
    for (let d = 0; d < 90; d += 10) {
      const t0 = t + verso * d,
        t1 = t0 + verso * 10,
        y0 = su - d * 0.09,
        y1 = y0 - 0.9;
      const [ex, , ez] = v(t1, 0, 0);
      if (sullaPista(ex, ez, m + 2) || y0 < suolo(ex, ez) - 1.5) break;
      tratto(t0, y0, t1, y1);
      const g = suolo(ex, ez) - 1;
      if (y1 - spesso > g) pieni.scatola(...v(t1, 0, g), largo * 0.6, y1 - spesso - g, 1.2, a, '#9a9b96');
    }
  }
  // striscione del circolo sui due fianchi
  const lungo = Math.min(28, (a2 - da) * 0.7),
    alto = tipo === 0 ? 1.5 : 1.7,
    tex = scritta(
      ponteTraguardo(K.pista) && vicinoA(x, z) > K.n - VICINO / K.pista.passo
        ? K.pista.nome.toUpperCase() + ' · TRAGUARDO'
        : 'BINOTTO GT',
      null,
      tipo === 0 ? '#c8102e' : '#14151a',
      tipo === 0 ? '#ffffff' : '#f2c230',
      1024,
      64
    );
  for (const l of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(lungo, alto), new THREE.MeshBasicMaterial({ map: tex }));
    const [cx, cy, cz] = v((da + a2) / 2, l * (m + 0.08), sotto + 0.2 + alto / 2);
    c.position.set(cx, cy, cz);
    c.rotation.y = Math.atan2(l * fx, l * fz);
    if (
      l * (fx * p.tx + fz * p.tz) < 0 &&
      ponteTraguardo(K.pista) &&
      vicinoA(x, z) > K.n - VICINO / K.pista.passo
    )
      c.name = 'portale';
    scena.add(c);
  }
}

// vie di fuga: asfalto (anche dipinto) e ghiaia stesi sul prato, negli stessi punti in cui li sentono le gomme (pista.js)
const TINTE_FUGA = {
  6: '#6b6d70',
  1: '#8b8d8f',
  3: '#b9564c',
  4: '#4f7fae',
  5: '#5f9378',
  7: '#c47a35',
  8: '#46415f'
};
function fughe({ P, n, scena, largo }) {
  const pezzi = { asfalto: { pos: [], uv: [], col: [] }, ghiaia: { pos: [], uv: [], col: [] } },
    c = new THREE.Color();
  const quadro = (giro, lato, dove, tinta) => {
    const G = pezzi[dove];
    c.set(tinta);
    for (const t of lato > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      G.pos.push(...giro[t]);
      G.uv.push(giro[t][0] / 6, giro[t][2] / 6);
      G.col.push(c.r, c.g, c.b);
    }
  };
  for (let i = 0; i < n; i++)
    for (const lato of [1, -1])
      for (const [tipo, da, fino, numero] of P[i].fasce[lato]) {
        if (numero === 'foto') continue; // le disegna fuori-3d.js
        const p = P[i],
          q = P[(i + 1) % n],
          dopo = q.fasce[lato].find(f => f[3] === numero);
        if (!dopo) continue;
        const v = (o, l, su = 0.012) => {
          const m = Math.min(o.mezza + Math.max(l, largoCordolo(o, lato)), largo(o, lato)),
            giu = Math.min(0, rialzo(o, lato * (m + 1e-4)).h); // dietro i cordoli che scendono
          return [o.x + o.sx * lato * m, o.y + giu + su, o.z + o.sz * lato * m];
        };
        // dove il terreno dietro il cordolo è tornato alla quota della strada
        const piano = (o, a, b) => Math.max(a, Math.min(b, largoCordolo(o, lato) + 2));
        if (tipo === 6) {
          // la corsia dei box ha le righe bianche ai lati e sta sopra alle altre fasce
          for (const [a0, a1, b0, b1] of [
            [da, da + 0.2, dopo[1], dopo[1] + 0.2],
            [fino - 0.2, fino, dopo[2] - 0.2, dopo[2]]
          ])
            quadro(
              [v(p, a0, 0.03), v(q, b0, 0.03), v(q, b1, 0.03), v(p, a1, 0.03)],
              lato,
              'asfalto',
              '#ffffff'
            );
          quadro(
            [v(p, da, 0.02), v(q, dopo[1], 0.02), v(q, dopo[2], 0.02), v(p, fino, 0.02)],
            lato,
            'asfalto',
            TINTE_FUGA[6]
          );
          continue;
        }
        const mp = piano(p, da, fino),
          mq = piano(q, dopo[1], dopo[2]),
          doppio = largoCordolo(p, lato) || largoCordolo(q, lato);
        for (const [a, b, c, d] of doppio
          ? [
              [da, dopo[1], mq, mp],
              [mp, mq, dopo[2], fino]
            ]
          : [[da, dopo[1], dopo[2], fino]])
          quadro(
            [v(p, a), v(q, b), v(q, c), v(p, d)],
            lato,
            tipo === 2 ? 'ghiaia' : 'asfalto',
            TINTE_FUGA[tipo] || '#ffffff'
          );
      }
  const grana = (base, scuro, chiaro, semi) =>
    tela(
      128,
      128,
      (g, w, h) => {
        g.fillStyle = base;
        g.fillRect(0, 0, w, h);
        const r = caso(semi);
        for (let i = 0; i < 2600; i++) {
          g.fillStyle = r() > 0.5 ? scuro : chiaro;
          g.fillRect(r() * w, r() * h, 1.6, 1.6);
        }
      },
      true
    );
  const disegni = {
    asfalto: () => grana('#dddddd', 'rgba(90,90,90,0.3)', 'rgba(255,255,255,0.3)', 43),
    ghiaia: () => grana('#c9b48c', 'rgba(120,98,62,0.35)', 'rgba(244,232,204,0.4)', 41)
  };
  for (const [nome, { pos, uv, col }] of Object.entries(pezzi)) {
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const steso = new THREE.Mesh(
      g,
      new THREE.MeshLambertMaterial({
        map: disegni[nome](),
        vertexColors: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2
      })
    );
    if (nome === 'asfalto') steso.userData.fuga = { foto: false }; // asfalto.js
    scena.add(steso);
  }
}

const SOFFITTO = 6.4;
// il tunnel: parete piena verso la montagna, pilastri e mare dall'altra, soffitto con le file di luci
function galleria({ P, n, pieni, luci, largo, scena }) {
  const ombra = [];
  for (let i = 0; i < n; i++) {
    const p = P[i],
      q = P[(i + 1) % n];
    if (!p.galleria) continue;
    const v = (p, lat, y) => [p.x + p.sx * lat, p.y + y, p.z + p.sz * lat],
      A = p => largo(p, 1) + 0.4,
      B = p => -largo(p, -1) - 0.4;
    if (q.galleria) {
      // montagna (destra), parete chiara con la fascia
      for (const [y0, y1, c] of [
        [-0.5, 1.1, '#3a4048'],
        [1.1, 3.6, '#c9c4b4'],
        [3.6, SOFFITTO, '#8d8a80']
      ])
        pieni.faccia([v(p, B(p), y0), v(q, B(q), y0), v(q, B(q), y1), v(p, B(p), y1)], null, c);
      // mare (sinistra): parapetto e trave, in mezzo si vede fuori
      pieni.faccia([v(p, A(p), -1), v(q, A(q), -1), v(q, A(q), 1.2), v(p, A(p), 1.2)], null, '#9b988e');
      pieni.faccia(
        [v(p, A(p), 4.6), v(q, A(q), 4.6), v(q, A(q), SOFFITTO), v(p, A(p), SOFFITTO)],
        null,
        '#8d8a80'
      );
      // soffitto e tetto
      luci.faccia(
        [v(p, A(p), SOFFITTO), v(q, A(q), SOFFITTO), v(q, B(q), SOFFITTO), v(p, B(p), SOFFITTO)],
        null,
        '#55534d'
      );
      pieni.faccia(
        [
          v(p, A(p) + 1, SOFFITTO + 0.9),
          v(p, B(p) - 1, SOFFITTO + 0.9),
          v(q, B(q) - 1, SOFFITTO + 0.9),
          v(q, A(q) + 1, SOFFITTO + 0.9)
        ],
        null,
        '#b9b4a6'
      );
      for (const [l, y0, y1] of [
        [p => A(p) + 1, SOFFITTO, SOFFITTO + 1.9],
        [p => B(p) - 1, -1, SOFFITTO + 1.9]
      ])
        pieni.faccia([v(p, l(p), y0), v(q, l(q), y0), v(q, l(q), y1), v(p, l(p), y1)], null, '#d9cfb8');
      ombra.push([v(p, M, 0.05), v(q, M, 0.05), v(q, -M, 0.05), v(p, -M, 0.05)]);
      if (i % 4 < 2)
        for (const l of [-3.4, 3.4])
          luci.faccia(
            [
              v(p, l + 0.35, SOFFITTO - 0.06),
              v(q, l + 0.35, SOFFITTO - 0.06),
              v(q, l - 0.35, SOFFITTO - 0.06),
              v(p, l - 0.35, SOFFITTO - 0.06)
            ].reverse(),
            null,
            '#ffe9b8'
          );
    }
    if (i % 4 === 0) {
      const [x, y, z] = v(p, A(p), 1);
      pieni.scatola(x, y, z, 0.8, SOFFITTO - 1, 0.8, Math.atan2(p.tx, p.tz), '#a8a498');
    }
    // i due imbocchi: cornice in cemento
    if (!P[(i - 1 + n) % n].galleria || !q.galleria) {
      for (const [l0, l1, y0, y1] of [
        [A(p) + 5, B(p) - 5, SOFFITTO, SOFFITTO + 2.6],
        [A(p) + 5, A(p), -1, SOFFITTO],
        [B(p), B(p) - 5, -1, SOFFITTO]
      ])
        pieni.faccia([v(p, l0, y0), v(p, l1, y0), v(p, l1, y1), v(p, l0, y1)], null, '#cfc6b0');
      const tinta = new Array(9).fill(0);
      tinta.forEach((_, k) => {
        const l = M - (k + 0.5) * (LARGHEZZA / 9);
        const f = P[(i - 1 + n) % n].galleria ? 0.06 : -0.06,
          w = p => [p[0] + P[i].tx * f, p[1], p[2] + P[i].tz * f];
        luci.faccia(
          [
            v(p, l + 0.5, SOFFITTO + 0.4),
            v(p, l - 0.5, SOFFITTO + 0.4),
            v(p, l - 0.5, SOFFITTO + 0.7),
            v(p, l + 0.5, SOFFITTO + 0.7)
          ].map(w),
          null,
          '#ffd36b'
        );
      });
    }
  }
  // dentro è più buio: un velo scuro sull'asfalto
  const g = new THREE.BufferGeometry().setFromPoints(
    ombra.flatMap(q => [0, 1, 2, 0, 2, 3].map(k => new THREE.Vector3(...q[k])))
  );
  scena.add(
    new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        color: 0x05070a,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8
      })
    )
  );
}

function ottovolante({ pieni, suolo, sullaPista, pista }, q) {
  const punti = [];
  for (let i = 0; i + 3 < q.length; i += 2) {
    const l = Math.hypot(q[i + 2] - q[i], q[i + 3] - q[i + 1]),
      k = Math.max(1, Math.round(l / 7));
    for (let j = 0; j < k; j++)
      punti.push([q[i] + ((q[i + 2] - q[i]) * j) / k, q[i + 1] + ((q[i + 3] - q[i + 1]) * j) / k]);
  }
  const colore = pista.id === 'suzuka' ? '#d8432f' : '#2f8f4a';
  const p3 = punti.map(([x, z], i) => [
    x,
    suolo(x, z) + 9 + 5 * Math.sin(i / 3.1) + 2 * Math.sin(i / 1.3),
    z
  ]);
  for (let i = 1; i < p3.length; i++) {
    if (sullaPista(p3[i][0], p3[i][2], 2)) continue;
    pieni.asta(p3[i - 1], p3[i], 0.7, colore);
    if (i % 2) pieni.asta([p3[i][0], suolo(p3[i][0], p3[i][2]) - 1, p3[i][2]], p3[i], 0.35, '#e9ecef');
  }
}

// sagome lontane della città, in fondo nella foschia: x, z è la direzione vera del centro
function orizzonte({ scena, pista, r }, x, z, quanti, alto) {
  const R = pista.riquadro,
    cx = (R.x0 + R.x1) / 2,
    cz = (R.z0 + R.z1) / 2,
    a0 = Math.atan2(x - cx, z - cz),
    via = Math.min(1350, Math.max(R.x1 - R.x0, R.z1 - R.z0) / 2 + 700),
    m = new Mucchio();
  for (let i = 0; i < quanti; i++) {
    const t = (r() + r() + r()) / 3 - 0.5,
      a = a0 + t * 1.1,
      d = via + r() * 60,
      h = alto * (0.25 + 0.75 * r() * (1 - Math.abs(t) * 1.7));
    m.scatola(
      cx + Math.sin(a) * d,
      -12,
      cz + Math.cos(a) * d,
      22 + r() * 26,
      h + 12,
      20,
      a,
      ['#8ea6bd', '#9bb1c6', '#86a0b9'][(r() * 3) | 0]
    );
  }
  scena.add(m.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
}

// statua su un piedistallo
function statua({ pieni }, { x, y, z, gira }, colore) {
  pieni.scatola(x, y - 0.5, z, 2.4, 1.7, 2.4, gira, '#d8d5cc');
  pieni.forma(new THREE.CapsuleGeometry(0.42, 1.2, 3, 8), posa(x, y + 2.3, z, gira), colore);
  pieni.forma(new THREE.SphereGeometry(0.3, 8, 6), posa(x, y + 3.6, z), colore);
}

const SIMBOLI = {
  // Autodromo Binotto: la chiesa col campanile nel paese in cima, i camion nel paddock, i filari delle vigne e il pontile
  autodromo({ pieni, suolo, livelli }) {
    const { x, z, gira } = CHIESA,
      c = Math.cos(gira),
      s = Math.sin(gira),
      y = suolo(x, z) - 1,
      v = (a, su, d) => [x + a * c + d * s, y + su, z - a * s + d * c],
      INTONACO = '#ead9b6',
      COPPI = '#b5654a';
    pieni.scatola(...v(0, 0, 0), 12, 11, 24, gira, INTONACO);
    for (const k of [-1, 1])
      pieni.faccia(
        [v(k * 6.6, 10.8, 12.6), v(k * 6.6, 10.8, -12.6), v(0, 15, -12.6), v(0, 15, 12.6)],
        null,
        COPPI
      );
    for (const d of [12, -12]) pieni.faccia([v(-6, 11, d), v(6, 11, d), v(0, 14.8, d)], null, INTONACO);
    pieni.scatola(...v(0, 0, 12.1), 2.4, 4.6, 0.3, gira, '#5a3c28');
    pieni.scatola(...v(0, 7.4, 12.1), 1.8, 1.8, 0.3, gira, '#33485a');
    pieni.scatola(...v(9.5, 0, -7), 5, 25, 5, gira, INTONACO);
    for (const h of [8, 16, 25]) pieni.scatola(...v(9.5, h, -7), 5.6, 0.5, 5.6, gira, '#d3bd92');
    for (const [a, d, l, f] of [
      [0, 2.55, 1.6, 0.1],
      [0, -2.55, 1.6, 0.1],
      [2.55, 0, 0.1, 1.6],
      [-2.55, 0, 0.1, 1.6]
    ])
      pieni.scatola(...v(9.5 + a, 18, d - 7), l, 4.6, f, gira, '#3a3f47');
    const cima = v(9.5, 32, -7),
      q = [
        [-2.9, -2.9],
        [2.9, -2.9],
        [2.9, 2.9],
        [-2.9, 2.9]
      ].map(([a, d]) => v(9.5 + a, 25.5, d - 7));
    q.forEach((p, i) => pieni.faccia([p, q[(i + 1) % 4], cima], null, COPPI));
    // il piazzale del paddock, steso sul terreno, coi camion delle squadre
    const [px0, pz0, px1, pz1] = PIAZZALE,
      sopra = (a, d) => [a, suolo(a, d) + 0.3, d];
    for (let a = px0; a < px1; a += 10)
      for (let d = pz0; d < pz1; d += 8)
        pieni.faccia([sopra(a, d), sopra(a, d + 8), sopra(a + 10, d + 8), sopra(a + 10, d)], null, '#77797c');
    CAMION.forEach(([a, d], i) => {
      const b = suolo(a, d),
        tinta = ['#c8102e', '#22242a', '#e5b52c', '#f1efe8', '#3f6fa8'][i % 5];
      pieni.scatola(a, b + 1.1, d + 1.5, 2.6, 2.9, 13, 0, tinta);
      pieni.scatola(a, b + 2, d + 1.5, 2.66, 0.5, 13.06, 0, i % 5 === 2 ? '#22242a' : '#e5b52c');
      pieni.scatola(a, b + 0.7, d - 7, 2.5, 2.9, 2.6, 0, tinta);
      pieni.scatola(a, b + 2.2, d - 8.32, 2.2, 1, 0.1, 0, '#22303a');
      for (const r of [-7, 3.4, 4.8, 6.2]) pieni.scatola(a, b + 0.05, d + r, 2.5, 1, 1, 0, '#1b1c1f');
    });
    // le vigne: ogni filare segue il terreno
    for (const [x0, z0, x1, z1] of VIGNE)
      for (let f = z0; f <= z1; f += 5)
        for (let a = x0; a < x1; a += 13) {
          const b = Math.min(x1, a + 13),
            ya = suolo(a, f),
            yb = suolo(b, f),
            tinta = (a + f) % 3 ? '#7f9c45' : '#8aa84d';
          for (const l of [-0.75, 0.75])
            pieni.faccia(
              [
                [a, ya + 0.5, f + l],
                [b, yb + 0.5, f + l],
                [b, yb + 2, f + l * 0.6],
                [a, ya + 2, f + l * 0.6]
              ],
              null,
              tinta
            );
          pieni.faccia(
            [
              [a, ya + 2, f - 0.45],
              [a, ya + 2, f + 0.45],
              [b, yb + 2, f + 0.45],
              [b, yb + 2, f - 0.45]
            ],
            null,
            '#a3bd5c'
          );
        }
    // il pontile davanti alle case dei pescatori, coi pali fino in fondo
    const acqua = livelli[0] ?? 0;
    pieni.scatola(-150, acqua + 0.7, 262, 26, 0.25, 2.4, -0.75, '#8a6a48');
    for (let k = -2; k <= 2; k++)
      pieni.asta(
        [-150 + k * 5.5 * Math.cos(0.75), acqua - 2.5, 262 + k * 5.5 * Math.sin(0.75)],
        [-150 + k * 5.5 * Math.cos(0.75), acqua + 1.6, 262 + k * 5.5 * Math.sin(0.75)],
        0.3,
        '#6b4f33'
      );
  },
  // Le Mans: fasce azzurre, blu, gialle e verdi dipinte fuori dalle curve e portali a traliccio (il ponte a forma di gomma e i
  // box sono modelli di Blender, oggetti-posti.js)
  lemans({ pieni, scena, P, pista, suolo }) {
    const dipinte = new Mucchio();
    const TINTE = { b: '#4f9fe0', n: '#2f55b8', g: '#ecd763', v: '#2f8a76' };
    const punto = (s, lato, d, su) => {
      const p = P[Math.round(s / pista.passo) % P.length],
        l = lato * (p.mezza + Math.min(d, (lato > 0 ? p.erbaSx : p.erbaDx) - 0.4));
      return [p.x + p.sx * l, p.y + su, p.z + p.sz * l];
    };
    for (const [tinta, lato, T] of FASCE)
      for (let j = 1; j < T.length; j++) {
        const [s0, a0, b0] = T[j - 1],
          [s1, a1, b1] = T[j],
          n = Math.max(1, Math.round((s1 - s0) / 4));
        for (let k = 0; k < n; k++) {
          const q = t => [s0 + (s1 - s0) * t, a0 + (a1 - a0) * t, b0 + (b1 - b0) * t],
            [s, a, b] = q(k / n),
            [z, c, d] = q((k + 1) / n),
            F = [
              punto(s, lato, a, 0.05),
              punto(s, lato, b, 0.05),
              punto(z, lato, d, 0.05),
              punto(z, lato, c, 0.05)
            ];
          dipinte.faccia(lato > 0 ? F.reverse() : F, null, TINTE[tinta]);
        }
      }
    // più avanti dell'asfalto nel disegno, altrimenti da lontano lui le copre
    scena.add(
      dipinte.mesh(
        new THREE.MeshLambertMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -8,
          polygonOffsetUnits: -8
        })
      )
    );
    for (const s of PORTALI) {
      const p = P[Math.round(s / pista.passo)],
        sx = p.mezza + p.erbaSx + 0.8,
        dx = -(p.mezza + p.erbaDx + 0.8),
        v = (l, y, t) => [p.x + p.sx * l + p.tx * t, y, p.z + p.sz * l + p.tz * t];
      for (const t of [-0.6, 0.6]) {
        for (const l of [sx, dx])
          pieni.asta(
            v(l, suolo(...[0, 2].map(i => v(l, 0, t)[i])) - 0.5, t),
            v(l, p.y + 7.6, t),
            0.14,
            '#3b3f44'
          );
        for (const y of [6.4, 7.6]) pieni.asta(v(sx, p.y + y, t), v(dx, p.y + y, t), 0.12, '#3b3f44');
        for (let l = dx, k = 0; l < sx - 0.1; l += 1.6, k++)
          pieni.asta(
            v(l, p.y + (k % 2 ? 7.6 : 6.4), t),
            v(Math.min(sx, l + 1.6), p.y + (k % 2 ? 6.4 : 7.6), t),
            0.05,
            '#3b3f44'
          );
      }
    }
  },
  monza(K) {
    const { pieni, P, suolo, sullaPista, vicinoA, luci } = K;
    // l'anello di alta velocità del 1955: due curve di 313 m di raggio fatte coi pezzi di Blender (oggetti.js), i due
    // rettilinei in cemento chiaro. Il ponte sopra la discesa del Serraglio è dove sta davvero
    const R = R_MONZA + 5,
      incrocio = P[vicinoA(707, 552)],
      // (coordinate della prima mappa: ora il rettilineo è girato di 0,7 gradi)
      gira = (x, z) => [x + z * 0.0127, z - x * 0.0127],
      via = (x, z) => Math.hypot(x - 707, z - 552),
      sale = (x, z) => Math.max(0, Math.min(1, 1 - (via(x, z) - 45) / 110)),
      piano = (x, z) => {
        const su = sale(x, z),
          y = suolo(x, z) + 0.15;
        return y + (Math.max(y, incrocio.y + 7.2) - y) * su * su * (3 - 2 * su);
      };
    sopraelevata(K, (x, z) => (sullaPista(x, z, 6) && via(x, z) > 45 ? null : piano(x, z)));
    const LARGA = 12.5,
      linea = [];
    for (let k = 0; k <= 80; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / 80;
      linea.push([479 + R * Math.cos(a), 337 + R * Math.sin(a), Math.cos(a), Math.sin(a), true]);
    }
    for (let x = 479; x > -666; x -= 12) linea.push([x, 337 + R, 0, 1]);
    linea.push([-666, 337 + R, 0, 1]);
    const righe = linea.map(([x0, z0, fx, fz, curva]) => {
      const [x, z] = gira(x0 - 2, z0),
        base = piano(x, z);
      return {
        curva,
        bordi: [0, LARGA].map(d => [x + fx * (d - 5), base, z + fz * (d - 5)]),
        su: sale(x, z),
        fuori: sullaPista(x, z, 6),
        giu: Math.min(suolo(x, z), suolo(x + fx * 7, z + fz * 7)) - 1
      };
    });
    for (let i = 1; i < righe.length; i++) {
      const a = righe[i - 1],
        b = righe[i],
        campata = a.fuori || b.fuori;
      if (a.curva !== b.curva || (campata && Math.max(a.su, b.su) < 1)) continue;
      // nelle curve il cemento è quello dei pezzi: qui solo i muri che tengono su la salita verso il ponte
      if (b.curva && !a.su && !b.su) continue;
      const tinta = (i >> 1) % 2 ? '#a9a79d' : '#b1afa5',
        fondo = (q, r) => [q[0], campata ? incrocio.y + 6.2 : r.giu, q[2]];
      if (!b.curva) pieni.faccia([a.bordi[0], b.bordi[0], b.bordi[1], a.bordi[1]], null, tinta);
      for (const k of [0, 1])
        luci.faccia(
          [fondo(a.bordi[k], a), fondo(b.bordi[k], b), b.bordi[k], a.bordi[k]],
          null,
          (i >> 1) % 2 ? '#a5a69e' : '#9d9e96'
        );
      // sopra la strada solo la soletta
      if (campata)
        luci.faccia(
          [fondo(a.bordi[0], a), fondo(b.bordi[0], b), fondo(b.bordi[1], b), fondo(a.bordi[1], a)],
          null,
          '#7d7e78'
        );
    }
  },
  imola(K) {
    // il monumento a Villeneuve (quello a Senna sta in oggetti.js)
    statua(K, K.accanto(1350, 1, 6), '#8c2a20');
  },
  canada(K) {
    const { pieni } = K;
    // le corsie del bacino dei Giochi del 1976: boe a file, lungo il tratto di ritorno
    const w = K.L.ac
      .map((q, i) => [q[0], K.livelli[i]])
      .find(([q]) => dentro(q, -893, -45) || dentro(q, -1093, -32));
    if (w)
      for (let i = 0; i < 260; i++) {
        const p = K.P[K.indiceA(2954 + i * 3.2)],
          l = 45 + (i % 4) * 13,
          bx = p.x + p.sx * l,
          bz = p.z + p.sz * l;
        if (dentro(w[0], bx, bz))
          pieni.scatola(bx, w[1] - 0.2, bz, 0.7, 0.8, 0.7, 0, i % 4 ? '#f2c230' : '#d8432f');
      }
    orizzonte(K, -767, 3520, 46, 170);
  },
  melbourne(K) {
    const { r, L, livelli } = K;
    // vele sul lago di Albert Park e i grattacieli del centro in fondo
    const k = L.ac.reduce((a, q, i) => (q[0].length > L.ac[a][0].length ? i : a), 0),
      q = L.ac[k][0];
    const posti = [],
      nomi = [
        'Singola_bianca',
        'Rossa_con_lo_spinnaker',
        'Verde_a_due',
        'Scuola_gialla',
        'Scuola_turchese',
        'Dei_bambini',
        'Di_legno'
      ];
    // tutte col vento dalla stessa parte, appena girate una dall'altra (un po' più grandi del vero: si vedono da lontano)
    spargi(K, q, 34, 25, (x, z) =>
      posti.push({ nome: nomi[posti.length % 7], x, y: livelli[k], z, gira: 0.7 + (r() - 0.5) * 1.2, k: 1.3 })
    );
    barche(K, 'vele-melbourne', posti, 45);
    orizzonte(K, 2945, 2549, 60, 230);
  },
  interlagos(K) {
    // la città che arriva fino all'orizzonte
    orizzonte(K, -9986, -3031, 60, 120);
    orizzonte(K, 2500, -2500, 40, 80);
  },
  redbullring({ pieni, suolo }) {
    // il poggio del Toro di Spielberg
    pieni.forma(new THREE.CylinderGeometry(15, 24, 12, 18), posa(202, suolo(202, 424) + 1, 424), '#6f8f4e');
  },
  monaco(K) {
    const { pieni, r, L, livelli, suolo } = K;
    // barche nel porto, fitte lungo la pista, e gli yacht grandi più fuori
    const q = L.ac[0][0],
      y = livelli[0],
      posti = [],
      metti = (nomi, gira) => (x, z) =>
        posti.push({
          nome: nomi[(r() * nomi.length) | 0],
          x,
          y,
          z,
          gira: gira + (r() > 0.5 ? Math.PI : 0) + r() * 0.1,
          k: 0.92 + r() * 0.16
        });
    const piccole = metti(
      [
        'Barca_a_vela_14_m',
        'Barca_a_vela_14_m',
        'Cabinato_12_m',
        'Cabinato_12_m',
        'Motoscafo_di_mogano_8_m',
        'Gommone_5_m'
      ],
      -0.02
    );
    spargi(K, q, 14, 32, metti(['Superyacht_50_m', 'Superyacht_38_m'], 1.53), [-303, 191, 189, 723]);
    const grandi = [...posti];
    spargi(
      K,
      q,
      120,
      9,
      (x, z) => {
        if (!grandi.some(g => Math.abs(g.x - x) < 34 && Math.abs(g.z - z) < 13)) piccole(x, z);
      },
      [-252, 115, 205, 377]
    );
    barche(K, 'barche-monaco', posti, 80);
    // la piscina del porto, tra i due rami della pista
    const c = K.accanto(2637, -1, 7),
      y0 = Math.max(...[-14, 0, 14].map(t => suolo(c.x + c.p.tx * t, c.z + c.p.tz * t))) + 0.4;
    pieni.scatola(c.x, y0 - 3, c.z, 36, 3, 10, c.gira, '#e6e0d2');
    pieni.scatola(c.x, y0 - 2.9, c.z, 32, 2.96, 7, c.gira, '#38b6d8');
  }
};
// punti a caso dentro uno specchio d'acqua, lontani `via` metri dalla riva e tra loro
function spargi({ r, sullaPista }, q, quanti, via, metti, riquadro) {
  let [x0, z0, x1, z1] = riquadro || [Infinity, Infinity, -Infinity, -Infinity];
  if (!riquadro)
    for (let i = 0; i < q.length; i += 2) {
      x0 = Math.min(x0, q[i]);
      x1 = Math.max(x1, q[i]);
      z0 = Math.min(z0, q[i + 1]);
      z1 = Math.max(z1, q[i + 1]);
    }
  const messi = [];
  for (let t = 0; t < quanti * 12 && messi.length < quanti; t++) {
    const x = x0 + r() * (x1 - x0),
      z = z0 + r() * (z1 - z0);
    if (
      ![
        [0, 0],
        [via, 0],
        [-via, 0],
        [0, via],
        [0, -via]
      ].every(([a, b]) => dentro(q, x + a, z + b))
    )
      continue;
    if (messi.some(m => Math.hypot(m[0] - x, m[1] - z) < via) || sullaPista(x, z, via)) continue;
    messi.push([x, z]);
    metti(x, z);
  }
}

// dove stanno gli alberi: quelli segnati uno per uno sulla mappa, poi i boschi (più fitti vicino alla pista)
export function postiAlberi(pista, suolo) {
  const L = luoghiDi(pista),
    P = pista.punti,
    r = caso(21),
    posti = [],
    case_ = (L.ed || [])
      .map(([, , ...q]) => q)
      .concat(L.vuoti || [])
      .concat(
        (L.tr || []).map(([x, z, l, f, g]) => {
          const a = (g * Math.PI) / 180,
            v = (i, j) => [
              x + (Math.cos(a) * l * i) / 1.8 + (Math.sin(a) * f * j) / 1.6,
              z - (Math.sin(a) * l * i) / 1.8 + (Math.cos(a) * f * j) / 1.6
            ];
          return [...v(-1, -1), ...v(1, -1), ...v(1, 1), ...v(-1, 1)];
        })
      );
  if (pista.mappa) return alberiLunga(pista, suolo, L, case_);
  const metti = (x, z, k = 1) => posti.push([x, z, (0.8 + r() * 0.6) * k, suolo(x, z)]);
  const libero = (x, z) => {
    for (let i = 0; i < P.length; i += 3) {
      const p = P[i],
        lim = p.mezza + Math.max(p.erbaSx, p.erbaDx) + 5;
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < lim * lim) return false;
    }
    return !(L.ac || []).some(g => inPoligono(g, x, z)) && !case_.some(q => dentro(q, x, z));
  };
  for (let i = 0; i < (L.al || []).length; i += 2) metti(L.al[i], L.al[i + 1]);
  const boschi = L.bo || [],
    quanti = Math.min(1900, posti.length + 260 + boschi.length * 150);
  for (let t = 0; t < quanti * 14 && posti.length < quanti; t++) {
    const p = P[(r() * P.length) | 0],
      lato = r() > 0.5 ? 1 : -1,
      d = p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx) + 6 + 150 * r() ** 1.6,
      x = p.x + p.sx * lato * d,
      z = p.z + p.sz * lato * d;
    // fuori dai boschi solo qualche albero sparso
    if (!(boschi.some(g => inPoligono(g, x, z)) || r() < 0.035) || !libero(x, z)) continue;
    metti(x, z, 1.2);
  }
  return posti;
}

// Nordschleife: il bosco comincia dietro il guardrail e fa da muro ai due lati per tutto il giro. File di alberi lungo
// la strada (fitta la prima, poi più rade), dove la mappa ha il bosco; nei prati solo qualcuno
function alberiLunga(pista, suolo, L, case_) {
  const P = pista.punti,
    r = caso(21),
    posti = [],
    conRiquadro = q => {
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < q.length; i += 2) {
        b[0] = Math.min(b[0], q[i]);
        b[1] = Math.min(b[1], q[i + 1]);
        b[2] = Math.max(b[2], q[i]);
        b[3] = Math.max(b[3], q[i + 1]);
      }
      return b;
    },
    boschi = (L.bo || []).map(g => [conRiquadro(g[0]), g]),
    vietati = [...case_.map(q => [q]), ...(L.ac || [])].map(g => [conRiquadro(g[0]), g]),
    trova = (lista, x, z) =>
      lista.some(([b, g]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && inPoligono(g, x, z)),
    libero = (x, z) =>
      !pista.attorno({ x, z }).some(k => {
        if (k % 3) return false;
        const p = P[k],
          lim = p.mezza + ((p.x - x) * p.sx + (p.z - z) * p.sz < 0 ? p.erbaSx : p.erbaDx) + 2.5;
        return (p.x - x) ** 2 + (p.z - z) ** 2 < lim * lim;
      }) && !trova(vietati, x, z),
    metti = (x, z, k) => posti.push([x, z, (0.8 + r() * 0.6) * k, suolo(x, z)]);
  for (let i = 0; i < L.al.length; i += 2) if (libero(L.al[i], L.al[i + 1])) metti(L.al[i], L.al[i + 1], 1);
  // [metri oltre la barriera, quanto si allarga la fila, un albero ogni tanti metri]
  for (const [oltre, largo, ogni] of [
    [4, 5, 7],
    [11, 8, 10],
    [22, 14, 16],
    [42, 30, 26],
    [80, 60, 44]
  ])
    for (let s = 0; s < pista.lunghezza; s += ogni)
      for (const lato of [1, -1]) {
        const p = P[Math.floor((s + r() * ogni) / pista.passo) % P.length],
          d = p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx) + oltre + largo * r(),
          x = p.x + p.sx * lato * d,
          z = p.z + p.sz * lato * d;
        if ((trova(boschi, x, z) || r() < 0.03) && libero(x, z)) metti(x, z, 1.25);
      }
  return posti;
}
