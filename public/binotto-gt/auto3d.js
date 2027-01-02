// Binotto GT: l'auto disegnata nel codice (docs/binotto-gt.md, «Auto»). Davanti verso +z, ruote a terra (y = 0).
// Per il telefono i pezzi della scocca sono uniti in un solo disegno coi colori nei vertici: un'auto costa 7 disegni
// per fotogramma (scocca, luci dietro, 4 ruote, ombra) invece di 28, così ne stanno 8 in pista. La scocca beccheggia
// e rolla; le ruote girano e sterzano. Con l'abitacolo (solo l'auto di chi guida) ci sono cruscotto, montanti, tetto,
// porte e volante, che si vedono solo dalla vista da dentro.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { GT } from './fisica.js?v=fadb298910';

let condivisi = null; // ruota, ombra e cerchio uguali per tutte le auto
function pezziComuni() {
  if (condivisi) return condivisi;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#1b1c1f';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#c9ccd2';
  g.beginPath();
  g.arc(64, 64, 50, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2a2c31';
  for (let i = 0; i < 5; i++) {
    g.save();
    g.translate(64, 64);
    g.rotate((i * Math.PI * 2) / 5 + Math.PI / 5);
    g.beginPath();
    g.moveTo(-9, 14);
    g.lineTo(9, 14);
    g.lineTo(15, 46);
    g.lineTo(-15, 46);
    g.fill();
    g.restore();
  }
  g.fillStyle = '#e0b631';
  g.beginPath();
  g.arc(64, 64, 9, 0, Math.PI * 2);
  g.fill();
  const cerchio = new THREE.CanvasTexture(c);
  cerchio.colorSpace = THREE.SRGBColorSpace;
  // ruota in un pezzo solo: il fianco della gomma prende l'angolo scuro del disegno del cerchio
  const ruota = new THREE.CylinderGeometry(GT.raggio, GT.raggio, 0.27, 20, 1);
  const uv = ruota.attributes.uv;
  for (const gr of ruota.groups.filter(gr => gr.materialIndex === 0))
    for (let i = gr.start; i < gr.start + gr.count; i++) uv.setXY(ruota.index.getX(i), 0.02, 0.02);
  ruota.clearGroups();
  ruota.rotateZ(Math.PI / 2);
  const o = document.createElement('canvas');
  o.width = o.height = 64;
  const go = o.getContext('2d');
  const grad = go.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  go.fillStyle = grad;
  go.fillRect(0, 0, 64, 64);
  condivisi = {
    ruota,
    matRuota: new THREE.MeshLambertMaterial({ map: cerchio }),
    ombra: new THREE.PlaneGeometry(2.6, 5.4).rotateX(-Math.PI / 2),
    matOmbra: new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(o),
      transparent: true,
      depthWrite: false
    })
  };
  return condivisi;
}

// pezzo per l'unione: solo posizione, normali e colore
function pezzo(geo, colore, { pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(1, 1, 1)
    )
  );
  const c = new THREE.Color(colore);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// sagoma vista di lato (z avanti, y in su), estrusa per la larghezza
function sagoma(punti, larghezza, smusso = 0.06) {
  const s = new THREE.Shape();
  punti.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: larghezza - 2 * smusso,
    bevelEnabled: true,
    bevelThickness: smusso,
    bevelSize: smusso,
    bevelSegments: 2,
    curveSegments: 4
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate((larghezza - 2 * smusso) / 2, 0, 0);
  return geo;
}
const scatola = (x, y, z) => new THREE.BoxGeometry(x, y, z);

// posto di chi guida (guida a sinistra): occhi e volante
export const TESTA = [0.38, 1.07, -0.45];
const VOLANTE = [0.38, 0.87, 0.02];

