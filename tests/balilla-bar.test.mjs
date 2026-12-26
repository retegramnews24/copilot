import test from 'node:test';
import assert from 'node:assert/strict';
import { BalillaHub, TAKEOVER } from '../server/club/balilla-hub.js';
import {
  L,
  W,
  R,
  GOAL,
  rows,
  control,
  comanda,
  newField,
  simulate,
  cornerHeight,
  reachable
} from '../public/lobby3d/balilla-rules.js';
import { readWallet, useWallet, walletKey } from '../server/club/club-wallet.js';

// Analisi 4.4: ai lati delle porte una palla ferma non la prendeva nessuno e si rimetteva dal foro (14,5% del campo)
test('I rialzi ai lati delle porte riportano la palla dove arriva una figura', () => {
  let total = 0,
    reached = 0;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let x = L - 0.15; x < L - R; x += 0.02)
        for (let z = GOAL + 0.04; z < W - R - 0.01; z += 0.02) {
          const f = newField({}, () => 0.3);
          f.phase = 'play';
          Object.assign(f.ball, { x: sx * x, z: sz * z, vx: 0, vz: 0 });
          assert.ok(cornerHeight(f.ball.x, f.ball.z) > 0, 'sul rialzo');
          simulate(f, 1.4); // prima che una palla ferma e irraggiungibile si rimetta (1,5 s)
          assert.equal(f.phase, 'play');
          assert.equal(cornerHeight(f.ball.x, f.ball.z), 0, 'la palla scende dal rialzo');
          total++;
          if (reachable(f)) reached++;
        }
  assert.ok(reached / total > 0.95, `raggiungibili ${reached} su ${total}`);
});
test('Il rialzo è più alto nell’angolo e zero davanti alla porta', () => {
  assert.ok(cornerHeight(L - R, W - R) > 0.02);
  assert.equal(cornerHeight(L - R, 0), 0);
  assert.equal(cornerHeight(0, W - R), 0);
});

test('Ingresso libero, rimessa manuale, cambio aste e segnapunti condiviso', t => {
  const hub = new BalillaHub();
  t.after(() => hub.stop());
  const player = id => ({
    id,
    send(raw) {
      this.state = JSON.parse(raw);
    }
  });
  const a = player('a'),
    b = player('b');
  const send = (who, action, data = {}) => hub.message(who, who.id, { action, ...data });
  function join(who, slot) {
    send(who, 'watch');
    send(who, 'join', { mode: 2, slot, target: 10, bar: true });
  }
  function score() {
    Object.assign(hub.field.ball, { x: L + 0.016, z: 0, vx: 1, vz: 0 });
    hub.field.phase = 'play';
    simulate(hub.field, 0.008);
  }
  join(a, 0);
  simulate(hub.field, 5);
  assert.equal(hub.field.phase, 'throw');
  send(a, 'ready');
  assert.equal(hub.field.phase, 'play');
  send(a, 'input', { pair: 0, slide: 0.9, angle: Math.PI });
  simulate(hub.field, 0.025);
  send(a, 'input', { pair: 1, slide: -0.8, angle: -Math.PI });
  const defense = hub.field.rods[0];
  const saved = [defense.shift, defense.angle];
  simulate(hub.field, 0.35);
  assert.deepEqual([defense.shift, defense.angle], saved);
  assert.equal(hub.field.rods[3].angle, -Math.PI);
  rows.forEach((row, i) => {
    if (row.team === 1) assert.equal(hub.field.rods[i].shift, 0);
  });
  score();
  assert.deepEqual(hub.field.score, [0, 0]);
  join(b, 2);
  score();
  hub.broadcast();
  assert.deepEqual(a.state.field.score, [1, 0]);
  assert.deepEqual(b.state.field.score, [1, 0]);
  const c = player('c');
  join(c, 3);
  assert.equal(c.state.slot, 3);
  hub.leave(c);
  hub.leave(a);
  assert.equal(hub.field.practice, true);
  assert.equal(b.state.playing, true);
});

