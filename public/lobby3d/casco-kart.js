// Sbinno Kart in sala biliardo (docs/kart.md, «Il posto nella Lobby 3D»; richiesta del proprietario, 24 dicembre 2026):
// sulla parete di fronte alle freccette, tra l'«8» al neon (accanto a «Biliardo») e il jukebox, un casco appeso con l'insegna al neon sopra.
// Avvicinandosi compare il tasto, che apre la scelta «Da solo» / «Online» (menu-gioco.js). Il casco viene da Blender
// (blender/casco_kart_build.py): muro su z = 0, davanti verso +z, altezze vere da terra.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { canvasTex } from './textures.js?v=0545bdbd8d';

export const POSTO_CASCO = { x: 15.8, z: -6 };

export function buildCascoKart({ app, plane, scene, solid, spots }) {
  const { x, z } = POSTO_CASCO;
  const root = new THREE.Group();
  root.name = 'casco-kart';
  root.position.set(x, 0, z);
  scene.add(root);
  nuovoCaricatore().load(new URL('models/casco-kart.glb', import.meta.url).href, gltf => {
    gltf.scene.traverse(o => {
      // resta con la luce del gioco, fuori dalle luci calcolate della sala (come il bersaglio delle freccette)
      if (o.isMesh) o.userData.mobile = true;
    });
    root.add(gltf.scene);
  });
  // insegna al neon su due righe
  const scritta = canvasTex(1024, 512, g => {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [testo, y, px] of [
      ['SBINNO', 150, 190],
      ['KART', 355, 215]
    ]) {
      g.font = `italic 900 ${px}px "Arial Black", Arial, sans-serif`;
      g.globalAlpha = 1;
      g.shadowColor = '#12b8ff';
      g.fillStyle = '#0a7fc4';
      g.shadowBlur = 46;
      g.fillText(testo, 512, y);
      g.fillText(testo, 512, y);
      g.shadowBlur = 10;
      // il tubo acceso: un filo chiaro dentro le lettere, il resto tiene il colore
      g.strokeStyle = '#eafcff';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      g.globalAlpha = 0.95;
      g.strokeText(testo, 512, y);
    }
  });
  plane(
    1.72,
    0.86,
    new THREE.MeshBasicMaterial({
      map: scritta,
      transparent: true,
      depthWrite: false,
      color: new THREE.Color(1.7, 1.7, 1.7)
    }),
    x,
    2.62,
    z + 0.012
  ).name = 'insegna_kart';
  // il casco sporge 65 cm: non ci si passa dentro
  solid(x - 0.3, x + 0.3, z, z + 0.66);
  // app.games: i giochi visibili nella pagina Giochi (le pagine di prova non ce l'hanno)
  if (!app.games || app.games().includes('sbinno-kart'))
    spots.push({
      x,
      z: z + 0.35,
      hx: 0.35,
      hz: 0.35,
      pad: 0.95,
      label: 'Sbinno Kart',
      key: 'sbinno-kart',
      where: 'Sala biliardo',
      gratis: true, // da soli e online non costa niente (scelta del proprietario)
      act: () => app.open('sbinno-kart')
    });
}
