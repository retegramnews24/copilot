// Binotto GT, l'Autodromo Binotto (docs/binotto-gt.md, «Autodromo Binotto»): l'unica pista inventata. Il tracciato è quello del 10
// dicembre 2026; il 27 dicembre 2026 ha preso salite, vie di fuga, box e un posto attorno, pensati come se fosse vero: un autodromo
// sulle colline, col paese in cima, le vigne sul versante e il lago nel mezzo. Qui solo dati scritti a mano, in metri.

// Tracciato, in senso orario visto dall'alto (x verso destra, z verso il basso della mappa). Si parte sul rettilineo dei
// box (z = 0) verso +x. Settori a un terzo e due terzi del giro.
const punti = [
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
];
const LUNGO = 2258.2; // metri di un giro

// Salite: [metri dal traguardo, quota rispetto al traguardo]. Il rettilineo è quasi in piano (ci sono i box); la prima curva
// si arrampica verso il paese e scollina prima delle esse, che stanno in una conca; un altro dosso e giù in picchiata sotto
// la passerella fino al tornante, il punto più basso. Si risale a gradini costeggiando il lago, il curvone scollina a metà
// e l'ultima curva scende sul rettilineo
const PROFILO = [
  [0, 0],
  [130, 0.4],
  [230, 1.8],
  [300, 5.5],
  [380, 13],
  [460, 20.6],
  [540, 25.6],
  [600, 27],
  [670, 24.6],
  [730, 23],
  [790, 23.4],
  [850, 19.6],
  [920, 11.6],
  [1000, 1.6],
  [1080, -7.4],
  [1150, -12.6],
  [1220, -14.4],
  [1300, -12.8],
  [1380, -6.4],
  [1450, -1.6],
  [1520, 0.2],
  [1590, 4.6],
  [1660, 10],
  [1730, 12.4],
  [1800, 10.4],
  [1880, 5],
  [1960, 1.4],
  [2050, 0.2]
];
const ALTITUDINE = 246; // del traguardo, sul livello del mare

// il profilo a passo uguale, in centimetri come le quote delle altre piste (quote.js): curva che passa dai punti senza
// superarli (Fritsch-Carlson), chiusa sul giro
function quoteDa(profilo, quante) {
  const n = profilo.length,
    a = i => {
      const k = ((i % n) + n) % n,
        giri = Math.floor(i / n);
      return [profilo[k][0] + giri * LUNGO, profilo[k][1]];
    },
    pend = i => (a(i + 1)[1] - a(i)[1]) / (a(i + 1)[0] - a(i)[0]),
    m = i => {
      const p = pend(i - 1),
        q = pend(i);
      return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
    };
  return Array.from({ length: quante }, (_, j) => {
    const s = (j * LUNGO) / quante;
    let i = 0;
    while (a(i + 1)[0] <= s) i++;
    const [s0, y0] = a(i),
      [s1, y1] = a(i + 1),
      d = s1 - s0,
      t = (s - s0) / d;
    const y =
      y0 * (2 * t ** 3 - 3 * t * t + 1) +
      m(i) * d * (t ** 3 - 2 * t * t + t) +
      y1 * (3 * t * t - 2 * t ** 3) +
      m(i + 1) * d * (t ** 3 - t * t);
    return Math.round((ALTITUDINE + y) * 100);
  });
}

// Vie di fuga: [lato (1 sinistra), tipo (1 asfalto, 2 ghiaia), da, a (metri dal traguardo), dal bordo della strada, quanto è profonda].
// Asfalto dove si arriva dritti e forte, ghiaia dove l'auto va a finire se sbaglia la curva
const FUGHE = [
  [1, 1, 276, 352, 0, 16], // in fondo al rettilineo
  [1, 2, 344, 620, 5, 30],
  [1, 2, 706, 770, 4, 14], // le esse
  [-1, 2, 800, 1056, 4, 18], // la discesa, all'esterno
  [1, 1, 1066, 1150, 0, 14], // il tornante
  [1, 2, 1142, 1344, 5, 30],
  [-1, 2, 1372, 1500, 4, 16],
  [1, 2, 1546, 1850, 5, 24], // il curvone
  [1, 1, 1842, 1990, 0, 12]
];
// nel formato di fughe.js: un numero ogni 8 m, dal punto più vicino (uno ogni 2 m); nascono e muoiono in 24 m
function fasceDa(fughe) {
  return fughe.map(([lato, tipo, da, a, dentro, largo]) => {
    const q = [];
    for (let s = da; s <= a; s += 8) {
      const k = Math.min(1, (s - da) / 24, (a - s) / 24),
        dolce = Math.max(0.06, k * (2 - k));
      q.push(dentro, Math.round((dentro + largo * dolce) * 10) / 10);
    }
    return [lato, tipo, Math.round(da / 2), ...q];
  });
}

