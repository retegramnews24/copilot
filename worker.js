import { changeStool, holdsStool, STOOL_GRACE } from './club-stools.js';
import { heldDrink, heldSnack, machineOrders, machineUse } from './club-machines.js';
import { recordPinball, startPinball, removePinball } from './club-pinball.js';
import { enterGame, readWallet, serverRecord, useWallet, walletMessage } from './club-wallet.js';
import { BalillaHub } from './balilla-hub.js';
import { SimulatorLeague } from './simulator/server.js';
import { memberAccess, telegramAccessTag } from './auth.js';
import { Blackboard } from './server/blackboard/blackboard-server.js';
import { Cinema } from './server/cinema/cinema-server.js';
import { TelegramCinema, cacheTelegramMedia } from './server/cinema/cinema-telegram.js';
import { YouTubeCatalog } from './server/cinema/cinema-youtube.js';
import { readCinemaMedia } from './server/cinema/cinema-media.js';
import { chooseAction, tutorial } from './server/games/board/table-ai.js';
import { resultsFor } from './leaderboard.js';
import { stagedGame, limits, activeTable, settleSeries } from './server/games/board/match-series.js';
import { initialConnect4, playConnect4 } from './server/games/board/connect4.js';
import { GolfRoom } from './server/games/golf-server.js';
import { F1Room } from './server/games/f1-server.js';
import { BiliardoRoom } from './server/games/biliardo-server.js';
import { MotoTrialRoom } from './server/games/moto-trial-server.js';
import { PongRoom } from './server/games/pong-server.js';
import { ZonaRoom } from './server/games/zona-server.js';
import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import { initialCheckers, playCheckers } from './server/games/board/checkers.js';
import {
  TurnNotices,
  noticeRequest,
  reminderRequest,
  resultRequest,
  timeoutTable,
  turnTargets,
  turnKey,
  isLongTurn,
  LONG_IDLE,
  TURN_LIMIT
} from './turn-notices.js';
import {
  json,
  id,
  bad,
  name,
  noticeHub,
  internalHeaders,
  isInternal,
  INTERNAL_PATHS,
  failure,
  userOf,
  lobbyHub
} from './worker-shared.js';
import * as tables from './server/games/board/table-rules.js';
import { concluded } from './server/games/board/table-rules.js';
import { LobbyHub } from './lobby-hub.js';
import { handleRequest } from './api.js';
import { BackupHub, exportStorage, importStorage, encode, decode } from './backup.js';
import { makeRoomFor } from './socket-limits.js';
import { MSG } from './public/messages.js';

// Lunapark (analisi Fable, area 12, M10): le ore nella posa (partenze, tiro, pugno, chioschi, macchinine libere)
// valgono solo vicino ad adesso, da 10 minuti fa a tra un minuto; e ogni giostra ha i suoi posti: [cabine, posti]
const nearNow = v => Number.isInteger(v) && v > Date.now() - 600000 && v < Date.now() + 60000;
// Birzebugia, la gatta del club: lo stato che manda il telefono guida (public/lobby3d/gatto.js): posizione,
// direzione, azione, velocità, contatori di miagolii e annusate, fusa
const catNumber = (v, lo, hi) =>
  Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100 : 0;
const catState = c =>
  c && typeof c === 'object' && typeof c.c === 'string' && /^[a-z_]{1,20}$/.test(c.c)
    ? {
        x: catNumber(c.x, -30, 30),
        z: catNumber(c.z, -30, 30),
        y: catNumber(c.y, -1, 2),
        r: catNumber(c.r, -20, 20),
        c: c.c,
        v: catNumber(c.v, 0, 3),
        m: Number.isInteger(c.m) ? Math.max(0, c.m) % 1e9 : 0,
        a: Number.isInteger(c.a) ? Math.max(0, c.a) % 1e9 : 0,
        b: Number.isInteger(c.b) ? Math.max(0, c.b) % 1e9 : 0,
        ...(c.u === 1 || c.u === 2 ? { u: c.u } : {}),
        ...(c.p ? { p: 1 } : {})
      }
    : null;
const RIDE_LIMITS = { ruota: [16, 8], calcinculo: [1, 24], montagne: [1, 8], autoscontri: [8, 1] };

