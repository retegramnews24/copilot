// Binotto GT in più giocatori (docs/binotto-gt.md, «Tappa 2»), sulla base comune delle sale dal vivo
// (sala-dal-vivo.js). Ogni telefono guida la sua auto e manda 10 volte al secondo dove si trova; il server rimanda le
// posizioni agli altri, gira gli urti (chi ne vede uno lo racconta all'altro, come Sbinno Kart) e controlla i giri con la stessa pista e lo stesso
// cronometro del telefono (public/binotto-gt/pista.js, giro.js): settori in ordine, almeno MIN_GIRO, niente salti più
// veloci di VEL_MAX, orologio del telefono vicino a quello del server. Scelte del proprietario (10 dicembre 2026):
// - due modi, li sceglie chi crea: gara a giri (3, 5 o 10) o miglior giro in 5, 10 o 15 minuti;
// - griglia dal più lento al più veloce (giro migliore nella stanza, o quello del telefono; chi non ha tempi davanti);
// - nella gara a giri, quando il primo arriva gli altri hanno 30 secondi; nel miglior giro, finito il tempo si chiude
//   il giro in corso;
// - chi entra a corsa partita guarda e corre la prossima (nel miglior giro entra subito in pista);
// - con 4 ruote fuori o l'auto rimessa in pista il giro conta ma non vale come giro migliore;
// - gratis, 5 gettoni a chi vince (con almeno 2 piloti che hanno fatto un giro).
// Poi (10 dicembre 2026, sera): 14 piste (public/binotto-gt/circuiti.js; dal 27 dicembre 16, con le due lunghe del
// Nürburgring, solo per la gara singola) e due tipi, scelti da chi crea: gara singola
// (pista, gara a giri o miglior giro) o campionato (3, 5 o tutte le gare, in ordine di calendario dalla pista scelta,
// sempre a giri, punti F1; la gara dopo parte da sola PAUSA_CAMPIONATO dopo la fine; 5 gettoni solo a chi vince il
// campionato, non le singole gare).
// Poi (25 dicembre 2026): si correva tutti con la stessa auto, scelta da chi crea. Dal 1° gennaio 2027 (il proprietario)
// ognuno corre con quella che vuole (public/binotto-gt/veicoli.js) e la cambia fino al via e tra una gara e l'altra.
// room.auto resta solo per le pagine aperte da prima (pilota «vecchio»), che hanno ancora l'auto uguale per tutti.
// Poi (30 dicembre 2026): con la GT ognuno ha la sua livrea (public/binotto-gt/livree.js), da cambiare fino al via; la
// stessa al massimo a due piloti. Chi entra dice la preferita: se è presa, o non la dice (app vecchia), ha la prima libera
// dell'elenco, che comincia dalla menta.
// Poi (31 dicembre 2026) le hypercar: ognuna è di un pilota solo. Chi la trova già presa sceglie un'altra auto.
// Dal 2 gennaio 2027 ogni livrea ha due numeri e ogni numero è di un pilota solo, anche con la GT.
import { localizza } from '../../public/binotto-gt/pista.js';
import {
  PISTA_BASE,
  PUNTI_F1,
  calendario,
  giriDi,
  giroMassimo,
  giriSu,
  PISTE,
  giroMinimo,
  nomePista,
  pistaDa,
  pistaEsiste
} from '../../public/binotto-gt/circuiti.js';
import { VEICOLO_BASE, veicoloEsiste } from '../../public/binotto-gt/veicoli.js';
import {
  autoDiLivrea,
  livreaBase,
  livreaEsiste,
  livreeDi,
  numeriDi
} from '../../public/binotto-gt/livree.js';
import { nuovoGiro, aggiornaGiro, sporca, invalida } from '../../public/binotto-gt/giro.js';
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo, EMPTY_GRACE } from './sala-dal-vivo.js';