export const AUTODROMO = {
  id: 'autodromo',
  nome: 'Autodromo Binotto',
  punti,
  // lato delle tribune e lato dei box sul rettilineo (spazio più stretto: recinzione e muretto dei box)
  rettilineo: { da: -250, a: 250, tribune: 9, box: 14 },
  quote: quoteDa(PROFILO, 113),
  fughe: fasceDa(FUGHE),
  // corsia dei box: dove si stacca e dove rientra, a destra; poi il muretto delle squadre (circuiti.js, BOX e MURETTI)
  box: [-246, 236, 'dx'],
  muretto: {
    lato: -1,
    profilo: [
      [-168, 1.8, 0.6],
      [-148, 1.8, 0.6],
      [-140, 1.8, 1.8],
      [92, 1.8, 1.8],
      [100, 1.8, 0.6],
      [150, 1.8, 0.6]
    ],
    morbido: [[-168, -160, '#f2c230']]
  }
};

// --- Il posto attorno, nel formato di luoghi.js: ed edifici [tipo (0 casa, 1 box, 2 palazzo), alto, x, z, …]; tr tribune [x, z, lunga,
// fonda, gradi, alta, tetto]; ac acqua; bo boschi; al alberi. Lo disegna particolari.js
// una casa: mezzo, larga, fonda, girata di tanti gradi, alta
const casa = (x, z, largo, fondo, gradi, alto, tipo = 0) => {
  const g = (gradi * Math.PI) / 180,
    c = Math.cos(g),
    s = Math.sin(g);
  return [
    tipo,
    alto,
    ...[
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].flatMap(([i, j]) => {
      const a = (i * largo) / 2,
        b = (j * fondo) / 2;
      return [x + a * c - b * s, z + a * s + b * c].map(v => Math.round(v * 10) / 10);
    })
  ];
};
// il paese in cima alla collina, oltre la prima curva: case strette attorno alla piazza della chiesa
export const CHIESA = { x: 540, z: 128, gira: -Math.PI / 2 };
const PAESE = [
  casa(505, 70, 13, 10, 12, 8),
  casa(523, 62, 11, 10, 6, 9.5),
  casa(541, 60, 14, 10, -4, 8.5),
  casa(560, 66, 12, 11, -18, 10),
  casa(576, 78, 12, 10, -38, 8),
  casa(586, 96, 14, 10, -70, 9),
  casa(590, 117, 13, 11, 88, 8),
  casa(588, 138, 14, 10, 80, 10),
  casa(580, 158, 12, 10, 60, 8.5),
  casa(565, 173, 14, 10, 30, 9),
  casa(546, 180, 12, 11, 8, 8),
  casa(527, 180, 13, 10, -6, 9.5),
  casa(508, 173, 12, 10, -20, 8),
  casa(494, 160, 11, 10, -48, 8.5),
  casa(604, 60, 12, 10, 30, 7),
  casa(618, 84, 13, 10, 75, 7.5),
  casa(622, 112, 11, 10, 92, 7),
  casa(616, 148, 12, 10, 70, 8),
  casa(600, 182, 14, 10, 40, 7),
  casa(570, 204, 12, 10, 10, 7.5),
  casa(536, 208, 13, 10, 0, 7),
  casa(500, 200, 12, 10, -24, 7),
  casa(520, 34, 13, 10, 8, 7),
  casa(552, 32, 12, 10, -6, 7.5),
  casa(584, 38, 12, 10, 20, 7)
];
// la cantina con la casa padronale e i fienili, tra le vigne
const CANTINA = [
  casa(262, 330, 26, 13, 14, 9),
  casa(292, 344, 12, 24, 14, 6.5),
  casa(238, 350, 16, 10, 14, 5.5)
];
// dietro i box, attorno al piazzale dei camion: l'ospitalità, l'infermeria e la palazzina del museo
const PADDOCK = [
  casa(74, 62, 34, 14, 0, 7, 2),
  casa(120, 60, 18, 12, 0, 4.5),
  casa(-190, 62, 24, 14, 0, 8, 2)
];
// cascine sparse sulle colline e le case dei pescatori sul lago
const SPARSE = [
  casa(-560, 40, 16, 10, 20, 7),
  casa(-584, 58, 10, 8, 20, 5),
  casa(-545, 330, 15, 10, -30, 7.5),
  casa(-330, 520, 16, 11, 40, 7),
  casa(-352, 502, 9, 8, 40, 5),
  casa(140, 560, 17, 11, -12, 7.5),
  casa(165, 548, 10, 9, -12, 5),
  casa(-96, 300, 9, 7, 24, 4.5),
  casa(-84, 288, 8, 7, 24, 4),
  casa(60, -160, 18, 11, 4, 7),
  casa(-280, -150, 16, 11, -10, 7.5)
];
// un filare di cipressi: la strada che sale al paese
const filare = (x0, z0, x1, z1, quanti) =>
  Array.from({ length: quanti }, (_, i) => {
    const t = i / (quanti - 1);
    return [Math.round(x0 + (x1 - x0) * t), Math.round(z0 + (z1 - z0) * t)];
  }).flat();

