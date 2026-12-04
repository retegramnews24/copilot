// Base comune delle stanze dei giochi a turni (server/games/stanza-a-turni.js) e delle sale dal vivo
// (server/games/sala-dal-vivo.js), provata con il Golf e con una sala finta: le richieste, la sveglia, la chiusura
// della sala, il gettone all'ingresso e il risultato per la Lobby.
import assert from 'node:assert/strict';
import { GolfRoom } from '../server/games/golf-server.js';
import { WAIT, KEEP } from '../server/games/stanza-a-turni.js';
import { SalaDalVivo, EMPTY_GRACE } from '../server/games/sala-dal-vivo.js';

// salvataggio finto di un Durable Object
function fakeCtx() {
  const data = new Map();
  const ctx = {
    alarm: null,
    blockConcurrencyWhile: fn => fn(),
    storage: {
      get: async k => structuredClone(data.get(k)),
      put: async (k, v) => void data.set(k, structuredClone(v)),
      delete: async k => data.delete(k),
      deleteAll: async () => data.clear(),
      setAlarm: async t => void (ctx.alarm = t),
      deleteAlarm: async () => void (ctx.alarm = null)
    },
    data
  };
  return ctx;
}
// Lobby finta: tiene le chiamate; charge risponde come il portafoglio (coins: gettoni a testa)
function fakeEnv(coins = {}) {
  const calls = [];
  const lobby = {
    async fetch(url, init) {
      const path = new URL(url).pathname,
        body = JSON.parse(init.body);
      calls.push([path, body]);
      if (path === '/lobby/charge') {
        const left = coins[body.player] ?? 1;
        if (body.refund) coins[body.player] = left + 1;
        else if (left > 0) coins[body.player] = left - 1;
        else return Response.json({ ok: false });
      }
      return Response.json({ ok: true });
    }
  };
  return { calls, coins, env: { ROOMS: { idFromName: n => n, get: () => lobby } } };
}
const anna = { player: 'tg:1', name: 'Anna' },
  bruno = { player: 'tg:2', name: 'Bruno' };
const ask = (room, user, action, body, method = body === undefined ? 'GET' : 'POST') =>
  room
    .fetch(
      new Request('https://x/golf/' + action, {
        method,
        headers: { 'X-Checkmate-User': JSON.stringify(user) },
        ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {})
      })
    )
    .then(async r => [r.status, await r.json()]);

// --- Golf sulla stanza base
{
  const ctx = fakeCtx(),
    { env, calls, coins } = fakeEnv({ 'tg:2': 1 }),
    golf = new GolfRoom(ctx, env);
  assert.equal((await ask(golf, null, 'state'))[0], 401, 'senza accesso');
  assert.equal((await ask(golf, anna, 'state'))[0], 404, 'senza partita: sala chiusa');
  const [status, created] = await ask(golf, anna, 'init', { room: 'g1', number: 3 });
  assert.equal(status, 200);
  assert.equal(created.summary.room, 'g1');
  assert.equal(ctx.alarm, created.state.created + WAIT, 'in attesa la sveglia suona dopo 30 minuti');
  const rev = created.state.revision;
  assert.deepEqual(Object.keys((await ask(golf, anna, 'state?after=' + rev))[1]), ['now'], 'niente di nuovo');
  // Bruno entra pagando un gettone; la seconda volta non ne ha più ma è già dentro: non paga
  assert.equal((await ask(golf, bruno, 'join', {}))[0], 200);
  assert.equal(coins['tg:2'], 0);
  assert.equal((await ask(golf, bruno, 'join', {}))[0], 200);
  // Carla non ha gettoni: INSERT COIN, e non entra
  const carla = { player: 'tg:3', name: 'Carla' };
  coins['tg:3'] = 0;
  const [coinStatus, coinBody] = await ask(golf, carla, 'join', {});
  assert.equal(coinStatus, 402);
  assert.equal(coinBody.coin, true);
  assert.equal(ctx.data.get('golf').players.length, 2);
  // chiudere: solo chi gioca, e mentre la sala aspetta solo chi l'ha creata (se c'è)
  assert.equal((await ask(golf, carla, 'close', {}))[0], 403);
  const [refused, why] = await ask(golf, bruno, 'close', {});
  assert.equal(refused, 403);
  assert.match(why.error, /chi l’ha creata/);
  assert.equal((await ask(golf, anna, 'nonesiste', {}))[0], 404, 'azione sconosciuta');
  assert.equal((await ask(golf, anna, 'state', {}, 'PUT'))[0], 405);
  assert.equal((await ask(golf, anna, 'shot', 'x'.repeat(600)))[0], 413, 'richiesta troppo grande');
  assert.equal((await ask(golf, anna, 'start', '{rotto'))[0], 400, 'richiesta illeggibile');
  // un tiro salva ma non disturba la Lobby; la partenza sì
  calls.length = 0;
  assert.equal((await ask(golf, anna, 'start', {}))[0], 200);
  assert.deepEqual(
    calls.map(c => c[0]),
    ['/lobby/update']
  );
  assert.equal(ctx.data.get('golf').phase, 'playing');
  // la chiude chi l'ha creata: la Lobby toglie la sala, il salvataggio e la sveglia si cancellano
  calls.length = 0;
  assert.deepEqual(await ask(golf, anna, 'close', {}), [200, { ok: true }]);
  assert.deepEqual(calls, [['/lobby/remove', { room: 'g1' }]]);
  assert.equal(ctx.data.size, 0);
  assert.equal(ctx.alarm, null);
}

