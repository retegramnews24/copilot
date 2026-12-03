import { setPayGate, markCoinButtons } from './games-catalog.js?v=a684bcc034';
import { COIN_GAMES, INSERT_COIN } from './coin-games.js?v=4614cc3253';

export function createWallet(kit) {
  const { $, request, tg } = kit;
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
  }
  // porta segreta della sala sicurezza (Lobby 3D): lo stato vero arriva con l'elenco della Lobby; n cambia a ogni elenco
  let secretDoorState = null;
  // Birzebugia: chi la guida e il suo ultimo stato, decisi dal server (lobby-hub.js, catPick); null = server vecchio
  let catInfo = null;
  function setCatInfo(c) {
    if (c && typeof c === 'object')
      catInfo = { g: c.g == null ? null : String(c.g), s: c.s || catInfo?.s || null };
  }
  function setSecretDoor(data) {
    if (typeof data?.secretDoor === 'boolean')
      secretDoorState = { open: data.secretDoor, n: (secretDoorState?.n || 0) + 1 };
  }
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
    paidWallet,
    setCatInfo,
    setSecretDoor,
    setWallet,
    get catInfo() {
      return catInfo;
    },
    set catInfo(v) {
      catInfo = v;
    },
    get secretDoorState() {
      return secretDoorState;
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
