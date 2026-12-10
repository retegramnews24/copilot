// Binotto GT in più giocatori (docs/binotto-gt.md, «Tappa 2»), sulla base comune delle sale dal vivo
// (sala-dal-vivo.js). Ogni telefono guida la sua auto e manda 10 volte al secondo dove si trova; il server rimanda le
// posizioni agli altri (le auto si attraversano: niente urti) e controlla i giri con la stessa pista e lo stesso
// cronometro del telefono (public/binotto-gt/pista.js, giro.js): settori in ordine, almeno MIN_GIRO, niente salti più
// veloci di VEL_MAX, orologio del telefono vicino a quello del server. Scelte del proprietario (10 dicembre 2026):
// - due modi, li sceglie chi crea: gara a giri (3, 5 o 10) o miglior giro in 5, 10 o 15 minuti;
// - griglia dal più lento al più veloce (giro migliore nella stanza, o quello del telefono; chi non ha tempi davanti);
// - nella gara a giri, quando il primo arriva gli altri hanno 30 secondi; nel miglior giro, finito il tempo si chiude
//   il giro in corso;
// - chi entra a corsa partita guarda e corre la prossima (nel miglior giro entra subito in pista);
// - con 4 ruote fuori o l'auto rimessa in pista il giro conta ma non vale come giro migliore;
// - gratis, 5 gettoni a chi vince (con almeno 2 piloti che hanno fatto un giro).
import { costruisciPista, localizza } from '../../public/binotto-gt/pista.js';
import { nuovoGiro, aggiornaGiro, sporca, invalida } from '../../public/binotto-gt/giro.js';
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo, EMPTY_GRACE } from './sala-dal-vivo.js';

const KEY = 'binotto-gt';
const LIMIT = 8;
export const MIN_GIRO = 45000; // un giro dell'Autodromo Binotto non si fa sotto i 45 secondi
const VEL_MAX = 100; // m/s, l'auto non arriva a 290 km/h
const ATTESA_VIA = 7000; // dal «Via!» alla luce verde: semaforo negli ultimi 5 secondi
export const DOPO_PRIMO = 30000;
const DOPO_TEMPO = 180000; // miglior giro: al massimo 3 minuti per chiudere l'ultimo giro
export const GIRI = [3, 5, 10];
export const MINUTI = [5, 10, 15];

let pista = null;
const laPista = () => (pista ??= costruisciPista());
const colore = c =>
  typeof c === 'string' && /^#?[0-9a-f]{6}$/i.test(c) ? '#' + c.replace('#', '').toLowerCase() : null;
const tempoOk = v => (Number.isFinite(v) && v >= MIN_GIRO && v < 3600000 ? Math.round(v) : null);

// ordine di partenza: prima chi non ha tempi, poi dal giro più lento al più veloce
export function ordineGriglia(piloti) {
  return [...piloti]
    .sort((a, b) => (b.migliore ?? Infinity) - (a.migliore ?? Infinity) || String(a.id).localeCompare(b.id))
    .map(p => p.id);
}

// classifica di fine corsa. Gara a giri: chi è arrivato in ordine d'arrivo, poi più giri e più strada fatta.
// Miglior giro: dal giro migliore più basso (chi non ne ha uno valido in fondo).
export function classifica(modo, righe) {
  const lista = [...righe];
  if (modo === 'tempo')
    lista.sort((a, b) => (a.migliore ?? Infinity) - (b.migliore ?? Infinity) || b.giri - a.giri);
  else
    lista.sort(
      (a, b) =>
        (a.arrivo ?? Infinity) - (b.arrivo ?? Infinity) ||
        b.giri - a.giri ||
        (b.strada ?? 0) - (a.strada ?? 0)
    );
  return lista.map((r, i) => ({ ...r, posto: i + 1 }));
}

// pacchetto della posizione dal telefono: numeri dentro i limiti, se no null
export function leggiPosa(p) {
  const { x, z, h, u, st, t } = p;
  if (![x, z, h, u, st, t].every(Number.isFinite)) return null;
  if (Math.abs(x) > 1500 || Math.abs(z) > 1500 || Math.abs(u) > VEL_MAX || Math.abs(st) > 1) return null;
  return {
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    h: Math.round(h * 1000) / 1000,
    u: Math.round(u * 10) / 10,
    st: Math.round(st * 100) / 100,
    fr: p.fr ? 1 : 0,
    t: Math.round(t)
  };
}

