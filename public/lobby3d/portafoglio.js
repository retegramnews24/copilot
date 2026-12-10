import { COIN_GAMES as COIN_LIST, INSERT_COIN } from '../coin-games.js?v=52bdb21b55';

export function buildWallet(kit) {
  const { app, el, notice, vendSound } = kit;
  // Portafoglio (docs/gettoni.md, club-wallet.js): Binottocoin (BTN) e gettoni. Il saldo vero è sul server; qui si
  // scala subito (spend) e si manda il messaggio, che resta in coda finché il server conferma. La risposta del
  // server ({type:'wallet'}) rimette il saldo giusto. Il cibo costa 1 BTN (popcorn e cola insieme 2).
  let wallet = app.wallet?.() || null,
    coinBox = null,
    slots = null,
    slotJackpotT = 0,
    slotUi = false;
  const walletChip = document.createElement('div');
  // sempre in vista (scelta del proprietario): quanti BTN e gettoni hai, sotto la barra in alto
  walletChip.className = 'club-wallet';
  walletChip.style.cssText =
    'position:absolute;top:calc(var(--ui-safe-top,0px) + 50px);left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:14px;background:rgba(20,12,4,.78);color:#ffd27a;font:600 14px system-ui,sans-serif;white-space:nowrap;pointer-events:none;z-index:5';
  el.append(walletChip);
  walletShow();
  function walletShow() {
    walletChip.textContent = Number.isInteger(wallet?.btn)
      ? wallet.btn + ' BTN · ' + (wallet.gettoni || 0) + ' gettoni' + (wallet.lega ? ' · Lega ✓' : '')
      : 'Saldo in arrivo…';
    coinBox?.wallet(wallet);
    coinBox?.fill(wallet?.vassoio?.coin);
    if (slots)
      for (const [k, m] of Object.entries(slots.machines)) {
        m.wallet(wallet);
        m.fill(wallet?.vassoio?.['slot-' + k]);
      }
    if (slotUi) kit.slotButtons();
  }
  // Vassoi (docs/gettoni.md, docs/slot.md): quello che esce dalla macchinetta dei gettoni e le vincite delle slot
  // restano nel vassoio di quella macchina, solo per te, finché non li prendi (tocco sul vassoio o «Prendi», P)
  function trayAdd(m, gettoni, btn) {
    const v = { ...(wallet?.vassoio || {}) },
      t = v[m] || { gettoni: 0, btn: 0 };
    v[m] = { gettoni: t.gettoni + gettoni, btn: t.btn + btn };
    wallet = { ...wallet, vassoio: v };
    walletShow();
    return true;
  }
  const trayOf = m => wallet?.vassoio?.[m] || null;
  function takeTray(m) {
    const t = trayOf(m);
    if (!t || !(t.gettoni || t.btn)) return false;
    const v = { ...wallet.vassoio };
    delete v[m];
    wallet = { ...wallet, btn: wallet.btn + t.btn, gettoni: (wallet.gettoni | 0) + t.gettoni, vassoio: v };
    kit.machineOf(m)?.collect();
    app.walletSend?.({ type: 'wallet-take', m });
    vendSound('cambio');
    walletShow();
    notice(
      'Presi: ' +
        [t.gettoni ? t.gettoni + ' gettoni' : '', t.btn ? t.btn + ' BTN' : ''].filter(Boolean).join(' e '),
      'info'
    );
    return true;
  }
  // premio arrivato (vittoria o record personale): 5 gettoni nel vassoio della macchinetta del cambio (club-wallet.js)
  let slotWallet = null; // saldo arrivato col giro della slot: si fa vedere quando i rulli si fermano
  function walletUpdate(w) {
    if (!w || !Number.isInteger(w.btn)) return;
    // (le slot moderne stanno nello stesso elenco delle macchine: macchinette.js)
    if (w.slot && slots) {
      if (slots.machines[w.slot.m]?.result(w.slot)) {
        const pending = (slotWallet = { m: w.slot.m, w });
        // se intanto vai via e la macchina non si anima più, il saldo arriva lo stesso
        setTimeout(() => {
          if (slotWallet === pending) {
            slotWallet = null;
            walletUpdate({ ...w, slot: null });
          }
        }, 9000);
        return;
      }
    }
    // giro rifiutato dal server (gettoni finiti, o un giro ogni 2 secondi): la slot che aspettava si ferma e lo dice
    if (w.ok === false && slots) {
      let stopped = false;
      for (const m of Object.values(slots.machines))
        if (m.waiting()) {
          m.reset();
          stopped = true;
        }
      if (stopped && (w.gettoni | 0) > 0) notice('Aspetta un attimo e riprova', 'info');
    }
    // flipper: partita cominciata senza gettoni, non vale per la classifica (analisi Fable, area 13, R9)
    if (w.coin === 'flipper') {
      notice(INSERT_COIN + ' · questa partita non vale', 'info');
      vendSound('errore');
    }
    // gettoniera della Zona con già 3 ingressi pagati: il gettone resta a te (docs/gettoni.md)
    if (w.full) notice('Hai già 3 ingressi pagati per la Zona: il gettone resta a te', 'info');
    const had = Number.isInteger(wallet?.btn),
      before = wallet?.vassoio?.coin?.gettoni | 0;
    wallet = {
      btn: w.btn,
      gettoni: w.gettoni | 0,
      lega: w.lega || 0,
      vassoio: w.vassoio || {},
      gratis: w.gratis || {}
    };
    walletShow();
    // il vassoio della macchinetta cresce anche col tuo cambio: lì conta solo se sei lontano dalla macchinetta
    const won = (w.vassoio?.coin?.gettoni | 0) - before;
    if (had && won > 0 && (w.prize || kit.atMachine !== 'coin'))
      notice(
        '+' +
          won +
          ' gettoni · ' +
          (w.game === 'flipper' || w.prize ? 'hai battuto il tuo record!' : 'premio per la vittoria') +
          ' · ritirali alla macchinetta del cambio',
        'info'
      );
  }
  // Lega Giochi Binottoland (docs/gettoni.md): appena entri nella sala tavoli senza iscrizione compare il riquadro
  // per iscriverti (1 BTN a settimana, rinnovo ogni 7 giorni); lo stesso riquadro lo usa l'app quando un tavolo
  // risponde «serve la Lega» (al posto della finestra del telefono, che dentro Telegram può non comparire)
  const leagueBox = document.createElement('div');
  leagueBox.className = 'club-league';
  leagueBox.hidden = true;
  leagueBox.style.cssText =
    'position:absolute;left:50%;top:calc(var(--ui-safe-top,0px) + 86px);transform:translateX(-50%);width:min(340px,calc(100% - 32px));box-sizing:border-box;padding:14px 16px;border-radius:14px;background:rgba(18,32,28,.94);border:1px solid #efcf98;color:#f5ead2;font:15px/1.35 system-ui,sans-serif;text-align:center;z-index:7;box-shadow:0 6px 24px rgba(0,0,0,.45)';
  leagueBox.innerHTML =
    '<b style="display:block;color:#efcf98;font-size:16px;margin-bottom:4px">Lega Giochi Binottoland</b><span class="club-league-text"></span><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button type="button" data-league="yes" style="flex:1;min-height:40px;border:0;border-radius:10px;background:#efcf98;color:#1c2a25;font:600 15px system-ui,sans-serif">Iscriviti · 1 BTN</button><button type="button" data-league="no" style="flex:1;min-height:40px;border:1px solid #efcf98;border-radius:10px;background:transparent;color:#efcf98;font:600 15px system-ui,sans-serif">Non ora</button></div>';
  for (const type of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend', 'wheel'])
    leagueBox.addEventListener(type, e => e.stopPropagation());
  el.append(leagueBox);
  let leagueWait = null,
    leagueBusy = false,
    leagueAsked = false;
  function leagueClose(joined) {
    leagueBox.hidden = true;
    const done = leagueWait;
    leagueWait = null;
    done?.(joined);
  }
  function leaguePrompt() {
    if (wallet?.lega) return Promise.resolve(true);
    const poor = Number.isInteger(wallet?.btn) && wallet.btn < 1;
    leagueBox.querySelector('.club-league-text').textContent = poor
      ? 'Per giocare ai tavoli serve la Lega: 1 BTN a settimana. Ora non hai BTN: cambia i gettoni alla macchinetta del cambio.'
      : 'Per giocare ai tavoli ci si iscrive alla Lega: 1 BTN a settimana, pagato in anticipo, rinnovo automatico ogni 7 giorni. Poi tutti i giochi della sala senza limiti.';
    leagueBox.querySelector('[data-league="yes"]').hidden = poor;
    leagueBox.hidden = false;
    if (leagueWait) leagueWait(false);
    return new Promise(resolve => {
      leagueWait = resolve;
    });
  }
  leagueBox.addEventListener('click', async e => {
    const b = e.target.closest('[data-league]');
    if (!b || leagueBusy) return;
    if (b.dataset.league === 'no') return leagueClose(false);
    leagueBusy = true;
    b.disabled = true;
    const ok = await app.league?.();
    leagueBusy = false;
    b.disabled = false;
    if (ok) notice('Iscritto alla Lega Giochi · buon divertimento ai tavoli!', 'info');
    leagueClose(!!ok);
  });
  // giochi a gettone (come COIN_GAMES in club-wallet.js): 1 gettone a partita. Senza gettoni non si gioca: «INSERT
  // COIN» e la strada per la macchinetta dei gettoni. Il cinema e la sala tavoli (Lega Giochi) non usano gettoni.
  const COIN_GAMES = new Set(COIN_LIST);
  function payGame(game) {
    if (!COIN_GAMES.has(game)) return true;
    if (spend(0, { type: 'wallet-play', game }, -1)) return true;
    notice(Number.isInteger(wallet?.btn) ? INSERT_COIN : 'Saldo in arrivo… riprova tra un attimo', 'info');
    vendSound('errore');
    return false;
  }
  function spend(btn, msg, gettoni = 0) {
    if (!Number.isInteger(wallet?.btn) || wallet.btn < btn || (wallet.gettoni | 0) + gettoni < 0)
      return false;
    wallet = { ...wallet, btn: wallet.btn - btn, gettoni: (wallet.gettoni | 0) + gettoni };
    app.walletSend?.(msg);
    walletShow();
    return true;
  }
  return {
    COIN_GAMES,
    leagueBox,
    leagueClose,
    leaguePrompt,
    payGame,
    spend,
    takeTray,
    trayAdd,
    trayOf,
    walletShow,
    walletUpdate,
    get coinBox() {
      return coinBox;
    },
    set coinBox(v) {
      coinBox = v;
    },
    get leagueAsked() {
      return leagueAsked;
    },
    set leagueAsked(v) {
      leagueAsked = v;
    },
    get leagueBusy() {
      return leagueBusy;
    },
    set leagueBusy(v) {
      leagueBusy = v;
    },
    get slotJackpotT() {
      return slotJackpotT;
    },
    set slotJackpotT(v) {
      slotJackpotT = v;
    },
    get slotUi() {
      return slotUi;
    },
    set slotUi(v) {
      slotUi = v;
    },
    get slotWallet() {
      return slotWallet;
    },
    set slotWallet(v) {
      slotWallet = v;
    },
    get slots() {
      return slots;
    },
    set slots(v) {
      slots = v;
    },
    get wallet() {
      return wallet;
    },
    set wallet(v) {
      wallet = v;
    }
  };
}
