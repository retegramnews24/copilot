// Binotto GT, le livree (docs/binotto-gt.md, «Livree» e «Hypercar»): disegnate in Blender (blender/gt_livree.py per la GT,
// ferrari_499p_livree.py per la Ferrari, valkyrie_livree.py per la Aston Martin, toyota_livree.py per la Toyota), qui solo l'elenco. Il numero è quello scritto sull'auto. fari: colore delle luci davanti; cerchi: solo se non sono neri (numeri
// lineari, gli stessi di «tinte» in gt_livree.py). Niente three.js: si prova in node.
// I disegni: models/gt-livrea-menta.webp (quella di base, già scaricata all'avvio) e livree/<id>.webp, da scaricare quando
// servono; «-piccola» per il telefono, «-foto» per il menu: escono da
// blender/gt_livree_gioco.py. «-grande», l'auto in grande nel menu, da anteprima/_prova-gt-foto.html.
const BIANCHI = [0.86, 0.93, 1];
// La GT: ogni livrea ha due auto, con due numeri (il proprietario, 2 gennaio 2027). La prima si chiama come la livrea, la seconda
// <id>-<numero>. I numeri sono tutti diversi, anche da quelli delle hypercar. L'argento è la Porsche del mondiale di
// durata (WEC, 91 e 92 come le vere), le altre stanno nel GT World: classe è la categoria del menu (CLASSI in veicoli.js)
const PORSCHE = [
  { id: 'menta', nome: 'Menta', numeri: [46, 47], fari: BIANCHI },
  { id: 'azzurra', nome: 'Azzurra', numeri: [93, 94], fari: [0.1, 0.52, 1] },
  { id: 'binottodames', nome: 'Binottodames', numeri: [85, 86], fari: [1, 0.12, 0.6] },
  { id: 'argento', nome: 'Argento', numeri: [91, 92], classe: 'wec', fari: BIANCHI },
  { id: 'nera', nome: 'Nera', numeri: [39, 41], fari: [1, 0.72, 0.2] },
  { id: 'arancio', nome: 'Arancio', numeri: [11, 14], fari: [1, 0.62, 0.05], cerchi: [0.8, 0.805, 0.815] },
  { id: 'gialla', nome: 'Gialla', numeri: [19, 18], fari: [0.8, 0.45, 1] },
  { id: 'viola', nome: 'Viola', numeri: [57, 58], fari: BIANCHI },
  { id: 'rossa', nome: 'Rossa col drago', numeri: [25, 26], fari: [1, 0.78, 0.35] },
  { id: 'elementi', nome: 'Quattro elementi', numeri: [75, 76], fari: [1, 0.84, 0.12] },
  { id: 'pennellate', nome: 'Pennellate', numeri: [38, 37], fari: BIANCHI },
  { id: 'seb', nome: 'Seb', numeri: [5, 6], fari: [1, 0.22, 0.18] }
];
export const LIVREE = PORSCHE.flatMap(({ numeri, ...l }) =>
  numeri.map((numero, i) => ({ classe: 'gtworld', ...l, id: i ? `${l.id}-${numero}` : l.id, numero }))
);
// le hypercar: ogni auto vera ha la sua livrea ufficiale. La Ferrari 499P è una forma sola con tre auto: la 51 e la 50
// della squadra ufficiale e la gialla, che corre da sola (anche nel vero) e nel menu ha la sua carta (scheda)
const FERRARI = [
  { id: 'f499-51', nome: 'Rossa', numero: 51, fari: BIANCHI },
  { id: 'f499-50', nome: 'Rossa', numero: 50, fari: BIANCHI },
  { id: 'f499-83', nome: 'Gialla', numero: 83, fari: BIANCHI, scheda: 'Ferrari 499P gialla' }
];
// la Aston Martin Valkyrie: la 007 e la 009, stessa forma e stesso verde, cambiano i particolari
const CALDI = [1, 0.95, 0.86];
const ASTON = [
  { id: 'valkyrie-007', nome: 'Verde', numero: '007', fari: CALDI },
  { id: 'valkyrie-009', nome: 'Verde', numero: '009', fari: CALDI }
];
// la Toyota TR010: la 7 e la 8, uguali tranne il numero e i particolari
const TOYOTA = [
  { id: 'toyota-7', nome: 'Rossa e bianca', numero: 7, fari: BIANCHI },
  { id: 'toyota-8', nome: 'Rossa e bianca', numero: 8, fari: BIANCHI }
];
// veicolo -> le sue livree, la prima è quella di base; i veicoli che non sono qui ne hanno una sola, nel modello
export const LIVREE_DI = { gt: LIVREE, f499: FERRARI, valkyrie: ASTON, toyota: TOYOTA };
export const LIVREA_BASE = 'menta';
export const livreeDi = auto => (Object.hasOwn(LIVREE_DI, auto) ? LIVREE_DI[auto] : []);
// in corsa ogni numero è di un pilota solo: la stessa livrea al massimo a due, uno per numero (il proprietario). Le auto con la
// stessa livrea, lei compresa:
export const numeriDi = id => {
  const L = livreeDi(autoDiLivrea(id));
  return L.filter(l => l.nome === L.find(k => k.id === id).nome);
};
// le carte del menu per un veicolo: una per categoria, con tutte le sue livree; la Ferrari gialla sta da sola
export const schedeDi = auto => {
  const S = new Map();
  for (const { scheda: nome, classe, id } of livreeDi(auto)) {
    const chiave = classe + '|' + nome;
    if (!S.has(chiave)) S.set(chiave, { nome, classe, livree: [] });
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
