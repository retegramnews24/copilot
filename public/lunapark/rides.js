// Lunapark: le giostre che si muovono da sole (tappa 1, docs/lunapark.md) e le luci a LED.
// In Blender (x, y, z) diventa in three (x, z, -y). Nomi degli oggetti come nel .blend (blender/lunapark.blend).
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { makeChains } from './catene.js?v=8c7451de63';

const G = 9.81;

// ---------- ruota panoramica: un giro in 5 minuti, le cabine restano dritte ----------
// L'angolo viene dall'orologio (Date.now), così tutti vedono la ruota allo stesso punto. Le cabine dondolano come un
// pendolo smorzato attorno al loro asse lungo: k.lean è lo sbilanciamento di chi c'è dentro, k.kick le spinte di chi si
// muove (li mette ruota.js).
export const WHEEL_TURN = 300;
function wheel(root) {
  const rotor = root.getObjectByName('ruota_rotore');
  const lights = root.getObjectByName('ruota_lucine');
  if (!rotor) return null;
  const hub = rotor.position.clone();
  const cabins = [];
  for (let i = 1; i <= 16; i++) {
    const c = root.getObjectByName('cabina_' + String(i).padStart(2, '0'));
    if (c) cabins.push({ c, rel: c.position.clone().sub(hub), sway: 0, v: 0, lean: 0, kick: 0 });
  }
  const rot0 = rotor.rotation.z;
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 0, 1); // l'asse della ruota (Y di Blender)
  const angle = () => -(((serverNow() / 1000 / WHEEL_TURN) % 1) * Math.PI * 2);
  return {
    hub,
    cabins,
    angle,
    update(t, dt) {
      const a = angle();
      rotor.rotation.z = rot0 + a;
      if (lights) lights.rotation.z = rot0 + a;
      q.setFromAxisAngle(axis, a);
      const w0 = 1.4;
      for (const k of cabins) {
        k.c.position.copy(k.rel).applyQuaternion(q).add(hub);
        // pendolo smorzato: torna verso lo sbilanciamento di chi c'è dentro, più la brezza e le spinte
        const breeze = Math.sin(t * 0.7 + k.rel.x) * 0.004;
        k.v += (-w0 * w0 * (k.sway - k.lean - breeze) - 2 * 0.07 * w0 * k.v + k.kick) * dt;
        k.kick = 0;
        k.sway += k.v * dt;
        k.c.rotation.z = k.sway;
      }
    }
  };
}

