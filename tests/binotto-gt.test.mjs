// Binotto GT, il prototipo da soli (docs/binotto-gt.md): pista chiusa senza pezzi che si toccano, guida che sta in
// piedi (accelerazione, velocità massima, frenata, curva) e un pilota automatico che fa giri validi col cronometro.
import assert from 'node:assert/strict';
import { costruisciPista, fondo, localizza, partenza, urtaBarriere } from '../public/binotto-gt/pista.js';
import { nuovaAuto, passo, PASSO } from '../public/binotto-gt/fisica.js';
import { nuovoGiro, aggiornaGiro, scriviTempo, sporca } from '../public/binotto-gt/giro.js';
import { pilotaAutomatico } from '../public/binotto-gt/pilota.js';

const pista = costruisciPista();
const suolo = (x, z, i) => fondo(pista, x, z, i);
const piano = () => ({ tipo: 'asfalto', presa: 1, rotola: 0.012, i: -1 });
const kmh = a => Math.hypot(a.u, a.v) * 3.6;
const aiuti = { abs: true, trazione: true };

// 1. pista: lunga tra 2 e 3 km, chiusa, con spazio di lato dappertutto (niente pezzi che si sovrappongono)
{
  assert.ok(pista.lunghezza > 2000 && pista.lunghezza < 3000, 'lunghezza ' + pista.lunghezza);
  for (const p of pista.punti) assert.ok(p.erbaSx >= 8 && p.erbaDx >= 8, 'poco spazio a s=' + p.s.toFixed(0));
  const ultimo = pista.punti.at(-1),
    primo = pista.punti[0];
  assert.ok(Math.hypot(ultimo.x - primo.x, ultimo.z - primo.z) < 3, 'pista chiusa');
  const l = localizza(pista, 0, 3);
  assert.equal(Math.round(l.lat), -3, 'a z=3 si è a destra del mezzo (si va verso +x)');
}

// 2. rettilineo: da 0 a 100 km/h in 4-6 s, velocità massima tra 240 e 290 km/h
{
  const a = nuovaAuto();
  let t = 0,
    cento = null;
  while (t < 60) {
    passo(a, { sterzo: 0, gas: 1, freno: 0, aiuti }, piano);
    t += PASSO;
    if (cento === null && kmh(a) >= 100) cento = t;
  }
  assert.ok(cento > 4 && cento < 6, '0-100 in ' + cento?.toFixed(2) + ' s');
  assert.ok(kmh(a) > 240 && kmh(a) < 290, 'velocità massima ' + kmh(a).toFixed(0));
  assert.ok(Math.abs(a.x) < 0.01 && Math.abs(a.h) < 1e-6, 'va dritta');
  // 3. frenata da 100 km/h: tra 30 e 42 m, e il muso si abbassa
  const f = nuovaAuto();
  f.u = 100 / 3.6;
  let abbassa = 0;
  const z0 = f.z;
  for (let i = 0; i < 2400 && f.u > 0.01; i++) {
    passo(f, { sterzo: 0, gas: 0, freno: 1, aiuti }, piano);
    abbassa = Math.max(abbassa, f.pitch);
  }
  const spazio = f.z - z0;
  assert.ok(spazio > 30 && spazio < 42, 'frenata in ' + spazio.toFixed(1) + ' m');
  assert.ok(abbassa > 0.01, 'muso giù in frenata');
}

// 4. curva a velocità fissa con lo sterzo fermo: niente numeri rotti, la scocca si piega verso fuori, il carico va
// sulle ruote di fuori
{
  const a = nuovaAuto();
  a.u = 20;
  for (let i = 0; i < 240 * 6; i++) {
    passo(a, { sterzo: 0.15, gas: 0.35, freno: 0, aiuti }, piano);
    assert.ok(Number.isFinite(a.x + a.z + a.u + a.v + a.r), 'numeri finiti');
  }
  assert.ok(a.r > 0.1, 'gira a sinistra');
  assert.ok(a.roll > 0, 'scocca piegata a destra (fuori)');
  assert.ok(a.ruote[1].carico > a.ruote[0].carico, 'più carico sulla davanti destra');
}

// 5. troppo gas in curva senza controllo di trazione: il dietro scappa (l'auto gira più di quanto vorrebbe lo sterzo)
{
  const giraConGas = trazione => {
    const a = nuovaAuto();
    a.u = 12;
    a.marcia = 2;
    for (let i = 0; i < 240 * 1.5; i++)
      passo(a, { sterzo: 0.25, gas: 1, freno: 0, aiuti: { abs: true, trazione } }, piano);
    return Math.abs(Math.atan2(a.v, a.u)); // deriva della scocca
  };
  assert.ok(giraConGas(false) > giraConGas(true) + 0.05, 'senza controllo di trazione si va di traverso');
}

