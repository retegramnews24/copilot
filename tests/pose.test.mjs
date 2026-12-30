// Posa del club (server/club/posa.js, tappa 14.10): cosa passa agli altri e cosa viene scartato.
import assert from 'node:assert/strict';
import { clubPose, catState, RIDE_LIMITS } from '../server/club/posa.js';

const opts = (more = {}) => ({ closed: false, canGuideCat: () => true, machineUse: () => null, ...more });
const look = { shirt: '#112233', shorts: '#445566', accent: '#778899', hair: '#aabbcc', skin: '#ddeeff' };

// app nascosta, posa mancante o stazione strana: niente posa
assert.equal(clubPose({ station: 'walk', x: 1, z: 1 }, opts({ closed: true })), null);
assert.equal(clubPose(null, opts()), null);
assert.equal(clubPose({ station: 'Walk!' }, opts()), null);

// in giro: posizione arrotondata e chiusa nel club, colori sbagliati sostituiti, campi sconosciuti scartati
const walk = clubPose(
  { station: 'walk', x: 1.234, z: -99, yaw: 0.51, ...look, shirt: 'rosso', hacker: 1 },
  opts()
);
assert.equal(walk.station, 'walk');
assert.equal(walk.x, 1.25);
assert.equal(walk.z, -30);
assert.equal(walk.yaw, 0.5);
assert.equal(walk.shirt, '#35618a');
assert.equal(walk.hair, '#aabbcc');
assert.equal(walk.hacker, undefined);
assert.equal(walk.slot, 0);

// colpi, salto, abbassato, parata: solo contatori validi
const moves = clubPose(
  {
    station: 'walk',
    x: 0,
    z: 0,
    jump: 3,
    punch: -1,
    crouch: 1,
    guard: 1,
    cuori: 7,
    hit: { id: 'tg:1', n: 2 }
  },
  opts()
);
assert.equal(moves.jump, 3);
assert.equal(moves.punch, undefined);
// giri di cuori ai quadri di William e Nike: passano, ma solo come numero intero positivo
assert.equal(moves.cuori, 7);
assert.equal(clubPose({ station: 'walk', x: 0, z: 0, cuori: 'tanti' }, opts()).cuori, undefined);
assert.equal(moves.crouch, 1);
assert.deepEqual(moves.hit, { id: 'tg:1', n: 2, blocked: false });

// seduti al cinema: altezza e testa nei loro limiti
const seat = clubPose({ station: 'seat', x: 1, z: 9, y: 9, look: 5, pitch: -5 }, opts());
assert.equal(seat.y, 3);
assert.equal(seat.look, 3.2);
assert.equal(seat.pitch, -1.6);

// Lunapark: il parco è più grande del club; ogni giostra ha i suoi posti (RIDE_LIMITS)
const park = clubPose({ station: 'lunapark', x: 150, z: -150, yaw: 0 }, opts());
assert.equal(park.x, 150);
assert.equal(park.z, -150);
for (const [ride, [cabs, seats]] of Object.entries(RIDE_LIMITS)) {
  const ok = clubPose({ station: 'lunapark', x: 0, z: 0, ride, cab: cabs - 1, seat: seats - 1 }, opts());
  assert.equal(ok.cab, cabs - 1, ride + ': last cabin');
  assert.equal(ok.seat, seats - 1, ride + ': last seat');
  const out = clubPose({ station: 'lunapark', x: 0, z: 0, ride, cab: cabs, seat: seats }, opts());
  assert.equal(out.cab, -1, ride + ': cabin out of range');
  assert.equal(out.seat, -1, ride + ': seat out of range');
}
// ore della posa: solo vicino ad adesso
const now = Date.now();
const timed = clubPose(
  { station: 'lunapark', x: 0, z: 0, ride: 'montagne', dep: now, tg: now - 3600000 },
  opts()
);
assert.equal(timed.dep, now);
assert.equal(timed.tg, undefined);
// macchinine libere: fuori pista scartate
const car = [0, -36, 30, 0, 1, 1, 1, now];
assert.equal(
  clubPose({ station: 'lunapark', x: 0, z: 0, ride: 'autoscontri', lib: [car] }, opts()).lib.length,
  1
);
const away = [0, 50, 30, 0, 1, 1, 1, now];
assert.equal(
  clubPose({ station: 'lunapark', x: 0, z: 0, ride: 'autoscontri', lib: [away] }, opts()).lib,
  undefined
);

