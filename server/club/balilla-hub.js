// Calcio balilla della Lobby 3D: la partita online gira sul server della Lobby.
// Regole e fisica in public/lobby3d/balilla-rules.js (le stesse del telefono), decisioni in docs/balilla.md.
// Chi guarda o gioca è segnato anche nella connessione (attachment.balilla): se il server va in pausa
// (ibernazione) la lista si ricostruisce da lì, così chi era seduto al tavolo non perde il posto.
import {
  rows,
  newField,
  simulate,
  throwIn,
  comanda,
  swapSides,
  tuneField,
  packBallRods,
  TARGETS
} from '../../public/lobby3d/balilla-rules.js';
import { enterGame, readWallet, walletMessage } from './club-wallet.js';

const TICK = 33; // ms tra un aggiornamento e l'altro (30 al secondo)
export const IDLE_STOP = 5 * 60000; // tavolo fermo dopo 5 minuti senza comandi
// Il telefono di chi è seduto manda "watch" ogni 3 secondi. Se tace da PAUSE la partita si ferma (app nascosta,
// rete caduta) e nessuno segna contro chi non c'è; se tace da SEAT_GRACE il posto si libera (prima restava
// occupato da un collegamento morto). Chi si alza e torna entro SEAT_GRACE ritrova il punteggio.
export const PAUSE = 6000,
  SEAT_GRACE = 30000,
  TAKEOVER = 4000; // la connessione vecchia della stessa persona cede il posto solo se tace da tanto
const SOUNDS = ['kick', 'rail', 'goal', 'stop', 'throw', 'post'];
const round = v => Math.round(v * 1000) / 1000;
// Solo quello che serve per disegnare il tavolo, con i numeri arrotondati (messaggi più leggeri).
export function publicField(f) {
  return {
    hit: f.hit,
    sound: f.sound,
    power: round(f.power || 0),
    phase: f.phase,
    ...(f.practice && { tuning: f.tuning }),
    thrower: f.thrower,
    wait: round(Math.max(0, f.wait)),
    target: f.target,
    bestOf: f.bestOf,
    games: f.games,
    gameNo: f.gameNo,
    score: f.score,
    finished: f.finished,
    ...packBallRods(f) // palla e aste in numeri interi (il telefono li rilegge con readField)
  };
}

