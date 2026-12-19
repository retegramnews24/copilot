// Freccette della Lobby 3D (docs/freccette.md, «Il gioco»): il bersaglio e la partita online. Sta in public/ perché la
// usa anche la pagina di prova; il server vero è server/club/freccette-hub.js, che aggiunge il premio dei gettoni.
// Un bersaglio solo, in sala biliardo. Scelte del proprietario (19 dicembre 2026):
// - da soli (allenamento o contro il computer, che gira sul telefono): gratis, senza premi; il server tiene solo il
//   bersaglio occupato e manda i tiri a chi guarda, che vede le freccette piantarsi;
// - online da 2 a 8, ognuno per sé o a squadre (2, 3 o 4 squadre, da 2 a 4 giocatori), 501 o 301 con la chiusura
//   sulla doppia; si tira a turni di tre freccette, a squadre i compagni si danno il cambio a ogni turno; gratis, 5
//   gettoni a chi vince (a squadre a ognuno della squadra che vince).
// Chi tira manda il punto in cui la sua freccia si è piantata (decimi di mm interi) e cosa ha preso: il server conta i
// punti con freccette-regole.js (conti con numeri interi: uguali su ogni telefono) e lo manda a tutti, che rifanno il
// volo fino a quel punto. È un circolo di amici: il tiro lo calcola il telefono di chi tira, come al bowling.
// Messaggio dal telefono: {type: 'freccette', action, …}:
//   watch · unwatch                               chi guarda riceve lo stato (ogni 3 s)
//   allena · libera                                da soli al bersaglio · lo lascia
//   tiroAllena {x, y, cosa}                        il tiro da soli: solo da mostrare agli altri
//   crea {squadre, gioco} · entra · esci            la sala d'attesa (squadre: 0 ognuno per sé, 2, 3 o 4; 501 o 301)
//   squadra {s} · formato {squadre} · gioco {g}     scegli la squadra · chi ha creato cambia formato e gioco
//   via                                            chi ha creato fa partire
//   tiro {x, y, cosa}                              la freccia nella partita, di chi tocca
//   lascia                                         esce dalla partita (la squadra continua coi compagni)
// Risposta: {type: 'freccette', t, bersaglio: id di chi si allena | null, sala, partita, ev: [{e: 'tiro' | 'salto' |
//   'via' | 'fine', …}]}.
import { GIOCHI, ZERO, punti, nuovaPartita, chiTocca, segna, esce, attivi, media } from './freccette-regole.js?v=83eb097f83';

export const MAX = 8; // giocatori in una partita
export const PER_SQUADRA = 4;
export const SALTO = 40000; // chi non tira per 40 secondi: la freccia vale zero
export const DOPO_TIRO = 1500; // la freccia vola e si pianta: poi si tira la prossima
export const CAMBIO = 3500; // a fine turno si tolgono le freccette dal bersaglio
const SEAT_GRACE = 20000; // chi gioca e tace da tanto (rete caduta, app chiusa) esce
const WATCH_GRACE = 12000;
const FINE_RESTA = 90000; // il tabellone della partita finita resta per un minuto e mezzo
const TICK = 1000;
const COSE = ['bersaglio', 'contorno', 'luce', 'doghe', 'terra', 'rimbalzo'];
const LIMITE = 40000; // decimi di mm: 4 m dal centro, oltre non ha senso

// un tiro come arriva dal telefono: punto intero e cosa ha preso; null se non va bene
function tiroValido(b) {
  const x = b?.x,
    y = b?.y;
  if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > LIMITE || Math.abs(y) > LIMITE) return null;
  if (!COSE.includes(b.cosa)) return null;
  return { x, y, cosa: b.cosa };
}
// i punti del tiro: solo una freccia piantata nel bersaglio conta
const valore = t => (t.cosa === 'bersaglio' ? punti(t.x, t.y) : ZERO);

