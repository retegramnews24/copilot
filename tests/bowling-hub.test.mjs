// Prova del server del bowling (server/club/bowling-hub.js): allenamento su una pista, sala d'attesa con le squadre,
// partita coi tiri veri rifatti dalla fisica, frame alterni a squadre, tiro saltato dopo un minuto, chi esce, chi vince.
import assert from 'node:assert/strict';
import { BowlingHub, SALTO, DOPO_TIRO } from '../server/club/bowling-hub.js';
import { rilascio } from '../public/bowling-fisica.js';
import { punteggio } from '../public/bowling-regole.js';

const socket = () => ({
  msgs: [],
  send(m) {
    this.msgs.push(JSON.parse(m));
  }
});
const ultimo = ws => ws.msgs.filter(m => !m.no).at(-1);
let ora = 1_000_000;
const hub = new BowlingHub();
const dice = (ws, id, b) => hub.message(ws, id, { type: 'bowling', ...b }, ora);

// tiri: strike dalla tasca, canalina
const STRIKE = rilascio({ z0: 0.04, mira: 0.06, v: 8 });
const CANALINA = rilascio({ z0: 0.5, mira: 0.6, v: 8 });

const [A, B, C, D, E] = [socket(), socket(), socket(), socket(), socket()];
// allenamento: la pista è tua, un altro non la prende
dice(A, 1, { action: 'allena', pista: 3 });
assert.equal(ultimo(A).piste[3], '1');
dice(B, 2, { action: 'allena', pista: 3 });
assert.equal(B.msgs.at(-2)?.no ?? B.msgs.find(m => m.no)?.no, 'occupata');
dice(B, 2, { action: 'watch' });
dice(A, 1, { action: 'tiroAllena', q: STRIKE, fallo: false, birilli: 1023 });
assert.ok(
  ultimo(B).ev.some(e => e.e === 'tiro' && e.pista === 3 && e.id === '1'),
  'chi guarda vede il tiro'
);

// sala d'attesa, ognuno per sé: chi si allenava lascia la pista
dice(A, 1, { action: 'crea', squadre: 0 });
assert.equal(ultimo(A).piste[3], null);
assert.equal(ultimo(A).sala.perche, 'servono almeno 2 giocatori');
dice(B, 2, { action: 'entra' });
assert.equal(ultimo(B).sala.giocatori.length, 2);
assert.equal(ultimo(B).sala.perche, null);
dice(B, 2, { action: 'via' }); // solo chi ha creato fa partire
assert.ok(ultimo(B).sala);
// qualcuno si allena sulla pista 1: la partita prende prima quelle libere
dice(C, 3, { action: 'allena', pista: 0 });
dice(A, 1, { action: 'via' });
let s = ultimo(A);
assert.equal(s.sala, null);
assert.equal(s.partita.fase, 'gioco');
assert.deepEqual(
  s.partita.lati.map(l => l.pista),
  [1, 2],
  'piste libere da sinistra'
);
assert.equal(s.piste[0], '3', 'chi si allena altrove resta');
assert.deepEqual(
  s.partita.lati.map(l => l.tocca),
  ['1', '2']
);

// un tiro: il server rifà la fisica e conta i birilli
dice(A, 1, { action: 'tiro', q: STRIKE, fallo: false });
s = ultimo(A);
const t = s.ev.find(e => e.e === 'tiro');
assert.equal(t.n, 10, 'strike dalla tasca');
assert.deepEqual(s.partita.lati[0].tiri, [10]);
assert.equal(s.partita.lati[0].birilli, 1023);
// non tocca a lui due volte di fila prima che la palla sia arrivata
dice(A, 1, { action: 'tiro', q: STRIKE, fallo: false });
assert.deepEqual(ultimo(A).partita.lati[0].tiri, [10]);
// fallo: zero, birilli com'erano
ora += 3000;
dice(B, 2, { action: 'tiro', q: STRIKE, fallo: true });
assert.deepEqual(ultimo(B).partita.lati[1].tiri, [-1]);
assert.equal(ultimo(B).partita.lati[1].birilli, 1023);
// un tiro che non è il suo: niente
dice(C, 3, { action: 'tiro', q: STRIKE, fallo: false });
assert.equal(
  ultimo(C).partita.lati.reduce((a, l) => a + l.tiri.length, 0),
  2
);

