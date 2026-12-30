// Ruggine 89: corsa con combattimento nel deserto. Da soli: tu e gli avversari del livello, tre giri, colpi che
// stordiscono, bidoni di nitro. Con ?online: gara in più giocatori (docs/ruggine-89.md), il collegamento lo tiene
// l'app (ruggine-link.js) e qui arrivano stato, posizioni, colpi e bidoni degli altri.
import { creaRitmo } from '../binotto-gt/ritmo.js?v=6490502050';
import * as THREE from 'three';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';
import {
  N,
  HALF,
  frame,
  at,
  nearest,
  buildWorld,
  drawTrack,
  trackBox,
  rnd,
  LEVEL,
  MAX_LEVEL,
  LEVEL_KEY
} from './world.js?v=0de256b499';
import {
  Car,
  drive,
  aiInput,
  bump,
  Shots,
  levelSetup,
  PLAYER_START,
  RIVALS,
  gridSlot,
  setLaps
} from './cars.js?v=a0a1a5da15';
import { FX } from './fx.js?v=c05c5dd7b1';
import { Sfx } from './sound.js?v=0c4c3b1461';
import { createNetUI, nomeCorsa } from './online-ui.js?v=bf20fba693';
import { isTouchDevice } from '../touch-device.js?v=5806c563b0';

const $ = id => document.getElementById(id);
const ONLINE = new URLSearchParams(location.search).has('online');
let laps = 3;
// livello: pista e avversari cambiano a ogni livello (world.js, cars.js); il livello 1 è il GP della Raffineria
const RACE_NAME = LEVEL === 1 ? 'GP della Raffineria' : 'Raffineria · livello ' + LEVEL;
const rivals = levelSetup(LEVEL);
// telefono o computer: deciso in un solo punto per tutta l'app (touch-device.js, analisi 10.12)
const touch = isTouchDevice();
document.body.classList.toggle('touch', touch);
// sparo acceso o spento (corsa pulita: niente colpi, niente bidoni del nitro). Da soli resta ricordato sul telefono;
// nella gara in più giocatori lo decide chi crea (scelta del proprietario, 14 dicembre 2026)
const SPARO_KEY = 'ruggine.sparo';
let sparo = true;
if (!ONLINE)
  try {
    sparo = localStorage.getItem(SPARO_KEY) !== '0';
  } catch {
    /* niente memoria: acceso */
  }

// ---------- margini del telefono: li manda Binottoland (arcade-link.js); il gioco non parla più con Telegram ----------
const px = v => (Number.isFinite(+v) ? Math.max(0, Math.min(200, +v)) : 0);
function setInsets(ins) {
  const s = document.documentElement.style;
  for (const k of ['top', 'bottom', 'left', 'right']) {
    const o = ins[k];
    s.setProperty('--s' + k[0], (typeof o === 'object' && o ? px(o.system) + px(o.content) : px(o)) + 'px');
  }
}
addEventListener('message', e => {
  if (e.source === window.parent && e.data && e.data.insets) setInsets(e.data.insets);
});

// ---------- grafica ----------
const quality = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'media' : 'alta';
const host = $('gl');
// se la grafica 3D non parte si dice perché, invece di lasciare il tasto fermo su «Caricamento» (analisi 10.13);
// l'errore arriva anche al registro di Debug (frame-errors.js)
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('action').textContent = 'Grafica 3D non disponibile su questo dispositivo';
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'alta' ? 2 : 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900);
const world = buildWorld(scene, renderer, quality);
const fx = new FX(scene);
const sfx = new Sfx();
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.5, 0.92);
// bagliori solo con la grafica alta: sui telefoni pesano molto (analisi 10.8)
if (quality === 'alta') composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = host.clientWidth || 1,
    h = host.clientHeight || 1;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();

// minimappa
const mini = $('mini'),
  mg = mini.getContext('2d');
const trackImg = document.createElement('canvas');
trackImg.width = mini.width;
trackImg.height = mini.height;
const toMini = drawTrack(trackImg.getContext('2d'), mini.width, mini.height);

// ---------- auto ----------
// da soli: tu e gli avversari del livello; nella gara in più giocatori le auto le mette buildRace
let cars = ONLINE
  ? []
  : [
      new Car(scene, 0xffbd20, 89, 'Tu', false),
      ...rivals.map(r => new Car(scene, r.color, r.num, r.name, true))
    ];
