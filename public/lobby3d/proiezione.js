import * as THREE from 'three';
import { CINEMA_END, SCREEN_Y, SCREEN_W, SCREEN_H } from './costanti.js?v=92ebdb680b';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';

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
  // il fotogramma del film per il fascio (la mappa arriva più sotto: lensTexture); schermo: z, bordo basso, larghezza,
  // altezza
  const pellicola = {
    pellicolaMappa: { value: null },
    pellicolaSu: { value: 0 },
    pellicolaLente: { value: lensPos.clone() },
    pellicolaSchermo: { value: new THREE.Vector4(screenZ, SCREEN_Y - SCREEN_H / 2, SCREEN_W, SCREEN_H) },
    fascioForza: { value: 1 } // quanta foschia: quanto si vede il fascio
  };
  const beam = (() => {
    const a = 0.04,
      b = 0.025,
      sw = SCREEN_W / 2,
      sh = SCREEN_H / 2;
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
    // la piramide tronca del fascio, chiusa: le quattro facce e i due tappi (obiettivo e schermo), così il fascio si
    // vede anche guardandolo per il lungo
    const pos = [];
    const tri = (p, q, r) => pos.push(...p, ...q, ...r);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(lens[i], wall[i], wall[j]);
      tri(lens[i], wall[j], lens[j]);
    }
    tri(lens[0], lens[1], lens[2]);
    tri(lens[0], lens[2], lens[3]);
    tri(wall[0], wall[2], wall[1]);
    tri(wall[0], wall[3], wall[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // disegnato prima dello schermo (renderOrder 5): sul film non si vede, il video resta pulito
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    // Fascio vero, come nella realtà (13 dicembre 2026, il proprietario; studiato prima in Blender, scena «Fascio
    // proiettore»: luce spot con la diapositiva e foschia solo dentro la piramide rettangolare). La lampada passa
    // dietro la diapositiva: ogni raggio porta il colore del fotogramma nel punto dello schermo dove arriva. Qui, per
    // ogni punto del fascio che si vede, lo sguardo attraversa il fascio a piccoli passi e a ogni passo somma il colore
    // del film in quel raggio diviso per il quadrato della distanza dall'obiettivo (la luce si allarga): forte vicino
    // all'obiettivo, tenue ma visibile fino allo schermo, rettangolare, coi raggi colorati del film.
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, pellicola);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMondoF;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvMondoF = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vMondoF; uniform sampler2D pellicolaMappa; uniform float pellicolaSu, fascioForza;
          uniform vec3 pellicolaLente; uniform vec4 pellicolaSchermo;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            vec3 A = pellicolaLente;
            float Lz = pellicolaSchermo.x - A.z;
            vec3 ro = cameraPosition, rd = vMondoF - cameraPosition;
            float lun = length(rd);
            rd /= lun;
            float passo = lun / 32.0;
            // il punto di partenza spostato un poco, punto per punto, con un rumore regolare (niente strisce dovute ai
            // passi e niente grana)
            float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            vec3 somma = vec3(0.0);
            for (int i = 0; i < 32; i++) {
              vec3 d = ro + rd * (passo * (float(i) + j)) - A;
              if (d.z <= 0.02) continue;
              // dove arriva sullo schermo il raggio che passa di qui (il canvas del film è specchiato: obiettivo)
              vec3 q = A + d * (Lz / d.z);
              vec2 uv = vec2(0.5 + q.x / pellicolaSchermo.z, (q.y - pellicolaSchermo.y) / pellicolaSchermo.w);
              vec2 b = smoothstep(0.0, 0.02, uv) * smoothstep(0.0, 0.02, 1.0 - uv);
              if (b.x * b.y <= 0.0) continue;
              // il film letto sfumato: raggi morbidi, non righe da laser (il proprietario)
              vec3 film = mix(vec3(1.0), texture2D(pellicolaMappa, uv, 4.0).rgb * 2.0, pellicolaSu);
              somma += film * (b.x * b.y / (dot(d, d) + 0.4));
            }
            diffuseColor.rgb = diffuse * somma * passo * fascioForza;
          }`
        );
    };
    const m = new THREE.Mesh(g, mat);
    m.name = 'fascio_proiettore';
    m.userData.uniformi = pellicola; // per le prove dalla console (film, forza)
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
  pellicola.pellicolaMappa.value = lensTexture;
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
    lastTick = 0,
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
    // colore della scena, schiarito (la luce del proiettore è bianca); la forza segue la luminosità dell'immagine:
    // scene scure fascio debole, scene chiare forte (13 dicembre 2026, il proprietario)
    const k = 0.2 + 1.6 * lum;
    beamTarget.setRGB(
      (0.55 + (0.45 * r) / (255 * n)) * k,
      (0.55 + (0.45 * g) / (255 * n)) * k,
      (0.55 + (0.45 * b) / (255 * n)) * k
    );
    lensTexture.needsUpdate = true;
  }
  // vicino: nel cinema o davanti alla porta (lobby3d.js). Da più lontano la tenda è chiusa e il fascio non si vede: il film non
  // si copia, costa
  function projectorTick(now, vicino = true) {
    if (!filmOn) {
      kit.loc.last = 0;
      return;
    }
    kit.locandinaTick(now);
    if (vicino && now - lastSample > 100) {
      lastSample = now;
      if (filmVideo && filmReadable && filmVideo.readyState >= 2) {
        try {
          sampleFilm();
        } catch {
          filmReadable = false;
          lensScreen.visible = false;
        }
      } else if (now > nextFlicker) {
        // senza video leggibile (YouTube, canali di altri siti): luce calda che cambia piano, ogni 2-5 secondi
        nextFlicker = now + 2000 + Math.random() * 3000;
        const k = 0.75 + Math.random() * 0.35;
        beamTarget.setRGB(k, k * 0.93, k * 0.84);
      }
    }
    // passaggi morbidi (circa un quarto di secondo), uguali a ogni ritmo di fotogrammi; niente più tremolio a caso a
    // ogni fotogramma, che faceva lampeggiare il fascio (13 dicembre 2026, il proprietario)
    const dt = lastTick ? Math.min(0.1, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    beamNow.lerp(beamTarget, 1 - Math.exp(-dt * (filmReadable ? 8 : 1.5)));
    // col film leggibile i colori li dà il fotogramma, raggio per raggio: il materiale porta solo la forza
    pellicola.pellicolaSu.value = filmReadable ? 1 : 0;
    if (filmReadable)
      beam.material.color.setScalar(0.2126 * beamNow.r + 0.7152 * beamNow.g + 0.0722 * beamNow.b);
    else beam.material.color.copy(beamNow);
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
  nuovoCaricatore().load(new URL('models/proiettore.glb', import.meta.url).href, gltf => {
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
    // per la luce dello schermo sulla sala (luci-calcolate.js): accesa col film, col colore del fascio
    get luceSchermo() {
      return { acceso: filmOn, colore: beamNow };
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
