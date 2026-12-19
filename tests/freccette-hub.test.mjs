// Prova del server delle freccette (server/club/freccette-hub.js, logica in public/freccette-partita.js): allenamento
// al bersaglio (uno alla volta, i tiri visti da chi guarda), sala d'attesa con squadre e 501/301, partita a turni di
// tre freccette, tiro di chi non tocca rifiutato, freccia che vale zero dopo 40 secondi, compagni che si danno il
// cambio, chi esce, chi vince col premio.
import assert from 'node:assert/strict';
import { FreccetteHub, SALTO, DOPO_TIRO, CAMBIO } from '../server/club/freccette-hub.js';
import { NUMERI } from '../public/freccette-regole.js';

const socket = () => ({
  msgs: [],
  send(m) {
    this.msgs.push(JSON.parse(m));
  }
});
const ultimo = ws => ws.msgs.filter(m => !m.no && m.type === 'freccette').at(-1);
const eventi = ws => ws.msgs.flatMap(m => m.ev || []);
const rifiuto = ws => ws.msgs.filter(m => m.no).at(-1)?.no;
let ora = 1_000_000;
const premiati = [];
class Prova extends FreccetteHub {
  premio(id) {
    premiati.push(id);
  }
}
const hub = new Prova();
const dice = (ws, id, b) => hub.message(ws, id, { type: 'freccette', ...b }, ora);
// punti del bersaglio in decimi di mm: tripla 20, 20, doppia 16, fuori
const T20 = { x: 0, y: 1030, cosa: 'bersaglio' },
  S20 = { x: 0, y: 1300, cosa: 'bersaglio' },
  FUORI = { x: 0, y: 3000, cosa: 'contorno' };
// il tempo che passa a piccoli passi, coi telefoni che si fanno sentire (come i veri, ogni pochi secondi)
const vivi = [];
const aspetta = ms => {
  for (let fatto = 0; fatto < ms; fatto += 5000) {
    ora += Math.min(5000, ms - fatto);
    for (const [ws, id] of vivi) dice(ws, id, { action: 'watch' });
    hub.tick(ora);
  }
};
// il punto (decimi di mm) al centro del settore di un numero, a una distanza dal centro
const zona = (numero, r) => {
  const d = (NUMERI.indexOf(numero) * 18 * Math.PI) / 180;
  return { x: Math.round(Math.sin(d) * r), y: Math.round(Math.cos(d) * r), cosa: 'bersaglio' };
};
const tira = (ws, id, t) => {
  dice(ws, id, { action: 'tiro', ...t });
  ora += CAMBIO + 1; // abbastanza per la prossima, anche a cambio di turno
  for (const [w, i] of vivi) dice(w, i, { action: 'watch' });
};

const [A, B, C, D, E] = [socket(), socket(), socket(), socket(), socket()];
// ---------------- allenamento: il bersaglio è di uno solo, chi guarda vede i tiri
dice(A, 1, { action: 'allena' });
assert.equal(ultimo(A).bersaglio, '1');
dice(B, 2, { action: 'allena' });
assert.equal(rifiuto(B), 'occupato');
dice(B, 2, { action: 'watch' });
dice(A, 1, { action: 'tiroAllena', ...T20 });
const visto = ultimo(B).ev.find(e => e.e === 'tiro');
assert.ok(visto && visto.solo && visto.id === '1' && visto.f.punti === 60, 'chi guarda vede la tripla 20');
const quanti = B.msgs.length;
dice(A, 1, { action: 'tiroAllena', x: 1.5, y: 0, cosa: 'bersaglio' });
assert.equal(B.msgs.length, quanti, 'numeri non interi: niente');

// ---------------- sala d'attesa, 301, ognuno per sé
dice(B, 2, { action: 'crea', squadre: 0, gioco: 301 });
assert.equal(ultimo(B).sala.gioco, 301);
assert.equal(ultimo(B).sala.perche, 'servono almeno 2 giocatori');
dice(C, 3, { action: 'entra' });
dice(C, 3, { action: 'via' }); // solo chi ha creato fa partire
assert.ok(ultimo(C).sala);
dice(B, 2, { action: 'gioco', g: 501 });
assert.equal(ultimo(B).sala.gioco, 501);
dice(B, 2, { action: 'gioco', g: 301 });
dice(B, 2, { action: 'via' });
let s = ultimo(B);
assert.equal(s.sala, null);
assert.equal(s.partita.fase, 'gioco');
assert.equal(s.partita.gioco, 301);
assert.equal(s.bersaglio, null, 'chi si allenava lascia il bersaglio');
assert.equal(s.partita.tocca, '2', 'comincia chi ha creato');
dice(A, 1, { action: 'allena' });
assert.equal(rifiuto(A), 'occupato', 'durante la partita niente allenamento');

