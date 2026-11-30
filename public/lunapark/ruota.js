// Lunapark, tappa 2: la ruota panoramica si usa davvero (docs/lunapark.md, «Ruota panoramica» e «Ruota nel gioco»).
// In fondo alla fila: 1 gettone nella gettoniera della colonnina di sinistra, i cancelletti si aprono, si sale la
// scala sulla pedana e si aspetta la cabina che arriva in basso (la ruota non si ferma: un giro in 5 minuti). Si sale,
// ci si siede su un posto libero (due panche da 4, una di fronte all'altra), ci si può alzare e camminare (la cabina
// dondola), e quando la cabina torna giù dopo un giro il gioco ti fa scendere sulla pedana.
// Misure dal modello (three: x, y, z; il mare è verso -z): mozzo a (0, 27,18, -70), cabine a 24,63 m dal mozzo, la
// cabina in basso ha il pavimento a 1,6 m, in pari con la pedana (z da -63,2 a -67,4); scala da z -60 a -63,2;
// cancelletti a z -59,88, in linea con la ringhiera del lungomare (cerniere a x ±1,02); gettoniera a x -1,25.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { createCoinSlot } from '../lobby3d/coin-slot.js?v=bfa041cf8b';
import { makeCorpo } from './corpo.js?v=6c1475327e';
import { WHEEL_TURN } from './rides.js?v=e0ea926575';

const GATE_Z = -59.88;
// la pedana arriva a 8 cm dalla punta del pavimento della cabina in basso (a filo, alla stessa quota)
const PED = { z0: -63.2, z1: -67.9, y: 1.6, half: 0.9 };
const FLOOR = -0.95; // pavimento della cabina sotto il suo centro
const SEAT_TOP = -0.43;
// posti: panca di sinistra (x -0.9) guarda verso +x, quella di destra verso -x; 4 posti lungo la cabina
const SEATS = [];
for (const side of [-1, 1]) for (const z of [-0.66, -0.22, 0.22, 0.66]) SEATS.push({ x: side * 0.9, z, yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2 });

