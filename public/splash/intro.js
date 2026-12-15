import { scrittaVersione } from '../page-version.js?v=c4ea7ab270';

const splash = document.getElementById('playground-intro');
const info = document.getElementById('playground-info');
// il numero di versione sotto il titolo, preso da quello della pagina (#app-version, lo aggiorna ogni rilascio;
// 15 dicembre 2026, il proprietario: «scrivi sempre nello splash in piccolo il numero di versione»)
// («v1.1.19», e su staging «v1.1.19 dev»: page-version.js)
const versione = scrittaVersione();
const rigaVersione = document.getElementById('playground-version');
if (versione && rigaVersione) rigaVersione.textContent = versione;
// Splash di apertura: almeno 2 secondi. Se si entra nella Lobby 3D resta aperto mentre la Lobby si carica di
// nascosto (codice, modelli, luci di ogni sala, film del cinema) e la barra ne mostra l'avanzamento vero, scorrendo
// senza fermarsi (followLobby). Pronta, la
// Lobby si apre sotto lo splash, che si chiude 2 secondi dopo. Se dopo 25 secondi non è ancora pronta, lo splash
// aspetta finché la barra avanza (scelta del proprietario, 10 dicembre 2026, dall'analisi di Fable: sul telefono a 25
// secondi la preparazione delle sale era a metà e finiva mentre si camminava), al massimo 60 secondi; se la barra resta
// ferma 10 secondi si entra lo stesso. Il tasto «Vuoi giocare subito?» c'è sempre.
const duration = 2000;
const longest = 25000;
const longestMoving = 60000;
const stuck = 10000;
let timer;
let poll;
let frame; // disegno della barra, a ogni fotogramma
let opening = false;
let firstShow = true;

const artwork = Promise.allSettled([...splash.querySelectorAll('img')].map(image => image.decode?.()));

// barra di caricamento della Lobby 3D (sotto il testo dello splash)
const bar = document.createElement('div');
bar.className = 'bp-loading';
bar.hidden = true;
bar.innerHTML = '<span>Carico la Lobby…</span><i><b></b></i>';
bar.style.cssText =
  'margin-top:14px;display:grid;gap:6px;font:600 13px system-ui,sans-serif;color:rgba(255,255,255,.8)';
const track = bar.querySelector('i'),
  fill = bar.querySelector('b'),
  label = bar.querySelector('span');
track.style.cssText =
  'display:block;height:7px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden';
fill.style.cssText =
  'display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#ff3a4a,#ffd23f)';
// sotto la barra: cosa si sta caricando adesso, passo per passo
const step = document.createElement('small');
step.className = 'bp-step';
step.style.cssText =
  'min-height:1.3em;font:500 12px system-ui,sans-serif;color:rgba(255,255,255,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
bar.append(step);
// «Vuoi giocare subito?» (scelta del proprietario, 10 dicembre 2026): mentre la Lobby 3D si carica, un tasto porta
// subito alla Lobby 2D, solo per questa volta. La 3D e i giochi finiscono di caricarsi dietro; col tasto «Lobby 3D»
// ci si torna (club-3d.js, binottolandSubito2D). La volta dopo riparte la 3D.
const subito = document.createElement('button');
subito.type = 'button';
subito.hidden = true;
subito.innerHTML = 'Vuoi giocare subito? <b>Clicca qui</b>';
subito.style.cssText =
  'justify-self:start;margin-top:4px;padding:9px 14px;border-radius:10px;border:1px solid rgba(255,210,63,.7);background:rgba(255,210,63,.14);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer';
subito.onclick = () => {
  window.binottolandSubito2D = true;
  subito.hidden = true;
  fadeOut();
};
bar.append(subito);
(splash.querySelector('.bp-copy') || splash).append(bar);

