import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import * as THREE from 'three';
import { targhette } from './plancia.js?v=30f0f0f653';
import { vedi, scrivi } from './vedi.js?v=a9002036de';

export function buildStools(kit) {
  const { actB, app, bacheca, box, brassTrim, collide, dock, launch, scene, spots, std, touch } = kit;
  // sgabelli in pelle di tutti i colori (blender/sgabello.blend): quando ci si siede il pistone scende con un piccolo rimbalzo
  const stools = [],
    stoolColors = ['#b3101a', '#d2520a', '#e0a412', '#1f7a2a', '#0f8a84', '#1a3fa8', '#5a1c8c', '#d8456f'];
  nuovoCaricatore().load(new URL('models/sgabello.glb', import.meta.url).href, gltf => {
    stools.forEach((st, i) => {
      const m = gltf.scene.clone(true);
      st.model = m;
      st.placeholder.visible = false;
      m.position.set(st.x, 0, st.z);
      scene.add(m);
      st.lift = m.getObjectByName('sgabello_alzata');
      st.base = st.lift?.position.y || 0;
      st.lift?.traverse(o => {
        if (o.isMesh && /^pelle_/.test(o.material.name)) {
          o.material = o.material.clone();
          o.material.color.set(stoolColors[i % stoolColors.length]);
        }
      });
    });
  });
  const addStool = (x, z, yaw, where) => {
    const id = stools.length,
      spot = {
        x,
        z,
        hx: 0.18,
        hz: 0.18,
        pad: 0.65,
        label: 'Siediti',
        where,
        seat: true,
        px: x,
        pz: z,
        yaw,
        stool: id
      };
    const placeholder = new THREE.Group();
    box(0.42, 0.1, 0.42, std(stoolColors[id % stoolColors.length], 0.7), 0, 0.64, 0, placeholder);
    box(0.08, 0.59, 0.08, brassTrim, 0, 0.31, 0, placeholder);
    scene.add(placeholder);
    stools.push({ id, x, z, homeX: x, homeZ: z, y: 0, v: 0, height: 0, spot, placeholder });
    spots.push(spot);
  };
  for (const x of [9, 11.6, 14.4, 17])
    for (const side of [-1, 1])
      // quello sud a x 17 a x 16,4, fuori dalla corsia delle freccette; quello nord a x 15,4, non sotto il casco di
      // Sbinno Kart (come server/club/club-stools.js)
      addStool(x === 17 ? (side > 0 ? 16.4 : 15.4) : x, side * 5.6, side > 0 ? 0 : Math.PI, 'Sala biliardo');
  // sala giochi: uno davanti alla slot oro, uno libero verso il muro davanti e due davanti ai cabinati del muro
  // della porta, in fila a x -8,7 (posti scelti dal proprietario in blender/sala-giochi.blend, 6 dicembre 2026).
  // Stesse posizioni di partenza in server/club/club-stools.js.
  for (const [x, z, ry] of [
    [-17.35, -3.72, Math.PI],
    [-14.39, 1.12, 0],
    [-14.34, -3.98, Math.PI],
    [-8.91, -3.45, 0]
  ])
    addStool(x, z, ry, 'Sala giochi');
  let carrying = null,
    requested = null;
  const stoolBar = document.createElement('div');
  // tasti dello sgabello nella Plancia (plancia.js): alza, abbassa e molleggia tra le mosse del gioco, «Prendi» e
  // «Posa» accanto al tasto d'azione; anche sul computer, con la lettera nella targhetta (docs/tasti.md, P13)
  stoolBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;order:3;justify-content:center';
  dock.append(stoolBar);
  function stoolButton(label, fn, name) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    if (name) b.setAttribute('aria-label', name);
    stoolBar.append(b);
    targhette(b);
    return b;
  }
  function changeHeight(delta) {
    const st = stools[kit.seating?.stool];
    if (st) st.height = THREE.MathUtils.clamp(st.height + delta, -0.12, 0.26); // oltre, lo stelo uscirebbe dal tubo
  }
  function stoolRequest(id, action, extra = {}) {
    if (requested) return;
    if (app.stoolSend?.({ type: 'stool', id, action, ...extra }))
      requested = { id, action, at: performance.now() };
  }
  function stoolResult({ id, action, ok }) {
    if (requested?.id !== id || requested.action !== action) return;
    requested = null;
    if (!ok) return;
    if (action === 'drop') {
      carrying = null;
      kit.near = null;
      actB.hidden = true;
      return;
    } // l'avviso si ricalcola
    if (action !== 'carry' && action !== 'sit') return;
    if (!kit.active || bacheca.boardOpen || kit.playing() || kit.seating || carrying !== null) {
      app.stoolSend?.({ type: 'stool', action: 'cancel', id });
      return;
    }
    if (action === 'carry') carrying = id;
    else launch(stools[id].spot, true);
  }
  function carryPoint(x, z, yaw) {
    return { x: x - 0.63 * Math.sin(yaw), z: z - 0.63 * Math.cos(yaw) };
  }
  function toggleCarry() {
    if (kit.seating) return;
    if (carrying === null) {
      if (kit.near?.stool != null) stoolRequest(kit.near.stool, 'carry');
      return;
    }
    const to = carryPoint(kit.pos.x, kit.pos.z, kit.cam.yaw),
      test = { ...to };
    collide(test);
    if (
      Math.hypot(test.x - to.x, test.z - to.z) > 0.025 ||
      stools.some(st => st.id !== carrying && Math.hypot(st.x - to.x, st.z - to.z) < 0.5)
    )
      return;
    stoolRequest(carrying, 'drop', to);
  }
  // sul telefono senza le lettere dei tasti (G, W, S sono della tastiera)
  const carryButton = stoolButton(touch ? 'Prendi' : 'Prendi (G)', toggleCarry);
  carryButton.dataset.zona = 'mano';
  // sul telefono solo il simbolo (tasti tondi, il meno spazio possibile); il nome resta per chi usa la lettura vocale
  const raise = stoolButton(touch ? '↑' : '↑ (W)', () => changeHeight(0.05), 'Alza lo sgabello'),
    lower = stoolButton(touch ? '↓' : '↓ (S)', () => changeHeight(-0.05), 'Abbassa lo sgabello');
  function bounceStool() {
    const st = stools[kit.seating?.stool];
    if (st) st.v = -0.3;
  }
  const rock = stoolButton(touch ? '〰' : 'Molleggia (Spazio)', bounceStool, 'Molleggia');
  if (touch) for (const b of [raise, lower, rock]) b.classList.add('tondo');
  function stepStools(dt) {
    const people = app.peers?.() || [],
      layout = app.stoolLayout?.() || {};
    if (requested && performance.now() - requested.at > 4500) {
      app.stoolSend?.({ type: 'stool', action: 'cancel', id: requested.id });
      requested = null;
    }
    const mine = stools[kit.seating?.stool];
    if (mine) changeHeight((Number(kit.keys.has('w')) - Number(kit.keys.has('s'))) * dt * 0.27); // W alza, S abbassa
    for (const st of stools) {
      const owner = people.find(u => u.stool?.id === st.id),
        remote = owner && String(owner.id) !== String(app.me?.()?.id);
      const carried =
        carrying === st.id ||
        (remote && owner.stool.action === 'carry' && owner.clubPose?.station === 'walk');
      const saved = layout[st.id];
      const point = carried
        ? carrying === st.id
          ? carryPoint(kit.pos.x, kit.pos.z, kit.cam.yaw)
          : carryPoint(owner.clubPose.x, owner.clubPose.z, owner.clubPose.yaw)
        : (saved ?? { x: st.homeX, z: st.homeZ });
      st.x = point.x;
      st.z = point.z;
      Object.assign(st.spot, { x: st.x, z: st.z, px: st.x, pz: st.z });
      const seated = mine === st || (remote && owner.stool.action === 'sit');
      const floor = kit.cinemaFloor(st.x, st.z);
      if (mine !== st) st.height = saved?.height ?? 0;
      const level =
        remote && seated && owner.clubPose?.station === 'seat'
          ? owner.clubPose.y - floor
          : st.height - (seated ? 0.02 : 0);
      if (remote && seated) {
        st.y = level;
        st.v = 0;
      } else {
        st.v += ((level - st.y) * 100 - st.v * 6) * dt;
        st.y = THREE.MathUtils.clamp(st.y + st.v * dt, level - 0.03, level + 0.03);
      }
      const model = st.model ?? st.placeholder;
      model.position.set(st.x, floor + (carried ? 0.48 : 0) + (st.lift ? 0 : st.y), st.z);
      if (st.lift) st.lift.position.y = st.base + st.y;
    }
    const showCarry =
      !kit.seating && (carrying !== null || kit.near?.stool != null) && !kit.playing() && !bacheca.boardOpen;
    // (solo quando cambia: riscritti a ogni fotogramma facevano ricalcolare gli stili della pagina, vedi.js)
    const display = mine ? 'flex' : 'none';
    if (stoolBar.style.display !== display) stoolBar.style.display = display;
    vedi(carryButton, !showCarry);
    scrivi(carryButton, (carrying === null ? 'Prendi' : 'Posa') + (touch ? '' : ' (G)'));
    for (const b of [lower, raise, rock]) vedi(b, !mine);
  }
  return {
    bounceStool,
    stepStools,
    stoolRequest,
    stoolResult,
    stools,
    toggleCarry,
    get carrying() {
      return carrying;
    },
    set carrying(v) {
      carrying = v;
    },
    get requested() {
      return requested;
    },
    set requested(v) {
      requested = v;
    }
  };
}
