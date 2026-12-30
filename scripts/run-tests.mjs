// npm test: esegue da solo tutti i file di tests/ (*.test.js e *.test.mjs), più d'uno insieme (quanti sono i
// processori), e alla fine elenca TUTTI quelli falliti (prima una riga lunga con 40 comandi in fila: il primo errore
// nascondeva gli altri, e ogni prova nuova andava aggiunta a mano). Restano fuori i file che hanno già un loro passo in
// package.json (test:ui, test:simulator, test:access e le prove di runtime, che hanno bisogno del Worker impacchettato).
//   node scripts/run-tests.mjs golf biliardo    -> solo i file con quelle parole nel nome
//   PROVE_INSIEME=1 node scripts/run-tests.mjs  -> una alla volta, come prima
// Ogni file è un processo a parte: una prova non deve scrivere file nel repo né usare una porta fissa.
import { readdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts;
const elsewhere = new Set();
for (const [name, command] of Object.entries(scripts))
  if (name.startsWith('test:'))
    for (const m of command.matchAll(/tests\/([\w.-]+\.test\.m?js)/g)) elsewhere.add(m[1]);

// Le più lunghe partono per prime, così alla fine non si aspetta una prova lunga partita per ultima (misure del 30
// dicembre 2026). Serve solo alla velocità: una prova lunga che manca qui passa lo stesso.
const LENTE = [
  'flipper-salva.test.mjs',
  'biliardo.test.js',
  'lobby3d-urti.test.mjs',
  'moto-trial.test.js',
  'binotto-gt-luoghi.test.mjs',
  'binotto-gt-asfalto.test.mjs',
  'lint.test.mjs'
];
const peso = file => (LENTE.includes(file) ? LENTE.indexOf(file) : LENTE.length);

const only = process.argv.slice(2);
const files = readdirSync(join(root, 'tests'))
  .filter(f => /\.test\.m?js$/.test(f) && !elsewhere.has(f))
  .filter(f => !only.length || only.some(o => f.includes(o)))
  .sort()
  .sort((a, b) => peso(a) - peso(b));
const insieme = Math.max(1, Math.floor(Number(process.env.PROVE_INSIEME)) || availableParallelism());

// Una prova: il suo testo si tiene da parte e si scrive tutto insieme, così due prove non si mescolano.
function prova(file) {
  const t0 = Date.now();
  return new Promise(fatto => {
    const run = spawn(process.execPath, [join('tests', file)], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '';
    for (const uscita of [run.stdout, run.stderr])
      uscita.setEncoding('utf8').on('data', testo => {
        out += testo;
      });
    run.on('error', e => {
      out += '\n' + e.message;
      fatto({ ok: false, out, t0 });
    });
    run.on('close', codice => fatto({ ok: codice === 0, out, t0 }));
  });
}

const failed = [];
const started = Date.now();
const coda = [...files];
async function lavora() {
  while (coda.length) {
    const file = coda.shift();
    const { ok, out, t0 } = await prova(file);
    let testo = (ok ? 'ok   ' : 'FAIL ') + file + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)\n';
    if (!ok) {
      failed.push(file);
      testo += out.split('\n').slice(-25).join('\n') + '\n';
    }
    process.stdout.write(testo);
  }
}
await Promise.all(Array.from({ length: Math.min(insieme, files.length) }, lavora));

const time = ((Date.now() - started) / 1000).toFixed(0);
if (failed.length) {
  console.log(
    `\n${failed.length} di ${files.length} file di prova falliti (${time} s, ${insieme} insieme): ` +
      failed.sort().join(', ')
  );
  // exitCode e non exit(): l'elenco qui sopra deve arrivare tutto anche quando l'uscita passa da un altro programma
  process.exitCode = 1;
} else console.log(`\nTutti i ${files.length} file di prova passano (${time} s, ${insieme} insieme).`);
