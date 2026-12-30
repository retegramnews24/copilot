// Pezzi uguali del poligono di tiro (zona.js) e della partita online (online.js): impostazioni salvate, tasti del
// telefono, caricamento dei modelli, misura della finestra e lente del Ruggito (docs/pulizia-codice.md, 15.9 D).
// La pagina carica sempre uno solo dei due file (main.js), quindi le impostazioni sono una sola copia.
import * as THREE from 'three';

export const $ = id => document.getElementById(id);

// Le scritte a schermo si aggiornano a ogni fotogramma: si toccano solo quando cambiano davvero (vedi.js; per l'HTML si
// ricorda l'ultimo scritto, che nessun altro cambia)
const scritto = new Map();
export function html(id, testo) {
  if (scritto.get(id) === testo) return;
  scritto.set(id, testo);
  $(id).innerHTML = testo;
}
// i quattro trattini del mirino, larghi quanto la dispersione
let largo = null;
export function mirino(gap) {
  if (gap === largo) return;
  largo = gap;
  $('m-s').style.left = -gap - 8 + 'px';
  $('m-d').style.left = gap + 'px';
  $('m-a').style.top = -gap - 8 + 'px';
  $('m-b').style.top = gap + 'px';
}

const SETTINGS_KEY = 'zona-impostazioni';
export const settings = (() => {
  try {
    return { sens: 1, volume: 0.8, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { sens: 1, volume: 0.8 };
  }
})();
export const saveSettings = () => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
};

// i tasti del telefono per controls.js
export function uiRefs() {
  return {
    touch: $('tocco'),
    stickBase: $('levetta'),
    stickKnob: $('levetta').firstElementChild,
    btnFire: $('t-spara'),
    btnAim: $('t-mira'),
    btnReload: $('t-ricarica'),
    btnJump: $('t-salta'),
    btnCrouch: $('t-giu'),
    btnSwitch: $('t-arma'),
    btnTake: $('t-prendi')
  };
}

// differenza tra due angoli, tra -π e π
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// un modello di public/zona/models/, con la percentuale nella scritta di caricamento
export const createLoad = loader => name =>
  new Promise((ok, ko) =>
    loader.load(
      new URL('models/' + name, import.meta.url).href,
      ok,
      e => {
        if (e.total)
          $('caricamento-testo').textContent =
            'Carico ' + name.replace('.glb', '') + '… ' + Math.round((e.loaded / e.total) * 100) + '%';
      },
      ko
    )
  );

// finestra e lente: vm() è il modello delle braccia (null finché non è caricato)
export function createView({ renderer, camera, scene, vm }) {
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    vm()?.setAspect(camera.aspect);
  }
  // Ruggito mirando: dentro la finestrella del mirino la scena ingrandita ×1,5 (solo quel rettangolo dello schermo)
  const lensCam = new THREE.PerspectiveCamera();
  function drawLens() {
    const r = vm().lensRect(innerWidth, innerHeight);
    if (!r) return;
    lensCam.copy(camera);
    lensCam.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / 1.5)
    );
    lensCam.updateProjectionMatrix();
    renderer.setScissorTest(true);
    renderer.setScissor(r.x, r.y, r.w, r.h);
    renderer.clear();
    renderer.render(scene, lensCam);
    renderer.setScissorTest(false);
  }
  return { resize, drawLens };
}