// un minuto senza tirare: il tiro vale zero
// (i telefoni si fanno sentire ogni 3 secondi: chi tace da 20 esce)
for (let t = 0; t < DOPO_TIRO + SALTO + 1; t += 3000) {
  ora += 3000;
  for (const [ws, id] of [
    [A, 1],
    [B, 2],
    [C, 3]
  ])
    dice(ws, id, { action: 'watch' });
  hub.tick(ora);
}
s = ultimo(A);
assert.deepEqual(s.partita.lati[1].tiri, [-1, 0]);
assert.ok(s.ev.some(e => e.e === 'salto' && e.lato === 1));

// la partita fino in fondo: A tutti strike, B in canalina
// (anche il primo ha passato il minuto del frame 2: lì ha zero)
for (let k = 0; k < 40 && ultimo(A).partita.fase === 'gioco'; k++) {
  ora += 3000;
  const p = ultimo(A).partita;
  dice(A, 1, p.lati[0].tocca === '1' ? { action: 'tiro', q: STRIKE } : { action: 'watch' });
  dice(B, 2, p.lati[1].tocca === '2' ? { action: 'tiro', q: CANALINA } : { action: 'watch' });
}
s = ultimo(A);
assert.equal(s.partita.fase, 'fine');
assert.equal(punteggio(s.partita.lati[0].tiri).totale, 280); // X, -/ (spare), poi tutti strike
assert.equal(punteggio(s.partita.lati[1].tiri).totale, 0);
assert.deepEqual(s.partita.vincitori, [0]);

// a squadre: 2 squadre da 2, frame alterni
ora += 1000;
dice(A, 1, { action: 'crea', squadre: 2 });
for (const [ws, id] of [
  [B, 2],
  [C, 3],
  [D, 4]
])
  dice(ws, id, { action: 'entra' });
s = ultimo(A);
assert.deepEqual(
  s.sala.giocatori.map(g => g.squadra),
  [0, 1, 0, 1],
  'si entra nella squadra più piccola'
);
dice(B, 2, { action: 'squadra', s: 0 }); // 3 nella squadra 0, 1 nella 1
assert.equal(ultimo(B).sala.perche, 'ogni squadra deve avere almeno 2 giocatori');
dice(B, 2, { action: 'squadra', s: 1 });
dice(E, 5, { action: 'entra' });
dice(A, 1, { action: 'formato', squadre: 3 }); // chi ha creato cambia il formato: 5 in 3 squadre (2, 2, 1)
assert.equal(ultimo(A).sala.perche, 'ogni squadra deve avere almeno 2 giocatori');
dice(E, 5, { action: 'esci' });
dice(A, 1, { action: 'formato', squadre: 2 });
dice(A, 1, { action: 'via' });
s = ultimo(A);
assert.equal(s.partita.lati.length, 2);
assert.deepEqual(s.partita.lati[0].membri, ['1', '3']);
assert.deepEqual(s.partita.lati[1].membri, ['2', '4']);
// squadra 0: frame 1 il primo (1), frame 2 il secondo (3), frame 3 di nuovo il primo
assert.equal(s.partita.lati[0].tocca, '1');
ora += 3000;
dice(A, 1, { action: 'tiro', q: STRIKE });
assert.equal(ultimo(A).partita.lati[0].tocca, '3');
ora += 3000;
dice(C, 3, { action: 'tiro', q: CANALINA });
assert.equal(ultimo(A).partita.lati[0].tocca, '3', 'il frame 2 è tutto suo: secondo tiro');
ora += 3000;
dice(C, 3, { action: 'tiro', q: CANALINA });
assert.equal(ultimo(A).partita.lati[0].tocca, '1');

// chi esce: la squadra continua col compagno; se escono tutti la squadra è fuori e non può vincere
hub.leave(D, ora);
s = ultimo(A);
assert.deepEqual(s.partita.lati[1].usciti, ['4']);
assert.equal(s.partita.lati[1].tocca, '2');
hub.leave(B, ora);
s = ultimo(A);
assert.equal(s.partita.lati[1].fuori, true);
// resta una squadra sola: finisce la sua partita, ma senza premio
for (let k = 0; k < 40 && ultimo(A).partita.fase === 'gioco'; k++) {
  ora += 3000;
  const tocca = ultimo(A).partita.lati[0].tocca;
  dice(tocca === '1' ? A : C, Number(tocca), { action: 'tiro', q: CANALINA });
}
assert.equal(ultimo(A).partita.fase, 'fine');
assert.deepEqual(ultimo(A).partita.vincitori, []);

console.log(
  'PASS Server del bowling: allenamento, sala d\u2019attesa, squadre a frame alterni, tiri, salto, uscite.'
);
