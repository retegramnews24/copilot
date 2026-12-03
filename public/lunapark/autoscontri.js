// Lunapark, tappa 5: gli autoscontri si usano davvero (docs/lunapark.md, «Autoscontri», con lo studio della fisica).
// Scelte del proprietario: 8 macchinine a due posti (guida chi sta al volante), solo persone (le libere restano ferme
// al loro posto), 1 gettone e cancelletti, un giro di 3 minuti con la corrente attaccata, poi la corrente si stacca;
// ogni urto vale punti (da dietro 3, di lato 2, di fronte 1, a chi colpisce), classifica a fine giro e 5 gettoni a chi
// ha più punti se in pista erano almeno in due.
// Fisica (valori dello studio, blender/autoscontri_studio.py): corpo rigido in piano, ruota motrice davanti che gira
// con lo sterzo fino a 80°, ruote dietro che slittano di lato, paraurti di gomma come due cerchi (molla e smorzatore
// con attrito). La tua macchinina la calcola il tuo telefono; quelle degli amici arrivano dalla posa (posizione e
// velocità, mandate 5 volte al secondo) e si portano avanti nel tempo; negli urti con loro senti la tua parte.
// Misure (three: x, y, z; in Blender (x, y, z) diventa (x, z, -y)): piastra x -56..-16, z 18..42 a 0,32 m, pedana
// x -57,9..-14,1 alta 0,3 m, cancelletti a x -11,8 (z 23,98-26,02), gettoniera a (-11,59, 26,25); macchinine con il
// davanti verso +z del modello, volante a (-0,3, 1, 0,03), asta fino alla rete (0, 3,95, -0,96); tutte e 8 ferme in
// fila sul lato dell'ingresso (x -18,3), scelta del proprietario.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { createCoinSlot } from '../personaggio/gettoniera.js?v=48d47ba852';
import { makeCorpo } from './corpo.js?v=6c1475327e';
import { sorgente, registraProva, provaContinua } from './sorgenti.js?v=6b7424c388';

// ---------- valori dello studio ----------
const M = 220 + 75; // macchinina + chi guida (kg)
// macchinine ingrandite del 30% per stare in scala col personaggio (richiesta del proprietario): misure, paraurti,
// ruote, sedile e occhi qui sotto sono già ×1,3; l'asta arriva sempre alla rete
const LEN = 1.95 * 1.3;
const WID = 1.25 * 1.3;
const IZ = (M * (LEN * LEN + WID * WID)) / 12;
const M0 = 220; // macchinina vuota (kg)
const IZ0 = (M0 * (LEN * LEN + WID * WID)) / 12;
const G = 9.81;
// il doppio della velocità di prima (richiesta del proprietario), circa 23 km/h. Motore elettrico (richiesta del
// proprietario: «l'accelerazione è quasi immediata»): tutta la coppia da fermo, spinta piena 1100 N (≈ 3,4 m/s² con
// una persona) fino a 0,6 m/s dalla velocità massima, poi cala fino a zero; da 0 a 23 km/h in circa 2 s
const F_MAX = 1100; // spinta piena (N)
const V_MOT = 6.45; // il motore non spinge più (m/s)
const V_KNEE = 0.6; // sotto V_MOT di quanto la spinta comincia a calare (m/s)
const CRR = 0.03;
const MU_LAT = 0.35;
const C_LAT = 2500;
const X_FRONT = 0.55 * 1.3;
const X_REAR = -0.55 * 1.3;
const R_CIRC = 0.62 * 1.3;
const C_OFF = 0.355 * 1.3;
const K_BUMP = 60000;
const E_BUMP = 0.65;
const MU_BUMP = 0.5;
const STEER = 1.4; // 80° di ruota
const TILT = 0.0052; // 0,3° di inclinazione per m/s² (scossone)
const ZETA = -Math.log(E_BUMP) / Math.sqrt(Math.PI ** 2 + Math.log(E_BUMP) ** 2);
const AX0 = -56;
const AX1 = -16;
const AZ0 = 18;
const AZ1 = 42;
const CAR_Y = 0.3;
// giro: 180 s di corrente. Senza nessuno in pista la corrente è staccata (scelta del proprietario: le giostre vuote
// non girano, tranne ruota e montagne russe); chi sale per primo fissa l'ora della partenza, 15 s dopo, e la manda
// nella posa (dep): tutti usano la più vecchia, così la corrente si attacca per tutti insieme.
const RUN = 180;
const WAIT = 15;
const GATE = { x: -11.8, z: 25 };
const SLOT = { x: -10.9, z: 26.25 };
const EXIT = { x: -13.1, z: 25 };
// dove va l'origine (i piedi) del personaggio seduto al volante, nel modello: la seduta del sedile a guscio sta a
// circa 0,65 m (macchinina ×1,3) e da seduto il bacino è 0,58 m sopra l'origine (come al calcinculo)
const SEAT = new THREE.Vector3(-0.3, 0.07, -0.55);
const EYE = new THREE.Vector3(-0.3, 1.35, -0.63);
const POLE_TIP = new THREE.Vector3(0, 3.95, -0.96);
const POINTS = { dietro: 3, fianco: 2, davanti: 1 };


