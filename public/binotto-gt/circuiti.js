// Binotto GT, le piste (docs/binotto-gt.md, «Piste»; scelta del proprietario, 10 dicembre 2026): l'Autodromo Binotto
// e le 13 piste di Binotto Simulator, con la stessa forma (linee vere dei circuiti, public/simulator/geometry.js,
// bacinger/f1-circuits, licenza MIT) e la lunghezza vera. Solo conti: la usano il gioco, la Lobby e il server.
// Salite e discese vere in quote.js (scripts/quote-piste.mjs); chi non c'è resta piana, come l'Autodromo.
import { shapes } from '../simulator/geometry.js?v=89eefaaa57';
import { QUOTE } from './quote.js?v=84d0966da5';
import { FUGHE } from './fughe.js?v=6041c2ffe1';
import { AUTODROMO, costruisciPista } from './pista.js?v=136881bcd0';

// [id, nome, km] nello stesso ordine di Binotto Simulator (simulator/physics.js, TRACKS: è anche il calendario)
const VERE = [
  ['spa', 'Spa-Francorchamps', 7.004],
  ['monza', 'Monza', 5.793],
  ['imola', 'Imola', 4.909],
  ['suzuka', 'Suzuka', 5.807],
  ['canada', 'Canada', 4.361],
  ['melbourne', 'Melbourne', 5.278],
  ['barcellona', 'Barcellona', 4.657],
  ['silverstone', 'Silverstone', 5.891],
  ['hockenheim', 'Hockenheim', 4.574],
  ['nurburgring', 'Nürburgring', 5.148],
  ['interlagos', 'Interlagos', 4.309],
  ['redbullring', 'Red Bull Ring', 4.318],
  ['monaco', 'Monaco', 3.337]
];
export const PISTE = [
  { id: 'autodromo', nome: 'Autodromo Binotto', km: 2.26 },
  ...VERE.map(([id, nome, km], forma) => ({ id, nome, km, forma }))
];
export const PISTA_BASE = 'autodromo';
export const pistaEsiste = id => typeof id === 'string' && PISTE.some(p => p.id === id);
// piste con le salite vere: hanno record nuovi, quelli della pista piana non si confrontano (club-wallet.js, gioco.js)
export const conSalite = id => Object.hasOwn(QUOTE, id);
// giro più veloce possibile (millisecondi): sull'Autodromo 45 secondi (come prima), sulle altre come una media di
// 216 km/h, che nessuno tiene davvero (controllo dei giri sul server e dei record, club-wallet.js)
export function giroMinimo(id) {
  if (!pistaEsiste(id) || id === 'autodromo') return 45000;
  return Math.round((PISTE.find(p => p.id === id).km * 1000 * 1000) / 60);
}
// calendario del campionato: da una pista, le n dopo nell'ordine delle piste (si ricomincia dall'inizio)
export function calendario(da, n) {
  const i = Math.max(
    0,
    PISTE.findIndex(p => p.id === da)
  );
  return Array.from({ length: Math.min(n, PISTE.length) }, (_, k) => PISTE[(i + k) % PISTE.length].id);
}
// punti F1 dal primo al decimo (scelta del proprietario, 10 dicembre 2026)
export const PUNTI_F1 = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const nomePista = id => PISTE.find(p => p.id === id)?.nome || 'Autodromo Binotto';

