import { coursesFor } from '../../public/golf/courses.js';
import {
  makeMatch,
  joinMatch,
  startMatch,
  takeShot,
  advanceMatch,
  CAPACITY
} from '../../public/golf/match.js';
import { internalHeaders, failure, userOf, lobbyHub, json, chargeGame } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { INSERT_COIN } from '../../public/coin-games.js';
const WAIT = 900000,
  KEEP = 300000;

export class GolfRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
  summary(match) {
    const { room, number, game, phase, created, revision } = match;
    return {
      room,
      number,
      game,
      phase,
      created,
      revision,
      capacity: CAPACITY,
      hole: match.hole,
      campaign: match.campaign,
      collisions: match.collisions === true,
      holes: coursesFor(match.courseVersion, match.campaign).length,
      players: match.players.map(({ id, name }) => ({ id, name })),
      expires: null
    };
  }
  // con la chiave interna: la Lobby accetta i risultati solo da un altro oggetto del server (worker-shared.js)
  async lobby(path, body) {
    return lobbyHub(this.env).fetch('https://internal/lobby/' + path, {
      method: 'POST',
      headers: await internalHeaders(this.env),
      body: JSON.stringify(body)
    });
  }
  async save(match) {
    await this.ctx.storage.put('golf', match);
    const now = Date.now(),
      landings = match.players.flatMap(p => (!p.done && p.shot?.until > now ? [p.shot.until] : []));
    const deadline = match.deadline > now || !landings.length ? match.deadline : Infinity;
    const next =
      match.phase === 'waiting'
        ? match.created + WAIT
        : match.phase === 'finished'
          ? match.finished + KEEP
          : (match.nextAt ?? Math.min(deadline, ...landings));
    await this.ctx.storage.setAlarm(next);
  }
  async update(match) {
    if (match.phase === 'finished') {
      const saved = await this.lobby('result', {
        key: match.room + ':golf',
        game: 'golf',
        mode: 'people',
        winners: match.winners
      });
      if (!saved.ok) console.error('Golf: risultato non registrato dalla Lobby', match.room, saved.status);
    }
    await this.lobby('update', this.summary(match));
  }
  async remove(match) {
    const removed = await this.lobby('remove', { room: match.room });
    if (!removed.ok) throw Error('Impossibile chiudere la sala. Riprova.');
    await this.ctx.storage.delete('golf');
    await this.ctx.storage.deleteAlarm();
  }
  fetch(req) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      const now = Date.now(),
        url = new URL(req.url),
        action = url.pathname.split('/').at(-1);
      let match = await this.ctx.storage.get('golf');
      try {
        if (action === 'init' && !match && req.method === 'POST') {
          const { room, number, appearance, campaign, collisions } = await req.json();
          match = makeMatch(room, number, user, now, appearance, campaign, collisions);
          await this.save(match);
          return json({ state: match, summary: this.summary(match), now });
        }
        if (!match) return json({ error: 'Sala chiusa.' }, 404);
        if (advanceMatch(match, now)) {
          await this.save(match);
          await this.update(match);
        }
        if (action === 'state' && req.method === 'GET')
          return json(
            url.searchParams.get('after') === String(match.revision) ? { now } : { state: match, now }
          );
        if (req.method !== 'POST') return json({ error: MSG.unknownAction }, 405);
        const raw = await req.text();
        if (raw.length > 512) return json({ error: MSG.tooBig }, 413);
        if (action === 'close') {
          if (!match.players.some(p => p.id === user.player))
            return json({ error: 'Solo i partecipanti possono chiudere la partita.' }, 403);
          await this.remove(match);
          return json({ ok: true });
        }
        if (action === 'join') {
          // il gettone lo scala il server quando entri nella partita (analisi Fable, area 12, M4)
          const fresh = !match.players.some(p => p.id === user.player);
          if (fresh && !(await chargeGame(this.env, user.player, 'golf-with-your-gay-friends')))
            return json({ error: INSERT_COIN, coin: true }, 402);
          try {
            joinMatch(match, user, raw ? JSON.parse(raw)?.appearance : null);
          } catch (error) {
            if (fresh) await chargeGame(this.env, user.player, 'golf-with-your-gay-friends', true);
            throw error;
          }
        } else if (action === 'start')
          startMatch(match, user.player, now, 2, raw ? JSON.parse(raw)?.campaign : undefined);
        else if (action === 'shot') takeShot(match, user.player, JSON.parse(raw), now);
        else return json({ error: MSG.unknownAction }, 404);
        await this.save(match);
        if (action !== 'shot') await this.update(match);
        return json({ state: match, now });
      } catch (error) {
        return failure(error, 409, 'golf');
      }
    });
  }
  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const match = await this.ctx.storage.get('golf');
      if (!match) return;
      const now = Date.now();
      if (
        (match.phase === 'waiting' && now >= match.created + WAIT) ||
        (match.phase === 'finished' && now >= match.finished + KEEP)
      ) {
        await this.remove(match);
        return;
      }
      if (advanceMatch(match, now)) {
        await this.save(match);
        await this.update(match);
      } else await this.save(match);
    });
  }
}
