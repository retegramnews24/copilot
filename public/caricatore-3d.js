// Caricatore dei modelli 3D compressi (docs/prestazioni.md, «Compressione»): forme compresse con Draco (o meshopt) e
// immagini in KTX2 (Basis), che salgono sulla scheda video già compresse (meno memoria sul telefono, niente pausa per
// decodificarle). I decodificatori sono quelli di three.js 170 (vendor/three/addons). I modelli non compressi si
// caricano come prima. Le immagini KTX2 vanno trasformate nel formato che capisce la scheda video di questo telefono:
// preparaDecodificatori(renderer) lo chiede al disegnatore; se un modello arriva prima (personaggio.js si carica appena
// importato), lo si chiede a una tela WebGL di passaggio, subito liberata.
import { nellaVita } from './vita.js?v=d8b7afe642';
import { GLTFLoader } from './vendor/three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from './vendor/three/addons/loaders/KTX2Loader.js';
import { DRACOLoader } from './vendor/three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from './vendor/three/addons/libs/meshopt_decoder.module.js';

const ktx2 = new KTX2Loader().setTranscoderPath(new URL('./vendor/three/addons/libs/basis/', import.meta.url).href);
const draco = new DRACOLoader().setDecoderPath(new URL('./vendor/three/addons/libs/draco/gltf/', import.meta.url).href);
let pronto = false;

export function preparaDecodificatori(renderer) {
  if (pronto) return;
  try {
    if (!renderer) {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return;
      renderer = { extensions: { has: n => !!gl.getExtension(n), get: n => gl.getExtension(n) } };
      ktx2.detectSupport(renderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } else ktx2.detectSupport(renderer);
    pronto = true;
  } catch {
    /* senza WebGL i modelli non si disegnano comunque */
  }
}

export function nuovoCaricatore() {
  preparaDecodificatori();
  const caricatore = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
  // nella Lobby 3D quello che si costruisce all'arrivo del modello si annota nella sua vita (vita.js); altrove non cambia
  const carica = caricatore.load;
  caricatore.load = (url, pronto, ...altro) => carica.call(caricatore, url, nellaVita(pronto), ...altro);
  return caricatore;
}
