// Risiko sul suo tavolo della sala tavoli (docs/risiko.md): il tabellone aperto col mondo (le stesse figure della mappa del
// gioco) e la scritta RISIKO, i carri armati dei quattro colori sui territori, i dadi e il mazzo delle carte. È una partita a metà, sempre la
// stessa: le armate sono dati qui sotto, un oggetto a istanze per tutte.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { MAPPE } from '../risiko/mappe.js?v=d80fc49ae6';
import { forme, TINTE, tintaZona } from '../risiko/mappa-vista.js?v=fb57c013db';

const PANNO = 0.835,
  LARGO = 1.5, // il tabellone, in metri
  SPESSO = 0.008,
  FASCIA = 112, // la fascia col nome, in punti dell'immagine
  SU = 0.1; // un po' più in là del centro: davanti resta la scritta col nome del gioco

function figura(F) {
  const c = document.createElement('canvas');
  c.width = 1024;
  const k = 984 / F.w;
  c.height = Math.round(F.h * k + 40) + FASCIA;
  const g = c.getContext('2d');
  g.fillStyle = '#c9a45c';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1d5468';
  g.fillRect(10, 10, c.width - 20, c.height - 20);
  // la fascia col nome, dal lato di chi si siede
  const su = c.height - FASCIA;
  g.fillStyle = '#7d1f1a';
  g.fillRect(10, su, c.width - 20, FASCIA - 10);
  g.fillStyle = '#c9a45c';
  g.fillRect(10, su, c.width - 20, 4);
  g.font = '900 84px Georgia, "Times New Roman", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 8;
  g.lineJoin = 'round';
  g.strokeStyle = '#2a0d0a';
  g.fillStyle = '#ffd766';
  [...'RISIKO'].forEach((l, i) => {
    const lx = c.width / 2 + (i - 2.5) * 118;
    g.strokeText(l, lx, su + FASCIA / 2);
    g.fillText(l, lx, su + FASCIA / 2);
  });
  g.save();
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
  g.restore();
  // la piega: il tabellone si apre in due metà
  g.fillStyle = '#0008';
  g.fillRect(c.width / 2 - 1.5, 0, 3, c.height);
  g.fillStyle = '#fff3';
  g.fillRect(c.width / 2 + 1.5, 0, 1.5, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { tex: t, alto: (LARGO * c.height) / c.width, k: LARGO / c.width, scala: k };
}
// un carro armato: cingoli, scafo, torretta e cannone (il davanti verso +x)
function carro() {
  return mergeGeometries([
    new THREE.BoxGeometry(0.03, 0.007, 0.005).translate(0, 0.0035, 0.0075),
    new THREE.BoxGeometry(0.03, 0.007, 0.005).translate(0, 0.0035, -0.0075),
    new THREE.BoxGeometry(0.026, 0.007, 0.012).translate(0, 0.0065, 0),
    new THREE.CylinderGeometry(0.005, 0.0068, 0.006, 12).translate(-0.002, 0.013, 0),
    new THREE.CylinderGeometry(0.0013, 0.0013, 0.018, 8).rotateZ(Math.PI / 2).translate(0.011, 0.0135, 0)
  ]);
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
  // le armate: a ogni territorio un colore e da 1 a 3 carri, sempre uguali (niente caso, così l'impronta non cambia)
  const COLORI = [TINTE.rosso, TINTE.blu, TINTE.verde, TINTE.giallo].map(c => new THREE.Color(c)),
    posti = [];
  F.c.forEach(([mx, my], i) => {
    const chi = (MAPPE.mondo.zona[i] * 3 + ((i * 7) % 5 > 2 ? 1 : 0)) % 4,
      n = 1 + ((i * 5 + 2) % 3);
    for (let j = 0; j < n; j++) {
      const a = i + (j * Math.PI * 2) / n,
        r = n === 1 ? 0 : 0.018;
      posti.push([
        x - LARGO / 2 + (20 + mx * scala) * k + r * Math.cos(a),
        z - SU - alto / 2 + (20 + my * scala) * k + r * Math.sin(a),
        chi,
        a * 1.7
      ]);
    }
  });
  const armate = new THREE.InstancedMesh(
      carro(),
      new THREE.MeshStandardMaterial({ roughness: 0.38 }),
      posti.length
    ),
    m = new THREE.Matrix4();
  posti.forEach(([px, pz, chi, giro], i) => {
    armate.setMatrixAt(i, m.makeRotationY(giro).setPosition(px, cima, pz));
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
