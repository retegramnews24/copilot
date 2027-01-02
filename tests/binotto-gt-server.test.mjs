// Binotto GT in più giocatori (server/games/binotto-gt-server.js, docs/binotto-gt.md «Tappa 2»): due piloti finti
// guidati dal pilota automatico fanno una gara a 3 giri; il server controlla i giri, fa la classifica e dà il premio.
// Poi i trucchi: giro troppo corto, salto in avanti, orologio sbagliato; e la sfida al miglior giro.
import assert from 'node:assert/strict';
import {
  BinottoGTRoom,
  ordineGriglia,
  classifica,
  leggiPosa,
  MIN_GIRO,
  DOPO_PRIMO,
  URTO_MAX
} from '../server/games/binotto-gt-server.js';
import {
  costruisciPista,
  fondo,
  postoGriglia,
  urtaBarriere,
  partenza,
  localizza
} from '../public/binotto-gt/pista.js';
import { nuovaAuto, passo, PASSO, pilota } from '../public/binotto-gt/guida.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

// 1. regole pure
assert.deepEqual(
  ordineGriglia([
    { id: 'a', migliore: 70000 },
    { id: 'b', migliore: null },
    { id: 'c', migliore: 90000 }
  ]),
  ['b', 'c', 'a'],
  'griglia: prima chi non ha tempi, poi dal più lento al più veloce'
);
assert.deepEqual(
  classifica('giri', [
    { id: 'a', giri: 2, arrivo: null, strada: 5000 },
    { id: 'b', giri: 3, arrivo: 230000 },
    { id: 'c', giri: 3, arrivo: 220000 }
  ]).map(r => r.id),
  ['c', 'b', 'a']
);
assert.deepEqual(
  classifica('tempo', [
    { id: 'a', giri: 4, migliore: null },
    { id: 'b', giri: 3, migliore: 71000 },
    { id: 'c', giri: 5, migliore: 70500 }
  ]).map(r => r.id),
  ['c', 'b', 'a']
);
assert.equal(leggiPosa({ x: 1, z: 2, h: 0, u: 140, st: 0, t: 0 }), null, 'velocità impossibile');
assert.equal(leggiPosa({ x: 1, z: 2, h: 0, u: 40, st: 0 }), null, 'senza orologio');

// 2. finta Durable Object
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
let clock = 5_000_000;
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
    body: JSON.stringify({ room: 'r1', number: 4 })
  })
);
const entra = async (id, name, colori = '') => {
  const r = await room.fetch(richiesta('/binotto-gt/ws' + colori, id, name));
  assert.ok(r.webSocket, 'collegamento di ' + name + ': ' + r.status + ' ' + (await r.clone().text()));
  return sockets.at(-1); // il lato del server: quello che riceve i messaggi
};
const anna = await entra(1, 'Anna', '?s=%23cf514d&t=%23e5be43');
let bruno = await entra(2, 'Bruno');
const manda = (s, p) => room.message(s, JSON.stringify(p));
assert.equal(bruno.stato().fase, 'attesa');
assert.deepEqual(bruno.stato().piloti.find(p => p.id === 'tg:1').colori, {
  scocca: '#cf514d',
  striscia: '#e5be43'
});

// 2b. livree: ognuno la sua, la stessa al massimo a due coi due numeri; chi arriva dopo ha la prima libera
{
  const sua = id => anna.stato().piloti.find(p => p.id === 'tg:' + id).livrea;
  assert.deepEqual([sua(1), sua(2)], ['menta', 'menta-47'], 'chi non la dice ha la menta, col numero libero');
  const ospiti = [];
  for (const [id, l] of [
    [11, ''], // app vecchia: menta già presa da due
    [12, 'seb'],
    [13, 'seb'],
    [14, 'seb'],
    [15, 'inventata']
  ])
    ospiti.push(await entra(id, 'Ospite ' + id, l && '?l=' + l));
  assert.deepEqual([11, 12, 13, 14, 15].map(sua), ['azzurra', 'seb', 'seb-6', 'azzurra-94', 'binottodames']);
  await manda(bruno, { type: 'livrea', id: 'seb' });
  assert.equal(sua(2), 'menta-47', 'il terzo non la prende');
  assert.equal(bruno.sent.at(-1).type, 'state', 'e glielo si dice');
  await manda(ospiti[1], { type: 'livrea', id: 'nera' });
  await manda(bruno, { type: 'livrea', id: 'seb' });
  assert.equal(sua(2), 'seb', 'liberata, si prende');
  await manda(bruno, { type: 'livrea', id: '__proto__' });
  assert.equal(sua(2), 'seb');
  for (const o of ospiti) {
    await room.close(o);
    o.close();
  }
}

