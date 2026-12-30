// Binotto GT, movimento regolare (docs/binotto-gt.md): a ogni frequenza dello schermo il mondo avanza a passi uguali.
import assert from 'node:assert/strict';
import { creaMezzo, creaRitmo } from '../public/binotto-gt/ritmo.js';

const PASSO = 1 / 240,
  VEL = 70;
for (const [hz, voluti] of [
  [60, 60],
  [90, 90],
  [120, 60],
  [144, 72],
  [165, 82.5]
]) {
  const ritmo = creaRitmo(),
    mezzo = creaMezzo(),
    auto = { x: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  let resto = 0,
    prima = 1000,
    visto = null;
  const passi = [];
  for (let i = 1; i <= hz * 4; i++) {
    const ora = 1000 + (i * 1000) / hz;
    if (!ritmo(ora)) continue;
    resto += (ora - prima) / 1000;
    prima = ora;
    while (resto >= PASSO) {
      mezzo.segna(auto);
      auto.z += VEL * PASSO;
      resto -= PASSO;
    }
    const vera = auto.z;
    mezzo.sposta(auto, resto / PASSO);
    if (visto !== null && i > hz) passi.push(auto.z - visto);
    visto = auto.z;
    mezzo.rimetti(auto);
    assert.equal(auto.z, vera, 'la fisica ritrova i suoi valori');
  }
  assert.ok(Math.abs(passi.length / 3 - voluti) < 1.5, `${hz} Hz: ${passi.length / 3} fotogrammi al secondo`);
  assert.ok(Math.max(...passi) - Math.min(...passi) < 1e-6, `${hz} Hz: passi uguali`);
}

// spostata di colpo (rimessa in pista) o auto nuova: si disegna dov'è, senza scivolarci
{
  const mezzo = creaMezzo(),
    auto = { x: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  mezzo.segna(auto);
  auto.z = 80;
  mezzo.sposta(auto, 0.5);
  assert.equal(auto.z, 80);
  mezzo.rimetti(auto);
  const altra = { x: 1, z: 0.5, h: 1, pitch: 0, roll: 0 };
  mezzo.sposta(altra, 0.5);
  assert.equal(altra.x, 1);
}
console.log('Binotto GT, movimento regolare: a posto');
