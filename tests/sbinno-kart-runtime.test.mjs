// Sbinno Kart nel Worker vero (workerd, Durable Objects SQLite; mai produzione): gara creata dalla Lobby, due piloti
// collegati, «Via!» coi kart del computer, orologio, posizioni che arrivano all'altro, record da soli col premio.
// Si lancia dopo scripts/test-bundle.mjs: node tests/sbinno-kart-runtime.test.mjs .test-bundle/worker.js
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const directory = await mkdtemp(join(tmpdir(), 'binottoland-kart-')),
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
  const res = await mf.dispatchFetch('https://unit.test/api/sbinno-kart/' + room + '/ws' + query, {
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
  // la gara è gratis: si crea senza gettoni
  const made = await call(301, '/api/create', { game: 'sbinno-kart' });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const room = made.data.state.room;
  assert.equal((await mf.dispatchFetch('https://unit.test/api/sbinno-kart/' + room + '/state')).status, 401);
  const anna = await connect(301, room, '?s=%23cf514d&t=%23e5be43');
  const bruno = await connect(302, room);
  const s = (await until(anna, p => p.type === 'state' && p.state.piloti.length === 2)).state;
  assert.equal(s.fase, 'attesa');
  assert.equal(s.creatore, 'tg:301');
  assert.deepEqual(s.piloti.find(p => p.id === 'tg:301').colori, { scocca: '#cf514d', striscia: '#e5be43' });
  const listing = (await call(302, '/api/lobby')).data.games.find(g => g.room === room);
  assert.equal(listing.game, 'sbinno-kart');
  assert.equal(listing.online, 2);
  assert.equal(listing.capacity, 8);
  assert.equal(listing.courseName, 'Kartodromo Binotto');
  // l'avviso in bacheca (e in campanella), col tasto per entrare in questa gara
  const avviso = JSON.stringify((await call(302, '/api/lobby')).data);
  assert.ok(avviso.includes('ha aperto Sbinno Kart'), 'avviso in bacheca');
  // il «Via!» di Bruno non conta, quello di Anna sì
  bruno.ws.send(JSON.stringify({ type: 'via', pista: 'kartodromo', giri: 10, computer: false, bravura: 1 }));
  anna.ws.send(JSON.stringify({ type: 'via', pista: 'porto', giri: 5, computer: true, bravura: 0.86 }));
  const via = (await until(bruno, p => p.type === 'state' && p.state.fase === 'via')).state;
  assert.equal(via.pista, 'porto');
  assert.equal(via.giri, 5);
  assert.equal(via.griglia.length, 8);
  assert.equal(via.griglia.filter(g => g.computer).length, 6);
  assert.equal(via.arbitro, 'tg:301');
  assert.ok(via.viaTra > 5000 && via.viaTra <= 8000);
  // orologio: quanto manca alla luce verde
  bruno.ws.send(JSON.stringify({ type: 'ora', c: 123 }));
  const ora = await until(bruno, p => p.type === 'ora');
  assert.equal(ora.c, 123);
  assert.ok(ora.v < 0 && ora.v > -8000);
  // posizioni di Anna e di un kart del computer (lo guida lei): arrivano a Bruno
  const finto = [1, 2, 0.5, 0, 0, 0, 0, 0];
  anna.ws.send(JSON.stringify({ type: 'pose', t: Math.round(ora.v), p: finto, c: { 'computer:1': finto } }));
  const pose = await until(bruno, p => p.type === 'pose');
  assert.deepEqual(pose.k['tg:301'], finto);
  assert.deepEqual(pose.k['computer:1'], finto);
  // record da soli: un giro impossibile no; chi batte il record vince i 5 gettoni
  assert.equal(
    (await call(303, '/api/record', { game: 'sbinno-kart', score: 9000, pista: 'porto' })).status,
    400
  );
  const record = await call(303, '/api/record', { game: 'sbinno-kart', score: 41234, pista: 'porto' });
  assert.equal(record.status, 200);
  assert.equal(record.data.prize, 0, 'il primo tempo fissa il record');
  const battuto = await call(304, '/api/record', { game: 'sbinno-kart', score: 41000, pista: 'porto' });
  assert.equal(battuto.data.prize, 5, 'chi lo batte vince 5 gettoni');
  console.log(
    'PASS Sbinno Kart runtime: gara dalla Lobby, colori, «Via!», computer, orologio, posizioni, record col premio.'
  );
} finally {
  for (const ws of sockets)
    try {
      ws.close();
    } catch {}
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
