// L'ora del server meno quella del telefono, per il Lunapark (analisi Fable, area 12, M10): il primo valore vale, poi
// si tiene il più alto (il messaggio arrivato più in fretta), salvo un salto di oltre 2 s (orologio del telefono
// cambiato). Un solo messaggio in ritardo non fa tornare indietro il parco: il salto in giù vale solo se lo
// confermano tre messaggi di fila (analisi Fable, area 13, R13). Prova: tests/orologio-server.test.mjs.
export function createServerClock(phoneNow = () => Date.now()) {
  let offset = null;
  let drops = 0;
  function note(serverNow) {
    if (!Number.isFinite(serverNow)) return;
    const d = serverNow - phoneNow();
    if (offset == null || d > offset) {
      offset = d;
      drops = 0;
    } else if (offset - d > 2000) {
      if (++drops >= 3) {
        offset = d;
        drops = 0;
      }
    } else drops = 0;
  }
  return { note, offset: () => offset };
}
