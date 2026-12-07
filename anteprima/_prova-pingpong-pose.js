// Banco di prova del ping pong (anteprima/_prova-pingpong.html): il personaggio di Binottoland (public/personaggio/
// personaggio.js) con la racchetta in mano, le pose del colpo e l'editor delle pose (con Esc: si sceglie uno snodo e
// lo si gira dal vivo, al grado). Il computer gioca con le ultime pose.
// Snodi del personaggio della Lobby: braccio destro = arms[1] (lo stesso del colpo nella Lobby), gomito = elbows[1];
// x in avanti, z verso fuori; gambe: anca x in avanti, ginocchio x negativo = stinco indietro. Il polso è nuovo: un
// perno sulla mano che tiene la racchetta.
import * as THREE from 'three';

export const SNODI = [
  ['spallaD', 'spalla destra'],
  ['gomitoD', 'gomito destro'],
  ['polso', 'polso (racchetta)'],
  ['presa', 'presa: racchetta nella mano (mm)'],
  ['spallaS', 'spalla sinistra'],
  ['gomitoS', 'gomito sinistro'],
  ['busto', 'busto'],
  ['testa', 'testa'],
  ['ancaD', 'anca destra'],
  ['ginocchioD', 'ginocchio destro'],
  ['ancaS', 'anca sinistra'],
  ['ginocchioS', 'ginocchio sinistro'],
  ['corpo', 'corpo (abbassa cm, gira °)']
];
const OGGETTO = {
  spallaD: c => c.arms[1],
  gomitoD: c => c.elbows[1],
  polso: c => c.polso,
  presa: c => c.presa,
  spallaS: c => c.arms[0],
  gomitoS: c => c.elbows[0],
  busto: c => c.torso,
  testa: c => c.head,
  ancaD: c => c.legs[1],
  ginocchioD: c => c.knees[1],
  ancaS: c => c.legs[0],
  ginocchioS: c => c.knees[0]
};
export const NOMI_POSE = ['pronto dritto', 'colpo dritto', 'pronto rovescio', 'colpo rovescio'];
const gambe = {
  ancaD: [22, 0, 4],
  ginocchioD: [-38, 0, 0],
  ancaS: [22, 0, -4],
  ginocchioS: [-38, 0, 0],
  corpo: [7, 0, 0]
};
export const POSE_PARTENZA = {
  'pronto dritto': {
    spallaD: [35, 0, 38],
    gomitoD: [70, 0, 0],
    polso: [0, 110, -55],
    spallaS: [30, 0, -18],
    gomitoS: [75, 0, 0],
    busto: [12, 18, 0],
    testa: [6, -10, 0],
    ...gambe
  },
  'colpo dritto': {
    spallaD: [85, -45, 18],
    gomitoD: [55, 0, 0],
    polso: [0, 110, -45],
    spallaS: [30, 0, -25],
    gomitoS: [75, 0, 0],
    busto: [12, -28, 0],
    testa: [6, 15, 0],
    ...gambe
  },
  'pronto rovescio': {
    spallaD: [55, 40, -10],
    gomitoD: [95, 0, 0],
    polso: [0, 70, 55],
    spallaS: [25, 0, -15],
    gomitoS: [70, 0, 0],
    busto: [12, -15, 0],
    testa: [6, 10, 0],
    ...gambe
  },
  'colpo rovescio': {
    spallaD: [70, 30, 12],
    gomitoD: [45, 0, 0],
    polso: [0, 70, 45],
    spallaS: [25, 0, -22],
    gomitoS: [70, 0, 0],
    busto: [12, 18, 0],
    testa: [6, -10, 0],
    ...gambe
  }
};

const RAD = Math.PI / 180;
// presa della racchetta: il punto del manico (12 cm sotto il centro della paletta) sta nella mano; la paletta
// prosegue l'avambraccio e la faccia nera guarda in avanti
// la mano tiene il fondo del manico: la paletta esce bene dal pugno a blocchi (scelta del proprietario: tutto a misura
// vera); uguale in blender/pingpong_mosse.py
const PRESA = 0.22;

