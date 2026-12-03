// Worker impacchettato per le prove di runtime (test:table-runtime e test:multiplayer-runtime), in .test-bundle/.
// Si rifà solo se qualche sorgente è più nuovo del pacchetto: lanciando i due passi uno dopo l'altro
// (come su GitHub) wrangler impacchetta una volta sola (docs/pulizia-codice.md, tappa 14.4).
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bundle = join(root, '.test-bundle', 'worker.js');
const SKIP = new Set(['node_modules', 'vendor', 'tests', 'scripts', 'blender', 'docs']);

// L'ora del file sorgente più recente: radice, public/, simulator/, server/ e le impostazioni di wrangler.
function newest(dir, deep, time = 0) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP.has(name)) continue;
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (deep) time = newest(path, true, time);
    } else if (/\.(m?js|json|jsonc)$/.test(name)) time = Math.max(time, stat.mtimeMs);
  }
  return time;
}
let sources = newest(root, false);
for (const dir of ['public', 'simulator', 'server'])
  if (existsSync(join(root, dir))) sources = Math.max(sources, newest(join(root, dir), true));

if (existsSync(bundle) && statSync(bundle).mtimeMs > sources) {
  console.log('Worker impacchettato già aggiornato (.test-bundle).');
} else {
  const run = spawnSync('npx wrangler deploy --dry-run --outdir .test-bundle', {
    cwd: root,
    stdio: 'inherit',
    shell: true
  });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
