// Ping pong della sala giochi in due (docs/ping-pong.md, «In due»). Due posti alle teste del tavolo: 0 dietro la testa
// verso x + (la mia metà nel telefono di chi ci sta), 1 dietro quella verso x -. Da soli si gioca contro il computer nel
// telefono, partite che non valgono (il server non fa niente); quando ci sono due persone parte la partita vera, a 7,
// gratis, e chi vince prende 5 gettoni nel vassoio della macchinetta del cambio (scelte del proprietario, 7 dicembre
// 2026). Batte per primo chi si è seduto prima, poi due battute a testa. Se uno va via la partita è annullata.
// Il server non muove la pallina: ogni telefono la fa volare da sé (il volo è sempre uguale, pingpong-tiro.js). Il
// server tiene punteggio e battuta, inoltra lancio e colpi a tutti quelli vicini al tavolo e giudica il colpo: dove
// rimbalza la prima volta (giusto, nella propria metà, fuori). Chi riceve dice lui se non l'ha presa (clic presto o
// tardi, niente clic): solo il suo telefono lo sa.
// Messaggio dal telefono: {type: 'pingpong', action: 'watch' | 'unwatch' | 'join' | 'leave' | 'lancio' | 'colpo' |
// 'perso' | 'again', slot, p, v, dt, f, why}. p e v (pallina al contatto e velocità) nelle coordinate del tavolo; dt:
// fra quanto la racchetta tocca la pallina (il clic arriva un po' prima del colpo).
// Risposta: {type: 'pingpong', t, slot, posti: [id | null, id | null], game: null | {score, serve, phase, winner, n},
// ev: [{n, e: 'via' | 'lancio' | 'colpo' | 'punto' | 'stop', ...}]}.
import { nuova, passo, F } from '../../public/lobby3d/pingpong-tiro.js';
import { prize, walletMessage, PRIZE_GETTONI } from './club-wallet.js';

export const PUNTI = 7; // partita a 7 (scelta del proprietario)
export const SEAT_GRACE = 20000; // chi è seduto e tace da tanto (rete caduta, app chiusa) libera il posto
const WATCH_GRACE = 12000; // chi guarda e non si fa più sentire non riceve più il tavolo
export const SILENZIO = 6000; // chi deve colpire e tace: punto all'altro (dopo il volo)
export const PAUSA = 800; // dopo un punto, prima della battuta (il telefono aspetta di più: 1,4 s)
const TICK = 100;

const r3 = x => Math.round(x * 1000) / 1000;
const vettore = (a, max) =>
  Array.isArray(a) && a.length === 3 && a.every(x => Number.isFinite(x) && Math.abs(x) <= max)
    ? a.map(r3)
    : null;

// dove rimbalza per prima la pallina colpita da «s»: { buono, t (s), why }
export function giudica(s, p, v) {
  const b = nuova(p, v),
    giusto = s === 0 ? 0 : 1; // il posto 0 sta dalla parte x +, manda la pallina nella metà x - (lato 0)
  for (let t = 0; t < 5; t += F.PASSO)
    for (const e of passo(b, F.PASSO)) {
      if (e.tipo === 'tavolo')
        return e.lato === giusto ? { buono: true, t } : { buono: false, t, why: 'rimbalzo nella sua metà' };
      if (e.tipo === 'terra') return { buono: false, t, why: 'fuori' };
    }
  return { buono: false, t: 5, why: 'fuori' };
}
// chi batte: due battute a testa, comincia «first»
export const battente = (score, first) =>
  Math.floor((score[0] + score[1]) / 2) % 2 === 0 ? first : 1 - first;

