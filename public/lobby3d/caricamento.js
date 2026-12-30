// Quanto è caricata la Lobby 3D, per la schermata d'avvio (prima in lobby3d.js, 30 dicembre 2026: il file era a 14 byte
// dal tetto di 65 KB). Modelli e texture passano tutti dal gestore predefinito di three.js; finito tutto si preparano
// subito le luci di ogni sala, così aprendo la Lobby non scatta.
// - prepara: prepara le luci (luci.js); si chiama solo a file arrivati, quando la Lobby è costruita per intero;
// - stato: { compila: il telefono sa preparare i materiali in anticipo, luci: { fatti, totale }, film: è pronto (o non
//   ce n'è uno in proiezione) }.
import * as THREE from 'three';

const FILES_KEY = 'binottoland-lobby3d-file';

export function creaCaricamento({ prepara, stato }) {
  const loading = { done: 0, total: 0, idle: false, warm: false };
  const manager = THREE.DefaultLoadingManager;
  manager.onProgress = (_, done, total) => {
    loading.done = done;
    loading.total = total;
    loading.idle = false;
  };
  manager.onLoad = () => {
    loading.idle = true;
    setTimeout(
      () =>
        Promise.resolve(prepara()).finally(() => {
          loading.warm = true;
          rememberFiles();
        }),
      0
    );
  };
  // quanti file sono serviti l'ultima volta: il conto («3 di 66») resta fermo dall'inizio, invece di crescere man
  // mano che i file partono (prima la barra tornava indietro e poi si fermava)
  let lastFiles = 0;
  try {
    lastFiles = Number(localStorage.getItem(FILES_KEY)) || 0;
  } catch {}
  function rememberFiles() {
    if (manager.contati) return; // solo la prima Lobby della pagina: dopo i conti si sommano
    manager.contati = true;
    try {
      localStorage.setItem(FILES_KEY, String(loading.total));
    } catch {}
  }
  // i file partiti e non ancora arrivati: lo splash ne scrive uno (si aggancia una volta sola, anche se la
  // Lobby si ricrea tornando dalla Zona o dal Lunapark)
  if (!manager.inCorso) {
    const inCorso = (manager.inCorso = new Set()),
      start = manager.itemStart,
      end = manager.itemEnd;
    manager.itemStart = url => {
      inCorso.add(url);
      start(url);
    };
    manager.itemEnd = url => {
      inCorso.delete(url);
      end(url);
    };
  }
  // nome del file da mostrare: «balilla.glb» da «lobby3d/models/balilla.glb?v=…» (i pezzi interni dei modelli no)
  const fileName = url =>
    /^(blob|data):/.test(url) ? '' : decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() || '');

  // per lo splash: quanto è caricato, da 0 a 1. Il primo 10% è il codice (lo conta lo splash), poi modelli e
  // texture, le luci di tutte le sale preparate e il film del cinema se ce n'è uno in proiezione (la radio no: il
  // browser la fa suonare solo dopo il primo tocco). next: dove arriva la barra quando il passo in corso finisce
  // (lo splash ci si avvicina piano mentre aspetta, senza mai superarlo)
  return function loadingState() {
    const { compila, luci, film } = stato();
    const pending = manager.inCorso?.size || 0;
    const total = Math.max(loading.total, loading.done + pending, lastFiles);
    const models = loading.idle ? 1 : total ? Math.min(1, loading.done / total) : 0;
    const modelsNext = loading.idle
      ? 1
      : total
        ? Math.min(1, (loading.done + Math.max(1, pending)) / total)
        : 0.1;
    const lights = loading.warm || (loading.idle && !compila);
    // la preparazione delle sale avanza a pezzi (sale e immagini, luci.js): la barra la segue, così la schermata di
    // caricamento vede che si lavora ancora e aspetta (splash/intro.js)
    const lightsPart = lights
      ? 1
      : loading.idle && luci.totale
        ? Math.min(0.99, luci.fatti / luci.totale)
        : 0;
    const progress = 0.1 + models * 0.7 + lightsPart * 0.12 + (film ? 0.08 : 0);
    // cosa si sta caricando adesso, nello stesso ordine dei pezzi qui sopra
    // next = quanto è caricato più il peso del passo in corso (il film, se pronto, è già contato in progress)
    let step = '',
      next = 1;
    if (!loading.idle) {
      // il primo partito tra quelli non arrivati: gli ultimi partiti spesso aspettano ancora in coda
      const name = [...(manager.inCorso || [])].map(fileName).find(Boolean);
      step =
        'Modelli e immagini 3D' +
        (total ? ': ' + loading.done + ' di ' + total : '') +
        (name ? ' · ' + name : '');
      next = progress + (modelsNext - models) * 0.7;
    } else if (!lights) {
      step = 'Preparo le sale' + (luci.totale ? ': ' + luci.fatti + ' di ' + luci.totale : '');
      next = progress + 0.12 * (1 - lightsPart);
    } else if (!film) step = 'Preparo il film del cinema';
    return { progress, next, ready: loading.idle && lights && film, step };
  };
}
