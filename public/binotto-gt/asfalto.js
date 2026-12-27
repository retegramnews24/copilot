// Binotto GT: l'asfalto (docs/binotto-gt.md, «Asfalto»). Due immagini fatte nel codice (niente da scaricare), le stesse
// per tutte le piste: la grana coi sassolini (rilievo, chiaro e scuro, ruvidezza) e le macchie grandi. Il resto lo
// calcola il materiale punto per punto: righe bianche nitide e consumate, gomma lungo la traiettoria e nelle frenate,
// giunture e rattoppi. La grana segue il terreno e non la pista: niente giunta al traguardo, niente stiramenti in curva.
import * as THREE from 'three';
import { LARGHEZZA } from './pista.js?v=8016fb0979';
import { traiettoria } from './traiettoria.js?v=a5b0190b2b';

const M = LARGHEZZA / 2;
const GRANA = 2.4; // metri coperti dall'immagine della grana (1024 punti: poco più di 2 mm l'uno)

function caso(seme) {
  let s = seme;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function immagine(dati, lato, anisotropia) {
  const t = new THREE.DataTexture(dati, lato, lato, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropia;
  t.needsUpdate = true;
  return t;
}

// Sassolini di 3-11 mm sparsi a caso nel bitume, ognuno col suo grigio. Rosso e verde: pendenza (rilievo); blu: chiaro
// e scuro; alfa: quanto è alto il punto (i buchi restano scuri e opachi, le cime si lucidano e prendono la gomma).
function grana(anisotropia) {
  const L = 1024,
    r = caso(31);
  const alto = new Float32Array(L * L),
    tinta = new Float32Array(L * L).fill(0.3);
  for (let k = 0; k < 52000; k++) {
    const cx = r() * L,
      cy = r() * L,
      raggio = 1.3 + 3.2 * r() ** 2.2,
      schiaccia = 0.7 + r() * 0.6,
      cima = 0.45 + 0.55 * r(),
      grigio = 0.38 + 0.36 * r() + (r() > 0.94 ? 0.24 : 0);
    const R = Math.ceil(raggio * 1.3);
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const d = (x * x * schiaccia + (y * y) / schiaccia) / (raggio * raggio);
        if (d >= 1) continue;
        const i = ((Math.floor(cy) + y + L) % L) * L + ((Math.floor(cx) + x + L) % L);
        const h = cima * Math.sqrt(1 - d);
        if (h > alto[i]) ((alto[i] = h), (tinta[i] = grigio));
      }
  }
  const dati = new Uint8Array(L * L * 4);
  for (let y = 0; y < L; y++)
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      const px = alto[y * L + ((x + 1) % L)] - alto[y * L + ((x - 1 + L) % L)],
        py = alto[((y + 1) % L) * L + x] - alto[((y - 1 + L) % L) * L + x];
      dati[i * 4] = 127.5 - 100 * px;
      dati[i * 4 + 1] = 127.5 - 100 * py;
      dati[i * 4 + 2] = 255 * Math.min(1, tinta[i] * (0.55 + 0.6 * alto[i]) + r() * 0.05);
      dati[i * 4 + 3] = 255 * alto[i];
    }
  return immagine(dati, L, anisotropia);
}

// Macchie morbide che si ripetono senza giunte: quattro disegni diversi, uno per colore, da larghe a fitte
function macchie() {
  const L = 256,
    dati = new Uint8Array(L * L * 4),
    r = caso(77);
  for (let c = 0; c < 4; c++) {
    const somma = new Float32Array(L * L);
    for (let ottava = 0; ottava < 4; ottava++) {
      const celle = [4, 8, 16, 32][c] * 2 ** ottava,
        forza = 0.55 ** ottava;
      if (celle > L / 2) break;
      const v = Float32Array.from({ length: celle * celle }, r);
      for (let y = 0; y < L; y++)
        for (let x = 0; x < L; x++) {
          const fx = (x / L) * celle,
            fy = (y / L) * celle,
            ix = Math.floor(fx),
            iy = Math.floor(fy);
          let tx = fx - ix,
            ty = fy - iy;
          tx *= tx * (3 - 2 * tx);
          ty *= ty * (3 - 2 * ty);
          const p = (a, b) => v[((iy + b) % celle) * celle + ((ix + a) % celle)];
          const su = p(0, 0) + (p(1, 0) - p(0, 0)) * tx,
            giu = p(0, 1) + (p(1, 1) - p(0, 1)) * tx;
          somma[y * L + x] += forza * (su + (giu - su) * ty);
        }
    }
    let min = Infinity,
      max = -Infinity;
    for (const v of somma) ((min = Math.min(min, v)), (max = Math.max(max, v)));
    for (let i = 0; i < L * L; i++) dati[i * 4 + c] = (255 * (somma[i] - min)) / (max - min);
  }
  return immagine(dati, L, 4);
}

