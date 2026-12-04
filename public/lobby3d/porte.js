import { buildCorridor, ZONE, inZone } from './corridor.js?v=d11fffe7f8';
import { H } from './costanti.js?v=ad27530f7e';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { buildLunaparkDoor, LUNA, inLuna } from './lunapark-door.js?v=cb774dc49b';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { createCoinSlot } from '../personaggio/gettoniera.js?v=48d47ba852';

export function buildDoors(kit) {
  const { box, colliders, notice, payGame, plane, scene, solid, spots, wallMeshes, wallX, wallZ } = kit;
  // ========== ZONA OPERATIVA: porta blindata e corridoio di cemento (corridor.js) ==========
  function zoneSound(type) {
    const ac = kit.audioContext;
    if (!kit.active || !soundAllowed() || ac?.state !== 'running') return;
    const now = ac.currentTime,
      g = ac.createGain();
    g.connect(ac.destination);
    if (type === 'door') {
      // la porta che scorre: soffio d'aria e rombo sordo
      const n = ac.createBufferSource(),
        b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.7), ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      n.buffer = b;
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      n.connect(lp).connect(g);
      n.start();
      n.onended = () => {
        n.disconnect();
        lp.disconnect();
        g.disconnect();
      };
    } else if (type === 'coin') {
      // il gettone nella gettoniera: tintinnio e rotolata dentro
      for (const [f, at, v] of [
        [2350, 0, 0.07],
        [3100, 0.05, 0.05],
        [1650, 0.42, 0.04],
        [1250, 0.62, 0.03]
      ]) {
        const o = ac.createOscillator(),
          og = ac.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        og.gain.setValueAtTime(0.0001, now + at);
        og.gain.exponentialRampToValueAtTime(v, now + at + 0.005);
        og.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.22);
        o.connect(og).connect(g);
        o.start(now + at);
        o.stop(now + at + 0.24);
        o.onended = () => {
          o.disconnect();
          og.disconnect();
        };
      }
      g.gain.value = 1;
      setTimeout(() => g.disconnect(), 1200);
    } else if (type === 'button') {
      // il pulsante della porta del Lunapark: clic e due note allegre
      for (const [f, at] of [
        [880, 0],
        [1320, 0.09]
      ]) {
        const o = ac.createOscillator(),
          og = ac.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        og.gain.setValueAtTime(0.0001, now + at);
        og.gain.exponentialRampToValueAtTime(0.06, now + at + 0.01);
        og.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.18);
        o.connect(og).connect(g);
        o.start(now + at);
        o.stop(now + at + 0.2);
        o.onended = () => {
          o.disconnect();
          og.disconnect();
        };
      }
      g.gain.value = 1;
      setTimeout(() => g.disconnect(), 600);
    } else {
      // un neon che si spegne: clic secco
      const o = ac.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(1400, now);
      o.frequency.exponentialRampToValueAtTime(200, now + 0.04);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      o.connect(g);
      o.start();
      o.stop(now + 0.07);
      o.onended = () => {
        o.disconnect();
        g.disconnect();
      };
    }
  }
  const corridor = buildCorridor({ scene, box, plane, wallX, wallZ, colliders, H, sound: zoneSound });
  // Gettoniera sulla porta blindata (docs/zona-operativa.md, coin-slot.js): la porta delle monete dei cabinati, sulla
  // lastra a destra, che scorre con la porta. La porta si apre solo col gettone. Scelte del proprietario: resta
  // aperta finché chi ha pagato non passa (se va via senza entrare, si richiude dopo 20 s e il gettone è perso); gli
  // amici vedono tutto e possono passare con lui, gratis; da dentro il corridoio la porta si apre da sola. Il gettone
  // lo dice la posa (zc, finché la porta è aperta per te).
  const COIN_SLOT = { x: ZONE.x + 0.38, z: -6.34 }; // sulla faccia della lastra verso la sala giochi
  let coinSlot = null,
    coinN = 0,
    myUnlock = null; // myUnlock: {at, passed} dopo il tuo gettone
  spots.push({
    x: COIN_SLOT.x,
    z: COIN_SLOT.z + 0.25,
    hx: 0.16,
    hz: 0.04,
    pad: 0.8,
    label: 'Gettoniera',
    coinSlot: true,
    act: () => {}
  });
  new GLTFLoader().load(new URL('models/gettoniera.glb', import.meta.url).href, gltf => {
    coinSlot = createCoinSlot(gltf);
    const slab = corridor.slab;
    coinSlot.root.position.set(0.38, -slab.position.y, 0.04); // origine a terra, sulla faccia della lastra
    slab.add(coinSlot.root);
  });
  const zoneUnlocked = () => !!myUnlock || [...kit.peers.values()].some(c => c.zoneCoin);
  function zoneCoin() {
    if (zoneUnlocked()) {
      notice('La porta è aperta: passa pure', 'info');
      return;
    }
    if (!payGame('zona')) return;
    coinN++;
    myUnlock = { at: kit.t, passed: false };
    coinSlot?.insert(kit.t);
    zoneSound('coin');
    setTimeout(() => zoneSound('door'), 700);
  }
  // persone vicine alla porta, dalla parte della sala giochi (fuori) o del corridoio (dentro)
  function zoneDoorPeople() {
    const people = [
      kit.pos,
      ...[...kit.peers.values()].filter(c => c.root.visible).map(c => c.root.position)
    ];
    const by = p => Math.abs(p.x - ZONE.x) < 1.6;
    return {
      outside: people.some(p => by(p) && p.z >= -6.15 && p.z < -3.9),
      inside: people.some(p => inZone(p.x, p.z) && p.z > -8.6)
    };
  }
  // la porta: aperta se c'è qualcuno dentro vicino, o se un gettone l'ha aperta (il tuo o di un amico)
  function zoneDoorOpen() {
    const near = zoneDoorPeople();
    if (myUnlock) {
      if (!myUnlock.passed && inZone(kit.pos.x, kit.pos.z) && kit.pos.z < -6.6) myUnlock.passed = true;
      if ((!myUnlock.passed && kit.t - myUnlock.at > 20) || (myUnlock.passed && !near.outside))
        myUnlock = null;
    }
    return near.inside || zoneUnlocked();
  }

  // ========== LUNAPARK: porta a vetri col pulsante e vialetto all'aperto (lunapark-door.js) ==========
  // Scelte del proprietario: si apre col pulsante sulla placca a destra, gratis (si paga solo alle attrazioni).
  // Premuto il pulsante resta aperta 8 s, e finché qualcuno è sulla soglia; da dentro si apre da sola. Gli amici
  // vedono il pulsante premuto e la porta che si apre (lb nella posa, per 8 s dopo che l'hai premuto).
  const lunaDoor = buildLunaparkDoor({ scene, box, plane, solid, colliders, wallMeshes, H });
  new GLTFLoader().load(new URL('models/porta_lunapark.glb', import.meta.url).href, gltf =>
    lunaDoor.model(gltf)
  );
  solid(LUNA.button.x - 0.08, LUNA.button.x + 0.08, LUNA.button.z, LUNA.button.z + 0.03);
  spots.push({
    x: LUNA.button.x,
    z: LUNA.button.z + 0.12,
    hx: 0.08,
    hz: 0.04,
    pad: 0.75,
    label: 'Pulsante · Lunapark',
    lunaButton: true,
    act: () => {}
  });
  let lunaN = 0,
    lunaMine = -1e9,
    lunaPress = -1e9,
    lunaUntil = -1e9,
    lunaArmed = true;
  function lunaButton() {
    lunaN++;
    lunaMine = lunaPress = kit.t;
    lunaUntil = kit.t + 8;
    zoneSound('button');
  }
  function lunaDoorOpen() {
    const people = [
      kit.pos,
      ...[...kit.peers.values()].filter(c => c.root.visible).map(c => c.root.position)
    ];
    const by = p => Math.abs(p.x - LUNA.x) < LUNA.door + 0.3;
    // qualcuno sulla soglia la tiene aperta, ma solo se è già aperta: da fuori si apre col pulsante (scelta del
    // proprietario, analisi Fable, area 12, M12: prima si apriva da sola a chi arrivava a 60 cm dai vetri)
    if (kit.t < lunaUntil && people.some(p => by(p) && p.z > -7 && p.z < -5.4))
      lunaUntil = Math.max(lunaUntil, kit.t + 1.5);
    const inside = people.some(p => inLuna(p.x, p.z) && p.z > -8.4);
    return inside || kit.t < lunaUntil;
  }

  return {
    COIN_SLOT,
    corridor,
    lunaButton,
    lunaDoor,
    lunaDoorOpen,
    zoneCoin,
    zoneDoorOpen,
    zoneSound,
    zoneUnlocked,
    get coinN() {
      return coinN;
    },
    set coinN(v) {
      coinN = v;
    },
    get coinSlot() {
      return coinSlot;
    },
    set coinSlot(v) {
      coinSlot = v;
    },
    get lunaArmed() {
      return lunaArmed;
    },
    set lunaArmed(v) {
      lunaArmed = v;
    },
    get lunaMine() {
      return lunaMine;
    },
    set lunaMine(v) {
      lunaMine = v;
    },
    get lunaN() {
      return lunaN;
    },
    set lunaN(v) {
      lunaN = v;
    },
    get lunaPress() {
      return lunaPress;
    },
    set lunaPress(v) {
      lunaPress = v;
    },
    get lunaUntil() {
      return lunaUntil;
    },
    set lunaUntil(v) {
      lunaUntil = v;
    },
    get myUnlock() {
      return myUnlock;
    },
    set myUnlock(v) {
      myUnlock = v;
    }
  };
}
