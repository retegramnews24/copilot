// Binotto Rally in più giocatori (server/games/binotto-rally-server.js, docs/binotto-rally.md): piloti finti che
// «guidano» mandando le pose lungo la strada della prova. Prova singola: via, arrivo, classifica, premio a chi vince,
// chi arriva dopo il primo entro un minuto, chi non arriva. Poi i trucchi: salto senza rimessa, orologio sbagliato,
// tempo sotto il minimo; la rimessa in strada con la penalità; chi entra a prova partita guarda. Infine un campionato
// di 3 prove con i totali e il premio solo a chi vince il campionato.
import assert from 'node:assert/strict';
import {
  BinottoRallyRoom,
  classifica,
  classificaCampionato,
  calendarioRally,
  leggiPosa,
  DOPO_PRIMO,
  MALUS,
  PAUSA_CAMPIONATO
} from '../server/games/binotto-rally-server.js';
import { costruisciStrada, tempoMinimo, PENALITA } from '../public/binotto-rally/prove.js';

// 1. regole pure
assert.deepEqual(calendarioRally('lago-scuro', 3), ['lago-scuro', 'passo-bianco', 'valle-sassi']);
assert.deepEqual(calendarioRally('valle-sassi', 3), ['valle-sassi', 'bosco-pini', 'colle-rosso'], 'a giro');
assert.equal(calendarioRally('bosco-pini', 5).length, 5);
assert.deepEqual(
  classifica([
    { id: 'a', name: 'A', tempo: null, strada: 900 },
    { id: 'b', name: 'B', tempo: 80000, strada: 1400 },
    { id: 'c', name: 'C', tempo: 75000, strada: 1400 },
    { id: 'd', name: 'D', tempo: null, strada: 1200 }
  ]).map(r => r.id),
  ['c', 'b', 'd', 'a'],
  'arrivati per tempo, poi gli altri per strada fatta'
);
assert.deepEqual(
  classificaCampionato({
    piloti: { a: 'A', b: 'B' },
    contate: [
      { malus: 100000, tempi: { a: 70000 } },
      { malus: 110000, tempi: { a: 80000, b: 70000 } }
    ]
  }).map(r => [r.id, r.totale, r.prove]),
  [
    ['a', 150000, 2],
    ['b', 170000, 1]
  ]
);
assert.equal(leggiPosa({ x: 1, z: 2, h: 0, u: 140, st: 0, t: 0 }), null, 'velocità impossibile');
assert.equal(leggiPosa({ x: 1, z: 2, h: 0, u: 40, st: 0 }), null, 'senza orologio');
assert.equal(leggiPosa({ x: 5000, z: 2, h: 0, u: 40, st: 0, t: 0 }), null, 'fuori dai limiti');
assert.equal(leggiPosa({ x: 1, z: 2, h: 0, u: 40, st: 0, t: 0, r: 1 }).r, 1);

// 2. finta Durable Object (come tests/binotto-gt-server.test.mjs)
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
const premi = () => lobby.filter(l => l.url.endsWith('/lobby/result'));
const room = new BinottoRallyRoom(ctx, env);
const utente = (id, name) => JSON.stringify({ player: 'tg:' + id, id, name });
const richiesta = (path, id, name, init = {}) =>
  new Request('https://internal' + path, {
    ...init,
    headers: { 'X-Checkmate-User': utente(id, name), Upgrade: 'websocket', ...(init.headers || {}) }
  });
