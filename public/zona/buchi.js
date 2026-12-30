// Zona Operativa: i buchi dei proiettili sui muri, tutti in un disegno solo (prima ognuno era un pezzo a sé, fino a 100
// disegni; docs/prestazioni.md, «Giro 6 dell'Area 16»). Li usano la partita sul deserto e il poligono di tiro.
import * as THREE from 'three';

// quanti: oltre, il buco nuovo prende il posto del più vecchio
export function creaBuchi(scene, quanti) {
  const buchi = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.025, 8),
    new THREE.MeshBasicMaterial({
      color: 0x141210,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4
    }),
    quanti
  );
  buchi.count = 0;
  buchi.frustumCulled = false;
  scene.add(buchi);
  const posto = new THREE.Object3D(),
    verso = new THREE.Vector3();
  let prossimo = 0;
  // point: dove è finito il colpo (Vector3); box: la scatola del muro { min, max }
  return function buco(point, box) {
    // la faccia colpita è quella più vicina al punto
    let vicina = Infinity;
    ['x', 'y', 'z'].forEach((asse, i) => {
      for (const [lato, segno] of [
        [box.min[i], -1],
        [box.max[i], 1]
      ]) {
        const d = Math.abs(point[asse] - lato);
        if (d < vicina) ((vicina = d), verso.set(0, 0, 0).setComponent(i, segno));
      }
    });
    posto.position.copy(point).addScaledVector(verso, 0.003);
    posto.lookAt(verso.add(posto.position));
    posto.updateMatrix();
    buchi.setMatrixAt(prossimo, posto.matrix);
    buchi.instanceMatrix.needsUpdate = true;
    prossimo = (prossimo + 1) % quanti;
    buchi.count = Math.min(quanti, Math.max(buchi.count, prossimo || quanti));
  };
}
