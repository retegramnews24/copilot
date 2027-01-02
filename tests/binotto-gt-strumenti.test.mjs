// Binotto GT: i valori del cruscotto della GT sono quelli veri della fisica e del cronometro (strumenti.js).
import assert from 'node:assert/strict';
import { creaAuto } from '../public/binotto-gt/fisiche.js';
import { aggiornaGiro, nuovoGiro } from '../public/binotto-gt/giro.js';
import { LUCINE, creaConfronto, leggiStrumenti, lucine, radar } from '../public/binotto-gt/strumenti.js';

const auto = creaAuto('gt', 0, 0, 0),
  pista = { lunghezza: 3000, settori: [0, 100, 200], passo: 10 },
  aiuti = { abs: true, trazione: 1 };
let giro = nuovoGiro(pista, { tempo: 90, parziali: [30, 60, 90] });
let d = leggiStrumenti(auto, giro, aiuti, 0);
assert.deepEqual([d.marcia, d.kmh, d.giro, d.tempo, d.delta], ['1', 0, null, 0, null]);
assert.equal(d.lucine, 0, 'al minimo le lucine sono spente');
assert.equal(d.freni, auto.def.ripartizione * 100);
assert.deepEqual([d.trazioneLavora, d.absLavora], [false, false]);

Object.assign(auto, {
  u: 50,
  v: 0,
  marcia: 4,
  giri: auto.def.limitatore,
  gas: 1,
  taglio: 0.5,
  absFino: 5.1,
  luci: 1
});
Object.assign(giro, { iniziato: true, giri: 2, tempo: 40, parziali: [29.5], ultimo: 91 });
d = leggiStrumenti(auto, giro, aiuti, 5);
assert.deepEqual([d.marcia, d.kmh, d.giro, d.tempo, d.ultimo, d.migliore], ['4', 180, 3, 40, 91, 90]);
assert.deepEqual([d.settore, d.delta], [1, -0.5]);
assert.equal(d.lucine, LUCINE);
assert.deepEqual([d.trazioneLavora, d.absLavora, d.luci, d.gas], [true, true, 1, 1]);
assert.equal(leggiStrumenti({ ...auto, marcia: -1 }, giro, aiuti, 5).marcia, 'R');
assert.equal(leggiStrumenti({ ...auto, marcia: 0 }, giro, aiuti, 5).marcia, 'N');

// olio, acqua, benzina e batteria: il posto c'è, il numero arriva solo quando la fisica lo calcola
assert.deepEqual([d.olio, d.acqua, d.benzina, d.batteria], [null, null, null, null]);
assert.equal(leggiStrumenti({ ...auto, olio: 92 }, giro, aiuti, 5).olio, 92);

// senza un giro migliore (o con uno vecchio senza parziali) niente distacco inventato
for (const migliore of [null, { tempo: 90 }])
  assert.equal(leggiStrumenti(auto, { ...giro, migliore }, aiuti, 5).delta, null);

// il motore elettrico davanti: c'è solo sulle ibride, ricarica in frenata e spinge solo sopra i 190 km/h
{
  const toyota = creaAuto('toyota', 0, 0, 0),
    el = x => leggiStrumenti(Object.assign(toyota, x), giro, aiuti, 5).elettrico;
  assert.equal(d.elettrico, null);
  assert.deepEqual(
    [el({ u: 60, gas: 1, freno: 0 }), el({ u: 40 }), el({ gas: 0, freno: 1 }), el({ u: 0 })],
    [1, 0, -1, 0]
  );
  // la Genesis ce l'ha dietro, col V8: non aspetta i 190 km/h
  const genesis = creaAuto('genesis', 0, 0, 0);
  assert.equal(
    leggiStrumenti(Object.assign(genesis, { u: 30, gas: 1, freno: 0 }), giro, aiuti, 5).elettrico,
    1
  );
}
// il radar: solo chi è dietro e vicino, dal più vicino, con la destra positiva da qualunque parte sia girata l'auto
for (const h of [0, 1, Math.PI, -2]) {
  const io = { x: 50, z: -20, h, u: 40 },
    // avanti e a destra rispetto a me
    a = (avanti, destra) => ({
      x: io.x + avanti * Math.sin(h) - destra * Math.cos(h),
      z: io.z + avanti * Math.cos(h) + destra * Math.sin(h)
    });
  const r = radar(io, [a(-44.8, 3), a(-14.8, -2), a(20, 0), a(-90, 0), a(-20, 15)]);
  assert.deepEqual(
    r.map(x => [+x.lato.toFixed(3), +x.metri.toFixed(3), +x.secondi.toFixed(3)]),
    [
      [-2, 10, 0.25],
      [3, 40, 1]
    ]
  );
}
assert.deepEqual(radar(auto, []), []);

// le lucine si accendono una alla volta, senza salti
let prima = 0;
for (let q = 0; q <= 1; q += 0.001) {
  const n = lucine(q);
  assert.ok(n === prima || n === prima + 1);
  prima = n;
}
assert.equal(prima, LUCINE);
// Racelogic: distacco dal giro migliore metro per metro, da quando si è aperto il gioco
{
  const g = nuovoGiro({ lunghezza: 3000, settori: [0, 100, 200], passo: 10 }),
    c = creaConfronto();
  let s = 2990;
  const corri = (metri, v) => {
    for (let fatti = 0; fatti < metri; fatti += v / 60) {
      s = (s + v / 60) % 3000;
      aggiornaGiro(g, s, 1 / 60);
      c.segna(g);
    }
  };
  aggiornaGiro(g, s, 0);
  corri(1500, 50);
  assert.equal(c.distacco(g), null, 'al primo giro non c’è confronto');
  corri(1530, 50); // chiuso il primo giro a 50 m/s, 60 secondi
  assert.ok(Math.abs(g.ultimo - 60) < 0.05);
  corri(1480, 60);
  const meta = g.s;
  assert.ok(Math.abs(c.distacco(g) - (g.tempo - meta / 50)) < 0.02, 'più veloce: distacco giusto');
  assert.ok(c.distacco(g) < -3);
  corri(1500, 30); // il secondo giro è più lento: il confronto resta il primo
  assert.ok(g.ultimo > 60);
  corri(600, 50);
  assert.ok(Math.abs(c.distacco(g) - (g.tempo - g.s / 50)) < 0.02);
  const altro = nuovoGiro({ lunghezza: 3000, settori: [0, 100, 200], passo: 10 });
  c.segna(altro);
  assert.equal(c.distacco(altro), null, 'pista o auto cambiata: si ricomincia');
}
console.log('PASS Binotto GT: cruscotto coi valori veri');
