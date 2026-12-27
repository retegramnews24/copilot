// Binotto GT, i cordoli (docs/binotto-gt.md, «Cordoli»). Solo conti: li usano la pista (gomme e quote), la scena e le prove.
// Ogni cordolo ha un inizio e una fine in metri dal traguardo, un lato (1 sinistra, -1 destra), una larghezza e un tipo, cioè
// la forma di traverso. Dove una pista è stata misurata sulle foto aeree valgono le misure (cordoli-misure.js); dove no, i
// cordoli si mettono curva per curva con le regole qui sotto e con le misure pubblicate di quel circuito (NOTE).
import { MISURE as LETTE } from './cordoli-misure.js?v=91282a87d7';
import { AUSTIN } from './austin.js?v=166dd34555';
import { BAHRAIN } from './bahrain.js?v=078d3d9f8d';
import { PAULRICARD } from './paulricard.js?v=e228a63813';
import { BRANDSHATCH } from './brandshatch.js?v=627ba1d6a0';
import { MISANO } from './misano.js?v=b0da2f2d17';
import { MAGNYCOURS } from './magnycours.js?v=88fcdd1d8c';
import { FUJI } from './fuji.js?v=fbfce7b4b9';

// (Austin, Fuji, Bahrain, Paul Ricard, Brands Hatch, Misano e Magny-Cours hanno i loro nel loro file; quelli di Brands Hatch sono a occhio)
const MISURE = {
  ...LETTE,
  austin: { cordoli: AUSTIN.cordoli, buio: [], colore: 2.4, certa: true },
  fuji: { cordoli: FUJI.cordoli, buio: [], colore: 2.4, certa: true },
  bahrain: { cordoli: BAHRAIN.cordoli, buio: [], colore: 2.4, certa: true },
  paulricard: { cordoli: PAULRICARD.cordoli, buio: [], colore: 2.4, certa: true },
  brandshatch: { cordoli: BRANDSHATCH.cordoli, buio: [], colore: 2.4, certa: true },
  misano: { cordoli: MISANO.cordoli, buio: [], colore: 2.4, certa: true },
  magnycours: { cordoli: MAGNYCOURS.cordoli, buio: [], colore: 2.4, certa: true }
};

// Forma di traverso: [parte della larghezza (0 bordo della strada, 1 dietro), altezza in metri]. Le prime tre sono quelle
// delle norme FIA per i disegni dei circuiti: «Vallelunga» sale piano fino a 5 cm (interno delle curve), «smussato» sale
// dritto e finisce in piano a 5 cm (interno), «Melbourne» o negativo scende fino a 5 cm sotto la strada (uscita). Il
// doppio negativo scende a 25 e poi a 50 mm (Whiting, FIA); `basso` è l'interno di Barcellona, 25 mm sotto la strada.
export const TIPI = {
  vallelunga: [
    [0, 0],
    [0.35, 0.01],
    [0.7, 0.029],
    [1, 0.05]
  ],
  smussato: [
    [0, 0],
    [0.6, 0.05],
    [1, 0.05]
  ],
  melbourne: [
    [0, 0],
    [0.35, -0.01],
    [0.7, -0.029],
    [1, -0.05]
  ],
  doppio: [
    [0, 0],
    [0.45, -0.025],
    [0.55, -0.025],
    [1, -0.05]
  ],
  basso: [
    [0, 0],
    [0.5, -0.0125],
    [1, -0.025]
  ]
};
// i colori dei blocchi, dove le foto non mostrano rosso e bianco
const COLORI = {
  autodromo: ['#f2c230', '#22242a'], // oro e nero, i colori del circolo
  lemans: ['#4f9bd6', '#f2f0ea', '#e9cf52', '#f2f0ea'],
  spa: ['#d42a24', '#f0c63a'],
  hockenheim: ['#3c9fd0', '#f2f0ea'],
  lusail: ['#7a1c3e', '#f2f0ea'], // bordeaux e bianchi, visti nelle immagini della pista
  monza: ['#d42a24', '#f2f0ea', '#2c7a55', '#f2f0ea'],
  imola: ['#2f8f63', '#f2f0ea'],
  interlagos: ['#3f9a55', '#f3f0c4']
};
const ROSSO = { spa: 0.42 }; // quanta parte di un rosso più un giallo è rossa, dove non sono uguali
// Imola: dentro e in entrata il cordolo ha due strisce per il lungo, bianca verso la strada e rossa dietro, e le teste
// tutte bianche; quelli larghi in uscita sono a denti verdi e bianchi
const A_STRISCE = { imola: q => q.largo < 1.5 };
export const STRISCE = ['#f2f0ea', '#c93a30'];
export const RAMPA = 2; // metri: in testa e in coda il cordolo nasce e muore piano, senza gradino
const DIETRO = 0.3, // dietro un cordolo alto si torna alla quota del prato in 30 cm
  RISALE = 2; // dietro uno che scende il terreno torna alla quota della strada in 2 m

