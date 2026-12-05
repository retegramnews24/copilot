// Roulette della sala giochi (docs/roulette.md): un tavolo solo, 6 posti, sul server della Lobby. Regole in
// public/roulette-rules.js. Il numero lo sceglie il server (numeri a caso crittografici) con un seme per la fisica del
// giro (public/roulette-fisica.js): tutti i telefoni fanno vedere lo stesso giro che finisce sul numero uscito.
// Stato nello spazio della Lobby (chiave «roulette»): {round, fase, endsAt, spinAt, seed, result, seats, bets, history}.
// - Da soli: la pallina parte con «lancia». In due o più: alla prima fiche parte il conto alla rovescia di 20 secondi,
//   poi gira per tutti (lo chiede un telefono qualsiasi con «tempo» quando il tempo è finito).
// - La fiche si paga quando si mette; «togli» rende le tue fiches del giro; chi si alza o va via prima del giro riavrà
//   le sue. Vincite (puntata compresa) nel vassoio «roulette».
// Messaggio dal telefono: {type: 'roulette', action: 'stato' | 'siedi' | 'alzati' | 'punta' | 'togli' | 'lancia' |
// 'tempo', seat, key, amount}. Il server risponde a tutti nel club con {type: 'roulette', ...stato, now}.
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
import { rouletteGettoni, rouletteWin, readWallet, walletMessage } from './club-wallet.js';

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
  s.history ||= [];
  return s;
}
// quello che vedono tutti
export function publicRoulette(s, now = Date.now()) {
  const bets = {};
  s.seats.forEach((p, i) => {
    if (p && s.bets[p.id]) bets[i] = s.bets[p.id];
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
async function refund(ctx, s, id) {
  const t = betTotal(s.bets[id]);
  delete s.bets[id];
  if (t > 0) await rouletteGettoni(ctx, id, -t);
}
// giro finito da un po': nuovo giro (le fiches del giro vecchio tornano via)
function maybeNewRound(s, now) {
  if (s.fase === 'gira' && now - s.spinAt >= SPIN_TIME) {
    s.fase = 'puntate';
    s.round++;
    s.bets = {};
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
  for (const [id, bets] of Object.entries(s.bets)) {
    const back = settle(bets, n);
    if (back > 0) wallets[id] = await rouletteWin(ctx, id, back, now);
  }
}

// un messaggio dal telefono; send(msg) a chi ha scritto, sendTo(id, msg) a una persona, all(msg) a tutto il club
export async function rouletteMessage(ctx, a, b, { send, sendTo, all }, now = Date.now()) {
  const id = person(a);
  if (!id || !a.inClub || a.closed) return;
  const s = await readRoulette(ctx);
  const wallets = {};
  let changed = false;
  if (maybeNewRound(s, now)) changed = true;
  // posti di chi non c'è più: si liberano e le fiches del giro tornano
  const live = liveIds(ctx, now);
  live.add(id);
  for (let i = 0; i < SEATS; i++) {
    const p = s.seats[i];
    if (p && !live.has(p.id)) {
      if (s.fase === 'puntate') await refund(ctx, s, p.id);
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
      if (s.fase === 'puntate') await refund(ctx, s, id);
      s.seats[mySeat] = null;
      changed = true;
      wallets[id] = await readWallet(ctx, a, now);
    }
  } else if (act === 'punta') {
    const key = b.key,
      amount = b.amount;
    const ok = mySeat >= 0 && s.fase === 'puntate' && betNumbers(key) && CHIPS.includes(amount);
    const mine = s.bets[id] || {};
    if (!ok || betTotal(mine) + amount > MAX_BET) send({ type: 'roulette-no', why: ok ? 'massimo' : 'no' });
    else {
      const w = await rouletteGettoni(ctx, id, amount, now);
      if (!w) send({ type: 'roulette-no', why: 'gettoni' });
      else {
        s.bets[id] = { ...mine, [key]: (mine[key] || 0) + amount };
        wallets[id] = w;
        changed = true;
      }
    }
  } else if (act === 'togli') {
    if (s.fase === 'puntate' && s.bets[id]) {
      await refund(ctx, s, id);
      wallets[id] = await readWallet(ctx, a, now);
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
}
