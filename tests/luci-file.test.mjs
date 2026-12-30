// File leggeri delle luci calcolate (public/lobby3d/luci-file.js): si torna agli stessi numeri del .bin di Blender, e i
// file sul server corrispondono al loro json.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { impacca, leggi, spacca } from '../public/lobby3d/luci-file.js';

// numeri scelti a caso, coi casi limite (0, 65535, salti grandi) e un pezzo vuoto
let seme = 7;
const caso = n => ((seme = (seme * 48271) % 2147483647) % n);
const pezzi = [
  { v: 4, i: 6 },
  { v: 0, i: 0 },
  { v: 1, i: 3 },
  { v: 500, i: 1200 }
];
const byte = pezzi.reduce((t, { v, i }) => t + v * 8 + i * 4, 0);
const bin = new ArrayBuffer(byte);
const veri = [];
let a = 0;
for (const { v, i } of pezzi) {
  const estremo = n => (n % 7 === 0 ? 65535 : n % 5 === 0 ? 0 : caso(65536));
  const remap = new Uint32Array(bin, a, v).map((_, n, t) => (t[n] = estremo(n)));
  const indici = new Uint32Array(bin, a + v * 4, i).map((_, n, t) => (t[n] = estremo(n + 1)));
  const uv = new Uint16Array(bin, a + (v + i) * 4, v * 2).map((_, n, t) => (t[n] = estremo(n + 2)));
  veri.push({ remap, indici, uv });
  a += v * 8 + i * 4;
}
assert.deepEqual(spacca(pezzi, impacca(pezzi, bin)), veri);
assert.deepEqual(await leggi(pezzi, gzipSync(impacca(pezzi, bin))), veri);
assert.throws(() => impacca([{ v: 1, i: 0 }], new Uint32Array([65536, 0]).buffer), /16 bit/);
assert.throws(() => impacca(pezzi, bin.slice(4)));
assert.throws(() => spacca(pezzi, new Uint8Array(10)), /diverso dal json/);

const cartella = new URL('../public/lobby3d/models/', import.meta.url);
const file = readdirSync(cartella).filter(f => f.endsWith('-luci.gz'));
assert.equal(file.length, 6);
for (const f of file) {
  const j = JSON.parse(readFileSync(new URL(f.replace('.gz', '.json'), cartella), 'utf8'));
  const forme = await leggi(j.pezzi, readFileSync(new URL(f, cartella)));
  forme.forEach(({ remap, indici, uv }, n) => {
    const { v, i, k } = j.pezzi[n];
    assert.deepEqual([remap.length, indici.length, uv.length], [v, i, v * 2], f + ' ' + k);
    assert.ok(
      indici.every(x => x < v),
      f + ' ' + k + ': triangolo su un punto che non c’è'
    );
  });
}
console.log('PASS File delle luci: ' + file.length + ' sale, numeri uguali a quelli di Blender.');
