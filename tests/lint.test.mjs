// ESLint dentro «npm test» (docs/pulizia-codice.md, tappa 14.3): nessun nome usato senza essere definito.
// Le regole stanno in eslint.config.js; da soli si lancia con «npm run lint».
import assert from 'node:assert/strict';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const results = await new ESLint({ cwd: root }).lintFiles(['.']);
const problems = results.flatMap(r =>
  r.messages.map(m => `${relative(root, r.filePath).replaceAll('\\', '/')}:${m.line}: ${m.message}`)
);
assert.deepEqual(problems, [], 'ESLint:\n  ' + problems.join('\n  '));
console.log(`PASS ESLint: ${results.length} file, nessun nome non definito.`);
