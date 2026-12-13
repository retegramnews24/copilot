// Ologramma a 360 gradi della sala giochi (docs/finiture-lobby.md, «Monitor olografico a 360 gradi»).
//
// Un cilindro di luce appeso a un filo al centro della sala giochi (modello models/ologramma.glb, da
// blender/tavolino-olografico.blend: «Schermo» dà le misure, «Struttura» è il filo col rosone). Mostra il film che
// si sta proiettando nella sala cinema (scelte del proprietario, 12 dicembre 2026):
//   - film del cinema leggibile (video del lettore, canale, finestra condivisa): lo stesso video del cinema;
//   - YouTube, o un canale che non lascia leggere le immagini: lampeggia la scritta «NON DISPONIBILE»;
//   - cinema senza proiezione: ologramma spento (resta il filo).
// Il film gira su ogni telefono quando il personaggio è al cinema o in sala giochi (filmWanted in film.js); qui sotto
// si sente piano e si abbassa allontanandosi (livello()).
//
// Il film riempie sempre tutta la sagoma del cilindro, da qualunque lato e altezza lo si guardi: si disegnano le
// facce davanti di un cilindro chiuso e il film si prende dalla posizione sullo schermo dentro il riquadro della
// sagoma, ingrandito finché la copre (16:9, si taglia quello che avanza). Il riquadro si ricalcola prima di ogni
// disegno con la camera che disegna (onBeforeRender). Righe sottili, tremolio, ogni tanto un piccolo strappo, bordo di
// luce azzurra sui lati; si somma alla luce. Scrive la profondità, così il filo dietro non si vede attraverso il film.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';

// posto scelto in blender/sala-giochi.blend (vuoto «Monitor olografico»: x -13, y 0 di Blender, in basso a 2,215 m)
export const OLOGRAMMA = { x: -13, z: 0, basso: 2.215 };
// sala giochi: da x -19 a -7, da z -6 a 6 (muri.js)
export const inSalaGiochi = p => p.x < -7 && p.x > -19 && Math.abs(p.z) < 6;

