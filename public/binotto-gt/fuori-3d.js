// Binotto GT, i lati della strada copiati dalla foto (fuori-pista.js; docs/binotto-gt.md, «Eau Rouge»): il disegno per
// terra, steso dal bordo della strada al muro, i muri colorati veri (blocchi rossi e gialli, muro verde) e il muretto
// dei box. I guardrail sono quelli di tutte le piste (barriere-3d.js).
import * as THREE from 'three';
import { largoCordolo, rialzo } from './cordoli.js?v=257d90bee3';
import { tela } from './disegni.js?v=59702b44c3';

// questo punto della pista, da questo lato, è copiato dalla foto?
function copiato(pista, p, lato) {
  const z = pista.fuori?.[lato > 0 ? 'sx' : 'dx'];
  return !!z && p.s >= z.da && p.s <= z.a;
}
const largo = (p, lato) => (lato > 0 ? p.erbaSx : p.erbaDx);

const DISEGNI = {
  'spa-fuori.png': new URL('models/spa-fuori.png', import.meta.url).href,
  'austin-fuori.png': new URL('models/austin-fuori.png', import.meta.url).href,
  'fuji-fuori.png': new URL('models/fuji-fuori.png', import.meta.url).href,
  'bahrain-fuori.png': new URL('models/bahrain-fuori.png', import.meta.url).href,
  'paulricard-fuori.png': new URL('models/paulricard-fuori.png', import.meta.url).href,
  'brandshatch-fuori.png': new URL('models/brandshatch-fuori.png', import.meta.url).href,
  'misano-fuori.png': new URL('models/misano-fuori.png', import.meta.url).href,
  'magnycours-fuori.png': new URL('models/magnycours-fuori.png', import.meta.url).href
};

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
  const L = pista.lunghezza,
    // il disegno di un giro intero (Austin, Fuji) è a righe una sotto l'altra: ognuna `riga` metri di pista
    R = F.righe || 1,
    lungo = F.lungo || F.a - F.da;
  for (const lato of [1, -1]) {
    // (un punto prima: lì finiscono le fasce di particolari.js, e resterebbe un buco d'erba)
    const punti = P.filter(
      (p, i) => copiato(pista, p, lato) || copiato(pista, P[(i + 1) % P.length], lato)
    ).map(p => [p, p.s]);
    if (F.righe) punti.push([P[0], L]); // si richiude sul traguardo
    // un taglio: i tre punti dal cordolo al muro. Nel disegno il lato sinistro è la metà di sopra; ogni metà va dal bordo
    // della strada in fuori
    const taglio = ([p, s], riga) => {
      const fine = largo(p, lato),
        c = Math.min(fine, largoCordolo(p, lato));
      // (dietro un cordolo il terreno torna su in 2 m)
      for (const d of [c, Math.min(fine, c + 2), fine]) {
        pos.push(...metti(p, lato, d, 0.012));
        const v = (Math.min(d, F.fondo - 0.2) + 0.05) / F.fondo / 2 + (lato > 0 ? 0 : 0.5);
        uv.push((s - F.da - riga * (F.riga || 0)) / lungo, 1 - (riga + v) / R);
      }
    };
    let riga = 0;
    punti.forEach((q, k) => {
      if (!k) return taglio(q, 0);
      const a = pos.length / 3;
      taglio(q, riga);
      for (const j of [a, a + 1]) {
        const t = [j - 3, j - 2, j, j + 1];
        if (lato > 0) idx.push(t[0], t[2], t[1], t[1], t[2], t[3]);
        else idx.push(t[0], t[1], t[2], t[1], t[3], t[2]);
      }
      const dopo = F.righe ? Math.min(R - 1, Math.floor((q[1] - F.da) / F.riga)) : 0;
      if (dopo !== riga) taglio(q, (riga = dopo));
    });
  }
  const disegno = new THREE.TextureLoader().load(DISEGNI[F.disegno]);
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
  terra.userData.fuga = { foto: true }; // asfalto.js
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
  verde: { alto: 1.1, lungo: 4, spesso: 0.15, disegna: (g, w, h) => lamiera(g, w, h, '#2f8a66', '#246d50') }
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
        chi = s => ['gomme', 'verde'].find(k => z[k].some(([da, a]) => s >= da && s < a));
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
    punti = pista.punti.filter(p => p.muretto).sort((a, b) => a.muretto.m - b.muretto.m),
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
      uv.push(p.muretto.m / 4, v);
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
      mezzo = (p.muretto.m + q.muretto.m) / 2,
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
