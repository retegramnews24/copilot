// Binotto Rally: l'auto da rally anni '70 nostra, fatta nel codice come quella di Binotto GT (docs/binotto-rally.md,
// «Auto»). Davanti verso +z, ruote a terra. Pezzi della scocca uniti in un disegno coi colori nei vertici, contorno
// nero, adesivi (numero di gara e fascia BINOTTO) in un disegno a parte, quattro ruote, ombra. La scocca rolla e
// beccheggia più del vero (cartone). L'auto fantasma (gli altri, online) ha i suoi materiali e da vicino diventa
// trasparente.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { compressioni } from '../binotto-gt/fisica.js?v=fadb298910';
import { RALLY } from './auto-rally.js?v=ccdd5c4b2a';
import { toon, conContorno, pezzo, scatola, tela, ombraMat } from './grafica.js?v=de5f3a054b';

export const LIVREE = {
  rosso: { scocca: '#c8102e', striscia: '#e8c35a', tetto: '#c8102e', cerchi: '#e9e6df' },
  bianco: { scocca: '#f1eee6', striscia: '#c8102e', tetto: '#e8c35a', cerchi: '#d9b24a' },
  nero: { scocca: '#1d1f24', striscia: '#e8c35a', tetto: '#1d1f24', cerchi: '#e8c35a' },
  azzurro: { scocca: '#2f6fb5', striscia: '#e8c35a', tetto: '#f1eee6', cerchi: '#e9e6df' }
};

