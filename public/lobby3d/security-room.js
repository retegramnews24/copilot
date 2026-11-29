// Sala della sicurezza (docs/sala-sicurezza.md): stanza segreta dietro la parete sud della sala giochi, dopo il
// muretto di Binotto Simulator, verso l'angolo. Da fuori la porta non si vede: è un pezzo di muro col murale, il neon
// e lo zoccolo come il resto della parete. Solo l'admin (il server lo dice nella sessione: `security`, dal segreto
// SECURITY_ADMIN_ID del Worker) vede il tasto «Apri porta segreta». La lastra arretra dentro la stanza e scorre di
// lato; gli altri la vedono aprirsi e possono entrare (scelta del proprietario). Da dentro chiunque la chiude o la
// riapre. Gli altri lo sanno dalla posa (`sd`: contatore dei cambi × 2 + 1 se aperta, `worker.js`).
// Per ora la stanza è vuota (scelta del proprietario): solo muri, pavimento, soffitto, luci e porta.
import * as THREE from 'three';

export const SEC = {
  x: -16.3, // centro della porta
  door: 0.6, // mezza larghezza della porta
  wall: 6.15, // muro sud della sala giochi (spesso 30 cm, da 6,0 a 6,3)
  x0: -18.85, // facce dei muri dentro la stanza
  x1: -10.6,
  z0: 6.3,
  z1: 13.0
};
export const inSecurity = (x, z) => z > SEC.wall && x > SEC.x0 - 0.2 && x < SEC.x1 + 0.2;

// u della faccia davanti e dietro di un muro lungo x che fa parte di una parete da f0 a f1: così il murale continua
// uguale sui pezzi (prima e dopo la porta) e sulla porta stessa
export function wallUV(geo, cx, f0, f1) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 16; i < 24; i++) {
    const lx = p.getX(i);
    const up = lx > 0 === uv.getX(i) > 0.5;
    const wx = cx + lx;
    uv.setX(i, up ? (wx - f0) / (f1 - f0) : (f1 - wx) / (f1 - f0));
  }
  uv.needsUpdate = true;
}

// finish: materiale del muro della sala giochi; trim: neon, zoccolo e cornice della sala giochi (TRIM.arcade)
export function buildSecurityRoom({ scene, box, solid, colliders, wallMeshes, H, finish, wallSide, trim }) {
  const { x, door, x0, x1, z0, z1 } = SEC;
  const state = { open: 0, target: false, mine: 0 };
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const inner = new THREE.MeshStandardMaterial({ color: '#15181f', roughness: 0.9 });
  const ceil = new THREE.MeshStandardMaterial({ color: '#0c0e13', roughness: 1 });
  const floorM = new THREE.MeshStandardMaterial({ color: '#1b1e25', roughness: 0.75, metalness: 0.1 });

  // pavimento, soffitto e muri (ovest, est, sud: il nord è il muro della sala giochi)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 0.3, z1 - z0 + 0.3), floorM);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.001, cz);
  floor.receiveShadow = true;
  scene.add(floor);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 0.3, z1 - z0 + 0.3), ceil);
  top.rotation.x = Math.PI / 2;
  top.position.set(cx, H, cz);
  scene.add(top);
  const wz = (zA, zB, wx) => {
    wallMeshes.push(box(0.3, H, zB - zA, inner, wx, H / 2, (zA + zB) / 2));
    solid(wx - 0.15, wx + 0.15, zA, zB);
  };
  wz(SEC.wall, z1 + 0.3, x0 - 0.15);
  wz(SEC.wall, z1 + 0.3, x1 + 0.15);
  wallMeshes.push(box(x1 - x0 + 0.6, H, 0.3, inner, cx, H / 2, z1 + 0.15));
  solid(x0 - 0.3, x1 + 0.3, z1, z1 + 0.3);
  for (const lx of [cx - 2.2, cx + 2.2]) {
    const l = new THREE.PointLight('#8fb4ff', 4, 9, 1.6);
    l.position.set(lx, H - 0.3, cz - 0.6);
    scene.add(l);
  }

  // la porta: un pezzo di muro col murale, il neon e lo zoccolo della sala giochi (da fuori non si distingue)
  const slab = new THREE.Group();
  slab.position.set(x, 0, SEC.wall);
  scene.add(slab);
  const geo = new THREE.BoxGeometry(2 * door - 0.002, H - 0.004, 0.3);
  wallUV(geo, x, -19, -7);
  const leaf = new THREE.Mesh(geo, [wallSide, wallSide, wallSide, wallSide, inner, finish]);
  leaf.position.y = H / 2;
  slab.add(leaf);
  wallMeshes.push(leaf);
  const piece = (m, h, d, y) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(2 * door - 0.002, h, d), m);
    o.position.set(0, y, -0.15 - d / 2);
    slab.add(o);
  };
  if (trim) {
    piece(trim.skirt, 0.14, 0.035, 0.07);
    piece(trim.crown, 0.1, 0.07, H - 0.05);
    if (trim.neon) piece(trim.neon, 0.035, 0.02, trim.railH);
  }
  // pulsante dentro, accanto alla porta (a ovest): un pannellino col tasto rosso chiusa, verde aperta
  const panel = new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.4, metalness: 0.5 });
  const lamp = new THREE.MeshBasicMaterial({ color: '#ff3b3b' });
  const bx = x - door - 0.35;
  box(0.16, 0.24, 0.03, panel, bx, 1.25, z0 + 0.015);
  box(0.07, 0.07, 0.02, lamp, bx, 1.27, z0 + 0.035);
  // chiusa non si passa; aperta la lastra sta dentro, contro il muro a est della porta
  const block = { x0: x - door, x1: x + door, z0: SEC.wall - 0.15, z1: SEC.wall + 0.15 };
  colliders.push(block);
  solid(x + door, x + 3 * door + 0.1, z0, z0 + 0.45);

  return {
    // l'admin (o chi è dentro) apre o chiude: il cambio va nella posa
    toggle() {
      state.target = !state.target;
      state.mine++;
    },
    isOpen: () => state.target,
    // la posa: il mio ultimo cambio (contatore e aperta/chiusa)
    pose: () => (state.mine ? state.mine * 2 + (state.target ? 1 : 0) : 0),
    // un amico ha cambiato la porta: vince l'ultimo cambio visto; chi arriva dopo la vede aperta se lo è
    peer(sd, first) {
      if (!sd) return;
      if (first) {
        if (sd & 1) state.target = true;
        return;
      }
      state.target = !!(sd & 1);
    },
    update(dt) {
      state.open = THREE.MathUtils.clamp(state.open + (state.target ? dt * 0.8 : -dt * 0.8), 0, 1);
      // prima arretra dentro la stanza, poi scorre verso est contro il muro
      const e = state.open * state.open * (3 - 2 * state.open);
      slab.position.z = SEC.wall + Math.min(1, e / 0.35) * 0.4;
      slab.position.x = x + Math.max(0, (e - 0.35) / 0.65) * (2 * door + 0.05);
      const passable = state.open > 0.95;
      block.x0 = passable ? 1e5 : x - door;
      block.x1 = passable ? 1e5 : x + door;
      lamp.color.set(state.target ? '#3bff7a' : '#ff3b3b');
    }
  };
}
