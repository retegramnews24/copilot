// Binotto GT, salite e discese vere (docs/binotto-gt.md): quote, pendenze, fisica in salita, piste piane come prima.
import assert from 'node:assert/strict';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { QUOTE } from '../public/binotto-gt/quote.js';
import { fondo, terreno, localizza, partenza } from '../public/binotto-gt/pista.js';
import { nuovaAuto, passo, PASSO } from '../public/binotto-gt/guida.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

// dislivello di ogni pista (metri): Spa da Formula1.com; le altre misurate da scripts/quote-piste.mjs e confrontate col
// satellite (docs/binotto-gt.md), qui solo perché non cambino per sbaglio
const DISLIVELLO = {
  spa: 102.2,
  monza: 12.4,
  imola: 34.5,
  suzuka: 40.3,
  canada: 5.2,
  melbourne: 2.5,
  barcellona: 29.9,
  silverstone: 11.3,
  hockenheim: 4.2,
  nurburgring: 56.3,
  interlagos: 43.1,
  redbullring: 63.5,
  monaco: 41.8
};
assert.deepEqual(Object.keys(QUOTE).sort(), Object.keys(DISLIVELLO).sort());

for (const [id, vero] of Object.entries(DISLIVELLO)) {
  const pista = pistaDa(id),
    P = pista.punti,
    y = P.map(p => p.y);
  assert.ok(pista.salite && Math.abs(P[0].y) < 1e-9, id + ': il traguardo è a quota 0');
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - vero) < 2, id + ': dislivello vero');
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    assert.ok(
      Math.abs((q.y - p.y) / pista.passo - (p.pend + q.pend) / 2) < 1e-3,
      id + ': la pendenza è quella della quota, senza scalini, a ' + p.s.toFixed(0) + ' m'
    );
    assert.ok(Math.abs(p.pend) < 0.2 && Math.abs(p.dosso) < 0.004, id + ': pendenze da pista vera');
    assert.ok(p.erbaSx >= 3 && p.erbaDx >= 3);
  });
}
for (const { id } of PISTE.filter(p => !QUOTE[p.id]))
  assert.ok(!pistaDa(id).salite && pistaDa(id).punti.every(p => p.y === 0 && p.pend === 0), id + ' piana');

// il Raidillon: sotto l'Eau Rouge si scende, poi si sale al 15% circa
const spa = pistaDa('spa'),
  suolo = (x, z, i) => fondo(spa, x, z, i);
const tratto = spa.punti.filter(p => p.s > 850 && p.s < 1150);
assert.ok(Math.max(...tratto.map(p => p.pend)) > 0.14, 'Raidillon ripido');
const metti = (s, k = 'gt', verso = 0) => {
  const i = Math.round(s / spa.passo),
    p = spa.punti[i],
    a = nuovaAuto(p.x, p.z, Math.atan2(p.tx, p.tz) + verso, VEICOLI[k]);
  a.indice = i;
  return a;
};
const niente = { sterzo: 0, gas: 0, freno: 0, aiuti: { abs: true, trazione: true } };

// in folle in salita si perde più velocità che in discesa, della differenza che dice il peso
const lascia = verso => {
  const a = metti(1700, 'gt', verso);
  a.u = 40;
  a.marcia = 6;
  for (let t = 0; t < 1; t += PASSO) passo(a, niente, suolo);
  return a.u;
};
const pend = spa.punti[Math.round(1720 / spa.passo)].pend;
assert.ok(Math.abs(lascia(Math.PI) - lascia(0) - 2 * 9.81 * pend) < 0.15, 'il peso tira verso valle');

// nell'avvallamento l'Eau Rouge schiaccia, sul dosso della Source ci si alleggerisce
const carico = s => {
  const a = metti(s - 30);
  a.u = 50;
  a.marcia = 5;
  for (let t = 0; t < 0.6; t += PASSO) passo(a, { ...niente, gas: 0.3 }, suolo);
  return a.ruote.reduce((q, w) => q + w.carico, 0) / (a.def.massa * 9.81);
};
assert.ok(carico(945) > 1.35 && carico(215) < 0.85, "compressione all'Eau Rouge, leggeri sul dosso");

// da fermi in salita con le ruote dritte non si scivola indietro; il terreno sotto l'auto è quello della pista
const ferma = metti(1000);
for (let t = 0; t < 1; t += PASSO) passo(ferma, niente, suolo);
assert.equal(ferma.u, 0);
const l = localizza(spa, ferma.x, ferma.z, ferma.indice);
assert.ok(Math.abs(terreno(spa, ferma.x, ferma.z, l.i).y - l.p.y) < 0.2);
assert.ok(partenza(spa).indice > 0);
console.log(
  'PASS Binotto GT, salite e discese: quote vere, pendenze senza scalini, peso, dossi e avvallamenti.'
);