// Passi dell'app. Prima che app.js parta si contano i suoi file precaricati (index.html) già arrivati, poi c'è lo
// script di Telegram; da lì in poi i passi li scrive app.js in window.binottolandAvvio (accesso e sala partite).
// (si leggono a ogni passo: questo file sta prima dell'elenco e può partire mentre la pagina non è ancora tutta letta)
const preloadLinks = () => [...document.querySelectorAll('link[rel=modulepreload]')].map(link => link.href);
try {
  performance.setResourceTimingBufferSize(2000); // con la Lobby 3D i file sono più dei 250 tenuti di solito
} catch {}
// file del codice arrivati: { done, total, arrived }
function codeFiles() {
  const arrived = new Set(performance.getEntriesByType('resource').map(entry => entry.name));
  const preloads = preloadLinks();
  return { done: preloads.filter(href => arrived.has(href)).length, total: preloads.length, arrived };
}
function appSteps() {
  const avvio = window.binottolandAvvio;
  if (avvio) return [avvio.accesso, avvio.sala];
  const { done, total, arrived } = codeFiles();
  if (!total) return ["Codice dell'app"];
  if (done < total) return ["Codice dell'app: " + done + ' di ' + total + ' file'];
  const telegram = document.querySelector('script[src*="telegram-web-app.js"]')?.src;
  if (telegram && !arrived.has(telegram)) return ['Script di Telegram'];
  return ["Avvio dell'app"];
}

// Accesso non riuscito (app aperta fuori da Telegram, utente non della community…): lo splash resta aperto e al posto
// della barra mostra il motivo, con "Riprova" (se si può) e "Apri in Telegram". Lo chiama l'app (app.js).
let accessError = false;
window.binottolandAccessError = (message, retry) => {
  accessError = true;
  clearTimeout(timer);
  clearInterval(poll);
  if (!splash.hasAttribute('open')) {
    if (typeof splash.showModal === 'function') splash.showModal();
    else splash.setAttribute('open', '');
  }
  bar.hidden = false;
  track.hidden = true;
  step.hidden = true;
  subito.hidden = true;
  label.hidden = false;
  label.textContent = message;
  label.style.color = '#ffb4a6';
  bar.querySelector('.bp-actions')?.remove();
  const actions = document.createElement('div');
  actions.className = 'bp-actions';
  actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:4px';
  const button = (text, onClick, href) => {
    const b = document.createElement(href ? 'a' : 'button');
    b.textContent = text;
    if (href) b.href = href;
    b.style.cssText =
      'padding:8px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font:600 13px system-ui,sans-serif;text-decoration:none;cursor:pointer';
    if (onClick)
      b.onclick = () => {
        accessError = false;
        track.hidden = false;
        step.hidden = false;
        label.style.color = '';
        label.textContent = 'Collegamento a Telegram…';
        actions.remove();
        onClick();
        followLobby(Date.now()); // riprova: lo splash torna ad aspettare la Lobby
      };
    actions.append(b);
  };
  if (retry) button('Riprova', retry);
  button('Apri in Telegram', null, 'https://t.me/checkmategame_bot?startapp');
  bar.append(actions);
};

function closeSplash() {
  if (accessError) return; // senza accesso lo splash resta, con il messaggio
  clearTimeout(timer);
  clearInterval(poll);
  cancelAnimationFrame(frame);
  if (typeof splash.close === 'function') splash.close();
  else splash.removeAttribute('open');
  document.documentElement.classList.remove('boot'); // finito l'avvio scuro: ora la pagina si vede
}
// chiuso in qualunque modo (anche con Esc): l'avvio scuro finisce
splash.addEventListener('close', () => document.documentElement.classList.remove('boot'));

// lo splash sfuma in 0,6 secondi (sulla Lobby 3D già aperta sotto, o sulla Lobby classica)
function fadeOut() {
  if (accessError) return; // senza accesso lo splash resta, con il messaggio
  clearInterval(poll);
  splash.style.transition = 'opacity .6s';
  splash.style.opacity = '0';
  setTimeout(() => {
    closeSplash();
    splash.style.opacity = '';
    splash.style.transition = '';
  }, 600);
}

