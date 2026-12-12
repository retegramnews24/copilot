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
  BUY,
  colorOf,
  betTotal
} from '../roulette-rules.js?v=bd9cfddcfc';
import { betAt, betSpot } from '../roulette-tavolo.js?v=48e9f7602b';
import { giro } from '../roulette-fisica.js?v=4c043b6c21';
import { createRouletteSounds } from './roulette-suoni.js?v=6a75b0e0c4';
import { compraFiches, targhette } from './plancia.js?v=30f0f0f653';
import { unisciPerMateriale } from './unisci.js?v=21c43f63d6';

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
    audio = () => null, // l'AudioContext se si può suonare (suoni accesi, vicino al tavolo)
    el,
    dock,
    touch,
    me = () => null,
    wallet = () => null,
    refresh = () => {}
  } = {}
) {
  const root = gltf.scene;
  const suoni = createRouletteSounds(audio);
  const part = n => root.getObjectByName(n);
  const rotore = part('rotore'),
    pallina = part('pallina'),
    panno = part('panno');
  root.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  // il tabellone visto di sbieco (da seduti in fondo): filtro anisotropo, i numeri restano nitidi anche lontano
  panno?.traverse(o => {
    const map = o.isMesh && o.material?.map;
    if (map) {
      map.anisotropy = 16; // three lo tiene nel massimo della scheda video
      map.needsUpdate = true;
    }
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
  // i pezzi fermi del tavolo (bordo, gambe, cornici…): un pezzo per materiale (unisci.js; 12 dicembre 2026 notte,
  // da 38 a 24 disegni, immagine identica). Restano a parte la ruota che gira, la pallina, il panno (si tocca per
  // puntare), le poltrone girevoli, le fiches da copiare, il segnalino e il tappeto (lo toglie macchinette.js)
  unisciPerMateriale(root, {
    lascia: [rotore, pallina, panno, dolly, chipsGroup, part('tappeto'), ...chipSrc, ...chairs.map(c => c?.o)]
  });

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
  // Plancia (plancia.js, docs/tasti.md): dall'alto la scritta dello stato, le fiches (scelte), le mosse con «Compra
  // fiches», un tasto solo che apre le scelte
  const scelte = document.createElement('div'),
    bar = document.createElement('div');
  scelte.hidden = bar.hidden = true;
  scelte.className = 'l3d-scelte';
  bar.className = 'l3d-mosse';
  const chipBtns = CHIPS.map((v, i) => {
    const b = document.createElement('button');
    b.textContent = 'Fiche ' + v + (touch ? '' : ' (' + (i + 1) + ')');
    b.onclick = () => setChip(v);
    targhette(b);
    return b;
  });
  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Togli' + (touch ? '' : ' (T)');
  clearBtn.onclick = () => send({ type: 'roulette', action: 'togli' });
  targhette(clearBtn);
  const spinBtn = document.createElement('button');
  spinBtn.onclick = () => launch();
  targhette(spinBtn);
  const info = document.createElement('div');
  info.className = 'l3d-stato';
  info.hidden = true;
  scelte.append(...chipBtns);
  // comprare le fiches al tavolo: 1 · 5 · 10 · 20 BTN (5 fiches per BTN) o tutti i gettoni del saldo
  const buyBar = document.createElement('div');
  const buyLabel = document.createElement('span');
  buyLabel.textContent = 'Compra fiches:';
  buyLabel.style.cssText = 'flex-basis:100%;text-align:center;color:#ffe9a8;font-weight:600';
  const buyBtns = BUY.map(n => {
    const b = document.createElement('button');
    b.textContent = n + ' BTN';
    b.onclick = () => send({ type: 'roulette', action: 'compra', btn: n });
    return b;
  });
  const coinBtn = document.createElement('button');
  coinBtn.onclick = () => send({ type: 'roulette', action: 'compra', gettoni: true });
  buyBar.append(buyLabel, ...buyBtns, coinBtn);
  const compra = el ? compraFiches(buyBar, el) : { btn: document.createElement('button'), mostra() {} };
  bar.append(clearBtn, spinBtn, compra.btn);
  dock?.append(info, scelte, bar);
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
  // la mia pila: mentre la pallina gira quella di prima delle vincite (non deve svelare il numero)
  const pileOf = i => (hiding() ? (st?.prima?.[i] ?? st?.fiches?.[i]) : st?.fiches?.[i]) || 0;
  function buttons() {
    const at = mySeat >= 0;
    scelte.hidden = bar.hidden = info.hidden = !at;
    compra.mostra(!!at);
    if (!at) return;
    const w = wallet();
    buyBtns.forEach((b, i) => (b.disabled = Number.isInteger(w?.btn) && w.btn < BUY[i]));
    const coins = w?.gettoni | 0;
    coinBtn.hidden = !coins;
    coinBtn.textContent = coins + (coins === 1 ? ' gettone' : ' gettoni');
    chipBtns.forEach((b, i) => b.classList.toggle('scelto', CHIPS[i] === chip));
    const mine = st?.bets?.[mySeat] || {};
    const spinning = st?.fase === 'gira' && now() - st.spinAt < SPIN_TIME;
    clearBtn.disabled = spinning || !betTotal(mine);
    const alone = seated() <= 1;
    spinBtn.hidden = !alone;
    spinBtn.textContent = 'Lancia' + (touch ? '' : ' (Spazio)');
    spinBtn.disabled = spinning || !betTotal(mine);
    const pile = pileOf(mySeat);
    let txt = 'Fiches ' + pile + ' · puntata ' + betTotal(mine) + ' / ' + MAX_BET + ' · fiche ' + chip;
    if (!pile && !betTotal(mine) && !spinning) txt = 'Compra le fiches per giocare (1 BTN = 5 fiches)';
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
  // la pila davanti a ogni posto: colonne da 25, 10, 5 e 1 (al massimo 20 fiches a colonna) sulla striscia di panno
  // libera accanto al tabellone (ai lati x ±0,51, in fondo y -0,86), in fila lungo il bordo
  const pileAt = chairs.map(c => {
    if (!c) return null;
    const bx = c.o.position.x,
      by = -c.o.position.z;
    return Math.abs(bx) > 0.9 ? { x: Math.sign(bx) * 0.51, y: by, dx: 0, dy: 1 } : { x: bx, y: -0.86, dx: 1, dy: 0 };
  });
  // (nello stesso gruppo delle fiches puntate: un oggetto in più nella scena cambierebbe l'impronta della Lobby)
  function drawPiles() {
    const counts = Array.from({ length: SEATS }, (_, i) => (st?.seats?.[i] ? pileOf(i) : 0));
    counts.forEach((n, i) => {
      const at = pileAt[i];
      if (!at || !n) return;
      let rest = n;
      for (let ci = CHIPS.length - 1, col = 0; ci >= 0; ci--, col++) {
        const many = Math.floor(rest / CHIPS[ci]);
        rest -= many * CHIPS[ci];
        const g = chipGeo[ci];
        const off = (col - 1.5) * 0.042;
        for (let h = 0; g && h < Math.min(many, 20); h++) {
          const m = new THREE.Mesh(g.geometry, g.material);
          m.position.copy(v3(at.x + at.dx * off, at.y + at.dy * off, FELT_Z + h * CHIP_H + 0.0003));
          m.rotation.y = (h * 2.3 + i) % 6;
          chipsGroup.add(m);
        }
      }
    });
  }
  function drawChips() {
    chipsGroup.clear();
    drawPiles();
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
        fiches: 'Non hai abbastanza fiches: comprale con i BTN',
        btn: 'Non hai abbastanza BTN',
        gettoni: 'Non hai gettoni nel saldo',
        massimo: 'Al massimo ' + MAX_BET + ' fiches a giro',
        cambio:
          'Fiches cambiate: ' +
          msg.fiches +
          ' fiches = ' +
          [msg.btn ? msg.btn + ' BTN' : '', msg.gettoni ? msg.gettoni + ' gettoni' : ''].filter(Boolean).join(' e ')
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
      spinCache = { round: st.round, g: giro(st.seed, WHEEL.indexOf(st.result)), done: false, told: false, ev: 0 };
      // chi arriva a giro iniziato non sente i colpi già passati
      const late = (now() - st.spinAt) / 1000;
      while (spinCache.ev < spinCache.g.suoni.length && spinCache.g.suoni[spinCache.ev].t < late) spinCache.ev++;
      if (late < 0.5) suoni.event('lancio');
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
      // suoni della pallina: i colpi del giro al loro momento, e il rotolio con la velocità di adesso
      const ev = spinCache.g.suoni;
      while (spinCache.ev < ev.length && ev[spinCache.ev].t <= t) {
        const e = ev[spinCache.ev++];
        if (t - e.t < 0.25) suoni.event(e.e, e.p);
      }
      const p = fr[Math.max(0, k - 1)],
        track = f.r > 0.26;
      // sulla pista conta la velocità vera, sul piatto quella rispetto al piatto (lì rotola contro le caselle)
      const da = track ? f.th - p.th : f.th - f.rot - (p.th - p.rot);
      const onSurface = Math.abs(f.z - p.z) < 0.002;
      suoni.rolling(k > 0 && onSurface && !spinCache.done ? Math.abs(da) * f.r * 60 : 0, track);
      const stopped = k >= fr.length - 1 || t > spinCache.g.durata - 2.4;
      if (stopped && !spinCache.done) {
        spinCache.done = true;
        drawChips();
        const n = st.result;
        const col = colorOf(n);
        notice('Esce il ' + n + (n ? ' ' + col : ''), 'info');
        refresh(); // ora si può far vedere la vincita nel vassoio
      }
    } else {
      suoni.stopRolling();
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
    if (mySeat < 0 || !hit) return false; // per puntare serve il posto dato dal server
    let o = hit.object;
    while (o && o !== panno) o = o.parent;
    if (!o) return false;
    const p = root.worldToLocal(hit.point.clone());
    const key = betAt(p.x, -p.z);
    if (!key) return false;
    // la fiche si mette quando il dito si alza senza aver trascinato (trascinare gira la vista)
    if (drag) pendingKey = key;
    else bet(key);
    return true;
  }
  function bet(key) {
    send({ type: 'roulette', action: 'punta', key, amount: chip });
    suoni.event('fiche');
  }
  // ---------- vista libera da seduti: trascinando (dito o mouse) o con le frecce si gira tutto intorno ----------
  let yawOff = 0,
    pitchOff = 0,
    drag = null,
    pendingKey = null;
  function turn(dx, dy) {
    yawOff = (yawOff - dx) % (2 * Math.PI);
    pitchOff = Math.max(-1.1, Math.min(1.1, pitchOff - dy));
  }
  let seatedHere = false; // davanti a un posto: la vista libera va subito, anche prima della risposta del server
  function resetLook() {
    yawOff = pitchOff = 0;
    drag = pendingKey = null;
  }
  addEventListener(
    'pointerdown',
    e => {
      if ((mySeat < 0 && !seatedHere) || e.target?.tagName !== 'CANVAS') return;
      drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    },
    true
  );
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    turn(dx * 0.006, dy * 0.006);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const tapped = !drag.moved && e.type === 'pointerup' && pendingKey;
    const k = pendingKey;
    drag = pendingKey = null;
    if (tapped && mySeat >= 0) bet(k);
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  function key(code) {
    const d = /^(Digit|Numpad)([1-4])$/.exec(code);
    const arrows = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    if (arrows[code]) turn(...arrows[code]);
    else if (d) setChip(CHIPS[Number(d[2]) - 1]);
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
      resetLook();
      seatedHere = true;
      notice(touch ? 'Trascina il dito per guardarti intorno' : 'Trascina col mouse o usa le frecce per guardarti intorno', 'info');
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
  // la posa che vedono gli altri da seduti (station «seat», persone.js): sulla poltrona, girati verso il tavolo, con
  // la testa che guarda dove guarda la vista libera
  // la posa seduta di persone.js è fatta per un sedile normale (circa 45 cm) con y = 0: la poltrona è appena più alta
  const SEAT_Y = 0.05;
  function seatPose() {
    const c = mySeat >= 0 && chairs[mySeat]?.o;
    if (!c) return null;
    const p = c.getWorldPosition(new THREE.Vector3());
    const center = root.localToWorld(v3(0, -0.25, FELT_Z));
    const r = v => Math.round(v * 20) / 20;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    return {
      station: 'seat',
      x: r(p.x),
      z: r(p.z),
      y: SEAT_Y,
      // il personaggio guarda verso -z quando yaw è 0 (persone.js): yaw dal tavolo verso la poltrona
      yaw: r(Math.atan2(p.x - center.x, p.z - center.z)),
      look: r(wrap(yawOff)),
      pitch: r(-pitchOff) // come al cinema: in su è negativo
    };
  }
  function leave() {
    camReady = false;
    resetLook();
    seatedHere = false;
    send({ type: 'roulette', action: 'alzati' });
    mySeat = -1;
    buttons();
  }
  // dove guarda la visuale da seduti: dietro la poltrona, un po' in alto, verso il tabellone; mentre la pallina
  // gira la visuale va sopra la ruota e poi torna (passaggio morbido)
  const camEye = new THREE.Vector3(),
    camLook = new THREE.Vector3(),
    lookDir = new THREE.Vector3(),
    outLook = new THREE.Vector3();
  let camReady = false;
  function view(i) {
    const c = chairs[i]?.o;
    if (!c) return null;
    const seatPos = c.getWorldPosition(new THREE.Vector3());
    const center = root.localToWorld(v3(0, -0.25, FELT_Z));
    const d = seatPos.clone().sub(center).setY(0).normalize();
    // dagli occhi di chi è seduto: sulla poltrona, all'altezza della testa (il proprio personaggio è nascosto)
    let eye = seatPos.clone().sub(d.multiplyScalar(0.06)).setY(SEAT_Y + 1.29), // come movimento.js da seduti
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
    // la vista libera: la direzione di base girata di yawOff (intorno) e pitchOff (su e giù)
    lookDir.copy(camLook).sub(camEye);
    const len = lookDir.length() || 1;
    const yaw = Math.atan2(lookDir.x, lookDir.z) + yawOff,
      pitch = Math.max(-1.45, Math.min(1.45, Math.asin(lookDir.y / len) + pitchOff));
    outLook.set(
      camEye.x + Math.sin(yaw) * Math.cos(pitch) * len,
      camEye.y + Math.sin(pitch) * len,
      camEye.z + Math.cos(yaw) * Math.cos(pitch) * len
    );
    return { eye: camEye, look: outLook };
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
    hiding,
    seatPose
  };
}
