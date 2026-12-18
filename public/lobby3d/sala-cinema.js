import {
  CINEMA_END,
  CINEMA_DROP,
  CINEMA_H,
  DOOR_H,
  H,
  SCREEN_W,
  SCREEN_H,
  SCREEN_Y,
  DOOR
} from './costanti.js?v=ad27530f7e';
import * as THREE from 'three';
import { canvasTex } from './textures.js?v=0545bdbd8d';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { drawCinemaSign } from './cinema-sign.js?v=3984411176';
import { creaLuciCalcolate } from './luci-calcolate.js?v=c5b906bcb0';

export function buildCinemaRoom(kit) {
  const {
    app,
    box,
    brassTrim,
    darkWood,
    doorSign,
    glow,
    plane,
    point,
    scene,
    solid,
    spots,
    std,
    wallMeshes
  } = kit;
  // The south auditorium opens onto a centre aisle, with five pairs of loveseats.
  // Sala buia: i materiali del cinema sono più scuri (CINEMA_DIM) invece di abbassare la luce di tutta la scena
  // quando si entra; così la sala è buia uguale vista dalla Lobby e da dentro. È la luce che si aveva abbassando, solo
  // dentro, luce d'ambiente (0,55 → 0,1) e riflesso della scena (0,35 → 0,12): un quarto, e lampade di sala
  // quattro volte più forti per compensare. Col film i materiali scendono ancora (cinemaShade).
  const CINEMA_DIM = 0.18,
    darkened = new Map();
  // anche il riflesso dell'ambiente scende: i riflessi non dipendono dal colore e la sala sembrava lucida
  // tipo: il materiale vero con Media e Alta (luci-calcolate.js): velluto, stoffa, moquette, pelle
  const dark = (m, tipo) => {
    if (tipo && m) m.userData.tipo = tipo;
    if (m?.color && !darkened.has(m)) {
      darkened.set(m, m.color.clone());
      m.color.multiplyScalar(CINEMA_DIM);
      if ('envMapIntensity' in m) m.envMapIntensity = CINEMA_DIM;
    }
    return m;
  };
  const cinemaShade = k => {
    for (const [m, base] of darkened) m.color.copy(base).multiplyScalar(CINEMA_DIM * k);
  };
  const velvet = dark(std('#6f2033', 0.97), 'velluto'),
    piping = dark(std('#a5535f', 0.89), 'velluto'),
    cinemaWall = dark(std('#1b1e2a', 0.98), 'stoffa');
  const cinemaLen = CINEMA_END - 6.06,
    cinemaMid = (CINEMA_END + 6.06) / 2;
  plane(14, cinemaLen, dark(std('#4c2935', 0.98), 'moquette'), 0, -CINEMA_DROP, cinemaMid, 0, -Math.PI / 2);
  plane(14, cinemaLen, cinemaWall, 0, CINEMA_H, cinemaMid, 0, Math.PI / 2); // tetto dello stesso colore delle pareti
  // pareti dal pavimento più basso fino al tetto del cinema (wallZ e wallX sono alte H)
  const wallTall = CINEMA_H + CINEMA_DROP,
    wallMidY = (CINEMA_H - CINEMA_DROP) / 2;
  for (const x of [-7.15, 7.15]) {
    wallMeshes.push(box(0.3, wallTall, CINEMA_END - 6.12, cinemaWall, x, wallMidY, (CINEMA_END + 6.12) / 2));
    solid(x - 0.15, x + 0.15, 6.12, CINEMA_END);
  }
  wallMeshes.push(box(14.6, wallTall, 0.3, cinemaWall, 0, wallMidY, CINEMA_END));
  solid(-7.3, 7.3, CINEMA_END - 0.15, CINEMA_END + 0.15);
  doorSign('Sala cinema', '#ffd496', 0, Math.PI).position.set(0, 2.92, 5.96);
  // A pleated velvet panel, gathered halfway up and fuller at the hem.
  const curtains = [],
    doorCurtains = [];
  const curtainMat = dark(
    new THREE.MeshStandardMaterial({ color: '#791e38', roughness: 0.94, side: THREE.DoubleSide }),
    'velluto'
  );
  for (const side of [-1, 1]) {
    const fabric = new THREE.PlaneGeometry(1, 1, 44, 12),
      vertices = fabric.attributes.position;
    for (let n = 0; n < vertices.count; n++) {
      const u = vertices.getX(n) + 0.5,
        v = vertices.getY(n) + 0.5;
      const gather = Math.exp(-((v - 0.42) ** 2) / 0.04);
      vertices.setXYZ(
        n,
        -side * u * (1.15 - 0.5 * gather),
        0.06 + v * (DOOR_H - 0.07) + 0.035 * Math.cos(u * 36) * (1 - v),
        0.13 * Math.cos(u * Math.PI * 12) * (0.9 - 0.25 * gather)
      );
    }
    fabric.computeVertexNormals();
    const panel = new THREE.Mesh(fabric, curtainMat);
    panel.position.set(side * 1.62, 0, 6.23);
    panel.userData.mobile = true; // si apre avvicinandosi: niente luci calcolate (luci-calcolate.js)
    scene.add(panel);
    curtains.push(panel);
  }
  for (let i = 0; i < 7; i++) {
    const drape = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), curtainMat);
    drape.position.set((i - 3) * 0.48, DOOR_H + 0.1, 6.13);
    drape.scale.set(0.39, 0.16 + (i % 2) * 0.04, 0.13);
    scene.add(drape);
  }
  for (const side of [-1, 1]) box(0.42, 0.045, 0.25, brassTrim, side * 1.5, 1.1, 6.23);
  box(3.55, 0.17, 0.24, velvet, 0, DOOR_H + 0.05, 6.23);
  // Dark acoustic lining on the entrance wall, either side of the passage.
  for (const side of [-1, 1]) {
    box(5.35, H, 0.07, cinemaWall, side * 4.325, H / 2, 6.34);
    for (let row = 0; row < 5; row++)
      box(0.09, 1.72, 1.35, dark(std('#241e29', 1), 'stoffa'), side * 6.94, 1.85, 8.3 + row * 1.92);
  }
  box(3.3, H - DOOR_H, 0.07, cinemaWall, 0, (H + DOOR_H) / 2, 6.34);
  // sopra l'atrio la parete d'ingresso sale fino al tetto del cinema, con il vano della cabina di proiezione
  // (models/proiettore.glb, più sotto): l'apertura è ±0,8 m e da BOOTH_Y-0,5 a BOOTH_Y+0,6, la chiude la cabina
  const BOOTH_Y = 4.3,
    boothLow = BOOTH_Y - 0.5,
    boothHigh = BOOTH_Y + 0.6;
  box(14.6, boothLow - H, 0.07, cinemaWall, 0, (boothLow + H) / 2, 6.34);
  box(14.6, CINEMA_H - boothHigh, 0.07, cinemaWall, 0, (CINEMA_H + boothHigh) / 2, 6.34);
  for (const side of [-1, 1])
    box(6.5, boothHigh - boothLow, 0.07, cinemaWall, side * 4.05, (boothLow + boothHigh) / 2, 6.34);
  const rugMap = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#502030';
    g.fillRect(0, 0, w, h);
    for (const x of [9, 17, w - 18, w - 10]) {
      g.fillStyle = '#b08b59';
      g.fillRect(x, 0, 2, h);
    }
    g.strokeStyle = '#754050';
    g.lineWidth = 2;
    for (let j = -1; j < 9; j++)
      for (let i = 0; i < 4; i++) {
        const x = 35 + i * 61,
          y = j * 64 + (i % 2) * 32;
        g.beginPath();
        g.moveTo(x, y - 17);
        g.lineTo(x + 12, y);
        g.lineTo(x, y + 17);
        g.lineTo(x - 12, y);
        g.closePath();
        g.stroke();
      }
  });
  rugMap.wrapT = THREE.RepeatWrapping;
  rugMap.repeat.y = 5;
  const aisleMat = dark(new THREE.MeshStandardMaterial({ map: rugMap, roughness: 1 }), 'moquette');
  // Si entra in piano dalla Lobby (pianerottolo a quota 0), poi una rampa continua, senza gradini, scende di
  // CINEMA_DROP fino alla prima fila; davanti allo schermo il pavimento è in piano
  const RAMP0 = 7.285,
    RAMP1 = 15.44,
    rampLen = Math.hypot(RAMP1 - RAMP0, CINEMA_DROP),
    rampTilt = Math.atan2(CINEMA_DROP, RAMP1 - RAMP0);
  const rampMid = (RAMP0 + RAMP1) / 2;
  function cinemaFloor(x, z) {
    if (Math.abs(x) >= 7 || z < RAMP0) return 0;
    if (z >= RAMP1) return -CINEMA_DROP;
    return (-CINEMA_DROP * (z - RAMP0)) / (RAMP1 - RAMP0);
  }
  const tierCarpet = dark(std('#482435', 0.98), 'moquette');
  box(13.95, CINEMA_DROP, RAMP0 - 6.06, tierCarpet, 0, -CINEMA_DROP / 2, (6.06 + RAMP0) / 2); // pianerottolo d'ingresso
  plane(13.94, rampLen, tierCarpet, 0, -CINEMA_DROP / 2, rampMid, 0, -Math.PI / 2 + rampTilt); // rampa
  // corsie: sul pianerottolo, sulla rampa e in piano davanti allo schermo
  for (const x of [0, -5.12, 5.12]) {
    const w = x === 0 ? 2.13 : 1.27;
    plane(w, RAMP0 - 6.55, aisleMat, x, 0.008, (6.55 + RAMP0) / 2, 0, -Math.PI / 2);
    plane(w, rampLen, aisleMat, x, 0.008 - CINEMA_DROP / 2, rampMid, 0, -Math.PI / 2 + rampTilt);
    plane(w, 17.35 - RAMP1, aisleMat, x, 0.008 - CINEMA_DROP, (RAMP1 + 17.35) / 2, 0, -Math.PI / 2);
  }
  const amber = glow('#ffbb6b', 1.5);
  for (const x of [-1.06, 1.06]) {
    box(0.028, 0.015, RAMP0 - 6.35, amber, x, 0.014, (6.35 + RAMP0) / 2);
    box(0.028, 0.015, rampLen, amber, x, 0.014 - CINEMA_DROP / 2, rampMid).rotation.x = rampTilt;
  }
  const cinemaSofas = [];
  for (let row = 0; row < 5; row++) {
    const z = 8.1 + row * 1.63;
    // per fila due divanetti doppi a sinistra e due a destra (4 posti per parte), vicini alla corsia centrale;
    // ognuno in piano, all'altezza della rampa
    for (const x of [-3.37, -1.85, 1.85, 3.37]) {
      const level = cinemaFloor(x, z);
      const sofa = new THREE.Group();
      sofa.position.set(x, level, z);
      scene.add(sofa);
      cinemaSofas.push(sofa);
      // finché non arriva il divanetto in pelle nera fatto in Blender, una sagoma semplice
      const standIn = new THREE.Group();
      sofa.add(standIn);
      box(1.28, 0.19, 0.88, darkWood, 0, 0.18, 0, standIn);
      for (const off of [-0.3, 0.3])
        (box(0.5, 0.16, 0.62, velvet, off, 0.42, -0.07, standIn),
          box(0.5, 0.66, 0.2, velvet, off, 0.82, -0.33, standIn));
      for (const off of [-0.66, 0.66]) box(0.15, 0.58, 0.86, velvet, off, 0.4, 0, standIn);
      solid(x - 0.74, x + 0.74, z - 0.56, z + 0.51);
      spots.push({
        x,
        z,
        hx: 0.74,
        hz: 0.5,
        pad: 0.68,
        label: 'Siediti · Cinema',
        sit: true,
        act: () => (app.sit ? app.sit(app.projection()?.id) : app.open('cinema-streamer'))
      });
    }
  }
  // Applique del cinema di Blender (blender/applique_cinema.blend → models/applique_cinema.glb): mezzo cilindro di
  // bronzo con anelli d'ottone, luce che esce sopra e sotto; una tra ogni coppia di pannelli fonoassorbenti, 5 per
  // parete, a istanze. Sul muro un ventaglio di luce calda sopra e uno sotto; col film si abbassano.
  const sconceSpots = [];
  for (const z of [9.26, 11.18, 13.1, 15.02, 16.94])
    for (const side of [-1, 1]) sconceSpots.push([side * 7.0, 2.05, z, (-side * Math.PI) / 2]);
  const washMat = new THREE.MeshBasicMaterial({
    map: canvasTex(64, 128, (g, w, h) => {
      const r = g.createRadialGradient(w / 2, h, 0, w / 2, h, h);
      r.addColorStop(0, 'rgba(255,190,120,.9)');
      r.addColorStop(0.45, 'rgba(255,160,90,.28)');
      r.addColorStop(1, 'rgba(255,150,80,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
    }),
    transparent: true,
    opacity: 0.165,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  for (const [x, y, z, yaw] of sconceSpots) {
    const off = Math.sign(x) * -0.012;
    plane(0.7, 0.9, washMat, x + off, y + 0.71, z, yaw);
    const down = plane(0.7, 0.9, washMat, x + off, y - 0.71, z, yaw);
    down.rotation.z = Math.PI;
  }
  let sconceLight = null;
  nuovoCaricatore().load(new URL('models/applique_cinema.glb', import.meta.url).href, gltf => {
    gltf.scene.updateMatrixWorld(true);
    const up = new THREE.Vector3(0, 1, 0),
      one = new THREE.Vector3(1, 1, 1),
      q = new THREE.Quaternion(),
      m = new THREE.Matrix4();
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (o.material.name === 'luce_applique') {
        sconceLight = o.material;
        o.material.toneMapped = false;
      }
      const set = new THREE.InstancedMesh(o.geometry, o.material, sconceSpots.length);
      sconceSpots.forEach(([x, y, z, yaw], i) =>
        set.setMatrixAt(
          i,
          m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, yaw), one).multiply(o.matrixWorld)
        )
      );
      scene.add(set);
    });
    kit.setProjector(kit.proiezione.filmOn);
  });
  // divanetti reclinabili in pelle nera fatti in Blender (blender/divanetto.blend → models/divanetto.glb):
  // due posti con cuciture a canali, poggiatesta, braccioli con portabicchiere cromato e tasto di regolazione
  nuovoCaricatore().load(new URL('models/divanetto.glb', import.meta.url).href, gltf => {
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      dark(o.material, o.material.metalness < 0.5 && o.material.name !== 'tasto' ? 'pelle' : null);
      // pelle opaca: niente macchie di luce delle lampade di sala (le parti di metallo restano come sono)
      if (o.material.metalness < 0.5) o.material.roughness = Math.max(o.material.roughness, 0.85);
      if (o.material.name === 'tasto') {
        o.material.emissive = new THREE.Color('#3a8cff');
        o.material.emissiveIntensity = 0.9;
      }
    });
    for (const sofa of cinemaSofas) {
      sofa.clear();
      sofa.add(gltf.scene.clone());
    }
  });
  // luci di sala basse, da cinema; col film in proiezione si abbassano ancora (setProjector)
  const hallLights = [point('#ffb782', 2.4, 0, 2.55, 10, 11), point('#bac9f0', 2.8, 0, 2.7, 16, 9)];
  const screenPleats = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++)
      screenPleats.push(
        box(
          0.18,
          wallTall,
          0.18,
          velvet,
          side * (4.06 + i * 0.32),
          wallMidY,
          CINEMA_END - 0.42 + (i % 2) * 0.12
        )
      );
  nuovoCaricatore().load(new URL('models/tende.glb', import.meta.url).href, gltf => {
    const door = gltf.scene.getObjectByName('tenda_porta'),
      wide = gltf.scene.getObjectByName('tenda_schermo');
    gltf.scene.traverse(o => {
      if (o.isMesh) {
        o.material.side = THREE.DoubleSide;
        o.material.color?.multiplyScalar(1.15);
      }
    });
    // ingresso: ogni pannello si apre ancora quando ci si avvicina (scala in larghezza)
    curtains.forEach((panel, i) => {
      const side = i ? 1 : -1,
        m = door.clone();
      m.position.set(0, 0.04, 0);
      m.scale.x = -side;
      panel.geometry = new THREE.BufferGeometry();
      panel.add(m);
    });
    // tende colorate nei passaggi delle altre sale (stesso velluto, un colore per sala); si aprono avvicinandosi
    for (const [cx, cz, ry, color] of [
      [-7, 0, Math.PI / 2, '#5a1f96'],
      [7, 0, Math.PI / 2, '#1d6a3a'],
      [0, -6.23, 0, '#1c4a9c']
    ]) {
      const tint = door.material.clone();
      tint.color.set(color);
      tint.side = THREE.DoubleSide;
      const panels = [];
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group(),
          m = door.clone();
        m.material = tint;
        // lungo il muro: verso il centro della porta (il pannello è largo 1,15 m, la porta 2,6 m)
        const along = ry
          ? new THREE.Vector3(0, 0, side * (DOOR + 0.02))
          : new THREE.Vector3(side * (DOOR + 0.02), 0, 0);
        pivot.position.set(cx + along.x, 0.04, cz + along.z);
        pivot.rotation.y = ry;
        // Lascia una fessura al centro e registra il pivot per l'apertura di prossimità.
        m.scale.x = (ry ? side : -side) * 0.74;
        pivot.add(m);
        scene.add(pivot);
        panels.push(pivot);
      }
      doorCurtains.push({ cx, cz, panels });
    }
    // ai lati dello schermo: una tenda larga per parte al posto delle pieghe a blocchi
    for (const b of screenPleats) b.removeFromParent();
    // alte fino al tetto del cinema (il modello è alto quanto le altre stanze)
    // Tende ai lati dello schermo: velluto a pieghe alto dal pavimento al tetto, contro la parete dello schermo, dal
    // bordo dello schermo al muro. Fatte qui (il modello tenda_schermo era alto come le altre stanze e andava stirato).
    const wideMat = wide.material.clone();
    wideMat.side = THREE.DoubleSide;
    dark(wideMat);
    const curtainW = 7 - (SCREEN_W / 2 + 0.12),
      folds = 11;
    const cloth = new THREE.PlaneGeometry(curtainW, wallTall, folds * 10, 30),
      cp = cloth.attributes.position;
    for (let k = 0; k < cp.count; k++) {
      const u = cp.getX(k) / curtainW + 0.5,
        v = cp.getY(k) / wallTall + 0.5;
      // pieghe più fitte in alto (arricciate al bastone), più morbide e larghe in basso; orlo appena mosso
      const depth = 0.07 + 0.06 * (1 - v),
        wave = Math.sin(u * folds * 2 * Math.PI + 0.6 * Math.sin(v * 3.1)) * depth;
      cp.setZ(k, wave + 0.02 * Math.sin(u * 37 + v * 5) * (1 - v));
      if (v < 0.02) cp.setY(k, cp.getY(k) + 0.03 * Math.sin(u * 23));
    }
    cloth.computeVertexNormals();
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(cloth, wideMat),
        cx = side * (SCREEN_W / 2 + 0.12 + curtainW / 2);
      m.position.set(cx, wallMidY, CINEMA_END - 0.3);
      m.rotation.y = Math.PI;
      scene.add(m);
      solid(cx - curtainW / 2, cx + curtainW / 2, CINEMA_END - 0.55, CINEMA_END); // stanno contro il muro: non ci si entra
    }
  });
  box(SCREEN_W + 0.12, SCREEN_H + 0.135, 0.12, darkWood, 0, SCREEN_Y, CINEMA_END - 0.47);
  // cinema spento: insegna con sipario di velluto e cornice déco dorata (cinema-sign.js)
  const standby = new THREE.MeshBasicMaterial({
    map: canvasTex(1024, 576, drawCinemaSign),
    color: new THREE.Color(0.85, 0.85, 0.85)
  });
  const screenMesh = plane(SCREEN_W, SCREEN_H, standby, 0, SCREEN_Y, CINEMA_END - 0.56, Math.PI);
  // luci calcolate in Blender con Media e Alta (luci-calcolate.js): seguono le luci di sala e i materiali che col film
  // si abbassano; con la Bassa la sala resta com'era
  creaLuciCalcolate(scene, 'cinema', { schermo: () => kit.proiezione?.luceSchermo });
  const aperture = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    blending: THREE.NoBlending,
    depthWrite: false
  });
  return {
    BOOTH_Y,
    amber,
    aperture,
    cinemaFloor,
    cinemaShade,
    cinemaSofas,
    cinemaWall,
    curtains,
    dark,
    doorCurtains,
    hallLights,
    screenMesh,
    standby,
    washMat,
    get sconceLight() {
      return sconceLight;
    },
    set sconceLight(v) {
      sconceLight = v;
    }
  };
}
