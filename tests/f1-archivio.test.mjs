// La gara di F1 nell'archivio a blocchi (server/games/f1-archivio.js, analisi 11.8): si rilegge uguale, a ogni
// salvataggio si riscrive solo l'ultimo blocco, una gara salvata nel modo vecchio si legge lo stesso.
import assert from 'node:assert/strict';
import { storeRace, loadRace, BLOCK, KEY } from '../server/games/f1-archivio.js';

// archivio finto come quello dei Durable Object: get e put di una chiave o di tante (al massimo 128)
function fakeStorage() {
  const data = new Map(),
    log = { puts: 0, keys: 0, bytes: 0 };
  return {
    data,
    log,
    async get(k) {
      if (!Array.isArray(k)) return structuredClone(data.get(k));
      assert.ok(k.length <= 128, 'al massimo 128 chiavi per lettura');
      return new Map(k.filter(x => data.has(x)).map(x => [x, structuredClone(data.get(x))]));
    },
    async put(k, v) {
      const entries = typeof k === 'string' ? { [k]: v } : k;
      assert.ok(Object.keys(entries).length <= 128, 'al massimo 128 chiavi per scrittura');
      log.puts++;
      for (const [key, value] of Object.entries(entries)) {
        log.keys++;
        log.bytes += JSON.stringify(value).length;
        data.set(key, structuredClone(value));
      }
    }
  };
}
const round = n => ({
  kind: 'round',
  moves: Array.from({ length: 8 }, (_, i) => ({
    x: n + i,
    y: n,
    gear: 3,
    crash: false,
    stop: { x: n, y: i }
  })),
  auto: Array(8).fill(false)
});
// una gara a 8 con n giri di mosse
function race(n) {
  return {
    room: 'r1',
    phase: 'race',
    revision: n,
    moves: Array.from({ length: n }, (_, k) => round(k)),
    race: {
      turn: 0,
      cars: Array.from({ length: 8 }, (_, i) => ({
        pos: { x: i, y: 0 },
        path: Array.from({ length: n }, (_, k) => ({ x: k, y: i, lap: 1 }))
      }))
    },
    pending: Array(8).fill(null)
  };
}

// --- si rilegge uguale
{
  const s = fakeStorage(),
    m = race(250);
  const known = await storeRace(s, m);
  assert.equal(known['f1-moves'], 250);
  assert.equal(s.data.get(KEY).moves.length, 0, 'le mosse non stanno più in "f1"');
  assert.ok(s.data.has('f1-moves:2') && !s.data.has('f1-moves:3'));
  assert.ok(s.data.has('f1-path:7:2'));
  const back = await loadRace(s);
  assert.deepEqual(back.m, m);
  assert.deepEqual(back.known, known);
}

// --- a ogni giro nuovo si riscrive solo l'ultimo blocco di ogni elenco, anche in una gara lunghissima
{
  const s = fakeStorage();
  let m = race(2000),
    known = await storeRace(s, m);
  const full = s.log.bytes;
  for (let k = 2000; k < 2010; k++) {
    ({ m, known } = await loadRace(s));
    m.moves.push(round(k));
    m.race.cars.forEach(car => car.path.push({ x: k, y: 0, lap: 2 }));
    m.revision++;
    const before = s.log.bytes;
    known = await storeRace(s, m, known);
    assert.ok(s.log.bytes - before < full / 10, 'un salvataggio scrive poco');
  }
  assert.deepEqual((await loadRace(s)).m.moves.length, 2010);
}

// --- una scelta senza giro nuovo (solo chi ha scelto) riscrive solo "f1" e l'ultimo blocco
{
  const s = fakeStorage();
  const m = race(BLOCK * 3);
  let known = await storeRace(s, m);
  const keys = s.log.keys;
  m.pending[0] = { x: 1, y: 1 };
  known = await storeRace(s, m, known);
  assert.equal(s.log.keys - keys, 1, 'blocchi pieni non si riscrivono');
  assert.deepEqual((await loadRace(s)).m.pending[0], { x: 1, y: 1 });
}

// --- gara salvata nel modo vecchio (prima del rilascio): si legge e al primo salvataggio passa ai blocchi
{
  const s = fakeStorage(),
    m = race(120);
  await s.put(KEY, m);
  const old = await loadRace(s);
  assert.deepEqual(old.m, m);
  assert.deepEqual(old.known, {});
  await storeRace(s, old.m, old.known);
  assert.ok(s.data.has('f1-moves:1'));
  assert.deepEqual((await loadRace(s)).m, m);
}

// --- in attesa (niente gara, niente mosse) e archivio vuoto
{
  const s = fakeStorage(),
    m = { room: 'r2', phase: 'waiting', moves: [], race: null };
  await storeRace(s, m);
  assert.deepEqual((await loadRace(s)).m, m);
  assert.equal((await loadRace(fakeStorage())).m, null);
}

// --- tante chiavi insieme (più di 128 blocchi): lette e scritte a gruppi
{
  const s = fakeStorage(),
    m = race(BLOCK * 20); // 20 blocchi di mosse e 8 × 20 di percorsi
  await storeRace(s, m);
  assert.deepEqual((await loadRace(s)).m, m);
}

console.log('PASS F1, archivio a blocchi: gara uguale, salvataggi piccoli, gare vecchie lette.');
