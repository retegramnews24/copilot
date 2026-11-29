// Lunapark: le giostre che si muovono da sole (tappa 1, docs/lunapark.md) e le luci a LED.
// In Blender (x, y, z) diventa in three (x, z, -y). Nomi degli oggetti come nel .blend (blender/lunapark.blend).
import * as THREE from 'three';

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
  const angle = () => -(((Date.now() / 1000 / WHEEL_TURN) % 1) * Math.PI * 2);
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
  const L = 8.6; // catene
  const info = seats.map(s => {
    const radial = new THREE.Vector3(s.position.x, 0, s.position.z);
    const r = radial.length();
    radial.normalize();
    const axis = new THREE.Vector3(0, -1, 0).cross(radial).normalize();
    return { s, r, axis, q0: s.quaternion.clone(), phi: 0 };
  });
  const q = new THREE.Quaternion();
  let theta = 0;
  return {
    update(t, dt) {
      // 180 s: 20 s di partenza, 140 s a pieno, 20 s per fermarsi; poi 30 s fermo per salire e scendere
      const c = t % 210;
      const k = c < 20 ? c / 20 : c < 160 ? 1 : c < 180 ? 1 - (c - 160) / 20 : 0;
      const w = 0.8 * k * k * (3 - 2 * k);
      theta += w * dt;
      pivot.rotation.y = theta;
      // l'ombrellone si inclina a onda quando gira forte
      pivot.rotation.x = Math.sin(t * 0.25) * 0.08 * k;
      for (const s of info) {
        // angolo d'equilibrio: tan φ = ω² (r + L sin φ) / g, raggiunto piano (pendolo smorzato)
        let phi = s.phi;
        for (let n = 0; n < 4; n++) phi = Math.atan((w * w * (s.r + L * Math.sin(phi))) / G);
        s.phi += (phi - s.phi) * Math.min(1, dt * 1.5);
        q.setFromAxisAngle(s.axis, s.phi);
        s.s.quaternion.copy(q).multiply(s.q0);
      }
    }
  };
}

// ---------- montagne russe: il treno gira da solo, velocità dall'energia ----------
function coaster(root, path) {
  const cars = [root.getObjectByName('montagne_vagone_1'), root.getObjectByName('montagne_vagone_2')];
  if (!cars[0] || !path?.punti?.length) return null;
  const P = path.punti.map(p => ({ p: new THREE.Vector3(p[0], p[1], p[2]), u: new THREE.Vector3(p[3], p[4], p[5]) }));
  const n = P.length;
  const S = [0];
  for (let i = 1; i <= n; i++) S.push(S[i - 1] + P[i % n].p.distanceTo(P[i - 1].p));
  const total = S[n];
  const at = s => {
    s = ((s % total) + total) % total;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (S[m] <= s) lo = m;
      else hi = m;
    }
    const f = (s - S[lo]) / (S[lo + 1] - S[lo] || 1);
    const a = P[lo];
    const b = P[(lo + 1) % n];
    return { p: a.p.clone().lerp(b.p, f), u: a.u.clone().lerp(b.u, f).normalize(), t: b.p.clone().sub(a.p).normalize() };
  };
  // dove sta il treno in stazione: il punto più vicino al primo vagone
  let s0 = 0;
  let best = 1e9;
  P.forEach((q, i) => {
    const d = q.p.distanceTo(cars[0].position);
    if (d < best) {
      best = d;
      s0 = S[i];
    }
  });
  // verso di marcia: il vagone guarda verso il suo +z
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(cars[0].quaternion);
  const dir = at(s0).t.dot(fwd) >= 0 ? 1 : -1;
  // la salita: dalla stazione fino al punto più alto
  let sTop = 0;
  let hTop = -1e9;
  for (let d = 0; d < total * 0.5; d += 1) {
    const h = at(s0 + dir * d).p.y;
    if (h > hTop) {
      hTop = h;
      sTop = d;
    }
  }
  const gap = 2.6;
  let d = 0; // metri percorsi dalla stazione
  let v = 0;
  let wait = 8;
  const m = new THREE.Matrix4();
  const X = new THREE.Vector3();
  const Y = new THREE.Vector3();
  function place(car, dist) {
    const a = at(s0 + dir * dist);
    const T = a.t.multiplyScalar(dir);
    X.crossVectors(a.u, T).normalize();
    Y.crossVectors(T, X).normalize();
    m.makeBasis(X, Y, T);
    car.quaternion.setFromRotationMatrix(m);
    car.position.copy(a.p);
  }
  return {
    update(t, dt) {
      if (wait > 0) {
        wait -= dt;
        v = 0;
      } else if (d < 12) v = Math.min(2, v + dt);
      else if (d < sTop) v = 3; // catena
      else {
        const h = at(s0 + dir * d).p.y;
        const e = 9 + 2 * G * (hTop - h) - 2 * 0.012 * G * (d - sTop);
        v = Math.sqrt(Math.max(4, e));
        const left = total - d;
        if (left < 40) v = Math.min(v, Math.max(0.6, Math.sqrt(2 * 2.5 * left))); // freni
      }
      d += v * dt;
      if (d >= total) {
        d = 0;
        wait = 15;
      }
      place(cars[0], d);
      if (cars[1]) place(cars[1], d - gap);
    }
  };
}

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
  const duck = ducks.map(d => ({ d, a: Math.atan2(d.position.z - c.z, d.position.x - c.x), r: Math.hypot(d.position.x - c.x, d.position.z - c.z), y: d.position.y, ry: d.rotation.y }));
  const targets = root.getObjectByName('gioco_tiro_bersagli');
  const tx = targets?.position.x || 0;
  return {
    update(t) {
      for (const k of duck) {
        const a = k.a + t * 0.25;
        k.d.position.set(c.x + Math.cos(a) * k.r, k.y + Math.sin(t * 3 + k.a * 5) * 0.01, c.z + Math.sin(a) * k.r);
        k.d.rotation.y = k.ry - t * 0.25;
      }
      if (targets) targets.position.x = tx + Math.sin(t * 0.8) * 0.4;
    }
  };
}

