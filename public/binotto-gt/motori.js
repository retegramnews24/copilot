// Binotto GT, i suoni (docs/binotto-gt.md, «Guida nuova»; quelli di prima, suoni.js, restano a Binotto Rally). Rispetta
// il suono spento dell'app (sound-pref.js). Stesso metodo di Sbinno Kart: nessuna nota da
// sintetizzatore, all'avvio si simula il motore scoppio per scoppio e si registrano pezzi a più regimi, col gas aperto e
// chiuso, che il gioco sfuma seguendo i giri. Qui i motori sono a quattro tempi con più cilindri: contano l'ordine degli
// scoppi, i due scarichi (il borbottio del V8 nasce da lì), l'aspirazione, il turbo e il battito del diesel.
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';

const STATI = [1, 0];
const VOLUME = 0.8;

// angoli: quando scoppia ogni cilindro nei due giri del ciclo (0-1); banco: in quale scarico finisce
const pari = n => Array.from({ length: n }, (_, i) => i / n);
// diversi: quanto i cilindri sono diversi tra loro (la ruvidezza)
export const MOTORI = {
  gt: {
    nome: 'sei cilindri',
    diversi: 0.75,
    angoli: pari(6),
    banco: [0, 1, 0, 1, 0, 1],
    regimi: [1100, 2300, 3600, 5000, 6500, 8000, 9250],
    tubi: [1.5, 1.62],
    sbuffo: 0.0021,
    ruvido: 0.35,
    casse: [
      [170, 1.6, 1.1],
      [420, 1.8, 1.2],
      [980, 2, 1.25],
      [2300, 1.8, 0.8],
      [4300, 1.6, 0.35]
    ],
    aria: 0.8,
    grinta: 1.8,
    scoppietta: 1
  },
  // Ferrari 499P: V6 di 3 litri a 120° con due turbo. Tarata misurando un video dell'auto vera (docs/binotto-gt.md, «Hypercar»): la
  // nota più forte è quella di una bancata sola, un tre cilindri, insieme a quella degli scoppi, e in mezzo ce ne sono tante altre,
  // perché i cilindri spingono in modo molto diverso (cilindri: forza e anticipo di ognuno). È quella la voce roca. Sopra i
  // 1.300 Hz i turbo si mangiano le note e resta il soffio (fiato)
  v6t: {
    nome: 'V6 turbo ibrido',
    diversi: 0,
    angoli: pari(6),
    banco: [0, 1, 0, 1, 0, 1],
    // la voce vera: un V6 registrato sopra lo scarico e portato su note e timbro della Ferrari, da fuori (suoni/v6-*.mp3) e
    // dall'abitacolo (suoni/bordo-*.mp3), in quest'ordine: [giri, gas, secondi dell'anello]; docs/binotto-gt.md, «Hypercar». Quella
    // calcolata qui sotto è la riserva, se non si scarica
    registrato: {
      v6: [
        [2600, 1, 2.953846],
        [3600, 1, 3],
        [4500, 1, 2.986667],
        [5500, 1, 2.967273],
        [6400, 1, 3],
        [7200, 1, 3],
        [8000, 1, 3],
        [2600, 0, 2.953846],
        [3600, 0, 3],
        [4700, 0, 2.961702],
        [6200, 0, 2.980645],
        [8000, 0, 3]
      ],
      bordo: [
        [1700, 1, 2.964706],
        [2600, 1, 2.953846],
        [3600, 1, 3],
        [4500, 1, 2.986667],
        [5500, 1, 2.967273],
        [6600, 1, 2.981818],
        [7100, 1, 2.974648],
        [7600, 1, 3],
        [1700, 0, 2.964706],
        [2600, 0, 2.953846],
        [3600, 0, 3],
        [4700, 0, 2.961702],
        [6200, 0, 2.980645],
        [8000, 0, 3]
      ]
    },
    vivo: 0.32, // quanto ogni scoppio è diverso dal precedente
    lungo: 2.6, // secondi di ogni registrazione: più lunga, la ripetizione non si nota
    cilindri: [
      [1.7, -0.02],
      [0.472, 0.0197],
      [0.386, -0.015],
      [0.25, 0.0101],
      [0.404, 0.0104],
      [0.936, -0.0006]
    ],
    torna: 0.365,
    regimi: [1500, 2300, 3200, 4200, 5200, 6100, 7000, 8000],
    tubi: [0.971, 1.45],
    sbuffo: 0.00355,
    ruvido: 0.4,
    fiato: 0.028,
    taglio: 0.304,
    casse: [
      [105, 1.4, 0.68],
      [235, 1.6, 2.16],
      [560, 1.5, 2.43],
      [1150, 1.6, 0.194],
      [2500, 1.6, 0.033]
    ],
    aria: 0.08,
    grinta: 1.96,
    turbo: 0.006,
    scoppietta: 0.9,
    corsa: true // i suoni in più delle hypercar: ingranaggi, elettrico, fischio dei turbo, stacco nelle cambiate, dentro e fuori
  },
  // Aston Martin Valkyrie: V12 di 6,5 litri aspirato a 65°. Ogni bancata è un sei cilindri regolare col suo scarico, e i 65 gradi
  // fanno cadere gli scoppi a coppie, 65 e 55 gradi: sotto l'urlo c'è la nota della bancata (la più forte, tre volte i giri)
  v12: {
    nome: 'V12 aspirato',
    // un V12 a 65° registrato davvero, portato su giri, note e timbro misurati sulla Valkyrie: prima da fuori, poi a bordo
    // (docs/binotto-gt.md). Quella calcolata qui sotto è la riserva, se non si scarica
    registrato: {
      aston: [
        [2000, 1, 3],
        [3200, 1, 3],
        [4400, 1, 3],
        [5200, 1, 3],
        [6000, 1, 3],
        [6700, 1, 3.008955],
        [7300, 1, 2.991781],
        [7900, 1, 3.007595],
        [8400, 1, 3],
        [2000, 0, 3],
        [3200, 0, 3],
        [4500, 0, 2.986667],
        [5500, 0, 3.010909],
        [6500, 0, 2.990769],
        [7300, 0, 2.991781],
        [8400, 0, 3]
      ],
      'aston-bordo': [
        [2000, 1, 3],
        [3200, 1, 3],
        [4400, 1, 3],
        [5200, 1, 3],
        [6000, 1, 3],
        [6700, 1, 3.008955],
        [7300, 1, 2.991781],
        [7900, 1, 3.007595],
        [8400, 1, 3],
        [2000, 0, 3],
        [3200, 0, 3],
        [4500, 0, 2.986667],
        [5500, 0, 3.010909],
        [6500, 0, 2.990769],
        [7300, 0, 2.991781],
        [8400, 0, 3]
      ]
    },
    diversi: 0.3,
    angoli: Array.from({ length: 12 }, (_, i) => (i >> 1) / 6 + (i % 2) * (65 / 720)),
    banco: Array.from({ length: 12 }, (_, i) => i % 2),
    vivo: 0.16,
    lungo: 2.6,
    torna: 0.42,
    regimi: [1500, 2400, 3400, 4500, 5600, 6700, 7600, 8400],
    tubi: [1.02, 1.16],
    sbuffo: 0.0015,
    ruvido: 0.45,
    fiato: 0.03,
    casse: [
      [210, 1.4, 0.9],
      [480, 1.6, 1.4],
      [960, 1.7, 1.5],
      [1900, 1.7, 0.8],
      [3600, 1.5, 0.35]
    ],
    aria: 0.6,
    grinta: 1.7,
    scoppietta: 1,
    corsa: true
  },
  v8: {
    nome: 'V8',
    diversi: 0.5,
    // albero a croce: su ogni bancata gli scoppi non sono a distanza uguale, da qui il «blub blub»
    angoli: pari(8),
    banco: [0, 1, 1, 0, 1, 0, 0, 1],
    regimi: [800, 1700, 2700, 3800, 5000, 6300],
    tubi: [2.3, 2.55],
    sbuffo: 0.0034,
    ruvido: 0.45,
    casse: [
      [85, 1.5, 1.7],
      [190, 1.6, 1.4],
      [430, 1.8, 1],
      [1100, 1.8, 0.55],
      [2600, 1.6, 0.25]
    ],
    aria: 0.6,
    grinta: 2.1,
    scoppietta: 0.8
  },
  tre: {
    nome: 'tre cilindri',
    diversi: 0.35,
    angoli: pari(3),
    banco: [0, 0, 0],
    regimi: [950, 1900, 3000, 4200, 5500, 6800],
    tubi: [1.7],
    sbuffo: 0.0026,
    ruvido: 0.3,
    casse: [
      [210, 2, 1.2],
      [520, 2.2, 1.3],
      [1250, 2.2, 0.9],
      [2900, 2, 0.45]
    ],
    aria: 0.9,
    grinta: 1.2,
    scoppietta: 0
  },
  turbo: {
    nome: 'quattro cilindri turbo',
    diversi: 0.45,
    angoli: pari(4),
    banco: [0, 0, 0, 0],
    regimi: [950, 1900, 3000, 4200, 5500, 6700],
    tubi: [1.9],
    sbuffo: 0.0028,
    ruvido: 0.4,
    casse: [
      [120, 1.6, 1.4],
      [300, 1.8, 1.3],
      [760, 1.8, 0.9],
      [1900, 1.8, 0.4]
    ],
    aria: 0.5,
    grinta: 1.5,
    turbo: 0.05,
    scoppietta: 0.5
  },
  diesel: {
    nome: 'diesel',
    diversi: 0.4,
    angoli: pari(4),
    banco: [0, 0, 0, 0],
    regimi: [800, 1450, 2100, 2850, 3600, 4400],
    tubi: [2.6],
    sbuffo: 0.0038,
    ruvido: 0.35,
    casse: [
      [95, 1.5, 1.5],
      [230, 1.8, 1.1],
      [620, 2, 0.6]
    ],
    aria: 0.35,
    grinta: 1.3,
    turbo: 0.03,
    battito: 0.85, // il ticchettio dell'accensione
    scoppietta: 0
  },
  // Toyota TR010: V6 di 3,5 litri a 90° con due turbo. A 90° gli scoppi cadono uno vicino e uno lontano, 90 e 150 gradi: sotto la nota
  // degli scoppi c'è forte quella di una bancata, ed è la voce cupa e ruvida dell'auto vera
  v6t90: {
    nome: 'V6 biturbo ibrido a 90 gradi',
    // un V6 a 90° registrato davvero, portato sui giri della Toyota: prima da fuori, poi a bordo (docs/binotto-gt.md).
    // Quella calcolata qui sotto è la riserva, se non si scarica
    registrato: {
      toyota: [
        [1900, 1, 3.031587],
        [2900, 1, 2.97932],
        [3900, 1, 3.015374],
        [4800, 1, 3],
        [5600, 1, 3],
        [6400, 1, 3],
        [7100, 1, 3.008458],
        [7800, 1, 3],
        [1900, 0, 3.031587],
        [3000, 0, 3],
        [4200, 0, 3],
        [5400, 0, 3],
        [6600, 0, 3],
        [7800, 0, 3]
      ],
      'toyota-bordo': [
        [1900, 1, 3.031587],
        [2900, 1, 2.97932],
        [3900, 1, 3.015374],
        [4800, 1, 3],
        [5600, 1, 3],
        [6400, 1, 3],
        [7100, 1, 3.008458],
        [7800, 1, 3],
        [1900, 0, 3.031587],
        [3000, 0, 3],
        [4200, 0, 3],
        [5400, 0, 3],
        [6600, 0, 3],
        [7800, 0, 3]
      ]
    },
    diversi: 0.25,
    angoli: [0, 90, 240, 330, 480, 570].map(g => g / 720),
    banco: [0, 1, 0, 1, 0, 1],
    vivo: 0.25,
    lungo: 2.6,
    torna: 0.38,
    regimi: [1500, 2300, 3200, 4200, 5200, 6100, 7000, 7800],
    tubi: [1, 1.3],
    sbuffo: 0.003,
    ruvido: 0.42,
    fiato: 0.03,
    taglio: 0.32,
    casse: [
      [120, 1.4, 0.8],
      [260, 1.6, 1.9],
      [590, 1.5, 2],
      [1200, 1.6, 0.3],
      [2600, 1.6, 0.05]
    ],
    aria: 0.1,
    grinta: 1.9,
    turbo: 0.006,
    scoppietta: 0.9,
    corsa: true
  },
  v8t: {
    nome: 'V8 biturbo',
    // un V8 ad albero piatto registrato davvero sotto sforzo, portato su giri, note e timbro misurati sulla Genesis: prima da fuori,
    // poi a bordo (docs/binotto-gt.md). Quella calcolata qui sotto è la riserva, se non si scarica
    registrato: {
      genesis: [
        [1900, 1, 3.031587],
        [2900, 1, 2.97932],
        [3900, 1, 3.015374],
        [4900, 1, 2.987755],
        [5800, 1, 3],
        [6600, 1, 3],
        [7400, 1, 3],
        [8100, 1, 2.992585],
        [1900, 0, 3.031587],
        [3000, 0, 3],
        [4300, 0, 3.013946],
        [5600, 0, 3],
        [6900, 0, 2.991315],
        [8100, 0, 2.992585]
      ],
      'genesis-bordo': [
        [1900, 1, 3.031587],
        [2900, 1, 2.97932],
        [3900, 1, 3.015374],
        [4900, 1, 2.987755],
        [5800, 1, 3],
        [6600, 1, 3],
        [7400, 1, 3],
        [8100, 1, 2.992585],
        [1900, 0, 3.031587],
        [3000, 0, 3],
        [4300, 0, 3.013946],
        [5600, 0, 3],
        [6900, 0, 2.991315],
        [8100, 0, 2.992585]
      ]
    },
    diversi: 0.2,
    angoli: Array.from({ length: 8 }, (_, i) => i / 8),
    banco: Array.from({ length: 8 }, (_, i) => i % 2),
    vivo: 0.22,
    lungo: 2.6,
    torna: 0.38,
    regimi: [1500, 2300, 3200, 4200, 5200, 6200, 7200, 8100],
    tubi: [1, 1.2],
    sbuffo: 0.003,
    ruvido: 0.42,
    fiato: 0.03,
    taglio: 0.32,
    casse: [
      [130, 1.4, 1],
      [290, 1.6, 1.8],
      [620, 1.5, 1.6],
      [1250, 1.6, 0.4],
      [2600, 1.6, 0.08]
    ],
    aria: 0.1,
    grinta: 1.9,
    turbo: 0.006,
    scoppietta: 0.9,
    corsa: true
  }
};