// l'auto sulla strada: alla quota del terreno (stato.y) e inclinata come lui (stato.gx e gz, metri in su per metro verso
// x e z). Senza questi numeri è in piano (Binotto Rally)
// (corre e piega: in più, quanto la inclinano i cordoli sotto le ruote; appoggio, pista.js)
export function appoggia(gruppo, { x, y = 0, z, h, gx = 0, gz = 0, corre = 0, piega = 0 }) {
  const s = Math.sin(h),
    c = Math.cos(h),
    sale = s * gx + c * gz + corre, // davanti
    fianco = c * gx - s * gz + piega; // a sinistra
  gruppo.position.set(x, y, z);
  gruppo.rotation.set(-Math.atan(sale), h, Math.atan(fianco * Math.cos(Math.atan(sale))), 'YXZ');
}

export function creaAuto({ scocca = '#c8102e', striscia = '#f2c230', abitacolo = false } = {}) {
  const comuni = pezziComuni();
  const auto = new THREE.Group();
  const corpo = new THREE.Group(); // beccheggia e rolla
  auto.add(corpo);
  const nero = '#15161a',
    vetro = '#1d2a36';
  const parti = [
    // fiancata: muso basso, cofano lungo, coda tronca
    pezzo(
      sagoma(
        [
          [-2.2, 0.28],
          [2.15, 0.28],
          [2.28, 0.42],
          [2.2, 0.62],
          [0.9, 0.78],
          [-1.6, 0.84],
          [-2.22, 0.82],
          [-2.28, 0.55]
        ],
        1.86
      ),
      scocca
    ),
    // abitacolo coi vetri
    pezzo(
      sagoma(
        [
          [0.75, 0.76],
          [-0.05, 1.18],
          [-0.95, 1.2],
          [-1.75, 0.86]
        ],
        1.42,
        0.05
      ),
      vetro
    ),
    pezzo(scatola(1.2, 0.04, 0.8), scocca, { pos: [0, 1.2, -0.5] }),
    pezzo(scatola(0.3, 0.02, 1.35), striscia, { pos: [0, 0.71, 1.45], rot: [0.11, 0, 0] }),
    pezzo(scatola(0.3, 0.02, 0.8), striscia, { pos: [0, 1.225, -0.5] }),
    pezzo(scatola(1.84, 0.16, 4.3), nero, { pos: [0, 0.24, 0] }),
    pezzo(scatola(1.7, 0.05, 0.34), nero, { pos: [0, 1.08, -2.0], rot: [-0.12, 0, 0] })
  ];
  for (const x of [-0.55, 0.55]) parti.push(pezzo(scatola(0.05, 0.26, 0.16), nero, { pos: [x, 0.94, -2.0] }));
  for (const x of [-0.62, 0.62])
    parti.push(pezzo(scatola(0.42, 0.09, 0.08), '#fff6d8', { pos: [x, 0.55, 2.22], rot: [-0.6, 0, 0] }));
  for (const x of [-0.95, 0.95]) parti.push(pezzo(scatola(0.16, 0.1, 0.08), scocca, { pos: [x, 0.9, 0.55] }));
  const materiale = new THREE.MeshLambertMaterial({ vertexColors: true });
  corpo.add(new THREE.Mesh(mergeGeometries(parti), materiale));

  // luci dietro a parte: si accendono in frenata
  const stop = new THREE.MeshLambertMaterial({
    color: 0x7a0a0a,
    emissive: 0xff1a1a,
    emissiveIntensity: 0.25
  });
  corpo.add(
    new THREE.Mesh(
      mergeGeometries(
        [-0.62, 0.62].map(x => pezzo(scatola(0.46, 0.1, 0.05), '#ffffff', { pos: [x, 0.68, -2.3] }))
      ),
      stop
    )
  );

  // dentro: cruscotto, montanti, tetto, porte e volante (si vedono solo dalla vista da dentro)
  let interno = null,
    volante = null;
  const testa = new THREE.Object3D();
  testa.position.set(...TESTA);
  corpo.add(testa);
  if (abitacolo) {
    const scuro = '#202227',
      grigio = '#3a3d44';
    const pz = [
      // cruscotto, strumenti, pavimento coi sedili (copre la scocca sotto) e cielo del tetto
      pezzo(scatola(1.62, 0.2, 0.45), scuro, { pos: [0, 0.85, 0.45] }),
      pezzo(scatola(0.34, 0.1, 0.06), '#0d0e10', { pos: [0.38, 0.98, 0.26], rot: [-0.5, 0, 0] }),
      pezzo(scatola(1.64, 0.08, 1.6), '#2a2c31', { pos: [0, 0.89, -0.55] }),
      pezzo(scatola(1.36, 0.02, 0.95), grigio, { pos: [0, 1.18, -0.5] })
    ];
    // montanti del parabrezza, dal cofano al tetto
    for (const x of [-0.66, 0.66])
      pz.push(pezzo(scatola(0.06, 0.9, 0.06), scuro, { pos: [x, 0.97, 0.35], rot: [-1.09, 0, 0] }));
    // porte viste da dentro
    for (const x of [-0.86, 0.86]) pz.push(pezzo(scatola(0.04, 0.16, 1.7), grigio, { pos: [x, 0.92, -0.3] }));
    interno = new THREE.Mesh(mergeGeometries(pz), materiale);
    interno.visible = false;
    corpo.add(interno);
    const v = [
      pezzo(new THREE.TorusGeometry(0.15, 0.02, 6, 18), '#111111'),
      pezzo(scatola(0.26, 0.025, 0.02), '#2c2e33'),
      pezzo(scatola(0.025, 0.12, 0.02), '#2c2e33', { pos: [0, -0.06, 0] })
    ];
    volante = new THREE.Mesh(mergeGeometries(v), materiale);
    volante.position.set(...VOLANTE);
    volante.rotation.order = 'YXZ';
    volante.rotation.x = -0.55; // volante inclinato verso chi guida
    volante.visible = false;
    corpo.add(volante);
  }

  const ruote = [];
  for (let i = 0; i < 4; i++) {
    const perno = new THREE.Group(); // sterza
    const davanti = i < 2,
      sinistra = i % 2 === 0;
    perno.position.set((sinistra ? 1 : -1) * 0.8, GT.raggio, davanti ? GT.a : -GT.b);
    const ruota = new THREE.Mesh(comuni.ruota, comuni.matRuota);
    perno.add(ruota);
    auto.add(perno);
    ruote.push({ perno, ruota });
  }
  const ombra = new THREE.Mesh(comuni.ombra, comuni.matOmbra);
  ombra.position.y = 0.03;
  ombra.renderOrder = 1;
  auto.add(ombra);

  return {
    gruppo: auto,
    corpo,
    testa,
    // vista da dentro: si vedono cruscotto e volante
    dentro(si, senzaVolante = false) {
      if (interno) ((interno.visible = si), (volante.visible = si && !senzaVolante));
    },
    // auto degli altri vicina: un po' trasparente, perché si attraversa
    trasparenza(alfa) {
      const t = alfa < 1;
      if (materiale.transparent !== t) {
        materiale.transparent = stop.transparent = t;
        materiale.needsUpdate = stop.needsUpdate = true;
      }
      materiale.opacity = stop.opacity = alfa;
    },
    // auto della fisica (o ricostruita dalla rete) → disegno
    aggiorna(stato, compressioni) {
      appoggia(auto, stato);
      // la scocca si piega un po' più del vero, così si vede il peso che si sposta; sui cordoli trema
      corpo.rotation.set((stato.pitch || 0) * 1.4, 0, (stato.roll || 0) * 1.4, 'YXZ');
      const media = compressioni ? compressioni.reduce((a, b) => a + b, 0) / 4 : 0;
      corpo.position.y = -media * 0.6 + (stato.trema || 0);
      ruote.forEach((r, i) => {
        r.perno.rotation.y = i < 2 ? stato.sterzo || 0 : 0;
        r.ruota.rotation.x = stato.ruote ? stato.ruote[i].angolo : (stato.angolo ?? 0);
      });
      if (volante) volante.rotation.z = -Math.max(-2.4, Math.min(2.4, (stato.sterzo || 0) * 12));
      stop.emissiveIntensity = stato.frena ? 1.6 : 0.25;
    },
    togli() {
      auto.removeFromParent();
      materiale.dispose();
      stop.dispose();
      auto.traverse(
        o => o.isMesh && o.geometry !== comuni.ruota && o.geometry !== comuni.ombra && o.geometry.dispose()
      );
    }
  };
}
