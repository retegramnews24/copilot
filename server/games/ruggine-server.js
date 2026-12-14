// Ruggine 89 in più giocatori (docs/ruggine-89.md), sulla base comune delle sale dal vivo (sala-dal-vivo.js).
// Ogni telefono guida la sua auto e manda 10 volte al secondo dove si trova e quanta strada ha fatto; il server la
// rimanda agli altri e decide gli arrivi. I colpi e i bidoni del nitro passano dal server così come sono: chi viene
// colpito lo decide il telefono di chi guida l'auto colpita. I bot li guida il telefono del «capo» (chi ha creato la
// sala, o se è uscito chi c'è da più tempo). Scelte del proprietario (14 dicembre 2026):
// - fino a 8 persone; chi crea mette da 0 a 5 bot, persone più bot al massimo 8 auto (i bot nei posti liberi);
// - chi crea sceglie pista (una delle 30, tutte aperte), giri (3, 5 o 10) e sparo (acceso o spento = corsa pulita),
//   e li cambia in sala d'attesa: i «Pronto» si azzerano;
// - si parte quando sono pronti tutti quelli in sala (si aspetta sempre tutti); chi entra a gara partita guarda;
// - quando arriva il primo gli altri hanno 30 secondi; gratis, 5 gettoni a chi vince se in gara c'erano almeno 2
//   persone (se vince un bot nessun premio).
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo, EMPTY_GRACE } from './sala-dal-vivo.js';

const KEY = 'ruggine';
export const GAME = 'ruggine-89';
export const LIMIT = 8;
export const GIRI = [3, 5, 10];
export const MAX_LIVELLO = 30;
export const MAX_BOT = 5;
export const PUNTI = 520; // punti del tracciato a giro (public/ruggine/piste.js, N)
export const BOT_NOMI = ['Scorpione', 'Avvoltoio', 'Iena', 'Coyote', 'Sciacallo'];
const ATTESA_VIA = 4500; // dal «tutti pronti» alla luce verde: semaforo negli ultimi 3 secondi
export const DOPO_PRIMO = 30000;
const GIRO_MINIMO = 8000; // nessuna pista si gira sotto gli 8 secondi
const PUNTI_AL_SECONDO = 90; // un'auto col nitro fa al massimo circa 60 punti al secondo
const DURATA_MAX = 15 * 60000;

const intero = (v, min, max, base) => (Number.isInteger(v) && v >= min && v <= max ? v : base);
export function impostazioni(p, prima = {}) {
  return {
    livello: intero(p?.livello, 1, MAX_LIVELLO, prima.livello ?? 1),
    giri: GIRI.includes(p?.giri) ? p.giri : (prima.giri ?? 3),
    sparo: typeof p?.sparo === 'boolean' ? p.sparo : (prima.sparo ?? true),
    bot: intero(p?.bot, 0, MAX_BOT, prima.bot ?? 0)
  };
}
// nome della corsa per la Lobby e la bacheca: «Livello 12 · 5 giri · sparo acceso»
export function nomeCorsa(r) {
  return (
    (r.livello === 1 ? 'GP della Raffineria' : 'Livello ' + r.livello) +
    ' · ' +
    r.giri +
    ' giri · sparo ' +
    (r.sparo ? 'acceso' : 'spento')
  );
}
// classifica di fine corsa: chi è arrivato in ordine d'arrivo, poi chi ha fatto più strada
export function classifica(righe) {
  return [...righe]
    .sort((a, b) => (a.arrivo ?? Infinity) - (b.arrivo ?? Infinity) || (b.strada ?? 0) - (a.strada ?? 0))
    .map((r, i) => ({ ...r, posto: i + 1 }));
}
// pacchetto della posizione: numeri dentro i limiti (le piste stanno dentro ±130 m), se no null
export function leggiPosa(p) {
  const { x, z, a, v, s } = p || {};
  if (![x, z, a, v, s].every(Number.isFinite)) return null;
  if (Math.abs(x) > 300 || Math.abs(z) > 300 || Math.abs(v) > 60 || Math.abs(a) > 1000) return null;
  return [
    Math.round(x * 100) / 100,
    Math.round(z * 100) / 100,
    Math.round(a * 1000) / 1000,
    Math.round(v * 10) / 10,
    p.st ? 1 : 0,
    Math.round(s)
  ];
}

export class RuggineRoom extends SalaDalVivo {
  constructor(ctx, env) {
    super(ctx, env, { tag: KEY, label: 'Ruggine 89' });
  }

