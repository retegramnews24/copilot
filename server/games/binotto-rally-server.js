// Binotto Rally in più giocatori (docs/binotto-rally.md), sulla base comune delle sale dal vivo (sala-dal-vivo.js) e
// sul modello di Binotto GT (binotto-gt-server.js). Ogni telefono guida la sua auto e manda 10 volte al secondo dove
// si trova; il server rimanda le posizioni agli altri e segue ogni pilota sulla strada della prova
// (public/binotto-rally/prove.js, localizza di public/binotto-gt/pista.js). Scelte del proprietario (17 dicembre 2026):
// - tutti partono insieme e le auto si attraversano (fantasmi, niente urti), anche nel campionato;
// - prova singola (quella scelta da chi crea) o campionato di 3 o 5 prove, in ordine dalla prova scelta;
// - chi si fa rimettere in strada perde PENALITA secondi; un salto senza rimessa annulla la prova del pilota;
// - quando il primo arriva gli altri hanno DOPO_PRIMO; la prova chiude comunque dopo MAX_PROVA dal via;
// - gratis come Binotto GT: 5 gettoni a chi vince la prova con almeno 2 piloti arrivati; nel campionato niente per
//   le singole prove e 5 gettoni a chi ha il totale più basso (se almeno 2 piloti hanno finito almeno una prova);
// - nel campionato chi non arriva in una prova prende il tempo dell'ultimo arrivato più MALUS (se nessuno arriva la
//   prova non conta); la prova dopo parte da sola PAUSA_CAMPIONATO dopo la fine;
// - chi entra a prova partita guarda e corre la prossima.
import { localizza } from '../../public/binotto-gt/pista.js';
import {
  PROVE,
  PROVA_BASE,
  PENALITA,
  CAMPIONATI,
  costruisciStrada,
  tempoMinimo,
  provaEsiste,
  nomeProva
} from '../../public/binotto-rally/prove.js';
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo, EMPTY_GRACE } from './sala-dal-vivo.js';

const KEY = 'binotto-rally';
const LIMIT = 8;
const VEL_POSA = 100; // m/s: velocità che il telefono può dichiarare (come Binotto GT)
export const VEL_SALTO = 60; // m/s: uno spostamento più veloce tra due pose, senza rimessa, annulla la prova
const ATTESA_VIA = 7000; // dal «Via!» alla luce verde: semaforo negli ultimi 5 secondi
const OROLOGIO = 5000; // l'orologio del telefono può stare al massimo 5 secondi lontano da quello del server
export const DOPO_PRIMO = 60000; // dopo il primo arrivato, gli altri hanno un minuto
export const MAX_PROVA = 8 * 60000; // una prova chiude comunque 8 minuti dopo il via
export const PAUSA_CAMPIONATO = 20000;
export const MALUS = 30000; // campionato: chi non arriva prende il tempo dell'ultimo arrivato più 30 secondi
const NUMERI_CAMPIONATO = Object.values(CAMPIONATI); // 3 o 5 prove

const colore = c =>
  typeof c === 'string' && /^#?[0-9a-f]{6}$/i.test(c) ? '#' + c.replace('#', '').toLowerCase() : null;
const laProva = room => (provaEsiste(room?.prova) ? room.prova : PROVA_BASE);

// le prove del campionato: n prove in ordine dalla prova scelta, a giro
export function calendarioRally(prova, n) {
  const i = Math.max(
    0,
    PROVE.findIndex(p => p.id === prova)
  );
  return Array.from({ length: Math.min(n, PROVE.length) }, (_, k) => PROVE[(i + k) % PROVE.length].id);
}

// classifica di fine prova: chi è arrivato dal tempo più basso (penalità comprese), poi gli altri da chi ha fatto
// più strada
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

// classifica del campionato: il totale delle prove che contano (chi non è arrivato, o non c'era, prende il tempo
// dell'ultimo arrivato più MALUS); dal totale più basso, a pari totale chi ha finito più prove
export function classificaCampionato(c) {
  if (!c) return [];
  return Object.entries(c.piloti || {})
    .map(([id, name]) => {
      let totale = 0,
        prove = 0;
      for (const p of c.contate || []) {
        const t = p.tempi[id];
        if (t != null) prove++;
        totale += t ?? p.malus;
      }
      return { id, name, totale, prove };
    })
    .sort((a, b) => a.totale - b.totale || b.prove - a.prove || String(a.name).localeCompare(b.name))
    .map((r, i) => ({ ...r, posto: i + 1 }));
}

