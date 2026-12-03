// «È un telefono?» (public/touch-device.js, analisi 9.8): conta il puntatore principale, non la sola possibilità
// del tocco, e l'ultimo uso ricordato del dispositivo vale dalla prossima apertura. Nessun file della 3D decide più
// da solo con 'ontouchstart'.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { decideTouch, rememberPointer, isTouchDevice } from '../public/touch-device.js';

// telefono: dito come puntatore principale
assert.equal(decideTouch(true, null), true);
// computer, anche con schermo tattile ma usato con mouse e tastiera
assert.equal(decideTouch(false, null), false);
// l'ultimo uso ricordato vince
assert.equal(decideTouch(false, '1'), true, 'laptop last used with the finger');
assert.equal(decideTouch(true, '0'), false, 'tablet last used with a mouse');

// cosa ricordare dopo un tocco o un clic vero
assert.equal(rememberPointer('touch', false), '1', 'a real touch on a computer layout');
assert.equal(rememberPointer('mouse', true), '0', 'a mouse on a phone layout');
assert.equal(rememberPointer('touch', true), null, 'nothing changes');
assert.equal(rememberPointer('mouse', false), null, 'nothing changes');
assert.equal(rememberPointer('pen', false), null, 'a pen does not decide');

// senza matchMedia e senza localStorage (Node) non si rompe: computer
assert.equal(isTouchDevice(), false);

// i file che prima decidevano da soli ora chiedono a touch-device.js. La Lobby 3D si guarda come cartella intera:
// la sua parte che decide può passare da un file all'altro quando lobby3d.js viene diviso (docs/pulizia-codice.md).
const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const lobby3d = readdirSync(new URL('../public/lobby3d/', import.meta.url)).filter(name =>
  name.endsWith('.js')
);
for (const name of lobby3d)
  assert.ok(
    !read('lobby3d/' + name).includes("'ontouchstart' in window"),
    name + ' still decides with ontouchstart'
  );
assert.ok(
  lobby3d.some(name => read('lobby3d/' + name).includes('isTouchDevice()')),
  'the 3D Lobby uses isTouchDevice()'
);
for (const file of ['settings.js'])
  assert.ok(read(file).includes('isTouchDevice()'), file + ' uses isTouchDevice()');

console.log(
  'PASS touch device: primary pointer decides, last real use remembered, one place for 3D, pinball, balilla and help.'
);
