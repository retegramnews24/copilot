export function winningSeats(s) {
  const g = s.naval || s.briscola || s[s.game] || s.chess;
  if (!g || !g.result || ['closed', 'draw', '1/2-1/2'].includes(g.result)) return [];
  if (Array.isArray(g.winners)) return g.winners;
  if (Number.isInteger(g.winner)) return [g.winner];
  return g.result === '1-0' ? [0] : g.result === '0-1' ? [1] : [];
}
export function resultsFor(s) {
  if (s.mode === 'tutorial' || s.game === 'cluedo') return [];
  const rows = (s.series?.history || []).map(h => ({ round: h.round, winners: h.winners }));
  if (s.phase === 'finished' && !s.series?.cancelled && !rows.some(h => h.round === (s.series?.round || 1)))
    rows.push({ round: s.series?.round || 1, winners: winningSeats(s) });
  return rows
    .filter(h => h.winners.length)
    .map(h => ({
      key: (s.matchId || s.room) + ':' + h.round,
      game: s.game,
      mode: s.mode === 'ai' ? 'ai' : 'people',
      winners: h.winners
        .map(i => s.players[i])
        .filter(p => p?.id?.startsWith('tg:'))
        .map(p => ({ id: p.id, name: p.name }))
    }));
}
export function topFive(records, mode = 'people', game = 'all') {
  const people = new Map();
  for (const r of records) {
    if (r.mode !== mode || (game !== 'all' && r.game !== game)) continue;
    for (const p of r.winners) {
      let row = people.get(p.id);
      if (!row) {
        row = { id: p.id, name: p.name, wins: 0, games: {} };
        people.set(p.id, row);
      }
      row.name = p.name;
      row.wins++;
      row.games[r.game] = (row.games[r.game] || 0) + 1;
    }
  }
  return [...people.values()]
    .sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name, 'it') || a.id.localeCompare(b.id))
    .slice(0, 5);
}
