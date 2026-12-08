// Sala poker (docs/poker.md, server/club/sala-poker.js): luci in due gruppi, caminetto e musica, uno stato solo sul
// server. Lo cambia dal tablet solo chi è dentro la sala; valori sbagliati e cambi troppo fitti non passano; arriva a
// tutti con l'elenco della Lobby (salaPoker). Passa dai messaggi veri del collegamento della Lobby (clubMessage).
import assert from 'node:assert/strict';
import { clubMessage } from '../server/club/messaggi.js';
import {
  SWISS_JAZZ,
  basePoker,
  cambiaPersonali,
  inSalaPoker,
  salaPokerState
} from '../server/club/sala-poker.js';

const store = new Map();
let broadcasts = 0;
const room = {
  ctx: {
    storage: {
      get: async k => structuredClone(store.get(k)),
      put: async (k, v) => void store.set(k, structuredClone(v))
    }
  },
  env: { SECURITY_ADMIN_ID: '1' },
  lobbyHub: {
    lobbyBroadcast: async () => void broadcasts++,
    lobbyPayload: async () => ({ salaPoker: salaPokerState(store.get('salaPoker')) })
  }
};
const ws = { send: () => {}, serializeAttachment: () => {} };
const dentro = { inClub: true, clubPose: { x: -15, z: 9 }, user: { id: 1 } };
const fuori = { inClub: true, clubPose: { x: -15, z: 4 }, user: { id: 2 } };
const altro = { inClub: true, clubPose: { x: -15, z: 9 }, user: { id: 3 }, pokerRoomAt: 0 }; // dentro, non admin
const aspetta = ms => new Promise(r => setTimeout(r, ms));

// valori di partenza
assert.deepEqual(salaPokerState(undefined), {
  lampadario: { c: 0, i: 80 },
  applique: { c: 0, i: 60 },
  fuoco: true,
  musica: true,
  tende: true,
  volumeFuoco: 70,
  stazione: SWISS_JAZZ,
  tv: null
});
assert.equal(inSalaPoker({ x: -15, z: 9 }), true);
assert.equal(inSalaPoker({ x: -15, z: 5 }), false, 'sala giochi');
assert.equal(inSalaPoker({ x: -5, z: 9 }), false, 'cinema');

// da fuori non si cambia niente
await clubMessage(room, ws, fuori, { type: 'sala-poker', fuoco: false });
assert.equal(store.get('salaPoker'), undefined);
assert.equal(broadcasts, 0);

// da dentro sì: colore e intensità del lampadario, poi il caminetto
await clubMessage(room, ws, dentro, { type: 'sala-poker', lampadario: { c: 2, i: 35 } });
assert.deepEqual(store.get('salaPoker').lampadario, { c: 2, i: 35 });
assert.equal(broadcasts, 1);
await aspetta(130);
await clubMessage(room, ws, dentro, { type: 'sala-poker', fuoco: false, musica: false });
assert.equal(store.get('salaPoker').fuoco, false);
assert.equal(store.get('salaPoker').musica, false);
assert.deepEqual(store.get('salaPoker').lampadario, { c: 2, i: 35 }, 'il resto resta');

// troppo presto (meno di 120 ms): ignorato
await clubMessage(room, ws, dentro, { type: 'sala-poker', fuoco: true });
assert.equal(store.get('salaPoker').fuoco, false);

// valori sbagliati: ignorati
await aspetta(130);
for (const cattivo of [
  { lampadario: { c: 8, i: 50 } },
  { applique: { c: 1, i: 101 } },
  { applique: { c: 1.5, i: 50 } },
  { fuoco: 'sì' },
  { musica: 1 }
]) {
  await clubMessage(room, ws, { ...dentro, pokerRoomAt: 0 }, { type: 'sala-poker', ...cattivo });
}
assert.deepEqual(salaPokerState(store.get('salaPoker')), {
  lampadario: { c: 2, i: 35 },
  applique: { c: 0, i: 60 },
  fuoco: false,
  musica: false,
  tende: true,
  volumeFuoco: 70,
  stazione: SWISS_JAZZ,
  tv: null
});

// tende e volume del caminetto (uguale per tutti)
await clubMessage(
  room,
  ws,
  { ...dentro, pokerRoomAt: 0 },
  { type: 'sala-poker', tende: false, volumeFuoco: 25 }
);
assert.equal(store.get('salaPoker').tende, false);
assert.equal(store.get('salaPoker').volumeFuoco, 25);
await clubMessage(room, ws, { ...dentro, pokerRoomAt: 0 }, { type: 'sala-poker', volumeFuoco: 101 });
assert.equal(store.get('salaPoker').volumeFuoco, 25);

// stazione della musica e canale del televisore (solo https), spegnere il televisore
await clubMessage(
  room,
  ws,
  { ...dentro, pokerRoomAt: 0 },
  {
    type: 'sala-poker',
    stazione: '9625d631-0601-11e8-ae97-52543be04c81',
    tv: { nome: 'Canale', url: 'https://esempio.it/live.m3u8' }
  }
);
assert.equal(store.get('salaPoker').stazione, '9625d631-0601-11e8-ae97-52543be04c81');
assert.deepEqual(store.get('salaPoker').tv, { nome: 'Canale', url: 'https://esempio.it/live.m3u8' });
await clubMessage(
  room,
  ws,
  { ...dentro, pokerRoomAt: 0 },
  { type: 'sala-poker', stazione: 'non-una-id', tv: { nome: 'X', url: 'http://esempio.it/a' } }
);
assert.equal(store.get('salaPoker').stazione, '9625d631-0601-11e8-ae97-52543be04c81');
assert.equal(store.get('salaPoker').tv.nome, 'Canale');
await clubMessage(room, ws, { ...dentro, pokerRoomAt: 0 }, { type: 'sala-poker', tv: null });
assert.equal(store.get('salaPoker').tv, null);

