// Lunapark, tappa 6: la pesca delle paperelle (docs/lunapark.md, «Chioschi del cibo e giochi a premio»).
// Regole scelte da Claude su delega del proprietario (29 novembre, «vai tu»): 1 gettone = 3 tentativi con la canna; si
// guarda la vasca dall'alto, l'amo segue il mirino sull'acqua (mouse, dito o tasti) e «Pesca» (E, clic o il tasto)
// prende la paperella che sta sotto l'amo; la paperella sale, si gira e mostra il fondo: in ogni partita due paperelle
// a caso hanno la stella sotto. Chi pesca una stella vince 5 gettoni (nel vassoio della macchinetta del cambio). Poi la
// paperella torna in acqua. Una persona alla volta alla vasca.
// Misure dal modello (in Blender (x, y, z) → nella bancarella (x, z, -y)): acqua a 1,15 m, vasca ovale col centro a
// z -1,25 (1,6 × 0,7 m di raggio), le paperelle girano attorno all'isola (rides.js).
import * as THREE from 'three';
import { sorgente, registraProva } from './sorgenti.js?v=479b3c37c3';

const WATER_Y = 1.15;
const C_Z = -1.25;
const RX = 1.5;
const RZ = 0.62;
const TRIES = 3;
const CATCH = 0.11; // quanto vicino l'amo al centro della paperella

