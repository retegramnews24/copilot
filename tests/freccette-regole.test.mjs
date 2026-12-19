// Prova delle regole delle freccette (public/freccette-regole.js) e del volo (public/freccette-volo.js): punti di
// ogni zona del bersaglio, sui fili e nei 20 settori, lo «sballato» e la chiusura sulla doppia, la partita a turni (da
// soli, a squadre coi compagni che si danno il cambio, chi esce), il computer che sa chiudere, il volo che arriva dove
// si mira.
import assert from 'node:assert/strict';
import {
  NUMERI,
  punti,
  sigla,
  nome,
  freccia,
  nuovaPartita,
  chiTocca,
  segna,
  esce,
  media,
  miraDelComputer,
  puntoDiMira,
  decimi,
  ZERO,
  BRAVURE
} from '../public/freccette-regole.js';
import { lancio, vola, inVolo, MANO, H_BULL } from '../public/freccette-volo.js';

// ---------------- punti
const a = (x, y) => punti(x, y);
assert.deepEqual(a(0, 0), { punti: 50, molt: 2, numero: 25 }, 'bull');
assert.deepEqual(a(0, 63), { punti: 50, molt: 2, numero: 25 }, 'bull sul bordo');
assert.deepEqual(a(0, 64), { punti: 25, molt: 1, numero: 25 }, '25 appena fuori dal bull');
assert.deepEqual(a(0, 159), { punti: 25, molt: 1, numero: 25 });
assert.deepEqual(a(0, 160), { punti: 20, molt: 1, numero: 20 }, 'singolo 20 appena fuori dal 25');
assert.deepEqual(a(0, 990), { punti: 20, molt: 1, numero: 20 }, 'sul filo della tripla conta il singolo');
assert.deepEqual(a(0, 1030), { punti: 60, molt: 3, numero: 20 }, 'tripla 20');
assert.deepEqual(a(0, 1070), { punti: 60, molt: 3, numero: 20 });
assert.deepEqual(a(0, 1071), { punti: 20, molt: 1, numero: 20 });
assert.deepEqual(a(0, 1660), { punti: 40, molt: 2, numero: 20 }, 'doppia 20');
assert.deepEqual(a(0, 1701), ZERO, 'fuori dalla doppia');
assert.deepEqual(a(0, -1030), { punti: 9, molt: 3, numero: 3 }, 'tripla 3 in basso');
assert.deepEqual(a(1030, 0), { punti: 18, molt: 3, numero: 6 }, 'tripla 6 a destra');
assert.deepEqual(a(-1660, 0), { punti: 22, molt: 2, numero: 11 }, 'doppia 11 a sinistra');
// i 20 settori: al centro di ognuno, sulla tripla
for (let k = 0; k < 20; k++) {
  const d = (k * 18 * Math.PI) / 180;
  const p = a(Math.round(Math.sin(d) * 1030), Math.round(Math.cos(d) * 1030));
  assert.equal(p.numero, NUMERI[k], 'settore ' + k);
  assert.equal(p.molt, 3);
}
// vicino al filo fra 20 e 1 (a 9°): un decimo di mm di qua o di là
{
  const r = 1300,
    d = (9 * Math.PI) / 180,
    ox = Math.sin(d) * r,
    oy = Math.cos(d) * r;
  assert.equal(a(Math.floor(ox) - 1, Math.round(oy)).numero, 20);
  assert.equal(a(Math.ceil(ox) + 1, Math.round(oy)).numero, 1);
}
assert.equal(sigla({ punti: 60, molt: 3, numero: 20 }), 'T20');
assert.equal(sigla({ punti: 50, molt: 2, numero: 25 }), 'BULL');
assert.equal(sigla(ZERO), '—');
assert.equal(nome({ punti: 32, molt: 2, numero: 16 }), 'Doppia 16');

// ---------------- sballato e chiusura
const T20 = { punti: 60, molt: 3, numero: 20 },
  D16 = { punti: 32, molt: 2, numero: 16 },
  S16 = { punti: 16, molt: 1, numero: 16 },
  BULL = { punti: 50, molt: 2, numero: 25 };
assert.deepEqual(freccia(501, 501, T20, 0), { resto: 441, esito: 'avanti' });
assert.deepEqual(freccia(441, 501, T20, 2), { resto: 381, esito: 'fine' }, 'terza freccia: fine del turno');
assert.deepEqual(freccia(32, 32, D16, 0), { resto: 0, esito: 'chiuso' });
assert.deepEqual(freccia(32, 32, S16, 0), { resto: 16, esito: 'avanti' });
assert.deepEqual(freccia(16, 40, S16, 1), { resto: 40, esito: 'sballato' }, 'a zero senza doppia');
assert.deepEqual(freccia(17, 40, S16, 1), { resto: 40, esito: 'sballato' }, 'resta 1');
assert.deepEqual(freccia(30, 90, T20, 1), { resto: 90, esito: 'sballato' }, 'sotto zero');
assert.deepEqual(freccia(50, 50, BULL, 0), { resto: 0, esito: 'chiuso' }, 'il bull chiude');

