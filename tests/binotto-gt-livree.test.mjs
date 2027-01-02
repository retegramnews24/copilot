// Binotto GT, le livree della GT e delle hypercar: l'elenco della GT è quello di Blender, i file ci sono e pesano il giusto.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  LIVREA_BASE,
  LIVREE,
  LIVREE_DI,
  autoDiLivrea,
  chiCorre,
  disegnoLivrea,
  fotoGrande,
  fotoLivrea,
  livreaBase,
  livreaDa,
  livreaEsiste,
  livreeDi,
  numeriDi,
  schedeDi,
  sottoLivrea,
  squadreDi
} from '../public/binotto-gt/livree.js';

const gioco = new URL('../public/binotto-gt/', import.meta.url);
const blender = readFileSync(new URL('../blender/gt_livree.py', import.meta.url), 'utf8').replace(
  /\r\n/g,
  '\n'
);
const elenco = blender.slice(blender.indexOf('\nLIVREE = {'));
const nomi = [...elenco.slice(0, elenco.indexOf('\n}\n')).matchAll(/^ {4}'(\w+)': \{$/gm)].map(m => m[1]);
// due auto per livrea, coi numeri scritti nei disegni (NUMERI in gt_livree.py)
const numeri = blender.slice(blender.indexOf('\nNUMERI = {'));
const coppie = [...numeri.slice(0, numeri.indexOf('\n}\n')).matchAll(/'(\w+)': \('(\d+)', '(\d+)'\)/g)];
// le squadre vere della stagione 2026 stanno in un file a parte: nome, titolo, numero, secondo numero
const gare = readFileSync(new URL('../blender/gt_livree_gare.py', import.meta.url), 'utf8');
for (const m of gare.matchAll(/\('(\w+)', '(?:[^'\\]|\\.)+', '(\d+)', '(\d+)', \(/g)) {
  nomi.push(m[1]);
  coppie.push(m);
}
assert.equal(nomi.length, 34);
assert.deepEqual(
  coppie.map(m => m[1]),
  nomi
);
assert.deepEqual(
  LIVREE.map(l => [l.id, l.numero]),
  coppie.flatMap(([, id, a, b]) => [
    [id, +a],
    [`${id}-${b}`, +b]
  ])
);
assert.equal(LIVREE[0].id, LIVREA_BASE);
for (const { id } of Object.values(LIVREE_DI).flat()) {
  for (const [file, tetto] of [
    [fotoLivrea(id), 0.02],
    [fotoGrande(id), 0.05],
    [disegnoLivrea(id, false), 1.6],
    [disegnoLivrea(id, true), 0.55]
  ]) {
    const u = new URL(file, gioco);
    assert.ok(existsSync(u), 'manca ' + file);
    const mb = statSync(u).size / 1e6;
    assert.ok(mb <= tetto, `${file}: ${mb.toFixed(2)} MB, tetto ${tetto}`);
  }
}
// un nome sconosciuto (app vecchia, memoria rovinata) è la menta
assert.ok(livreaEsiste('seb') && !livreaEsiste('__proto__') && !livreaEsiste(null));
assert.equal(livreaDa('chissà').id, LIVREA_BASE);
// ogni livrea è di un'auto sola, e con quelle di un'altra auto si ha la prima della propria
const tutte = Object.values(LIVREE_DI).flat();
assert.equal(new Set(tutte.map(l => l.id)).size, tutte.length);
// un numero vero può tornare in un'altra categoria, mai nella stessa
const numeriIn = tutte.map(l => `${l.classe ?? 'wec'} ${l.numero}`);
assert.equal(new Set(numeriIn).size, tutte.length, 'due auto con lo stesso numero nella stessa categoria');
// nel menu si legge la squadra, mai il colore
for (const { id, coppia, squadra, gara } of tutte) {
  assert.ok(squadra, id);
  if (autoDiLivrea(id) === 'gt' && coppia !== 'seb') assert.match(gara, / 20\d\d$/, id); // la gara e l'anno
  assert.doesNotMatch(squadra ?? '', /menta|azzurr|argento|ner[ao]|aranci|giall|viola|ross|verde/i);
}
// nel menu: squadra, poi le sue livree con l'anno; la Seb è nostra e sta da sola in Personale
const squadreIn = c =>
  squadreDi(LIVREE.filter(l => l.classe === c).map(l => l.id)).map(([s, L]) => [s, L.length / 2]);
assert.deepEqual(squadreIn('gtworld'), [
  ['Lionspeed GP', 2],
  ['Absolute Racing', 1],
  ['Mühlner Motorsport', 1],
  ['Boutsen VDS', 2],
  ['Car Collection Motorsport', 1],
  ['Pure Rxcing', 1],
  ['Schumacher CLRT', 1],
  ['Razoon – more than racing', 1],
  ['Dinamic GT', 1],
  ['Tsunami RT', 1],
  ['High Class Racing', 2],
  ['Herberth Motorsport', 1],
  ['Ziggo Sport – Tempesta Racing', 1],
  ['Rutronik Racing', 1]
]);
assert.deepEqual(squadreIn('imsa'), [
  ['Manthey', 3],
  ['AO Racing', 2],
  ['Wright Motorsports', 1],
  ['Mühlner Motorsport', 1],
  ['RS1', 1]
]);
assert.deepEqual(squadreIn('personale'), [['Scuderia Binotto', 1]]);
assert.deepEqual(squadreIn('wec'), [
  ['Manthey', 4],
  ['Iron Dames', 1],
  ['Team Project 1', 2],
  ['Prospeed Competition', 1]
]);
assert.equal(sottoLivrea(livreaDa('rossa')), 'Macao 2024');
assert.equal(sottoLivrea(livreaDa('seb')), 'Scuderia Binotto');
assert.equal(chiCorre(livreaDa('rossa-26')), 'Absolute Racing 26');
assert.equal(chiCorre(livreaDa('seb')), 'Scuderia Binotto 5');
// due numeri per livrea; la Ferrari gialla corre da sola
for (const { id } of tutte) {
  const n = numeriDi(id).map(l => l.id);
  assert.ok(n.includes(id) && n.length === (id === 'f499-83' ? 1 : 2), id + ': ' + n);
}
assert.deepEqual(
  livreeDi('f499').map(l => l.numero),
  [51, 50, 83]
);
assert.deepEqual(
  livreeDi('valkyrie').map(l => l.numero),
  ['007', '009', 23, 24]
);
assert.equal(sottoLivrea(livreaDa('valkyrie-23')), 'IMSA 2026');
assert.deepEqual(
  livreeDi('toyota').map(l => l.numero),
  [7, 8]
);
assert.deepEqual(
  livreeDi('genesis').map(l => l.numero),
  [17, 19]
);
assert.equal(livreaDa('f499-51', 'valkyrie').id, 'valkyrie-007');
assert.equal(autoDiLivrea('f499-83'), 'f499');
assert.equal(autoDiLivrea('valkyrie-009'), 'valkyrie');
assert.ok(
  livreaEsiste('f499-83', 'f499') && !livreaEsiste('f499-83', 'gt') && !livreaEsiste('menta', 'f499')
);
assert.equal(livreaDa('menta', 'f499').id, 'f499-51');
assert.equal(livreaBase('f499'), 'f499-51');
assert.deepEqual([livreeDi('muscle'), livreeDi('toString'), livreeDi(null)], [[], [], []]);
// in corsa ogni numero è di un pilota solo: con la GT otto piloti ci stanno sempre
assert.ok(livreeDi('gt').length >= 8);
// nel menu la 51 e la 50 stanno insieme, la gialla da sola
assert.deepEqual(
  schedeDi('f499').map(s => s.livree),
  [['f499-51', 'f499-50'], ['f499-83']]
);
assert.deepEqual(
  schedeDi('valkyrie').map(s => s.livree),
  [
    ['valkyrie-007', 'valkyrie-009'],
    ['valkyrie-23', 'valkyrie-24']
  ]
);
assert.deepEqual(
  schedeDi('toyota').map(s => s.livree),
  [['toyota-7', 'toyota-8']]
);
assert.deepEqual(
  schedeDi('genesis').map(s => s.livree),
  [['genesis-17', 'genesis-19']]
);
// la Porsche: nel WEC le livree che hanno corso lì o a Le Mans, nell'IMSA quelle americane, in Personale la nostra, nel GT World le altre
const [mondo, wec, imsa, nostra] = ['gtworld', 'wec', 'imsa', 'personale'].map(c =>
  schedeDi('gt').filter(s => s.classe === c)
);
const delWec = l => /^(WEC|Le Mans) /.test(l.gara ?? '');
const americana = l => /^(Petit Le Mans|IMSA) /.test(l.gara ?? '');
assert.deepEqual(
  [wec, imsa, nostra, mondo].map(S => S.map(s => s.livree)),
  [delWec, americana, l => !l.gara, l => l.gara && !delWec(l) && !americana(l)].map(f => [
    LIVREE.filter(f).map(l => l.id)
  ])
);
assert.deepEqual(schedeDi('muscle'), [{ livree: [] }]);
console.log('PASS Binotto GT, livree: ' + tutte.length + ', file e pesi a posto.');
