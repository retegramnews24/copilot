// Ruggine 89 in più giocatori visto dall'app (docs/ruggine-89.md): la gara nel suo riquadro. Il collegamento della
// gara (con l'accesso) sta qui, mai nel riquadro; il gioco riceve stato, posizioni, colpi e bidoni con postMessage e
// manda i suoi. Riquadro e Telegram stanno nella base comune (gioco-link.js), come Moto Trial e Binotto GT.
// Da soli il gioco si apre invece nel riquadro dei giochi arcade (arcade-link.js), col gettone.
import { createGameFrame } from './gioco-link.js?v=bf8e9a46a9';
import { REOPEN } from './messages.js?v=3be0dc6ab5';
import { pageUrl } from './page-version.js?v=c4ea7ab270';
const $ = id => document.getElementById(id);
const LIMIT = 8;

export function createRuggineLink({
  tg,
  token,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  games
}) {
  let race = null,
    socket = null,
    opening = false,
    retry = 0,
    beat = 0;
  const launch = $('corsa-ruggine-89');
  const view = createGameFrame({
    tg,
    prefix: 'ruggine',
    overlay: $('ruggine-overlay'),
    frame: $('ruggine-frame'),
    enterFullscreen,
    safeInsets,
    onLoad: () => sendState(),
    on: {
      ready: () => sendState(),
      exit: () => close(),
      // le gare che aspettano piloti, per la scelta «entra o crea»
      gare: () => sendGare(),
      crea: data => open(null, data),
      entra: data => typeof data.room === 'string' && open(data.room),
      // esce dalla sala ma resta nel gioco (torna alla scelta delle gare)
      esci: () => leave(),
      send(data) {
        if (socket?.readyState !== 1 || socket.bufferedAmount >= 16000) return;
        const packet = JSON.stringify(data.packet);
        if (packet?.length <= 600) socket.send(packet);
      }
    }
  });
  function sendState() {
    view.insets();
    view.post('identity', { player: me()?.player ?? null });
    if (race) view.post('state', { state: race, player: me()?.player, connected: socket?.readyState === 1 });
    else sendGare();
  }
  function sendGare() {
    const list = (games?.() || [])
      .filter(g => g.game === 'ruggine-89' && !g.archived)
      .map(g => ({
        room: g.room,
        number: g.number,
        courseName: g.courseName || '',
        online: g.online || 0,
        nomi: (g.players || []).map(p => p.name)
      }));
    view.post('gare', { list });
  }
  function stopSocket() {
    clearTimeout(retry);
    clearInterval(beat);
    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = null;
    }
  }
  function leave() {
    stopSocket();
    const was = !!race;
    race = null;
    if (was) sendPresence();
    sendGare();
  }
  function close() {
    if (!view.visible()) return;
    stopSocket();
    race = null;
    view.hide();
    sendPresence();
    launch?.focus();
  }
  function connect() {
    if (!race || !token()) return;
    const selected = race.room;
    const ws = (socket = new WebSocket(
      location.origin.replace(/^http/, 'ws') + '/api/ruggine/' + selected + '/ws',
      ['checkmate', token()]
    ));
    ws.onopen = () => {
      if (ws !== socket) return;
      sendState();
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
        } else if (['pose', 'bots', 'colpo', 'bidone'].includes(packet.type)) {
          const { type, ...rest } = packet;
          view.post(type, rest);
        }
      } catch {}
    };
    ws.onclose = async event => {
      if (ws !== socket) return;
      clearInterval(beat);
      view.post('connection', { connected: false });
      if (event.code === 4000 || event.code === 4001) {
        close();
        onError(event.code === 4000 ? 'Gara aperta in un’altra finestra.' : REOPEN);
        return;
      }
      try {
        const { state } = await request('/api/ruggine/' + selected + '/state');
        if (ws !== socket) return;
        if (state.piloti.length >= LIMIT && !state.piloti.some(p => p.id === me().player)) {
          leave();
          view.post('errore', { message: 'Gara al completo.' });
          return;
        }
      } catch (e) {
        if (ws !== socket) return;
        if (e.status === 404) {
          leave();
          view.post('errore', { message: e.message });
          return;
        }
      }
      retry = setTimeout(connect, 2400);
    };
  }
  // entra in una gara (selected) o ne crea una (impostazioni dal gioco); a riquadro chiuso lo apre
  async function open(selected, settings) {
    const identity = me();
    if (!identity || opening) return;
    opening = true;
    if (launch) launch.disabled = true;
    try {
      stopSocket();
      const { state } = selected
        ? await request('/api/ruggine/' + selected + '/state')
        : await request('/api/create', {
            game: 'ruggine-89',
            livello: settings?.livello,
            giri: settings?.giri,
            sparo: settings?.sparo,
            bot: settings?.bot
          });
      if (state.piloti.length >= LIMIT && !state.piloti.some(p => p.id === identity.player))
        throw Error('Gara al completo.');
      race = state;
      if (!view.visible()) show(state.livello);
      else sendState();
      connect();
      sendPresence();
    } catch (e) {
      if (view.visible()) view.post('errore', { message: e.message });
      else onError(e.message);
    } finally {
      opening = false;
      if (launch) launch.disabled = !me();
    }
  }
  const show = livello => view.show(pageUrl('/ruggine/index.html', { online: 1, livello: livello || 1 }));
  // «Gara · gratis» della pagina Giochi: il gioco apre la scelta (gare che aspettano o «Nuova gara»)
  if (launch)
    launch.onclick = () => {
      if (!view.visible() && !opening) show(1);
    };
  return {
    open,
    close,
    visible: view.visible,
    room: () => race?.room,
    opening: () => opening,
    insets: view.insets,
    gare: () => view.visible() && !race && sendGare()
  };
}
