// Le mosse del ping pong fatte in Blender (public/lobby3d/models/pingpong-mosse.json, public/lobby3d/pingpong-mosse.js,
// docs/ping-pong.md): ci sono tutte, il tempo dal clic al contatto è fisso, lo sbaglio di tempo gira il colpo, e con
// l'aiuto (corpo e polso) le mosse mandano la pallina sul tavolo dell'altro, anche la battuta e la difesa alta.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../public/pingpong-fisica.js';
import { creaColpo } from '../anteprima/_prova-pingpong-colpo.js';
import { creaMosse } from '../public/lobby3d/pingpong-mosse.js';

const M = JSON.parse(
  readFileSync(new URL('../public/lobby3d/models/pingpong-mosse.json', import.meta.url), 'utf8')
);
const K = creaColpo(F),
  MO = creaMosse(F, M);
const { PARAMETRI: P, lancio, avanza, nuovaPallina, TAVOLO } = F;
const YB = Math.PI / 2;

// una pallina dal computer; il giocatore si mette dove la paletta della mossa la incontra (a «quota» m, scendendo) e
// clicca «anticipo» secondi prima del momento giusto; dice dove cade la risposta
function scambio({ a, v0, top, nome, anticipo = 0, quota = 1.0, mira = null, alta = 0 }) {
  const b = lancio({ da: [-1.75, TAVOLO.H + 0.25, -a[1] * 0.5], a, v0, top }, P);
  const tr = K.traccia(b, P, { adesso: 0 });
  const alto = tr.punti.find(q => q.v[1] < 0 && q.p[1] < quota) || tr.punti.at(-1);
  const cc = MO.contattoDi(nome, [0, 0, 0], YB);
  const base = [Math.max(TAVOLO.L2 + 0.2, alto.p[0] - cc[0]), 0, alto.p[2] - cc[2]];
  const q0 = MO.puntoColpo(tr, nome, base, YB, 0);
  if (!q0) return { esito: 'fuori portata' };
  let t = 0,
    rimb = false;
  while (t < q0.t - MO.C.T_AVANTI - anticipo - 1e-9) {
    if (avanza(b, 0.004, P).some(e => e.tipo === 'tavolo')) rimb = true;
    t += 0.004;
  }
  const q = MO.puntoColpo(K.traccia(b, P, { giaRimbalzata: rimb, adesso: t }), nome, base, YB, t) || q0;
  const pi = MO.piano({ nome, base, yb: YB, adesso: t, q, verso: 1, P, mira, alta });
  return { pi, ...vola(b, pi, t, false) };
}
// la pallina con la racchetta della mossa: dove rimbalza (uno o due rimbalzi)
function vola(b, pi, t, battuta) {
  let colpita = false;
  const rimbalzi = [];
  for (let k = 0; k < 700; k++) {
    const r0 = MO.posa(pi, t),
      r1 = MO.posa(pi, t + 0.004),
      rm = MO.posa(pi, t + 0.002);
    const rk = { p: r1.p, n: r1.n, u: r1.u, v: rm.v, chi: 'io', prima: { p: r0.p, n: r0.n, u: r0.u } };
    const ev = avanza(b, 0.004, P, colpita || !r1.viva ? [] : [rk]);
    t += 0.004;
    if (ev.some(e => e.tipo === 'racchetta')) colpita = true;
    for (const e of ev) if (e.tipo === 'tavolo' && colpita) rimbalzi.push(e);
    if (rimbalzi.length >= (battuta ? 2 : 1) || b.p[1] < 0.2) break;
  }
  const ultimo = rimbalzi.at(-1);
  const buona = battuta
    ? rimbalzi.length === 2 && rimbalzi[0].x > 0 && rimbalzi[1].x < 0
    : !!ultimo && ultimo.x < -0.1 && Math.abs(ultimo.z) < TAVOLO.W2;
  return { colpita, rimbalzi, buona, x: ultimo?.x };
}

