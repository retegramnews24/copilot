// Binotto GT visto dall'app (docs/binotto-gt.md): da soli o corsa in più giocatori nel suo riquadro. Il collegamento
// della corsa (con l'accesso) sta qui, mai nel riquadro; il gioco riceve stato e posizioni con postMessage e manda le
// sue. Riquadro e Telegram stanno nella base comune (gioco-link.js), come per Moto Trial (moto-link.js).
// I colori dell'auto sono quelli del personaggio: scocca come la maglietta, striscia come i pantaloncini.
import { createGameFrame } from './gioco-link.js?v=bf8e9a46a9';
import { REOPEN } from './messages.js?v=3be0dc6ab5';
import { pageUrl } from './page-version.js?v=bb96854e22';
import { readAppearance } from './appearance.js?v=784dba932c';
const $ = id => document.getElementById(id);

export function createGTLink({ tg, token, me, request, onError, enterFullscreen, sendPresence, safeInsets }) {
  let race = null,
    socket = null,
    opening = false,
    retry = 0,
    beat = 0,
    vicino = null, // dal cabinato: la corsa di chi è seduto a un altro cabinato (app.js, gtVicini)
    ultima = null, // [x, z] della mia auto, per la pianta sugli schermi dei cabinati
    presenzaAt = 0;
  const launch = $('play-binotto-gt');
  const view = createGameFrame({
    tg,
    prefix: 'binotto-gt',
    overlay: $('binotto-gt-overlay'),
    frame: $('binotto-gt-frame'),
    enterFullscreen,
    safeInsets,
    onLoad: () => sendState(),
    on: {
      ready: () => sendState(),
      exit: () => close(),
      // posizione, «Via!» e giro migliore del telefono: passano al server così come sono (al massimo 420 caratteri)
      send(data) {
        if (socket?.readyState !== 1 || socket.bufferedAmount >= 16000) return;
        const packet = JSON.stringify(data.packet);
        if (packet?.length <= 420) socket.send(packet);
        // seduti a un cabinato: la posizione va anche nella posa del club, al massimo una volta al secondo
        if (
          data.packet?.type === 'pose' &&
          Number.isFinite(data.packet.x) &&
          Number.isFinite(data.packet.z)
        ) {
          ultima = [data.packet.x, data.packet.z];
          if (Date.now() - presenzaAt > 1000) {
            presenzaAt = Date.now();
            sendPresence();
          }
        }
      },
      // da soli (docs/gettoni.md): giro migliore pulito, record di tutti (vince il più basso)
      record(data) {
        if (race) return;
        if (Number.isSafeInteger(data.score) && data.score > 0)
          request('/api/record', { game: 'binotto-gt', score: data.score }).catch(() => {});
      }
    }
  });
  function sendState() {
    view.insets();
    if (race) view.post('state', { state: race, player: me().player, connected: socket?.readyState === 1 });
  }
  function close() {
    if (!view.visible()) return;
    clearTimeout(retry);
    clearInterval(beat);
    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = null;
    }
    const wasRace = !!race;
    race = null;
    ultima = null;
    view.hide();
    if (wasRace) {
      sendPresence();
      $('corsa-binotto-gt').focus();
    } else launch.focus();
  }
  const show = (multiplayer = false) =>
    view.show(pageUrl('/binotto-gt/index.html', multiplayer ? { multiplayer: 1 } : {}));
  function connect() {
    if (!race || !token()) return;
    const selected = race.room;
    const look = readAppearance();
    const colori =
      '?s=' + encodeURIComponent(look.shirt || '') + '&t=' + encodeURIComponent(look.shorts || '');
    const ws = (socket = new WebSocket(
      location.origin.replace(/^http/, 'ws') + '/api/binotto-gt/' + selected + '/ws' + colori,
      ['checkmate', token()]
    ));
    ws.onopen = () => {
      if (ws !== socket) return;
      sendState();
      view.post('connection', { connected: true });
      beat = setInterval(() => {
        if (ws.readyState === 1) ws.send('{"type":"heartbeat"}');
      }, 15000);
    };
    ws.onmessage = event => {
      if (ws !== socket) return;
      try {
        const packet = JSON.parse(event.data);
        if (packet.type === 'state') {
          race = packet.state;
          sendState();
        } else if (packet.type === 'pose') view.post('pose', { id: packet.id, p: packet.p });
      } catch {}
    };
    ws.onclose = async event => {
      if (ws !== socket) return;
      clearInterval(beat);
      view.post('connection', { connected: false });
      if (event.code === 4000 || event.code === 4001) {
        close();
        onError(event.code === 4000 ? 'Corsa aperta in un’altra finestra.' : REOPEN);
        return;
      }
      try {
        const { state } = await request('/api/binotto-gt/' + selected + '/state');
        if (ws !== socket) return;
        if (state.piloti.length >= 8 && !state.piloti.some(p => p.id === me().player)) {
          close();
          onError('Corsa al completo.');
          return;
        }
      } catch (e) {
        if (ws !== socket) return;
        if (e.status === 404) {
          close();
          onError(e.message);
          return;
        }
      }
      retry = setTimeout(connect, 2400);
    };
  }
  async function open(selected) {
    const identity = me();
    if (!identity || opening || view.visible()) return;
    opening = true;
    $('corsa-binotto-gt').disabled = true;
    try {
      const { state } = selected
        ? await request('/api/binotto-gt/' + selected + '/state')
        : await request('/api/create', { game: 'binotto-gt' });
      if (state.piloti.length >= 8 && !state.piloti.some(p => p.id === identity.player))
        throw Error('Corsa al completo.');
      race = state;
      show(true);
      connect();
      sendPresence();
    } catch (e) {
      onError(e.message);
    } finally {
      opening = false;
      $('corsa-binotto-gt').disabled = !me();
    }
  }
  launch.onclick = () => {
    vicino = null;
    if (!view.visible() && !opening) show();
  };
  // «Corsa»: dal cabinato si entra nella corsa dei vicini seduti, se c'è; se no se ne crea una
  $('corsa-binotto-gt').onclick = () => {
    const stanza = vicino;
    vicino = null;
    open(stanza || undefined);
  };
  return {
    open,
    close,
    visible: view.visible,
    room: () => race?.room,
    daCabinato: stanza => (vicino = stanza || null),
    // posa del club con l'auto (seduti a un cabinato mentre si corre): [x, z, giri]
    conPosa(pose) {
      if (!race || !ultima || pose?.station !== 'binotto-gt') return pose;
      const io = race.piloti?.find(p => p.id === me()?.player);
      return { ...pose, gt: [ultima[0], ultima[1], io?.giri ?? 0] };
    },
    opening: () => opening,
    insets: view.insets
  };
}