// le vigne sul versante sotto le esse: riquadri [x0, z0, x1, z1], filari ogni 5 m lungo x (particolari.js)
export const VIGNE = [
  [150, 306, 226, 372],
  [312, 300, 420, 372],
  [250, 372, 420, 452]
];
// il piazzale dietro i box [x0, z0, x1, z1] e i camion delle squadre, uno ogni 15 m
export const PIAZZALE = [-168, 38, 52, 86];
export const CAMION = Array.from({ length: 13 }, (_, i) => [-154 + i * 15, 62]);
const riquadro = ([x0, z0, x1, z1], m = 4) => [
  x0 - m,
  z0 - m,
  x1 + m,
  z0 - m,
  x1 + m,
  z1 + m,
  x0 - m,
  z1 + m
];

export const LUOGHI_AUTODROMO = {
  liberi: [...VIGNE.map(q => riquadro(q)), riquadro(PIAZZALE)], // qui niente alberi sparsi
  ed: [...PAESE, ...CANTINA, ...PADDOCK, ...SPARSE],
  tr: [
    [-20, -29, 170, 24, 0, 12, 1], // la centrale: al suo posto c'è quella di Blender (oggetti-posti.js)
    [-172, -27, 80, 18, 0, 8, 0],
    [140, -27, 90, 18, 0, 8, 0],
    [414, 20, 70, 16, 298, 8, 0], // fuori dalla prima curva
    [30, 566, 60, 16, 228, 8, 0], // al tornante, accanto alla gatta
    [-255, 520, 60, 16, 85, 8, 0]
  ],
  // il lago nel mezzo della pista
  ac: [
    [
      [
        -276, 196, -262, 172, -236, 158, -204, 152, -172, 156, -146, 168, -128, 188, -122, 212, -128, 238,
        -142, 260, -160, 280, -178, 296, -194, 304, -208, 300, -220, 286, -236, 270, -254, 254, -270, 232,
        -278, 212
      ]
    ]
  ],
  bo: [
    [[-700, 80, -470, 60, -470, 330, -430, 420, -520, 620, -760, 560]], // dietro il curvone
    [[-420, 440, -290, 470, -270, 660, -140, 720, -160, 860, -520, 820]], // sotto il tornante
    [[90, 330, 200, 420, 240, 620, 120, 760, 60, 640, 40, 420]], // a fianco della discesa
    [[-460, -60, -230, -70, -220, -260, -520, -260]], // dietro le tribune
    [[210, -70, 470, -80, 480, -250, 200, -260]]
  ],
  al: [
    ...filare(440, 250, 500, 220, 8),
    ...filare(420, 292, 330, 352, 11),
    ...filare(-60, 96, 100, 96, 15),
    -118,
    178,
    -112,
    206,
    -120,
    250,
    -288,
    190,
    -290,
    222,
    -240,
    150,
    -190,
    142
  ]
};
