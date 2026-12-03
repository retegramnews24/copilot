// Funzioni prima scritte uguali in table-cards.js, table-scarabeo.js (docs/pulizia-codice.md, tappa 14.27).
import * as THREE from 'three';

export function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false; // come le texture del glb: v = 0 in alto
  t.anisotropy = 4;
  return t;
}