// ---------- LED: ogni LED ha il suo numero (u) e gruppo (v) in una mappa UV; colori per vertice ----------
const LED_KINDS = {
  ruota_lucine: (u, v, t, c) => c.setHSL((u * 3 + v * 0.2 - t * 0.08) % 1, 1, 0.6),
  montagne_lucine: (u, v, t, c) => c.setHSL(0.95 + 0.1 * Math.sin(u * 60 - t * 4), 1, (u * 40 - t * 2) % 1 < 0.5 ? 0.62 : 0.3),
  calcinculo_lucine: (u, v, t, c) => c.setHSL((u + t * 0.05) % 1, 1, (u * 24 + t * 3) % 1 < 0.5 ? 0.62 : 0.32),
  autoscontri_lucine: (u, v, t, c) => c.setHSL(((u * 2 + t * 0.1) % 1) * 0.3 + 0.55, 1, (u * 30 - t * 5) % 1 < 0.4 ? 0.65 : 0.3),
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
    let name = o.name;
    for (let p = o; p; p = p.parent) if (LED_KINDS[p.name]) name = p.name;
    list.push({ uv, colors, attr: g.attributes.color, kind: LED_KINDS[name] || ((u, v, t, c) => c.setHSL((u - t * 0.1) % 1, 0.9, 0.6)) });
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
  const parts = [theWheel, chairs(root), coaster(root, path), stalls(root)].filter(Boolean);
  const led = leds(root);
  wind(root);
  // schiuma del mare che va e viene
  const foam = root.getObjectByName('mare_schiuma');
  const foamZ = foam?.position.z || 0;
  return {
    wheel: theWheel,
    update(t, dt, reduced) {
      breeze.value = reduced ? 0 : t;
      // la ruota gira sempre (ci si sale anche con meno movimento), le altre giostre no se meno movimento
      theWheel?.update(t, dt);
      if (!reduced) for (const p of parts) if (p !== theWheel) p.update(t, dt);
      led.update(t, reduced);
      if (foam && !reduced) foam.position.z = foamZ + Math.sin(t * 0.5) * 0.8;
    }
  };
}
