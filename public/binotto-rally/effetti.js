// Binotto Rally: polvere e segni delle gomme (docs/binotto-rally.md, «Aspetto»).
// - Polvere: nuvolette istanziate (un disegno solo) che escono dalle ruote sullo sterrato, crescono e svaniscono; più
//   forti quando le gomme scivolano; vicino alla telecamera si rimpiccioliscono, così non coprono la vista.
// - Segni: una striscia sola che si riempie a giro (3.000 pezzi), forte quando la gomma scivola, leggera (solchi)
//   quando le ruote dietro rotolano sullo sterrato.
import * as THREE from 'three';
import { toon } from './grafica.js?v=de5f3a054b';

const MAX_POLVERE = 220,
  MAX_SEGNI = 3000;
const mat4 = new THREE.Matrix4(),
  quat = new THREE.Quaternion(),
  v3 = new THREE.Vector3(),
  sc3 = new THREE.Vector3(),
  asseY = new THREE.Vector3(0, 1, 0);
const zero = new THREE.Matrix4().makeScale(0, 0, 0);

export function creaEffetti(scena, camera) {
  const matPolvere = toon({ color: 0xd9c49a, transparent: true, opacity: 0.6, depthWrite: false });
  const polvere = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), matPolvere, MAX_POLVERE);
  polvere.frustumCulled = false;
  polvere.renderOrder = 2;
  scena.add(polvere);
  const sbuffi = Array.from({ length: MAX_POLVERE }, () => ({ vivo: false }));
  for (let i = 0; i < MAX_POLVERE; i++) polvere.setMatrixAt(i, zero);
  let prossimo = 0,
    seme = 1;
  const caso = () => ((seme = (seme * 16807) % 2147483647) - 1) / 2147483646;
  function sbuffo(x, z, vx, vz, mis) {
    sbuffi[prossimo] = {
      vivo: true,
      x: x + (caso() - 0.5) * 0.4,
      y: 0.25,
      z: z + (caso() - 0.5) * 0.4,
      vx: vx + (caso() - 0.5) * 1.6,
      vy: 0.7 + caso() * 0.9,
      vz: vz + (caso() - 0.5) * 1.6,
      eta: 0,
      vita: 0.9 + caso() * 0.9,
      mis,
      r: caso() * 6
    };
    prossimo = (prossimo + 1) % MAX_POLVERE;
  }

  const segniPos = new Float32Array(MAX_SEGNI * 12),
    segniCol = new Float32Array(MAX_SEGNI * 16);
  const segniGeo = new THREE.BufferGeometry();
  segniGeo.setAttribute('position', new THREE.BufferAttribute(segniPos, 3).setUsage(THREE.DynamicDrawUsage));
  segniGeo.setAttribute('color', new THREE.BufferAttribute(segniCol, 4).setUsage(THREE.DynamicDrawUsage));
  const ind = new Uint32Array(MAX_SEGNI * 6);
  for (let i = 0; i < MAX_SEGNI; i++)
    ind.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3], i * 6);
  segniGeo.setIndex(new THREE.BufferAttribute(ind, 1));
  const segni = new THREE.Mesh(
    segniGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  segni.frustumCulled = false;
  segni.renderOrder = 1;
  scena.add(segni);
  let prossimoSegno = 0;
  const coloreSegno = new THREE.Color(0x3b2a1c);
  function segno(a, b, larg, alfa) {
    const i = prossimoSegno;
    prossimoSegno = (prossimoSegno + 1) % MAX_SEGNI;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * larg,
      nz = (dx / l) * larg;
    segniPos.set(
      [
        a.x + nx,
        0.035,
        a.z + nz,
        a.x - nx,
        0.035,
        a.z - nz,
        b.x + nx,
        0.035,
        b.z + nz,
        b.x - nx,
        0.035,
        b.z - nz
      ],
      i * 12
    );
    for (let k = 0; k < 4; k++)
      segniCol.set([coloreSegno.r, coloreSegno.g, coloreSegno.b, k < 2 ? a.alfa : alfa], i * 16 + k * 4);
    const p = segniGeo.attributes.position,
      c = segniGeo.attributes.color;
    p.addUpdateRange(i * 12, 12);
    c.addUpdateRange(i * 16, 16);
    p.needsUpdate = c.needsUpdate = true;
  }

  return {
    // colori dalla tavolozza della prova
    colori(tavolozza, inverno) {
      matPolvere.color.set(tavolozza.sterrato).lerp(new THREE.Color('#ffffff'), 0.35);
      if (inverno) matPolvere.color.set('#f4f6f8');
      coloreSegno.set(tavolozza.sterrato).multiplyScalar(0.45);
    },
    cancella() {
      segniPos.fill(0);
      segniCol.fill(0);
      segniGeo.attributes.position.needsUpdate = segniGeo.attributes.color.needsUpdate = true;
      for (let i = 0; i < MAX_POLVERE; i++) ((sbuffi[i].vivo = false), polvere.setMatrixAt(i, zero));
    },
    // tracce di un'auto (una per ruota)
    tracce: () => [0, 1, 2, 3].map(() => ({ ultimo: null, emissione: 0 })),
    // polvere e segni dalle ruote di un'auto
    scie(a, tracce, dt) {
      const sh = Math.sin(a.h),
        ch = Math.cos(a.h);
      const vel = Math.hypot(a.u, a.v);
      const vxM = sh * a.u + ch * a.v,
        vzM = ch * a.u - sh * a.v;
      a.ruote.forEach((w, i) => {
        const x = a.x + sh * w.dx + ch * w.dy,
          z = a.z + ch * w.dx - sh * w.dy;
        const t = tracce[i],
          dietro = i >= 2,
          sterrato = w.fondo !== 'erba';
        if (vel > 3 && sterrato) {
          t.emissione += dt * ((dietro ? 0.35 : 0.12) * vel + w.scivola * 14);
          while (t.emissione >= 1) {
            t.emissione -= 1;
            sbuffo(x, z, -vxM * 0.12, -vzM * 0.12, 0.45 + vel * 0.022 + w.scivola * 0.45);
          }
        }
        const alfa = 0.6 * (w.scivola > 0.15 ? 0.25 + 0.45 * w.scivola : dietro && sterrato ? 0.09 : 0);
        const pezzoMin = w.scivola > 0.15 ? 0.35 : 0.9;
        if (alfa > 0.01 && vel > 1) {
          if (!t.ultimo) t.ultimo = { x, z, alfa };
          else if (Math.hypot(x - t.ultimo.x, z - t.ultimo.z) > pezzoMin) {
            segno(t.ultimo, { x, z }, 0.11, alfa);
            t.ultimo = { x, z, alfa };
          }
        } else t.ultimo = null;
      });
    },
    aggiorna(dt) {
      const cam = camera.position;
      for (let i = 0; i < MAX_POLVERE; i++) {
        const b = sbuffi[i];
        if (!b.vivo) continue;
        b.eta += dt;
        if (b.eta >= b.vita) {
          b.vivo = false;
          polvere.setMatrixAt(i, zero);
          continue;
        }
        const smorza = Math.exp(-dt * 2.2);
        b.vx *= smorza;
        b.vz *= smorza;
        b.vy *= Math.exp(-dt * 1.2);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        const t = b.eta / b.vita;
        const daCamera = Math.hypot(b.x - cam.x, b.y - cam.y, b.z - cam.z);
        const s =
          b.mis *
          (0.35 + 0.9 * Math.sqrt(t)) *
          (t > 0.65 ? (1 - t) / 0.35 : 1) *
          Math.min(1, Math.max(0, (daCamera - 1.5) / 4));
        quat.setFromAxisAngle(asseY, b.r + t);
        polvere.setMatrixAt(i, mat4.compose(v3.set(b.x, b.y, b.z), quat, sc3.set(s, s * 0.8, s)));
      }
      polvere.instanceMatrix.needsUpdate = true;
    }
  };
}
