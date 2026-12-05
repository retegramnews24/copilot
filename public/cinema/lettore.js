// Lettore dei canali della pagina del cinema, da solo in una pagina: la sala cinema della Lobby 3D (lobby3d/film.js)
// lo mette in un riquadro sullo schermo e lo comanda da fuori con window.binottolandLettore. Il canale parte con
// playStream, lo stesso codice della pagina del cinema; volume, pausa e posizione li regola la Lobby sul video.
import { playStream } from './media.js?v=fb632c8b95';

const video = document.getElementById('video');
let hls = null,
  failed = null;

function stop() {
  hls?.destroy();
  hls = null;
  failed = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

function play(url, options = {}) {
  stop();
  failed = options.failed || null;
  const start = () =>
    video.play().catch(() => {
      // senza un tocco dentro il riquadro il browser può rifiutare il suono: si parte muti, la Lobby lo riaccende
      video.muted = true;
      video.play().catch(() => {});
    });
  hls = playStream(video, url, { started: options.autoplay === false ? null : start, failed: data => failed?.(data?.details) });
}

// lettore del browser (iPhone, Safari): un errore del video vale come resa
video.addEventListener('error', () => {
  if (!hls && video.getAttribute('src')) failed?.(video.error?.message || 'errore del video');
});

window.binottolandLettore = {
  video,
  play,
  stop,
  live: () => hls?.latestLevelDetails?.live ?? !Number.isFinite(video.duration)
};
