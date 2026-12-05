import { renderCatalog } from './games-catalog.js?v=93dada3a1c';
import { installSwipe } from './swipe.js?v=1e6e396f97';
import { makeAvatar } from './avatar.js?v=7a059821b4';

export function createPeopleList(kit) {
  const {
    $,
    boardState,
    chat,
    discardResult,
    lobbyLink,
    openRoom,
    ownedGame,
    renderThemePreview,
    request,
    selectPage,
    sendPresence,
    tg
  } = kit;
  function renderSpectators() {
    const output = $('spectators');
    if (!output) return;
    if (!kit.state || !kit.room || !boardState()) {
      output.hidden = true;
      return;
    }
    output.hidden = false;
    if (kit.lobbyWS?.readyState !== 1) {
      output.textContent = 'Spettatori · collegamento…';
      return;
    }
    const seated = new Set(kit.state.players.map(p => p.id)),
      seen = new Set(),
      watchers = kit.onlineUsers.filter(
        u => u.viewingRoom === kit.room && !seated.has(u.player) && !seen.has(u.id) && seen.add(u.id)
      );
    // Include the local spectator immediately, before its presence round trip.
    if (kit.identity && !document.hidden && !seated.has(kit.identity.player) && !seen.has(kit.identity.id))
      watchers.push(kit.identity);
    output.textContent = watchers.length
      ? (watchers.length === 1 ? 'Assiste' : 'Assistono') +
        ' · ' +
        watchers.map(u => u.name + (u.id === kit.identity?.id ? ' (tu)' : '')).join(', ')
      : 'Nessuno spettatore';
  }
  installSwipe({
    selectPage,
    beforeShow: page => {
      if (page === 'games') renderCatalog();
      if (page === 'settings') renderThemePreview();
    },
    haptic: () => tg?.HapticFeedback?.selectionChanged?.()
  });
  function renderSocial() {
    renderSpectators();
    const connected = kit.lobbyWS?.readyState === 1 && !document.hidden;
    const users = kit.onlineUsers.slice();
    if (connected && kit.identity && !users.some(user => user.id === kit.identity.id)) {
      const own = ownedGame();
      users.unshift({
        ...kit.identity,
        status: own ? 'In partita ' + own.number : 'In Lobby',
        game: own?.room || null
      });
    }
    $('online-count').textContent = connected
      ? users.length + ' online'
      : kit.identity
        ? 'Collegamento…'
        : 'Accedi da Telegram';
    $('online-users').replaceChildren();
    $('people-faces').replaceChildren(...users.slice(0, 6).map(makeAvatar));
    for (const user of users) {
      const row = document.createElement('div');
      row.className = 'online-user';
      row.append(makeAvatar(user));
      const copy = document.createElement('div');
      copy.className = 'online-person';
      const label = document.createElement('span');
      label.textContent = user.name + (user.id === kit.identity?.id ? ' · tu' : '');
      const status = document.createElement('small');
      status.textContent = user.status;
      copy.append(label, status);
      row.append(copy);
      if (user.game) {
        const button = document.createElement('button');
        button.className = 'alt';
        button.textContent = 'Guarda';
        button.onclick = () => openRoom(user.game, true);
        row.append(button);
      } else {
        const dot = document.createElement('i');
        dot.className = 'presence-dot';
        row.append(dot);
      }
      $('online-users').append(row);
    }
    chat.render(connected);
  }

  lobbyLink.startBeat(); // ogni 25 s, con l'app in vista: presenza e collegamento vivo (lobby-link.js)
  window.addEventListener('pagehide', event => {
    if (!event.persisted) discardResult(true);
    sendPresence(true);
    kit.lobbyWS?.close();
  });

  window.binottolandRadioMetadata = stationId =>
    request('/api/radio/now-playing?station=' + encodeURIComponent(stationId));

  return { renderSocial, renderSpectators };
}
