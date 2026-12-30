// Binotto GT visto dall'app (docs/binotto-gt.md): da soli o corsa in più giocatori nel suo riquadro. Il collegamento
// della corsa (con l'accesso) sta qui, mai nel riquadro; il gioco riceve stato e posizioni con postMessage e manda le
// sue. Riquadro e Telegram stanno nella base comune (gioco-link.js), come per Moto Trial (moto-link.js).
// I colori dell'auto sono quelli del personaggio: scocca come la maglietta, striscia come i pantaloncini.
import { createGameFrame } from './gioco-link.js?v=fac2ccc3e7';
import { REOPEN } from './messages.js?v=3be0dc6ab5';
import { pageUrl } from './page-version.js?v=c4ea7ab270';
import { readAppearance } from './appearance.js?v=44261e149e';
const $ = id => document.getElementById(id);

// Lo stesso collegamento serve Binotto GT e Binotto Rally (docs/binotto-rally.md, 17 dicembre 2026: «stesso tipo di
// visuali» ai cabinati): cambiano la pagina, la stanza sul server, i tasti della pagina Giochi, i cabinati da guida
// (GT 1 e 2, Rally 3 e 4: numeri 0-1 e 2-3 nella posa) e il record da soli (pista o prova). La fotografia dal vivo
// per chi guarda da vicino c'è per tutti e due (gt-cabinato.js ridisegna la pista di GT o la prova del rally).
// Anche Sbinno Kart (docs/kart.md) passa di qui: niente cabinati per ora, e i messaggi della sua rete (posizioni di
// tutti, urti, orologio) arrivano al gioco interi (inoltra).
const GIOCHI = {
  'binotto-gt': {
    pagina: '/binotto-gt/index.html',
    api: '/api/binotto-gt/',
    singolo: 'play-binotto-gt',
    corsa: 'corsa-binotto-gt',
    cabinati: [0, 1],
    dalVivo: true, // con la pista (c): chi guarda ne vede la pianta (gt-cabinato.js)
    // la livrea preferita (gioco.js, CHIAVE_LIVREA): il server la dà se non è già presa da due
    ingresso: () => {
      try {
        return '&l=' + encodeURIComponent(JSON.parse(localStorage.getItem('binotto-gt-livrea')) || '');
      } catch {
        return '';
      }
    },
    inoltra: ['urto', 'ora'], // urti tra le auto e orologio della corsa: al gioco interi
    record: d => ({
      game: 'binotto-gt',
      score: d.score,
      pista: typeof d.pista === 'string' ? d.pista : undefined,
      auto: typeof d.auto === 'string' ? d.auto : undefined,
      salite: d.salite === true, // piste con le salite vere: record da zero (club-wallet.js)
      fisica: d.fisica === true // la GT con la fisica nuova: record da zero
    })
  },
  'binotto-rally': {
    pagina: '/binotto-rally/index.html',
    api: '/api/binotto-rally/',
    singolo: 'play-binotto-rally',
    corsa: 'create-binotto-rally',
    cabinati: [2, 3],
    dalVivo: true, // col numero della prova (p): chi guarda ridisegna quella prova (gt-cabinato.js)
    record: d => ({
      game: 'binotto-rally',
      score: d.score,
      prova: typeof d.prova === 'string' ? d.prova : undefined
    })
  },
  'sbinno-kart': {
    pagina: '/sbinno-kart/index.html',
    api: '/api/sbinno-kart/',
    singolo: 'play-sbinno-kart',
    corsa: 'create-sbinno-kart',
    cabinati: [],
    dalVivo: false,
    lungo: 900, // chi guida anche i kart del computer manda le posizioni di tutti insieme
    inoltra: ['pose', 'urto', 'ora'],
    record: d => ({
      game: 'sbinno-kart',
      score: d.score,
      pista: typeof d.pista === 'string' ? d.pista : undefined
    })
  }
};

