// La posa che la Lobby 3D manda al server (public/lobby3d/posa.js, tappa 14.20), provata senza grafica: con un
// «kit» finto al posto della Lobby. Controlla da dove viene ogni posa: in giro, seduti, al balilla, al flipper,
// al Pong, fermi (parked), e i pezzi in più del descrittore (colori, gatta).
import assert from 'node:assert/strict';
import { buildPose } from '../public/lobby3d/posa.js';

const kit = {
  active: true,
  parked: null,
  seating: null,
  monitor: null,
  pongAnchor: null,
  crouching: false,
  guarding: false,
  heading: 0.5,
  jumpCount: 0,
  punchCount: 0,
  lastHit: null,
  t: 0,
  catCalls: 0,
  catGuide: false,
  catPets: 0,
  cam: { yaw: 0, pitch: 0.4 },
  pos: { x: 1.234, z: -2.26 },
  me: { lookYaw: 0 },
  cat: { ready: () => false, netState: () => ({ c: 'dorme' }) },
  cinemaFloor: () => -0.3,
  heldPose: () => ({}),
  pinball: { active: false, slot: () => 0 },
  tableFootball: { seat: null },
  porte: {},
  salaGiochi: { pinballKind: 'gp' },
  stools: []
};
const { currentPose, descriptor } = buildPose(kit);

// in giro: posizione e direzione arrotondate al ventesimo
assert.deepEqual(currentPose(), { station: 'walk', x: 1.25, z: -2.25, yaw: 0.5 });
// abbassato, in parata, testa girata
Object.assign(kit, { crouching: true, guarding: true });
kit.me.lookYaw = 0.31;
const moving = currentPose();
assert.equal(moving.crouch, 1);
assert.equal(moving.guard, 1);
assert.equal(moving.look, 0.3);
Object.assign(kit, { crouching: false, guarding: false });
kit.me.lookYaw = 0;

// Lobby chiusa: niente posa; fermi in un posto (parked): quella posa
kit.active = false;
assert.equal(currentPose(), null);
kit.active = true;
kit.parked = { station: 'zona' };
assert.deepEqual(currentPose(), { station: 'zona' });
kit.parked = null;

// al balilla e al flipper decidono loro
kit.tableFootball.seat = { station: 'balilla', slot: 2 };
assert.deepEqual(currentPose(), { station: 'balilla', slot: 2 });
kit.tableFootball.seat = null;
// il flipper è sempre lo stesso oggetto (come nella Lobby vera): cambia solo se è attivo
kit.pinball.active = true;
assert.deepEqual(currentPose(), { station: 'flipper', slot: 0 });
kit.salaGiochi.pinballKind = 'gt';
assert.equal(currentPose().station, 'flipper-gt');
kit.pinball.active = false;

// seduti al cinema: altezza dal pavimento del cinema
kit.seating = { seat: true, yaw: Math.PI };
const sit = currentPose();
assert.equal(sit.station, 'seat');
assert.equal(sit.y, -0.3);
kit.seating = null;

// descrittore: la posa più i colori del personaggio; la gatta solo da chi la guida e con la mappa pronta
const look = descriptor();
assert.equal(look.station, 'walk');
for (const key of ['shirt', 'shorts', 'accent', 'hair', 'skin'])
  assert.match(look[key], /^#[0-9a-f]{6}$/i, key);
assert.equal(look.bbg, undefined);
kit.catGuide = true;
assert.deepEqual(descriptor().bbg, { c: 'dorme' });
kit.cat.ready = () => true;
kit.catPets = 3;
assert.equal(descriptor().gm, 1);
assert.equal(descriptor().cat, 3);

console.log(
  'PASS posa della Lobby 3D: in giro, abbassati, ferma, balilla, cinema, colori, gatta (senza grafica).'
);
