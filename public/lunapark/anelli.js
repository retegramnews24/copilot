// Lunapark, tappa 6: il lancio degli anelli (docs/lunapark.md, «Chioschi del cibo e giochi a premio»).
// Regole scelte da Claude su delega del proprietario (29 novembre, «vai tu»): 1 gettone = 5 anelli; si mira dagli occhi
// col mirino (mouse, dito o tasti): la mira in alto e in basso decide quanto lontano va; «Lancia» (E, clic o il tasto).
// Chi infila almeno un anello su una bottiglia vince 5 gettoni (nel vassoio della macchinetta del cambio).
// Fisica: l'anello (Ø 16,4 cm fuori, 12,4 dentro, 25 g) vola con la gravità girando su sé stesso (resta quasi piatto);
// sulla cima di una bottiglia: se il centro passa entro 4,6 cm dal collo (Ø 3,2) l'anello si infila e scende attorno
// alla bottiglia; se il bordo prende il collo o la bottiglia rimbalza perdendo velocità; sui gradini striscia e cade.
// Misure dal modello (in Blender (x, y, z) → nella bancarella (x, z, -y)): 36 bottiglie in 4 file da 9 su gradini a
// z -0,9 / -1,18 / -1,46 / -1,74, alti 1,10 / 1,22 / 1,34 / 1,46 m; bottiglia alta 31 cm, corpo Ø 8, collo Ø 3,2.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { sorgente, registraProva } from './sorgenti.js?v=6b7424c388';

const R_IN = 0.062;
const R_OUT = 0.082;
const NECK = 0.016;
const BODY = 0.04;
const BOTTLE_H = 0.31;
const NECK_Y = 0.24; // dove comincia il collo sopra la base
const ROWS = [
  { z: -0.9, y: 1.1 },
  { z: -1.18, y: 1.22 },
  { z: -1.46, y: 1.34 },
  { z: -1.74, y: 1.46 }
];
const COLS = [-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4];
const RINGS = 5;
const SPEED = 4.2;
const G = 9.81;

