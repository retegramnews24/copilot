// Roulette della sala giochi (docs/roulette.md): un tavolo solo, 6 posti, sul server della Lobby. Regole in
// public/roulette-rules.js. Il numero lo sceglie il server (numeri a caso crittografici) con un seme per la fisica del
// giro (public/roulette-fisica.js): tutti i telefoni fanno vedere lo stesso giro che finisce sul numero uscito.
// Stato nello spazio della Lobby (chiave «roulette»): {round, fase, endsAt, spinAt, seed, result, seats, bets, fiches,
// prima, history}.
// - Da soli: la pallina parte con «lancia». In due o più: alla prima fiche parte il conto alla rovescia di 20 secondi,
//   poi gira per tutti (lo chiede un telefono qualsiasi con «tempo» quando il tempo è finito).
// - Le fiches si comprano al tavolo («compra»: 1 · 5 · 10 · 20 BTN, 5 fiches per BTN, o tutti i gettoni del saldo) e
//   stanno nella pila del posto (fiches, per persona). La fiche puntata esce dalla pila; «togli» rende le tue fiches
//   del giro; le vincite (puntata compresa) tornano nella pila. Chi si alza o va via riavrà la pila in BTN e il resto
//   in gettoni (7 fiches = 1 BTN e 2 gettoni), con le fiches del giro se la pallina non gira ancora.
// Messaggio dal telefono: {type: 'roulette', action: 'stato' | 'siedi' | 'alzati' | 'compra' | 'punta' | 'togli' |
// 'lancia' | 'tempo', seat, btn, gettoni, key, amount}. Il server risponde a tutti nel club con
// {type: 'roulette', ...stato, now}; stato.prima è la pila prima delle vincite, da far vedere mentre la pallina gira.
import {
  SEATS,
  CHIPS,
  MAX_BET,
  COUNTDOWN,
  SPIN_TIME,
  betNumbers,
  settle,
  betTotal
} from '../../public/roulette-rules.js';
import { COIN_RATE, rouletteBuy, rouletteCash, readWallet, walletMessage } from './club-wallet.js';

export const ROULETTE_KEY = 'roulette';
const SILENT = 65000; // un collegamento che tace da tanto non tiene il posto
const rand32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
const randNumber = () => {
  // 0-36 senza sbilanciamenti (scarta la coda)
  for (;;) {
    const v = rand32();
    if (v < 4294967296 - (4294967296 % 37)) return v % 37;
  }
};

function fresh() {
  return {
    round: 1,
    fase: 'puntate',
    endsAt: null,
    spinAt: null,
    seed: null,
    result: null,
    seats: Array(SEATS).fill(null),
    bets: {},
    history: []
  };
}
export async function readRoulette(ctx) {
  const s = (await ctx.storage.get(ROULETTE_KEY)) || fresh();
  s.seats = Array.from({ length: SEATS }, (_, i) => s.seats?.[i] || null);
  s.bets ||= {};
  s.fiches ||= {};
  s.history ||= [];
  return s;
}
// quello che vedono tutti
export function publicRoulette(s, now = Date.now()) {
  const bets = {},
    fiches = {},
    prima = {};
  s.seats.forEach((p, i) => {
    if (!p) return;
    if (s.bets[p.id]) bets[i] = s.bets[p.id];
    fiches[i] = s.fiches[p.id] || 0;
    if (s.fase === 'gira') prima[i] = s.prima?.[p.id] ?? s.fiches[p.id] ?? 0;
  });
  return {
    round: s.round,
    fase: s.fase,
    endsAt: s.endsAt,
    spinAt: s.spinAt,
    seed: s.seed,
    result: s.result,
    seats: s.seats.map(p => (p ? { id: p.id, name: p.name } : null)),
    bets,
    fiches,
    prima,
    history: s.history.slice(0, 12),
    now
  };
}
const person = a => (a?.user?.id != null ? String(a.user.id) : null);
// chi è collegato al club adesso (per tenere i posti)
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
// le fiches del giro tornano nella pila (prima del giro: «togli», o chi si alza)
function refund(s, id) {
  const t = betTotal(s.bets[id]);
  delete s.bets[id];
  if (t > 0) s.fiches[id] = (s.fiches[id] || 0) + t;
}
// chi si alza o va via: le fiches del giro tornano nella pila (se non gira ancora) e la pila torna BTN e gettoni
async function cashOut(ctx, s, id, now) {
  if (s.fase === 'puntate') refund(s, id);
  const f = s.fiches[id] || 0;
  delete s.fiches[id];
  return f > 0 ? { w: await rouletteCash(ctx, id, f, now), f } : null;
}
// giro finito da un po': nuovo giro (le fiches del giro vecchio tornano via)
function maybeNewRound(s, now) {
  if (s.fase === 'gira' && now - s.spinAt >= SPIN_TIME) {
    s.fase = 'puntate';
    s.round++;
    s.bets = {};
    s.prima = null;
    s.endsAt = null;
    return true;
  }
  return false;
}
async function spin(ctx, s, now, wallets) {
  const n = randNumber();
  s.fase = 'gira';
  s.spinAt = now;
  s.endsAt = null;
  s.result = n;
  s.seed = rand32() % 1000000;
  s.history = [n, ...s.history].slice(0, 12);
  // la pila prima delle vincite: il telefono la fa vedere finché la pallina non si ferma
  s.prima = { ...s.fiches };
  for (const [id, bets] of Object.entries(s.bets)) {
    const back = settle(bets, n);
    if (back > 0) s.fiches[id] = (s.fiches[id] || 0) + back;
  }
}

