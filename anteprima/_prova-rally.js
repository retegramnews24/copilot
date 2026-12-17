// Binotto Rally, prima tappa (docs/binotto-rally.md): prova speciale corta nel bosco, grafica leggera low-poly in
// stile cartone. Pagina di prova coi cursori: il proprietario sceglie l'aspetto, poi si fa il gioco vero.
// - Fisica: quella di Binotto GT (public/binotto-gt/fisica.js) coi numeri di un'auto da rally anni '70 (più leggera,
//   circa 190 CV, sospensioni morbide) e la presa dello sterrato; il freno a mano blocca le ruote dietro.
// - Strada: linea di mezzo aperta (dal via all'arrivo) coi campioni compatibili con localizza/urtaBarriere di GT.
// - Grafica: materiali toon a gradini, contorni neri con lo «scafo rovesciato» (un secondo disegno girato al
//   contrario e gonfiato di qualche pixel sullo schermo), alberi, sassi e staccionate con InstancedMesh, nebbia,
//   polvere (sbuffi istanziati) e segni delle gomme (una striscia sola che si riempie a giro).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { GT, nuovaAuto, passo, compressioni, PASSO } from '/binotto-gt/fisica.js';
import { localizza, urtaBarriere } from '/binotto-gt/pista.js';
import { creaSuoni } from '/binotto-gt/suoni.js';

// ---------------------------------------------------------------- auto da rally: i numeri della fisica di GT
// (la pagina carica la sua copia di fisica.js: cambiare GT qui non tocca Binotto GT)
Object.assign(GT, {
  massa: 1000,
  inerzia: 1250,
  a: 1.2, // un po' più di peso dietro: il gas spinge meglio e il dietro scappa meno
  b: 1.1,
  carreggiata: 1.45,
  altezza: 0.5,
  raggio: 0.3,
  presa: 1.05,
  presaDietro: 1.1,
  cx: 0.8,
  coppia: [
    [800, 140],
    [2500, 185],
    [4500, 215],
    [6500, 205],
    [7600, 175],
    [8200, 155]
  ],
  minimo: 900,
  limitatore: 8200,
  rapporti: [3.2, 2.2, 1.6, 1.25, 1.0],
  retro: 3.2,
  finale: 4.6,
  frenata: 1.0,
  ripartizione: 0.62,
  rollioDavanti: 0.55,
  sterzoMax: 0.6,
  beccheggio: { k: 110000, c: 13000, i: 1400 },
  rollio: { k: 70000, c: 5200, i: 380 },
  mollaRuota: 22000
});

// ---------------------------------------------------------------- scelte (cursori), ricordate sul dispositivo
const PREDEFINITI = {
  contorno: 2.5,
  coloreContorno: '#0d0b0a',
  gradini: '3',
  sole: 1,
  tavolozza: 'estate',
  cSterrato: '#c69a63',
  cPrato: '#8fbf55',
  cAlberi: '#3f8c4c',
  cCielo: '#bfe2f0',
  livrea: 'rosso',
  alberi: 1600,
  sassi: 120,
  staccionate: '1',
  nebbia: 360,
  polvere: 1,
  segni: 0.6,
  fantasma: '1',
  suono: '1',
  presa: 0.72,
  controsterzo: 0.7,
  derapata: 0.6,
  trazione: '1',
  abs: '1',
  risoluzione: 1.5
};
const TAVOLOZZE = {
  estate: { cSterrato: '#c69a63', cPrato: '#8fbf55', cAlberi: '#3f8c4c', cCielo: '#bfe2f0' },
  autunno: { cSterrato: '#b9845a', cPrato: '#b3ad52', cAlberi: '#d2802f', cCielo: '#f1dcb8' },
  sera: { cSterrato: '#a8775a', cPrato: '#6f8f52', cAlberi: '#2f5d4f', cCielo: '#f2a877' },
  inverno: { cSterrato: '#b7aaa0', cPrato: '#eef3f6', cAlberi: '#2f5a48', cCielo: '#d5e3ee' }
};
const CHIAVE = 'binotto-rally-prova';
let cfg = { ...PREDEFINITI };
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem(CHIAVE) || '{}'));
} catch {}
const salva = () => {
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(cfg));
  } catch {}
};
const parametri = new URLSearchParams(location.search);
const conPilota = parametri.has('pilota');

// ---------------------------------------------------------------- la strada (prova speciale)
const W = 7; // larghezza dello sterrato
const BORDO = 1.8; // ghiaia e erba rada ai lati
const MURO = W / 2 + 5; // dal mezzo al limite (alberi e staccionate): oltre non si va
const PUNTI = [
  [0, -40],
  [0, 0],
  [2, 80],
  [22, 150],
  [70, 188],
  [138, 190],
  [178, 150],
  [176, 92],
  [208, 42],
  [268, 28],
  [312, 66],
  [304, 138],
  [262, 182],
  [252, 242],
  [292, 300],
  [360, 312],
  [420, 282],
  [442, 222],
  [500, 190],
  [560, 222],
  [572, 292],
  [530, 350],
  [462, 380],
  [444, 440],
  [482, 500],
  [560, 512],
  [620, 512]
];

function catmull(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0,
    t1 = t0 + d(p0, p1),
    t2 = t1 + d(p1, p2),
    t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => [
    ((tb - u) * a[0] + (u - ta) * b[0]) / (tb - ta),
    ((tb - u) * a[1] + (u - ta) * b[1]) / (tb - ta)
  ];
  const a1 = mix(p0, p1, t0, t1),
    a2 = mix(p1, p2, t1, t2),
    a3 = mix(p2, p3, t2, t3);
  return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2);
}

function costruisciStrada(punti) {
  const n = punti.length;
  const est = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const P = [est(punti[0], punti[1]), ...punti, est(punti[n - 1], punti[n - 2])];
  const fitta = [];
  for (let i = 1; i < P.length - 2; i++)
    for (let k = 0; k < 40; k++) fitta.push(catmull(P[i - 1], P[i], P[i + 1], P[i + 2], k / 40));
  fitta.push(punti[n - 1]);
  const lung = [0];
  for (let i = 1; i < fitta.length; i++)
    lung.push(lung[i - 1] + Math.hypot(fitta[i][0] - fitta[i - 1][0], fitta[i][1] - fitta[i - 1][1]));
  const totale = lung.at(-1);
  const quanti = Math.round(totale / 2);
  const pa = totale / quanti;
  const out = [];
  let j = 0;
  for (let i = 0; i <= quanti; i++) {
    const s = Math.min(totale, i * pa);
    while (j < lung.length - 2 && lung[j + 1] < s) j++;
    const f = (s - lung[j]) / (lung[j + 1] - lung[j] || 1);
    const a = fitta[j],
      b = fitta[j + 1];
    out.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  const m = out.length;
  for (let i = 0; i < m; i++) {
    const a = out[Math.max(0, i - 1)],
      b = out[Math.min(m - 1, i + 1)],
      p = out[i];
    const tx = b.x - a.x,
      tz = b.z - a.z,
      l = Math.hypot(tx, tz) || 1;
    p.tx = tx / l;
    p.tz = tz / l;
    p.sx = p.tz;
    p.sz = -p.tx;
    // per urtaBarriere di GT (asfalto largo 12 m): il limite cade a MURO dal mezzo
    p.erbaSx = p.erbaDx = MURO - 6;
  }
  for (let i = 0; i < m; i++) {
    const a = out[Math.max(0, i - 3)],
      b = out[Math.min(m - 1, i + 3)];
    let d = Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    out[i].curva = d / ((Math.min(m - 1, i + 3) - Math.max(0, i - 3)) * pa || 1);
  }
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const p of out)
    ((x0 = Math.min(x0, p.x)), (x1 = Math.max(x1, p.x)), (z0 = Math.min(z0, p.z)), (z1 = Math.max(z1, p.z)));
  return { punti: out, passo: pa, lunghezza: totale, riquadro: { x0, x1, z0, z1 } };
}
const strada = costruisciStrada(PUNTI);
const SP = strada.punti,
  NS = SP.length;
const S_VIA = 50,
  S_ARRIVO = strada.lunghezza - 70,
  S_INTERMEDIO = Math.round((S_VIA + S_ARRIVO) / 2);
const idx = s => Math.max(0, Math.min(NS - 1, Math.round(s / strada.passo)));

// distanza dalla strada: griglia dei campioni (celle di 30 m)
const CELLA = 30;
const griglia = new Map();
for (const p of SP) {
  const k = Math.floor(p.x / CELLA) + ',' + Math.floor(p.z / CELLA);
  if (!griglia.has(k)) griglia.set(k, []);
  griglia.get(k).push(p);
}
function distStrada(x, z) {
  const cx = Math.floor(x / CELLA),
    cz = Math.floor(z / CELLA);
  let best = Infinity;
  for (let i = -2; i <= 2; i++)
    for (let k = -2; k <= 2; k++) {
      const l = griglia.get(cx + i + ',' + (cz + k));
      if (l) for (const p of l) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
    }
  return Math.sqrt(best);
}
// colline basse lontano dalla strada; vicino alla strada tutto in piano (la fisica è in piano)
const liscia = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function quota(x, z, d = distStrada(x, z)) {
  const k = liscia(28, 60, d);
  if (!k) return 0;
  const n =
    9 + 8 * Math.sin(x * 0.012 + 1.3) * Math.cos(z * 0.0105 - 0.4) + 4 * Math.sin(x * 0.031 + z * 0.027);
  return k * n;
}

