import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import * as THREE from 'three';
import { SNACKS, DRINKS, createVending, makeHeld } from './vending.js?v=4118ab40e8';
import { createPopcorn, makeHeldPopcorn, makeHeldCola } from './popcorn.js?v=cf8524e9a4';
import { createHotdog, makeHeldHotdog } from './hotdog.js?v=4d466d3216';
import { createBirre, makeHeldBirra, BIRRE_AT } from './birre.js?v=313ea4aad4';
import { heldBar } from './barman.js?v=87f35762df';
import { createCoinChanger, COIN_RATE } from './gettoni.js?v=3cac40c83c';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { createSlots } from './slot.js?v=5bc86cf13a';
import { createModernSlots, MODERN_SPACING } from './slot-moderne.js?v=cdd574d61f';
import { createRoulette } from './roulette.js?v=d883da6112';
import { createBlackjack } from './blackjack.js?v=467167b2cc';
import { createAirHockey } from './airhockey.js?v=3604c8d584';
import { createPingPong } from './pingpong.js?v=a0d4e1d0f0';
import { createBowling } from './bowling.js?v=5f74503cb7';
import { createFreccette } from './freccette.js?v=5186aae928';
import { MODERN_MACHINES, MODERN_NAMES } from '../slot-moderne-rules.js?v=c0bc017803';
import { INSERT_COIN } from '../coin-games.js?v=8eefaeaccc';
import { targhette } from './plancia.js?v=30f0f0f653';

