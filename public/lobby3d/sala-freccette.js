// L'angolo delle freccette in sala biliardo (docs/freccette.md, «Il posto nella Lobby 3D»): il modello di Blender
// (blender/freccette.blend → models/freccette.glb, compresso) sul muro sud (z 6), col bersaglio a x 17,75, tra l'angolo
// dell'arco del bowling e il quadro «Carambola» (spostato a x 14,4 in lobby3d.js). Il gioco è freccette.js.
// Il modello ha il davanti verso +z: qui è girato di mezzo giro, così guarda la stanza (−z). Le coordinate del gioco
// (freccette-volo.js: muro su z = 0, stanza verso +z, x = 0 al centro del bersaglio) sono quelle di ANGOLO.root: le
// freccette si mettono lì dentro e i conti del volo restano gli stessi della pagina di prova.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';

export const POSTO = { x: 17.75, z: 6.0 }; // centro del bersaglio sul muro
// la nicchia a doghe va da x 15,80 a 18,95 (larga 3,15 m: lo schermo è dalla parte delle x piccole) e sporge 13 cm
// con l'anello di luce
export const NICCHIA = { x0: POSTO.x - 1.95, x1: POSTO.x + 1.2, fondo: 0.13 };
// root: il gruppo del modello; schermo: la tela dello schermo automatico (CanvasTexture); freccia: la freccia di
// Blender da copiare (non in scena); pronto: modello arrivato
export const ANGOLO = { root: null, schermo: null, freccia: null, pronto: false };

export function buildFreccette({ scene, solid }) {
  const root = new THREE.Group();
  root.name = 'freccette';
  root.position.set(POSTO.x, 0, POSTO.z);
  root.rotation.y = Math.PI;
  scene.add(root);
  root.updateMatrixWorld(true);
  ANGOLO.root = root;
  // non ci si passa dentro: la nicchia con l'anello di luce davanti
  solid(NICCHIA.x0, NICCHIA.x1, POSTO.z - NICCHIA.fondo, POSTO.z);
  // lo schermo: una tela che disegna freccette.js
  const tela = document.createElement('canvas');
  tela.width = 1280;
  tela.height = 720;
  const tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // le UV dello schermo vanno da 0 a 1 come in Blender
  tex.anisotropy = 4;
  ANGOLO.schermo = tex;
  nuovoCaricatore().load(new URL('models/freccette.glb', import.meta.url).href, gltf => {
    const m = gltf.scene;
    m.traverse(o => {
      if (o.name === 'freccia') ANGOLO.freccia = o;
      if (!o.isMesh) return;
      // il bersaglio e il suo anello restano con la luce del gioco, fuori dalle luci calcolate (luci-calcolate.js
      // salta i pezzi «mobile»): nel calcolo stava dentro l'anello di luce, la sala gli dava pochissima luce e con
      // Media e Alta veniva nero (19 dicembre 2026, foto del proprietario dall'app)
      if (/^(bersaglio|contorno|luce_anello|telecamere)/.test(o.name)) o.userData.mobile = true;
      // gomma e guscio dell'anello di luce: neri opachi (nel modello hanno un filo di vernice che luccica troppo)
      for (const mat of [].concat(o.material))
        if (/freccette_contorno|freccette_nero_opaco/.test(mat.name))
          Object.assign(mat, { roughness: 0.92, metalness: 0, envMapIntensity: 0.3 });
      if (o.name === 'tabellone_schermo')
        o.material = new THREE.MeshBasicMaterial({
          map: tex,
          toneMapped: false,
          side: THREE.DoubleSide, // nel modello la faccia guarda il muro: si vede dal retro (le UV sono già giuste)
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        });
    });
    ANGOLO.freccia?.removeFromParent();
    root.add(m);
    ANGOLO.pronto = true;
  });
  return ANGOLO;
}
