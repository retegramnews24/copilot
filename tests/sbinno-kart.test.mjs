// Sbinno Kart (docs/kart.md), prova di guida: la fisica dei kart è sua (non quella di Binotto GT) e tiene le promesse:
// tanta presa, niente testacoda, chi sterza troppo perde slancio, scia e abbassarsi fanno guadagnare, i cordoli fanno
// saltellare, la pista si gomma; otto kart del computer finiscono i giri su tutte le piste senza restare bloccati.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../anteprima/_prova-kart-fisica.js';

const testo = readFileSync(new URL('../anteprima/_prova-kart-fisica.js', import.meta.url), 'utf8');
assert.ok(!/from\s+['"].*binotto-gt/.test(testo), 'niente fisica di Binotto GT');
const carica = q =>
  F.creaPista(
    JSON.parse(readFileSync(new URL(`../anteprima/_prova-kart-${q}.json`, import.meta.url), 'utf8'))
  );

// una piazza larghissima, per provare la guida da sola
const piazza = {
  larghezza: 4000,
  passo: 1,
  lunghezza: 4000,
  nome: 'piazza',
  punti: Array.from({ length: 4000 }, (_, i) => [0, i - 200, 0, 1, 0, 0, 3000, 3000, 0])
};
const libero = () => F.creaPista(piazza);
function guida(secondi, c, k = F.nuovoKart(), p = libero(), ogni) {
  for (let t = 0; t < secondi; t += F.PASSO) {
    F.passo(k, typeof c === 'function' ? c(t, k) : c, p);
    ogni?.(k, t);
  }
  return k;
}
const dritto = { sterzo: 0, gas: 1, freno: 0 };
const V = k => Math.hypot(k.vx, k.vz) * 3.6;

const punta = V(guida(25, dritto));
assert.ok(punta > 104 && punta < 114, 'velocità massima ' + punta.toFixed(0));
const giu = V(guida(25, { ...dritto, giu: true }));
assert.ok(giu > punta + 3, 'abbassarsi fa guadagnare: ' + (giu - punta).toFixed(1) + ' km/h');
const lanciato = guida(8, dritto);
const da = lanciato.z;
guida(6, (t, k) => ({ sterzo: 0, gas: 0, freno: k.u > 0.6 ? 1 : 0 }), lanciato);
assert.ok(
  lanciato.z - da > 25 && lanciato.z - da < 60,
  'frenata da 100 km/h in ' + (lanciato.z - da).toFixed(0) + ' m'
);

// tutto sterzo, tutto freno, scatti: mai in testacoda (il muso resta entro 52° da dove si va; la retromarcia arriva a 4 m/s)
let massimo = 0;
const misura = k => {
  if (Math.hypot(k.vx, k.vz) > 4.6) massimo = Math.max(massimo, Math.abs(Math.atan2(k.v, k.u)));
};
for (const c of [
  { sterzo: 1, gas: 1, freno: 0 },
  { sterzo: 1, gas: 0, freno: 1 },
  { sterzo: -1, gas: 1, freno: 1 },
  t => ({ sterzo: Math.sin(t * 5) > 0 ? 1 : -1, gas: 1, freno: Math.sin(t * 2) > 0.5 ? 1 : 0 })
])
  guida(4, c, guida(6, dritto), libero(), misura);
assert.ok(
  massimo < (52 * Math.PI) / 180,
  'di traverso al massimo ' + ((massimo * 180) / Math.PI).toFixed(0) + '°'
);
// di traverso: staccata e sterzo fanno partire il dietro, il gas lo tiene, il controsterzo raddrizza
const gradi = k => (Math.atan2(-k.v, k.u) * 180) / Math.PI;
const t1 = guida(0.7, { sterzo: 1, gas: 0, freno: 0.6 }, guida(5, dritto));
const ingresso = gradi(t1);
const vIngresso = V(t1);
guida(1.5, { sterzo: 0.6, gas: 1, freno: 0 }, t1);
const tenuto = gradi(t1),
  vTenuto = V(t1);
guida(0.8, { sterzo: -0.6, gas: 1, freno: 0 }, t1);
const dopo = gradi(t1);
console.log(
  `traverso: ingresso ${ingresso.toFixed(0)}° a ${vIngresso.toFixed(0)} km/h, tenuto ${tenuto.toFixed(0)}° a ${vTenuto.toFixed(0)} km/h, controsterzo ${dopo.toFixed(0)}°`
);
assert.ok(ingresso > 15 && tenuto > 18 && tenuto < 42, 'si guida di traverso');
assert.ok(vTenuto > vIngresso * 0.75, 'di traverso col gas non ci si pianta');
assert.ok(Math.abs(dopo) < 10, 'col controsterzo si raddrizza');
const tM = guida(0.6, { sterzo: 1, gas: 1, freno: 0, mano: true }, guida(5, dritto));
assert.ok(gradi(tM) > 18, 'freno a mano: ' + gradi(tM).toFixed(0) + '°');
// una curva a fondo di sterzo costa slancio
const curva = guida(2, { sterzo: 1, gas: 1, freno: 0 }, guida(6, dritto));
assert.ok(V(curva) < punta * 0.85, 'sterzando a fondo si scende a ' + V(curva).toFixed(0) + ' km/h');

// cordoli: tenendoci sopra due ruote il kart saltella
const pc = carica('kartodromo'),
  qc = pc.punti.find((q, i) => q.segni & 1 && pc.punti[i + 7].segni & 1 && Math.abs(q.curva) < 0.05);
const kc = F.nuovoKart(qc.x + qc.sx * 4.5, qc.z + qc.sz * 4.5, Math.atan2(qc.tx, qc.tz));
((kc.vx = qc.tx * 15), (kc.vz = qc.tz * 15));
let saltino = 0;
guida(0.35, dritto, kc, pc, k => (saltino = Math.max(saltino, k.y)));
assert.ok(saltino > 0.04 && saltino < 0.4, 'salto sul cordolo: ' + saltino.toFixed(3));

const G = [];
for (const nome of ['kartodromo', 'porto', 'luna-park']) {
  const p = carica(nome),
    tab = F.tabellaVelocita(p),
    kart = Array.from({ length: 8 }, (_, i) => F.inGriglia(p, i)),
    piloti = kart.map((_, i) => F.pilota(p, tab, 1 - i * 0.015));
  const giri = kart.map(() => []),
    strada = kart.map(k => k.indice - p.n);
  let salto = 0,
    fuori = 0,
    passi = 0,
    urti = 0,
    prima = p.gomma.reduce((a, b) => a + b);
  for (let t = 0; t < 180 && giri.some(g => g.length < 3); t += F.PASSO) {
    const comandi = kart.map((k, i) => piloti[i](k, kart));
    kart.forEach((k, i) => {
      const da_ = k.indice;
      F.misuraScia(k, kart);
      F.passo(k, comandi[i], p);
      let d = k.indice - da_;
      if (d > p.n / 2) d -= p.n;
      if (d < -p.n / 2) d += p.n;
      const g = Math.floor(strada[i] / p.n);
      strada[i] += d;
      if (Math.floor(strada[i] / p.n) > g && strada[i] >= p.n * (giri[i].length + 1)) giri[i].push(t);
      salto = Math.max(salto, k.y);
      passi++;
      if (k.tipo === 'erba' || k.tipo === 'ghiaia') fuori++;
    });
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) if (F.contatto(kart[a], kart[b]) > 1) urti++;
  }
  const giro = giri[0][1] - giri[0][0];
  G.push(
    `${nome}: giro ${giro.toFixed(1)} s, media ${((p.lunghezza / giro) * 3.6).toFixed(0)} km/h, fuori ${((fuori / passi) * 100).toFixed(1)}%, urti ${urti}, salto ${(salto * 100).toFixed(1)} cm`
  );
  assert.ok(
    giri.every(g => g.length >= 3),
    nome + ': qualcuno non finisce tre giri: ' + giri.map(g => g.length)
  );
  assert.ok(giro > 28 && giro < 60, nome + ': giro in ' + giro);
  assert.ok(fuori / passi < 0.08, nome + ': troppo tempo fuori pista');
  assert.ok(p.gomma.reduce((a, b) => a + b) > prima, nome + ': la pista si gomma');
}
console.log(
  `Sbinno Kart: ${punta.toFixed(0)} km/h (abbassati ${giu.toFixed(0)}), traverso ${((massimo * 180) / Math.PI).toFixed(0)}°, curva a fondo ${V(curva).toFixed(0)} km/h\n` +
    G.join('\n')
);
