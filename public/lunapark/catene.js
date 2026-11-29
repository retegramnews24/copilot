// Lunapark: le catene del calcinculo, anello per anello (richiesta del proprietario: «ogni parte deve funzionare con la
// fisica reale, catene incluse»). Ogni seggiolino è appeso a due catene: in cima al gancio sotto l'ombrellone, in fondo
// all'occhiello sulla testa di un'asta. La catena è sempre tesa (la tirano gravità e centrifuga), quindi va dritta tra
// i due punti, che si muovono con la fisica del seggiolino (rides.js); gli anelli sono infilati uno nell'altro,
// alternati di 90°, e l'ultimo abbraccia il filo dell'occhiello. Gli anelli sono disegnati tutti insieme (mesh a
// istanze): vicino alla telecamera dettagliati, più lontano semplici, da lontano una linea sottile per catena.
// Misure come in Blender (blender/lunapark.blend, `calcinculo_catene_riposo`): anello lungo 7,2 cm e largo 4, filo di
// 5,5 mm, passo 5 cm; occhiello di 1,1 cm di raggio.
import * as THREE from 'three';

const LINK_L = 0.072;
const LINK_W = 0.04;
const WIRE = 0.0055;
const PITCH = LINK_L - 4 * WIRE;
const EYE_R = 0.011;
const EYE_WIRE = 0.0035;
const MAX = 175; // anelli al massimo per catena
// in coordinate del seggiolino (three): cima vicino al gancio, centro dell'occhiello sulla testa dell'asta
const TOP = [new THREE.Vector3(-0.02, -0.1, 0), new THREE.Vector3(0.02, -0.1, 0)];
const EYE = [new THREE.Vector3(-0.29, -7.811, 0.05), new THREE.Vector3(0.29, -7.811, 0.05)];

