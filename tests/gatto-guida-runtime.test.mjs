// Birzebugia (docs/gatto.md, analisi Fable G3): chi guida la gatta lo decide il server vero (Miniflare) con telefoni
// finti. Resta guida chi lo è già (chi arriva dopo con l'id più piccolo non se la prende), lo stato «bbg» passa solo
// dalla guida, quando la guida esce passa al più piccolo tra chi ha la mappa pronta (gm) e la guida nuova riceve
// l'ultimo stato della vecchia; chi non ha la mappa non guida mai.
// Si lancia dopo wrangler deploy --dry-run (npm run test:multiplayer-runtime).
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const bundle = resolve(process.argv[2] || '.test-bundle/worker.js');
const directory = await mkdtemp(join(tmpdir(), 'binottoland-gatto-')),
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
const cat = (x, c = 'seduto') => ({ x, z: 2, y: 0, r: 0.5, c, v: 0, m: 0, a: 0, b: 0 });

// un telefono finto nella Lobby 3D: tiene chi guida la gatta, il suo ultimo stato e le pose degli altri
async function phone(id, gm = true) {
  const res = await mf.dispatchFetch('https://unit.test/api/lobby/ws', {
    headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': 'checkmate,' + token(id) }
  });
  assert.equal(res.status, 101);
  const p = { id: String(id), ws: res.webSocket, cat: null, poses: new Map() };
  p.ws.addEventListener('message', e => {
    try {
      const m = JSON.parse(e.data);
      if (m.cat) p.cat = { ...p.cat, ...m.cat };
      if (Array.isArray(m.users)) for (const u of m.users) p.poses.set(String(u.id), u.clubPose);
      if (m.type === 'moves') for (const [uid, pose] of m.moves) p.poses.set(String(uid), pose);
    } catch {}
  });
  p.ws.accept();
  p.pose = (extra = {}) =>
    p.ws.send(
      JSON.stringify({
        type: 'presence',
        inClub: true,
        room: null,
        away: false,
        pose: { station: 'walk', x: 1, z: 1, yaw: 0, ...(gm ? { gm: 1 } : {}), ...extra }
      })
    );
  p.pose();
  phones.push(p);
  await sleep(300);
  return p;
}
async function until(p, check, what, ms = 4000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(25)) if (check(p)) return;
  throw Error('Tempo scaduto: ' + what + '\nvisto: ' + JSON.stringify(p.cat));
}

try {
  // il primo con la mappa pronta guida; manda lo stato e gli altri lo ricevono
  const bea = await phone(82);
  await until(bea, p => p.cat?.g === '82', 'Bea guida');
  bea.pose({ bbg: cat(3) });
  const ada = await phone(81);
  await until(ada, p => p.cat?.g === '82' && p.poses.get('82')?.bbg?.x === 3, 'Ada vede la gatta di Bea');
  console.log('PASS gatto runtime: the first phone with the map guides, the others get its state.');

  // Ada ha l'id più piccolo ma arriva dopo: la guida resta a Bea, e la gatta che Ada mandasse non passa
  ada.pose({ bbg: cat(9) });
  bea.pose({ bbg: cat(4) });
  await until(ada, p => p.poses.get('82')?.bbg?.x === 4, 'la gatta di Bea avanza');
  await sleep(300);
  assert.equal(ada.cat.g, '82', 'Bea still guides');
  assert.equal(bea.poses.get('81')?.bbg, undefined, 'the state from a phone that does not guide is dropped');
  console.log('PASS gatto runtime: a smaller id arriving later does not take the cat, its state is ignored.');

  // chi non ha la mappa non guida mai; quando Bea esce la guida passa ad Ada con l'ultimo stato di Bea
  const cleo = await phone(80, false);
  bea.ws.close();
  await until(ada, p => p.cat?.g === '81', 'Ada guida dopo l’uscita di Bea');
  assert.equal(ada.cat.s?.x, 4, 'the new guide gets the last state of the old one');
  await until(cleo, p => p.cat?.g === '81', 'anche Cleo vede Ada come guida');
  console.log(
    'PASS gatto runtime: when the guide leaves the smallest phone with the map takes over from its last state.'
  );

  // Ada nasconde l'app: nessuno con la mappa, nessuna guida (Cleo senza mappa non la prende)
  ada.ws.send(JSON.stringify({ type: 'presence', inClub: true, room: null, away: true }));
  await until(cleo, p => p.cat?.g === null, 'nessuna guida');
  console.log('PASS gatto runtime: a phone without the map never guides.');
} finally {
  for (const p of phones)
    try {
      p.ws.close();
    } catch {}
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
