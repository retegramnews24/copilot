// Premi in gettoni di Binotto Simulator (scelte del proprietario, docs/gettoni.md): 5 gettoni al proprietario della
// scuderia che vince ogni gara, e a fine campionato 5 a quello del campione piloti e 5 a quello della scuderia
// campione costruttori (se è la stessa scuderia, 10). I gettoni li dà la Lobby (/lobby/result, club-wallet.js).
// Pura: decide cosa è nuovo e lo segna, così ogni premio parte una volta sola. La prima volta segna come già dati i
// risultati di prima, così non arrivano premi per le gare vecchie.
const player = id => (/^\d+$/.test(String(id)) ? 'tg:' + id : null);

export function collectPrizes(s) {
  const out = [];
  const results = s.results || [];
  const seasons = s.championships || [];
  if (!s.prized) {
    s.prized = [...results.map(r => 'race:' + r.id), ...seasons.map(c => 'season:' + c.season)];
    return out;
  }
  const done = new Set(s.prized);
  const winner = (key, teamId, what) => {
    const id = player(teamId);
    if (id && s.teams?.[teamId] && !s.teams[teamId].ai)
      out.push({
        key,
        game: 'simulator',
        mode: 'simulator',
        what,
        winners: [{ id, name: s.teams[teamId].name || '' }]
      });
  };
  for (const r of results) {
    const key = 'race:' + r.id;
    if (done.has(key)) continue;
    s.prized.push(key);
    const first = (r.rows || []).find(row => !row.dnf);
    if (first) winner('simulator:' + key, first.team, 'gara');
  }
  for (const c of seasons) {
    const key = 'season:' + c.season;
    if (done.has(key)) continue;
    s.prized.push(key);
    const driver = c.standings?.drivers?.find(r => r.starts > 0);
    const team = c.standings?.teams?.find(r => r.starts > 0);
    if (driver) winner('simulator:' + key + ':piloti', driver.team, 'piloti');
    if (team) winner('simulator:' + key + ':costruttori', team.id, 'costruttori');
  }
  // si tengono solo i segni di risultati ancora salvati (così la lista non cresce e niente si paga due volte)
  const kept = new Set([...results.map(r => 'race:' + r.id), ...seasons.map(c => 'season:' + c.season)]);
  s.prized = s.prized.filter(k => kept.has(k));
  return out;
}
