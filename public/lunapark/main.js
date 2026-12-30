// Lunapark (docs/lunapark.md), tappa 1: il parco da camminare, di sera, con gli amici.
// Modelli: blender/lunapark.blend → models/lunapark.glb (vicino) e models/lunapark_lontano.glb (le stesse cose
// alleggerite, per quando sono lontane), percorso.json (il binario delle montagne russe, per il treno).
// In Blender (x, y, z) diventa in three (x, z, -y): il mare è verso -z, l'arrivo dalla Lobby è a (0, 132).
import { creaRitmo } from '../binotto-gt/ritmo.js?v=6490502050';
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=09e03110dd';
import { DRACOLoader } from '../vendor/three/addons/loaders/DRACOLoader.js';
import { makeRuota } from './ruota.js?v=07645710f8';
import { setClock } from './orologio.js?v=aaca812a4e';
import { makeCalcinculo } from './calcinculo.js?v=f97f4e98c6';
import { makeLuci } from './luci.js?v=a8a84a3f88';
import { makeAutoscontri } from './autoscontri.js?v=d35e709e17';
import { makeMontagne } from './montagne.js?v=b460cb7752';
import { makeScenery } from './scenery.js?v=f2a91b510c';
import { makeBancarelle } from './bancarelle.js?v=235366209c';
import { vendingSounds } from '../personaggio/suoni-monete.js?v=7d1f169d5c';
import { makePugno } from './pugno.js?v=712573961b';
import { makeAnelli } from './anelli.js?v=558a052041';
import { makePesca } from './pesca.js?v=2ecd2e30e4';
import { makeTiro } from './tiro.js?v=747753cbe9';
import { makeChioschi } from './chioschi.js?v=127660d6b9';
import { makeRides } from './rides.js?v=e0ea926575';
// lo stesso personaggio della Lobby 3D (blender/personaggio.blend), con i colori scelti in Impostazioni
import { makeCharacter, animateCharacter, actCharacter, setLook, SPEED, EYE_Y } from '../personaggio/personaggio.js?v=f4c2496ba4';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { makeSuoni } from './suoni.js?v=e371778089';
import { aggiornaSorgenti } from './sorgenti.js?v=6b7424c388';
import { blip } from '../suoni-brevi.js?v=2938b5dc93';
import { applyInsets } from '../safe-area.js?v=befb02b009';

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
// il sole basso a nord-ovest, sopra il mare; calato un po' di più (richiesta del proprietario): da 6° a 2° sull'orizzonte
const sunDir = new THREE.Vector3(-0.55, 0.035, -0.83).normalize();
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
// col sole più basso c'è meno luce e più rossa; il resto lo fanno le lampade (luci.js)
scene.add(new THREE.HemisphereLight('#5a5aa8', '#20142a', 0.72));
const sun = new THREE.DirectionalLight('#ff8048', 1.1);
sun.position.copy(sunDir).multiplyScalar(200);
scene.add(sun);
scene.add(new THREE.AmbientLight('#ffd9b0', 0.2));
// una luce calda leggera che segue chi cammina (riempie dove le lampade vere non arrivano)
const warm = new THREE.PointLight('#ffcf8a', 3, 16, 1.6);
scene.add(warm);
let luci = null;

