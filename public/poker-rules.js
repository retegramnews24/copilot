// Regole del poker della sala segreta (docs/poker.md), uguali per il server (server/club/club-poker.js, col torneo in
// poker-torneo.js) e per la Lobby 3D (lobby3d/poker.js). Scelte del proprietario, 8 dicembre 2026: torneo di Texas
// Hold'em senza limite tra sole persone, da 2 a 6 ai 6 posti del tavolo; iscrizione in BTN scelta dal primo che si
// siede (1, 5, 10 o 20), 200 fiches di torneo a testa, tutto il premio al vincitore; parte quando tutti gli iscritti
// (almeno 2) sono «Pronto»; bui da 1 e 2 che raddoppiano ogni 10 minuti; un rientro a testa nei primi 20 minuti;
// 45 secondi per decidere (poi «check» o lascia); chi si alza o chiude l'app resta in gioco assente.
// Deciso da Claude (da confermare): 5 secondi tra una mano e l'altra, iscrizione solo coi BTN del saldo, in due il
// bottone fa il piccolo buio, a pari merito il piatto si divide e la fiche che avanza va al primo a sinistra del bottone.
import { RANKS, SUITS, isRed, cardName } from './blackjack-rules.js?v=b75a9bb4c6';
export { RANKS, SUITS, isRed, cardName };

export const SEATS = 6;
export const QUOTE = [1, 5, 10, 20]; // BTN dell'iscrizione, la sceglie il primo
export const START = 200; // fiches di torneo a testa (anche al rientro)
export const LIVELLO = 10 * 60000; // i bui raddoppiano ogni 10 minuti
export const RIENTRO = 20 * 60000; // nei primi 20 minuti chi finisce le fiches può rientrare una volta
export const TURNO = 45000; // tempo per decidere
export const PAUSA = 5000; // dopo la fine di una mano (carte scoperte e vincite), poi la mano dopo
export const FINE_TORNEO = 20000; // il vincitore resta sul tavolo, poi si torna alle iscrizioni
export const DEAL_STEP = 250; // ms tra una carta e l'altra quando si danno le carte coperte
export const BOARD_STEP = 900; // ms tra le carte comuni quando si girano tutte (tutti all-in)
export const CHIPS = [1, 5, 10, 25]; // le fiches della roulette e del blackjack

// bui del livello (0 = il primo): 1 e 2, poi 2 e 4, 4 e 8…
export const bui = livello => [2 ** livello, 2 ** (livello + 1)];
export const livelloDa = (inizio, now) => (inizio ? Math.max(0, Math.floor((now - inizio) / LIVELLO)) : 0);

// ---------- valore delle mani ----------
// carte: numeri da 0 a 51 come al blackjack (seme = floor(c / 13), c % 13: 0 asso, 1-9 dal 2 al 10, 10 J, 11 Q, 12 K);
// qui il valore va da 2 a 14 (l'asso è 14, e 1 nella scala A-2-3-4-5)
export const valore = c => (c % 13 === 0 ? 14 : (c % 13) + 1);
const seme = c => Math.floor(c / 13) % 4;
const NOMI_VALORE = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const CATEGORIE = [
  'Carta alta',
  'Coppia',
  'Doppia coppia',
  'Tris',
  'Scala',
  'Colore',
  'Full',
  'Poker',
  'Scala colore'
];
// il punteggio di 5 valori già in ordine di importanza: più alto vince
const punti = (cat, vals) => vals.reduce((t, v) => t * 15 + v, cat);
// la scala più alta dentro una lista di valori (con l'asso anche sotto), o 0
function scala(vals) {
  const ci = new Set(vals);
  if (ci.has(14)) ci.add(1);
  for (let top = 14; top >= 5; top--) {
    let ok = true;
    for (let v = top; v > top - 5; v--) if (!ci.has(v)) ok = false;
    if (ok) return top;
  }
  return 0;
}
// la mano migliore con 5 delle carte date (da 5 a 7): {punti, cat, nome, cinque}
export function valuta(carte) {
  const cs = [...carte].sort((a, b) => valore(b) - valore(a));
  // colore: 5 o più dello stesso seme
  const perSeme = [[], [], [], []];
  for (const c of cs) perSeme[seme(c)].push(c);
  const col = perSeme.find(s => s.length >= 5);
  if (col) {
    const top = scala(col.map(valore));
    if (top) {
      const cinque = [];
      for (let v = top; v > top - 5; v--) cinque.push(col.find(c => valore(c) === (v === 1 ? 14 : v)));
      return {
        punti: punti(8, [top, 0, 0, 0, 0]),
        cat: 8,
        nome: top === 14 ? 'Scala reale' : 'Scala colore al ' + NOMI_VALORE[top],
        cinque
      };
    }
  }
  // gruppi dello stesso valore: i più numerosi prima, a parità i più alti
  const gruppi = new Map();
  for (const c of cs) gruppi.set(valore(c), [...(gruppi.get(valore(c)) || []), c]);
  const g = [...gruppi.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]);
  const resto = (usati, n) => cs.filter(c => !usati.includes(c)).slice(0, n);
  const nv = v => NOMI_VALORE[v];
  if (g[0][1].length === 4) {
    const cinque = [...g[0][1], ...resto(g[0][1], 1)];
    return { punti: punti(7, cinque.map(valore)), cat: 7, nome: 'Poker di ' + nv(g[0][0]), cinque };
  }
  if (g[0][1].length === 3 && g[1]?.[1].length >= 2) {
    const cinque = [...g[0][1], ...g[1][1].slice(0, 2)];
    return {
      punti: punti(6, cinque.map(valore)),
      cat: 6,
      nome: 'Full di ' + nv(g[0][0]) + ' e ' + nv(g[1][0]),
      cinque
    };
  }
  if (col) {
    const cinque = col.slice(0, 5);
    return {
      punti: punti(5, cinque.map(valore)),
      cat: 5,
      nome: 'Colore al ' + nv(valore(cinque[0])),
      cinque
    };
  }
  const top = scala(cs.map(valore));
  if (top) {
    const cinque = [];
    for (let v = top; v > top - 5; v--) cinque.push(cs.find(c => valore(c) === (v === 1 ? 14 : v)));
    return { punti: punti(4, [top, 0, 0, 0, 0]), cat: 4, nome: 'Scala al ' + nv(top), cinque };
  }
  if (g[0][1].length === 3) {
    const cinque = [...g[0][1], ...resto(g[0][1], 2)];
    return { punti: punti(3, cinque.map(valore)), cat: 3, nome: 'Tris di ' + nv(g[0][0]), cinque };
  }
  if (g[0][1].length === 2 && g[1]?.[1].length === 2) {
    const due = [...g[0][1], ...g[1][1]];
    const cinque = [...due, ...resto(due, 1)];
    return {
      punti: punti(2, cinque.map(valore)),
      cat: 2,
      nome: 'Doppia coppia, ' + nv(g[0][0]) + ' e ' + nv(g[1][0]),
      cinque
    };
  }
  if (g[0][1].length === 2) {
    const cinque = [...g[0][1], ...resto(g[0][1], 3)];
    return { punti: punti(1, cinque.map(valore)), cat: 1, nome: 'Coppia di ' + nv(g[0][0]), cinque };
  }
  const cinque = cs.slice(0, 5);
  return { punti: punti(0, cinque.map(valore)), cat: 0, nome: 'Carta alta ' + nv(valore(cinque[0])), cinque };
}