export function makeAnelli({ park, pay, win, notice, audio, soundOk }) {
  const stall = park.getObjectByName('gioco_lancio_anelli');
  if (!stall) return null;
  stall.updateWorldMatrix(true, true);
  const M = stall.matrixWorld.clone();
  const Minv = M.clone().invert();
  const qStall = stall.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qStall);
  const yaw0 = Math.atan2(fwd.x, fwd.z);
  const toWorld = v => v.clone().applyMatrix4(M);
  const toLocal = v => v.clone().applyMatrix4(Minv);
  const STAND = new THREE.Vector3(0, 0, 0.85);
  const EYE = new THREE.Vector3(0, 1.95, 0.45); // sporti sul banco: le bottiglie si vedono un po' dall'alto
  const bottles = [];
  for (const r of ROWS) for (const x of COLS) bottles.push({ x, z: r.z, y: r.y });
  // le bottiglie di vetro sono tutte in un pezzo solo: trasparenti senza profondità, quelle dietro potevano finire
  // disegnate sopra quelle davanti (segnalato dal proprietario). Col vetro che scrive la profondità ognuna copre
  // quello che ha dietro; gli anelli (opachi) si vedono attraverso il vetro.
  stall.traverse(o => {
    if (o.isMesh && /^bottiglia_/.test(o.material?.name || '')) {
      o.material.depthWrite = true;
      o.material.needsUpdate = true;
    }
  });
  // altezza del gradino (o del banco, o del pavimento) in un punto della bancarella
  const stepY = z => {
    for (let i = ROWS.length - 1; i >= 0; i--) if (z < ROWS[i].z + 0.14) return ROWS[i].y;
    return z < 0.1 ? 1.0 : 0.15; // davanti ai gradini il piano sotto, poi il banco
  };

  // ---------- suoni ----------
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  // prova d'ascolto (pagina di ascolto locale): anello sul vetro, anello infilato, anello sul legno
  registraProva('anelli-colpo', () => {
    const p = toWorld(new THREE.Vector3(0, 1.3, -1.2)); // le bottiglie
    play('vetro', p);
    setTimeout(() => play('infilato', p), 600);
    setTimeout(() => play('legno', p, 0.8), 1400);
  });
  function play(kind, p, level = 1) {
    const a = ctx();
    if (!a) return;
    const out = sorgente(a, 'anelli-colpo', p); // motore unico dei suoni del parco (sorgenti.js)
    const t0 = a.currentTime;
    const tone = (f, dec, lvl, type = 'sine') => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(lvl * level, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      o.connect(g).connect(out);
      o.start(t0);
      o.stop(t0 + dec + 0.05);
    };
    if (kind === 'vetro') {
      // anello contro il vetro: un «tin» di bottiglia
      tone(2400 + Math.random() * 600, 0.35, 0.08);
      tone(3900 + Math.random() * 600, 0.2, 0.04);
    } else if (kind === 'infilato') {
      tone(880, 0.2, 0.08, 'triangle');
      setTimeout(() => play('vetro', p, 0.6), 120);
    } else if (kind === 'legno') {
      tone(180, 0.08, 0.15, 'triangle');
    }
  }

  // ---------- anelli ----------
  const ringGeo = new THREE.TorusGeometry((R_IN + R_OUT) / 2, (R_OUT - R_IN) / 2, 8, 28);
  ringGeo.rotateX(Math.PI / 2);
  const ringMats = ['#e8202e', '#f4f4f4', '#2a6fdb'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
  const rings = [];
  function throwRing(yaw, pitch, mine) {
    const dir = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const p = EYE.clone().addScaledVector(dir, 0.3).add(new THREE.Vector3(0.12, -0.25, 0));
    // la mano trema: ±6% di forza e ±2° di direzione (con la mira perfetta ne entra circa uno su tre, come al banco vero)
    const v = dir.multiplyScalar(SPEED * (0.94 + Math.random() * 0.12));
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.07);
    const mesh = new THREE.Mesh(ringGeo, ringMats[rings.length % 3]);
    stall.add(mesh);
    const r = { p, v, mesh, tilt: (Math.random() - 0.5) * 0.25, spin: 0, mine, state: 'volo', life: 12, on: -1 };
    rings.push(r);
    return r;
  }
  function stepRing(r, h) {
    if (r.state === 'fermo' || r.state === 'infilato') return;
    const prev = r.p.clone();
    r.v.y -= G * h;
    r.p.addScaledVector(r.v, h);
    r.spin += h * 14;
    // bottiglie: la cima (collo) e il corpo
    for (const b of bottles) {
      const dx = r.p.x - b.x;
      const dz = r.p.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > R_OUT + BODY + 0.01) continue;
      const top = b.y + BOTTLE_H;
      // passa la cima scendendo: dentro o sul bordo?
      if (prev.y >= top && r.p.y < top) {
        if (d < R_IN - NECK && Math.abs(r.tilt) < 0.35) {
          r.state = 'infilato';
          r.bottle = b;
          r.p.set(b.x + dx * 0.6, top, b.z + dz * 0.6);
          play('infilato', toWorld(r.p));
          return;
        }
        if (d < R_OUT + NECK) {
          // il bordo dell'anello prende il collo: rimbalza verso fuori e in su, perdendo velocità
          const n = new THREE.Vector3(dx, 0, dz).normalize();
          const vn = r.v.x * n.x + r.v.z * n.z;
          r.v.x -= 1.6 * Math.min(0, vn) * n.x;
          r.v.z -= 1.6 * Math.min(0, vn) * n.z;
          r.v.x += n.x * 0.5;
          r.v.z += n.z * 0.5;
          r.v.y = Math.abs(r.v.y) * 0.3;
          r.v.multiplyScalar(0.6);
          r.p.y = top + 0.005;
          r.tilt += (Math.random() - 0.5) * 0.6;
          play('vetro', toWorld(r.p));
        }
      }
      // contro il corpo o il collo, di lato
      const rad = r.p.y < b.y + NECK_Y ? BODY : NECK;
      if (r.p.y < top && r.p.y > b.y && d < R_OUT + rad && d > R_IN - rad) {
        const n = new THREE.Vector3(dx, 0, dz).normalize();
        const vn = r.v.x * n.x + r.v.z * n.z;
        if (vn < 0) {
          r.v.x -= 1.5 * vn * n.x;
          r.v.z -= 1.5 * vn * n.z;
          r.v.multiplyScalar(0.7);
          play('vetro', toWorld(r.p), 0.6);
        }
        r.p.x = b.x + n.x * (R_OUT + rad + 0.001);
        r.p.z = b.z + n.z * (R_OUT + rad + 0.001);
      }
    }
    // gradini, banco, pavimento: si appoggia, striscia e si ferma
    const gy = stepY(r.p.z);
    if (r.p.y < gy + 0.01) {
      // contro lo spigolo di un gradino più alto: rimbalza indietro
      if (prev.y >= gy + 0.01 || r.v.y < 0) {
        if (r.v.y < -1) play('legno', toWorld(r.p), Math.min(1, -r.v.y / 4));
        r.p.y = gy + 0.01;
        r.v.y = -r.v.y * 0.15;
        r.v.x *= 0.55;
        r.v.z *= 0.55;
        r.tilt *= 0.5;
      } else {
        r.p.copy(prev);
        r.v.z = Math.abs(r.v.z) * 0.4;
      }
      if (Math.hypot(r.v.x, r.v.z) < 0.05 && Math.abs(r.v.y) < 0.1) r.state = 'fermo';
    }
    if (r.p.z < -1.95) {
      r.p.z = -1.95;
      r.v.z = Math.abs(r.v.z) * 0.3;
    }
  }
  function updateRings(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      const n = Math.ceil(dt / 0.002);
      for (let k = 0; k < n; k++) stepRing(r, dt / n);
      // infilato: scende attorno alla bottiglia fino al corpo (si ferma sulla spalla, più larga del collo)
      if (r.state === 'infilato') {
        const b = r.bottle;
        r.p.x += (b.x - r.p.x) * Math.min(1, dt * 6);
        r.p.z += (b.z - r.p.z) * Math.min(1, dt * 6);
        r.p.y = Math.max(b.y + 0.02, r.p.y - dt * 1.4);
      }
      r.mesh.position.copy(r.p);
      r.mesh.rotation.set(r.tilt, r.spin, 0);
      r.life -= dt;
      if (r.life <= 0 && !r.mine) {
        r.mesh.removeFromParent();
        rings.splice(i, 1);
      }
    }
  }

  // ---------- mirino ----------
  const cross = document.createElement('div');
  cross.style.cssText =
    'position:fixed;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border:2px solid rgba(255,255,255,.85);border-radius:50%;pointer-events:none;display:none';
  document.body.append(cross);

  // ---------- la partita ----------
  const s = { phase: 'fuori', left: 0, thrown: [], camSet: false, endAt: 0, ta: [0, 0], tn: 0, tg: 0 };
  const busy = peers => [...peers.values()].find(c => c.goal?.ride === 'anelli' && c.goal.cab >= 0);
  const near = pos => {
    const p = toLocal(new THREE.Vector3(pos.x, 0, pos.z));
    return Math.abs(p.x) < 1.2 && p.z > 0.3 && p.z < 1.6;
  };
  function clearMine() {
    for (const r of s.thrown) r.mesh.removeFromParent();
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].mine) rings.splice(i, 1);
    s.thrown = [];
  }
  function start() {
    clearMine();
    s.phase = 'gioca';
    s.left = RINGS;
    s.camSet = false;
    s.tg = serverNow();
    s.tn = 0;
    notice?.('5 anelli: infilane uno su una bottiglia');
  }
  function lancia() {
    if (s.phase !== 'gioca' || s.left <= 0) return;
    s.left--;
    s.tn++;
    s.thrown.push(throwRing(s.ta[0], s.ta[1], true));
    if (!s.left) s.endAt = performance.now() + 3000;
  }
  function finish() {
    const ok = s.thrown.filter(r => r.state === 'infilato').length;
    if (ok) {
      win('luna-anelli');
      notice?.((ok === 1 ? 'Infilato!' : ok + ' infilati!') + ' 5 gettoni nel vassoio della macchinetta del cambio');
    } else notice?.('Nessun anello infilato: riprova!');
    s.phase = 'finito';
  }
  // gli amici: ogni anello nuovo parte con la loro mira (tn, ta), una partita nuova (tg) toglie i loro anelli
  const seen = new Map();
  function peersThrows(peers) {
    for (const c of peers.values()) {
      const g = c.goal;
      if (g?.ride !== 'anelli' || !(g.cab >= 0)) continue;
      let k = seen.get(c);
      if (!k || k.tg !== g.tg) seen.set(c, (k = { tg: g.tg, tn: g.ts || 0 }));
      if ((g.ts || 0) > k.tn) {
        k.tn = g.ts;
        const [yw, pt] = Array.isArray(g.ta) ? g.ta : [0, 0];
        throwRing(yw, pt, false);
      }
    }
  }

  return {
    id: 'anelli',
    allowed: () => null,
    ground: () => null,
    riding: () => s.phase !== 'fuori',
    seated: () => s.phase !== 'fuori',
    click: () => lancia(),
    _prova: () => ({ s, rings, bottles, lancia, throwRing, tick: sec => { for (let i = 0; i < sec / 0.01; i++) updateRings(0.01); } }),
    action(pos, peers) {
      if (s.phase === 'gioca') {
        if (s.left) return { label: 'Lancia · ' + s.left + (s.left === 1 ? ' anello' : ' anelli'), act: lancia };
        return { label: 'Vediamo…', act: null };
      }
      if (s.phase === 'finito')
        return {
          label: 'Gioca ancora · 1 gettone',
          act: async () => {
            if (await pay('luna-anelli')) start();
          }
        };
      if (!near(pos)) return null;
      const other = busy(peers);
      if (other) return { label: 'Aspetta: sta giocando ' + (other.name || 'un amico'), act: null };
      return {
        label: 'Lancio degli anelli · 1 gettone',
        act: async () => {
          if (busy(peers) || !(await pay('luna-anelli'))) return;
          start();
        }
      };
    },
    action2() {
      if (s.phase !== 'fuori') return { label: 'Vai via', act: () => this.scendi() };
      return null;
    },
    // Esc (o «Scendi» sul telefono): come «Vai via»
    scendi(me) {
      if (s.phase === 'fuori') return false;
      s.phase = 'fuori';
      cross.style.display = 'none';
      if (me || s.me) (me || s.me).root.visible = true;
      return true;
    },
    ride(dt, lx, lz, me, pos, camera, cam) {
      s.me = me;
      const st = toWorld(STAND);
      pos.set(st.x, 0.03, st.z);
      me.root.position.copy(pos);
      me.root.quaternion.copy(qStall).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      me.root.visible = false;
      if (!s.camSet) {
        cam.yaw = yaw0;
        cam.pitch = 0.1;
        s.camSet = true;
      }
      let dy = cam.yaw - yaw0;
      dy = THREE.MathUtils.clamp(Math.atan2(Math.sin(dy), Math.cos(dy)), -0.7, 0.7);
      cam.yaw = yaw0 + dy;
      cam.pitch = THREE.MathUtils.clamp(cam.pitch, -0.9, 0.5);
      s.ta = [Math.round(dy * 1000) / 1000, Math.round(cam.pitch * 1000) / 1000];
      const eye = toWorld(EYE);
      const dirL = new THREE.Vector3(-Math.sin(dy) * Math.cos(cam.pitch), -Math.sin(cam.pitch), -Math.cos(dy) * Math.cos(cam.pitch));
      camera.position.copy(eye);
      camera.lookAt(eye.clone().add(dirL.applyQuaternion(qStall)));
      cross.style.display = 'block';
      if (s.phase === 'gioca' && !s.left && performance.now() > s.endAt) finish();
      return null;
    },
    placePeer(c, g) {
      if (!(g.cab >= 0)) return false;
      const st = toWorld(STAND);
      c.root.position.set(st.x, 0.03, st.z);
      c.root.quaternion.copy(qStall).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      return true;
    },
    pose() {
      return s.phase === 'fuori' ? {} : { ride: 'anelli', cab: 0, seat: 0, tg: s.tg, ts: s.tn, ta: s.ta };
    },
    update(t, dt, pos, peers) {
      peersThrows(peers);
      updateRings(dt);
      if (s.phase === 'fuori') cross.style.display = 'none';
    }
  };
}
