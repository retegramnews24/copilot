// Binotto GT, modello della GT (blender/gt_dettagli.py; docs/binotto-gt.md, «GT più bella»): ci sono tutti i pezzi che il
// gioco accende, scalda e fa girare, ognuno col suo materiale, e il file resta leggero.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = readFileSync(new URL('../public/binotto-gt/models/gt.glb', import.meta.url)),
  g = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')),
  pezzi = Object.fromEntries(g.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, n])),
  ruote = ['AS', 'AD', 'PS', 'PD'];
for (const nome of [
  ...['carrozzeria', 'parti', 'vetri', 'scritte', 'fari', 'stop', 'volante'],
  ...['proiettori', 'vetro_fari', 'posizione', 'pilota'],
  ...ruote.flatMap(r => ['ruota_' + r, 'pinza_' + r, 'disco_' + r])
])
  assert.ok(pezzi[nome], `manca il pezzo ${nome}`);
const materiale = nome => g.materials[g.meshes[pezzi[nome].mesh].primitives[0].material];
// le luci si accendono da sole una per una: materiali diversi, e che fanno luce
const luci = ['fari', 'proiettori', 'posizione', 'stop'].map(materiale);
assert.equal(new Set(luci).size, 4);
for (const m of luci)
  assert.ok(
    m.emissiveFactor?.some(v => v > 0),
    `${m.name} non fa luce`
  );
assert.equal(materiale('vetro_fari').alphaMode, 'BLEND');
// i colori di questi pezzi stanno nella forma: senza, sono bianchi
for (const nome of ['parti', 'pilota', 'pinza_AS', 'ruota_AS'])
  assert.ok('COLOR_0' in g.meshes[pezzi[nome].mesh].primitives[0].attributes, `${nome} senza colori`);
// pinza e disco stanno sul mozzo della loro ruota
for (const r of ruote)
  for (const q of ['pinza_', 'disco_'])
    pezzi[q + r].translation.forEach((v, i) =>
      assert.ok(Math.abs(v - pezzi['ruota_' + r].translation[i]) < 1e-3)
    );
assert.ok(file.length < 400_000, `modello da ${file.length} byte`);
console.log('PASS modello della GT: pezzi, luci e peso');
