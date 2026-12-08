// Portafoglio del circolo (club-wallet.js, docs/gettoni.md): 50 BTN a testa all'inizio, cambio 1 · 5 · 10 BTN in
// gettoni (5 per BTN), cibo a 1 BTN (popcorn e cola insieme 2), 1 gettone a partita, 5 gettoni nel vassoio della macchinetta a chi
// vince o batte il record personale, Lega Giochi a 1 BTN a settimana con una settimana di credito; un messaggio rimandato non si paga
// due volte.
import assert from 'node:assert/strict';
import {
  readWallet,
  useWallet,
  walletCost,
  walletKey,
  walletId,
  prizeWinners,
  enterGame,
  refundGame,
  serverRecord,
  hasLeague,
  walletMessage,
  giftDaily,
  giftSeen,
  romeDay,
  GIFT_BTN,
  PRIZE_GETTONI,
  MIN_PLAY,
  RECORDS_KEY,
  SCORE_TTL,
  WALLET_START,
  WEEK
} from '../server/club/club-wallet.js';
import { MACHINES, machineUse } from '../server/club/club-machines.js';

const store = new Map();
const ctx = { storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) } };
const anna = { user: { id: 11, name: 'Anna' } },
  bruno = { user: { id: 12, name: 'Bruno' } };
const S = WALLET_START;
assert.equal(S, 100);

// all'inizio: 100 BTN, 0 gettoni, senza scrivere niente
const first = await readWallet(ctx, anna);
assert.equal(first.btn, S);
assert.equal(first.gettoni, 0);
assert.equal(store.size, 0);
assert.equal(await readWallet(ctx, {}), null);

// cambio: 5 BTN → 25 gettoni; rimandato non si paga due volte
let w = await useWallet(ctx, anna, { type: 'wallet-change', btn: 5, ref: 1 });
assert.equal(w.ok, true);
assert.equal(w.btn, S - 5);
// i gettoni cadono nel vassoio della macchinetta: si prendono (wallet-take) e vanno nel saldo
assert.equal(w.gettoni, 0);
assert.deepEqual(w.vassoio, { coin: { gettoni: 25, btn: 0 } });
w = await useWallet(ctx, anna, { type: 'wallet-take', m: 'coin', ref: 2 });
assert.equal(w.gettoni, 25);
assert.deepEqual(w.vassoio, {});
w = await useWallet(ctx, anna, { type: 'wallet-change', btn: 5, ref: 1 });
assert.equal(w.btn, S - 5);
for (const bad of [3, -10, '10'])
  assert.equal(await useWallet(ctx, anna, { type: 'wallet-change', btn: bad }), null);

// cibo: 1 BTN, popcorn e cola insieme 2
assert.deepEqual(walletCost({ type: 'wallet-pay', m: 'vend' }), { btn: 1, gettoni: 0 });
assert.deepEqual(walletCost({ type: 'wallet-pay', m: 'pop', k: 'tutti' }), { btn: 2, gettoni: 0 });
assert.equal(walletCost({ type: 'wallet-pay', m: 'coin' }), null);
w = await useWallet(ctx, anna, { type: 'wallet-pay', m: 'pop', k: 'tutti', ref: 5 });
assert.equal(w.btn, S - 7);

// distributore delle birre (docs/frigo-birre.md): 1 BTN la lattina, il saldo scende; senza BTN non si compra
assert.deepEqual(walletCost({ type: 'wallet-pay', m: 'birre' }), { btn: 1, gettoni: 0 });
assert.ok(MACHINES.includes('birre'), 'il distributore delle birre è una macchinetta: una persona alla volta');
const ugo = { user: { id: 91, name: 'Ugo' } };
w = await useWallet(ctx, ugo, { type: 'wallet-pay', m: 'birre', ref: 1 });
assert.equal(w.ok, true);
assert.equal(w.btn, S - 1);
for (let r = 2; r <= S; r++) w = await useWallet(ctx, ugo, { type: 'wallet-pay', m: 'birre', ref: r });
assert.equal(w.btn, 0, 'cento birre: saldo a zero');
w = await useWallet(ctx, ugo, { type: 'wallet-pay', m: 'birre', ref: S + 1 });
assert.equal(w.ok, false, 'senza BTN la birra non scende');
assert.equal(w.btn, 0);

