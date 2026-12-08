// Distributore delle birre della Lobby 3D (docs/frigo-birre.md). Scelte del proprietario (8 dicembre 2026):
// distributore a tasti piccolo da muro (0,7 × 0,5 × 1,6 m), grafite e arancio, insegna «BIRRA GELATA», tre birre da
// 1 BTN con un tasto grande ciascuna; la lattina cade nel vano in basso, si tocca e va nella mano sinistra (come la
// cola), «pssst» quando si apre e quattro sorsi.
// Modello di Blender: blender/frigo-birre.blend (script blender/frigo_birre_build.py) → models/frigo-birre.glb
// (davanti verso +z, base a terra, centro in x e z). Pezzi che si muovono: tasto_bionda, tasto_rossa, tasto_scura
// (si premono verso -z), sportello (cerniera in alto, si apre verso l'interno), lattina (una da copiare, al centro).
// createBirre(gltf) restituisce il distributore (root) e i comandi, come la macchinetta degli hot dog:
//   hit(object)  → che cosa è stato toccato: un tasto ({type:'key', key}, e paga), o la lattina pronta ({type:'item'})
//   play(key)    → fa scendere la birra 'b', 'r' o 's' (anche per far vedere quello che fa un altro)
//   typed()      → '' (si sceglie e si paga con un tocco solo); typing(key) non fa niente
//   update(dt)   → tasti, lattina che cade, sportello
//   take()       → prende la lattina pronta: {k: birra}, o null
//   reset()      → torna a «scegli» (chi lo usava è andato via)
//   onChange(fn) → chiamata a ogni cambio di stato (scegli, scende, pronto)
// La lattina in mano (makeHeldBirra) è a parte, perché in Lobby la porta il personaggio.
import * as THREE from 'three';
import { piece, setMaterial, canvasTexture, fitFont } from './macchinette-base.js?v=ecbfd851d5';

// posto nell'atrio, scelto dal proprietario in blender/sala-giochi.blend (8 dicembre 2026): contro la parete del
// cinema, a sinistra della macchinetta caffè e snack, girato verso l'atrio (il dietro a 3 cm dal muro, z 6,0)
export const BIRRE_AT = { x: 5.244, z: 5.72 };
export const BEERS = [
  { key: 'b', name: 'Bionda del Box', short: 'BIONDA', color: '#d9a520', dark: '#8a6410', ink: '#ffffff' },
  { key: 'r', name: 'Rossa Pit Stop', short: 'ROSSA', color: '#b3161b', dark: '#6a0b0e', ink: '#ffffff' },
  { key: 's', name: 'Scura Bandiera a Scacchi', short: 'SCURA', color: '#17171a', dark: '#000000', ink: '#ffffff', flag: true }
];
const KEYS = { tasto_bionda: 'b', tasto_rossa: 'r', tasto_scura: 's' };
const beerOf = key => BEERS.find(b => b.key === key) || BEERS[0];
export const beerProduct = key => ({ id: 'birra-' + beerOf(key).key, name: beerOf(key).name, pack: null, bites: 4 });

