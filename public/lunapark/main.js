// Lunapark (docs/lunapark.md), tappa 1: il parco da camminare, di sera, con gli amici.
// Modelli: blender/lunapark.blend → models/lunapark.glb (vicino) e models/lunapark_lontano.glb (le stesse cose
// alleggerite, per quando sono lontane), percorso.json (il binario delle montagne russe, per il treno).
// In Blender (x, y, z) diventa in three (x, z, -y): il mare è verso -z, l'arrivo dalla Lobby è a (0, 132).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from '../vendor/three/addons/loaders/DRACOLoader.js';
import { makeRuota } from './ruota.js?v=8920bb11a4';
import { makeCalcinculo } from './calcinculo.js?v=c7ef9f1c0a';
import { makeMontagne } from './montagne.js?v=33bd4350dd';
import { makeScenery } from './scenery.js?v=ca91d6d4f7';
import { makeRides } from './rides.js?v=0ff181f8e7';
// lo stesso personaggio della Lobby 3D (blender/personaggio.blend), con i colori scelti in Impostazioni
import { makeCharacter, animateCharacter, setLook, SPEED } from '../lobby3d/character.js?v=a5078a2ed5';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.25 : 1.6));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
// foschia del colore del cielo all'orizzonte, leggera: dall'alto si vede lontano (mare e montagne in scenery.js)
scene.fog = new THREE.FogExp2('#3a2548', 0.0022);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 7000);

