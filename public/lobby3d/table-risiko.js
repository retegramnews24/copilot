// Risiko sul suo tavolo della sala tavoli (docs/risiko.md): il tabellone col mondo (le stesse figure della mappa del
// gioco), le armate dei quattro colori sui territori, i dadi e il mazzo delle carte. È una partita a metà, sempre la
// stessa: le armate sono dati qui sotto, un oggetto a istanze per tutte.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { MAPPE } from '../risiko/mappe.js?v=d80fc49ae6';
import { forme, TINTE, tintaZona } from '../risiko/mappa-vista.js?v=a08a607df5';

const PANNO = 0.835,
  LARGO = 1.5, // il tabellone, in metri
  SPESSO = 0.008,
  SU = 0.05; // un po' più in là del centro: davanti resta la scritta col nome del gioco

function figura(F) {
  const c = document.createElement('canvas');
  c.width = 1024;
  const k = 984 / F.w;
  c.height = Math.round(F.h * k + 40);
  const g = c.getContext('2d');
  g.fillStyle = '#c9a45c';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1d5468';
  g.fillRect(10, 10, c.width - 20, c.height - 20);
  g.translate(20, 20);
  g.scale(k, k);
  g.lineJoin = 'round';
  F.d.forEach((d, i) => {
    const p = new Path2D(d);
    g.fillStyle = tintaZona(MAPPE.mondo.zona[i]);
    g.fill(p);
    g.strokeStyle = '#14252c';
    g.lineWidth = 1.2 / k;
    g.stroke(p);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { tex: t, alto: (LARGO * c.height) / c.width, k: LARGO / c.width, scala: k };
}
// una pedina: base tonda, corpo a cono e testa
function pedina() {
  const pezzi = [
    new THREE.CylinderGeometry(0.0115, 0.0125, 0.005, 12).translate(0, 0.0025, 0),
    new THREE.CylinderGeometry(0.004, 0.0095, 0.021, 10).translate(0, 0.0155, 0),
    new THREE.SphereGeometry(0.0068, 10, 8).translate(0, 0.029, 0)
  ];
  return mergeGeometries(pezzi);
}
function facciaDado(n, colore) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = colore;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff';
  const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[
    n
  ];
  for (const i of P) {
    g.beginPath();
    g.arc(16 + (i % 3) * 16, 16 + Math.floor(i / 3) * 16, 6, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 });
}

export async function buildRisikoTable(x, z) {
  const F = await forme('mondo'),
    { tex, alto, k, scala } = figura(F),
    fuori = [];
  const bordo = new THREE.MeshStandardMaterial({ color: '#3a2618', roughness: 0.6 });
  const piano = new THREE.Mesh(new THREE.BoxGeometry(LARGO, SPESSO, alto), [
    bordo,
    bordo,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }),
    bordo,
    bordo,
    bordo
  ]);
  piano.position.set(x, PANNO + SPESSO / 2, z - SU);
  piano.castShadow = piano.receiveShadow = true;
  fuori.push(piano);
  const cima = PANNO + SPESSO;
  // le armate: a ogni territorio un colore e da 1 a 4 pedine, sempre uguali (niente caso, così l'impronta non cambia)
  const COLORI = [TINTE.rosso, TINTE.blu, TINTE.verde, TINTE.giallo].map(c => new THREE.Color(c)),
    posti = [];
  F.c.forEach(([mx, my], i) => {
    const chi = (MAPPE.mondo.zona[i] * 3 + ((i * 7) % 5 > 2 ? 1 : 0)) % 4,
      n = 1 + ((i * 5 + 2) % 4);
    for (let j = 0; j < n; j++) {
      const a = i + (j * Math.PI * 2) / n,
        r = n === 1 ? 0 : 0.0155;
      posti.push([
        x - LARGO / 2 + (20 + mx * scala) * k + r * Math.cos(a),
        z - SU - alto / 2 + (20 + my * scala) * k + r * Math.sin(a),
        chi
      ]);
    }
  });
  const armate = new THREE.InstancedMesh(
      pedina(),
      new THREE.MeshStandardMaterial({ roughness: 0.38 }),
      posti.length
    ),
    m = new THREE.Matrix4();
  posti.forEach(([px, pz, chi], i) => {
    armate.setMatrixAt(i, m.makeTranslation(px, cima, pz));
    armate.setColorAt(i, COLORI[chi]);
  });
  armate.castShadow = true;
  fuori.push(armate);
  // tre dadi rossi davanti a chi attacca, tre blu davanti a chi difende
  const lato = 0.026,
    cubo = new THREE.BoxGeometry(lato, lato, lato);
  for (const [colore, sx, su] of [
    [TINTE.rosso, -1, [6, 5, 3]],
    [TINTE.blu, 1, [5, 2, 1]]
  ]) {
    const facce = [2, 5, 0, 1, 3, 4].map(n => (n ? facciaDado(n, colore) : null));
    su.forEach((n, i) => {
      const mat = facce.slice();
      mat[2] = facciaDado(n, colore);
      const d = new THREE.Mesh(cubo, mat);
      d.position.set(x + sx * (0.62 + i * 0.045), PANNO + lato / 2, z + 0.47 + (i % 2) * 0.035);
      d.rotation.y = 0.5 + i * 1.1;
      d.castShadow = true;
      fuori.push(d);
    });
  }
  // il mazzo delle carte dei territori
  const mazzo = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.02, 0.11),
    new THREE.MeshStandardMaterial({ color: '#7d2f24', roughness: 0.6 })
  );
  mazzo.position.set(x - 0.45, PANNO + 0.01, z + 0.5);
  mazzo.rotation.y = 0.25;
  mazzo.castShadow = true;
  fuori.push(mazzo);
  return fuori;
}
