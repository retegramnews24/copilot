// Funzioni prima scritte uguali in vending.js, hotdog.js, popcorn.js, gettoni.js (docs/pulizia-codice.md, tappa 14.27).
import * as THREE from 'three';

export function piece(gltf, name) {
  const o = gltf.scene.getObjectByName(name);
  return o ? o.clone(true) : new THREE.Group();
}

// prima uguali in vending.js, hotdog.js, popcorn.js
export function setMaterial(obj, fn) {
  obj.traverse(o => {
    if (o.isMesh) o.material = fn(o.material) || o.material;
  });
}

// prima uguali in hotdog.js, popcorn.js
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = false;
  return t;
}

// prima uguali in hotdog.js, gettoni.js
export function fitFont(g, text, max, size, family = '"Arial Black", Arial, sans-serif') {
  g.font = 'bold ' + size + 'px ' + family;
  while (g.measureText(text).width > max && size > 10) g.font = 'bold ' + --size + 'px ' + family;
}
