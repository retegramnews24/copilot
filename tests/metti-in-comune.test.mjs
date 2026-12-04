// Prova di scripts/metti-in-comune.mjs (docs/analisi-fable.md, area 15, proposta 15.6) su una piccola cartella finta.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { mettiInComune, stessoCodice } from '../scripts/metti-in-comune.mjs';

// Uguali a parte spazi, a capo e commenti; diversi se cambia qualcosa dentro una scritta.
assert.ok(stessoCodice('const a = b+1; // nota', 'const a =\n  b + 1;'));
assert.ok(!stessoCodice("const a = 'in onda';", "const a = 'inonda';"));
assert.ok(!stessoCodice('const a = `x y`;', 'const a = `xy`;'));
assert.ok(!stessoCodice('const a = b + 1;', 'const a = b + 2;'));

const root = mkdtempSync(join(tmpdir(), 'comune-'));
const put = (file, text) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
};
const get = file => readFileSync(join(root, file), 'utf8');
const UNO =
  "import { base } from '../lib/base.js?v=1';\nfunction tono(f) {\n  return base(f) + ' hz';\n}\nexport const x = tono(1);\n";
// la stessa funzione scritta con altri spazi, altri a capo e un commento
const DUE =
  "import { base } from '../lib/base.js?v=1';\nfunction tono( f ){ // suono breve\n  return base(f)+' hz';\n}\nexport const y = tono(2);\n";

try {
  put('lib/base.js', 'export const base = f => f * 2;\n');
  put('a/uno.js', UNO);
  put('a/due.js', DUE);

  // una scritta diversa («hz» senza spazio): non sono uguali, non si tocca niente
  put('a/tre.js', DUE.replace("' hz'", "'hz'"));
  const diversi = mettiInComune(root, 'comune/suoni.js', ['tono'], ['a/uno.js', 'a/tre.js']);
  assert.deepEqual(diversi.problems, ['a/tre.js: tono non è uguale a quello di a/uno.js']);
  assert.ok(!existsSync(join(root, 'comune/suoni.js')));
  assert.equal(get('a/uno.js'), UNO);

  // usa un nome del suo file che non è un import: non si può portare via
  put(
    'a/quattro.js',
    'const passo = 3;\nfunction tono(f) {\n  return f * passo;\n}\nexport const z = tono(1);\n'
  );
  const legati = mettiInComune(root, 'comune/suoni.js', ['tono'], ['a/quattro.js']);
  assert.deepEqual(legati.problems, ['a/quattro.js: tono usa passo, che è del suo file']);

  // prova a vuoto: dice cosa farebbe e non tocca niente
  const prova = mettiInComune(root, 'comune/suoni.js', ['tono'], ['a/uno.js', 'a/due.js'], { prova: true });
  assert.deepEqual(prova.log, ['tono: uguali in 2 file → comune/suoni.js']);
  assert.ok(!existsSync(join(root, 'comune/suoni.js')));

  // per davvero: file comune con il suo import (percorso rifatto dalla cartella nuova), funzione tolta dai due file
  const fatto = mettiInComune(root, 'comune/suoni.js', ['tono'], ['a/uno.js', 'a/due.js']);
  assert.equal(fatto.problems, undefined);
  assert.match(get('comune/suoni.js'), /import \{ base \} from '\.\.\/lib\/base\.js\?v=1';/);
  assert.match(get('comune/suoni.js'), /export function tono\(f\) \{\n {2}return base\(f\) \+ ' hz';\n\}/);
  for (const file of ['a/uno.js', 'a/due.js']) {
    assert.doesNotMatch(get(file), /function tono/);
    assert.match(get(file), /import \{ tono \} from '\.\.\/comune\/suoni\.js\?v=0';/);
  }
  assert.match(get('a/uno.js'), /export const x = tono\(1\);/);

  // una seconda funzione nello stesso file comune: si aggiunge in fondo, quella di prima resta
  put('a/cinque.js', 'const doppio = n => n * 2;\nexport const a = doppio(1);\n');
  put('a/sei.js', 'const doppio = n => n*2;\nexport const b = doppio(2);\n');
  mettiInComune(root, 'comune/suoni.js', ['doppio'], ['a/cinque.js', 'a/sei.js']);
  assert.match(get('comune/suoni.js'), /export function tono/);
  assert.match(get('comune/suoni.js'), /export const doppio = n => n \* 2;/);
  assert.throws(
    () => mettiInComune(root, 'comune/suoni.js', ['tono'], ['a/tre.js']),
    /comune\/suoni\.js: tono c'è già/
  );
  console.log(
    'PASS metti-in-comune: confronto per parole, scritte diverse e nomi del file fermano tutto, file comune e import giusti.'
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
