// Biliardo visto dall'app: il gioco (sala giochi 3D, quattro specialità) nel suo iframe. Stesso schema di f1-link.js.
// Da solo (contro il computer, sullo stesso telefono) il gioco non chiede niente qui. Online la rete la fa l'app:
// apre la partita (il server mette l'avviso con la specialità), entra, tiene lo stato aggiornato e manda i colpi;
// l'iframe mostra e chiede. Riquadro, Telegram e giro di aggiornamento stanno nella base comune (gioco-link.js).
import { createGameFrame, createPoller } from './gioco-link.js?v=bf8e9a46a9';
import { pageUrl } from './page-version.js?v=bb96854e22';
const $ = id => document.getElementById(id);

export function createBiliardoLink({
  tg,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  games,
  roomClosed,
  away = () => false // mini app ridotta a icona in Telegram (analisi 10.9)
}) {
  let room = null,
    snapshot = null,
    pending = false,
    skew = 0;
  const clock = result => {
    if (typeof result?.now === 'number') skew = result.now - Date.now();
  };
  const view = createGameFrame({
    tg,
    prefix: 'bil',
    overlay: $('biliardo-overlay'),
    frame: $('biliardo-frame'),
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
    if (snapshot) post('state', { state: snapshot, player: me()?.player, ack, skew });
  }
  const show = online => view.show(pageUrl('/biliardo/index.html', online ? { online: 1 } : {}));
  const sync = createPoller({
    request,
    every: 900,
    away,
    post,
    url: selected => '/api/biliardo/' + selected + '/state?after=' + snapshot.revision,
    apply(selected, result) {
      clock(result);
      if (snapshot && result.state && result.state.revision >= snapshot.revision) {
        snapshot = result.state;
        publish();
      }
    },
    gone: selected => gone(selected)
  });
  // Apre una partita dalla Lobby, dall'avviso o da "Riprendi": entra se c'è posto, altrimenti guarda.
  async function open(selected) {
    const who = me();
    if (!who || pending || (view.visible() && room === selected)) return;
    pending = true;
    try {
      const path = '/api/biliardo/' + selected;
      // chi non è già dentro guarda la sala d'attesa e sceglie lui se entrare (tasto «Entra» nel gioco)
      const result = await request(path + '/state');
      if (view.visible()) close();
      clock(result);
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
    room = snapshot = null;
    view.hide();
    sendPresence();
    $('play-biliardo')?.focus();
  }
  function gone(selected) {
    close();
    roomClosed(selected);
    onError('Partita chiusa.');
  }
  $('play-biliardo').onclick = () => {
    if (!view.visible()) show(false);
  };
  // apre la partita online con la specialità scelta (il server controlla di nuovo le opzioni)
  async function create(data) {
    if (pending || !me()) return;
    // la rivincita: dopo una partita finita se ne apre una nuova (quella vecchia si lascia andare)
    if (room && snapshot?.phase !== 'finished') return;
    if (room) {
      sync.stop();
      room = snapshot = null;
    }
    pending = true;
    try {
      const result = await request('/api/create', {
        game: 'biliardo',
        variant: data.variant,
        players: data.players, // 2, oppure 3 o 4 a squadre
        points: data.target, // la Lobby usa "target" per i tornei degli altri giochi
        reds: data.reds,
        cloth: data.cloth, // il colore del panno, uguale per tutti
        cush: data.cush // carambola: libera, a una o a tre sponde
      });
      clock(result);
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
    if (!['start', 'play', 'close', 'leave', 'team', 'join', 'abandon'].includes(data.kind)) return;
    const selected = room;
    if (!selected) return;
    try {
      const result = await request('/api/biliardo/' + selected + '/' + data.kind, data.payload || {});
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
      if (result.state.revision >= snapshot.revision) snapshot = result.state;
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