// fatte una volta sola e tenute anche quando si cambia pista (non stanno tra le immagini del materiale, così
// liberaScena in gioco.js non le butta)
let immagini = null;
const prendiImmagini = anisotropia => (immagini ||= { grana: grana(anisotropia), macchie: macchie() });

const VERTICI = /* glsl */ `
attribute vec4 strada; // metri dal mezzo (sinistra positiva), metri dal traguardo, lato della traiettoria, gomma
attribute float frena;
varying vec4 vStrada;
varying float vFrena;
varying vec2 vTerra;
`;

const FUNZIONI = /* glsl */ `
uniform sampler2D uGrana, uMacchie;
varying vec4 vStrada;
varying float vFrena;
varying vec2 vTerra;
float sorte(float n) { return fract(sin(n * 78.233) * 43758.5453); }
// riga larga l attorno a zero: bordo netto da vicino, sfumato giusto quando è più sottile di un punto dello schermo
float riga(float d, float l) {
  float f = max(fwidth(d), 1e-4);
  return clamp((l * 0.5 - abs(d)) / f + 0.5, 0.0, 1.0) * min(1.0, l / f);
}
float campana(float d, float l) { return exp(-d * d / (l * l)); }
`;

const COLORE = /* glsl */ `
  vec4 g = texture2D(uGrana, vTerra / ${GRANA.toFixed(2)});
  // stesse immagini girate e più larghe: due ripetizioni diverse non si notano
  vec4 g2 = texture2D(uGrana, mat2(0.8, 0.6, -0.6, 0.8) * vTerra / 6.7);
  vec4 larghe = texture2D(uMacchie, vTerra / 97.0);
  vec4 medie = texture2D(uMacchie, mat2(0.6, 0.8, -0.8, 0.6) * vTerra / 23.0);
  float lat = vStrada.x, s = vStrada.y;
  float chiaro = 0.5 + 1.0 * g.b + 0.5 * (g2.b - 0.4);
  chiaro *= 0.68 + 0.38 * larghe.r + 0.3 * medie.g;
  float ruvido = 0.9 - 0.16 * g.a + 0.08 * (medie.b - 0.5);
  float rilievo = 1.0;
  vec3 tinta = vec3(0.098, 0.1, 0.105);
#ifndef CORSIA
  // stese dell'asfalto: ogni 90 m un tono appena diverso, giuntura in mezzo e di traverso
  float stesa = floor(s / 90.0), dentro = s - stesa * 90.0;
  chiaro *= 0.95 + 0.1 * sorte(stesa + floor(lat / 20.0 + 0.5) * 7.0);
  float giunta = max(riga(lat - 0.15 - 0.06 * (medie.b - 0.5), 0.02), riga(dentro - 45.0 + 0.1 * medie.a, 0.04));
  chiaro *= 1.0 - 0.38 * giunta;
  // rattoppi: in un tratto di 55 m su tre, un rettangolo più scuro col bordo di bitume
  float tratto = floor(s / 55.0);
  if (sorte(tratto + 3.0) > 0.66) {
    vec2 meta = vec2(0.8 + 1.3 * sorte(tratto + 11.0), 2.0 + 5.0 * sorte(tratto + 17.0));
    vec2 q = abs(vec2(lat - (sorte(tratto + 23.0) - 0.5) * 6.5, s - (tratto + 0.5) * 55.0)) - meta;
    float d = max(q.x, q.y), f = max(fwidth(d), 1e-4);
    float toppa = clamp(0.5 - d / f, 0.0, 1.0);
    chiaro *= 1.0 - 0.17 * toppa - 0.4 * riga(d, 0.06);
  }
  // bordi: polvere chiara portata dall'erba, dove non passa nessuno
  float bordo = smoothstep(${(M - 1.6).toFixed(2)}, ${M.toFixed(2)}, abs(lat) + 0.9 * (medie.r - 0.5));
  tinta = mix(tinta, vec3(0.15, 0.138, 0.115), 0.45 * bordo);
  // gomma: una fascia larga lungo la traiettoria e le due strisce delle ruote, più segnate in curva e in frenata.
  // Le strisciate sono macchie molto allungate nel verso di marcia
  float via = lat - vStrada.z;
  float strisciate = texture2D(uMacchie, vec2(lat * 0.55, s / 61.0)).a;
  float ruote = campana(abs(via) - 0.78, 0.3 + 0.12 * larghe.g);
  float gomma = vStrada.w * (0.42 * campana(via, 2.3) + ruote * (0.32 + 0.3 * vFrena)) * (0.62 + 0.76 * strisciate);
  // inchiodate: segni stretti e scuri che cominciano e finiscono, solo dove si frena
  float segno = texture2D(uMacchie, vec2(lat * 0.9 + 0.37, s / 150.0)).b;
  gomma += vFrena * 0.55 * smoothstep(0.62, 0.78, segno) * campana(via, 2.0);
  gomma = clamp(gomma * (0.75 + 0.5 * g.a), 0.0, 0.85);
  tinta = mix(tinta * chiaro, vec3(0.016, 0.016, 0.018), gomma);
  ruvido -= 0.2 * gomma;
  rilievo -= 0.5 * gomma;
  // righe bianche a 25 cm dal bordo, larghe 15: consumate sulle cime della grana, più sporche a tratti
  float bianca = riga(abs(lat) - ${(M - 0.25).toFixed(2)}, 0.15);
  float usura = smoothstep(0.62, 0.95, medie.a * 0.6 + larghe.b * 0.35 + 0.35 * (1.0 - g.a));
  bianca *= 1.0 - 0.5 * usura;
  tinta = mix(tinta, vec3(0.78, 0.78, 0.74) * (0.85 + 0.2 * medie.g), bianca);
  ruvido = mix(ruvido, 0.6, bianca);
  rilievo *= 1.0 - 0.55 * bianca;
#else
  tinta *= chiaro * 1.35;
#endif
  diffuseColor.rgb = tinta;
`;