// --- chi l'ha creata non c'è più: la sala la chiudono anche gli altri
{
  const ctx = fakeCtx(),
    { env } = fakeEnv(),
    golf = new GolfRoom(ctx, env);
  await ask(golf, anna, 'init', { room: 'g2', number: 4 });
  await ask(golf, bruno, 'join', {});
  golf.seen.set('tg:1', Date.now() - 60000);
  assert.deepEqual(await ask(golf, bruno, 'close', {}), [200, { ok: true }]);
}

// --- risultato solo con i vincitori; sveglia: sala in attesa scaduta e partita finita tenuta 5 minuti
{
  const ctx = fakeCtx(),
    { env, calls } = fakeEnv(),
    golf = new GolfRoom(ctx, env);
  golf.summary = m => ({ room: m.room });
  await golf.update({ room: 'g3', phase: 'finished', winners: [] });
  assert.deepEqual(
    calls.map(c => c[0]),
    ['/lobby/update'],
    'senza vincitori nessun risultato'
  );
  const finished = { room: 'g3', phase: 'finished', finished: 1000, players: [], winners: [] };
  await golf.save(finished);
  assert.equal(ctx.alarm, 1000 + KEEP);
  calls.length = 0;
  await golf.alarm();
  assert.deepEqual(
    calls,
    [['/lobby/remove', { room: 'g3' }]],
    'partita finita da più di 5 minuti: si chiude'
  );
  assert.equal(ctx.data.size, 0);
  await golf.alarm(); // senza partita la sveglia non fa niente
}

// --- sala dal vivo: collegamenti, messaggi, sala vuota
{
  const ctx = fakeCtx(),
    { env, calls } = fakeEnv();
  const socket = (member, sent = []) => ({
    sent,
    attachment: member,
    deserializeAttachment() {
      return this.attachment;
    },
    serializeAttachment(v) {
      this.attachment = v;
    },
    send(d) {
      if (this.broken) throw Error('chiuso');
      sent.push(JSON.parse(d));
    },
    close(code, reason) {
      this.closedWith = [code, reason];
    }
  });
  const a = socket({ id: 'tg:1' }),
    b = socket({ id: 'tg:2' }),
    old = socket({ id: 'tg:3', closed: true });
  let sockets = [a, b, old];
  ctx.getWebSockets = tag => (tag === 'prova' ? sockets : []);
  const sala = new SalaDalVivo(ctx, env, { tag: 'prova', label: 'Prova' });
  assert.deepEqual(
    sala.connections().map(c => c.member.id),
    ['tg:1', 'tg:2'],
    'i collegamenti chiusi non contano'
  );
  b.broken = true;
  sala.sendAll({ type: 'ciao' }, undefined, null);
  assert.deepEqual(a.sent, [{ type: 'ciao' }], 'un collegamento rotto non ferma gli altri');
  sala.replace(sala.connections()[0], 'altra finestra');
  assert.deepEqual(a.closedWith, [4000, 'altra finestra']);
  assert.equal(a.attachment.closed, true);
  assert.equal(sala.markClosed(a), false, 'già chiuso');
  assert.equal(sala.markClosed(b).id, 'tg:2');
  await sala.emptyLater();
  assert.ok(Math.abs(ctx.alarm - (Date.now() + EMPTY_GRACE)) < 1000);
  sockets = [];
  assert.equal(await sala.closeIfEmpty({ room: 'p1' }, { room: 'p1' }), true);
  assert.deepEqual(calls.at(-1), ['/lobby/remove', { room: 'p1' }]);
  sockets = [socket({ id: 'tg:4' })];
  assert.equal(await sala.closeIfEmpty({ room: 'p1' }, { room: 'p1' }), false, 'qualcuno è tornato');
  // il risultato che la Lobby non registra si scrive nel registro, senza fermare la sala
  const errors = [],
    log = console.error;
  console.error = (...a) => errors.push(a.join(' '));
  env.ROOMS.get = () => ({ fetch: async () => Response.json({}, { status: 500 }) });
  await sala.reportResult({ key: 'p1:prova', winners: [] });
  env.ROOMS.get = () => ({
    fetch: async () => {
      throw Error('giù');
    }
  });
  await sala.reportResult({ key: 'p1:prova', winners: [] });
  console.error = log;
  assert.equal(errors.length, 2);
  assert.match(errors[0], /Prova: risultato non registrato/);
  assert.match(errors[1], /Prova: risultato non inviato/);
}

console.log('PASS stanza a turni e sala dal vivo: richieste, sveglia, chiusura, gettone, risultato.');
