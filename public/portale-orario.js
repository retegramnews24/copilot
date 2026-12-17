// Portale e scivolo (docs/portale.md): quando si apre il portale nella Lobby 3D. Lo calcolano allo stesso modo i
// telefoni e il server, dall'ora, senza timer: il tempo è diviso in turni di 6,5 minuti; in ogni turno il portale si
// apre una volta, dopo 0-3,5 minuti dall'inizio del turno (così tra un'apertura e l'altra passano da 3 a 10 minuti),
// e resta aperto al massimo un minuto se nessuno ci entra. Il server fa solo da arbitro: chi entra per primo
// (server/club/club-portale.js).
export const TURNO = 390000;
export const RITARDO_MAX = 210000;
export const APERTO = 60000;

// numero a caso da 0 a 1, sempre lo stesso per lo stesso turno k e la stessa domanda (mulberry32 con un seme misto)
export function caso(k, domanda = 0) {
  let a = (Math.imul(k | 0, 0x9e3779b1) ^ Math.imul(domanda + 1, 0x85ebca6b)) >>> 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// il portale del turno k: quando si apre e si chiude (millisecondi come Date.now()), se sul pavimento o su un muro
// e quale posto dell'elenco (numeri da 0 a 1: l'elenco dei posti sta nel telefono, public/lobby3d/scivolo-posti.js)
export function evento(k) {
  const inizio = k * TURNO + Math.floor(caso(k, 0) * RITARDO_MAX);
  return { k, inizio, fine: inizio + APERTO, muro: caso(k, 2) < 0.4, posto: caso(k, 1) };
}

// il portale aperto adesso, o null
export function eventoAdesso(now = Date.now()) {
  const e = evento(Math.floor(now / TURNO));
  return now >= e.inizio && now < e.fine ? e : null;
}