// un anello: toro allungato nel piano XY, lungo Y
function linkGeometry(N, M) {
  const rr = LINK_W / 2 - WIRE;
  const straight = LINK_L - LINK_W;
  const pos = [];
  const nor = [];
  const idx = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const px = rr * Math.cos(a);
    const py = rr * Math.sin(a) + (straight / 2) * (Math.sin(a) >= 0 ? 1 : -1);
    for (let j = 0; j < M; j++) {
      const b = (j / M) * Math.PI * 2;
      const nx = Math.cos(a) * Math.cos(b);
      const ny = Math.sin(a) * Math.cos(b);
      const nz = Math.sin(b);
      pos.push(px + nx * WIRE, py + ny * WIRE, nz * WIRE);
      nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * M + j;
      const b = i * M + ((j + 1) % M);
      const c = ((i + 1) % N) * M + ((j + 1) % M);
      const d = ((i + 1) % N) * M + j;
      idx.push(a, b, c, a, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export function makeChains(pivot, seats) {
  const mat = new THREE.MeshStandardMaterial({ color: '#c9c9cf', metalness: 0.75, roughness: 0.32 });
  const total = seats.length * 2 * MAX;
  const near = new THREE.InstancedMesh(linkGeometry(10, 5), mat, total);
  const far = new THREE.InstancedMesh(linkGeometry(6, 3), mat, total);
  const lines = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.009, 0.009, 1, 5, 1, true), mat, seats.length * 2);
  for (const m of [near, far, lines]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pivot.add(m);
  }
  const top = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const d = new THREE.Vector3();
  const s0 = new THREE.Vector3();
  const s1 = new THREE.Vector3();
  const zAx = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cam = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const zero = new Float32Array(16);
  // scrive la matrice di un anello: colonne X = lato, Y = catena, Z = lato × catena, posizione
  function put(arr, i, side, dir, p) {
    const o = i * 16;
    const zx = side.y * dir.z - side.z * dir.y;
    const zy = side.z * dir.x - side.x * dir.z;
    const zz = side.x * dir.y - side.y * dir.x;
    arr[o] = side.x;
    arr[o + 1] = side.y;
    arr[o + 2] = side.z;
    arr[o + 3] = 0;
    arr[o + 4] = dir.x;
    arr[o + 5] = dir.y;
    arr[o + 6] = dir.z;
    arr[o + 7] = 0;
    arr[o + 8] = zx;
    arr[o + 9] = zy;
    arr[o + 10] = zz;
    arr[o + 11] = 0;
    arr[o + 12] = p.x;
    arr[o + 13] = p.y;
    arr[o + 14] = p.z;
    arr[o + 15] = 1;
  }
  return {
    // camera: la telecamera (per scegliere quanto dettaglio)
    update(camera) {
      cam.copy(camera.position);
      pivot.worldToLocal(cam);
      const veryFar = Math.hypot(cam.x, cam.z) > 70;
      near.visible = far.visible = !veryFar;
      lines.visible = veryFar;
      const A = near.instanceMatrix.array;
      const B = far.instanceMatrix.array;
      const Lm = lines.instanceMatrix.array;
      let ch = 0;
      for (const s of seats) {
        if (!s.qb) continue;
        for (let k = 0; k < 2; k++, ch++) {
          // cima: gancio + rotazione del seggiolino senza dondolio; fondo: filo in cima all'occhiello, col dondolio
          top.copy(TOP[k]).applyQuaternion(s.qb).add(s.hook);
          eye.copy(EYE[k]);
          eye.y -= s.drop || 0; // fila interna: l'asta è più in basso nel modello
          eye.applyMatrix4(s.s.matrix);
          zAx.set(0, 0, 1).applyQuaternion(s.qb); // normale del piano dell'occhiello
          const E = c.set(0, EYE_R, 0).applyQuaternion(s.qb).add(eye);
          d.copy(E).sub(top);
          const len = d.length();
          d.divideScalar(len);
          if (veryFar) {
            // una linea sottile per catena
            mid.copy(top).add(E).multiplyScalar(0.5);
            s0.copy(zAx).addScaledVector(d, -zAx.dot(d)).normalize();
            const o = ch * 16;
            put(Lm, ch, s0, d.clone().multiplyScalar(len), mid);
            // il cilindro è lungo 1 sull'asse Y: la colonna Y porta già la lunghezza; X e Z restano unitarie
            Lm[o + 8] = Lm[o + 8] / len;
            Lm[o + 9] = Lm[o + 9] / len;
            Lm[o + 10] = Lm[o + 10] / len;
            continue;
          }
          // piano dell'ultimo anello: perpendicolare all'occhiello; poi alternati di 90°
          s0.copy(zAx).addScaledVector(d, -zAx.dot(d)).normalize();
          s1.crossVectors(d, s0).normalize();
          mid.copy(top).add(E).multiplyScalar(0.5);
          const detailed = mid.distanceTo(cam) < 10;
          const dst = detailed ? A : B;
          const other = detailed ? B : A;
          // l'ultimo anello abbraccia il filo dell'occhiello; si sale di un passo alla volta fino al gancio
          c.copy(E).addScaledVector(d, -(PITCH / 2 - EYE_WIRE));
          const base = ch * MAX;
          let n = 0;
          const up = -1;
          for (; n < MAX; n++) {
            const along = len - (PITCH / 2 - EYE_WIRE) - n * PITCH;
            if (along < 0) break;
            put(dst, base + n, n % 2 ? s1 : s0, d, c);
            other.set(zero, (base + n) * 16);
            c.addScaledVector(d, up * PITCH);
          }
          for (; n < MAX; n++) {
            dst.set(zero, (base + n) * 16);
            other.set(zero, (base + n) * 16);
          }
        }
      }
      near.instanceMatrix.needsUpdate = true;
      far.instanceMatrix.needsUpdate = true;
      lines.instanceMatrix.needsUpdate = true;
    }
  };
}
