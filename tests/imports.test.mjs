// Prova degli import (docs/pulizia-codice.md, tappa 14.1): rete di sicurezza prima di spostare i file.
// Impacchetta in memoria con esbuild ogni file JavaScript di public/ e il Worker, e fallisce se:
// - un file importato non esiste o un nome importato non è esportato (sul telefono la pagina si fermerebbe);
// - un file di public/ è importato da un altro file di public/ una volta con il timbro ?v= e una senza
//   (il browser lo caricherebbe due volte, come due moduli diversi).
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');

// Tutti i file .js/.mjs di public/, tranne le librerie in vendor/ e le pagine di prova locali (_prova-*).
function scripts(dir = pub, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (name === 'vendor' || name.startsWith('_prova-')) continue;
    if (statSync(path).isDirectory()) scripts(path, out);
    else if (/\.m?js$/.test(name)) out.push(path);
  }
  return out;
}

// Come il browser: «three» viene dalla mappa degli import della pagina, «/…» dalla radice di public/.
const browserPaths = {
  name: 'percorsi-del-browser',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: join(pub, 'vendor/three/three.module.min.js') }));
    // solo gli import scritti nei file: i file di partenza hanno il percorso intero, che su Linux comincia anche lui
    // con «/» (su GitHub la prova falliva, su Windows no: lì comincia con «C:\»)
    b.onResolve({ filter: /^\/[^/]/ }, args =>
      args.kind === 'entry-point' ? undefined : { path: join(pub, args.path.replace(/[?#].*$/, '')) }
    );
    b.onResolve({ filter: /^https?:\/\// }, args => ({ path: args.path, external: true }));
  }
};

async function check(entryPoints, conditions = []) {
  try {
    return await build({
      entryPoints,
      conditions,
      absWorkingDir: root,
      bundle: true,
      write: false,
      metafile: true,
      format: 'esm',
      platform: 'browser',
      outdir: join(root, '.imports-test'),
      logLevel: 'silent',
      external: ['cloudflare:*', 'node:*'],
      loader: { '.glb': 'empty', '.png': 'empty', '.webp': 'empty', '.json': 'json' },
      plugins: [browserPaths]
    });
  } catch (error) {
    const lines = (error.errors || [error]).map(e =>
      e.location ? `${e.location.file}:${e.location.line}: ${e.text}` : String(e.text || e.message)
    );
    assert.fail('Import rotti:\n  ' + [...new Set(lines)].join('\n  '));
  }
}

const files = scripts();
const browser = await check(files);
// Il Worker si impacchetta come fa wrangler per Cloudflare.
await check([join(root, 'worker.js')], ['workerd', 'worker']);

// Stesso file, una volta con ?v= e una senza: due moduli diversi nel browser.
const seen = new Map();
for (const [stampedInput, { imports }] of Object.entries(browser.metafile.inputs)) {
  const input = stampedInput.replace(/[?#].*$/, '');
  if (!input.startsWith('public/') || input.startsWith('public/vendor/')) continue;
  for (const { path: full, original } of imports) {
    // esbuild tiene il timbro nel percorso («public/x.js?v=…»): qui conta il file.
    const path = full.replace(/[?#].*$/, '');
    if (!original || !path.startsWith('public/') || path.startsWith('public/vendor/')) continue;
    const stamped = /\?v=/.test(original);
    const entry = seen.get(path) || { stamped: [], plain: [] };
    entry[stamped ? 'stamped' : 'plain'].push(input);
    seen.set(path, entry);
  }
}
const mixed = [...seen]
  .filter(([, e]) => e.stamped.length && e.plain.length)
  .map(([path, e]) => `${path}: senza timbro in ${[...new Set(e.plain)].join(', ')}`);
assert.deepEqual(mixed, [], 'Importati sia con ?v= sia senza:\n  ' + mixed.join('\n  '));
// Importato solo senza timbro: dopo un aggiornamento il telefono può tenere per un po' il file vecchio (analisi di
// Fable, area 15, proposta 15.9: erano 16, di cui 9 all'avvio). Ogni import di un file di public/ vuole il suo ?v=
// (si scrive ?v=0 e poi «npm run stamp»).
const plain = [...seen]
  .filter(([, e]) => e.plain.length)
  .map(([path, e]) => `${path}: senza timbro in ${[...new Set(e.plain)].join(', ')}`);
assert.deepEqual(plain, [], 'Importati senza ?v=:\n  ' + plain.join('\n  '));

console.log(
  `PASS Import: ${files.length} file di public/ e il Worker, nessun import rotto, doppio o senza timbro.`
);
