// Binotto GT, i cordoli da vedere (docs/binotto-gt.md, «Cordoli»): la forma di traverso è quella di cordoli.js, la stessa
// che sentono le gomme. Un disegno solo per tutta la pista (scena.js spezza le piste lunghe).
import * as THREE from 'three';
import { TIPI, RAMPA, rialzo } from './cordoli.js?v=2de808c9e2';
import { alzata } from './pista.js?v=4be9508d0b';
import { tela } from './disegni.js?v=59702b44c3';

const ALTO = 0.022; // come l'asfalto: il bordo è a filo

export function cordoli3d(pista, anisotropia) {
  const tinte = pista.tinteCordoli,
    P = pista.punti,
    n = P.length,
    pos = [],
    uv = [],
    idx = [];
  for (const q of pista.cordoli) {
    // le sezioni: tutti i punti della pista che tocca, più inizio, fine e dove finiscono le rampe, al centimetro
    const dove = [q.da, q.da + RAMPA, q.a - RAMPA, q.a];
    for (let i = Math.ceil(q.da / pista.passo); i * pista.passo < q.a; i++) dove.push(i * pista.passo);
    dove.sort((a, b) => a - b);
    const stazioni = dove.filter((s, k) => !k || s - dove[k - 1] > 0.02),
      forma = TIPI[q.tipo].map(([f]) => f * q.largo),
      alto = TIPI[q.tipo].at(-1)[1] > 0;
    if (alto) forma.push(q.largo + 0.06); // la costa dietro, quasi dritta fino al prato
    const m = forma.length;
    stazioni.forEach((s, k) => {
      const v = s / pista.passo,
        i = Math.floor(v + 1e-6),
        f = Math.max(0, v - i),
        a = P[i % n],
        b = P[(i + 1) % n];
      forma.forEach((d, j) => {
        const costa = alto && j === m - 1,
          punto = (p, avanti) => {
            const lat = q.lato * (p.mezza + d);
            // la quota di questo cordolo, anche dove il punto p è già fuori dal suo inizio
            const suo = { ...p, cordoli: { [q.lato]: q } },
              h = costa ? -0.03 : rialzo(suo, lat - q.lato * 1e-6, avanti).h;
            return [
              p.x + p.sx * lat,
              p.y + alzata({ ...p, cordoli: null }, q.lato * p.mezza) + h + ALTO,
              p.z + p.sz * lat
            ];
          },
          A = punto(a, f * pista.passo),
          B = punto(b, (f - 1) * pista.passo);
        pos.push(...A.map((x, c) => x + (B[c] - x) * f));
        uv.push(d / 1.2, (s - q.da) / (tinte.length * pista.coloreCordoli));
      });
      if (!k) return;
      for (let j = 1; j < m; j++) {
        const c = pos.length / 3 - m + j,
          [w, x, y, z] = [c - m - 1, c - m, c - 1, c];
        if (q.lato > 0) idx.push(w, y, x, x, y, z);
        else idx.push(w, x, y, x, z, y);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const disegno = tela(
    32,
    128 * tinte.length,
    (g, w, h) => {
      tinte.forEach((c, k) => {
        g.fillStyle = c;
        g.fillRect(0, (k * h) / tinte.length, w, h / tinte.length);
      });
      // le costole di traverso, una ogni 25 cm circa
      for (let y = 0; y < h; y += 16) {
        g.fillStyle = 'rgba(0,0,0,0.16)';
        g.fillRect(0, y, w, 3);
        g.fillStyle = 'rgba(255,255,255,0.14)';
        g.fillRect(0, y + 4, w, 3);
      }
    },
    true
  );
  disegno.anisotropy = anisotropia;
  const tutti = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({
      map: disegno,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -4
    })
  );
  tutti.name = 'cordoli';
  return tutti;
}