// larghezze quando manca la misura: 2 m in uscita è quella usuale delle piste di Formula 1 (FIA)
const LARGHI = { interno: 1.2, entrata: 1.2, uscita: 2 };
const FORME = { interno: 'vallelunga', entrata: 'vallelunga', uscita: 'melbourne' };

// Misure pubblicate, circuito per circuito: [da, a (metri dal traguardo in cui cade la curva), dove, cambiamenti]; `tutti`
// vale per tutta la pista. Le fonti sono in docs/binotto-gt.md
const NOTE = {
  // l'interno del tornante Adelaide: nel punto più stretto un cordolo largo 1,6 m si ripiegherebbe su se stesso
  magnycours: { curve: [[1793, 1868, 'interno', { largo: 1.2 }]] },
  // Eau Rouge e Raidillon, letti sulla foto a 20 cm: il primo si allarga verso l'uscita fino a quasi 5 m (`larghi`:
  // [metro, larghezza]); `colore`: metri di mezzo giro di colori
  spa: {
    curve: [
      [
        890,
        943,
        'interno',
        {
          tipo: 'doppio',
          colore: 2.09,
          larghi: [
            [898, 0.4],
            [904, 1.7],
            [924, 1.7],
            [932, 2.7],
            [940, 4.7]
          ]
        }
      ],
      [
        944,
        1097,
        'interno',
        {
          tipo: 'doppio',
          colore: 2.5,
          larghi: [
            [977, 1.1],
            [979, 1.5]
          ]
        }
      ],
      [990, 1182, 'uscita', { largo: 1.75, colore: 2.4 }],
      [
        1186,
        1286,
        'uscita',
        {
          colore: 2.38,
          larghi: [
            [1188, 0.4],
            [1194, 1.35],
            [1275, 1.35],
            [1283, 0.4]
          ]
        }
      ]
    ]
  },
  monza: { tutti: { interno: { tipo: 'smussato' } } },
  imola: { curve: [[3372, 3440, 'uscita', { tipo: 'doppio' }]] },
  melbourne: { curve: [[1850, 2020, 'interno', { tipo: 'melbourne' }]] },
  barcellona: { tutti: { interno: { tipo: 'basso' } } },
  redbullring: {
    curve: [
      [2020, 2140, 'uscita', { largo: 1.8 }],
      [3590, 3710, 'uscita', { largo: 1.5 }],
      [3820, 3910, 'uscita', { largo: 1.5 }]
    ]
  },
  // in città i cordoli stanno tra la strada e il muro: stretti
  monaco: { tutti: { interno: { largo: 0.8 }, entrata: { largo: 0.8 }, uscita: { largo: 1 } } }
};

const limita = (v, a, b) => Math.max(a, Math.min(b, v));

// le curve della pista: [{ da, a, lato (1 a sinistra), gira (radianti), raggio, somma(i) }]
export function curveDi(pista) {
  const P = pista.punti,
    n = P.length,
    passo = pista.passo;
  // curvatura media su 14 m: toglie il tremolio della linea
  const c = P.map((_, i) => {
    let t = 0;
    for (let k = -3; k <= 3; k++) t += P[(i + k + n) % n].curva;
    return t / 7;
  });
  const piega = c.map(v => (Math.abs(v) > 1 / 420 ? Math.sign(v) : 0));
  const inizio = piega.findIndex((v, i) => v && piega[(i - 1 + n) % n] !== v);
  if (inizio < 0) return [];
  const curve = [];
  for (let k = 0; k < n;) {
    const v = piega[(inizio + k) % n];
    let j = k;
    while (j < n && piega[(inizio + j) % n] === v) j++;
    if (v) {
      const quante = j - k,
        testa = inizio + k,
        gira = [];
      let tot = 0,
        punta = 0;
      for (let h = 0; h < quante; h++) {
        const q = Math.abs(c[(inizio + k + h) % n]);
        gira.push((tot += q * passo));
        punta = Math.max(punta, q);
      }
      // (raggio sotto i 300 m, come Blanchimont, e almeno 12 gradi: le pieghe più dolci non hanno cordoli)
      if (punta > 1 / 300 && tot > 0.21)
        curve.push({
          da: (inizio + k) * passo,
          a: (inizio + j) * passo,
          lato: v,
          gira: tot,
          raggio: 1 / punta,
          // metri dal traguardo a cui è stata fatta la parte f della curva
          fatta: f => (testa + gira.findIndex(g => g >= f * tot)) * passo
        });
    }
    k = j;
  }
  return curve;
}

