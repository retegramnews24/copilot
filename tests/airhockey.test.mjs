// Air hockey (docs/air-hockey.md): fisica (public/airhockey-fisica.js), computer e server (server/club/airhockey-hub.js).
import assert from 'node:assert/strict';
import { newGame, step, aim, mano, computer, pack, unpack, malletBox, TABLE, PUCK, MALLET } from '../public/airhockey-fisica.js';
import { AirHockeyHub } from '../server/club/airhockey-hub.js';

const run = (g, sec, each = () => {}) => {
  for (let t = 0; t < sec; t += 1 / 120) {
    each(g);
    step(g, 1 / 120);
  }
};
const park = g => {
  // piattelli lontani dal disco
  aim(g, 0, -TABLE.PX + 0.1, TABLE.PY - 0.1);
  aim(g, 1, TABLE.PX - 0.1, TABLE.PY - 0.1);
  g.m[0].x = -TABLE.PX + 0.1;
  g.m[0].y = TABLE.PY - 0.1;
  g.m[1].x = TABLE.PX - 0.1;
  g.m[1].y = TABLE.PY - 0.1;
};

// ---------- cuscino d'aria: il disco rallenta pochissimo ----------
let g = newGame({ serve: 0 });
park(g);
g.puck = { x: -0.5, y: 0, vx: 0, vy: 0.5 };
run(g, 0.5);
const after = Math.hypot(g.puck.vx, g.puck.vy);
assert.ok(after > 0.45 && after < 0.5, 'quasi senza attrito: ' + after);

// ---------- sponda: rimbalza e perde un po' ----------
g = newGame({ serve: 0 });
park(g);
g.puck = { x: -0.3, y: 0, vx: 0, vy: 3 };
let rails = 0;
run(g, 0.4, q => (rails += q.events.splice(0).filter(e => e.e === 'rail').length));
assert.ok(g.puck.vy < 0 && g.puck.vy > -3 && g.puck.vy < -2.2, 'rimbalzo ' + g.puck.vy);
assert.ok(rails >= 1);

// ---------- gol: nella porta del blu segna il rosso, il disco torna a chi l'ha subito ----------
g = newGame({ serve: 0 });
park(g);
g.puck = { x: 0.3, y: 0, vx: 4, vy: 0 };
run(g, 0.5);
assert.deepEqual(g.score, [1, 0]);
assert.equal(g.phase, 'goal');
run(g, 1.5);
assert.equal(g.phase, 'play');
assert.ok(g.puck.x > 0, 'il disco al blu, che ha subito il gol');
// fuori dalla porta (sopra la bocca) rimbalza
g = newGame({ serve: 0 });
park(g);
g.puck = { x: 0.3, y: TABLE.GOAL + 0.08, vx: 4, vy: 0 };
run(g, 0.4);
assert.deepEqual(g.score, [0, 0]);
assert.ok(g.puck.vx < 0);

// ---------- piattello: colpisce il disco con la velocità della mano, resta nella sua metà ----------
g = newGame({ serve: 0 });
g.m[0].x = -0.6;
g.m[0].y = 0;
g.puck = { x: -0.45, y: 0, vx: 0, vy: 0 };
g.m[1].y = TABLE.PY - 0.1; // il blu di lato, così il disco non gli sbatte contro
aim(g, 1, TABLE.PX - 0.1, TABLE.PY - 0.1);
aim(g, 0, 0.5, 0); // oltre la metà: si ferma alla riga
run(g, 0.05); // appena dopo il colpo (in 0,15 s il disco è già nella porta)
assert.ok(g.puck.vx > 3, 'tiro ' + g.puck.vx);
run(g, 0.3);
assert.ok(g.m[0].x <= 0, 'il rosso non passa la metà');
assert.deepEqual(g.score, [1, 0], 'tiro dritto in porta');
const b = malletBox(1);
assert.ok(b.x0 === 0 && b.x1 === TABLE.PX - MALLET.r);

// ---------- computer contro computer: le partite finiscono, il disco resta sul tavolo ----------
for (let k = 0; k < 6; k++) {
  g = newGame();
  let t = 0;
  while (g.phase !== 'end' && t < 900) {
    computer(g, 0, 0.4);
    computer(g, 1, 0.7);
    step(g, 1 / 120);
    t += 1 / 120;
    assert.ok(Number.isFinite(g.puck.x + g.puck.y + g.puck.vx + g.puck.vy));
    assert.ok(Math.abs(g.puck.y) <= TABLE.PY - PUCK.r + 1e-9);
    assert.ok(Math.hypot(g.puck.vx, g.puck.vy) <= 14.0001);
  }
  assert.equal(g.phase, 'end', 'partita finita');
  assert.equal(Math.max(...g.score), 7);
}
// messaggio in numeri interi e ritorno
const u = unpack(JSON.parse(JSON.stringify(pack(g))));
assert.deepEqual(u.score, g.score);
assert.ok(Math.abs(u.puck.x - g.puck.x) < 0.001);

