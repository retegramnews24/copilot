// The Lobby (Durable Object "checkmate-lobby-v1"): list of open tables, people online and presence, chat,
// leaderboards, creating and joining tables. Lives inside the Room class like the other hubs.
import { telegramAccessTag } from './auth.js';
import { topFive } from './leaderboard.js';
import { activeTable, createSeries } from './server/games/board/match-series.js';
import { hasMove, replayNumberGame } from './public/arcade/number-connect-rules.js';
import { json, id, name, userOf } from './worker-shared.js';
import {
  tableSummary,
  isArcade,
  seatLimit,
  longLimitText,
  concluded
} from './server/games/board/table-rules.js';
import { gameTitle } from './public/game-info.js';
import { makeRoomFor } from './socket-limits.js';
import { MSG } from './public/messages.js';
import {
  PRIZE_GETTONI,
  enterGame,
  hasLeague,
  prize,
  prizeWinners,
  readJackpot,
  readWallet,
  refundGame,
  useWallet,
  walletId,
  walletMessage
} from './club-wallet.js';
import { INSERT_COIN } from './public/coin-games.js';

// premi del parco: chi è sceso dalla giostra da meno di 30 secondi conta ancora come «sulla giostra» (R4)
const LUNA_RIDE_MEMORY = 30000;
// Movimenti (analisi Fable, area 13, R11): i colori del personaggio e il posto (slot, mode, pair) non cambiano a ogni
// passo, quindi viaggiano con l'elenco intero («chi c'è») e non nei messaggi piccoli dei movimenti. Il telefono li
// rimette nella posa (POSE_LOOK in public/app.js: le due liste devono restare uguali)
export const POSE_LOOK = ['shirt', 'shorts', 'accent', 'hair', 'skin', 'slot', 'mode', 'pair'];
const poseLook = p => (p ? Object.fromEntries(POSE_LOOK.filter(k => k in p).map(k => [k, p[k]])) : null);
const poseMove = p =>
  p ? Object.fromEntries(Object.entries(p).filter(([k]) => !POSE_LOOK.includes(k))) : null;
const rosterKey = users =>
  JSON.stringify(users.map(({ clubPose, ...rest }) => ({ ...rest, look: poseLook(clubPose) })));
const poseMap = users => new Map(users.map(u => [u.id, JSON.stringify(poseMove(u.clubPose))]));

// tavoli della sala tavoli: servono l'iscrizione alla Lega Giochi Binottoland (docs/gettoni.md)
const LEAGUE_GAMES = [
  'chess',
  'checkers',
  'connect4',
  'uno',
  'scarabeo',
  'scopa',
  'naval',
  'briscola',
  'briscola5'
];
export const LEAGUE_MSG = 'Per giocare ai tavoli iscriviti alla Lega Giochi Binottoland (1 BTN a settimana).';

const BILIARDO_NAMES = {
  otto: 'Palla 8',
  nove: 'Palla 9',
  snooker: 'Snooker',
  italiana: '5 birilli',
  carambola: 'Carambola',
  boccette: 'Boccette'
};

// Game notices stored by the server, so everyone finds them also later: a table opened to people, a win.
// Kept in their own list (not in the chat); the app shows them in the Lobby bell, each with a button.
export function tableNotice(user, game, number, room, summary = null) {
  let where = isArcade(game) ? ' · sala ' + number : ' · Tavolo ' + number;
  // F1 on paper!: how many drivers the race is waiting for, the bots, and how many laps
  // (capacity: the seats for people; the bots are on top)
  if (game === 'f1' && summary?.capacity && summary.capacity > 1)
    where +=
      ' · cerca ' +
      (summary.capacity - 1) +
      (summary.capacity === 2 ? ' pilota' : ' piloti') +
      ' (' +
      (summary.capacity + (summary.bots || 0)) +
      ' auto, ' +
      (summary.bots ? summary.bots + ' bot, ' : '') +
      summary.laps +
      (summary.laps === 1 ? ' giro)' : ' giri)');
  // Biliardo: the specialty, the teams (from 3 players: teams chosen by the players, up to 8) and the players wanted
  if (game === 'biliardo' && summary?.variant) {
    const cap = summary.capacity || 2;
    where +=
      ' · ' +
      (BILIARDO_NAMES[summary.variant] || 'Biliardo') +
      (cap > 2 ? ' · a squadre, ' + cap + ' giocatori' : '') +
      ' · cerca ' +
      (cap - 1) +
      (cap === 2 ? ' giocatore' : ' giocatori');
  }
  return {
    id: id(),
    notice: 'table',
    userId: user.id,
    name: user.name,
    room,
    game,
    text: name(user.name) + ' ha aperto ' + gameTitle({ game }) + where,
    at: Date.now()
  };
}
export function winNotice(result) {
  const winners = (result.winners || []).map(w => w.name).filter(Boolean);
  if (result.mode !== 'people' || !winners.length || !result.game) return null;
  return {
    id: id(),
    notice: 'win',
    game: result.game,
    text:
      '🏆 ' + winners.join(' e ') + (winners.length > 1 ? ' vincono' : ' vince') + ' a ' + gameTitle(result),
    at: Date.now()
  };
}

