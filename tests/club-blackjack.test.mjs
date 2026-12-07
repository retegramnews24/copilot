// Blackjack della sala giochi (docs/blackjack.md): regole (public/blackjack-rules.js) e server
// (server/club/club-blackjack.js): posti, fiches comprate e rese, puntata, da soli «dai», in compagnia il conto alla
// rovescia, turni (carta, stai, raddoppia, tempo scaduto), divisione (anche degli assi, fino a 4 mani), resa,
// assicurazione e «pari soldi», il banco, le vincite nella pila, chi si alza a mano in corso, e tante mosse a caso senza
// che il tavolo si blocchi o perda fiches.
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
  CHIPS,
  MAX_HANDS,
  canHit,
  canDouble,
  canSplit,
  canSurrender,
  canInsure,
  insuranceCost,
  insuranceBack,
  waitsEvenMoney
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
// dopo una divisione 21 non è blackjack; la resa rende metà (per difetto); contro il blackjack del banco si perde anche
// la mano divisa (regola europea); l'assicurazione torna 3 volte solo col blackjack del banco
assert.deepEqual(settle([A, K], 10, [K, n(7)], { split: true }), { esito: 'vinta', back: 20 });
assert.deepEqual(settle([A, K], 10, [A, K], { split: true }), { esito: 'persa', back: 0 });
assert.deepEqual(settle([K, n(6)], 5, [K, n(7)], { resa: true }), { esito: 'resa', back: 2 });
assert.equal(insuranceBack(5, [A, K]), 15);
assert.equal(insuranceBack(5, [A, n(9), K]), 0);
// le mosse
const one = cards => ({ h: { mani: [{ cards, bet: 10 }], ins: 0 }, m: { cards, bet: 10 } });
const fix = o => ((o.h.mani[0] = o.m), o);
const kq = fix(one([K, Q]));
assert.ok(canSplit(kq.h, kq.m) && canDouble(kq.m) && canSurrender(kq.h, kq.m));
const k9 = fix(one([K, n(9)]));
assert.ok(!canSplit(k9.h, k9.m));
const bj = fix(one([A, K]));
assert.ok(!canHit(bj.m) && !canDouble(bj.m) && !canSurrender(bj.h, bj.m));
assert.ok(canInsure(bj.h, bj.m, [A]) && waitsEvenMoney(bj.m, [A]) && !canInsure(bj.h, bj.m, [K]));
assert.equal(insuranceCost(1), 0);
assert.ok(!canInsure({ mani: [{ cards: [K, Q], bet: 1 }], ins: 0 }, { cards: [K, Q], bet: 1 }, [A]));
const four = { mani: [{}, {}, {}, { cards: [n(8), n(8)], bet: 10 }], ins: 0 };
assert.ok(!canSplit(four, four.mani[3]) && MAX_HANDS === 4);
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
assert.deepEqual(st.hands[2].mani[0].cards, [K, n(6)]);
assert.deepEqual(st.dealer, [n(9)]);
assert.equal(st.turn, 2);
// prima che le carte siano arrivate sul tavolo non si gioca
clock += 500;
await msg(anna, { action: 'carta' });
assert.equal((await readBlackjack(ctx)).hands[2].mani[0].cards.length, 2);
clock += 3 * DEAL_STEP;
await msg(anna, { action: 'carta' });
st = await readBlackjack(ctx);
assert.equal(st.fase, 'fine');
assert.deepEqual(st.dealer, [n(9), n(8)]);
assert.equal(st.hands[2].mani[0].esito, 'vinta');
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
assert.equal(st.hands[2].mani[0].bet, 20);
assert.equal(st.hands[2].mani[0].cards.length, 3);
assert.equal(st.hands[2].mani[0].esito, 'vinta');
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
assert.equal(st.hands[4].mani[0].esito, 'persa');
assert.equal(st.hands[2].mani[0].esito, 'persa');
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
assert.equal(st.hands[0].mani[0].esito, 'vinta');
const w1 = await wallet(anna);
assert.equal(w1.btn * 5 + w1.gettoni, w0.btn * 5 + w0.gettoni + 10); // 10 fiches = 2 BTN
assert.equal(await pile('42'), 4 + 2);
clock = st.finishAt + END_TIME + 1;
await msg(bruno, { action: 'alzati' });

