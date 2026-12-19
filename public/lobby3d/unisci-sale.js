// Pezzi fermi delle sale uniti per materiale (19 dicembre 2026, giro 2 delle prestazioni, docs/prestazioni.md).
// Ogni pezzo costa un disegno al processore: nell'anteprima, unendo i pezzi fermi della stessa sala con lo stesso
// materiale, i disegni dei pezzi fermi scendono da 2.147 a circa 1.320. Si uniscono solo i pezzi che le luci calcolate
// considerano fermi (pezziDaCuocere in luci-calcolate.js: i pezzi che si muovono sono già esclusi sala per sala, se no
// si porterebbero dietro la luce del posto dove erano nel calcolo), a riquadri di 4 m: così three.js e le porte come
// finestre (portali.js) continuano a scartare quello che non si vede.
// I pezzi uniti escono dalla scena ma non si buttano: si guardano ogni mezzo secondo e, se qualcuno li tocca (li sposta,
// li nasconde, cambia il materiale o la forma, o si muove o si nasconde un gruppo sopra di loro), l'unione dove stavano
// si scioglie e tornano al loro posto come prima, e quel pezzo non si unisce più. Si scioglie tutto anche quando
// arrivano le luci calcolate (cambio di grafica dalla Bassa): cambiano forma e materiale dei pezzi (luci-calcolate.js).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';

const FERMO = THREE.Object3D.prototype.onBeforeRender;
const CELLA = 4; // m
const scatola = new THREE.Box3();
const centro = new THREE.Vector3();
const mai = new WeakSet(); // pezzi toccati dopo l'unione: non si uniscono più

// per le prove (anteprima/_prova-misure.html?nonunire): niente unioni, per confrontare le immagini
const spento = () => typeof location !== 'undefined' && /[?&]nonunire\b/.test(location.search);

// la firma di quello che conta per tenere insieme due pezzi: materiale, attributi della forma, ordine di disegno
function firma(o) {
  const g = o.geometry;
  const attr = Object.keys(g.attributes)
    .sort()
    .map(k => {
      const a = g.attributes[k];
      return a.isInterleavedBufferAttribute ? null : k + a.itemSize + a.array.constructor.name + a.normalized;
    });
  if (attr.includes(null) || Object.keys(g.morphAttributes).length) return null;
  scatola.setFromObject(o).getCenter(centro);
  return [
    o.material.uuid,
    g.index ? 'i' : 'n',
    o.renderOrder,
    o.castShadow,
    o.receiveShadow,
    Math.floor(centro.x / CELLA),
    Math.floor(centro.z / CELLA),
    ...attr
  ].join('|');
}

// i genitori e quanto pesano: per accorgersi se un gruppo sopra il pezzo si muove o si nasconde
function catena(o) {
  const out = [];
  for (let p = o.parent; p; p = p.parent) out.push({ p, m: p.matrixWorld.clone() });
  return out;
}

