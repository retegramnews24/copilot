// Binotto GT: i valori del cruscotto della GT sono quelli veri della fisica e del cronometro (strumenti.js).
import assert from 'node:assert/strict';
import { creaAuto } from '../public/binotto-gt/fisiche.js';
import { nuovoGiro } from '../public/binotto-gt/giro.js';
import { LUCINE, leggiStrumenti, lucine } from '../public/binotto-gt/strumenti.js';

const auto = creaAuto('gt', 0, 0, 0),
  pista = { lunghezza: 3000, settori: [0, 100, 200], passo: 10 },
  aiuti = { abs: true, trazione: 1 };
let giro = nuovoGiro(pista, { tempo: 90, parziali: [30, 60, 90] });
let d = leggiStrumenti(auto, giro, aiuti, 0);
assert.deepEqual([d.marcia, d.kmh, d.giro, d.tempo, d.delta], ['1', 0, null, 0, null]);
assert.equal(d.lucine, 0, 'al minimo le lucine sono spente');
assert.equal(d.freni, auto.def.ripartizione * 100);
assert.deepEqual([d.trazioneLavora, d.absLavora], [false, false]);

Object.assign(auto, {
  u: 50,
  v: 0,
  marcia: 4,
  giri: auto.def.limitatore,
  gas: 1,
  taglio: 0.5,
  absFino: 5.1,
  luci: 1
});
Object.assign(giro, { iniziato: true, giri: 2, tempo: 40, parziali: [29.5], ultimo: 91 });
d = leggiStrumenti(auto, giro, aiuti, 5);
assert.deepEqual([d.marcia, d.kmh, d.giro, d.tempo, d.ultimo, d.migliore], ['4', 180, 3, 40, 91, 90]);
assert.deepEqual([d.settore, d.delta], [1, -0.5]);
assert.equal(d.lucine, LUCINE);
assert.deepEqual([d.trazioneLavora, d.absLavora, d.luci, d.gas], [true, true, 1, 1]);
assert.equal(leggiStrumenti({ ...auto, marcia: -1 }, giro, aiuti, 5).marcia, 'R');
assert.equal(leggiStrumenti({ ...auto, marcia: 0 }, giro, aiuti, 5).marcia, 'N');

// olio, acqua, benzina e batteria: il posto c'è, il numero arriva solo quando la fisica lo calcola
assert.deepEqual([d.olio, d.acqua, d.benzina, d.batteria], [null, null, null, null]);
assert.equal(leggiStrumenti({ ...auto, olio: 92 }, giro, aiuti, 5).olio, 92);

// senza un giro migliore (o con uno vecchio senza parziali) niente distacco inventato
for (const migliore of [null, { tempo: 90 }])
  assert.equal(leggiStrumenti(auto, { ...giro, migliore }, aiuti, 5).delta, null);

// le lucine si accendono una alla volta, senza salti
let prima = 0;
for (let q = 0; q <= 1; q += 0.001) {
  const n = lucine(q);
  assert.ok(n === prima || n === prima + 1);
  prima = n;
}
assert.equal(prima, LUCINE);
console.log('PASS Binotto GT: cruscotto coi valori veri');
