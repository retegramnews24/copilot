// Metodi di Race3D (scena 3D di F1 on paper!): camera. Prima in scene3d.js (docs/pulizia-codice.md, tappa 14.24);
// scene3d.js li rimette nel prototipo della classe.
import { MAX_DIST, MIN_DIST } from './scene-texture.js?v=13d66fae64';
import * as THREE from 'three';

export const cameraMethods = {
  // ---------- telecamera e tocchi ----------
  // centra la vista su un punto. Se la vista l'hai spostata tu, resta dov'è finché non premi "Centra" (force)
  focus(p, near, force) {
    if (this.userMoved && !force) return;
    this.userMoved = false;
    const cur = this.rig.goal ? this.rig.goal.dist : this.rig.dist;
    this.rig.goal = { tx: p.x, tz: p.y, dist: near ? Math.min(cur, 16) : cur };
  },
  setView(v) {
    this.view = v;
  },
  setGrid(on) {
    this.gridOn = on;
    if (this.grid) this.grid.visible = on;
  },
  input() {
    const el = this.renderer.domElement,
      P = this.pointers;
    const pos = e => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      try {
        el.setPointerCapture(e.pointerId);
      } catch (err) {
        /* alcuni browser rifiutano: si va avanti lo stesso */
      }
      P.set(e.pointerId, pos(e));
      this.rig.goal = null;
      this.follow = null;
      // mouse: tasto destro, rotellina premuta o Maiusc + sinistro = gira e inclina la vista
      this.tap =
        P.size === 1
          ? {
              p: pos(e),
              moved: 0,
              btn: e.button,
              rot: e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)
            }
          : null;
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        this.pinch = {
          d: Math.hypot(a.x - b.x, a.y - b.y),
          ang: Math.atan2(b.y - a.y, b.x - a.x),
          m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        };
      }
    });
    el.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return;
      const old = P.get(e.pointerId),
        p = pos(e);
      P.set(e.pointerId, p);
      if (P.size === 1) {
        const dx = p.x - old.x,
          dy = p.y - old.y;
        if (this.tap) this.tap.moved += Math.abs(dx) + Math.abs(dy);
        if (this.tap && this.tap.moved > 10) this.userMoved = true;
        if (this.tap && this.tap.rot) {
          this.rig.yaw -= dx * 0.008;
          this.tilt(-dy * 0.006);
          return;
        }
        this.panBy(dx, dy);
      } else if (P.size === 2 && this.pinch) {
        const [a, b] = [...P.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y),
          ang = Math.atan2(b.y - a.y, b.x - a.x),
          m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.userMoved = true;
        this.rig.dist = Math.min(MAX_DIST, Math.max(MIN_DIST, this.rig.dist * (this.pinch.d / (d || 1))));
        this.rig.yaw += ang - this.pinch.ang;
        // due dita insieme in su o in giù inclinano la vista (come nelle mappe); di lato spostano
        this.tilt((m.y - this.pinch.m.y) * 0.006);
        this.panBy(m.x - this.pinch.m.x, 0);
        this.pinch = { d, ang, m };
      }
    });
    const end = e => {
      if (!P.has(e.pointerId)) return;
      const p = P.get(e.pointerId);
      P.delete(e.pointerId);
      if (P.size < 2) this.pinch = null;
      if (this.tap && this.tap.moved < 10 && P.size === 0 && this.tap.btn === 0 && !this.tap.rot)
        this.pick(p);
      if (P.size === 0) this.tap = null;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', e => {
      P.delete(e.pointerId);
      this.tap = null;
      this.pinch = null;
    });
    // rotellina: avvicina e allontana verso il punto sotto il mouse; con Maiusc inclina
    el.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        this.rig.goal = null;
        this.userMoved = true;
        if (e.shiftKey) {
          this.tilt(-e.deltaY * 0.002);
          return;
        }
        const R = this.rig,
          old = R.dist,
          hit = this.groundHit(pos(e));
        R.dist = Math.min(MAX_DIST, Math.max(MIN_DIST, R.dist * Math.exp(e.deltaY * 0.0016)));
        if (hit) {
          const k = 1 - R.dist / old;
          R.tx += (hit.x - R.tx) * k;
          R.tz += (hit.z - R.tz) * k;
        }
      },
      { passive: false }
    );
  },
  // inclinazione: da quasi rasoterra a vista dall'alto
  tilt(d) {
    this.rig.pitch = this.userPitch = Math.min(1.52, Math.max(0.08, this.rig.pitch + d));
    if (this.view === 'top') {
      this.view = 'tilt';
      this.onViewChange && this.onViewChange('tilt');
    }
  },
  groundHit(p) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2((p.x / r.width) * 2 - 1, -(p.y / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1), hit) ? hit : null;
  },
  panBy(dx, dy) {
    const k = this.rig.dist * 0.0021 * (900 / Math.max(500, this.host.clientHeight));
    const c = Math.cos(this.rig.yaw),
      s = Math.sin(this.rig.yaw);
    // destra dello schermo e "in su" sul terreno
    this.rig.tx -= (dx * c + dy * s) * k;
    this.rig.tz -= (-dx * s + dy * c) * k;
  },
  pick(p) {
    if (!this.onPick || !this.ground) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2((p.x / r.width) * 2 - 1, -(p.y / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1),
      hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, hit)) return;
    // segnale più vicino entro mezza casella e qualcosa
    let best = null,
      bd = 0.75;
    for (const m of this.markers.children) {
      const d = Math.hypot(m.position.x - hit.x, m.position.z - hit.z);
      if (d < bd) {
        bd = d;
        best = m.userData;
      }
    }
    this.onPick(best, { x: hit.x, y: hit.z });
  }
};
