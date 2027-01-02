// Binotto GT, campionato (server/games/binotto-gt-server.js; docs/binotto-gt.md, «Piste, gara singola e campionato»):
// due piloti automatici corrono 3 gare a 3 giri in ordine di calendario da Monaco (Monaco, Autodromo Binotto, Spa);
// il server cambia pista da solo dopo la pausa, dà i punti F1 e i 5 gettoni solo a chi vince il campionato.
import assert from 'node:assert/strict';
import { BinottoGTRoom, classificaCampionato, PAUSA_CAMPIONATO } from '../server/games/binotto-gt-server.js';
import { fondo, postoGriglia, urtaBarriere, localizza } from '../public/binotto-gt/pista.js';
import {
  pistaDa,
  calendario,
  giriSu,
  giroMinimo,
  NURBURGRING,
  PISTE
} from '../public/binotto-gt/circuiti.js';
import { nuovaAuto, passo, PASSO, pilota } from '../public/binotto-gt/guida.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

assert.deepEqual(
  calendario('misano', 3),
  ['misano', 'magnycours', PISTE[0].id],
  'calendario: si ricomincia da capo'
);
assert.equal(calendario('spa', 14).length, 14);
// le tre configurazioni del Nürburgring: quelle scelte ci sono sempre, senza scelta c'è solo il GP
assert.deepEqual(calendario('monaco', 3, ['nordschleife']), ['monaco', 'lemans', 'nordschleife']);
assert.deepEqual(calendario('monza', 3, NURBURGRING), NURBURGRING);
assert.deepEqual(calendario('nordschleife', 3), ['nordschleife', 'interlagos', 'redbullring']);
assert.deepEqual(calendario('hockenheim', 3), ['hockenheim', 'nurburgring', 'interlagos']);
assert.deepEqual(calendario('hockenheim', 3, ['nurburgring-intero']), [
  'hockenheim',
  'nurburgring-intero',
  'interlagos'
]);
assert.equal(calendario('spa', PISTE.length, NURBURGRING).length, 25);
assert.deepEqual(calendario('monaco', 3, 'boh'), ['monaco', 'lemans', 'lusail']);
assert.deepEqual(
  [3, 5, 10].map(g => giriSu('nordschleife', g)),
  [1, 2, 3]
);
assert.equal(giriSu('spa', 5), 5);
assert.equal(giroMinimo('autodromo'), 45000);
for (const chi of ['f499', 'valkyrie', 'toyota', 'genesis'])
  assert.ok(giroMinimo('spa', chi) < giroMinimo('spa', 'gt'), 'le hypercar vanno più forte');
assert.equal(giroMinimo('spa', 'inventata'), giroMinimo('spa'));
assert.ok(giroMinimo('spa') > 100000 && giroMinimo('spa') < 130000);
assert.deepEqual(
  classificaCampionato({
    punti: { a: { name: 'A', punti: 43 }, b: { name: 'B', punti: 50, vittorie: 1 } }
  }).map(r => r.id),
  ['b', 'a']
);

class FakeSocket {
  constructor() {
    this.readyState = 1;
    this.sent = [];
    this.att = null;
  }
  send(d) {
    this.sent.push(JSON.parse(d));
  }
  serializeAttachment(a) {
    this.att = structuredClone(a);
  }
  deserializeAttachment() {
    return this.att;
  }
  close() {
    this.readyState = 3;
  }
  stato() {
    return this.sent.filter(m => m.type === 'state').at(-1)?.state;
  }
}
let clock = 9_000_000;
Date.now = () => clock;
const sockets = [];
const memoria = new Map();
let sveglia = null;
const ctx = {
  acceptWebSocket: s => sockets.push(s),
  getWebSockets: () => sockets.filter(s => s.readyState === 1),
  blockConcurrencyWhile: fn => fn(),
  storage: {
    get: async k => structuredClone(memoria.get(k)),
    put: async (k, v) => void memoria.set(k, structuredClone(v)),
    delete: async k => memoria.delete(k),
    deleteAll: async () => memoria.clear(),
    setAlarm: async t => void (sveglia = t),
    deleteAlarm: async () => void (sveglia = null)
  }
};
globalThis.WebSocketPair = class {
  constructor() {
    this[0] = {};
    this[1] = new FakeSocket();
  }
};
const RealResponse = globalThis.Response;
globalThis.Response = class extends RealResponse {
  constructor(body, init = {}) {
    super(body, init.status === 101 ? { status: 200 } : init);
    if (init.status === 101) this.webSocket = init.webSocket;
  }
};
const lobby = [];
const env = {
  ROOMS: {
    idFromName: n => n,
    get: () => ({
      fetch: async (url, init) => {
        lobby.push({ url: String(url), body: JSON.parse(init.body) });
        return new RealResponse('{}');
      }
    })
  }
};
const room = new BinottoGTRoom(ctx, env);
const utente = (id, name) => JSON.stringify({ player: 'tg:' + id, id, name });
const richiesta = (path, id, name, init = {}) =>
  new Request('https://internal' + path, {
    ...init,
    headers: { 'X-Checkmate-User': utente(id, name), Upgrade: 'websocket', ...(init.headers || {}) }
  });
