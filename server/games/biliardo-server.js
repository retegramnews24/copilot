// Biliardo online: una partita per Durable Object ("biliardo:<room>"), stesso schema di F1 on paper! (f1-server.js).
// Chi crea sceglie la specialità (palla 8, snooker, 5 birilli, boccette) e quanti giocatori (2, oppure 3 o 4 in due
// squadre che si alternano al tavolo); gli altri entrano dalla Lobby o dall'avviso, chi arriva dopo guarda.
// Il server tiene il tavolo e rifà ogni colpo con la stessa fisica e le stesse regole del gioco
// (public/biliardo/engine.js): la fisica usa solo + − × ÷ e radice quadrata, quindi dà lo stesso risultato
// al bit su ogni telefono. Ogni stato porta il tavolo prima del colpo, il colpo e il tavolo dopo:
// i telefoni rifanno il colpo per animarlo e poi prendono il tavolo del server.
// Chi non tira in tempo fa tirare il pilota automatico, così la partita non si ferma mai.
// La mira dal vivo (chi tira sposta la stecca, gli altri la vedono muoversi) passa da un collegamento aperto a parte
// (/biliardo/ws): il server la gira agli altri e basta, il colpo vero arriva sempre con /play.
import * as E from '../../public/biliardo/engine.js';
import { MSG } from '../../public/messages.js';
import { json, userOf } from '../core/worker-shared.js';
import { makeRoomFor } from '../core/socket-limits.js';
import { StanzaATurni, AWAY } from './stanza-a-turni.js';

const TURN = 60000, // tempo per un colpo, poi tira il pilota automatico
  MAX_SHOTS = 800;
// Chi non chiede lo stato da AWAY (stanza-a-turni.js, 20 secondi) è assente: per lui tira subito il pilota
// automatico (lasciando GAP ai telefoni per animare il colpo prima), invece di far aspettare un minuto a ogni turno.
// Una squadra assente da FORFEIT, o che ha abbandonato, perde la partita se dall'altra parte c'è qualcuno.
export { AWAY };
export const GAP = 6000,
  FORFEIT = 120000;
export const BIL_VARIANTS = Object.keys(E.VARIANTS);
const { TARGETS, DEFAULT_TARGET, REDS } = E;

const num = v => typeof v === 'number' && Number.isFinite(v);
const clone = o => JSON.parse(JSON.stringify(o));

