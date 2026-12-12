// Golf seen from the app: the setup dialog (course set, collisions), solo games and online rooms in their iframe.
// Online rooms are kept in sync by polling; actions from the iframe go to the server from here.
// games(): the lobby list; roomClosed(id): the app drops a closed room from the Lobby.
// Riquadro, Telegram e giro di aggiornamento stanno nella base comune (gioco-link.js).
import { createGameFrame, createPoller } from './gioco-link.js?v=bf8e9a46a9';
import { CAMPAIGNS, DEFAULT_CAMPAIGN } from './golf/courses.js?v=9eeb7374f6';
import { golfColors } from './appearance.js?v=44261e149e';
import { read, save } from './prefs.js?v=bd123656a4';
import { pageUrl } from './page-version.js?v=bb96854e22';
const $ = id => document.getElementById(id);

export function createGolfLink({
  tg,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  games,
  roomClosed
}) {
  let golfRoom = null,
    golfSnapshot = null,
    golfPending = false;
  const view = createGameFrame({
    tg,
    prefix: 'golf',
    overlay: $('golf-overlay'),
    frame: $('golf-frame'),
    enterFullscreen,
    safeInsets,
    on: {
      ready() {
        view.insets();
        golfPost('appearance', { colors: golfColors() });
        publishGolf();
      },
      exit: () => closeGolf(),
      action: data => golfAction(data)
    }
  });
  const golfPost = view.post;
  const golfSync = createPoller({
    request,
    every: 850,
    post: golfPost,
    url: selected => '/api/golf/' + selected + '/state?after=' + golfSnapshot.state.revision,
    apply(selected, result) {
      if (golfSnapshot && result.state && result.state.revision >= golfSnapshot.state.revision) {
        golfSnapshot = result;
        publishGolf();
      }
    },
    gone: selected => returnFromClosedGolf(selected)
  });
  function publishGolf(ack = false) {
    if (golfSnapshot) golfPost('state', { ...golfSnapshot, player: me().player, ack });
  }
  const golfCampaign = $('golf-campaign');
  golfCampaign.replaceChildren(
    ...CAMPAIGNS.map(set => new Option(set.difficulty + ' · ' + set.name, set.id))
  );
  const lastGolfCampaign = read('binotto-golf-campaign', DEFAULT_CAMPAIGN);
  golfCampaign.value = CAMPAIGNS.some(set => set.id === lastGolfCampaign)
    ? lastGolfCampaign
    : DEFAULT_CAMPAIGN;
  golfCampaign.onchange = () => {
    try {
      save('binotto-golf-campaign', golfCampaign.value);
    } catch (error) {
      onError(error.message);
    }
  };

  const showGolf = online =>
    view.show(pageUrl('/golf/index.html', online ? { online: 1 } : { campaign: golfCampaign.value }));
  async function openGolf(selected) {
    const identity = me();
    if (!identity || golfPending || view.visible()) return;
    golfPending = true;
    $('create-golf').disabled = true;
    try {
      const appearance = golfColors();
      if (!selected) {
        golfSnapshot = await request('/api/create', {
          game: 'golf',
          appearance,
          campaign: golfCampaign.value,
          collisions: $('golf-collisions').checked
        });
      } else {
        const path = '/api/golf/' + selected,
          game = games().find(g => g.room === selected);
        const watching =
          game &&
          !game.players.some(p => p.id === identity.player) &&
          (game.phase !== 'waiting' || game.players.length >= game.capacity);
        try {
          golfSnapshot = watching
            ? await request(path + '/state')
            : await request(path + '/join', { appearance });
        } catch (error) {
          if (error.status !== 409 || watching) throw error;
          const result = await request(path + '/state'),
            match = result.state;
          if (match.phase === 'waiting' && match.players.length < 8) throw error;
          golfSnapshot = result;
        }
      }
      golfRoom = golfSnapshot.state.room;
      $('golf-setup').hidden = true;
      showGolf(true);
      sendPresence();
      golfSync.start(golfRoom);
    } catch (error) {
      if (!selected && !$('golf-setup').hidden) $('golf-setup-error').textContent = error.message;
      else onError(error.message);
    } finally {
      golfPending = false;
      $('create-golf').disabled = !me();
    }
  }
  function closeGolf() {
    if (!view.visible()) return;
    golfSync.stop();
    const online = !!golfRoom;
    golfRoom = null;
    golfSnapshot = null;
    view.hide();
    sendPresence();
    $(online ? 'create-golf' : 'play-golf').focus();
  }
  function returnFromClosedGolf(selected) {
    closeGolf();
    roomClosed(selected);
  }
  const golfSetup = $('golf-setup'),
    golfConfirm = $('golf-setup-confirm'),
    golfCancel = $('golf-setup-cancel');
  let golfSetupOnline = false;
  function setupGolf(online) {
    if (golfPending || view.visible() || (online && !me())) return;
    golfSetupOnline = online;
    $('golf-collision-choice').hidden = !online;
    $('golf-collisions').checked = false;
    $('golf-setup-error').textContent = '';
    golfConfirm.textContent = online ? 'Crea sala' : 'Gioca';
    golfSetup.hidden = false;
    golfCampaign.focus();
  }
  $('play-golf').onclick = () => setupGolf(false);
  $('create-golf').onclick = () => setupGolf(true);
  golfCancel.onclick = () => {
    if (golfPending) return;
    golfSetup.hidden = true;
    $(golfSetupOnline ? 'create-golf' : 'play-golf').focus();
  };
  golfConfirm.onclick = async () => {
    if (golfSetup.hidden || golfPending) return;
    $('golf-setup-error').textContent = '';
    if (!golfSetupOnline) {
      golfSetup.hidden = true;
      showGolf(false);
      return;
    }
    golfConfirm.disabled = golfCancel.disabled = true;
    try {
      await openGolf();
    } finally {
      golfConfirm.disabled = golfCancel.disabled = false;
    }
  };
  // The setup dialog keeps keyboard focus inside it; Escape cancels.
  window.addEventListener('keydown', event => {
    if (golfSetup.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      golfCancel.click();
    }
    if (event.key !== 'Tab') return;
    const items = [
      golfCampaign,
      ...(golfSetupOnline ? [$('golf-collisions')] : []),
      golfConfirm,
      golfCancel
    ].filter(item => !item.disabled);
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0]).focus();
    }
  });
  async function golfAction(data) {
    const selected = golfRoom;
    if (!selected || !['start', 'shot', 'close'].includes(data.kind)) return;
    const payload = data.kind === 'close' ? {} : data.payload;
    try {
      const result = await request('/api/golf/' + selected + '/' + data.kind, payload);
      if (golfRoom === selected) {
        if (data.kind === 'close') {
          returnFromClosedGolf(selected);
          return;
        }
        if (result.state.revision >= golfSnapshot.state.revision) golfSnapshot = result;
        publishGolf(true);
      }
    } catch (error) {
      if (golfRoom === selected) {
        if (error.status === 404) returnFromClosedGolf(selected);
        else golfPost('error', { message: error.message });
      }
    }
  }
  return {
    open: openGolf,
    close: closeGolf,
    visible: view.visible,
    room: () => golfRoom,
    pending: () => golfPending,
    insets: view.insets
  };
}
