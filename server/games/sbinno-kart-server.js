// Sbinno Kart in più giocatori (docs/kart.md), sulla base comune delle sale dal vivo (sala-dal-vivo.js) e sul modello
// di Binotto Rally. Scelte del proprietario (24 dicembre 2026):
// - fino a 8 kart, che si urtano davvero;
// - chi crea sceglie pista, giri e se riempire i posti vuoti coi kart del computer;
// - gratis; 5 gettoni a chi vince con almeno 2 persone arrivate (il computer non prende premi: vince la prima persona).
// Come funziona: ogni telefono guida il suo kart e manda dove si trova con la velocità; gli altri lo disegnano dove
// sarà adesso. Un urto lo calcola chi lo vede e lo racconta all'altro («urto»), così lo sentono tutti e due anche con
// la rete lenta. I kart del computer li guida un telefono solo, l'arbitro (chi ha creato la gara, o il primo in pista
// se è uscito). Il server segue tutti sulla pista, conta i giri e fa la classifica: di quello che dice un telefono
// si fida solo se è possibile (velocità, orologio, vicinanza negli urti).
import { creaPista, localizza } from '../../public/sbinno-kart/fisica.js';
import {
  PISTA_BASE,
  GIRI,
  BRAVURE,
  POSTI,
  NOMI_COMPUTER,
  pistaEsiste,
  nomePista
} from '../../public/sbinno-kart/piste.js';
import kartodromo from '../../public/sbinno-kart/pista-kartodromo.js';
import porto from '../../public/sbinno-kart/pista-porto.js';
import lunaPark from '../../public/sbinno-kart/pista-luna-park.js';
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo, EMPTY_GRACE } from './sala-dal-vivo.js';

const KEY = 'sbinno-kart';
export const VEL_MAX = 45; // m/s: abbassati, in scia e spinti non si arriva a 40
const ATTESA_VIA = 8000; // dal «Via!» alla luce verde: si carica la pista, semaforo negli ultimi 5 secondi
const OROLOGIO = 3000; // l'orologio del telefono può stare al massimo 3 secondi lontano da quello del server
export const DOPO_PRIMO = 60000; // dopo il primo arrivato gli altri hanno un minuto
const PER_GIRO = 90000; // una gara chiude comunque dopo un minuto e mezzo a giro, più un minuto
const URTO_MAX = 12; // m/s
const DATI = { kartodromo, porto, 'luna-park': lunaPark };
const piste = {};
const laPista = id => (piste[id] ??= creaPista(DATI[id]));

const colore = c =>
  typeof c === 'string' && /^#?[0-9a-f]{6}$/i.test(c) ? '#' + c.replace('#', '').toLowerCase() : null;
const tondo = (x, k) => Math.round(x * k) / k;

// posizione di un kart: [x, z, direzione, vx, vz, giro su sé stesso, sterzo, segni]; null se i numeri non hanno senso
export function leggiPosa(p) {
  if (!Array.isArray(p) || p.length !== 8 || !p.every(Number.isFinite)) return null;
  const [x, z, h, vx, vz, r, st, f] = p;
  if (Math.abs(x) > 1000 || Math.abs(z) > 1000 || Math.hypot(vx, vz) > VEL_MAX + 5) return null;
  if (Math.abs(h) > 1e4 || Math.abs(r) > 12 || Math.abs(st) > 1 || !Number.isInteger(f) || f < 0 || f > 63)
    return null;
  return [
    tondo(x, 100),
    tondo(z, 100),
    tondo(h, 1000),
    tondo(vx, 100),
    tondo(vz, 100),
    tondo(r, 100),
    tondo(st, 100),
    f
  ];
}

// classifica: chi è arrivato per tempo, poi gli altri per strada fatta
export function classifica(righe) {
  return [...righe]
    .sort(
      (a, b) =>
        (a.tempo ?? Infinity) - (b.tempo ?? Infinity) ||
        (b.strada ?? 0) - (a.strada ?? 0) ||
        String(a.name).localeCompare(b.name)
    )
    .map((r, i) => ({ ...r, posto: i + 1 }));
}

export class SbinnoKartRoom extends SalaDalVivo {
  constructor(ctx, env) {
    super(ctx, env, { tag: KEY, label: 'Sbinno Kart' });
  }

  // fase vera adesso: dopo la luce verde la partenza diventa corsa
  fase(room, now = Date.now()) {
    return room.fase === 'via' && now >= room.viaAt ? 'corsa' : room.fase;
  }

  // chi guida i kart del computer: chi ha creato la gara se è in pista, se no il primo in pista
  arbitro(room) {
    const presenti = this.connections()
      .map(({ member }) => member.id)
      .filter(id => room.gara?.[id]);
    return presenti.includes(room.creatore) ? room.creatore : (presenti.sort()[0] ?? null);
  }