let player = ONLINE ? null : cars[0];
const shots = new Shots(scene);
// colore e numero delle persone nella gara in più giocatori, per posto in sala (i bot hanno i loro, cars.js)
const COLORI = [
  [0xffbd20, 89],
  [0x3a6fd8, 12],
  [0xe05fa0, 27],
  [0xe8e4d8, 52],
  [0x3b3b3b, 64],
  [0xb6e03c, 71],
  [0x8a5a2b, 38],
  [0x6ec6ff, 95]
];
// guidata da questo telefono: da soli tutte; in gara la propria e, per chi guida i bot, i bot
const isLocal = c => !ONLINE || c.local;

// bidoni di nitro sul tracciato: si raccolgono passandoci sopra, ricompaiono dopo un po'
const canGeo = new THREE.BoxGeometry(0.7, 0.9, 0.45);
const canMat = new THREE.MeshStandardMaterial({
  color: '#c0321f',
  emissive: '#ff5a1a',
  emissiveIntensity: 0.6,
  roughness: 0.4,
  metalness: 0.5
});
const ringMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#ffb347').multiplyScalar(1.6),
  transparent: true,
  opacity: 0.7,
  depthWrite: false
});
const pickups = [70, 150, 260, 340, 430].map((i, k) => {
  const f = frame(i),
    lane = (k % 2 ? -1 : 1) * 2.2;
  const g = new THREE.Group();
  const can = new THREE.Mesh(canGeo, canMat);
  can.position.y = 0.7;
  can.castShadow = true;
  g.add(can);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  g.position.set(f.x + f.nx * lane, 0, f.z + f.nz * lane);
  scene.add(g);
  return { g, can, x: g.position.x, z: g.position.z, wait: 0 };
});

// sparo spento: niente tasto Colpo, niente bidoni, niente colpi in volo
function applySparo(on) {
  sparo = on;
  document.querySelector('[data-key="fire"]').hidden = !on;
  for (const p of pickups) p.g.visible = on && p.wait <= 0;
  if (!on) shots.clear();
  for (const b of document.querySelectorAll('[data-sparo]'))
    b.classList.toggle('on', (b.dataset.sparo === '1') === on);
  hint();
}
function hint() {
  const car = ONLINE && player ? 'Sei la n. ' + player.mesh.userData.num : 'Sei la gialla';
  $('hint').textContent = touch
    ? car + (sparo ? ' · Colpo per stordire · doppio tocco su Gas = nitro' : ' · corsa pulita')
    : car +
      ' · WASD o frecce per guidare' +
      (sparo ? ' · Spazio per sparare · Shift = nitro' : ' · corsa pulita');
}

// ---------- stato della gara ----------
let mode = 'grid',
  beforePause = 'race',
  count = 0,
  time = 0,
  view = 'follow',
  finishOrder = [];
function reset() {
  shots.clear();
  cars[0].place(...PLAYER_START);
  rivals.forEach((r, k) => cars[k + 1].place(...r.start));
  cars.forEach((c, j) => {
    c.skill = j === 0 ? 1 : rivals[j - 1].skill;
    c.aggr = j === 0 ? 1 : rivals[j - 1].aggr;
    c.finishTime = 0;
    c.lapStart = 0;
  });
  for (const p of pickups) {
    p.wait = 0;
    p.g.visible = sparo;
  }
  count = 3.2;
  time = 0;
  finishOrder = [];
  mode = 'count';
  $('title').textContent = RACE_NAME;
  $('action').textContent = 'Pausa';
  $('action').disabled = false;
  $('sheet').hidden = true;
  setLamps(0);
  hud();
}
function setLamps(n, go) {
  world.lamps.forEach((l, i) => {
    l.material.emissive.set(go ? '#3dff6a' : '#ff2a12');
    l.material.emissiveIntensity = go ? 3 : i < n ? 3 : 0;
  });
}

// ---------- comandi ----------
const keys = new Set(),
  fingers = new Map();
const bindings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'fire',
  ShiftLeft: 'nitro',
  ShiftRight: 'nitro'
};
const active = k => keys.has(k) || [...fingers.values()].includes(k);
addEventListener('keydown', e => {
  sfx.unlock();
  if (bindings[e.code]) {
    e.preventDefault();
    keys.add(bindings[e.code]);
  } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) action();
  else if (e.code === 'KeyV' && !e.repeat) toggleView();
});
addEventListener('keyup', e => keys.delete(bindings[e.code]));
document.querySelectorAll('[data-key]').forEach(btn => {
  btn.onpointerdown = e => {
    e.preventDefault();
    sfx.unlock();
    try {
      btn.setPointerCapture(e.pointerId);
    } catch (err) {
      /* niente */
    }
    fingers.set(e.pointerId, btn.dataset.key);
    btn.classList.add('held');
  };
  btn.onlostpointercapture =
    btn.onpointerup =
    btn.onpointercancel =
      e => {
        fingers.delete(e.pointerId);
        btn.classList.remove('held');
      };
});
addEventListener('pointerdown', () => sfx.unlock(), { capture: true });