// Scelta del proprietario (30 novembre 2026): la partita la paga uno solo (chi si siede al tavolo vuoto), la partita
// dopo la paga chi la chiede, niente premi; senza gettoni INSERT COIN e la partita non riparte (analisi Fable, area 13, R2)
test('Balilla: un gettone a partita, di uno solo, e niente premi', async t => {
  const store = new Map(),
    ctx = {
      storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) },
      blockConcurrencyWhile: fn => fn(),
      getWebSockets: () => []
    };
  const hub = new BalillaHub(ctx);
  t.after(() => hub.stop());
  const coins = async (id, n) => {
    await useWallet(ctx, { user: { id } }, { type: 'wallet-change', btn: 1 });
    await useWallet(ctx, { user: { id } }, { type: 'wallet-take', m: 'coin' });
    const w = await readWallet(ctx, { user: { id } });
    w.gettoni = n;
    await ctx.storage.put(walletKey(id), w);
  };
  const gettoni = async id => (await readWallet(ctx, { user: { id } })).gettoni;
  const player = id => ({
    id,
    msgs: [],
    send(raw) {
      const m = JSON.parse(raw);
      this.msgs.push(m);
      if (m.field) this.state = m;
    }
  });
  const settle = () => new Promise(r => setTimeout(r, 0));
  const send = (who, action, data = {}) => hub.message(who, who.id, { action, ...data });
  const join = (who, slot) => {
    send(who, 'watch');
    send(who, 'join', { mode: 2, slot, target: 10, bar: true });
  };
  const anna = player(31),
    bruno = player(32);
  await coins(31, 2);
  await coins(32, 0);
  join(anna, 0);
  await settle();
  assert.equal(await gettoni(31), 1, 'chi si siede al tavolo vuoto paga la partita');
  join(bruno, 2);
  await settle();
  assert.equal(bruno.state.slot, 2, 'chi arriva dopo gioca anche senza gettoni');
  assert.equal(await gettoni(32), 0);
  // fine partita: «di nuovo» senza gettoni non riparte e dice INSERT COIN, solo a chi l'ha chiesto
  hub.field.finished = true;
  hub.stop();
  send(bruno, 'again');
  await settle();
  assert.ok(bruno.msgs.some(m => m.coin === true));
  assert.ok(!anna.msgs.some(m => m.coin === true));
  assert.equal(hub.field.finished, true);
  assert.equal(bruno.state.slot, 2, 'resta seduto');
  // la chiede chi ha il gettone: paga solo lui, si riparte
  send(anna, 'again');
  await settle();
  assert.equal(await gettoni(31), 0);
  assert.equal(hub.field.finished, false);
  assert.ok(
    anna.msgs.some(m => m.type === 'wallet'),
    'saldo nuovo a chi paga'
  );
  // niente premi
  assert.equal((await readWallet(ctx, { user: { id: 31 } })).vassoio.coin, undefined);
  // tavolo vuoto: la partita dopo si paga di nuovo; senza gettoni ci si alza
  hub.leave(anna);
  hub.leave(bruno);
  join(bruno, 0);
  await settle();
  assert.equal(hub.seated().length, 0, 'tavolo vuoto e niente gettoni: non ci si siede');
  assert.ok(
    bruno.msgs.some(m => m.coin === true && m.out === true),
    'il telefono lascia il tavolo'
  );
});

test('Chi si ricollega con una connessione nuova riprende il suo posto al tavolo', t => {
  const hub = new BalillaHub();
  t.after(() => hub.stop());
  const conn = id => ({
    id,
    send(raw) {
      this.state = JSON.parse(raw);
    }
  });
  const old = conn('anna'),
    fresh = conn('anna');
  const send = (ws, action, data = {}) => hub.message(ws, 'anna', { action, ...data });
  send(old, 'watch');
  send(old, 'join', { mode: 2, slot: 0, target: 10, bar: true });
  assert.equal(old.state.slot, 0);
  // un secondo dispositivo vivo della stessa persona non ruba il posto (la vecchia si è fatta sentire adesso)
  send(fresh, 'watch');
  send(fresh, 'join', { mode: 2, slot: 0, target: 10, bar: true });
  assert.equal(fresh.state.slot, -1, 'due dispositivi vivi: il secondo guarda');
  assert.equal(old.state.slot, 0);
  // la vecchia connessione resta aperta ma muta (rete caduta): passato TAKEOVER, quella nuova si riprende il posto
  hub.viewers.get(old).seenAt = Date.now() - TAKEOVER - 1000;
  send(fresh, 'join', { mode: 2, slot: 0, target: 10, bar: true });
  assert.equal(fresh.state.slot, 0, 'il posto passa alla connessione nuova');
  assert.equal(hub.seated().length, 1);
  assert.ok(hub.timer, 'la partita gira');
  simulate(hub.field, 5);
  send(fresh, 'ready');
  assert.equal(hub.field.phase, 'play', 'il rilancio funziona');
});