const KEY = 'binotto-gt';
const LIMIT = 8;
export const MIN_GIRO = 45000; // un giro dell'Autodromo Binotto non si fa sotto i 45 secondi (altre piste: giroMinimo)
const VEL_MAX = 115; // m/s: una hypercar in fondo a Le Mans, in scia, passa i 340 km/h
export const URTO_MAX = 25; // m/s: spinta più forte che un urto può raccontare
const GIRA_MAX = 7; // rad/s: rotazione più forte che un urto può dare (come in urti-pista.js)
const URTO_LONTANO = 25; // metri tra le due auto (le posizioni qui sono vecchie di un attimo)
const ATTESA_VIA = 7000; // dal «Via!» alla luce verde: semaforo negli ultimi 5 secondi
export const DOPO_PRIMO = 30000;
// miglior giro: al massimo 3 minuti per chiudere l'ultimo giro, sulle piste lunghe quanto dura un giro
const dopoTempo = pista => Math.max(180000, giroMassimo(pista) / 2);
export const GIRI = [3, 5, 10]; // sulle piste lunghe 1, 2 o 3 (circuiti.js, giriDi)
export const MINUTI = [5, 10, 15];
export const GARE = [3, 5, 14, PISTE.length]; // campionato: 3, 5 o tutte le gare (14 le pagine aperte da prima)
export const PAUSA_CAMPIONATO = 20000;

const laPista = room => pistaDa(pistaEsiste(room?.pista) ? room.pista : PISTA_BASE);
const lAuto = room => (veicoloEsiste(room?.auto) ? room.auto : VEICOLO_BASE);
// l'auto di un pilota, collegato o in gara
const suaAuto = (m, room) => (veicoloEsiste(m?.auto) ? m.auto : lAuto(room));
const tondo = (x, k) => Math.round(x * k) / k;
const colore = c =>
  typeof c === 'string' && /^#?[0-9a-f]{6}$/i.test(c) ? '#' + c.replace('#', '').toLowerCase() : null;
const tempoOk = (v, min = MIN_GIRO) => (Number.isFinite(v) && v >= min && v < 3600000 ? Math.round(v) : null);

