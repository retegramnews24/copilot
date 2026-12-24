// Avvisi dei giochi salvati dal server (un tavolo aperto, una vittoria), nella campanella della Lobby. Prima stavano
// in lobby-hub.js (docs/pulizia-codice.md, tappa 14.13), che li esporta ancora.
import { id, name } from '../core/worker-shared.js';
import { isArcade } from '../games/board/table-rules.js';
import { gameTitle } from '../../public/game-info.js';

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
  // Ruggine 89: la corsa (pista, giri, sparo, bot) e quanti piloti cerca (docs/ruggine-89.md)
  if (game === 'ruggine-89' && summary?.courseName)
    where += ' · ' + summary.courseName + ' · cerca piloti (fino a ' + (summary.capacity || 8) + ' auto)';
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
  // Risiko: la mappa e quanti giocatori cerca (i computer sono in più)
  if (game === 'risiko' && summary?.mappa)
    where +=
      ' · ' +
      summary.mappa +
      ' · cerca ' +
      (summary.capacity - 1) +
      (summary.capacity === 2 ? ' giocatore' : ' giocatori');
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
