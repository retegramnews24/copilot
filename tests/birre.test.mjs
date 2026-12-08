// Distributore delle birre (docs/frigo-birre.md): la lattina nella mano sinistra passa agli altri come la cola
// (heldDrink), il distributore lo usa una persona alla volta (machineUse) e le birre sono le tre scelte dal
// proprietario. Il prezzo è in tests/club-wallet.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heldDrink, machineUse } from '../server/club/club-machines.js';

// la lattina in mano: le tre birre, da 1 a 4 sorsi; altro no
for (const id of ['birra-b', 'birra-r', 'birra-s'])
  assert.deepEqual(heldDrink({ id, left: 4, n: 0 }), { id, left: 4, n: 0 }, id);
assert.deepEqual(heldDrink({ id: 'birra-r', left: 2, n: 2, cup: 1 }), { id: 'birra-r', left: 2, n: 2, cup: 1 });
for (const bad of [
  { id: 'birra-x', left: 4 },
  { id: 'birra-b', left: 5 },
  { id: 'birra-b', left: 0 },
  { id: 'birra', left: 3 },
  { id: '<birra-b>', left: 3 }
])
  assert.equal(heldDrink(bad), undefined, JSON.stringify(bad));
assert.deepEqual(heldDrink({ id: 'cola', left: 3, n: 1 }), { id: 'cola', left: 3, n: 1 }, 'la cola resta com’era');

// una persona alla volta: chi arriva dopo non lo ottiene
const now = 1e12;
const a = { user: { id: 1 }, inClub: true, seen: now, clubPose: { station: 'walk', use: { m: 'birre', k: 'r', n: 1, t: 0 } } };
const b = { user: { id: 2 }, inClub: true, seen: now };
const pose = { station: 'walk', use: { m: 'birre', k: 's', n: 1, t: 0 } };
assert.deepEqual(machineUse(pose, a, [a], now), { m: 'birre', k: 's', n: 1, t: 0 });
assert.equal(machineUse(pose, b, [a, b], now), undefined, 'lo sta usando un altro');

// le tre birre del proprietario, coi loro nomi, e niente marchi veri nel modulo
const src = readFileSync(new URL('../public/lobby3d/birre.js', import.meta.url), 'utf8');
for (const name of ['Bionda del Box', 'Rossa Pit Stop', 'Scura Bandiera a Scacchi', 'BIRRA GELATA'])
  assert.ok(src.includes(name), name);
console.log('PASS Distributore delle birre: lattina in mano, una persona alla volta, tre birre');
