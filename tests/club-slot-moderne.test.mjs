// Slot moderne della sala giochi (docs/slot.md, «Slot moderne»; public/slot-moderne-rules.js, club-wallet.js):
// 5 rulli e 10 linee, speciale jolly e giri gratis col simbolo che si allarga, puntata 1 · 2 · 5 · 10 gettoni,
// jackpot in BTN per macchina (parte da 50, +1 ogni 25 gettoni giocati su quella macchina), circa il 103% restituito.
import assert from 'node:assert/strict';
import {
  useWallet,
  walletCost,
  readModernJackpot,
  readModernJackpots,
  readJackpot,
  TRAYS
} from '../server/club/club-wallet.js';
import {
  STRIPS,
  LINES,
  PAY,
  SCATTER,
  SPECIAL,
  TOP,
  FREE_SPINS,
  MODERN_MACHINES,
  BONUS,
  BONUS_REELS,
  BONUS_KIND,
  VASES,
  WHEEL,
  WHEEL_MAX,
  modernWin,
  modernOdds,
  bonusPlay,
  bonusAverage,
  seeded,
  windowOf
} from '../public/slot-moderne-rules.js';

// ---------- regole ----------
assert.equal(STRIPS.length, 5);
assert.equal(LINES.length, 10);
for (const s of STRIPS) {
  // lo speciale mai due volte in tre simboli di fila: ne conta al massimo uno per rullo
  s.forEach((x, i) => x === SPECIAL && assert.notEqual(s[(i + 1) % s.length], SPECIAL));
  s.forEach((x, i) => x === SPECIAL && assert.notEqual(s[(i + 2) % s.length], SPECIAL));
}
// dove si ferma ogni rullo perché nella riga «row» ci sia il simbolo «sym»
const stopFor = (reel, sym, row = 1) => {
  const s = STRIPS[reel];
  const i = s.indexOf(sym);
  assert.ok(i >= 0, 'simbolo ' + sym + ' sul rullo ' + reel);
  return (i - row + s.length) % s.length;
};
// un punto del rullo senza speciale e senza bonus in vista
const plain = reel => STRIPS[reel].findIndex((_, i) => windowOf([0, 0, 0, 0, 0].map((x, k) => (k === reel ? i : x)))[reel].every(s => s !== SPECIAL && s !== BONUS));
// cinque del simbolo più alto sulla linea di mezzo: jackpot
let w = modernWin([0, 1, 2, 3, 4].map(r => stopFor(r, TOP)));
assert.equal(w.jackpot, true);
// lo speciale fa da jolly: TOP TOP speciale TOP TOP è ancora jackpot
w = modernWin([stopFor(0, TOP), stopFor(1, TOP), stopFor(2, SPECIAL), stopFor(3, TOP), stopFor(4, TOP)]);
assert.equal(w.jackpot, true);
// tre speciali: paga dove sono e dà 10 giri gratis
w = modernWin([stopFor(0, SPECIAL, 0), stopFor(1, SPECIAL, 2), stopFor(2, SPECIAL, 1), plain(3), plain(4)]);
assert.equal(w.specials, 3);
assert.equal(w.free, FREE_SPINS);
assert.ok(w.total >= SCATTER[3]);
// tre A sulla linea di mezzo (e niente speciale): almeno PAY[4][3]
const g = windowOf([stopFor(0, 4), stopFor(1, 4), stopFor(2, 4), stopFor(3, 0), stopFor(4, 0)]);
assert.deepEqual([g[0][1], g[1][1], g[2][1]], [4, 4, 4]);
w = modernWin([stopFor(0, 4), stopFor(1, 4), stopFor(2, 4), stopFor(3, 0), stopFor(4, 0)]);
assert.ok(w.lines.some(l => l.line === 0 && l.sym === 4 && l.n === 3 && l.pay === PAY[4][3]));
// nei giri gratis il simbolo che si allarga paga su tutte le 10 linee, anche su rulli non vicini
const stops = [stopFor(0, 3), stopFor(1, 0, 0), stopFor(2, 3, 2), stopFor(3, 0), stopFor(4, 3, 0)];
const grid = windowOf(stops),
  reelsWith = grid.filter(c => c.includes(3)).length;
