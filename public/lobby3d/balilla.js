import * as THREE from 'three';
import { isTouchDevice } from '../touch-device.js?v=5806c563b0';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { roundBoxGeometry } from './shapes.js?v=acaec08552';
import { unisciPerMateriale } from './unisci.js?v=21c43f63d6';
import {
  rows,
  figureZ,
  L,
  W,
  R,
  GOAL,
  ROD_H,
  ROD_R,
  MAX_ANGLE,
  cornerHeight,
  cornerPlanes,
  readField,
  comanda,
  simulate,
  tableTuning
} from './balilla-rules.js?v=4ae4a167b7';
import { creaAnticipo, adesso, RIPETI } from './anticipo.js?v=3279d0611f';
import { creaEffetti, creaScritte, creaSensibilita, vibra, TINTE } from './effetti-tavolo.js?v=d2c0cf070c';
import { creaDisegno, creaDisplay } from './segnapunti-tavolo.js?v=11cb74485b';
// chi guarda (non seduto) vede il tavolo VIEW_DELAY ms indietro, con palla e aste mosse tra due messaggi già
// arrivati: niente salti quando la rete arriva a scatti (docs/partite-dal-vivo.md)
const VIEW_DELAY = 80;
const GIRA = 0.0105, // radianti per pixel di mouse: mezzo giro in 30 cm di schermo scarsi (300 pixel)
  SCORRE = 0.0041; // corsa della stecca per pixel (1 = metà corsa)

// posizione del tavolo nella sala giochi: messo dal proprietario in blender/sala-giochi.blend (6 dicembre 2026, poi
// spostato verso la porta per fare posto al ping pong), girato di 90 gradi (il campo lungo z). Tutto il resto
// (telecamera, mani sulle manopole, tocchi) passa da toWorld.
export const BALILLA_AT = { x: -10.49, z: -1.64, ry: -Math.PI / 2 }; // 10 dicembre: spostato dal proprietario in Blender
const TOP = 0.733; // piano del campo

