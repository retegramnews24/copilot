// Metodi di Race3D (scena 3D di F1 on paper!): ambiente. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import * as THREE from 'three';
import {
  texCanvas,
  QUALITY,
  rng,
  bboxOf,
  waterNormals,
  grassMaterial,
  inwardNormals,
  hashTrack,
  teamFlagTex,
  TEAMS
} from './scene-texture.js?v=13d66fae64';
import { Sky } from '../vendor/three/addons/objects/Sky.js';
import { Lensflare, LensflareElement } from '../vendor/three/addons/objects/Lensflare.js';
import { Water } from '../vendor/three/addons/objects/Water.js';
import { pointInPoly, clearance, inTrack } from './rules.js?v=fc2a02bb4a';

export const ambienteMethods = {
  // cordolo: dove la curva è stretta è a strisce rosse e bianche e rialzato verso il bordo; altrove una riga bianca
  // cielo sfumato, sole o luna, nuvole che si muovono piano, stelle di notte
  sky(T, span) {
    const S = this.scene,
      c = this.center,
      R = Math.max(400, span * 3 + 200);
    this.camera.far = R * 2.2;
    this.camera.updateProjectionMatrix();
    const dir = new THREE.Vector3(...T.sunDir).normalize();
    if (T.sky) {
      // cielo fisico (diffusione della luce nell'aria): colori veri del giorno e del tramonto, in base a dove sta il sole
      const sky = new Sky();
      sky.scale.setScalar(R * 0.98);
      sky.position.set(c.x, 0, c.z);
      const u = sky.material.uniforms;
      u.turbidity.value = T.sky.turbidity;
      u.rayleigh.value = T.sky.rayleigh;
      u.mieCoefficient.value = T.sky.mie;
      u.mieDirectionalG.value = T.sky.mieG;
      u.sunPosition.value.copy(dir);
      sky.material.depthWrite = false;
      sky.renderOrder = -10;
      // il cielo fisico è pensato per un'esposizione molto più bassa della nostra: lo scuriamo noi
      sky.material.fragmentShader = sky.material.fragmentShader.replace(
        'gl_FragColor = vec4( retColor, 1.0 );',
        `gl_FragColor = vec4( retColor * ${T.sky.gain.toFixed(2)}, 1.0 );`
      );
      // gli stessi colori del cielo si riflettono su auto, metallo e acqua
      const envScene = new THREE.Scene(),
        skyEnv = sky.clone();
      skyEnv.position.set(0, 0, 0);
      skyEnv.scale.setScalar(10);
      envScene.add(skyEnv);
      if (this.skyEnv) this.skyEnv.dispose();
      this.skyEnv = this.pmrem.fromScene(envScene);
      S.environment = this.skyEnv.texture;
      S.environmentIntensity = T.env * 0.7;
      S.add(sky);
    } else {
      const grad = texCanvas(4, 256, g => {
        const l = g.createLinearGradient(0, 0, 0, 256);
        l.addColorStop(0, T.skyTop);
        l.addColorStop(0.47, T.skyBot);
        l.addColorStop(1, T.skyBot);
        g.fillStyle = l;
        g.fillRect(0, 0, 4, 256);
      });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(R, 32, 16),
        new THREE.MeshBasicMaterial({ map: grad, side: THREE.BackSide, fog: false, depthWrite: false })
      );
      dome.position.set(c.x, 0, c.z);
      dome.renderOrder = -10;
      S.add(dome);
    }
    // sole (o luna) nella direzione della luce
    const disc = texCanvas(128, 128, g => {
      const l = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      l.addColorStop(0, T.night ? 'rgba(235,240,255,1)' : 'rgba(255,250,235,1)');
      l.addColorStop(0.25, T.night ? 'rgba(220,230,255,.9)' : 'rgba(255,230,170,.9)');
      l.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = l;
      g.fillRect(0, 0, 128, 128);
    });
    // il disco è più luminoso del bianco: con la qualità alta fa il bagliore
    const sunS = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: disc,
        fog: false,
        depthWrite: false,
        transparent: true,
        color: T.night ? new THREE.Color(1.3, 1.3, 1.5) : new THREE.Color(2.4, 2.2, 1.9),
        opacity: T.sky ? 0.75 : 1
      })
    );
    sunS.position.set(c.x + dir.x * R * 0.9, dir.y * R * 0.9, c.z + dir.z * R * 0.9);
    sunS.scale.setScalar(R * (T.night ? 0.12 : 0.16));
    sunS.renderOrder = -9;
    S.add(sunS);
    // riflesso del sole nell'obiettivo (cerchi colorati quando guardi verso il sole)
    if (!T.night) {
      const ring = (a, inner) =>
        texCanvas(128, 128, g => {
          const l = g.createRadialGradient(64, 64, inner, 64, 64, 62);
          l.addColorStop(0, `rgba(255,255,255,${a})`);
          l.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = l;
          g.fillRect(0, 0, 128, 128);
        });
      const fl = new Lensflare();
      fl.addElement(new LensflareElement(ring(0.9, 0), 380, 0, new THREE.Color(1, 0.95, 0.85)));
      fl.addElement(new LensflareElement(ring(0.35, 20), 60, 0.4, new THREE.Color(0.7, 0.9, 1)));
      fl.addElement(new LensflareElement(ring(0.3, 10), 90, 0.65, new THREE.Color(1, 0.8, 0.6)));
      fl.addElement(new LensflareElement(ring(0.25, 30), 140, 0.9, new THREE.Color(0.8, 1, 0.8)));
      fl.position.copy(sunS.position);
      fl.visible = QUALITY[this.quality].flare;
      S.add(fl);
      this.flare = fl;
    }
    // stelle
    if (T.night) {
      const p = [],
        r = rng(3);
      for (let i = 0; i < 900; i++) {
        const a = r() * Math.PI * 2,
          e = Math.asin(0.08 + r() * 0.92),
          d = R * 0.95;
        p.push(c.x + Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, c.z + Math.sin(a) * Math.cos(e) * d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      S.add(
        new THREE.Points(
          g,
          new THREE.PointsMaterial({
            color: 0xffffff,
            size: 1.6,
            sizeAttenuation: false,
            fog: false,
            transparent: true,
            opacity: 0.9
          })
        )
      );
    }
    // nuvole
    this.clouds = [];
    if (T.clouds) {
      const tex = texCanvas(256, 128, g => {
        const r = rng(11);
        for (let i = 0; i < 9; i++) {
          const x = 50 + r() * 156,
            y = 50 + r() * 40,
            rad = 26 + r() * 30,
            l = g.createRadialGradient(x, y, 2, x, y, rad);
          l.addColorStop(0, 'rgba(255,255,255,.95)');
          l.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = l;
          g.fillRect(0, 0, 256, 128);
        }
      });
      const r = rng(7);
      for (let i = 0; i < T.clouds; i++) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: tex,
            color: T.cloud,
            fog: false,
            depthWrite: false,
            transparent: true,
            opacity: 0.85
          })
        );
        const a = r() * Math.PI * 2,
          d = R * (0.25 + r() * 0.55);
        s.position.set(c.x + Math.cos(a) * d, R * (0.12 + r() * 0.18), c.z + Math.sin(a) * d);
        const w = R * (0.18 + r() * 0.16);
        s.scale.set(w, w / 2, 1);
        s.renderOrder = -8;
        S.add(s);
        this.clouds.push({ s, v: R * (0.004 + r() * 0.006), R, cx: c.x });
      }
    }
  },
  // colline lontane tutto intorno all'orizzonte, sfumate nel colore del cielo
  mountains(T, span) {
    const c = this.center,
      R = Math.max(400, span * 3 + 200),
      seg = 180,
      r = rng(21);
    const pos = [],
      cols = [],
      idx = [],
      hill = new THREE.Color(T.hills),
      haze = new THREE.Color(T.fog);
    for (const [rad, hmul, mix] of [
      [R * 0.72, 1, 0.55],
      [R * 0.6, 0.55, 0.3]
    ]) {
      const base = pos.length / 3,
        p1 = r() * 10,
        p2 = r() * 10;
      const top = hill.clone().lerp(haze, mix),
        bottom = hill.clone().lerp(haze, Math.min(1, mix + 0.3));
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const h =
          (R * 0.03 +
            R * 0.06 * (0.5 + 0.5 * Math.sin(a * 3 + p1)) * (0.55 + 0.45 * Math.sin(a * 8 + p2)) +
            R * 0.012 * r()) *
          hmul;
        pos.push(
          c.x + Math.cos(a) * rad,
          -2,
          c.z + Math.sin(a) * rad,
          c.x + Math.cos(a) * rad * 1.03,
          h,
          c.z + Math.sin(a) * rad * 1.03
        );
        cols.push(bottom.r, bottom.g, bottom.b, top.r, top.g, top.b);
      }
      for (let i = 0; i < seg; i++) {
        const k = base + i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })
    );
    m.renderOrder = -7;
    this.scene.add(m);
  },
  // bandiera su un'asta: il telo ondeggia col vento (si muovono i vertici, vedi frame)
  flag(x, z, h, tex, yaw, parent, w = 1.1, hh = 0.7) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, h, 8),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.7, roughness: 0.3 })
    );
    pole.position.y = h / 2;
    pole.castShadow = true;
    g.add(pole);
    const geo = new THREE.PlaneGeometry(w, hh, 16, 3);
    geo.translate(w / 2, 0, 0);
    const cloth = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex, side: THREE.FrontSide, roughness: 0.8 })
    );
    cloth.position.y = h - hh / 2 - 0.03;
    cloth.castShadow = true;
    g.add(cloth);
    // retro del telo: stessi vertici (ondeggia insieme), immagine girata così la scritta si legge anche da dietro
    const back = new THREE.BufferGeometry();
    back.setAttribute('position', geo.attributes.position);
    back.setAttribute('normal', geo.attributes.normal);
    back.setIndex(geo.index);
    const uv = geo.attributes.uv.array.slice();
    for (let i = 0; i < uv.length; i += 2) uv[i] = 1 - uv[i];
    back.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const cloth2 = new THREE.Mesh(
      back,
      new THREE.MeshStandardMaterial({ map: tex, side: THREE.BackSide, roughness: 0.8 })
    );
    cloth2.position.y = cloth.position.y;
    g.add(cloth2);
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    (parent || this.scene).add(g);
    this.flags.push({
      geo,
      w,
      base: Float32Array.from(geo.attributes.position.array),
      phase: Math.random() * 6
    });
    return g;
  },
  waveFlags(now) {
    const t = now * 0.001;
    for (const fn of this.fans || []) {
      fn.holder.rotation.z = Math.sin(t * 2.2 + fn.phase) * 0.3;
      fn.man.position.y = fn.y + Math.abs(Math.sin(t * 4.4 + fn.phase)) * 0.06;
    }
    for (const f of this.flags) {
      const p = f.geo.attributes.position,
        b = f.base;
      for (let i = 0; i < p.count; i++) {
        const x = b[i * 3],
          k = x / f.w;
        p.setZ(i, Math.sin(x * 4.2 - t * 6 + f.phase) * 0.13 * k);
        p.setY(i, b[i * 3 + 1] - k * k * 0.05 + Math.sin(x * 3 - t * 4 + f.phase) * 0.03 * k);
      }
      p.needsUpdate = true;
    }
  },
  // laghetto nel campo interno, dove c'è più spazio libero
  pond(t, S, taken, take, r) {
    let best = null;
    const bb = bboxOf(t.inner);
    for (let i = 0; i < 500; i++) {
      const x = bb.minX + r() * (bb.maxX - bb.minX),
        z = bb.minY + r() * (bb.maxY - bb.minY),
        p = { x, y: z };
      if (!pointInPoly(p, t.inner)) continue;
      let room = clearance(t, p, 16);
      for (const o of taken) room = Math.min(room, Math.hypot(o.x - x, o.z - z) - o.r);
      if (!best || room > best.room) best = { x, z, room };
    }
    if (!best || best.room < 6) return;
    const R = Math.min(best.room - 2.5, 9),
      ph = r() * 6;
    const shape = k => {
      const geo = new THREE.CircleGeometry(1, 48),
        pa = geo.attributes.position;
      for (let i = 1; i < pa.count; i++) {
        const a = Math.atan2(pa.getY(i), pa.getX(i)),
          s = R * k * (1 + 0.13 * Math.sin(3 * a + ph) + 0.06 * Math.sin(5 * a + ph * 2));
        pa.setXY(i, Math.cos(a) * s, Math.sin(a) * s);
      }
      geo.rotateX(-Math.PI / 2);
      return geo;
    };
    const sand = new THREE.Mesh(
      shape(1.18),
      new THREE.MeshStandardMaterial({ color: 0xd8c38f, roughness: 1 })
    );
    sand.position.set(best.x, 0.012, best.z);
    sand.receiveShadow = true;
    S.add(sand);
    const water = new THREE.Mesh(
      shape(1),
      new THREE.MeshStandardMaterial({
        color: this.night ? 0x0d2238 : 0x2f80b8,
        roughness: 0.05,
        metalness: 0.35
      })
    );
    water.position.set(best.x, 0.03, best.z);
    water.receiveShadow = true;
    S.add(water);
    this.water = water;
    // acqua vera (qualità alta): riflette cielo, alberi e auto, con le onde che si muovono
    const flat = shape(1);
    flat.rotateX(Math.PI / 2); // Water vuole la forma nel piano verticale e la gira da sé
    const hi = new Water(flat, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: waterNormals(),
      sunDirection: new THREE.Vector3(...this.time.sunDir).normalize(),
      sunColor: this.night ? 0x8899cc : 0xffffff,
      waterColor: this.night ? 0x061426 : 0x1d5c86,
      distortionScale: 2.2,
      fog: true,
      alpha: 1
    });
    hi.rotation.x = -Math.PI / 2;
    hi.position.set(best.x, 0.035, best.z);
    hi.material.uniforms.size.value = 3;
    S.add(hi);
    this.waterHi = hi;
    const wq = QUALITY[this.quality].water;
    hi.visible = wq;
    water.visible = !wq;
    // ninfee
    const lily = new THREE.MeshStandardMaterial({ color: 0x3f8a3a, roughness: 0.6 });
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28,
        d = R * (0.3 + r() * 0.5),
        l = new THREE.Mesh(new THREE.CircleGeometry(0.28 + r() * 0.15, 12, 0.4, 5.6), lily);
      l.rotation.x = -Math.PI / 2;
      l.rotation.z = r() * 6;
      l.position.set(best.x + Math.cos(a) * d, 0.04, best.z + Math.sin(a) * d);
      S.add(l);
    }
    take(best.x, best.z, R * 1.25);
  },
  // prato di fili d'erba al vento, a ciuffi, lontano da pista, laghetto e costruzioni
  grassField(t, S, taken, r) {
    const bb = t.bbox,
      pts = [],
      MAX = 14000;
    const blocked = (x, z) => taken.some(o => Math.hypot(o.x - x, o.z - z) < o.r * 0.9);
    for (let i = 0; i < 9000 && pts.length < MAX; i++) {
      const x = bb.minX - 18 + r() * (bb.maxX - bb.minX + 36),
        z = bb.minY - 18 + r() * (bb.maxY - bb.minY + 36),
        p = { x, y: z };
      if (inTrack(t, p) || clearance(t, p, 2) < 1.3 || blocked(x, z)) continue;
      const n = 6 + Math.floor(r() * 8);
      for (let k = 0; k < n && pts.length < MAX; k++)
        pts.push({
          x: x + (r() - 0.5) * 1.2,
          z: z + (r() - 0.5) * 1.2,
          s: 0.6 + r() * 0.8,
          rot: r() * 6.28,
          lean: (r() - 0.5) * 0.4,
          tint: r()
        });
    }
    // un filo: lama sottile che si stringe verso la punta, scura alla base e chiara in cima
    const geo = new THREE.BufferGeometry(),
      w = 0.035,
      h = 0.42;
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-w, 0, 0, w, 0, 0, -w * 0.6, h * 0.5, 0, w * 0.6, h * 0.5, 0, 0, h, 0],
        3
      )
    );
    const dark = [0.16, 0.32, 0.1],
      mid = [0.3, 0.52, 0.18],
      tip = [0.55, 0.72, 0.3];
    geo.setAttribute(
      'color',
      new THREE.Float32BufferAttribute([...dark, ...dark, ...mid, ...mid, ...tip], 3)
    );
    geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    geo.computeVertexNormals();
    const mat = grassMaterial(),
      im = new THREE.InstancedMesh(geo, mat, Math.max(1, pts.length));
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3(),
      col = new THREE.Color();
    pts.forEach((u, i) => {
      e.set(u.lean, u.rot, u.lean * 0.5);
      m4.compose(p.set(u.x, 0, u.z), q.setFromEuler(e), s.set(u.s, u.s * (0.8 + u.tint * 0.6), u.s));
      im.setMatrixAt(i, m4);
      im.setColorAt(i, col.setHSL(0.22 + u.tint * 0.08, 0.35, 0.85 + u.tint * 0.3));
    });
    im.frustumCulled = false;
    im.receiveShadow = true;
    im.userData.max = pts.length;
    im.count = Math.round(pts.length * QUALITY[this.quality].grass);
    S.add(im);
    this.grass = im;
    this.grassMat = mat;
  },
  // ciuffi d'erba alta dietro le barriere
  tufts(t, S, free, r) {
    const pts = [],
      gwo = this.gravelW.get(t.outer) || [];
    for (let i = 0; i < 4000 && pts.length < 600; i++) {
      const k = Math.floor(r() * t.outer.length),
        p = t.outer[k],
        back = 0.55 + (gwo[k] || 0) + 0.3;
      const ang = r() * Math.PI * 2,
        d = back + r() * 3,
        x = p.x + Math.cos(ang) * d,
        z = p.y + Math.sin(ang) * d;
      if (free(x, z, 0.1, back - 0.1)) pts.push({ x, z, s: 0.6 + r() * 0.7, tint: r(), rot: r() * 6 });
    }
    const im = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.05, 0.4, 4),
      new THREE.MeshStandardMaterial({ roughness: 0.9 }),
      Math.max(1, pts.length * 3)
    );
    im.count = pts.length * 3;
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3(),
      col = new THREE.Color();
    pts.forEach((u, i) => {
      for (let k = 0; k < 3; k++) {
        e.set((k - 1) * 0.35, u.rot + k * 2.1, (k - 1) * 0.25);
        m4.compose(p.set(u.x + (k - 1) * 0.06, 0.18 * u.s, u.z), q.setFromEuler(e), s.setScalar(u.s));
        im.setMatrixAt(i * 3 + k, m4);
        im.setColorAt(i * 3 + k, col.setHSL(0.25 + u.tint * 0.07, 0.55, 0.28 + u.tint * 0.12));
      }
    });
    S.add(im);
  },
  // lampioni accesi di notte lungo il bordo esterno, con la luce che cade sull'asfalto
  lamps(t, S, taken) {
    const onor = inwardNormals(t.outer, true),
      gwo = this.gravelW.get(t.outer) || [];
    const glow = texCanvas(128, 128, g => {
      const l = g.createRadialGradient(64, 64, 2, 64, 64, 62);
      l.addColorStop(0, 'rgba(255,214,140,.55)');
      l.addColorStop(0.5, 'rgba(255,190,110,.2)');
      l.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = l;
      g.fillRect(0, 0, 128, 128);
    });
    const glowMat = new THREE.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.4 });
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffe6b0,
      emissive: 0xffd28a,
      emissiveIntensity: 2.2
    });
    const step = Math.max(40, Math.round(t.outer.length / 40));
    for (let i = Math.floor(step / 2); i < t.outer.length; i += step) {
      const p = t.outer[i],
        nn = onor[i],
        d = 0.55 + (gwo[i] || 0) + 0.35;
      const x = p.x - nn.x * d,
        z = p.y - nn.y * d;
      if (taken.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.4)) continue;
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3, 8), postMat);
      post.position.y = 1.5;
      post.castShadow = true;
      g.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.05), postMat);
      arm.position.set(0.45, 2.95, 0);
      g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.16), headMat);
      head.position.set(0.85, 2.9, 0);
      g.add(head);
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(-nn.y, nn.x); // il braccio punta verso la pista
      S.add(g);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), glowMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x + nn.x * 1.6, 0.06, z + nn.y * 1.6);
      pool.renderOrder = 3;
      S.add(pool);
      taken.push({ x, z, r: 0.5 });
    }
  },
  // addobbi: tribuna con pubblico, box, alberi, persone, ruota panoramica. Sempre uguali per la stessa pista.
  decor(t) {
    const S = this.scene,
      r = rng(hashTrack(t)),
      taken = [];
    const free = (x, z, rad, minClear) => {
      const p = { x, y: z };
      if (inTrack(t, p) || clearance(t, p) < minClear + rad) return false;
      return !taken.some(o => Math.hypot(o.x - x, o.z - z) < o.r + rad);
    };
    const take = (x, z, rad) => taken.push({ x, z, r: rad });
    const pc = [0xef4444, 0xf59e0b, 0x3b82f6, 0xa855f7, 0x10b981, 0xec4899, 0xffffff, 0x0ea5e9];
    const f = t.finish,
      m4 = new THREE.Matrix4(),
      col = new THREE.Color();
    const people = [];

    const gwo = this.gravelW.get(t.outer) || [];
    const no = t.outer.length;

    // tribune e gradoni: fuori dal bordo esterno, paralleli al bordo, con il fronte verso la pista
    const arc = [0];
    for (let k = 1; k <= no; k++)
      arc.push(
        arc[k - 1] + Math.hypot(t.outer[k % no].x - t.outer[k - 1].x, t.outer[k % no].y - t.outer[k - 1].y)
      );
    const perim = arc[no];
    const standAt = (p, k, L, D) => {
      const a = t.outer[(k - 2 + no) % no],
        b = t.outer[(k + 2) % no];
      const tl = Math.hypot(b.x - a.x, b.y - a.y) || 1,
        ux = (b.x - a.x) / tl,
        uz = (b.y - a.y) / tl;
      for (const sgn of [1, -1]) {
        const nx = -uz * sgn,
          nz = ux * sgn;
        if (pointInPoly({ x: p.x + nx * 1.2, y: p.y + nz * 1.2 }, t.outer)) continue; // solo verso fuori
        const minC = 1.6 + (gwo[k] || 0);
        for (let off = minC + D / 2; off < minC + D / 2 + 7; off += 0.7) {
          const x = p.x + nx * off,
            z = p.y + nz * off;
          let ok = true;
          // tutta l'area, compreso lo spazio dietro per le bandiere, deve essere libera
          for (let u = -L / 2; u <= L / 2 + 1e-6 && ok; u += L / 8)
            for (let v = -D / 2; v <= D / 2 + 1.7 && ok; v += 0.8) {
              const px = x + ux * u + nx * v,
                pz = z + uz * u + nz * v,
                q = { x: px, y: pz };
              if (pointInPoly(q, t.outer) || clearance(t, q) < minC) ok = false;
              else if (taken.some(o => Math.hypot(o.x - px, o.z - pz) < o.r + 0.3)) ok = false;
            }
          if (ok) return { x, z, nx, nz, ux, uz };
        }
      }
      return null;
    };
    const standKs = [];
    const putStand = (p, k, roof, L, rows, mainFan) => {
      const D = rows * 0.6,
        s = standAt(p, k, L, D);
      if (!s) return false;
      const g = this.stand(L, rows, roof, r, pc, mainFan);
      g.position.set(s.x, 0, s.z);
      g.rotation.y = Math.atan2(s.nx, s.nz); // il retro (+z) va verso fuori
      S.add(g);
      g.updateMatrixWorld();
      for (const v of g.userData.seats) {
        const w = v.applyMatrix4(g.matrixWorld);
        people.push([w.x, w.y, w.z]);
      }
      const half = Math.max(1, Math.round(L / 3));
      for (let j = -half; j <= half; j++) {
        const u = (j / half) * (L / 2 - 0.5);
        take(s.x + s.ux * u + s.nx * 0.5, s.z + s.uz * u + s.nz * 0.5, D / 2 + 1.3);
      }
      standKs.push(k);
      return true;
    };
    // la tribuna principale: accanto alla linea
    {
      const k = f.outerSeg,
        a = t.outer[k];
      const ex = Math.hypot(f.a.x - a.x, f.a.y - a.y) < Math.hypot(f.b.x - a.x, f.b.y - a.y) ? f.a : f.b;
      let done = putStand(ex, k, true, 10, 4, true);
      for (let d = 2; d <= 12 && !done; d += 2)
        for (const s of [1, -1]) {
          const kk = (k + s * d + no) % no;
          if (!done) done = putStand(t.outer[kk], kk, true, 10, 4, true);
        }
    }
    // altre tribune (3 in tutto) e, se la pista è grande, qualcuna in più e i gradoni
    const wantRoof = 2 + (perim > 170 ? 1 : 0) + (perim > 300 ? 1 : 0);
    const wantSteps = perim > 110 ? Math.min(3, 1 + Math.floor((perim - 110) / 130)) : 0;
    const kinds = [];
    for (let i = 0; i < Math.max(wantRoof, wantSteps); i++) {
      if (i < wantRoof) kinds.push(true);
      if (i < wantSteps) kinds.push(false);
    }
    const gap = (perim / (kinds.length + 2)) * 0.7;
    for (const roof of kinds) {
      for (let tries = 0; tries < 160; tries++) {
        const k = Math.floor(r() * no);
        if (
          standKs.some(j => {
            const d = Math.abs(arc[j] - arc[k]);
            return Math.min(d, perim - d) < gap;
          })
        )
          continue;
        const L = roof ? 8 + Math.floor(r() * 3) * 2 : 10 + Math.floor(r() * 4) * 2,
          rows = roof ? 4 + Math.floor(r() * 2) : 5 + Math.floor(r() * 2);
        if (putStand(t.outer[k], k, roof, L, rows, false)) break;
      }
    }

    // corsia box e box: dentro il bordo interno, lungo la linea di partenza
    if (!this.pitLane(t, S, take, r)) this.oneBox(t, S, take, free, r);

    // ponti sopra la pista, ognuno con il suo sponsor
    this.bridges(t, S, taken, take);
    // cartelloni degli sponsor anni '80, fitti lungo tutta la pista, fuori e dentro
    this.sponsorBoards(t, S, taken);

    this.water = null;
    this.pond(t, S, taken, take, r);

    // bandiere sulla linea, dal lato del bordo esterno
    const oe =
      Math.hypot(f.a.x - t.outer[f.outerSeg].x, f.a.y - t.outer[f.outerSeg].y) <
      Math.hypot(f.b.x - t.outer[f.outerSeg].x, f.b.y - t.outer[f.outerSeg].y)
        ? f.a
        : f.b;
    const ie2 = oe === f.a ? f.b : f.a,
      fl = Math.hypot(oe.x - ie2.x, oe.y - ie2.y),
      ox = (oe.x - ie2.x) / fl,
      oz = (oe.y - ie2.y) / fl;
    const checker = texCanvas(64, 40, c => {
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 5; j++) {
          c.fillStyle = (i + j) % 2 ? '#fff' : '#111';
          c.fillRect(i * 8, j * 8, 8, 8);
        }
    });
    const brand = texCanvas(128, 80, c => {
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 128, 80);
      c.fillStyle = '#111827';
      c.font = 'bold 22px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BINOTTO', 64, 30);
      c.fillText('LAND', 64, 54);
    });
    // le aste stanno in fila parallela alla pista, così un telo non tocca l'asta vicina
    [
      [-1.8, checker],
      [0, brand],
      [1.8, checker]
    ].forEach(([s, tex]) => {
      const x = oe.x + ox * 2.0 - oz * s,
        z = oe.y + oz * 2.0 + ox * s;
      if (!pointInPoly({ x, y: z }, t.outer) && clearance(t, { x, y: z }) > 0.9) {
        this.flag(x, z, 3.4, tex, Math.atan2(-oz, ox), S);
        take(x, z, 0.5);
      } // il telo va verso l'esterno, lontano dalla pista
    });

    // ruota panoramica: dove c'è più spazio
    const bb = t.bbox;
    let wheel = null;
    for (let i = 0; i < 500 && !wheel; i++) {
      const x = bb.minX - 8 + r() * (bb.maxX - bb.minX + 16),
        z = bb.minY - 8 + r() * (bb.maxY - bb.minY + 16);
      if (free(x, z, 3.4, 3.4)) wheel = { x, z };
    }
    this.wheel = null;
    this.cabins = [];
    if (wheel) {
      S.add(this.ferrisWheel(wheel, r() * Math.PI, pc));
      take(wheel.x, wheel.z, 3.6);
    }

    // alberi: pini a tre piani e latifoglie a ciuffi, con colori un po' diversi uno dall'altro
    const trees = [];
    for (let i = 0; i < 2600 && trees.length < 110; i++) {
      const x = bb.minX - 16 + r() * (bb.maxX - bb.minX + 32),
        z = bb.minY - 16 + r() * (bb.maxY - bb.minY + 32);
      const sc = 0.7 + r() * 0.9;
      if (free(x, z, 0.8 * sc, 3.4)) {
        trees.push({ x, z, sc, kind: r() < 0.5 ? 0 : 1, rot: r() * 6.28, tint: r() });
        take(x, z, 0.8 * sc);
      }
    }
    S.add(this.forest(trees, r));

    // cespugli e fiori nei prati
    const bushes = [],
      flowers = [];
    for (let i = 0; i < 1500 && bushes.length < 120; i++) {
      const x = bb.minX - 12 + r() * (bb.maxX - bb.minX + 24),
        z = bb.minY - 12 + r() * (bb.maxY - bb.minY + 24);
      if (free(x, z, 0.4, 1.6)) {
        bushes.push({ x, z, s: 0.25 + r() * 0.3, tint: r() });
        take(x, z, 0.4);
      }
    }
    for (let i = 0; i < 1500 && flowers.length < 70; i++) {
      const x = bb.minX - 10 + r() * (bb.maxX - bb.minX + 20),
        z = bb.minY - 10 + r() * (bb.maxY - bb.minY + 20);
      if (free(x, z, 0.6, 1.4)) {
        flowers.push({ x, z });
        take(x, z, 0.5);
      }
    }
    S.add(this.shrubs(bushes, flowers, r));

    // pubblico sparso lungo il bordo esterno
    const ground = [];
    for (let i = 0; i < 6000 && ground.length < 380; i++) {
      const k = Math.floor(r() * t.outer.length),
        p = t.outer[k];
      // sempre dietro la barriera (che nelle curve è più lontana per via della sabbia)
      const back = 0.55 + (gwo[k] || 0) + 0.45;
      const ang = r() * Math.PI * 2,
        d = back + r() * 2.5,
        x = p.x + Math.cos(ang) * d,
        z = p.y + Math.sin(ang) * d;
      if (free(x, z, 0.2, back - 0.2)) {
        ground.push([x, 0.32, z]);
        take(x, z, 0.25);
      }
    }
    // qualcuno sventola la bandiera della sua squadra: il telo va lontano dalla pista e non tocca alberi o altre bandiere
    const flagMen = [];
    for (const g of ground) {
      if (flagMen.length >= 14) {
        people.push(g);
        continue;
      }
      const [x, , z] = g,
        c0 = clearance(t, { x, y: z }, 16);
      let best = null;
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2,
          dx = Math.cos(ang),
          dz = Math.sin(ang),
          tip = { x: x + dx * 1.4, y: z + dz * 1.4 };
        const c1 = clearance(t, tip, 16);
        if (!best || c1 > best.c1) best = { dx, dz, c1, tip };
      }
      const ok =
        r() < 0.12 &&
        best.c1 > c0 + 0.8 &&
        !inTrack(t, best.tip) &&
        !flagMen.some(m => Math.hypot(m[0] - x, m[1] - z) < 3.2) &&
        !taken.some(o => o.r > 0.3 && Math.hypot(o.x - best.tip.x, o.z - best.tip.y) < o.r + 0.4);
      if (!ok) {
        people.push(g);
        continue;
      }
      flagMen.push([x, z]);
      this.fan(
        S,
        x,
        0.06,
        z,
        pc[Math.floor(r() * pc.length)],
        teamFlagTex(TEAMS[flagMen.length % TEAMS.length]),
        Math.atan2(best.dx, best.dz),
        1.7,
        1.15,
        0.72
      );
    }
    S.add(this.crowd(people, r, pc));
    this.tufts(t, S, free, r);
    this.grassField(t, S, taken, r);
    if (this.night) this.lamps(t, S, taken);
  },
  // ---------- alberi, cespugli, fiori ----------
  forest(trees, r) {
    const g = new THREE.Group(),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3(),
      col = new THREE.Color();
    const pines = trees.filter(t => !t.kind),
      leafy = trees.filter(t => t.kind);
    const pineMat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
      leafMat = new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true });
    // pini: tre coni uno sopra l'altro
    const levels = [
      [0.85, 1.1, 0.85],
      [0.66, 0.95, 1.45],
      [0.45, 0.8, 1.98]
    ];
    for (const [rad, h, y0] of levels) {
      const im = new THREE.InstancedMesh(
        new THREE.ConeGeometry(rad, h, 9),
        pineMat,
        Math.max(1, pines.length)
      );
      im.count = pines.length;
      pines.forEach((t, i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
        m4.compose(p.set(t.x, y0 * t.sc, t.z), q, s.setScalar(t.sc));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, col.setHSL(0.33 + t.tint * 0.06, 0.45, 0.2 + t.tint * 0.08));
      });
      im.castShadow = im.receiveShadow = true;
      g.add(im);
    }
    // latifoglie: tre palle di foglie per albero
    const blobs = [
      [0, 1.55, 0, 0.8],
      [0.45, 1.3, 0.2, 0.55],
      [-0.35, 1.35, -0.3, 0.6]
    ];
    const im = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      leafMat,
      Math.max(1, leafy.length * 3)
    );
    im.count = leafy.length * 3;
    leafy.forEach((t, i) =>
      blobs.forEach(([dx, dy, dz, rr], k) => {
        const c = Math.cos(t.rot),
          sn = Math.sin(t.rot);
        m4.compose(
          p.set(t.x + (dx * c - dz * sn) * t.sc, dy * t.sc, t.z + (dx * sn + dz * c) * t.sc),
          q.identity(),
          s.setScalar(rr * t.sc)
        );
        im.setMatrixAt(i * 3 + k, m4);
        im.setColorAt(i * 3 + k, col.setHSL(0.24 + t.tint * 0.1, 0.5, 0.3 + t.tint * 0.1 + k * 0.02));
      })
    );
    im.castShadow = im.receiveShadow = true;
    g.add(im);
    const tr = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.09, 0.14, 1, 7),
      new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.95 }),
      Math.max(1, trees.length)
    );
    tr.count = trees.length;
    trees.forEach((t, i) => {
      m4.compose(p.set(t.x, 0.45 * t.sc, t.z), q.identity(), s.set(t.sc, t.sc * 0.9, t.sc));
      tr.setMatrixAt(i, m4);
    });
    tr.castShadow = true;
    g.add(tr);
    return g;
  },
  shrubs(bushes, flowers, r) {
    const g = new THREE.Group(),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3(),
      col = new THREE.Color();
    const bm = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
      Math.max(1, bushes.length * 2)
    );
    bm.count = bushes.length * 2;
    bushes.forEach((b, i) => {
      for (let k = 0; k < 2; k++) {
        m4.compose(
          p.set(b.x + (k ? 0.22 : -0.1) * b.s * 2, b.s * 0.7, b.z + (k ? -0.12 : 0.1) * b.s * 2),
          q.identity(),
          s.set(b.s * (k ? 0.8 : 1), b.s * 0.75, b.s * (k ? 0.8 : 1))
        );
        bm.setMatrixAt(i * 2 + k, m4);
        bm.setColorAt(i * 2 + k, col.setHSL(0.28 + b.tint * 0.08, 0.5, 0.26 + b.tint * 0.08));
      }
    });
    bm.castShadow = bm.receiveShadow = true;
    g.add(bm);
    // fiori: macchie di petali colorati
    const fc = [0xfacc15, 0xf472b6, 0xffffff, 0xa78bfa, 0xf87171, 0x60a5fa];
    const per = 9,
      fm = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.05, 6, 4),
        new THREE.MeshStandardMaterial({ roughness: 0.6 }),
        Math.max(1, flowers.length * per)
      );
    fm.count = flowers.length * per;
    flowers.forEach((f, i) => {
      const c = fc[Math.floor(r() * fc.length)];
      for (let k = 0; k < per; k++) {
        m4.compose(
          p.set(f.x + (r() - 0.5) * 0.9, 0.06, f.z + (r() - 0.5) * 0.9),
          q.identity(),
          s.setScalar(0.8 + r() * 0.6)
        );
        fm.setMatrixAt(i * per + k, m4);
        fm.setColorAt(i * per + k, col.set(c));
      }
    });
    g.add(fm);
    return g;
  },
  // ---------- ruota panoramica ----------
  ferrisWheel(at, yaw, pc) {
    const g = new THREE.Group(),
      steel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.7, roughness: 0.28 });
    const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.4 });
    const R = 2.8,
      H = 3.6,
      rot = new THREE.Group();
    for (const zz of [-0.32, 0.32]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 8, 64), steel);
      rim.position.z = zz;
      rot.add(rim);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.04, 6, 48), red);
      inner.position.z = zz;
      rot.add(inner);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 16), red);
    hub.rotation.x = Math.PI / 2;
    rot.add(hub);
    const bulbs = new THREE.MeshStandardMaterial({
      color: 0xfff1b8,
      emissive: 0xffd36b,
      emissiveIntensity: this.night ? 2.5 : 0.25
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      for (const zz of [-0.32, 0.32]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, R, 0.035), steel);
        sp.position.set((c * R) / 2, (s * R) / 2, zz);
        sp.rotation.z = a - Math.PI / 2;
        rot.add(sp);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), bulbs);
        b.position.set(c * R, s * R, zz * 1.25);
        rot.add(b);
      }
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.7), steel);
      tie.position.set(c * R, s * R, 0);
      rot.add(tie);
    }
    // cabine appese: restano dritte mentre la ruota gira
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2,
        cab = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.36, 0.5),
        new THREE.MeshStandardMaterial({ color: pc[i % pc.length], roughness: 0.5 })
      );
      body.position.y = -0.32;
      body.castShadow = true;
      cab.add(body);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.34, 0.18, 4),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      roof.position.y = -0.06;
      roof.rotation.y = Math.PI / 4;
      cab.add(roof);
      const hang = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), steel);
      hang.position.y = 0.03;
      cab.add(hang);
      cab.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      rot.add(cab);
      this.cabins.push(cab);
    }
    rot.position.y = H;
    g.add(rot);
    // gambe ad A e basamento
    for (const zz of [-0.55, 0.55])
      for (const k of [-1, 1]) {
        const lg = new THREE.Mesh(new THREE.BoxGeometry(0.12, H / Math.cos(0.3) + 0.2, 0.12), steel);
        lg.position.set((k * Math.tan(0.3) * H) / 2, H / 2, zz);
        lg.rotation.z = k * 0.3;
        lg.castShadow = true;
        g.add(lg);
      }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), steel);
    axle.rotation.x = Math.PI / 2;
    axle.position.y = H;
    g.add(axle);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.16, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 })
    );
    base.position.y = 0.08;
    base.receiveShadow = true;
    g.add(base);
    const booth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.6), red);
    booth.position.set(1.4, 0.45, 0.6);
    booth.castShadow = true;
    g.add(booth);
    g.position.set(at.x, 0, at.z);
    g.rotation.y = yaw;
    this.wheel = rot;
    return g;
  }
};
