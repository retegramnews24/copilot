// Partite lunghe a caso con seme fisso: calcio balilla e biliardo (analisi 7.13). Non è un file *.test: npm test non
// lo fa girare. Su GitHub è un lavoro a parte che non blocca (continue-on-error in .github/workflows/tests.yml): se
// trova qualcosa lo dice, con il seme per rifare la stessa partita.
//   npm run test:partite-lunghe               (circa 2 minuti)
//   node tests/partite-lunghe.mjs --minuti 10  (più a lungo)
//   node tests/partite-lunghe.mjs --seme 42    (una partita sola, da rifare)
import assert from 'node:assert/strict';
import * as B from '../public/lobby3d/balilla-rules.js';
import * as E from '../public/biliardo/engine.js';

const arg = (name, d) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? Number(process.argv[i + 1]) : d;
};
const minutes = arg('minuti', 2),
  only = arg('seme', null);
// generatore con seme: la stessa partita si rifà uguale
const seeded = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const problems = [];
const check = (what, seed, fn) => {
  try {
    return fn();
  } catch (error) {
    problems.push(`${what}, seme ${seed}: ${error.message}`);
    return null;
  }
};

// --- calcio balilla: partite intere tra due giocatori a caso (aste mosse e girate a caso, 20 volte al secondo)
function balilla(seed) {
  const rnd = seeded(seed),
    f = B.newField({ target: 5 }, rnd);
  const tick = 0.05;
  let t = 0,
    throws = 0;
  for (; t < 1800 && !f.finished; t += tick) {
    for (const team of [0, 1])
      for (const attack of [0, 1])
        if (rnd() < 0.3) B.control(f, team, attack, rnd() * 2 - 1, (rnd() * 2 - 1) * B.MAX_ANGLE);
    const phase = f.phase;
    B.simulate(f, tick, rnd);
    if (phase === 'play' && f.phase === 'throw') throws++;
    const b = f.ball;
    assert.ok([b.x, b.z, b.vx, b.vz].every(Number.isFinite), 'numeri validi a ' + t.toFixed(2) + ' s');
    assert.ok(
      Math.abs(b.x) < B.L + 0.1 && Math.abs(b.z) < B.W + 0.05,
      'palla nel tavolo a ' + t.toFixed(2) + ' s'
    );
    // il gioco ferma la palla proprio a 9 m/s: un pelo di margine per gli arrotondamenti (seme 75, 26 dicembre 2026)
    assert.ok(Math.hypot(b.vx, b.vz) <= 9 + 1e-6, 'palla troppo veloce a ' + t.toFixed(2) + ' s');
    assert.ok(
      f.score.every(s => Number.isInteger(s) && s >= 0 && s <= f.target),
      'punteggio valido'
    );
  }
  return {
    seconds: t,
    goals: f.score[0] + f.score[1] + f.games.reduce((a, g) => a + g * f.target, 0),
    throws
  };
}

// --- biliardo: partite intere di ogni specialità, tutti i colpi del pilota automatico (come il server)
function biliardo(seed) {
  const variants = Object.keys(E.VARIANTS),
    variant = variants[seed % variants.length];
  const m = E.newGame(variant, [{ name: 'A' }, { name: 'B' }], { seed });
  E.setStarter(m, seed % 2);
  let shots = 0;
  for (; shots < 800 && !m.over; shots++) {
    E.playShot(m, E.autoShot(m));
    for (const b of m.balls) {
      if (!b.on) continue;
      assert.ok([b.x, b.z].every(Number.isFinite), `${variant}: numeri validi al colpo ${shots}`);
      const T = E.tableOf(m);
      // davanti a una buca una bilia può fermarsi appesa al bordo, col centro un po' oltre la linea della sponda
      // (seme 162, 10 dicembre 2026): lì vale, purché sia ancora attaccata alla buca
      const mouth = T.pockets.some(q => Math.hypot(b.x - q.x, b.z - q.z) < q.r + b.r);
      assert.ok(
        (Math.abs(b.x) <= T.L + 0.001 && Math.abs(b.z) <= T.W + 0.001) || mouth,
        `${variant}: bilia fuori dal tavolo`
      );
    }
    // nessuna bilia dentro un'altra dopo un colpo (la fisica le separa: non devono restare sovrapposte)
    const on = m.balls.filter(b => b.on);
    for (let i = 0; i < on.length; i++)
      for (let j = i + 1; j < on.length; j++) {
        const d = Math.hypot(on[i].x - on[j].x, on[i].z - on[j].z);
        assert.ok(d >= on[i].r + on[j].r - 0.002, `${variant}: bilie ${on[i].id} e ${on[j].id} sovrapposte`);
      }
  }
  return { variant, shots, over: !!m.over };
}

const until = Date.now() + minutes * 60000;
let games = 0,
  seed = only ?? 1;
const stats = {
  balilla: { games: 0, seconds: 0, goals: 0, throws: 0 },
  biliardo: { games: 0, shots: 0, finished: 0 }
};
do {
  const a = check('balilla', seed, () => balilla(seed));
  if (a) {
    stats.balilla.games++;
    stats.balilla.seconds += a.seconds;
    stats.balilla.goals += a.goals;
    stats.balilla.throws += a.throws;
  }
  const c = check('biliardo', seed, () => biliardo(seed));
  if (c) {
    stats.biliardo.games++;
    stats.biliardo.shots += c.shots;
    if (c.over) stats.biliardo.finished++;
  }
  games++;
  seed++;
} while (only === null && Date.now() < until);

console.log(
  `Balilla: ${stats.balilla.games} partite, ${Math.round(stats.balilla.seconds / 60)} minuti di gioco, ` +
    `${stats.balilla.goals} gol, ${stats.balilla.throws} rimesse per palla ferma. ` +
    `Biliardo: ${stats.biliardo.games} partite, ${stats.biliardo.shots} colpi, ${stats.biliardo.finished} finite.`
);
if (problems.length) {
  console.error(problems.length + ' problemi (rifare con --seme N):\n' + problems.slice(0, 20).join('\n'));
  process.exit(1);
}
console.log(`PASS partite lunghe: ${games} semi, nessun problema.`);
