// Sala della sicurezza (docs/sala-sicurezza.md): stanza segreta dietro la parete sud della sala giochi, dopo il
// muretto di Binotto Simulator, verso l'angolo. Da fuori la porta non si vede: è un pezzo di muro col murale, il neon
// e lo zoccolo come il resto della parete. Solo l'admin (il server lo dice nella sessione: `security`, dal segreto
// SECURITY_ADMIN_ID del Worker) vede il tasto «Apri porta segreta». La lastra arretra dentro la stanza e scorre di
// lato; gli altri la vedono aprirsi e possono entrare (scelta del proprietario). Da dentro chiunque la chiude o la
// riapre. Lo stato è uno solo, sul server (messaggio `secret-door`, `secretDoor` nell'elenco della Lobby, `worker.js`):
// lo cambia l'admin o chi è dentro la stanza (analisi Fable, area 12, M8).
// Dentro c'è la sala poker (docs/poker.md, sala-poker.js): qui restano muri, porta e il pavimento e il soffitto di
// riserva, che spariscono quando arriva il modello della sala. La porta è nell'angolo ovest: aperta, la lastra arretra
// e scorre verso est (fino al caminetto il muro è libero); da dentro si apre e si chiude davanti alla porta o dal
// tablet della sala.
import * as THREE from 'three';

export const SEC = {
  // centro della porta (8 dicembre 2026, scelta del proprietario: nell'angolo dietro la roulette, ci si arriva tra la
  // roulette e il muro ovest; dentro il camino sta al centro del muro)
  x: -18.2,
  door: 0.5, // mezza larghezza della porta (larga 1 m)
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
  const state = { open: 0, target: false };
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
  // le luci le mette la sala poker (sala-poker.js): lampadario, applique, caminetto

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
  // chiusa non si passa; aperta la lastra sta dentro, contro il muro a est della porta (fino al camino è libero)
  const block = { x0: x - door, x1: x + door, z0: SEC.wall - 0.15, z1: SEC.wall + 0.15 };
  colliders.push(block);
  solid(x + door, x + 3 * door + 0.1, z0, z0 + 0.45);

  return {
    slab, // la sala poker ci attacca la sua boiserie (da dentro la porta chiusa non si vede)
    riserva: [floor, top], // pavimento e soffitto di riserva: li nasconde la sala poker quando arriva il modello
    // aperta o chiusa: lo stato vero lo tiene il server (secretDoor nell'elenco della Lobby, uguale per tutti)
    setOpen(open) {
      state.target = !!open;
    },
    isOpen: () => state.target,
    update(dt) {
      state.open = THREE.MathUtils.clamp(state.open + (state.target ? dt * 0.8 : -dt * 0.8), 0, 1);
      // prima arretra dentro la stanza, poi scorre verso est contro il muro
      const e = state.open * state.open * (3 - 2 * state.open);
      slab.position.z = SEC.wall + Math.min(1, e / 0.35) * 0.4;
      slab.position.x = x + Math.max(0, (e - 0.35) / 0.65) * (2 * door + 0.05);
      const passable = state.open > 0.95;
      block.x0 = passable ? 1e5 : x - door;
      block.x1 = passable ? 1e5 : x + door;
    },
    aperta: () => state.open // 0 chiusa, 1 aperta (mentre si muove, in mezzo)
  };
}
