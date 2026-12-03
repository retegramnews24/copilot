export const stagedGame = g => ['uno', 'scarabeo', 'scopa', 'naval', 'briscola', 'briscola5'].includes(g);
export const limits = g =>
  g === 'briscola5'
    ? { min: 5, max: 5 }
    : g === 'briscola'
      ? { min: 2, max: 4 }
      : g === 'scopa'
        ? { min: 2, max: 4 }
        : g === 'scarabeo'
          ? { min: 2, max: 4 }
          : g === 'uno'
            ? { min: 2, max: 10 }
            : { min: 2, max: 2 };
export const activeTable = g => !g.archived && (g.phase !== 'finished' || (g.series && !g.series.done));
export function createSeries(target) {
  if (![undefined, 1, 3, 5].includes(target)) throw Error('Formato torneo non valido.');
  return target > 1
    ? { target, round: 1, wins: [], history: [], done: false, winner: null, recorded: false }
    : null;
}
export function settleSeries(s) {
  const q = s.series;
  if (!q || q.done || q.recorded || s.phase !== 'finished') return;
  const g = s.naval || s.briscola || s[s.game] || s.chess;
  let winners = [];
  if (s.briscola || s.scopa) winners = g.winners;
  else if (s.game === 'uno' || s.game === 'scopa' || s.game === 'naval') {
    if (Number.isInteger(g?.winner)) winners = [g.winner];
  } else if (s.game === 'scarabeo') winners = g.winners.length === 1 ? g.winners : [];
  else if (g?.result === '1-0') winners = [0];
  else if (g?.result === '0-1') winners = [1];
  q.wins = Array.from({ length: s.players.length }, (_, i) => q.wins[i] || 0);
  for (const i of winners) q.wins[i]++;
  q.history.push({ round: q.round, winners });
  q.recorded = true;
  const winner = q.wins.findIndex(n => n >= q.target);
  if (winner >= 0) {
    q.done = true;
    q.winner = winner;
    q.winners = q.wins.flatMap((n, i) => (n >= q.target ? [i] : []));
  }
}