// 2c. ognuno sceglie la sua auto, anche chi non ha creato la corsa; ogni Ferrari è di un pilota solo
{
  const di = id => anna.stato().piloti.find(p => p.id === 'tg:' + id),
    sua = id => [di(id).auto, di(id).livrea];
  assert.deepEqual(sua(2), ['gt', 'seb'], 'di base la GT');
  await manda(bruno, { type: 'auto', id: 'f499', livree: ['f499-83'] });
  assert.deepEqual(sua(2), ['f499', 'f499-83']);
  assert.deepEqual(sua(1), ['gt', 'menta'], 'agli altri non cambia niente');
  await manda(anna, { type: 'auto', id: 'f499', livree: ['f499-83'] });
  assert.deepEqual(sua(1), ['gt', 'menta'], 'la gialla è già di Bruno');
  assert.equal(anna.sent.at(-1).type, 'state', 'e glielo si dice');
  const x = await entra(16, 'Xeno', '?a=f499&l=menta,f499-83'),
    y = await entra(17, 'Ylenia', '?a=f499'),
    z = await entra(18, 'Zeno', '?a=f499&l=nera'),
    w = await entra(19, 'Walter', '?a=furgone');
  assert.deepEqual([16, 17, 18, 19].map(sua), [
    ['f499', 'f499-51'],
    ['f499', 'f499-50'],
    ['gt', 'nera'], // tre Ferrari, finite: entra con la GT
    ['furgone', null]
  ]);
  await manda(z, { type: 'auto', id: 'f499', livree: ['f499-51', 'f499-50'] });
  assert.equal(sua(18)[0], 'gt');
  await manda(x, { type: 'auto', id: 'utilitaria', livree: [] });
  await manda(z, { type: 'auto', id: 'f499', livree: ['f499-51', 'f499-50'] });
  assert.deepEqual(sua(18), ['f499', 'f499-51'], 'lasciata libera, si prende');
  // le Aston sono due: 007 e 009, una a testa
  await manda(w, { type: 'auto', id: 'valkyrie', livree: ['valkyrie-009'] });
  assert.deepEqual(sua(19), ['valkyrie', 'valkyrie-009']);
  // e le Toyota anche: la 7 e la 8
  await manda(w, { type: 'auto', id: 'toyota', livree: ['toyota-8'] });
  assert.deepEqual(sua(19), ['toyota', 'toyota-8']);
  await manda(w, { type: 'auto', id: 'genesis', livree: ['genesis-19'] });
  assert.deepEqual(sua(19), ['genesis', 'genesis-19']);
  await manda(w, { type: 'auto', id: 'furgone', livree: [] });
  await manda(w, { type: 'auto', id: 'astronave' });
  await manda(w, { type: 'auto', id: '__proto__', livree: 'x' });
  await manda(w, { type: 'livrea', id: 'nera' });
  assert.deepEqual(sua(19), ['furgone', null], 'auto inventate, o la livrea di un’altra auto: no');
  for (const o of [x, y, z, w]) {
    o.close();
    await room.close(o);
  }
  await manda(bruno, { type: 'auto', id: 'muscle', livree: [] });
  await manda(anna, { type: 'auto', id: 'berlina', livree: [] });
}

// 3. il «Via!» lo dà chi ha creato la corsa; Anna ha un giro migliore sul telefono, Bruno no → Bruno davanti
await manda(anna, { type: 'ciao', migliore: 72000 });
await manda(bruno, { type: 'via', modo: 'giri', giri: 3 });
assert.equal(anna.stato().fase, 'attesa', 'Bruno non può far partire');
await manda(anna, { type: 'via', modo: 'giri', giri: 3, minuti: 10 });
let s = anna.stato();
assert.deepEqual(
  bruno.stato().piloti.map(p => p.auto),
  ['berlina', 'muscle'],
  'si parte ognuno con la sua'
);
assert.equal(s.fase, 'via');
assert.equal(s.giri, 3);
assert.equal(s.piloti.find(p => p.id === 'tg:2').griglia, 0, 'Bruno senza tempi parte davanti');
assert.equal(s.piloti.find(p => p.id === 'tg:1').griglia, 1);
const viaAt = clock + s.viaTra;
await manda(bruno, { type: 'auto', id: 'gt', livree: ['nera'] });
assert.equal(bruno.stato().piloti.find(p => p.id === 'tg:2').auto, 'muscle', 'dopo il via non si cambia');

