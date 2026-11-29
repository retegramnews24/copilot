// Sala della sicurezza (docs/sala-sicurezza.md): stanza segreta dietro la parete sud della sala giochi, dopo il
// muretto di Binotto Simulator, verso l'angolo. Da fuori la porta non si vede: è un pezzo di muro col murale, il neon
// e lo zoccolo come il resto della parete. Solo l'admin (il server lo dice nella sessione: `security`, dal segreto
// SECURITY_ADMIN_ID del Worker) vede il tasto «Apri porta segreta». La lastra arretra dentro la stanza e scorre di
// lato; gli altri la vedono aprirsi e possono entrare (scelta del proprietario). Da dentro chiunque la chiude o la
// riapre. Gli altri lo sanno dalla posa (`sd`: contatore dei cambi × 2 + 1 se aperta, `worker.js`).
// Dentro: regia moderna buia (scelte del proprietario): una poltrona, una scrivania curva con 4 monitor da regia
// (pianta con le persone, chi c'è e dove, porte, ora) e 6 monitor a muro con le telecamere di atrio, sala cinema, sala
// tavoli, sala giochi, sala biliardo e porta segreta (modello blender/sicurezza.blend → models/sicurezza.glb).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';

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

// le telecamere: nome sul monitor, posizione e punto guardato (in alto negli angoli, come quelle vere)
const CAMS = [
  { name: 'CAM 1 · ATRIO', room: 'Lobby', at: [6.55, 3.05, 5.55], look: [-1, 0.6, -1.2] },
  { name: 'CAM 2 · SALA CINEMA', room: 'Sala cinema', at: [6.5, 3.6, 7.0], look: [-1.5, 0, 16] },
  { name: 'CAM 3 · SALA TAVOLI', room: 'Sala tavoli', at: [6.55, 3.05, -6.6], look: [-1.5, 0.4, -14] },
  { name: 'CAM 4 · SALA GIOCHI', room: 'Sala giochi', at: [-7.55, 3.05, -5.55], look: [-14, 0.6, 1.5] },
  { name: 'CAM 5 · SALA BILIARDO', room: 'Sala biliardo', at: [18.55, 3.05, 5.55], look: [12, 0.6, -0.8] },
  // la sala giochi dalla parte della porta segreta: si vede chi si avvicina
  { name: 'CAM 6 · PORTA SEGRETA', room: 'Sala giochi', at: [-9.0, 3.05, -1.5], look: [-16.3, 1.0, 5.6] },
  // in fondo al tunnel della Zona e al vialetto del Lunapark, verso la porta: chi entra e chi esce
  {
    name: 'CAM 7 · ZONA OPERATIVA',
    room: 'Zona operativa',
    at: [-15.5, 2.3, -16.8],
    look: [-15.95, 1.0, -6.3]
  },
  { name: 'CAM 8 · LUNAPARK', room: 'Lunapark', at: [-13.2, 2.9, -17.6], look: [-13.75, 0.9, -6.3] }
];

