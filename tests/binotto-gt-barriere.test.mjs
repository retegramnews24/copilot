// Binotto GT, barriere (docs/binotto-gt.md, «Barriere»): guardrail e muretti disegnati stanno dove l'auto urta davvero,
// mai sulla strada, senza buchi, e il materiale è quello delle mappe dove le mappe lo dicono.
import assert from 'node:assert/strict';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { localizza } from '../public/binotto-gt/pista.js';
import { LUOGHI } from '../public/binotto-gt/luoghi.js';
import { MISURE } from '../public/binotto-gt/barriere-misure.js';
import { REGOLE, tratti } from '../public/binotto-gt/barriere.js';

const metri = (T, si) => T.filter(si).reduce((m, t) => m + t.linea.at(-1).s - t.linea[0].s, 0);
const fatte = {};
for (const { id } of PISTE) {
  const pista = pistaDa(id),
    P = pista.punti;
  assert.ok(REGOLE[id], id + ': manca la regola');
  fatte[id] = {};
  for (const lato of [1, -1]) {
    const T = (fatte[id][lato] = tratti(pista, lato, LUOGHI[id]?.tr || []));
    T.forEach((t, k) => {
      // un tratto comincia dove finisce quello prima (il giro è chiuso)
      const dopo = T[(k + 1) % T.length].linea[0],
        fine = t.linea.at(-1);
      assert.ok(Math.hypot(fine.x - dopo.x, fine.z - dopo.z) < 0.01, `${id}: buco nella barriera`);
      for (const q of t.linea) {
        assert.ok(Number.isFinite(q.x + q.y + q.z + q.fx + q.fz), id + ': numeri rotti');
        if (q.i === undefined) continue;
        // (all'Autodromo il rettilineo comincia con uno scalino: conta il limite nei 10 m attorno)
        const { i, lat } = localizza(pista, q.x, q.z, q.i),
          limiti = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(k => {
            const p = P[(i + k + P.length) % P.length];
            return p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx);
          }),
          limite = Math.min(...limiti),
          largo = Math.max(...limiti),
          dove = `${id}, ${Math.round(P[q.i].s)} m, lato ${lato}`;
        // verso la strada non sporge mai; verso fuori si scosta solo sulle punte arrotondate
        assert.ok(lat * lato > limite - 0.8, `${dove}: sporge di ${(limite - lat * lato).toFixed(2)} m`);
        assert.ok(lat * lato < largo + 6, `${dove}: troppo in fuori, ${(lat * lato - largo).toFixed(2)} m`);
      }
    });
  }
}

// il materiale delle mappe vince sulla regola
for (const [id, M] of Object.entries(MISURE))
  for (const [nome, lato] of [
    ['sx', 1],
    ['dx', -1]
  ])
    for (const [tipo, da, a] of M[nome]) {
      const P = pistaDa(id).punti;
      for (const t of fatte[id][lato])
        for (const q of t.linea.slice(0, -1))
          if (t.tipo !== 'foto' && P[q.i].s > da && P[q.i].s < a - 1)
            assert.equal(t.tipo, tipo, `${id} ${nome} a ${P[q.i].s | 0} m`);
    }
const parte = (id, tipo) => {
  const T = [...fatte[id][1], ...fatte[id][-1]];
  return metri(T, t => t.tipo === tipo) / metri(T, () => true);
};
assert.ok(parte('canada', 'm') > 0.6, 'Montréal quasi tutta di cemento');
assert.ok(parte('nordschleife', 'g') > 0.95, 'Nordschleife tutta guardrail');
assert.equal(parte('monaco', 'g'), 1, 'Monaco tutta guardrail');
// sul ponte di Suzuka il parapetto è di cemento
{
  const pista = pistaDa('suzuka'),
    k = pista.ponti[0].sopra;
  for (const lato of [1, -1]) {
    const t = fatte.suzuka[lato].findLast(t => t.linea[0].i <= k);
    assert.equal(t.tipo, 'm', 'ponte di Suzuka');
  }
}
// a Spa i muri colorati della foto (fuori-3d.js) non hanno anche un guardrail davanti, e il resto non resta scoperto
{
  const { fuori, punti } = pistaDa('spa');
  for (const lato of [1, -1]) {
    const F = fuori[lato > 0 ? 'sx' : 'dx'],
      colorati = [...F.gomme, ...F.verde];
    assert.ok(colorati.length, 'Spa: muri della foto');
    for (const t of fatte.spa[lato])
      for (const q of t.linea.slice(0, -1)) {
        const { s } = punti[q.i];
        assert.equal(
          t.tipo === 'foto',
          colorati.some(([da, a]) => s >= da && s < a),
          `Spa a ${s | 0} m, lato ${lato}`
        );
      }
  }
}
// rete davanti al pubblico dove ci sono tribune vere accanto alla pista
for (const id of ['autodromo', 'monza', 'barcellona', 'nurburgring'])
  assert.ok(metri([...fatte[id][1], ...fatte[id][-1]], t => t.rete) > 400, id + ': reti');
console.log('PASS Binotto GT, barriere: sul limite degli urti, senza buchi, materiali delle mappe.');
