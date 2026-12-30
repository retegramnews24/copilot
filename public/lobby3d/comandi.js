import { allaFine } from '../vita.js?v=d8b7afe642';
export function buildControls(kit) {
  const {
    $,
    actB,
    app,
    bacheca,
    bounceStool,
    callCat,
    cam,
    closeBoard,
    drinkCola,
    eat,
    el,
    exitVend,
    hide,
    host,
    isSlot,
    keys,
    knob,
    launch,
    lookKnob,
    lookStick,
    pinball,
    punch,
    resetMovement,
    setFirst,
    slotBet,
    slotButtons,
    slotPull,
    startJump,
    stick,
    tableFootball,
    takeTray,
    toggleCarry,
    touch
  } = kit;
  // alla roulette (roulette.js): 1-4 la fiche, Spazio lancia, T toglie, P prende le vincite
  const roulette = () => typeof kit.atMachine === 'string' && kit.atMachine.startsWith('roulette');
  // al blackjack (blackjack.js): 1-4 la fiche, Spazio dà le carte o chiede carta, S sta, D raddoppia, P divide,
  // R resa, A assicurazione, T toglie
  const blackjack = () => typeof kit.atMachine === 'string' && kit.atMachine.startsWith('blackjack');
  const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
  const lookJoy = { id: null, x: 0, y: 0, cx: 0, cy: 0 }; // telefono: joystick a destra per girare la visuale
  const drags = new Map();
  let pinch = 0;
  const onKey = e => {
    if (!kit.active) return;
    // con un pannello aperto (tablet della sala poker, menu del bar…) i tasti non muovono il personaggio, ma il
    // rilascio conta: prima un tasto tenuto premuto mentre si apriva il pannello restava premuto e si correva da soli
    // (il pannello delle luci no: si cammina con WASD mentre si provano le luci)
    if (document.querySelector('dialog[open]:not(.pannello-luci)')) {
      if (e.type === 'keyup') {
        keys.delete(e.code === 'ShiftLeft' ? 'sprint' : e.key.toLowerCase());
        if (e.code === 'ControlLeft') kit.crouching = false;
      }
      return;
    }
    // scrivendo in un campo (il terminale del pannello di amministrazione, un nome…) le lettere sono del campo, prima
    // di tutto: prima V, C e H (vista, gatta, comandi) venivano prese dalla Lobby e nel terminale non si scrivevano
    // (15 dicembre 2026, il proprietario). Il rilascio dei tasti invece conta sempre.
    if (
      e.type === 'keydown' &&
      (e.target?.isContentEditable || e.target?.matches?.('input:not([type=range]),select,textarea'))
    )
      return;
    // bacheca aperta: si scrive nella chat; Esc la chiude
    if (bacheca.boardOpen) {
      if (e.type === 'keydown' && e.code === 'Escape') closeBoard();
      return;
    }
    // davanti alla macchinetta si usano solo i tasti sul pannello; Esc per andare via
    if (kit.vendMode) {
      if (e.type === 'keydown' && e.code === 'Escape') exitVend();
      // slot: 1 · 2 · 3 (e 4 nelle moderne) la puntata, Spazio o Invio tira la leva o gira
      else if (
        e.type === 'keydown' &&
        e.code === 'KeyP' &&
        (kit.atMachine === 'coin' || isSlot(kit.atMachine) || roulette())
      ) {
        if (roulette()) slotPull('prendi');
        else {
          takeTray(kit.atMachine);
          slotButtons();
        }
      } else if (e.type === 'keydown' && (roulette() || blackjack()) && /^Arrow/.test(e.code))
        slotPull(e.code);
      // roulette e blackjack: le frecce girano la vista (anche tenute premute)
      // blackjack (blackjack.js): S sta, D raddoppia, P divide, R resa, A assicurazione, T toglie la puntata
      else if (e.type === 'keydown' && blackjack() && !e.repeat && /^Key[SDTPRA]$/.test(e.code))
        slotPull(e.code);
      else if (e.type === 'keydown' && (isSlot(kit.atMachine) || roulette() || blackjack()) && !e.repeat) {
        if (/^(Digit|Numpad)[1234]$/.test(e.code)) slotBet(Number(e.code.slice(-1)));
        else if (e.code === 'Space' || e.code === 'Enter') slotPull();
        else if (e.code === 'KeyT' && roulette()) slotPull('togli');
      }
      e.preventDefault();
      return;
    }
    if ((kit.held || kit.drink) && e.code === 'KeyF') {
      if (e.type === 'keydown' && !e.repeat) kit.held ? eat() : drinkCola();
      e.preventDefault();
      return;
    }
    if (e.altKey || e.key === 'Alt') {
      if (e.type === 'keydown') return;
    }
    // seduti a un cabinato di Binotto GT: col gioco acceso i tasti vanno al gioco; spento, E e R fanno partire
    // Singolo e Corsa (gt-cabinato.js)
    if (kit.sedute.seating?.tasti?.(e)) {
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyV') {
      if (e.type === 'keydown' && !e.repeat && !kit.activityView) setFirst(!kit.firstPerson);
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyC') {
      if (e.type === 'keydown' && !e.repeat) callCat();
      e.preventDefault();
      return;
    } // chiama Birzebugia
    if (e.code === 'KeyH') {
      if (e.type === 'keydown' && !e.repeat) kit.toggleHelp();
      e.preventDefault();
      return;
    } // i comandi
    if (pinball.active) {
      const r = pinball.input(e);
      if (r === 'exit') {
        pinball.close();
        resetMovement();
      } else if (r) e.preventDefault();
      return;
    }
    if (tableFootball.active) {
      if (tableFootball.input(e)) e.preventDefault();
      return;
    }
    if (kit.sedute.seating && e.type === 'keydown' && e.code === 'Escape') {
      e.preventDefault();
      kit.stand();
      return;
    }
    // Pong acceso sul monitor: Esc lo spegne (come «Spegni Pong»)
    if (kit.sedute.monitor && e.type === 'keydown' && e.code === 'Escape') {
      e.preventDefault();
      kit.stopMonitor();
      return;
    }
    // scrivendo in un campo o muovendo un cursore i tasti non muovono il personaggio; il rilascio però conta sempre
    // (prima un W lasciato sopra un cursore del tablet della sala poker restava premuto e il personaggio correva da solo)
    // nei campi dove si scrive i tasti sono del campo; i cursori (pannello delle luci) no: WASD continua a muovere
    if (e.type === 'keydown' && e.target?.matches?.('input:not([type=range]),select')) return;
    if (e.code === 'KeyG' && !kit.sedute.seating) {
      if (e.type === 'keydown' && !e.repeat) toggleCarry();
      return;
    }
    if (kit.sedute.seating?.stool != null && e.code === 'Space') {
      // seduti sullo sgabello: Spazio fa molleggiare
      if (e.type === 'keydown' && !e.repeat) bounceStool();
      e.preventDefault();
      return;
    }
    if (kit.sedute.monitor && ['KeyI', 'KeyK'].includes(e.code)) {
      e.preventDefault();
      kit.sedute.monitor.frame.contentWindow.cabinetMonitor?.key(e.code, e.type === 'keydown');
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat) startJump();
      return;
    }
    if (e.code === 'ControlLeft') {
      kit.crouching = e.type === 'keydown';
      e.preventDefault();
      return;
    }
    const k = e.code === 'ShiftLeft' ? 'sprint' : e.key.toLowerCase();
    if (e.type === 'keydown') {
      // seduti: E per alzarsi, dappertutto; sui divanetti del cinema Q è «Entra nel cinema» (la pagina del cinema)
      // (13 dicembre 2026, il proprietario: due pulsanti, E alzati e Q entra; prima E entrava nel cinema)
      if (k === 'q' && kit.sedute.seating?.sit) {
        e.preventDefault();
        if (!e.repeat) kit.sedute.enterButton.click();
        return;
      }
      if ((k === 'e' || k === 'enter') && kit.sedute.seating) {
        e.preventDefault();
        if (!e.repeat) kit.stand();
        return;
      }
      if ((k === 'e' || k === 'enter') && kit.near) {
        e.preventDefault();
        if (!e.repeat) launch(kit.near);
        return;
      }
      keys.add(k);
    } else keys.delete(k);
  };
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('blur', resetMovement);
  const locked = () => document.pointerLockElement === host;
  // Esc seduti o con Pong acceso: col mouse agganciato il browser usa Esc per sganciarlo e la pagina può non ricevere
  // il tasto; lo sgancio fatto dal browser con la finestra attiva conta come Esc (un solo Esc: scelta del
  // proprietario, 2 dicembre 2026). Gli sganci fatti da qui (selfUnlockAt) e Alt+Tab (blur) non contano.
  let selfUnlockAt = -1e9,
    blurAt = -1e9,
    fermoDa = -1e9; // l'ultima volta che fuoco o aggancio sono cambiati: la vista non segue il mouse per un attimo
  addEventListener('blur', () => {
    blurAt = fermoDa = performance.now();
    drags.clear(); // un trascinamento a metà non deve continuare al ritorno
  });
  addEventListener('focus', () => (fermoDa = performance.now()));
  document.addEventListener('visibilitychange', () => (fermoDa = performance.now()));
  document.addEventListener('pointerlockchange', () => {
    fermoDa = performance.now();
    if (!kit.active || locked() || performance.now() - selfUnlockAt < 300) return;
    const at = performance.now();
    setTimeout(() => {
      if (!document.hasFocus() || document.hidden || blurAt >= at) return;
      // (al cabinato di Binotto GT col gioco acceso Esc è il menu del gioco: non ci si alza, gt-cabinato.js)
      if (kit.sedute.seating) {
        if (!kit.sedute.seating.inGioco?.()) kit.stand();
      } else if (kit.sedute.monitor) kit.stopMonitor();
    }, 80);
  });
  // Un aggancio rifiutato dal browser non vale per sempre: Chrome lo rifiuta per circa un secondo dopo Esc (e se la
  // finestra non ha il fuoco), e prima da lì in poi la vista si girava solo tenendo premuto (12 dicembre 2026). Si
  // riprova al clic dopo, passato un attimo.
  let lockRetryAt = 0;
  const lockFailed = () => {
    lockRetryAt = performance.now() + 1200;
  };
  document.addEventListener('pointerlockerror', lockFailed);
  host.addEventListener('pointerdown', e => {
    if (kit.active && pinball.active) {
      if (pinball.pointer(e)) e.preventDefault();
      return;
    } // flipper: tasti del mouse e leva
    if (!kit.active || tableFootball.active) return;
    // primo clic col mouse: la vista si aggancia al mouse (Esc per liberarlo); quel clic non tira il colpo
    if (
      e.pointerType === 'mouse' &&
      !locked() &&
      !bacheca.boardOpen &&
      // col pannello delle luci aperto il mouse resta libero: si gira la visuale trascinando e si toccano i cursori
      !document.querySelector('dialog.pannello-luci[open]') &&
      performance.now() >= lockRetryAt &&
      host.requestPointerLock &&
      !e.target.closest?.('button,input,select,a,label')
    ) {
      try {
        host.requestPointerLock()?.catch?.(lockFailed);
      } catch (err) {
        lockFailed();
      }
      if (e.button === 0) return;
    }
    const r = stick.getBoundingClientRect();
    const inStick =
      touch &&
      e.pointerType !== 'mouse' &&
      e.clientX < innerWidth * 0.45 &&
      e.clientY > innerHeight * 0.45 &&
      joy.id === null;
    const lr = lookStick.getBoundingClientRect();
    const inLook =
      !inStick &&
      !lookStick.hidden &&
      e.pointerType !== 'mouse' &&
      lookJoy.id === null &&
      Math.hypot(e.clientX - (lr.left + lr.width / 2), e.clientY - (lr.top + lr.height / 2)) <
        lr.width * 0.75;
    try {
      host.setPointerCapture(e.pointerId);
    } catch (err) {
      /* puntatore finto */
    }
    if (inLook) {
      lookJoy.id = e.pointerId;
      lookJoy.cx = lr.left + lr.width / 2;
      lookJoy.cy = lr.top + lr.height / 2;
      moveStick(lookJoy, lookKnob, e);
    } else if (inStick) {
      joy.id = e.pointerId;
      joy.cx = r.left + r.width / 2;
      joy.cy = r.top + r.height / 2;
      moveJoy(e);
    } else
      drags.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        paddle: e.button === 0 && kit.aimAtMonitor(e)
      });
    if (e.pointerType === 'mouse' && e.button === 2) kit.guarding = true;
  });
  const moveStick = (j, k, e) => {
    let dx = e.clientX - j.cx,
      dy = e.clientY - j.cy;
    const d = Math.hypot(dx, dy),
      max = 50;
    if (d > max) {
      dx *= max / d;
      dy *= max / d;
    }
    j.x = dx / max;
    j.y = dy / max;
    k.style.transform = `translate(${dx}px,${dy}px)`;
  };
  const moveJoy = e => moveStick(joy, knob, e);
  host.addEventListener('pointermove', e => {
    if (pinball.active) {
      pinball.pointer(e);
      return;
    }
    if (tableFootball.active) {
      tableFootball.move(e, host.getBoundingClientRect());
      return;
    }
    if (e.pointerId === joy.id) return moveJoy(e);
    if (e.pointerId === lookJoy.id) return moveStick(lookJoy, lookKnob, e);
    // mouse agganciato (dopo un clic): la vista lo segue; libero (Esc): si trascina per guardarsi intorno, come prima
    if (e.pointerType === 'mouse' && locked() && !bacheca.boardOpen) {
      // Alt+Tab, aggancio appena fatto, mouse staccato o riattaccato: Chrome a volte manda un movimento finto enorme
      // e la vista saltava (13 dicembre 2026, il proprietario). Si ignora per un attimo e quando è troppo grande.
      if (performance.now() - fermoDa < 200 || Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350)
        return;
      cam.yaw -= e.movementX * 0.0035;
      cam.pitch = Math.max(
        kit.firstPerson ? -0.95 : kit.sedute.seating ? -0.65 : 0.08,
        Math.min(1.25, cam.pitch + e.movementY * 0.0025)
      );
      if (drags.get(e.pointerId)?.paddle) kit.aimAtMonitor(e);
      return;
    }
    const d = drags.get(e.pointerId);
    if (!d) return;
    // mouse senza tasti premuti: il trascinamento è finito fuori dalla finestra (Alt+Tab) e il tasto alzato non è
    // arrivato; prima la vista continuava a seguire il mouse
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      drags.delete(e.pointerId);
      return;
    }
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 5) d.moved = true;
    if (d.paddle) {
      kit.aimAtMonitor(e);
      return;
    }
    if (drags.size === 2) {
      const [a, b] = [...drags.values()];
      d.x = e.clientX;
      d.y = e.clientY;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) cam.dist = Math.max(1.8, Math.min(9, cam.dist * (pinch / dist)));
      pinch = dist;
      return;
    }
    const k = e.pointerType === 'mouse' ? 0.006 : 0.008;
    cam.yaw -= (e.clientX - d.x) * k;
    cam.pitch = Math.max(
      kit.firstPerson ? -0.95 : kit.sedute.seating ? -0.65 : 0.08,
      Math.min(1.25, cam.pitch + (e.clientY - d.y) * k * 0.7)
    );
    d.x = e.clientX;
    d.y = e.clientY;
  });
  const up = e => {
    if (pinball.active) {
      pinball.pointer(e);
      return;
    }
    if (e.pointerId === joy.id) {
      joy.id = null;
      joy.x = joy.y = 0;
      knob.style.transform = '';
    }
    if (e.pointerId === lookJoy.id) {
      lookJoy.id = null;
      lookJoy.x = lookJoy.y = 0;
      lookKnob.style.transform = '';
    }
    const drag = drags.get(e.pointerId);
    // clic sinistro (senza trascinare): colpo; tasto destro lasciato: fine della parata
    if (
      e.type === 'pointerup' &&
      e.pointerType === 'mouse' &&
      drag &&
      !drag.moved &&
      e.button === 0 &&
      !drag.paddle &&
      !document.querySelector('dialog.pannello-luci[open]') // col pannello delle luci un clic non tira pugni
    )
      punch();
    if (e.pointerType === 'mouse' && (e.button === 2 || e.type !== 'pointerup')) kit.guarding = false;
    drags.delete(e.pointerId);
    if (drags.size < 2) pinch = 0;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(ev, up);
  host.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      cam.dist = Math.max(1.8, Math.min(9, cam.dist * Math.exp(e.deltaY * 0.0012)));
    },
    { passive: false }
  );
  host.addEventListener('contextmenu', e => e.preventDefault());
  actB.onclick = () => kit.near && launch(kit.near);
  // sul telefono: salto, colpo, parata e abbassarsi, su un arco attorno al joystick della visuale (in basso a
  // destra), dall'alto verso sinistra. Parata e abbassarsi valgono finché tieni premuto: lasciando ci si rialza.
  const moves = document.createElement('div');
  moves.className = 'l3d-moves';
  moves.hidden = true;
  // in più «Chiama» la gatta Birzebugia (scelta del proprietario; sul computer il tasto C): in mezzo all'arco, lontana
  // dal bordo dove Android fa «indietro» (docs/tasti.md, P9 e Plancia)
  const ARC = [
    ['punch', '👊', 'Colpo', 65],
    ['jump', '⤒', 'Salta', 100],
    ['call', '🐈', 'Chiama Birzebugia', 135],
    ['guard', '🛡️', 'Parata (tieni premuto)', 170],
    ['crouch', '⬇️', 'Abbassati (tieni premuto)', 205]
  ];
  // centro del joystick della visuale: 26 px dal margine + metà dei suoi 120 px; tasti da 56 px a 110 px dal centro,
  // 35 gradi tra uno e l'altro (8 px di spazio tra i tasti, almeno 11 px dal margine a destra e in basso). Sui
  // telefoni stretti (fino a 380 px, molti Android sono larghi 360) l'arco così toccherebbe il cerchio di sinistra:
  // tasti da 54 px a 100 px dal centro, 33 gradi tra uno e l'altro (--n*)
  const STRETTO = [64, 97, 130, 163, 196];
  const xy = (deg, r, half) => {
    const a = (deg * Math.PI) / 180;
    return [86 - Math.cos(a) * r - half, 86 + Math.sin(a) * r - half].map(v => v.toFixed(0) + 'px');
  };
  moves.innerHTML = ARC.map(([m, icon, label, deg], i) => {
    const [r, b] = xy(deg, 110, 28),
      [nr, nb] = xy(STRETTO[i], 100, 27);
    return `<button data-m="${m}" aria-label="${label}" style="--r:${r};--b:${b};--nr:${nr};--nb:${nb}">${icon}</button>`;
  }).join('');
  el.append(moves);
  const movesCss = document.createElement('style');
  movesCss.textContent =
    '.l3d-moves{position:absolute;inset:0;pointer-events:none;z-index:3}.l3d-moves[hidden]{display:none}.l3d-moves button{position:absolute;right:calc(var(--ui-safe-right,0px) + var(--r));bottom:calc(var(--ui-safe-bottom,0px) + var(--b));pointer-events:auto;width:56px!important;height:56px;min-height:56px;padding:0!important;margin:0!important;border-radius:50%;font-size:24px!important;touch-action:none}.l3d-moves button.on{background:rgba(255,210,87,.35)!important;border:2px solid #ffd257!important}@media (max-width:380px){.l3d-moves button{right:calc(var(--ui-safe-right,0px) + var(--nr));bottom:calc(var(--ui-safe-bottom,0px) + var(--nb));width:54px!important;height:54px;min-height:54px}}';
  document.head.append(movesCss);
  allaFine(() => movesCss.remove());
  const holdMove = (m, on) => {
    if (m === 'guard') kit.guarding = on;
    if (m === 'crouch') kit.crouching = on;
    moves.querySelector(`[data-m="${m}"]`)?.classList.toggle('on', on);
  };
  moves.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      b.setPointerCapture(e.pointerId);
    } catch {}
    const m = b.dataset.m;
    if (m === 'punch') punch();
    if (m === 'jump') startJump();
    if (m === 'call') callCat();
    if (m === 'guard' || m === 'crouch') holdMove(m, true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    moves.addEventListener(ev, e => {
      const b = e.target.closest?.('[data-m]');
      if (b && (b.dataset.m === 'guard' || b.dataset.m === 'crouch')) holdMove(b.dataset.m, false);
    });
  $('.l3d-exit').onclick = () => {
    hide();
    app.exit && app.exit();
  };

  return {
    drags,
    joy,
    locked,
    lookJoy,
    moves,
    get selfUnlockAt() {
      return selfUnlockAt;
    },
    set selfUnlockAt(v) {
      selfUnlockAt = v;
    }
  };
}