export class FreccetteHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map(); // ws → {id, seenAt, allena}
    this.sala = null; // {da, squadre, gioco, giocatori: [{id, squadra}]}
    this.partita = null; // {n, fase, squadre, gara (freccette-regole: nuovaPartita), pronto, scadenza, finitaAt}
    this.ev = [];
    this.timer = null;
    this.n = 0;
  }
  // ---------- chi c'è ----------
  sweep(now = Date.now()) {
    for (const [ws, v] of [...this.viewers]) {
      const gioca = v.allena || this.inSala(v.id) || this.inPartita(v.id);
      if (now - v.seenAt > (gioca ? SEAT_GRACE : WATCH_GRACE)) this.leave(ws, now);
    }
  }
  inSala(id) {
    return !!this.sala?.giocatori.some(g => g.id === id);
  }
  inPartita(id) {
    return this.partita?.fase === 'gioco' ? this.partita.gara.lati.some(l => attivi(l).includes(id)) : false;
  }
  // chi si allena al bersaglio (uno solo)
  chiSiAllena() {
    for (const v of this.viewers.values()) if (v.allena && v.id != null) return v.id;
    return null;
  }
  // ---------- i messaggi ----------
  message(ws, id, b, now = Date.now()) {
    this.sweep(now);
    let me = this.viewers.get(ws);
    if (b.action === 'unwatch') {
      if (me && !me.allena && !this.inSala(me.id) && !this.inPartita(me.id)) this.viewers.delete(ws);
      return;
    }
    if (!me) {
      me = { id: id == null ? null : String(id), seenAt: now, allena: false };
      // la stessa persona da un'altra connessione (rete caduta): prende il posto di quella vecchia
      for (const [peer, v] of [...this.viewers])
        if (v.id != null && v.id === me.id) {
          me.allena = v.allena;
          this.viewers.delete(peer);
        }
      this.viewers.set(ws, me);
    }
    me.seenAt = now;
    if (me.id == null) return this.send(ws);
    const a = b.action;
    if (a === 'watch') return this.send(ws);
    if (a === 'allena') this.allena(ws, me);
    else if (a === 'libera') me.allena = false;
    else if (a === 'tiroAllena') {
      const t = tiroValido(b);
      if (!me.allena || !t) return;
      this.evento({ e: 'tiro', solo: true, id: me.id, ...t, f: valore(t) });
    } else if (a === 'crea') this.crea(me, b.squadre, b.gioco, now);
    else if (a === 'entra') this.entra(ws, me);
    else if (a === 'esci') this.esci(me.id);
    else if (a === 'squadra') this.squadra(me.id, b.s);
    else if (a === 'formato') this.formato(me.id, b.squadre);
    else if (a === 'gioco') this.gioco(me.id, b.g);
    else if (a === 'via') this.via(me.id, now);
    else if (a === 'tiro') this.tiro(me.id, b, now);
    else if (a === 'lascia') this.esceDallaPartita(me.id, now);
    this.broadcast();
  }
  no(ws, perche) {
    try {
      ws.send(JSON.stringify({ type: 'freccette', no: perche }));
    } catch {}
  }
  allena(ws, me) {
    if (this.inPartita(me.id) || this.inSala(me.id)) return this.no(ws, 'in partita');
    if (this.partita?.fase === 'gioco') return this.no(ws, 'occupato');
    const chi = this.chiSiAllena();
    if (chi != null && chi !== me.id) return this.no(ws, 'occupato');
    me.allena = true;
  }
  // ---------- la sala d'attesa ----------
  crea(me, squadre, gioco, now) {
    if (this.sala || this.partita?.fase === 'gioco') return this.entra(null, me);
    this.partita = null;
    me.allena = false;
    this.sala = {
      da: me.id,
      squadre: [0, 2, 3, 4].includes(squadre) ? squadre : 0,
      gioco: GIOCHI.includes(gioco) ? gioco : 501,
      giocatori: [{ id: me.id, squadra: 0 }],
      creata: now
    };
  }
  entra(ws, me) {
    const s = this.sala;
    if (!s || this.inSala(me.id)) return;
    if (s.giocatori.length >= MAX) return ws && this.no(ws, 'piena');
    me.allena = false;
    s.giocatori.push({ id: me.id, squadra: this.squadraPiuPiccola() });
  }
  squadraPiuPiccola() {
    const s = this.sala;
    if (!s.squadre) return 0;
    const conta = Array(s.squadre).fill(0);
    for (const g of s.giocatori) if (g.squadra < s.squadre) conta[g.squadra]++;
    return conta.indexOf(Math.min(...conta));
  }
  esci(id) {
    const s = this.sala;
    if (!s) return;
    s.giocatori = s.giocatori.filter(g => g.id !== id);
    if (!s.giocatori.length) this.sala = null;
    else if (s.da === id) s.da = s.giocatori[0].id;
  }
  squadra(id, k) {
    const s = this.sala,
      g = s?.giocatori.find(x => x.id === id);
    if (!g || !s.squadre || !Number.isInteger(k) || k < 0 || k >= s.squadre) return;
    if (s.giocatori.filter(x => x.squadra === k).length >= PER_SQUADRA) return;
    g.squadra = k;
  }
  formato(id, squadre) {
    const s = this.sala;
    if (!s || s.da !== id || ![0, 2, 3, 4].includes(squadre)) return;
    s.squadre = squadre;
    // le squadre di nuovo in giro, nell'ordine d'arrivo
    s.giocatori.forEach((g, i) => (g.squadra = squadre ? i % squadre : 0));
  }
  gioco(id, g) {
    const s = this.sala;
    if (s && s.da === id && GIOCHI.includes(g)) s.gioco = g;
  }
  // si può partire? null se sì, se no il perché
  static perche(s) {
    if (!s) return 'nessuna sala';
    if (s.giocatori.length < 2) return 'servono almeno 2 giocatori';
    if (!s.squadre) return null;
    for (let k = 0; k < s.squadre; k++) {
      const m = s.giocatori.filter(g => g.squadra === k).length;
      if (m < 2) return 'ogni squadra deve avere almeno 2 giocatori';
      if (m > PER_SQUADRA) return 'al massimo 4 per squadra';
    }
    return null;
  }
  via(id, now) {
    const s = this.sala;
    if (!s || s.da !== id || FreccetteHub.perche(s)) return;
    // i lati: uno per giocatore, o uno per squadra (i compagni nell'ordine d'arrivo); comincia chi ha creato
    const gruppi = s.squadre
      ? Array.from({ length: s.squadre }, (_, k) => s.giocatori.filter(g => g.squadra === k).map(g => g.id))
      : s.giocatori.map(g => [g.id]);
    // chi si allenava lascia il bersaglio
    for (const v of this.viewers.values()) v.allena = false;
    this.n++;
    this.partita = {
      n: this.n,
      fase: 'gioco',
      squadre: s.squadre,
      gara: nuovaPartita(s.gioco, gruppi),
      pronto: now,
      scadenza: now + SALTO
    };
    this.sala = null;
    this.evento({ e: 'via', n: this.n });
    this.start();
  }
  // ---------- la partita ----------
  tiro(id, b, now) {
    const p = this.partita;
    if (p?.fase !== 'gioco' || chiTocca(p.gara)?.id !== id) return;
    if (now < p.pronto) return; // la freccia prima sta ancora volando, o si tolgono le freccette
    const t = tiroValido(b);
    if (!t) return;
    this.segna(valore(t), now, { e: 'tiro', id, ...t });
  }
  // una freccia nel tabellone, poi il tempo per la prossima
  segna(f, now, ev) {
    const p = this.partita,
      g = p.gara,
      lato = g.turno.lato;
    const esito = segna(g, f);
    p.pronto = now + (esito === 'avanti' ? DOPO_TIRO : CAMBIO);
    p.scadenza = p.pronto + SALTO;
    this.evento({ ...ev, lato, f, esito, resto: g.lati[lato].resto });
    this.forseFine(now);
  }
  forseFine(now) {
    const p = this.partita;
    if (p?.fase !== 'gioco' || !p.gara.finita) return;
    p.fase = 'fine';
    p.finitaAt = now;
    this.evento({ e: 'fine', vincitori: p.gara.vincitori });
    for (const k of p.gara.vincitori) for (const id of attivi(p.gara.lati[k])) this.premio(id);
  }
  // il premio a chi vince (5 gettoni): lo dà il server (server/club/freccette-hub.js); qui niente
  premio() {}
  esceDallaPartita(id, now) {
    const p = this.partita;
    if (p?.fase !== 'gioco') return;
    const prima = chiTocca(p.gara);
    esce(p.gara, id);
    // se toccava a lui, il prossimo può tirare subito
    if (prima?.id === id) {
      p.pronto = now;
      p.scadenza = now + SALTO;
    }
    this.forseFine(now);
  }
  leave(ws, now = Date.now()) {
    const me = this.viewers.get(ws);
    if (!me) return;
    this.viewers.delete(ws);
    // un'altra connessione della stessa persona tiene il posto
    if ([...this.viewers.values()].some(v => v.id === me.id)) return;
    this.esci(me.id);
    this.esceDallaPartita(me.id, now);
    this.broadcast();
  }
  tick(now = Date.now()) {
    this.sweep(now);
    const p = this.partita;
    if (p?.fase === 'gioco' && now >= p.scadenza) {
      // 40 secondi senza tirare: la freccia vale zero
      const chi = chiTocca(p.gara);
      if (chi) this.segna(ZERO, now, { e: 'salto', id: chi.id });
    }
    if (p?.fase === 'fine' && now - p.finitaAt > FINE_RESTA) this.partita = null;
    if (!this.partita && !this.sala) this.stop();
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
    this.ev.push(e);
  }
  // ---------- quello che si manda ----------
  stato() {
    const s = this.sala,
      p = this.partita;
    const g = p?.gara;
    return {
      bersaglio: this.chiSiAllena(),
      sala: s
        ? { da: s.da, squadre: s.squadre, gioco: s.gioco, giocatori: s.giocatori, perche: FreccetteHub.perche(s) }
        : null,
      partita: p
        ? {
            n: p.n,
            fase: p.fase,
            squadre: p.squadre,
            gioco: g.gioco,
            vincitori: g.vincitori,
            turno: { lato: g.turno.lato, freccette: g.turno.freccette },
            tocca: chiTocca(g)?.id ?? null,
            lati: g.lati.map(l => ({
              membri: l.membri,
              usciti: l.usciti,
              resto: l.resto,
              turni: l.turni.length,
              ultimo: l.turni.at(-1) || [],
              media: Math.round(media(l) * 10) / 10,
              fuori: l.fuori
            }))
          }
        : null
    };
  }
  payload(ev) {
    return JSON.stringify({ type: 'freccette', t: Date.now(), ...this.stato(), ev });
  }
  send(ws) {
    try {
      ws.send(this.payload([]));
    } catch {}
  }
  broadcast() {
    const msg = this.payload(this.ev.splice(0));
    for (const ws of this.viewers.keys())
      try {
        ws.send(msg);
      } catch {}
  }
}
