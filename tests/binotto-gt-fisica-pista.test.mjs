// Binotto GT, fisica della GT (docs/binotto-gt.md, «Fisica da pista»): tiene, scivola piano, si riprende, ma chi
// esagera si gira; pendenze e dossi si sentono.
import assert from 'node:assert/strict';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';
import { costruisciPista, fondo, localizza, partenza } from '../public/binotto-gt/pista.js';
import { pistaDa } from '../public/binotto-gt/circuiti.js';
import { nuovoGiro, aggiornaGiro } from '../public/binotto-gt/giro.js';
import { registraStridio, registraGhiaia, registraErba } from '../public/binotto-gt/motori.js';
import { urtaMuri } from '../public/binotto-gt/urti-pista.js';
import { nuovaAuto, passo, PASSO, pilota } from '../public/binotto-gt/fisica-pista.js';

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
// (coi valori con cui il proprietario l'ha approvato: scodando di più il dietro si muove anche qui)
const APPROVATO = { presa: 1.2, coda: 1, limite: 1.4, motore: 1 };
const entra = (freno, trail = 1) => {
  const x = auto(45, 4, { ...APPROVATO, trail });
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
a = guida(auto(45, 4, APPROVATO), { sterzo: 0.9, freno: 0.9 }, 0.45);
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
  frena: guida(auto(39, 4, { ...APPROVATO, fuori: 1 }), { freno: 1 }, 2, null, su(t)).u,
  gira: Math.abs(guida(auto(30, 3, { ...APPROVATO, fuori: 1 }), { sterzo: 0.5 }, 1.5, null, su(t)).h),
  corre: guida(auto(39, 4, { ...APPROVATO, fuori: 1 }), {}, 3, null, su(t)).u
}));
assert.ok(erba.frena > asfalto.frena + 10 && erba.gira < asfalto.gira * 0.6, 'erba scivolosa');
assert.ok(ghiaia.corre < erba.corre - 4, 'la ghiaia frena');
// da fermi si riparte, anche senza controllo di trazione
for (const tipo of ['erba', 'ghiaia'])
  for (const trazione of [0, 1]) {
    let venti = 0;
    guida(
      auto(0, 1),
      { gas: 1, aiuti: { abs: true, trazione } },
      4,
      (x, t) => (venti ||= x.u > 20 / 3.6 ? t : 0),
      su(tipo)
    );
    assert.ok(venti > 1 && venti < 2, `${tipo}, 0-20 in ${venti.toFixed(1)}`);
  }
// le gomme si sporcano e si puliscono piano: il grosso tra 100 e 200 metri, il resto entro 400
for (const tipo of ['erba', 'ghiaia']) {
  a = guida(auto(30, 3), {}, 1, null, su(tipo));
  assert.ok(a.ruote[0].sporca > 0.95 && a.ruote[0].sassi > 0.6 === (tipo === 'ghiaia'), 'gomme sporche');
  const da = a.z,
    metri = {};
  guida(a, { gas: 0.4 }, 16, x => {
    for (const m of [100, 200, 300, 400]) if (x.z - da >= m) metri[m] ??= x.ruote[0].sporca;
  });
  assert.ok(
    metri[100] > 0.8 && metri[200] > 0.25 && metri[200] < 0.35 && metri[300] > 0.1 && metri[400] < 0.02,
    'gomme che si puliscono: ' + JSON.stringify(metri)
  );
}
for (const suono of [registraStridio(660, 22050), registraGhiaia(22050), registraErba(22050)])
  assert.ok(
    suono.every(y => Number.isFinite(y) && Math.abs(y) < 1) && Math.abs(suono[0] - suono.at(-1)) < 0.2
  );

// slittando sul posto le gomme dietro si puliscono anche senza fare strada, quelle davanti molto meno
a = nuovaAuto(0, 0, 0, VEICOLI.gt);
for (const w of a.ruote) w.sporca = 1;
guida(a, { gas: 1, aiuti: { abs: true, trazione: 0 }, cambioAMano: true }, 3);
assert.ok(
  a.ruote[2].sporca < 0.3 && a.ruote[0].sporca > 0.9 && a.z < 40,
  `slittando si puliscono: ${a.ruote[2].sporca} ${a.ruote[0].sporca} in ${a.z} m`
);

