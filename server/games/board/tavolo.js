// La vita di un tavolo dei giochi da tavolo (una Durable Object per tavolo): stato, mosse, orologio dei turni, bot,
// abbandono, risultati alla Lobby, avvisi «tocca a te». Prima stava dentro worker.js, classe Room
// (docs/pulizia-codice.md, tappa 14.12). Room estende TableRoom: i metodi sono gli stessi, con lo stesso this.
import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import { telegramAccessTag } from '../../../auth.js';
import { chooseAction } from './table-ai.js';
import { resultsFor } from '../../lobby/leaderboard.js';
import { stagedGame, limits, activeTable, settleSeries } from './match-series.js';
import { initialConnect4, playConnect4 } from './connect4.js';
import { initialCheckers, playCheckers } from './checkers.js';
import {
  noticeRequest,
  reminderRequest,
  resultRequest,
  timeoutTable,
  turnTargets,
  turnKey,
  isLongTurn,
  LONG_IDLE,
  TURN_LIMIT
} from '../../lobby/turn-notices.js';
import {
  json,
  id,
  bad,
  name,
  noticeHub,
  internalHeaders,
  userOf,
  lobbyHub
} from '../../core/worker-shared.js';
import * as tables from './table-rules.js';
import { concluded } from './table-rules.js';
import { makeRoomFor } from '../../core/socket-limits.js';
import { MSG } from '../../../public/messages.js';

export class TableRoom extends DurableObject {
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
  summary(s) {
    return tables.tableSummary(s);
  }
  // Le richieste a un tavolo (stato, collegamento, rivincita, mosse...): Room.fetch le passa qui, già dentro
  // blockConcurrencyWhile e con gli errori raccolti da lui.
  async tableRequest(req, path, viewer) {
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
      if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: MSG.live }, 426);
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
            error: 'I giocatori al tavolo sono cambiati. Controlla l’elenco e premi di nuovo Avvia partita.'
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
      if (s.checkers) s.checkers = { ...s.checkers, legalMoves: [], reason: 'Partita chiusa', result: null };
      if (s.connect4) s.connect4 = { ...s.connect4, legalMoves: [], reason: 'Partita chiusa', result: null };
      if (s.uno) s.uno = { ...s.uno, result: 'closed', reason: 'Partita chiusa' };
    } else bad('Azione non valida.');
    settleSeries(s);
    s.revision++;
    this.keepAlive(s);
    await this.saveState(s);
    await this.broadcast(s);
    this.queueNotice(s);
    return json(this.public(s, viewer));
  }
  // La sveglia del tavolo: chiusura, scadenza, orologio dei turni, mossa del computer.
  tableAlarm() {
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
