// Prova di scripts/sposta.mjs (docs/pulizia-codice.md, tappa 14.4) su una piccola cartella finta.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { sposta } from '../scripts/sposta.mjs';

const root = mkdtempSync(join(tmpdir(), 'sposta-'));
const put = (file, text) => {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
};
const get = file => readFileSync(join(root, file), 'utf8');

try {
  put('worker.js', "import { a } from './radio-dns.js';\nimport { m } from './public/messages.js';\n");
  put('worker-shared.js', 'export const s = 1;\n');
  put(
    'radio-dns.js',
    'import { s } from \'./worker-shared.js\';\nimport { m } from "./public/messages.js";\n'
  );
  put('public/messages.js', 'export const m = 1;\n');
  put('public/app.js', "import { x } from './lobby3d/x.js?v=2';\nconst t = `./${'radio-dns'}.js`;\n");
  put('public/lobby3d/x.js', "import { t } from './textures.js?v=3';\nexport const x = t;\n");
  put('public/lobby3d/textures.js', 'export const t = 1;\n');
  put(
    'public/lobby3d/pagina.html',
    '<script type="module" src="x.js?v=4"></script><a href="https://x.it/x.js">x</a>\n'
  );
  put('tests/radio.test.js', "import { a } from '../radio-dns.js';\n");
  put(
    'package.json',
    '{ "scripts": { "format": "prettier --check radio-dns.js worker.js public/radio-dns.js \\"public/*.js\\"" } }\n'
  );
  put('docs/a.md', 'Il file `radio-dns.js` fa la radio.\n');

  const moves = [
    { da: 'radio-dns.js', a: 'server/radio/radio-dns.js' },
    { da: 'public/lobby3d/x.js', a: 'public/lobby3d/sale/x.js' }
  ];

  // Prova: non tocca niente.
  const dry = sposta(root, moves, { prova: true });
  assert.ok(dry.changes.includes('spostato radio-dns.js -> server/radio/radio-dns.js'));
  assert.ok(existsSync(join(root, 'radio-dns.js')));
  assert.match(get('worker.js'), /'\.\/radio-dns\.js'/);

  const { leftovers } = sposta(root, moves);
  assert.ok(!existsSync(join(root, 'radio-dns.js')));
  assert.match(get('worker.js'), /from '\.\/server\/radio\/radio-dns\.js'/);
  assert.match(get('worker.js'), /from '\.\/public\/messages\.js'/);
  assert.match(get('server/radio/radio-dns.js'), /from '\.\.\/\.\.\/worker-shared\.js'/);
  assert.match(get('server/radio/radio-dns.js'), /from "\.\.\/\.\.\/public\/messages\.js"/);
  assert.match(get('tests/radio.test.js'), /from '\.\.\/server\/radio\/radio-dns\.js'/);
  assert.match(get('public/app.js'), /from '\.\/lobby3d\/sale\/x\.js\?v=2'/);
  assert.match(get('public/lobby3d/sale/x.js'), /from '\.\.\/textures\.js\?v=3'/);
  assert.match(get('public/lobby3d/pagina.html'), /src="sale\/x\.js\?v=4"/);
  assert.match(get('public/lobby3d/pagina.html'), /href="https:\/\/x\.it\/x\.js"/);
  // un file con lo stesso nome in un'altra cartella (public/radio-dns.js) non si tocca
  assert.match(
    get('package.json'),
    /prettier --check server\/radio\/radio-dns\.js worker\.js public\/radio-dns\.js/
  );
  // Una citazione nei documenti resta da guardare a mano.
  assert.deepEqual(leftovers, ['docs/a.md:1: cita ancora radio-dns.js']);

  // Rilanciata la stessa tabella: tutto già fatto, niente da cambiare.
  assert.deepEqual(sposta(root, moves).changes, []);

  // Un file che non c'è o una destinazione occupata fermano tutto prima di toccare niente.
  assert.throws(() => sposta(root, [{ da: 'manca.js', a: 'server/manca.js' }]), /manca\.js: non esiste/);
  assert.throws(
    () => sposta(root, [{ da: 'worker.js', a: 'worker-shared.js' }]),
    /worker-shared\.js: esiste già/
  );
  console.log(
    'PASS sposta: file spostati, import riscritti nei due versi, html, package.json, avvisi e prova a vuoto.'
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
