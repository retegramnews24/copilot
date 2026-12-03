// ESLint solo come rete di sicurezza per gli spostamenti (docs/pulizia-codice.md, tappa 14.3): trova i nomi usati
// ma non definiti, l'errore tipico di un pezzo di codice spostato in un altro file. Niente regole di stile.
// Si lancia con «npm run lint»; fa parte anche di «npm test» (tests/lint.test.mjs).
import { readFileSync } from 'node:fs';
import { parse } from 'espree';
import globals from 'globals';

const rules = { 'no-undef': 'error' };

// Giulio Simulator usa tre script classici (non moduli) caricati nella stessa pagina: i nomi dichiarati in cima a
// uno valgono anche negli altri. Li leggo dai file stessi, così l'elenco non resta mai indietro.
const GIULIO = ['public/giulio/line.js', 'public/giulio/scenery.js', 'public/giulio/cab.js'];
function topLevelNames(files) {
  const names = {};
  for (const file of files) {
    const program = parse(readFileSync(new URL(file, import.meta.url), 'utf8'), { ecmaVersion: 'latest' });
    for (const node of program.body) {
      if (node.type === 'FunctionDeclaration') names[node.id.name] = 'writable';
      if (node.type === 'VariableDeclaration')
        for (const d of node.declarations) if (d.id.type === 'Identifier') names[d.id.name] = 'writable';
    }
  }
  return names;
}

export default [
  {
    ignores: [
      'node_modules/**',
      '.test-bundle/**',
      '.wrangler/**',
      'blender/**',
      'public/vendor/**',
      'public/_prova-*'
    ]
  },
  {
    // Telefono e computer: la pagina nel browser.
    files: ['public/**/*.{js,mjs}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    rules
  },
  {
    files: GIULIO,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: { ...globals.browser, ...topLevelNames(GIULIO) }
    },
    rules
  },
  {
    // Server: il Worker di Cloudflare (WebSocketPair è suo).
    files: ['*.js', 'simulator/**/*.js', 'server/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.serviceworker, WebSocketPair: 'readonly' }
    },
    rules
  },
  {
    // Prove e script: Node, con il browser finto di jsdom.
    files: ['tests/**/*.{js,mjs}', 'scripts/**/*.{js,mjs}', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser }
    },
    rules
  }
];