// tratti in galleria, in metri dal traguardo: quello di Monaco è il tunnel vero, dal Portier alla chicane del porto
const GALLERIE = { monaco: [[595, 950]] };
// corsia dei box vera: dove si entra e dove si torna in pista (metri dal nostro traguardo, negativi prima) e da che lato.
// Misurate sulle foto dal satellite (scripts/fughe-piste.py), a una ventina di metri. A Spa è quella delle gare GT, che
// dopo i box della Formula 1 gira dentro la Source e scende per i box endurance fin quasi all'Eau Rouge: 994 m.
// Monaco non c'è: tra la strada e i muri restano 4 m, la corsia vera sta dietro il muro
const BOX = {
  spa: [-190, 804, 'dx'],
  monza: [-560, 430, 'dx'],
  imola: [-330, 500, 'dx'],
  suzuka: [-350, 330, 'dx'],
  canada: [-270, 480, 'sx'],
  melbourne: [-430, 230, 'dx'],
  barcellona: [-310, 640, 'dx'],
  silverstone: [2790, 3560, 'dx'],
  hockenheim: [-190, 430, 'dx'],
  nurburgring: [-170, 500, 'dx'],
  interlagos: [-420, 560, 'sx'],
  redbullring: [-300, 330, 'dx']
};
// circuiti cittadini: metri tra la strada e i muri, e le vie di fuga più larghe (da, a, lato, metri). A Monaco sono
// quelle vere: il Mirabeau, la chicane del porto e Sainte-Dévote, tutte dritte davanti a chi arriva lungo
const MURI = {
  monaco: {
    metri: 4,
    asfalto: true, // erba non ce n'è: dalla strada ai muri è tutto asfalto
    fughe: [
      [196, 262, 'sx', 11],
      [1112, 1180, 'dx', 14],
      [2508, 2580, 'sx', 14]
    ]
  }
};

const CONTROLLO = 22; // metri tra i punti di controllo: la curva morbida passa da tutti e toglie il tremolio del GPS

// la forma in metri: lunga quanto la pista vera, traguardo all'origine e rettilineo verso +x (come l'Autodromo, così
// tribune e box si mettono allo stesso modo)
export function definizione(id) {
  const info = PISTE.find(p => p.id === id);
  if (!info || info.forma === undefined) return AUTODROMO;
  // il disegno è in un riquadro 1000 × 650 (geometry.js, position); y in giù come z della mappa
  const pt = shapes[info.forma].map(([x, y]) => [x * 1000, y * 650]);
  let giro = 0;
  for (let i = 0; i < pt.length; i++) {
    const a = pt[i],
      b = pt[(i + 1) % pt.length];
    giro += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const k = (info.km * 1000) / giro;
  // punti ogni CONTROLLO metri lungo la linea
  const cont = [];
  let fatto = 0,
    prossimo = 0;
  for (let i = 0; i < pt.length; i++) {
    const a = pt[i],
      b = pt[(i + 1) % pt.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k;
    while (prossimo <= fatto + l && cont.length * CONTROLLO < info.km * 1000 - CONTROLLO / 2) {
      const f = l ? (prossimo - fatto) / l : 0;
      cont.push([(a[0] + (b[0] - a[0]) * f) * k, (a[1] + (b[1] - a[1]) * f) * k]);
      prossimo += CONTROLLO;
    }
    fatto += l;
  }
  // un passaggio di media su tre punti: le curve restano, i dentini no
  const liscio = cont.map((p, i) => {
    const a = cont[(i - 1 + cont.length) % cont.length],
      b = cont[(i + 1) % cont.length];
    return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
  });
  // traguardo all'origine, direzione di partenza verso +x
  const [x0, z0] = liscio[0];
  const avanti = liscio[2];
  const ang = Math.atan2(avanti[1] - z0, avanti[0] - x0);
  const c = Math.cos(-ang),
    s = Math.sin(-ang);
  const punti = liscio.map(([x, z]) => {
    const dx = x - x0,
      dz = z - z0;
    return [Math.round((dx * c - dz * s) * 10) / 10, Math.round((dx * s + dz * c) * 10) / 10];
  });
  return {
    nome: info.nome,
    punti,
    rettilineo: 'auto',
    quote: QUOTE[id],
    gallerie: GALLERIE[id],
    muri: MURI[id],
    fughe: FUGHE[id],
    box: BOX[id]
  };
}

const fatte = new Map();
// la pista pronta (si costruisce una volta per id)
export function pistaDa(id = PISTA_BASE, opzioni) {
  const chiave = id + (opzioni?.soloLinea ? ':linea' : '');
  if (!fatte.has(chiave)) fatte.set(chiave, { id, ...costruisciPista(definizione(id), opzioni) });
  return fatte.get(chiave);
}