test('Il tocco lento imprime meno velocità di un tiro rapido', () => {
  function shot(angle) {
    const field = newField();
    field.phase = 'play';
    Object.assign(field.ball, { x: rows[0].x + R + 0.0111, z: 0 });
    control(field, 0, 0, 0, angle);
    simulate(field, 0.02);
    return field.ball.vx;
  }
  const soft = shot(0.012);
  const hard = shot(0.9);
  assert.ok(soft > 0 && soft < 0.15);
  assert.ok(hard > 0.8 && hard > soft * 5);
});

test('La taratura cambia la fisica in singolo e si azzera al secondo ingresso', t => {
  const hub = new BalillaHub();
  t.after(() => hub.stop());
  const a = { send() {} };
  const b = { send() {} };
  function send(ws, action, extra = {}) {
    hub.message(ws, ws === a ? 'a' : 'b', { action, ...extra });
  }
  send(a, 'watch');
  send(a, 'join', { mode: 2, slot: 0, bar: true });
  send(b, 'watch');
  send(b, 'tune', { values: { ball: 50 } });
  assert.equal(hub.field.tuning.ball, 150); // valori fissi: pallina al 150%
  hub.field.ball.vx = 0.6;
  send(a, 'tune', { values: { ball: 100, slide: 1.1, spin: 20 } });
  assert.ok(Math.abs(hub.field.ball.vx - 0.4) < 1e-9);
  assert.deepEqual(hub.field.tuning, { ball: 100, slide: 1.1, spin: 20 });
  send(b, 'join', { mode: 2, slot: 2, bar: true });
  send(a, 'tune', { values: { ball: 50 } });
  assert.deepEqual(hub.field.tuning, { ball: 150, slide: 3.5, spin: 55 });
});

test('La stecca segue la mano: colpo piano, medio e forte, anche con due comandi arrivati insieme', () => {
  const tiro = (vel, insieme = 1) => {
    const f = newField();
    f.phase = 'play';
    Object.assign(f.rods[0], { angle: -0.9, tAngle: -0.9 });
    Object.assign(f.ball, { x: rows[0].x + 0.03, z: 0, vx: 0, vz: 0 });
    let a = -0.9,
      max = 0;
    for (let i = 0; i < 90; i += insieme) {
      for (let j = 0; j < insieme; j++) {
        a = Math.min(1, a + vel / 60);
        comanda(f, 0, 0, 0, a, 1 / 60);
      }
      simulate(f, insieme / 60);
      max = Math.max(max, f.ball.vx);
    }
    return max;
  };
  const [piano, medio, forte] = [3, 12, 45].map(v => tiro(v));
  assert.ok(piano > 0.2 && piano < medio * 0.6, piano + ' ' + medio);
  assert.ok(medio < forte * 0.7, medio + ' ' + forte);
  assert.ok(tiro(3, 2) < medio * 0.8, 'la rete a scatti non raddoppia il colpo');
});

test('Rasente al palo la palla non attraversa il fondo', () => {
  for (const z of [0.0935, 0.1, 0.105, 0.112, 0.1169, 0.12]) {
    const f = newField({ target: 5 });
    f.phase = 'play';
    for (const r of f.rods) Object.assign(r, { angle: Math.PI, tAngle: 3.14 });
    Object.assign(f.ball, { x: -0.55, z, vx: -1.04, vz: 0 });
    for (let i = 0; i < 60; i++) {
      simulate(f, 1 / 60);
      assert.ok(Math.abs(f.ball.x) < 0.63, 'fuori dal tavolo da z ' + z);
      if (f.phase !== 'play') break;
    }
  }
});
