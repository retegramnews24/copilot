// Ruggine 89 in più giocatori nel Worker vero (workerd, Durable Objects SQLite; mai produzione): gara creata dalla
// Lobby con pista, giri, sparo e bot; due persone in sala d'attesa; le impostazioni le cambia solo chi ha creato (e i
// «Pronto» si azzerano); si parte quando sono pronti tutti; posizioni, bot, colpi e bidoni arrivano all'altro.
// Si lancia dopo scripts/test-bundle.mjs: node tests/ruggine-runtime.test.mjs .test-bundle/worker.js
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const directory = await mkdtemp(join(tmpdir(), 'binottoland-ruggine-')),
  bot = 'synthetic-test-bot';
const mac = (k, v) => createHmac('sha256', k).update(v).digest('hex');
const token = id => {
  const user = { id: String(id), player: 'tg:' + id, name: 'Test ' + id };
  const payload = Buffer.from(
    JSON.stringify({ user, expires: Date.now() + 3600000, accessTag: mac(bot, 'telegram-session-v1') })
  ).toString('base64url');
  return 'session.' + payload + '.' + mac(bot, 'session.' + payload);
};
const worker = resolve(process.argv[2] || '.test-bundle/worker.js');
const mf = new Miniflare(
  convertV4MiniflareOptions({
    rootPath: dirname(worker),
    modulesRoot: dirname(worker),
    modules: true,
    scriptPath: worker,
    compatibilityDate: '2026-11-04',
    durableObjects: { ROOMS: { className: 'Room', useSQLite: true } },
    resourcePersistencePath: directory,
    bindings: { BOT_TOKEN: bot },
    outboundService: async () => Response.json({ ok: true, result: { status: 'member' } })
  })
);
const call = async (id, path, body) => {
  const res = await mf.dispatchFetch('https://unit.test' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + token(id), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  return { status: res.status, data: await res.json() };
};
function until(c, ok) {
  const gia = c.packets.find(ok);
  if (gia) return Promise.resolve(gia);
  return new Promise((resolve, reject) => {
    const t = setTimeout(
      () => reject(Error('nessun messaggio giusto: ' + JSON.stringify(c.packets.at(-1)))),
      10000
    );
    c.waiters.push(p => ok(p) && (clearTimeout(t), resolve(p)));
  });
}
const sockets = [];
async function connect(id, room) {
  const res = await mf.dispatchFetch('https://unit.test/api/ruggine/' + room + '/ws', {
    headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': 'checkmate,' + token(id) }
  });
  assert.equal(res.status, 101);
  const c = { ws: res.webSocket, packets: [], waiters: [] };
  c.ws.addEventListener('message', e => {
    const p = JSON.parse(e.data);
    c.packets.push(p);
    for (const w of [...c.waiters]) w(p);
  });
  c.ws.accept();
  sockets.push(c.ws);
  await until(c, p => p.type === 'state');
  return c;
}
const send = (c, p) => c.ws.send(JSON.stringify(p));
try {
  // la gara è gratis: si crea senza gettoni, con le scelte di chi crea
  const made = await call(401, '/api/create', { game: 'ruggine-89', livello: 7, giri: 5, sparo: false, bot: 2 });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const room = made.data.state.room;
  assert.equal((await mf.dispatchFetch('https://unit.test/api/ruggine/' + room + '/state')).status, 401);
  const anna = await connect(401, room);
  const bruno = await connect(402, room);
  const s = (await until(anna, p => p.type === 'state' && p.state.piloti.length === 2)).state;
  assert.equal(s.fase, 'attesa');
  assert.equal(s.creatore, 'tg:401');
  assert.equal(s.capo, 'tg:401');
  assert.deepEqual([s.livello, s.giri, s.sparo, s.bot], [7, 5, false, 2]);
  assert.deepEqual(s.piloti.map(p => p.posto).sort(), [0, 1]);
  // nella Lobby (e in bacheca) col nome della corsa
  const listing = (await call(402, '/api/lobby')).data.games.find(g => g.room === room);
  assert.equal(listing.game, 'ruggine-89');
  assert.equal(listing.online, 2);
  assert.equal(listing.capacity, 8);
  assert.equal(listing.courseName, 'Livello 7 · 5 giri · sparo spento · 2 bot');
  // Bruno pronto; Bruno non può cambiare la gara, Anna sì e i «Pronto» si azzerano
  send(bruno, { type: 'pronto', si: true });
  await until(anna, p => p.type === 'state' && p.state.piloti.find(x => x.id === 'tg:402')?.pronto);
  send(bruno, { type: 'imposta', livello: 3 });
  send(anna, { type: 'imposta', livello: 12, giri: 3, sparo: true, bot: 1 });
  const cambiata = (await until(bruno, p => p.type === 'state' && p.state.livello === 12)).state;
  assert.deepEqual([cambiata.giri, cambiata.sparo, cambiata.bot], [3, true, 1]);
  assert.ok(cambiata.piloti.every(p => !p.pronto), 'cambiata la gara, nessuno è più pronto');
  // si parte quando sono pronti tutti
  send(anna, { type: 'pronto', si: true });
  await until(bruno, p => p.type === 'state' && p.state.piloti.find(x => x.id === 'tg:401')?.pronto);
  assert.equal(bruno.packets.filter(p => p.type === 'state').at(-1).state.fase, 'attesa');
  send(bruno, { type: 'pronto', si: true });
  const via = (await until(anna, p => p.type === 'state' && p.state.fase === 'via')).state;
  assert.ok(via.viaTra > 3000 && via.viaTra <= 4500);
  assert.equal(via.gara.length, 3);
  assert.deepEqual(
    via.gara.map(g => g.griglia).sort(),
    [0, 1, 2],
    'tre caselle: due persone e un bot in fondo'
  );
  assert.equal(via.gara.find(g => g.bot === 0).griglia, 2);
  // posizione di Anna all'altro (una fuori dai limiti no)
  send(anna, { type: 'pose', seq: 1, x: 9999, z: 0, a: 0, v: 0, st: 0, s: -6 });
  send(anna, { type: 'pose', seq: 2, x: -18, z: 3, a: 1.57, v: 0, st: 0, s: -6 });
  const pose = await until(bruno, p => p.type === 'pose');
  assert.equal(pose.id, 'tg:401');
  assert.deepEqual(pose.p, [-18, 3, 1.57, 0, 0, -6]);
  // i bot li guida Anna (chi ha creato): quelli di Bruno non passano
  send(bruno, { type: 'bots', seq: 1, b: [[1, 1, 0, 0, 0, -22]] });
  send(anna, { type: 'bots', seq: 1, b: [[5, 6, 0.5, 0, 0, -22]] });
  const bots = await until(bruno, p => p.type === 'bots');
  assert.deepEqual(bots.b, [[5, 6, 0.5, 0, 0, -22]]);
  // colpi e bidoni (sparo acceso) arrivano all'altro
  send(bruno, { type: 'colpo', x: 1, z: 2, a: 0.3, v: 10 });
  const colpo = await until(anna, p => p.type === 'colpo');
  assert.deepEqual([colpo.id, colpo.x, colpo.z], ['tg:402', 1, 2]);
  send(anna, { type: 'bidone', k: 3 });
  assert.equal((await until(bruno, p => p.type === 'bidone')).k, 3);
  // Anna esce: la gara va avanti e i bot passano a Bruno
  anna.ws.close();
  const dopo = (await until(bruno, p => p.type === 'state' && p.state.piloti.length === 1)).state;
  assert.equal(dopo.capo, 'tg:402');
  console.log(
    'PASS Ruggine 89 runtime: gara dalla Lobby con le scelte, impostazioni del capo, partenza coi «Pronto» di tutti, posizioni, bot, colpi e bidoni.'
  );
} finally {
  for (const ws of sockets)
    try {
      ws.close();
    } catch {}
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