export class BinottoGTRoom extends SalaDalVivo {
  constructor(ctx, env) {
    super(ctx, env, { tag: KEY, label: 'Binotto GT' });
  }

  // fase vera adesso: dopo la luce verde la partenza diventa corsa
  fase(room, now = Date.now()) {
    return room.fase === 'via' && now >= room.viaAt ? 'corsa' : room.fase;
  }

  piloti(room) {
    const gara = room.gara || {};
    return this.connections().map(({ member: m }) => {
      const g = gara[m.id];
      return {
        id: m.id,
        name: m.name,
        colori: m.colori,
        inGara: !!g,
        griglia: g?.griglia ?? null,
        giri: g?.giri ?? 0,
        migliore: g?.migliore ?? null,
        ultimo: g?.ultimo ?? null,
        arrivo: g?.arrivo ?? null,
        finito: !!g?.finito
      };
    });
  }

  state(room, now = Date.now()) {
    return {
      room: room.room,
      number: room.number,
      creatore: room.creatore,
      creatoreNome: room.creatoreNome,
      fase: this.fase(room, now),
      modo: room.modo,
      giri: room.giri,
      minuti: room.minuti,
      corsa: room.corsa,
      viaTra: room.viaAt ? room.viaAt - now : null,
      fineTra: room.fineAt ? room.fineAt - now : null,
      piloti: this.piloti(room),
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
      courseName: 'Autodromo Binotto',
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

  // sveglia: fine della corsa che scade, o sala vuota da chiudere
  async sveglia(room) {
    const tempi = [];
    const f = this.fase(room),
      now = Date.now();
    if (f === 'via' || f === 'corsa') {
      // gara a giri: 30 secondi dopo il primo arrivato (o il tetto); miglior giro: fine del tempo, poi il tetto
      if (room.modo === 'giri') tempi.push(room.fineAt ?? room.chiusaAt);
      else tempi.push(now < room.fineAt ? room.fineAt : room.chiusaAt);
    }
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
      if (path === '/binotto-gt/init' && req.method === 'POST' && !room) {
        const { room: id, number } = await req.json();
        room = {
          room: id,
          number,
          creatore: user.player,
          creatoreNome: String(user.name || '').slice(0, 45),
          fase: 'attesa',
          modo: 'giri',
          giri: 5,
          minuti: 10,
          corsa: 0,
          created: Date.now(),
          revision: 0,
          migliori: {},
          vuotaDa: Date.now()
        };
        await this.salva(room);
        await this.sveglia(room);
        return json({ state: this.state(room), summary: this.summary(room) });
      }
      if (!room) return json({ error: 'Questa corsa è terminata.' }, 404);
      if (path === '/binotto-gt/state' && req.method === 'GET') return json({ state: this.state(room) });
      if (path !== '/binotto-gt/ws' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return json({ error: MSG.live }, 426);
      const peers = this.connections(),
        previous = peers.find(({ member }) => member.id === user.player);
      if (!previous && peers.length >= LIMIT) return json({ error: 'Corsa al completo.' }, 409);
      if (previous) this.replace(previous, 'Corsa aperta in un’altra finestra');
      // colori del personaggio (maglietta e pantaloncini) dall'indirizzo del collegamento
      const colori = {
        scocca: colore(url.searchParams.get('s')) ?? previous?.member.colori?.scocca ?? '#c8102e',
        striscia: colore(url.searchParams.get('t')) ?? previous?.member.colori?.striscia ?? '#f2c230'
      };
      const now = Date.now();
      // miglior giro: chi arriva a corsa partita entra subito in pista (dai box, senza posto in griglia)
      const f = this.fase(room, now);
      if (
        room.modo === 'tempo' &&
        (f === 'via' || f === 'corsa') &&
        now < room.fineAt &&
        !room.gara?.[user.player]
      )
        room.gara[user.player] = { name: String(user.name).slice(0, 45), griglia: null, giri: 0 };
      delete room.vuotaDa;
      const reply = this.accept({
        kind: KEY,
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: String(user.name || '').slice(0, 45),
        colori,
        dichiarato: null,
        pose: previous?.member.pose ?? null,
        seq: 0,
        sentAt: 0,
        // giro in corso controllato dal server (si tiene se la stessa persona riapre da un'altra finestra)
        corsa: previous?.member.corsa ?? null,
        giro: previous?.member.giro ?? null,
        ultimaT: previous?.member.ultimaT ?? null,
        ultimaX: previous?.member.ultimaX ?? null,
        ultimaZ: previous?.member.ultimaZ ?? null,
        indice: previous?.member.indice ?? -1
      });
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
      await this.aggiornaLobby(room);
      return reply;
    });
  }

  async aggiornaLobby(room) {
    room.revision++;
    await this.salva(room);
    await this.lobby('update', this.summary(room));
  }

  message(socket, message) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (typeof message !== 'string' || message.length > 420) return;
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
      if (p?.type === 'ciao') {
        member.dichiarato = tempoOk(p.migliore);
        socket.serializeAttachment(member);
        return;
      }
      if (p?.type === 'via') return this.via(room, member, p);
      if (p?.type !== 'pose' || !Number.isSafeInteger(p.seq) || p.seq <= member.seq) return;
      if (now - member.sentAt < 60) return;
      const pose = leggiPosa(p);
      if (!pose) return;
      member.seq = p.seq;
      member.sentAt = now;
      member.pose = pose;
      const cambiato = this.controllaGiro(room, member, pose, p, now);
      socket.serializeAttachment(member);
      const rec = room.gara?.[member.id];
      this.sendAll(
        {
          type: 'pose',
          id: member.id,
          p: [pose.x, pose.z, pose.h, pose.u, pose.st, pose.fr, rec?.giri ?? 0]
        },
        undefined,
        socket
      );
      if (cambiato) {
        await this.forseFine(room, now);
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
      } else if (await this.forseFine(room, now)) {
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
      }
    });
  }

  // «Via!»: chi ha creato la stanza (o chiunque se non c'è più) fa partire una corsa nuova
  async via(room, member, p) {
    const f = this.fase(room);
    if (f !== 'attesa' && f !== 'fine') return;
    const presenti = this.connections();
    if (member.id !== room.creatore && presenti.some(({ member: m }) => m.id === room.creatore)) return;
    room.modo = p.modo === 'tempo' ? 'tempo' : 'giri';
    if (GIRI.includes(p.giri)) room.giri = p.giri;
    if (MINUTI.includes(p.minuti)) room.minuti = p.minuti;
    const now = Date.now();
    const piloti = presenti.map(({ member: m }) => ({
      id: m.id,
      name: m.name,
      migliore: room.migliori?.[m.id] ?? m.dichiarato ?? null
    }));
    const ordine = ordineGriglia(piloti);
    room.gara = {};
    for (const pil of piloti)
      room.gara[pil.id] = {
        name: pil.name,
        griglia: ordine.indexOf(pil.id),
        giri: 0,
        migliore: null,
        ultimo: null
      };
    room.corsa = (room.corsa || 0) + 1;
    room.fase = 'via';
    room.viaAt = now + ATTESA_VIA;
    room.esito = null;
    if (room.modo === 'tempo') {
      room.fineAt = room.viaAt + room.minuti * 60000;
      room.chiusaAt = room.fineAt + DOPO_TEMPO;
    } else {
      room.fineAt = null;
      room.chiusaAt = room.viaAt + room.giri * 6 * 60000; // al massimo 6 minuti a giro
    }
    await this.salva(room);
    this.manda(room);
    await this.sveglia(room);
  }

  // giro controllato dal server; true se è cambiato qualcosa da dire a tutti
  controllaGiro(room, member, pose, p, now) {
    const f = this.fase(room, now);
    const rec = room.gara?.[member.id];
    if ((f !== 'corsa' && f !== 'via') || !rec || rec.arrivo != null || rec.finito) return false;
    if (member.corsa !== room.corsa) {
      member.corsa = room.corsa;
      member.giro = null;
      member.ultimaT = null;
    }
    // l'orologio del telefono (millisecondi dalla luce verde) deve stare vicino a quello del server
    if (pose.t < 0 || Math.abs(pose.t - (now - room.viaAt)) > 5000) return false;
    const P = laPista();
    member.giro ??= nuovoGiro(P);
    const g = member.giro;
    const l = localizza(P, pose.x, pose.z, member.indice);
    member.indice = l.i;
    let dt = 0;
    if (member.ultimaT !== null) {
      dt = (pose.t - member.ultimaT) / 1000;
      if (dt <= 0) return false;
      const salto = Math.hypot(pose.x - member.ultimaX, pose.z - member.ultimaZ);
      // rimessa in pista (r): si sposta di lato, il giro conta ma non vale per il record; un salto senza r no
      if (salto > VEL_MAX * dt + 10) {
        if (p.r) sporca(g);
        else invalida(g);
      }
    }
    if (p.f || p.r) sporca(g);
    member.ultimaT = pose.t;
    member.ultimaX = pose.x;
    member.ultimaZ = pose.z;
    rec.strada = rec.giri * P.lunghezza + l.s;
    let cambiato = false;
    for (const e of aggiornaGiro(g, l.s, dt)) {
      if (e.tipo !== 'giro') continue;
      const ms = Math.round(e.tempo * 1000);
      if (ms < MIN_GIRO) continue;
      rec.giri++;
      rec.ultimo = ms;
      if (e.pulito && (rec.migliore == null || ms < rec.migliore)) rec.migliore = ms;
      if (e.pulito && (room.migliori[member.id] == null || ms < room.migliori[member.id]))
        room.migliori[member.id] = ms;
      if (room.modo === 'giri' && rec.giri >= room.giri) {
        rec.arrivo = pose.t;
        if (room.fineAt == null) room.fineAt = now + DOPO_PRIMO; // il primo è arrivato: 30 secondi agli altri
      }
      if (room.modo === 'tempo' && now >= room.fineAt) rec.finito = true;
      cambiato = true;
    }
    return cambiato;
  }

  // corsa finita? (tempo scaduto, tutti arrivati o nessuno più in pista) → classifica e premio
  async forseFine(room, now = Date.now()) {
    const f = this.fase(room, now);
    if (f !== 'corsa' && f !== 'via') return false;
    const gara = room.gara || {};
    const inPista = this.connections()
      .map(({ member }) => member.id)
      .filter(id => gara[id]);
    const finiti = id => gara[id].arrivo != null || gara[id].finito;
    let basta = false;
    if (room.modo === 'giri')
      basta =
        (room.fineAt != null && now >= room.fineAt) ||
        now >= room.chiusaAt ||
        (Object.values(gara).some(r => r.arrivo != null) && inPista.every(finiti)) ||
        (f === 'corsa' && !inPista.length);
    else
      basta =
        now >= room.chiusaAt ||
        (now >= room.fineAt && inPista.every(finiti)) ||
        (f === 'corsa' && !inPista.length);
    if (!basta) return false;
    await this.concludi(room);
    return true;
  }

  async concludi(room) {
    const righe = Object.entries(room.gara || {}).map(([id, r]) => ({
      id,
      name: r.name,
      giri: r.giri,
      arrivo: r.arrivo ?? null,
      migliore: r.migliore ?? null,
      strada: r.strada ?? 0
    }));
    const tabella = classifica(room.modo, righe);
    // premio solo se almeno due piloti hanno fatto almeno un giro, e il primo ha davvero un risultato
    const conGiri = tabella.filter(r => r.giri > 0);
    const primo = tabella[0];
    const vale = primo && (room.modo === 'tempo' ? primo.migliore != null : primo.arrivo != null);
    const vincitori = conGiri.length >= 2 && vale ? [{ id: primo.id, name: primo.name }] : [];
    room.fase = 'fine';
    room.esito = {
      classifica: tabella.map(({ id, name, giri, arrivo, migliore, posto }) => ({
        id,
        name,
        giri,
        arrivo,
        migliore,
        posto
      })),
      vincitori
    };
    await this.salva(room);
    if (vincitori.length)
      await this.reportResult({
        key: room.room + ':binotto-gt:' + room.corsa,
        game: KEY,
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
      await this.forseFine(room);
      await this.salva(room);
      this.manda(room);
      await this.sveglia(room);
      await this.aggiornaLobby(room);
    });
  }

  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.ctx.storage.get(KEY);
      if (!room) return;
      this.room = room;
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
