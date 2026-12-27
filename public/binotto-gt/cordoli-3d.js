// Binotto GT, i cordoli da vedere (docs/binotto-gt.md, «Cordoli»): la forma di traverso è quella di cordoli.js, la stessa
// che sentono le gomme. Un disegno per tipo di colori (scena.js spezza le piste lunghe).
import * as THREE from 'three';
import { TIPI, RAMPA, STRISCE, largoA, rialzo } from './cordoli.js?v=6d94cc707a';
import { alzata } from './pista.js?v=96d2de91f0';
import { tela } from './disegni.js?v=59702b44c3';

const ALTO = 0.022; // come l'asfalto: il bordo è a filo

const TESTA = 10; // metri: le teste tutte bianche dei cordoli a strisce

// torna le forme da mettere in scena: i cordoli a blocchi e, dove ci sono, quelli a strisce
export function cordoli3d(pista, anisotropia) {
  const gruppi = [false, true].map(a => [a, pista.cordoli.filter(q => !!q.strisce === a)]);
  return gruppi.filter(g => g[1].length).map(([a, quali]) => disegnati(pista, quali, a, anisotropia));
}
function disegnati(pista, quali, strisce, anisotropia) {
  const tinte = pista.tinteCordoli,
    P = pista.punti,
    n = P.length,
    pos = [],
    uv = [],
    idx = [];
  const pezzi = quali.flatMap(q => {
    const t = strisce ? Math.min(TESTA, (q.a - q.da) / 4) : 0;
    if (!t) return [[q, q.da, q.a, 1]];
    // (nelle teste il disegno si ferma alla striscia bianca)
    return [
      [q, q.da, q.da + t, 0.45],
      [q, q.da + t, q.a - t, 1],
      [q, q.a - t, q.a, 0.45]
    ];
  });
  for (const [q, inizio, fine, quanto] of pezzi) {
    // le sezioni: tutti i punti della pista che tocca, più inizio, fine, dove finiscono le rampe e dove cambia larghezza
    const dove = [
      inizio,
      fine,
      ...[q.da + RAMPA, q.a - RAMPA, ...(q.larghi || []).map(l => l[0])].filter(s => s > inizio && s < fine)
    ];
    for (let i = Math.ceil(inizio / pista.passo); i * pista.passo < fine; i++)
      if (i * pista.passo > inizio) dove.push(i * pista.passo);
    dove.sort((a, b) => a - b);
    const stazioni = dove.filter((s, k) => !k || s - dove[k - 1] > 0.02),
      alto = TIPI[q.tipo].at(-1)[1] > 0,
      parti = TIPI[q.tipo].map(([f]) => f);
    if (alto) parti.push(1); // la costa dietro, quasi dritta fino al prato
    const m = parti.length;
    stazioni.forEach((s, k) => {
      const v = s / pista.passo,
        i = Math.floor(v + 1e-6),
        f = Math.max(0, v - i),
        a = P[i % n],
        b = P[(i + 1) % n],
        largo = largoA(q, s);
      parti.forEach((parte, j) => {
        const costa = alto && j === m - 1,
          d = parte * largo + (costa ? 0.06 : 0),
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
        if (strisce) uv.push(0.01 + 0.98 * parte * quanto, (s - q.da) / 4);
        else uv.push(d / 1.2, (s - q.da) / (tinte.length * (q.colore || pista.coloreCordoli)));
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
      if (strisce)
        STRISCE.forEach((c, k) => {
          g.fillStyle = c;
          g.fillRect((k * w) / 2, 0, w / 2, h);
        });
      else
        tinte.forEach((c, k) => {
          g.fillStyle = c;
          g.fillRect(0, (k * h) / tinte.length, w, h / tinte.length);
        });
      if (!strisce && pista.rossoCordoli) {
        // (la tela si legge dal basso, ma il rosso occupa comunque la sua parte di ogni giro)
        g.fillStyle = tinte[1];
        g.fillRect(0, h * pista.rossoCordoli, w, h);
      }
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