// adesivi di gara (numero nel tondo bianco e fascia BINOTTO del parabrezza), un materiale per numero e tipo
const adesivi = new Map();
function adesiviDi(numero, fantasma) {
  const k = numero + (fantasma ? 'f' : '');
  if (!adesivi.has(k)) {
    const map = tela(512, 256, (g, w) => {
      g.clearRect(0, 0, w, 256);
      g.fillStyle = '#fbfaf5';
      g.beginPath();
      g.arc(128, 128, 112, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 12;
      g.strokeStyle = '#111';
      g.stroke();
      g.fillStyle = '#111';
      g.font = '900 ' + (String(numero).length > 2 ? 100 : 136) + 'px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(numero), 128, 136);
      g.fillStyle = '#15161a';
      g.fillRect(256, 0, 256, 64);
      g.fillStyle = '#e8c35a';
      g.font = '900 44px system-ui, sans-serif';
      g.fillText('BINOTTO', 384, 34);
    });
    adesivi.set(k, toon({ map, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  return adesivi.get(k);
}
function regione(geo, u0, v0, u1, v1) {
  const uv = geo.attributes.uv;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  return geo;
}
function sagoma(punti, larghezza, smusso = 0.05) {
  const s = new THREE.Shape();
  punti.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: larghezza - 2 * smusso,
    bevelEnabled: true,
    bevelThickness: smusso,
    bevelSize: smusso,
    bevelSegments: 1,
    curveSegments: 2
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate((larghezza - 2 * smusso) / 2, 0, 0);
  return geo;
}
const ruotaGeo = mergeGeometries([
  pezzo(new THREE.CylinderGeometry(RALLY.raggio, RALLY.raggio, 0.22, 12).rotateZ(Math.PI / 2), '#1b1a1a'),
  ...[1, -1].map(l =>
    pezzo(new THREE.CircleGeometry(0.19, 10).rotateY((l * Math.PI) / 2), '#ffffff', {
      pos: [l * 0.113, 0, 0]
    })
  ),
  ...[1, -1].map(l =>
    pezzo(new THREE.CircleGeometry(0.06, 6).rotateY((l * Math.PI) / 2), '#222222', { pos: [l * 0.116, 0, 0] })
  )
]);
const matMio = toon({ vertexColors: true });

export function creaAuto({ livrea = 'rosso', numero = 21, fantasma = false } = {}) {
  // livrea: un nome di LIVREE o i colori (online: scocca come la maglietta, striscia come i pantaloncini)
  const L =
    typeof livrea === 'object' && livrea ? { ...LIVREE.rosso, ...livrea } : LIVREE[livrea] || LIVREE.rosso;
  // il fantasma ha un materiale suo, perché da vicino diventa trasparente
  const matCorpo = fantasma ? toon({ vertexColors: true }) : matMio;
  const matAdesivi = adesiviDi(numero, fantasma);
  const gruppo = new THREE.Group();
  const corpo = new THREE.Group();
  gruppo.add(corpo);
  const nero = '#17181c',
    cromo = '#c9ccd2',
    vetro = '#22313f';
  const parti = [
    // scocca bassa e squadrata: muso dritto, cofano lungo, coda corta
    pezzo(
      sagoma(
        [
          [1.95, 0.3],
          [1.99, 0.5],
          [1.92, 0.7],
          [0.55, 0.8],
          [-1.65, 0.84],
          [-1.95, 0.8],
          [-1.99, 0.5],
          [-1.95, 0.3]
        ],
        1.62
      ),
      L.scocca
    ),
    // abitacolo coi vetri, tetto e montanti
    pezzo(
      sagoma(
        [
          [0.55, 0.78],
          [0.05, 1.2],
          [-1.0, 1.22],
          [-1.68, 0.84]
        ],
        1.4,
        0.04
      ),
      vetro
    ),
    pezzo(scatola(1.3, 0.05, 1.04), L.tetto, { pos: [0, 1.235, -0.47] }),
    ...[-0.69, 0.69].map(x =>
      pezzo(scatola(0.06, 0.62, 0.07), L.scocca, { pos: [x, 1.0, 0.3], rot: [-0.87, 0, 0] })
    ),
    ...[-0.71, 0.71].map(x => pezzo(scatola(0.05, 0.4, 0.12), L.scocca, { pos: [x, 1.02, -0.45] })),
    ...[-0.69, 0.69].map(x =>
      pezzo(scatola(0.06, 0.48, 0.1), L.scocca, { pos: [x, 1.02, -1.35], rot: [0.75, 0, 0] })
    ),
    // parafanghi allargati neri e paraspruzzi
    ...[1.1, -1.2].flatMap(z =>
      [-0.84, 0.84].map(x => pezzo(scatola(0.12, 0.2, 0.95), nero, { pos: [x, 0.62, z] }))
    ),
    ...[1.1 - 0.42, -1.2 - 0.45].flatMap(z =>
      [-0.66, 0.66].map(x => pezzo(scatola(0.28, 0.3, 0.03), nero, { pos: [x, 0.3, z] }))
    ),
    // paraurti cromati, griglia, fanali dietro
    pezzo(scatola(1.66, 0.12, 0.14), cromo, { pos: [0, 0.4, 2.0] }),
    pezzo(scatola(1.66, 0.12, 0.14), cromo, { pos: [0, 0.4, -2.0] }),
    pezzo(scatola(1.0, 0.16, 0.03), nero, { pos: [0, 0.57, 1.97] }),
    ...[-0.6, 0.6].map(x => pezzo(scatola(0.32, 0.12, 0.03), '#d8261c', { pos: [x, 0.66, -1.98] })),
    // barra coi quattro fari da rally
    pezzo(scatola(1.34, 0.06, 0.06), nero, { pos: [0, 0.62, 2.07] }),
    ...[-0.48, -0.16, 0.16, 0.48].flatMap(x => [
      pezzo(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10).rotateX(Math.PI / 2), nero, {
        pos: [x, 0.66, 2.1]
      }),
      pezzo(new THREE.CircleGeometry(0.09, 10), '#fff1a8', { pos: [x, 0.66, 2.152] })
    ]),
    // strisce: doppia sul cofano, due lungo i fianchi
    ...[-0.15, 0.15].map(x =>
      pezzo(scatola(0.17, 0.02, 1.36), L.striscia, { pos: [x, 0.768, 1.23], rot: [0.074, 0, 0] })
    ),
    ...[-0.822, 0.822].map(x => pezzo(scatola(0.02, 0.07, 3.7), L.striscia, { pos: [x, 0.36, 0] })),
    ...[-0.822, 0.822].map(x => pezzo(scatola(0.02, 0.035, 3.7), L.striscia, { pos: [x, 0.74, 0] })),
    // presa d'aria sul tetto, specchietti, scarico, spoiler dietro
    pezzo(scatola(0.5, 0.06, 0.3), nero, { pos: [0, 1.28, -0.05] }),
    ...[-0.86, 0.86].map(x => pezzo(scatola(0.1, 0.08, 0.12), nero, { pos: [x, 0.93, 0.5] })),
    pezzo(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 6).rotateX(Math.PI / 2), '#555', {
      pos: [-0.5, 0.25, -2.04]
    }),
    pezzo(scatola(1.5, 0.05, 0.2), nero, { pos: [0, 0.86, -1.88], rot: [-0.25, 0, 0] })
  ];
  const corpoGeo = mergeGeometries(parti);
  const scocca = new THREE.Mesh(corpoGeo, matCorpo);
  const bordo = conContorno(scocca);
  corpo.add(scocca, bordo);
  // numeri di gara (porte e tetto) e fascia BINOTTO sul parabrezza
  const tondo = () => regione(new THREE.PlaneGeometry(0.42, 0.42), 0, 0, 0.5, 1);
  const adesiviGeo = mergeGeometries([
    tondo()
      .rotateY(Math.PI / 2)
      .translate(0.826, 0.57, -0.2),
    tondo()
      .rotateY(-Math.PI / 2)
      .translate(-0.826, 0.57, -0.2),
    regione(new THREE.PlaneGeometry(0.62, 0.62), 0, 0, 0.5, 1)
      .rotateZ(Math.PI)
      .rotateX(-Math.PI / 2)
      .translate(0, 1.266, -0.6),
    regione(new THREE.PlaneGeometry(1.2, 0.15), 0.5, 0.75, 1, 1).rotateX(-0.87).translate(0, 1.16, 0.19)
  ]);
  corpo.add(new THREE.Mesh(adesiviGeo, matAdesivi));
  // ruote coi cerchi del colore della livrea
  const geoR = ruotaGeo.clone();
  {
    const cerchio = new THREE.Color(L.cerchi),
      c = geoR.attributes.color;
    for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.9) c.setXYZ(i, cerchio.r, cerchio.g, cerchio.b);
  }
  const ruote = [];
  for (let i = 0; i < 4; i++) {
    const perno = new THREE.Group();
    perno.position.set(
      ((i % 2 === 0 ? 1 : -1) * RALLY.carreggiata) / 2,
      RALLY.raggio,
      i < 2 ? RALLY.a : -RALLY.b
    );
    const ruota = new THREE.Mesh(geoR, matCorpo);
    perno.add(ruota);
    gruppo.add(perno);
    ruote.push({ perno, ruota });
  }
  const ombra = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8).rotateX(-Math.PI / 2), ombraMat);
  ombra.position.y = 0.05;
  ombra.renderOrder = 1;
  gruppo.add(ombra);
  return {
    gruppo,
    // solo per il fantasma: trasparenza da vicino (1 = piena), contorno spento quando è trasparente
    trasparenza(alfa) {
      const t = alfa < 1;
      for (const m of [matCorpo, matAdesivi]) {
        if (m.transparent !== t) ((m.transparent = t), (m.needsUpdate = true));
        m.opacity = alfa;
      }
      bordo.visible = !t;
    },
    // stato della fisica (o ricostruito dalla rete) → disegno
    aggiorna(a) {
      gruppo.position.set(a.x, 0, a.z);
      gruppo.rotation.y = a.h;
      corpo.rotation.set((a.pitch || 0) * 2.2, 0, (a.roll || 0) * 2.2, 'YXZ');
      const comp = a.ruote && a.def ? compressioni(a) : [0, 0, 0, 0];
      corpo.position.y = 0.04 - ((comp[0] + comp[1] + comp[2] + comp[3]) / 4) * 0.6;
      ruote.forEach((r, i) => {
        r.perno.rotation.y = i < 2 ? a.sterzo || 0 : 0;
        r.ruota.rotation.x = a.ruote ? a.ruote[i].angolo : a.angolo || 0;
      });
    },
    togli() {
      gruppo.removeFromParent();
      for (const g of [corpoGeo, adesiviGeo, geoR, bordo.geometry, ombra.geometry]) g.dispose();
      if (fantasma) matCorpo.dispose();
    }
  };
}