// un messaggio dal telefono; send(msg) a chi ha scritto, sendTo(id, msg) a una persona, all(msg) a tutto il club
export async function rouletteMessage(ctx, a, b, { send, sendTo, all }, now = Date.now()) {
  const id = person(a);
  if (!id || !a.inClub || a.closed) return;
  const s = await readRoulette(ctx);
  const wallets = {};
  let changed = false,
    cambio = null;
  if (maybeNewRound(s, now)) changed = true;
  // posti di chi non c'è più: si liberano e le fiches del giro tornano
  const live = liveIds(ctx, now);
  live.add(id);
  for (let i = 0; i < SEATS; i++) {
    const p = s.seats[i];
    if (p && !live.has(p.id)) {
      const c = await cashOut(ctx, s, p.id, now);
      if (c) wallets[p.id] = c.w;
      s.seats[i] = null;
      changed = true;
    }
  }
  const mySeat = s.seats.findIndex(p => p?.id === id);
  const seated = s.seats.filter(Boolean).length;
  const act = b.action;
  if (act === 'siedi') {
    const k = b.seat;
    if (Number.isInteger(k) && k >= 0 && k < SEATS && (!s.seats[k] || s.seats[k].id === id)) {
      if (mySeat >= 0 && mySeat !== k) s.seats[mySeat] = null;
      s.seats[k] = { id, name: String(a.user?.name || 'Giocatore').slice(0, 24) };
      changed = true;
    } else send({ type: 'roulette-no', why: 'occupato' });
  } else if (act === 'alzati') {
    if (mySeat >= 0) {
      const c = await cashOut(ctx, s, id, now);
      s.seats[mySeat] = null;
      changed = true;
      wallets[id] = c?.w || (await readWallet(ctx, a, now));
      if (c) cambio = { fiches: c.f, btn: Math.floor(c.f / COIN_RATE), gettoni: c.f % COIN_RATE };
    }
  } else if (act === 'compra') {
    // fiches al tavolo: 1 · 5 · 10 · 20 BTN (5 fiches per BTN) o tutti i gettoni del saldo
    const r =
      mySeat >= 0
        ? await rouletteBuy(ctx, id, b.gettoni === true ? { gettoni: true } : { btn: b.btn }, now)
        : null;
    if (!r) send({ type: 'roulette-no', why: mySeat >= 0 ? (b.gettoni === true ? 'gettoni' : 'btn') : 'no' });
    else {
      s.fiches[id] = (s.fiches[id] || 0) + r.fiches;
      if (s.fase === 'gira' && s.prima) s.prima[id] = (s.prima[id] || 0) + r.fiches;
      wallets[id] = r.w;
      changed = true;
    }
  } else if (act === 'punta') {
    const key = b.key,
      amount = b.amount;
    const ok = mySeat >= 0 && s.fase === 'puntate' && betNumbers(key) && CHIPS.includes(amount);
    const mine = s.bets[id] || {};
    if (!ok || betTotal(mine) + amount > MAX_BET) send({ type: 'roulette-no', why: ok ? 'massimo' : 'no' });
    else if ((s.fiches[id] || 0) < amount) send({ type: 'roulette-no', why: 'fiches' });
    else {
      s.fiches[id] -= amount;
      s.bets[id] = { ...mine, [key]: (mine[key] || 0) + amount };
      changed = true;
    }
  } else if (act === 'togli') {
    if (s.fase === 'puntate' && s.bets[id]) {
      refund(s, id);
      changed = true;
    }
  } else if (act === 'lancia' || act === 'tempo') {
    const anyBets = Object.values(s.bets).some(x => betTotal(x) > 0);
    const alone = seated <= 1 && mySeat >= 0;
    if (s.fase === 'puntate' && anyBets && ((act === 'lancia' && alone) || (s.endsAt && now >= s.endsAt))) {
      await spin(ctx, s, now, wallets);
      changed = true;
    }
  }
  // Conto alla rovescia: in due o più con fiches sul tavolo parte (anche se il secondo si siede dopo la prima
  // fiche); senza fiches si spegne, così un tempo già scaduto non fa girare subito la prossima fiche.
  if (s.fase === 'puntate') {
    const anyBets = Object.values(s.bets).some(x => betTotal(x) > 0);
    const want = !anyBets ? null : s.endsAt || (s.seats.filter(Boolean).length >= 2 ? now + COUNTDOWN : null);
    if (want !== s.endsAt) {
      s.endsAt = want;
      changed = true;
    }
  }
  if (changed) await ctx.storage.put(ROULETTE_KEY, s);
  // prima lo stato del giro, poi i portafogli: il telefono sa già che la pallina gira e tiene nascosta la vincita
  const msg = { type: 'roulette', ...publicRoulette(s, now) };
  if (changed) all(msg);
  else send(msg);
  for (const [pid, w] of Object.entries(wallets)) if (w) sendTo(pid, walletMessage(w));
  // a chi si è alzato: quanto ha riavuto dalle fiches
  if (cambio) send({ type: 'roulette-no', why: 'cambio', ...cambio });
}
