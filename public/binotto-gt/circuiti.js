// Binotto GT, le piste (docs/binotto-gt.md, «Piste»; scelta del proprietario, 10 dicembre 2026): l'Autodromo Binotto
// e le 13 piste di Binotto Simulator, con la stessa forma (linee vere dei circuiti, public/simulator/geometry.js,
// bacinger/f1-circuits, licenza MIT) e la lunghezza vera. Solo conti: la usano il gioco, la Lobby e il server.
// Salite e discese vere in quote.js (scripts/quote-piste.mjs); quelle dell'Autodromo, inventate, in autodromo.js.
// Dal 27 dicembre 2026 anche le due piste lunghe del Nürburgring: intero (Grand Prix e Nordschleife, come la 24 Ore) e
// Nordschleife da sola, misurate sul rilievo laser e sulle foto aeree (nordschleife.js).
import { veloce } from './veicoli.js?v=dcff0e2d49';
import { shapes } from '../simulator/geometry.js?v=89eefaaa57';
import { QUOTE } from './quote.js?v=adb500ebe3';
import { ANELLO } from './nordschleife.js?v=18476417b1';
import { LEMANS } from './lemans.js?v=5834f55479';
import { LUSAIL } from './lusail.js?v=4c0b22a8a7';
import { AUSTIN } from './austin.js?v=166dd34555';
import { FUJI } from './fuji.js?v=fbfce7b4b9';
import { BAHRAIN } from './bahrain.js?v=078d3d9f8d';
import { PAULRICARD } from './paulricard.js?v=e228a63813';
import { BRANDSHATCH } from './brandshatch.js?v=627ba1d6a0';
import { MISANO } from './misano.js?v=b0da2f2d17';
import { MAGNYCOURS } from './magnycours.js?v=88fcdd1d8c';
import { FUORI } from './fuori-pista.js?v=c69bcbab42';
import { FUGHE } from './fughe.js?v=ece813e441';
import { AUTODROMO } from './autodromo.js?v=1958518afd';
import { costruisciPista } from './pista.js?v=1d5206eb67';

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
  ['nurburgring', 'Nürburgring GP', 5.148],
  ['interlagos', 'Interlagos', 4.309],
  ['redbullring', 'Red Bull Ring', 4.318],
  ['monaco', 'Monaco', 3.337]
];
export const PISTE = [
  { id: 'autodromo', nome: 'Autodromo Binotto', km: 2.26 },
  ...VERE.map(([id, nome, km], forma) => ({ id, nome, km, forma }))
];
// le altre due configurazioni del Nürburgring, subito dopo il GP (scelta del proprietario, 26 dicembre 2026): intero
// (il giro della 24 Ore: GP e Nordschleife) e solo Nordschleife. Non hanno il disegno in geometry.js: linea, quote,
// larghezza e guardrail misurati sul posto (nordschleife.js). `pezzi`: di cosa è fatto il giro; `via`: il traguardo
// (metri dall'inizio del primo pezzo)
PISTE.splice(
  PISTE.findIndex(p => p.id === 'nurburgring') + 1,
  0,
  { id: 'nurburgring-intero', nome: 'Nürburgring intero', km: 25.378, lunga: true, pezzi: ['gp', 'nord'] },
  { id: 'nordschleife', nome: 'Nordschleife', km: 20.832, lunga: true, pezzi: ['t13', 'nord'] }
);
// Le Mans, il circuito della 24 Ore (prima delle piste mancanti del mondiale endurance, richiesta del proprietario, 27
// dicembre 2026): misurato sulle foto aeree e sul rilievo laser francesi (lemans.js)
PISTE.push({ id: 'lemans', nome: 'Le Mans', km: 13.626, lunga: true, pezzi: ['giro'] });
// Lusail, in Qatar (la seconda del mondiale endurance, scelta del proprietario, 27 dicembre 2026): una pista normale con la
// forma in un file suo, perché foto aeree libere non ce ne sono (docs/binotto-gt.md, «Lusail»)
PISTE.push({ id: 'lusail', nome: 'Lusail', km: 5.419, linea: LUSAIL });
// Austin, il Circuit of the Americas (la terza del mondiale endurance, richiesta del proprietario, 27 dicembre 2026): una pista
// normale, ma con larghezza, quote, cordoli e lati misurati (austin.js, scritto da scripts/austin.py)
PISTE.push({ id: 'austin', nome: 'Austin', km: 5.513, linea: AUSTIN.linea });
// Fuji (la quarta del mondiale endurance, richiesta del proprietario, 27 dicembre 2026): come Austin, misurata tutta sulle foto
// aeree e sul rilievo laser (fuji.js, scritto da scripts/fuji.py)
PISTE.push({ id: 'fuji', nome: 'Fuji', km: 4.563, linea: FUJI.linea });
// Bahrain, il circuito di Sakhir (la quinta e ultima del mondiale endurance, richiesta del proprietario, 27 dicembre 2026):
// misurata su una foto dal satellite a 1 m (bahrain.js, scritto da scripts/bahrain.py)
PISTE.push({ id: 'bahrain', nome: 'Bahrain', km: 5.412, linea: BAHRAIN.linea });
// Paul Ricard, Le Castellet (la prima del GT World Challenge Europe, richiesta del proprietario, 27 dicembre 2026): il giro di quel
// campionato, senza la chicane sul Mistral, misurato sulle foto aeree IGN a 20 cm (paulricard.js, scritto da scripts/paulricard.py)
PISTE.push({ id: 'paulricard', nome: 'Paul Ricard', km: 5.771, linea: PAULRICARD.linea });
// Brands Hatch (la seconda del GT World Challenge Europe, 27 dicembre 2026): il giro Grand Prix, misurato sul rilievo laser inglese del
// 2018, dove il riflesso distingue asfalto, ghiaia ed erba (brandshatch.js, scritto da scripts/brandshatch.py)
PISTE.push({ id: 'brandshatch', nome: 'Brands Hatch', km: 3.916, linea: BRANDSHATCH.linea });
// Misano (la terza del GT World Challenge Europe, 27 dicembre 2026): il giro lungo, misurato sulle foto a 20 cm e sul rilievo laser della
// Regione Emilia-Romagna del 2023 (misano.js, scritto da scripts/misano.py)
PISTE.push({ id: 'misano', nome: 'Misano', km: 4.226, linea: MISANO.linea });
// Magny-Cours (la quarta del GT World Challenge Europe, 27 dicembre 2026): misurata sulle foto a 20 cm e sul rilievo laser dell'IGN del
// 2023 (magnycours.js, scritto da scripts/magnycours.py)
PISTE.push({ id: 'magnycours', nome: 'Magny-Cours', km: 4.411, linea: MAGNYCOURS.linea });
const MISURATE = {
  austin: AUSTIN,
  fuji: FUJI,
  bahrain: BAHRAIN,
  paulricard: PAULRICARD,
  brandshatch: BRANDSHATCH,
  misano: MISANO,
  magnycours: MAGNYCOURS
};
const lunga = id => PISTE.some(p => p.id === id && p.lunga);
export const PISTA_BASE = 'autodromo';
export const pistaEsiste = id => typeof id === 'string' && PISTE.some(p => p.id === id);
// piste con le salite: hanno record nuovi, quelli della pista piana non si confrontano (club-wallet.js, gioco.js)
export const conSalite = id =>
  id === PISTA_BASE || Object.hasOwn(QUOTE, id) || Object.hasOwn(MISURATE, id) || lunga(id);
