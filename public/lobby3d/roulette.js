// Roulette della sala giochi (docs/roulette.md). Modello models/roulette.glb (blender/roulette.blend), regole in
// ../roulette-rules.js, tabellone in ../roulette-tavolo.js, giro della pallina in ../roulette-fisica.js; il server è
// server/club/club-roulette.js (messaggio {type: 'roulette', action}). Qui: il tavolo nella sala, le poltrone che
// girano, le fiches sul panno, la ruota e la pallina che girano come la fisica dice, i tasti (fiche, togli, lancia).
// createRoulette(gltf, deps) → {root, seat(i) (il controllo di un posto per le macchinette), update(dt), state(msg),
// view(i) (dove guarda la visuale da seduti), tap(hit), leave(), key(code), seats()}.
import * as THREE from 'three';
import {
  WHEEL,
  CHIPS,
  SEATS,
  SPIN_TIME,
  MAX_BET,
  colorOf,
  betTotal
} from '../roulette-rules.js?v=b343890b6b';
import { betAt, betSpot } from '../roulette-tavolo.js?v=3ce0559e7f';
import { giro } from '../roulette-fisica.js?v=4ea8e3cb8a';

const HEAD = { x: 0, y: 0.86 }; // centro della ruota sul tavolo (coordinate di Blender: y verso la ruota)
const FELT_Z = 0.76;
const CHIP_H = 0.0034;
// da coordinate del tavolo di Blender (x, y, z in alto) a quelle del modello in three (x, y in alto, z = -y)
const v3 = (x, y, z) => new THREE.Vector3(x, z, -y);

