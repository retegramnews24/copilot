// Porta del Lunapark (docs/lunapark.md): sulla parete nord della sala giochi, a destra della porta della Zona
// Operativa. Vetri scorrevoli col telaio bianco a LED, insegna LUNAPARK con le lettere a LED come l'arco del parco,
// placca col pulsante a destra (modello blender/porta_lunapark.blend → models/porta_lunapark.glb). Si apre col
// pulsante, gratis. Dietro, un vialetto all'aperto di sera tra due siepi, coi lampioni e i festoni di lampadine; in
// fondo la Lobby si spegne e arriva il Lunapark (per ora un segnaposto: il Lunapark nel gioco è ancora da fare).
import * as THREE from 'three';
import { canvasTex } from './textures.js?v=0545bdbd8d';

export const LUNA = {
  x: -13.75, // centro della porta
  door: 0.7, // mezza larghezza del vano
  doorH: 2.3,
  left: -14.45, // faccia della siepe di sinistra (dietro c'è il corridoio della Zona)
  right: -12.45, // faccia della siepe di destra
  z0: -6.3, // inizio, dietro la parete della sala giochi
  z1: -18.3, // fondo
  end: -16.9, // qui la Lobby si spegne
  button: { x: -12.55, z: -6.0 } // placca col pulsante, sul muro
};
export const inLuna = (x, z) => z < -6.15 && x > -14.85 && x < -12.0;