// ---------- divisione, resa, assicurazione (Anna da sola al posto 2, 10 fiches a mano) ----------
await msg(anna, { action: 'siedi', seat: 2 });
await msg(anna, { action: 'compra', btn: 20 }); // 100 fiches
const play = async cards => {
  await msg(anna, { action: 'punta', amount: 10 });
  await stack(cards);
  await msg(anna, { action: 'dai' });
  clock += 4 * DEAL_STEP;
};
const done = async () => {
  const s = await readBlackjack(ctx);
  assert.equal(s.fase, 'fine');
  clock = s.finishAt + END_TIME + 1;
  return s;
};
let p0 = await pile('41');
// 8 e 8 contro il 9: divide; la prima prende un 3 (11) e raddoppia (re → 21), la seconda prende un re (18) e sta;
// il banco 9 + 8 = 17. Dopo la divisione niente resa né assicurazione.
await play([n(8), n(9), n(8), n(3), K, K, n(8)]);
assert.ok(await refused(anna, { action: 'assicura' })); // il banco non mostra un asso
await msg(anna, { action: 'dividi' });
st = await readBlackjack(ctx);
assert.deepEqual(
  st.hands[2].mani.map(m => m.cards),
  [[n(8), n(3)], [n(8)]]
);
assert.equal(await pile('41'), p0 - 20);
assert.ok(await refused(anna, { action: 'resa' }));
await msg(anna, { action: 'raddoppia' });
st = await readBlackjack(ctx);
assert.equal(st.hands[2].cur, 1);
assert.deepEqual(st.hands[2].mani[1].cards, [n(8), K]); // la seconda carta arriva quando tocca a lei
await msg(anna, { action: 'stai' });
st = await done();
assert.deepEqual(st.dealer, [n(9), n(8)]);
assert.deepEqual(
  st.hands[2].mani.map(m => [m.bet, m.esito, m.back]),
  [
    [20, 'vinta', 40],
    [10, 'vinta', 20]
  ]
);
assert.equal(await pile('41'), p0 + 30);
// due assi: una carta ciascuno e stanno; asso e re dopo la divisione è 21, non blackjack (paga 1 a 1)
p0 = await pile('41');
await play([A, n(6), A, K, n(9), K, n(2)]);
await msg(anna, { action: 'dividi' });
st = await done();
assert.deepEqual(
  st.hands[2].mani.map(m => [m.cards, m.esito, m.back]),
  [
    [[A, K], 'vinta', 20],
    [[A, n(9)], 'vinta', 20]
  ]
);
assert.equal(await pile('41'), p0 + 20);
// al massimo 4 mani: 8 su 8 su 8 su 8; la prima (16) perde col 17, le altre prendono un re (18) e vincono
p0 = await pile('41');
await play([n(8), n(7), n(8), n(8), n(8), n(8), K, K, K, K]);
for (let i = 0; i < 3; i++) await msg(anna, { action: 'dividi' });
st = await readBlackjack(ctx);
assert.equal(st.hands[2].mani.length, 4);
assert.ok(await refused(anna, { action: 'dividi' }));
for (let i = 0; i < 4; i++) await msg(anna, { action: 'stai' });
st = await done();
assert.deepEqual(
  st.hands[2].mani.map(m => m.esito),
  ['persa', 'vinta', 'vinta', 'vinta']
);
assert.equal(await pile('41'), p0 - 40 + 60);
// resa: 16 contro il 10, torna metà; il banco prende solo la seconda carta
p0 = await pile('41');
await play([K, K, n(6), n(7)]);
await msg(anna, { action: 'resa' });
st = await done();
assert.deepEqual(st.dealer, [K, n(7)]);
assert.deepEqual([st.hands[2].mani[0].esito, st.hands[2].mani[0].back], ['resa', 5]);
assert.equal(await pile('41'), p0 - 5);
// assicurazione contro l'asso: il banco fa blackjack, la mano è persa ma l'assicurazione torna 3 volte
p0 = await pile('41');
await play([K, A, n(9), K]);
await msg(anna, { action: 'assicura' });
assert.equal(await pile('41'), p0 - 15);
assert.ok(await refused(anna, { action: 'assicura' })); // una volta sola
await msg(anna, { action: 'stai' });
st = await done();
assert.deepEqual([st.hands[2].ins, st.hands[2].insBack, st.hands[2].back], [5, 15, 15]);
assert.equal(await pile('41'), p0);
// assicurazione persa: il banco fa 18, la mano 19 vince
p0 = await pile('41');
await play([K, A, n(9), n(7)]);
await msg(anna, { action: 'assicura' });
await msg(anna, { action: 'stai' });
st = await done();
assert.deepEqual([st.hands[2].mani[0].esito, st.hands[2].insBack], ['vinta', 0]);
assert.equal(await pile('41'), p0 + 5);
// pari soldi: blackjack contro l'asso, la mano aspetta la scelta; col blackjack del banco torna 10 + 15
p0 = await pile('41');
await play([A, A, K, Q]);
st = await readBlackjack(ctx);
assert.equal(st.turn, 2);
assert.ok(await refused(anna, { action: 'carta' }));
await msg(anna, { action: 'assicura' });
st = await done();
assert.deepEqual([st.hands[2].mani[0].esito, st.hands[2].back], ['pari', 25]);
assert.equal(await pile('41'), p0 + 10);
// blackjack contro un 10: sta da solo, niente turno
await play([A, K, K, n(7)]);
st = await done();
assert.equal(st.hands[2].mani[0].esito, 'blackjack');
await msg(anna, { action: 'alzati' });
// un mazzo vero mescolato per le mosse a caso (quello delle prove è pieno di 2)
st = await readBlackjack(ctx);
st.shoe = null;
store.set(BLACKJACK_KEY, st);