// giro più veloce possibile (millisecondi): sull'Autodromo 45 secondi (come prima), sulle altre come una media di
// 216 km/h, che nessuno tiene davvero (controllo dei giri sul server e dei record, club-wallet.js)
export function giroMinimo(id, auto) {
  // le hypercar vere fanno Le Mans a 240 km/h di media: per loro il minimo è un quinto più basso
  const k = veloce(auto) ? 0.8 : 1;
  if (!pistaEsiste(id) || id === 'autodromo') return 45000 * k;
  return Math.round(((PISTE.find(p => p.id === id).km * 1000 * 1000) / 60) * k);
}
// giri che si possono scegliere in una gara: sulle piste lunghe uno, due o tre (un giro sono 4-12 minuti)
export const giriDi = id => (lunga(id) ? [1, 2, 3] : [3, 5, 10]);
// quanto si aspetta al massimo un giro (millisecondi): 6 minuti, sulle piste lunghe un minuto a chilometro
export const giroMassimo = id => Math.max(6, lunga(id) ? PISTE.find(p => p.id === id).km : 0) * 60000;
// giri su una pista, dalla scelta del campionato (3, 5 o 10): sulle lunghe 1, 2 o 3
export const giriSu = (id, giri) =>
  lunga(id) ? giriDi(id)[Math.max(0, giriDi(PISTA_BASE).indexOf(giri))] : giri;