// le schermate da regia sui 4 monitor della scrivania (disegnate in un canvas, una volta al secondo)
const ROOMS = [
  // pianta della Lobby: x da -19 a 19, z da -18 a 20,5 (cinema)
  { name: 'Sala tavoli', x0: -7, x1: 7, z0: -18, z1: -6 },
  { name: 'Sala giochi', x0: -19, x1: -7, z0: -6, z1: 6 },
  { name: 'Atrio', x0: -7, x1: 7, z0: -6, z1: 6 },
  { name: 'Biliardo', x0: 7, x1: 19, z0: -6, z1: 6 },
  { name: 'Cinema', x0: -7, x1: 7, z0: 6, z1: 20.5 },
  { name: 'Sicurezza', x0: SEC.x0, x1: SEC.x1, z0: SEC.z0, z1: SEC.z1 },
  // il tunnel della Zona e il vialetto del Lunapark, dietro la parete nord della sala giochi
  { name: 'Zona', x0: -16.75, x1: -15.15, z0: -18.3, z1: -6.15 },
  { name: 'Luna', x0: -14.45, x1: -12.45, z0: -18.3, z1: -6.15 }
];
function regia() {
  const make = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 300;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { c, tex, g: c.getContext('2d') };
  };
  const pages = [make(), make(), make(), make()];
  const head = (g, text) => {
    g.fillStyle = '#04101f';
    g.fillRect(0, 0, 512, 300);
    g.fillStyle = '#0d2a4f';
    g.fillRect(0, 0, 512, 34);
    g.fillStyle = '#7fd0ff';
    g.font = 'bold 20px monospace';
    g.fillText(text, 12, 24);
  };
  // info: { people: [{ name, x, z, room, me }], doors: [[nome, aperta, x, z, larghezza]], now: Date }
  return {
    pages,
    draw(info) {
      // 1: pianta con le persone
      {
        const { g, tex } = pages[0];
        head(g, 'PIANTA · ' + info.people.length + ' PERSONE');
        const sx = 470 / 38;
        const sz = 250 / 38.5;
        const px = x => 21 + (x + 19) * sx;
        const pz = z => 42 + (z + 18) * sz;
        g.strokeStyle = '#2a7bff';
        g.lineWidth = 2;
        g.font = '11px monospace';
        for (const r of ROOMS) {
          g.strokeRect(px(r.x0), pz(r.z0), (r.x1 - r.x0) * sx, (r.z1 - r.z0) * sz);
          g.fillStyle = '#3a6f9a';
          g.fillText(r.name.toUpperCase(), px(r.x0) + 4, pz(r.z0) + 13);
        }
        // le porte sulla pianta (scelta del proprietario: niente sensori da vedere, basta la segnalazione qui):
        // una barra verde chiusa, rossa aperta, nel punto della porta
        for (const [, open, dx, dz, along] of info.doors) {
          g.fillStyle = open ? '#ff3b3b' : '#3bff7a';
          const w = along * sx;
          g.fillRect(px(dx) - w / 2, pz(dz) - 3, w, 6);
        }
        for (const p of info.people) {
          g.fillStyle = p.me ? '#3bff7a' : '#ffcf3b';
          g.beginPath();
          g.arc(px(p.x), pz(p.z), 5, 0, 7);
          g.fill();
        }
        tex.needsUpdate = true;
      }
      // 2: chi c'è e dove
      {
        const { g, tex } = pages[1];
        head(g, 'PRESENTI');
        g.font = '18px monospace';
        info.people.slice(0, 10).forEach((p, i) => {
          g.fillStyle = p.me ? '#3bff7a' : '#e8fff0';
          g.fillText(String(p.name).slice(0, 18).padEnd(19) + p.room, 12, 62 + i * 24);
        });
        if (!info.people.length) {
          g.fillStyle = '#7fd0ff';
          g.fillText('nessuno', 12, 62);
        }
        tex.needsUpdate = true;
      }
      // 3: le porte
      {
        const { g, tex } = pages[2];
        head(g, 'PORTE');
        g.font = 'bold 22px monospace';
        info.doors.forEach(([name, open], i) => {
          g.fillStyle = open ? '#3bff7a' : '#ff5b5b';
          g.beginPath();
          g.arc(26, 70 + i * 52, 9, 0, 7);
          g.fill();
          g.fillStyle = '#e8fff0';
          g.fillText(name, 46, 78 + i * 52);
          g.fillStyle = open ? '#3bff7a' : '#ff8a8a';
          g.fillText(open ? 'APERTA' : 'CHIUSA', 370, 78 + i * 52);
        });
        tex.needsUpdate = true;
      }
      // 4: ora e data
      {
        const { g, tex } = pages[3];
        head(g, 'BINOTTOLAND · SICUREZZA');
        g.fillStyle = '#e8fff0';
        g.font = 'bold 76px monospace';
        g.textAlign = 'center';
        g.fillText(info.now.toLocaleTimeString('it-IT'), 256, 165);
        g.font = '24px monospace';
        g.fillStyle = '#7fd0ff';
        g.fillText(
          info.now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }),
          256,
          215
        );
        g.fillStyle = '#3bff7a';
        g.fillText('● REGISTRAZIONE ATTIVA', 256, 262);
        g.textAlign = 'left';
        tex.needsUpdate = true;
      }
    }
  };
}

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

function label(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = clock => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 512, 288);
    g.font = 'bold 22px monospace';
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(10, 10, g.measureText(text).width + 20, 34);
    g.fillRect(512 - 150, 288 - 44, 140, 34);
    g.fillStyle = '#e8fff0';
    g.fillText(text, 20, 35);
    g.fillText(clock, 512 - 140, 288 - 19);
    // il puntino rosso della registrazione
    g.fillStyle = '#ff3b3b';
    g.beginPath();
    g.arc(512 - 26, 27, 8, 0, 7);
    g.fill();
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

