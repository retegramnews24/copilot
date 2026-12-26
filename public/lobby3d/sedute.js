import * as THREE from 'three';
import { helpFor, helpList } from './help.js?v=ca5034ac47';
import { targhette } from './plancia.js?v=30f0f0f653';

export function buildSeats(kit) {
  const {
    app,
    camera,
    collide,
    currentPose,
    dock,
    el,
    hide,
    host,
    locked,
    me,
    pinball,
    pos,
    resetMovement,
    setFirst,
    sgabelli,
    stick,
    stools,
    tableFootball,
    touch
  } = kit;
  let seating = null,
    returnPoint = null,
    monitor = null;
  function toggleMonitor(spot) {
    if (monitor) {
      stopMonitor();
      return;
    }
    const frame = document.createElement('iframe');
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText =
      'position:absolute;top:0;left:0;width:2px;height:2px;opacity:0;pointer-events:none;border:0';
    const session = { frame, spot, idle: spot.screen.material.map, texture: null, last: -Infinity };
    monitor = session;
    kit.pongAnchor = { ...pos, slot: freeSeat(spot) };
    setFirst(true);
    frame.onload = () => {
      if (monitor !== session) return;
      const canvas = frame.contentWindow.cabinetMonitor?.canvas;
      if (!canvas) {
        stopMonitor();
        return;
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      session.texture = texture;
      spot.screen.material.map = texture;
      spot.sweep.visible = false;
    };
    frame.src = '/arcade/pong.html?monitor=1';
    el.append(frame);
    kit.near = null;
  }
  function stopMonitor() {
    if (!monitor) return;
    const { frame, spot, idle, texture } = monitor;
    monitor = null;
    kit.pongAnchor = null;
    spot.screen.material.map = idle;
    spot.sweep.visible = true;
    texture?.dispose();
    frame.remove();
    kit.near = null;
  }
  const monitorRay = new THREE.Raycaster(),
    pointerNDC = new THREE.Vector2();
  function aimAtMonitor(e) {
    if (!monitor?.texture || Math.hypot(pos.x - monitor.spot.x, pos.z - monitor.spot.z) > 2.4) return false;
    const bounds = host.getBoundingClientRect();
    if (locked())
      pointerNDC.set(0, 0); // col mouse agganciato si mira con il centro della vista
    else
      pointerNDC.set(
        (2 * (e.clientX - bounds.left)) / bounds.width - 1,
        1 - (2 * (e.clientY - bounds.top)) / bounds.height
      );
    monitorRay.setFromCamera(pointerNDC, camera);
    const hit = monitorRay.intersectObject(monitor.spot.screen, false)[0];
    if (!hit) return false;
    monitor.frame.contentWindow.cabinetMonitor.aim(1 - hit.uv.y);
    return true;
  }
  const seatActions = document.createElement('div');
  // seduti: «Entra nel cinema» tra le mosse della Plancia; «Alzati» è il «✕ Esci» unico in basso a sinistra
  // (plancia.js, data-zona «uscita»), come Esc
  seatActions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;order:3;justify-content:center';
  const enterButton = document.createElement('button'),
    standButton = document.createElement('button'),
    alzatiButton = document.createElement('button');
  // sui divanetti del cinema due pulsanti uno accanto all'altro: «Entra nel cinema» (Q) e «Alzati» (E) (13 dicembre
  // 2026, il proprietario); «Alzati» compare insieme a «Entra nel cinema»
  enterButton.textContent = 'Entra nel cinema' + (touch ? '' : ' (Q)');
  alzatiButton.textContent = 'Alzati' + (touch ? '' : ' (E)');
  standButton.textContent = 'Alzati';
  standButton.dataset.zona = 'uscita';
  seatActions.append(enterButton, alzatiButton, standButton);
  targhette(enterButton);
  targhette(alzatiButton);
  enterButton.hidden = alzatiButton.hidden = true; // nascosti finché non ci si siede al cinema (lobby3d.js, sit)
  new MutationObserver(() => {
    if (alzatiButton.hidden !== enterButton.hidden) alzatiButton.hidden = enterButton.hidden;
  }).observe(enterButton, {
    attributes: true,
    attributeFilter: ['hidden']
  });
  dock.append(seatActions);
  seatActions.hidden = true;
  function stand() {
    if (!seating) return;
    if (seating.stool != null)
      app.stoolSend?.({
        type: 'stool',
        action: 'stand',
        id: seating.stool,
        height: stools[seating.stool].height
      });
    camera.up.set(0, 1, 0);
    seating = null;
    seatActions.hidden = true;
    Object.assign(pos, returnPoint);
    collide(pos);
    me.root.visible = true;
    stick.hidden = !touch;
    kit.near = null;
    resetMovement();
  }
  // tasto «?»: i comandi di quello che stai facendo (camminare, sgabello, flipper, balilla, Pong), diversi per
  // telefono e computer; l'elenco completo è in Impostazioni. Stesse righe in help.js
  const helpButton = document.createElement('button');
  helpButton.textContent = '?';
  helpButton.setAttribute('aria-label', 'Comandi');
  helpButton.setAttribute('aria-expanded', 'false');
  if (!touch) helpButton.title = 'Comandi (H)';
  helpButton.style.cssText =
    'position:absolute;right:calc(var(--ui-safe-right,0px) + 12px);top:calc(var(--ui-safe-top,0px) + 64px);z-index:6;width:38px;min-width:38px;height:38px;min-height:38px;padding:0;margin:0;border-radius:50%;font-weight:700;font-size:17px';
  const helpPanel = document.createElement('div');
  helpPanel.setAttribute('role', 'dialog');
  helpPanel.setAttribute('aria-label', 'Comandi');
  helpPanel.hidden = true;
  helpPanel.style.cssText =
    'position:absolute;right:calc(var(--ui-safe-right,0px) + 12px);top:calc(var(--ui-safe-top,0px) + 110px);z-index:6;width:min(340px,calc(100vw - 24px));max-height:60vh;overflow:auto;padding:10px 14px;border-radius:12px;background:rgba(10,8,16,.9);color:#fff;font:13px/1.45 system-ui,sans-serif;touch-action:pan-y;user-select:text';
  el.append(helpButton, helpPanel);
  let helpKey = '';
  function helpContext() {
    return tableFootball.active
      ? 'balilla'
      : pinball.active
        ? 'pinball'
        : monitor
          ? 'pong'
          : el.dataset.gioco === 'airhockey'
            ? 'airhockey'
            : seating?.stool != null || sgabelli.carrying !== null || kit.near?.stool != null
              ? 'stool'
              : 'walk';
  }
  function renderHelp() {
    const key = helpContext();
    if (key === helpKey) return;
    helpKey = key;
    const { title, rows } = helpFor(key, touch),
      head = document.createElement('b'),
      list = helpList(rows),
      more = document.createElement('p');
    head.style.cssText = 'display:block;font-size:15px;margin-bottom:4px';
    head.textContent = title;
    list.style.cssText = 'margin:0;padding-left:18px';
    more.style.cssText = 'margin:6px 0 0;color:#cfc6e6;font-size:12px';
    more.textContent = 'Tutti i comandi: Impostazioni → Personaggio e pallina';
    helpPanel.replaceChildren(head, list, more);
  }
  function toggleHelp(open = helpPanel.hidden) {
    helpPanel.hidden = !open;
    helpButton.setAttribute('aria-expanded', String(open));
    helpButton.classList.toggle('on', open);
    if (open) {
      helpKey = '';
      renderHelp();
    }
  }
  helpButton.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    toggleHelp();
  });
  helpButton.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      toggleHelp();
    }
  });
  helpPanel.addEventListener('pointerdown', e => e.stopPropagation());
  enterButton.onclick = () => {
    if (seating) {
      const seat = seating;
      kit.parked = currentPose();
      hide();
      seat.act();
      app.launched?.(seat);
    }
  };
  standButton.onclick = stand;
  alzatiButton.onclick = stand;
  // primo posto libero al cabinato (gli altri giocatori del club lo occupano con la loro posa); ai cabinati di
  // Binotto GT il posto è il cabinato davanti a cui si sta (posto)
  function freeSeat(s) {
    const mine = String(app.me?.()?.id ?? '');
    const taken = new Set(
      (app.peers?.() || [])
        .filter(u => u.clubPose?.station === s.station && String(u.id) !== mine)
        .map(u => u.clubPose.slot | 0)
    );
    if (Number.isInteger(s.posto) && !taken.has(s.posto)) return s.posto;
    for (let k = 0; k < (s.seats || 1); k++) if (!taken.has(k)) return k;
    return 0;
  }
  // Gioco occupato da altri (scelta del proprietario, 4 dicembre 2026): al flipper una persona sola; al calcio
  // balilla al massimo due per lato; ai cabinati (e a Pong) finché c'è un posto libero. Dice chi gioca, o null.
  // (le slot e le macchinette hanno il loro controllo: machineBusy in macchinette.js)
  function gameBusy(s) {
    const mine = String(app.me?.()?.id ?? '');
    const others = (app.peers?.() || []).filter(u => u.clubPose && String(u.id) !== mine);
    const names = list => (list.length ? list.map(u => u.name || 'un amico').join(' e ') : null);
    if (s?.pinball) {
      const station = s.pinball === 'gt' ? 'flipper-gt' : 'flipper';
      return names(others.filter(u => u.clubPose.station === station).slice(0, 1));
    }
    if (s?.balilla) {
      const side = others.filter(
        u => u.clubPose.station === 'balilla' && (u.clubPose.slot | 0) >> 1 === s.team
      );
      return side.length >= 2 ? names(side) : null;
    }
    if (s?.station) {
      const at = others.filter(u => u.clubPose.station === s.station);
      // Binotto GT: occupato se qualcuno è seduto proprio a questo cabinato
      if (Number.isInteger(s.posto)) return names(at.filter(u => (u.clubPose.slot | 0) === s.posto));
      return new Set(at.map(u => u.clubPose.slot | 0)).size >= (s.seats || 1) ? names(at) : null;
    }
    return null;
  }
  return {
    aimAtMonitor,
    enterButton,
    freeSeat,
    gameBusy,
    helpPanel,
    renderHelp,
    seatActions,
    stand,
    standButton,
    stopMonitor,
    toggleHelp,
    toggleMonitor,
    get monitor() {
      return monitor;
    },
    set monitor(v) {
      monitor = v;
    },
    get returnPoint() {
      return returnPoint;
    },
    set returnPoint(v) {
      returnPoint = v;
    },
    get seating() {
      return seating;
    },
    set seating(v) {
      seating = v;
    }
  };
}
