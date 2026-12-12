import { COIN_GAMES, INSERT_COIN } from './coin-games.js?v=52bdb21b55';
import { createServerClock } from './orologio-server.js?v=4cec538b1e';
import { safeInsets } from './safe-area.js?v=befb02b009';

export function createLunaparkBridge(kit) {
  const { $, clubAudio, err, makeLobby3D, paidWallet, request, sendPresence } = kit;
  // i margini del telefono e di Telegram, come per gli altri giochi (gioco-link.js): da soli, dentro il riquadro, il
  // parco non sa dove stanno i tasti di Telegram a schermo intero (docs/tasti.md, P4)
  const sendInsets = () => {
    if (lunaOpen)
      $('zona-frame').contentWindow?.postMessage(
        { type: 'lunapark-insets', insets: safeInsets(window.Telegram?.WebApp) },
        location.origin
      );
  };
  for (const ev of ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'])
    window.Telegram?.WebApp?.onEvent?.(ev, sendInsets);
  addEventListener('resize', sendInsets);
  // Lunapark (docs/lunapark.md): in fondo al vialetto della sala giochi (public/lobby3d/lunapark-door.js) la Lobby si
  // spegne come per la Zona e il parco si apre nello stesso riquadro. La pagina manda la sua posizione (lunapark-pose,
  // che va nella presenza come quella della Lobby 3D) e riceve chi c'è (lunapark-peers); «Esci» (lunapark-exit) riaccende.
  let lunaOpen = false,
    lunaPose = null,
    lunaLook = {},
    lunaPeers = 0;
  function enterLunapark() {
    const status = $('zona-status'),
      frame = $('zona-frame');
    const p = kit.lobby3d?.pose?.();
    if (p)
      lunaLook = {
        shirt: p.shirt,
        shorts: p.shorts,
        accent: p.accent,
        hair: p.hair,
        skin: p.skin,
        accessori: p.accessori,
        capi: p.capi
      };
    status.textContent = 'Spengo la Lobby…';
    status.hidden = false;
    frame.hidden = true;
    $('zona-overlay').hidden = false;
    kit.lobby3d?.destroy?.();
    kit.lobby3d = null;
    kit.lobby3dBack = Date.now();
    lunaOpen = true;
    lunaPose = { station: 'lunapark', x: 0, z: 130, yaw: Math.PI, ...lunaLook };
    sendPresence();
    clubAudio();
    status.textContent = 'Carico il Lunapark…';
    frame.title = 'Lunapark';
    // radioCursore: il cursore della radio in basso a destra nel parco (0-100, a passi dell'1%) parte dal volume
    // ricordato; la curva tra cursore e volume vero sta in radio.js (preciso ai volumi bassi)
    const radio = () => window.binottolandClubRadio;
    frame.onload = () => {
      if (lunaOpen) {
        status.hidden = true;
        frame.hidden = false;
        sendInsets();
        frame.contentWindow?.postMessage(
          {
            type: 'lunapark-me',
            id: kit.identity?.id,
            colors: lunaLook,
            radioCursore: radio()?.cursoreDaVolume?.(radio().clubVolume()) ?? 77
          },
          location.origin
        );
      }
    };
    frame.src = '/lunapark/index.html';
    clearInterval(lunaPeers);
    // gli amici arrivano al parco appena il server li manda (sendLunaPeers dopo ogni elenco), più un giro ogni 2 s per
    // sicurezza (prima solo ogni mezzo secondo: analisi Fable, area 12, M9)
    lunaPeers = setInterval(sendLunaPeers, 2000);
  }
  // l'ora del server meno quella del telefono, mandata al parco (orologio-server.js)
  const serverClock = createServerClock();
  function sendLunaPeers() {
    const clock = serverClock.offset();
    if (lunaOpen)
      $('zona-frame').contentWindow?.postMessage(
        {
          type: 'lunapark-peers',
          gettoni: kit.walletState?.gettoni | 0,
          ...(clock != null ? { clock } : {}),
          peers: (kit.onlineUsers || []).map(u => ({ id: u.id, name: u.name, pose: u.clubPose }))
        },
        location.origin
      );
  }
  async function leaveLunapark() {
    if (!lunaOpen) return;
    lunaOpen = false;
    lunaPose = null;
    clearInterval(lunaPeers);
    const status = $('zona-status'),
      frame = $('zona-frame');
    frame.onload = null;
    frame.src = 'about:blank';
    frame.hidden = true;
    frame.title = 'Zona operativa';
    status.textContent = 'Riaccendo la Lobby…';
    status.hidden = false;
    try {
      await makeLobby3D();
      kit.lobby3d.fromLunapark();
      for (const t0 = Date.now(); !kit.lobby3d.loading().ready && Date.now() - t0 < 20000;)
        await new Promise(r => setTimeout(r, 200));
      kit.lobby3d.show();
    } catch (e) {
      err('Lobby 3D: ' + e.message);
    }
    $('zona-overlay').hidden = true;
    kit.lobby3dBack = Date.now();
    kit.lobby3dIdle = 0;
    sendPresence();
    clubAudio();
  }
  const lunaRefs = new Map(); // pagamenti del parco senza risposta: cosa → {ref, at}
  addEventListener('message', e => {
    if (e.origin !== location.origin || !lunaOpen || e.source !== $('zona-frame').contentWindow) return;
    if (e.data?.type === 'lunapark-exit') leaveLunapark();
    // il cursore della radio nel parco (in basso a destra)
    if (e.data?.type === 'lunapark-radio-volume' && Number.isFinite(e.data.cursore)) {
      const r = window.binottolandClubRadio;
      r?.setClubVolume?.(r.volumeDaCursore(e.data.cursore));
    }
    if (e.data?.type === 'lunapark-pose' && e.data.pose) {
      lunaPose = { ...e.data.pose, station: 'lunapark', ...lunaLook };
      sendPresence();
    }
    // gioco della coda del calcinculo: la vittoria va al server come per gli altri giochi (5 gettoni nel vassoio)
    if (e.data?.type === 'lunapark-win' && COIN_GAMES.includes(String(e.data.game)))
      request('/api/record', {
        game: String(e.data.game),
        win: true,
        ...(Number.isSafeInteger(e.data.dep) ? { dep: e.data.dep } : {})
      })
        .then(paidWallet)
        .catch(() => {});
    // giostre e giochi a premio: 1 gettone alla gettoniera; chioschi: 1 BTN il cibo (club-wallet.js FOOD_PRICE). Il
    // pagamento va al server con una richiesta normale e il parco riceve la risposta vera: parte solo se il server ha
    // detto sì (prima passava dal collegamento della Lobby, che fuori dalla 3D lo ignorava: analisi Fable, area 12, M3)
    if (e.data?.type === 'lunapark-pay' || e.data?.type === 'lunapark-buy') {
      const food = e.data.type === 'lunapark-buy',
        game = String(e.data.game || ''),
        m = String(e.data.m || ''),
        src = e.source,
        id = e.data.id;
      const noMoney = food ? 'Ti serve 1 BTN: cambialo alla macchinetta nella Lobby' : INSERT_COIN;
      const answer = (ok, why) =>
        src?.postMessage(
          { type: 'lunapark-paid', id, ok, gettoni: kit.walletState?.gettoni | 0, why: ok ? '' : why },
          location.origin
        );
      const valid = food ? /^luna-[a-z]{1,16}$/.test(m) : COIN_GAMES.includes(game);
      if (!valid) answer(false, noMoney);
      else if (!Number.isInteger(kit.walletState?.btn))
        answer(false, 'Saldo in arrivo… riprova tra un attimo');
      else if (food ? (kit.walletState.btn | 0) < 1 : (kit.walletState.gettoni | 0) < 1)
        answer(false, noMoney);
      else {
        // risposta persa (rete): il nuovo tentativo per la stessa cosa usa lo stesso numero, così il server non fa pagare
        // due volte (analisi Fable, area 13, R13)
        const key = food ? 'm:' + m : 'g:' + game,
          last = lunaRefs.get(key),
          ref = last && Date.now() - last.at < 120000 ? last.ref : Date.now();
        lunaRefs.set(key, { ref, at: Date.now() });
        request('/api/pay', food ? { type: 'wallet-pay', m, ref } : { type: 'wallet-play', game, ref })
          .then(w => {
            lunaRefs.delete(key);
            paidWallet(w);
            answer(w?.ok === true, noMoney);
          })
          .catch(er => {
            if (er?.status) lunaRefs.delete(key);
            answer(false, er?.message || 'Pagamento non riuscito: riprova');
          });
      }
    }
  });
  return {
    enterLunapark,
    noteServerClock: serverClock.note,
    sendLunaPeers,
    get lunaOpen() {
      return lunaOpen;
    },
    set lunaOpen(v) {
      lunaOpen = v;
    },
    get lunaPose() {
      return lunaPose;
    },
    set lunaPose(v) {
      lunaPose = v;
    }
  };
}
