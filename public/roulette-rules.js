// Regole della roulette della sala giochi (docs/roulette.md), uguali per il server (server/club/club-roulette.js) e
// per la Lobby 3D (lobby3d/roulette.js). Scelte del proprietario, 5 dicembre 2026: roulette europea con uno zero,
// puntate classiche, pagamenti veri (restituisce il 97,3%), fiches da 1, 5, 10 e 25, al massimo 100 fiches a giro a
// testa, 6 posti; le fiches si comprano al tavolo coi BTN o coi gettoni e alzandosi tornano BTN e gettoni; da soli la
// pallina parte con «Lancia», in due o più dopo 20 secondi per puntare.
export const SEATS = 6;
export const CHIPS = [1, 5, 10, 25];
// le fiches si comprano al tavolo: 1 · 5 · 10 · 20 BTN, 5 fiches per BTN (come il cambio: 1 fiche = 1 gettone)
export const BUY = [1, 5, 10, 20];
export const MAX_BET = 100; // fiches a giro a testa
export const COUNTDOWN = 20000; // in compagnia: tempo per puntare dopo la prima fiche
export const SPIN_TIME = 13000; // quanto dura il giro (la pallina gira 9-10 secondi, poi si vede il numero)
// i numeri nell'ordine della ruota europea (dallo zero in senso orario)
export const WHEEL = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22,
  18, 29, 7, 28, 12, 35, 3, 26
];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = n => (n === 0 ? 'verde' : RED.has(n) ? 'rosso' : 'nero');

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// puntate semplici e chance multiple: nome → numeri
const NAMED = {
  rosso: [...RED],
  nero: range(1, 36).filter(n => !RED.has(n)),
  pari: range(1, 36).filter(n => n % 2 === 0),
  dispari: range(1, 36).filter(n => n % 2 === 1),
  manque: range(1, 18),
  passe: range(19, 36),
  d1: range(1, 12),
  d2: range(13, 24),
  d3: range(25, 36),
  k1: range(1, 36).filter(n => n % 3 === 1), // colonne: k1 quella di 1, 4, 7…
  k2: range(1, 36).filter(n => n % 3 === 2),
  k3: range(1, 36).filter(n => n % 3 === 0)
};

// I numeri coperti da una puntata, o null se la puntata non esiste.
// n17 pieno; c17-20 cavallo (due numeri vicini, anche 0-1, 0-2, 0-3); t4 terzina (4, 5, 6; t0-1 = 0, 1, 2 e
// t0-2 = 0, 2, 3); q8 carré (8, 9, 11, 12; q0 = 0, 1, 2, 3); s4 sestina (da 4 a 9); più le chance di NAMED.
export function betNumbers(key) {
  if (typeof key !== 'string' || key.length > 8) return null;
  if (Object.hasOwn(NAMED, key)) return NAMED[key];
  let m = /^n(\d{1,2})$/.exec(key);
  if (m) return +m[1] <= 36 ? [+m[1]] : null;
  m = /^c(\d{1,2})-(\d{1,2})$/.exec(key);
  if (m) {
    const a = +m[1],
      b = +m[2];
    const ok =
      (a === 0 && b >= 1 && b <= 3) ||
      (a >= 1 && b === a + 3 && b <= 36) ||
      (a >= 1 && b === a + 1 && a % 3 !== 0 && b <= 36);
    return ok ? [a, b] : null;
  }
  if (key === 't0-1') return [0, 1, 2];
  if (key === 't0-2') return [0, 2, 3];
  m = /^t(\d{1,2})$/.exec(key);
  if (m) return +m[1] % 3 === 1 && +m[1] <= 34 ? range(+m[1], +m[1] + 2) : null;
  if (key === 'q0') return [0, 1, 2, 3];
  m = /^q(\d{1,2})$/.exec(key);
  if (m) {
    const a = +m[1];
    return a >= 1 && a % 3 !== 0 && a <= 32 ? [a, a + 1, a + 3, a + 4] : null;
  }
  m = /^s(\d{1,2})$/.exec(key);
  if (m) return +m[1] % 3 === 1 && +m[1] <= 31 ? range(+m[1], +m[1] + 5) : null;
  return null;
}
// quanto paga per 1 gettone (oltre a ridare la puntata): pieno 35, cavallo 17, terzina 11, carré 8, sestina 5,
// dozzina e colonna 2, semplici 1
export const payOf = key => {
  const n = betNumbers(key)?.length;
  return n ? 36 / n - 1 : 0;
};
// quanto torna indietro con questo numero uscito (puntata compresa) da {chiave: gettoni}
export function settle(bets, result) {
  let back = 0;
  for (const [key, amount] of Object.entries(bets || {}))
    if (betNumbers(key)?.includes(result)) back += amount * (payOf(key) + 1);
  return back;
}
export const betTotal = bets => Object.values(bets || {}).reduce((a, b) => a + b, 0);
