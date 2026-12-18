// Bowling della Lobby 3D (docs/bowling.md, «Il gioco»): la sala e la partita sono in public/bowling-partita.js (la
// stessa logica la usa la pagina di prova col server finto); qui il premio a chi vince: 5 gettoni nel vassoio della
// macchinetta del cambio, a ognuno della squadra che vince (scelta del proprietario, 18 dicembre 2026).
import { BowlingHub as Sala } from '../../public/bowling-partita.js';
import { prize, walletMessage, PRIZE_GETTONI } from './club-wallet.js';

export { SALTO, DOPO_TIRO, PISTE, MAX, PER_SQUADRA } from '../../public/bowling-partita.js';

export class BowlingHub extends Sala {
  // il saldo nuovo ai collegamenti di chi ha vinto
  premio(id) {
    if (!id || !this.ctx) return;
    (async () => {
      const w = await this.ctx.blockConcurrencyWhile(() => prize(this.ctx, id, PRIZE_GETTONI));
      if (!w) return;
      const msg = JSON.stringify(walletMessage(w));
      for (const [ws, v] of this.viewers)
        if (v.id === id)
          try {
            ws.send(msg);
          } catch {}
    })().catch(() => {});
  }
}