// riga a scacchi bianchi e neri (la Scura e la bandiera)
function checks(g, x, y, w, h, n) {
  const s = h / n;
  for (let i = 0; i * s < w; i++)
    for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4';
      g.fillRect(x + i * s, y + j * s, Math.min(s, w - i * s), s);
    }
}
// una lattina disegnata (tasti e insegna): corpo del colore della birra, bordi d'argento
function drawCan(g, cx, cy, h, beer) {
  const w = h * 0.58;
  g.save();
  g.translate(cx - w / 2, cy - h / 2);
  const body = g.createLinearGradient(0, 0, w, 0);
  body.addColorStop(0, beer.dark);
  body.addColorStop(0.35, beer.color);
  body.addColorStop(0.6, beer.color);
  body.addColorStop(1, beer.dark);
  g.fillStyle = body;
  g.fillRect(0, h * 0.08, w, h * 0.84);
  const metal = g.createLinearGradient(0, 0, w, 0);
  metal.addColorStop(0, '#7d8288');
  metal.addColorStop(0.45, '#e9ecef');
  metal.addColorStop(1, '#7d8288');
  g.fillStyle = metal;
  g.fillRect(w * 0.08, 0, w * 0.84, h * 0.08);
  g.fillRect(w * 0.06, h * 0.92, w * 0.88, h * 0.08);
  if (beer.flag) checks(g, 0, h * 0.62, w, h * 0.12, 3);
  g.fillStyle = beer.ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fitFont(g, beer.short, w * 0.9, h * 0.16);
  g.fillText(beer.short, w / 2, h * 0.45);
  g.restore();
}
// etichetta che gira attorno alla lattina (u attorno, v dall'alto in basso), una per birra
const labelCache = {};
function labelTexture(beer) {
  return (labelCache[beer.key] ||= canvasTexture(512, 256, (g, W, H) => {
    g.fillStyle = beer.color;
    g.fillRect(0, 0, W, H);
    if (beer.flag) checks(g, 0, H * 0.7, W, H * 0.14, 3);
    else {
      g.fillStyle = beer.dark;
      g.fillRect(0, H * 0.72, W, H * 0.1);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const x of [W * 0.25, W * 0.75]) {
      g.fillStyle = beer.ink;
      fitFont(g, beer.short, W * 0.4, 70);
      g.fillText(beer.short, x, H * 0.36);
      fitFont(g, beer.name.split(' ').slice(1).join(' ').toUpperCase(), W * 0.42, 26, 'Arial, sans-serif');
      g.fillText(beer.name.split(' ').slice(1).join(' ').toUpperCase(), x, H * 0.58);
    }
    g.fillStyle = beer.flag ? '#d9d9d9' : beer.ink;
    g.font = 'bold 18px Arial, sans-serif';
    g.fillText('BINOTTOLAND · 33 cl', W * 0.5, H * 0.9);
  }));
}
// faccia del tasto: la lattina grande, il nome e il prezzo
function keyTexture(beer) {
  return canvasTexture(256, 600, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2c2f35');
    bg.addColorStop(1, '#111215');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#ff8a1f';
    g.lineWidth = 6;
    g.strokeRect(8, 8, W - 16, H - 16);
    drawCan(g, W / 2, H * 0.4, H * 0.46, beer);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const words = beer.name.split(' ');
    const lines = words.length > 3 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.slice(0, 1).join(' '), words.slice(1).join(' ')];
    lines.forEach((l, i) => {
      fitFont(g, l, W - 30, 34, 'Arial, sans-serif');
      g.fillText(l, W / 2, H * (0.73 + i * 0.065));
    });
    g.fillStyle = '#ffb347';
    fitFont(g, '1 BTN', W - 40, 40);
    g.fillText('1 BTN', W / 2, H * 0.92);
  });
}
// insegna: «BIRRA GELATA» con una lattina per lato
const signTexture = () =>
  canvasTexture(1024, 248, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#ff9a2e');
    bg.addColorStop(1, '#e8650a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fff3df';
    g.lineWidth = 8;
    g.strokeRect(10, 10, W - 20, H - 20);
    drawCan(g, 95, H / 2, H * 0.72, BEERS[0]);
    drawCan(g, W - 95, H / 2, H * 0.72, BEERS[1]);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitFont(g, 'BIRRA GELATA', W - 300, 120);
    g.lineWidth = 10;
    g.strokeStyle = '#7a2d00';
    g.strokeText('BIRRA GELATA', W / 2, H / 2 + 6);
    g.fillStyle = '#ffffff';
    g.fillText('BIRRA GELATA', W / 2, H / 2 + 6);
  });

