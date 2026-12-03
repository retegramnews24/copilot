import { SHIPS, coordinate } from '../../../public/naval-data.js';
import { MSG } from '../../../public/messages.js';
export function initialNaval() {
  return {
    fleets: [null, null],
    ready: [false, false],
    shots: [[], []],
    phase: 'placement',
    turn: 0,
    winner: null,
    result: null,
    reason: '',
    lastEvent: 'Posizionate le flotte in segreto'
  };
}
export function validateFleet(fleet) {
  if (!Array.isArray(fleet) || fleet.length !== 5) throw Error('Servono cinque navi.');
  const seen = new Set();
  return fleet.map((raw, k) => {
    if (
      !Array.isArray(raw) ||
      raw.length !== SHIPS[k].length ||
      raw.some(i => !Number.isInteger(i) || i < 0 || i > 99)
    )
      throw Error('Nave non valida.');
    const cells = [...raw].sort((a, b) => a - b),
      horizontal = cells.every(
        (i, j) => Math.floor(i / 10) === Math.floor(cells[0] / 10) && i === cells[0] + j
      ),
      vertical = cells.every((i, j) => i === cells[0] + j * 10);
    if ((!horizontal && !vertical) || cells.some(i => seen.has(i)))
      throw Error('Le navi devono essere dritte e non sovrapposte.');
    cells.forEach(i => seen.add(i));
    return cells;
  });
}
export function navalView(g, seat = -1) {
  return {
    fleet: seat >= 0 ? g.fleets[seat] : null,
    ready: g.ready,
    shots: g.shots,
    sunk: g.fleets.map((f, i) =>
      f ? f.filter(c => c.every(cell => g.shots[1 - i].some(s => s.cell === cell && s.hit))).length : 0
    ),
    phase: g.phase,
    turn: g.turn,
    winner: g.winner,
    result: g.result,
    reason: g.reason,
    lastEvent: g.lastEvent
  };
}
export function playNaval(state, seat, a) {
  if (![0, 1].includes(seat) || state.result) throw Error(MSG.notActive);
  const g = structuredClone(state);
  if (a.kind === 'deploy') {
    if (g.phase !== 'placement' || g.ready[seat]) throw Error('Flotta già confermata.');
    g.fleets[seat] = validateFleet(a.fleet);
    g.ready[seat] = true;
    g.lastEvent = 'Flotta confermata';
    if (g.ready.every(Boolean)) {
      g.phase = 'battle';
      g.lastEvent = 'Entrambe le flotte pronte · inizia il giocatore 1';
    }
    return g;
  }
  if (a.kind !== 'fire' || g.phase !== 'battle' || seat !== g.turn) throw Error('Non tocca a te di tiro.');
  const cell = a.cell;
  if (!Number.isInteger(cell) || cell < 0 || cell > 99 || g.shots[seat].some(s => s.cell === cell))
    throw Error('Coordinata non valida o già colpita.');
  const ship = g.fleets[1 - seat].findIndex(c => c.includes(cell)),
    shot = { cell, hit: ship >= 0, sunk: false };
  if (ship >= 0) shot.ship = ship;
  g.shots[seat].push(shot);
  if (ship >= 0 && g.fleets[1 - seat][ship].every(i => g.shots[seat].some(s => s.cell === i))) {
    shot.sunk = true;
    shot.sunkCells = g.fleets[1 - seat][ship];
  }
  g.lastEvent =
    coordinate(cell) +
    ' · ' +
    (shot.hit ? (shot.sunk ? 'Affondata' : 'Colpita') + ' · ' + SHIPS[ship].name : 'Acqua');
  if (g.fleets[1 - seat].every(c => c.every(i => g.shots[seat].some(s => s.cell === i)))) {
    g.result = 'win';
    g.winner = seat;
    g.reason = 'Flotta avversaria affondata';
  }
  g.turn = 1 - seat;
  return g;
}