// cordoli messi con le regole: all'interno attorno al punto di corda; all'esterno dove l'auto si allarga uscendo, più
// lunghi nelle curve veloci; all'esterno in entrata, corti, solo dove si arriva da un tratto dritto
function daRegole(pista, id) {
  const curve = curveDi(pista),
    note = NOTE[id] || {},
    L = pista.lunghezza,
    tutti = [];
  curve.forEach((q, k) => {
    const prima = curve[(k - 1 + curve.length) % curve.length],
      vel = Math.min(75, Math.sqrt(13 * q.raggio));
    const metti = (dove, lato, da, a) => {
      if (a - da < 8) return;
      const mezzo = (q.da + q.a) / 2,
        nota = (note.curve || []).find(
          ([x, y, d]) => d === dove && [mezzo, mezzo - L].some(s => s >= x && s <= y)
        );
      tutti.push({
        dove,
        lato,
        da,
        a,
        raggio: q.raggio,
        tipo: FORME[dove],
        largo: LARGHI[dove],
        ...note.tutti?.[dove],
        ...nota?.[3]
      });
    };
    metti('interno', q.lato, q.fatta(0.18) - 2, q.fatta(0.85) + 2);
    metti('uscita', -q.lato, q.fatta(0.62), q.fatta(0.97) + limita(vel, 12, 50));
    const libero = (((q.fatta(0.03) - prima.fatta(0.97)) % L) + L) % L;
    if (libero > 70 && q.raggio < 90) metti('entrata', -q.lato, q.fatta(0.03) - 22, q.fatta(0.12) + 2);
  });
  return tutti;
}

const NOMI = ['interno', 'uscita', 'entrata'];
// parte (0-1) del cordolo q coperta da alberi nella foto
function alBuio(q, buio, L) {
  let m = 0;
  for (const [lato, da, a] of buio)
    if (lato === q.lato)
      for (const giro of [-L, 0, L]) m += Math.max(0, Math.min(q.a, a + giro) - Math.max(q.da, da + giro));
  return m / (q.a - q.da);
}
// I cordoli della pista, in ordine, senza sovrapposizioni. Prima quelli misurati; poi quelli delle regole (sulle piste
// misurate solo dove un albero copre la strada nella foto, e all'interno delle
// curve strette se la linea del gioco non è precisa come la foto). Due vicini sullo stesso lato (la fine di una curva e il punto
// di corda dell'altra, in una chicane): comanda l'interno e l'altro si ferma dove comincia lui
export function cordoliDi(pista, id) {
  const L = pista.lunghezza,
    M = MISURE[id],
    note = NOTE[id]?.tutti || {},
    // la nota di una curva sola vale anche sui misurati che ci cadono dentro
    nota = (dove, da, a) => NOTE[id]?.curve?.find(([x, y, d]) => d === dove && da < y && a > x)?.[3],
    veri = (M?.cordoli || []).map(([lato, da, a, largo, d]) => ({
      dove: NOMI[d],
      lato,
      da,
      a,
      tipo: note[NOMI[d]]?.tipo || FORME[NOMI[d]],
      largo,
      misurato: true,
      ...nota(NOMI[d], da, a)
    })),
    regole = daRegole(pista, id).filter(
      q => !M || alBuio(q, M.buio, L) > 0.6 || (!M.certa && q.dove === 'interno' && q.raggio < 60)
    ),
    messi = [];
  regole.sort((a, b) => NOMI.indexOf(a.dove) - NOMI.indexOf(b.dove) || a.da - b.da);
  for (const q of [...veri, ...regole]) {
    let { da, a } = q;
    for (const m of messi)
      for (const giro of [-L, 0, L]) {
        if (m.lato !== q.lato) continue;
        const x = m.da + giro - 0.5,
          y = m.a + giro + 0.5;
        if (a <= x || da >= y) continue;
        // resta il pezzo più lungo
        if (x - da >= a - y) a = x;
        else da = y;
      }
    if (a - da >= 8) messi.push({ ...q, da, a });
  }
  return messi
    .map(q => ({ ...q, da: ((q.da % L) + L) % L, a: (((q.da % L) + L) % L) + q.a - q.da }))
    .sort((a, b) => a.da - b.da);
}