// 6. pilota automatico (sterzo da levetta, gas e freno dalla curva che arriva): tre giri validi sulla pista vera,
// col cronometro e senza toccare le barriere
{
  const via = partenza(pista);
  const a = nuovaAuto(via.x, via.z, via.h);
  a.indice = via.indice;
  const g = nuovoGiro(pista);
  const tempi = [];
  let urti = 0,
    erba = 0,
    t = 0;
  while (tempi.length < 3 && t < 600) {
    passo(a, { ...pilotaAutomatico(pista, a), aiuti }, suolo);
    if (urtaBarriere(pista, a) > 0.5) urti++;
    if (a.ruote.some(w => w.fondo === 'erba')) erba++;
    t += PASSO;
    for (const e of aggiornaGiro(g, localizza(pista, a.x, a.z, a.indice).s, PASSO))
      if (e.tipo === 'giro') tempi.push(e.tempo);
      else assert.notEqual(e.tipo, 'nonValido', 'giro non valido');
  }
  assert.equal(tempi.length, 3, 'tre giri fatti in ' + t.toFixed(0) + ' s');
  assert.equal(urti, 0, 'nessun urto con le barriere');
  assert.ok(erba < 240, "quasi mai sull'erba (" + (erba / 240).toFixed(1) + ' s)');
  for (const tempo of tempi) assert.ok(tempo > 60 && tempo < 120, 'tempo del giro ' + scriviTempo(tempo));
  assert.ok(g.migliore.parziali.length === 3, 'tre parziali nel giro migliore');
  console.log(
    'Pilota automatico: giri ' +
      tempi.map(scriviTempo).join(', ') +
      ' su ' +
      pista.lunghezza.toFixed(0) +
      ' m'
  );
}

// 7. senza aiuti (ABS e controllo di trazione spenti) lo stesso pilota prudente fa ancora un giro senza girarsi
{
  const via = partenza(pista);
  const a = nuovaAuto(via.x, via.z, via.h);
  a.indice = via.indice;
  const g = nuovoGiro(pista);
  let giro = null;
  for (let t = 0; t < 300 && !giro; t += PASSO) {
    passo(a, { ...pilotaAutomatico(pista, a, 0.65), aiuti: {} }, suolo);
    urtaBarriere(pista, a);
    giro = aggiornaGiro(g, localizza(pista, a.x, a.z, a.indice).s, PASSO).find(e => e.tipo === 'giro');
  }
  assert.ok(giro, 'giro senza aiuti');
}

// 8. cambio a mano: E sale, Q scende (ma non se il motore andrebbe fuori giri), da fermi in prima Q mette la R
{
  const a = nuovaAuto();
  const c = { sterzo: 0, gas: 0, freno: 0, aiuti, cambioAMano: true };
  a.u = 20;
  a.marcia = 2;
  a.chiesta = 1;
  passo(a, c, piano);
  assert.equal(a.marcia, 3, 'sale');
  a.cambio = 0;
  a.u = 60;
  a.marcia = 3;
  a.chiesta = -1;
  passo(a, c, piano);
  assert.equal(a.marcia, 3, 'a 216 km/h non scala in seconda');
  const b = nuovaAuto();
  b.chiesta = -1;
  passo(b, c, piano);
  assert.equal(b.marcia, -1, 'retromarcia da fermi');
  for (let i = 0; i < 240; i++) passo(b, { ...c, gas: 1 }, piano);
  assert.ok(b.u < -1, 'col cambio a mano in retromarcia il gas porta indietro');
  // automatico: alla stessa velocità sale da solo
  const d = nuovaAuto();
  d.u = 30;
  passo(d, { ...c, cambioAMano: false, gas: 1 }, piano);
  assert.ok(d.marcia > 1);
}

// 9. giro «non pulito» (4 ruote fuori o rimessa in pista): conta, ma non è il giro migliore
{
  const g = nuovoGiro(pista);
  const L = pista.lunghezza;
  const vai = (da, a, secondi) => {
    for (let k = 0; k <= 100; k++) aggiornaGiro(g, (da + ((a - da) * k) / 100 + L) % L, secondi / 100);
  };
  vai(L - 30, L + 10, 1); // via
  vai(10, L - 10, 70);
  const ev = aggiornaGiro(g, 5, 0.1);
  assert.equal(ev[0].tipo, 'giro');
  assert.equal(ev[0].record, true);
  vai(5, L - 10, 60);
  sporca(g);
  const ev2 = aggiornaGiro(g, 5, 0.1);
  assert.equal(ev2[0].tipo, 'giro');
  assert.equal(ev2[0].pulito, false);
  assert.equal(ev2[0].record, false, 'più veloce ma non pulito: non è record');
  assert.equal(g.giri, 2, 'il giro conta lo stesso');
}

console.log('PASS Binotto GT: pista, guida, cambio, giro col cronometro e limiti della pista.');
