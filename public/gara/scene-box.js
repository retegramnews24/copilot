// Metodi di Race3D (scena 3D di F1 on paper!): box. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import { inwardNormals, PIT, texCanvas } from './scene-texture.js?v=13d66fae64';
import { pointInPoly, clearance } from './rules.js?v=fc2a02bb4a';
import * as THREE from 'three';

export const boxMethods = {
  // ---------- corsia box ----------
  // muretto, corsia d'asfalto e una fila di box colorati, che seguono il bordo interno vicino alla linea
  // dove sta la corsia box: tratto del bordo interno attorno alla linea, più le due rampe di ingresso e uscita
  // (serve prima di costruire le barriere, per lasciare l'apertura dove la corsia si collega alla pista)
  pitRange(t) {
    const n = t.inner.length,
      k0 = t.finish.innerSeg,
      nor = inwardNormals(t.inner, false);
    const fits = (k, ds) => {
      const p = t.inner[(k + n) % n],
        m = nor[(k + n) % n];
      return ds.every(d => {
        const q = { x: p.x - m.x * d, y: p.y - m.y * d };
        return pointInPoly(q, t.inner) && clearance(t, q, 8) >= d - 0.4;
      });
    };
    const ok = k => fits(k, [PIT.wall, PIT.lane1, PIT.g1]);
    // tratto valido più lungo attorno alla linea (al massimo 14 caselle per parte)
    if (!ok(k0)) return null;
    let a = k0,
      b = k0;
    while (b - k0 < 28 && ok(b + 1)) b++;
    while (k0 - a < 28 && ok(a - 1)) a--;
    if (b - a < 20) return null;
    const idx = [];
    for (let k = a; k <= b; k++) idx.push((k + n) % n);
    // rampe: dalla fine della corsia la striscia d'asfalto scende fino al bordo della pista, in 6 caselle
    const ramp = (from, dir) => {
      const out = [];
      for (let j = 0; j <= 12; j++) {
        const k = (from + dir * j + n * 4) % n;
        if (!fits(k, [PIT.lane1 * (1 - j / 12) + 0.5])) return [];
        out.push(k);
      }
      return out;
    };
    return { idx, rampA: ramp(a, -1), rampB: ramp(b, 1) };
  },
  pitLane(t, S, take, r) {
    const nor = inwardNormals(t.inner, false),
      OFF = PIT,
      pr = this.pit;
    if (!pr) return false;
    const idx = pr.idx;
    const P = (k, d, y = 0) => {
      const p = t.inner[k],
        m = nor[k];
      return [p.x - m.x * d, y, p.y - m.y * d];
    };
    // rampe di ingresso e uscita: solo figurative, le auto non le usano
    const rampMat = new THREE.MeshStandardMaterial({
      color: 0x4b5058,
      roughness: 0.9,
      side: THREE.DoubleSide
    });
    for (const ramp of [pr.rampA, pr.rampB]) {
      if (ramp.length < 2) continue;
      const pos = [],
        band = j => {
          const q = j / (ramp.length - 1),
            d0 = OFF.lane0 * (1 - q),
            w = (OFF.lane1 - OFF.lane0) * (1 - 0.25 * q);
          return [d0 - 0.1, d0 + w + 0.1];
        };
      for (let j = 0; j < ramp.length - 1; j++) {
        const [a0, a1] = band(j),
          [b0, b1] = band(j + 1),
          k = ramp[j],
          l = ramp[j + 1];
        const A = P(k, a0, 0.023),
          B = P(l, b0, 0.023),
          C = P(k, a1, 0.023),
          D = P(l, b1, 0.023);
        pos.push(...A, ...B, ...C, ...C, ...B, ...D);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, rampMat);
      m.receiveShadow = true;
      S.add(m);
      for (let j = 0; j < ramp.length; j += 3) {
        const c = P(ramp[j], (band(j)[0] + band(j)[1]) / 2);
        take(c[0], c[2], 1.4);
      }
    }
    const strip = (d0, d1, y, mat, yTop) => {
      const pos = [];
      for (let i = 0; i < idx.length - 1; i++) {
        const k = idx[i],
          j = idx[i + 1];
        const A = P(k, d0, y),
          B = P(j, d0, y),
          C = P(k, d1, yTop ?? y),
          D = P(j, d1, yTop ?? y);
        pos.push(...A, ...B, ...C, ...C, ...B, ...D);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      return m;
    };
    const conc = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.85, side: THREE.DoubleSide });
    const lane = new THREE.MeshStandardMaterial({ color: 0x4b5058, roughness: 0.9, side: THREE.DoubleSide });
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, side: THREE.DoubleSide });
    // corsia e righe
    S.add(strip(OFF.lane0 - 0.1, OFF.lane1 + 0.1, 0.022, lane));
    S.add(strip(OFF.lane1 - 0.08, OFF.lane1, 0.03, white));
    S.add(
      strip(
        (OFF.lane0 + OFF.lane1) / 2 - 0.04,
        (OFF.lane0 + OFF.lane1) / 2 + 0.04,
        0.03,
        new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
      )
    );
    // muretto con la fascia bianca e rossa in cima
    const p0 = [],
      stripes = [];
    for (let i = 0; i < idx.length - 1; i++) {
      const k = idx[i],
        j = idx[i + 1];
      const A = P(k, OFF.wall, 0),
        B = P(j, OFF.wall, 0),
        A2 = P(k, OFF.wall, 0.55),
        B2 = P(j, OFF.wall, 0.55);
      p0.push(...A, ...B, ...A2, ...A2, ...B, ...B2);
      const C = P(k, OFF.wall + 0.25, 0),
        D = P(j, OFF.wall + 0.25, 0),
        C2 = P(k, OFF.wall + 0.25, 0.55),
        D2 = P(j, OFF.wall + 0.25, 0.55);
      p0.push(...C, ...D, ...C2, ...C2, ...D, ...D2, ...A2, ...B2, ...C2, ...C2, ...B2, ...D2);
      if (i % 2 === 0)
        stripes.push(
          ...P(k, OFF.wall - 0.002, 0.42),
          ...P(j, OFF.wall - 0.002, 0.42),
          ...A2,
          ...A2,
          ...P(j, OFF.wall - 0.002, 0.42),
          ...B2
        );
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(p0, 3));
    wg.computeVertexNormals();
    const wall = new THREE.Mesh(wg, conc);
    wall.castShadow = wall.receiveShadow = true;
    S.add(wall);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(stripes, 3));
    sg.computeVertexNormals();
    S.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide })));
    // rete di protezione sopra il muretto, con i pali e il corrimano
    {
      const fp = [],
        dW = OFF.wall + 0.12;
      for (let i = 0; i < idx.length - 1; i++) {
        const k = idx[i],
          j = idx[i + 1];
        fp.push(
          ...P(k, dW, 0.55),
          ...P(j, dW, 0.55),
          ...P(k, dW, 1.5),
          ...P(k, dW, 1.5),
          ...P(j, dW, 0.55),
          ...P(j, dW, 1.5)
        );
      }
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
      const net = new THREE.Mesh(
        fg,
        new THREE.MeshBasicMaterial({
          color: 0x1f2937,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      net.renderOrder = 2;
      S.add(net);
      const postMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.35 });
      const posts = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6),
        postMat,
        Math.ceil(idx.length / 2) + 1
      );
      let pi = 0;
      const pm = new THREE.Matrix4();
      for (let i = 0; i < idx.length; i += 2) {
        const c = P(idx[i], dW, 1.02);
        pm.makeTranslation(c[0], c[1], c[2]);
        posts.setMatrixAt(pi++, pm);
      }
      posts.count = pi;
      S.add(posts);
    }
    // box: uno ogni 3,4 caselle, aperti verso la corsia, con il colore e il numero di una squadra
    const teams = ['#facc15', '#ef4444', '#2563eb', '#16a34a', '#f97316', '#9333ea', '#06b6d4', '#ec4899'];
    let acc = 0,
      num = 1;
    const mech = [];
    for (let i = 2; i < idx.length - 3; i++) {
      const k = idx[i],
        pk = t.inner[k],
        pp = t.inner[idx[i - 1]];
      acc += Math.hypot(pk.x - pp.x, pk.y - pp.y);
      if (acc < 3.4) continue;
      acc = 0;
      const c = P(k, (OFF.g0 + OFF.g1) / 2),
        m = nor[k],
        yaw = Math.atan2(m.x, m.y); // la facciata guarda la corsia
      const team = teams[(num - 1) % teams.length];
      S.add(this.garage(c[0], c[2], yaw, team, num));
      take(c[0], c[2], 2.2);
      // postazione della squadra al muretto: tettoia col colore del box, schermi e due ingegneri che guardano la pista
      {
        const w = P(k, OFF.wall + 0.55),
          booth = this.pitStand(team);
        booth.position.set(w[0], 0, w[2]);
        booth.rotation.y = Math.atan2(-m.x, -m.y);
        S.add(booth);
        const tx = -m.y,
          tz = m.x;
        for (const s of [-0.35, 0.35])
          mech.push([w[0] + tx * s + m.x * -0.12, 0.3, w[2] + tz * s + m.y * -0.12, team]);
      }
      // due meccanici davanti al box
      for (const s of [-0.6, 0.6]) {
        const tx = -m.y,
          tz = m.x,
          mx = c[0] + m.x * 1.55 + tx * s,
          mz = c[2] + m.y * 1.55 + tz * s;
        mech.push([mx, 0.3, mz, team]);
      }
      num++;
    }
    for (let i = 0; i < idx.length; i += 4) {
      const c = P(idx[i], (OFF.lane0 + OFF.lane1) / 2);
      take(c[0], c[2], 1.6);
    }
    if (mech.length) {
      const body = new THREE.InstancedMesh(
        new THREE.CapsuleGeometry(0.11, 0.22, 3, 8),
        new THREE.MeshStandardMaterial({ roughness: 0.7 }),
        mech.length
      );
      const head = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.08, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xf1c27d }),
        mech.length
      );
      const m4 = new THREE.Matrix4(),
        col = new THREE.Color();
      mech.forEach(([x, y, z, tc], i) => {
        m4.makeTranslation(x, y, z);
        body.setMatrixAt(i, m4);
        body.setColorAt(i, col.set(tc));
        m4.makeTranslation(x, y + 0.27, z);
        head.setMatrixAt(i, m4);
      });
      body.castShadow = true;
      S.add(body, head);
    }
    void r;
    return true;
  },
  // postazione al muretto dei box (fronte verso -z, cioè verso la pista)
  pitStand(team) {
    const g = new THREE.Group();
    if (!this.pitMats)
      this.pitMats = {
        metal: new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.6, roughness: 0.4 }),
        desk: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 }),
        screen: new THREE.MeshStandardMaterial({
          color: 0x0b1220,
          emissive: 0x2563eb,
          emissiveIntensity: 0.9,
          roughness: 0.3
        })
      };
    const M = this.pitMats,
      team3 = new THREE.MeshStandardMaterial({ color: team, roughness: 0.5 });
    const box = (w, h, d, x, y, z, mat) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      b.position.set(x, y, z);
      b.castShadow = true;
      g.add(b);
      return b;
    };
    box(1.4, 0.08, 0.55, 0, 0.04, 0, M.metal);
    box(1.4, 0.42, 0.16, 0, 0.29, -0.2, M.desk);
    for (const x of [-0.35, 0.35]) box(0.4, 0.24, 0.03, x, 0.66, -0.22, M.screen).rotation.x = -0.25;
    for (const x of [-0.66, 0.66]) box(0.05, 1.3, 0.05, x, 0.65, 0.22, M.metal);
    box(1.6, 0.06, 0.75, 0, 1.32, 0.02, team3);
    return g;
  },
  garage(x, z, yaw, team, num) {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: 0.8 }),
      dark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
    const teamMat = new THREE.MeshStandardMaterial({ color: team, roughness: 0.5 });
    const W = 3.1,
      D = 2.3,
      H = 2.2;
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.15), wallMat);
    back.position.set(0, H / 2, -D / 2);
    g.add(back);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.15, H, D), wallMat);
      side.position.set((s * W) / 2, H / 2, 0);
      g.add(side);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.16, D + 0.4), wallMat);
    roof.position.set(0, H, 0.1);
    g.add(roof);
    const band = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.45, 0.08), teamMat);
    band.position.set(0, H - 0.25, D / 2 + 0.25);
    g.add(band);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.15, 0.03, D),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.6 })
    );
    floor.position.y = 0.015;
    g.add(floor);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.3, H - 0.3), dark);
    inside.position.set(0, H / 2 - 0.1, -D / 2 + 0.09);
    g.add(inside);
    // cartello con il numero e una gomma appoggiata
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.36),
      new THREE.MeshBasicMaterial({
        map: texCanvas(96, 48, c => {
          c.fillStyle = '#111827';
          c.fillRect(0, 0, 96, 48);
          c.fillStyle = team;
          c.fillRect(0, 40, 96, 8);
          c.fillStyle = '#fff';
          c.font = 'bold 30px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(num), 48, 21);
        })
      })
    );
    sign.position.set(0, H - 0.25, D / 2 + 0.3);
    g.add(sign);
    const tyre = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.08, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 })
    );
    tyre.rotation.x = Math.PI / 2;
    tyre.position.set(W / 2 - 0.4, 0.08, D / 2 - 0.3);
    g.add(tyre);
    g.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    return g;
  },
  // se non c'è spazio per la corsia box: un solo box vicino alla linea
  oneBox(t, S, take, free, r) {
    const f = t.finish;
    const ie =
      Math.hypot(f.a.x - t.inner[f.innerSeg].x, f.a.y - t.inner[f.innerSeg].y) <
      Math.hypot(f.b.x - t.inner[f.innerSeg].x, f.b.y - t.inner[f.innerSeg].y)
        ? f.a
        : f.b;
    for (let tries = 0; tries < 80; tries++) {
      const ang = r() * Math.PI * 2,
        d = 3 + tries * 0.12,
        x = ie.x + Math.cos(ang) * d,
        z = ie.y + Math.sin(ang) * d;
      if (pointInPoly({ x, y: z }, t.inner) && free(x, z, 1.8, 1)) {
        S.add(this.garage(x, z, Math.atan2(ie.x - x, ie.y - z), '#ef4444', 1));
        take(x, z, 2.2);
        return;
      }
    }
  }
};
