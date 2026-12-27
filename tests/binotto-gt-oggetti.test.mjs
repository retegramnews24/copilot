// Binotto GT, gli oggetti famosi delle piste (docs/oggetti-piste.md, «Sulle piste»): i file ci sono, nessuno sta sulla
// strada o dentro le barriere, e dove stanno non restano case, tribune o alberi delle mappe.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { LUOGHI } from '../public/binotto-gt/luoghi.js';
import { contorno, curveMonza, faiPosto, sitiDi } from '../public/binotto-gt/oggetti-posti.js';

const dentro = (q, x, z) => {
  let si = false;
  for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2)
    if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i])
      si = !si;
  return si;
};
const file = f => assert.ok(existsSync(new URL(`../public/binotto-gt/models/${f}.glb`, import.meta.url)), f);
let quanti = 0;
for (const { id } of PISTE) {
  const pista = pistaDa(id);
  for (const s of sitiDi(pista)) {
    quanti++;
    file(s.file);
    if (s.orizzonte) continue; // i monti di Fuji stanno sempre lontani
    if (s.sopra) continue; // il ponte di Le Mans scavalca la pista: piedi oltre le barriere, passerella a 6,5 m
    const q = contorno(s) || [s.x, s.z];
    for (const p of pista.punti)
      for (const [lato, erba] of [
        [1, p.erbaSx],
        [-1, p.erbaDx]
      ])
        for (const t of [0, 0.5, 1]) {
          const l = lato * (p.mezza + erba) * t;
          assert.ok(
            !dentro(q, p.x + p.sx * l, p.z + p.sz * l),
            `${id}: ${s.file} sulla pista a ${Math.round(p.s)} m`
          );
        }
    for (let i = 0; i < q.length; i += 2)
      for (const p of pista.punti) {
        const lat = (q[i] - p.x) * p.sx + (q[i + 1] - p.z) * p.sz;
        if (Math.abs((q[i] - p.x) * p.tx + (q[i + 1] - p.z) * p.tz) > pista.passo || Math.abs(lat) > 60)
          continue;
        assert.ok(
          Math.abs(lat) > p.mezza + (lat > 0 ? p.erbaSx : p.erbaDx) - 0.3,
          `${id}: ${s.file} dentro le barriere a ${Math.round(p.s)} m`
        );
      }
  }
  if (!pista.mappa && LUOGHI[id]) {
    const L = faiPosto(pista, LUOGHI[id]);
    for (const [, , ...e] of L.ed)
      for (const v of L.vuoti || [])
        for (let i = 0; i < e.length; i += 2)
          assert.ok(!dentro(v, e[i], e[i + 1]), id + ': una casa dentro un oggetto');
  }
}
assert.equal(quanti, 40, 'posti sulle piste');
for (const f of ['sopraelevata-monza', 'barche-monaco', 'vele-melbourne']) file(f);
assert.equal(curveMonza().length, 80);
console.log(
  'PASS Binotto GT, oggetti famosi: ' + quanti + ' posti, niente sulla strada e niente case sovrapposte.'
);
