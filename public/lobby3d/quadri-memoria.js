// I quadri di William (il gatto) e Nike (il cane) nell'atrio, con un lumino ciascuno (richiesta del proprietario, 9
// dicembre 2026), e dal 10 dicembre quello di Milky (la gatta). Modello models/quadri-memoria.glb
// (blender/sala-giochi.blend: quadri, mensoline d'ottone, lumini; le immagini dei quadri stanno fuori dal repo, in
// Documenti\quadri-memoria). Le fiammelle tremano e fanno una luce calda; quando ci si avvicina compare il tasto col
// cuore e, premuto, dal cuore di tutti nasce un piccolo cuore che sale ondeggiando fino a sparire.
// Prova: anteprima/_prova-quadri.html.
// creaQuadriMemoria(THREE, gltf, {scene, posti}) → {root, quadri, vicino(x, z), cuori(), tieni(sì/no), update(dt)}.
// posti: per ogni quadro {x, y, z, yaw} in coordinate three (y = la base della cornice).
// Scelte del proprietario (9 dicembre 2026): il tasto compare a un metro e mezzo dal quadro (VICINO); tenendo premuto
// E sul computer o il tasto sul telefono i cuori continuano a uscire; partono piccolini e prima di sparire si
// ingrandiscono un po'.

export const VICINO = 1.5; // metri dal quadro più vicino

// dove nasce il cuore, rispetto alla base della cornice (sul petto dell'animale): quanto in alto e quanto di lato
// (Milky nella foto sta un po' a sinistra)
const CUORE_DA = { gatto: 0.6, cane: 0.66, gatta: 0.7 };
const CUORE_LATO = { gatta: -0.07 };
// quale quadro è, dal nome del pezzo nel modello
const CHI = [
  [/William|gatto/i, 'gatto'],
  [/Nike|cane/i, 'cane'],
  [/Milky|gatta/i, 'gatta']
];
const VITA = 3.2; // secondi da quando nasce a quando sparisce
const SALITA = 0.95; // metri
const OGNI = 0.4; // tenendo premuto, un cuore nuovo ogni tanti secondi
const TANTI = 40; // cuori in volo al massimo

