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
