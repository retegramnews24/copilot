// Urti e distanze nella Lobby 3D (docs/analisi-fable.md, area 15, proposta 15.9): il conto degli urti
// (public/lobby3d/urti.js) con ostacoli finti, e una camminata tra gli ostacoli veri della Lobby, presi dall'impronta
// salvata (anteprima/_prova-impronta.json, voce «urti»: la riscrive chi cambia muri o mobili, dopo averla guardata
// nell'anteprima). Niente grafica: gira senza browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collideBoxes } from '../public/lobby3d/urti.js';
import { R } from '../public/lobby3d/costanti.js';

const vicino = (a, b, cosa) => assert.ok(Math.abs(a - b) < 1e-6, `${cosa}: ${a} invece di ${b}`);
// distanza di un punto da un ostacolo (0 se è dentro)
const distanza = (p, b) =>
  Math.hypot(p.x - Math.max(b.x0, Math.min(b.x1, p.x)), p.z - Math.max(b.z0, Math.min(b.z1, p.z)));

// ---------- ostacoli finti ----------
const muro = { x0: -5, x1: 5, z0: 2, z1: 2.3 };
// contro un muro ci si ferma a un ingombro di distanza, senza spostarsi di lato
let p = { x: 1, z: 1.9 };
collideBoxes(p, [muro], R);
vicino(p.z, 2 - R, 'fermo davanti al muro');
vicino(p.x, 1, 'niente spinta di lato');
// lontano dal muro non succede niente
p = { x: 1, z: 1 };
collideBoxes(p, [muro], R);
assert.deepEqual(p, { x: 1, z: 1 });
// allo spigolo si gira attorno: sempre a un ingombro dallo spigolo
p = { x: 5.1, z: 1.9 };
collideBoxes(p, [muro], R);
vicino(Math.hypot(p.x - 5, p.z - 2), R, 'attorno allo spigolo');
// finiti dentro un ostacolo (per esempio una porta che si chiude): fuori dal lato più vicino
p = { x: 0, z: 2.25 };
collideBoxes(p, [muro], R);
vicino(p.z, 2.3 + R, 'fuori dal lato più vicino');
vicino(p.x, 0, 'fuori dritto');
// nell'angolo tra due muri: la seconda passata tiene fuori da tutti e due
const angolo = [muro, { x0: 4.7, x1: 5, z0: -3, z1: 2 }];
p = { x: 4.65, z: 1.95 };
collideBoxes(p, angolo, R);
for (const b of angolo) assert.ok(distanza(p, b) >= R - 1e-6, "nell'angolo resta fuori dai due muri");

// ---------- la Lobby vera ----------
const impronta = JSON.parse(
  readFileSync(new URL('../anteprima/_prova-impronta.json', import.meta.url), 'utf8')
);
const ostacoli = impronta.urti.map(riga => {
  const [x0, x1, z0, z1] = riga.split(',').map(Number);
  return { x0, x1, z0, z1 };
});
assert.ok(ostacoli.length >= 80, `solo ${ostacoli.length} ostacoli nell'impronta`);
// cammina in linea retta a passi di 4 cm (come un fotogramma a passo normale), urtando a ogni passo
function cammina(da, a) {
  const q = { ...da };
  const passi = Math.ceil(Math.hypot(a.x - da.x, a.z - da.z) / 0.04);
  let piuVicino = Infinity;
  for (let i = 0; i < passi; i++) {
    q.x += (a.x - da.x) / passi;
    q.z += (a.z - da.z) / passi;
    collideBoxes(q, ostacoli, R);
    for (const b of ostacoli) piuVicino = Math.min(piuVicino, distanza(q, b));
  }
  return { ...q, piuVicino };
}
const centro = { x: 0, z: 0 };
// le quattro porte dell'atrio si attraversano camminando dritti dal centro
assert.ok(cammina(centro, { x: 0, z: -10 }).z < -6.6, 'porta della sala tavoli');
assert.ok(cammina(centro, { x: 0, z: 10 }).z > 6.6, 'porta del cinema');
assert.ok(cammina(centro, { x: 10, z: 0 }).x > 7.5, 'porta della sala biliardo');
assert.ok(cammina(centro, { x: -10, z: 0 }).x < -7.5, 'porta della sala giochi');
// i muri fermano: quello a nord dell'atrio ha la faccia a z −6, quelli tra le sale la faccia a x ±6,84 (a nord si
// cammina a x 4,5, davanti al cartellone: a x 3 dal 9 dicembre 2026 c'è il mobile della radio)
vicino(cammina({ x: 4.5, z: 0 }, { x: 4.5, z: -10 }).z, -6 + R, "muro nord dell'atrio");
vicino(cammina({ x: 0, z: 3 }, { x: 10, z: 3 }).x, 6.84 - R, 'parete verso la sala biliardo');
vicino(cammina({ x: 0, z: -3 }, { x: -10, z: -3 }).x, -6.84 + R, 'parete verso la sala giochi');
// il muro in fondo alla sala biliardo (faccia a x 19)
vicino(cammina({ x: 8, z: 0 }, { x: 25, z: 0 }).x, 19 - R, 'muro in fondo alla sala biliardo');
// da qualunque punto libero, in otto direzioni: non si entra mai in un muro o in un mobile (in un angolo stretto le
// due passate lasciano al massimo qualche centimetro)
let partenze = 0;
for (let x = -18.5; x <= 18.5; x += 0.5)
  for (let z = -17; z <= 20; z += 0.5) {
    const da = { x, z };
    if (ostacoli.some(b => distanza(da, b) < R)) continue;
    partenze++;
    for (let k = 0; k < 8; k++) {
      const verso = (k * Math.PI) / 4;
      const fine = cammina(da, { x: x + Math.cos(verso) * 3, z: z + Math.sin(verso) * 3 });
      assert.ok(
        fine.piuVicino >= R - 0.06,
        `partendo da ${x},${z} verso ${k * 45}° si entra in un ostacolo (a ${fine.piuVicino.toFixed(3)} m)`
      );
    }
  }
assert.ok(partenze > 3000, `solo ${partenze} punti liberi: l'impronta è cambiata?`);
console.log(
  `PASS urti della Lobby 3D: muro, spigolo, angolo, uscita da dentro; ${ostacoli.length} ostacoli veri, 4 porte, 4 muri, ${partenze * 8} camminate senza entrare in un ostacolo.`
);
