// Sbinno Kart, prova di guida (docs/kart.md, tappa 2): pista, kart, comandi, telecamera, gara. La guida sta in
// _prova-kart-fisica.js, i suoni in _prova-kart-suono.js; piste e kart vengono da Blender (blender/kart_esporta.py).
// ?pilota: guida il computer (per le prove da soli). ?pista=porto&modo=solo&via: parte subito.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import * as F from './_prova-kart-fisica.js';
import { creaSuoni } from './_prova-kart-suono.js';

const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const ELENCO = [
  ['kartodromo', 'Kartodromo Binotto'],
  ['porto', 'Porto Vecchio'],
  ['luna-park', 'Notte al Luna Park']
];
const PILOTI = [
  ['Tu', '#d62828', '#f4f1ea'],
  ['Bruno', '#2a5fae', '#ffcf4a'],
  ['Carla', '#2f8f5b', '#f4f1ea'],
  ['Dario', '#e8792b', '#1d1f23'],
  ['Elsa', '#7a49b8', '#ffcf4a'],
  ['Fausto', '#f4f1ea', '#d62828'],
  ['Gina', '#ff7fb2', '#f4f1ea'],
  ['Ivo', '#1f9fb0', '#1d1f23']
];
const CIELI = {
  giorno: {
    alto: '#4f9fe0',
    basso: '#cfe6f5',
    nebbia: '#c4deee',
    sole: '#fff1dc',
    forza: 2.6,
    giu: '#7fa060',
    amb: 1.5,
    da: [60, 90, -70],
    fine: 520
  },
  tramonto: {
    alto: '#5b6ba8',
    basso: '#ffb98a',
    nebbia: '#d9a896',
    sole: '#ffc68a',
    forza: 2.7,
    giu: '#8d7f78',
    amb: 1.35,
    da: [-110, 55, -30],
    fine: 620
  },
  notte: {
    alto: '#0d0d33',
    basso: '#3a2a6c',
    nebbia: '#221f4e',
    sole: '#aab6ff',
    forza: 1.1,
    giu: '#4a3a70',
    amb: 1.9,
    da: [40, 90, 50],
    fine: 420
  }
};
const tocco = matchMedia('(pointer: coarse)').matches;
const memoria = {
  leggi(k, d) {
    try {
      return JSON.parse(localStorage.getItem('sbinno-kart:' + k)) ?? d;
    } catch {
      return d;
    }
  },
  scrivi(k, v) {
    try {
      localStorage.setItem('sbinno-kart:' + k, JSON.stringify(v));
    } catch {
      /* senza memoria si gioca lo stesso */
    }
  }
};
const G = { ...F.GUIDA, ...memoria.leggi('guida', {}) };
const suoni = creaSuoni();

