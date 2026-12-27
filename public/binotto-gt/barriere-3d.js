// Binotto GT: guardrail, muretti e reti in 3D (docs/binotto-gt.md, «Barriere»), lungo le linee di barriere.js.
// - Guardrail: tre lame d'acciaio ondulate una sull'altra, alto poco più di un metro, coi paletti dietro ogni 4 m.
// - Muretto: cemento a blocchi di 4 m, piede largo che si stringe in alto, alto 1,1 m, coi cartelli del circolo.
// - Rete: maglia di cavi con i pali ogni 4 m, fino a 3,6 m, dove dietro c'è il pubblico.
// La faccia verso la pista sta sul limite degli urti (pista.js): lo spessore va verso fuori.
import * as THREE from 'three';
import { tratti } from './barriere.js?v=4bd24e5254';
import { tela, caso } from './disegni.js?v=59702b44c3';

const BLOCCO = 4; // metri tra due paletti, due pali o due fughe del cemento
const ALTO_RETE = 3.6;

// lame: 31 cm l'una, onda profonda 8 cm. Punti [fuori, su, parte del disegno]
const LAMA = [];
for (const base of [0.1, 0.43, 0.76])
  LAMA.push(
    [
      [0.08, 0],
      [0, 0.07],
      [0.065, 0.155],
      [0, 0.24],
      [0.08, 0.31]
    ].map(([f, y]) => [f, base + y, y / 0.31])
  );
// muretto: faccia verso la pista, cima, dietro. Dietro il disegno usa solo la parte bassa, senza scritte
const CEMENTO = [
  [
    [0, -0.3, 0],
    [0, 0.08, 0.07]
  ],
  [
    [0, 0.08, 0.07],
    [0.12, 0.33, 0.3]
  ],
  [
    [0.12, 0.33, 0.3],
    [0.17, 1.1, 0.97]
  ],
  [
    [0.17, 1.1, 0.98],
    [0.34, 1.1, 0.995]
  ],
  [
    [0.34, 1.1, 0.24],
    [0.4, -0.3, 0.02]
  ]
];
const RETE = [
  [
    [0.25, 1, 0],
    [0.25, 3.1, 0.8],
    [0.05, ALTO_RETE, 1]
  ]
];

class Nastro {
  pos = [];
  nor = [];
  uv = [];
  idx = [];
  // un profilo [[fuori, su, v], ...] fatto scorrere lungo la linea; lungo: metri del disegno
  stendi(linea, lato, profilo, lungo) {
    // direzione di ogni punto del profilo: media dei due pezzi accanto, dalla parte della pista
    const pezzi = profilo.slice(1).map(([f, y], k) => {
      const df = f - profilo[k][0],
        dy = y - profilo[k][1],
        l = Math.hypot(df, dy);
      return [-dy / l, df / l];
    });
    const direzioni = profilo.map((_, k) => {
      const a = pezzi[k - 1] || pezzi[k],
        b = pezzi[k] || pezzi[k - 1],
        l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    });
    const w = profilo.length;
    linea.forEach((q, j) => {
      const base = this.pos.length / 3;
      profilo.forEach(([f, y, v], k) => {
        const [df, dy] = direzioni[k];
        this.pos.push(q.x + q.fx * f, q.y + y, q.z + q.fz * f);
        this.nor.push(q.fx * df, dy, q.fz * df);
        // visto dalla pista il disegno si legge da sinistra a destra su tutti e due i lati
        this.uv.push((lato * q.s) / lungo, v);
      });
      if (!j) return;
      for (let k = 0; k < w - 1; k++) {
        const a = base - w + k,
          b = base + k;
        if (lato > 0) this.idx.push(a, b, a + 1, a + 1, b, b + 1);
        else this.idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    });
  }
  // chiude la testa di un muretto (contorno in giro, dal basso davanti al basso dietro)
  tappo(q, verso, contorno) {
    const base = this.pos.length / 3;
    for (const [f, y] of contorno) {
      this.pos.push(q.x + q.fx * f, q.y + y, q.z + q.fz * f);
      this.nor.push(-q.fz * verso, 0, q.fx * verso);
      this.uv.push(0.02 + f / 40, 0.05 + y * 0.1);
    }
    for (let k = 1; k < contorno.length - 1; k++) {
      this.idx.push(base, base + k, base + k + 1, base, base + k + 1, base + k);
    }
  }
  mesh(materiale, nome) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, materiale);
    m.name = nome;
    return m;
  }
}

