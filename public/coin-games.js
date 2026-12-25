// Giochi che si pagano 1 gettone a partita (docs/gettoni.md): chiavi dei cabinati e delle schede della pagina
// Giochi, più flipper, balilla e Zona Operativa. Un elenco solo per il server (club-wallet.js), la Lobby 3D
// (lobby3d.js) e la pagina Giochi (games-catalog.js).
export const COIN_GAMES = [
  'pong',
  'moto-trial',
  // (Binotto GT non più: Singolo gratis, scelta del proprietario del 10 dicembre 2026; record per pista, club-wallet.js)
  'acquedotto',
  'lunar-lander-3d',
  'number-connect',
  'f1-on-paper',
  'golf-with-your-gay-friends',
  'giulio-simulator',
  'binotto-simulator',
  'ruggine-89',
  'flipper-gp',
  'flipper-gt',
  'biliardo',
  'balilla',
  'zona',
  // giostre del Lunapark (docs/lunapark.md): 1 gettone a giro, alla gettoniera dell'ingresso
  'luna-ruota',
  'luna-calcinculo',
  'luna-montagne',
  'luna-autoscontri',
  // giochi a premio del Lunapark: 1 gettone a partita, 5 gettoni a chi vince
  'luna-tiro',
  'luna-pesca',
  'luna-anelli',
  'luna-pugno'
];
// tavoli della sala tavoli, Risiko compreso (docs/gettoni.md)
export const LEAGUE_MSG = 'Per giocare ai tavoli iscriviti alla Lega Giochi Binottoland (1 BTN a settimana).';
export const INSERT_COIN = 'INSERT COIN · servono gettoni: cambiali alla macchinetta sul mobile della radio';