export function makeMatch(room, number, user, now, body) {
  const variant = body?.variant;
  if (!BIL_VARIANTS.includes(variant)) throw Error('Specialità non valida.');
  const opts = {};
  if (TARGETS[variant])
    opts.target = TARGETS[variant].includes(body.target) ? body.target : DEFAULT_TARGET[variant];
  if (variant === 'snooker') opts.reds = REDS.includes(body.reds) ? body.reds : 6;
  // carambola: libera (0), a una sponda (1), a tre sponde (3)
  if (variant === 'carambola') opts.cush = E.CUSHIONS.includes(body.cush) ? body.cush : 3;
  // il panno è della partita: lo sceglie chi la crea e tutti (giocatori e spettatori) lo vedono uguale
  opts.cloth = E.CLOTH_KEYS.includes(body.cloth) ? body.cloth : 'verde';
  return {
    room,
    number,
    game: 'biliardo',
    variant,
    opts,
    seed: body.seed >>> 0 || 1,
    phase: 'waiting',
    created: now,
    revision: 1,
    // 2 = uno contro uno; da 3 a 8 a squadre (fino a 4 per squadra, i compagni li scelgono i giocatori)
    capacity: Number.isInteger(body.players) && body.players >= 2 && body.players <= 8 ? body.players : 2,
    ptr: [0, 0],
    owner: user.player,
    players: [{ id: user.player, name: String(user.name || 'Giocatore').slice(0, 40), team: 0 }],
    seats: [],
    match: null,
    prev: null,
    last: null,
    n: 0,
    turnAt: null,
    finished: null,
    winners: [],
    idle: 0
  };
}
export function joinMatch(m, user) {
  if (m.players.some(p => p.id === user.player)) return false;
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (m.players.length >= m.capacity) throw Error('Partita al completo.');
  // entra nella squadra con meno giocatori (poi può cambiarla finché la partita non parte)
  const count = t => m.players.filter(p => (p.team ?? 0) === t).length;
  m.players.push({
    id: user.player,
    name: String(user.name || 'Giocatore').slice(0, 40),
    team: count(1) < count(0) ? 1 : 0
  });
  m.revision++;
  return true;
}
// Scelta del compagno: prima della partenza ognuno può passare nell'altra squadra (al massimo 4 per squadra)
export function teamMatch(m, player, team) {
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (team !== 0 && team !== 1) throw Error('Squadra non valida.');
  const me = m.players.find(p => p.id === player);
  if (!me) throw Error('Non sei in questa partita.');
  if ((me.team ?? 0) === team) return false;
  if (m.players.filter(p => (p.team ?? 0) === team).length >= E.MAX_TEAM)
    throw Error('Quella squadra è al completo.');
  me.team = team;
  m.revision++;
  return true;
}
export function leaveMatch(m, player) {
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (player === m.owner) throw Error('Chi ha creato la partita la chiude.');
  const before = m.players.length;
  m.players = m.players.filter(p => p.id !== player);
  if (m.players.length === before) return false;
  m.revision++;
  return true;
}
// Partenza: chi comincia lo decide il seme (a caso, ma uguale per tutti)
export function startMatch(m, player, now) {
  if (m.phase !== 'waiting') throw Error('La partita è già cominciata.');
  if (player !== m.owner) throw Error('Solo chi ha creato la partita la fa partire.');
  if (m.players.length < 2) throw Error('Serve un avversario.');
  // squadre scelte dai giocatori; l'ordine dei compagni è quello di arrivo e resta fisso per tutta la partita
  const players = m.players.slice(0, m.capacity);
  const teams = [0, 1].map(t => players.filter(p => (p.team ?? 0) === t).map(p => p.id));
  if (!teams[0].length || !teams[1].length) throw Error('Servono giocatori in tutte e due le squadre.');
  m.teams = teams;
  m.seats = players.map(p => p.id);
  m.ptr = [0, 0];
  const nameOf = id => m.players.find(p => p.id === id).name;
  const names = [0, 1].map(side => ({ name: E.teamName(m.teams[side].map(nameOf)) }));
  m.match = E.newGame(m.variant, names, { ...m.opts, seed: m.seed });
  E.setStarter(m.match, m.seed % 2);
  m.phase = 'playing';
  m.turnAt = now + TURN;
  m.revision++;
}

// Il colpo che arriva dal telefono: solo numeri, nei limiti
export function cleanShot(body) {
  const { dx, dz, speed, sy = 0, sx = 0, px, pz, qx, qz, call } = body || {};
  if (![dx, dz, speed, sy, sx].every(num)) throw Error('Colpo non valido.');
  const l = Math.sqrt(dx * dx + dz * dz);
  if (l < 0.5 || l > 1.5 || speed <= 0 || speed > 10 || Math.abs(sy) > 1 || Math.abs(sx) > 1)
    throw Error('Colpo non valido.');
  const s = { dx, dz, speed, sy, sx };
  if (px !== undefined || pz !== undefined) {
    if (!num(px) || !num(pz) || Math.abs(px) > 3 || Math.abs(pz) > 2) throw Error('Posizione non valida.');
    s.px = px;
    s.pz = pz;
  }
  // boccette: dove va il pallino nella bocciata d'acchito
  if (qx !== undefined || qz !== undefined) {
    if (!num(qx) || !num(qz) || Math.abs(qx) > 3 || Math.abs(qz) > 2) throw Error('Pallino non valido.');
    s.qx = qx;
    s.qz = qz;
  }
  // palla 8: la buca chiamata per la nera (0-5)
  if (call !== undefined) {
    if (!Number.isInteger(call) || call < 0 || call > 5) throw Error('Buca non valida.');
    s.call = call;
  }
  return s;
}