// ---------- server ----------
const got = new Map();
const sock = name => {
  const ws = { name, send: m => (got.get(ws) || got.set(ws, []).get(ws)).push(JSON.parse(m)) };
  return ws;
};
const lastMsg = ws => (got.get(ws) || []).at(-1);
const hub = new AirHockeyHub();
const anna = sock('anna'),
  bruno = sock('bruno'),
  carla = sock('carla');
hub.message(carla, 3, { action: 'watch' });
assert.equal(lastMsg(carla).slot, -1);
hub.message(anna, 1, { action: 'join', slot: 0 });
assert.ok(hub.timer, 'da sola si gioca contro il computer');
assert.equal(lastMsg(carla).occupied.length, 1);
hub.message(anna, 1, { action: 'input', x: -0.5, y: 0.1 });
assert.equal(hub.game.m[0].tx, -0.5);
// stesso posto preso: no
hub.message(bruno, 2, { action: 'join', slot: 0 });
assert.ok(got.get(bruno).some(m => m.no === 'occupato'));
// Bruno al blu: partita nuova in due
hub.game.score = [3, 1];
hub.message(bruno, 2, { action: 'join', slot: 1 });
assert.deepEqual(hub.game.score, [0, 0]);
assert.deepEqual(lastMsg(carla).occupied.sort(), [0, 1]);
// a partita finita «di nuovo»
hub.game.phase = 'end';
hub.message(bruno, 2, { action: 'again' });
assert.equal(hub.game.phase, 'play');
// se ne vanno tutti: il tavolo si ferma
hub.message(anna, 1, { action: 'leave' });
assert.ok(hub.timer, 'resta Bruno contro il computer');
hub.message(bruno, 2, { action: 'leave' });
assert.equal(hub.timer, null);
hub.stop();

// ---------- la mano: tocco piano, colpo piano (prima il piattello scattava sempre a 7 m/s) ----------
const tiro = v => {
  const g = newGame({ serve: 0 });
  Object.assign(g.m[1], { y: TABLE.PY - 0.1, ty: TABLE.PY - 0.1 });
  Object.assign(g.m[0], { x: -0.7, tx: -0.7, y: 0, ty: 0 });
  let max = 0;
  for (let t = 0, x = -0.7; t < 0.8; t += 1 / 60) {
    x = Math.min(-0.35, x + v / 60);
    mano(g, 0, x, 0, 1 / 60);
    step(g, 1 / 60);
    max = Math.max(max, g.puck.vx);
  }
  return max;
};
const [piano, forte] = [tiro(0.5), tiro(3)];
assert.ok(piano > 0.5 && piano < 1.6, 'colpo piano ' + piano);
assert.ok(forte > 4 && forte < 7, 'colpo forte ' + forte);

// ---------- scelta dei gol e premio di 5 gettoni, solo in due ----------
{
  const h = new AirHockeyHub(),
    premi = [];
  h.premio = id => premi.push(id);
  const finita = vince => {
    h.game.score = vince ? [0, h.game.target - 1] : [h.game.target - 1, 0];
    h.game.m[0].y = h.game.m[1].y = h.game.m[0].ty = h.game.m[1].ty = 0.4;
    h.game.phase = 'play';
    h.game.puck = { x: (vince ? -1 : 1) * 0.97, y: 0, vx: (vince ? -1 : 1) * 5, vy: 0 };
    h.ultimo = Date.now() - 100;
    h.avanza();
    assert.equal(h.game.phase, 'end');
  };
  h.message(anna, 1, { action: 'join', slot: 0, target: 5 });
  assert.equal(h.game.target, 5);
  assert.equal(lastMsg(anna).scelta, true);
  finita(0);
  assert.deepEqual(premi, [], 'contro il computer niente premio');
  h.message(bruno, 2, { action: 'join', slot: 1, target: 10 });
  assert.equal(h.game.target, 5, 'sceglie chi ha aperto il tavolo');
  h.message(bruno, 2, { action: 'target', target: 10 });
  assert.equal(h.game.target, 5);
  h.message(anna, 1, { action: 'target', target: 10 });
  h.message(anna, 1, { action: 'target', target: 3 });
  assert.equal(h.game.target, 10);
  finita(1);
  h.ultimo = Date.now() - 100;
  h.avanza();
  assert.deepEqual(premi, ['2'], 'un premio solo, a chi vince');
  h.message(anna, 1, { action: 'again' });
  h.game.score = [1, 0];
  h.message(anna, 1, { action: 'target', target: 5 });
  assert.equal(h.game.target, 10, 'a partita cominciata non si cambia');
  h.message(bruno, 2, { action: 'leave' });
  finita(0);
  assert.deepEqual(premi, ['2'], 'se l’altro se ne va niente premio');
  // il server dice quale comando ha visto (anticipo del telefono)
  h.message(anna, 1, { action: 'input', x: -0.5, y: 0, d: 16, n: 41 });
  h.broadcast();
  assert.equal(lastMsg(anna).k, 41);
  h.stop();
}
console.log('air hockey: ok');
