// Binotto GT, le livree (docs/binotto-gt.md, «Livree» e «Hypercar»): disegnate in Blender (blender/gt_livree.py per la GT,
// ferrari_499p_livree.py per la Ferrari, valkyrie_livree.py per la Aston Martin, toyota_livree.py per la Toyota, genesis_livree.py per la Genesis), qui solo l'elenco. Il numero è quello scritto sull'auto. fari: colore delle luci davanti; cerchi: solo se non sono neri (numeri
// lineari, gli stessi di «tinte» in gt_livree.py). Niente three.js: si prova in node.
// I disegni: models/gt-livrea-menta.webp (quella di base, già scaricata all'avvio) e livree/<id>.webp, da scaricare quando
// servono; «-piccola» per il telefono, «-foto» per il menu: escono da
// blender/gt_livree_gioco.py. «-grande», l'auto in grande nel menu, da anteprima/_prova-gt-foto.html.
const BIANCHI = [0.86, 0.93, 1];
// La GT: ogni livrea ha due auto, con due numeri (il proprietario, 2 gennaio 2027). La prima si chiama come la livrea, la seconda
// <id>-<numero>. I numeri sono tutti diversi, anche da quelli delle hypercar. Quelle che hanno corso
// nel mondiale di durata o a Le Mans stanno nel WEC, quelle del campionato americano nell'IMSA, la nostra in Personale, le altre nel GT World: classe è la categoria del menu (CLASSI in veicoli.js)
// squadra: nel menu, nella stanza e in classifica si legge il nome della squadra, non il colore (il proprietario, 2 gennaio 2027): quella
// vera da cui viene la livrea, nel WEC una per numero. gara: dove e in che anno correva così; nel menu le livree stanno dentro la
// loro squadra (gruppo, se il nome di quell'anno è più lungo), con l'anno sotto la foto. Riscontri in
// docs/squadre-gt-world.md. La Seb è nostra (Scuderia Binotto), senza gara, nella categoria Personale
const PORSCHE = [
  { id: 'menta', squadra: 'Lionspeed GP', gara: 'Spa 2026', numeri: [46, 47], fari: BIANCHI },
  {
    id: 'azzurra',
    squadra: 'Manthey 1st Phorm',
    gruppo: 'Manthey',
    gara: 'WEC 2025',
    classe: 'wec',
    numeri: [93, 94],
    fari: [0.1, 0.52, 1]
  },
  {
    id: 'binottodames',
    squadra: 'Iron Dames',
    gara: 'WEC 2025',
    classe: 'wec',
    numeri: [85, 86],
    fari: [1, 0.12, 0.6]
  },
  {
    id: 'argento',
    squadra: ['Manthey DK Engineering', 'The Bend Manthey'],
    numeri: [91, 92],
    gruppo: 'Manthey',
    gara: 'Le Mans 2026',
    classe: 'wec',
    fari: BIANCHI
  },
  {
    id: 'nera',
    squadra: 'The Bend Manthey',
    gruppo: 'Manthey',
    gara: 'WEC 2026',
    classe: 'wec',
    numeri: [39, 41],
    fari: [1, 0.72, 0.2]
  },
  {
    id: 'arancio',
    squadra: 'Manthey',
    gara: 'Petit Le Mans 2026',
    classe: 'imsa',
    numeri: [11, 14],
    fari: [1, 0.62, 0.05],
    cerchi: [0.8, 0.805, 0.815]
  },
  {
    id: 'gialla',
    squadra: 'Manthey DK Engineering',
    gruppo: 'Manthey',
    gara: 'WEC 2026',
    classe: 'wec',
    numeri: [16, 18],
    fari: [0.8, 0.45, 1]
  },
  {
    id: 'viola',
    squadra: 'Team Project 1',
    gara: 'WEC 2020',
    classe: 'wec',
    numeri: [57, 58],
    fari: BIANCHI
  },
  { id: 'rossa', squadra: 'Absolute Racing', gara: 'Macao 2024', numeri: [25, 26], fari: [1, 0.78, 0.35] },
  {
    id: 'elementi',
    squadra: 'Prospeed Competition',
    gara: 'Le Mans 2014',
    classe: 'wec',
    numeri: [75, 76],
    fari: [1, 0.84, 0.12]
  },
  {
    id: 'pennellate',
    squadra: 'Team Project 1',
    gara: 'Le Mans 2019',
    classe: 'wec',
    numeri: [38, 37],
    fari: BIANCHI
  },
  { id: 'seb', squadra: 'Scuderia Binotto', classe: 'personale', numeri: [5, 6], fari: [1, 0.22, 0.18] }
];
export const LIVREE = PORSCHE.flatMap(({ numeri, squadra, ...l }) =>
  numeri.map((numero, i) => ({
    classe: 'gtworld',
    ...l,
    coppia: l.id,
    id: i ? `${l.id}-${numero}` : l.id,
    squadra: [squadra].flat()[i] ?? [squadra].flat()[0],
    numero
  }))
);
// le hypercar: ogni auto vera ha la sua livrea ufficiale. La Ferrari 499P è una forma sola con tre auto: la 51 e la 50
// della squadra ufficiale e la gialla, che corre da sola (anche nel vero, è di un'altra squadra) e nel menu ha la sua carta
const FERRARI = [
  { id: 'f499-51', squadra: 'Ferrari AF Corse', numero: 51, fari: BIANCHI },
  { id: 'f499-50', squadra: 'Ferrari AF Corse', numero: 50, fari: BIANCHI },
  { id: 'f499-83', squadra: 'AF Corse', numero: 83, fari: BIANCHI }
];
// la Aston Martin Valkyrie: la 007 e la 009, stessa forma e stesso verde, cambiano i particolari
const CALDI = [1, 0.95, 0.86];
const ASTON = [
  { id: 'valkyrie-007', squadra: 'Aston Martin THOR Team', numero: '007', fari: CALDI },
  { id: 'valkyrie-009', squadra: 'Aston Martin THOR Team', numero: '009', fari: CALDI }
];
// la Toyota TR010: la 7 e la 8, uguali tranne il numero e i particolari
const TOYOTA = [
  { id: 'toyota-7', squadra: 'Toyota Racing', numero: 7, fari: BIANCHI },
  { id: 'toyota-8', squadra: 'Toyota Racing', numero: 8, fari: BIANCHI }
];
// veicolo -> le sue livree, la prima è quella di base; i veicoli che non sono qui ne hanno una sola, nel modello
const GENESIS = [
  { id: 'genesis-17', squadra: 'Genesis Magma Racing', numero: 17, fari: BIANCHI },
  { id: 'genesis-19', squadra: 'Genesis Magma Racing', numero: 19, fari: BIANCHI }
];
export const LIVREE_DI = { gt: LIVREE, f499: FERRARI, valkyrie: ASTON, toyota: TOYOTA, genesis: GENESIS };
export const LIVREA_BASE = 'menta';
export const livreeDi = auto => (Object.hasOwn(LIVREE_DI, auto) ? LIVREE_DI[auto] : []);
// in corsa ogni numero è di un pilota solo: la stessa livrea al massimo a due, uno per numero (il proprietario). Le auto con la
// stessa livrea, lei compresa:
export const numeriDi = id => {
  const di = l => l.coppia ?? l.squadra, // la stessa livrea: la GT lo dice, le hypercar ne hanno una per squadra
    L = livreeDi(autoDiLivrea(id));
  return L.filter(l => di(l) === di(L.find(k => k.id === id)));
};
// le squadre di una carta, ognuna con le sue livree (gli id, due per livrea): il primo giro di scelta del menu
export const gruppoDi = id => {
  const l = livreaDa(id);
  return l.gruppo ?? l.squadra;
};
export const squadreDi = livree => {
  const S = new Map();
  for (const id of livree) S.set(gruppoDi(id), [...(S.get(gruppoDi(id)) ?? []), id]);
  return [...S];
};
// sotto la foto di una livrea: gara e anno; la nostra e le hypercar hanno solo la squadra
export const sottoLivrea = ({ squadra, gara }) => gara ?? squadra;
// chi corre, per la stanza e la classifica: «Lionspeed GP 46»
export const chiCorre = ({ squadra, numero }) => squadra + ' ' + numero;
// le carte del menu per un veicolo: la GT una per categoria, con tutte le sue livree; le hypercar una per squadra
export const schedeDi = auto => {
  const S = new Map();
  for (const { squadra, classe, id } of livreeDi(auto)) {
    const chiave = classe ?? squadra;
    if (!S.has(chiave)) S.set(chiave, { classe, livree: [] });
    S.get(chiave).livree.push(id);
  }
  return S.size ? [...S.values()] : [{ livree: [] }];
};
export const livreaBase = auto => livreeDi(auto)[0]?.id ?? LIVREA_BASE;
// di quale veicolo è una livrea (niente se non esiste)
export const autoDiLivrea = id => Object.keys(LIVREE_DI).find(a => LIVREE_DI[a].some(l => l.id === id));
export const livreaEsiste = (id, auto) => (auto ? livreeDi(auto).some(l => l.id === id) : !!autoDiLivrea(id));
export const livreaDa = (id, auto = autoDiLivrea(id) || 'gt') =>
  livreeDi(auto).find(l => l.id === id) || livreeDi(auto)[0] || LIVREE[0];
export const fotoLivrea = id => `livree/${id}-foto.webp`;
export const fotoGrande = id => `livree/${id}-grande.webp`; // l'auto in grande nel menu (menu-auto.js)
export const disegnoLivrea = (id, piccola) =>
  id === LIVREA_BASE ? 'models/gt-livrea-menta.webp' : `livree/${id}${piccola ? '-piccola' : ''}.webp`;
