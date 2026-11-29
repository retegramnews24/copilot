// Lunapark: il corpo di chi è su una giostra (docs/lunapark.md, «Fisica»). Lo usano ruota, calcinculo (e gli
// autoscontri, quando ci saranno); le montagne russe hanno lo stesso modello con le forze calcolate dal binario.
// La vista segue davvero il mezzo (cabina, seggiolino): se si inclina, si inclina anche la vista. In più la testa è
// una massa sul collo (molla smorzata) che sente la forza del sedile: si misura l'accelerazione vera del punto degli
// occhi (dalla sua posizione nel tempo), si toglie la gravità e la si guarda nel riferimento del mezzo. Così quando
// la cabina dondola, parte o frena, la testa va dalla parte giusta e di quanto serve.
import * as THREE from 'three';

const G = 9.81;
const W = [8.8, 18.8, 8.8]; // pulsazioni del collo: di lato, in alto e in basso, avanti e indietro (rad/s)
const Z = 0.55; // smorzamento

export function makeCorpo() {
  const head = new THREE.Vector3(); // spostamento della testa nel riferimento del mezzo (x di lato, y su, z avanti)
  const headV = new THREE.Vector3();
  const last = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const acc = new THREE.Vector3();
  const f = new THREE.Vector3();
  const qi = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const e = new THREE.Euler();
  const Y = new THREE.Vector3(0, 1, 0);
  let ready = 0;
  return {
    head,
    reset() {
      ready = 0;
      head.set(0, 0, 0);
      headV.set(0, 0, 0);
      vel.set(0, 0, 0);
      acc.set(0, 0, 0);
    },
    // eye: posizione degli occhi nel mondo (senza la testa); carrier: rotazione del mezzo nel mondo, col davanti
    // verso il suo +z. Aggiorna la testa e restituisce la forza del sedile (in g) nel riferimento del mezzo.
    update(dt, eye, carrier) {
      if (dt <= 0) return f;
      if (ready === 0) {
        last.copy(eye);
        ready = 1;
        return f.set(0, 1, 0);
      }
      // velocità e accelerazione del punto degli occhi, un poco filtrate (i fotogrammi non sono tutti uguali)
      const nv = eye.clone().sub(last).divideScalar(dt);
      last.copy(eye);
      if (ready === 1) {
        vel.copy(nv);
        ready = 2;
      }
      const na = nv.clone().sub(vel).divideScalar(dt);
      vel.copy(nv);
      const k = Math.min(1, dt * 12);
      acc.lerp(na.clampLength(0, 60), k);
      // forza del sedile per unità di massa: a − g, vista dal mezzo
      f.copy(acc);
      f.y += G;
      qi.copy(carrier).invert();
      f.applyQuaternion(qi);
      const df = [f.x, f.y - G, f.z];
      const n = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / n;
      for (let s = 0; s < n; s++)
        for (let j = 0; j < 3; j++) {
          const w = W[j];
          const a = -w * w * head.getComponent(j) - 2 * Z * w * headV.getComponent(j) - df[j];
          headV.setComponent(j, headV.getComponent(j) + a * h);
          head.setComponent(j, head.getComponent(j) + headV.getComponent(j) * h);
        }
      head.x = THREE.MathUtils.clamp(head.x, -0.14, 0.14);
      head.y = THREE.MathUtils.clamp(head.y, -0.07, 0.05);
      head.z = THREE.MathUtils.clamp(head.z, -0.06, 0.12);
      return f.multiplyScalar(1 / G);
    },
    // mette la telecamera negli occhi: eye (mondo), carrier (rotazione del mezzo), yaw e pitch della vista rispetto
    // al mezzo (yaw 0 = verso il +z del mezzo; pitch positivo = in giù); body: dove guarda il corpo nel mezzo (yaw,
    // 0 = +z), per piegare la testa di lato e in avanti rispetto al corpo
    camera(camera, eye, carrier, yaw, pitch, body = 0) {
      const off = new THREE.Vector3(head.x * 0.85, head.y, head.z).applyQuaternion(carrier);
      camera.position.copy(eye).add(off);
      const { roll, nod } = this.bend(body);
      q.copy(carrier);
      q.multiply(q2.setFromAxisAngle(Y, body + Math.PI));
      q.multiply(q2.setFromEuler(e.set(-nod, 0, -roll, 'ZXY')));
      q.multiply(q2.setFromEuler(e.set(-pitch, yaw - body, 0, 'YXZ')));
      camera.quaternion.copy(q);
    },
    // la testa piegata rispetto al corpo che guarda verso «body»: di lato (roll) e in avanti (nod)
    bend(body = 0) {
      const c = Math.cos(body);
      const s = Math.sin(body);
      const side = head.x * c - head.z * s; // spostamento verso il fianco del corpo
      const fwd = head.x * s + head.z * c; // spostamento in avanti
      return { roll: Math.atan2(-side, 0.55) * 0.9, nod: Math.atan2(fwd, 0.55) };
    },
    // inclinazione del corpo (per il personaggio visto da fuori e dagli amici): un po' meno della testa
    lean(body = 0) {
      const { roll, nod } = this.bend(body);
      return { roll: roll * 0.6, pitch: nod * 0.6 };
    }
  };
}
