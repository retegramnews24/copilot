// Freccette della Lobby 3D (docs/freccette.md, «Il gioco»): il bersaglio e la partita sono in public/freccette-partita.js
// (la stessa logica la usa la pagina di prova); qui il premio a chi vince online: 5 gettoni nel vassoio della
// macchinetta del cambio, a ognuno della squadra che vince (scelta del proprietario, 19 dicembre 2026: come il bowling).
import { FreccetteHub as Bersaglio } from '../../public/freccette-partita.js';
import { prize, walletMessage, PRIZE_GETTONI } from './club-wallet.js';

export { SALTO, DOPO_TIRO, CAMBIO, MAX, PER_SQUADRA } from '../../public/freccette-partita.js';

export class FreccetteHub extends Bersaglio {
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
