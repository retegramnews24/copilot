// Binotto GT: dove la mappa dice di che cosa è fatta la barriera (docs/binotto-gt.md, «Barriere»). File scritto da
// scripts/barriere-piste.py, non si modifica a mano. Dati © OpenStreetMap contributors e Overture Maps Foundation,
// licenza ODbL 1.0 (openstreetmap.org/copyright). Per lato: [g guardrail o m muretto di cemento, da, a] in metri dal
// traguardo.
// prettier-ignore
export const MISURE = {
  spa: { sx: [['g', 728, 1312]], dx: [['m', 696, 914], ['g', 914, 1156]] },
  monza: { sx: [['g', 0, 264], ['g', 5266, 5784]], dx: [] },
  canada: { sx: [['m', 0, 84], ['g', 980, 1138], ['m', 1138, 1204], ['m', 1368, 1902], ['m', 2269, 2359], ['m', 2565, 3913], ['m', 3973, 4349]], dx: [['m', 244, 290], ['g', 410, 546], ['m', 922, 964], ['m', 1888, 1986], ['m', 2072, 2645], ['m', 2761, 2853], ['m', 2961, 3201], ['m', 3275, 3939], ['m', 4023, 4257]] },
  silverstone: { sx: [], dx: [['g', 0, 240], ['g', 5686, 5880]] },
  nordschleife: { sx: [['g', 58, 6844], ['g', 7056, 20643]], dx: [['g', 104, 4664], ['g', 4740, 7390], ['g', 7448, 7878], ['g', 7982, 19049], ['g', 19263, 20505]] },
  'nurburgring-intero': { sx: [['g', 4110, 11004], ['g', 11214, 24715]], dx: [['g', 4262, 8822], ['g', 8898, 11550], ['g', 11606, 12036], ['g', 12140, 23209], ['g', 23419, 24665], ['g', 24715, 24783]] }
};
