// Tetto alla grandezza dei file (docs/pulizia-codice.md, tappa 14.2, scelta del proprietario: 60 KB dove ha senso).
// Vale per il codice dell'app: i file della radice, public/ (tranne vendor/ e le pagine di prova _prova-*),
// simulator/ e server/. Le prove e gli script non contano.
// - Un file nuovo o che oggi sta sotto il tetto non può superare 60 KB.
// - I file grandi di oggi hanno il loro tetto (la misura del 3 dicembre 2026 più 2 KB, per non bloccare una
//   correzione piccola): possono solo scendere. Quando un file dell'elenco si alleggerisce, si abbassa il suo tetto.
// - I file di soli dati (coordinate, mappe) sono esclusi.
// Le misure sono con gli a capo LF, così sono uguali su Windows e su GitHub.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LIMIT_KB = 60;

// File grandi di oggi: tetto in KB. Da dividere secondo il piano (tappe indicate).
const BIG = {
  'public/lobby3d/lobby3d.js': 65, // era 230 KB prima della fase 3 (tappe 14.14-14.21)
  // public/gara/scene3d.js: era 141 KB, dopo la tappa 14.24 è 18 KB e vale il tetto normale
  // public/simulator/app.js: era 94 KB, dopo la tappa 14.25 è 32 KB e vale il tetto normale
  'public/app.css': 81,
  // index.html è per due terzi l'elenco dei moduli precaricati (npm run precarica, una riga per modulo: 211 il 13
  // dicembre 2026): cresce di una riga per ogni modulo nuovo della Lobby (63 dal 18 dicembre 2026: i moduli del gioco
  // del bowling; 64 dal 24 dicembre 2026: la scheda di Sbinno Kart nella pagina Giochi; 65 dal 24 dicembre 2026: la
  // scheda e il tavolo di Risiko; 66 dal 26 dicembre 2026: anticipo ed effetti dei giochi al tavolo)
  'public/index.html': 66
  // public/app.js: era 77 KB, dopo le tappe 14.22-14.23 è 40 KB e vale il tetto normale
  // worker.js: era 59,8 KB, dopo le tappe 14.10-14.12 è 15,6 KB e vale il tetto normale
};
// File di soli dati.
const DATA = new Set([
  'public/binotto-gt/luoghi.js', // coordinate vere attorno alle piste, scritte da scripts/luoghi-piste.py
  'public/binotto-gt/nordschleife.js', // 25 km di pista misurati, scritti da scripts/nordschleife.py
  'public/binotto-gt/lemans.js', // 13,6 km di pista misurati, scritti da scripts/lemans.py
  'public/binotto-gt/austin.js', // tutto il giro misurato, lati compresi, scritto da scripts/austin.py
  'public/binotto-gt/fuji.js', // come Austin, scritto da scripts/fuji.py
  'public/binotto-gt/bahrain.js', // come Austin, scritto da scripts/bahrain.py
  'public/binotto-gt/paulricard.js', // come Austin, scritto da scripts/paulricard.py
  'public/binotto-gt/brandshatch.js', // come Austin, scritto da scripts/brandshatch.py
  'public/binotto-gt/misano.js', // come Austin, scritto da scripts/misano.py
  'public/binotto-gt/magnycours.js', // come Austin, scritto da scripts/magnycours.py
  'public/simulator/geometry.js',
  'public/zona/map-deserto.js',
  'public/sbinno-kart/pista-kartodromo.js',
  'public/sbinno-kart/pista-porto.js',
  'public/sbinno-kart/pista-luna-park.js'
]);

const SKIP = new Set(['vendor', 'node_modules']);
function walk(dir, deep, out) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (SKIP.has(name) || name.startsWith('_prova-') || name.startsWith('.')) continue;
    if (statSync(path).isDirectory()) {
      if (deep) walk(path, true, out);
    } else if (/\.(m?js|css|html)$/.test(name)) out.push(path);
  }
  return out;
}
const files = walk(root, false, []);
for (const dir of ['public', 'simulator', 'server'])
  if (existsSync(join(root, dir))) walk(join(root, dir), true, files);

const kb = path => Buffer.byteLength(readFileSync(path, 'utf8').replace(/\r\n/g, '\n')) / 1024;
const tooBig = [];
const lower = [];
for (const path of files) {
  const name = relative(root, path).replaceAll('\\', '/');
  if (DATA.has(name)) continue;
  const size = kb(path);
  const limit = BIG[name] ?? LIMIT_KB;
  if (size > limit) tooBig.push(`${name}: ${size.toFixed(1)} KB, tetto ${limit} KB`);
  else if (BIG[name] && size < BIG[name] - 10)
    lower.push(`${name}: ${size.toFixed(1)} KB, si può abbassare il tetto a ${Math.ceil(size) + 2}`);
}
for (const name of Object.keys(BIG))
  assert.ok(
    existsSync(join(root, name)),
    `${name} non esiste più: toglierlo dall'elenco BIG di questa prova`
  );

assert.deepEqual(
  tooBig,
  [],
  'File oltre il tetto (dividerlo, vedi docs/pulizia-codice.md):\n  ' + tooBig.join('\n  ')
);
if (lower.length) console.log('Tetti da abbassare in tests/file-sizes.test.mjs:\n  ' + lower.join('\n  '));
console.log(
  `PASS Grandezza dei file: ${files.length} file, nuovi entro ${LIMIT_KB} KB, i grandi non crescono.`
);