// ---------- cielo della sera e luci ----------
const sunDir = new THREE.Vector3(-0.55, 0.1, -0.83).normalize(); // il sole basso a nord-ovest, sopra il mare
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(4500, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { sun: { value: sunDir } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun;
      void main(){
        float h = clamp(d.y, -0.2, 1.0);
        vec3 top = vec3(0.03, 0.05, 0.16), mid = vec3(0.16, 0.10, 0.32), low = vec3(0.55, 0.25, 0.30);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        float s = max(dot(d, sun), 0.0);
        c += vec3(1.0, 0.45, 0.15) * pow(s, 6.0) * 0.55 * (1.0 - smoothstep(0.0, 0.35, h));
        c += vec3(1.0, 0.7, 0.4) * pow(s, 300.0) * 2.0;
        gl_FragColor = vec4(c, 1.0);
      }`
  })
);
sky.renderOrder = -1; // per primo: le montagne lontane gli stanno davanti
scene.add(sky);
const stars = new THREE.BufferGeometry();
{
  const p = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2;
    const y = 0.25 + Math.random() * 0.75;
    const r = Math.sqrt(1 - y * y);
    p.push(Math.cos(a) * r * 4000, y * 4000, Math.sin(a) * r * 4000);
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
}
scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#cfd8ff', size: 1.6, sizeAttenuation: false, fog: false })));
scene.add(new THREE.HemisphereLight('#5a5aa8', '#20142a', 0.9));
const sun = new THREE.DirectionalLight('#ff9a5c', 1.6);
sun.position.copy(sunDir).multiplyScalar(200);
scene.add(sun);
scene.add(new THREE.AmbientLight('#ffd9b0', 0.25));
// due luci calde che seguono chi cammina (i lampioni accesi attorno), leggere anche sul telefono
const warm = new THREE.PointLight('#ffcf8a', 7, 22, 1.6);
scene.add(warm);

// ---------- caricamento ----------
const loader = new GLTFLoader().setDRACOLoader(
  new DRACOLoader().setDecoderPath(new URL('../vendor/three/addons/libs/draco/gltf/', import.meta.url).href)
);
const progress = {};
const showProgress = () => {
  const v = Object.values(progress);
  const p = v.length ? v.reduce((a, b) => a + b, 0) / 2 : 0;
  $('caricamento-barra').style.width = Math.round(p * 100) + '%';
};
const load = name =>
  new Promise((ok, ko) =>
    loader.load(
      new URL('models/' + name, import.meta.url).href,
      ok,
      e => {
        if (e.total) progress[name] = e.loaded / e.total;
        showProgress();
      },
      ko
    )
  );

// ---------- persone: il tuo personaggio e gli amici, come nella Lobby 3D ----------
function nameTag(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(20,12,40,.75)';
  g.beginPath();
  g.roundRect(4, 4, 248, 40, 14);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '600 24px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(text).slice(0, 20), 128, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, fog: false }));
  s.scale.set(1.1, 0.21, 1);
  s.position.y = 2.15;
  return s;
}
// il personaggio della Lobby guarda verso -z: qui lo si gira dentro un gruppo che porta posizione e direzione
function person(look = {}) {
  const ch = makeCharacter(pick(look));
  const root = new THREE.Group();
  ch.root.rotation.y = Math.PI;
  root.add(ch.root);
  return {
    root,
    look: l => setLook(ch, pick(l)),
    walk(speed, dt) {
      animateCharacter(ch, speed < 0.15 ? 0 : Math.min(speed, SPEED * 1.8), dt, t);
    },
    // seduto: cosce avanti, ginocchia piegate ad angolo retto, mani sulle gambe (come al cinema della Lobby)
    sit() {
      ch.root.position.y = 0;
      for (const leg of ch.legs) leg.rotation.set(Math.PI / 2, 0, 0);
      for (const knee of ch.knees) knee.rotation.set(-Math.PI / 2, 0, 0);
      for (const arm of ch.arms) arm.rotation.set(0.3, 0, 0);
      for (const elbow of ch.elbows) elbow.rotation.set(0.85, 0, 0);
      if (ch.torso) ch.torso.rotation.set(0, 0, 0);
    }
  };
}
const pick = l => Object.fromEntries(['shirt', 'shorts', 'accent', 'hair', 'skin'].filter(k => /^#[0-9a-f]{6}$/i.test(l?.[k] || '')).map(k => [k, l[k]]));

// ---------- il parco ----------
let park = null;
let rides = null;
let ruota = null;
let calcinculo = null;
let montagne = null;
let giostre = [];
let camOverride = null;
let scenery = null;
const walkable = [];
const blocks = [];
const fence = new Set(); // caselle di 25 cm occupate da una ringhiera
const lods = [];
const SPAWN = { x: 0, z: 130 };
const pos = new THREE.Vector3(SPAWN.x, 0, SPAWN.z);
let heading = Math.PI; // si guarda verso nord (il mare, -z)
const cam = { yaw: 0, pitch: 0.18, dist: 4.6 }; // la telecamera sta dietro (a sud), si guarda verso il mare

function setupPark(near, far, path) {
  park = near.scene;
  scene.add(park);
  park.updateMatrixWorld(true);
  // versioni lontane: stessa geometria alleggerita, si scambia con la distanza
  const farMeshes = new Map();
  far.scene.traverse(o => {
    if (o.name.endsWith('_lontano')) {
      const list = [];
      o.traverse(m => m.isMesh && list.push(m));
      farMeshes.set(o.name.slice(0, -8), list);
    }
  });
  for (const [name, list] of farMeshes) {
    const node = park.getObjectByName(name);
    if (!node) continue;
    // un oggetto con un materiale è una mesh; con più materiali è un gruppo con una mesh per materiale
    const meshes = node.isMesh ? [node] : node.children.filter(m => m.isMesh);
    const pairs = meshes
      .map(m => {
        const f = list.find(l => l.material?.name === m.material?.name);
        return f ? { m, nearG: m.geometry, farG: f.geometry } : null;
      })
      .filter(Boolean);
    if (pairs.length) lods.push({ node, pairs, far: false });
  }
  // dove si cammina e cosa non si attraversa
  for (const n of ['terreno', 'viali_pavimento', 'lungomare_passeggiata', 'spiaggia', 'ingresso_piazzale', 'vialetto', 'citta_terreno']) {
    const o = park.getObjectByName(n);
    if (o) walkable.push(o);
  }
  // ruota e calcinculo li gestiscono ruota.js e calcinculo.js (fila, cancelletti, pedane, recinto)
  const solidNames = /^(chiosco_|gioco_(lancio_anelli|pesca_paperelle|pugno_forte|tiro_a_segno)$|autoscontri_pista$|calcinculo_palo$|montagne_stazione$|viali_fontana$|(montagne|autoscontri)_ingresso$)/;
  const bb = new THREE.Box3();
  for (const o of park.children) {
    if (!solidNames.test(o.name)) continue;
    bb.setFromObject(o);
    blocks.push({ x0: bb.min.x - 0.25, x1: bb.max.x + 0.25, z0: bb.min.z - 0.25, z1: bb.max.z + 0.25, name: o.name });
  }
  // ringhiere (attorno alle giostre e ai lati dell'arco): non si attraversano. Una griglia di 25 cm segnata lungo gli
  // spigoli dei corrimano, allargata di una casella
  for (const n of ['recinti_giostre']) {
    const o = park.getObjectByName(n);
    if (!o) continue;
    o.traverse(m => {
      if (!m.isMesh) return;
      const p = m.geometry.attributes.position;
      const idx = m.geometry.index;
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const mark = (x, z) => {
        const i = Math.floor(x * 4);
        const j = Math.floor(z * 4);
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) fence.add((i + di) * 100000 + (j + dj));
      };
      const tri = idx ? idx.count : p.count;
      for (let k = 0; k < tri; k += 3)
        for (let e = 0; e < 3; e++) {
          a.fromBufferAttribute(p, idx ? idx.getX(k + e) : k + e).applyMatrix4(m.matrixWorld);
          b.fromBufferAttribute(p, idx ? idx.getX(k + ((e + 1) % 3)) : k + ((e + 1) % 3)).applyMatrix4(m.matrixWorld);
          if (a.y < 0.25 || b.y < 0.25 || a.y > 1.2) continue; // solo corrimano e barre, non la base dei pali
          const n2 = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2);
          for (let s = 0; s <= n2; s++) mark(a.x + ((b.x - a.x) * s) / n2, a.z + ((b.z - a.z) * s) / n2);
        }
    });
  }
  rides = makeRides(park, path);
  scenery = makeScenery(scene, park, sunDir);
  ruota = makeRuota({ park, wheel: rides.wheel, pay, notice });
  calcinculo = makeCalcinculo({ park, chairs: rides.chairs, pay, win, notice });
  montagne = makeMontagne({ park, path, pay, notice });
  giostre = [ruota, calcinculo, montagne].filter(Boolean);
}
// la giostra su cui sei, se ci sei
const onRide = () => giostre.find(g => g.riding());
// premio vinto (gioco della coda): lo dà l'app (app.js, lunapark-win → /api/record con la vittoria)
function win(game) {
  if (parent !== window) parent.postMessage({ type: 'lunapark-win', game }, location.origin);
}

// ---------- gettoni: si paga attraverso l'app (app.js, lunapark-pay); nell'anteprima da sola è gratis ----------
let gettoni = null;
const paying = new Map();
let payN = 0;
function pay(game) {
  if (parent === window || new URLSearchParams(location.search).has('prova')) return Promise.resolve(true);
  const id = ++payN;
  parent.postMessage({ type: 'lunapark-pay', game, id }, location.origin);
  return new Promise(ok => {
    paying.set(id, ok);
    setTimeout(() => paying.get(id) && (paying.delete(id), ok(false)), 5000);
  });
}
let noticeAt = 0;
function notice(text) {
  const el = $('avviso');
  el.textContent = text;
  el.hidden = false;
  noticeAt = performance.now();
  setTimeout(() => performance.now() - noticeAt > 3900 && (el.hidden = true), 4000);
}
// il tasto d'azione (E sul computer): cosa si può fare qui
let action = null;
function showAction(a) {
  const b = $('azione');
  action = a;
  b.hidden = !a;
  if (!a) return;
  const text = a.label + (a.act && !touch ? ' (E)' : '');
  if (b.textContent !== text) b.textContent = text;
  b.disabled = !a.act;
}
// secondo tasto (F sul computer): per esempio «Spingi» sul calcinculo
let action2 = null;
function showAction2(a) {
  const b = $('azione2');
  action2 = a;
  b.hidden = !a;
  if (!a) return;
  const text = a.label + (a.act && !touch ? ' (F)' : '');
  if (b.textContent !== text) b.textContent = text;
}
$('azione').onclick = () => action?.act?.();
$('azione2').onclick = () => action2?.act?.();
$('vista').onclick = () => onRide()?.toggleView?.();
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && action?.act) action.act();
  if (e.code === 'KeyF' && action2?.act) action2.act();
  if (e.code === 'KeyV') onRide()?.toggleView?.();
});

// ---------- muoversi ----------
const keys = new Set();
// Sul computer (richiesta del proprietario): un clic sulla vista aggancia il mouse, che gira la vista senza tenere
// premuto; Esc lo libera (e solo a mouse libero Esc esce dal Lunapark). Sensibilità ridotta del 25%.
const MOUSE = 0.75;
let unlockedAt = 0;
let noLock = false;
document.addEventListener('pointerlockerror', () => (noLock = true));
const locked = () => document.pointerLockElement === canvas;
document.addEventListener('pointerlockchange', () => {
  if (!locked()) unlockedAt = performance.now();
  $('aiuto').textContent = helpText();
});
function helpText() {
  if (touch) return 'Levetta per camminare · trascina per guardare';
  return locked()
    ? 'WASD per camminare · Maiusc per correre · mouse per guardare · E e F per i tasti · Esc libera il mouse'
    : 'Clic sulla vista per guardare col mouse · WASD per camminare · Esc per uscire';
}
function lookBy(dx, dy) {
  cam.yaw -= dx * 0.006 * MOUSE;
  // seduti su una giostra si guarda anche in su e in giù (dagli occhi); camminando la telecamera resta sopra
  const lo = onRide() ? -1.2 : -0.2;
  cam.pitch = Math.max(lo, Math.min(1.2, cam.pitch + dy * 0.004 * MOUSE));
}
document.addEventListener('mousemove', e => {
  if (locked()) lookBy(e.movementX, e.movementY);
});
addEventListener('keydown', e => {
  keys.add(e.code);
  // Esc che sgancia il mouse non fa uscire: si esce con Esc a mouse libero, o col tasto «Esci»
  if (e.code === 'Escape' && !locked() && performance.now() - unlockedAt > 400) leave();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null;
const stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
canvas.addEventListener('pointerdown', e => {
  // se il browser non lascia agganciare il mouse (alcune finestre lo vietano), si guarda trascinando come prima
  if (!touch && e.pointerType === 'mouse' && !noLock) {
    if (!locked()) {
      try {
        const p = canvas.requestPointerLock?.();
        p?.catch?.(() => (noLock = true));
      } catch {
        noLock = true;
      }
    }
    if (!noLock) return;
  }
  const r = $('levetta').getBoundingClientRect();
  if (touch && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.45) {
    stick.id = e.pointerId;
    stick.cx = r.left + r.width / 2;
    stick.cy = r.top + r.height / 2;
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    const dx = e.clientX - stick.cx;
    const dy = e.clientY - stick.cy;
    const l = Math.min(1, Math.hypot(dx, dy) / 50) / (Math.hypot(dx, dy) || 1);
    stick.x = dx * l;
    stick.y = dy * l;
    $('levetta').firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
  } else if (drag && e.pointerId === drag.id) {
    lookBy(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
});
const up = e => {
  if (e.pointerId === stick.id) {
    stick.id = null;
    stick.x = stick.y = 0;
    $('levetta').firstElementChild.style.transform = '';
  }
  if (drag && e.pointerId === drag.id) drag = null;
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => (cam.dist = Math.max(2, Math.min(14, cam.dist * Math.exp(e.deltaY * 0.0012)))), { passive: true });

function allowed(x, z) {
  // dentro il parco, sul piazzale dell'arco e sul vialetto che arriva dalla Lobby
  const inPark = x > -58 && x < 58 && z > -90 && z < 60;
  const plaza = z >= 60 && z < 84 && Math.abs(x) < 11;
  const lane = z >= 84 && z < 136 && Math.abs(x) < 2.9;
  if (!inPark && !plaza && !lane) return false;
  for (const g of giostre) {
    const r = g.allowed(x, z);
    if (r === true || r === false) return r;
  }
  if (fence.has(Math.floor(x * 4) * 100000 + Math.floor(z * 4))) return false;
  for (const b of blocks) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false;
  return true;
}
const ray = new THREE.Raycaster();
const down = new THREE.Vector3(0, -1, 0);
let groundY = 0;
let groundAt = null;
// altezza del pavimento delle giostre (scale, pedane) in un punto, o null
const rideGround = (x, z) => {
  for (const g of giostre) {
    const y = g.ground(x, z);
    if (y != null) return y;
  }
  return null;
};
function ground() {
  const r = rideGround(pos.x, pos.z);
  if (r != null) return (groundY = r);
  if (groundAt && Math.hypot(groundAt.x - pos.x, groundAt.z - pos.z) < 0.15) return groundY;
  ray.set(new THREE.Vector3(pos.x, groundY + 2.5, pos.z), down);
  ray.far = 8;
  const hit = ray.intersectObjects(walkable, true)[0];
  if (hit) groundY = hit.point.y;
  groundAt = { x: pos.x, z: pos.z };
  return groundY;
}

// ---------- amici (attraverso l'app: app.js manda la lista, qui si manda la propria posizione) ----------
let meInfo = { colors: {}, id: null };
const peers = new Map();
let me = null;
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent) return;
  const m = e.data;
  if (m?.type === 'lunapark-me') {
    meInfo = { colors: m.colors || {}, id: m.id };
    me?.look(meInfo.colors);
  }
  if (m?.type === 'lunapark-paid') {
    const ok = paying.get(m.id);
    paying.delete(m.id);
    if (Number.isInteger(m.gettoni)) gettoni = m.gettoni;
    if (!m.ok && m.why) notice(m.why);
    ok?.(!!m.ok);
  }
  if (m?.type === 'lunapark-peers' && Number.isInteger(m.gettoni)) {
    gettoni = m.gettoni;
    $('dove').textContent = 'Lunapark · ' + gettoni + (gettoni === 1 ? ' gettone' : ' gettoni');
  }
  if (m?.type === 'lunapark-peers' && Array.isArray(m.peers)) {
    const seen = new Set();
    for (const u of m.peers) {
      const p = u.pose;
      if (!p || p.station !== 'lunapark' || !Number.isFinite(p.x) || String(u.id) === String(meInfo.id)) continue;
      seen.add(u.id);
      let c = peers.get(u.id);
      if (!c) {
        c = person(p);
        c.root.add(nameTag(u.name || 'Amico'));
        c.root.position.set(p.x, 0, p.z);
        scene.add(c.root);
        peers.set(u.id, c);
      }
      c.goal = p;
    }
    for (const [id, c] of peers)
      if (!seen.has(id)) {
        scene.remove(c.root);
        peers.delete(id);
      }
  }
});
let lastPose = '';
let poseAt = 0;
function sendPose(now) {
  const pose = { station: 'lunapark', x: Math.round(pos.x * 20) / 20, z: Math.round(pos.z * 20) / 20, yaw: Math.round(heading * 20) / 20, ...Object.assign({}, ...giostre.map(g => g.pose())) };
  const k = JSON.stringify(pose);
  if (k === lastPose || now - poseAt < 200) return;
  lastPose = k;
  poseAt = now;
  parent.postMessage({ type: 'lunapark-pose', pose }, location.origin);
}

// ---------- uscita: si torna nella Lobby, in fondo al vialetto della sala giochi ----------
let leaving = false;
function leave() {
  if (leaving) return;
  leaving = true;
  parent.postMessage({ type: 'lunapark-exit' }, location.origin);
}
$('esci').onclick = leave;

// ---------- ciclo ----------
const clock = new THREE.Clock();
let t = 0;
let lodAt = 0;
const tmp = new THREE.Vector3();
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  t += dt;
  // giostre, luci, brezza (prima di tutto: la cabina dove sei seduto si è già mossa)
  rides?.update(t, dt, reduced, camera);
  scenery?.update(reduced ? 0 : t);
  for (const g of giostre) g.update(t, dt, pos, peers);
  // movimento
  let mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + stick.x;
  let mz = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) + stick.y;
  const l = Math.hypot(mx, mz);
  let speed = 0;
  const ride = onRide();
  const riding = !!ride;
  if (riding) {
    // su una giostra: ci si muove nella cabina (se sei in piedi), la giostra porta te e la telecamera
    let lx = 0;
    let lz = 0;
    if (ride.seated?.() && l > 0.05) {
      // seduti: tasti e levetta girano la vista tutt'intorno (a destra e sinistra) e in su e in giù
      cam.yaw -= (mx / Math.max(1, l)) * dt * 2;
      cam.pitch = Math.max(-1.2, Math.min(1.2, cam.pitch + (mz / Math.max(1, l)) * dt * 1.2));
    } else if (l > 0.05) {
      const s = Math.sin(cam.yaw);
      const c = Math.cos(cam.yaw);
      lx = (mx * c + mz * s) / Math.max(1, l);
      lz = (-mx * s + mz * c) / Math.max(1, l);
    }
    if (ride.ride(dt, lx, lz, me, pos, camera, cam, peers) === 'sceso') heading = 0;
  } else if (l > 0.05) {
    mx /= Math.max(1, l);
    mz /= Math.max(1, l);
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || l > 0.95;
    speed = (run ? 6 : 3.2) * Math.min(1, l);
    const s = Math.sin(cam.yaw);
    const c = Math.cos(cam.yaw);
    const vx = (mx * c + mz * s) * speed * dt;
    const vz = (-mx * s + mz * c) * speed * dt;
    if (allowed(pos.x + vx, pos.z)) pos.x += vx;
    if (allowed(pos.x, pos.z + vz)) pos.z += vz;
    const want = Math.atan2(vx, vz);
    let d = want - heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += d * Math.min(1, dt * 10);
  }
  if (pos.z > 134 && !leaving) leave(); // di nuovo nel portale: si torna nella Lobby
  if (!riding) {
    pos.y = ground();
    if (me) {
      me.root.visible = true;
      me.root.position.copy(pos);
      me.root.quaternion.setFromAxisAngle(tmp.set(0, 1, 0), heading);
      me.walk(speed, dt);
    }
  }
  // amici: scivolano verso l'ultima posizione ricevuta; chi è in cabina sta nella sua cabina
  for (const c of peers.values()) {
    if (!c.goal) continue;
    const g = c.goal.ride && c.goal.cab >= 0 ? giostre.find(x => x.id === c.goal.ride) : null;
    if (g?.placePeer(c, c.goal, dt)) {
      c.inCabin = true;
      continue;
    }
    if (c.inCabin) {
      c.inCabin = false;
      c.root.position.set(c.goal.x, 0, c.goal.z);
      c.root.rotation.set(0, c.goal.yaw || 0, 0);
    }
    const dx = c.goal.x - c.root.position.x;
    const dz = c.goal.z - c.root.position.z;
    const d = Math.hypot(dx, dz);
    const k = Math.min(1, dt * 6);
    c.root.position.x += dx * k;
    c.root.position.z += dz * k;
    c.root.position.y = rideGround(c.root.position.x, c.root.position.z) ?? 0.03;
    let a = (c.goal.yaw || 0) - c.root.rotation.y;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    c.root.rotation.y += a * k;
    c.walk(Math.min(6, d / Math.max(dt, 0.016)), dt);
  }
  // telecamera dietro le spalle (in cabina la mette ruota.js)
  if (!riding) {
    cam.pitch = Math.max(-0.2, cam.pitch); // scesi dalla giostra la telecamera torna sopra
    tmp.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
    camera.position.set(pos.x, pos.y + 1.6, pos.z).addScaledVector(tmp, cam.dist);
    camera.lookAt(pos.x, pos.y + 1.45, pos.z);
  }
  if (camOverride) {
    camera.position.copy(camOverride.p);
    camera.lookAt(camOverride.at);
  }
  $('vista').hidden = !ride?.toggleView; // la vista si sceglie solo sulla ruota
  // il tasto d'azione: la giostra su cui sei, se no la prima che ha qualcosa da offrire qui
  const acts = ride ? [ride] : giostre;
  showAction(acts.map(g => g.action(pos, peers, cam)).find(Boolean) || null);
  showAction2(acts.map(g => g.action2?.(pos, peers)).find(Boolean) || null);
  warm.position.set(pos.x, pos.y + 5, pos.z);
  sky.position.copy(camera.position);
  // vicino com'è, lontano leggero (ogni mezzo secondo)
  if (t - lodAt > 0.5) {
    lodAt = t;
    for (const L of lods) {
      L.node.getWorldPosition(tmp);
      const far = tmp.distanceTo(camera.position) > 45;
      if (far === L.far) continue;
      L.far = far;
      for (const p of L.pairs) p.m.geometry = far ? p.farG : p.nearG;
    }
  }
  sendPose(performance.now());
  renderer.render(scene, camera);
}

// per le prove: sposta il personaggio e dice dove sta
window.lunapark = {
  place(x, z, yaw = cam.yaw) {
    pos.x = x;
    pos.z = z;
    cam.yaw = yaw;
    groundAt = null;
  },
  park: () => park,
  ruota: () => ruota,
  calcinculo: () => calcinculo,
  montagne: () => montagne,
  chairs: () => rides?.chairs,
  action2: () => action2,
  action: () => action,
  THREE,
  // telecamera libera per guardare il parco (null per tornare normale)
  view(p, at) {
    camOverride = p ? { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) } : null;
  },
  where: () => ({ x: pos.x, y: pos.y, z: pos.z, allowed: allowed(pos.x, pos.z), blocks: blocks.length, lods: lods.length })
};

async function start() {
  try {
    const [near, far, path] = await Promise.all([
      load('lunapark.glb'),
      load('lunapark_lontano.glb'),
      fetch(new URL('percorso.json', import.meta.url)).then(r => r.json())
    ]);
    $('caricamento-testo').textContent = 'Accendo le luci…';
    setupPark(near, far, path);
    me = person(meInfo.colors);
    scene.add(me.root);
    pos.y = ground();
    await renderer.compileAsync?.(scene, camera);
    $('caricamento').hidden = true;
    $('hud').hidden = false;
    $('levetta').hidden = !touch;
    $('aiuto').textContent = helpText();
    parent.postMessage({ type: 'lunapark-ready' }, location.origin);
    frame();
  } catch (e) {
    $('caricamento-testo').textContent = 'Non riesco a caricare il Lunapark: ' + e.message;
  }
}
start();
