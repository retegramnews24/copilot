// Lunapark, tappa 4: le montagne russe si usano davvero (docs/lunapark.md, «Montagne russe»).
// All'ingresso (lato ovest, verso il viale): 1 gettone nella gettoniera, i cancelletti si aprono, si sale la scala
// sulla banchina e ci si siede in un posto libero del treno (2 vagoni da 4 posti, 2 file da 2). Il treno gira sempre,
// anche vuoto, a orario fisso con l'orologio (tutti lo vedono uguale): corsa, poi 30 s in stazione; chi si siede parte
// con la corsa dopo. Le barre scendono sulle spalle 4 s prima. Si guarda solo dagli occhi. A fine corsa le barre si
// alzano e il gioco ti fa scendere sulla banchina.
// La corsa la calcola montagne-fisica.js (energia, attrito, aria, catena, freni); qui si mette il treno sul binario,
// si sente la corsa nel corpo (la testa si sposta con le forze vere) e si gestiscono posti, barre e cancelletti.
// Misure dal modello (three: x, y, z; il treno parte verso -z): primo vagone in stazione a (40, 0,91, 29,75), il
// secondo 2,6 m dietro; banchina alta 1,33 m da x 35,8 a 39,2 e da z 22 a 50; scala da x 34,2 a 35,8 (z 28,5…31,5);
// ingresso a x 33,2 con i cancelletti a z 28,98 e 31,02, gettoniera a z 28,75. Nei vagoni (davanti = +z): cuscini
// alti 0,89 m, fila davanti a z 0,45, fila dietro a z -0,55, posti a x ±0,3; barre con la cerniera a y 1,5.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { createCoinSlot } from '../personaggio/gettoniera.js?v=48d47ba852';
import { makeTrack, makeZones, simulate, GAP, G } from './montagne-fisica.js?v=4ad0653983';
import { sorgente, registraProva, provaContinua } from './sorgenti.js?v=6b7424c388';

const GATE = { x: 33.2, z: 30 };
const SLOT = { x: 32.3, z: 28.75 }; // dove si sta per mettere il gettone
const PLAT = { x0: 35.8, x1: 39.05, z0: 22.3, z1: 49.7, y: 1.33 };
const STAIR = { x0: 34.2, x1: 35.8, z0: 28.6, z1: 31.4 };
const BARS = 4; // le barre scendono 4 s prima della partenza
const ARRIVE = 2.5; // dopo la fermata le barre si alzano in 2,5 s, poi si scende
const BAR_OPEN = -1.75; // barra alzata: girata all'indietro e in su attorno alla cerniera
// posti: vagone (0 = col muso), fila (0 = davanti), lato (0 = sinistra, x -0,3)
const SEATS = [];
for (let c = 0; c < 2; c++)
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 2; k++) SEATS.push({ car: c, x: k ? 0.3 : -0.3, z: r ? -0.55 : 0.45, row: r });
const HIP_Y = 0.89 + 0.08 - 0.66; // il personaggio seduto: piedi del gruppo sotto il cuscino (come alla ruota)
const EYE_Y = 0.89 + 0.71;

