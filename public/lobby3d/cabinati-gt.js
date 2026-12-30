// Binotto GT, i 4 cabinati da guida della sala giochi (docs/binotto-gt.md, tappa 3). Modello di Blender
// (blender/cabinato_guida_build.py → models/cabinato-guida.glb), uno solo, messo 4 volte (scelta del proprietario:
// «fallo in Blender bello poi semplicemente duplichi per 4»). Posti scelti dal proprietario in
// blender/sala-giochi.blend (vuoti «Cabinato Binotto GT 1-4»).
// - Ci si siede senza pagare (gratis nello spot): poi si sceglie Singolo (1 gettone) o Corsa (gratis); con Corsa si
//   entra nella corsa di chi è già seduto agli altri cabinati (app.openGT, binotto-gt-link.js).
// - Uno spot per cabinato, tutti col posto «binotto-gt»: il numero del posto è il cabinato (sedute.js, freeSeat) e
//   gli altri ti vedono seduto lì con le mani sul volante (persone.js, posti).
// - Schermo: da fermo titolo, pianta della pista e INSERT COIN; mentre si corre la pianta coi puntini delle auto di
//   chi è seduto ai cabinati in quella corsa (posizioni dalla posa del club, campo gt: server/club/posa.js).
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { AUTODROMO } from '../binotto-gt/autodromo.js?v=1958518afd';
import { guardato } from './vedi.js?v=f5aa2c7c7c';
import { lineaDiMezzo } from '../binotto-gt/linea.js?v=8d76bd1bb7';

export const GT_KEY = 'binotto-gt';
const ROSSO = '#c8102e';
// cabinati 3 e 4 (numeri 2 e 3): Binotto Rally, coi suoi colori (come RALLY_CAB in gt-cabinato.js; scelta del
// proprietario, 17 dicembre 2026: due cabinati per gioco). Tutti e 4 restano col posto «binotto-gt».
const RALLY_CAB = [2, 3];
const OCRA = '#d9892b',
  ORO = '#e8c35a';
// [x, z, giro]: il centro del cabinato in terra; giro 0 = sedile verso +z (la sala), mobile verso il muro
// 10 dicembre 2026: in fila contro il muro dell'ARCADE (x -19), girati verso la sala, il dietro a 3 cm dal muro e
// 20 cm tra l'uno e l'altro (dopo le slot moderne, verso il muro della porta del Lunapark)
export const GT_POSTI = [
  [-17.99, 0.645, Math.PI / 2],
  [-17.99, 1.785, Math.PI / 2],
  [-17.99, 2.925, Math.PI / 2],
  [-17.99, 4.065, Math.PI / 2]
];
const MEZZA_L = 0.47,
  MEZZA_P = 0.98; // metà larghezza e profondità della pedana

function tela(w, h, disegna) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  disegna(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { c, g, t };
}

function insegna() {
  return tela(512, 112, (g, w, h) => {
    g.fillStyle = '#0b0b0d';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 4; y++) {
        g.fillStyle = (x + y) % 2 ? '#f2f0ea' : '#111';
        g.fillRect(8 + x * 12, 8 + y * 12, 12, 12);
        g.fillRect(w - 104 + x * 12, h - 56 + y * 12, 12, 12);
      }
    g.font = '900 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText('BINOTTO', w / 2 - 40, h / 2 + 2);
    g.fillStyle = ROSSO;
    g.fillText('GT', w / 2 + 150, h / 2 + 2);
  }).t;
}

