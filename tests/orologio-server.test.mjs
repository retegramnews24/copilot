// Ora del server per il Lunapark (public/orologio-server.js): si tiene il messaggio più veloce, un solo messaggio in
// ritardo non fa tornare indietro, tre di fila sì.
import assert from 'node:assert/strict';
import { createServerClock } from '../public/orologio-server.js';

let phone = 1000;
const clock = createServerClock(() => phone);
assert.equal(clock.offset(), null, 'nessun messaggio: nessuna ora');
clock.note(NaN);
assert.equal(clock.offset(), null, 'un numero non valido non conta');
clock.note(6000);
assert.equal(clock.offset(), 5000, 'il primo valore vale');
clock.note(6200);
assert.equal(clock.offset(), 5200, 'un messaggio più veloce alza la differenza');
clock.note(5500);
assert.equal(clock.offset(), 5200, 'poco più lento: resta com era');
clock.note(1000);
clock.note(1000);
assert.equal(clock.offset(), 5200, 'due messaggi molto in ritardo non bastano');
clock.note(5300);
clock.note(1000);
clock.note(1000);
assert.equal(clock.offset(), 5200, 'un messaggio normale in mezzo azzera il conto');
clock.note(1000);
assert.equal(clock.offset(), 0, 'tre di fila: il telefono ha cambiato ora');
phone = 2000;
clock.note(2500);
assert.equal(clock.offset(), 500);

console.log(
  'PASS orologio del server: messaggio più veloce, ritardi singoli ignorati, tre di fila accettati.'
);
