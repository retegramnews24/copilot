// Bowling della Lobby 3D (docs/bowling.md, «Il gioco»): la sala e la partita. Sta in public/ perché la usa anche la pagina
// di prova (anteprima/_prova-bowling-lobby.html, server finto); il server vero è server/club/bowling-hub.js, che aggiunge
// il premio dei gettoni. Otto piste. Scelte del proprietario (18 dicembre 2026):
// - da soli è allenamento: gratis, senza record né premio; il server tiene solo la pista occupata e manda il tiro a
//   chi è in sala, che lo vede rotolare;
// - in più giocatori, da 2 a 8: ognuno sulla sua pista, oppure a squadre da 2 a 4 (2, 3 o 4 squadre), ogni squadra
//   sulla sua pista e una partita sola a frame alterni («Baker»); gratis, 5 gettoni a chi vince (a squadre a ognuno
//   della squadra che vince).
// Chi tira manda i numeri interi del lancio (bowling-fisica.js, rilascio/quantizza): il server rifà il tiro con la
// stessa fisica (simula, stesso risultato al bit) e conta i birilli; i telefoni in sala lo rifanno uguale per vederlo.
// Messaggio dal telefono: {type: 'bowling', action, …}:
//   watch · unwatch                       chi è in sala riceve lo stato (ogni 3 s)
//   allena {pista} · libera                da soli su una pista (0-7) · la lascia
//   tiroAllena {q, fallo, birilli}         il tiro da soli: solo da mostrare agli altri
//   crea {squadre} · entra · esci           la sala d'attesa (squadre: 0 ognuno per sé, 2, 3 o 4)
//   squadra {s} · formato {squadre} · via   scegli la squadra · chi ha creato cambia il formato e fa partire
//   tiro {q, fallo}                         il tiro nella partita, di chi tocca
//   lascia                                  esce dalla partita (la squadra continua coi compagni)
// Risposta: {type: 'bowling', t, piste: [id | null] (chi si allena), sala, partita, ev: [{e: 'tiro' | 'salto' | 'via' |
//   'fine', …}]}.
import { lancioValido, simula } from './bowling-fisica.js?v=ca8c95201f';
import { aChePunto, chiTira, finita, vincitori } from './bowling-regole.js?v=c9fcf0cf0f';

export const PISTE = 8;
export const MAX = 8; // giocatori in una partita
export const PER_SQUADRA = 4;
export const SALTO = 60000; // chi non tira per un minuto: il tiro vale zero
export const DOPO_TIRO = 8000; // la palla rotola e i birilli cadono: poi comincia il minuto del tiro dopo
const SEAT_GRACE = 20000; // chi gioca e tace da tanto (rete caduta, app chiusa) esce
const WATCH_GRACE = 12000;
const FINE_RESTA = 90000; // il tabellone della partita finita resta per un minuto e mezzo
const TICK = 1000;

const contaBirilli = m => {
  let n = 0;
  for (let i = 0; i < 10; i++) n += (m >> i) & 1;
  return n;
};
const numeri = q =>
  q && typeof q === 'object'
    ? Object.fromEntries(['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz'].map(k => [k, q[k]]))
    : null;