// le tre configurazioni del Nürburgring: chi crea il campionato sceglie quali metterci, da nessuna a tutte (scelta del
// proprietario, 27 dicembre 2026)
export const NURBURGRING = ['nurburgring', 'nurburgring-intero', 'nordschleife'];
// calendario del campionato: da una pista, le n dopo nell'ordine delle piste (si ricomincia dall'inizio). Le
// configurazioni del Nürburgring scelte ci sono sempre: se non ci arrivano da sole prendono il posto delle ultime gare.
// Senza una scelta c'è il GP, se capita
export function calendario(da, n, scelte = []) {
  const volute = NURBURGRING.filter(id => id === da || (Array.isArray(scelte) && scelte.includes(id))),
    tra = PISTE.map(p => p.id).filter(
      id => !NURBURGRING.includes(id) || (volute.length ? volute.includes(id) : id === 'nurburgring')
    ),
    i = Math.max(0, tra.indexOf(da)),
    giro = tra.map((_, k) => tra[(i + k) % tra.length]),
    dentro = giro.slice(0, n);
  for (const id of volute) {
    if (dentro.includes(id)) continue;
    const via = dentro.findLastIndex(v => !volute.includes(v));
    if (via >= 0) dentro.splice(via, 1, id);
  }
  return giro.filter(id => dentro.includes(id));
}
// punti F1 dal primo al decimo (scelta del proprietario, 10 dicembre 2026)
export const PUNTI_F1 = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const nomePista = id => PISTE.find(p => p.id === id)?.nome || 'Autodromo Binotto';

