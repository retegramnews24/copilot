// Lunapark, tappa 3: il calcinculo si usa davvero (docs/lunapark.md, «Calcinculo»).
// All'ingresso (lato est, verso il viale): 1 gettone nella gettoniera, i cancelletti si aprono, si sale sulla pedana e
// ci si siede su un seggiolino libero mentre la giostra è ferma. Vuota sta ferma; 15 s dopo che si siede il primo
// parte (rides.js), gira 90 s (50 a piena velocità) con l'ombrellone che ondeggia, rallenta e si ferma; a fine giro il
// gioco ti fa scendere.
// Si guarda solo dagli occhi. Gioco della coda (scelte del proprietario): «Slancio» dà una piccola spinta al tuo
// seggiolino, «Spingi» dà una spinta grande al seggiolino occupato davanti a te; chi passa vicino alla coda e preme
// «Afferra» la prende. Il premio (5 gettoni) c'è solo con almeno due persone sulla giostra, una volta per giro.
// Misure dal modello (three: x, y, z): centro (-38, -12), pedana alta 40 cm fino a 9 m, recinto a 14 m con
// l'ingresso a x -23,8 (cancelletti a z -10,98 e -13,02), gettoniera a z -10,75; seggiolini col gancio in alto
// (origine) e la seduta 8,45 m sotto; coda appesa in punta al braccio del palo, il pon pon 2,7 m sotto.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { createCoinSlot } from '../lobby3d/coin-slot.js?v=bfa041cf8b';
import { makeCorpo } from './corpo.js?v=6c1475327e';
import { sorgente, registraProva, provaContinua } from './sorgenti.js?v=479b3c37c3';

const C = new THREE.Vector3(-38, 0, -12);
const FENCE = 14;
const PED_R = 9;
const GATE = { x: -23.8, z: -12 };
const SEAT_Y = -8.45; // seduta sotto il gancio
const HAND = new THREE.Vector3(0, -7.75, 0.3); // dove arriva la mano, in coordinate del seggiolino

