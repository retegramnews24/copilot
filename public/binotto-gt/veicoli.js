// Binotto GT, i veicoli (docs/binotto-gt.md, «Guida nuova»). Solo numeri: ogni veicolo ha peso, trazione, motore,
// marce, gomme e molle suoi; la guida (guida.js) è la stessa per tutti. Li legge anche il server (nomi e record).
// sagoma: metri dal centro al muso e alla coda, e larghezza senza specchietti (urti tra le auto, contatti.js).
const base = {
  retro: 3.2,
  rendimento: 0.88,
  minimo: 900,
  presa: 1.2,
  dietro: 1.04, // quanta presa in più hanno le gomme dietro
  picco: 0.13, // deriva in radianti a cui la gomma tiene di più
  cala: 0.12, // quanta presa perde la gomma quando striscia
  davanti: 0, // parte della spinta sulle ruote davanti (0 = trazione dietro, 1 = davanti)
  deportanza: 0, // spinta dell'aria verso il basso
  sterzoMax: 0.6,
  prontezza: 1, // quanto è svelto il volante
  tetto: 0.6, // angolo di traverso oltre il quale il muso torna indietro (radianti)
  rollioDavanti: 0.58,
  ripartizione: 0.64,
  frenata: 1.2,
  cambiata: 0.16
};
export const VEICOLI = {
  gt: {
    ...base,
    nome: 'Porsche GT3',
    detto: 'veloce e precisa',
    guida: { frenaGira: 1.3, scivolata: 0.3, peso: 0.7 }, // scelti dal proprietario
    massa: 1300,
    inerzia: 1900,
    a: 1.24,
    b: 1.26,
    carreggiata: 1.62,
    altezza: 0.44,
    raggio: 0.33,
    presa: 1.3,
    dietro: 1.06,
    deportanza: 1.1,
    cx: 0.74,
    coppia: [
      [900, 270],
      [2500, 380],
      [4500, 455],
      [6200, 450],
      [7400, 400],
      [8000, 350]
    ],
    limitatore: 8000,
    rapporti: [3.1, 2.2, 1.68, 1.34, 1.1, 0.92],
    finale: 3.75,
    frenata: 1.35,
    molle: { affonda: 0.022, piega: 0.028, becco: 4.2, rollio: 4.4, smorza: 0.55 },
    motore: 'gt',
    occhi: [0.325, 0.98, -0.1], // di chi guida, nel modello
    plancia: [0, 0, 0.13], // la telecamera della vista cruscotto, rispetto agli occhi
    cofano: [0, 1.13, 0.7], // la telecamera della vista cofano, nelle misure del modello: al centro, appena davanti al parabrezza
    volante: 0.23, // inclinazione, già nella forma
    sagoma: { davanti: 2.4, dietro: 2.38, largo: 2.02 }, // splitter, ala e fianchi della GT nuova
    alto: 1 // altezza rispetto alla GT, per le viste da fuori
  },
  muscle: {
    ...base,
    nome: 'Muscle car',
    detto: 'tanta potenza, scoda subito',
    massa: 1650,
    inerzia: 2750,
    a: 1.25,
    b: 1.5,
    carreggiata: 1.6,
    altezza: 0.54,
    raggio: 0.35,
    presa: 1.08,
    dietro: 0.98,
    picco: 0.16,
    cala: 0.08,
    cx: 0.95,
    coppia: [
      [700, 480],
      [2000, 590],
      [3500, 640],
      [4800, 600],
      [5800, 500],
      [6300, 400]
    ],
    limitatore: 6300,
    minimo: 750,
    rapporti: [2.9, 1.95, 1.4, 1.05, 0.85],
    finale: 3.3,
    prontezza: 0.8,
    tetto: 0.75,
    frenata: 1.05,
    ripartizione: 0.68,
    cambiata: 0.26,
    molle: { affonda: 0.06, piega: 0.095, becco: 2.6, rollio: 2.6, smorza: 0.35 },
    motore: 'v8',
    occhi: [0.4, 1.09, -0.22],
    plancia: [0, 0, 0.06],
    cofano: [0, 1.2, 0.5],
    volante: 0.295, // la forma del volante è già inclinata: serve per farlo girare sul suo perno
    sagoma: { davanti: 2.18, dietro: 2.53, largo: 1.84 },
    alto: 1.06
  },
  utilitaria: {
    ...base,
    nome: 'Utilitaria',
    detto: 'lenta ma agilissima, tira davanti',
    guida: { peso: 0.75 },
    massa: 850,
    inerzia: 850,
    a: 0.88,
    b: 1.32,
    carreggiata: 1.4,
    altezza: 0.53,
    raggio: 0.28,
    presa: 1.12,
    dietro: 1,
    davanti: 1,
    cx: 0.72,
    coppia: [
      [900, 85],
      [2500, 118],
      [4200, 135],
      [5800, 128],
      [6800, 108]
    ],
    limitatore: 6800,
    rapporti: [3.5, 2.1, 1.45, 1.1, 0.88],
    finale: 4.1,
    prontezza: 1.25,
    frenata: 1.05,
    ripartizione: 0.72,
    rollioDavanti: 0.45,
    molle: { affonda: 0.05, piega: 0.085, becco: 3, rollio: 3, smorza: 0.42 },
    motore: 'tre',
    occhi: [0.33, 1.13, -0.2],
    plancia: [0, 0, 0.2],
    cofano: [0, 1.1, 0.78],
    sagoma: { davanti: 1.61, dietro: 1.88, largo: 1.7 },
    alto: 1.22
  },
  berlina: {
    ...base,
    nome: 'Berlina',
    detto: 'stabile, spinge su tutte le ruote',
    guida: { peso: 0.7 },
    massa: 1600,
    inerzia: 2700,
    a: 1.3,
    b: 1.5,
    carreggiata: 1.6,
    altezza: 0.54,
    raggio: 0.33,
    presa: 1.17,
    dietro: 1.08,
    davanti: 0.4,
    deportanza: 0.3,
    cx: 0.72,
    coppia: [
      [900, 190],
      [1800, 400],
      [4500, 430],
      [5800, 370],
      [6700, 290]
    ],
    limitatore: 6700,
    rapporti: [3.4, 2.15, 1.5, 1.15, 0.92, 0.77],
    finale: 3.7,
    prontezza: 0.92,
    tetto: 0.5,
    frenata: 1.15,
    molle: { affonda: 0.035, piega: 0.055, becco: 3.2, rollio: 3.2, smorza: 0.5 },
    motore: 'turbo',
    occhi: [0.37, 1.11, -0.2],
    plancia: [0, 0, 0.2],
    cofano: [0, 1.24, 0.6],
    sagoma: { davanti: 2.18, dietro: 2.57, largo: 1.9 },
    alto: 1.15
  },
  furgone: {
    ...base,
    nome: 'Furgone',
    detto: 'pesante, si piega, ci vuole anticipo',
    massa: 2300,
    inerzia: 4900,
    a: 1.22,
    b: 1.48,
    carreggiata: 1.62,
    altezza: 0.84,
    raggio: 0.36,
    presa: 0.94,
    dietro: 1.04,
    picco: 0.17,
    cx: 1.9,
    coppia: [
      [800, 260],
      [1600, 420],
      [2800, 430],
      [3600, 370],
      [4400, 260]
    ],
    limitatore: 4400,
    minimo: 780,
    rapporti: [4.0, 2.35, 1.5, 1.1, 0.82],
    finale: 3.9,
    prontezza: 0.65,
    tetto: 0.5,
    frenata: 0.88,
    cambiata: 0.32,
    molle: { affonda: 0.055, piega: 0.15, becco: 2.2, rollio: 2.0, smorza: 0.36 },
    motore: 'diesel',
    occhi: [0.42, 1.62, 0.78],
    plancia: [0, 0, 0.2],
    cofano: [0, 1.75, 2], // muso quasi dritto: da qui il cofano non si vede, solo la strada
    sagoma: { davanti: 2.27, dietro: 2.67, largo: 2.04 },
    alto: 1.75
  },
  // hypercar del mondiale di durata (docs/binotto-gt.md, «Hypercar»): 500 kW e peso del regolamento
  f499: {
    ...base,
    nome: 'Ferrari 499P',
    detto: 'velocissima, incollata nelle curve veloci',
    trazione: 'ibrida', // dietro, e davanti col motore elettrico sopra i 190 km/h (fisica-pista.js)
    guida: { frenaGira: 1.3, scivolata: 0.3, peso: 0.7 },
    massa: 1150, // 1.030 kg di regolamento, più chi guida e un po' di carburante
    inerzia: 1850,
    a: 1.6,
    b: 1.548,
    carreggiata: 1.64,
    altezza: 0.36,
    raggio: 0.35,
    presa: 1.3,
    dietro: 1.06,
    deportanza: 3.4, // carico e resistenza tarati sulle qualifiche vere (docs/binotto-gt.md, «Hypercar»)
    cx: 0.95,
    coppia: [
      [1500, 420],
      [3000, 640],
      [4500, 760],
      [5500, 780],
      [6500, 795],
      [7300, 742],
      [8000, 640]
    ],
    limitatore: 8000,
    rapporti: [2.35, 1.92, 1.6, 1.35, 1.15, 0.98, 0.84], // prima lunga: la spinta da fermo è quella che la gomma regge
    finale: 3.6,
    cambiata: 0.08,
    frenata: 1.6,
    molle: { affonda: 0.016, piega: 0.018, becco: 4.8, rollio: 5, smorza: 0.6 },
    motore: 'v6t',
    occhi: [0.144, 0.8, 0.15],
    plancia: [0, 0.01, 0.2],
    cofano: [0, 1.08, 0.85],
    volante: 0.0997,
    campanatura: [0.0524, 0.0401], // ruote inclinate davanti e dietro (radianti): nel modello sono dritte
    sagoma: { davanti: 2.53, dietro: 2.52, largo: 2.03 },
    alto: 0.96
  },
  valkyrie: {
    ...base,
    nome: 'Aston Martin Valkyrie',
    detto: 'V12 senza elettrico, tutta la spinta dietro',
    guida: { frenaGira: 1.3, scivolata: 0.3, peso: 0.7 },
    massa: 1150, // come la Ferrari: 1.030 kg di regolamento, più chi guida e un po' di carburante
    inerzia: 1850,
    a: 1.64, // passo 3,138 m: un po' più peso dietro, dove sta il V12
    b: 1.498,
    carreggiata: 1.629,
    altezza: 0.36,
    raggio: 0.354,
    presa: 1.3,
    dietro: 1.06,
    deportanza: 3.25, // in qualifica le vere prendono circa lo 0,4% (docs/binotto-gt.md, «Hypercar»)
    cx: 0.97,
    coppia: [
      [1500, 380],
      [3000, 560],
      [4500, 690],
      [5800, 745],
      [6900, 757],
      [7700, 705],
      [8400, 612]
    ],
    limitatore: 8400, // stima: il motore stradale arriva a 11.100, per le corse è abbassato ma nessuno dice a quanto
    rapporti: [2.35, 1.92, 1.6, 1.35, 1.15, 0.98, 0.84],
    finale: 3.82,
    cambiata: 0.08,
    frenata: 1.6,
    molle: { affonda: 0.016, piega: 0.018, becco: 4.8, rollio: 5, smorza: 0.6 },
    motore: 'v12',
    occhi: [0.205, 0.84, 0.338],
    plancia: [0, 0, 0.2],
    cofano: [0, 1.08, 1.1],
    volante: Math.PI / 10, // il volante è inclinato di 18 gradi
    campanatura: [0.0349, 0.0209],
    sagoma: { davanti: 2.75, dietro: 2.26, largo: 2.01 },
    alto: 1.13
  },
  toyota: {
    ...base,
    nome: 'Toyota TR010 Hybrid',
    detto: 'ibrida, la più forte dove ci sono tante curve',
    trazione: 'ibrida', // come la Ferrari: dietro, e davanti col motore elettrico sopra i 190 km/h
    guida: { frenaGira: 1.3, scivolata: 0.3, peso: 0.7 },
    massa: 1150, // come le altre: peso di regolamento, più chi guida e un po' di carburante
    inerzia: 1850,
    a: 1.644, // misure del modello: passo 3,143 m
    b: 1.499,
    carreggiata: 1.634,
    altezza: 0.36,
    raggio: 0.354,
    presa: 1.3,
    dietro: 1.06,
    deportanza: 3.58, // in qualifica va meglio della Ferrari a Bahrain e peggio a Spa e Le Mans: più carico e più resistenza
    cx: 1.03,
    coppia: [
      [1500, 450],
      [3000, 690],
      [4300, 800],
      [5400, 815],
      [6300, 805],
      [7100, 762],
      [7800, 655]
    ],
    limitatore: 7800, // V6 di 3,5 litri: 7.800 giri, contro gli oltre 8.000 del motore da cui nasce
    rapporti: [2.35, 1.92, 1.6, 1.35, 1.15, 0.98, 0.84],
    finale: 3.55,
    cambiata: 0.08,
    frenata: 1.6,
    molle: { affonda: 0.016, piega: 0.018, becco: 4.8, rollio: 5, smorza: 0.6 },
    motore: 'v6t90',
    occhi: [0.166, 0.837, 0.186],
    plancia: [0, 0.01, 0.13],
    cofano: [0, 1.08, 1.1],
    campanatura: [0.011, 0.0136],
    sagoma: { davanti: 2.65, dietro: 2.25, largo: 2 },
    alto: 1.25 // con la pinna
  },
  genesis: {
    ...base,
    nome: 'Genesis GMR-001',
    detto: 'V8 biturbo, tutta la spinta dietro',
    guida: { frenaGira: 1.3, scivolata: 0.3, peso: 0.7 },
    massa: 1150, // come la Ferrari: 1.030 kg di regolamento, più chi guida e un po' di carburante
    inerzia: 1850,
    a: 1.648, // passo 3,150 m
    b: 1.502,
    carreggiata: 1.63,
    altezza: 0.36,
    raggio: 0.354,
    presa: 1.3,
    dietro: 1.06,
    deportanza: 3.4, // nel 2026, dopo il debutto, in qualifica vale la Ferrari (docs/binotto-gt.md, «Hypercar»)
    cx: 0.93,
    coppia: [
      [1500, 430],
      [2800, 660],
      [4000, 770],
      [5200, 795],
      [6300, 790],
      [7200, 735],
      [8100, 630]
    ],
    limitatore: 8100, // misurato sul suono di un filmato ufficiale a Le Mans: lì cambia
    rapporti: [2.35, 1.92, 1.6, 1.35, 1.15, 0.98, 0.84],
    finale: 3.74, // a 330 km/h quasi 8.000 giri, come nel filmato
    cambiata: 0.08,
    frenata: 1.6,
    molle: { affonda: 0.016, piega: 0.018, becco: 4.8, rollio: 5, smorza: 0.6 },
    motore: 'v8t',
    occhi: [0.1688, 0.83, 0.294],
    plancia: [0, 0.01, 0.13],
    cofano: [0, 1.12, 1],
    campanatura: [0.0436, 0.0349],
    sagoma: { davanti: 2.66, dietro: 2.28, largo: 2 },
    alto: 1.25 // con la pinna
  }
};
// l'ordine è anche il numero dell'auto nelle fotografie dei cabinati (gt-cabinato.js): i nuovi si aggiungono in fondo
export const ELENCO_VEICOLI = Object.keys(VEICOLI);
const HYPERCAR = ['f499', 'valkyrie', 'toyota', 'genesis'];
// le categorie del menu (menu-auto.js), nell'ordine in cui si vedono (il proprietario, 2 gennaio 2027). La GT sta in quattro: con le
// livree del mondiale di durata e di Le Mans nel WEC, con quelle americane nell'IMSA, con la nostra in Personale, con le altre nel GT World (classe in livree.js)
export const CLASSI = {
  wec: { nome: 'WEC', auto: [...HYPERCAR, 'gt'] },
  gtworld: { nome: 'GT World', auto: ['gt'] },
  imsa: { nome: 'IMSA', auto: ['valkyrie', 'gt'] },
  serie: { nome: 'Auto di serie', auto: ['muscle', 'berlina', 'utilitaria', 'furgone'] },
  personale: { nome: 'Personale', auto: ['gt'] }
};
export const veloce = id => HYPERCAR.includes(id); // va più forte: altri limiti sul server
export const VEICOLO_BASE = 'gt';
export const veicoloEsiste = id => typeof id === 'string' && Object.hasOwn(VEICOLI, id);
export const nomeVeicolo = id => VEICOLI[veicoloEsiste(id) ? id : VEICOLO_BASE].nome;
