// Sgabelli e classifica del flipper attraverso i messaggi veri del collegamento della Lobby (analisi 7.9):
// server/club/messaggi.js, clubMessage, come lo chiama worker.js per ogni messaggio del telefono. Prima erano provati
// solo i moduli (club-stools.js, club-pinball.js), non il giro del messaggio: chi è nel club, conferme, risposte.
import assert from 'node:assert/strict';
import { clubMessage, NOT_MINE } from '../server/club/messaggi.js';
import { pinballStartKey } from '../server/club/club-pinball.js';
import { useWallet } from '../server/club/club-wallet.js';

const store = new Map(),
  sockets = [];
const ctx = {
  storage: {
    get: async k => structuredClone(store.get(k)),
    put: async (k, v) => void store.set(k, structuredClone(v)),
    delete: async k => [k].flat().forEach(x => store.delete(x)),
    list: async ({ prefix }) =>
      new Map([...store].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]))
  },
  blockConcurrencyWhile: fn => fn(),
  getWebSockets: () => sockets
};
let broadcasts = 0;
const room = {
  ctx,
  env: {},
  lobbyHub: {
    lobbyBroadcast: async () => void broadcasts++,
    lobbyPayload: async () => ({ type: 'lobby' })
  }
};
// collegamento finto: i dati del collegamento (attachment) e i messaggi ricevuti
function socket(id, extra = {}) {
  const ws = {
    attachment: { user: { id, name: 'P' + id }, memberId: id, inClub: true, seen: Date.now(), ...extra },
    got: [],
    deserializeAttachment() {
      return structuredClone(this.attachment);
    },
    serializeAttachment(a) {
      this.attachment = structuredClone(a);
    },
    send(raw) {
      this.got.push(JSON.parse(raw));
    }
  };
  sockets.push(ws);
  return ws;
}
const say = (ws, b) => clubMessage(room, ws, ws.deserializeAttachment(), b);
const last = (ws, type) => ws.got.filter(m => m.type === type).at(-1);
const near = (x, z) => ({ clubPose: { station: 'walk', x, z } });

// --- sgabelli
const anna = socket('1', near(9, -5.6)),
  bruno = socket('2', near(9, -5.6)),
  fuori = socket('3', { ...near(9, -5.6), inClub: false });
await say(anna, { type: 'stool', id: 0, action: 'sit' });
assert.deepEqual(last(anna, 'stool-result'), { type: 'stool-result', ok: true, id: 0, action: 'sit' });
assert.equal(broadcasts, 1, 'la Lobby manda a tutti chi siede');
await say(bruno, { type: 'stool', id: 0, action: 'sit' });
assert.equal(last(bruno, 'stool-result').ok, false, 'sgabello già preso');
assert.equal(await say(fuori, { type: 'stool', id: 0, action: 'sit' }), NOT_MINE, 'fuori dal club non vale');
assert.equal(fuori.got.length, 0);
await say(anna, { type: 'stool', id: 0, action: 'stand', height: 0.5 });
assert.equal(last(anna, 'stool-result').ok, true);
assert.equal(store.get('stools')[0].height, 0.26, 'altezza tenuta nei limiti');
// portarlo in giro: troppo lontano da dove sei → no; vicino → sì, e si salva
await say(bruno, { type: 'stool', id: 0, action: 'carry' });
assert.equal(last(bruno, 'stool-result').ok, true);
await say(bruno, { type: 'stool', id: 0, action: 'drop', x: 3, z: 3 });
assert.equal(last(bruno, 'stool-result').ok, false, 'posato troppo lontano');
await say(bruno, { type: 'stool', id: 0, action: 'drop', x: 10, z: -5 });
assert.equal(last(bruno, 'stool-result').ok, true);
assert.deepEqual([store.get('stools')[0].x, store.get('stools')[0].z], [10, -5]);
// la stessa persona da un collegamento nuovo si riprende il suo sgabello
await say(anna, { type: 'stool', id: 1, action: 'sit' });
const annaNuova = socket('1', near(9, 5.6));
await say(annaNuova, { type: 'stool', id: 1, action: 'sit' });
assert.equal(last(annaNuova, 'stool-result').ok, true, 'collegamento nuovo, stesso sgabello');
assert.equal(anna.attachment.stool, undefined, 'il collegamento vecchio non lo tiene più');
const before = anna.got.length;
await say(anna, { type: 'stool', id: 99, action: 'sit' });
assert.equal(anna.got.length, before, 'sgabello che non esiste: nessuna risposta');

// --- flipper: inizio, punteggio, conferme e classifica
const carla = socket('4');
// gettoni dalla macchinetta del cambio: si cambiano e si prendono dal vassoio
await useWallet(ctx, carla.attachment, { type: 'wallet-change', btn: 1 });
await useWallet(ctx, carla.attachment, { type: 'wallet-take', m: 'coin' });
await say(carla, { type: 'pinball-start', table: 'gt', ref: 7 });
assert.deepEqual(last(carla, 'ack'), { type: 'ack', ref: 7 }, 'inizio confermato');
assert.ok(store.get(pinballStartKey('4'))?.gt, 'inizio salvato per persona');
// un minuto di partita
store.get(pinballStartKey('4')).gt -= 60_000;
broadcasts = 0;
await say(carla, { type: 'pinball-score', table: 'gt', score: 12_000, ref: 8 });
assert.deepEqual(last(carla, 'ack'), { type: 'ack', ref: 8 });
assert.deepEqual(
  store.get('pinballTopGT').map(e => [e.name, e.score]),
  [['P4', 12_000]]
);
assert.equal(broadcasts, 1, 'classifica nuova a tutti');
// un secondo punteggio senza partita annunciata: confermato (il telefono non lo rimanda) ma non entra
await say(carla, { type: 'pinball-score', table: 'gt', score: 99_000, ref: 9 });
assert.deepEqual(last(carla, 'ack'), { type: 'ack', ref: 9 });
assert.equal(store.get('pinballTopGT')[0].score, 12_000);
assert.equal(broadcasts, 1, 'niente di nuovo da mandare');
// tavolo sconosciuto: vale come Grand Prix; senza gettoni il telefono riceve il portafoglio con INSERT COIN
const dario = socket('5');
await say(dario, { type: 'pinball-start', table: 'xx', ref: 1 });
assert.equal(last(dario, 'ack').ref, 1);
const wallet = dario.got.find(m => m.coin === 'flipper');
assert.ok(wallet, 'senza gettoni: il portafoglio con la moneta che manca');
// fuori dal club i messaggi del flipper non sono del club
assert.equal(await say(fuori, { type: 'pinball-score', table: 'gp', score: 1 }), NOT_MINE);

console.log('PASS messaggi del club: sgabelli e classifica del flipper attraverso il collegamento.');
