// Biliardo online: creazione, ingresso, turni, colpi rifatti uguali sul telefono, pilota automatico, fine partita.
// Più le quattro specialità giocate dal computer fino alla fine (regole e fisica senza errori).
import assert from 'node:assert/strict';
import * as E from '../public/biliardo/engine.js';
import * as P from '../public/biliardo/physics.js';
import { plan } from '../public/biliardo/ai.js';
import {
  makeMatch,
  joinMatch,
  leaveMatch,
  startMatch,
  playMatch,
  advanceMatch,
  cleanShot,
  shooter,
  teamMatch,
  aimTurn,
  cleanAim,
  surrenderMatch,
  pausaMatch,
  PAUSE_MAX,
  PAUSA_RISPOSTA,
  PAUSA_VIA,
  AWAY
} from '../server/games/biliardo-server.js';

const anna = { player: 'p-anna', name: 'Anna' },
  bruno = { player: 'p-bruno', name: 'Bruno' },
  carla = { player: 'p-carla', name: 'Carla' },
  dario = { player: 'p-dario', name: 'Dario' },
  elena = { player: 'p-elena', name: 'Elena' };
let now = 1000;

// ---- tagli: la bilia colpita parte sulla linea di mira (analisi dell'8-10 dicembre: prima fino a 8 gradi fuori) ----
// Tagli di 15, 30, 45 e 60 gradi, più distanze e forze, la bianca spostata di pochi millimetri, con e senza effetto
// laterale: la linea (castAim lungo shotDir, come aimGuide in main.js) e la bilia colpita devono stare entro 0,2 gradi.
{
  const T = P.makeTable('pool'),
    R = T.R;
  let worst = 0;
  for (const cut of [15, 30, 45, 60])
    for (const dist of [0.12, 0.3, 0.6, 1])
      for (const speed of [0.6, 2, 4, 6.5])
        for (const off of [0, 0.0013, 0.0029])
          for (const sx of [0, 0.8, -0.8]) {
            // la bianca va lungo il tavolo (+x), la colpita parte a «cut» gradi; con l'effetto la stecca punta un
            // po' di lato, quanto basta perché la bianca (deviata) vada lungo +x
            const th = (cut * Math.PI) / 180,
              ux = 1,
              uz = sx * 0.025;
            const o = P.makeBall(1, 0.7, 0, R),
              c = P.makeBall(0, o.x - 2 * R * Math.cos(th) - dist - off, o.z - 2 * R * Math.sin(th), R);
            const balls = [c, o];
            const dir = P.shotDir(ux, uz, sx),
              hit = P.castAim(T, balls, c, dir.x, dir.z);
            assert.equal(hit.ball, o, 'la linea trova la bilia');
            const line = Math.atan2(o.z - (c.z + dir.z * hit.t), o.x - (c.x + dir.x * hit.t));
            // effetto alto 0,8: la bianca parte già rotolando (col colpo al centro, piano e da lontano, non arriva)
            P.strike(c, ux, uz, speed, 0.8, sx);
            const ev = [];
            for (let i = 0; i < 4000 && !ev.some(e => e.t === 'ball'); i++) P.step(T, balls, null, P.H, ev);
            let d = Math.abs(Math.atan2(o.vz, o.vx) - line);
            if (d > Math.PI) d = 2 * Math.PI - d;
            worst = Math.max(worst, (d * 180) / Math.PI);
          }
  assert.ok(worst < 0.2, 'nei tagli la bilia colpita parte entro 0,2 gradi dalla linea: ' + worst.toFixed(3));
}

// ---- effetti come nel vero (11 dicembre 2026): colpo al centro senza rotazione, tiro a ritornare, effetto laterale ----
{
  const libero = { ...P.makeTable('carom'), rails: [], L: 1e6, W: 1e6 }, // senza sponde
    R = P.TABLES.pool.R;
  // colpo dritto e pieno: dove si ferma la bianca rispetto al punto dell'urto (+ segue, − torna indietro)
  const dritto = (sy, speed, dist) => {
    const c = P.makeBall(0, -dist - 2 * R, 0, R),
      o = P.makeBall(1, 0, 0, R);
    P.strike(c, 1, 0, speed, sy, 0);
    for (let i = 0; i < 20000; i++) {
      P.step(libero, [c, o], null, P.H, []);
      if (!P.moving([c, o])) break;
    }
    return c.x + 2 * R;
  };
  assert.ok(Math.abs(dritto(0, 3, 0.3)) < 0.3, 'colpo al centro da vicino: la bianca si ferma quasi sul posto');
  assert.ok(dritto(-1, 3, 0.3) < -1, 'effetto basso: la bianca torna indietro');
  assert.ok(dritto(1, 3, 0.3) > 2, 'effetto alto: la bianca segue');
  assert.ok(dritto(0, 1.5, 1.5) > 0.2, 'piano e da lontano la bianca arriva rotolando e segue un po');
  // la bianca non accelera da sola dopo il colpo (prima con l'effetto alto passava da 3 a 3,6 m/s)
  {
    const c = P.makeBall(0, 0, 0, R);
    P.strike(c, 1, 0, 3, 1, 0);
    let vmax = 0;
    for (let i = 0; i < 240; i++) {
      P.step(libero, [c], null, P.H, []);
      vmax = Math.max(vmax, c.vx);
    }
    assert.ok(vmax < 3.3, 'effetto alto: al massimo il 7% in più, ' + vmax.toFixed(2));
  }
  // effetto laterale: dopo un secondo c'è ancora quasi tutto, e sulla sponda presa dritta la bilia esce di lato
  // (a destra di chi tira con l'effetto a destra) di 15-35 gradi; senza effetto a 45 gradi esce tra 35 e 50
  const T = P.makeTable('carom');
  const sponda = (dx, dz, sx) => {
    const b = P.makeBall(0, 0, 0, T.R),
      ev = [];
    P.strike(b, dx, dz, 1.5, 0.8, sx);
    const s0 = b.side;
    let dopo = 0;
    for (let i = 0; i < 600 && !ev.length; i++) {
      P.step(T, [b], null, P.H, ev);
      if (i === 119) dopo = b.side;
    }
    for (let i = 0; i < 40; i++) P.step(T, [b], null, P.H, ev); // finisce di strisciare dopo il rimbalzo
    return { b, resta: s0 ? dopo / s0 : 0 };
  };
  const dritta = sponda(0, 1, 1);
  const storta = (Math.atan2(-dritta.b.vx, -dritta.b.vz) * 180) / Math.PI;
  assert.ok(storta > 15 && storta < 35, 'effetto laterale sulla sponda: ' + storta.toFixed(1));
  const lungo = sponda(Math.SQRT1_2, Math.SQRT1_2, 0).b;
  const uscita = (Math.atan2(-lungo.vz, lungo.vx) * 180) / Math.PI;
  assert.ok(uscita > 35 && uscita < 50, 'sponda a 45 gradi senza effetto: ' + uscita.toFixed(1));
  const lento = P.makeBall(0, 0, 0, T.R);
  P.strike(lento, 1, 0, 1, 0, 1);
  const s0 = lento.side;
  for (let i = 0; i < 120; i++) P.step(libero, [lento], null, P.H, []);
  assert.ok(lento.side / s0 > 0.7, "l'effetto laterale dura: dopo un secondo " + (lento.side / s0).toFixed(2));
}

