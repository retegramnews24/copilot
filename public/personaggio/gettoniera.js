// Gettoniera: il gettone a parte (`gettone`) che scivola dentro la fessura e la luce della fessura (`fessura_luce`).
// Sulla porta della Zona Operativa è la porta delle monete dei cabinati (blender/gettoniera_zona.blend →
// models/gettoniera.glb). Se il modello li ha, fa anche il display (`display_gettoniera`), l'anello della fessura
// (`anello_fessura`: rosso chiusa, verde aperta), la lampadina (`lampada_cupola`) e i LED a pixel (`lucina`) della
// gettoniera da luna park (blender/gettoniera_lunapark.blend, per le attrazioni del Lunapark).
import * as THREE from 'three';

// gruppi di LED (v della mappa `lucina`): cornice della cassetta, bordo della piastra, fascia della cupola
const GROUPS = [0, 1 / 3, 2 / 3];

function canvasTexture(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // le UV del glTF hanno l'origine in alto
  return tex;
}

// gltf: il modello (o { scene: un oggetto già in scena }); label: cosa dice il display a porta aperta
export function createCoinSlot(gltf, { label = 'ZONA OPERATIVA' } = {}) {
  const root = gltf.scene;
  let coin = root.getObjectByName('gettone');
  if (!coin) root.traverse(o => (coin ||= o.name.endsWith('_gettone') ? o : null));
  const coinRest = coin ? coin.position.clone() : new THREE.Vector3();
  if (coin) coin.visible = false;

  // display: «INSERT COIN · 1 GETTONE» che lampeggia, poi «AVANTI!» a porta aperta
  const screen = canvasTexture(256, 104);
  const screenMat = new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: 0xffffff,
    emissiveMap: screen,
    emissiveIntensity: 1.4,
    roughness: 0.25
  });
  let ring = null;
  let slotLight = null;
  let lamp = null;
  const leds = [];
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.receiveShadow = true;
    const name = o.material?.name;
    if (name === 'display_gettoniera') o.material = screenMat;
    else if (name === 'anello_fessura') {
      ring = new THREE.MeshBasicMaterial({ color: '#ff2a1e' });
      o.material = ring;
    } else if (name === 'fessura_luce') {
      slotLight = new THREE.MeshBasicMaterial({ color: '#ffb048' });
      o.material = slotLight;
    } else if (name === 'lampada_cupola') {
      lamp = new THREE.MeshBasicMaterial({ color: '#ff2a1e' });
      o.material = lamp;
    } else if (name === 'lucina') {
      // un colore per vertice: ogni LED ha i suoi 4 vertici con lo stesso numero (u) e gruppo (v)
      const g = o.geometry;
      const uv = g.attributes.uv1 || g.attributes.uv;
      const colors = new Float32Array(uv.count * 3);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      o.material = new THREE.MeshBasicMaterial({ vertexColors: true });
      leds.push({ uv, colors, attr: g.attributes.color });
    }
  });

  let shown = '';
  function paint(mode, blink) {
    const key = mode + blink;
    if (key === shown) return;
    shown = key;
    const g = screen.image.getContext('2d');
    const W = screen.image.width;
    const H = screen.image.height;
    g.fillStyle = '#120202';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowBlur = 8;
    if (mode === 'open') {
      g.fillStyle = g.shadowColor = '#5dff7a';
      g.font = '900 44px "Arial Black", Arial, sans-serif';
      g.fillText('AVANTI!', W / 2, H / 2 - 8);
      g.font = 'bold 18px monospace';
      g.fillText(label, W / 2, H - 16);
    } else {
      g.fillStyle = g.shadowColor = '#ff4a2a';
      g.font = '900 34px "Arial Black", Arial, sans-serif';
      if (blink) g.fillText('INSERT COIN', W / 2, H / 2 - 12);
      g.fillStyle = g.shadowColor = '#ffc35a';
      g.font = 'bold 20px monospace';
      g.fillText('1 GETTONE', W / 2, H - 20);
    }
    screen.needsUpdate = true;
  }
  paint('idle', true);

  const color = new THREE.Color();
  let coinAt = -1; // quando è entrato l'ultimo gettone (secondi della Lobby 3D)
  return {
    root,
    // un gettone messo (da te o da un amico): si vede scivolare dentro la fessura
    insert(t) {
      coinAt = t;
    },
    // open: la porta è aperta per il gettone; reduced: niente animazioni delle luci
    update(t, open, reduced) {
      paint(open ? 'open' : 'idle', reduced || t % 1.2 < 0.75);
      if (ring) ring.color.set(open ? '#2bff5a' : '#ff2a1e');
      const since = coinAt < 0 ? 1e9 : t - coinAt;
      // gettone: compare davanti alla fessura, si avvicina e scivola dentro
      if (coin) {
        coin.visible = since < 0.9;
        if (coin.visible) {
          const k = since < 0.35 ? 0 : Math.min(1, (since - 0.35) / 0.45);
          const approach = since < 0.35 ? 1 - since / 0.35 : 0;
          coin.position.copy(coinRest);
          coin.position.z += approach * 0.08 - k * k * 0.09;
        }
      }
      if (slotLight) slotLight.color.set(since < 1.6 ? '#ffffff' : '#ffb048');
      if (lamp) lamp.color.set(open || (!reduced && t % 0.8 < 0.4) ? '#ff3a24' : '#5a0a06');
      // LED: a riposo una rincorsa calda e lenta; col gettone un arcobaleno veloce
      const party = open || since < 2;
      for (const led of leds) {
        const { uv, colors, attr } = led;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          const v = uv.getY(i);
          // la mappa del glTF ha v capovolta: il gruppo è il più vicino tra 0, 1/3, 2/3
          const grp = GROUPS.reduce(
            (b, gv, j) => (Math.abs(1 - v - gv) < Math.abs(1 - v - GROUPS[b]) ? j : b),
            0
          );
          if (reduced) color.set(party ? '#7dff9a' : '#ffd27a');
          else if (party) color.setHSL((u * 2 + t * 0.9 + grp * 0.2) % 1, 1, 0.55);
          else {
            const wave = (u * 6 - t * 1.4 + grp * 0.5) % 1;
            const lit = wave < 0 ? wave + 1 : wave;
            color.set(grp === 1 ? '#ffb02e' : '#fff0c0').multiplyScalar(lit < 0.35 ? 1.6 : 0.25);
          }
          colors[i * 3] = color.r;
          colors[i * 3 + 1] = color.g;
          colors[i * 3 + 2] = color.b;
        }
        attr.needsUpdate = true;
      }
    }
  };
}
