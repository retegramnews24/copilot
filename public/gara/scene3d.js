// La pista in 3D, costruita dagli stessi punti usati dalle regole.
// Mondo: x = colonna della casella, z = riga della casella, y = altezza. 1 unità = 1 casella.
import { creaRitmo } from '../binotto-gt/ritmo.js?v=6490502050';
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=09e03110dd';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';
import { Sky } from '../vendor/three/addons/objects/Sky.js';
import { Water } from '../vendor/three/addons/objects/Water.js';
import { Lensflare, LensflareElement } from '../vendor/three/addons/objects/Lensflare.js';

import { inTrack, clearance, pointInPoly } from './rules.js?v=fc2a02bb4a';
import {
  QUALITY,
  TIMES,
  texCanvas,
  rng,
  inwardNormals,
  bends,
  sponsorTex
} from './scene-texture.js?v=13d66fae64';
import { ambienteMethods } from './scene-ambiente.js?v=2e854708f8';
import { pistaMethods } from './scene-pista.js?v=d3b72f0db3';
import { pubblicoMethods } from './scene-pubblico.js?v=4924058711';
import { boxMethods } from './scene-box.js?v=069d3b2ae6';
import { autoMethods } from './scene-auto.js?v=bcf5d39068';
import { cameraMethods } from './scene-camera.js?v=f0d57930bb';
export { QUALITY };

export class Race3D {
  constructor(host) {
    this.host = host;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.domElement.className = 'gl';
    host.prepend(r.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
    this.rig = { tx: 0, tz: 0, dist: 26, yaw: 0, pitch: 0.95, goal: null };
    this.view = 'tilt';
    this.anims = [];
    this.texCache = new Map();
    this.onPick = null;
    this.pointers = new Map();
    this.input();
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.clock = new THREE.Clock();
    this.fx = [];
    this.flags = [];
    // riflessi: un ambiente luminoso che si specchia sulla vernice delle auto e sul metallo
    this.pmrem = new THREE.PMREMGenerator(r);
    this.envTex = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // post-produzione (qualità alta): scena in alta gamma, bagliore sulle luci forti, poi colori finali
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 1.0);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.quality = 'alta';
    this.resize();
    // auto fatta in Blender (public/gara/models/auto.glb, sorgente in blender/auto.blend)
    this.ready = nuovoCaricatore()
      .loadAsync(new URL('./models/auto.glb', import.meta.url).href)
      .then(g => {
        this.carProto = g.scene;
      })
      .catch(e => {
        console.warn('auto.glb non caricata, uso l’auto semplice', e);
      });
    this.ritmo = creaRitmo(); // non più di 60 disegni al secondo sugli schermi veloci
    r.setAnimationLoop(ora => this.ritmo(ora) && this.frame());
  }

