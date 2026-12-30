// Binotto GT: i colori che luci.js si annota nei materiali reggono la copia del materiale. L'ombra finta sotto l'auto
// (modelli.js) è una copia: col colore rotto diventava un rettangolo nero dietro l'auto.
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve: (nome, contesto, avanti) =>
    avanti(
      nome === 'three' ? new URL('../public/vendor/three/three.module.min.js', import.meta.url).href : nome,
      contesto
    )
});
const THREE = await import('three');

// quel poco di pagina che serve ai disegni su canvas
const penna = new Proxy({}, { get: () => () => penna, set: () => true });
globalThis.document ??= { createElement: () => ({ getContext: () => penna }) };
const { creaLuci } = await import('../public/binotto-gt/luci.js');

function scena(materiale) {
  const s = new THREE.Scene();
  s.fog = new THREE.Fog(0xffffff, 1, 2);
  s.add(new THREE.HemisphereLight(), new THREE.DirectionalLight());
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(), materiale));
  return s;
}

test('un materiale copiato dopo il passaggio delle luci tiene il suo colore', () => {
  const luci = creaLuci({
      shadowMap: {},
      compile() {},
      coordinateSystem: THREE.WebGLCoordinateSystem,
      capabilities: { getMaxAnisotropy: () => 1 }
    }),
    primo = new THREE.MeshBasicMaterial({ color: 0xcc8844 }),
    atteso = primo.color.toArray();
  luci.metti({ livello: 'basso' });
  luci.monta(scena(primo));
  const copia = primo.clone();
  luci.monta(scena(copia));
  copia.color
    .toArray()
    .forEach((v, i) => assert.ok(Math.abs(v - atteso[i]) < 1e-6, String(copia.color.toArray())));
});
