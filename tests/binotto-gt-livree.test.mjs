// Binotto GT, le livree della GT: l'elenco del gioco è quello di Blender, i file ci sono e pesano il giusto.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  LIVREA_BASE,
  LIVREE,
  disegnoLivrea,
  fotoGrande,
  fotoLivrea,
  livreaDa,
  livreaEsiste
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
for (const { id } of LIVREE) {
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
console.log('PASS Binotto GT, livree: ' + LIVREE.length + ', file e pesi a posto.');
