// Risiko online (docs/risiko.md): una partita per Durable Object ("risiko:<stanza>"), sulla base comune delle stanze a
// turni (stanza-a-turni.js). Le regole sono quelle del gioco (public/risiko/regole.js): il server tira i dadi, tiene
// carte e obiettivi segreti e a ogni telefono manda solo quello che può vedere (vista). I posti sono prima le persone,
// nell'ordine in cui sono entrate, poi i computer.
import * as R from '../../public/risiko/regole.js';
import { mossaIA } from '../../public/risiko/ia.js';
import { MAPPE } from '../../public/risiko/mappe.js';
import { chargeGame, json } from '../core/worker-shared.js';
import { LEAGUE_MSG } from '../../public/coin-games.js';
import { StanzaATurni, AWAY } from './stanza-a-turni.js';

export const TEMPO = 150000, // per ogni mossa: poi il turno lo finisce il computer
  TEMPO_CARRO = 40000, // per mettere un carro nello schieramento: poi i suoi li mette tutti il computer
  PASSO = 1300, // tra una mossa del computer e l'altra, così sui telefoni si vede
  LONTANO = 60000, // chi non chiede lo stato da un minuto: il suo turno lo gioca subito il computer
  VUOTA = 1800000; // nessuno guarda: la partita si ferma, e dopo 30 minuti si chiude senza vincitori

const intero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const persona = user => ({ id: user.player, name: String(user.name || 'Giocatore').slice(0, 24) });

// --- la partita (senza rete: la usano la stanza qui sotto e le prove)
export function nuovaSala(room, number, user, now, c) {
  if (!c || !Object.hasOwn(MAPPE, String(c.mappa))) throw Error('Mappa sconosciuta.');
  const max = R.maxGiocatori(c.mappa);
  if (!intero(c.persone, 2, max)) throw Error('Su questa mappa si gioca da 2 a ' + max + '.');
  if (!intero(c.computer, 0, max - c.persone)) throw Error('Troppi computer per questa mappa.');
  const { modo, opz } = R.opzioni(c);
  return {
    room,
    number,
    game: 'risiko',
    phase: 'waiting',
    created: now,
    revision: 1,
    capacity: c.persone,
    bots: c.computer,
    owner: user.player,
    players: [persona(user)],
    conf: {
      mappa: c.mappa,
      persone: c.persone,
      computer: c.computer,
      livello: R.LIVELLI.includes(c.livello) ? c.livello : 'medio',
      modo,
      ...opz
    },
    match: null,
    turnAt: null, // quando scade il tempo di chi deve muovere
    nextAt: null, // quando muove il computer
    guida: false, // il turno di una persona lo sta finendo il computer
    vuota: null, // da quando non guarda nessuno
    gone: [],
    finished: null,
    winners: []
  };
}
export function entra(m, user) {
  if (m.players.some(p => p.id === user.player)) return false;
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (m.players.length >= m.capacity) throw Error('La sala è piena.');
  m.players.push(persona(user));
  m.revision++;
  return true;
}
export function lasciaPosto(m, player) {
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (player === m.owner) throw Error('Chi ha creato la partita la chiude.');
  const prima = m.players.length;
  m.players = m.players.filter(p => p.id !== player);
  if (m.players.length === prima) return false;
  m.revision++;
  return true;
}
export function comincia(m, player, now, rnd = Math.random) {
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (player !== m.owner) throw Error('La fa partire chi l’ha creata.');
  if (m.players.length + m.bots < 2) throw Error('Serve almeno un altro giocatore.');
  m.match = R.nuovaPartita(
    {
      ...m.conf,
      gioc: [
        ...m.players.map(p => ({ id: p.id, nome: p.name })),
        ...R.NOMI_PC.slice(0, m.bots).map(nome => ({ nome, ia: m.conf.livello }))
      ]
    },
    rnd
  );
  m.phase = 'playing';
  carriDeiComputer(m, rnd);
  tempi(m, now);
  m.revision++;
}
// nello schieramento i computer mettono il loro carro subito, appena tocca a loro
function carriDeiComputer(m, rnd) {
  while (m.match.fase === 'schiera' && m.match.gioc[m.match.turno].ia)
    m.match = R.gioca(
      m.match,
      m.match.turno,
      mossaIA(m.match, m.match.turno, m.match.gioc[m.match.turno].ia, rnd),
      rnd
    );
}
function tempi(m, now) {
  m.turnAt = now + (m.match?.fase === 'schiera' ? TEMPO_CARRO : TEMPO);
  m.nextAt = now + PASSO;
}
function finita(m, now, vince = null) {
  m.phase = 'finished';
  m.finished = now;
  m.turnAt = m.nextAt = null;
  // il premio solo se si giocava almeno in due persone, e non a chi ha abbandonato
  const p = vince === null ? null : m.players[vince];
  m.winners = p && m.players.length > 1 && !m.gone.includes(p.id) ? [p] : [];
}
function applica(m, chi, mossa, now, rnd) {
  const { turno, fase } = m.match;
  m.match = R.gioca(m.match, chi, mossa, rnd);
  carriDeiComputer(m, rnd);
  if (m.match.turno !== turno || (fase === 'schiera' && m.match.fase !== fase)) m.guida = false;
  tempi(m, now);
  m.revision++;
  if (m.match.fase === 'fine') finita(m, now, m.match.vince);
}
export function muovi(m, player, mossa, now, rnd = Math.random) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  const chi = m.players.findIndex(p => p.id === player);
  if (chi < 0) throw Error('Non sei in questa partita.');
  if (m.gone.includes(player)) throw Error('Hai abbandonato questa partita.');
  applica(m, chi, mossa, now, rnd);
  m.guida = false; // chi torna riprende in mano il suo turno
}
export function abbandona(m, player, now) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  if (!m.players.some(p => p.id === player)) throw Error('Non sei in questa partita.');
  if (m.gone.includes(player)) return false;
  m.gone.push(player);
  m.revision++;
  if (m.players.every(p => m.gone.includes(p.id))) finita(m, now);
  return true;
}
// Le mosse dovute: dei computer, e di chi ha finito il tempo, è lontano o ha abbandonato. Una alla volta.
// assenza(id): da quanti ms non si fa sentire; guarda: qualcuno sta guardando la partita adesso
export function vaiAvanti(m, now, assenza, guarda, rnd = Math.random) {
  if (m.phase !== 'playing') return false;
  if (!guarda) {
    if (m.vuota === null) {
      m.vuota = now;
      return true;
    }
    if (now < m.vuota + VUOTA) return false;
    finita(m, now);
    m.revision++;
    return true;
  }
  let cambiato = false;
  if (m.vuota !== null) {
    // si riprende da dove si era: il tempo riparte
    m.vuota = null;
    tempi(m, now);
    cambiato = true;
  }
  const chi = m.match.turno,
    p = m.match.gioc[chi];
  if (!p.ia && !m.guida && (now >= m.turnAt || m.gone.includes(p.id) || assenza(p.id) >= LONTANO)) {
    m.guida = true;
    m.revision++;
    cambiato = true;
  }
  if ((p.ia || m.guida) && now >= m.nextAt) {
    const mossa =
      m.guida && m.match.fase === 'schiera'
        ? { tipo: 'schiera', resto: true }
        : mossaIA(m.match, chi, p.ia || 'medio', rnd);
    applica(m, chi, mossa, now, rnd);
    cambiato = true;
  }
  return cambiato;
}
// quello che vede un telefono: le sue carte e il suo obiettivo, mai quelli degli altri
export function vistaSala(m, player) {
  const { room, number, game, phase, revision, capacity, bots, owner, players, conf, turnAt, guida, gone } =
    m;
  return {
    room,
    number,
    game,
    phase,
    revision,
    capacity,
    bots,
    owner,
    players,
    conf,
    turnAt,
    guida,
    gone,
    match: m.match && R.vista(m.match, player ? players.findIndex(p => p.id === player) : -1)
  };
}