// un punto ogni BLOCCO metri lungo la linea: [x, y, z, angolo], `fuori` metri dietro la faccia
function ogniBlocco(linea, fuori, metti) {
  let j = 1;
  const fine = linea.at(-1).s;
  for (let s = Math.ceil(linea[0].s / BLOCCO) * BLOCCO; s < fine; s += BLOCCO) {
    while (linea[j].s < s) j++;
    const a = linea[j - 1],
      b = linea[j],
      t = (s - a.s) / (b.s - a.s || 1),
      fx = a.fx + (b.fx - a.fx) * t,
      fz = a.fz + (b.fz - a.fz) * t;
    metti([
      a.x + (b.x - a.x) * t + fx * fuori,
      a.y + (b.y - a.y) * t,
      a.z + (b.z - a.z) * t + fz * fuori,
      Math.atan2(fx, fz)
    ]);
  }
}

// una lama lunga 4 m: zinco opaco, luce sulle due creste, giunta coi bulloni
const acciaio = () =>
  tela(
    256,
    64,
    (g, w, h) => {
      const luce = g.createLinearGradient(0, 0, 0, h);
      for (const [p, c] of [
        [0, '#9aa0a5'],
        [0.2, '#eef1f3'],
        [0.36, '#c6cbce'],
        [0.5, '#989ea3'],
        [0.64, '#c2c7ca'],
        [0.78, '#e8ecee'],
        [1, '#8d9398']
      ])
        luce.addColorStop(p, c);
      g.fillStyle = luce;
      g.fillRect(0, 0, w, h);
      const r = caso(31);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = r() > 0.4 ? 'rgba(60,62,62,0.10)' : 'rgba(150,120,90,0.10)';
        g.fillRect(r() * w, r() * h, 3 + r() * 26, 1 + r() * 3);
      }
      g.fillStyle = 'rgba(40,44,48,0.75)';
      g.fillRect(0, 0, 2, h);
      g.fillStyle = 'rgba(50,54,58,0.8)';
      for (const y of [13, 32, 50]) for (const x of [9, 18]) g.fillRect(x, y, 3, 3);
    },
    true
  );

// 32 m di muretto: otto blocchi dipinti di bianco, piede sporco di gomma, un cartello del circolo ogni due vuoti
const cemento = () =>
  tela(
    2048,
    128,
    (g, w, h) => {
      g.fillStyle = '#e2e1db';
      g.fillRect(0, 0, w, h);
      const r = caso(37);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(80,80,74,0.09)' : 'rgba(255,255,250,0.13)';
        g.fillRect(r() * w, r() * h, 2 + r() * 4, 2);
      }
      // (il disegno sta coi piedi in basso: v = 0 è l'ultima riga)
      for (const [x, testo, fondo, colore] of [
        [256, 'BINOTTOLAND', '#14151a', '#f2c230'],
        [1280, 'BINOTTO GT', '#c8102e', '#ffffff']
      ]) {
        g.fillStyle = fondo;
        g.fillRect(x + 8, 12, 496, 68);
        g.fillStyle = colore;
        g.font = '900 54px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(testo, x + 256, 48, 460);
      }
      const sporco = g.createLinearGradient(0, h * 0.55, 0, h);
      sporco.addColorStop(0, 'rgba(50,48,44,0)');
      sporco.addColorStop(1, 'rgba(50,48,44,0.5)');
      g.fillStyle = sporco;
      g.fillRect(0, h * 0.55, w, h * 0.45);
      for (let i = 0; i < 34; i++) {
        g.fillStyle = 'rgba(25,25,26,0.16)';
        g.fillRect(r() * w, h * (0.35 + r() * 0.4), 30 + r() * 150, 1 + r() * 3);
      }
      for (let x = 0; x < w; x += 256) {
        g.fillStyle = 'rgba(45,45,42,0.85)';
        g.fillRect(x, 0, 3, h);
        g.fillStyle = 'rgba(255,255,250,0.4)';
        g.fillRect(x + 3, 0, 2, h);
      }
    },
    true
  );

