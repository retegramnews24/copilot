// Stacca un pezzo di public/lobby3d/lobby3d.js (righe da-a dentro buildLobby3D) in un modulo suo, senza cambiare
// niente di quello che fa (docs/pulizia-codice.md, fase 3). Con l'analisi degli scope di ESLint calcola:
// - cosa il pezzo usa dal resto di buildLobby3D: lo riceve in un oggetto («kit»). Le variabili che cambiano nel
//   tempo (let riassegnate dopo, o che il pezzo riassegna) passano con get/set e nel pezzo diventano kit.nome;
// - cosa il pezzo dichiara e il resto usa: lo restituisce. Le sue variabili che cambiano passano anche loro con
//   get/set e fuori diventano <oggetto>.nome;
// - gli import del file che il pezzo usa.
// Si ferma, senza toccare niente, se un nome serve prima di essere pronto, se un'istruzione sta a cavallo del taglio,
// se nel pezzo c'è un «return» del contenitore o un altro «kit». Avvisa quando il pezzo restituisce una function
// (prova: tests/stacca-pezzo.test.mjs).
//   node scripts/stacca-pezzo.mjs <da> <a> <file.js> <funzione> [--prova]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
import { analyze } from 'eslint-scope';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let SOURCE = join(root, 'public/lobby3d/lobby3d.js');

function parents(ast) {
  const map = new Map();
  const visit = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;
    map.set(node, parent);
    for (const key of Object.keys(node)) {
      if (key === 'parent') continue;
      const v = node[key];
      if (Array.isArray(v)) v.forEach(c => visit(c, node));
      else if (v && typeof v.type === 'string') visit(v, node);
    }
  };
  visit(ast, null);
  return map;
}

