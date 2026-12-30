// Base comune dei collegamenti ai giochi nel loro iframe (f1-link.js, biliardo-link.js, golf-link.js, moto-link.js;
// analisi di Fable 5.6). Due pezzi:
// - createGameFrame: il riquadro del gioco. Apre e chiude l'iframe, tiene Telegram (Indietro, scorrimento verticale,
//   conferma di chiusura, vibrazione), manda i margini e smista i messaggi «<prefisso>:<nome>» dell'iframe.
// - createPoller: il giro di aggiornamento delle partite a turni. Chiede lo stato a intervalli, dopo tre errori di
//   fila dice «Collegamento perso» (e «Collegamento ripreso» quando torna), con 404 la partita è chiusa.
// Ogni gioco ci mette solo le sue regole: cosa creare, quali azioni, come unire lo stato.
// Prova: tests/gioco-link.test.mjs.
import { telegramHaptic } from './haptic.js?v=c280753040';
import { MSG } from './messages.js?v=3be0dc6ab5';

// on: { nome(data) } per i messaggi dell'iframe; «racing» (conferma di chiusura) e «haptic» (vibrazione) li tiene la
// base. onLoad: cosa mandare quando la pagina del gioco è caricata (di solito i margini).
export function createGameFrame({
  tg,
  prefix,
  overlay,
  frame,
  enterFullscreen,
  safeInsets,
  on = {},
  onLoad
}) {
  const visible = () => !overlay.hidden;
  const post = (type, payload = {}) => {
    if (visible())
      frame.contentWindow?.postMessage({ type: prefix + ':' + type, ...payload }, location.origin);
  };
  const insets = (value = safeInsets(tg)) => post('insets', { insets: value });
  function show(url) {
    enterFullscreen();
    try {
      tg?.disableVerticalSwipes?.();
    } catch {}
    overlay.hidden = false;
    frame.src = url; // con la versione dell'app: page-version.js
    tg?.BackButton?.show();
  }
  // false se era già chiuso
  function hide() {
    if (!visible()) return false;
    overlay.hidden = true;
    frame.src = 'about:blank';
    tg?.BackButton?.hide();
    try {
      tg?.disableClosingConfirmation?.();
      // nella Lobby 3D resta spento: tirando giù un joystick Telegram ridurrebbe l'app (lobby3d.js, show)
      if (!document.querySelector('.l3d:not([hidden])')) tg?.enableVerticalSwipes?.();
    } catch {}
    return true;
  }
  frame.addEventListener('load', () => {
    if (!visible()) return;
    frame.focus();
    (onLoad || insets)();
  });
  window.addEventListener('message', event => {
    if (!visible() || event.origin !== location.origin || event.source !== frame.contentWindow) return;
    const data = event.data,
      type = typeof data?.type === 'string' ? data.type : '';
    if (!type.startsWith(prefix + ':')) return;
    const name = type.slice(prefix.length + 1);
    if (name === 'racing') {
      try {
        if (data.on) tg?.enableClosingConfirmation?.();
        else tg?.disableClosingConfirmation?.();
      } catch {}
    } else if (name === 'haptic') telegramHaptic(tg, data.kind, data.style);
    else if (Object.hasOwn(on, name)) on[name](data);
  });
  return { post, insets, show, hide, visible };
}

// url(stanza): l'indirizzo dello stato da chiedere; apply(stanza, risposta): la risposta arrivata, se si guarda ancora
// quella stanza; gone(stanza): partita chiusa (404); post: i messaggi «net» al gioco; away(): app ridotta a icona in
// Telegram, niente richieste (così il server vede che non ci sei).
export function createPoller({ request, every, url, apply, gone, post, away = () => false }) {
  let room = null,
    timer = 0,
    busy = false,
    failures = 0;
  async function tick() {
    const selected = room;
    if (!selected || document.hidden || away() || busy) return;
    busy = true;
    try {
      const result = await request(url(selected));
      if (failures >= 3) post('net', { lost: false, message: 'Collegamento ripreso.' });
      failures = 0;
      if (room === selected) await apply(selected, result);
    } catch (error) {
      if (room !== selected) return;
      if (error.status === 404) gone(selected);
      // dopo tre richieste fallite di fila si dice cosa succede (prima il gioco restava fermo senza dire niente)
      else if (++failures >= 3)
        post('net', {
          lost: true,
          message: error.status === 401 || error.status === 403 ? MSG.expired : 'Collegamento perso, riprovo…'
        });
    } finally {
      busy = false;
    }
  }
  return {
    start(selected) {
      clearInterval(timer);
      room = selected;
      failures = 0;
      timer = setInterval(tick, every);
    },
    stop() {
      clearInterval(timer);
      room = null;
    },
    tick
  };
}