// noCoin(): il server dice che mancano i gettoni (mostra INSERT COIN). La partita la paga uno solo, chi si siede al
// tavolo vuoto o chi chiede la partita nuova: il gettone lo scala il server (docs/gettoni.md, docs/balilla.md)
export function buildBalilla(scene, el, send, playSound, noCoin = () => {}) {
  // ---------- il tavolo ----------
  const table = new THREE.Group();
  table.position.set(BALILLA_AT.x, 0, BALILLA_AT.z);
  table.rotation.y = BALILLA_AT.ry;
  scene.add(table);
  table.updateMatrixWorld(true);
  // da coordinate del tavolo a coordinate della sala
  const toWorld = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(table.matrixWorld);
  const material = (color, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness: metalness ? 0.3 : 0.56 });
  const frame = material('#111214'),
    chrome = material('#bccbd4', 0.82),
    rubber = material('#202228'),
    white = material('#fff1cc'),
    pitch = material('#267943'),
    railLining = material('#3e6591');
  const brass = material('#c7a16c', 0.7),
    sole = material('#17202c'),
    skin = material('#e0b390'),
    hole = material('#07090c');
  const kits = [material('#ef4438'), material('#388cec')];
  function mesh(geo, mat, x, y, z, parent = table) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (w, h, d, m, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
  // spigoli arrotondati per il mobile del tavolo
  const rbox = (w, h, d, r, m, x, y, z, parent) => mesh(roundBoxGeometry(w, h, d, r), m, x, y, z, parent);
  function cylinder(radius, length, m, x, y, z, parent) {
    const c = mesh(new THREE.CylinderGeometry(radius, radius, length, 16), m, x, y, z, parent);
    c.rotation.x = Math.PI / 2;
    return c;
  }
  // misure: campo 120 × 70 cm (L, W), porta 20 cm, aste da 16 mm ogni 15 cm, asse a 8,5 cm dal campo
  const AXIS = TOP + ROD_H,
    RAIL = W + 0.015, // sponda laterale
    OUT = 0.43, // fianco esterno del mobile
    END = L + 0.06; // fondo con la porta
  // mobile disegnato qui finché non arriva quello fatto in Blender (blender/tavolo-balilla.blend → models/tavolo-balilla.glb)
  const cabinetStart = table.children.length;
  for (const x of [-(L - 0.03), L - 0.03])
    for (const z of [-0.29, 0.29]) {
      rbox(0.08, 0.59, 0.08, 0.012, chrome, x, 0.31, z);
      box(0.095, 0.03, 0.095, rubber, x, 0.016, z);
    }
  rbox(2 * END + 0.04, 0.17, 2 * RAIL + 0.06, 0.02, frame, 0, 0.645, 0);
  for (const sign of [-1, 1]) {
    box(2 * END, 0.016, 0.013, brass, 0, 0.585, (RAIL + 0.032) * sign);
    for (const x of [-(L - 0.01), L - 0.01]) box(0.1, 0.2, 0.013, chrome, x, 0.675, (RAIL + 0.033) * sign);
  }
  // panno da stadio: fasce chiare e scure tagliate a macchina, grana fine, bordi un po' più scuri. La stessa immagine
  // copre campo e rialzi, stesa dall'alto con le coordinate del tavolo (stendi)
  const prato = document.createElement('canvas');
  prato.width = 1024;
  prato.height = 600;
  {
    const c = prato.getContext('2d');
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#d3dccf';
      c.fillRect((i * 1024) / 10, 0, 103, 600);
    }
    let seme = 7;
    const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = caso() < 0.5 ? 'rgba(0,30,0,.07)' : 'rgba(255,255,220,.08)';
      c.fillRect(caso() * 1024, caso() * 600, 1.5, 3);
    }
    const bordo = c.createRadialGradient(512, 300, 250, 512, 300, 640);
    bordo.addColorStop(0, 'rgba(0,20,5,0)');
    bordo.addColorStop(1, 'rgba(0,20,5,.42)');
    c.fillStyle = bordo;
    c.fillRect(0, 0, 1024, 600);
  }
  const pratoTex = new THREE.CanvasTexture(prato);
  pratoTex.colorSpace = THREE.SRGBColorSpace;
  pratoTex.anisotropy = 8;
  function stendi(o) {
    table.updateMatrixWorld(true);
    o.updateWorldMatrix(true, false);
    const m = table.matrixWorld.clone().invert().multiply(o.matrixWorld),
      pos = o.geometry.attributes.position,
      uv = new Float32Array(pos.count * 2),
      v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      uv.set([(v.x + L) / (2 * L), (v.z + W) / (2 * W)], i * 2);
    }
    o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  pitch.map = pratoTex;
  const fallbackLines = [];
  box(2 * L, 0.014, 2 * W, pitch, 0, TOP, 0);
  for (const s of [-1, 1]) {
    const z = s * RAIL;
    rbox(2 * END + 0.04, 0.16, 0.03, 0.008, railLining, 0, 0.82, z);
    rbox(2 * END + 0.04, 0.012, 0.036, 0.005, chrome, 0, 0.895, z);
    // foro laterale di centrocampo da cui entra la palla
    const h = mesh(new THREE.CircleGeometry(0.022, 20), hole, 0, TOP + 0.026, z - s * 0.0155);
    h.rotation.y = s > 0 ? Math.PI : 0;
    mesh(new THREE.TorusGeometry(0.023, 0.003, 8, 24), chrome, 0, TOP + 0.026, z - s * 0.016);
  }
  for (const sign of [-1, 1]) {
    // fondo: due spalle ai lati della porta, porta larga 20 cm con la rete in gomma dietro
    for (const z of [-1, 1])
      rbox(
        END - L,
        0.16,
        W + 0.03 - GOAL,
        0.008,
        frame,
        sign * (L + (END - L) / 2),
        0.82,
        z * (GOAL + (W + 0.03 - GOAL) / 2)
      );
    box(0.018, 0.16, 2 * GOAL, rubber, sign * (END - 0.009), 0.82, 0);
    box(END - L, 0.02, 2 * GOAL, chrome, sign * (L + (END - L) / 2), 0.89, 0);
    box(END - L, 0.004, 2 * GOAL, hole, sign * (L + (END - L) / 2), TOP - 0.002, 0);
    const lineStart = table.children.length;
    // righe: fondo, area di porta e area grande
    box(2 * L - 0.04, 0.001, 0.003, white, 0, TOP + 0.008, sign * (W - 0.05));
    box(0.003, 0.001, 2 * W - 0.1, white, sign * (L - 0.02), TOP + 0.008, 0);
    for (const z of [-1, 1])
      box(0.08, 0.001, 0.003, white, sign * (L - 0.06), TOP + 0.009, z * (GOAL + 0.04));
    box(0.003, 0.001, 2 * (GOAL + 0.04), white, sign * (L - 0.1), TOP + 0.009, 0);
    for (const z of [-1, 1]) box(0.16, 0.001, 0.003, white, sign * (L - 0.1), TOP + 0.009, z * (GOAL + 0.11));
    box(0.003, 0.001, 2 * (GOAL + 0.11), white, sign * (L - 0.18), TOP + 0.009, 0);
    fallbackLines.push(...table.children.slice(lineStart));
  }
  const middleStart = table.children.length;
  box(0.003, 0.001, 2 * W - 0.1, white, 0, TOP + 0.009, 0);
  mesh(new THREE.RingGeometry(0.076, 0.079, 48), white, 0, TOP + 0.009, 0).rotation.x = -Math.PI / 2;
  fallbackLines.push(...table.children.slice(middleStart));
  const cabinetParts = table.children.slice(cabinetStart);
  // rialzi ai lati delle porte (balilla-rules.js, cornerPlanes, analisi 4.4): due piani per lato, girati verso l'alto.
  // Restano anche col tavolo fatto in Blender: coprono i suoi rialzi d'angolo vecchi, più bassi in ogni punto.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const v of cornerPlanes(sx, sz)) {
        const up = (v[5] - v[2]) * (v[6] - v[0]) - (v[3] - v[0]) * (v[8] - v[2]);
        if (up < 0) v.push(...v.splice(3, 3));
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        geometry.computeVertexNormals();
        stendi(mesh(geometry, pitch, 0, TOP + 0.0085, 0));
      }
  // tavolo da bar fatto in Blender: mobile nero con gambe squadrate e piedini, sponde blu, campo verde
  // con le righe, rialzi negli angoli, bulloni in ottone, targhette Binottoland e Calcio balilla, uscita della palla
  nuovoCaricatore().load(new URL('models/tavolo-balilla.glb', import.meta.url).href, gltf => {
    for (const part of cabinetParts) part.removeFromParent();
    table.add(gltf.scene);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      if (o.material.name === 'bal_campo') {
        o.material.color.copy(pitch.color);
        o.material.map = pratoTex;
        stendi(o);
      }
      if (o.material.name === 'bal_sponda') o.material.color.copy(railLining.color);
    });
  });
  // pallottoliere del punteggio sulla sponda dal lato dei rossi: 10 palline per squadra
  const beads = [0, 1].map(team => {
    const sign = team ? 1 : -1,
      list = [];
    for (let n = 0; n < 10; n++)
      list.push(box(0.01, 0.014, 0.014, kits[team], sign * (L - 0.16 + n * 0.0115), 0.912, RAIL));
    box(0.17, 0.003, 0.003, chrome, sign * (L - 0.1), 0.912, RAIL);
    return list;
  });
  // segnapunti a LED sul bordo lungo di fronte a chi gioca (segnapunti-tavolo.js): uno per i rossi, uno per i blu
  const board = creaDisegno(TINTE);
  const bassi = [1, -1].map(dir =>
    creaDisplay(table, board.tex, { largo: 0.66, at: [0, 0.897, -dir * 0.385], gira: dir > 0 ? 0 : Math.PI })
  );
  // omino fatto in Blender (blender/omino.blend → models/omino.glb); finché non arriva, figure semplici
  const figures = [];
  function placeholder(team) {
    const g = new THREE.Group();
    mesh(new THREE.SphereGeometry(0.015, 12, 10), skin, 0, 0.03, 0, g);
    box(0.024, 0.036, 0.036, kits[team], 0, -0.004, 0, g);
    box(0.023, 0.016, 0.034, white, 0, -0.028, 0, g);
    box(0.015, 0.037, 0.026, kits[team], 0, -0.054, 0, g);
    box(0.025, 0.011, 0.028, sole, 0.003, -0.0725, 0, g);
    return g;
  }
  const grips = [];
  const fissi = []; // boccole e manicotti: fermi sul tavolo, uniti per materiale qui sotto (unisci.js)
  const sticks = rows.map(row => {
    const dir = row.team ? -1 : 1,
      group = new THREE.Group();
    table.add(group);
    group.position.set(row.x, AXIS, 0);
    // finché non arrivano gli omini l'asta resta fuori dall'unione della sala (unisci-sale.js): se passava prima lei (rete
    // o macchina lenta) nascondeva i pezzi e qui sotto non si univano più, 56 disegni in più (26 dicembre 2026)
    group.userData.nonUnire = true;
    const t = row.travel;
    // boccole in ottone nelle due sponde: l'asta ci scorre dentro e non ne esce mai
    // boccole nere sul fianco esterno, rondelle bianche sulla sponda interna (come il tavolo vero)
    for (const side of [-1, 1]) {
      fissi.push(cylinder(0.022, 0.018, rubber, row.x, AXIS, side * (OUT + 0.009)));
      fissi.push(cylinder(0.016, 0.004, white, row.x, AXIS, side * (W - 0.002)));
    }
    // dal lato opposto alla manopola: manicotto telescopico fisso, lungo quanto tutta la corsa (l'asta ci rientra)
    const sleeve = 2 * t + 0.05;
    fissi.push(cylinder(0.012, sleeve, chrome, row.x, AXIS, -dir * (RAIL + 0.036 + sleeve / 2)));
    fissi.push(cylinder(0.014, 0.012, rubber, row.x, AXIS, -dir * (RAIL + 0.036 + sleeve)));
    // asta da 16 mm, sempre dentro tutte e due le boccole: dal fondo del manicotto alla manopola
    const far = -dir * (RAIL + 0.045 + t),
      grip = dir * (RAIL + 0.1 + t);
    cylinder(ROD_R, Math.abs(grip - far), chrome, 0, 0, (grip + far) / 2, group);
    // manopola in gomma con le scanalature
    grips.push(cylinder(0.019, 0.11, rubber, 0, 0, grip + dir * 0.055, group));
    for (let n = 0; n < 6; n++) cylinder(0.0205, 0.004, sole, 0, 0, grip + dir * (0.012 + n * 0.017), group);
    cylinder(0.015, 0.01, chrome, 0, 0, grip + dir * 0.004, group);
    // paracolpi in gomma sull'asta: a fine corsa toccano la sponda (la spalla dell'omino resta a mezzo centimetro)
    for (const side of [-1, 1]) cylinder(0.016, 0.01, rubber, 0, 0, side * (W - 0.005 - t), group);
    for (let n = 0; n < row.count; n++) {
      const z = figureZ(row, n, 0);
      const holder = new THREE.Group();
      holder.position.z = z;
      holder.rotation.y = row.team ? Math.PI : 0; // guardano la porta avversaria
      holder.add(placeholder(row.team));
      group.add(holder);
      figures.push({ holder, team: row.team });
    }
    return group;
  });
  unisciPerMateriale(table, { solo: fissi }); // 48 pezzi → 3
  nuovoCaricatore().load(new URL('models/omino.glb', import.meta.url).href, gltf => {
    const base = gltf.scene;
    const paint = team => {
      const copy = base.clone(true);
      copy.traverse(o => {
        if (!o.isMesh) return;
        const name = o.material.name || '';
        const m = o.material.clone();
        if (name === 'bal_kit' || name === 'bal_sock') m.color.set(team ? '#2f7fe0' : '#e23b2e');
        if (name === 'bal_shorts') m.color.set(team ? '#14233f' : '#f4f1e8');
        o.material = m;
      });
      return copy;
    };
    const models = [paint(0), paint(1)];
    for (const f of figures) f.holder.clear().add(models[f.team].clone(true));
    // ogni asta con i suoi omini si muove tutta insieme: un pezzo per materiale (la manopola resta a parte, si
    // colora quando è la tua). Da 311 a circa 125 disegni per il tavolo (12 dicembre 2026 notte)
    for (const group of sticks) {
      unisciPerMateriale(group, { tranne: o => grips.includes(o) });
      delete group.userData.nonUnire;
    }
  });
  // pallina bianca con le toppe scure: si vede rotolare
  const pelle = document.createElement('canvas');
  pelle.width = 256;
  pelle.height = 128;
  {
    const c = pelle.getContext('2d');
    c.fillStyle = '#fbfaf4';
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#23262c';
    // sei toppe: due ai poli e quattro attorno
    c.fillRect(0, 0, 256, 13);
    c.fillRect(0, 115, 256, 13);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(32 + i * 64, 64, 13, 13, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  const pelleTex = new THREE.CanvasTexture(pelle);
  pelleTex.colorSpace = THREE.SRGBColorSpace;
  const ball = mesh(
    new THREE.SphereGeometry(0.017, 24, 16),
    new THREE.MeshStandardMaterial({ map: pelleTex, roughness: 0.35 }),
    0,
    0.758,
    0
  );
  const asse = new THREE.Vector3(),
    giro = new THREE.Quaternion();
  function rotola(dx, dz) {
    const d = Math.hypot(dx, dz);
    if (d < 1e-5 || d > 0.2) return;
    ball.quaternion.premultiply(giro.setFromAxisAngle(asse.set(dz / d, 0, -dx / d), d / R));
  }
  const fx = creaEffetti(table, { y: TOP + 0.009, largo: R * 0.85, colore: '#ffffff' });

  // niente pannello: sul computer tasti (Spazio, Q, E, + e -), sul telefono gesti sul tavolo
  // col dito si trascina per giocare, un tocco veloce butta la pallina, l'asta più vicina al dito sceglie difesa o attacco
  const touchUI = isTouchDevice();
  // lasciare il tavolo è il «✕ Esci» della Plancia, in basso a sinistra (plancia.js, data-zona «uscita»)
  const exitChip = document.createElement('button');
  exitChip.textContent = '✕';
  exitChip.setAttribute('aria-label', 'Lascia il tavolo');
  exitChip.dataset.zona = 'uscita';
  exitChip.hidden = true;
  el.append(exitChip);
  // riga di stato sempre visibile al tavolo (telefono e computer): lato e coppia, pausa, chi fa uscire la
  // pallina. Prima non c'era niente: chi arrivava a un lato pieno non capiva perché le aste non rispondevano.
  // Il punteggio sta solo sul display del tavolo (26 dicembre 2026, scelta del proprietario)
  const tab = creaScritte(el);
  // telefono: «🔄 Cambia coppia» e «⚙ Taratura» dietro il «?» della Plancia (scelta del proprietario: al tavolo in
  // vista solo «✕» e «?» ai lati; plancia.js, data-zona «aiuto»), pad di gioco sotto il tavolo e, ai lati, i pad
  // stretti per inclinare la visuale e per lo zoom, dentro i margini e lontani da «✕» e «?»
  const swapChip = document.createElement('button');
  swapChip.textContent = '🔄 Cambia coppia';
  swapChip.setAttribute('aria-label', 'Cambia coppia (difesa/attacco)');
  swapChip.dataset.zona = 'aiuto';
  const padCss =
    'position:absolute;z-index:4;touch-action:none;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.07);border-radius:16px;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.45);font:600 12px system-ui,sans-serif;text-align:center;user-select:none;-webkit-user-select:none';
  const pad = document.createElement('div');
  pad.style.cssText = padCss + ';left:30%;width:38%;top:72%;bottom:calc(var(--ui-safe-bottom,0px) + 18px)';
  const viewPad = document.createElement('div');
  // i due pad laterali con il simbolo e il nome sotto (prima solo ↕ e 🔍, senza nome per la lettura vocale)
  const namePad = (el, icon, name, help) => {
    el.style.flexDirection = 'column';
    el.innerHTML = `<span style="font-size:18px;line-height:1">${icon}</span><span style="font-size:12px">${name}</span>`;
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-label', name + ': ' + help);
  };
  viewPad.style.cssText =
    padCss +
    ';left:calc(var(--ui-safe-left,0px) + 64px);width:max(40px,calc(30% - 72px - var(--ui-safe-left,0px)));top:72%;height:14%';
  namePad(viewPad, '↕', 'Vista', 'trascina su e giù per inclinare la vista');
  const zoomPad = document.createElement('div');
  zoomPad.style.cssText =
    padCss +
    ';right:calc(var(--ui-safe-right,0px) + 64px);width:max(40px,calc(32% - 72px - var(--ui-safe-right,0px)));top:72%;height:14%';
  namePad(zoomPad, '🔍', 'Zoom', 'trascina su e giù per avvicinare o allontanare');
  const padLabel = document.createElement('span');
  pad.append(padLabel);
  // taratura da telefono: con l'ingranaggio si aprono i cursori (pad, visuale, zoom), i valori restano sul telefono
  const tune = { slide: 1, spin: 1, pitch: 60, zoom: 1 };
  try {
    Object.assign(tune, JSON.parse(localStorage.getItem('balilla.touchTune') || '{}'));
  } catch {}
  const saveTune = () => {
    try {
      localStorage.setItem('balilla.touchTune', JSON.stringify(tune));
    } catch {}
  };
  const gear = document.createElement('button');
  gear.textContent = '⚙ Sensibilità e vista';
  gear.setAttribute('aria-label', 'Sensibilità e vista');
  gear.dataset.zona = 'aiuto';
  const tunePanel = document.createElement('div');
  tunePanel.style.cssText =
    'position:absolute;left:calc(var(--ui-safe-left,0px) + 14px);top:calc(var(--ui-safe-top,0px) + 118px);z-index:5;background:#142026ee;color:#fff;padding:8px 10px;border-radius:12px;font:600 12px system-ui,sans-serif;display:none;gap:6px;flex-direction:column;width:min(260px,80vw)';
  const sliders = [
    ['slide', 'Scorrimento delle stecche', 0.3, 3, 0.05],
    ['spin', 'Rotazione delle stecche', 0.3, 3, 0.05],
    ['pitch', 'Vista', 30, 88, 1],
    ['zoom', 'Zoom', 0.5, 1.5, 0.01]
  ].map(([key, label, min, max, step]) => {
    const row = document.createElement('label');
    row.style.cssText = 'display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center';
    const name = document.createElement('span');
    name.textContent = label;
    const out = document.createElement('b');
    out.style.textAlign = 'right';
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', min, max, step });
    input.style.cssText = 'grid-column:1/3;width:100%';
    const sync = () => {
      input.value = String(tune[key]);
      // parole al posto dei numeri grezzi
      const v = Number(tune[key]);
      out.textContent =
        key === 'pitch'
          ? v > 72
            ? "dall'alto"
            : v < 48
              ? 'di lato'
              : 'normale'
          : key === 'zoom'
            ? v > 1.1
              ? 'vicino'
              : v < 0.9
                ? 'lontano'
                : 'normale'
            : v > 1.15
              ? 'veloce'
              : v < 0.85
                ? 'lenta'
                : 'normale';
    };
    input.oninput = () => {
      tune[key] = Number(input.value);
      sync();
      saveTune();
    };
    row.append(name, out, input);
    tunePanel.append(row);
    return sync;
  });
  const syncTune = () => sliders.forEach(s => s());
  gear.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    syncTune();
    tunePanel.style.display = tunePanel.style.display === 'flex' ? 'none' : 'flex';
  });
  const touchControls = [swapChip, pad, viewPad, zoomPad, gear];
  const showTouch = on => {
    for (const c of touchControls) c.style.visibility = on ? 'visible' : 'hidden';
    if (!on) tunePanel.style.display = 'none';
  };
  for (const c of touchControls) el.append(c);
  el.append(tunePanel);
  showTouch(false);
  // sensibilità (mouse e dito), rotazione e spostamento per conto loro, ricordate su questo dispositivo: tondo «🎚» in
  // basso a destra, oppure + e - (rotazione) e frecce su e giù (spostamento) mentre si gioca; sul telefono sono in cima
  // alla taratura, dietro il «?»
  let sensAvviso = 0;
  const sensitivity = creaSensibilita(el, {
    voci: [
      { id: 'gira', nome: 'Rotazione', chiave: 'balilla.rotazione' },
      { id: 'scorre', nome: 'Spostamento', chiave: 'balilla.spostamento' }
    ],
    avviso: t => {
      clearTimeout(sensAvviso);
      tab.scrivi(t);
      sensAvviso = setTimeout(renderStatus, 1200);
    }
  });
  tunePanel.prepend(sensitivity.righe());
  const host = el.querySelector('.l3d-gl') || el;
  let active = false,
    watching = false,
    team = 0,
    pair = 0,
    net = null,
    lastPhase = '',
    mossa = 0;
  let lastWatch = 0,
    dirty = false,
    lastInput = 0,
    finger = null,
    tap = null,
    lastCamera = null;
  // vista inclinata di 60° verso il campo (sul telefono la cambia la taratura)
  const localSettings = { cameraPitch: 60 };
  const mouseLocked = () => document.pointerLockElement === host;
  let hadLock = false,
    blurredAt = -1e9;
  addEventListener('blur', () => (blurredAt = performance.now()));
  function lockMouse() {
    if (mouseLocked()) {
      hadLock = true;
      return;
    }
    try {
      // senza l'accelerazione del sistema (Windows, macOS), se il browser lo permette: la stecca segue la mano vera
      const libero = () => {
        if (!active && mouseLocked()) document.exitPointerLock();
      };
      const chiesto = host.requestPointerLock?.({ unadjustedMovement: true });
      chiesto?.then?.(libero, e => {
        if (e?.name === 'NotSupportedError') host.requestPointerLock()?.then?.(libero, () => {});
      });
    } catch {}
  }
  document.addEventListener('pointerlockchange', () => {
    if (!active) return;
    // Esc libera il mouse ma non fa più alzare dal tavolo (prima si perdeva il posto): ci si alza con E o con la X;
    // per giocare di nuovo col mouse basta un clic sul campo
    if (mouseLocked()) hadLock = true;
    else {
      hadLock = false;
      unlockedAt = performance.now();
    }
    renderStatus();
  });
  // Esc a mouse libero lascia il tavolo (scelta del proprietario, 2 dicembre 2026); l'Esc che sgancia il mouse no
  let unlockedAt = -1e9;
  const targets = [
    { slide: 0, angle: 0 },
    { slide: 0, angle: 0 }
  ];
  const post = (action, data = {}) => send?.({ type: 'balilla', action, ...data });
  const seated = () => active && net?.slot >= 0;
  // compagno dallo stesso lato (2 contro 1, 2 contro 2): allora ognuno ha la sua coppia di aste, fissa
  const mate = () => !!net && net.slot >= 0 && net.occupied.includes(net.slot ^ 1);
  // da soli al tavolo, o tutti dallo stesso lato: allenamento (i gol non contano)
  const alone = () => !!net && new Set(net.occupied.map(s => s >> 1)).size < 2;
  const join = () => post('join', { slot: team * 2, mode: 2, target: 10, bar: true });
  function selectPair(next) {
    if (mate()) next = net.slot % 2;
    pair = next;
    const i = rows.findIndex(r => r.team === team && r.attack === pair);
    const rod = net?.field?.rods[i];
    targets[pair] = { slide: (rod?.shift || 0) / rows[i].travel, angle: rod?.angle || 0 };
    dirty = true;
    grips.forEach((g, i) => {
      g.material = active && rows[i].team === team && rows[i].attack === pair ? brass : rubber;
    });
    padLabel.textContent = pair ? 'ATTACCO' : 'DIFESA';
    renderStatus();
  }
  function renderStatus() {
    tab.mostra(active);
    if (!active) return;
    segna();
    if (!net) return tab.scrivi('Collegamento al tavolo…');
    const f = net.field,
      side = team ? 'Blu' : 'Rossi';
    const out = touchUI ? 'tocca il centro del campo' : 'premi Spazio';
    let line;
    if (!seated())
      line = net.elsewhere
        ? 'Stai già giocando da un altro dispositivo'
        : net.occupied.includes(team * 2) && net.occupied.includes(team * 2 + 1)
          ? 'Lato pieno: stai guardando'
          : 'Aspetto il posto…';
    else if (net.paused) line = 'In pausa: aspettiamo chi si è allontanato';
    else if (f.finished) line = 'Partita finita: ' + out + ' per una nuova partita';
    else if (alone())
      line = side + ' · allenamento, i gol non contano' + (f.phase === 'throw' ? ' · ' + out : '');
    else if (f.phase === 'throw') line = side + ' · pallina nel buco: ' + out;
    else line = side + ' · ' + (pair ? 'attacco' : 'difesa') + (mate() ? '' : touchUI ? '' : ' (Q cambia)');
    if (!touchUI && seated() && !mouseLocked()) line += ' · clicca sul campo per giocare col mouse';
    tab.scrivi(line + (touchUI ? '' : mouseLocked() ? ' · E lascia il tavolo' : ' · E o Esc lascia il tavolo'));
  }
  function segna() {
    const f = net?.field,
      punti = f?.score || [0, 0],
      primo = punti[1] > punti[0] ? 1 : 0;
    board.scrivi({
      punti,
      sopra: f?.finished ? 'VINCONO I ' + (primo ? 'BLU' : 'ROSSI') : net?.paused ? 'IN PAUSA' : 'ROSSI · BLU',
      tinta: f?.finished ? TINTE[primo] : undefined,
      sotto: f?.finished ? 'FINE PARTITA' : net && alone() ? 'ALLENAMENTO' : 'A ' + (f?.target || 10)
    });
  }
  function serve() {
    if (!seated()) return;
    if (net.field.finished)
      post('again'); // un'altra partita: un altro gettone, di chi la chiede
    else if (alone() || net.field.phase === 'throw') post('ready', { pair });
  }
  function close() {
    if (active && mouseLocked()) document.exitPointerLock();
    hadLock = false;
    if (watching) post('leave');
    active = watching = dirty = false;
    exitChip.hidden = true;
    tab.mostra(false);
    bassi.forEach(b => b.mostra(false));
    sensitivity.mostra(false);
    ant.azzera();
    fx.segui(null);
    showTouch(false);
    net = finger = tap = null;
    grips.forEach(g => (g.material = rubber));
  }
  exitChip.onclick = close;
  // cambio coppia: scatta appena il dito tocca il tasto, anche con l'altro dito ancora sul pad
  swapChip.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (seated()) selectPair(1 - pair);
  });
  // pad di gioco: su/giù sposta l'asta (tutta l'altezza del pad = tutta la corsa), destra/sinistra la ruota
  // (tutta la larghezza del pad = un giro e mezzo); i cursori della taratura cambiano queste misure
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, pad: pad.getBoundingClientRect() };
    try {
      pad.setPointerCapture(e.pointerId);
    } catch {}
  });
  pad.addEventListener('pointermove', e => {
    if (finger?.id !== e.pointerId || !seated()) return;
    const dx = e.clientX - finger.x,
      dy = e.clientY - finger.y;
    finger.x = e.clientX;
    finger.y = e.clientY;
    const t = targets[pair],
      side = team ? -1 : 1;
    t.slide = clamp(t.slide + (dy / Math.max(60, finger.pad.height)) * 2 * tune.slide * sensitivity.valore('scorre') * side, 1);
    t.angle = clamp(
      t.angle + (dx / Math.max(60, finger.pad.width)) * 3 * Math.PI * tune.spin * sensitivity.valore('gira') * side,
      MAX_ANGLE
    );
    dirty = true;
  });
  for (const ev of ['pointerup', 'pointercancel'])
    pad.addEventListener(ev, e => {
      if (finger?.id === e.pointerId) finger = null;
    });
  // pad verticali della visuale (in su più dall'alto) e dello zoom (in su più vicino): si usano solo
  // col pad di gioco libero, così mentre giochi non cambiano per sbaglio
  const sidePad = (node, apply) => {
    let f = null;
    node.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (finger) return;
      f = { id: e.pointerId, y: e.clientY };
      try {
        node.setPointerCapture(e.pointerId);
      } catch {}
    });
    node.addEventListener('pointermove', e => {
      if (f?.id !== e.pointerId) return;
      apply(e.clientY - f.y);
      f.y = e.clientY;
      if (tunePanel.style.display === 'flex') syncTune();
      saveTune();
    });
    for (const ev of ['pointerup', 'pointercancel'])
      node.addEventListener(ev, e => {
        if (f?.id === e.pointerId) f = null;
      });
  };
  sidePad(viewPad, dy => {
    tune.pitch = Math.max(30, Math.min(88, tune.pitch - dy * 0.3));
  });
  sidePad(zoomPad, dy => {
    tune.zoom = Math.max(0.5, Math.min(1.5, tune.zoom + dy * 0.004));
  });
  const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
  function move(e) {
    if (!seated() || (e.type === 'pointermove' && e.pointerType === 'mouse')) return;
    let dx = e.movementX || 0,
      dy = e.movementY || 0;
    if (e.type !== 'mousemove') {
      if (!finger || finger.id !== e.pointerId) return;
      dx = e.clientX - finger.x;
      dy = e.clientY - finger.y;
      finger.x = e.clientX;
      finger.y = e.clientY;
    }
    // diretto: tanti pixel, tanto movimento, a qualunque velocità (niente freni né accelerazioni)
    const t = targets[pair],
      lato = team ? -1 : 1;
    t.slide = clamp(t.slide + dy * lato * sensitivity.valore('scorre') * SCORRE, 1);
    t.angle = clamp(t.angle + dx * lato * sensitivity.valore('gira') * GIRA, MAX_ANGLE);
    dirty = true;
  }
  host.addEventListener('mousemove', e => {
    if (active && mouseLocked()) move(e);
  });
  host.addEventListener('pointerdown', e => {
    if (active && e.pointerType === 'mouse' && !mouseLocked()) lockMouse();
    if (active && e.pointerType !== 'mouse')
      tap = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
  });
  // telefono: un tocco veloce al centro del tavolo butta (o rimette) la pallina, come Spazio
  function onField(x, y) {
    if (!lastCamera) return false;
    const r = host.getBoundingClientRect(),
      p = new THREE.Vector3();
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const [cx, cz] of [
      [-L, -W],
      [L, -W],
      [-L, W],
      [L, W]
    ]) {
      p.copy(toWorld(cx, TOP, cz)).project(lastCamera);
      const sx = r.left + ((p.x + 1) / 2) * r.width,
        sy = r.top + ((1 - p.y) / 2) * r.height;
      ((x0 = Math.min(x0, sx)), (x1 = Math.max(x1, sx)), (y0 = Math.min(y0, sy)), (y1 = Math.max(y1, sy)));
    }
    // la parte centrale del campo (senza le porte)
    const mx = (x1 - x0) * 0.2;
    return x > x0 + mx && x < x1 - mx && y > y0 && y < y1;
  }
  for (const ev of ['pointerup', 'pointercancel'])
    host.addEventListener(ev, e => {
      if (tap?.id !== e.pointerId) return;
      if (
        e.type === 'pointerup' &&
        performance.now() - tap.at < 350 &&
        Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12 &&
        onField(e.clientX, e.clientY)
      )
        serve();
      tap = null;
    });
  function input(e) {
    if (e.type !== 'keydown' || e.repeat) return false;
    if (e.code === 'KeyE') close();
    else if (e.code === 'Escape') {
      if (!mouseLocked() && performance.now() - unlockedAt > 400) close();
    } else if (e.code === 'KeyQ' && seated()) selectPair(1 - pair);
    else if (e.code === 'Digit1' || e.code === 'Digit2') selectPair(Number(e.code.slice(-1)) - 1);
    else if (e.key === '+' || e.key === '-') {
      sensitivity.passo('gira', e.key === '+' ? 0.1 : -0.1);
    } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      sensitivity.passo('scorre', e.code === 'ArrowUp' ? 0.1 : -0.1);
    } else if (e.code === 'Space') serve();
    else return false;
    return true;
  }
  // messaggi arrivati per chi guarda: { t (ora del server), ball, rods }; clockOff = differenza più piccola vista
  // tra la nostra ora e quella del server (il messaggio arrivato più in fretta), che può salire piano
  const hist = [];
  let clockOff = null;
  function remember(data) {
    if (!Number.isFinite(data.t)) return;
    const now = performance.now(),
      last = hist[hist.length - 1];
    if (last && data.t <= last.t) return;
    clockOff = clockOff == null ? now - data.t : Math.min(now - data.t, clockOff + 1);
    hist.push({ t: data.t, ball: data.field.ball, rods: data.field.rods, play: data.field.phase === 'play' });
    if (hist.length > 40) hist.shift();
  }
  function replay() {
    if (!hist.length || clockOff == null) return null;
    const at = performance.now() - clockOff - VIEW_DELAY;
    let i = hist.length - 1;
    while (i > 0 && hist[i].t > at) i--;
    if (i > 3) {
      hist.splice(0, i - 2);
      i = 2;
    }
    const a = hist[i],
      b = hist[i + 1];
    if (!b || at <= a.t) return { x: a.ball.x, z: a.ball.z, rods: a.rods };
    const u = Math.min(1, (at - a.t) / (b.t - a.t)),
      mix = (p, q) => p + (q - p) * u;
    // palla rimessa dal foro o dopo un gol: salta, non scivola sul campo
    const jump = !a.play || !b.play || Math.hypot(b.ball.x - a.ball.x, b.ball.z - a.ball.z) > 0.25;
    return {
      x: jump ? a.ball.x : mix(a.ball.x, b.ball.x),
      z: jump ? a.ball.z : mix(a.ball.z, b.ball.z),
      rods: a.rods.map((r, j) => ({
        shift: mix(r.shift, b.rods[j]?.shift ?? r.shift),
        angle: mix(r.angle, b.rods[j]?.angle ?? r.angle)
      }))
    };
  }
  // La pallina di chi gioca (anticipo.js): dall'ultimo messaggio si rifà la stessa fisica del server fino ad adesso, coi
  // propri comandi che lui non ha ancora visto: il tiro parte quando il piede tocca la palla, anche con la rete lenta
  const ant = creaAnticipo();
  let da = 0,
    fatto = 0,
    errore = { x: 0, z: 0 };
  const applica = (f, c) => {
    comanda(f, team, c.pair, c.slide, c.angle, c.d / 1000);
    if (!mate())
      rows.forEach((row, i) => {
        const r = f.rods[i];
        if (row.team === team && row.attack !== c.pair)
          Object.assign(r, { tShift: r.shift / row.travel, tAngle: r.angle });
      });
  };
  function prevedi(ora, suoni = false) {
    const n = net.field;
    if (n.phase !== 'play' || net.paused) return n.ball;
    const f = {
      ...n,
      bar: true,
      practice: false,
      target: 99,
      tuning: tableTuning(n.tuning),
      score: [0, 0],
      games: [0, 0],
      hit: 0,
      dead: 0,
      hold: 0,
      holdTeam: -1,
      timer: 9,
      ball: { ...n.ball },
      rods: n.rods.map((r, i) => ({ ...r, vs: 0, va: 0, tShift: r.shift / rows[i].travel, tAngle: r.angle }))
    };
    const c = ant.comandi;
    let i = c.findLastIndex(x => x.c <= da);
    if (i >= 0) applica(f, c[i]);
    for (let t = da; t < ora - 1e-4 && f.phase === 'play'; ) {
      const h = Math.min(1 / 120, ora - t),
        colpi = f.hit;
      while (c[i + 1] && c[i + 1].c <= t) applica(f, c[++i]);
      if (!c[i + 1] && dirty && t > ora - 1 / 60) applica(f, { pair, ...targets[pair] });
      simulate(f, h);
      t += h;
      if (suoni && t > fatto && f.hit > colpi && f.sound !== 'goal' && f.sound !== 'throw')
        if (ant.previsto(f.sound, ora)) colpo(f.sound, f.power, f.ball);
    }
    if (suoni) fatto = ora;
    return f.ball;
  }
  function colpo(suono, forza, dove) {
    playSound?.(suono, forza);
    if (forza > 0.12 && suono !== 'stop') fx.colpo(dove.x, dove.z, forza * 0.6, '#ffffff');
    if (seated() && suono === 'kick') vibra('impact', forza > 0.5 ? 'medium' : 'light');
  }
  // chi ha segnato si legge dalla porta dov'è finita la palla (vale anche in allenamento, coi punti fermi)
  function segnato(f) {
    const chi = f.ball.x > 0 ? 0 : 1;
    playSound?.('goal', f.power);
    fx.gol((chi ? -1 : 1) * L, f.ball.z, TINTE[chi]);
    if (!seated()) return;
    const io = chi === team;
    vibra('notification', io ? 'success' : 'warning');
    if (f.finished)
      tab.grida((mate() ? 'AVETE ' : 'HAI ') + (io ? 'VINTO!' : 'PERSO'), '', TINTE[chi], 2800);
    else tab.grida('GOL!', chi ? 'Punto ai blu' : 'Punto ai rossi', TINTE[chi], 1200);
  }
  function draw(f, dt) {
    fx.update(dt);
    const smooth = 1 - Math.exp(-dt * 30);
    if (!f) {
      ball.visible = false;
      sticks.forEach(s => {
        s.position.z += (0 - s.position.z) * smooth;
        s.rotation.z += (0 - s.rotation.z) * smooth;
      });
      return;
    }
    ball.visible = true;
    // chi guarda: tra due messaggi arrivati; chi gioca: la previsione
    const view = seated() ? null : replay(),
      prima = { x: ball.position.x, z: ball.position.z };
    if (view) Object.assign(ball.position, { x: view.x, z: view.z });
    else if (seated()) {
      const p = prevedi(adesso(), true),
        cala = Math.exp(-dt * 24);
      errore.x *= cala;
      errore.z *= cala;
      ball.position.x = p.x + errore.x;
      ball.position.z = p.z + errore.z;
      if (f.phase === 'play') ball.position.z = clamp(ball.position.z, W - R);
    } else Object.assign(ball.position, { x: f.ball.x, z: f.ball.z });
    const bx = ball.position.x,
      bz = ball.position.z;
    rotola(bx - prima.x, bz - prima.z);
    if (f.phase === 'play') fx.segui(bx, bz);
    else fx.segui(null);
    ball.position.y = TOP + 0.007 + R + (Math.abs(bz) <= W ? cornerHeight(bx, bz) : 0);
    sticks.forEach((s, i) => {
      const row = rows[i];
      if (seated() && row.team === team && row.attack === pair) {
        const target = targets[pair];
        // la mia stecca va dove dice la mano, in 2 centesimi di secondo come sul server
        const k = 1 - Math.exp(-dt / 0.01);
        s.position.z += (target.slide * row.travel - s.position.z) * k;
        s.rotation.z += (target.angle - s.rotation.z) * k;
        return;
      }
      if (view) {
        s.position.z = view.rods[i].shift;
        s.rotation.z = view.rods[i].angle;
        return;
      }
      const kk = smooth;
      s.position.z += (f.rods[i].shift - s.position.z) * kk;
      s.rotation.z += (f.rods[i].angle - s.rotation.z) * kk;
    });
    beads.forEach((list, team) =>
      list.forEach((b, n) => {
        const sign = team ? 1 : -1;
        b.position.x = sign * (L - 0.16 + n * 0.0115) + (n < f.score[team] ? -sign * 0.03 : 0);
      })
    );
  }
  // Sul computer: quanto stare lontani perché il display di fronte resti tutto sotto la targhetta della sala, in alto
  const prova = new THREE.PerspectiveCamera(),
    cima = new THREE.Vector3();
  let misura = '',
    lontano = 0;
  function distanza(camera, d, pitch) {
    const chi = [innerWidth, innerHeight, camera.fov, d].join();
    if (chi === misura) return lontano;
    misura = chi;
    prova.fov = camera.fov;
    prova.aspect = innerWidth / innerHeight;
    prova.updateProjectionMatrix();
    for (lontano = d; lontano < d * 2; lontano *= 1.02) {
      prova.position.set(0, TOP + lontano * Math.sin(pitch), FUOCO + lontano * Math.cos(pitch));
      prova.lookAt(0, TOP, FUOCO);
      prova.updateMatrixWorld();
      if (cima.set(0, 1.02, -0.5).project(prova).y < 1 - (2 * 58) / innerHeight) break;
    }
    return lontano;
  }
  const FUOCO = touchUI ? 0.05 : 0; // m verso chi gioca
  function placeCamera(camera) {
    const w = innerWidth,
      h = innerHeight,
      aspect = w / h;
    const vf = THREE.MathUtils.degToRad(camera.fov),
      hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    camera.up.set(0, 1, 0);
    const dir = team === 0 ? 1 : -1;
    const pitch = THREE.MathUtils.degToRad(localSettings.cameraPitch);
    if (touchUI) localSettings.cameraPitch = tune.pitch;
    let d = Math.max(1.2, (L + 0.16) / Math.tan(hf / 2)) * (touchUI ? tune.zoom : 1);
    if (!touchUI) d = distanza(camera, d, pitch);
    const focusZ = dir * FUOCO;
    camera.position.copy(toWorld(0, TOP + d * Math.sin(pitch), focusZ + dir * d * Math.cos(pitch)));
    camera.lookAt(toWorld(0, TOP, focusZ));
  }

  function pose(slot, poseMode, pairIndex) {
    const team = Math.floor(slot / 2),
      pair = rows
        .map((r, i) =>
          r.team === team && r.attack === (poseMode === 4 ? slot % 2 : (pairIndex ?? 1)) ? i : -1
        )
        .filter(i => i >= 0);
    // mani sulle manopole (che sono più o meno fuori secondo la corsa dell'asta)
    // (in coordinate del tavolo, poi nella sala)
    const local = pair.map(
      i =>
        new THREE.Vector3(
          rows[i].x,
          TOP + ROD_H,
          (team ? -1 : 1) * (W + 0.015 + 0.155 + rows[i].travel) + sticks[i].position.z
        )
    );
    if (team) local.sort((a, b) => b.x - a.x);
    else local.sort((a, b) => a.x - b.x);
    const at = toWorld((local[0].x + local[1].x) / 2, 0, (team ? -1 : 1) * 0.98);
    return {
      x: at.x,
      z: at.z,
      yaw: (team ? Math.PI : 0) + BALILLA_AT.ry,
      handles: local.map(v => v.applyMatrix4(table.matrixWorld))
    };
  }

  return {
    pose,
    center: toWorld(0, TOP, 0), // il centro del campo (la Lobby ci guarda quando si gioca)
    // dove è la pallina quando si gioca (la gatta Birzebugia la segue con lo sguardo), altrimenti null
    ballAt(v) {
      return ball.visible ? ball.getWorldPosition(v) : null;
    },
    get seat() {
      return seated() ? { station: 'balilla', slot: net.slot, mode: mate() ? 4 : 2, pair } : null;
    },
    get active() {
      return active;
    },
    open(side, pairIndex) {
      active = watching = true;
      team = side;
      bassi.forEach((b, i) => b.mostra(i === side)); // quello di fronte a me
      if (matchMedia('(any-pointer: fine)').matches || mouseLocked()) lockMouse();
      selectPair(pairIndex);
      exitChip.hidden = false; // il «✕ Esci» della Plancia lascia il tavolo, anche sul computer
      showTouch(touchUI);
      sensitivity.mostra(!touchUI);
      ant.azzera();
      renderStatus();
      lastWatch = performance.now();
      post('watch');
      join();
    },
    close,
    input,
    move,
    // collegamento della Lobby riaperto: il server non ci conosce più, ci si risiede subito (senza aspettare i 3 s)
    reconnected() {
      if (!watching) return;
      net = null;
      lastWatch = performance.now();
      post('watch');
      if (active) join();
    },
    receive(data) {
      if (!watching) return;
      if (data.sound) {
        playSound?.(data.sound, data.power);
        return;
      }
      if (data.coin) {
        noCoin?.();
        if (data.out) close(); // tavolo vuoto e niente gettoni: non ci si siede
        return;
      }
      if (!data.field) return;
      data = { ...data, field: readField(data.field) }; // palla e aste arrivano in numeri interi (balilla-hub.js)
      remember(data);
      const wasSeated = seated(),
        old = net?.field;
      // la palla non salta quando il server corregge la previsione: la differenza si riassorbe in un attimo
      const ora = adesso(),
        prima = wasSeated && old.phase === 'play' && data.field.phase === 'play' ? prevedi(ora) : null;
      net = data;
      da = ant.arrivato(data, ora);
      if (prima && seated()) {
        const dopo = prevedi(ora);
        errore.x += prima.x - dopo.x;
        errore.z += prima.z - dopo.z;
        if (Math.hypot(errore.x, errore.z) > 0.5) errore = { x: 0, z: 0 };
      } else errore = { x: 0, z: 0 };
      const f = data.field;
      if (old && f.hit > old.hit && f.sound !== 'goal' && !(seated() && ant.giaSentito(f.sound)))
        colpo(f.sound, f.power, f.ball);
      if (old && lastPhase === 'play' && f.sound === 'goal' && f.phase !== 'play') segnato(f);
      lastPhase = f.phase;
      if (!active) return;
      if ((!wasSeated && seated()) || (mate() && pair !== net.slot % 2)) selectPair(pair);
      renderStatus();
    },
    update(camera, dt, nearby) {
      if (!active && !nearby) {
        if (watching) close();
        return;
      }
      const now = performance.now();
      if (!watching || now - lastWatch > 3000) {
        watching = true;
        lastWatch = now;
        post('watch');
        if (active && !seated()) join();
      }
      // a mani ferme il comando si ripete ogni tanto, per misurare la rete (anticipo.js)
      const ripeti = net?.field.phase === 'play' && now - lastInput > RIPETI * 1000;
      mossa = dirty ? mossa + dt : 0; // in quanto tempo la mano ha fatto il pezzo che si manda
      if ((dirty || ripeti) && seated() && now - lastInput >= 14) {
        const comando = { pair, ...targets[pair], d: Math.round(1000 * Math.min(0.05, mossa || dt)) };
        mossa = 0;
        post('input', { ...comando, n: ant.manda(comando) });
        dirty = false;
        lastInput = now;
      }
      if (active) (placeCamera(camera), (lastCamera = camera));
      draw(net?.field, dt);
    },
    blur() {
      finger = null;
    }
  };
}