export function createRoulette(
  gltf,
  {
    send = () => {},
    notice = () => {},
    sound = () => {},
    el,
    dock,
    touch,
    me = () => null,
    refresh = () => {}
  } = {}
) {
  const root = gltf.scene;
  const part = n => root.getObjectByName(n);
  const rotore = part('rotore'),
    pallina = part('pallina'),
    panno = part('panno');
  root.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  // fiches da copiare (nascoste sotto il piano nel modello)
  const chipSrc = CHIPS.map(v => {
    const o = part('fiche_' + v);
    if (o) o.visible = false;
    return o;
  });
  const chipGeo = chipSrc.map(o => {
    let g = null;
    o?.traverse(x => x.isMesh && !g && (g = x));
    return g;
  });
  // poltrone girevoli: angolo con l'inerzia, si girano verso il tavolo da sedute
  const chairs = Array.from({ length: SEATS }, (_, i) => {
    const o = part('poltrona_' + i);
    return (
      o && { o, base: o.rotation.y, a: o.rotation.y, v: 0, rest: (((i * 37) % 9) - 4) * 0.07, busy: false }
    );
  });
  // segnalino di cristallo sul numero uscito
  const dolly = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.045, 24),
    new THREE.MeshStandardMaterial({
      color: '#dfefff',
      transparent: true,
      opacity: 0.6,
      roughness: 0.05,
      metalness: 0.1
    })
  );
  dolly.visible = false;
  root.add(dolly);
  const chipsGroup = new THREE.Group();
  root.add(chipsGroup);

  let st = null, // ultimo stato dal server
    clockOff = 0,
    mySeat = -1,
    chip = 1,
    spinCache = null,
    idleRot = 0,
    lastShown = null,
    lastRound = null,
    tickSent = 0;

  // ---------- tasti ----------
  const bar = document.createElement('div');
  bar.hidden = true;
  bar.style.cssText = touch
    ? 'order:2;display:flex;gap:6px;flex-wrap:wrap;justify-content:center'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 60px);left:50%;transform:translateX(-50%);display:flex;gap:6px;white-space:nowrap';
  const chipBtns = CHIPS.map((v, i) => {
    const b = document.createElement('button');
    b.textContent = 'Fiche ' + v + (touch ? '' : ' (' + (i + 1) + ')');
    b.onclick = () => setChip(v);
    return b;
  });
  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Togli' + (touch ? '' : ' (T)');
  clearBtn.onclick = () => send({ type: 'roulette', action: 'togli' });
  const spinBtn = document.createElement('button');
  spinBtn.onclick = () => launch();
  const info = document.createElement('div');
  info.style.cssText = touch
    ? 'order:1;width:100%;text-align:center;color:#ffe9a8;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 104px);left:50%;transform:translateX(-50%);color:#ffe9a8;font:600 15px system-ui,sans-serif;text-shadow:0 1px 3px #000;white-space:nowrap';
  info.hidden = true;
  bar.append(...chipBtns, clearBtn, spinBtn);
  (touch ? dock : el)?.append(info, bar);
  function setChip(v) {
    chip = v;
    buttons();
  }
  const seated = () => (st?.seats || []).filter(Boolean).length;
  const now = () => Date.now() + clockOff;
  // la pallina gira e il numero non si è ancora visto: niente che lo sveli (vincita nel vassoio, numeri usciti)
  const hiding = () => st?.fase === 'gira' && !!spinCache && !spinCache.done && now() - st.spinAt < SPIN_TIME;
  function launch() {
    if (mySeat < 0 || !st) return;
    send({ type: 'roulette', action: 'lancia' });
  }
  function buttons() {
    const at = mySeat >= 0;
    bar.hidden = info.hidden = !at;
    if (!at) return;
    chipBtns.forEach((b, i) => (b.style.outline = CHIPS[i] === chip ? '3px solid #ffd04a' : ''));
    const mine = st?.bets?.[mySeat] || {};
    const spinning = st?.fase === 'gira' && now() - st.spinAt < SPIN_TIME;
    clearBtn.disabled = spinning || !betTotal(mine);
    const alone = seated() <= 1;
    spinBtn.hidden = !alone;
    spinBtn.textContent = 'Lancia' + (touch ? '' : ' (Spazio)');
    spinBtn.disabled = spinning || !betTotal(mine);
    let txt = 'Puntata ' + betTotal(mine) + ' / ' + MAX_BET + ' · fiche ' + chip;
    if (hiding()) txt = 'La pallina gira…';
    else if (spinning) txt = 'Uscito il ' + st.result + ' · ' + txt;
    else if (st?.endsAt)
      txt = 'Si gira tra ' + Math.max(0, Math.ceil((st.endsAt - now()) / 1000)) + ' s · ' + txt;
    else if (!alone) txt = 'Punta: alla prima fiche partono 20 secondi · ' + txt;
    // il numero di questo giro sta già in cima alla lista del server: si fa vedere solo quando la pallina è ferma
    const hist = (st?.history || []).slice(hiding() ? 1 : 0, 7);
    if (hist.length) txt += ' · usciti ' + hist.join(' ');
    info.textContent = txt;
  }

  // ---------- fiches sul panno ----------
  const SEAT_OFF = [
    [-0.012, 0.01],
    [-0.012, -0.01],
    [0.012, 0.01],
    [0.012, -0.01],
    [-0.004, 0.0],
    [0.004, 0.0]
  ];
  function drawChips() {
    chipsGroup.clear();
    const bets = st?.bets || {};
    for (const [seat, list] of Object.entries(bets))
      for (const [key, amount] of Object.entries(list)) {
        const at = betSpot(key);
        if (!at) continue;
        // la pila: prima le fiches grosse
        let rest = amount,
          h = 0;
        const [ox, oy] = SEAT_OFF[seat] || [0, 0];
        for (let ci = CHIPS.length - 1; ci >= 0; ci--)
          while (rest >= CHIPS[ci]) {
            rest -= CHIPS[ci];
            const g = chipGeo[ci];
            if (!g) continue;
            const m = new THREE.Mesh(g.geometry, g.material);
            m.position.copy(v3(at.x + ox, at.y + oy, FELT_Z + h * CHIP_H + 0.0003));
            m.rotation.y = (h * 1.7 + seat) % 6;
            chipsGroup.add(m);
            h++;
          }
      }
    if (st?.fase === 'gira' && st.result != null && spinCache?.done) {
      const s = betSpot('n' + st.result);
      dolly.position.copy(v3(s.x, s.y, FELT_Z + 0.0225));
      dolly.visible = true;
    } else dolly.visible = false;
  }

  // ---------- stato dal server ----------
  function state(msg) {
    if (msg.type === 'roulette-no') {
      const why = {
        occupato: 'Posto occupato',
        gettoni: 'Non hai abbastanza gettoni',
        massimo: 'Al massimo ' + MAX_BET + ' gettoni a giro'
      }[msg.why];
      if (why) notice(why, 'info');
      return;
    }
    clockOff = (msg.now || Date.now()) - Date.now();
    st = msg;
    const id = String(me()?.id ?? '');
    mySeat = st.seats.findIndex(p => p && String(p.id) === id);
    chairs.forEach((c, i) => {
      if (!c) return;
      const busy = !!st.seats[i];
      if (c.busy && !busy) c.v += (i % 2 ? 1 : -1) * (2.5 + Math.random() * 1.5); // si alza: la poltrona gira
      c.busy = busy;
    });
    if (st.fase === 'gira' && st.round !== lastRound) {
      lastRound = st.round;
      spinCache = { round: st.round, g: giro(st.seed, WHEEL.indexOf(st.result)), done: false, told: false };
      sound('gira');
    }
    drawChips();
    buttons();
    refresh(); // il vassoio sparisce mentre la pallina gira
  }

  // ---------- animazione ----------
  function placeBall(r, th, z) {
    pallina.position.copy(v3(HEAD.x + r * Math.cos(th), HEAD.y + r * Math.sin(th), FELT_Z + z));
  }
  function update(dt) {
    // poltrone: molla con l'attrito verso il tavolo (occupate) o un po' girate (libere)
    for (const c of chairs) {
      if (!c) continue;
      const target = c.base + (c.busy ? 0 : c.rest);
      c.v += (-(c.a - target) * 6 - c.v * 2.2) * dt;
      c.a += c.v * dt;
      c.o.rotation.y = c.a;
    }
    const spinning = st?.fase === 'gira' && spinCache && now() - st.spinAt < SPIN_TIME;
    if (spinning) {
      const t = (now() - st.spinAt) / 1000;
      const fr = spinCache.g.frames;
      const k = Math.min(fr.length - 1, Math.max(0, Math.floor(t * 60)));
      const f = fr[k];
      rotore.rotation.y = f.rot;
      placeBall(f.r, f.th, f.z);
      idleRot = f.rot;
      const stopped = k >= fr.length - 1 || t > spinCache.g.durata - 2.4;
      if (stopped && !spinCache.done) {
        spinCache.done = true;
        drawChips();
        const n = st.result;
        const col = colorOf(n);
        notice('Esce il ' + n + (n ? ' ' + col : ''), 'info');
        sound('stop');
        refresh(); // ora si può far vedere la vincita nel vassoio
      }
    } else {
      // tra un giro e l'altro il piatto gira piano e la pallina resta nella casella dell'ultimo numero
      idleRot += 0.5 * dt;
      rotore.rotation.y = idleRot;
      const k = st?.result != null ? WHEEL.indexOf(st.result) : 0;
      const th = idleRot + (k * 2 * Math.PI) / 37;
      placeBall(0.171, th, 0.013);
      if (st?.fase === 'gira' && now() - st.spinAt >= SPIN_TIME && lastShown !== st.round) {
        // giro finito: le fiches tornano via, il segnalino resta finché si punta di nuovo
        lastShown = st.round;
        st = { ...st, fase: 'puntate', bets: {}, endsAt: null };
        drawChips();
        buttons();
      }
    }
    // in compagnia: finito il conto alla rovescia, un telefono qualsiasi dice al server di girare
    if (
      st?.fase === 'puntate' &&
      st.endsAt &&
      now() >= st.endsAt &&
      mySeat >= 0 &&
      Date.now() - tickSent > 1500
    ) {
      tickSent = Date.now();
      send({ type: 'roulette', action: 'tempo' });
    }
    if (mySeat >= 0) buttons();
  }

  // ---------- un tocco sul tavolo ----------
  function tap(hit) {
    if (mySeat < 0 || !hit) return false;
    let o = hit.object;
    while (o && o !== panno) o = o.parent;
    if (!o) return false;
    const p = root.worldToLocal(hit.point.clone());
    const key = betAt(p.x, -p.z);
    if (!key) return false;
    send({ type: 'roulette', action: 'punta', key, amount: chip });
    sound('fiche');
    return true;
  }
  function key(code) {
    const d = /^(Digit|Numpad)([1-4])$/.exec(code);
    if (d) setChip(CHIPS[Number(d[2]) - 1]);
    else if (code === 'Space' || code === 'Enter') launch();
    else if (code === 'KeyT') send({ type: 'roulette', action: 'togli' });
    else return false;
    return true;
  }
  // il controllo di un posto, con i comandi che le macchinette si aspettano
  const seatCtl = Array.from({ length: SEATS }, (_, i) => ({
    root,
    roulette: true,
    seat: i,
    enter() {
      send({ type: 'roulette', action: 'siedi', seat: i });
      if (chairs[i]) chairs[i].v += 1.5;
    },
    state: () => 'scegli',
    reset() {},
    hit: () => null,
    play() {},
    land() {},
    typing() {},
    take: () => null,
    ready: () => null,
    collect() {},
    fill() {},
    update() {}
  }));
  function leave() {
    camReady = false;
    send({ type: 'roulette', action: 'alzati' });
    mySeat = -1;
    buttons();
  }
  // dove guarda la visuale da seduti: dietro la poltrona, un po' in alto, verso il tabellone; mentre la pallina
  // gira la visuale va sopra la ruota e poi torna (passaggio morbido)
  const camEye = new THREE.Vector3(),
    camLook = new THREE.Vector3();
  let camReady = false;
  function view(i) {
    const c = chairs[i]?.o;
    if (!c) return null;
    const seatPos = c.getWorldPosition(new THREE.Vector3());
    const center = root.localToWorld(v3(0, -0.25, FELT_Z));
    const d = seatPos.clone().sub(center).setY(0).normalize();
    let eye = seatPos.clone().add(d.multiplyScalar(0.3)).setY(1.7),
      look = center;
    const spinning = st?.fase === 'gira' && spinCache && !spinCache.done && now() - st.spinAt < SPIN_TIME;
    if (spinning) {
      const wheel = root.localToWorld(v3(HEAD.x, HEAD.y, FELT_Z));
      const toSeat = seatPos.clone().sub(wheel).setY(0).normalize();
      eye = wheel
        .clone()
        .add(toSeat.multiplyScalar(0.55))
        .setY(FELT_Z + 0.75);
      look = wheel;
    }
    if (!camReady) {
      camEye.copy(eye);
      camLook.copy(look);
      camReady = true;
    }
    camEye.lerp(eye, 0.06);
    camLook.lerp(look, 0.06);
    return { eye: camEye, look: camLook };
  }
  send({ type: 'roulette', action: 'stato' });
  return {
    root,
    seat: i => seatCtl[i],
    update,
    state,
    tap,
    key,
    leave,
    view,
    mySeat: () => mySeat,
    buttons,
    hiding
  };
}