export function makeAutoscontri({ park, pay, win, notice, audio, soundOk, myId }) {
  const cars = [];
  for (let i = 1; i <= 8; i++) {
    const o = park.getObjectByName('autoscontri_auto_' + i);
    if (!o) return null;
    const v = park.getObjectByName('autoscontri_volante_' + i);
    cars.push({ o, v, vq: v ? v.quaternion.clone() : null, home: { x: o.position.x, z: o.position.z, th: o.rotation.y } });
  }
  const gates = [park.getObjectByName('autoscontri_anta_sx'), park.getObjectByName('autoscontri_anta_dx')];
  const gateRot = gates.map(g => g?.rotation.y || 0);
  let gateOpen = 0;
  const getto = park.getObjectByName('autoscontri_gettoniera');
  const slot = getto ? createCoinSlot({ scene: getto }, { label: 'AUTOSCONTRI' }) : null;
  const corpo = makeCorpo();
  const s = { phase: 'fuori', car: -1, ride: -1, pt: 0, eyes: true, camSet: false, lastHit: new Map(), steer: 0, gas: 0 };
  // la tua macchinina: stato della fisica
  const me = { x: 0, z: 0, th: 0, vx: 0, vz: 0, w: 0, ax: 0, az: 0, pitch: 0, roll: 0 };
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  // asse del piantone (la normale del volante nel modello): verso chi guida e in su di 28°
  const steerAxis = new THREE.Vector3(0, Math.sin(0.49), -Math.cos(0.49));

  const inRegion = (x, z) => x > -58.6 && x < -11.0 && z > 15.4 && z < 44.6;
  const inGate = (x, z) => Math.abs(z - GATE.z) < 0.95 && x > GATE.x - 0.5 && x < GATE.x + 0.4;
  const onPedana = (x, z) => x > -57.92 && x < -14.08 && z > 16.08 && z < 43.92;
  const fwdOf = th => [Math.sin(th), Math.cos(th)];
  const circles = (x, z, th) => {
    const [fx, fz] = fwdOf(th);
    return [
      [x + fx * C_OFF, z + fz * C_OFF],
      [x - fx * C_OFF, z - fz * C_OFF]
    ];
  };
  // gli amici al volante (cab = la macchinina che guidano)
  const takenBy = peers => {
    const m = new Map();
    for (const c of peers.values()) if (c.goal?.ride === 'autoscontri' && c.goal.cab >= 0) m.set(c.goal.cab, c);
    return m;
  };
  // gli amici scesi a piedi durante il giro: la macchinina resta loro (res) finché dura il giro (scelta del
  // proprietario, 2 dicembre 2026: «resta tua, puoi risalire»)
  const reservedBy = peers => {
    const m = new Map();
    for (const c of peers.values()) if (c.goal?.ride === 'autoscontri' && c.goal.res >= 0) m.set(c.goal.res, c);
    return m;
  };
  // nel giro: al volante o scesi a piedi con la macchinina tenuta
  const inGiro = peers => [...peers.values()].filter(c => c.goal?.ride === 'autoscontri' && (c.goal.cab >= 0 || c.goal.res >= 0));
  const mineInGiro = () => s.phase === 'guida' || s.phase === 'apiedi';
  // il giro di adesso: la partenza più vecchia tra la tua e quella degli amici in pista (quelle finite non contano)
  const run = { dep: 0, on: false };
  function giro(peers) {
    const now = serverNow();
    let dep = 0;
    const list = mineInGiro() && s.dep ? [s.dep] : [];
    for (const c of inGiro(peers)) if (Number.isFinite(c.goal.dep) && c.goal.dep > 0) list.push(c.goal.dep);
    for (const d of list) if (now < d + RUN * 1000 && (!dep || d < dep)) dep = d;
    run.dep = dep;
    run.on = !!dep && now >= dep && now < dep + RUN * 1000;
    return run;
  }
  const powered = () => run.on;

  // ---------- suoni (sintetici, come i passi: niente file) ----------
  let noise = null;
  let motor = null;
  let amb = null; // rete, motori degli altri, stridio delle gomme (ambiente)
  const pairHit = new Map(); // urti tra le altre macchinine: l'ultima volta per coppia
  function ctx() {
    const a = audio();
    return a?.state === 'running' && soundOk() ? a : null;
  }
  function noiseBuf(a) {
    if (!noise) {
      noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.5), a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noise;
  }
  // un suono in un punto del parco (cala con la distanza)
  // (motore unico dei suoni del parco: sorgenti.js)
  function at(a, x, y, z, id, fissa = false) {
    return sorgente(a, id, [x, y, z], { fissa });
  }
  function burst(a, out, freq, q, decay, lvl, type = 'bandpass', delay = 0) {
    const src = a.createBufferSource();
    const f = a.createBiquadFilter();
    const g = a.createGain();
    const t0 = a.currentTime + delay;
    src.buffer = noiseBuf(a);
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(lvl, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    src.connect(f).connect(g).connect(out);
    src.start(t0, Math.random() * 0.2);
    src.stop(t0 + decay + 0.05);
  }
  function tone(a, out, hz, end, decay, lvl, type = 'sine', delay = 0) {
    const o = a.createOscillator();
    const g = a.createGain();
    const t0 = a.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(hz, t0);
    o.frequency.exponentialRampToValueAtTime(end, t0 + decay);
    g.gain.setValueAtTime(lvl, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + decay + 0.05);
  }
  // urto: tonfo di gomma (più forte e più basso con il colpo) e il «clang» dell'asta che vibra
  function soundHit(dv, x, z) {
    const a = ctx();
    if (!a) return;
    const k = Math.min(1, dv / 3);
    const out = at(a, x, 0.8, z, 'autoscontri-urto');
    burst(a, out, 140 - 50 * k, 0.9, 0.18 + 0.1 * k, 0.5 + 1.2 * k, 'lowpass');
    tone(a, out, 95 - 30 * k, 45, 0.16 + 0.08 * k, 0.4 + 0.9 * k);
    tone(a, out, 620 + Math.random() * 80, 560, 0.35, 0.05 + 0.12 * k, 'triangle', 0.02);
    burst(a, at(a, x, 4.2, z, 'autoscontri-scintille'), 4200, 2, 0.12, 0.2 + 0.4 * k, 'highpass', 0.01); // scintille sulla rete
  }
  // crepitio dell'asta sulla rete
  function soundSpark(x, z, lvl) {
    const a = ctx();
    if (!a) return;
    const out = at(a, x, 4.2, z, 'autoscontri-crepitio');
    for (let i = 0; i < 3; i++) burst(a, out, 3000 + Math.random() * 3000, 3, 0.03 + Math.random() * 0.03, lvl, 'highpass', i * 0.03 * Math.random());
  }
  // campanello quando la corrente si attacca e si stacca, dal centro della pista (where: per la prova d'ascolto)
  function soundBell(on, where = null) {
    const a = ctx();
    if (!a) return;
    const out = where
      ? at(a, where.x, where.y, where.z, 'autoscontri-campanello')
      : at(a, -36, 5, 30, 'autoscontri-campanello');
    for (let i = 0; i < (on ? 6 : 3); i++) {
      tone(a, out, on ? 880 : 660, on ? 870 : 640, 0.22, 0.35, 'square', i * 0.25);
      tone(a, out, on ? 1320 : 990, on ? 1300 : 960, 0.2, 0.12, 'square', i * 0.25);
    }
  }
  // prove d'ascolto (pagina di ascolto locale): urto, scintille, crepitio dell'asta, campanello, motore di una macchinina
  // (dal centro della pista)
  const PISTA = { x: -36, y: 0.8, z: 30 };
  registraProva('autoscontri-urto', () => soundHit(2.5, PISTA.x, PISTA.z));
  registraProva('autoscontri-scintille', a =>
    burst(a, at(a, PISTA.x, 4.2, PISTA.z, 'autoscontri-scintille'), 4200, 2, 0.12, 0.6, 'highpass')
  );
  registraProva('autoscontri-crepitio', () => {
    for (let i = 0; i < 6; i++) setTimeout(() => soundSpark(PISTA.x, PISTA.z, 0.15), i * 180);
  });
  registraProva('autoscontri-campanello', () => soundBell(true));
  registraProva('autoscontri-motore', a =>
    provaContinua(a, 'autoscontri-motore', PISTA, (a, out) => {
      const m = a.createOscillator();
      m.type = 'sawtooth';
      m.frequency.value = 100;
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 650;
      const g = a.createGain();
      g.gain.value = 0.04;
      m.connect(f).connect(g).connect(out);
      m.start();
      return [m];
    })
  );
  // Il resto della pista (richiesta del proprietario: «aggiungi i suoni delle giostre agli autoscontri»):
  // - la rete elettrica sotto tensione: il ronzio del trasformatore dal centro della rete, con qualche scoppiettio;
  // - il motore di ogni altra macchinina che si muove (amici e libere spinte), dalla sua posizione;
  // - lo stridio delle gomme della tua quando slitta di lato;
  // - gli urti tra le altre macchinine (amici tra loro, libere spinte), che il loro telefono calcola: si sentono qui
  //   quando le loro paraurti si toccano avvicinandosi.
  function ambience(dt, peers) {
    const a = ctx();
    if (!a) {
      if (amb) {
        amb.skid.gain.value = 0;
        for (const m of amb.mot) m.g.gain.value = 0;
      }
      return;
    }
    if (!amb || amb.a !== a) {
      amb = { a, mot: [] };
      // il ronzio della rete elettrica (con lo scoppiettio a caso) è stato tolto (richiesta del proprietario, piano dei
      // suoni: «i suoni logorroici devono essere tolti»)
      // lo stridio: rumore stretto e acuto, che segue la tua macchinina (senza posizione: sei tu)
      const n = a.createBufferSource();
      n.buffer = noiseBuf(a);
      n.loop = true;
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2300;
      bp.Q.value = 6;
      amb.skid = a.createGain();
      amb.skid.gain.value = 0;
      n.connect(bp).connect(amb.skid).connect(a.destination);
      n.start();
      // un motore per macchinina, con la sua posizione
      for (let i = 0; i < cars.length; i++) {
        const out = at(a, cars[i].home.x, 0.6, cars[i].home.z, 'autoscontri-motore', true);
        const m = a.createOscillator();
        m.type = 'sawtooth';
        const f = a.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 500;
        const g = a.createGain();
        g.gain.value = 0;
        m.connect(f).connect(g).connect(out);
        m.start();
        amb.mot.push({ o: m, f, g, out });
      }
    }
    const now = a.currentTime;
    const on = powered();
    // le altre macchinine: posizione e velocità (amici dalla posa, libere dalla fisica)
    const used = takenBy(peers);
    const list = [];
    cars.forEach((c, i) => {
      if (i === s.car) return;
      const p = used.get(i);
      const v = p?.carState || free[i];
      list.push({ i, x: c.o.position.x, z: c.o.position.z, vx: v.vx || 0, vz: v.vz || 0 });
    });
    for (const k of list) {
      const m = amb.mot[k.i];
      const sp = Math.hypot(k.vx, k.vz);
      m.out.positionX.setTargetAtTime(k.x, now, 0.05);
      m.out.positionZ.setTargetAtTime(k.z, now, 0.05);
      m.o.frequency.setTargetAtTime(55 + 70 * (sp / 4.8), now, 0.1);
      m.f.frequency.setTargetAtTime(300 + 500 * (sp / 4.8), now, 0.1);
      m.g.gain.setTargetAtTime(on && sp > 0.08 ? 0.02 + 0.03 * Math.min(1, sp / 5) : 0, now, 0.15);
    }
    if (s.car >= 0) amb.mot[s.car].g.gain.setTargetAtTime(0, now, 0.1); // la tua la fa motorSound
    // lo stridio: quanto la tua va di lato
    let skid = 0;
    if (s.phase === 'guida') {
      const [fx, fz] = fwdOf(me.th);
      const lat = Math.abs(me.vx * -fz + me.vz * fx);
      skid = lat > 0.9 ? Math.min(1, (lat - 0.9) / 2) : 0;
    }
    amb.skid.gain.setTargetAtTime(0.05 * skid, now, 0.08);
    // urti tra le altre: centri più vicini della lunghezza della macchinina mentre si avvicinano
    const t = performance.now();
    for (let x = 0; x < list.length; x++)
      for (let y = x + 1; y < list.length; y++) {
        const A = list[x];
        const B = list[y];
        const dx = B.x - A.x;
        const dz = B.z - A.z;
        const d = Math.hypot(dx, dz);
        if (d > LEN * 0.95 || d < 1e-3) continue;
        const close = -((B.vx - A.vx) * dx + (B.vz - A.vz) * dz) / d;
        const key = A.i * 8 + B.i;
        if (close < 0.4 || t - (pairHit.get(key) || 0) < 600) continue;
        pairHit.set(key, t);
        soundHit(close * 0.9, (A.x + B.x) / 2, (A.z + B.z) / 2);
        sparks(cars[A.i], 4, true);
      }
  }
  // ronzio del motore della tua macchinina: sale con la velocità
  function motorSound(speed, gas) {
    const a = ctx();
    if (!a) {
      if (motor) motor.g.gain.value = 0;
      return;
    }
    if (!motor) {
      const o = a.createOscillator();
      o.type = 'sawtooth';
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 600;
      const g = a.createGain();
      g.gain.value = 0;
      o.connect(f).connect(g).connect(a.destination);
      o.start();
      motor = { o, f, g };
    }
    const on = s.phase === 'guida' && powered();
    const now = a.currentTime;
    motor.o.frequency.setTargetAtTime(55 + 70 * (speed / 4.8) + 20 * Math.abs(gas), now, 0.1);
    motor.f.frequency.setTargetAtTime(300 + 500 * (speed / 4.8), now, 0.1);
    motor.g.gain.setTargetAtTime(on ? 0.025 + 0.035 * Math.abs(gas) : 0, now, 0.15);
  }

  // ---------- scintille sulla rete ----------
  const SPARKS = 120;
  const sp = { pos: new Float32Array(SPARKS * 3), vel: new Float32Array(SPARKS * 3), life: new Float32Array(SPARKS), next: 0 };
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp.pos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: '#cfe6ff', size: 0.07, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const sparkPts = new THREE.Points(sparkGeo, sparkMat);
  sparkPts.frustumCulled = false;
  park.add(sparkPts);
  for (let i = 0; i < SPARKS; i++) sp.pos[i * 3 + 1] = -100;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#9fd4ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.scale.setScalar(0.6);
  park.add(flash);
  let flashT = 0;
  function sparks(car, n, big = false) {
    car.o.updateWorldMatrix(true, false);
    tmp.copy(POLE_TIP).applyMatrix4(car.o.matrixWorld);
    for (let k = 0; k < n; k++) {
      const i = sp.next++ % SPARKS;
      sp.pos.set([tmp.x, tmp.y, tmp.z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const v = (big ? 2.5 : 1.2) * (0.4 + Math.random());
      sp.vel.set([Math.cos(a) * v, -Math.random() * 1.5, Math.sin(a) * v], i * 3);
      sp.life[i] = 0.25 + Math.random() * 0.35;
    }
    if (big) {
      flash.position.copy(tmp);
      flashT = 0.12;
    }
  }
  function sparksUpdate(dt) {
    for (let i = 0; i < SPARKS; i++) {
      if (sp.life[i] <= 0) continue;
      sp.life[i] -= dt;
      sp.vel[i * 3 + 1] -= 9.8 * dt;
      for (let k = 0; k < 3; k++) sp.pos[i * 3 + k] += sp.vel[i * 3 + k] * dt;
      if (sp.life[i] <= 0) sp.pos[i * 3 + 1] = -100;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    flashT = Math.max(0, flashT - dt);
    flash.material.opacity = flashT > 0 ? flashT / 0.12 : 0;
  }

  // ---------- fisica: la tua macchinina e quelle libere ----------
  // Richiesta del proprietario: negli urti passa la forza esatta, anche alle macchinine ferme o vuote (più leggere,
  // 220 kg invece di 295). Ogni macchinina è un corpo rigido: tra due corpi calcolati qui la forza dei paraurti è
  // uguale e contraria (si conserva la quantità di moto, la gomma restituisce il 65%), le ruote frenano e fanno
  // girare. Le macchinine libere le calcola il telefono di chi le ha toccate per ultimo (claim) e le manda nella posa
  // (lib); gli altri le ricevono. Quelle degli amici sono ostacoli che si muovono: la loro parte la sente il loro telefono.
  // ostacoli: macchinine degli amici (portate avanti nel tempo con la loro velocità)
  function obstacles(peers) {
    const list = [];
    for (const [i, p] of takenBy(peers)) if (p.carState && i !== s.car) list.push({ i, ...p.carState, moving: true });
    return list;
  }
  const live = new Map(); // urti in corso: per il suono, i punti e la pausa tra un punto e l'altro
  // le macchinine libere: dove sono e chi le calcola
  const free = cars.map((c, i) => ({ i, x: c.home.x, z: c.home.z, th: c.home.th, vx: 0, vz: 0, w: 0, own: false, claim: 0, m: M0, iz: IZ0 }));
  // libera = nessuno al volante: anche quella che hai lasciato scendendo (gli altri la spingono, tu ci risali)
  const isFree = (i, peers) => !(s.phase === 'guida' && i === s.car) && !takenBy(peers).has(i);
  function resetFree() {
    for (const b of free) Object.assign(b, { x: cars[b.i].home.x, z: cars[b.i].home.z, th: cars[b.i].home.th, vx: 0, vz: 0, w: 0, own: false, claim: 0 });
  }
  // ruote: aderenza di lato, rotolamento e (solo la tua) spinta del motore sulla ruota davanti che sterza
  function wheels(b, F, delta, drive) {
    const [fx, fz] = fwdOf(b.th);
    const rx = -fz;
    const rz = fx; // destra (guardando +z la destra è -x)
    const wx = fx * Math.cos(delta) + rx * Math.sin(delta);
    const wz = fz * Math.cos(delta) + rz * Math.sin(delta);
    for (const [xa, nx, nz, fd] of [
      [X_FRONT, wx, wz, drive],
      [X_REAR, fx, fz, 0]
    ]) {
      const px = fx * xa;
      const pz = fz * xa;
      const pvx = b.vx + b.w * pz;
      const pvz = b.vz - b.w * px;
      const lnx = -nz;
      const lnz = nx;
      const vl = pvx * lnx + pvz * lnz;
      const N = (b.m * G) / 2;
      const flat = Math.max(-MU_LAT * N, Math.min(MU_LAT * N, -C_LAT * vl));
      const vn = pvx * nx + pvz * nz;
      const froll = -CRR * N * Math.tanh(vn / 0.05);
      const ex = lnx * flat + nx * (froll + fd);
      const ez = lnz * flat + nz * (froll + fd);
      F.x += ex;
      F.z += ez;
      F.t += pz * ex - px * ez;
    }
  }
  // paraurti contro paraurti: forza su a (e, se b è calcolato qui, la stessa contraria su b)
  function bump(a, Fa, b, Fb, hit) {
    if (Math.abs(b.x - a.x) > 2.9 || Math.abs(b.z - a.z) > 2.9) return false;
    let any = false;
    const mr = Fb ? (a.m * b.m) / (a.m + b.m) : b.moving ? a.m / 2 : a.m;
    for (const [ax, az] of circles(a.x, a.z, a.th))
      for (const [bx, bz] of circles(b.x, b.z, b.th)) {
        const dx = ax - bx;
        const dz = az - bz;
        const d = Math.hypot(dx, dz);
        const pen = 2 * R_CIRC - d;
        if (pen <= 0 || d < 1e-6) continue;
        const nx = dx / d;
        const nz = dz / d; // da b verso a
        const cx = bx + nx * R_CIRC;
        const cz = bz + nz * R_CIRC;
        const rxa = cx - a.x;
        const rza = cz - a.z;
        const rxb = cx - b.x;
        const rzb = cz - b.z;
        const vax = a.vx + a.w * rza;
        const vaz = a.vz - a.w * rxa;
        const vbx = b.vx + (b.w || 0) * rzb;
        const vbz = b.vz - (b.w || 0) * rxb;
        const rvx = vax - vbx;
        const rvz = vaz - vbz;
        const vn = rvx * nx + rvz * nz; // < 0: ci si avvicina
        const fn = Math.max(0, K_BUMP * pen - 2 * ZETA * Math.sqrt(K_BUMP * mr) * vn);
        const tx = -nz;
        const tz = nx;
        const vt = rvx * tx + rvz * tz;
        const ft = Math.max(-MU_BUMP * fn, Math.min(MU_BUMP * fn, -2000 * vt));
        const ex = nx * fn + tx * ft;
        const ez = nz * fn + tz * ft;
        Fa.x += ex;
        Fa.z += ez;
        Fa.t += rza * ex - rxa * ez;
        if (Fb) {
          Fb.x -= ex;
          Fb.z -= ez;
          Fb.t -= rzb * ex - rxb * ez;
        }
        any = true;
        hit?.(cx, cz, nx, nz, vn);
      }
    return any;
  }
  // bordo di gomma della piastra
  function walls(b, F, onHit) {
    for (const [px, pz] of circles(b.x, b.z, b.th))
      for (const [pen, nx, nz] of [
        [AX0 + R_CIRC - px, 1, 0],
        [px - (AX1 - R_CIRC), -1, 0],
        [AZ0 + R_CIRC - pz, 0, 1],
        [pz - (AZ1 - R_CIRC), 0, -1]
      ]) {
        if (pen <= 0) continue;
        const rxm = px - nx * R_CIRC - b.x;
        const rzm = pz - nz * R_CIRC - b.z;
        const vx = b.vx + b.w * rzm;
        const vz = b.vz - b.w * rxm;
        const vn = vx * nx + vz * nz;
        const fn = Math.max(0, K_BUMP * pen - 2 * ZETA * Math.sqrt(K_BUMP * b.m) * vn);
        F.x += nx * fn;
        F.z += nz * fn;
        F.t += rzm * nx * fn - rxm * nz * fn;
        onHit?.(px - nx * R_CIRC, pz - nz * R_CIRC, vn);
      }
  }
  function integrate(b, F, h) {
    b.ax = F.x / b.m;
    b.az = F.z / b.m;
    b.vx += b.ax * h;
    b.vz += b.az * h;
    b.w += (F.t / b.iz) * h;
    b.x += b.vx * h;
    b.z += b.vz * h;
    b.th += b.w * h;
  }
  // una libera calcolata qui si ferma del tutto quando va piano (niente tremolii)
  const asleep = b => Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.w) < 0.004;
  function step(h, gas, steer, obs, peers) {
    me.m = M;
    me.iz = IZ;
    const on = powered();
    const Fm = { x: 0, z: 0, t: 0 };
    const delta = steer * STEER;
    const [fx, fz] = fwdOf(me.th);
    const wx = fx * Math.cos(delta) - fz * Math.sin(delta);
    const wz = fz * Math.cos(delta) + fx * Math.sin(delta);
    const vwheel = me.vx * wx + me.vz * wz;
    const drive = on && gas ? gas * F_MAX * THREE.MathUtils.clamp((V_MOT - Math.abs(vwheel)) / V_KNEE, 0, 1) : 0;
    wheels(me, Fm, delta, drive);
    const touching = new Set();
    // inizio di un urto: chi colpisce e dove (per suono, scintille e punti)
    const startHit = (o, cx, cz, nx, nz, vn) => {
      touching.add(o.i);
      if (live.has(o.i)) return;
      const [ofx, ofz] = fwdOf(o.th);
      const u = (cx - o.x) * ofx + (cz - o.z) * ofz;
      const myIn = -(me.vx * nx + me.vz * nz); // quanto vado verso di lui
      const hisIn = o.vx * nx + o.vz * nz; // quanto viene verso di me
      live.set(o.i, { v0: [me.vx, me.vz], close: -vn, where: u < -0.5 ? 'dietro' : u > 0.5 ? 'davanti' : 'fianco', mineHit: myIn > 0.4 && myIn >= hisIn, peer: !!o.moving, cx, cz });
    };
    // contro gli amici
    for (const o of obs) bump(me, Fm, o, null, (cx, cz, nx, nz, vn) => startHit(o, cx, cz, nx, nz, vn));
    // contro le libere: chi le tocca le calcola (le prende dagli altri)
    const fb = free.filter(b => isFree(b.i, peers));
    const F = new Map(fb.map(b => [b, { x: 0, z: 0, t: 0 }]));
    for (const b of fb) {
      const touched = bump(me, Fm, b, F.get(b), (cx, cz, nx, nz, vn) => startHit(b, cx, cz, nx, nz, vn));
      if (touched && !b.own) {
        b.own = true;
        b.claim = serverNow();
      }
    }
    // le libere calcolate qui: ruote ferme (frenano), tra loro, contro gli amici e i bordi
    const mineF = fb.filter(b => b.own);
    for (const b of mineF) {
      const Fb = F.get(b);
      if (asleep(b) && !Fb.x && !Fb.z) continue;
      wheels(b, Fb, 0, 0);
      for (const o of obs) bump(b, Fb, o, null);
      for (const c of fb)
        if (c !== b && (c.i > b.i || !c.own) && bump(b, Fb, c, c.own ? F.get(c) : { x: 0, z: 0, t: 0 }) && !c.own) {
          c.own = true; // spinta da una libera che calcolo io: la calcolo anche io
          c.claim = serverNow();
        }
      walls(b, Fb);
    }
    walls(me, Fm, (cx, cz, vn) => {
      touching.add(-1);
      if (!live.has(-1)) live.set(-1, { v0: [me.vx, me.vz], close: -vn, wall: true, cx, cz });
    });
    integrate(me, Fm, h);
    for (const b of mineF) {
      const Fb = F.get(b);
      if (asleep(b) && !Fb.x && !Fb.z) {
        b.vx = b.vz = b.w = 0;
        // ferma da 2 secondi: la lascio (esce dalla posa, gli amici la tengono dov'è). Con tante libere nella posa
        // il server la scartava intera e sparivi (analisi Fable, area 12, M5)
        if (!b.still) b.still = serverNow();
        else if (serverNow() - b.still > 2000) b.own = false;
        continue;
      }
      b.still = 0;
      integrate(b, Fb, h);
    }
    // urti finiti: suono, scintille, punti
    for (const [k, hh] of live) {
      if (touching.has(k)) continue;
      live.delete(k);
      const dv = Math.hypot(me.vx - hh.v0[0], me.vz - hh.v0[1]);
      if (hh.close < 0.3) continue;
      soundHit(dv, hh.cx, hh.cz);
      sparks(cars[s.car], 6 + Math.round(dv * 10), true);
      if (k >= 0) sparks(cars[k], 4 + Math.round(dv * 6), true);
      const now = performance.now();
      if (hh.peer && hh.mineHit && on && (s.lastHit.get(k) || 0) < now - 1000) {
        s.lastHit.set(k, now);
        const p = POINTS[hh.where];
        s.pt += p;
        notice?.('+' + p + (hh.where === 'dietro' ? ' da dietro!' : hh.where === 'fianco' ? ' di lato!' : ' di fronte'));
      }
    }
  }

  // la macchinina i nel posto e con l'inclinazione giusti
  function placeCar(c, x, z, th, pitch = 0, roll = 0, steer = 0) {
    c.o.position.set(x, CAR_Y, z);
    c.o.rotation.set(0, 0, 0);
    c.o.quaternion.setFromEuler(new THREE.Euler(pitch, th, roll, 'YXZ'));
    if (c.v) c.v.quaternion.copy(c.vq).premultiply(q.setFromAxisAngle(steerAxis, -steer * 2.2));
  }
  const goHome = c => placeCar(c, c.home.x, c.home.z, c.home.th);
  function sitIn(root, c, sitFn) {
    c.o.updateWorldMatrix(true, false);
    root.position.copy(SEAT).applyMatrix4(c.o.matrixWorld);
    c.o.getWorldQuaternion(root.quaternion);
    sitFn();
  }
  function nearestFree(pos, peers) {
    const used = takenBy(peers);
    for (const i of reservedBy(peers).keys()) used.set(i, true); // quelle tenute da chi è sceso a piedi
    let best = -1;
    let bd = 1e9;
    cars.forEach((c, i) => {
      if (used.has(i)) return;
      const d = Math.hypot(c.home.x - pos.x, c.home.z - pos.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }
  // fine del giro (al volante o scesi a piedi): classifica e premio; la macchinina torna al suo posto
  function fineGiro(peers) {
    const list = [{ name: 'tu', pt: s.pt, id: String(myId() ?? '') }];
    for (const p of inGiro(peers)) list.push({ name: p.name || 'amico', pt: p.goal.pt || 0, id: String(p.id ?? '') });
    list.sort((a, b) => b.pt - a.pt || (a.id < b.id ? -1 : 1));
    if (list.length >= 2 && list[0].name === 'tu' && s.pt > 0) {
      win('luna-autoscontri', s.dep);
      notice?.('Hai vinto con ' + s.pt + ' punti! 5 gettoni nel vassoio della macchinetta del cambio');
    } else if (list.length >= 2) notice?.('Fine del giro: ' + list.map(r => r.name + ' ' + r.pt).join(' · '));
    else notice?.('Fine del giro: ' + s.pt + ' punti (il premio c\'è con almeno due persone in pista)');
    motorSound(0, 0);
    if (s.car >= 0) {
      goHome(cars[s.car]);
      Object.assign(free[s.car], { x: cars[s.car].home.x, z: cars[s.car].home.z, th: cars[s.car].home.th, vx: 0, vz: 0, w: 0, own: false });
    }
    s.phase = 'sceso';
    s.car = -1;
    s.dep = 0;
    s.started = false;
  }
  // scesi a piedi la piastra si cammina; le macchinine non si attraversano: chi ci finisce contro viene spinto via
  const BODY = 0.3;
  const fwd = new THREE.Vector3();
  function pushOut(pos) {
    if (!onPedana(pos.x, pos.z)) return;
    for (const c of cars) {
      fwd.set(0, 0, 1).applyQuaternion(c.o.quaternion);
      for (const [cx, cz] of circles(c.o.position.x, c.o.position.z, Math.atan2(fwd.x, fwd.z))) {
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const d = Math.hypot(dx, dz);
        const min = R_CIRC + BODY;
        if (d >= min) continue;
        const nx = d > 1e-4 ? dx / d : 1;
        const nz = d > 1e-4 ? dz / d : 0;
        pos.x = cx + nx * min;
        pos.z = cz + nz * min;
      }
    }
    // mai spinti fuori dalla pedana (dal lato dei cancelletti si continua sulla passerella)
    pos.x = Math.max(pos.x, -57.6);
    pos.z = THREE.MathUtils.clamp(pos.z, 16.4, 43.6);
  }
  let wasOn = powered();

  return {
    id: 'autoscontri',
    allowed(x, z) {
      if (!inRegion(x, z)) return null;
      // il recinto passa per i cancelletti (x -11,8): si entra solo da lì, aperti
      if (x > GATE.x + 0.4) return true;
      if (x > GATE.x - 0.5) return inGate(x, z) && gateOpen > 0.8;
      // dentro: la passerella tra i cancelletti e il corrimano della pista, solo per chi ha pagato o sta uscendo
      if (s.phase === 'fuori') return false;
      // scesi dalla macchinina (o a fine giro) si cammina anche sulla pista, per tornare ai cancelletti a piedi
      if ((s.phase === 'apiedi' || s.phase === 'sceso') && onPedana(x, z)) return true;
      return x > -15.85 && Math.abs(z - GATE.z) < 9;
    },
    ground(x, z) {
      if (!inRegion(x, z)) return null;
      if (onPedana(x, z)) return x > -16 ? 0.3 : 0.32;
      return 0.03;
    },
    riding: () => s.phase === 'guida',
    // per le prove: la tua macchinina, le libere e lo stato
    _prova: () => ({ me, free, s, run }),
    // a sinistra la vista dagli occhi, V per vedersi da dietro
    toggleView() {
      s.eyes = !s.eyes;
    },
    action(pos, peers) {
      const on = powered();
      const now = serverNow();
      // in corsa: quanto manca alla fine; in attesa: quanto manca alla corrente
      const left = Math.max(0, Math.ceil(on ? (run.dep + RUN * 1000 - now) / 1000 : (run.dep - now) / 1000));
      const mm = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
      if (s.phase === 'guida') {
        if (!on) return { label: 'Punti ' + s.pt + ' · la corrente si attacca tra ' + left + ' s', act: null };
        return { label: 'Punti ' + s.pt + ' · ' + mm(left), act: null };
      }
      // scesi a piedi: vicino alla tua macchinina si risale, finché dura il giro
      if (s.phase === 'apiedi') {
        const b = free[s.car];
        const tempo = on ? mm(left) : 'la corrente si attacca tra ' + left + ' s';
        if (Math.hypot(b.x - pos.x, b.z - pos.z) < 2.4) return { label: 'Risali sulla macchinina · ' + tempo, act: () => this.risali() };
        return { label: 'Punti ' + s.pt + ' · ' + tempo + ' · la tua macchinina ti aspetta', act: null };
      }
      const nearSlot = Math.hypot(pos.x - SLOT.x, pos.z - SLOT.z) < 1.3;
      if (s.phase === 'fuori' && nearSlot)
        return {
          label: 'Metti 1 gettone · Autoscontri',
          act: async () => {
            if (!(await pay('luna-autoscontri'))) return;
            s.phase = 'pagato';
            slot?.insert(performance.now() / 1000);
          }
        };
      if (s.phase === 'pagato') {
        if (pos.x > GATE.x) return nearSlot ? { label: 'Cancelletti aperti · entra', act: null } : null;
        if (on) return { label: 'Giro in corso · si sale tra ' + mm(left), act: null };
        const i = nearestFree(pos, peers);
        if (i < 0) return { label: 'Tutte le macchinine sono prese', act: null };
        return {
          label: 'Sali sulla macchinina',
          act: () => {
            s.phase = 'guida';
            s.car = i;
            // si parte con chi aspetta già, altrimenti tra 15 s
            s.dep = run.dep > serverNow() ? run.dep : serverNow() + WAIT * 1000;
            s.pt = 0;
            s.camSet = false;
            s.lastHit.clear();
            live.clear();
            const c = cars[i];
            Object.assign(me, { x: c.home.x, z: c.home.z, th: c.home.th, vx: 0, vz: 0, w: 0, ax: 0, az: 0, pitch: 0, roll: 0 });
          }
        };
      }
      return null;
    },
    // Esc (o «Scendi» sul telefono): si scende dalla macchinina e si resta sulla pista a piedi, accanto a lei. La
    // macchinina resta tua fino alla fine del giro: ferma dove l'hai lasciata, gli altri la spingono negli urti, tu ci
    // risali con E (scelta del proprietario, 2 dicembre 2026)
    scendi(mePerson, pos, cam) {
      if (s.phase !== 'guida') return false;
      // senza nessuno al volante la macchinina si ferma dov'è (a piedi non la calcola il tuo telefono: solo chi la urta)
      Object.assign(free[s.car], { x: me.x, z: me.z, th: me.th, vx: 0, vz: 0, w: 0, own: true, claim: serverNow(), still: 0 });
      s.phase = 'apiedi';
      motorSound(0, 0);
      live.clear();
      // dal lato del sedile, se c'è posto sulla piastra; se no dall'altro
      const [fx, fz] = fwdOf(me.th);
      const side = WID / 2 + BODY + 0.15;
      let x = me.x - fz * side;
      let z = me.z + fx * side;
      if (x < AX0 + 0.4 || x > AX1 - 0.4 || z < AZ0 + 0.4 || z > AZ1 - 0.4) {
        x = me.x + fz * side;
        z = me.z - fx * side;
      }
      pos.set(x, 0.32, z);
      pushOut(pos);
      if (mePerson) {
        mePerson.root.visible = true;
        mePerson.root.quaternion.identity();
      }
      // la telecamera dietro le spalle, verso dove guardava la macchinina
      if (cam) {
        cam.yaw = me.th + Math.PI;
        cam.pitch = 0.2;
      }
      notice?.('Sei sceso: la macchinina resta tua fino alla fine del giro');
      return true;
    },
    risali() {
      if (s.phase !== 'apiedi') return;
      const b = free[s.car];
      Object.assign(me, { x: b.x, z: b.z, th: b.th, vx: b.vx, vz: b.vz, w: b.w, ax: 0, az: 0, pitch: 0, roll: 0 });
      b.own = false;
      s.phase = 'guida';
      s.camSet = false;
      live.clear();
    },
    // in pista: W/S (o la levetta avanti e indietro) gas e retromarcia, A/D sterzo
    ride(dt, lx, lz, mePerson, pos, camera, cam, peers, mx = 0, mz = 0) {
      const c = cars[s.car];
      const gas = Math.max(-0.8, Math.min(1, -mz));
      s.steer += (Math.max(-1, Math.min(1, mx)) - s.steer) * Math.min(1, dt * 6);
      s.gas = gas;
      const obs = obstacles(peers);
      const n = Math.max(1, Math.ceil(dt / 0.002));
      for (let k = 0; k < n; k++) step(dt / n, gas, s.steer, obs, peers);
      // scossone: la macchinina si inclina con le accelerazioni (avanti/indietro e di lato)
      const [fx, fz] = fwdOf(me.th);
      const along = me.ax * fx + me.az * fz;
      const lat = me.ax * fz - me.az * fx;
      me.pitch += (Math.max(-25, Math.min(25, along)) * TILT - me.pitch) * Math.min(1, dt * 20);
      me.roll += (Math.max(-25, Math.min(25, lat)) * TILT - me.roll) * Math.min(1, dt * 20);
      placeCar(c, me.x, me.z, me.th, -me.pitch, me.roll, s.steer);
      // scintille: l'asta striscia sulla rete, di più andando forte
      const speed = Math.hypot(me.vx, me.vz);
      if (powered() && Math.random() < dt * (0.5 + speed * 2)) {
        sparks(c, 2 + Math.floor(Math.random() * 3));
        soundSpark(me.x, me.z, 0.08 + 0.06 * speed);
      }
      motorSound(speed, gas);
      // tu al volante; la testa sente gli urti (corpo.js) e la vista segue la macchinina
      sitIn(mePerson.root, c, () => mePerson.sit());
      pos.set(me.x, CAR_Y, me.z);
      c.o.updateWorldMatrix(true, false);
      const eye = EYE.clone().applyMatrix4(c.o.matrixWorld);
      c.o.getWorldQuaternion(q);
      if (!s.camSet) {
        cam.yaw = Math.PI;
        cam.pitch = 0.08;
        s.camSet = true;
        corpo.reset();
      }
      corpo.update(dt, eye, q);
      mePerson.root.visible = !s.eyes;
      if (s.eyes) corpo.camera(camera, eye, q, cam.yaw - Math.PI, cam.pitch);
      else {
        // da dietro, alta, che segue la macchinina
        const yaw = me.th + cam.yaw - Math.PI;
        camera.position.set(me.x - Math.sin(yaw) * 5.5, 3.2, me.z - Math.cos(yaw) * 5.5);
        camera.lookAt(me.x, 0.9, me.z);
      }
      // fine del giro: la corrente si stacca, classifica, premio; si scende sulla passerella
      if (s.started && !powered()) {
        fineGiro(peers);
        mePerson.root.visible = true;
        mePerson.root.quaternion.identity();
        pos.set(EXIT.x, 0.3, EXIT.z);
        return 'sceso';
      }
      if (powered()) s.started = true;
      return null;
    },
    placePeer(p, g, dt) {
      if (g.ride !== 'autoscontri' || !(g.cab >= 0) || !cars[g.cab]) return false;
      // la posa arriva 5 volte al secondo: si porta avanti con la velocità fino al prossimo arrivo
      if (p.lastGoal !== g) {
        p.lastGoal = g;
        p.goalAt = performance.now();
      }
      const age = Math.min(0.4, (performance.now() - p.goalAt) / 1000);
      const vx = g.vx || 0;
      const vz = g.vz || 0;
      const tx = g.x + vx * age;
      const tz = g.z + vz * age;
      const th = g.cy ?? g.yaw ?? 0;
      const st = (p.carState ||= { x: tx, z: tz, th, vx, vz });
      const k = Math.min(1, dt * 12);
      st.x += (tx - st.x) * k;
      st.z += (tz - st.z) * k;
      let d = th - st.th;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      st.th += d * k;
      st.vx = vx;
      st.vz = vz;
      p.carCab = g.cab;
      const c = cars[g.cab];
      placeCar(c, st.x, st.z, st.th);
      sitIn(p.root, c, () => p.sit());
      if (powered() && Math.random() < dt * (0.5 + Math.hypot(vx, vz) * 2)) sparks(c, 2);
      return true;
    },
    pose() {
      if (s.phase === 'pagato') return { ride: 'autoscontri', cab: -1 };
      if (s.phase !== 'guida' && s.phase !== 'apiedi') return {};
      // le libere che calcolo io (spostate o in movimento): posizione, velocità e l'ora in cui le ho prese
      const r2 = v => Math.round(v * 100) / 100;
      const lib = free.filter(b => b.own).map(b => [b.i, r2(b.x), r2(b.z), r2(b.th), r2(b.vx), r2(b.vz), r2(b.w), b.claim]);
      // scesi a piedi: la macchinina tenuta (res), i punti e il giro restano; la macchinina va tra le libere (lib)
      if (s.phase === 'apiedi') return { ride: 'autoscontri', cab: -1, res: s.car, dep: s.dep, pt: s.pt, ...(lib.length ? { lib } : {}) };
      return { ride: 'autoscontri', cab: s.car, seat: 0, dep: s.dep, cy: Math.round(me.th * 100) / 100, vx: Math.round(me.vx * 20) / 20, vz: Math.round(me.vz * 20) / 20, pt: s.pt, ...(lib.length ? { lib } : {}) };
    },
    update(t, dt, pos, peers) {
      giro(peers);
      // stessa macchinina di un amico (saliti nello stesso mezzo secondo): resta chi ha l'id più basso, l'altro passa a
      // una libera o scende sulla passerella (analisi Fable, area 12)
      if (s.phase === 'guida' && !powered()) {
        const mine = String(myId() ?? '');
        for (const p of peers.values())
          if (p.goal?.ride === 'autoscontri' && p.goal.cab === s.car && String(p.id ?? '') < mine) {
            const i = nearestFree(pos, peers);
            if (i >= 0 && i !== s.car) {
              s.car = i;
              const c = cars[i];
              Object.assign(me, { x: c.home.x, z: c.home.z, th: c.home.th, vx: 0, vz: 0, w: 0 });
              notice?.('Quella macchinina l\'ha presa un amico: sei sulla numero ' + (i + 1));
            } else {
              s.phase = 'pagato';
              s.car = -1;
              s.dep = 0;
              pos.set(EXIT.x, 0.3, EXIT.z); // il personaggio torna visibile da solo (main.js, a piedi)
              notice?.('Le macchinine sono tutte prese');
            }
            break;
          }
      }
      // in attesa: se un amico è salito prima, si parte con lui
      if (s.phase === 'guida' && run.dep && run.dep < s.dep && serverNow() < s.dep) s.dep = run.dep;
      // le libere calcolate dagli amici: si prende lo stato di chi le ha toccate per ultimo, portato avanti nel tempo
      for (const p of peers.values()) {
        const g = p.goal;
        if (g?.ride !== 'autoscontri' || !Array.isArray(g.lib)) continue;
        if (p.libGoal !== g) {
          p.libGoal = g;
          p.libAt = performance.now();
        }
        const age = Math.min(0.4, (performance.now() - p.libAt) / 1000);
        for (const [i, x, z, th, vx, vz, w, claim] of g.lib) {
          const b = free[i];
          if (!b || claim < b.claim || (b.own && claim === b.claim)) continue;
          // un amico l'ha toccata dopo di me: la calcola lui
          b.own = false;
          b.claim = claim;
          const k = Math.min(1, dt * 12);
          b.x += (x + vx * age - b.x) * k;
          b.z += (z + vz * age - b.z) * k;
          let d = th + w * age - b.th;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          b.th += d * k;
          b.vx = vx;
          b.vz = vz;
          b.w = w;
        }
      }
      // le macchinine libere dove sono (ferme a casa, o spinte negli urti); quelle degli amici le mette placePeer
      const used = takenBy(peers);
      for (const i of used.keys()) free[i].own = false; // guidata da un amico: non è più tra le libere che calcolo io
      cars.forEach((c, i) => {
        if (!(s.phase === 'guida' && i === s.car) && !used.has(i)) placeCar(c, free[i].x, free[i].z, free[i].th);
      });
      for (const p of peers.values()) {
        if (p.goal?.ride === 'autoscontri' && p.goal.cab >= 0) continue;
        // un amico è appena sceso a piedi durante il giro: la sua macchinina resta dove l'ha lasciata
        if (p.carState && run.dep && free[p.carCab]) Object.assign(free[p.carCab], { x: p.carState.x, z: p.carState.z, th: p.carState.th, vx: 0, vz: 0, w: 0 });
        p.carState = null;
      }
      // la corrente si attacca e si stacca: il campanello, per tutti quelli vicini; a fine giro le libere tornano a posto
      const on = powered();
      if (on !== wasOn) {
        wasOn = on;
        soundBell(on);
        if (!on) resetFree();
      }
      // scesi a piedi: a fine giro la classifica arriva anche a te (la macchinina torna a posto); se la pagina è
      // rimasta ferma e il giro è passato del tutto, si chiude lo stesso
      if (s.phase === 'apiedi') {
        if (on) s.started = true;
        else if (s.started || serverNow() > s.dep + RUN * 1000) fineGiro(peers);
      }
      if (s.phase === 'apiedi' || s.phase === 'sceso') pushOut(pos);
      if (s.phase === 'pagato' && Math.hypot(pos.x - GATE.x, pos.z - GATE.z) > 14) s.phase = 'fuori';
      if (s.phase === 'sceso' && pos.x > GATE.x + 0.7) s.phase = 'fuori';
      if (s.phase !== 'guida') motorSound(0, 0);
      // cancelletti: per chi ha pagato, per chi esce e per gli amici in fila
      const near = p => Math.abs(p.x - GATE.x) < 2.5 && Math.abs(p.z - GATE.z) < 2.2;
      let want = (s.phase === 'pagato' || s.phase === 'sceso' || s.phase === 'apiedi') && near(pos);
      for (const c of peers.values()) if (c.goal?.ride === 'autoscontri' && c.goal.cab === -1 && near(c.root.position)) want = true;
      gateOpen = THREE.MathUtils.clamp(gateOpen + (want ? dt * 1.6 : -dt * 1.2), 0, 1);
      const e = gateOpen * gateOpen * (3 - 2 * gateOpen);
      if (gates[0]) gates[0].rotation.y = gateRot[0] - e * (Math.PI / 2);
      if (gates[1]) gates[1].rotation.y = gateRot[1] + e * (Math.PI / 2);
      slot?.update(t, s.phase === 'pagato', false);
      sparksUpdate(dt);
      ambience(dt, peers);
    }
  };
}
