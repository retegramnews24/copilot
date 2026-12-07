// Ping pong «La fionda» (public/lobby3d/pingpong-tiro.js, docs/ping-pong.md «Si ricomincia»): il tiro calcolato cade
// dove deve e passa la rete, i tiri verso di me arrivano sempre a portata, il fuori è fuori.
import assert from 'node:assert/strict';
import { TAVOLO, F, nuova, tiro, avanza, tiroAPortata, PORTATA } from '../public/lobby3d/pingpong-tiro.js';

const { L2, W2, H } = TAVOLO;
// dove rimbalza la prima volta (simulazione vera, passi da 1 ms)
function primoRimbalzo(da, v) {
  const b = nuova(da, v);
  for (let t = 0; t < 4; t += 0.01) {
    const ev = avanza(b, 0.01);
    const e = ev.find(x => x.tipo !== undefined);
    if (e) return e;
  }
  return null;
}

// 1. il mio tiro calcolato, dalla zona del colpo verso tutta la metà del computer: cade lì (entro 2 cm) e passa la rete
{
  for (const da of [
    [L2 + 0.2, H + 0.3, -0.3],
    [L2 + 0.2, H + 0.45, 0.2],
    [L2 + 0.1, H + 0.22, 0]
  ])
    for (const a of [
      { x: -0.3, z: 0 },
      { x: -0.8, z: 0.6 },
      { x: -1.3, z: -0.7 },
      { x: -1.0, z: 0.2 }
    ])
      for (const T of [0.5, 0.75, 1.0]) {
        const t = tiro(da, a, T);
        assert.ok(t, 'tiro trovato');
        const e = primoRimbalzo(da, t.v);
        assert.equal(e.tipo, 'tavolo', `da ${da} a ${JSON.stringify(a)} T ${T}: ${e.tipo}`);
        assert.ok(Math.hypot(e.x - a.x, e.z - a.z) < 0.02, `cade a ${e.x.toFixed(3)} ${e.z.toFixed(3)}`);
      }
}
// 2. fuori come nel vero: un tiro oltre il fondo o di lato non tocca il tavolo
{
  const da = [L2 + 0.2, H + 0.3, 0];
  for (const a of [
    { x: -1.5, z: 0 },
    { x: -0.8, z: W2 + 0.1 }
  ]) {
    const t = tiro(da, a, 0.8);
    assert.notEqual(primoRimbalzo(da, t.v).tipo, 'tavolo', 'fuori: ' + JSON.stringify(a));
  }
}
// 3. il tiro del computer verso di me arriva sempre a portata (il mio personaggio resta fermo), anche nella simulazione
{
  let n = 0;
  for (const da of [
    [-L2 - 0.2, H + 0.3, 0],
    [-L2 - 0.15, H + 0.4, 0.5],
    [-L2 - 0.25, H + 0.25, -0.5]
  ])
    for (const voluto of [
      { x: 0.6, z: -0.4 },
      { x: 1.1, z: 0.3 },
      { x: 0.85, z: 0 }
    ]) {
      const s = tiroAPortata(da, voluto, () => 0.5);
      assert.ok(s, 'tiro a portata trovato');
      const b = nuova(da, s.v);
      let colpo = null;
      for (let t = 0; t < 4 && !colpo; t += F.PASSO) {
        const x0 = b.p[0];
        avanza(b, F.PASSO);
        if (x0 < PORTATA.X && b.p[0] >= PORTATA.X) colpo = [...b.p];
      }
      assert.ok(colpo, 'arriva al piano del colpo');
      assert.ok(
        colpo[1] > PORTATA.yMin - 0.02 && colpo[1] < PORTATA.yMax + 0.02,
        'altezza ' + colpo[1].toFixed(3)
      );
      assert.ok(
        colpo[2] > PORTATA.zMin - 0.02 && colpo[2] < PORTATA.zMax + 0.02,
        'di lato ' + colpo[2].toFixed(3)
      );
      assert.ok(Math.hypot(colpo[1] - s.colpo.p[1], colpo[2] - s.colpo.p[2]) < 0.02, 'previsione giusta');
      n++;
    }
  assert.equal(n, 9);
}

console.log(
  'PASS ping pong, fionda: tiro calcolato preciso sopra la rete, fuori come nel vero, tiri sempre a portata.'
);
