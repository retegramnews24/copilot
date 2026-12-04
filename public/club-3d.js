// Avvio della Lobby 3D (public/lobby3d/): è la Lobby principale. Lavagna = Settings, bacheca = chat, avvisi e classifica,
// tavoli = Biliardo, cabinati = giochi arcade: apre le schermate che ci sono già e torna da sola quando le chiudi.
// Il tasto "Lobby classica" passa al 2D: la scelta (2D o 3D) resta ricordata su questo telefono in ogni caso,
// anche entrando e uscendo dai giochi. Chiave: '0' = 2D; assente o '1' = 3D.
// Qui: preparazione (anche durante lo splash), apertura, riapertura da sola quando la Lobby è libera. Cosa collega la
// 3D al resto dell'app (kit.options) resta in app.js; la 3D vive in kit.lobby3d (la spengono anche Zona e Lunapark).
const KEY = 'binottoland-lobby3d';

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
    gameSeen = false,
    importProgress = 0;
  const want3D = () => {
    if (failed) return false;
    try {
      return localStorage.getItem(KEY) !== '0';
    } catch {
      return true;
    }
  };
  const lobbyIdle = () =>
    !$('page-game').hidden &&
    !$('lobby').hidden &&
    ![...document.querySelectorAll('[id$="-overlay"]')].some(o => !o.hidden) &&
    $('game-sheet')?.hidden !== false &&
    !document.querySelector('dialog[open]');
  const pageFree = () =>
    !$('page-game').hidden &&
    !$('lobby').hidden &&
    ![...document.querySelectorAll('[id$="-overlay"]')].some(o => !o.hidden) &&
    $('game-sheet')?.hidden !== false;
  // la Lobby 3D si prepara (modelli, texture, luci) anche nascosta: parte già durante lo splash, poi si mostra
  async function makeLobby3D() {
    try {
      if (!kit.lobby3d) {
        const m = await import('./lobby3d/lobby3d.js?v=4e89bcb3c5');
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
    const s = kit.lobby3d?.loading?.() ?? {
      progress: importProgress,
      ready: false,
      step: 'Codice della Lobby 3D'
    };
    if (s.ready && !kit.lobby3d.active && pageFree()) openLobby3D().catch(() => {});
    const ready = s.ready && !!kit.lobby3d?.active;
    return { progress: s.progress, ready, step: s.step || (ready ? '' : 'Apro la Lobby') };
  };
  if (want3D()) {
    const t0 = Date.now(),
      tick = setInterval(() => {
        importProgress = Math.min(0.12, (Date.now() - t0) / 25000);
        if (kit.lobby3d) clearInterval(tick);
      }, 200);
    makeLobby3D().catch(() => {});
  }
  // avvio scuro (classe boot): finisce quando la 3D è aperta, scegliendo il 2D, o al massimo dopo 26 secondi
  setTimeout(() => document.documentElement.classList.remove('boot'), 26000);
  $('lobby3d-open').onclick = () => {
    failed = false;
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