function followLobby(started) {
  // la Lobby 3D si prepara solo per chi la usa: senza, lo splash fa i suoi 2 secondi e basta
  // Chi usa la 3D si legge subito qui (come fa l'app): il codice dell'app sul telefono può arrivare dopo qualche
  // secondo, e intanto lo splash deve aspettare invece di chiudersi sulla Lobby classica.
  let want3D = true;
  try {
    want3D = localStorage.getItem('binottoland-lobby3d') !== '0';
  } catch {}
  const state = () =>
    window.binottolandLobbyLoading?.() ?? (want3D ? { progress: 0, next: 0.1, ready: false } : null);
  let readyAt = null,
    lastSign = '',
    movedAt = 0;
  clearInterval(poll);
  // Barra che scorre sempre: «real» è quanto è davvero caricato, «next» dove arriva quando il passo in corso finisce.
  // A ogni fotogramma la barra raggiunge in fretta il valore vero e intanto avanza piano verso «next», sempre più
  // lenta, senza mai superarlo (né il 99% prima che la Lobby sia pronta); non torna mai indietro.
  let real = 0,
    next = 0,
    full = false,
    shown = 0,
    last = 0;
  cancelAnimationFrame(frame);
  const draw = time => {
    const dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
    last = time;
    if (!accessError && !track.hidden) {
      if (full) shown += (1 - shown) * (1 - Math.exp(-dt / 0.15));
      else {
        const cap = Math.min(0.99, Math.max(real, next));
        if (shown < real) shown += (real - shown) * (1 - Math.exp(-dt / 0.3)); // raggiunge il vero
        if (shown < cap) shown += (cap - shown) * (1 - Math.exp(-dt / 5)); // e intanto non si ferma
        shown = Math.min(shown, cap);
      }
      const percent = Math.floor(shown * 100 + (full ? 0.5 : 0));
      fill.style.width = shown * 100 + '%';
      label.textContent = full ? 'Lobby pronta' : 'Carico la Lobby… ' + percent + '%';
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  const tick = () => {
    if (accessError) return; // c'è il messaggio d'accesso: la barra non lo copre
    const now = Date.now() - started;
    const s = state();
    bar.hidden = false;
    step.textContent = [...appSteps(), s?.step].filter(Boolean).join(' · ');
    // Lobby classica: niente barra, solo i passi dell'app
    track.hidden = label.hidden = !s;
    if (!s) {
      // Lobby classica: almeno i soliti 2 secondi e finché l'app non è partita con l'accesso fatto (lo splash si apre
      // prima che il codice dell'app sia arrivato), poi si vede la pagina
      const avvio = window.binottolandAvvio;
      if ((now >= duration && avvio && !avvio.accesso) || now >= longest) fadeOut();
      return;
    }
    // il primo 10% è il codice: fino all'8% i file precaricati già arrivati, poi l'avvio della Lobby 3D
    const code = codeFiles();
    real = Math.max(s.progress, code.total ? (0.08 * code.done) / code.total : 0);
    next = s.next ?? real;
    full = s.ready;
    subito.hidden = s.ready;
    // si lavora ancora: la barra vera è salita o il passo scritto sotto è cambiato
    const sign = Math.floor(real * 1000) + '|' + step.textContent;
    if (sign !== lastSign) {
      lastSign = sign;
      movedAt = now;
    }
    // pronta: barra piena per 2 secondi, poi si entra
    if (s.ready) readyAt ??= now;
    if (readyAt !== null && now >= readyAt + 2000) fadeOut();
    else if (now >= longestMoving || (now >= longest && now - movedAt >= stuck)) closeSplash();
  };
  poll = setInterval(tick, 100);
  tick(); // la scritta c'è già quando lo splash si apre
}

async function showSplash() {
  if (opening || splash.hasAttribute('open')) return;
  opening = true;
  // On a slow connection, show the intro without holding the app for the image.
  await Promise.race([artwork, new Promise(resolve => setTimeout(resolve, 250))]);
  opening = false;
  clearTimeout(timer);
  if (typeof splash.showModal === 'function') splash.showModal();
  else splash.setAttribute('open', '');
  if (firstShow) {
    // all'apertura dell'app: lo splash aspetta la Lobby 3D
    firstShow = false;
    followLobby(Date.now());
  } else timer = setTimeout(fadeOut, duration); // riaperto dal tasto info: solo i 2 secondi
}

splash.addEventListener('cancel', () => {
  clearTimeout(timer);
  clearInterval(poll);
  cancelAnimationFrame(frame);
});
info.addEventListener('click', showSplash);
info.hidden = false;

if (document.hidden) {
  const startWhenVisible = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', startWhenVisible);
    showSplash();
  };
  document.addEventListener('visibilitychange', startWhenVisible);
} else {
  showSplash();
}