export class PingPongHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map(); // ws → {id, slot, at (quando si è seduto), seenAt}
    this.g = null; // la partita in due, solo con due persone sedute
    this.ev = [];
    this.timer = null;
  }
  seated() {
    return [...this.viewers.values()].filter(v => v.slot >= 0);
  }
  at(slot) {
    return this.seated().find(v => v.slot === slot) || null;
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
    if (b.action === 'leave') return this.leave(ws, now);
    if (b.action === 'unwatch') {
      if (me && me.slot < 0) this.viewers.delete(ws);
      return;
    }
    if (!me) {
      me = { id: id == null ? null : String(id), slot: -1, at: 0, seenAt: now };
      this.viewers.set(ws, me);
    }
    me.seenAt = now;
    if (b.action === 'watch') return this.send(ws, me);
    if (b.action === 'join') return this.join(ws, me, b.slot === 1 ? 1 : 0, now);
    const g = this.g;
    if (me.slot < 0 || !g) return;
    if (b.action === 'lancio' && g.phase === 'attesa' && g.serve === me.slot && now >= g.pausaFino) {
      g.phase = 'volo';
      g.expect = me.slot;
      g.deadline = now + 3000 + SILENZIO;
      this.evento({ e: 'lancio', s: me.slot });
    } else if (b.action === 'colpo' && g.phase === 'volo' && g.expect === me.slot) {
      const p = vettore(b.p, 4),
        v = vettore(b.v, 15),
        dt = Number.isFinite(b.dt) ? Math.max(0, Math.min(0.5, b.dt)) : 0;
      if (!p || !v) return;
      const s = me.slot,
        esito = giudica(s, p, v);
      // f: la gomma del colpo, «a» attacco (nera) o «d» difesa (rossa): gli altri vedono la racchetta girata
      this.evento({ e: 'colpo', s, p, v, dt: r3(dt), f: b.f === 'd' ? 'd' : 'a' });
      if (esito.buono) {
        g.expect = 1 - s;
        g.deadline = now + (dt + esito.t) * 1000 + 1500 + SILENZIO;
      } else {
        // il punto quando la pallina ci arriva davvero (sui telefoni vola ancora)
        g.phase = 'decidi';
        g.expect = -1;
        g.decide = { at: now + (dt + esito.t) * 1000, win: 1 - s, why: esito.why };
      }
    } else if (b.action === 'perso' && g.phase === 'volo' && g.expect === me.slot) {
      const why = ['presto', 'tardi', 'non presa', 'battuta'].includes(b.why) ? b.why : 'non presa';
      this.punto(1 - me.slot, why, now);
    } else if (b.action === 'again' && g.phase === 'fine') this.partita(now);
    this.broadcast();
  }
  join(ws, me, slot, now) {
    // la stessa persona da un'altra connessione (rete caduta): riprende il posto, la partita continua
    for (const [peer, v] of [...this.viewers])
      if (peer !== ws && v.slot >= 0 && me.id != null && v.id === me.id) {
        this.viewers.delete(peer);
        if (v.slot === slot) {
          Object.assign(me, { slot, at: v.at });
          return this.broadcast();
        }
        if (this.g) this.annulla();
      }
    if (me.slot === slot) return this.send(ws, me);
    if (this.at(slot)) {
      try {
        ws.send(JSON.stringify({ type: 'pingpong', no: 'occupato' }));
      } catch {}
      return this.send(ws, me);
    }
    if (me.slot >= 0 && this.g) this.annulla();
    me.slot = slot;
    me.at = now;
    // due persone: parte la partita vera
    if (this.at(1 - slot)) this.partita(now);
    this.broadcast();
  }
  partita(now = Date.now()) {
    const [a, b] = [this.at(0), this.at(1)];
    if (!a || !b) return;
    const first = a.at <= b.at ? 0 : 1; // batte per primo chi si è seduto prima (scelta del proprietario)
    this.g = { score: [0, 0], first, serve: first, phase: 'attesa', winner: -1, n: this.g?.n || 0 };
    this.g.pausaFino = now + PAUSA;
    this.evento({ e: 'via', first });
    this.start();
  }
  annulla() {
    this.g = null;
    this.evento({ e: 'stop' });
    this.stop();
  }
  punto(win, why, now = Date.now()) {
    const g = this.g;
    if (!g || (g.phase !== 'volo' && g.phase !== 'decidi')) return;
    g.score[win]++;
    g.expect = -1;
    g.decide = null;
    const fine = g.score[win] >= PUNTI;
    if (fine) {
      g.phase = 'fine';
      g.winner = win;
    } else {
      g.phase = 'attesa';
      g.serve = battente(g.score, g.first);
      g.pausaFino = now + PAUSA;
    }
    this.evento({ e: 'punto', s: win, why, score: [...g.score], ...(fine ? { fine: true } : {}) });
    if (fine) this.premio(win);
  }
  // 5 gettoni nel vassoio della macchinetta del cambio a chi vince; il saldo nuovo ai suoi collegamenti
  premio(win) {
    const id = this.at(win)?.id;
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
  leave(ws, now = Date.now()) {
    const me = this.viewers.get(ws);
    if (!me) return;
    this.viewers.delete(ws);
    if (me.slot < 0) return;
    // uno va via: partita annullata, chi resta torna al computer (partite che non valgono)
    if (this.g) this.annulla();
    this.broadcast(now);
  }
  tick(now = Date.now()) {
    this.sweep(now);
    const g = this.g;
    if (!g) return;
    if (g.phase === 'decidi' && g.decide && now >= g.decide.at) this.punto(g.decide.win, g.decide.why, now);
    else if (g.phase === 'volo' && now > g.deadline) this.punto(1 - g.expect, 'non presa', now);
    if (this.ev.length) this.broadcast();
  }
  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  evento(e) {
    if (this.g) e.n = ++this.g.n;
    this.ev.push(e);
  }
  stato() {
    const g = this.g;
    return g ? { score: g.score, serve: g.serve, phase: g.phase, winner: g.winner, n: g.n } : null;
  }
  payload(slot, ev) {
    const posti = [0, 1].map(s => this.at(s)?.id ?? null);
    return JSON.stringify({ type: 'pingpong', t: Date.now(), slot, posti, game: this.stato(), ev });
  }
  send(ws, m) {
    try {
      ws.send(this.payload(m.slot, []));
    } catch {}
  }
  broadcast() {
    const ev = this.ev.splice(0);
    for (const [ws, m] of this.viewers)
      try {
        ws.send(this.payload(m.slot, ev));
      } catch {}
  }
}