// l'elenco della Lobby porta lo stato a tutti
assert.equal((await room.lobbyHub.lobbyPayload()).salaPoker.lampadario.c, 2);

// chi non è amministratore cambia solo musica, stazione e canale del televisore (scelta del proprietario)
await clubMessage(
  room,
  ws,
  { ...altro },
  {
    type: 'sala-poker',
    lampadario: { c: 5, i: 10 },
    fuoco: true,
    tende: true,
    volumeFuoco: 90,
    musica: true,
    tv: { nome: 'Altro', url: 'https://esempio.it/altro.m3u8' }
  }
);
assert.deepEqual(store.get('salaPoker').lampadario, { c: 2, i: 35 }, 'le luci no');
assert.equal(store.get('salaPoker').fuoco, false, 'il caminetto no');
assert.equal(store.get('salaPoker').tende, false, 'le tende no');
assert.equal(store.get('salaPoker').volumeFuoco, 25, 'il volume del caminetto no');
assert.equal(store.get('salaPoker').musica, true, 'la musica sì');
assert.equal(store.get('salaPoker').tv.nome, 'Altro', 'il canale sì');
await clubMessage(room, ws, { ...altro }, { type: 'sala-poker', fuoco: true });
assert.equal(store.get('salaPoker').fuoco, false, 'solo cose vietate: niente');

// valori base: li salva solo l'amministratore; «reset» (Impostazioni base del tablet) li rimette per tutti
const base = {
  lampadario: { c: 1, i: 55 },
  applique: { c: 3, i: 20 },
  fuoco: true,
  musica: true,
  tende: false,
  volumeFuoco: 40,
  personali: { musica: 22, tv: 18, citta: 140 },
  fx: { altezza: 1.3, scintille: 60, luce: 99, base: '#ffeeaa', punta: 'rosso' }
};
await clubMessage(room, ws, { ...altro }, { type: 'sala-poker', base });
assert.equal(store.get('salaPokerBase'), undefined, 'chi non è amministratore non salva i valori base');
await clubMessage(room, ws, { ...dentro, pokerRoomAt: 0 }, { type: 'sala-poker', base });
assert.deepEqual(store.get('salaPokerBase').personali, { musica: 22, tv: 18, citta: 140 });
assert.deepEqual(
  store.get('salaPokerBase').fx,
  { altezza: 1.3, scintille: 60, base: '#ffeeaa' },
  'fuori misura: via'
);
await clubMessage(room, ws, { ...altro }, { type: 'sala-poker', reset: true });
assert.deepEqual(store.get('salaPoker').lampadario, { c: 2, i: 35 }, 'il reset lo fa solo l’amministratore');
await clubMessage(room, ws, { ...dentro, pokerRoomAt: 0 }, { type: 'sala-poker', reset: true });
assert.deepEqual(store.get('salaPoker').lampadario, { c: 1, i: 55 });
assert.equal(store.get('salaPoker').tende, false);
assert.equal(store.get('salaPoker').volumeFuoco, 40);
assert.equal(store.get('salaPoker').stazione, '9625d631-0601-11e8-ae97-52543be04c81', 'la stazione resta');
assert.deepEqual(basePoker(undefined).personali, { musica: 35, tv: 40, citta: 100 });

// valori personali sul server: ognuno i suoi volumi, solo numeri giusti, si parte da quelli base; le luci della
// città sono quelle base per tutti tranne l'amministratore; {get: true} li rimanda
const mandati = [];
const ws2 = { send: m => mandati.push(JSON.parse(m)), serializeAttachment: () => {} };
await clubMessage(room, ws2, { ...altro }, { type: 'sala-poker-pref', get: true });
assert.deepEqual(
  mandati.at(-1),
  { type: 'sala-poker-pref', musica: 22, tv: 18, citta: 140 },
  'nuovo: quelli base'
);
await clubMessage(
  room,
  ws2,
  { ...fuori, pokerPrefAt: 0 },
  { type: 'sala-poker-pref', musica: 12, tv: 300, citta: 250 }
);
assert.deepEqual(store.get('salaPokerPref:2'), { musica: 12, tv: 18, citta: 140 });
await clubMessage(room, ws2, fuori, { type: 'sala-poker-pref', get: true });
assert.deepEqual(mandati.at(-1), { type: 'sala-poker-pref', musica: 12, tv: 18, citta: 140 });
await clubMessage(
  room,
  ws2,
  { ...dentro, pokerPrefAt: 0 },
  { type: 'sala-poker-pref', musica: 50, citta: 250 }
);
assert.deepEqual(
  store.get('salaPokerPref:1'),
  { musica: 50, tv: 18, citta: 250 },
  'l’amministratore sceglie la città'
);
assert.deepEqual(
  cambiaPersonali({ musica: 12, tv: 40, citta: 250 }, { musica: -1, tv: 7 }, { admin: true }),
  {
    musica: 12,
    tv: 7,
    citta: 250
  }
);
assert.equal(cambiaPersonali({ citta: 250 }, { citta: 200 }).citta, 100, 'gli altri: la città base');
console.log(
  'PASS Sala poker: stato comune di luci, caminetto e musica, solo da dentro la sala; impostazioni solo all’amministratore.'
);