// ---- mira dal vivo: il server gira agli altri solo la mira di chi tira, per il colpo in corso, nei limiti ----
{
  const t = makeMatch('room-a', 3, anna, 0, { variant: 'otto', seed: 5 });
  assert.equal(aimTurn(t), null, 'in attesa nessuno mira');
  joinMatch(t, bruno);
  startMatch(t, anna.player, 0);
  const turn = aimTurn(t),
    who = shooter(t),
    other = who === anna.player ? bruno.player : anna.player;
  assert.deepEqual(turn, { by: who, n: 0 });
  const ok = { n: 0, a: 1.2, p: 0.4, sx: 0.1, sy: -0.3, call: -1 };
  assert.deepEqual(cleanAim(ok, turn, who), { type: 'aim', by: who, ...ok });
  assert.equal(cleanAim(ok, turn, other), null, 'solo chi deve tirare');
  assert.equal(cleanAim(ok, turn, carla.player), null, 'chi guarda non mira');
  assert.equal(cleanAim({ ...ok, n: 1 }, turn, who), null, 'solo il colpo in corso');
  for (const bad of [{ p: 1.5 }, { p: -0.1 }, { sx: 2 }, { a: 'x' }, { a: 99 }, { call: 6 }, { call: 1.5 }])
    assert.equal(cleanAim({ ...ok, ...bad }, turn, who), null, JSON.stringify(bad));
  // la bianca in mano e il pallino delle boccette viaggiano con la mira, nei limiti del tavolo
  assert.deepEqual(cleanAim({ ...ok, cx: -0.5, cz: 0.2, qx: 0.3, qz: 0 }, turn, who), {
    type: 'aim',
    by: who,
    ...ok,
    cx: -0.5,
    cz: 0.2,
    qx: 0.3,
    qz: 0
  });
  assert.equal(cleanAim({ ...ok, cx: 9, cz: 0 }, turn, who), null);
  assert.equal(cleanAim({ ...ok, cx: 0.1 }, turn, who), null, 'tutte e due le coordinate');
  // dopo il colpo tocca al numero successivo
  playMatch(t, who, E.autoShot(t.match), 1);
  assert.equal(aimTurn(t).n, 1);
}

// ---- a squadre: 4 giocatori (2 contro 2) e 3 giocatori (2 contro 1); chi arriva dopo guarda ----
{
  const t = makeMatch('room-t', 9, anna, 0, { variant: 'italiana', players: 4, seed: 2 });
  assert.equal(t.capacity, 4);
  assert.equal(makeMatch('r', 1, anna, 0, { variant: 'otto', players: 9 }).capacity, 2);
  joinMatch(t, bruno);
  joinMatch(t, carla);
  joinMatch(t, dario);
  assert.throws(() => joinMatch(t, elena), /completo/);
  startMatch(t, anna.player, 0);
  // squadre: Anna e Carla contro Bruno e Dario
  assert.deepEqual(
    t.match.players.map(p => p.name),
    ['Anna e Carla', 'Bruno e Dario']
  );
  // Elena guarda: non può tirare
  assert.throws(() => playMatch(t, elena.player, { dx: 1, dz: 0, speed: 2 }, 1), /Stai guardando/);
  // i compagni si alternano ogni volta che la squadra riprende il tavolo (5 birilli: un colpo a testa)
  const order = [];
  for (let i = 0; i < 8; i++) {
    const who = shooter(t);
    order.push(who);
    const other = t.seats.find(s => s !== who);
    assert.throws(() => playMatch(t, other, E.autoShot(t.match), 2 + i), /Non tocca a te|Stai guardando/);
    playMatch(t, who, E.autoShot(t.match), 2 + i);
    if (t.phase !== 'playing') break;
  }
  const sideA = ['p-anna', 'p-carla'],
    sideB = ['p-bruno', 'p-dario'];
  // si alternano le squadre e, dentro ogni squadra, i compagni
  for (let i = 0; i + 2 < order.length; i++)
    assert.notEqual(order[i], order[i + 2], 'il compagno successivo');
  for (let i = 0; i + 1 < order.length; i++)
    assert.notEqual(sideA.includes(order[i]), sideA.includes(order[i + 1]), 'squadre alternate');
  assert.ok(order.every(id => sideA.includes(id) || sideB.includes(id)));
  // vince tutta la squadra
  const g = makeMatch('room-w', 2, anna, 0, { variant: 'italiana', players: 4, target: 25, seed: 4 });
  [bruno, carla, dario].forEach(u => joinMatch(g, u));
  startMatch(g, anna.player, 0);
  for (let i = 0; i < 400 && g.phase === 'playing'; i++) playMatch(g, shooter(g), E.autoShot(g.match), i);
  if (!g.abandoned) assert.equal(g.winners.length, 2, 'due vincitori');
  // 2 contro 1: chi è da solo tira ogni volta che tocca alla sua squadra
  const three = makeMatch('room-3', 3, anna, 0, { variant: 'otto', players: 3, seed: 6 });
  joinMatch(three, bruno);
  joinMatch(three, carla);
  assert.equal(three.phase, 'waiting');
  startMatch(three, anna.player, 0);
  assert.deepEqual(
    three.match.players.map(p => p.name),
    ['Anna e Carla', 'Bruno']
  );
  // chi l'ha creata può partire anche prima che i posti siano pieni (qui: 3 su 4 → 2 contro 1)
  const early = makeMatch('room-e', 4, anna, 0, { variant: 'snooker', players: 4 });
  joinMatch(early, bruno);
  joinMatch(early, carla);
  startMatch(early, anna.player, 0);
  assert.equal(early.seats.length, 3);
}

