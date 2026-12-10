import { trace } from './debug-log.js?v=16c37bf5dd';
import { gameTitle, gameLimits } from './game-info.js?v=a5c9f00cef';

export function createTableCreation(kit) {
  const {
    $,
    action,
    api,
    cinema,
    connect,
    leaveRoom,
    lobbyAlive,
    render,
    renderLobby,
    selectPage,
    sendMove,
    sendPresence,
    staleTable,
    stopRoom
  } = kit;
  async function createTable(game, target, mode, seats) {
    const j = await api('create', { game, target, mode, ...(mode === 'people' ? {} : { seats }) });
    stopRoom();
    kit.room = j.state.room;
    kit.state = null;
    kit.credentials = { token: j.token, player: j.player };
    selectPage('game');
    render(j.state);
    connect();
    renderLobby();
  }
  let pendingCreation = null,
    creationFocus = null;
  function createGame(game, kind = 'people') {
    if (kit.busy) return;
    pendingCreation = { game, kind };
    creationFocus = document.activeElement;
    $('creation-title').textContent =
      gameTitle({ game }) + ' · ' + (kind === 'solo' ? 'Singolo' : 'Multiplayer');
    document.querySelector('[name="table-format"][value="1"]').checked = true;
    document.querySelector('[name="solo-mode"][value="ai"]').checked = true;
    $('creation-error').textContent = '';
    const { min, max } = gameLimits({ game }),
      select = $('creation-seats');
    select.replaceChildren();
    for (let n = min; n <= max; n++) {
      const option = document.createElement('option');
      option.value = n;
      option.textContent = n + ' posti · tu + ' + (n - 1) + ' AI';
      select.append(option);
    }
    updateCreation();
    $('creation-dialog').hidden = false;
    $(kind === 'solo' ? 'creation-opponents' : 'creation-format')
      .querySelector('input:checked')
      .focus();
  }
  function creationMode() {
    return pendingCreation?.kind === 'solo'
      ? document.querySelector('[name="solo-mode"]:checked').value
      : 'people';
  }
  function updateCreation() {
    const mode = creationMode(),
      single = mode !== 'people';
    $('creation-format').hidden = single;
    $('creation-opponents').hidden = !single;
    $('creation-seats-row').hidden = !single;
    $('solo-words-note').hidden = !(single && pendingCreation?.game === 'scarabeo');
    $('confirm-creation').textContent =
      mode === 'ai' ? 'Avvia partita' : mode === 'tutorial' ? 'Avvia tutorial' : 'Crea tavolo';
  }
  $('creation-opponents').onchange = updateCreation;
  action('confirm-creation', async () => {
    if (!pendingCreation) return;
    const mode = creationMode();
    const controls = ['creation-opponents', 'creation-format', 'creation-seats', 'cancel-creation'];
    for (const id of controls) $(id).disabled = true;
    $('creation-error').textContent = '';
    $('confirm-creation').textContent = 'Creazione…';
    try {
      const target =
        mode === 'people' ? Number(document.querySelector('[name="table-format"]:checked').value) : 1;
      await createTable(pendingCreation.game, target, mode, Number($('creation-seats').value));
      pendingCreation = null;
      $('creation-dialog').hidden = true;
    } catch (e) {
      $('creation-error').textContent = e.message;
      trace('ERROR', e.message);
    } finally {
      for (const id of controls) $(id).disabled = false;
      updateCreation();
    }
  });
  $('cancel-creation').onclick = () => {
    if (kit.busy) return;
    pendingCreation = null;
    $('creation-dialog').hidden = true;
    creationFocus?.focus();
  };
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('creation-dialog').hidden) $('cancel-creation').click();
  });
  document.querySelectorAll('[data-create-game]').forEach(button => {
    button.onclick = () => createGame(button.dataset.createGame, button.dataset.creationKind);
  });
  action('start-group', async () => {
    const selected = kit.room;
    $('start-error').textContent = '';
    try {
      render(await api('start', { revision: kit.state.revision }));
    } catch (e) {
      if (kit.room !== selected) return;
      try {
        render(await api('state'));
      } catch (e2) {
        staleTable(e2);
      }
      if (kit.room === selected && kit.state?.phase === 'waiting') $('start-error').textContent = e.message;
    }
  });
  action('next-round', async () => render(await api('next-round', { revision: kit.state.revision })));
  function renderSeries(s, mine) {
    const q = s.series,
      root = $('series-status');
    root.hidden = !q;
    $('next-round').hidden = !q || q.done || s.phase !== 'finished' || mine !== 0;
    if (!q) return;
    root.textContent =
      (q.cancelled
        ? 'Torneo interrotto'
        : q.done
          ? 'Torneo vinto da ' + (q.winners || [q.winner]).map(i => s.players[i].name).join(' + ')
          : 'Torneo · prima persona a ' + q.target + ' vittorie · manche ' + q.round) +
      ' · ' +
      s.players.map((p, i) => p.name + ' ' + (q.wins[i] || 0)).join(' / ');
  }
  $('uno-draw').onclick = () => sendMove({ kind: 'draw', revision: kit.state.revision });
  $('uno-pass').onclick = () => sendMove({ kind: 'pass', revision: kit.state.revision });
  for (const [id, kind] of Object.entries({
    'uno-accept-four': 'accept-four',
    'uno-challenge-four': 'challenge-four',
    'uno-declare': 'uno',
    'uno-catch': 'catch-uno'
  })) {
    $(id).onclick = () => sendMove({ kind, revision: kit.state.revision });
  }
  $('uno-opening-color').onclick = () =>
    sendMove({ kind: 'color', color: $('uno-color').value, revision: kit.state.revision });

  action('pass', async () => render(await api('pass', { revision: kit.state.revision })));
  action('finish', async () => {
    if (confirm('Concludere la partita per tutti?'))
      render(await api('finish', { revision: kit.state.revision }));
  });
  $('back-lobby').onclick = () => {
    if (!kit.busy) leaveRoom();
  };
  action('newtable', async () => {
    if (!kit.state || $('newtable').hidden) return;
    if (
      !confirm('Eliminare definitivamente questa partita e iniziarne una nuova con le stesse impostazioni?')
    )
      return;
    const selected = kit.room;
    const j = await api('rematch', { revision: kit.state.revision });
    if (kit.room !== selected) return;
    kit.credentials = { token: j.token, player: j.player };
    render(j.state);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      kit.stopReplay();
      sendPresence(true);
    }
    if (!document.hidden) {
      cinema.connect();
      lobbyAlive();
      if (kit.room && (!kit.ws || kit.ws.readyState > 1)) connect();
    }
  });
  // createGame: la usa anche tests/ui-scopa.test.mjs (window.__qa)
  return { createGame, renderSeries };
}