// chi deve tirare adesso (id del giocatore)
export const shooter = m => (m.match ? E.shooterOf(m, m.match.cur) : null);
export function playMatch(m, player, body, now, auto = false) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  const g = m.match;
  m.ptr = m.ptr || [0, 0];
  if (!auto && !m.seats.includes(player)) throw Error('Stai guardando: non sei in questa partita.');
  if (!auto && shooter(m) !== player) throw Error(MSG.notYourTurn);
  if (m.pausa)
    throw Error(m.pausa.stato === 'attiva' ? 'La partita è in pausa.' : 'Aspetta la risposta alla pausa.');
  let input;
  if (auto) input = E.autoShot(g);
  else {
    input = cleanShot(body);
    if (g.inHand && input.px !== undefined && !E.canPlace(g, input.px, input.pz))
      throw Error('Lì la bilia non si può mettere.');
    if (!g.inHand) {
      delete input.px;
      delete input.pz;
    }
    if (input.qx !== undefined && !(g.acchito && E.canPlacePallino(g, input.qx, input.qz)))
      throw Error('Il pallino va messo oltre la linea di mezzeria.');
    if (input.call !== undefined && !E.onEight(g)) delete input.call;
    // palla 8: sulla nera la buca va chiamata (il gioco la fa toccare prima di tirare)
    if (E.onEight(g) && input.call === undefined) throw Error('Prima chiama la buca della nera.');
  }
  const seat = g.cur,
    by = shooter(m);
  m.prev = clone(g);
  E.playShot(g, input);
  m.last = { seat, by, input, ...(auto ? { auto: true } : {}) };
  m.n++;
  m.shotAt = now;
  // turni obbligati tra compagni: palla 8, palla 9 e boccette a ogni colpo; le altre specialità quando la
  // squadra lascia il tavolo. Il prossimo a tirare per quella squadra è sempre il compagno successivo.
  if (E.EVERY_SHOT.includes(m.variant) || g.cur !== seat) m.ptr[seat] = (m.ptr[seat] || 0) + 1;
  // colpi del pilota automatico di fila: se nessuno gioca più (tre giri a testa) la partita finisce
  m.idle = auto ? m.idle + 1 : 0;
  const abandoned = m.idle >= 6;
  if (g.over || m.n >= MAX_SHOTS || abandoned) {
    m.phase = 'finished';
    m.finished = now;
    m.turnAt = null;
    m.abandoned = !g.over;
    // vince tutta la squadra
    const ids = g.over && g.winner >= 0 ? E.teamOf(m, g.winner) : [];
    m.winners = m.players.filter(p => ids.includes(p.id) && !m.gone?.includes(p.id));
  } else if (m.resaDopo === 0 || m.resaDopo === 1) {
    // una squadra si è arresa mentre tirava l'altra: finito questo colpo la partita va agli altri
    forfeit(m, m.resaDopo, now, true);
    return m.last;
  } else m.turnAt = now + TURN;
  m.revision++;
  return m.last;
}
// La squadra side ha perso a tavolino (abbandono, assenza lunga o resa): vince l'altra, chi è rimasto
function forfeit(m, side, now, resa = false) {
  const g = m.match,
    names = E.teamOf(m, side).map(id => m.players.find(p => p.id === id)?.name || '?');
  g.over = true;
  g.winner = 1 - side;
  g.msg = resa
    ? '🏳️ ' + names.join(', ') + (names.length > 1 ? ' si arrendono' : ' si arrende')
    : (names.length > 1 ? 'Hanno lasciato la partita: ' : 'Ha lasciato la partita: ') + names.join(', ');
  if (resa) m.resa = true;
  delete m.resaDopo;
  m.pausa = null; // resa o abbandono anche durante una pausa
  m.phase = 'finished';
  m.finished = now;
  m.turnAt = null;
  m.forfeit = true;
  m.winners = m.players.filter(p => E.teamOf(m, 1 - side).includes(p.id) && !m.gone?.includes(p.id));
  m.revision++;
}
// absence(id): da quanti ms quel giocatore non si fa sentire (Infinity se ha abbandonato)
export function advanceMatch(m, now, absence = () => 0) {
  let changed = false;
  // pausa chiesta o in corso: niente tavolino, niente pilota automatico, il tempo del colpo è fermo
  if (m.phase === 'playing' && m.pausa) {
    // (finita adesso: il resto alla prossima volta, con le assenze contate dalla ripresa)
    const moved = pausaControlla(m, now, absence);
    if (moved || m.pausa) return moved;
  }
  if (m.phase === 'playing') {
    const gone = side => E.teamOf(m, side).every(id => absence(id) >= FORFEIT);
    const here = side => E.teamOf(m, side).some(id => absence(id) < AWAY);
    // (la squadra che si è arresa aspetta la fine del turno degli altri: non perde a tavolino prima)
    for (const side of [0, 1])
      if (m.phase === 'playing' && side !== m.resaDopo && gone(side) && here(1 - side)) {
        forfeit(m, side, now);
        return true;
      }
  }
  for (let guard = 0; guard < 10 && m.phase === 'playing' && m.turnAt && now >= m.turnAt; guard++) {
    playMatch(m, null, null, m.turnAt, true);
    changed = true;
  }
  // chi deve tirare è assente: tira subito il pilota automatico, un colpo alla volta
  if (m.phase === 'playing' && absence(shooter(m)) >= AWAY && now >= (m.shotAt || 0) + GAP) {
    playMatch(m, null, null, now, true);
    changed = true;
  }
  return changed;
}
// Abbandono durante la partita: da qui in poi tira il pilota automatico; se tutta la squadra ha lasciato, vince l'altra
export function abandonMatch(m, player, now) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  if (!m.seats.includes(player)) throw Error('Non sei in questa partita.');
  m.gone = [...new Set([...(m.gone || []), player])];
  m.revision++;
  const side = [0, 1].find(s => E.teamOf(m, s).includes(player));
  if (E.teamOf(m, side).every(id => m.gone.includes(id))) forfeit(m, side, now);
}
// Resa, la bandierina 🏳️ nel menu (scelte del proprietario, 8 dicembre 2026, docs/biliardo.md): chi si arrende resta
// nella partita; a squadre la squadra perde solo quando si sono arresi tutti (intanto per chi si è arreso tira il
// pilota automatico). Quando la squadra è d'accordo il turno in corso finisce e poi la partita va agli altri: se tocca
// a lei finisce subito, se tocca agli altri dopo il loro colpo (playMatch).
export function surrenderMatch(m, player, now) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  if (!m.seats.includes(player)) throw Error('Non sei in questa partita.');
  m.resi = [...new Set([...(m.resi || []), player])];
  m.revision++;
  const side = [0, 1].find(s => E.teamOf(m, s).includes(player)),
    team = E.teamOf(m, side);
  if (!team.every(id => m.resi.includes(id) || m.gone?.includes(id))) return;
  if (team.includes(shooter(m))) forfeit(m, side, now, true);
  else m.resaDopo = side;
}