// numeri casuali ripetibili (stesso bosco a ogni apertura)
let seme = 12345;
const caso = () => ((seme = (seme * 16807) % 2147483647) - 1) / 2147483646;

// ---------------------------------------------------------------- disegno
const contenitore = document.getElementById('scena');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
contenitore.appendChild(renderer.domElement);
const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600);
scena.fog = new THREE.Fog(0xbfe2f0, 60, 360);
const ambiente = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.3);
scena.add(ambiente);
const sole = new THREE.DirectionalLight(0xfff4e0, 2.4);
sole.position.set(-0.55, 1, 0.35);
scena.add(sole);

// gradini della luce (toon): una tabella di n toni dall'ombra alla luce piena
function tabellaGradini(n) {
  const valori = Array.from({ length: n }, (_, i) => Math.round(255 * (0.5 + (0.5 * i) / (n - 1))));
  const t = new THREE.DataTexture(new Uint8Array(valori), n, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
let gradiente = tabellaGradini(3),
  gradiniAttuali = 3;
let liscio = false;
function impostaGradini(n) {
  n = Number(n);
  if (n && n !== gradiniAttuali) {
    gradiente.dispose();
    gradiente = tabellaGradini(n);
    gradiniAttuali = n;
    for (const m of materialiToon) {
      m.gradientMap = gradiente;
      m.needsUpdate = true;
    }
  }
  // «liscia»: niente gradini, un Lambert al posto del toon
  liscio = !n;
  for (const mesh of meshToon) mesh.material = liscio ? mesh.userData.lambert : mesh.userData.toon;
}
const materialiToon = [];
const meshToon = [];
function toon(opzioni = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: gradiente, ...opzioni });
  materialiToon.push(m);
  return m;
}
// un disegno col materiale toon (e il suo gemello Lambert per «liscia», che ne divide il colore)
function conToon(mesh) {
  const t = mesh.material;
  mesh.userData.toon = t;
  if (!t.userData.lambert) {
    const l = new THREE.MeshLambertMaterial({
      vertexColors: t.vertexColors,
      map: t.map,
      transparent: t.transparent,
      opacity: t.opacity,
      alphaTest: t.alphaTest,
      depthWrite: t.depthWrite,
      polygonOffset: t.polygonOffset,
      polygonOffsetFactor: t.polygonOffsetFactor,
      fog: t.fog
    });
    l.color = t.color;
    t.userData.lambert = l;
  }
  mesh.userData.lambert = t.userData.lambert;
  if (liscio) mesh.material = mesh.userData.lambert;
  meshToon.push(mesh);
  return mesh;
}

