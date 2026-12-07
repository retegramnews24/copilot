// Classifiche dei flipper della Lobby 3D: top 10 con il nome, il migliore di ognuno, al massimo un invio ogni 20 s,
// partita annunciata all'inizio e punteggio possibile per il tempo giocato; amministrazione che toglie un punteggio.
// L'inizio è salvato per persona (non nel collegamento): vale anche se il punteggio arriva da un collegamento nuovo.
import assert from 'node:assert/strict';
import {
  recordPinball,
  startPinball,
  removePinball,
  resetRecordsOnce,
  RECORDS_RESET_KEY,
  pinballStartKey,
  PINBALL_TOP,
  PINBALL_RATE,
  PINBALL_GAME_MAX
} from '../server/club/club-pinball.js';
import { RECORDS_KEY } from '../server/club/club-wallet.js';

const store = new Map();
const ctx = {
  storage: {
    get: async k => store.get(k),
    put: async (k, v) => store.set(k, v),
    delete: async k => store.delete(k)
  }
};
// partita iniziata "seconds" secondi fa
const played = async (a, seconds, table = 'gp') => {
  const key = pinballStartKey(a.user.id);
  store.set(key, { ...store.get(key), [table]: 0 }); // nessun annuncio recente: quello nuovo passa
  assert.equal(await startPinball(ctx, a, table), true, 'inizio annunciato');
  store.get(key)[table] -= seconds * 1000;
  a[table === 'gp' ? 'pinballAt' : 'pinballAt_' + table] = 0;
};
const anna = { user: { id: '1', name: 'Anna' } },
  bruno = { user: { id: '2', name: 'Bruno' } };

// senza partita annunciata il punteggio non entra
assert.equal(await recordPinball(ctx, anna, 1200), false, 'partita non annunciata');
await played(anna, 60);
assert.equal(await recordPinball(ctx, anna, 1200), true);
assert.equal(store.has(pinballStartKey('1')), false, 'inizio consumato: la chiave non resta nello spazio');
await played(bruno, 60);
assert.equal(await recordPinball(ctx, bruno, 5000), true);
// un punteggio per partita annunciata
assert.equal(await recordPinball(ctx, anna, 9000), false, 'serve una nuova partita');
await played(anna, 60);
assert.equal(await recordPinball(ctx, anna, 9000), true);
await played(anna, 60);
assert.equal(await recordPinball(ctx, anna, 100), false, 'un punteggio peggiore non sostituisce il migliore');
assert.deepEqual(
  store.get('pinballTop').map(e => [e.name, e.score]),
  [
    ['Anna', 9000],
    ['Bruno', 5000]
  ]
);
// impossibile per il tempo giocato: 50 milioni dopo 10 secondi
await played(bruno, 10);
assert.equal(await recordPinball(ctx, bruno, 50_000_000), false, 'troppi punti per 10 secondi');
await played(bruno, 10);
assert.equal(await recordPinball(ctx, bruno, 10 * PINBALL_RATE), true, 'possibile per 10 secondi');
for (const bad of [-5, 0, 1.5, 1e9, '100']) {
  await played(anna, 3600);
  assert.equal(await recordPinball(ctx, anna, bad), false, 'punteggio non valido: ' + bad);
}
for (let i = 0; i < 15; i++) {
  const p = { user: { id: 'p' + i, name: 'P' + i } };
  await played(p, 60);
  await recordPinball(ctx, p, 100 + i);
}
assert.equal(store.get('pinballTop').length, PINBALL_TOP);
assert.equal(store.get('pinballTop')[0].name, 'Bruno');
// il Binotto GT ha la sua classifica, separata da quella del Grand Prix
const carla = { user: { id: '9', name: 'Carla' } };
await played(carla, 60, 'gt');
assert.equal(await recordPinball(ctx, carla, 777, 'gt'), true);
await played(carla, 60, 'gp');
assert.equal(await recordPinball(ctx, carla, 999, 'gp'), true, 'un tavolo non blocca l’altro');
assert.deepEqual(
  store.get('pinballTopGT').map(e => e.name),
  ['Carla']
);
assert.equal(await recordPinball(ctx, carla, 5, 'xx'), false, 'tavolo sconosciuto');
// collegamento cambiato a metà partita (app tornata in primo piano, rete caduta un attimo): l'inizio annunciato dal
// collegamento vecchio vale per il punteggio che arriva da quello nuovo
const dario = { user: { id: '10', name: 'Dario' } },
  darioNuovo = { user: { id: '10', name: 'Dario' } };