// giochi: 1 gettone a partita; un gioco che non esiste non costa niente e non si accetta
// (una partita vera dura almeno MIN_PLAY: il record arriva 11 secondi dopo il gettone)
let T = Date.now();
const later = () => (T += 11000);
w = await useWallet(ctx, anna, { type: 'wallet-play', game: 'acquedotto', ref: 6 }, T);
assert.equal(w.ok, true);
assert.equal(w.gettoni, 24);
assert.equal(await useWallet(ctx, anna, { type: 'wallet-play', game: 'cinema' }), null);
// premio: 5 gettoni nel vassoio della macchinetta del cambio, solo per chi vince
assert.equal(PRIZE_GETTONI, 5);
// record (scelte del proprietario, 7 dicembre 2026): 1 gettone all'apertura vale per tutti i punteggi finché si resta
// nel cabinato (SCORE_TTL); il primo punteggio fissa il record di tutti, chi lo supera vince, al massimo un premio
// per gettone
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 3, ref: 7 }, later());
assert.equal(w.ok, true);
assert.equal(w.prize, undefined);
assert.equal(w.btn, S - 7);
// stesso gettone: il livello dopo supera il record e vince
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 4, ref: 8 }, later());
assert.equal(w.prize, 5, 'stesso gettone, record superato: premio');
// stesso gettone, record superato ancora: il record sale ma niente secondo premio
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 5, ref: 80 }, later());
assert.equal(w.ok, true);
assert.equal(w.prize, undefined, 'un premio per gettone');
assert.deepEqual(w.vassoio, { coin: { gettoni: 5, btn: 0 } });
await useWallet(ctx, anna, { type: 'wallet-play', game: 'acquedotto', ref: 9 }, later());
// subito dopo il gettone il record non vale (meno di 10 secondi)
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 6, ref: 90 }, T + 2000);
assert.equal(w.ok, false);
// gettone nuovo: pari al record niente, sopra il premio
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 5, ref: 10 }, later());
assert.equal(w.prize, undefined);
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', score: 6, ref: 11 }, later());
assert.equal(w.prize, 5);
assert.equal(w.vassoio.coin.gettoni, 10);
// passate le 6 ore dal gettone il punteggio non vale più
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'acquedotto', score: 50, ref: 12 },
  T + SCORE_TTL + 1
);
assert.equal(w.ok, false);
// Ruggine 89: niente premio per la singola gara (solo il finale)
await useWallet(ctx, anna, { type: 'wallet-play', game: 'ruggine-89', ref: 13 }, later());
assert.equal(
  await useWallet(ctx, anna, { type: 'wallet-record', game: 'ruggine-89', win: true, ref: 14 }, (T += 31000)),
  null
);
// finale (tutti i livelli): 10 gettoni, una volta sola per gioco
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'ruggine-89', final: true, ref: 15 }, later());
assert.equal(w.prize, 10);
assert.equal(w.vassoio.coin.gettoni, 20);
await useWallet(ctx, anna, { type: 'wallet-play', game: 'ruggine-89', ref: 16 }, later());
// (una gara di Ruggine 89 dura almeno 30 secondi dal gettone: MIN_PLAY_BY)
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'ruggine-89', final: true, ref: 17 },
  (T += 31000)
);
assert.equal(w.ok, true);
assert.equal(w.prize, undefined, 'il finale una volta sola');
assert.equal(
  await useWallet(ctx, anna, { type: 'wallet-record', game: 'acquedotto', final: true }, later()),
  null,
  'Acquedotto! non ha il finale'
);
// Moto Trial da soli: record a tempo, vince il più basso
{
  const t = (T += 3600000);
  await useWallet(ctx, anna, { type: 'wallet-play', game: 'moto-trial', ref: 18 }, t);
  const run = async (score, ref) =>
    (await useWallet(ctx, anna, { type: 'wallet-record', game: 'moto-trial', score, ref }, later())).prize;
  assert.equal(await run(600000, 19), undefined, 'il primo tempo fissa il record');
  assert.equal(await run(600001, 20), undefined, 'più lento: niente');
  assert.equal(await run(599999, 21), 5, 'un millesimo meglio: premio');
  assert.equal(await useWallet(ctx, anna, { type: 'wallet-record', game: 'moto-trial', score: 0 }), null);
}
w = await readWallet(ctx, anna);
assert.equal(w.btn, S - 7);
assert.equal(w.vassoio.coin.gettoni, 25);