export function makePesca({ park, pay, win, notice, audio, soundOk }) {
  const stall = park.getObjectByName('gioco_pesca_paperelle');
  if (!stall) return null;
  stall.updateWorldMatrix(true, true);
  const M = stall.matrixWorld.clone();
  const Minv = M.clone().invert();
  const qStall = stall.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(qStall);
  const yaw0 = Math.atan2(fwd.x, fwd.z);
  const toWorld = v => v.clone().applyMatrix4(M);
  const toLocal = v => v.clone().applyMatrix4(Minv);
  const ducks = [];
  for (let i = 1; i <= 16; i++) {
    const d = park.getObjectByName('gioco_paperella_' + String(i).padStart(2, '0'));
    if (d) ducks.push(d);
  }
  const STAND = new THREE.Vector3(0, 0, 0.85);
  const EYE = new THREE.Vector3(0, 2.05, 0.45); // sporti sul banco, sopra la vasca

  // ---------- suoni ----------
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  // prova d'ascolto (pagina di ascolto locale): tuffo dell'amo, paperella, stella
  registraProva('pesca-colpo', () => {
    const p = toWorld(new THREE.Vector3(0, WATER_Y, C_Z)); // la vasca
    play('splash', p);
    setTimeout(() => play('quack', p), 600);
    setTimeout(() => play('stella', p), 1200);
  });
  function play(kind, p) {
    const a = ctx();
    if (!a) return;
    const out = sorgente(a, 'pesca-colpo', p); // motore unico dei suoni del parco (sorgenti.js)
    const t0 = a.currentTime;
    const n = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = n;
    const f = a.createBiquadFilter();
    const g = a.createGain();
    if (kind === 'splash') {
      f.type = 'bandpass';
      f.frequency.value = 1100;
      f.Q.value = 0.6;
      g.gain.setValueAtTime(0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
    } else {
      // «quack»: un tono nasale che scende
      const o = a.createOscillator();
      const og = a.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(kind === 'stella' ? 520 : 380, t0);
      o.frequency.exponentialRampToValueAtTime(kind === 'stella' ? 880 : 260, t0 + 0.18);
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.08, t0 + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      const lp = a.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 1200;
      lp.Q.value = 2;
      o.connect(lp).connect(og).connect(out);
      o.start(t0);
      o.stop(t0 + 0.25);
      return;
    }
    src.connect(f).connect(g).connect(out);
    src.start(t0);
    src.stop(t0 + 0.4);
  }

  // ---------- l'amo, la lenza e la canna ----------
  const amo = new THREE.Group();
  {
    const rosso = new THREE.MeshStandardMaterial({ color: '#e02030', roughness: 0.5 });
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 8, 20), rosso);
    anello.rotation.x = Math.PI / 2;
    const gancio = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 12, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.9, roughness: 0.3 }));
    gancio.position.y = -0.03;
    amo.add(anello, gancio);
  }
  amo.visible = false;
  stall.add(amo);
  const lenzaGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const lenza = new THREE.Line(lenzaGeo, new THREE.LineBasicMaterial({ color: '#f4f4f4' }));
  lenza.visible = false;
  park.parent?.add(lenza);
  const canna = new THREE.Group();
  {
    const legno = new THREE.MeshStandardMaterial({ color: '#a8743c', roughness: 0.7 });
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.012, 1.1, 8), legno);
    c.rotation.x = Math.PI / 2;
    c.position.z = -0.55;
    canna.add(c);
  }
  canna.visible = false;
  park.parent?.add(canna);
  // la stella sotto le paperelle vincenti (si vede quando si gira)
  const stellaTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(64, 64, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f2b705';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 24 : 56;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    g.fill();
    return new THREE.CanvasTexture(cv);
  })();
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ map: stellaTex, toneMapped: false }));
  fondo.visible = false;
  const fondoVuoto = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshStandardMaterial({ color: '#f2f2f2' }));
  fondoVuoto.visible = false;
  const cross = document.createElement('div');
  cross.style.cssText =
    'position:fixed;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border:2px solid rgba(255,255,255,.8);border-radius:50%;pointer-events:none;display:none';
  document.body.append(cross);

  // ---------- la partita ----------
  const s = { phase: 'fuori', tries: 0, stelle: [], hook: new THREE.Vector3(0, WATER_Y, C_Z), preso: null, presoT: 0, presa: 0, camSet: false, vinto: false };
  const busy = peers => [...peers.values()].find(c => c.goal?.ride === 'pesca' && c.goal.cab >= 0);
  const near = pos => {
    const p = toLocal(new THREE.Vector3(pos.x, 0, pos.z));
    return Math.abs(p.x) < 1.2 && p.z > 0.3 && p.z < 1.6;
  };
  function start() {
    s.phase = 'gioca';
    s.tries = TRIES;
    s.vinto = false;
    s.camSet = false;
    // due paperelle vincenti, a caso
    const idx = ducks.map((d, i) => i).sort(() => Math.random() - 0.5);
    s.stelle = idx.slice(0, 2);
    notice?.('3 tentativi: pesca una paperella con la stella sotto');
  }
  function pesca() {
    if (s.phase !== 'gioca' || s.tries <= 0 || s.preso != null) return;
    s.tries--;
    // la paperella più vicina all'amo
    let best = -1;
    let bd = CATCH;
    ducks.forEach((d, i) => {
      const dd = Math.hypot(d.position.x - s.hook.x, d.position.z - s.hook.z);
      if (dd < bd) {
        bd = dd;
        best = i;
      }
    });
    if (best < 0) {
      play('splash', toWorld(s.hook));
      notice?.('Mancata! ' + (s.tries ? 'Ancora ' + s.tries + (s.tries === 1 ? ' tentativo' : ' tentativi') : 'Niente da fare'));
      if (!s.tries) s.phase = 'finito';
      return;
    }
    const d = ducks[best];
    d.userData.preso = true;
    s.preso = best;
    s.presoT = 0;
    s.from = d.position.clone();
    s.fromQ = d.quaternion.clone();
    play('quack', toWorld(d.position));
  }
  function updatePreso(dt) {
    if (s.preso == null) return;
    const d = ducks[s.preso];
    s.presoT += dt;
    const t = s.presoT;
    const stella = s.stelle.includes(s.preso);
    // sale davanti a te (1 s), si gira e mostra il fondo (1,5 s), poi torna in acqua (0,8 s)
    const up = new THREE.Vector3(0, 1.62, -0.05);
    if (t < 1) {
      const k = t * t * (3 - 2 * t);
      d.position.lerpVectors(s.from, up, k);
      d.position.y += Math.sin(k * Math.PI) * 0.15;
    } else if (t < 2.5) {
      d.position.copy(up);
      const k = Math.min(1, (t - 1) / 0.4);
      d.quaternion.copy(s.fromQ).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI * 0.75 * k));
      const f = stella ? fondo : fondoVuoto;
      if (!f.parent) d.add(f);
      f.position.set(0, -0.001, 0);
      f.rotation.x = Math.PI / 2;
      f.visible = k > 0.5;
      if (k >= 1 && !s.letto) {
        s.letto = true;
        if (stella) {
          s.vinto = true;
          play('stella', toWorld(up));
          win('luna-pesca');
          notice?.('La stella! 5 gettoni nel vassoio della macchinetta del cambio');
        } else notice?.('Niente stella' + (s.tries ? ': ancora ' + s.tries + (s.tries === 1 ? ' tentativo' : ' tentativi') : ''));
      }
    } else if (t < 3.3) {
      const k = (t - 2.5) / 0.8;
      d.position.lerpVectors(up, s.from, k * k);
      d.quaternion.slerpQuaternions(d.quaternion, s.fromQ, Math.min(1, k * 2));
    } else {
      fondo.visible = fondoVuoto.visible = false;
      fondo.removeFromParent();
      fondoVuoto.removeFromParent();
      d.quaternion.copy(s.fromQ);
      d.userData.preso = false;
      s.preso = null;
      s.letto = false;
      play('splash', toWorld(s.from));
      if (!s.tries || s.vinto) s.phase = 'finito';
    }
  }
  function leave(me) {
    s.phase = 'fuori';
    amo.visible = lenza.visible = canna.visible = false;
    cross.style.display = 'none';
    if (me) me.root.visible = true;
  }

  return {
    id: 'pesca',
    allowed: () => null,
    ground: () => null,
    riding: () => s.phase !== 'fuori',
    seated: () => s.phase !== 'fuori',
    click: () => pesca(),
    _prova: () => ({ s, ducks, pesca }),
    action(pos, peers) {
      if (s.phase === 'gioca') {
        if (s.preso != null) return { label: 'Vediamo sotto…', act: null };
        return { label: 'Pesca · ' + s.tries + (s.tries === 1 ? ' tentativo' : ' tentativi'), act: pesca };
      }
      if (s.phase === 'finito')
        return {
          label: 'Gioca ancora · 1 gettone',
          act: async () => {
            if (await pay('luna-pesca')) start();
          }
        };
      if (!near(pos)) return null;
      const other = busy(peers);
      if (other) return { label: 'Aspetta: sta pescando ' + (other.name || 'un amico'), act: null };
      return {
        label: 'Pesca delle paperelle · 1 gettone',
        act: async () => {
          if (busy(peers) || !(await pay('luna-pesca'))) return;
          start();
        }
      };
    },
    // Esc (o «Scendi» sul telefono): come «Lascia la canna» (non mentre si guarda sotto la paperella presa)
    scendi(me) {
      if (s.phase === 'fuori' || s.preso != null) return false;
      leave(me || s.me);
      return true;
    },
    action2() {
      if (s.phase !== 'fuori' && s.preso == null) return { label: 'Lascia la canna', act: () => leave(s.me) };
      return null;
    },
    // alla vasca: si guarda dall'alto, l'amo va dove guardi (sull'acqua, dentro la vasca)
    ride(dt, lx, lz, me, pos, camera, cam) {
      s.me = me;
      const st = toWorld(STAND);
      pos.set(st.x, 0.03, st.z);
      me.root.position.copy(pos);
      me.root.quaternion.copy(qStall).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      me.root.visible = false;
      if (!s.camSet) {
        cam.yaw = yaw0;
        cam.pitch = 0.64; // sulle paperelle che passano davanti
        s.camSet = true;
      }
      let dy = cam.yaw - yaw0;
      dy = THREE.MathUtils.clamp(Math.atan2(Math.sin(dy), Math.cos(dy)), -0.75, 0.75);
      cam.yaw = yaw0 + dy;
      cam.pitch = THREE.MathUtils.clamp(cam.pitch, 0.3, 1.2);
      const eye = toWorld(EYE);
      const dirL = new THREE.Vector3(-Math.sin(dy) * Math.cos(cam.pitch), -Math.sin(cam.pitch), -Math.cos(dy) * Math.cos(cam.pitch));
      camera.position.copy(eye);
      camera.lookAt(eye.clone().add(dirL.clone().applyQuaternion(qStall)));
      // dove il mirino tocca l'acqua (nella vasca ovale)
      if (dirL.y < -0.01) {
        const k = (WATER_Y - EYE.y) / dirL.y;
        const hx = EYE.x + dirL.x * k;
        const hz = EYE.z + dirL.z * k;
        const e = Math.hypot(hx / RX, (hz - C_Z) / RZ);
        const f = e > 1 ? 1 / e : 1;
        s.hook.set(hx * f, WATER_Y + 0.02 + Math.sin(performance.now() / 300) * 0.006, C_Z + (hz - C_Z) * f);
      }
      amo.visible = s.preso == null;
      amo.position.copy(s.hook);
      // la canna in mano, in basso a destra, e la lenza dalla punta all'amo
      canna.visible = true;
      canna.position.copy(eye).addScaledVector(dirL.clone().applyQuaternion(qStall), 0.2);
      canna.lookAt(toWorld(s.hook.clone().add(new THREE.Vector3(0, 0.6, 0))));
      canna.translateX(-0.14);
      canna.translateY(-0.1);
      const tip = new THREE.Vector3(0, 0, -1.1).applyMatrix4(canna.matrixWorld);
      canna.updateMatrixWorld();
      tip.set(0, 0, -1.1).applyMatrix4(canna.matrixWorld);
      lenza.geometry.setFromPoints([tip, toWorld(s.preso == null ? s.hook : ducks[s.preso].position)]);
      lenza.visible = true;
      cross.style.display = 'block';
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
      return s.phase === 'fuori' ? {} : { ride: 'pesca', cab: 0, seat: 0 };
    },
    update(t, dt) {
      updatePreso(dt);
      if (s.phase === 'fuori') {
        amo.visible = lenza.visible = canna.visible = false;
        cross.style.display = 'none';
      }
    }
  };
}