  fase(room, now = Date.now()) {
    return room.fase === 'via' && now >= room.viaAt ? 'corsa' : room.fase;
  }
  // chi decide le impostazioni e guida i bot: chi ha creato, se no chi è in sala da più tempo
  capo(room) {
    const presenti = this.connections().map(({ member }) => member);
    if (presenti.some(m => m.id === room.creatore)) return room.creatore;
    return presenti.sort((a, b) => a.dal - b.dal)[0]?.id ?? null;
  }
  // i bot di questa corsa: quanti ne ha scelti chi crea, nei posti lasciati liberi dalle persone
  botInCorsa(room, persone) {
    return Math.max(0, Math.min(room.bot, LIMIT - persone));
  }

  state(room, now = Date.now()) {
    const gara = room.gara || {};
    return {
      room: room.room,
      number: room.number,
      creatore: room.creatore,
      creatoreNome: room.creatoreNome,
      capo: this.capo(room),
      fase: this.fase(room, now),
      livello: room.livello,
      giri: room.giri,
      sparo: room.sparo,
      bot: room.bot,
      corsa: room.corsa,
      viaTra: room.viaAt ? room.viaAt - now : null,
      fineTra: room.fineAt ? room.fineAt - now : null,
      piloti: this.connections().map(({ member: m }) => ({
        id: m.id,
        name: m.name,
        posto: m.posto,
        pronto: !!m.pronto,
        inGara: !!gara[m.id]
      })),
      // in gara: chi corre (persone e bot) con la sua casella di partenza
      gara: Object.entries(gara).map(([id, r]) => ({
        id,
        name: r.name,
        bot: r.bot ?? null,
        posto: r.posto ?? null,
        griglia: r.griglia,
        arrivo: r.arrivo ?? null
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
      game: GAME,
      phase: 'playing',
      players,
      online: players.length,
      courseName: nomeCorsa(room) + (room.bot ? ' · ' + room.bot + ' bot' : ''),
      capacity: LIMIT,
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
  async aggiornaLobby(room) {
    room.revision++;
    await this.salva(room);
    await this.lobby('update', this.summary(room));
  }
  // sveglia: luce verde, 30 secondi dopo il primo, tetto della corsa, o sala vuota da chiudere
  async sveglia(room) {
    const tempi = [],
      f = this.fase(room);
    if (f === 'via') tempi.push(room.viaAt);
    if (f === 'via' || f === 'corsa') tempi.push(room.fineAt ?? room.chiusaAt);
    if (room.vuotaDa) tempi.push(room.vuotaDa + EMPTY_GRACE);
    const quando = Math.min(...tempi.filter(Number.isFinite));
    if (Number.isFinite(quando)) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, quando));
    else await this.ctx.storage.deleteAlarm();
  }

  fetch(req) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const url = new URL(req.url),
        path = url.pathname;
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      let room = await this.ctx.storage.get(KEY);
      if (path === '/ruggine/init' && req.method === 'POST' && !room) {
        const body = await req.json();
        room = {
          room: body.room,
          number: body.number,
          creatore: user.player,
          creatoreNome: String(user.name || '').slice(0, 45),
          fase: 'attesa',
          ...impostazioni(body),
          corsa: 0,
          created: Date.now(),
          revision: 0,
          vuotaDa: Date.now()
        };
        await this.salva(room);
        await this.sveglia(room);
        return json({ state: this.state(room), summary: this.summary(room) });
      }
      if (!room) return json({ error: 'Questa gara è terminata.' }, 404);
      if (path === '/ruggine/state' && req.method === 'GET') return json({ state: this.state(room) });
      if (path !== '/ruggine/ws' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return json({ error: MSG.live }, 426);
      const peers = this.connections(),
        previous = peers.find(({ member }) => member.id === user.player);
      if (!previous && peers.length >= LIMIT) return json({ error: 'Gara al completo.' }, 409);
      if (previous) this.replace(previous, 'Gara aperta in un’altra finestra');
      // colore e numero dell'auto: il primo posto libero (resta a chi si ricollega)
      const posto =
        previous?.member.posto ??
        Array.from({ length: LIMIT }, (_, i) => i).find(i => peers.every(({ member }) => member.posto !== i));
      delete room.vuotaDa;
      const reply = this.accept({
        kind: KEY,
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: String(user.name || '').slice(0, 45),
        posto,
        dal: previous?.member.dal ?? Date.now(),
        pronto: previous?.member.pronto ?? false,
        seq: 0,
        sentAt: 0,
        botSeq: 0,
        botAt: 0,
        colpoAt: 0
      });
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
      await this.aggiornaLobby(room);
      return reply;
    });
  }

  message(socket, message) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (typeof message !== 'string' || message.length > 600) return;
      const member = socket.deserializeAttachment(),
        now = Date.now();
      if (!member || member.closed) return;
      let p;
      try {
        p = JSON.parse(message);
      } catch {
        return;
      }
      const room = (this.room ??= await this.ctx.storage.get(KEY));
      if (!room) return;
      const f = this.fase(room, now);
      if (p?.type === 'pronto') {
        if (f !== 'attesa' && f !== 'fine') return;
        member.pronto = p.si !== false;
        socket.serializeAttachment(member);
        if (!(await this.forseVia(room))) this.manda(room);
        return;
      }
      if (p?.type === 'imposta') {
        if ((f !== 'attesa' && f !== 'fine') || member.id !== this.capo(room)) return;
        Object.assign(room, impostazioni(p, room));
        // cambiata la gara: tutti di nuovo «non pronto»
        for (const { socket: s, member: m } of this.connections()) {
          m.pronto = false;
          s.serializeAttachment(m);
        }
        this.manda(room);
        await this.aggiornaLobby(room);
        return;
      }
      if (f !== 'via' && f !== 'corsa') return;
      if (p?.type === 'pose') {
        const rec = room.gara?.[member.id];
        if (!rec || !Number.isSafeInteger(p.seq) || p.seq <= member.seq || now - member.sentAt < 60) return;
        const pose = leggiPosa(p);
        if (!pose) return;
        member.seq = p.seq;
        member.sentAt = now;
        socket.serializeAttachment(member);
        this.sendAll({ type: 'pose', id: member.id, p: pose }, undefined, socket);
        if (this.strada(room, rec, pose[5], now)) await this.dopoArrivo(room, now);
        return;
      }
      if (p?.type === 'bots') {
        if (member.id !== this.capo(room) || !Array.isArray(p.b) || p.b.length > MAX_BOT) return;
        if (!Number.isSafeInteger(p.seq) || p.seq <= member.botSeq || now - member.botAt < 60) return;
        member.botSeq = p.seq;
        member.botAt = now;
        socket.serializeAttachment(member);
        const b = p.b.map(q =>
          Array.isArray(q) ? leggiPosa({ x: q[0], z: q[1], a: q[2], v: q[3], st: q[4], s: q[5] }) : null
        );
        if (b.some(q => !q)) return;
        this.sendAll({ type: 'bots', b }, undefined, socket);
        let arrivato = false;
        b.forEach((q, k) => {
          const rec = room.gara?.['bot' + k];
          if (rec && this.strada(room, rec, q[5], now)) arrivato = true;
        });
        if (arrivato) await this.dopoArrivo(room, now);
        return;
      }
      // colpi e bidoni: solo con lo sparo acceso, passano agli altri così come sono (al massimo 3 al secondo)
      if (!room.sparo) return;
      if (p?.type === 'colpo' && [p.x, p.z, p.a, p.v].every(Number.isFinite)) {
        const bot = Number.isInteger(p.bot) && p.bot >= 0 && p.bot < MAX_BOT ? p.bot : null;
        if (bot !== null && member.id !== this.capo(room)) return;
        if (bot === null) {
          if (now - member.colpoAt < 300) return;
          member.colpoAt = now;
          socket.serializeAttachment(member);
        }
        this.sendAll(
          { type: 'colpo', id: bot === null ? member.id : 'bot' + bot, x: p.x, z: p.z, a: p.a, v: p.v },
          undefined,
          socket
        );
      } else if (p?.type === 'bidone' && Number.isInteger(p.k) && p.k >= 0 && p.k < 12)
        this.sendAll({ type: 'bidone', k: p.k }, undefined, socket);
    });
  }

  // strada fatta da un'auto (persona o bot): niente salti più veloci di un'auto vera; true se è appena arrivata
  strada(room, rec, s, now) {
    if (rec.arrivo != null) return false;
    const dt = Math.max(0.05, (now - (rec.at ?? room.viaAt)) / 1000);
    if (s > (rec.strada ?? 0) + PUNTI_AL_SECONDO * dt + 30) return false;
    rec.strada = Math.max(rec.strada ?? 0, s);
    rec.at = now;
    if (s < room.giri * PUNTI || now - room.viaAt < room.giri * GIRO_MINIMO) return false;
    rec.arrivo = now - room.viaAt;
    return true;
  }
  async dopoArrivo(room, now) {
    // il primo è arrivato: 30 secondi agli altri
    if (room.fineAt == null) room.fineAt = now + DOPO_PRIMO;
    if (!(await this.forseFine(room, now))) {
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
    }
  }

  // tutti pronti (almeno uno in sala): la corsa parte col semaforo
  async forseVia(room) {
    const presenti = this.connections();
    if (!presenti.length || !presenti.every(({ member }) => member.pronto)) return false;
    const now = Date.now();
    // griglia: le persone in ordine casuale, poi i bot in fondo
    const persone = presenti.map(({ member }) => member).sort(() => Math.random() - 0.5);
    room.gara = {};
    persone.forEach((m, i) => (room.gara[m.id] = { name: m.name, posto: m.posto, griglia: i, strada: 0 }));
    const bots = this.botInCorsa(room, persone.length);
    for (let k = 0; k < bots; k++)
      room.gara['bot' + k] = { name: BOT_NOMI[k], bot: k, griglia: persone.length + k, strada: 0 };
    room.persone = persone.length;
    for (const { socket, member } of presenti) {
      member.pronto = false;
      member.seq = 0;
      member.botSeq = 0;
      socket.serializeAttachment(member);
    }
    room.corsa = (room.corsa || 0) + 1;
    room.fase = 'via';
    room.viaAt = now + ATTESA_VIA;
    room.fineAt = null;
    room.chiusaAt = room.viaAt + DURATA_MAX;
    room.esito = null;
    await this.salva(room);
    this.manda(room);
    await this.sveglia(room);
    await this.aggiornaLobby(room);
    return true;
  }

  // corsa finita? (30 secondi dopo il primo, tutti arrivati, tetto, o nessuna persona più in pista)
  async forseFine(room, now = Date.now()) {
    const f = this.fase(room, now);
    if (f !== 'via' && f !== 'corsa') return false;
    const gara = room.gara || {};
    const inPista = this.connections()
      .map(({ member }) => member.id)
      .filter(id => gara[id]);
    const basta =
      (room.fineAt != null && now >= room.fineAt) ||
      now >= room.chiusaAt ||
      (Object.values(gara).some(r => r.arrivo != null) && inPista.every(id => gara[id].arrivo != null)) ||
      !inPista.length;
    if (!basta) return false;
    await this.concludi(room);
    this.manda(room);
    await this.sveglia(room);
    await this.aggiornaLobby(room);
    return true;
  }

  async concludi(room) {
    const tabella = classifica(
      Object.entries(room.gara || {}).map(([id, r]) => ({
        id,
        name: r.name,
        bot: r.bot ?? null,
        arrivo: r.arrivo ?? null,
        strada: r.strada ?? 0
      }))
    ).map(({ id, name, bot, arrivo, posto }) => ({ id, name, bot, arrivo, posto }));
    const primo = tabella[0];
    // premio a chi vince, se è una persona arrivata davvero e in gara c'erano almeno 2 persone
    const vincitori =
      primo && primo.bot === null && primo.arrivo != null && (room.persone || 0) >= 2
        ? [{ id: primo.id, name: primo.name }]
        : [];
    room.fase = 'fine';
    room.fineAt = null;
    room.esito = { classifica: tabella, vincitori };
    await this.salva(room);
    if (vincitori.length)
      await this.reportResult({
        key: room.room + ':ruggine:' + room.corsa,
        game: GAME,
        mode: 'people',
        winners: vincitori
      });
  }

  close(socket) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (!this.markClosed(socket)) return;
      const room = await this.ctx.storage.get(KEY);
      if (!room) return;
      this.room = room;
      if (!this.connections().length) room.vuotaDa = Date.now();
      // chi esce dalla sala d'attesa non blocca gli altri: se ora sono pronti tutti si parte
      const f = this.fase(room);
      if ((f === 'attesa' || f === 'fine') && (await this.forseVia(room))) return;
      if (!(await this.forseFine(room))) {
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
        await this.aggiornaLobby(room);
      }
    });
  }

  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.ctx.storage.get(KEY);
      if (!room) return;
      this.room = room;
      if (room.vuotaDa && Date.now() - room.vuotaDa >= EMPTY_GRACE - 100) {
        if (await this.closeIfEmpty(room, this.summary(room))) {
          await this.ctx.storage.deleteAll();
          this.room = null;
          return;
        }
        delete room.vuotaDa;
      }
      // luce verde: lo stato con la fase nuova
      if (!(await this.forseFine(room))) {
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
      }
    });
  }
}
