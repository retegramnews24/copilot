// Movimenti nella Lobby 3D (lobby-hub.js presenceBroadcast): a ogni passo partiva verso tutti l'intera Lobby (tavoli,
// chat, classifiche). Ora parte un messaggio piccolo con le sole persone, al massimo ogni 200 ms, e solo se cambiano.
// Orologio finto (analisi 7.11): l'attesa di 200 ms si fa passare a mano, così la prova non dipende da quanto è
// veloce il computer (prima aspettava davvero 210-260 ms, con 10 ms di margine).
import assert from 'node:assert/strict';
import { mock } from 'node:test';

mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
// fa passare ms sull'orologio finto e lascia finire l'invio partito (che aspetta letture e firme vere)
const later = async ms => {
  mock.timers.tick(ms);
  for (let i = 0; i < 50; i++) await new Promise(r => setImmediate(r));
};
import { LobbyHub } from '../server/lobby/lobby-hub.js';
import { telegramAccessTag } from '../auth.js';

const env = { BOT_TOKEN: 'prova' };
const tag = await telegramAccessTag(env);
const storage = new Map([
  ['chat', Array.from({ length: 100 }, (_, i) => ({ id: i, text: 'messaggio ' + i }))],
  [
    'game:1',
    { room: 'r1', number: 1, game: 'uno', phase: 'playing', players: [], expires: Date.now() + 1e6 }
  ],
  ['recordReset', 1] // record dei flipper già azzerati (club-pinball.js): niente letture in più
]);
let reads = 0;
const ctx = {
  storage: {
    get: async k => storage.get(k),
    list: async ({ prefix }) => {
      reads++;
      return new Map([...storage].filter(([k]) => k.startsWith(prefix)));
    }
  },
  getWebSockets: () => sockets
};
const sockets = Array.from({ length: 20 }, (_, i) => ({
  a: {
    kind: 'lobby',
    accessTag: tag,
    seen: Date.now(),
    user: { id: String(i), player: 'tg:' + i, name: 'P' + i },
    clubPose: { station: 'walk', x: 0, z: 0 }
  },
  sent: [],
  deserializeAttachment() {
    return this.a;
  },
  send(m) {
    this.sent.push(m);
  }
}));
const hub = new LobbyHub(ctx, env);
const sentTotal = () => sockets.reduce((n, ws) => n + ws.sent.length, 0);

// 10 persone fanno 5 passi ciascuna, tutti insieme: 50 messaggi di posizione
for (let step = 0; step < 5; step++)
  for (let p = 0; p < 10; p++) {
    sockets[p].a.clubPose = { station: 'walk', x: step, z: p };
    await hub.presenceBroadcast();
  }
assert.equal(sentTotal(), 20, 'un solo invio (20 collegati) per 50 passi nello stesso istante');
await later(260);
assert.equal(sentTotal(), 40, 'i passi raccolti partono in un solo invio dopo 200 ms');
// il primo invio porta l'elenco intero (chi c'è); dopo, chi c'è non cambia e partono solo le pose cambiate
// (analisi Fable, area 12, M13)
assert.equal(JSON.parse(sockets[0].sent[0]).type, 'users');
const msg = JSON.parse(sockets[0].sent.at(-1));
assert.equal(msg.type, 'moves');
assert.ok(!('messages' in msg) && !('games' in msg) && !('users' in msg), 'solo le pose');
assert.equal(msg.moves.find(m => m[0] === '9')[1].x, 4, 'con l’ultima posizione');
assert.equal(msg.moves.length, 10, 'solo chi si è mosso');
assert.ok(JSON.stringify(msg).length < 1000, 'messaggio piccolo');
// chi non è nella Lobby 3D né nel parco i movimenti non li riceve
sockets[15].a.clubPose = null;
const before15 = sockets[15].sent.length;
await later(210);
sockets[0].a.clubPose = { station: 'walk', x: 9, z: 9 };
await hub.presenceBroadcast();
assert.equal(sockets[15].sent.length, before15 + 1, 'una volta per sapere che lui è uscito dalla 3D');
await later(260);
assert.equal(sockets[15].sent.length, before15 + 1, 'poi i passi degli altri no');
// chi riprende la posa (apre la 3D, torna dalla Zona) riceve l'elenco intero: vede anche chi è rimasto fermo, che
// nel frattempo si è spostato (analisi Fable, area 13, R1)
sockets[1].a.clubPose = { station: 'seat', x: 5, z: 12 };
await later(210);
await hub.presenceBroadcast();
await later(210);
sockets[15].a.clubPose = { station: 'walk', x: 1, z: 1 };
await hub.presenceBroadcast();
const back = JSON.parse(sockets[15].sent.at(-1));
assert.equal(back.type, 'users', 'a chi torna nella 3D l’elenco intero');
assert.equal(back.users.find(u => u.id === '1').clubPose.z, 12, 'con chi si è seduto mentre era via');
assert.equal(
  JSON.parse(sockets[0].sent.at(-1)).type,
  'users',
  'chi entra nella 3D cambia «chi c’è»: elenco a tutti'
);
// i colori del personaggio non viaggiano coi passi: solo con l'elenco intero, e cambiano «chi c'è» (area 13, R11)
await later(210);
sockets[2].a.clubPose = { station: 'walk', x: 3, z: 3, shirt: '#112233', slot: 1 };
await hub.presenceBroadcast();
assert.equal(JSON.parse(sockets[0].sent.at(-1)).type, 'users', 'colori nuovi: elenco intero');
await later(210);
sockets[2].a.clubPose = { station: 'walk', x: 4, z: 3, shirt: '#112233', slot: 1 };
await hub.presenceBroadcast();
const step = JSON.parse(sockets[0].sent.at(-1));
assert.equal(step.type, 'moves');
assert.deepEqual(step.moves[0][1], { station: 'walk', x: 4, z: 3 }, 'nel passo niente colori');
// niente di nuovo: non parte niente
await later(210);
const quiet = sentTotal();
await hub.presenceBroadcast();
assert.equal(sentTotal(), quiet);

// classifiche: si rileggono i risultati solo la prima volta, non a ogni invio
const before = reads;
await hub.lobbyPayload();
await hub.lobbyPayload();
// 2 elenchi dei tavoli + i risultati una volta sola (prima: anche i risultati a ogni invio, 4 letture)
assert.equal(reads - before, 3, 'i risultati si leggono una volta sola');
mock.timers.reset();
console.log('PASS presenze: passi raccolti ogni 200 ms in un messaggio piccolo, classifiche in memoria.');
