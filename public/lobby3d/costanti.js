// Misure e cataloghi della Lobby 3D (prima in cima a lobby3d.js; docs/pulizia-codice.md, tappa 14.14).
export const H = 3.4; // altezza delle stanze
// sala cinema più lunga e più alta delle altre: parete dello schermo a z 20,55, tetto a 5,5 m. Si entra in piano
// dalla Lobby e le file scendono verso lo schermo: la prima fila e il fondo sala sono 60 cm più in basso
// (CINEMA_DROP). Schermo 7 × 3,94 m con il bordo basso a 1,3 m dal pavimento davanti, sopra le poltrone
export const CINEMA_H = 5.5,
  CINEMA_END = 20.55,
  CINEMA_DROP = 0.6;
export const SCREEN_W = 7,
  SCREEN_H = 3.9375,
  SCREEN_Y = -CINEMA_DROP + 1.3 + SCREEN_H / 2;
export const DOOR = 1.3,
  DOOR_H = 2.5; // mezza larghezza e altezza delle porte
export const R = 0.3; // ingombro del personaggio
// cabinati della sala arcade: chiave del gioco nel catalogo (games-catalog.js), nome, colore
export const ARCADE = [
  ['pong', 'Pong', '#5bc0be'],
  ['moto-trial', 'Moto Trial', '#e07b39'],
  ['acquedotto', 'Acquedotto!', '#2f8fd8'],
  ['lunar-lander-3d', 'Lunar Lander 3D', '#9aa7ff'],
  ['number-connect', 'Number Connect', '#f0a202'],
  ['f1-on-paper', 'F1 on paper!', '#1fae5f'],
  ['golf-with-your-gay-friends', 'Golf', '#4caf50'],
  ['giulio-simulator', 'Giulio Simulator', '#3a7bd5'],
  ['binotto-simulator', 'Binotto Simulator', '#ffd236']
];

export const BOARD = [
  ['checkmate', 'Checkmate!'],
  ['dama-italiana', 'Dama italiana'],
  ['forza-4', 'Forza 4'],
  ['uno', 'UNO'],
  ['scarabeo', 'Scarabeo'],
  ['scopa', 'Scopa'],
  ['battaglia-navale', 'Battaglia navale'],
  ['briscola', 'Briscola'],
  ['briscola-in-cinque', 'Briscola in cinque'],
  ['risiko', 'Risiko']
];
