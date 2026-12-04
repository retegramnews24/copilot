// Partite degli altri dal vivo in sala giochi (docs/partite-dal-vivo.md):
// - flipper: fotografie della partita (public/flipper/live.js) piccole e ben fatte, chi guarda le ridisegna tra due
//   fotografie; il server (server/club/club-pinball-live.js) le gira solo a chi guarda quel tavolo, solo da chi ci
//   gioca, e dà l'ultima a chi arriva;
// - slot: il giro nella posa passa dal server (prima le slot mancavano dall'elenco delle macchinette);
// - balilla: palla e aste in numeri interi, rilette uguali dal telefono.
import assert from 'node:assert/strict';
import * as GP from '../public/flipper/physics.js';
import * as GT from '../public/flipper/physics-gt.js';
import { pack, validLive, liveView, LIVE_DELAY, LIVE_STALE } from '../public/flipper/live.js';
import { PinballLive, LIVE_GAP } from '../server/club/club-pinball-live.js';
import { clubMessage } from '../server/club/messaggi.js';
import { machineUse } from '../server/club/club-machines.js';
import { newField, simulate, throwIn, packBallRods, readField } from '../public/lobby3d/balilla-rules.js';
import { publicField } from '../server/club/balilla-hub.js';

// ---------- flipper: fotografie ----------
for (const [name, T] of [
  ['Grand Prix', GP],
  ['Binotto GT', GT]
]) {
  // una partita vera giocata a caso: leva, flipper, scossoni; ogni fotografia deve essere valida e stare nei
  // 512 caratteri dei messaggi della Lobby (con il resto del messaggio)
  const g = T.newGame();
  let longest = 0,
    seenRamp = false,
    seenMulti = false;
  const events = [];
  for (let step = 0; step < 20 * 600 && !g.over; step++) {
    if (step % 400 === 10) T.pull(g, true);
    if (step % 400 === 30) T.pull(g, false);
    T.setFlipper(g, 0, step % 23 < 4);
    T.setFlipper(g, 1, step % 19 < 4);
    T.simulate(g, 0.05);
    events.push(...g.events.splice(0));
    const s = pack(g, step + 1, 12345, 3, events);
    events.length = 0;
    assert.ok(validLive(s), name + ': fotografia valida al passo ' + step);
    const text = JSON.stringify({ type: 'pinball-live', table: 'gt', s });
    longest = Math.max(longest, text.length);
    if (g.balls.some(b => b.ramp)) seenRamp = true;
    if (g.balls.length > 1) seenMulti = true;
  }
  assert.ok(longest < 512, name + ': messaggio sotto i 512 caratteri (' + longest + ')');
  console.log(
    'PASS ' +
      name +
      ': fotografie valide, al massimo ' +
      longest +
      ' caratteri' +
      (seenRamp ? ', con la rampa' : '') +
      (seenMulti ? ', con il multiball' : '') +
      '.'
  );
}
assert.equal(validLive(null), false);
assert.equal(validLive([1, 2, 3]), false);
{
  const s = pack(GP.newGame(), 1, 1, 0, []);
  assert.equal(validLive([...s.slice(0, 18), [[1, 2, 3]], ...s.slice(19)]), false, 'pallina con tre numeri');
  assert.equal(validLive([...s.slice(0, 16), 'x'.repeat(40), ...s.slice(17)]), false, 'scritta troppo lunga');
  assert.equal(validLive([...s.slice(0, 20), [[99, 1]]]), false, 'suono che non esiste');
}
console.log('PASS flipper: fotografie storte rifiutate.');