// in gara con gli altri non ci si ferma: la corsa va avanti per tutti
function pause() {
  if (ONLINE) return;
  if (mode === 'race' || mode === 'count') {
    beforePause = mode;
    mode = 'pause';
    keys.clear();
    fingers.clear();
    $('signal').textContent = 'PAUSA';
    $('action').textContent = 'Riprendi';
  }
}
function action() {
  sfx.unlock();
  if (ONLINE) return;
  if (mode === 'pause') {
    mode = beforePause;
    $('action').textContent = 'Pausa';
    $('signal').textContent = '';
  } else if (mode === 'race' || mode === 'count') pause();
  else reset();
}
$('action').onclick = action;
let nextLevel = false;
$('sheetGo').onclick = () => {
  sfx.unlock();
  if (nextLevel) return goToLevel(LEVEL + 1);
  reset();
};
// cambia livello ricaricando la pagina con ?livello=N: strada, muri e minimappa si costruiscono sulla pista nuova
// (nella gara in più giocatori l'indirizzo tiene anche ?online)
function goToLevel(level) {
  const u = new URL(location.href);
  u.searchParams.set('livello', String(level));
  location.replace(u.href);
}
$('levelOne').onclick = () => {
  try {
    localStorage.setItem(LEVEL_KEY, '1');
  } catch {
    /* niente memoria: basta l'indirizzo */
  }
  goToLevel(1);
};
// sparo acceso o spento, da soli: si sceglie sulla scheda prima di correre
for (const b of document.querySelectorAll('[data-sparo]'))
  b.onclick = () => {
    if (ONLINE) return;
    applySparo(b.dataset.sparo === '1');
    try {
      localStorage.setItem(SPARO_KEY, sparo ? '1' : '0');
    } catch {
      /* niente memoria: vale per questa volta */
    }
    soloText();
  };
function toggleView() {
  view = view === 'follow' ? 'top' : 'follow';
  $('viewB').textContent = view === 'follow' ? 'Vista' : 'Segui';
}
$('viewB').onclick = toggleView;
const sndLabel = () => {
  $('sndB').textContent = sfx.on ? '🔊' : '🔇';
};
$('sndB').onclick = () => {
  sfx.unlock();
  sfx.toggle();
  sndLabel();
};
sndLabel();
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

