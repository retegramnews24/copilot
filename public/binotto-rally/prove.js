// Binotto Rally: le prove speciali (docs/binotto-rally.md). Solo conti, niente three.js: le usano il gioco, le prove
// in node e il server (tempo minimo per il record di tutti, club-wallet.js). Ogni prova è una strada aperta dal via
// all'arrivo: linea di mezzo che passa dai punti di controllo (metri), campionata ogni 2 m; ogni campione sa dove si
// trova, la direzione, il lato sinistro e la curvatura, come la pista di Binotto GT (così servono localizza e
// urtaBarriere di public/binotto-gt/pista.js).

export const LARGHEZZA = 7; // sterrato, da bordo a bordo
export const BORDO = 1.8; // ghiaia ed erba rada ai lati
export const MURO = LARGHEZZA / 2 + 5; // dal mezzo al limite (alberi e staccionate): oltre non si va
export const S_VIA = 50; // metri dall'inizio della strada alla linea del via
export const DOPO_ARRIVO = 70; // metri di strada dopo l'arrivo, per fermarsi

// presa: quella dello sterrato rispetto all'asfalto; tavolozza: i colori del paesaggio (gioco.js)
export const PROVE = [
  {
    id: 'bosco-pini',
    nome: 'Bosco dei Pini',
    tavolozza: 'estate',
    presa: 0.72,
    punti: [
      [0, -40],
      [0, 0],
      [2, 80],
      [22, 150],
      [70, 188],
      [138, 190],
      [178, 150],
      [176, 92],
      [208, 42],
      [268, 28],
      [312, 66],
      [304, 138],
      [262, 182],
      [252, 242],
      [292, 300],
      [360, 312],
      [420, 282],
      [442, 222],
      [500, 190],
      [560, 222],
      [572, 292],
      [530, 350],
      [462, 380],
      [444, 440],
      [482, 500],
      [560, 512],
      [620, 512]
    ]
  },
  {
    id: 'colle-rosso',
    nome: 'Colle Rosso',
    tavolozza: 'autunno',
    presa: 0.72,
    punti: [
      [0, -40],
      [0, 0],
      [0, 120],
      [-30, 200],
      [-100, 230],
      [-170, 210],
      [-200, 150],
      [-260, 110],
      [-330, 130],
      [-360, 200],
      [-340, 270],
      [-280, 300],
      [-250, 360],
      [-280, 430],
      [-350, 460],
      [-420, 440],
      [-470, 380],
      [-540, 370],
      [-600, 410],
      [-620, 480],
      [-620, 540]
    ]
  },
  {
    id: 'lago-scuro',
    nome: 'Lago Scuro',
    tavolozza: 'sera',
    presa: 0.7,
    punti: [
      [0, -40],
      [0, 0],
      [10, 70],
      [60, 110],
      [120, 100],
      [150, 50],
      [200, 20],
      [260, 40],
      [280, 100],
      [240, 150],
      [230, 210],
      [280, 250],
      [340, 240],
      [380, 190],
      [440, 180],
      [480, 230],
      [470, 300],
      [410, 330],
      [400, 390],
      [440, 440],
      [510, 450],
      [570, 450]
    ]
  },
  {
    id: 'passo-bianco',
    nome: 'Passo Bianco',
    tavolozza: 'inverno',
    presa: 0.6, // neve battuta: si scivola di più
    punti: [
      [0, -40],
      [0, 0],
      [0, 90],
      [30, 140],
      [90, 150],
      [150, 130],
      [170, 90],
      [210, 60],
      [260, 70],
      [290, 120],
      [270, 170],
      [220, 190],
      [160, 200],
      [120, 240],
      [130, 300],
      [180, 330],
      [250, 320],
      [310, 300],
      [360, 330],
      [370, 400],
      [330, 450],
      [300, 500]
    ]
  },
  {
    id: 'valle-sassi',
    nome: 'Valle dei Sassi',
    tavolozza: 'secca',
    presa: 0.7,
    punti: [
      [0, -40],
      [0, 0],
      [-20, 100],
      [20, 190],
      [100, 230],
      [190, 220],
      [250, 160],
      [330, 150],
      [400, 200],
      [420, 290],
      [380, 370],
      [300, 400],
      [240, 460],
      [260, 540],
      [340, 580],
      [430, 560],
      [500, 510],
      [580, 520],
      [630, 580],
      [660, 640]
    ]
  }
];
export const PROVA_BASE = PROVE[0].id;
export const provaEsiste = id => PROVE.some(p => p.id === id);
export const datiProva = id => PROVE.find(p => p.id === id) || PROVE[0];
export const nomeProva = id => datiProva(id).nome;

