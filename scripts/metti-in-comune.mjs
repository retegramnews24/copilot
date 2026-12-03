// Mette in un file comune funzioni scritte uguali in più file (docs/pulizia-codice.md, tappa 14.27).
//   node scripts/metti-in-comune.mjs <file comune> <nome,nome,...> <file1> <file2> ... [--prova]
// Controlla che in ogni file le funzioni siano davvero identiche (a parte gli spazi), le toglie, aggiunge
// l'import dal file comune e scrive il file comune (con gli import che servono, presi dal primo file).
// Si ferma se una funzione non è uguale dappertutto o usa nomi del suo file che non sono import.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
import { analyze } from 'eslint-scope';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const prova = args.includes('--prova');
const [common, list, ...files] = args.filter(a => a !== '--prova');
const names = list.split(',');

const load = file => {
  const text = readFileSync(resolve(root, file), 'utf8').replace(/\r\n/g, '\n');
  const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true });
  const mod = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' }).scopes.find(s => s.type === 'module');
  return { file, text, ast, mod };
};
const decl = (f, name) => {
  const v = f.mod.set.get(name);
  if (!v) throw Error(`${f.file}: ${name} non c'è`);
  const def = v.defs[0];
  // l'istruzione intera: function nome() {...} oppure const nome = ...;
  const stmt = def.type === 'FunctionName' ? def.node : def.parent;
  if (stmt.type === 'VariableDeclaration' && stmt.declarations.length !== 1)
    throw Error(`${f.file}: ${name} dichiarato insieme ad altri`);
  return { v, stmt, code: f.text.slice(stmt.range[0], stmt.range[1]) };
};
const uses = (f, stmt, name) => {
  const out = new Set();
  const visit = s => {
    for (const r of s.references)
      if (
        r.identifier.range[0] >= stmt.range[0] &&
        r.identifier.range[1] <= stmt.range[1] &&
        r.resolved?.scope === f.mod &&
        r.resolved.name !== name
      )
        out.add(r.resolved);
    s.childScopes.forEach(visit);
  };
  visit(f.mod);
  return [...out];
};

const loaded = files.map(load);
const first = loaded[0];
const problems = [];
const importNeeded = new Map();
const bodies = [];
for (const name of names) {
  const ref = decl(first, name).code.replace(/\s+/g, '');
  for (const f of loaded) {
    const d = decl(f, name);
    if (d.code.replace(/\s+/g, '') !== ref)
      problems.push(`${f.file}: ${name} non è uguale a quello di ${first.file}`);
    for (const r of uses(f, d.stmt, name)) {
      if (names.includes(r.name)) continue;
      if (r.defs[0].type !== 'ImportBinding')
        problems.push(`${f.file}: ${name} usa ${r.name}, che è del suo file`);
      else if (f === first) importNeeded.set(r.name, r.defs[0]);
    }
  }
  bodies.push(decl(first, name).code.replace(/^(const|function|let) /, 'export $1 '));
}
if (problems.length) {
  console.log('Non si può:\n  ' + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
const commonDir = posix.dirname(common);
const importText = [...importNeeded.values()]
  .map(def => {
    const src = def.parent.source.value;
    const fixed = src.startsWith('.')
      ? posix.relative(commonDir, posix.join(posix.dirname(first.file), src))
      : src;
    const path = fixed.startsWith('.') || !src.startsWith('.') ? fixed : './' + fixed;
    const spec =
      def.node.type === 'ImportNamespaceSpecifier'
        ? `* as ${def.node.local.name}`
        : `{ ${def.node.imported.name === def.node.local.name ? def.node.local.name : `${def.node.imported.name} as ${def.node.local.name}`} }`;
    return `import ${spec} from '${path}';`;
  })
  .join('\n');
console.log(`${names.join(', ')}: uguali in ${files.length} file → ${common}`);
if (prova) process.exit(0);
if (existsSync(resolve(root, common))) {
  // il file comune c'è già: si aggiungono le funzioni nuove e gli import che mancano
  let old = readFileSync(resolve(root, common), 'utf8');
  for (const name of names)
    if (new RegExp(`export (const|function|let) ${name}\\b`).test(old))
      throw Error(`${common}: ${name} c'è già`);
  const missing = importText.split('\n').filter(l => l && !old.includes(l));
  if (missing.length) {
    const imports = [...old.matchAll(/^import [^\n]*;$/gm)];
    const at = imports.length ? imports.at(-1).index + imports.at(-1)[0].length : old.indexOf('\n') + 1;
    old =
      old.slice(0, at) +
      (imports.length ? '\n' : '') +
      missing.join('\n') +
      (imports.length ? '' : '\n') +
      old.slice(at);
  }
  writeFileSync(
    resolve(root, common),
    old.trimEnd() +
      `\n\n// prima uguali in ${files.map(f => posix.basename(f)).join(', ')}\n${bodies.join('\n\n')}\n`
  );
} else
  writeFileSync(
    resolve(root, common),
    `// Funzioni prima scritte uguali in ${files.map(f => posix.basename(f)).join(', ')} (docs/pulizia-codice.md, tappa 14.27).\n${importText}\n\n${bodies.join('\n\n')}\n`
  );
for (const f of loaded) {
  const cuts = names.map(n => decl(f, n).stmt).sort((a, b) => b.range[0] - a.range[0]);
  let text = f.text;
  for (const s of cuts) {
    let end = s.range[1];
    if (text[end] === '\n') end++;
    text = text.slice(0, s.range[0]) + text.slice(end);
  }
  let rel = posix.relative(posix.dirname(f.file), common);
  if (!rel.startsWith('.')) rel = './' + rel;
  const line = `import { ${names.join(', ')} } from '${rel}?v=0';`;
  const imports = [...text.matchAll(/^import [^\n]*;$/gm)];
  const at = imports.length ? imports.at(-1).index + imports.at(-1)[0].length : 0;
  text = text.slice(0, at) + (at ? '\n' : '') + line + (at ? '' : '\n') + text.slice(at);
  writeFileSync(resolve(root, f.file), text);
  console.log('  ' + f.file + ': tolte ' + names.length + ', import aggiunto');
}