w = modernWin(stops, 3);
assert.ok(reelsWith >= 3);
assert.equal(w.expand.pay, PAY[3][reelsWith] * 10);
assert.equal(modernWin(stops).expand, null);
// il bonus solo sui rulli 1, 3 e 5, al massimo uno in vista per rullo; tre in vista aprono il minigioco
STRIPS.forEach((s, i) => assert.equal(s.includes(BONUS), BONUS_REELS.includes(i)));
w = modernWin([stopFor(0, BONUS, 0), stopFor(1, 0), stopFor(2, BONUS, 2), stopFor(3, 0), stopFor(4, BONUS, 1)]);
assert.equal(w.bonus, true);
assert.equal(modernWin([stopFor(0, BONUS), stopFor(1, 0), stopFor(2, BONUS), stopFor(3, 0), stopFor(4, 0)]).bonus, false);
// minigiochi: dallo stesso seme lo stesso minigioco; in media circa 21 volte la puntata
for (const m of MODERN_MACHINES) {
  const a = bonusPlay(m, 1234),
    b = bonusPlay(m, 1234);
  assert.deepEqual(a, b);
  assert.equal(a.kind, BONUS_KIND[m]);
  const avg = bonusAverage(m);
  assert.ok(avg > 18 && avg < 24, m + ': minigioco in media ' + avg);
}
for (let s = 0; s < 3000; s++) {
  // pista: si arriva al traguardo o si finiscono i tiri; vasi: finisce con lo scorpione, mai al primo vaso
  const p = bonusPlay('pitstop', s);
  assert.equal(p.total, p.steps.reduce((t, x) => t + x.prize, 0));
  const v = bonusPlay('deserto', s);
  assert.equal(v.steps.at(-1), 'scorpione');
  assert.notEqual(v.steps[0], 'scorpione');
  assert.equal(v.steps.length + v.rest.length, VASES.length);
  const r = bonusPlay('forziere', s);
  assert.ok(r.steps.length >= 1 && r.steps.length <= WHEEL_MAX);
  assert.equal(r.total, r.steps.reduce((t, k) => t + (WHEEL[k] === 'ancora' ? 0 : WHEEL[k]), 0));
}
// quanto restituisce: circa il 95%, jackpot circa 1 su 3.000, giri gratis e minigioco circa 1 su 170
for (const m of MODERN_MACHINES) {
  const odds = modernOdds(300_000, seeded(11), bonusAverage(m));
  assert.ok(odds.total > 0.97 && odds.total < 1.1, m + ' col jackpot da 50 BTN restituisce circa il 103%: ' + odds.total);
  assert.ok(odds.jackpot > 1 / 6000 && odds.jackpot < 1 / 1500, 'jackpot circa 1 su 3.000: ' + 1 / odds.jackpot);
  assert.ok(odds.free > 1 / 260 && odds.free < 1 / 110, 'giri gratis: 1 su ' + 1 / odds.free);
  assert.ok(odds.bonus > 1 / 260 && odds.bonus < 1 / 110, 'minigioco: 1 su ' + 1 / odds.bonus);
}

// ---------- messaggi ----------
assert.deepEqual(walletCost({ type: 'wallet-slot', bet: 5, m: 'pitstop' }), {
  slot: true,
  modern: true,
  bet: 5,
  m: 'pitstop'
});
for (const bad of [{ bet: 3, m: 'deserto' }, { bet: 5, m: 'rossa' }, { bet: '10', m: 'forziere' }])
  assert.equal(walletCost({ type: 'wallet-slot', ...bad }), null);
for (const m of MODERN_MACHINES) assert.ok(TRAYS.includes('slot-' + m));

// ---------- server ----------
const store = new Map();
const ctx = { storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) } };
const anna = { user: { id: 31 } };
let clock = Date.now();
const tick = () => (clock += 3000);
// numeri a caso decisi: uno per rullo (dove si ferma), poi il simbolo dei giri gratis
const seq = list => {
  let i = 0;
  return () => list[i++ % list.length];
};
const u = (reel, stop) => (stop + 0.5) / STRIPS[reel].length;
const spin = (b, list) => useWallet(ctx, anna, { type: 'wallet-slot', ...b }, tick(), seq(list));

