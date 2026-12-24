import { setPayGate, markCoinButtons } from './games-catalog.js?v=c3d59ede84';
import { COIN_GAMES, INSERT_COIN } from './coin-games.js?v=8eefaeaccc';
import { createCommandLine } from './riga-comando.js?v=dbeae0d423';

export function createWallet(kit) {
  const { $, request, tg } = kit;
  // riga di comando dell'amministratore (tasto `, docs/riga-di-comando.md): la risposta del server arriva col saldo
  const commandLine = createCommandLine({ me: () => kit.me?.(), send: m => kit.send?.(m) === true });
  // portafoglio (club-wallet.js, docs/gettoni.md): saldo in BTN e gettoni, l'ultimo arrivato dal server
  let walletState = null;
  // sempre in vista anche qui (scelta del proprietario): quanti BTN e gettoni hai, in cima alla pagina Giochi
  const gamesWallet = document.createElement('p');
  gamesWallet.id = 'games-wallet';
  gamesWallet.className = 'hint';
  $('page-games')?.prepend(gamesWallet);
  function showWallet() {
    gamesWallet.textContent = Number.isInteger(walletState?.btn)
      ? 'Saldo: ' +
        walletState.btn +
        ' BTN · ' +
        (walletState.gettoni | 0) +
        ' gettoni' +
        (walletState.lega ? ' · Lega Giochi ✓' : '')
      : 'Saldo in arrivo…';
  }
  function setWallet(w) {
    walletState = w;
    showWallet();
    kit.lobby3d?.wallet?.(w);
    if (w?.regalo) showGift(w.regalo);
    if (w?.comando) commandLine.risposta(w.comando);
  }
  // Regalo di ogni giorno (club-wallet.js, giftDaily; testo scelto dal proprietario il 7 dicembre 2026): la finestra
  // si apre col saldo che porta il regalo da leggere; con OK il server lo segna come visto e non torna più
  let giftOpen = null;
  function showGift(g) {
    if (giftOpen === g.giorno) return;
    giftOpen = g.giorno;
    const me = kit.me?.() || {};
    const who = me.username ? '@' + me.username : me.name || 'amico';
    const d = document.createElement('dialog');
    d.className = 'regalo-giorno';
    d.setAttribute('aria-labelledby', 'regalo-titolo');
    d.style.cssText =
      'max-width:min(400px,90vw);border:1px solid #c9a24a;border-radius:16px;padding:20px 20px 16px;background:#1d1626;color:#f6eedc;font:16px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px #000a';
    const h = document.createElement('h2');
    h.id = 'regalo-titolo';
    h.style.cssText = 'margin:0 0 12px;font-size:20px';
    h.textContent = 'Ciao ' + who + '! 👋';
    const lines = [
      'Grazie di essere passato anche oggi da Binottoland 💛',
      '🎁 Ti abbiamo messo da parte ' +
        g.btn +
        ' BTN: li ritiri alla cassa, la macchinetta del cambio in Lobby, sempre nel solito posto.',
      '🎰 🎡 🎬 🎲 Divertiti con tutte le attrazioni: sala giochi, Lunapark, cinema, tavoli e tutti i giochi del circolo.',
      'A domani!'
    ].map(t => {
      const p = document.createElement('p');
      p.style.margin = '0 0 10px';
      p.textContent = t;
      return p;
    });
    const ok = document.createElement('button');
    ok.textContent = 'OK';
    ok.style.cssText =
      'display:block;margin:14px auto 0;min-width:120px;padding:9px 18px;border:0;border-radius:10px;background:#c9a24a;color:#1d1626;font:700 16px system-ui,sans-serif;cursor:pointer';
    const close = () => {
      kit.send?.({ type: 'wallet-regalo-visto' });
      d.close();
      d.remove();
    };
    ok.onclick = close;
    d.oncancel = e => {
      e.preventDefault();
      close();
    };
    d.append(h, ...lines, ok);
    document.body.append(d);
    if (document.pointerLockElement) document.exitPointerLock?.();
    d.showModal();
    ok.focus();
  }
  // porta segreta della sala sicurezza (Lobby 3D): lo stato vero arriva con l'elenco della Lobby; n cambia a ogni elenco
  let secretDoorState = null;
  // Birzebugia: chi la guida e il suo ultimo stato, decisi dal server (lobby-hub.js, catPick); null = server vecchio
  let catInfo = null;
  function setCatInfo(c) {
    if (c && typeof c === 'object')
      catInfo = { g: c.g == null ? null : String(c.g), s: c.s || catInfo?.s || null };
  }
  // sala poker (docs/poker.md): luci, caminetto e musica, uno stato solo dal server; n cambia a ogni elenco
  let salaPokerState = null;
  function setSecretDoor(data) {
    if (typeof data?.secretDoor === 'boolean')
      secretDoorState = { open: data.secretDoor, n: (secretDoorState?.n || 0) + 1 };
    if (data?.salaPoker && typeof data.salaPoker === 'object')
      salaPokerState = { ...data.salaPoker, n: (salaPokerState?.n || 0) + 1 };
    // valori base delle luci della Lobby 3D salvati sul server (pannello-luci.js); valori null = quelli del file
    if (data && 'luciBase' in data)
      luciBaseState = data.luciBase && typeof data.luciBase === 'object' ? data.luciBase : { valori: null };
    // fila del barman: con l'ora del server e quella di qui, per sapere che ora è sul server (club-bar.js)
    if (data?.bar && Array.isArray(data.bar.ordini))
      barState = { ...data.bar, qui: Date.now(), n: (barState?.n || 0) + 1 };
  }
  let barState = null;
  let luciBaseState = null;
  // risposta di /api/pay: il saldo vero, solo se c'è davvero
  function paidWallet(w) {
    if (Number.isInteger(w?.btn) && Number.isInteger(w?.gettoni)) setWallet(w);
  }
  showWallet();
  // pagina Giochi: i giochi a gettone pagano anche qui (1 gettone, scritto sui tasti); senza gettoni non partono
  setPayGate(key => {
    if (!COIN_GAMES.includes(key)) return true;
    if (!((walletState?.gettoni | 0) > 0)) {
      const m = Number.isInteger(walletState?.btn)
        ? INSERT_COIN + ' (Lobby 3D)'
        : 'Saldo in arrivo… riprova tra un attimo';
      gamesWallet.textContent = m;
      gamesWallet.scrollIntoView?.({ block: 'nearest' });
      setTimeout(showWallet, 5000);
      tg?.showAlert?.(m);
      return false;
    }
    // il gettone lo scala il server con una richiesta normale (prima passava dal collegamento della Lobby, che fuori
    // dalla 3D lo ignorava: analisi Fable, area 12, M3); il saldo vero arriva con la risposta
    setWallet({ ...walletState, gettoni: walletState.gettoni - 1 });
    request('/api/pay', { type: 'wallet-play', game: key, ref: Date.now() })
      .then(paidWallet)
      .catch(() => {});
    return true;
  });
  markCoinButtons(key => COIN_GAMES.includes(key));
  return {
    commandLine, // anche la zona Terminale del pannello di amministrazione (lobby3d/pannello-admin.js)
    paidWallet,
    setCatInfo,
    setSecretDoor,
    setWallet,
    inLega: () => !walletState || !!walletState.lega, // saldo non ancora arrivato: decide il server
    get catInfo() {
      return catInfo;
    },
    set catInfo(v) {
      catInfo = v;
    },
    get secretDoorState() {
      return secretDoorState;
    },
    get salaPokerState() {
      return salaPokerState;
    },
    get barState() {
      return barState;
    },
    get luciBaseState() {
      return luciBaseState;
    },
    set secretDoorState(v) {
      secretDoorState = v;
    },
    get walletState() {
      return walletState;
    },
    set walletState(v) {
      walletState = v;
    }
  };
}
