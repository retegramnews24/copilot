// Birzebugia, la gatta del club (blender/birzebugia_blocchi.blend → models/birzebugia.glb, docs/gatto.md).
// Gira in tutte le sale del club (atrio, cinema, sala tavoli, sala giochi, biliardo), sale su sedie, poltrone, tavoli,
// flipper e calcio balilla, ama dormire a palla sulle poltrone del cinema, va a presentarsi a chi arriva e, dopo una
// carezza, sta con te e ti segue per 2 minuti. Le strade vengono dalla mappa delle altezze (gatto-mappa.js,
// gatto-strada.js). Un telefono fa da guida (quello con l'id più piccolo tra chi è nel club): decide cosa fa e lo
// manda agli altri nella sua posa («bbg»); gli altri la mostrano. Le animazioni sono azioni di Blender (24 fps).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { loadMap } from './gatto-mappa.js?v=52410606b6';
import { makeNav, roomOf } from './gatto-strada.js?v=285126058f';

// velocità a passo e velocità del piede a terra nella camminata di Blender (misurata): zampe a tempo col corpo
const WALK = 0.45, WALK_CLIP = 0.29;
const RUN = 1.4, RUN_CLIP = 1.43;
const JUMP = { len: 30 / 24, up: 10 / 24, down: 21 / 24 }; // salto di Blender: stacco al fotogramma 10, arrivo al 21
const FOLLOW_TIME = 120; // dopo una carezza ti segue per 2 minuti (scelta del proprietario)
// modi di dormire sul fianco: disteso, a mezzaluna, a pallina
const SIDE = ['fianco', 'mezzaluna', 'luna'];
const SLEEP_SIDE = SIDE.map((s) => 'dorme_' + s);
const ONE_SHOT = new Set(['salto', 'stiracchia', 'zampata', 'da_stand_a_sit', 'da_stand_a_lie', 'da_sit_a_stand', 'da_sit_a_lie', 'da_lie_a_stand', 'da_lie_a_sit', ...SIDE.flatMap((s) => ['da_lie_a_' + s, 'da_' + s + '_a_lie'])]);
// come sta il corpo: cambiando posa si passa per il movimento vero (da_..._a_..., a terra a ogni fotogramma)
const POSTURE = { fermo: 'stand', strofina: 'stand', stiracchia: 'stand', cammina: 'stand', corre: 'stand', salto: 'stand', seduto: 'sit', si_lecca: 'sit', fusa: 'sit', zampata: 'sit', sdraiato: 'lie', dorme: 'lie', pancia_su: 'lie' };
for (const s of SIDE) POSTURE['dorme_' + s] = s;
const TRANS_LEN = 20 / 24;
const CALM = new Set(['seduto', 'si_lecca', 'sdraiato', 'dorme', ...SLEEP_SIDE, 'fermo', 'pancia_su', 'fusa', 'strofina']);
const LYING = new Set(['sdraiato', 'dorme', ...SLEEP_SIDE, 'pancia_su']), SITTING = new Set(['seduto', 'si_lecca', 'fusa']);
// carezza: [reazione, probabilità] secondo come sta; poi ti segue (tranne quando se ne va)
const REACTIONS = {
  lying: [['pancia_su', 0.35], ['annusa', 0.3], ['fusa_giu', 0.25], ['via', 0.1]],
  sitting: [['fusa', 0.4], ['annusa', 0.3], ['strofina', 0.2], ['via', 0.1]],
  standing: [['strofina', 0.5], ['annusa', 0.4], ['via', 0.1]]
};
// sale dove va a fare un giro (il cinema è la sua preferita: ci va anche a dormire, a parte)
const ROOMS = [['atrio', 0.3], ['tavoli', 0.2], ['giochi', 0.2], ['biliardo', 0.15], ['cinema', 0.15]];
const CLIP_OK = /^[a-z_]{1,20}$/;
const r2 = (v) => Math.round(v * 100) / 100;
const pick = (list) => { let x = Math.random(); for (const [k, w] of list) { if (x < w) return k; x -= w; } return list[list.length - 1][0]; };
const between = (a, b) => a + (b - a) * Math.random();

