// Sbinno Kart in più giocatori (server/games/sbinno-kart-server.js, docs/kart.md): due persone e sei kart del computer
// corrono davvero (piloti automatici e fisica del gioco) mandando le posizioni al server. Poi i trucchi e gli urti.
import assert from 'node:assert/strict';
import { SbinnoKartRoom, classifica, leggiPosa, DOPO_PRIMO } from '../server/games/sbinno-kart-server.js';
import * as F from '../public/sbinno-kart/fisica.js';
import { NOMI_COMPUTER } from '../public/sbinno-kart/piste.js';
import kartodromo from '../public/sbinno-kart/pista-kartodromo.js';

assert.deepEqual(
  classifica([
    { id: 'a', name: 'A', tempo: null, strada: 900 },
    { id: 'b', name: 'B', tempo: 80000 },
    { id: 'c', name: 'C', tempo: 75000 },
    { id: 'd', name: 'D', tempo: null, strada: 1200 }
  ]).map(r => r.id),
  ['c', 'b', 'd', 'a']
);
assert.equal(leggiPosa([1, 2, 0, 80, 0, 0, 0, 0]), null, 'velocità impossibile');
assert.equal(leggiPosa([1, 2, 0, 20, 0, 0, 0]), null, 'numeri mancanti');
assert.equal(leggiPosa([1, 2, 0, 20, 0, 0, 0, 'x']), null, 'non numeri');
assert.ok(leggiPosa([1, 2, 0, 20, 0, 0, 0, 1]));

// finta Durable Object (come tests/binotto-rally-server.test.mjs)
class FakeSocket {
  readyState = 1;
  sent = [];
  att = null;
  send(d) {
    this.sent.push(JSON.parse(d));
  }
  serializeAttachment(a) {
    this.att = structuredClone(a);
  }
  deserializeAttachment() {
    return structuredClone(this.att);
  }
  close() {
    this.readyState = 3;
  }
  stato() {
    return this.sent.filter(m => m.type === 'state').at(-1)?.state;
  }
}
let clock = 5_000_000;
Date.now = () => clock;
const RealResponse = globalThis.Response;
globalThis.Response = class extends RealResponse {
  constructor(body, init = {}) {
    super(body, init.status === 101 ? { status: 200 } : init);
    if (init.status === 101) this.webSocket = init.webSocket;
  }
};
globalThis.WebSocketPair = class {
  constructor() {
    this[0] = {};
    this[1] = new FakeSocket();
  }
};
async function stanza() {
  const sockets = [],
    memoria = new Map(),
    lobby = [];
  const ctx = {
    acceptWebSocket: s => sockets.push(s),
    getWebSockets: () => sockets.filter(s => s.readyState === 1),
    blockConcurrencyWhile: fn => fn(),
    storage: {
      get: async k => structuredClone(memoria.get(k)),
      put: async (k, v) => void memoria.set(k, structuredClone(v)),
      deleteAll: async () => memoria.clear(),
      setAlarm: async () => {},
      deleteAlarm: async () => {}
    }
  };
  const env = {
    ROOMS: {
      idFromName: n => n,
      get: () => ({
        fetch: async (url, init) => (
          lobby.push({ url: String(url), body: JSON.parse(init.body) }),
          new RealResponse('{}')
        )
      })
    }
  };
  const room = new SbinnoKartRoom(ctx, env);
  const chiedi = (path, id, name, init = {}) =>
    room.fetch(
      new Request('https://internal/sbinno-kart' + path, {
        ...init,
        headers: {
          'X-Checkmate-User': JSON.stringify({ player: 'tg:' + id, id, name }),
          Upgrade: 'websocket'
        }
      })
    );
  const fatta = await chiedi('/init', 1, 'Anna', {
    method: 'POST',
    body: JSON.stringify({ room: 'r1', number: 4 })
  });
  const { summary } = await fatta.json();
  assert.equal(summary.game, 'sbinno-kart');
  assert.equal(summary.capacity, 8);
  const entra = async (id, name) => {
    const r = await chiedi('/ws?s=%23cf514d&t=%23e5be43', id, name);
    assert.ok(r.webSocket, name + ': ' + r.status);
    return sockets.at(-1);
  };
  const dice = (s, p) => room.message(s, JSON.stringify(p));
  const premi = () => lobby.filter(l => l.url.endsWith('/lobby/result'));
  return { room, entra, dice, premi, memoria, chiedi };
}

