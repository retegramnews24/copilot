// Binotto GT, le piste (docs/binotto-gt.md, «Piste»; scelta del proprietario, 10 dicembre 2026): l'Autodromo Binotto
// e le 13 piste di Binotto Simulator, con la stessa forma (linee vere dei circuiti, public/simulator/geometry.js,
// bacinger/f1-circuits, licenza MIT) e la lunghezza vera. Solo conti: la usano il gioco, la Lobby e il server.
// Salite e discese vere in quote.js (scripts/quote-piste.mjs); chi non c'è resta piana, come l'Autodromo.
// Dal 27 dicembre 2026 anche le due piste lunghe del Nürburgring: intero (Grand Prix e Nordschleife, come la 24 Ore) e
// Nordschleife da sola, misurate sul rilievo laser e sulle foto aeree (nordschleife.js).
import { shapes } from '../simulator/geometry.js?v=89eefaaa57';
import { QUOTE } from './quote.js?v=d4a8a46442';
import { ANELLO } from './nordschleife.js?v=18476417b1';
import { FUGHE } from './fughe.js?v=342d16cfb4';
import { AUTODROMO, costruisciPista } from './pista.js?v=8c1023a2a4';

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
const lunga = id => PISTE.some(p => p.id === id && p.lunga);
export const PISTA_BASE = 'autodromo';
export const pistaEsiste = id => typeof id === 'string' && PISTE.some(p => p.id === id);
// piste con le salite vere: hanno record nuovi, quelli della pista piana non si confrontano (club-wallet.js, gioco.js)
export const conSalite = id => Object.hasOwn(QUOTE, id) || lunga(id);
// giro più veloce possibile (millisecondi): sull'Autodromo 45 secondi (come prima), sulle altre come una media di
// 216 km/h, che nessuno tiene davvero (controllo dei giri sul server e dei record, club-wallet.js)
export function giroMinimo(id) {
  if (!pistaEsiste(id) || id === 'autodromo') return 45000;
  return Math.round((PISTE.find(p => p.id === id).km * 1000 * 1000) / 60);
}
// giri che si possono scegliere in una gara: sulle piste da più di 20 km uno, due o tre (un giro sono 8-12 minuti)
export const giriDi = id => (lunga(id) ? [1, 2, 3] : [3, 5, 10]);
// quanto si aspetta al massimo un giro (millisecondi): 6 minuti, sulle piste lunghe un minuto a chilometro
export const giroMassimo = id => Math.max(6, lunga(id) ? PISTE.find(p => p.id === id).km : 0) * 60000;
// calendario del campionato: da una pista, le n dopo nell'ordine delle piste (si ricomincia dall'inizio). Le due piste
// lunghe non ci sono: una gara sola durerebbe quanto tutto il campionato. Chi parte da lì parte dal Nürburgring GP
export const CALENDARIO = PISTE.filter(p => !p.lunga).map(p => p.id);
export function calendario(da, n) {
  const i = Math.max(0, CALENDARIO.indexOf(lunga(da) ? 'nurburgring' : da));
  return Array.from({ length: Math.min(n, CALENDARIO.length) }, (_, k) => CALENDARIO[(i + k) % CALENDARIO.length]);
}
// punti F1 dal primo al decimo (scelta del proprietario, 10 dicembre 2026)
export const PUNTI_F1 = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const nomePista = id => PISTE.find(p => p.id === id)?.nome || 'Autodromo Binotto';

// tratti in galleria, in metri dal traguardo: quello di Monaco è il tunnel vero, dal Portier alla chicane del porto
const GALLERIE = { monaco: [[1526, 1882]] };
// corsia dei box vera: dove si entra e dove si torna in pista (metri dal nostro traguardo, negativi prima) e da che lato.
// Misurate sulle foto dal satellite (scripts/fughe-piste.py), a una ventina di metri. A Spa è quella delle gare GT, che
// dopo i box della Formula 1 gira dentro la Source e scende per i box endurance fin quasi all'Eau Rouge: 994 m.
// Monaco non c'è: tra la strada e i muri restano 4 m, la corsia vera sta dietro il muro
const BOX = {
  spa: [-172, 822, 'dx'],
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
  redbullring: [-302, 330, 'dx']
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
const VIA_LUNGHE = { 'nurburgring-intero': 82, nordschleife: 27 };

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
  const liscia = stretta.map((p, i) => {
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

// le piste lunghe: i pezzi di nordschleife.js uno dopo l'altro, girati e spostati come le altre (traguardo all'origine,
// partenza verso +x). `mappa` porta dalle coordinate comuni della zona (terreno, edifici, boschi) a quelle della pista
function definizioneLunga({ id, nome, pezzi }) {
  const tutti = { punti: [], quote: [], larga: [], sx: [], dx: [] },
    inizio = {}; // di ogni pezzo, il suo primo punto
  for (const k of pezzi) {
    const a = ANELLO[k];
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
  return {
    nome,
    punti: P.map(([x, z]) => [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s]),
    rettilineo: 'auto',
    quote: dalVia(tutti.quote),
    larga: dalVia(tutti.larga),
    barriere: { sx: dalVia(tutti.sx), dx: dalVia(tutti.dx) },
    fughe: [...fasce('gp', ANELLO.fughe), ...fasce('nord', ANELLO.ghiaia)],
    box: BOX[id],
    mappa: { x0, z0, ang, terreno: ANELLO.terreno }
  };
}

const fatte = new Map();
// la pista pronta (si costruisce una volta per id)
export function pistaDa(id = PISTA_BASE, opzioni) {
  const chiave = id + (opzioni?.soloLinea ? ':linea' : '');
  if (!fatte.has(chiave)) {
    const def = definizione(id);
    fatte.set(chiave, { id, ...costruisciPista(def, opzioni), ...(def.mappa && { mappa: def.mappa }) });
  }
  return fatte.get(chiave);
}
