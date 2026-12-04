// Flipper dal vivo (docs/partite-dal-vivo.md): il server della Lobby non calcola niente, gira le fotografie della
// partita di chi gioca (public/flipper/live.js) a chi guarda quel tavolo da vicino (circa 9 m, scelta del
// proprietario: il telefono di chi guarda manda «pinball-watch» ogni 3 secondi solo da lì).
// Tutto in memoria, niente scritture: chi arriva a partita iniziata riceve subito l'ultima fotografia del tavolo.
// Se il server va a riposo si perde l'elenco di chi guarda, che si rifà al «pinball-watch» seguente.
import { validLive, LIVE_STALE } from '../../public/flipper/live.js';

export const WATCH_FOR = 8000; // chi guarda e non si fa sentire da tanto esce dall'elenco
export const LIVE_GAP = 38; // al massimo circa 26 fotografie al secondo a testa (il telefono ne manda 20)
const STATION = { gp: 'flipper', gt: 'flipper-gt' };

function send(ws, text) {
  try {
    ws.send(text);
  } catch {}
}

export class PinballLive {
  constructor() {
    this.watchers = new Map(); // collegamento → { table, at }
    this.last = { gp: null, gt: null }; // ultima fotografia di ogni tavolo: { from, text, at }
    this.sentAt = new WeakMap();
  }
  // b: {type: 'pinball-watch', table, off?} oppure {type: 'pinball-live', table, s} / {…, end: true}
  message(ws, a, b, now = Date.now()) {
    const table = b.table === 'gt' || b.table === 'gp' ? b.table : null;
    if (!table || !a?.inClub || a.closed) return;
    if (b.type === 'pinball-watch') {
      if (b.off === true) {
        this.watchers.delete(ws);
        return;
      }
      const was = this.watchers.get(ws);
      this.watchers.set(ws, { table, at: now });
      const last = this.last[table];
      // appena arrivato vicino al tavolo: la partita com'è adesso
      if ((!was || was.table !== table) && last && now - last.at < LIVE_STALE) send(ws, last.text);
      return;
    }
    if (b.type !== 'pinball-live') return;
    const from = String(a.user?.id ?? ''),
      last = this.last[table];
    // partita finita o lasciata: chi guarda torna subito al tavolo in attesa
    if (b.end === true) {
      if (a.clubPose?.station !== STATION[table] && last?.from !== from) return;
      if (last?.from === from) this.last[table] = null;
      this.relay(table, ws, JSON.stringify({ type: 'pinball-live', table, from, end: true }), now);
      return;
    }
    // solo chi sta giocando a quel tavolo (posa del flipper), non più spesso di LIVE_GAP
    if (a.clubPose?.station !== STATION[table]) return;
    if (now - (this.sentAt.get(ws) || 0) < LIVE_GAP || !validLive(b.s)) return;
    this.sentAt.set(ws, now);
    const text = JSON.stringify({ type: 'pinball-live', table, from, s: b.s });
    this.last[table] = { from, text, at: now };
    this.relay(table, ws, text, now);
  }
  relay(table, from, text, now) {
    for (const [ws, w] of this.watchers) {
      if (now - w.at > WATCH_FOR) this.watchers.delete(ws);
      else if (ws !== from && w.table === table) send(ws, text);
    }
  }
  leave(ws) {
    this.watchers.delete(ws);
  }
}
