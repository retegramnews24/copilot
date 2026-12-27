// Binotto GT, dove stanno gli oggetti famosi delle piste (docs/oggetti-piste.md, «Sulle piste»): posti, spazio tolto alle
// case e agli alberi delle mappe, pezzi della sopraelevata di Monza. Si disegnano in oggetti.js.
// --- dove stanno: x, z, gira (dove guarda il davanti), pianta [x0, x1, z0, z1] nelle misure dell'oggetto: lì si tolgono
// case, tribune e alberi delle mappe. cambio: oltre quanti metri basta la forma da lontano. base: tinta del piano sotto,
// dove il terreno scende. su: metri sopra il terreno. piano: tutto sopra il punto più alto del terreno lì sotto.
// centro: dove sta l'oggetto nel suo file, se non è all'origine. targhe: il nome del circuito sulle scritte della tribuna
// centrale (il modello non cambia): posti [x, y, z] nelle misure dell'oggetto, larghe e alte.
const verso = (x, z) => Math.atan2(x, z);
// un punto accanto alla pista: metri dal traguardo, lato (1 sinistra), metri oltre la barriera
function accanto({ punti: P, passo }, s, lato, oltre) {
  const p = P[Math.round(s / passo) % P.length],
    l = lato * (p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx) + oltre);
  return { x: p.x + p.sx * l, z: p.z + p.sz * l, gira: verso(-lato * p.sx, -lato * p.sz), p };
}
// dalle coordinate della Nordschleife a quelle delle due piste lunghe (circuiti.js, definizioneLunga)
const sullaMappa = ({ x0, z0, ang }, x, z) => {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  return { x: (x - x0) * c + (z - z0) * s, z: (z - z0) * c - (x - x0) * s };
};
const GIRA_MONTE_FUJI = Math.atan2(0.8143, 0.5805); // dal centro della pista alla cima, 18,2 km (scripts/fuji.py)
const CASTELLO = { file: 'castello', cambio: 220, pianta: [-42, 66, -30, 24] };
// il castello e la ruota del luna park della 24 Ore, a destra dopo la prima curva della Nordschleife
const lunghe = ({ mappa }) => [
  { ...CASTELLO, ...sullaMappa(mappa, 395, -1184), gira: -0.42 + mappa.ang },
  {
    file: 'ruota-nurburgring',
    ...sullaMappa(mappa, -190, -227),
    gira: 2.05 + mappa.ang,
    cambio: 180,
    giro: 60,
    pianta: [-25, 25, -11, 11],
    piano: true,
    base: '#8d8c86'
  }
];
const SITI = {
  // l'Autodromo, inventato: palazzo dei box con la torre, tribuna centrale, passerella in cima alla discesa e la gatta del
  // circolo seduta in fondo, dietro il tornante
  autodromo: ({ punti: P, passo }) => {
    const p = P[Math.round(836 / passo)];
    return [
      {
        file: 'box-autodromo',
        x: -20,
        z: 20.6,
        y: P[0].y,
        gira: Math.PI,
        cambio: 240,
        pianta: [-111, 111, -16, 0],
        base: '#b4b1a8'
      },
      {
        file: 'tribuna-autodromo',
        x: -20,
        z: -15.6,
        y: P[0].y,
        gira: 0,
        cambio: 240,
        pianta: [-86, 86, -26, 0],
        base: '#b4b1a8',
        targhe: { posti: [-56, 0, 56].map(x => [x, 15.05, -1.72]), largo: 22, alto: 2 }
      },
      {
        file: 'passerella-autodromo',
        x: p.x,
        z: p.z,
        y: p.y,
        gira: verso(-p.tx, -p.tz),
        cambio: 170,
        sopra: true
      },
      {
        file: 'gatta-autodromo',
        x: -58,
        z: 632,
        gira: verso(38, -180),
        cambio: 150,
        pianta: [-11.5, 11.5, -18.5, 18.5],
        piano: true,
        base: '#a9a08c'
      }
    ];
  },
  monza: pista => [{ file: 'podio-monza', ...accanto(pista, 5505, -1, 1), cambio: 70 }],
  // dentro la curva del Tamburello
  imola: pista => [{ file: 'senna', ...accanto(pista, 640, 1, 3), cambio: 25, pianta: [-3, 3, -3, 2] }],
  suzuka: () => [
    {
      file: 'ruota-suzuka',
      x: -416,
      z: -59,
      gira: 0.5,
      cambio: 180,
      giro: 40,
      pianta: [-25, 25, -11, 11],
      piano: true,
      base: '#a9a7a0'
    }
  ],
  canada: () => [
    {
      file: 'biosfera',
      x: -1645,
      z: 377,
      gira: Math.PI,
      cambio: 200,
      pianta: [-40, 40, -40, 84],
      base: '#8f9a80'
    }
  ],
  // all'uscita dei box: si legge arrivando sul rettilineo e dalle tribune di fronte
  barcellona: pista => {
    const q = accanto(pista, 290, -1, 3.5);
    return [
      {
        file: 'torre-barcellona',
        ...q,
        gira: verso(-q.p.tx + q.p.sx * 0.6, -q.p.tz + q.p.sz * 0.6),
        cambio: 80
      }
    ];
  },
  // al posto dell'edificio dei box, con la punta verso Club
  silverstone: () => [
    { file: 'wing', x: 20, z: 42, gira: Math.PI, cambio: 250, pianta: [-201, 201, -26, 18], base: '#8f9190' }
  ],
  // la tribuna coperta del Raidillon: il piano dei portici è più alto della strada a valle e più basso a monte
  spa: pista => {
    const q = accanto(pista, 1588, 1, 5),
      y = accanto(pista, 1535, 1, 5).p.y + 1.2;
    return [{ file: 'tribuna-spa', ...q, y, cambio: 150, pianta: [-62, 61, -27, 4], base: '#a5a49c' }];
  },
  // la Südtribüne: la sua curva abbraccia quella della pista (centro a 78 m dal muretto davanti)
  hockenheim: () => {
    const g = -2.3;
    return [
      {
        file: 'tribuna-hockenheim',
        x: -256 + 78 * Math.sin(g),
        z: 42 + 78 * Math.cos(g),
        gira: g + Math.PI,
        cambio: 200,
        arco: [78, 126, 1.12],
        base: '#9a9a94'
      }
    ];
  },
  nurburgring: () => [{ ...CASTELLO, x: -1285, z: 560, gira: 1.95 }],
  'nurburgring-intero': lunghe,
  nordschleife: lunghe,
  // il ponte a forma di gomma scavalca la pista (sopra: i piedi stanno dietro le barriere); i box coi posti letti sulla foto;
  // la ruota della 24 Ore, a occhio, oltre la ghiaia della prima curva
  lemans: pista => {
    const p = pista.punti[Math.round(898 / pista.passo)];
    return [
      {
        file: 'ponte-lemans',
        x: p.x + p.sx,
        z: p.z + p.sz,
        gira: verso(-p.tx, -p.tz),
        y: p.y,
        cambio: 160,
        sopra: true,
        pianta: [-31, 31, -9, 5]
      },
      {
        file: 'box-lemans',
        ...accanto(pista, 20, -1, 7.5),
        cambio: 260,
        pianta: [-146, 167, -16, 1.5],
        piano: true,
        base: '#a3a6a6'
      },
      {
        file: 'ruota-nurburgring',
        ...accanto(pista, 600, 1, 60),
        cambio: 180,
        giro: 60,
        pianta: [-25, 25, -11, 11],
        piano: true,
        base: '#8d8c86'
      }
    ];
  },
  // il palazzo degli ospiti con la tettoia rotonda, dentro la curva 1, dov'è sulla mappa: il davanti verso la curva
  lusail: pista => {
    const p = pista.punti[Math.round(500 / pista.passo)],
      x = 441,
      z = 63;
    return [
      {
        file: 'palazzo-lusail',
        x,
        z,
        gira: verso(p.x - x, p.z - z),
        cambio: 200,
        pianta: [-20, 20, -20, 20], // (il palazzo è quasi tondo, raggio 28: così gli angoli non finiscono in pista)
        piano: true,
        base: '#cfae82'
      }
    ];
  },
  // la torre panoramica coi tubi rossi che diventano la tettoia del palco, dov'è nella foto aerea
  austin: () => [
    {
      file: 'torre-austin',
      x: -16.4,
      z: -324.2,
      gira: 1.261,
      cambio: 260,
      pianta: [-20, 20, -70, 8],
      base: '#b9b4a8'
    }
  ],
  // la tribuna centrale col tetto a pieghe, dov'è nel rilievo laser, e l'orizzonte vero: il Monte Fuji e i monti attorno, sempre
  // lontani (gira: la cima verso ovest)
  fuji: () => [
    {
      file: 'tribuna-fuji',
      x: -243.5,
      z: -36.7,
      gira: -0.002,
      cambio: 260,
      pianta: [-234, 262, -27, 19.4],
      base: '#b4b1a8',
      targhe: { posti: [-120, 0, 120].map(x => [x, 15.1, -0.04]), largo: 20, alto: 2.2 }
    },
    { file: 'monte-fuji', x: 0, z: 0, gira: GIRA_MONTE_FUJI, orizzonte: true }
  ],
  // la tribuna centrale con le otto tende bianche e la torre rotonda, dove sono nella foto dal satellite
  bahrain: () => [
    {
      file: 'tribuna-bahrain',
      x: 168.6,
      z: -17.6,
      gira: 0,
      cambio: 260,
      pianta: [-179, 179, -32, 0],
      base: '#cdbfa5',
      targhe: { posti: [-125, 0, 125].map(x => [x, 1.7, -1.7]), largo: 20, alto: 2.7 }
    },
    {
      file: 'torre-bahrain',
      x: 554.6,
      z: 82.6,
      gira: -2.5,
      cambio: 200,
      pianta: [-15, 15, -15, 15],
      base: '#cdbfa5'
    }
  ],
  // il palazzo dei box dov'è nel rilievo laser, e le due passerelle sul rettilineo d'arrivo al posto di quelle della mappa
  paulricard: ({ punti: P, passo }) => [
    {
      file: 'box-paulricard',
      x: 65.7,
      z: 30,
      gira: Math.PI,
      cambio: 260,
      spigoli: [187, -55, 187, -15.5, -49, 6.9, -195, 6.9, -195, -55]
    }, // la facciata lunga si allontana dalla pista
    ...[296, 438].map(s => {
      const p = P[Math.round(s / passo)];
      return {
        file: 'passerella-paulricard',
        x: p.x,
        z: p.z,
        y: p.y,
        gira: verso(-p.tx, -p.tz),
        cambio: 180,
        sopra: true,
        ponte: true,
        pianta: [-30, 25, -2, 2]
      };
    })
  ],
  // il palazzo bianco e i box con la torre rotonda, dove li vede il laser: gli assi del modello sono quelli del rettilineo.
  // y: la strada davanti (il palazzo sta su un terrapieno suo)
  brandshatch: ({ punti: P, passo }) => [
    {
      file: 'palazzo-brandshatch',
      x: 72.5,
      z: -29.8,
      y: P[Math.round(40 / passo)].y,
      gira: 0,
      cambio: 200,
      spigoli: [-70, -10, -70, 15.4, 0.6, 15.8, 53.5, 18.5, 53.5, 0, 0, -6]
    },
    {
      file: 'box-brandshatch',
      x: -110.6,
      z: 29.7,
      y: P[0].y,
      gira: Math.PI,
      cambio: 260,
      spigoli: [
        113, -8.9, 93, -5.5, 71, -3, 29, 1.6, -14, 5, -57, 6.9, -100, 8.6, -114, 8.8, -118.4, 10.3, -123, 8,
        -123, -4.3, -111, -4.3, -100, -1.4, -57, -2.8, -14, -4.7, 29, -8.3, 71, -13, 93, -16, 113, -17.7
      ]
    }
  ],
  // i box con la palazzina a punta, dove li vede la foto (il modello ha gli assi del rettilineo), e il ponte pedonale bianco che
  // scavalca il rettilineo d'arrivo e, dopo una piega, la pista che torna indietro: al posto delle due passerelle della mappa
  misano: ({ punti: P, passo }) => [
    {
      file: 'box-misano',
      x: -38,
      z: -30,
      y: P[0].y,
      gira: 0,
      cambio: 260,
      spigoli: [
        -152, 0, -146, 7, -142, 8.7, 152, 8.7, 152, -10, 126, -15, -40, -15, -49, -7, -62, -10, -142, -10,
        -146, -7
      ]
    },
    {
      file: 'ponte-misano',
      x: 136,
      z: 0,
      y: P[Math.round(136 / passo)].y,
      gira: 0,
      cambio: 200,
      sopra: true,
      ponte: [[128, 103]],
      spigoli: [
        -2, -40, 10, -46, 13, -42, 3, -37, 3.5, 51, -9, 118, -11.5, 131, -16, 130, -13.5, 117, -1, 50, -2, 22,
        -13, 22, -13, 18, -2, 18
      ]
    }
  ],
  // i box col tetto curvo, lungo il rettilineo (che nel gioco è girato di 3,2°), e la passerella sulla linea di partenza, al posto
  // di quella della mappa
  magnycours: ({ punti: P, passo }) => [
    {
      file: 'box-magnycours',
      x: 93.53,
      z: -29.21,
      y: P[0].y,
      gira: 0.0552,
      cambio: 260,
      spigoli: [
        -107.5, -1.4, -81.5, -1.4, -81.5, -0.5, 109.3, -0.5, 111.4, -10, 111.4, -25, 109.5, -33, -50, -33,
        -50, -20, -81, -20, -95, -27, -97.4, -27, -97.4, -52.5, -106.6, -52.5
      ]
    },
    {
      file: 'ponte-magnycours',
      x: 201.69,
      z: -11.15,
      y: P[Math.round(202 / passo)].y,
      gira: 0.0552,
      cambio: 200,
      sopra: true,
      ponte: true,
      spigoli: [-2.2, -24, 2.2, -24, 2.2, 31.5, -2.2, 31.5]
    }
  ],
  // la torre azzurra e le due vasche ai suoi piedi, dove sulla mappa ci sono i serbatoi; quella beige più a monte
  interlagos: () => [
    { file: 'torri-interlagos', nome: 'Torre_azzurra', x: -685, z: -47.6, gira: 2.69, cambio: 120 },
    {
      file: 'torri-interlagos',
      nome: 'Vasche',
      x: -685,
      z: -47.6,
      gira: 2.69,
      cambio: 120,
      pianta: [0, 72, 1, 36]
    },
    {
      file: 'torri-interlagos',
      nome: 'Torre_beige',
      centro: [-34.3, 52],
      x: -810,
      z: -544,
      gira: 1.6,
      cambio: 120,
      pianta: [-4, 4, -4, 4]
    }
  ],
  redbullring: () => [
    { file: 'toro', x: 202, z: 424, gira: 2.2, su: 7, cambio: 90, pianta: [-13, 13, -13, 13] }
  ],
  // la facciata sulla piazza, l'opera verso il mare; a sinistra resta l'ala bassa
  monaco: () => [
    {
      file: 'casino-monaco',
      x: 405,
      z: 580,
      gira: 2.335,
      cambio: 150,
      pianta: [-19, 19, -64, 0],
      base: '#cfc4ac'
    }
  ]
};
const fatti = new Map();
export function sitiDi(pista) {
  if (!fatti.has(pista.id)) fatti.set(pista.id, SITI[pista.id]?.(pista) || []);
  return fatti.get(pista.id);
}