export default {
  fetch: handleRequest,
  // Weekly cron (wrangler.jsonc → triggers): backup of all game data (backup.js).
  scheduled(_event, env, ctx) {
    ctx.waitUntil(
      env.ROOMS.get(env.ROOMS.idFromName('backup-v1')).fetch('https://internal/backups/run', {
        method: 'POST'
      })
    );
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.balilla = new BalillaHub(ctx);
    this.ctx = ctx;
    this.env = env;
    this.moto = new MotoTrialRoom(ctx, env);
    this.pong = new PongRoom(ctx, env);
    this.golf = new GolfRoom(ctx, env);
    this.f1 = new F1Room(ctx, env);
    this.biliardo = new BiliardoRoom(ctx, env);
    this.cinema = new Cinema(ctx);
  }
  public(s, viewer = null) {
    return tables.publicTable(s, viewer, this.turnLimit());
  }
  newTable(room, b, token) {
    return tables.newTable(room, b, token);
  }
  resetRound(s) {
    tables.resetRound(s);
  }
  tutorialView(s) {
    return tables.tutorialView(s, this.turnLimit());
  }
  botSeat(s) {
    return tables.botSeat(s);
  }
  // Abbandono: una partita a due tra persone (scacchi, dama, Forza 4) già cominciata, chiusa o archiviata da uno dei
  // due, la vince l'altro. Prima chi stava perdendo poteva chiudere o eliminare il tavolo e la vittoria spariva.
  forfeitable(s) {
    return (
      s.phase === 'playing' &&
      s.players.length === 2 &&
      s.players.every(p => p.id?.startsWith('tg:')) &&
      !!(s.chess || s.checkers || s.connect4) &&
      (s.moves?.length || 0) >= 2
    );
  }
  forfeit(s, who) {
    if (!this.forfeitable(s) || !Number.isInteger(who) || who < 0 || who > 1) return false;
    const key = s.chess ? 'chess' : s.checkers ? 'checkers' : 'connect4';
    s[key] = {
      ...s[key],
      legalMoves: [],
      result: who === 0 ? '0-1' : '1-0',
      reason: 'Abbandono: vince ' + s.players[1 - who].name
    };
    return true;
  }
  // Il risultato va alla Lobby senza che il tavolo resti bloccato ad aspettarla. Prima il tavolo, bloccato, aspettava
  // la Lobby; la Lobby, bloccata (classifica, richiesta di posto), aspettava il tavolo: nessuno dei due rispondeva
  // all'altro per 30 secondi. I risultati si calcolano subito (lo stato può cambiare dopo); la Lobby li salva una
  // volta sola per chiave, e se un invio va perso la classifica li recupera dai tavoli finiti.
  recordSoon(s) {
    const results = resultsFor(s);
    if (!results.length) return;
    const lobby = lobbyHub(this.env);
    const send = (async () => {
      const headers = await internalHeaders(this.env);
      for (const result of results)
        await lobby.fetch(
          new Request('https://internal/lobby/result', {
            method: 'POST',
            headers,
            body: JSON.stringify(result)
          })
        );
    })().catch(() => {});
    try {
      this.ctx.waitUntil?.(send);
    } catch {}
  }
  async saveState(s) {
    if (concluded(s)) {
      s.expires = null;
      delete s.finishedAt;
    }
    await this.ctx.storage.put('state', s);
    this.recordSoon(s);
    if (s.archived || concluded(s)) await this.ctx.storage.deleteAlarm();
    else {
      const nextBot = this.botSeat(s) >= 0 ? Date.now() + 650 : Infinity;
      await this.ctx.storage.setAlarm(Math.min(nextBot, s.expires, this.clockDue(s)));
    }
  }
  hasResultViewer(s, { socket, player } = {}) {
    const seats = new Set(s.players.filter(p => !p.bot).map(p => p.id));
    return this.ctx.getWebSockets().some(ws => {
      const viewer = ws.deserializeAttachment()?.player;
      return ws !== socket && ws.readyState === 1 && viewer !== player && seats.has(viewer);
    });
  }
  async removeTable(s, reason) {
    const result = { room: s.room, number: s.number, deleted: true, reason };
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.send(JSON.stringify(result));
        ws.close(1000, 'Partita eliminata');
      } catch {}
    }
    return result;
  }
  notifyTableRemoved(room) {
    const lobby = lobbyHub(this.env);
    this.ctx.waitUntil(
      lobby.fetch(
        new Request('https://internal/lobby/remove', { method: 'POST', body: JSON.stringify({ room }) })
      )
    );
  }
  // Long-turn tables stay open 7 days after the last action, instead of a week after creation.
  keepAlive(s) {
    if (!isLongTurn(s) || !activeTable(s)) {
      delete s.clock;
      return;
    }
    s.expires = Date.now() + LONG_IDLE;
    // Turn clock: restarts whenever someone else has to act (new move, new vote); a draw offer does not reset it.
    if (s.phase !== 'playing' || !turnTargets(s).length) {
      delete s.clock;
      return;
    }
    const key = turnKey(s);
    if (s.clock?.key !== key) s.clock = { key, since: Date.now(), reminded: false };
  }
  // Time to move (TURN_LIMIT; the test-only TURN_LIMIT_MS shortens it): reminder after one limit, lost turn after two.
  turnLimit() {
    return /^\d+$/.test(this.env.TURN_LIMIT_MS || '') ? Number(this.env.TURN_LIMIT_MS) : TURN_LIMIT;
  }
  clockDue(s) {
    return s.clock ? s.clock.since + this.turnLimit() * (s.clock.reminded ? 2 : 1) : Infinity;
  }
  // Called by the alarm: sends the reminder, or applies the timeout. Returns false when the table has no clock.
  async runClock(s) {
    const c = s.clock;
    if (!c || !isLongTurn(s) || s.phase !== 'playing') return false;
    const now = Date.now(),
      limit = this.turnLimit();
    if (now >= c.since + 2 * limit) {
      const key = turnKey(s),
        told = timeoutTable(s, now);
      settleSeries(s);
      s.revision++;
      this.keepAlive(s);
      await this.saveState(s);
      await this.broadcast(s);
      await this.syncLobby(s);
      this.sendNotice(resultRequest(s, key, told));
      this.queueNotice(s);
      return true;
    }
    if (!c.reminded && now >= c.since + limit) {
      c.reminded = true;
      this.sendNotice(reminderRequest(s));
    }
    await this.saveState(s);
    return true;
  }
  sendNotice(request) {
    if (request && this.env.TURN_NOTIFY !== 'false')
      this.ctx.waitUntil(
        internalHeaders(this.env)
          .then(headers =>
            noticeHub(this.env).fetch(
              new Request('https://internal/notices/queue', {
                method: 'POST',
                headers,
                body: JSON.stringify(request)
              })
            )
          )
          .catch(() => {})
      );
  }
  // Long-turn games: tell the notice queue who must act now (it decides later whether a message is needed).
  queueNotice(s) {
    this.sendNotice(noticeRequest(s));
  }
  async syncLobby(s) {
    await lobbyHub(this.env).fetch(
      new Request('https://internal/lobby/update', {
        method: 'POST',
        body: JSON.stringify(this.summary(this.public(s)))
      })
    );
  }
  applyMove(s, who, b) {
    tables.applyMove(s, who, b);
  }
  async broadcast(s) {
    const tag = await telegramAccessTag(this.env);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const a = ws.deserializeAttachment();
        if (!tag || a?.accessTag !== tag) {
          ws.close(4001, MSG.closeReopen);
          continue;
        }
        ws.send(JSON.stringify(this.public(s, a.player)));
      } catch {}
    }
  }
  // Controllo dei collegamenti in diretta (sessione scaduta, uscito dal gruppo). Sulle richieste normali (poche) si fa
  // subito e si aspetta (guardSockets). Sui messaggi in diretta (passi, aste: tantissimi) al massimo ogni 5 secondi
  // e senza farli aspettare (guardSocketsSoon). In tutti e due i casi chiude solo chi Telegram dice davvero fuori
  // dal gruppo: se Telegram non risponde ("non so") il collegamento resta; a Telegram una domanda alla volta.
  guardSocketsSoon() {
    const now = Date.now();
    if (now - (this.guardAt || 0) < 5000) return;
    this.guardAt = now;
    this.guardSockets().catch(() => {});
  }
  async guardSockets() {
    const sockets = this.ctx.getWebSockets();
    if (!sockets.length) return;
    const tag = await telegramAccessTag(this.env);
    await Promise.all(
      sockets.map(async ws => {
        const a = ws.deserializeAttachment();
        if (a?.authDenied) return;
        const memberId =
          a?.memberId ||
          a?.user?.id ||
          (a?.player?.startsWith('tg:') ? a.player.slice(3) : null) ||
          (typeof a?.id === 'string' ? a.id.replace(/^tg:/, '') : null);
        let reason = null;
        if (!tag || a?.accessTag !== tag || !Number.isFinite(a?.expires) || a.expires <= Date.now())
          reason = MSG.expired;
        else if (!memberId || (await memberAccess({ id: memberId }, this.env)) === false)
          reason = 'Accesso al gruppo richiesto';
        if (reason) {
          try {
            ws.serializeAttachment({ ...a, authDenied: true });
            ws.close(4003, reason);
          } catch {}
        }
      })
    );
  }
  async fetch(req) {
    await this.guardSockets();
    const viewer = userOf(req)?.player || null;
    const path = new URL(req.url).pathname;
    // percorsi interni: solo con la chiave interna (vedi worker-shared.js)
    if (INTERNAL_PATHS.has(path) && !(await isInternal(req, this.env)))
      return json({ error: MSG.notFound }, 404);
    if (path.startsWith('/simulator/'))
      return (this.simulator ??= new SimulatorLeague(this.ctx, this.env)).fetch(req);
    if (path.startsWith('/notices/'))
      return (this.notices ??= new TurnNotices(this.ctx, this.env)).fetch(req);
    // Backup (backup.js): every object exports/imports its whole storage; 'backup-v1' keeps the snapshots.
    if (path === '/backup/export')
      return new Response(encode(await exportStorage(this.ctx.storage)), {
        headers: { 'Content-Type': 'application/json' }
      });
    if (path === '/backup/import' && req.method === 'POST') {
      const data = decode(await req.text());
      await this.ctx.blockConcurrencyWhile(() => importStorage(this.ctx.storage, data));
      // Restart this object so nothing cached in memory survives the restore.
      setTimeout(() => {
        try {
          this.ctx.abort('Ripristino dal backup');
        } catch {}
      }, 50);
      return json({ ok: true });
    }
    if (path.startsWith('/backups/')) return (this.backups ??= new BackupHub(this.ctx, this.env)).fetch(req);
    if (path === '/cinema/group-directory')
      return (this.telegramCinema ??= new TelegramCinema(this.ctx, this.env.BOT_TOKEN)).fetch(req);
    if (path === '/cinema/group-file')
      return req.method === 'POST'
        ? this.ctx.blockConcurrencyWhile(() => cacheTelegramMedia(req, this.ctx, this.env.BOT_TOKEN))
        : readCinemaMedia(req, this.ctx.storage);
    if (
      path === '/cinema/ws' ||
      ['arm', 'disarm', 'enqueue', 'asset', 'asset-ready'].some(action => path === '/cinema/group-' + action)
    )
      return this.cinema.fetch(req);
    if (path === '/cinema/youtube')
      return (this.youtube ??= new YouTubeCatalog(this.env.YOUTUBE_API_KEY)).fetch(req, viewer);
    if (path === '/blackboard/ws' || path === '/blackboard/create') return this.blackboard.fetch(req);
    if (path.startsWith('/pong/')) return this.pong.fetch(req);
    if (path.startsWith('/zona/')) return this.zona.fetch(req);
    if (new URL(req.url).pathname.startsWith('/golf/')) return this.golf.fetch(req);
    if (new URL(req.url).pathname.startsWith('/f1/')) return this.f1.fetch(req);
    if (new URL(req.url).pathname.startsWith('/biliardo/')) return this.biliardo.fetch(req);
    if (new URL(req.url).pathname.startsWith('/moto-trial/')) return this.moto.fetch(req);
    // amministrazione (solo da /api/admin/pinball, con ADMIN_TOKEN): toglie un punteggio falso dalla classifica
    if (path === '/pinball/remove' && req.method === 'POST') {
      const { table, id } = await req.json().catch(() => ({}));
      const removed = await this.ctx.blockConcurrencyWhile(() => removePinball(this.ctx, table, id));
      if (removed) await this.lobbyHub.lobbyBroadcast();
      return json({ removed });
    }
    if (
      Number(req.headers.get('Content-Length') || 0) >
      (path === '/lobby/number-connect-score' || path === '/lobby/create' ? 420000 : 4096)
    )
      return json({ error: MSG.tooBig }, 413);
    return this.ctx.blockConcurrencyWhile(async () => {
      try {
        const path = new URL(req.url).pathname;
        if (path.startsWith('/lobby/')) return this.lobbyHub.lobby(req, path);
        let s = await this.ctx.storage.get('state');
        if (path === '/results') return json(s ? resultsFor(s) : []);
        // Asked by the notice queue just before sending: is it still this player's turn, same turn as queued?
        if (path === '/turn-check') {
          const q = new URL(req.url).searchParams;
          return json({
            due:
              !!s &&
              !(activeTable(s) && s.expires < Date.now()) &&
              turnKey(s) === q.get('key') &&
              turnTargets(s).includes(q.get('player'))
          });
        }
        if (path === '/init') {
          if (s) return json({ error: 'Tavolo già esistente.' }, 409);
          const raw = await req.text();
          if (raw.length > 4096) bad(MSG.tooBig);
          const b = JSON.parse(raw);
          const token = id();
          s = this.newTable(req.headers.get('X-Room'), b, token);
          await this.saveState(s);
          return json({ token, player: s.players[0].id, state: this.public(s, viewer) });
        }
        if (!s) {
          if (path.endsWith('/dismiss') && req.method === 'POST') return json({ left: true });
          return json({ error: MSG.tableGone }, 404);
        }
        if (activeTable(s) && s.expires < Date.now()) return json({ error: MSG.tableGone }, 404);
        if (path === '/tidy-result' && req.method === 'POST') {
          if (concluded(s) && s.expires !== null) {
            if (!this.hasResultViewer(s)) {
              this.recordSoon(s);
              return json(await this.removeTable(s, 'dismissed'));
            }
            s.revision++;
            await this.saveState(s);
          }
          return json(this.summary(this.public(s)));
        }
        if (path.endsWith('/ws')) {
          if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
            return json({ error: MSG.live }, 426);
          // al massimo 3 collegamenti per persona; il tetto di 60 vale per chi guarda, i giocatori entrano sempre
          makeRoomFor(this.ctx, userOf(req)?.id);
          // ?look=1: il tavolo della Lobby 3D che mostra la partita (public/lobby3d/table-live.js). Vista da
          // spettatore e senza giocatore: non tiene in vita una partita finita (hasResultViewer), non entra senza posto
          const look = new URL(req.url).searchParams.get('look') === '1';
          const seen = look ? null : viewer;
          const isPlayer = !!seen && (s.players || []).some(p => p.id === seen);
          if (!isPlayer && this.ctx.getWebSockets().length >= 60)
            return json({ error: 'Tavolo pieno: troppe persone collegate.' }, 429);
          const pair = new WebSocketPair();
          this.ctx.acceptWebSocket(pair[1]);
          pair[1].serializeAttachment({
            opened: Date.now(),
            memberId: userOf(req)?.id,
            accessTag: req.headers.get('X-Access-Tag'),
            expires: Number(req.headers.get('X-Session-Expires')),
            player: seen
          });
          pair[1].send(JSON.stringify(this.public(s, seen)));
          return new Response(null, {
            status: 101,
            webSocket: pair[0],
            headers: { 'Sec-WebSocket-Protocol': 'checkmate' }
          });
        }
        if (path.endsWith('/replay') && req.method === 'GET') {
          if (stagedGame(s.game)) return json({ room: s.room, revision: s.revision, frames: [] });
          if (s.connect4) {
            let game = initialConnect4();
            const frames = [game];
            for (const entry of s.moves) {
              game = playConnect4(game, entry.column);
              frames.push(game);
            }
            return json({ room: s.room, revision: s.revision, frames });
          }
          if (s.checkers) {
            let game = initialCheckers();
            const frames = [{ board: game.board, lastMove: null }];
            for (const entry of s.moves) {
              const played = playCheckers(game, entry.path);
              game = played.game;
              frames.push({ board: game.board, lastMove: played.move });
            }
            return json({ room: s.room, revision: s.revision, frames });
          }
          if (!s.chess) return json({ frames: [] });
          const game = new Chess(),
            frames = [{ fen: game.fen(), lastMove: null }];
          for (const entry of s.moves) {
            const m = game.move(entry.san);
            frames.push({ fen: game.fen(), lastMove: { from: m.from, to: m.to } });
          }
          return json({ room: s.room, revision: s.revision, frames });
        }
        if (path.endsWith('/state') && req.method === 'GET') {
          if (concluded(s) && s.expires !== null) {
            s.revision++;
            await this.saveState(s);
            await this.broadcast(s);
          } else {
            this.recordSoon(s);
            if (this.botSeat(s) >= 0 && (await this.ctx.storage.getAlarm()) === null)
              await this.ctx.storage.setAlarm(Math.min(Date.now() + 650, s.expires));
          }
          const user = userOf(req),
            legacy = req.headers.get('X-Player-Token');
          const old = s.players.find(p => !p.id.startsWith('tg:') && legacy && p.token === legacy);
          if (user && old && !s.players.some(p => p.id === user.player)) {
            old.id = user.player;
            old.name = name(user.name);
            s.revision++;
            await this.saveState(s);
            await this.broadcast(s);
          }
          return json(this.public(s, viewer));
        }
        if (req.method !== 'POST') return json({ error: MSG.unknownAction }, 405);
        const raw = await req.text();
        if (raw.length > 4096) bad(MSG.tooBig);
        const b = JSON.parse(raw || '{}');
        if (path.endsWith('/claim')) {
          if (
            s.mode === 'ai' ||
            s.mode === 'tutorial' ||
            s.phase !== 'waiting' ||
            (stagedGame(s.game) && s.players.length >= limits(s.game).max)
          )
            return json(
              {
                error: stagedGame(s.game)
                  ? 'Tavolo pieno o partita già avviata. Puoi assistere.'
                  : 'Il secondo posto è già occupato. Puoi assistere.'
              },
              409
            );
          const user = userOf(req);
          if (s.players.some(p => p.id === user?.player))
            return json({ error: 'Sei già un giocatore di questa partita.' }, 409);
          const token = id(),
            p = { id: user?.player || id(), name: name(user?.name || b.name), token };
          s.players.push(p);
          s.phase = stagedGame(s.game) ? 'waiting' : 'playing';
          s.revision++;
          this.keepAlive(s);
          await this.saveState(s);
          await this.broadcast(s);
          this.queueNotice(s);
          return json({ token, player: p.id, state: this.public(s, viewer) });
        }
        const user = userOf(req);
        const legacy = req.headers.get('X-Player-Token');
        const who = s.players.findIndex(
          p => p.id === user?.player || (!p.id.startsWith('tg:') && legacy && p.token === legacy)
        );
        if (who < 0) return json({ error: 'Solo i giocatori possono agire.' }, 403);
        if (path.endsWith('/dismiss')) {
          if (!concluded(s) || (s.matchId || null) !== (b.matchId || null)) return json({ left: true });
          if (this.hasResultViewer(s, { player: s.players[who].id })) return json({ left: true });
          return json(await this.removeTable(s, 'dismissed'));
        }
        if (path.endsWith('/rematch')) {
          if (s.phase !== 'finished' || activeTable(s) || b.revision !== s.revision)
            return json({ error: 'La partita è cambiata o deve ancora concludersi.' }, 409);
          const token = id();
          const next = this.newTable(
            s.room,
            {
              number: s.number,
              game: s.game || 'chess',
              mode: s.mode,
              target: s.series?.target,
              seats: s.players.length,
              playerId: user.player,
              name: user.name
            },
            token
          );
          next.matchId = id();
          next.revision = s.revision + 1;
          this.recordSoon(s);
          await this.saveState(next);
          await this.broadcast(next);
          return json({ state: this.public(next, viewer), token, player: user.player });
        }
        if (path.endsWith('/archive') || path.endsWith('/delete')) {
          if (b.revision !== s.revision)
            return json({ error: 'La partita è cambiata. Aggiorna e riprova.' }, 409);
          // una partita a due già cominciata non si elimina (si perderebbe la vittoria dell'altro): si chiude
          if (path.endsWith('/delete') && this.forfeitable(s))
            return json({ error: 'Partita in corso: chiudila, vale come abbandono.' }, 409);
          if (path.endsWith('/delete')) return json(await this.removeTable(s, 'manual'));
          // archiviare una partita a due in corso vale come abbandono
          const lost = this.forfeit(
            s,
            s.players.findIndex(p => p.id === viewer)
          );
          if (s.series) {
            s.series.done = true;
            s.series.cancelled = !lost;
          }
          s.archived = true;
          s.phase = 'finished';
          s.expires = null;
          s.revision++;
          if (s.chess) s.chess = { ...s.chess, legalMoves: [], reason: s.chess.reason || 'Archiviata' };
          if (s.checkers)
            s.checkers = { ...s.checkers, legalMoves: [], reason: s.checkers.reason || 'Archiviata' };
          if (s.connect4)
            s.connect4 = { ...s.connect4, legalMoves: [], reason: s.connect4.reason || 'Archiviata' };
          await this.ctx.storage.deleteAlarm();
          await this.saveState(s);
          await this.broadcast(s);
          return json(this.public(s, viewer));
        }
        if (path.endsWith('/next-round')) {
          if (
            who !== 0 ||
            s.archived ||
            s.phase !== 'finished' ||
            !s.series ||
            s.series.done ||
            !s.series.recorded ||
            b.revision !== s.revision
          )
            return json({ error: 'La prossima manche può essere avviata dal creatore.' }, 409);
          s.series.round++;
          s.series.recorded = false;
          this.resetRound(s);
          s.revision++;
          this.keepAlive(s);
          await this.saveState(s);
          await this.broadcast(s);
          this.queueNotice(s);
          return json(this.public(s, viewer));
        }
        if (stagedGame(s.game) && path.endsWith('/start')) {
          if (who !== 0) return json({ error: 'Solo chi ha creato il tavolo può avviare la partita.' }, 403);
          if (s.phase !== 'waiting') return json({ error: 'Il tavolo non è più in attesa.' }, 409);
          if (b.revision !== s.revision)
            return json(
              {
                error:
                  'I giocatori al tavolo sono cambiati. Controlla l’elenco e premi di nuovo Avvia partita.'
              },
              409
            );
          if (s.players.length < limits(s.game).min)
            return json({ error: 'Servono almeno ' + limits(s.game).min + ' giocatori per iniziare.' }, 409);
          this.resetRound(s);
          if (s.series) s.series.wins = Array(s.players.length).fill(0);
          s.revision++;
          this.keepAlive(s);
          await this.saveState(s);
          await this.broadcast(s);
          this.queueNotice(s);
          return json(this.public(s, viewer));
        }
        if (s.phase !== 'playing' && !(s.phase === 'waiting' && path.endsWith('/finish')))
          return json({ error: MSG.notActive }, 409);
        if (b.revision !== s.revision)
          return json({ error: 'La partita è cambiata. Riprova dopo l’aggiornamento.' }, 409);
        if (
          path.endsWith('/move') &&
          !(s.uno && ['uno', 'catch-uno'].includes(b.kind)) &&
          !s.scarabeo &&
          !(s.naval?.phase === 'placement') &&
          who !== s.turn
        )
          return json({ error: MSG.notYourTurn }, 403);
        if (path.endsWith('/offer-draw')) {
          if ((!s.chess && !s.checkers) || s.phase !== 'playing')
            return json({ error: 'Patta disponibile solo durante una partita.' }, 409);
          if (s.chess && s.moves.length < 2)
            return json({ error: 'Entrambi devono aver giocato almeno una mossa.' }, 409);
          if (s.drawOffer) return json({ error: 'C’è già una proposta in attesa.' }, 409);
          if (s.lastDrawOffer?.by === who && s.lastDrawOffer?.ply === s.moves.length)
            return json({ error: 'Attendi una nuova mossa prima di proporre ancora la patta.' }, 409);
          s.drawOffer = { by: s.players[who].id, name: s.players[who].name };
          s.lastDrawOffer = { by: who, ply: s.moves.length };
        } else if (path.endsWith('/accept-draw') || path.endsWith('/reject-draw')) {
          if (!s.drawOffer || s.drawOffer.by === s.players[who].id)
            return json({ error: 'Non puoi rispondere a questa proposta.' }, 403);
          if (path.endsWith('/accept-draw')) {
            s.phase = 'finished';
            const key = s.connect4 ? 'connect4' : s.checkers ? 'checkers' : 'chess';
            s[key] = { ...s[key], legalMoves: [], reason: 'Patta concordata', result: '1/2-1/2' };
          }
          s.drawOffer = null;
        } else if (path.endsWith('/move')) {
          this.applyMove(s, who, b);
        } else if (path.endsWith('/pass')) {
          if (s.chess || s.checkers || s.connect4 || s.uno || s.scarabeo || s.scopa || s.naval || s.briscola)
            return json({ error: 'Devi effettuare una mossa.' }, 409);
          if (who !== s.turn) return json({ error: MSG.notYourTurn }, 403);
          s.moves.push({ by: s.players[who].name, at: Date.now(), number: s.moves.length + 1 });
          s.turn = 1 - s.turn;
          if (s.moves.length >= 500) s.phase = 'finished';
        } else if (path.endsWith('/finish') && this.forfeit(s, who)) {
          // partita a due in corso: chi la chiude la perde (la vittoria va all'altro, non sparisce)
          if (s.series) s.series.done = true;
          s.phase = 'finished';
        } else if (path.endsWith('/finish')) {
          if (s.series) {
            s.series.done = true;
            s.series.cancelled = true;
          }
          s.phase = 'finished';
          if (s.chess) s.chess = { ...s.chess, legalMoves: [], reason: 'Partita chiusa', result: null };
          if (s.checkers)
            s.checkers = { ...s.checkers, legalMoves: [], reason: 'Partita chiusa', result: null };
          if (s.connect4)
            s.connect4 = { ...s.connect4, legalMoves: [], reason: 'Partita chiusa', result: null };
          if (s.uno) s.uno = { ...s.uno, result: 'closed', reason: 'Partita chiusa' };
        } else bad('Azione non valida.');
        settleSeries(s);
        s.revision++;
        this.keepAlive(s);
        await this.saveState(s);
        await this.broadcast(s);
        this.queueNotice(s);
        return json(this.public(s, viewer));
      } catch (e) {
        return failure(e, 400, 'table');
      }
    });
  }

  summary(s) {
    return tables.tableSummary(s);
  }
  get lobbyHub() {
    return (this._lobbyHub ??= new LobbyHub(this.ctx, this.env));
  }
  // Zona Operativa (zona-server.js): creata solo nella sua Durable Object, al primo bisogno
  get zona() {
    return (this._zona ??= new ZonaRoom(this.ctx, this.env));
  }
  get blackboard() {
    return (this._blackboard ??= new Blackboard(this.ctx));
  }

  async webSocketMessage(ws, message) {
    // controllo del collegamento dal telefono: risposta subito, senza leggere niente
    if (message === 'ping') {
      try {
        ws.send('pong');
      } catch {}
      return;
    }
    this.guardSocketsSoon();
    if (ws.deserializeAttachment()?.authDenied) return;
    const a = ws.deserializeAttachment();
    const memberId =
      a?.memberId ||
      a?.user?.id ||
      (a?.player?.startsWith('tg:') ? a.player.slice(3) : null) ||
      (typeof a?.id === 'string' ? a.id.replace(/^tg:/, '') : null);
    // il gruppo lo controlla guardSocketsSoon (una volta al minuto): qui non si aspetta Telegram a ogni messaggio
    if (!memberId) {
      ws.close(4003, 'Accesso al gruppo richiesto');
      return;
    }
    if (!this.env.BOT_TOKEN || a?.accessTag !== (await telegramAccessTag(this.env))) {
      ws.close(4001, MSG.closeReopen);
      return;
    }
    if (a?.kind === 'blackboard') return this.blackboard.message(ws, message);
    if (a?.kind === 'cinema') return this.cinema.message(ws, message);
    if (a?.kind === 'lab') return; // Labyrinth tolto: collegamenti rimasti da prima, si chiudono da soli
    if (a?.kind === 'moto-trial') return this.moto.message(ws, message);
    if (a?.kind === 'pong') return this.pong.message(ws, message);
    if (a?.kind === 'zona') return this.zona.message(ws, message);
    if (a?.kind !== 'lobby') {
      ws.close(1008, 'Sola lettura.');
      return;
    }
    try {
      // la presenza può essere lunga fino a 2.048 caratteri (i campi della posa si controllano uno per uno), il resto
      // 512; un messaggio troppo lungo dice almeno «ti ho sentito», così non sparisci dall'elenco (analisi Fable, M5)
      if (typeof message !== 'string') return;
      if (message.length > 2048) {
        a.seen = Date.now();
        ws.serializeAttachment(a);
        return;
      }
      const b = JSON.parse(message);
      if (message.length > 512 && b?.type !== 'presence') return;
      if (b.type === 'balilla' && a.inClub && !a.closed) return this.balilla.message(ws, memberId, b);
      // Radio del bancone e volume dei tavoli valgono per tutto il club: al massimo un cambio ogni 4 secondi a testa,
      // così nessuno li tiene "occupati" cambiandoli di continuo.
      if ((b.type === 'table-volume' || b.type === 'club-radio') && a.inClub && !a.closed) {
        if (b.type === 'table-volume' && (!Number.isInteger(b.percent) || b.percent < 0 || b.percent > 100))
          return;
        if (
          b.type === 'club-radio' &&
          b.station !== null &&
          !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(b.station)
        )
          return;
        const now = Date.now();
        // troppo presto: solo a chi ha chiesto si rimanda lo stato vero, così il suo comando torna com'era
        if (now - (a.clubChangeAt || 0) < 4000)
          return ws.send(JSON.stringify(await this.lobbyHub.lobbyPayload()));
        a.clubChangeAt = now;
        ws.serializeAttachment(a);
        if (b.type === 'table-volume') await this.ctx.storage.put('tableVolume', b.percent);
        else await this.ctx.storage.put('clubRadio', b.station);
        await this.lobbyHub.lobbyBroadcast();
        return;
      }
      // Porta segreta della sala sicurezza (security-room.js): uno stato solo, sul server, come la radio (analisi Fable,
      // area 12, M8). La apre o la chiude l'admin (segreto SECURITY_ADMIN_ID) o chi è dentro la stanza (ultima posa);
      // al massimo un cambio al secondo a testa
      if (b.type === 'secret-door' && typeof b.open === 'boolean' && a.inClub && !a.closed) {
        const p = a.clubPose,
          inside =
            p && Number.isFinite(p.x) && Number.isFinite(p.z) && p.z > 6.15 && p.x > -19.05 && p.x < -10.4,
          admin =
            !!this.env.SECURITY_ADMIN_ID && String(this.env.SECURITY_ADMIN_ID).trim() === String(a.user?.id);
        const now = Date.now();
        if ((!admin && !inside) || now - (a.doorAt || 0) < 1000)
          return ws.send(JSON.stringify(await this.lobbyHub.lobbyPayload()));
        a.doorAt = now;
        ws.serializeAttachment(a);
        await this.ctx.storage.put('secretDoor', b.open);
        await this.lobbyHub.lobbyBroadcast();
        return;
      }
      // flipper della Lobby 3D: la partita si annuncia all'inizio, poi il punteggio di fine partita entra nella
      // classifica (top 10 con il nome) se è possibile per il tempo giocato
      // (l'inizio si salva per persona, non nel collegamento: vedi club-pinball.js)
      // Il telefono tiene il messaggio finché non arriva {type:'ack', ref} e lo rimanda dopo ogni riapertura
      // (public/lobby-link.js): si conferma anche quando il punteggio non entra, così non lo rimanda per sempre.
      const ack = () => Number.isInteger(b.ref) && ws.send(JSON.stringify({ type: 'ack', ref: b.ref }));
      if (b.type === 'pinball-start' && a.inClub && !a.closed) {
        const table = b.table === 'gt' ? 'gt' : 'gp';
        let paid = true;
        // il gettone lo scala il server all'inizio della partita (consuma quello messo dal telefono, analisi Fable M4)
        await this.ctx.blockConcurrencyWhile(() =>
          startPinball(
            this.ctx,
            a,
            table,
            Number.isInteger(b.ref) ? b.ref : null,
            async () => (paid = await enterGame(this.ctx, a.user?.id, 'flipper-' + table))
          )
        );
        ack();
        if (!paid) ws.send(JSON.stringify(walletMessage(await readWallet(this.ctx, a), { coin: 'flipper' })));
        return;
      }
      if (b.type === 'pinball-score' && a.inClub && !a.closed) {
        const table = b.table === 'gt' ? 'gt' : 'gp';
        // record personale battuto: il premio in gettoni nel vassoio (club-wallet.js); il primo punteggio fissa il record
        let won = 0;
        const better = await this.ctx.blockConcurrencyWhile(() =>
          recordPinball(this.ctx, a, b.score, table, async score => {
            won = await serverRecord(this.ctx, a.user?.id, 'flipper-' + table, score);
          })
        );
        ws.serializeAttachment(a);
        ack();
        if (won)
          ws.send(
            JSON.stringify(walletMessage(await readWallet(this.ctx, a), { prize: won, game: 'flipper' }))
          );
        if (better) await this.lobbyHub.lobbyBroadcast();
        return;
      }
      if (b.type === 'stool' && a.inClub && !a.closed)
        return this.ctx.blockConcurrencyWhile(async () => {
          await changeStool(this.ctx, ws, b);
          await this.lobbyHub.lobbyBroadcast(false);
        });
      // portafoglio (club-wallet.js): saldo, cambio in gettoni e pagamento del cibo, solo per te
      if (b.type === 'wallet' && a.user?.id != null) {
        const w = await readWallet(this.ctx, a);
        ws.send(JSON.stringify(walletMessage(w)));
        return;
      }
      if (
        [
          'wallet-change',
          'wallet-pay',
          'wallet-play',
          'wallet-league',
          // il record non passa da qui: solo da /api/record (analisi Fable, area 12, M1)
          'wallet-slot',
          'wallet-take'
        ].includes(b.type) &&
        a.inClub &&
        !a.closed
      ) {
        const w = await this.ctx.blockConcurrencyWhile(() => useWallet(this.ctx, a, b));
        ack();
        // slot (docs/slot.md): il giro torna con i rulli; se il jackpot è cambiato lo vedono tutti
        const slot = b.type === 'wallet-slot' && w?.ok && w.slot?.ref === b.ref ? w.slot : null;
        if (w)
          ws.send(
            JSON.stringify(
              walletMessage(w, {
                ok: w.ok,
                ...(w.full ? { full: true } : {}),
                ...(Number.isInteger(b.ref) ? { ref: b.ref } : {}),
                ...(slot ? { slot } : {})
              })
            )
          );
        if (slot && !w.again && (slot.btn || slot.jackpot !== this.lastJackpot)) {
          this.lastJackpot = slot.jackpot;
          await this.lobbyHub.lobbyBroadcast();
        }
        return;
      }
      if (b.type !== 'presence') return;
      // App nascosta (away): sgabello e posto al balilla restano tuoi per un po' (il balilla libera il posto da solo
      // se il telefono tace, club-stools.js lo sgabello). Uscire dal club invece li libera subito.
      const away = !!b.away,
        wasAway = !!a.closed;
      if (away && !wasAway) a.closedAt = Date.now();
      a.inClub = b.inClub === true && !away;
      if (!a.inClub && !away) {
        delete a.stool;
        this.balilla.leave(ws);
      }
      if (wasAway && !away) {
        // di ritorno: lo sgabello vale ancora se non è passato troppo tempo e nessun altro l'ha preso
        const now = Date.now();
        if (
          a.stool &&
          (!a.inClub ||
            now - (a.closedAt || 0) >= STOOL_GRACE ||
            this.ctx.getWebSockets().some(other => {
              if (other === ws) return false;
              const o = other.deserializeAttachment();
              return o?.stool?.id === a.stool.id && holdsStool(o, a.stool.id, now);
            }))
        )
          delete a.stool;
        try {
          ws.send(JSON.stringify({ type: 'club-back', stool: a.stool || null }));
        } catch {}
      }
      a.room = typeof b.room === 'string' && /^[a-f0-9-]{36}$/.test(b.room) ? b.room : null;
      a.seen = Date.now();
      a.closed = !!b.away;
      const pose = b.pose;
      a.clubPose =
        !a.closed && pose && typeof pose.station === 'string' && /^[a-z0-9-]{1,48}$/.test(pose.station)
          ? {
              station: pose.station,
              slot: Number.isInteger(pose.slot) && pose.slot >= 0 && pose.slot < 5 ? pose.slot : 0,
              mode: pose.mode === 4 ? 4 : 2,
              pair: pose.pair === 0 ? 0 : 1,
              shirt: /^#[0-9a-f]{6}$/i.test(pose.shirt) ? pose.shirt : '#35618a',
              shorts: /^#[0-9a-f]{6}$/i.test(pose.shorts) ? pose.shorts : '#303745',
              // personaggio a blocchi della Lobby 3D: dettagli, capelli, pelle
              accent: /^#[0-9a-f]{6}$/i.test(pose.accent) ? pose.accent : '#d62828',
              hair: /^#[0-9a-f]{6}$/i.test(pose.hair) ? pose.hair : '#4a2a17',
              skin: /^#[0-9a-f]{6}$/i.test(pose.skin) ? pose.skin : '#d79a6b',
              // in giro per il club (station 'walk') o seduti al cinema ('seat'): posizione e direzione, arrotondate
              ...((pose.station === 'walk' || pose.station === 'seat') &&
              Number.isFinite(pose.x) &&
              Number.isFinite(pose.z)
                ? {
                    x: Math.round(Math.max(-30, Math.min(30, pose.x)) * 20) / 20,
                    z: Math.round(Math.max(-30, Math.min(30, pose.z)) * 20) / 20,
                    yaw: Number.isFinite(pose.yaw) ? Math.round(pose.yaw * 20) / 20 : 0
                  }
                : {}),
              // nel Lunapark (public/lunapark/): posizione nel parco, che è più grande del club
              ...(pose.station === 'lunapark' && Number.isFinite(pose.x) && Number.isFinite(pose.z)
                ? {
                    x: Math.round(Math.max(-200, Math.min(200, pose.x)) * 20) / 20,
                    z: Math.round(Math.max(-200, Math.min(200, pose.z)) * 20) / 20,
                    yaw: Number.isFinite(pose.yaw) ? Math.round(pose.yaw * 20) / 20 : 0,
                    // come nella Lobby: abbassato, salti fatti (contatore), testa, parata, colpi dati e a chi
                    ...(pose.crouch ? { crouch: 1 } : {}),
                    ...(Number.isInteger(pose.jump) && pose.jump > 0 ? { jump: pose.jump % 1e9 } : {}),
                    ...(Number.isFinite(pose.look) && pose.look !== 0
                      ? { look: Math.round(Math.max(-0.9, Math.min(0.9, pose.look)) * 20) / 20 }
                      : {}),
                    ...(pose.guard ? { guard: 1 } : {}),
                    ...(Number.isInteger(pose.punch) && pose.punch > 0 ? { punch: pose.punch % 1e9 } : {}),
                    ...(pose.hit &&
                    typeof pose.hit.id === 'string' &&
                    /^[\w:-]{1,64}$/.test(pose.hit.id) &&
                    Number.isInteger(pose.hit.n)
                      ? { hit: { id: pose.hit.id, n: pose.hit.n % 1e9, blocked: pose.hit.blocked === true } }
                      : {}),
                    // chioschi del cibo: al banco (e quando è pronto) o il cibo in mano coi morsi rimasti
                    ...(typeof pose.banco === 'string' &&
                    /^[a-z]{1,16}$/.test(pose.banco) &&
                    nearNow(pose.pronto)
                      ? { banco: pose.banco, pronto: pose.pronto }
                      : {}),
                    ...(typeof pose.cibo === 'string' && /^[a-z]{1,16}$/.test(pose.cibo)
                      ? {
                          cibo: pose.cibo,
                          morsi:
                            Number.isInteger(pose.morsi) && pose.morsi >= 0 && pose.morsi < 20
                              ? pose.morsi
                              : 0
                        }
                      : {}),
                    // pugno forte: quando è sceso il pallone, quando è partito il colpo e la velocità del pugno
                    ...(nearNow(pose.pgs) ? { pgs: pose.pgs } : {}),
                    ...(nearNow(pose.pgc) ? { pgc: pose.pgc } : {}),
                    ...(Number.isFinite(pose.pgv) && pose.pgv > 0 && pose.pgv < 20
                      ? { pgv: Math.round(pose.pgv * 100) / 100 }
                      : {}),
                    // gusti del gelato (due cifre) e le volte che è venuto il freddo alla testa (contatore)
                    ...(typeof pose.gusto === 'string' && /^[0-9]{1,3}$/.test(pose.gusto)
                      ? { gusto: pose.gusto }
                      : {}),
                    ...(Number.isInteger(pose.brr) && pose.brr > 0 ? { brr: pose.brr % 1e9 } : {}),
                    // su una giostra: quale (ride), in che cabina (cab, -1 = pagato e in fila), dove dentro la
                    // cabina (cx, cz) e su che posto (seat, -1 = in piedi)
                    ...(typeof pose.ride === 'string' && /^[a-z]{1,16}$/.test(pose.ride)
                      ? {
                          ride: pose.ride,
                          // posti veri di ogni giostra (un numero che non c'è dava errore agli altri, M10)
                          cab:
                            Number.isInteger(pose.cab) &&
                            pose.cab >= -1 &&
                            pose.cab < (RIDE_LIMITS[pose.ride]?.[0] ?? 64)
                              ? pose.cab
                              : -1,
                          cx: Number.isFinite(pose.cx)
                            ? Math.round(Math.max(-5, Math.min(5, pose.cx)) * 50) / 50
                            : 0,
                          cz: Number.isFinite(pose.cz)
                            ? Math.round(Math.max(-5, Math.min(5, pose.cz)) * 50) / 50
                            : 0,
                          seat:
                            Number.isInteger(pose.seat) &&
                            pose.seat >= -1 &&
                            pose.seat < (RIDE_LIMITS[pose.ride]?.[1] ?? 32)
                              ? pose.seat
                              : -1,
                          // calcinculo: spinte date (contatore sp, al seggiolino spT) e la coda presa nel giro cd
                          ...(Number.isInteger(pose.sp) && pose.sp > 0 ? { sp: pose.sp % 1e9 } : {}),
                          ...(Number.isInteger(pose.spT) && pose.spT >= 0 && pose.spT < 32
                            ? { spT: pose.spT }
                            : {}),
                          ...(Number.isInteger(pose.cd) && pose.cd > 0 ? { cd: pose.cd } : {}),
                          // autoscontri: direzione e velocità della macchinina (per portarla avanti tra una posa
                          // e l'altra) e i punti del giro
                          ...(Number.isFinite(pose.cy) ? { cy: Math.round(pose.cy * 100) / 100 } : {}),
                          ...(Number.isFinite(pose.vx)
                            ? { vx: Math.round(Math.max(-8, Math.min(8, pose.vx)) * 20) / 20 }
                            : {}),
                          ...(Number.isFinite(pose.vz)
                            ? { vz: Math.round(Math.max(-8, Math.min(8, pose.vz)) * 20) / 20 }
                            : {}),
                          ...(Number.isInteger(pose.pt) && pose.pt >= 0 && pose.pt < 1e5
                            ? { pt: pose.pt }
                            : {}),
                          // autoscontri: sceso a piedi durante il giro, la macchinina che resta sua
                          ...(Number.isInteger(pose.res) &&
                          pose.res >= 0 &&
                          pose.res < (RIDE_LIMITS[pose.ride]?.[0] ?? 64)
                            ? { res: pose.res }
                            : {}),
                          // macchinine libere spinte negli urti, calcolate da chi le ha toccate per ultimo:
                          // [numero, x, z, direzione, vx, vz, giro, ora in cui le ha prese]
                          // (dentro la pista, velocità fino a 10 m/s, l'ora vicina a adesso: M10)
                          ...(Array.isArray(pose.lib) &&
                          pose.lib.length <= 8 &&
                          pose.lib.every(
                            e =>
                              Array.isArray(e) &&
                              e.length === 8 &&
                              Number.isInteger(e[0]) &&
                              e[0] >= 0 &&
                              e[0] < 8 &&
                              e.every(v => Number.isFinite(v)) &&
                              Math.abs(e[1] + 36) <= 22 &&
                              Math.abs(e[2] - 30) <= 14 &&
                              Math.abs(e[4]) <= 10 &&
                              Math.abs(e[5]) <= 10 &&
                              Math.abs(e[6]) <= 20 &&
                              nearNow(Math.round(e[7]))
                          )
                            ? { lib: pose.lib.map(e => e.map(v => Math.round(v * 100) / 100)) }
                            : {}),
                          // tiro a segno: partita (ora d'inizio), tappi sparati e mira dell'ultimo [yaw, pitch]
                          ...(nearNow(pose.tg) ? { tg: pose.tg } : {}),
                          ...(Number.isInteger(pose.ts) && pose.ts >= 0 && pose.ts < 100
                            ? { ts: pose.ts }
                            : {}),
                          ...(Array.isArray(pose.ta) &&
                          pose.ta.length === 2 &&
                          pose.ta.every(v => Number.isFinite(v) && Math.abs(v) < 2)
                            ? { ta: pose.ta.map(v => Math.round(v * 1000) / 1000) }
                            : {}),
                          // montagne russe: l'ora della partenza del treno (ms), la più vecchia vince
                          ...(nearNow(pose.dep) ? { dep: pose.dep } : {})
                        }
                      : {})
                  }
                : {}),
              // seduti: altezza del posto e dove guarda la testa
              ...(pose.station === 'seat'
                ? {
                    y: Number.isFinite(pose.y)
                      ? Math.round(Math.max(-1, Math.min(3, pose.y)) * 1000) / 1000
                      : 0,
                    look: Number.isFinite(pose.look)
                      ? Math.round(Math.max(-3.2, Math.min(3.2, pose.look)) * 20) / 20
                      : 0,
                    pitch: Number.isFinite(pose.pitch)
                      ? Math.round(Math.max(-1.6, Math.min(1.6, pose.pitch)) * 20) / 20
                      : 0
                  }
                : {}),
              // prodotto della macchinetta o del carrello in mano e la bibita nell'altra (club-machines.js)
              ...((pose.station === 'walk' || pose.station === 'seat') && heldSnack(pose.snack)
                ? { snack: heldSnack(pose.snack) }
                : {}),
              ...((pose.station === 'walk' || pose.station === 'seat') && heldDrink(pose.drink)
                ? { drink: heldDrink(pose.drink) }
                : {}),
              // la gatta del club, da chi la guida (in qualsiasi posto del club)
              // (solo da chi la guida adesso, deciso dal server: lobby-hub.js, catPick; analisi Fable G3)
              // (dopo una pausa del server la guida non si sa ancora: si tiene, così catPick la ritrova)
              ...(catState(pose.bbg) &&
              (this.lobbyHub.catGuide === undefined || String(a.user?.id) === this.lobbyHub.catGuide)
                ? { bbg: catState(pose.bbg) }
                : {}),
              // la mappa della gatta è pronta su questo telefono: può guidarla (la guida la sceglie lobby-hub.js)
              ...(pose.gm === 1 ? { gm: 1 } : {}),
              // chiamate alla gatta (contatore): chi la guida la fa venire, o no
              ...(Number.isInteger(pose.chiama) && pose.chiama > 0 ? { chiama: pose.chiama % 1e9 } : {}),
              // carezze alla gatta (contatore), in giro o seduti: chi la guida reagisce per chi l'ha accarezzata
              // (prima passava solo in giro e da seduti non succedeva niente: analisi Fable, G6)
              ...(Number.isInteger(pose.cat) && pose.cat > 0 ? { cat: pose.cat % 1e9 } : {}),
              // ordini lasciati alle macchinette (finiscono di preparare, chiunque può ritirare)
              ...((pose.station === 'walk' || pose.station === 'seat') && machineOrders(pose.orders)
                ? { orders: machineOrders(pose.orders) }
                : {}),
              // macchinetta in uso: una persona alla volta, gli altri vedono quello che fa
              ...(() => {
                const use = machineUse(
                  pose,
                  a,
                  this.ctx.getWebSockets().map(s => (s === ws ? a : s.deserializeAttachment()))
                );
                return use ? { use } : {};
              })(),
              // azioni solo visive mentre si cammina: abbassato, in parata, colpi dati e a chi (niente salute)
              ...(pose.station === 'walk'
                ? {
                    ...(Number.isFinite(pose.look) && pose.look !== 0
                      ? { look: Math.round(Math.max(-0.9, Math.min(0.9, pose.look)) * 20) / 20 }
                      : {}),
                    ...(pose.crouch ? { crouch: 1 } : {}),
                    ...(pose.guard ? { guard: 1 } : {}),
                    ...(Number.isInteger(pose.punch) && pose.punch > 0 ? { punch: pose.punch % 1e9 } : {}),
                    // salti fatti (contatore): chi guarda fa saltare il personaggio a ogni numero nuovo
                    ...(Number.isInteger(pose.jump) && pose.jump > 0 ? { jump: pose.jump % 1e9 } : {}),
                    // gettone messo nella gettoniera della Zona (contatore, c'è finché la porta è aperta per lui)
                    ...(Number.isInteger(pose.zc) && pose.zc > 0 ? { zc: pose.zc % 1e9 } : {}),
                    // pulsante della porta del Lunapark premuto (contatore, per 8 s): gli amici vedono la porta aprirsi
                    // (prima non passava: analisi Fable, area 12, M12)
                    ...(Number.isInteger(pose.lb) && pose.lb > 0 ? { lb: pose.lb % 1e9 } : {}),
                    ...(pose.hit &&
                    typeof pose.hit.id === 'string' &&
                    /^[\w:-]{1,64}$/.test(pose.hit.id) &&
                    Number.isInteger(pose.hit.n)
                      ? { hit: { id: pose.hit.id, n: pose.hit.n % 1e9, blocked: pose.hit.blocked === true } }
                      : {})
                  }
                : {})
            }
          : null;
      // l'ultimo giro di giostra visto: a fine giro tutti scendono insieme e la posa perde «ride» prima che arrivi la
      // richiesta del premio; l'arbitro conta anche chi c'era fino a poco fa (analisi Fable, area 13, R4)
      // (in memoria, non nel collegamento: la posa lunga sta già vicina al limite dei 2 kB)
      if (a.clubPose?.ride && Number.isFinite(a.clubPose.dep) && a.user?.id != null)
        this.lobbyHub.noteRide(a.user.id, a.clubPose.ride, a.clubPose.dep);
      ws.serializeAttachment(a);
      // movimenti: messaggio piccolo con le sole persone, raccolto (al massimo ogni 200 ms)
      await this.lobbyHub.presenceBroadcast();
    } catch {}
  }
  async webSocketClose(ws, code) {
    this.guardSocketsSoon();
    const attachment = ws.deserializeAttachment();
    if (attachment?.kind === 'blackboard') return this.blackboard.close(ws);
    if (attachment?.kind === 'cinema') return this.cinema.close(ws);
    if (attachment?.kind === 'moto-trial') {
      await this.moto.close(ws);
    } else if (attachment?.kind === 'zona') {
      this.zona.close(ws);
    } else if (attachment?.kind === 'pong') {
      await this.pong.close(ws);
    } else if (attachment?.kind === 'lobby') {
      this.balilla.leave(ws);
      attachment.closed = true;
      ws.serializeAttachment(attachment);
      await this.lobbyHub.lobbyBroadcast();
    } else if (attachment?.player && (code === 1000 || code === 1001)) {
      await this.ctx.blockConcurrencyWhile(async () => {
        const s = await this.ctx.storage.get('state');
        if (
          s &&
          concluded(s) &&
          s.players.some(p => p.id === attachment.player) &&
          !this.hasResultViewer(s, { socket: ws })
        ) {
          await this.removeTable(s, 'dismissed');
          this.notifyTableRemoved(s.room);
        }
      });
    }
    try {
      ws.close(code === 1006 ? 1000 : code);
    } catch {}
  }
  webSocketError(ws) {
    this.balilla.leave(ws);
    const kind = ws.deserializeAttachment()?.kind;
    if (kind === 'blackboard') return this.blackboard.close(ws);
    if (kind === 'cinema') return this.cinema.close(ws);
    if (kind === 'moto-trial') return this.moto.close(ws);
    if (kind === 'pong') return this.pong.close(ws);
    if (kind === 'zona') return this.zona.close(ws);
    ws.close(1011, 'Riconnettersi.');
  }
  async alarm() {
    this.guardSocketsSoon();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('binotto-simulator-league-v1').toString())
      return (this.simulator ??= new SimulatorLeague(this.ctx, this.env)).alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('cinema-streamer-v1').toString())
      return this.cinema.alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('turn-notices-v1').toString())
      return (this.notices ??= new TurnNotices(this.ctx, this.env)).alarm();
    if (await this.ctx.storage.get('cinema-upload')) return this.ctx.storage.deleteAll();
    // vecchie spedizioni di Labyrinth (gioco tolto): alla loro sveglia si svuota lo spazio
    if (await this.ctx.storage.get('expedition')) return this.ctx.storage.deleteAll();
    if (await this.ctx.storage.get('golf')) return this.golf.alarm();
    if (await this.ctx.storage.get('f1')) return this.f1.alarm();
    if (await this.ctx.storage.get('biliardo')) return this.biliardo.alarm();
    if (await this.ctx.storage.get('moto-trial')) return this.moto.alarm();
    if (await this.ctx.storage.get('pong')) return this.pong.alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('checkmate-lobby-v1').toString())
      return this.lobbyHub.alarm();
    return this.ctx.blockConcurrencyWhile(async () => {
      const current = await this.ctx.storage.get('state');
      if (!current || current.archived) return;
      if (concluded(current)) {
        if (!this.hasResultViewer(current)) {
          await this.removeTable(current, 'dismissed');
          this.notifyTableRemoved(current.room);
        } else await this.saveState(current);
        return;
      }
      if (current.expires <= Date.now()) {
        await this.removeTable(current, 'expired');
        this.notifyTableRemoved(current.room);
        return;
      }
      // Long-turn tables: reminder or timeout when the time to move runs out.
      if (await this.runClock(current)) return;
      const who = this.botSeat(current);
      if (who < 0) {
        await this.ctx.storage.setAlarm(current.expires);
        return;
      }
      const v = this.public(current, current.players[who].id);
      const view = v.naval || v.briscola || v[current.game] || v.chess;
      const strong = current.mode === 'ai';
      // Cards already captured were publicly played. The strategy receives no private opposing cards.
      const captured = current.scopa?.captured || current.briscola?.captured;
      let botView = view;
      if (strong && captured) botView = { ...view, seenCards: captured.flat() };
      else if (strong && current.chess) botView = { ...view, moves: current.moves };
      else if (strong && current.checkers) botView = { ...view, positions: current.positions };

      const action = chooseAction(current.game, botView, who, strong);
      if (!action) throw Error('AI: nessuna azione disponibile');
      this.applyMove(current, who, action);
      settleSeries(current);
      current.revision++;
      await this.saveState(current);
      if (concluded(current) && !this.hasResultViewer(current)) {
        await this.removeTable(current, 'dismissed');
        this.notifyTableRemoved(current.room);
        return;
      }
      await this.broadcast(current);
      await this.syncLobby(current);
    });
  }
}