const creata = await room.fetch(
  richiesta('/binotto-rally/init', 1, 'Anna', {
    method: 'POST',
    body: JSON.stringify({ room: 'r1', number: 4 })
  })
);
const { summary } = await creata.json();
assert.equal(summary.game, 'binotto-rally');
assert.equal(summary.courseName, 'Bosco dei Pini');
assert.equal(summary.capacity, 8);
const entra = async (id, name, colori = '') => {
  const r = await room.fetch(richiesta('/binotto-rally/ws' + colori, id, name));
  assert.ok(r.webSocket, 'collegamento di ' + name + ': ' + r.status + ' ' + (await r.clone().text()));
  return sockets.at(-1); // il lato del server: quello che riceve i messaggi
};
const anna = await entra(1, 'Anna', '?s=%23cf514d&t=%23e5be43');
const bruno = await entra(2, 'Bruno');
const carla = await entra(3, 'Carla');
const manda = (s, p) => room.message(s, JSON.stringify(p));
const pilota = (st, id) => st.piloti.find(p => p.id === id);
assert.equal(bruno.stato().fase, 'attesa');
assert.deepEqual(pilota(bruno.stato(), 'tg:1').colori, { scocca: '#cf514d', striscia: '#e5be43' });

// un punto della strada a s metri dal primo campione
const punto = (S, s) => {
  const P = S.punti,
    i = Math.max(0, Math.min(P.length - 2, Math.floor(s / S.passo))),
    f = Math.max(0, Math.min(1, (s - P[i].s) / (P[i + 1].s - P[i].s)));
  return {
    x: P[i].x + (P[i + 1].x - P[i].x) * f,
    z: P[i].z + (P[i + 1].z - P[i].z) * f,
    h: Math.atan2(P[i].tx, P[i].tz)
  };
};

// una prova: tutti partono dal via insieme; ogni 100 ms ognuno avanza alla sua velocità e manda la posa. «prima» può
// cambiare la posa di un passo (salti, rimesse, orologio sbagliato). Si ferma alla fine della prova.
let seq = 0;
async function corri(conducenti) {
  const st = anna.stato();
  assert.equal(st.fase, 'via');
  const S = costruisciStrada(st.prova);
  const viaAt = clock + st.viaTra;
  clock = viaAt;
  for (const c of conducenti) {
    c.pos = S.via;
    c.fatto = {};
  }
  while (anna.stato().fase !== 'fine' && clock < viaAt + 9 * 60000) {
    clock += 100;
    for (const c of conducenti) {
      if (c.pos > S.arrivo + 30) continue; // arrivato: si ferma dopo la linea
      c.pos += c.v * 0.1;
      const extra = c.prima?.(c, S) || {};
      const q = punto(S, c.pos);
      await manda(c.s, {
        type: 'pose',
        ...(c.seq ? { seq: ++seq } : {}),
        x: q.x,
        z: q.z,
        h: q.h,
        u: c.v,
        st: 0,
        fr: 0,
        t: clock - viaAt + (extra.dt || 0),
        r: extra.r || 0
      });
    }
    if (sveglia !== null && clock >= sveglia) await room.alarm();
  }
  return { S, viaAt, st: anna.stato() };
}

// 3. il «Via!» lo dà chi ha creato la stanza
await manda(bruno, { type: 'via', tipo: 'singola', prova: 'colle-rosso' });
assert.equal(anna.stato().fase, 'attesa', 'Bruno non può far partire');
await manda(anna, { type: 'via', tipo: 'singola', prova: 'bosco-pini' });
let s = anna.stato();
assert.equal(s.fase, 'via');
assert.equal(s.tipo, 'singola');
assert.equal(s.prova, 'bosco-pini');
assert.ok(s.viaTra === 7000, 'semaforo: 7 secondi');
assert.ok(s.piloti.every(p => p.inGara));