// il contorno di un posto sulla mappa
export const fuori = ({ x, z, gira }, a, d) => [
  x + a * Math.cos(gira) + d * Math.sin(gira),
  z - a * Math.sin(gira) + d * Math.cos(gira)
];
export function contorno(s) {
  if (s.arco) {
    const [dentro, via, a] = s.arco,
      q = [];
    for (let k = -6; k <= 6; k++)
      q.push(...fuori(s, Math.sin((k * a) / 6) * via, dentro - Math.cos((k * a) / 6) * via));
    for (let k = 6; k >= -6; k--)
      q.push(...fuori(s, Math.sin((k * a) / 6) * dentro, dentro - Math.cos((k * a) / 6) * dentro));
    return q;
  }
  // contorno a punti, per i palazzi storti rispetto alla pista: x, z, x, z… nelle misure dell'oggetto
  if (s.spigoli) return s.spigoli.flatMap((x, i) => (i % 2 ? [] : fuori(s, x, s.spigoli[i + 1])));
  if (!s.pianta) return null;
  const [a, b, c, d] = s.pianta;
  return [...fuori(s, a, c), ...fuori(s, b, c), ...fuori(s, b, d), ...fuori(s, a, d)];
}
const dentro = (q, x, z) => {
  let si = false;
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2)
    if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i])
      si = !si;
  return si;
};
// i due contorni si toccano? (un punto o il mezzo di un lato dell'uno dentro l'altro)
function toccano(a, b) {
  const uno = (p, q) => {
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      for (const t of [0, 0.25, 0.5, 0.75])
        if (dentro(q, p[i] + (p[j] - p[i]) * t, p[i + 1] + (p[j + 1] - p[i + 1]) * t)) return true;
    }
    return false;
  };
  return uno(a, b) || uno(b, a);
}