// ordine di partenza: prima chi non ha tempi, poi dal giro più lento al più veloce
// classifica del campionato: dai punti (a pari punti chi ha più vittorie, poi in ordine di nome)
export function classificaCampionato(c) {
  if (!c) return [];
  return Object.entries(c.punti || {})
    .map(([id, r]) => ({ id, name: r.name, punti: r.punti, vittorie: r.vittorie || 0 }))
    .sort((a, b) => b.punti - a.punti || b.vittorie - a.vittorie || String(a.name).localeCompare(b.name))
    .map((r, i) => ({ ...r, posto: i + 1 }));
}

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
  // (le piste vere arrivano a 2,2 km di lato dal traguardo, la Nordschleife a 7)
  if (Math.abs(x) > 9000 || Math.abs(z) > 9000 || Math.abs(u) > VEL_MAX || Math.abs(st) > 1) return null;
  // velocità di lato e rotazione: servono agli altri per mettere l'auto dov'è adesso
  const v = Number.isFinite(p.v) && Math.abs(p.v) <= VEL_MAX ? p.v : 0,
    w = Number.isFinite(p.w) && Math.abs(p.w) <= 10 ? p.w : 0;
  return {
    x: Math.round(x * 100) / 100,
    z: Math.round(z * 100) / 100,
    h: Math.round(h * 1000) / 1000,
    u: Math.round(u * 10) / 10,
    st: Math.round(st * 100) / 100,
    fr: p.fr ? 1 : 0,
    v: tondo(v, 10),
    w: tondo(w, 100),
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
        auto: suaAuto(m, room),
        livrea: m.livrea ?? null, // niente per i veicoli che ne hanno una sola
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

  // le livree di quell'auto che hanno gli altri: chi è collegato e, a corsa partita, anche chi è caduto e può tornare
  livreeAltrui(room, auto, id, anchePersi = true) {
    const prese = new Map();
    const segna = (chi, r) => prese.set(chi, suaAuto(r, room) === auto ? r.livrea : null);
    if (anchePersi && ['via', 'corsa'].includes(this.fase(room)))
      for (const [chi, r] of Object.entries(room.gara || {})) segna(chi, r);
    for (const { member: m } of this.connections()) segna(m.id, m);
    prese.delete(id);
    return [...prese.values()];
  }
  // la prima libera tra quelle volute e poi tutto l'elenco; niente se le auto sono finite (hypercar: chi è caduto in gara
  // tiene la sua)
  livreaPer(room, auto, id, volute) {
    const buone = volute.filter(l => livreaEsiste(l, auto)),
      // se quel numero è di un altro, prima l'altro numero con la stessa livrea
      sorelle = buone.flatMap(l => numeriDi(l).map(x => x.id)),
      lista = [...buone, ...sorelle, ...livreeDi(auto).map(l => l.id)];
    for (const anchePersi of auto === VEICOLO_BASE ? [true, false] : [true]) {
      const prese = this.livreeAltrui(room, auto, id, anchePersi),
        libera = lista.find(l => !prese.includes(l));
      if (libera) return libera;
    }
    return auto === VEICOLO_BASE ? livreaBase(auto) : null;
  }
  // { auto, livrea } per quel pilota, o null se quell'auto non c'è più
  autoPer(room, auto, id, volute) {
    if (!livreeDi(auto).length) return { auto, livrea: null };
    const livrea = this.livreaPer(room, auto, id, volute);
    return livrea && { auto, livrea };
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
      pista: pistaEsiste(room.pista) ? room.pista : PISTA_BASE,
      auto: lAuto(room),
      tipo: room.tipo === 'campionato' ? 'campionato' : 'singola',
      campionato: room.campionato
        ? {
            piste: room.campionato.piste,
            gara: room.campionato.gara,
            classifica: classificaCampionato(room.campionato),
            finito: !!room.campionato.finito,
            prossimaTra: room.campionato.prossimaAt ? room.campionato.prossimaAt - now : null
          }
        : null,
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
      courseName:
        room.tipo === 'campionato' ? 'Campionato · ' + nomePista(room.pista) : nomePista(room.pista),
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
          pista: PISTA_BASE,
          auto: VEICOLO_BASE,
          tipo: 'singola',
          campionato: null,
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
      // in gara si torna con quella che si aveva
      const suaGara = f === 'via' || f === 'corsa' ? room.gara?.[user.player] : null,
        volute = (url.searchParams.get('l') || '').slice(0, 200).split(','),
        // l'auto con cui correva, o la preferita; se è finita (hypercar) quella di base
        chiesta = url.searchParams.get('a'),
        auto = [suaGara?.auto, chiesta].find(veicoloEsiste) || lAuto(room),
        sua =
          this.autoPer(room, auto, user.player, [suaGara?.livrea, ...volute]) ??
          this.autoPer(room, VEICOLO_BASE, user.player, volute);
      if (suaGara) Object.assign(suaGara, sua);
      delete room.vuotaDa;
      const reply = this.accept({
        kind: KEY,
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: String(user.name || '').slice(0, 45),
        colori,
        ...sua,
        vecchio: chiesta === null, // pagina aperta da prima: la sua auto la sceglie ancora chi crea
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
      if (p?.type === 'auto' || p?.type === 'livrea') {
        // { auto, id, livree: quelle che vanno bene } o { livrea, id }. In gara non si cambia più; se un altro l'ha appena
        // presa resta quella che si aveva, e glielo si dice
        const f = this.fase(room, now),
          inGara = (f === 'via' || f === 'corsa') && room.gara?.[member.id],
          auto = p.type === 'auto' ? p.id : autoDiLivrea(p.id),
          volute = (p.type === 'livrea' ? [p.id] : Array.isArray(p.livree) ? p.livree : []).slice(0, 40),
          sua =
            inGara || !veicoloEsiste(auto) || (p.type === 'livrea' && auto !== suaAuto(member, room))
              ? null
              : this.autoPer(room, auto, member.id, volute);
        if (!sua || (volute.length && sua.livrea && !volute.includes(sua.livrea)))
          return this.send(socket, { type: 'state', state: this.state(room) });
        // il giro migliore del telefono vale per l'auto con cui è stato fatto
        if (auto !== suaAuto(member, room)) member.dichiarato = null;
        Object.assign(member, sua);
        socket.serializeAttachment(member);
        this.manda(room);
        return;
      }
      if (p?.type === 'ora') {
        // orologio: il telefono misura andata e ritorno e sa quanto manca (o quanto è passato) dalla luce verde
        if (Number.isFinite(p.c))
          this.send(socket, { type: 'ora', c: p.c, v: room.viaAt ? now - room.viaAt : null });
        return;
      }
      if (p?.type === 'urto') return this.urto(room, member, p, now);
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
          p: [
            pose.x,
            pose.z,
            pose.h,
            pose.u,
            pose.st,
            pose.fr,
            rec?.giri ?? 0,
            pose.v,
            pose.w,
            pose.t,
            p.r ? 1 : 0
          ]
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

  // un urto visto da un telefono: la spinta va solo a chi l'ha presa, se sono tutti e due in gara e vicini
  urto(room, member, p, now) {
    const corre = id => {
      const r = room.gara?.[id];
      return r && r.arrivo == null && !r.finito;
    };
    if (this.fase(room, now) !== 'corsa' || p.a === member.id || !corre(member.id) || !corre(p.a)) return;
    if (
      ![p.x, p.z, p.r].every(Number.isFinite) ||
      Math.hypot(p.x, p.z) > URTO_MAX ||
      Math.abs(p.r) > GIRA_MAX
    )
      return;
    const lui = this.connections().find(({ member: m }) => m.id === p.a),
      a = member.pose,
      b = lui?.member.pose;
    if (!a || !b || Math.hypot(a.x - b.x, a.z - b.z) > URTO_LONTANO) return;
    const freni = (this.freniUrto ??= new Map()),
      chiave = member.id + '>' + p.a;
    if (now - (freni.get(chiave) || 0) < 100) return;
    freni.set(chiave, now);
    this.send(lui.socket, {
      type: 'urto',
      da: member.id,
      x: tondo(p.x, 100),
      z: tondo(p.z, 100),
      r: tondo(p.r, 100)
    });
  }

  // «Via!»: chi ha creato la stanza (o chiunque se non c'è più) fa partire una gara singola o un campionato
  async via(room, member, p) {
    const f = this.fase(room);
    if (f !== 'attesa' && f !== 'fine') return;
    const presenti = this.connections();
    if (member.id !== room.creatore && presenti.some(({ member: m }) => m.id === room.creatore)) return;
    if (pistaEsiste(p.pista)) room.pista = p.pista;
    if (veicoloEsiste(p.auto)) {
      room.auto = p.auto;
      for (const { socket, member: m } of presenti)
        if (m.vecchio) {
          Object.assign(
            m,
            this.autoPer(room, p.auto, m.id, []) ?? this.autoPer(room, VEICOLO_BASE, m.id, [])
          );
          socket.serializeAttachment(m);
        }
    }
    if (giriDi(p.tipo === 'campionato' ? PISTA_BASE : room.pista).includes(p.giri)) room.giri = p.giri;
    if (MINUTI.includes(p.minuti)) room.minuti = p.minuti;
    if (p.tipo === 'campionato') {
      // campionato: sempre a giri, dalle piste in ordine di calendario a partire da quella scelta
      const gare = GARE.includes(p.gare) ? p.gare : 3;
      room.tipo = 'campionato';
      room.modo = 'giri';
      room.campionato = {
        piste: calendario(room.pista, gare, p.nurburgring),
        giri: 0, // la scelta di chi crea (3, 5 o 10): sulle piste lunghe diventano 1, 2 o 3
        gara: 0,
        punti: {},
        finito: false,
        prossimaAt: null
      };
    } else {
      room.tipo = 'singola';
      room.modo = p.modo === 'tempo' ? 'tempo' : 'giri';
      room.campionato = null;
    }
    // la scelta di prima può non andare bene per questa pista (10 giri del Nürburgring intero sono un'ora e mezza)
    const giri = giriDi(room.campionato ? PISTA_BASE : room.pista);
    if (!giri.includes(room.giri)) room.giri = giri[0];
    if (room.campionato) room.campionato.giri = room.giri;
    await this.avviaGara(room);
  }

  // una gara nuova (anche la gara dopo del campionato): griglia, semaforo, tempi
  async avviaGara(room, now = Date.now()) {
    if (room.campionato) {
      room.pista = room.campionato.piste[room.campionato.gara];
      room.campionato.prossimaAt = null;
      room.giri = giriSu(room.pista, room.campionato.giri || room.giri);
    }
    // i giri migliori della stanza (per la griglia) valgono per la pista e il veicolo con cui sono stati fatti
    if (room.miglioriPista !== room.pista) {
      room.migliori = {};
      room.miglioriPista = room.pista;
    }
    const piloti = this.connections().map(({ member: m }) => ({
      id: m.id,
      name: m.name,
      auto: suaAuto(m, room),
      livrea: m.livrea ?? null,
      migliore: room.migliori[m.id + ':' + suaAuto(m, room)] ?? m.dichiarato ?? null
    }));
    // nel campionato la griglia dalla classifica: chi ha meno punti davanti (alla prima gara in ordine di entrata)
    const ordine = room.campionato
      ? [...piloti]
          .sort(
            (a, b) => (room.campionato.punti[a.id]?.punti ?? 0) - (room.campionato.punti[b.id]?.punti ?? 0)
          )
          .map(x => x.id)
      : ordineGriglia(piloti);
    room.gara = {};
    for (const pil of piloti)
      room.gara[pil.id] = {
        name: pil.name,
        auto: pil.auto,
        livrea: pil.livrea,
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
      room.chiusaAt = room.fineAt + dopoTempo(room.pista);
    } else {
      room.fineAt = null;
      room.chiusaAt = room.viaAt + room.giri * giroMassimo(room.pista); // al massimo 6 minuti a giro (di più sulle lunghe)
    }
    await this.salva(room);
    this.manda(room);
    await this.sveglia(room);
    await this.aggiornaLobby(room);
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
    const P = laPista(room);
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
      if (ms < giroMinimo(room.pista, suaAuto(rec, room))) continue;
      rec.giri++;
      rec.ultimo = ms;
      if (e.pulito && (rec.migliore == null || ms < rec.migliore)) rec.migliore = ms;
      const chiave = member.id + ':' + suaAuto(rec, room);
      if (e.pulito && (room.migliori[chiave] == null || ms < room.migliori[chiave]))
        room.migliori[chiave] = ms;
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
      auto: suaAuto(r, room),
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
    let vincitori = conGiri.length >= 2 && vale ? [{ id: primo.id, name: primo.name }] : [];
    const c = room.campionato;
    if (c) {
      // punti F1 a chi ha fatto almeno un giro, nell'ordine della gara; nessun premio per la singola gara
      tabella.forEach((r, i) => {
        const prima = c.punti[r.id] || { name: r.name, punti: 0, vittorie: 0 };
        c.punti[r.id] = {
          name: r.name,
          punti: prima.punti + (r.giri > 0 ? PUNTI_F1[i] || 0 : 0),
          vittorie: prima.vittorie + (i === 0 && r.arrivo != null ? 1 : 0)
        };
      });
      vincitori = [];
      if (c.gara + 1 < c.piste.length) c.prossimaAt = Date.now() + PAUSA_CAMPIONATO;
      else {
        // ultima gara: 5 gettoni a chi vince il campionato (con almeno due piloti a punti)
        c.finito = true;
        const tab = classificaCampionato(c).filter(r => r.punti > 0);
        if (tab.length >= 2 && tab[0].punti > tab[1].punti)
          vincitori = [{ id: tab[0].id, name: tab[0].name }];
      }
    }
    room.fase = 'fine';
    room.esito = {
      classifica: tabella.map(({ id, name, auto, giri, arrivo, migliore, posto }) => ({
        id,
        name,
        auto,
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
        key: room.room + ':binotto-gt:' + room.corsa + (c ? ':campionato' : ''),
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
      // campionato: finita la pausa, la gara dopo sulla pista dopo (se c'è ancora qualcuno)
      const c = room.campionato;
      if (this.fase(room) === 'fine' && c && !c.finito && c.prossimaAt && Date.now() >= c.prossimaAt - 50) {
        if (this.connections().length) {
          c.gara++;
          await this.avviaGara(room);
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