// il materiale: `corsia` è l'asfalto dei box, senza righe né gomma
function materiale(anisotropia, corsia) {
  const { grana, macchie } = prendiImmagini(anisotropia);
  const m = new THREE.MeshStandardMaterial({
    metalness: 0,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: corsia ? 0 : -4
  });
  if (corsia) m.defines = { ...m.defines, CORSIA: '' };
  m.onBeforeCompile = s => {
    s.uniforms.uGrana = { value: grana };
    s.uniforms.uMacchie = { value: macchie };
    const terra = '\n  vTerra = (modelMatrix * vec4(transformed, 1.0)).xz;\n';
    s.vertexShader = corsia
      ? 'varying vec4 vStrada;\nvarying float vFrena;\nvarying vec2 vTerra;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  vStrada = vec4(0.0);\n  vFrena = 0.0;' + terra
        )
      : VERTICI +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n  vStrada = strada;\n  vFrena = frena;' + terra
        );
    s.fragmentShader =
      FUNZIONI +
      s.fragmentShader
        .replace('#include <map_fragment>', COLORE)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruvido;')
        .replace(
          '#include <normal_fragment_maps>',
          `vec2 pende = ((g.rg - 0.5) * 1.1 + (g2.rg - 0.5) * 0.3) * rilievo;
  normal = normalize((viewMatrix * vec4(pende.x, 1.0, pende.y, 0.0)).xyz);`
        );
  };
  m.customProgramCacheKey = () => 'gt-asfalto' + (corsia ? '-corsia' : '');
  return m;
}

// la strada: due punti ogni campione, coi dati per il materiale
export function creaStrada(pista, anisotropia) {
  const P = pista.punti,
    n = P.length,
    T = traiettoria(pista);
  const pos = [],
    strada = [],
    frena = [],
    alto = [],
    idx = [];
  for (let j = 0; j <= n; j++) {
    const i = j % n,
      p = P[i],
      s = j === n ? pista.lunghezza : p.s;
    for (const lat of [M, -M]) {
      pos.push(p.x + p.sx * lat, 0.02, p.z + p.sz * lat);
      strada.push(lat, s, T.lato[i], T.gomma[i]);
      frena.push(T.frena[i]);
      alto.push(0, 1, 0);
    }
    if (j) idx.push(2 * j - 2, 2 * j - 1, 2 * j, 2 * j - 1, 2 * j + 1, 2 * j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(alto, 3));
  geo.setAttribute('strada', new THREE.Float32BufferAttribute(strada, 4));
  geo.setAttribute('frena', new THREE.Float32BufferAttribute(frena, 1));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, materiale(anisotropia, false));
}

export const materialeCorsia = anisotropia => materiale(anisotropia, true);
