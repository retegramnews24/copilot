// Binotto GT, il suono delle hypercar (public/binotto-gt/motori.js; docs/binotto-gt.md, «Hypercar»): registrazioni pulite
// da ripetere, motore e sibili che seguono giri, ruote, freno e turbo.
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import {
  MOTORI,
  chiudiAnello,
  NOTA_SIBILO,
  registraMotore,
  registraSibilo,
  sibili
} from '../public/binotto-gt/motori.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

const FS = 22050;
const forza = d => Math.sqrt(d.reduce((s, y) => s + y * y, 0) / d.length);
// quanto è forte una nota (Goertzel)
const nota = (d, f) => {
  const k = 2 * Math.cos((2 * Math.PI * f) / FS);
  let a = 0,
    b = 0;
  for (const y of d) [a, b] = [y + k * a - b, a];
  return Math.sqrt(Math.max(0, a * a + b * b - k * a * b)) / d.length;
};
const pulita = (d, chi) => {
  let alto = 0,
    salto = 0;
  for (let i = 1; i < d.length; i++) {
    alto = Math.max(alto, Math.abs(d[i]));
    salto = Math.max(salto, Math.abs(d[i] - d[i - 1]));
  }
  assert.ok(alto < 1 && forza(d) > 0.08, chi + ': volume');
  assert.ok(Math.abs(d[0] - d.at(-1)) <= salto, chi + ': si ripete senza scatti');
};
const M = MOTORI[VEICOLI.f499.motore];
assert.ok(M.corsa && M.regimi.at(-1) >= VEICOLI.f499.limitatore);
for (const [k, gas] of [
  [0, 0],
  [3, 1],
  [M.regimi.length - 1, 1]
])
  pulita(registraMotore(M, M.regimi[k], gas, FS, 0.6), 'motore a ' + M.regimi[k]);
{
  // tre scoppi al giro; la nota di una bancata sola (la metà) è forte uguale e in mezzo ce ne sono altre: la voce roca, come nel
  // video dell'auto vera
  const giri = M.regimi[6],
    d = registraMotore(M, giri, 1, FS, 0.8),
    scoppi = nota(d, giri / 20),
    meta = nota(d, giri / 40),
    mezzo = nota(d, giri / 24);
  assert.ok(scoppi > 0.01 && meta > scoppi * 0.6, 'voce roca: ' + meta + ' su ' + scoppi);
  assert.ok(mezzo > scoppi * 0.2, 'le note in mezzo: ' + mezzo);
  assert.ok(nota(d, giri / 10 + giri / 20) < scoppi * 0.2, 'niente note pulite in alto');
}
{
  const s = registraSibilo([[1, 1, 7]], FS, 3, 1);
  pulita(s, 'sibilo');
  assert.ok(nota(s, NOTA_SIBILO) > nota(s, NOTA_SIBILO * 1.3) * 5, 'la nota è la sua');
}
{
  // la Valkyrie: V12 aspirato, niente turbo né elettrico, e gli anelli arrivano fino al limitatore
  const V12 = MOTORI[VEICOLI.valkyrie.motore],
    serie = Object.keys(V12.registrato);
  assert.deepEqual(serie, ['aston', 'aston-bordo'], 'prima da fuori, poi a bordo');
  assert.ok(!V12.turbo && !VEICOLI.valkyrie.ibrido);
  for (const s of serie)
    assert.ok(Math.max(...V12.registrato[s].map(p => p[0])) >= VEICOLI.valkyrie.limitatore, s);
  pulita(registraMotore(V12, V12.regimi.at(-1), 1, FS, 0.6), 'V12 di riserva');
}
{
  // la Toyota: V6 a 90°, scoppi a 90 e 150 gradi, e gli anelli arrivano fino al limitatore
  const V6 = MOTORI[VEICOLI.toyota.motore],
    serie = Object.keys(V6.registrato);
  assert.deepEqual(serie, ['toyota', 'toyota-bordo'], 'prima da fuori, poi a bordo');
  for (const s of serie)
    assert.ok(Math.max(...V6.registrato[s].map(p => p[0])) >= VEICOLI.toyota.limitatore, s);
  pulita(registraMotore(V6, V6.regimi.at(-1), 1, FS, 0.6), 'V6 a 90° di riserva');
}
{
  // la Genesis: V8 biturbo ad albero piatto, otto scoppi regolari, e gli anelli arrivano fino al limitatore
  const V8 = MOTORI[VEICOLI.genesis.motore],
    serie = Object.keys(V8.registrato);
  assert.deepEqual(serie, ['genesis', 'genesis-bordo'], 'prima da fuori, poi a bordo');
  for (const s of serie)
    assert.ok(Math.max(...V8.registrato[s].map(p => p[0])) >= VEICOLI.genesis.limitatore, s);
  assert.ok(V8.turbo && V8.angoli.length === 8 && V8.regimi.at(-1) >= VEICOLI.genesis.limitatore);
  pulita(registraMotore(V8, V8.regimi.at(-1), 1, FS, 0.6), 'V8 biturbo di riserva');
}
const S = x => sibili({ V: 60, giri: 6000, gas: 0, freno: 0, spinta: 0, ...x });
assert.ok(S({ freno: 1 }).elettrico.g > 5 * S({}).elettrico.g, 'frenando ricarica: fischia');
assert.ok(S({ gas: 1 }).elettrico.g > S({ gas: 1, V: 45 }).elettrico.g * 2, 'spinge solo sopra i 190 km/h');
for (const x of [{ gas: 1, V: 80 }, { freno: 1 }])
  assert.ok(S({ ...x, dentro: true }).elettrico.g > 1.4 * S(x).elettrico.g, 'i fischi si sentono da dentro');