// ---------- gara ----------
const kmh = v => Math.round(Math.abs(v) * 7.2);
function standings() {
  return cars
    .slice()
    .sort((a, b) =>
      b.finish && a.finish
        ? a.finishTime - b.finishTime
        : b.finish
          ? 1
          : a.finish
            ? -1
            : b.progress - a.progress
    );
}
function hud() {
  const order = standings();
  const me = player || order[0];
  const place = player ? order.indexOf(player) + 1 : 0;
  if (me) $('lap').textContent = Math.min(laps, Math.max(1, 1 + Math.floor(me.progress / N))) + '/' + laps;
  $('pos').textContent = (place || '-') + '/' + cars.length;
  $('clock').textContent = Math.floor(time / 60) + ':' + (time % 60).toFixed(1).padStart(4, '0');
  $('kmh').textContent = kmh(player?.v || 0);
  $('nitro').firstElementChild.style.width = Math.min(100, (player?.nitro || 0) * 100) + '%';
  return place;
}
function step(dt) {
  if (mode === 'count') {
    const before = Math.ceil(count);
    count -= dt;
    const n = Math.ceil(count);
    if (n !== before && n > 0 && n <= 3) {
      sfx.beep(false);
      setLamps(4 - n);
    }
    $('signal').textContent = count > 0 ? (count < 3 ? n : '') : 'VIA!';
    if (count <= 0) {
      mode = 'race';
      setLamps(5, true);
      sfx.beep(true);
    }
    return;
  }
  if (mode !== 'race' && mode !== 'end') return;
  time += dt;
  if (time > 1.2 && mode === 'race' && $('signal').textContent === 'VIA!') $('signal').textContent = '';
  for (const c of cars) {
    if (!isLocal(c)) {
      fx.wheels(c, dt);
      fx.exhaust(c);
      continue;
    }
    let input;
    if (c === player && mode === 'race') {
      input = {
        steer: Number(active('right')) - Number(active('left')),
        gas: active('up'),
        brake: active('down'),
        fire: active('fire')
      };
      if (active('nitro') && c.nitro >= 1) {
        c.boost = 2.2;
        c.nitro = 0;
        sfx.pickup();
      }
    } else if (c === player) input = { steer: 0, gas: false, brake: true };
    else input = aiInput(c, cars, dt);
    if (c.ai && c.nitro >= 1 && Math.random() < 0.01) {
      c.boost = 2.2;
      c.nitro = 0;
    }
    if (input.fire && sparo && shots.fire(c)) {
      sfx.shot(c === player ? 1 : 0.4);
      fx.burst(c.x + Math.cos(c.a) * 2.2, 0.95, c.z + Math.sin(c.a) * 2.2, 6, 0.4);
      if (ONLINE)
        send({ type: 'colpo', x: c.x, z: c.z, a: c.a, v: c.v, ...(c.ai ? { bot: c.botIndex } : {}) });
    }
    const wasLap = Math.floor(c.progress / N);
    drive(c, input, dt, cars);
    if (c.hitWall > 3) {
      fx.burst(c.x, 0.6, c.z, 8, 0.5);
      if (c === player) sfx.crash(c.hitWall);
    }
    if (Math.floor(c.progress / N) > wasLap && c.progress > 0 && c === player && !c.finish)
      $('signal').textContent = `GIRO ${Math.min(laps, wasLap + 2)}`;
    if (c.finish && !c.finishTime) {
      c.finishTime = time;
      finishOrder.push(c);
    }
    fx.wheels(c, dt);
    fx.exhaust(c);
  }
  bump(
    cars,
    (x, z, s) => {
      if (s > 3) {
        fx.burst(x, 0.7, z, 10, 0.6);
        sfx.crash(s);
      }
    },
    ONLINE ? isLocal : null
  );
  shots.update(
    dt,
    cars,
    (c, x, z) => {
      fx.burst(x, 1, z, 26, 1);
      sfx.hit();
      if (c === player) shake = 0.4;
    },
    ONLINE ? isLocal : null
  );
  // nitro (solo con lo sparo acceso); nella gara il bidone preso lo vedono sparire tutti
  for (const [k, p] of sparo ? pickups.entries() : []) {
    if (p.wait > 0) {
      p.wait -= dt;
      if (p.wait <= 0) p.g.visible = true;
      continue;
    }
    const c = cars.find(o => isLocal(o) && Math.hypot(o.x - p.x, o.z - p.z) < 1.8);
    if (c) {
      c.nitro = 1;
      p.wait = 7;
      p.g.visible = false;
      if (ONLINE) send({ type: 'bidone', k });
      if (c === player) {
        sfx.pickup();
        $('signal').textContent = touch ? 'NITRO!' : 'NITRO! (Shift)';
        setTimeout(() => {
          if (mode === 'race') $('signal').textContent = '';
        }, 1200);
      }
    }
  }
  const place = hud();
  if (player?.finish && mode === 'race') {
    mode = 'end';
    $('signal').textContent = place === 1 ? 'VITTORIA!' : 'TRAGUARDO';
    if (place === 1) sfx.win();
    if (ONLINE) {
      $('title').textContent = 'Arrivo in ' + place + 'ª posizione · aspetta gli altri';
      return;
    }
    $('title').textContent = 'Arrivo in ' + place + 'ª posizione';
    $('action').textContent = 'Rivincita';
    setTimeout(showResults, 2200);
  }
}
function showResults() {
  if (mode !== 'end') return;
  const order = cars
    .slice()
    .sort((a, b) => (a.finishTime || 1e9) - (b.finishTime || 1e9) || b.progress - a.progress);
  $('sheetT').textContent =
    order[0] === player ? 'Hai vinto il GP!' : `Sei arrivato ${order.indexOf(player) + 1}º`;
  $('sheetS').textContent =
    RACE_NAME +
    ' · ' +
    laps +
    ' giri · ' +
    (cars.length - 1) +
    ' avversari' +
    (sparo ? '' : ' · corsa pulita');
  $('results').innerHTML = order
    .map(
      c =>
        `<li class="${c === player ? 'me' : ''}">${c.name} · ${c.finishTime ? Math.floor(c.finishTime / 60) + ':' + (c.finishTime % 60).toFixed(1).padStart(4, '0') : 'in gara'}</li>`
    )
    .join('');
  // vinto: si sblocca il livello dopo (salvato sul telefono); perso: si riprova lo stesso
  const won = order[0] === player && LEVEL < MAX_LEVEL;
  // ultimo livello vinto: tutti i livelli finiti, 10 gettoni una volta sola (docs/gettoni.md; la singola gara non ha
  // più premio, scelta del proprietario, 7 dicembre 2026)
  if (order[0] === player && LEVEL === MAX_LEVEL && window.parent !== window)
    parent.postMessage({ type: 'arcade:record', game: 'ruggine-89', final: true }, location.origin);
  if (won)
    try {
      localStorage.setItem(LEVEL_KEY, String(LEVEL + 1));
    } catch {
      /* senza memoria si passa lo stesso, con l'indirizzo */
    }
  nextLevel = won;
  $('sheetGo').textContent = won ? 'Livello ' + (LEVEL + 1) : 'Riprova';
  $('sheet').hidden = false;
}