// 1. ci sono tutte le mosse, con carica e contatto
{
  for (const nome of [
    'pronto',
    'dritto top',
    'rovescio top',
    'schiacciata',
    'battuta a pendolo',
    'spinta di dritto',
    'spinta di rovescio',
    'bloccata di dritto',
    'bloccata di rovescio',
    'difesa alta',
    'passo a destra',
    'passo a sinistra'
  ])
    assert.ok(M.mosse[nome], 'mossa ' + nome);
  assert.ok(M.mosse['dritto top'].contatto > M.mosse['dritto top'].carica, 'carica prima del contatto');
}
// 2. tempo fisso: col clic giusto il contatto è 0,12 s dopo; 0,3 s prima va bene lo stesso; 0,45 s prima lo sbaglio
// resta e gira il colpo (presto incrociato: di dritto verso +z, cioè il corpo gira in più verso sinistra)
{
  const tiro = { a: [0.8, 0], v0: 7, top: 15, nome: 'dritto top' };
  const giusto = scambio(tiro);
  assert.ok(Math.abs(giusto.pi.tc - giusto.pi.adesso - 0.12) < 0.005, 'tempo dal clic al contatto');
  assert.ok(scambio({ ...tiro, anticipo: 0.3 }).pi.sbaglio === 0, 'clic 0,3 s prima: va bene');
  const presto = scambio({ ...tiro, anticipo: 0.45 });
  assert.ok(Math.abs(presto.pi.sbaglio - 0.1) < 0.005, 'clic 0,45 s prima: sbaglio 0,1 s');
  assert.ok(
    presto.pi.giro - presto.pi.aiutato.giro * (Math.PI / 180) > 0.5,
    "presto: il corpo gira verso l'incrociato"
  );
}
// 3. le mosse rimettono la pallina sul tavolo dell'altro
{
  const tiri = [
    [[0.8, 0], 7, 15],
    [[0.6, -0.3], 6, -25],
    [[1.1, -0.2], 11, 40],
    [[1.0, 0.4], 9, 30]
  ];
  for (const nome of ['dritto top', 'spinta di rovescio']) {
    const buone = tiri.filter(([a, v0, top]) => scambio({ a, v0, top, nome }).buona).length;
    assert.ok(buone >= 3, `${nome}: buone ${buone} su ${tiri.length}`);
  }
}
// 4. difesa alta (allenamento): colpita più indietro, la pallina cade in mezzo all'altra metà
{
  let buone = 0;
  for (const [a, v0, top] of [
    [[0.8, 0], 7, 15],
    [[0.6, -0.3], 6, -25],
    [[1.1, -0.2], 11, 40]
  ]) {
    const r = scambio({ a, v0, top, nome: 'difesa alta', quota: 0.85, mira: { x: -0.7, z: 0 }, alta: 0.25 });
    if (r.buona && r.x < -0.4 && r.x > -1.1) buone++;
  }
  assert.ok(buone >= 2, 'difesa alta in mezzo: ' + buone);
}
// 4b. difesa alta da lontano (palline lunghe): le prime prove dell'aiuto finiscono in rete, ma la ricerca deve andare
// avanti lo stesso (prima il costo diventava NaN e restava ferma sulla prima prova, corpo -35° e polso -25°)
{
  let buone = 0;
  const tiri = [
    [[1.3, 0], 8, 15],
    [[0.8, 0], 8, -35],
    [[1.1, -0.3], 8, -35],
    [[1.3, 0.3], 11, 40]
  ];
  for (const [a, v0, top] of tiri) {
    const r = scambio({ a, v0, top, nome: 'difesa alta', quota: 0.85, mira: { x: -0.7, z: 0 }, alta: 0.25 });
    assert.ok(Number.isFinite(r.pi.aiutato.costo), "costo dell'aiuto: " + r.pi.aiutato.costo);
    if (r.buona) buone++;
  }
  assert.equal(buone, tiri.length, 'difesa alta da lontano: ' + buone + ' su ' + tiri.length);
}
// 5. battuta a pendolo da vicino al tavolo: primo rimbalzo nella mia metà, secondo dall'altra parte
{
  const base = [2.2, 0, 0];
  const c = MO.contattoDi('battuta a pendolo', base, YB);
  const b = nuovaPallina([Math.max(TAVOLO.L2 + 0.04, c[0]), 0.95, c[2]], [0, Math.sqrt(2 * 9.81 * 0.18), 0]);
  const q = MO.puntoColpo(K.traccia(b, P, { battuta: true, adesso: 0 }), 'battuta a pendolo', base, YB, 0);
  let t = 0;
  while (t < q.t - MO.tAvanti('battuta a pendolo', true) - 1e-9) {
    avanza(b, 0.004, P);
    t += 0.004;
  }
  const pi = MO.piano({ nome: 'battuta a pendolo', base, yb: YB, adesso: t, q, verso: 1, P, battuta: true });
  assert.ok(vola(b, pi, t, true).buona, 'battuta buona');
}
// 6. battuta mirata (col centro della vista): il secondo rimbalzo cade vicino al punto mirato, anche di lato
{
  for (const mira of [
    { x: -1.1, z: 0.45 },
    { x: -1.1, z: -0.45 },
    { x: -0.85, z: 0 }
  ]) {
    const base = [2.2, 0, 0];
    const c = MO.contattoDi('battuta a pendolo', base, YB);
    const b = nuovaPallina(
      [Math.max(TAVOLO.L2 + 0.04, c[0]), 0.95, c[2]],
      [0, Math.sqrt(2 * 9.81 * 0.18), 0]
    );
    const q = MO.puntoColpo(K.traccia(b, P, { battuta: true, adesso: 0 }), 'battuta a pendolo', base, YB, 0);
    let t = 0;
    while (t < q.t - MO.tAvanti('battuta a pendolo', true) - 1e-9) {
      avanza(b, 0.004, P);
      t += 0.004;
    }
    const pi = MO.piano({
      nome: 'battuta a pendolo',
      base,
      yb: YB,
      adesso: t,
      q,
      verso: 1,
      P,
      battuta: true,
      mira
    });
    const r = vola(b, pi, t, true);
    assert.ok(r.buona, 'battuta mirata buona: ' + JSON.stringify(mira));
    const d = Math.hypot(r.rimbalzi[1].x - mira.x, r.rimbalzi[1].z - mira.z);
    assert.ok(d < 0.2, `battuta mirata a ${JSON.stringify(mira)}: cade a ${d.toFixed(2)} m`);
  }
}

console.log(
  'PASS ping pong, mosse: tutte le mosse, tempo fisso, sbaglio che gira il colpo, risposte, difesa alta, battuta.'
);
