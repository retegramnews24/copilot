// Binotto GT: quale fisica muove ogni veicolo (docs/binotto-gt.md, «Fisica da pista»). La GT ha quella nuova
// (fisica-pista.js, urti in urti-pista.js); gli altri quattro tengono la loro guida (guida.js, contatti.js) finché non
// tocca a loro (scelta del proprietario, 27 dicembre 2026).
import * as guida from './guida.js?v=84e55574db';
import * as nuova from './fisica-pista.js?v=5529c946d1';
import { VEICOLI } from './veicoli.js?v=d3e6cda5f2';

export const eNuova = id => id in nuova.PISTA;
// { nuovaAuto, passo, compressioni, pilota }: stessi nomi nelle due fisiche
export const fisicaDi = id => (eNuova(id) ? nuova : guida);
export const creaAuto = (id, x, z, h) => fisicaDi(id).nuovaAuto(x, z, h, VEICOLI[id], id);
// i numeri del veicolo come li usa la sua fisica: servono a disegnare e a toccare le auto degli altri
const fatti = {};
export const defDi = id =>
  (fatti[id] ??= eNuova(id)
    ? { ...VEICOLI[id], ...nuova.PISTA[id], guida: { peso: 1 / nuova.VALORI.molle } }
    : VEICOLI[id]);
