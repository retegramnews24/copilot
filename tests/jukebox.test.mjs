// Jukebox della sala biliardo (docs/jukebox.md): il meccanismo (public/jukebox-meccanica.js) e il server
// (server/club/club-jukebox.js): scelta, coda, partenza comune, fine, salto, video rotti, dischi nella giostra.
import assert from 'node:assert/strict';
import * as M from '../public/jukebox-meccanica.js';
import { CODA_A_TESTA, chiediVideo, inSalaBiliardo, jukeboxMessage } from '../server/club/club-jukebox.js';
import { DISCHI_BASE } from '../server/club/jukebox-dischi.js';

// ---- meccanismo: movimenti continui, disco preso solo quando il braccio è lì, puntina sui solchi
let prima = M.meccanica(0);
for (let t = 0.01; t <= M.DURATA + 1e-9; t += 0.01) {
  const m = M.meccanica(t);
  for (const k of ['braccio', 'inclina', 'puntina', 'mozzo'])
    assert.ok(Math.abs(m[k] - prima[k]) < 0.05, `${k} salta a ${t}`);
  assert.ok(
    Math.hypot(m.disco.x - prima.disco.x, m.disco.y - prima.disco.y, m.disco.z - prima.disco.z) < 0.01,
    'il disco salta'
  );
  if (m.dita < 0.5 && t > M.TEMPI.prende && t < M.TEMPI.mozzo)
    assert.ok(Math.abs(m.braccio - m.disco.x) < 1e-6, 'disco nel braccio');
  prima = m;
}
assert.equal(M.meccanica(M.TEMPI.prende).braccio, M.PRESA_X);
for (const [q, r] of [
  [0, 0.092],
  [1, 0.048]
]) {
  const p = M.punta(M.meccanica(M.DURATA, q).puntina);
  assert.ok(Math.abs(Math.hypot(p.x, p.y) - r) < 1e-6, 'puntina sul solco');
}
{
  const p = M.punta(M.meccanica(0).puntina);
  assert.ok(Math.hypot(p.x, p.y) > M.R_DISCO + 0.02, 'a riposo fuori dal disco');
}
for (const [ora, p] of [
  [0, 0],
  [5, 29],
  [2.2, 12]
]) {
  const v = M.giroGiostra(ora, p);
  assert.ok(v - ora >= (2 * Math.PI) / 3 - 1e-9 && v - ora < (2 * Math.PI * 4) / 3);
  const resto = (v + (p * 2 * Math.PI) / M.DISCHI) / (2 * Math.PI);
  assert.ok(Math.abs(resto - Math.round(resto)) < 1e-9, 'il posto arriva davanti al braccio');
}
assert.deepEqual([0, 9, 10, 29].map(M.sigla), ['A1', 'A10', 'B1', 'C10']);

// ---- server
const memoria = new Map();
const ctx = {
  storage: {
    get: async k => structuredClone(memoria.get(k)),
    put: async (k, v) => void memoria.set(k, structuredClone(v))
  }
};
let ora = 1_000_000;
const id = n => 'video' + String(n).padStart(6, '0');
const rispondi = (stato, corpo) => async () => ({
  status: stato,
  ok: stato === 200,
  json: async () => corpo
});
const buono = rispondi(200, { title: 'Titolo\u202e vero', author_name: 'Cantante' });
const sala = { x: 17, z: -4 };
async function dice(chi, b, { posa = sala, scarica = buono } = {}) {
  const solo = [],
    tutti = [];
  await jukeboxMessage(
    ctx,
    { user: { id: chi, name: 'Amico ' + chi }, clubPose: posa },
    b,
    { send: m => solo.push(m), ognuno: per => tutti.push(per('1'), per('2')) },
    { now: () => ora, scarica }
  );
  return { solo, tutti };
}
const stato = async () => (await dice(1, { fa: 'stato' })).solo[0];