assert.ok(S({ V: 80 }).elettrico.f > S({ V: 40 }).elettrico.f * 1.9, 'la nota segue le ruote');
assert.equal(S({ V: 0, freno: 1 }).elettrico.g, 0, 'da fermi tace');
assert.ok(S({ spinta: 1 }).turbo.f > S({ spinta: 0.3 }).turbo.f);
assert.ok(
  S({ freno: 1, dentro: true }).elettrico.g > 1.4 * S({ gas: 1, dentro: true }).elettrico.g,
  'a bordo fischia di più frenando che a gas aperto'
);
// le registrazioni ci sono tutte, e l'anello si chiude senza scatti
for (const [serie, pezzi] of Object.values(MOTORI).flatMap(m => Object.entries(m.registrato ?? {}))) {
  for (const gas of [0, 1]) {
    const giri = pezzi.filter(p => p[1] === gas).map(p => p[0]);
    assert.ok(giri.length > 3 && giri.every((g, i) => !i || g > giri[i - 1]), serie + ': giri in ordine');
  }
  for (const [giri, gas, secondi] of pezzi) {
    assert.ok(Math.abs((secondi * giri) / 120 - Math.round((secondi * giri) / 120)) < 0.01, 'cicli interi');
    const f = new URL(
      `../public/binotto-gt/suoni/${serie}-${giri}-${gas ? 'gas' : 'via'}.mp3`,
      import.meta.url
    );
    assert.ok(statSync(f).size > 20000 && statSync(f).size < 45000, f.pathname);
  }
}
{
  const per = 100,
    d = Float32Array.from({ length: FS * 1.25 }, (_, i) => Math.sin((2 * Math.PI * i) / per)),
    a = chiudiAnello(d, per * 220, FS);
  assert.equal(a.length, per * 220);
  assert.ok(Math.abs(a[0] - a.at(-1)) < 0.08, 'si ripete senza scatti');
  assert.throws(() => chiudiAnello(d.slice(0, per * 221), per * 220, FS));
}
// la GT e le altre suonano come sempre
assert.deepEqual(
  Object.keys(MOTORI).filter(k => MOTORI[k].corsa),
  ['v6t', 'v12', 'v6t90', 'v8t']
);
console.log('PASS Binotto GT, suono delle hypercar: motore, ingranaggi, elettrico e turbo.');