await room.fetch(
  richiesta('/binotto-gt/init', 1, 'Anna', {
    method: 'POST',
    body: JSON.stringify({ room: 'c1', number: 7 })
  })
);
const entra = async (id, name) => {
  const r = await room.fetch(richiesta('/binotto-gt/ws', id, name));
  assert.ok(r.webSocket);
  return sockets.at(-1);
};
const anna = await entra(1, 'Anna');
const bruno = await entra(2, 'Bruno');
const manda = (s, p) => room.message(s, JSON.stringify(p));

await manda(anna, { type: 'auto', id: 'berlina', livree: [] });
await manda(bruno, { type: 'auto', id: 'utilitaria', livree: [] });
await manda(anna, { type: 'via', tipo: 'campionato', gare: 3, giri: 3, pista: 'monaco' });
let s = anna.stato();
assert.equal(s.tipo, 'campionato');
assert.equal(s.pista, 'monaco');
assert.deepEqual(s.campionato.piste, ['monaco', 'lemans', 'lusail']);

// una gara del campionato: Anna più veloce, Bruno più prudente
async function gara(atteso) {
  s = anna.stato();
  assert.equal(s.fase, 'via');
  assert.equal(s.pista, atteso, 'pista della gara');
  assert.deepEqual(
    s.piloti.map(p => p.auto),
    ['berlina', 'utilitaria'],
    'ognuno la sua per tutto il campionato'
  );
  const pista = pistaDa(s.pista),
    suolo = (x, z, i) => fondo(pista, x, z, i);
  const viaAt = clock + s.viaTra;
  const piloti = [
    { s: anna, id: 'tg:1', prudenza: 0.72, seq: 0 },
    { s: bruno, id: 'tg:2', prudenza: 0.6, seq: 0 }
  ];
  for (const p of piloti) {
    const g = postoGriglia(pista, s.piloti.find(x => x.id === p.id).griglia);
    p.auto = nuovaAuto(g.x, g.z, g.h, VEICOLI[s.piloti.find(x => x.id === p.id).auto]);
    p.auto.indice = g.indice;
    p.seq = 1e6 * (s.corsa || 1);
  }
  clock = viaAt;
  let passi = 0;
  while (anna.stato().fase !== 'fine' && clock < viaAt + 20 * 60000) {
    for (const p of piloti) {
      passo(
        p.auto,
        { ...pilota(pista, p.auto, localizza, p.prudenza), aiuti: { abs: true, trazione: true } },
        suolo
      );
      urtaBarriere(pista, p.auto);
    }
    passi++;
    clock = viaAt + Math.round(passi * PASSO * 1000);
    if (passi % 24 === 0)
      for (const p of piloti) {
        const a = p.auto;
        await manda(p.s, {
          type: 'pose',
          seq: ++p.seq,
          x: a.x,
          z: a.z,
          h: a.h,
          u: a.u,
          st: 0,
          t: clock - viaAt
        });
      }
    if (sveglia !== null && clock >= sveglia) await room.alarm();
  }
  return anna.stato();
}

s = await gara('monaco');
assert.equal(s.fase, 'fine');
assert.equal(s.classifica[0].id, 'tg:1', 'Anna vince a Monaco');
assert.deepEqual(
  s.campionato.classifica.map(r => [r.id, r.punti]),
  [
    ['tg:1', 25],
    ['tg:2', 18]
  ]
);
assert.equal(
  lobby.filter(l => l.url.endsWith('/lobby/result')).length,
  0,
  'nessun premio per la singola gara'
);
assert.ok(s.campionato.prossimaTra > 0 && s.campionato.prossimaTra <= PAUSA_CAMPIONATO);
// la pausa: poi la gara dopo parte da sola
clock += PAUSA_CAMPIONATO + 10;
await room.alarm();
s = await gara('lemans');
clock += PAUSA_CAMPIONATO + 10;
await room.alarm();
s = await gara('lusail');
assert.equal(s.campionato.finito, true);
assert.equal(s.campionato.classifica[0].id, 'tg:1');
assert.equal(s.campionato.classifica[0].punti, 75, 'tre vittorie');
const premi = lobby.filter(l => l.url.endsWith('/lobby/result'));
assert.equal(premi.length, 1, 'un premio solo, a fine campionato');
assert.deepEqual(premi[0].body.winners, [{ id: 'tg:1', name: 'Anna' }]);
// finito il campionato non parte niente da solo
clock += PAUSA_CAMPIONATO + 10;
await room.alarm();
assert.equal(anna.stato().fase, 'fine');
// campionato con la Nordschleife: lì un giro al posto di tre, poi si torna a tre
await manda(anna, {
  type: 'via',
  tipo: 'campionato',
  gare: 3,
  giri: 3,
  pista: 'nordschleife',
  nurburgring: ['nordschleife']
});
s = anna.stato();
assert.deepEqual(s.campionato.piste, ['nordschleife', 'interlagos', 'redbullring']);
assert.deepEqual([s.pista, s.giri], ['nordschleife', 1]);
const dopo = structuredClone(memoria.get('binotto-gt'));
dopo.campionato.gara = 1;
await room.avviaGara(dopo, clock);
assert.deepEqual([anna.stato().pista, anna.stato().giri], ['interlagos', 3]);
console.log(
  'PASS Binotto GT, campionato: 3 gare su 3 piste, punti F1, premio solo a chi vince il campionato.'
);