// ---------- gara in più giocatori ----------
// i messaggi vanno all'app (ruggine-link.js), che li passa al server della gara (ruggine-server.js)
const tell = (type, data = {}) =>
  window.parent !== window && parent.postMessage({ type: 'ruggine:' + type, ...data }, location.origin);
const send = packet => tell('send', { packet });
const net = {
  me: null,
  st: null,
  corsa: 0,
  capo: null,
  seq: 0,
  botSeq: 0,
  sendAt: 0,
  gare: [],
  errore: '',
  view: ''
};
const ui = createNetUI($('netCard'));
const r1 = v => Math.round(v * 10) / 10,
  r2 = v => Math.round(v * 100) / 100,
  r3 = v => Math.round(v * 1000) / 1000;
// le auto della gara, sulla griglia: persone in ordine casuale (deciso dal server), bot in fondo
function buildRace(st) {
  for (const c of cars) scene.remove(c.mesh);
  shots.clear();
  const capo = st.capo === net.me;
  cars = [...st.gara]
    .sort((a, b) => a.griglia - b.griglia)
    .map(e => {
      let c;
      if (e.bot != null) {
        const [color, num, name] = RIVALS[e.bot];
        c = new Car(scene, color, num, name, true);
        c.botIndex = e.bot;
        c.local = capo;
        c.id = 'bot' + e.bot;
      } else {
        const [color, num] = COLORI[(e.posto ?? 0) % COLORI.length];
        c = new Car(scene, color, num, e.id === net.me ? 'Tu' : e.name, false);
        c.local = e.id === net.me;
        c.id = e.id;
      }
      c.mesh.userData.num = c.ai ? null : COLORI[(e.posto ?? 0) % COLORI.length][1];
      c.place(...gridSlot(e.griglia));
      // i bot guidano come gli avversari del livello della pista
      c.skill = c.ai ? Math.min(1.15, 0.99 + e.bot * 0.02 + (LEVEL - 1) * 0.012) : 1;
      c.aggr = c.ai ? Math.min(1.8, 1 + (LEVEL - 1) * 0.05) : 1;
      c.finishTime = 0;
      c.nitro = 0;
      return c;
    });
  player = cars.find(c => c.id === net.me) || null;
  for (const p of pickups) {
    p.wait = 0;
    p.g.visible = sparo;
  }
  time = 0;
  finishOrder = [];
  count = Math.max(0, (st.viaTra ?? 0) / 1000);
  mode = st.fase === 'via' ? 'count' : 'race';
  setLamps(0, mode === 'race');
  $('signal').textContent = player ? '' : 'GARA IN CORSO';
  $('title').textContent = 'Sala ' + st.number + ' · ' + nomeCorsa(st);
  hint();
  hud();
}
// chi guida i bot è cambiato (è uscito il capo): i bot passano da «visti» a «guidati da qui», o il contrario
function botDriver(st) {
  const mine = st.capo === net.me;
  for (const c of cars)
    if (c.ai && c.local !== mine) {
      c.local = mine;
      if (mine) {
        c.idx = nearest(c.x, c.z);
        c.vx = Math.cos(c.a) * c.v;
        c.vz = Math.sin(c.a) * c.v;
        c.stun = 0;
      }
    }
}
function onState(st) {
  // la pista è un'altra: si ricarica la pagina sulla pista nuova (l'app rimanda lo stato)
  if (st.livello !== LEVEL) return goToLevel(st.livello);
  net.st = st;
  net.errore = '';
  laps = st.giri;
  setLaps(laps);
  if (st.sparo !== sparo) applySparo(st.sparo);
  const capoPrima = net.capo;
  net.capo = st.capo;
  const f = st.fase;
  if (f === 'via' || f === 'corsa') {
    if (st.corsa !== net.corsa) {
      net.corsa = st.corsa;
      buildRace(st);
    } else if (capoPrima !== st.capo) botDriver(st);
    if (f === 'via' && mode === 'count') count = Math.max(0, st.viaTra / 1000);
    net.view = '';
    ui.hide();
    $('sheet').hidden = true;
    return;
  }
  if (mode === 'race' || mode === 'count') mode = 'end';
  if (net.view === 'cambia') return; // il capo sta cambiando la gara: la scheda resta la sua
  $('sheet').hidden = false;
  $('soloCard').hidden = true;
  const azioni = { pronto: si => send({ type: 'pronto', si }), cambia, esci };
  if (f === 'fine') ui.arrivo(st, net.me, azioni);
  else ui.sala(st, net.me, azioni);
}
function cambia() {
  const st = net.st;
  net.view = 'cambia';
  ui.nuova(
    { livello: st.livello, giri: st.giri, sparo: st.sparo, bot: st.bot },
    {
      testo: 'cambia',
      conferma: s => {
        net.view = '';
        send({ type: 'imposta', ...s });
      },
      indietro: () => {
        net.view = '';
        onState(net.st);
      }
    }
  );
}
function esci() {
  net.st = null;
  net.corsa = 0;
  net.view = '';
  for (const c of cars) scene.remove(c.mesh);
  cars = [];
  player = null;
  mode = 'grid';
  ui.attesa('Esco dalla sala…');
  tell('esci');
}
// fuori da una sala: le gare che aspettano piloti, o subito «Nuova gara» se non ce ne sono
// (force: con «Indietro» o dopo un errore si mostra l'elenco anche vuoto)
function scelta(force = false) {
  if (net.st || (!force && (net.view === 'nuova' || net.view === 'entra'))) return;
  $('sheet').hidden = false;
  $('soloCard').hidden = true;
  if (!force && !net.gare.length && !net.view) return nuova();
  net.view = 'scelta';
  ui.scelta(net.gare, {
    entra: room => {
      net.view = 'entra';
      ui.attesa('Entro nella sala…');
      tell('entra', { room });
    },
    nuova,
    errore: net.errore
  });
}
function nuova() {
  net.view = 'nuova';
  ui.nuova(
    { livello: LEVEL, giri: 3, sparo: true, bot: 0 },
    {
      conferma: s => {
        net.view = 'entra';
        ui.attesa('Apro la sala d’attesa…');
        tell('crea', s);
      },
      indietro: () => scelta(true)
    }
  );
}
function onPose(id, p) {
  const c = cars.find(o => o.id === id);
  if (!c || c.local || !Array.isArray(p)) return;
  c.net = { x: p[0], z: p[1], a: p[2], v: p[3], st: p[4], s: p[5], at: performance.now() };
}
// le auto degli altri: verso l'ultima posizione arrivata, spinta un po' avanti con la sua velocità
function followRemote(c, dt) {
  const n = c.net;
  if (!n) return;
  const age = Math.min(0.25, (performance.now() - n.at) / 1000),
    tx = n.x + Math.cos(n.a) * n.v * age,
    tz = n.z + Math.sin(n.a) * n.v * age,
    k = 1 - Math.exp(-dt * 14);
  if (Math.hypot(tx - c.x, tz - c.z) > 12) {
    c.x = tx;
    c.z = tz;
  } else {
    c.x += (tx - c.x) * k;
    c.z += (tz - c.z) * k;
  }
  c.a += Math.atan2(Math.sin(n.a - c.a), Math.cos(n.a - c.a)) * k;
  c.v = n.v;
  c.vx = Math.cos(c.a) * c.v;
  c.vz = Math.sin(c.a) * c.v;
  c.slide = 0;
  c.stun = n.st ? ((performance.now() / 1000) % 1) + 0.01 : 0; // stordita: lampeggia
  c.progress = n.s;
  c.finish = n.s >= laps * N;
}
// 10 volte al secondo: la propria auto e, per chi li guida, i bot
function sendNet(now) {
  const f = net.st?.fase;
  if (!ONLINE || (f !== 'via' && f !== 'corsa') || now - net.sendAt < 100) return;
  net.sendAt = now;
  if (player)
    send({
      type: 'pose',
      seq: ++net.seq,
      x: r2(player.x),
      z: r2(player.z),
      a: r3(player.a),
      v: r1(player.v),
      st: player.stun > 0 ? 1 : 0,
      s: Math.round(player.progress)
    });
  const bots = cars.filter(c => c.ai && c.local).sort((a, b) => a.botIndex - b.botIndex);
  if (bots.length)
    send({
      type: 'bots',
      seq: ++net.botSeq,
      b: bots.map(c => [r2(c.x), r2(c.z), r3(c.a), r1(c.v), c.stun > 0 ? 1 : 0, Math.round(c.progress)])
    });
}
if (ONLINE)
  addEventListener('message', e => {
    if (e.source !== window.parent || e.origin !== location.origin) return;
    const d = e.data;
    if (d?.type === 'ruggine:identity') net.me = d.player;
    else if (d?.type === 'ruggine:state') {
      net.me = d.player ?? net.me;
      onState(d.state);
    } else if (d?.type === 'ruggine:gare') {
      net.gare = Array.isArray(d.list) ? d.list : [];
      if (net.view === 'scelta' || !net.view) scelta();
    } else if (d?.type === 'ruggine:errore') {
      net.st = null;
      net.view = '';
      net.errore = String(d.message || '');
      scelta(true);
    } else if (d?.type === 'ruggine:pose') onPose(d.id, d.p);
    else if (d?.type === 'ruggine:bots' && Array.isArray(d.b)) d.b.forEach((p, k) => onPose('bot' + k, p));
    else if (d?.type === 'ruggine:colpo') {
      const owner = cars.find(c => c.id === d.id);
      if (!owner || !sparo || ![d.x, d.z, d.a, d.v].every(Number.isFinite)) return;
      shots.fireFrom(owner, d.x, d.z, d.a, d.v);
      sfx.shot(0.4);
    } else if (d?.type === 'ruggine:bidone' && pickups[d.k]) {
      pickups[d.k].wait = 7;
      pickups[d.k].g.visible = false;
    } else if (d?.type === 'ruggine:connection' && d.connected === false)
      $('hint').textContent = 'Collegamento perso, riprovo…';
  });

