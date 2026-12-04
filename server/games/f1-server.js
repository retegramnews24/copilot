// F1 on paper! online: one race per Durable Object ("f1:<room>"). The creator draws the track in the game and
// opens the race with the number of drivers wanted; the others join from the Lobby or the bell notice.
// The server keeps the race and checks every move with the same rules as the game (public/gara/rules.js):
// placing the cars on the line one at a time, then rounds where everybody chooses at the same moment and all the
// cars move together once the last one has chosen. Who does not choose in time is driven by the autopilot, so the
// race never stops. The clients replay the move list, so every phone shows the same race.
import * as R from '../../public/gara/rules.js';
import { distField, AiDriver } from '../../public/gara/ai.js';
import { json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { StanzaATurni, AWAY } from './stanza-a-turni.js';
import { loadRace, storeRace } from './f1-archivio.js';

export const F1_MAX = 8;
const TURN = 60000, // time for one move (or placing the car), then the autopilot plays it
  MAX_MOVES = 3000,
  MAX_POINTS = 12000;
// Chi non chiede lo stato da AWAY (stanza-a-turni.js, 20 secondi) o ha abbandonato è assente: per lui guida subito
// il pilota automatico, lasciando GAP ai telefoni per animare il giro prima, invece di far aspettare un minuto a ogni
// giro.
export { AWAY };
export const GAP = 3000;
const TIMES = ['day', 'sunset', 'night'];

const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e5;
const point = p => (p && num(p.x) && num(p.y) ? { x: p.x, y: p.y } : null);
const poly = list => {
  if (!Array.isArray(list) || list.length < 12) return null;
  const out = list.map(point);
  return out.every(Boolean) ? out : null;
};

// The track sent by the creator: checked again here (borders, width, start line for all the cars, a full lap).
export function makeTrack(body) {
  const outer = poly(body?.outer),
    inner = poly(body?.inner),
    f = body?.finish,
    normal = point(body?.normal);
  if (!outer || !inner || !normal || outer.length + inner.length > MAX_POINTS)
    throw Error('Pista non valida.');
  const finish = {
    a: point(f?.a),
    b: point(f?.b),
    outerSeg: f?.outerSeg,
    innerSeg: f?.innerSeg
  };
  if (
    !finish.a ||
    !finish.b ||
    !Number.isInteger(finish.outerSeg) ||
    !Number.isInteger(finish.innerSeg) ||
    finish.outerSeg < 0 ||
    finish.outerSeg >= outer.length ||
    finish.innerSeg < 0 ||
    finish.innerSeg >= inner.length
  )
    throw Error('Linea di partenza non valida.');
  const players = body.players;
  if (!Number.isInteger(players) || players < 2 || players > F1_MAX)
    throw Error('Da 2 a ' + F1_MAX + ' piloti.');
  if (Math.hypot(normal.x, normal.y) < 0.5) throw Error('Verso di gara non valido.');
  // limiti prima di ogni calcolo pesante (analisi 10.2), poi bordi, linea e giro: gli stessi controlli che il gioco
  // fa prima di mandare la pista (rules.js, checkOnlineTrack, analisi 11.10)
  const checked = R.checkOnlineTrack({ outer, inner, finish, normal, players });
  if (checked.error) throw Error(checked.error);
  return checked.track;
}

// Moves of car i in a round played together (as against the AI): it cannot stop where a car stands still after a crash.
export function roundOpts(race, i) {
  const opts = R.roundOptions(race, i),
    car = race.cars[i];
  return opts.length
    ? opts
    : [{ x: car.pos.x + car.dir.x, y: car.pos.y + car.dir.y, gear: 1, crash: true, stop: { ...car.pos } }];
}
// Autopilot: the safest move that gets closest to the line (distance field of the AI), never too fast.
// With i: the move of car i in a round together; without: the car whose turn it is.
export function autoMove(race, i) {
  let opts = i === undefined ? R.options(race) : roundOpts(race, i);
  const car = race.cars[i === undefined ? race.turn : i];
  if (!opts.length)
    return { x: car.pos.x + car.dir.x, y: car.pos.y + car.dir.y, gear: 1, crash: true, stop: { ...car.pos } };
  const F = distField(race.track),
    d = o => F.D.get(o.x + ',' + o.y) ?? 1e9;
  const safe = opts.filter(o => !o.crash);
  if (!safe.length) return opts[0];
  return safe
    .slice()
    .sort(
      (a, b) => d(a) + (a.gear > 4 ? 3 * (a.gear - 4) : 0) - (d(b) + (b.gear > 4 ? 3 * (b.gear - 4) : 0))
    )[0];
}
export function autoPlace(race) {
  const slots = R.placeable(race);
  if (!slots.length) return null;
  const F = distField(race.track),
    d = s => F.D.get(s.x + ',' + s.y) ?? 1e9;
  return slots.slice().sort((a, b) => d(a) - d(b))[0];
}

// Bot: posti guidati dall'IA del gioco (la stessa di «Contro l'IA»), scelti da chi crea la gara. Stanno in fondo ai
// posti (dopo chi ha creato la gara), si chiamano «Bot 1», «Bot 2»… e scelgono subito, a inizio di ogni giro di mosse.
export const botId = k => 'bot:' + (k + 1);
export const isBot = id => typeof id === 'string' && id.startsWith('bot:');
const botCount = m => m.bots || 0;
// il piano di ogni bot resta in memoria (per pista): dopo un riavvio del server lo rifà
const DRIVERS = new WeakMap();
function botDriver(m, track, i) {
  let byCar = DRIVERS.get(track);
  if (!byCar) DRIVERS.set(track, (byCar = new Map()));
  const k = m.room + ':' + m.created + ':' + i;
  if (!byCar.has(k)) byCar.set(k, new AiDriver(track, m.laps));
  return byCar.get(k);
}
// the bots put their cars on the line as soon as it is their turn
function botsPlace(m, race) {
  while (race.phase === 'place' && isBot(m.seats[race.turn])) {
    const car = race.turn,
      p = autoPlace(race);
    if (!p || R.placeCar(race, p).error) break;
    m.moves.push({ kind: 'place', car, x: p.x, y: p.y });
  }
}
// at the start of each round the bots choose (they do not stop where another bot has chosen to stop)
function botsChoose(m, race) {
  if (race.phase !== 'race') return;
  const avoid = [];
  for (const i of active(race)) {
    if (!isBot(m.seats[i]) || m.pending[i]) continue;
    const opts = R.roundOptions(race, i, avoid);
    const o =
      (opts.length && botDriver(m, race.track, i).choose(race, i, avoid, opts)) || roundOpts(race, i)[0];
    m.pending[i] = o;
    m.picked[i] = 'bot';
    avoid.push(o.stop);
  }
}

// --- the race (pure: used by the Durable Object and by the tests)
export function makeRace(room, number, user, now, body, track) {
  const laps = body.laps,
    time = TIMES.includes(body.time) ? body.time : 'day';
  if (!Number.isInteger(laps) || laps < 1 || laps > 9) throw Error('Da 1 a 9 giri.');
  const bots = body.bots ?? 0;
  if (!Number.isInteger(bots) || bots < 0 || bots > track.players - 1)
    throw Error('Da 0 a ' + (track.players - 1) + ' bot.');
  return {
    room,
    number,
    game: 'f1',
    phase: 'waiting',
    created: now,
    revision: 1,
    capacity: track.players, // auto in tutto: persone più bot
    bots,
    laps,
    time,
    owner: user.player,
    players: [{ id: user.player, name: String(user.name || 'Pilota').slice(0, 40) }],
    seats: [],
    moves: [],
    race: null,
    turnAt: null,
    finished: null,
    winners: [],
    // versione delle regole con cui gira la gara: un telefono con regole diverse (rilascio a gara aperta) lo dice
    // invece di rompersi in silenzio (analisi 10.14)
    rules: R.RULES_VERSION
  };
}
export function joinRace(m, user) {
  if (m.players.some(p => p.id === user.player)) return false;
  if (m.phase !== 'waiting') throw Error('La gara è già partita.');
  if (m.players.length + botCount(m) >= m.capacity) throw Error('Gara al completo.');
  m.players.push({ id: user.player, name: String(user.name || 'Pilota').slice(0, 40) });
  m.revision++;
  return true;
}
// Chi ha creato la gara cambia i bot in sala d'attesa, finché non parte: solo nei posti non presi dalle persone
export function setBots(m, player, n) {
  if (m.phase !== 'waiting') throw Error('La gara è già partita.');
  if (player !== m.owner) throw Error('I bot li sceglie chi ha creato la gara.');
  const max = m.capacity - m.players.length;
  if (!Number.isInteger(n) || n < 0 || n > max) throw Error('Da 0 a ' + max + ' bot.');
  if (n === botCount(m)) return false;
  m.bots = n;
  m.revision++;
  return true;
}
// A guest leaves the waiting room (the creator closes the race instead).
export function leaveRace(m, player) {
  if (m.phase !== 'waiting') throw Error('La gara è già partita.');
  if (player === m.owner) throw Error('Chi ha creato la gara la chiude.');
  const before = m.players.length;
  m.players = m.players.filter(p => p.id !== player);
  if (m.players.length === before) return false;
  m.revision++;
  return true;
}
// Start: the cars go on the line in order, the guests first, then the creator, then the bots (like the AI on the
// same phone). The seats nobody took stay empty: the race has the people plus the bots chosen.
export function startRace(m, player, now, track) {
  if (m.phase !== 'waiting') throw Error('La gara è già partita.');
  if (player !== m.owner) throw Error('Solo chi ha creato la gara la fa partire.');
  if (m.players.length + botCount(m) < 2) throw Error('Serve almeno un altro pilota o un bot.');
  m.seats = [
    ...[...m.players.filter(p => p.id !== m.owner), m.players.find(p => p.id === m.owner)].map(p => p.id),
    ...Array.from({ length: botCount(m) }, (_, k) => botId(k))
  ];
  m.race = R.newRace(track, m.laps, m.seats.length);
  m.race.track = null; // the first car on the line is always a person's (the bots go last)
  m.phase = 'place';
  m.turnAt = now + TURN;
  m.revision++;
}
const seatOf = (m, player) => m.seats.indexOf(player);
// cars that must choose in this round (not stopped after a crash)
const active = race => race.cars.map((c, i) => (c.crash ? -1 : i)).filter(i => i >= 0);
// The round is played: every car moves at the same moment, with the move chosen (or the autopilot's).
// One entry {kind:'round', moves:[per car, null if stopped], auto:[per car]}: every phone replays the same round.
function playRound(m, race) {
  const entry = {
    kind: 'round',
    moves: race.cars.map((c, i) => {
      const o = c.crash ? null : m.pending[i];
      return o && { x: o.x, y: o.y, gear: o.gear, crash: !!o.crash, stop: { ...o.stop } };
    }),
    auto: m.picked.map(a => a === 'auto')
  };
  R.applyRound(race, entry.moves);
  m.moves.push(entry);
  // rounds driven only by the autopilot: when nobody plays any more (three rounds), the race ends.
  // The bots do not count, nor the rounds where every person's car is stopped after a crash.
  const people = race.cars.some((c, i) => entry.moves[i] && !isBot(m.seats[i]));
  if (m.picked.some(a => a === 'me')) m.idle = 0;
  else if (people) m.idle = (m.idle || 0) + 1;
  m.pending = race.cars.map(() => null);
  m.picked = race.cars.map(() => null);
}
// One action of a player, or of the autopilot when the time runs out: {x, y}.
// On the line the cars go one at a time, in order. In the race everybody chooses at the same time (nobody sees
// the others' choice) and the cars move together when the last one has chosen, as in the game against the AI.
export function playRace(m, player, action, now, track, auto = false) {
  if (m.phase !== 'place' && m.phase !== 'race') throw Error('La gara non è in corso.');
  const race = { ...m.race, track },
    before = m.moves.length;
  let entry;
  if (m.phase === 'place') {
    if (!auto && seatOf(m, player) !== race.turn) throw Error(MSG.notYourTurn);
    const p = auto ? autoPlace(race) : point(action);
    if (!p) throw Error('Casella non valida.');
    const car = race.turn,
      r = R.placeCar(race, p);
    if (r.error) throw Error(r.error);
    entry = { kind: 'place', car, x: p.x, y: p.y };
    if (auto) entry.auto = true;
    m.moves.push(entry);
    botsPlace(m, race);
    if (race.phase === 'race') {
      m.phase = 'race';
      m.pending = race.cars.map(() => null);
      m.picked = race.cars.map(() => null);
      botsChoose(m, race);
    }
  } else {
    botsChoose(m, race);
    if (auto) {
      for (const i of active(race))
        if (!m.pending[i]) {
          m.pending[i] = autoMove(race, i);
          m.picked[i] = 'auto';
        }
    } else {
      const i = seatOf(m, player);
      if (i < 0) throw Error('Non sei in questa gara.');
      if (race.cars[i].crash) throw Error('Sei fermo per l’urto: questo giro lo salti.');
      if (m.pending[i]) throw Error('Hai già scelto: aspettiamo gli altri.');
      const p = point(action),
        opt = p && roundOpts(race, i).find(o => o.x === p.x && o.y === p.y);
      if (!opt) throw Error(MSG.badMove);
      m.pending[i] = opt;
      m.picked[i] = 'me';
    }
    entry = { kind: 'chosen' };
    // the last one has chosen: everybody moves (rounds where every car is stopped go by at once)
    for (
      let guard = 0;
      guard < 8 && race.phase === 'race' && active(race).every(i => m.pending[i]);
      guard++
    ) {
      playRound(m, race);
      botsChoose(m, race);
    }
  }
  race.track = null;
  m.race = race;
  const abandoned = m.phase === 'race' && (m.idle || 0) >= 3;
  if (race.phase === 'over' || m.moves.length >= MAX_MOVES || abandoned) {
    m.phase = 'finished';
    m.finished = now;
    m.turnAt = null;
    m.abandoned = race.phase !== 'over';
    const id = race.phase === 'over' && race.winner != null ? m.seats[race.winner] : null;
    // chi ha abbandonato non vince, anche se il pilota automatico arriva primo con la sua auto
    m.winners = id && !m.gone?.includes(id) ? m.players.filter(p => p.id === id) : [];
  } else if (m.moves.length > before) m.turnAt = now + TURN; // a new car on the line or a new round: one more minute
  if (m.moves.length > before) m.movedAt = now;
  m.revision++;
  return entry;
}
// Abbandono a gara partita: da qui in poi la sua auto la guida il pilota automatico, senza aspettarlo
export function abandonRace(m, player) {
  if (m.phase !== 'place' && m.phase !== 'race') throw Error('La gara non è in corso.');
  if (!m.seats.includes(player)) throw Error('Non sei in questa gara.');
  if (m.gone?.includes(player)) return false;
  m.gone = [...(m.gone || []), player];
  m.revision++;
  return true;
}
// The autopilot can play now: every car still owed belongs to someone away (and the phones had GAP to animate)
function owedByAway(m, now, away) {
  if (now < (m.movedAt || 0) + GAP) return false;
  if (m.phase === 'place') return away(m.seats[m.race.turn]);
  if (m.phase !== 'race' || !m.pending) return false;
  const owed = active(m.race).filter(i => !m.pending[i]);
  return owed.length > 0 && owed.every(i => away(m.seats[i]));
}
// What the phones see: who has already chosen in this round, never which move (nobody can copy the others).
export function publicRace(m) {
  const { pending, picked, ...rest } = m;
  return { ...rest, chosen: pending ? pending.map(Boolean) : null };
}
// Stato per i telefoni con ?moves=N (analisi 10.4): solo le mosse dalla N in poi, e le auto senza il percorso fatto
// (il telefono ha già le mosse vecchie e il percorso lo ricostruisce rifacendole). Prima ogni telefono riscaricava
// tutta la gara a ogni scelta di ogni pilota: fino a centinaia di MB in una gara lunga a 8.
// Senza ?moves (prima apertura, prove) si manda tutto come prima.
export function stateFor(m, known = null) {
  const state = publicRace(m),
    n = Number(known);
  if (known === null || known === '' || !Number.isInteger(n) || n < 0 || n > (m.moves?.length ?? 0))
    return state;
  return {
    ...state,
    moves: m.moves.slice(n),
    movesFrom: n,
    race: m.race && { ...m.race, cars: m.race.cars.map(({ path, ...car }) => car) }
  };
}
// The first seat still to choose (the "tocca a te" of the Lobby), or the car on the line.
export const raceTurn = m =>
  m.phase === 'race' && m.pending
    ? Math.max(
        0,
        m.pending.findIndex((p, i) => !p && !m.race.cars[i].crash)
      )
    : m.race
      ? m.race.turn
      : 0;
// Moves the autopilot owes (turns run out, or only absent drivers left to choose). Returns true when something changed.
// away(id): that driver is not there (no state request for AWAY, or abandoned).
export function advanceRace(m, now, track, away = () => false) {
  let changed = false;
  for (
    let guard = 0;
    guard < 40 && (m.phase === 'place' || m.phase === 'race') && m.turnAt && now >= m.turnAt;
    guard++
  ) {
    playRace(m, null, null, m.turnAt, track, true);
    changed = true;
  }
  if ((m.phase === 'place' || m.phase === 'race') && owedByAway(m, now, away)) {
    playRace(m, null, null, now, track, true);
    changed = true;
  }
  return changed;
}

// La stanza sulla base comune (stanza-a-turni.js): qui la pista (salvata a parte, letta una volta), le azioni e il
// riassunto per la Lobby
export class F1Room extends StanzaATurni {
  constructor(ctx, env) {
    super(ctx, env, {
      key: 'f1',
      game: 'f1',
      coin: 'f1-on-paper',
      label: 'F1',
      closed: 'Gara chiusa.',
      closeFailed: 'Impossibile chiudere la gara. Riprova.',
      membersOnly: 'Solo i piloti possono chiudere la gara.',
      ownerOnly: [
        'La chiude chi l’ha creata: tu puoi uscire.',
        'La gara è in corso: la chiude solo chi l’ha creata.'
      ]
    });
    this.track = null;
    this.known = {};
  }
  // assente: non chiede lo stato da AWAY, o ha abbandonato
  away(m, now) {
    const absence = this.absence(m, now);
    return id => absence(id) >= AWAY;
  }
  summary(m) {
    const { room, number, game, phase, created, revision, laps } = m;
    // per la Lobby i posti sono quelli delle persone; i bot stanno in fondo ai posti, quindi i numeri delle persone
    // restano gli stessi
    return {
      room,
      number,
      game,
      phase: phase === 'waiting' ? 'waiting' : phase === 'finished' ? 'finished' : 'playing',
      created,
      revision,
      capacity: m.capacity - botCount(m),
      bots: botCount(m),
      laps,
      turn: raceTurn(m),
      players: (m.seats.length
        ? m.seats.filter(id => !isBot(id)).map(id => m.players.find(p => p.id === id))
        : m.players
      ).map(({ id, name }) => ({ id, name })),
      expires: null
    };
  }
  async prepare() {
    if (!this.track) this.track = await this.ctx.storage.get('f1-track');
  }
  // mosse e percorsi a blocchi (f1-archivio.js): this.known dice quante righe sono già nell'archivio
  async load() {
    const { m, known } = await loadRace(this.ctx.storage);
    this.known = known;
    return m;
  }
  async store(m) {
    this.known = await storeRace(this.ctx.storage, m, this.known);
  }
  async clear() {
    await super.clear();
    this.track = null;
    this.known = {};
  }
  async create(body, user, now) {
    const track = makeTrack(body.track),
      m = makeRace(body.room, body.number, user, now, body, track);
    await this.ctx.storage.put('f1-track', track);
    this.track = track;
    return m;
  }
  // i telefoni con ?moves=N ricevono solo le mosse nuove (stateFor)
  view(m, url) {
    return stateFor(m, url ? url.searchParams.get('moves') : null);
  }
  read(action) {
    return action === 'track' ? json({ track: this.track }) : null;
  }
  advance(m, now) {
    return advanceRace(m, now, this.track, this.away(m, now));
  }
  async act(action, m, user, body, now) {
    const track = this.track;
    if (action === 'join') {
      // si paga solo se si entra davvero: gara in attesa, posto libero
      const fresh =
        !m.players.some(p => p.id === user.player) &&
        m.phase === 'waiting' &&
        m.players.length + botCount(m) < m.capacity;
      const changed = await this.payToJoin(user.player, fresh, () => joinRace(m, user));
      // all the seats taken: the race starts by itself
      if (changed === true && m.players.length + botCount(m) >= m.capacity) startRace(m, m.owner, now, track);
      return changed;
    }
    if (action === 'bots') return setBots(m, user.player, body.bots);
    if (action === 'leave') return leaveRace(m, user.player);
    if (action === 'abandon') return abandonRace(m, user.player);
    if (action === 'start') startRace(m, user.player, now, track);
    else if (action === 'play') playRace(m, user.player, body, now, track);
    else return null;
    return true;
  }
}