export function buildOlogramma({ scene }) {
  const scritta = document.createElement('canvas');
  scritta.width = 512;
  scritta.height = 288;
  const c = scritta.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, 512, 288);
  c.fillStyle = '#8fe3ff';
  c.font = 'bold 54px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('NON', 256, 112);
  c.fillText('DISPONIBILE', 256, 176);
  const texScritta = new THREE.CanvasTexture(scritta);
  texScritta.colorSpace = THREE.SRGBColorSpace;

  const uniforms = {
    film: { value: texScritta },
    tempo: { value: 0 },
    luce: { value: 1 },
    riqMin: { value: new THREE.Vector2() },
    riqDim: { value: new THREE.Vector2(1, 1) }
  };
  const materiale = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 p = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - p.xyz);
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D film; uniform float tempo, luce; uniform vec2 riqMin, riqDim; varying vec3 vN; varying vec3 vV;
      float caso(float x){ return fract(sin(x * 91.7) * 4375.85); }
      void main(){
        vec2 p = (gl_FragCoord.xy - riqMin) / riqDim;
        float a = riqDim.x / riqDim.y, f = 16.0 / 9.0;
        vec2 uv = a > f ? vec2(p.x, 0.5 + (p.y - 0.5) * f / a) : vec2(0.5 + (p.x - 0.5) * a / f, p.y);
        float fascia = floor(uv.y * 40.0 + floor(tempo * 8.0) * 7.0);
        if (caso(floor(tempo * 8.0)) > 0.93 && caso(fascia) > 0.8) uv.x += (caso(fascia + 3.0) - 0.5) * 0.04;
        vec3 c = texture2D(film, clamp(uv, 0.0, 1.0)).rgb;
        c = mix(c, c * vec3(0.7, 0.95, 1.15), 0.25);
        c *= 0.85 + 0.15 * sin(gl_FragCoord.y * 1.6 - tempo * 6.0);
        c *= 0.94 + 0.06 * sin(tempo * 37.0);
        float lato = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
        c = c * luce + vec3(0.05, 0.22, 0.32) * lato;
        gl_FragColor = vec4(c * 1.1, 1.0);
      }`
  });

  const gruppo = new THREE.Group();
  gruppo.position.set(OLOGRAMMA.x, OLOGRAMMA.basso, OLOGRAMMA.z);
  gruppo.name = 'Ologramma';
  scene.add(gruppo);
  let mesh = null;
  const bordo = [];
  const punto = new THREE.Vector3(),
    pixel = new THREE.Vector2(),
    vista = new THREE.Vector4();

  nuovoCaricatore().load(new URL('models/ologramma.glb', import.meta.url).href, gltf => {
    const schermo = gltf.scene.getObjectByName('Schermo');
    const filo = gltf.scene.getObjectByName('Struttura');
    schermo.geometry.computeBoundingBox();
    const b = schermo.geometry.boundingBox;
    const r = (b.max.x - b.min.x) / 2,
      h = b.max.y - b.min.y;
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, false), materiale);
    mesh.position.y = (b.min.y + b.max.y) / 2;
    mesh.renderOrder = 2;
    mesh.visible = false;
    for (let i = 0; i < 48; i++)
      for (const y of [-h / 2, h / 2]) {
        const a = (i / 48) * Math.PI * 2;
        bordo.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
    mesh.onBeforeRender = (renderer, _scena, camera) => {
      const bersaglio = renderer.getRenderTarget();
      if (bersaglio) vista.set(0, 0, bersaglio.width, bersaglio.height);
      else {
        renderer.getCurrentViewport(vista);
        renderer.getDrawingBufferSize(pixel);
        if (!vista.z) vista.set(0, 0, pixel.x, pixel.y);
      }
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const q of bordo) {
        punto.copy(q).applyMatrix4(mesh.matrixWorld).project(camera);
        x0 = Math.min(x0, punto.x);
        x1 = Math.max(x1, punto.x);
        y0 = Math.min(y0, punto.y);
        y1 = Math.max(y1, punto.y);
      }
      uniforms.riqMin.value.set(vista.x + ((x0 + 1) / 2) * vista.z, vista.y + ((y0 + 1) / 2) * vista.w);
      uniforms.riqDim.value.set(
        Math.max(1, ((x1 - x0) / 2) * vista.z),
        Math.max(1, ((y1 - y0) / 2) * vista.w)
      );
    };
    gruppo.add(mesh);
    if (filo) {
      // il filo si disegna dopo l'ologramma: il pezzo dietro resta nascosto invece di vedersi attraverso il film
      filo.renderOrder = 3;
      filo.material.transparent = true;
      gruppo.add(filo);
    }
  });

  let video = null,
    texFilm = null,
    nuovoFotogramma = false;
  // stato: 'film' (si vede il video), 'scritta' (YouTube o film non leggibile), 'spento' (niente in proiezione)
  let stato = 'spento';
  // a ogni fotogramma da lobby3d.js: t in secondi, proiettore del cinema (proiezione.js: il video del film e se si
  // può leggere), previewKey (vuota se il film non gira: cinema senza proiezione o personaggio lontano)
  function tick(t, { filmVideo, filmReadable }, inProiezione) {
    if (!mesh) return;
    stato = !inProiezione
      ? 'spento'
      : filmVideo && filmReadable && filmVideo.readyState >= 2
        ? 'film'
        : 'scritta';
    mesh.visible = stato !== 'spento';
    uniforms.tempo.value = t;
    if (stato === 'film') {
      if (video !== filmVideo) {
        texFilm?.dispose();
        video = filmVideo;
        // non una VideoTexture: quella copia il fotogramma da sola quando il video ne annuncia uno nuovo, anche se nel
        // frattempo il film sta cambiando o caricando («WebGL: texImage2D: no video» nella console, 13 dicembre 2026).
        // Qui si copia solo dentro tick, quando il video ha davvero un fotogramma (readyState >= 2, controllato sopra)
        texFilm = new THREE.Texture(video);
        texFilm.colorSpace = THREE.SRGBColorSpace;
        texFilm.minFilter = THREE.LinearFilter;
        texFilm.generateMipmaps = false;
        nuovoFotogramma = true;
        // il video di adesso, fermato in una costante: quando il film si ferma «video» torna null e la richiesta già
        // fatta non deve chiedere a null (errore nella console, 13 dicembre 2026)
        const questo = video;
        const aspetta = () => {
          if (video !== questo) return;
          nuovoFotogramma = true;
          questo.requestVideoFrameCallback?.(aspetta);
        };
        questo.requestVideoFrameCallback?.(aspetta);
      }
      // un fotogramma nuovo (o, senza requestVideoFrameCallback, a ogni giro)
      if (nuovoFotogramma || !video.requestVideoFrameCallback) {
        texFilm.needsUpdate = true;
        nuovoFotogramma = false;
      }
      uniforms.film.value = texFilm;
      uniforms.luce.value = 1;
    } else {
      if (video) {
        texFilm?.dispose();
        texFilm = null;
        video = null;
      }
      uniforms.film.value = texScritta;
      uniforms.luce.value = Math.sin(t * 4) > -0.2 ? 1 : 0.15; // la scritta lampeggia
    }
  }
  // quanto si sente il film sotto l'ologramma (0..1 del volume del cinema): piano, si spegne a 6 m. lobby3d.js usa il
  // più alto tra questo e il suono della sala cinema
  // In lobby3d.js: film.arcadeInRange = inSalaGiochi(pos) (il film gira anche in sala giochi), mixer.heard col
  // livello() qui sotto, tick() dopo il proiettore.
  // Muto (12 dicembre 2026 notte, il proprietario: «spegni il volume della tv olografica»): il film si vede, non si
  // sente. Prima: 0,3 del volume del cinema, che si spegneva a 6 m dall'ologramma.
  function livello() {
    return 0;
  }
  return {
    tick,
    livello,
    get stato() {
      return stato;
    }
  };
}