// il tiro di chi non tocca non conta
dice(C, 3, { action: 'tiro', ...T20 });
assert.equal(ultimo(C).partita.lati[1].resto, 301);
// 2: T20, T20, T20 → 121; troppo presto per la seconda: non conta
dice(B, 2, { action: 'tiro', ...T20 });
dice(B, 2, { action: 'tiro', ...T20 });
assert.equal(ultimo(B).partita.lati[0].resto, 241, 'la seconda freccia prima di 1,5 s non conta');
ora += DOPO_TIRO + 1;
tira(B, 2, T20);
tira(B, 2, T20);
s = ultimo(B);
assert.equal(s.partita.lati[0].resto, 121);
assert.equal(s.partita.tocca, '3');
assert.deepEqual(s.partita.lati[0].ultimo.map(f => f.punti), [60, 60, 60]);
// 3: un tiro fuori, poi aspetta: dopo 40 s la freccia vale zero (salto)
tira(C, 3, FUORI);
vivi.push([B, 2], [C, 3]);
const salti = () => C.msgs.flatMap(m => m.ev || []).filter(e => e.e === 'salto' && e.id === '3').length;
aspetta(SALTO + 1000);
assert.equal(salti(), 1, 'dopo 40 s la freccia vale zero');
aspetta(SALTO + DOPO_TIRO + 1000);
assert.equal(salti(), 2);
aspetta(CAMBIO + 1); // dopo la terza si tolgono le freccette
s = ultimo(B);
assert.equal(s.partita.tocca, '2', 'tre freccette (una fuori, due saltate): tocca a 2');
assert.equal(s.partita.lati[1].resto, 301);
// 2: 121 → T20 (61) → T19? qui: S20 (41) → sballato con T20 (41-60 < 0): torna a 121
tira(B, 2, T20);
tira(B, 2, S20);
tira(B, 2, T20);
s = ultimo(B);
assert.equal(s.partita.lati[0].resto, 121, 'sballato: torna a 121');
assert.ok(eventi(B).some(e => e.esito === 'sballato'));
assert.equal(s.partita.tocca, '3');
// 3 tira tre 20 (241); 2: 121 → T20 (61) → S20 (41) → S20 (21), fine turno
tira(C, 3, S20);
tira(C, 3, S20);
tira(C, 3, S20);
assert.equal(ultimo(C).partita.lati[1].resto, 241);
tira(B, 2, T20);
tira(B, 2, S20);
tira(B, 2, S20);
assert.equal(ultimo(B).partita.lati[0].resto, 21);
tira(C, 3, S20);
tira(C, 3, S20);
tira(C, 3, S20);
// 2: singolo 5 (16), poi doppia 16 (32 > 16): sballato, torna a 21
tira(B, 2, zona(5, 1300));
assert.equal(ultimo(B).partita.lati[0].resto, 16);
tira(B, 2, zona(16, 1660));
assert.equal(ultimo(B).partita.lati[0].resto, 21);
assert.equal(ultimo(B).partita.tocca, '3');
tira(C, 3, S20);
tira(C, 3, S20);
tira(C, 3, S20);
// 2: singolo 5 (16) → doppia 8 chiude
const S5 = zona(5, 1300),
  D8 = zona(8, 1660);tira(B, 2, S5);
tira(B, 2, D8);
s = ultimo(B);
assert.equal(s.partita.fase, 'fine');
assert.deepEqual(s.partita.vincitori, [0]);
assert.ok(eventi(B).some(e => e.e === 'fine'));
assert.deepEqual(premiati, ['2'], 'premio a chi ha chiuso');
dice(C, 3, { action: 'tiro', ...T20 });
assert.equal(ultimo(C).partita.fase, 'fine', 'a partita finita i tiri non contano');

// ---------------- a squadre: i compagni si danno il cambio; chi esce, la squadra continua
premiati.length = 0;
aspetta(100000); // il tabellone vecchio se ne va
assert.equal(ultimo(B).partita, null);
vivi.length = 0;
vivi.push([A, 1], [B, 2], [C, 3], [D, 4]);
dice(A, 1, { action: 'crea', squadre: 2, gioco: 501 });
dice(B, 2, { action: 'entra' });
dice(C, 3, { action: 'entra' });
dice(D, 4, { action: 'entra' });
s = ultimo(A);
assert.deepEqual(
  s.sala.giocatori.map(g => g.squadra),
  [0, 1, 0, 1],
  'squadre in giro'
);
assert.equal(s.sala.perche, null);
dice(E, 5, { action: 'entra' });
dice(E, 5, { action: 'squadra', s: 0 });
dice(E, 5, { action: 'esci' });
dice(A, 1, { action: 'via' });
s = ultimo(A);
assert.deepEqual(
  s.partita.lati.map(l => l.membri),
  [
    ['1', '3'],
    ['2', '4']
  ]
);
const chi = [];
for (let i = 0; i < 12; i++) {
  const t = ultimo(A).partita.tocca;
  chi.push(t);
  tira([A, B, C, D][Number(t) - 1], Number(t), S20);
}
assert.deepEqual(chi, ['1', '1', '1', '2', '2', '2', '3', '3', '3', '4', '4', '4']);
// 3 esce: la squadra 0 continua con 1
dice(C, 3, { action: 'lascia' });
assert.equal(ultimo(A).partita.tocca, '1');
// la squadra 1 esce tutta: finita, nessun vincitore (in gioco ne resta una sola)
dice(B, 2, { action: 'lascia' });
dice(D, 4, { action: 'lascia' });
s = ultimo(A);
assert.equal(s.partita.fase, 'fine');
assert.deepEqual(s.partita.vincitori, []);
assert.deepEqual(premiati, []);

// ---------------- chi chiude il telefono esce dalla sala
ora += 100000;
hub.tick(ora);
dice(A, 1, { action: 'crea', squadre: 0, gioco: 501 });
dice(B, 2, { action: 'entra' });
hub.leave(B, ora);
assert.equal(ultimo(A).sala.giocatori.length, 1);
hub.stop();
console.log('PASS Freccette (server): allenamento, sala, turni, salto, sballato, chiusura col premio, squadre, uscite.');
