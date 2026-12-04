// Golf online: una partita per Durable Object ("golf:<room>"), sulla base comune delle stanze a turni
// (stanza-a-turni.js). Le regole stanno nel gioco (public/golf/match.js): qui solo le azioni e la sveglia, che suona
// anche quando atterra una pallina.
import { coursesFor } from '../../public/golf/courses.js';
import {
  makeMatch,
  joinMatch,
  startMatch,
  takeShot,
  advanceMatch,
  CAPACITY
} from '../../public/golf/match.js';
import { StanzaATurni } from './stanza-a-turni.js';

export class GolfRoom extends StanzaATurni {
  constructor(ctx, env) {
    super(ctx, env, {
      key: 'golf',
      game: 'golf',
      coin: 'golf-with-your-gay-friends',
      label: 'Golf',
      closed: 'Sala chiusa.',
      closeFailed: 'Impossibile chiudere la sala. Riprova.',
      membersOnly: 'Solo i partecipanti possono chiudere la partita.',
      ownerOnly: [
        'La sala la chiude chi l’ha creata: tu puoi uscire.',
        'La gara è in corso: la chiude solo chi l’ha creata.'
      ]
    });
  }
  owner(match) {
    return match.host;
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
  // in gioco la sveglia suona alla fine del tempo della buca o quando atterra la prossima pallina
  nextAlarm(match) {
    if (match.phase === 'waiting' || match.phase === 'finished') return super.nextAlarm(match);
    const now = Date.now(),
      landings = match.players.flatMap(p => (!p.done && p.shot?.until > now ? [p.shot.until] : []));
    const deadline = match.deadline > now || !landings.length ? match.deadline : Infinity;
    return match.nextAt ?? Math.min(deadline, ...landings);
  }
  create(body, user, now) {
    const { room, number, appearance, campaign, collisions } = body;
    return makeMatch(room, number, user, now, appearance, campaign, collisions);
  }
  advance(match, now) {
    return advanceMatch(match, now);
  }
  async act(action, match, user, body, now) {
    if (action === 'join') {
      const fresh = !match.players.some(p => p.id === user.player);
      const paid = await this.payToJoin(user.player, fresh, () => joinMatch(match, user, body.appearance));
      return paid instanceof Response ? paid : true;
    }
    if (action === 'start') {
      startMatch(match, user.player, now, 2, body.campaign);
      return true;
    }
    if (action === 'shot') {
      takeShot(match, user.player, body, now);
      return 'save'; // un tiro non cambia quello che la Lobby mostra
    }
    return null;
  }
}
