// Binotto GT, fisica nuova in prova (docs/binotto-gt.md, «Fisica da pista»): tiene, scivola piano, si riprende, ma chi
// esagera si gira; pendenze e dossi si sentono.
import assert from 'node:assert/strict';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';
import { costruisciPista, fondo, localizza, partenza, urtaBarriere } from '../public/binotto-gt/pista.js';
import { pistaDa } from '../public/binotto-gt/circuiti.js';
import { nuovoGiro, aggiornaGiro } from '../public/binotto-gt/giro.js';
import { registraStridio, registraGhiaia, registraErba } from '../public/binotto-gt/motori.js';
import { nuovaAuto, passo, PASSO, pilota } from '../anteprima/_prova-gt-fisica.js';

const piano = () => ({ tipo: 'asfalto', presa: 1, rotola: 0.012, i: -1 });
const aiuti = { abs: true, trazione: 1 };
const auto = (u, marcia, guida = {}) => {
  const a = Object.assign(nuovaAuto(0, 0, 0, VEICOLI.gt), { u, marcia });
  for (const w of a.ruote) w.giro = u / a.def.raggio;
  Object.assign(a.guida, guida);
  return a;
};
const guida = (a, c, secondi, ogni, terra = piano) => {
  for (let i = 0; i < secondi / PASSO; i++) {
    passo(a, { sterzo: 0, gas: 0, freno: 0, aiuti, ...c }, terra);
    ogni?.(a, i * PASSO);
  }
  return a;
};

// scatto e frenata
let cento = 0,
  lungo = 0;
guida(auto(0, 1), { gas: 1 }, 8, (a, t) => (cento ||= a.u >= 100 / 3.6 ? t : 0));
assert.ok(cento > 3.3 && cento < 5, '0-100 in ' + cento.toFixed(1));
guida(auto(27.78, 4), { freno: 1 }, 4, a => (lungo = Math.max(lungo, a.z)));
assert.ok(lungo > 28 && lungo < 40, 'frenata da 100 in ' + lungo.toFixed(0));

// in curva a levetta piena resta composta e tiene circa 1 g
let a = guida(auto(25, 3), { sterzo: 1, gas: 0.3 }, 3);
assert.ok(a.traverso < 0.12 && Math.abs(a.r * a.u) > 8.5, 'curva: ' + a.traverso.toFixed(2));

// col gas pieno in curva: trazione piena in linea, leggera scoda piano, spenta va di traverso davvero
// (in seconda tenuta a mano: in terza la potenza non basta più a rompere la presa)
const scoda = trazione => {
  const c = { sterzo: 1, cambioAMano: true, aiuti: { abs: true, trazione } };
  let largo = 0;
  const x = guida(auto(16, 2), { ...c, gas: 0.3 }, 0.4);
  guida(x, { ...c, gas: 1 }, 2.1, y => (largo = Math.max(largo, y.traverso)));
  return largo;
};
const [spenta, leggera, piena] = [0, 1, 2].map(scoda);
assert.ok(
  piena < 0.08 && leggera > piena * 1.2 && leggera < 0.3 && spenta > 0.35,
  [spenta, leggera, piena].join(' ')
);

// freno a mano corto: con gli aiuti accesi si raddrizza da sola; insistendo ci si gira
const conAiuti = { contro: 1, stabile: 1, limite: 1 };
a = guida(auto(22, 3, conAiuti), { sterzo: 1, manoFreno: true }, 0.5);
let punta = 0;
guida(a, {}, 3, x => (punta = Math.max(punta, x.traverso)));
assert.ok(punta > 0.3 && punta < 1 && a.traverso < 0.05, 'si riprende da ' + punta.toFixed(2));
let girata = false;
guida(auto(22, 3), { sterzo: 1, manoFreno: true }, 3, x => (girata ||= x.u < 0));
assert.ok(girata, 'tenendo il freno a mano ci si gira');

