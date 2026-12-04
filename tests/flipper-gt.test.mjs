// Flipper della Lobby 3D (analisi 7.6): i casi limite del Binotto GT (cancelletto, tre rampe, box) e partite a caso
// con seme fisso su tutti e due i tavoli. Il seme fisso fa rigiocare uguale una partita che fallisce.
import assert from 'node:assert/strict';
import * as GT from '../public/flipper/physics-gt.js';
import * as GP from '../public/flipper/physics.js';

// generatore con seme (anche al posto di Math.random, che la fisica usa per scosse e uscita dai box)
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const realRandom = Math.random;
const run = (g, seconds, M = GT) => {
  for (let i = 0; i < seconds * 120; i++) M.simulate(g, 1 / 120);
};

// --- cancelletto inclinato: a qualsiasi forza la pallina entra in campo, anche ricadendo sul cancelletto
for (const force of [0, 0.001, 0.3, 1]) {
  const g = GT.newGame();
  GT.drag(g, force);
  GT.pull(g, false);
  let field = false;
  for (let i = 0; i < 1200 && !field; i++) {
    GT.simulate(g, 1 / 120);
    field = g.balls.some(b => b.x < GT.LANE_X - 0.02);
  }
  assert.ok(field, 'GT: lancio a forza ' + force + ' in campo');
}
{
  const g = GT.newGame();
  Object.assign(g.balls[0], { x: 0.5, y: 0.83, vx: 0, vy: 0 }); // appoggiata sul cancelletto
  run(g, 3);
  assert.ok(g.balls[0].x < GT.LANE_X, 'GT: dal cancelletto scivola nel campo');
}

// --- le tre rampe: tiro dritto e veloce nella bocca → rampa fatta; tiro lento → sbatte e ricade
const shoot = (k, speed) => {
  Math.random = seeded(7);
  const g = GT.newGame(),
    [x, y] = GT.RAMPS[k].pts[0];
  Object.assign(g.balls[0], { x, y: y - 0.01, vx: 0, vy: speed });
  run(g, 4);
  Math.random = realRandom;
  return g;
};
for (let k = 0; k < GT.RAMPS.length; k++) {
  const made = shoot(k, 4.5);
  assert.equal(made.rampDone[k], 1, 'GT: rampa ' + GT.RAMPS[k].name + ' fatta');
  assert.equal(made.ramps, 1);
  assert.ok(made.score >= [3000, 2500, 2000][k], 'punti della rampa');
  const slow = shoot(k, 1);
  assert.equal(slow.rampDone[k], 0, 'GT: rampa ' + GT.RAMPS[k].name + ' non presa da un tiro lento');
}
// l'Esse è un giro di pista; la Pit lane porta ai box
assert.equal(shoot(0, 4.5).lapsTotal, 1, 'GT: l’Esse conta un giro');
{
  const g = shoot(2, 4.5);
  assert.ok(g.hour >= 1 + 3, 'GT: Pit lane (1 ora) e pit stop (3 ore)');
}

// --- box: la pallina si ferma, poi esce; con la griglia pronta parte il multiball
{
  Math.random = seeded(11);
  const g = GT.newGame();
  Object.assign(g.balls[0], { x: g.t.pit.x, y: g.t.pit.y - 0.005, vx: 0, vy: 0.2 });
  GT.simulate(g, 1 / 120);
  assert.ok(g.balls[0].held > 0, 'GT: pallina ferma ai box');
  assert.ok(g.pitFlash > 0 && g.hour === 3);
  run(g, 1.5);
  assert.ok(!(g.balls[0].held > 0) && g.balls[0].vy < 0, 'GT: dopo il pit stop la pallina esce');
  const grid = GT.newGame();
  grid.lights = 3;
  Object.assign(grid.balls[0], { x: grid.t.pit.x, y: grid.t.pit.y, vx: 0, vy: 0 });
  GT.simulate(grid, 1 / 120);
  assert.equal(grid.multiball, true, 'GT: griglia pronta + box = multiball');
  assert.equal(grid.balls.length, 2);
  // pallina troppo veloce: passa sopra i box
  const fast = GT.newGame();
  Object.assign(fast.balls[0], { x: fast.t.pit.x, y: fast.t.pit.y - 0.03, vx: 0, vy: 4 });
  GT.simulate(fast, 1 / 120);
  assert.ok(!(fast.balls[0].held > 0), 'GT: troppo veloce per fermarsi ai box');
  Math.random = realRandom;
}

// --- partite a caso con seme fisso, tutti e due i tavoli: niente numeri strani, palline sul tavolo, punti interi
function randomGame(M, seed, seconds) {
  const rnd = seeded(seed);
  Math.random = seeded(seed ^ 0x5bd1e995);
  const g = M.newGame();
  let maxSpeed = 0,
    still = 0;
  try {
    for (let f = 0; f < seconds * 60 && !g.over; f++) {
      const r = rnd();
      if (r < 0.08) M.setFlipper(g, 0, true);
      else if (r < 0.16) M.setFlipper(g, 0, false);
      else if (r < 0.24) M.setFlipper(g, 1, true);
      else if (r < 0.32) M.setFlipper(g, 1, false);
      else if (r < 0.345) M.pull(g, true);
      else if (r < 0.37) M.pull(g, false);
      else if (r < 0.372) M.nudge(g, rnd() < 0.5 ? -1 : 1);
      M.simulate(g, 1 / 60);
      const where = `${M === GT ? 'GT' : 'GP'} seme ${seed}, ${(f / 60).toFixed(1)} s`;
      assert.ok(Number.isInteger(g.score) && g.score >= 0, 'punteggio intero: ' + where);
      let moving = false;
      for (const b of g.balls) {
        assert.ok([b.x, b.y, b.vx, b.vy].every(Number.isFinite), 'numeri validi: ' + where);
        // sotto il fondo (y < 0) la pallina sta cadendo fuori: lì le sponde non ci sono più
        if (!b.ramp && b.y > 0)
          assert.ok(
            b.x > -0.01 && b.x < M.W + 0.01 && b.y < 1.1,
            `pallina sul tavolo: ${where} ${JSON.stringify(b)}`
          );
        const v = Math.hypot(b.vx, b.vy);
        maxSpeed = Math.max(maxSpeed, v);
        if (v > 0.01 || b.ramp || b.held > 0 || b.x > M.LANE_X) moving = true;
      }
      still = moving || !g.balls.length ? 0 : still + 1 / 60;
      assert.ok(still < 20, 'pallina ferma in campo per 20 secondi: ' + where);
    }
  } finally {
    Math.random = realRandom;
  }
  assert.ok(maxSpeed < 7.01, 'velocità sotto i 7 m/s');
  return g;
}
for (const [M, name] of [
  [GP, 'Grand Prix'],
  [GT, 'Binotto GT']
])
  for (let seed = 1; seed <= 4; seed++) {
    const g = randomGame(M, seed, 300);
    assert.ok(g.score > 0, name + ': la partita fa punti');
  }
// stesso seme, stessa partita
assert.equal(randomGame(GT, 3, 60).score, randomGame(GT, 3, 60).score, 'seme fisso: partita uguale');

console.log(
  'PASS flipper: Binotto GT (cancelletto, rampe, box) e partite a caso con seme fisso sui due tavoli.'
);
