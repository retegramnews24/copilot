// Binotto GT, le curve inclinate della Nordschleife (docs/binotto-gt.md, «Nürburgring»): misure, terreno senza scalini,
// auto che non scivola da ferma e che dentro la conca tiene più velocità.
import assert from 'node:assert/strict';
import { pistaDa } from '../public/binotto-gt/circuiti.js';
import { alzata, fondo, localizza, terreno } from '../public/binotto-gt/pista.js';
import { nuovaAuto, passo, PASSO } from '../public/binotto-gt/guida.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

for (const id of ['nordschleife', 'nurburgring-intero']) {
  const pista = pistaDa(id),
    P = pista.punti,
    n = P.length;
  // due tratti di lastre, lunghi circa 150 e 62 m
  const tratti = [];
  P.forEach((p, i) => {
    if (!p.banca?.lastre) return;
    if (!P[i - 1].banca.lastre) tratti.push({ i, metri: 0 });
    tratti.at(-1).metri += pista.passo;
  });
  assert.equal(tratti.length, 2);
  assert.ok(Math.abs(tratti[0].metri - 152) < 5 && Math.abs(tratti[1].metri - 63) < 5);
  // a metà del Karussell: interno più di un metro sotto il mezzo della strada, esterno almeno 60 cm sopra, niente cordoli
  const m = P[tratti[0].i + 35];
  assert.ok(m.curva > 1 / 60, 'curva a sinistra');
  assert.ok(alzata(m, m.mezza) < -1 && alzata(m, -m.mezza) > 0.6);
  assert.ok(!m.cordolo);
  // da un punto all'altro e di traverso la quota non fa scalini
  for (let i = 0; i < n; i++) {
    const p = P[i],
      q = P[(i + 1) % n];
    if (!p.banca && !q.banca) continue;
    for (let l = -7; l <= 7; l += 0.5) {
      assert.ok(Math.abs(alzata(p, l) - alzata(q, l)) < 0.25, id + ' ' + i * pista.passo);
      assert.ok(Math.abs(alzata(p, l) - alzata(p, l + 0.1)) < 0.04);
    }
  }
}

const pista = pistaDa('nordschleife'),
  P = pista.punti,
  inizio = P.findIndex(p => p.banca?.lastre),
  suolo = (x, z, i) => fondo(pista, x, z, i),
  piano = (x, z, i) => ({ ...fondo(pista, x, z, i), lato: 0 });
const metti = (i, lat) => {
  const p = P[i],
    a = nuovaAuto(p.x + p.sx * lat, p.z + p.sz * lat, Math.atan2(p.tx, p.tz), VEICOLI.gt);
  a.indice = i;
  return a;
};
const comandi = { sterzo: 0, gas: 0, freno: 0, aiuti: { abs: true, trazione: true } };

// sulle lastre il terreno sale verso l'esterno (destra), e il fondo lo dice
const ferma = metti(inizio + 35, 3),
  t = terreno(pista, ferma.x, ferma.z, inizio + 35),
  p = P[inizio + 35];
assert.ok(t.gx * p.sx + t.gz * p.sz < -0.3, 'le lastre pendono verso sinistra');
assert.equal(suolo(ferma.x, ferma.z, inizio + 35).tipo, 'cemento');
ferma.v = 0.12;
for (let k = 0; k < 3; k += PASSO) passo(ferma, comandi, suolo);
assert.ok(
  Math.abs(localizza(pista, ferma.x, ferma.z, inizio + 35).lat - 3) < 0.1,
  'da fermi non si scivola giù'
);

// in fila sulle lastre a velocità costante: con la pendenza la stessa auto si allarga meno che sul piano
const allarga = (dove, v) => {
  const a = metti(inizio + 24, 3);
  a.u = v;
  a.marcia = 3;
  let peggio = 0;
  for (let k = 0; k < 3; k += PASSO) {
    const l = localizza(pista, a.x, a.z, a.indice),
      av = P[(l.i + 4) % P.length];
    a.indice = l.i;
    const dx = av.x + av.sx * 3 - a.x,
      dz = av.z + av.sz * 3 - a.z,
      err = Math.atan2(Math.sin(Math.atan2(dx, dz) - a.h), Math.cos(Math.atan2(dx, dz) - a.h));
    passo(a, { ...comandi, sterzo: Math.max(-1, Math.min(1, err * 4)), gas: a.u < v ? 0.6 : 0 }, dove);
    if (l.p.banca?.lastre) peggio = Math.max(peggio, 3 - l.lat);
  }
  return peggio;
};
const conca = allarga(suolo, 20),
  piatta = allarga(piano, 20);
assert.ok(
  conca < 0.5 && piatta > 3,
  `nella conca si tiene di più (${conca.toFixed(2)} contro ${piatta.toFixed(2)} m)`
);
console.log('PASS Binotto GT, Karussell: lastre inclinate, terreno liscio, più tenuta nella conca.');