// colori dei LED del modello: ogni LED ha il numero (u) e il gruppo (v) nella seconda mappa UV
function ledMesh(o) {
  const g = o.geometry;
  const uv = g.attributes.uv1 || g.attributes.uv;
  const colors = new Float32Array(uv.count * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  o.material = new THREE.MeshBasicMaterial({ vertexColors: true });
  return { uv, colors, attr: g.attributes.color, name: o.parent?.name || o.name };
}

export function buildLunaparkDoor({ scene, box, plane, solid, colliders, wallMeshes, H }) {
  const { x, door, left, right, z0, z1 } = LUNA;
  const state = { open: 0 };
  const len = z0 - z1;
  const mid = (z0 + z1) / 2;
  const leftOut = -14.85; // dietro la siepe di sinistra c'è il muro del corridoio della Zona
  const rightOut = right + 0.45;

  // cielo della sera: blu scuro in alto, viola e arancio verso l'orizzonte (non sente la nebbia della Lobby)
  const sky = canvasTex(64, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#050a24');
    grad.addColorStop(0.55, '#1b1846');
    grad.addColorStop(0.82, '#4a2a62');
    grad.addColorStop(1, '#b0563e');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h * 0.45, 1, 1);
  });
  const skyM = new THREE.MeshBasicMaterial({ map: sky, fog: false });
  const SKY = 14;
  // ai lati sopra le siepi, sopra la parete della sala giochi (guardando indietro) e in alto
  plane(len + 0.3, SKY, skyM, leftOut - 0.02, SKY / 2, mid, Math.PI / 2);
  plane(len + 0.3, SKY, skyM, rightOut + 0.5, SKY / 2, mid, -Math.PI / 2);
  plane(rightOut + 0.5 - leftOut, SKY - H, skyM, (rightOut + 0.5 + leftOut) / 2, (SKY + H) / 2, -6.32, Math.PI);
  plane(rightOut + 0.5 - leftOut, len + 0.3, new THREE.MeshBasicMaterial({ color: '#050a24', fog: false }), (rightOut + 0.5 + leftOut) / 2, SKY, mid, 0, Math.PI / 2);
  // in fondo: il Lunapark che si vede da lontano (ruota panoramica e montagne russe illuminate)
  const far = canvasTex(1024, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#050a24');
    grad.addColorStop(0.5, '#1b1846');
    grad.addColorStop(0.72, '#5a2f66');
    grad.addColorStop(0.8, '#d0663e');
    grad.addColorStop(0.81, '#1a1424');
    grad.addColorStop(1, '#0c0a12');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const cx = w * 0.56;
    const cy = h * 0.5;
    const r = h * 0.26;
    g.strokeStyle = 'rgba(255,240,210,.85)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r, 0, 7);
    g.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
      g.fillStyle = ['#ff4fa3', '#4fd8ff', '#ffd94f', '#7dff7a'][i % 4];
      g.beginPath();
      g.arc(cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12), 9, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.moveTo(cx - r * 0.45, h * 0.81);
    g.lineTo(cx, cy);
    g.lineTo(cx + r * 0.45, h * 0.81);
    g.stroke();
    // montagne russe a destra, con le lucine
    g.strokeStyle = '#ff5a6a';
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const px = w * 0.72 + i * 4.6;
      const py = h * 0.8 - Math.abs(Math.sin(i * 0.11)) * h * 0.2 - (i < 20 ? i * 4 : 0);
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.stroke();
    // lucine sparse del parco all'orizzonte
    for (let i = 0; i < 140; i++) {
      g.fillStyle = ['#ffcf6a', '#ff7ad1', '#7ae6ff', '#fff3c4'][i % 4];
      g.fillRect(Math.random() * w, h * 0.77 + Math.random() * h * 0.05, 3, 3);
    }
  });
  plane(rightOut + 0.5 - leftOut, SKY, new THREE.MeshBasicMaterial({ map: far, fog: false }), (rightOut + 0.5 + leftOut) / 2, SKY / 2, z1 - 0.2);

  // pavimento: vialetto di lastre chiare largo quanto la porta, a destra una striscia di prato coi lampioni
  const stone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b9b0a2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = 150 + Math.random() * 50;
      g.fillStyle = `rgba(${v},${v - 6},${v - 14},.35)`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.strokeStyle = '#7d7468';
    g.lineWidth = 4;
    g.strokeRect(0, 0, w, h);
    g.beginPath();
    g.moveTo(w / 2, 0);
    g.lineTo(w / 2, h / 2);
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  stone.repeat.set(1.4 / 0.8, len / 0.8);
  plane(2 * door, len, new THREE.MeshStandardMaterial({ map: stone, roughness: 0.75 }), x, 0.003, mid, 0, -Math.PI / 2);
  const grass = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2d4a22';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(70,110,45,.6)' : 'rgba(20,40,16,.6)';
      g.fillRect(Math.random() * w, Math.random() * h, 1, 3);
    }
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(1, len / 1.5);
  const grassM = new THREE.MeshStandardMaterial({ map: grass, roughness: 1 });
  plane(right - (x + door), len, grassM, (right + x + door) / 2, 0.002, mid, 0, -Math.PI / 2);
  plane(x - door - left, len, grassM, (left + x - door) / 2, 0.002, mid, 0, -Math.PI / 2);

  // siepi: alta a sinistra (copre il muro del corridoio della Zona), più bassa a destra
  const leaves = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f3a1a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      g.fillStyle = v < 0.4 ? '#2f5a26' : v < 0.75 ? '#3d6e30' : v < 0.9 ? '#15280f' : '#5a8a40';
      g.beginPath();
      g.ellipse(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 2 + Math.random() * 3, Math.random() * 3, 0, 7);
      g.fill();
    }
  });
  leaves.wrapS = leaves.wrapT = THREE.RepeatWrapping;
  const hedge = (x0, x1, hgt) => {
    const t = leaves.clone();
    t.repeat.set(len / 1.2, hgt / 1.2);
    t.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
    const o = box(x1 - x0, hgt, len, m, (x0 + x1) / 2, hgt / 2, mid);
    wallMeshes.push(o);
    solid(x0, x1, z1, z0);
    return o;
  };
  hedge(leftOut, left, H + 0.15);
  hedge(right, rightOut, 2.1);
  // siepe in fondo, dietro al portale
  box(rightOut - leftOut, 2.1, 0.45, new THREE.MeshStandardMaterial({ map: leaves, roughness: 0.95 }), (leftOut + rightOut) / 2, 1.05, z1 + 0.22);
  solid(leftOut, rightOut, z1, z1 + 0.45);

  // portale bianco in fondo con l'insegna «LUNAPARK →», come quello del vialetto del parco
  const white = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.25 });
  for (const s of [-1, 1]) box(0.16, 3, 0.16, white, x + s * (door + 0.25), 1.5, z1 + 0.7);
  box(2 * door + 0.66, 0.5, 0.16, white, x, 3.1, z1 + 0.7);
  const arrow = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#100818';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 66px "Arial Black", Arial, sans-serif';
    g.shadowBlur = 14;
    g.shadowColor = g.fillStyle = '#ff6ac8';
    g.fillText('LUNAPARK →', w / 2, h / 2 + 4);
  });
  plane(2 * door + 0.5, 0.38, new THREE.MeshBasicMaterial({ map: arrow }), x, 3.1, z1 + 0.79, 0);

  // lampioni sul prato a destra (bianchi a collo di cigno con la testa a LED) e due luci vere
  const lampHead = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1cf').multiplyScalar(1.6) });
  for (const z of [-8.6, -12.6, -16.2]) {
    const lx = right - 0.25;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 3.1, 12), white);
    pole.position.set(lx, 1.55, z);
    scene.add(pole);
    box(0.4, 0.05, 0.05, white, lx - 0.2, 3.1, z);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), lampHead);
    head.scale.set(1.4, 0.55, 1);
    head.position.set(lx - 0.38, 3.03, z);
    scene.add(head);
  }
  for (const z of [-9.5, -15]) {
    const l = new THREE.PointLight('#ffd9a0', 6, 9, 1.5);
    l.position.set(x + 0.3, 2.8, z);
    scene.add(l);
  }
  // festoni di lampadine colorate da una siepe all'altra (si accendono a rincorsa)
  const bulbs = [];
  const bulbGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const BULB = ['#ff4f6e', '#ffd84f', '#4fd8ff', '#7dff7a', '#ff9a3c'];
  for (const z of [-8, -10.5, -13, -15.5]) {
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      const bx = left + (right - left) * k;
      const by = 3.0 - 0.35 * k - Math.sin(k * Math.PI) * 0.35;
      const m = new THREE.MeshBasicMaterial({ color: BULB[i % 5] });
      const b = new THREE.Mesh(bulbGeo, m);
      b.position.set(bx, by, z);
      scene.add(b);
      bulbs.push({ m, base: new THREE.Color(BULB[i % 5]), k: i + z });
    }
  }

  // il modello: telaio, ante, insegna, placca col pulsante. Origine sul muro (lato sala giochi) al centro della porta
  let leaves2 = null; // ante
  let button = null;
  let buttonRest = 0;
  const leds = [];
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#cfe6f2',
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    opacity: 0.18,
    depthWrite: false
  });
  const block = { x0: x - door, x1: x + door, z0: -6.42, z1: -6.0 };
  colliders.push(block);
  return {
    model(gltf) {
      const root = gltf.scene;
      root.position.set(x, 0, -6.0);
      root.traverse(o => {
        if (!o.isMesh) return;
        o.receiveShadow = true;
        const n = o.material?.name;
        if (n === 'lucina') leds.push(ledMesh(o));
        else if (n === 'vetro_porta') {
          o.material = glass;
          o.renderOrder = 3;
        } else if (n === 'pulsante_luce' || n === 'pulsante_anello')
          o.material = new THREE.MeshBasicMaterial({ color: n === 'pulsante_luce' ? '#2bff6a' : '#ffc04a' });
      });
      const sx = root.getObjectByName('porta_anta_sx');
      const dx = root.getObjectByName('porta_anta_dx');
      if (sx && dx) leaves2 = { sx, dx, sx0: sx.position.x, dx0: dx.position.x };
      button = root.getObjectByName('porta_pulsante');
      if (button) buttonRest = button.position.z;
      scene.add(root);
    },
    // pos: il personaggio; open: la porta deve essere aperta; pressAt: quando è stato premuto il pulsante
    update(pos, dt, t, open, pressAt, reduced) {
      state.open = THREE.MathUtils.clamp(state.open + (open ? dt * 1.8 : -dt * 1.3), 0, 1);
      const e = state.open * state.open * (3 - 2 * state.open);
      if (leaves2) {
        leaves2.sx.position.x = leaves2.sx0 - e * (door + 0.02);
        leaves2.dx.position.x = leaves2.dx0 + e * (door + 0.02);
      }
      const passable = state.open > 0.85;
      block.x0 = passable ? 1e5 : x - door;
      block.x1 = passable ? 1e5 : x + door;
      // il pulsante si schiaccia e torna fuori
      const since = t - pressAt;
      if (button) button.position.z = buttonRest - (since >= 0 && since < 0.35 ? Math.sin((since / 0.35) * Math.PI) * 0.012 : 0);
      // vicino alla porta o dentro: LED, insegna e festoni
      if (Math.abs(pos.x - x) > 9 || pos.z > 2) return 0;
      const c = new THREE.Color();
      for (const led of leds) {
        const { uv, colors, attr, name } = led;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          const v = 1 - uv.getY(i); // il glTF capovolge v
          if (reduced) c.set(name === 'porta_scritta' ? '#ff7ad1' : '#fff0c0');
          else if (name === 'porta_scritta') c.setHSL((u * 0.6 + t * 0.12) % 1, 1, 0.55); // lettere che cambiano colore una per una
          else if (name === 'porta_telaio') {
            const w = (((u * 14 - t * (open ? 3 : 0.8)) % 1) + 1) % 1;
            c.set(open ? '#7dffa0' : '#fff0c0').multiplyScalar(w < 0.4 ? 1.6 : 0.3);
          } else if (name === 'porta_insegna') {
            const w = (((u * 10 + (v > 0.8 ? t : -t) * 1.2) % 1) + 1) % 1;
            c.setHSL(v > 0.8 ? 0.85 : 0.52, 1, w < 0.5 ? 0.6 : 0.15);
          } else c.set(open ? '#7dffa0' : '#ffd0a0').multiplyScalar(open ? 1.4 : 0.5); // strisce delle ante
          colors[i * 3] = c.r;
          colors[i * 3 + 1] = c.g;
          colors[i * 3 + 2] = c.b;
        }
        attr.needsUpdate = true;
      }
      for (const b of bulbs) b.m.color.copy(b.base).multiplyScalar(reduced || (b.k + t * 3) % 3 < 2 ? 1.5 : 0.35);
      // quanto manca alla fine del vialetto (0 alla porta, 1 in fondo): per il nero che sale
      return inLuna(pos.x, pos.z) ? THREE.MathUtils.clamp((z0 - 1 - pos.z) / (z0 - 1 - LUNA.end), 0, 1) : 0;
    }
  };
}
