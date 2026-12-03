// Lunapark, tappa 6: il tiro a segno (docs/lunapark.md, «Chioschi del cibo e giochi a premio»).
// Scelte del proprietario (29 novembre): si spara alle lattine (cadono davvero) e ai bersagli che scorrono (punti);
// 1 gettone = 6 tappi; vince (5 gettoni nel vassoio della macchinetta del cambio) chi butta giù tutte le lattine della
// sua piramide; si mira dagli occhi col mirino (mouse o dito; clic o «Spara»); due fucili, si gioca in due.
// Ogni fucile ha la sua piramide da 10 lattine (sinistra e destra); quella in mezzo si può colpire per fare punti.
// Fisica (regola del proprietario: «fisica accurata»): ogni lattina è un corpo rigido (cilindro di 7 × 12 cm, 60 g:
// lattina appesantita da fiera) con gravità, rimbalzo e attrito sullo scaffale, inerzia vera del cilindro; tra lattine
// urti a capsula; il tappo (3 g, 22 m/s) vola con la gravità e passa la sua quantità di moto alla lattina che colpisce.
// Le lattine ferme «dormono» finché non le tocca qualcosa o non cade quella sotto. Gli amici: si vede chi spara e i suoi
// colpi (posa: ride 'tiro', cab = fucile, tg = partita, ts = tappi sparati, ta = mira dell'ultimo).
// Misure dal modello (in Blender (x, y, z) → nella bancarella (x, z, -y)): scaffale a 1,325 m, lattine a z -2,2,
// bersagli a z -2,34 e alti 2 m, fucili sul banco a x ±0,6.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { sorgente, registraProva } from './sorgenti.js?v=6b7424c388';

const R = 0.035; // raggio della lattina
const H = 0.12; // altezza
const HC = H / 2 - R; // mezza lunghezza del segmento della capsula
const MC = 0.06; // massa della lattina (kg)
const I_AX = (MC * R * R) / 2; // inerzia attorno all'asse
const I_TR = (MC * (3 * R * R + H * H)) / 12; // inerzia di traverso
const G = 9.81;
const SHELF_Y = 1.325;
const SHELF_Z0 = -2.07; // bordo davanti dello scaffale
const BACK_Z = -2.255; // parete dietro (le lattine la toccano col dietro)
const FLOOR_Y = 0.16; // pavimento dentro la bancarella (dietro il banco)
const CORK_R = 0.008;
const CORK_M = 0.003;
const CORK_V = 22;
const SHOTS = 6;
// dove si sta per sparare: un po' verso il centro rispetto ai fucili del modello (a ±0,6 c'è il paletto della catena
// che starebbe davanti agli occhi)
const RIFLE_X = [-0.45, 0.45];
const TARGETS_X = [-1.6, -0.96, -0.32, 0.32, 0.96, 1.6];
const TARGET_Y = 2.0;
const TARGET_Z = -2.34;
const TARGET_R = 0.12;
// le 30 lattine del modello (Blender: x, z del centro; y 2,2), per piramide: 0 sinistra, 1 destra, 2 in mezzo
const CANS = [
  [-1.265, 1.385], [-1.155, 1.385], [-1.045, 1.385], [-0.935, 1.385], [-1.21, 1.505], [-1.1, 1.505], [-0.99, 1.505],
  [-1.155, 1.625], [-1.045, 1.625], [-1.1, 1.745],
  [0.935, 1.385], [1.045, 1.385], [1.155, 1.385], [1.265, 1.385], [0.99, 1.505], [1.1, 1.505], [1.21, 1.505],
  [1.045, 1.625], [1.155, 1.625], [1.1, 1.745],
  [-0.165, 1.385], [-0.055, 1.385], [0.055, 1.385], [0.165, 1.385], [-0.11, 1.505], [0, 1.505], [0.11, 1.505],
  [-0.055, 1.625], [0.055, 1.625], [0, 1.745]
];
const MATS = ['lattina_rossa', 'lattina_blu', 'lattina_verde'];

