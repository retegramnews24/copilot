// Binotto Rally (docs/binotto-rally.md): le 5 prove speciali (strade lunghe abbastanza, curve non troppo strette,
// due tratti mai troppo vicini), l'auto da rally sulla fisica di Binotto GT (sterrato: parte, frena, il pilota
// automatico arriva in fondo a ogni prova senza uscire), e il record di tutti per prova (gratis, 5 gettoni a chi lo
// batte, al massimo un premio al giorno per prova, come Binotto GT).
import assert from 'node:assert/strict';
import { nuovaAuto, passo, PASSO, GT } from '../public/binotto-gt/fisica.js';
import { localizza, urtaBarriere } from '../public/binotto-gt/pista.js';
import { PROVE, costruisciStrada, tempoMinimo, LARGHEZZA, BORDO } from '../public/binotto-rally/prove.js';
import { RALLY, aiutoDerapata, pilota } from '../public/binotto-rally/auto-rally.js';
import { useWallet, walletCost, RECORDS_KEY, PRIZE_GETTONI } from '../server/club/club-wallet.js';
import { COIN_GAMES } from '../public/coin-games.js';

// strade
assert.equal(PROVE.length, 5, 'cinque prove speciali');
for (const p of PROVE) {
  const s = costruisciStrada(p.id);
  const P = s.punti;
  assert.ok(s.arrivo - s.via > 1000, p.id + ": almeno un chilometro dal via all'arrivo");
  let rMin = Infinity;
  for (const q of P) rMin = Math.min(rMin, 1 / Math.max(1e-6, Math.abs(q.curva)));
  assert.ok(rMin >= 25, p.id + ': curva più stretta ' + rMin.toFixed(0) + ' m');
  for (let i = 0; i < P.length; i += 3)
    for (let k = i + 60; k < P.length; k += 3)
      assert.ok(Math.hypot(P[i].x - P[k].x, P[i].z - P[k].z) > 50, p.id + ': due tratti troppo vicini');
}

// la fisica di GT con l'auto da rally (e GT non cambia: auto.def)
assert.equal(nuovaAuto().def, GT);
function guida(id, comanda, secondi) {
  const s = costruisciStrada(id);
  const fondo = (x, z, vicino) => {
    const l = localizza(s, x, z, vicino);
    const d = Math.abs(l.lat),
      presa = PROVE.find(p => p.id === id).presa;
    if (d <= LARGHEZZA / 2) return { tipo: 'sterrato', presa, rotola: 0.022, i: l.i };
    if (d <= LARGHEZZA / 2 + BORDO) return { tipo: 'bordo', presa: presa * 0.88, rotola: 0.05, i: l.i };
    return { tipo: 'erba', presa: Math.min(presa, 0.6), rotola: 0.1, i: l.i };
  };
  const i = Math.round((s.via - 6) / s.passo),
    p = s.punti[i];
  const a = nuovaAuto(p.x, p.z, Math.atan2(p.tx, p.tz), RALLY);
  a.indice = i;
  let t = 0,
    fuori = 0,
    arrivo = null;
  const via = localizza(s, a.x, a.z, a.indice).s;
  while (t < secondi && arrivo == null) {
    const c = comanda(a, s, t);
    passo(a, c, fondo);
    aiutoDerapata(a, c, PASSO);
    if (urtaBarriere(s, a) > 0) fuori++;
    t += PASSO;
    if (localizza(s, a.x, a.z, a.indice).s >= s.arrivo) arrivo = t;
  }
  return { a, t, fuori, arrivo, via };
}
const aiuti = { abs: true, trazione: true };
// 5 secondi di gas sul primo rettilineo: trazione dietro sulla ghiaia, l'auto parte ma non come sull'asfalto
let r = guida('bosco-pini', () => ({ sterzo: 0, gas: 1, freno: 0, aiuti }), 5);
const kmh = Math.hypot(r.a.u, r.a.v) * 3.6;
// (trazione integrale 75/25: circa 90 km/h; con la sola trazione dietro erano circa 60)
assert.ok(kmh > 70 && kmh < 110, 'dopo 5 s di gas sullo sterrato: ' + kmh.toFixed(0) + ' km/h');
// poi la frenata: da lì a fermi in meno di 4 secondi (col freno tenuto da fermi il cambio mette la retromarcia,
// come in Binotto GT: conta la velocità più bassa)
let minima = Infinity;
guida(
  'bosco-pini',
  (a, s, t) => {
    if (t > 5) minima = Math.min(minima, Math.hypot(a.u, a.v));
    return t < 5 ? { sterzo: 0, gas: 1, freno: 0, aiuti } : { sterzo: 0, gas: 0, freno: 1, aiuti };
  },
  9
);
assert.ok(minima < 0.5, 'fermi dopo la frenata');
for (const p of PROVE) {
  r = guida(p.id, a => ({ ...pilota(costruisciStrada(p.id), a, p.presa), aiuti }), 240);
  assert.ok(r.arrivo != null, p.id + ': il pilota automatico arriva in fondo');
  assert.ok(r.fuori === 0, p.id + ': senza toccare alberi e staccionate (' + r.fuori + ')');
  const tempo = r.arrivo; // dal via vero conta un attimo dopo, qui basta l'ordine di grandezza
  assert.ok(tempo * 1000 > tempoMinimo(p.id), p.id + ': più lento del tempo minimo');
  console.log(
    `Pilota automatico, ${p.nome}: ${(tempo / 60) | 0}:${(tempo % 60).toFixed(2).padStart(5, '0')}`
  );
}

