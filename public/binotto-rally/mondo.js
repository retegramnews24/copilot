// Binotto Rally: il paesaggio di una prova speciale (docs/binotto-rally.md, «Aspetto»), costruito quando si sceglie
// la prova e tolto quando si cambia: terreno a chiazze con colline basse lontano dalla strada (la fisica è in piano,
// quindi vicino alla strada tutto è piatto), nastro dello sterrato coi solchi e la gobba, pini e latifoglie
// (InstancedMesh con l'ombra tonda sotto), sassi, staccionate all'esterno delle curve strette, balle di fieno nei
// tornanti, montagne lontane, portali del via e dell'arrivo. Colori dalla tavolozza della prova.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { LARGHEZZA as W, BORDO, MURO } from './prove.js?v=d2f999ef4a';
import {
  toon,
  conContorno,
  piatta,
  pezzo,
  scatola,
  tela,
  ombraMat,
  casuale
} from './grafica.js?v=de5f3a054b';

export const TAVOLOZZE = {
  estate: { sterrato: '#c69a63', prato: '#8fbf55', alberi: '#3f8c4c', cielo: '#bfe2f0' },
  autunno: { sterrato: '#b9845a', prato: '#b3ad52', alberi: '#d2802f', cielo: '#f1dcb8' },
  sera: { sterrato: '#a8775a', prato: '#6f8f52', alberi: '#2f5d4f', cielo: '#f2a877' },
  inverno: { sterrato: '#b7aaa0', prato: '#eef3f6', alberi: '#2f5a48', cielo: '#d5e3ee' },
  secca: { sterrato: '#d2a56b', prato: '#c2b25a', alberi: '#6f8a3c', cielo: '#cfe3ea' }
};
const ALBERI = 1600; // quanti alberi (scelta della pagina di prova: 1.600, a 144 fotogrammi al secondo)
const SASSI = 120;

const mat4 = new THREE.Matrix4(),
  quat = new THREE.Quaternion(),
  v3 = new THREE.Vector3(),
  sc3 = new THREE.Vector3(),
  asseY = new THREE.Vector3(0, 1, 0);