// ---------- telecamera ----------
let shake = 0;
const camPos = new THREE.Vector3(0, 120, 60),
  camLook = new THREE.Vector3();
const box = trackBox();
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 3.2);
  const top = view === 'top' || mode === 'grid' || !player;
  let tp, tl;
  if (top) {
    // tutto il circuito nello schermo, in orizzontale o in verticale (in verticale la telecamera guarda da un
    // fianco, così il lato lungo del circuito va lungo lo schermo); le piste dei livelli hanno grandezze diverse
    const portrait = camera.aspect < 0.9;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
      hx = portrait ? box.hz + 6 : box.hx + 6,
      hz = portrait ? box.hx + 8 : box.hz + 8;
    const d = Math.max(hz / t, hx / (t * camera.aspect)) * 1.05;
    tp = portrait
      ? new THREE.Vector3(box.x - d * 0.44, d * 0.9, box.z)
      : new THREE.Vector3(box.x, d * 0.9, box.z + d * 0.44);
    tl = new THREE.Vector3(box.x, 0, box.z + (portrait ? 0 : 3));
  } else {
    // dall'alto e un po' dietro, sempre orientata a nord (come un gioco da sala); più veloce = più lontana
    const sp = Math.min(1, Math.abs(player.v) / 28);
    const lead = 4 + sp * 8;
    tl = new THREE.Vector3(player.x + Math.cos(player.a) * lead, 0, player.z + Math.sin(player.a) * lead);
    // in verticale la telecamera sta sul lato ovest: i rettilinei lunghi (est-ovest) vanno lungo lo schermo
    const portrait = camera.aspect < 0.9;
    const dist = (portrait ? 40 : 34) + sp * 10;
    tp = portrait
      ? new THREE.Vector3(tl.x - dist * 0.62, dist, tl.z)
      : new THREE.Vector3(tl.x, dist, tl.z + dist * 0.62);
  }
  camPos.lerp(tp, k);
  camLook.lerp(tl, k);
  camera.position.copy(camPos);
  if (shake > 0) {
    shake -= dt;
    camera.position.x += (Math.random() - 0.5) * shake * 1.5;
    camera.position.y += (Math.random() - 0.5) * shake;
  }
  camera.lookAt(camLook);
  // la foschia comincia dopo il circuito, qualunque sia la distanza della telecamera
  const cd = camera.position.distanceTo(camLook);
  scene.fog.near = cd * 0.9 + 40;
  scene.fog.far = cd * 1.6 + 260;
  // l'ombra del sole segue l'azione: da vicino copre poco spazio (più nitida), dall'alto tutto il circuito
  world.sun.target.position.set(camLook.x, 0, camLook.z);
  world.sun.position.set(camLook.x - 70, 85, camLook.z - 45);
  const sc = world.sun.shadow.camera,
    half = top ? Math.max(box.hx, box.hz) + 10 : 42;
  if (sc.right !== half) {
    sc.left = -half;
    sc.right = half;
    sc.top = half * 0.8;
    sc.bottom = -half * 0.8;
    sc.updateProjectionMatrix();
  }
}