// pay(BTN): paga la birra di chi lo usa (docs/gettoni.md, 1 BTN); false se il saldo non basta.
// Le birre viste da un altro (play) non pagano.
export function createBirre(gltf, { sound = () => {}, pay = () => true } = {}) {
  const root = new THREE.Group();
  for (const n of ['corpo', 'zoccolo', 'pannello', 'display', 'lettore', 'insegna', 'luci', 'sportello', 'lattina', ...Object.keys(KEYS)])
    root.add(piece(gltf, n));
  const flap = root.getObjectByName('sportello');
  const can = root.getObjectByName('lattina');
  const canRest = can.position.clone();
  const canTurn = can.quaternion.clone();
  can.visible = false;
  const keyRest = {};
  const keyMat = {};
  const sign = signTexture();
  const labels = Object.fromEntries(BEERS.map(b => [b.key, labelTexture(b)]));
  const canLabel = new THREE.MeshStandardMaterial({ map: labels.b, roughness: 0.35, metalness: 0.45 });
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const n = o.material.name;
    if (n === 'fb_insegna')
      o.material = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.4 });
    if (n === 'fb_arancio_luce') o.material = new THREE.MeshBasicMaterial({ color: '#ff8a1f', toneMapped: false });
    if (n === 'fb_sportello')
      o.material = new THREE.MeshStandardMaterial({ color: '#16181c', transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.1 });
    if (n === 'fb_lattina_etichetta') o.material = canLabel;
  });
  for (const [name, key] of Object.entries(KEYS)) {
    const o = root.getObjectByName(name);
    keyRest[key] = o.position.z;
    const map = keyTexture(beerOf(key));
    keyMat[key] = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.3 });
    setMaterial(o, m => (m.name === 'fb_tasto' ? keyMat[key] : null));
    o.traverse(m => (m.userData.birre = { type: 'key', key }));
  }
  for (const o of [flap, can]) o.traverse(m => (m.userData.birre = { type: 'item' }));
  // display: cosa è scelto e cosa sta facendo
  const screen = document.createElement('canvas');
  screen.width = 512;
  screen.height = 138;
  const screenTex = new THREE.CanvasTexture(screen);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.flipY = false;
  root.getObjectByName('display').traverse(o => {
    if (o.isMesh && o.material.name === 'fb_display') o.material = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
  });
  function show(line1, line2 = '') {
    const g = screen.getContext('2d'),
      W = screen.width,
      H = screen.height;
    g.fillStyle = '#06120c';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffb43a';
    fitFont(g, line1, W - 30, 62);
    g.fillText(line1, W / 2, H * 0.36);
    g.fillStyle = '#d8efe4';
    fitFont(g, line2, W - 30, 34, 'Arial, sans-serif');
    g.fillText(line2, W / 2, H * 0.76);
    screenTex.needsUpdate = true;
  }

  let state = 'scegli',
    job = null,
    flapAngle = 0;
  const listeners = [];
  const emit = () => listeners.forEach(fn => fn({ state, code: job?.k || null }));
  const idle = () => show('BIRRA GELATA', 'scegli la birra · 1 BTN');
  function lightKeys(k) {
    for (const key of Object.keys(keyMat)) keyMat[key].emissiveIntensity = k === key ? 0.95 : 0.3;
  }
  function press(key) {
    const o = root.getObjectByName(Object.keys(KEYS).find(n => KEYS[n] === key));
    o.position.z = keyRest[key] - 0.006; // il tasto entra
    setTimeout(() => (o.position.z = keyRest[key]), 150);
  }
  // la birra scende: motorino, la lattina cade nel vano e rimbalza, poi lo sportello si apre un poco
  function play(k) {
    const beer = beerOf(k);
    job = { k: beer.key, t: 0, fell: false };
    canLabel.map = labels[beer.key];
    can.visible = false;
    flapAngle = 0;
    state = 'scende';
    lightKeys(beer.key);
    show(beer.short, 'arriva la ' + beer.name);
    sound('motore');
    emit();
  }
  function hit(obj) {
    let o = obj;
    while (o && !o.userData.birre) o = o.parent;
    const v = o?.userData.birre;
    if (!v) return null;
    if (v.type === 'key') {
      press(v.key);
      sound('tasto');
      if (state !== 'scegli') return v;
      if (pay(1)) play(v.key);
      else {
        show('SALDO', 'serve 1 BTN');
        sound('errore');
      }
    }
    return v;
  }
  function closeUp() {
    can.visible = false;
    job = null;
    state = 'scegli';
    lightKeys(null);
    idle();
    emit();
  }
  function take() {
    if (state !== 'pronto') return null;
    const got = { k: job.k };
    sound('presa');
    setTimeout(() => sound('pssst'), 350); // la lattina si apre
    closeUp();
    return got;
  }
  function reset() {
    if (state !== 'scegli') closeUp();
  }
  function update(dt) {
    dt = Math.min(dt, 0.1);
    if (job && state === 'scende') {
      job.t += dt;
      // a 1,4 s la lattina arriva in cima al vano e cade (gravità), poi un rimbalzo piccolo
      const t = job.t - 1.4;
      if (t >= 0) {
        if (!job.fell) {
          job.fell = true;
          can.visible = true;
          sound('lattina');
        }
        const fall = 0.3;
        let y = 0;
        if (t < fall) y = 0.12 * (1 - (t / fall) ** 2);
        else if (t < fall + 0.16) y = 0.014 * Math.sin(((t - fall) / 0.16) * Math.PI);
        can.position.set(canRest.x, canRest.y + y, canRest.z);
        can.quaternion.copy(canTurn);
        can.rotateY(t * 7); // gira attorno al suo asse (coricata)
      }
      if (job.t > 2.1) {
        state = 'pronto';
        show('PRONTO!', 'prendi la lattina');
        sound('pronto');
        emit();
      }
    }
    // lo sportello si apre un poco quando la lattina è pronta (chi la prende ci infila la mano)
    const want = state === 'pronto' ? 0.8 : 0;
    flapAngle += (want - flapAngle) * Math.min(1, dt * 8);
    flap.rotation.x = flapAngle;
  }
  idle();
  return {
    root,
    hit,
    play,
    take,
    reset,
    typing: () => {},
    typed: () => '',
    update,
    state: () => state,
    onChange: fn => listeners.push(fn)
  };
}

// In mano: la lattina dritta, quattro sorsi (bite() restituisce quanti ne restano, 0 = finita); a ogni sorso si
// inclina verso la bocca. Più grande del vero come gli altri prodotti (HELD_SCALE in lobby3d.js).
export function makeHeldBirra(gltf, key) {
  const beer = beerOf(key);
  const group = new THREE.Group();
  const can = piece(gltf, 'lattina');
  can.position.set(0, 0.058, 0);
  can.rotation.set(0, 0, 0);
  const label = new THREE.MeshStandardMaterial({ map: labelTexture(beer), roughness: 0.35, metalness: 0.45 });
  setMaterial(can, m => (m.name === 'fb_lattina_etichetta' ? label : null));
  group.add(can);
  const product = beerProduct(beer.key);
  let left = product.bites,
    pulse = 0;
  return {
    group,
    product,
    left: () => left,
    bite() {
      if (left <= 0) return 0;
      left--;
      pulse = 1;
      return left;
    },
    update(dt) {
      pulse = Math.max(0, pulse - dt * 2.5);
      group.rotation.x = -Math.sin(pulse * Math.PI) * 0.7;
    }
  };
}