// tratti in galleria, in metri dal traguardo: quello di Monaco è il tunnel vero, dal Portier alla chicane del porto
const GALLERIE = { monaco: [[1526, 1882]] };
// corsia dei box vera: dove si entra e dove si torna in pista (metri dal nostro traguardo, negativi prima) e da che lato.
// Misurate sulle foto dal satellite (scripts/fughe-piste.py), a una ventina di metri. A Spa è quella delle gare GT, che
// dopo i box della Formula 1 gira dentro la Source, scende per i box endurance e passa a destra dell'Eau Rouge: rientra
// dopo il Raidillon, 1602 m in tutto. Da metà discesa il suo percorso è letto sulla foto: [metro, da, a (dal bordo)].
// Monaco non c'è: tra la strada e i muri restano 4 m, la corsia vera sta dietro il muro
export const BOX = {
  // prettier-ignore
  spa: [-172, 1430, 'dx', [[750, 5, 13], [820, 3, 8.5], [870, 2, 6.5], [910, 2, 6.5], [930, 2.2, 6.8], [942, 2.6, 7.4], [950, 4, 8.6], [970, 8.8, 13.4], [985, 12.6, 17.2], [1000, 15, 19.6], [1020, 14.8, 19.4], [1035, 12.4, 17], [1050, 9.4, 14.2], [1065, 6.7, 11.4], [1080, 4.2, 8.9], [1095, 2, 7], [1110, 1.2, 6.4], [1120, 2, 7.2], [1135, 4.6, 10], [1150, 7.6, 13], [1170, 12.2, 17.4], [1185, 15.2, 19.6], [1200, 16.6, 20.6], [1250, 17.4, 21.2], [1270, 16.9, 20.9], [1300, 14.4, 18.4], [1325, 11.2, 15], [1350, 7, 11], [1368, 3.4, 7.6], [1384, 0, 5], [1400, 0, 3.4], [1430, 0, 1]]],
  monza: [-562, 428, 'dx'],
  imola: [-332, 500, 'dx'],
  suzuka: [-418, 264, 'dx'],
  canada: [-468, 294, 'sx'],
  melbourne: [-392, 268, 'dx'],
  barcellona: [-308, 642, 'dx'],
  silverstone: [-368, 406, 'dx'],
  hockenheim: [-190, 432, 'dx'],
  nurburgring: [-422, 250, 'dx'],
  'nurburgring-intero': [-422, 250, 'dx'],
  interlagos: [-430, 560, 'sx'],
  // Le Mans, letta tutta sulla foto: si entra prima delle chicane Ford e si esce sul lungo curvone prima della Dunlop
  // prettier-ignore
  lemans: [-682, 390, 'dx', [[-682, 0, 0.6], [-642, 0, 4.5], [-596, 1.5, 6.7], [-556, 3, 8.5], [-522, 5, 10.5], [-500, 11, 16.5], [-476, 17, 22.5], [-436, 16, 21.5], [-420, 13.5, 19], [-376, 13.5, 19], [-336, 18, 24], [-296, 18, 24], [-260, 13, 18.5], [-236, 7, 12.5], [-196, 7, 13.5], [200, 7, 13.5], [244, 3, 9], [277, 2.2, 8.5], [310, 0.4, 8], [340, 0, 6], [367, 0, 2.5], [390, 0, 0.6]]],
  // Lusail: di lato è dove passano le Formula 1 ai box (il centro della corsia sta a 14 m dal mezzo della pista); i metri in
  // cui si staccano dalla pista e ci rientrano sono a una ventina di metri
  // prettier-ignore
  lusail: [-470, 330, 'dx', [[-470, 0, 0.6], [-445, 0.5, 6], [-415, 5, 11.4], [165, 5, 11.2], [197, 3.4, 9.6], [227, 0.6, 6.6], [260, 0, 5], [330, 0, 0.6]]],
  // Austin, letta sulla foto: si stacca prima dell'ultima curva, la taglia all'interno, e rientra prima della curva 1
  // prettier-ignore
  austin: [-553, 255, 'sx', [[-553, 0, 0.6], [-528, 0.5, 6.5], [-503, 5, 12], [-423, 5, 12], [-398, 3.6, 10.5], [130, 3.6, 10.5], [150, 1.5, 8.5], [172, 0, 6.5], [240, 0, 2], [255, 0, 0.6]]],
  // Fuji, letta sulla foto: si stacca in fondo al rettilineo, gira larga dietro le frecce rosse e rientra poco prima della curva 1
  // prettier-ignore
  fuji: [-763, 415, 'dx', [[-763, 0, 0.6], [-720, 0, 3], [-690, 0, 4.0], [-483, 0.2, 4.0], [-468, 2.8, 8.3], [-448, 12.2, 17.7], [-428, 19.9, 25.4], [-413, 21.1, 26.1], [-388, 19.4, 24.4], [-363, 13.0, 18.8], [-343, 8.6, 14.8], [-323, 6.9, 12.4], [-300, 6.1, 11.6], [140, 5.4, 10.9], [160, 5.3, 10.8], [200, 1.2, 8.2], [227, 0, 5], [370, 0, 5], [415, 0, 0.6]]],
  // Paul Ricard, letta sulla foto: si entra prima del prato coi riquadri, si esce lungo il muretto e si rientra prima della curva 1
  // prettier-ignore
  paulricard: [-162, 486, 'dx', [[-162, 0, 0.6], [-149, 0.5, 6], [-142, 5, 12], [-128, 18, 27], [-111, 24, 33], [-94, 25, 34], [-64, 21, 30.5], [2, 16, 25], [56, 10.5, 19.5], [112, 5.5, 14.5], [256, 5.5, 14.5], [281, 3.5, 11], [301, 2, 8], [326, 1.3, 6.3], [438, 0.6, 5.5], [461, 0, 3], [486, 0, 0.6]]],
  // Brands Hatch, letta nel rilievo laser: si entra alla fine di Clark Curve, si passa lo spigolo d'erba e si esce lungo il muretto
  // prettier-ignore
  brandshatch: [-371, 160, 'dx', [[-371, 0, 0.6], [-345, 0, 4], [-330, 2.5, 7], [-306, 5, 9.5], [-281, 7, 11.5], [-256, 6, 11], [-226, 4.5, 11], [-6, 3.5, 11.5], [10, 4.5, 11.5], [23, 9.6, 15], [55, 5.6, 11.5], [88, 1.2, 6.5], [120, 0, 3.5], [160, 0, 0.6]]],
  // Misano, letta sulla foto: si stacca tra le curve 14 e 15, passa dietro il murale e segue il muretto. Dopo i box quella vera gira
  // fuori dalla ghiaia e rientra alla curva 3; nel gioco torna in pista sulla piazzola asfaltata prima della curva 1
  // prettier-ignore
  misano: [-415, 272, 'sx', [[-415, 0, 0.6], [-400, 0, 4.5], [-392, 0, 6], [-376, 2.5, 9.5], [-362, 7.5, 12], [-348, 11.5, 16], [-336, 16.5, 21.5], [-326, 20, 25], [-311, 20.5, 25.7], [-301, 19.5, 25.3], [-291, 17.8, 23], [-281, 14.7, 20], [-271, 11.2, 17], [-261, 8.8, 14.5], [-253, 6.5, 13], [-236, 5.2, 12.5], [-216, 4.3, 12.5], [-186, 3.6, 15], [108, 3.4, 15], [118, 5, 16.5], [128, 8, 18], [140, 13.3, 19.5], [225, 14, 19.7], [234, 11, 18.5], [242, 5, 14], [252, 0, 8], [262, 0, 3], [272, 0, 0.6]]],
  // Magny-Cours, letta sulla foto: si stacca prima dell'ultima chicane, gira dietro l'isola coi colori della Francia, segue i box e poi
  // corre accanto alla pista per tutta la curva 1: rientra alla Grande Courbe
  // prettier-ignore
  magnycours: [-89, 622, 'sx', [[-89, 0, 0.6], [-86, 0, 10], [-83, 0, 18], [-80, 3, 24], [-77, 14, 29], [-73, 24, 35.5], [-68, 28.5, 40.5], [-63, 26, 39.5], [-56, 22, 37], [-45, 21, 35.5], [-35, 20, 33], [-27, 16, 29], [-21, 12, 23.5], [-15, 9.5, 18.5], [-9, 7.5, 16.3], [0, 6, 15], [15, 5.7, 17], [205, 5.7, 17], [235, 5.6, 14], [260, 5.6, 13.5], [350, 6, 14], [400, 11, 18], [440, 9.5, 17], [500, 5, 11.5], [550, 8.5, 16], [570, 6.5, 14], [582, 3, 10.5], [592, 1, 6.5], [602, 0, 4], [612, 0, 2], [622, 0, 0.6]]],
  // Bahrain, letta sulla foto: si stacca subito dopo l'ultima curva e rientra piano prima della curva 1
  // prettier-ignore
  bahrain: [-262, 535, 'dx', [[-262, 0, 0.6], [-230, 0, 4], [-205, 0, 6], [-142, 0.2, 6.8], [-120, 2.2, 7.6], [-100, 4, 9], [-78, 5, 10.4], [-60, 5.6, 11], [345, 5.6, 11], [400, 4.6, 10], [437, 2.5, 8.2], [455, 0.6, 7], [480, 0, 5], [505, 0, 2.5], [535, 0, 0.6]]],
  redbullring: [-302, 330, 'dx']
};
// il muretto tra la pista e la corsia dei box, letto sulla foto aerea: da che lato, poi [metro, distanza dal bordo della
// strada, spessore]; morbido: i cuscini in testa e in coda [da, a, colore]. Quello di Spa va dall'uscita della Source a
// prima dell'Eau Rouge; davanti ai box endurance è largo, perché ci stanno le squadre
const MURETTI = {
  // (da dopo l'ultima curva alla fine della corsia, coi muretti delle squadre)
  austin: {
    lato: 1,
    profilo: [
      [-398, 1.4, 0.6],
      [-325, 1.4, 0.6],
      [-315, 1.4, 1.8],
      [120, 1.4, 1.8],
      [130, 1.4, 0.6]
    ],
    morbido: []
  },
  // (prima l'isola di gomme tra le frecce rosse e la corsia, poi il muretto delle squadre)
  fuji: {
    lato: -1,
    profilo: [
      [-408, 9.7, 6],
      [-368, 6.9, 4],
      [-340, 4.9, 1],
      [-315, 4, 1.6],
      [138, 3.5, 1.6],
      [148, 3.4, 0.6]
    ],
    morbido: [[-408, -400, '#c92f2a']]
  },
  // (il muretto delle squadre, sull'isola rosa tra la pista e la corsia)
  // (il muretto delle squadre; prima, il muro tra la pista e il prato coi riquadri)
  paulricard: {
    lato: -1,
    profilo: [
      [-114, 2.4, 0.6],
      [116, 2.6, 1.6],
      [246, 3.4, 1.6],
      [266, 3.6, 0.6]
    ],
    morbido: []
  },
  // (il muretto delle squadre, poi la barriera che divide la pista dall'uscita dei box)
  brandshatch: {
    lato: -1,
    profilo: [
      [-272, 5.6, 0.9],
      [-240, 3.6, 1.1],
      [-150, 2.5, 1.1],
      [2, 2.6, 1.1],
      [12, 4, 0.9],
      [23, 8.8, 0.9],
      [76, 2.2, 0.9]
    ],
    morbido: []
  },
  // (dal murale dopo la curva 15 a tutta la corsia dei box; davanti ai box è largo, con le postazioni delle squadre)
  misano: {
    lato: 1,
    profilo: [
      [-346, 12.3, 0.6],
      [-331, 17.3, 0.6],
      [-321, 19.2, 0.6],
      [-311, 19.7, 0.6],
      [-301, 19, 0.6],
      [-291, 17.3, 0.6],
      [-281, 14.4, 0.6],
      [-271, 10.7, 0.6],
      [-261, 8.2, 0.6],
      [-253, 5.8, 0.6],
      [-236, 4.6, 0.6],
      [-216, 3.7, 0.6],
      [-186, 2.7, 0.6],
      [-140, 2.2, 0.8],
      [-120, 2, 1.4],
      [104, 2, 1.4],
      [112, 2.3, 0.6],
      [120, 3.2, 0.6],
      [128, 5, 0.6],
      [137, 9.3, 0.6],
      [143, 11.5, 0.6],
      [150, 12.2, 0.6],
      [226, 12.6, 0.6]
    ],
    morbido: [[-346, -342, '#c92f2a']]
  },
  // (dalle gomme dietro l'isola alla fine dei box; in mezzo è largo, con le postazioni delle squadre)
  magnycours: {
    lato: 1,
    profilo: [
      [-30, 14, 0.8],
      [-25, 12, 0.8],
      [-20, 9.5, 0.8],
      [-14, 7, 0.8],
      [-8, 4.5, 0.8],
      [0, 2.8, 0.8],
      [10, 2.8, 1.8],
      [205, 2.8, 1.8],
      [212, 3.2, 0.8],
      [231, 3.2, 0.8]
    ],
    morbido: [[-30, 8, '#2f7fb8']]
  },
  bahrain: {
    lato: -1,
    profilo: [
      [-75, 3.4, 0.6],
      [-55, 3.7, 0.6],
      [-45, 3.7, 1.6],
      [335, 3.7, 1.6],
      [345, 3.7, 0.6],
      [385, 3.2, 0.6]
    ],
    morbido: []
  },
  // (con le postazioni delle squadre)
  lemans: {
    lato: -1,
    profilo: [
      [2, 0.5, 4.5],
      [200, 0.5, 4.5],
      [236, 0.4, 2]
    ],
    morbido: [[228, 236, '#eec62f']]
  },
  spa: {
    lato: -1,
    profilo: [
      [375, 0.3, 1],
      [600, 0.3, 1],
      [625, 0.3, 2.6],
      [800, 0.3, 2.6],
      [861, 0.3, 1.7],
      [906, 0.3, 1.4]
    ],
    morbido: [
      [375, 381, '#c92f2a'],
      [891, 907, '#eec62f']
    ]
  }
};
// circuiti cittadini: metri tra la strada e i muri, e le vie di fuga più larghe (da, a, lato, metri). A Monaco sono
// quelle vere: il Mirabeau, la chicane del porto e Sainte-Dévote, tutte dritte davanti a chi arriva lungo
const MURI = {
  monaco: {
    metri: 4,
    asfalto: true, // erba non ce n'è: dalla strada ai muri è tutto asfalto
    fughe: [
      [1086, 1160, 'sx', 11],
      [2044, 2120, 'dx', 14],
      [170, 248, 'sx', 14]
    ]
  }
};

