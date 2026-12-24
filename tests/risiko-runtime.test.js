// Dopo «npm run test:table-runtime» (o node scripts/test-bundle.mjs): Risiko online nel server vero (workerd, SQLite).
// /api/create apre la sala, la bacheca lo dice con la mappa, serve la Lega Giochi, a sala piena si comincia,
// le mosse sbagliate si rifiutano, i segreti non escono, il computer muove con la sveglia, chi ha creato chiude.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const directory = await mkdtemp(join(tmpdir(), 'binottoland-risiko-')),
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
try {
  const conf = { mappa: 'sicilia', persone: 2, computer: 1, livello: 'medio', modo: 'obiettivi' };
  // come agli altri tavoli serve la Lega Giochi, per creare e per entrare
  assert.equal((await call(9101, '/api/create', { game: 'risiko', conf })).status, 402);
  for (const id of [9101, 9102]) {
    const r = await call(id, '/api/league', {});
    assert.equal(r.status, 200, JSON.stringify(r.data));
  }
  assert.notEqual(
    (await call(9101, '/api/create', { game: 'risiko', conf: { ...conf, mappa: 'atlantide' } })).status,
    200
  );
  const made = await call(9101, '/api/create', { game: 'risiko', conf });
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const room = made.data.state.room,
    path = '/api/risiko/' + room + '/';
  assert.equal(made.data.state.phase, 'waiting');
  const lobby = (await call(9102, '/api/lobby')).data;
  assert.ok(JSON.stringify(lobby).includes('Sicilia'), 'la Lobby dice la mappa');
  const senza = await call(9103, path + 'join', {});
  assert.ok(senza.status === 402 && senza.data.league);
  const dentro = await call(9102, path + 'join', {});
  assert.equal(dentro.status, 200, JSON.stringify(dentro.data));
  assert.equal(dentro.data.state.phase, 'playing');
  const ids = { 'tg:9101': 9101, 'tg:9102': 9102 };
  let mosse = 0,
    computer = false;
  for (let i = 0; i < 60 && !(mosse > 4 && computer); i++) {
    const s = (await call(9101, path + 'state')).data.state,
      m = s.match,
      p = m.gioc[m.turno];
    assert.ok(m.gioc[0].ob && !m.gioc[1].ob && typeof m.gioc[1].carte === 'number');
    if (p.ia) {
      computer = true;
      await new Promise(ok => setTimeout(ok, 1400)); // muove da solo, con la sveglia
      continue;
    }
    const chi = ids[p.id],
      altro = chi === 9101 ? 9102 : 9101;
    assert.equal((await call(altro, path + 'mossa', { tipo: 'basta' })).status, 409);
    const mossa =
      m.fase === 'schiera'
        ? { tipo: 'schiera', ...(mosse < 2 ? { t: m.di.indexOf(m.turno) } : { resto: true }) }
        : m.fase === 'rinforzi'
          ? { tipo: 'rinforza', t: m.di.indexOf(m.turno), n: m.daMettere }
          : { tipo: m.fase === 'attacco' ? 'basta' : 'passa' };
    const r = await call(chi, path + 'mossa', mossa);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    mosse++;
  }
  assert.ok(mosse > 4 && computer);
  assert.equal((await call(9102, path + 'close', {})).status, 403);
  assert.equal((await call(9102, path + 'abandon', {})).data.state.gone[0], 'tg:9102');
  assert.equal((await call(9101, path + 'close', {})).status, 200);
  assert.equal((await call(9101, path + 'state')).status, 404);
  console.log('PASS Risiko nel server vero: sala, Lega, segreti, mosse, computer, abbandono e chiusura.');
} finally {
  await mf.dispose();
  await rm(directory, { recursive: true, force: true });
}
