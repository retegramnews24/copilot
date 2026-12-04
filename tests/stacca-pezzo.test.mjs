// Prova di scripts/stacca-pezzo.mjs (docs/analisi-fable.md, area 15, proposta 15.6) su un piccolo file finto: cosa
// riceve e cosa restituisce il pezzo, e i casi in cui lo strumento deve fermarsi senza toccare niente.
import assert from 'node:assert/strict';
import { parse } from 'espree';
import { stacca } from '../scripts/stacca-pezzo.mjs';

const file = righe => righe.join('\n');
const valido = testo => parse(testo, { ecmaVersion: 'latest', sourceType: 'module' });

// righe 6-9: il pezzo da staccare
const base = file([
  "import { aiuto } from './aiuto.js?v=1';", // 1
  'function costruisci(app) {', // 2
  '  const scena = { n: 0 };', // 3
  '  let vicino = null;', // 4
  '  let attivo = false;', // 5
  '  const fermo = 3;', // 6
  '  let conta = 0;', // 7
  '  function saluta() { conta++; return aiuto(scena, fermo) + vicino; }', // 8
  '  attivo = true;', // 9
  '  const altri = [app].map(kit => kit.nome);', // 10: un «kit» fuori dal pezzo non dà fastidio
  '  saluta();', // 11
  '  vicino = app.nome;', // 12
  '  return { saluta, leggi: () => conta, attivo, altri };', // 13
  '}' // 14
]);

const out = stacca(base, 6, 9, 'buildPezzo', 'pezzo', 'costruisci');
assert.equal(out.problems, undefined, 'il caso semplice si deve staccare');
// quello che non cambia passa fermo; quello che cambia dopo, o che il pezzo riassegna, passa con get (e set)
assert.deepEqual(out.needs, ['scena']);
assert.deepEqual(out.liveNeeds, ['attivo', 'vicino']);
// la function esce ferma; la variabile che la function cambia esce con get e set e fuori diventa pezzo.conta
assert.deepEqual(out.returns, ['saluta']);
assert.deepEqual(out.liveReturns, ['conta']);
assert.deepEqual(out.imports, ['aiuto']);
assert.match(out.moduleText, /^import \{ aiuto \} from '\.\/aiuto\.js\?v=1';/);
assert.match(out.moduleText, /export function buildPezzo\(kit\) \{\n {2}const \{ scena \} = kit;/);
assert.match(out.moduleText, /kit\.attivo = true;/);
assert.match(out.moduleText, /aiuto\(scena, fermo\) \+ kit\.vicino/);
assert.match(
  out.moduleText,
  /return \{ saluta, get conta\(\) \{ return conta; \}, set conta\(v\) \{ conta = v; \} \};/
);
assert.match(
  out.text,
  /const pezzo = buildPezzo\(\{ scena, get attivo\(\) \{ return attivo; \}, set attivo\(v\) \{ attivo = v; \}, get vicino\(\) \{ return vicino; \}, set vicino\(v\) \{ vicino = v; \} \}\);\n {2}const \{ saluta \} = pezzo;/
);
assert.match(out.text, /leggi: \(\) => pezzo\.conta/);
assert.doesNotMatch(out.text, /const fermo/, 'il pezzo non resta anche nel file di partenza');
valido(out.moduleText);
valido(out.text);
// una function restituita non vale più «dappertutto»: lo strumento lo dice
assert.equal(out.warnings.length, 1);
assert.match(out.warnings[0], /saluta è una function restituita dal pezzo/);

const fermato = (testo, da, a, motivo) => {
  const esito = stacca(testo, da, a, 'buildPezzo', 'pezzo', 'costruisci');
  assert.ok(esito.problems, 'doveva fermarsi: ' + motivo);
  assert.ok(
    esito.problems.some(p => motivo.test(p)),
    `motivo atteso ${motivo}, trovati: ${esito.problems.join(' | ')}`
  );
  assert.equal(esito.text, undefined, 'fermandosi non restituisce un file cambiato');
};
const con = (riga, nuova) => {
  const righe = base.split('\n');
  righe[riga - 1] = nuova;
  return righe.join('\n');
};

// un «return» del contenitore dentro il pezzo uscirebbe dal pezzo, non dal contenitore
fermato(con(9, '  if (!app) return null;'), 6, 9, /return dentro il pezzo \(riga 9\)/);
// un altro «kit» dentro una funzione del pezzo: «kit.nome» leggerebbe quello sbagliato
fermato(con(9, '  attivo = [app].some(kit => kit.nome);'), 6, 9, /il nome kit è già usato/);
// il nome dell'oggetto del pezzo già usato da qualche parte nel file, anche dentro una funzione
fermato(con(11, '  [1].forEach(pezzo => saluta(pezzo));'), 6, 9, /il nome pezzo è già usato nel file/);
// una function del pezzo chiamata direttamente prima del pezzo
fermato(con(5, '  let attivo = saluta();'), 6, 9, /saluta usato prima del pezzo \(riga 5\)/);
// il taglio a metà di un'istruzione
fermato(
  file(['function costruisci(app) {', '  const scena = {', '    n: 0', '  };', '  return scena;', '}']),
  2,
  3,
  /istruzione a cavallo del taglio/
);
// nessuna istruzione nelle righe date
fermato(base, 14, 14, /nessuna istruzione nel pezzo/);

console.log(
  'PASS stacca-pezzo: riceve e restituisce giusto, avvisa per le function, si ferma su return, kit interno, nome già usato, uso prima del pezzo e taglio a metà.'
);