// burnout: da fermo, freno e gas insieme bloccano davanti e fanno slittare dietro, col cambio a mano o automatico; dietro si
// pulisce in un paio di secondi. Lasciando il freno si parte. In corsa freno e gas insieme non lo fanno partire
for (const cambioAMano of [true, false]) {
  a = nuovaAuto(0, 0, 0, VEICOLI.gt);
  for (const w of a.ruote) w.sporca = 1;
  guida(a, { gas: 1, freno: 1, cambioAMano }, 2.5);
  assert.ok(a.burnout && a.ruote[0].giro === 0 && a.ruote[2].giro * a.def.raggio > 15, 'burnout');
  assert.ok(Math.hypot(a.x, a.z) < 0.6 && a.ruote[2].sporca < 0.05 && a.ruote[0].sporca > 0.95, 'sta ferma');
  assert.ok(guida(a, { gas: 1, cambioAMano }, 2).u > 8, 'e poi parte');
}
guida(auto(40, 4), { gas: 1, freno: 0.6 }, 1, x => assert.ok(!x.burnout, 'in corsa niente burnout'));
// e parte da qualunque marcia fosse rimasta dentro, coi cursori della fisica al minimo e al massimo
for (const marcia of [-1, 2, 4, 6])
  for (const coda of [0.5, 1.6]) {
    a = guida(auto(0, marcia, { coda, motore: 0.6 }), { gas: 1, freno: 1, cambioAMano: true }, 2);
    assert.ok(
      a.burnout && a.marcia === 1 && a.ruote[2].giro * a.def.raggio > 15,
      `burnout dalla marcia ${marcia}`
    );
  }

// folle tra retro e prima, a mano e col cambio automatico; dalla prima si toglie solo quasi fermi
for (const cambioAMano of [true, false]) {
  a = nuovaAuto(0, 0, 0, VEICOLI.gt);
  const dopo = verso => {
    a.chiesta = verso;
    return guida(a, { cambioAMano }, 0.3).marcia;
  };
  assert.deepEqual([dopo(-1), dopo(-1)], [0, -1], 'prima, folle, retro');
  if (cambioAMano) assert.deepEqual([dopo(1), dopo(1), dopo(1)], [0, 1, 2], 'retro, folle, prima, seconda');
  a = auto(12, 1);
  a.chiesta = -1;
  assert.notEqual(guida(a, { cambioAMano }, 0.2).marcia, 0, 'in corsa la folle non entra');
}
// in folle l'auto non spinge, anche col freno tirato, e gas a fondo il motore batte sul limitatore dei 9.250 giri
a = Object.assign(nuovaAuto(0, 0, 0, VEICOLI.gt), { marcia: 0 });
let tempo = 0,
  tagli = 0,
  acceso = true,
  alto = 0,
  basso = 1e9;
guida(a, { gas: 1 }, 2, (x, t) => {
  if (x.giri > 9240) tempo ||= t;
  if (t > 1) {
    if (acceso && x.taglio0) tagli++;
    ((alto = Math.max(alto, x.giri)), (basso = Math.min(basso, x.giri)));
  }
  acceso = !x.taglio0;
});
assert.ok(a.marcia === 0 && Math.abs(a.z) < 0.01 && !a.burnout, 'in folle sta ferma');
assert.ok(tempo > 0.3 && tempo < 0.8, 'sale in ' + tempo);
assert.ok(tagli >= 15 && tagli <= 25, tagli + ' tagli al secondo');
assert.ok(alto < 9400 && basso > 8900 && basso < 9200, `rimbalza tra ${basso} e ${alto}`);
assert.ok(guida(a, {}, 3).giri < 1100 && a.limita === 0, 'lasciando il gas torna al minimo');
guida(a, { gas: 1, freno: 1, cambioAMano: true }, 1);
assert.ok(a.marcia === 0 && !a.burnout && a.giri > 8900, 'freno e gas in folle: niente burnout');
// tenendo la seconda oltre i giri la velocità si ferma lì
a = guida(auto(20, 2), { gas: 1, cambioAMano: true }, 6);
const massima = (9250 / 60) * 2 * Math.PI * (a.def.raggio / (a.def.rapporti[1] * a.def.finale));
assert.ok(Math.abs(a.u - massima) < 1 && a.limita > 0, `seconda a ${a.u} su ${massima}`);

