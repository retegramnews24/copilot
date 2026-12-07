// Blackjack della sala giochi (docs/blackjack.md): regole (public/blackjack-rules.js) e server
// (server/club/club-blackjack.js): posti, fiches comprate e rese, puntata, da soli «dai», in compagnia il conto alla
// rovescia, turni (carta, stai, raddoppia, tempo scaduto), il banco, le vincite nella pila, chi si alza a mano in corso,
// e tante mosse a caso senza che il tavolo si blocchi o perda fiches.
import assert from 'node:assert/strict';
import {
  handValue,
  isBlackjack,
  settle,
  dealerPlay,
  newShoe,
  needsShuffle,
  COUNTDOWN,
  TURN,
  DEAL_STEP,
  END_TIME,
  SEATS,
  CHIPS
} from '../public/blackjack-rules.js';
import { blackjackMessage, readBlackjack, BLACKJACK_KEY } from '../server/club/club-blackjack.js';
import { readWallet } from '../server/club/club-wallet.js';

// carte: valore = c % 13 (0 asso, 9 il 10, 12 il re); il seme non conta
const A = 0,
  K = 12,
  Q = 11,
  n = v => v - 1; // n(5) = il 5
// ---------- regole ----------
assert.deepEqual(handValue([A, K]), { total: 21, soft: true });
assert.deepEqual(handValue([A, A, n(9)]), { total: 21, soft: true });
assert.deepEqual(handValue([A, n(6), K]), { total: 17, soft: false });
assert.deepEqual(handValue([K, Q, n(2)]), { total: 22, soft: false });
assert.ok(isBlackjack([A, Q]) && !isBlackjack([n(7), n(7), n(7)]));
// il banco prende fino a 16 e sta su tutti i 17 (anche il 17 con l'asso)
const deck = cards => () => cards.shift();
assert.deepEqual(dealerPlay([n(6)], deck([A, K])), [n(6), A]);
assert.deepEqual(dealerPlay([K], deck([n(6), n(5)])), [K, n(6), n(5)]);
// pagamenti: blackjack 3 a 2 per difetto, vinta 1 a 1, pari, persa; contro il blackjack del banco si perde
assert.deepEqual(settle([A, K], 10, [K, n(7)]), { esito: 'blackjack', back: 25 });
assert.deepEqual(settle([A, K], 5, [K, n(7)]), { esito: 'blackjack', back: 12 });
assert.deepEqual(settle([K, n(9)], 10, [K, n(7)]), { esito: 'vinta', back: 20 });
assert.deepEqual(settle([K, n(7)], 10, [K, n(7)]), { esito: 'pari', back: 10 });
assert.deepEqual(settle([K, n(6)], 10, [K, n(7)]), { esito: 'persa', back: 0 });
assert.deepEqual(settle([K, n(6)], 10, [K, n(6), K]), { esito: 'vinta', back: 20 });
assert.deepEqual(settle([K, n(6), K], 10, [K, n(6), K]), { esito: 'sballata', back: 0 });
assert.deepEqual(settle([K, n(5), n(6)], 20, [A, K]), { esito: 'persa', back: 0 });
assert.deepEqual(settle([A, K], 10, [A, K]), { esito: 'pari', back: 10 });
// mazzo: 6 mazzi, ogni carta 6 volte
const shoe = newShoe(k => Math.floor(Math.random() * k));
assert.equal(shoe.length, 312);
for (let c = 0; c < 52; c++) assert.equal(shoe.filter(x => x === c).length, 6);
assert.ok(!needsShuffle(shoe) && needsShuffle(shoe.slice(0, 77)));

