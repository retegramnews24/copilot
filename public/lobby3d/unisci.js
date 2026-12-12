// Pezzi fermi uniti per materiale (12 dicembre 2026 notte, docs/prestazioni.md, proposta 5). Ogni pezzo costa un
// disegno al processore, anche piccolissimo: in sala giochi, con la Alta su Telegram per computer, il limite erano i
// 1.445 disegni a fotogramma (il calcio balilla da solo 311: 22 omini di 6 pezzi, aste con scanalature e paracolpi).
// Qui i pezzi sotto un gruppo che non si muovono tra loro diventano un pezzo solo per materiale, nelle coordinate del
// gruppo: il gruppo si muove come prima e si disegna con un disegno per materiale.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';

const FERMO = THREE.Object3D.prototype.onBeforeRender;

// gruppo: dove si attaccano i pezzi uniti. solo: i pezzi da considerare (se no tutti quelli sotto il gruppo);
// tranne(o): i pezzi da lasciare come sono (che si muovono da soli, cambiano materiale, si nascondono, si cercano per
// nome); lascia: oggetti da lasciare come sono con tutto quello che portano sopra (una ruota che gira, una poltrona
// girevole, il panno che si tocca). Restituisce quanti disegni ha tolto.
export function unisciPerMateriale(gruppo, { solo = null, tranne = () => false, lascia = [] } = {}) {
  gruppo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(gruppo.matrixWorld).invert();
  const mucchi = new Map();
  const via = new Set(lascia.filter(Boolean));
  const vedi = o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || tranne(o)) return;
    // in vista lui e i genitori fino al gruppo, nessuno da lasciare; niente forme che si piegano o pezzi con un
    // disegno tutto loro
    for (let p = o; p && p !== gruppo; p = p.parent) if (!p.visible || via.has(p)) return;
    if (o.morphTargetInfluences || o.onBeforeRender !== FERMO) return;
    const g = o.geometry,
      m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (m.determinant() < 0) return; // specchiato: le facce girerebbero al contrario
    const attr = Object.keys(g.attributes)
      .sort()
      .map(k => {
        const a = g.attributes[k];
        return a.isInterleavedBufferAttribute
          ? null
          : k + a.itemSize + a.array.constructor.name + a.normalized;
      });
    if (attr.includes(null) || Object.keys(g.morphAttributes).length) return;
    const firma = [o.material.uuid, g.index ? 'i' : 'n', o.renderOrder, o.frustumCulled, ...attr].join('|');
    if (!mucchi.has(firma)) mucchi.set(firma, []);
    mucchi.get(firma).push({ o, m });
  };
  if (solo) solo.forEach(vedi);
  else gruppo.traverse(o => o !== gruppo && vedi(o));
  let tolti = 0;
  for (const lista of mucchi.values()) {
    if (lista.length < 2) continue;
    const unita = mergeGeometries(
      lista.map(({ o, m }) => o.geometry.clone().applyMatrix4(m)),
      false
    );
    if (!unita) continue;
    const primo = lista[0].o,
      pezzo = new THREE.Mesh(unita, primo.material);
    pezzo.name = 'uniti_' + (primo.material.name || primo.name);
    pezzo.renderOrder = primo.renderOrder;
    pezzo.castShadow = primo.castShadow;
    pezzo.receiveShadow = primo.receiveShadow;
    pezzo.frustumCulled = primo.frustumCulled;
    gruppo.add(pezzo);
    for (const { o } of lista) o.removeFromParent();
    tolti += lista.length - 1;
  }
  return tolti;
}