// i luoghi della mappa senza quello che gli oggetti sostituiscono. trVia: le tribune tolte (le reti lì davanti restano)
export function faiPosto(pista, L) {
  const vuoti = sitiDi(pista).map(contorno).filter(Boolean);
  if (pista.id === 'monza') vuoti.push(...curveMonza().map(({ m }) => pezzoMonza(m)));
  if (!vuoti.length) return L;
  const libero = q => !vuoti.some(v => toccano(q, v)),
    tribuna = ([x, z, l, f, g]) => {
      const s = { x, z, gira: (g * Math.PI) / 180 };
      return [
        ...fuori(s, -l / 2, -f / 2),
        ...fuori(s, l / 2, -f / 2),
        ...fuori(s, l / 2, f / 2),
        ...fuori(s, -l / 2, f / 2)
      ];
    };
  let ed = (L.ed || []).filter(([, , ...q]) => libero(q));
  // l'ala bassa del Casinò di Monaco
  if (pista.id === 'monaco')
    ed.push([0, 9, 415, 598, 491, 665, 491, 669, 469, 693, 460, 690, 429, 666, 421, 669, 399, 650, 385, 632]);
  // i box di Monza cominciano dietro il podio
  if (pista.id === 'monza')
    ed = ed.map(e => (e[0] === 1 && e[2] === -286 ? [1, e[1], -303, 30, -72, 30, -73, 48, -303, 48] : e));
  return {
    ...L,
    ed,
    tr: (L.tr || []).filter(t => libero(tribuna(t))),
    trVia: (L.tr || []).filter(t => !libero(tribuna(t))),
    ac: (L.ac || []).filter(([q]) => q.length > 24 || libero(q)),
    // (la passerella fatta in Blender al posto di quella della mappa)
    po: (L.po || []).filter(
      ([x, z]) =>
        !sitiDi(pista).some(
          s =>
            s.ponte &&
            [[s.x, s.z], ...(s.ponte.length ? s.ponte : [])].some(q => Math.hypot(x - q[0], z - q[1]) < 15)
        )
    ),
    vuoti: [...vuoti, ...(L.liberi || [])] // liberi: posti senza alberi (il paddock e le vigne dell'Autodromo)
  };
}