// contorno: scafo rovesciato gonfiato sullo schermo (pixel costanti, più sottile lontano), con la nebbia
const contorno = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      colore: { value: new THREE.Color(0x0d0b0a) },
      spessore: { value: 2 },
      schermo: { value: new THREE.Vector2(1, 1) }
    }
  ]),
  vertexShader: /* glsl */ `
    uniform float spessore;
    uniform vec2 schermo;
    #include <fog_pars_vertex>
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      vec4 mv = viewMatrix * m * vec4(position, 1.0);
      vec4 clip = projectionMatrix * mv;
      vec3 n = mat3(viewMatrix) * (mat3(m) * normal);
      vec2 d = (projectionMatrix * vec4(n, 0.0)).xy;
      float l = length(d);
      d = l > 1e-5 ? d / l : vec2(0.0);
      float px = spessore * clamp(45.0 / max(clip.w, 0.001), 0.5, 1.0);
      clip.xy += d * px * 2.0 / schermo * clip.w;
      gl_Position = clip;
      #ifdef USE_FOG
        vFogDepth = -mv.z;
      #endif
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 colore;
    #include <fog_pars_fragment>
    void main() {
      gl_FragColor = vec4(colore, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  side: THREE.BackSide,
  fog: true
});
const contorni = [];
// geometria liscia (vertici uniti) per il contorno: con le facce piatte lo scafo si aprirebbe agli spigoli
function geoContorno(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.attributes.position.clone());
  const u = mergeVertices(g, 1e-3);
  u.computeVertexNormals();
  return u;
}
function aggiungiContorno(mesh) {
  const geo = geoContorno(mesh.geometry);
  let c;
  if (mesh.isInstancedMesh) {
    c = new THREE.InstancedMesh(geo, contorno, mesh.instanceMatrix.count);
    c.instanceMatrix = mesh.instanceMatrix;
    c.count = mesh.count;
    c.frustumCulled = false;
    mesh.userData.contorno = c;
  } else c = new THREE.Mesh(geo, contorno);
  c.userData.di = mesh;
  contorni.push(c);
  return c;
}
// geometria a facce piatte (low-poly)
function piatta(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}
// pezzo per l'unione: posizione, normali piatte e colore nei vertici
function pezzo(geo, colore, { pos = [0, 0, 0], rot = [0, 0, 0], scala = [1, 1, 1] } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...scala)
    )
  );
  g.computeVertexNormals();
  const c = new THREE.Color(colore);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const scatola = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// ---------------------------------------------------------------- terreno e strada
const R = strada.riquadro;
const MX = (R.x0 + R.x1) / 2,
  MZ = (R.z0 + R.z1) / 2;
const LATO = 1500,
  CELLE = 60;
const terrenoGeo = piatta(
  new THREE.PlaneGeometry(LATO, LATO, CELLE, CELLE).rotateX(-Math.PI / 2).translate(MX, 0, MZ)
);
{
  const pos = terrenoGeo.attributes.position;
  const cache = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      k = x.toFixed(1) + ',' + z.toFixed(1);
    if (!cache.has(k)) cache.set(k, quota(x, z) - 0.05);
    pos.setY(i, cache.get(k));
  }
  terrenoGeo.computeVertexNormals();
  terrenoGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
}
const terreno = conToon(new THREE.Mesh(terrenoGeo, toon({ vertexColors: true })));
scena.add(terreno);

// nastro della strada: bordo, sterrato coi due solchi e la gobba in mezzo, bordo
const LATI = [-(W / 2 + BORDO), -W / 2, -1.7, -1.1, -0.45, 0.45, 1.1, 1.7, W / 2, W / 2 + BORDO];
const TIPI = [
  'prato',
  'sterrato',
  'sterrato',
  'solco',
  'gobba',
  'gobba',
  'solco',
  'sterrato',
  'sterrato',
  'prato'
];
const stradaGeo = new THREE.BufferGeometry();
{
  const cols = LATI.length;
  const pos = new Float32Array(NS * cols * 3);
  const indici = [];
  for (let i = 0; i < NS; i++) {
    const p = SP[i];
    for (let c = 0; c < cols; c++) {
      const l = LATI[c];
      pos.set([p.x + p.sx * l, c === 0 || c === cols - 1 ? -0.02 : 0.02, p.z + p.sz * l], (i * cols + c) * 3);
    }
  }
  for (let i = 0; i < NS - 1; i++)
    for (let c = 0; c < cols - 1; c++) {
      const a = i * cols + c,
        b = a + 1,
        d = a + cols,
        e = d + 1;
      indici.push(a, d, b, b, d, e);
    }
  stradaGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  stradaGeo.setIndex(indici);
  stradaGeo.computeVertexNormals();
  stradaGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NS * cols * 3), 3));
}
const stradaMesh = conToon(new THREE.Mesh(stradaGeo, toon({ vertexColors: true })));
scena.add(stradaMesh);

// ---------------------------------------------------------------- bosco: alberi, sassi, staccionate, fieno
const MAX_ALBERI = 5000;
const pini = [],
  tondi = [];
{
  seme = 777;
  let prove = 0;
  while (pini.length + tondi.length < MAX_ALBERI && prove++ < 200000) {
    const x = R.x0 - 230 + caso() * (R.x1 - R.x0 + 460),
      z = R.z0 - 230 + caso() * (R.z1 - R.z0 + 460);
    const d = distStrada(x, z);
    if (d < MURO + 0.9) continue;
    if (d > 60 && caso() > 0.5) continue; // più fitto vicino alla strada
    if (d === Infinity && caso() > 0.35) continue;
    const albero = { x, z, y: quota(x, z, d), s: 0.75 + caso() * 0.75, r: caso() * Math.PI * 2, t: caso() };
    (caso() < 0.27 ? tondi : pini).push(albero);
  }
}
// pino: tre coni a sei lati; latifoglia: palla sfaccettata; tronco a cinque lati
const pinoGeo = piatta(
  mergeGeometries([
    new THREE.ConeGeometry(1.7, 2.6, 6).translate(0, 2.3, 0),
    new THREE.ConeGeometry(1.3, 2.2, 6).translate(0, 3.6, 0),
    new THREE.ConeGeometry(0.85, 1.8, 6).translate(0, 4.8, 0)
  ])
);
const tondoGeo = piatta(new THREE.IcosahedronGeometry(1.7, 0).scale(1, 1.15, 1).translate(0, 3.2, 0));
const troncoGeo = piatta(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 5).translate(0, 0.9, 0));
const pinoMesh = conToon(new THREE.InstancedMesh(pinoGeo, toon({ color: 0xffffff }), pini.length));
const tondoMesh = conToon(new THREE.InstancedMesh(tondoGeo, toon({ color: 0xffffff }), tondi.length));
const troncoMesh = conToon(new THREE.InstancedMesh(troncoGeo, toon({ color: 0x6b4a2e }), MAX_ALBERI));
// ombre tonde sotto gli alberi (un disegno solo)
const ombraTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.5)');
  gr.addColorStop(0.6, 'rgba(0,0,0,0.3)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const ombraMat = new THREE.MeshBasicMaterial({ map: ombraTex, transparent: true, depthWrite: false });
const ombreAlberi = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
  ombraMat,
  MAX_ALBERI
);
ombreAlberi.renderOrder = 1;
for (const m of [pinoMesh, tondoMesh, troncoMesh, ombreAlberi]) scena.add(m);
scena.add(aggiungiContorno(pinoMesh), aggiungiContorno(tondoMesh));

const mat4 = new THREE.Matrix4(),
  quat = new THREE.Quaternion(),
  v3 = new THREE.Vector3(),
  sc3 = new THREE.Vector3(),
  asseY = new THREE.Vector3(0, 1, 0);
function disponiAlberi(n) {
  const np = Math.min(pini.length, Math.round(n * 0.73)),
    nt = Math.min(tondi.length, n - np);
  let k = 0;
  const metti = (lista, mesh, quanti) => {
    for (let i = 0; i < quanti; i++) {
      const a = lista[i];
      quat.setFromAxisAngle(asseY, a.r);
      mesh.setMatrixAt(
        i,
        mat4.compose(v3.set(a.x, a.y, a.z), quat, sc3.set(a.s, a.s * (0.9 + a.t * 0.3), a.s))
      );
      troncoMesh.setMatrixAt(k, mat4);
      ombreAlberi.setMatrixAt(k, mat4.compose(v3.set(a.x, a.y + 0.04, a.z), quat, sc3.set(a.s, 1, a.s)));
      k++;
    }
    mesh.count = quanti;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.userData.contorno) mesh.userData.contorno.count = quanti;
    mesh.computeBoundingSphere();
  };
  metti(pini, pinoMesh, np);
  metti(tondi, tondoMesh, nt);
  troncoMesh.count = ombreAlberi.count = k;
  troncoMesh.instanceMatrix.needsUpdate = ombreAlberi.instanceMatrix.needsUpdate = true;
  troncoMesh.computeBoundingSphere();
  ombreAlberi.computeBoundingSphere();
}

// sassi tra la strada e il bosco
const MAX_SASSI = 400;
const sassoMesh = conToon(
  new THREE.InstancedMesh(
    piatta(new THREE.DodecahedronGeometry(0.7, 0)),
    toon({ color: 0x9a948a }),
    MAX_SASSI
  )
);
{
  seme = 4242;
  let i = 0;
  while (i < MAX_SASSI) {
    const p = SP[Math.floor(caso() * NS)];
    const lato = (caso() < 0.5 ? -1 : 1) * (W / 2 + BORDO + 0.4 + caso() * 9);
    const x = p.x + p.sx * lato,
      z = p.z + p.sz * lato;
    if (distStrada(x, z) < W / 2 + BORDO + 0.3) continue;
    const s = 0.4 + caso() * 1.1;
    quat.setFromEuler(new THREE.Euler(caso() * 3, caso() * 3, caso() * 3));
    sassoMesh.setMatrixAt(
      i++,
      mat4.compose(v3.set(x, quota(x, z) + 0.1 * s, z), quat, sc3.set(s * 1.3, s * 0.7, s))
    );
  }
}
scena.add(sassoMesh, aggiungiContorno(sassoMesh));

// staccionata di legno all'esterno delle curve strette: un pezzo (palo + due traverse) ogni 4 m
const pezzoStaccionata = mergeGeometries([
  pezzo(scatola(0.16, 1.15, 0.16), '#6e4b2c', { pos: [0, 0.57, 0] }),
  pezzo(scatola(0.07, 0.13, 4.0), '#a8743f', { pos: [0, 0.95, 2.0] }),
  pezzo(scatola(0.07, 0.13, 4.0), '#9a6a39', { pos: [0, 0.55, 2.0] })
]);
const posti = [];
for (let i = 0; i < NS - 2; i += 2) {
  const p = SP[i];
  if (Math.abs(p.curva) < 1 / 75 || p.s < S_VIA - 20 || p.s > S_ARRIVO + 30) continue;
  const lato = -Math.sign(p.curva) * (MURO - 0.15);
  const q = SP[i + 2];
  posti.push({
    x: p.x + p.sx * lato,
    z: p.z + p.sz * lato,
    x2: q.x + q.sx * lato,
    z2: q.z + q.sz * lato,
    lato,
    curva: p.curva,
    i
  });
}
const staccionata = conToon(
  new THREE.InstancedMesh(pezzoStaccionata, toon({ color: 0xffffff, vertexColors: true }), posti.length)
);
posti.forEach((f, i) => {
  const lung = Math.hypot(f.x2 - f.x, f.z2 - f.z);
  quat.setFromAxisAngle(asseY, Math.atan2(f.x2 - f.x, f.z2 - f.z));
  staccionata.setMatrixAt(i, mat4.compose(v3.set(f.x, 0, f.z), quat, sc3.set(1, 1, lung / 4)));
});
// balle di fieno nei tornanti, dietro la staccionata
const balle = [];
for (let i = 0; i < posti.length; i += 3) if (Math.abs(posti[i].curva) > 1 / 30) balle.push(posti[i]);
const fienoMesh = conToon(
  new THREE.InstancedMesh(
    piatta(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 8).rotateZ(Math.PI / 2).translate(0, 0.6, 0)),
    toon({ color: 0xd9b24a }),
    Math.max(1, balle.length)
  )
);
balle.forEach((f, i) => {
  // un metro e mezzo più in fuori della staccionata, di traverso alla strada
  const p = SP[f.i];
  const fuori = Math.sign(f.lato) * (Math.abs(f.lato) + 1.5);
  quat.setFromAxisAngle(asseY, Math.atan2(p.tx, p.tz));
  fienoMesh.setMatrixAt(
    i,
    mat4.compose(v3.set(p.x + p.sx * fuori, 0, p.z + p.sz * fuori), quat, sc3.set(1, 1, 1))
  );
});
fienoMesh.count = balle.length;
scena.add(staccionata, aggiungiContorno(staccionata), fienoMesh, aggiungiContorno(fienoMesh));

// montagne lontane (senza nebbia, color cielo un po' più scuro)
const montagneGeo = (() => {
  const pz = [];
  seme = 99;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + caso() * 0.2,
      d = 820 + caso() * 160;
    const h = 90 + caso() * 140,
      r = 140 + caso() * 120;
    pz.push(
      new THREE.ConeGeometry(r, h, 5 + Math.floor(caso() * 3)).translate(
        MX + Math.cos(a) * d,
        h / 2 - 10,
        MZ + Math.sin(a) * d
      )
    );
  }
  return piatta(mergeGeometries(pz.map(g => g.toNonIndexed())));
})();
const montagneMat = toon({ color: 0x7d97a8, fog: false });
const montagne = conToon(new THREE.Mesh(montagneGeo, montagneMat));
scena.add(montagne);

// ---------------------------------------------------------------- portali del via e dell'arrivo, linee a scacchi
function tela(w, h, disegna) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const scacchi = tela(64, 16, (g, w, h) => {
  for (let i = 0; i < 16; i++)
    for (let k = 0; k < 4; k++) {
      g.fillStyle = (i + k) % 2 ? '#111' : '#f5f2ea';
      g.fillRect(i * 4, k * 4, 4, 4);
    }
});
scacchi.magFilter = THREE.NearestFilter;
function portale(s, scritta, sotto) {
  const p = SP[idx(s)];
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(p.tx, p.tz);
  const largo = W + 2.6;
  const telaio = new THREE.Mesh(
    mergeGeometries([
      pezzo(scatola(0.35, 4.6, 0.35), '#1a1b20', { pos: [largo / 2, 2.3, 0] }),
      pezzo(scatola(0.35, 4.6, 0.35), '#1a1b20', { pos: [-largo / 2, 2.3, 0] }),
      pezzo(scatola(largo + 0.35, 0.18, 0.4), '#e8c35a', { pos: [0, 4.55, 0] }),
      pezzo(scatola(largo + 0.35, 0.18, 0.4), '#e8c35a', { pos: [0, 3.35, 0] })
    ]),
    toon({ vertexColors: true })
  );
  conToon(telaio);
  const testo = tela(1024, 128, (c, w, h) => {
    c.fillStyle = '#c8102e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8c35a';
    c.fillRect(0, 0, w, 10);
    c.fillRect(0, h - 10, w, 10);
    c.fillStyle = '#fff6e2';
    c.font = '900 62px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(scritta, w / 2, h / 2 - 8);
    c.font = '700 24px system-ui, sans-serif';
    c.fillStyle = '#e8c35a';
    c.fillText(sotto, w / 2, h - 26);
  });
  const fascia = conToon(new THREE.Mesh(new THREE.BoxGeometry(largo, 1.0, 0.12), toon({ map: testo })));
  fascia.position.y = 3.95;
  const linea = new THREE.Mesh(
    new THREE.PlaneGeometry(W, 1.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: scacchi, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  linea.position.y = 0.04;
  g.add(telaio, fascia, linea, aggiungiContorno(telaio), aggiungiContorno(fascia));
  // i contorni seguono il gruppo: messi nel gruppo, con la stessa posizione dei pezzi
  g.children.at(-1).position.copy(fascia.position);
  scena.add(g);
}
portale(S_VIA, 'BINOTTO RALLY', 'PROVA SPECIALE 1 · BOSCO DEI PINI · VIA');
portale(S_ARRIVO, 'ARRIVO', 'BINOTTO RALLY · PROVA SPECIALE 1');

// ---------------------------------------------------------------- l'auto da rally anni '70 (nostra)
const LIVREE = {
  rosso: { scocca: '#c8102e', striscia: '#e8c35a', tetto: '#c8102e', cerchi: '#e9e6df' },
  bianco: { scocca: '#f1eee6', striscia: '#c8102e', tetto: '#e8c35a', cerchi: '#d9b24a' },
  nero: { scocca: '#1d1f24', striscia: '#e8c35a', tetto: '#1d1f24', cerchi: '#e8c35a' },
  azzurro: { scocca: '#2f6fb5', striscia: '#e8c35a', tetto: '#f1eee6', cerchi: '#e9e6df' }
};
// adesivi di gara (numero nel tondo bianco e fascia BINOTTO del parabrezza), uno per numero
const matAdesivi = {};
function adesiviDi(numero) {
  if (!matAdesivi[numero])
    matAdesivi[numero] = toon({
      map: decalTex(numero),
      alphaTest: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
  return matAdesivi[numero];
}
const decalTex = NUMERO =>
  tela(512, 256, (g, w) => {
    g.clearRect(0, 0, w, 256);
    g.fillStyle = '#fbfaf5';
    g.beginPath();
    g.arc(128, 128, 112, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = '#111';
    g.stroke();
    g.fillStyle = '#111';
    g.font = '900 136px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(NUMERO, 128, 136);
    // fascia del parabrezza
    g.fillStyle = '#15161a';
    g.fillRect(256, 0, 256, 64);
    g.fillStyle = '#e8c35a';
    g.font = '900 44px system-ui, sans-serif';
    g.fillText('BINOTTO', 384, 34);
  });
function regione(geo, u0, v0, u1, v1) {
  const uv = geo.attributes.uv;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  return geo;
}
function sagoma(punti, larghezza, smusso = 0.05) {
  const s = new THREE.Shape();
  punti.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: larghezza - 2 * smusso,
    bevelEnabled: true,
    bevelThickness: smusso,
    bevelSize: smusso,
    bevelSegments: 1,
    curveSegments: 2
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate((larghezza - 2 * smusso) / 2, 0, 0);
  return geo;
}
const ruotaGeo = (() => {
  const g = mergeGeometries([
    pezzo(new THREE.CylinderGeometry(GT.raggio, GT.raggio, 0.22, 12).rotateZ(Math.PI / 2), '#1b1a1a'),
    ...[1, -1].map(l =>
      pezzo(new THREE.CircleGeometry(0.19, 10).rotateY((l * Math.PI) / 2), '#ffffff', {
        pos: [l * 0.113, 0, 0]
      })
    ),
    ...[1, -1].map(l =>
      pezzo(new THREE.CircleGeometry(0.06, 6).rotateY((l * Math.PI) / 2), '#222222', {
        pos: [l * 0.116, 0, 0]
      })
    )
  ]);
  return g;
})();

// materiali dell'auto, fatti una volta sola (i colori stanno nei vertici)
const matCorpoMio = toon({ vertexColors: true });
// l'auto fantasma ha i suoi materiali: da vicino diventa trasparente (come in Binotto GT) senza toccare la mia
const matFantasma = toon({ vertexColors: true });

function creaAuto(livrea, numero = '21', fantasma = false) {
  const matCorpo = fantasma ? matFantasma : matCorpoMio;
  const L = LIVREE[livrea] || LIVREE.rosso;
  const gruppo = new THREE.Group();
  const corpo = new THREE.Group();
  gruppo.add(corpo);
  const nero = '#17181c',
    cromo = '#c9ccd2',
    vetro = '#22313f';
  const parti = [
    // scocca bassa e squadrata: muso dritto, cofano lungo, coda corta
    pezzo(
      sagoma(
        [
          [1.95, 0.3],
          [1.99, 0.5],
          [1.92, 0.7],
          [0.55, 0.8],
          [-1.65, 0.84],
          [-1.95, 0.8],
          [-1.99, 0.5],
          [-1.95, 0.3]
        ],
        1.62
      ),
      L.scocca
    ),
    // abitacolo coi vetri
    pezzo(
      sagoma(
        [
          [0.55, 0.78],
          [0.05, 1.2],
          [-1.0, 1.22],
          [-1.68, 0.84]
        ],
        1.4,
        0.04
      ),
      vetro
    ),
    pezzo(scatola(1.3, 0.05, 1.04), L.tetto, { pos: [0, 1.235, -0.47] }),
    // montanti
    ...[-0.69, 0.69].map(x =>
      pezzo(scatola(0.06, 0.62, 0.07), L.scocca, { pos: [x, 1.0, 0.3], rot: [-0.87, 0, 0] })
    ),
    ...[-0.71, 0.71].map(x => pezzo(scatola(0.05, 0.4, 0.12), L.scocca, { pos: [x, 1.02, -0.45] })),
    ...[-0.69, 0.69].map(x =>
      pezzo(scatola(0.06, 0.48, 0.1), L.scocca, { pos: [x, 1.02, -1.35], rot: [0.75, 0, 0] })
    ),
    // parafanghi allargati neri e paraspruzzi
    ...[1.1, -1.2].flatMap(z =>
      [-0.84, 0.84].map(x => pezzo(scatola(0.12, 0.2, 0.95), nero, { pos: [x, 0.62, z] }))
    ),
    ...[1.1 - 0.42, -1.2 - 0.45].flatMap(z =>
      [-0.66, 0.66].map(x => pezzo(scatola(0.28, 0.3, 0.03), nero, { pos: [x, 0.3, z] }))
    ),
    // paraurti cromati, griglia, fanali dietro
    pezzo(scatola(1.66, 0.12, 0.14), cromo, { pos: [0, 0.4, 2.0] }),
    pezzo(scatola(1.66, 0.12, 0.14), cromo, { pos: [0, 0.4, -2.0] }),
    pezzo(scatola(1.0, 0.16, 0.03), nero, { pos: [0, 0.57, 1.97] }),
    ...[-0.6, 0.6].map(x => pezzo(scatola(0.32, 0.12, 0.03), '#d8261c', { pos: [x, 0.66, -1.98] })),
    // barra coi quattro fari da rally
    pezzo(scatola(1.34, 0.06, 0.06), nero, { pos: [0, 0.62, 2.07] }),
    ...[-0.48, -0.16, 0.16, 0.48].flatMap(x => [
      pezzo(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10).rotateX(Math.PI / 2), nero, {
        pos: [x, 0.66, 2.1]
      }),
      pezzo(new THREE.CircleGeometry(0.09, 10), '#fff1a8', { pos: [x, 0.66, 2.152] })
    ]),
    // strisce: doppia sul cofano, una lungo i fianchi
    ...[-0.15, 0.15].map(x =>
      pezzo(scatola(0.17, 0.02, 1.36), L.striscia, { pos: [x, 0.768, 1.23], rot: [0.074, 0, 0] })
    ),
    ...[-0.822, 0.822].map(x => pezzo(scatola(0.02, 0.07, 3.7), L.striscia, { pos: [x, 0.36, 0] })),
    ...[-0.822, 0.822].map(x => pezzo(scatola(0.02, 0.035, 3.7), L.striscia, { pos: [x, 0.74, 0] })),
    // presa d'aria sul tetto, specchietti, scarico, spoiler dietro
    pezzo(scatola(0.5, 0.06, 0.3), nero, { pos: [0, 1.28, -0.05] }),
    ...[-0.86, 0.86].map(x => pezzo(scatola(0.1, 0.08, 0.12), nero, { pos: [x, 0.93, 0.5] })),
    pezzo(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 6).rotateX(Math.PI / 2), '#555', {
      pos: [-0.5, 0.25, -2.04]
    }),
    pezzo(scatola(1.5, 0.05, 0.2), nero, { pos: [0, 0.86, -1.88], rot: [-0.25, 0, 0] })
  ];
  const corpoGeo = mergeGeometries(parti);
  const scocca = conToon(new THREE.Mesh(corpoGeo, matCorpo));
  corpo.add(scocca);
  const bordo = aggiungiContorno(scocca);
  corpo.add(bordo);
  // numeri di gara (porte e tetto) e fascia BINOTTO sul parabrezza
  const tondo = () => regione(new THREE.PlaneGeometry(0.42, 0.42), 0, 0, 0.5, 1);
  const adesivi = mergeGeometries([
    tondo()
      .rotateY(Math.PI / 2)
      .translate(0.826, 0.57, -0.2),
    tondo()
      .rotateY(-Math.PI / 2)
      .translate(-0.826, 0.57, -0.2),
    regione(new THREE.PlaneGeometry(0.62, 0.62), 0, 0, 0.5, 1)
      .rotateZ(Math.PI)
      .rotateX(-Math.PI / 2)
      .translate(0, 1.266, -0.6),
    regione(new THREE.PlaneGeometry(1.2, 0.15), 0.5, 0.75, 1, 1).rotateX(-0.87).translate(0, 1.16, 0.19)
  ]);
  const adesiviMesh = conToon(new THREE.Mesh(adesivi, adesiviDi(numero)));
  corpo.add(adesiviMesh);
  const ruote = [];
  const matRuote = matCorpo;
  const cerchio = new THREE.Color(L.cerchi);
  const geoR = ruotaGeo.clone();
  {
    // cerchi del colore della livrea (i vertici bianchi della geometria)
    const c = geoR.attributes.color;
    for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.9) c.setXYZ(i, cerchio.r, cerchio.g, cerchio.b);
  }
  for (let i = 0; i < 4; i++) {
    const perno = new THREE.Group();
    const davanti = i < 2,
      sinistra = i % 2 === 0;
    perno.position.set(((sinistra ? 1 : -1) * GT.carreggiata) / 2, GT.raggio, davanti ? GT.a : -GT.b);
    const ruota = conToon(new THREE.Mesh(geoR, matRuote));
    perno.add(ruota);
    gruppo.add(perno);
    ruote.push({ perno, ruota });
  }
  const ombraAuto = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8).rotateX(-Math.PI / 2), ombraMat);
  ombraAuto.position.y = 0.05;
  ombraAuto.renderOrder = 1;
  gruppo.add(ombraAuto);
  return {
    gruppo,
    // solo per il fantasma: trasparenza da vicino (alfa 1 = piena), contorno spento quando è trasparente
    trasparenza(alfa) {
      const t = alfa < 1;
      for (const m of [matCorpo, adesiviMesh.userData.toon]) {
        for (const x of [m, m.userData.lambert]) {
          if (x.transparent !== t) ((x.transparent = t), (x.needsUpdate = true));
          x.opacity = alfa;
        }
      }
      bordo.visible = !t && Number(cfg.contorno) > 0;
    },
    aggiorna(a) {
      gruppo.position.set(a.x, 0, a.z);
      gruppo.rotation.y = a.h;
      // scocca che si piega più del vero (cartone): il peso che si sposta si vede bene
      corpo.rotation.set(a.pitch * 2.2, 0, a.roll * 2.2, 'YXZ');
      const comp = compressioni(a);
      corpo.position.y = 0.04 - ((comp[0] + comp[1] + comp[2] + comp[3]) / 4) * 0.6;
      ruote.forEach((r, i) => {
        r.perno.rotation.y = i < 2 ? a.sterzo : 0;
        r.ruota.rotation.x = a.ruote[i].angolo;
      });
    },
    togli() {
      gruppo.removeFromParent();
      contorni.splice(contorni.indexOf(bordo), 1);
      for (const m of [scocca, adesiviMesh, ...ruote.map(r => r.ruota)])
        meshToon.splice(meshToon.indexOf(m), 1);
      for (const g of [corpoGeo, adesivi, geoR, bordo.geometry, ombraAuto.geometry]) g.dispose();
    }
  };
}

// ---------------------------------------------------------------- polvere (sbuffi) e segni delle gomme
const MAX_POLVERE = 220;
// sbuffi tondi e leggeri (un po' trasparenti): nuvolette da cartone, non sassi
const matPolvere = toon({ color: 0xd9c49a, transparent: true, opacity: 0.6, depthWrite: false });
const polvereMesh = conToon(
  new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), matPolvere, MAX_POLVERE)
);
polvereMesh.frustumCulled = false;
polvereMesh.renderOrder = 2;
scena.add(polvereMesh);
const sbuffi = Array.from({ length: MAX_POLVERE }, () => ({
  vivo: false,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  eta: 0,
  vita: 1,
  mis: 1,
  r: 0
}));
let prossimoSbuffo = 0;
const zero = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < MAX_POLVERE; i++) polvereMesh.setMatrixAt(i, zero);
function sbuffo(x, z, vx, vz, mis) {
  const b = sbuffi[prossimoSbuffo];
  prossimoSbuffo = (prossimoSbuffo + 1) % MAX_POLVERE;
  Object.assign(b, {
    vivo: true,
    x: x + (caso() - 0.5) * 0.4,
    y: 0.25,
    z: z + (caso() - 0.5) * 0.4,
    vx: vx + (caso() - 0.5) * 1.6,
    vy: 0.7 + caso() * 0.9,
    vz: vz + (caso() - 0.5) * 1.6,
    eta: 0,
    vita: 0.9 + caso() * 0.9,
    mis,
    r: caso() * 6
  });
}
function aggiornaPolvere(dt) {
  for (let i = 0; i < MAX_POLVERE; i++) {
    const b = sbuffi[i];
    if (!b.vivo) continue;
    b.eta += dt;
    if (b.eta >= b.vita) {
      b.vivo = false;
      polvereMesh.setMatrixAt(i, zero);
      continue;
    }
    const smorza = Math.exp(-dt * 2.2);
    b.vx *= smorza;
    b.vz *= smorza;
    b.vy *= Math.exp(-dt * 1.2);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const t = b.eta / b.vita;
    // vicino alla telecamera lo sbuffo si rimpicciolisce: non copre la vista
    const daCamera = Math.hypot(b.x - camera.position.x, b.y - camera.position.y, b.z - camera.position.z);
    const s =
      b.mis *
      (0.35 + 0.9 * Math.sqrt(t)) *
      (t > 0.65 ? (1 - t) / 0.35 : 1) *
      Math.min(1, Math.max(0, (daCamera - 1.5) / 4));
    quat.setFromAxisAngle(asseY, b.r + t);
    polvereMesh.setMatrixAt(i, mat4.compose(v3.set(b.x, b.y, b.z), quat, sc3.set(s, s * 0.8, s)));
  }
  polvereMesh.instanceMatrix.needsUpdate = true;
}

const MAX_SEGNI = 3000;
const segniPos = new Float32Array(MAX_SEGNI * 4 * 3);
const segniCol = new Float32Array(MAX_SEGNI * 4 * 4);
const segniGeo = new THREE.BufferGeometry();
segniGeo.setAttribute('position', new THREE.BufferAttribute(segniPos, 3).setUsage(THREE.DynamicDrawUsage));
segniGeo.setAttribute('color', new THREE.BufferAttribute(segniCol, 4).setUsage(THREE.DynamicDrawUsage));
{
  const ind = new Uint32Array(MAX_SEGNI * 6);
  for (let i = 0; i < MAX_SEGNI; i++)
    ind.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3], i * 6);
  segniGeo.setIndex(new THREE.BufferAttribute(ind, 1));
}
const segniMesh = new THREE.Mesh(
  segniGeo,
  new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  })
);
segniMesh.frustumCulled = false;
segniMesh.renderOrder = 1;
scena.add(segniMesh);
let prossimoSegno = 0;
const coloreSegno = new THREE.Color(0x3b2a1c);
function segno(a, b, larg, alfa) {
  const i = prossimoSegno;
  prossimoSegno = (prossimoSegno + 1) % MAX_SEGNI;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1;
  const nx = (-dz / l) * larg,
    nz = (dx / l) * larg;
  segniPos.set(
    [
      a.x + nx,
      0.035,
      a.z + nz,
      a.x - nx,
      0.035,
      a.z - nz,
      b.x + nx,
      0.035,
      b.z + nz,
      b.x - nx,
      0.035,
      b.z - nz
    ],
    i * 12
  );
  for (let k = 0; k < 4; k++)
    segniCol.set(
      [coloreSegno.r, coloreSegno.g, coloreSegno.b, k < 2 ? (a.alfa ?? alfa) : alfa],
      i * 16 + k * 4
    );
  const p = segniGeo.attributes.position,
    c = segniGeo.attributes.color;
  p.addUpdateRange(i * 12, 12);
  c.addUpdateRange(i * 16, 16);
  p.needsUpdate = c.needsUpdate = true;
}
function cancellaSegni() {
  segniPos.fill(0);
  segniCol.fill(0);
  segniGeo.attributes.position.needsUpdate = segniGeo.attributes.color.needsUpdate = true;
  for (const t of tracce) t.ultimo = null;
}
const tracce = [0, 1, 2, 3].map(() => ({ ultimo: null, emissione: 0 }));

// ---------------------------------------------------------------- colori, stile, risoluzione
const col = c => new THREE.Color(c);
function applicaColori() {
  const sterrato = col(cfg.cSterrato),
    prato = col(cfg.cPrato),
    alberi = col(cfg.cAlberi),
    cielo = col(cfg.cCielo);
  scena.background = cielo;
  scena.fog.color.copy(cielo);
  montagneMat.color.copy(cielo).lerp(col('#4f6a72'), 0.45);
  ambiente.color.copy(cielo).lerp(col('#ffffff'), 0.6);
  ambiente.groundColor.copy(prato).multiplyScalar(0.7);
  // terreno: prato a chiazze (piatte, per triangolo)
  seme = 31;
  const tc = terrenoGeo.attributes.color;
  const tmp = new THREE.Color();
  for (let i = 0; i < tc.count; i += 3) {
    tmp.copy(prato).offsetHSL((caso() - 0.5) * 0.02, 0, (caso() - 0.5) * 0.05);
    for (let k = 0; k < 3; k++) tc.setXYZ(i + k, tmp.r, tmp.g, tmp.b);
  }
  tc.needsUpdate = true;
  // strada: sterrato, solchi più scuri, gobba più chiara, bordi verso il prato
  const sc = stradaGeo.attributes.color;
  seme = 57;
  const solco = sterrato.clone().multiplyScalar(0.84),
    gobba = sterrato.clone().lerp(col('#ffffff'), 0.12),
    bordoPrato = prato.clone().lerp(sterrato, 0.25);
  for (let i = 0; i < NS; i++) {
    const v = 1 + (caso() - 0.5) * 0.07;
    TIPI.forEach((t, c) => {
      const b = t === 'prato' ? bordoPrato : t === 'solco' ? solco : t === 'gobba' ? gobba : sterrato;
      sc.setXYZ(i * LATI.length + c, b.r * v, b.g * v, b.b * v);
    });
  }
  sc.needsUpdate = true;
  // alberi: il colore scelto con un po' di varietà (le latifoglie un po' più chiare e calde)
  seme = 88;
  for (let i = 0; i < pini.length; i++) {
    tmp.copy(alberi).offsetHSL((caso() - 0.5) * 0.04, (caso() - 0.5) * 0.1, (caso() - 0.5) * 0.08);
    pinoMesh.setColorAt(i, tmp);
  }
  for (let i = 0; i < tondi.length; i++) {
    tmp.copy(alberi).offsetHSL(0.03 + (caso() - 0.5) * 0.08, 0.05, 0.06 + (caso() - 0.5) * 0.1);
    if (cfg.tavolozza === 'autunno' && caso() < 0.5) tmp.set(caso() < 0.5 ? '#c4552c' : '#e0a83a');
    tondoMesh.setColorAt(i, tmp);
  }
  pinoMesh.instanceColor.needsUpdate = tondoMesh.instanceColor.needsUpdate = true;
  // polvere e segni del colore dello sterrato
  matPolvere.color.copy(sterrato).lerp(col('#ffffff'), 0.35);
  coloreSegno.copy(sterrato).multiplyScalar(0.45);
  if (cfg.tavolozza === 'inverno') matPolvere.color.set('#f4f6f8');
}
function applicaStile() {
  contorno.uniforms.colore.value.set(cfg.coloreContorno);
  contorno.uniforms.spessore.value = Number(cfg.contorno) * renderer.getPixelRatio();
  for (const c of contorni) c.visible = Number(cfg.contorno) > 0;
  impostaGradini(cfg.gradini);
  sole.intensity = 2.4 * Number(cfg.sole);
  ambiente.intensity = 1.3 * (0.6 + 0.4 * Number(cfg.sole));
  scena.fog.far = Number(cfg.nebbia);
  scena.fog.near = Math.min(60, Number(cfg.nebbia) * 0.2);
  for (const m of [staccionata, fienoMesh]) {
    m.visible = cfg.staccionate === '1';
    if (m.userData.contorno) m.userData.contorno.visible = m.visible && Number(cfg.contorno) > 0;
  }
  sassoMesh.count = sassoMesh.userData.contorno.count = Number(cfg.sassi);
  disponiAlberi(Number(cfg.alberi));
}
function ridimensiona() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Number(cfg.risoluzione)));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  contorno.uniforms.schermo.value.copy(v);
  contorno.uniforms.spessore.value = Number(cfg.contorno) * renderer.getPixelRatio();
}
addEventListener('resize', ridimensiona);

// ---------------------------------------------------------------- guida
const fondoRally = (x, z, vicino) => {
  const l = localizza(strada, x, z, vicino);
  const d = Math.abs(l.lat);
  const presa = Number(cfg.presa);
  if (d <= W / 2) return { tipo: 'sterrato', presa, rotola: 0.022, i: l.i };
  if (d <= W / 2 + BORDO) return { tipo: 'bordo', presa: presa * 0.88, rotola: 0.05, i: l.i };
  return { tipo: 'erba', presa: Math.min(presa, 0.6), rotola: 0.1, i: l.i };
};
let auto = null,
  disegno = null;
const tasti = { sinistra: 0, destra: 0, gas: 0, freno: 0, mano: 0 };
let stato = 'inizio'; // inizio, conto, prova, arrivo
let contoFino = 0,
  tempo = 0,
  intermedio = null,
  vista = 0;
const MIGLIORE = 'binotto-rally-migliore';
let migliore = JSON.parse(localStorage.getItem(MIGLIORE) || 'null');

function mettiAlVia() {
  const p = SP[idx(S_VIA - 6)];
  auto = nuovaAuto(p.x, p.z, Math.atan2(p.tx, p.tz));
  auto.indice = idx(S_VIA - 6);
  if (disegno) disegno.togli();
  disegno = creaAuto(cfg.livrea);
  scena.add(disegno.gruppo);
  disegno.aggiorna(auto);
  tempo = 0;
  intermedio = null;
  cancellaSegni();
  mettiAmico();
  segnaTempi();
}
function rimettiInStrada() {
  if (!auto) return;
  const l = localizza(strada, auto.x, auto.z, auto.indice);
  const p = SP[l.i];
  Object.assign(auto, {
    x: p.x,
    z: p.z,
    h: Math.atan2(p.tx, p.tz),
    u: 0,
    v: 0,
    r: 0,
    pitch: 0,
    pitchV: 0,
    roll: 0,
    rollV: 0
  });
  auto.indice = l.i;
  for (const t of tracce) t.ultimo = null;
}
// suoni di Binotto GT (rispettano il suono spento dell'app) e interruttore nei cursori
const suoni = creaSuoni();
let contoSentito = null;
function comincia() {
  suoni.avvia(); // dopo un tocco o un tasto: i browser fanno partire l'audio solo così
  suoni.accendi(cfg.suono === '1'); // nella prova decide il cursore «Suono»
  contoSentito = null;
  document.getElementById('inizio').hidden = true;
  document.getElementById('arrivo').hidden = true;
  mettiAlVia();
  stato = 'conto';
  contoFino = performance.now() + 3000;
}

// pilota automatico (per misurare i fotogrammi): segue il mezzo e frena prima delle curve
function pilota(a) {
  const l = localizza(strada, a.x, a.z, a.indice);
  const vel = Math.hypot(a.u, a.v);
  const q = SP[Math.min(NS - 1, l.i + Math.round((5 + vel * 0.4) / strada.passo))];
  const dx = q.x - a.x,
    dz = q.z - a.z;
  const fx = Math.sin(a.h),
    fz = Math.cos(a.h);
  const ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
  const sterzo = Math.atan((2 * (GT.a + GT.b) * Math.sin(ang)) / Math.hypot(dx, dz)) / GT.sterzoMax;
  const presa = 9.81 * GT.presa * Number(cfg.presa) * 0.6;
  let limite = 60;
  for (let k = 1; k < 90; k++) {
    const p = SP[Math.min(NS - 1, l.i + k)];
    const vc = Math.sqrt(presa / Math.max(1e-4, Math.abs(p.curva)));
    limite = Math.min(limite, Math.sqrt(vc * vc + 2 * 4.5 * k * strada.passo));
  }
  return {
    sterzo: Math.max(-1, Math.min(1, sterzo)),
    gas: vel < limite - 1 ? 1 : vel < limite ? 0.3 : 0,
    freno: vel > limite + 1.5 ? 1 : 0,
    manoFreno: false
  };
}

function comandi() {
  if (stato !== 'prova') return { sterzo: 0, gas: 0, freno: stato === 'arrivo' ? 0.5 : 1, manoFreno: false };
  let c;
  if (conPilota) c = pilota(auto);
  else {
    c = {
      sterzo: tasti.sinistra - tasti.destra,
      gas: tasti.gas,
      freno: tasti.freno,
      manoFreno: !!tasti.mano
    };
    // aiuto al controsterzo: quando il dietro scappa lo sterzo gira da solo verso dove va l'auto
    const vel = Math.hypot(auto.u, auto.v);
    if (vel > 4 && auto.u > 0) {
      const beta = Math.atan2(auto.v, auto.u);
      c.sterzo = Math.max(-1, Math.min(1, c.sterzo + (Number(cfg.controsterzo) * beta) / GT.sterzoMax));
    }
  }
  // il pilota automatico (solo per le misure) guida col controllo di trazione: non sa controsterzare
  c.aiuti = { abs: cfg.abs === '1', trazione: conPilota || cfg.trazione === '1', sterzoDolce: !conPilota };
  return c;
}

const fmt = t => {
  if (t == null) return '–';
  const m = Math.floor(t / 60),
    s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};
const $ = id => document.getElementById(id);
function segnaTempi() {
  $('tempo').textContent = fmt(tempo);
  $('migliore').textContent = migliore ? fmt(migliore.tempo) : '–';
  const el = $('intermedio');
  if (intermedio == null) el.innerHTML = 'INTERMEDIO –';
  else {
    const rif = migliore?.intermedio;
    const d = rif ? intermedio - rif : null;
    el.innerHTML =
      'INTERMEDIO ' +
      fmt(intermedio) +
      (d == null
        ? ''
        : ` <span class="diff ${d <= 0 ? 'meglio' : 'peggio'}">${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</span>`);
  }
}
let avvisoFino = 0;
function avviso(testo, ms = 1800) {
  $('avviso').textContent = testo;
  avvisoFino = performance.now() + ms;
}

function arrivo() {
  stato = 'arrivo';
  const record = !migliore || tempo < migliore.tempo;
  suoni.segnale(record ? 'record' : 'giro');
  const prima = migliore;
  if (record && !conPilota) {
    migliore = { tempo, intermedio };
    localStorage.setItem(MIGLIORE, JSON.stringify(migliore));
  }
  $('arrivo-tempo').textContent = fmt(tempo);
  $('arrivo-nota').textContent = record
    ? prima
      ? 'Nuovo migliore! ' + (prima.tempo - tempo).toFixed(2) + ' s meglio di prima.'
      : 'Primo tempo sulla prova.'
    : 'Migliore: ' + fmt(migliore.tempo) + ' (+' + (tempo - migliore.tempo).toFixed(2) + ' s)';
  segnaTempi();
  setTimeout(() => {
    if (stato === 'arrivo') {
      if (conPilota) comincia();
      else $('arrivo').hidden = false;
    }
  }, 1500);
}

let resto = 0,
  fermo = 0,
  uscite = 0;
// un passo di fisica per un'auto: guida, alberi e staccionate, capi della strada
function passoAuto(a, c) {
  passo(a, c, fondoRally);
  // aiuto alla derapata (gioco, non fisica; 0 = fisica pura). beta = angolo tra muso e strada fatta.
  // - una «molla» gira il muso verso dove va l'auto e la velocità verso il muso: la derapata si raddrizza da sola
  //   quando non la si tiene col gas o col freno a mano (col freno a mano la molla è più debole);
  // - oltre 40° (60° col freno a mano) la rotazione che allargherebbe ancora si spegne: niente testacoda.
  const aiuto = Number(cfg.derapata);
  const vel = Math.hypot(a.u, a.v);
  if (aiuto > 0 && vel > 3 && a.u > 0) {
    let beta = Math.atan2(a.v, a.u);
    const molla = aiuto * (c.manoFreno ? 0.3 : 1);
    a.r += 5 * molla * beta * PASSO;
    beta -= beta * Math.min(1, 1.6 * molla * PASSO);
    const lim = c.manoFreno ? 1.05 : 0.7;
    const fuori = Math.abs(beta) - lim;
    if (fuori > 0) {
      if (beta * a.r < 0) a.r *= Math.exp(-PASSO * (6 + 40 * fuori) * aiuto);
      beta -= Math.sign(beta) * Math.min(fuori, PASSO * (1.5 + 10 * fuori) * aiuto);
    }
    a.u = vel * Math.cos(beta);
    a.v = vel * Math.sin(beta);
  }
  const botta = urtaBarriere(strada, a);
  const l = localizza(strada, a.x, a.z, a.indice);
  const p = l.p;
  const avanti = (a.x - p.x) * p.tx + (a.z - p.z) * p.tz;
  if ((l.i === 0 && avanti < 0) || (l.i === NS - 1 && avanti > 0)) {
    a.x -= p.tx * avanti;
    a.z -= p.tz * avanti;
    a.u *= 0.3;
  }
  return botta;
}
// avversario fantasma (come sarà l'online): Bruno, col pilota automatico
let amico = null;
const etichetta = (() => {
  const t = tela(256, 64, (g, w, h) => {
    g.fillStyle = 'rgba(16,17,20,0.8)';
    g.beginPath();
    g.roundRect(4, 8, w - 8, h - 16, 14);
    g.fill();
    g.fillStyle = '#e8c35a';
    g.font = '800 30px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Bruno · 7', w / 2, h / 2 + 1);
  });
  // come in Binotto GT: grandezza fissa sullo schermo, sopra il tetto; da vicino sfuma e sparisce (guida)
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: t,
      depthWrite: false,
      transparent: true,
      fog: false,
      sizeAttenuation: false
    })
  );
  s.scale.set(0.24, 0.06, 1);
  s.position.y = 2.6;
  s.renderOrder = 3;
  return s;
})();
function mettiAmico() {
  if (amico) amico.disegno.togli();
  const i = idx(S_VIA - 14);
  const p = SP[i];
  const a = nuovaAuto(p.x - p.sx * 2, p.z - p.sz * 2, Math.atan2(p.tx, p.tz));
  a.indice = i;
  const d = creaAuto(cfg.livrea === 'azzurro' ? 'bianco' : 'azzurro', '7', true);
  d.gruppo.add(etichetta);
  scena.add(d.gruppo);
  amico = { auto: a, disegno: d, tracce: [0, 1, 2, 3].map(() => ({ ultimo: null, emissione: 0 })) };
}
function guida(dt) {
  if (!auto) return;
  const ora = performance.now();
  if (stato === 'conto') {
    const manca = Math.ceil((contoFino - ora) / 1000);
    $('conto').textContent = manca > 0 ? manca : 'VIA!';
    // un bip a ogni numero e uno più alto al via
    if (manca !== contoSentito) suoni.segnale(manca > 0 ? 'semaforo' : 'via');
    contoSentito = manca;
    if (manca <= 0) {
      stato = 'prova';
      setTimeout(() => stato === 'prova' && ($('conto').textContent = ''), 700);
    }
  }
  const c = comandi();
  const sPrima = localizza(strada, auto.x, auto.z, auto.indice).s;
  resto = Math.min(resto + dt, 0.1);
  let botta = 0;
  while (resto >= PASSO) {
    resto -= PASSO;
    if (stato === 'conto' || stato === 'inizio') break;
    botta = Math.max(botta, passoAuto(auto, c));
    // l'avversario fantasma: pilota automatico, si attraversa (nessun urto tra auto)
    if (amico) {
      const a = amico.auto;
      const s = localizza(strada, a.x, a.z, a.indice).s;
      const ca = s > S_ARRIVO + 15 ? { sterzo: 0, gas: 0, freno: 0.6 } : pilota(a);
      ca.aiuti = { abs: true, trazione: true };
      passoAuto(a, ca);
    }
  }
  if (stato === 'prova') {
    tempo += dt;
    // pilota automatico fermo da 2 secondi: rimesso in strada
    fermo = Math.hypot(auto.u, auto.v) < 1 ? fermo + dt : 0;
    if (conPilota && fermo > 2) {
      rimettiInStrada();
      fermo = 0;
      uscite++;
    }
    const s = localizza(strada, auto.x, auto.z, auto.indice).s;
    if (intermedio == null && sPrima < S_INTERMEDIO && s >= S_INTERMEDIO) {
      intermedio = tempo;
      suoni.segnale('settore');
      const d = migliore?.intermedio ? tempo - migliore.intermedio : null;
      avviso(
        'Intermedio ' +
          fmt(tempo) +
          (d == null ? '' : ' (' + (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2) + ')')
      );
    }
    if (sPrima < S_ARRIVO && s >= S_ARRIVO) arrivo();
  }
  disegno.aggiorna(auto);
  scie(auto, tracce, dt);
  // suono (quello di Binotto GT per ora): motore coi giri e il gas, rombo del fondo sullo sterrato, gomme quando
  // scivolano (più piano: sulla ghiaia si sente più il fondo che il fischio), colpo contro alberi e staccionate
  if (stato !== 'inizio') {
    const vel = Math.hypot(auto.u, auto.v);
    const scivola = Math.max(...auto.ruote.map(w => w.scivola));
    suoni.aggiorna(auto.giri, c.gas || 0, scivola * 0.6, true, vel, auto.marcia);
    if (botta > 1) suoni.urto(botta);
  }
  if (amico) {
    amico.disegno.aggiorna(amico.auto);
    amico.disegno.gruppo.visible = cfg.fantasma === '1';
    const vicino = Math.hypot(amico.auto.x - auto.x, amico.auto.z - auto.z);
    const chiaro = Math.max(0, Math.min(1, (vicino - 10) / 6));
    etichetta.visible = chiaro > 0;
    etichetta.material.opacity = chiaro;
    // da vicino il fantasma diventa trasparente (si attraversa) e sotto i 3 m sparisce: non copre la strada
    amico.disegno.trasparenza(vicino < 12 ? 0.25 + 0.3 * Math.max(0, (vicino - 3) / 9) : 1);
    if (vicino < 3) amico.disegno.gruppo.visible = false;
    if (cfg.fantasma === '1') scie(amico.auto, amico.tracce, dt);
  }
}
// polvere e segni dalle ruote di un'auto
function scie(a, tracce, dt) {
  const sh = Math.sin(a.h),
    ch = Math.cos(a.h);
  const vel = Math.hypot(a.u, a.v);
  const vxM = sh * a.u + ch * a.v,
    vzM = ch * a.u - sh * a.v;
  const quantaPolvere = Number(cfg.polvere);
  const forzaSegni = Number(cfg.segni);
  a.ruote.forEach((w, i) => {
    const x = a.x + sh * w.dx + ch * w.dy,
      z = a.z + ch * w.dx - sh * w.dy;
    const t = tracce[i];
    const dietro = i >= 2;
    const sulloSterrato = w.fondo !== 'erba';
    if (quantaPolvere > 0 && vel > 3 && sulloSterrato) {
      t.emissione += dt * quantaPolvere * ((dietro ? 0.35 : 0.12) * vel + w.scivola * 14);
      while (t.emissione >= 1) {
        t.emissione -= 1;
        sbuffo(x, z, -vxM * 0.12, -vzM * 0.12, 0.45 + vel * 0.022 + w.scivola * 0.45);
      }
    }
    // segni: forti quando la gomma scivola, leggeri (solchi) quando rotola sullo sterrato
    const alfa =
      forzaSegni * (w.scivola > 0.15 ? 0.25 + 0.45 * w.scivola : dietro && sulloSterrato ? 0.09 : 0);
    const pezzoMin = w.scivola > 0.15 ? 0.35 : 0.9;
    if (alfa > 0.01 && vel > 1) {
      if (!t.ultimo) t.ultimo = { x, z, alfa };
      else if (Math.hypot(x - t.ultimo.x, z - t.ultimo.z) > pezzoMin) {
        segno(t.ultimo, { x, z }, 0.11, alfa);
        t.ultimo = { x, z, alfa };
      }
    } else t.ultimo = null;
  });
}

// camera: dietro (insegue la direzione con un po' di ritardo, così la derapata si vede), cofano, alta
let camYaw = 0;
const camPos = new THREE.Vector3(),
  guarda = new THREE.Vector3();
function aggiornaCamera(dt) {
  if (!auto) return;
  let diff = auto.h - camYaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  camYaw += diff * Math.min(1, dt * 3.2);
  const fx = Math.sin(camYaw),
    fz = Math.cos(camYaw);
  if (vista === 1) {
    camera.position.set(auto.x + Math.sin(auto.h) * 0.4, 1.35, auto.z + Math.cos(auto.h) * 0.4);
    camera.lookAt(auto.x + Math.sin(auto.h) * 20, 0.9, auto.z + Math.cos(auto.h) * 20);
    return;
  }
  const dietro = vista === 2 ? 11 : 6.4,
    alto = vista === 2 ? 6.5 : 2.5;
  const bersaglio = v3.set(auto.x - fx * dietro, alto, auto.z - fz * dietro);
  if (camPos.lengthSq() === 0) camPos.copy(bersaglio);
  camPos.lerp(bersaglio, Math.min(1, dt * 12));
  camera.position.copy(camPos);
  guarda.set(auto.x + fx * 3, 0.9, auto.z + fz * 3);
  camera.lookAt(guarda);
}

// ---------------------------------------------------------------- tasti e tasti a schermo
const mappa = {
  ArrowLeft: 'sinistra',
  KeyA: 'sinistra',
  ArrowRight: 'destra',
  KeyD: 'destra',
  ArrowUp: 'gas',
  KeyW: 'gas',
  ArrowDown: 'freno',
  KeyS: 'freno',
  Space: 'mano'
};
addEventListener('keydown', e => {
  if (e.target.closest?.('#pannello') && e.code !== 'Escape') return;
  if (mappa[e.code]) {
    tasti[mappa[e.code]] = 1;
    e.preventDefault();
  } else if (e.code === 'KeyR') rimettiInStrada();
  else if (e.code === 'KeyC') vista = (vista + 1) % 3;
  else if (e.code === 'KeyH') $('pannello').hidden = !$('pannello').hidden;
  else if (e.code === 'Escape') $('pannello').hidden = true;
  else if (e.code === 'Enter') comincia();
});
addEventListener('keyup', e => {
  if (mappa[e.code]) tasti[mappa[e.code]] = 0;
});
addEventListener('blur', () => Object.keys(tasti).forEach(k => (tasti[k] = 0)));
for (const b of document.querySelectorAll('#comandi button')) {
  const k = b.dataset.tasto;
  const giu = e => {
    e.preventDefault();
    b.setPointerCapture?.(e.pointerId);
    tasti[k] = 1;
    b.classList.add('premuto');
  };
  const su = () => {
    tasti[k] = 0;
    b.classList.remove('premuto');
  };
  b.addEventListener('pointerdown', giu);
  b.addEventListener('pointerup', su);
  b.addEventListener('pointercancel', su);
  b.addEventListener('lostpointercapture', su);
}
const tocco = matchMedia('(pointer: coarse)').matches || parametri.has('tocco');
$('comandi').hidden = !tocco;
addEventListener('touchstart', () => ($('comandi').hidden = false), { once: true, passive: true });
$('gioca').onclick = comincia;
$('riparti').onclick = comincia;
$('t-rimetti').onclick = rimettiInStrada;
$('t-vista').onclick = () => (vista = (vista + 1) % 3);
$('t-pannello').onclick = () => ($('pannello').hidden = !$('pannello').hidden);
$('chiudi-pannello').onclick = () => ($('pannello').hidden = true);

// ---------------------------------------------------------------- cursori
const CAMPI = Object.keys(PREDEFINITI);
function scriviCursori() {
  for (const k of CAMPI) {
    const el = $(k);
    if (el) el.value = cfg[k];
    const out = document.querySelector(`output[data-per="${k}"]`);
    if (out) out.textContent = cfg[k];
  }
}
for (const k of CAMPI) {
  const el = $(k);
  if (!el) continue;
  el.addEventListener('input', () => {
    cfg[k] = el.type === 'range' ? Number(el.value) : el.value;
    if (k === 'tavolozza') Object.assign(cfg, TAVOLOZZE[el.value]);
    salva();
    scriviCursori();
    if (k.startsWith('c') && k !== 'contorno' && k !== 'controsterzo' && k !== 'coloreContorno')
      applicaColori();
    if (k === 'tavolozza') applicaColori();
    if (k === 'livrea' && auto) {
      disegno.togli();
      disegno = creaAuto(cfg.livrea);
      scena.add(disegno.gruppo);
      disegno.aggiorna(auto);
      applicaStile();
    }
    if (k === 'risoluzione') ridimensiona();
    if (k === 'suono') {
      suoni.avvia();
      suoni.accendi(cfg.suono === '1');
    }
    applicaStile();
  });
}
$('predefiniti').onclick = () => {
  cfg = { ...PREDEFINITI };
  salva();
  scriviCursori();
  ridimensiona();
  applicaColori();
  applicaStile();
};
$('copia').onclick = async () => {
  const testo = JSON.stringify(cfg);
  $('esito').textContent = testo;
  try {
    await navigator.clipboard.writeText(testo);
    $('esito').textContent = 'Copiate negli appunti:\n' + testo;
  } catch {}
};

// ---------------------------------------------------------------- misure dei fotogrammi
let fotogrammi = 0,
  dalSecondo = performance.now(),
  peggiore = 0,
  fps = 0;
let registro = null;
function misura(secondi = 10) {
  return new Promise(ok => {
    registro = { tempi: [], fine: performance.now() + secondi * 1000, ok };
  });
}
$('misura').onclick = async () => {
  $('esito').textContent = 'Misuro 10 secondi…';
  const r = await misura(10);
  $('esito').textContent = JSON.stringify(r, null, 1);
};

// ---------------------------------------------------------------- avvio e ciclo
scriviCursori();
ridimensiona();
applicaColori();
applicaStile();
mettiAlVia();
camYaw = auto.h;
if (conPilota) comincia();

let prima = performance.now();
// tempo speso nelle parti del fotogramma (ms in tutto da quando si è aperta la pagina)
const parti = { guida: 0, polvere: 0, disegno: 0, n: 0 };
function ciclo(ora) {
  const dt = Math.min(0.05, (ora - prima) / 1000);
  const ms = ora - prima;
  prima = ora;
  const t0 = performance.now();
  guida(dt);
  const t1 = performance.now();
  aggiornaPolvere(dt);
  aggiornaCamera(dt);
  const t2 = performance.now();
  renderer.render(scena, camera);
  const t3 = performance.now();
  parti.guida += t1 - t0;
  parti.polvere += t2 - t1;
  parti.disegno += t3 - t2;
  parti.n++;
  // velocità e marcia
  if (auto) {
    $('velocita').textContent = Math.round(Math.hypot(auto.u, auto.v) * 3.6);
    $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia;
    if (stato === 'prova') $('tempo').textContent = fmt(tempo);
  }
  if (avvisoFino && ora > avvisoFino) ((avvisoFino = 0), ($('avviso').textContent = ''));
  // fotogrammi
  fotogrammi++;
  peggiore = Math.max(peggiore, ms);
  if (registro) {
    registro.tempi.push(ms);
    if (ora >= registro.fine) {
      const t = registro.tempi.slice(1).sort((a, b) => a - b);
      const media = t.reduce((a, b) => a + b, 0) / t.length;
      const info = renderer.info.render;
      registro.ok({
        fps: Math.round(1000 / media),
        lento1: Math.round(1000 / t[Math.floor(t.length * 0.99)]),
        peggioreMs: Math.round(t.at(-1)),
        disegni: info.calls,
        triangoli: info.triangles,
        schermo: innerWidth + '×' + innerHeight,
        pixel: renderer.getPixelRatio()
      });
      registro = null;
    }
  }
  if (ora - dalSecondo >= 1000) {
    fps = Math.round((fotogrammi * 1000) / (ora - dalSecondo));
    const info = renderer.info.render;
    $('misure').textContent =
      `${fps} fps · peggiore ${Math.round(peggiore)} ms · ${info.calls} disegni · ${Math.round(info.triangles / 1000)}k triangoli`;
    fotogrammi = 0;
    peggiore = 0;
    dalSecondo = ora;
  }
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);

// per le prove dall'esterno (javascript dell'anteprima)
window.rallyProva = {
  misura,
  parti,
  dentro: { renderer, scena, camera, contorni, contorno, strada, suoni },
  stato: () => ({
    stato,
    tempo,
    uscite,
    beta: auto && Math.atan2(auto.v, Math.abs(auto.u)),
    r: auto?.r,
    x: auto?.x,
    z: auto?.z,
    lat: auto && localizza(strada, auto.x, auto.z, auto.indice).lat,
    vel: auto && Math.hypot(auto.u, auto.v),
    s: auto && localizza(strada, auto.x, auto.z, auto.indice).s,
    lunghezza: strada.lunghezza,
    arrivo: S_ARRIVO
  }),
  tasti,
  comincia,
  consiglio: () => auto && pilota(auto),
  cfg: () => cfg
};
