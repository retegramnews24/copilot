// Avvio della Lobby 3D (public/lobby3d/): è la Lobby principale. Lavagna = Settings, bacheca = chat, avvisi e classifica,
// tavoli = Biliardo, cabinati = giochi arcade: apre le schermate che ci sono già e torna da sola quando le chiudi.
// Il tasto "Lobby classica" passa al 2D: la scelta (2D o 3D) resta ricordata su questo telefono in ogni caso,
// anche entrando e uscendo dai giochi. Chiave: '0' = 2D; assente o '1' = 3D.
// Qui: preparazione (anche durante lo splash), apertura, riapertura da sola quando la Lobby è libera. Cosa collega la
// 3D al resto dell'app (kit.options) resta in app.js; la 3D vive in kit.lobby3d (la spengono anche Zona e Lunapark).
import { GIOCHI_FILE, PISTE_FILE, SALE_PESANTI } from './giochi-avvio.js?v=fcb407f83b';
const KEY = 'binottoland-lobby3d';

// File dei giochi all'avvio (scelta del proprietario, 10 dicembre 2026: «tutto deve caricare all'inizio tranne Zona e
// Lunapark», e la schermata di caricamento li aspetta): si scaricano subito, quattro alla volta, insieme alla Lobby 3D;
// aprendo un gioco il browser li ha già (scripts/giochi-avvio.mjs scrive l'elenco). Un file che non arriva non ferma
// niente: si scaricherà quando il gioco si apre.
// Quelli già chiesti dalla pagina (i moduli precaricati di index.html) non si chiedono due volte.
const giaChiesti = new Set([...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href));
const giochiFile = GIOCHI_FILE.filter(u => !giaChiesti.has(new URL(u, location.href).href));
const giochi = { fatti: 0, totale: giochiFile.length };
{
  const coda = giochiFile;
  const lavora = async () => {
    while (coda.length) {
      const indirizzo = coda.shift();
      try {
        await (await fetch(indirizzo)).arrayBuffer();
      } catch {}
      giochi.fatti++;
    }
  };
  for (let i = 0; i < 4; i++) lavora();
}

// Uno alla volta, piano, fermandosi con l'app nascosta. Il browser li tiene da parte per quando servono.
async function scaricaPiano(indirizzi) {
  for (const indirizzo of indirizzi) {
    while (document.hidden) await new Promise(r => setTimeout(r, 2000));
    try {
      await (await fetch(indirizzo, { priority: 'low' })).arrayBuffer();
    } catch {}
  }
}
// «risparmio dati» o rete lentissima: niente scaricamenti in anticipo, ogni gioco prende il suo quando si apre
const reteStretta = () =>
  !!navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || '');

// File di una pista sola (scelta del proprietario, 30 dicembre 2026: «piste fuori dalla barra»): la schermata di
// caricamento non li aspetta. Partono quando si è chiusa e i file dei giochi sono arrivati, anche nella Lobby classica.
// Se si apre una pista prima che siano arrivati, il gioco li chiede da sé come sempre.
const piste = new Promise(fatto => {
  if (reteStretta()) return fatto();
  const giro = setInterval(() => {
    if (giochi.fatti < giochi.totale || document.getElementById('playground-intro')?.open) return;
    clearInterval(giro);
    scaricaPiano(PISTE_FILE).then(fatto);
  }, 1000);
});

// Zona e Lunapark (docs/prestazioni.md, proposta 4; scelta del proprietario, 12 dicembre 2026): si scaricano piano,
// un file alla volta, solo dopo che i file dei giochi e delle piste sono arrivati e la Lobby 3D è aperta da 15 secondi,
// con l'app in primo piano e senza «risparmio dati». Così entrando il browser li ha già. Non fanno aspettare niente; si fermano con
// l'app nascosta e riprendono dopo.
function precaricaSalePesanti(lobbyAperta) {
  if (reteStretta()) return;
  let apertaDa = 0,
    pistePronte = false;
  piste.then(() => (pistePronte = true));
  const giro = setInterval(() => {
    if (!pistePronte || document.hidden || !lobbyAperta()) {
      apertaDa = 0;
      return;
    }
    if (!apertaDa) apertaDa = Date.now();
    if (Date.now() - apertaDa < 15000) return;
    clearInterval(giro);
    scaricaPiano(SALE_PESANTI);
  }, 1000);
}

