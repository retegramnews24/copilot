// Luci del Lunapark che illuminano davvero (richiesta del proprietario: «studiamo tutte le luci e accendiamo»;
// docs/lunapark.md, «Luci»). Le lampade si trovano nel modello: le teste luminose (materiale `lucina`) di lampioni dei
// viali, della città, del lungomare e del vialetto, e le lucine di chioschi e giochi. Per ognuna:
// - una pozza di luce calda sul pavimento sotto (un disco con la sfumatura, tutte insieme in un solo InstancedMesh:
//   leggero anche sul telefono);
// - un alone attorno alla testa;
// e sulle 6 lampade più vicine a te una luce vera (PointLight) che illumina persone, giostre e muri; le luci vere si
// spostano mentre cammini, accendendosi e spegnendosi piano.
import * as THREE from 'three';

// oggetto -> altezza minima della testa (per non prendere le lucine basse) e colore della luce
const SOURCES = [
  ['viali_lampioni', 4.0, '#ffd59a', 1],
  ['citta_lampioni', 5.0, '#ffcf8a', 1.2],
  ['lungomare_arredo', 4.0, '#ffd59a', 1],
  ['vialetto', 4.0, '#ffd59a', 0.8],
  ['chiosco_crepes', 2.0, '#ffe2b0', 0.8],
  ['chiosco_gelati', 2.0, '#ffe2b0', 0.8],
  ['chiosco_granite', 2.0, '#ffe2b0', 0.8],
  ['chiosco_zucchero', 2.0, '#ffd0e8', 0.8],
  ['gioco_lancio_anelli', 2.0, '#ffe2b0', 0.8],
  ['gioco_pesca_paperelle', 2.0, '#ffe2b0', 0.8],
  ['gioco_tiro_a_segno', 2.0, '#ffe2b0', 0.8],
  ['gioco_pugno_forte', 2.0, '#ffe2b0', 0.7]
];
const REAL = 6; // luci vere

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  r.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeLuci(scene, park, walkable) {
  park.updateMatrixWorld(true);
  const lamps = [];
  const v = new THREE.Vector3();
  for (const [name, minY, color, k] of SOURCES) {
    const o = park.getObjectByName(name);
    if (!o) continue;
    // le teste: i vertici del materiale `lucina` sopra minY, raccolti a gruppi di 2 m
    const cells = new Map();
    o.traverse(m => {
      if (!m.isMesh || m.material?.name !== 'lucina') return;
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        if (v.y < minY) continue;
        const key = Math.round(v.x / 2) + ',' + Math.round(v.z / 2);
        const c = cells.get(key) || { x: 0, y: 0, z: 0, n: 0 };
        c.x += v.x;
        c.y += v.y;
        c.z += v.z;
        c.n++;
        cells.set(key, c);
      }
    });
    // gruppi vicini (meno di 2,5 m) diventano una lampada sola
    const list = [...cells.values()].map(c => new THREE.Vector3(c.x / c.n, c.y / c.n, c.z / c.n));
    const merged = [];
    for (const p of list) {
      const near = merged.find(q => Math.hypot(q.p.x - p.x, q.p.z - p.z) < 2.5);
      if (near) {
        near.p.lerp(p, 1 / ++near.n);
      } else merged.push({ p: p.clone(), n: 1 });
    }
    for (const { p } of merged) lamps.push({ p, color: new THREE.Color(color), k });
  }
  // il pavimento sotto ogni lampada
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  for (const l of lamps) {
    ray.set(new THREE.Vector3(l.p.x, l.p.y - 0.5, l.p.z), down);
    ray.far = 12;
    const hit = ray.intersectObjects(walkable, true)[0];
    l.ground = hit ? hit.point.y : 0;
  }
  const tex = glowTexture();
  // pozze di luce
  const poolMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, opacity: 0.32, vertexColors: false });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, lamps.length);
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  lamps.forEach((l, i) => {
    const r = Math.min(6, 2 + (l.p.y - l.ground) * 0.8) * l.k;
    M.compose(new THREE.Vector3(l.p.x, l.ground + 0.06, l.p.z), q, new THREE.Vector3(r * 2, 1, r * 2));
    pools.setMatrixAt(i, M);
    pools.setColorAt(i, l.color.clone().multiplyScalar(0.8));
  });
  pools.renderOrder = 2;
  scene.add(pools);
  // aloni attorno alle teste
  const pos = new Float32Array(lamps.length * 3);
  const col = new Float32Array(lamps.length * 3);
  lamps.forEach((l, i) => {
    pos.set([l.p.x, l.p.y, l.p.z], i * 3);
    col.set([l.color.r, l.color.g, l.color.b], i * 3);
  });
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const halos = new THREE.Points(hg, new THREE.PointsMaterial({ size: 2.2, map: tex, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  scene.add(halos);
  // le luci vere, sulle lampade più vicine
  const real = [];
  for (let i = 0; i < REAL; i++) {
    const l = new THREE.PointLight('#ffd59a', 0, 16, 1.6);
    l.userData = { lamp: -1, want: -1, level: 0 };
    scene.add(l);
    real.push(l);
  }
  let pickAt = 0;
  return {
    count: lamps.length,
    update(dt, camera) {
      if (!lamps.length) return;
      // ogni 0,3 s: le lampade più vicine alla telecamera
      if ((pickAt -= dt) <= 0) {
        pickAt = 0.3;
        const c = camera.position;
        const order = lamps.map((l, i) => [(l.p.x - c.x) ** 2 + (l.p.z - c.z) ** 2 + (l.p.y - c.y) ** 2 * 0.3, i]).sort((a, b) => a[0] - b[0]);
        const want = order.slice(0, REAL).map(x => x[1]);
        const free = real.filter(l => !want.includes(l.userData.lamp));
        for (const w of want) {
          if (real.some(l => l.userData.lamp === w)) continue;
          const l = free.shift();
          if (l) l.userData.want = w;
        }
        for (const l of real) if (want.includes(l.userData.lamp)) l.userData.want = l.userData.lamp;
      }
      // si spegne piano, si sposta, si riaccende
      for (const l of real) {
        const d = l.userData;
        if (d.want !== d.lamp) {
          d.level = Math.max(0, d.level - dt * 3);
          if (d.level === 0) {
            d.lamp = d.want;
            const L = lamps[d.lamp];
            if (L) {
              l.position.set(L.p.x, L.p.y - 0.3, L.p.z);
              l.color.copy(L.color);
              l.distance = 14 * L.k + 4;
            }
          }
        } else d.level = Math.min(1, d.level + dt * 2);
        l.intensity = d.lamp >= 0 ? 9 * d.level * (lamps[d.lamp]?.k || 1) : 0;
      }
    }
  };
}