export function makeMontagne({ park, path, pay, notice, audio, soundOk }) {
  const cars = [park.getObjectByName('montagne_vagone_1'), park.getObjectByName('montagne_vagone_2')];
  if (!cars[0] || !cars[1] || !path?.punti?.length) return null;
  const track = makeTrack(path.punti);
  const s0 = track.nearest(cars[0].position.toArray());
  const zones = makeZones(track, s0);
  const bars = SEATS.map((p, i) => {
    const b = park.getObjectByName(`montagne_barra_${p.car + 1}${'ab'[p.row]}_${p.x < 0 ? 'sx' : 'dx'}`);
    return b ? { b, rx: b.rotation.x } : null;
  });
  const gates = [park.getObjectByName('montagne_anta_sx'), park.getObjectByName('montagne_anta_dx')];
  const gateRot = gates.map(g => g?.rotation.y || 0);
  let gateOpen = 0;
  const getto = park.getObjectByName('montagne_gettoniera');
  const slot = getto ? createCoinSlot({ scene: getto }, { label: 'MONTAGNE' }) : null;
  // stato: fuori, pagato (cancelletti aperti, si va sulla banchina), seduto, sceso
  const s = { phase: 'fuori', seat: -1, dep: 0, camSet: false };
  const head = { p: new THREE.Vector3(), v: new THREE.Vector3() };
  // la corsa calcolata, per quante persone ci sono su ogni vagone; fissata alla partenza
  const sims = new Map();
  const simFor = riders => {
    const k = riders.join(',');
    if (!sims.has(k)) sims.set(k, simulate(track, zones, s0, riders));
    return sims.get(k);
  };
  const train = {
    dep: 0,
    sim: simFor([0, 0]),
    d: 0,
    v: 0,
    a: 0,
    bar: 0,
    pending: 0,
    f: [new THREE.Vector3(0, G, 0), new THREE.Vector3(0, G, 0)]
  };
  const frozen = new Map(); // partenza → corsa (non cambia più dopo il via)
  // suoni (in fondo al file): sorgenti create al primo suono, barre e fermata per i colpi
  let snd = null;
  let lastBar = 0;
  let stopped = true;
  let wasRun = false;
  const rideMs = sim => (sim.duration + ARRIVE) * 1000;

  // ---------- il treno sul binario ----------
  const mats = [new THREE.Matrix4(), new THREE.Matrix4()];
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const e = new THREE.Euler();
  function placeCar(i, sTrack) {
    // il vagone sta sui suoi due carrelli: la direzione è la corda tra le ruote davanti e dietro
    const a = track.pos(sTrack + 0.85);
    const b = track.pos(sTrack - 0.85);
    Z.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
    const u = track.up(sTrack);
    Y.set(u[0], u[1], u[2]);
    X.crossVectors(Y, Z).normalize();
    Y.crossVectors(Z, X).normalize();
    const p = track.pos(sTrack);
    const m = mats[i].makeBasis(X, Y, Z).setPosition(p[0], p[1], p[2]);
    cars[i].position.setFromMatrixPosition(m);
    cars[i].quaternion.setFromRotationMatrix(m);
    cars[i].updateMatrixWorld(true);
  }
  // forza del sedile su chi è seduto, per unità di massa (f = v²K + a·T + g), nel vagone i: in coordinate del vagone
  function seatForce(i, out) {
    const sT = s0 + train.d - (i ? GAP : 0);
    const K = track.curv(sT);
    const T = track.tan(sT);
    const v2 = train.v * train.v;
    tmp.set(v2 * K[0] + train.a * T[0], v2 * K[1] + train.a * T[1] + G, v2 * K[2] + train.a * T[2]);
    q.copy(cars[i].quaternion).invert();
    return out.copy(tmp).applyQuaternion(q);
  }
  const seatLocal = (i, y, dz = 0) => new THREE.Vector3(SEATS[i].x, y, SEATS[i].z + dz);
  const seatWorld = (i, y = 0.89) => seatLocal(i, y).applyMatrix4(cars[SEATS[i].car].matrixWorld);

  // ---------- chi c'è e quando si parte ----------
  const seatedPeers = peers =>
    [...peers.values()].filter(c => c.goal?.ride === 'montagne' && c.goal.seat >= 0 && SEATS[c.goal.seat]);
  const riders = peers => {
    const r = [0, 0];
    if (s.phase === 'seduto') r[SEATS[s.seat].car]++;
    for (const c of seatedPeers(peers)) r[SEATS[c.goal.seat].car]++;
    return r;
  };
  // Il treno gira sempre, anche vuoto (scelta del proprietario: ruota e montagne russe vanno sempre): parte a orario
  // fisso con l'orologio, ogni PERIOD secondi, così tutti lo vedono uguale; tra una corsa e l'altra sta STOP secondi
  // in stazione e chi si siede parte con la corsa dopo. La partenza in corso (treno fuori) e quella in attesa (treno
  // in stazione col conto alla rovescia) vengono da lì.
  const STOP = 30;
  const PERIOD = Math.ceil(Math.max(simFor([0, 0]).duration, simFor([4, 4]).duration) + ARRIVE) + STOP;
  function departures(peers, now) {
    const d0 = Math.floor(now / 1000 / PERIOD) * PERIOD * 1000;
    const running = now < d0 + rideMs(frozen.get(d0) || train.sim) ? d0 : 0;
    return { running, pending: d0 + PERIOD * 1000 };
  }
  const taken = peers => new Set(seatedPeers(peers).map(c => c.goal.seat));
  function nearestFree(pos, peers) {
    const used = taken(peers);
    let best = -1;
    let bd = 1.7;
    SEATS.forEach((p, i) => {
      if (used.has(i)) return;
      const w = seatWorld(i);
      const d = Math.hypot(w.x - pos.x, w.z - pos.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }
  const secs = ms => Math.max(0, Math.ceil(ms / 1000));

  // ---------- dove si cammina ----------
  const inCorridor = (x, z) => x > 32.6 && x < STAIR.x0 + 0.05 && Math.abs(z - GATE.z) < 0.95;
  const onStair = (x, z) => x >= STAIR.x0 && x <= STAIR.x1 + 0.05 && z > STAIR.z0 && z < STAIR.z1;
  const onPlat = (x, z) => x > PLAT.x0 && x < PLAT.x1 && z > PLAT.z0 && z < PLAT.z1;
  const region = (x, z) =>
    x > 32.6 && x < 41.2 && z > 21.3 && z < 50.7 && (x > 33.9 || Math.abs(z - GATE.z) < 1.8);
  // la persona seduta (te o un amico) messa nel suo posto
  function putOnSeat(root, i) {
    const car = cars[SEATS[i].car];
    root.position.copy(seatLocal(i, HIP_Y, -0.05)).applyMatrix4(car.matrixWorld);
    root.quaternion.copy(car.quaternion);
  }

  proveAscolto();
  return {
    id: 'montagne',
    allowed(x, z) {
      if (!region(x, z)) return null;
      if (inCorridor(x, z)) return x > GATE.x + 0.3 || gateOpen > 0.8;
      return onStair(x, z) || onPlat(x, z);
    },
    ground(x, z) {
      if (!region(x, z)) return null;
      if (onPlat(x, z)) return PLAT.y;
      if (onStair(x, z)) return PLAT.y * THREE.MathUtils.clamp((x - STAIR.x0) / (STAIR.x1 - STAIR.x0), 0, 1);
      if (inCorridor(x, z)) return 0.03;
      return null;
    },
    riding: () => s.phase === 'seduto',
    seated: () => s.phase === 'seduto',
    // per le prove: la corsa, le zone e il treno
    _prova: () => ({ zones, s0, train, sim: train.sim, s }),
    action(pos, peers) {
      const now = serverNow();
      const { running, pending } = departures(peers, now);
      if (s.phase === 'seduto') {
        if (now < s.dep)
          return {
            label: now < s.dep - BARS * 1000 ? 'Partenza tra ' + secs(s.dep - now) + ' s' : 'Tieniti forte!',
            act: null
          };
        return null;
      }
      const nearSlot = Math.hypot(pos.x - SLOT.x, pos.z - SLOT.z) < 1.3;
      if (s.phase === 'fuori' && nearSlot)
        return {
          label: 'Metti 1 gettone · Montagne russe',
          act: async () => {
            if (!(await pay('luna-montagne'))) return;
            s.phase = 'pagato';
            slot?.insert(performance.now() / 1000);
          }
        };
      if (s.phase === 'pagato' && onPlat(pos.x, pos.z)) {
        if (running)
          return {
            label:
              'Il treno è in corsa · torna tra ' +
              secs(running + rideMs(frozen.get(running) || train.sim) - now) +
              ' s',
            act: null
          };
        if (pending && now > pending - BARS * 1000)
          return { label: 'Il treno sta partendo · aspetta il prossimo', act: null };
        const i = nearestFree(pos, peers);
        if (i < 0) return { label: 'Vai vicino a un posto libero del treno', act: null };
        return {
          label: 'Siediti nel vagone' + (pending ? ' · parte tra ' + secs(pending - now) + ' s' : ''),
          act: () => {
            s.phase = 'seduto';
            s.seat = i;
            s.dep = pending;
            s.camSet = false;
            head.p.set(0, 0, 0);
            head.v.set(0, 0, 0);
          }
        };
      }
      if (s.phase === 'pagato' && nearSlot)
        return { label: 'Cancelletti aperti · sali sulla banchina', act: null };
      return null;
    },
    // Esc (o «Scendi» sul telefono). Treno in stazione prima del via: ti alzi sulla banchina e il gettone vale ancora
    // (ti puoi risedere). Treno in corsa: ti ritrovi fuori dai cancelletti (scelta del proprietario, 2 dicembre 2026)
    scendi(me, pos, cam) {
      if (s.phase !== 'seduto') return false;
      const w = seatWorld(s.seat);
      if (serverNow() < s.dep) {
        s.phase = 'pagato';
        pos.set(PLAT.x1 - 0.45, PLAT.y, THREE.MathUtils.clamp(w.z, PLAT.z0 + 0.5, PLAT.z1 - 0.5));
        notice?.('Ti sei alzato: il gettone vale ancora, puoi risederti');
      } else {
        s.phase = 'fuori';
        pos.set(GATE.x - 1.2, 0.03, GATE.z);
        notice?.('Sei sceso dalle montagne russe');
      }
      s.seat = -1;
      s.dep = 0;
      if (me) {
        me.root.visible = true;
        me.root.quaternion.identity();
      }
      if (cam) cam.pitch = 0.18;
      return true;
    },
    // seduto: il vagone porta te e la telecamera (solo dagli occhi); la testa si sposta con le forze della corsa
    ride(dt, lx, lz, me, pos, camera, cam, peers) {
      const i = s.seat;
      const car = cars[SEATS[i].car];
      putOnSeat(me.root, i);
      me.sit();
      me.root.visible = false;
      pos.copy(me.root.position);
      if (!s.camSet) {
        cam.yaw = 0;
        cam.pitch = 0.05;
        s.camSet = true;
      }
      // la testa: una massa sul collo (molla smorzata) che sente la differenza tra la forza del sedile e quella da
      // fermi (1 g in su): nelle curve va verso fuori, in frenata in avanti, nelle valli affonda, sulle gobbe si alza
      const f = train.f[SEATS[i].car];
      const n = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / n;
      const W = [8.8, 18.8, 8.8]; // pulsazioni del collo di lato, in alto e in basso, avanti e indietro (rad/s)
      const df = [f.x, f.y - G, f.z];
      for (let k = 0; k < n; k++)
        for (let j = 0; j < 3; j++) {
          const w = W[j];
          const a = -w * w * head.p.getComponent(j) - 2 * 0.55 * w * head.v.getComponent(j) - df[j];
          head.v.setComponent(j, head.v.getComponent(j) + a * h);
          head.p.setComponent(j, head.p.getComponent(j) + head.v.getComponent(j) * h);
        }
      // il corpo è tenuto dalla barra e dallo schienale: la testa non va oltre pochi centimetri
      head.p.x = THREE.MathUtils.clamp(head.p.x, -0.14, 0.14);
      head.p.y = THREE.MathUtils.clamp(head.p.y, -0.07, 0.05);
      head.p.z = THREE.MathUtils.clamp(head.p.z, -0.04, 0.12);
      // il binario trasmette un tremolio leggero, più forte quando si va forte
      const t = performance.now() / 1000;
      const buzz = Math.min(1, Math.abs(train.v) / 18) * 0.0025;
      const eye = seatLocal(
        i,
        EYE_Y + head.p.y + buzz * Math.sin(t * 71) + buzz * 0.6 * Math.sin(t * 43),
        0.06 + head.p.z
      );
      eye.x += head.p.x * 0.85 + buzz * 0.5 * Math.sin(t * 57);
      camera.position.copy(eye.applyMatrix4(car.matrixWorld));
      // dove guardi: avanti nel vagone, girato da mouse e tasti; la testa si piega col collo (rollio e cenno)
      const roll = Math.atan2(-head.p.x, 0.55) * 0.9;
      const nod = Math.atan2(head.p.z, 0.55);
      q.copy(car.quaternion);
      q.multiply(q2.setFromAxisAngle(Y.set(0, 1, 0), Math.PI));
      q.multiply(q2.setFromEuler(e.set(-nod, 0, -roll, 'ZXY')));
      q.multiply(q2.setFromEuler(e.set(-cam.pitch, cam.yaw, 0, 'YXZ')));
      camera.quaternion.copy(q);
      // fine della corsa: il treno è fermo in stazione e le barre si sono alzate, il gioco ti fa scendere
      const sim = frozen.get(s.dep) || train.sim;
      if (serverNow() > s.dep + rideMs(sim)) {
        const w = seatWorld(i);
        s.phase = 'sceso';
        s.seat = -1;
        s.dep = 0;
        me.root.visible = true;
        me.root.quaternion.identity();
        pos.set(PLAT.x1 - 0.45, PLAT.y, THREE.MathUtils.clamp(w.z, PLAT.z0 + 0.5, PLAT.z1 - 0.5));
        cam.pitch = 0.18;
        notice?.('Corsa finita: scendi dalla scala');
        return 'sceso';
      }
      return null;
    },
    // gli amici seduti nel treno, piegati un poco dalle forze del loro vagone
    placePeer(c, g) {
      if (!(g.seat >= 0) || !SEATS[g.seat]) return false;
      putOnSeat(c.root, g.seat);
      const f = train.f[SEATS[g.seat].car];
      c.root.quaternion.multiply(
        q2.setFromAxisAngle(Z.set(0, 0, 1), THREE.MathUtils.clamp((-f.x / G) * 0.12, -0.25, 0.25))
      );
      c.sit();
      return true;
    },
    pose() {
      if (s.phase === 'pagato') return { ride: 'montagne', cab: -1 };
      if (s.phase !== 'seduto') return {};
      return { ride: 'montagne', cab: 0, seat: s.seat, dep: s.dep };
    },
    update(t, dt, pos, peers) {
      const now = serverNow();
      const { running, pending } = departures(peers, now);
      // chi è seduto aspetta la partenza più vecchia (se un amico si è seduto prima, si parte con lui)
      if (s.phase === 'seduto' && pending && pending < s.dep && now < s.dep) s.dep = pending;
      // la corsa: prima del via si ricalcola con chi c'è; al via si fissa
      if (!running) train.sim = simFor(riders(peers));
      if (running && !frozen.has(running)) frozen.set(running, simFor(riders(peers)));
      for (const k of frozen.keys()) if (k < now - 10 * 60 * 1000) frozen.delete(k);
      const sim = running ? frozen.get(running) : train.sim;
      const p = running ? sim.at((now - running) / 1000) : { d: 0, v: 0, a: 0 };
      train.dep = running;
      train.pending = pending;
      train.d = p.d;
      train.v = p.v;
      train.a = p.a;
      placeCar(0, s0 + p.d);
      placeCar(1, s0 + p.d - GAP);
      // forze del sedile in ogni vagone (per la tua testa e per come si piegano gli amici)
      for (let i = 0; i < 2; i++) seatForce(i, train.f[i]);
      // barre: giù 4 s prima del via, su dopo la fermata
      let shut = 0;
      if (pending) shut = THREE.MathUtils.clamp((now - (pending - BARS * 1000)) / 1500, 0, 1);
      if (running) {
        const back = (now - running) / 1000 - sim.duration;
        shut = 1 - THREE.MathUtils.clamp((back - 0.4) / 1.6, 0, 1);
      }
      train.bar = shut;
      const ease = shut * shut * (3 - 2 * shut);
      for (const b of bars) if (b) b.b.rotation.x = b.rx + (1 - ease) * BAR_OPEN;
      // chi ha pagato e se ne va perde il gettone; chi è sceso, appena è fuori dai cancelletti
      if (s.phase === 'pagato' && Math.hypot(pos.x - GATE.x, pos.z - GATE.z) > 10 && !onPlat(pos.x, pos.z))
        s.phase = 'fuori';
      if (s.phase === 'sceso' && pos.x < GATE.x - 0.6) s.phase = 'fuori';
      // cancelletti: per chi ha pagato, per chi esce, e per gli amici che entrano
      const near = p => Math.abs(p.x - GATE.x) < 2.2 && Math.abs(p.z - GATE.z) < 2;
      let want = (s.phase === 'pagato' || s.phase === 'sceso') && near(pos);
      if (!want && near(pos) && pos.x > GATE.x + 0.2) want = true; // da dentro si esce sempre
      for (const c of peers.values())
        if (c.goal?.ride === 'montagne' && c.goal.cab === -1 && near(c.root.position)) want = true;
      gateOpen = THREE.MathUtils.clamp(gateOpen + (want ? dt * 1.6 : -dt * 1.2), 0, 1);
      const ge = gateOpen * gateOpen * (3 - 2 * gateOpen);
      // si aprono verso dentro, verso la scala
      if (gates[0]) gates[0].rotation.y = gateRot[0] + ge * (Math.PI / 2);
      if (gates[1]) gates[1].rotation.y = gateRot[1] - ge * (Math.PI / 2);
      slot?.update(t, s.phase === 'pagato', false);
      // il treno gira anche vuoto, ma suona solo con qualcuno sopra (richiesta del proprietario, piano dei suoni)
      suoni(dt, s.phase === 'seduto' || seatedPeers(peers).length > 0);
    }
  };

  // ---------- suoni (sintetici: nessun file CC0 sicuro; richiesta del proprietario) ----------
  // Ogni vagone è una sorgente che si muove con lui (cala con la distanza, l'ascoltatore lo mette suoni.js):
  // - rombo delle ruote sul binario: rumore filtrato che sale di tono e di volume con la velocità, più forte nelle
  //   curve strette (ruote laterali che premono sulla rotaia);
  // - catena della salita: il «clac» dei denti anti-ritorno ogni 25 cm e il ronzio del motore della catena;
  // - pinze magnetiche: un soffio che sale quando frenano; in stazione lo sbuffo dei freni ad aria alla fermata;
  // - barre di sicurezza: un colpo quando si chiudono e quando si aprono.
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  function noiseBuf(a) {
    const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      // rumore un po' scuro (marrone), più simile al rotolare dell'acciaio
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5 + (Math.random() * 2 - 1) * 0.15;
    }
    return b;
  }
  // motore unico dei suoni del parco (sorgenti.js): vagoni e catena, sempre accesi
  function panner(a, id) {
    return sorgente(a, id, null, { fissa: true });
  }
  function setup(a) {
    const buf = noiseBuf(a);
    snd = {
      a,
      buf,
      cars: [0, 1].map(() => {
        const p = panner(a, 'montagne-vagone');
        const src = a.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const lp = a.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 200;
        const g = a.createGain();
        g.gain.value = 0;
        src.connect(lp).connect(g).connect(p);
        src.start(0, Math.random() * 2);
        // soffio delle pinze magnetiche
        const hs = a.createBufferSource();
        hs.buffer = buf;
        hs.loop = true;
        const hp = a.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1400;
        hp.Q.value = 0.7;
        const hg = a.createGain();
        hg.gain.value = 0;
        hs.connect(hp).connect(hg).connect(p);
        hs.start(0, Math.random() * 2);
        // le ruote motrici della stazione sulla pancia del vagone: un sibilo di gomma che gira
        const ts = a.createBufferSource();
        ts.buffer = buf;
        ts.loop = true;
        const tf = a.createBiquadFilter();
        tf.type = 'bandpass';
        tf.frequency.value = 650;
        tf.Q.value = 1.2;
        const tg = a.createGain();
        tg.gain.value = 0;
        ts.connect(tf).connect(tg).connect(p);
        ts.start(0, Math.random() * 2);
        return { p, lp, g, hg, tg, tf, tick: 0, pil: 0 };
      }),
      // il vento in faccia per chi è seduto è stato tolto (richiesta del proprietario: niente vento nel parco)
      // motore della catena, in cima alla salita
      motor: (() => {
        const top = track.pos(s0 + zones.chainB);
        const p = panner(a, 'montagne-catena');
        p.positionX.value = top[0];
        p.positionY.value = top[1];
        p.positionZ.value = top[2];
        const o = a.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 48;
        const f = a.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 260;
        const g = a.createGain();
        g.gain.value = 0;
        o.connect(f).connect(g).connect(p);
        o.start();
        return { g };
      })()
    };
  }
  // un colpo breve (rumore filtrato) nel punto p
  // prove d'ascolto (pagina di ascolto locale): il treno che corre (rombo e piloni) e la catena della salita
  // (si chiama prima del return della giostra)
  function proveAscolto() {
    registraProva('montagne-vagone', a => {
      const p = cars[0].position.clone(); // dove sta il treno adesso
      if (!snd || snd.a !== a) setup(a);
      provaContinua(a, 'montagne-vagone', p, (a, out) => {
        const n = a.createBufferSource();
        n.buffer = snd.buf;
        n.loop = true;
        const lp = a.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        const g = a.createGain();
        g.gain.value = 0.3;
        n.connect(lp).connect(g).connect(out);
        n.start();
        for (let i = 0; i < 6; i++) hit(out, 170, 1, 0.07, 0.12, 0.3 + i * 0.4);
        return [n];
      });
    });
    registraProva('montagne-catena', a => {
      const p = track.pos(s0 + zones.chainB); // il motore in cima alla salita
      if (!snd || snd.a !== a) setup(a);
      provaContinua(a, 'montagne-catena', p, (a, out) => {
        const o = a.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 48;
        const f = a.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 260;
        const g = a.createGain();
        g.gain.value = 0.12;
        o.connect(f).connect(g).connect(out);
        o.start();
        for (let i = 0; i < 14; i++) {
          hit(out, 2200, 3, 0.05, 0.3, 0.2 + i * 0.18);
          hit(out, 700, 2, 0.08, 0.2, 0.2 + i * 0.18);
        }
        return [o];
      });
    });
  }
  function hit(out, freq, q, decay, lvl, delay = 0) {
    const a = snd.a;
    const t0 = a.currentTime + delay;
    const src = a.createBufferSource();
    src.buffer = snd.buf;
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = a.createGain();
    g.gain.setValueAtTime(lvl, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    src.connect(f).connect(g).connect(out);
    src.start(t0, Math.random());
    src.stop(t0 + decay + 0.05);
  }
  function onChain(d) {
    return (zones.chains || [[zones.chainA, zones.chainB]]).some(([a, b]) => d >= a && d <= b);
  }
  function suoni(dt, aboard) {
    const a = ctx();
    if (!a || !aboard) {
      // senza nessuno sopra il treno tace; si ricomincia da capo quando sale qualcuno
      wasRun = !!train.dep;
      stopped = !train.dep || Math.abs(train.v) < 0.05;
      lastBar = train.bar;
      if (snd) for (const c of snd.cars) c.g.gain.value = c.hg.gain.value = c.tg.gain.value = 0;
      if (snd) snd.motor.g.gain.value = 0;
      return;
    }
    if (!snd || snd.a !== a) setup(a);
    const now = a.currentTime;
    const v = Math.abs(train.v);
    let chainOn = false;
    for (let i = 0; i < 2; i++) {
      const c = snd.cars[i];
      const p = cars[i].position;
      c.p.positionX.setTargetAtTime(p.x, now, 0.03);
      c.p.positionY.setTargetAtTime(p.y, now, 0.03);
      c.p.positionZ.setTargetAtTime(p.z, now, 0.03);
      const d = train.d - (i ? GAP : 0);
      const sT = s0 + d;
      const k = Math.hypot(...track.curv(sT));
      // rombo: sale col quadrato della velocità fino a ~25 m/s, di più nelle curve strette
      const roar = Math.min(1, (v / 22) ** 1.4) * (1 + Math.min(1.2, k * 6));
      c.g.gain.setTargetAtTime(0.28 * Math.min(1.6, roar), now, 0.08);
      c.lp.frequency.setTargetAtTime(140 + v * 38 + k * 900, now, 0.08);
      // pinze magnetiche: soffio quando frenano davvero
      const braking = train.dep && d >= zones.brakeA && d <= zones.brakeB && train.a < -1;
      c.hg.gain.setTargetAtTime(braking ? Math.min(0.25, -train.a * 0.05) : 0, now, 0.1);
      // ruote motrici della stazione: in partenza fino ai piedi della salita, in arrivo dalla fine delle pinze
      const tires = train.dep && v > 0.1 && (d < zones.tiresOut || d >= zones.tiresIn);
      c.tg.gain.setTargetAtTime(tires ? 0.05 + 0.05 * Math.min(1, v / 3) : 0, now, 0.1);
      c.tf.frequency.setTargetAtTime(400 + v * 120, now, 0.1);
      // i piloni: le ruote che passano sopra ogni appoggio (uno ogni 6 m) fanno vibrare il binario
      if (train.dep && v > 2) {
        c.pil += v * dt;
        if (c.pil > 6) {
          c.pil -= 6;
          hit(c.p, 170, 1, 0.07, 0.12 * Math.min(1, v / 15));
        }
      }
      // catena: un «clac» ogni 25 cm percorsi sui denti
      if (train.dep && v > 0.2 && onChain(d)) {
        chainOn = true;
        c.tick += v * dt;
        if (c.tick > 0.25) {
          c.tick -= 0.25;
          hit(c.p, 2200, 3, 0.05, 0.3);
          hit(c.p, 700, 2, 0.08, 0.2);
        }
      }
    }
    snd.motor.g.gain.setTargetAtTime(chainOn ? 0.12 : 0, now, 0.4);
    // barre: un colpo quando arrivano giù o tornano su
    const b = train.bar;
    if ((lastBar < 0.98 && b >= 0.98) || (lastBar > 0.02 && b <= 0.02)) {
      hit(snd.cars[0].p, 500, 1.5, 0.12, 0.6);
      hit(snd.cars[1].p, 500, 1.5, 0.12, 0.6, 0.06);
    }
    lastBar = b;
    // stazione: sbuffo dei freni ad aria quando il treno si ferma alla fine della corsa
    const fermo = !train.dep || v < 0.05;
    if (fermo && !stopped && train.dep) {
      hit(snd.cars[0].p, 3200, 0.6, 0.9, 0.35);
      hit(snd.cars[1].p, 2800, 0.6, 0.9, 0.3, 0.05);
    }
    stopped = fermo;
    // il campanello di stazione quando il treno parte
    if (train.dep && !wasRun) {
      const st = snd.cars[0].p;
      for (let i = 0; i < 3; i++) {
        const o = a.createOscillator();
        const g = a.createGain();
        const t0 = now + i * 0.35;
        o.type = 'triangle';
        o.frequency.value = 1175;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
        o.connect(g).connect(st);
        o.start(t0);
        o.stop(t0 + 0.35);
      }
    }
    wasRun = !!train.dep;
  }
}
