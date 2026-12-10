// Run after Wrangler --dry-run: Biliardo online in the real worker (workerd, SQLite Durable Objects).
// /api/create opens the match with its specialty, the bell notice says which one, the second player starts it,
// shots are replayed by the server with the game's own physics, the Lobby shows the room, the creator closes it.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import * as E from '../public/biliardo/engine.js';

const directory = await mkdtemp(join(tmpdir(), 'binottoland-biliardo-')),
  bot = 'synthetic-test-bot',
  script = resolve(process.argv[2] || '.test-bundle/worker.js');
const mac = (k, v) => createHmac('sha256', k).update(v).digest('hex');
const token = id => {
  const user = { id: String(id), player: 'tg:' + id, name: 'Giocatore ' + id },
    payload = Buffer.from(
      JSON.stringify({ user, expires: Date.now() + 3600000, accessTag: mac(bot, 'telegram-session-v1') })
    ).toString('base64url');
  return 'session.' + payload + '.' + mac(bot, 'session.' + payload);
};
const mf = new Miniflare(
  convertV4MiniflareOptions({
    rootPath: dirname(script),
    modulesRoot: dirname(script),
    modules: true,
    scriptPath: script,
    compatibilityDate: '2026-11-04',
    durableObjects: { ROOMS: { className: 'Room', useSQLite: true } },
    resourcePersistencePath: directory,
    bindings: { BOT_TOKEN: bot, TURN_NOTIFY: 'false' },
    outboundService: async req => {
      assert(new URL(req.url).pathname.endsWith('/getChatMember'), 'unexpected call ' + req.url);
      return Response.json({ ok: true, result: { status: 'member' } });
    }
  })
);
const call = async (id, path, body) => {
  const res = await mf.dispatchFetch('https://unit.test' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token(id), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  return { status: res.status, data: await res.json().catch(() => null) };
};
// il gettone lo scala il server quando si entra nella partita (analisi Fable, area 12, M4): 10 BTN in 50 gettoni
const coins = async id => {
  await call(id, '/api/pay', { type: 'wallet-change', btn: 10, ref: 1 });
  await call(id, '/api/pay', { type: 'wallet-take', m: 'coin', ref: 2 });
};

try {
  for (const id of [9001, 9002, 9003]) await coins(id);
  const made = await call(9001, '/api/create', {
    game: 'biliardo',
    variant: 'italiana',
    points: 25,
    cloth: 'blu'
  });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const room = made.data.state.room;
  assert.equal(made.data.state.phase, 'waiting');
  assert.equal(made.data.state.opts.target, 25);
  // il panno scelto da chi crea arriva a tutti (anche a chi guarda)
  assert.equal((await call(9003, '/api/biliardo/' + room + '/state')).data.state.opts.cloth, 'blu');
  // bad specialty refused
  assert.notEqual((await call(9001, '/api/create', { game: 'biliardo', variant: 'bowling' })).status, 200);
  // the bell notice and the Lobby
  const lobby = (await call(9002, '/api/lobby')).data;
  const notice = lobby.notices.find(n => n.room === room);
  assert.match(notice.text, /Giocatore 9001 ha aperto Biliardo · sala \d+ · 5 birilli · cerca 1 giocatore/);
  const card = lobby.games.find(g => g.room === room);
  assert.equal(card.variant, 'italiana');
  assert.equal(card.capacity, 2);
  // the second player joins: full, the match starts by itself
  const joined = await call(9002, '/api/biliardo/' + room + '/join', {});
  assert.equal(joined.status, 200, JSON.stringify(joined.data));
  assert.equal(joined.data.state.phase, 'playing');
  assert.equal(
    (await call(9003, '/api/biliardo/' + room + '/join', {})).status,
    409,
    'third one only watches'
  );
  // a shot from who is on turn, replayed by the server like on the phone
  const st = joined.data.state,
    shooter = st.seats[st.match.cur],
    id = Number(shooter.slice(3)),
    other = id === 9001 ? 9002 : 9001;
  const shot = E.autoShot(st.match);
  assert.equal((await call(other, '/api/biliardo/' + room + '/play', shot)).status, 409, 'not your turn');
  const played = await call(id, '/api/biliardo/' + room + '/play', shot);
  assert.equal(played.status, 200, JSON.stringify(played.data));
  assert.equal(played.data.state.n, 1);
  const replay = JSON.parse(JSON.stringify(played.data.state.prev));
  E.playShot(replay, played.data.state.last.input);
  assert.deepEqual(replay.balls, played.data.state.match.balls, 'same table on the phone and in the worker');
  // unchanged state: nothing to download
  const same = await call(other, '/api/biliardo/' + room + '/state?after=' + played.data.state.revision);
  assert.equal(same.data.state, undefined);
  // mira dal vivo: chi tira manda la sua mira sul collegamento aperto, l'avversario e chi guarda la ricevono;
  // quella di chi non deve tirare non passa
  const live = async who => {
    const res = await mf.dispatchFetch('https://unit.test/api/biliardo/' + room + '/ws', {
      headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': 'checkmate,' + token(who) }
    });
    assert.equal(res.status, 101, 'live socket for ' + who);
    const c = { ws: res.webSocket, got: [] };
    c.ws.addEventListener('message', e => c.got.push(JSON.parse(e.data)));
    c.ws.accept();
    return c;
  };
  const next = played.data.state,
    aimer = Number(next.seats[next.match.cur].slice(3)),
    waiter = aimer === 9001 ? 9002 : 9001;
  const [byAimer, byWaiter, byWatcher] = [await live(aimer), await live(waiter), await live(9003)];
  byWaiter.ws.send(JSON.stringify({ type: 'aim', n: 1, a: 0.5, p: 0.2, sx: 0, sy: 0, call: -1 }));
  byAimer.ws.send(JSON.stringify({ type: 'aim', n: 1, a: 1.25, p: 0.6, sx: 0.2, sy: -0.1, call: -1 }));
  for (let i = 0; i < 50 && !(byWaiter.got.length && byWatcher.got.length); i++)
    await new Promise(r => setTimeout(r, 20));
  for (const c of [byWaiter, byWatcher])
    assert.deepEqual(c.got, [
      { type: 'aim', by: 'tg:' + aimer, n: 1, a: 1.25, p: 0.6, sx: 0.2, sy: -0.1, call: -1 }
    ]);
  assert.deepEqual(byAimer.got, [], 'only the aim of who is on turn, never back to the sender');
  for (const c of [byAimer, byWaiter, byWatcher]) c.ws.close(1000);
  // only the creator closes a match in progress; then it is gone
  const owner = 9001;
  assert.equal((await call(9002, '/api/biliardo/' + room + '/close', {})).status, 403);
  assert.equal((await call(owner, '/api/biliardo/' + room + '/close', {})).status, 200);
  assert.equal((await call(owner, '/api/biliardo/' + room + '/state')).status, 404);
  assert.ok(!(await call(9002, '/api/lobby')).data.games.some(g => g.room === room));
  // «Abbandona» passa da api.js e arriva al gioco (analisi 10.1): in 1 contro 1 vince chi resta
  const again = await call(9001, '/api/create', { game: 'biliardo', variant: 'italiana', points: 25 });
  const room2 = again.data.state.room;
  assert.equal((await call(9002, '/api/biliardo/' + room2 + '/join', {})).data.state.phase, 'playing');
  const left = await call(9002, '/api/biliardo/' + room2 + '/abandon', {});
  assert.equal(left.status, 200, JSON.stringify(left.data));
  const after = (await call(9001, '/api/biliardo/' + room2 + '/state')).data.state;
  assert.equal(after.phase, 'finished');
  assert.equal(after.forfeit, true, 'won by forfeit');
  assert.deepEqual(
    after.winners.map(p => p.id),
    ['tg:9001'],
    'who stays wins'
  );
  // la bandierina (resa) passa da api.js e arriva al gioco: chi si arrende è segnato, e la partita va all'altro
  // subito o dopo il suo colpo
  const third = await call(9001, '/api/create', { game: 'biliardo', variant: 'italiana', points: 25 });
  const room3 = third.data.state.room;
  await call(9002, '/api/biliardo/' + room3 + '/join', {});
  const flag = await call(9002, '/api/biliardo/' + room3 + '/resa', {});
  assert.equal(flag.status, 200, JSON.stringify(flag.data));
  assert.deepEqual(flag.data.state.resi, ['tg:9002']);
  assert.ok(flag.data.state.phase === 'finished' || flag.data.state.resaDopo >= 0);
  // pausa concordata (10 dicembre 2026): passa da api.js; chi tira la chiede, l'altro accetta, in pausa niente colpi,
  // riprendono tutti e due e il colpo riparte. Con lo stato arriva anche il numero della fisica.
  const fourth = await call(9001, '/api/create', { game: 'biliardo', variant: 'otto' });
  const room4 = fourth.data.state.room;
  const started = (await call(9002, '/api/biliardo/' + room4 + '/join', {})).data.state;
  assert.equal(started.fisica, E.FISICA, 'numero della fisica nello stato');
  const asker = Number(started.seats[started.match.cur].slice(3)),
    answer = asker === 9001 ? 9002 : 9001;
  const pausa = (who, cosa) => call(who, '/api/biliardo/' + room4 + '/pausa', { cosa });
  assert.equal((await pausa(answer, 'chiedi')).status, 409, 'la chiede solo chi ha il turno');
  const asked = await pausa(asker, 'chiedi');
  assert.equal(asked.status, 200, JSON.stringify(asked.data));
  assert.equal(asked.data.state.pausa.stato, 'chiesta');
  assert.equal(asked.data.state.turnAt, null);
  const yes = await pausa(answer, 'si');
  assert.equal(yes.data.state.pausa.stato, 'attiva');
  assert.equal(
    (await call(asker, '/api/biliardo/' + room4 + '/play', E.autoShot(started.match))).status,
    409,
    'in pausa niente colpi'
  );
  await pausa(asker, 'riprendi');
  const back = await pausa(answer, 'riprendi');
  assert.equal(back.data.state.pausa, null);
  assert.ok(back.data.state.turnAt > Date.now(), 'il colpo riparte');
  assert.equal(back.data.state.pauseUsate['tg:' + asker], 1);
  console.log(
    'PASS Biliardo runtime: create with specialty, notice, join and auto start, turn guard, server replay, close, abandon, surrender, pause.'
  );
} finally {
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