// --- la sopraelevata di Monza: due curve di 180 gradi fatte coi sei pezzi (raggio 308 m sul bordo interno)
export const R_MONZA = 308;
export const PASSO = Math.PI / 40;
let pezzi;
export function curveMonza() {
  if (pezzi) return pezzi;
  pezzi = [];
  // (coordinate della prima mappa: ora il rettilineo è girato di 0,7 gradi)
  for (const [curva, cx, cz, da] of [
    [0, 477, 337, -Math.PI / 2],
    [1, -668, 337, Math.PI / 2]
  ])
    for (let k = 0; k < 40; k++) {
      const a = da + (k + 0.5) * PASSO - 0.0127,
        fine = 39 - k;
      pezzi.push({
        curva,
        specchio: fine < 4,
        nome:
          k < 4 ? 'attacco_' + (k + 1) : fine < 4 ? 'attacco_' + (fine + 1) : k % 2 ? 'pieno_a' : 'pieno_b',
        m: {
          x: cx + cz * 0.0127 + R_MONZA * Math.cos(a),
          z: cz - cx * 0.0127 + R_MONZA * Math.sin(a),
          gira: verso(-Math.cos(a), -Math.sin(a))
        }
      });
    }
  return pezzi;
}
const pezzoMonza = m => [
  ...fuori(m, -13, -15),
  ...fuori(m, 13, -15),
  ...fuori(m, 12, 3),
  ...fuori(m, -12, 3)
];
