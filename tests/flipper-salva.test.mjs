// Flipper: il salva pallina vale una volta sola per pallina (scelta del proprietario, 7 dicembre 2026, dall'analisi
// di Fable «analisi giochi vincite»: prima si riaccendeva a ogni lancio e si giocava con circa il doppio delle palline).
// Prima i casi a mano (lancio, tiro di precisione, multiball), poi 40 partite finte a tavolo con tasti a caso e seme
// fisso: nessuna pallina salvata due volte, mai più di una salvata per pallina giocata.
import assert from 'node:assert/strict';
import * as GT from '../public/flipper/physics-gt.js';
import * as GP from '../public/flipper/physics.js';

const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const realRandom = Math.random;
const TABLES = [
  [GP, 'Grand Prix'],
  [GT, 'Binotto GT']
];
const run = (M, g, seconds) => {
  for (let i = 0; i < seconds * 120; i++) M.simulate(g, 1 / 120);
};
const launch = (M, g) => {
  M.drag(g, 1);
  M.pull(g, false);
};
// fa cadere subito la pallina in gioco (sotto il fondo del tavolo)
const dropAll = (M, g) => {
  for (const b of g.balls) Object.assign(b, { x: 0.2, y: -0.06, vx: 0, vy: -1, ramp: 0 });
  M.simulate(g, 1 / 120);
};

for (const [M, name] of TABLES) {
  // --- lancio: la prima caduta è salvata, la seconda della stessa pallina no
  {
    const g = M.newGame();
    launch(M, g);
    assert.equal(g.save, 8, name + ': dal lancio 8 secondi di salva pallina');
    g.events.length = 0;
    dropAll(M, g);
    assert.equal(g.ball, 1, name + ': pallina salvata, si resta alla prima');
    assert.equal(g.saves, 1);
    assert.ok(
      g.events.some(e => e.type === 'saved'),
      name + ': la pallina salvata ha il suo suono'
    );
    assert.ok(!g.events.some(e => e.type === 'extra'), name + ': niente suono della palla extra');
    assert.match(g.message, /^Pallina salvata!/, name + ': scritta «Pallina salvata!»');
    launch(M, g);
    assert.equal(g.save, 0, name + ': il secondo lancio della stessa pallina non riaccende il salva pallina');
    dropAll(M, g);
    assert.equal(g.ball, 2, name + ': seconda caduta: pallina persa');
    assert.equal(g.saves, 1);
    // pallina nuova: il salva pallina torna
    launch(M, g);
    assert.equal(g.save, 8, name + ': alla pallina dopo il salva pallina torna');
  }

  // --- multiball dopo un salvataggio: non riaccende il salva pallina
  {
    const g = M.newGame();
    launch(M, g);
    dropAll(M, g);
    assert.equal(g.saveUsed, true);
    g.lights = 3;
    Object.assign(g.balls[0], { x: g.t.pit.x, y: g.t.pit.y, vx: 0, vy: 0 });
    M.simulate(g, 1 / 120);
    assert.equal(g.multiball, true, name + ': box con i semafori accesi = multiball');
    assert.equal(g.save, 0, name + ': il multiball non riaccende il salva pallina già usato');
    // senza salvataggio prima, il multiball lo accende ancora (10 secondi)
    const h = M.newGame();
    h.lights = 3;
    Object.assign(h.balls[0], { x: h.t.pit.x, y: h.t.pit.y, vx: 0, vy: 0 });
    M.simulate(h, 1 / 120);
    assert.ok(h.save > 9, name + ': multiball con il salva pallina ancora da usare: 10 secondi');
  }

  // --- tiro di precisione dopo un salvataggio: 5.000 punti ma niente salva pallina
  {
    const g = M.newGame();
    launch(M, g);
    dropAll(M, g);
    g.skillArmed = true;
    g.skillLane = 0;
    const x = g.t.lanes[0];
    Object.assign(g.balls[0], { x, y: 0.945, vx: 0, vy: 2 });
    const before = g.score;
    run(M, g, 0.05);
    assert.ok(g.score - before >= 5000, name + ': tiro di precisione fatto');
    assert.equal(g.save, 0, name + ': il tiro di precisione non riaccende il salva pallina già usato');
  }
}

// --- partite finte: 40 a tavolo, tasti a caso, seme fisso
function fakeGame(M, seed) {
  const rnd = seeded(seed);
  Math.random = seeded(seed ^ 0x5bd1e995);
  const g = M.newGame();
  let savedThisBall = 0,
    played = 1;
  try {
    for (let f = 0; f < 900 * 60 && !g.over; f++) {
      const r = rnd();
      if (r < 0.08) M.setFlipper(g, 0, true);
      else if (r < 0.16) M.setFlipper(g, 0, false);
      else if (r < 0.24) M.setFlipper(g, 1, true);
      else if (r < 0.32) M.setFlipper(g, 1, false);
      else if (r < 0.345) M.pull(g, true);
      else if (r < 0.37) M.pull(g, false);
      else if (r < 0.371) M.nudge(g, rnd() < 0.5 ? -1 : 1);
      M.simulate(g, 1 / 60);
      for (const e of g.events.splice(0)) {
        if (e.type === 'saved') {
          savedThisBall++;
          assert.ok(savedThisBall <= 1, `${M === GT ? 'GT' : 'GP'} seme ${seed}: pallina salvata due volte`);
        } else if (e.type === 'drain') {
          // pallina persa davvero: si passa alla pallina dopo (o alla palla extra)
          savedThisBall = 0;
          if (!g.over) played++;
        }
      }
    }
  } finally {
    Math.random = realRandom;
  }
  assert.ok(g.over, `${M === GT ? 'GT' : 'GP'} seme ${seed}: la partita finisce`);
  assert.ok(g.saves <= played, 'mai più salvataggi che palline giocate');
  return { saves: g.saves, played };
}
const report = [];
for (const [M, name] of TABLES) {
  let saves = 0,
    most = 0,
    played = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const r = fakeGame(M, seed);
    saves += r.saves;
    played += r.played;
    most = Math.max(most, r.saves);
  }
  report.push(
    `${name}: ${(saves / 40).toFixed(1)} salvate a partita (al massimo ${most}), ${(played / 40).toFixed(1)} palline`
  );
}

console.log('PASS flipper: salva pallina una volta per pallina. ' + report.join('; ') + '.');
