// Ping pong in due (docs/ping-pong.md, «In due»): il server (server/club/pingpong-hub.js) e il tiro verso l'altro
// (tiroInDue in public/lobby3d/pingpong-tiro.js).
import assert from 'node:assert/strict';
import { PingPongHub, giudica, battente, PUNTI, PAUSA } from '../server/club/pingpong-hub.js';
import {
  PORTATA,
  TAVOLO,
  nuova,
  alPiano,
  tiro,
  tiroInDue,
  specchio,
  portaLarga,
  passo
} from '../public/lobby3d/pingpong-tiro.js';

// ---------- il tiro in due: rimbalzo vicino al punto scelto e pallina sulla racchetta dell'altro ----------
let seme = 7;
const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
const da = [PORTATA.X, (PORTATA.yMin + PORTATA.yMax) / 2, (PORTATA.zMin + PORTATA.zMax) / 2];
for (let i = 0; i < 30; i++) {
  const mira = { x: -0.3 - caso() * 1.0, z: -0.7 + caso() * 1.4 };
  const s = tiroInDue(da, mira, PORTATA, caso);
  assert.ok(s, 'un tiro buono c’è sempre');
  // la pallina passa dalla racchetta dell'altro (la mia zona, girata)
  const c = alPiano(nuova(da, s.v), -PORTATA.X, -1);
  assert.ok(c, 'arriva alla racchetta dell’altro');
  const [, y, z] = specchio(c.p);
  assert.ok(y > PORTATA.yMin - 0.01 && y < PORTATA.yMax + 0.01, 'altezza giusta: ' + y);
  assert.ok(z > PORTATA.zMin - 0.01 && z < PORTATA.zMax + 0.01, 'di lato giusto: ' + z);
  // e il server lo giudica buono
  assert.ok(giudica(0, da, s.v).buono);
  // dal posto 1 (tutto girato) uguale
  assert.ok(giudica(1, specchio(da), specchio(s.v)).buono);
}
// la porta larga (docs/ping-pong.md, «Mira che conta»): la racchetta dell'altro va da sola dove arriva la pallina, quindi
// la pallina va dove si mira (in media entro 20 cm), sempre dentro la porta, il tiro scelto è sempre il migliore e la
// riga (il rimbalzo «a» del tiro) finisce dove rimbalza davvero
{
  const porta = portaLarga(PORTATA.X);
  let somma = 0,
    n = 0;
  const lati = [];
  for (const parte of [
    [PORTATA.X, 1.0, -0.55],
    [PORTATA.X, 1.1, 0.4]
  ])
    for (const tempo of ['veloce', 'lento'])
      for (const x of [-0.35, -0.6, -0.85, -1.1, -1.3])
        for (const z of [-0.65, -0.33, 0, 0.33, 0.65]) {
          const mira = { x, z };
          const s = tiroInDue(parte, mira, porta, undefined, tempo);
          assert.ok(s, 'un tiro c’è sempre');
          assert.deepEqual(
            tiroInDue(parte, mira, porta, undefined, tempo),
            s,
            'sempre lo stesso, il migliore'
          );
          const b = nuova(parte, s.v);
          let r = null;
          for (let t = 0; t < 4 && !r; t += 0.001) r = passo(b, 0.001).find(e => e.tipo === 'tavolo');
          assert.ok(Math.hypot(r.x - s.a.x, r.z - s.a.z) < 0.02, 'la riga finisce sul rimbalzo');
          somma += Math.hypot(r.x - x, r.z - z);
          n++;
          const c = alPiano(nuova(parte, s.v), -porta.X, -1);
          const [, y, zz] = specchio(c.p);
          assert.ok(y > porta.yMin - 0.01 && y < porta.yMax + 0.01, 'altezza nella porta: ' + y);
          assert.ok(zz > porta.zMin - 0.01 && zz < porta.zMax + 0.01, 'di lato nella porta: ' + zz);
          lati.push(zz);
          assert.ok(giudica(0, parte, s.v).buono, 'il server lo giudica buono');
        }
  assert.ok(somma / n < 0.2, 'in media vicino al punto mirato: ' + (somma / n).toFixed(3));
  assert.ok(Math.max(...lati) - Math.min(...lati) > 1, 'arriva su tutta la larghezza della porta');
}
// fuori dal tavolo va fuori
const fuori = tiroInDue(da, { x: -TAVOLO.L2 - 0.12, z: 0 }, PORTATA, caso);
assert.equal(giudica(0, da, fuori.v).why, 'fuori');
// nella propria metà: rimbalzo sbagliato
assert.equal(giudica(0, da, tiro(da, { x: 0.5, z: 0 }, 0.5).v).why, 'rimbalzo nella sua metà');
// battuta: due a testa
assert.deepEqual(
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
    [2, 2]
  ].map(s => battente(s, 1)),
  [1, 1, 0, 0, 1]
);

// ---------- il server ----------
const got = new Map();
const sock = name => {
  const ws = { name, send: m => (got.get(ws) || got.set(ws, []).get(ws)).push(JSON.parse(m)) };
  return ws;
};
const last = ws => (got.get(ws) || []).at(-1);
const eventi = ws => (got.get(ws) || []).flatMap(m => m.ev || []);
const hub = new PingPongHub();
const anna = sock('anna'),
  bruno = sock('bruno'),
  carla = sock('carla');
