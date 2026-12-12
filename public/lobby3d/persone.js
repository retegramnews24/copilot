import {
  animateCharacter,
  actCharacter,
  ARM_LEN,
  setLook,
  makeCharacter
} from '../personaggio/personaggio.js?v=c9e924cead';
import * as THREE from 'three';
import { gameTitle } from '../game-info.js?v=a5c9f00cef';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { nameTag } from './textures.js?v=0545bdbd8d';
import { blip } from '../suoni-brevi.js?v=2938b5dc93';
import { cuoriDiAltri } from './quadri-memoria.js?v=ee759b0703';

export function buildPeers(kit) {
  const {
    COIN_SLOT,
    app,
    bacheca,
    cat,
    cinemaFloor,
    downArm,
    me,
    peerDrink,
    peerJump,
    peerMachines,
    peerSnack,
    peers,
    playing,
    porte,
    pos,
    scene,
    shirtName,
    spots,
    tableFootball,
    tables,
    zoneSound
  } = kit;
  // gli altri che camminano: il personaggio va verso l'ultima posizione ricevuta, gira piano e muove le gambe
  let peerDt = 1 / 60;
  function walkPose(c, p) {
    if (c === me) return null; // il tuo personaggio lo muovi tu
    const w = c.walk || (c.walk = { x: p.x, z: p.z, yaw: p.yaw });
    const k = 1 - Math.exp(-peerDt * 7);
    const ox = w.x,
      oz = w.z;
    w.x += (p.x - w.x) * k;
    w.z += (p.z - w.z) * k;
    let d = p.yaw - w.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    w.yaw += d * Math.min(1, peerDt * 10);
    const speed = Math.hypot(w.x - ox, w.z - oz) / Math.max(1e-3, peerDt);
    w.speed = (w.speed || 0) + (speed - (w.speed || 0)) * Math.min(1, peerDt * 8);
    c.root.position.set(w.x, 0, w.z);
    c.root.rotation.set(0, w.yaw, 0);
    for (const arm of c.arms) {
      arm.quaternion.identity();
      arm.scale.y = 1;
    }
    c.lookYaw = Number(p.look) || 0;
    c.lookPitch = 0;
    animateCharacter(c, w.speed < 0.15 ? 0 : w.speed, peerDt, kit.t);
    actCharacter(
      c,
      { crouch: p.crouch, guard: p.guard, hold: !!p.snack, hold2: !!p.drink && !p.drink.cup },
      peerDt,
      kit.t
    );
    peerJump(c);
    // all'altezza del pavimento dove si trova: nel cinema la rampa scende (prima restava a quota 0, cioè sospeso in
    // aria per chi guardava, 5 dicembre 2026). Va aggiunto dopo animateCharacter, che riscrive l'altezza a ogni
    // fotogramma (il dondolio del passo), come per il proprio personaggio in movimento.js.
    c.root.position.y += cinemaFloor(w.x, w.z);
    return { x: w.x, z: w.z, yaw: w.yaw };
  }
  function seatPose(c, p) {
    if (c === me) return null;
    c.walk = null;
    c.root.position.set(p.x, (Number(p.y) || 0) - 0.16, p.z);
    c.root.rotation.set(0, Number.isFinite(p.yaw) ? p.yaw : Math.PI, 0);
    sitJoints(c);
    const k = Math.min(1, peerDt * 8);
    c.head.rotation.y += (Math.max(-1.2, Math.min(1.2, Number(p.look) || 0)) - c.head.rotation.y) * k;
    c.head.rotation.x += (-(Number(p.pitch) || 0) * 0.8 - c.head.rotation.x) * k;
    c.torso.rotation.y = 0;
    c.root.updateMatrixWorld(true);
    return { x: p.x, z: p.z };
  }
  // seduto: cosce in avanti, ginocchia piegate ad angolo retto, mani appoggiate sulle gambe
  function sitJoints(c) {
    for (const leg of c.legs) leg.rotation.set(Math.PI / 2, 0, 0);
    for (const knee of c.knees) knee.rotation.set(-Math.PI / 2, 0, 0);
    for (const arm of c.arms) {
      arm.quaternion.identity();
      arm.scale.y = 1;
      arm.rotation.set(0.3, 0, 0);
    }
    for (const elbow of c.elbows) elbow.rotation.set(0.85, 0, 0);
  }
  function modelPose(c, p) {
    if (!p) return null;
    if (p.station === 'seat') return Number.isFinite(p.x) && Number.isFinite(p.z) ? seatPose(c, p) : null;
    if (p.station === 'walk') return Number.isFinite(p.x) && Number.isFinite(p.z) ? walkPose(c, p) : null;
    if (c !== me) c.walk = null;
    let anchor;
    if (p.station === 'balilla') anchor = tableFootball.pose(p.slot, p.mode, p.pair);
    else if (p.station === 'flipper' || p.station === 'flipper-gt') {
      // mani sui pulsanti dei flipper (o la destra sul pomello della leva), braccia sempre attaccate
      const t = tables[p.station === 'flipper-gt' ? 'gt' : 'gp'];
      const st = t.stand(),
        hs = t.hands(p.slot | 0, c === me ? t.plunger() : 0);
      if (!hs) return null;
      const lx = v => (v.x - st.x) * Math.cos(st.yaw) - (v.z - st.z) * Math.sin(st.yaw);
      hs.sort((a, b) => lx(a) - lx(b));
      anchor = { x: st.x, z: st.z, yaw: st.yaw, handles: hs };
    } else {
      const station = spots.find(s => s.station === p.station);
      if (!station) return null;
      // seduti al cabinato da guida di Binotto GT: sul sedile, mani sul volante (cabinati-gt.js)
      if (station.posti) {
        const q = station.posti[Math.min(station.posti.length - 1, Math.max(0, p.slot | 0))];
        if (c !== me) c.walk = null;
        c.root.position.set(q.x, q.y, q.z);
        c.root.rotation.set(0, q.yaw, 0);
        sitJoints(c);
        for (const e of c.elbows) e.rotation.set(0, 0, 0);
        c.root.updateMatrixWorld(true);
        c.arms.forEach((arm, i) => {
          const tip = c.root.worldToLocal(q.mani[i].clone()).sub(arm.position);
          arm.quaternion.setFromUnitVectors(downArm, tip.clone().normalize());
          arm.scale.y = tip.length() / ARM_LEN;
        });
        return { x: q.x, z: q.z, yaw: q.yaw };
      }
      const yaw = station.yaw,
        cs = Math.cos(yaw),
        sn = Math.sin(yaw);
      // cabinati a più posti: ognuno davanti alla sua pulsantiera
      const n = station.seats || 1,
        slot = Math.min(n - 1, Math.max(0, p.slot | 0)),
        ox = (slot - (n - 1) / 2) * (station.gap || 0);
      const hs = station.handles?.[slot] || [
        [-0.18, 1.15],
        [0.12, 1.07]
      ];
      anchor = {
        x: station.x + 0.13 * sn + ox * cs,
        z: station.z + 0.13 * cs - ox * sn,
        yaw,
        handles: hs.map(
          ([x, y]) => new THREE.Vector3(station.x + x * cs - 0.25 * sn, y, station.z - x * sn - 0.25 * cs)
        )
      };
    }
    c.root.position.set(anchor.x, 0, anchor.z);
    c.root.rotation.y = anchor.yaw;
    for (const e of c.elbows) e.rotation.set(0, 0, 0); // braccia tese fino alle manopole
    for (const k of c.knees) k.rotation.set(0, 0, 0);
    c.root.updateMatrixWorld(true);
    c.arms.forEach((arm, i) => {
      const tip = c.root.worldToLocal(anchor.handles[i].clone()).sub(arm.position);
      arm.quaternion.setFromUnitVectors(downArm, tip.clone().normalize());
      arm.scale.y = tip.length() / ARM_LEN;
    });
    return anchor;
  }
  // dove sta chi gioca: tavolo o cabinato del suo gioco (dalle partite aperte nella Lobby)
  const slugOf = t =>
    String(t)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  function activityPose(user) {
    const room = user.game || user.viewingRoom;
    if (!room) return null;
    const g = (app.board?.()?.games || []).find(x => x.room === room);
    if (!g) return null;
    const key = slugOf(gameTitle(g));
    let h = 0;
    for (const ch of String(user.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const seat = Math.max(
      0,
      (g.players || []).findIndex(pl => String(pl.id) === String(user.player))
    );
    const cab = spots.find(sp => sp.station === key);
    if (cab) return { station: key, slot: seat % (cab.seats || 1) };
    const tables = spots.filter(sp => sp.key === key);
    if (!tables.length) return null;
    const sp = tables[h % tables.length];
    if (sp.where === 'Sala tavoli' && seat < 2) {
      // seduto su una delle due sedie, rivolto al tavolo
      const side = seat ? 1 : -1;
      return {
        station: 'seat',
        x: sp.x + side * 1.24,
        z: sp.z,
        y: 0,
        yaw: (side * Math.PI) / 2,
        look: 0,
        pitch: 0.35
      };
    }
    // in piedi lungo il lato lungo del tavolo, rivolto al tavolo
    const zs = seat % 2 ? 1 : -1,
      x = sp.x + (((seat >> 1) % 3) - 1) * 0.6,
      z = sp.z + zs * (sp.hz + 0.45);
    return { station: 'walk', x, z, yaw: Math.atan2(0, zs) };
  }
  // Colpo (solo un effetto): prende chi è davanti, vicino (entro un metro e poco più). Se si sta riparando è parato.
  function punch() {
    if (kit.seating || bacheca.boardOpen || playing() || !kit.active) return;
    (me.fx || (me.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).punch = 0;
    kit.punchCount++;
    const fx = -Math.sin(kit.heading),
      fz = -Math.cos(kit.heading);
    let best = null,
      bd = 1.15;
    for (const [id, c] of peers) {
      if (!c.root.visible || c.pose?.station !== 'walk') continue;
      const dx = c.root.position.x - pos.x,
        dz = c.root.position.z - pos.z,
        d = Math.hypot(dx, dz);
      if (d < bd && d > 0.01 && (dx * fx + dz * fz) / d > 0.45) {
        bd = d;
        best = [id, c];
      }
    }
    // il colpo arriva quando il braccio cala (dopo circa 0,2 s), non al clic
    if (best)
      setTimeout(() => {
        const blocked = !!best[1].pose?.guard;
        kit.lastHit = { id: String(best[0]), n: ++kit.hitN, blocked };
        struck(String(best[0]), blocked, me);
      }, 200);
  }
  // colpo arrivato a qualcuno (anche a te): stelline se non era parato, e il suo suono
  function struck(id, blocked, from) {
    const mine = String(app.me?.()?.id ?? '') === id,
      target = mine ? me : peers.get(id);
    if (!target) return;
    if (!blocked)
      (target.fx || (target.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).starsUntil = kit.t + 2.6;
    const near = Math.hypot(target.root.position.x - pos.x, target.root.position.z - pos.z);
    if (mine || from === me || near < 6)
      fxSound(blocked ? 'block' : 'hit', mine || from === me ? 1 : Math.max(0.2, 1 - near / 6));
  }
  function fxSound(kind, level = 1) {
    const ctx = kit.audioContext;
    if (!kit.active || !soundAllowed() || ctx?.state !== 'running') return;
    if (!kit.fxNoise) {
      kit.fxNoise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
      const d = kit.fxNoise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const now = ctx.currentTime,
      out = ctx.createGain();
    out.gain.value = 0.5 * level;
    out.connect(ctx.destination);
    const burst = (freq, q, decay, lvl, delay = 0) => {
      const src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        g = ctx.createGain();
      src.buffer = kit.fxNoise;
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      g.gain.setValueAtTime(lvl, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + decay);
      src.connect(bp).connect(g).connect(out);
      src.start(now + delay);
      src.stop(now + delay + decay + 0.02);
    };
    const tone = (hz, decay, lvl, end = hz * 0.6) =>
      blip(ctx, out, { at: now, hz, to: end, decay, level: lvl });
    // colpo a segno: "pof" morbido e un piccolo tintinnio di stelline; parato: "tac" secco
    if (kind === 'hit') {
      burst(170, 1.2, 0.13, 0.9);
      tone(110, 0.12, 0.5);
      tone(1800, 0.25, 0.06, 2600);
      tone(2400, 0.2, 0.04, 3200);
    } else if (kind === 'step') {
      burst(105 + Math.random() * 35, 1, 0.1, 0.2);
      burst(210, 1.6, 0.05, 0.05);
    } else if (kind === 'land') {
      burst(150, 1.1, 0.16, 0.9);
      tone(85, 0.12, 0.45, 55);
    } else {
      burst(1500, 5, 0.06, 0.6);
      tone(820, 0.05, 0.18, 600);
    }
  }
  // nome sopra la testa degli altri (si legge da ogni lato)
  function headName(n) {
    const tag = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nameTag(String(n).slice(0, 22)), depthWrite: false, transparent: true })
    );
    tag.scale.set(0.9, 0.17, 1);
    tag.position.y = 2.05;
    return tag;
  }
  function placePeers() {
    const list = app.peers?.();
    if (!list) return;
    if (kit.peerList !== list) {
      kit.peerList = list;
      const present = new Set();
      for (const user of list) {
        if (String(user.id) === String(app.me?.()?.id)) continue;
        // chi gioca senza la 3D aperta (dalla Lobby classica) compare accanto al suo gioco: seduto al tavolo della sala
        // tavoli, in piedi al tavolo del biliardo, alla pulsantiera del cabinato. Chi è nella Lobby classica e basta sta
        // in piedi nell'atrio, attorno al tappeto, rivolto al centro.
        let pose = user.clubPose || activityPose(user);
        if (!pose && user.status === 'In Lobby' && !user.game && !user.viewingRoom) {
          let h = 0;
          for (const ch of String(user.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
          const a = ((h % 360) * Math.PI) / 180,
            x = Math.cos(a) * 3.1,
            z = 0.6 + Math.sin(a) * 2.7;
          pose = { station: 'walk', x, z, yaw: Math.atan2(x, z - 0.6) };
        }
        if (!pose) continue;
        present.add(user.id);
        let c = peers.get(user.id);
        if (!c) {
          c = makeCharacter(pose);
          c.root.add(shirtName(user.name || ''));
          c.root.add(headName(user.name || ''));
          scene.add(c.root);
          peers.set(user.id, c);
        }
        c.pose = pose;
        if (user.clubPose) setLook(c, user.clubPose);
        // un colpo nuovo di questo giocatore: si vede il braccio; se ha preso qualcuno, stelline e suono
        const cp = user.clubPose || {};
        if (c.seenPunch === undefined) {
          c.seenPunch = cp.punch || 0;
          c.seenHit = cp.hit?.n || 0;
          c.seenJump = cp.jump || 0;
          c.seenCat = cp.cat || 0;
          c.seenCall = cp.chiama || 0;
          c.seenCuori = cp.cuori || 0;
        }
        // un amico ha mandato cuori a William e Nike: salgono dai quadri anche qui (quadri-memoria.js)
        if ((cp.cuori || 0) !== c.seenCuori) {
          const giri = (cp.cuori || 0) - c.seenCuori;
          c.seenCuori = cp.cuori || 0;
          if (giri > 0) cuoriDiAltri(giri);
        }
        // un amico chiama la gatta: decide chi la guida
        if ((cp.chiama || 0) !== c.seenCall) {
          c.seenCall = cp.chiama || 0;
          if (kit.catGuide && Number.isFinite(cp.x)) cat.call(String(user.id), { x: cp.x, z: cp.z });
        }
        // un amico ha accarezzato il gatto: le fusa (o la pancia in su) si vedono anche qui
        if ((cp.cat || 0) !== c.seenCat) {
          c.seenCat = cp.cat || 0;
          if (kit.catGuide && Number.isFinite(cp.x)) cat.pet(String(user.id), { x: cp.x, z: cp.z }, pos);
        }
        // gettone nella gettoniera della Zona: si vede entrare, e la porta resta aperta finché c'è zc nella sua posa
        if (cp.zc && cp.zc !== c.zoneCoin) {
          porte.coinSlot?.insert(kit.t);
          if (Math.hypot(pos.x - COIN_SLOT.x, pos.z - COIN_SLOT.z) < 8) zoneSound('coin');
        }
        c.zoneCoin = cp.zc || 0;
        // pulsante della porta del Lunapark premuto da un amico: la porta si apre anche qui
        if (cp.lb && cp.lb !== c.lunaSeen) {
          porte.lunaPress = kit.t;
          porte.lunaUntil = Math.max(porte.lunaUntil, kit.t + 8);
        }
        c.lunaSeen = cp.lb || 0;
        if ((cp.jump || 0) !== c.seenJump) {
          c.seenJump = cp.jump || 0;
          if (!c.jumping) c.jumping = { prep: 0.12, h: 0, v: 0 };
          c.landBend = 0.28;
        }
        if ((cp.punch || 0) !== c.seenPunch) {
          c.seenPunch = cp.punch || 0;
          (c.fx || (c.fx = { crouch: 0, guard: 0, punch: 9, starsUntil: 0 })).punch = 0;
        }
        if (cp.hit && cp.hit.n !== c.seenHit) {
          c.seenHit = cp.hit.n;
          struck(String(cp.hit.id), !!cp.hit.blocked, c);
        }
        c.snackWanted = cp.snack || null; // prodotto della macchinetta o cartoccio in mano (peerSnack)
        c.drinkWanted = cp.drink || null;
        c.useWanted = cp.use || null;
        c.ordersWanted = cp.orders || null;
        c.userName = user.name || ''; // cola (peerDrink), macchinetta in uso (peerMachines)
      }
      for (const [id, c] of peers)
        if (!present.has(id)) {
          c.root.removeFromParent();
          c.snack?.group.removeFromParent();
          c.drink?.group.removeFromParent();
          const geometries = new Set(),
            materials = new Set();
          c.root.traverse(o => {
            if (o.isMesh || o.isSprite) {
              geometries.add(o.geometry);
              materials.add(o.material);
            }
          });
          for (const g of geometries) g.dispose();
          for (const m of materials) {
            m.map?.dispose();
            m.dispose();
          }
          peers.delete(id);
        }
    }
    for (const c of peers.values()) {
      c.root.visible = !!modelPose(c, c.pose);
      peerSnack(c);
      peerDrink(c);
    }
    peerMachines();
  }
  return {
    fxSound,
    modelPose,
    placePeers,
    punch,
    sitJoints,
    get peerDt() {
      return peerDt;
    },
    set peerDt(v) {
      peerDt = v;
    }
  };
}
