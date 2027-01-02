// Binotto GT, le livree della GT e delle hypercar: l'elenco della GT è quello di Blender, i file ci sono e pesano il giusto.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  LIVREA_BASE,
  LIVREE,
  LIVREE_DI,
  autoDiLivrea,
  disegnoLivrea,
  fotoGrande,
  fotoLivrea,
  livreaBase,
  livreaDa,
  livreaEsiste,
  livreeDi,
  schedeDi,
  uguali
} from '../public/binotto-gt/livree.js';

const gioco = new URL('../public/binotto-gt/', import.meta.url);
const blender = readFileSync(new URL('../blender/gt_livree.py', import.meta.url), 'utf8').replace(
  /\r\n/g,
  '\n'
);
const elenco = blender.slice(blender.indexOf('\nLIVREE = {'));
assert.deepEqual(
  LIVREE.map(l => l.id),
  [...elenco.slice(0, elenco.indexOf('\n}\n')).matchAll(/^ {4}'(\w+)': \{$/gm)].map(m => m[1])
);
assert.equal(new Set(LIVREE.map(l => l.numero)).size, LIVREE.length, 'due livree con lo stesso numero');
assert.equal(LIVREE[0].id, LIVREA_BASE);
for (const { id } of Object.values(LIVREE_DI).flat()) {
  for (const [file, tetto] of [
    [fotoLivrea(id), 0.02],
    [fotoGrande(id), 0.05],
    [disegnoLivrea(id, false), 1.6],
    [disegnoLivrea(id, true), 0.55]
  ]) {
    const u = new URL(file, gioco);
    assert.ok(existsSync(u), 'manca ' + file);
    const mb = statSync(u).size / 1e6;
    assert.ok(mb <= tetto, `${file}: ${mb.toFixed(2)} MB, tetto ${tetto}`);
  }
}
// un nome sconosciuto (app vecchia, memoria rovinata) è la menta
assert.ok(livreaEsiste('seb') && !livreaEsiste('__proto__') && !livreaEsiste(null));
assert.equal(livreaDa('chissà').id, LIVREA_BASE);
// ogni livrea è di un'auto sola, e con quelle di un'altra auto si ha la prima della propria
const tutte = Object.values(LIVREE_DI).flat();
assert.equal(new Set(tutte.map(l => l.id)).size, tutte.length);
assert.deepEqual(
  livreeDi('f499').map(l => l.numero),
  [51, 50, 83]
);
assert.deepEqual(
  livreeDi('valkyrie').map(l => l.numero),
  ['007', '009']
);
assert.deepEqual(
  livreeDi('toyota').map(l => l.numero),
  [7, 8]
);
assert.equal(livreaDa('f499-51', 'valkyrie').id, 'valkyrie-007');
assert.equal(autoDiLivrea('f499-83'), 'f499');
assert.equal(autoDiLivrea('valkyrie-009'), 'valkyrie');
assert.ok(
  livreaEsiste('f499-83', 'f499') && !livreaEsiste('f499-83', 'gt') && !livreaEsiste('menta', 'f499')
);
assert.equal(livreaDa('menta', 'f499').id, 'f499-51');
assert.equal(livreaBase('f499'), 'f499-51');
assert.deepEqual([livreeDi('muscle'), livreeDi('toString'), livreeDi(null)], [[], [], []]);
// la GT: otto piloti ci stanno sempre. Le hypercar: ogni auto a un pilota solo
assert.ok(uguali('gt') * livreeDi('gt').length >= 8);
assert.deepEqual([uguali('gt'), uguali('f499'), uguali('valkyrie'), uguali('toyota')], [2, 1, 1, 1]);
// nel menu la 51 e la 50 stanno insieme, la gialla da sola
assert.deepEqual(
  schedeDi('f499').map(s => s.livree),
  [['f499-51', 'f499-50'], ['f499-83']]
);
assert.deepEqual(
  schedeDi('valkyrie').map(s => s.livree),
  [['valkyrie-007', 'valkyrie-009']]
);
assert.deepEqual(
  schedeDi('toyota').map(s => s.livree),
  [['toyota-7', 'toyota-8']]
);
assert.equal(schedeDi('gt').length, 1);
assert.deepEqual(schedeDi('muscle'), [{ livree: [] }]);
console.log('PASS Binotto GT, livree: ' + tutte.length + ', file e pesi a posto.');
