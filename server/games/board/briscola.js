import { random, shuffled } from './table-random.js';
import { makeDeck, ORDER, POINTS, trickWinner, cardName } from '../../../public/briscola-data.js';
import { MSG } from '../../../public/messages.js';
export function initialBriscola(n = 0, rng = random, dealer = null) {
  if (n !== 0 && ![2, 3, 4, 5].includes(n)) throw Error('Numero di giocatori non valido.');
  const called = n === 5,
    g = {
      variant: called ? 'called' : 'classic',
      dealer: dealer ?? (n ? Math.floor(rng() * n) : 0),
      hands: Array.from({ length: n }, () => []),
      deck: [],
      bottom: null,
      trumpCard: null,
      trump: null,
      trick: [],
      lastTrick: null,
      captured: Array.from({ length: n }, () => []),
      points: Array(n).fill(0),
      tricks: Array(n).fill(0),
      phase: called ? 'auction' : 'play',
      turn: 0,
      leader: 0,
      passed: Array(n).fill(false),
      bid: null,
      caller: null,
      called: null,
      partner: null,
      publicPartner: null,
      target: 61,
      deltas: null,
      result: null,
      winners: [],
      reason: '',
      lastEvent: 'Carte distribuite',
      redeals: 0
    };
  if (!n) return g;
  g.leader = g.turn = (g.dealer + 1) % n;
  g.deck = shuffled(
    makeDeck().filter(c => n !== 3 || c.id !== 1),
    rng
  );
  for (let round = 0; round < (called ? 8 : 3); round++)
    for (let d = 0; d < n; d++) g.hands[(g.leader + d) % n].push(g.deck.pop());
  if (!called) {
    g.bottom = g.deck.pop();
    g.trumpCard = g.bottom;
    g.trump = g.bottom.suit;
  }
  return g;
}
function callOptions(g, seat) {
  if (g.phase !== 'call' || seat !== g.caller) return [];
  return Array.from({ length: 4 }, (_, suit) => {
    const ranks = [g.bid.rank];
    if (g.bid.rank === 2 && g.hands[seat].some(c => c.suit === suit && c.rank === 2)) {
      const missing = [...ORDER]
        .reverse()
        .find(rank => !g.hands[seat].some(c => c.suit === suit && c.rank === rank));
      if (missing !== undefined) ranks.push(missing);
    }
    return { suit, ranks };
  });
}
export function briscolaView(g, seat = -1) {
  const reveal = !!g.result,
    partner = g.publicPartner ?? (reveal ? g.partner : null);
  return {
    variant: g.variant,
    hand: g.hands[seat] || [],
    counts: g.hands.map(h => h.length),
    deckCount: g.deck.length + (g.bottom ? 1 : 0),
    trump: g.trump,
    trumpCard: g.trumpCard,
    bottomAvailable: !!g.bottom,
    trick: g.trick,
    lastTrick: g.lastTrick,
    points: reveal ? g.points : null,
    tricks: g.tricks,
    phase: g.phase,
    turn: g.turn,
    dealer: g.dealer,
    passed: g.passed,
    bid: g.bid,
    caller: g.caller,
    called: g.called,
    partner,
    target: g.target,
    role:
      g.called && seat >= 0
        ? seat === g.caller
          ? g.partner === seat
            ? 'Chiamante · giochi da solo'
            : 'Chiamante'
          : seat === g.partner
            ? 'Socio segreto'
            : 'Avversario'
        : '',
    callOptions: callOptions(g, seat),
    deltas: reveal ? g.deltas : null,
    result: g.result,
    winners: g.winners,
    reason: g.reason,
    lastEvent: g.lastEvent
  };
}
function finish(g) {
  const n = g.hands.length;
  if (n === 5) {
    const team = [...new Set([g.caller, g.partner])],
      total = team.reduce((s, i) => s + g.points[i], 0),
      success = total >= g.target;
    g.winners = Array.from({ length: n }, (_, i) => i).filter(i => team.includes(i) === success);
    const multiplier = g.target >= 101 ? 5 : g.target >= 91 ? 4 : g.target >= 81 ? 3 : g.target >= 71 ? 2 : 1,
      allTricks = g.winners.reduce((s, i) => s + g.tricks[i], 0) === 8,
      factor = multiplier * (allTricks ? 2 : 1),
      sign = success ? 1 : -1;
    g.deltas = Array.from(
      { length: n },
      (_, i) => (i === g.caller ? (g.partner === g.caller ? 4 : 2) : i === g.partner ? 1 : -1) * sign * factor
    );
    g.reason =
      'Chiamante e socio · ' +
      total +
      '/' +
      g.target +
      ' punti · ' +
      (success ? 'contratto vinto' : 'contratto perso');
  } else if (n === 4) {
    const totals = [g.points[0] + g.points[2], g.points[1] + g.points[3]];
    g.winners = totals[0] === totals[1] ? [] : totals[0] > totals[1] ? [0, 2] : [1, 3];
    g.reason = 'Coppie · ' + totals[0] + ' a ' + totals[1];
  } else {
    const best = Math.max(...g.points),
      leaders = g.points.flatMap((p, i) => (p === best ? [i] : []));
    g.winners = leaders.length === 1 ? leaders : [];
    g.reason = n === 2 ? 'Punti · ' + g.points.join(' a ') : 'Punteggio più alto · ' + best;
  }
  g.result = g.winners.length ? 'win' : 'draw';
  g.phase = 'finished';
}
export function playBriscola(state, seat, a, rng = random) {
  if (state.result || seat !== state.turn || !state.hands[seat]) throw Error(MSG.notYourTurn);
  const g = structuredClone(state),
    n = g.hands.length;
  if (g.phase === 'auction') {
    if (a.kind === 'bid') {
      const rank = a.rank,
        target = a.target ?? 61;
      if (
        !ORDER.includes(rank) ||
        !Number.isInteger(target) ||
        target < 61 ||
        target > 120 ||
        (rank !== 2 && target !== 61)
      )
        throw Error('Offerta non valida.');
      if (
        g.bid &&
        (ORDER.indexOf(rank) < ORDER.indexOf(g.bid.rank) ||
          (rank === g.bid.rank && (rank !== 2 || target <= g.bid.target)))
      )
        throw Error('Chiama una carta più bassa o alza i punti del due.');
      g.bid = { seat, rank, target };
      g.lastEvent =
        'Asta · ' +
        cardName({ rank, suit: 0 }).split(' di ')[0] +
        (rank === 2 ? ' a ' + target + ' punti' : '');
    } else if (a.kind === 'bid-pass') {
      g.passed[seat] = true;
      g.lastEvent = 'Passa all’asta';
    } else throw Error('Devi chiamare o passare.');
    const active = g.passed.flatMap((p, i) => (!p ? [i] : []));
    if (!active.length) {
      const fresh = initialBriscola(5, rng, g.dealer);
      fresh.redeals = g.redeals + 1;
      fresh.lastEvent = 'Tutti passano · nuova distribuzione';
      return fresh;
    }
    if (active.length === 1 && g.bid) {
      g.caller = g.bid.seat;
      g.turn = g.caller;
      g.phase = 'call';
      g.lastEvent = 'Asta conclusa · scegli il seme di briscola';
    } else {
      let next = (seat + 1) % n;
      while (g.passed[next]) next = (next + 1) % n;
      g.turn = next;
    }
    return g;
  }
  if (g.phase === 'call') {
    const option = callOptions(g, seat).find(o => o.suit === a.suit),
      rank = a.rank ?? g.bid.rank;
    if (a.kind !== 'call' || !option?.ranks.includes(rank)) throw Error('Carta chiamata non valida.');
    g.trump = a.suit;
    g.called = { id: a.suit * 10 + rank - 1, suit: a.suit, rank };
    g.partner = g.hands.findIndex(h => h.some(c => c.id === g.called.id));
    g.target = g.bid.target;
    g.phase = 'play';
    g.turn = g.leader;
    g.lastEvent = 'Chiamata · ' + cardName(g.called);
    return g;
  }
  if (g.phase !== 'play' || a.kind !== 'play' || !Number.isInteger(a.card))
    throw Error('Giocata non valida.');
  const at = g.hands[seat].findIndex(c => c.id === a.card);
  if (at < 0) throw Error('Questa carta non è nella tua mano.');
  const card = g.hands[seat].splice(at, 1)[0];
  g.trick.push({ seat, card });
  if (g.called?.id === card.id) g.publicPartner = seat;
  g.lastEvent = 'Gioca ' + cardName(card);
  if (g.trick.length < n) {
    g.turn = (seat + 1) % n;
    return g;
  }
  const winner = trickWinner(g.trick, g.trump),
    points = g.trick.reduce((s, p) => s + POINTS[p.card.rank], 0);
  g.points[winner] += points;
  g.tricks[winner]++;
  g.captured[winner].push(...g.trick.map(p => p.card));
  g.lastTrick = { cards: g.trick, winner, points };
  g.trick = [];
  g.turn = winner;
  g.lastEvent = 'Presa al giocatore ' + (winner + 1) + ' · ' + points + ' punti';
  for (let d = 0; d < n; d++) {
    const i = (winner + d) % n;
    if (g.deck.length) g.hands[i].push(g.deck.pop());
    else if (g.bottom) {
      g.hands[i].push(g.bottom);
      g.bottom = null;
    }
  }
  if (g.hands.every(h => !h.length)) {
    finish(g);
    if (n < 5 && g.result === 'draw') {
      const fresh = initialBriscola(n, rng, g.dealer);
      fresh.redeals = g.redeals + 1;
      fresh.lastEvent = 'Parità · nuova smazzata con lo stesso mazziere';
      return fresh;
    }
  }
  return g;
}