// 4. la gara: tutti e due guidati dal pilota automatico (Bruno più prudente), una posizione ogni 100 ms
const pista = costruisciPista();
const suolo = (x, z, i) => fondo(pista, x, z, i);
const piloti = [
  { s: anna, prudenza: 0.7, griglia: 1, seq: 0 },
  { s: bruno, prudenza: 0.6, griglia: 0, seq: 0 }
];
for (const p of piloti) {
  const g = postoGriglia(pista, p.griglia);
  p.auto = nuovaAuto(g.x, g.z, g.h, VEICOLI[s.piloti[p.griglia ? 0 : 1].auto]);
  p.auto.indice = g.indice;
}
clock = viaAt;
let passi = 0;
while (anna.stato().fase !== 'fine' && clock < viaAt + 8 * 60000) {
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
        v: a.v,
        w: a.r,
        st: 0,
        t: clock - viaAt
      });
    }
  if (sveglia !== null && clock >= sveglia) await room.alarm();
}
s = anna.stato();
assert.equal(s.fase, 'fine', 'gara finita');
const [primo, secondo] = s.classifica;
assert.equal(primo.id, 'tg:1', 'vince Anna, più veloce');
assert.equal(primo.giri, 3);
assert.ok(primo.arrivo > 3 * MIN_GIRO && primo.arrivo < 5 * 60000, 'tempo di gara ' + primo.arrivo);
assert.ok(
  secondo.arrivo === null || secondo.arrivo - primo.arrivo <= DOPO_PRIMO,
  'Bruno dentro i 30 secondi o fuori'
);
assert.ok(primo.migliore > 60000 && primo.migliore < 80000, 'giro migliore ' + primo.migliore);
const premio = lobby.filter(l => l.url.endsWith('/lobby/result'));
assert.equal(premio.length, 1, 'un premio');
assert.deepEqual(premio[0].body.winners, [{ id: 'tg:1', name: 'Anna' }]);
assert.equal(premio[0].body.game, 'binotto-gt');
// la posizione degli altri arriva a chi corre, col numero di giri contato dal server
assert.ok(bruno.sent.some(m => m.type === 'pose' && m.id === 'tg:1' && m.p[6] === 3));
assert.ok(
  bruno.sent.some(m => m.type === 'pose' && m.p.length === 11 && m.p[9] > 0),
  'con velocità di lato e orologio'
);

assert.deepEqual(
  s.classifica.map(r => r.auto),
  ['berlina', 'muscle'],
  'in classifica si vede con che auto'
);
await manda(bruno, { type: 'auto', id: 'gt', livree: ['seb'] }); // tra una gara e l'altra si cambia

// 5. trucchi in una corsa nuova: un salto dal via al traguardo e un orologio lontano da quello del server non contano
await manda(anna, { type: 'via', modo: 'giri', giri: 3 });
s = anna.stato();
const via2 = clock + s.viaTra;
clock = via2 + 1000;
const P = pista.punti,
  n = P.length;
let seq = 1e6; // più alto di quelli della gara, se no il server li scarta come vecchi
const posa = (i, t) => ({ type: 'pose', seq: ++seq, x: P[i].x, z: P[i].z, h: 0, u: 50, st: 0, t });
await manda(anna, posa(n - 20, 1000));
clock += 200;
await manda(anna, posa(Math.round(n / 3) + 5, 1200)); // salto di 750 m in 0,2 s
clock += 200;
await manda(anna, posa(Math.round((2 * n) / 3) + 5, 1400));
clock += 200;
await manda(anna, posa(5, 1600)); // «traguardo»
assert.equal(anna.stato().piloti.find(p => p.id === 'tg:1').giri, 0, 'il salto non fa un giro');
clock += 200;
await manda(anna, posa(10, 60000)); // orologio avanti di un minuto
assert.equal(anna.stato().piloti.find(p => p.id === 'tg:1').giri, 0);