// ---------------- partita: due giocatori
{
  const p = nuovaPartita(301, [['a'], ['b']]);
  assert.deepEqual(chiTocca(p), { lato: 0, id: 'a' });
  segna(p, T20);
  segna(p, T20);
  assert.equal(segna(p, T20), 'fine');
  assert.equal(p.lati[0].resto, 121);
  assert.deepEqual(chiTocca(p), { lato: 1, id: 'b' });
  segna(p, T20);
  segna(p, T20);
  segna(p, T20);
  assert.deepEqual(chiTocca(p), { lato: 0, id: 'a' });
  // a: 121 → T20 (61) → T19 (4) → D2 chiude
  segna(p, T20);
  segna(p, { punti: 57, molt: 3, numero: 19 });
  assert.equal(segna(p, { punti: 4, molt: 2, numero: 2 }), 'chiuso');
  assert.ok(p.finita);
  assert.deepEqual(p.vincitori, [0]);
  assert.equal(chiTocca(p), null);
  assert.equal(media(p.lati[0]), ((60 * 4 + 57 + 4) / 6) * 3, 'media a turno: 301 in sei freccette');
}
// sballato: il turno finisce subito e passa all'altro
{
  const p = nuovaPartita(301, [['a'], ['b']]);
  p.lati[0].resto = 40;
  p.turno.inizio = 40;
  assert.equal(segna(p, T20), 'sballato');
  assert.equal(p.lati[0].resto, 40);
  assert.deepEqual(chiTocca(p), { lato: 1, id: 'b' });
}
// a squadre: i compagni si danno il cambio a ogni turno della squadra
{
  const p = nuovaPartita(501, [['a1', 'a2'], ['b1', 'b2']]);
  const chi = [];
  for (let i = 0; i < 12; i++) {
    chi.push(chiTocca(p).id);
    segna(p, ZERO);
  }
  // 3 freccette per turno: a1 a1 a1, b1 b1 b1, a2 a2 a2, b2 b2 b2
  assert.deepEqual(chi, ['a1', 'a1', 'a1', 'b1', 'b1', 'b1', 'a2', 'a2', 'a2', 'b2', 'b2', 'b2']);
  // a2 esce: la squadra a continua con a1
  esce(p, 'a2');
  assert.equal(chiTocca(p).id, 'a1');
  assert.ok(!p.finita);
}
// chi esce durante il suo turno: il turno a metà non conta, tocca al prossimo; restato uno solo, finita senza vincitori
{
  const p = nuovaPartita(501, [['a'], ['b'], ['c']]);
  segna(p, T20);
  esce(p, 'a');
  assert.equal(p.lati[0].resto, 501);
  assert.deepEqual(chiTocca(p), { lato: 1, id: 'b' });
  esce(p, 'c');
  assert.ok(p.finita);
  assert.deepEqual(p.vincitori, []);
}

// ---------------- il computer
assert.deepEqual(miraDelComputer(501), { numero: 20, molt: 3 });
assert.deepEqual(miraDelComputer(40), { numero: 20, molt: 2 });
assert.deepEqual(miraDelComputer(32), { numero: 16, molt: 2 });
assert.deepEqual(miraDelComputer(50), { numero: 25, molt: 2 });
assert.deepEqual(miraDelComputer(41), { numero: 9, molt: 1 }, '41: 9 lascia 32');
assert.deepEqual(miraDelComputer(3), { numero: 1, molt: 1 }, '3: 1 lascia 2');
assert.deepEqual(miraDelComputer(61, 1), { numero: 19, molt: 3 }, '61 con una freccia: T19 lascia 4');
assert.deepEqual(miraDelComputer(100), { numero: 20, molt: 3 }, '100: T20 lascia 40');
assert.deepEqual(miraDelComputer(81), { numero: 19, molt: 3 }, '81: T19 lascia 24');
// il computer chiude sempre senza mai sballare, se tira perfetto (ogni resto da 2 a 170 che si può chiudere)
for (let r = 2; r <= 170; r++) {
  let resto = r,
    dentro = 0;
  for (let turno = 0; turno < 6 && resto > 0; turno++) {
    const inizio = resto;
    for (let f = 0; f < 3 && resto > 0; f++) {
      const m = miraDelComputer(resto, 3 - f);
      const q = puntoDiMira(m.numero, m.molt);
      const pf = punti(decimi(q.x), decimi(q.y));
      assert.deepEqual([pf.numero, pf.molt], [m.numero, m.molt], 'il punto di mira è nella zona giusta: ' + r);
      const e = freccia(resto, inizio, pf, f);
      assert.notEqual(e.esito, 'sballato', 'sballato da ' + r);
      resto = e.resto;
      dentro++;
    }
  }
  assert.equal(resto, 0, 'chiude da ' + r);
}
assert.ok(BRAVURE.campione < BRAVURE.pub && BRAVURE.pub < BRAVURE.principiante);

// ---------------- il volo: un tiro perfetto arriva dove si mira
for (const [x, y] of [
  [0, 0.103],
  [0.05, -0.12],
  [-0.15, 0.08],
  [0, 0]
]) {
  const f = vola(lancio(x, y));
  assert.equal(f.cosa, 'bersaglio');
  assert.ok(Math.abs(f.x - x) < 0.0005 && Math.abs(f.y - y) < 0.0005, 'arriva dove si mira: ' + [x, y, f.x, f.y]);
  assert.ok(f.t > 0.35 && f.t < 0.45, 'circa 0,4 s di volo');
}
// più forte arriva più in alto, più piano più in basso
assert.ok(vola(lancio(0, 0, 1.05)).y > 0.03);
assert.ok(vola(lancio(0, 0, 0.95)).y < -0.03);
assert.equal(vola(lancio(0, 0, 1.3)).cosa !== 'bersaglio', true, 'molto più forte: fuori dal bersaglio');
// inVolo a metà strada è sulla stessa parabola
{
  const v = lancio(0, 0.103),
    f = vola(v),
    m = inVolo(v, f.t);
  assert.ok(Math.abs(m.pos.y - (H_BULL + 0.103)) < 0.002 && m.pos.z < MANO.z);
}
console.log('PASS Freccette: punti, sballato e chiusura, turni anche a squadre, computer che chiude, volo.');
