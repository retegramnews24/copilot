// Binotto GT, regolazioni del menu di pausa: di base i valori scelti dal proprietario; quelli salvati male non passano.
import assert from 'node:assert/strict';
import { leggiValori } from '../public/binotto-gt/impostazioni.js';

const base = leggiValori(null);
assert.deepEqual(
  [
    base.contro,
    base.stabile,
    base.fuori,
    base.dentro,
    base.scia,
    base.bassa,
    base.campo,
    base.trema,
    base.cordoli
  ],
  [0, 0, 60, 62, 60, 50, 100, 10, 150]
);
const letti = leggiValori({ contro: 999, fuori: 'x', alto: -50, urti: 40 });
assert.deepEqual([letti.contro, letti.fuori, letti.alto, letti.urti], [180, 60, -12, 40]);
console.log('PASS Binotto GT, regolazioni: valori di base e limiti.');
