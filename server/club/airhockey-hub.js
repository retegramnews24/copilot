// Air hockey della sala giochi (docs/air-hockey.md): la partita gira sul server della Lobby, come il calcio balilla
// (balilla-hub.js). Regole e fisica in public/airhockey-fisica.js. Due posti: 0 rosso (porta a x -), 1 blu (x +).
// Da soli si gioca contro il computer, che prende il posto vuoto; quando arriva il secondo giocatore si riparte da
// 0-0 in due. Gratis (scelta del proprietario, 6 dicembre 2026). Chi apre il tavolo sceglie se arrivare a 5, 7 o 10, e
// chi vince una partita in due prende 5 gettoni nel vassoio della macchinetta del cambio (26 dicembre 2026; contro il
// computer niente premio, come al ping pong). Chi è vicino al tavolo manda «watch» ogni 3 secondi
// e riceve il tavolo 30 volte al secondo (il disco con la sua velocità, i piattelli, il punteggio, i suoni).
// Messaggio dal telefono: {type: 'airhockey', action: 'watch' | 'unwatch' | 'join' | 'leave' | 'input' | 'again' |
// 'target', slot, x, y, n, target}. Risposta: {type: 'airhockey', t, slot, occupied, playing, scelta, next, k, ka, game,
// ev}: scelta = tocca a te scegliere i gol, next = i gol della prossima partita, k = il numero (n) dell'ultimo tuo
// comando arrivato e ka = da quanti ms (il telefono ci calcola l'anticipo, public/lobby3d/anticipo.js).
import { newGame, step, mano, computer, pack, TARGET, TARGETS } from '../../public/airhockey-fisica.js';
import { prize, walletMessage, PRIZE_GETTONI } from './club-wallet.js';

const TICK = 33; // ms tra un messaggio e l'altro (30 al secondo); la fisica va a 120 passi al secondo (e dentro 600)
export const IDLE_STOP = 5 * 60000; // tavolo fermo dopo 5 minuti senza comandi
export const SEAT_GRACE = 20000; // chi è seduto e tace da tanto (rete caduta, app chiusa) libera il posto
const WATCH_GRACE = 12000; // chi guarda e non si fa più sentire non riceve più il tavolo
const AI_LEVEL = 0.6;