// creazione: specialità e opzioni controllate
assert.throws(() => makeMatch('r', 1, anna, now, { variant: 'bowling' }), /Specialità/);
const m = makeMatch('room-1', 3, anna, now, { variant: 'otto', seed: 12345 });
assert.equal(m.phase, 'waiting');
assert.equal(makeMatch('r', 1, anna, now, { variant: 'italiana', target: 999 }).opts.target, 60);
assert.equal(makeMatch('r', 1, anna, now, { variant: 'boccette', target: 50 }).opts.target, 50);
assert.equal(makeMatch('r', 1, anna, now, { variant: 'snooker', reds: 15 }).opts.reds, 15);
// il panno è della partita: quello di chi crea, uguale per tutti; un valore strano diventa verde
assert.equal(makeMatch('r', 1, anna, now, { variant: 'otto', cloth: 'viola' }).opts.cloth, 'viola');
assert.equal(makeMatch('r', 1, anna, now, { variant: 'otto', cloth: '<rosa>' }).opts.cloth, 'verde');
assert.equal(makeMatch('r', 1, anna, now, { variant: 'otto' }).opts.cloth, 'verde');

// ingresso: una volta sola, non oltre due; chi entra può uscire, chi crea no
assert.equal(joinMatch(m, anna), false);
assert.throws(() => startMatch(m, anna.player, now), /avversario/);
assert.equal(joinMatch(m, bruno), true);
assert.throws(() => joinMatch(m, carla), /completo/);
assert.equal(leaveMatch(m, bruno.player), true);
assert.throws(() => leaveMatch(m, anna.player), /chiude/);
joinMatch(m, bruno);
assert.throws(() => startMatch(m, bruno.player, now), /Solo chi/);
startMatch(m, anna.player, now);
assert.equal(m.phase, 'playing');
assert.deepEqual(m.seats, ['p-anna', 'p-bruno']);

// colpi: solo chi è di turno, solo numeri nei limiti
const turnId = () => m.seats[m.match.cur];
const other = () => m.seats[1 - m.match.cur];
assert.throws(() => playMatch(m, other(), { dx: 1, dz: 0, speed: 3 }, now), /Non tocca/);
assert.throws(() => cleanShot({ dx: 'a', dz: 0, speed: 3 }), /non valido/);
assert.throws(() => cleanShot({ dx: 1, dz: 0, speed: 50 }), /non valido/);
assert.throws(
  () => playMatch(m, turnId(), { dx: 1, dz: 0, speed: 3, px: 1.0, pz: 0 }, now),
  /non si può mettere/
);

// lo spacco; poi il telefono rifà il colpo da "prev" e ottiene esattamente lo stesso tavolo
playMatch(m, turnId(), { dx: 1, dz: 0.0021, speed: 6.4, sy: 0.1, sx: 0, px: -0.66, pz: 0.03 }, (now += 5000));
assert.equal(m.n, 1);
const replay = JSON.parse(JSON.stringify(m.prev));
E.playShot(replay, m.last.input);
assert.deepEqual(replay.balls, m.match.balls, 'stessa fisica sul telefono e sul server');
assert.deepEqual(replay.scores, m.match.scores);

// tempo scaduto: tira il pilota automatico; se nessuno gioca più la partita si chiude
now = m.turnAt + 1;
assert.equal(advanceMatch(m, now), true);
assert.equal(m.last.auto, true);
for (let i = 0; i < 20 && m.phase === 'playing'; i++) advanceMatch(m, (now = m.turnAt + 1));
assert.equal(m.phase, 'finished');

// ---- regolamenti ----
const two = [{ name: 'A' }, { name: 'B' }];
const at = (g, id, x, z) => Object.assign(g.balls[id], { x, z, on: true, potted: false });
const park = (g, ids) =>
  ids.forEach((id, i) => at(g, id, -0.2 + (i % 6) * 0.08, -0.5 + Math.floor(i / 6) * 0.1));