// ---------- pausa concordata (scelte del proprietario, 10 dicembre 2026, docs/biliardo.md) ----------
// La chiede solo chi ha il turno (2 a testa per partita, una richiesta per turno); devono accettare entro 20 secondi
// tutti gli altri giocatori presenti. Dura finché tutti i presenti non toccano «Riprendi», oppure finché tutti i
// giocatori di una squadra non sono via da 2 minuti. Mentre si chiede e in pausa il tempo del colpo è fermo e non
// scattano pilota automatico e sconfitta a tavolino; alla ripresa il colpo riparte col tempo che restava e le assenze
// si contano da lì (m.ripresaAt). m.pausa = { stato: 'chiesta' | 'attiva', da, si, ripresa, fino, resto };
// m.pauseUsate = { giocatore: quante }; m.pausaAvviso = { k, msg } è l'ultimo esito, da far vedere ai telefoni.
export const PAUSE_MAX = 2,
  PAUSA_RISPOSTA = 20000,
  PAUSA_VIA = 120000;
const nameOf = (m, id) => m.players.find(p => p.id === id)?.name || '?';
// chi conta per accettare e per riprendere: nella partita, non arreso, non uscito, presente
const counts = (m, id, absence) => !m.resi?.includes(id) && !m.gone?.includes(id) && absence(id) < AWAY;
function pausaAvviso(m, msg) {
  m.pausaAvviso = { k: (m.pausaAvviso?.k || 0) + 1, msg };
}
// fine della richiesta o della pausa: il colpo riparte col tempo che restava
function pausaFine(m, now, msg, ripresa) {
  m.turnAt = now + (m.pausa.resto || 0);
  if (ripresa) m.ripresaAt = now;
  m.pausa = null;
  pausaAvviso(m, msg);
  m.revision++;
}
// si guarda se la richiesta è stata accettata da tutti o se la pausa può finire (chiamata a ogni azione e sveglia)
function pausaControlla(m, now, absence) {
  const p = m.pausa;
  if (!p || m.phase !== 'playing') return false;
  if (p.stato === 'chiesta') {
    if (now >= p.fino) {
      pausaFine(m, p.fino, 'Nessuna risposta alla pausa: si gioca');
      return true;
    }
    if (!m.seats.some(id => id !== p.da && counts(m, id, absence) && !p.si.includes(id))) {
      p.stato = 'attiva';
      p.ripresa = [];
      p.dal = now;
      delete p.fino;
      m.pauseUsate = { ...(m.pauseUsate || {}), [p.da]: (m.pauseUsate?.[p.da] || 0) + 1 };
      pausaAvviso(m, '⏸ Partita in pausa');
      m.revision++;
      return true;
    }
    return false;
  }
  for (const side of [0, 1]) {
    const team = E.teamOf(m, side);
    if (team.every(id => absence(id) >= PAUSA_VIA)) {
      const names = team.map(id => nameOf(m, id)).join(', ');
      pausaFine(m, now, `Pausa finita: ${names} non c'è da 2 minuti`, true);
      return true;
    }
  }
  const here = m.seats.filter(id => counts(m, id, absence));
  if (p.ripresa.length && here.every(id => p.ripresa.includes(id))) {
    pausaFine(m, now, '▶ Si riprende', true);
    return true;
  }
  return false;
}
// cosa: 'chiedi' | 'si' | 'no' | 'riprendi'; absence(id) come in advanceMatch
export function pausaMatch(m, player, cosa, now, absence = () => 0) {
  if (m.phase !== 'playing') throw Error('La partita non è in corso.');
  if (!m.seats.includes(player)) throw Error('Stai guardando: non sei in questa partita.');
  if (m.resi?.includes(player) || m.gone?.includes(player)) throw Error('Non sei più in gioco.');
  const p = m.pausa;
  if (cosa === 'chiedi') {
    if (p) throw Error(p.stato === 'attiva' ? 'La partita è già in pausa.' : 'La pausa è già stata chiesta.');
    if (shooter(m) !== player) throw Error('La pausa la chiede chi ha il turno.');
    if ((m.pauseUsate?.[player] || 0) >= PAUSE_MAX) throw Error(`Hai già usato le tue ${PAUSE_MAX} pause.`);
    if (m.pausaTurno === m.n) throw Error('Una richiesta di pausa per turno.');
    if (!m.seats.some(id => id !== player && counts(m, id, absence)))
      throw Error('Non c’è nessuno a cui chiederla.');
    m.pausaTurno = m.n;
    m.pausa = {
      stato: 'chiesta',
      da: player,
      si: [],
      fino: now + PAUSA_RISPOSTA,
      resto: Math.max(0, (m.turnAt || now) - now)
    };
    m.turnAt = null;
    m.revision++;
    return true;
  }
  if (cosa === 'si' || cosa === 'no') {
    if (p?.stato !== 'chiesta') throw Error('Nessuna pausa da accettare.');
    if (player === p.da) throw Error('La pausa l’hai chiesta tu.');
    if (cosa === 'no') {
      pausaFine(m, now, `${nameOf(m, player)} ha detto no alla pausa: si gioca`);
      return true;
    }
    if (!p.si.includes(player)) p.si.push(player);
    m.revision++;
    pausaControlla(m, now, absence);
    return true;
  }
  if (cosa === 'riprendi') {
    if (p?.stato !== 'attiva') throw Error('La partita non è in pausa.');
    if (!p.ripresa.includes(player)) p.ripresa.push(player);
    m.revision++;
    pausaControlla(m, now, absence);
    return true;
  }
  throw Error('Azione non valida.');
}

