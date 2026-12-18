// Prova delle regole del bowling (public/bowling-regole.js): punti a 10 frame, segni del tabellone, a che punto è la
// partita, squadre a frame alterni, chi vince.
import assert from 'node:assert/strict';
import { aChePunto, chiTira, finita, frames, punteggio, segni, vincitori } from '../public/bowling-regole.js';

// partite note
assert.equal(punteggio(Array(12).fill(10)).totale, 300, 'partita perfetta: 300');
assert.ok(finita(Array(12).fill(10)));
assert.ok(!finita(Array(11).fill(10)));
assert.equal(punteggio(Array(20).fill(0)).totale, 0, 'tutte canaline: 0');
assert.equal(punteggio(Array(21).fill(5)).totale, 150, 'sempre 5 e spare: 150');
assert.ok(finita(Array(21).fill(5)));
assert.ok(!finita(Array(20).fill(5)), 'spare al decimo: manca il tiro in più');
assert.equal(punteggio(Array(20).fill(4)).totale, 80);
assert.ok(finita(Array(20).fill(4)));

// strike e spare contano coi tiri dopo; il totale si ferma al frame che aspetta il bonus
let p = punteggio([10, 3, 4]);
assert.deepEqual(
  p.frames.map(f => f.tot),
  [17, 24]
);
p = punteggio([10, 3]);
assert.deepEqual(
  p.frames.map(f => f.tot),
  [null, null]
);
assert.equal(p.totale, 0);
p = punteggio([7, 3, 5]);
assert.deepEqual(
  p.frames.map(f => f.tot),
  [15, null]
);
assert.equal(p.totale, 15);

// segni
assert.deepEqual(segni([10]), ['X']);
assert.deepEqual(segni([7, 3]), ['7', '/']);
assert.deepEqual(segni([0, 10]), ['-', '/'], 'dieci al secondo tiro è uno spare');
assert.deepEqual(segni([-1, 4]), ['F', '4']);
assert.deepEqual(segni([10, 10, 10], true), ['X', 'X', 'X']);
assert.deepEqual(segni([10, 7, 3], true), ['X', '7', '/']);
assert.deepEqual(segni([8, 2, 10], true), ['8', '/', 'X']);
assert.deepEqual(segni([0, 10, 4], true), ['-', '/', '4']);

// il fallo vale zero
assert.equal(punteggio([-1, 9, ...Array(18).fill(0)]).totale, 9);
assert.equal(punteggio([7, -1, ...Array(18).fill(0)]).totale, 7);

// frames
assert.deepEqual(frames([10, 3, 4, 5]), [[10], [3, 4], [5]]);

// a che punto è
assert.deepEqual(aChePunto([]), { frame: 1, tiro: 1, nuovi: true, finita: false });
assert.deepEqual(aChePunto([7]), { frame: 1, tiro: 2, nuovi: false, finita: false });
assert.deepEqual(aChePunto([10]), { frame: 2, tiro: 1, nuovi: true, finita: false });
assert.deepEqual(aChePunto([7, 2]), { frame: 2, tiro: 1, nuovi: true, finita: false });
const nove = Array(18).fill(0);
assert.deepEqual(aChePunto([...nove, 10]), { frame: 10, tiro: 2, nuovi: true, finita: false });
assert.deepEqual(aChePunto([...nove, 10, 6]), { frame: 10, tiro: 3, nuovi: false, finita: false });
assert.deepEqual(aChePunto([...nove, 10, 10]), { frame: 10, tiro: 3, nuovi: true, finita: false });
assert.deepEqual(aChePunto([...nove, 6, 4]), { frame: 10, tiro: 3, nuovi: true, finita: false });
assert.equal(aChePunto([...nove, 6, 3]).finita, true);
assert.equal(aChePunto([...nove, 6, 3]).frame, 11);

// squadre a frame alterni (Baker)
assert.deepEqual(
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(f => chiTira(f, 3)),
  [0, 1, 2, 0, 1, 2, 0, 1, 2, 0]
);
assert.equal(chiTira(10, 4), 1);
assert.equal(chiTira(5, 1), 0);

// chi vince: il più alto fra chi è ancora in gioco; pari merito tutti
assert.deepEqual(vincitori([{ tiri: Array(20).fill(4) }, { tiri: Array(20).fill(3) }]), [0]);
assert.deepEqual(vincitori([{ tiri: Array(20).fill(4) }, { tiri: Array(20).fill(4) }]), [0, 1]);
assert.deepEqual(vincitori([{ tiri: Array(20).fill(4), fuori: true }, { tiri: Array(20).fill(3) }]), [1]);
assert.deepEqual(vincitori([{ tiri: [], fuori: true }]), []);

console.log('PASS Regole del bowling: punti, segni, frame, squadre a frame alterni, chi vince.');