export function createClub3D(kit) {
  const { $, err, trace } = kit;
  // la 3D non è partita su questo telefono (WebGL assente o rotto): per questa sessione si resta nella Lobby classica,
  // senza riprovare da soli ogni secondo (si riprova solo dal tasto «Lobby 3D»)
  let failed = false;
  try {
    failed = sessionStorage.getItem('binottoland-3d-failed') === '1';
  } catch {}
  // back: quando si è appena usciti dalla 3D (per un gioco, la Zona, il parco); idle: controlli tranquilli di fila
  let back = 0,
    idle = 0,
    fromGame = false,
    gameSeen = false;
  const want3D = () => {
    // «Vuoi giocare subito?» nello splash (splash/intro.js): per questa volta si resta nella 2D finché non si preme
    // «Lobby 3D»; la 3D intanto finisce di caricarsi
    if (failed || window.binottolandSubito2D) return false;
    try {
      return localStorage.getItem(KEY) !== '0';
    } catch {
      return true;
    }
  };
  // le finestre della pagina (creazione del tavolo, Golf, patta): finché sono aperte la Lobby non è libera. Prima, entrando
  // in un gioco da tavolo dalla 3D, la scheda «crea il tavolo» restava sotto la 3D che si riapriva da sola (14 dicembre 2026)
  const modalOpen = () => !!document.querySelector('.modal-backdrop:not([hidden])');
  const lobbyIdle = () =>
    !$('page-game').hidden &&
    !$('lobby').hidden &&
    ![...document.querySelectorAll('[id$="-overlay"]')].some(o => !o.hidden) &&
    $('game-sheet')?.hidden !== false &&
    !modalOpen() &&
    !document.querySelector('dialog[open]');
  const pageFree = () =>
    !$('page-game').hidden &&
    !$('lobby').hidden &&
    ![...document.querySelectorAll('[id$="-overlay"]')].some(o => !o.hidden) &&
    $('game-sheet')?.hidden !== false &&
    !modalOpen();
  // la Lobby 3D si prepara (modelli, texture, luci) anche nascosta: parte già durante lo splash, poi si mostra
  async function makeLobby3D() {
    try {
      if (!kit.lobby3d) {
        const m = await import('./lobby3d/lobby3d.js?v=6d5a8bf034');
        if (!kit.lobby3d) kit.lobby3d = m.createLobby3D(kit.options());
      }
      return kit.lobby3d;
    } catch (e) {
      failed = true;
      try {
        sessionStorage.setItem('binottoland-3d-failed', '1');
      } catch {}
      document.documentElement.classList.remove('boot');
      trace('3D', 'Lobby 3D non disponibile: ' + e.message);
      throw e;
    }
  }
  async function openLobby3D() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {}
    const recent = Date.now() - kit.errAt() < 10000 ? $('error').textContent : '';
    await makeLobby3D();
    kit.lobby3d.show();
    if (recent) kit.lobby3d.notice?.(recent);
    document.documentElement.classList.remove('boot');
  }
  const reopen = () => openLobby3D().catch(e => err('Lobby 3D: ' + e.message));
  // splash: legge quanto manca al caricamento della Lobby 3D (null se non si usa la 3D)
  // pronta = caricata e già aperta (sotto lo splash): così finito lo splash si è subito dentro, senza altre attese
  window.binottolandLobbyLoading = () => {
    if (!want3D() || kit.accessFailed()) return null;
    // step: cosa si sta caricando adesso (lo splash lo scrive sotto la barra)
    // senza Lobby ancora: il primo 10% lo riempie lo splash contando i file del codice arrivati
    const s = kit.lobby3d?.loading?.() ?? {
      progress: 0,
      next: 0.1,
      ready: false,
      step: 'Codice della Lobby 3D'
    };
    if (s.ready && !kit.lobby3d.active && pageFree()) openLobby3D().catch(() => {});
    // la Lobby vale l'85% della barra, i file dei giochi il resto; pronta quando ci sono tutti e due
    const g = giochi.totale ? giochi.fatti / giochi.totale : 1,
      giochiPronti = giochi.fatti >= giochi.totale;
    const ready = s.ready && !!kit.lobby3d?.active && giochiPronti;
    const step =
      s.step ||
      (!giochiPronti
        ? 'File dei giochi: ' + giochi.fatti + ' di ' + giochi.totale
        : ready
          ? ''
          : 'Apro la Lobby');
    return {
      progress: s.progress * 0.85 + g * 0.15,
      next: Math.min(1, s.next * 0.85 + Math.min(1, g + 4 / Math.max(1, giochi.totale)) * 0.15),
      ready,
      step
    };
  };
  if (want3D()) makeLobby3D().catch(() => {});
  precaricaSalePesanti(() => !!kit.lobby3d?.active);
  // avvio scuro (classe boot): finisce quando la 3D è aperta, scegliendo il 2D, o al massimo dopo 61 secondi (lo splash
  // aspetta la Lobby al massimo 60 secondi se la barra avanza: splash/intro.js)
  setTimeout(() => document.documentElement.classList.remove('boot'), 61000);
  $('lobby3d-open').onclick = () => {
    failed = false;
    window.binottolandSubito2D = false;
    try {
      sessionStorage.removeItem('binottoland-3d-failed');
    } catch {}
    reopen();
  };
  // In 3D: ogni volta che la Lobby è libera (all'avvio dopo lo splash, uscendo da un gioco, tornando da Settings o
  // da Giochi) dopo due controlli tranquilli la 3D si riapre da sola. Appena aperto un gioco si aspetta un attimo.
  // la 3D non si riapre da sola sopra un errore appena mostrato: prima lo copriva dopo un secondo e mezzo
  // uscendo da un gioco aperto dalla 3D si torna SUBITO nella 3D (scelta del proprietario): prima si vedeva la Lobby
  // classica per un paio di secondi, finché il controllo qui sotto non la riapriva. Si guarda quando una pagina o un
  // riquadro di gioco si chiude (attributo hidden), e si riapre appena la Lobby è libera.
  // (solo dopo aver visto il gioco aperto: mentre si apre la Lobby è ancora libera)
  new MutationObserver(() => {
    if (!fromGame) return;
    if (!lobbyIdle()) {
      gameSeen = true;
      return;
    }
    if (gameSeen && want3D() && kit.lobby3d && !kit.lobby3d.active && !document.hidden) {
      fromGame = gameSeen = false;
      idle = 0;
      reopen();
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  setInterval(() => {
    // «Vuoi giocare subito?» premuto quando la 3D era già aperta sotto lo splash: si torna alla 2D
    if (window.binottolandSubito2D && kit.lobby3d?.active) kit.lobby3d.hide();
    if (
      !want3D() ||
      kit.lobby3d?.active ||
      document.hidden ||
      Date.now() - back < 2500 ||
      Date.now() - kit.errAt() < 4000
    )
      return;
    idle = lobbyIdle() ? idle + 1 : 0;
    if (idle >= 2) {
      idle = 0;
      reopen();
    }
  }, 700);
  // Esc dalle Impostazioni (e dalle loro pagine: informazioni, archivio, debug) o dalla pagina Giochi torna subito
  // nella Lobby 3D, se la si usa (17 dicembre 2026, il proprietario: «quando si entra su impostazioni si possa tornare
  // in lobby 3d semplicemente con esc»). Con una finestra aperta Esc chiude prima quella.
  const PAGINE_ESC = ['page-settings', 'page-info', 'page-archive', 'page-debug', 'page-games'];
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || !want3D() || !kit.lobby3d || kit.lobby3d.active) return;
    if (document.querySelector('dialog[open]') || modalOpen()) return;
    if (!PAGINE_ESC.some(id => $(id) && !$(id).hidden)) return;
    e.preventDefault();
    $('tab-game')?.click();
    idle = 0;
    reopen();
  });
  // pagine di prova dell'anteprima: la Lobby 3D dalla Console (per provare l'Esc qui sopra senza camminare)
  if (location.pathname.includes('/_prova')) window.club3dProva = { lobby: () => kit.lobby3d };
  return {
    makeLobby3D,
    // la 3D si chiude per aprire qualcosa sopra (avviso «Entra», gioco da un cabinato): si aspetta prima di riaprirla
    leave() {
      back = Date.now();
      idle = 0;
    },
    // gioco aperto dalla 3D: alla chiusura si torna subito nella 3D
    launched() {
      back = Date.now();
      idle = 0;
      fromGame = true;
      gameSeen = !lobbyIdle();
    },
    // tasto «Lobby classica»
    exit() {
      back = 0;
      try {
        localStorage.setItem(KEY, '0');
      } catch {}
      document.documentElement.classList.remove('boot');
    },
    get back() {
      return back;
    },
    set back(v) {
      back = v;
    },
    get idle() {
      return idle;
    },
    set idle(v) {
      idle = v;
    }
  };
}