export class AirHockeyHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map(); // ws → {id, slot, seenAt}
    this.target = TARGET; // i gol della prossima partita
    this.duo = null; // [id rosso, id blu]: partita in due che vale il premio
    this.game = newGame();
    this.timer = null;
    this.lastInput = 0;
    this.events = [];
  }
  seated() {
    return [...this.viewers.values()].filter(v => v.slot >= 0);
  }
  // chi si è seduto prima sceglie a quanti gol si arriva
  opener() {
    return this.seated().sort((a, b) => a.at - b.at)[0] || null;
  }
  puoScegliere(me) {
    const g = this.game;
    return me.slot >= 0 && this.opener() === me && (g.phase === 'end' || !(g.score[0] + g.score[1]));
  }
  scegli(target) {
    if (!TARGETS.includes(target)) return;
    this.target = target;
    if (this.game.phase !== 'end') this.game.target = target;
  }
  // partita nuova; vale il premio solo con due persone diverse sedute
  nuova() {
    this.game = newGame({ target: this.target });
    const ids = [0, 1].map(s => this.seated().find(v => v.slot === s)?.id ?? null);
    this.duo = ids[0] != null && ids[1] != null && ids[0] !== ids[1] ? ids : null;
  }
  // 5 gettoni nel vassoio della macchinetta del cambio a chi vince; il saldo nuovo ai suoi collegamenti
  premio(id) {
    if (!this.ctx) return;
    (async () => {
      const w = await this.ctx.blockConcurrencyWhile(() => prize(this.ctx, id, PRIZE_GETTONI));
      if (!w) return;
      for (const [ws, v] of this.viewers)
        if (v.id === id)
          try {
            ws.send(JSON.stringify(walletMessage(w)));
            ws.send(JSON.stringify({ type: 'airhockey', premio: PRIZE_GETTONI }));
          } catch {}
    })().catch(() => {});
  }
  sweep(now = Date.now()) {
    for (const [ws, v] of [...this.viewers]) {
      if (v.slot >= 0 && now - v.seenAt > SEAT_GRACE) this.leave(ws);
      else if (v.slot < 0 && now - v.seenAt > WATCH_GRACE) this.viewers.delete(ws);
    }
  }
  message(ws, id, b, now = Date.now()) {
    this.sweep(now);
    let me = this.viewers.get(ws);
    if (b.action === 'leave') return this.leave(ws);
    if (b.action === 'unwatch') {
      if (me && me.slot < 0) this.viewers.delete(ws);
      return;
    }
    if (!me) {
      me = { id: id == null ? null : String(id), slot: -1, at: 0, seenAt: now, k: 0, kt: 0 };
      this.viewers.set(ws, me);
    }
    me.seenAt = now;
    if (b.action === 'watch') return this.send(ws, me);
    if (b.action === 'join') {
      const slot = b.slot === 1 ? 1 : 0;
      const seated = this.seated();
      // la stessa persona da un'altra connessione (rete caduta): riprende il posto
      for (const [peer, v] of [...this.viewers])
        if (peer !== ws && v.slot >= 0 && me.id != null && v.id === me.id) {
          this.viewers.delete(peer);
          if (v.slot === slot) {
            me.slot = slot;
            me.at = v.at;
            this.broadcast();
            return;
          }
        }
      if (me.slot === slot) return this.send(ws, me);
      if (seated.some(v => v !== me && v.slot === slot)) {
        try {
          ws.send(JSON.stringify({ type: 'airhockey', no: 'occupato' }));
        } catch {}
        return this.send(ws, me);
      }
      const before = this.seated().filter(v => v !== me).length;
      me.slot = slot;
      me.at = now;
      if (!before) this.target = TARGETS.includes(b.target) ? b.target : TARGET;
      // il primo al tavolo, o il secondo che arriva mentre si giocava contro il computer: partita nuova
      this.nuova();
      this.lastInput = now;
      this.start();
      return this.broadcast();
    }
    if (me.slot < 0) return;
    if (b.action === 'input' && Number.isFinite(b.x) && Number.isFinite(b.y)) {
      const m = this.game.m[me.slot],
        fermo = Math.hypot(m.tx - b.x, m.ty - b.y) < 0.002;
      this.avanza(now); // il comando vale da quando arriva, non dal prossimo giro del server
      mano(this.game, me.slot, b.x, b.y, b.d / 1000);
      if (Number.isInteger(b.n)) {
        me.k = b.n;
        me.kt = now;
      }
      // col dito fermo il telefono ripete il comando per misurare la rete: non conta come giocare (IDLE_STOP)
      if (fermo) return;
      this.lastInput = now;
      if (!this.timer) this.start();
    } else if (b.action === 'target' && this.puoScegliere(me)) {
      this.scegli(b.target);
      this.broadcast();
    } else if (b.action === 'again' && this.game.phase === 'end') {
      this.nuova();
      this.lastInput = now;
      this.start();
      this.broadcast();
    }
  }
  leave(ws) {
    const me = this.viewers.get(ws);
    if (!me) return;
    this.viewers.delete(ws);
    if (me.slot < 0) return;
    this.duo = null; // chi resta continua col computer: niente premio
    // resta uno solo: il computer prende il posto e si continua; tavolo vuoto: si ferma e si azzera
    if (!this.seated().length) {
      this.stop();
      this.game = newGame();
    }
    this.broadcast();
  }
  // la partita fino ad adesso, a passi di 1/240 di secondo
  avanza(now = Date.now()) {
    if (!this.timer) return;
    this.resto += Math.min(0.12, (now - this.ultimo) / 1000);
    this.ultimo = now;
    const taken = new Set(this.seated().map(v => v.slot)),
      finita = this.game.phase === 'end';
    while (this.resto >= 1 / 240) {
      // il computer decide 120 volte al secondo, come prima
      if ((this.pari = !this.pari))
        for (const s of [0, 1]) if (!taken.has(s)) computer(this.game, s, AI_LEVEL);
      step(this.game, 1 / 240);
      this.resto -= 1 / 240;
    }
    this.events.push(...this.game.events.splice(0));
    if (!finita && this.game.phase === 'end' && this.duo) {
      this.premio(this.duo[this.game.winner]);
      this.duo = null;
    }
  }
  start() {
    if (this.timer || !this.seated().length) return;
    this.ultimo = Date.now();
    this.resto = 0;
    this.timer = setInterval(() => {
      const now = Date.now();
      this.sweep(now);
      if (!this.timer) return;
      if (now - this.lastInput > IDLE_STOP) return this.stop();
      this.avanza(now);
      this.broadcast();
    }, TICK);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  payload(m, game, occupied, ev) {
    const now = Date.now(),
      tuoi = m.k ? `"k":${m.k},"ka":${now - m.kt},` : '';
    return `{"type":"airhockey","t":${now},"slot":${m.slot},"scelta":${this.puoScegliere(m)},"next":${this.target},${tuoi}"occupied":${occupied},"playing":${!!this.timer},"game":${game},"ev":${ev}}`;
  }
  send(ws, m) {
    try {
      ws.send(
        this.payload(m, JSON.stringify(pack(this.game)), JSON.stringify(this.seated().map(v => v.slot)), '[]')
      );
    } catch {}
  }
  broadcast() {
    const game = JSON.stringify(pack(this.game)),
      occupied = JSON.stringify(this.seated().map(v => v.slot)),
      // suoni: al massimo i 6 più forti di questo giro
      ev = JSON.stringify(
        this.events
          .splice(0)
          .sort((a, b) => (b.power || 1) - (a.power || 1))
          .slice(0, 6)
          .map(e => ({ e: e.e, p: Math.round((e.power ?? 1) * 100) / 100, s: e.side ?? -1 }))
      );
    for (const [ws, m] of this.viewers)
      try {
        ws.send(this.payload(m, game, occupied, ev));
      } catch {}
  }
}