// ---------- caricamento ----------
const loader = nuovoCaricatore().setDRACOLoader(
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
    ch,
    look: l => setLook(ch, pick(l)),
    // come nella Lobby: camminata, poi abbassarsi e il piegarsi delle ginocchia quando si atterra (character.js)
    walk(speed, dt, a = {}) {
      animateCharacter(ch, speed < 0.15 ? 0 : Math.min(speed, SPEED * 1.8), dt, t);
      actCharacter(ch, { crouch: !!a.crouch, guard: !!a.guard, hold: !!a.hold }, dt, t);
    },
    land() {
      ch.landBend = 0.28;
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
// colori del personaggio più i capi del guardaroba (una cifra per categoria)
const pick = l => ({
  ...Object.fromEntries(
    ['shirt', 'shorts', 'accent', 'hair', 'skin', 'accessori'].filter(k => /^#[0-9a-f]{6}$/i.test(l?.[k] || '')).map(k => [k, l[k]])
  ),
  ...(/^\d{8}$/.test(l?.capi || '') ? { capi: l.capi } : {})
});

// ---------- il parco ----------
let park = null;
let rides = null;
let ruota = null;
let calcinculo = null;
let montagne = null;
let autoscontri = null;
let giostre = [];
let chioschi = null; // chioschi del cibo (chioschi.js)
let tiro = null; // tiro a segno (tiro.js)
let pesca = null; // pesca delle paperelle (pesca.js)
let anelli = null; // lancio degli anelli (anelli.js)
let pugno = null; // pugno forte (pugno.js)
let bancarelle = null; // suoni attorno ai giochi a premio (bancarelle.js)
let bersagli = null; // i bersagli che scorrono del tiro a segno
let camOverride = null;
let scenery = null;
const walkable = [];
const blocks = [];
const fence = new Set(); // caselle di 25 cm occupate da una ringhiera
const lods = [];
// si arriva sul vialetto tra le due aiuole fiorite con le palme vicino all'arco (da 76,6 a 86 m), verso la loro fine
// dalla parte della città (scelta del proprietario, 29 novembre, su una foto: prima si compariva al portale in fondo,
// 45 m più indietro); tornando nel portale in fondo al vialetto (oltre EXIT_Z) si torna nel tunnel della Lobby
const SPAWN = { x: 0, z: 84.5 };
const EXIT_Z = 134;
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
  // il pugno forte lo gestisce pugno.js (la colonna non si attraversa, sulla pedana si sale)
  const solidNames = /^(chiosco_|gioco_(lancio_anelli|pesca_paperelle|tiro_a_segno)$|autoscontri_pista$|calcinculo_palo$|montagne_stazione$|viali_fontana$|(montagne|autoscontri)_ingresso$)/;
  // la scatola è girata come l'oggetto (prima era allineata al mondo: per i chioschi girati copriva anche il davanti
  // del banco e non ci si arrivava); 25 cm di margine
  const bb = new THREE.Box3();
  for (const o of park.children) {
    if (!solidNames.test(o.name)) continue;
    const p0 = o.position.clone();
    const q0 = o.quaternion.clone();
    o.position.set(0, 0, 0);
    o.quaternion.identity();
    o.updateMatrixWorld(true);
    bb.setFromObject(o);
    o.position.copy(p0);
    o.quaternion.copy(q0);
    o.updateMatrixWorld(true);
    const inv = o.matrixWorld.clone().invert();
    blocks.push({ x0: bb.min.x - 0.25, x1: bb.max.x + 0.25, z0: bb.min.z - 0.25, z1: bb.max.z + 0.25, inv, name: o.name });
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
  luci = makeLuci(scene, park, walkable);
  ruota = makeRuota({ park, wheel: rides.wheel, pay, notice, audio: () => audio, soundOk: soundAllowed });
  calcinculo = makeCalcinculo({ park, chairs: rides.chairs, pay, win, notice, audio: () => audio, soundOk: soundAllowed, myId: () => meInfo.id });
  montagne = makeMontagne({ park, path, pay, notice, audio: () => audio, soundOk: soundAllowed });
  autoscontri = makeAutoscontri({ park, pay, win, notice, audio: () => audio, soundOk: soundAllowed, myId: () => meInfo.id });
  tiro = makeTiro({ park, pay, win, notice, audio: () => audio, soundOk: soundAllowed });
  pesca = makePesca({ park, pay, win, notice, audio: () => audio, soundOk: soundAllowed });
  anelli = makeAnelli({ park, pay, win, notice, audio: () => audio, soundOk: soundAllowed });
  pugno = makePugno({ park, pay, win, notice, audio: () => audio, soundOk: soundAllowed, punchAnim: () => punch() });
  giostre = [ruota, calcinculo, montagne, autoscontri, tiro, pesca, anelli, pugno].filter(Boolean);
  chioschi = makeChioschi({ park, buy, notice, audio: () => audio, soundOk: soundAllowed });
  bancarelle = makeBancarelle({ park, audio: () => audio, soundOk: soundAllowed });
  bersagli = park.getObjectByName('gioco_tiro_bersagli');
}
// la giostra su cui sei, se ci sei
const onRide = () => giostre.find(g => g.riding());
// la giostra o il gioco da cui Esc (o «Scendi») ti fa scendere: anche il pugno forte, dove si sta in piedi
const inGame = () => onRide() || giostre.find(g => g.in?.());
// Esc o «Scendi»: giù dalla giostra o via dal gioco, secondo le regole di ognuno (scelte del proprietario, 2 dicembre
// 2026: autoscontri a piedi sulla pista, ruota, calcinculo e montagne russe all'uscita se sono in moto)
let scesoAt = 0;
function scendi() {
  const g = inGame();
  if (!g?.scendi) return false;
  const was = !!onRide();
  if (!g.scendi(me, pos, cam, peers)) return false;
  scesoAt = performance.now();
  if (was && !onRide()) {
    heading = cam.yaw + Math.PI; // a piedi, girato dove guarda la telecamera
    jumpH = jumpV = jumpPrep = 0;
  }
  return true;
}
// premio vinto: lo dà l'app (app.js, lunapark-win → /api/record con la vittoria). Per la coda del calcinculo e gli
// autoscontri c'è anche il giro (dep): il server dà il premio al primo che lo chiede per quel giro, e solo con almeno
// due persone sulla giostra (analisi Fable, area 12, M11)
function win(game, dep) {
  bancarelle?.win(game); // campana e fanfara dalla bancarella (bancarelle.js)
  if (parent !== window)
    parent.postMessage({ type: 'lunapark-win', game, ...(Number.isFinite(dep) && dep > 0 ? { dep } : {}) }, location.origin);
}
// il gettone che entra nella gettoniera: lo stesso suono di monete della macchinetta della Lobby (vending.js)
const lobbySound = vendingSounds(() => (soundAllowed() ? audio : null));

// ---------- gettoni: si paga attraverso l'app (app.js, lunapark-pay); nell'anteprima da sola è gratis ----------
let gettoni = null;
const paying = new Map();
let payN = 0;
function pay(game) {
  const coin = ok => {
    if (ok) lobbySound('moneta');
    return ok;
  };
  // gratis solo nella pagina aperta da sola (anteprima): dentro l'app ?prova non vale più (analisi Fable, area 12, M14)
  if (parent === window) return Promise.resolve(coin(true));
  const id = ++payN;
  parent.postMessage({ type: 'lunapark-pay', game, id }, location.origin);
  return new Promise(ok => {
    paying.set(id, v => ok(coin(v)));
    // ora la risposta arriva dal server (app.js, /api/pay): si aspetta un po' di più
    setTimeout(() => paying.get(id) && (paying.delete(id), ok(false)), 15000);
  });
}
// cibo dei chioschi: 1 BTN (app.js, lunapark-buy → wallet-pay); la risposta arriva come lunapark-paid
function buy(m) {
  if (parent === window) return Promise.resolve(true);
  const id = ++payN;
  parent.postMessage({ type: 'lunapark-buy', m, id }, location.origin);
  return new Promise(ok => {
    paying.set(id, ok);
    setTimeout(() => paying.get(id) && (paying.delete(id), ok(false)), 15000);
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
// il testo di un tasto con la lettera della tastiera in una targhetta (solo sul computer): «Spingi [F]»
function scriviTasto(b, text, key) {
  const t = text + '|' + (key || '');
  if (b.dataset.t === t) return;
  b.dataset.t = t;
  b.textContent = text;
  if (key) {
    const k = document.createElement('kbd');
    k.textContent = key;
    b.append(' ', k);
  }
}
// il tasto d'azione (E sul computer): cosa si può fare qui
let action = null;
function showAction(a) {
  const b = $('azione');
  action = a;
  b.hidden = !a;
  if (!a) return;
  scriviTasto(b, a.label, a.act && !touch ? 'E' : '');
  b.disabled = !a.act;
}
// secondo tasto (F sul computer): per esempio «Spingi» sul calcinculo
let action2 = null;
function showAction2(a) {
  const b = $('azione2');
  action2 = a;
  b.hidden = !a;
  if (!a) return;
  scriviTasto(b, a.label, a.act && !touch ? 'F' : '');
}
$('azione').onclick = () => action?.act?.();
$('azione2').onclick = () => action2?.act?.();
// il foglietto del volume dietro «🔊»
const apriVolume = on => {
  $('radio-vol').hidden = !on;
  $('volumi').classList.toggle('on', on);
  $('volumi').setAttribute('aria-expanded', String(on));
};
$('volumi').onclick = () => apriVolume($('radio-vol').hidden);
addEventListener(
  'pointerdown',
  e => {
    if (!$('radio-vol').hidden && !$('radio-vol').contains(e.target) && !$('volumi').contains(e.target))
      apriVolume(false);
  },
  true
);
// Le regole della Lobby per il personaggio (richiesta del proprietario): Maiusc corre, Spazio salta, Ctrl abbassa,
// V vista dagli occhi; sul telefono i tasti Salta e Abbassati. Sulle giostre V e il tasto vista li decide la giostra.
let firstPerson = false;
let crouching = false;
let jumpH = 0;
let jumpV = 0;
let jumpPrep = 0;
let jumpCount = 0;
let lastFoot = 0;
// colpo e parata come nella Lobby (richiesta del proprietario: nel parco tutti i movimenti della Lobby): clic sinistro
// colpo col braccio destro, tasto destro tenuto parata; sul telefono i tasti 👊 e 🛡️. Solo un effetto: stelline
// a chi è colpito davanti a te (entro poco più di un metro), «tac» se si stava parando.
let guarding = false;
let punchCount = 0;
let hitN = 0;
let lastHit = null;
const fxOf = c => c.fx || (c.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 });
function punch() {
  if (onRide() || !me) return;
  fxOf(me.ch).punch = 0;
  punchCount++;
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  let best = null;
  let bd = 1.15;
  for (const [id, c] of peers) {
    if (c.inCabin || c.goal?.ride) continue;
    const dx = c.root.position.x - pos.x;
    const dz = c.root.position.z - pos.z;
    const d = Math.hypot(dx, dz);
    if (d < bd && d > 0.01 && (dx * fx + dz * fz) / d > 0.45) {
      bd = d;
      best = [id, c];
    }
  }
  // il colpo arriva quando il braccio cala (dopo circa 0,2 s), non al clic
  if (best)
    setTimeout(() => {
      const blocked = !!best[1].goal?.guard;
      lastHit = { id: String(best[0]), n: ++hitN, blocked };
      struck(String(best[0]), blocked, true);
    }, 200);
}
// colpo arrivato a qualcuno (anche a te): stelline se non era parato, e il suo suono
function struck(id, blocked, mine) {
  const toMe = String(meInfo.id ?? '') === id;
  const target = toMe ? me : peers.get(id) || [...peers.values()].find(c => String(c.id) === id);
  if (!target) return;
  if (!blocked) fxOf(target.ch).starsUntil = t + 2.6;
  const near = Math.hypot(target.root.position.x - pos.x, target.root.position.z - pos.z);
  if (toMe || mine || near < 6) fxSound(blocked ? 'block' : 'hit', toMe || mine ? 1 : Math.max(0.2, 1 - near / 6));
}
function startJump() {
  if (onRide() || jumpH !== 0 || jumpV !== 0 || jumpPrep > 0) return;
  jumpPrep = 0.12; // prima le ginocchia si piegano un poco (la spinta), poi si stacca da terra
  me?.land();
  jumpCount++; // gli amici lo vedono saltare
}
function toggleView() {
  const ride = onRide();
  if (ride) return ride.toggleView?.();
  firstPerson = !firstPerson;
}
$('vista').onclick = toggleView;
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && action?.act) action.act();
  if (e.code === 'KeyF' && action2?.act) action2.act();
  if (e.code === 'KeyV' && !e.repeat) toggleView();
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) startJump();
  }
  if (e.code === 'ControlLeft') crouching = true;
});
addEventListener('keyup', e => {
  if (e.code === 'ControlLeft') crouching = false;
});
// telefono: Salta (tocco) e Abbassati (finché tieni premuto)
$('salta').addEventListener('pointerdown', e => {
  e.preventDefault();
  startJump();
});
$('abbassati').addEventListener('pointerdown', e => {
  e.preventDefault();
  crouching = true;
  $('abbassati').classList.add('on');
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
  $('abbassati').addEventListener(ev, () => {
    crouching = false;
    $('abbassati').classList.remove('on');
  });
$('colpo').addEventListener('pointerdown', e => {
  e.preventDefault();
  punch();
});
$('parata').addEventListener('pointerdown', e => {
  e.preventDefault();
  guarding = true;
  $('parata').classList.add('on');
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
  $('parata').addEventListener(ev, () => {
    guarding = false;
    $('parata').classList.remove('on');
  });

// passi e atterraggio: gli stessi suoni della Lobby (rumore filtrato, niente file), se i suoni sono accesi
let audio = null;
let noise = null;
function fxSound(kind, level = 1) {
  if (!soundAllowed() || audio?.state !== 'running') return;
  if (!noise) {
    noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.25), audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const now = audio.currentTime;
  const out = audio.createGain();
  out.gain.value = 0.5 * level;
  out.connect(audio.destination);
  const burst = (freq, q, decay, lvl) => {
    const src = audio.createBufferSource();
    const bp = audio.createBiquadFilter();
    const g = audio.createGain();
    src.buffer = noise;
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    g.gain.setValueAtTime(lvl, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    src.connect(bp).connect(g).connect(out);
    src.start(now);
    src.stop(now + decay + 0.02);
  };
  const tone = (hz, decay, lvl, end) => blip(audio, out, { at: now, hz, to: end, decay, level: lvl });
  if (kind === 'step') {
    burst(105 + Math.random() * 35, 1, 0.1, 0.2);
    burst(210, 1.6, 0.05, 0.05);
  } else if (kind === 'land') {
    burst(150, 1.1, 0.16, 0.9);
    tone(85, 0.12, 0.45, 55);
  } else if (kind === 'hit') {
    // colpo a segno: «pof» morbido e un piccolo tintinnio di stelline (come nella Lobby)
    burst(170, 1.2, 0.13, 0.9);
    tone(110, 0.12, 0.5, 66);
    tone(1800, 0.25, 0.06, 2600);
    tone(2400, 0.2, 0.04, 3200);
  } else if (kind === 'block') {
    // parato: «tac» secco
    burst(1500, 5, 0.06, 0.6);
    tone(820, 0.05, 0.18, 600);
  }
}
const suoni = makeSuoni(() => audio); // l'ascoltatore che segue la telecamera (suoni.js)
// Il mixer del parco: tutti i suoni (giostre, giochi, chioschi, passi) passano da un bus unico prima delle casse. I
// moduli collegano i suoni ad a.destination: qui destination diventa l'ingresso del bus.
// Si riparte da zero (proprietario, 30 novembre 2026, piano dei suoni in docs/lunapark.md): il riferimento è la Lobby
// 3D, dove passi, salto e colpi vanno dritti alle casse. Qui uguale: volume generale 1, niente compressore né
// limitatore, così passi e salto suonano come nella Lobby; ogni altro suono si tara rispetto a loro (volume nella
// tabella SUONI di sorgenti.js).
let meter = null;
function makeBus(a) {
  const casse = a.destination;
  const bus = a.createGain();
  bus.gain.value = 1;
  bus.connect(casse);
  meter = a.createAnalyser();
  meter.fftSize = 2048;
  bus.connect(meter);
  Object.defineProperty(a, 'destination', { value: bus, configurable: true });
}
// l'audio si sblocca col primo tocco o tasto
for (const ev of ['pointerdown', 'keydown'])
  addEventListener(ev, () => {
    try {
      if (!audio) {
        audio = new AudioContext();
        makeBus(audio);
      }
      if (audio.state !== 'running') audio.resume();
    } catch {}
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
// Esc su una giostra o in un gioco fa scendere (scelta del proprietario, 2 dicembre 2026: «uno solo»): col mouse
// agganciato il browser usa Esc per sganciarlo e la pagina può non ricevere il tasto, quindi anche lo sgancio fatto
// dal browser con la finestra ancora attiva (non Alt+Tab) conta come Esc. Un clic sulla vista lo riaggancia.
let blurAt = 0;
addEventListener('blur', () => (blurAt = performance.now()));
document.addEventListener('pointerlockchange', () => {
  if (locked()) return;
  const at = (unlockedAt = performance.now());
  if (!inGame()) return;
  setTimeout(() => {
    if (document.hasFocus() && !document.hidden && blurAt < at) scendi();
  }, 80);
});
// limiti dello sguardo: dagli occhi in su e in giù come nella Lobby; da fuori (richiesta del proprietario: all'aperto
// si deve poter guardare in alto) la telecamera scende dietro il personaggio e guarda il cielo, senza entrare in terra
const pitchLo = () => (onRide() ? -1.2 : firstPerson ? -0.95 : -0.75);
function lookBy(dx, dy) {
  cam.yaw -= dx * 0.006 * MOUSE;
  cam.pitch = Math.max(pitchLo(), Math.min(1.25, cam.pitch + dy * 0.004 * MOUSE));
}
document.addEventListener('mousemove', e => {
  if (locked()) lookBy(e.movementX, e.movementY);
});
addEventListener('keydown', e => {
  keys.add(e.code);
  if (e.code !== 'Escape') return;
  // su una giostra o in un gioco Esc fa scendere; a piedi, Esc che sgancia il mouse non fa uscire: si esce dal parco
  // con Esc a mouse libero, o col tasto «Esci»
  if (scendi()) return;
  const now = performance.now();
  if (!locked() && now - unlockedAt > 400 && now - scesoAt > 400) leave();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => {
  keys.clear();
  crouching = false; // finestra persa (Alt+Tab): nessun tasto resta premuto
  guarding = false;
});
// mouse: col mouse agganciato clic sinistro colpo, tasto destro parata finché lo tieni (come nella Lobby)
addEventListener('mouseup', e => {
  if (e.button === 2) guarding = false;
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
let drag = null;
const stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button === 2) guarding = true;
  if (e.pointerType === 'mouse' && locked()) {
    // sul fucile del tiro a segno il clic spara; a piedi è un colpo
    if (e.button === 0) onRide()?.click ? onRide().click() : punch();
    return;
  }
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
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mouse: e.pointerType === 'mouse' && e.button === 0 };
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
  if (drag && e.pointerId === drag.id) {
    // mouse libero (senza aggancio): un clic senza trascinare è un colpo
    if (e.type === 'pointerup' && drag.mouse && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) punch();
    drag = null;
  }
};
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => (cam.dist = Math.max(1.8, Math.min(9, cam.dist * Math.exp(e.deltaY * 0.0012)))), { passive: true });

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
  for (const b of blocks) {
    blockP.set(x, 0, z).applyMatrix4(b.inv);
    if (blockP.x > b.x0 && blockP.x < b.x1 && blockP.z > b.z0 && blockP.z < b.z1) return false;
  }
  return true;
}
const blockP = new THREE.Vector3();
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
  // margini del telefono e di Telegram mandati dall'app (lunapark-ponte.js): li usa lunapark.css (--lp-*)
  if (m?.type === 'lunapark-insets') applyInsets(document.documentElement, m.insets);
  if (m?.type === 'lunapark-me') {
    meInfo = { colors: m.colors || {}, id: m.id };
    me?.look(meInfo.colors);
    // la radio del bancone suona anche nel parco (la fa suonare l'app): qui il suo volume, in basso a destra
    // (il cursore va da 0 a 100 a passi dell'1%: il volume vero lo calcola l'app, preciso ai volumi bassi)
    // dietro il tondo «🔊» della Plancia: un foglietto sotto la scritta in alto, si chiude toccando fuori
    if (Number.isFinite(m.radioCursore)) {
      const box = $('radio-vol'),
        r = box.querySelector('input');
      r.value = String(m.radioCursore);
      box.title = 'Volume della radio: ' + r.value + '%';
      $('radio-val').textContent = r.value + '%';
      $('volumi').hidden = false;
      r.oninput = () => {
        box.title = 'Volume della radio: ' + r.value + '%';
        $('radio-val').textContent = r.value + '%';
        parent.postMessage({ type: 'lunapark-radio-volume', cursore: Number(r.value) }, location.origin);
      };
      r.onchange = () => r.blur(); // i tasti tornano al personaggio
    }
  }
  if (m?.type === 'lunapark-paid') {
    const ok = paying.get(m.id);
    paying.delete(m.id);
    if (Number.isInteger(m.gettoni)) gettoni = m.gettoni;
    if (!m.ok && m.why) notice(m.why);
    ok?.(!!m.ok);
  }
  if (m?.type === 'lunapark-peers' && Number.isFinite(m.clock)) setClock(m.clock); // ora del server (orologio.js)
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
        c.name = u.name || 'Amico';
        c.id = u.id;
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
  const pose = {
    station: 'lunapark',
    x: Math.round(pos.x * 20) / 20,
    z: Math.round(pos.z * 20) / 20,
    yaw: Math.round(heading * 20) / 20,
    ...(crouching && !onRide() ? { crouch: 1 } : {}),
    ...(jumpCount ? { jump: jumpCount } : {}),
    // come nella Lobby: dove guarda la testa, parata, colpi dati e a chi
    ...(Math.abs(me?.ch.lookYaw || 0) > 0.05 && !onRide() ? { look: Math.round(me.ch.lookYaw * 20) / 20 } : {}),
    ...(guarding && !onRide() ? { guard: 1 } : {}),
    ...(punchCount ? { punch: punchCount } : {}),
    ...(lastHit ? { hit: lastHit } : {}),
    ...Object.assign({}, ...giostre.map(g => g.pose())),
    ...(chioschi?.pose() || {})
  };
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
// «✕ Esci» unico (Plancia, docs/tasti.md): sulle giostre e al pugno forte fa «Scendi», altrimenti si torna nella Lobby
$('esci').onclick = () => ($('scendi').hidden ? leave() : scendi());
$('scendi').onclick = () => scendi();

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

// non più di 60 disegni al secondo sugli schermi veloci (docs/prestazioni.md, «Giro 6 dell'Area 16»)
const ritmo = creaRitmo();
function frame(ora = performance.now()) {
  requestAnimationFrame(frame);
  if (!ritmo(ora)) return;
  const dt = Math.min(0.05, clock.getDelta());
  t += dt;
  // giostre, luci, brezza (prima di tutto: la cabina dove sei seduto si è già mossa)
  rides?.update(t, dt, reduced, camera);
  scenery?.update(reduced ? 0 : t);
  // un errore di una giostra (per esempio un dato strano nella posa di un amico) non ferma il disegno (analisi Fable,
  // area 12, M10)
  for (const g of giostre)
    try {
      g.update(t, dt, pos, peers);
    } catch (e) {
      if (!g.warned) console.error('Lunapark: giostra', e);
      g.warned = true;
    }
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
    // gli ultimi due: i tasti come sono (gli autoscontri li usano per gas e sterzo)
    if (ride.ride(dt, lx, lz, me, pos, camera, cam, peers, mx, mz) === 'sceso') heading = 0;
  } else if (l > 0.12) {
    mx /= Math.max(1, l);
    mz /= Math.max(1, l);
    // come nella Lobby: passo SPEED, Maiusc 1,75 volte, abbassati meno della metà
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    speed = (run ? SPEED * 1.75 : SPEED) * (crouching ? 0.45 : 1) * Math.min(1, l);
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
  if (pos.z > EXIT_Z && !leaving) leave(); // di nuovo nel portale: si torna nella Lobby
  if (!riding) {
    pos.y = ground();
    // salto (come nella Lobby): spinta di 0,12 s, poi su a 4,1 m/s con gravità 13; atterrando suono e ginocchia
    if (jumpPrep > 0 && (jumpPrep -= dt) <= 0) {
      jumpPrep = 0;
      jumpV = 4.1;
    }
    if (jumpV !== 0 || jumpH > 0) {
      const inAir = jumpH > 0;
      jumpH = Math.max(0, jumpH + jumpV * dt - 0.5 * 13 * dt * dt);
      jumpV = jumpH > 0 ? jumpV - 13 * dt : 0;
      if (inAir && jumpH === 0) {
        fxSound('land', 0.9);
        me?.land();
      }
    }
    if (me) {
      me.root.visible = true;
      me.root.position.copy(pos);
      me.root.position.y += jumpH;
      // dagli occhi il personaggio guarda dove guardi
      if (firstPerson) heading = cam.yaw + Math.PI;
      me.root.quaternion.setFromAxisAngle(tmp.set(0, 1, 0), heading);
      // la testa guarda dove guardi (come nella Lobby), fino a 0,9 rad di lato
      let lk = cam.yaw + Math.PI - heading;
      lk = Math.atan2(Math.sin(lk), Math.cos(lk));
      me.ch.lookYaw = Math.max(-0.9, Math.min(0.9, lk));
      me.ch.lookPitch = 0;
      me.walk(speed, dt, { crouch: crouching, guard: guarding, hold: chioschi?.holding() });
      me.ch.head.visible = !firstPerson;
      // un passo a ogni appoggio del piede (più piano abbassati, più forte correndo)
      const foot = Math.floor((me.ch.phase || 0) / Math.PI);
      if (foot !== lastFoot) {
        lastFoot = foot;
        if (speed > 0.4 && jumpH === 0) fxSound('step', Math.min(1.2, speed / SPEED) * (crouching ? 0.45 : 1));
      }
    }
  } else {
    jumpH = jumpV = jumpPrep = 0;
    if (me) me.ch.head.visible = true;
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
    // salti degli amici: a ogni numero nuovo lo stesso salto (spinta, volo, atterraggio)
    const jn = c.goal.jump || 0;
    if (c.seenJump === undefined) c.seenJump = jn;
    if (jn !== c.seenJump) {
      c.seenJump = jn;
      if (!c.jumping) c.jumping = { prep: 0.12, h: 0, v: 0 };
      c.land();
    }
    const j = c.jumping;
    if (j) {
      if (j.prep > 0) {
        j.prep -= dt;
        if (j.prep <= 0) j.v = 4.1;
      } else {
        j.h = Math.max(0, j.h + j.v * dt - 0.5 * 13 * dt * dt);
        j.v -= 13 * dt;
        if (j.h === 0 && j.v < 0) {
          c.jumping = null;
          c.land();
        }
      }
      c.root.position.y += j.h;
    }
    let a = (c.goal.yaw || 0) - c.root.rotation.y;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    c.root.rotation.y += a * k;
    // colpi degli amici (contatore) e a chi sono arrivati; la testa guarda dove guardano loro
    if (c.seenPunch === undefined) {
      c.seenPunch = c.goal.punch || 0;
      c.seenHit = c.goal.hit?.n || 0;
    }
    if ((c.goal.punch || 0) !== c.seenPunch) {
      c.seenPunch = c.goal.punch || 0;
      fxOf(c.ch).punch = 0;
    }
    if (c.goal.hit && c.goal.hit.n !== c.seenHit) {
      c.seenHit = c.goal.hit.n;
      struck(String(c.goal.hit.id), !!c.goal.hit.blocked, false);
    }
    c.ch.lookYaw = Number(c.goal.look) || 0;
    c.walk(Math.min(6, d / Math.max(dt, 0.016)), dt, { crouch: !!c.goal.crouch, guard: !!c.goal.guard, hold: !!c.goal.cibo });
  }
  // chioschi: il cibo sul banco e in mano (dopo che i personaggi si sono mossi)
  chioschi?.update(t, dt, pos, peers, me);
  // telecamera dietro le spalle (in cabina la mette ruota.js)
  if (!riding) {
    cam.pitch = Math.max(pitchLo(), cam.pitch); // scesi dalla giostra la telecamera torna sopra
    const y = pos.y + jumpH - (me?.ch.fx?.crouch || 0) * 0.3;
    if (firstPerson) {
      // dagli occhi, come nella Lobby
      const ey = y + EYE_Y;
      camera.position.set(pos.x - 0.09 * Math.sin(cam.yaw), ey, pos.z - 0.09 * Math.cos(cam.yaw));
      camera.lookAt(camera.position.x - Math.sin(cam.yaw), ey - Math.tan(cam.pitch), camera.position.z - Math.cos(cam.yaw));
    } else {
      tmp.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
      // guardando in su la telecamera si avvicina, così resta almeno 25 cm sopra il pavimento
      const dist = cam.pitch < 0 ? Math.min(cam.dist, 1.35 / Math.max(0.05, -tmp.y)) : cam.dist;
      camera.position.set(pos.x, y + 1.6, pos.z).addScaledVector(tmp, dist);
      camera.lookAt(pos.x, y + 1.45, pos.z);
    }
  }
  if (camOverride) {
    camera.position.copy(camOverride.p);
    camera.lookAt(camOverride.at);
  }
  // la vista: a piedi sempre (come nella Lobby); sulle giostre solo dove si può scegliere (la ruota)
  // un tondo «👁» nella Plancia, in basso a destra (sul computer con la targhetta V); il nome per la lettura vocale
  $('vista').hidden = ride ? !ride.toggleView : false;
  scriviTasto($('vista'), '👁', touch ? '' : 'V');
  const vistaNome = ride ? 'Vista' : firstPerson ? 'Vista esterna' : 'Vista dagli occhi';
  if ($('vista').getAttribute('aria-label') !== vistaNome) $('vista').setAttribute('aria-label', vistaNome);
  // «Scendi»: sulle giostre e al pugno forte (ai giochi con il fucile, la canna e gli anelli c'è già il tasto per
  // lasciarli); sul computer ricorda Esc
  const g0 = inGame();
  const scendiOk = !!g0?.scendi && !['tiro', 'pesca', 'anelli'].includes(g0.id);
  if ($('scendi').hidden === scendiOk) $('scendi').hidden = !scendiOk;
  if (scendiOk) {
    const v = (g0.id === 'pugno' ? '⏏ Lascia i tiri' : '⏏ Scendi') + (touch ? '' : ' (Esc)');
    if ($('scendi').textContent !== v) $('scendi').textContent = v;
  }
  $('salta').hidden = $('abbassati').hidden = $('colpo').hidden = $('parata').hidden = !touch || riding;
  if (riding) guarding = false;
  // il tasto d'azione: la giostra su cui sei, se no la prima che ha qualcosa da offrire qui
  const acts = ride ? [ride] : [...giostre, chioschi].filter(Boolean);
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
  suoni.update(camera);
  aggiornaSorgenti(audio); // motore unico dei suoni: aria e spegnimento da lontano (sorgenti.js)
  bancarelle?.update(dt, bersagli);
  luci?.update(dt, camera);
  renderer.render(scene, camera);
}

// per le prove: sposta il personaggio e dice dove sta. Solo nella pagina aperta da sola (anteprima), non dentro l'app
// (analisi Fable, area 12, M14)
if (parent === window) window.lunapark = {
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
  autoscontri: () => autoscontri,
  tiro: () => tiro,
  pesca: () => pesca,
  anelli: () => anelli,
  pugno: () => pugno,
  // per le prove: gira lo sguardo (o la mira, sulle giostre e al fucile)
  look(yaw, pitch) {
    cam.yaw = yaw;
    cam.pitch = pitch;
  },
  cam: () => ({ yaw: cam.yaw, pitch: cam.pitch }),
  // per le prove: il livello del mix (dB, valore efficace e picco su 2048 campioni) e lo stato dell'audio
  livello() {
    if (!meter) return { audio: audio?.state || 'spento' };
    const d = new Float32Array(meter.fftSize);
    meter.getFloatTimeDomainData(d);
    let s = 0;
    let p = 0;
    for (const v of d) {
      s += v * v;
      p = Math.max(p, Math.abs(v));
    }
    const db = x => Math.round(20 * Math.log10(Math.max(1e-9, x)) * 10) / 10;
    return { audio: audio.state, rms: db(Math.sqrt(s / d.length)), picco: db(p) };
  },
  chairs: () => rides?.chairs,
  action2: () => action2,
  action: () => action,
  THREE,
  // telecamera libera per guardare il parco (null per tornare normale)
  view(p, at) {
    camOverride = p ? { p: new THREE.Vector3(...p), at: new THREE.Vector3(...at) } : null;
  },
  where: () => ({ x: pos.x, y: pos.y, z: pos.z, allowed: allowed(pos.x, pos.z), blocks: blocks.length, lods: lods.length, jump: jumpH, crouch: crouching, firstPerson })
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
    parent.postMessage({ type: 'lunapark-ready' }, location.origin);
    frame();
  } catch (e) {
    $('caricamento-testo').textContent = 'Non riesco a caricare il Lunapark: ' + e.message;
  }
}
start();
