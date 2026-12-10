import { ARCADE, BOARD, H } from './costanti.js?v=ad27530f7e';
import { buildBalilla } from './balilla.js?v=8c629c7fca';
import { buildGTCabinets } from './cabinati-gt.js?v=4645808d15';
import { buildCabinets } from './cabinets.js?v=cb09aaf0f2';
import * as THREE from 'three';
import { neonText } from './textures.js?v=0545bdbd8d';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { playBalillaSound } from './balilla-sounds.js?v=b6a48f4677';
import { INSERT_COIN } from '../coin-games.js?v=52bdb21b55';
import { buildFlipper, FLIPPER_AT, GT_AT } from './flipper3d.js?v=7e68c69b33';
import { blip } from '../suoni-brevi.js?v=2938b5dc93';
import { buildOrologio } from './orologio.js?v=de4a73a5da';

export function buildArcade(kit) {
  const {
    amber,
    app,
    avail,
    box,
    el,
    glow,
    groundTint,
    mixPanel,
    notice,
    plane,
    point,
    resetMovement,
    scene,
    shadeMap,
    solid,
    spots,
    std,
    unlockCinemaSound,
    vendSound,
    volumeControl
  } = kit;
  // ========== SALA ARCADE (x -19…-7) ==========
  buildOrologio(scene); // l'orologio delle palle da biliardo sul muro sopra il blackjack (orologio.js)
  const list = ARCADE.filter(([k]) => avail.has(k));
  list.push(['ruggine-89', 'Ruggine 89', '#ffb448']);
  const known = new Set(
    [...ARCADE, ...BOARD]
      .map(([key]) => key)
      // binotto-gt: i suoi 4 cabinati da guida arrivano con la tappa 3 (docs/binotto-gt.md), per ora nessun cabinato
      .concat(['ruggine-89', 'biliardo', 'lavagna-spazio-libero', 'cinema-streamer', 'binotto-gt'])
  );
  for (const key of avail) if (key && !known.has(key)) list.push([key, key.replaceAll('-', ' '), '#82becd']);
  let tableLevel = 0.8,
    tableRoomGain = 0,
    tableBus = null;
  const tableVolume = volumeControl('Calcio balilla · tutti', null, 0.8, v => {
    tableLevel = v;
    unlockCinemaSound();
  });
  function setTableVolume(percent) {
    tableLevel = percent / 100;
    tableVolume.input.value = String(percent);
    tableVolume.out.textContent = percent + '%';
  }
  setTableVolume(app.tableVolume?.() ?? 80);
  tableVolume.input.onchange = () =>
    app.balillaSend?.({ type: 'table-volume', percent: Number(tableVolume.input.value) });
  mixPanel.append(tableVolume.wrap);
  // Suoni del calcio balilla, più forti o più piano secondo il colpo (power 0…1):
  // piede = plastica dura "toc", sponda = legno sordo, palo = metallo, gol = colpo in fondo e palla che scende nel canale,
  // rimessa = palla che cade nel foro e rotola.
  let tableNoise = null;
  function tableSound(type, power = 0.6) {
    const ctx = kit.audioContext;
    if (!kit.active || !tableRoomGain || !soundAllowed() || ctx?.state !== 'running') return;
    if (!tableBus) {
      tableBus = ctx.createGain();
      tableBus.connect(ctx.destination);
    }
    tableBus.gain.value = tableLevel * tableRoomGain;
    // suoni veri registrati al tavolo (finché non sono caricati resta il suono sintetizzato qui sotto)
    const intensity = THREE.MathUtils.clamp(power, 0, 1);
    const p = 0.035 + 0.965 * Math.pow(intensity, 1.3);
    if (playBalillaSound(ctx, tableBus, type, p)) return;
    if (!tableNoise) {
      tableNoise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
      const d = tableNoise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const now = ctx.currentTime;
    const hit = (freq, q, decay, level, delay = 0) => {
      const src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        g = ctx.createGain();
      src.buffer = tableNoise;
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      g.gain.setValueAtTime(Math.max(0.0002, level), now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + decay);
      src.connect(bp).connect(g).connect(tableBus);
      src.onended = () => {
        src.disconnect();
        bp.disconnect();
        g.disconnect();
      };
      src.start(now + delay, Math.random() * 0.1);
      src.stop(now + delay + decay + 0.02);
    };
    const tone = (hz, decay, level, delay = 0) =>
      blip(ctx, tableBus, { at: now + delay, hz, to: hz * 0.7, decay, level });
    if (type === 'kick') {
      hit(2600, 2.5, 0.022, 0.32 * p);
      hit(950, 5, 0.045, 0.22 * p);
      tone(460, 0.035, 0.07 * p);
    } else if (type === 'stop') {
      hit(1600, 4, 0.018, 0.11 * p);
      tone(320, 0.03, 0.05 * p);
    } else if (type === 'rail') {
      hit(520, 3.5, 0.075, 0.28 * p);
      tone(170, 0.09, 0.11 * p);
    } else if (type === 'post') {
      hit(1900, 12, 0.14, 0.17 * p);
      tone(1180, 0.18, 0.06 * p);
      tone(2650, 0.12, 0.025 * p);
    } else if (type === 'goal') {
      hit(320, 2.5, 0.14, 0.5 * p);
      tone(105, 0.16, 0.2 * p);
      for (let i = 0; i < 8; i++)
        hit(1450 - i * 70, 6, 0.03, 0.11 * p * (1 - i / 9), 0.2 + i * 0.075 + Math.random() * 0.02);
    } else if (type === 'throw') {
      hit(1300, 6, 0.03, 0.12, 0);
      hit(1200, 6, 0.03, 0.09, 0.06);
      hit(800, 3, 0.18, 0.06, 0.1);
    } else hit(900, 4, 0.04, 0.15 * p);
  }
  const tableFootball = buildBalilla(scene, el, app.balillaSend, tableSound, () => {
    notice(INSERT_COIN, 'info');
    vendSound('errore');
  });
  // flipper "Binottoland Grand Prix" (cabinet fatto in Blender, gioco in ../flipper/physics.js)
  // due flipper uno accanto all'altro: Grand Prix (F1) e Binotto GT (endurance), ognuno con la sua classifica.
  // "pinball" è quello a cui stai giocando (o il Grand Prix se non giochi): il resto della Lobby parla con lui
  const tables = { gp: null, gt: null };
  for (const kind of ['gp', 'gt'])
    tables[kind] = buildFlipper(scene, el, {
      kind,
      audio: () => kit.audioContext,
      allowed: soundAllowed,
      top: () => app.pinballTop?.(kind) || [],
      sendScore: score => app.pinballScore?.(score, kind),
      sendStart: () => app.pinballStart?.(kind),
      // partita dal vivo per chi guarda da vicino (docs/partite-dal-vivo.md)
      liveSend: msg => app.pinballLiveSend?.(msg),
      me: () => app.me?.()
    });
  let pinballKind = 'gp';
  const pinball = new Proxy(
    {},
    {
      get: (_, k) => {
        const t = tables[pinballKind];
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      }
    }
  );
  // volume dei flipper nel mixer (compare solo mentre giochi) e, sul telefono, la X in alto a destra per lasciarli
  const pinballVolume = volumeControl('Flipper', 'club3d-flipper-volume', 0.8, v => {
    for (const t of Object.values(tables)) {
      t.setVolume(v);
      t.wake();
    }
  });
  for (const t of Object.values(tables)) t.setVolume(pinballVolume.read());
  mixPanel.append(pinballVolume.wrap);
  // lasciare il flipper è il «✕ Esci» della Plancia, in basso a sinistra (plancia.js, data-zona «uscita»)
  const pinballExit = document.createElement('button');
  pinballExit.textContent = '✕';
  pinballExit.setAttribute('aria-label', 'Lascia il flipper');
  pinballExit.dataset.zona = 'uscita';
  pinballExit.style.display = 'none';
  pinballExit.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    pinball.close();
    resetMovement();
  });
  el.append(pinballExit);
  const playing = () => tableFootball.active || pinball.active; // si gioca al tavolo: niente camminata né avvisi
  scene.updateMatrixWorld(true);
  for (const [kind, at, label] of [
    ['gp', FLIPPER_AT, 'Flipper Grand Prix · Gioca'],
    ['gt', GT_AT, 'Flipper Binotto GT · Gioca']
  ]) {
    const st = tables[kind].stand();
    spots.push({
      x: st.x,
      z: st.z,
      hx: 0.3,
      hz: 0.14,
      pad: 0.55,
      label,
      where: 'Sala giochi',
      pinball: kind
    });
    const c = Math.cos(at.ry),
      sn = Math.sin(at.ry),
      xs = [],
      zs = [];
    for (const [lx, lz] of [
      [-0.43, -0.82],
      [0.43, -0.82],
      [-0.43, 0.8],
      [0.43, 0.8]
    ]) {
      xs.push(at.x + lx * c + lz * sn);
      zs.push(at.z - lx * sn + lz * c);
    }
    solid(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
  }
  // tavolo con manopole e manicotti (BALILLA_AT di balilla.js: girato di 90 gradi, lungo z)
  solid(-11.11, -9.87, -2.37, -0.91);
  for (const team of [0, 1])
    for (const pair of [0, 1]) {
      const anchor = tableFootball.pose(team * 2, 2, pair);
      const station = {
        x: anchor.x,
        z: anchor.z,
        hx: 0.13,
        hz: 0.14,
        pad: 0.35,
        label: pair ? 'Balilla · Attacco' : 'Balilla · Difesa',
        balilla: true,
        team,
        pair
      };
      spots.push(station);
    }
  // casse acustiche agli angoli delle sale: solo arredo. La radio del bancone suona uguale dappertutto (radio.js)
  const grille = std('#15171a', 0.88),
    cone = std('#333941', 0.55);
  for (const [cx, cz, halfX, halfZ] of [
    [0, 0, 6.4, 5.5],
    [-13, 0, 5.4, 5.5],
    [13, 0, 5.4, 5.5],
    [0, -12, 6.4, 5.4]
  ]) {
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const x = cx + side * halfX,
          z = cz + end * halfZ;
        const g = new THREE.Group();
        g.position.set(x, 2.63, z);
        g.lookAt(cx, 1.2, cz);
        scene.add(g);
        box(0.34, 0.53, 0.23, grille, 0, 0, 0, g);
        for (const [y, r] of [
          [-0.085, 0.108],
          [0.136, 0.05]
        ]) {
          const driver = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.82, 0.025, 24), cone);
          driver.rotation.x = Math.PI / 2;
          driver.position.set(0, y, 0.123);
          g.add(driver);
        }
        box(0.055, 0.012, 0.012, amber, 0.1, -0.22, 0.12, g);
      }
  }
  const demoMaterials = [];
  // Overhead gantries lead from the doorway to the cabinets. Diffuse strips
  // share their materials, including the slow two-colour dimmer.
  const steel = std('#293041', 0.4, 0.62);
  const banks = ['#56c6dd', '#e778ac'].map(
    color =>
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.35 })
  );
  for (const [n, x] of [-9.5, -12.6, -15.7, -18.1].entries()) {
    box(0.17, 0.12, 10.8, steel, x, H - 0.13, 0);
    for (const side of [-1, 1]) {
      const strip = banks[(n + Number(side > 0)) % 2];
      box(0.082, 0.026, 3.4, strip, x, H - 0.204, side * 3.18);
    }
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Cabinati: uno per gioco, fatti in Blender (cabinets.js, docs/cabinati.md)
  buildCabinets({
    scene,
    list,
    spots,
    solid,
    groundTint,
    shadeMap,
    demoMaterials,
    open: key => app.open(key)
  });
  // Binotto GT: i 4 cabinati da guida (cabinati-gt.js, docs/binotto-gt.md, tappa 3)
  if (avail.has('binotto-gt')) buildGTCabinets({ scene, spots, solid, app });
  // pulviscolo che galleggia nella luce delle sale (gira piano attorno al centro della stanza)
  const motes = [];
  for (const [cx, cz, tint] of [
    [-13, 0, '#c9b6ff'],
    [13, 0, '#fff0d4']
  ]) {
    const n = 320,
      pts = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 11;
      pts[i * 3 + 1] = 0.3 + Math.random() * (H - 0.5);
      pts[i * 3 + 2] = (Math.random() - 0.5) * 11;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const dots = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: tint,
        size: 0.012,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    dots.position.set(cx, 0, cz);
    scene.add(dots);
    motes.push(dots);
  }
  plane(
    3.4,
    0.85,
    new THREE.MeshBasicMaterial({
      map: neonText('ARCADE', '#3ee7ff'),
      transparent: true,
      depthWrite: false,
      color: new THREE.Color(2, 2, 2)
    }),
    -18.98,
    2.75,
    0,
    Math.PI / 2
  );
  point('#a855f7', 7, -13, 2.8, 0, 11);
  point('#22d3ee', 5, -17, 2.4, -4, 8);
  point('#ff2bd6', 5, -17, 2.4, 4, 8);
  point('#ffb347', 4, -9, 2.4, 0, 8);
  for (const [c, z] of [
    ['#22d3ee', -5.96],
    ['#ff2bd6', 5.96]
  ])
    box(11.8, 0.03, 0.03, glow(c, 3), -13, H - 0.12, z);
  return {
    banks,
    demoMaterials,
    motes,
    pinball,
    pinballExit,
    pinballVolume,
    playing,
    reducedMotion,
    setTableVolume,
    tableFootball,
    tableVolume,
    tables,
    get pinballKind() {
      return pinballKind;
    },
    set pinballKind(v) {
      pinballKind = v;
    },
    get tableBus() {
      return tableBus;
    },
    set tableBus(v) {
      tableBus = v;
    },
    get tableLevel() {
      return tableLevel;
    },
    set tableLevel(v) {
      tableLevel = v;
    },
    get tableRoomGain() {
      return tableRoomGain;
    },
    set tableRoomGain(v) {
      tableRoomGain = v;
    }
  };
}
