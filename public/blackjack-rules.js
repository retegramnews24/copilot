// Regole del blackjack della sala giochi (docs/blackjack.md), uguali per il server (server/club/club-blackjack.js) e per
// la Lobby 3D (lobby3d/blackjack.js). Scelte del proprietario, 7 dicembre 2026: regole semplici (carta, stai e
// raddoppio; niente divisione delle coppie, niente assicurazione, niente resa), fiches come alla roulette (comprate al
// tavolo coi BTN o coi gettoni, alzandosi tornano BTN e gettoni), 5 posti, il banco lo fa il computer; da soli le carte
// partono con «Dai le carte», in due o più dopo 20 secondi per puntare.
// Il resto lo ha deciso Claude come nei casinò europei: 6 mazzi, mescolati quando ne resta un quarto; il banco ha una
// carta scoperta e prende la seconda dopo i giocatori (niente carta coperta), sta su tutti i 17; il blackjack paga 3 a 2
// (in fiches intere: arrotondato per difetto), contro il blackjack del banco si perde tutto quello che c'è sul tavolo
// (raddoppio compreso), blackjack contro blackjack è pari; si raddoppia sulle prime due carte con qualsiasi punteggio.
export const SEATS = 5;
export const CHIPS = [1, 5, 10, 25];
export const BUY = [1, 5, 10, 20]; // BTN per comprare le fiches, come alla roulette (5 fiches per BTN)
export const MAX_BET = 100; // fiches a mano
export const COUNTDOWN = 20000; // in compagnia: tempo per puntare dopo la prima fiche
export const TURN = 20000; // tempo per decidere: poi si sta
export const DECKS = 6;
export const DEAL_STEP = 600; // ms tra una carta e l'altra quando si danno le carte o gioca il banco
export const END_TIME = 7000; // dopo l'ultima carta del banco: si vedono i risultati, poi si punta di nuovo

// carte: numeri da 0 a 51, seme = floor(c / 13) (picche, cuori, quadri, fiori), valore = c % 13 (0 asso, 1-9 dal 2 al
// 10, 10 fante, 11 donna, 12 re)
export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const cardName = c => RANKS[c % 13] + SUITS[Math.floor(c / 13) % 4];
export const isRed = c => Math.floor(c / 13) % 4 === 1 || Math.floor(c / 13) % 4 === 2;
const points = c => Math.min(10, (c % 13) + 1);

// il punteggio: {total, soft} (soft: un asso conta 11)
export function handValue(cards) {
  let total = 0,
    aces = 0;
  for (const c of cards || []) {
    total += points(c);
    if (c % 13 === 0) aces++;
  }
  const soft = aces > 0 && total + 10 <= 21;
  return { total: soft ? total + 10 : total, soft };
}
export const isBlackjack = cards => cards?.length === 2 && handValue(cards).total === 21;
export const busted = cards => handValue(cards).total > 21;

// mazzo nuovo mescolato (rand(n): intero a caso da 0 a n-1)
export function newShoe(rand) {
  const s = [];
  for (let d = 0; d < DECKS; d++) for (let c = 0; c < 52; c++) s.push(c);
  for (let i = s.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
}
export const needsShuffle = shoe => !shoe || shoe.length < (DECKS * 52) / 4;

// il banco prende carta fino a 16 e sta su tutti i 17
export function dealerPlay(dealer, draw) {
  const d = [...dealer];
  while (handValue(d).total < 17) d.push(draw());
  return d;
}

// quanto torna nella pila alla fine (puntata compresa): bet è tutta la puntata della mano (raddoppio compreso)
// esito: 'blackjack' (3 a 2), 'vinta', 'pari', 'persa', 'sballata'
export function settle(cards, bet, dealer) {
  const me = handValue(cards).total,
    bank = handValue(dealer).total;
  const bj = isBlackjack(cards),
    bankBj = isBlackjack(dealer);
  if (me > 21) return { esito: 'sballata', back: 0 };
  if (bj && bankBj) return { esito: 'pari', back: bet };
  if (bj) return { esito: 'blackjack', back: bet + Math.floor((bet * 3) / 2) };
  if (bankBj) return { esito: 'persa', back: 0 };
  if (bank > 21 || me > bank) return { esito: 'vinta', back: bet * 2 };
  if (me === bank) return { esito: 'pari', back: bet };
  return { esito: 'persa', back: 0 };
}
