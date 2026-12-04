// Flipper della Lobby 3D attraverso il server vero (Miniflare, come in produzione ma in locale) con due telefoni finti:
// chi gioca annuncia la partita (pinball-start, paga il gettone) e manda il punteggio; la classifica nuova arriva a
// tutti nell'elenco della Lobby (pinballTop / pinballTopGT), anche a chi si collega dopo. In più la partita dal vivo
// (docs/partite-dal-vivo.md): le fotografie di chi gioca arrivano a chi guarda quel tavolo.
// Si lancia dopo wrangler deploy --dry-run (npm run test:multiplayer-runtime).
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import * as GT from '../public/flipper/physics-gt.js';
import { pack } from '../public/flipper/live.js';

const bundle = resolve(process.argv[2] || '.test-bundle/worker.js');
const directory = await mkdtemp(join(tmpdir(), 'binottoland-flipper-')),
  bot = 'synthetic-test-bot';
const mac = (k, v) => createHmac('sha256', k).update(v).digest('hex');
const token = id => {
  const user = { id: String(id), player: 'tg:' + id, name: 'Test ' + id },
    payload = Buffer.from(
      JSON.stringify({ user, expires: Date.now() + 3600000, accessTag: mac(bot, 'telegram-session-v1') })
    ).toString('base64url');
  return 'session.' + payload + '.' + mac(bot, 'session.' + payload);
};
const mf = new Miniflare(
  convertV4MiniflareOptions({
    rootPath: dirname(bundle),
    modulesRoot: dirname(bundle),
    modules: true,
    scriptPath: bundle,
    compatibilityDate: '2026-11-04',
    durableObjects: { ROOMS: { className: 'Room', useSQLite: true } },
    resourcePersistencePath: directory,
    bindings: { BOT_TOKEN: bot },
    outboundService: async () => Response.json({ ok: true, result: { status: 'member' } })
  })
);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const phones = [];

async function phone(id, pose) {
  for (const b of [
    { type: 'wallet-change', btn: 10, ref: 1 }, // la macchinetta del cambio cambia 1, 5 o 10 BTN
    { type: 'wallet-take', m: 'coin', ref: 2 }
  ])
    await mf.dispatchFetch('https://unit.test/api/pay', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token(id), 'Content-Type': 'application/json' },
      body: JSON.stringify(b)
    });
  const res = await mf.dispatchFetch('https://unit.test/api/lobby/ws', {
    headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': 'checkmate,' + token(id) }
  });
  assert.equal(res.status, 101);
  const p = { id, ws: res.webSocket, lobby: null, live: [], acks: new Set() };
  p.ws.addEventListener('message', e => {
    try {
      const m = JSON.parse(e.data);
      if (m.type === 'pinball-live') p.live.push(m);
      else if (m.type === 'ack') p.acks.add(m.ref);
      else if (!m.type && Array.isArray(m.games)) p.lobby = m;
    } catch {}
  });
  p.ws.accept();
  p.send = b => p.ws.send(JSON.stringify(b));
  p.send({ type: 'presence', inClub: true, room: null, away: false, pose });
  await sleep(100);
  phones.push(p);
  return p;
}
async function until(check, what, ms = 4000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(25)) if (check()) return;
  throw Error('Tempo scaduto: ' + what);
}

try {
  const anna = await phone(81, { station: 'flipper-gt', slot: 0 }),
    bruno = await phone(82, { station: 'walk', x: -16.5, z: -5.4, yaw: 1.57 });
  // Bruno guarda il Binotto GT da vicino; Anna gioca e manda le fotografie
  bruno.send({ type: 'pinball-watch', table: 'gt' });
  await sleep(50);
  anna.send({ type: 'pinball-start', table: 'gt', ref: 11 });
  await until(() => anna.acks.has(11), 'inizio confermato');
  const g = GT.newGame();
  for (let n = 1; n <= 5; n++) {
    GT.simulate(g, 0.05);
    anna.send({ type: 'pinball-live', table: 'gt', s: pack(g, n, 4321, 0, []) });
    await sleep(60);
  }
  await until(() => bruno.live.length >= 5, 'le fotografie di Anna arrivano a Bruno');
  assert.equal(bruno.live[0].from, '81');
  assert.equal(anna.live.length, 0, 'a chi gioca non tornano');
  console.log('PASS flipper runtime: the photos of the game reach who watches that table.');

  // fine partita dopo un secondo e mezzo: 25.000 punti (possibili in quel tempo) entrano in classifica per tutti
  await sleep(1500);
  anna.send({ type: 'pinball-live', table: 'gt', end: true });
  anna.send({ type: 'pinball-score', table: 'gt', score: 25_000, ref: 12 });
  await until(() => anna.acks.has(12), 'punteggio confermato');
  await until(
    () => bruno.lobby?.pinballTopGT?.some(e => e.id === '81' && e.score === 25_000),
    'Bruno vede il record di Anna nella classifica del GT'
  );
  assert.ok(
    bruno.live.some(m => m.end),
    'Bruno sa che la partita è finita'
  );
  assert.deepEqual(bruno.lobby.pinballTop, [], 'la classifica del Grand Prix non cambia');
  const carla = await phone(83, { station: 'walk', x: 0, z: 0, yaw: 0 });
  await until(() => carla.lobby?.pinballTopGT?.[0]?.score === 25_000, 'chi arriva dopo vede il record');
  console.log('PASS flipper runtime: the record reaches everyone in the club, also who connects later.');

  // un punteggio senza partita annunciata non entra
  bruno.send({ type: 'pinball-score', table: 'gp', score: 9_999, ref: 13 });
  await until(() => bruno.acks.has(13), 'confermato anche se non vale');
  await sleep(200);
  assert.deepEqual(carla.lobby.pinballTop, [], 'niente record senza partita');
  console.log('PASS flipper runtime: a score without an announced game is not recorded.');
} finally {
  for (const p of phones)
    try {
      p.ws.close();
    } catch {}
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