const pista = F.creaPista(kartodromo),
  velocita = F.tabellaVelocita(pista);
const posa = k => [k.x, k.z, k.h, k.vx, k.vz, k.r, k.sterzo, 0].map(n => Math.round(n * 1000) / 1000);

// 1. una gara vera: Anna (arbitro) guida sé stessa e il computer, Bea guida sé stessa
{
  const { entra, dice, premi, chiedi } = await stanza();
  const anna = await entra(1, 'Anna'),
    bea = await entra(2, 'Bea');
  await dice(bea, { type: 'via', pista: 'kartodromo', giri: 3, computer: true });
  assert.equal(anna.stato().fase, 'attesa', 'solo chi ha creato la gara dà il via');
  await dice(anna, { type: 'via', pista: 'kartodromo', giri: 3, computer: true, bravura: 0.86 });
  const s = anna.stato();
  assert.equal(s.fase, 'via');
  assert.equal(s.griglia.length, 8);
  assert.equal(s.griglia.filter(g => g.computer).length, 6);
  assert.ok(s.griglia.filter(g => g.computer).every(g => NOMI_COMPUTER.includes(g.name)));
  assert.equal(s.arbitro, 'tg:1');
  // chi arriva a gara partita guarda
  const carlo = await entra(3, 'Carlo');
  assert.equal(carlo.stato().piloti.find(p => p.id === 'tg:3').inGara, false);
  const kart = s.griglia.map((g, i) => ({
    id: g.id,
    computer: g.computer,
    k: F.inGriglia(pista, i),
    guida: F.pilota(pista, velocita, g.id === 'tg:1' ? 0.99 : g.id === 'tg:2' ? 0.96 : 0.86)
  }));
  clock += s.viaTra;
  await dice(anna, { type: 'ora', c: 7 });
  assert.deepEqual(anna.sent.at(-1), { type: 'ora', c: 7, v: 0 });
  const via = clock;
  // Bea prova a muovere un kart del computer
  let finita = 0;
  for (let i = 1; i < 120 * 200 && !finita; i++) {
    const kk = kart.map(q => q.k);
    const c = kart.map(q => q.guida(q.k, kk));
    kart.forEach((q, j) => F.passo(q.k, c[j], pista));
    for (let a = 0; a < kk.length; a++) for (let b = a + 1; b < kk.length; b++) F.contatto(kk[a], kk[b]);
    if (i % 10) continue;
    clock = via + Math.round(i * F.PASSO * 1000);
    const di = id => posa(kart.find(q => q.id === id).k);
    await dice(anna, {
      type: 'pose',
      t: clock - via,
      p: di('tg:1'),
      c: Object.fromEntries(kart.filter(q => q.computer).map(q => [q.id, posa(q.k)]))
    });
    await dice(bea, {
      type: 'pose',
      t: clock - via,
      p: di('tg:2'),
      c: { 'computer:1': [0, 0, 0, 0, 0, 0, 0, 0] }
    });
    if (anna.stato().fase === 'fine') finita = clock - via;
  }
  assert.ok(finita, 'la gara finisce');
  const fine = anna.stato();
  assert.equal(fine.classifica.length, 8);
  const persone = fine.classifica.filter(r => !r.computer);
  assert.ok(persone[0].tempo <= persone[1].tempo, 'classifica per tempo');
  assert.ok(
    persone.every(r => r.tempo > 110000 && r.tempo < 160000 && r.giri === 3),
    JSON.stringify(persone)
  );
  assert.ok(persone[0].meglio > 36000 && persone[0].meglio < 45000, 'giro migliore ' + persone[0].meglio);
  assert.deepEqual(fine.vincitori, [persone[0].id]);
  assert.equal(premi().length, 1);
  assert.deepEqual(premi()[0].body.winners, [{ id: persone[0].id, name: persone[0].name }]);
  const ricevute = bea.sent.filter(m => m.type === 'pose');
  assert.ok(Object.keys(ricevute.at(-1).k).length === 7, 'Bea vede Anna e i sei del computer');
  assert.ok(
    anna.sent.filter(m => m.type === 'pose').every(m => !m.k['computer:1']),
    'solo l’arbitro muove il computer'
  );
  assert.equal((await (await chiedi('/state', 9, 'Zoe')).json()).state.fase, 'fine');
  console.log(
    `gara online: ${(finita / 1000).toFixed(0)} s, ` +
      fine.classifica
        .map(r => r.name + ' ' + (r.tempo ? (r.tempo / 1000).toFixed(1) : r.giri + ' giri'))
        .join(', ')
  );
}

