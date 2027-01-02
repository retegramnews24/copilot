// Binotto GT, le livree (docs/binotto-gt.md, «Livree» e «Hypercar»): disegnate in Blender (blender/gt_livree.py per la GT,
// ferrari_499p_livree.py per la Ferrari, valkyrie_livree.py per la Aston Martin, toyota_livree.py per la Toyota), qui solo l'elenco. Il numero è quello scritto sull'auto. fari: colore delle luci davanti; cerchi: solo se non sono neri (numeri
// lineari, gli stessi di «tinte» in gt_livree.py). Niente three.js: si prova in node.
// I disegni: models/gt-livrea-menta.webp (quella di base, già scaricata all'avvio) e livree/<id>.webp, da scaricare quando
// servono; «-piccola» per il telefono, «-foto» per il menu: escono da
// blender/gt_livree_gioco.py. «-grande», l'auto in grande nel menu, da anteprima/_prova-gt-foto.html.
const BIANCHI = [0.86, 0.93, 1];
export const LIVREE = [
  { id: 'menta', nome: 'Menta', numero: 46, fari: BIANCHI },
  { id: 'azzurra', nome: 'Azzurra', numero: 92, fari: [0.1, 0.52, 1] },
  { id: 'binottodames', nome: 'Binottodames', numero: 85, fari: [1, 0.12, 0.6] },
  { id: 'argento', nome: 'Argento', numero: 91, fari: BIANCHI },
  { id: 'nera', nome: 'Nera', numero: 39, fari: [1, 0.72, 0.2] },
  { id: 'arancio', nome: 'Arancio', numero: 11, fari: [1, 0.62, 0.05], cerchi: [0.8, 0.805, 0.815] },
  { id: 'gialla', nome: 'Gialla', numero: 19, fari: [0.8, 0.45, 1] },
  { id: 'viola', nome: 'Viola', numero: 57, fari: BIANCHI },
  { id: 'rossa', nome: 'Rossa col drago', numero: 25, fari: [1, 0.78, 0.35] },
  { id: 'elementi', nome: 'Quattro elementi', numero: 75, fari: [1, 0.84, 0.12] },
  { id: 'pennellate', nome: 'Pennellate', numero: 38, fari: BIANCHI },
  { id: 'seb', nome: 'Seb', numero: 5, fari: [1, 0.22, 0.18] }
];
// le hypercar: ogni auto vera ha la sua livrea ufficiale. La Ferrari 499P è una forma sola con tre auto: la 51 e la 50
// della squadra ufficiale e la gialla, che corre da sola e nel menu ha la sua carta (scheda). Ogni auto a un pilota solo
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
export const LIVREE_UGUALI = 2; // in una corsa la stessa livrea al massimo a due piloti (il proprietario, 30 dicembre 2026)
export const livreeDi = auto => (Object.hasOwn(LIVREE_DI, auto) ? LIVREE_DI[auto] : []);
// le hypercar sono auto vere, una per numero: un pilota l'una (scelta del proprietario, 31 dicembre 2026). Finite le auto, si guarda
export const uguali = auto => (auto === 'gt' ? LIVREE_UGUALI : 1);
// le carte del menu per un veicolo: di solito una, con tutte le sue livree; la gialla sta da sola
export const schedeDi = auto => {
  const S = new Map();
  for (const l of livreeDi(auto)) S.set(l.scheda, [...(S.get(l.scheda) || []), l.id]);
  return S.size ? [...S].map(([nome, livree]) => ({ nome, livree })) : [{ livree: [] }];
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
