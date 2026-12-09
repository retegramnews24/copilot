import { trace } from './debug-log.js?v=16c37bf5dd';
import { createZonaLink } from './zona-link.js?v=b8e8ed14d4';
import { safeInsets } from './safe-area.js?v=befb02b009';

export function createZoneBridge(kit) {
  const { $, clubAudio, err, makeLobby3D, sendPresence } = kit;
  // i margini del telefono e di Telegram, come per gli altri giochi (gioco-link.js; docs/tasti.md, P4 e P5)
  const sendInsets = () => {
    if (zoneOpen)
      $('zona-frame').contentWindow?.postMessage(
        { type: 'zona-insets', insets: safeInsets(window.Telegram?.WebApp) },
        location.origin
      );
  };
  for (const ev of ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'])
    window.Telegram?.WebApp?.onEvent?.(ev, sendInsets);
  addEventListener('resize', sendInsets);
  // Zona operativa (corridoio della sala giochi, public/lobby3d/corridor.js): in fondo la Lobby 3D si spegne davvero
  // (destroy: memoria e grafica liberate) e il gioco ha il telefono per sé. Uscendo se ne costruisce una nuova, si
  // aspetta che sia pronta e si riparte in fondo al corridoio. L'overlay (id «-overlay») tiene ferma la riapertura da sola.
  let zoneOpen = false;
  // la partita online della Zona: il collegamento autenticato resta qui (zona-link.js), la pagina del gioco usa postMessage
  const zonaLink = createZonaLink({ frame: () => $('zona-frame'), token: () => kit.sessionToken });
  function enterZone() {
    const status = $('zona-status'),
      frame = $('zona-frame');
    status.textContent = 'Spengo la Lobby…';
    status.hidden = false;
    frame.hidden = true;
    $('zona-overlay').hidden = false;
    const freed = kit.lobby3d?.destroy?.();
    kit.lobby3d = null;
    kit.lobby3dBack = Date.now();
    if (freed)
      trace(
        '3D',
        'Lobby spenta per la Zona operativa · geometrie ' +
          freed.before.geometries +
          '→' +
          freed.after.geometries +
          ' · texture ' +
          freed.before.textures +
          '→' +
          freed.after.textures
      );
    sendPresence();
    clubAudio();
    status.textContent = 'Carico la Zona operativa…';
    zoneOpen = true;
    frame.onload = () => {
      if (zoneOpen) {
        status.hidden = true;
        frame.hidden = false;
        sendInsets();
      }
    };
    frame.src = '/zona/index.html';
  }
  async function leaveZone() {
    if (!zoneOpen) return;
    zoneOpen = false;
    zonaLink.close();
    const status = $('zona-status'),
      frame = $('zona-frame');
    frame.onload = null;
    frame.src = 'about:blank';
    frame.hidden = true;
    status.textContent = 'Riaccendo la Lobby…';
    status.hidden = false;
    try {
      await makeLobby3D();
      kit.lobby3d.fromZone();
      for (const t0 = Date.now(); !kit.lobby3d.loading().ready && Date.now() - t0 < 20000;)
        await new Promise(r => setTimeout(r, 200));
      kit.lobby3d.show();
    } catch (e) {
      err('Lobby 3D: ' + e.message);
    }
    $('zona-overlay').hidden = true;
    kit.lobby3dBack = Date.now();
    kit.lobby3dIdle = 0;
    sendPresence();
    clubAudio();
  }
  addEventListener('message', e => {
    if (
      e.origin === location.origin &&
      e.data?.type === 'zona-exit' &&
      e.source === $('zona-frame').contentWindow
    )
      leaveZone();
  });
  return { enterZone };
}
