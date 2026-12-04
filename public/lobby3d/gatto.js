// Birzebugia, la gatta del club (blender/birzebugia_blocchi.blend → models/birzebugia.glb, docs/gatto.md).
// Gira in tutte le sale del club (atrio, cinema, sala tavoli, sala giochi, biliardo), sale su sedie, poltrone, tavoli,
// flipper e calcio balilla, ama dormire a palla sulle poltrone del cinema, va a presentarsi a chi arriva e, dopo una
// carezza, sta con te e ti segue per 2 minuti. Le strade vengono dalla mappa delle altezze (gatto-mappa.js,
// gatto-strada.js). Un telefono fa da guida (quello con l'id più piccolo tra chi è nel club): decide cosa fa e lo
// manda agli altri nella sua posa («bbg»); gli altri la mostrano. Le animazioni sono azioni di Blender (24 fps).
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { loadMap } from './gatto-mappa.js?v=1851aed4e3';
import { makeNav, roomOf } from './gatto-strada.js?v=a8ac60fd97';

// velocità a passo e velocità del piede a terra nella camminata di Blender (misurata): zampe a tempo col corpo
// (prima 0,45 m/s: le zampe giravano una volta e mezza più in fretta del passo; scelta del proprietario: più piano, G19)
const WALK = 0.32, WALK_CLIP = 0.29;
const RUN = 1.4, RUN_CLIP = 1.43;
const JUMP = { len: 30 / 24, up: 10 / 24, down: 21 / 24 }; // salto di Blender: stacco al fotogramma 10, arrivo al 21
const FOLLOW_TIME = 120; // dopo una carezza ti segue per 2 minuti (scelta del proprietario)
// modi di dormire sul fianco: disteso, a mezzaluna, a pallina
const SIDE = ['fianco', 'mezzaluna', 'luna'];
const SLEEP_SIDE = SIDE.map((s) => 'dorme_' + s);
const ONE_SHOT = new Set(['salto', 'stiracchia', 'zampata', 'da_stand_a_sit', 'da_stand_a_lie', 'da_sit_a_stand', 'da_sit_a_lie', 'da_lie_a_stand', 'da_lie_a_sit', ...SIDE.flatMap((s) => ['da_lie_a_' + s, 'da_' + s + '_a_lie'])]);
// come sta il corpo: cambiando posa si passa per il movimento vero (da_..._a_..., a terra a ogni fotogramma)
const POSTURE = { fermo: 'stand', strofina: 'stand', stiracchia: 'stand', cammina: 'stand', corre: 'stand', salto: 'stand', seduto: 'sit', si_lecca: 'sit', fusa: 'sit', zampata: 'sit', sdraiato: 'lie', dorme: 'lie', pancia_su: 'lie', pasta: 'lie', unghie: 'stand', acquattata: 'stand', gira: 'stand', lava_faccia: 'sit', lava_dietro: 'sit' };
for (const s of SIDE) POSTURE['dorme_' + s] = s;
const TRANS_LEN = 20 / 24;
const CALM = new Set(['seduto', 'si_lecca', 'lava_faccia', 'lava_dietro', 'sdraiato', 'pasta', 'dorme', ...SLEEP_SIDE, 'fermo', 'pancia_su', 'fusa', 'strofina']);
const LYING = new Set(['sdraiato', 'pasta', 'dorme', ...SLEEP_SIDE, 'pancia_su']), SITTING = new Set(['seduto', 'si_lecca', 'lava_faccia', 'lava_dietro', 'fusa']);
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
  let mixer = null, actions = {}, head = null, current = null, currentClip = '';
  // da sommare sopra l'azione di base: miagolio, annusata, sbadiglio (una volta), coda e orecchie contente o
  // infastidite (finché dura l'umore)
  const over = {};
  new GLTFLoader().load(new URL('models/birzebugia.glb', import.meta.url).href, (gltf) => {
    const model = gltf.scene;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    root.add(model);
    head = model.getObjectByName('testa');
    mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      if (['miagola', 'annusa', 'sbadiglia', 'coda_felice', 'infastidita'].includes(clip.name)) {
        // la differenza si misura dalla posa di riposo del modello (non dal primo fotogramma): così anche coda
        // contenta e infastidita, che non partono da zero, si sommano giuste
        const rest = new THREE.AnimationClip(clip.name + '_riposo', 0, clip.tracks.map((tr) => {
          const dot = tr.name.lastIndexOf('.'), node = model.getObjectByName(tr.name.slice(0, dot)), prop = tr.name.slice(dot + 1);
          const v = node ? node[prop].toArray() : tr.values.slice(0, tr.getValueSize());
          return new tr.constructor(tr.name, [0], v);
        }));
        const a = mixer.clipAction(THREE.AnimationUtils.makeClipAdditive(clip.clone(), 0, rest, 24));
        a.blendMode = THREE.AdditiveAnimationBlendMode;
        if (clip.name === 'coda_felice' || clip.name === 'infastidita') a.setLoop(THREE.LoopRepeat, Infinity);
        else a.setLoop(THREE.LoopOnce, 1);
        over[clip.name] = a;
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

  // ---- giochi in uso (flipper, calcio balilla): sopra non ci va e, se c'è, scende (scelta del proprietario, G8)
  let busy = [], busyCheck = 0, testBusy = [];
  const inBusy = (x, z, y) => y > 0.4 && busy.some((b) => Math.abs(x - b.x) < b.hx && Math.abs(z - b.z) < b.hz);
  const busyCell = (i) => { const c = nav.center(i); return inBusy(c.x, c.z, c.y); };
  // posti dove è seduto qualcuno: non ci sale (scelta del proprietario, G7), tranne quando va apposta accanto o in
  // braccio (sitWith); se qualcuno si siede dove sta lei, scende
  const taken = (x, z, y) => y > 0.3 && lastPeople.some((q) => q.seat && Math.hypot(q.seat.x - x, q.seat.z - z) < 0.45);
  function leaveGame(T) {
    if (T < busyCheck || lap) return;
    busyCheck = T + 1;
    const cur = queue.find((q) => T < q.t1);
    if (!cur || cur.kind !== 'rest') return;
    let game = inBusy(cur.x, cur.z, cur.y) ? busy.find((b) => Math.abs(cur.x - b.x) < b.hx && Math.abs(cur.z - b.z) < b.hz) : null;
    if (!game && taken(cur.x, cur.z, cur.y)) game = lastPeople.find((q) => q.seat && Math.hypot(q.seat.x - cur.x, q.seat.z - cur.z) < 0.45).seat;
    if (!game) return;
    cut(T);
    deep = false;
    if (!goTo(nav.nearestStand(here.x, here.z, 0, 15))) return;
    // poi si siede lì accanto a guardare la partita
    here.yaw = Math.atan2(game.x - here.x, game.z - here.z);
    addRest('seduto', between(15, 40), { meowless: true });
  }

  // ---- il cervello (solo sul telefono guida): una coda di episodi {kind: rest|walk|jump, t0, t1, clip, ...}
  let queue = [], mode = 'free', followId = null, followUntil = 0, deep = false, nextVisit = 0, reacting = 0;
  const known = new Set(), greet = [], seenAt = new Map(), greetTries = new Map();
  let greetRetry = 0;
  // saluto in corso: { id, x, z (dove sta andando), next (prossimo controllo), until }. Se chi saluta si sposta e lei
  // lo vede, cambia strada subito e va dove è adesso (richiesta del proprietario, 4 dicembre 2026: prima andava fino
  // al punto dove la persona era comparsa)
  let greeting = null;
  // lo vede: non troppo lontano e niente muri o mobili alti in mezzo
  function sees(p) {
    const d = Math.hypot(p.x - here.x, p.z - here.z);
    if (!nav || d > 15) return false;
    const steps = Math.ceil(d / 0.25);
    for (let k = 1; k < steps; k++) {
      const h = nav.heightAt(here.x + ((p.x - here.x) * k) / steps, here.z + ((p.z - here.z) * k) / steps);
      if (h == null || h > here.y + 1.2) return false;
    }
    return true;
  }
  let meowN = 0, sniffN = 0, lastMeowAt = 0;
  const here = { x: 0, z: 12, y: 0, yaw: 0, clip: 'dorme_luna' }; // dove è adesso (il primo giorno: al cinema)
  const rest = (clip, t0, dur, extra = {}) => ({ kind: 'rest', clip, t0, t1: t0 + dur, x: here.x, z: here.z, y: here.y, yaw: here.yaw, ...extra });
  const tail = (T) => (queue.length ? queue[queue.length - 1].t1 : T);
  function add(e) { queue.push(e); if (e.kind !== 'rest') { here.x = e.to.x; here.z = e.to.z; here.y = e.to.y; here.yaw = e.yaw; } here.clip = e.clip; }
  function addRest(clip, dur, extra) {
    const t0 = tail(now());
    // zampata e stiracchiata partono da un'altra posa: prima c'è il passaggio (sedersi, alzarsi), che si mangiava quasi
    // tutta la mossa (G10). Si aggiunge il suo tempo
    if ((clip === 'zampata' || clip === 'stiracchia') && POSTURE[here.clip] && POSTURE[here.clip] !== POSTURE[clip]) dur += TRANS_LEN + (SIDE.includes(POSTURE[here.clip]) ? 1 : 0);
    const e = rest(clip, t0, dur, extra);
    if (!extra?.meowless && dur > 6 && clip !== 'dorme' && !clip.startsWith('dorme_') && Math.random() < 0.35) e.meow = t0 + between(1, dur - 1);
    add(e);
  }
  // un salto: dura secondo la lunghezza (prima sempre 1,25 s: lenti i corti, a scatto i lunghi, G9). k allunga o
  // accorcia l'azione «salto» di Blender, stacco e arrivo compresi
  function jump(t0, from, to, yaw) {
    const d = Math.hypot(to.x - from.x, to.z - from.z, to.y - from.y), k = Math.max(0.8, Math.min(1.2, 0.68 + d * 0.4));
    return { kind: 'jump', clip: 'salto', t0, t1: t0 + JUMP.len * k, k, from, to, yawFrom: here.yaw, yaw };
  }
  // va fino alla cella «goal» (camminando e saltando); false se non c'è strada
  function goTo(goal, run = false, dash = false) {
    if (!nav) return false;
    // sopra un gioco in uso no (flipper, calcio balilla): a terra lì vicino, se c'è
    if (goal >= 0 && busyCell(goal)) { const c = nav.center(goal); goal = nav.nearestStand(c.x, c.z, 0, 12); if (goal < 0 || busyCell(goal)) return false; }
    const from = nav.nearestStand(here.x, here.z, here.y, 6);
    if (from < 0 || goal < 0) return false;
    // gira attorno a chi è in piedi (scelta del proprietario, G7)
    const path = nav.findPath(from, goal, { avoid: lastPeople.filter((p) => !p.seat) });
    if (!path || path.length < 2) return false;
    // seduta o sdraiata: prima si alza sul posto
    if (POSTURE[here.clip] !== 'stand') addRest('fermo', TRANS_LEN + 0.3 + (SIDE.includes(POSTURE[here.clip]) ? 1 : 0), { meowless: true });
    for (const leg of nav.toLegs(path)) {
      const t0 = tail(now());
      if (leg.kind === 'jump') add(jump(t0, leg.from, leg.to, Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z)));
      else {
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
    if (what < 0.25) addRest('seduto', between(8, 25), { yawn: Math.random() < 0.15 });
    else if (what < 0.37) {
      // si lava: la zampa, la faccia, la zampa di dietro alzata (quelle che ci sono)
      addRest('seduto', between(2, 4));
      const wash = ['si_lecca', 'lava_faccia', 'lava_dietro'].filter((c) => actions[c]);
      for (let k = 0, n = 1 + Math.floor(Math.random() * 2); k < n; k++) addRest(wash[Math.floor(Math.random() * wash.length)], between(5, 9));
      addRest('seduto', between(3, 6));
    }
    else if (what < 0.55) addRest('sdraiato', between(15, 40));
    else if (what < 0.75 || long) {
      // prima di dormire a volte fa la pasta (con le fusa); svegliandosi sbadiglia e si stiracchia
      addRest('sdraiato', between(3, 6));
      if (actions.pasta && Math.random() < 0.5) addRest('pasta', between(4, 8), { purr: true, meowless: true });
      sleep(between(40, 150), roomy);
      addRest('sdraiato', 2, { yawn: true, meowless: true });
      addRest('stiracchia', 2.5, { meowless: true });
    }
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
    // qualcuno è seduto: a volte gli va accanto o in braccio
    const seated = people.filter((p) => p.seat);
    if (seated.length && Math.random() < 0.25 && sitWith(seated[Math.floor(Math.random() * seated.length)])) return;
    // qualcosa si muove (il film al cinema, il flipper, la pallina del balilla): a volte va a guardarlo
    if (sights.length && Math.random() < 0.25 && watch(sights[Math.floor(Math.random() * sights.length)])) return;
    // si fa le unghie sul davanti di un divano, di una poltrona o di una sedia
    if (actions.unghie && Math.random() < 0.08 && scratch()) return;
    const roll = Math.random();
    if (roll < 0.2) {
      // la sua sala preferita: dorme profondamente, chiusa a palla, su una poltrona del cinema
      const seats = perches.filter((p) => p.room === 'cinema' && !taken(p.x, p.z, p.y));
      const s = seats[Math.floor(Math.random() * seats.length)];
      if (s && goTo(s.i)) { deep = true; addRest('sdraiato', 3); addRest('dorme_luna', between(150, 400)); addRest('sdraiato', 2); addRest('stiracchia', 2.5, { meowless: true }); return; }
    }
    const room = pick(ROOMS);
    if (roll < 0.5) {
      // su un mobile: sedia, poltrona, divano, tavolo, flipper, calcio balilla… (e ci può anche dormire)
      const list = perches.filter((p) => p.room === room && p.y < 1.15 && !inBusy(p.x, p.z, p.y) && !taken(p.x, p.z, p.y));
      const s = list[Math.floor(Math.random() * list.length)];
      if (s && goTo(s.i, true)) { settle(); return; }
    }
    if (roll < 0.65 && gioca()) return;
    const f = randomFloor(room);
    if (f >= 0 && goTo(f, Math.random() < 0.35)) { settle(); return; }
    addRest('seduto', 5);
  }
  // guardare una cosa che si muove: si siede vicino (al cinema su una poltrona) e la segue con la testa
  function watch(s) {
    let goal = -1;
    if (s.what === 'schermo') {
      const seats = perches.filter((p) => p.room === 'cinema' && p.z > 11 && p.z < 17 && !taken(p.x, p.z, p.y));
      const p = seats[Math.floor(Math.random() * seats.length)];
      if (p) goal = p.i;
    } else {
      const a = Math.random() * Math.PI * 2;
      goal = nav.nearestStand(s.x + Math.sin(a) * 1.3, s.z + Math.cos(a) * 1.3, null, 6);
    }
    if (goal < 0 || !goTo(goal)) return false;
    here.yaw = Math.atan2(s.x - here.x, s.z - here.z);
    addRest('seduto', between(25, 80), { meowless: true });
    return true;
  }
  // unghie: davanti a un divano, una poltrona o una sedia, girata verso il mobile
  function scratch() {
    const list = perches.filter((p) => p.y > 0.3 && p.y < 0.7);
    const p = list[Math.floor(Math.random() * list.length)];
    if (!p) return false;
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * Math.PI * 2;
      const i = nav.nearestStand(p.x + Math.sin(a) * 0.55, p.z + Math.cos(a) * 0.55, p.y - 0.45, 2);
      if (i < 0) continue;
      const c = nav.center(i);
      if (Math.abs(c.y - (p.y - 0.45)) > 0.15) continue;
      if (!goTo(i)) continue;
      here.yaw = Math.atan2(p.x - here.x, p.z - here.z);
      addRest('unghie', between(3, 6), { meowless: true });
      addRest('seduto', between(3, 6));
      return true;
    }
    return false;
  }
  // gioca: da 2 a 4 scatti di corsa qua e là (1-3 m), zampate, poi si siede
  // (si chiama «gioca» e non «play»: play è la funzione che fa partire un'azione; con lo stesso nome la copriva e
  // nessuna azione partiva più, la gatta restava ferma e la testa girava su se stessa)
  function gioca() {
    const n = 2 + Math.floor(Math.random() * 3);
    let done = 0;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, d = between(1, 3);
      const goal = nav.nearestStand(here.x + Math.sin(a) * d, here.z + Math.cos(a) * d, here.y, 4);
      if (goal < 0) continue;
      // a volte prima si acquatta guardando dove scatterà (agguato a un insetto immaginario)
      if (actions.acquattata && Math.random() < 0.35) { const c = nav.center(goal); here.yaw = Math.atan2(c.x - here.x, c.z - here.z); addRest('acquattata', between(1.2, 2.5), { meowless: true }); }
      if (!goTo(goal, true, true)) continue;
      done++;
      if (Math.random() < 0.6) addRest('zampata', 26 / 24, { meowless: true });
      addRest('fermo', between(0.4, 1.2), { meowless: true });
    }
    if (!done) return false;
    addRest('seduto', between(4, 10));
    return true;
  }
  // va da una persona (fino a 60 cm da lei), si strofina, annusa, miagola
  function visit(p, run = false) {
    if (!nav) return false;
    const d = Math.hypot(p.x - here.x, p.z - here.z) || 1;
    const goal = nav.nearestStand(p.x + ((here.x - p.x) / d) * 0.6, p.z + ((here.z - p.z) / d) * 0.6, null, 6);
    if (!goTo(goal, run)) return false;
    const yaw = Math.atan2(p.x - here.x, p.z - here.z);
    here.yaw = yaw;
    addRest('strofina', between(3, 5), { yaw: yaw + Math.PI / 2, meow: tail(now()) + 0.5, sniff: true, mood: 1 });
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
    if (e && e.kind === 'jump') {
      // il piano nuovo parte dall'arrivo del salto (prima partiva dal traguardo del piano vecchio, anche a 20 m: G2)
      queue = queue.slice(0, queue.indexOf(e) + 1);
      here.x = e.to.x; here.z = e.to.z; here.y = e.to.y; here.yaw = e.yaw; here.clip = e.clip;
      return;
    }
    if (e) {
      const p = place(e, T);
      here.x = p.x; here.z = p.z; here.y = p.y; here.yaw = p.yaw ?? e.yaw;
      here.clip = e.clip;
    }
    queue = [];
  }
  // ---- accanto o in braccio a chi è seduto (scelta del proprietario)
  let lap = null; // { id, sx, sz, floor } quando è in braccio a qualcuno
  function sitWith(p) {
    const s = p.seat, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
    // accanto: il posto vicino sul divano o sulla poltrona, se c'è (alla stessa altezza del cuscino)
    if (Math.random() < 0.45) {
      for (const side of [1, -1]) {
        const i = nav.nearestStand(s.x + rx * side * 0.55, s.z + rz * side * 0.55, s.y + 0.45, 3);
        if (i < 0) continue;
        const c = nav.center(i);
        if (Math.abs(c.y - (s.y + 0.45)) > 0.2 || Math.hypot(c.x - s.x, c.z - s.z) < 0.35) continue;
        if (!goTo(i)) continue;
        here.yaw = s.yaw + Math.PI;
        addRest('sdraiato', 3);
        if (actions.pasta) addRest('pasta', between(4, 7), { purr: true });
        sleep(between(60, 200), false);
        return true;
      }
    }
    // in braccio: si avvicina davanti alla persona e salta sulle gambe, si accoccola e dorme
    const floor = nav.nearestStand(s.x + fx * 0.85, s.z + fz * 0.85, s.y, 5);
    if (floor < 0 || !goTo(floor)) return false;
    const t0 = tail(now()), to = { x: s.x + fx * 0.34, z: s.z + fz * 0.34, y: s.y + 0.55 };
    add(jump(t0, { x: here.x, z: here.z, y: here.y }, to, s.yaw + Math.PI / 2));
    lap = { id: p.id, sx: s.x, sz: s.z, floor: nav.center(floor) };
    addRest('sdraiato', 3, { meowless: true });
    if (actions.pasta) addRest('pasta', between(5, 8), { purr: true, meowless: true });
    addRest('dorme', between(90, 300));
    return true;
  }
  function leaveLap(T) {
    if (!lap) return;
    cut(T);
    const t0 = tail(T), f = lap.floor;
    if (POSTURE[here.clip] !== 'stand') addRest('fermo', TRANS_LEN + 0.3, { meowless: true });
    const t1 = tail(T);
    add(jump(t1, { x: here.x, z: here.z, y: here.y }, f, Math.atan2(f.x - here.x, f.z - here.z)));
    lap = null;
    return t0;
  }
  // ---- chiamarla: arriva (spesso), o ti guarda e ti ignora (è una gatta)
  let attention = null;
  function call(whoId, who) {
    const T = now();
    if (!guide || !nav || !who) return;
    const asleep = here.clip.startsWith('dorme') || deep;
    const yes = Math.random() < (T < grumpyUntil ? 0.1 : asleep ? 0.35 : mode === 'follow' && followId !== whoId ? 0.25 : 0.7);
    if (yes) {
      if (lap) leaveLap(T); else cut(T);
      mode = 'free'; deep = false; meowN++;
      visit({ x: who.x, z: who.z }, Math.hypot(who.x - here.x, who.z - here.z) > 3);
    } else attention = { x: who.x, z: who.z, until: T + 2.5 };
  }
  // ---- carattere: si stufa delle carezze (da 4 a 6 di fila in un minuto, a caso), coda e orecchie
  let petTimes = [], annoyAt = 4 + Math.floor(Math.random() * 3), grumpyUntil = 0, moodN = 0, purrUntil = 0;
  function brain(T, people) {
    queue = queue.filter((q) => q.t1 > T - 5);
    // in braccio: se la persona si alza (o se ne va) salta giù; finito il pisolino scende
    if (lap) {
      const p = people.find((q) => q.id === lap.id);
      if (!p || !p.seat || Math.hypot(p.seat.x - lap.sx, p.seat.z - lap.sz) > 0.3) leaveLap(T);
      else if (tail(T) <= T + 0.1) leaveLap(T);
    }
    // chi si collega: va sempre a trovarlo per farsi accarezzare, anche se dorme (scelta del proprietario); se sta
    // seguendo qualcuno ci va appena ha finito
    // chi è uscito da più di 2 minuti, al ritorno viene salutato di nuovo (prima mai più, finché guidava lo stesso
    // telefono); se non c'è strada fino a lui non la si sveglia per niente: si riprova tra 30 s, al massimo 3 volte (G14)
    for (const p of people) {
      if (!known.has(p.id) || T - (seenAt.get(p.id) ?? T) > 120) { known.add(p.id); greet.push(p.id); greetTries.delete(p.id); }
      seenAt.set(p.id, T);
    }
    // saluto in corso: chi saluta si è spostato e lei lo vede → va subito dove è adesso (al massimo per 40 secondi)
    if (greeting) {
      const p = people.find((q) => q.id === greeting.id);
      if (!p || p.seat || mode !== 'free' || lap || T > greeting.until || tail(T) <= T + 0.1) greeting = null;
      else if (T > greeting.next) {
        greeting.next = T + 0.5;
        if (Math.hypot(p.x - greeting.x, p.z - greeting.z) > 0.8 && sees(p)) {
          const before = queue, was = { ...here };
          cut(T);
          if (visit(p, Math.hypot(p.x - here.x, p.z - here.z) > 3)) { greeting.x = p.x; greeting.z = p.z; }
          else { queue = before; Object.assign(here, was); }
        }
      }
    }
    if (mode === 'free' && T > reacting && greet.length && T > greetRetry && !lap) {
      const id = greet.shift(), p = people.find((q) => q.id === id);
      if (p) {
        const before = queue, was = { ...here }, wasDeep = deep;
        cut(T); deep = false;
        if (!visit(p)) {
          queue = before; Object.assign(here, was); deep = wasDeep;
          const n = (greetTries.get(id) || 0) + 1;
          greetTries.set(id, n);
          if (n < 3) { greet.push(id); greetRetry = T + 30; }
        } else greeting = { id, x: p.x, z: p.z, next: T + 0.5, until: T + 40 };
      }
    }
    if (mode === 'follow') {
      const target = people.find((p) => p.id === followId);
      if (!target || T > followUntil) { mode = 'free'; followId = null; }
      // chi seguiva si è seduto: gli va accanto o in braccio
      else if (target.seat && T > reacting && !lap) { cut(T); mode = 'free'; followId = null; if (!sitWith(target)) addRest('seduto', 5); }
      else if (T > followCheck && T > reacting) {
        followCheck = T + 1.5;
        const last = queue[queue.length - 1];
        const far = Math.hypot(target.x - (last ? last.kind === 'rest' ? last.x : last.to.x : here.x), target.z - (last ? last.kind === 'rest' ? last.z : last.to.z : here.z));
        if (!queue.length || tail(T) < T + 0.5 || far > 1.5) { if (far > 1.5) cut(T); planFollow(target, T); }
      }
    }
    // agguato ai piedi di chi passa vicino (sveglia, libera, ogni tanto)
    if (mode === 'free' && !lap && actions.acquattata && T > nextPounce && T > reacting) {
      const cur = queue.find((q) => T < q.t1);
      if (cur && cur.kind === 'rest' && POSTURE[cur.clip] !== 'lie' && !SIDE.includes(POSTURE[cur.clip])) {
        const p = people.find((q) => !q.seat && Math.hypot(q.x - here.x, q.z - here.z) < 2.5 && Math.hypot(q.x - here.x, q.z - here.z) > 1);
        if (p) { nextPounce = T + between(40, 120); if (Math.random() < 0.35) { cut(T); pounce(p); } }
      }
    }
    leaveGame(T);
    if (mode === 'free' && tail(T) <= T + 0.1) planFree(people);
  }
  // agguato: si acquatta guardando il bersaglio (sedere che dondola), poi scatta di corsa e dà una zampata
  let nextPounce = 0;
  function pounce(p) {
    here.yaw = Math.atan2(p.x - here.x, p.z - here.z);
    addRest('acquattata', between(1.5, 3), { meowless: true });
    const d = Math.hypot(p.x - here.x, p.z - here.z);
    const goal = nav.nearestStand(here.x + ((p.x - here.x) / d) * (d - 0.4), here.z + ((p.z - here.z) / d) * (d - 0.4), here.y, 3);
    if (goal >= 0 && goTo(goal, true, true)) addRest('zampata', 26 / 24, { meowless: true });
    addRest('seduto', between(3, 6));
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
      const k = e.k || 1;
      if (c <= JUMP.up * k) return { x: a.x, z: a.z, y: a.y, yaw: e.yawFrom };
      if (c >= JUMP.down * k) return { x: b.x, z: b.z, y: b.y, yaw: e.yaw };
      const s = (c - JUMP.up * k) / ((JUMP.down - JUMP.up) * k), up = b.y > a.y;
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
  const pq = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  let lookPitch = 0, headBase = null, skipped = 0, turning = false;
  // altezza della faccia di una persona: seduta, sopra il posto; in piedi, sul pavimento sotto di lei (prima era 1,2 m
  // sopra la gatta: da sopra un mobile guardava in alto, sopra la testa della persona, G17)
  const faceY = (q) => {
    if (q.seat) return q.seat.y + 0.95;
    const h = nav.heightAt(q.x, q.z);
    return (h != null && h < 0.2 ? h : 0) + 1.3;
  };
  // opts: { people: [{id, x, z, seat}], me: {x, z} (per i suoni), guide: true se questo telefono decide, remote: stato
  // «bbg» della guida quando decide un altro, sights: [{x, y, z, what}] cose che si muovono (schermo, flipper, balilla) }
  let sights = [], lastPeople = [], yawnN = 0, lastYawn = 0, mood = 0, moodUntil = 0, shownMood = 0;
  // last: l'ultimo stato «bbg» tenuto dal server (della guida di prima): chi diventa guida riparte da lì
  function update(dt, { people = [], me = null, guide: isGuide = false, remote = null, sights: seen = [], busy: inUse = [], last = null } = {}) {
    const T = now();
    sights = seen;
    busy = testBusy.length ? inUse.concat(testBusy) : inUse;
    lastPeople = people;
    if (!nav) return;
    if (isGuide && !guide) {
      queue = [];
      // il server ha l'ultimo stato della guida di prima: si riparte esattamente da lì (analisi Fable, G3)
      if (last && CLIP_OK.test(last.c) && [last.x, last.z, last.y, last.r].every(Number.isFinite)) {
        Object.assign(shown, { x: last.x, z: last.z, y: last.y, yaw: last.r, clip: actions[last.c] ? last.c : 'seduto' });
        seenRemote = true;
        lastMeow = last.m | 0; lastSniff = last.a | 0; lastYawn = last.b | 0;
      }
      // i contatori (miagolii, annusate, sbadigli) continuano da quelli della guida di prima: ripartendo da zero chi
      // guarda sentiva un miagolio e vedeva uno sbadiglio che non c'erano (G16)
      meowN = lastMeow; sniffN = lastSniff; yawnN = lastYawn;
      if (!seenRemote) {
        // nessuno la stava guidando: compare in un posto a caso (scelta del proprietario). Il cinema un po' più spesso
        // (25%), poi su un mobile di qualsiasi sala (flipper, tavoli, divani, sedie…, 40%) o a terra (35%); dorme,
        // è sdraiata o seduta. Poi va subito a trovare chi c'è (anche te).
        const roll = Math.random();
        let spot = null;
        if (roll < 0.25) spot = perches.filter((q) => q.room === 'cinema' && !taken(q.x, q.z, q.y));
        else if (roll < 0.65) spot = perches.filter((q) => q.y < 1.15 && q.room !== 'cinema' && !inBusy(q.x, q.z, q.y) && !taken(q.x, q.z, q.y));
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
      if (e.yawn && !e.yawned && T > e.t0 + 0.3) { e.yawned = true; yawnN++; }
      if (e.mood) { mood = e.mood; moodUntil = Math.max(moodUntil, e.t1); }
      if (T > moodUntil) mood = 0;
      // fusa: quando una carezza le piace (pancia in su, fusa, si strofina, in braccio) e quando fa la pasta; non
      // quando annusa, se ne va o si stufa (G15)
      if ((e.purr || T < purrUntil) && !purrOn) startPurr(me, p);
      if (!e.purr && T >= purrUntil && purrOn) stopPurr();
      if (e.kind === 'walk') speedK = Math.max(0.15, (p.v || 0) / e.clipSpeed);
      else if (e.kind === 'jump') speedK = 1 / (e.k || 1);
      // nel salto «v» porta a chi guarda la velocità dell'azione (il salto dura secondo la lunghezza)
      shown.x = p.x; shown.z = p.z; shown.y = p.y; shown.v = e.kind === 'jump' ? speedK : p.v || 0;
    } else {
      if (!remote) { root.visible = false; return; }
      // chi guarda: va verso l'ultimo stato della guida (arriva 5 volte al secondo)
      const k = Math.min(1, dt * 8);
      if (Math.hypot(remote.x - shown.x, remote.z - shown.z) > 3) { shown.x = remote.x; shown.z = remote.z; shown.y = remote.y; }
      shown.x += (remote.x - shown.x) * k; shown.z += (remote.z - shown.z) * k; shown.y += (remote.y - shown.y) * k;
      p = { x: shown.x, z: shown.z, y: shown.y, yaw: remote.r, v: remote.v };
      clip = CLIP_OK.test(remote.c) && actions[remote.c] ? remote.c : 'seduto';
      if (clip === 'cammina' || clip === 'corre') speedK = Math.max(0.15, (remote.v || 0) / (clip === 'corre' ? RUN_CLIP : WALK_CLIP));
      else if (clip === 'salto') speedK = Math.max(0.6, Math.min(1.4, remote.v || 1));
      if (remote.m !== lastMeow) { if (lastMeow) { over.miagola?.reset().play(); meowSound(me, p); } lastMeow = remote.m; }
      if (remote.a !== lastSniff) { if (lastSniff) over.annusa?.reset().play(); lastSniff = remote.a; }
      if ((remote.b || 0) !== lastYawn) { if (lastYawn) over.sbadiglia?.reset().play(); lastYawn = remote.b || 0; }
      mood = remote.u || 0;
      if (remote.p && !purrOn) startPurr(me, p);
      if (!remote.p && purrOn) stopPurr();
    }
    root.visible = true;
    root.position.set(p.x, p.y, p.z);
    let d = (p.yaw ?? shown.yaw) - shown.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const moving = clip === 'cammina' || clip === 'corre' || clip === 'salto';
    // in piedi e ferma, se si deve girare di più di 20°, fa i passi sul posto (azione «gira», scelta del
    // proprietario, G18) e gira a velocità di passo; prima ruotava senza muovere le zampe, come su un piatto
    if (clip === 'fermo' && actions.gira && Math.abs(d) > 0.35) turning = true;
    else if (clip !== 'fermo' || Math.abs(d) < 0.06) turning = false;
    const turnStep = turning ? Math.sign(d) * Math.min(Math.abs(d), dt * 2.4) : d * Math.min(1, dt * (moving ? 10 : 3));
    shown.yaw = Math.atan2(Math.sin(shown.yaw + turnStep), Math.cos(shown.yaw + turnStep));
    // in curva il corpo si inclina un po' verso l'interno
    const wantLean = moving && clip !== 'salto' && dt > 0 ? Math.max(-0.14, Math.min(0.14, -(turnStep / dt) * (p.v || 0) * 0.12)) : 0;
    lean += (wantLean - lean) * Math.min(1, dt * 5);
    root.rotation.set(0, shown.yaw, lean, 'YXZ');
    root.position.y += Math.abs(Math.sin(lean)) * 0.07;
    shown.clip = clip;
    want(turning ? 'gira' : clip, clip === 'salto' ? 0.15 : moving || turning || currentClip === 'gira' ? 0.3 : currentClip === 'cammina' || currentClip === 'corre' ? 0.5 : 0.7, T);
    if (current) current.timeScale = currentClip === 'cammina' || currentClip === 'corre' || currentClip === 'salto' ? speedK : 1;
    if (guide) {
      if (meowN !== lastMeow) { if (lastMeow || meowN) { over.miagola?.reset().play(); meowSound(me, p); } lastMeow = meowN; }
      if (sniffN !== lastSniff) { over.annusa?.reset().play(); lastSniff = sniffN; }
      if (yawnN !== lastYawn) { over.sbadiglia?.reset().play(); lastYawn = yawnN; }
    }
    // coda e orecchie: contenta (1) o infastidita (2), sommate sopra l'azione
    if (mood !== shownMood) {
      const off = shownMood === 1 ? over.coda_felice : shownMood === 2 ? over.infastidita : null;
      const on = mood === 1 ? over.coda_felice : mood === 2 ? over.infastidita : null;
      off?.fadeOut(0.4);
      if (on) { on.reset(); on.setEffectiveWeight(1); on.fadeIn(0.4); on.play(); }
      shownMood = mood;
    }
    // la testa riparte ogni volta dalla posa dell'animazione (mai dalla rotazione dello sguardo del fotogramma prima:
    // sommandosi, la faceva girare su se stessa)
    if (head && headBase) head.quaternion.copy(headBase);
    // lontana e in un'altra sala non la si vede: le ossa non si muovono (G20); il tempo si recupera quando torna vicina
    const far = me && Math.hypot(me.x - p.x, me.z - p.z) > 10 && roomOf(me.x, me.z) !== roomOf(p.x, p.z);
    if (mixer && far) skipped = Math.min(5, skipped + dt);
    else if (mixer) { mixer.update(dt + skipped); skipped = 0; }
    if (head) (headBase ||= new THREE.Quaternion()).copy(head.quaternion);
    // la testa guarda: chi l'ha chiamata (se la ignora), chi le sta vicino (entro 2,2 m), o una cosa che si muove
    // (entro 8 m, davanti a lei); su e giù anche, per lo schermo del cinema
    const awake = CALM.has(clip) && clip !== 'dorme' && clip !== 'pancia_su' && !clip.startsWith('dorme_');
    let wantLook = 0, wantPitch = 0;
    if (head && (awake || (attention && T < attention.until))) {
      let best = attention && T < attention.until ? { ...attention, y: 0.4 } : null;
      if (!best) { let bd = 2.2; for (const q of people) { const dd = Math.hypot(q.x - p.x, q.z - p.z); if (dd < bd && dd > 0.15) { bd = dd; best = { x: q.x, z: q.z, y: faceY(q) }; } } }
      if (!best) {
        let bd = 8;
        for (const s of sights) {
          const dd = Math.hypot(s.x - p.x, s.z - p.z);
          let a = Math.atan2(s.x - p.x, s.z - p.z) - shown.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
          if (dd < bd && Math.abs(a) < 1.6) { bd = dd; best = s; }
        }
      }
      if (best) {
        wantLook = Math.atan2(best.x - p.x, best.z - p.z) - shown.yaw;
        wantLook = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(wantLook), Math.cos(wantLook))));
        wantPitch = Math.max(-0.35, Math.min(0.55, Math.atan2(best.y - (p.y + 0.4), Math.max(0.3, Math.hypot(best.x - p.x, best.z - p.z)))));
      }
    }
    look += (wantLook - look) * Math.min(1, dt * 4);
    lookPitch += (wantPitch - lookPitch) * Math.min(1, dt * 3);
    if (head && (Math.abs(look) > 0.002 || Math.abs(lookPitch) > 0.002)) {
      root.updateMatrixWorld(true);
      head.parent.getWorldQuaternion(pq);
      // muso in su (lookPitch > 0) attorno all'asse di lato del corpo, poi girato verso il bersaglio
      side.set(Math.cos(shown.yaw), 0, -Math.sin(shown.yaw));
      qb.setFromAxisAngle(side, -lookPitch);
      qa.setFromAxisAngle(UP, look).multiply(qb);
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
    // infastidita (si è stufata delle carezze): per un minuto non si lascia accarezzare
    const grumpy = guide ? T < grumpyUntil : mood === 2;
    spot.pad = CALM.has(clip) && !(guide && T < reacting) && !grumpy ? (onFurniture ? 1.3 : 0.7) : -1;
    if (purr && me) purr.gain.gain.value = purrLevel(me, p);
  }

  // stato da mandare agli altri (solo la guida), piccolo: posizione, direzione, azione, velocità, contatori
  function netState() {
    // direzione sempre tra −π e π: il server la taglia a ±20 e prima cresceva giro dopo giro (analisi Fable, G1)
    return { x: r2(shown.x), z: r2(shown.z), y: r2(shown.y), r: r2(Math.atan2(Math.sin(shown.yaw), Math.cos(shown.yaw))), c: shown.clip, v: r2(shown.v || 0), m: meowN, a: sniffN, b: yawnN, ...(mood ? { u: mood } : {}), ...(purrOn ? { p: 1 } : {}) };
  }

  // ---- carezze (le decide la guida). Non si può colpire né prendere: si può solo accarezzare.
  const spot = { x: 0, z: 12, hx: 0.22, hz: 0.22, pad: -1, label: 'Birzebugia', where: 'Lobby', cat: true, act: () => {} };
  const state0 = (clip) => (LYING.has(clip) ? 'lying' : SITTING.has(clip) ? 'sitting' : 'standing');
  function pet(whoId, who, me = who) {
    const T = now();
    if (!guide || !who || T < reacting || T < grumpyUntil) return false;
    const e = queue.find((q) => T < q.t1);
    const clip = e?.clip || here.clip;
    if (!CALM.has(clip)) return false;
    // si stufa: da 4 a 6 carezze in un minuto (a caso) e dà una zampata o un morsetto, poi se ne va infastidita
    petTimes = petTimes.filter((t) => t > T - 60);
    petTimes.push(T);
    const toWho = Math.atan2(who.x - here.x, who.z - here.z);
    if (petTimes.length >= annoyAt) {
      petTimes = [];
      annoyAt = 4 + Math.floor(Math.random() * 3);
      grumpyUntil = T + 60;
      reactionKind = 'si stufa';
      if (lap) leaveLap(T); else cut(T);
      here.clip = clip;
      mode = 'free'; followId = null; deep = false;
      here.yaw = toWho;
      if (POSTURE[clip] !== 'stand' && POSTURE[clip] !== 'sit') addRest('fermo', TRANS_LEN + 0.3, { meowless: true, mood: 2 });
      addRest('zampata', 26 / 24, { meowless: true, mood: 2 });
      meowN++;
      const a = Math.atan2(here.x - who.x, here.z - who.z);
      const goal = nav.nearestStand(here.x + Math.sin(a) * 2.5, here.z + Math.cos(a) * 2.5, null, 8);
      if (goTo(goal, true, true)) for (const q of queue) if (!q.mood) q.mood = 2;
      addRest('seduto', between(8, 15), { meowless: true, mood: 2 });
      reacting = T + 1;
      return true;
    }
    // in braccio: resta lì, fa le fusa (e la pasta) e si riaddormenta
    if (lap) {
      const keep = lap;
      cut(T);
      lap = keep;
      here.clip = clip;
      reactionKind = 'fusa in braccio';
      addRest('sdraiato', 4, { meowless: true, mood: 1, purr: true });
      if (actions.pasta) addRest('pasta', between(4, 7), { meowless: true, purr: true });
      addRest('dorme', between(60, 200));
      reacting = purrUntil = T + 4;
      return true;
    }
    const kind = pick(REACTIONS[state0(clip)]);
    reactionKind = kind;
    cut(T);
    here.clip = clip;
    if (kind === 'via') {
      // se ne va un po' più in là: niente da seguire
      mode = 'free';
      const d = 1.4, a = Math.atan2(here.x - who.x, here.z - who.z);
      const goal = nav.nearestStand(here.x + Math.sin(a) * d, here.z + Math.cos(a) * d, null, 6);
      if (goTo(goal)) { addRest(Math.random() < 0.6 ? 'seduto' : 'si_lecca', between(5, 8)); reacting = T + 1; return true; }
    }
    let dur = 5;
    if (kind === 'pancia_su') addRest('pancia_su', (dur = 7), { meowless: true, mood: 1 });
    else if (kind === 'fusa_giu') addRest(clip === 'pancia_su' || SLEEP_SIDE.includes(clip) || clip === 'dorme' ? clip : 'sdraiato', (dur = 6), { meowless: true });
    else if (kind === 'fusa') addRest('fusa', (dur = 6), { meowless: true, mood: 1 });
    else if (kind === 'strofina') { here.yaw = toWho; addRest('strofina', (dur = 5), { yaw: toWho + Math.PI / 2, meowless: true, mood: 1 }); }
    else addRest(clip, (dur = 2.5), { sniff: true, meowless: true, mood: 1 });
    reacting = T + dur;
    if (kind === 'pancia_su' || kind === 'fusa_giu' || kind === 'fusa' || kind === 'strofina') { purrUntil = T + dur; startPurr(me, here); }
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
    root, spot, update, pet, call, netState,
    // la mappa è pronta: questo telefono può guidarla (chi non ce l'ha non fa mai la guida, G12)
    ready: () => !!nav,
    // per le prove
    testLap: () => { const p = lastPeople.find((q) => q.seat); if (!p) return 'nessuno seduto'; mode = 'free'; cut(now()); return sitWith(p) ? (lap ? 'in braccio' : 'accanto') : 'non ci arriva'; },
    // per le prove: un gioco «in uso» finto ({x, z, hx, hz}), o nessuno; testAt mette la gatta lì a riposo
    testBusy: (list = []) => { testBusy = list; },
    testAt: (x, z, clip = 'sdraiato') => { const i = nav.nearestStand(x, z, null, 6); if (i < 0) return 'niente'; mode = 'free'; queue = []; Object.assign(here, nav.center(i)); addRest(clip, 120); return { ...here }; },
    testFree: (clip) => { mode = 'free'; followId = null; reacting = 0; grumpyUntil = 0; cut(now()); if (clip) addRest(clip, 120); },
    debug: () => ({
      azioni: mixer ? mixer._actions.filter((a) => a.isRunning()).map((a) => a.getClip().name + ':' + a.getEffectiveWeight().toFixed(2)) : [],
      inUso: mixer?.stats.actions.inUse,
      caricate: Object.keys(actions).join(',') + ' + ' + Object.keys(over).join(','),
      mostrata: shown.clip,
      attuale: current ? [currentClip, current.enabled, current.paused, current.isScheduled(), +current.time.toFixed(2), current.weight, trans?.target] : null, guide, mode, followId, followUntil, deep, reaction: reactionKind, here: { ...here }, queue: queue.map((q) => q.kind + ' ' + q.clip + ' ' + (q.t1 - q.t0).toFixed(1)), ready: !!nav && !!mixer }),
    dispose: () => { stopPurr(); root.removeFromParent(); }
  };
}