// analisi Fable, area 12, M1: niente vittorie né record dichiarati dal telefono per i giochi che non li hanno
for (const game of [
  'luna-ruota',
  'luna-montagne',
  'biliardo',
  'zona',
  'balilla',
  'binotto-simulator',
  'flipper-gp'
])
  assert.equal(walletCost({ type: 'wallet-record', game, win: true }), null, game);
assert.equal(walletCost({ type: 'wallet-record', game: 'biliardo', score: 5 }), null);
// le giostre e i giochi premiati dal server non lasciano il biglietto: anche pagando, la vittoria non passa
store.set(walletKey(15), { dote: S, btn: 0, gettoni: 3 });
const dario = { user: { id: 15 } };
await useWallet(ctx, dario, { type: 'wallet-play', game: 'luna-ruota', ref: 1 }, T);
assert.equal(
  await useWallet(ctx, dario, { type: 'wallet-record', game: 'luna-ruota', win: true }, T + 20000),
  null
);
assert.deepEqual((await readWallet(ctx, dario)).tickets, {});
// punteggi: solo numeri interi entro il tetto del gioco
assert.equal(walletCost({ type: 'wallet-record', game: 'acquedotto', score: 1e300 }), null);
assert.equal(walletCost({ type: 'wallet-record', game: 'acquedotto', score: 2.5 }), null);
assert.equal(walletCost({ type: 'wallet-record', game: 'lunar-lander-3d', score: 5001 }), null);
assert.ok(walletCost({ type: 'wallet-record', game: 'lunar-lander-3d', score: 5000 }));
// i giochi a premio del Lunapark sì: pagati, la vittoria vale
await useWallet(ctx, dario, { type: 'wallet-play', game: 'luna-pesca', ref: 2 }, T);
w = await useWallet(ctx, dario, { type: 'wallet-record', game: 'luna-pesca', win: true, ref: 3 }, T + 20000);
assert.equal(w.prize, 5);
// analisi Fable, area 13, R5: un'attesa per biglietto (5 biglietti pagati insieme non danno 5 vittorie di fila)
store.set(walletKey(92), { dote: S, btn: 0, gettoni: 5 });
const ivo = { user: { id: 92 } };
for (const ref of [1, 2, 3]) await useWallet(ctx, ivo, { type: 'wallet-play', game: 'luna-tiro', ref }, T);
assert.equal(
  (await useWallet(ctx, ivo, { type: 'wallet-record', game: 'luna-tiro', win: true }, T + 6000)).prize,
  5
);
assert.equal(
  (await useWallet(ctx, ivo, { type: 'wallet-record', game: 'luna-tiro', win: true }, T + 6100)).ok,
  false
);
assert.equal(
  (await useWallet(ctx, ivo, { type: 'wallet-record', game: 'luna-tiro', win: true }, T + 12000)).prize,
  5
);
// R10: gettoniera della Zona con già 3 ingressi: il gettone resta a te
store.set(walletKey(93), { dote: S, btn: 0, gettoni: 5 });
const lia = { user: { id: 93 } };
for (const ref of [1, 2, 3]) await useWallet(ctx, lia, { type: 'wallet-play', game: 'zona', ref }, T);
w = await useWallet(ctx, lia, { type: 'wallet-play', game: 'zona', ref: 4 }, T);
assert.equal(w.ok, true);
assert.equal(w.full, true);
assert.equal(w.gettoni, 2, 'il quarto gettone non si spende');
// analisi Fable, area 13, R3: il pugno forte vinto al primo colpo (3 secondi dopo il gettone) vale; Ruggine 89 no
store.set(walletKey(91), { dote: S, btn: 0, gettoni: 3 });
const gino = { user: { id: 91 } };
await useWallet(ctx, gino, { type: 'wallet-play', game: 'luna-pugno', ref: 1 }, T);
assert.equal(
  (await useWallet(ctx, gino, { type: 'wallet-record', game: 'luna-pugno', win: true }, T + 1500)).ok,
  false
);
w = await useWallet(ctx, gino, { type: 'wallet-record', game: 'luna-pugno', win: true }, T + 3000);
assert.equal(w.prize, 5, 'pugno al primo colpo');
await useWallet(ctx, gino, { type: 'wallet-play', game: 'ruggine-89', ref: 2 }, T);
assert.equal(
  (await useWallet(ctx, gino, { type: 'wallet-record', game: 'ruggine-89', final: true }, T + 3000)).ok,
  false
);