function drawMini() {
  mg.clearRect(0, 0, mini.width, mini.height);
  mg.drawImage(trackImg, 0, 0);
  for (const c of cars.slice().reverse()) {
    const [x, y] = toMini(c.x, c.z);
    mg.fillStyle = '#' + new THREE.Color(c.color).getHexString();
    mg.strokeStyle = '#111';
    mg.lineWidth = 2;
    mg.beginPath();
    mg.arc(x, y, c === player ? 5 : 4, 0, 7);
    mg.fill();
    mg.stroke();
  }
}

// ---------- avvio ----------
// testo della scheda da soli (cambia con lo sparo)
function soloText() {
  $('sheetS').textContent =
    (LEVEL > 1 ? 'Livello ' + LEVEL + ': ' + (cars.length - 1) + ' avversari, più veloci. ' : '') +
    (sparo
      ? touch
        ? 'Sei la gialla n. 89. Gas e sterzo insieme per partire; Colpo stordisce chi hai davanti; i bidoni rossi danno il nitro (tocca Gas due volte per usarlo).'
        : 'Sei la gialla n. 89. WASD o frecce per guidare, Spazio per sparare, Shift per il nitro (prendi i bidoni rossi), V per la vista.'
      : 'Sei la gialla n. 89. Corsa pulita: niente colpi e niente bidoni del nitro, conta solo la guida.' +
        (touch ? '' : ' WASD o frecce per guidare, V per la vista.'));
}
applySparo(sparo);
// scheda aperta: niente tasti di guida sotto, più posto alla scheda (telefono in orizzontale)
const sheetEl = $('sheet');
new MutationObserver(() => document.body.classList.toggle('menu', !sheetEl.hidden)).observe(sheetEl, {
  attributes: true,
  attributeFilter: ['hidden']
});
document.body.classList.toggle('menu', !sheetEl.hidden);
if (ONLINE) {
  // gara in più giocatori: la scheda la disegna online-ui.js; si aspetta lo stato (o l'elenco delle gare) dall'app
  $('soloCard').hidden = true;
  $('action').hidden = true;
  $('sheet').hidden = false;
  $('title').textContent = 'Gara in più giocatori';
  $('lap').textContent = '-';
  $('pos').textContent = '-';
  ui.attesa('Collegamento alla gara…');
  tell('ready');
} else {
  reset();
  mode = 'grid';
  $('action').textContent = 'Parti';
  $('signal').textContent = '';
  $('sheetT').textContent = RACE_NAME;
  $('levelOne').hidden = LEVEL === 1;
  soloText();
  $('results').innerHTML = '';
  $('sheetGo').textContent = 'Corri';
  $('sheet').hidden = false;
}

