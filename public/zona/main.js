// Zona Operativa: la pagina parte nel poligono di tiro (zona.js, da soli) oppure, con ?online, nella partita online
// sul deserto (online.js). Si passa dall'uno all'altro ricaricando la pagina, così in memoria c'è una mappa sola.
import { applyInsets } from '../safe-area.js?v=befb02b009';

// margini del telefono e di Telegram mandati dall'app (zona-ponte.js): li usa zona.css (--z-*); prima la Zona
// conosceva solo env() e a schermo intero «☰» finiva sotto i tasti di Telegram (docs/tasti.md, P4 e P5)
addEventListener('message', e => {
  if (e.origin === location.origin && e.source === parent && e.data?.type === 'zona-insets')
    applyInsets(document.documentElement, e.data.insets);
});
if (new URLSearchParams(location.search).has('online')) import('./online.js?v=7a81099dfd');
else import('./zona.js?v=2d8043e0da');