// 5b. urti: la spinta arriva solo a chi l'ha presa; troppo forte, a sé stessi, da lontano o a raffica no
const urti = sk => sk.sent.filter(m => m.type === 'urto');
const vicine = async (da, db) => {
  clock += 200;
  await manda(anna, { ...posa(da, clock - via2), h: 0 });
  await manda(bruno, { ...posa(db, clock - via2), h: 0 });
};
await vicine(10, 11);
await manda(anna, { type: 'urto', a: 'tg:2', x: 2, z: -1.234, r: 0.5 });
assert.deepEqual(urti(bruno), [{ type: 'urto', da: 'tg:1', x: 2, z: -1.23, r: 0.5 }]);
assert.equal(urti(anna).length, 0, 'a chi lo racconta non torna');
await manda(anna, { type: 'urto', a: 'tg:2', x: 2, z: 0, r: 0 });
assert.equal(urti(bruno).length, 1, 'a raffica no');
clock += 200;
await manda(anna, { type: 'urto', a: 'tg:2', x: URTO_MAX + 1, z: 0, r: 0 });
await manda(anna, { type: 'urto', a: 'tg:2', x: 1, z: 0 });
await manda(anna, { type: 'urto', a: 'tg:1', x: 1, z: 0, r: 0 });
await manda(anna, { type: 'urto', a: 'tg:99', x: 1, z: 0, r: 0 });
await vicine(10, 60);
await manda(anna, { type: 'urto', a: 'tg:2', x: 1, z: 0, r: 0 });
assert.equal(urti(bruno).length, 1, 'spinte sbagliate o da lontano no');
// orologio della corsa
await manda(bruno, { type: 'ora', c: 123 });
assert.deepEqual(bruno.sent.at(-1), { type: 'ora', c: 123, v: clock - via2 });

// chi cade in gara ritrova la sua auto e la sua livrea, anche se intanto altri due la vogliono
{
  const sua = (s, id) => s.stato().piloti.find(p => p.id === 'tg:' + id)?.livrea;
  bruno.close();
  await room.close(bruno);
  const x = await entra(21, 'Xeno', '?l=seb'),
    y = await entra(22, 'Ylenia', '?l=seb');
  assert.deepEqual([sua(y, 21), sua(y, 22)], ['seb-6', 'menta']);
  bruno = await entra(2, 'Bruno', '?a=furgone&l=gialla,f499-50');
  assert.equal(sua(bruno, 2), 'seb');
  assert.equal(bruno.stato().piloti.find(p => p.id === 'tg:2').auto, 'gt');
  for (const o of [x, y]) {
    o.close();
    await room.close(o);
  }
}

// 6. chi entra a gara partita guarda (gara a giri); nel miglior giro entra subito in pista
const carla = await entra(3, 'Carla');
assert.equal(carla.stato().piloti.find(p => p.id === 'tg:3').inGara, false, 'Carla guarda');
for (const sk of [anna, bruno]) sk.close();
await room.close(anna);
await room.close(bruno);
clock += 1000;
await room.alarm();
assert.equal(carla.stato().fase, 'fine', 'senza piloti la gara finisce');
await manda(carla, { type: 'via', modo: 'tempo', minuti: 5 });
s = carla.stato();
assert.equal(s.fase, 'via', "Carla fa partire: chi ha creato la corsa non c'è più");
assert.equal(s.modo, 'tempo');
clock += s.viaTra + 2000;
const dario = await entra(4, 'Dario', '?a=furgone');
assert.equal(dario.stato().piloti.find(p => p.id === 'tg:4').auto, 'furgone', 'con la sua auto');
assert.equal(
  dario.stato().piloti.find(p => p.id === 'tg:4').inGara,
  true,
  'miglior giro: Dario entra subito'
);
assert.equal(dario.stato().piloti.find(p => p.id === 'tg:4').griglia, null, 'dai box');
assert.ok(partenza(pista).x < 0);

// 7. pagine aperte da prima (non dicono l'auto): la sceglie ancora chi crea, per loro soltanto
{
  for (const sk of [carla, dario]) {
    sk.close();
    await room.close(sk);
  }
  clock += 1000;
  await room.alarm();
  const p = [];
  for (const [id, q] of [
    [31, ''],
    [32, ''],
    [33, '?a=muscle']
  ])
    p.push(await entra(id, 'Pilota ' + id, q));
  await manda(p[0], { type: 'via', modo: 'giri', giri: 3, auto: 'furgone' });
  s = p[2].stato();
  assert.equal(s.fase, 'via');
  assert.deepEqual([s.auto, ...s.piloti.map(x => x.auto)], ['furgone', 'furgone', 'furgone', 'muscle']);
}
console.log(
  'PASS Binotto GT, server della corsa: griglia, giri controllati, classifica, premio, trucchi, ognuno la sua auto, livree e urti.'
);