// analisi Fable, area 12, M2: un nome che non è un prodotto non è un prezzo e non rovina il saldo
for (const m of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf'])
  assert.equal(walletCost({ type: 'wallet-pay', m }), null, m);
store.set(walletKey(16), { dote: S, btn: 1, gettoni: 0 });
const elsa = { user: { id: 16 } };
assert.equal(await useWallet(ctx, elsa, { type: 'wallet-pay', m: 'constructor', ref: 1 }), null);
assert.equal((await readWallet(ctx, elsa)).btn, 1);

// analisi Fable, area 12, M4: il gettone delle partite premiate dal server lo scala il server quando la partita
// comincia. Il gettone messo dal telefono lascia un ingresso, che il server consuma; senza ingresso scala lui un
// gettone; senza nessuno dei due la partita non parte
store.set(walletKey(18), { dote: S, btn: 0, gettoni: 2 });
const fede = { user: { id: 18 } };
await useWallet(ctx, fede, { type: 'wallet-play', game: 'f1-on-paper', ref: 1 }, T);
assert.equal((await readWallet(ctx, fede)).gettoni, 1);
assert.equal(await enterGame(ctx, 18, 'f1-on-paper', { now: T + 1000 }), true); // consuma l'ingresso
assert.equal((await readWallet(ctx, fede)).gettoni, 1);
assert.equal(await enterGame(ctx, 18, 'f1-on-paper', { now: T + 2000 }), true); // niente ingresso: scala un gettone
assert.equal((await readWallet(ctx, fede)).gettoni, 0);
assert.equal(await enterGame(ctx, 18, 'f1-on-paper', { now: T + 3000 }), false); // INSERT COIN
assert.equal(await enterGame(ctx, 18, 'acquedotto'), false); // non è un gioco premiato dal server
await refundGame(ctx, 18, 'f1-on-paper', T + 4000); // partita non partita: il gettone torna come ingresso
assert.equal(await enterGame(ctx, 18, 'f1-on-paper', { now: T + 5000 }), true);
// Zona: un premio per gettone, solo a chi ha l'ingresso pagato alla gettoniera
store.set(walletKey(19), { dote: S, btn: 0, gettoni: 1 });
await useWallet(ctx, { user: { id: 19 } }, { type: 'wallet-play', game: 'zona', ref: 1 }, T);
assert.deepEqual(await prizeWinners(ctx, [{ id: 'tg:19' }, { id: 'tg:15' }], T + 1000, 'zona'), ['19']);
assert.deepEqual(await prizeWinners(ctx, [{ id: 'tg:19' }], T + 2000, 'zona'), []);

// senza gettoni non si gioca
store.set(walletKey(12), { dote: S, btn: 3, gettoni: 0 });
w = await useWallet(ctx, bruno, { type: 'wallet-play', game: 'pong', ref: 20 });
assert.equal(w.ok, false);
assert.equal(await enterGame(ctx, 12, 'balilla'), false);
store.set(walletKey(12), { dote: S, btn: 3, gettoni: 1 });
assert.equal(await enterGame(ctx, 12, 'balilla'), true);
assert.equal((await readWallet(ctx, bruno)).gettoni, 0);
// mai sotto zero con cibo o cambio
w = await useWallet(ctx, bruno, { type: 'wallet-change', btn: 5, ref: 21 });
assert.equal(w.ok, false);
assert.equal(w.btn, 3);

// vincitori dei tavoli, biliardo, F1, golf: il premio a ognuno, i bot no
assert.equal(walletId('tg:12'), '12');
assert.equal(walletId('bot:1'), null);
const paid = await prizeWinners(ctx, [{ id: 'tg:12' }, { id: 'bot:1' }, { id: 'tg:12' }]);
assert.deepEqual(paid, ['12']);
assert.equal((await readWallet(ctx, bruno)).btn, 3);
assert.deepEqual((await readWallet(ctx, bruno)).vassoio, { coin: { gettoni: 5, btn: 0 } });
// flipper: record di tutti (il primo della classifica, top) controllato dal server; senza record il primo lo fissa
assert.equal(await serverRecord(ctx, 12, 'flipper-gp', 1000, undefined), 0);
assert.equal(await serverRecord(ctx, 12, 'flipper-gp', 900, 1000), 0);
assert.equal(await serverRecord(ctx, 12, 'flipper-gp', 1000, 1000), 0, 'pari al record: niente');
assert.equal(await serverRecord(ctx, 12, 'flipper-gp', 1001, 1000), 5, 'un punto in più: premio');
// battere il proprio record non basta più se c'è un record di tutti più alto
assert.equal(await serverRecord(ctx, 12, 'flipper-gp', 1500, 9000), 0);
assert.equal((await readWallet(ctx, bruno)).best['flipper-gp'], 1500, 'record personale ricordato');
assert.equal((await readWallet(ctx, bruno)).btn, 3);
assert.equal((await readWallet(ctx, bruno)).vassoio.coin.gettoni, 10);
// giochi a punti (Acquedotto!): record di tutti, non personale (scelta del proprietario, 7 dicembre 2026)
{
  const play = async (who, score, t) => {
    await useWallet(ctx, who, { type: 'wallet-play', game: 'acquedotto', ref: t }, t);
    return (
      (await useWallet(ctx, who, { type: 'wallet-record', game: 'acquedotto', score }, t + MIN_PLAY)).prize ||
      0
    );
  };
  store.delete(RECORDS_KEY);
  const a = { user: { id: 71 } },
    b = { user: { id: 72 } };
  store.set(walletKey(71), { dote: S, btn: 0, gettoni: 9 });
  store.set(walletKey(72), { dote: S, btn: 0, gettoni: 9 });
  assert.equal(await play(a, 10, T + 100000), 0, 'il primo punteggio fissa il record');
  assert.equal(await play(b, 5, T + 200000), 0, 'sotto il record di tutti: niente (anche se è il suo primo)');
  assert.equal(await play(b, 9, T + 300000), 0, 'batte il suo record ma non quello di tutti: niente');
  assert.equal(await play(b, 11, T + 400000), 5, 'supera il record di tutti di 1: premio');
  assert.equal(await play(a, 11, T + 500000), 0, 'pari: niente');
  assert.equal(await play(a, 12, T + 600000), 5);
  assert.deepEqual(store.get(RECORDS_KEY).acquedotto.score, 12);
}

// Lega Giochi: 1 BTN per 7 giorni, rinnovo automatico, una settimana di credito, poi sospesa
const t0 = Date.UTC(2026, 10, 30),
  carla = { user: { id: 13 } };
store.set(walletKey(13), { dote: S, btn: 2, gettoni: 0 });
assert.equal(await hasLeague(ctx, 13, t0), false);
w = await useWallet(ctx, carla, { type: 'wallet-league' }, t0);
assert.equal(w.ok, true);
assert.equal(w.btn, 1);
assert.equal(await hasLeague(ctx, 13, t0 + WEEK - 1), true);
assert.equal(walletMessage(w, {}, t0).lega, t0 + WEEK);
// una settimana dopo: si rinnova da solo con l'ultimo BTN
assert.equal(await hasLeague(ctx, 13, t0 + WEEK + 1), true);
assert.equal((await readWallet(ctx, carla, t0 + WEEK + 1)).btn, 0);
// due settimane dopo: senza BTN, una settimana di credito (saldo a -1)
assert.equal(await hasLeague(ctx, 13, t0 + 2 * WEEK + 1), true);
assert.equal((await readWallet(ctx, carla, t0 + 2 * WEEK + 1)).btn, -1);
// col credito non si compra niente
assert.equal((await useWallet(ctx, carla, { type: 'wallet-pay', m: 'vend' }, t0 + 2 * WEEK + 2)).ok, false);
// tre settimane dopo, ancora sotto zero: sospesa
assert.equal(await hasLeague(ctx, 13, t0 + 3 * WEEK + 1), false);
assert.equal((await readWallet(ctx, carla, t0 + 3 * WEEK + 1)).btn, -1);
// riscriversi serve 1 BTN vero
assert.equal((await useWallet(ctx, carla, { type: 'wallet-league' }, t0 + 3 * WEEK + 2)).ok, false);
// i premi sono gettoni nel vassoio: presi e cambiati in BTN pagano il debito e la Lega
await prizeWinners(ctx, [{ id: 'tg:13' }, { id: 'tg:13' }]);
await prizeWinners(ctx, [{ id: 'tg:13' }]);
assert.equal((await readWallet(ctx, carla, t0 + 3 * WEEK + 2)).btn, -1);
await useWallet(ctx, carla, { type: 'wallet-take', m: 'coin', ref: 30 }, t0 + 3 * WEEK + 2);
await useWallet(ctx, carla, { type: 'wallet-change', btn: 1, back: true, ref: 31 }, t0 + 3 * WEEK + 2);
await useWallet(ctx, carla, { type: 'wallet-change', btn: 1, back: true, ref: 32 }, t0 + 3 * WEEK + 2);
w = await useWallet(ctx, carla, { type: 'wallet-take', m: 'coin', ref: 33 }, t0 + 3 * WEEK + 2);
assert.equal(w.btn, 1);
assert.equal(w.gettoni, 0);
w = await useWallet(ctx, carla, { type: 'wallet-league' }, t0 + 3 * WEEK + 3);
assert.equal(w.ok, true);
assert.equal(w.btn, 0);

// dati rovinati nello storage: si riparte da valori validi, ma i BTN rovinati vanno a 0, non di nuovo a 50
// (analisi Fable, area 12, M2); la dote solo a chi non ha ancora un portafoglio
store.set(walletKey(14), { dote: S, btn: -4, gettoni: 1.5, refs: 'x', lega: 'no' });
const warn = console.warn;
console.warn = () => {};
const fixed = await readWallet(ctx, { user: { id: 14 } });
store.set(walletKey(17), { dote: S, btn: 'x', gettoni: 2 });
assert.equal((await readWallet(ctx, { user: { id: 17 } })).btn, 0);
console.warn = warn;
assert.equal(fixed.btn, 0);
assert.equal(fixed.gettoni, 0);
assert.equal(fixed.lega, null);

// dote portata da 50 a 100 BTN (5 dicembre 2026): chi aveva già il portafoglio riceve i 50 di differenza una volta sola
store.set(walletKey(28), { btn: 7, gettoni: 3 });
const topped = await readWallet(ctx, { user: { id: 28 } });
assert.equal(topped.btn, 57);
assert.equal(topped.gettoni, 3);
assert.equal(store.get(walletKey(28)).dote, S);
assert.equal((await readWallet(ctx, { user: { id: 28 } })).btn, 57);
store.set(walletKey(29), { dote: S, btn: 0 });
assert.equal((await readWallet(ctx, { user: { id: 29 } })).btn, 0);

// la macchinetta dei gettoni si usa una persona alla volta, come le altre
assert.ok(MACHINES.includes('coin'));
const now = Date.now(),
  me = { user: { id: 1 }, inClub: true, seen: now },
  other = { user: { id: 2 }, inClub: true, seen: now, clubPose: { use: { m: 'coin' } } };
assert.equal(
  machineUse({ station: 'walk', use: { m: 'coin', k: '10', n: 1 } }, me, [me, other], now),
  undefined
);
assert.deepEqual(machineUse({ station: 'walk', use: { m: 'coin', k: '10', n: 1 } }, me, [me], now), {
  m: 'coin',
  k: '10',
  n: 1,
  t: 0
});

// regalo di ogni giorno: 10 BTN nel vassoio della cassa alla prima entrata dopo mezzanotte (ora italiana), il
// messaggio finché non si preme OK; il giorno dopo di nuovo
assert.equal(romeDay(Date.UTC(2026, 11, 7, 22, 59)), '2026-12-07'); // 23:59 in Italia
assert.equal(romeDay(Date.UTC(2026, 11, 7, 23, 0)), '2026-12-08'); // mezzanotte in Italia
assert.equal(romeDay(Date.UTC(2026, 6, 7, 22, 0)), '2026-07-08'); // d'estate l'Italia è due ore avanti
const dora = { user: { id: 40, name: 'Dora' } };
const giorno1 = Date.UTC(2026, 11, 7, 9, 0);
let g = await giftDaily(ctx, 40, giorno1);
assert.equal(g.vassoio.coin.btn, GIFT_BTN);
assert.equal(g.btn, S); // il saldo no: si ritira alla cassa
assert.deepEqual(walletMessage(g).regalo, { btn: 10, giorno: '2026-12-07' });
// rientrando lo stesso giorno: niente di nuovo, il messaggio resta finché non si preme OK
assert.equal(await giftDaily(ctx, 40, giorno1 + 3600000), null);
assert.equal((await readWallet(ctx, dora)).vassoio.coin.btn, 10);
assert.ok(walletMessage(await readWallet(ctx, dora)).regalo);
g = await giftSeen(ctx, 40, giorno1 + 3600000);
assert.equal(walletMessage(g).regalo, undefined);
assert.equal(await giftDaily(ctx, 40, Date.UTC(2026, 11, 7, 22, 30)), null); // 23:30 in Italia: ancora oggi
// dopo mezzanotte: altri 10, il vassoio si accumula se non sono stati ritirati
g = await giftDaily(ctx, 40, Date.UTC(2026, 11, 7, 23, 5));
assert.equal(g.vassoio.coin.btn, 20);
assert.equal(walletMessage(g).regalo.giorno, '2026-12-08');
// ritirati alla cassa vanno nel saldo
g = await useWallet(ctx, dora, { type: 'wallet-take', m: 'coin', ref: 77 });
assert.equal(g.btn, S + 20);
assert.equal(await giftDaily(ctx, null), null);
console.log('club-wallet: ok');