// pacchetto della posizione dal telefono: numeri dentro i limiti, se no null
export function leggiPosa(p) {
  const { x, z, h, u, st, t } = p || {};
  if (![x, z, h, u, st, t].every(Number.isFinite)) return null;
  if (Math.abs(x) > 4000 || Math.abs(z) > 4000 || Math.abs(u) > VEL_POSA || Math.abs(st) > 1) return null;
  return {
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    h: Math.round(h * 1000) / 1000,
    u: Math.round(u * 10) / 10,
    st: Math.round(st * 100) / 100,
    fr: p.fr ? 1 : 0,
    t: Math.round(t),
    r: p.r === 1 || p.r === true ? 1 : 0
  };
}

export class BinottoRallyRoom extends SalaDalVivo {
  constructor(ctx, env) {
    super(ctx, env, { tag: KEY, label: 'Binotto Rally' });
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
        arrivo: g?.arrivo ?? null,
        penalita: g?.penalita ?? 0,
        strada: Math.round(g?.strada ?? 0),
        finito: !!g?.finito
      };
    });
  }

  state(room, now = Date.now()) {
    const c = room.campionato;
    return {
      room: room.room,
      number: room.number,
      creatore: room.creatore,
      creatoreNome: room.creatoreNome,
      fase: this.fase(room, now),
      tipo: room.tipo === 'campionato' ? 'campionato' : 'singola',
      prova: laProva(room),
      viaTra: room.viaAt ? room.viaAt - now : null,
      fineTra: room.fineAt ? room.fineAt - now : null,
      corsa: room.corsa,
      piloti: this.piloti(room),
      classifica: room.esito?.classifica ?? null,
      vincitori: room.esito?.vincitori ?? [],
      campionato: c
        ? {
            prove: c.prove,
            n: c.n,
            classifica: classificaCampionato(c),
            finito: !!c.finito,
            prossimaTra: c.prossimaAt ? c.prossimaAt - now : null
          }
        : null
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
      courseName: room.campionato
        ? 'Campionato · ' + room.campionato.prove.length + ' prove'
        : nomeProva(laProva(room)),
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

  // sveglia: fine della prova che scade, prova dopo del campionato, o sala vuota da chiudere
  async sveglia(room) {
    const tempi = [];
    const f = this.fase(room);
    if (f === 'via' || f === 'corsa') tempi.push(Math.min(room.fineAt ?? Infinity, room.chiusaAt));
    if (f === 'fine' && room.campionato?.prossimaAt) tempi.push(room.campionato.prossimaAt);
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
      if (path === '/binotto-rally/init' && req.method === 'POST' && !room) {
        const { room: id, number } = await req.json();
        room = {
          room: id,
          number,
          creatore: user.player,
          creatoreNome: String(user.name || '').slice(0, 45),
          fase: 'attesa',
          tipo: 'singola',
          prova: PROVA_BASE,
          campionato: null,
          corsa: 0,
          created: Date.now(),
          revision: 0,
          vuotaDa: Date.now()
        };
        await this.salva(room);
        await this.sveglia(room);
        return json({ state: this.state(room), summary: this.summary(room) });
      }
      if (!room) return json({ error: 'Questa corsa è terminata.' }, 404);
      if (path === '/binotto-rally/state' && req.method === 'GET') return json({ state: this.state(room) });
      if (path !== '/binotto-rally/ws' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return json({ error: MSG.live }, 426);
      const peers = this.connections(),
        previous = peers.find(({ member }) => member.id === user.player);
      if (!previous && peers.length >= LIMIT) return json({ error: 'Corsa al completo.' }, 409);
      if (previous) this.replace(previous, 'Corsa aperta in un’altra finestra');
      // colori dell'auto (scocca e striscia) dall'indirizzo del collegamento, come in Binotto GT
      const colori = {
        scocca: colore(url.searchParams.get('s')) ?? previous?.member.colori?.scocca ?? '#c8102e',
        striscia: colore(url.searchParams.get('t')) ?? previous?.member.colori?.striscia ?? '#f2c230'
      };
      delete room.vuotaDa;
      const reply = this.accept({
        kind: KEY,
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: String(user.name || '').slice(0, 45),
        colori,
        pose: previous?.member.pose ?? null,
        seq: 0,
        sentAt: 0,
        // il pilota seguito dal server sulla strada (si tiene se la stessa persona riapre da un'altra finestra)
        corsa: previous?.member.corsa ?? null,
        ultimaT: previous?.member.ultimaT ?? null,
        ultimaX: previous?.member.ultimaX ?? null,
        ultimaZ: previous?.member.ultimaZ ?? null,
        ultimaS: previous?.member.ultimaS ?? null,
        indice: previous?.member.indice ?? -1,
        intermedio: previous?.member.intermedio ?? false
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
      if (p?.type === 'via') return this.via(room, member, p);
      if (p?.type !== 'pose') return;
      // il numero di sequenza è facoltativo; se c'è deve crescere
      if (p.seq !== undefined && (!Number.isSafeInteger(p.seq) || p.seq <= member.seq)) return;
      if (now - member.sentAt < 60) return;
      const pose = leggiPosa(p);
      if (!pose) return;
      if (p.seq !== undefined) member.seq = p.seq;
      member.sentAt = now;
      member.pose = pose;
      const cambiato = this.controlla(room, member, pose, now);
      socket.serializeAttachment(member);
      this.sendAll(
        { type: 'pose', id: member.id, p: [pose.x, pose.z, pose.h, pose.u, pose.st, pose.fr] },
        undefined,
        socket
      );
      const finita = await this.forseFine(room, now);
      if (cambiato || finita) {
        await this.salva(room);
        this.manda(room);
        await this.sveglia(room);
      }
    });
  }

  // «Via!»: chi ha creato la stanza (o chiunque se non c'è più) fa partire una prova singola o un campionato
  async via(room, member, p) {
    const f = this.fase(room);
    if (f !== 'attesa' && f !== 'fine') return;
    const presenti = this.connections();
    if (member.id !== room.creatore && presenti.some(({ member: m }) => m.id === room.creatore)) return;
    if (provaEsiste(p.prova)) room.prova = p.prova;
    if (p.tipo === 'campionato') {
      const n = NUMERI_CAMPIONATO.includes(p.prove) ? p.prove : CAMPIONATI.corto;
      room.tipo = 'campionato';
      room.campionato = {
        prove: calendarioRally(laProva(room), n),
        n: 0,
        piloti: {}, // id → nome di chi ha corso almeno una prova
        contate: [], // prove che contano: { prova, malus, tempi: { id: ms } }
        finito: false,
        prossimaAt: null
      };
    } else {
      room.tipo = 'singola';
      room.campionato = null;
    }
    await this.avviaProva(room);
  }

  // una prova nuova (anche la prova dopo del campionato): tutti insieme dal via, semaforo, tempi
  async avviaProva(room, now = Date.now()) {
    const c = room.campionato;
    if (c) {
      room.prova = c.prove[c.n];
      c.prossimaAt = null;
    }
    room.gara = {};
    for (const { member: m } of this.connections())
      room.gara[m.id] = { name: m.name, arrivo: null, penalita: 0, strada: 0, finito: false };
    room.corsa = (room.corsa || 0) + 1;
    room.fase = 'via';
    room.viaAt = now + ATTESA_VIA;
    room.fineAt = null;
    room.chiusaAt = room.viaAt + MAX_PROVA;
    room.esito = null;
    await this.salva(room);
    this.manda(room);
    await this.sveglia(room);
    await this.aggiornaLobby(room);
  }

  // il pilota seguito dal server sulla strada; true se è cambiato qualcosa da dire a tutti
  controlla(room, member, pose, now) {
    const rec = room.gara?.[member.id];
    if (this.fase(room, now) !== 'corsa' || !rec || rec.arrivo != null || rec.finito) return false;
    if (member.corsa !== room.corsa) {
      member.corsa = room.corsa;
      member.ultimaT = member.ultimaX = member.ultimaZ = member.ultimaS = null;
      member.indice = -1;
      member.intermedio = false;
    }
    // l'orologio del telefono (millisecondi dalla luce verde) deve stare vicino a quello del server
    if (pose.t < 0 || Math.abs(pose.t - (now - room.viaAt)) > OROLOGIO) return false;
    if (member.ultimaT !== null && pose.t <= member.ultimaT) return false;
    const S = costruisciStrada(laProva(room));
    // (dopo una rimessa l'auto può essere lontana dall'ultimo punto: si cerca su tutta la strada)
    const l = localizza(S, pose.x, pose.z, pose.r ? -1 : member.indice);
    member.indice = l.i;
    let cambiato = false;
    // rimessa in strada: PENALITA secondi in più, e lo spostamento è permesso
    if (pose.r) {
      rec.penalita += PENALITA;
      cambiato = true;
    }
    if (member.ultimaT !== null) {
      const dt = (pose.t - member.ultimaT) / 1000;
      const salto = Math.hypot(pose.x - member.ultimaX, pose.z - member.ultimaZ);
      if (!pose.r && salto > VEL_SALTO * dt + 10) {
        // salto senza rimessa: la prova del pilota non vale (finito senza tempo)
        rec.finito = true;
        rec.annullata = true;
        return true;
      }
      // passaggi in avanti, solo se la strada fatta tra le due pose è credibile
      const s0 = member.ultimaS,
        s1 = l.s;
      if (s0 != null && s1 > s0 && s1 - s0 <= VEL_SALTO * dt + 30) {
        if (s0 < S.intermedio && s1 >= S.intermedio) member.intermedio = true;
        if (s0 < S.arrivo && s1 >= S.arrivo && member.intermedio) {
          // arrivo: il tempo tra le due pose, in proporzione alla strada
          const t = member.ultimaT + ((S.arrivo - s0) / (s1 - s0)) * (pose.t - member.ultimaT);
          rec.strada = S.arrivo - S.via;
          if (t < tempoMinimo(laProva(room))) {
            rec.finito = true;
            rec.annullata = true;
          } else {
            rec.arrivo = Math.round(t) + rec.penalita * 1000;
            rec.finito = true;
            // il primo è arrivato: un minuto agli altri
            if (room.fineAt == null) room.fineAt = Math.min(now + DOPO_PRIMO, room.chiusaAt);
          }
          return true;
        }
      }
    }
    member.ultimaT = pose.t;
    member.ultimaX = pose.x;
    member.ultimaZ = pose.z;
    member.ultimaS = l.s;
    // strada fatta dal via (le pose dietro la partenza e oltre l'arrivo non contano)
    if (l.s <= S.arrivo) rec.strada = Math.max(rec.strada || 0, l.s - S.via);
    return cambiato;
  }

  // prova finita? (un minuto dopo il primo, 8 minuti dal via, o tutti arrivati o usciti) → classifica e premio
  async forseFine(room, now = Date.now()) {
    const f = this.fase(room, now);
    if (f !== 'corsa' && f !== 'via') return false;
    const gara = room.gara || {};
    const inPista = this.connections()
      .map(({ member }) => member.id)
      .filter(id => gara[id]);
    const basta =
      (room.fineAt != null && now >= room.fineAt) ||
      now >= room.chiusaAt ||
      (f === 'corsa' && inPista.every(id => gara[id].arrivo != null || gara[id].finito));
    if (!basta) return false;
    await this.concludi(room, now);
    return true;
  }

  async concludi(room, now = Date.now()) {
    const tabella = classifica(
      Object.entries(room.gara || {}).map(([id, r]) => ({
        id,
        name: r.name,
        tempo: r.arrivo ?? null,
        penalita: r.penalita || 0,
        strada: Math.round(r.strada || 0)
      }))
    );
    const arrivati = tabella.filter(r => r.tempo != null);
    // prova singola: premio a chi vince, se almeno due piloti sono arrivati
    let vincitori = arrivati.length >= 2 ? [{ id: arrivati[0].id, name: arrivati[0].name }] : [];
    const c = room.campionato;
    if (c) {
      vincitori = []; // niente premio per la singola prova del campionato
      for (const r of tabella) c.piloti[r.id] = r.name;
      // la prova conta se qualcuno è arrivato: chi non arriva prende l'ultimo tempo più MALUS
      if (arrivati.length)
        c.contate.push({
          prova: room.prova,
          malus: Math.max(...arrivati.map(r => r.tempo)) + MALUS,
          tempi: Object.fromEntries(arrivati.map(r => [r.id, r.tempo]))
        });
      if (c.n + 1 < c.prove.length) c.prossimaAt = now + PAUSA_CAMPIONATO;
      else {
        // ultima prova: 5 gettoni a chi ha il totale più basso (con almeno due piloti che hanno finito una prova)
        c.finito = true;
        const tab = classificaCampionato(c);
        const conProve = tab.filter(r => r.prove > 0);
        if (conProve.length >= 2 && tab[0].prove > 0 && tab[0].totale < tab[1].totale)
          vincitori = [{ id: tab[0].id, name: tab[0].name }];
      }
    }
    room.fase = 'fine';
    room.esito = { classifica: tabella, vincitori: vincitori.map(v => v.id) };
    await this.salva(room);
    if (vincitori.length)
      await this.reportResult({
        key: room.room + ':binotto-rally:' + room.corsa + (c ? ':campionato' : ''),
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
      // campionato: finita la pausa, la prova dopo (se c'è ancora qualcuno)
      const c = room.campionato;
      if (this.fase(room) === 'fine' && c && !c.finito && c.prossimaAt && Date.now() >= c.prossimaAt - 50) {
        if (this.connections().length) {
          c.n++;
          await this.avviaProva(room);
          return;
        }
        c.prossimaAt = null;
      }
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
