import { trace } from './debug-log.js?v=16c37bf5dd';
import { gameTitle, staged, gameLimits, ongoing } from './game-info.js?v=1daa19ee97';

export function createTableView(kit) {
  const {
    $,
    api,
    arcade,
    biliardo,
    risiko,
    board,
    boardState,
    canMove,
    canSit,
    chat,
    err,
    f1,
    golf,
    moto,
    gt,
    ruggine,
    refreshDebug,
    renderBoard,
    renderLobby,
    renderTurnClock,
    renderTutorial,
    request,
    seat,
    sendPresence
  } = kit;
  function stopRoom() {
    $('start-error').textContent = '';
    kit.stopReplay();
    kit.replayFrames = [];
    kit.replayPly = null;
    kit.replayRevision = null;
    kit.replayLoading = false;
    $('manage-game').open = false;
    $('draw-dialog').hidden = true;
    $('draw-response').hidden = true;
    board.reset();
    kit.roomEpoch++;
    clearTimeout(kit.retry);
    if (kit.ws) {
      kit.ws.onclose = null;
      kit.ws.close(1000, 'Uscita dal tavolo');
      kit.ws = null;
    }
  }
  function showLobby() {
    stopRoom();
    kit.room = null;
    kit.state = null;
    kit.credentials = {};
    $('table').hidden = true;
    $('lobby').hidden = false;
    $('log').replaceChildren();
    err('');
    renderLobby();
    chat.scrollToLatest();
    sendPresence();
  }
  function discardResult(keepalive = false) {
    if (
      !kit.room ||
      !kit.state ||
      kit.state.archived ||
      ongoing(kit.state) ||
      !kit.state.players.some(p => p.id === kit.credentials.player)
    )
      return;
    request('/api/room/' + kit.room + '/dismiss', { matchId: kit.state.matchId || null }, keepalive).catch(
      e => {
        if (!keepalive) err(e.message);
      }
    );
  }
  function leaveRoom() {
    discardResult();
    showLobby();
  }
  async function openRoom(nextRoom, watchOnly = false) {
    if (kit.games.find(g => g.room === nextRoom)?.game === 'pong') return arcade.openPong(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'golf') return golf.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'f1') return f1.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'biliardo') return biliardo.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'risiko') return risiko.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'moto-trial') return moto.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'binotto-gt') return gt.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'binotto-rally') return kit.rally.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'sbinno-kart') return kit.kart.open(nextRoom);
    if (kit.games.find(g => g.room === nextRoom)?.game === 'ruggine-89') return ruggine.open(nextRoom);
    if (kit.busy) return;
    if (nextRoom !== kit.room) discardResult();
    stopRoom();
    kit.room = nextRoom;
    kit.state = null;
    kit.credentials = seat(kit.room);
    const epoch = kit.roomEpoch;
    err('');
    try {
      let s = await api('state');
      if (epoch !== kit.roomEpoch) return;
      if (
        !watchOnly &&
        s.phase === 'waiting' &&
        !s.players.some(p => p.id === kit.credentials.player) &&
        canSit(s)
      ) {
        const playerName = kit.identity.name;
        $('name').textContent = playerName;
        try {
          const j = await api('claim', { name: playerName });
          if (epoch !== kit.roomEpoch) return;
          kit.credentials = { token: j.token, player: j.player };
          s = j.state;
        } catch (e) {
          if (epoch !== kit.roomEpoch) return;
          s = await api('state');
          trace('CLAIM', e.message);
        }
      }
      if (epoch !== kit.roomEpoch) return;
      render(s);
      connect();
    } catch (e) {
      if (epoch === kit.roomEpoch) {
        showLobby();
        err(e.message);
      }
    }
  }
  function render(s) {
    if (!kit.room || s.room !== kit.room || (kit.state && s.revision < kit.state.revision)) return;
    if (!kit.state || s.revision !== kit.state.revision) {
      board.clear();
      trace('STATE', 'Partita ' + s.number + ' · ' + s.phase + ' · rev ' + s.revision);
    }
    if (kit.state && (kit.state.matchId !== s.matchId || kit.state.series?.round !== s.series?.round)) {
      kit.stopReplay();
      kit.replayFrames = [];
      kit.replayPly = null;
      kit.replayRevision = null;
      kit.replayLoading = false;
    }
    kit.state = s;
    $('lobby').hidden = true;
    $('table').hidden = false;
    const mine = s.players.findIndex(p => p.id === kit.credentials.player);
    $('room-number').textContent =
      (s.number ? 'Tavolo ' + s.number + ' · ' + gameTitle(s) : gameTitle(s)) +
      (s.mode === 'tutorial' ? ' · Tutorial' : s.mode === 'ai' ? ' · Singolo AI' : '');
    $('status').textContent =
      s.phase === 'waiting'
        ? staged(s)
          ? 'In attesa dell’avvio · ' + s.players.length + '/' + gameLimits(s).max
          : 'In attesa di un avversario'
        : s.phase === 'finished'
          ? (s.archived ? 'Archiviata' : boardState()?.reason || 'Partita conclusa') +
            (boardState()?.result && !staged(s) ? ' · ' + boardState().result : '')
          : (mine === s.turn ? 'Tocca a te' : 'Tocca a ' + s.players[s.turn].name) +
            (s.chess?.check ? ' · Scacco' : '');
    $('players').replaceChildren();
    for (let i = 0; i < (staged(s) ? s.players.length : 2); i++) {
      const el = document.createElement('div');
      el.className = 'person' + (s.phase === 'playing' && s.turn === i ? ' active' : '');
      el.textContent =
        (staged(s)
          ? ''
          : boardState()
            ? s.connect4
              ? i === 0
                ? 'Rosso · '
                : 'Giallo · '
              : i === 0
                ? 'Bianco · '
                : 'Nero · '
            : '') + (s.players[i]?.name || 'Posto libero');
      if (staged(s)) {
        const g = boardState();
        el.textContent +=
          ' · ' +
          (s.naval
            ? (g.ready[i] ? 'Flotta pronta' : 'Prepara flotta') + ' · ' + (5 - g.sunk[i]) + ' navi'
            : s.scarabeo
              ? (g.scores[i] || 0) + ' pt · ' + (g.counts[i] || 0) + ' lettere'
              : (g.counts[i] || 0) +
                ' carte' +
                (s.briscola && s.players.length === 4 ? ' · coppia ' + (i % 2 ? 'B' : 'A') : '')) +
          (s.scopa ? ' · ' + g.scores[i] + ' pt' : '');
      }
      $('players').append(el);
    }
    $('players').classList.toggle('group-players', staged(s));
    if (s.uno?.winner !== null && s.uno?.winner !== undefined && s.phase === 'finished')
      $('status').textContent = 'Vince ' + s.players[s.uno.winner].name;
    if (s.scarabeo?.winners.length === 1 && s.phase === 'finished')
      $('status').textContent =
        'Vince ' +
        s.players[s.scarabeo.winners[0]].name +
        ' · ' +
        s.scarabeo.scores[s.scarabeo.winners[0]] +
        ' punti';
    if (s.scopa?.winners.length && s.phase === 'finished')
      $('status').textContent = 'Vincono ' + s.scopa.winners.map(i => s.players[i].name).join(' + ');
    if (s.naval && s.phase === 'playing' && s.naval.phase === 'placement')
      $('status').textContent = 'Posizionate le flotte';
    if (s.naval?.winner !== null && s.naval?.winner !== undefined && s.phase === 'finished')
      $('status').textContent =
        'Vince ' + (s.players[s.naval.winner]?.name || 'giocatore ' + (s.naval.winner + 1));
    if (s.briscola && s.phase === 'playing' && s.briscola.phase !== 'play')
      $('status').textContent =
        (s.briscola.phase === 'auction' ? 'Asta · ' : 'Scelta della briscola · ') + s.players[s.turn].name;
    if (s.briscola?.winners.length && s.phase === 'finished')
      $('status').textContent = 'Vincono ' + s.briscola.winners.map(i => s.players[i].name).join(' + ');
    kit.renderSeries(s, mine);
    const start = $('start-group'),
      minPlayers = gameLimits(s).min;
    start.hidden = !staged(s) || s.phase !== 'waiting' || mine !== 0;
    start.disabled = start.hidden || kit.busy || s.players.length < minPlayers;
    start.textContent =
      s.players.length < minPlayers ? 'In attesa di almeno ' + minPlayers + ' giocatori' : 'Avvia partita';
    if (start.hidden) $('start-error').textContent = '';
    $('role').textContent = mine < 0 ? 'Stai assistendo.' : 'Sei il giocatore ' + (mine + 1) + '.';
    renderTurnClock();

    $('pass').hidden = !!boardState() || s.phase !== 'playing' || mine < 0;
    $('pass').disabled = mine !== s.turn || kit.busy;
    $('finish').hidden = s.phase === 'finished' || mine < 0;
    $('offer-draw').hidden = (!s.chess && !s.checkers) || s.phase !== 'playing' || mine < 0;
    $('offer-draw').disabled = kit.busy || !!s.drawOffer || (!!s.chess && s.moves.length < 2);
    const claims = s.chess?.claimMoves || [],
      claimable = !!s.chess?.claim || claims.length > 0;
    $('chess-draw-claim').hidden = !s.chess || !canMove() || !claimable;
    $('chess-claim-label').hidden = !!s.chess?.claim;
    const claimSelect = $('chess-claim-move'),
      choice = claimSelect.value;
    claimSelect.replaceChildren(...claims.map((move, i) => new Option(move.san, String(i))));
    if (claims[Number(choice)]) claimSelect.value = choice;

    $('draw-info').textContent = s.drawOffer
      ? s.drawOffer.by === kit.credentials.player
        ? 'Hai offerto la patta. In attesa dell’avversario.'
        : s.drawOffer.name + ' propone la patta.'
      : '';
    const responder = mine >= 0 && s.drawOffer && s.drawOffer.by !== kit.credentials.player;
    const receiving = !!responder && s.phase === 'playing';
    const newlyReceived = $('draw-response').hidden && receiving;
    $('draw-response').hidden = !receiving;
    $('received-draw-info').textContent = receiving ? s.drawOffer.name + ' ti offre la patta.' : '';
    $('accept-draw').hidden = !receiving;
    $('reject-draw').hidden = !receiving;
    if (receiving) {
      $('draw-dialog').hidden = true;
      if (newlyReceived) $('reject-draw').focus();
    } else if (document.activeElement === $('accept-draw') || document.activeElement === $('reject-draw'))
      $('back-lobby').focus();
    if (s.phase !== 'playing') $('draw-dialog').hidden = true;
    const completed = s.phase === 'finished' && !ongoing(s);
    if (completed && !s.archived) kit.games = kit.games.filter(game => game.room !== s.room);
    $('newtable').hidden = mine < 0 || !completed;
    $('keep-table').hidden = mine < 0 || !completed || !!s.archived;
    $('keep-table').disabled = kit.busy;
    const retention = $('table-retention');
    retention.hidden = !completed || s.archived || mine < 0;
    retention.textContent = retention.hidden ? '' : 'Premi Archivia partita per conservarla prima di uscire.';
    $('manage-game').hidden = mine < 0;
    $('archive-game').hidden = !!s.archived;
    $('replay-player').hidden = staged(s) || !boardState() || s.phase !== 'finished';
    if (
      !staged(s) &&
      boardState() &&
      s.phase === 'finished' &&
      kit.replayRevision !== s.revision &&
      !kit.replayLoading
    )
      kit.loadReplay();
    $('log').replaceChildren();
    for (const m of s.moves.slice(-30).reverse()) {
      const p = document.createElement('p');
      p.textContent = m.description
        ? '#' + m.number + ' · ' + m.by + ' · ' + m.description
        : Number.isInteger(m.column)
          ? '#' + m.number + ' · ' + m.by + ' · colonna ' + (m.column + 1)
          : m.san
            ? Math.ceil(m.number / 2) + (m.number % 2 ? '. ' : '… ') + m.san + ' · ' + m.by
            : '#' + m.number + ' · ' + m.by + ' ha passato il turno';
      $('log').append(p);
    }
    kit.renderSpectators();
    renderBoard();
    renderTutorial(s);
    refreshDebug();
    sendPresence();
  }
  function connect() {
    clearTimeout(kit.retry);
    if (!kit.room) return;
    if (kit.ws) {
      kit.ws.onclose = null;
      kit.ws.close(4003, 'Riconnessione');
    }
    const selected = kit.room,
      socket = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/room/' + kit.room + '/ws', [
        'checkmate',
        kit.sessionToken
      ]);
    kit.ws = socket;
    socket.onopen = () => {
      if (kit.room !== selected) return;
      $('connection').textContent = '● Collegato in diretta';
      trace('WS', 'Partita collegata');
      refreshDebug();
    };
    socket.onmessage = e => {
      if (kit.room !== selected) return;
      try {
        const s = JSON.parse(e.data);
        if (s.deleted) {
          kit.games = kit.games.filter(game => game.room !== s.room);
          showLobby();
          if (s.reason !== 'dismissed')
            err(
              s.reason === 'expired'
                ? 'Il tavolo inattivo è stato eliminato.'
                : 'La partita è stata eliminata da un partecipante.'
            );
          return;
        }
        render(s);
      } catch {
        err('Aggiornamento non valido.');
      }
    };
    socket.onclose = () => {
      if (kit.room !== selected) return;
      trace('WS', 'Partita disconnessa · nuovo tentativo tra 4 s');
      $('connection').textContent = '○ Riconnessione…';
      kit.retry = setTimeout(connect, 4000);
    };
  }
  return { connect, discardResult, leaveRoom, openRoom, render, showLobby, stopRoom };
}