assert.equal(inSalaBiliardo({ x: 0, z: 0 }), false);
assert.equal(inSalaBiliardo(null), false);
assert.equal((await stato()).brano, null);
assert.equal((await stato()).dischi.length, Math.min(M.DISCHI, DISCHI_BASE.length));
// da fuori della sala e con un codice sbagliato non succede niente
assert.deepEqual(await dice(1, { fa: 'metti', id: id(1) }, { posa: { x: 0, z: 0 } }), {
  solo: [],
  tutti: []
});
assert.deepEqual(await dice(1, { fa: 'metti', id: 'corto' }), { solo: [], tutti: [] });
assert.match(
  (await dice(1, { fa: 'metti', id: id(1) }, { scarica: rispondi(401) })).solo[0].testo,
  /solo su YouTube/
);
assert.match(
  (await dice(1, { fa: 'metti', id: id(1) }, { scarica: rispondi(404) })).solo[0].testo,
  /non trovato/
);
assert.equal(
  await chiediVideo(id(1), async () => {
    throw Error('rete');
  }),
  null
);

// la prima parte subito, col titolo vero; le altre in coda
let r = await dice(1, { fa: 'metti', id: id(1), titolo: 'finto' });
assert.equal(r.tutti[0].brano.titolo, 'Titolo vero');
assert.equal(r.tutti[0].brano.da, null);
assert.equal(JSON.stringify(r.tutti).includes('"chi"'), false); // niente id Telegram in giro
assert.match((await dice(2, { fa: 'metti', id: id(1) })).solo[0].testo, /già in coda/);
for (let i = 2; i < 2 + CODA_A_TESTA; i++) r = await dice(1, { fa: 'metti', id: id(i) });
assert.match((await dice(1, { fa: 'metti', id: id(9) })).solo[0].testo, /Hai già/);
assert.deepEqual(
  r.tutti.map(v => v.coda[0].tua),
  [true, false]
);
// si toglie solo la propria
const k = r.tutti[0].coda[2].k;
assert.equal((await dice(2, { fa: 'togli', k })).tutti.length, 0);
assert.equal((await dice(1, { fa: 'togli', k })).tutti[0].coda.length, CODA_A_TESTA - 1);

// il tempo parte col primo telefono pronto; il secondo non lo sposta
let n = (await stato()).brano.n;
assert.equal((await dice(1, { fa: 'fine', n })).tutti.length, 0); // non è ancora partita
await dice(1, { fa: 'parte', n, s: 200 });
ora += 50_000;
assert.equal((await dice(2, { fa: 'parte', n, s: 90 })).tutti.length, 0);
assert.deepEqual([(await stato()).brano.da, (await stato()).brano.s], [50, 200]);
assert.equal((await dice(2, { fa: 'fine', n })).tutti.length, 0); // troppo presto
ora += 150_000;
r = await dice(2, { fa: 'fine', n }, { posa: { x: 0, z: 0 } }); // anche da fuori
assert.equal(r.tutti[0].brano.id, id(2));
assert.equal((await dice(1, { fa: 'fine', n })).tutti.length, 0); // la stessa fine detta due volte non salta niente

// video che non si vede fuori da YouTube: via anche il disco; ma se per altri è già partito no
n = (await stato()).brano.n;
r = await dice(1, { fa: 'rotto', n });
assert.match(r.tutti[0].avviso, /non si può sentire/);
assert.equal(
  r.tutti[0].dischi.some(d => d.id === id(2)),
  false
);
n = (await stato()).brano.n;
assert.equal((await dice(1, { fa: 'parte', n, s: 100 }, { posa: null })).tutti.length, 0); // non è nella Lobby 3D
assert.equal((await dice(1, { fa: 'salta', n }, { posa: { x: 0, z: 0 } })).tutti.length, 0);
assert.equal((await dice(1, { fa: 'parte', n, s: 100 }, { posa: { x: 0, z: 0 } })).tutti.length, 2); // da un'altra sala
assert.equal((await dice(2, { fa: 'rotto', n })).tutti.length, 0);
assert.equal((await dice(2, { fa: 'salta', n })).tutti[0].brano, null);

// giostra piena: 30 posti, tutti diversi; esce il disco fermo da più tempo
for (let i = 100; i < 100 + M.DISCHI + 5; i++) {
  await dice(1, { fa: 'metti', id: id(i) });
  await dice(1, { fa: 'spegni' });
}
const { dischi } = await stato();
assert.equal(dischi.length, M.DISCHI);
assert.equal(new Set(dischi.map(d => d.p)).size, M.DISCHI);
assert.ok(dischi.every(d => d.p >= 0 && d.p < M.DISCHI));
assert.ok(dischi.some(d => d.id === id(134)) && !dischi.some(d => d.id === id(104)));
console.log('PASS Jukebox: meccanismo, scelta, coda, partenza comune, fine, salto, video rotti, giostra.');