// dove si parte: metri dall'inizio della linea della mappa (che spesso è già il traguardo) alla riga di partenza vera.
// Misurata sulle posizioni delle auto di Formula 1 in griglia e all'inizio di ogni giro (docs/binotto-gt.md, «Traguardo»)
const VIA = {
  spa: -16,
  suzuka: 68,
  canada: 190,
  melbourne: -38,
  silverstone: 3182,
  nurburgring: 250,
  interlagos: 10,
  monaco: -888
};
// piste lunghe: quale punto (uno ogni 8 m) dei loro pezzi è il traguardo
const VIA_LUNGHE = { 'nurburgring-intero': 82, nordschleife: 27, lemans: 3 };

// le due curve con le lastre di cemento della Nordschleife, il Karussell e il piccolo Karussell: metri di `nord`
// (nordschleife.js) dove cominciano e finiscono, da che lato sono (1 sinistra), quanto è inclinato (metri per metro)
// l'asfalto e quanto il cemento, larghezza delle lastre e della cunetta all'interno. Misurate sul rilievo laser e sulle
// foto aeree; entra, esce, scende e sale in pista.js
const BANCHE = [
  {
    da: 11824.8,
    a: 11976.5,
    lato: 1,
    asfalto: 0.135,
    cemento: 0.36,
    largo: 3.1,
    cunetta: 1.3,
    liscia: true,
    entra: [-14, 26],
    esce: [-26, 14],
    scende: 24,
    sale: 26
  },
  {
    da: 16779.5,
    a: 16842.5,
    lato: 1,
    asfalto: 0.14,
    cemento: 0.28,
    largo: 4.4,
    cunetta: 0.5,
    entra: [-40, 10],
    esce: [0, 70],
    scende: 10,
    sale: 12
  }
];
// dove i tifosi scrivono sull'asfalto, guardato sulle foto aeree: metri di `nord` da, a; di lato da, a (parti di mezza
// strada, + sinistra); quanto è fitto (0-1)
const SCRITTE = [
  [1118, 1182, -0.75, 0.6, 0.8],
  [5148, 5202, -0.8, 0.7, 0.8],
  [7268, 7376, 0.1, 0.85, 0.9],
  [11846, 11998, -0.72, 0.1, 1],
  [11845, 11965, 0.26, 0.72, 0.3], // sulle lastre
  [13618, 13692, -0.2, 0.85, 0.9],
  [14640, 14668, -0.5, 0.6, 0.6],
  [14862, 14922, -0.8, 0.7, 0.9],
  [15038, 15098, -0.85, 0.7, 1],
  [15858, 15896, -0.8, 0.5, 0.9],
  [16756, 16846, -0.85, -0.05, 1],
  [17122, 17166, -0.4, 0.85, 0.7],
  // e una ogni tanto per tutto il giro
  [30, 11700, -0.75, 0.75, 0.04],
  [12120, 16700, -0.75, 0.75, 0.05],
  [17200, 19300, -0.75, 0.75, 0.04]
];