export function makeRuota({ park, wheel, pay, notice, audio, soundOk }) {
  if (!wheel) return null;
  const gates = [park.getObjectByName('ruota_anta_sx'), park.getObjectByName('ruota_anta_dx')];
  const gateRot = gates.map(g => g?.rotation.y || 0);
  let gateOpen = 0;
  const getto = park.getObjectByName('ruota_gettoniera');
  const slot = getto ? createCoinSlot({ scene: getto }, { label: 'RUOTA' }) : null;
  // stato: fuori, pagato (cancelletti aperti, si va sulla pedana), cabina, sceso (sulla pedana dopo il giro)
  const s = { phase: 'fuori', cab: -1, seat: -1, local: new THREE.Vector3(), yaw: 0, boarded: 0, paidAt: 0, view: 'occhi' };
  const M = new THREE.Matrix4();
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const qy = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const corpo = makeCorpo();
  // suoni (in fondo al file): le sorgenti si creano al primo suono
  let snd = null;
  let lastBottom = -1;
  let gateWas = 0;

  const inCorridor = (x, z) => Math.abs(x) < PED.half && z <= GATE_Z + 0.5 && z >= PED.z1;
  const region = (x, z) => x > -14.5 && x < 14.5 && z > -90.3 && z < GATE_Z + 0.5;
  // la cabina più bassa e quanto manca perché sia davanti alla pedana
  function bottom() {
    let best = null;
    for (let k = 0; k < wheel.cabins.length; k++) {
      const p = wheel.cabins[k].c.position;
      if (!best || p.y < best.y) best = { k, y: p.y, x: p.x };
    }
    return best;
  }
  const docked = b => b && Math.abs(b.x) < 0.9 && b.y < 3.2;
  const secsToNext = () => {
    const step = WHEEL_TURN / wheel.cabins.length;
    const b = bottom();
    // se la cabina più bassa si sta avvicinando alla pedana arriva lei, se no la prossima (una ogni «step» secondi)
    const v = (2 * Math.PI * 24.63) / WHEEL_TURN;
    const d = Math.abs(b.x) / v;
    return Math.max(0, Math.round(b.x * wheelDir() < 0 ? d : step - d));
  };
  // verso in cui la cabina in basso scorre lungo x (segno)
  let lastBx = null;
  let dirSign = -1;
  const wheelDir = () => dirSign;

  function occupied(cab, peers) {
    const used = new Set();
    for (const c of peers.values()) if (c.goal?.ride === 'ruota' && c.goal.cab === cab && c.goal.seat >= 0) used.add(c.goal.seat);
    return used;
  }
  function freeSeat(cab, peers, near) {
    const used = occupied(cab, peers);
    let best = -1;
    let bd = 1e9;
    SEATS.forEach((p, i) => {
      if (used.has(i)) return;
      const d = near ? Math.hypot(p.x - near.x, p.z - near.z) : i;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }
  const cabinMatrix = k => {
    const c = wheel.cabins[k].c;
    c.updateMatrixWorld();
    return c.matrixWorld;
  };

  // persona seduta: cosce avanti e ginocchia piegate (come al cinema della Lobby)
  function seatedLocal(i) {
    const p = SEATS[i];
    return { x: p.x, y: SEAT_TOP + 0.08 - 0.66, z: p.z, yaw: p.yaw };
  }
  // mette una persona (gruppo con l'orientamento) nella cabina k, in coordinate della cabina
  function putIn(root, k, lx, ly, lz, yaw) {
    M.copy(cabinMatrix(k));
    tmp.set(lx, ly, lz).applyMatrix4(M);
    root.position.copy(tmp);
    M.decompose(new THREE.Vector3(), q, new THREE.Vector3());
    qy.setFromAxisAngle(up, yaw);
    root.quaternion.copy(q).multiply(qy);
  }

  return {
    id: 'ruota',
    // dove si può camminare: null = non è la ruota (decide main.js)
    allowed(x, z) {
      if (!region(x, z)) return null;
      if (!inCorridor(x, z)) return false;
      const atGate = z > GATE_Z - 0.35 && z < GATE_Z + 0.35;
      return !atGate || gateOpen > 0.8;
    },
    // altezza del pavimento sulla scala e sulla pedana
    ground(x, z) {
      if (!inCorridor(x, z)) return null;
      if (z > -60) return 0.05;
      if (z < PED.z0) return PED.y;
      return 0.05 + ((-60 - z) / (-60 - PED.z0)) * (PED.y - 0.05);
    },
    riding: () => s.phase === 'cabina',
    seated: () => s.phase === 'cabina' && s.seat >= 0,
    // per le prove: fa finta che il giro sia cominciato «secs» secondi fa
    _salitoDa(secs) {
      s.boarded = serverNow() - secs * 1000;
    },
    view: () => s.view,
    toggleView() {
      s.view = s.view === 'occhi' ? 'fuori' : 'occhi';
    },
    // il tasto d'azione vicino alla ruota: { label, act } o null
    action(pos, peers, cam) {
      if (s.phase === 'cabina') {
        if (s.seat >= 0) return { label: 'Alzati', act: () => this.stand() };
        return { label: 'Siediti', act: () => this.sit(peers) };
      }
      const nearSlot = Math.hypot(pos.x + 1.25, pos.z - GATE_Z - 0.4) < 1.4;
      if (s.phase === 'fuori' && nearSlot)
        return {
          label: 'Metti 1 gettone · Ruota panoramica',
          act: async () => {
            const ok = await pay('luna-ruota');
            if (!ok) return;
            s.phase = 'pagato';
            s.paidAt = performance.now();
            slot?.insert(performance.now() / 1000);
          }
        };
      if (s.phase === 'pagato' && pos.z < PED.z0 - 0.3) {
        const b = bottom();
        if (docked(b)) {
          if (freeSeat(b.k, peers) < 0) return { label: 'Cabina piena · aspetta la prossima', act: null };
          return { label: 'Sali in cabina', act: () => this.board(b.k, peers, cam) };
        }
        return { label: 'Aspetta la cabina · arriva tra ' + secsToNext() + ' s', act: null };
      }
      if (s.phase === 'pagato' && nearSlot) return { label: 'Cancelletti aperti · sali sulla pedana', act: null };
      return null;
    },
    board(k, peers, cam) {
      s.phase = 'cabina';
      s.cab = k;
      s.seat = freeSeat(k, peers);
      s.boarded = serverNow();
      s.view = 'occhi';
      corpo.reset();
      const p = SEATS[s.seat] || SEATS[0];
      s.local.set(p.x * 0.4, FLOOR, p.z);
      s.yaw = p.yaw;
      // seduti si guarda davanti a sé, verso l'altra panca e il vetro
      if (cam) {
        cam.yaw = -p.yaw;
        cam.pitch = 0.05;
      }
      notice?.('Buon giro! Un giro dura 5 minuti');
    },
    stand() {
      if (s.seat < 0) return;
      const p = SEATS[s.seat];
      s.local.set(p.x * 0.5, FLOOR, p.z);
      s.yaw = p.yaw;
      s.seat = -1;
    },
    sit(peers) {
      const i = freeSeat(s.cab, peers, s.local);
      if (i >= 0) s.seat = i;
    },
    // in cabina: input (mx, mz) già girato nella direzione della telecamera; mette te, la posizione e la telecamera
    ride(dt, mx, mz, me, pos, camera, cam, peers) {
      const k = s.cab;
      const cabin = wheel.cabins[k];
      if (s.seat < 0 && (mx || mz)) {
        const sp = 1.4 * dt;
        const nx = s.local.x + mx * sp;
        const nz = s.local.z + mz * sp;
        // il pavimento segue la capsula (blender/cabina_ruota.py): largo 1,26 m di qua e di là nella parte dritta, si
        // stringe nelle cupole; tra le panche si passa nel corridoio
        const half = z => {
          if (Math.abs(z) > 1.95) return 0; // pareti piatte alle due punte
          const t = Math.abs(z) - 1.1;
          if (t <= 0) return 1.256;
          const s = Math.cos(Math.asin(Math.min(1, t / 1.35)));
          return s <= 0.5 ? 0 : s * 1.45 * Math.cos(Math.asin(-0.5 / s));
        };
        const lim = z => (Math.abs(z) < 0.98 ? 0.55 : half(z) - 0.3);
        if (Math.abs(nx) < lim(nz)) {
          cabin.kick += -mx * 0.9; // chi si sposta di lato spinge la cabina
          s.local.x = nx;
          s.local.z = nz;
        }
        s.yaw = Math.atan2(mx, mz);
      }
      // sbilanciamento: tu e gli amici nella stessa cabina (chi sta a destra la fa pendere a destra)
      let lean = s.seat >= 0 ? SEATS[s.seat].x : s.local.x;
      for (const c of peers.values()) if (c.goal?.ride === 'ruota' && c.goal.cab === k) lean += c.goal.seat >= 0 ? (SEATS[c.goal.seat]?.x ?? 0) : c.goal.cx || 0; // posto che non c'è: 0 (M10)
      cabin.lean = THREE.MathUtils.clamp(-lean * 0.03, -0.14, 0.14);
      // te: seduto o in piedi
      if (s.seat >= 0) {
        const p = seatedLocal(s.seat);
        putIn(me.root, k, p.x, p.y, p.z, p.yaw);
        me.sit();
      } else {
        putIn(me.root, k, s.local.x, FLOOR, s.local.z, s.yaw);
        me.walk(mx || mz ? 1.4 : 0, dt);
      }
      pos.copy(me.root.position);
      // telecamera: dagli occhi o da fuori
      const eyeY = s.seat >= 0 ? SEAT_TOP + 0.75 : FLOOR + 1.56;
      const ex = s.seat >= 0 ? SEATS[s.seat].x * 0.85 : s.local.x;
      const ez = s.seat >= 0 ? SEATS[s.seat].z : s.local.z;
      tmp.set(ex, eyeY, ez).applyMatrix4(cabinMatrix(k));
      // il corpo sente la cabina: la testa (e la vista) seguono il dondolio e le spinte vere (corpo.js)
      cabinMatrix(k).decompose(new THREE.Vector3(), q, new THREE.Vector3());
      const body = s.seat >= 0 ? SEATS[s.seat].yaw : s.yaw;
      corpo.update(dt, tmp, q);
      const ln = corpo.lean(body);
      me.root.quaternion.multiply(qy.setFromEuler(new THREE.Euler(ln.pitch, 0, -ln.roll)));
      const dir = new THREE.Vector3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
      if (s.view === 'occhi') {
        me.root.visible = false;
        // la vista è girata come la cabina: se la cabina dondola, dondola anche quello che vedi
        corpo.camera(camera, tmp, q, cam.yaw + Math.PI, cam.pitch, body);
      } else {
        me.root.visible = true;
        camera.position.copy(tmp).addScaledVector(dir, 7);
        camera.lookAt(tmp);
      }
      // fine del giro: la cabina torna giù dopo un giro intero e il gioco ti fa scendere sulla pedana
      const b = bottom();
      if (serverNow() - s.boarded > (WHEEL_TURN - 25) * 1000 && b.k === k && docked(b)) {
        s.phase = 'sceso';
        s.cab = -1;
        s.seat = -1;
        me.root.visible = true;
        me.root.quaternion.identity();
        pos.set(0, PED.y, PED.z1 + 0.6);
        notice?.('Giro finito: scendi dalla pedana');
        return 'sceso';
      }
      return null;
    },
    // gli amici in cabina: messi nella loro cabina, seduti o in piedi
    placePeer(c, g, dt) {
      if (g.cab < 0 || g.cab >= wheel.cabins.length) return false;
      if (g.seat >= 0 && SEATS[g.seat]) {
        const p = seatedLocal(g.seat);
        putIn(c.root, g.cab, p.x, p.y, p.z, p.yaw);
        c.sit();
      } else {
        putIn(c.root, g.cab, g.cx || 0, FLOOR, g.cz || 0, g.yaw || 0);
        c.walk(0, dt);
      }
      return true;
    },
    pose() {
      if (s.phase === 'pagato') return { ride: 'ruota', cab: -1 };
      if (s.phase !== 'cabina') return {};
      return { ride: 'ruota', cab: s.cab, seat: s.seat, cx: s.local.x, cz: s.local.z, yaw: s.yaw };
    },
    // ogni fotogramma: cancelletti, gettoniera, fine dello stato «pagato» o «sceso» quando esci dalla fila
    update(t, dt, pos, peers) {
      const b = bottom();
      if (lastBx !== null && Math.abs(b.x - lastBx) < 2) dirSign = Math.sign(b.x - lastBx) || dirSign;
      lastBx = b.x;
      // chi ha pagato e se ne va (lontano dalla fila) perde il gettone; chi è sceso, appena esce dai cancelletti
      if (s.phase === 'pagato' && (pos.z > GATE_Z + 6 || Math.abs(pos.x) > 5)) s.phase = 'fuori';
      if (s.phase === 'sceso' && pos.z > GATE_Z + 0.7) s.phase = 'fuori';
      // i cancelletti si aprono per chi ha pagato, per chi esce, e si vedono aperti anche per gli amici che passano
      const nearGate = p => Math.abs(p.x) < 2 && Math.abs(p.z - GATE_Z) < 2.2;
      let want = (s.phase === 'pagato' || s.phase === 'sceso') && nearGate(pos);
      if (!want && pos.z < GATE_Z - 0.2 && nearGate(pos)) want = true; // da dentro si esce sempre
      for (const c of peers.values()) if (c.goal?.ride === 'ruota' && c.goal.cab === -1 && nearGate(c.root.position)) want = true;
      gateOpen = THREE.MathUtils.clamp(gateOpen + (want ? dt * 1.6 : -dt * 1.2), 0, 1);
      const e = gateOpen * gateOpen * (3 - 2 * gateOpen);
      if (gates[0]) gates[0].rotation.y = gateRot[0] + e * (Math.PI / 2);
      if (gates[1]) gates[1].rotation.y = gateRot[1] - e * (Math.PI / 2);
      slot?.update(t, s.phase === 'pagato', false);
      suoni(dt, b);
    }
  };

  // ---------- suoni (sintetici, ognuno alla sua sorgente; richiesta del proprietario) ----------
  // - il motore: le ruote motrici in fondo al cerchio, vicino alla pedana (come la ruota di Londra): ronzio basso del
  //   motore elettrico, il sibilo degli ingranaggi e il rotolare delle gomme sul cerchio;
  // - le cabine: un cigolio dei perni quando dondolano (più spesso quanto più dondolano), dalla cabina;
  // - davanti alla pedana: il «tunc» delle guide quando ogni cabina passa in basso;
  // - i cancelletti: lo scatto della serratura quando si aprono e quando si chiudono.
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  function noiseBuf(a) {
    if (!snd.noise) {
      snd.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const d = snd.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return snd.noise;
  }
  function panner(a, p, ref = 4) {
    const n = a.createPanner();
    n.panningModel = 'equalpower';
    n.distanceModel = 'inverse';
    n.refDistance = ref;
    n.rolloffFactor = 1; // −6 dB ogni volta che la distanza raddoppia
    n.positionX.value = p.x;
    n.positionY.value = p.y;
    n.positionZ.value = p.z;
    n.connect(a.destination);
    return n;
  }
  function setup(a) {
    snd = { a, noise: null };
    // le ruote motrici in fondo al cerchio (il cerchio è largo 45 m, il mozzo a 27 m)
    const drive = wheel.hub.clone().add(new THREE.Vector3(0, -22.5, 0));
    const out = a.createGain(); // volume generale: a zero quando i suoni sono spenti
    out.connect(panner(a, drive, 5));
    snd.master = out;
    const hum = a.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.value = 50;
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 220;
    const hg = a.createGain();
    hg.gain.value = 0.035;
    hum.connect(lp).connect(hg).connect(out);
    hum.start();
    // il sibilo degli ingranaggi, che oscilla piano
    const whine = a.createOscillator();
    whine.frequency.value = 310;
    const wob = a.createOscillator();
    wob.frequency.value = 0.3;
    const wd = a.createGain();
    wd.gain.value = 6;
    wob.connect(wd).connect(whine.frequency);
    const wg = a.createGain();
    wg.gain.value = 0.006;
    whine.connect(wg).connect(out);
    whine.start();
    wob.start();
    // le gomme sul cerchio: un rombo sordo
    const roll = a.createBufferSource();
    roll.buffer = noiseBuf(a);
    roll.loop = true;
    const rl = a.createBiquadFilter();
    rl.type = 'lowpass';
    rl.frequency.value = 140;
    const rg = a.createGain();
    rg.gain.value = 0.09;
    roll.connect(rl).connect(rg).connect(out);
    roll.start();
  }
  function shot(p, kind, level = 1) {
    const a = snd.a;
    const out = panner(a, p, kind === 'cigolio' ? 3 : 4);
    const t0 = a.currentTime;
    if (kind === 'cigolio') {
      // il perno che cigola: un tono acuto e ruvido che scivola
      const o = a.createOscillator();
      o.type = 'sawtooth';
      const f0 = 700 + Math.random() * 500;
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.linearRampToValueAtTime(f0 * (0.8 + Math.random() * 0.5), t0 + 0.35);
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 3;
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.03 * level, t0 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(bp).connect(g).connect(out);
      o.start(t0);
      o.stop(t0 + 0.45);
      return;
    }
    const n = a.createBufferSource();
    n.buffer = noiseBuf(a);
    const f = a.createBiquadFilter();
    const g = a.createGain();
    if (kind === 'guida') {
      // le rotelle della guida: un «tunc» metallico sordo
      f.type = 'bandpass';
      f.frequency.value = 380;
      f.Q.value = 2;
      g.gain.setValueAtTime(0.25 * level, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      const o = a.createOscillator();
      o.frequency.setValueAtTime(140, t0);
      o.frequency.exponentialRampToValueAtTime(90, t0 + 0.15);
      const og = a.createGain();
      og.gain.setValueAtTime(0.08 * level, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.connect(og).connect(out);
      o.start(t0);
      o.stop(t0 + 0.2);
    } else {
      // la serratura del cancelletto: uno scatto secco
      f.type = 'highpass';
      f.frequency.value = 2500;
      g.gain.setValueAtTime(0.2 * level, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
    }
    n.connect(f).connect(g).connect(out);
    n.start(t0, Math.random());
    n.stop(t0 + 0.25);
  }
  function suoni(dt, b) {
    const a = ctx();
    if (!a) {
      if (snd) snd.master.gain.value = 0; // suoni spenti: tace anche il motore
      return;
    }
    if (!snd || snd.a !== a) setup(a);
    snd.master.gain.value = 1;
    // una cabina nuova arriva in basso davanti alla pedana
    if (b && b.k !== lastBottom && docked(b)) {
      if (lastBottom !== -1) shot(wheel.cabins[b.k].c.position, 'guida');
      lastBottom = b.k;
    }
    // cigolii: più spessi quando la cabina dondola
    for (const k of wheel.cabins) {
      const sw = Math.abs(k.v);
      if (sw > 0.01 && Math.random() < dt * Math.min(3, sw * 40)) shot(k.c.position, 'cigolio', Math.min(1, sw * 15));
    }
    // i cancelletti: scatto quando cominciano ad aprirsi e quando si chiudono
    if (gateWas === 0 && gateOpen > 0) shot(new THREE.Vector3(0, 1, GATE_Z), 'scatto');
    if (gateWas > 0 && gateOpen === 0) shot(new THREE.Vector3(0, 1, GATE_Z), 'scatto', 0.7);
    gateWas = gateOpen;
  }
}