export class BalillaHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map();
    this.mode = 2;
    this.field = newField();
    this.swap = 0;
    this.timer = null;
    this.restored = false;
    this.last = '';
  }
  // Dopo un'ibernazione: rimette in lista chi guardava o era seduto (dalle connessioni ancora aperte).
  restore() {
    if (this.restored) return;
    this.restored = true;
    for (const ws of this.ctx?.getWebSockets?.() ?? []) {
      let a;
      try {
        a = ws.deserializeAttachment();
      } catch {
        continue;
      }
      if (a?.kind !== 'lobby' || a.closed || !a.inClub || !a.balilla || this.viewers.has(ws)) continue;
      const id = a.memberId || a.user?.id || null;
      const seated = this.seated();
      let slot = Number.isInteger(a.balilla.slot) ? a.balilla.slot : -1;
      if (slot >= 0 && !seated.length) {
        this.mode = a.balilla.mode === 4 ? 4 : 2;
        this.field = newField({ bar: a.balilla.bar, target: a.balilla.target, bestOf: a.balilla.bestOf });
      }
      if (slot > 3 || (!this.field.bar && this.mode === 2 && slot % 2) || seated.some(v => v.slot === slot))
        slot = -1;
      this.viewers.set(ws, { id, slot, local: false, seenAt: Date.now() });
    }
    if (this.field.bar) this.updateBar();
    this.paid = this.seated().length > 0; // chi era seduto aveva già pagato la partita
  }
  remember(ws, member) {
    try {
      const a = ws.deserializeAttachment() || {};
      a.balilla = member
        ? {
            slot: member.slot,
            bar: this.field.bar,
            mode: this.mode,
            target: this.field.target,
            bestOf: this.field.bestOf
          }
        : null;
      ws.serializeAttachment(a);
    } catch {}
  }
  seated() {
    return [...this.viewers.values()].filter(v => v.slot >= 0);
  }
  // al tavolo del bar: c'è un compagno dallo stesso lato (allora ognuno ha la sua coppia di aste)
  mate(member) {
    return this.seated().some(v => v !== member && v.slot >> 1 === member.slot >> 1);
  }
  // Qualcuno gioca al tavolo contro il computer o sullo stesso telefono: online non ci si siede.
  // occupato da una partita sul telefono: vale finché chi l'ha dichiarato si fa sentire (il telefono manda "watch"
  // ogni 3 secondi); prima restava occupato per sempre, finché la persona restava collegata
  busy() {
    const now = Date.now();
    return [...this.viewers.values()].some(v => v.local && now - (v.seenAt || 0) < 15000);
  }
  // Posti tenuti da telefoni che non si fanno sentire da SEAT_GRACE: si liberano.
  sweep(now = Date.now()) {
    for (const [ws, v] of [...this.viewers])
      if (v.slot >= 0 && now - (v.seenAt || 0) > SEAT_GRACE) this.leave(ws);
  }
  // qualcuno seduto tace da PAUSE: partita ferma finché torna
  paused(now = Date.now()) {
    return this.seated().some(v => now - (v.seenAt || 0) > PAUSE);
  }
  message(ws, id, b) {
    this.restore();
    const sender = this.viewers.get(ws);
    if (sender) sender.seenAt = Date.now();
    this.sweep();
    if (b.action === 'leave') return this.leave(ws);
    let member = this.viewers.get(ws);
    if (!member) {
      if (b.action !== 'watch') return;
      member = { id, slot: -1, local: false, seenAt: Date.now() };
      this.viewers.set(ws, member);
      this.remember(ws, member);
      return this.send(ws, member);
    }
    member.seenAt = Date.now();
    // chi è seduto e muove o rimette la pallina: il tavolo riparte se si era fermato per inattività
    // (con le aste ferme il telefono ripete il comando per misurare la rete: quello non conta)
    const comando = b.action === 'input' && [b.pair, b.slide, b.angle].join(),
      ripetuto = comando && comando === member.comando;
    if (comando) {
      member.comando = comando;
      if (Number.isInteger(b.n)) {
        member.k = b.n;
        member.kt = Date.now();
      }
    }
    if (member.slot >= 0 && ((comando && !ripetuto) || b.action === 'ready')) {
      this.lastInput = Date.now();
      if (!this.timer && !this.field.finished) this.start();
    }
    if (b.action === 'practice-sound') {
      // suoni di una partita sul telefono (computer, stesso telefono): li sentono anche gli altri vicini al tavolo
      const now = Date.now();
      if (this.timer || now - (member.lastSound ?? 0) < 90 || !SOUNDS.includes(b.sound)) return;
      member.lastSound = now;
      const text = JSON.stringify({
        type: 'balilla',
        sound: b.sound,
        power: Math.max(0, Math.min(1, Number(b.power) || 0.5))
      });
      for (const [peer] of this.viewers)
        if (peer !== ws)
          try {
            peer.send(text);
          } catch {}
      return;
    }
    if (b.action === 'watch') return this.send(ws, member);
    if (b.action === 'local') {
      const on = b.on === true && !this.seated().length;
      if (member.local !== on) {
        member.local = on;
        this.broadcast(true);
      } else this.send(ws, member);
      return;
    }
    if (b.action === 'join') {
      if (member.slot >= 0) return;
      // Ricollegato con una connessione nuova (rete caduta un attimo): la vecchia, ormai morta, teneva ancora il
      // posto e da qui si era solo spettatori (aste ferme, rilancio ignorato). La persona riprende il suo posto.
      // Solo se la connessione vecchia tace da TAKEOVER: con la stessa persona al tavolo da due dispositivi vivi
      // (telefono e computer) i due non si rubano il posto a vicenda. Se la vecchia era dall'altro lato, esce come si
      // deve (aste ferme, avviso agli altri).
      if (id != null)
        for (const [peer, other] of [...this.viewers])
          if (peer !== ws && other.id === id && Date.now() - (other.seenAt || 0) > TAKEOVER) {
            const slot = other.slot;
            if (slot >= 0 && (b.slot === slot || (this.field.bar && (b.slot & 2) === (slot & 2)))) {
              this.viewers.delete(peer);
              this.remember(peer, null);
              member.slot = slot;
              this.remember(ws, member);
              if (this.field.bar) this.updateBar();
              else this.start();
              this.broadcast(true);
              return;
            }
            this.leave(peer);
          }
      const occupied = this.seated();
      // tavolo del bar: da soli ci si allena, poi 1 contro 1, 2 contro 1, 2 contro 2. Chi arriva prende il posto libero del
      // suo lato (il primo comanda tutte le aste del lato, con un compagno ognuno ha la sua coppia)
      let slot = b.slot;
      if (
        (this.field.bar || !occupied.length) &&
        b.bar === true &&
        Number.isInteger(slot) &&
        slot >= 0 &&
        slot <= 3
      ) {
        const side = slot & 2,
          taken = s => occupied.some(v => v.slot === s);
        slot = !taken(side) ? side : !taken(side + 1) ? side + 1 : -1;
      }
      if (!occupied.length && !this.busy()) {
        // chi apre il tavolo sceglie 1 contro 1 o 2 contro 2, i gol e se è secca o al meglio di 3
        this.mode = b.mode === 4 ? 4 : 2;
        this.field = newField({
          bar: b.bar === true && this.mode === 2,
          target: TARGETS.includes(b.target) ? b.target : 5,
          bestOf: b.bestOf === 3 ? 3 : 1
        });
        this.swap = this.field.swap;
        this.paid = false;
      }
      if (
        this.busy() ||
        !Number.isInteger(slot) ||
        slot < 0 ||
        slot > 3 ||
        (!this.field.bar && this.mode === 2 && slot % 2) ||
        occupied.some(v => v.slot === slot || v.id === id) ||
        (!this.field.bar && b.mode !== this.mode)
      )
        return this.send(ws, member);
      member.slot = slot;
      this.remember(ws, member);
      if (this.field.bar) this.updateBar();
      else if (occupied.length + 1 === this.mode) this.start();
      this.broadcast(true);
      // la partita la paga uno solo: chi si siede al tavolo vuoto; chi arriva dopo gioca gratis
      if (!this.paid) {
        this.paid = true;
        this.charge(ws, member, true).then(ok => {
          if (ok || this.viewers.get(ws) !== member) return;
          this.paid = false;
          if (member.slot >= 0) this.leave(ws);
        });
      }
    } else if (b.action === 'tune' && member.slot >= 0 && this.field.practice) {
      tuneField(this.field, b.values);
      this.broadcast(true);
    } else if (b.action === 'ready' && member.slot >= 0 && this.timer) {
      // rimessa: la fa partire chi deve rimettere (nel 2 contro 2 uno qualsiasi dei due)
      if (this.field.practice) {
        this.field.thrower = member.slot >> 1;
        this.field.phase = 'throw';
      }
      // al tavolo del bar la pallina la fa uscire dal buco chiunque sia seduto (Spazio o tocco al centro), anche dopo
      // un gol: prima solo chi doveva rimettere, e gli altri premevano senza che succedesse niente
      if (
        (this.field.practice || this.field.bar || Math.floor(member.slot / 2) === this.field.thrower) &&
        throwIn(this.field, Math.random, b.pair === 0 ? 0 : 1)
      )
        this.broadcast(true);
    } else if (
      b.action === 'input' &&
      member.slot >= 0 &&
      Number.isFinite(b.slide) &&
      Number.isFinite(b.angle)
    ) {
      this.avanza(); // il comando vale da quando arriva, non dal prossimo giro del server
      const team = Math.floor(member.slot / 2),
        mate = this.field.bar && this.mate(member),
        pair = this.mode === 4 || mate ? member.slot % 2 : b.pair === 0 ? 0 : 1;
      // da soli sul proprio lato si comanda una coppia alla volta: l'altra resta dov'è
      if (this.field.bar && !mate) {
        rows.forEach((row, i) => {
          if (row.team !== team || row.attack === pair) return;
          const rod = this.field.rods[i];
          rod.tShift = rod.shift / row.travel;
          rod.tAngle = rod.angle;
        });
      }
      comanda(this.field, team, pair, b.slide, b.angle, b.d / 1000);
    } else if (member.slot >= 0 && b.action === 'again' && this.field.finished && !this.charging) {
      // nuova partita a partita finita (il punteggio non si azzera più a metà: niente comando «reset»).
      // Un gettone solo, di chi la chiede (scelta del proprietario, 30 novembre 2026: come un balilla vero); senza
      // gettoni la partita non riparte e il telefono mostra INSERT COIN
      this.charging = true;
      this.charge(ws, member).then(ok => {
        this.charging = false;
        if (!ok || !this.field.finished || !this.seated().length) return;
        this.field = newField({
          bar: this.field.bar,
          target: this.field.target,
          bestOf: this.field.bestOf,
          tuning: this.field.tuning
        });
        this.paid = true;
        if (this.field.bar) this.updateBar();
        this.swap = this.field.swap;
        this.start();
        this.broadcast(true);
      });
    }
  }
  // Il gettone della partita lo scala il server (consuma quello messo dal telefono, se c'è, oppure scala lui un
  // gettone; analisi Fable, area 12, M4). Risponde true se pagato; senza gettoni il telefono riceve INSERT COIN
  // (messaggio del balilla con coin: true; out: true = ti sei appena seduto e ti alzi), con il gettone il saldo nuovo.
  charge(ws, member, out = false) {
    if (!this.ctx?.storage || typeof this.ctx.blockConcurrencyWhile !== 'function' || member.id == null)
      return Promise.resolve(true);
    return this.ctx
      .blockConcurrencyWhile(async () => {
        const ok = await enterGame(this.ctx, member.id, 'balilla');
        const w = ok ? await readWallet(this.ctx, { user: { id: member.id } }) : null;
        return { ok, w };
      })
      .then(({ ok, w }) => {
        try {
          ws.send(JSON.stringify(ok ? walletMessage(w) : { type: 'balilla', coin: true, out }));
        } catch {}
        return ok;
      })
      .catch(() => false);
  }
  // Cambio campo tra una partita e l'altra (2 contro 2): ognuno passa dall'altra parte del tavolo.
  changeSides() {
    swapSides(this.field);
    for (const [ws, m] of this.viewers)
      if (m.slot >= 0) {
        m.slot ^= 2;
        this.remember(ws, m);
      }
  }
  // Il punteggio conta quando ci sono giocatori su tutti e due i lati; se uno va via la partita resta com'è (punteggio
  // compreso) e i gol tornano a contare appena qualcuno si risiede. Si riparte da zero solo a tavolo vuoto.
  updateBar() {
    const seated = this.seated(),
      sides = new Set(seated.map(v => v.slot >> 1));
    const was = this.field.practice;
    this.field.practice = sides.size < 2;
    if (this.field.practice && seated.length) this.field.thrower = seated[0].slot >> 1;
    else if (was && !this.field.practice) tuneField(this.field);
    if (seated.length) this.start();
  }
  // la partita fino ad adesso, a passi di 1/240 di secondo
  avanza(now = Date.now()) {
    if (!this.timer || this.paused(now)) return;
    this.resto += Math.min(0.12, (now - this.ultimo) / 1000);
    this.ultimo = now;
    while (this.resto >= 1 / 240) {
      simulate(this.field, 1 / 240);
      this.resto -= 1 / 240;
    }
  }
  start() {
    if (this.timer || (this.field.bar ? !this.seated().length : this.seated().length !== this.mode)) return;
    this.ultimo = Date.now();
    this.resto = 0;
    this.lastInput = Math.max(this.lastInput || 0, this.ultimo);
    this.timer = setInterval(() => {
      const now = Date.now();
      this.sweep(now);
      if (!this.timer) return;
      if (this.paused(now)) {
        this.ultimo = now;
        this.resto = 0;
        this.broadcast();
        return;
      }
      // 5 minuti senza comandi da chi è seduto: il tavolo si ferma (prima girava 30 volte al secondo per sempre e
      // l'oggetto Lobby non andava mai a riposo); riparte al primo comando
      if (now - this.lastInput > IDLE_STOP) {
        this.stop();
        return;
      }
      this.avanza(now);
      if (this.field.swap !== this.swap) {
        this.swap = this.field.swap;
        if (this.mode === 4) this.changeSides();
      }
      if (this.field.finished) this.stop(); // niente premi al balilla (scelta del proprietario, 30 novembre 2026)
      this.broadcast();
    }, TICK);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  leave(ws) {
    this.restore();
    const member = this.viewers.get(ws);
    if (!member) return;
    this.viewers.delete(ws);
    this.remember(ws, null);
    if (member.slot >= 0) {
      // chi resta aspetta un altro giocatore (la partita e il punteggio restano); le aste di chi è uscito si fermano
      // (tutte quelle del suo lato se era da solo, la sua coppia se aveva un compagno)
      this.stop();
      const team = member.slot >> 1,
        mate = this.mate(member);
      rows.forEach((row, i) => {
        if (row.team === team && ((this.mode === 2 && !mate) || row.attack === member.slot % 2)) {
          const rod = this.field.rods[i];
          rod.tAngle = rod.angle;
          rod.tShift = rod.shift / row.travel;
        }
      });
    }
    if (!this.seated().length) {
      this.field = newField();
      this.paid = false; // tavolo vuoto: la partita dopo si paga di nuovo
    } else if (this.field.bar) this.updateBar();
    this.broadcast(true);
  }
  // elsewhere: la stessa persona è già seduta da un altro dispositivo (il telefono lo scrive invece di «Aspetto il
  // posto…», analisi 9.7)
  // k e ka: l'ultimo comando di chi riceve e da quanti ms è arrivato (public/lobby3d/anticipo.js)
  payload(m, field, occupied) {
    const { slot, local } = m,
      elsewhere = this.elsewhere(m),
      now = Date.now(),
      tuoi = m.k ? `"k":${m.k},"ka":${now - m.kt},` : '';
    // t: ora del server, per chi guarda (ridisegna il tavolo tra due messaggi, docs/partite-dal-vivo.md); fuori dal
    // campo, così un tavolo fermo non si rimanda (broadcast confronta il campo)
    return `{"type":"balilla","t":${now},${tuoi}"mode":${this.mode},"slot":${slot},"occupied":${occupied},"playing":${!!this.timer},"paused":${!!this.timer && this.paused()},"busy":${this.busy() && !local},"elsewhere":${elsewhere},"field":${field}}`;
  }
  elsewhere(m) {
    return m.slot < 0 && m.id != null && this.seated().some(v => v.id === m.id);
  }
  send(ws, m) {
    try {
      ws.send(
        this.payload(
          m,
          JSON.stringify(publicField(this.field)),
          JSON.stringify(this.seated().map(v => v.slot))
        )
      );
    } catch {}
  }
  // Un solo JSON del campo per tutti; se non è cambiato niente (palla ferma, aste ferme) non si manda.
  broadcast(force = false) {
    const field = JSON.stringify(publicField(this.field)),
      occupied = JSON.stringify(this.seated().map(v => v.slot)),
      key = field + occupied + this.mode + !!this.timer + this.busy();
    if (!force && key === this.last) return;
    this.last = key;
    for (const [ws, m] of this.viewers)
      try {
        ws.send(this.payload(m, field, occupied));
      } catch {}
  }
}