// ---------- calcinculo: giro di 3 minuti, i seggiolini volano verso fuori (pendolo conico) ----------
function chairs(root) {
  const umbrella = root.getObjectByName('calcinculo_ombrello');
  if (!umbrella) return null;
  const pivot = new THREE.Group();
  pivot.position.copy(umbrella.position);
  umbrella.parent.add(pivot);
  pivot.updateMatrixWorld(true);
  const moving = [umbrella, root.getObjectByName('calcinculo_lucine')].filter(Boolean);
  const seats = [];
  for (let i = 1; i <= 24; i++) {
    const s = root.getObjectByName('calcinculo_seggiolino_' + String(i).padStart(2, '0'));
    if (s) seats.push(s);
  }
  for (const o of [...moving, ...seats]) pivot.attach(o);
  // Ogni seggiolino (anche vuoto) è un pendolo vero, simulato nel riferimento dell'ombrellone che gira: il baricentro
  // a L metri sotto il gancio, con gravità, forza centrifuga −ω×(ω×x), forza di Coriolis −2ω×v, forza di trascinamento
  // −α×x quando la giostra accelera o frena, resistenza dell'aria vera (½·ρ·Cd·A·|v|·v rispetto all'aria ferma, cioè
  // contando anche il giro: il seggiolino resta un po' indietro), e la catena che tiene la distanza dal gancio
  // (vincolo). Slancio e spinta sono colpi sulla velocità (kick).
  // Parametri calcolati in Blender dal modello (guscio di vetroresina da 5 mm, tubi d'acciaio con parete di 2,5 mm;
  // persona di 70 kg col baricentro 22 cm sopra la seduta): vuoto 14,2 kg, baricentro 0,60 m sotto le teste delle
  // aste, inerzia attorno alle aste 5,87 kg·m², k² attorno alla catena 0,063 m² (dondolio ogni 1,67 s); con una persona
  // 84,2 kg, 0,44 m, 19,5 kg·m², k² 0,025 m² (dondolio ogni 1,46 s).
  const BODY = {
    vuoto: { m: 14.2, lc: 0.6, I: 5.87, k2: 0.063, L: 8.405, A: 0.25 },
    pieno: { m: 84.2, lc: 0.44, I: 19.54, k2: 0.025, L: 8.235, A: 0.55 }
  };
  const RHO = 1.2; // aria, kg/m³
  const CD = 1.1; // seggiolino (con o senza persona) visto di fronte
  const HINGE = 0.05; // attrito dei ganci e delle catene
  const DOWN = new THREE.Vector3(0, -1, 0);
  const UP = new THREE.Vector3(0, 1, 0);
  // Il seggiolino è un corpo rigido appeso a due catene (catene.js le disegna, anello per anello, tra il gancio e gli
  // occhielli sulle aste): oltre a volare come pendolo, dondola avanti e indietro attorno all'asse delle due teste
  // delle aste (pendolo composto), spinto dall'accelerazione della catena, e gira un po' su sé stesso tra le due catene
  // (sospensione bifilare: la molla di torsione viene dalla gravità).
  const PIV = new THREE.Vector3(0, -7.81, 0.05); // perno del dondolio: le teste delle aste, in coordinate del seggiolino
  const D1 = 0.04; // distanza tra le catene in cima
  const D2 = 0.58; // distanza tra le catene in fondo
  // fila interna: i ganci stanno 35 cm più in alto e il seggiolino è più in basso nel suo modello (drop), così tutti
  // i seggiolini stanno alla stessa altezza da terra
  const lowHook = Math.min(...seats.map(s => s.position.y));
  const info = seats.map(s => {
    s.matrixAutoUpdate = false;
    const drop = Math.round((s.position.y - lowHook) * 100) / 100; // la matrice la compone la fisica (gancio, catena, giro su sé stesso, dondolio)
    return {
      s,
      drop,
      piv: PIV.clone().setY(PIV.y - drop), // perno del dondolio di questo seggiolino
      hook: s.position.clone(), // il gancio, in coordinate dell'ombrellone
      q0: s.quaternion.clone(),
      u: DOWN.clone(), // direzione della catena, dal gancio alla seduta
      v: new THREE.Vector3(), // velocità della seduta rispetto all'ombrellone
      uPrev: DOWN.clone(),
      wc: 0, // velocità angolare della catena verso avanti
      th: 0, // dondolio attorno alle teste delle aste
      thV: 0,
      psi: 0, // giro su sé stesso tra le catene
      psiV: 0,
      r: Math.hypot(s.position.x, s.position.z),
      angle: Math.atan2(-s.position.z, s.position.x),
      // un colpo in avanti, nel senso di marcia (scelta del proprietario: «lo slancio è in avanti»): «slancio» te lo dai
      // da solo con le gambe, «spinta» te la dà chi sta dietro (più forte, su una catena sola: il seggiolino gira un
      // po'). Andando più veloce del giro, centrifuga e Coriolis ti portano più in fuori e più in alto. In m/s.
      occ: false, // c'è qualcuno sopra (lo mette calcinculo.js): cambia massa, baricentro e inerzia
      body() {
        return this.occ ? BODY.pieno : BODY.vuoto;
      },
      kick(kind) {
        const x = this.hook.clone().addScaledVector(this.u, this.body().L + this.drop);
        const out = new THREE.Vector3(x.x, 0, x.z).normalize();
        const fwd = UP.clone().cross(out);
        this.v.addScaledVector(fwd, kind === 'spinta' ? 4.5 : 2.4);
        this.psiV += kind === 'spinta' ? (Math.random() < 0.5 ? -0.35 : 0.35) : (Math.random() - 0.5) * 0.08;
      }
    };
  });
  const qd = new THREE.Quaternion();
  const vw = new THREE.Vector3();
  const qt = new THREE.Quaternion();
  const fw = new THREE.Vector3();
  const mA = new THREE.Matrix4();
  const mB = new THREE.Matrix4();
  const ONE = new THREE.Vector3(1, 1, 1);
  const X = new THREE.Vector3(1, 0, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const q = new THREE.Quaternion();
  const qi = new THREE.Quaternion();
  const g = new THREE.Vector3();
  const om = new THREE.Vector3();
  const al = new THREE.Vector3();
  const x = new THREE.Vector3();
  const a = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let started = false;
  // Un giro parte all'ora «dep» (ms) che decide calcinculo.js: 15 s dopo che si siede il primo, la più vecchia tra
  // quelle di chi è seduto, così tutti vedono la stessa cosa; senza nessuno la giostra sta ferma (scelta del
  // proprietario). 20 s di partenza, circa 50 s a pieno, 20 s per fermarsi (90 s di corsa). L'angolo è l'integrale
  // della velocità; il tratto a pieno è tarato perché un giro intero faccia 10 giri esatti dell'ombrellone: si ferma
  // sempre nello stesso punto e chi arriva dopo lo vede uguale.
  const W = 0.9; // un po' più veloce (richiesta del proprietario, 29 novembre)
  const FULL = (20 * Math.PI) / W - 20; // ≈ 49,8 s: W·(20 + FULL) = 10 giri
  const RUN = 20 + FULL + 20;
  const C = RUN + 30;
  const s3 = k => k * k * (3 - 2 * k);
  const rampInt = k => 20 * (k * k * k - (k * k * k * k) / 2); // ∫ s3 da 0 a k (in secondi, la rampa dura 20 s)
  let dep = 0;
  // secondi dal via (RUN o più: ferma)
  const cycle = () => {
    const c = dep ? (serverNow() - dep) / 1000 : RUN;
    return c >= 0 && c < RUN ? c : RUN;
  };
  const speed = c => W * s3(c < 20 ? c / 20 : c < 20 + FULL ? 1 : c < RUN ? 1 - (c - 20 - FULL) / 20 : 0);
  const angleAt = () => {
    const c = cycle();
    if (c < 20) return W * rampInt(c / 20);
    if (c < 20 + FULL) return W * (10 + (c - 20));
    if (c < RUN) return W * (10 + FULL + (10 - rampInt(1 - (c - 20 - FULL) / 20)));
    return 0;
  };
  const chainSet = makeChains(pivot, info);
  return {
    center: pivot.position,
    pivot,
    seats: info,
    chains: chainSet,
    cycle,
    runFor: RUN,
    running: () => cycle() < RUN,
    // l'ora del via (ms), o 0 se nessuno è seduto
    setDep(d) {
      dep = d || 0;
    },
    update(t, dt) {
      const c = cycle();
      const w = speed(c);
      const dw = (speed((c + 0.05) % C) - speed((c + C - 0.05) % C)) / 0.1; // accelerazione angolare
      const k = w / W;
      pivot.rotation.y = angleAt();
      // l'ombrellone si inclina a onda quando gira forte
      pivot.rotation.x = Math.sin(t * 0.25) * 0.08 * k;
      pivot.updateMatrixWorld();
      // gravità, velocità e accelerazione angolare viste dall'ombrellone (che gira ed è inclinato)
      pivot.getWorldQuaternion(qi).invert();
      g.set(0, -G, 0).applyQuaternion(qi);
      om.set(0, w, 0).applyQuaternion(qi);
      al.set(0, dw, 0).applyQuaternion(qi);
      // appena caricato a giro iniziato: i seggiolini partono già nel punto d'equilibrio (pendolo conico)
      if (!started) {
        started = true;
        for (const s of info) {
          let phi = 0;
          const Ls = s.body().L + s.drop;
          for (let n = 0; n < 6; n++) phi = Math.atan((w * w * (s.r + Ls * Math.sin(phi))) / G);
          const out = tmp.set(s.hook.x, 0, s.hook.z).normalize();
          s.u.set(out.x * Math.sin(phi), -Math.cos(phi), out.z * Math.sin(phi)).normalize();
        }
      }
      const n = Math.max(1, Math.ceil(dt / 0.01));
      const h = dt / n;
      for (const s of info) {
        const B = s.body();
        const Ls = B.L + s.drop; // fila interna: catena più lunga di 35 cm
        const drag = (0.5 * RHO * CD * B.A) / B.m; // resistenza dell'aria per unità di massa: un vuoto ne sente di più
        for (let i = 0; i < n; i++) {
          x.copy(s.hook).addScaledVector(s.u, Ls); // il baricentro, rispetto all'asse della giostra
          a.copy(g);
          a.sub(tmp.copy(om).cross(x).cross(om).negate()); // centrifuga: −ω×(ω×x) = +(ω×x)×ω
          a.addScaledVector(tmp.copy(om).cross(s.v), -2); // Coriolis
          a.addScaledVector(tmp.copy(al).cross(x), -1); // trascinamento quando accelera o frena
          // aria: rispetto all'aria ferma il seggiolino va a v + ω×x (anche il giro), la resistenza va contro
          vw.copy(om).cross(x).add(s.v);
          a.addScaledVector(vw, -drag * vw.length());
          a.addScaledVector(s.v, -(w > 0 ? HINGE : 0.6)); // ganci; a giostra ferma l'operatore li ferma con la mano
          s.v.addScaledVector(a, h);
          x.addScaledVector(s.v, h);
          // la catena: la seduta resta a L dal gancio, e la velocità lungo la catena si annulla
          s.u.copy(x).sub(s.hook).normalize();
          s.v.addScaledVector(s.u, -s.v.dot(s.u));
        }
        // il seggiolino pende lungo la catena, girato su sé stesso di ψ
        qd.setFromUnitVectors(DOWN, s.u);
        qt.setFromAxisAngle(UP, s.psi);
        q.copy(qd).multiply(qt).multiply(s.q0);
        (s.qb ||= new THREE.Quaternion()).copy(q); // senza dondolio: serve alle catene (catene.js) per la cima
        // gravità apparente lungo la catena (gravità + centrifuga): fa da molla al dondolio e alla torsione
        const geff = G / Math.max(0.25, -s.u.y);
        // dondolio (pendolo composto appeso in fondo alla catena): quando la catena accelera in avanti, il perno delle
        // aste accelera di L·α e il seggiolino resta indietro: I·θ'' = −m·g·lc·sinθ − m·lc·(L·α_catena)·cosθ − attrito
        fw.copy(Z).applyQuaternion(q);
        const wc = tmp.copy(s.u).sub(s.uPrev).dot(fw) / Math.max(dt, 1e-3);
        const ac = THREE.MathUtils.clamp((wc - s.wc) / Math.max(dt, 1e-3), -4, 4);
        s.wc = wc;
        s.uPrev.copy(s.u);
        const kth = (B.m * B.lc) / B.I;
        s.thV += (-kth * geff * Math.sin(s.th) - kth * Ls * ac * Math.cos(s.th) - 1.2 * s.thV) * dt;
        s.th = THREE.MathUtils.clamp(s.th + s.thV * dt, -0.7, 0.7);
        // torsione bifilare: ψ'' = −(g·d1·d2)/(4·L·k²)·ψ − attrito
        s.psiV += (-((geff * D1 * D2) / (4 * Ls * B.k2)) * s.psi - 0.25 * s.psiV) * dt;
        s.psi += s.psiV * dt;
        // matrice: gancio · rotazione · dondolio attorno alle teste delle aste
        s.s.matrix.compose(s.hook, q, ONE);
        mA.makeTranslation(s.piv.x, s.piv.y, s.piv.z);
        mB.makeRotationAxis(X, s.th);
        s.s.matrix.multiply(mA).multiply(mB);
        mA.makeTranslation(-s.piv.x, -s.piv.y, -s.piv.z);
        s.s.matrix.multiply(mA);
        s.s.matrixWorldNeedsUpdate = true;
      }
    }
  };
}

// (montagne russe: il treno lo muove montagne.js, con la fisica di montagne-fisica.js; senza nessuno sta in stazione)

// ---------- paperelle che girano nella vasca, bersagli che scorrono ----------
function stalls(root) {
  const ducks = [];
  for (let i = 1; i <= 16; i++) {
    const d = root.getObjectByName('gioco_paperella_' + String(i).padStart(2, '0'));
    if (d) ducks.push(d);
  }
  const c = new THREE.Vector3();
  ducks.forEach(d => c.add(d.position));
  if (ducks.length) c.divideScalar(ducks.length);
  // la vasca è ovale (segnalato dal proprietario: girando in cerchio uscivano dall'acqua davanti e dietro): ogni
  // paperella gira sull'ovale dove sta nel modello (semiassi delle paperelle: 1,3 × 0,48 m), girata lungo il giro
  const RX = 1.3;
  const RZ = 0.48;
  const head = a => Math.atan2(-RX * Math.sin(a), RZ * Math.cos(a)); // direzione del giro nel punto a
  const duck = ducks.map(d => {
    const a = Math.atan2((d.position.z - c.z) / RZ, (d.position.x - c.x) / RX);
    return { d, a, s: Math.hypot((d.position.x - c.x) / RX, (d.position.z - c.z) / RZ), y: d.position.y, ry: d.rotation.y, h0: head(a) };
  });
  const targets = root.getObjectByName('gioco_tiro_bersagli');
  const tx = targets?.position.x || 0;
  return {
    update(t) {
      for (const k of duck) {
        if (k.d.userData.preso) continue; // pescata: la muove la pesca (pesca.js)
        const a = k.a + t * 0.25;
        k.d.position.set(c.x + Math.cos(a) * RX * k.s, k.y + Math.sin(t * 3 + k.a * 5) * 0.01, c.z + Math.sin(a) * RZ * k.s);
        k.d.rotation.y = k.ry + (head(a) - k.h0);
      }
      if (targets) targets.position.x = tx + Math.sin(t * 0.8) * 0.4;
    }
  };
}

// ---------- LED: ogni LED ha il suo numero (u) e gruppo (v) in una mappa UV; colori per vertice ----------
// Giochi di luce sulle giostre (richiesta del proprietario): ogni giostra passa da un programma all'altro ogni 16 s,
// sfumando in 1,5 s; l'orologio è quello comune (Date.now), così tutti vedono lo stesso spettacolo. Ogni giostra parte
// da un programma diverso.
const hash = u => {
  const x = Math.sin(u * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const SHOW = [
  // arcobaleno che scorre
  (u, v, t, c) => c.setHSL((u * 3 + v * 0.2 - t * 0.08) % 1, 1, 0.6),
  // comete: tre teste luminose con la coda, il colore cambia piano
  (u, v, t, c) => {
    const d = (((u * 3 - t * 0.35) % 1) + 1) % 1;
    c.setHSL((t * 0.03 + v * 0.1) % 1, 1, 0.12 + 0.6 * Math.pow(1 - d, 6));
  },
  // lampeggio a tempo: due colori che si scambiano due volte al secondo, a gruppi alterni
  (u, v, t, c) => {
    const on = (Math.floor(t * 2) + Math.floor(u * 40)) % 2;
    c.setHSL(on ? 0.92 : 0.13, 1, on ? 0.6 : 0.55);
  },
  // scintillio: bianco e oro che si accendono a caso
  (u, v, t, c) => {
    const h = hash(Math.floor(u * 997) + Math.floor(t * 6) * 0.37);
    c.setHSL(0.11, h > 0.8 ? 0.3 : 1, h > 0.8 ? 0.85 : 0.22);
  },
  // onda di luce che attraversa la giostra
  (u, v, t, c) => c.setHSL((0.55 + v * 0.3) % 1, 1, 0.18 + 0.45 * Math.max(0, Math.sin(u * 12 - t * 3))),
  // gruppi che si scambiano i colori
  (u, v, t, c) => {
    const g = (Math.floor(u * 8) + Math.floor(t * 0.8)) % 4;
    c.setHSL([0.0, 0.33, 0.6, 0.83][g], 1, 0.58);
  }
];
const c2 = new THREE.Color();
const show = offset => (u, v, t, c) => {
  const T = serverNow() / 1000;
  const k = Math.floor(T / 16) + offset;
  const f = (T % 16) / 1.5; // sfumatura all'inizio di ogni programma
  SHOW[k % SHOW.length](u, v, T, c);
  if (f < 1) {
    SHOW[(k + SHOW.length - 1) % SHOW.length](u, v, T, c2);
    c.lerp(c2, 1 - f);
  }
};
// le giostre col gioco di luce hanno anche un alone colorato per ogni LED (si vede da lontano)
const SHOWS = new Set(['ruota_lucine', 'montagne_lucine', 'calcinculo_lucine', 'autoscontri_lucine']);
let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  haloTex = new THREE.CanvasTexture(cv);
  return haloTex;
}
const LED_KINDS = {
  ruota_lucine: show(0),
  montagne_lucine: show(2),
  calcinculo_lucine: show(4),
  autoscontri_lucine: show(1),
  ingresso_lucine: (u, v, t, c) => c.setHSL((u * 2 - t * 0.1 + v) % 1, 0.9, 0.6),
  ingresso_scritta: (u, v, t, c) => c.setHSL((u * 0.8 + t * 0.12) % 1, 1, 0.58),
  viali_festoni: (u, v, t, c) => c.set(['#ff4f6e', '#ffd84f', '#4fd8ff', '#7dff7a', '#ff9a3c'][Math.floor(u * 997) % 5]).multiplyScalar((u * 200 + t * 2) % 3 < 2 ? 1.4 : 0.4)
};
function leds(root) {
  const list = [];
  root.traverse(o => {
    if (!o.isMesh || o.material?.name !== 'lucina') return;
    const g = o.geometry;
    const uv = /gettoniera/.test(o.parent?.name || o.name) ? g.attributes.uv1 || g.attributes.uv : g.attributes.uv;
    if (!uv) return;
    const colors = new Float32Array(uv.count * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    o.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    o.material.name = 'lucina'; // luci.js trova le lampade da questo nome
    let name = o.name;
    for (let p = o; p; p = p.parent) if (LED_KINDS[p.name]) name = p.name;
    const item = { uv, colors, attr: g.attributes.color, kind: LED_KINDS[name] || ((u, v, t, c) => c.setHSL((u - t * 0.1) % 1, 0.9, 0.6)) };
    if (SHOWS.has(name)) {
      // un alone per LED (i vertici con lo stesso u e v sono lo stesso LED), figlio della mesh: gira con la giostra
      const pos = g.attributes.position;
      const leds = new Map();
      for (let i = 0; i < uv.count; i++) {
        const key = uv.getX(i).toFixed(5) + ',' + uv.getY(i).toFixed(5);
        const L = leds.get(key) || { x: 0, y: 0, z: 0, n: 0, first: i };
        L.x += pos.getX(i);
        L.y += pos.getY(i);
        L.z += pos.getZ(i);
        L.n++;
        leds.set(key, L);
      }
      const arr = [...leds.values()];
      const hp = new Float32Array(arr.length * 3);
      arr.forEach((L, k) => hp.set([L.x / L.n, L.y / L.n, L.z / L.n], k * 3));
      const hg = new THREE.BufferGeometry();
      hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
      const hc = new THREE.BufferAttribute(new Float32Array(arr.length * 3), 3);
      hg.setAttribute('color', hc);
      const pts = new THREE.Points(hg, new THREE.PointsMaterial({ size: name === 'ruota_lucine' ? 1.1 : 0.7, map: haloTexture(), vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.frustumCulled = false;
      o.add(pts);
      item.halo = { attr: hc, src: arr.map(L => L.first) };
    }
    list.push(item);
  });
  const c = new THREE.Color();
  let skip = 0;
  return {
    update(t, reduced) {
      if (++skip % 2) return; // basta ogni due fotogrammi
      for (const L of list) {
        const { uv, colors, attr, kind } = L;
        let lastU = -1;
        let lastV = -1;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          const v = 1 - uv.getY(i);
          if (u !== lastU || v !== lastV) {
            if (reduced) c.set('#ffe3a8');
            else kind(((u % 1) + 1) % 1, v, t, c);
            lastU = u;
            lastV = v;
          }
          colors[i * 3] = c.r;
          colors[i * 3 + 1] = c.g;
          colors[i * 3 + 2] = c.b;
        }
        attr.needsUpdate = true;
        if (L.halo) {
          const h = L.halo.attr.array;
          L.halo.src.forEach((i, k) => {
            h[k * 3] = colors[i * 3];
            h[k * 3 + 1] = colors[i * 3 + 1];
            h[k * 3 + 2] = colors[i * 3 + 2];
          });
          L.halo.attr.needsUpdate = true;
        }
      }
    }
  };
}

// ---------- brezza marina: erba, cespugli, chiome e bandiere si muovono (mappa UV `vento`) ----------
const breeze = { value: 0 };
function wind(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const name = o.name + ' ' + (o.parent?.name || '');
    const flag = /bandiere_teli/.test(name);
    const plant = /prato_ciuffi|viali_cespugli|viali_alberi/.test(name);
    if (!flag && !plant) return;
    const g = o.geometry;
    const w = flag ? g.attributes.uv : g.attributes.uv1;
    if (!w) return;
    g.setAttribute('vento', w);
    const amp = flag ? 0.35 : /alberi/.test(name) ? 0.12 : 0.06;
    const m = o.material.clone();
    m.onBeforeCompile = sh => {
      sh.uniforms.brezza = breeze;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 vento;\nuniform float brezza;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wv = ${flag ? 'vento.x' : '1.0 - vento.y'};
          float gust = 0.6 + 0.4 * sin(brezza * 0.37 + position.x * 0.05);
          transformed.z += wv * ${amp.toFixed(3)} * gust * (1.0 + sin(brezza * 2.1 + position.x * 0.7 + position.z * 0.5));
          transformed.x += wv * ${(amp * 0.5).toFixed(3)} * sin(brezza * 2.9 + position.z * 0.9);`
        );
    };
    o.material = m;
  });
}

export function makeRides(root, path) {
  const theWheel = wheel(root);
  const theChairs = chairs(root);
  const parts = [theWheel, theChairs, stalls(root)].filter(Boolean);
  const led = leds(root);
  wind(root);
  // schiuma del mare che va e viene
  const foam = root.getObjectByName('mare_schiuma');
  const foamZ = foam?.position.z || 0;
  return {
    wheel: theWheel,
    chairs: theChairs,
    update(t, dt, reduced, camera) {
      breeze.value = reduced ? 0 : t;
      // ruota e calcinculo girano sempre (ci si sale anche con meno movimento), le altre cose no se meno movimento
      theWheel?.update(t, dt);
      theChairs?.update(t, dt);
      if (camera) theChairs?.chains.update(camera);
      if (!reduced) for (const p of parts) if (p !== theWheel && p !== theChairs) p.update(t, dt);
      led.update(t, reduced);
      if (foam && !reduced) foam.position.z = foamZ + Math.sin(t * 0.5) * 0.8;
    }
  };
}
