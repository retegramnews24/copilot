// Binotto GT nel Worker vero (workerd, Durable Objects SQLite; mai produzione): corsa creata dalla Lobby, due piloti
// collegati coi colori del personaggio, «Via!» di chi l'ha creata, posizioni che arrivano all'altro, stanza nella Lobby.
// Si lancia dopo scripts/test-bundle.mjs: node tests/binotto-gt-runtime.test.mjs .test-bundle/worker.js
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const directory = await mkdtemp(join(tmpdir(), 'binottoland-gt-')),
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
async function connect(id, room, query = '') {
  const res = await mf.dispatchFetch('https://unit.test/api/binotto-gt/' + room + '/ws' + query, {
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
try {
  // la corsa è gratis: si crea senza gettoni
  const made = await call(301, '/api/create', { game: 'binotto-gt' });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const room = made.data.state.room;
  assert.equal((await mf.dispatchFetch('https://unit.test/api/binotto-gt/' + room + '/state')).status, 401);
  const anna = await connect(301, room, '?s=%23cf514d&t=%23e5be43&l=seb&a=gt');
  const bruno = await connect(302, room, '?a=muscle');
  const s = (await until(anna, p => p.type === 'state' && p.state.piloti.length === 2)).state;
  assert.equal(s.fase, 'attesa');
  assert.equal(s.creatore, 'tg:301');
  assert.deepEqual(s.piloti.find(p => p.id === 'tg:301').colori, { scocca: '#cf514d', striscia: '#e5be43' });
  assert.equal(s.piloti.find(p => p.id === 'tg:301').livrea, 'seb', 'la livrea preferita');
  assert.equal(s.piloti.find(p => p.id === 'tg:302').auto, 'muscle', 'ognuno la sua auto');
  bruno.ws.send(JSON.stringify({ type: 'auto', id: 'gt', livree: ['viola'] }));
  await until(anna, p => p.type === 'state' && p.state.piloti.some(q => q.livrea === 'viola'));
  const listing = (await call(302, '/api/lobby')).data.games.find(g => g.room === room);
  assert.equal(listing.game, 'binotto-gt');
  assert.equal(listing.online, 2);
  assert.equal(listing.capacity, 8);
  assert.equal(listing.courseName, 'Autodromo Binotto');
  // il «Via!» di Bruno non conta, quello di Anna sì
  bruno.ws.send(JSON.stringify({ type: 'via', modo: 'giri', giri: 3 }));
  anna.ws.send(JSON.stringify({ type: 'via', modo: 'tempo', minuti: 5 }));
  const via = (await until(bruno, p => p.type === 'state' && p.state.fase === 'via')).state;
  assert.equal(via.modo, 'tempo');
  assert.equal(via.minuti, 5);
  assert.ok(via.viaTra > 5000 && via.viaTra <= 7000);
  assert.ok(via.piloti.every(p => p.inGara && Number.isInteger(p.griglia)));
  // posizione di Anna: arriva a Bruno così com'è (una fuori dai limiti no)
  anna.ws.send(JSON.stringify({ type: 'pose', seq: 1, x: 99999, z: 0, h: 0, u: 0, st: 0, t: -6000 }));
  anna.ws.send(JSON.stringify({ type: 'pose', seq: 2, x: -18, z: 3, h: 1.57, u: 0, st: 0, t: -5900 }));
  const pose = await until(bruno, p => p.type === 'pose');
  assert.equal(pose.id, 'tg:301');
  assert.deepEqual(pose.p.slice(0, 3), [-18, 3, 1.57]);
  console.log(
    'PASS Binotto GT runtime: corsa dalla Lobby, colori, «Via!» di chi la crea, posizioni agli altri.'
  );
} finally {
  for (const ws of sockets)
    try {
      ws.close();
    } catch {}
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