// sul telefono il nitro si usa con un doppio tocco su Gas
let lastGas = 0;
document.querySelector('[data-key="up"]').addEventListener('pointerdown', () => {
  const now = performance.now();
  if (player && now - lastGas < 320 && player.nitro >= 1 && mode === 'race') {
    player.boost = 2.2;
    player.nitro = 0;
    sfx.pickup();
  }
  lastGas = now;
});

let last = performance.now(),
  acc = 0,
  clock = 0;
// non più di 60 disegni al secondo sugli schermi veloci (docs/prestazioni.md, «Giro 6 dell'Area 16»)
const ritmo = creaRitmo();
function loop(now) {
  requestAnimationFrame(loop);
  if (!ritmo(now)) return;
  const real = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += real;
  acc += real;
  for (const c of cars) if (!isLocal(c)) followRemote(c, real);
  while (acc >= 1 / 60) {
    step(1 / 60);
    acc -= 1 / 60;
  }
  if (ONLINE) sendNet(now);
  for (const c of cars) c.pose(real);
  // fiaccole che tremolano, fumo dei camini, bidoni che girano
  for (const f of world.flames) {
    const s = 0.85 + Math.sin(clock * 17 + f.h) * 0.12 + Math.random() * 0.1;
    f.mesh.scale.set(s, 0.9 + Math.random() * 0.3, s);
    f.light.intensity = 14 + Math.random() * 8;
  }
  for (const s of world.smokers) if (Math.random() < 0.35) fx.chimney(s.x, s.y, s.z);
  for (const p of pickups) {
    p.can.rotation.y += real * 2;
    p.can.position.y = 0.7 + Math.sin(clock * 3 + p.x) * 0.12;
  }
  fx.update(real);
  updateCamera(real);
  sfx.engine(
    player?.v || 0,
    !!player && active('up') && mode === 'race',
    player?.slide || 0,
    !!player && (mode === 'race' || mode === 'count' || mode === 'end')
  );
  drawMini();
  composer.render(real);
}
requestAnimationFrame(loop);

// aggancio per le prove a mano, solo con ?dev (come nella Gara)
if (new URLSearchParams(location.search).has('dev'))
  window.ruggine = {
    get cars() {
      return cars;
    },
    get player() {
      return player;
    },
    get mode() {
      return mode;
    },
    net,
    reset,
    scene,
    camera,
    renderer,
    keys,
    at,
    HALF,
    rnd
  };
