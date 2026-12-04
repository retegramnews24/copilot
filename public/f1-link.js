// F1 on paper! seen from the app: the game (draw a track, race it in 3D) in its iframe.
// Alone (vs the AI, on the same phone) the game needs nothing from here. Online the app does the network:
// it creates the race with the drawn track (the server posts the bell notice with the drivers wanted),
// joins, keeps the race in sync by polling and sends the moves; the iframe only shows and asks.
// Riquadro, Telegram e giro di aggiornamento stanno nella base comune (gioco-link.js).
import { createGameFrame, createPoller } from './gioco-link.js?v=bf8e9a46a9';
import { pageUrl } from './page-version.js?v=bb96854e22';
const $ = id => document.getElementById(id);

export function createF1Link({
  tg,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  games,
  roomClosed,
  away = () => false // mini app ridotta a icona in Telegram (su alcuni telefoni la pagina non risulta nascosta)
}) {
  let room = null,
    snapshot = null,
    track = null,
    pending = false,
    skew = 0;
  // server clock minus this phone's clock (turn countdown in the game)
  const clock = result => {
    if (typeof result?.now === 'number') skew = result.now - Date.now();
  };
  const view = createGameFrame({
    tg,
    prefix: 'f1',
    overlay: $('f1-overlay'),
    frame: $('f1-frame'),
    enterFullscreen,
    safeInsets,
    on: {
      ready() {
        view.insets();
        identity();
        publish();
      },
      exit: () => close(),
      create: data => create(data),
      action: data => action(data)
    }
  });
  const post = view.post;
  const identity = () => {
    const who = me();
    if (who) post('identity', { player: who.player, name: who.name });
  };
  function publish(ack = false) {
    if (snapshot && track) post('state', { state: snapshot, track, player: me()?.player, ack, skew });
  }
  // Solo le mosse nuove (analisi 10.4): il telefono dice quante ne ha (?moves=N) e il server manda le altre, che qui
  // si attaccano a quelle già avute. Se mancasse un pezzo (non dovrebbe succedere) si riscarica tutto.
  const known = () => (snapshot?.moves ? 'moves=' + snapshot.moves.length : '');
  async function merge(selected, state) {
    if (!state || state.movesFrom == null) return state;
    const { movesFrom, ...rest } = state;
    if (snapshot?.moves && snapshot.moves.length >= movesFrom)
      return { ...rest, moves: snapshot.moves.slice(0, movesFrom).concat(state.moves) };
    return (await request('/api/f1/' + selected + '/state')).state;
  }
  async function loadTrack(selected) {
    const result = await request('/api/f1/' + selected + '/track');
    track = result.track;
  }
  const show = online => view.show(pageUrl('/gara/index.html', online ? { online: 1 } : {}));
  // ridotta a icona: niente richieste, così il server vede che non ci sei e guida il pilota automatico (analisi 10.9)
  const sync = createPoller({
    request,
    every: 900,
    away,
    post,
    url: selected => '/api/f1/' + selected + '/state?after=' + snapshot.revision + '&' + known(),
    async apply(selected, result) {
      clock(result);
      if (!snapshot || !result.state || result.state.revision < snapshot.revision) return;
      const state = await merge(selected, result.state);
      if (room !== selected || !state) return;
      snapshot = state;
      publish();
    },
    gone: selected => gone(selected)
  });
  // Open a race from the Lobby, the bell or "Riprendi": join while there are seats, otherwise watch.
  // join: from the cabinet / «Gioca» you go straight into the race waiting for drivers (no «Entra in gara» to tap).
  async function open(selected, join = false) {
    const who = me();
    if (!who || pending || (view.visible() && room === selected)) return;
    pending = true;
    try {
      const path = '/api/f1/' + selected;
      // chi non è già dentro guarda la sala d'attesa e sceglie lui se entrare (tasto «Entra» nel gioco)
      let result = await request(path + '/state');
      const s = result.state;
      if (
        join &&
        s.phase === 'waiting' &&
        !s.players.some(p => p.id === who.player) &&
        s.players.length + (s.bots || 0) < s.capacity
      )
        result = await request(path + '/join', {});
      if (view.visible()) close();
      clock(result);
      // la sala si segna solo con la pista in mano: prima, se la pista non arrivava, restava segnata a gioco chiuso
      // e da quel telefono non si creava più nessuna gara (analisi 10.11)
      await loadTrack(selected);
      room = selected;
      snapshot = result.state;
      show(true);
      sync.start(selected);
      sendPresence();
    } catch (error) {
      onError(error.message);
    } finally {
      pending = false;
    }
  }
  function close() {
    if (!view.visible()) return;
    sync.stop();
    room = snapshot = track = null;
    view.hide();
    sendPresence();
    $('play-f1').focus();
  }
  function gone(selected) {
    close();
    roomClosed(selected);
    onError('Gara chiusa.');
  }
  // «Gioca» (anche dal cabinet della Lobby 3D): se c'è una gara online tua la riprendi; se una gara aspetta piloti
  // ci entri; solo altrimenti si apre il gioco per una gara nuova
  $('play-f1').onclick = () => {
    if (view.visible() || pending) return;
    const who = me(),
      list = (games?.() || []).filter(g => g.game === 'f1' && g.phase !== 'finished');
    const mine = who && list.find(g => g.players?.some(p => p.id === who.player)),
      free = who && list.find(g => g.phase === 'waiting' && (g.players?.length || 0) < g.capacity);
    if (mine) open(mine.room);
    else if (free) open(free.room, true);
    else show(false);
  };
  // the creator has drawn the track: open the race online (the server checks the track again)
  async function create(data) {
    if (pending || !me()) return;
    if (room)
      return post('error', {
        message: "Hai già una gara online aperta: chiudila prima di crearne un'altra."
      });
    pending = true;
    try {
      const result = await request('/api/create', {
        game: 'f1',
        track: data.track,
        laps: data.laps,
        time: data.time,
        bots: data.bots
      });
      clock(result);
      await loadTrack(result.state.room);
      room = result.state.room;
      snapshot = result.state;
      publish(true);
      sync.start(room);
      sendPresence();
    } catch (error) {
      post('error', { message: error.message });
    } finally {
      pending = false;
    }
  }
  async function action(data) {
    if (!['start', 'play', 'close', 'leave', 'join', 'abandon', 'bots'].includes(data.kind)) return;
    const selected = room;
    if (!selected) return;
    try {
      const result = await request(
        '/api/f1/' + selected + '/' + data.kind + '?' + known(),
        data.payload || {}
      );
      if (room !== selected) return;
      clock(result);
      if (data.kind === 'close' || data.kind === 'leave') {
        close();
        roomClosed(selected);
        return;
      }
      // abbandono: la partita continua col pilota automatico, chi esce torna a Binottoland
      if (data.kind === 'abandon') {
        close();
        return;
      }
      if (result.state.revision >= snapshot.revision) {
        const state = await merge(selected, result.state);
        if (room !== selected) return;
        if (state) snapshot = state;
      }
      publish(true);
    } catch (error) {
      if (room !== selected) return;
      if (error.status === 404) gone(selected);
      else post('error', { message: error.message });
    }
  }
  return {
    open,
    close,
    back: () => post('back'),
    visible: view.visible,
    room: () => room,
    pending: () => pending,
    insets: view.insets
  };
}