// palla 8: spacco debole (meno di 4 bilie alla sponda, niente in buca) = si rifà il triangolo e spacca l'altro
{
  const g = E.newGame('otto', two, { seed: 3 });
  const { out } = E.playShot(g, { dx: 1, dz: 0, speed: 0.9, sy: 0, sx: 0 });
  assert.match(out.msg, /Spacco non valido/);
  assert.equal(g.cur, 1);
  assert.equal(g.breakShot, true);
  assert.equal(g.inHand, 'kitchen');
}
// palla 8: la nera va nella buca chiamata, altrimenti si perde
for (const [call, winner] of [
  [2, 0],
  [5, 1]
]) {
  const g = E.newGame('otto', two, { seed: 3 });
  Object.assign(g, { breakShot: false, open: false, inHand: null });
  g.players[0].group = E.SOLID;
  g.players[1].group = E.STRIPE;
  for (const b of g.balls) if (b.id && b.id !== 8 && b.id <= 7) b.on = false;
  park(g, [9, 10, 11, 12, 13, 14, 15]);
  at(g, 8, 1.1, -0.48);
  at(g, 0, 0.8, -0.24);
  const d = Math.hypot(1.1 - 0.8, -0.48 + 0.24),
    dx = (1.1 - 0.8) / d,
    dz = (-0.48 + 0.24) / d;
  const { out } = E.playShot(g, { dx, dz, speed: 2.2, sy: -0.9, sx: 0, call }); // colpo basso: la bianca torna indietro
  assert.equal(out.win, winner, 'buca chiamata ' + call);
}
// 5 birilli: bilia avversaria sul pallino = 3 punti ("casin")
{
  const g = E.newGame('italiana', two, {});
  Object.assign(g, { inHand: null });
  at(g, 0, -1.0, 0.4);
  at(g, 1, -0.6, 0.4);
  at(g, 2, -0.2, 0.4);
  E.playShot(g, { dx: 1, dz: 0, speed: 2.2, sy: -0.8, sx: 0 });
  assert.equal(g.scores[0], 3);
  assert.equal(g.cur, 1);
}
// 5 birilli: la mia bilia prende l'avversaria e poi il pallino (carambola, 4 punti), e il pallino abbatte due birilli
// bianchi: contano anche quelli (scelta del proprietario, 12 dicembre 2026; prima solo i 4 della carambola)
{
  const g = E.newGame('italiana', two, {});
  Object.assign(g, { inHand: null });
  at(g, 0, 0.9, 0.45);
  at(g, 1, 0.75, 0.304);
  at(g, 2, 0.45, 0.22);
  const { events, out } = E.playShot(g, { dx: -0.7461, dz: -0.6658, speed: 2, sy: 0.6, sx: 0 });
  assert.deepEqual(
    events.filter(e => e.t !== 'rail').map(e => [e.t, e.a, e.t === 'pin' ? e.p : e.b]),
    [
      ['ball', 0, 1],
      ['ball', 0, 2],
      ['pin', 2, 2],
      ['pin', 2, 3]
    ],
    "la mia sull'avversaria, poi sul pallino, e il pallino su due birilli"
  );
  assert.ok(!out.foul);
  assert.equal(g.scores[0], 8, 'carambola 4 + due birilli bianchi 4');
  assert.equal(g.cur, 1);
}
// 5 birilli: mancare la bilia avversaria = 2 punti all'avversario e bilia in mano
{
  const g = E.newGame('italiana', two, {});
  Object.assign(g, { inHand: null });
  at(g, 0, -1.0, 0.4);
  at(g, 1, -0.6, -0.4);
  at(g, 2, 1.0, 0.4);
  const { out } = E.playShot(g, { dx: 0, dz: -1, speed: 0.6, sy: 0, sx: 0 });
  assert.ok(out.foul);
  assert.equal(g.scores[1], 2);
  assert.ok(g.inHand === 'head' || g.inHand === 'foot');
}
// boccette, art. 9.3 p): pallino nella metà bassa → l'accosto diretto è irregolare, quello di sponda (in fondo) è valido
for (const [shot, ok] of [
  [{ dx: 1, dz: 0, speed: 0.45, sy: 0, sx: 0 }, false],
  [{ dx: 1, dz: 0, speed: 3.6, sy: 0, sx: 0 }, true]
]) {
  const g = E.newGame('boccette', two, {});
  Object.assign(g, { acchito: false, left: [3, 4] });
  at(g, 0, -0.35, 0); // pallino sotto la linea di mezzeria
  at(g, 5, 0.6, 0.45); // una bilia bianca oltre la metà
  g.cur = 0;
  g.nextBall = 2;
  g.inHand = 'throw';
  const { out } = E.playShot(g, { ...shot, px: -1.2, pz: 0.3 });
  assert.equal(!!out.foul, !ok, ok ? 'accosto di sponda valido' : 'accosto diretto irregolare');
  if (!ok) assert.equal(g.balls[2].on, false, 'boccetta annullata');
}
// boccette: acchito che manca il pallino = boccetta annullata, pallino in penitenza, tocca all'avversario
{
  const g = E.newGame('boccette', two, {});
  const { out } = E.playShot(g, { dx: 0, dz: 1, speed: 1, sy: 0, sx: 0 });
  assert.match(out.msg, /pallino non colpito/i);
  assert.equal(g.balls[1].on, false);
  assert.equal(g.cur, 1);
  assert.equal(g.left[0], 3);
}
// boccette, art. 9.2 c) tiro fisso: la bilia colpita ne colpisce un'altra che va dritta sui birilli = il tiro vale
// (niente rimesso com'era, la boccetta resta) ma i punti vanno all'avversario
{
  const g = E.newGame('boccette', two, {});
  Object.assign(g, { acchito: false, left: [3, 4] });
  at(g, 0, 1.0, -0.5);
  at(g, 5, 0.06, 0.55); // bianca oltre la metà, presa di taglio dalla bilia lanciata
  at(g, 6, 0.089, 0.247); // un'altra bianca, tra la prima e i birilli
  g.cur = 0;
  g.nextBall = 2;
  g.inHand = 'throw';
  const { events, out } = E.playShot(g, { dx: 0.998, dz: -0.0635, speed: 4.2, sy: 0, sx: 0, px: -0.75, pz: 0.66 });
  const urti = events.filter(e => e.t !== 'rail').slice(0, 3);
  assert.deepEqual(
    urti.map(e => [e.t, e.a, e.t === 'pin' ? e.p : e.b]),
    [
      ['ball', 2, 5],
      ['ball', 5, 6],
      ['pin', 6, 1]
    ],
    'lanciata sulla prima, la prima sulla seconda, la seconda dritta su un birillo'
  );
  assert.match(out.msg, /Tiro fisso: 2 punti a B/);
  assert.ok(!out.foul, 'non è un fallo: il tiro vale');
  assert.deepEqual(g.scores, [0, 2], "i punti vanno all'avversario");
  assert.equal(g.balls[2].on, true, 'la boccetta resta sul tavolo');
}
// boccette: punti d'accosto 2/3/5/8
{
  const g = E.newGame('boccette', two, {});
  Object.assign(g, { acchito: false, left: [1, 0] });
  at(g, 0, 0.7, 0);
  at(g, 1, 0.72, 0.05);
  at(g, 2, 0.75, -0.06);
  at(g, 3, 0.6, 0.1);
  at(g, 5, 1.2, 0.5);
  at(g, 6, 0.2, 0.5);
  at(g, 7, 1.3, -0.5);
  at(g, 8, 1.0, -0.6);
  g.cur = 0;
  g.nextBall = 4;
  g.inHand = 'throw';
  const { out } = E.playShot(g, { dx: 0, dz: 1, speed: 0.3, sy: 0, sx: 0, px: -1.2, pz: -0.6 });
  assert.equal(out.round, true);
  assert.equal(g.scores[0], 5, 'tre bilie rosse più vicine della migliore bianca = 5 punti');
  assert.equal(g.cur, 0, "chi fa l'accosto rimette il pallino");
}

