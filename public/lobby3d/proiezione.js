import * as THREE from 'three';
import { CINEMA_END, SCREEN_Y, SCREEN_W, SCREEN_H } from './costanti.js?v=ad27530f7e';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';

export function buildProjector(kit) {
  const { BOOTH_Y, cinemaShade, cinemaWall, hallLights, host, scene, washMat } = kit;
  const projection = document.createElement('div');
  projection.style.cssText =
    'position:absolute;left:0;top:0;width:960px;height:540px;background:black;overflow:hidden;transform-origin:0 0;pointer-events:none';
  projection.hidden = true;
  host.prepend(projection);
  // Cabina di proiezione incassata sopra l'ingresso (blender/proiettore.blend → models/proiettore.glb): vano buio con
  // la finestrella e il vetro, dentro il proiettore digitale, inclinato verso il centro dello schermo. Col film in
  // proiezione (setProjector) si accendono obiettivo e lucina e parte il fascio di luce, largo quanto lo schermo.
  const lensPos = new THREE.Vector3(0, BOOTH_Y, 6.375 - 0.25),
    screenZ = CINEMA_END - 0.57;
  const lensTilt = Math.atan2(BOOTH_Y - SCREEN_Y, screenZ - lensPos.z);
  const beam = (() => {
    const a = 0.04,
      b = 0.025,
      sw = SCREEN_W / 2,
      sh = SCREEN_H / 2,
      near = 0.3,
      far = 0.025;
    const lens = [
      [-a, -b],
      [a, -b],
      [a, b],
      [-a, b]
    ].map(([x, y]) => [lensPos.x + x, lensPos.y + y, lensPos.z]);
    const wall = [
      [-sw, -sh],
      [sw, -sh],
      [sw, sh],
      [-sw, sh]
    ].map(([x, y]) => [x, SCREEN_Y + y, screenZ]);
    const pos = [],
      col = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (const [p, c] of [
        [lens[i], near],
        [wall[i], far],
        [wall[j], far],
        [lens[i], near],
        [wall[j], far],
        [lens[j], near]
      ]) {
        pos.push(...p);
        col.push(c * 0.85, c * 0.9, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // disegnato prima dello schermo (renderOrder 5): sul film non si vede, il video resta pulito
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
      })
    );
    m.visible = false;
    m.renderOrder = 4;
    scene.add(m);
    return m;
  })();
  let filmOn = false,
    lensMat = null,
    ledMat = null;
  // Il film anima il proiettore: 10 volte al secondo il video si copia in piccolo (128 × 72) su un canvas, specchiato,
  // che si vede dentro l'obiettivo (lensScreen); dal canvas si ricava il colore medio della scena, che dà colore e
  // forza al fascio, con passaggi morbidi e un leggero tremolio. Se il video non si può leggere (YouTube, o un
  // indirizzo di un altro sito) il fascio tremola da solo con una luce calda e l'obiettivo resta solo acceso.
  const lensCanvas = document.createElement('canvas');
  lensCanvas.width = 128;
  lensCanvas.height = 72;
  const lensCtx = lensCanvas.getContext('2d', { willReadFrequently: true });
  const lensTexture = new THREE.CanvasTexture(lensCanvas);
  lensTexture.colorSpace = THREE.SRGBColorSpace;
  const lensScreen = new THREE.Mesh(
    new THREE.CircleGeometry(0.08, 32),
    new THREE.MeshBasicMaterial({ map: lensTexture, toneMapped: false })
  );
  lensScreen.visible = false;
  const beamTarget = new THREE.Color(1, 0.95, 0.85),
    beamNow = new THREE.Color(1, 0.95, 0.85);
  let filmVideo = null,
    filmReadable = false,
    lastSample = 0,
    nextFlicker = 0;
  function sampleFilm() {
    lensCtx.save();
    lensCtx.scale(-1, 1);
    lensCtx.drawImage(filmVideo, -128, 0, 128, 72);
    lensCtx.restore();
    const d = lensCtx.getImageData(0, 0, 128, 72).data;
    let r = 0,
      g = 0,
      b = 0;
    for (let i = 0; i < d.length; i += 64) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
    }
    const n = d.length / 64,
      lum = (r + g + b) / (3 * 255 * n);
    // colore della scena, schiarito (la luce del proiettore è bianca) e più forte nelle scene chiare
    const k = 0.45 + 1.1 * lum;
    beamTarget.setRGB(
      (0.55 + (0.45 * r) / (255 * n)) * k,
      (0.55 + (0.45 * g) / (255 * n)) * k,
      (0.55 + (0.45 * b) / (255 * n)) * k
    );
    lensTexture.needsUpdate = true;
  }
  function projectorTick(now) {
    if (!filmOn) {
      kit.loc.last = 0;
      return;
    }
    kit.locandinaTick(now);
    if (now - lastSample > 100) {
      lastSample = now;
      if (filmVideo && filmReadable && filmVideo.readyState >= 2) {
        try {
          sampleFilm();
        } catch {
          filmReadable = false;
          lensScreen.visible = false;
        }
      } else if (now > nextFlicker) {
        // senza video leggibile: luce calda che cambia ogni tanto, come i cambi di scena
        nextFlicker = now + 400 + Math.random() * 1200;
        const k = 0.6 + Math.random() * 0.7;
        beamTarget.setRGB(k, k * (0.9 + Math.random() * 0.08), k * (0.78 + Math.random() * 0.15));
      }
    }
    beamNow.lerp(beamTarget, 0.18);
    const f = 0.96 + Math.random() * 0.08; // tremolio della lampada
    beam.material.color.copy(beamNow).multiplyScalar(f);
    if (lensMat) lensMat.emissive.copy(beamNow);
  }
  function useFilm(video) {
    filmVideo = video || null;
    filmReadable = false;
    lensScreen.visible = false;
    if (!filmVideo) return;
    try {
      lensCtx.drawImage(filmVideo, 0, 0, 4, 4);
      lensCtx.getImageData(0, 0, 1, 1);
      filmReadable = true;
      lensScreen.visible = true;
    } catch {}
  }
  // col film le luci di sala si abbassano ancora (la sala è già buia per i suoi materiali, vedi CINEMA_DIM)
  function setProjector(on) {
    filmOn = on;
    beam.visible = on;
    if (!on) useFilm(null);
    if (lensMat) lensMat.emissiveIntensity = on ? 2.5 : 0;
    if (ledMat) ledMat.emissiveIntensity = on ? 2 : 0.4;
    hallLights[0].intensity = on ? 1 : 2.4;
    hallLights[1].intensity = on ? 1.2 : 2.8;
    cinemaShade(on ? 0.55 : 1); // col film, come quando la luce d'ambiente scendeva da 0,1 a 0,05
    washMat.opacity = on ? 0.075 : 0.165;
    if (kit.sconceLight) kit.sconceLight.emissiveIntensity = on ? 0.15 : 0.3; // applique basse (−70%)
  }
  new GLTFLoader().load(new URL('models/proiettore.glb', import.meta.url).href, gltf => {
    const booth = gltf.scene;
    booth.position.set(0, BOOTH_Y, 6.375);
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -0.25);
    pivot.rotation.x = lensTilt;
    booth.add(pivot);
    for (const name of ['proiettore_corpo', 'proiettore_lente', 'proiettore_led']) {
      const part = booth.getObjectByName(name);
      if (!part) continue;
      part.position.z += 0.25;
      pivot.add(part);
    }
    lensScreen.position.z = 0.006;
    pivot.add(lensScreen); // il film in piccolo, davanti alla lente
    booth.traverse(o => {
      if (!o.isMesh) return;
      const n = o.material.name;
      if (n === 'vetro') {
        o.material.transparent = true;
        o.material.opacity = 0.18;
        o.material.depthWrite = false;
      }
      if (n === 'cabina_interno') o.material = cinemaWall; // la cabina ha lo stesso colore delle pareti: niente riquadro
      if (n === 'lente') lensMat = o.material;
      if (n === 'led') ledMat = o.material;
    });
    scene.add(booth);
    setProjector(filmOn);
  });
  return {
    projection,
    projectorTick,
    setProjector,
    useFilm,
    get filmOn() {
      return filmOn;
    },
    set filmOn(v) {
      filmOn = v;
    },
    get filmReadable() {
      return filmReadable;
    },
    set filmReadable(v) {
      filmReadable = v;
    },
    get filmVideo() {
      return filmVideo;
    },
    set filmVideo(v) {
      filmVideo = v;
    }
  };
}