// ---------- tante mosse a caso: il tavolo non si blocca e le fiches non spariscono ----------
const people = [anna, bruno, sock(43, 'Carla')];
let seed = 7;
const rnd = k => {
  // xorshift: con il vecchio generatore lineare due numeri di fila erano legati (una mossa toccava sempre alla stessa
  // persona)
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) % k;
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
  if (s.fase === 'gioco')
    for (const h of Object.values(s.hands)) v += h.ins + h.mani.reduce((t, m) => t + m.bet, 0);
  return v;
};
const seen = { dividi: 0, assicura: 0, resa: 0 }; // le mosse nuove sono capitate davvero
let cardSeed = 2463534242;
let rounds = 0,
  last = await value();
// puntare e far passare il tempo più spesso, se no si resta quasi sempre alle puntate
const ACTS = [
  'siedi',
  'alzati',
  'compra',
  'punta',
  'punta',
  'punta',
  'togli',
  'dai',
  'dai',
  'carta',
  'stai',
  'raddoppia',
  'dividi',
  'resa',
  'assicura',
  'assicura',
  'assicura',
  'tempo',
  'tempo',
  'tempo',
  'stato'
];
for (let i = 0; i < 20000; i++) {
  const p = people[rnd(3)];
  const act = ACTS[rnd(ACTS.length)];
  const before = await readBlackjack(ctx);
  // il mazzo lo fa la prova (sempre uguale), così la prova va sempre allo stesso modo
  if (!before.shoe || before.shoe.length < 100) {
    before.shoe = Array.from({ length: 200 }, () => {
      // un altro generatore (xorshift): quello delle mosse darebbe carte legate alle mosse
      cardSeed ^= cardSeed << 13;
      cardSeed ^= cardSeed >>> 17;
      cardSeed ^= cardSeed << 5;
      return (cardSeed >>> 0) % 52;
    });
    store.set(BLACKJACK_KEY, structuredClone(before));
  }
  clock += rnd(4) === 0 ? 8000 : rnd(1500);
  await msg(p, {
    action: act,
    seat: rnd(SEATS),
    btn: [1, 5, 10, 20][rnd(4)],
    amount: CHIPS[rnd(4)]
  });
  const s = await readBlackjack(ctx);
  if (s.round !== before.round) rounds++;
  for (const h of Object.values(s.hands)) {
    if (h.mani.length > 1) seen.dividi++;
    if (h.ins) seen.assicura++;
    if (h.mani.some(m => m.resa)) seen.resa++;
  }
  // nessuno seduto due volte, pile e puntate intere e non negative
  const ids = s.seats.filter(Boolean).map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of Object.values(s.fiches)) assert.ok(Number.isInteger(f) && f >= 0);
  for (const b of Object.values(s.bets)) assert.ok(Number.isInteger(b) && b > 0);
  if (s.fase !== 'puntate') assert.equal(Object.keys(s.bets).length, 0);
  if (s.fase === 'gioco') {
    const h = s.hands[s.turn];
    assert.ok(h && !h.mani[h.cur].done && h.mani[h.cur].cards.length >= 2);
    assert.ok(h.mani.length <= 4);
  }
  // il valore cambia solo quando il banco paga o incassa (fine della mano)
  const v = await value();
  // (anche subito alle carte date, se hanno tutti blackjack)
  if (!(before.fase !== 'fine' && s.fase === 'fine')) assert.equal(v, last, 'mossa ' + i + ' ' + act);
  last = v;
}
assert.ok(rounds > 100, 'mani giocate: ' + rounds);
assert.ok(seen.dividi && seen.assicura && seen.resa, JSON.stringify(seen));
console.log('blackjack: ok,', rounds, 'mani a caso', seen);