// palla 9 (WPA): rombo con la 1 in punta e la 9 al centro; prima la più bassa; la 9 regolare vince; tre falli perdono
{
  const g = E.newGame('nove', two, { seed: 4 });
  const xs = g.balls.filter(b => b.id).map(b => b.x);
  assert.equal(g.balls[1].x, Math.min(...xs), 'la 1 in punta');
  assert.ok(Math.abs(g.balls[9].z) < 1e-9 && g.balls[9].x > g.balls[1].x, 'la 9 al centro');
  assert.deepEqual(E.legalFirst(g), [1]);
  // tiro sulla 9 quando la più bassa è un'altra: fallo, la 9 torna sul punto
  Object.assign(g, { breakShot: false, inHand: null });
  park(g, [2, 3, 4, 5, 6, 7, 8]);
  at(g, 1, -0.3, 0.5);
  at(g, 9, 1.1, -0.48);
  at(g, 0, 0.8, -0.24);
  const d = Math.hypot(0.3, 0.24);
  let r = E.playShot(g, { dx: 0.3 / d, dz: -0.24 / d, speed: 2.2, sy: -0.9, sx: 0 });
  assert.match(r.out.foul, /colpire per prima la 1/);
  assert.equal(g.balls[9].on, true, 'la 9 torna sul punto');
  assert.equal(g.inHand, 'any');
  // tre falli di fila: partita persa (il giocatore B manca due volte, poi ancora)
  const h = E.newGame('nove', two, { seed: 4 });
  Object.assign(h, { breakShot: false, inHand: null, cur: 1, fouls: [0, 2] });
  at(h, 0, -1.0, 0.5);
  r = E.playShot(h, { dx: 0, dz: -1, speed: 0.3, sy: 0, sx: 0 });
  assert.equal(r.out.win, 0, 'tre falli di fila');
  // la 9 imbucata regolarmente (prima la più bassa, qui sola rimasta) vince
  const w = E.newGame('nove', two, { seed: 4 });
  Object.assign(w, { breakShot: false, inHand: null });
  for (const b of w.balls) if (b.id && b.id !== 9) b.on = false;
  at(w, 9, 1.1, -0.48);
  at(w, 0, 0.8, -0.24);
  r = E.playShot(w, { dx: 0.3 / d, dz: -0.24 / d, speed: 2.2, sy: -0.9, sx: 0 });
  assert.equal(r.out.win, 0);
}
// carambola (UMB): in apertura prima il rosso; un punto quando si toccano le altre due, con le sponde richieste
{
  const g = E.newGame('carambola', two, { cush: 0, target: 10 });
  assert.deepEqual(E.legalFirst(g), [2]);
  Object.assign(g, { breakShot: false });
  // rosso preso finissimo, così la bianca devia poco e va sulla gialla (con l'urto al contatto esatto, 10 dicembre:
  // prima il rosso a 5,9 cm faceva deviare di più del vero e la prova contava su quell'errore)
  at(g, 0, -0.8, 0);
  at(g, 2, -0.5, 0.0605);
  at(g, 1, -0.2, 0);
  let r = E.playShot(g, { dx: 1, dz: 0, speed: 2, sy: 0, sx: 0 });
  assert.equal(g.scores[0], 1, 'carambola libera: punto');
  assert.equal(r.out.keep, true, 'chi fa punto continua');
  // la stessa carambola, ma nella partita a tre sponde: niente punto, tocca all'altro
  const h = E.newGame('carambola', two, { cush: 3, target: 10 });
  Object.assign(h, { breakShot: false });
  at(h, 0, -0.8, 0);
  at(h, 2, -0.5, 0.0605);
  at(h, 1, -0.2, 0);
  r = E.playShot(h, { dx: 1, dz: 0, speed: 2, sy: 0, sx: 0 });
  assert.equal(h.scores[0], 0, 'tre sponde: senza sponde niente punto');
  assert.equal(h.cur, 1);
}
// snooker: dopo un fallo, se chi entra non vede le rosse (coperte da un colore) ha la free ball
{
  const g = E.newGame('snooker', two, { reds: 6 });
  for (let id = 2; id <= 15; id++) g.balls[id].on = false;
  at(g, 1, 1.2, 0);
  at(g, 0, 0.5, 0);
  at(g, 21, 0.85, 0); // la nera copre l'unica rossa
  for (const id of [16, 17, 18, 19, 20]) at(g, id, -1.5 + (id - 16) * 0.2, 0.7);
  Object.assign(g, { on: 'red', inHand: null, cur: 1 });
  assert.equal(E.snookered(g), true, 'snookerato');
  // l'avversario fa fallo (manca tutto lontano): tocca al giocatore 0, snookerato → free ball
  at(g, 0, 0.5, 0);
  g.cur = 1;
  E.playShot(g, { dx: 0, dz: 1, speed: 0.15, sy: 0, sx: 0 });
  assert.equal(g.cur, 0);
  assert.equal(g.freeBall, true, 'free ball assegnata');
  assert.ok(E.legalFirst(g).includes(21), 'con la free ball si può colpire anche un colore');
}
// snooker: con la sola nera sul tavolo il primo fallo chiude il frame, anche se la nera non va in buca
for (const [scores, over] of [
  [[30, 20], true], // 30 a 27: vince chi era avanti
  [[27, 20], false] // 27 pari: nera sul punto, bianca nella D, tira l'altro
]) {
  const g = E.newGame('snooker', two, { reds: 6 });
  for (const b of g.balls) if (b.id && b.id !== 21) b.on = false;
  at(g, 0, 0, 0.3);
  Object.assign(g, { on: 'clear', inHand: null, cur: 0, scores });
  const { out } = E.playShot(g, { dx: -1, dz: 0, speed: 1, sy: 0, sx: 0 }); // manca la nera
  assert.match(out.foul, /Nessuna bilia toccata/);
  assert.deepEqual(g.scores, [scores[0], 27], '7 punti di penale');
  assert.equal(g.over, over, 'ultima nera: il fallo chiude il frame, se non è pari');
  if (over) assert.equal(g.winner, 0);
  else {
    assert.equal(g.cur, 1);
    assert.equal(g.inHand, 'D');
    assert.deepEqual([g.balls[21].x, g.balls[21].z], [E.snkSpot(E.tableOf(g), 21).x, 0], 'nera sul suo punto');
    assert.equal(g.freeBall, false);
  }
}
// birilli: una bilia ferma sopra la sede di un birillo lo tiene fuori dal gioco finché non si sposta (prima il
// birillo tornava in piedi dentro la bilia e al tiro dopo cadeva da solo)
{
  // la mia bilia è sopra la sede di un birillo laterale e parte verso l'avversaria: niente fallo, nessun birillo cade
  const g = E.newGame('italiana', two, {});
  Object.assign(g, { inHand: null });
  at(g, 0, 0.066, 0.02);
  at(g, 1, 0.8, 0.02);
  at(g, 2, 0.9, -0.4);
  const { events, out } = E.playShot(g, { dx: 1, dz: 0, speed: 0.5, sy: 0.8, sx: 0 }); // piano, già rotolando
  assert.ok(!events.some(e => e.t === 'pin'), 'nessun birillo cade da solo');
  assert.ok(!out.foul, 'colpo regolare');
  assert.deepEqual(g.scores, [0, 0]);
  assert.ok(
    g.pins.every(p => p.up && !p.out),
    'sede libera: il birillo torna in piedi'
  );
  // l'avversaria è ferma sopra la sede del rosso: chi tira la manca, 2 punti di fallo e basta; il rosso resta fuori
  const h = E.newGame('italiana', two, {});
  Object.assign(h, { inHand: null });
  at(h, 0, -1.0, 0.4);
  at(h, 1, 0.02, 0);
  at(h, 2, 0.9, -0.4);
  const r = E.playShot(h, { dx: 0, dz: 1, speed: 0.6, sy: 0, sx: 0 });
  assert.ok(!r.events.some(e => e.t === 'pin'), 'il birillo sotto la bilia non cade');
  assert.deepEqual(h.scores, [0, 2]);
  assert.equal(h.pins[0].out, true, 'il rosso resta fuori');
  assert.equal(h.pins[0].up, false);
  assert.equal(h.pins.filter(p => p.up).length, 4);
  assert.match(r.out.msg, /birillo resta fuori/);
}