export function makeCalcinculo({ park, chairs, pay, win, notice, audio, soundOk, myId }) {
  if (!chairs) return null;
  // suoni (in fondo al file): sorgenti create al primo suono, l'angolo di prima per la velocità, giro in corso
  let snd = null;
  let lastAng = null;
  let wasRunning = false;
  let braked = false;
  const gates = [park.getObjectByName('calcinculo_anta_sx'), park.getObjectByName('calcinculo_anta_dx')];
  const gateRot = gates.map(g => g?.rotation.y || 0);
  let gateOpen = 0;
  const getto = park.getObjectByName('calcinculo_gettoniera');
  const slot = getto ? createCoinSlot({ scene: getto }, { label: 'CALCINCULO' }) : null;
  const coda = park.getObjectByName('calcinculo_coda');
  const codaY = coda?.position.y || 6.4;
  const pompon = new THREE.Vector3();
  const s = {
    phase: 'fuori',
    seat: -1,
    started: false,
    cycleId: -1,
    grabUntil: 0,
    codaTaken: -1,
    pushN: 0,
    pushT: -1,
    lastSelf: 0
  };
  const M = new THREE.Matrix4();
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const qy = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const corpo = makeCorpo();
  // Il giro (scelta del proprietario): senza nessuno seduto la giostra sta ferma; chi si siede per primo fissa la
  // partenza 15 s dopo e la manda nella posa (dep); tutti usano la più vecchia, così parte per tutti insieme.
  const WAIT = 15;
  const run = { dep: 0 };
  // il giro da cui sei sceso con Esc mentre girava (finché non finisce)
  const ghost = () => s.ghost && serverNow() < s.ghost + chairs.runFor * 1000;
  function giro(peers) {
    const now = serverNow();
    const list = s.phase === 'seduto' && s.dep ? [s.dep] : [];
    if (ghost()) list.push(s.ghost);
    // anche chi è sceso con la giostra in moto manda il suo giro (dep senza posto): finisce per tutti, non di colpo
    for (const c of peers.values())
      if (c.goal?.ride === 'calcinculo' && Number.isFinite(c.goal.dep) && c.goal.dep > 0) list.push(c.goal.dep);
    let dep = 0;
    for (const d of list) if (now < d + chairs.runFor * 1000 && (!dep || d < dep)) dep = d;
    run.dep = dep;
    chairs.setDep(dep);
  }
  const cycleNo = () => run.dep; // il giro di adesso (per la coda presa)

  const rOf = (x, z) => Math.hypot(x - C.x, z - C.z);
  const inGate = (x, z) => Math.abs(z - GATE.z) < 0.95 && x > GATE.x - 0.6 && x < GATE.x + 0.3;
  const region = (x, z) =>
    rOf(x, z) < FENCE + 0.6 || (x > GATE.x - 0.6 && x < GATE.x + 0.8 && Math.abs(z - GATE.z) < 1.7);
  // un punto del seggiolino i nel mondo; le misure sono quelle della fila esterna, nella fila interna il seggiolino
  // sta più in basso nel suo modello (drop)
  const seatWorld = (i, v) => {
    const o = chairs.seats[i].s;
    o.updateWorldMatrix(true, false);
    const p = v.clone();
    p.y -= chairs.seats[i].drop || 0;
    return p.applyMatrix4(o.matrixWorld);
  };
  // il seggiolino a terra più vicino (quando la giostra è ferma): la sua seduta
  const taken = peers => {
    const u = new Set();
    for (const c of peers.values()) if (c.goal?.ride === 'calcinculo' && c.goal.seat >= 0) u.add(c.goal.seat);
    return u;
  };
  function nearestFree(pos, peers) {
    const used = taken(peers);
    let best = -1;
    let bd = 1.3;
    chairs.seats.forEach((k, i) => {
      if (used.has(i)) return;
      const p = seatWorld(i, new THREE.Vector3(0, SEAT_Y, 0));
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }
  // il seggiolino occupato davanti al tuo (nel senso di marcia), entro 40°
  function ahead(peers) {
    const me = chairs.seats[s.seat];
    let best = -1;
    let bd = 0.7;
    for (const c of peers.values()) {
      const g = c.goal;
      if (g?.ride !== 'calcinculo' || !(g.seat >= 0) || g.seat === s.seat || !chairs.seats[g.seat]) continue;
      let d = chairs.seats[g.seat].angle - me.angle;
      d = ((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (d > 0 && d < bd) {
        bd = d;
        best = g.seat;
      }
    }
    return best;
  }
  const riders = peers =>
    1 + [...peers.values()].filter(c => c.goal?.ride === 'calcinculo' && c.goal.seat >= 0).length;
  function putOnSeat(root, i, sitFn) {
    const o = chairs.seats[i].s;
    o.updateWorldMatrix(true, false);
    M.copy(o.matrixWorld);
    tmp.set(0, SEAT_Y + 0.08 - 0.66 - (chairs.seats[i].drop || 0), -0.05).applyMatrix4(M);
    root.position.copy(tmp);
    M.decompose(new THREE.Vector3(), q, new THREE.Vector3());
    root.quaternion.copy(q); // il seggiolino guarda verso il suo +z, come il personaggio
    sitFn();
  }

  proveAscolto();
  return {
    id: 'calcinculo',
    allowed(x, z) {
      if (!region(x, z)) return null;
      const r = rOf(x, z);
      if (r < 1.3) return false; // la colonna
      // fuori dal recinto si cammina libero; sulla linea del recinto si passa solo dai cancelletti aperti (prima il
      // muro invisibile stava fino a 60 cm fuori dal recinto e chi arrivava di sbieco non trovava il passaggio)
      if (r > FENCE + 0.3 && !inGate(x, z)) return true;
      if (r > FENCE - 0.15) return inGate(x, z) && gateOpen > 0.8;
      return s.phase !== 'fuori';
    },
    ground(x, z) {
      if (!region(x, z)) return null;
      const r = rOf(x, z);
      if (r < PED_R) return 0.4;
      if (r < PED_R + 0.8) return 0.4 * (1 - (r - PED_R) / 0.8);
      return 0.03;
    },
    riding: () => s.phase === 'seduto',
    seated: () => s.phase === 'seduto',
    action(pos, peers) {
      const running = chairs.running();
      if (s.phase === 'seduto') {
        if (!running)
          return {
            label:
              'Aspetta: la giostra parte tra ' +
              Math.max(0, Math.ceil((run.dep - serverNow()) / 1000)) +
              ' s',
            act: null
          };
        const hand = seatWorld(s.seat, HAND);
        const free = s.codaTaken !== cycleNo();
        if (free && hand.distanceTo(pompon) < 4)
          return { label: 'Afferra la coda!', act: () => (s.grabUntil = performance.now() + 500) };
        return {
          label: 'Slancio',
          act: () => {
            if (performance.now() - s.lastSelf < 1000) return;
            s.lastSelf = performance.now();
            chairs.seats[s.seat].kick('slancio'); // un colpo in avanti (rides.js: la fisica fa il resto)
            colpo(s.seat, 0.5);
          }
        };
      }
      const nearSlot = Math.hypot(pos.x - (GATE.x + 0.8), pos.z - (GATE.z + 1.25)) < 1.3;
      if (s.phase === 'fuori' && nearSlot)
        return {
          label: 'Metti 1 gettone · Calcinculo',
          act: async () => {
            if (!(await pay('luna-calcinculo'))) return;
            s.phase = 'pagato';
            slot?.insert(performance.now() / 1000);
          }
        };
      if (s.phase === 'pagato') {
        if (running && rOf(pos.x, pos.z) < FENCE)
          return {
            label:
              'La giostra gira: aspetta che si fermi (' + Math.ceil(chairs.runFor - chairs.cycle()) + ' s)',
            act: null
          };
        const i = nearestFree(pos, peers);
        if (i >= 0)
          return {
            label: 'Siediti sul seggiolino',
            act: () => {
              s.phase = 'seduto';
              s.seat = i;
              // si parte con chi aspetta già, altrimenti tra 15 s
              s.dep = run.dep > serverNow() ? run.dep : serverNow() + WAIT * 1000;
              s.started = false;
              s.camSet = false;
            }
          };
        if (rOf(pos.x, pos.z) < FENCE) return { label: 'Vai vicino a un seggiolino libero', act: null };
        if (nearSlot) return { label: 'Cancelletti aperti · entra', act: null };
      }
      return null;
    },
    // Esc (o «Scendi» sul telefono). Giostra ferma: ti alzi accanto al seggiolino e il gettone vale ancora (ti puoi
    // risedere). Giostra in moto: ti ritrovi fuori dai cancelletti e la giostra finisce il giro per gli altri (scelta
    // del proprietario, 2 dicembre 2026)
    scendi(me, pos) {
      if (s.phase !== 'seduto') return false;
      const running = chairs.running();
      const p = seatWorld(s.seat, new THREE.Vector3(0, SEAT_Y, 0));
      if (running) {
        s.ghost = s.dep; // il giro resta quello: senza nessuno seduto la giostra non si ferma di colpo
        s.phase = 'fuori';
        pos.set(GATE.x + 1.3, 0.03, GATE.z);
        notice?.('Sei sceso dal calcinculo');
      } else {
        const toC = new THREE.Vector3(C.x - p.x, 0, C.z - p.z).normalize();
        s.phase = 'pagato';
        pos.set(p.x + toC.x * 0.9, 0.4, p.z + toC.z * 0.9);
        notice?.('Ti sei alzato: il gettone vale ancora, puoi risederti');
      }
      s.seat = -1;
      s.dep = 0;
      s.started = false;
      if (me) {
        me.root.visible = true;
        me.root.quaternion.identity();
      }
      return true;
    },
    // secondo tasto, in giro: spingere il seggiolino davanti
    action2(pos, peers) {
      if (s.phase !== 'seduto' || !chairs.running()) return null;
      const a = ahead(peers);
      if (a < 0) return null;
      return {
        label: 'Spingi',
        act: () => {
          if (performance.now() - s.lastSelf < 900) return;
          s.lastSelf = performance.now();
          chairs.seats[a].kick('spinta');
          colpo(a, 1);
          s.pushN++;
          s.pushT = a;
        }
      };
    },
    // seduto: il seggiolino porta te e la telecamera (solo dagli occhi)
    ride(dt, lx, lz, me, pos, camera, cam, peers) {
      putOnSeat(me.root, s.seat, () => me.sit());
      me.root.visible = false;
      pos.copy(me.root.position);
      const o = chairs.seats[s.seat].s;
      const eye = seatWorld(s.seat, new THREE.Vector3(0, SEAT_Y + 0.72, 0.02));
      o.updateWorldMatrix(true, false);
      o.matrixWorld.decompose(tmp, q, new THREE.Vector3());
      // dove guardi: avanti (il +z del seggiolino) girato dalla telecamera; appena seduto si guarda avanti
      if (!s.camSet) {
        cam.yaw = Math.PI;
        cam.pitch = 0.1;
        s.camSet = true;
        corpo.reset();
      }
      // la vista segue il seggiolino anche quando si inclina e dondola, e la testa sente le spinte (corpo.js):
      // nel giro la forza centrifuga la porta verso fuori, lo slancio e le spinte la fanno ondeggiare
      corpo.update(dt, eye, q);
      corpo.camera(camera, eye, q, cam.yaw - Math.PI, cam.pitch);
      // la coda: se la mano passa vicino mentre «Afferra» è premuto, è tua
      const running = chairs.running();
      if (running) s.started = true;
      if (running && s.codaTaken !== cycleNo() && performance.now() < s.grabUntil) {
        const hand = seatWorld(s.seat, HAND);
        if (hand.distanceTo(pompon) < 0.6) {
          s.codaTaken = cycleNo();
          s.grabUntil = 0;
          if (riders(peers) >= 2) {
            win('luna-calcinculo', run.dep);
            notice?.('Hai preso la coda! 5 gettoni nel vassoio della macchinetta del cambio');
          } else notice?.("Presa! Il premio c'è con almeno due persone sulla giostra");
        }
      }
      // fine del giro: la giostra si ferma e il gioco ti fa scendere accanto al seggiolino
      if (s.started && !running) {
        const p = seatWorld(s.seat, new THREE.Vector3(0, SEAT_Y, 0));
        const toC = new THREE.Vector3(C.x - p.x, 0, C.z - p.z).normalize();
        s.phase = 'sceso';
        s.seat = -1;
        s.dep = 0;
        me.root.visible = true;
        me.root.quaternion.identity();
        pos.set(p.x + toC.x * 0.9, 0.4, p.z + toC.z * 0.9);
        notice?.('Giro finito: esci dai cancelletti');
        return 'sceso';
      }
      return null;
    },
    placePeer(c, g, dt) {
      if (!(g.seat >= 0) || !chairs.seats[g.seat]) return false;
      putOnSeat(c.root, g.seat, () => c.sit());
      // spinte e coda viste dagli altri: arrivano nella posa
      if (g.sp && g.sp !== c.seenPush && g.spT >= 0 && chairs.seats[g.spT] && c.seenPush !== undefined) {
        chairs.seats[g.spT].kick('spinta');
        colpo(g.spT, 1);
      }
      c.seenPush = g.sp || 0;
      if (g.cd === cycleNo()) s.codaTaken = g.cd;
      return true;
    },
    pose() {
      if (s.phase === 'pagato') return { ride: 'calcinculo', cab: -1, ...(ghost() ? { dep: s.ghost } : {}) };
      if (s.phase !== 'seduto') return ghost() ? { ride: 'calcinculo', dep: s.ghost } : {};
      return {
        ride: 'calcinculo',
        cab: 0,
        seat: s.seat,
        dep: s.dep,
        sp: s.pushN,
        spT: s.pushT,
        ...(cycleNo() && s.codaTaken === cycleNo() ? { cd: s.codaTaken } : {})
      };
    },
    update(t, dt, pos, peers) {
      giro(peers);
      // stesso seggiolino di un amico (seduti nello stesso mezzo secondo): resta chi ha l'id più basso, l'altro si
      // alza e ne sceglie un altro (analisi Fable, area 12)
      if (s.phase === 'seduto' && !chairs.running()) {
        const mine = String(myId?.() ?? '');
        for (const c of peers.values())
          if (c.goal?.ride === 'calcinculo' && c.goal.seat === s.seat && String(c.id ?? '') < mine) {
            s.phase = 'pagato';
            s.dep = 0;
            notice?.("Quel seggiolino l'ha preso un amico: scegline un altro");
            break;
          }
      }
      // in attesa: se un amico si è seduto prima, si parte con lui
      if (s.phase === 'seduto' && run.dep && run.dep < s.dep && serverNow() < s.dep) s.dep = run.dep;
      // chi è seduto dove: un seggiolino con una persona pesa di più e oscilla diversamente (rides.js)
      for (const k of chairs.seats) k.occ = false;
      if (s.phase === 'seduto' && chairs.seats[s.seat]) chairs.seats[s.seat].occ = true;
      for (const c of peers.values())
        if (c.goal?.ride === 'calcinculo' && chairs.seats[c.goal.seat]) chairs.seats[c.goal.seat].occ = true;
      if (s.phase === 'pagato' && rOf(pos.x, pos.z) > FENCE + 8) s.phase = 'fuori';
      if (s.phase === 'sceso' && rOf(pos.x, pos.z) > FENCE + 0.7) s.phase = 'fuori';
      // cancelletti: per chi ha pagato, per chi esce, e per gli amici che entrano
      const near = p => Math.abs(p.x - GATE.x) < 2.5 && Math.abs(p.z - GATE.z) < 2;
      let want = (s.phase === 'pagato' || s.phase === 'sceso') && near(pos);
      if (!want && near(pos) && rOf(pos.x, pos.z) < FENCE) want = true;
      for (const c of peers.values())
        if (c.goal?.ride === 'calcinculo' && c.goal.cab === -1 && near(c.root.position)) want = true;
      gateOpen = THREE.MathUtils.clamp(gateOpen + (want ? dt * 1.6 : -dt * 1.2), 0, 1);
      const e = gateOpen * gateOpen * (3 - 2 * gateOpen);
      if (gates[0]) gates[0].rotation.y = gateRot[0] + e * (Math.PI / 2);
      if (gates[1]) gates[1].rotation.y = gateRot[1] - e * (Math.PI / 2);
      slot?.update(t, s.phase === 'pagato', false);
      // la coda: l'operatore la alza e la abbassa piano; presa, sparisce fino al giro dopo
      if (coda) {
        const taken = s.codaTaken === cycleNo() && chairs.running();
        coda.visible = !taken;
        // la coda sta più in fuori e più in alto di dove passa la mano senza slancio (palo e braccio rifatti in
        // Blender): serve lo slancio, o meglio la spinta di chi sta dietro
        coda.position.y = codaY + Math.sin(t * 0.45) * 0.2 + Math.sin(t * 1.3) * 0.06;
        coda.rotation.z = Math.sin(t * 1.7) * 0.08;
        pompon.set(coda.position.x, coda.position.y - 2.7, coda.position.z);
      }
      suoni(dt, pos);
    }
  };

  // ---------- suoni (sintetici, ognuno alla sua sorgente; richiesta del proprietario) ----------
  // - il motore nella colonna: ronzio che sale di tono con la velocità della giostra;
  // - l'aria dei seggiolini: fruscio dal seggiolino che ti passa più vicino, forte col quadrato della velocità;
  // - le catene: tintinnii dai seggiolini, più fitti quando la giostra gira e quando dondolano;
  // - il campanello dell'operatore alla partenza e lo sbuffo dei freni ad aria quando comincia a rallentare;
  // - slancio e spinta: un colpo sordo dal seggiolino.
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
  // motore unico dei suoni del parco (sorgenti.js)
  function panner(a, p, id, fissa = false) {
    return sorgente(a, id, p, { fissa });
  }
  function setup(a) {
    snd = { a, noise: null };
    // il motore, a metà colonna
    const mot = panner(a, new THREE.Vector3(C.x, 5, C.z), 'calcinculo-motore', true);
    const o = a.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 40;
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    const g = a.createGain();
    g.gain.value = 0;
    o.connect(lp).connect(g).connect(mot);
    o.start();
    // l'aria: un fruscio che segue il seggiolino più vicino
    const air = panner(a, new THREE.Vector3(C.x, 4, C.z), 'calcinculo-aria', true);
    const n = a.createBufferSource();
    n.buffer = noiseBuf(a);
    n.loop = true;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.7;
    const ag = a.createGain();
    ag.gain.value = 0;
    n.connect(bp).connect(ag).connect(air);
    n.start();
    Object.assign(snd, { o, lp, g, air, ag, bp });
  }
  function shot(p, kind, level = 1) {
    const a = snd.a;
    const out = panner(a, p, kind === 'catena' ? 'calcinculo-catena' : 'calcinculo-colpo');
    const t0 = a.currentTime;
    const tone = (f, dec, lvl, type = 'sine', to = f, d = 0) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t0 + d);
      o.frequency.exponentialRampToValueAtTime(to, t0 + d + dec);
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(lvl * level, t0 + d + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dec);
      o.connect(g).connect(out);
      o.start(t0 + d);
      o.stop(t0 + d + dec + 0.05);
    };
    const burst = (type, f, q, dec, lvl, d = 0) => {
      const n = a.createBufferSource();
      n.buffer = noiseBuf(a);
      const fl = a.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      fl.Q.value = q;
      const g = a.createGain();
      g.gain.setValueAtTime(lvl * level, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dec);
      n.connect(fl).connect(g).connect(out);
      n.start(t0 + d, Math.random());
      n.stop(t0 + d + dec + 0.05);
    };
    if (kind === 'catena') {
      // anelli d'acciaio che battono: due o tre tic brillanti
      for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++)
        tone(3000 + Math.random() * 2500, 0.06, 0.02, 'sine', 2600, i * 0.03);
    } else if (kind === 'campanello') {
      // il campanello dell'operatore: «drin» elettrico
      for (let i = 0; i < 14; i++) tone(1850, 0.05, 0.05, 'square', 1800, i * 0.06);
    } else if (kind === 'freni') {
      burst('highpass', 3000, 0.6, 1.2, 0.12);
    } else if (kind === 'colpo') {
      burst('lowpass', 300, 0.8, 0.15, 0.4);
      tone(120, 0.12, 0.15, 'sine', 70);
    }
  }
  // prove d'ascolto (pagina di ascolto locale): motore e aria come a giostra lanciata, catene, colpo, campanello, freni
  // (si chiama prima del return della giostra)
  function proveAscolto() {
    registraProva('calcinculo-motore', a => {
      const p = new THREE.Vector3(C.x, 5, C.z); // il motore, a metà colonna
      if (!snd || snd.a !== a) setup(a);
      provaContinua(a, 'calcinculo-motore', p, (a, out) => {
        const o = a.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 94;
        const lp = a.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 600;
        const g = a.createGain();
        g.gain.value = 0.06;
        o.connect(lp).connect(g).connect(out);
        o.start();
        return [o];
      });
    });
    registraProva('calcinculo-aria', a => {
      const p = new THREE.Vector3(C.x, 4, C.z);
      if (!snd || snd.a !== a) setup(a);
      provaContinua(a, 'calcinculo-aria', p, (a, out) => {
        const n = a.createBufferSource();
        n.buffer = noiseBuf(a);
        n.loop = true;
        const bp = a.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1220;
        bp.Q.value = 0.7;
        const g = a.createGain();
        g.gain.value = 0.1;
        n.connect(bp).connect(g).connect(out);
        n.start();
        return [n];
      });
    });
    registraProva('calcinculo-catena', a => {
      const p = new THREE.Vector3(C.x, 4, C.z);
      if (!snd || snd.a !== a) setup(a);
      for (let i = 0; i < 4; i++) setTimeout(() => shot(p, 'catena'), i * 250);
    });
    registraProva('calcinculo-colpo', a => {
      const p = new THREE.Vector3(C.x, 1.5, C.z);
      if (!snd || snd.a !== a) setup(a);
      shot(p, 'colpo');
      setTimeout(() => shot(p, 'campanello'), 500);
      setTimeout(() => shot(p, 'freni'), 1600);
    });
  }
  function colpo(i, level) {
    if (!snd || !ctx()) return;
    const p = new THREE.Vector3();
    chairs.seats[i]?.s.getWorldPosition(p);
    shot(p, 'colpo', level);
  }
  function suoni(dt, pos) {
    const a = ctx();
    if (!a) {
      if (snd) snd.g.gain.value = snd.ag.gain.value = 0;
      return;
    }
    if (!snd || snd.a !== a) setup(a);
    const now = a.currentTime;
    // velocità della giostra dall'angolo dell'ombrellone (0,9 rad/s a pieno)
    const ang = chairs.pivot.rotation.y;
    let w = lastAng == null || dt <= 0 ? 0 : (ang - lastAng) / dt;
    if (!Number.isFinite(w) || Math.abs(w) > 5) w = 0;
    lastAng = ang;
    const k = Math.min(1, Math.abs(w) / 0.9);
    snd.o.frequency.setTargetAtTime(38 + 70 * k, now, 0.3);
    snd.lp.frequency.setTargetAtTime(200 + 500 * k, now, 0.3);
    snd.g.gain.setTargetAtTime(k > 0.01 ? 0.02 + 0.05 * k : 0, now, 0.3);
    // il seggiolino più vicino a te: da lì il fruscio
    let best = null;
    let bd = 1e9;
    const p = new THREE.Vector3();
    for (const st of chairs.seats) {
      st.s.getWorldPosition(p);
      const d = p.distanceToSquared(pos);
      if (d < bd) {
        bd = d;
        best = p.clone();
      }
    }
    if (best) {
      snd.air.positionX.setTargetAtTime(best.x, now, 0.05);
      snd.air.positionY.setTargetAtTime(best.y, now, 0.05);
      snd.air.positionZ.setTargetAtTime(best.z, now, 0.05);
    }
    snd.ag.gain.setTargetAtTime(0.16 * k * k, now, 0.15);
    snd.bp.frequency.setTargetAtTime(500 + 900 * k, now, 0.2);
    // catene: tintinnii da seggiolini a caso
    if (Math.random() < dt * (0.5 + 10 * k)) {
      const st = chairs.seats[Math.floor(Math.random() * chairs.seats.length)];
      st.s.getWorldPosition(p);
      shot(p.clone().add(new THREE.Vector3(0, 3, 0)), 'catena', 0.6 + 0.4 * k);
    }
    // partenza e frenata
    const running = chairs.running();
    const c = chairs.cycle();
    if (running && !wasRunning) {
      shot(new THREE.Vector3(C.x, 1.5, C.z), 'campanello');
      braked = false;
    }
    if (running && !braked && c > chairs.runFor - 20) {
      braked = true;
      shot(new THREE.Vector3(C.x, 2, C.z), 'freni');
    }
    wasRunning = running;
  }
}