// ---------- flipper: chi guarda ----------
{
  const g = GP.newGame();
  const view = liveView(GP.newGame);
  // due fotografie a 50 ms di distanza: la pallina va da x 100 mm a x 200 mm; arrivano a 0 e 50 ms (ora di chi guarda)
  g.balls = [{ x: 0.1, y: 0.3, vx: 0, vy: 0 }];
  g.clock = 1;
  g.events.push({ type: 'bumper', power: 0.8 });
  const a = pack(g, 1, 7, 0, g.events.splice(0));
  g.balls = [{ x: 0.2, y: 0.3, vx: 0, vy: 0 }];
  g.clock = 1.05;
  g.t.flippers[0].a = g.t.flippers[0].rest + 0.4;
  const b = pack(g, 2, 7, 1, []);
  assert.ok(view.receive(a, 1000));
  assert.ok(view.receive(b, 1050));
  assert.equal(view.receive(b, 1060), false, 'fotografia doppia ignorata');
  // ridisegnata LIVE_DELAY ms indietro: a 1000 + LIVE_DELAY + 25 la pallina è a metà strada
  const sounds = [];
  const shown = view.frame(1000 + LIVE_DELAY + 25, sounds);
  assert.ok(Math.abs(shown.balls[0].x - 0.15) < 0.002, 'pallina a metà: ' + shown.balls[0].x);
  assert.ok(Math.abs(shown.t.flippers[0].a - shown.t.flippers[0].rest - 0.2) < 0.002, 'paletta a metà');
  assert.deepEqual(sounds, [{ type: 'bumper', power: 0.8 }], 'il suono della prima fotografia, una volta');
  const again = [];
  view.frame(1000 + LIVE_DELAY + 30, again);
  assert.deepEqual(again, [], 'il suono non si ripete');
  assert.equal(view.frame(1050 + LIVE_STALE + 1), null, 'chi gioca tace da tanto: tavolo in attesa');
  // partita nuova (gid diverso): si riparte da capo
  const c = pack(GP.newGame(), 1, 8, 0, []);
  assert.ok(view.receive(c, 9000));
  assert.ok(view.frame(9000 + LIVE_DELAY));
}
{
  // rampa: la posizione lungo la rampa si muove anche lei tra le due fotografie
  const g = GT.newGame(),
    view = liveView(GT.newGame);
  g.balls = [{ x: 0.2, y: 0.5, vx: 0, vy: 0, ramp: { k: 1, s: 0.1, v: 1 } }];
  g.clock = 2;
  view.receive(pack(g, 1, 3, 0, []), 0);
  g.balls[0].ramp.s = 0.2;
  g.clock = 2.05;
  view.receive(pack(g, 2, 3, 0, []), 50);
  const shown = view.frame(LIVE_DELAY + 25);
  assert.equal(shown.balls[0].ramp.k, 1);
  assert.ok(Math.abs(shown.balls[0].ramp.s - 0.15) < 0.002, 'a metà della rampa');
}
console.log('PASS flipper: chi guarda vede pallina, palette e rampa tra due fotografie, i suoni una volta.');

