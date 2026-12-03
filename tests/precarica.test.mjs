// L'elenco dei moduli da precaricare in public/index.html (scripts/precarica.mjs, tappa 14.28) deve essere
// aggiornato: un modulo nuovo all'avvio o nella Lobby 3D senza il suo link si scarica di nuovo a cascata, uno tolto
// si scaricherebbe per niente. Se fallisce: npm run precarica.
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const run = spawnSync(process.execPath, ['scripts/precarica.mjs', '--check'], { encoding: 'utf8' });
assert.equal(run.status, 0, run.stderr || run.stdout);
console.log(run.stdout.trim());
