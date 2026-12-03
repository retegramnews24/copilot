// Metodi di Race3D (scena 3D di F1 on paper!): pista. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import * as THREE from 'three';
import {
  texCanvas,
  rng,
  SPONSORS,
  hashTrack,
  inwardNormals,
  bends,
  sponsorTex
} from './scene-texture.js?v=13d66fae64';
import { inTrack, clearance } from './rules.js?v=fc2a02bb4a';

export const pistaMethods = {
  kerb(poly, nor, bend) {
    const pos = [],
      col = [],
      n = poly.length,
      red = new THREE.Color(0xd92b2b),
      white = new THREE.Color(0xf5f5f5),
      line = new THREE.Color(0xf1f1f1);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = poly[i],
        b = poly[j],
        na = nor[i],
        nb = nor[j];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ka = bend[i].tight,
        kb = bend[j].tight,
        on = (ka + kb) / 2 > 0.25;
      const wa = 0.12 + 0.36 * ka,
        wb = 0.12 + 0.36 * kb,
        ha = 0.036 + 0.04 * ka,
        hb = 0.036 + 0.04 * kb;
      const c = on ? (Math.floor(acc / 0.9) % 2 ? red : white) : line;
      acc += len;
      const A = [a.x, ha, a.y],
        B = [b.x, hb, b.y],
        A2 = [a.x + na.x * wa, 0.034, a.y + na.y * wa],
        B2 = [b.x + nb.x * wb, 0.034, b.y + nb.y * wb];
      pos.push(...A, ...B, ...A2, ...A2, ...B, ...B2);
      // fianco verso l'esterno
      pos.push(a.x, 0.02, a.y, b.x, 0.02, b.y, ...A, ...A, b.x, 0.02, b.y, ...B);
      for (let k = 0; k < 12; k++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })
    );
    m.receiveShadow = true;
    return m;
  },
  // via di fuga in sabbia, fuori dal bordo esterno nelle curve
  gravel(poly, nor, gw) {
    const pos = [],
      uv = [],
      n = poly.length;
    const tex = texCanvas(128, 128, g => {
      g.fillStyle = '#d9c38f';
      g.fillRect(0, 0, 128, 128);
      const r = rng(17);
      for (let i = 0; i < 1600; i++) {
        const v = r();
        g.fillStyle = v < 0.5 ? 'rgba(150,120,70,.35)' : 'rgba(255,240,200,.4)';
        g.fillRect(r() * 128, r() * 128, 1.6, 1.6);
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (gw[i] < 0.05 && gw[j] < 0.05) continue;
      const a = poly[i],
        b = poly[j];
      const P = (p, nn, d) => [p.x - nn.x * d, 0.014, p.y - nn.y * d];
      const A = P(a, nor[i], 0.05),
        B = P(b, nor[j], 0.05),
        A2 = P(a, nor[i], 0.3 + gw[i]),
        B2 = P(b, nor[j], 0.3 + gw[j]);
      pos.push(...A, ...B, ...A2, ...A2, ...B, ...B2);
      for (const q of [A, B, A2, A2, B, B2]) uv.push(q[0] / 3, q[2] / 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide })
    );
    m.receiveShadow = true;
    return m;
  },
  barrier(poly, nor, gw, gap) {
    const pos = [],
      n = poly.length,
      h = 0.45;
    for (let i = 0; i < n; i++) {
      if (gap && (gap.has(i) || gap.has((i + 1) % n))) continue;
      const j = (i + 1) % n,
        a = poly[i],
        b = poly[j],
        oa = 0.55 + gw[i],
        ob = 0.55 + gw[j];
      const ax = a.x - nor[i].x * oa,
        az = a.y - nor[i].y * oa,
        bx = b.x - nor[j].x * ob,
        bz = b.y - nor[j].y * ob;
      pos.push(ax, 0, az, bx, 0, bz, ax, h, az, ax, h, az, bx, 0, bz, bx, h, bz);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        color: 0xcfd6de,
        roughness: 0.5,
        metalness: 0.3,
        side: THREE.DoubleSide
      })
    );
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  },
  // ---------- cartelloni degli sponsor ----------
  // come nei circuiti degli anni '80: non tutti in fila lungo la pista.
  // Nelle curve stanno di traverso, rivolti verso le auto che arrivano; sui rettilinei alcuni sono più indietro,
  // alcuni di sbieco e alcuni in alto su un'impalcatura. Sulle barriere, striscioni solo a tratti.
  sponsorBoards(t, S, taken) {
    const geo = new THREE.BoxGeometry(2.6, 0.62, 0.07),
      postGeo = new THREE.BoxGeometry(0.06, 1, 0.06);
    const back = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.8 }),
      postMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.5, roughness: 0.4 });
    const mats = SPONSORS.map(s => new THREE.MeshStandardMaterial({ map: sponsorTex(s), roughness: 0.55 }));
    const R = rng(hashTrack(t) + 7);
    let k = 0;
    const board = (x, z, yaw, high) => {
      const g = new THREE.Group(),
        m = mats[k++ % mats.length],
        h = high ? 2.4 : 0.35;
      const panel = new THREE.Mesh(geo, [back, back, back, back, m, m]);
      panel.position.y = h + 0.31;
      panel.castShadow = true;
      panel.receiveShadow = true;
      g.add(panel);
      for (const s of [-1.15, 1.15])
        for (const dz of high ? [-0.35, 0.35] : [0]) {
          const post = new THREE.Mesh(postGeo, postMat);
          post.scale.y = h + 0.1;
          post.position.set(s, (h + 0.1) / 2, dz);
          g.add(post);
        }
      if (high)
        for (const s of [-1.15, 1.15]) {
          const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.0), postMat);
          br.position.set(s, h * 0.5, 0);
          br.rotation.x = 0.9;
          g.add(br);
        }
      g.position.set(x, 0, z);
      g.rotation.y = yaw;
      S.add(g);
      taken.push({ x, z, r: 1.4, board: true });
    };
    const free = (x, z, d) =>
      !inTrack(t, { x, y: z }) &&
      clearance(t, { x, y: z }, 3) >= d - 0.4 &&
      !taken.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.3);
    // direzione di gara lungo un bordo, nel punto i
    const along = (poly, sign, i) => {
      const n = poly.length,
        a = poly[(i - 2 + n) % n],
        b = poly[(i + 2) % n],
        l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: ((b.x - a.x) / l) * sign, y: ((b.y - a.y) / l) * sign };
    };
    const faceYaw = f => Math.atan2(f.x, f.y); // la faccia stampata guarda nella direzione f
    const tanYaw = d => -Math.atan2(d.y, d.x); // cartellone parallelo alla direzione d

    const O = t.outer,
      no = inwardNormals(O, true),
      bo = bends(O),
      gwo = this.gravelW.get(O) || [],
      n = O.length,
      so = t.outerSign;
    // 1) curve: all'entrata, sul lato esterno, di traverso verso chi arriva
    for (let s = 0; s < n; s++) {
      const i = (so > 0 ? s : n - s) % n,
        prev = (i - so + n) % n;
      if (!(bo[i].tight > 0.55 && bo[prev].tight <= 0.55)) continue;
      const j = (i + so * 6 + n) % n,
        d = 0.55 + (gwo[j] || 0) + 1.6,
        x = O[j].x - no[j].x * d,
        z = O[j].y - no[j].y * d;
      const come = along(O, so, (i - so * 8 + n) % n);
      if (free(x, z, d)) board(x, z, faceYaw({ x: -come.x, y: -come.y }), R() < 0.3);
    }
    // 2) rettilinei: uno ogni 7 caselle circa, ogni volta in modo diverso
    for (let i = 0; i < n; i += 14) {
      if (bo[i].tight > 0.1) continue;
      const style = R(),
        dir = along(O, so, i);
      const d = 0.55 + (gwo[i] || 0) + (style < 0.66 ? 1.1 + R() * 2.5 : 1.8 + R() * 1.5);
      const x = O[i].x - no[i].x * d,
        z = O[i].y - no[i].y * d;
      if (!free(x, z, d)) continue;
      if (style < 0.33)
        board(x, z, tanYaw(dir), false); // parallelo, un po' indietro
      else if (style < 0.66)
        board(x, z, tanYaw(dir) + (0.35 + R() * 0.3) * (R() < 0.5 ? 1 : -1), false); // di sbieco
      else board(x, z, tanYaw(dir), true); // in alto sull'impalcatura
    }
    // 3) dentro il campo: pochi, di sbieco verso chi arriva
    const I = t.inner,
      ni = inwardNormals(I, false),
      si = t.innerSign;
    for (let i = 10; i < I.length; i += 22) {
      const d = 1.4 + R() * 2,
        x = I[i].x - ni[i].x * d,
        z = I[i].y - ni[i].y * d,
        come = along(I, si, i);
      if (free(x, z, d))
        board(
          x,
          z,
          faceYaw({ x: -come.x * 0.7 + ni[i].x * 0.7, y: -come.y * 0.7 + ni[i].y * 0.7 }),
          R() < 0.25
        );
    }
    // striscioni sulle barriere: a tratti (circa 3 su 10)
    this.barrierBanners(O, no, gwo, 3);
    this.barrierBanners(I, ni, [], 7, this.pit ? new Set([...this.pit.rampA, ...this.pit.rampB]) : null);
  },
  // partenza: le luci rosse si accendono una colonna alla volta, poi tutte verdi e via
  startLights(onRed) {
    const M = this.lampMats || [];
    const set = (m, col, em) => {
      m.color.set(col);
      m.emissive.set(em);
    };
    M.forEach(m => set(m, 0x3a0d0d, 0x000000));
    return new Promise(res => {
      let i = 0;
      const step = () => {
        if (i < M.length) {
          set(M[i], 0xff3b3b, 0xff1a1a);
          onRed && onRed(i);
          i++;
          setTimeout(step, 550);
          return;
        }
        setTimeout(() => {
          M.forEach(m => set(m, 0x4ade80, 0x22ff66));
          res();
        }, 650);
      };
      setTimeout(step, 300);
    });
  },
  // ---------- ponti degli sponsor ----------
  // uno ogni 45 caselle di pista circa (da 1 a 5), sui tratti dritti e lontani dalla linea; ogni ponte ha uno sponsor suo
  bridges(t, S, taken, take) {
    const no = inwardNormals(t.outer, true),
      ni = inwardNormals(t.inner, false),
      bo = bends(t.outer),
      n = t.outer.length;
    let per = 0;
    for (let i = 0; i < n; i++) {
      const a = t.outer[i],
        b = t.outer[(i + 1) % n];
      per += Math.hypot(b.x - a.x, b.y - a.y);
    }
    // la metà di prima: uno ogni 90 caselle circa, da 1 a 2
    const count = Math.max(1, Math.floor(Math.min(5, Math.round(per / 45)) / 2));
    const order = [
      'binottoland',
      'binottocorsa',
      'marlboro',
      'shell',
      'tag',
      'elf',
      'camel',
      'parmalat',
      'jps',
      'firestone',
      'rothmans',
      'benetton',
      'barclay',
      'denim'
    ];
    const fm = t.finish,
      k0 = fm.outerSeg,
      used = [];
    const steel = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    for (let b = 0; b < count; b++) {
      // punto di partenza: diviso in parti uguali lungo il giro, poi si cerca lì vicino un tratto dritto
      let best = -1,
        bestS = Infinity;
      const want = (k0 + Math.round(((b + 0.5) / count) * n)) % n;
      for (let d = -20; d <= 20; d++) {
        const i = (want + d + n) % n;
        if (bo[i].tight > 0.1) continue;
        const p = t.outer[i];
        if (Math.hypot(p.x - (fm.a.x + fm.b.x) / 2, p.y - (fm.a.y + fm.b.y) / 2) < 14) continue;
        if (used.some(u => Math.abs(u - i) < 30)) continue;
        if (Math.abs(d) < bestS) {
          bestS = Math.abs(d);
          best = i;
        }
      }
      if (best < 0) continue;
      // dall'altra parte della pista: il punto del bordo interno più vicino
      const po = t.outer[best];
      let j = 0,
        dj = Infinity;
      t.inner.forEach((q, k) => {
        const d = Math.hypot(q.x - po.x, q.y - po.y);
        if (d < dj) {
          dj = d;
          j = k;
        }
      });
      if (dj > 40) continue;
      const pi = t.inner[j];
      const A = { x: po.x - no[best].x * 1.4, y: po.y - no[best].y * 1.4 },
        B = { x: pi.x - ni[j].x * 1.4, y: pi.y - ni[j].y * 1.4 };
      if (
        inTrack(t, A) ||
        inTrack(t, B) ||
        taken.some(
          o => Math.hypot(o.x - A.x, o.z - A.y) < o.r + 0.6 || Math.hypot(o.x - B.x, o.z - B.y) < o.r + 0.6
        )
      )
        continue;
      used.push(best);
      const brand = order[b % order.length],
        len = Math.hypot(B.x - A.x, B.y - A.y);
      const g = new THREE.Group(),
        H = 3.6;
      for (const P of [A, B])
        for (const s of [-0.45, 0.45]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.22), steel);
          leg.position.set(0, H / 2, s);
          leg.castShadow = true;
          const holder = new THREE.Group();
          holder.add(leg);
          holder.position.set(P === A ? -len / 2 : len / 2, 0, 0);
          g.add(holder);
        }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 0.25, 1.1), dark);
      beam.position.y = H + 0.05;
      beam.castShadow = true;
      g.add(beam);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 0.06, 1.1), steel);
      rail.position.y = H + 1.55;
      g.add(rail);
      // pannello dello sponsor sui due lati: un solo marchio, allargato su tutta la lunghezza del ponte
      const face = new THREE.MeshStandardMaterial({ map: sponsorTex(brand), roughness: 0.5 });
      const panel = new THREE.Mesh(new THREE.BoxGeometry(len + 0.6, 1.35, 0.9), [
        dark,
        dark,
        dark,
        dark,
        face,
        face
      ]);
      panel.position.y = H + 0.85;
      panel.castShadow = true;
      g.add(panel);
      g.position.set((A.x + B.x) / 2, 0, (A.y + B.y) / 2);
      g.rotation.y = -Math.atan2(B.y - A.y, B.x - A.x);
      S.add(g);
      take(A.x, A.y, 1);
      take(B.x, B.y, 1);
    }
  },
  barrierBanners(poly, nor, gw, start, gap) {
    const n = poly.length,
      L = 2.7,
      mats = SPONSORS.map(s => new THREE.MeshStandardMaterial({ map: sponsorTex(s), roughness: 0.6 }));
    const geo = new THREE.PlaneGeometry(L - 0.1, 0.36);
    let acc = 0,
      k = start,
      i0 = 0;
    for (let i = 1; i <= n; i++) {
      const a = poly[(i - 1) % n],
        b = poly[i % n];
      acc += Math.hypot(b.x - a.x, b.y - a.y);
      if (acc < L) continue;
      // a tratti: tre striscioni sì, sette no
      if ((k - start) % 10 >= 3 || (gap && (gap.has(i0 % n) || gap.has(i % n)))) {
        k++;
        acc = 0;
        i0 = i;
        continue;
      }
      // striscione tra il punto i0 e il punto i, appoggiato alla faccia della barriera
      const pa = poly[i0 % n],
        pb = poly[i % n],
        na = nor[i0 % n],
        nb = nor[i % n];
      const oa = 0.55 + (gw[i0 % n] || 0) - 0.03,
        ob = 0.55 + (gw[i % n] || 0) - 0.03;
      const ax = pa.x - na.x * oa,
        az = pa.y - na.y * oa,
        bx = pb.x - nb.x * ob,
        bz = pb.y - nb.y * ob;
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2,
        len = Math.hypot(bx - ax, bz - az);
      const nx = (na.x + nb.x) / 2,
        nz = (na.y + nb.y) / 2;
      const m = new THREE.Mesh(
        len > L * 1.4 ? new THREE.PlaneGeometry(len - 0.1, 0.36) : geo,
        mats[k++ % mats.length]
      );
      m.position.set(mx, 0.24, mz);
      m.rotation.y = Math.atan2(nx, nz); // la faccia stampata guarda la pista (così la scritta si legge sempre dritta)
      m.receiveShadow = true;
      this.scene.add(m);
      acc = 0;
      i0 = i;
    }
  }
};