export function makeTiro({ park, pay, win, notice, audio, soundOk }) {
  const stall = park.getObjectByName('gioco_tiro_a_segno');
  if (!stall) return null;
  const targets = park.getObjectByName('gioco_tiro_bersagli');
  stall.updateWorldMatrix(true, true);
  const M = stall.matrixWorld.clone();
  const Minv = M.clone().invert();
  const qStall = stall.getWorldQuaternion(new THREE.Quaternion());
  const toWorld = v => v.clone().applyMatrix4(M);
  const toLocal = v => v.clone().applyMatrix4(Minv);
  const yaw0 = Math.atan2(new THREE.Vector3(0, 0, 1).applyQuaternion(qStall).x, new THREE.Vector3(0, 0, 1).applyQuaternion(qStall).z);

  // le lattine del modello si nascondono: al loro posto quelle vere (stessi materiali), nello stesso gruppo
  const canMats = {};
  stall.traverse(o => {
    if (!o.isMesh || targets?.getObjectById(o.id)) return;
    const n = o.material?.name;
    if (MATS.includes(n)) {
      canMats[n] = o.material;
      o.visible = false;
    }
  });
  const geo = new THREE.CylinderGeometry(R, R, H, 18);
  const cans = CANS.map(([x, z], k) => {
    const mesh = new THREE.Mesh(geo, canMats[MATS[k % 3]] || new THREE.MeshStandardMaterial({ color: '#c8102e' }));
    mesh.castShadow = false;
    stall.add(mesh);
    const p0 = new THREE.Vector3(x, z, -2.2);
    return { mesh, p0, p: p0.clone(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), awake: false, still: 0, pyr: Math.floor(k / 10), level: Math.round((z - 1.385) / 0.12) };
  });
  const reset = pyr => {
    for (const c of cans)
      if (pyr == null || c.pyr === pyr) {
        c.p.copy(c.p0);
        c.v.set(0, 0, 0);
        c.q.identity();
        c.w.set(0, 0, 0);
        c.awake = false;
        c.still = 0;
      }
  };
  reset();

  // ---------- suoni (sintetici) ----------
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  let noise = null;
  // prova d'ascolto (pagina di ascolto locale): sparo, lattina, bersaglio, tonfo
  registraProva('tiro-colpo', () => {
    const p = toWorld(new THREE.Vector3(0, 1.5, -1)); // dentro la bancarella
    play('sparo', p);
    setTimeout(() => play('latta', p, 1), 500);
    setTimeout(() => play('bersaglio', p), 1000);
    setTimeout(() => play('tonfo', p, 0.6), 1500);
  });
  function play(kind, pWorld, level = 1) {
    const a = ctx();
    if (!a) return;
    const p = sorgente(a, 'tiro-colpo', pWorld); // motore unico dei suoni del parco (sorgenti.js)
    if (!noise) {
      noise = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = a.currentTime;
    const burst = (f, q, dec, lvl, type = 'bandpass') => {
      const s = a.createBufferSource();
      s.buffer = noise;
      const bp = a.createBiquadFilter();
      bp.type = type;
      bp.frequency.value = f;
      bp.Q.value = q;
      const g = a.createGain();
      g.gain.setValueAtTime(lvl * level, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      s.connect(bp).connect(g).connect(p);
      s.start(t0, Math.random() * 0.3);
      s.stop(t0 + dec + 0.05);
    };
    const tone = (f, dec, lvl, to = f) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(to, t0 + dec);
      g.gain.setValueAtTime(lvl * level, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      o.connect(g).connect(p);
      o.start(t0);
      o.stop(t0 + dec + 0.05);
    };
    if (kind === 'sparo') {
      // il «pop» del tappo: un colpo d'aria e lo stappo
      burst(900, 0.8, 0.08, 0.5);
      tone(520, 0.06, 0.15, 260);
    } else if (kind === 'latta') {
      // lattina colpita o che cade: latta che suona
      burst(3200, 6, 0.12, 0.35);
      tone(1250 + Math.random() * 400, 0.18, 0.06, 900);
    } else if (kind === 'bersaglio') {
      tone(1568, 0.35, 0.1);
      tone(2093, 0.4, 0.06);
    } else if (kind === 'tonfo') {
      burst(260, 1, 0.1, 0.25 * level);
    }
  }

  // ---------- fisica delle lattine (nella bancarella) ----------
  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const R3 = new THREE.Matrix3();
  const axisOf = (c, out) => out.set(0, 1, 0).applyQuaternion(c.q);
  // inverso dell'inerzia (nel mondo) applicato a un vettore
  function invI(c, v, out) {
    const a = axisOf(c, tmp2);
    const along = a.clone().multiplyScalar(v.dot(a));
    const across = v.clone().sub(along);
    return out.copy(along.multiplyScalar(1 / I_AX)).add(across.multiplyScalar(1 / I_TR));
  }
  // impulso j nel punto r (dal centro) della lattina
  function applyImpulse(c, j, r) {
    c.v.addScaledVector(j, 1 / MC);
    const dw = invI(c, r.clone().cross(j), new THREE.Vector3());
    c.w.add(dw);
  }
  // quanto «pesa» un impulso lungo n nel punto r (per il rimbalzo)
  const effMass = (c, r, n) => 1 / MC + n.dot(invI(c, r.clone().cross(n), new THREE.Vector3()).cross(r));
  function wake(c) {
    if (!c.awake) {
      c.awake = true;
      c.still = 0;
    }
  }
  // velocità del punto r della lattina
  const pointVel = (c, r) => c.v.clone().add(c.w.clone().cross(r));
  // appoggio a terra (scaffale o pavimento): il punto più basso del cilindro
  function ground(c) {
    const a = axisOf(c, new THREE.Vector3());
    const onShelf = c.p.z < SHELF_Z0 && c.p.z > BACK_Z - 0.2;
    const gy = onShelf ? SHELF_Y : FLOOR_Y;
    // giù lungo l'asse e di traverso: i due spigoli più bassi
    const down = new THREE.Vector3(0, -1, 0);
    const radial = down.clone().sub(a.clone().multiplyScalar(down.dot(a)));
    const rl = radial.length();
    const pts = [];
    for (const s of [-1, 1]) {
      const end = a.clone().multiplyScalar((s * H) / 2);
      if (rl > 1e-4) pts.push(end.clone().add(radial.clone().multiplyScalar(R / rl)));
      else
        // in piedi: tre punti del bordo del fondo, così sta dritta
        for (let k = 0; k < 3; k++) {
          const ang = (k / 3) * Math.PI * 2;
          pts.push(end.clone().add(new THREE.Vector3(Math.cos(ang) * R, 0, Math.sin(ang) * R).applyQuaternion(c.q)));
        }
    }
    const n = new THREE.Vector3(0, 1, 0);
    let touched = false;
    for (const r of pts) {
      const y = c.p.y + r.y;
      if (y >= gy) continue;
      touched = true;
      c.p.y += (gy - y) / pts.length;
      const vp = pointVel(c, r);
      const vn = vp.dot(n);
      if (vn < 0) {
        const jn = (-(1 + 0.25) * vn) / effMass(c, r, n);
        applyImpulse(c, n.clone().multiplyScalar(jn), r);
        // attrito (Coulomb, μ 0,45)
        const vt = vp.clone().sub(n.clone().multiplyScalar(vn));
        const vtl = vt.length();
        if (vtl > 1e-5) {
          const t = vt.multiplyScalar(1 / vtl);
          const jt = Math.min(0.45 * jn, vtl / effMass(c, r, t));
          applyImpulse(c, t.multiplyScalar(-jt), r);
        }
      }
    }
    // la parete dietro e i fianchi della bancarella
    if (c.p.z - R < BACK_Z - 0.03 && c.p.y > SHELF_Y - 0.1) {
      c.p.z = BACK_Z - 0.03 + R;
      if (c.v.z < 0) c.v.z *= -0.3;
    }
    if (Math.abs(c.p.x) > 1.9) {
      c.p.x = Math.sign(c.p.x) * 1.9;
      c.v.x *= -0.3;
    }
    return touched;
  }
  // segmento della capsula della lattina
  const seg = c => {
    const a = axisOf(c, new THREE.Vector3());
    return [c.p.clone().addScaledVector(a, -HC), c.p.clone().addScaledVector(a, HC)];
  };
  // punti più vicini tra due segmenti
  function closest(p1, q1, p2, q2) {
    const d1 = q1.clone().sub(p1);
    const d2 = q2.clone().sub(p2);
    const r = p1.clone().sub(p2);
    const a = d1.dot(d1);
    const e = d2.dot(d2);
    const f = d2.dot(r);
    let s;
    let t;
    const c = d1.dot(r);
    const b = d1.dot(d2);
    const den = a * e - b * b;
    s = den > 1e-9 ? THREE.MathUtils.clamp((b * f - c * e) / den, 0, 1) : 0;
    t = e > 1e-12 ? (b * s + f) / e : 0;
    if (t < 0) {
      t = 0;
      s = THREE.MathUtils.clamp(-c / a, 0, 1);
    } else if (t > 1) {
      t = 1;
      s = THREE.MathUtils.clamp((b - c) / a, 0, 1);
    }
    return [p1.clone().addScaledVector(d1, s), p2.clone().addScaledVector(d2, t)];
  }
  function canCan(a, b) {
    if (a.p.distanceToSquared(b.p) > (H + 0.02) ** 2) return;
    const [pa, pb] = closest(...seg(a), ...seg(b));
    const d = pa.distanceTo(pb);
    if (d >= 2 * R || d < 1e-6) return;
    const n = pa.clone().sub(pb).multiplyScalar(1 / d); // da b verso a
    const pen = 2 * R - d;
    const ca = pb.clone().addScaledVector(n, R + pen / 2); // punto di contatto
    const ra = ca.clone().sub(a.p);
    const rb = ca.clone().sub(b.p);
    const vrel = pointVel(a, ra).sub(pointVel(b, rb));
    const vn = vrel.dot(n);
    // separa (solo chi è sveglio si muove)
    const wa = a.awake ? 1 : 0;
    const wb = b.awake ? 1 : 0;
    if (wa + wb === 0) return;
    a.p.addScaledVector(n, (pen * wa) / (wa + wb));
    b.p.addScaledVector(n, (-pen * wb) / (wa + wb));
    if (vn >= 0) return;
    // un colpo vero sveglia anche quella ferma
    if (vn < -0.15) {
      wake(a);
      wake(b);
    }
    const k = (a.awake ? effMass(a, ra, n) : 0) + (b.awake ? effMass(b, rb, n) : 0);
    if (k <= 0) return;
    const j = (-(1 + 0.3) * vn) / k;
    if (a.awake) applyImpulse(a, n.clone().multiplyScalar(j), ra);
    if (b.awake) applyImpulse(b, n.clone().multiplyScalar(-j), rb);
    if (-vn > 0.4) play('latta', toWorld(ca), Math.min(1, -vn / 2));
  }
  // chi sta sopra cade se si muove quella sotto
  function supports() {
    for (const c of cans) {
      if (c.awake || c.level === 0) continue;
      for (const d of cans)
        if (d.awake && d.pyr === c.pyr && d.level === c.level - 1 && Math.abs(d.p0.x - c.p0.x) < 0.07 && d.p.distanceTo(d.p0) > 0.008) {
          wake(c);
          break;
        }
    }
  }
  function stepCans(h) {
    supports();
    for (const c of cans) {
      if (!c.awake) continue;
      c.v.y -= G * h;
    }
    for (let i = 0; i < cans.length; i++)
      for (let j = i + 1; j < cans.length; j++) if (cans[i].awake || cans[j].awake) canCan(cans[i], cans[j]);
    for (const c of cans) {
      if (!c.awake) continue;
      const touch = ground(c);
      c.p.addScaledVector(c.v, h);
      const wl = c.w.length();
      if (wl > 1e-6) c.q.premultiply(new THREE.Quaternion().setFromAxisAngle(tmp.copy(c.w).multiplyScalar(1 / wl), wl * h)).normalize();
      c.w.multiplyScalar(touch ? 0.995 : 0.9995);
      // si riaddormenta quando sta ferma mezzo secondo
      if (c.v.length() < 0.02 && c.w.length() < 0.2 && touch) c.still += h;
      else c.still = 0;
      if (c.still > 0.5) {
        c.awake = false;
        c.v.set(0, 0, 0);
        c.w.set(0, 0, 0);
      }
    }
  }
  // in piedi sullo scaffale?
  const standing = c => axisOf(c, tmp).y > 0.85 && c.p.z < SHELF_Z0 && c.p.y > SHELF_Y + H / 2 - 0.02;
  const draw = () => {
    for (const c of cans) {
      c.mesh.position.copy(c.p);
      c.mesh.quaternion.copy(c.q);
    }
  };

  // ---------- i tappi in volo (tuoi e degli amici) ----------
  const corkGeo = new THREE.CylinderGeometry(CORK_R, CORK_R * 0.8, 0.018, 10);
  corkGeo.rotateX(Math.PI / 2);
  const corkMat = new THREE.MeshStandardMaterial({ color: '#c79a5e', roughness: 0.9 });
  const corks = [];
  const flashes = [];
  function fire(rifle, yaw, pitch, mine) {
    const eye = eyeLocal(rifle);
    const dir = dirLocal(yaw, pitch);
    const p = eye.clone().addScaledVector(dir, 0.45).add(new THREE.Vector3(0, -0.07, 0));
    const mesh = new THREE.Mesh(corkGeo, corkMat);
    stall.add(mesh);
    corks.push({ p, v: dir.clone().multiplyScalar(CORK_V), mesh, life: 3, mine, done: false });
    play('sparo', toWorld(p));
  }
  function stepCorks(h) {
    for (const k of corks) {
      if (k.done) continue;
      k.v.y -= G * h;
      const prev = k.p.clone();
      k.p.addScaledVector(k.v, h);
      // le lattine
      for (const c of cans) {
        if (c.p.distanceToSquared(k.p) > 0.03) continue;
        // il tratto fatto in questo passo contro la lattina (così un tappo veloce non la attraversa)
        const [a, b] = seg(c);
        const [pc, pk] = closest(a, b, prev, k.p);
        const d = pc.distanceTo(pk);
        if (d > R + CORK_R) continue;
        k.p.copy(pk);
        const n = k.p.clone().sub(pc).multiplyScalar(1 / Math.max(d, 1e-6)); // dalla lattina verso il tappo
        const r = pc.clone().addScaledVector(n, R).sub(c.p);
        wake(c);
        const vrel = k.v.clone().sub(pointVel(c, r));
        const vn = vrel.dot(n);
        if (vn >= 0) continue;
        // urto tappo-lattina: la quantità di moto del tappo passa alla lattina (rimbalzo 0,4)
        const j = (-(1 + 0.4) * vn) / (1 / CORK_M + effMass(c, r, n) - 1 / MC + 1 / MC);
        applyImpulse(c, n.clone().multiplyScalar(-j), r);
        k.v.addScaledVector(n, j / CORK_M);
        play('latta', toWorld(k.p), 1);
      }
      // i bersagli che scorrono: attraversando il loro piano
      if (prev.z > TARGET_Z && k.p.z <= TARGET_Z && !k.target) {
        const off = targets ? targets.position.x - (targets.userData.x0 ?? (targets.userData.x0 = targets.position.x)) : 0;
        for (const tx of TARGETS_X) {
          if (Math.hypot(k.p.x - (tx + off), k.p.y - TARGET_Y) > TARGET_R) continue;
          k.target = true;
          if (k.mine) {
            s.punti += 3;
            notice?.('Bersaglio! +3 · ' + s.punti + ' punti');
          }
          play('bersaglio', toWorld(k.p));
          flashes.push({ x: tx, life: 0.4 });
        }
      }
      // parete dietro, pavimento, scaffale
      if (k.p.z < BACK_Z - 0.12) {
        k.p.z = BACK_Z - 0.12;
        k.v.z *= -0.3;
        k.v.x *= 0.5;
      }
      const gy = k.p.z < SHELF_Z0 && k.p.z > BACK_Z - 0.2 && prev.y >= SHELF_Y ? SHELF_Y : FLOOR_Y;
      if (k.p.y < gy + CORK_R) {
        k.p.y = gy + CORK_R;
        if (k.v.y < -0.5) play('tonfo', toWorld(k.p), 0.4);
        k.v.y *= -0.3;
        k.v.x *= 0.6;
        k.v.z *= 0.6;
      }
    }
  }
  function updateCorks(dt) {
    for (let i = corks.length - 1; i >= 0; i--) {
      const k = corks[i];
      k.life -= dt;
      k.mesh.position.copy(k.p);
      if (k.v.lengthSq() > 1) k.mesh.lookAt(toWorld(k.p.clone().add(k.v)));
      if (k.life <= 0) {
        k.mesh.removeFromParent();
        corks.splice(i, 1);
      }
    }
  }

  // ---------- fucile, mirino e posto ----------
  const eyeLocal = r => new THREE.Vector3(RIFLE_X[r], 1.42, 0.38);
  const standLocal = r => new THREE.Vector3(RIFLE_X[r], 0, 0.75);
  // direzione di mira: yaw e pitch rispetto al davanti della bancarella (verso lo scaffale, -z)
  const dirLocal = (yaw, pitch) => new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  // il fucile a tappi in mano, davanti agli occhi
  const gun = new THREE.Group();
  {
    const legno = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.7 });
    const ferro = new THREE.MeshStandardMaterial({ color: '#3a3a3e', roughness: 0.4, metalness: 0.8 });
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.5, 10), ferro);
    canna.rotation.x = Math.PI / 2;
    canna.position.set(0, 0, -0.3);
    const fusto = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.32), legno);
    fusto.position.set(0, -0.022, -0.16);
    const calcio = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.07, 0.14), legno);
    calcio.position.set(0, -0.045, 0.05);
    const mirino = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.01, 0.003), ferro);
    mirino.position.set(0, 0.011, -0.54);
    gun.add(fusto);
    gun.add(canna, calcio, mirino);
  }
  gun.visible = false;
  park.parent?.add(gun);
  const cross = document.createElement('div');
  cross.style.cssText =
    'position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid rgba(255,255,255,.85);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.5);pointer-events:none;display:none';
  cross.innerHTML = '<i style="position:absolute;left:9px;top:9px;width:4px;height:4px;border-radius:50%;background:#ff4060"></i>';
  document.body.append(cross);

  // ---------- la partita ----------
  const s = { phase: 'fuori', rifle: -1, tappi: 0, ts: 0, tg: 0, ta: [0, 0], punti: 0, endAt: 0, camSet: false };
  const peerTiro = peers => [...peers.values()].filter(c => c.goal?.ride === 'tiro' && c.goal.cab >= 0);
  const busy = (r, peers) => peerTiro(peers).find(c => c.goal.cab === r);
  function nearRifle(pos) {
    for (let r = 0; r < 2; r++) {
      const st = toWorld(standLocal(r));
      if (Math.hypot(pos.x - st.x, pos.z - st.z) < 0.9) return r;
    }
    return -1;
  }
  // gli amici che sparano: nuova partita (tg) → la loro piramide torna su; ogni tappo nuovo (ts) parte con la loro mira
  const seen = new Map();
  function peersShots(peers) {
    for (const c of peerTiro(peers)) {
      const g = c.goal;
      let k = seen.get(c);
      if (!k || k.tg !== g.tg) {
        if (k && g.tg) reset(g.cab);
        k = { tg: g.tg, ts: g.ts || 0 };
        if (!seen.has(c) && g.tg) reset(g.cab);
        seen.set(c, k);
      }
      if ((g.ts || 0) > k.ts) {
        k.ts = g.ts;
        const [yw, pt] = Array.isArray(g.ta) ? g.ta : [0, 0];
        fire(g.cab, yw, pt, false);
      }
    }
  }
  function shoot() {
    if (s.phase !== 'gioca' || s.tappi <= 0) return;
    const [yw, pt] = s.ta;
    s.tappi--;
    s.ts++;
    fire(s.rifle, yw, pt, true);
    if (s.tappi === 0) s.endAt = performance.now() + 2500; // le lattine finiscono di cadere
  }
  function finish() {
    const mine = cans.filter(c => c.pyr === s.rifle);
    const up = mine.filter(standing).length;
    if (up === 0) {
      win('luna-tiro');
      notice?.('Tutte giù! 5 gettoni nel vassoio della macchinetta del cambio' + (s.punti ? ' · ' + s.punti + ' punti' : ''));
    } else notice?.((up === 1 ? 'Ne resta 1' : 'Ne restano ' + up) + ' in piedi' + (s.punti ? ' · ' + s.punti + ' punti ai bersagli' : '') + ': riprova!');
    s.phase = 'finito';
  }
  function leave(me) {
    s.phase = 'fuori';
    s.rifle = -1;
    gun.visible = false;
    cross.style.display = 'none';
    if (me) me.root.visible = true;
  }

  return {
    id: 'tiro',
    allowed: () => null,
    ground: () => null,
    riding: () => s.phase === 'gioca' || s.phase === 'finito',
    seated: () => s.phase === 'gioca' || s.phase === 'finito',
    _prova: () => ({
      s,
      cans,
      corks,
      shoot,
      fire,
      reset,
      standing,
      // fa andare avanti la fisica di «sec» secondi (per le prove, anche con la pagina nascosta)
      tick(sec) {
        for (let i = 0; i < sec / 0.002; i++) {
          stepCorks(0.002);
          stepCans(0.002);
        }
        draw();
      }
    }),
    // clic col mouse agganciato: spara
    click: () => shoot(),
    action(pos, peers) {
      if (s.phase === 'gioca') {
        if (s.tappi > 0) return { label: 'Spara · ' + s.tappi + (s.tappi === 1 ? ' tappo' : ' tappi'), act: shoot };
        return { label: 'Le lattine stanno cadendo…', act: null };
      }
      if (s.phase === 'finito') {
        return {
          label: 'Gioca ancora · 1 gettone',
          act: async () => {
            if (!(await pay('luna-tiro'))) return;
            start(s.rifle);
          }
        };
      }
      const r = nearRifle(pos);
      if (r < 0) return null;
      const other = busy(r, peers);
      if (other) return { label: 'Fucile occupato: sta giocando ' + (other.name || 'un amico'), act: null };
      return {
        label: 'Tiro a segno · 1 gettone',
        act: async () => {
          if (busy(r, peers) || !(await pay('luna-tiro'))) return;
          start(r);
        }
      };
    },
    // Esc (o «Scendi» sul telefono): come «Lascia il fucile»
    scendi(me) {
      if (s.phase !== 'gioca' && s.phase !== 'finito') return false;
      leave(me || s.me);
      return true;
    },
    action2() {
      if (s.phase === 'gioca' || s.phase === 'finito') return { label: 'Lascia il fucile', act: () => leave(s.me) };
      return null;
    },
    // al fucile: vista dagli occhi lungo la canna, la mira gira con mouse, dito o tasti (entro ±35° e ±20°)
    ride(dt, lx, lz, me, pos, camera, cam) {
      s.me = me;
      const r = s.rifle;
      const st = toWorld(standLocal(r));
      pos.set(st.x, 0.03, st.z);
      me.root.position.copy(pos);
      me.root.quaternion.copy(qStall).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      me.root.visible = false;
      if (!s.camSet) {
        cam.yaw = yaw0;
        cam.pitch = 0.05;
        s.camSet = true;
      }
      let dy = cam.yaw - yaw0;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      dy = THREE.MathUtils.clamp(dy, -0.6, 0.6);
      cam.yaw = yaw0 + dy;
      cam.pitch = THREE.MathUtils.clamp(cam.pitch, -0.35, 0.35);
      s.ta = [Math.round(dy * 1000) / 1000, Math.round(cam.pitch * 1000) / 1000];
      const eye = toWorld(eyeLocal(r));
      const dir = dirLocal(dy, cam.pitch).applyQuaternion(qStall);
      camera.position.copy(eye);
      camera.lookAt(eye.clone().add(dir));
      // il fucile davanti, un po' sotto e a destra della vista, puntato dove guardi
      gun.visible = true;
      gun.position.copy(eye).addScaledVector(dir, 0.3);
      gun.quaternion.copy(camera.quaternion);
      gun.translateX(0.09);
      gun.translateY(-0.11);
      cross.style.display = 'block';
      if (s.phase === 'gioca' && s.tappi === 0 && performance.now() > s.endAt) finish();
      return null;
    },
    // gli amici al fucile: in piedi al banco, girati verso lo scaffale
    placePeer(c, g) {
      if (!(g.cab >= 0) || g.cab > 1) return false;
      const st = toWorld(standLocal(g.cab));
      c.root.position.set(st.x, 0.03, st.z);
      c.root.quaternion.copy(qStall).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      return true;
    },
    pose() {
      if (s.phase !== 'gioca' && s.phase !== 'finito') return {};
      return { ride: 'tiro', cab: s.rifle, seat: 0, tg: s.tg, ts: s.ts, ta: s.ta };
    },
    update(t, dt, pos, peers) {
      peersShots(peers);
      // fisica: passi di 2 ms
      const n = Math.min(40, Math.ceil(dt / 0.002));
      for (let i = 0; i < n; i++) {
        stepCorks(dt / n);
        stepCans(dt / n);
      }
      draw();
      updateCorks(dt);
      // bersaglio colpito: un lampo bianco sul disco
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].life -= dt;
        if (flashes[i].life <= 0) flashes.splice(i, 1);
      }
      if (s.phase === 'fuori') {
        gun.visible = false;
        cross.style.display = 'none';
      }
    }
  };
  function start(r) {
    s.phase = 'gioca';
    s.rifle = r;
    s.tappi = SHOTS;
    s.ts = 0;
    s.tg = serverNow();
    s.punti = 0;
    s.camSet = false;
    reset(r);
    reset(2);
    notice?.('6 tappi: butta giù tutte le lattine della tua piramide' + (r ? ' (a destra)' : ' (a sinistra)'));
  }
}
