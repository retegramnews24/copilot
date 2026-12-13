// Sonno e risveglio della Lobby 3D (prima in lobby3d.js, 13 dicembre 2026: il file era oltre il tetto di 65 KB).
// App nascosta, o mini app ridotta a icona in Telegram (sleep/wake chiamati da app.js): niente disegno, niente film.
// Addormentata da Telegram ma qualcuno tocca o preme un tasto: chiaramente la mini app è davanti, si riparte.
// film: lo stato del film (film.asleep); ferma/riparti: il giro dei fotogrammi di lobby3d.js.
export function creaSonno({ app, film, quietProjection, playProjection, resetMovement, syncTransport, ferma, riparti }) {
  function sleep() {
    app.clubStream?.(null);
    quietProjection();
    playProjection(null);
    resetMovement();
    ferma();
  }
  function wake() {
    if (document.hidden || film.asleep) return;
    playProjection(app.projection?.());
    syncTransport(true);
    riparti();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  const rouse = () => {
    if (film.asleep && !document.hidden) {
      film.asleep = false;
      wake();
      app.awake?.();
    }
  };
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, rouse, true);
  return { sleep, wake };
}