export class RisikoRoom extends StanzaATurni {
  constructor(ctx, env) {
    super(ctx, env, {
      key: 'risiko',
      game: 'risiko',
      label: 'Risiko',
      closed: 'Partita chiusa.',
      closeFailed: 'Impossibile chiudere la partita. Riprova.',
      membersOnly: 'Solo chi gioca può chiudere la partita.',
      ownerOnly: [
        'La chiude chi l’ha creata: tu puoi lasciare il posto.',
        'La partita è in corso: la chiude solo chi l’ha creata.'
      ]
    });
  }
  summary(m) {
    const { room, number, game, phase, created, revision, capacity, bots, players } = m;
    return {
      room,
      number,
      game,
      phase,
      created,
      revision,
      capacity,
      bots,
      mappa: MAPPE[m.conf.mappa].nome,
      turn: m.match ? m.match.turno : 0,
      players: players.map(({ id, name }) => ({ id, name })),
      expires: null
    };
  }
  create(body, user, now) {
    return nuovaSala(body.room, body.number, user, now, body.conf);
  }
  view(m, url, user) {
    return vistaSala(m, user?.player);
  }
  // qualcuno guarda: ha chiesto lo stato da poco (dopo un riavvio del server si conta solo chi lo chiede di nuovo)
  guarda(m, now) {
    return m.players.some(p => !m.gone.includes(p.id) && now - (this.seen.get(p.id) ?? -Infinity) < AWAY);
  }
  nextAlarm(m) {
    if (m.phase !== 'playing') return super.nextAlarm(m);
    if (m.vuota !== null) return m.vuota + VUOTA;
    const p = m.match.gioc[m.match.turno];
    // sotto i 20 secondi per accorgersi che non guarda più nessuno
    return p.ia || m.guida ? m.nextAt : Math.min(m.turnAt, Date.now() + AWAY);
  }
  advance(m, now) {
    return vaiAvanti(m, now, this.absence(m, now), this.guarda(m, now));
  }
  async update(m) {
    // le mosse non cambiano l'elenco della Lobby: si scrive solo quando cambia il turno, la fase o chi c'è
    const s = this.summary(m),
      segno = [s.phase, s.turn, s.players.length].join();
    if (segno === this.detto && m.phase !== 'finished') return;
    this.detto = segno;
    await super.update(m);
  }
  async act(action, m, user, body, now) {
    if (action === 'join') {
      // niente gettoni: come agli altri tavoli serve la Lega Giochi (la Lobby risponde se c'è l'iscrizione)
      const dentro = m.players.some(p => p.id === user.player);
      if (!dentro && !(await chargeGame(this.env, user.player, 'risiko')))
        return json({ error: LEAGUE_MSG, league: true }, 402);
      const fatto = entra(m, user);
      if (fatto === true && m.players.length >= m.capacity) comincia(m, m.owner, now);
      return fatto;
    }
    if (action === 'leave') return lasciaPosto(m, user.player);
    if (action === 'abandon') return abbandona(m, user.player, now);
    if (action === 'start') comincia(m, user.player, now);
    else if (action === 'mossa') muovi(m, user.player, body, now);
    else return null;
    return true;
  }
}