// la gatta: solo da chi la può guidare, e con uno stato valido
const bbg = { x: 40, z: 1, y: 0, r: 0, c: 'cammina', v: 1, m: 1, a: 2, b: 3 };
assert.equal(clubPose({ station: 'walk', x: 0, z: 0, bbg }, opts()).bbg.x, 30);
assert.equal(
  clubPose({ station: 'walk', x: 0, z: 0, bbg }, opts({ canGuideCat: () => false })).bbg,
  undefined
);
assert.equal(catState({ c: 'Salta!' }), null);
let asked = 0;
clubPose({ station: 'walk', x: 0, z: 0 }, opts({ canGuideCat: () => ++asked }));
assert.equal(asked, 0, 'without a cat state the guide is not asked');

// macchinetta in uso: la decide club-machines.js, la posa la porta
assert.deepEqual(clubPose({ station: 'walk', x: 0, z: 0 }, opts({ machineUse: () => ({ m: 1 }) })).use, {
  m: 1
});

// seduti a un cabinato di Binotto GT mentre si corre: [x, z, giri, pista] dell'auto, arrotondati (pianta sugli schermi dei
// cabinati, public/lobby3d/cabinati-gt.js); con un altro posto, numeri sbagliati o fuori pista niente
assert.deepEqual(clubPose({ station: 'binotto-gt', slot: 2, gt: [120.4, -33.6, 3.2, 'monza'] }, opts()).gt, [
  120,
  -34,
  3,
  'monza'
]);
assert.equal(clubPose({ station: 'binotto-gt', slot: 2, gt: [120.4, -33.6, 3.2, 'monza'] }, opts()).slot, 2);
assert.deepEqual(clubPose({ station: 'binotto-gt', gt: [-6079, 0, 250, 'lemans'] }, opts()).gt, [
  -6079,
  0,
  99,
  'lemans'
]);
assert.equal(clubPose({ station: 'walk', x: 0, z: 0, gt: [1, 2, 0, 'monza'] }, opts()).gt, undefined);
assert.equal(clubPose({ station: 'binotto-gt', gt: [1, 2] }, opts()).gt, undefined);
assert.equal(clubPose({ station: 'binotto-gt', gt: [1, 'a', 0, 'monza'] }, opts()).gt, undefined);
assert.equal(clubPose({ station: 'binotto-gt', gt: [19000, 2, 0, 'monza'] }, opts()).gt, undefined);
assert.equal(clubPose({ station: 'binotto-gt', gt: [1, 2, 0, 5] }, opts()).gt, undefined);
// il visore 3D (lobby3d/visore.js): solo seduti a un cabinato e solo col valore 1
assert.equal(clubPose({ station: 'binotto-gt', slot: 1, vr: 1 }, opts()).vr, 1);
assert.equal(clubPose({ station: 'binotto-gt', slot: 1, vr: 'si' }, opts()).vr, undefined);
assert.equal(clubPose({ station: 'walk', x: 0, z: 0, vr: 1 }, opts()).vr, undefined);
// il «🔗 Link» dei cabinati (gt-cabinato.js): solo seduti a un cabinato e solo col valore 1
assert.equal(clubPose({ station: 'binotto-gt', slot: 2, link: 1 }, opts()).link, 1);
assert.equal(clubPose({ station: 'binotto-gt', slot: 2, link: true }, opts()).link, undefined);
assert.equal(clubPose({ station: 'walk', x: 0, z: 0, link: 1 }, opts()).link, undefined);

console.log(
  'PASS posa: app nascosta, in giro, seduti, Lunapark e giostre, ore, macchinine, gatta, macchinette, Binotto GT.'
);
