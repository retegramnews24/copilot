// Risiko visto dall'app: il gioco (public/risiko/, docs/risiko.md) nel suo riquadro. Da soli e sullo stesso telefono il
// gioco non chiede niente; online l'app crea la sala, tiene lo stato aggiornato e manda le mosse.
import { createGameFrame, createPoller } from './gioco-link.js?v=bf8e9a46a9';
import { pageUrl } from './page-version.js?v=c4ea7ab270';
const $ = id => document.getElementById(id);

export function createRisikoLink({
  tg,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  games,
  roomClosed,
  lega = async () => true, // iscritto alla Lega Giochi (se no l'app lo chiede), come per gli altri tavoli
  away = () => false
}) {
  let room = null,
    snapshot = null,
    pending = false,
    skew = 0; // orologio del server meno quello del telefono (conto alla rovescia del turno)
  const url = (selected, action) => '/api/risiko/' + selected + '/' + action;
  const clock = r => {
    if (typeof r?.now === 'number') skew = r.now - Date.now();
  };
  const view = createGameFrame({
    tg,
    prefix: 'ris',
    overlay: $('risiko-overlay'),
    frame: $('risiko-frame'),
    enterFullscreen,
    safeInsets,
    on: {
      ready() {
        view.insets();
        const who = me();
        if (who) post('identity', { player: who.player, name: who.name });
        publish();
        sale();
        clearInterval(giroSale);
        giroSale = setInterval(sale, 3000);
      },
      entra: data => open(String(data.room), true),
      exit: () => close(),
      create: data => create(data.conf),
      action: data => action(data.kind, data.payload)
    }
  });
  const post = view.post;
  let giroSale = 0;
  // le sale che aspettano giocatori, per il menu «Online» del gioco
  function sale() {
    if (room || !view.visible()) return clearInterval(giroSale);
    const lista = (games?.() || []).filter(
      g => g.game === 'risiko' && g.phase === 'waiting' && g.players.length < g.capacity
    );
    post('sale', {
      sale: lista.map(g => ({
        room: g.room,
        number: g.number,
        mappa: g.mappa,
        chi: g.players[0]?.name,
        posti: g.players.length + '/' + g.capacity
      }))
    });
  }
  const publish = (ack = false) =>
    snapshot && post('state', { state: snapshot, player: me()?.player, ack, skew });
  const show = online => view.show(pageUrl('/risiko/index.html', online ? { online: 1 } : {}));
  const sync = createPoller({
    request,
    every: 900,
    away,
    post,
    url: selected => url(selected, 'state?after=' + snapshot.revision),
    apply(selected, r) {
      clock(r);
      if (!r.state || r.state.revision < snapshot.revision) return;
      snapshot = r.state;
      publish();
    },
    gone: selected => gone(selected)
  });
  function start(r) {
    clock(r);
    snapshot = r.state;
    room = snapshot.room;
    sync.start(room);
    sendPresence();
  }
  // dalla Lobby, dalla bacheca o da «Riprendi»: si guarda la sala; con join ci si siede subito
  async function open(selected, join = false) {
    const who = me();
    if (!who || pending || (view.visible() && room === selected)) return;
    pending = true;
    try {
      let r = await request(url(selected, 'state'));
      const s = r.state;
      if (
        join &&
        s.phase === 'waiting' &&
        s.players.length < s.capacity &&
        !s.players.some(p => p.id === who.player)
      )
        r = await request(url(selected, 'join'), {});
      if (view.visible()) close();
      show(true);
      start(r);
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
    $('play-risiko').focus();
  }
  function gone(selected) {
    close();
    roomClosed(selected);
    onError('Partita chiusa.');
  }
  // «Gioca»: la tua partita online se ce n'è una, altrimenti il menu del gioco (le sale aperte stanno in «Online»)
  $('play-risiko').onclick = async () => {
    if (view.visible() || pending || !(await lega())) return;
    const who = me(),
      aperte = (games?.() || []).filter(g => g.game === 'risiko' && g.phase !== 'finished');
    const mia = who && aperte.find(g => g.players?.some(p => p.id === who.player));
    if (mia) open(mia.room);
    else show(false);
  };
  async function create(conf) {
    if (pending || !me() || room) return;
    pending = true;
    try {
      start(await request('/api/create', { game: 'risiko', conf }));
      publish(true);
    } catch (error) {
      post('error', { message: error.message });
    } finally {
      pending = false;
    }
  }
  async function action(kind, payload) {
    const selected = room;
    if (!selected || !['mossa', 'join', 'start', 'close', 'leave', 'abandon'].includes(kind)) return;
    try {
      const r = await request(url(selected, kind), payload || {});
      if (room !== selected) return;
      if (kind === 'close' || kind === 'leave' || kind === 'abandon') {
        close();
        if (kind === 'close') roomClosed(selected);
        return;
      }
      clock(r);
      if (r.state.revision >= snapshot.revision) snapshot = r.state;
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