await played(dario, 300);
assert.equal(await recordPinball(ctx, darioNuovo, 250_000), true, 'punteggio dal collegamento nuovo');
// le due partite insieme (una per tavolo): finire la prima non cancella l'inizio dell'altra
const darioTerzo = { user: { id: '10', name: 'Dario' } };
await played(dario, 300, 'gp');
await played(dario, 300, 'gt');
assert.equal(await recordPinball(ctx, darioTerzo, 300_000, 'gp'), true);
assert.equal(await recordPinball(ctx, darioTerzo, 4000, 'gt'), true, 'l’inizio dell’altro tavolo resta');
// due annunci di fila: il secondo non riscrive (freno alle scritture)
const elsa = { user: { id: '11', name: 'Elsa' } };
assert.equal(await startPinball(ctx, elsa), true);
assert.equal(await startPinball(ctx, elsa), false, 'annuncio troppo vicino al precedente');
assert.equal(await startPinball(ctx, { user: {} }), false, 'senza persona niente inizio');
// un inizio vecchissimo (partita mai finita) non vale più
await played(elsa, PINBALL_GAME_MAX / 1000 + 60);
assert.equal(await recordPinball(ctx, elsa, 1000), false, 'inizio scaduto');
// 9.6: il telefono rimanda l'inizio dopo una riapertura con lo stesso numero: l'ora d'inizio non si sposta, quindi
// un punteggio alto fatto in una partita lunga entra ancora; un inizio con un numero nuovo è una partita nuova
const fede = { user: { id: '12', name: 'Fede' } };
assert.equal(await startPinball(ctx, fede, 'gp', 501), true);
const fedeKey = pinballStartKey('12');
store.get(fedeKey).gp -= 60_000; // un minuto di partita
assert.equal(await startPinball(ctx, fede, 'gp', 501), false, 'inizio rimandato: non riscrive');
assert.equal(await recordPinball(ctx, fede, 50 * PINBALL_RATE, 'gp'), true, 'vale l’ora del primo invio');
assert.equal(await startPinball(ctx, fede, 'gp', 502), true, 'numero nuovo: partita nuova');
// amministrazione: si toglie il punteggio di una persona
assert.equal(await removePinball(ctx, 'gp', '2'), true);
assert.ok(!store.get('pinballTop').some(e => e.id === '2'));
assert.equal(await removePinball(ctx, 'gp', '2'), false, 'già tolto');
// record azzerati una volta sola (salva pallina nuovo, 7 dicembre 2026): via le due classifiche e i record personali
// dei flipper nei portafogli, gli altri record restano; col segno salvato non si rifà
{
  const s = new Map([
    ['pinballTop', [{ id: '1', name: 'Anna', score: 9000, at: 0 }]],
    ['pinballTopGT', [{ id: '9', name: 'Carla', score: 777, at: 0 }]],
    ['wallet:1', { btn: 5, best: { 'flipper-gp': 9000, 'flipper-gt': 300, acquedotto: 12 } }],
    ['wallet:2', { btn: 3, best: { acquedotto: 4 } }],
    ['altro', 1]
  ]);
  let puts = 0;
  const c = {
    storage: {
      get: async k => s.get(k),
      put: async (k, v) => (puts++, s.set(k, v)),
      delete: async k => [k].flat().forEach(x => s.delete(x)),
      list: async ({ prefix }) => new Map([...s].filter(([k]) => k.startsWith(prefix)))
    }
  };
  assert.equal(await resetRecordsOnce(c), true, 'prima volta: azzera');
  assert.ok(!s.has('pinballTop') && !s.has('pinballTopGT'), 'classifiche tolte');
  assert.deepEqual(
    s.get('wallet:1'),
    { btn: 5, best: { acquedotto: 12 } },
    'record dei flipper tolti, il resto resta'
  );
  assert.deepEqual(s.get('wallet:2'), { btn: 3, best: { acquedotto: 4 } });
  // record di tutti dei giochi a punti: il più alto dei record personali (scelta del proprietario, 7 dicembre 2026)
  assert.deepEqual(
    s.get(RECORDS_KEY),
    { acquedotto: { score: 12, id: '1', at: 0 } },
    'record di tutti pronto'
  );
  assert.equal(s.get(RECORDS_RESET_KEY), 1, 'segno salvato');
  // un record nuovo dopo l'azzeramento resta: un altro giro (anche dopo il risveglio del Durable Object) non rifà niente
  s.set('pinballTop', [{ id: '1', name: 'Anna', score: 100, at: 1 }]);
  const before = puts;
  assert.equal(await resetRecordsOnce(c), false);
  assert.equal(await resetRecordsOnce({ storage: c.storage }), false, 'spazio con il segno: niente');
  assert.equal(puts, before, 'nessuna scrittura');
  assert.equal(s.get('pinballTop').length, 1, 'il record nuovo resta');
}
console.log(
  'PASS classifica del flipper: top 10, partita annunciata (anche da un collegamento precedente), punteggi impossibili rifiutati, punteggio tolto da amministrazione, record azzerati una volta sola.'
);