// tutte le specialità giocate fino in fondo dal computer, e online con il pilota automatico
for (const variant of Object.keys(E.VARIANTS)) {
  const g = E.newGame(variant, [{ name: 'A' }, { name: 'B' }], {
    target: variant === 'italiana' ? 25 : variant === 'carambola' ? 10 : 50,
    cush: 0,
    reds: 6,
    seed: 5
  });
  for (let i = 0; i < 400 && !g.over; i++) E.playShot(g, await plan(g, 'difficile'));
  assert.equal(g.over, true, variant + ' finisce');
  assert.ok(g.winner === 0 || g.winner === 1, variant + ' ha un vincitore');
  const o = makeMatch('r-' + variant, 1, anna, 0, { variant, seed: 9 });
  joinMatch(o, bruno);
  startMatch(o, anna.player, 0);
  playMatch(o, o.seats[o.match.cur], E.autoShot(o.match), 1);
  assert.equal(o.n, 1, variant + ' online');
}

// ---- squadre scelte fino a 8: cambio squadra, massimo 4 per squadra, turni obbligati tra compagni ----
{
  const ps = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(k => ({ player: 'p-' + k, name: k.toUpperCase() }));
  const room = '00000000-0000-4000-8000-0000000000b8';
  const o = makeMatch(room, 9, ps[0], 0, { variant: 'otto', players: 8 });
  assert.equal(o.capacity, 8);
  for (const p of ps.slice(1, 7)) joinMatch(o, p);
  // squadre bilanciate all'ingresso, poi ognuno può cambiare
  assert.deepEqual(
    o.players.map(p => p.team),
    [0, 1, 0, 1, 0, 1, 0]
  );
  teamMatch(o, 'p-c', 1);
  assert.deepEqual(
    o.players.filter(p => p.team === 1).map(p => p.id),
    ['p-b', 'p-c', 'p-d', 'p-f']
  );
  assert.throws(() => teamMatch(o, 'p-a', 1), /al completo/, 'al massimo 4 per squadra');
  assert.throws(() => teamMatch(o, 'p-a', 2), /non valida/);
  startMatch(o, 'p-a', 0);
  assert.deepEqual(o.teams, [
    ['p-a', 'p-e', 'p-g'],
    ['p-b', 'p-c', 'p-d', 'p-f']
  ]);
  assert.throws(() => teamMatch(o, 'p-e', 1), /cominciata/);
  // palla 8 (doppio "scotch" WPA): i compagni si alternano a OGNI colpo, anche se la squadra resta al tavolo
  const seen = [[], []];
  for (let k = 0; k < 14 && o.phase === 'playing'; k++) {
    const side = o.match.cur,
      who = shooter(o);
    seen[side].push(who);
    // chi non è di turno non può tirare, nemmeno un compagno
    for (const id of o.teams[side])
      if (id !== who) assert.throws(() => playMatch(o, id, E.autoShot(o.match), 1), /Non tocca a te/);
    playMatch(o, who, E.autoShot(o.match), 1);
  }
  for (const [side, list] of seen.entries())
    list.forEach((id, i) =>
      assert.equal(id, o.teams[side][i % o.teams[side].length], 'ordine fisso dei compagni')
    );
  // con una squadra vuota non si parte
  const lonely = makeMatch(room, 10, ps[0], 0, { variant: 'snooker', players: 3 });
  joinMatch(lonely, ps[1]);
  teamMatch(lonely, 'p-b', 0);
  assert.throws(() => startMatch(lonely, 'p-a', 0), /tutte e due le squadre/);
  // snooker (doppio WPBSA): i compagni si alternano a ogni turno al tavolo, non a ogni colpo
  teamMatch(lonely, 'p-b', 1);
  joinMatch(lonely, ps[2]);
  startMatch(lonely, 'p-a', 0);
  assert.deepEqual(lonely.teams, [['p-a', 'p-c'], ['p-b']]);
  const before = lonely.ptr.slice(),
    side = lonely.match.cur;
  playMatch(lonely, shooter(lonely), E.autoShot(lonely.match), 1);
  if (lonely.match.cur === side)
    assert.deepEqual(lonely.ptr, before, 'stesso giocatore finché la squadra resta al tavolo');
  else assert.equal(lonely.ptr[side], before[side] + 1);
}
// ---- resa, la bandierina (scelte del proprietario, 8 dicembre 2026) ----
{
  // uno contro uno, si arrende chi ha il turno: finisce subito, vince l'altro
  const a = makeMatch('room-r1', 11, anna, 0, { variant: 'otto', seed: 3 });
  joinMatch(a, bruno);
  startMatch(a, anna.player, 0);
  const who = shooter(a),
    other = a.seats.find(s => s !== who);
  surrenderMatch(a, who, 5);
  assert.equal(a.phase, 'finished');
  assert.equal(a.resa, true);
  assert.deepEqual(
    a.winners.map(p => p.id),
    [other]
  );
  assert.match(a.match.msg, /^🏳️ .+ si arrende$/);
  assert.throws(() => surrenderMatch(a, other, 6), /non è in corso/);
  // si arrende chi aspetta: l'altro finisce il suo colpo, poi la partita è sua
  const b = makeMatch('room-r2', 12, anna, 0, { variant: 'otto', seed: 3 });
  joinMatch(b, bruno);
  startMatch(b, anna.player, 0);
  const shooting = shooter(b),
    waiting = b.seats.find(s => s !== shooting);
  surrenderMatch(b, waiting, 5);
  assert.equal(b.phase, 'playing', 'il turno degli altri finisce prima');
  assert.equal(b.resaDopo, E.sideOf(b, waiting));
  advanceMatch(b, 6, id => (b.resi.includes(id) ? Infinity : 0));
  assert.equal(b.phase, 'playing', 'chi si è arreso non perde a tavolino prima del colpo');
  playMatch(b, shooting, { dx: 1, dz: 0.05, speed: 1.5 }, 7);
  assert.equal(b.phase, 'finished');
  if (!b.match.over || b.resa)
    assert.deepEqual(
      b.winners.map(p => p.id),
      [shooting]
    );
  assert.throws(() => surrenderMatch(b, elena.player, 8), /non è in corso|Non sei/);
  // a squadre: si perde solo quando si arrendono tutti i compagni
  const t = makeMatch('room-r3', 13, anna, 0, { variant: 'italiana', players: 4, seed: 2 });
  for (const p of [bruno, carla, dario]) joinMatch(t, p);
  startMatch(t, anna.player, 0);
  surrenderMatch(t, anna.player, 5);
  assert.equal(t.phase, 'playing', 'Carla non si è ancora arresa');
  assert.throws(() => surrenderMatch(t, elena.player, 5), /Non sei/);
  surrenderMatch(t, carla.player, 6);
  if (t.phase === 'playing') playMatch(t, shooter(t), E.autoShot(t.match), 7);
  assert.equal(t.phase, 'finished');
  assert.deepEqual(t.winners.map(p => p.name).sort(), ['Bruno', 'Dario']);
}