// ---------- flipper: il server gira le fotografie ----------
function socket(id, pose = null) {
  return {
    a: { user: { id, name: 'P' + id }, inClub: true, closed: false, clubPose: pose },
    got: [],
    send(raw) {
      this.got.push(JSON.parse(raw));
    }
  };
}
{
  const live = new PinballLive();
  const player = socket(1, { station: 'flipper' }),
    near = socket(2, { station: 'walk' }),
    other = socket(3, { station: 'walk' }),
    stranger = socket(4, { station: 'walk' });
  const s = pack(GP.newGame(), 1, 9, 0, []);
  let now = 1000;
  live.message(near, near.a, { type: 'pinball-watch', table: 'gp' }, now);
  live.message(other, other.a, { type: 'pinball-watch', table: 'gt' }, now);
  live.message(player, player.a, { type: 'pinball-live', table: 'gp', s }, (now += 100));
  assert.equal(near.got.length, 1, 'chi guarda il Grand Prix la riceve');
  assert.equal(near.got[0].from, '1');
  assert.equal(other.got.length, 0, 'chi guarda il GT no');
  assert.equal(player.got.length, 0, 'a chi gioca non torna');
  // troppo presto (più di circa 26 al secondo): scartata
  live.message(
    player,
    player.a,
    { type: 'pinball-live', table: 'gp', s: pack(GP.newGame(), 2, 9, 0, []) },
    now + LIVE_GAP - 5
  );
  assert.equal(near.got.length, 1, 'fotografie troppo fitte scartate');
  // chi non sta giocando a quel tavolo non manda niente
  live.message(stranger, stranger.a, { type: 'pinball-live', table: 'gp', s }, (now += 100));
  live.message(player, player.a, { type: 'pinball-live', table: 'gt', s }, (now += 100));
  assert.equal(near.got.length, 1, 'solo chi gioca a quel tavolo');
  // fotografia storta scartata
  live.message(player, player.a, { type: 'pinball-live', table: 'gp', s: [1, 2] }, (now += 100));
  assert.equal(near.got.length, 1, 'fotografia storta scartata');
  // chi arriva a partita iniziata riceve subito l'ultima
  live.message(stranger, stranger.a, { type: 'pinball-watch', table: 'gp' }, (now += 100));
  assert.equal(stranger.got.length, 1, 'arrivato vicino al tavolo: subito la partita');
  live.message(stranger, stranger.a, { type: 'pinball-watch', table: 'gp' }, (now += 100));
  assert.equal(stranger.got.length, 1, 'il watch seguente non la rimanda');
  // fine partita: tutti tornano al tavolo in attesa, chi arriva dopo non riceve niente
  live.message(player, player.a, { type: 'pinball-live', table: 'gp', end: true }, (now += 100));
  assert.equal(near.got.at(-1).end, true);
  assert.equal(live.last.gp, null);
  // chi si è allontanato (off) o tace da tanto non riceve più
  live.message(stranger, stranger.a, { type: 'pinball-watch', table: 'gp', off: true }, (now += 100));
  live.message(player, player.a, { type: 'pinball-live', table: 'gp', s }, (now += 100));
  assert.equal(stranger.got.length, 2, 'off: niente più fotografie');
  live.message(player, player.a, { type: 'pinball-live', table: 'gp', s }, (now += 9000));
  assert.equal(near.got.length, 3, 'chi tace da più di 8 secondi esce dall’elenco');
  // anche attraverso clubMessage, come lo chiama worker.js
  const room = { pinballLive: new PinballLive() },
    w = socket(5, { station: 'walk' }),
    p = socket(6, { station: 'flipper-gt' });
  await clubMessage(room, w, w.a, { type: 'pinball-watch', table: 'gt' });
  await clubMessage(room, p, p.a, { type: 'pinball-live', table: 'gt', s: pack(GT.newGame(), 1, 2, 0, []) });
  assert.equal(w.got.length, 1, 'clubMessage passa la fotografia');
}
console.log('PASS flipper: il server gira le fotografie solo da chi gioca a chi guarda quel tavolo.');

// ---------- slot: il giro nella posa ----------
{
  const me = { user: { id: 1 }, memberId: 1, inClub: true, seen: Date.now() };
  const use = k => machineUse({ station: 'walk', use: { m: 'slot-oro', k, n: 4, t: 0 } }, me, [me]);
  assert.deepEqual(use('2'), { m: 'slot-oro', k: '2', n: 4, t: 0 }, 'leva tirata');
  assert.deepEqual(use('2047-40-0'), { m: 'slot-oro', k: '2047-40-0', n: 4, t: 0 }, 'risultato del giro');
  // una persona alla volta anche alle slot
  const other = {
    user: { id: 2 },
    memberId: 2,
    inClub: true,
    seen: Date.now(),
    clubPose: { use: { m: 'slot-oro' } }
  };
  assert.equal(
    machineUse({ station: 'walk', use: { m: 'slot-oro', k: '', n: 0, t: 0 } }, me, [me, other]),
    undefined
  );
}
console.log('PASS slot: il giro passa nella posa, una persona alla volta per macchina.');

// ---------- balilla: messaggi più corti ----------
{
  const f = newField({ bar: true });
  throwIn(f, Math.random, 1);
  f.rods.forEach((r, i) => ((r.shift = 0.0123 * (i - 4)), (r.angle = -0.4 + i * 0.1)));
  for (let i = 0; i < 90; i++) simulate(f, 1 / 120);
  const back = readField(JSON.parse(JSON.stringify(publicField(f))));
  assert.ok(Math.abs(back.ball.x - f.ball.x) < 0.001 && Math.abs(back.ball.z - f.ball.z) < 0.001, 'palla');
  back.rods.forEach((r, i) => {
    assert.ok(Math.abs(r.shift - f.rods[i].shift) < 0.001, 'spostamento asta ' + i);
    assert.ok(Math.abs(r.angle - f.rods[i].angle) < 0.001, 'angolo asta ' + i);
  });
  assert.equal(packBallRods(f).rods.length, f.rods.length * 2);
  const size = JSON.stringify(publicField(f)).length;
  assert.ok(size < 400, 'campo del balilla corto: ' + size);
  console.log('PASS balilla: palla e aste in numeri interi, rilette uguali (' + size + ' caratteri).');
}
