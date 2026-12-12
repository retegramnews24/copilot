// Anteprima del personaggio nelle Impostazioni («Personaggio e pallina»; 13 dicembre 2026, richiesta del
// proprietario: «se cambi le cose che ha addosso devi cambiare l'anteprima»). È lo stesso personaggio della Lobby 3D
// (personaggio.js: modello, capi del guardaroba, colori), visto di tre quarti; trascinando col dito o col mouse gira
// su sé stesso. Si ridisegna solo quando cambia qualcosa o lo si gira: nessun disegno continuo. avatar-figure.js lo
// crea quando la figurina diventa visibile; finché il modello non è arrivato (o se la grafica 3D non c'è) resta il
// disegno piatto di prima.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/three/addons/environments/RoomEnvironment.js';
import { makeCharacter, setLook } from './personaggio/personaggio.js?v=c9e924cead';

// box: il riquadro della figurina. Restituisce (quando il modello è pronto) { aggiorna(look) }, o null
export function creaAnteprima(box, look) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return Promise.resolve(null);
  }
  // come la Lobby 3D: colori dello schermo, resa «da cinema», luce d'ambiente di una stanza
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pm.dispose();
  scene.add(new THREE.HemisphereLight('#fff6ea', '#3a3440', 1.3));
  const sole = new THREE.DirectionalLight('#ffffff', 2.2);
  sole.position.set(-1.6, 3.2, -3);
  scene.add(sole);
  // il personaggio guarda verso -z: la telecamera sta davanti, all'altezza del petto, e lo prende tutto (cappelli compresi)
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0, 1.08, -5.3);
  camera.lookAt(0, 1.03, 0);
  const c = makeCharacter(look);
  c.senzaSmoking = true; // lo smoking è solo per chi sta nella sala poker (smoking.js)
  scene.add(c.root);
  let giro = -0.5, // tre quarti
    chiesto = false;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Personaggio Binottoland: trascina per girarlo');
  function disegna() {
    chiesto = false;
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    const misura = renderer.getSize(new THREE.Vector2());
    if (misura.x !== w || misura.y !== h) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    c.root.rotation.y = giro;
    renderer.render(scene, camera);
  }
  const ridisegna = () => {
    if (!chiesto) {
      chiesto = true;
      requestAnimationFrame(disegna);
    }
  };
  // girare col dito o col mouse (in verticale la pagina scorre: touch-action nel CSS)
  let presa = null;
  canvas.addEventListener('pointerdown', e => {
    presa = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (presa == null) return;
    giro += (e.clientX - presa) * 0.012;
    presa = e.clientX;
    ridisegna();
  });
  for (const tipo of ['pointerup', 'pointercancel']) canvas.addEventListener(tipo, () => (presa = null));
  new ResizeObserver(ridisegna).observe(box);
  const api = {
    aggiorna(nuovo) {
      setLook(c, nuovo);
      ridisegna();
    }
  };
  // il modello arriva quando arriva (personaggio.js): pronto quando il personaggio ha i suoi materiali
  return new Promise(pronto => {
    const da = performance.now();
    const aspetta = () => {
      if (Object.keys(c.mats).length) {
        box.replaceChildren(canvas);
        disegna();
        pronto(api);
      } else if (performance.now() - da < 20000) setTimeout(aspetta, 100);
      else pronto(null);
    };
    aspetta();
  });
}