// ---- pausa concordata (scelte del proprietario, 10 dicembre 2026) ----
{
  const here = () => 0;
  const pair = (room, n) => {
    const m = makeMatch(room, n, anna, 0, { variant: 'otto', seed: 3 });
    joinMatch(m, bruno);
    startMatch(m, anna.player, 0); // il colpo scade a 60 s
    const who = shooter(m);
    return { m, who, other: m.seats.find(s => s !== who) };
  };
  // la chiede solo chi ha il turno, e ci vuole qualcuno a cui chiederla
  let { m, who, other } = pair('room-p1', 31);
  assert.throws(() => pausaMatch(m, other, 'chiedi', 1000, here), /chi ha il turno/);
  assert.throws(() => pausaMatch(m, who, 'chiedi', 1000, id => (id === other ? AWAY : 0)), /nessuno/);
  assert.throws(() => pausaMatch(m, elena.player, 'chiedi', 1000, here), /Stai guardando/);
  // richiesta: tempo fermo, niente colpi né mira; poi «No» e si gioca col tempo che restava
  pausaMatch(m, who, 'chiedi', 10000, here);
  assert.equal(m.pausa.stato, 'chiesta');
  assert.equal(m.turnAt, null, 'tempo del colpo fermo');
  assert.equal(aimTurn(m), null, 'niente mira dal vivo');
  assert.throws(() => playMatch(m, who, { dx: 1, dz: 0, speed: 1 }, 11000), /risposta alla pausa/);
  assert.throws(() => pausaMatch(m, who, 'si', 11000, here), /chiesta tu/);
  pausaMatch(m, other, 'no', 15000, here);
  assert.equal(m.pausa, null);
  assert.equal(m.turnAt, 15000 + 50000, 'riparte coi 50 secondi che restavano');
  assert.match(m.pausaAvviso.msg, /ha detto no/);
  assert.equal(m.pauseUsate, undefined, 'la richiesta rifiutata non conta');
  assert.throws(() => pausaMatch(m, who, 'chiedi', 16000, here), /per turno/);

  // nessuna risposta in 20 secondi: la richiesta cade
  ({ m, who, other } = pair('room-p2', 32));
  pausaMatch(m, who, 'chiedi', 10000, here);
  assert.equal(advanceMatch(m, 25000, here), false);
  assert.equal(m.pausa.stato, 'chiesta');
  advanceMatch(m, 31000, here);
  assert.equal(m.pausa, null);
  assert.equal(m.turnAt, 10000 + PAUSA_RISPOSTA + 50000);
  assert.match(m.pausaAvviso.msg, /Nessuna risposta/);

  // accettata: niente pilota automatico e niente tavolino finché dura, poi riprendono tutti i presenti
  ({ m, who, other } = pair('room-p3', 33));
  pausaMatch(m, who, 'chiedi', 10000, here);
  pausaMatch(m, other, 'si', 12000, here);
  assert.equal(m.pausa.stato, 'attiva');
  assert.equal(m.pauseUsate[who], 1);
  assert.match(m.pausaAvviso.msg, /in pausa/);
  const n0 = m.n;
  // chi deve tirare è via da un minuto: senza pausa tirerebbe il pilota automatico
  advanceMatch(m, 600000, id => (id === who ? 60000 : 0));
  assert.equal(m.n, n0, 'niente pilota automatico in pausa');
  assert.equal(m.phase, 'playing', 'niente tavolino in pausa');
  pausaMatch(m, who, 'riprendi', 610000, here);
  assert.equal(m.pausa.stato, 'attiva', 'manca il «Riprendi» di Bruno');
  assert.throws(() => playMatch(m, who, { dx: 1, dz: 0, speed: 1 }, 611000), /in pausa/);
  pausaMatch(m, other, 'riprendi', 620000, here);
  assert.equal(m.pausa, null);
  assert.equal(m.turnAt, 620000 + 50000, 'il colpo riparte col tempo che restava');
  assert.equal(m.ripresaAt, 620000, 'le assenze si contano dalla ripresa');
  assert.deepEqual(aimTurn(m), { by: who, n: m.n });

  // chi è via non conta per riprendere
  ({ m, who, other } = pair('room-p4', 34));
  pausaMatch(m, who, 'chiedi', 10000, here);
  pausaMatch(m, other, 'si', 11000, here);
  pausaMatch(m, who, 'riprendi', 50000, id => (id === other ? AWAY : 0));
  assert.equal(m.pausa, null);

  // tutta una squadra via da 2 minuti: la pausa finisce (e poi le regole di sempre, dalla ripresa)
  ({ m, who, other } = pair('room-p5', 35));
  pausaMatch(m, who, 'chiedi', 10000, here);
  pausaMatch(m, other, 'si', 11000, here);
  advanceMatch(m, 100000, id => (id === other ? PAUSA_VIA - 1 : 0));
  assert.equal(m.pausa.stato, 'attiva');
  assert.equal(advanceMatch(m, 200000, id => (id === other ? PAUSA_VIA : 0)), true);
  assert.equal(m.pausa, null);
  assert.equal(m.phase, 'playing', 'non perde a tavolino nello stesso momento');
  assert.match(m.pausaAvviso.msg, /non c'è da 2 minuti/);

  // resa durante la pausa: funziona
  ({ m, who, other } = pair('room-p6', 36));
  pausaMatch(m, who, 'chiedi', 10000, here);
  pausaMatch(m, other, 'si', 11000, here);
  surrenderMatch(m, other, 12000);
  assert.equal(m.phase, 'playing', 'Bruno si arrende ma tocca ad Anna: finito il suo colpo');
  surrenderMatch(m, who, 13000);
  assert.equal(m.phase, 'finished');
  assert.equal(m.pausa, null);

  // 2 pause a testa per partita
  ({ m } = pair('room-p7', 37));
  let t = 1000,
    stopped = null;
  for (let k = 0; k < 40 && m.phase === 'playing' && !stopped; k++) {
    const s = shooter(m);
    if ((m.pauseUsate?.[s] || 0) >= PAUSE_MAX) {
      stopped = s;
      assert.throws(() => pausaMatch(m, s, 'chiedi', t, here), /già usato/);
      break;
    }
    pausaMatch(m, s, 'chiedi', (t += 100), here);
    for (const id of m.seats) if (id !== s) pausaMatch(m, id, 'si', (t += 100), here);
    for (const id of m.seats) if (m.pausa) pausaMatch(m, id, 'riprendi', (t += 100), here);
    playMatch(m, s, E.autoShot(m.match), (t += 100));
  }
  assert.ok(stopped, 'qualcuno ha finito le sue pause');

  // a squadre: devono accettare tutti i presenti, compagni compresi; chi è via o si è arreso non conta
  const q = makeMatch('room-p8', 38, anna, 0, { variant: 'italiana', players: 4, seed: 2 });
  for (const p of [bruno, carla, dario]) joinMatch(q, p);
  startMatch(q, anna.player, 0);
  const s = shooter(q),
    rest = q.seats.filter(id => id !== s);
  pausaMatch(q, s, 'chiedi', 1000, here);
  pausaMatch(q, rest[0], 'si', 2000, here);
  pausaMatch(q, rest[1], 'si', 3000, here);
  assert.equal(q.pausa.stato, 'chiesta', 'manca il terzo');
  advanceMatch(q, 4000, id => (id === rest[2] ? AWAY : 0));
  assert.equal(q.pausa.stato, 'attiva', 'chi è via non conta');
}

console.log('biliardo: ok');
