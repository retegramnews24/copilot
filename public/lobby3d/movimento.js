import { animateCharacter, actCharacter, SPEED } from '../personaggio/personaggio.js?v=c9e924cead';
import { inZone, ZONE } from './corridor.js?v=d11fffe7f8';
import { inLuna, LUNA } from './lunapark-door.js?v=cb774dc49b';
import { H } from './costanti.js?v=ad27530f7e';
import * as THREE from 'three';

export function buildMovement(kit) {
  const {
    COIN,
    COIN_GAMES,
    DOG,
    HELD_SCALE,
    POP,
    SLOTS,
    SLOT_SCALE,
    VEND,
    actB,
    app,
    bacheca,
    banks,
    blob,
    cam,
    camera,
    cat,
    cinemaFloor,
    collide,
    corridor,
    cupInHolder,
    demoMaterials,
    fxSound,
    holderAt,
    isAdmin,
    isSlot,
    joy,
    keys,
    leagueBox,
    leagueClose,
    leaguePrompt,
    lookJoy,
    lunaDoor,
    lunaDoorOpen,
    machineBusy,
    machineOf,
    me,
    motes,
    mouth,
    notice,
    paintBoard,
    playing,
    portaSegreta,
    portafoglio,
    porte,
    pos,
    ray,
    reducedMotion,
    resetMovement,
    ring,
    seatedCup,
    secRoom,
    sitJoints,
    slotZ,
    spots,
    stick,
    stools,
    tgt,
    tmp,
    toHand,
    touch,
    wallMeshes,
    whereEl,
    zoneDoorOpen,
    zoneFade,
    zoneUnlocked
  } = kit;
  // Da seduti mai dal petto (richiesta del proprietario, «una volta e per tutte»): sedendosi si misura l'altezza vera
  // della seduta sotto il personaggio (divani, sedie, sgabelli, poltroncine, divanetti del cinema), il corpo seduto
  // ci sta sopra e gli occhi 85 cm più su. me.sedutaY: quanto più in alto di un divano (seduta a 44 cm) si è seduti,
  // contando anche il pavimento del cinema; la usa anche la posa (y) così gli altri ti vedono alla stessa altezza.
  const giu = new THREE.Vector3(0, -1, 0),
    daQui = new THREE.Vector3(),
    raggio = new THREE.Raycaster();
  let ultimaSeduta = null; // il posto dove mi sono seduto (per lo sguardo iniziale, pitch)
  function misuraSeduta(x, z, base) {
    const mesh = [];
    me.root.parent?.traverseVisible(o => {
      if (o.isMesh && !o.material?.transparent) mesh.push(o);
    });
    const alti = [];
    raggio.far = 1.0;
    for (const [dx, dz] of [
      [0, 0],
      [0.07, 0],
      [-0.07, 0],
      [0, 0.07],
      [0, -0.07]
    ]) {
      raggio.set(daQui.set(x + dx, base + 1.15, z + dz), giu);
      const h = raggio.intersectObjects(mesh, false)[0];
      if (h && h.point.y > base + 0.2) alti.push(h.point.y);
    }
    if (!alti.length) return base + 0.44; // niente sotto: come un divano
    alti.sort((a, b) => a - b);
    return alti[Math.floor(alti.length / 2)];
  }
  function altezzaSeduta(seating) {
    const lift = stools[seating?.stool]?.y ?? 0;
    if (seating !== me.sedutaDi) {
      me.sedutaDi = seating;
      me.sedutaBase = misuraSeduta(pos.x, pos.z, cinemaFloor(pos.x, pos.z)) - 0.44 - lift;
    }
    return (me.sedutaY = me.sedutaBase + lift);
  }
  const rectDist = (s, x, z) =>
    Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hx), Math.max(0, Math.abs(z - s.z) - s.hz));
  function step(dt) {
    // joystick della visuale: destra/sinistra gira, su/giù alza e abbassa lo sguardo (più veloce verso il bordo)
    if (lookJoy.id !== null) {
      const lx = lookJoy.x * Math.abs(lookJoy.x),
        ly = lookJoy.y * Math.abs(lookJoy.y);
      cam.yaw -= lx * 2.6 * dt;
      cam.pitch = Math.max(
        kit.firstPerson ? -0.95 : kit.sedute.seating ? -0.65 : 0.08,
        Math.min(1.25, cam.pitch + ly * 1.6 * dt)
      );
    }
    let ix = 0,
      iz = 0;
    if (keys.has('w') || keys.has('arrowup')) iz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) iz += 1;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (joy.id !== null) {
      ix += joy.x;
      iz += joy.y;
    }
    const mag = Math.min(1, Math.hypot(ix, iz));
    let speed = 0;
    if (!kit.sedute.seating && !playing() && mag > 0.12) {
      // avanti = lontano dalla telecamera
      const s = Math.sin(cam.yaw),
        c = Math.cos(cam.yaw);
      const n = Math.hypot(ix, iz);
      const dx = ((ix * c + iz * s) / n) * mag,
        dz = ((-ix * s + iz * c) / n) * mag;
      const pace = (keys.has('sprint') ? SPEED * 1.75 : SPEED) * (kit.crouching ? 0.45 : 1);
      speed = pace * mag;
      pos.x += dx * pace * dt;
      pos.z += dz * pace * dt;
      collide(pos);
      const want = Math.atan2(-dx, -dz);
      let d = want - kit.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      kit.heading += d * Math.min(1, dt * 12);
    }
    kit.moving += (speed - kit.moving) * Math.min(1, dt * 10);
    me.root.position.x = pos.x;
    me.root.position.z = pos.z;
    me.root.rotation.set(0, kit.heading, 0);
    // collo: in terza persona la testa guarda verso dove guarda la telecamera. Con la vista dagli occhi la testa
    // segue lo sguardo vero, anche da seduti e in su e in giù: negli specchi della sala poker si vede (prima da seduti
    // restava dritta verso il bancone)
    {
      const corpo = kit.sedute.seating ? (kit.sedute.seating.yaw ?? kit.heading) : kit.heading;
      let lk = cam.yaw - corpo;
      lk = Math.atan2(Math.sin(lk), Math.cos(lk));
      me.lookYaw = kit.sedute.seating && !kit.firstPerson ? 0 : Math.max(-0.9, Math.min(0.9, lk));
      me.lookPitch = kit.firstPerson ? Math.max(-0.5, Math.min(0.5, -cam.pitch)) : 0;
    }
    animateCharacter(me, kit.moving, dt, kit.t);
    // un passo a ogni appoggio del piede (più piano abbassati, più forte correndo)
    {
      const foot = Math.floor(me.phase / Math.PI);
      if (foot !== kit.lastFoot) {
        kit.lastFoot = foot;
        if (kit.moving > 0.4 && !kit.sedute.seating && kit.jumpHeight === 0)
          fxSound('step', Math.min(1.2, kit.moving / SPEED) * (kit.crouching ? 0.45 : 1));
      }
    }
    actCharacter(
      me,
      {
        crouch: kit.crouching && !kit.sedute.seating,
        guard: kit.guarding && !kit.sedute.seating,
        hold: !!kit.held,
        hold2: !!kit.drink && !seatedCup()
      },
      dt,
      kit.t
    );
    if (kit.jumpPrep > 0 && (kit.jumpPrep -= dt) <= 0) {
      kit.jumpPrep = 0;
      if (!kit.sedute.seating) kit.verticalSpeed = 4.1;
    } // finita la spinta: si salta
    if (kit.verticalSpeed !== 0 || kit.jumpHeight > 0) {
      const gravity = 13,
        inAir = kit.jumpHeight > 0;
      kit.jumpHeight = Math.max(0, kit.jumpHeight + kit.verticalSpeed * dt - 0.5 * gravity * dt * dt);
      kit.verticalSpeed = kit.jumpHeight > 0 ? kit.verticalSpeed - gravity * dt : 0;
      if (inAir && kit.jumpHeight === 0) {
        fxSound('land', 0.9);
        me.landBend = 0.28;
      } // si tocca terra: suono e ginocchia piegate
      me.root.position.y += kit.jumpHeight;
    }
    const floor = cinemaFloor(pos.x, pos.z) + (stools[kit.sedute.seating?.stool]?.y ?? 0);
    me.root.position.y += floor;
    blob.scale.setScalar(1 - kit.jumpHeight * 0.24);
    if (kit.sedute.seating) {
      me.root.position.y = altezzaSeduta(kit.sedute.seating) - 0.16;
      sitJoints(me);
    } else if (me.sedutaDi) me.sedutaDi = me.sedutaY = null;
    blob.position.set(pos.x, floor + 0.008, pos.z);
    // cosa c'è vicino
    let best = null,
      bd = 1e9;
    const admin = isAdmin();
    for (const s of spots) {
      if (s.adminOnly && !admin) continue;
      const d = rectDist(s, pos.x, pos.z);
      if (d < s.pad && d < bd) {
        bd = d;
        best = s;
      }
    }
    if (!touch && !best?.balilla) {
      const fx = -Math.sin(cam.yaw),
        fz = -Math.cos(cam.yaw);
      let ba = 0.45;
      for (const s of spots) {
        if (s.adminOnly && !admin) continue;
        const d = rectDist(s, pos.x, pos.z);
        if (d > s.pad * 1.8) continue;
        const qx = Math.max(s.x - s.hx, Math.min(s.x + s.hx, pos.x + fx * 0.8)) - pos.x,
          qz = Math.max(s.z - s.hz, Math.min(s.z + s.hz, pos.z + fz * 0.8)) - pos.z;
        const l = Math.hypot(qx, qz);
        if (l < 0.05) continue;
        const a = Math.acos(Math.max(-1, Math.min(1, (qx * fx + qz * fz) / l)));
        if (a < ba) {
          ba = a;
          best = s;
        }
      }
    }
    // la gatta a portata vince sugli altri tasti (al cinema sta in mezzo al divanetto: prima vinceva «Siediti»)
    if (cat.spot.pad > 0 && rectDist(cat.spot, pos.x, pos.z) < cat.spot.pad) best = cat.spot;
    if (best !== kit.near) {
      kit.near = best;
      actB.hidden = !kit.near;
      if (kit.near?.pong)
        actB.textContent = kit.sedute.monitor
          ? 'Spegni Pong · ' + (touch ? 'tocca il monitor' : 'racchetta I/K')
          : 'Avvia Pong' + (touch ? '' : ' (E)');
      else if (kit.near?.balilla) actB.textContent = kit.near.label + (touch ? ' · Gioca' : ' · Gioca (E)');
      else if (kit.near)
        actB.textContent =
          (kit.near.sit || kit.near.seat ? '' : kit.near.vend ? 'Usa · ' : 'Apri · ') +
          kit.near.label +
          (touch ? '' : '  (E)'); // «Prendi» lo sgabello è un tasto suo, accanto (sgabelli.js)
    }
    // macchinetta che sta usando un altro: si vede chi, e non si può usare
    // giochi a gettone (cabinati, biliardo, flipper, balilla, Pong): il tasto dice sempre il costo, o che mancano i
    // gettoni (docs/gettoni.md); senza gettoni premerlo fa vedere «INSERT COIN» e non apre niente
    const coinGame =
      kit.near &&
      !kit.near.machine &&
      (kit.near.pinball
        ? 'flipper-' + kit.near.pinball
        : kit.near.balilla
          ? null
          : kit.near.pong
            ? 'pong'
            : kit.near.station || kit.near.key);
    if (coinGame && COIN_GAMES.has(coinGame) && !(kit.near.pong && kit.sedute.monitor)) {
      const what = kit.near.pong ? 'Pong' : kit.near.label,
        text =
          (portafoglio.wallet?.gettoni | 0) > 0
            ? 'Gioca · ' + what + ' · 1 gettone' + (touch ? '' : ' (E)')
            : what + ' · INSERT COIN · servono gettoni';
      if (actB.textContent !== text) actB.textContent = text;
    }
    // gioco occupato da altri: si vede chi, e non si può giocare (sedute.js, gameBusy)
    const busy = kit.near && !(kit.near.pong && kit.sedute.monitor) && kit.sedute.gameBusy?.(kit.near);
    if (busy) {
      const text =
        (kit.near.pong ? 'Pong' : kit.near.label.replace(/ · Gioca$/, '')) +
        ' · occupato · sta giocando ' +
        busy;
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.near?.coinSlot) {
      const text = zoneUnlocked()
        ? 'Porta della Zona aperta · passa pure'
        : (portafoglio.wallet?.gettoni | 0) > 0
          ? 'Metti 1 gettone · Zona Operativa' + (touch ? '' : ' (E)')
          : 'Zona Operativa · INSERT COIN · servono gettoni';
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.near?.cat) {
      const text = 'Accarezza Birzebugia' + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    // i quadri di William, Nike e Milky: il tasto col cuore (quadri-memoria.js), da tenere premuto per tanti cuori
    if (kit.near?.cuore) {
      const text = touch ? '❤' : '❤ Un cuore per William, Nike e Milky (E)';
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.near?.lunaButton) {
      const text = 'Premi il pulsante · porta del Lunapark' + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.near?.secretDoor) {
      const text =
        (secRoom.isOpen()
          ? 'Chiudi porta segreta'
          : kit.near.secretDoor === 'fuori'
            ? 'Apri porta segreta'
            : 'Apri la porta') + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.near?.machine) {
      const who = machineBusy(kit.near.machine),
        text = who
          ? kit.near.label + ' · la sta usando ' + who
          : (machineOf(kit.near.machine)?.state() === 'pronto' ? 'Ritira · ' : 'Usa · ') +
            kit.near.label +
            (touch ? '' : '  (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (kit.vendMode) {
      kit.near = null;
      actB.hidden = true;
    } // davanti alla macchinetta c'è solo «Esci»
    ring.visible = !!kit.near && !!kit.near.mq;
    for (const s of spots)
      if (s.mq) s.mq.material.color.setScalar(s === kit.near ? 1.25 + Math.sin(kit.t * 6) * 0.15 : 1);
    if (kit.near && kit.near.mq) {
      ring.position.set(kit.near.x, 0.012, kit.near.z);
      ring.rotation.z = kit.t;
    }
    if (!reducedMotion && pos.x < -6) {
      banks[0].emissiveIntensity = 0.85 + 0.22 * Math.sin(kit.t * 0.84);
      banks[1].emissiveIntensity = 0.85 + 0.22 * Math.sin(kit.t * 0.84 + Math.PI);
    }
    if (!reducedMotion) for (const m of motes) m.rotation.y += dt * 0.012;
    if (kit.t - bacheca.boardAt > 2) {
      bacheca.boardAt = kit.t;
      paintBoard();
    }
    for (const demo of demoMaterials) {
      if (Math.abs(pos.x - demo.x) > 12) continue;
      demo.coinText.visible = reducedMotion || (kit.t * 1.25 + demo.offset) % 1 < 0.62; // «INSERT COIN» lampeggia
      if (reducedMotion) continue;
      if (demo.ready) demo.sweep.position.y = demo.lo + ((kit.t * 0.29 + demo.offset) % 1) * demo.span;
    }
    const where = kit.roomOf(pos.x, pos.z);
    if (whereEl.textContent !== where) whereEl.textContent = where;
    // Lega Giochi: il riquadro compare appena entri nella sala tavoli (quando il saldo è arrivato), una volta per entrata
    if (where !== 'Sala tavoli') {
      portafoglio.leagueAsked = false;
      if (!leagueBox.hidden && !portafoglio.leagueBusy) leagueClose(false);
    } else if (!portafoglio.leagueAsked && Number.isInteger(portafoglio.wallet?.btn)) {
      portafoglio.leagueAsked = true;
      if (!portafoglio.wallet.lega) leaguePrompt();
    }
    kit.lightRoom(where);
    // Zona operativa: porta, neon e il nero che sale verso il fondo; in fondo la Lobby si spegne (app.enterZone)
    const zoneDepth = corridor.update(pos, dt, kit.t, zoneDoorOpen());
    if (porte.coinSlot && pos.x < -7) porte.coinSlot.update(kit.t, zoneUnlocked(), reducedMotion);
    // tornando dal gioco si parte già in fondo al corridoio: si rientra solo dopo essere usciti dalla porta nella sala
    // giochi, così serve di nuovo il gettone (scelta del proprietario, analisi Fable, area 12, M6)
    if (!inZone(pos.x, pos.z)) kit.zoneArmed = true;
    // Lunapark: porta a vetri, vialetto e il nero che sale verso il fondo, come nella Zona
    const lunaDepth = lunaDoor.update(pos, dt, kit.t, lunaDoorOpen(), porte.lunaPress, reducedMotion);
    // porta segreta: lo stato vero è sul server (secretDoor nell'elenco della Lobby, analisi Fable, area 12, M8)
    // (n: un numero nuovo a ogni elenco arrivato, così anche un cambio rifiutato rimette la porta com'è davvero)
    const doorState = app.secretDoor?.();
    if (doorState && doorState.n !== portaSegreta.secServer) {
      portaSegreta.secServer = doorState.n;
      secRoom.setOpen(doorState.open);
    }
    secRoom.update(dt, pos, kit.t); // porta segreta e sala poker (porta-segreta.js)
    if (lunaDepth < 0.3) porte.lunaArmed = true;
    const fadeDepth = inLuna(pos.x, pos.z)
      ? porte.lunaArmed
        ? lunaDepth
        : 0
      : kit.zoneArmed
        ? zoneDepth
        : 0;
    if (!kit.zoneLeaving) zoneFade.style.opacity = String((Math.max(0, fadeDepth - 0.55) / 0.45) * 0.75);
    if (!kit.zoneLeaving && porte.lunaArmed && pos.z < LUNA.end && inLuna(pos.x, pos.z)) {
      porte.lunaArmed = false;
      if (app.enterLunapark) {
        kit.zoneLeaving = true;
        resetMovement();
        zoneFade.style.transition = 'opacity .9s';
        zoneFade.style.opacity = '1';
        zoneFade.textContent = 'Spengo la Lobby…';
        setTimeout(() => app.enterLunapark(), 950);
      } else {
        // il Lunapark nel gioco non c'è ancora: si torna un po' indietro
        resetMovement();
        notice('Il Lunapark arriva presto: per ora si vede da qui', 'info');
        kit.place(pos.x, LUNA.end + 2.2, 0, cam.pitch);
        kit.heading = 0;
      }
    }
    if (!kit.zoneLeaving && kit.zoneArmed && pos.z < ZONE.end && inZone(pos.x, pos.z) && app.enterZone) {
      // il gettone si è già messo nella gettoniera accanto alla porta (docs/gettoni.md)
      kit.zoneLeaving = true;
      resetMovement();
      zoneFade.style.transition = 'opacity .9s';
      zoneFade.style.opacity = '1';
      zoneFade.textContent = 'Spengo la Lobby…';
      setTimeout(() => app.enterZone(), 950);
    }
    // telecamera dietro il personaggio, che non passa i muri
    tgt.set(pos.x, floor + 1.45 + kit.jumpHeight * 0.42, pos.z);
    tmp.set(
      Math.sin(cam.yaw) * Math.cos(cam.pitch),
      Math.sin(cam.pitch),
      Math.cos(cam.yaw) * Math.cos(cam.pitch)
    );
    ray.set(tgt, tmp);
    ray.far = cam.dist;
    const hit = ray.intersectObjects(wallMeshes, false)[0];
    const d = hit ? Math.max(0.6, hit.distance - 0.25) : cam.dist;
    camera.position.copy(tgt).addScaledVector(tmp, d);
    camera.position.y = Math.min(H - 0.15, camera.position.y); // stessa altezza in tutte le sale, anche nel cinema più alto
    camera.lookAt(tgt);
    // macchinetta: davanti al pannello, a un metro, all'altezza degli occhi; si anima solo da vicino
    if (kit.vendMode) {
      // abbastanza lontano da vedere tutta la larghezza (1,1 m) anche su uno schermo stretto, almeno 1,15 m
      const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
      const d = Math.max(1.15, 0.62 / Math.tan(half));
      if (kit.atMachine === 'pop') {
        // carrello: largo 0,9 m col tetto, alto 1,9 m
        const dp = Math.max(1.25, 0.5 / Math.tan(half));
        camera.position.set(POP.x + dp, 1.32, POP.z);
        camera.lookAt(POP.x, 1.08, POP.z);
      } else if (kit.atMachine === 'dog') {
        // hot dog: larga 1,15 m, dai tasti (60 cm) al tetto della vetrina (1,74 m); si guarda da +x
        const dd = Math.max(1.85, 0.68 / Math.tan(half));
        camera.position.set(DOG.x + dd, 1.35, DOG.z);
        camera.lookAt(DOG.x, 1.22, DOG.z);
      } else if (kit.atMachine === 'coin') {
        // gettoni: larga 35 cm, alta 55, sul mobile a 1 m; si guarda dal suo davanti (COIN.fx, COIN.fz)
        const dc = Math.max(0.8, 0.3 / Math.tan(half));
        camera.position.set(COIN.x + COIN.fx * dc, 1.42, COIN.z + COIN.fz * dc);
        camera.lookAt(COIN.x, 1.27, COIN.z);
      } else if (SLOTS.cam?.(kit.atMachine)?.eye) {
        // roulette: da dietro la poltrona, un po' in alto, verso il tabellone (roulette.js, view)
        const v = SLOTS.cam(kit.atMachine);
        camera.position.copy(v.eye);
        camera.lookAt(v.look);
      } else if (SLOTS.cam?.(kit.atMachine)) {
        // slot moderna: schermo da 1,1 a 2,1 m, piano dei comandi a 1,05 m; si guarda da +x, un po' dall'alto
        const v = SLOTS.cam(kit.atMachine),
          ds = Math.max(1.25, 0.62 / Math.tan(half));
        camera.position.set(v.x + 0.3 + ds, 1.62, v.z);
        camera.lookAt(v.x + 0.2, 1.42, v.z);
      } else if (isSlot(kit.atMachine)) {
        // slot: larga 68 cm con la leva, dal vassoio (70 cm) all'insegna (1,75 m); si guarda da +x
        // un po' dall'alto, così si vedono le monete che cadono nel vassoio
        const S = SLOT_SCALE,
          z = slotZ(kit.atMachine.slice(5)),
          ds = Math.max(1.3 * S, (0.42 * S) / Math.tan(half));
        camera.position.set(SLOTS.x + ds, 1.62 * S, z - 0.03 * S);
        camera.lookAt(SLOTS.x + 0.1 * S, 1.12 * S, z - 0.03 * S);
      } else {
        camera.position.set(VEND.x - 0.05, 1.3 + 0.1 * Math.min(1, d / 2), VEND.z - d);
        camera.lookAt(VEND.x - 0.05, 1.02, VEND.z);
      }
    }
    // da vicino si animano; mentre preparano vanno avanti anche da lontano (un ordine lasciato finisce lo stesso)
    if (
      kit.vend &&
      (kit.atMachine === 'vend' ||
        kit.vend.state() !== 'scegli' ||
        Math.hypot(pos.x - VEND.x, pos.z - VEND.z) < 9)
    )
      kit.vend.update(dt, performance.now());
    if (
      kit.pop &&
      (kit.atMachine === 'pop' ||
        kit.pop.state() !== 'scegli' ||
        Math.hypot(pos.x - POP.x, pos.z - POP.z) < 10)
    )
      kit.pop.update(dt);
    if (
      kit.dog &&
      (kit.atMachine === 'dog' ||
        kit.dog.state() !== 'scegli' ||
        Math.hypot(pos.x - DOG.x, pos.z - DOG.z) < 10)
    )
      kit.dog.update(dt);
    if (
      portafoglio.coinBox &&
      (kit.atMachine === 'coin' ||
        portafoglio.coinBox.state() !== 'scegli' ||
        Math.hypot(pos.x - COIN.x, pos.z - COIN.z) < 9)
    )
      portafoglio.coinBox.update(dt);
    const nearSlots = isSlot(kit.atMachine) || Math.hypot(pos.x - SLOTS.x, pos.z - SLOTS.z) < 11;
    SLOTS.modernUpdate?.(dt, nearSlots); // le slot moderne (se le classiche non ci sono ancora; e il loro jackpot)
    if (portafoglio.slots) {
      if (nearSlots) portafoglio.slots.update(dt);
      // jackpot dalla Lobby (non mentre i rulli girano: non si svela prima che si fermino)
      if ((portafoglio.slotJackpotT -= dt) < 0) {
        portafoglio.slotJackpotT = 1;
        if (!Object.values(portafoglio.slots.machines).some(m => m.spinning()))
          portafoglio.slots.jackpot(app.slotJackpot?.());
      }
    }
    if (kit.held) {
      kit.held.update(dt);
      toHand(me, kit.held.group);
    }
    if (kit.drink) {
      kit.drink.update(dt);
      kit.mySip += dt;
      // seduti al cinema la cola sta nel portabicchiere e a ogni sorso sale verso di te; se no in mano (sinistra)
      const at = seatedCup() ? holderAt(pos.x, pos.z) : null;
      if (at) {
        mouth.copy(camera.position).y -= 0.18;
        cupInHolder(kit.drink.group, at, kit.mySip, mouth);
      } else {
        kit.drink.group.scale.setScalar(HELD_SCALE);
        toHand(me, kit.drink.group, 1);
      }
    }
    // un posto può dire dove guardare sedendosi (pitch: al tavolo da poker lo sguardo va sul panno, sala-poker.js)
    if (kit.sedute.seating !== ultimaSeduta) {
      ultimaSeduta = kit.sedute.seating;
      if (Number.isFinite(ultimaSeduta?.pitch)) cam.pitch = ultimaSeduta.pitch;
    }
    if (kit.sedute.seating) {
      // «Alzati» è il «✕ Esci» della Plancia (plancia.js), anche sul computer
      kit.standButton.hidden = false;
      kit.seatActions.hidden = false;
      actB.hidden = true;
      cam.yaw += (Number(keys.has('arrowleft')) - Number(keys.has('arrowright'))) * dt * 1.7;
      cam.pitch = THREE.MathUtils.clamp(
        cam.pitch + (Number(keys.has('arrowdown')) - Number(keys.has('arrowup'))) * dt,
        -0.65,
        0.8
      );
      stick.hidden = true;
      // occhi del personaggio seduto: 85 cm sopra la seduta vera (altezzaSeduta: su un divano da 44 cm sono a 1,29 m;
      // prima stavano sempre a 1,29 m e su sgabelli e poltroncine si guardava dal petto)
      const occhi = (me.sedutaY ?? floor) + 1.29;
      camera.position.set(pos.x, occhi, pos.z + 0.06);
      camera.lookAt(
        pos.x - Math.sin(cam.yaw) * Math.cos(cam.pitch),
        occhi - Math.sin(cam.pitch),
        camera.position.z - Math.cos(cam.yaw) * Math.cos(cam.pitch)
      );
    }
  }

  // Fotogrammi: al massimo 60 al secondo (30 sui telefoni lenti) anche sugli schermi a 90-120 Hz; da fermi
  // (telecamera immobile da più di un secondo e mezzo, niente partita, niente film) 30. Prima sempre al massimo.
  const slowPhone =
    (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency || 8) <= 4;
  return { slowPhone, step };
}
