// Accesso e richieste al server (public/sessione.js): niente richieste senza accesso, token nelle intestazioni,
// rinnovo del token vicino alla scadenza, Lega Giochi chiesta e richiesta ripetuta, errori con il codice.
import assert from 'node:assert/strict';

globalThis.document = { getElementById: () => null }; // registro del Debug senza pagina
const timers = [];
globalThis.setInterval = (fn, ms) => timers.push([fn, ms]);
const calls = [];
let answers = [];
globalThis.fetch = async (path, init) => {
  calls.push([path, init]);
  const [status, body] = answers.shift();
  return { ok: status < 400, status, json: async () => body };
};
const tokenFor = expires => 'x.' + Buffer.from(JSON.stringify({ expires })).toString('base64url') + '.y';

const { createSession } = await import('../public/sessione.js');
let room = 'r1',
  leagueAsked = 0;
const errors = [];
const session = createSession({
  tg: { initData: 'firmato' },
  room: () => room,
  playerToken: () => 'giocatore',
  joinLeague: async () => (++leagueAsked, true),
  onError: m => errors.push(m)
});
assert.equal(timers.length, 1, 'rinnovo ogni minuto');
assert.equal(timers[0][1], 60000);

await assert.rejects(session.request('/api/lobby'), /Telegram/, 'senza accesso niente richieste');
assert.equal(calls.length, 0);

// accesso
const fresh = tokenFor(Date.now() + 5 * 3600000);
answers = [[200, { token: fresh, user: { id: 'tg:1', name: 'Ada' } }]];
assert.deepEqual(await session.signIn(), { id: 'tg:1', name: 'Ada' });
assert.equal(session.token(), fresh);
assert.deepEqual(JSON.parse(calls[0][1].body), { initData: 'firmato' });

// richiesta normale e del tavolo
answers = [[200, { ok: 1 }]];
assert.deepEqual(await session.api('move', { a: 1 }), { ok: 1 });
assert.equal(calls[1][0], '/api/room/r1/move');
assert.equal(calls[1][1].method, 'POST');
assert.equal(calls[1][1].headers.Authorization, 'Bearer ' + fresh);
assert.equal(calls[1][1].headers['X-Player-Token'], 'giocatore');
answers = [[200, {}]];
await session.api('create', {});
assert.equal(calls[2][0], '/api/create');

// errore con il codice
answers = [[404, { error: 'Partita chiusa' }]];
await assert.rejects(session.request('/api/x'), e => e.message === 'Partita chiusa' && e.status === 404);

// Lega Giochi: chiesta, poi la stessa richiesta riparte
answers = [
  [402, { league: true, error: 'Lega' }],
  [200, { seduto: true }]
];
assert.deepEqual(await session.request('/api/room/r1/join', {}), { seduto: true });
assert.equal(leagueAsked, 1);

// token vicino alla scadenza: prima si rinnova, una volta sola anche con due richieste insieme
const old = tokenFor(Date.now() + 60000),
  renewed = tokenFor(Date.now() + 5 * 3600000);
answers = [[200, { token: old, user: { id: 'tg:1' } }]];
await session.signIn();
calls.length = 0;
answers = [
  [200, { token: renewed }],
  [200, { a: 1 }],
  [200, { b: 2 }]
];
await Promise.all([session.request('/api/a'), session.request('/api/b')]);
assert.equal(calls.filter(([p]) => p === '/api/session/refresh').length, 1);
assert.equal(calls[0][1].headers.Authorization, 'Bearer ' + old);
assert.equal(session.token(), renewed);
assert.equal(calls[1][1].headers.Authorization, 'Bearer ' + renewed);

// accesso rifiutato
answers = [[403, { error: 'Firma non valida' }]];
await assert.rejects(session.signIn(), /Firma non valida/);
await assert.rejects(
  createSession({ tg: {}, room: () => '', playerToken: () => '', joinLeague: async () => false }).signIn(),
  /Telegram/
);
assert.deepEqual(errors, []);

console.log(
  'PASS sessione: accesso, token, richieste del tavolo, Lega Giochi, rinnovo una volta sola, errori.'
);
