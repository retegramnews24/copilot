// La vita della Lobby 3D (public/vita.js): allo spegnimento si tolgono ascoltatori e timer, anche quelli nati quando
// arrivano i modelli.
import assert from 'node:assert/strict';

const conta = new Map();
globalThis.EventTarget = class {
  addEventListener(tipo) {
    conta.set(this, (conta.get(this) || 0) + 1);
  }
  removeEventListener() {
    conta.set(this, conta.get(this) - 1);
  }
};
let timer = 0;
globalThis.window = new EventTarget();
globalThis.document = new EventTarget();
window.setInterval = () => ++timer;
globalThis.clearInterval = () => timer--;
const { creaVita, nellaVita, allaFine } = await import('../public/vita.js');

const vita = creaVita(),
  ogni = window.setInterval;
let modello,
  annidato,
  chiusi = 0,
  arrivati = 0;
const metti = () => {
  window.addEventListener('keydown', () => {});
  document.addEventListener('click', () => {});
  window.setInterval(() => {}, 500);
  allaFine(() => chiusi++);
  arrivati++;
};
assert.equal(
  vita.fai(() => (metti(), (modello = nellaVita(() => (metti(), (annidato = nellaVita(metti))))), 7)),
  7
);
assert.equal(window.setInterval, ogni, 'fuori dalla vita la pagina è quella di sempre');
window.addEventListener('resize', () => {}); // dell'app: resta
modello();
annidato();
assert.deepEqual([conta.get(window), conta.get(document), timer], [4, 3, 3]);
const tardi = vita.fai(() => nellaVita(metti));
vita.finisci();
assert.deepEqual([conta.get(window), conta.get(document), timer, chiusi], [1, 0, 0, 3], 'tolto tutto');
tardi();
assert.equal(arrivati, 3, 'un modello arrivato dopo lo spegnimento non costruisce niente');
const libera = () => {};
assert.equal(nellaVita(libera), libera, 'fuori dalla Lobby non cambia niente');
allaFine(() => assert.fail());
console.log('PASS vita: ascoltatori, timer e chiusure, anche dei modelli arrivati dopo');