export function creaUnione(scene, nome = '') {
  const lotti = []; // { pezzo: la mesh unita, membri: [{ o, genitore, posto, mat, geo, ver, pos, rot, sca, sopra }] }
  const uniti = new WeakMap(); // pezzo di prima -> lotto

  const versione = g => Object.values(g.attributes).reduce((a, x) => a + (x.version || 0), g.index?.version || 0);

  // si può unire: in vista, un materiale solo, niente disegno suo, al livello normale (non scartato da stanza-chiusa)
  function adatto(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.parent) return false;
    if (mai.has(o) || uniti.has(o) || o.userData.unione || o.morphTargetInfluences || o.onBeforeRender !== FERMO)
      return false;
    if (o.layers.mask !== 1 && o.layers.mask !== 8) return false; // 8: scartato dalle porte, si rimette da solo
    if (!o.frustumCulled || o.material.transparent || o.material.transmission > 0) return false;
    for (let p = o; p; p = p.parent) if (!p.visible || p.userData.nonUnire) return false;
    return o.matrixWorld.determinant() > 0; // specchiato: le facce girerebbero al contrario
  }

  // pezzi: candidati (fermi). Restituisce quanti disegni ha tolto
  function unisci(pezzi) {
    if (spento()) return 0;
    scene.updateMatrixWorld(true);
    const mucchi = new Map();
    for (const o of pezzi) {
      if (!adatto(o)) continue;
      const f = firma(o);
      if (!f) continue;
      if (!mucchi.has(f)) mucchi.set(f, []);
      mucchi.get(f).push(o);
    }
    let tolti = 0;
    for (const lista of mucchi.values()) {
      if (lista.length < 2) continue;
      const forma = mergeGeometries(
        lista.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)),
        false
      );
      if (!forma) continue;
      forma.computeBoundingSphere();
      const primo = lista[0];
      const pezzo = new THREE.Mesh(forma, primo.material);
      pezzo.name = 'uniti_' + nome + '_' + (primo.material.name || primo.name);
      pezzo.userData.unione = true;
      pezzo.renderOrder = primo.renderOrder;
      pezzo.castShadow = primo.castShadow;
      pezzo.receiveShadow = primo.receiveShadow;
      pezzo.matrixAutoUpdate = false;
      const lotto = { pezzo, membri: [] };
      for (const o of lista) {
        const genitore = o.parent;
        lotto.membri.push({
          o,
          genitore,
          mat: o.material,
          geo: o.geometry,
          ver: versione(o.geometry),
          pos: o.position.clone(),
          rot: o.quaternion.clone(),
          sca: o.scale.clone(),
          sopra: catena(o)
        });
        genitore.remove(o);
        uniti.set(o, lotto);
      }
      scene.add(pezzo);
      lotti.push(lotto);
      // le forme di prima non servono più alla scheda video (se un altro pezzo le usa ancora, three.js le rimanda da sé;
      // tornando al loro posto si rimandano anche loro)
      for (const o of lista) o.geometry.dispose();
      tolti += lista.length - 1;
    }
    return tolti;
  }

  function sciogli(lotto) {
    const i = lotti.indexOf(lotto);
    if (i < 0) return;
    lotti.splice(i, 1);
    lotto.pezzo.removeFromParent();
    lotto.pezzo.geometry.dispose();
    for (const { o, genitore } of lotto.membri) {
      uniti.delete(o);
      if (!o.parent) genitore.add(o);
    }
  }
  const sciogliTutto = () => [...lotti].forEach(sciogli);

  // qualcuno ha toccato un pezzo unito (o un gruppo sopra di lui)?
  function toccato(x) {
    const { o } = x;
    if (o.parent || !o.visible || o.material !== x.mat || o.geometry !== x.geo || versione(o.geometry) !== x.ver)
      return true;
    if (!o.position.equals(x.pos) || !o.quaternion.equals(x.rot) || !o.scale.equals(x.sca)) return true;
    for (const { p, m } of x.sopra) if (!p.visible || !p.matrixWorld.equals(m)) return true;
    // il gruppo sopra non è più nella scena (tolto dal codice): il pezzo andava via con lui
    let p = x.genitore;
    while (p.parent) p = p.parent;
    return p !== scene;
  }
  function controlla() {
    for (const lotto of [...lotti]) {
      const via = lotto.membri.filter(toccato);
      if (!via.length) continue;
      for (const { o } of via) mai.add(o);
      sciogli(lotto);
    }
  }
  // per il confronto delle immagini (anteprima/_prova-misure.html?confronta): prima = i pezzi di prima al loro posto e
  // quelli uniti nascosti, nello stesso istante; poi si torna indietro prima che controlla() li veda
  function confronto(prima) {
    for (const { pezzo, membri } of lotti) {
      pezzo.visible = !prima;
      for (const { o, genitore } of membri) prima ? genitore.add(o) : o.removeFromParent();
    }
  }
  return {
    unisci,
    sciogliTutto,
    controlla,
    confronto,
    unito: o => uniti.has(o),
    get membri() {
      return lotti.flatMap(l => l.membri.map(m => m.o)); // per le prove dalla console
    },
    get disegniTolti() {
      return lotti.reduce((a, l) => a + l.membri.length - 1, 0);
    },
    get lotti() {
      return lotti.length;
    }
  };
}