// 4. prova singola: Anna veloce, Bruno arriva dentro il minuto dopo di lei, Carla va piano e non arriva
const L = costruisciStrada('bosco-pini').arrivo - costruisciStrada('bosco-pini').via;
const tA = L / 32;
let r = await corri([
  { s: anna, v: 32, seq: true },
  { s: bruno, v: L / (tA + 25) },
  { s: carla, v: 5 }
]);
s = r.st;
assert.equal(s.fase, 'fine', 'prova finita');
const [primo, secondo, terzo] = s.classifica;
assert.equal(primo.id, 'tg:1', 'vince Anna');
assert.ok(
  Math.abs(primo.tempo - tA * 1000) < 300,
  'tempo di Anna ' + primo.tempo + ' invece di ' + tA * 1000
);
assert.ok(primo.tempo >= tempoMinimo('bosco-pini'));
assert.equal(secondo.id, 'tg:2');
assert.ok(
  secondo.tempo - primo.tempo > 20000 && secondo.tempo - primo.tempo <= DOPO_PRIMO,
  'Bruno dentro il minuto'
);
assert.equal(terzo.id, 'tg:3');
assert.equal(terzo.tempo, null, 'Carla non arriva');
assert.ok(terzo.strada > 100 && terzo.strada < L, 'strada di Carla ' + terzo.strada);
assert.ok(clock - r.viaAt - primo.tempo >= DOPO_PRIMO - 200, 'la prova chiude un minuto dopo il primo');
assert.deepEqual(s.vincitori, ['tg:1']);
assert.equal(premi().length, 1, 'un premio');
assert.deepEqual(premi()[0].body.winners, [{ id: 'tg:1', name: 'Anna' }]);
assert.equal(premi()[0].body.game, 'binotto-rally');
assert.equal(premi()[0].body.key, 'r1:binotto-rally:1');
// la posizione degli altri arriva a chi corre: [x, z, h, u, sterzo, freno]
assert.ok(bruno.sent.some(m => m.type === 'pose' && m.id === 'tg:1' && m.p.length === 6));
assert.ok(!anna.sent.some(m => m.type === 'pose' && m.id === 'tg:1'), 'la propria posa non torna indietro');

// 5. trucchi e rimessa: Anna salta avanti senza rimessa (annullata), Carla ha l'orologio sbagliato e poi va troppo
// forte (sotto il tempo minimo: annullata), Bruno si fa rimettere in strada 100 m indietro (10 secondi in più)
await manda(anna, { type: 'via', tipo: 'singola', prova: 'colle-rosso' });
assert.equal(anna.stato().prova, 'colle-rosso');
// chi entra a prova partita guarda
const elena = await entra(5, 'Elena');
assert.equal(pilota(elena.stato(), 'tg:5').inGara, false, 'Elena guarda');
const L2 = costruisciStrada('colle-rosso').arrivo - costruisciStrada('colle-rosso').via;
r = await corri([
  {
    s: anna,
    v: 30,
    prima: (c, S) => {
      if (!c.fatto.salto && c.pos > S.via + 200) ((c.fatto.salto = true), (c.pos += 400));
    }
  },
  {
    s: bruno,
    v: 25,
    prima: (c, S) => {
      if (!c.fatto.rimessa && c.pos > S.via + 300) {
        c.fatto.rimessa = true;
        c.pos -= 100;
        return { r: 1 };
      }
    }
  },
  {
    s: carla,
    v: 55,
    prima: c => {
      if (c.fatto.orologio) return;
      c.fatto.orologio = true;
      return { dt: 60000 };
    }
  }
]);
s = r.st;
assert.equal(s.fase, 'fine');
const riga = id => s.classifica.find(x => x.id === id);
assert.equal(riga('tg:1').tempo, null, 'il salto annulla la prova di Anna');
assert.ok(pilota(s, 'tg:1').finito);
assert.equal(riga('tg:3').tempo, null, 'Carla sotto il tempo minimo: annullata');
assert.ok(
  pilota(s, 'tg:3').finito,
  "l'orologio sbagliato è stato scartato: Carla ha corso e passato l'arrivo"
);
assert.equal(riga('tg:2').penalita, PENALITA);
const atteso = ((L2 + 100) / 25) * 1000 + PENALITA * 1000;
assert.ok(
  Math.abs(riga('tg:2').tempo - atteso) < 400,
  'tempo di Bruno ' + riga('tg:2').tempo + ' invece di ' + atteso
);
assert.equal(s.classifica[0].id, 'tg:2');
assert.ok(!s.classifica.some(x => x.id === 'tg:5'), 'Elena ha guardato');
assert.ok(clock - r.viaAt < atteso - PENALITA * 1000 + 500, 'tutti finiti: la prova chiude subito');
assert.deepEqual(s.vincitori, [], 'un solo arrivato: niente premio');
assert.equal(premi().length, 1);

