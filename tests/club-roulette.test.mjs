// Roulette della sala giochi (docs/roulette.md): regole (public/roulette-rules.js), tabellone (roulette-tavolo.js),
// fisica del giro (roulette-fisica.js) e server (server/club/club-roulette.js): posti, fiches pagate e rese, da soli
// «lancia», in compagnia il conto alla rovescia, vincite nel vassoio «roulette».
import assert from 'node:assert/strict';
import {
  WHEEL,
  RED,
  betNumbers,
  payOf,
  settle,
  betTotal,
  CHIPS,
  MAX_BET,
  COUNTDOWN,
  SPIN_TIME
} from '../public/roulette-rules.js';
import { betAt, betSpot, zones } from '../public/roulette-tavolo.js';
import { simula, giro, STEP } from '../public/roulette-fisica.js';
import { rouletteMessage, readRoulette } from '../server/club/club-roulette.js';
import { useWallet, readWallet } from '../server/club/club-wallet.js';

// ---------- regole ----------
assert.equal(WHEEL.length, 37);
assert.deepEqual(
  [...WHEEL].sort((a, b) => a - b),
  Array.from({ length: 37 }, (_, i) => i)
);
assert.equal(RED.size, 18);
const pays = {
  n17: 35,
  'c17-20': 17,
  'c0-2': 17,
  t4: 11,
  't0-1': 11,
  q8: 8,
  q0: 8,
  s4: 5,
  d2: 2,
  k3: 2,
  rosso: 1,
  pari: 1,
  manque: 1
};
for (const [k, p] of Object.entries(pays)) assert.equal(payOf(k), p, k);
for (const bad of ['n37', 'c3-4', 'c1-5', 't2', 'q3', 'q33', 's2', 's34', 'x', 'constructor'])
  assert.equal(betNumbers(bad), null, bad);
// ogni puntata restituisce 36/37 (97,3%)
for (const k of Object.keys(pays)) {
  let back = 0;
  for (let n = 0; n <= 36; n++) back += settle({ [k]: 1 }, n);
  assert.equal(back, 36, k);
}
assert.equal(settle({ n17: 2, rosso: 5 }, 17), 2 * 36 + 0);
assert.equal(settle({ n17: 2, nero: 5 }, 17), 2 * 36 + 10);
assert.equal(betTotal({ a: 1, b: 5 }), 6);

// ---------- tabellone ----------
// (griglia: x da -0,21 con colonne da 14 cm, fila dell'1 da y 0,3 in giù, file da 8,5 cm)
assert.equal(betAt(0, 0.257), 'n2');
assert.equal(betAt(-0.07, 0.215), 'q1');
assert.equal(betAt(-0.21, 0.257), 't1');
assert.equal(betAt(-0.21, 0.215), 's1');
assert.equal(betAt(-0.07, 0.3), 't0-1');
assert.equal(betAt(0, 0.34), 'n0');
assert.equal(betAt(-0.3, 0.1), 'passe');
assert.equal(betAt(0.3, -0.6), 'rosso');
assert.equal(betAt(0.4, 1.0), null);
for (const z of zones()) {
  assert.ok(betNumbers(z.key), z.key);
  assert.ok(betSpot(z.key), z.key);
}
for (const k of Object.keys(pays)) assert.ok(betSpot(k), 'dove si mette ' + k);

// ---------- fisica: il giro finisce sempre sul numero voluto, la pallina resta dentro la ruota ----------
for (let seed = 1; seed <= 25; seed++) {
  const k = (seed * 7) % 37;
  const g = giro(seed, k);
  const last = g.frames.at(-1);
  const phi = (((last.th - last.rot) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  assert.equal(Math.round(phi / STEP) % 37, k, 'seme ' + seed);
  assert.ok(g.durata > 7 && g.durata < 16, 'durata ' + g.durata);
  for (const f of g.frames)
    assert.ok(f.r > 0.15 && f.r < 0.29 && f.z > 0 && f.z < 0.2 && Number.isFinite(f.th));
}
// senza forzare, le caselle escono più o meno tutte
const seen = new Set();
for (let seed = 1; seed <= 300; seed++) seen.add(simula(seed).casella);
assert.ok(seen.size > 30, 'caselle diverse: ' + seen.size);

// ---------- server ----------
const store = new Map();
const sockets = [];
const ctx = {
  storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) },
  getWebSockets: () => sockets
};
const sock = (id, name) => {
  const a = { user: { id, name }, inClub: true, seen: Date.now() };
  const s = { a, got: [], deserializeAttachment: () => a, send: m => s.got.push(JSON.parse(m)) };
  sockets.push(s);
  return s;
};
const anna = sock(41, 'Anna'),
  bruno = sock(42, 'Bruno');