function texCuore(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const disegna = (s, colore, blur) => {
    g.save();
    g.translate(64, 70);
    g.scale(s, s);
    g.shadowColor = '#ff5a7a';
    g.shadowBlur = blur;
    g.fillStyle = colore;
    g.beginPath();
    g.moveTo(0, 30);
    g.bezierCurveTo(-46, 2, -40, -42, 0, -18);
    g.bezierCurveTo(40, -42, 46, 2, 0, 30);
    g.fill();
    g.restore();
  };
  disegna(1.2, 'rgba(255,90,122,.35)', 28); // alone
  disegna(1, '#e8264f', 10);
  // riflesso
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.ellipse(46, 50, 8, 5, -0.6, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texAlone(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,210,140,.9)');
  r.addColorStop(0.35, 'rgba(255,150,60,.35)');
  r.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// I cuori si vedono da tutti (richiesta del proprietario, 9 dicembre 2026): ogni giro di cuori che mando fa salire
// cuoriMiei.n, che va nella posa (posa.js, campo «cuori», lasciato passare da server/club/posa.js); chi vede il
// contatore di un amico salire fa nascere lo stesso numero di giri dai quadri (persone.js → cuoriDiAltri).
export const cuoriMiei = { n: 0 };
let quadriInLobby = null;
export function cuoriDiAltri(giri) {
  for (let i = 0; i < Math.min(giri, 5); i++) setTimeout(() => quadriInLobby?.cuoriAltri(), i * OGNI * 1000);
}

export function creaQuadriMemoria(THREE, gltf, { scene, posti, onMiei = () => {} }) {
  const root = new THREE.Group();
  root.name = 'quadri-memoria';
  scene.add(root);
  const alone = texAlone(THREE),
    cuoreTex = texCuore(THREE);
  const quadri = [];
  for (const nodo of [...gltf.scene.children]) {
    const chi = CHI.find(([re]) => re.test(nodo.name))?.[1];
    if (!chi || !posti[chi]) continue;
    const p = posti[chi];
    nodo.position.set(p.x, p.y, p.z);
    nodo.rotation.set(0, p.yaw, 0);
    root.add(nodo);
    let fiamma = null;
    nodo.traverse(o => {
      if (/fiamma/i.test(o.name) && o.isMesh) fiamma = o;
      // il vetro del lumino è trasparente: si disegna dopo il resto
      if (o.isMesh && o.material?.transparent) o.renderOrder = 2;
    });
    const q = { chi, nodo, fiamma, luce: null, bagliore: null, seme: Math.random() * 100 };
    if (fiamma) {
      fiamma.material = fiamma.material.clone();
      fiamma.material.emissiveIntensity = 2.5;
      fiamma.material.toneMapped = false;
      // luce calda della fiammella e un piccolo alone attorno
      q.luce = new THREE.PointLight('#ffae5a', 0.35, 1.6, 2);
      q.luce.position.set(0, 0.03, 0);
      fiamma.add(q.luce);
      q.bagliore = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: alone, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      q.bagliore.scale.setScalar(0.09);
      q.bagliore.position.set(0, 0.022, 0);
      fiamma.add(q.bagliore);
    }
    quadri.push(q);
  }
  // i cuori in volo
  const volo = [];
  // un giro di cuori mio (lo sanno anche gli altri) o di un amico (solo qui)
  function cuori() {
    if (volo.length >= TANTI) return;
    cuoriAltri();
    onMiei();
  }
  function cuoriAltri() {
    if (volo.length >= TANTI) return;
    for (const q of quadri) {
      const m = new THREE.SpriteMaterial({ map: cuoreTex, transparent: true, depthWrite: false, opacity: 0 });
      const s = new THREE.Sprite(m);
      // davanti al dipinto (il davanti della cornice guarda verso +z del quadro)
      const da = new THREE.Vector3(CUORE_LATO[q.chi] ?? 0, CUORE_DA[q.chi] ?? 0.5, 0.06);
      q.nodo.localToWorld(da);
      s.position.copy(da);
      s.scale.setScalar(0.01);
      root.add(s);
      volo.push({ s, da, t: 0, fase: Math.random() * Math.PI * 2, lato: new THREE.Vector3(1, 0, 0).applyQuaternion(q.nodo.quaternion) });
    }
  }
  // tenendo premuto: il primo cuore subito, poi uno ogni OGNI secondi finché non si lascia
  let premuto = false,
    prossimo = 0;
  function tieni(on) {
    if (on && !premuto) {
      cuori();
      prossimo = OGNI;
    }
    premuto = !!on;
  }
  let t = 0;
  function update(dt) {
    t += dt;
    if (premuto && (prossimo -= dt) <= 0) {
      cuori();
      prossimo += OGNI;
    }
    for (const q of quadri) {
      if (!q.fiamma) continue;
      // tremolio: somma di onde lente e veloci, diverso per ogni lumino
      const f =
        1 + 0.12 * Math.sin(t * 9.3 + q.seme) + 0.07 * Math.sin(t * 23.1 + q.seme * 2) + 0.05 * Math.sin(t * 3.7 + q.seme);
      q.fiamma.scale.set(1 - (f - 1) * 0.4, f, 1 - (f - 1) * 0.4);
      q.fiamma.rotation.z = 0.06 * Math.sin(t * 5.1 + q.seme);
      if (q.luce) q.luce.intensity = 0.3 * f;
      if (q.bagliore) q.bagliore.material.opacity = 0.55 + 0.25 * (f - 1) * 4;
    }
    for (let i = volo.length - 1; i >= 0; i--) {
      const c = volo[i];
      c.t += dt;
      const k = c.t / VITA;
      if (k >= 1) {
        root.remove(c.s);
        c.s.material.dispose();
        volo.splice(i, 1);
        continue;
      }
      // sale piano, ondeggia di lato, batte come un cuore, compare in fretta e sparisce piano
      const su = SALITA * (1 - Math.pow(1 - k, 1.6));
      const ondeggia = 0.07 * Math.sin(c.t * 2.6 + c.fase) * Math.min(1, k * 3);
      c.s.position.copy(c.da).addScaledVector(c.lato, ondeggia);
      c.s.position.y += su;
      // parte piccolino (3 cm), cresce salendo (12 cm) e prima di sparire si ingrandisce ancora un po' (18 cm)
      const battito = 1 + 0.08 * Math.max(0, Math.sin(c.t * 7.5));
      const cresce = Math.min(1, k / 0.5),
        finale = k > 0.6 ? (k - 0.6) / 0.4 : 0;
      c.s.scale.setScalar((0.03 + 0.09 * (1 - Math.pow(1 - cresce, 2)) + 0.06 * finale * finale) * battito);
      c.s.material.rotation = 0.25 * Math.sin(c.t * 2.6 + c.fase);
      c.s.material.opacity = k < 0.1 ? k / 0.1 : k > 0.62 ? Math.max(0, 1 - (k - 0.62) / 0.38) : 1;
    }
  }
  // quanto sei vicino (in metri, sul pavimento) al quadro più vicino
  function vicino(x, z) {
    let d = Infinity;
    for (const q of quadri) d = Math.min(d, Math.hypot(q.nodo.position.x - x, q.nodo.position.z - z));
    return d;
  }
  return { root, quadri, vicino, cuori, cuoriAltri, tieni, update, volano: () => volo.length };
}

// Nella Lobby 3D: i posti scelti dal proprietario in blender/sala-giochi.blend, sulla parete del biliardo dove prima
// c'era il mobile della radio (Blender x, y, z → three x, z, -y; girati verso l'atrio). Rimessi in fila il 10 dicembre
// 2026, quando è arrivato il quadro di Milky.
export const POSTI_LOBBY = {
  gatto: { x: 6.82, y: 1.099, z: -4.646, yaw: -Math.PI / 2 },
  cane: { x: 6.82, y: 1.099, z: -3.394, yaw: -Math.PI / 2 },
  gatta: { x: 6.82, y: 1.099, z: -2.142, yaw: -Math.PI / 2 }
};
// Il tasto col cuore è il tasto d'azione della Plancia (spot «cuore», testo in movimento.js): compare a VICINO metri
// dai quadri; tenendo premuto E, Invio o il tasto, i cuori continuano a uscire. Il clic e la E non passano dal
// solito «launch» (che per gli altri spot apre giochi, sedie, macchinette). Lo spot copre tutti i quadri, che stanno
// sulla stessa parete.
// nuovoCaricatore arriva da lobby3d.js (caricatore-3d.js): importato qui, la prova lobby3d-posa (in Node) cercherebbe three
export function quadriNellaLobby({ THREE, nuovoCaricatore, scene, spots, actB, near }) {
  const zz = Object.values(POSTI_LOBBY).map(p => p.z);
  const z0 = Math.min(...zz),
    z1 = Math.max(...zz);
  const spot = {
    x: POSTI_LOBBY.gatto.x - 0.07,
    z: (z0 + z1) / 2,
    hx: 0.05,
    hz: (z1 - z0) / 2 + 0.45,
    pad: VICINO,
    label: 'William, Nike e Milky',
    where: 'Lobby',
    cuore: true,
    act: () => {}
  };
  spots.push(spot);
  let q = null;
  const tieni = on => q?.tieni(on);
  nuovoCaricatore().load(new URL('models/quadri-memoria.glb', import.meta.url).href, gltf => {
    q = creaQuadriMemoria(THREE, gltf, { scene, posti: POSTI_LOBBY, onMiei: () => cuoriMiei.n++ });
    quadriInLobby = q;
    if (/\/_prova/.test(location.pathname)) window.quadriLobby = { q, spot, near }; // solo nelle pagine di prova
    // il giro dei lumini e dei cuori va col disegno: si muove mentre i quadri si vedono
    let ultimo = 0;
    q.root.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false;
      o.onBeforeRender = () => {
        const ora = performance.now();
        if (ora - ultimo < 4) return; // una volta per fotogramma anche con più pezzi
        const dt = ultimo ? Math.min(0.05, (ora - ultimo) / 1000) : 0;
        ultimo = ora;
        if (near() !== spot) q.tieni(false);
        q.update(dt);
      };
    });
  });
  const qui = () => near() === spot && !actB.hidden;
  const scrivendo = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || !!document.querySelector('dialog[open]');
  addEventListener(
    'keydown',
    e => {
      if ((e.code === 'KeyE' || e.code === 'Enter') && qui() && !scrivendo(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) tieni(true);
      }
    },
    true
  );
  addEventListener('keyup', e => {
    if (e.code === 'KeyE' || e.code === 'Enter') tieni(false);
  });
  addEventListener('blur', () => tieni(false));
  actB.addEventListener('pointerdown', () => {
    if (qui()) tieni(true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) actB.addEventListener(ev, () => tieni(false));
  actB.addEventListener(
    'click',
    e => {
      if (near() === spot) e.stopImmediatePropagation();
    },
    true
  );
  return spot;
}
