// Binotto GT, urti tra le auto (public/binotto-gt/contatti.js; docs/binotto-gt.md, «Urti tra le auto»): si toccano dove
// si toccano i modelli, si spingono secondo il peso, non si incastrano e nessuno va in testacoda per una sportellata.
import assert from 'node:assert/strict';
import { tocco, contatto, prevedi, nelMondo, nellAuto } from '../public/binotto-gt/contatti.js';
import { nuovaAuto, passo, PASSO } from '../public/binotto-gt/guida.js';
import {
  CLASSI,
  VEICOLI,
  ELENCO_VEICOLI,
  nomeVeicolo,
  veicoloEsiste,
  veloce
} from '../public/binotto-gt/veicoli.js';

assert.deepEqual(ELENCO_VEICOLI, [
  'gt',
  'muscle',
  'utilitaria',
  'berlina',
  'furgone',
  'f499',
  'valkyrie',
  'toyota',
  'genesis'
]);
assert.ok(veicoloEsiste('furgone') && !veicoloEsiste('toString') && !veicoloEsiste(3));
assert.equal(nomeVeicolo('nave'), 'Porsche GT3');
// il menu: ogni veicolo ha la sua categoria, se no non si potrebbe scegliere; la GT sta in quattro, tutte tranne le auto di serie, la Valkyrie anche nell'IMSA
assert.deepEqual(
  Object.values(CLASSI)
    .flatMap(c => c.auto)
    .sort(),
  [...ELENCO_VEICOLI, 'gt', 'gt', 'gt', 'valkyrie'].sort()
);
for (const c of ['gtworld', 'personale']) assert.deepEqual(CLASSI[c].auto, ['gt']);
assert.deepEqual(CLASSI.imsa.auto, ['valkyrie', 'gt']);
assert.deepEqual(
  ELENCO_VEICOLI.filter(veloce),
  ['f499', 'valkyrie', 'toyota', 'genesis'],
  'la GT nel WEC resta una GT'
);

const auto = (chi, x, z, h, u = 0) => nelMondo(Object.assign(nuovaAuto(x, z, h, VEICOLI[chi]), { u }));
const vicino = (a, b, quanto, che) => assert.ok(Math.abs(a - b) < quanto, `${che}: ${a} invece di ${b}`);

for (const chi of ELENCO_VEICOLI) {
  const { massa, sagoma } = VEICOLI[chi],
    lunga = sagoma.davanti + sagoma.dietro;
  // affiancate e in fila: si toccano solo alla misura del modello
  assert.equal(tocco(auto(chi, 0, 0, 0), auto(chi, sagoma.largo + 0.05, 0, 0)), null, chi + ' affiancata');
  assert.ok(tocco(auto(chi, 0, 0, 0), auto(chi, sagoma.largo - 0.05, 0, 0)));
  assert.equal(tocco(auto(chi, 0, 0, 0), auto(chi, 0, lunga + 0.05, 0)), null, chi + ' in fila');
  assert.ok(tocco(auto(chi, 0, 0, 0), auto(chi, 0, lunga - 0.05, 0)));

  // tamponamento a 40 e 30 m/s: chi sta dietro rallenta, chi sta davanti accelera, lo slancio totale resta
  const a = auto(chi, 0, 0, 0, 40),
    b = auto(chi, 0, lunga - 0.1, 0, 30);
  const f = contatto(a, b);
  vicino(f, 10, 1e-6, 'forza');
  vicino(a.vz + b.vz, 70, 1e-6, 'slancio');
  vicino(b.vz, 36, 1e-6, 'spinta in avanti');
  assert.equal(tocco(a, b), null, 'staccate');
  assert.equal(contatto(a, b), 0, 'una volta sola');
  assert.ok(Math.abs(a.r) < 1e-6 && massa > 0);

  // sportellata a 50 m/s con 3 m/s di lato: si spostano, poi la guida le tiene (niente testacoda)
  const c = auto(chi, 0, 0, 0, 50),
    d = auto(chi, sagoma.largo - 0.03, 1.2, 0, 50);
  c.vx = 3;
  assert.ok(contatto(c, d) > 2.5);
  assert.ok(d.vx > 0.5, "l'altra viene spinta via");
  const suolo = () => ({ presa: 1, rotola: 0.012, tipo: 'asfalto', i: 0 });
  for (const q of [c, d]) {
    nellAuto(q);
    assert.ok(Math.abs(q.r) <= 1.1 + 1e-9);
    let massimo = 0;
    for (let i = 0; i < 480; i++) {
      passo(q, { sterzo: 0, gas: 0.6, freno: 0, aiuti: { abs: true, trazione: true } }, suolo);
      massimo = Math.max(massimo, q.traverso);
    }
    assert.ok(massimo < 0.5, chi + ' di traverso ' + massimo);
    assert.ok(q.traverso < 0.05, chi + ' torna dritta');
  }
}
// pesi diversi: il furgone sposta l'utilitaria più di quanto venga spostato
{
  const a = auto('furgone', 0, 0, 0, 20),
    b = auto('utilitaria', 0, 4, 0, 10);
  contatto(a, b);
  assert.ok(b.vz - 10 > 20 - a.vz);
}
// andata e ritorno tra velocità dell'auto e del mondo
{
  const a = Object.assign(nuovaAuto(0, 0, 1.1), { u: 30, v: -4 });
  nellAuto(nelMondo(a));
  vicino(a.u, 30, 1e-9, 'u');
  vicino(a.v, -4, 1e-9, 'v');
}
// dov'è adesso un'auto lontana, dall'ultimo pacchetto di 0,2 secondi fa: in curva l'errore resta sotto mezzo metro
{
  const v = 40,
    r = 0.4,
    q = { t: 0, x: 0, z: 0, h: 0, vx: 0, vz: v, r },
    n = prevedi(q, 0.2),
    vero = [(v / r) * (1 - Math.cos(r * 0.2)), (v / r) * Math.sin(r * 0.2)];
  assert.ok(Math.hypot(n.x - vero[0], n.z - vero[1]) < 0.5);
  assert.deepEqual(prevedi(q, 5), prevedi(q, 0.5), 'oltre mezzo secondo non si indovina');
}
assert.equal(PASSO, 1 / 240);
console.log(
  'PASS Binotto GT, urti: misure dei modelli, spinte secondo il peso, niente incastri né testacoda.'
);