// 4 m di rete: maglia fitta e quattro cavi grossi
const maglia = () =>
  tela(
    256,
    192,
    (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(88,94,100,0.75)';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) {
        g.moveTo(x, 0);
        g.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += 16) {
        g.moveTo(0, y);
        g.lineTo(w, y);
      }
      g.stroke();
      g.fillStyle = 'rgba(70,76,82,1)';
      for (const y of [1, 62, 124, 187]) g.fillRect(0, y, w, 4);
    },
    true
  );

function pali(posti, alto, sotto, lato, colore, nome) {
  const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(lato, alto + sotto, lato).translate(0, (alto - sotto) / 2, 0),
      new THREE.MeshLambertMaterial({ color: colore }),
      posti.length
    ),
    o = new THREE.Object3D();
  posti.forEach(([x, y, z, gira], i) => {
    o.position.set(x, y, z);
    o.rotation.y = gira;
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.name = nome;
  return m;
}

// tutte le barriere della pista: poche geometrie, una per materiale (scena.js le spezza in pezzi da 500 m)
export function barriere3d(pista, tribune, anis = 4) {
  const lame = new Nastro(),
    muri = new Nastro(),
    reti = new Nastro(),
    paletti = [],
    alti = [];
  const contorno = [...CEMENTO.map(([a]) => a), CEMENTO.at(-1)[1]];
  for (const lato of [1, -1])
    for (const { tipo, rete, linea } of tratti(pista, lato, tribune)) {
      if (tipo === 'g') {
        for (const l of LAMA) lame.stendi(linea, lato, l, BLOCCO);
        ogniBlocco(linea, 0.16, q => paletti.push(q));
      } else if (tipo === 'm') {
        for (const l of CEMENTO) muri.stendi(linea, lato, l, 32);
        muri.tappo(linea[0], -lato, contorno);
        muri.tappo(linea.at(-1), lato, contorno);
      }
      if (!rete) continue;
      for (const l of RETE) reti.stendi(linea, lato, l, BLOCCO);
      ogniBlocco(linea, 0.3, q => alti.push(q));
    }
  const disegno = f => {
    const t = f();
    t.anisotropy = anis;
    return t;
  };
  const esce = [];
  if (lame.idx.length)
    esce.push(
      lame.mesh(
        new THREE.MeshLambertMaterial({ map: disegno(acciaio), side: THREE.DoubleSide }),
        'guardrail'
      ),
      pali(paletti, 1.05, 0.5, 0.11, 0x7b8187, 'paletti')
    );
  if (muri.idx.length)
    esce.push(muri.mesh(new THREE.MeshLambertMaterial({ map: disegno(cemento) }), 'muretti'));
  if (reti.idx.length) {
    const r = reti.mesh(
      new THREE.MeshLambertMaterial({
        map: disegno(maglia),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      }),
      'reti'
    );
    r.renderOrder = 2; // dopo tutto quello che ci si vede attraverso
    esce.push(r, pali(alti, 3.15, 0.4, 0.1, 0x5d646b, 'pali'));
  }
  for (const m of esce) m.userData.barriera = true;
  return esce;
}
