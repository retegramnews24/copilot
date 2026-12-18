// Lettore dei canali della pagina del cinema, da solo in una pagina: la sala cinema della Lobby 3D (lobby3d/film.js)
// lo mette in un riquadro sullo schermo e lo comanda da fuori con window.binottolandLettore. Il canale parte con
// playStream, lo stesso codice della pagina del cinema; volume, pausa e posizione li regola la Lobby sul video.
import { playStream } from './media.js?v=fb632c8b95';

const video = document.getElementById('video');
let hls = null,
  failed = null,
  bassa = false;

// Qualità bassa quando il personaggio è lontano dal cinema (scelta del proprietario, 17 dicembre 2026: il film non si
// ferma, così l'ologramma della sala giochi resta acceso, ma consuma meno): hls.js resta sul livello più leggero del
// canale. Vale solo coi canali a più livelli letti da hls.js (il lettore di iPhone e Safari sceglie da solo).
function qualita(b) {
  bassa = !!b;
  if (hls) hls.autoLevelCapping = bassa ? 0 : -1;
}

function stop() {
  hls?.destroy();
  hls = null;
  failed = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
}

// Le immagini del film servono anche all'ologramma della sala giochi (lobby3d/ologramma.js): un video da un altro sito
// si può leggere solo se è aperto «con permesso» (crossOrigin) e il sito lo concede. Si prova prima così; se il sito
// non lo concede il video va in errore prima di partire e si riapre senza permesso (si vede al cinema, l'ologramma
// scrive «NON DISPONIBILE»). hls.js scarica da sé i pezzi e il suo video si legge sempre.
let conPermesso = false,
  partito = false,
  ultimo = null;

function play(url, options = {}, permesso = true) {
  stop();
  failed = options.failed || null;
  ultimo = { url, options };
  conPermesso = permesso;
  partito = false;
  if (permesso) video.crossOrigin = 'anonymous';
  else video.removeAttribute('crossorigin');
  const start = () =>
    video.play().catch(() => {
      // senza un tocco dentro il riquadro il browser può rifiutare il suono: si parte muti, la Lobby lo riaccende
      video.muted = true;
      video.play().catch(() => {});
    });
  hls = playStream(video, url, { started: options.autoplay === false ? null : start, failed: data => failed?.(data?.details) });
  qualita(bassa);
}

video.addEventListener('loadeddata', () => (partito = true));
// lettore del browser (iPhone, Safari): un errore del video vale come resa, salvo il primo tentativo col permesso
video.addEventListener('error', () => {
  if (hls || !video.getAttribute('src')) return;
  if (conPermesso && !partito && ultimo) return play(ultimo.url, ultimo.options, false);
  failed?.(video.error?.message || 'errore del video');
});

window.binottolandLettore = {
  video,
  play,
  stop,
  qualita,
  live: () => hls?.latestLevelDetails?.live ?? !Number.isFinite(video.duration)
};