// distanza e velocità al tempo c dall'inizio di una camminata: sale in «ease» secondi, costante, scende alla fine
function travel(e, c) {
  const V = e.speed, A = e.ease, T = e.t1 - e.t0, L = e.len;
  c = Math.max(0, Math.min(T, c));
  if (c < A) return { d: (V * c * c) / (2 * A), v: (V * c) / A };
  if (c > T - A) { const r = T - c; return { d: L - (V * r * r) / (2 * A), v: (V * r) / A }; }
  return { d: (V * A) / 2 + V * (c - A), v: V };
}
function pointAt(pts, d) {
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s < d) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], k = b.s > a.s ? Math.min(1, Math.max(0, (d - a.s) / (b.s - a.s))) : 0;
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

export function createCat(scene, { audio = () => null, soundOk = () => false, now = () => performance.now() / 1000 } = {}) {
  const root = new THREE.Group();
  root.name = 'Birzebugia';
  root.visible = false;
  scene.add(root);
  let nav = null, perches = [];
  loadMap().then((g) => { nav = makeNav(g); perches = nav.perches().map((i) => ({ i, ...nav.center(i), room: null })); for (const p of perches) p.room = roomOf(p.x, p.z); });

  // ---- modello e animazioni
  let mixer = null, actions = {}, meowAction = null, sniffAction = null, head = null, current = null, currentClip = '';
  new GLTFLoader().load(new URL('models/birzebugia.glb', import.meta.url).href, (gltf) => {
    const model = gltf.scene;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    root.add(model);
    head = model.getObjectByName('testa');
    mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      // miagolio e annusata: solo testa, bocca, orecchie e occhi, sommati sopra quello che sta facendo
      if (clip.name === 'miagola' || clip.name === 'annusa') {
        const a = mixer.clipAction(THREE.AnimationUtils.makeClipAdditive(clip.clone(), 0));
        a.blendMode = THREE.AdditiveAnimationBlendMode;
        a.setLoop(THREE.LoopOnce, 1);
        if (clip.name === 'miagola') meowAction = a;
        else sniffAction = a;
        continue;
      }
      const a = mixer.clipAction(clip);
      if (ONE_SHOT.has(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      actions[clip.name] = a;
    }
  });
  let trans = null;
  // se cambia la posa (in piedi, seduto, sdraiato, sul fianco) prima fa il passaggio, poi l'azione nuova
  function want(clip, fade, T) {
    if (trans) {
      if (T < trans.until && trans.target === clip) return;
      trans = null;
      fade = 0.25;
    }
    if (clip === currentClip || !actions[clip]) return;
    const from = currentClip.startsWith('da_') ? currentClip.split('_a_')[1] : POSTURE[currentClip];
    const to = POSTURE[clip];
    let name = 'da_' + from + '_a_' + to;
    if (SIDE.includes(from) && to !== 'lie') name = 'da_' + from + '_a_lie';
    else if (SIDE.includes(to) && from !== 'lie') name = 'da_' + from + '_a_lie';
    if (from && to && from !== to && actions[name] && clip !== 'cammina' && clip !== 'corre' && clip !== 'salto') {
      play(name, 0.2);
      trans = { until: T + (SIDE.some((s) => name.includes(s)) ? 1 : TRANS_LEN), target: clip };
      return;
    }
    play(clip, fade);
  }
  function play(clip, fade) {
    const a = actions[clip];
    if (!a || clip === currentClip) return;
    a.reset();
    a.play();
    if (current) current.crossFadeTo(a, fade, false);
    current = a;
    currentClip = clip;
  }

  // ---- il cervello (solo sul telefono guida): una coda di episodi {kind: rest|walk|jump, t0, t1, clip, ...}
  let queue = [], mode = 'free', followId = null, followUntil = 0, deep = false, nextVisit = 0, reacting = 0;
  const known = new Set(), greet = [];
  let meowN = 0, sniffN = 0, lastMeowAt = 0;
  const here = { x: 0, z: 12, y: 0, yaw: 0, clip: 'dorme_luna' }; // dove è adesso (il primo giorno: al cinema)
  const rest = (clip, t0, dur, extra = {}) => ({ kind: 'rest', clip, t0, t1: t0 + dur, x: here.x, z: here.z, y: here.y, yaw: here.yaw, ...extra });
  const tail = (T) => (queue.length ? queue[queue.length - 1].t1 : T);
  function add(e) { queue.push(e); if (e.kind !== 'rest') { here.x = e.to.x; here.z = e.to.z; here.y = e.to.y; here.yaw = e.yaw; } here.clip = e.clip; }
  function addRest(clip, dur, extra) {
    const t0 = tail(now());
    const e = rest(clip, t0, dur, extra);
    if (!extra?.meowless && dur > 6 && clip !== 'dorme' && !clip.startsWith('dorme_') && Math.random() < 0.35) e.meow = t0 + between(1, dur - 1);
    add(e);
  }
  // va fino alla cella «goal» (camminando e saltando); false se non c'è strada
  function goTo(goal, run = false, dash = false) {
    if (!nav) return false;
    const from = nav.nearestStand(here.x, here.z, here.y, 6);
    if (from < 0 || goal < 0) return false;
    const path = nav.findPath(from, goal);
    if (!path || path.length < 2) return false;
    // seduta o sdraiata: prima si alza sul posto
    if (POSTURE[here.clip] !== 'stand') addRest('fermo', TRANS_LEN + 0.3 + (SIDE.includes(POSTURE[here.clip]) ? 1 : 0), { meowless: true });
    for (const leg of nav.toLegs(path)) {
      const t0 = tail(now());
      if (leg.kind === 'jump') {
        const yaw = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
        add({ kind: 'jump', clip: 'salto', t0, t1: t0 + JUMP.len, from: leg.from, to: leg.to, yawFrom: here.yaw, yaw });
      } else {
        const len = leg.pts[leg.pts.length - 1].s;
        if (len < 0.05) continue;
        const fast = run && (len > 3 || (dash && len > 0.8));
        const speed = (fast ? RUN : WALK) * between(0.9, 1.1), ease = fast ? 0.7 : 0.55;
        const a = leg.pts[leg.pts.length - 2] || leg.pts[0], b = leg.pts[leg.pts.length - 1];
        add({ kind: 'walk', clip: fast ? 'corre' : 'cammina', clipSpeed: fast ? RUN_CLIP : WALK_CLIP, t0, t1: t0 + len / speed + ease, pts: leg.pts, len, speed, ease, from: leg.pts[0], to: b, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
      }
    }
    return true;
  }
  // a riposo dove si trova: seduta, si lecca, sdraiata, dorme (sul fianco solo se c'è spazio), pancia in su…
  function settle(long = false) {
    const cellI = nav.toCell(here.x, here.z), roomy = cellI >= 0 && nav.roomy(cellI, 0.5) > 0.92;
    const what = Math.random();
    if (what < 0.25) addRest('seduto', between(8, 25));
    else if (what < 0.37) { addRest('seduto', between(2, 4)); addRest('si_lecca', between(6, 10)); addRest('seduto', between(3, 6)); }
    else if (what < 0.55) addRest('sdraiato', between(15, 40));
    else if (what < 0.75 || long) { addRest('sdraiato', between(3, 6)); sleep(between(40, 150), roomy); addRest('sdraiato', 2); addRest('stiracchia', 2.5, { meowless: true }); }
    else if (what < 0.82 && roomy) { addRest('sdraiato', 3); addRest('pancia_su', between(8, 15)); }
    else if (what < 0.9) { addRest('seduto', 3); addRest('zampata', 26 / 24); addRest('seduto', between(3, 6)); }
    else addRest('fermo', between(3, 6));
  }
  function sleep(total, roomy) {
    if (!roomy) return addRest('dorme', total);
    const list = ['dorme', ...SLEEP_SIDE], n = 1 + Math.floor(Math.random() * 3);
    let prev = '';
    for (let k = 0; k < n; k++) {
      let p = list[Math.floor(Math.random() * list.length)];
      if (p === prev) p = list[(list.indexOf(p) + 1) % list.length];
      addRest(p, (total / n) * between(0.7, 1.3));
      prev = p;
    }
  }
  const randomFloor = (room) => {
    for (let k = 0; k < 40; k++) {
      const p = perchesFloor(room);
      if (p >= 0) return p;
    }
    return -1;
  };
  function perchesFloor(room) {
    const box = { atrio: [-6.5, 6.5, -5.6, 5.6], tavoli: [-6.5, 6.5, -15.5, -6.6], giochi: [-18.5, -7.5, -5.6, 5.6], biliardo: [7.5, 18.5, -5.6, 5.6], cinema: [-6.5, 6.5, 6.8, 20] }[room];
    const x = between(box[0], box[1]), z = between(box[2], box[3]);
    const i = nav.nearestStand(x, z, null, 4);
    return i >= 0 && roomOf(nav.center(i).x, nav.center(i).z) === room ? i : -1;
  }
  // la sua giornata (scelta del proprietario: il cinema le piace un po' di più, ma non sta sempre e solo lì;
  // va in giro, si siede, gioca, corre)
  function planFree(people) {
    deep = false;
    const T = now();
    // c'è qualcuno: ogni tanto torna a trovarlo
    if (people.length && T > nextVisit && Math.random() < 0.3) {
      nextVisit = T + between(90, 240);
      const p = people[Math.floor(Math.random() * people.length)];
      if (visit(p)) return;
    }
    const roll = Math.random();
    if (roll < 0.2) {
      // la sua sala preferita: dorme profondamente, chiusa a palla, su una poltrona del cinema
      const seats = perches.filter((p) => p.room === 'cinema');
      const s = seats[Math.floor(Math.random() * seats.length)];
      if (s && goTo(s.i)) { deep = true; addRest('sdraiato', 3); addRest('dorme_luna', between(150, 400)); addRest('sdraiato', 2); addRest('stiracchia', 2.5, { meowless: true }); return; }
    }
    const room = pick(ROOMS);
    if (roll < 0.5) {
      // su un mobile: sedia, poltrona, divano, tavolo, flipper, calcio balilla… (e ci può anche dormire)
      const list = perches.filter((p) => p.room === room && p.y < 1.15);
      const s = list[Math.floor(Math.random() * list.length)];
      if (s && goTo(s.i, true)) { settle(); return; }
    }
    if (roll < 0.65 && play()) return;
    const f = randomFloor(room);
    if (f >= 0 && goTo(f, Math.random() < 0.35)) { settle(); return; }
    addRest('seduto', 5);
  }
  // gioca: da 2 a 4 scatti di corsa qua e là (1-3 m), zampate, poi si siede
  function play() {
    const n = 2 + Math.floor(Math.random() * 3);
    let done = 0;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = between(1, 3);
      const goal = nav.nearestStand(here.x + Math.sin(a) * d, here.z + Math.cos(a) * d, here.y, 4);
      if (goal < 0 || !goTo(goal, true, true)) continue;
      done++;
      if (Math.random() < 0.6) addRest('zampata', 26 / 24, { meowless: true });
      addRest('fermo', between(0.4, 1.2), { meowless: true });
    }
    if (!done) return false;
    addRest('seduto', between(4, 10));
    return true;
  }
  // va da una persona (fino a 60 cm da lei), si strofina, annusa, miagola
  function visit(p) {
    if (!nav) return false;
    const d = Math.hypot(p.x - here.x, p.z - here.z) || 1;
    const goal = nav.nearestStand(p.x + ((here.x - p.x) / d) * 0.6, p.z + ((here.z - p.z) / d) * 0.6, null, 6);
    if (!goTo(goal)) return false;
    const yaw = Math.atan2(p.x - here.x, p.z - here.z);
    here.yaw = yaw;
    addRest('strofina', between(3, 5), { yaw: yaw + Math.PI / 2, meow: tail(now()) + 0.5, sniff: true });
    // resta lì ad aspettare la carezza, poi torna alle sue cose
    addRest('seduto', between(8, 14), { yaw, meowless: true });
    return true;
  }
  // seguire: resta a 60-120 cm da chi l'ha accarezzata, si siede o si sdraia quando si ferma
  let followCheck = 0, followSince = 0;
  function planFollow(target, T) {
    const d = Math.hypot(target.x - here.x, target.z - here.z);
    if (d > 1.3) {
      const goal = nav.nearestStand(target.x + ((here.x - target.x) / d) * 0.7, target.z + ((here.z - target.z) / d) * 0.7, null, 6);
      if (goTo(goal, d > 4)) { followSince = T; return; }
    }
    here.yaw = Math.atan2(target.x - here.x, target.z - here.z);
    addRest(T - followSince > 10 ? 'sdraiato' : 'seduto', 2, { meowless: true });
  }
  // taglia la coda adesso (finisce il salto in corso) e riparte da dove si trova
  function cut(T) {
    const e = queue.find((q) => T < q.t1);
    if (e && e.kind === 'jump') { queue = queue.slice(0, queue.indexOf(e) + 1); return; }
    if (e) {
      const p = place(e, T);
      here.x = p.x; here.z = p.z; here.y = p.y; here.yaw = p.yaw ?? e.yaw;
      here.clip = e.clip;
    }
    queue = [];
  }
  function brain(T, people) {
    queue = queue.filter((q) => q.t1 > T - 5);
    // chi si collega: va sempre a trovarlo per farsi accarezzare, anche se dorme (scelta del proprietario); se sta
    // seguendo qualcuno ci va appena ha finito
    for (const p of people) if (!known.has(p.id)) { known.add(p.id); greet.push(p.id); }
    if (mode === 'free' && T > reacting && greet.length) {
      const id = greet.shift(), p = people.find((q) => q.id === id);
      if (p) { cut(T); deep = false; visit(p); }
    }
    if (mode === 'follow') {
      const target = people.find((p) => p.id === followId);
      if (!target || T > followUntil) { mode = 'free'; followId = null; }
      else if (T > followCheck && T > reacting) {
        followCheck = T + 1.5;
        const last = queue[queue.length - 1];
        const far = Math.hypot(target.x - (last ? last.kind === 'rest' ? last.x : last.to.x : here.x), target.z - (last ? last.kind === 'rest' ? last.z : last.to.z : here.z));
        if (!queue.length || tail(T) < T + 0.5 || far > 1.5) { if (far > 1.5) cut(T); planFollow(target, T); }
      }
    }
    if (mode === 'free' && tail(T) <= T + 0.1) planFree(people);
  }

  // ---- posizione nel tempo
  function place(e, T) {
    if (e.kind === 'walk') {
      const m = travel(e, T - e.t0), p = pointAt(e.pts, m.d);
      return { ...p, v: m.v };
    }
    if (e.kind === 'jump') {
      // salendo prima si alza e poi va avanti, scendendo prima va avanti e poi cala; in aria si gira
      const c = T - e.t0, a = e.from, b = e.to, dy = Math.atan2(Math.sin(e.yaw - e.yawFrom), Math.cos(e.yaw - e.yawFrom));
      if (c <= JUMP.up) return { x: a.x, z: a.z, y: a.y, yaw: e.yawFrom };
      if (c >= JUMP.down) return { x: b.x, z: b.z, y: b.y, yaw: e.yaw };
      const s = (c - JUMP.up) / (JUMP.down - JUMP.up), up = b.y > a.y;
      const h = up ? Math.pow(s, 1.5) : 1 - Math.pow(1 - s, 1.5);
      const v = up ? Math.min(1, s * 1.7) : Math.max(0, (s - 0.3) / 0.7);
      return { x: a.x + (b.x - a.x) * h, z: a.z + (b.z - a.z) * h, y: a.y + (b.y - a.y) * v + (0.12 + Math.abs(b.y - a.y) * 0.15) * Math.sin(Math.PI * s), yaw: e.yawFrom + dy * s * s * (3 - 2 * s) };
    }
    return { x: e.x, z: e.z, y: e.y, yaw: e.yaw };
  }

  // ---- disegno (guida e chi guarda)
  const shown = { x: 0, z: 12, y: 0, yaw: 0, clip: 'dorme_luna', v: 0 };
  let padCheck = 0, onFurniture = false;
  let lean = 0, look = 0, guide = false, seenRemote = false, lastMeow = 0, lastSniff = 0, purrOn = false, reactionKind = null;
  const pq = new THREE.Quaternion(), qa = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  // opts: { people: [{id, x, z}], me: {x, z} (per i suoni), guide: true se questo telefono decide, remote: stato «bbg»
  // della guida quando decide un altro }
  function update(dt, { people = [], me = null, guide: isGuide = false, remote = null } = {}) {
    const T = now();
    if (!nav) return;
    if (isGuide && !guide) {
      queue = [];
      if (!seenRemote) {
        // nessuno la stava guidando: compare in un posto a caso (scelta del proprietario). Il cinema un po' più spesso
        // (25%), poi su un mobile di qualsiasi sala (flipper, tavoli, divani, sedie…, 40%) o a terra (35%); dorme,
        // è sdraiata o seduta. Poi va subito a trovare chi c'è (anche te).
        const roll = Math.random();
        let spot = null;
        if (roll < 0.25) spot = perches.filter((q) => q.room === 'cinema');
        else if (roll < 0.65) spot = perches.filter((q) => q.y < 1.15 && q.room !== 'cinema');
        let s = spot && spot[Math.floor(Math.random() * spot.length)];
        if (!s) { const f = randomFloor(pick(ROOMS)); if (f >= 0) s = { ...nav.center(f), i: f }; }
        const roomy = s && nav.roomy(s.i, 0.5) > 0.92;
        const pose = Math.random() < 0.55 ? (roomy ? ['dorme', ...SLEEP_SIDE][Math.floor(Math.random() * 4)] : 'dorme') : Math.random() < 0.5 ? 'sdraiato' : 'seduto';
        if (s) Object.assign(shown, { x: s.x, z: s.z, y: s.y, yaw: Math.random() * 6.28, clip: pose });
        Object.assign(here, { x: shown.x, z: shown.z, y: shown.y, yaw: shown.yaw, clip: pose });
        addRest(pose, between(20, 120), { meowless: true });
      } else {
        // la guidava un altro telefono: si riparte da dove era, senza risalutare chi c'è già
        for (const p of people) known.add(p.id);
        Object.assign(here, { x: shown.x, z: shown.z, y: shown.y, yaw: shown.yaw, clip: shown.clip });
      }
    }
    if (remote) seenRemote = true;
    guide = isGuide;
    let e = null, p, clip, speedK = 1;
    if (guide) {
      brain(T, people);
      e = queue.find((q) => T < q.t1) || queue[queue.length - 1];
      if (!e) return;
      p = place(e, T);
      clip = e.clip;
      if (e.meow && e.meow > T - dt && e.meow <= T && clip !== 'dorme' && !clip.startsWith('dorme_')) meowN++;
      if (e.sniff && !e.sniffed) { e.sniffed = true; sniffN++; }
      shown.x = p.x; shown.z = p.z; shown.y = p.y; shown.v = p.v || 0;
      if (e.kind === 'walk') speedK = Math.max(0.15, (p.v || 0) / e.clipSpeed);
    } else {
      if (!remote) { root.visible = false; return; }
      // chi guarda: va verso l'ultimo stato della guida (arriva 5 volte al secondo)
      const k = Math.min(1, dt * 8);
      if (Math.hypot(remote.x - shown.x, remote.z - shown.z) > 3) { shown.x = remote.x; shown.z = remote.z; shown.y = remote.y; }
      shown.x += (remote.x - shown.x) * k; shown.z += (remote.z - shown.z) * k; shown.y += (remote.y - shown.y) * k;
      p = { x: shown.x, z: shown.z, y: shown.y, yaw: remote.r, v: remote.v };
      clip = CLIP_OK.test(remote.c) && actions[remote.c] ? remote.c : 'seduto';
      if (clip === 'cammina' || clip === 'corre') speedK = Math.max(0.15, (remote.v || 0) / (clip === 'corre' ? RUN_CLIP : WALK_CLIP));
      if (remote.m !== lastMeow) { if (lastMeow) { meowAction?.reset().play(); meowSound(me, p); } lastMeow = remote.m; }
      if (remote.a !== lastSniff) { if (lastSniff) sniffAction?.reset().play(); lastSniff = remote.a; }
      if (remote.p && !purrOn) startPurr(me, p);
      if (!remote.p && purrOn) stopPurr();
    }
    root.visible = true;
    root.position.set(p.x, p.y, p.z);
    let d = (p.yaw ?? shown.yaw) - shown.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const moving = clip === 'cammina' || clip === 'corre' || clip === 'salto';
    const turnStep = d * Math.min(1, dt * (moving ? 10 : 3));
    shown.yaw += turnStep;
    // in curva il corpo si inclina un po' verso l'interno
    const wantLean = moving && clip !== 'salto' && dt > 0 ? Math.max(-0.14, Math.min(0.14, -(turnStep / dt) * (p.v || 0) * 0.12)) : 0;
    lean += (wantLean - lean) * Math.min(1, dt * 5);
    root.rotation.set(0, shown.yaw, lean, 'YXZ');
    root.position.y += Math.abs(Math.sin(lean)) * 0.07;
    shown.clip = clip;
    want(clip, clip === 'salto' ? 0.15 : moving ? 0.4 : currentClip === 'cammina' || currentClip === 'corre' ? 0.5 : 0.7, T);
    if (current) current.timeScale = currentClip === 'cammina' || currentClip === 'corre' ? speedK : 1;
    if (guide) {
      if (meowN !== lastMeow) { if (lastMeow || meowN) { meowAction?.reset().play(); meowSound(me, p); } lastMeow = meowN; }
      if (sniffN !== lastSniff) { sniffAction?.reset().play(); lastSniff = sniffN; }
      if (purrOn && T > reacting) stopPurr();
    }
    if (mixer) mixer.update(dt);
    // la testa guarda chi le sta vicino (entro 2,2 m) quando è sveglia e ferma
    const awake = CALM.has(clip) && clip !== 'dorme' && clip !== 'pancia_su' && !clip.startsWith('dorme_');
    if (head && awake) {
      let best = null, bd = 2.2;
      for (const q of people) { const dd = Math.hypot(q.x - p.x, q.z - p.z); if (dd < bd && dd > 0.15) { bd = dd; best = q; } }
      let wantLook = 0;
      if (best) { wantLook = Math.atan2(best.x - p.x, best.z - p.z) - shown.yaw; wantLook = Math.atan2(Math.sin(wantLook), Math.cos(wantLook)); wantLook = Math.max(-0.8, Math.min(0.8, wantLook)); }
      look += (wantLook - look) * Math.min(1, dt * 4);
    } else look += (0 - look) * Math.min(1, dt * 4);
    if (head && Math.abs(look) > 0.002) {
      root.updateMatrixWorld(true);
      head.parent.getWorldQuaternion(pq);
      qa.setFromAxisAngle(UP, look);
      qa.premultiply(pq.clone().invert()).multiply(pq);
      head.quaternion.premultiply(qa);
    }
    spot.x = p.x;
    spot.z = p.z;
    // sopra un mobile (poltrona del cinema, sedia, tavolo…) il mobile tiene lontani: la si accarezza da più lontano
    if (T > padCheck) {
      padCheck = T + 0.5;
      let floor = p.y;
      for (let k = 0; k < 8; k++) { const h = nav.heightAt(p.x + Math.sin(k * 0.785) * 0.8, p.z + Math.cos(k * 0.785) * 0.8); if (h != null) floor = Math.min(floor, h); }
      onFurniture = p.y - floor > 0.2;
    }
    spot.pad = CALM.has(clip) && !(guide && T < reacting) ? (onFurniture ? 1.3 : 0.7) : -1;
    if (purr && me) purr.gain.gain.value = purrLevel(me, p);
  }

  // stato da mandare agli altri (solo la guida), piccolo: posizione, direzione, azione, velocità, contatori
  function netState() {
    return { x: r2(shown.x), z: r2(shown.z), y: r2(shown.y), r: r2(shown.yaw), c: shown.clip, v: r2(shown.v || 0), m: meowN, a: sniffN, ...(purrOn ? { p: 1 } : {}) };
  }

  // ---- carezze (le decide la guida). Non si può colpire né prendere: si può solo accarezzare.
  const spot = { x: 0, z: 12, hx: 0.22, hz: 0.22, pad: -1, label: 'Birzebugia', where: 'Lobby', cat: true, act: () => {} };
  function pet(whoId, who, me = who) {
    const T = now();
    if (!guide || !who || T < reacting) return false;
    const e = queue.find((q) => T < q.t1);
    const clip = e?.clip || here.clip;
    if (!CALM.has(clip)) return false;
    const state = LYING.has(clip) ? 'lying' : SITTING.has(clip) ? 'sitting' : 'standing';
    const kind = pick(REACTIONS[state]);
    reactionKind = kind;
    cut(T);
    here.clip = clip;
    const toWho = Math.atan2(who.x - here.x, who.z - here.z);
    if (kind === 'via') {
      // se ne va un po' più in là: niente da seguire
      mode = 'free';
      const d = 1.4, a = Math.atan2(here.x - who.x, here.z - who.z);
      const goal = nav.nearestStand(here.x + Math.sin(a) * d, here.z + Math.cos(a) * d, null, 6);
      if (goTo(goal)) { addRest(Math.random() < 0.6 ? 'seduto' : 'si_lecca', between(5, 8)); reacting = T + 1; return true; }
    }
    let dur = 5;
    if (kind === 'pancia_su') addRest('pancia_su', (dur = 7), { meowless: true });
    else if (kind === 'fusa_giu') addRest(clip === 'pancia_su' || SLEEP_SIDE.includes(clip) || clip === 'dorme' ? clip : 'sdraiato', (dur = 6), { meowless: true });
    else if (kind === 'fusa') addRest('fusa', (dur = 6), { meowless: true });
    else if (kind === 'strofina') { here.yaw = toWho; addRest('strofina', (dur = 5), { yaw: toWho + Math.PI / 2, meowless: true }); }
    else addRest(clip, (dur = 2.5), { sniff: true, meowless: true });
    reacting = T + dur;
    if (kind !== 'annusa') startPurr(me, here);
    // poi sta con te e ti segue per 2 minuti
    mode = 'follow';
    followId = whoId;
    followUntil = T + dur + FOLLOW_TIME;
    followCheck = T + dur;
    followSince = T + dur;
    deep = false;
    return true;
  }

  // ---- suoni (sintetizzati, piano): fusa e miagolio
  let purr = null;
  const purrLevel = (me, p) => 0.05 * Math.max(0, 1 - Math.hypot(me.x - p.x, me.z - p.z) / 4);
  function startPurr(me, p) {
    purrOn = true;
    const ac = audio();
    if (purr || !ac || ac.state !== 'running' || !soundOk() || !me) return;
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; ch[i] = last * 3.5; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260;
    const beat = ac.createGain(); beat.gain.value = 0.5;
    const lfo = ac.createOscillator(); lfo.frequency.value = 25;
    const depth = ac.createGain(); depth.gain.value = 0.5;
    lfo.connect(depth).connect(beat.gain);
    const gain = ac.createGain(); gain.gain.value = purrLevel(me, p);
    src.connect(low).connect(beat).connect(gain).connect(ac.destination);
    src.start(); lfo.start();
    purr = { src, lfo, gain };
  }
  function stopPurr() {
    purrOn = false;
    if (!purr) return;
    const ac = audio(), { src, lfo, gain } = purr;
    purr = null;
    try { const at = ac.currentTime; gain.gain.setTargetAtTime(0, at, 0.15); src.stop(at + 0.8); lfo.stop(at + 0.8); } catch { /* contesto chiuso */ }
  }
  function meowSound(me, p) {
    const ac = audio();
    if (!ac || ac.state !== 'running' || !soundOk() || !me) return;
    const level = 0.06 * Math.max(0, 1 - Math.hypot(me.x - p.x, me.z - p.z) / 7);
    if (level <= 0.001 || now() - lastMeowAt < 1) return;
    lastMeowAt = now();
    const at = ac.currentTime + 0.25, o = ac.createOscillator(), band = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, at); o.frequency.linearRampToValueAtTime(780, at + 0.22); o.frequency.linearRampToValueAtTime(430, at + 0.62);
    band.type = 'bandpass'; band.Q.value = 2.2;
    band.frequency.setValueAtTime(800, at); band.frequency.linearRampToValueAtTime(1500, at + 0.25); band.frequency.linearRampToValueAtTime(900, at + 0.62);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(level, at + 0.06); g.gain.setValueAtTime(level, at + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.66);
    o.connect(band).connect(g).connect(ac.destination);
    o.start(at); o.stop(at + 0.7);
  }

  return {
    root, spot, update, pet, netState,
    // per le prove
    testFree: () => { mode = 'free'; followId = null; reacting = 0; cut(now()); },
    debug: () => ({ guide, mode, followId, followUntil, deep, reaction: reactionKind, here: { ...here }, queue: queue.map((q) => q.kind + ' ' + q.clip + ' ' + (q.t1 - q.t0).toFixed(1)), ready: !!nav && !!mixer }),
    dispose: () => { stopPurr(); root.removeFromParent(); }
  };
}