// ---------------------------------------------------------------- scena
const disegno = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
disegno.setPixelRatio(Math.min(devicePixelRatio, tocco ? 1.5 : 2));
disegno.shadowMap.enabled = !tocco;
disegno.shadowMap.type = THREE.PCFSoftShadowMap;
$('scena').append(disegno.domElement);
const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.15, 900);
const sole = new THREE.DirectionalLight('#fff', 2);
sole.castShadow = true;
sole.shadow.mapSize.set(1536, 1536);
Object.assign(sole.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 260 });
sole.shadow.bias = -0.0006;
sole.shadow.normalBias = 0.03;
const ambiente = new THREE.HemisphereLight('#fff', '#888', 1);
scena.add(sole, sole.target, ambiente);
const cupola = new THREE.Mesh(
  new THREE.SphereGeometry(800, 24, 12),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { alto: { value: new THREE.Color() }, basso: { value: new THREE.Color() } },
    vertexShader:
      'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:
      'varying vec3 p; uniform vec3 alto, basso; void main(){ float h = pow(clamp(normalize(p).y * 1.6 + 0.04, 0.0, 1.0), 0.6); gl_FragColor = vec4(mix(basso, alto, h), 1.0); #include <colorspace_fragment> }'
        .replace('#include', '\n#include')
        .replace('> }', '>\n}')
  })
);
cupola.renderOrder = -1;
scena.add(cupola);
function misura() {
  disegno.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', misura);
misura();

// Unisce più mesh in una sola: i colori dei materiali finiscono nei vertici, così un kart o un pezzo di pista è un
// disegno invece di trenta. colora(nome del materiale) può cambiare un colore (kart dei piloti).
function unisci(meshes, base, colora) {
  const quanti = meshes.reduce(
    (a, m) => a + (m.geometry.index?.count ?? m.geometry.attributes.position.count),
    0
  );
  const P = new Float32Array(quanti * 3),
    N = new Float32Array(quanti * 3),
    C = new Float32Array(quanti * 3);
  const v = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    R = new THREE.Matrix3(),
    inv = base ? base.clone().invert() : null;
  let k = 0;
  for (const m of meshes) {
    M.copy(m.matrixWorld);
    if (inv) M.premultiply(inv);
    R.getNormalMatrix(M);
    const { position: p, normal: n, color: c } = m.geometry.attributes,
      ix = m.geometry.index;
    const tinta = new THREE.Color(colora?.(m.material.name) ?? m.material.color);
    const e =
      m.material.emissiveIntensity *
      Math.max(m.material.emissive.r, m.material.emissive.g, m.material.emissive.b);
    if (e > 0) tinta.copy(m.material.emissive).multiplyScalar(e < 1 ? 0.8 : 1);
    for (let i = 0, t = ix ? ix.count : p.count; i < t; i++, k += 3) {
      const j = ix ? ix.getX(i) : i;
      v.fromBufferAttribute(p, j).applyMatrix4(M).toArray(P, k);
      v.fromBufferAttribute(n, j).applyMatrix3(R).normalize().toArray(N, k);
      C[k] = tinta.r * (c ? c.getX(j) : 1);
      C[k + 1] = tinta.g * (c ? c.getY(j) : 1);
      C[k + 2] = tinta.b * (c ? c.getZ(j) : 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeBoundingSphere();
  return g;
}
const PIENO = new THREE.MeshLambertMaterial({ vertexColors: true });
const LUCE = new THREE.MeshBasicMaterial({ vertexColors: true });
const DOPPIO = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const VERNICE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
const brilla = m => m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b) > 0.3;

const caricatore = new GLTFLoader();
async function scarica(nome, avanti) {
  const r = await fetch(nome);
  if (!r.ok) throw new Error(nome + ': ' + r.status);
  if (!r.body) return r.arrayBuffer();
  const lettore = r.body.getReader(),
    pezzi = [];
  let letti = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    pezzi.push(value);
    letti += value.length;
    avanti?.(letti);
  }
  const tutto = new Uint8Array(letti);
  let k = 0;
  for (const p of pezzi) (tutto.set(p, k), (k += p.length));
  return tutto.buffer;
}
const modello = async (nome, avanti) => (await caricatore.parseAsync(await scarica(nome, avanti), '')).scene;

// ---------------------------------------------------------------- pista
let pista = null,
  mondo = null,
  velocita = null,
  lucine = [],
  ruotaGiro = null,
  cabine = [];
async function caricaPista(id, avanti) {
  const [dati, m3] = await Promise.all([
    fetch(`_prova-kart-${id}.json`).then(r => r.json()),
    modello(`_prova-kart-${id}.glb`, avanti)
  ]);
  const g = new THREE.Group();
  m3.updateMatrixWorld(true);
  const mucchi = new Map(),
    scatola = new THREE.Box3(),
    c = new THREE.Vector3(),
    d = new THREE.Vector3();
  const luci = [],
    giro = [],
    cab = [];
  m3.traverse(o => {
    if (!o.isMesh) return;
    let cima = o;
    while (cima.parent && cima.parent !== m3 && !/^(luce_via|ruota_giro|ruota_cabina)/.test(cima.name))
      cima = cima.parent;
    if (/^luce_via/.test(cima.name)) return luci.push(cima);
    if (/^ruota_giro/.test(cima.name)) return giro.push(o);
    if (/^ruota_cabina/.test(cima.name)) return cab.push(cima);
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    scatola.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(c);
    scatola.getSize(d);
    const grande = Math.max(d.x, d.z) > 90;
    const tipo = brilla(o.material)
      ? 'luce'
      : /tendone|monti|bandiera/.test(cima.name + o.name)
        ? 'doppio'
        : 'pieno';
    const k =
      tipo +
      (grande
        ? ':' + (/monti|mare|lontano/.test(cima.name) ? 'sfondo' : 'grande')
        : ':' + Math.floor(c.x / 70) + ',' + Math.floor(c.z / 70));
    if (!mucchi.has(k)) mucchi.set(k, []);
    mucchi.get(k).push(o);
  });
  for (const [k, lista] of mucchi) {
    const m = new THREE.Mesh(
      unisci(lista),
      k.startsWith('luce') ? LUCE : k.startsWith('doppio') ? DOPPIO : PIENO
    );
    m.receiveShadow = !k.includes('sfondo');
    m.castShadow = !k.includes('sfondo') && !k.startsWith('luce');
    g.add(m);
  }
  // pile di gomme: un modello ripetuto, a zone per disegnare solo quelle in vista
  const profilo = [
    [0.29, -0.07],
    [0.29, 0.28],
    [0.245, 0.315],
    [0.29, 0.35],
    [0.29, 0.61],
    [0.245, 0.64]
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const corpo = new THREE.LatheGeometry(profilo, 8);
  const cima = new THREE.LatheGeometry(
    [
      [0.245, 0.64],
      [0.29, 0.67],
      [0.29, 0.93],
      [0, 0.93]
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    8
  );
  const zone = new Map();
  for (let i = 0; i < dati.gomme.length; i += 3) {
    const k = Math.floor(dati.gomme[i] / 60) + ',' + Math.floor(dati.gomme[i + 1] / 60);
    if (!zone.has(k)) zone.set(k, []);
    zone.get(k).push(i);
  }
  const colori = { giorno: '#d62828', tramonto: '#f0a51e', notte: '#ff4fa0' };
  const nero = new THREE.MeshLambertMaterial({ color: '#1c1d20' }),
    bianco = new THREE.MeshLambertMaterial();
  const M = new THREE.Matrix4(),
    tinta = new THREE.Color();
  for (const lista of zone.values()) {
    const a = new THREE.InstancedMesh(corpo, nero, lista.length),
      b = new THREE.InstancedMesh(cima, bianco, lista.length);
    lista.forEach((i, k) => {
      M.makeTranslation(dati.gomme[i], 0, dati.gomme[i + 1]);
      a.setMatrixAt(k, M);
      b.setMatrixAt(k, M);
      b.setColorAt(k, tinta.set(dati.gomme[i + 2] ? '#eceae4' : colori[dati.tema]));
    });
    for (const x of [a, b]) (x.computeBoundingSphere(), (x.castShadow = x.receiveShadow = true), g.add(x));
  }
  lucine = [...new Set(luci)]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(o => {
      const m = new THREE.Mesh(
        o.geometry ?? o.children[0].geometry,
        new THREE.MeshBasicMaterial({ color: '#3a1512' })
      );
      m.applyMatrix4(o.matrixWorld);
      g.add(m);
      return m;
    });
  ruotaGiro = null;
  cabine = [];
  if (giro.length) {
    // la ruota gira attorno al mozzo (il centro del suo ingombro); è voltata di 35° come in Blender
    const perno = new THREE.Object3D();
    for (const o of giro) scatola.expandByObject(o === giro[0] ? (scatola.makeEmpty(), o) : o);
    scatola.getCenter(perno.position);
    perno.rotation.y = THREE.MathUtils.degToRad(35);
    perno.updateMatrixWorld();
    ruotaGiro = new THREE.Group();
    perno.add(ruotaGiro);
    ruotaGiro.add(new THREE.Mesh(unisci(giro, perno.matrixWorld), LUCE));
    // una cabina sola, ripetuta: è appesa cinque centimetri sopra la punta del tettuccio
    const viste = [...new Set(cab)],
      pezzi = [];
    viste[0].traverse(o => o.isMesh && pezzi.push(o));
    scatola.setFromObject(viste[0]).getCenter(c);
    const gc = unisci(
      pezzi,
      new THREE.Matrix4().compose(c.setY(scatola.max.y + 0.05), perno.quaternion, new THREE.Vector3(1, 1, 1))
    );
    for (let i = 0; i < viste.length; i++) {
      const m = new THREE.Mesh(gc, PIENO);
      m.userData.a = (i / viste.length) * Math.PI * 2;
      perno.add(m);
      cabine.push(m);
    }
    g.add(perno);
  }
  if (mondo) {
    scena.remove(mondo);
    mondo.traverse(o => o.geometry?.dispose());
  }
  mondo = g;
  scena.add(g);
  pista = F.creaPista(dati);
  velocita = F.tabellaVelocita(pista, G);
  const t = CIELI[dati.tema];
  cupola.material.uniforms.alto.value.set(t.alto);
  cupola.material.uniforms.basso.value.set(t.basso);
  scena.fog = new THREE.Fog(t.nebbia, 90, t.fine);
  sole.color.set(t.sole);
  sole.intensity = t.forza;
  sole.userData.da = new THREE.Vector3(...t.da);
  ambiente.color.set(t.alto).lerp(new THREE.Color('#fff'), 0.6);
  ambiente.groundColor.set(t.giu);
  ambiente.intensity = t.amb;
  // pianta per la mappa
  const x0 = Math.min(...pista.punti.map(p => p.x)),
    x1 = Math.max(...pista.punti.map(p => p.x)),
    z0 = Math.min(...pista.punti.map(p => p.z)),
    z1 = Math.max(...pista.punti.map(p => p.z));
  const k = Math.min(270 / (x1 - x0), 190 / (z1 - z0));
  pista.pianta = p => [150 + (p.x - (x0 + x1) / 2) * k, 110 + (p.z - (z0 + z1) / 2) * k];
}
function disegnaMappa(ctx, larga = 7) {
  ctx.beginPath();
  pista.punti.forEach((p, i) => i % 4 || ctx.lineTo(...pista.pianta(p)));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,.6)';
  ctx.lineWidth = larga + 5;
  ctx.stroke();
  ctx.strokeStyle = '#f6f1e4';
  ctx.lineWidth = larga;
  ctx.stroke();
}

// ---------------------------------------------------------------- kart
let stampo = null;
const SOPRA = /^(busto|maglia\d_|collo\d_|braccio_|avambraccio_|casco)/;
async function caricaKart() {
  const s = await modello('_prova-kart-kart.glb');
  s.updateMatrixWorld(true);
  const gruppi = { corpo: [], sopra: [], ruota_ant_sx: [], ruota_ant_dx: [], assale: [], volante: [] },
    perni = {};
  s.traverse(o => {
    for (const k of ['ruota_ant_sx', 'ruota_ant_dx', 'assale', 'volante'])
      if (o.name === k) perni[k] = o.matrixWorld.clone();
    if (!o.isMesh) return;
    let k = 'corpo';
    for (let p = o; p && p !== s; p = p.parent) {
      if (perni[p.name] || gruppi[p.name]) {
        k = p.name;
        break;
      }
      if (SOPRA.test(p.name)) {
        k = 'sopra';
        break;
      }
    }
    gruppi[k].push(o);
  });
  stampo = { gruppi, perni };
}
function faiKart(c1, c2) {
  const colora = n =>
    n === 'carena' ? c1 : n === 'striscia' ? c2 : n === 'pg_hoodie' ? c1 : n === 'pg_accent' ? c2 : undefined;
  const g = new THREE.Group(),
    scocca = new THREE.Group(),
    pezzi = {};
  g.add(scocca);
  for (const [k, lista] of Object.entries(stampo.gruppi)) {
    const base = k === 'sopra' ? new THREE.Matrix4().makeTranslation(0, 0.3, -0.13) : stampo.perni[k];
    const m = new THREE.Mesh(unisci(lista, base, colora), VERNICE);
    m.castShadow = true;
    if (base) base.decompose(m.position, m.quaternion, m.scale);
    m.userData.q = m.quaternion.clone();
    pezzi[k] = m;
    (k === 'corpo' || k === 'sopra' || k === 'volante' ? scocca : g).add(m);
  }
  const ombra = new THREE.Mesh(
    new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.32, depthWrite: false })
  );
  ombra.scale.set(0.8, 1, 1.05);
  ombra.position.y = 0.02;
  ombra.visible = tocco;
  g.add(ombra);
  g.userData = { scocca, pezzi, ombra, giro: 0 };
  return g;
}
const asse = new THREE.Vector3(),
  qq = new THREE.Quaternion();
function muoviKart(g, k, dt) {
  const u = g.userData,
    p = u.pezzi;
  g.position.set(k.x, k.y, k.z);
  g.rotation.y = k.h;
  const morbido = 1 - Math.exp(-dt * 9);
  u.scocca.rotation.z += (THREE.MathUtils.clamp(k.ay * 0.0026, -0.07, 0.07) - u.scocca.rotation.z) * morbido;
  u.scocca.rotation.x +=
    (THREE.MathUtils.clamp(-k.ax * 0.0024 - k.vy * 0.05, -0.06, 0.06) - u.scocca.rotation.x) * morbido;
  u.giro += (k.u / 0.14) * dt;
  // le ruote davanti si vedono sterzare dove guarda chi guida, anche in controsterzo
  const st = (k.sterzo * 0.42) / (1 + Math.abs(k.u) / 40);
  for (const n of ['ruota_ant_sx', 'ruota_ant_dx']) p[n].rotation.set(u.giro, st, 0, 'YXZ');
  p.assale.rotation.x = u.giro;
  p.volante.quaternion
    .copy(p.volante.userData.q)
    .multiply(qq.setFromAxisAngle(asse.set(0, 1, 0), k.sterzo * 0.35));
  // il pilota si sporge verso l'interno e si abbassa in rettilineo
  const s = p.sopra;
  s.rotation.x += (k.abbassato * 0.34 - k.ax * 0.004 - s.rotation.x) * morbido;
  s.rotation.z += (k.ay * 0.006 - s.rotation.z) * morbido;
  s.position.y = 0.3 - k.abbassato * 0.05;
}

// ---------------------------------------------------------------- segni delle gomme, polvere e fumo
const SEGNI = 1400;
const gs = new THREE.BufferGeometry();
gs.setAttribute(
  'position',
  new THREE.BufferAttribute(new Float32Array(SEGNI * 18), 3).setUsage(THREE.DynamicDrawUsage)
);
const segni = new THREE.Mesh(
  gs,
  new THREE.MeshBasicMaterial({
    color: '#111',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide
  })
);
segni.frustumCulled = false;
scena.add(segni);
let iSegno = 0;
function lascia(c, k) {
  const w = 0.1,
    cx = Math.cos(k.h),
    cz = -Math.sin(k.h),
    fx = Math.sin(k.h),
    fz = Math.cos(k.h);
  c.tracce ??= [null, null];
  [0.575, -0.575].forEach((l, i) => {
    const x = k.x + cx * l - fx * 0.52,
      z = k.z + cz * l - fz * 0.52;
    const ora = [x + cx * w, z + cz * w, x - cx * w, z - cz * w],
      prima = c.tracce[i];
    const segna = k.scivola > 0.22 && (k.tipo === 'asfalto' || k.tipo === 'cordolo') && k.y < 0.04;
    if (segna && prima) {
      const h = 0.014,
        a = gs.attributes.position.array,
        o = iSegno * 18;
      a.set(
        [
          prima[0],
          h,
          prima[1],
          prima[2],
          h,
          prima[3],
          ora[0],
          h,
          ora[1],
          ora[0],
          h,
          ora[1],
          prima[2],
          h,
          prima[3],
          ora[2],
          h,
          ora[3]
        ],
        o
      );
      gs.attributes.position.addUpdateRange(o, 18);
      gs.attributes.position.needsUpdate = true;
      iSegno = (iSegno + 1) % SEGNI;
    }
    c.tracce[i] = segna ? ora : null;
  });
}
const FUMI = 160;
const fumo = { p: new Float32Array(FUMI * 3), c: new Float32Array(FUMI * 4), v: [], i: 0 };
const gf = new THREE.BufferGeometry();
gf.setAttribute('position', new THREE.BufferAttribute(fumo.p, 3));
gf.setAttribute('color', new THREE.BufferAttribute(fumo.c, 4));
const tondo = document.createElement('canvas');
tondo.width = tondo.height = 64;
{
  const c = tondo.getContext('2d'),
    r = c.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = r;
  c.fillRect(0, 0, 64, 64);
}
const nuvole = new THREE.Points(
  gf,
  new THREE.PointsMaterial({
    size: 1.5,
    map: new THREE.CanvasTexture(tondo),
    vertexColors: true,
    transparent: true,
    depthWrite: false
  })
);
nuvole.frustumCulled = false;
scena.add(nuvole);
function sbuffa(k) {
  const erba = k.tipo === 'erba',
    ghiaia = k.tipo === 'ghiaia',
    V = Math.hypot(k.vx, k.vz);
  const quanto = erba || ghiaia ? Math.min(1, V / 14) * 0.6 : k.scivola > 0.45 ? k.scivola * 0.45 : 0;
  if (Math.random() > quanto) return;
  const i = (fumo.i = (fumo.i + 1) % FUMI),
    l = Math.random() < 0.5 ? 0.57 : -0.57;
  fumo.p.set(
    [k.x + Math.cos(k.h) * l - Math.sin(k.h) * 0.6, 0.12, k.z - Math.sin(k.h) * l - Math.cos(k.h) * 0.6],
    i * 3
  );
  const c = ghiaia ? [0.85, 0.76, 0.55] : erba ? [0.5, 0.47, 0.32] : [0.86, 0.86, 0.88];
  fumo.c.set([...c, 0.45], i * 4);
  fumo.v[i] = [
    k.vx * 0.25 + (Math.random() - 0.5),
    0.9 + Math.random() * 0.8,
    k.vz * 0.25 + (Math.random() - 0.5)
  ];
}
function sfuma(dt) {
  for (let i = 0; i < FUMI; i++) {
    if (!fumo.v[i]) continue;
    for (let a = 0; a < 3; a++) fumo.p[i * 3 + a] += fumo.v[i][a] * dt;
    fumo.c[i * 4 + 3] = Math.max(0, fumo.c[i * 4 + 3] - dt * 0.65);
  }
  gf.attributes.position.needsUpdate = gf.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------- comandi: tastiera, controller, tasti a schermo
const tasti = new Set(),
  schermo = {},
  premuti = new Map();
let joypad = null,
  vista = memoria.leggi('vista', 0);
const VISTE = ['Vista da dietro', 'Vista vicina', 'Vista dal casco', "Vista dall'alto"];
addEventListener('keydown', e => {
  if (e.target.matches?.('select, input')) return;
  if (/^(Arrow|Space)/.test(e.code) && !e.target.matches?.('button')) e.preventDefault();
  if (e.repeat) return;
  tasti.add(e.code);
  if (e.code === 'Escape' || e.code === 'KeyP') pausa();
  if (stato !== 'corsa') return;
  if (e.code === 'KeyC') cambiaVista();
  if (e.code === 'KeyR') rimetti();
});
addEventListener('keyup', e => tasti.delete(e.code));
addEventListener('blur', () => tasti.clear());
addEventListener('contextmenu', e => e.preventDefault());
for (const b of document.querySelectorAll('[data-t]')) {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    schermo[b.dataset.t] = true;
    b.classList.add('on');
    try {
      b.setPointerCapture(e.pointerId);
    } catch {
      /* dito già sparito */
    }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    b.addEventListener(ev, () => ((schermo[b.dataset.t] = false), b.classList.remove('on')));
}
// Controller come in Binotto GT e Binotto Rally: levetta sinistra (o croce), RT gas, LT freno, A freno a mano, Y vista,
// Indietro rimette in pista, Start menu; in più LB o RB per abbassarsi. Vibra su cordoli, erba e urti.
function leggiJoypad() {
  let lista = [];
  try {
    lista = [...(navigator.getGamepads?.() || [])];
  } catch {
    /* la pagina può non averne il permesso */
  }
  joypad = lista.find(p => p && p.connected) || null;
  if (!joypad) return null;
  const b = i => joypad.buttons[i] || { value: 0, pressed: false };
  const una = (i, fai) => {
    const giu = b(i).pressed;
    if (giu && !premuti.get(i)) fai();
    premuti.set(i, giu);
  };
  una(9, pausa);
  una(0, () =>
    stato === 'fine' ? $('ancora').click() : stato === 'menu' && !$('via').disabled && $('via').click()
  );
  if (stato === 'corsa') {
    una(3, cambiaVista);
    una(8, rimetti);
  }
  let x = joypad.axes[0] || 0;
  x = Math.abs(x) < 0.08 ? 0 : (x - Math.sign(x) * 0.08) / 0.92;
  if (b(14).pressed) x = -1;
  if (b(15).pressed) x = 1;
  return {
    sterzo: -Math.sign(x) * x * x * 0.4 - x * 0.6,
    gas: b(7).value,
    freno: b(6).value,
    mano: b(0).pressed,
    giu: b(4).pressed || b(5).pressed
  };
}
let vibraA = 0;
function vibra(forte, piano, ms) {
  const ora = performance.now();
  if (!joypad?.vibrationActuator?.playEffect || (ora < vibraA && forte < 0.5)) return;
  vibraA = ora + ms * 0.8;
  joypad.vibrationActuator
    .playEffect('dual-rumble', {
      duration: ms,
      strongMagnitude: Math.min(1, forte),
      weakMagnitude: Math.min(1, piano)
    })
    .catch(() => {});
}
function comandi(pad) {
  const k = (...c) => c.some(x => tasti.has(x));
  const d = {
    sterzo: (k('ArrowLeft', 'KeyA') || schermo.sx ? 1 : 0) - (k('ArrowRight', 'KeyD') || schermo.dx ? 1 : 0),
    gas: k('ArrowUp', 'KeyW') || schermo.gas ? 1 : 0,
    freno: k('ArrowDown', 'KeyS') || schermo.freno ? 1 : 0,
    mano: k('Space') || !!schermo.mano,
    giu: k('ShiftLeft', 'ShiftRight') || !!schermo.giu
  };
  if (pad && !d.sterzo && !d.gas && !d.freno && !d.mano) return pad;
  return d;
}

// ---------------------------------------------------------------- gara
let stato = 'carico',
  prima = 'corsa',
  corridori = [],
  io = null,
  tempo = 0,
  conto = 0,
  giriGara = 3,
  solo = false,
  resto = 0,
  avvisoA = 0,
  scelta = 'kartodromo',
  cadenza = 0;
const scrivi = s => {
  const d = Math.floor(s * 100 + 1e-6);
  return (
    Math.floor(d / 6000) +
    ':' +
    String(Math.floor(d / 100) % 60).padStart(2, '0') +
    ',' +
    String(d % 100).padStart(2, '0')
  );
};
function dici(t, secondi = 1.4) {
  $('grande').textContent = t;
  avvisoA = performance.now() + secondi * 1000;
}
function prepara() {
  for (const c of corridori)
    (scena.remove(c.g),
      c.g.userData.ombra.material.dispose(),
      Object.values(c.g.userData.pezzi).forEach(m => m.geometry.dispose()));
  F.pulisciGomma(pista);
  velocita = F.tabellaVelocita(pista, G);
  solo = $('modo').value === 'solo';
  giriGara = Number($('giri').value);
  const brav = Number($('bravura').value),
    quanti = solo ? 1 : 8,
    mioPosto = solo ? 0 : 5;
  corridori = PILOTI.slice(0, quanti).map(([nome, c1, c2], i) => {
    const posto = i === 0 ? mioPosto : i <= mioPosto ? i - 1 : i;
    const k = F.inGriglia(pista, posto),
      g = faiKart(c1, c2);
    scena.add(g);
    return {
      nome,
      colore: c1,
      k,
      g,
      strada: k.indice - pista.n,
      giri: [],
      fine: 0,
      io: i === 0,
      guida: F.pilota(pista, velocita, i === 0 ? 0.99 : brav - (i % 4) * 0.012 + 0.012),
      fermo: 0,
      prima: { x: k.x, z: k.z, h: k.h }
    };
  });
  io = corridori[0];
  gs.attributes.position.array.fill(0);
  gs.attributes.position.needsUpdate = true;
  tempo = 0;
  conto = 0;
  resto = 0;
  stato = 'corsa';
  camPos.set(0, 0, 0);
  mostra();
  $('luci').hidden = false;
  dici('');
}
function mostra() {
  const gioca = stato === 'corsa';
  $('menu').hidden = !(stato === 'menu' || stato === 'pausa');
  $('in-pausa').hidden = stato !== 'pausa';
  $('fine').hidden = stato !== 'fine';
  for (const id of ['gara', 'vel', 'mappa', 'alto']) $(id).hidden = !gioca;
  $('comandi').hidden = !(gioca && tocco);
  if (!gioca) (($('luci').hidden = true), ($('regola').hidden = true));
  suoni.zitto(!gioca && stato !== 'fine');
}
function pausa() {
  if (stato === 'corsa') stato = 'pausa';
  else if (stato === 'pausa') stato = 'corsa';
  else return;
  mostra();
}
function cambiaVista() {
  vista = (vista + 1) % VISTE.length;
  memoria.scrivi('vista', vista);
  dici(VISTE[vista], 0.9);
}
function rimetti(c = io) {
  const p = pista.punti[c.k.indice],
    n = F.nuovoKart(p.x + p.sx * p.linea, p.z + p.sz * p.linea, Math.atan2(p.tx, p.tz));
  n.indice = c.k.indice;
  Object.assign(c.k, n, { ultimoLato: 0 });
  c.prima = { x: n.x, z: n.z, h: n.h };
  if (c.io) camPos.set(0, 0, 0);
}
const ordine = () => [...corridori].sort((a, b) => (a.fine || 1e9) - (b.fine || 1e9) || b.strada - a.strada);
function passo(mie) {
  const dt = F.PASSO;
  const partiti = conto >= 6;
  const kk = corridori.map(c => c.k);
  const ordini = corridori.map(c => (c.io && !Q.has('pilota') && !c.fine ? mie : c.guida(c.k, kk)));
  corridori.forEach((c, i) => {
    const k = c.k;
    c.prima.x = k.x;
    c.prima.z = k.z;
    c.prima.h = k.h;
    let o = ordini[i];
    if (!partiti) {
      k.gas = c.io ? o.gas : 0.5; // si dà gas a vuoto aspettando il via
      return;
    }
    if (c.fine) o = { ...o, gas: Math.min(o.gas, k.u > 14 ? 0 : 0.6) };
    const da = k.indice;
    F.misuraScia(k, kk);
    F.passo(k, o, pista, G);
    let d = k.indice - da;
    if (d > pista.n / 2) d -= pista.n;
    if (d < -pista.n / 2) d += pista.n;
    c.strada += d;
    if (c.strada >= pista.n * c.giri.length && c.strada >= 0) {
      // passaggi sul traguardo: il primo è la partenza
      c.giri.push(tempo);
      if (c.io && c.giri.length > 1) giroFatto(c);
      if (c.giri.length > giriGara && !c.fine) {
        c.fine = tempo;
        if (c.io) finisci();
      }
    }
    c.fermo = !c.io && Math.abs(k.u) < 1.2 ? c.fermo + dt : 0;
    if (c.fermo > 2.5) (rimetti(c), (c.fermo = 0));
    if (c.io && k.urto > 1) {
      suoni.urto(k.urto);
      vibra(k.urto / 9, 0.5, 160);
      scossa = Math.min(0.35, scossa + k.urto * 0.03);
    }
  });
  if (!partiti) return;
  for (let a = 0; a < corridori.length; a++)
    for (let b = a + 1; b < corridori.length; b++) {
      const f = F.contatto(kk[a], kk[b]);
      if (f > 0.8 && a === 0)
        (suoni.urto(f * 0.8), vibra(f / 7, 0.4, 120), (scossa = Math.min(0.3, scossa + f * 0.02)));
    }
  tempo += dt;
}
const chiaveRecord = () => 'record:' + scelta;
function giroFatto(c) {
  const t = c.giri.at(-1) - c.giri.at(-2),
    r = memoria.leggi(chiaveRecord(), 0);
  if ((!r || t < r) && !Q.has('pilota'))
    (memoria.scrivi(chiaveRecord(), t), dici('Giro record ' + scrivi(t), 2.4));
  else
    dici(
      (c.giri.length > giriGara - 0 ? '' : c.giri.length === giriGara ? 'Ultimo giro · ' : '') + scrivi(t),
      2
    );
}
function finisci() {
  const mio = ordine().indexOf(io) + 1;
  dici(solo ? 'Arrivo!' : mio === 1 ? 'Hai vinto!' : mio + '° posto', 2.6);
  setTimeout(() => {
    if (stato !== 'corsa') return;
    stato = 'fine';
    $('fine-titolo').textContent = solo
      ? 'Tempo ' + scrivi(io.fine)
      : mio === 1
        ? 'Hai vinto!'
        : 'Sei arrivato ' + mio + '°';
    const righe = solo
      ? io.giri.slice(1).map((t, i) => ['Giro ' + (i + 1), '', scrivi(t - io.giri[i]), false])
      : ordine().map((c, i) => [
          i + 1 + '°',
          c.nome,
          c.fine
            ? i
              ? '+' + (c.fine - ordine()[0].fine).toFixed(2).replace('.', ',')
              : scrivi(c.fine)
            : 'in pista',
          c.io
        ]);
    $('classifica').replaceChildren(
      ...righe.map(([a, b, t, mia]) => {
        const li = document.createElement('li');
        li.className = mia ? 'io' : '';
        for (const x of [a, b, t])
          li.append(Object.assign(document.createElement('span'), { textContent: x }));
        return li;
      })
    );
    mostra();
  }, 2600);
}

// ---------------------------------------------------------------- telecamera
const camPos = new THREE.Vector3(),
  camVerso = new THREE.Vector3(),
  voglio = new THREE.Vector3(),
  guarda = new THREE.Vector3();
let scossa = 0,
  dirCam = 0;
function telecamera(dt) {
  const g = io.g,
    k = io.k,
    V = Math.hypot(k.vx, k.vz);
  // di traverso la telecamera guarda dove si va, non dove punta il muso: così la derapata si vede e si controlla
  const va = V > 3 && k.u > 0 ? Math.atan2(k.vx, k.vz) : k.h;
  const d = Math.atan2(Math.sin(va - k.h), Math.cos(va - k.h));
  const dir = k.h + d * 0.72;
  const nuova = camPos.lengthSq() === 0;
  if (nuova) dirCam = dir;
  dirCam += Math.atan2(Math.sin(dir - dirCam), Math.cos(dir - dirCam)) * (1 - Math.exp(-dt * 7.5));
  const sx = Math.sin(dirCam),
    cz = Math.cos(dirCam),
    p = g.position;
  g.userData.pezzi.sopra.visible = vista !== 2;
  if (vista === 2) {
    voglio.set(p.x - Math.sin(k.h) * 0.1, p.y + 1.02 - k.abbassato * 0.14, p.z - Math.cos(k.h) * 0.1);
    guarda.set(p.x + Math.sin(k.h + d * 0.3) * 10, p.y + 0.6, p.z + Math.cos(k.h + d * 0.3) * 10);
  } else if (vista === 3) {
    voglio.set(p.x - sx * 9, 17, p.z - cz * 9);
    guarda.set(p.x + sx * 4, 0, p.z + cz * 4);
  } else {
    const [dist, alto, av] = vista === 1 ? [2.9, 1.5, 3] : [4.3 + V * 0.022, 2.15, 4];
    voglio.set(p.x - sx * dist, p.y * 0.4 + alto - k.abbassato * 0.12, p.z - cz * dist);
    guarda.set(p.x + sx * av, 0.55, p.z + cz * av);
  }
  camPos.copy(voglio);
  camVerso.copy(guarda);
  camera.position.copy(camPos);
  if (scossa > 0.001 || k.tipo !== 'asfalto') {
    const s = scossa + (k.tipo === 'asfalto' ? 0 : Math.min(0.022, V * 0.0014));
    camera.position.x += (Math.random() - 0.5) * s;
    camera.position.y += (Math.random() - 0.5) * s;
    scossa *= Math.exp(-dt * 7);
  }
  camera.lookAt(camVerso);
  const fov = (vista === 2 ? 74 : vista === 3 ? 50 : 60) + (V / 31) ** 2 * 10 + (camera.aspect < 1 ? 14 : 0);
  if (Math.abs(fov - camera.fov) > 0.05)
    ((camera.fov += (fov - camera.fov) * (nuova ? 1 : 0.1)), camera.updateProjectionMatrix());
}

// ---------------------------------------------------------------- cruscotto
const mappa = $('mappa').getContext('2d');
let quadro = 0;
function cruscotto() {
  const k = io.k;
  $('kmh').textContent = Math.round(Math.hypot(k.vx, k.vz) * 3.6);
  if (quadro++ % 6) return;
  $('stato').textContent =
    k.traverso > 0.3 && k.angolo > 0.17
      ? 'Di traverso ' + Math.round((k.angolo * 180) / Math.PI) + '°'
      : k.scia > 0.3
        ? 'In scia'
        : k.abbassato > 0.5
          ? 'Abbassato'
          : k.sporco > 0.4
            ? 'Gomme sporche'
            : '';
  const giro = Math.min(giriGara, Math.max(1, io.giri.length)),
    r = memoria.leggi(chiaveRecord(), 0);
  $('posto').textContent =
    (solo ? '' : ordine().indexOf(io) + 1 + '° su 8 · ') + 'giro ' + giro + ' di ' + giriGara;
  $('tempo').textContent = scrivi(io.giri.length ? tempo - io.giri.at(-1) : 0);
  $('migliore').textContent = r ? 'Record ' + scrivi(r) : 'Nessun record';
  mappa.clearRect(0, 0, 300, 220);
  disegnaMappa(mappa);
  for (const c of [...corridori].reverse()) {
    const [x, y] = pista.pianta(c.k);
    mappa.beginPath();
    mappa.arc(x, y, c.io ? 10 : 7, 0, 7);
    mappa.fillStyle = c.colore;
    mappa.fill();
    mappa.lineWidth = 3;
    mappa.strokeStyle = c.io ? '#ffcf4a' : '#15161a';
    mappa.stroke();
  }
}
function viciniMiei() {
  const k = io.k;
  return corridori
    .slice(1)
    .map(c => {
      const o = c.k,
        dx = o.x - k.x,
        dz = o.z - k.z,
        distanza = Math.hypot(dx, dz) || 0.1;
      return {
        distanza,
        lato: -(dx * Math.cos(k.h) - dz * Math.sin(k.h)) / distanza,
        avvicina: -((o.vx - k.vx) * dx + (o.vz - k.vz) * dz) / distanza,
        v: o.u,
        gas: o.gas
      };
    })
    .sort((a, b) => a.distanza - b.distanza)
    .slice(0, 3);
}

// ---------------------------------------------------------------- ciclo
let ultimo = performance.now(),
  accesi = -1,
  panoramica = 0;
function fotogramma(ora) {
  requestAnimationFrame(fotogramma);
  const dt = Math.min(0.1, (ora - ultimo) / 1000);
  ultimo = ora;
  cadenza += ((dt ? 1 / dt : 60) - cadenza) * 0.05;
  const pad = leggiJoypad();
  if (!pista || !stampo) return;
  if (ruotaGiro) {
    ruotaGiro.rotation.z = ora * 0.00012;
    for (const c of cabine)
      c.position.set(
        12.5 * Math.cos(c.userData.a + ruotaGiro.rotation.z),
        12.5 * Math.sin(c.userData.a + ruotaGiro.rotation.z),
        0
      );
  }
  if (stato === 'corsa' || stato === 'fine') {
    // semaforo: cinque luci rosse, poi si spengono tutte insieme
    if (conto < 6) {
      const c0 = Math.floor(conto);
      conto += dt * 1.15;
      const c1 = Math.min(6, Math.floor(conto));
      if (c1 !== c0)
        c1 <= 5 ? suoni.bip(false) : (suoni.bip(true), dici('Via!', 1), ($('luci').hidden = true));
      const n = c1 >= 6 ? 0 : c1;
      if (n !== accesi) {
        accesi = n;
        [...$('luci').children].forEach((e, i) => e.classList.toggle('on', i < n));
        lucine.forEach((m, i) => m.material.color.set(i < n ? '#ff3524' : '#3a1512'));
      }
    }
    resto += dt;
    const mie = comandi(pad);
    let fatti = 0;
    while (resto >= F.PASSO && fatti++ < 14) (passo(mie), (resto -= F.PASSO));
    if (fatti >= 14) resto = 0;
    const a = resto / F.PASSO;
    for (const c of corridori) {
      const k = c.k,
        p = c.prima;
      muoviKart(c.g, k, dt);
      c.g.position.x = p.x + (k.x - p.x) * a;
      c.g.position.z = p.z + (k.z - p.z) * a;
      c.g.rotation.y = p.h + (k.h - p.h) * a;
      lascia(c, k);
      sbuffa(k);
    }
    sfuma(dt);
    telecamera(dt);
    // chi sta tra la telecamera e il mio kart non si disegna: coprirebbe la vista
    const mio = camera.position.distanceTo(io.g.position);
    for (const c of corridori)
      if (!c.io)
        c.g.visible = vista > 1 || c.g.position.distanceTo(camera.position) > Math.min(3, mio * 0.75);
    cruscotto();
    suoni.aggiorna(io.k, G.punta, viciniMiei());
    const k = io.k,
      V = Math.hypot(k.vx, k.vz);
    if (V > 5 && k.tipo === 'cordolo') vibra(0.25, 0.45, 60);
    else if (V > 5 && k.tipo !== 'asfalto') vibra(0.18, 0.2, 80);
    else if (k.scivola > 0.5) vibra(0, 0.18, 60);
  } else if (stato === 'menu') {
    // dietro il menu: un giro lento sopra la pista
    panoramica += dt * 7;
    const p = pista.punti[Math.floor(panoramica) % pista.n],
      q = pista.punti[(Math.floor(panoramica) + 34) % pista.n];
    voglio.set(p.x, 11, p.z);
    guarda.set(q.x, 1.5, q.z);
    if (camPos.distanceTo(voglio) > 60) (camPos.copy(voglio), camVerso.copy(guarda));
    camPos.lerp(voglio, dt);
    camVerso.lerp(guarda, dt);
    camera.position.copy(camPos);
    camera.lookAt(camVerso);
  }
  if (avvisoA && ora > avvisoA) (($('grande').textContent = ''), (avvisoA = 0));
  const centro = io && stato !== 'menu' ? io.g.position : camVerso;
  sole.target.position.copy(centro);
  sole.position.copy(centro).add(sole.userData.da);
  cupola.position.copy(camera.position);
  disegno.render(scena, camera);
}

// ---------------------------------------------------------------- menu e cursori
let carico = 0;
async function scegli(id) {
  scelta = id;
  const mio = ++carico,
    via = $('via');
  for (const b of $('piste').children) b.setAttribute('aria-pressed', b.dataset.id === id);
  via.disabled = true;
  if (stato === 'pausa') ((stato = 'menu'), mostra());
  $('in-pausa').hidden = true;
  const scrivo = letti =>
    mio === carico && (via.textContent = `Carico la pista… ${(letti / 1e6).toFixed(1).replace('.', ',')} MB`);
  scrivo(0);
  try {
    if (!stampo) await caricaKart();
    if (mio !== carico) return;
    for (const c of corridori) c.g.visible = false;
    stato = 'carico';
    await caricaPista(id, scrivo);
    if (mio !== carico) return;
    stato = 'menu';
    panoramica = pista.n - 60;
    camPos.set(1e4, 0, 0);
    via.disabled = false;
    via.textContent = 'Gioca';
    mostra();
    memoria.scrivi('pista', id);
  } catch (e) {
    console.error(e);
    via.textContent = 'La pista non si è caricata: scegline una per riprovare';
  }
}
async function miniature() {
  for (const [id, nome] of ELENCO) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = id;
    const c = Object.assign(document.createElement('canvas'), { width: 300, height: 150 });
    b.append(c, Object.assign(document.createElement('span'), { textContent: nome }));
    b.addEventListener('click', () => (id !== scelta || $('via').disabled ? scegli(id) : 0));
    $('piste').append(b);
    fetch(`_prova-kart-${id}.json`)
      .then(r => r.json())
      .then(d => {
        const P = d.punti,
          x = P.map(p => p[0]),
          z = P.map(p => p[1]);
        const [x0, x1, z0, z1] = [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)],
          k = Math.min(270 / (x1 - x0), 126 / (z1 - z0));
        const g = c.getContext('2d');
        g.beginPath();
        P.forEach(
          (p, i) => i % 5 || g.lineTo(150 + (p[0] - (x0 + x1) / 2) * k, 75 + (p[1] - (z0 + z1) / 2) * k)
        );
        g.closePath();
        g.lineWidth = 8;
        g.lineJoin = 'round';
        g.strokeStyle = { giorno: '#8fd06a', tramonto: '#ffab5e', notte: '#ff6fb4' }[d.tema];
        g.stroke();
      })
      .catch(() => {});
  }
}
function cursori() {
  $('cursori').replaceChildren(
    ...F.CURSORI.map(([k, nome, a, b, p]) => {
      const l = document.createElement('label'),
        o = document.createElement('output'),
        i = document.createElement('input');
      const dico = () =>
        (o.textContent =
          k === 'punta'
            ? Math.round(G[k] * 3.6) + ' km/h'
            : String(Math.round(G[k] * 100) / 100).replace('.', ','));
      Object.assign(i, { type: 'range', min: a, max: b, step: p, id: 'c-' + k });
      i.value = G[k];
      i.addEventListener('input', () => {
        G[k] = Number(i.value);
        dico();
        memoria.scrivi('guida', G);
        const v = F.tabellaVelocita(pista, G);
        velocita.set(v);
      });
      dico();
      l.append(Object.assign(document.createElement('span'), { textContent: nome }), o, i);
      return l;
    })
  );
}
$('via').addEventListener('click', () => (suoni.avvia(), prepara()));
$('ancora').addEventListener('click', prepara);
$('cambia').addEventListener(
  'click',
  () => ((stato = 'menu'), corridori.forEach(c => (c.g.visible = false)), camPos.set(1e4, 0, 0), mostra())
);
$('riprendi').addEventListener('click', pausa);
$('b-pausa').addEventListener('click', pausa);
$('b-vista').addEventListener('click', e => (cambiaVista(), e.currentTarget.blur()));
$('b-regola').addEventListener(
  'click',
  e => (($('regola').hidden = !$('regola').hidden), e.currentTarget.blur())
);
$('r-chiudi').addEventListener('click', () => ($('regola').hidden = true));
$('r-base').addEventListener(
  'click',
  () => (
    Object.assign(G, F.GUIDA),
    memoria.scrivi('guida', G),
    velocita.set(F.tabellaVelocita(pista, G)),
    cursori()
  )
);
$('r-copia').addEventListener('click', async e => {
  const testo = 'Sbinno Kart, guida: ' + F.CURSORI.map(([k, n]) => n + ' ' + G[k]).join(', '),
    b = e.currentTarget;
  try {
    await navigator.clipboard.writeText(testo);
    b.textContent = 'Copiato';
  } catch {
    b.textContent = 'Non si può copiare';
  }
  setTimeout(() => (b.textContent = 'Copia i valori'), 1500);
});
$('volume').value = memoria.leggi('volume', 0.8);
const volume = () => (
  suoni.regola(true, Number($('volume').value)),
  memoria.scrivi('volume', Number($('volume').value))
);
$('volume').addEventListener('input', () => (volume(), suoni.zitto(stato !== 'corsa')));
volume();
document.addEventListener(
  'visibilitychange',
  () => document.hidden && stato === 'corsa' && !Q.has('pilota') && pausa()
);
$('aiuto-tasti').textContent = tocco
  ? 'Telefono in orizzontale. GIÙ: abbassati in rettilineo. MANO: freno a mano.'
  : 'Tastiera: frecce o WASD, Spazio freno a mano, Shift abbassati, C vista, R rimetti in pista, Esc menu. Controller: levetta, RT gas, LT freno, A freno a mano, LB o RB abbassati, Y vista, Indietro rimetti in pista, Start menu.';
for (const k of ['modo', 'giri']) if (Q.has(k)) $(k).value = Q.get(k);
cursori();
miniature();
const iniziale = Q.get('pista') || memoria.leggi('pista', 'kartodromo');
scegli(ELENCO.some(([i]) => i === iniziale) ? iniziale : 'kartodromo').then(() => Q.has('via') && prepara());
requestAnimationFrame(fotogramma);
// per le prove automatiche
window.__kart = () => ({
  stato,
  tempo,
  cadenza: Math.round(cadenza),
  disegni: disegno.info.render.calls,
  triangoli: disegno.info.render.triangles,
  io: io && { ...io.k, giri: io.giri.length },
  posto: io && ordine().indexOf(io) + 1
});