// 2. trucchi, urti, arbitro che esce, uno solo non prende premi
{
  const { room, entra, dice, premi } = await stanza();
  const anna = await entra(1, 'Anna'),
    bea = await entra(2, 'Bea');
  await dice(anna, { type: 'via', pista: 'kartodromo', giri: 3, computer: true });
  const g = () => room.room.gara;
  const ag = g()['tg:1'],
    via = room.room.viaAt;
  const in_ = (id, da = 0) => posa(F.inGriglia(pista, g()[id].posto - da));
  clock = via + 100;
  await dice(anna, { type: 'pose', t: 100, p: in_('tg:1') });
  await dice(bea, { type: 'pose', t: 100, p: in_('tg:2') });
  // salto di 300 metri in un decimo: non conta
  const q = pista.punti[300];
  clock += 100;
  const era = ag.strada;
  await dice(anna, { type: 'pose', t: 200, p: [q.x, q.z, 0, 0, 0, 0, 0, 0] });
  assert.equal(ag.strada, era, 'il salto non fa strada');
  // orologio sbagliato: pacchetto buttato
  clock += 100;
  const visti = bea.sent.length;
  await dice(anna, { type: 'pose', t: 9000, p: in_('tg:1') });
  assert.equal(bea.sent.length, visti, 'orologio lontano');
  // urto: arriva solo a chi l'ha preso, una volta, e non oltre il massimo
  g()['tg:2'].ultima = { ...ag.ultima, x: ag.ultima.x + 1.2 };
  await dice(anna, { type: 'urto', a: 'tg:2', x: 3, z: 0, r: 0.5 });
  await dice(anna, { type: 'urto', a: 'tg:2', x: 3, z: 0, r: 0.5 });
  await dice(anna, { type: 'urto', a: 'tg:2', x: 90, z: 0, r: 0 });
  assert.deepEqual(
    bea.sent.filter(m => m.type === 'urto'),
    [{ type: 'urto', da: 'tg:1', a: 'tg:2', x: 3, z: 0, r: 0.5 }]
  );
  g()['tg:2'].ultima.x += 50;
  clock += 500;
  await dice(anna, { type: 'urto', a: 'tg:2', x: 3, z: 0, r: 0 });
  assert.equal(bea.sent.filter(m => m.type === 'urto').length, 1, 'da lontano non ci si urta');
  // un urto a un kart del computer va all'arbitro
  g()['tg:2'].ultima = { ...ag.ultima };
  g()['computer:1'].ultima = { ...ag.ultima };
  await dice(bea, { type: 'urto', a: 'computer:1', x: 1, z: 1, r: 0 });
  assert.equal(anna.sent.filter(m => m.type === 'urto').length, 1);
  // Anna esce: l'arbitro diventa Bea, che finisce da sola e non prende premi
  anna.close();
  await room.close(anna);
  assert.equal(bea.stato().arbitro, 'tg:2');
  assert.equal(bea.stato().fase, 'corsa');
  const b = g()['tg:2'];
  Object.assign(b, {
    giri: 3,
    passaggio: 1000,
    strada: pista.n * 3 - 5,
    ultima: { t: 1000, i: pista.n - 5, ...pista.punti[pista.n - 5] }
  });
  clock = via + 90000;
  const a = pista.punti[3];
  await dice(bea, { type: 'pose', t: 90000, p: [a.x, a.z, 0, 0, 20, 0, 0, 0] });
  assert.equal(bea.stato().fase, 'fine', 'tutte le persone rimaste sono arrivate');
  assert.equal(premi().length, 0, 'da soli niente premio');
  assert.ok(DOPO_PRIMO > 0);
}
console.log('PASS Sbinno Kart online: gara in 8 con due persone, giri, premio, urti, arbitro, trucchi.');
