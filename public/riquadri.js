// L'app ridotta a icona o coperta dentro Telegram («deactivated»): la pagina resta visibile per il browser, quindi i
// giochi nei riquadri non se ne accorgevano (docs/prestazioni.md, «Giro 6 dell'Area 16»). Qui si fa sapere a ogni
// riquadro come se la pagina fosse nascosta: chi sa mettersi in pausa o tacere lo fa. Il Cinema no: si continua a sentire.
export function avvisaRiquadri(via, tornato) {
  for (const f of document.querySelectorAll('iframe')) {
    if (f.id === 'cinema-frame' || !f.getAttribute('src')) continue;
    try {
      const doc = f.contentDocument,
        w = f.contentWindow;
      if (!doc || Object.hasOwn(doc, 'hidden') === via) continue;
      if (via) {
        Object.defineProperty(doc, 'hidden', { configurable: true, get: () => true });
        // un tocco nel gioco vuol dire che si è tornati, anche se Telegram non lo dice
        for (const tipo of ['pointerdown', 'keydown', 'focus'])
          w.addEventListener(tipo, tornato, { once: true, capture: true });
      } else delete doc.hidden;
      doc.dispatchEvent(new w.Event('visibilitychange'));
    } catch {} // pagina di un altro sito: non si tocca
  }
}
