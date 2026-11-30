// Orologio comune del Lunapark (analisi Fable, area 12, M10): l'ora del server, non quella del telefono. Partenze delle
// giostre (dep), macchinine libere (claim), tiro, pugno, chioschi e giri della ruota usano tutti now(): con un
// telefono avanti o indietro di qualche minuto le giostre partono lo stesso insieme. L'app manda la differenza tra
// l'ora del server e quella del telefono (lunapark-peers, clock); nell'anteprima da sola resta 0.
let offset = 0;
export const now = () => Date.now() + offset;
export function setClock(ms) {
  if (Number.isFinite(ms) && Math.abs(ms) < 24 * 3600000) offset = ms;
}