export class BowlingHub {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.viewers = new Map(); // ws → {id, seenAt, pista (allenamento, -1 se no)}
    this.sala = null; // {da, squadre, giocatori: [{id, squadra}]}
    this.partita = null; // {n, fase, squadre, lati: [{pista, membri, usciti, tiri, birilli, fuori, scadenza}], vincitori}
    this.ev = [];
    this.timer = null;
    this.n = 0;
  }
  // ---------- chi c'è ----------
  sweep(now = Date.now()) {
    for (const [ws, v] of [...this.viewers]) {
      const gioca = v.pista >= 0 || this.inSala(v.id) || this.inPartita(v.id);
      if (now - v.seenAt > (gioca ? SEAT_GRACE : WATCH_GRACE)) this.leave(ws, now);
    }
  }
  inSala(id) {
    return !!this.sala?.giocatori.some(g => g.id === id);
  }
  inPartita(id) {
    return this.partita?.fase === 'gioco'
      ? this.partita.lati.some(l => l.membri.includes(id) && !l.usciti.includes(id))
      : false;
  }
  // la pista usata: da chi si allena o dalla partita
  pisteOccupate() {
    const p = Array(PISTE).fill(null);
    for (const v of this.viewers.values()) if (v.pista >= 0 && v.id != null) p[v.pista] = v.id;
    return p;
  }
  pisteDellaPartita() {
    return this.partita?.fase === 'gioco' ? this.partita.lati.filter(l => !l.fuori).map(l => l.pista) : [];
  }
  // ---------- i messaggi ----------
  message(ws, id, b, now = Date.now()) {
    this.sweep(now);
    let me = this.viewers.get(ws);
    if (b.action === 'unwatch') {
      if (me && me.pista < 0 && !this.inSala(me.id) && !this.inPartita(me.id)) this.viewers.delete(ws);
      return;
    }
    if (!me) {
      me = { id: id == null ? null : String(id), seenAt: now, pista: -1 };
      // la stessa persona da un'altra connessione (rete caduta): prende il posto di quella vecchia
      for (const [peer, v] of [...this.viewers])
        if (v.id != null && v.id === me.id) {
          me.pista = v.pista;
          this.viewers.delete(peer);
        }
      this.viewers.set(ws, me);
    }
    me.seenAt = now;
    if (me.id == null) return this.send(ws);
    const a = b.action;
    if (a === 'watch') return this.send(ws);
    if (a === 'allena') this.allena(ws, me, b.pista);
    else if (a === 'libera') me.pista = -1;
    else if (a === 'tiroAllena') {
      const q = numeri(b.q);
      if (me.pista < 0 || !lancioValido(q)) return;
      this.evento({ e: 'tiro', pista: me.pista, id: me.id, q, fallo: !!b.fallo, prima: b.birilli & 1023 });
    } else if (a === 'crea') this.crea(me, b.squadre, now);
    else if (a === 'entra') this.entra(ws, me);
    else if (a === 'esci') this.esci(me.id);
    else if (a === 'squadra') this.squadra(me.id, b.s);
    else if (a === 'formato') this.formato(me.id, b.squadre);
    else if (a === 'via') this.via(me.id, now);
    else if (a === 'tiro') this.tiro(me.id, b, now);
    else if (a === 'lascia') this.esceDallaPartita(me.id, now);
    this.broadcast();
  }
  no(ws, perche) {
    try {
      ws.send(JSON.stringify({ type: 'bowling', no: perche }));
    } catch {}
  }
  allena(ws, me, pista) {
    if (!Number.isInteger(pista) || pista < 0 || pista >= PISTE) return;
    if (this.inPartita(me.id) || this.inSala(me.id)) return this.no(ws, 'in partita');
    const chi = this.pisteOccupate()[pista];
    if ((chi != null && chi !== me.id) || this.pisteDellaPartita().includes(pista))
      return this.no(ws, 'occupata');
    me.pista = pista;
  }
  // ---------- la sala d'attesa ----------
  crea(me, squadre, now) {
    if (this.sala || this.partita?.fase === 'gioco') return this.entra(null, me);
    this.partita = null;
    me.pista = -1;
    this.sala = { da: me.id, squadre: [0, 2, 3, 4].includes(squadre) ? squadre : 0, giocatori: [] };
    this.sala.giocatori.push({ id: me.id, squadra: 0 });
    this.sala.da = me.id;
    this.sala.creata = now;
  }
  entra(ws, me) {
    const s = this.sala;
    if (!s) return;
    if (this.inSala(me.id)) return;
    if (s.giocatori.length >= MAX) return ws && this.no(ws, 'piena');
    me.pista = -1;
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
  // si può partire? null se sì, se no il perché
  static perche(s) {
    if (!s) return 'nessuna sala';
    const n = s.giocatori.length;
    if (n < 2) return 'servono almeno 2 giocatori';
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
    if (!s || s.da !== id || BowlingHub.perche(s)) return;
    // i lati: uno per giocatore, o uno per squadra (i compagni nell'ordine d'arrivo)
    const gruppi = s.squadre
      ? Array.from({ length: s.squadre }, (_, k) => s.giocatori.filter(g => g.squadra === k).map(g => g.id))
      : s.giocatori.map(g => [g.id]);
    // le piste: prima quelle libere, da sinistra; chi si allena su una pista che serve la lascia
    const occupate = this.pisteOccupate();
    const ordine = [...Array(PISTE).keys()].sort(
      (a, b) => (occupate[a] != null) - (occupate[b] != null) || a - b
    );
    const piste = ordine.slice(0, gruppi.length).sort((a, b) => a - b);
    for (const v of this.viewers.values())
      if (piste.includes(v.pista) || s.giocatori.some(g => g.id === v.id)) v.pista = -1;
    this.n++;
    this.partita = {
      n: this.n,
      fase: 'gioco',
      squadre: s.squadre,
      lati: gruppi.map((membri, i) => ({
        pista: piste[i],
        membri,
        usciti: [],
        tiri: [],
        birilli: 1023,
        fuori: false,
        scadenza: now + SALTO + DOPO_TIRO
      })),
      vincitori: []
    };
    this.sala = null;
    this.evento({ e: 'via', n: this.n });
    this.start();
  }
  // ---------- la partita ----------
  attivi(l) {
    return l.membri.filter(m => !l.usciti.includes(m));
  }
  // di chi è il tiro su questo lato
  tocca(l) {
    const a = this.attivi(l);
    if (!a.length || l.fuori || finita(l.tiri)) return null;
    return a[chiTira(aChePunto(l.tiri).frame, a.length)];
  }
  tiro(id, b, now) {
    const p = this.partita;
    if (p?.fase !== 'gioco') return;
    const k = p.lati.findIndex(l => this.tocca(l) === id);
    if (k < 0) return;
    const l = p.lati[k];
    if (now < l.pronto) return; // il tiro prima sta ancora rotolando
    const fallo = !!b.fallo,
      q = numeri(b.q);
    if (!lancioValido(q)) return;
    const prima = l.birilli;
    let n = -1,
      dopo = prima;
    if (!fallo) {
      const r = simula(q, { birilli: prima });
      n = contaBirilli(prima) - contaBirilli(r.inPiedi);
      dopo = r.inPiedi;
    }
    this.segna(k, n, dopo, now);
    this.evento({ e: 'tiro', lato: k, pista: l.pista, id, q, fallo, prima, n });
  }
  // un tiro nel tabellone: i birilli per il tiro dopo (tutti nuovi se comincia un frame), il minuto che riparte
  segna(k, n, dopo, now) {
    const l = this.partita.lati[k];
    l.tiri.push(n);
    l.birilli = aChePunto(l.tiri).nuovi ? 1023 : dopo;
    l.pronto = now + 2500;
    l.scadenza = now + DOPO_TIRO + SALTO;
    this.forseFine(now);
  }
  forseFine(now) {
    const p = this.partita;
    if (p?.fase !== 'gioco') return;
    if (!p.lati.every(l => l.fuori || finita(l.tiri))) return;
    p.fase = 'fine';
    p.finitaAt = now;
    // vince solo chi è ancora in gioco, e se in gioco sono rimasti almeno in due (o due squadre)
    const restano = p.lati.filter(l => !l.fuori).length;
    p.vincitori = restano >= 2 ? vincitori(p.lati) : [];
    this.evento({ e: 'fine', vincitori: p.vincitori });
    for (const k of p.vincitori) for (const id of this.attivi(p.lati[k])) this.premio(id);
  }
  // il premio a chi vince (5 gettoni): lo dà il server (server/club/bowling-hub.js); qui niente
  premio() {}
  // chi esce dalla partita: la squadra continua coi compagni; un lato senza nessuno è fuori
  esceDallaPartita(id, now) {
    const p = this.partita;
    if (p?.fase !== 'gioco') return;
    // (chi ha già finito la sua partita resta nel tabellone: può ancora vincere)
    for (const l of p.lati)
      if (l.membri.includes(id) && !l.usciti.includes(id) && !finita(l.tiri)) {
        l.usciti.push(id);
        if (!this.attivi(l).length) l.fuori = true;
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
    if (p?.fase === 'gioco')
      p.lati.forEach((l, k) => {
        if (l.fuori || finita(l.tiri) || now < l.scadenza) return;
        // un minuto senza tirare: il tiro vale zero
        const id = this.tocca(l);
        this.segna(k, 0, l.birilli, now);
        this.evento({ e: 'salto', lato: k, pista: l.pista, id });
      });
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
    return {
      piste: this.pisteOccupate(),
      sala: s ? { da: s.da, squadre: s.squadre, giocatori: s.giocatori, perche: BowlingHub.perche(s) } : null,
      partita: p
        ? {
            n: p.n,
            fase: p.fase,
            squadre: p.squadre,
            vincitori: p.vincitori,
            lati: p.lati.map(l => ({
              pista: l.pista,
              membri: l.membri,
              usciti: l.usciti,
              tiri: l.tiri,
              birilli: l.birilli,
              fuori: l.fuori,
              tocca: this.tocca(l)
            }))
          }
        : null
    };
  }
  payload(ev) {
    return JSON.stringify({ type: 'bowling', t: Date.now(), ...this.stato(), ev });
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