export function stacca(text, from, to, fnName, objName, container = 'buildLobby3D') {
  const lines = text.split('\n');
  const startOffset = lines.slice(0, from - 1).join('\n').length + (from > 1 ? 1 : 0);
  const endOffset = lines.slice(0, to).join('\n').length;
  const inside = range => range[0] >= startOffset && range[1] <= endOffset;
  const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
  const parentOf = parents(ast);
  const manager = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' });
  // container: la funzione che contiene il pezzo, oppure null per il primo livello del file (modulo)
  const moduleMode = !container;
  const build = moduleMode
    ? null
    : ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === container);
  if (!moduleMode && !build) throw Error(container + ' non trovata');
  const fnScope = moduleMode ? manager.scopes.find(s => s.type === 'module') : manager.acquire(build);
  const moduleScope = moduleMode ? fnScope : fnScope.upper;
  const stmts = (moduleMode ? ast.body : build.body.body).filter(
    s => s.range[1] > startOffset && s.range[0] < endOffset
  );
  const problems = [];
  for (const s of stmts)
    if (s.range[0] < startOffset || s.range[1] > endOffset)
      problems.push(`istruzione a cavallo del taglio (riga ${s.loc.start.line}-${s.loc.end.line})`);
  if (!stmts.length) problems.push('nessuna istruzione nel pezzo');
  // il nome dell'oggetto non deve esistere da nessuna parte nel file, nemmeno dentro una funzione: lì
  // «oggetto.campo» leggerebbe la variabile sbagliata (successo con «film» in loadingState: splash fermo al 99%)
  const taken = scope => scope.set.has(objName) || scope.childScopes.some(taken);
  if (taken(moduleScope)) problems.push(`il nome ${objName} è già usato nel file`);
  // «kit»: non deve esistere al primo livello né dentro una funzione del pezzo (per esempio «x.then(kit => …)»): lì
  // un «kit.nome» scritto dallo strumento leggerebbe quello sbagliato (analisi di Fable, area 15, V5)
  const kitInside = scope =>
    (scope !== fnScope && inside(scope.block.range) && scope.set.has('kit')) ||
    scope.childScopes.some(kitInside);
  if (fnScope.set.has('kit') || kitInside(fnScope))
    problems.push(
      'il nome kit è già usato (al primo livello o in una funzione del pezzo): cambiargli nome prima'
    );
  // un «return» del contenitore dentro il pezzo: staccato, uscirebbe dal pezzo e non più dal contenitore
  const isFunctionNode = n =>
    n.type === 'FunctionDeclaration' ||
    n.type === 'FunctionExpression' ||
    n.type === 'ArrowFunctionExpression';
  const findReturn = node => {
    if (!node || typeof node.type !== 'string' || isFunctionNode(node)) return null;
    if (node.type === 'ReturnStatement') return node;
    for (const key of Object.keys(node)) {
      if (key === 'parent') continue;
      const v = node[key];
      for (const child of Array.isArray(v) ? v : [v]) {
        const found = child && typeof child.type === 'string' ? findReturn(child) : null;
        if (found) return found;
      }
    }
    return null;
  };
  for (const s of stmts) {
    const found = findReturn(s);
    if (found)
      problems.push(
        `return dentro il pezzo (riga ${found.loc.start.line}): uscirebbe dal pezzo, non da ${container || 'chi lo chiama'}`
      );
  }
  // cose da controllare a mano: non fermano lo stacco
  const warnings = [];

  const edits = []; // [inizio, fine, testo]
  const swap = (ident, replacement) => {
    const p = parentOf.get(ident);
    if (p?.type === 'Property' && p.shorthand && p.value === ident)
      edits.push([p.range[0], p.range[1], `${ident.name}: ${replacement}`]);
    else edits.push([ident.range[0], ident.range[1], replacement]);
  };
  const needs = [],
    liveNeeds = [],
    returns = [],
    liveReturns = [];
  const writable = new Set();
  const imports = new Map();
  // una scrittura «dopo»: non la dichiarazione col suo valore, e non un'assegnazione fatta prima del pezzo durante
  // la costruzione (per esempio «let renderer; try { renderer = new ... }»)
  const laterWrites = (v, def) =>
    v.references.filter(
      r =>
        r.isWrite() &&
        !(r.init && def.name === r.identifier) &&
        !(r.identifier.range[0] < startOffset && functionOf(r) === build)
    );
  const functionOf = r => {
    let n = r.identifier;
    while ((n = parentOf.get(n)))
      if (
        n.type === 'FunctionDeclaration' ||
        n.type === 'FunctionExpression' ||
        n.type === 'ArrowFunctionExpression'
      )
        return n;
    return null;
  };
  for (const v of fnScope.variables) {
    const def = v.defs[0];
    if (def?.type === 'ImportBinding') {
      if (v.references.some(r => inside(r.identifier.range))) imports.set(v.name, def);
      continue;
    }
    if (!def || def.type === 'Parameter') {
      if (def && v.references.some(r => inside(r.identifier.range))) needs.push(v.name);
      continue;
    }
    const declaredInside = inside(def.name.range);
    const refsIn = v.references.filter(r => inside(r.identifier.range));
    const refsOut = v.references.filter(r => !inside(r.identifier.range));
    const isFunction = def.type === 'FunctionName';
    if (declaredInside) {
      if (!refsOut.length) continue;
      for (const r of refsOut)
        if (r.identifier.range[0] < startOffset && functionOf(r) === build)
          problems.push(`${v.name} usato prima del pezzo (riga ${r.identifier.loc.start.line})`);
      const live = !isFunction && def.parent?.kind !== 'const' && laterWrites(v, def).length > 0;
      if (live) {
        liveReturns.push(v.name);
        for (const r of refsOut) swap(r.identifier, `${objName}.${v.name}`);
      } else {
        returns.push(v.name);
        if (refsOut.some(r => r.isWrite())) problems.push(`il resto riassegna ${v.name}`);
        // una function valeva in tutto il contenitore, anche sopra la sua riga; staccata vale solo dopo la riga del
        // pezzo. L'uso diretto prima del pezzo ferma lo stacco qui sopra; una chiamata fatta da un'altra funzione
        // mentre il contenitore si costruisce no: va guardata a mano (analisi di Fable, area 15, V6)
        if (isFunction)
          warnings.push(
            `${v.name} è una function restituita dal pezzo: ora esiste solo dopo la riga del pezzo. Controllare che ` +
              `niente la chiami prima, nemmeno passando da un'altra funzione, mentre ${container || 'il file'} si costruisce`
          );
      }
    } else if (refsIn.length) {
      if (!isFunction && def.name.range[0] > endOffset && refsIn.some(r => functionOf(r) === build))
        problems.push(`${v.name} è dichiarato dopo il pezzo e il pezzo lo usa subito`);
      const live =
        refsIn.some(r => r.isWrite()) ||
        (!isFunction && def.parent?.kind !== 'const' && laterWrites(v, def).length > 0) ||
        (!isFunction && def.name.range[0] > endOffset);
      if (live) {
        liveNeeds.push(v.name);
        // il set solo se la variabile si riassegna davvero (una const o una function non si può riassegnare)
        if (!isFunction && def.parent?.kind !== 'const' && v.references.some(r => r.isWrite() && !r.init))
          writable.add(v.name);
        for (const r of refsIn) swap(r.identifier, `kit.${v.name}`);
      } else needs.push(v.name);
    }
  }
  // nomi del file (import) usati dal pezzo
  const visitScope = scope => {
    for (const r of scope.references) {
      if (!inside(r.identifier.range)) continue;
      const v = r.resolved;
      if (!v || v.scope !== moduleScope) continue;
      const def = v.defs[0];
      if (def.type === 'ImportBinding') imports.set(v.name, def);
      else if (!moduleMode) problems.push(`${v.name} è del file ma non è un import`);
    }
    for (const c of scope.childScopes) visitScope(c);
  };
  visitScope(fnScope);
  if (problems.length) return { problems: [...new Set(problems)] };

  // modifiche dal fondo, tenendo il conto di dove finisce il pezzo
  let start = startOffset,
    end = endOffset,
    out = text;
  for (const [a, b, s] of edits.sort((x, y) => y[0] - x[0])) {
    out = out.slice(0, a) + s + out.slice(b);
    const delta = s.length - (b - a);
    if (b <= start) {
      start += delta;
      end += delta;
    } else if (a >= start && b <= end) end += delta;
  }
  const body = out.slice(start, end);

  const bySource = new Map();
  for (const [name, def] of imports) {
    const src = def.parent.source.value;
    if (!bySource.has(src)) bySource.set(src, { names: [], star: null, def: null });
    const e = bySource.get(src);
    if (def.node.type === 'ImportNamespaceSpecifier') e.star = name;
    else if (def.node.type === 'ImportDefaultSpecifier') e.def = name;
    else e.names.push(def.node.imported.name === name ? name : `${def.node.imported.name} as ${name}`);
  }
  const importLines = [];
  for (const [src, e] of bySource) {
    if (e.star) importLines.push(`import * as ${e.star} from '${src}';`);
    if (e.def || e.names.length)
      importLines.push(
        `import ${[e.def, e.names.length ? `{ ${e.names.join(', ')} }` : null].filter(Boolean).join(', ')} from '${src}';`
      );
  }
  needs.sort();
  liveNeeds.sort();
  returns.sort();
  liveReturns.sort();
  const kitFields = [
    ...needs,
    ...liveNeeds.map(
      n => `get ${n}() { return ${n}; }` + (writable.has(n) ? `, set ${n}(v) { ${n} = v; }` : '')
    )
  ];
  const retFields = [
    ...returns,
    ...liveReturns.map(n => `get ${n}() { return ${n}; }, set ${n}(v) { ${n} = v; }`)
  ];
  const moduleText = `${importLines.join('\n')}

export function ${fnName}(kit) {
${needs.length ? `  const { ${needs.join(', ')} } = kit;\n` : ''}${body}
  return { ${retFields.join(', ')} };
}
`;
  const callArgs = `{ ${kitFields.join(', ')} }`;
  const call = liveReturns.length
    ? `  const ${objName} = ${fnName}(${callArgs});${returns.length ? `\n  const { ${returns.join(', ')} } = ${objName};` : ''}`
    : `  ${returns.length ? `const { ${returns.join(', ')} } = ` : ''}${fnName}(${callArgs});`;
  const text2 = out.slice(0, start) + call + out.slice(end);
  return {
    moduleText,
    text: text2,
    needs,
    liveNeeds,
    returns,
    liveReturns,
    imports: [...imports.keys()],
    warnings
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  // opzioni: --prova (non tocca niente), --sorgente <file> (predefinito public/lobby3d/lobby3d.js),
  // --primo-livello (il pezzo sta al primo livello del file invece che dentro buildLobby3D)
  const args = process.argv.slice(2);
  const [from, to, file, fnName] = args;
  const flag = args.includes('--prova') ? '--prova' : '';
  const at = args.indexOf('--sorgente');
  if (at >= 0) SOURCE = resolve(root, args[at + 1]);
  const container = args.includes('--primo-livello') ? null : 'buildLobby3D';
  const objName = file.replace(/\.js$/, '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
  const text = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const out = stacca(text, Number(from), Number(to), fnName, objName, container);
  if (out.problems) {
    console.log('Non si può staccare così:\n  ' + out.problems.join('\n  '));
    process.exit(1);
  }
  console.log(`riceve (${out.needs.length}): ${out.needs.join(', ')}`);
  if (out.liveNeeds.length) console.log(`riceve con get/set: ${out.liveNeeds.join(', ')}`);
  console.log(`restituisce (${out.returns.length}): ${out.returns.join(', ')}`);
  if (out.liveReturns.length)
    console.log(`restituisce con get/set (${objName}.nome): ${out.liveReturns.join(', ')}`);
  console.log(`import (${out.imports.length}): ${out.imports.join(', ')}`);
  if (out.warnings.length) console.log('Da controllare a mano:\n  ' + out.warnings.join('\n  '));
  if (flag === '--prova') process.exit(0);
  const target = join(dirname(SOURCE), file);
  if (existsSync(target)) throw Error(file + ' esiste già');
  writeFileSync(target, out.moduleText);
  const lines = out.text.split('\n');
  const lastImport = lines.findLastIndex(l => l.startsWith('import '));
  lines.splice(lastImport + 1, 0, `import { ${fnName} } from './${file}?v=0';`);
  writeFileSync(SOURCE, lines.join('\n'));
  console.log('fatto: ' + file);
}
