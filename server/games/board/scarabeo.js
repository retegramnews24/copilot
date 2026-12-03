import { random, shuffled } from './table-random.js';
import { SIZE, VALUES, premium } from '../../../public/scarabeo-data.js';
import { MSG } from '../../../public/messages.js';
export { SIZE, VALUES, premium } from '../../../public/scarabeo-data.js';
const quantities = {
  A: 12,
  E: 12,
  I: 12,
  O: 12,
  C: 7,
  R: 7,
  S: 7,
  T: 7,
  L: 6,
  M: 6,
  N: 6,
  B: 4,
  D: 4,
  F: 4,
  G: 4,
  P: 4,
  V: 4,
  U: 4,
  H: 2,
  Q: 2,
  Z: 2,
  '?': 2
};
export function initialScarabeo(n = 0, rng = random) {
  let id = 0;
  const bag = shuffled(
    Object.entries(quantities).flatMap(([letter, count]) =>
      Array.from({ length: count }, () => ({ id: id++, letter }))
    ),
    rng
  );
  return {
    board: Array(SIZE * SIZE).fill(null),
    bag,
    racks: Array.from({ length: n }, () => bag.splice(0, 8)),
    scores: Array(n).fill(0),
    turn: n ? Math.floor(rng() * n) : 0,
    passes: 0,
    pending: null,
    result: null,
    winners: [],
    reason: '',
    lastEvent: 'Componi la prima parola sul centro'
  };
}
export function scarabeoView(g, seat = -1) {
  return {
    board: g.board,
    rack: g.racks[seat] || [],
    counts: g.racks.map(r => r.length),
    scores: g.scores,
    bagCount: g.bag.length,
    turn: g.turn,
    pending: g.pending
      ? {
          by: g.pending.by,
          words: g.pending.words,
          score: g.pending.score,
          tiles: g.pending.tiles,
          votes: g.pending.votes
        }
      : null,
    result: g.result,
    winners: g.winners,
    reason: g.reason,
    lastEvent: g.lastEvent
  };
}
function end(g, finisher = null) {
  for (let i = 0; i < g.racks.length; i++) {
    const penalty = g.racks[i].reduce((s, t) => s + VALUES[t.letter], 0);
    g.scores[i] -= penalty;
    if (finisher !== null && i !== finisher) g.scores[finisher] += penalty;
  }
  const best = Math.max(...g.scores);
  g.winners = g.scores.flatMap((s, i) => (s === best ? [i] : []));
  g.result = g.winners.length === 1 ? 'win' : 'draw';
  g.reason = 'Partita conclusa · ' + best + ' punti';
}
function advance(g) {
  g.turn = (g.turn + 1) % g.racks.length;
  if (g.passes >= g.racks.length * 2) end(g);
}
function line(board, row, col, dr, dc) {
  while (
    row - dr >= 0 &&
    row - dr < SIZE &&
    col - dc >= 0 &&
    col - dc < SIZE &&
    board[(row - dr) * SIZE + col - dc]
  ) {
    row -= dr;
    col -= dc;
  }
  const cells = [];
  while (row >= 0 && row < SIZE && col >= 0 && col < SIZE && board[row * SIZE + col]) {
    cells.push(row * SIZE + col);
    row += dr;
    col += dc;
  }
  return cells;
}
export function playScarabeo(state, seat, a, rng = random) {
  if (state.result || !state.racks[seat]) throw Error(MSG.notActive);
  const g = structuredClone(state),
    n = g.racks.length;
  if (a.kind === 'vote') {
    const p = g.pending;
    if (!p || seat === p.by || typeof a.accept !== 'boolean' || Object.hasOwn(p.votes, seat))
      throw Error('Voto non consentito.');
    p.votes[seat] = a.accept;
    const required = Math.floor((n - 1) / 2) + 1,
      yes = Object.values(p.votes).filter(Boolean).length,
      left = n - 1 - Object.keys(p.votes).length;
    if (yes >= required) {
      for (const t of p.tiles) g.board[t.index] = { id: t.id, letter: t.letter, blank: t.blank };
      g.racks[p.by] = g.racks[p.by].filter(t => !p.tiles.some(x => x.id === t.id));
      g.scores[p.by] += p.score;
      while (g.racks[p.by].length < 8 && g.bag.length) g.racks[p.by].push(g.bag.pop());
      g.lastEvent = p.words.join(', ') + ' · ' + p.score + ' punti';
      g.pending = null;
      g.passes = 0;
      if (!g.bag.length && !g.racks[p.by].length) end(g, p.by);
      else advance(g);
    } else if (yes + left < required) {
      g.pending = null;
      g.lastEvent = 'Parola respinta: ricomponi o passa.';
    }
    return g;
  }
  if (seat !== g.turn) throw Error(MSG.notYourTurn);
  if (a.kind === 'cancel' && g.pending) {
    g.pending = null;
    g.lastEvent = 'Proposta ritirata';
    return g;
  }
  if (g.pending) throw Error('Attendi la convalida delle parole.');
  if (a.kind === 'pass') {
    g.passes++;
    g.lastEvent = 'Passa il turno';
    advance(g);
    return g;
  }
  if (a.kind === 'exchange') {
    const rack = g.racks[seat];
    if (
      rack.length !== 8 ||
      rack.some(t => t.letter === '?') ||
      ![true, false].some(v => rack.every(t => 'AEIOU'.includes(t.letter) === v))
    )
      throw Error('Cambio ammesso con otto vocali o otto consonanti.');
    g.bag = shuffled([...g.bag, ...rack], rng);
    g.racks[seat] = g.bag.splice(0, 8);
    g.passes++;
    g.lastEvent = 'Cambia le otto tessere';
    advance(g);
    return g;
  }
  if (a.kind === 'recover') {
    const i = a.index,
      t = g.board[i],
      rack = g.racks[seat],
      at = rack.findIndex(x => x.letter === t?.letter);
    if (!Number.isInteger(i) || !t?.blank || at < 0) throw Error('Serve la lettera corrispondente al jolly.');
    const normal = rack.splice(at, 1)[0];
    g.board[i] = { ...normal, blank: false };
    rack.push({ id: t.id, letter: '?' });
    g.lastEvent = 'Recupera un jolly';
    return g;
  }
  if (a.kind !== 'place') throw Error('Azione non valida.');
  if (a.direction !== undefined && !['vertical', 'horizontal'].includes(a.direction))
    throw Error('Direzione non valida.');
  const word =
      typeof a.word === 'string'
        ? a.word
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toUpperCase()
        : '',
    row = a.row,
    col = a.col,
    vertical = a.direction === 'vertical';
  if (
    !/^[ABCDEFGHILMNOPQRSTUVZ]{2,17}$/.test(word) ||
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    col < 0 ||
    row >= SIZE ||
    col >= SIZE ||
    (vertical ? row : col) + word.length > SIZE
  )
    throw Error('Parola o posizione non valida.');
  const rack = [...g.racks[seat]],
    board = [...g.board],
    tiles = [];
  for (let k = 0; k < word.length; k++) {
    const r = row + (vertical ? k : 0),
      c = col + (vertical ? 0 : k),
      i = r * SIZE + c,
      letter = word[k];
    if (board[i]) {
      if (board[i].letter !== letter) throw Error('La parola sovrascrive una lettera.');
      continue;
    }
    let at = rack.findIndex(t => t.letter === letter);
    if (at < 0) at = rack.findIndex(t => t.letter === '?');
    if (at < 0) throw Error('Non hai le lettere necessarie.');
    const t = rack.splice(at, 1)[0];
    tiles.push({ index: i, id: t.id, letter, blank: t.letter === '?' });
    board[i] = { id: t.id, letter, blank: t.letter === '?' };
  }
  if (!tiles.length) throw Error('Devi aggiungere almeno una tessera.');
  const first = g.board.every(x => !x);
  if (first && !tiles.some(t => t.index === 144)) throw Error('La prima parola deve coprire il centro.');
  const main = line(board, row, col, vertical ? 1 : 0, vertical ? 0 : 1);
  if (!first && !main.some(i => g.board[i]))
    throw Error('La parola deve condividere una lettera con una parola sul tabellone.');
  const groups = new Map();
  for (const t of tiles) {
    const r = Math.floor(t.index / SIZE),
      c = t.index % SIZE;
    for (const [dr, dc] of [
      [1, 0],
      [0, 1]
    ]) {
      const cells = line(board, r, c, dr, dc);
      if (cells.length > 1) groups.set(cells.join(','), cells);
    }
  }
  let score = 0;
  const words = [];
  for (const cells of groups.values()) {
    let value = 0,
      mult = 1;
    for (const i of cells) {
      const p = premium(Math.floor(i / SIZE), i % SIZE);
      value += VALUES[board[i].letter] * (p === '2L' ? 2 : p === '3L' ? 3 : 1);
      mult *= p === '2P' ? 2 : p === '3P' ? 3 : 1;
    }
    score += value * mult;
    words.push(cells.map(i => board[i].letter).join(''));
  }
  if (first) score *= 2;
  const bonus = tiles.length === 8 ? 50 : tiles.length === 7 ? 30 : tiles.length === 6 ? 10 : 0;
  const special = words.some(w => w === 'SCARABEO' || w === 'SCARABEI') ? 100 : 0;
  score += bonus + special + (!tiles.some(t => t.blank) ? (bonus ? 10 : 0) + (special ? 10 : 0) : 0);
  g.pending = { by: seat, tiles, words, score, votes: {} };
  g.lastEvent = 'Parole proposte · in attesa dei voti';
  return g;
}
