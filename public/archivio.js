import { trace } from './debug-log.js?v=16c37bf5dd';
import { gameTitle, staged } from './game-info.js?v=73bc3b30d6';

export function createArchive(kit) {
  const {
    $,
    APP_NAME,
    action,
    api,
    board,
    err,
    openRoom,
    render,
    renderBoard,
    renderLobby,
    request,
    selectPage,
    sendMove,
    showLobby
  } = kit;
  function renderArchive() {
    $('archive-games').replaceChildren();
    const archived = kit.games.filter(g => g.archived);
    $('archive-empty').hidden = archived.length > 0;
    for (const game of archived) {
      const article = document.createElement('article');
      article.className = 'archive-row';
      const heading = document.createElement('strong');
      heading.textContent = 'Partita ' + game.number + ' · ' + gameTitle(game);
      const names = document.createElement('p');
      names.textContent = game.arenaResult
        ? game.arenaResult.winner
          ? 'Vincitore: ' + game.arenaResult.winner.name
          : 'Nessun superstite'
        : game.players.map(p => p.name).join(' · ');
      const button = document.createElement('button');
      button.className = 'alt';
      button.textContent = staged(game) ? 'Apri storico pubblico' : 'Apri e rivedi le mosse';
      button.onclick = async () => {
        await openRoom(game.room);
        if (kit.room === game.room) selectPage('game');
      };
      article.append(heading, names, button);
      $('archive-games').append(article);
    }
  }
  function stopReplay() {
    clearTimeout(kit.replayTimer);
    kit.replayTimer = null;
    if ($('replay-play')) {
      $('replay-play').textContent = '▶';
      $('replay-play').setAttribute('aria-label', 'Riproduci mosse');
    }
  }
  async function loadReplay() {
    kit.replayLoading = true;
    const selected = kit.room,
      epoch = kit.roomEpoch,
      revision = kit.state.revision;
    try {
      const data = await api('replay');
      if (selected !== kit.room || epoch !== kit.roomEpoch || kit.state?.revision !== revision) return;
      kit.replayFrames = data.frames;
      kit.replayRevision = revision;
      kit.replayPly = kit.replayFrames.length ? (kit.state.archived ? 0 : kit.replayFrames.length - 1) : null;
      trace('REPLAY', kit.replayFrames.length + ' posizioni caricate');
      renderBoard();
    } catch (e) {
      if (selected === kit.room && epoch === kit.roomEpoch) err(e.message);
    } finally {
      if (selected === kit.room && epoch === kit.roomEpoch) kit.replayLoading = false;
    }
  }
  function updateReplayControls() {
    const last = Math.max(0, kit.replayFrames.length - 1),
      ply = kit.replayPly ?? 0;
    $('replay-slider').max = String(last);
    $('replay-slider').value = String(ply);
    $('replay-position').textContent = ply + ' / ' + last;
    for (const id of ['replay-first', 'replay-prev']) $(id).disabled = !kit.replayFrames.length || ply === 0;
    for (const id of ['replay-last', 'replay-next'])
      $(id).disabled = !kit.replayFrames.length || ply === last;
    $('replay-play').disabled = last === 0;
    $('replay-slider').disabled = last === 0;
  }
  function seekReplay(ply, manual = true) {
    if (!kit.replayFrames.length) return;
    if (manual) stopReplay();
    kit.replayPly = Math.max(0, Math.min(kit.replayFrames.length - 1, Number(ply)));
    board.clearPath();
    renderBoard();
  }
  function replayStep() {
    if (kit.replayPly >= kit.replayFrames.length - 1) {
      stopReplay();
      return;
    }
    seekReplay(kit.replayPly + 1, false);
    kit.replayTimer = setTimeout(replayStep, 850);
  }
  $('replay-first').onclick = () => seekReplay(0);
  $('replay-prev').onclick = () => seekReplay((kit.replayPly ?? 0) - 1);
  $('replay-next').onclick = () => seekReplay((kit.replayPly ?? 0) + 1);
  $('replay-last').onclick = () => seekReplay(kit.replayFrames.length - 1);
  $('replay-slider').oninput = event => seekReplay(event.target.value);
  $('replay-play').onclick = () => {
    if (kit.replayTimer) {
      stopReplay();
      return;
    }
    if (!kit.replayFrames.length) return;
    if (kit.replayPly === kit.replayFrames.length - 1) seekReplay(0);
    $('replay-play').textContent = 'Ⅱ';
    $('replay-play').setAttribute('aria-label', 'Pausa');
    kit.replayTimer = setTimeout(replayStep, 850);
  };
  async function archiveTable() {
    if (
      kit.state.phase !== 'finished' &&
      !confirm('Archiviare questa partita? Verrà conclusa e spostata in Debug.')
    )
      return;
    stopReplay();
    render(await api('archive', { revision: kit.state.revision }));
    const result = await request('/api/lobby');
    kit.games = result.games;
    renderLobby();
    trace('ARCHIVE', 'Partita archiviata');
  }
  action('archive-game', archiveTable);
  action('keep-table', archiveTable);
  action('delete-game', async () => {
    if (!confirm('Eliminare definitivamente questa partita e tutte le sue mosse per tutti?')) return;
    await api('delete', { revision: kit.state.revision });
    showLobby();
    const result = await request('/api/lobby');
    kit.games = result.games;
    renderLobby();
    trace('DELETE', 'Partita eliminata');
  });

  $('chess-claim-draw').onclick = () => {
    const move = kit.state.chess.claim
      ? undefined
      : kit.state.chess.claimMoves[Number($('chess-claim-move').value)];
    sendMove({ kind: 'claim-draw', move, revision: kit.state.revision });
  };
  $('offer-draw').onclick = () => {
    $('draw-dialog').hidden = false;
    $('confirm-draw').focus();
  };
  $('cancel-draw').onclick = () => {
    $('draw-dialog').hidden = true;
    $('offer-draw').focus();
  };
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('draw-dialog').hidden) {
      $('draw-dialog').hidden = true;
      $('offer-draw').focus();
    }
  });
  action('confirm-draw', async () => {
    const revision = kit.state.revision;
    render(await api('offer-draw', { revision }));
    $('draw-dialog').hidden = true;
  });
  action('accept-draw', async () => render(await api('accept-draw', { revision: kit.state.revision })));
  action('reject-draw', async () => render(await api('reject-draw', { revision: kit.state.revision })));

  window.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const modal = !$('draw-response').hidden
      ? $('draw-response')
      : !$('draw-dialog').hidden
        ? $('draw-dialog')
        : null;
    if (!modal) return;
    const buttons = [...modal.querySelectorAll('button')].filter(
      button => !button.hidden && !button.disabled
    );
    if (!buttons.length) {
      event.preventDefault();
      return;
    }
    const first = buttons[0],
      last = buttons[buttons.length - 1],
      active = document.activeElement;
    if (event.shiftKey && (active === first || !modal.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !modal.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  trace('BOOT', APP_NAME + ' · registro sessione attivo');

  return { loadReplay, renderArchive, stopReplay, updateReplayControls };
}