// finish: materiale del muro della sala giochi; trim: neon, zoccolo e cornice della sala giochi (TRIM.arcade)
export function buildSecurityRoom({ scene, box, solid, colliders, wallMeshes, H, finish, wallSide, trim }) {
  const { x, door, x0, x1, z0, z1 } = SEC;
  const state = { open: 0, target: false, seen: 0, mine: 0 };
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
  // una riga di luce blu bassa lungo i muri e la cornice in alto, come una regia
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2a7bff').multiplyScalar(1.4) });
  box(x1 - x0, 0.03, 0.02, strip, cx, 0.12, z1 - 0.01);
  box(0.02, 0.03, z1 - z0, strip, x0 + 0.01, 0.12, cz);
  box(0.02, 0.03, z1 - z0, strip, x1 - 0.01, 0.12, cz);
  for (const [lx, lz] of [
    [cx - 2.2, cz - 0.6],
    [cx + 2.2, cz - 0.6]
  ]) {
    const l = new THREE.PointLight('#8fb4ff', 4, 9, 1.6);
    l.position.set(lx, H - 0.3, lz);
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
  // pulsante dentro, accanto alla porta (a est): un pannellino col tasto che si accende
  const panel = new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.4, metalness: 0.5 });
  const lamp = new THREE.MeshBasicMaterial({ color: '#ff3b3b' });
  const bx = x - door - 0.35;
  box(0.16, 0.24, 0.03, panel, bx, 1.25, z0 + 0.015);
  box(0.07, 0.07, 0.02, lamp, bx, 1.27, z0 + 0.035);
  // chiusa non si passa; aperta la lastra sta dentro, contro il muro a est della porta
  const block = { x0: x - door, x1: x + door, z0: SEC.wall - 0.15, z1: SEC.wall + 0.15 };
  colliders.push(block);
  solid(x + door, x + 3 * door + 0.1, z0, z0 + 0.45);

  // i monitor: si cercano nel modello i materiali `schermo_1…6` (uno per telecamera) e `regia_1…4` (scrivania)
  const targets = CAMS.map(() => new THREE.WebGLRenderTarget(512, 288));
  const cams = CAMS.map(c => {
    const k = new THREE.PerspectiveCamera(68, 16 / 9, 0.1, 60);
    k.position.set(...c.at);
    k.lookAt(...c.look);
    // orientamento di partenza: le telecamere che si girano (Lunapark) ruotano attorno alla verticale da qui
    k.userData.base = k.quaternion.clone();
    k.userData.pan = 0;
    return k;
  });
  const LUNA_CAM = CAMS.findIndex(c => c.room === 'Lunapark');
  const up = new THREE.Vector3(0, 1, 0);
  const spin = new THREE.Quaternion();
  const labels = CAMS.map(c => label(c.name));
  const desk = regia();
  const seats = [];
  // i due tasti della pulsantiera sulla scrivania (telecamera del Lunapark): dir -1 sinistra, +1 destra
  const buttons = [];
  const ready = new Promise(done => {
    new GLTFLoader().load(
      new URL('models/sicurezza.glb', import.meta.url).href,
      gltf => {
        const root = gltf.scene;
        // origine del modello: centro della stanza sul pavimento, davanti (i monitor) verso +z
        root.position.set(cx, 0, cz);
        root.updateMatrixWorld(true);
        // scrivanie e parete dei monitor non si attraversano
        for (const o of root.children)
          if (/^sicurezza_(scrivania_\d+|parete_monitor)$/.test(o.name)) {
            const b = new THREE.Box3().setFromObject(o);
            // la scrivania è curva attorno alla poltrona: dal lato della poltrona si lascia il posto per sedersi
            solid(b.min.x, b.max.x, b.min.z + (o.name.includes('scrivania') ? 0.4 : 0), b.max.z);
          }
        root.traverse(o => {
          if (/^sicurezza_poltrona_\d+$/.test(o.name)) {
            const p = o.getWorldPosition(new THREE.Vector3());
            const q = o.getWorldQuaternion(new THREE.Quaternion());
            const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
            seats.push({ x: p.x, z: p.z, yaw: Math.atan2(-f.x, -f.z) });
          }
          const tb = /^sicurezza_tasto_(sx|dx)$/.exec(o.name);
          if (tb) {
            const p = o.getWorldPosition(new THREE.Vector3());
            buttons.push({
              x: p.x,
              z: p.z,
              dir: tb[1] === 'sx' ? -1 : 1,
              obj: o,
              y0: o.position.y,
              at: -1e9
            });
          }
          if (!o.isMesh) return;
          o.castShadow = o.receiveShadow = true;
          const m = /^(schermo|regia)_(\d)$/.exec(o.material?.name || '');
          if (!m) return;
          const i = m[2] - 1;
          const page = m[1] === 'regia' ? desk.pages[i] : null;
          if (page ? !page : !targets[i]) return;
          // il glTF capovolge v: l'immagine ha (0,0) in basso a sinistra
          const uv = o.geometry.attributes.uv;
          for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k));
          uv.needsUpdate = true;
          if (page) {
            o.material = new THREE.MeshBasicMaterial({ map: page.tex });
            return;
          }
          o.material = new THREE.MeshBasicMaterial({ map: targets[i].texture });
          // la scritta della telecamera e l'ora, sopra l'immagine
          const over = new THREE.Mesh(
            o.geometry,
            new THREE.MeshBasicMaterial({ map: labels[i].tex, transparent: true, depthWrite: false })
          );
          over.renderOrder = 2;
          o.add(over);
        });
        scene.add(root);
        done({ seats, buttons });
      },
      undefined,
      () => done({ seats, buttons })
    );
  });

  let next = 0;
  let clockAt = -1;
  return {
    ready,
    camRooms: CAMS.map(c => c.room),
    // l'admin (o chi è dentro) apre o chiude: il cambio va nella posa
    toggle() {
      state.target = !state.target;
      state.mine++;
      state.seen = state.mine * 2 + (state.target ? 1 : 0);
    },
    isOpen: () => state.target,
    // la posa: il mio ultimo cambio (contatore e aperta/chiusa)
    pose: () => (state.mine ? state.mine * 2 + (state.target ? 1 : 0) : 0),
    // un amico ha cambiato la porta: vince l'ultimo cambio visto
    peer(sd, first) {
      if (!sd) return;
      if (first) {
        if (sd & 1) state.target = true;
        return;
      }
      state.target = !!(sd & 1);
    },
    // tasto della pulsantiera: gira la telecamera del Lunapark di 10° (dir -1 a sinistra, +1 a destra), fino a 40°
    // per parte (oltre si guarda dentro le siepi del vialetto); il tasto si schiaccia
    press(dir, t) {
      const k = cams[LUNA_CAM];
      if (k) {
        k.userData.pan = THREE.MathUtils.clamp(k.userData.pan - dir * 0.175, -0.7, 0.7);
        k.quaternion.copy(spin.setFromAxisAngle(up, k.userData.pan)).multiply(k.userData.base);
      }
      const b = buttons.find(b => b.dir === dir);
      if (b) b.at = t;
    },
    update(dt, t = 0) {
      for (const b of buttons) {
        const since = t - b.at;
        b.obj.position.y =
          b.y0 - (since >= 0 && since < 0.25 ? Math.sin((since / 0.25) * Math.PI) * 0.012 : 0);
      }
      state.open = THREE.MathUtils.clamp(state.open + (state.target ? dt * 0.8 : -dt * 0.8), 0, 1);
      // prima arretra dentro la stanza, poi scorre verso est contro il muro
      const e = state.open * state.open * (3 - 2 * state.open);
      slab.position.z = SEC.wall + Math.min(1, e / 0.35) * 0.4;
      slab.position.x = x + Math.max(0, (e - 0.35) / 0.65) * (2 * door + 0.05);
      const passable = state.open > 0.95;
      block.x0 = passable ? 1e5 : x - door;
      block.x1 = passable ? 1e5 : x + door;
      lamp.color.set(state.target ? '#3bff7a' : '#ff3b3b');
    },
    // le telecamere sui monitor: una per fotogramma, solo quando sei dentro. lights(room) accende le luci di
    // quella stanza per la ripresa e le rimette come prima; info() dà persone e porte per le schermate da regia
    render(renderer, inside, lights, info) {
      if (!inside) return;
      const now = new Date();
      const clock = now.toLocaleTimeString('it-IT');
      if (clock !== clockAt) {
        clockAt = clock;
        for (const l of labels) l.draw(clock);
        desk.draw({ ...info(), now });
      }
      const i = next++ % cams.length;
      const keep = renderer.getRenderTarget();
      lights(CAMS[i].room, () => {
        renderer.setRenderTarget(targets[i]);
        renderer.render(scene, cams[i]);
      });
      renderer.setRenderTarget(keep);
    }
  };
}
