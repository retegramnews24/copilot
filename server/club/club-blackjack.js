// Blackjack della sala giochi (docs/blackjack.md): un tavolo solo, 5 posti, il banco è il server. Regole in
// public/blackjack-rules.js. Il mazzo (6 mazzi mescolati con numeri a caso crittografici) sta solo qui: ai telefoni
// arrivano le carte già date. Stato nello spazio della Lobby (chiave «blackjack»): {round, fase, endsAt, seats, fiches,
// bets, hands, dealer, order, turn, dealtAt, dealerAt, finishAt, prima, shoe}.
// - fase «puntate»: si mettono le fiches nel cerchio del proprio posto. Da soli le carte partono con «dai»; in due o più
//   alla prima fiche partono 20 secondi, poi le carte (lo chiede un telefono qualsiasi con «tempo»).
// - fase «gioco»: due carte a chi ha puntato e una al banco (una ogni DEAL_STEP, il telefono le fa arrivare una alla
//   volta da dealtAt); poi a turno dalla prima base (il posto alla sinistra del banco, il 4) verso la terza (il 0):
//   «carta», «stai», «raddoppia» (sulle prime due carte, la puntata raddoppia e arriva una carta sola), «dividi» (una
//   coppia diventa due mani, fino a 4; si giocano una dopo l'altra, la seconda carta arriva quando tocca a quella mano;
//   gli assi prendono una carta ciascuno e stanno), «resa» (sulle prime due carte: torna metà puntata), «assicura»
//   (il banco mostra un asso: metà puntata, torna 3 volte se il banco fa blackjack; col blackjack in mano è il «pari
//   soldi», e la mano aspetta la scelta invece di stare da sola). Regole in public/blackjack-rules.js. Ogni posto in
//   gioco: hands[k] = {id, name, ins, cur, mani: [{cards, bet, doubled, split, resa, done, esito, back}]}, cur è la
//   mano che si gioca. Chi non decide in 20 secondi sta con quella mano (un telefono qualsiasi manda «tempo»).
// - fase «fine»: il banco prende carta fino a 16 (da dealerAt, una ogni DEAL_STEP), le vincite (puntata compresa)
//   tornano nella pila; il telefono fa vedere la pila di prima (prima) finché l'ultima carta del banco non è arrivata.
//   END_TIME dopo l'ultima carta si punta di nuovo.
// - Le fiches si comprano al tavolo come alla roulette (rouletteBuy: 1 · 5 · 10 · 20 BTN, 5 fiches per BTN, o tutti i
//   gettoni) e alzandosi tornano BTN e gettoni (rouletteCash). Chi si alza a mano in corso lascia la mano, che sta e
//   finisce da sola: quello che vince gli arriva in BTN e gettoni.
// Messaggio dal telefono: {type: 'blackjack', action: 'stato' | 'siedi' | 'alzati' | 'compra' | 'punta' | 'togli' |
// 'dai' | 'carta' | 'stai' | 'raddoppia' | 'dividi' | 'resa' | 'assicura' | 'tempo', seat, btn, gettoni, amount}. Il
// server risponde a tutti nel club con {type: 'blackjack', ...stato, now}; {type: 'blackjack-no', why} dice perché no.
import {
  SEATS,
  CHIPS,
  MAX_BET,
  COUNTDOWN,
  TURN,
  DEAL_STEP,
  END_TIME,
  handValue,
  isBlackjack,
  newShoe,
  needsShuffle,
  dealerPlay,
  settle,
  canHit,
  canDouble,
  canSplit,
  canSurrender,
  canInsure,
  insuranceCost,
  insuranceBack,
  waitsEvenMoney
} from '../../public/blackjack-rules.js';
import { COIN_RATE, rouletteBuy, rouletteCash, readWallet, walletMessage } from './club-wallet.js';

export const BLACKJACK_KEY = 'blackjack';
const SILENT = 65000; // un collegamento che tace da tanto non tiene il posto
const rand = n => {
  // intero da 0 a n-1 senza sbilanciamenti
  const lim = 4294967296 - (4294967296 % n);
  for (;;) {
    const v = crypto.getRandomValues(new Uint32Array(1))[0];
    if (v < lim) return v % n;
  }
};
// ordine di gioco: dalla prima base (posto 4, alla sinistra del banco) alla terza (posto 0)
const PLAY_ORDER = Array.from({ length: SEATS }, (_, i) => SEATS - 1 - i);