export const CREATE_LIMIT = { count: 20, windowMs: 10 * 60000 };
export function createTooFast(hub, player, now = Date.now()) {
  const made = (hub.created ??= new Map());
  const recent = (made.get(player) || []).filter(at => now - at < CREATE_LIMIT.windowMs);
  if (recent.length >= CREATE_LIMIT.count) return true;
  if (made.size > 500) made.clear();
  made.set(player, [...recent, now]);
  return false;
}
export class LobbyHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
  async lobbyList() {
    const entries = await this.ctx.storage.list({ prefix: 'game:' });
    return (
      [...entries.values()]
        // vecchie partite di giochi tolti (Cluedo, Labyrinth): non si mostrano
        .filter(
          s =>
            s.game !== 'cluedo' &&
            s.game !== 'labyrinth' &&
            (isArcade(s.game) || !activeTable(s) || s.expires > Date.now())
        )
        .sort((a, b) => a.number - b.number)
    );
  }

  // Classifiche (con e senza computer): si calcolano dai risultati salvati solo quando ne arriva uno nuovo, poi
  // restano in memoria. Prima si rileggevano tutti i risultati di sempre a ogni invio della Lobby.
  async leaderTops() {
    if (!this.leaders) {
      const records = [...(await this.ctx.storage.list({ prefix: 'result:' })).values()];
      this.leaders = { leaderboard: topFive(records), aiLeaderboard: topFive(records, 'ai') };
    }
    return this.leaders;
  }
  // manda il saldo aggiornato ai collegamenti della Lobby di queste persone (id Telegram)
  async tellWallets(ids) {
    if (!ids?.length) return;
    for (const ws of this.ctx.getWebSockets()) {
      let a;
      try {
        a = ws.deserializeAttachment();
      } catch {
        continue;
      }
      if (a?.kind !== 'lobby' || a.closed || !ids.includes(String(a.user?.id))) continue;
      try {
        ws.send(JSON.stringify(walletMessage(await readWallet(this.ctx, a))));
      } catch {}
    }
  }
  async lobbyPayload(allGames) {
    const tables = allGames ?? (await this.lobbyList());
    this.tablesCache = tables; // per il messaggio piccolo delle presenze (presenceBroadcast)
    const games = tables.filter(g => g.archived || activeTable(g));
    const tag = await telegramAccessTag(this.env);
    const users = this.usersFor(tables, games, tag);
    return {
      games,
      clubRadio: (await this.ctx.storage.get('clubRadio')) ?? null,
      secretDoor: (await this.ctx.storage.get('secretDoor')) === true, // porta segreta della sala sicurezza
      stools: (await this.ctx.storage.get('stools')) ?? {},
      pinballTop: (await this.ctx.storage.get('pinballTop')) ?? [],
      pinballTopGT: (await this.ctx.storage.get('pinballTopGT')) ?? [],
      tableVolume: (await this.ctx.storage.get('tableVolume')) ?? 80,
      slotJackpot: (await readJackpot(this.ctx)).btn, // jackpot delle slot della sala giochi (docs/slot.md)
      users,
      cat: this.catInfo, // chi guida la gatta e il suo ultimo stato (catPick)
      // Chat: messages only (notices stored there by 1.0.41 are dropped).
      messages: ((await this.ctx.storage.get('chat')) || []).filter(m => !m.notice),
      notices: (await this.ctx.storage.get('notices')) || [],
      ...(await this.leaderTops())
    };
  }
  // Persone collegate alla Lobby, con dove sono e cosa fanno (posa nella Lobby 3D, sgabello, partita)
  usersFor(tables, games, tag) {
    const unique = new Map();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!tag || !a || a.accessTag !== tag || a.kind !== 'lobby' || a.closed || Date.now() - a.seen > 65000)
        continue;
      const prior = unique.get(a.user.id);
      // più connessioni della stessa persona (es. una vecchia rimasta aperta in Telegram): conta quella con una
      // partita aperta, altrimenti la più recente (che porta la posizione aggiornata nella Lobby 3D)
      if (
        !prior ||
        (a.room && !prior.room) ||
        (!!a.room === !!prior.room && (a.seen || 0) >= (prior.seen || 0))
      )
        unique.set(a.user.id, a);
    }
    const users = [...unique.values()]
      .map(a => {
        const own = games.find(
          g => !isArcade(g.game) && activeTable(g) && g.players.some(p => p.id === a.user.player)
        );
        const watching = tables.find(g => g.room === a.room);
        // agli altri solo quello che serve per disegnarli: niente nome utente Telegram né scadenza della sessione
        const { id, player, name, photo, avatar } = a.user;
        return {
          id,
          player,
          name,
          ...(photo !== undefined ? { photo } : {}),
          ...(avatar !== undefined ? { avatar } : {}),
          clubPose: a.clubPose ?? null,
          stool: a.stool ?? null,
          status: own
            ? 'In partita ' + own.number
            : watching
              ? (watching.game === 'moto-trial'
                  ? 'Moto Trial '
                  : watching.game === 'golf'
                    ? 'Golf '
                    : watching.game === 'pong'
                      ? 'Pong '
                      : watching.game === 'f1'
                        ? 'F1 on paper! '
                        : watching.game === 'biliardo'
                          ? 'Biliardo '
                          : 'Guarda ') + watching.number
              : 'In Lobby',
          game: own?.room || null,
          viewingRoom: watching?.room || null
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    this.catInfo = this.catPick(users);
    return users;
  }
  // Birzebugia, la gatta del club (docs/gatto.md, analisi Fable G3, scelta del proprietario): chi la guida lo decide
  // il server. Resta guida chi lo è finché è nella Lobby 3D con la mappa pronta (gm), anche al flipper o al balilla;
  // se esce o nasconde l'app passa al più piccolo tra chi ha la mappa. Lo stato «bbg» passa solo dalla guida e il
  // server tiene l'ultimo: la guida nuova riparte da lì (prima chi rientrava con l'id più piccolo se la riprendeva e
  // la faceva ricomparire altrove, e chi era al flipper si credeva guida mentre gli altri ne sceglievano un'altra)
  catPick(users) {
    const ids = users.filter(u => u.clubPose?.gm).map(u => String(u.id));
    // dopo una pausa del server (ibernazione) la memoria è vuota: la guida è chi ha ancora lo stato nella sua posa
    // (lo tiene solo la guida: worker.js scarta quello degli altri)
    if (this.catGuide === undefined) {
      const had = users.find(u => u.clubPose?.gm && u.clubPose?.bbg);
      this.catGuide = had ? String(had.id) : null;
    }
    if (!ids.includes(this.catGuide)) this.catGuide = ids.sort()[0] ?? null;
    for (const u of users)
      if (u.clubPose?.bbg) {
        if (String(u.id) === this.catGuide) this.catLast = u.clubPose.bbg;
        else {
          const { bbg, ...rest } = u.clubPose;
          u.clubPose = rest;
        }
      }
    return { g: this.catGuide, ...(this.catLast ? { s: this.catLast } : {}) };
  }
  // Movimenti nella Lobby 3D (presenze): un messaggio piccolo con le sole persone, al massimo ogni 200 ms (i cambi
  // nel frattempo si raccolgono in un solo invio), e solo se le persone sono cambiate. Il pacchetto completo
  // (tavoli, chat, classifiche…) parte solo quando cambia qualcos'altro (lobbyBroadcast).
  async presenceBroadcast() {
    if (this.presenceTimer) return;
    const wait = 200 - (Date.now() - (this.presenceAt || 0));
    if (wait > 0) {
      this.presenceTimer = setTimeout(() => {
        this.presenceTimer = null;
        this.presenceBroadcast().catch(() => {});
      }, wait);
      return;
    }
    this.presenceAt = Date.now();
    const tables = this.tablesCache ?? (await this.lobbyList());
    this.tablesCache = tables;
    const tag = await telegramAccessTag(this.env);
    const users = this.usersFor(
        tables,
        tables.filter(g => g.archived || activeTable(g)),
        tag
      ),
      // chi c'è (nome, foto, stato, sgabello, colori del personaggio…) senza le pose, e le pose a parte
      roster = rosterKey(users),
      poses = poseMap(users);
    const sockets = [];
    for (const ws of this.ctx.getWebSockets())
      try {
        const a = ws.deserializeAttachment();
        if (a?.kind === 'lobby' && tag && a.accessTag === tag) sockets.push([ws, a]);
      } catch {}
    // Analisi Fable, area 12, M13: prima a ogni passo partiva a tutti l'elenco intero (nome, foto, colori di tutti),
    // 58-94 MB in un'ora. Ora l'elenco intero parte solo quando cambia chi c'è; per i movimenti un messaggio piccolo
    // con le sole pose cambiate, e solo a chi è nella Lobby 3D o nel Lunapark (chi è altrove non le disegna).
    if (roster !== this.presenceRoster) {
      this.presenceRoster = roster;
      this.presencePoses = poses;
      const message = JSON.stringify({ type: 'users', users, cat: this.catInfo, now: Date.now() }); // now: l'ora del server (M10)
      for (const [ws] of sockets)
        try {
          ws.send(message);
        } catch {}
      return;
    }
    const moved = [],
      // Analisi Fable, area 13, R1: chi prende la posa adesso (apre la 3D, torna dalla Zona) non ha ricevuto i
      // movimenti di prima: a lui parte l'elenco intero, così vede anche chi è rimasto fermo
      joined = new Set();
    for (const [id, pose] of poses) {
      const before = this.presencePoses?.get(id);
      if (before === pose) continue;
      moved.push([id, JSON.parse(pose ?? 'null')]);
      if (pose !== 'null' && (before === undefined || before === 'null')) joined.add(id);
    }
    this.presencePoses = poses;
    if (!moved.length) return;
    const now = Date.now(),
      message = JSON.stringify({ type: 'moves', moves: moved, cat: { g: this.catInfo?.g ?? null }, now }),
      full = joined.size ? JSON.stringify({ type: 'users', users, cat: this.catInfo, now }) : '';
    const movedIds = new Set(moved.map(m => m[0]));
    for (const [ws, a] of sockets)
      if (a.clubPose || movedIds.has(a.user?.id))
        try {
          ws.send(joined.has(a.user?.id) ? full : message);
        } catch {}
  }
  // l'ultimo giro di giostra visto per ogni persona (per l'arbitro dei premi del parco, R4)
  noteRide(id, ride, dep, now = Date.now()) {
    this.lastRides ??= new Map();
    this.lastRides.set(String(id), { ride, dep, at: now });
    if (this.lastRides.size > 200)
      for (const [k, v] of this.lastRides) if (now - v.at >= LUNA_RIDE_MEMORY) this.lastRides.delete(k);
  }
  // Game notices: a list of their own (last 30), outside the chat; each person reads them in the Lobby bell.
  async addNotice(notice) {
    const notices = (await this.ctx.storage.get('notices')) || [];
    notices.push(notice);
    await this.ctx.storage.put('notices', notices.slice(-30));
  }
  async lobbyBroadcast(force = true) {
    const payload = await this.lobbyPayload(),
      signature = JSON.stringify(payload.users);
    if (!force && signature === this.presenceSignature) return;
    this.presenceSignature = signature;
    // il pacchetto completo porta anche chi c'è e le pose: i movimenti dopo partono da qui (presenceBroadcast)
    this.presenceRoster = rosterKey(payload.users);
    this.presencePoses = poseMap(payload.users);
    const message = JSON.stringify(payload),
      tag = await telegramAccessTag(this.env);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        if (!tag || ws.deserializeAttachment()?.accessTag !== tag) {
          ws.close(4001, MSG.closeReopen);
          continue;
        }
        ws.send(message);
      } catch {}
    }
  }
  async tidyLegacyResults(games) {
    if (this.tidyingResults) return;
    this.tidyingResults = true;
    try {
      for (const game of games.slice(0, 12)) {
        const stub = this.env.ROOMS.get(this.env.ROOMS.idFromName(game.room));
        const result = await stub.fetch(new Request('https://internal/tidy-result', { method: 'POST' }));
        if (!result.ok) continue;
        const summary = await result.json();
        const lobby = this.env.ROOMS.get(this.ctx.id);
        const action = summary.deleted ? 'remove' : 'update';
        await lobby.fetch(
          new Request('https://internal/lobby/' + action, { method: 'POST', body: JSON.stringify(summary) })
        );
      }
    } finally {
      this.tidyingResults = false;
    }
  }
  async numberConnectLeaders() {
    return [...(await this.ctx.storage.list({ prefix: 'number-connect:' })).values()]
      .sort((a, b) => b.points - a.points || a.at - b.at || a.id.localeCompare(b.id))
      .slice(0, 5);
  }
  async lobby(req, path) {
    if (path === '/lobby/leaderboard') {
      const games = await this.lobbyList(),
        pending = [];
      for (const g of games)
        if (
          g.phase === 'finished' &&
          !isArcade(g.game) &&
          (await this.ctx.storage.get('migrated:' + g.room)) !== g.revision
        )
          pending.push(g);
      // risultati recuperati (l'invio del tavolo era andato perso): il premio parte anche da qui, quando la chiave è
      // nuova (analisi Fable, area 12, M14), ma solo per i tavoli creati da quando c'è il recupero dei premi: così
      // la prima volta non si pagano le partite vecchie
      let since = await this.ctx.storage.get('prizeRecoverFrom');
      if (!Number.isFinite(since)) await this.ctx.storage.put('prizeRecoverFrom', (since = Date.now()));
      for (const g of pending.slice(0, 8)) {
        const res = await this.env.ROOMS.get(this.env.ROOMS.idFromName(g.room)).fetch(
          new Request('https://internal/results')
        );
        if (res.ok) {
          for (const row of await res.json()) {
            const fresh = !(await this.ctx.storage.get('result:' + row.key));
            await this.ctx.storage.put('result:' + row.key, row);
            if (fresh && g.created >= since) await prizeWinners(this.ctx, row.winners);
          }
          await this.ctx.storage.put('migrated:' + g.room, g.revision);
          this.leaders = null; // risultati nuovi: classifiche da ricalcolare
        }
      }
      // pulizia: i segni "già letto" dei tavoli che non ci sono più (prima restavano per sempre)
      const rooms = new Set(games.map(g => g.room));
      const stale = [...(await this.ctx.storage.list({ prefix: 'migrated:' })).keys()].filter(
        k => !rooms.has(k.slice('migrated:'.length))
      );
      if (stale.length) await this.ctx.storage.delete(stale.slice(0, 128));
      const records = [...(await this.ctx.storage.list({ prefix: 'result:' })).values()],
        u = new URL(req.url);
      if (u.searchParams.get('mode') === 'both')
        return json({
          leaderboard: topFive(records),
          aiLeaderboard: topFive(records, 'ai'),
          numberConnectLeaders: await this.numberConnectLeaders(),
          pending: pending.length > 8
        });
      return json({
        leaders: topFive(
          records,
          u.searchParams.get('mode') === 'ai' ? 'ai' : 'people',
          u.searchParams.get('game') || 'all'
        ),
        pending: pending.length > 8
      });
    }
    if (path === '/lobby/list') {
      const games = await this.lobbyList();
      const old = games.filter(game => concluded(game) && game.expires !== null);
      if (old.length) this.ctx.waitUntil(this.tidyLegacyResults(old));
      return json(await this.lobbyPayload(games));
    }
    if (path === '/lobby/ws') {
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: MSG.live }, 426);
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      // al massimo 3 collegamenti alla Lobby per persona (si chiude il suo più vecchio), poi il tetto totale
      makeRoomFor(this.ctx, user.id, 'lobby');
      if (this.ctx.getWebSockets().length >= 120) return json({ error: 'Troppe connessioni.' }, 429);
      const pair = new WebSocketPair();
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({
        kind: 'lobby',
        opened: Date.now(),
        user,
        room: null,
        seen: Date.now(),
        closed: false,
        memberId: userOf(req)?.id,
        accessTag: req.headers.get('X-Access-Tag'),
        expires: Number(req.headers.get('X-Session-Expires'))
      });
      await this.lobbyBroadcast();
      return new Response(null, {
        status: 101,
        webSocket: pair[0],
        headers: { 'Sec-WebSocket-Protocol': 'checkmate' }
      });
    }
    // Asked by the notice queue: is this player looking at that table right now (Lobby connected, app visible)?
    if (path === '/lobby/presence') {
      const q = new URL(req.url).searchParams,
        player = q.get('player'),
        room = q.get('room');
      const present = this.ctx.getWebSockets().some(ws => {
        const a = ws.deserializeAttachment();
        return (
          a?.kind === 'lobby' &&
          !a.closed &&
          a.user?.player === player &&
          a.room === room &&
          Date.now() - a.seen < 65000
        );
      });
      return json({ present });
    }
    if (req.method !== 'POST') return json({ error: MSG.unknownAction }, 405);
    const body = await req.json();
    if (path === '/lobby/number-connect-score') {
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      const game = replayNumberGame(body);
      if (!game || !Number.isSafeInteger(game.score) || game.score <= 0 || hasMove(game)) {
        return json({ error: 'Il punteggio richiede una partita completata.' }, 400);
      }
      const key = 'number-connect:' + user.player,
        previous = await this.ctx.storage.get(key);
      // record personale battuto: il premio, 5 gettoni nel vassoio della macchinetta (docs/gettoni.md); il primo
      // punteggio fissa il record
      const won = previous && game.score > previous.points ? PRIZE_GETTONI : 0;
      if (won) await prize(this.ctx, user.id, won);
      if (!previous || game.score > previous.points) {
        await this.ctx.storage.put(key, {
          id: user.player,
          name: user.name,
          points: game.score,
          level: game.level,
          at: Date.now()
        });
      }
      return json({ leaders: await this.numberConnectLeaders(), ...(won ? { prize: won } : {}) });
    }
    // record personale di un gioco da soli (Acquedotto!, Lunar Lander…): una partita pagata con un gettone, poi il
    // punteggio; se batte il record personale il premio in gettoni (club-wallet.js)
    if (path === '/lobby/record') {
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      // premi tra persone del Lunapark (coda del calcinculo, autoscontri): arbitro sul server (analisi Fable, area 12,
      // M11). Il premio va al primo che lo chiede per quel giro (dep), solo se è su quella giostra e ci sono almeno due
      // persone; prima lo decideva ogni telefono, e potevano vincere in due
      const lunaRide = { 'luna-calcinculo': 'calcinculo', 'luna-autoscontri': 'autoscontri' }[body.game];
      if (lunaRide && body.win === true) {
        const dep = body.dep,
          now = Date.now();
        if (!Number.isSafeInteger(dep) || Math.abs(now - dep) > 3600000)
          return json({ error: 'Giro non valido.', ok: false }, 400);
        const riders = new Set();
        let me = false;
        for (const ws of this.ctx.getWebSockets()) {
          let a;
          try {
            a = ws.deserializeAttachment();
          } catch {
            continue;
          }
          if (a?.kind !== 'lobby') continue;
          // sulla giostra adesso, oppure ci era fino a 30 secondi fa (a fine giro si scende tutti insieme: R4)
          const p = !a.closed ? a.clubPose : null,
            seen = this.lastRides?.get(String(a.user?.id)),
            last = seen && now - seen.at < LUNA_RIDE_MEMORY ? seen : null,
            onRide = r => r?.ride === lunaRide && Number.isFinite(r.dep) && Math.abs(r.dep - dep) <= 20000;
          if (!onRide(p) && !onRide(last)) continue;
          riders.add(String(a.user?.id));
          if (String(a.user?.id) === String(user.id)) me = true;
        }
        if (!me || riders.size < 2)
          return json({ error: 'Il premio c’è con almeno due persone sulla giostra.', ok: false }, 409);
        // uno per giro
        // (le partenze degli amici possono differire di poco: un premio dato vale per ogni partenza entro un minuto)
        const key = lunaRide + ':' + dep,
          given = (await this.ctx.storage.get('lunaPrizes')) || {},
          sameRound = k =>
            k.startsWith(lunaRide + ':') && Math.abs(Number(k.slice(lunaRide.length + 1)) - dep) < 60000;
        this.lunaBusy ??= new Set();
        if (Object.keys(given).some(sameRound) || [...this.lunaBusy].some(sameRound))
          return json({ error: 'Il premio di questo giro è già stato preso.', ok: false }, 409);
        this.lunaBusy.add(key);
        try {
          const w = await useWallet(
            this.ctx,
            { user },
            { type: 'wallet-record', game: body.game, win: true }
          );
          if (!w) return json({ error: 'Punteggio non valido.' }, 400);
          if (w.prize) {
            given[key] = now;
            const keep = Object.entries(given)
              .sort((x, y) => y[1] - x[1])
              .slice(0, 50);
            await this.ctx.storage.put('lunaPrizes', Object.fromEntries(keep));
          }
          return json(walletMessage(w, { ok: w.ok, prize: w.prize || 0 }));
        } finally {
          this.lunaBusy.delete(key);
        }
      }
      const w = await useWallet(
        this.ctx,
        { user },
        { type: 'wallet-record', game: body.game, score: body.score, win: body.win === true }
      );
      if (!w) return json({ error: 'Punteggio non valido.' }, 400);
      return json(walletMessage(w, { ok: w.ok, prize: w.prize || 0 }));
    }
    if (path === '/lobby/result') {
      const old = await this.ctx.storage.get('result:' + body.key);
      if (!old) {
        await this.ctx.storage.put('result:' + body.key, body);
        // premio: 5 gettoni nel vassoio a ogni vincitore che non è un bot, una volta sola per risultato (club-wallet.js)
        // (Zona Operativa: un premio per gettone, solo a chi ha l'ingresso pagato alla gettoniera)
        const paid = await prizeWinners(
          this.ctx,
          body.winners,
          Date.now(),
          body.game === 'zona' ? 'zona' : null
        );
        // il vincitore lo sa subito: il saldo nuovo va ai suoi collegamenti della Lobby (la Lobby 3D mostra «+5 gettoni ·
        // premio per la vittoria»); prima lo vedeva solo al giro dopo del saldo (analisi Fable, area 12, M14)
        await this.tellWallets(paid);
        this.leaders = null; // risultato nuovo: classifiche da ricalcolare
        const notice = winNotice(body);
        if (notice) {
          await this.addNotice(notice);
          await this.lobbyBroadcast();
        }
      }
      return json({ ok: true });
    }
    // dai giochi (interno): una partita che comincia consuma l'ingresso pagato o scala un gettone (club-wallet.js
    // enterGame, analisi Fable, area 12, M4); refund lo rimette se la partita poi non parte
    if (path === '/lobby/charge') {
      const id = walletId(body.player ?? body.id);
      if (!id || typeof body.game !== 'string') return json({ ok: false }, 400);
      if (body.refund === true) return json({ ok: await refundGame(this.ctx, id, body.game) });
      return json({ ok: await enterGame(this.ctx, id, body.game) });
    }
    // iscrizione alla Lega Giochi Binottoland: 1 BTN, poi rinnovo automatico ogni 7 giorni (club-wallet.js)
    // pagamento fuori dalla Lobby 3D (Lunapark, pagina Giochi): 1 gettone per un gioco o una giostra, 1 BTN per il
    // cibo dei chioschi. Risponde ok o no col saldo vero: il parco parte solo dopo il sì (analisi Fable, area 12, M3)
    if (path === '/lobby/pay') {
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      // (anche il cambio alla macchinetta e il ritiro dal vassoio, come dal collegamento della Lobby)
      if (!['wallet-play', 'wallet-pay', 'wallet-change', 'wallet-take'].includes(body.type))
        return json({ error: 'Pagamento non valido.' }, 400);
      const w = await useWallet(
        this.ctx,
        { user },
        {
          type: body.type,
          game: body.game,
          m: body.m,
          k: body.k,
          btn: body.btn,
          back: body.back,
          ...(Number.isSafeInteger(body.ref) ? { ref: body.ref } : {})
        }
      );
      if (!w) return json({ error: 'Pagamento non valido.' }, 400);
      return json(walletMessage(w, { ok: w.ok }));
    }
    if (path === '/lobby/league') {
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      const w = await useWallet(this.ctx, { user }, { type: 'wallet-league' });
      if (!w?.ok)
        return json({ error: 'Serve 1 BTN per iscriverti alla Lega Giochi.', ...walletMessage(w) }, 402);
      return json(walletMessage(w, { ok: true }));
    }
    if (path === '/lobby/join') {
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      const tables = await this.lobbyList(),
        limit = seatLimit(tables, user.player, tables.find(g => g.room === body.room) || { room: body.room });
      const joining = tables.find(g => g.room === body.room);
      if (joining && LEAGUE_GAMES.includes(joining.game || 'chess') && !(await hasLeague(this.ctx, user.id)))
        return json({ error: LEAGUE_MSG, league: true }, 402);
      if (limit)
        return json(
          {
            error:
              limit === 'long'
                ? longLimitText
                : 'Hai già un tavolo aperto di questo gioco: lo trovi nella campanella.'
          },
          409
        );
      const stub = this.env.ROOMS.get(this.env.ROOMS.idFromName(body.room));
      const response = await stub.fetch(
        new Request('https://internal/api/room/' + body.room + '/claim', {
          method: 'POST',
          headers: { 'X-Checkmate-User': JSON.stringify(user) },
          body: JSON.stringify({ name: user.name })
        })
      );
      if (response.ok) {
        const result = await response.clone().json();
        await this.ctx.storage.put('game:' + body.room, tableSummary(result.state));
        await this.lobbyBroadcast();
      }
      return response;
    }
    if (path === '/lobby/chat') {
      const user = userOf(req);
      if (!user || (await this.lobbyPayload()).users.every(u => u.id !== user.id))
        return json({ error: 'Collegati alla Lobby prima di scrivere.' }, 409);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > 500) return json({ error: 'Scrivi da 1 a 500 caratteri.' }, 400);
      // freno della chat in memoria (prima una chiave per persona nello spazio, mai cancellata)
      const chatAt = (this.chatAt ??= new Map());
      if (Date.now() - (chatAt.get(user.id) || 0) < 1500)
        return json({ error: 'Attendi un momento prima del prossimo messaggio.' }, 429);
      if (chatAt.size > 500) chatAt.clear();
      chatAt.set(user.id, Date.now());
      const messages = (await this.ctx.storage.get('chat')) || [],
        message = {
          id: id(),
          userId: user.id,
          name: user.name,
          photo: user.photo || '',
          text,
          at: Date.now()
        };
      messages.push(message);
      await this.ctx.storage.put('chat', messages.slice(-100));
      await this.ctx.storage.delete('chatlimit:' + user.id); // via la vecchia chiave
      await this.lobbyBroadcast();
      return json({ ok: true, message });
    }
    if (path === '/lobby/create') {
      const user = userOf(req);
      if (!user) return json({ error: MSG.login }, 401);
      const playerName = name(user.name);
      // freno: al massimo CREATE_LIMIT (20) tavoli o sale nuovi ogni 10 minuti per persona (le sale arcade non hanno la regola
      // "un tavolo per gioco", e ognuna aggiunge un avviso alla campanella)
      if (createTooFast(this, user.player))
        return json({ error: 'Hai aperto troppi tavoli di fila: riprova tra qualche minuto.' }, 429);
      if (
        body.game !== undefined &&
        ![
          'chess',
          'checkers',
          'connect4',
          'uno',
          'scarabeo',
          'scopa',
          'naval',
          'briscola',
          'briscola5',
          'moto-trial',
          'golf',
          'pong',
          'f1',
          'biliardo'
        ].includes(body.game)
      )
        return json({ error: MSG.noGame }, 400);
      if (LEAGUE_GAMES.includes(body.game || 'chess') && !(await hasLeague(this.ctx, user.id)))
        return json({ error: LEAGUE_MSG, league: true }, 402);
      const active = (await this.lobbyList()).filter(activeTable);
      if (!['moto-trial', 'golf', 'pong', 'f1', 'biliardo'].includes(body.game)) {
        const limit = seatLimit(active, user.player, {
          room: null,
          game: body.game || 'chess',
          mode: body.mode || 'people'
        });
        if (limit)
          return json(
            {
              error:
                limit === 'long'
                  ? longLimitText
                  : 'Hai già un tavolo aperto di questo gioco: lo trovi nella campanella.'
            },
            409
          );
      }
      createSeries(body.target);
      const occupied = new Set(active.map(g => g.number));
      let number = 1;
      while (occupied.has(number)) number++;
      if (isArcade(body.game)) {
        const room = id(),
          prefix =
            body.game === 'golf'
              ? 'golf:'
              : body.game === 'pong'
                ? 'pong:'
                : body.game === 'f1'
                  ? 'f1:'
                  : body.game === 'biliardo'
                    ? 'biliardo:'
                    : 'moto:';
        const stub = this.env.ROOMS.get(this.env.ROOMS.idFromName(prefix + room));
        // chi crea una partita di F1, biliardo o Golf è già un giocatore: il gettone lo scala il server qui (consuma
        // l'ingresso pagato al cabinato), senza gettone INSERT COIN (analisi Fable, area 12, M4). Pong lo scala quando
        // ci si siede (pong-server.js)
        const coin = { f1: 'f1-on-paper', biliardo: 'biliardo', golf: 'golf-with-your-gay-friends' }[
          body.game
        ];
        if (coin && !(await enterGame(this.ctx, user.id, coin)))
          return json({ error: INSERT_COIN, coin: true }, 402);
        const response = await stub.fetch(
          new Request('https://internal/' + body.game + '/init', {
            method: 'POST',
            headers: { 'X-Checkmate-User': JSON.stringify(user) },
            body: JSON.stringify({
              room,
              number,
              mode: body.game === 'pong' ? body.mode : undefined,
              appearance: body.game === 'golf' ? body.appearance : undefined,
              campaign: body.game === 'golf' ? body.campaign : undefined,
              collisions: body.game === 'golf' ? body.collisions === true : undefined,
              // F1 on paper!: the drawn track, laps, time of day, bots (the number of cars is in the track)
              ...(body.game === 'f1'
                ? { track: body.track, laps: body.laps, time: body.time, bots: body.bots }
                : {}),
              // Biliardo: the specialty, the points to win (5 birilli, boccette) or the reds (snooker), and the
              // players (2, or 3 / 4 in two teams). "points", not "target": that is the tournament format of other games
              ...(body.game === 'biliardo'
                ? {
                    variant: body.variant,
                    target: body.points,
                    reds: body.reds,
                    players: body.players,
                    cloth: body.cloth,
                    cush: body.cush
                  }
                : {}),
              seed: body.game === 'moto-trial' ? 1 : crypto.getRandomValues(new Uint32Array(1))[0]
            })
          })
        );
        if (!response.ok) {
          if (coin) await refundGame(this.ctx, user.id, coin); // la partita non è nata: il gettone torna
          return response;
        }
        const result = await response.json();
        await this.ctx.storage.put('game:' + room, result.summary);
        // Shared rooms open to others (not single-player Pong) appear in the chat.
        if (!(body.game === 'pong' && body.mode === 'solo'))
          await this.addNotice(tableNotice(user, body.game, number, room, result.summary));
        await this.lobbyBroadcast();
        return json(result);
      }
      const room = id(),
        stub = this.env.ROOMS.get(this.env.ROOMS.idFromName(room));
      const response = await stub.fetch(
        new Request('https://internal/init', {
          method: 'POST',
          headers: { 'X-Room': room, 'X-Checkmate-User': JSON.stringify(user) },
          body: JSON.stringify({
            name: playerName,
            number,
            playerId: user.player,
            game: body.game || 'chess',
            target: body.target,
            mode: body.mode,
            seats: body.seats
          })
        })
      );
      if (!response.ok) return response;
      const result = await response.json();
      await this.ctx.storage.put('game:' + room, tableSummary(result.state));
      await this.ctx.storage.setAlarm(Date.now() + 3600000);
      // Tables against the AI and tutorials are private: no notice for those.
      if (!['ai', 'tutorial'].includes(result.state?.mode))
        await this.addNotice(tableNotice(user, result.state?.game || body.game || 'chess', number, room));
      await this.lobbyBroadcast();
      return json(result);
    }
    if (path === '/lobby/remove') {
      await this.ctx.storage.delete('game:' + body.room);
      await this.lobbyBroadcast();
      return json({ ok: true });
    }
    if (path === '/lobby/update') {
      const old = await this.ctx.storage.get('game:' + body.room);
      if (old && body.revision > old.revision) {
        await this.ctx.storage.put('game:' + body.room, tableSummary({ ...body, number: old.number }));
        await this.lobbyBroadcast();
      }
      return json({ ok: true });
    }
    return json({ error: MSG.notFound }, 404);
  }
  async alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const entries = await this.ctx.storage.list({ prefix: 'game:' });
      for (const [key, value] of entries) {
        if (!isArcade(value.game) && activeTable(value) && value.expires <= Date.now())
          await this.ctx.storage.delete(key);
      }
      await this.lobbyBroadcast();
      const games = await this.lobbyList();
      const old = games.filter(game => concluded(game) && game.expires !== null);
      if (old.length) this.ctx.waitUntil(this.tidyLegacyResults(old));
      if (games.some(g => !g.archived))
        await this.ctx.storage.setAlarm(Date.now() + (old.length > 12 ? 30000 : 3600000));
    });
  }
}