// Seduti a un cabinato della Lobby 3D (docs/binotto-gt.md, «Il gioco dentro la Lobby»): il riquadro del gioco sta
// dietro la Lobby e la corsa si vede sullo schermo del cabinato (lobby3d/gt-cabinato.js); va davanti (classe
// «davanti», con la Lobby ferma) quando il gioco lo chiede: viste a tutto schermo, menu, stanza della corsa. A tutto
// schermo il personaggio porta il visore 3D (vr nella posa). La fotografia della corsa per chi guarda da vicino passa
// da qui al server della Lobby (liveSend, server/club/club-gt-live.js), anche a tutto schermo.
export function createGTLink({
  tg,
  token,
  me,
  request,
  onError,
  enterFullscreen,
  sendPresence,
  safeInsets,
  lobby,
  liveSend,
  gioco = 'binotto-gt'
}) {
  const G = GIOCHI[gioco];
  let cab = null, // numero del cabinato dove si è seduti (null: aperto dalla pagina Giochi)
    davanti = true,
    race = null,
    socket = null,
    opening = false,
    retry = 0,
    beat = 0,
    vicino = null, // dal cabinato: la corsa di chi è seduto a un altro cabinato (app.js, gtVicini)
    ultima = null, // [x, z] della mia auto, per la pianta sugli schermi dei cabinati
    pistaOra = null, // la pista della corsa (id in binotto-gt/circuiti.js), per la stessa pianta
    presenzaAt = 0;
  const launch = $(G.singolo);
  const view = createGameFrame({
    tg,
    prefix: gioco,
    overlay: $(gioco + '-overlay'),
    frame: $(gioco + '-frame'),
    enterFullscreen,
    safeInsets,
    onLoad: () => sendState(),
    on: {
      // gioco pronto: anche la posa del club, che ora ha il visore
      ready: () => {
        sendState();
        sendPresence();
      },
      exit: () => close(),
      // il gioco dice se deve stare davanti alla Lobby (tutto schermo, menu, stanza) o dietro (schermo del cabinato)
      vista: data => mettiDavanti(data.davanti !== false),
      // fotografia della corsa per chi guarda il cabinato da vicino
      live(data) {
        if (G.dalVivo && cab !== null && Array.isArray(data.s))
          liveSend?.({
            type: 'gt-live',
            cab,
            s: data.s,
            ...(Number.isInteger(data.p) ? { p: data.p } : {}),
            ...(typeof data.c === 'string' ? { c: data.c } : {})
          });
        if (typeof data.c === 'string') pistaOra = data.c;
      },
      // posizione, «Via!» e giro migliore del telefono: passano al server così come sono (al massimo 420 caratteri, o G.lungo)
      send(data) {
        if (socket?.readyState !== 1 || socket.bufferedAmount >= 16000) return;
        const packet = JSON.stringify(data.packet);
        if (packet?.length <= (G.lungo || 420)) socket.send(packet);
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
        // record di tutti della pista (GT, circuiti.js) o della prova (Rally, prove.js); gratis, al massimo un premio
        // al giorno per pista o prova (club-wallet.js)
        if (Number.isSafeInteger(data.score) && data.score > 0)
          request('/api/record', G.record(data)).catch(() => {});
      }
    }
  });
  // margini con «pieno»: a schermo intero sul computer Telegram non sempre dice quanto è alta la sua fascia dei tasti
  const insets = (value = safeInsets(tg)) =>
    view.post('insets', { insets: value, pieno: !!tg?.isFullscreen });
  const overlay = $(gioco + '-overlay'),
    frame = $(gioco + '-frame');
  // seduti a un cabinato di questo gioco nella Lobby 3D aperta (la posa del club dice «binotto-gt» per tutti e 4 i
  // cabinati da guida): il suo numero
  function mioCabinato() {
    const l = lobby?.();
    const p = l?.active ? l.pose?.() : null;
    return p?.station === 'binotto-gt' && G.cabinati.includes(p.slot | 0) ? p.slot | 0 : null;
  }
  function mettiDavanti(d) {
    if (cab === null) d = true;
    if (d === davanti) return;
    davanti = d;
    overlay.classList.toggle('davanti', d);
    // a tutto schermo la Lobby si ferma (non si vede); tornando al cabinato riparte e i tasti tornano a lei
    if (d) {
      lobby?.()?.sleep?.();
      frame.focus();
    } else {
      frame.blur();
      window.focus();
      lobby?.()?.wake?.();
    }
    sendPresence(); // il visore
  }
  function sendState() {
    insets();
    view.post('cabinato', { si: cab !== null });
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
    ultima = pistaOra = null;
    view.hide();
    // dal cabinato: si resta seduti nella Lobby, che riparte; chi guarda torna alla pianta
    const daCab = cab;
    if (daCab !== null) {
      if (G.dalVivo) liveSend?.({ type: 'gt-live', cab: daCab, end: true });
      cab = null;
      davanti = true;
      overlay.classList.remove('davanti');
      lobby?.()?.wake?.();
      sendPresence();
      return;
    }
    if (wasRace) {
      sendPresence();
      $(G.corsa).focus();
    } else launch.focus();
  }
  function show(multiplayer = false) {
    cab = mioCabinato();
    davanti = true;
    overlay.classList.add('davanti');
    if (cab !== null) lobby?.()?.sleep?.();
    view.show(pageUrl(G.pagina, multiplayer ? { multiplayer: 1 } : {}));
  }
  function connect() {
    if (!race || !token()) return;
    const selected = race.room;
    const look = readAppearance();
    const colori =
      '?s=' + encodeURIComponent(look.shirt || '') + '&t=' + encodeURIComponent(look.shorts || '');
    const ws = (socket = new WebSocket(
      location.origin.replace(/^http/, 'ws') + G.api + selected + '/ws' + colori + (G.ingresso?.() || ''),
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
        } else if (G.inoltra?.includes(packet.type)) view.post(packet.type, { d: packet });
        else if (packet.type === 'pose') view.post('pose', { id: packet.id, p: packet.p });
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
        const { state } = await request(G.api + selected + '/state');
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
    $(G.corsa).disabled = true;
    try {
      const { state } = selected
        ? await request(G.api + selected + '/state')
        : await request('/api/create', { game: gioco });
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
      $(G.corsa).disabled = !me();
    }
  }
  launch.onclick = () => {
    vicino = null;
    if (!view.visible() && !opening) show();
  };
  // «Corsa»: dal cabinato si entra nella corsa dei vicini seduti, se c'è; se no se ne crea una
  $(G.corsa).onclick = () => {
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
    // seduti al cabinato (gt-cabinato.js; il gettone del Singolo l'ha già preso la Lobby): «singolo» o «corsa», nella
    // corsa di chi è seduto agli altri cabinati se c'è (stanza)
    gioca(modo, stanza) {
      if (view.visible() || opening) return;
      vicino = null;
      if (modo === 'corsa') open(stanza || undefined);
      else show();
    },
    // posa del club seduti a un cabinato col gioco aperto: il visore (vr) a tutto schermo e, mentre si corre, l'auto
    // [x, z, giri, pista]
    conPosa(pose) {
      if (pose?.station !== 'binotto-gt' || !view.visible()) return pose;
      const io = race?.piloti?.find(p => p.id === me()?.player);
      return {
        ...pose,
        ...(race && ultima && pistaOra !== null
          ? { gt: [ultima[0], ultima[1], io?.giri ?? 0, pistaOra] }
          : {}),
        ...(cab !== null && davanti ? { vr: 1 } : {})
      };
    },
    // seduti al cabinato col gioco aperto: la pagina del gioco (window.gtSchermo: tela, sterzo, tasti), o null
    schermo: () => (cab !== null && view.visible() ? frame.contentWindow?.gtSchermo || null : null),
    davanti: () => davanti,
    cabinato: () => cab,
    opening: () => opening,
    insets
  };
}