  state(room, now = Date.now()) {
    const gara = room.gara || {};
    return {
      room: room.room,
      number: room.number,
      creatore: room.creatore,
      creatoreNome: room.creatoreNome,
      fase: this.fase(room, now),
      pista: room.pista,
      giri: room.giri,
      computer: room.computer,
      bravura: room.bravura,
      viaTra: room.viaAt ? room.viaAt - now : null,
      fineTra: room.fineAt ? room.fineAt - now : null,
      corsa: room.corsa,
      arbitro: this.arbitro(room),
      piloti: this.connections().map(({ member: m }) => ({
        id: m.id,
        name: m.name,
        colori: m.colori,
        inGara: !!gara[m.id]
      })),
      // i kart in pista, nell'ordine della griglia
      griglia: Object.entries(gara)
        .sort((a, b) => a[1].posto - b[1].posto)
        .map(([id, g]) => ({
          id,
          name: g.name,
          colori: g.colori ?? null,
          computer: !!g.computer,
          giri: g.giri,
          arrivo: g.arrivo
        })),
      classifica: room.esito?.classifica ?? null,
      vincitori: room.esito?.vincitori ?? []
    };
  }

  summary(room) {
    const players = this.connections().map(({ member: { id, name } }) => ({ id, name }));
    return {
      room: room.room,
      number: room.number,
      game: KEY,
      phase: 'playing',
      players,
      online: players.length,
      courseName: nomePista(room.pista),
      capacity: POSTI,
      expires: null,
      created: room.created,
      revision: room.revision
    };
  }

  manda(room) {
    this.sendAll({ type: 'state', state: this.state(room) });
  }

  async salva(room) {
    this.room = room;
    await this.ctx.storage.put(KEY, room);
  }