// mazzo nuovo mescolato (rand(n): intero a caso da 0 a n-1)
export function nuovoMazzo(rand) {
  const m = Array.from({ length: 52 }, (_, i) => i);
  for (let i = m.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [m[i], m[j]] = [m[j], m[i]];
  }
  return m;
}

// ---------- piatti ----------
// messe: {posto: fiches messe in tutta la mano}; vivi: i posti che non hanno lasciato. Restituisce i piatti, dal
// principale ai laterali: [{tot, chi: [posti che lo possono vincere]}], e la parte non chiamata (reso: {posto, f}) che
// torna a chi l'ha puntata.
export function piatti(messe, vivi) {
  const tutti = Object.entries(messe)
    .map(([k, f]) => [Number(k), f])
    .filter(([, f]) => f > 0);
  let reso = null;
  const ordinati = [...tutti].sort((a, b) => b[1] - a[1]);
  if (ordinati.length && (ordinati.length === 1 || ordinati[0][1] > ordinati[1][1])) {
    const f = ordinati[0][1] - (ordinati[1]?.[1] || 0);
    reso = { posto: ordinati[0][0], f };
  }
  const m = Object.fromEntries(tutti);
  if (reso) m[reso.posto] -= reso.f;
  const livelli = [...new Set(Object.values(m).filter(f => f > 0))].sort((a, b) => a - b);
  const out = [];
  let prima = 0;
  for (const L of livelli) {
    let tot = 0;
    for (const f of Object.values(m)) tot += Math.max(0, Math.min(f, L) - prima);
    const chi = vivi.filter(k => (m[k] || 0) >= L);
    if (tot > 0) {
      // un piatto che nessuno ancora in gioco può vincere (non dovrebbe capitare) va in quello di prima
      if (!chi.length && out.length) out[out.length - 1].tot += tot;
      else if (chi.length) {
        const ultimo = out[out.length - 1];
        // stessi giocatori del piatto di prima: è lo stesso piatto
        if (ultimo && ultimo.chi.length === chi.length && ultimo.chi.every(k => chi.includes(k)))
          ultimo.tot += tot;
        else out.push({ tot, chi });
      }
    }
    prima = L;
  }
  return { piatti: out, reso };
}

// ---------- le mosse (per i tasti del telefono e per il server) ----------
// m: la mano dal punto di vista pubblico ({puntate, alto, minRilancio, agito}), k il posto, fiches quelle che ha
export function mosse(m, k, fiches) {
  const mia = m.puntate?.[k] || 0;
  const daPagare = Math.max(0, (m.alto || 0) - mia);
  const max = mia + fiches; // tutto (all-in), come puntata totale del giro
  const puoRilanciare = !m.agito?.[k] && max > (m.alto || 0);
  const minimo = Math.min(max, (m.alto || 0) + (m.minRilancio || 0));
  return {
    check: daPagare === 0,
    chiama: daPagare > 0 ? Math.min(daPagare, fiches) : 0,
    rilancio: puoRilanciare ? { min: minimo, max } : null,
    // con (m.alto || 0) === 0 è una puntata, se no un rilancio
    punta: !(m.alto > 0)
  };
}
