// Facts about a lobby game record: its name, whether seats are chosen before starting, player limits, still open.
const BILIARDO = {
  otto: 'Palla 8',
  nove: 'Palla 9',
  snooker: 'Snooker',
  italiana: '5 birilli',
  carambola: 'Carambola',
  boccette: 'Boccette'
};
export const gameTitle = g =>
  g?.game === 'biliardo'
    ? 'Biliardo' + (BILIARDO[g.variant] ? ' · ' + BILIARDO[g.variant] : '')
    : g?.game === 'risiko'
      ? 'Risiko' + (g.mappa ? ' · ' + g.mappa : '')
      : g?.game === 'f1'
        ? 'F1 on paper!'
        : g?.game === 'pong'
          ? 'Pong'
          : g?.game === 'golf'
            ? 'Golf with your gay friends'
            : g?.game === 'moto-trial'
              ? 'Moto Trial'
              : g?.game === 'binotto-gt'
                ? 'Binotto GT'
                : g?.game === 'binotto-rally'
                  ? 'Binotto Rally'
                  : g?.game === 'sbinno-kart'
                    ? 'Sbinno Kart'
                    : g?.game === 'ruggine-89'
                      ? 'Ruggine 89'
                      : g?.game === 'zona'
                        ? 'Zona Operativa'
                        : g?.game === 'simulator'
                          ? 'Binotto Simulator'
                          : g?.game === 'naval'
                            ? 'Battaglia navale'
                            : g?.game === 'briscola5'
                              ? 'Briscola in cinque'
                              : g?.game === 'briscola'
                                ? 'Briscola'
                                : g?.game === 'scarabeo'
                                  ? 'Scarabeo'
                                  : g?.game === 'scopa'
                                    ? 'Scopa'
                                    : g?.game === 'uno'
                                      ? 'UNO'
                                      : g?.game === 'connect4'
                                        ? 'Forza 4'
                                        : g?.game === 'checkers'
                                          ? 'Dama italiana'
                                          : 'Checkmate!';
export const staged = g => ['uno', 'scarabeo', 'scopa', 'naval', 'briscola', 'briscola5'].includes(g?.game);
export const gameLimits = g =>
  g?.limits ||
  (g?.game === 'briscola5'
    ? { min: 5, max: 5 }
    : ['briscola', 'scarabeo', 'scopa'].includes(g?.game)
      ? { min: 2, max: 4 }
      : g?.game === 'uno'
        ? { min: 2, max: 10 }
        : { min: 2, max: 2 });
// Long-turn tables (same rule as the server, turn-notices.js): several can be open at once, up to LONG_LIMIT.
export const LONG_GAMES = ['chess', 'checkers', 'connect4', 'scarabeo'];
export const LONG_LIMIT = 10;
export const isLongTurn = g => LONG_GAMES.includes(g?.game || 'chess') && (g?.mode || 'people') === 'people';
export const ongoing = g => !g.archived && (g.phase !== 'finished' || (g.series && !g.series.done));
