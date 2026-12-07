// Moto Trial seen from the app: solo or online races in their iframe. The race WebSocket (authenticated) stays
// here, never in the iframe; the iframe receives state, poses and safe-area insets by postMessage.
// Riquadro e Telegram stanno nella base comune (gioco-link.js); qui il collegamento della corsa.
import { createGameFrame } from './gioco-link.js?v=bf8e9a46a9';
import { REOPEN } from './messages.js?v=3be0dc6ab5';
import { pageUrl } from './page-version.js?v=bb96854e22';
const $ = id => document.getElementById(id);

export function createMotoLink({
  tg,
  token,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets
}) {
  let motoRace = null,
    motoSocket = null,
    motoOpening = false,
    motoRetry = 0,
    motoBeat = 0;
  const motoLaunch = $('play-moto-trial');
  const view = createGameFrame({
    tg,
    prefix: 'moto-trial',
    overlay: $('moto-trial-overlay'),
    frame: $('moto-trial-frame'),
    enterFullscreen,
    safeInsets,
    onLoad: () => sendMotoState(),
    on: {
      ready: () => sendMotoState(),
      exit: () => closeMotoTrial(),
      pose(data) {
        if (motoSocket?.readyState !== 1 || motoSocket.bufferedAmount >= 16000) return;
        const packet = JSON.stringify(data.packet);
        if (packet?.length <= 420) motoSocket.send(packet);
      },
      // da soli (docs/gettoni.md): tempo dei 10 circuiti di fila (record di tutti, vince il più basso) e campagna
      // finita (10 gettoni una volta sola); in più i premi li dà il server della corsa
      record(data) {
        if (motoRace) return;
        if (data.final === true) request('/api/record', { game: 'moto-trial', final: true }).catch(() => {});
        else if (Number.isSafeInteger(data.score) && data.score > 0)
          request('/api/record', { game: 'moto-trial', score: data.score }).catch(() => {});
      }
    }
  });
  const motoPost = view.post;
  function sendMotoState() {
    view.insets();
    if (motoRace)
      motoPost('state', { state: motoRace, player: me().player, connected: motoSocket?.readyState === 1 });
  }
  function closeMotoTrial() {
    if (!view.visible()) return;
    clearTimeout(motoRetry);
    clearInterval(motoBeat);
    if (motoSocket) {
      motoSocket.onclose = null;
      motoSocket.close();
      motoSocket = null;
    }
    const wasRace = !!motoRace;
    motoRace = null;
    view.hide();
    if (wasRace) {
      sendPresence();
      $('create-moto-trial').focus();
    } else motoLaunch.focus();
  }
  const showMotoTrial = (multiplayer = false) =>
    view.show(pageUrl('/moto-trial/index.html', multiplayer ? { multiplayer: 1 } : {}));
  function connectMotoRace() {
    if (!motoRace || !token()) return;
    const selected = motoRace.room;
    const socket = (motoSocket = new WebSocket(
      location.origin.replace(/^http/, 'ws') + '/api/moto-trial/' + selected + '/ws',
      ['checkmate', token()]
    ));
    socket.onopen = () => {
      if (socket !== motoSocket) return;
      sendMotoState();
      motoBeat = setInterval(() => {
        if (socket.readyState === 1) socket.send('{"type":"heartbeat"}');
      }, 15000);
    };
    socket.onmessage = event => {
      if (socket !== motoSocket) return;
      try {
        const packet = JSON.parse(event.data);
        if (packet.type === 'state') {
          motoRace = packet.state;
          sendMotoState();
        } else if (packet.type === 'pose') {
          const member = motoRace.players.find(p => p.id === packet.id);
          if (member) member.pose = packet.pose;
          motoPost('pose', { id: packet.id, pose: packet.pose });
        } else if (packet.type === 'finish-no') motoPost('finish-no', { courseId: packet.courseId }); // rifai il circuito
      } catch {}
    };
    socket.onclose = async event => {
      if (socket !== motoSocket) return;
      clearInterval(motoBeat);
      motoPost('connection', { connected: false });
      if (event.code === 4000 || event.code === 4001) {
        closeMotoTrial();
        onError(event.code === 4000 ? 'Corsa aperta in un’altra finestra.' : REOPEN);
        return;
      }
      try {
        const { state } = await request('/api/moto-trial/' + selected + '/state');
        if (socket !== motoSocket) return;
        if (state.players.length >= 8 && !state.players.some(p => p.id === me().player)) {
          closeMotoTrial();
          onError('Corsa al completo.');
          return;
        }
      } catch (e) {
        if (socket !== motoSocket) return;
        if (e.status === 404) {
          closeMotoTrial();
          onError(e.message);
          return;
        }
      }
      motoRetry = setTimeout(connectMotoRace, 2400);
    };
  }
  async function openMotoRace(selected) {
    const identity = me();
    if (!identity || motoOpening || view.visible()) return;
    motoOpening = true;
    $('create-moto-trial').disabled = true;
    try {
      const { state } = selected
        ? await request('/api/moto-trial/' + selected + '/state')
        : await request('/api/create', { game: 'moto-trial' });
      if (state.players.length >= 8 && !state.players.some(p => p.id === identity.player))
        throw Error('Corsa al completo.');
      motoRace = state;
      showMotoTrial(true);
      connectMotoRace();
      sendPresence();
    } catch (e) {
      onError(e.message);
    } finally {
      motoOpening = false;
      $('create-moto-trial').disabled = !me();
    }
  }
  motoLaunch.onclick = () => {
    if (!view.visible() && !motoOpening) showMotoTrial();
  };
  $('create-moto-trial').onclick = () => openMotoRace();
  return {
    open: openMotoRace,
    close: closeMotoTrial,
    visible: view.visible,
    room: () => motoRace?.room,
    opening: () => motoOpening,
    insets: view.insets
  };
}
