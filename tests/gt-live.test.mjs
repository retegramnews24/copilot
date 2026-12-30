// Binotto GT dal vivo sugli schermi dei cabinati (server/club/club-gt-live.js; docs/binotto-gt.md, «Il gioco dentro
// la Lobby»): il server gira le fotografie di chi è seduto a un cabinato solo a chi guarda quel cabinato.
import assert from 'node:assert/strict';
import { GtLive, idPista, validGtLive, GT_LIVE_GAP, GT_WATCH_FOR } from '../server/club/club-gt-live.js';
import { PISTE, definizione } from '../public/binotto-gt/circuiti.js';

const ws = () => ({
  inbox: [],
  send(t) {
    this.inbox.push(JSON.parse(t));
  }
});
const seduto = (id, slot) => ({ user: { id }, inClub: true, clubPose: { station: 'binotto-gt', slot } });
const foto = [1, 2, 0.5, 30, 0.1, 0, 0, 0];

assert.equal(validGtLive(foto), true);
assert.equal(validGtLive([...foto, 5, 6, 7]), true);
assert.equal(validGtLive([...foto, 5, 6]), false); // altre auto a tre numeri
assert.equal(validGtLive(foto.slice(0, 7)), false);
assert.equal(validGtLive([...foto.slice(0, 7), NaN]), false);
assert.equal(validGtLive([...foto, ...new Array(24).fill(1)]), false); // più di 7 altre auto

const live = new GtLive();
const io = ws(),
  amico = ws(),
  lontano = ws();
const chi = seduto(7, 1);
let t = 1000;
live.message(amico, { inClub: true }, { type: 'gt-watch', cab: 1 }, t);
live.message(lontano, { inClub: true }, { type: 'gt-watch', cab: 3 }, t);
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto }, (t += 100));
assert.equal(amico.inbox.length, 1);
assert.deepEqual(amico.inbox[0], { type: 'gt-live', cab: 1, from: '7', s: foto });
assert.equal(lontano.inbox.length, 0); // guarda un altro cabinato
assert.equal(io.inbox.length, 0); // a chi gioca non torna

// troppo presto, cabinato sbagliato, non seduto lì: niente
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto }, t + GT_LIVE_GAP - 1);
live.message(io, chi, { type: 'gt-live', cab: 2, s: foto }, (t += 200));
live.message(
  io,
  { user: { id: 8 }, clubPose: { station: 'walk' } },
  { type: 'gt-live', cab: 1, s: foto },
  (t += 200)
);
assert.equal(amico.inbox.length, 1);

// chi arriva dopo riceve subito l'ultima fotografia
const nuovo = ws();
live.message(nuovo, { inClub: true }, { type: 'gt-watch', cab: 1 }, (t += 50));
assert.equal(nuovo.inbox.length, 1);

// fine partita: chi guarda torna alla pianta
live.message(io, chi, { type: 'gt-live', cab: 1, end: true }, (t += 50));
assert.equal(amico.inbox.at(-1).end, true);
assert.equal(live.last[1], null);

// entro 5 m si guardano più cabinati insieme: le fotografie di tutti e due
const due = ws(),
  altro = seduto(9, 3);
live.message(due, { inClub: true }, { type: 'gt-watch', cab: 1 }, (t += 10));
live.message(due, { inClub: true }, { type: 'gt-watch', cab: 3 }, (t += 10));
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto }, (t += 100));
live.message(ws(), altro, { type: 'gt-live', cab: 3, s: foto }, (t += 10));
assert.deepEqual(
  due.inbox.map(m => m.cab),
  [1, 3]
);
// smette di guardarne uno: l'altro continua
live.message(due, { inClub: true }, { type: 'gt-watch', cab: 1, off: true }, (t += 10));
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto }, (t += 100));
live.message(ws(), altro, { type: 'gt-live', cab: 3, s: foto }, (t += 100));
assert.deepEqual(
  due.inbox.map(m => m.cab),
  [1, 3, 3]
);

// Binotto Rally ai cabinati 3 e 4 (numeri 2 e 3): con la fotografia arriva la prova (p); un p sbagliato si lascia fuori
const rally = seduto(10, 2),
  guarda = ws();
live.message(guarda, { inClub: true }, { type: 'gt-watch', cab: 2 }, (t += 10));
live.message(ws(), rally, { type: 'gt-live', cab: 2, s: foto, p: 3 }, (t += 100));
assert.deepEqual(guarda.inbox.at(-1), { type: 'gt-live', cab: 2, from: '10', s: foto, p: 3 });
live.message(ws(), rally, { type: 'gt-live', cab: 2, s: foto, p: 'x' }, (t += 100));
assert.equal('p' in guarda.inbox.at(-1), false);

// Binotto GT: c è la pista; una sbagliata si lascia fuori
live.message(amico, { inClub: true }, { type: 'gt-watch', cab: 1 }, (t += 10));
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto, c: 'nordschleife' }, (t += 100));
assert.equal(amico.inbox.at(-1).c, 'nordschleife');
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto, c: 12 }, (t += 100));
assert.equal('c' in amico.inbox.at(-1), false);
// ogni punto di ogni pista ci sta (il Nürburgring intero arriva a 6 km dal traguardo)
for (const { id } of PISTE) assert.ok(idPista(id), id);
for (const { id } of PISTE)
  for (const [x, z] of definizione(id).punti) assert.ok(validGtLive([x, z, ...foto.slice(2)]), id);

// chi guarda e non si fa più sentire esce dall'elenco
const prima = amico.inbox.length;
live.message(io, chi, { type: 'gt-live', cab: 1, s: foto }, (t += GT_WATCH_FOR + 1000));
assert.equal(amico.inbox.length, prima);

console.log(
  'PASS Binotto GT dal vivo: fotografie solo a chi guarda quel cabinato, ultima a chi arriva, fine partita.'
);