// ---------- mira dal vivo ----------
// Chi tira manda la mira al massimo 12 volte al secondo (e solo quando cambia): il server ne accetta una ogni
// AIM_GAP ms per persona, solo da chi deve tirare e solo per il colpo in corso (n), e la gira agli altri.
// Fa vedere stecca, linea di mira, forza ed effetto: il tiro vero resta quello mandato con /play.
export const AIM_GAP = 60,
  LIVE_MAX = 40; // collegamenti aperti per partita (giocatori e chi guarda)
const LIVE_TAG = 'biliardo';
// chi tira adesso e a che colpo siamo (null se la partita non è in corso)
export const aimTurn = m =>
  m && m.phase === 'playing' && m.match && !m.pausa ? { by: shooter(m), n: m.n } : null; // in pausa niente mira
// la mira che arriva dal telefono di chi tira: solo numeri, nei limiti; null se non va girata
export function cleanAim(packet, turn, player) {
  if (!turn || !player || turn.by !== player || packet?.n !== turn.n) return null;
  const { a, p, sx, sy, call } = packet;
  if (![a, p, sx, sy].every(num) || Math.abs(a) > 7 || p < 0 || p > 1 || Math.abs(sx) > 1 || Math.abs(sy) > 1)
    return null;
  if (!Number.isInteger(call) || call < -1 || call > 5) return null;
  const aim = { type: 'aim', by: player, n: turn.n, a, p, sx, sy, call };
  // la bianca in mano (cx, cz) e il pallino della bocciata d'acchito (qx, qz) mentre chi tira li sposta
  for (const [x, z] of [
    ['cx', 'cz'],
    ['qx', 'qz']
  ]) {
    if (packet[x] === undefined && packet[z] === undefined) continue;
    if (!num(packet[x]) || !num(packet[z]) || Math.abs(packet[x]) > 3 || Math.abs(packet[z]) > 2) return null;
    aim[x] = packet[x];
    aim[z] = packet[z];
  }
  return aim;
}