// il personaggio con il polso e (facoltativa) la racchetta in mano; si risolve quando il modello è caricato
export async function personaggio(makeCharacter, look, racchetta) {
  const c = makeCharacter(look);
  for (let i = 0; i < 400 && !c.elbows[1].name; i++) await new Promise(ok => setTimeout(ok, 25));
  c.root.traverse(o => {
    if (o.isMesh) o.castShadow = true;
  });
  c.polso = new THREE.Group();
  c.polso.position.set(0, -0.31, 0);
  c.elbows[1].add(c.polso);
  if (racchetta) {
    const presa = new THREE.Group();
    presa.rotation.x = Math.PI;
    presa.position.set(0, -PRESA, 0);
    racchetta.matrixAutoUpdate = true;
    racchetta.position.set(0, 0, 0);
    racchetta.rotation.set(0, 0, 0);
    presa.add(racchetta);
    c.polso.add(presa);
    c.presa = presa;
    c.racchetta = racchetta;
  }
  return c;
}

export function mescola(a, b, t) {
  const out = {};
  for (const [k] of SNODI) {
    const x = a[k] || [0, 0, 0],
      y = b[k] || [0, 0, 0];
    out[k] = [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
  }
  return out;
}

// mette la posa al personaggio; giroBase: dove guarda il corpo (radianti attorno all'alto)
export function applica(c, posa, giroBase = 0) {
  for (const [k] of SNODI) {
    if (k === 'corpo') continue;
    const o = OGGETTO[k](c),
      a = posa[k] || [0, 0, 0];
    if (!o) continue;
    // la presa sposta la racchetta nella mano (millimetri), uguale in tutte le pose
    if (k === 'presa') o.position.set(a[0] / 1000, -PRESA + a[1] / 1000, a[2] / 1000);
    else o.rotation.set(a[0] * RAD, a[1] * RAD, a[2] * RAD);
  }
  const corpo = posa.corpo || [0, 0, 0];
  c.root.position.y = -corpo[0] / 100;
  c.root.rotation.y = giroBase + corpo[1] * RAD;
}

// dove sta il centro della racchetta rispetto ai piedi del personaggio (coordinate del personaggio) con una posa
export function racchettaNellaPosa(c, posa) {
  const salva = { p: c.root.position.clone(), r: c.root.rotation.y };
  const rot = {};
  for (const [k] of SNODI) if (k !== 'corpo' && k !== 'presa') rot[k] = OGGETTO[k](c).rotation.clone();
  applica(c, posa, 0);
  c.root.position.set(0, c.root.position.y, 0);
  c.root.updateMatrixWorld(true);
  const p = c.racchetta.getWorldPosition(new THREE.Vector3());
  for (const [k] of SNODI) if (k !== 'corpo' && k !== 'presa') OGGETTO[k](c).rotation.copy(rot[k]);
  c.root.position.copy(salva.p);
  c.root.rotation.y = salva.r;
  c.root.updateMatrixWorld(true);
  return p;
}

// braccio destro che arriva da solo a un punto (la mano sul manico): spalla e gomito, il gomito in basso e fuori
export function braccioVerso(c, target) {
  const arm = c.arms[1],
    elbow = c.elbows[1];
  c.root.updateMatrixWorld(true);
  const S = arm.getWorldPosition(new THREE.Vector3());
  const L1 = 0.28,
    L2 = 0.29;
  const d = target.clone().sub(S);
  const len = Math.min(L1 + L2 - 0.003, Math.max(0.08, d.length()));
  const dir = d.normalize();
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + len * len - L2 * L2) / (2 * L1 * len))));
  const fuori = new THREE.Vector3(1, 0, 0).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion()));
  const polo = new THREE.Vector3(0, -1, 0).addScaledVector(fuori, 0.7).normalize();
  let asse = new THREE.Vector3().crossVectors(dir, polo);
  if (asse.lengthSq() < 1e-6) asse.set(0, 0, 1);
  asse.normalize();
  const u1 = dir.clone().applyAxisAngle(asse, a);
  const E = S.clone().addScaledVector(u1, L1);
  const u2 = target.clone().sub(E).normalize();
  const giu = new THREE.Vector3(0, -1, 0);
  const qp = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  arm.quaternion.copy(qp.multiply(new THREE.Quaternion().setFromUnitVectors(giu, u1)));
  arm.updateMatrixWorld(true);
  const qe = elbow.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  elbow.quaternion.copy(qe.multiply(new THREE.Quaternion().setFromUnitVectors(giu, u2)));
}