// trail braking: un po' di freno portato in curva la chiude di più e l'auto resta composta; troppo freno a sterzo pieno
// fa perdere il dietro, ma mollando il freno in tempo si riprende. Dritti la frenata non cambia
const entra = (freno, trail = 1) => {
  const x = auto(45, 4, { trail });
  let scivola = 0;
  guida(x, { sterzo: 0.8, freno }, 1.2, y => (scivola = Math.max(scivola, y.traverso)));
  return { gira: Math.abs(x.h), scivola };
};
assert.ok(entra(0.25).gira > entra(0.25, 0).gira * 1.06, 'il freno in curva fa girare di più');
assert.ok(entra(0.25).gira > entra(0).gira * 1.12 && entra(0.25).scivola < 0.25, 'e l’auto resta composta');
assert.ok(
  entra(1).scivola > 0.35 && entra(1).scivola > entra(1, 0).scivola * 1.2,
  'esagerando si perde il dietro ' + entra(1).scivola + ' ' + entra(1, 0).scivola
);
a = guida(auto(45, 4), { sterzo: 0.9, freno: 0.9 }, 0.45);
guida(a, { sterzo: -0.3 }, 0.4);
guida(a, {}, 1.8);
assert.ok(a.u > 0 && a.traverso < 0.1, 'mollando in tempo si riprende: ' + a.traverso.toFixed(2));
const frena = trail => guida(auto(40, 4, { trail }), { freno: 0.8 }, 1.5).z;
assert.ok(Math.abs(frena(1) - frena(0)) < 0.01, 'dritti la frenata è uguale');

// a sterzo dritto si frena dritti: niente parte preferita (tirava sempre a destra), e a destra e a sinistra è uguale
a = guida(auto(70, 6), { freno: 1 }, 3);
assert.ok(Math.abs(a.h) < 1e-6 && Math.abs(a.x) < 1e-4, 'staccata dritta');
const [sin, des] = [0.2, -0.2].map(sterzo => guida(auto(60, 5), { freno: 0.9, sterzo }, 1.5));
assert.ok(Math.abs(sin.h + des.h) < 1e-6, 'destra e sinistra uguali');

// fuori pista: si frena più lunghi e si gira meno; la ghiaia ferma l'auto
const su = tipo => () => ({
  tipo,
  presa: tipo === 'asfalto' ? 1 : 0.55,
  rotola: tipo === 'asfalto' ? 0.012 : 0.09,
  i: -1
});
const [asfalto, erba, ghiaia] = ['asfalto', 'erba', 'ghiaia'].map(t => ({
  frena: guida(auto(39, 4), { freno: 1 }, 2, null, su(t)).u,
  gira: Math.abs(guida(auto(30, 3), { sterzo: 0.5 }, 1.5, null, su(t)).h),
  corre: guida(auto(39, 4), {}, 3, null, su(t)).u
}));
assert.ok(erba.frena > asfalto.frena + 10 && erba.gira < asfalto.gira * 0.6, 'erba scivolosa');
assert.ok(ghiaia.corre < erba.corre - 4, 'la ghiaia frena');
a = guida(auto(30, 3), {}, 1, null, su('erba'));
assert.ok(
  a.ruote[0].sporca > 0.9 && guida(a, { gas: 0.5 }, 6).ruote[0].sporca < 0.05,
  'gomme sporche, poi pulite'
);
for (const suono of [registraStridio(790, 22050), registraGhiaia(22050), registraErba(22050)])
  assert.ok(
    suono.every(y => Number.isFinite(y) && Math.abs(y) < 1) && Math.abs(suono[0] - suono.at(-1)) < 0.2
  );

// dossi e salite
const strada = (pend, dosso) => () => ({ ...piano(), p: { pend, dosso, tx: 0, tz: 1 } });
const peso = dosso => {
  const x = guida(auto(40, 4), { gas: 0.3 }, 1, null, strada(0, dosso));
  return x.ruote.reduce((s, w) => s + w.carico, 0);
};
assert.ok(peso(-0.003) < peso(0) * 0.8 && peso(0.003) > peso(0) * 1.2, 'dosso leggero, avvallamento pesante');
const salita = p => guida(auto(30, 3), { gas: 1 }, 3, null, strada(p, 0)).u;
assert.ok(salita(0.1) < salita(0) - 1 && salita(-0.1) > salita(0) + 1, 'salita e discesa');

// un giro intero senza urti
for (const pista of [costruisciPista(), pistaDa('spa')]) {
  const via = partenza(pista),
    g = nuovoGiro(pista);
  const a = nuovaAuto(via.x, via.z, via.h, VEICOLI.gt);
  a.indice = via.indice;
  Object.assign(a.guida, conAiuti); // il pilota automatico non sa controsterzare
  let giro = null;
  for (let s = 0; s < 260 && !giro; s += PASSO) {
    passo(a, { ...pilota(pista, a, localizza), aiuti: { abs: true, trazione: 2 } }, (x, z, i) =>
      fondo(pista, x, z, i)
    );
    assert.ok(urtaBarriere(pista, a) < 0.5, 'niente urti');
    giro = aggiornaGiro(g, localizza(pista, a.x, a.z, a.indice).s, PASSO).find(e => e.tipo === 'giro');
  }
  assert.ok(giro, 'finisce il giro');
}
console.log('PASS Binotto GT, fisica da pista: curva, scodata, testacoda, dossi e un giro anche a Spa.');