function fresh() {
  return {
    round: 1,
    fase: 'puntate',
    endsAt: null,
    seats: Array(SEATS).fill(null),
    fiches: {},
    bets: {},
    hands: {},
    dealer: [],
    order: [],
    turn: null,
    dealtAt: null,
    dealerAt: null,
    finishAt: null,
    prima: null,
    shoe: null
  };
}
export async function readBlackjack(ctx) {
  const s = (await ctx.storage.get(BLACKJACK_KEY)) || fresh();
  s.seats = Array.from({ length: SEATS }, (_, i) => s.seats?.[i] || null);
  s.fiches ||= {};
  s.bets ||= {};
  s.hands ||= {};
  // una mano salvata prima delle divisioni ({cards, bet, …}): diventa un posto con una mano sola
  for (const [k, h] of Object.entries(s.hands))
    if (!h.mani) {
      const { id, name, ...m } = h;
      s.hands[k] = { id, name, ins: 0, cur: 0, mani: [m] };
    }
  s.dealer ||= [];
  s.order ||= [];
  return s;
}
// quello che vedono tutti (il mazzo no)
export function publicBlackjack(s, now = Date.now()) {
  const fiches = {},
    bets = {},
    prima = {};
  s.seats.forEach((p, i) => {
    if (!p) return;
    fiches[i] = s.fiches[p.id] || 0;
    if (s.bets[p.id]) bets[i] = s.bets[p.id];
    if (s.fase === 'fine' && s.prima) prima[i] = s.prima[p.id] ?? fiches[i];
  });
  const hands = {};
  const end = s.fase === 'fine';
  for (const [k, h] of Object.entries(s.hands))
    hands[k] = {
      name: h.name,
      cur: h.cur,
      ins: h.ins || 0,
      mani: h.mani.map(m => ({
        cards: m.cards,
        bet: m.bet,
        doubled: !!m.doubled,
        split: !!m.split,
        resa: !!m.resa,
        done: !!m.done,
        ...(end ? { esito: m.esito, back: m.back } : {})
      })),
      ...(end ? { insBack: h.insBack || 0, back: h.back || 0 } : {})
    };
  return {
    round: s.round,
    fase: s.fase,
    endsAt: s.endsAt,
    seats: s.seats.map(p => (p ? { id: p.id, name: p.name } : null)),
    fiches,
    bets,
    prima,
    hands,
    dealer: s.dealer,
    order: s.order,
    turn: s.turn,
    dealtAt: s.dealtAt,
    dealerAt: s.dealerAt,
    finishAt: s.finishAt,
    now
  };
}
const person = a => (a?.user?.id != null ? String(a.user.id) : null);
function liveIds(ctx, now) {
  const ids = new Set();
  for (const ws of ctx.getWebSockets()) {
    let a;
    try {
      a = ws.deserializeAttachment();
    } catch {
      continue;
    }
    if (a && !a.closed && a.inClub && now - (a.seen || now) < SILENT && person(a)) ids.add(person(a));
  }
  return ids;
}
function draw(s) {
  if (needsShuffle(s.shoe)) s.shoe = newShoe(rand);
  return s.shoe.pop();
}
// quando le carte iniziali sono tutte arrivate sul tavolo (prima non si gioca)
const dealtEnd = s => s.dealtAt + (2 * s.order.length + 1) * DEAL_STEP;
// il prossimo posto e la prossima mano che devono ancora decidere; a una mano nata da una divisione arriva qui la
// seconda carta (con 21 sta da sola). Nessuno: gioca il banco.
function advance(s, now) {
  for (const k of s.order) {
    const h = s.hands[k];
    for (let i = 0; i < h.mani.length; i++) {
      const m = h.mani[i];
      if (m.done) continue;
      if (m.cards.length < 2) {
        m.cards.push(draw(s));
        if (handValue(m.cards).total >= 21) {
          m.done = true;
          continue;
        }
      }
      h.cur = i;
      s.turn = k;
      s.endsAt = Math.max(now, dealtEnd(s)) + TURN;
      return;
    }
  }
  finish(s, now);
}
const allDone = h => h.mani.every(m => m.done);
// il banco gioca, le vincite tornano nella pila
function finish(s, now) {
  // le mani divise rimaste con una carta (chi è andato via): prendono la seconda
  for (const k of s.order) for (const m of s.hands[k].mani) if (m.cards.length < 2) m.cards.push(draw(s));
  const allOut = s.order.every(k => s.hands[k].mani.every(m => m.resa || handValue(m.cards).total > 21));
  // se hanno sballato (o si sono arresi) tutti il banco prende solo la seconda carta
  s.dealer = allOut ? [...s.dealer, draw(s)] : dealerPlay(s.dealer, () => draw(s));
  s.fase = 'fine';
  s.turn = null;
  s.endsAt = null;
  s.dealerAt = Math.max(now, dealtEnd(s)) + 400;
  s.finishAt = s.dealerAt + (s.dealer.length - 1) * DEAL_STEP;
  s.prima = { ...s.fiches };
  s.cashLater = [];
  for (const k of s.order) {
    const h = s.hands[k];
    let back = 0;
    for (const m of h.mani) {
      const r = settle(m.cards, m.bet, s.dealer, m);
      m.esito = r.esito;
      m.back = r.back;
      back += r.back;
    }
    h.insBack = insuranceBack(h.ins, s.dealer);
    h.back = back += h.insBack;
    if (!back) continue;
    // chi si è alzato durante la mano riceve la vincita in BTN e gettoni
    if (s.seats[k]?.id === h.id) s.fiches[h.id] = (s.fiches[h.id] || 0) + back;
    else s.cashLater.push([h.id, back]);
  }
}
function deal(s, now) {
  s.order = PLAY_ORDER.filter(k => s.seats[k] && (s.bets[s.seats[k].id] || 0) > 0);
  if (!s.order.length) return false;
  s.hands = {};
  for (const k of s.order) {
    const p = s.seats[k];
    s.hands[k] = { id: p.id, name: p.name, ins: 0, cur: 0, mani: [{ cards: [], bet: s.bets[p.id] }] };
  }
  s.bets = {};
  s.dealer = [];
  // come al tavolo: una carta a ognuno, una al banco, la seconda a ognuno
  for (const k of s.order) s.hands[k].mani[0].cards.push(draw(s));
  s.dealer.push(draw(s));
  for (const k of s.order) s.hands[k].mani[0].cards.push(draw(s));
  // il blackjack sta da solo, se il banco non mostra un asso (allora si sceglie il «pari soldi»)
  for (const k of s.order) {
    const m = s.hands[k].mani[0];
    if (isBlackjack(m.cards) && !waitsEvenMoney(m, s.dealer)) m.done = true;
  }
  s.fase = 'gioco';
  s.dealtAt = now;
  s.dealerAt = s.finishAt = null;
  s.prima = null;
  advance(s, now);
  return true;
}
function maybeNewRound(s, now) {
  if (s.fase === 'fine' && now >= s.finishAt + END_TIME) {
    s.fase = 'puntate';
    s.round++;
    s.hands = {};
    s.dealer = [];
    s.order = [];
    s.turn = null;
    s.endsAt = null;
    s.prima = null;
    return true;
  }
  return false;
}
// chi si alza o va via: la puntata ancora da giocare torna nella pila, la pila torna BTN e gettoni; la mano in corso
// sta e finisce da sola
async function cashOut(ctx, s, id, now) {
  const b = s.bets[id] || 0;
  delete s.bets[id];
  if (b) s.fiches[id] = (s.fiches[id] || 0) + b;
  if (s.fase === 'gioco')
    for (const k of s.order) if (s.hands[k].id === id) for (const m of s.hands[k].mani) m.done = true;
  const f = s.fiches[id] || 0;
  delete s.fiches[id];
  if (s.prima) delete s.prima[id];
  return f > 0 ? { w: await rouletteCash(ctx, id, f, now), f } : null;
}