let r = await spin({ bet: 1, m: 'pitstop', ref: 1 }, [0.1]);
assert.equal(r.ok, false); // niente gettoni
await useWallet(ctx, anna, { type: 'wallet-change', btn: 10, ref: 2 }, tick());
await useWallet(ctx, anna, { type: 'wallet-take', m: 'coin', ref: 3 }, tick()); // 50 gettoni
// un giro da 10 che perde? qualsiasi: si paga la puntata, la vincita va nel vassoio della slot
r = await spin({ bet: 10, m: 'deserto', ref: 4 }, [0.01, 0.31, 0.52, 0.73, 0.94]);
assert.equal(r.ok, true);
assert.equal(r.gettoni, 40);
assert.equal(r.slot.m, 'deserto');
assert.equal(r.slot.gettoni, modernWin(r.slot.r).total * 10);
assert.deepEqual(r.vassoio['slot-deserto'] || { gettoni: 0, btn: 0 }, { gettoni: r.slot.gettoni, btn: 0 });
// troppo presto: un giro ogni 2 secondi
r = await useWallet(ctx, anna, { type: 'wallet-slot', bet: 1, m: 'deserto', ref: 5 }, clock + 500);
assert.equal(r.ok, false);
// tre speciali con 2 gettoni: 10 giri gratis col simbolo scelto (0,5 → il quinto, indice 4), senza pagare
const three = [u(0, stopFor(0, SPECIAL)), u(1, stopFor(1, SPECIAL)), u(2, stopFor(2, SPECIAL)), u(3, plain(3)), u(4, plain(4)), 0.5];
r = await spin({ bet: 2, m: 'forziere', ref: 6 }, three);
assert.equal(r.gettoni, 38);
assert.equal(r.slot.combo, 'gratis');
assert.equal(r.slot.giri, FREE_SPINS);
assert.equal(r.slot.sym, 4);
assert.deepEqual(r.gratis.forziere, { n: FREE_SPINS, sym: 4, bet: 2 });
// giro gratis: la puntata è quella di prima (2), anche se il telefono ne chiede un'altra; i gettoni non scendono
r = await spin({ bet: 10, m: 'forziere', ref: 7 }, [0.01, 0.31, 0.52, 0.73, 0.94]);
assert.equal(r.slot.free, true);
assert.equal(r.slot.bet, 2);
assert.equal(r.gettoni, 38);
assert.equal(r.slot.giri, FREE_SPINS - 1);
assert.equal(r.slot.gettoni, modernWin(r.slot.r, 4).total * 2);
// rimandato: stesso giro
const again = await spin({ bet: 10, m: 'forziere', ref: 7 }, [0.9]);
assert.equal(again.again, true);
assert.deepEqual(again.slot.r, r.slot.r);
// le altre macchine non hanno giri gratis
r = await spin({ bet: 1, m: 'pitstop', ref: 8 }, [0.01, 0.31, 0.52, 0.73, 0.94]);
assert.equal(r.slot.free, false);
assert.equal(r.gettoni, 37);

// jackpot per macchina: giocati 10 sul deserto, 1 sul pitstop (i giri gratis non contano)
assert.deepEqual(await readModernJackpot(ctx, 'deserto'), { btn: 50, resto: 10 });
assert.deepEqual(await readModernJackpot(ctx, 'pitstop'), { btn: 50, resto: 1 });
assert.deepEqual(await readModernJackpot(ctx, 'forziere'), { btn: 50, resto: 2 });
for (let i = 0; i < 2; i++) await spin({ bet: 10, m: 'deserto', ref: 20 + i }, [0.01, 0.31, 0.52, 0.73, 0.94]);
assert.deepEqual(await readModernJackpot(ctx, 'deserto'), { btn: 51, resto: 5 });
assert.equal((await readJackpot(ctx)).btn, 50); // il jackpot delle slot classiche non cambia
// cinque del simbolo più alto: il jackpot del deserto (51 BTN) nel vassoio, e riparte da 50
r = await spin(
  { bet: 1, m: 'deserto', ref: 30 },
  [0, 1, 2, 3, 4].map(k => u(k, stopFor(k, TOP)))
);
assert.equal(r.slot.combo, 'jackpot');
assert.equal(r.slot.btn, 51);
assert.equal(r.slot.jackpot, 50);
assert.equal(r.vassoio['slot-deserto'].btn, 51);
assert.deepEqual(await readModernJackpots(ctx), { pitstop: 50, deserto: 50, forziere: 50 });
// tre bonus con 5 gettoni sul forziere: la ruota del timone dal seme scelto dal server, pagata per la puntata
const seed = 777;
r = await spin(
  { bet: 5, m: 'pitstop', ref: 40 },
  [u(0, stopFor(0, BONUS)), u(1, stopFor(1, 0)), u(2, stopFor(2, BONUS)), u(3, stopFor(3, 0)), u(4, stopFor(4, BONUS)), (seed + 0.5) / 36 ** 3]
);
assert.equal(r.slot.combo, 'bonus');
assert.equal(r.slot.bonus, seed);
assert.equal(r.slot.bonusWin, bonusPlay('pitstop', seed).total * 5);
assert.equal(r.slot.gettoni, modernWin(r.slot.r).total * 5 + r.slot.bonusWin);
// senza bonus il seme è -1
r = await spin({ bet: 1, m: 'pitstop', ref: 41 }, [0.01, 0.31, 0.52, 0.73, 0.94]);
assert.equal(r.slot.bonus, -1);

console.log('slot moderne: ok');