function caso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function risonanza(f, q, sr) {
  const w = (2 * Math.PI * f) / sr,
    al = Math.sin(w) / (2 * q),
    a0 = 1 + al,
    b0 = al / a0,
    a1 = (-2 * Math.cos(w)) / a0,
    a2 = (1 - al) / a0;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return x => {
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// una registrazione del motore, che si ripete senza stacchi
export function registraMotore(M, giri, gas, sr = 44100, secondi = M.lungo ?? 1.3) {
  const rnd = caso(Math.round(giri) * 7 + gas * 13 + M.angoli.length * 101);
  const ciclo = (120 / giri) * sr, // quattro tempi: due giri
    cicli = Math.max(6, Math.round((secondi * sr) / ciclo)),
    lungo = Math.round(cicli * ciclo),
    coda = Math.round(sr * 0.14),
    N = lungo + 2 * coda;
  // ogni cilindro ha il suo carattere, sempre lo stesso; ogni scoppio è un po' diverso dal precedente
  const indole = M.angoli.map((_, c) => {
    const a = { f: 1 + (rnd() - 0.5) * M.diversi, t: (rnd() - 0.5) * 0.02 * M.diversi };
    return M.cilindri ? { f: M.cilindri[c][0], t: M.cilindri[c][1] } : a;
  });
  const scarichi = M.tubi.map(metri => ({
    scoppi: [],
    k: 0,
    tubo: new Float32Array(Math.max(8, Math.round((sr * 2 * metri) / 560))),
    p: 0,
    lp: 0,
    soffio: 0
  }));
  // vivo: il motore vero non è mai uguale a sé stesso; la spinta va su e giù di continuo, a ondate di qualche ciclo
  let onda0 = 0;
  for (let i = -1; i * ciclo < N; i++) {
    if (M.vivo) onda0 += (rnd() * 2 - 1 - onda0) * 0.35;
    M.angoli.forEach((ang, c) => {
      const s = scarichi[Math.min(M.banco[c], scarichi.length - 1)];
      const vivo =
        (gas ? 0.9 + rnd() * 0.2 : 0.2 + rnd() * 0.32) *
        (M.vivo ? Math.max(0.15, 1 + M.vivo * (1.6 * onda0 + (rnd() * 2 - 1))) : 1); // a gas chiuso scoppi deboli e irregolari
      s.scoppi.push({
        t: (i + ang + indole[c].t + (rnd() - 0.5) * (gas ? 0.004 : 0.012)) * ciclo,
        f: indole[c].f * vivo
      });
    });
  }
  const torna0 = M.torna ?? 0.52;
  const casse = M.casse.map(([f, q, peso]) => ({ via: risonanza(f, q, sr), peso }));
  const bocca = risonanza(260 + giri * 0.03, 1.2, sr),
    ferro = [risonanza(2100, 5, sr), risonanza(3700, 6, sr)],
    ingranaggi = risonanza(Math.min(6000, (giri / 60) * 23), 9, sr);
  const passo = ciclo / M.angoli.length,
    dura = Math.min(M.sbuffo * sr, passo * 0.75),
    apre = dura * 0.09;
  const out = new Float32Array(N);
  let prima = 0,
    dcx = 0,
    dc = 0,
    aspira = 0;
  for (let n = 0; n < N; n++) {
    const bianco = rnd() * 2 - 1;
    let x = 0,
      colpi = 0;
    for (const s of scarichi) {
      while (s.k + 1 < s.scoppi.length && s.scoppi[s.k + 1].t <= n) s.k++;
      let sb = 0;
      // anche la coda dello scoppio prima: ai giri alti si accavallano
      for (let j = Math.max(0, s.k - 1); j <= s.k; j++) {
        const d = n - s.scoppi[j].t;
        if (d >= 0) sb += s.scoppi[j].f * (1 - Math.exp(-d / apre)) * Math.exp(-d / dura);
        if (d >= 0 && d < sr * 0.004) colpi += s.scoppi[j].f * Math.exp(-d / (sr * 0.0007));
      }
      s.soffio += (bianco - s.soffio) * 0.4;
      const torna = s.tubo[s.p];
      s.lp += (torna - s.lp) * 0.32;
      const onda =
        sb * (1 + s.soffio * M.ruvido * (0.6 + 0.6 * gas)) + s.soffio * (M.fiato ?? 0.02) - torna0 * s.lp;
      s.tubo[s.p] = onda;
      s.p = (s.p + 1) % s.tubo.length;
      x += onda;
    }
    x /= Math.sqrt(scarichi.length);
    // aspirazione: risucchio a ogni valvola che apre
    aspira = 0.5 + 0.5 * Math.sin((2 * Math.PI * n) / passo);
    let y = x * 0.35 + (x - prima) * (M.taglio ?? 0.9);
    prima = x;
    for (const c of casse) y += c.via(x) * c.peso;
    y += bocca(aspira * (0.4 + bianco * 0.6)) * M.aria * (gas ? 1 : 0.2);
    y += ingranaggi(bianco) * 0.05;
    if (M.battito)
      y += (ferro[0](colpi * bianco) + 0.7 * ferro[1](colpi * bianco)) * M.battito * (gas ? 1.6 : 2);
    y = Math.tanh(y * (gas ? M.grinta : 0.9));
    dc = y - dcx + 0.996 * dc;
    dcx = y;
    out[n] = dc;
  }
  const giro = new Float32Array(lungo);
  let somma = 0;
  for (let n = 0; n < lungo; n++) {
    let y = out[n + coda];
    const m = n - (lungo - coda);
    if (m >= 0) {
      const a = m / coda;
      y = y * Math.cos((a * Math.PI) / 2) + out[m] * Math.sin((a * Math.PI) / 2);
    }
    giro[n] = y;
    somma += y * y;
  }
  // tutte allo stesso livello, senza picchi tagliati
  let alto = 0;
  for (const y of giro) alto = Math.max(alto, Math.abs(y));
  const k0 = Math.min(0.2 / Math.sqrt(somma / lungo), 0.98 / alto);
  for (let n = 0; n < lungo; n++) giro[n] = Math.max(-1, Math.min(1, giro[n] * k0));
  return giro;
}

// --- gomme e fuori pista, registrati come i motori: anelli da ripetere, tutti allo stesso livello
// caso = numeri a caso sempre uguali, così ogni telefono sente lo stesso suono
const dado = seme => () => {
  seme = (seme + 0x6d2b79f5) | 0;
  let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function anello(out, coda, fs) {
  // sotto i 50 Hz le casse non suonano niente e si perde solo volume
  for (let giro = 0; giro < 2; giro++) {
    let l = 0;
    const k = 1 - Math.exp((-2 * Math.PI * 50) / fs);
    for (let i = 0; i < out.length; i++) out[i] -= l += (out[i] - l) * k;
  }
  const n = out.length - coda,
    giro = out.slice(0, n);
  for (let i = 0; i < coda; i++) {
    const a = ((i / coda) * Math.PI) / 2;
    giro[i] = out[i] * Math.sin(a) + out[n + i] * Math.cos(a);
  }
  let somma = 0,
    alto = 0;
  for (const y of giro) ((somma += y * y), (alto = Math.max(alto, Math.abs(y))));
  const k = Math.min(0.2 / Math.sqrt(somma / n), 0.97 / alto);
  return giro.map(y => y * k);
}
// stridolio: la gomma che striscia vibra intorno a una nota, ma non è mai una nota pulita. Ogni armonica è un fruscio
// stretto e la nota si muove di continuo. Sotto c'è il corpo: la carcassa che brontola un'ottava più in basso e il
// raschio dell'asfalto
export function registraStridio(nota, fs, seme = 1, secondi = 3.4) {
  const r = dado(seme),
    coda = Math.round(fs * 0.2),
    out = new Float32Array(Math.round(fs * secondi) + coda);
  // [quante volte la nota, forza, quanto è larga in Hz]
  const voci = [
      [0.5, 0.5, 30],
      [1, 1, 34],
      [1.03, 0.6, 46],
      [2, 0.42, 60],
      [3, 0.2, 90],
      [4, 0.07, 120]
    ].map(([h, f, largo]) => ({ h, f, k: 1 - Math.exp((-2 * Math.PI * largo) / fs), a: 0, b: 0, g: 0 })),
    corpo = [passa(130, fs), passa(620, fs)];
  for (const v of voci) v.g = v.f * Math.sqrt(voci[1].k / v.k); // stessa forza anche se più larga
  let fase = 0,
    gira = 0,
    ruvido = 0;
  for (let i = 0; i < out.length; i++) {
    gira += (r() * 2 - 1 - gira) * (25 / fs) * 6;
    ruvido += (r() * 2 - 1 - ruvido) * (70 / fs) * 6;
    fase += (2 * Math.PI * nota * (1 + 1.2 * gira + 0.01 * Math.sin((i / fs) * 11.3))) / fs;
    let y = 0;
    for (const v of voci) {
      v.a += (r() * 2 - 1 - v.a) * v.k;
      v.b += (r() * 2 - 1 - v.b) * v.k;
      y += v.g * (v.a * Math.cos(fase * v.h) + v.b * Math.sin(fase * v.h));
    }
    const w = r() * 2 - 1,
      raschio = corpo[1](w) - corpo[0](w);
    out[i] = (y + raschio * 0.11) * (1 + 3 * ruvido);
  }
  return anello(out, coda, fs);
}
// filtro che toglie gli acuti, due volte di fila
function passa(f, fs) {
  const k = 1 - Math.exp((-2 * Math.PI * f) / fs);
  let a = 0,
    b = 0;
  return x => ((a += (x - a) * k), (b += (a - b) * k));
}
// tanti colpetti a caso, ognuno si spegne in fretta: quanti al secondo e quanto durano. Il più forte è raro. Va
// moltiplicato per un rumore: un sasso che gratta non suona nessuna nota (coi colpi intonati sembrava acqua)
function colpetti(quanti, dura, fs, r) {
  const molla = Math.exp(-1 / (fs * dura)),
    sale = 1 - Math.exp(-1 / (fs * dura * 0.12)); // l'attacco non è uno scatto
  let e = 0,
    y = 0;
  return () => {
    e *= molla;
    if (r() < quanti / fs) e += 0.15 + 1.6 * r() ** 5;
    return (y += (e - y) * sale);
  };
}
// ghiaia: sassi che si schiacciano e si spostano sotto le ruote (uno scroscio ruvido e fitto), i più grossi che sbattono
// sotto la scocca, e il rombo sordo delle ruote che affondano
export function registraGhiaia(fs, seme = 2, secondi = 5.3) {
  const r = dado(seme),
    coda = Math.round(fs * 0.3),
    out = new Float32Array(Math.round(fs * secondi) + coda);
  const fini = colpetti(1400, 0.0022, fs, r),
    medi = colpetti(170, 0.008, fs, r),
    grossi = colpetti(13, 0.016, fs, r),
    F = [2600, 420, 1100, 220, 420, 90, 150].map(f => passa(f, fs));
  let onda = 0;
  for (let i = 0; i < out.length; i++) {
    const w = r() * 2 - 1,
      z = r() * 2 - 1;
    onda += (r() * 2 - 1 - onda) * (28 / fs);
    out[i] =
      ((F[0](w) - F[1](w)) * (0.16 + 0.5 * fini()) +
        (F[2](z) - F[3](z)) * (0.12 + 1.5 * medi()) +
        (F[4](w) - F[5](w)) * 3.2 * grossi()) *
        Math.max(0.5, 1 + 14 * onda) +
      F[6](z) * 1.1;
  }
  return anello(out, coda, fs);
}
// erba e terra: quasi tutto basso e sordo. Il rombo del terreno molle, l'erba che struscia e le zolle che battono sotto
export function registraErba(fs, seme = 3, secondi = 5.7) {
  const r = dado(seme),
    coda = Math.round(fs * 0.3),
    out = new Float32Array(Math.round(fs * secondi) + coda);
  const zolle = colpetti(15, 0.026, fs, r),
    terra = colpetti(120, 0.01, fs, r),
    F = [1500, 380, 620, 150, 210, 170].map(f => passa(f, fs));
  let onda = 0,
    buche = 0;
  for (let i = 0; i < out.length; i++) {
    const w = r() * 2 - 1,
      z = r() * 2 - 1;
    onda += (r() * 2 - 1 - onda) * (22 / fs);
    buche += (r() * 2 - 1 - buche) * (45 / fs);
    out[i] =
      (F[0](w) - F[1](w)) * 0.1 * Math.max(0.3, 1 + 18 * onda) +
      (F[2](z) - F[3](z)) * (0.1 + 0.7 * terra()) +
      F[4](w) * 3 * zolle() +
      F[5](z) * 0.95 * Math.max(0.4, 1 + 12 * buche);
  }
  return anello(out, coda, fs);
}

// Sibilo di ingranaggi, motore elettrico e turbo: un anello la cui nota di base è a NOTA_SIBILO, il gioco lo accelera seguendo le
// ruote o i giri. Mai una nota pulita: ogni armonica trema per conto suo e ha intorno un fruscio stretto, come i denti veri
export const NOTA_SIBILO = 1000;
export function registraSibilo(voci, fs, seme = 5, secondi = 2.9) {
  const r = dado(seme),
    coda = Math.round(fs * 0.25),
    out = new Float32Array(Math.round(fs * secondi) + coda),
    // [quante volte la nota, forza, quanto trema in Hz]
    V = voci.map(([h, f, largo]) => ({
      h,
      f,
      k: 1 - Math.exp((-2 * Math.PI * largo) / fs),
      a: 0,
      b: 0,
      fase: r() * 6
    }));
  let gira = 0;
  for (let i = 0; i < out.length; i++) {
    gira += (r() * 2 - 1 - gira) * (9 / fs) * 6;
    let y = 0;
    for (const v of V) {
      v.fase += (2 * Math.PI * NOTA_SIBILO * v.h * (1 + 0.12 * gira)) / fs;
      v.a += (r() * 2 - 1 - v.a) * v.k;
      v.b += (r() * 2 - 1 - v.b) * v.k;
      const forte = 0.75 / Math.sqrt(v.k); // il fruscio pesa quanto la nota, qualunque sia la larghezza
      y += v.f * ((0.7 + forte * v.a) * Math.cos(v.fase) + forte * v.b * Math.sin(v.fase));
    }
    out[i] = y;
  }
  return anello(out, coda, fs);
}
// Quanto suonano e su che nota i sibili di una hypercar. V in m/s, giri del motore, spinta dei turbo 0-1. Da fuori nel video
// dell'auto vera quasi non ci sono: li copre lo scarico, si sente solo un filo in frenata. Dall'abitacolo invece coprono loro il motore
export function sibili({ V, giri, gas, freno, spinta, dentro = false, raggio = 0.35, da = 190 / 3.6 }) {
  const ruota = V / (2 * Math.PI * raggio), // giri della ruota al secondo
    corre = Math.min(1, V / 12);
  // elettrico davanti: frenando ricarica (il fischio più forte), sopra i 190 spinge, se no gira a vuoto; verso la punta smette
  // di spingere. Da dentro nota e forza sono misurate a bordo di un'auto vera: 14,6 Hz per ogni km/h, coi suoi multipli
  const ricarica = freno * Math.min(1, Math.max(0, V - 6) / 20),
    aiuta = gas * Math.min(1, Math.max(0, V - da) / 3) * (1 - 0.6 * Math.min(1, Math.max(0, V - 80) / 9));
  const [vuoto, frena, spinge] = dentro ? [0.13, 0.11, 0.12] : [0.006, 0.045, 0.012];
  return {
    denti: { f: ruota * 40, g: corre * (dentro ? 0.004 : 0.003) * (1 + gas) },
    cambio: { f: (giri / 60) * 17, g: 0.002 * (1 + 2 * gas) },
    elettrico: { f: ruota * 116, g: corre * (vuoto * (1 - 0.75 * gas) + frena * ricarica + spinge * aiuta) },
    turbo: { f: 1300 + 2300 * spinta, g: 0.004 * spinta * spinta }
  };
}

// da un pezzo registrato a un anello di n campioni che si ripete senza stacchi: la fine sfuma nell'inizio, che è alla stessa
// fase del motore. Il primo pezzetto si salta: l'mp3 può aggiungerci un po' di silenzio
export function chiudiAnello(dati, n, sr) {
  const da = Math.round(sr * 0.06),
    coda = Math.min(Math.round(sr * 0.14), dati.length - da - n);
  if (coda < sr * 0.05) throw new Error('registrazione troppo corta');
  const giro = dati.slice(da, da + n);
  for (let i = 0; i < coda; i++) {
    const a = i / coda;
    giro[i] = dati[da + i] * a + dati[da + n + i] * (1 - a);
  }
  return giro;
}

// quanto pesa ogni registrazione ai giri dati: le due vicine, a potenza costante
export function mescola(regimi, giri) {
  const pesi = regimi.map(() => 0),
    g = Math.max(regimi[0], Math.min(regimi.at(-1), giri)),
    i = regimi.findIndex(r => r >= g);
  if (i <= 0) pesi[0] = 1;
  else {
    const a = (g - regimi[i - 1]) / (regimi[i] - regimi[i - 1]);
    pesi[i - 1] = Math.cos((a * Math.PI) / 2);
    pesi[i] = Math.sin((a * Math.PI) / 2);
  }
  return pesi;
}

// Come risponde un tunnel stradale a un colpo secco (il tunnel di Monaco: 18 m tra i muri, soffitto a 6,4 m): prima gli
// echi staccati di soffitto e muri, che rimbalzano avanti e indietro, poi la coda, circa 2 secondi, che diventa sempre
// più cupa perché il cemento si mangia prima gli acuti.
function rimbombo(ctx, secondi = 2.4) {
  const sr = ctx.sampleRate,
    n = Math.round(sr * secondi),
    ir = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let y = 0;
    for (let i = Math.round(sr * 0.012); i < n; i++) {
      const t = i / sr,
        taglio = 0.12 + 0.6 * Math.exp(-t * 3.2);
      y += taglio * (Math.random() * 2 - 1 - y);
      d[i] = (y / Math.sqrt(taglio)) * Math.exp((-6.9 * t) / 2) * Math.min(1, t / 0.05) * 0.5;
    }
    // soffitto (11 m di strada in più) e muri (da una parte e dall'altra, diversi nelle due orecchie)
    for (const [metri, forza] of [
      [11, 0.9],
      [c ? 15 : 21, 0.8]
    ])
      for (let k = 1; k <= 9; k++) {
        const i = Math.round(((metri * k) / 343) * sr);
        for (let j = 0; j < 40 && i + j < n; j++)
          d[i + j] += forza * 0.74 ** k * (k % 2 ? 1 : -1) * Math.exp(-j / (4 + 3 * k)) * 1.6;
      }
  }
  return ir;
}

export function creaSuoni() {
  let tunnel = null,
    chiuso = 0;
  let ctx = null,
    uscita,
    bus,
    motore = null,
    scelto = 'gt',
    gomme,
    terra,
    erba,
    ghiaia,
    turbo,
    rombo,
    livello = 1, // volume scelto nel menu (0-1)
    quanto = { gomme: 1, fuori: 1, cordolo: 1 }, // volume dello stridolio e del fuori pista, rispetto al motore
    acceso = soundAllowed(),
    fermo = false, // gioco in pausa
    marcia = null,
    tagliAt = 0, // quando tocca al prossimo taglio del limitatore
    gasPrima = 0,
    spinta = 0,
    corsa = null, // i sibili delle hypercar, fatti alla prima che si sceglie
    dentro = false,
    cambiava = false,
    trema = 0, // hypercar: i giri e la spinta che ondeggiano, mai fermi
    ondeggia = 0,
    scoppiAt = 0;
  const memo = {};
  const filtro = (tipo, f, q = 0.7) => {
    const b = ctx.createBiquadFilter();
    b.type = tipo;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  function rumore(secondi, colore) {
    const n = Math.round(ctx.sampleRate * secondi),
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      l += (w - l) * colore;
      d[i] = colore < 1 ? (l * 0.6) / Math.sqrt(colore) : w;
    }
    for (let i = 0; i < 2000; i++) d[n - 2000 + i] = d[n - 2000 + i] * (1 - i / 2000) + d[i] * (i / 2000);
    return b;
  }
  function ciclo(buffer, dove) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = buffer;
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(dove);
    s.start(0, Math.random() * buffer.duration);
    return { s, g: g.gain, r: s.playbackRate };
  }
  // le registrazioni si fanno una per volta, per non fermare il gioco, e una volta sola per motore
  function prepara(chi, serie, fatto) {
    const chiave = chi + serie;
    if (memo[chiave]) return fatto(memo[chiave]);
    const M = MOTORI[chi],
      lista = M.regimi.flatMap((giri, i) => STATI.map(gas => ({ giri, gas, i }))),
      voci = [];
    voci.regimi = [M.regimi, M.regimi]; // a gas chiuso e aperto
    const fai = () => {
      const v = lista.shift();
      if (!v) return fatto((memo[chiave] = voci));
      const dati = registraMotore(M, v.giri, v.gas, ctx.sampleRate);
      const buffer = ctx.createBuffer(1, dati.length, ctx.sampleRate);
      buffer.copyToChannel(dati, 0);
      voci.push({ ...v, buffer });
      setTimeout(fai, 0);
    };
    if (!M.registrato) return fai();
    registrate(M, serie)
      .then(v => fatto((memo[chiave] = v)))
      .catch(fai);
  }
  async function registrate(M, serie) {
    const pezzi = M.registrato[serie],
      regimi = [0, 1].map(gas => pezzi.filter(v => v[1] === gas).map(v => v[0]));
    const voci = await Promise.all(
      pezzi.map(async ([giri, gas, secondi]) => {
        const nome = `suoni/${serie}-${giri}-${gas ? 'gas' : 'via'}.mp3`,
          r = await fetch(new URL(nome, import.meta.url).href);
        if (!r.ok) throw new Error(nome + ': ' + r.status);
        const letto = await ctx.decodeAudioData(await r.arrayBuffer()),
          dati = chiudiAnello(letto.getChannelData(0), Math.round(secondi * ctx.sampleRate), ctx.sampleRate),
          buffer = ctx.createBuffer(1, dati.length, ctx.sampleRate);
        buffer.copyToChannel(dati, 0);
        return { giri, gas, i: regimi[gas].indexOf(giri), buffer };
      })
    );
    return Object.assign(voci, { regimi, vere: true });
  }
  function preparaCorsa() {
    if (corsa) return;
    const anelloDa = (voci, seme) => {
      const dati = registraSibilo(voci, ctx.sampleRate, seme),
        b = ctx.createBuffer(1, dati.length, ctx.sampleRate);
      b.copyToChannel(dati, 0);
      return b;
    };
    const f = filtro('lowpass', 5200);
    f.connect(bus);
    corsa = {
      f: f.frequency,
      denti: ciclo(
        anelloDa(
          [
            [1, 1, 45],
            [2, 0.4, 80],
            [3, 0.12, 120],
            [0.5, 0.3, 30]
          ],
          21
        ),
        f
      ),
      cambio: ciclo(
        anelloDa(
          [
            [1, 1, 60],
            [2, 0.2, 110],
            [1.31, 0.55, 70]
          ],
          22
        ),
        f
      ),
      elettrico: ciclo(
        anelloDa(
          [
            [0.5, 0.8, 4],
            [1, 1, 5],
            [1.5, 0.14, 8],
            [2, 0.9, 8],
            [3, 0.45, 12]
          ],
          23
        ),
        f
      ),
      turbo: ciclo(
        anelloDa(
          [
            [1, 1, 120],
            [1.07, 0.8, 140]
          ],
          24
        ),
        f
      )
    };
  }
  function monta(chi) {
    if (MOTORI[chi].corsa) preparaCorsa();
    // da fuori e dall'abitacolo sono due registrazioni diverse: cambiando vista una sfuma nell'altra
    const bordo = !!MOTORI[chi].registrato && dentro,
      serie = Object.keys(MOTORI[chi].registrato ?? { '': 0 });
    prepara(chi, serie[+bordo], voci => {
      if (chi !== scelto) return;
      // vista cambiata mentre si scaricava: serve l'altra (se non è già arrivata)
      if (MOTORI[chi].registrato && bordo !== dentro)
        return motore?.bordo === dentro ? undefined : monta(chi);
      const vecchio = motore;
      const lp = filtro('lowpass', 7000),
        cassa = filtro('peaking', 190, 0.8), // da dentro un po' meno rimbombo
        vol = ctx.createGain();
      vol.gain.value = 0;
      // qui il limitatore spegne e riaccende il motore, a tempo e non a fotogrammi
      const taglio = ctx.createGain();
      const fondo = filtro('highpass', MOTORI[chi].corsa ? 105 : 10, 0.8); // sotto è solo rimbombo, e nel vero non c'è
      lp.connect(fondo).connect(cassa).connect(taglio).connect(vol).connect(bus);
      // hypercar: il suono che torna dall'asfalto e dai muri, o dalla scocca chiusa; senza, sembra uscire da una scatola
      const riflessi = MOTORI[chi].corsa
        ? [
            [0.0063, 520, 0, 0.5],
            [0.021, 1100, 0.42, 0.12],
            [0.049, 800, 0.3, 0]
          ].map(([ritardo, f, fuori, dentro]) => {
            const d = ctx.createDelay(0.1),
              g = ctx.createGain();
            d.delayTime.value = ritardo;
            g.gain.value = 0;
            vol.connect(d).connect(filtro('lowpass', f)).connect(g).connect(bus);
            return { g: g.gain, fuori, dentro };
          })
        : [];
      motore = {
        chi,
        lp,
        cassa: cassa.gain,
        riflessi,
        taglio: taglio.gain,
        vol: vol.gain,
        giri: vecchio?.giri ?? 900,
        regimi: voci.regimi,
        bordo,
        vere: voci.vere,
        voci: voci.map(v => ({ ...v, ...ciclo(v.buffer, lp) }))
      };
      if (vecchio) {
        vecchio.vol.setTargetAtTime(0, ctx.currentTime, 0.04);
        setTimeout(() => vecchio.voci.forEach(v => v.s.stop()), 300);
      }
    });
  }
  const forza = () => (acceso ? VOLUME * livello : 0);
  const alza = () => ctx && uscita.gain.setTargetAtTime(forza(), ctx.currentTime, 0.05);
  // una nota breve (semaforo, settori, giro)
  function nota(t, f, dura, quanto = 0.12, tipo = 'sine') {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(quanto, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(uscita);
    o.start(t);
    o.stop(t + dura + 0.02);
  }
  // colpo secco di aria (scoppiettio, urto, innesto): rumore filtrato che si spegne
  let lastra = 0; // quando è passata l'ultima fuga tra due lastre
  function botto(t, f, forza, dura, q = 1.2) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain(),
      lp = filtro('bandpass', f, q);
    s.buffer = rombo;
    g.gain.setValueAtTime(forza, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dura);
    s.connect(lp).connect(g).connect(bus);
    s.start(t, Math.random());
    s.stop(t + dura + 0.02);
  }
  // limitatore: gli scoppi mancano per un attimo e poi tornano, circa venti volte al secondo; la benzina rimasta scoppia
  // nello scarico. I colpi si mettono in fila poco prima che servano, così il ritmo non dipende dai fotogrammi
  // benzina che scoppia nello scarico caldo: schiocchi secchi e irregolari, ognuno col suo colpo basso, sempre più deboli
  function crepita(t, quanti, dura, forte) {
    const quando = Array.from({ length: quanti + Math.floor(Math.random() * 3) }, () => Math.random() ** 1.5);
    quando[0] = 0;
    for (const q of quando) {
      const f = forte * (0.45 + 0.75 * Math.random()) * (1 - 0.6 * q) * (dentro ? 0.75 : 1),
        k = t + q * dura;
      botto(k, 1300 + Math.random() * 1500, 1.5 * f, 0.014 + Math.random() * 0.02, 0.6);
      botto(k, 190 + Math.random() * 190, 1.3 * f, 0.04 + Math.random() * 0.04, 0.8);
    }
  }
  function batte(t) {
    if (tagliAt < t) tagliAt = t;
    while (tagliAt < t + 0.05) {
      motore.taglio.setTargetAtTime(0.12, tagliAt, 0.003);
      motore.taglio.setTargetAtTime(1, tagliAt + 0.028, 0.003);
      botto(tagliAt + 0.026, 300 + Math.random() * 260, 0.55 + Math.random() * 0.35, 0.03, 0.9);
      tagliAt += 0.046 + Math.random() * 0.006;
    }
  }
  return {
    get contesto() {
      return ctx;
    },
    // dove attaccare altri rumori dell'auto: prendono anche l'eco e il tunnel
    get uscita() {
      return bus;
    },
    get pronto() {
      return !!motore && motore.chi === scelto;
    },
    // al primo tocco o tasto (i browser fanno partire il suono solo dopo un gesto)
    avvia() {
      if (!acceso || fermo) return;
      if (ctx) return void (ctx.state === 'suspended' && ctx.resume());
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      uscita = ctx.createGain();
      uscita.gain.value = forza();
      const limite = ctx.createDynamicsCompressor();
      limite.threshold.value = -12;
      limite.ratio.value = 5;
      limite.attack.value = 0.004;
      uscita.connect(limite).connect(ctx.destination);
      bus = ctx.createGain();
      bus.connect(uscita);
      // aria aperta: quello che torna da muri e tribune
      const eco = ctx.createConvolver(),
        n = Math.round(ctx.sampleRate * 0.6),
        ir = ctx.createBuffer(2, n, ctx.sampleRate),
        ecoVol = ctx.createGain();
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 900; i < n; i++)
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.1)) * 0.5;
      }
      eco.buffer = ir;
      ecoVol.gain.value = 0.12;
      bus.connect(eco).connect(ecoVol).connect(uscita);
      // in galleria: rimbombo dei muri di cemento e bassi che si gonfiano; i volumi li muove galleria()
      const volta = ctx.createConvolver(),
        voltaVol = ctx.createGain(),
        bassi = ctx.createBiquadFilter(),
        bassiVol = ctx.createGain();
      volta.buffer = rimbombo(ctx);
      voltaVol.gain.value = bassiVol.gain.value = 0;
      bus.connect(volta).connect(voltaVol).connect(uscita);
      bassi.type = 'bandpass';
      bassi.frequency.value = 170;
      bassi.Q.value = 0.8;
      bus.connect(bassi).connect(bassiVol).connect(uscita);
      tunnel = { aria: ecoVol.gain, volta: voltaVol.gain, bassi: bassiVol.gain };
      const bianco = rumore(2.3, 1),
        scuro = rumore(2.9, 0.06);
      rombo = rumore(1.7, 0.35);
      const registra = dati => {
        const b = ctx.createBuffer(1, dati.length, ctx.sampleRate);
        b.copyToChannel(dati, 0);
        return b;
      };
      // davanti e dietro stridono con note diverse: si sente quale delle due coppie sta cedendo
      const morbido = filtro('lowpass', 3000);
      morbido.connect(bus);
      gomme = [
        ciclo(registra(registraStridio(660, ctx.sampleRate, 11)), morbido),
        ciclo(registra(registraStridio(530, ctx.sampleRate, 12)), morbido)
      ];
      // più si va forte più il fuori pista si schiarisce: si apre il filtro, la registrazione resta quasi alla sua velocità
      const aperto = filtro('lowpass', 1200, 0.5);
      aperto.connect(bus);
      erba = { ...ciclo(registra(registraErba(ctx.sampleRate)), aperto), f: aperto };
      ghiaia = ciclo(registra(registraGhiaia(ctx.sampleRate)), aperto);
      const ft = filtro('lowpass', 480);
      ft.connect(bus);
      terra = ciclo(scuro, ft);
      const fi = filtro('bandpass', 5000, 14);
      fi.connect(bus);
      turbo = { ...ciclo(bianco, fi), f: fi };
      const q = chiuso;
      chiuso = -1;
      this.galleria(q); // partenza già dentro il tunnel
      monta(scelto);
    },
    // quanto si è dentro un tunnel (0 aria aperta, 1 dentro): uscendo il motore torna subito asciutto, la coda si spegne
    // da sola alle spalle
    galleria(quanto) {
      if (quanto === chiuso) return;
      chiuso = quanto;
      if (!tunnel) return;
      const t = ctx.currentTime;
      tunnel.volta.setTargetAtTime(2.4 * quanto, t, 0.06);
      tunnel.bassi.setTargetAtTime(quanto, t, 0.06);
      tunnel.aria.setTargetAtTime(0.12 * (1 - quanto), t, 0.06);
    },
    veicolo(chi) {
      if (chi === scelto) return;
      scelto = chi;
      marcia = null;
      if (ctx) monta(chi);
    },
    aggiorna(a) {
      if (!ctx || !motore) return;
      const t = ctx.currentTime,
        M = MOTORI[motore.chi],
        V = Math.hypot(a.u, a.v);
      // cambiando il gas si stacca; a bordo della hypercar no: nell'auto vera il motore cala appena, 4 dB per 4 centesimi
      const gas = a.cambio > 0 ? (M.corsa && dentro ? a.gas * 0.75 : 0) : a.gas;
      motore.giri += (a.giri - motore.giri) * 0.45;
      const pesi = motore.regimi.map(r => mescola(r, motore.giri));
      if (M.corsa) {
        trema += (Math.random() * 2 - 1 - trema) * 0.3;
        ondeggia += (Math.random() * 2 - 1 - ondeggia) * 0.05;
      } else trema = ondeggia = 0;
      // la registrazione vera trema già da sé
      const poco = motore.vere ? 0.35 : 1,
        nota = 1 + (0.006 * trema + 0.02 * ondeggia) * poco;
      for (const v of motore.voci) {
        v.g.setTargetAtTime(pesi[v.gas][v.i] * (v.gas ? Math.sqrt(gas) : 0.6 * Math.sqrt(1 - gas)), t, 0.025);
        v.r.setTargetAtTime((motore.giri / v.giri) * nota, t, 0.02);
      }
      motore.vol.setTargetAtTime((0.5 + 0.2 * gas) * (1 + 0.3 * trema * poco), t, M.corsa ? 0.015 : 0.04);
      for (const f of motore.riflessi)
        f.g.setTargetAtTime(dentro ? (motore.vere ? 0 : f.dentro) : f.fuori, t, 0.08);
      motore.lp.frequency.setTargetAtTime(
        M.corsa
          ? motore.vere
            ? 4000 + gas * 6000
            : (M.turbo ? 1100 + gas * 2300 + motore.giri * 0.12 : 1700 + gas * 4600 + motore.giri * 0.25) *
              (dentro ? 0.6 : 1)
          : 1500 + gas * 5500 + motore.giri * 0.25,
        t,
        0.05
      );
      motore.cassa.setTargetAtTime(M.corsa && dentro && !motore.vere ? -1 : 0, t, 0.08);
      if (a.limita > 0) batte(t);
      // turbo: sale in ritardo sul gas e soffia quando lo si lascia
      const meta = gas * Math.min(1, a.giri / 2600);
      spinta += (meta - spinta) * (meta > spinta ? 0.035 : 0.12);
      turbo.g.setTargetAtTime((M.turbo || 0) * spinta * spinta * 9, t, 0.05);
      turbo.f.frequency.setTargetAtTime((2400 + spinta * 4200) * (M.corsa ? 0.6 : 1), t, 0.05);
      if (M.turbo && gasPrima > 0.6 && gas < 0.2 && spinta > 0.55)
        botto(t, M.corsa ? 1700 : 2600, M.turbo * (M.corsa ? 40 : 9), 0.28, 0.8);
      // hypercar: ingranaggi, elettrico e turbo; da dentro si sentono di più
      if (corsa) {
        const S = sibili({
          V,
          giri: motore.giri,
          gas,
          freno: a.freno || 0,
          spinta,
          dentro,
          raggio: a.def?.raggio,
          da: a.def?.ibrido?.da
        });
        // la Valkyrie non ha né elettrico né turbo
        if (!a.def?.ibrido) S.elettrico.g = 0;
        if (!M.turbo) S.turbo.g = 0;
        for (const k in S) {
          corsa[k].g.setTargetAtTime(M.corsa ? S[k].g : 0, t, 0.05);
          corsa[k].r.setTargetAtTime(Math.max(0.05, (S[k].f / NOTA_SIBILO) * nota), t, 0.03);
        }
        corsa.f.setTargetAtTime(dentro ? 11000 : 4600, t, 0.08);
      }
      // cambiata a gas aperto: l'accensione si taglia, il motore dà uno strappo secco e la benzina scoppia nello scarico. In
      // scalata la doppietta: una fila di scoppi più lunga
      if (M.corsa && a.cambio > 0 && !cambiava && marcia > 0 && a.marcia > 0) {
        if (a.marcia > marcia && a.gas > 0.5) {
          motore.taglio.setTargetAtTime(dentro ? 0.6 : 0.18, t, 0.004);
          motore.taglio.setTargetAtTime(1, t + (dentro ? 0.035 : 0.06), 0.006);
          crepita(t + 0.035, 4, 0.2, 1);
        } else if (a.marcia < marcia && V > 8) crepita(t + 0.02, 7, 0.38, 0.8);
      }
      cambiava = a.cambio > 0;
      // cambio: l'innesto si sente appena
      if (marcia !== null && marcia !== a.marcia && (V > 3 || marcia === 0 || a.marcia === 0))
        botto(t, 160, 0.35, 0.07);
      marcia = a.marcia;
      // gas lasciato ai giri alti: benzina che scoppia nello scarico
      if (
        M.scoppietta &&
        gasPrima > 0.6 &&
        gas < 0.1 &&
        a.giri > (a.def?.limitatore || M.regimi.at(-1)) * 0.6 &&
        t - scoppiAt > 0.7
      ) {
        scoppiAt = t;
        for (let k = 0, q = t + 0.04; k < 2 + Math.random() * 4; k++, q += 0.04 + Math.random() * 0.09)
          botto(
            q,
            240 + Math.random() * 380,
            M.scoppietta * (0.5 + Math.random() * 0.8),
            0.05 + Math.random() * 0.05
          );
      }
      gasPrima = gas;
      // gomme: stridono solo sull'asfalto, quando strisciano. Restano sotto il motore
      const corre = Math.min(1, Math.max(V, (a.slitta || 0) * 12) / 10);
      gomme.forEach((g, k) => {
        const due = a.ruote.slice(k * 2, k * 2 + 2).filter(w => w.fondo !== 'erba' && w.fondo !== 'ghiaia');
        const striscia = Math.max(0, ...due.map(w => w.scivola));
        g.g.setTargetAtTime(
          0.36 * quanto.gomme * Math.min(1, striscia * 1.4) ** 0.8 * corre,
          t,
          striscia > 0.05 ? 0.05 : 0.09
        );
        // più si va forte più la nota sale; le ruote che slittano da ferme raschiano più in basso
        g.r.setTargetAtTime(0.82 + 0.22 * Math.min(1, V / 55) + 0.1 * striscia, t, 0.06);
      });
      const quante = tipo => a.ruote.filter(w => w.fondo === tipo).length / 4;
      const passa = Math.min(1, V / 22);
      terra.g.setTargetAtTime(Math.min(1, V / 16) * 0.1, t, 0.05);
      terra.r.setTargetAtTime(0.7 + V / 55, t, 0.05);
      erba.f.frequency.setTargetAtTime(900 + 3600 * Math.min(1, V / 40), t, 0.08);
      erba.g.setTargetAtTime(0.68 * quanto.fuori * Math.sqrt(quante('erba')) * passa, t, 0.07);
      erba.r.setTargetAtTime(0.88 + 0.2 * Math.min(1, V / 50), t, 0.08);
      ghiaia.g.setTargetAtTime(0.63 * quanto.fuori * Math.sqrt(quante('ghiaia')) * passa, t, 0.06);
      ghiaia.r.setTargetAtTime(0.86 + 0.2 * Math.min(1, V / 40), t, 0.08);
      if (quanto.cordolo && a.ruote.some(w => w.fondo === 'cordolo') && V > 5) botto(t, 95, 0.12, 0.05);
      // le fughe tra le lastre del Karussell: un colpo ogni 4 m
      else if (a.ruote.some(w => w.fondo === 'cemento') && V > 5 && t - lastra > 4 / V)
        ((lastra = t), botto(t, 80, 0.2, 0.06));
    },
    urto(forza) {
      if (ctx && rombo && forza > 1)
        botto(ctx.currentTime, 260 + forza * 40, Math.min(3, forza * 0.25), 0.25, 0.6);
    },
    get acceso() {
      return acceso;
    },
    accendi(si) {
      acceso = si;
      if (si) this.avvia();
      alza();
    },
    get volume() {
      return livello;
    },
    regolaVolume(v) {
      livello = Math.max(0, Math.min(1, Number(v) || 0));
      alza();
    },
    // stridolio e fuori pista più forti o più piano (1 = come sono)
    mescola(volumi) {
      quanto = { ...quanto, ...volumi };
    },
    // dall'abitacolo (solo le hypercar: gli altri motori suonano come sempre)
    abitacolo(si) {
      if (dentro === !!si) return;
      dentro = !!si;
      if (motore && MOTORI[scelto].registrato) monta(scelto);
    },
    // chi guarda la corsa non sente il motore della sua auto ferma
    zitto(si) {
      if (!ctx) return;
      bus.gain.setTargetAtTime(si ? 0 : 1, ctx.currentTime, 0.05);
    },
    pausa(si) {
      fermo = si;
      if (si) ctx?.suspend();
      else if (acceso) ctx?.resume();
    },
    segnale(tipo) {
      if (!ctx || !acceso) return;
      const t = ctx.currentTime;
      if (tipo === 'giro') {
        nota(t, 784, 0.16);
        nota(t + 0.14, 1047, 0.22);
      } else if (tipo === 'record')
        [784, 988, 1319].forEach((f, i) => nota(t + i * 0.12, f, 0.3, 0.14, 'triangle'));
      else if (tipo === 'settore') nota(t, 1175, 0.1, 0.06);
      else if (tipo === 'semaforo') nota(t, 440, 0.25, 0.12, 'square');
      else if (tipo === 'via') nota(t, 880, 0.5, 0.14, 'square');
    }
  };
}
