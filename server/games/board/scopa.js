import { random, shuffled } from './table-random.js';
import { makeDeck, cardName, DENARI } from '../../../public/briscola-data.js';
import { MSG } from '../../../public/messages.js';
export const primiera = c => ({ 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12 })[c.rank] || 10;
export function captures(table, rank) {
  const same = table.filter(c => c.rank === rank);
  if (same.length) return same.map(c => [c.id]);
  const out = [];
  function walk(start, sum, ids) {
    if (sum === rank) {
      out.push(ids);
      return;
    }
    for (let i = start; i < table.length; i++)
      if (sum + table[i].rank <= rank) walk(i + 1, sum + table[i].rank, [...ids, table[i].id]);
  }
  walk(0, 0, []);
  return out;
}
function deal(g) {
  const n = g.hands.length;
  for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) g.hands[(g.dealer + 1 + k) % n].push(g.deck.pop());
}
function newDeal(g, rng) {
  do {
    g.deck = shuffled(makeDeck(), rng);
    g.hands = Array.from({ length: g.scores.length }, () => []);
    deal(g);
    g.table = g.deck.splice(-4);
  } while (g.table.filter(card => card.rank === 10).length >= 3);
  g.captured = g.hands.map(() => []);
  g.scope = g.hands.map(() => 0);
  g.lastCapture = null;
  g.turn = (g.dealer + 1) % g.hands.length;
}
export function initialScopa(n = 0, rng = random) {
  if (n !== 0 && ![2, 3, 4].includes(n)) throw Error('Scopa: servono da 2 a 4 giocatori.');
  const g = {
    hands: [],
    deck: [],
    table: [],
    captured: [],
    scope: [],
    scores: Array(n).fill(0),
    dealer: n - 1,
    turn: 0,
    lastCapture: null,
    deal: 1,
    breakdown: null,
    result: null,
    winners: [],
    reason: '',
    lastEvent: 'Tre carte a testa · quattro sul tavolo'
  };
  if (n) newDeal(g, rng);
  return g;
}
function score(g) {
  const n = g.hands.length,
    teams =
      n === 4
        ? [
            [0, 2],
            [1, 3]
          ]
        : Array.from({ length: n }, (_, i) => [i]);
  const stats = teams.map(seats => {
    const cards = seats.flatMap(i => g.captured[i]),
      best = Array.from({ length: 4 }, (_, s) =>
        Math.max(0, ...cards.filter(c => c.suit === s).map(primiera))
      );
    return {
      seats,
      cards: cards.length,
      denari: cards.filter(c => c.suit === DENARI).length,
      settebello: Number(cards.some(c => c.suit === DENARI && c.rank === 7)),
      primiera: best.every(Boolean) ? best.reduce((a, b) => a + b) : 0,
      scope: seats.reduce((s, i) => s + g.scope[i], 0),
      points: 0
    };
  });
  for (const s of stats) s.points = s.scope + s.settebello;
  for (const key of ['cards', 'denari', 'primiera']) {
    const max = Math.max(...stats.map(s => s[key])),
      win = stats.filter(s => s[key] === max);
    if (max && win.length === 1) win[0].points++;
  }
  for (const s of stats) for (const i of s.seats) g.scores[i] += s.points;
  g.breakdown = stats;
  const max = Math.max(...g.scores),
    leaders = stats.filter(s => g.scores[s.seats[0]] === max);
  if (max >= 11 && leaders.length === 1) {
    g.winners = leaders[0].seats;
    g.result = 'win';
    g.reason = 'Traguardo 11 punti · ' + g.scores.join(' / ');
  } else {
    g.deal++;
    g.dealer = (g.dealer + 1) % n;
  }
}
export function scopaView(g, seat = -1) {
  const hand = g.hands[seat] || [];
  return {
    hand,
    table: g.table,
    counts: g.hands.map(h => h.length),
    deckCount: g.deck.length,
    scope: g.scope,
    scores: g.scores,
    deal: g.deal,
    turn: g.turn,
    breakdown: g.breakdown,
    result: g.result,
    winners: g.winners,
    reason: g.reason,
    lastEvent: g.lastEvent,
    legalMoves:
      seat === g.turn && !g.result
        ? hand.flatMap(c => {
            const choices = captures(g.table, c.rank);
            return (choices.length ? choices : [[]]).map(take => ({ kind: 'play', card: c.id, take }));
          })
        : []
  };
}
export function playScopa(state, seat, a, rng = random) {
  if (state.result || seat !== state.turn || !state.hands[seat]) throw Error(MSG.notYourTurn);
  const legal = scopaView(state, seat).legalMoves.find(
    m =>
      a.kind === 'play' &&
      m.card === a.card &&
      Array.isArray(a.take) &&
      a.take.length === new Set(a.take).size &&
      m.take.length === a.take.length &&
      m.take.every(i => a.take.includes(i))
  );
  if (!legal) throw Error('Presa non valida: la carta uguale ha precedenza sulla somma.');
  const g = structuredClone(state),
    n = g.hands.length,
    at = g.hands[seat].findIndex(c => c.id === a.card),
    card = g.hands[seat].splice(at, 1)[0];
  g.lastEvent = 'Gioca ' + cardName(card);
  if (legal.take.length) {
    const taken = g.table.filter(c => legal.take.includes(c.id));
    g.table = g.table.filter(c => !legal.take.includes(c.id));
    g.captured[seat].push(card, ...taken);
    g.lastCapture = seat;
    const final = !g.deck.length && g.hands.every(h => !h.length);
    if (!g.table.length && !final) {
      g.scope[seat]++;
      g.lastEvent += ' · Scopa!';
    } else g.lastEvent += ' · prende ' + taken.length + ' carte';
  } else g.table.push(card);
  g.turn = (seat + 1) % n;
  if (g.hands.every(h => !h.length)) {
    if (g.deck.length) deal(g);
    else {
      if (g.table.length) {
        g.captured[g.lastCapture ?? g.dealer].push(...g.table);
        g.table = [];
      }
      score(g);
      if (!g.result) {
        newDeal(g, rng);
        g.lastEvent += ' · nuova smazzata ' + g.deal;
      }
    }
  }
  return g;
}
