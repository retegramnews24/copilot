// Mette in un file comune funzioni scritte uguali in più file (docs/pulizia-codice.md, tappa 14.27).
//   node scripts/metti-in-comune.mjs <file comune> <nome,nome,...> <file1> <file2> ... [--prova]
// Controlla che in ogni file le funzioni siano davvero identiche (a parte spazi, a capo e commenti), le toglie,
// aggiunge l'import dal file comune e scrive il file comune (con gli import che servono, presi dal primo file).
// Si ferma se una funzione non è uguale dappertutto o usa nomi del suo file che non sono import.
// Prova: tests/metti-in-comune.test.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, tokenize } from 'espree';
import { analyze } from 'eslint-scope';

// Due pezzi di codice sono uguali se hanno le stesse parole nello stesso ordine: spazi, a capo e commenti non
// contano, quello che sta dentro le scritte sì ('a b' e 'ab' sono diversi; prima si confrontava togliendo tutti gli
// spazi, anche lì dentro: analisi di Fable, area 15, V8).
const words = code =>
  tokenize(code, { ecmaVersion: 'latest', sourceType: 'module' }).map(t => t.type + ' ' + t.value);
export function stessoCodice(a, b) {
  const x = words(a),
    y = words(b);
  return x.length === y.length && x.every((word, i) => word === y[i]);
}

// root: la cartella del repo; common, files: percorsi con «/» a partire da root. Restituisce { problems } se non si
// può fare, altrimenti { log } (righe da scrivere); con prova: true non tocca niente.
export function mettiInComune(root, common, names, files, { prova = false } = {}) {
  const load = file => {
    const text = readFileSync(resolve(root, file), 'utf8').replace(/\r\n/g, '\n');
    const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true });
    const mod = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' }).scopes.find(
      s => s.type === 'module'
    );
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
    const ref = decl(first, name).code;
    for (const f of loaded) {
      const d = decl(f, name);
      if (!stessoCodice(d.code, ref))
        problems.push(`${f.file}: ${name} non è uguale a quello di ${first.file}`);
      for (const r of uses(f, d.stmt, name)) {
        if (names.includes(r.name)) continue;
        if (r.defs[0].type !== 'ImportBinding')
          problems.push(`${f.file}: ${name} usa ${r.name}, che è del suo file`);
        else if (f === first) importNeeded.set(r.name, r.defs[0]);
      }
    }
    bodies.push(ref.replace(/^(const|function|let) /, 'export $1 '));
  }
  if (problems.length) return { problems: [...new Set(problems)] };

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
  const log = [`${names.join(', ')}: uguali in ${files.length} file → ${common}`];
  if (prova) return { log };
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
  } else {
    // la cartella del file comune può non esserci ancora
    mkdirSync(dirname(resolve(root, common)), { recursive: true });
    writeFileSync(
      resolve(root, common),
      `// Funzioni prima scritte uguali in ${files.map(f => posix.basename(f)).join(', ')} (docs/pulizia-codice.md, tappa 14.27).\n${importText}\n\n${bodies.join('\n\n')}\n`
    );
  }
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
    log.push('  ' + f.file + ': tolte ' + names.length + ', import aggiunto');
  }
  return { log };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  const [common, list, ...files] = args.filter(a => a !== '--prova');
  const out = mettiInComune(root, common, list.split(','), files, { prova: args.includes('--prova') });
  if (out.problems) {
    console.log('Non si può:\n  ' + out.problems.join('\n  '));
    process.exit(1);
  }
  console.log(out.log.join('\n'));
}