const col = c => new THREE.Color(c);
const liscia = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// leggero: meno alberi e sassi (gli schermi dei cabinati del rally nella Lobby 3D, gt-cabinato.js)
export function creaMondo(scena, strada, nomeTavolozza, { leggero = false } = {}) {
  const quantiAlberi = leggero ? 500 : ALBERI,
    quantiSassi = leggero ? 40 : SASSI;
  const T = TAVOLOZZE[nomeTavolozza] || TAVOLOZZE.estate;
  const SP = strada.punti,
    NS = SP.length;
  const idx = s => Math.max(0, Math.min(NS - 1, Math.round(s / strada.passo)));
  const gruppo = new THREE.Group();
  const caso = casuale(777);

  // distanza dalla strada: griglia dei campioni (celle di 30 m)
  const CELLA = 30;
  const griglia = new Map();
  for (const p of SP) {
    const k = Math.floor(p.x / CELLA) + ',' + Math.floor(p.z / CELLA);
    if (!griglia.has(k)) griglia.set(k, []);
    griglia.get(k).push(p);
  }
  function distStrada(x, z) {
    const cx = Math.floor(x / CELLA),
      cz = Math.floor(z / CELLA);
    let best = Infinity;
    for (let i = -2; i <= 2; i++)
      for (let k = -2; k <= 2; k++) {
        const l = griglia.get(cx + i + ',' + (cz + k));
        if (l) for (const p of l) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
      }
    return Math.sqrt(best);
  }
  function quota(x, z, d = distStrada(x, z)) {
    const k = liscia(28, 60, d);
    if (!k) return 0;
    return (
      k *
      (9 + 8 * Math.sin(x * 0.012 + 1.3) * Math.cos(z * 0.0105 - 0.4) + 4 * Math.sin(x * 0.031 + z * 0.027))
    );
  }

  // cielo e nebbia
  scena.background = col(T.cielo);
  scena.fog = new THREE.Fog(col(T.cielo), 60, 360);

  // terreno: prato a chiazze (piatte, per triangolo)
  const R = strada.riquadro;
  const MX = (R.x0 + R.x1) / 2,
    MZ = (R.z0 + R.z1) / 2;
  const terrenoGeo = piatta(
    new THREE.PlaneGeometry(1500, 1500, 60, 60).rotateX(-Math.PI / 2).translate(MX, 0, MZ)
  );
  {
    const pos = terrenoGeo.attributes.position;
    const cache = new Map();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i),
        k = x.toFixed(1) + ',' + z.toFixed(1);
      if (!cache.has(k)) cache.set(k, quota(x, z) - 0.05);
      pos.setY(i, cache.get(k));
    }
    terrenoGeo.computeVertexNormals();
    const c = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 3) {
      tmp.set(T.prato).offsetHSL((caso() - 0.5) * 0.02, 0, (caso() - 0.5) * 0.05);
      for (let k = 0; k < 3; k++) c.set([tmp.r, tmp.g, tmp.b], (i + k) * 3);
    }
    terrenoGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  gruppo.add(new THREE.Mesh(terrenoGeo, toon({ vertexColors: true })));

  // nastro della strada: bordo, sterrato coi due solchi e la gobba in mezzo, bordo
  {
    const LATI = [-(W / 2 + BORDO), -W / 2, -1.7, -1.1, -0.45, 0.45, 1.1, 1.7, W / 2, W / 2 + BORDO];
    const TIPI = [
      'prato',
      'sterrato',
      'sterrato',
      'solco',
      'gobba',
      'gobba',
      'solco',
      'sterrato',
      'sterrato',
      'prato'
    ];
    const sterrato = col(T.sterrato);
    const colori = {
      sterrato,
      solco: sterrato.clone().multiplyScalar(0.84),
      gobba: sterrato.clone().lerp(col('#ffffff'), 0.12),
      prato: col(T.prato).lerp(sterrato, 0.25)
    };
    const cols = LATI.length;
    const pos = new Float32Array(NS * cols * 3),
      c = new Float32Array(NS * cols * 3);
    const indici = [];
    for (let i = 0; i < NS; i++) {
      const p = SP[i],
        v = 1 + (caso() - 0.5) * 0.07;
      for (let k = 0; k < cols; k++) {
        const l = LATI[k],
          b = colori[TIPI[k]];
        pos.set(
          [p.x + p.sx * l, k === 0 || k === cols - 1 ? -0.02 : 0.02, p.z + p.sz * l],
          (i * cols + k) * 3
        );
        c.set([b.r * v, b.g * v, b.b * v], (i * cols + k) * 3);
      }
    }
    for (let i = 0; i < NS - 1; i++)
      for (let k = 0; k < cols - 1; k++) {
        const a = i * cols + k,
          d = a + cols;
        indici.push(a, d, a + 1, a + 1, d, d + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex(indici);
    g.computeVertexNormals();
    gruppo.add(new THREE.Mesh(g, toon({ vertexColors: true })));
  }

  // bosco: pini a tre coni e latifoglie a palla, con tronco e ombra tonda
  const pini = [],
    tondi = [];
  {
    let prove = 0;
    while (pini.length + tondi.length < quantiAlberi && prove++ < 100000) {
      const x = R.x0 - 230 + caso() * (R.x1 - R.x0 + 460),
        z = R.z0 - 230 + caso() * (R.z1 - R.z0 + 460);
      const d = distStrada(x, z);
      if (d < MURO + 0.9) continue;
      if (d > 60 && caso() > 0.5) continue; // più fitto vicino alla strada
      if (d === Infinity && caso() > 0.35) continue;
      const a = { x, z, y: quota(x, z, d), s: 0.75 + caso() * 0.75, r: caso() * Math.PI * 2, t: caso() };
      (caso() < 0.27 ? tondi : pini).push(a);
    }
  }
  const pinoGeo = piatta(
    mergeGeometries([
      new THREE.ConeGeometry(1.7, 2.6, 6).translate(0, 2.3, 0),
      new THREE.ConeGeometry(1.3, 2.2, 6).translate(0, 3.6, 0),
      new THREE.ConeGeometry(0.85, 1.8, 6).translate(0, 4.8, 0)
    ])
  );
  const tondoGeo = piatta(new THREE.IcosahedronGeometry(1.7, 0).scale(1, 1.15, 1).translate(0, 3.2, 0));
  const troncoGeo = piatta(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 5).translate(0, 0.9, 0));
  const pinoMesh = new THREE.InstancedMesh(pinoGeo, toon({ color: 0xffffff }), Math.max(1, pini.length));
  const tondoMesh = new THREE.InstancedMesh(tondoGeo, toon({ color: 0xffffff }), Math.max(1, tondi.length));
  const tutti = [...pini, ...tondi];
  const troncoMesh = new THREE.InstancedMesh(troncoGeo, toon({ color: 0x6b4a2e }), Math.max(1, tutti.length));
  const ombre = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2),
    ombraMat,
    Math.max(1, tutti.length)
  );
  ombre.renderOrder = 1;
  const tmp = new THREE.Color();
  const metti = (lista, mesh, colore) =>
    lista.forEach((a, i) => {
      quat.setFromAxisAngle(asseY, a.r);
      mesh.setMatrixAt(
        i,
        mat4.compose(v3.set(a.x, a.y, a.z), quat, sc3.set(a.s, a.s * (0.9 + a.t * 0.3), a.s))
      );
      mesh.setColorAt(i, colore(tmp, a));
    });
  metti(pini, pinoMesh, (c, a) =>
    c.set(T.alberi).offsetHSL((a.t - 0.5) * 0.04, (a.r / 6.3 - 0.5) * 0.1, (a.s - 1.1) * 0.12)
  );
  metti(tondi, tondoMesh, (c, a) => {
    c.set(T.alberi).offsetHSL(0.03 + (a.t - 0.5) * 0.08, 0.05, 0.06 + (a.s - 1.1) * 0.15);
    if (nomeTavolozza === 'autunno' && a.t < 0.5) c.set(a.t < 0.25 ? '#c4552c' : '#e0a83a');
    return c;
  });
  pinoMesh.count = pini.length;
  tondoMesh.count = tondi.length;
  tutti.forEach((a, i) => {
    quat.setFromAxisAngle(asseY, a.r);
    troncoMesh.setMatrixAt(
      i,
      mat4.compose(v3.set(a.x, a.y, a.z), quat, sc3.set(a.s, a.s * (0.9 + a.t * 0.3), a.s))
    );
    ombre.setMatrixAt(i, mat4.compose(v3.set(a.x, a.y + 0.04, a.z), quat, sc3.set(a.s, 1, a.s)));
  });
  gruppo.add(pinoMesh, tondoMesh, troncoMesh, ombre, conContorno(pinoMesh), conContorno(tondoMesh));

  // sassi tra la strada e il bosco
  const sassi = new THREE.InstancedMesh(
    piatta(new THREE.DodecahedronGeometry(0.7, 0)),
    toon({ color: 0x9a948a }),
    quantiSassi
  );
  for (let i = 0; i < quantiSassi;) {
    const p = SP[Math.floor(caso() * NS)];
    const lato = (caso() < 0.5 ? -1 : 1) * (W / 2 + BORDO + 0.4 + caso() * 9);
    const x = p.x + p.sx * lato,
      z = p.z + p.sz * lato;
    if (distStrada(x, z) < W / 2 + BORDO + 0.3) continue;
    const s = 0.4 + caso() * 1.1;
    quat.setFromEuler(new THREE.Euler(caso() * 3, caso() * 3, caso() * 3));
    sassi.setMatrixAt(
      i++,
      mat4.compose(v3.set(x, quota(x, z) + 0.1 * s, z), quat, sc3.set(s * 1.3, s * 0.7, s))
    );
  }
  gruppo.add(sassi, conContorno(sassi));

  // staccionata di legno all'esterno delle curve strette (un pezzo ogni 4 m) e balle di fieno nei tornanti
  const posti = [];
  for (let i = 0; i < NS - 2; i += 2) {
    const p = SP[i];
    if (Math.abs(p.curva) < 1 / 75 || p.s < strada.via - 20 || p.s > strada.arrivo + 30) continue;
    const lato = -Math.sign(p.curva) * (MURO - 0.15),
      q = SP[i + 2];
    posti.push({
      x: p.x + p.sx * lato,
      z: p.z + p.sz * lato,
      x2: q.x + q.sx * lato,
      z2: q.z + q.sz * lato,
      lato,
      p
    });
  }
  if (posti.length) {
    const pezzoStaccionata = mergeGeometries([
      pezzo(scatola(0.16, 1.15, 0.16), '#6e4b2c', { pos: [0, 0.57, 0] }),
      pezzo(scatola(0.07, 0.13, 4.0), '#a8743f', { pos: [0, 0.95, 2.0] }),
      pezzo(scatola(0.07, 0.13, 4.0), '#9a6a39', { pos: [0, 0.55, 2.0] })
    ]);
    const staccionata = new THREE.InstancedMesh(pezzoStaccionata, toon({ vertexColors: true }), posti.length);
    posti.forEach((f, i) => {
      quat.setFromAxisAngle(asseY, Math.atan2(f.x2 - f.x, f.z2 - f.z));
      staccionata.setMatrixAt(
        i,
        mat4.compose(v3.set(f.x, 0, f.z), quat, sc3.set(1, 1, Math.hypot(f.x2 - f.x, f.z2 - f.z) / 4))
      );
    });
    gruppo.add(staccionata, conContorno(staccionata));
    const balle = posti.filter((f, i) => i % 3 === 0 && Math.abs(f.p.curva) > 1 / 30);
    if (balle.length) {
      const fieno = new THREE.InstancedMesh(
        piatta(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 8).rotateZ(Math.PI / 2).translate(0, 0.6, 0)),
        toon({ color: nomeTavolozza === 'inverno' ? 0xe9e4d6 : 0xd9b24a }),
        balle.length
      );
      balle.forEach((f, i) => {
        const fuori = Math.sign(f.lato) * (Math.abs(f.lato) + 1.5);
        quat.setFromAxisAngle(asseY, Math.atan2(f.p.tx, f.p.tz));
        fieno.setMatrixAt(
          i,
          mat4.compose(v3.set(f.p.x + f.p.sx * fuori, 0, f.p.z + f.p.sz * fuori), quat, sc3.set(1, 1, 1))
        );
      });
      gruppo.add(fieno, conContorno(fieno));
    }
  }

  // montagne lontane (senza nebbia, color cielo un po' più scuro)
  {
    const pz = [];
    const c2 = casuale(99);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + c2() * 0.2,
        d = 820 + c2() * 160,
        h = 90 + c2() * 140,
        r = 140 + c2() * 120;
      pz.push(
        new THREE.ConeGeometry(r, h, 5 + Math.floor(c2() * 3))
          .translate(MX + Math.cos(a) * d, h / 2 - 10, MZ + Math.sin(a) * d)
          .toNonIndexed()
      );
    }
    const colore = col(T.cielo).lerp(col('#4f6a72'), 0.45);
    if (nomeTavolozza === 'inverno') colore.lerp(col('#ffffff'), 0.3);
    gruppo.add(new THREE.Mesh(piatta(mergeGeometries(pz)), toon({ color: colore, fog: false })));
  }

  // portali del via e dell'arrivo con la linea a scacchi
  const scacchi = tela(64, 16, g => {
    for (let i = 0; i < 16; i++)
      for (let k = 0; k < 4; k++) {
        g.fillStyle = (i + k) % 2 ? '#111' : '#f5f2ea';
        g.fillRect(i * 4, k * 4, 4, 4);
      }
  });
  scacchi.magFilter = THREE.NearestFilter;
  function portale(s, scritta, sotto) {
    const p = SP[idx(s)];
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.atan2(p.tx, p.tz);
    const largo = W + 2.6;
    const telaio = new THREE.Mesh(
      mergeGeometries([
        pezzo(scatola(0.35, 4.6, 0.35), '#1a1b20', { pos: [largo / 2, 2.3, 0] }),
        pezzo(scatola(0.35, 4.6, 0.35), '#1a1b20', { pos: [-largo / 2, 2.3, 0] }),
        pezzo(scatola(largo + 0.35, 0.18, 0.4), '#e8c35a', { pos: [0, 4.55, 0] }),
        pezzo(scatola(largo + 0.35, 0.18, 0.4), '#e8c35a', { pos: [0, 3.35, 0] })
      ]),
      toon({ vertexColors: true })
    );
    const testo = tela(1024, 128, (c, w, h) => {
      c.fillStyle = '#c8102e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8c35a';
      c.fillRect(0, 0, w, 10);
      c.fillRect(0, h - 10, w, 10);
      c.fillStyle = '#fff6e2';
      c.font = '900 62px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(scritta, w / 2, h / 2 - 8);
      c.font = '700 24px system-ui, sans-serif';
      c.fillStyle = '#e8c35a';
      c.fillText(sotto, w / 2, h - 26);
    });
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(largo, 1.0, 0.12), toon({ map: testo }));
    fascia.position.y = 3.95;
    const bordoFascia = conContorno(fascia);
    bordoFascia.position.copy(fascia.position);
    const linea = new THREE.Mesh(
      new THREE.PlaneGeometry(W, 1.2).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: scacchi, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    linea.position.y = 0.04;
    g.add(telaio, fascia, linea, conContorno(telaio), bordoFascia);
    gruppo.add(g);
  }
  portale(strada.via, 'BINOTTO RALLY', strada.nome.toUpperCase() + ' · VIA');
  portale(strada.arrivo, 'ARRIVO', 'BINOTTO RALLY · ' + strada.nome.toUpperCase());

  scena.add(gruppo);
  return {
    tavolozza: T,
    togli() {
      gruppo.removeFromParent();
      gruppo.traverse(o => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        if (o.material !== ombraMat && !o.material.isShaderMaterial) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    }
  };
}
