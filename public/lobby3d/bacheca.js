import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { canvasTex } from './textures.js?v=0545bdbd8d';

export function buildBoard(kit) {
  const {
    actB,
    app,
    box,
    camera,
    contact,
    el,
    glow,
    groundTint,
    host,
    plane,
    rbox,
    renderer,
    resetMovement,
    scene,
    solid,
    spots,
    std
  } = kit;
  // ---------- bacheca e avvisi (parete di sinistra dell'atrio, a sinistra della lavagna dei Settings) ----------
  // Da lontano si vedono i foglietti appuntati sul sughero: avvisi, chat, podio e top 5. Con "Apri" la vista si mette
  // davanti alla bacheca e la bacheca diventa vera: la chat e gli avvisi dell'app stanno sopra il sughero (si legge,
  // si scrive, si apre un avviso), senza finestre a parte. Esc o ✕ sulla bacheca per tornare a camminare.
  const bdX = -6.765,
    bdZ = -3.6,
    bdW = 1.62,
    bdH = 1.5,
    BW = 1024,
    BH = 948; // guarda verso +x (il centro dell'atrio)
  rbox(bdW + 0.1, bdH + 0.1, 0.07, 0.025, std('#5a3a22', 0.55), bdX - 0.04, 1.5, bdZ).rotation.y =
    Math.PI / 2;
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = BW;
  boardCanvas.height = BH;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 4;
  const boardMesh = plane(
    bdW,
    bdH,
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }),
    bdX,
    1.5,
    bdZ,
    Math.PI / 2
  );
  spots.push({
    x: bdX + 0.32,
    z: bdZ,
    hx: 0.3,
    hz: bdW / 2,
    pad: 1.1,
    label: 'Bacheca e avvisi',
    where: 'Lobby',
    board: true,
    act: () => openBoard()
  });
  const firstName = n =>
    String(n || '')
      .split(' ')[0]
      .slice(0, 14);
  const cork = (() => {
    const c = document.createElement('canvas');
    c.width = BW;
    c.height = BH;
    const g = c.getContext('2d');
    g.fillStyle = '#b98a5a';
    g.fillRect(0, 0, BW, BH);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle =
        'rgba(' +
        ((90 + Math.random() * 60) | 0) +
        ',' +
        ((55 + Math.random() * 40) | 0) +
        ',25,' +
        (0.18 + Math.random() * 0.25) +
        ')';
      g.fillRect(Math.random() * BW, Math.random() * BH, 3 + Math.random() * 5, 2 + Math.random() * 4);
    }
    return c;
  })();
  const PODIUM = [
    [1, '#c3c7cf', 0.66],
    [0, '#d9b44a', 1],
    [2, '#c98b52', 0.48]
  ]; // 2°, 1°, 3°
  let boardKey = '',
    boardAt = 0;
  // disegno della bacheca vista da lontano (sughero, foglietti, podio)
  function paintBoard(force) {
    const data = app.board?.() || {};
    const notices = (app.notices?.() || (data.notices || []).slice().reverse()).slice(0, 4),
      chat = (data.messages || []).slice(-6),
      top = (data.leaderboard || []).slice(0, 5);
    const key = JSON.stringify([
      notices.map(n => n.id),
      chat.map(m => m.id || m.at),
      top.map(r => [r.id, r.wins])
    ]);
    if (!force && key === boardKey) return;
    boardKey = key;
    const g = boardCanvas.getContext('2d');
    g.drawImage(cork, 0, 0);
    g.fillStyle = '#2b2140';
    g.font = 'bold 60px "Arial Black", Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('Bacheca e avvisi', BW / 2, 70);
    const note = (x, y, nw, nh, color, title, tilt, body) => {
      g.save();
      g.translate(x + nw / 2, y + nh / 2);
      g.rotate(tilt);
      g.translate(-nw / 2, -nh / 2);
      g.shadowColor = 'rgba(0,0,0,.35)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 6;
      g.fillStyle = color;
      g.fillRect(0, 0, nw, nh);
      g.shadowColor = 'transparent';
      g.fillStyle = '#d62828';
      g.beginPath();
      g.arc(nw / 2, 16, 11, 0, 7);
      g.fill();
      g.fillStyle = '#2a2230';
      g.textAlign = 'left';
      g.font = 'bold 38px Arial, sans-serif';
      g.fillText(title, 22, 68);
      body(nw, nh);
      g.restore();
    };
    const lines = (list, nw, y0, step, font) => {
      g.font = font;
      g.fillStyle = '#2a2230';
      g.textAlign = 'left';
      list.forEach((t, i) => {
        let s2 = String(t);
        while (g.measureText(s2).width > nw - 44 && s2.length > 3) s2 = s2.slice(0, -2);
        if (s2 !== String(t)) s2 += '…';
        g.fillText(s2, 22, y0 + i * step);
      });
    };
    note(30, 105, 450, 420, '#fff6b8', '🔔 Avvisi', -0.02, nw =>
      lines(
        notices.length ? notices.map(n => n.text) : ['Nessun avviso'],
        nw,
        118,
        72,
        '28px Arial, sans-serif'
      )
    );
    note(505, 100, 490, 815, '#d8f1ff', '💬 Chat', 0.012, nw =>
      lines(
        chat.length
          ? chat.flatMap(m => [firstName(m.name) + ':', '  ' + (m.text || '')])
          : ['Scrivi alla Lobby'],
        nw,
        118,
        56,
        '28px "Segoe Print", "Comic Sans MS", Arial, sans-serif'
      )
    );
    note(30, 545, 450, 375, '#e6ffd8', '🏆 Classifica', -0.012, () => {
      // podio disegnato: 2° · 1° · 3°, con il nome sopra ogni gradino
      PODIUM.forEach(([i, color, k], col) => {
        const x = 30 + col * 132,
          hgt = 120 * k,
          y = 250 - hgt;
        g.fillStyle = color;
        g.fillRect(x, y, 120, hgt);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(x, y + hgt - 6, 120, 6);
        g.fillStyle = '#fff';
        g.font = 'bold 44px "Arial Black", Arial';
        g.textAlign = 'center';
        g.fillText(String(i + 1), x + 60, y + hgt / 2 + 16);
        g.fillStyle = '#2a2230';
        g.font = 'bold 24px Arial';
        g.fillText(top[i] ? firstName(top[i].name) : '—', x + 60, y - 12);
      });
      g.textAlign = 'left';
      g.font = '24px Arial';
      top.slice(3, 5).forEach((r, i) => g.fillText(i + 4 + '. ' + r.name + ' · ' + r.wins, 30, 300 + i * 34));
      if (!top.length) g.fillText('Nessuna vittoria', 30, 300);
    });
    boardTex.needsUpdate = true;
  }
  paintBoard(true);
  // la bacheca "vera": un foglio grande come la bacheca, messo sul sughero con la prospettiva della telecamera
  const boardDom = document.createElement('div');
  boardDom.className = 'l3d-cork';
  boardDom.hidden = true;
  boardDom.innerHTML =
    '<div class="cork-title">Bacheca e avvisi<button class="cork-close" aria-label="Torna a camminare">✕</button></div>' +
    '<section class="cork-note cork-yellow cork-notices"><h3>🔔 Avvisi</h3><div data-slot="notices"></div></section>' +
    '<section class="cork-note cork-blue cork-chat"><h3>💬 Chat</h3><div data-slot="chat"></div></section>' +
    '<section class="cork-note cork-green cork-rank"><h3>🏆 Classifica</h3><div class="cork-podium"></div><ol class="cork-top"></ol></section>';
  el.append(boardDom);
  const boardStyle = document.createElement('style');
  boardStyle.textContent =
    '.l3d-cork{position:absolute;left:0;top:0;width:' +
    BW +
    'px;height:' +
    BH +
    'px;transform-origin:0 0;z-index:2;background:url(' +
    cork.toDataURL('image/jpeg', 0.8) +
    ');color:#2a2230;font:26px/1.3 system-ui,Arial,sans-serif}' +
    '.l3d-cork[hidden]{display:none}.cork-title{position:absolute;left:0;right:0;top:14px;text-align:center;font:bold 56px "Arial Black",Arial,sans-serif;color:#2b2140}' +
    '.l3d-cork .cork-close{position:absolute;right:20px;top:0;width:68px!important;height:68px;min-height:68px;padding:0!important;font-size:34px!important;border-radius:50%;background:#2b2140!important;color:#fff!important;border:0!important}' +
    '.cork-note{position:absolute;box-shadow:0 8px 18px #0006;padding:14px 20px;overflow:hidden;display:flex;flex-direction:column}.cork-note h3{margin:0 0 8px;font:bold 36px Arial,sans-serif}' +
    '.cork-yellow{background:#fff6b8;left:30px;top:105px;width:450px;height:420px;transform:rotate(-1deg)}.cork-blue{background:#d8f1ff;left:505px;top:100px;width:490px;height:815px;transform:rotate(.6deg)}.cork-green{background:#e6ffd8;left:30px;top:545px;width:450px;height:375px;transform:rotate(-.6deg)}' +
    '.cork-note [data-slot]{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px}' +
    '.l3d-cork #chat-messages{flex:1;min-height:0;max-height:none;overflow:auto;font-size:24px}' +
    '.l3d-cork .chat-message{display:flex;gap:10px;align-items:flex-start;margin:6px 0}.l3d-cork .chat-message.mine{flex-direction:row-reverse}' +
    '.l3d-cork .chat-copy{background:#fffdf4!important;color:#2a2230!important;border:2px solid #2a2230;border-radius:16px;padding:8px 14px;box-shadow:2px 3px 0 #2a223055;max-width:80%;font-family:\"Comic Sans MS\",\"Comic Neue\",\"Segoe Print\",cursive}' +
    '.l3d-cork .chat-message.mine .chat-copy{background:#fff1c2!important}.l3d-cork .chat-copy small{display:block;font-size:18px;color:#6a5d70!important}.l3d-cork .chat-copy p{margin:2px 0 0;font-size:25px;color:#2a2230!important}' +
    '.l3d-cork #chat-form{display:flex;gap:8px;order:2}.l3d-cork #chat-input{flex:1;font-size:26px;padding:10px;border-radius:10px;border:2px solid #8fb3c9;background:#fff;color:#111}.l3d-cork #chat-send{width:auto!important;font-size:24px!important;padding:8px 16px!important}' +
    '.l3d-cork #notices-list{font-size:22px;color:#2a2230}.l3d-cork #notices-list *{color:#2a2230}.l3d-cork #notices-list button{font-size:20px!important;width:auto!important}' +
    '.cork-podium{display:flex;align-items:flex-end;gap:10px;height:190px}.cork-podium div{flex:1;text-align:center;border-radius:10px 10px 0 0;font:bold 24px Arial;color:#231400;padding-top:8px;position:relative}.cork-podium div span{position:absolute;left:0;right:0;top:-34px;font:bold 22px Arial;color:#2a2230}' +
    '.cork-top{margin:8px 0 0;padding-left:34px;font-size:22px}.cork-top li{margin:2px 0}';
  document.head.append(boardStyle);
  const moved = [];
  let boardOpen = false;
  function moveInto(node, slot) {
    if (!node) return;
    moved.push([node, node.parentNode, node.nextSibling]);
    slot.append(node);
  }
  function paintRank() {
    const rows = (app.board?.() || {}).leaderboard || [];
    const pod = boardDom.querySelector('.cork-podium');
    pod.replaceChildren();
    for (const [i, color, k] of PODIUM) {
      const d = document.createElement('div');
      d.style.background = color;
      d.style.height = Math.round(150 * k) + 'px';
      d.textContent = String(i + 1);
      const n = document.createElement('span');
      n.textContent = rows[i] ? firstName(rows[i].name) + ' · ' + rows[i].wins : '—';
      d.append(n);
      pod.append(d);
    }
    const ol = boardDom.querySelector('.cork-top');
    ol.replaceChildren();
    ol.start = 4;
    rows.slice(3, 5).forEach(r => {
      const li = document.createElement('li');
      li.textContent = r.name + ' · ' + r.wins;
      ol.append(li);
    });
  }
  function openBoard() {
    if (boardOpen) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    boardOpen = true;
    resetMovement();
    const chatSlot = boardDom.querySelector('[data-slot="chat"]');
    moveInto(document.getElementById('chat-messages'), chatSlot);
    moveInto(document.getElementById('chat-form'), chatSlot);
    moveInto(document.getElementById('notices-list'), boardDom.querySelector('[data-slot="notices"]'));
    app.noticesSeen?.(); // bacheca aperta: avvisi letti e lista aggiornata
    paintRank();
    boardDom.hidden = false;
    actB.hidden = true;
  }
  function closeBoard() {
    if (!boardOpen) return;
    boardOpen = false;
    boardDom.hidden = true;
    for (const [node, parent, next] of moved.splice(0).reverse())
      parent.insertBefore(node, next && next.parentNode === parent ? next : null);
  }
  boardDom.addEventListener('click', e => {
    if (e.target.closest('.cork-close')) closeBoard();
  });
  // la vista davanti alla bacheca e il foglio sopra il sughero, con la stessa prospettiva della scena
  const boardM = new THREE.Matrix4(),
    boardVp = new THREE.Matrix4();
  const boardPx = new THREE.Matrix4().set(
    bdW / BW,
    0,
    0,
    -bdW / 2,
    0,
    -bdH / BH,
    0,
    bdH / 2,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1
  );
  function focusBoard() {
    const vf = THREE.MathUtils.degToRad(camera.fov),
      hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const d = Math.max((bdH / 2 + 0.05) / Math.tan(vf / 2), (bdW / 2 + 0.04) / Math.tan(hf / 2));
    camera.up.set(0, 1, 0);
    camera.position.set(bdX + d, 1.5, bdZ);
    camera.lookAt(bdX, 1.5, bdZ);
    camera.updateMatrixWorld();
    const w = host.clientWidth / 2,
      h = host.clientHeight / 2;
    boardVp.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1);
    boardMesh.updateMatrixWorld();
    boardM
      .copy(boardVp)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(boardMesh.matrixWorld)
      .multiply(boardPx);
    boardDom.style.transform = 'matrix3d(' + boardM.elements.join(',') + ')';
  }
  for (const ev of ['pointerdown', 'keydown', 'keyup', 'wheel'])
    boardDom.addEventListener(ev, e => e.stopPropagation());
  // tappeto, divani, piante
  const loader = new THREE.TextureLoader();
  function loadPrint(file) {
    const map = loader.load(new URL(file, import.meta.url).href);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return map;
  }
  const clubArt = loadPrint('binottoland.jpg'),
    racingArt = loadPrint('corsa-competizione.jpg');
  const brassEdge = std('#ba935e', 0.36);
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(2.32, 96),
    new THREE.MeshStandardMaterial({
      map: clubArt,
      roughness: 0.81,
      emissiveMap: clubArt,
      emissive: 0xffffff,
      emissiveIntensity: 0.18
    })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.012, 0.6);
  scene.add(rug);
  const rim = new THREE.Mesh(new THREE.RingGeometry(2.32, 2.39, 96), brassEdge);
  rim.rotation.copy(rug.rotation);
  rim.position.copy(rug.position);
  scene.add(rim);
  function framedPrint(map, x, z, yaw, y = 1.82) {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.rotation.y = yaw;
    scene.add(frame);
    rbox(1.3, 1.3, 0.055, 0.02, brassEdge, 0, 0, 0, frame);
    box(1.25, 1.25, 0.034, std('#201d23', 0.76), 0, 0, 0.038, frame);
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(1.13, 1.13),
      new THREE.MeshBasicMaterial({ map, toneMapped: false })
    );
    print.position.z = 0.058;
    frame.add(print);
    box(0.65, 0.04, 0.11, brassEdge, 0, 0.72, 0.08, frame);
    box(0.58, 0.014, 0.09, glow('#ffe0ad', 1.3), 0, 0.696, 0.08, frame);
  }
  // sala giochi: sulla parete del murale (sud), tra la roulette e i flipper; prima stava dietro i cabinati di Binotto
  // GT, che lo coprivano (17 dicembre 2026, il proprietario)
  framedPrint(clubArt, -15.45, 5.97, Math.PI, 1.95);
  // nel biliardo più su: la cornice toccava il battisedia, che lì è a 1,2 m (13 dicembre 2026, il proprietario)
  framedPrint(racingArt, 18.88, -3.25, -Math.PI / 2, 2.0);
  const sofaM = std('#3f5d7a', 0.9),
    legM = std('#2a1a12', 0.5);
  // il divano dal lato del biliardo a x 3,285 (8 dicembre 2026, spostato dal proprietario in blender/sala-giochi.blend
  // per far posto al distributore delle birre); quello dal lato della sala giochi resta a -3,6
  const sofaX = sx => (sx < 0 ? -3.6 : 3.285);
  const velluti = new Map(); // i materiali di velluto dei divani, uno per colore
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    // divani morbidi: spigoli tondi e cuscini
    rbox(2.2, 0.3, 0.9, 0.06, sofaM, 0, 0.24, 0, g);
    rbox(2.2, 0.62, 0.22, 0.08, sofaM, 0, 0.62, 0.36, g);
    for (const cx of [-0.5, 0.5]) rbox(0.98, 0.13, 0.7, 0.05, std('#4a6c8c', 0.95), cx, 0.45, -0.07, g);
    for (const ax of [-1.02, 1.02]) rbox(0.2, 0.55, 0.9, 0.07, sofaM, ax, 0.42, 0, g);
    for (const lx of [-0.95, 0.95])
      for (const lz of [-0.35, 0.35]) box(0.06, 0.1, 0.06, legM, lx, 0.05, lz, g);
    g.position.set(sofaX(sx), 0, 5.3);
    scene.add(g);
    // divani capitonné in pelle a due colori fatti in Blender (blender/divano_lobby.blend): petrolio e senape, bordeaux e crema
    nuovoCaricatore().load(
      new URL(sx < 0 ? 'models/divano_lobby.glb' : 'models/divano_lobby_bordeaux.glb', import.meta.url).href,
      gltf => {
        g.clear();
        // velluto al posto della pelle, stessi colori (13 dicembre 2026, scelta del proprietario): la lucentezza morbida
        // del pelo (sheen); con Media e Alta anche la trama del velluto (luci-calcolate.js, userData.tipo)
        gltf.scene.traverse(o => {
          if (!o.isMesh || !/^pelle_/.test(o.material.name)) return;
          const p = o.material;
          o.material =
            velluti.get(p.name) ||
            new THREE.MeshPhysicalMaterial({
              name: p.name.replace('pelle_', 'velluto_'),
              color: p.color,
              roughness: 0.92,
              sheen: 1,
              sheenRoughness: 0.45,
              sheenColor: p.color.clone().lerp(new THREE.Color('#ffffff'), 0.35)
            });
          o.material.userData.tipo = 'velluto';
          velluti.set(p.name, o.material);
        });
        gltf.scene.rotation.y = Math.PI;
        g.add(gltf.scene);
      }
    );
    for (const o of [-0.5, 0.5])
      spots.push({
        x: sofaX(sx) + o,
        z: 4.75,
        hx: 0.25,
        hz: 0.12,
        pad: 0.45,
        label: 'Siediti',
        where: 'Lobby',
        seat: true,
        px: sofaX(sx) + o,
        pz: 5.2,
        yaw: 0
      });
    solid(sofaX(sx) - 1.12, sofaX(sx) + 1.12, 4.85, 5.8);
  }
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.05, 32),
    new THREE.MeshPhysicalMaterial({ color: '#6b4226', roughness: 0.35, clearcoat: 0.8 })
  );
  table.position.set(-2, 0.45, 4.6);
  scene.add(table);
  box(0.08, 0.44, 0.08, legM, -2, 0.22, 4.6);
  solid(-2.58, -1.42, 4.02, 5.18);
  const plant = (x, z) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 20), std('#b5633d', 0.8));
    pot.position.set(x, 0.25, z);
    scene.add(pot);
    // Lance-shaped leaves grow in fans from the crown.
    const vertices = [],
      indices = [],
      colors = [];
    for (let i = 0; i < 22; i++) {
      const angle = i * 2.4,
        spread = 0.19 + (0.27 * (i % 5)) / 4,
        height = 0.53 + (0.48 * ((i * 7) % 11)) / 10;
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const tint = new THREE.Color(['#456d43', '#63834b', '#385d42', '#739156'][i % 4]);
      const start = vertices.length / 3;
      for (let ring = 0; ring <= 6; ring++) {
        const t = ring / 6,
          r = t * t * spread,
          half = 0.065 * Math.sin(Math.PI * t) + 0.001;
        const y = 0.44 + height * Math.sin(t * 1.85);
        for (const side of [-1, 0, 1]) {
          vertices.push(
            dx * r - dz * side * half,
            y + (side === 0 ? 0.024 : 0) * Math.sin(Math.PI * t),
            dz * r + dx * side * half
          );
          const light = side === 0 ? 1.14 : 0.82;
          colors.push(tint.r * light, tint.g * light, tint.b * light);
        }
        if (ring > 0) {
          const n = start + ring * 3;
          indices.push(n - 3, n, n - 2, n - 2, n, n + 1, n - 2, n + 1, n - 1, n - 1, n + 1, n + 2);
        }
      }
    }
    const foliage = new THREE.BufferGeometry();
    foliage.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    foliage.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    foliage.setIndex(indices);
    foliage.computeVertexNormals();
    const leaves = new THREE.Mesh(
      foliage,
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.81 })
    );
    leaves.position.set(x, 0, z);
    scene.add(leaves);
    groundTint(x, z, 0.85, 0.85, contact);
    solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
  };
  plant(-6.4, -5.4);
  plant(6.192, -5.526); // spostata dal proprietario il 9 dicembre 2026 (blender/sala-giochi.blend)
  plant(-5.475, 5.55); // la terza accanto al divano, l'angolo è dei popcorn
  // cartelli sopra le porte
  function doorSign(title, color, x, yaw) {
    const group = new THREE.Group();
    group.position.set(x, 2.92, 0);
    group.rotation.y = yaw;
    scene.add(group);
    const board = box(2.78, 0.44, 0.055, std('#161723', 0.45), 0, 0, 0, group);
    const map = canvasTex(1024, 164, (g, w, h) => {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.font = '600 88px "Trebuchet MS", sans-serif';
      g.shadowColor = color;
      g.shadowBlur = 15;
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.strokeText(title.toUpperCase(), w / 2, h / 2);
      g.shadowBlur = 2;
      g.lineWidth = 1.5;
      g.strokeStyle = '#fff7eb';
      g.strokeText(title.toUpperCase(), w / 2, h / 2);
    });
    const letters = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 0.42),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
    );
    letters.position.z = 0.035;
    board.add(letters);
    for (const y of [-0.206, 0.206]) box(2.62, 0.012, 0.014, glow(color, 1.45), 0, y, 0.03, group);
    return group;
  }
  // ogni porta ha il cartello da tutte e due le parti: dall'atrio il nome della sala, dalla sala "Atrio"
  // (staccati di qualche centimetro dalla parete, sopra l'architrave a 2,5 m)
  doorSign('Sala biliardo', '#82ddbd', 6.8, -Math.PI / 2);
  doorSign('Sala giochi', '#61d7ff', -6.8, Math.PI / 2);
  doorSign('Lobby', '#ffd23f', 7.2, Math.PI / 2);
  doorSign('Lobby', '#ffd23f', -7.2, -Math.PI / 2);
  doorSign('Lobby', '#ffd23f', 0, Math.PI).position.set(0, 2.92, -6.34);
  doorSign('Lobby', '#ffd23f', 0, 0).position.set(0, 2.92, 6.34);

  return {
    boardStyle,
    closeBoard,
    doorSign,
    focusBoard,
    paintBoard,
    get boardAt() {
      return boardAt;
    },
    set boardAt(v) {
      boardAt = v;
    },
    get boardOpen() {
      return boardOpen;
    },
    set boardOpen(v) {
      boardOpen = v;
    }
  };
}
