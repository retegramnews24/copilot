// Lavagna: la galleria della Lobby 3D (ogni 2 secondi a testa) e il tetto dei tratti non rileggono tutta la lavagna
// (righe lette del piano gratuito, docs/stato.md). SQLite vero di Node al posto di quello di Cloudflare.
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { Blackboard } from '../server/blackboard/blackboard-server.js';
const db = new DatabaseSync(':memory:');
let reads = 0;
const sql = {
  exec(q, ...a) {
    const st = db.prepare(q);
    const isSel = /^\s*(SELECT|PRAGMA)|RETURNING/i.test(q);
    const rows = isSel ? st.all(...a) : (st.run(...a), []);
    if (/^\s*SELECT/i.test(q)) reads++;
    return { toArray: () => rows, one: () => rows[0] };
  }
};
const sockets = [];
const ctx = { storage: { sql, transactionSync: f => f() }, getWebSockets: () => sockets };
const bb = new Blackboard(ctx);
const mk = (player, room) => {
  const s = {
    att: { kind: 'blackboard', player, name: player, accessTag: 't', legacy: false, room, canPlay: true },
    out: [],
    deserializeAttachment() {
      return this.att;
    },
    serializeAttachment(v) {
      this.att = v;
    },
    send(m) {
      this.out.push(JSON.parse(m));
    }
  };
  sockets.push(s);
  return s;
};
const artist = mk('a', '1'),
  viewer = mk('v', null);
const last = s => s.out.at(-1);
const gallery = cur => {
  viewer.out = [];
  bb.message(viewer, JSON.stringify({ type: 'gallery', ...cur }));
  return last(viewer);
};
assert.deepEqual(gallery({}), { type: 'gallery', room: null, strokes: [] });
const stroke = (i, s = artist, epoch = 0) =>
  bb.message(
    s,
    JSON.stringify({
      type: 'stroke',
      id: crypto.randomUUID(),
      color: 1,
      points: [
        [0, 0],
        [1, 1]
      ],
      epoch,
      mode: 'free'
    })
  );
for (let i = 0; i < 5; i++) stroke(i);
assert.equal(last(artist).type, 'stroke', JSON.stringify(last(artist)));
let g = gallery({});
assert.equal(g.room, '1');
assert.equal(g.strokes.length, 5);
const seq = g.strokes.at(-1).seq;
reads = 0;
g = gallery({ room: '1', epoch: 0, since: seq });
assert.equal(g.strokes.length, 0);
assert.equal(reads, 0, 'aggiornato: nessuna lettura');
stroke(9);
reads = 0;
g = gallery({ room: '1', epoch: 0, since: seq });
assert.equal(g.strokes.length, 1);
assert.equal(reads, 1);
// pulizia: galleria vuota, conteggio ricominciato
bb.message(artist, JSON.stringify({ type: 'clear', epoch: 0, mode: 'free' }));
assert.equal(last(artist).type, 'clear');
const ep = last(artist).epoch;
assert.deepEqual(gallery({}), { type: 'gallery', room: null, strokes: [] });
stroke(20, artist, ep);
g = gallery({});
assert.equal(g.strokes.length, 1);
assert.equal(g.epoch, ep);
// risveglio: memoria vuota, la query nuova trova la stessa lavagna
const bb2 = new Blackboard(ctx);
viewer.out = [];
bb2.message(viewer, JSON.stringify({ type: 'gallery' }));
assert.equal(last(viewer).room, '1');
assert.equal(last(viewer).strokes.length, 1);
// tetto dei tratti: dal conteggio in memoria
bb2.strokeCounts = new Map([['1', { epoch: ep, n: 4000 }]]);
bb2.message(
  artist,
  JSON.stringify({
    type: 'stroke',
    id: '00000000-0000-0000-0000-000000000000',
    color: 1,
    points: [
      [0, 0],
      [1, 1]
    ],
    epoch: ep,
    mode: 'free'
  })
);
assert.deepEqual(artist.out.at(-1), {
  type: 'rejected',
  id: '00000000-0000-0000-0000-000000000000',
  full: true
});
// una lavagna sola, la 1 (scelta del proprietario, 14 dicembre 2026): una vecchia lavagna 2 coi suoi disegni resta
// nello spazio ma non si apre, non è nell'elenco e non va in galleria; «Apri una sala» porta alla 1
db.exec("INSERT INTO boards (number, owner, display_number) VALUES (2, 'a', 2)");
db.exec("INSERT INTO chalk (player, id, color, points, room) VALUES ('a', 'vecchio', 1, '[[0,0]]', '2')");
const request = (path, method = 'GET') => ({
  url: 'https://internal' + path,
  method,
  headers: new Headers({
    'X-Checkmate-User': JSON.stringify({ player: 'a', name: 'a' }),
    'X-Access-Tag': 't'
  })
});
const bb3 = new Blackboard(ctx);
const made = await bb3.fetch(request('/blackboard/create', 'POST')).json();
assert.deepEqual(made, { id: '1', number: 1 });
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM boards').get().n, 2, 'nessuna lavagna nuova');
viewer.out = [];
bb3.message(viewer, JSON.stringify({ type: 'gallery' }));
assert.equal(last(viewer).room, '1', 'la galleria mostra la 1 anche se la 2 ha il tratto più recente');
bb3.message(viewer, JSON.stringify({ type: 'enter', room: '2' }));
assert.deepEqual(last(viewer), { type: 'room-deleted', room: '2' });
bb3.directory('t');
assert.deepEqual(
  artist.out.findLast(p => p.type === 'rooms').rooms.map(r => r.id),
  ['1'],
  'nell’elenco solo la 1'
);
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM chalk WHERE room = '2'").get().n, 1, 'i disegni restano');
console.log('lavagna, righe lette e lavagna sola: ok');