  async sveglia(room) {
    const tempi = [];
    const f = this.fase(room);
    if (f === 'via' || f === 'corsa') tempi.push(Math.min(room.fineAt ?? Infinity, room.chiusaAt));
    if (room.vuotaDa) tempi.push(room.vuotaDa + EMPTY_GRACE);
    if (tempi.length) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, Math.min(...tempi)));
    else await this.ctx.storage.deleteAlarm();
  }

  async aggiornaLobby(room) {
    room.revision++;
    await this.salva(room);
    await this.lobby('update', this.summary(room));
  }

  fetch(req) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const url = new URL(req.url),
        path = url.pathname;
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      const room = (this.room ??= await this.ctx.storage.get(KEY));
      if (path === '/sbinno-kart/init' && req.method === 'POST' && !room) {
        const { room: id, number } = await req.json();
        const nuova = {
          room: id,
          number,
          creatore: user.player,
          creatoreNome: String(user.name || '').slice(0, 45),
          fase: 'attesa',
          pista: PISTA_BASE,
          giri: GIRI[0],
          computer: true,
          bravura: BRAVURE[1],
          corsa: 0,
          created: Date.now(),
          revision: 0,
          vuotaDa: Date.now()
        };
        await this.salva(nuova);
        await this.sveglia(nuova);
        return json({ state: this.state(nuova), summary: this.summary(nuova) });
      }
      if (!room) return json({ error: 'Questa gara è terminata.' }, 404);
      if (path === '/sbinno-kart/state' && req.method === 'GET') return json({ state: this.state(room) });
      if (path !== '/sbinno-kart/ws' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return json({ error: MSG.live }, 426);
      const peers = this.connections(),
        previous = peers.find(({ member }) => member.id === user.player);
      if (!previous && peers.length >= POSTI) return json({ error: 'Gara al completo.' }, 409);
      if (previous) this.replace(previous, 'Gara aperta in un’altra finestra');
      const colori = {
        scocca: colore(url.searchParams.get('s')) ?? previous?.member.colori?.scocca ?? '#d62828',
        striscia: colore(url.searchParams.get('t')) ?? previous?.member.colori?.striscia ?? '#f4f1ea'
      };
      delete room.vuotaDa;
      const reply = this.accept({
        kind: KEY,
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: String(user.name || '').slice(0, 45),
        colori
      });
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
      await this.aggiornaLobby(room);
      return reply;
    });
  }

  async message(socket, message) {
    const ora = Date.now();
    if (typeof message !== 'string' || message.length > 900) return;
    const member = socket.deserializeAttachment();
    if (!member || member.closed) return;
    let p;
    try {
      p = JSON.parse(message);
    } catch {
      return;
    }
    const room = (this.room ??= await this.ctx.storage.get(KEY));
    if (!room) return;
    if (p?.type === 'ora') {
      // orologio: il telefono misura andata e ritorno e sa quanto manca (o quanto è passato) dalla luce verde
      if (Number.isFinite(p.c))
        this.send(socket, { type: 'ora', c: p.c, v: room.viaAt ? ora - room.viaAt : null });
      return;
    }
    if (p?.type === 'via') return this.ctx.blockConcurrencyWhile(() => this.via(room, member, p));
    if (p?.type === 'urto') return this.urto(room, member, p, ora);
    if (p?.type !== 'pose') return;
    const f = this.fase(room, ora);
    if ((f !== 'corsa' && f !== 'via') || !room.gara?.[member.id] || !Number.isFinite(p.t)) return;
    // un pacchetto ogni 45 millesimi al massimo, con l'orologio vicino a quello del server
    const freno = ((this.freno ??= new Map()), this.freno.get(member.id) || 0);
    if (ora - freno < 45 || Math.abs(p.t - (ora - room.viaAt)) > OROLOGIO) return;
    this.freno.set(member.id, ora);
    const t = Math.round(p.t),
      kart = {};
    const mia = leggiPosa(p.p);
    if (mia) kart[member.id] = mia;
    // i kart del computer valgono solo dall'arbitro
    if (p.c && typeof p.c === 'object' && this.arbitro(room) === member.id)
      for (const [id, q] of Object.entries(p.c).slice(0, POSTI)) {
        const posa = room.gara[id]?.computer ? leggiPosa(q) : null;
        if (posa) kart[id] = posa;
      }
    if (!Object.keys(kart).length) return;
    let cambiato = false;
    if (f === 'corsa' && t >= 0)
      for (const id in kart) cambiato = this.segui(room, id, kart[id], t, ora) || cambiato;
    this.sendAll({ type: 'pose', t, k: kart }, undefined, socket);
    if (cambiato || (await this.scaduta(room, ora)))
      await this.ctx.blockConcurrencyWhile(async () => {
        await this.forseFine(room, ora);
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
      });
  }

  // un urto visto da un telefono: la spinta va a chi l'ha presa (o all'arbitro, se è un kart del computer)
  urto(room, member, p, ora) {
    const io = room.gara?.[member.id],
      lui = room.gara?.[p.a];
    if (this.fase(room, ora) !== 'corsa' || !io || !lui || p.a === member.id) return;
    if (![p.x, p.z, p.r].every(Number.isFinite) || Math.hypot(p.x, p.z) > URTO_MAX || Math.abs(p.r) > 4)
      return;
    let da = member.id;
    // l'arbitro racconta anche gli urti dei kart del computer
    if (p.da !== undefined) {
      if (!room.gara[p.da]?.computer || this.arbitro(room) !== member.id) return;
      da = p.da;
    }
    const a = room.gara[da].ultima,
      b = lui.ultima;
    if (!a || !b || Math.hypot(a.x - b.x, a.z - b.z) > 12) return;
    const freni = (this.freniUrto ??= new Map()),
      chiave = da + '>' + p.a;
    if (ora - (freni.get(chiave) || 0) < 120) return;
    freni.set(chiave, ora);
    const a_chi = lui.computer ? this.arbitro(room) : p.a;
    for (const { socket, member: m } of this.connections())
      if (m.id === a_chi && m.id !== member.id)
        this.send(socket, {
          type: 'urto',
          da,
          a: p.a,
          x: tondo(p.x, 100),
          z: tondo(p.z, 100),
          r: tondo(p.r, 100)
        });
  }

  // «Via!»: chi ha creato la gara (o chiunque se non c'è più)
  async via(room, member, p) {
    const f = this.fase(room);
    if (f !== 'attesa' && f !== 'fine') return;
    const presenti = this.connections().map(({ member: m }) => m);
    if (member.id !== room.creatore && presenti.some(m => m.id === room.creatore)) return;
    if (pistaEsiste(p.pista)) room.pista = p.pista;
    if (GIRI.includes(p.giri)) room.giri = p.giri;
    if (BRAVURE.includes(p.bravura)) room.bravura = p.bravura;
    room.computer = p.computer === true;
    const now = Date.now();
    const iscritti = presenti.map(m => [m.id, { name: m.name, colori: m.colori }]);
    if (room.computer)
      for (let i = 0; iscritti.length < POSTI; i++)
        iscritti.push(['computer:' + (i + 1), { name: NOMI_COMPUTER[i], computer: true }]);
    // griglia a sorte
    for (let i = iscritti.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [iscritti[i], iscritti[j]] = [iscritti[j], iscritti[i]];
    }
    room.gara = Object.fromEntries(
      iscritti.map(([id, g], posto) => [
        id,
        {
          ...g,
          posto,
          giri: 0,
          passaggio: null,
          meglio: null,
          arrivo: null,
          strada: -(6 + 4 * posto),
          ultima: null
        }
      ])
    );
    room.corsa = (room.corsa || 0) + 1;
    room.fase = 'via';
    room.viaAt = now + ATTESA_VIA;
    room.fineAt = null;
    room.chiusaAt = room.viaAt + PER_GIRO * room.giri + 60000;
    room.esito = null;
    this.freno = new Map();
    this.freniUrto = new Map();
    await this.salva(room);
    this.manda(room);
    await this.sveglia(room);
    await this.aggiornaLobby(room);
  }

  // un kart seguito sulla pista; true se ha chiuso un giro. La strada cresce solo di quanto è possibile nel tempo
  // passato: chi salta avanti resta contato dov'era finché non torna possibile, e il giro tagliato non vale
  segui(room, id, [x, z], t, ora) {
    const g = room.gara[id];
    if (g.arrivo != null) return false;
    const P = laPista(room.pista),
      prima = g.ultima;
    const da = prima ?? { t: 0, i: (P.n + g.strada) % P.n, x, z };
    if (t <= da.t) return false;
    let l = localizza(P, x, z, da.i);
    // un buco nella rete: il punto più vicino può essere lontano da quello di prima
    if (Math.abs(l.lat) > 14 || Math.hypot(x - l.q.x, z - l.q.z) > 15) l = localizza(P, x, z);
    let d = l.i - da.i;
    if (d > P.n / 2) d -= P.n;
    if (d < -P.n / 2) d += P.n;
    const possibile = (VEL_MAX * (t - da.t)) / 1000 + 10;
    if (Math.abs(d) > possibile || Math.hypot(x - da.x, z - da.z) > possibile) return false;
    const strada = g.strada + d,
      meta = P.n * g.giri;
    g.ultima = { t, i: l.i, x, z };
    const primaStrada = g.strada;
    g.strada = strada;
    if (strada < meta || d <= 0) return false;
    // passaggio sul traguardo (il primo è la partenza): il momento preciso tra le due posizioni
    const quando = Math.round(da.t + ((meta - primaStrada) / d) * (t - da.t));
    if (g.passaggio != null) g.meglio = Math.min(g.meglio ?? Infinity, quando - g.passaggio);
    g.passaggio = quando;
    g.giri++;
    if (g.giri > room.giri) {
      g.arrivo = quando;
      if (room.fineAt == null) room.fineAt = Math.min(ora + DOPO_PRIMO, room.chiusaAt);
    }
    return true;
  }

  scaduta(room, now) {
    return (room.fineAt != null && now >= room.fineAt) || now >= room.chiusaAt;
  }

  // finita? Un minuto dopo il primo, tempo massimo, o tutte le persone arrivate o uscite
  async forseFine(room, now = Date.now()) {
    const f = this.fase(room, now);
    if (f !== 'corsa' && f !== 'via') return false;
    const inPista = this.connections()
      .map(({ member }) => room.gara?.[member.id])
      .filter(Boolean);
    if (!this.scaduta(room, now) && inPista.some(g => g.arrivo == null)) return false;
    const tabella = classifica(
      Object.entries(room.gara || {}).map(([id, g]) => ({
        id,
        name: g.name,
        computer: !!g.computer,
        tempo: g.arrivo,
        meglio: g.meglio,
        giri: Math.max(0, g.giri - 1),
        strada: g.strada
      }))
    );
    const persone = tabella.filter(r => !r.computer && r.tempo != null);
    const vincitori = persone.length >= 2 ? [{ id: persone[0].id, name: persone[0].name }] : [];
    room.fase = 'fine';
    room.viaAt = room.fineAt = null;
    room.esito = {
      classifica: tabella.map(({ strada, ...r }) => (void strada, r)),
      vincitori: vincitori.map(v => v.id)
    };
    await this.salva(room);
    if (vincitori.length)
      await this.reportResult({
        key: room.room + ':sbinno-kart:' + room.corsa,
        game: KEY,
        mode: 'people',
        winners: vincitori
      });
    return true;
  }

  close(socket) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (!this.markClosed(socket)) return;
      const room = (this.room ??= await this.ctx.storage.get(KEY));
      if (!room) return;
      if (!this.connections().length) room.vuotaDa = Date.now();
      await this.forseFine(room);
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
      await this.aggiornaLobby(room);
    });
  }

  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = (this.room ??= await this.ctx.storage.get(KEY));
      if (!room) return;
      if (await this.forseFine(room)) this.manda(room);
      if (room.vuotaDa && Date.now() - room.vuotaDa >= EMPTY_GRACE - 100) {
        if (await this.closeIfEmpty(room, this.summary(room))) {
          await this.ctx.storage.deleteAll();
          this.room = null;
          return;
        }
        delete room.vuotaDa;
      }
      await this.salva(room);
      await this.sveglia(room);
    });
  }
}
