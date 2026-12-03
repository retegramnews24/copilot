// Metodi di Race3D (scena 3D di F1 on paper!): auto. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import * as THREE from 'three';
import { texCanvas, GEAR_COL } from './scene-texture.js?v=13d66fae64';

export const autoMethods = {
  // ---------- auto ----------
  makeCar(hex, num) {
    if (this.carProto) return this.makeModelCar(hex, num);
    const g = new THREE.Group(),
      body = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: hex, metalness: 0.45, roughness: 0.32 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.15 });
    const tyre = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      body.add(m);
      return m;
    };
    add(new THREE.BoxGeometry(0.62, 0.16, 0.34), paint, 0, 0.17, 0);
    add(new THREE.BoxGeometry(0.28, 0.1, 0.18), paint, 0.42, 0.14, 0);
    add(new THREE.BoxGeometry(0.08, 0.03, 0.5), paint, 0.58, 0.08, 0);
    add(new THREE.BoxGeometry(0.22, 0.12, 0.2), dark, -0.04, 0.3, 0);
    add(new THREE.BoxGeometry(0.06, 0.12, 0.44), paint, -0.36, 0.33, 0);
    const wg = new THREE.CylinderGeometry(0.1, 0.1, 0.09, 14);
    for (const [x, z] of [
      [0.24, 0.22],
      [0.24, -0.22],
      [-0.24, 0.24],
      [-0.24, -0.24]
    ]) {
      const w = add(wg, tyre, x, 0.1, z);
      w.rotation.x = Math.PI / 2;
    }
    // numero di gara sul cofano
    const nm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.MeshBasicMaterial({ map: this.numTex(num), transparent: true })
    );
    nm.rotation.x = -Math.PI / 2;
    nm.rotation.z = -Math.PI / 2;
    nm.position.set(0.18, 0.252, 0);
    body.add(nm);
    g.add(body);
    g.userData.body = body;
    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.gearTex('N', hex), depthTest: false, transparent: true })
    );
    label.scale.set(0.55, 0.55, 1);
    label.position.y = 0.95;
    label.renderOrder = 10;
    g.add(label);
    g.userData.label = label;
    return g;
  },
  // auto dal modello di Blender: la vernice ("Paint") prende il colore dell'auto, le ruote girano e sterzano
  makeModelCar(hex, num) {
    const g = new THREE.Group(),
      body = new THREE.Group(),
      model = this.carProto.clone(true);
    const paint = new THREE.Color(hex);
    const light = paint.getHSL({}).l > 0.75; // auto chiara: alettoni e paratie scure
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const fix = mats.map(m => {
        if (m.name === 'Paint') {
          const c = m.clone();
          c.color.copy(paint);
          return c;
        }
        if (m.name === 'Accent' && light) {
          const c = m.clone();
          c.color.set(0x1f2937);
          return c;
        }
        return m;
      });
      o.material = Array.isArray(o.material) ? fix : fix[0];
    });
    const wheels = { front: [], rear: [] };
    model.traverse(o => {
      if (/^Ruota_A/.test(o.name)) wheels.front.push(o);
      else if (/^Ruota_P/.test(o.name)) wheels.rear.push(o);
    });
    body.add(model);
    // numero di gara sul muso
    const nm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 0.11),
      new THREE.MeshBasicMaterial({ map: this.numTex(num), transparent: true, depthWrite: false })
    );
    nm.rotation.x = -Math.PI / 2;
    nm.rotation.z = -Math.PI / 2;
    nm.position.set(0.3, 0.142, 0);
    nm.renderOrder = 2;
    body.add(nm);
    g.add(body);
    g.userData.body = body;
    g.userData.wheels = wheels;
    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.gearTex('N', hex), depthTest: false, transparent: true })
    );
    label.scale.set(0.5, 0.5, 1);
    label.position.y = 0.85;
    label.renderOrder = 10;
    g.add(label);
    g.userData.label = label;
    return g;
  },
  // ruote: girano in base alla strada fatta, le anteriori sterzano
  rollWheels(car, dist, steer) {
    const w = car.userData.wheels;
    if (!w) return;
    for (const o of w.front) {
      o.rotation.z -= dist / 0.085;
      o.rotation.y = steer;
    }
    for (const o of w.rear) o.rotation.z -= dist / 0.095;
  },
  numTex(n) {
    const k = 'n' + n;
    if (!this.texCache.has(k))
      this.texCache.set(
        k,
        texCanvas(64, 64, c => {
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(32, 32, 30, 0, 7);
          c.fill();
          c.fillStyle = '#111';
          c.font = `bold ${n > 9 ? 30 : 40}px sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(n), 32, 35);
        })
      );
    return this.texCache.get(k);
  },
  gearTex(txt, hex) {
    const k = 'g' + txt + hex;
    if (!this.texCache.has(k))
      this.texCache.set(
        k,
        texCanvas(64, 64, c => {
          c.fillStyle = 'rgba(15,23,42,.85)';
          c.beginPath();
          c.arc(32, 32, 30, 0, 7);
          c.fill();
          c.strokeStyle = hex;
          c.lineWidth = 5;
          c.stroke();
          c.fillStyle = '#fff';
          c.font = 'bold 34px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(txt, 32, 34);
        })
      );
    return this.texCache.get(k);
  },
  setCars(race, colors) {
    for (const c of this.cars) this.scene.remove(c);
    this.cars = race.cars.map((car, i) => {
      const m = this.makeCar(colors[i].hex, colors[i].num);
      if (this.night) this.headlights(m);
      m.visible = !!car.pos;
      if (car.pos) m.position.set(car.pos.x, 0, car.pos.y);
      // in partenza le auto guardano esattamente perpendicolari alla linea
      m.rotation.y = Math.atan2(-race.track.normal.y, race.track.normal.x);
      this.scene.add(m);
      return m;
    });
    this.colors = colors;
  },
  // fari di notte: due luci davanti, due rosse dietro e il fascio di luce sull'asfalto
  headlights(car) {
    if (!this.beamTex)
      this.beamTex = texCanvas(128, 128, g => {
        const l = g.createLinearGradient(0, 0, 128, 0);
        l.addColorStop(0, 'rgba(255,245,210,.7)');
        l.addColorStop(1, 'rgba(255,245,210,0)');
        g.fillStyle = l;
        g.beginPath();
        g.moveTo(0, 54);
        g.lineTo(128, 10);
        g.lineTo(128, 118);
        g.lineTo(0, 74);
        g.closePath();
        g.fill();
      });
    const front = new THREE.MeshBasicMaterial({ color: 0xfff7d6 }),
      rear = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), front);
      f.position.set(0.47, 0.09, 0.07 * s);
      car.add(f);
      const r = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), rear);
      r.position.set(-0.4, 0.2, 0.12 * s);
      car.add(r);
    }
    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2),
      new THREE.MeshBasicMaterial({
        map: this.beamTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0.45 + 1.6, 0.05, 0);
    beam.renderOrder = 3;
    car.add(beam);
  },
  // auto subito al suo posto, senza animazione (entrando in una gara online già iniziata): posizione,
  // direzione, marcia e scia degli ultimi due giri
  jumpCar(i, car) {
    const m = this.cars[i];
    if (!car.pos) return;
    m.visible = true;
    m.position.set(car.pos.x, 0, car.pos.y);
    m.rotation.y = Math.atan2(-car.dir.y, car.dir.x);
    this.setGear(i, car.gear);
    const lap = Math.max(1, car.progress);
    for (let k = 1; k < car.path.length; k++)
      if (car.path[k].lap >= lap - 1) this.addTrail(i, car.path[k - 1], car.path[k], car.path[k].lap);
    this.trailFade(i, lap);
  },
  setGear(i, gear) {
    this.cars[i].userData.label.material.map = this.gearTex(gear ? String(gear) : 'N', this.colors[i].hex);
  },
  placeCar(i, p, normal) {
    const m = this.cars[i];
    m.visible = true;
    m.position.set(p.x, 0, p.y);
    m.rotation.y = Math.atan2(-normal.y, normal.x);
  },
  // gira l'auto ferma verso una direzione (anteprima della mossa), con le ruote che sterzano
  aimCar(i, yaw) {
    const m = this.cars[i],
      yaw0 = m.rotation.y;
    let turn = yaw - yaw0;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    if (Math.abs(turn) < 0.01) return Promise.resolve();
    return this.tween(220, k => {
      m.rotation.y = yaw0 + turn * k;
      this.rollWheels(m, 0, Math.max(-0.5, Math.min(0.5, turn)) * (1 - k * 0.5));
    }).then(() => this.rollWheels(m, 0, 0));
  },
  moveCar(i, from, to, aim, crash, follow = true) {
    const m = this.cars[i],
      yaw0 = m.rotation.y;
    let yaw1 = Math.atan2(-aim.y, aim.x);
    while (yaw1 - yaw0 > Math.PI) yaw1 -= Math.PI * 2;
    while (yaw1 - yaw0 < -Math.PI) yaw1 += Math.PI * 2;
    const len = Math.hypot(to.x - from.x, to.y - from.y),
      steps = Math.max(1, len);
    const dur = 260 + steps * 70,
      turn = yaw1 - yaw0;
    let lastE = 0,
      lastDust = 0;
    // la telecamera segue l'auto finché si muove (se tocchi lo schermo smette)
    if (follow && !this.userMoved) {
      this.follow = m;
      this.rig.goal = null;
    }
    return this.tween(dur, k => {
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      m.position.set(from.x + (to.x - from.x) * e, 0, from.y + (to.y - from.y) * e);
      m.rotation.y = yaw0 + turn * Math.min(1, k * 2.5);
      // sterzo: forte all'inizio della curva, torna dritto mentre l'auto si allinea
      const steer =
        Math.max(-0.5, Math.min(0.5, turn * 0.9)) * (k < 0.4 ? 1 : Math.max(0, 1 - (k - 0.4) / 0.4));
      this.rollWheels(m, (e - lastE) * len, steer);
      lastE = e;
      // polvere dietro le ruote quando si va forte
      if (len >= 4 && this.quality !== 'bassa' && e - lastDust > 0.1 && e < 0.9) {
        lastDust = e;
        this.dust(m);
      }
    })
      .then(() => {
        this.rollWheels(m, 0, 0);
        return crash ? this.shake(i) : null;
      })
      .then(() => {
        if (this.follow === m) this.follow = null;
      });
  },
  turnCar(i, dir) {
    const m = this.cars[i],
      yaw0 = m.rotation.y;
    let yaw1 = Math.atan2(-dir.y, dir.x);
    while (yaw1 - yaw0 > Math.PI) yaw1 -= Math.PI * 2;
    while (yaw1 - yaw0 < -Math.PI) yaw1 += Math.PI * 2;
    const turn = yaw1 - yaw0;
    return this.tween(600, k => {
      m.rotation.y = yaw0 + turn * k;
      this.rollWheels(m, 0, Math.max(-0.5, Math.min(0.5, turn)) * Math.sin(k * Math.PI));
    });
  },
  shake(i) {
    const car = this.cars[i],
      b = car.userData.body;
    this.crashFx(car.position, car.rotation.y);
    return this.tween(650, k => {
      const a = Math.sin(k * 40) * (1 - k);
      b.rotation.y = a * 0.35;
      b.rotation.z = a * 0.12;
    }).then(() => {
      b.rotation.set(0, 0, 0);
    });
  },
  // segni di frenata: due righe scure sulla seconda metà della mossa, quando si scala o si sbatte
  skid(a, b) {
    const dx = b.x - a.x,
      dz = b.y - a.y,
      l = Math.hypot(dx, dz);
    if (l < 0.5) return;
    if (!this.skidMat)
      this.skidMat = new THREE.MeshBasicMaterial({
        color: 0x111111,
        transparent: true,
        opacity: 0.32,
        depthWrite: false
      });
    if (!this.skids || this.skids.parent !== this.scene) {
      this.skids = new THREE.Group();
      this.scene.add(this.skids);
    }
    const nx = -dz / l,
      nz = dx / l,
      from = 0.45,
      len = l * (1 - from);
    for (const s of [-0.17, 0.17]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.07), this.skidMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -Math.atan2(dz, dx);
      m.position.set(
        a.x + dx * (from + (1 - from) / 2) + nx * s,
        0.026,
        a.y + dz * (from + (1 - from) / 2) + nz * s
      );
      this.skids.add(m);
    }
    while (this.skids.children.length > 400) {
      const o = this.skids.children[0];
      o.geometry.dispose();
      this.skids.remove(o);
    }
  },
  // sbuffi di polvere chiara dietro le ruote posteriori
  dust(m) {
    if (!this.puffTex)
      this.puffTex = texCanvas(64, 64, c => {
        const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, 'rgba(235,235,235,.9)');
        g.addColorStop(1, 'rgba(200,200,200,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      });
    const fx = new THREE.Group(),
      yaw = m.rotation.y,
      bx = -Math.cos(yaw),
      bz = Math.sin(yaw),
      sx = Math.sin(yaw),
      sz = Math.cos(yaw),
      parts = [];
    for (const s of [-0.22, 0.22]) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.puffTex,
          color: this.night ? 0x667080 : 0xcfc6b8,
          transparent: true,
          depthWrite: false,
          opacity: 0.35
        })
      );
      sp.position.set(m.position.x + bx * 0.45 + sx * s, 0.1, m.position.z + bz * 0.45 + sz * s);
      sp.scale.setScalar(0.2);
      parts.push({
        o: sp,
        v: new THREE.Vector3(
          bx * 0.4 + (Math.random() - 0.5) * 0.3,
          0.25 + Math.random() * 0.2,
          bz * 0.4 + (Math.random() - 0.5) * 0.3
        ),
        grow: 0.9 + Math.random() * 0.5,
        life: 0.8 + Math.random() * 0.4,
        smoke: true,
        op: 0.32
      });
      fx.add(sp);
    }
    this.scene.add(fx);
    this.fx.push({ group: fx, parts, t: 0 });
  },
  // urto: scintille arancioni e sbuffi di fumo davanti all'auto
  crashFx(p, yaw) {
    const fx = new THREE.Group();
    this.scene.add(fx);
    const fwd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)),
      at = p.clone().addScaledVector(fwd, 0.4);
    if (!this.puffTex)
      this.puffTex = texCanvas(64, 64, c => {
        const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, 'rgba(235,235,235,.9)');
        g.addColorStop(1, 'rgba(200,200,200,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      });
    const parts = [];
    for (let k = 0; k < 9; k++) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.puffTex, transparent: true, depthWrite: false, opacity: 0.8 })
      );
      s.position
        .copy(at)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.3,
            0.15 + Math.random() * 0.1,
            (Math.random() - 0.5) * 0.3
          )
        );
      s.scale.setScalar(0.25);
      parts.push({
        o: s,
        v: new THREE.Vector3(
          (Math.random() - 0.5) * 0.4,
          0.5 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.4
        ),
        grow: 1.6 + Math.random(),
        life: 1.4 + Math.random() * 0.6,
        smoke: true
      });
      fx.add(s);
    }
    const sg = new THREE.BoxGeometry(0.03, 0.03, 0.03);
    for (let k = 0; k < 26; k++) {
      const s = new THREE.Mesh(
        sg,
        new THREE.MeshBasicMaterial({ color: k % 3 ? 0xffb020 : 0xfff3b0, transparent: true })
      );
      s.position.copy(at).setY(0.12);
      const a = Math.random() * Math.PI * 2;
      parts.push({
        o: s,
        v: new THREE.Vector3(Math.cos(a) * 1.6, 1 + Math.random() * 1.6, Math.sin(a) * 1.6).addScaledVector(
          fwd,
          -1
        ),
        life: 0.5 + Math.random() * 0.4,
        spark: true
      });
      fx.add(s);
    }
    this.fx.push({ group: fx, parts, t: 0 });
  },
  stepFx(dt) {
    this.fx = this.fx.filter(f => {
      f.t += dt;
      let alive = false;
      for (const p of f.parts) {
        const k = f.t / p.life;
        if (k >= 1) {
          p.o.visible = false;
          continue;
        }
        alive = true;
        p.o.position.addScaledVector(p.v, dt);
        if (p.spark) {
          p.v.y -= 6 * dt;
          if (p.o.position.y < 0.02) {
            p.o.position.y = 0.02;
            p.v.y *= -0.3;
            p.v.x *= 0.6;
            p.v.z *= 0.6;
          }
          p.o.material.opacity = 1 - k;
        } else {
          p.o.scale.setScalar(0.25 + k * p.grow);
          p.o.material.opacity = (p.op ?? 0.75) * (1 - k);
          p.v.multiplyScalar(0.97);
        }
      }
      if (!alive) {
        f.group.traverse(o => {
          if (o.material) o.material.dispose();
        });
        this.scene.remove(f.group);
      }
      return alive;
    });
  },
  tween(ms, fn) {
    return new Promise(res => this.anims.push({ t0: performance.now(), ms, fn, res }));
  },
  // ---------- scie ----------
  trailMat(i, lap) {
    const k = i + ':' + lap;
    if (!this.trailMats.has(k))
      this.trailMats.set(
        k,
        new THREE.MeshBasicMaterial({ color: this.colors[i].hex, transparent: true, depthWrite: false })
      );
    return this.trailMats.get(k);
  },
  addTrail(i, a, b, lap) {
    const mat = this.trailMat(i, lap),
      dx = b.x - a.x,
      dz = b.y - a.y,
      l = Math.hypot(dx, dz);
    if (l > 0.01) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.09), mat);
      s.rotation.x = -Math.PI / 2;
      s.rotation.z = -Math.atan2(dz, dx);
      s.position.set((a.x + b.x) / 2, 0.07 + i * 0.004, (a.y + b.y) / 2);
      s.userData.key = i + ':' + lap;
      this.trails.add(s);
    }
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), mat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(b.x, 0.075 + i * 0.004, b.y);
    d.userData.key = i + ':' + lap;
    this.trails.add(d);
  },
  // giro in corso 100%, giro prima 50%, i più vecchi spariscono
  trailFade(i, lap) {
    for (const [k, m] of this.trailMats) {
      const [ci, l] = k.split(':').map(Number);
      if (ci !== i) continue;
      m.opacity = l >= lap ? 1 : l === lap - 1 ? 0.25 : 0;
    }
    for (const c of [...this.trails.children]) {
      const [ci, l] = c.userData.key.split(':').map(Number);
      if (ci === i && l < lap - 1) this.trails.remove(c);
    }
  },
  // ---------- segnali sulle caselle ----------
  markTex(kind, txt) {
    const k = 'm' + kind + txt;
    if (!this.texCache.has(k))
      this.texCache.set(
        k,
        texCanvas(128, 128, c => {
          if (kind === 'crash') {
            c.fillStyle = 'rgba(17,17,17,.88)';
            c.beginPath();
            c.arc(64, 64, 52, 0, 7);
            c.fill();
            c.strokeStyle = '#f87171';
            c.lineWidth = 8;
            c.stroke();
            c.strokeStyle = '#fff';
            c.lineWidth = 12;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(42, 42);
            c.lineTo(86, 86);
            c.moveTo(86, 42);
            c.lineTo(42, 86);
            c.stroke();
            return;
          }
          c.fillStyle = kind === 'slot' ? 'rgba(255,255,255,.9)' : GEAR_COL[kind];
          c.beginPath();
          c.arc(64, 64, 54, 0, 7);
          c.fill();
          c.strokeStyle = '#fff';
          c.lineWidth = 8;
          c.stroke();
          c.fillStyle = kind === 'slot' ? '#0f172a' : '#fff';
          c.font = 'bold 60px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(txt, 64, 68);
        })
      );
    return this.texCache.get(k);
  },
  showMarks(list) {
    this.clearMarks();
    const geo = new THREE.PlaneGeometry(0.82, 0.82);
    for (const o of list) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          map: this.markTex(o.kind, o.txt || ''),
          transparent: true,
          depthWrite: false
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(o.x, 0.12, o.y);
      m.renderOrder = 5;
      m.userData = o;
      this.markers.add(m);
    }
  },
  // si toglie tutto quando la mossa parte: l'auto resta girata come nell'anteprima
  clearMarks() {
    for (const c of [...this.markers.children]) {
      c.material.dispose();
      this.markers.remove(c);
    }
    this.clearPreview(false);
  },
  // anteprima della mossa scelta: puntini dall'auto al punto, un'auto "fantasma" dove arriverà,
  // e l'auto vera che si gira sulla bisettrice tra la direzione di prima e quella nuova
  showPreview(i, from, opt) {
    const keep = this.aimed && this.aimed.i === i ? this.aimed.yaw0 : this.cars[i].rotation.y;
    this.clearPreview(false);
    this.aimed = { i, yaw0: keep };
    const g = (this.preview = new THREE.Group());
    const dotGeo = new THREE.CircleGeometry(0.07, 10);
    const white = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    });
    const red = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    });
    const line = (a, b, mat) => {
      const l = Math.hypot(b.x - a.x, b.y - a.y),
        n = Math.max(1, Math.floor(l / 0.3));
      for (let k = 1; k < n; k++) {
        const d = new THREE.Mesh(dotGeo, mat);
        d.rotation.x = -Math.PI / 2;
        d.position.set(a.x + ((b.x - a.x) * k) / n, 0.13, a.y + ((b.y - a.y) * k) / n);
        d.renderOrder = 6;
        g.add(d);
      }
    };
    if (opt.crash) {
      line(from, opt.stop, white);
      line(opt.stop, opt, red);
    } else line(from, opt, white);
    // auto fantasma
    const ghost = this.cars[i].clone(true);
    ghost.traverse(o => {
      if (o.material) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = o.isSprite ? 0 : 0.6;
        o.material.depthWrite = false;
      }
      o.castShadow = false;
      o.renderOrder = 8;
    });
    // i dischi si attenuano, così l'auto fantasma si vede bene
    for (const m of this.markers.children)
      m.material.opacity = m.userData.x === opt.x && m.userData.y === opt.y ? 0.25 : 0.55;
    ghost.position.set(opt.stop.x, 0, opt.stop.y);
    const aim = { x: opt.x - from.x, y: opt.y - from.y };
    // rotazione impostata per intero: la copia dell'auto girata di 180° porta con sé x e z capovolti
    ghost.rotation.set(0, Math.atan2(-aim.y, aim.x), 0);
    g.add(ghost);
    // anello attorno al disco scelto
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.6, 32),
      new THREE.MeshBasicMaterial({
        color: opt.crash ? 0xf87171 : 0xffffff,
        transparent: true,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(opt.x, 0.14, opt.y);
    ring.renderOrder = 7;
    g.add(ring);
    this.ring = ring;
    this.scene.add(g);
    let half = ghost.rotation.y - keep;
    while (half > Math.PI) half -= Math.PI * 2;
    while (half < -Math.PI) half += Math.PI * 2;
    this.aimCar(i, keep + half / 2);
  },
  // restore: rimette l'auto com'era (quando si annulla la scelta)
  clearPreview(restore = true) {
    if (this.markers) for (const m of this.markers.children) m.material.opacity = 1;
    if (this.preview) {
      this.preview.traverse(o => {
        if (o.material) o.material.dispose();
      });
      this.scene.remove(this.preview);
      this.preview = null;
      this.ring = null;
    }
    if (this.aimed) {
      if (restore && this.cars[this.aimed.i]) this.aimCar(this.aimed.i, this.aimed.yaw0);
      this.aimed = null;
    }
  }
};