  resize() {
    const b = this.host.getBoundingClientRect();
    if (!b.width) return;
    this.renderer.setSize(b.width, b.height, false);
    this.camera.aspect = b.width / b.height;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(b.width, b.height);
      // il bagliore si calcola a metà risoluzione: costa meno e non si nota
      this.bloom.resolution.set(b.width / 2, b.height / 2);
    }
  }

  // cambia la qualità al volo, senza rifare la pista
  setQuality(q) {
    this.quality = QUALITY[q] ? q : 'alta';
    const Q = QUALITY[this.quality];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.ratio));
    this.resize();
    if (this.sun) {
      this.sun.shadow.mapSize.set(Q.shadow, Q.shadow);
      if (this.sun.shadow.map) {
        this.sun.shadow.map.dispose();
        this.sun.shadow.map = null;
      }
    }
    if (this.grass) this.grass.count = Math.round(this.grass.userData.max * Q.grass);
    if (this.water && this.waterHi) {
      this.waterHi.visible = Q.water;
      this.water.visible = !Q.water;
    }
    if (this.flare) this.flare.visible = Q.flare;
  }

  // ---------- costruzione della pista ----------
  build(track, time = 'day') {
    this.track = track;
    const T = (this.time = TIMES[time] || TIMES.day);
    this.night = !!T.night;
    const S = (this.scene = new THREE.Scene());
    const bb = track.bbox,
      span = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY);
    this.center = { x: (bb.minX + bb.maxX) / 2, z: (bb.minY + bb.maxY) / 2 };
    S.background = new THREE.Color(T.fog);
    S.fog = new THREE.Fog(T.fog, span * (T.night ? 1.4 : 0.9) + 30, span * (T.night ? 3 : 2.2) + 80);
    this.renderer.toneMappingExposure = T.exp;
    S.environment = this.envTex;
    S.environmentIntensity = T.env;
    this.grass = null;
    this.water = null;
    this.waterHi = null;
    this.flare = null;
    this.flags = [];
    this.fans = [];
    this.userMoved = false;
    this.talking = null;
    if (this.talkEl) this.talkEl.hidden = true;
    this.sky(T, span);
    this.mountains(T, span);
    S.add(new THREE.HemisphereLight(T.hemiSky, T.hemiGround, T.hemiI));
    const sun = new THREE.DirectionalLight(T.sunCol, T.sunI);
    const half = span / 2 + 14;
    sun.position.set(
      this.center.x + half * T.sunDir[0],
      half * T.sunDir[1],
      this.center.z + half * T.sunDir[2]
    );
    sun.target.position.set(this.center.x, 0, this.center.z);
    sun.castShadow = true;
    const Q = QUALITY[this.quality];
    sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    Object.assign(sun.shadow.camera, {
      left: -half * 1.2,
      right: half * 1.2,
      top: half * 1.2,
      bottom: -half * 1.2,
      near: 1,
      far: half * 4
    });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    S.add(sun, sun.target);
    this.sun = sun;
    this.renderPass.scene = S;
    // di giorno brillano solo le luci vere (sole, semafori), non il bianco dei cordoli
    this.bloom.strength = T.bloom;
    this.bloom.threshold = T.night ? 1.0 : 1.6;
    this.bloom.radius = 0.55;

    // prato
    const grassTex = texCanvas(256, 256, g => {
      g.fillStyle = '#5f9c45';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(255,255,210,.07)';
      g.fillRect(0, 0, 128, 256); // strisce dell'erba tagliata
      const r = rng(5);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(80,140,55,.55)' : 'rgba(120,170,80,.45)';
        g.fillRect(r() * 256, r() * 256, 2, 2);
      }
    });
    // prato grande fino alle colline lontane (una ripetizione dell'erba ogni 13 caselle circa)
    const big = Math.max(800, (span * 3 + 200) * 1.6);
    grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(big / 13, big / 13);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(big, big),
      new THREE.MeshLambertMaterial({ map: grassTex })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(this.center.x, 0, this.center.z);
    ground.receiveShadow = true;
    S.add(ground);
    this.ground = ground;

    // asfalto: forma esterna con il buco interno
    const shape = new THREE.Shape(track.outer.map(p => new THREE.Vector2(p.x, -p.y)));
    shape.holes.push(new THREE.Path(track.inner.map(p => new THREE.Vector2(p.x, -p.y))));
    // asfalto: grana fine, chiazze più scure e qualche crepa sottile (si ripete ogni 8 caselle)
    const asphaltTex = texCanvas(256, 256, g => {
      g.fillStyle = '#42474e';
      g.fillRect(0, 0, 256, 256);
      const r = rng(9);
      for (let i = 0; i < 14; i++) {
        const x = r() * 256,
          y = r() * 256,
          rad = 20 + r() * 50,
          l = g.createRadialGradient(x, y, 2, x, y, rad);
        const dark = r() < 0.6;
        l.addColorStop(0, dark ? 'rgba(20,22,26,.22)' : 'rgba(110,112,118,.12)');
        l.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = l;
        g.fillRect(0, 0, 256, 256);
      }
      for (let i = 0; i < 4200; i++) {
        const v = 50 + r() * 55;
        g.fillStyle = `rgba(${v},${v},${v + 5},.55)`;
        g.fillRect(r() * 256, r() * 256, 1.4, 1.4);
      }
      g.strokeStyle = 'rgba(25,27,30,.45)';
      g.lineWidth = 0.8;
      for (let i = 0; i < 6; i++) {
        let x = r() * 256,
          y = r() * 256;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += (r() - 0.5) * 30;
          y += (r() - 0.5) * 30;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    });
    asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
    asphaltTex.repeat.set(0.125, 0.125);
    const ag = new THREE.ShapeGeometry(shape);
    ag.rotateX(-Math.PI / 2);
    const asphalt = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 }));
    asphalt.position.y = 0.02;
    asphalt.receiveShadow = true;
    S.add(asphalt);

    // bordi: cordoli in rilievo nelle curve strette, riga bianca sui rettilinei,
    // sabbia fuori dalle curve del bordo esterno, barriere dietro
    this.gravelW = new Map();
    // corsia box: dove la rampa entra in pista la barriera interna resta aperta
    this.pit = this.pitRange(track);
    const gap = new Set(this.pit ? [...this.pit.rampA.slice(2), ...this.pit.rampB.slice(2)] : []);
    for (const [poly, inside] of [
      [track.outer, true],
      [track.inner, false]
    ]) {
      const nor = inwardNormals(poly, inside),
        bend = bends(poly);
      const gw = inside ? bend.map(b => b.out * 2.4) : bend.map(() => 0);
      this.gravelW.set(poly, gw);
      S.add(this.kerb(poly, nor, bend));
      if (inside) S.add(this.gravel(poly, nor, gw));
      S.add(this.barrier(poly, nor, gw, inside ? null : gap));
    }

    // linea di partenza a scacchi
    const f = track.finish,
      L = Math.hypot(f.b.x - f.a.x, f.b.y - f.a.y);
    const flag = texCanvas(128, 16, g => {
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 4; j++) {
          g.fillStyle = (i + j) % 2 ? '#fff' : '#111';
          g.fillRect(i * 4, j * 4, 4, 4);
        }
    });
    flag.magFilter = THREE.NearestFilter;
    flag.wrapS = THREE.RepeatWrapping;
    flag.repeat.set(L / 8, 1);
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(L, 0.55),
      new THREE.MeshStandardMaterial({ map: flag, roughness: 0.8 })
    );
    fl.rotation.x = -Math.PI / 2;
    fl.rotation.z = -Math.atan2(f.b.y - f.a.y, f.b.x - f.a.x);
    fl.position.set((f.a.x + f.b.x) / 2, 0.04, (f.a.y + f.b.y) / 2);
    fl.receiveShadow = true;
    S.add(fl);
    // portale sopra la linea: trave scura con la scritta e i semafori (dall'alto non sembra un'altra linea)
    const gantry = new THREE.Group(),
      gm = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.35 });
    const ang = -Math.atan2(f.b.y - f.a.y, f.b.x - f.a.x),
      mx = (f.a.x + f.b.x) / 2,
      mz = (f.a.y + f.b.y) / 2;
    const ux = (f.b.x - f.a.x) / L,
      uz = (f.b.y - f.a.y) / L;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.9, 0.2), gm);
      post.position.set(mx + ux * (L / 2 + 0.35) * s, 1.45, mz + uz * (L / 2 + 0.35) * s);
      post.castShadow = true;
      gantry.add(post);
    }
    // sopra il semaforo: un solo sponsor, Rolex, con il nome del gioco
    const banner = sponsorTex('rolex');
    const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(L + 0.9, 0.5, 0.16), dark);
    beam.position.set(mx, 2.75, mz);
    beam.rotation.y = ang;
    beam.castShadow = true;
    gantry.add(beam);
    // pannello Rolex sopra la trave, nelle sue proporzioni (largo al massimo 6 caselle)
    const sw = Math.min(L + 0.9, 6),
      sh = sw / 4.2,
      signMat = new THREE.MeshStandardMaterial({ map: banner, roughness: 0.45, metalness: 0.1 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.14), [
      dark,
      dark,
      dark,
      dark,
      signMat,
      signMat
    ]);
    sign.position.set(mx, 3.0 + sh / 2, mz);
    sign.rotation.y = ang;
    sign.castShadow = true;
    gantry.add(sign);
    // semaforo: 5 colonne di luci, spente finché non parte la gara (vedi startLights)
    this.lampMats = [];
    for (let k = -2; k <= 2; k++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x3a0d0d,
        emissive: 0x000000,
        emissiveIntensity: 1.6
      });
      this.lampMats.push(mat);
      for (const side of [-1, 1]) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat);
        const nx = -uz * side * 0.1,
          nz = ux * side * 0.1;
        lamp.position.set(mx + ux * k * 0.22 + nx, 2.42, mz + uz * k * 0.22 + nz);
        gantry.add(lamp);
      }
    }
    S.add(gantry);

    // griglia delle caselle: le auto stanno sugli incroci
    const gx0 = Math.floor(bb.minX) - 1,
      gx1 = Math.ceil(bb.maxX) + 1,
      gz0 = Math.floor(bb.minY) - 1,
      gz1 = Math.ceil(bb.maxY) + 1;
    const gp = [];
    for (let x = gx0; x <= gx1; x++) gp.push(x, 0.05, gz0, x, 0.05, gz1);
    for (let z = gz0; z <= gz1; z++) gp.push(gx0, 0.05, z, gx1, 0.05, z);
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    this.grid = new THREE.LineSegments(
      gg,
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: this.night ? 0.12 : 0.22,
        depthWrite: false
      })
    );
    this.grid.visible = this.gridOn !== false;
    S.add(this.grid);

    this.decor(track);

    this.markers = new THREE.Group();
    S.add(this.markers);
    this.trails = new THREE.Group();
    S.add(this.trails);
    this.trailMats = new Map();
    this.cars = [];
    this.rig.tx = this.center.x;
    this.rig.tz = this.center.z;
    this.rig.dist = Math.max(18, span * 1.05);
    this.rig.goal = null;
  }

  frame() {
    // schermata della gara nascosta (si disegna una pista nuova): niente disegno (analisi 10.8)
    if (!this.host.isConnected || this.host.offsetParent === null) return;
    // gioco a turni, quasi sempre fermo: senza animazioni, auto da seguire o dita sullo schermo bastano 30 fotogrammi
    // al secondo, contati sul tempo e non sullo schermo (a 120 Hz «uno su due» era 60; analisi 11.9)
    const idle =
      !this.anims.length && !this.fx.length && !this.follow && !this.rig.goal && !this.pointers.size;
    const at = performance.now();
    if (idle && at - (this.drawnAt || 0) < 1000 / 30 - 2) return;
    this.drawnAt = at;
    const dt = Math.min(0.05, this.clock.getDelta()),
      now = performance.now();
    this.anims = this.anims.filter(a => {
      const k = Math.min(1, (now - a.t0) / a.ms);
      a.fn(k);
      if (k >= 1) {
        a.res();
        return false;
      }
      return true;
    });
    if (this.fx.length) this.stepFx(dt);
    this.animCrowd(now, dt);
    this.animTalk(now);
    if (this.flags.length) this.waveFlags(now);
    if (this.grassMat) this.grassMat.userData.time.value = now * 0.001;
    if (this.waterHi && this.waterHi.visible) this.waterHi.material.uniforms.time.value += dt * 0.6;
    for (const c of this.clouds || []) {
      c.s.position.x += c.v * dt;
      if (c.s.position.x > c.cx + c.R * 0.85) c.s.position.x = c.cx - c.R * 0.85;
    }
    if (this.wheel) {
      this.wheel.rotation.z += dt * 0.25;
      for (const c of this.cabins || []) c.rotation.z = -this.wheel.rotation.z;
    }
    const pulse = 1 + Math.sin(now * 0.006) * 0.08;
    if (this.markers) for (const m of this.markers.children) m.scale.set(pulse, pulse, 1);
    if (this.ring) {
      const k = 1 + Math.sin(now * 0.01) * 0.12;
      this.ring.scale.set(k, k, 1);
    }
    const R = this.rig;
    // inseguimento morbido dell'auto in movimento, un po' avanti nel verso in cui va
    if (this.follow) {
      const f = this.follow,
        y = f.rotation.y,
        ax = f.position.x + Math.cos(y) * 1.2,
        az = f.position.z - Math.sin(y) * 1.2;
      R.tx += (ax - R.tx) * 0.12;
      R.tz += (az - R.tz) * 0.12;
    }
    if (R.goal) {
      R.tx += (R.goal.tx - R.tx) * 0.08;
      R.tz += (R.goal.tz - R.tz) * 0.08;
      R.dist += (R.goal.dist - R.dist) * 0.08;
      if (Math.hypot(R.goal.tx - R.tx, R.goal.tz - R.tz) < 0.02) R.goal = null;
    }
    const pitchGoal = this.view === 'top' ? 1.5 : (this.userPitch ?? 0.95);
    if (this.view === 'top' || !(this.tap && this.tap.rot)) R.pitch += (pitchGoal - R.pitch) * 0.08;
    const cp = Math.cos(R.pitch),
      sp = Math.sin(R.pitch);
    this.camera.position.set(
      R.tx + Math.sin(R.yaw) * cp * R.dist,
      sp * R.dist,
      R.tz + Math.cos(R.yaw) * cp * R.dist
    );
    this.camera.lookAt(R.tx, 0, R.tz);
    if (QUALITY[this.quality].post) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }
}

// i metodi divisi per argomento (scene-*.js) tornano nella classe, non enumerabili come gli altri metodi
for (const part of [ambienteMethods, pistaMethods, pubblicoMethods, boxMethods, autoMethods, cameraMethods])
  for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(part)))
    Object.defineProperty(Race3D.prototype, name, { ...d, enumerable: false });
