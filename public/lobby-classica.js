import { campaignInfo } from './golf/courses.js?v=9eeb7374f6';
import { pref } from './prefs.js?v=bd123656a4';
import { gameTitle, staged, gameLimits, ongoing, isLongTurn, LONG_LIMIT } from './game-info.js?v=1daa19ee97';
import { renderMyGames, myTables } from './my-games.js?v=7dc97694da';
import { makeAvatar } from './avatar.js?v=7a059821b4';

export function createClassicLobby(kit) {
  const {
    $,
    arcade,
    biliardo,
    risiko,
    cinema,
    f1,
    golf,
    loadSimSummary,
    moto,
    gt,
    rally,
    kart,
    ruggine,
    notices,
    openGameRoom,
    refreshDebug,
    seat,
    selectPage,
    tg
  } = kit;
  // Your open table that is not a long-turn game: only one of those at a time.
  function ownedGame() {
    return kit.games.find(
      g =>
        g.game !== 'golf' &&
        g.game !== 'f1' &&
        g.game !== 'biliardo' &&
        g.game !== 'risiko' &&
        g.game !== 'moto-trial' &&
        g.game !== 'binotto-gt' &&
        g.game !== 'binotto-rally' &&
        g.game !== 'sbinno-kart' &&
        g.game !== 'ruggine-89' &&
        g.game !== 'pong' &&
        !isLongTurn(g) &&
        ongoing(g) &&
        g.players.some(p => p.id === seat(g.room).player)
    );
  }
  // Can you take a seat at this table? Long-turn games: up to LONG_LIMIT at once; any other: only without another open table.
  // One open table per game (long-turn games: up to LONG_LIMIT), as on the server.
  function canSit(g) {
    return isLongTurn(g)
      ? myTables(kit.games, id => seat(id).player).filter(isLongTurn).length < LONG_LIMIT
      : !kit.games.some(
          o =>
            o.room !== g.room &&
            o.game === g.game &&
            !isLongTurn(o) &&
            ongoing(o) &&
            o.players.some(p => p.id === seat(o.room).player)
        );
  }
  // Bell: your open games (also single-player) stay pinned there, without ×, until they close.
  function pinnedGames() {
    return kit.games
      .filter(
        g => ongoing(g) && g.players.some(p => p.id === seat(g.room).player || p.id === kit.identity?.player)
      )
      .map(g => {
        const turn = g.phase === 'playing' && g.players[g.turn]?.id === seat(g.room).player;
        return {
          id: 'pin-' + g.room,
          text:
            (turn ? 'Tocca a te · ' : '') +
            gameTitle(g) +
            ' · ' +
            ([
              'golf',
              'pong',
              'moto-trial',
              'binotto-gt',
              'binotto-rally',
              'sbinno-kart',
              'ruggine-89',
              'f1',
              'biliardo',
              'risiko'
            ].includes(g.game)
              ? 'sala '
              : 'Tavolo ') +
            g.number,
          detail: ['ai', 'tutorial'].includes(g.mode) ? 'Partita singola aperta' : 'Partita aperta',
          label: turn ? 'Gioca' : 'Riprendi',
          urgent: turn,
          action: () => openGameRoom(g.room)
        };
      });
  }

  function renderProfile() {
    const node = $('profile-avatar'),
      avatar = makeAvatar(kit.identity || { name: '?' });
    node.replaceChildren(...avatar.childNodes);
    $('profile-username').textContent = kit.identity?.username
      ? '@' + kit.identity.username
      : kit.identity
        ? 'Account Telegram'
        : '';
  }
  function renderLobby() {
    $('open-blackboard').disabled = !kit.identity || arcade.blackboardOpening();
    $('create-golf').disabled = !kit.identity || golf.pending();
    $('create-moto-trial').disabled = !kit.identity || moto.opening();
    $('corsa-binotto-gt').disabled = !kit.identity || gt.opening();
    $('create-binotto-rally').disabled = !kit.identity || rally.opening();
    $('create-sbinno-kart').disabled = !kit.identity || kart.opening();
    $('corsa-ruggine-89').disabled = !kit.identity || ruggine.opening();
    ruggine.gare(); // il gioco aperto sulla scelta delle gare vede quelle nuove
    $('create-pong').disabled = !kit.identity || arcade.pongOpening();
    const own = ownedGame();
    document.querySelectorAll('[data-create-game]').forEach(button => {
      button.disabled = !kit.identity;
    });
    $('owned-table').hidden = !own;
    $('owned-table-note').textContent = own ? 'Tavolo aperto · ' + gameTitle(own) : '';
    $('resume-table').onclick = async () => {
      if (!own) return;
      await kit.openRoom(own.room, true);
      if (kit.room === own.room) selectPage('game');
    };
    // Tables against the AI (quick game or tutorial) are private: only their owner sees them in the Lobby.
    const active = kit.games
      .filter(ongoing)
      .filter(g => !['ai', 'tutorial'].includes(g.mode) || g.players.some(p => p.id === seat(g.room).player));
    $('games').replaceChildren();
    $('empty-games').hidden = active.length > 0;
    $('empty-games').textContent = 'Nessun tavolo attivo.';
    for (const game of active) {
      if (game.game === 'f1') {
        const card = document.createElement('article'),
          title = document.createElement('strong'),
          info = document.createElement('p'),
          enter = document.createElement('button');
        card.className = 'table-card';
        info.className = 'turn-note';
        title.textContent = 'F1 on paper! · sala ' + game.number;
        info.textContent =
          game.players.length +
          '/' +
          game.capacity +
          ' piloti' +
          (game.bots ? ' + ' + game.bots + ' bot' : '') +
          ' · ' +
          game.laps +
          (game.laps === 1 ? ' giro' : ' giri') +
          (game.phase === 'waiting' ? ' · In attesa' : ' · In gara');
        const mine = game.players.some(p => p.id === kit.identity?.player);
        enter.disabled = !kit.identity;
        enter.textContent = mine
          ? 'Riprendi'
          : game.phase === 'waiting' && game.players.length < game.capacity
            ? 'Entra'
            : 'Guarda';
        enter.onclick = () => f1.open(game.room);
        card.append(title, info, enter);
        $('games').append(card);
        continue;
      }
      if (game.game === 'biliardo' || game.game === 'risiko') {
        const card = document.createElement('article'),
          title = document.createElement('strong'),
          info = document.createElement('p'),
          enter = document.createElement('button');
        card.className = 'table-card';
        info.className = 'turn-note';
        title.textContent = gameTitle(game) + ' · sala ' + game.number;
        info.textContent =
          game.players.length +
          '/' +
          game.capacity +
          ' giocatori' +
          (game.bots ? ' + ' + game.bots + ' computer' : '') +
          (game.phase === 'waiting' ? ' · In attesa' : ' · In gioco');
        const mine = game.players.some(p => p.id === kit.identity?.player);
        enter.disabled = !kit.identity;
        enter.textContent = mine
          ? 'Riprendi'
          : game.phase === 'waiting' && game.players.length < game.capacity
            ? 'Entra'
            : 'Guarda';
        enter.onclick = () => (game.game === 'risiko' ? risiko : biliardo).open(game.room);
        card.append(title, info, enter);
        $('games').append(card);
        continue;
      }
      if (game.game === 'golf') {
        const card = document.createElement('article'),
          title = document.createElement('strong'),
          info = document.createElement('p'),
          enter = document.createElement('button');
        card.className = 'table-card';
        info.className = 'turn-note';
        title.textContent = 'Golf ' + game.number + ' · ' + gameTitle(game);
        info.textContent =
          game.players.length +
          '/' +
          game.capacity +
          ' giocatori' +
          (game.phase === 'playing' ? ' · Buca ' + (game.hole + 1) : ' · In attesa');
        const route = campaignInfo(game.campaign);
        if (route) info.textContent += ' · ' + route.name + ' · ' + route.difficulty;
        if (game.collisions) info.textContent += ' · Collisioni attive';
        const mine = game.players.some(p => p.id === kit.identity?.player);
        enter.disabled = !kit.identity;
        enter.textContent = mine
          ? 'Riprendi'
          : game.phase === 'waiting' && game.players.length < game.capacity
            ? 'Entra'
            : 'Guarda';
        enter.onclick = () => golf.open(game.room);
        card.append(title, info, enter);
        $('games').append(card);
        continue;
      }
      if (game.game === 'pong') {
        const card = document.createElement('article'),
          title = document.createElement('strong'),
          info = document.createElement('p'),
          enter = document.createElement('button');
        card.className = 'table-card';
        info.className = 'turn-note';
        title.textContent = 'Sala ' + game.number + ' · Pong';
        const count = game.players.length,
          mine = game.players.some(p => p.id === kit.identity?.player);
        info.textContent =
          count + '/2 connessi' + (count ? ' · ' + game.players.map(p => p.name).join(' · ') : '');
        enter.disabled = !kit.identity || (!mine && count >= 2);
        enter.textContent = mine ? 'Riprendi' : count >= 2 ? 'Al completo' : 'Entra';
        enter.onclick = () => arcade.openPong(game.room);
        card.append(title, info, enter);
        $('games').append(card);
        continue;
      }
      if (
        game.game === 'moto-trial' ||
        game.game === 'binotto-gt' ||
        game.game === 'binotto-rally' ||
        game.game === 'sbinno-kart' ||
        game.game === 'ruggine-89'
      ) {
        const card = document.createElement('article'),
          title = document.createElement('strong'),
          info = document.createElement('p'),
          enter = document.createElement('button');
        card.className = 'table-card';
        info.className = 'turn-note';
        const isGT = game.game === 'binotto-gt',
          isRally = game.game === 'binotto-rally',
          isKart = game.game === 'sbinno-kart',
          isRuggine = game.game === 'ruggine-89';
        title.textContent =
          (isGT
            ? 'Binotto GT · corsa '
            : isRally
              ? 'Binotto Rally · corsa '
              : isKart
                ? 'Sbinno Kart · gara '
                : isRuggine
                  ? 'Ruggine 89 · gara '
                  : 'Corsa ') +
          game.number +
          ' · ' +
          (game.courseName || 'Moto Trial');
        info.textContent =
          (game.online || 0) +
          ' / ' +
          (game.capacity || 8) +
          ' piloti' +
          (game.players.length ? ' · ' + game.players.map(p => p.name).join(' · ') : '');
        const mine = game.players.some(p => p.id === kit.identity?.player);
        enter.disabled = !kit.identity || (!mine && game.online >= game.capacity);
        enter.textContent = enter.disabled && kit.identity ? 'Al completo' : mine ? 'Riprendi' : 'Entra';
        enter.onclick = () =>
          (isGT ? gt : isRally ? rally : isKart ? kart : isRuggine ? ruggine : moto).open(game.room);
        card.append(title, info, enter);
        $('games').append(card);
        continue;
      }

      const card = document.createElement('article');
      card.className = 'table-card';
      const title = document.createElement('div');
      title.className = 'table-title';
      const heading = document.createElement('strong');
      heading.textContent = 'Tavolo ' + game.number + ' · ' + gameTitle(game);
      const badge = document.createElement('span');
      badge.className = 'game-badge ' + game.phase;
      badge.textContent =
        game.phase === 'waiting'
          ? staged(game)
            ? game.players.length + '/' + gameLimits(game).max + ' giocatori'
            : 'Posto libero'
          : game.phase === 'playing'
            ? 'In partita'
            : 'Tra le manche';
      title.append(heading, badge);
      const names = document.createElement('div');
      names.className = 'table-players';
      for (let i = 0; i < (staged(game) ? game.players.length : 2); i++) {
        const person = document.createElement('span');
        person.className = 'table-player' + (!game.players[i] ? ' vacant' : '');
        const dot = document.createElement('i');
        dot.className =
          'side-dot ' + (game.game === 'connect4' ? (i ? 'yellow' : 'red') : i ? 'black' : 'white');
        const label = document.createElement('span');
        label.textContent = game.players[i]?.name || 'In attesa';
        person.append(dot, label);
        names.append(person);
      }
      const note = document.createElement('p');
      note.className = 'turn-note';
      const mine = game.players.some(p => p.id === seat(game.room).player);
      note.textContent =
        game.phase === 'playing'
          ? game.players[game.turn]?.id === seat(game.room).player
            ? 'Tocca a te'
            : 'Tocca a ' + game.players[game.turn].name
          : game.phase === 'waiting'
            ? staged(game)
              ? 'Il creatore avvia la partita.'
              : ''
            : 'In attesa della prossima manche.';
      const button = document.createElement('button');
      button.className = 'table-open ' + (game.phase === 'waiting' && !mine && canSit(game) ? '' : 'alt');
      button.textContent = mine
        ? game.phase === 'finished'
          ? 'Riprendi torneo'
          : 'Riprendi'
        : game.phase === 'waiting'
          ? !canSit(game) || (staged(game) && game.players.length >= gameLimits(game).max)
            ? 'Guarda'
            : 'Gioca'
          : 'Guarda';
      button.onclick = () =>
        kit.openRoom(game.room, staged(game) && game.players.length >= gameLimits(game).max);
      if (game.series) note.textContent += ' · Torneo: ' + game.series.target + ' vittorie';
      card.append(title, names, note, button);
      $('games').append(card);
    }
    notices.setPinned(pinnedGames());
    renderMyGames(
      $('my-games'),
      kit.games,
      id => seat(id).player,
      async id => {
        await kit.openRoom(id, false);
        if (kit.room === id) selectPage('game');
      }
    );
    kit.renderArchive();
    refreshDebug();
    kit.renderSocial();
    renderNow();
    loadSimSummary();
  }
  // "Adesso": the few things worth doing right now, built from data the Lobby already has.
  function renderNow() {
    const items = [],
      me = id => seat(id).player;
    for (const game of kit.games.filter(ongoing)) {
      if (
        [
          'golf',
          'pong',
          'moto-trial',
          'binotto-gt',
          'binotto-rally',
          'sbinno-kart',
          'ruggine-89',
          'f1',
          'biliardo',
          'risiko'
        ].includes(game.game)
      )
        continue;
      const mine = game.players.some(p => p.id === me(game.room)),
        full = staged(game) && game.players.length >= gameLimits(game).max;
      if (mine && game.phase === 'playing' && game.players[game.turn]?.id === me(game.room))
        items.push({
          rank: 0,
          text: 'Tocca a te · Tavolo ' + game.number + ' · ' + gameTitle(game),
          label: 'Gioca',
          action: () => kit.openRoom(game.room, false)
        });
      else if (mine && game.phase === 'waiting')
        items.push({
          rank: 2,
          text: 'Il tuo tavolo ' + game.number + ' · ' + gameTitle(game) + ' aspetta giocatori',
          label: 'Apri',
          action: () => kit.openRoom(game.room, false)
        });
      else if (!mine && canSit(game) && game.phase === 'waiting' && !full && game.players.length)
        items.push({
          rank: 1,
          text: game.players[0].name + ' ti aspetta a ' + gameTitle(game) + ' · Tavolo ' + game.number,
          label: 'Gioca',
          action: () => kit.openRoom(game.room, false)
        });
    }
    items.push(...cinema.nowItems());
    items.push(...arcade.nowItems());
    // Binotto Simulator: what is still to do (server summary, read-only).
    const openSim = () => $('play-binotto-simulator').click();
    for (const item of kit.simSummary?.items || [])
      items.push({ rank: item.rank, text: item.text, label: 'Apri', action: openSim });
    const debrief = kit.simSummary?.debrief;
    if (debrief && pref('simulator-debrief-seen:' + kit.identity?.id, '') !== debrief.race)
      items.push({
        rank: 2,
        text: 'Binotto Simulator · resoconto della gara di ' + debrief.track + ' pronto.',
        label: 'Leggi',
        action: openSim
      });
    items.sort((a, b) => a.rank - b.rank);
    // A short vibration when a new "tocca a te" appears (Settings → Vibrazione).
    const urgent = items.filter(i => i.rank === 0).length;
    if (
      urgent > (renderNow.urgent || 0) &&
      renderNow.urgent !== undefined &&
      pref('binottoland-haptics', 'on') !== 'off'
    )
      tg?.HapticFeedback?.notificationOccurred?.('success');
    renderNow.urgent = urgent;
    $('now-panel').hidden = !kit.identity;
    if (!items.length) {
      const p = document.createElement('p');
      p.className = 'hint now-empty';
      p.textContent = 'Niente in sospeso. Apri un gioco dalla scheda Giochi o scrivi in chat.';
      $('now-items').replaceChildren(p);
      return;
    }
    $('now-items').replaceChildren(
      ...items.slice(0, 5).map(item => {
        const row = document.createElement('div');
        row.className = 'now-item' + (item.rank === 0 ? ' urgent' : '');
        const text = document.createElement('span');
        text.textContent = item.text;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = item.rank === 0 ? '' : 'alt';
        button.textContent = item.label;
        button.disabled = !kit.identity;
        button.onclick = () => item.action(button);
        row.append(text, button);
        return row;
      })
    );
  }

  return { canSit, ownedGame, renderLobby, renderNow, renderProfile };
}