// una ruota davanti sull'erba porta l'auto da quella parte; quella dietro all'esterno, in curva, la fa girare
const ruote = quali => {
  let k = 0; // la prima domanda è sotto il centro dell'auto, poi le quattro ruote
  return () => (quali.includes((k++ % 5) - 1) ? su('erba')() : piano());
};
const tira = quali => guida(auto(45, 4), { gas: 0.5 }, 1.5, null, ruote(quali)).x;
assert.ok(tira([0]) > 1.2 && Math.abs(tira([0]) + tira([1])) < 1.5 && tira([1]) < -1.2, 'tira fuori');
assert.ok(Math.abs(tira([0, 1])) < 1, 'con tutte e due davanti non tira di lato');
const dietro = quali => {
  let largo = 0;
  guida(
    auto(33, 3),
    { sterzo: 0.5, gas: 0.5 },
    1.5,
    x => (largo = Math.max(largo, x.traverso)),
    ruote(quali)
  );
  return largo;
};
assert.ok(dietro([3]) > 0.5 && dietro([]) < 0.15, 'dietro si perde');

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
for (const pista of [costruisciPista(), pistaDa('spa'), pistaDa('lemans')]) {
  const via = partenza(pista),
    g = nuovoGiro(pista);
  const a = nuovaAuto(via.x, via.z, via.h, VEICOLI.gt);
  a.indice = via.indice;
  Object.assign(a.guida, conAiuti); // il pilota automatico non sa controsterzare
  let giro = null;
  for (let s = 0; s < 420 && !giro; s += PASSO) {
    passo(a, { ...pilota(pista, a, localizza), aiuti: { abs: true, trazione: 2 } }, (x, z, i) =>
      fondo(pista, x, z, i)
    );
    assert.ok(!urtaMuri(pista, a), 'niente urti');
    giro = aggiornaGiro(g, localizza(pista, a.x, a.z, a.indice).s, PASSO).find(e => e.tipo === 'giro');
  }
  assert.ok(giro, 'finisce il giro');
}
// la Ferrari 499P: come le vere, un giro il 10-12% più veloce della GT (misurato con la linea ideale; qui il pilota
// automatico, che è prudente), si guida senza andare di traverso e sul dritto passa i 320 km/h
{
  const ferrari = () => nuovaAuto(0, 0, 0, VEICOLI.f499, 'f499');
  const lancio = (chi, s) => guida(nuovaAuto(0, 0, 0, VEICOLI[chi], chi), { gas: 1 }, s, null, piano).u * 3.6;
  const punta = lancio('f499', 45);
  assert.ok(punta > 320 && punta < 345, 'punta: ' + punta.toFixed(0));
  assert.ok(lancio('f499', 10) > lancio('gt', 10) + 25, 'accelera molto di più');
  // partendo a tavoletta i giri salgono sempre: il controllo di trazione non li fa ondeggiare
  let prima = 0;
  const parte = ferrari();
  guida(parte, { gas: 1 }, 6, (a, t) => {
    if (t < 1 || a.marcia !== 1 || a.cambio > 0) return;
    assert.ok(a.giri > prima - 3, 'i giri tornano indietro');
    prima = a.giri;
  });
  // frena più forte della GT, sull'asfalto e fuori pista; sull'erba e con le gomme sporche perde presa come lei
  const lanciata = (chi, v) => {
    const x = Object.assign(nuovaAuto(0, 0, 0, VEICOLI[chi], chi), { u: v / 3.6, marcia: 5 });
    for (const w of x.ruote) w.giro = x.u / x.def.raggio;
    return x;
  };
  const molle = tipo => () => ({ tipo, presa: 0.55, rotola: 0.09, i: -1 });
  const metri = (chi, terra) => {
    const x = lanciata(chi, 200);
    for (let s = 0; s < 14 && x.u > 0.5; s += PASSO) passo(x, { sterzo: 0, gas: 0, freno: 1, aiuti }, terra);
    return x.z;
  };
  const [f0, g0] = ['f499', 'gt'].map(chi => metri(chi, piano));
  assert.ok(f0 < g0 * 0.9, 'frenata: ' + f0 + ' contro ' + g0);
  for (const tipo of ['erba', 'ghiaia']) {
    assert.ok(metri('f499', molle(tipo)) > f0 * 1.6, tipo + ': si allunga');
    const x = guida(lanciata('f499', 150), { gas: 0.2 }, 1, null, molle(tipo));
    assert.ok(
      x.ruote.every(w => w.sporca > 0.9),
      tipo + ': gomme sporche'
    );
    let strada = 0;
    guida(x, { gas: 0.4 }, 12, y => (strada ||= y.ruote[2].sporca < 0.05 ? y.z : 0), piano);
    assert.ok(strada > 200 && strada < 600, 'si puliscono per strada: ' + strada);
  }
  // il motore elettrico davanti spinge solo sopra i 190 km/h: sotto, in piena accelerazione, davanti le ruote non pattinano
  const D = ferrari().def;
  assert.ok(D.ibrido.da * 3.6 >= 190 && D.ibrido.quota <= 0.4);
  const spa = pistaDa('spa'),
    tempi = ['gt', 'f499'].map(chi => {
      const via = partenza(spa),
        g = nuovoGiro(spa),
        a = nuovaAuto(via.x, via.z, via.h, VEICOLI[chi], chi);
      a.indice = via.indice;
      Object.assign(a.guida, conAiuti);
      let giro = null;
      for (let s = 0; s < 420 && !giro; s += PASSO) {
        passo(a, { ...pilota(spa, a, localizza), aiuti: { abs: true, trazione: 2 } }, (x, z, i) =>
          fondo(spa, x, z, i)
        );
        assert.ok(!urtaMuri(spa, a), chi + ': niente urti');
        assert.ok(chi === 'gt' || a.traverso < 0.3, 'la Ferrari non va di traverso');
        giro = aggiornaGiro(g, localizza(spa, a.x, a.z, a.indice).s, PASSO).find(e => e.tipo === 'giro');
      }
      return giro.tempo;
    });
  assert.ok(tempi[1] < tempi[0] * 0.95, 'più veloce anche col pilota prudente: ' + tempi);
}
// la Aston Martin Valkyrie, V12 senza ibrido, e la Toyota TR010, ibrida, e la Genesis, che spinge solo dietro: sul dritto quasi come la Ferrari; i giri non tornano indietro
for (const chi of ['valkyrie', 'toyota', 'genesis']) {
  const nuova = chi => nuovaAuto(0, 0, 0, VEICOLI[chi], chi);
  const lancio = (chi, s) => guida(nuova(chi), { gas: 1 }, s, null, piano).u * 3.6;
  assert.equal(!!nuova(chi).def.ibrido?.quota, chi === 'toyota', 'motore elettrico davanti');
  const punta = lancio(chi, 45);
  assert.ok(punta > 320 && punta < 345, 'punta: ' + punta.toFixed(0));
  assert.ok(Math.abs(lancio(chi, 10) - lancio('f499', 10)) < 15, 'accelera quasi come la Ferrari');
  let prima = 0;
  guida(nuova(chi), { gas: 1 }, 6, (a, t) => {
    if (t < 1 || a.marcia !== 1 || a.cambio > 0) return;
    assert.ok(a.giri > prima - 3, 'i giri tornano indietro');
    prima = a.giri;
  });
}
console.log(
  'PASS Binotto GT, fisica da pista: curva, scodata, testacoda, dossi, un giro anche a Spa e a Le Mans, Ferrari 499P, Valkyrie, Toyota, Genesis.'
);