// mette i cordoli sui punti della pista: p.cordoli = { 1: [...], [-1]: [...] } con quelli che toccano il punto o i suoi
// vicini. Sul Karussell (banca liscia) non ce ne sono; dove il muro è vicino si stringono
export function mettiCordoli(pista, id) {
  const { punti: P, passo, lunghezza: L } = pista,
    n = P.length;
  pista.coloreCordoli = MISURE[id]?.colore || 2; // metri di un blocco (circa 2 m sulle piste misurate)
  pista.tinteCordoli = COLORI[id] || ['#d42a24', '#f2f0ea'];
  pista.rossoCordoli = ROSSO[id] || 0;
  for (const p of P) p.cordoli = { 1: null, [-1]: null };
  pista.cordoli = [];
  for (const q of cordoliDi(pista, id)) {
    q.giro = L;
    const i0 = Math.ceil(q.da / passo - 1e-9),
      i1 = Math.floor(q.a / passo + 1e-9),
      dentro = [];
    for (let i = i0; i <= i1; i++) dentro.push(P[i % n]);
    if (dentro.length < 3 || dentro.some(p => p.banca?.liscia)) continue;
    const posto = Math.min(...dentro.map(p => (q.lato > 0 ? p.erbaSx : p.erbaDx))) - 0.3;
    if (posto < 0.4) continue; // nel tornante di Monaco il muro tocca la strada
    if (q.larghi) q.largo = Math.max(...q.larghi.map(l => l[1]));
    q.strisce = !!A_STRISCE[id]?.(q);
    q.stretto = posto;
    q.largo = Math.min(q.largo, posto);
    pista.cordoli.push(q);
    for (const p of dentro) {
      p.cordoli[q.lato] = q;
      p.cordolo = true;
    }
  }
}

// quanto è cresciuto il cordolo a s metri dal traguardo: 0 fuori, 1 dopo la rampa
function cresce(q, s) {
  const v = (((s - q.da) % q.giro) + q.giro) % q.giro,
    lungo = q.a - q.da;
  return v > lungo ? 0 : Math.min(1, v / RAMPA, (lungo - v) / RAMPA);
}
// quanto è largo il cordolo a s metri dal traguardo (`largo` è il punto più largo)
export function largoA(q, s) {
  const T = q.larghi;
  if (!T) return q.largo;
  const v = q.da + ((((s - q.da) % q.giro) + q.giro) % q.giro);
  let i = 0;
  while (i < T.length - 1 && T[i + 1][0] < v) i++;
  const [a, la] = T[i],
    [b, lb] = T[Math.min(i + 1, T.length - 1)],
    t = b > a ? Math.max(0, Math.min(1, (v - a) / (b - a))) : 0;
  return Math.min(q.stretto, la + (lb - la) * t);
}
// altezza e pendenza della forma a una parte f della larghezza
export function profilo(q, f, largo = q.largo) {
  const T = TIPI[q.tipo];
  let i = 1;
  while (i < T.length - 1 && f > T[i][0]) i++;
  const [f0, h0] = T[i - 1],
    [f1, h1] = T[i],
    k = (h1 - h0) / (f1 - f0);
  return { h: h0 + k * (f - f0), k: k / largo };
}

// Di quanto il cordolo alza o abbassa il terreno a `lat` metri dal mezzo (più `avanti` metri oltre il punto p), e quanto
// sale per metro andando verso l'esterno. `sopra`: lì c'è proprio il cordolo, non il terreno dietro
export function rialzo(p, lat, avanti = 0) {
  const q = p.cordoli?.[lat > 0 ? 1 : -1],
    d = Math.abs(lat) - p.mezza;
  if (!q || d <= 0) return FERMO;
  const k = cresce(q, p.s + avanti),
    largo = largoA(q, p.s + avanti);
  if (d <= largo) {
    const f = profilo(q, d / largo, largo);
    return { h: f.h * k, fuori: f.k * k, sopra: k > 0, q };
  }
  const h = TIPI[q.tipo].at(-1)[1] * k,
    lungo = h > 0 ? DIETRO : RISALE,
    t = (d - largo) / lungo;
  return t >= 1 ? FERMO : { h: h * (1 - t), fuori: -h / lungo, sopra: false, q };
}
const FERMO = { h: 0, fuori: 0, sopra: false };
// quanto è largo il cordolo in quel punto, 0 se non c'è
export const largoCordolo = (p, lato) => (p.cordoli?.[lato] ? largoA(p.cordoli[lato], p.s) : 0);