// ---------------- editor delle pose
// pannello: dove mettere i comandi; scena, telecamera, tela; chi(): il personaggio da posare; pose: l'oggetto delle
// pose (si modifica qui dentro); cambiato(): da chiamare dopo ogni modifica (salva e ricalcola)
export function editorPose({ pannello, scene, camera, tela, chi, pose, cambiato, partenza }) {
  const stato = {
    posa: 'pronto dritto',
    snodo: 'spallaD',
    prova: -1,
    orbita: { az: 0.9, el: 0.25, dist: 2.6 },
    attivo: false
  };
  // pallini sugli snodi (si cliccano), visibili solo nell'editor, sempre davanti
  const pallini = [];
  const matPallino = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    depthTest: false,
    transparent: true,
    opacity: 0.9
  });
  const matScelto = new THREE.MeshBasicMaterial({ color: '#f08a1c', depthTest: false });
  function metti() {
    for (const p of pallini) p.removeFromParent();
    pallini.length = 0;
    const c = chi();
    for (const [k] of SNODI) {
      if (k === 'corpo' || !OGGETTO[k](c)) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), matPallino);
      m.renderOrder = 10;
      m.userData.snodo = k;
      OGGETTO[k](c).add(m);
      pallini.push(m);
    }
  }
  function colora() {
    for (const p of pallini) {
      p.visible = stato.attivo;
      p.material = p.userData.snodo === stato.snodo ? matScelto : matPallino;
    }
  }

  // comandi
  const box = document.createElement('div');
  pannello.prepend(box);
  const h = (t, el = 'h3') => {
    const x = document.createElement(el);
    x.textContent = t;
    box.append(x);
    return x;
  };
  const riga = () => {
    const d = document.createElement('div');
    box.append(d);
    return d;
  };
  const bottone = (dove, testo, fn, acceso) => {
    const b = document.createElement('button');
    b.textContent = testo;
    b.onclick = () => {
      fn();
      disegna();
    };
    b.dataset.acceso = acceso ? '1' : '';
    b._acceso = acceso;
    dove.append(b);
    return b;
  };
  const gioca = document.createElement('button');
  gioca.textContent = '▶ Gioca (prendi la racchetta)';
  gioca.style.cssText =
    'width:100%;padding:9px;font-weight:700;border-color:#f08a1c;color:#f08a1c;margin:4px 0 6px';
  box.append(gioca);
  h('Posa');
  const rPose = riga();
  const bPose = NOMI_POSE.map(n =>
    bottone(
      rPose,
      n,
      () => {
        stato.posa = n;
      },
      () => stato.posa === n
    )
  );
  h('Snodo (o clic sul pallino)');
  const rSnodi = riga();
  const bSnodi = SNODI.map(([k, nome]) =>
    bottone(
      rSnodi,
      nome,
      () => {
        stato.snodo = k;
      },
      () => stato.snodo === k
    )
  );
  const valori = riga();
  h('Prova', 'h3');
  const rProva = riga();
  bottone(rProva, 'prova il colpo', () => {
    stato.prova = 0;
  });
  bottone(rProva, 'copia le pose', async () => {
    const t = JSON.stringify(pose);
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      prompt('Copia le pose:', t);
    }
  });
  bottone(rProva, 'pose di partenza', () => {
    for (const n of NOMI_POSE) pose[n] = structuredClone(partenza[n]);
    cambiato();
  });
  const nota = document.createElement('p');
  nota.style.cssText = 'color:#9aa0ad;line-height:1.45;margin:6px 0';
  nota.innerHTML =
    'Trascina sul personaggio: in orizzontale gira Y, in verticale X, con <b>Shift</b> Z. ' +
    'Trascina sul vuoto: giri attorno. Rotella: vicino o lontano. I bottoni ±1 e ±5 spostano di un grado o di cinque.';
  box.append(nota);

  // i tre valori dello snodo scelto; la presa è una sola per tutte le pose (si tiene in «pronto dritto» e si copia)
  function valori3() {
    return stato.snodo === 'presa'
      ? (pose['pronto dritto'].presa ||= [0, 0, 0])
      : (pose[stato.posa][stato.snodo] ||= [0, 0, 0]);
  }
  function uguali() {
    if (stato.snodo !== 'presa') return;
    for (const n of NOMI_POSE) pose[n].presa = [...pose['pronto dritto'].presa];
  }
  function disegna() {
    for (const b of [...bPose, ...bSnodi]) b.classList.toggle('on', !!(b._acceso && b._acceso()));
    valori.innerHTML = '';
    const a = valori3();
    const etichette =
      stato.snodo === 'corpo'
        ? ['abbassa (cm)', 'gira (°)', '—']
        : stato.snodo === 'presa'
          ? ['di lato (mm)', 'lungo il manico (mm)', 'avanti/dietro (mm)']
          : ['X (°)', 'Y (°)', 'Z (°)'];
    for (let i = 0; i < 3; i++) {
      if (etichette[i] === '—') continue;
      const r = document.createElement('div');
      r.style.cssText = 'display:flex;align-items:center;gap:3px;margin:3px 0';
      const l = document.createElement('span');
      l.textContent = etichette[i];
      l.style.cssText = 'width:84px;color:#9aa0ad';
      const n = document.createElement('input');
      Object.assign(n, { type: 'number', step: 1, value: Math.round(a[i]) });
      n.style.cssText =
        'width:58px;background:#11131a;color:#e6e6ea;border:1px solid #3a4150;border-radius:5px;padding:3px';
      n.oninput = () => {
        a[i] = +n.value || 0;
        uguali();
        cambiato();
      };
      r.append(l);
      for (const d of [-5, -1])
        bottone(r, String(d), () => {
          a[i] += d;
          uguali();
          cambiato();
        });
      r.append(n);
      for (const d of [1, 5])
        bottone(r, '+' + d, () => {
          a[i] += d;
          uguali();
          cambiato();
        });
      valori.append(r);
    }
    colora();
  }

  // trascinare: sul pallino scelto (o sul personaggio) gira lo snodo, sul vuoto gira la telecamera
  const raggio = new THREE.Raycaster();
  let tira = null;
  tela.addEventListener('pointerdown', e => {
    if (!stato.attivo) return;
    const r = tela.getBoundingClientRect();
    raggio.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1),
      camera
    );
    const presi = raggio.intersectObjects(pallini, false);
    if (presi.length) {
      stato.snodo = presi[0].object.userData.snodo;
      disegna();
    }
    const sulPersonaggio = presi.length || raggio.intersectObject(chi().root, true).length;
    tira = { x: e.clientX, y: e.clientY, snodo: !!sulPersonaggio, shift: e.shiftKey };
    tela.setPointerCapture(e.pointerId);
  });
  tela.addEventListener('pointermove', e => {
    if (!tira || !stato.attivo) return;
    const dx = e.clientX - tira.x,
      dy = e.clientY - tira.y;
    tira.x = e.clientX;
    tira.y = e.clientY;
    if (tira.snodo) {
      const a = valori3();
      if (stato.snodo === 'corpo') {
        a[1] += dx * 0.4;
        a[0] += dy * 0.1;
      } else if (stato.snodo === 'presa') {
        if (e.shiftKey) a[2] += dx * 0.5;
        else {
          a[0] += dx * 0.5;
          a[1] -= dy * 0.5;
        }
        uguali();
      } else if (e.shiftKey) a[2] += dx * 0.4;
      else {
        a[1] += dx * 0.4;
        a[0] += dy * 0.4;
      }
      cambiato();
      disegna();
    } else {
      stato.orbita.az -= dx * 0.008;
      stato.orbita.el = Math.max(-0.2, Math.min(1.3, stato.orbita.el + dy * 0.006));
    }
  });
  tela.addEventListener('pointerup', () => {
    tira = null;
  });
  tela.addEventListener(
    'wheel',
    e => {
      if (!stato.attivo) return;
      stato.orbita.dist = Math.max(0.8, Math.min(6, stato.orbita.dist * (1 + Math.sign(e.deltaY) * 0.1)));
    },
    { passive: true }
  );

  metti();
  disegna();
  return {
    stato,
    gioca,
    disegna,
    rimetti: metti,
    // posa da mostrare nell'editor (con «prova il colpo» va dal pronto al colpo e torna)
    posaOra(dt) {
      if (stato.prova >= 0) {
        stato.prova += dt / 0.9;
        const lato = stato.posa.includes('rovescio') ? 'rovescio' : 'dritto';
        const t = stato.prova < 0.5 ? stato.prova * 2 : 2 - stato.prova * 2;
        if (stato.prova >= 1) stato.prova = -1;
        return mescola(pose['pronto ' + lato], pose['colpo ' + lato], Math.max(0, Math.min(1, t)));
      }
      return pose[stato.posa];
    },
    // telecamera che gira attorno al personaggio
    telecamera(centro) {
      const o = stato.orbita;
      camera.position.set(
        centro.x + Math.cos(o.az) * Math.cos(o.el) * o.dist,
        centro.y + Math.sin(o.el) * o.dist,
        centro.z + Math.sin(o.az) * Math.cos(o.el) * o.dist
      );
      camera.lookAt(centro);
    },
    attiva(si) {
      stato.attivo = si;
      colora();
    }
  };
}