// ---------- server ----------
const store = new Map();
const sockets = [];
const ctx = {
  // copie, come lo spazio vero: lo stato letto prima di una mossa non cambia con la mossa
  storage: {
    get: async k => structuredClone(store.get(k)),
    put: async (k, v) => store.set(k, structuredClone(v))
  },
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
const msg = (s, b, t = clock) =>
  sockets.forEach(x => (x.a.seen = t)) ||
  blackjackMessage(
    ctx,
    s.a,
    { type: 'blackjack', ...b },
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
  return s.got.some(m => m.type === 'blackjack-no');
};
// le prossime carte del mazzo (si pescano dalla fine)
const stack = async cards => {
  const s = await readBlackjack(ctx);
  s.shoe = [...Array(200).fill(n(2)), ...[...cards].reverse()];
  store.set(BLACKJACK_KEY, s);
};
const pile = async id => (await readBlackjack(ctx)).fiches[id] ?? 0;
const wallet = s => readWallet(ctx, s.a);

assert.ok(await refused(anna, { action: 'compra', btn: 10 }));
await msg(anna, { action: 'siedi', seat: 2 });
assert.ok(await refused(bruno, { action: 'siedi', seat: 2 }));
assert.ok(await refused(anna, { action: 'punta', amount: 5 })); // niente fiches
const btn0 = (await wallet(anna)).btn;
await msg(anna, { action: 'compra', btn: 10 });
assert.equal(await pile('41'), 50);
assert.equal((await wallet(anna)).btn, btn0 - 10);
assert.ok(await refused(anna, { action: 'punta', amount: 3 })); // fiche che non esiste
await msg(anna, { action: 'punta', amount: 10 });
await msg(anna, { action: 'punta', amount: 5 });
let st = await readBlackjack(ctx);
assert.equal(st.bets['41'], 15);
assert.equal(st.fiches['41'], 35);
assert.equal(st.endsAt, null); // da sola niente conto alla rovescia
await msg(anna, { action: 'togli' });
assert.equal(await pile('41'), 50);
await msg(anna, { action: 'punta', amount: 10 });

// da sola: «dai» → Anna 10 + 6, banco 9; carta: 5 → 21, sta da sola; il banco 9 + 8 = 17
await stack([K, n(9), n(6), n(5), n(8)]);
await msg(anna, { action: 'dai' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'gioco');
assert.deepEqual(st.hands[2].cards, [K, n(6)]);
assert.deepEqual(st.dealer, [n(9)]);
assert.equal(st.turn, 2);
// prima che le carte siano arrivate sul tavolo non si gioca
clock += 500;
await msg(anna, { action: 'carta' });
assert.equal((await readBlackjack(ctx)).hands[2].cards.length, 2);
clock += 3 * DEAL_STEP;
await msg(anna, { action: 'carta' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'fine');
assert.deepEqual(st.dealer, [n(9), n(8)]);
assert.equal(st.hands[2].esito, 'vinta');
assert.equal(await pile('41'), 60); // 40 + 20
assert.equal(st.prima['41'], 40); // la pila da far vedere finché il banco non ha finito
// finito il tempo dei risultati si punta di nuovo
clock = st.finishAt + END_TIME + 1;
await msg(anna, { action: 'stato' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'puntate');
assert.deepEqual(st.hands, {});

// raddoppio: 6 + 5 = 11, raddoppia, prende un re → 21; il banco 10 + 7 = 17
await msg(anna, { action: 'punta', amount: 10 });
await stack([n(6), K, n(5), K, n(7)]);
await msg(anna, { action: 'dai' });
clock += 4 * DEAL_STEP;
await msg(anna, { action: 'raddoppia' });
st = await readBlackjack(ctx);
assert.equal(st.hands[2].bet, 20);
assert.equal(st.hands[2].cards.length, 3);
assert.equal(st.hands[2].esito, 'vinta');
assert.equal(await pile('41'), 60 - 20 + 40);
clock = st.finishAt + END_TIME + 1;

// in due: Bruno si siede al 4 (prima base: gioca per primo), compra e punta → parte il conto alla rovescia
await msg(bruno, { action: 'siedi', seat: 4 });
await msg(bruno, { action: 'compra', btn: 5 });
await msg(bruno, { action: 'punta', amount: 25 });
st = await readBlackjack(ctx);
assert.equal(st.endsAt, clock + COUNTDOWN);
assert.ok(await refused(bruno, { action: 'punta', amount: 1 })); // non ne ha più (25 fiches)
await msg(anna, { action: 'punta', amount: 5 });
// «dai» in due non vale: si aspetta il tempo
await msg(anna, { action: 'dai' });
assert.equal((await readBlackjack(ctx)).fase, 'puntate');
// Bruno 10 + 10, Anna 10 + 9, banco asso, poi 10 → blackjack del banco: perdono tutti
await stack([K, K, A, Q, n(9), K]);
clock += COUNTDOWN;
await msg(bruno, { action: 'tempo' });
st = await readBlackjack(ctx);
assert.deepEqual(st.order, [4, 2]);
assert.equal(st.turn, 4);
// Anna non può giocare al posto di Bruno
clock += 5 * DEAL_STEP;
await msg(anna, { action: 'stai' });
assert.equal((await readBlackjack(ctx)).turn, 4);
await msg(bruno, { action: 'stai' });
assert.equal((await readBlackjack(ctx)).turn, 2);
// tempo scaduto per Anna: sta
clock += TURN + 1;
await msg(bruno, { action: 'tempo' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'fine');
assert.deepEqual(st.dealer, [A, K]);
assert.equal(st.hands[4].esito, 'persa');
assert.equal(st.hands[2].esito, 'persa');
assert.equal(await pile('42'), 0);
clock = st.finishAt + END_TIME + 1;

// Bruno si alza: pila vuota, niente cambio; Anna si alza con 75 fiches = 15 BTN
await msg(bruno, { action: 'alzati' });
const before = (await wallet(anna)).btn;
anna.got = [];
await msg(anna, { action: 'alzati' });
assert.equal((await wallet(anna)).btn, before + 15);
assert.ok(anna.got.some(m => m.type === 'blackjack-no' && m.why === 'cambio' && m.btn === 15));
assert.equal((await readBlackjack(ctx)).seats.filter(Boolean).length, 0);

// chi si alza a mano in corso: la mano sta e la vincita arriva in BTN e gettoni
await msg(anna, { action: 'siedi', seat: 0 });
await msg(anna, { action: 'compra', btn: 1 }); // 5 fiches
await msg(anna, { action: 'punta', amount: 5 });
await msg(bruno, { action: 'siedi', seat: 1 });
await msg(bruno, { action: 'compra', btn: 1 });
await msg(bruno, { action: 'punta', amount: 1 });
// Bruno (posto 1, gioca per primo) 10 + 9, Anna 10 + 10, banco 6 poi 10 e 10 → sballa
await stack([K, K, n(6), n(9), K, K, K]);
clock += COUNTDOWN;
await msg(anna, { action: 'tempo' });
clock += 5 * DEAL_STEP;
const w0 = await wallet(anna);
await msg(anna, { action: 'alzati' }); // le sue 0 fiches della pila: niente; la mano resta
await msg(bruno, { action: 'stai' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'fine');
assert.equal(st.hands[0].esito, 'vinta');
const w1 = await wallet(anna);
assert.equal(w1.btn * 5 + w1.gettoni, w0.btn * 5 + w0.gettoni + 10); // 10 fiches = 2 BTN
assert.equal(await pile('42'), 4 + 2);
clock = st.finishAt + END_TIME + 1;
await msg(bruno, { action: 'alzati' });

// ---------- tante mosse a caso: il tavolo non si blocca e le fiches non spariscono ----------
const people = [anna, bruno, sock(43, 'Carla')];
let seed = 7;
const rnd = k => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % k;
};
const value = async () => {
  // valore in fiches di tutto: portafogli (1 BTN = 5) + pile + puntate + mani sul tavolo
  let v = 0;
  for (const p of people) {
    const w = await wallet(p);
    v += w.btn * 5 + w.gettoni;
  }
  const s = await readBlackjack(ctx);
  for (const f of Object.values(s.fiches)) v += f;
  for (const b of Object.values(s.bets)) v += b;
  if (s.fase === 'gioco') for (const h of Object.values(s.hands)) v += h.bet;
  return v;
};
let rounds = 0,
  last = await value();
const ACTS = [
  'siedi',
  'alzati',
  'compra',
  'punta',
  'togli',
  'dai',
  'carta',
  'stai',
  'raddoppia',
  'tempo',
  'stato'
];
for (let i = 0; i < 20000; i++) {
  const p = people[rnd(3)];
  const act = ACTS[rnd(ACTS.length)];
  const before = await readBlackjack(ctx);
  clock += rnd(4) === 0 ? 8000 : rnd(1500);
  await msg(p, {
    action: act,
    seat: rnd(SEATS),
    btn: [1, 5, 10, 20][rnd(4)],
    amount: CHIPS[rnd(4)]
  });
  const s = await readBlackjack(ctx);
  if (s.round !== before.round) rounds++;
  // nessuno seduto due volte, pile e puntate intere e non negative
  const ids = s.seats.filter(Boolean).map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of Object.values(s.fiches)) assert.ok(Number.isInteger(f) && f >= 0);
  for (const b of Object.values(s.bets)) assert.ok(Number.isInteger(b) && b > 0);
  if (s.fase !== 'puntate') assert.equal(Object.keys(s.bets).length, 0);
  if (s.fase === 'gioco') assert.ok(s.turn != null && !s.hands[s.turn].done);
  // il valore cambia solo quando il banco paga o incassa (fine della mano)
  const v = await value();
  // (anche subito alle carte date, se hanno tutti blackjack)
  if (!(before.fase !== 'fine' && s.fase === 'fine')) assert.equal(v, last, 'mossa ' + i + ' ' + act);
  last = v;
}
assert.ok(rounds > 100, 'mani giocate: ' + rounds);
console.log('blackjack: ok,', rounds, 'mani a caso');