let ora = 1000;
hub.message(carla, 3, { action: 'watch' }, ora);
assert.equal(last(carla).game, null);
// Anna da sola: niente partita sul server (gioca col computer nel telefono)
hub.message(anna, 1, { action: 'join', slot: 0 }, ora);
assert.equal(hub.g, null);
assert.deepEqual(last(carla).posti, ['1', null]);
// stesso posto: occupato
hub.message(bruno, 2, { action: 'join', slot: 0 }, (ora += 100));
assert.ok(got.get(bruno).some(m => m.no === 'occupato'));
// Bruno all'altra racchetta: parte la partita vera, batte Anna (seduta prima)
hub.message(bruno, 2, { action: 'join', slot: 1 }, (ora += 100));
assert.ok(hub.g);
assert.equal(hub.g.serve, 0);
assert.ok(eventi(carla).some(e => e.e === 'via' && e.first === 0));
hub.stop();
// battuta troppo presto: il server aspetta la pausa
hub.message(anna, 1, { action: 'lancio' }, ora + 10);
assert.equal(hub.g.phase, 'attesa');
ora += PAUSA + 50;
// solo chi batte lancia
hub.message(bruno, 2, { action: 'lancio' }, ora);
assert.equal(hub.g.phase, 'attesa');
hub.message(anna, 1, { action: 'lancio' }, ora);
assert.equal(hub.g.phase, 'volo');
assert.equal(hub.g.expect, 0);
// colpo buono di Anna: ora tocca a Bruno; il colpo arriva a tutti, anche a chi guarda
const v = tiroInDue(da, { x: -0.8, z: 0.2 }, PORTATA, caso).v;
hub.message(anna, 1, { action: 'colpo', p: da, v, dt: 0.1 }, (ora += 900));
assert.equal(hub.g.expect, 1);
const colpo = eventi(carla).find(e => e.e === 'colpo');
assert.equal(colpo.s, 0);
assert.deepEqual(
  colpo.p,
  da.map(x => Math.round(x * 1000) / 1000)
);
// Anna non può colpire di nuovo
hub.message(anna, 1, { action: 'colpo', p: da, v, dt: 0.1 }, ora + 10);
assert.equal(hub.g.expect, 1);
// Bruno la sbaglia (troppo presto): punto ad Anna
hub.message(bruno, 2, { action: 'perso', why: 'presto' }, (ora += 900));
assert.deepEqual(hub.g.score, [1, 0]);
assert.ok(eventi(anna).some(e => e.e === 'punto' && e.s === 0 && e.why === 'presto'));
assert.equal(hub.g.serve, 0, 'seconda battuta ancora di Anna');
// Anna batte fuori: il punto a Bruno arriva quando la pallina cade (non subito)
ora += PAUSA + 50;
hub.message(anna, 1, { action: 'lancio' }, ora);
hub.message(anna, 1, { action: 'colpo', p: da, v: fuori.v, dt: 0.05 }, (ora += 900));
assert.equal(hub.g.phase, 'decidi');
hub.tick(ora + 50);
assert.deepEqual(hub.g.score, [1, 0]);
hub.tick((ora += 3000));
assert.deepEqual(hub.g.score, [1, 1]);
assert.equal(hub.g.serve, 1, 'ora batte Bruno');
// Bruno batte e poi tace: dopo un po' il punto va ad Anna
ora += PAUSA + 50;
hub.message(bruno, 2, { action: 'lancio' }, ora);
hub.message(anna, 1, { action: 'watch' }, (ora += 5000));
hub.message(bruno, 2, { action: 'watch' }, ora);
hub.tick((ora += 5000));
assert.deepEqual(hub.g.score, [2, 1]);
// fino a 7: la partita finisce, vince Anna
while (hub.g.phase !== 'fine') {
  ora += PAUSA + 50;
  const s = hub.g.serve,
    [ws, id] = s ? [bruno, 2] : [anna, 1],
    [altroWs, altroId] = s ? [anna, 1] : [bruno, 2];
  hub.message(ws, id, { action: 'lancio' }, ora);
  hub.message(ws, id, { action: 'colpo', p: s ? specchio(da) : da, v: s ? specchio(v) : v, dt: 0.1 }, ora);
  hub.message(altroWs, altroId, { action: 'perso', why: 'non presa' }, (ora += 1500));
}
assert.equal(hub.g.score[0] + hub.g.score[1] >= PUNTI, true);
assert.equal(hub.g.winner, hub.g.score[0] === PUNTI ? 0 : 1);
// «di nuovo»: partita nuova, batte di nuovo chi si è seduto prima
hub.message(bruno, 2, { action: 'again' }, (ora += 100));
assert.deepEqual(hub.g.score, [0, 0]);
assert.equal(hub.g.serve, 0);
// Bruno va via: partita annullata, Anna torna al computer (Carla guarda ancora)
hub.message(carla, 3, { action: 'watch' }, ora);
hub.message(bruno, 2, { action: 'leave' }, (ora += 100));
assert.equal(hub.g, null);
assert.ok(eventi(anna).some(e => e.e === 'stop'));
assert.deepEqual(last(carla).posti, ['1', null]);
// chi tace troppo libera il posto
hub.message(bruno, 2, { action: 'join', slot: 1 }, (ora += 100));
assert.ok(hub.g);
hub.tick((ora += 25000));
assert.equal(hub.g, null);
hub.stop();
console.log('ping pong in due: ok');
