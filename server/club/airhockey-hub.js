// Air hockey della sala giochi (docs/air-hockey.md): la partita gira sul server della Lobby, come il calcio balilla
// (balilla-hub.js). Regole e fisica in public/airhockey-fisica.js. Due posti: 0 rosso (porta a x -), 1 blu (x +).
// Da soli si gioca contro il computer, che prende il posto vuoto; quando arriva il secondo giocatore si riparte da
// 0-0 in due. Gratis (scelta del proprietario, 6 dicembre 2026). Chi è vicino al tavolo manda «watch» ogni 3 secondi
// e riceve il tavolo 30 volte al secondo (il disco con la sua velocità, i piattelli, il punteggio, i suoni).
// Messaggio dal telefono: {type: 'airhockey', action: 'watch' | 'unwatch' | 'join' | 'leave' | 'input' | 'again',
// slot, x, y}. Risposta: {type: 'airhockey', t, slot, occupied, playing, game, ev}.
import { newGame, step, aim, computer, pack } from '../../public/airhockey-fisica.js';

const TICK = 33; // ms tra un messaggio e l'altro (30 al secondo); la fisica va a 120 passi al secondo (e dentro 600)
export const IDLE_STOP = 5 * 60000; // tavolo fermo dopo 5 minuti senza comandi
export const SEAT_GRACE = 20000; // chi è seduto e tace da tanto (rete caduta, app chiusa) libera il posto
const WATCH_GRACE = 12000; // chi guarda e non si fa più sentire non riceve più il tavolo
const AI_LEVEL = 0.6;

export class AirHockeyHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map(); // ws → {id, slot, seenAt}
    this.game = newGame();
    this.timer = null;
    this.lastInput = 0;
    this.events = [];
  }
  seated() {
    return [...this.viewers.values()].filter(v => v.slot >= 0);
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
      me = { id: id == null ? null : String(id), slot: -1, seenAt: now };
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
      // il primo al tavolo, o il secondo che arriva mentre si giocava contro il computer: partita nuova
      if (before === 0 || before === 1) this.game = newGame();
      this.lastInput = now;
      this.start();
      return this.broadcast();
    }
    if (me.slot < 0) return;
    if (b.action === 'input' && Number.isFinite(b.x) && Number.isFinite(b.y)) {
      aim(this.game, me.slot, b.x, b.y);
      this.lastInput = now;
      if (!this.timer) this.start();
    } else if (b.action === 'again' && this.game.phase === 'end') {
      this.game = newGame();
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
    // resta uno solo: il computer prende il posto e si continua; tavolo vuoto: si ferma e si azzera
    if (!this.seated().length) {
      this.stop();
      this.game = newGame();
    }
    this.broadcast();
  }
  start() {
    if (this.timer || !this.seated().length) return;
    let last = Date.now(),
      carry = 0;
    this.timer = setInterval(() => {
      const now = Date.now();
      this.sweep(now);
      if (!this.timer) return;
      if (now - this.lastInput > IDLE_STOP) return this.stop();
      carry += Math.min(0.12, (now - last) / 1000);
      last = now;
      const taken = new Set(this.seated().map(v => v.slot));
      while (carry >= 1 / 120) {
        for (const s of [0, 1]) if (!taken.has(s)) computer(this.game, s, AI_LEVEL);
        step(this.game, 1 / 120);
        carry -= 1 / 120;
      }
      this.events.push(...this.game.events.splice(0));
      this.broadcast();
    }, TICK);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  payload(slot, game, occupied, ev) {
    return `{"type":"airhockey","t":${Date.now()},"slot":${slot},"occupied":${occupied},"playing":${!!this.timer},"game":${game},"ev":${ev}}`;
  }
  send(ws, m) {
    try {
      ws.send(
        this.payload(
          m.slot,
          JSON.stringify(pack(this.game)),
          JSON.stringify(this.seated().map(v => v.slot)),
          '[]'
        )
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
        ws.send(this.payload(m.slot, game, occupied, ev));
      } catch {}
  }
}
