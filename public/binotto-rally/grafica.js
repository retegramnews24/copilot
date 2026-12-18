// Binotto Rally: pezzi comuni della grafica leggera a cartone (docs/binotto-rally.md, «Aspetto»).
// - toon(): materiale a 3 gradini di luce;
// - contorni neri: «scafo rovesciato», un secondo disegno girato al contrario e gonfiato di qualche pixel sullo
//   schermo (sottile in pixel fissi, più fine lontano, con la nebbia); per le InstancedMesh usa le stesse istanze;
// - pezzo(): un pezzo di modello coi colori nei vertici e le facce piatte, da unire con mergeGeometries.
import * as THREE from 'three';
import { mergeVertices } from '../vendor/three/addons/utils/BufferGeometryUtils.js';

const gradiente = (() => {
  const n = 3;
  const valori = Array.from({ length: n }, (_, i) => Math.round(255 * (0.5 + (0.5 * i) / (n - 1))));
  const t = new THREE.DataTexture(new Uint8Array(valori), n, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();
export const toon = (opzioni = {}) => new THREE.MeshToonMaterial({ gradientMap: gradiente, ...opzioni });

export const contorno = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      colore: { value: new THREE.Color(0x0d0b0a) },
      spessore: { value: 2.5 },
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
// spessore in pixel CSS e grandezza del disegno (da chiamare a ogni cambio di misura)
export function misureContorno(renderer, pixel = 2.5) {
  const v = renderer.getDrawingBufferSize(new THREE.Vector2());
  contorno.uniforms.schermo.value.copy(v);
  contorno.uniforms.spessore.value = pixel * renderer.getPixelRatio();
}

// geometria liscia (vertici uniti) per il contorno: con le facce piatte lo scafo si aprirebbe agli spigoli
function geoContorno(geo) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.attributes.position.clone());
  const u = mergeVertices(g, 1e-3);
  u.computeVertexNormals();
  return u;
}
export function conContorno(mesh) {
  const geo = geoContorno(mesh.geometry);
  if (!mesh.isInstancedMesh) return new THREE.Mesh(geo, contorno);
  const c = new THREE.InstancedMesh(geo, contorno, mesh.instanceMatrix.count);
  c.instanceMatrix = mesh.instanceMatrix;
  c.count = mesh.count;
  c.frustumCulled = false;
  mesh.userData.contorno = c;
  return c;
}

// geometria a facce piatte (low-poly)
export function piatta(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}
// pezzo per l'unione: posizione, normali piatte e colore nei vertici
export function pezzo(geo, colore, { pos = [0, 0, 0], rot = [0, 0, 0], scala = [1, 1, 1] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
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
export const scatola = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// disegno fatto su una tela (scritte, numeri, scacchi)
export function tela(w, h, disegna) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ombra tonda morbida (sotto alberi e auto)
export const ombraTex = (() => {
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
export const ombraMat = new THREE.MeshBasicMaterial({ map: ombraTex, transparent: true, depthWrite: false });

// numeri casuali ripetibili (stesso bosco a ogni apertura)
export function casuale(seme) {
  let s = seme % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