// Curva di Catmull-Rom centripeta che passa dai punti di controllo.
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
  return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
}

const fatte = new Map();
// La strada di una prova (fatta una volta sola): campioni ogni ~2 m, lunghezza, via, intermedio e arrivo (metri dal
// primo campione), riquadro. Compatibile con localizza/urtaBarriere di Binotto GT: erbaSx/erbaDx mettono il limite a
// MURO dal mezzo (lì la pista di GT è larga 12 m).
export function costruisciStrada(id = PROVA_BASE) {
  if (fatte.has(id)) return fatte.get(id);
  const def = datiProva(id),
    punti = def.punti,
    n = punti.length;
  const est = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const P = [est(punti[0], punti[1]), ...punti, est(punti[n - 1], punti[n - 2])];
  const fitta = [];
  for (let i = 1; i < P.length - 2; i++)
    for (let k = 0; k < 40; k++) fitta.push(catmull(P[i - 1], P[i], P[i + 1], P[i + 2], k / 40));
  fitta.push(punti[n - 1]);
  const lung = [0];
  for (let i = 1; i < fitta.length; i++)
    lung.push(lung[i - 1] + Math.hypot(fitta[i][0] - fitta[i - 1][0], fitta[i][1] - fitta[i - 1][1]));
  const totale = lung.at(-1);
  const quanti = Math.round(totale / 2);
  const pa = totale / quanti;
  const out = [];
  let j = 0;
  for (let i = 0; i <= quanti; i++) {
    const s = Math.min(totale, i * pa);
    while (j < lung.length - 2 && lung[j + 1] < s) j++;
    const f = (s - lung[j]) / (lung[j + 1] - lung[j] || 1);
    const a = fitta[j],
      b = fitta[j + 1];
    out.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  const m = out.length;
  for (let i = 0; i < m; i++) {
    const a = out[Math.max(0, i - 1)],
      b = out[Math.min(m - 1, i + 1)],
      p = out[i];
    const tx = b.x - a.x,
      tz = b.z - a.z,
      l = Math.hypot(tx, tz) || 1;
    p.tx = tx / l;
    p.tz = tz / l;
    p.sx = p.tz;
    p.sz = -p.tx;
    p.erbaSx = p.erbaDx = MURO - 6;
  }
  for (let i = 0; i < m; i++) {
    const i0 = Math.max(0, i - 3),
      i1 = Math.min(m - 1, i + 3);
    let d = Math.atan2(out[i1].tx, out[i1].tz) - Math.atan2(out[i0].tx, out[i0].tz);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    out[i].curva = d / ((i1 - i0) * pa || 1);
  }
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const p of out) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  const arrivo = totale - DOPO_ARRIVO;
  const strada = {
    id: def.id,
    nome: def.nome,
    punti: out,
    passo: pa,
    lunghezza: totale,
    via: S_VIA,
    arrivo,
    intermedio: Math.round((S_VIA + arrivo) / 2),
    riquadro: { x0, x1, z0, z1 }
  };
  fatte.set(id, strada);
  return strada;
}

// Tempo minimo della prova (millisecondi) per il record di tutti: come andare dal via all'arrivo a 150 km/h di media,
// che sullo sterrato è impossibile (il pilota automatico fa circa 65 km/h di media).
export function tempoMinimo(id) {
  const s = costruisciStrada(id);
  return Math.floor(((s.arrivo - s.via) / (150 / 3.6)) * 1000);
}

// Campionato: le prove in ordine (3 o 5)
export const CAMPIONATI = { corto: 3, lungo: 5 };
export const PENALITA = 10; // secondi in più ogni volta che ci si fa rimettere in strada
