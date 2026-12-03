// Metodi di Race3D (scena 3D di F1 on paper!): pubblico. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import * as THREE from 'three';
import { teamFlagTex, TEAMS, texCanvas, SHOUTS } from './scene-texture.js?v=13d66fae64';

export const pubblicoMethods = {
  // tifoso in prima fila che sventola la bandiera con la sua immagine (public/gara/tifoso.png)
  // tex: immagine del telo; yaw: il telo va verso il +z del tifoso ruotato di yaw (cioè lontano dalla pista)
  fan(parent, x, y, z, shirt, tex = null, yaw = 0, h = 2.0, w = 1.7, hh = 1.05) {
    if (!tex) {
      tex = new THREE.TextureLoader().load(new URL('./tifoso.png', import.meta.url).href);
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    const man = new THREE.Group();
    man.rotation.y = yaw;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.13, 0.26, 3, 8),
      new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.8 })
    );
    body.position.y = 0.26;
    body.castShadow = true;
    man.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf1c27d })
    );
    head.position.y = 0.55;
    man.add(head);
    // braccia alzate che tengono l'asta
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 2, 6), body.material);
      arm.position.set(s * 0.12, 0.5, 0);
      arm.rotation.z = s * -0.5;
      man.add(arm);
    }
    const holder = new THREE.Group();
    holder.position.set(0.05, 0.62, 0);
    man.add(holder);
    const f = this.flag(0, 0, h, tex, -Math.PI / 2, holder, w, hh); // il telo va verso l'esterno
    f.position.y = -0.55;
    man.position.set(x, y, z);
    parent.add(man);
    // l'asta oscilla avanti e indietro, il tifoso saltella
    this.fans = this.fans || [];
    this.fans.push({ man, holder, y, phase: Math.random() * 6 });
  },
  // tribuna (roof: con sedili colorati e tetto) o gradoni di cemento. Fronte verso -z, retro verso +z.
  // In userData.seats i posti del pubblico (coordinate locali). I tifosi con la bandiera stanno nell'ultima fila:
  // il telo va dietro, fuori dalla tribuna, sotto il tetto; le bandiere del tetto stanno sopra il tetto.
  stand(L, rows, roof, r, pc, mainFan) {
    const g = new THREE.Group(),
      seats = [],
      D = rows * 0.6,
      z0 = -D / 2 + 0.3,
      sh = roof ? 0.35 : 0.3;
    if (!this.standMats)
      this.standMats = {
        conc: new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 0.8 }),
        steps: new THREE.MeshStandardMaterial({ color: 0xb9b3a7, roughness: 0.9 }),
        seat: [0x2563eb, 0xf8fafc, 0xdc2626, 0xfacc15, 0x16a34a].map(
          c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })
        ),
        roof: [0x2563eb, 0xdc2626, 0x16a34a, 0xf8fafc].map(
          c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })
        )
      };
    const M = this.standMats;
    for (let i = 0; i < rows; i++) {
      const h = sh * (i + 1),
        s = new THREE.Mesh(new THREE.BoxGeometry(L, h, 0.6), roof ? M.conc : M.steps);
      s.position.set(0, h / 2, z0 + i * 0.6);
      s.castShadow = s.receiveShadow = true;
      g.add(s);
      if (roof) {
        const seat = new THREE.Mesh(
          new THREE.BoxGeometry(L - 0.2, 0.1, 0.22),
          M.seat[(i + Math.floor(r() * 5)) % 5]
        );
        seat.position.set(0, h + 0.05, z0 + i * 0.6 - 0.12);
        seat.receiveShadow = true;
        g.add(seat);
      }
    }
    const topY = sh * rows,
      topZ = z0 + (rows - 1) * 0.6;
    // tifosi con la bandiera: nell'ultima fila, lontani dai pali e tra loro
    const fx = [];
    if (mainFan) fx.push(0.8);
    const nf = mainFan ? 0 : 1 + Math.floor(r() * 2);
    for (let i = 0; i < 20 && fx.length < nf + (mainFan ? 1 : 0); i++) {
      const x = (r() - 0.5) * (L - 3.4);
      if (fx.every(o => Math.abs(o - x) > 2.6)) fx.push(x);
    }
    for (let i = 0; i < rows; i++)
      for (let x = -L / 2 + 0.35; x <= L / 2 - 0.3; x += 0.52) {
        if (i === rows - 1 && fx.some(o => Math.abs(o - x) < 0.45)) continue;
        if (r() < 0.9)
          seats.push(new THREE.Vector3(x + (r() - 0.5) * 0.1, sh * (i + 1) + 0.25, z0 + i * 0.6 - 0.05));
      }
    const fh = roof ? 2.0 : 1.8,
      fw = roof ? 1.4 : 1.4,
      fhh = roof ? 0.85 : 0.88;
    fx.forEach((x, i) => {
      const tex = mainFan && i === 0 ? null : teamFlagTex(TEAMS[Math.floor(r() * TEAMS.length)]);
      this.fan(
        g,
        x,
        topY,
        topZ,
        mainFan && i === 0 ? 0xdc2626 : pc[Math.floor(r() * pc.length)],
        tex,
        0,
        fh,
        fw,
        fhh
      );
    });
    if (roof) {
      // il tetto copre tutte le file tranne l'ultima: lì stanno i tifosi con la bandiera, all'aperto
      const roofY = topY + 1.75,
        z1 = -D / 2 - 0.3,
        z2 = topZ - 0.35,
        rd = z2 - z1;
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(L + 0.6, 0.12, rd),
        M.roof[Math.floor(r() * M.roof.length)]
      );
      top.position.set(0, roofY, (z1 + z2) / 2);
      top.castShadow = true;
      g.add(top);
      for (const x of [-(L / 2 - 0.1), L / 2 - 0.1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, roofY, 0.15), M.conc);
        p.position.set(x, roofY / 2, z2 - 0.1);
        p.castShadow = true;
        g.add(p);
      }
      // bandiere sopra il tetto, sul bordo davanti: il telo va verso fuori, sopra il tetto
      const cols = ['#dc2626', '#facc15', '#2563eb', '#16a34a', '#ffffff'],
        n = Math.max(2, Math.floor(L / 3));
      for (let k = 0; k < n; k++) {
        const x = -L / 2 + 0.6 + (k * (L - 1.2)) / (n - 1),
          fc = cols[(k + Math.floor(r() * 5)) % 5];
        const fl = this.flag(
          x,
          z1 + 0.15,
          1.3,
          texCanvas(8, 8, c => {
            c.fillStyle = fc;
            c.fillRect(0, 0, 8, 8);
          }),
          -Math.PI / 2,
          g,
          0.9,
          0.55
        );
        fl.position.y = roofY + 0.06;
      }
    }
    g.userData.seats = seats;
    return g;
  },
  // ---------- pubblico che si muove ----------
  // corpo e testa separati; saltellano piano, e di più quando passa un'auto vicino
  crowd(people, r, pc) {
    const g = new THREE.Group(),
      n = Math.max(1, people.length);
    const body = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.12, 0.22, 3, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      n
    );
    const head = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      n
    );
    const skin = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
    body.count = head.count = people.length;
    const col = new THREE.Color();
    people.forEach((p, i) => {
      body.setColorAt(i, col.set(pc[Math.floor(r() * pc.length)]));
      head.setColorAt(i, col.set(skin[Math.floor(r() * skin.length)]));
    });
    body.castShadow = true;
    g.add(body, head);
    this.crowdData = {
      body,
      head,
      base: people.map(p => p.slice()),
      phase: people.map(() => r() * 6.28),
      speed: people.map(() => 5 + r() * 4),
      heat: people.map(() => 0)
    };
    this.animCrowd(0, 0);
    return g;
  },
  // ---------- spettatori che parlano ----------
  // una decina di persone del pubblico, scelte a caso; ogni tanto una dice una frase in un fumetto sopra la testa
  setTalkElement(el) {
    this.talkEl = el;
  },
  animTalk(now) {
    const C = this.crowdData,
      el = this.talkEl;
    if (!C || !el || !C.base.length) return;
    if (!C.talkers) {
      const pool = C.base.map((_, i) => i).sort(() => Math.random() - 0.5);
      C.talkers = pool.slice(0, Math.min(10, pool.length));
      this.talkNext = now + 2500;
    }
    const screen = i => {
      const [x, y, z] = C.base[i],
        v = new THREE.Vector3(x, y + 0.75, z).project(this.camera);
      const r = this.renderer.domElement.getBoundingClientRect();
      return {
        x: ((v.x + 1) / 2) * r.width,
        y: ((1 - v.y) / 2) * r.height,
        ok: v.z < 1 && Math.abs(v.x) < 0.85 && v.y < 0.7 && v.y > -0.75
      };
    };
    if (!this.talking && now > this.talkNext) {
      // qualcuno che si vede sullo schermo
      const vis = C.talkers.filter(i => screen(i).ok);
      if (vis.length) {
        const i = vis[Math.floor(Math.random() * vis.length)];
        let line;
        do {
          line = SHOUTS[Math.floor(Math.random() * SHOUTS.length)];
        } while (line === this.lastShout && SHOUTS.length > 1);
        this.lastShout = line;
        el.textContent = line;
        el.hidden = false;
        this.talking = { i, until: now + 3200 };
      } else this.talkNext = now + 1500;
    }
    if (this.talking) {
      const s = screen(this.talking.i);
      el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`;
      el.style.visibility = s.ok ? 'visible' : 'hidden';
      if (now > this.talking.until) {
        el.hidden = true;
        this.talking = null;
        this.talkNext = now + 3500 + Math.random() * 6000;
      }
    }
  },
  animCrowd(now, dt) {
    const C = this.crowdData;
    if (!C || !C.base.length) return;
    const m4 = new THREE.Matrix4(),
      cars = (this.cars || []).filter(c => c.visible).map(c => c.position);
    for (let i = 0; i < C.base.length; i++) {
      const [x, y, z] = C.base[i];
      // entusiasmo: sale se un'auto passa entro 7 caselle, poi si calma piano
      let near = 0;
      for (const p of cars) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < 7) near = Math.max(near, 1 - d / 7);
      }
      C.heat[i] = Math.max(near, C.heat[i] - dt * 0.6);
      const amp = 0.02 + C.heat[i] * 0.16,
        j = Math.abs(Math.sin(now * 0.001 * C.speed[i] + C.phase[i])) * amp;
      m4.makeTranslation(x, y + j, z);
      C.body.setMatrixAt(i, m4);
      m4.makeTranslation(x, y + j + 0.28, z);
      C.head.setMatrixAt(i, m4);
    }
    C.body.instanceMatrix.needsUpdate = true;
    C.head.instanceMatrix.needsUpdate = true;
  }
};
