// Binotto GT, le livree della GT (docs/binotto-gt.md, «Livree»): disegnate in Blender (blender/gt_livree.py), qui solo
// l'elenco. Il numero è quello scritto sull'auto. fari: colore delle luci davanti; cerchi: solo se non sono neri (numeri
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
export const LIVREA_BASE = 'menta';
export const LIVREE_UGUALI = 2; // in una corsa la stessa livrea al massimo a due piloti (il proprietario, 30 dicembre 2026)
export const livreaEsiste = id => LIVREE.some(l => l.id === id);
export const livreaDa = id => LIVREE.find(l => l.id === id) || LIVREE[0];
export const fotoLivrea = id => `livree/${id}-foto.webp`;
export const fotoGrande = id => `livree/${id}-grande.webp`; // l'auto in grande nel menu (menu-auto.js)
export const disegnoLivrea = (id, piccola) =>
  id === LIVREA_BASE ? 'models/gt-livrea-menta.webp' : `livree/${id}${piccola ? '-piccola' : ''}.webp`;
