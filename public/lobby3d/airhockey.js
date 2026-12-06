// Air hockey della sala giochi (docs/air-hockey.md). Modello models/airhockey.glb (blender/airhockey_build.py), regole e
// fisica in ../airhockey-fisica.js, partita sul server (server/club/airhockey-hub.js, messaggio {type: 'airhockey'}).
// Qui: il tavolo nella sala, disco e piattelli che si muovono come dice il server, il proprio piattello che segue
// subito il dito o il mouse (o le frecce), il segnapunti sui due display, i suoni, la visuale da dietro la propria porta.
// createAirHockey(gltf, deps) → {root, seat(i), update(dt, pos), state(msg), view(i), leave(), mySlot()}.
import * as THREE from 'three';
import { TABLE, PUCK, MALLET, malletBox, unpack } from '../airhockey-fisica.js?v=6f13682426';

const COLORS = ['#ff3b3b', '#3b8bff'];
const NAMES = ['Rosso', 'Blu'];
const SEND_EVERY = 0.033; // il piattello al server: al massimo 30 volte al secondo
const BEHIND = 0.08; // chi guarda vede il tavolo 80 ms indietro, mosso tra due messaggi

export function createAirHockey(
  gltf,
  { send = () => {}, notice = () => {}, audio = () => null, el, dock, touch, camera, host, exit = () => {} } = {}
) {
  const root = gltf.scene;
  const part = n => root.getObjectByName(n);
  root.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  const disco = part('disco'),
    mallets = [part('piattello_rosso'), part('piattello_blu')];
  // il piano visto di sbieco resta nitido
  part('piano')?.traverse(o => {
    if (o.isMesh && o.material?.map) o.material.map.anisotropy = 16;
  });
  // ---------- segnapunti: un disegno sui due display ----------
  const board = document.createElement('canvas');
  board.width = 512;
  board.height = 96;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.flipY = false; // come le immagini dei modelli glTF: altrimenti scritte e numeri vengono sottosopra
  for (const n of ['schermo_a', 'schermo_b']) {
    const o = part(n);
    if (o) o.material = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
  }
  let shownScore = '';
  function drawBoard(g, occupied) {
    const key = g.score.join('-') + g.phase + g.winner + occupied.join();
    if (key === shownScore) return;
    shownScore = key;
    const c = board.getContext('2d');
    c.fillStyle = '#05060a';
    c.fillRect(0, 0, 512, 96);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 64px "Courier New", monospace';
    for (const s of [0, 1]) {
      c.fillStyle = COLORS[s];
      c.shadowColor = COLORS[s];
      c.shadowBlur = 14;
      c.fillText(String(g.score[s]), s ? 416 : 96, 52);
    }
    c.shadowBlur = 0;
    c.font = 'bold 22px system-ui, sans-serif';
    c.fillStyle = '#ffe9a8';
    const who = occupied.length === 2 ? 'IN DUE' : occupied.length === 1 ? 'COMPUTER' : 'AIR HOCKEY';
    c.fillText(g.phase === 'end' ? 'VINCE ' + NAMES[g.winner].toUpperCase() : who, 256, 30);
    c.fillStyle = '#9fb3c8';
    c.fillText('A ' + g.target, 256, 70);
    boardTex.needsUpdate = true;
  }

  // ---------- stato dal server ----------
  let snaps = [], // ultimi messaggi {t (ora del server in s), g}
    clockOff = 0,
    mySlot = -1,
    pending = -1, // posto chiesto, in attesa della risposta
    occupied = [],
    aim = null, // dove vuole andare il proprio piattello (campo)
    lastSend = 0,
    sentKey = '',
    watching = false,
    watchT = 0;
  const now = () => (Date.now() + clockOff) / 1000;
  function state(msg) {
    if (msg.no === 'occupato') {
      notice('Posto occupato', 'info');
      pending = -1;
      exit();
      return;
    }
    if (!msg.game) return;
    clockOff = (msg.t || Date.now()) - Date.now();
    const g = unpack(msg.game);
    snaps.push({ t: (msg.t || Date.now()) / 1000, g });
    if (snaps.length > 6) snaps.shift();
    occupied = msg.occupied || [];
    const was = mySlot;
    mySlot = msg.slot;
    if (mySlot >= 0) pending = -1;
    if (was < 0 && mySlot >= 0) aim = { ...g.m[mySlot] };
    drawBoard(g, occupied);
    for (const e of msg.ev || []) play(e);
    buttons();
  }

  // ---------- suoni (fatti al volo): colpo di plastica, sponda, disco nella porta ----------
  function play(e) {
    const ctx = audio();
    if (!ctx) return;
    const t = ctx.currentTime,
      p = Math.max(0.08, Math.min(1, e.p || 0.5));
    const noise = (dur, f, q, vol) => {
      const n = Math.floor(ctx.sampleRate * dur),
        buf = ctx.createBuffer(1, n, ctx.sampleRate),
        d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        g = ctx.createGain();
      src.buffer = buf;
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = q;
      g.gain.value = vol;
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t);
    };
    if (e.e === 'hit') noise(0.05, 2400 + 1200 * p, 2.5, 0.5 * p);
    else if (e.e === 'rail') noise(0.08, 700 + 400 * p, 1.8, 0.45 * p);
    else if (e.e === 'goal') {
      noise(0.25, 300, 1.2, 0.7);
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(660, t + 0.2);
      o.frequency.setValueAtTime(880, t + 0.38);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.setValueAtTime(0.08, t + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(ctx.destination);
      o.start(t + 0.2);
      o.stop(t + 0.75);
    }
  }

  // ---------- comandi: il piattello segue il dito o il mouse sul piano, o le frecce ----------
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(),
    hitP = new THREE.Vector3();
  const seated = () => mySlot >= 0 || pending >= 0;
  const side = () => (mySlot >= 0 ? mySlot : pending);
  function toField(world) {
    const p = root.worldToLocal(world.clone());
    return { x: p.x, y: -p.z };
  }
  function clampAim(a) {
    const b = malletBox(side());
    a.x = Math.max(b.x0, Math.min(b.x1, a.x));
    a.y = Math.max(-b.y, Math.min(b.y, a.y));
    return a;
  }
  function pointer(e) {
    if (!seated() || !camera || e.target?.tagName !== 'CANVAS') return;
    const r = e.target.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const up = new THREE.Vector3(0, 1, 0);
    plane.setFromNormalAndCoplanarPoint(up, root.localToWorld(new THREE.Vector3(0, TABLE.Z + 0.02, 0)));
    if (!ray.ray.intersectPlane(plane, hitP)) return;
    aim = clampAim(toField(hitP));
  }
  addEventListener('pointermove', pointer);
  addEventListener('pointerdown', pointer);
  const keys = new Set();
  addEventListener('keydown', e => {
    if (!seated()) return;
    if (/^(Arrow|Key[WASD])/.test(e.code)) keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && last()?.g.phase === 'end') send({ type: 'airhockey', action: 'again' });
  });
  addEventListener('keyup', e => keys.delete(e.code));

  // ---------- tasti e scritte ----------
  const info = document.createElement('div');
  info.hidden = true;
  info.style.cssText = touch
    ? 'order:1;width:100%;text-align:center;color:#ffe9a8;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 60px);left:50%;transform:translateX(-50%);color:#ffe9a8;font:600 15px system-ui,sans-serif;text-shadow:0 1px 3px #000;white-space:nowrap';
  const again = document.createElement('button');
  again.hidden = true;
  again.textContent = 'Di nuovo' + (touch ? '' : ' (Spazio)');
  again.onclick = () => send({ type: 'airhockey', action: 'again' });
  again.style.cssText = touch
    ? 'order:2'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 96px);left:50%;transform:translateX(-50%)';
  (touch ? dock : el)?.append(info, again);
  const last = () => snaps[snaps.length - 1];
  function buttons() {
    info.hidden = !seated();
    const g = last()?.g;
    again.hidden = !seated() || g?.phase !== 'end';
    if (!seated() || !g) return;
    const s = side(),
      other = 1 - s,
      vs = occupied.includes(other) ? 'in due' : 'contro il computer';
    info.textContent =
      g.phase === 'end'
        ? (g.winner === s ? 'Hai vinto ' : 'Hai perso ') + g.score[s] + ' a ' + g.score[other]
        : 'Sei il ' + NAMES[s].toLowerCase() + ' · ' + vs + ' · ' + g.score[s] + ' a ' + g.score[other] +
          ' · vince chi arriva a ' + g.target + (touch ? '' : ' · muovi il mouse');
  }

  // ---------- animazione ----------
  const place = (o, x, y, z = TABLE.Z) => o?.position.set(x, z, -y);
  // il disco dal messaggio più nuovo, mandato avanti per il tempo passato (con i rimbalzi sulle sponde lunghe)
  function ahead(p, dt) {
    const lim = TABLE.PY - PUCK.r;
    let x = p.x + p.vx * dt,
      y = p.y + p.vy * dt;
    if (Math.abs(y) > lim) y = Math.sign(y) * (2 * lim - Math.abs(y));
    x = Math.max(-TABLE.PX - 0.06, Math.min(TABLE.PX + 0.06, x));
    return { x, y };
  }
  function between(t) {
    if (!snaps.length) return null;
    let a = snaps[0],
      b = snaps[snaps.length - 1];
    for (let i = 0; i < snaps.length - 1; i++)
      if (snaps[i].t <= t && snaps[i + 1].t >= t) {
        a = snaps[i];
        b = snaps[i + 1];
        break;
      }
    const k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1;
    const mix = (u, v) => u + (v - u) * k;
    return {
      puck: { x: mix(a.g.puck.x, b.g.puck.x), y: mix(a.g.puck.y, b.g.puck.y) },
      m: [0, 1].map(i => ({ x: mix(a.g.m[i].x, b.g.m[i].x), y: mix(a.g.m[i].y, b.g.m[i].y) })),
      phase: b.g.phase
    };
  }
  function update(dt, pos) {
    // chi è vicino al tavolo riceve la partita (watch ogni 3 secondi), chi va via smette
    const near = seated() || (pos && Math.hypot(pos.x - root.position.x, pos.z - root.position.z) < 9);
    watchT -= dt;
    if (near && watchT <= 0) {
      watchT = 3;
      watching = true;
      send({ type: 'airhockey', action: 'watch' });
    } else if (!near && watching) {
      watching = false;
      send({ type: 'airhockey', action: 'unwatch' });
      snaps = [];
    }
    // frecce o WASD: il piattello si muove a 2,5 m/s (dal punto di vista di chi gioca: avanti verso l'altra porta)
    if (seated() && keys.size && aim) {
      const fwd = side() === 0 ? 1 : -1,
        v = 2.5 * dt,
        k = c => keys.has(c);
      aim.x += fwd * v * ((k('ArrowUp') || k('KeyW') ? 1 : 0) - (k('ArrowDown') || k('KeyS') ? 1 : 0));
      aim.y += fwd * v * ((k('ArrowLeft') || k('KeyA') ? 1 : 0) - (k('ArrowRight') || k('KeyD') ? 1 : 0));
      clampAim(aim);
    }
    // il proprio piattello al server
    lastSend -= dt;
    if (mySlot >= 0 && aim && lastSend <= 0) {
      const key = Math.round(aim.x * 500) + ',' + Math.round(aim.y * 500);
      if (key !== sentKey) {
        sentKey = key;
        lastSend = SEND_EVERY;
        send({ type: 'airhockey', action: 'input', x: Math.round(aim.x * 1000) / 1000, y: Math.round(aim.y * 1000) / 1000 });
      }
    }
    if (!snaps.length) return;
    const top = last();
    if (mySlot >= 0) {
      // chi gioca: il disco più nuovo mandato avanti, l'altro piattello poco indietro, il proprio dove è il dito
      const age = Math.min(0.1, Math.max(0, now() - top.t));
      const pk = top.g.phase === 'play' ? ahead(top.g.puck, age) : top.g.puck;
      place(disco, pk.x, pk.y, TABLE.Z + 0.0004);
      const other = between(now() - 0.05);
      const o = 1 - mySlot;
      if (other) place(mallets[o], other.m[o].x, other.m[o].y);
      const mine = aim || top.g.m[mySlot];
      place(mallets[mySlot], mine.x, mine.y);
    } else {
      const v = between(now() - BEHIND);
      if (!v) return;
      place(disco, v.puck.x, v.puck.y, TABLE.Z + 0.0004);
      for (const i of [0, 1]) place(mallets[i], v.m[i].x, v.m[i].y);
    }
    if (disco) disco.visible = Math.abs(disco.position.x) < TABLE.PX + 0.05;
  }

  // ---------- posti (per le macchinette) e visuale ----------
  const seatCtl = [0, 1].map(i => ({
    root,
    airhockey: true,
    seat: i,
    enter() {
      pending = i;
      aim = { x: (i ? 1 : -1) * (TABLE.PX - 0.18), y: 0 };
      send({ type: 'airhockey', action: 'join', slot: i });
      notice(touch ? 'Muovi il dito sul tavolo' : 'Muovi il mouse sul tavolo (o le frecce)', 'info');
      buttons();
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
    if (seated()) send({ type: 'airhockey', action: 'leave' });
    mySlot = pending = -1;
    aim = null;
    keys.clear();
    buttons();
  }
  // da dietro la propria porta, in alto, verso il centro del tavolo
  const eye = new THREE.Vector3(),
    look = new THREE.Vector3();
  function view(i) {
    const s = i ? 1 : -1;
    eye.copy(root.localToWorld(new THREE.Vector3(s * (TABLE.PX + 0.55), 1.62, 0)));
    look.copy(root.localToWorld(new THREE.Vector3(-s * 0.15, TABLE.Z, 0)));
    return { eye, look };
  }
  return { root, seat: i => seatCtl[i], update, state, view, leave, mySlot: () => mySlot, MALLET };
}
