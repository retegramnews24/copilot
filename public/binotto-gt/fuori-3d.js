// Binotto GT, i lati della strada copiati dalla foto (fuori-pista.js; docs/binotto-gt.md, «Eau Rouge»): il disegno per
// terra, steso dal bordo della strada al muro, i muri veri (blocchi rossi e gialli, muro verde, guardrail) e il
// muretto dei box.
import * as THREE from 'three';
import { largoCordolo, rialzo } from './cordoli.js?v=c1f3ae54bc';
import { tela } from './disegni.js?v=59702b44c3';

// questo punto della pista, da questo lato, è copiato dalla foto?
export function copiato(pista, p, lato) {
  const z = pista.fuori?.[lato > 0 ? 'sx' : 'dx'];
  return !!z && p.s >= z.da && p.s <= z.a;
}
const largo = (p, lato) => (lato > 0 ? p.erbaSx : p.erbaDx);

export function fuori3d(pista, anisotropia) {
  const F = pista.fuori,
    P = pista.punti,
    pos = [],
    uv = [],
    idx = [];
  const metti = (p, lato, d, su) => {
    const m = p.mezza + d,
      giu = Math.min(0, rialzo(p, lato * (m + 1e-4)).h); // dietro i cordoli che scendono
    return [p.x + p.sx * lato * m, p.y + giu + su, p.z + p.sz * lato * m];
  };
  for (const lato of [1, -1]) {
    // (un punto prima: lì finiscono le fasce di particolari.js, e resterebbe un buco d'erba)
    const punti = P.filter((p, i) => copiato(pista, p, lato) || copiato(pista, P[(i + 1) % P.length], lato)),
      base = pos.length / 3;
    punti.forEach((p, k) => {
      const fine = largo(p, lato),
        c = Math.min(fine, largoCordolo(p, lato)),
        colonne = [c, Math.min(fine, c + 2), fine]; // (dietro un cordolo il terreno torna su in 2 m)
      for (const d of colonne) {
        pos.push(...metti(p, lato, d, 0.012));
        // nel disegno il lato sinistro è la metà di sopra; ogni metà va dal bordo della strada in fuori
        const v = (Math.min(d, F.fondo - 0.2) + 0.05) / F.fondo / 2 + (lato > 0 ? 0 : 0.5);
        uv.push((p.s - F.da) / (F.a - F.da), 1 - v);
      }
      if (!k) return;
      for (const j of [0, 1]) {
        const a = base + 3 * k + j,
          q = [a - 3, a - 2, a, a + 1];
        if (lato > 0) idx.push(q[0], q[2], q[1], q[1], q[2], q[3]);
        else idx.push(q[0], q[1], q[2], q[1], q[3], q[2]);
      }
    });
  }
  const disegno = new THREE.TextureLoader().load(new URL('models/spa-fuori.png', import.meta.url).href);
  disegno.colorSpace = THREE.SRGBColorSpace;
  disegno.anisotropy = anisotropia;
  const terra = new THREE.Mesh(
    forma(pos, uv, idx),
    new THREE.MeshLambertMaterial({
      map: disegno,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2
    })
  );
  terra.name = 'fuori';
  return [terra, ...muri(pista)];
}