let clock = Date.now();
// tutti collegati e vivi (l'orologio della prova va avanti a salti)
const msg = (s, b, t = clock) =>
  sockets.forEach(x => (x.a.seen = t)) ||
  rouletteMessage(
    ctx,
    s.a,
    { type: 'roulette', ...b },
    {
      send: m => s.got.push(m),
      sendTo: (id, m) => sockets.filter(x => String(x.a.user.id) === id).forEach(x => x.got.push(m)),
      all: m => sockets.forEach(x => x.got.push(m))
    },
    t
  );
const refused = async (s, b, t) => {
  s.got = [];
  await msg(s, b, t);
  return s.got.some(m => m.type === 'roulette-no');
};
const wallet = s => readWallet(ctx, s.a);
// la pila di fiches di una persona (nel server per persona; ai telefoni arriva per posto)
const pile = async id => (await readRoulette(ctx)).fiches[id] ?? 0;
// senza posto non si compra e non si punta
assert.ok(await refused(anna, { action: 'compra', btn: 10 }));
assert.ok(await refused(anna, { action: 'punta', key: 'n17', amount: 5 }));
// Anna si siede al posto 2
await msg(anna, { action: 'siedi', seat: 2 });
let st = await readRoulette(ctx);
assert.equal(st.seats[2].id, '41');
// Bruno non può prendere lo stesso posto
assert.ok(await refused(bruno, { action: 'siedi', seat: 2 }));
// senza fiches non si punta; si comprano con i BTN: 10 BTN → 50 fiches, solo 1 · 5 · 10 · 20
assert.ok(await refused(anna, { action: 'punta', key: 'rosso', amount: 1 }));
const btn0 = (await wallet(anna)).btn;
assert.ok(await refused(anna, { action: 'compra', btn: 3 }));
await msg(anna, { action: 'compra', btn: 10 });
assert.equal(await pile('41'), 50);
assert.equal((await wallet(anna)).btn, btn0 - 10);
// anche con tutti i gettoni del saldo: 1 BTN al cambio → 5 gettoni → 5 fiches
await useWallet(ctx, anna.a, { type: 'wallet-change', btn: 1, ref: 1 });
await useWallet(ctx, anna.a, { type: 'wallet-take', m: 'coin', ref: 2 });
await msg(anna, { action: 'compra', gettoni: true });
assert.equal(await pile('41'), 55);
assert.equal((await wallet(anna)).gettoni, 0);
assert.ok(await refused(anna, { action: 'compra', gettoni: true })); // niente gettoni
// punta da sola: le fiches escono dalla pila
await msg(anna, { action: 'punta', key: 'rosso', amount: 10 });
await msg(anna, { action: 'punta', key: 'n17', amount: 5 });
st = await readRoulette(ctx);
assert.deepEqual(st.bets['41'], { rosso: 10, n17: 5 });
assert.equal(st.fiches['41'], 40);
assert.equal(st.endsAt, null); // da sola niente conto alla rovescia
// fiche sbagliata, puntata che non esiste, più fiches di quelle che ha
assert.ok(await refused(anna, { action: 'punta', key: 'n17', amount: 3 }));
assert.ok(await refused(anna, { action: 'punta', key: 'n99', amount: 1 }));
assert.ok(MAX_BET === 100 && CHIPS.includes(25));
// togli: le 15 fiches tornano nella pila
await msg(anna, { action: 'togli' });
assert.equal(await pile('41'), 55);
// di nuovo e lancia: il giro parte subito, la vincita va nella pila; «prima» è la pila senza vincite
await msg(anna, { action: 'punta', key: 'rosso', amount: 10 });
await msg(anna, { action: 'punta', key: 'n17', amount: 5 });
await msg(anna, { action: 'lancia' });
st = await readRoulette(ctx);
assert.equal(st.fase, 'gira');
assert.ok(Number.isInteger(st.result) && st.result >= 0 && st.result <= 36);
assert.ok(Number.isInteger(st.seed));
const won = settle({ rosso: 10, n17: 5 }, st.result);
assert.equal(st.fiches['41'], 40 + won);
const pub = anna.got.filter(m => m.type === 'roulette').at(-1);
assert.equal(pub.prima[2], 40);
assert.equal(pub.fiches[2], 40 + won);
// durante il giro non si punta; finito il giro, si ricomincia
assert.ok(await refused(anna, { action: 'punta', key: 'nero', amount: 1 }));
clock += SPIN_TIME + 10;
// in compagnia: Bruno si siede e compra, alla prima fiche parte il conto alla rovescia; «lancia» non basta
await msg(bruno, { action: 'siedi', seat: 4 });
await msg(bruno, { action: 'compra', btn: 5 });
await msg(bruno, { action: 'punta', key: 'd2', amount: 5 });
st = await readRoulette(ctx);
assert.equal(st.fase, 'puntate');
assert.equal(st.endsAt, clock + COUNTDOWN);
await msg(anna, { action: 'lancia' });
assert.equal((await readRoulette(ctx)).fase, 'puntate');
await msg(bruno, { action: 'tempo' }, clock + COUNTDOWN + 1);
assert.equal((await readRoulette(ctx)).fase, 'gira');
// chi se ne va prima del giro: le fiches del giro tornano nella pila e la pila torna BTN, il resto in gettoni
clock += COUNTDOWN + SPIN_TIME + 100;
if ((await pile('42')) < 7) await msg(bruno, { action: 'compra', btn: 1 }, clock);
await msg(bruno, { action: 'punta', key: 'pari', amount: 1 }, clock);
const hisPile = (await pile('42')) + 1;
const bw = await wallet(bruno);
bruno.a.closed = true;
await msg(anna, { action: 'stato' }, clock + 1);
st = await readRoulette(ctx);
assert.equal(st.seats[4], null);
assert.equal(st.fiches['42'], undefined);
bruno.a.closed = false;
const bw2 = await wallet(bruno);
assert.equal(bw2.btn, bw.btn + Math.floor(hisPile / 5));
assert.equal(bw2.gettoni, bw.gettoni + (hisPile % 5));
// Anna punta da sola, poi Bruno si siede: il conto alla rovescia parte lo stesso
clock += 1000;
await msg(anna, { action: 'punta', key: 'nero', amount: 1 }, clock);
assert.equal((await readRoulette(ctx)).endsAt, null);
await msg(bruno, { action: 'siedi', seat: 4 }, clock + 1);
assert.equal((await readRoulette(ctx)).endsAt, clock + 1 + COUNTDOWN);
// tolte tutte le fiches il tempo si spegne: la fiche dopo non fa girare subito
await msg(anna, { action: 'togli' }, clock + 2);
assert.equal((await readRoulette(ctx)).endsAt, null);
await msg(anna, { action: 'punta', key: 'nero', amount: 1 }, clock + COUNTDOWN + 5);
await msg(bruno, { action: 'tempo' }, clock + COUNTDOWN + 6);
assert.equal((await readRoulette(ctx)).fase, 'puntate');
// Anna si alza: 7 fiches → 1 BTN e 2 gettoni (qui con la sua pila vera), e un messaggio col cambio
await msg(anna, { action: 'togli' }, clock + COUNTDOWN + 7);
const ap = await pile('41');
const aw = await wallet(anna);
anna.got = [];
await msg(anna, { action: 'alzati' }, clock + COUNTDOWN + 8);
const aw2 = await wallet(anna);
assert.equal(aw2.btn - aw.btn, Math.floor(ap / 5));
assert.equal(aw2.gettoni - aw.gettoni, ap % 5);
const cambio = anna.got.find(m => m.why === 'cambio');
assert.deepEqual([cambio.fiches, cambio.btn, cambio.gettoni], [ap, Math.floor(ap / 5), ap % 5]);
console.log('roulette: ok');