const FITTO = 2, // metri tra i punti su cui si ammorbidisce
  CONTROLLO = 8, // metri tra i punti di controllo: la curva morbida passa da tutti
  MORBIDO = 11, // metri: toglie il tremolio del GPS nelle curve strette, che restano dove sono (vedi sotto)
  LARGO = 32; // metri: dove la strada piega poco, se no una curva larga disegnata con pochi punti è uno spigolo

// punti a passo uguale lungo una linea chiusa
function aPasso(linea, metri) {
  const lung = [0];
  for (let i = 0; i < linea.length; i++) {
    const b = linea[(i + 1) % linea.length];
    lung.push(lung[i] + Math.hypot(b[0] - linea[i][0], b[1] - linea[i][1]));
  }
  const totale = lung.at(-1),
    n = Math.round(totale / metri),
    punti = [];
  for (let i = 0, j = 0; i < n; i++) {
    const s = (i * totale) / n;
    while (lung[j + 1] < s) j++;
    const f = (s - lung[j]) / (lung[j + 1] - lung[j] || 1),
      a = linea[j],
      b = linea[(j + 1) % linea.length];
    punti.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return punti;
}
// media pesata coi vicini (campana di larghezza data, in metri), su una linea chiusa
function media(punti, largo) {
  const n = punti.length,
    r = Math.ceil((3 * largo) / FITTO),
    pesi = Array.from({ length: 2 * r + 1 }, (_, k) =>
      Math.exp(-(((k - r) * FITTO) ** 2) / (2 * largo ** 2))
    ),
    somma = pesi.reduce((a, b) => a + b);
  return punti.map((_, i) => {
    let x = 0,
      z = 0;
    for (let k = 0; k <= 2 * r; k++) {
      const p = punti[(i + k - r + n) % n];
      x += p[0] * pesi[k];
      z += p[1] * pesi[k];
    }
    return [x / somma, z / somma];
  });
}

// la forma in metri: lunga quanto la pista vera, traguardo all'origine e rettilineo verso +x (come l'Autodromo, così
// tribune e box si mettono allo stesso modo)
export function definizione(id) {
  const info = PISTE.find(p => p.id === id);
  if (info?.pezzi) return definizioneLunga(info);
  if (!info?.linea && info?.forma === undefined) return AUTODROMO;
  // il disegno è in un riquadro 1000 × 650 (geometry.js, position); y in giù come z della mappa
  const pt = info.linea || shapes[info.forma].map(([x, y]) => [x * 1000, y * 650]);
  let giro = 0;
  for (let i = 0; i < pt.length; i++) {
    const a = pt[i],
      b = pt[(i + 1) % pt.length];
    giro += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const k = (info.km * 1000) / giro;
  const linea = aPasso(
    pt.map(([x, z]) => [x * k, z * k]),
    FITTO
  );
  // una media da sola taglierebbe le curve strette (prima di 10 m: spariva la S dopo il tunnel di Monaco): quello che ha
  // tagliato si misura rifacendo la media, e si rimette
  const morbida = largo => {
    const una = media(linea, largo),
      due = media(una, largo);
    return una.map((p, i) => [2 * p[0] - due[i][0], 2 * p[1] - due[i][1]]);
  };
  const stretta = morbida(MORBIDO),
    larga = morbida(LARGO),
    n = linea.length;
  // di quanto gira la strada nei 40 m prima e dopo: fino a 20 gradi vale la linea larga, da 50 quella stretta
  const piega = stretta.map((p, i) => {
    const a = stretta[(i - 3 + n) % n],
      b = stretta[(i + 3) % n],
      d = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
    return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / 3;
  });
  const quanta = media(
    piega.map((_, i) => {
      let gira = 0;
      for (let j = -20; j <= 20; j++) gira += piega[(i + j + n) % n];
      return [Math.min(1, Math.max(0, (gira - 0.35) / 0.52)), 0];
    }),
    MORBIDO
  );
  // (una linea misurata sulla foto è già pulita: resta com'è)
  const liscia = stretta.map((p, i) => {
    if (MISURATE[id]) return linea[i];
    const q = quanta[i][0];
    return [p[0] * q + larga[i][0] * (1 - q), p[1] * q + larga[i][1] * (1 - q)];
  });
  // traguardo all'origine, direzione di partenza verso +x (60 m prima e 60 dopo)
  const via = Math.round((VIA[id] || 0) / FITTO),
    P = i => liscia[(((via + i) % n) + n) % n];
  const [x0, z0] = P(0);
  const ang = Math.atan2(P(30)[1] - P(-30)[1], P(30)[0] - P(-30)[0]);
  const c = Math.cos(-ang),
    s = Math.sin(-ang);
  const punti = Array.from({ length: Math.round((n * FITTO) / CONTROLLO) }, (_, i) => {
    const [x, z] = P((i * CONTROLLO) / FITTO),
      dx = x - x0,
      dz = z - z0;
    return [Math.round((dx * c - dz * s) * 1000) / 1000, Math.round((dx * s + dz * c) * 1000) / 1000];
  });
  return {
    id,
    nome: info.nome,
    punti,
    rettilineo: 'auto',
    quote: MISURATE[id]?.quote || QUOTE[id],
    larga: MISURATE[id]?.larga,
    gallerie: GALLERIE[id],
    muri: MURI[id],
    fughe: FUGHE[id],
    fuori: MISURATE[id]?.fuori || FUORI[id],
    box: BOX[id],
    muretto: MURETTI[id]
  };
}

// le piste lunghe: i pezzi di nordschleife.js (o il giro di lemans.js) uno dopo l'altro, girati e spostati come le altre (traguardo all'origine,
// partenza verso +x). `mappa` porta dalle coordinate comuni della zona (terreno, edifici, boschi) a quelle della pista
function definizioneLunga({ id, nome, pezzi }) {
  const DATI = id === 'lemans' ? LEMANS : ANELLO,
    tutti = { punti: [], quote: [], larga: [], sx: [], dx: [] },
    inizio = {}; // di ogni pezzo, il suo primo punto
  for (const k of pezzi) {
    const a = DATI[k];
    inizio[k] = tutti.punti.length;
    let x = 0,
      z = 0;
    for (let i = 0; i < a.punti.length; i += 2)
      tutti.punti.push([(x += a.punti[i]) / 100, (z += a.punti[i + 1]) / 100]);
    let q = 0;
    for (const v of a.quote) tutti.quote.push((q += v));
    for (const c of ['larga', 'sx', 'dx']) tutti[c].push(...a[c].map(v => v / 10));
  }
  const n = tutti.punti.length,
    via = VIA_LUNGHE[id],
    dalVia = v => [...v.slice(via), ...v.slice(0, via)],
    P = dalVia(tutti.punti),
    [x0, z0] = P[0],
    ang = Math.atan2(P[8][1] - P[0][1], P[8][0] - P[0][0]),
    c = Math.cos(ang),
    s = Math.sin(ang);
  // le fasce partono dal metro del loro pezzo: diventano punti della pista (uno ogni 2 m) contati dal traguardo
  const fasce = (k, lista) =>
    pezzi.includes(k)
      ? lista.map(([lato, tipo, metri, ...q]) => [
          lato,
          tipo,
          Math.round((((inizio[k] - via + n) % n) * CONTROLLO + metri) / 2) % (n * 4),
          ...q
        ])
      : [];
  const parte = metri => (((((inizio.nord - via) * CONTROLLO + metri) / (n * CONTROLLO)) % 1) + 1) % 1; // metri di `nord` → parte del giro
  return {
    id,
    nome,
    // (lastre e scritte sono sulla Nordschleife)
    ...('nord' in inizio && {
      banche: BANCHE.map(b => ({ ...b, da: parte(b.da), a: parte(b.a) })),
      scritte: SCRITTE.map(([da, a, ...z]) => [parte(da), parte(a), ...z])
    }),
    punti: P.map(([x, z]) => [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s]),
    rettilineo: 'auto',
    quote: dalVia(tutti.quote),
    larga: dalVia(tutti.larga),
    barriere: { sx: dalVia(tutti.sx), dx: dalVia(tutti.dx) },
    fughe:
      DATI === LEMANS
        ? fasce('giro', LEMANS.fughe)
        : [...fasce('gp', ANELLO.fughe), ...fasce('nord', ANELLO.ghiaia)],
    box: BOX[id],
    // luoghi: il nome del suo elenco in luoghi.js
    mappa: { x0, z0, ang, terreno: DATI.terreno, luoghi: DATI === LEMANS ? 'lemans' : 'nordschleife' }
  };
}

const fatte = new Map();
// la pista pronta (si costruisce una volta per id)
export function pistaDa(id = PISTA_BASE) {
  if (!fatte.has(id)) {
    const def = definizione(id);
    fatte.set(id, {
      id,
      ...costruisciPista(def),
      ...(def.mappa && { mappa: def.mappa, scritte: def.scritte })
    });
  }
  return fatte.get(id);
}

// Le piste calcolate pesano da 2 a 12 MB l'una: il gioco, cambiando pista, tiene solo quelle che dice (la più nuova e quella di
// prima). Il server no: stanze diverse corrono su piste diverse e rifarle a ogni messaggio costerebbe
export function tieniPiste(ids) {
  for (const id of fatte.keys()) if (!ids.includes(id)) fatte.delete(id);
}