// un messaggio dal telefono; send(msg) a chi ha scritto, sendTo(id, msg) a una persona, all(msg) a tutto il club
export async function blackjackMessage(ctx, a, b, { send, sendTo, all }, now = Date.now()) {
  const id = person(a);
  if (!id || !a.inClub || a.closed) return;
  const s = await readBlackjack(ctx);
  const wallets = {};
  let changed = false,
    cambio = null;
  if (maybeNewRound(s, now)) changed = true;
  const live = liveIds(ctx, now);
  live.add(id);
  let freed = false;
  for (let i = 0; i < SEATS; i++) {
    const p = s.seats[i];
    if (p && !live.has(p.id)) {
      const c = await cashOut(ctx, s, p.id, now);
      if (c) wallets[p.id] = c.w;
      s.seats[i] = null;
      changed = freed = true;
    }
  }
  const mySeat = s.seats.findIndex(p => p?.id === id);
  const act = b.action;
  const myTurn = s.fase === 'gioco' && s.turn === mySeat && mySeat >= 0 && now >= dealtEnd(s) - 200;
  const hand = myTurn ? s.hands[mySeat] : null;
  const m = hand?.mani[hand.cur] || null; // la mano che si gioca
  const pile = () => s.fiches[id] || 0;
  if (act === 'siedi') {
    const k = b.seat;
    if (Number.isInteger(k) && k >= 0 && k < SEATS && (!s.seats[k] || s.seats[k].id === id)) {
      if (mySeat >= 0 && mySeat !== k) {
        // cambiare posto: come alzarsi e sedersi, ma le fiches restano
        if (s.fase === 'gioco' && s.hands[mySeat]?.id === id)
          for (const x of s.hands[mySeat].mani) x.done = true;
        s.seats[mySeat] = null;
        freed = true;
      }
      s.seats[k] = { id, name: String(a.user?.name || 'Giocatore').slice(0, 24) };
      changed = true;
    } else send({ type: 'blackjack-no', why: 'occupato' });
  } else if (act === 'alzati') {
    if (mySeat >= 0) {
      const c = await cashOut(ctx, s, id, now);
      s.seats[mySeat] = null;
      changed = freed = true;
      wallets[id] = c?.w || (await readWallet(ctx, a, now));
      if (c) cambio = { fiches: c.f, btn: Math.floor(c.f / COIN_RATE), gettoni: c.f % COIN_RATE };
    }
  } else if (act === 'compra') {
    const r =
      mySeat >= 0
        ? await rouletteBuy(ctx, id, b.gettoni === true ? { gettoni: true } : { btn: b.btn }, now)
        : null;
    if (!r)
      send({ type: 'blackjack-no', why: mySeat >= 0 ? (b.gettoni === true ? 'gettoni' : 'btn') : 'no' });
    else {
      s.fiches[id] = (s.fiches[id] || 0) + r.fiches;
      if (s.prima) s.prima[id] = (s.prima[id] || 0) + r.fiches;
      wallets[id] = r.w;
      changed = true;
    }
  } else if (act === 'punta') {
    const amount = b.amount;
    const ok = mySeat >= 0 && s.fase === 'puntate' && CHIPS.includes(amount);
    const mine = s.bets[id] || 0;
    if (!ok || mine + amount > MAX_BET) send({ type: 'blackjack-no', why: ok ? 'massimo' : 'no' });
    else if ((s.fiches[id] || 0) < amount) send({ type: 'blackjack-no', why: 'fiches' });
    else {
      s.fiches[id] -= amount;
      s.bets[id] = mine + amount;
      changed = true;
    }
  } else if (act === 'togli') {
    if (s.fase === 'puntate' && s.bets[id]) {
      s.fiches[id] = (s.fiches[id] || 0) + s.bets[id];
      delete s.bets[id];
      changed = true;
    }
  } else if (act === 'dai') {
    const alone = s.seats.filter(Boolean).length <= 1 && mySeat >= 0;
    if (s.fase === 'puntate' && alone && s.bets[id] > 0 && deal(s, now)) changed = true;
  } else if (act === 'carta' && m) {
    if (!canHit(m)) send({ type: 'blackjack-no', why: 'no' });
    else {
      m.cards.push(draw(s));
      if (handValue(m.cards).total >= 21) {
        m.done = true;
        advance(s, now);
      } else s.endsAt = now + TURN;
      changed = true;
    }
  } else if (act === 'stai' && m) {
    m.done = true;
    advance(s, now);
    changed = true;
  } else if (act === 'raddoppia' && m) {
    if (!canDouble(m)) send({ type: 'blackjack-no', why: 'raddoppio' });
    else if (pile() < m.bet) send({ type: 'blackjack-no', why: 'fiches' });
    else {
      s.fiches[id] -= m.bet;
      m.bet *= 2;
      m.doubled = true;
      m.cards.push(draw(s));
      m.done = true;
      advance(s, now);
      changed = true;
    }
  } else if (act === 'dividi' && m) {
    if (!canSplit(hand, m)) send({ type: 'blackjack-no', why: 'dividi' });
    else if (pile() < m.bet) send({ type: 'blackjack-no', why: 'fiches' });
    else {
      // la seconda carta va in una mano nuova, subito dopo, con la stessa puntata; a ognuna arriva una carta
      s.fiches[id] -= m.bet;
      const other = { cards: [m.cards.pop()], bet: m.bet, split: true };
      m.split = true;
      hand.mani.splice(hand.cur + 1, 0, other);
      m.cards.push(draw(s));
      if (m.cards[0] % 13 === 0) {
        // gli assi: una carta ciascuno e stanno
        other.cards.push(draw(s));
        m.done = other.done = true;
        advance(s, now);
      } else if (handValue(m.cards).total >= 21) {
        m.done = true;
        advance(s, now);
      } else s.endsAt = now + TURN;
      changed = true;
    }
  } else if (act === 'resa' && m) {
    if (!canSurrender(hand, m)) send({ type: 'blackjack-no', why: 'resa' });
    else {
      m.resa = m.done = true;
      advance(s, now);
      changed = true;
    }
  } else if (act === 'assicura' && m) {
    const cost = insuranceCost(m.bet);
    if (!canInsure(hand, m, s.dealer)) send({ type: 'blackjack-no', why: 'assicura' });
    else if (pile() < cost) send({ type: 'blackjack-no', why: 'fiches' });
    else {
      s.fiches[id] -= cost;
      hand.ins = cost;
      // col blackjack in mano (il «pari soldi») non c'è altro da decidere
      if (isBlackjack(m.cards)) {
        m.done = true;
        advance(s, now);
      } else s.endsAt = now + TURN;
      changed = true;
    }
  } else if (act === 'tempo') {
    if (s.fase === 'puntate' && s.endsAt && now >= s.endsAt) {
      if (deal(s, now)) changed = true;
    } else if (s.fase === 'gioco' && s.turn != null && s.endsAt && now >= s.endsAt) {
      // tempo scaduto: la mano che si gioca sta
      const h = s.hands[s.turn];
      h.mani[h.cur].done = true;
      advance(s, now);
      changed = true;
    }
  }
  // chi si è alzato o è andato via mentre toccava a lui: si passa al prossimo
  if (freed && s.fase === 'gioco' && s.turn != null && allDone(s.hands[s.turn])) {
    advance(s, now);
    changed = true;
  }
  // Conto alla rovescia: in due o più con fiches nei cerchi parte; senza fiches si spegne
  if (s.fase === 'puntate') {
    const anyBets = Object.values(s.bets).some(x => x > 0);
    const want = !anyBets ? null : s.endsAt || (s.seats.filter(Boolean).length >= 2 ? now + COUNTDOWN : null);
    if (want !== s.endsAt) {
      s.endsAt = want;
      changed = true;
    }
  }
  // vincite di chi si è alzato a mano in corso: in BTN e gettoni
  for (const [pid, f] of s.cashLater || []) wallets[pid] = await rouletteCash(ctx, pid, f, now);
  if (s.cashLater?.length) changed = true;
  s.cashLater = [];
  if (changed) await ctx.storage.put(BLACKJACK_KEY, s);
  const msg = { type: 'blackjack', ...publicBlackjack(s, now) };
  if (changed) all(msg);
  else send(msg);
  for (const [pid, w] of Object.entries(wallets)) if (w) sendTo(pid, walletMessage(w));
  if (cambio) send({ type: 'blackjack-no', why: 'cambio', ...cambio });
}
