// Portale e scivolo (docs/portale.md): l'orario del portale (public/portale-orario.js), il percorso del tubo
// (public/lobby3d/scivolo-percorso.js), i posti (scivolo-posti.js) e l'arbitro del server (server/club/club-portale.js).
import assert from 'node:assert/strict';
import { APERTO, TURNO, evento, eventoAdesso } from '../public/portale-orario.js';
import { PASSO, R, durata, percorso } from '../public/lobby3d/scivolo-percorso.js';
import { MURI, PAVIMENTO } from '../public/lobby3d/scivolo-posti.js';
import { portaleMessage } from '../server/club/club-portale.js';

// orario: un'apertura a turno, tra un'apertura e l'altra da 3 a 10 minuti, aperto un minuto; numeri da 0 a 1
const k0 = Math.floor(Date.UTC(2026, 11, 17) / TURNO);
let muri = 0;
for (let k = k0; k < k0 + 2000; k++) {
  const e = evento(k),
    dopo = evento(k + 1);
  const pausa = dopo.inizio - e.inizio;
  assert.ok(pausa >= 180000 && pausa <= 600000, `turno ${k}: ${pausa / 60000} minuti tra due portali`);
  assert.equal(e.fine - e.inizio, APERTO);
  assert.ok(e.inizio >= k * TURNO && e.fine <= (k + 1) * TURNO, 'il portale sta dentro il suo turno');
  assert.ok(e.posto >= 0 && e.posto < 1);
  assert.deepEqual(evento(k), e, 'sempre lo stesso portale per lo stesso turno');
  if (e.muro) muri++;
}
assert.ok(muri > 600 && muri < 1000, `circa 4 su 10 sui muri (${muri} su 2000)`);
const e = evento(k0);
assert.deepEqual(eventoAdesso(e.inizio), e);
assert.deepEqual(eventoAdesso(e.fine - 1), e);
assert.equal(eventoAdesso(e.fine), null);
assert.equal(eventoAdesso(e.inizio - 1), null);

// percorso: il tubo non si tocca, la discesa dura quanto scelto dal proprietario (×4: circa 6 s)
const p = percorso();
assert.ok(p.lunghezza > 130 && p.lunghezza < 140, `lunghezza ${p.lunghezza}`);
let vicino = Infinity;
for (let i = 0; i < p.p.length; i += 2)
  for (let j = i + Math.ceil(8 / PASSO); j < p.p.length; j += 2)
    vicino = Math.min(vicino, Math.hypot(...p.p[i].map((v, n) => v - p.p[j][n])));
assert.ok(vicino > 2 * R + 0.5, `due tratti del tunnel a ${vicino.toFixed(2)} m`);
const d = durata(p);
assert.ok(d > 5.5 && d < 6.6, `discesa di ${d.toFixed(1)} s`);

// posti: dentro le sale, muri con la direzione verso la sala
assert.ok(PAVIMENTO.length >= 20 && MURI.length >= 10);
for (const [x, z] of PAVIMENTO) assert.ok(Math.abs(x) < 19.5 && z > -18.6 && z < 6.2);
for (const [, , nx, nz] of MURI) assert.equal(Math.abs(nx) + Math.abs(nz), 1);

// server: entra solo il primo, solo mentre il portale è aperto
const memoria = new Map();
const ctx = { storage: { get: async k => memoria.get(k), put: async (k, v) => memoria.set(k, v) } };
const prova = async (k, id) => {
  const a = [],
    b = [];
  await portaleMessage(
    ctx,
    { user: { id } },
    { type: 'portale', k },
    { send: m => a.push(m), altri: m => b.push(m) }
  );
  return { a, b };
};
const adesso = Math.floor(Date.now() / TURNO);
const aperto = evento(adesso);
const realNow = Date.now;
Date.now = () => aperto.inizio + 1000;
try {
  const primo = await prova(adesso, 1);
  assert.deepEqual(primo.a, [{ type: 'portale', k: adesso, tuo: true }]);
  assert.deepEqual(primo.b, [{ type: 'portale', k: adesso, tuo: false }]);
  const secondo = await prova(adesso, 2);
  assert.deepEqual(secondo.a, [{ type: 'portale', k: adesso, tuo: false }], 'il secondo non entra');
  assert.deepEqual(secondo.b, []);
  const vecchio = await prova(adesso - 3, 3);
  assert.equal(vecchio.a[0].tuo, false, 'un portale di ore fa non si prende');
  const niente = await prova('x', 4);
  assert.deepEqual(niente.a, [], 'un turno non valido non ha risposta');
} finally {
  Date.now = realNow;
}
console.log('scivolo: orario, percorso, posti e arbitro del server a posto');
