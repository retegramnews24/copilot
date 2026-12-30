// Scrivere nella pagina solo quando cambia qualcosa (19 dicembre 2026, docs/prestazioni.md, «Giro 5»). Ogni
// «el.hidden = …» o testo riscritto, anche uguale a prima, fa registrare un cambio alla pagina e ricalcolare gli stili:
// fatto a ogni fotogramma (joystick, tasto azione, tasti del poker, guida di Binotto GT) col processore rallentato 4
// volte nei DevTools era il 15% del tempo della pagina.
export function vedi(el, nascosto) {
  if (el && el.hidden !== nascosto) el.hidden = nascosto;
}
export function scrivi(el, testo) {
  if (el && el.textContent !== testo) el.textContent = testo;
}
// Uno schermo che si anima da sé si ridisegna solo se si vede (30 dicembre 2026, docs/prestazioni.md, «Giro 4 dell'Area 16»).
// guardato(pezzo) restituisce una domanda: dall'ultima volta che l'ho chiesto, three.js l'ha disegnato? Conta tutto:
// inquadratura, porte (portali.js), specchi. All'inizio sì, così il primo disegno si fa comunque.
export function guardato(pezzo) {
  let si = true;
  const prima = pezzo.onBeforeRender;
  pezzo.onBeforeRender = function (...a) {
    si = true;
    prima.apply(this, a);
  };
  return () => {
    const era = si;
    si = false;
    return era;
  };
}
