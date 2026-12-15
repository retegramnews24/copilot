// Valori base delle luci della Lobby 3D salvati sul server (pannello delle luci, «Salva sul server»;
// server/club/luci-lobby.js, docs/finiture-lobby.md): li salva solo l'amministratore, solo voci giuste, al massimo
// uno al secondo, e arrivano a tutti con l'elenco della Lobby. Passa dai messaggi veri del collegamento (clubMessage).
import assert from 'node:assert/strict';
import { clubMessage } from '../server/club/messaggi.js';
import { luciPulite, MAX_VOCI } from '../server/club/luci-lobby.js';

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
  lobbyHub: { lobbyBroadcast: async () => void broadcasts++ }
};
const ws = { send: () => {}, serializeAttachment: () => {} };
const admin = { inClub: true, user: { id: 1 } };
const altro = { inClub: true, user: { id: 2 } };

// solo voci giuste: chiavi del pannello, numeri interi da 0 a 1000
assert.deepEqual(
  luciPulite({
    'luce|Lobby|Luce|#ffe0b3|700': 44,
    'calcolata|atrio|0': 57,
    'generale|cielo': 56,
    'brilla|Lobby|rd_dial|#ffa040': 1200,
    'piatta|Lobby|display|#ffffff': 6.5,
    'brilla|Lobby|x|#fff': -1,
    altro: 3,
    'brilla|': 50
  }),
  { 'luce|Lobby|Luce|#ffe0b3|700': 44, 'calcolata|atrio|0': 57, 'generale|cielo': 56 }
);
assert.equal(luciPulite(null), null);
assert.equal(luciPulite([1, 2]), null);
assert.equal(luciPulite('testo'), null);
const tante = Object.fromEntries(
  Array.from({ length: MAX_VOCI + 50 }, (_, i) => [`brilla|Lobby|n${i}|#ffffff`, 10])
);
assert.equal(Object.keys(luciPulite(tante)).length, MAX_VOCI, 'non più di MAX_VOCI');

// chi non è amministratore non salva niente
await clubMessage(room, ws, { ...altro }, { type: 'luci-base', valori: { 'generale|cielo': 10 } });
assert.equal(store.get('luciBase'), undefined);
assert.equal(broadcasts, 0);

// l'amministratore sì: le voci giuste, con l'ora, e l'elenco della Lobby parte per tutti
const a = { ...admin };
await clubMessage(room, ws, a, { type: 'luci-base', valori: { 'generale|cielo': 10, rotto: 5 } });
assert.deepEqual(store.get('luciBase').valori, { 'generale|cielo': 10 });
assert.ok(store.get('luciBase').quando > 0);
assert.equal(broadcasts, 1);

// troppo presto (meno di un secondo): ignorato
await clubMessage(room, ws, a, { type: 'luci-base', valori: { 'generale|cielo': 20 } });
assert.deepEqual(store.get('luciBase').valori, { 'generale|cielo': 10 });

// valori che non sono un elenco: ignorati
await clubMessage(room, ws, { ...admin }, { type: 'luci-base', valori: 'tutto' });
assert.deepEqual(store.get('luciBase').valori, { 'generale|cielo': 10 });

// fuori dalla Lobby 3D: no
await clubMessage(room, ws, { user: { id: 1 } }, { type: 'luci-base', valori: { 'generale|cielo': 30 } });
assert.deepEqual(store.get('luciBase').valori, { 'generale|cielo': 10 });

// un elenco vuoto è valido: tutto com'è nel codice
await clubMessage(room, ws, { ...admin }, { type: 'luci-base', valori: {} });
assert.deepEqual(store.get('luciBase').valori, {});

console.log('luci-lobby: ok');