// La stanza sulla base comune (stanza-a-turni.js): qui solo le azioni e il riassunto per la Lobby
export class BiliardoRoom extends StanzaATurni {
  constructor(ctx, env) {
    super(ctx, env, {
      key: 'biliardo',
      game: 'biliardo',
      coin: 'biliardo',
      label: 'Biliardo',
      closed: 'Partita chiusa.',
      closeFailed: 'Impossibile chiudere la partita. Riprova.',
      membersOnly: 'Solo i giocatori possono chiudere la partita.',
      ownerOnly: [
        'La chiude chi l’ha creata: tu puoi uscire.',
        'La partita è in corso: la chiude solo chi l’ha creata.'
      ]
    });
    this.aimAt = new Map(); // quando ogni persona ha mandato l'ultima mira accettata (in memoria)
  }
  // la mira dal vivo ha il suo collegamento; tutto il resto è la stanza a turni
  fetch(req) {
    if (new URL(req.url).pathname === '/biliardo/ws') return this.live(req);
    return super.fetch(req);
  }
  async live(req) {
    const user = userOf(req);
    if (!user?.player) return json({ error: MSG.login }, 401);
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: MSG.live }, 426);
    const m = await this.load();
    if (!m) return json({ error: this.config.closed }, 404);
    this.turn = aimTurn(m);
    const memberId = String(user.id ?? user.player.replace(/^tg:/, ''));
    makeRoomFor(this.ctx, memberId, LIVE_TAG);
    if (this.ctx.getWebSockets(LIVE_TAG).length >= LIVE_MAX)
      return json({ error: 'Troppi collegamenti.' }, 409);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [LIVE_TAG]);
    pair[1].serializeAttachment({
      kind: LIVE_TAG,
      id: user.player,
      memberId,
      expires: Number(req.headers.get('X-Session-Expires')),
      accessTag: req.headers.get('X-Access-Tag'),
      opened: Date.now()
    });
    return new Response(null, {
      status: 101,
      webSocket: pair[0],
      headers: { 'Sec-WebSocket-Protocol': 'checkmate' }
    });
  }
  // un messaggio dal collegamento aperto: la mira di chi tira, girata a tutti gli altri
  async message(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 300) return;
    const who = ws.deserializeAttachment();
    if (!who || who.closed || who.kind !== LIVE_TAG) return;
    const now = Date.now();
    if (now - (this.aimAt.get(who.id) || 0) < AIM_GAP) return;
    let packet;
    try {
      packet = JSON.parse(raw);
    } catch {
      return;
    }
    if (packet?.type !== 'aim') return;
    if (this.turn === undefined) this.turn = aimTurn(await this.load());
    const aim = cleanAim(packet, this.turn, who.id);
    if (!aim) return;
    this.aimAt.set(who.id, now);
    const data = JSON.stringify(aim);
    for (const socket of this.ctx.getWebSockets(LIVE_TAG)) {
      if (socket === ws || socket.deserializeAttachment()?.closed) continue;
      try {
        socket.send(data);
      } catch {}
    }
  }
  // chi tira e il colpo in corso restano in memoria, aggiornati a ogni salvataggio
  async save(m) {
    await super.save(m);
    this.turn = aimTurn(m);
  }
  // partita chiusa: anche i collegamenti della mira
  async clear() {
    await super.clear();
    this.turn = null;
    for (const socket of this.ctx.getWebSockets(LIVE_TAG))
      try {
        socket.serializeAttachment({ ...socket.deserializeAttachment(), closed: true });
        socket.close(4004, 'Partita chiusa');
      } catch {}
  }
  summary(m) {
    const { room, number, game, phase, created, revision, capacity, variant } = m;
    return {
      room,
      number,
      game,
      variant,
      phase: phase === 'waiting' ? 'waiting' : phase === 'finished' ? 'finished' : 'playing',
      created,
      revision,
      capacity,
      // posto di chi tira (per il "Tocca a te" della campanella)
      turn: m.match ? Math.max(0, m.seats.indexOf(shooter(m))) : 0,
      players: (m.seats.length ? m.seats.map(id => m.players.find(p => p.id === id)) : m.players).map(
        ({ id, name, team }) => ({ id, name, team: team ?? 0 })
      ),
      expires: null
    };
  }
  create(body, user, now) {
    return makeMatch(body.room, body.number, user, now, body);
  }
  // ai telefoni anche il numero della fisica: chi ha la pagina di prima del rilascio sa che deve riaprire il gioco
  view(m) {
    return { ...m, fisica: E.FISICA };
  }
  // da quanto manca ognuno: chi si è arreso (resa a squadre, in attesa dei compagni) non tira più, per lui il pilota
  // automatico; dopo una pausa le assenze si contano dalla ripresa
  away(m, now) {
    const absence = this.absence(m, now),
      since = now - (m.ripresaAt || 0);
    return id => {
      const a = m.resi?.includes(id) ? Infinity : absence(id);
      return a === Infinity ? a : Math.min(a, since);
    };
  }
  advance(m, now) {
    return advanceMatch(m, now, this.away(m, now));
  }
  // in pausa la sveglia è la scadenza della richiesta, o un controllo ogni 15 secondi (chi è via da 2 minuti)
  nextAlarm(m) {
    if (m.phase === 'playing' && m.pausa)
      return m.pausa.stato === 'chiesta' ? m.pausa.fino : Date.now() + 15000;
    return super.nextAlarm(m);
  }
  async act(action, m, user, body, now) {
    if (action === 'join') {
      // si paga solo se si entra davvero: partita in attesa, posto libero
      const fresh =
        !m.players.some(p => p.id === user.player) && m.phase === 'waiting' && m.players.length < m.capacity;
      const changed = await this.payToJoin(user.player, fresh, () => joinMatch(m, user));
      // posti pieni: si parte da soli
      if (changed === true && m.players.length >= m.capacity) startMatch(m, m.owner, now);
      return changed;
    }
    if (action === 'leave') return leaveMatch(m, user.player);
    if (action === 'team') return teamMatch(m, user.player, body.team);
    if (action === 'start') startMatch(m, user.player, now);
    else if (action === 'play') playMatch(m, user.player, body, now);
    else if (action === 'abandon') abandonMatch(m, user.player, now);
    else if (action === 'resa') surrenderMatch(m, user.player, now);
    else if (action === 'pausa') pausaMatch(m, user.player, body.cosa, now, this.away(m, now));
    else return null;
    return true;
  }
}