// 6. campionato di 3 prove dal Lago Scuro: Elena ora corre; nella prima prova Bruno non guida (prende l'ultimo tempo
// più 30 secondi), Carla ed Elena non guidano mai
await manda(anna, { type: 'via', tipo: 'campionato', prova: 'lago-scuro', prove: 3 });
s = anna.stato();
assert.equal(s.tipo, 'campionato');
assert.deepEqual(s.campionato.prove, ['lago-scuro', 'passo-bianco', 'valle-sassi']);
assert.equal(s.campionato.n, 0);
assert.equal(s.prova, 'lago-scuro');
assert.ok(pilota(s, 'tg:5').inGara, 'Elena corre la prova dopo');
const tempi = [];
for (let n = 0; n < 3; n++) {
  if (n > 0) {
    assert.equal(anna.stato().campionato.prossimaTra, PAUSA_CAMPIONATO);
    clock = sveglia;
    await room.alarm();
    s = anna.stato();
    assert.equal(s.fase, 'via', 'la prova dopo parte da sola');
    assert.equal(s.campionato.n, n);
    assert.equal(s.prova, s.campionato.prove[n]);
  }
  r = await corri(
    n === 0
      ? [{ s: anna, v: 30 }]
      : [
          { s: anna, v: 30 },
          { s: bruno, v: 27 }
        ]
  );
  s = r.st;
  assert.equal(s.fase, 'fine');
  tempi.push(Object.fromEntries(s.classifica.map(x => [x.id, x.tempo])));
  if (n < 2) {
    assert.deepEqual(s.vincitori, [], 'nessun premio per la singola prova');
    assert.equal(premi().length, 1);
  }
}
const c = s.campionato;
assert.ok(c.finito);
const a = tempi.reduce((t, p) => t + p['tg:1'], 0);
const b = tempi[0]['tg:1'] + MALUS + tempi[1]['tg:2'] + tempi[2]['tg:2'];
const malus = tempi.reduce((t, p) => t + Math.max(p['tg:1'], p['tg:2'] ?? 0) + MALUS, 0);
assert.deepEqual(
  c.classifica.map(x => [x.id, x.totale, x.prove]),
  [
    ['tg:1', a, 3],
    ['tg:2', b, 2],
    ['tg:3', malus, 0],
    ['tg:5', malus, 0]
  ].sort((x, y) => x[1] - y[1] || y[2] - x[2] || (x[0] === 'tg:3' ? -1 : 1)),
  'totali del campionato'
);
assert.equal(c.classifica[0].id, 'tg:1');
assert.equal(premi().length, 2, 'premio a chi vince il campionato');
assert.deepEqual(premi()[1].body.winners, [{ id: 'tg:1', name: 'Anna' }]);
assert.equal(premi()[1].body.key, 'r1:binotto-rally:' + s.corsa + ':campionato');
assert.ok(room.summary(room.room).courseName.startsWith('Campionato · 3 prove'));

// 7. sala vuota: si chiude dopo un minuto
for (const sk of [anna, bruno, carla, elena]) sk.close();
for (const sk of [anna, bruno, carla, elena]) await room.close(sk);
clock = sveglia;
await room.alarm();
assert.equal(memoria.size, 0, 'sala chiusa');
assert.ok(lobby.some(l => l.url.endsWith('/lobby/remove')));
console.log(
  'PASS Binotto Rally, server della corsa: via, arrivi, classifica, premi, trucchi, rimessa e campionato.'
);