export function buildMachines(kit) {
  const {
    CUP_SCALE,
    DOG,
    HELD_SCALE,
    POP,
    VEND,
    actB,
    app,
    camera,
    cinemaSofas,
    dock,
    el,
    host,
    notice,
    resetMovement,
    restoreActivityView,
    scene,
    solid,
    spend,
    spots,
    stick,
    takeTray,
    touch,
    trayAdd,
    trayOf,
    vendSound,
    walletShow
  } = kit;
  // i suoni di una macchinetta usata da un altro si sentono solo da vicino
  const nearSound = at => name => {
    if (kit.vendMode || Math.hypot(kit.pos.x - at.x, kit.pos.z - at.z) < 7) vendSound(name);
  };
  solid(VEND.x - 0.57, VEND.x + 0.57, VEND.z, 6.0);
  spots.push({
    x: VEND.x,
    z: VEND.z - 0.3,
    hx: 0.55,
    hz: 0.2,
    pad: 0.7,
    label: 'Macchinetta',
    where: 'Lobby',
    vend: true,
    machine: 'vend',
    act: () => {}
  });
  solid(-6.84, POP.x + 0.3, POP.z - 0.43, POP.z + 0.43);
  spots.push({
    x: POP.x + 0.42,
    z: POP.z,
    hx: 0.14,
    hz: 0.45,
    pad: 0.7,
    label: 'Popcorn',
    where: 'Lobby',
    vend: true,
    machine: 'pop',
    act: () => {}
  });
  nuovoCaricatore().load(new URL('models/macchinetta.glb', import.meta.url).href, gltf => {
    kit.vendGltf = gltf;
    kit.vend = createVending(gltf, 'grafite', {
      sound: nearSound(VEND),
      pay: n => spend(n, { type: 'wallet-pay', m: 'vend' })
    });
    kit.vend.root.position.set(VEND.x, 0, VEND.z);
    kit.vend.root.rotation.y = Math.PI;
    scene.add(kit.vend.root);
    kit.vend.onChange(e => {
      if (kit.atMachine === 'vend' && e.state === 'scende') {
        kit.useN++;
        kit.useK = e.order || '';
        myPlay = { m: 'vend', k: kit.useK, n: kit.useN };
      }
    });
  });
  nuovoCaricatore().load(new URL('models/popcorn.glb', import.meta.url).href, gltf => {
    kit.popGltf = gltf;
    kit.pop = createPopcorn(gltf, {
      sound: nearSound(POP),
      pay: (n, key) => spend(n, { type: 'wallet-pay', m: 'pop', k: key })
    });
    kit.pop.root.position.set(POP.x, 0, POP.z);
    kit.pop.root.rotation.y = Math.PI / 2;
    scene.add(kit.pop.root);
    kit.pop.onChange(e => {
      if (kit.atMachine === 'pop' && e.state === 'prepara') {
        kit.useN++;
        kit.useK = e.key || '';
        myPlay = { m: 'pop', k: kit.useK, n: kit.useN };
      }
    });
  });
  solid(-6.84, DOG.x + 0.38, DOG.z - 0.58, DOG.z + 0.58);
  spots.push({
    x: DOG.x + 0.5,
    z: DOG.z,
    hx: 0.16,
    hz: 0.55,
    pad: 0.7,
    label: 'Hot dog',
    where: 'Lobby',
    vend: true,
    machine: 'dog',
    act: () => {}
  });
  nuovoCaricatore().load(new URL('models/hotdog.glb', import.meta.url).href, gltf => {
    kit.dogGltf = gltf;
    kit.dog = createHotdog(gltf, {
      sound: nearSound(DOG),
      pay: n => spend(n, { type: 'wallet-pay', m: 'dog' })
    });
    kit.dog.root.position.set(DOG.x, 0, DOG.z);
    kit.dog.root.rotation.y = Math.PI / 2;
    scene.add(kit.dog.root);
    kit.dog.onChange(e => {
      if (kit.atMachine === 'dog' && e.state === 'prepara') {
        kit.useN++;
        kit.useK = e.code || '';
        myPlay = { m: 'dog', k: kit.useK, n: kit.useN };
      }
    });
  });
  // Distributore delle birre (docs/frigo-birre.md, birre.js, models/frigo-birre.glb): nell'atrio contro la parete del
  // cinema, a sinistra della macchinetta caffè e snack, girato verso l'atrio (-z). Largo 70 cm, profondo 50.
  const BIRRE = BIRRE_AT;
  solid(BIRRE.x - 0.37, BIRRE.x + 0.37, BIRRE.z - 0.27, 6.0);
  spots.push({
    x: BIRRE.x,
    z: BIRRE.z - 0.38,
    hx: 0.3,
    hz: 0.12,
    pad: 0.7,
    label: 'Birre',
    where: 'Lobby',
    vend: true,
    machine: 'birre',
    act: () => {}
  });
  // il distributore e il suo modello restano qui (li usa solo questo pezzo)
  let birre = null,
    birreGltf = null;
  nuovoCaricatore().load(new URL('models/frigo-birre.glb', import.meta.url).href, gltf => {
    birreGltf = gltf;
    birre = createBirre(gltf, {
      sound: nearSound(BIRRE),
      pay: n => spend(n, { type: 'wallet-pay', m: 'birre' })
    });
    birre.root.position.set(BIRRE.x, 0, BIRRE.z);
    birre.root.rotation.y = Math.PI;
    scene.add(birre.root);
    birre.onChange(e => {
      if (kit.atMachine === 'birre' && e.state === 'scende') {
        kit.useN++;
        kit.useK = e.code || '';
        myPlay = { m: 'birre', k: kit.useK, n: kit.useN };
      }
    });
  });
  // visuale davanti al distributore (alto 1,6 m, largo 0,7): abbastanza lontano da vederlo tutto anche sul telefono
  const birreCam = () => {
    // in alto l'insegna (1,6 m), in basso il vano (20 cm) un po' sopra il bordo, lontano dal tasto «Esci»: 0,92 m
    // sopra e sotto il centro (0,76), 0,45 di lato
    const v = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(1.2, 0.92 / v, 0.45 / (v * camera.aspect));
    return {
      eye: new THREE.Vector3(BIRRE.x, 1.1, BIRRE.z - d),
      look: new THREE.Vector3(BIRRE.x, 0.76, BIRRE.z)
    };
  };
  // Macchinetta cambia-gettoni (docs/gettoni.md, gettoni.js, models/gettoni.glb): sul mobile della radio (piano a 1 m),
  // a sinistra della radio guardando dall'atrio, girata verso la stanza come la radio. Si sceglie 1, 5 o 10 BTN: 5
  // gettoni per BTN, che cadono nella vaschetta e vanno nel saldo. Il 9 dicembre 2026 il proprietario ha spostato
  // mobile, radio e macchinetta sulla parete della sala tavoli (blender/sala-giochi.blend): yaw 0 = guarda verso +z.
  // fronte: la direzione verso cui guarda (dove si sta per usarla e da dove guarda la visuale)
  const COUNTER_THIRD = 2.29 / 6,
    COIN = { x: 1.865, z: -5.354, y: 1.0, yaw: 0 };
  COIN.fx = Math.sin(COIN.yaw);
  COIN.fz = Math.cos(COIN.yaw);
  spots.push({
    x: COIN.x + COIN.fx * 0.64,
    z: COIN.z + COIN.fz * 0.64,
    hx: Math.abs(COIN.fx) > 0.5 ? 0.05 : 0.22,
    hz: Math.abs(COIN.fx) > 0.5 ? 0.22 : 0.05,
    pad: 0.88,
    label: 'Gettoni',
    where: 'Lobby',
    vend: true,
    machine: 'coin',
    act: () => {}
  });
  nuovoCaricatore().load(new URL('models/gettoni.glb', import.meta.url).href, gltf => {
    // back: cambio indietro, i gettoni tornano BTN (5 gettoni = 1 BTN)
    kit.coinBox = createCoinChanger(gltf, {
      sound: nearSound(COIN),
      pay: (k, back) =>
        back
          ? spend(0, { type: 'wallet-change', btn: k, back: true }, -k * COIN_RATE) && trayAdd('coin', 0, k)
          : spend(k, { type: 'wallet-change', btn: k }, 0) && trayAdd('coin', k * COIN_RATE, 0)
    }); // quello che esce resta nella vaschetta
    kit.coinBox.root.position.set(COIN.x, COIN.y, COIN.z);
    kit.coinBox.root.rotation.y = COIN.yaw;
    scene.add(kit.coinBox.root);
    kit.coinBox.root.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    kit.coinBox.wallet(kit.wallet);
    kit.coinBox.onChange(e => {
      if (kit.atMachine === 'coin' && e.state === 'cambia') {
        kit.useN++;
        kit.useK = e.key || '';
        myPlay = { m: 'coin', k: kit.useK, n: kit.useN };
      }
    });
  });
  // Slot machine (docs/slot.md, slot.js, models/slot.glb): tre in fila contro la parete «ARCADE» della sala giochi
  // (x -19), tra le slot moderne e l'angolo, girate verso la sala (+x). Da sinistra guardandole: rossa, oro, nera.
  // Profonde 55 cm (63 col vassoio), la leva
  // sul fianco destro. Si punta 1 · 2 · 3 gettoni e si tira la leva: il giro lo fa il server (wallet-slot).
  // ingrandite del 25% rispetto al modello (scelta del proprietario): alte 2,24 m (2,48 con la candela), larghe 79 cm,
  // profonde 69 (79 col vassoio), a 1,06 m da centro a centro; il dietro tocca la parete
  // 10 cm tra una slot e l'altra (SLOT_STEP come SPACING in slot.js). Posto scelto dal proprietario in
  // blender/sala-giochi.blend (6 dicembre 2026) e messo in ordine: il dietro a 3 cm dal muro, la oro in mezzo a z -3,71
  const SLOT_SCALE = 1.25,
    SLOT_STEP = (0.732 + 0.1 / 1.25) * SLOT_SCALE,
    SLOT_KEYS = ['rossa', 'oro', 'nera'];
  const SLOTS = { x: -18.63, z: -3.98 }; // 10 dicembre: spostato dal proprietario in Blender
  const slotZ = name => SLOTS.z - (SLOT_KEYS.indexOf(name) - 1) * SLOT_STEP;
  const isSlot = m => typeof m === 'string' && m.startsWith('slot-');
  solid(
    -19,
    SLOTS.x + 0.36 * SLOT_SCALE,
    slotZ('nera') - 0.44 * SLOT_SCALE,
    slotZ('rossa') + 0.34 * SLOT_SCALE
  );
  for (const k of SLOT_KEYS)
    spots.push({
      x: SLOTS.x + 0.36 * SLOT_SCALE + 0.36,
      z: slotZ(k),
      hx: 0.05,
      hz: 0.34,
      pad: 0.75,
      label: 'Slot ' + k,
      where: 'Sala giochi',
      vend: true,
      machine: 'slot-' + k,
      act: () => {}
    });
  const slotAudio = () =>
    soundAllowed() &&
    kit.audioContext?.state === 'running' &&
    ((kit.vendMode && isSlot(kit.atMachine)) || Math.hypot(kit.pos.x - SLOTS.x, kit.pos.z - SLOTS.z) < 8)
      ? kit.audioContext
      : null;
  // Slot moderne (docs/slot.md, «Slot moderne»; slot-moderne.js, models/slot-moderne.glb): in fila dopo la rossa,
  // verso il quadro di Binottoland, 10 cm tra una e l'altra (larghe 70 cm coi led), girate verso la sala. Dalla rossa:
  // Golden Pitstop, Mappa del Deserto, Forziere del Capitano. Misure vere (niente ingrandimento): alte da 2,32 a
  // 2,37 m. Il piano dei comandi sporge fino a 53 cm davanti al dietro. Posto scelto dal proprietario in
  // blender/sala-giochi.blend (6 dicembre 2026): il dietro a 3 cm dal muro, la Golden Pitstop a z -1,29.
  const MODERN = { x: -18.67, z: -2.01 }; // 10 dicembre: spostato dal proprietario in Blender
  const modernZ = name => MODERN.z + MODERN_MACHINES.indexOf(name) * MODERN_SPACING;
  const isModern = m => isSlot(m) && MODERN_MACHINES.includes(m.slice(5));
  let modernSlots = null;
  solid(-19, MODERN.x + 0.53, modernZ(MODERN_MACHINES[0]) - 0.35, modernZ(MODERN_MACHINES[2]) + 0.35);
  for (const k of MODERN_MACHINES)
    spots.push({
      x: MODERN.x + 0.53 + 0.3,
      z: modernZ(k),
      hx: 0.05,
      hz: 0.32,
      pad: 0.75,
      label: MODERN_NAMES[k],
      where: 'Sala giochi',
      vend: true,
      machine: 'slot-' + k,
      act: () => {}
    });
  // le macchine delle slot moderne stanno anche nell'elenco delle slot classiche (kit.slots.machines), così
  // portafoglio, posa e tasti le trovano allo stesso modo
  const joinModern = () => {
    if (kit.slots && modernSlots) Object.assign(kit.slots.machines, modernSlots.machines);
  };
  // la visuale davanti a una slot moderna (movimento.js)
  function slotCam(m) {
    if (m === 'birre') return birreCam();
    if (isRoulette(m)) return roulette?.view(Number(m.slice(9))) || null;
    if (isBlackjack(m)) return blackjack?.view(Number(m.slice(10))) || null;
    if (isAirhockey(m)) return airhockey?.view(Number(m.slice(10))) || null;
    if (isPingpong(m)) return pingpong?.view() || null;
    if (isBowling(m)) return bowling.view();
    if (isFreccette(m)) return freccette.view();
    if (!isModern(m)) return null;
    return { x: MODERN.x, z: modernZ(m.slice(5)) };
  }
  // si animano da vicino (se ci sono le classiche, le aggiorna il loro update: stanno nello stesso elenco)
  function modernUpdate(dt, near) {
    // il distributore delle birre: da vicino, o finché fa scendere una lattina
    if (
      birre &&
      (kit.atMachine === 'birre' ||
        birre.state() !== 'scegli' ||
        Math.hypot(kit.pos.x - BIRRE.x, kit.pos.z - BIRRE.z) < 9)
    )
      birre.update(dt);
    airhockey?.update(dt, kit.pos);
    pingpong?.update(dt, kit.pos);
    bowling.update(dt, kit.pos);
    freccette.update(dt, kit.pos);
    if (
      blackjack &&
      ((kit.vendMode && isBlackjack(kit.atMachine)) || Math.hypot(kit.pos.x - BJ.x, kit.pos.z - BJ.z) < 14)
    )
      blackjack.update(dt);
    if (
      roulette &&
      ((kit.vendMode && isRoulette(kit.atMachine)) || Math.hypot(kit.pos.x - RT.x, kit.pos.z - RT.z) < 14)
    )
      roulette.update(dt);
    if (modernSlots && !kit.slots && near) modernSlots.update(dt);
    if (modernSlots && (modernJackpotT -= dt) < 0) {
      modernJackpotT = 1;
      if (!Object.values(modernSlots.machines).some(m => m.spinning()))
        modernSlots.jackpot(app.slotJackpots?.());
    }
  }
  let modernJackpotT = 0;
  // movimento.js le trova in SLOTS (così lobby3d.js, già al suo tetto di grandezza, non cambia)
  // Roulette (docs/roulette.md, roulette.js, models/roulette.glb): nel posto vuoto tra il muretto del Binotto
  // Simulator e le slot moderne, sotto il quadro. Posto e giro scelti dal proprietario in blender/sala-giochi.blend
  // (5 dicembre 2026): la ruota verso il muro di fondo (z +6). Tavolo, poltrone e tappeto a misura vera. Ogni poltrona
  // è un posto: «roulette-0» … «roulette-5».
  const RT = { x: -14.58, z: 4.09, rot: Math.PI }; // 10 dicembre: spostata dal proprietario in Blender
  const isRoulette = m => typeof m === 'string' && m.startsWith('roulette');
  const RT_SEATS = [
    [-1.06, -0.6],
    [-1.06, 0.12],
    [1.06, -0.6],
    [1.06, 0.12],
    [-0.36, -1.48],
    [0.36, -1.48]
  ];
  // dal tavolo di Blender (x, y) alla sala: il modello è girato di RT.rot attorno all'asse verticale (y del tavolo = -z)
  const rtWorld = (x, y) => {
    const c = Math.cos(RT.rot),
      s = Math.sin(RT.rot);
    return { x: RT.x + x * c - y * s, z: RT.z - x * s - y * c };
  };
  let roulette = null;
  // il tavolo è solido: il rettangolo che contiene i suoi angoli (x ±0,69, y da -1,06 a 1,34)
  const rtCorners = [
    [-0.69, -1.06],
    [0.69, -1.06],
    [-0.69, 1.34],
    [0.69, 1.34]
  ].map(([x, y]) => rtWorld(x, y));
  // dal 7 dicembre la ruota è a 53 cm dal muro di fondo (z 6): meno della larghezza del personaggio, quindi l'urto
  // arriva fino al muro e dietro la roulette non si passa (prima ci si incastrava)
  const rtBack = Math.max(...rtCorners.map(p => p.z));
  solid(
    Math.min(...rtCorners.map(p => p.x)),
    Math.max(...rtCorners.map(p => p.x)),
    Math.min(...rtCorners.map(p => p.z)),
    6 - rtBack < 0.7 ? 6 : rtBack
  );
  RT_SEATS.forEach(([x, y], i) => {
    const p = rtWorld(x, y);
    spots.push({
      x: p.x,
      z: p.z,
      hx: 0.2,
      hz: 0.2,
      pad: 0.55,
      label: 'Roulette',
      where: 'Sala giochi',
      vend: true,
      machine: 'roulette-' + i,
      act: () => {}
    });
  });
  nuovoCaricatore().load(new URL('models/roulette.glb', import.meta.url).href, gltf => {
    roulette = createRoulette(gltf, {
      send: msg => app.rouletteSend?.(msg),
      notice,
      sound: () => vendSound('tasto'),
      // i suoni della pallina: seduti al tavolo o a meno di 8 m
      audio: () =>
        soundAllowed() &&
        kit.audioContext?.state === 'running' &&
        ((kit.vendMode && isRoulette(kit.atMachine)) || Math.hypot(kit.pos.x - RT.x, kit.pos.z - RT.z) < 8)
          ? kit.audioContext
          : null,
      el,
      dock,
      touch,
      me: () => app.me?.(),
      wallet: () => kit.wallet,
      refresh: () => slotButtons()
    });
    roulette.root.position.set(RT.x, 0, RT.z);
    roulette.root.rotation.y = RT.rot;
    // il tappeto del modello no: c'è quello grande (tappeto-roulette.glb, TAPPETO)
    roulette.root.getObjectByName('tappeto')?.removeFromParent();
    scene.add(roulette.root);
  });
  // Tappeto della roulette (blender/tappeto_roulette_build.py): grande, dal muro di fondo e da quello laterale fino a
  // dove il proprietario aveva provato il separé (poi tolto); nel modello l'origine è al centro
  const TAPPETO = { x: -14.63, z: 3.7 }; // si sposta con la roulette (10 dicembre, spostato dal proprietario)
  nuovoCaricatore().load(new URL('models/tappeto-roulette.glb', import.meta.url).href, gltf => {
    gltf.scene.position.set(TAPPETO.x, 0, TAPPETO.z);
    gltf.scene.traverse(o => {
      if (o.isMesh) o.receiveShadow = true;
    });
    scene.add(gltf.scene);
  });
  window.addEventListener('binottoland-roulette', e => roulette?.state(e.detail));
  // Air hockey (docs/air-hockey.md, airhockey.js, models/airhockey.glb): al centro della sala giochi, nel posto che era
  // del ping pong (13 dicembre, scambio chiesto dal proprietario), lungo x. Due
  // posti alle teste: «airhockey-0» rosso (x -), «airhockey-1» blu (x +).
  // 13 dicembre: scambiato col ping pong (richiesta del proprietario); prima era a z -3.02, posto del ping pong ora
  const AH = { x: -14.19, z: -0.27 };
  const isAirhockey = m => typeof m === 'string' && m.startsWith('airhockey');
  let airhockey = null;
  solid(AH.x - 1.08, AH.x + 1.08, AH.z - 0.63, AH.z + 0.63);
  ['Rosso', 'Blu'].forEach((name, i) =>
    spots.push({
      x: AH.x + (i ? 1 : -1) * 1.35,
      z: AH.z,
      hx: 0.15,
      hz: 0.45,
      pad: 0.55,
      label: 'Air hockey · ' + name,
      where: 'Sala giochi',
      vend: true,
      machine: 'airhockey-' + i,
      act: () => {}
    })
  );
  nuovoCaricatore().load(new URL('models/airhockey.glb', import.meta.url).href, gltf => {
    airhockey = createAirHockey(gltf, {
      send: msg => app.rouletteSend?.(msg), // manda qualsiasi messaggio della Lobby
      notice,
      audio: () =>
        soundAllowed() &&
        kit.audioContext?.state === 'running' &&
        ((kit.vendMode && isAirhockey(kit.atMachine)) || Math.hypot(kit.pos.x - AH.x, kit.pos.z - AH.z) < 9)
          ? kit.audioContext
          : null,
      el,
      dock,
      touch,
      camera,
      exit: () => exitVend()
    });
    airhockey.root.position.set(AH.x, 0, AH.z);
    scene.add(airhockey.root);
  });
  window.addEventListener('binottoland-airhockey', e => airhockey?.state(e.detail));
  // Ping pong (docs/ping-pong.md, pingpong.js, models/pingpong.glb): nella sala giochi, nel posto che era
  // dell'air hockey (13 dicembre, scambio chiesto dal proprietario), lungo x. Due posti, uno
  // per testa, con la racchetta sul
  // tavolo: «pingpong-0» dietro la testa verso x +, «pingpong-1» dietro quella verso x -. Da soli contro il computer nel
  // telefono (non vale); in due la partita vera, sul server (server/club/pingpong-hub.js).
  // 13 dicembre: scambiato con l'air hockey (richiesta del proprietario); prima era a z -0.27, posto dell'air hockey ora
  const PP = { x: -14.2, z: -3.02 };
  const isPingpong = m => m === 'pingpong-0' || m === 'pingpong-1';
  let pingpong = null;
  solid(PP.x - 1.37, PP.x + 1.37, PP.z - 0.92, PP.z + 0.92);
  [0, 1].forEach(i =>
    spots.push({
      x: PP.x + (i ? -1.97 : 1.97),
      z: PP.z,
      hx: 0.3,
      hz: 0.5,
      pad: 0.55,
      label: 'Gioca a ping pong',
      where: 'Sala giochi',
      vend: true,
      machine: 'pingpong-' + i,
      act: () => {}
    })
  );
  const peerOf = id => (id == null ? null : (app.peers?.() || []).find(u => String(u.id) === String(id)));
  nuovoCaricatore().load(new URL('models/pingpong.glb', import.meta.url).href, gltf => {
    pingpong = createPingPong(gltf, {
      send: msg => app.rouletteSend?.(msg), // manda qualsiasi messaggio della Lobby
      notice,
      // i suoni: a chi gioca e a chi guarda da vicino (meno di 9 m)
      audio: () =>
        soundAllowed() &&
        kit.audioContext?.state === 'running' &&
        ((kit.vendMode && isPingpong(kit.atMachine)) || Math.hypot(kit.pos.x - PP.x, kit.pos.z - PP.z) < 9)
          ? kit.audioContext
          : null,
      lookOf: id => peerOf(id)?.clubPose || null,
      nameOf: id =>
        id == null
          ? ''
          : String(id) === String(app.me?.()?.id)
            ? app.me?.()?.name || ''
            : peerOf(id)?.name || '',
      el,
      dock,
      touch,
      camera,
      host,
      exit: () => exitVend()
    });
    pingpong.root.position.set(PP.x, 0, PP.z);
    scene.add(pingpong.root);
  });
  window.addEventListener('binottoland-pingpong', e => pingpong?.state(e.detail));
  // Bowling (docs/bowling.md, bowling.js): un posto al tablet di ogni pista, «bowling-0» … «bowling-7»; da soli
  // allenamento, in più la partita sul server (server/club/bowling-hub.js)
  const isBowling = m => typeof m === 'string' && m.startsWith('bowling-');
  const bowling = createBowling({
    scene,
    camera,
    el,
    dock,
    touch,
    send: msg => app.rouletteSend?.(msg),
    notice,
    audio: () => (soundAllowed() && kit.audioContext?.state === 'running' ? kit.audioContext : null),
    lookOf: id => peerOf(id)?.clubPose || null,
    nameOf: id => peerOf(id)?.name || '',
    myId: () => String(app.me?.()?.id ?? ''),
    exit: () => exitVend()
  });
  spots.push(...bowling.spots);
  window.addEventListener('binottoland-bowling', e => bowling.state(e.detail));
  // Freccette (docs/freccette.md, freccette.js): un posto alla pedana, «freccette-0», che possono usare in tanti (la
  // partita online); da soli allenamento o contro il computer, in più la partita sul server (freccette-hub.js)
  const isFreccette = m => m === 'freccette-0';
  const freccette = createFreccette({
    scene,
    camera,
    el,
    dock,
    send: msg => app.rouletteSend?.(msg),
    notice,
    nameOf: id => peerOf(id)?.name || '',
    myId: () => String(app.me?.()?.id ?? ''),
    exit: () => exitVend()
  });
  spots.push(...freccette.spots);
  window.addEventListener('binottoland-freccette', e => freccette.state(e.detail));
  // il barman della sala poker mi porge il bicchiere (barman.js): va nella mano sinistra come la cola
  window.addEventListener('binottoland-bar', e => {
    const item = heldBar(String(e.detail?.id || ''));
    if (!item) return;
    if (kit.drink) {
      notice(
        'Il barman ti ha lasciato ' + item.product.name + ': finisci prima quello che hai in mano',
        'info'
      );
      return;
    }
    holdCola(item);
  });
  // Blackjack (docs/blackjack.md, blackjack.js, models/blackjack.glb): tra la roulette e i flipper, col banco verso il
  // muro di fondo (z +6); posto e giro scelti dal proprietario in blender/sala-giochi.blend. Tavolo, sgabelli e tappeto
  // (stesso disegno di quello della roulette) nello stesso modello. Ogni sgabello è un posto: «blackjack-0» … «-4».
  const BJ = { x: -11.1, z: 3.18, rot: Math.PI }; // 10 dicembre: spostato dal proprietario in Blender
  const isBlackjack = m => typeof m === 'string' && m.startsWith('blackjack');
  const bjWorld = (x, y) => {
    const c = Math.cos(BJ.rot),
      s = Math.sin(BJ.rot);
    return { x: BJ.x + x * c - y * s, z: BJ.z - x * s - y * c };
  };
  let blackjack = null;
  // il tavolo è solido: il rettangolo della mezzaluna (x ±0,97, y da -0,54 a 0,52)
  const bjCorners = [
    [-0.97, -0.54],
    [0.97, 0.52]
  ].map(([x, y]) => bjWorld(x, y));
  solid(
    Math.min(...bjCorners.map(p => p.x)),
    Math.max(...bjCorners.map(p => p.x)),
    Math.min(...bjCorners.map(p => p.z)),
    Math.max(...bjCorners.map(p => p.z))
  );
  // gli sgabelli (blackjack_build.py, POSTI), da sinistra a destra guardando dai giocatori
  [
    [-1.064, -0.506],
    [-0.583, -0.857],
    [0, -0.98],
    [0.583, -0.857],
    [1.064, -0.506]
  ].forEach(([x, y], i) => {
    const p = bjWorld(x, y);
    spots.push({
      x: p.x,
      z: p.z,
      hx: 0.2,
      hz: 0.2,
      pad: 0.55,
      label: 'Blackjack',
      where: 'Sala giochi',
      vend: true,
      machine: 'blackjack-' + i,
      act: () => {}
    });
  });
  nuovoCaricatore().load(new URL('models/blackjack.glb', import.meta.url).href, gltf => {
    blackjack = createBlackjack(gltf, {
      send: msg => app.rouletteSend?.(msg), // manda qualsiasi messaggio della Lobby
      notice,
      sound: () => vendSound('tasto'),
      audio: () =>
        soundAllowed() &&
        kit.audioContext?.state === 'running' &&
        ((kit.vendMode && isBlackjack(kit.atMachine)) || Math.hypot(kit.pos.x - BJ.x, kit.pos.z - BJ.z) < 6)
          ? kit.audioContext
          : null,
      el,
      dock,
      touch,
      me: () => app.me?.(),
      wallet: () => kit.wallet
    });
    blackjack.root.position.set(BJ.x, 0, BJ.z);
    blackjack.root.rotation.y = BJ.rot;
    blackjack.root.traverse(o => {
      if (o.isMesh && o.name.startsWith('tappeto')) o.castShadow = false;
    });
    scene.add(blackjack.root);
  });
  window.addEventListener('binottoland-blackjack', e => blackjack?.state(e.detail));
  SLOTS.cam = slotCam;
  SLOTS.modernUpdate = modernUpdate;
  nuovoCaricatore().load(new URL('models/slot-moderne.glb', import.meta.url).href, gltf => {
    modernSlots = createModernSlots(gltf, {
      sound: nearSound({ x: MODERN.x, z: modernZ('deserto') }),
      audio: () =>
        soundAllowed() &&
        kit.audioContext?.state === 'running' &&
        ((kit.vendMode && isModern(kit.atMachine)) ||
          Math.hypot(kit.pos.x - MODERN.x, kit.pos.z - modernZ('deserto')) < 8)
          ? kit.audioContext
          : null,
      // nei giri gratis non si paga: il server usa la puntata del giro che li ha dati
      pay: (bet, m, free) => spend(0, { type: 'wallet-slot', bet, m }, free ? 0 : -bet)
    });
    modernSlots.root.position.set(MODERN.x, 0, MODERN.z);
    modernSlots.root.rotation.y = Math.PI / 2;
    scene.add(modernSlots.root);
    for (const [k, m] of Object.entries(modernSlots.machines)) {
      m.wallet(kit.wallet);
      m.fill(kit.wallet?.vassoio?.['slot-' + k]);
      m.onChange(e => {
        const mine = kit.atMachine === 'slot-' + k;
        if (mine && e.state === 'gira') {
          kit.useN++;
          kit.useK = m.pullKey();
        }
        if (mine && e.state === 'risultato') {
          kit.useK = e.key || '';
          myPlay = { m: 'slot-' + k, k: kit.useK, n: kit.useN };
        }
        if (e.state === 'fermo' && kit.slotWallet?.m === k) {
          const w = kit.slotWallet.w;
          kit.slotWallet = null;
          kit.wallet = {
            btn: w.btn,
            gettoni: w.gettoni | 0,
            lega: w.lega || 0,
            vassoio: w.vassoio || {},
            gratis: w.gratis || {}
          };
          walletShow();
          if (Number.isInteger(w.slot.jackpot)) modernSlots.jackpot({ [k]: w.slot.jackpot });
          if (w.slot.btn) notice('JACKPOT! +' + w.slot.btn + ' BTN', 'info');
        }
        // giri gratis: il prossimo parte da solo, finché sei davanti alla macchina
        if (mine && e.state === 'scegli' && m.freeLeft() > 0)
          setTimeout(() => {
            if (kit.atMachine === 'slot-' + k && kit.vendMode && m.state() === 'scegli' && m.freeLeft() > 0)
              slotPull();
          }, 700);
        slotButtons();
      });
    }
    modernSlots.jackpot(app.slotJackpots?.());
    joinModern();
  });
  nuovoCaricatore().load(new URL('models/slot.glb', import.meta.url).href, gltf => {
    kit.slots = createSlots(gltf, {
      sound: nearSound({ x: SLOTS.x, z: SLOTS.z }),
      audio: slotAudio,
      pay: (bet, m) => spend(0, { type: 'wallet-slot', bet, m }, -bet)
    });
    kit.slots.root.position.set(SLOTS.x, 0, SLOTS.z);
    kit.slots.root.rotation.y = Math.PI / 2;
    kit.slots.root.scale.setScalar(SLOT_SCALE);
    scene.add(kit.slots.root);
    for (const [k, m] of Object.entries(kit.slots.machines)) {
      m.wallet(kit.wallet);
      // il risultato del tuo giro: gli altri vedono girare la tua macchina con gli stessi simboli
      // (docs/partite-dal-vivo.md): leva tirata → giro nuovo con la sola puntata, così gli altri vedono partire i rulli
      // subito; poi lo stesso giro col risultato
      m.onChange(e => {
        if (kit.atMachine === 'slot-' + k && e.state === 'gira') {
          kit.useN++;
          kit.useK = String(m.betNow());
        }
        if (kit.atMachine === 'slot-' + k && e.state === 'risultato') {
          kit.useK = e.key || '';
          myPlay = { m: 'slot-' + k, k: kit.useK, n: kit.useN };
        }
        // rulli fermi: adesso il saldo nuovo (e l'avviso del jackpot)
        if (e.state === 'fermo' && kit.slotWallet?.m === k) {
          const w = kit.slotWallet.w;
          kit.slotWallet = null;
          kit.wallet = { btn: w.btn, gettoni: w.gettoni | 0, lega: w.lega || 0, vassoio: w.vassoio || {} };
          walletShow();
          if (Number.isInteger(w.slot.jackpot)) kit.slots.jackpot(w.slot.jackpot);
          if (w.slot.btn) notice('JACKPOT! +' + w.slot.btn + ' BTN', 'info');
        }
        slotButtons();
      });
    }
    kit.slots.jackpot(app.slotJackpot?.());
    joinModern();
  });
  const machineOf = m =>
    isAirhockey(m)
      ? airhockey?.seat(Number(m.slice(10)) || 0) || null
      : isPingpong(m)
        ? pingpong?.seat(Number(m.slice(9)) || 0) || null
        : isBowling(m)
          ? bowling.seat(Number(m.slice(8)) || 0)
          : isFreccette(m)
            ? freccette.seat(0)
            : isRoulette(m)
              ? roulette?.seat(Number(m.slice(9)) || 0) || null
              : isBlackjack(m)
                ? blackjack?.seat(Number(m.slice(10)) || 0) || null
                : isSlot(m)
                  ? kit.slots?.machines[m.slice(5)] || modernSlots?.machines[m.slice(5)] || null
                  : m === 'pop'
                    ? kit.pop
                    : m === 'dog'
                      ? kit.dog
                      : m === 'birre'
                        ? birre
                        : m === 'coin'
                          ? kit.coinBox
                          : kit.vend;
  const vendExit = document.createElement('button'),
    eatButton = document.createElement('button'),
    drinkButton = document.createElement('button');
  vendExit.textContent = 'Esci' + (touch ? '' : ' (Esc)');
  vendExit.hidden = eatButton.hidden = drinkButton.hidden = true;
  // Plancia (plancia.js): «Esci» è il «✕ Esci» unico in basso a sinistra; «Mangia» e «Bevi» (quello che hai in mano)
  // stanno accanto al tasto d'azione
  vendExit.dataset.zona = 'uscita';
  eatButton.dataset.zona = drinkButton.dataset.zona = 'mano';
  dock.append(vendExit, eatButton, drinkButton);
  // alla slot: puntata 1 · 2 · 3 gettoni (tasti 1, 2, 3) e «Tira la leva» (Spazio); si tira anche toccando la leva
  const slotBar = document.createElement('div');
  slotBar.hidden = true;
  slotBar.style.cssText = 'order:3;display:flex;gap:8px;flex-wrap:wrap;justify-content:center';
  // quattro tasti: le classiche ne usano tre (1 · 2 · 3), le moderne quattro (1 · 2 · 5 · 10, tasti 1-4)
  const betButtons = [1, 2, 3, 4].map(i => {
    const b = document.createElement('button');
    b.onclick = () => slotBet(i);
    return b;
  });
  const pullButton = document.createElement('button');
  pullButton.onclick = () => slotPull();
  slotBar.append(...betButtons, pullButton);
  for (const b of [...betButtons, pullButton]) targhette(b);
  dock.append(slotBar);
  // i: il tasto (1-4); la puntata è quella della macchina (le moderne: 1, 2, 5 o 10)
  function slotBet(i) {
    if (isRoulette(kit.atMachine)) return roulette?.key('Digit' + i);
    if (isBlackjack(kit.atMachine)) return blackjack?.key('Digit' + i);
    const m = isSlot(kit.atMachine) && machineOf(kit.atMachine);
    const n = (m?.bets || [1, 2, 3])[i - 1];
    if (m && n) {
      m.bet(n);
      vendSound('tasto');
      slotButtons();
    }
  }
  function slotPull(what) {
    // blackjack: Spazio (carte o carta), frecce, S, D, T (blackjack.js, key)
    if (isBlackjack(kit.atMachine)) return blackjack?.key(what || 'Space');
    if (isRoulette(kit.atMachine)) {
      // «prendi» (tasto P): non mentre la pallina gira, la vincita è già nel vassoio ma non si deve vedere
      if (/^Arrow/.test(what || '')) return roulette?.key(what); // frecce: la vista libera
      if (what !== 'prendi') return roulette?.key(what === 'togli' ? 'KeyT' : 'Space');
      if (!roulette?.hiding()) takeTray('roulette');
      return slotButtons();
    }
    const m = isSlot(kit.atMachine) && machineOf(kit.atMachine);
    // minigioco delle slot moderne: GIRA (Spazio) fa il passo (tira, apri, gira il timone)
    if (m?.bonusActive?.()) {
      m.bonusStep();
      slotButtons();
      return;
    }
    if (m && m.state() === 'scegli' && !m.pull())
      notice(
        Number.isInteger(kit.wallet?.btn) ? INSERT_COIN : 'Saldo in arrivo… riprova tra un attimo',
        'info'
      );
    slotButtons();
  }
  // «Prendi»: quello che c'è nel vassoio della macchina davanti a te va nel saldo
  const takeButton = document.createElement('button');
  takeButton.hidden = true;
  takeButton.style.cssText = 'order:3';
  targhette(takeButton);
  // il vassoio della macchina: la roulette ne ha uno per tutti i posti
  const trayKey = m => (isRoulette(m) ? 'roulette' : m);
  takeButton.onclick = () => {
    takeTray(trayKey(kit.atMachine));
    slotButtons();
  };
  dock.append(takeButton);
  kit.slotUi = true;
  function slotButtons() {
    const t =
      kit.vendMode &&
      (kit.atMachine === 'coin' ||
        isSlot(kit.atMachine) ||
        (isRoulette(kit.atMachine) && !roulette?.hiding()))
        ? trayOf(trayKey(kit.atMachine))
        : null;
    takeButton.hidden = !(t && (t.gettoni || t.btn));
    if (!takeButton.hidden)
      takeButton.textContent =
        'Prendi · ' +
        [t.gettoni ? t.gettoni + ' gettoni' : '', t.btn ? t.btn + ' BTN' : ''].filter(Boolean).join(' · ') +
        (touch ? '' : ' (P)');
    const m = isSlot(kit.atMachine) ? machineOf(kit.atMachine) : null;
    slotBar.hidden = !m || !kit.vendMode;
    if (slotBar.hidden) return;
    const bet = m.betNow(),
      bets = m.bets || [1, 2, 3],
      free = m.freeLeft?.() || 0;
    betButtons.forEach((b, i) => {
      b.hidden = i >= bets.length;
      b.textContent = 'Punta ' + bets[i] + (touch ? '' : ' (' + (i + 1) + ')');
      b.classList.toggle('scelto', bets[i] === bet);
      b.disabled = m.state() !== 'scegli' || free > 0;
    });
    const game = m.bonusActive?.();
    pullButton.disabled = m.state() !== 'scegli' && !game;
    pullButton.textContent =
      (game
        ? m.bonusVerb().charAt(0) + m.bonusVerb().slice(1).toLowerCase()
        : free > 0
          ? 'Giro gratis · ne restano ' + free
          : (m.modern ? 'Gira · ' : 'Tira la leva · ') + bet + (bet > 1 ? ' gettoni' : ' gettone')) +
      (touch ? '' : ' (Spazio)');
  }
  // chi sta usando una macchinetta (un altro): il suo nome, o null
  function machineBusy(m) {
    if (m === 'freccette-0') return null; // il bersaglio lo usano in tanti (partita online): decide freccette.js
    for (const c of kit.peers.values()) if (c.useWanted?.m === m) return c.userName || 'un amico';
    return null;
  }
  // ordini lasciati (scelta del proprietario, 28 novembre 2026): si può andare via mentre la macchinetta prepara;
  // l'ordine resta nella posa (orders) finché sei nel club, la macchinetta finisce per tutti e chiunque passi può
  // ritirare il prodotto. Se esci dal club il prodotto si butta e la macchinetta torna libera.
  const myOrders = new Map(); // macchinetta → {k, n} dei tuoi ordini lasciati
  let myPlay = null; // l'ultimo ordine fatto alla macchinetta che stai usando
  // «👁» (nella Plancia) alle macchinette non fa niente, la vista è la loro: si nasconde, tranne al ping pong che lo usa
  const mostraOcchio = si => {
    const occhio = el.querySelector('.l3d-pdx button[aria-pressed]');
    if (occhio) occhio.hidden = !si;
  };
  function enterMachine(m) {
    const machine = machineOf(m);
    // le mani: la lattina di birra va nella sinistra (come la cola), il resto nella destra
    if (!machine || machineBusy(m)) return;
    if (m === 'birre' ? kit.drink : m !== 'pop' && m !== 'coin' && !isSlot(m) && kit.held) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    kit.atMachine = m;
    if (isRoulette(m) || isBlackjack(m) || isAirhockey(m) || isPingpong(m) || isBowling(m) || isFreccette(m))
      machine.enter();
    kit.useK = '';
    myPlay = null;
    // alla slot che sta finendo il giro di un altro: si ferma subito, così si gioca
    if (isSlot(m) && machine.state() !== 'scegli') machine.reset();
    kit.vendMode = true;
    mostraOcchio(isPingpong(m));
    resetMovement();
    kit.me.root.visible = false;
    actB.hidden = true;
    stick.hidden = true;
    vendExit.hidden = false;
    kit.near = null;
    walletShow();
    slotButtons();
  }
  function exitVend() {
    if (!kit.vendMode) return;
    if (isRoulette(kit.atMachine)) roulette?.leave();
    if (isBlackjack(kit.atMachine)) blackjack?.leave();
    if (isAirhockey(kit.atMachine)) airhockey?.leave();
    if (isPingpong(kit.atMachine)) pingpong?.leave();
    if (isBowling(kit.atMachine)) bowling.leave();
    if (isFreccette(kit.atMachine)) freccette.leave();
    // andando via mentre prepara (o col prodotto pronto) l'ordine resta: la macchinetta finisce e lo tiene lì
    const machine = machineOf(kit.atMachine);
    // (i gettoni no: sono già nel saldo, la macchinetta finisce di farli cadere e poi svuota la vaschetta)
    if (
      machine &&
      kit.atMachine !== 'coin' &&
      !isSlot(kit.atMachine) &&
      machine.state() !== 'scegli' &&
      myPlay?.m === kit.atMachine
    )
      myOrders.set(kit.atMachine, { k: myPlay.k, n: myPlay.n });
    kit.vendMode = false;
    mostraOcchio(true);
    kit.atMachine = null;
    vendExit.hidden = true;
    kit.me.root.visible = true;
    stick.hidden = !touch;
    kit.near = null;
    restoreActivityView();
    slotButtons();
  }
  vendExit.onclick = exitVend;
  // un tocco sulla macchinetta: tasto, bevanda, oppure il prodotto pronto
  const vendRay = new THREE.Raycaster(),
    vendNDC = new THREE.Vector2();
  el.addEventListener(
    'pointerdown',
    e => {
      const machine = machineOf(kit.atMachine);
      if (!kit.vendMode || !machine || e.target.tagName !== 'CANVAS') return;
      e.stopPropagation();
      e.preventDefault();
      // ping pong: il tocco è la battuta o il colpo, dove punta sul tavolo (pingpong.js)
      if (isPingpong(kit.atMachine))
        return pingpong?.tap(e.clientX, e.clientY, e.target.getBoundingClientRect(), e.button);
      // bowling: nella rincorsa il tocco sulla pista lascia la palla verso quel punto (bowling.js)
      if (isBowling(kit.atMachine))
        return bowling.tap(e.clientX, e.clientY, e.target.getBoundingClientRect());
      // freccette: il tocco comincia a spostare la mira (freccette.js)
      if (isFreccette(kit.atMachine)) return freccette.tap(e.clientX, e.clientY);
      const b = host.getBoundingClientRect();
      vendNDC.set((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height);
      vendRay.setFromCamera(vendNDC, camera);
      const hit = vendRay.intersectObject(machine.root, true)[0];
      if (!hit) return;
      if (kit.atMachine === 'pop') {
        // le mani: il cartoccio va nella destra, la cola nella sinistra; se sono già piene, il tasto non parte
        let o = hit.object;
        while (o && !o.userData.popcorn) o = o.parent;
        const v = o?.userData.popcorn;
        if (!v) return;
        if (
          v.type === 'key' &&
          kit.pop.state() === 'scegli' &&
          ((v.key !== 'cola' && kit.held) || (v.key !== 'popcorn' && kit.drink))
        ) {
          vendSound('errore');
          return;
        }
        // un ordine lasciato da un altro: si ritira solo con la mano giusta libera
        if (v.type === 'item' && kit.pop.ready().some(p => (p.id === 'popcorn' ? kit.held : kit.drink))) {
          vendSound('errore');
          return;
        }
        kit.pop.hit(hit.object);
        if (v.type === 'item') {
          const got = kit.pop.take();
          if (got) {
            kit.useT++;
            for (const p of got) p.id === 'popcorn' ? holdPopcorn() : holdCola();
            exitVend();
          }
        }
        return;
      }
      if (isAirhockey(kit.atMachine)) return; // il piattello lo muove airhockey.js (segue il dito)
      if (isRoulette(kit.atMachine)) {
        roulette?.tap(hit);
        slotButtons();
        return;
      } // un tocco sul panno: la fiche sulla puntata
      if (isBlackjack(kit.atMachine)) return void blackjack?.tap(hit); // un tocco sul panno: la fiche nel cerchio
      if (kit.atMachine === 'coin') {
        if (kit.coinBox.hit(hit.object)?.type === 'tray') takeTray('coin');
        slotButtons();
        return;
      } // tasti 1 · 5 · 10 BTN, o la vaschetta
      if (isSlot(kit.atMachine)) {
        const v = machine.hit(hit.object);
        if (v === false) notice(INSERT_COIN, 'info');
        else if (v?.type === 'tray') takeTray(kit.atMachine);
        slotButtons();
        return;
      } // la leva o il vassoio
      if (kit.atMachine === 'birre') {
        // la lattina pronta nel vano: si tocca e va nella mano sinistra
        if (birre.hit(hit.object)?.type === 'item' && !kit.drink) {
          const got = birre.take();
          if (got) {
            kit.useT++;
            holdBirra(got.k);
            exitVend();
          }
        }
        return;
      }
      if (kit.atMachine === 'dog') {
        // l'hot dog pronto nello sportello: si tocca e va nella mano destra
        const v = kit.dog.hit(hit.object);
        if (v?.type === 'item') {
          const got = kit.dog.take();
          if (got) {
            kit.useT++;
            holdProduct(makeHeldHotdog(kit.dogGltf, got.k));
            exitVend();
          }
        }
        return;
      }
      const readyMesh = kit.vend.ready()?.mesh;
      let onReady = false;
      for (let q = hit.object; q; q = q.parent) if (q === readyMesh) onReady = true;
      const v = kit.vend.hit(hit.object);
      if (onReady || v?.type === 'flap' || v?.type === 'cup') {
        const product = kit.vend.take();
        if (product) {
          kit.useT++;
          holdProduct(makeHeld(kit.vendGltf, product));
          exitVend();
        }
      }
    },
    true
  );
  function holdProduct(item) {
    kit.held = item;
    kit.heldBites = 0;
    kit.held.group.scale.setScalar(HELD_SCALE);
    scene.add(kit.held.group);
    const product = item.product;
    eatButton.textContent = (product.pack ? 'Mangia' : 'Bevi') + ' · ' + product.name + (touch ? '' : ' (F)');
    eatButton.hidden = false;
    drinkLabel();
  }
  const holdPopcorn = () => kit.popGltf && holdProduct(makeHeldPopcorn(kit.popGltf));
  function holdBirra(k) {
    if (!birreGltf) return;
    holdCola(makeHeldBirra(birreGltf, k));
  }
  // la bibita nella mano sinistra: la cola del carrello o la lattina del distributore (item)
  function holdCola(item) {
    if (!item && !kit.popGltf) return;
    kit.drink = item || makeHeldCola(kit.popGltf);
    kit.drinkSips = 0;
    kit.drink.group.scale.setScalar(HELD_SCALE);
    scene.add(kit.drink.group);
    drinkButton.hidden = false;
    drinkLabel();
  }
  // tutto con la F (scelta del proprietario): prima quello che hai nella destra, poi la cola
  function drinkLabel() {
    if (kit.drink)
      drinkButton.textContent = 'Bevi · ' + kit.drink.product.name + (touch || kit.held ? '' : ' (F)');
  }
  function eat() {
    if (!kit.held || !kit.held.left()) return;
    const left = kit.held.bite();
    kit.heldBites++;
    vendSound(kit.held.product.pack ? 'morso' : 'sorso');
    (kit.me.fx || (kit.me.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).bite = 0;
    if (!left) {
      const done = kit.held;
      kit.held = null;
      eatButton.hidden = true;
      setTimeout(() => done.group.removeFromParent(), 450);
      drinkLabel();
    }
  }
  eatButton.onclick = eat;
  function drinkCola() {
    if (!kit.drink || !kit.drink.left()) return;
    const left = kit.drink.bite();
    kit.drinkSips++;
    vendSound('sorso');
    kit.mySip = 0;
    (kit.me.fx || (kit.me.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).sip = 0;
    if (!left) {
      const done = kit.drink;
      kit.drink = null;
      drinkButton.hidden = true;
      setTimeout(() => done.group.removeFromParent(), 700);
    }
  }
  drinkButton.onclick = drinkCola;
  // il prodotto segue la mano del personaggio (0 la destra, 1 la sinistra): in piedi, dritto, girato come lui
  const handPoint = new THREE.Vector3();
  function toHand(c, group, hand = 0) {
    c.elbows[hand].updateWorldMatrix(true, false);
    handPoint.set(0, -0.3, 0.12);
    c.elbows[hand].localToWorld(handPoint);
    group.position.set(handPoint.x, handPoint.y - 0.1, handPoint.z);
    group.rotation.set(0, c.root.rotation.y, 0);
    group.visible = c.root.visible;
  }
  // portabicchiere del divanetto del cinema più vicino, dalla parte del posto (models/divanetto.glb: braccioli a
  // ±0,665 m, 64 cm d'altezza, 18 cm verso lo schermo)
  const holderPoint = new THREE.Vector3();
  function holderAt(x, z) {
    let best = null,
      bd = 1e9;
    for (const s of cinemaSofas) {
      const d = Math.hypot(s.position.x - x, s.position.z - z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    if (!best || bd > 1.2) return null;
    return holderPoint.set(
      best.position.x + (x >= best.position.x ? 0.665 : -0.665),
      best.position.y + 0.632,
      best.position.z + 0.18
    );
  }
  // la cola nel portabicchiere; a ogni sorso sale per un attimo verso la bocca (sip = secondi dal sorso)
  const mouth = new THREE.Vector3();
  function cupInHolder(group, at, sip, head) {
    group.scale.setScalar(CUP_SCALE);
    group.rotation.set(0, Math.PI, 0);
    group.position.copy(at);
    group.visible = true;
    if (sip < 1.2 && head) {
      const k = Math.sin(Math.min(1, sip / 1.2) * Math.PI);
      group.position.lerp(head, k * 0.85);
    }
  }
  const seatedCup = () => !!(kit.seating && kit.seating.sit && kit.drink);
  const heldPose = () => ({
    ...(kit.held && kit.held.left()
      ? { snack: { id: kit.held.product.id, left: kit.held.left(), n: kit.heldBites } }
      : {}),
    ...(kit.drink && kit.drink.left()
      ? {
          drink: {
            id: kit.drink.product.id,
            left: kit.drink.left(),
            n: kit.drinkSips,
            ...(seatedCup() ? { cup: 1 } : {})
          }
        }
      : {}),
    ...(myOrders.size ? { orders: [...myOrders].map(([m, o]) => ({ m, k: o.k, n: o.n })) } : {}),
    // seduti alla roulette: gli altri ti vedono sulla poltrona (sostituisce la posa in giro: roulette.js, seatPose)
    ...((isRoulette(kit.atMachine) && kit.vendMode && roulette?.seatPose()) || {}),
    ...((isBlackjack(kit.atMachine) && kit.vendMode && blackjack?.seatPose()) || {}),
    ...(kit.atMachine
      ? {
          use: {
            m: kit.atMachine,
            k:
              kit.atMachine === 'vend' && kit.vend?.state() === 'scegli'
                ? kit.vend.typed()
                : kit.atMachine === 'dog' && kit.dog?.state() === 'scegli'
                  ? kit.dog.typed()
                  : kit.useK,
            n: kit.useN,
            t: kit.useT
          }
        }
      : {})
  });
  const PRODUCTS = new Map([...SNACKS, ...DRINKS].map(p => [p.id, p]));
  const heldFor = id =>
    id === 'popcorn'
      ? kit.popGltf
        ? makeHeldPopcorn(kit.popGltf)
        : null
      : id.startsWith('hotdog-')
        ? kit.dogGltf
          ? makeHeldHotdog(kit.dogGltf, id.slice(7))
          : null
        : PRODUCTS.has(id) && kit.vendGltf
          ? makeHeld(kit.vendGltf, PRODUCTS.get(id))
          : null;
  // gli altri: il prodotto in mano come nella loro posa; a ogni morso nuovo il braccio sale alla bocca
  function peerSnack(c) {
    const want = c.snackWanted;
    if (c.snack && (!want || c.snack.product.id !== want.id)) {
      c.snack.group.removeFromParent();
      c.snack = null;
    }
    if (want && !c.snack) {
      c.snack = heldFor(want.id);
      if (c.snack) {
        c.snack.group.scale.setScalar(HELD_SCALE);
        scene.add(c.snack.group);
        c.snackN = want.n;
      }
    }
    if (!c.snack) return;
    if (want.n !== c.snackN) {
      c.snackN = want.n;
      (c.fx || (c.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).bite = 0;
    }
    while (c.snack.left() > want.left) c.snack.bite();
    c.snack.update(kit.peerDt);
    toHand(c, c.snack.group);
  }
  function peerDrink(c) {
    const want = c.drinkWanted;
    if (c.drink && (!want || c.drink.product.id !== want.id)) {
      c.drink.group.removeFromParent();
      c.drink = null;
    }
    // la cola del carrello, la lattina di birra (birra-b, birra-r, birra-s) o il bicchiere del bar (bar-…)
    const beer = want?.id?.startsWith('birra-'),
      bar = want?.id?.startsWith('bar-');
    if (want && !c.drink && (bar || (beer ? birreGltf : kit.popGltf))) {
      c.drink = bar
        ? heldBar(want.id)
        : beer
          ? makeHeldBirra(birreGltf, want.id.slice(6))
          : makeHeldCola(kit.popGltf);
      if (!c.drink) return; // il modello della sala poker non è ancora arrivato
      scene.add(c.drink.group);
      c.drinkN = want.n;
      c.sip = 9;
    }
    if (!c.drink) return;
    if (want.n !== c.drinkN) {
      c.drinkN = want.n;
      c.sip = 0;
      (c.fx || (c.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).sip = 0;
    }
    c.sip = (c.sip ?? 9) + kit.peerDt;
    while (c.drink.left() > want.left) c.drink.bite();
    c.drink.update(kit.peerDt);
    const at = want.cup && c.pose?.station === 'seat' ? holderAt(c.pose.x, c.pose.z) : null;
    if (at) {
      c.head.updateWorldMatrix(true, false);
      c.head.getWorldPosition(mouth);
      mouth.y -= 0.05;
      cupInHolder(c.drink.group, at, c.sip, mouth);
    } else {
      c.drink.group.scale.setScalar(HELD_SCALE);
      toHand(c, c.drink.group, 1);
    }
  }
  // le macchinette usate dagli altri: la tua fa quello che fa la loro (scelte, prodotto che scende, preso)
  // Gli ordini lasciati (orders nella posa) finiscono anche qui: se l'hai visto partire continua, se no parte adesso.
  const remote = {
      vend: null,
      pop: null,
      dog: null,
      birre: null,
      coin: null,
      'slot-rossa': null,
      'slot-oro': null,
      'slot-nera': null,
      ...Object.fromEntries(MODERN_MACHINES.map(k => ['slot-' + k, null]))
    },
    seenOrders = new Set(); // ordini già partiti qui: 'chi:n'
  function peerMachines() {
    // ping pong in due: i giocatori li disegna pingpong.js, con la racchetta in mano; le persone della Lobby ai due posti
    // no (persone.js le ha appena rese visibili, poi chiama questa)
    if (pingpong?.copre())
      for (const c of kit.peers.values()) if (/^pingpong-/.test(c.useWanted?.m || '')) c.root.visible = false;
    // bowling: chi gioca (o si allena) lo disegna bowling.js, col suo tiro
    for (const [id, c] of kit.peers) if (bowling.copre(id)) c.root.visible = false;
    for (const m of Object.keys(remote)) {
      const machine = machineOf(m);
      if (!machine) continue;
      let user = null,
        userId = null,
        order = null;
      for (const [id, c] of kit.peers) {
        if (!user && c.useWanted?.m === m) {
          user = c;
          userId = id;
        }
        const o = !order && c.ordersWanted?.find(x => x.m === m);
        if (o) order = { id, ...o };
      }
      // il tuo ordine lasciato è stato ritirato (da te o da un altro): la macchinetta è tornata a «scegli»
      if (myOrders.has(m) && kit.atMachine !== m && machine.state() === 'scegli') myOrders.delete(m);
      if (kit.atMachine === m) {
        remote[m] = null;
        // l'ha presa un altro un attimo prima: si lascia a lui
        if (user) {
          exitVend();
          notice('La sta usando ' + (user.userName || 'un amico'), 'info');
        }
        continue;
      }
      const u = user?.useWanted,
        r = remote[m];
      if (!u) {
        remote[m] = null;
        // gettoni: nessuno la usa più, finisce di farli cadere e poi svuota la vaschetta
        // (le slot uguale: finiscono il giro, poi il vassoio si svuota)
        if (m === 'coin' || isSlot(m)) {
          if (machine.state() === 'scegli') machine.reset();
          continue;
        }
        const key = order && order.id + ':' + order.n;
        if (order && !seenOrders.has(key)) {
          seenOrders.add(key);
          if (machine.state() === 'scegli') machine.play(order.k);
        }
        // nessuno la usa e nessun ordine lasciato (chi aveva ordinato è uscito dal club): torna libera
        else if (!order && !myOrders.has(m) && machine.state() !== 'scegli') machine.reset();
        continue;
      }
      if (!r || r.who !== user) {
        remote[m] = { who: user, n: u.n, t: u.t };
        // slot: arrivato a giro già partito i rulli girano e aspettano il risultato; a macchina ferma stanno sui
        // simboli dell'ultimo giro (docs/partite-dal-vivo.md)
        if (isSlot(m)) {
          if (machine.isPull ? machine.isPull(u.k) : /^[123]$/.test(u.k)) machine.play(u.k);
          else machine.land(u.k);
        }
        continue;
      } // si comincia a guardare da adesso
      if (u.n !== r.n) {
        r.n = u.n;
        seenOrders.add(userId + ':' + u.n);
        if (machine.state() !== 'scegli') machine.reset();
        machine.play(u.k);
      } else if (isSlot(m) && machine.waiting())
        machine.play(u.k); // il risultato del giro partito con la leva
      else if (m !== 'pop' && machine.state() === 'scegli') machine.typing(u.k);
      if (u.t !== r.t) {
        r.t = u.t;
        machine.take();
      }
    }
  }
  return {
    COIN,
    COUNTER_THIRD,
    SLOTS,
    SLOT_SCALE,
    cupInHolder,
    drinkCola,
    eat,
    enterMachine,
    exitVend,
    heldPose,
    holderAt,
    isSlot,
    machineBusy,
    machineOf,
    mouth,
    peerDrink,
    peerMachines,
    peerSnack,
    seatedCup,
    slotBet,
    slotButtons,
    slotPull,
    slotZ,
    toHand
  };
}
