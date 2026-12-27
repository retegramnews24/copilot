// Binotto GT, i luoghi veri attorno alle piste (docs/binotto-gt.md, «Luoghi veri»): ci sono per tutte, stanno
// fuori dalle barriere e il tunnel di Monaco ha i muri vicini alla strada.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { LUOGHI } from '../public/binotto-gt/luoghi.js';

// l'elenco comune della Nordschleife, portato nelle coordinate della pista (come fa particolari.js)
function inPista({ x0, z0, ang, luoghi }) {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    g = (x, z) => [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s],
    tutti = q => q.flatMap((v, i) => (i % 2 ? [] : g(v, q[i + 1]))),
    { ed, tr, al } = LUOGHI[luoghi];
  return {
    ed: ed.map(([tipo, alto, ...q]) => [tipo, alto, ...tutti(q)]),
    tr: tr.map(([x, z, lunga, fonda, gradi]) => [...g(x, z), lunga, fonda, gradi + (ang * 180) / Math.PI]),
    al: tutti(al)
  };
}
assert.deepEqual(
  Object.keys(LUOGHI).sort(),
  [
    ...PISTE.slice(1)
      .filter(p => !p.lunga || p.id === 'lemans')
      .map(p => p.id),
    'nordschleife'
  ].sort(),
  'tutte e solo le piste vere; le due lunghe del Nürburgring hanno un elenco solo'
);

for (const { id } of PISTE.slice(1)) {
  const pista = pistaDa(id),
    L = pista.mappa ? inPista(pista.mappa) : LUOGHI[id];
  // di quanto un punto sta dentro le barriere (se è accanto alla pista)
  const dentro = (x, z) => {
    let peggio = -Infinity;
    for (const p of pista.punti) {
      const ex = x - p.x,
        ez = z - p.z;
      if (Math.abs(ex * p.tx + ez * p.tz) > pista.passo) continue;
      const lat = ex * p.sx + ez * p.sz;
      if (Math.abs(lat) > 40) continue;
      peggio = Math.max(peggio, p.mezza + (lat > 0 ? p.erbaSx : p.erbaDx) - Math.abs(lat));
    }
    return peggio;
  };
  assert.ok(L.ed.length > 30, id + ': edifici');
  for (const [tipo, alto, ...q] of L.ed) {
    assert.ok(q.length >= 6 && q.length % 2 === 0 && alto > 0, id + ': edificio intero');
    // tipo 3: l'albergo di Monaco, che sta sopra il tunnel
    if (tipo === 3) assert.equal(id, 'monaco');
    else
      for (let i = 0; i < q.length; i += 2)
        assert.ok(dentro(q[i], q[i + 1]) < 0.8, `${id}: edificio dentro le barriere a ${q[i]}, ${q[i + 1]}`);
  }
  for (const [x, z, lunga, fonda, gradi] of L.tr || []) {
    const a = (gradi * Math.PI) / 180,
      vx = Math.sin(a),
      vz = Math.cos(a);
    for (const l of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const px = x + vz * lunga * l + (vx * fonda) / 2,
        pz = z - vx * lunga * l + (vz * fonda) / 2;
      assert.ok(dentro(px, pz) < 1.5, `${id}: tribuna dentro le barriere a ${x}, ${z}`);
    }
  }
  for (let i = 0; i < (L.al || []).length; i += 2)
    assert.ok(dentro(L.al[i], L.al[i + 1]) < 0.8, id + ': albero dentro le barriere');
}

const monaco = pistaDa('monaco').punti,
  tunnel = monaco.filter(p => p.galleria);
assert.ok(tunnel.length * 2 > 340 && tunnel.length * 2 < 370, 'tunnel di circa 355 m');
assert.ok(
  tunnel.every(p => p.erbaSx <= 3 && p.erbaDx <= 3),
  'muri a 3 m dalla strada'
);
// circuito cittadino: muri a 4 m su tutto il giro, più larghi (al massimo 14 m) solo nelle tre vie di fuga
assert.ok(
  monaco.every(p => p.erbaSx <= 14 && p.erbaDx <= 14),
  'Monaco: muri vicini'
);
const larghi = monaco.filter(p => p.erbaSx > 4.01 || p.erbaDx > 4.01);
assert.ok(
  larghi.length * 2 > 150 && larghi.length * 2 < 380,
  'Monaco: vie di fuga ' + larghi.length * 2 + ' m'
);
assert.equal(LUOGHI.monaco.ac.length, 1, 'Monaco: solo il mare');
for (let i = 1; i < monaco.length; i++)
  assert.ok(
    monaco[i].erbaSx - monaco[i - 1].erbaSx < 1 && monaco[i].erbaDx - monaco[i - 1].erbaDx < 1,
    'niente scalini'
  );
assert.ok(
  PISTE.every(({ id }) => id === 'monaco' || pistaDa(id).punti.every(p => !p.galleria)),
  'solo Monaco'
);

// il nome del circuito sulla tribuna centrale: c'è ovunque, tranne dove vicino al traguardo non ci sono tribune
// (all'Autodromo le tribune le fa scena.js; a Fuji e in Bahrain il nome sta sulle targhe del modello)
registerHooks({
  resolve: (nome, contesto, avanti) =>
    avanti(
      nome === 'three' ? new URL('../public/vendor/three/three.module.min.js', import.meta.url).href : nome,
      contesto
    )
});
const { tribunaCentrale } = await import('../public/binotto-gt/particolari.js'),
  { sitiDi } = await import('../public/binotto-gt/oggetti-posti.js');
assert.deepEqual(
  PISTE.map(({ id }) => id).filter(id => {
    const pista = pistaDa(id);
    return !tribunaCentrale(pista) && !sitiDi(pista).some(s => s.targhe);
  }),
  ['autodromo', 'nordschleife', 'monaco'],
  'tribuna centrale'
);
console.log(
  'PASS Binotto GT, luoghi veri: tutte le piste, niente dentro le barriere, tunnel di Monaco, tribuna centrale.'
);