function fianco() {
  return tela(256, 512, (g, w, h) => {
    g.fillStyle = '#101013';
    g.fillRect(0, 0, w, h);
    // strisce da corsa e numero
    g.fillStyle = ROSSO;
    g.fillRect(40, 0, 46, h);
    g.fillStyle = '#f2c230';
    g.fillRect(96, 0, 14, h);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(170, 150, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111';
    g.font = '900 72px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('GT', 170, 154);
    g.save();
    g.translate(180, 380);
    g.rotate(-Math.PI / 2);
    g.fillStyle = '#ffffff';
    g.font = '900 40px system-ui, sans-serif';
    g.fillText('BINOTTO', 0, 0);
    g.restore();
  }).t;
}

// insegna e fianchi del rally: BINOTTO RALLY con un pino e una nuvola di polvere; strisce rosse e oro col 21
function insegnaRally() {
  return tela(512, 112, (g, w, h) => {
    g.fillStyle = '#0b0b0d';
    g.fillRect(0, 0, w, h);
    // pino e polvere ai lati
    g.fillStyle = '#3f8c4c';
    for (const [x, y, r] of [
      [36, 30, 16],
      [36, 52, 22],
      [36, 76, 28]
    ]) {
      g.beginPath();
      g.moveTo(x, y - r);
      g.lineTo(x + r, y + r * 0.6);
      g.lineTo(x - r, y + r * 0.6);
      g.fill();
    }
    g.fillStyle = '#c69a63';
    for (const [x, y, r] of [
      [476, 70, 18],
      [454, 80, 12],
      [494, 84, 10]
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.font = '900 56px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.fillText('BINOTTO', w / 2 - 70, h / 2 + 2);
    g.fillStyle = OCRA;
    g.fillText('RALLY', w / 2 + 120, h / 2 + 2);
  }).t;
}
function fiancoRally() {
  return tela(256, 512, (g, w, h) => {
    g.fillStyle = '#101013';
    g.fillRect(0, 0, w, h);
    g.fillStyle = ROSSO;
    g.fillRect(40, 0, 46, h);
    g.fillStyle = ORO;
    g.fillRect(96, 0, 14, h);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(170, 150, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111';
    g.font = '900 64px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('21', 170, 154);
    g.save();
    g.translate(180, 380);
    g.rotate(-Math.PI / 2);
    g.fillStyle = OCRA;
    g.font = '900 40px system-ui, sans-serif';
    g.fillText('RALLY', 0, 0);
    g.restore();
  }).t;
}

export function buildGTCabinets({ scene, spots, solid, app }) {
  // posti a sedere (uno per cabinato): dove sta il personaggio e dove tiene le mani (sul volante)
  const posti = GT_POSTI.map(([x, z, ry]) => {
    const s = Math.sin(ry),
      c = Math.cos(ry);
    const loc = (lx, y, lz) => new THREE.Vector3(x + lx * c + lz * s, y, z - lx * s + lz * c);
    return {
      x: x + 0.42 * s,
      z: z + 0.42 * c,
      y: -0.08,
      yaw: ry,
      mani: [loc(-0.15, 0.93, -0.2), loc(0.15, 0.93, -0.2)]
    };
  });
  const schermi = [];
  GT_POSTI.forEach(([x, z, ry], k) => {
    const along = Math.abs(Math.sin(ry)) > 0.5;
    if (along) solid(x - MEZZA_P, x + MEZZA_P, z - MEZZA_L, z + MEZZA_L);
    else solid(x - MEZZA_L, x + MEZZA_L, z - MEZZA_P, z + MEZZA_P);
    const fx = x + Math.sin(ry) * (MEZZA_P + 0.35),
      fz = z + Math.cos(ry) * (MEZZA_P + 0.35);
    spots.push({
      x: fx,
      z: fz,
      hx: along ? 0.2 : 0.35,
      hz: along ? 0.35 : 0.2,
      pad: 0.6,
      label: (RALLY_CAB.includes(k) ? 'Binotto Rally' : 'Binotto GT') + ' · cabinato ' + (k + 1),
      where: 'Sala giochi',
      station: GT_KEY,
      seats: GT_POSTI.length,
      posto: k,
      posti,
      gratis: true, // il gettone lo chiede «Singolo»; la corsa è gratis (scelta del proprietario)
      // ci si siede come su una sedia, con la vista libera; da seduti «Singolo» o «Corsa» e il gioco gira sullo
      // schermo di questo cabinato (gt-cabinato.js). La posa da seduti è quella del cabinato (posa.js)
      seat: true,
      px: posti[k].x,
      pz: posti[k].z,
      yaw: ry,
      act: () =>
        RALLY_CAB.includes(k) ? app.open('binotto-rally') : app.openGT ? app.openGT() : app.open(GT_KEY),
      // vista da fuori (visore.js): la corsa vera sullo schermo di questo cabinato; null torna alla pianta
      video: tela => video(k, tela),
      corsa: dati => corsa(k, dati),
      schermo: () => schermi[k]?.mesh || null
    });
    // schermo: tela da ridisegnare (idle o corsa)
    const s = tela(280, 240, () => {}); // come lo schermo piatto, 56 × 48 cm
    schermi.push({ ...s, k, chiave: '' });
  });

  // la corsa vera sullo schermo k: la tela 336 × 288 del gioco (window.gtSchermo in binotto-gt/gioco.js, chi gioca) o
  // un'immagine già pronta (chi guarda da vicino, gt-cabinato.js); chi chiama segna needsUpdate sulla tela. Senza
  // niente torna la pianta
  function video(k, tela) {
    const sch = schermi[k];
    if (!sch?.mesh) return null;
    if (sch.video && sch.video !== tela && sch.video.image !== tela) {
      if (!sch.video.pronta) sch.video.dispose();
      sch.video = null;
    }
    if (tela?.isTexture) {
      sch.video = tela;
      tela.pronta = true;
    } else if (tela && !sch.video) {
      sch.video = new THREE.CanvasTexture(tela);
      sch.video.colorSpace = THREE.SRGBColorSpace;
      sch.video.generateMipmaps = false;
      sch.video.minFilter = THREE.LinearFilter;
    }
    // (material.needsUpdate non serve: c'è sempre un'immagine, il programma grafico resta lo stesso. Prima si rifacevano i
    // conti del materiale a ogni fotogramma dal vivo)
    sch.mesh.material.map = sch.video || sch.t;
    return sch.video;
  }
  // ---- disegno degli schermi
  // la pianta di ogni pista (docs/binotto-gt.md, «Chi guarda»; scelta del proprietario, 30 dicembre 2026: «Pianta coi
  // puntini»). Titolo, linea e traguardo si disegnano una volta sola, poi ci si mettono sopra le auto. L'Autodromo (schermo
  // fermo) è già qui; le altre arrivano la prima volta che servono, senza fermare la Lobby
  const piante = new Map(); // id della pista → { nome, fermo, corsa } (due tele e il conto da metri a punti)
  let circuiti = null,
    chiesti = false;
  function piantaDi(id) {
    if (piante.has(id)) return piante.get(id);
    const base = id === AUTODROMO.id;
    if (!base && !circuiti) {
      if (!chiesti) {
        chiesti = true;
        import('../binotto-gt/circuiti.js?v=12eea7c720').then(
          m => (circuiti = m),
          () => (chiesti = false)
        );
      }
      return null;
    }
    const info = base ? { nome: 'Autodromo Binotto' } : circuiti.PISTE.find(p => p.id === id);
    if (!info) return null;
    const linea = lineaDiMezzo(base ? AUTODROMO : circuiti.definizione(id)).punti,
      P = { nome: info.nome, fermo: fondo(linea, 12), corsa: fondo(linea, 36) };
    piante.set(id, P);
    return P;
  }
  function fondo(linea, sotto) {
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;
    for (const p of linea) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    const c = document.createElement('canvas'),
      w = (c.width = 280),
      h = (c.height = 240),
      g = c.getContext('2d'),
      y0 = 34;
    g.fillStyle = '#05070a';
    g.fillRect(0, 0, w, h);
    g.font = '900 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.fillText('BINOTTO', w / 2 - 18, 26);
    g.fillStyle = ROSSO;
    g.fillText('GT', w / 2 + 58, 26);
    const sc = Math.min((w - 24) / (maxX - minX), (h - y0 - sotto) / (maxZ - minZ));
    const ox = (w - (maxX - minX) * sc) / 2,
      oy = y0 + (h - y0 - (sotto - 12) - (maxZ - minZ) * sc) / 2;
    const at = (x, z) => [ox + (x - minX) * sc, oy + (z - minZ) * sc];
    g.strokeStyle = '#7d8590';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.beginPath();
    linea.forEach((p, i) => (i ? g.lineTo(...at(p.x, p.z)) : g.moveTo(...at(p.x, p.z))));
    g.closePath();
    g.stroke();
    g.strokeStyle = '#f2f0ea';
    g.lineWidth = 2;
    const [a, b] = at(linea[0].x, linea[0].z);
    g.beginPath();
    g.moveTo(a, b - 6);
    g.lineTo(a, b + 6);
    g.stroke();
    return { c, at };
  }
  // schermo dei cabinati del rally da fermi o visto da chi passa: titolo, pino, chi è al volante o INSERT COIN
  function disegnaRally(sch, chi, accesa) {
    const { g, c, t } = sch;
    const w = c.width,
      h = c.height;
    g.fillStyle = '#0b1210';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c69a63';
    g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#3f8c4c';
    for (const x of [30, 70, 210, 250]) {
      g.beginPath();
      g.moveTo(x, h * 0.3);
      g.lineTo(x + 22, h * 0.62);
      g.lineTo(x - 22, h * 0.62);
      g.fill();
    }
    g.font = '900 24px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.fillText('BINOTTO', w / 2, 34);
    g.fillStyle = OCRA;
    g.fillText('RALLY', w / 2, 62);
    g.font = '800 17px ui-monospace, monospace';
    g.fillStyle = ORO;
    if (chi)
      g.fillText(
        'AL VOLANTE: ' +
          String(chi.name || '')
            .slice(0, 14)
            .toUpperCase(),
        w / 2,
        h - 16
      );
    else if (accesa) g.fillText('INSERT COIN', w / 2, h - 16);
    t.needsUpdate = true;
  }
  // fermo: la pianta dell'Autodromo e INSERT COIN
  function disegnaFermo(sch, accesa) {
    const { g, c, t } = sch;
    g.drawImage(piantaDi(AUTODROMO.id).fermo.c, 0, 0);
    if (accesa) {
      g.font = '800 18px ui-monospace, monospace';
      g.textAlign = 'center';
      g.fillStyle = '#f2c230';
      g.fillText('INSERT COIN', c.width / 2, c.height - 14);
    }
    t.needsUpdate = true;
  }
  // in corsa: la pianta della sua pista, un puntino per auto (la sua più grande, col bordo bianco, sopra le altre), il nome
  // della pista e a destra i giri o la velocità. false se la pianta non è ancora arrivata
  function disegnaCorsa(sch, { pista, auto, destra }) {
    const P = piantaDi(pista);
    if (!P) return false;
    const { g, c, t } = sch,
      h = c.height;
    g.drawImage(P.corsa.c, 0, 0);
    for (const a of [...auto].sort((x, y) => !!x.mia - !!y.mia)) {
      const [x, y] = P.corsa.at(a.x, a.z);
      g.fillStyle = a.colore;
      g.beginPath();
      g.arc(x, y, a.mia ? 7 : 5, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = a.mia ? '#ffffff' : '#05070a';
      g.lineWidth = a.mia ? 2 : 1;
      g.stroke();
    }
    g.font = '700 15px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.fillText(P.nome, 10, h - 10);
    g.textAlign = 'right';
    g.fillStyle = '#f2c230';
    g.fillText(destra, c.width - 10, h - 10);
    t.needsUpdate = true;
    return true;
  }
  // chi guarda da vicino (gt-cabinato.js): le auto dal vivo, circa 15 volte al secondo; null: finita, si torna alla pianta ferma
  function corsa(k, dati) {
    const sch = schermi[k];
    if (!sch.mesh) return;
    if (!dati) {
      if (sch.viva) ((sch.viva = false), (sch.chiave = ''));
      return;
    }
    if (sch.visto() && !sch.video && disegnaCorsa(sch, dati)) sch.viva = true;
  }
  // 4 volte al secondo: chi è seduto a ogni cabinato e, se corre, le auto della sua corsa
  const giro = setInterval(() => {
    if (document.hidden || !schermi[0].mesh) return;
    const peers = app.peers?.() || [];
    const seduti = peers.filter(u => u.clubPose?.station === GT_KEY);
    const accesa = Math.floor(Date.now() / 600) % 2 === 0;
    for (const sch of schermi) {
      if (sch.viva) continue; // dal vivo: lo disegna corsa()
      if (!sch.visto()) continue; // lo schermo non si vede: si ridisegna appena torna in vista
      const chi = seduti.find(u => (u.clubPose.slot | 0) === sch.k);
      if (RALLY_CAB.includes(sch.k)) {
        const chiave = 'rally' + (chi ? chi.name : accesa);
        if (chiave !== sch.chiave && !sch.video) {
          sch.chiave = chiave;
          disegnaRally(sch, chi, accesa);
        }
        continue;
      }
      // in corsa ma lontano (più di 5 m): una volta al secondo, dalla posa di chi è seduto
      const mia = chi?.clubPose?.gt;
      let dati = null;
      if (mia) {
        const gara = chi.viewingRoom || chi.game || null;
        dati = {
          pista: mia[3],
          destra: 'GIRO ' + ((mia[2] | 0) + 1),
          auto: seduti
            .filter(u => u.clubPose.gt?.[3] === mia[3] && (u.viewingRoom || u.game || null) === gara)
            .map(u => ({
              x: u.clubPose.gt[0],
              z: u.clubPose.gt[1],
              colore: u.clubPose.shirt || ROSSO,
              mia: u === chi
            }))
        };
      }
      const chiave = dati ? JSON.stringify(dati) : String(accesa);
      if (chiave === sch.chiave || sch.video) continue;
      if (dati ? disegnaCorsa(sch, dati) : (disegnaFermo(sch, accesa), true)) sch.chiave = chiave;
    }
  }, 250);

  nuovoCaricatore().load(new URL('models/cabinato-guida.glb', import.meta.url).href, gltf => {
    const base = gltf.scene;
    // UV come quelle di three (v dal basso), come per gli altri cabinati
    base.traverse(o => {
      const uv = o.geometry?.attributes.uv;
      if (uv) {
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        uv.needsUpdate = true;
      }
    });
    const neon = new THREE.MeshStandardMaterial({
      color: ROSSO,
      emissive: ROSSO,
      emissiveIntensity: 0.75,
      roughness: 0.3
    });
    const scritta = new THREE.MeshBasicMaterial({ map: insegna() });
    const lato = new THREE.MeshStandardMaterial({ map: fianco(), roughness: 0.45 });
    // i cabinati del rally: stessi pezzi, con insegna, fianchi e neon loro
    const delRally = new Map([
      [
        neon,
        new THREE.MeshStandardMaterial({
          color: OCRA,
          emissive: OCRA,
          emissiveIntensity: 0.75,
          roughness: 0.3
        })
      ],
      [scritta, new THREE.MeshBasicMaterial({ map: insegnaRally() })],
      [lato, new THREE.MeshStandardMaterial({ map: fiancoRally(), roughness: 0.45 })]
    ]);
    base.traverse(o => {
      if (!o.isMesh) return;
      const n = o.material?.name;
      if (n === 'neon') o.material = neon;
      else if (n === 'fianco') o.material = lato;
      else if (n === 'vetro')
        Object.assign(o.material, { transparent: true, opacity: 0.14, depthWrite: false });
      if (o.name === 'insegna') o.material = scritta;
    });
    // Per il telefono: i pezzi fermi dei 4 cabinati, uniti per materiale, sono un disegno solo ciascuno (4 copie dello
    // stesso disegno messe in 4 posti); gli schermi hanno ognuno il suo disegno. Circa 16 disegni invece di 108.
    base.updateMatrixWorld(true);
    const perMateriale = new Map();
    let scr = null;
    base.traverse(o => {
      if (!o.isMesh) return;
      if (o.name === 'schermo') return void (scr = o);
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (!o.material.map) g.deleteAttribute('uv');
      for (const k of Object.keys(g.attributes))
        if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!perMateriale.has(o.material)) perMateriale.set(o.material, []);
      perMateriale.get(o.material).push(g);
    });
    const posti4 = GT_POSTI.map(([x, z, ry]) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, 0, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
        new THREE.Vector3(1, 1, 1)
      )
    );
    for (const [mat, geos] of perMateriale) {
      const geo = mergeGeometries(geos);
      if (!geo) continue;
      // insegna, fianchi e neon: due disegni (GT ai cabinati 1 e 2, Rally ai 3 e 4); il resto uno per tutti e 4
      const gruppi = delRally.has(mat)
        ? [
            [mat, posti4.filter((m, i) => !RALLY_CAB.includes(i))],
            [delRally.get(mat), posti4.filter((m, i) => RALLY_CAB.includes(i))]
          ]
        : [[mat, posti4]];
      for (const [materiale, matrici] of gruppi) {
        const im = new THREE.InstancedMesh(geo, materiale, matrici.length);
        matrici.forEach((m, i) => im.setMatrixAt(i, m));
        im.computeBoundingSphere();
        scene.add(im);
      }
    }
    if (scr) {
      const g = scr.geometry.clone().applyMatrix4(scr.matrixWorld);
      posti4.forEach((m, k) => {
        const mesh = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({ map: schermi[k].t, color: new THREE.Color(1.1, 1.1, 1.1) })
        );
        mesh.applyMatrix4(m);
        scene.add(mesh);
        schermi[k].mesh = mesh;
        schermi[k].visto = guardato(mesh);
        schermi[k].chiave = '';
      });
    }
  });
  return { stop: () => clearInterval(giro) };
}