function forma(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// un muro per aspetto: i blocchi sono spessi 1,2 m, gli altri una lama; `lungo`: metri di un giro del disegno
const ASPETTI = {
  gomme: { alto: 1.2, lungo: 17.4, spesso: 1.2, disegna: blocchi },
  verde: { alto: 1.1, lungo: 4, spesso: 0.15, disegna: (g, w, h) => lamiera(g, w, h, '#2f8a66', '#246d50') },
  rotaia: { alto: 1.1, lungo: 4, spesso: 0.15, disegna: (g, w, h) => lamiera(g, w, h, '#b4b8bb', '#83888c') }
};
function blocchi(g, w, h) {
  ['#c92f2a', '#eec62f'].forEach((c, k) => {
    g.fillStyle = c;
    g.fillRect((k * w) / 2, 0, w / 2, h);
  });
  g.fillStyle = 'rgba(0,0,0,0.28)';
  for (let k = 0; k < 12; k++) g.fillRect((k * w) / 12, 0, 1.5, h); // un blocco ogni metro e mezzo
  g.fillRect(0, h * 0.5, w, 1.5);
}
function lamiera(g, w, h, chiaro, scuro) {
  g.fillStyle = chiaro;
  g.fillRect(0, 0, w, h);
  g.fillStyle = scuro;
  for (const y of [0.3, 0.63, 0.94]) g.fillRect(0, h * y, w, h * 0.06);
  g.fillRect(0, 0, w * 0.04, h);
}
function muri(pista) {
  const esce = [];
  for (const [nome, A] of Object.entries(ASPETTI)) {
    const pos = [],
      uv = [],
      idx = [];
    for (const lato of [1, -1]) {
      const z = pista.fuori[lato > 0 ? 'sx' : 'dx'],
        chi = s => ['gomme', 'verde'].find(k => z[k].some(([da, a]) => s >= da && s < a)) || 'rotaia';
      let prima = false;
      for (const p of pista.punti) {
        const qui = copiato(pista, p, lato);
        if (qui) {
          const l = p.mezza + largo(p, lato),
            // davanti, sopra e dietro
            giro = [
              [0, -0.05, 0],
              [0, A.alto, 1],
              [A.spesso, A.alto, 1],
              [A.spesso, -0.05, 0]
            ];
          for (const [d, y, v] of giro) {
            pos.push(p.x + p.sx * lato * (l + d), p.y + y, p.z + p.sz * lato * (l + d));
            uv.push(p.s / A.lungo, v);
          }
          const a = pos.length / 3 - 8;
          if (prima && chi(p.s - pista.passo / 2) === nome)
            for (const j of [0, 1, 2]) idx.push(a + j, a + j + 4, a + j + 1, a + j + 1, a + j + 4, a + j + 5);
        }
        prima = qui;
      }
    }
    if (!idx.length) continue;
    const m = new THREE.Mesh(
      forma(pos, uv, idx),
      new THREE.MeshLambertMaterial({ map: tela(256, 32, A.disegna, true), side: THREE.DoubleSide })
    );
    m.name = 'muro-' + nome;
    esce.push(m);
  }
  return esce;
}

// il muretto tra la pista e la corsia dei box: cemento chiaro a pannelli di 4 m, coi cuscini in testa e in coda
export function muretto3d(pista) {
  const { lato, morbido } = pista.muretto,
    ALTO = 1.05,
    punti = pista.punti.filter(p => p.muretto),
    pos = [],
    uv = [],
    col = [],
    idx = [],
    c = new THREE.Color();
  // davanti, sopra e dietro, ognuno coi suoi vertici: gli spigoli restano netti
  const sezione = (p, facce) => {
    const { da, a } = p.muretto,
      angoli = [
        [da, -0.05],
        [da, ALTO],
        [a, ALTO],
        [a, -0.05]
      ];
    for (const [i, v] of facce) {
      const l = lato * (p.mezza + angoli[i][0]);
      pos.push(p.x + p.sx * l, p.y + angoli[i][1], p.z + p.sz * l);
      uv.push(p.s / 4, v);
      col.push(c.r, c.g, c.b);
    }
  };
  const GIRO = [
    [0, 0],
    [1, 0.8],
    [1, 0.85],
    [2, 0.95],
    [2, 0.8],
    [3, 0]
  ];
  for (let k = 1; k < punti.length; k++) {
    const p = punti[k - 1],
      q = punti[k],
      mezzo = (p.s + q.s) / 2,
      base = pos.length / 3;
    c.set(morbido.find(([da, a]) => mezzo >= da && mezzo <= a)?.[2] || '#e6e3da');
    sezione(p, GIRO);
    sezione(q, GIRO);
    for (const j of [0, 2, 4]) {
      const a = base + j;
      idx.push(a, a + 6, a + 1, a + 1, a + 6, a + 7);
    }
    // le due testate
    for (const [quando, o] of [
      [k === 1, p],
      [k === punti.length - 1, q]
    ])
      if (quando) {
        const t = pos.length / 3;
        sezione(o, [
          [0, 0.1],
          [1, 0.8],
          [2, 0.8],
          [3, 0.1]
        ]);
        idx.push(t, t + 1, t + 2, t, t + 2, t + 3);
      }
  }
  const g = forma(pos, uv, idx);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({
      map: tela(
        128,
        32,
        (t, w, h) => {
          t.fillStyle = '#ffffff';
          t.fillRect(0, 0, w, h);
          t.fillStyle = 'rgba(40,40,44,0.45)';
          t.fillRect(0, 0, 2, h);
          t.fillStyle = 'rgba(40,40,44,0.18)';
          t.fillRect(0, h * 0.86, w, h * 0.14); // sporco in basso
        },
        true
      ),
      vertexColors: true,
      side: THREE.DoubleSide
    })
  );
  m.name = 'muretto';
  return m;
}