// record di tutti per prova
assert.ok(!COIN_GAMES.includes('binotto-rally'), 'da soli è gratis');
const store = new Map();
const ctx = { storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) } };
const anna = { user: { id: 11, name: 'Anna' } },
  bruno = { user: { id: 12, name: 'Bruno' } };
const vassoio = w => w.vassoio?.coin?.gettoni || 0;
const rec = (score, prova) => ({ type: 'wallet-record', game: 'binotto-rally', score, prova });
let T = 1_000_000_000;
assert.equal(walletCost(rec(tempoMinimo('bosco-pini') - 1, 'bosco-pini')), null, 'troppo veloce');
assert.equal(walletCost(rec(100000, 'prova-finta')), null, 'prova che non esiste');
assert.equal(walletCost(rec(100000.5, 'bosco-pini')), null, 'millesimi interi');
let w = await useWallet(ctx, anna, rec(100000, 'bosco-pini'), T);
assert.equal(vassoio(w), 0, 'il primo tempo fissa il record');
w = await useWallet(ctx, bruno, rec(99000, 'bosco-pini'), (T += 1000));
assert.equal(vassoio(w), PRIZE_GETTONI, 'Bruno batte il record: 5 gettoni');
w = await useWallet(ctx, bruno, rec(98000, 'bosco-pini'), (T += 1000));
assert.equal(vassoio(w), PRIZE_GETTONI, 'lo stesso giorno sulla stessa prova niente secondo premio');
assert.equal(store.get(RECORDS_KEY)['binotto-rally:bosco-pini'].score, 98000, 'ma il record scende');
w = await useWallet(ctx, anna, rec(97000, 'bosco-pini'), (T += 1000));
assert.equal(vassoio(w), PRIZE_GETTONI, 'Anna lo batte: 5 gettoni');
w = await useWallet(ctx, bruno, rec(90000, 'colle-rosso'), (T += 1000));
w = await useWallet(ctx, anna, rec(89000, 'colle-rosso'), (T += 1000));
assert.equal(vassoio(w), 2 * PRIZE_GETTONI, "un'altra prova ha il suo record");
w = await useWallet(ctx, bruno, rec(96000, 'bosco-pini'), (T += 25 * 3600000));
assert.equal(vassoio(w), 2 * PRIZE_GETTONI, 'il giorno dopo Bruno vince di nuovo');
console.log(
  'PASS Binotto Rally: 5 prove, auto sullo sterrato, pilota automatico in fondo, record per prova.'
);
