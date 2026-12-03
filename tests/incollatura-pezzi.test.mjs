// Incollatura dei pezzi staccati (docs/analisi-fable.md, Area 15, punti V3 e V5). scripts/stacca-pezzo.mjs taglia un
// blocco di un file grande e lo mette in un file suo: il blocco riceve quello che gli serve in un oggetto «kit» e
// restituisce quello che serve fuori. Un errore in questa incollatura passa tutte le altre prove (ESLint vede solo i
// nomi non definiti) e si vede solo giocando, in certe situazioni: è successo con lo splash fermo al 99% con un film al
// cinema. Questa prova controlla, per ogni pezzo:
//   A. un valore passato «fermo» nel kit che fuori viene riassegnato dopo (il pezzo terrebbe quello vecchio), e un
//      valore passato con get che il pezzo prende una volta sola all'inizio;
//   B. lo stesso per quello che il pezzo restituisce: fermo ma riassegnato dentro il pezzo, o get preso una volta sola;
//   C. una scrittura su kit.nome senza set, o su oggetto.nome che il pezzo non restituisce con get e set (si perde);
//   D. un nome interno uguale a «kit» o a un oggetto dei pezzi, che nasconde quello vero.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'espree';
import { analyze } from 'eslint-scope';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// file contenitore e funzione che chiama i pezzi (null: il primo livello del file)
const CONTAINERS = [
  ['public/lobby3d/lobby3d.js', 'buildLobby3D'],
  ['public/app.js', null],
  ['public/simulator/app.js', null]
];

const children = node => {
  const out = [];
  for (const key of Object.keys(node)) {
    const v = node[key];
    if (Array.isArray(v)) out.push(...v.filter(c => c && typeof c.type === 'string'));
    else if (v && typeof v.type === 'string') out.push(v);
  }
  return out;
};
const kindOf = v => {
  const d = v.defs[0];
  if (!d) return 'global';
  if (d.type === 'FunctionName') return 'function';
  if (d.type === 'Parameter') return 'param';
  if (d.type === 'ImportBinding') return 'import';
  if (d.type === 'ClassName') return 'class';
  return d.parent?.kind || 'var';
};
const fixed = kind => kind === 'const' || kind === 'function' || kind === 'import' || kind === 'class';
// le voci di un oggetto scritto a mano ({ a, get b() { return b }, set b(v) { b = v } }): nome → come passa
function entries(object) {
  const map = new Map();
  for (const p of object.properties) {
    const e = map.get(p.key.name) || {};
    if (p.kind === 'get') {
      e.live = true;
      e.expr = p.value.body.body[0].argument;
    } else if (p.kind === 'set') e.set = true;
    else {
      e.live = false;
      e.expr = p.value;
    }
    map.set(p.key.name, e);
  }
  return map;
}

function check(fileArg, container) {
  const problems = [];
  const say = text => problems.includes(text) || problems.push(text);
  const files = new Map();
  function load(path) {
    if (files.has(path)) return files.get(path);
    const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
    const manager = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' });
    const refOf = new Map(),
      parentOf = new Map();
    for (const s of manager.scopes) for (const r of s.references) refOf.set(r.identifier, r);
    const visit = (n, p) => {
      parentOf.set(n, p);
      for (const c of children(n)) visit(c, n);
    };
    visit(ast, null);
    const imports = new Map();
    for (const n of ast.body)
      if (n.type === 'ImportDeclaration')
        for (const s of n.specifiers)
          imports.set(s.local.name, { src: n.source.value.replace(/\?.*$/, ''), imported: s.imported?.name });
    const f = {
      path,
      ast,
      manager,
      refOf,
      parentOf,
      imports,
      moduleScope: manager.scopes.find(s => s.type === 'module')
    };
    files.set(path, f);
    return f;
  }
  const at = (f, n) => `${relative(root, f.path).replaceAll('\\', '/')}:${n.loc.start.line}`;
  const fnOf = (f, n) => {
    while ((n = f.parentOf.get(n))) if (/Function/.test(n.type)) return n;
    return null;
  };

  const main = load(resolve(root, fileArg));
  const mainFn = container
    ? main.ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === container)
    : null;
  assert.ok(!container || mainFn, `${fileArg}: funzione ${container} non trovata`);
  const mainScope = mainFn ? main.manager.acquire(mainFn) : main.moduleScope;
  const mainBody = mainFn ? mainFn.body.body : main.ast.body;

  // i pezzi: funzione esportata con un solo parametro «kit», chiamata al primo livello del contenitore
  const pieces = new Map();
  function pieceOf(callee) {
    if (callee.type !== 'Identifier' || !main.imports.has(callee.name)) return null;
    const imp = main.imports.get(callee.name);
    const path = resolve(dirname(main.path), imp.src);
    if (!existsSync(path) || !path.endsWith('.js')) return null;
    const pf = load(path);
    const fn = pf.ast.body.find(
      n =>
        n.type === 'ExportNamedDeclaration' &&
        n.declaration?.type === 'FunctionDeclaration' &&
        n.declaration.id.name === imp.imported
    )?.declaration;
    if (!fn || fn.params.length !== 1 || fn.params[0].name !== 'kit') return null;
    return { f: pf, fn, name: imp.imported, scope: pf.manager.acquire(fn) };
  }
  const calls = [];
  for (const s of mainBody) {
    let call = null,
      id = null;
    if (
      s.type === 'VariableDeclaration' &&
      s.declarations.length === 1 &&
      s.declarations[0].init?.type === 'CallExpression'
    ) {
      call = s.declarations[0].init;
      id = s.declarations[0].id;
    } else if (s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression')
      call = s.expression;
    if (!call || call.arguments.length !== 1 || call.arguments[0].type !== 'ObjectExpression') continue;
    const pc = pieceOf(call.callee);
    if (!pc) continue;
    const body = pc.fn.body.body;
    const first =
      body[0]?.type === 'VariableDeclaration' && body[0].declarations[0].init?.name === 'kit'
        ? body[0]
        : null;
    const last = body.at(-1)?.type === 'ReturnStatement' ? body.at(-1) : null;
    Object.assign(pc, {
      kit: entries(call.arguments[0]),
      first,
      ret: last?.argument?.type === 'ObjectExpression' ? entries(last.argument) : new Map(),
      stmt: s,
      objName: id?.type === 'Identifier' ? id.name : null
    });
    pieces.set(pc.name, pc);
    calls.push(pc);
  }
  const byObj = new Map(calls.filter(c => c.objName).map(c => [c.objName, c]));
  const byFile = new Map(calls.map(c => [c.f.path, c]));
  const kitParam = pc => pc.scope.set.get('kit');

  // A: quello che entra nel pezzo
  for (const pc of calls) {
    for (const [name, e] of pc.kit) {
      if (e.live || e.expr.type !== 'Identifier') continue;
      const v = main.refOf.get(e.expr)?.resolved;
      if (!v || fixed(kindOf(v))) continue;
      const late = v.references.filter(
        w =>
          w.isWrite() &&
          !w.init &&
          !(fnOf(main, w.identifier) === mainFn && w.identifier.range[0] < pc.stmt.range[0])
      );
      if (late.length)
        say(
          `A ${pc.name}: riceve «${name}» fermo ma fuori viene riassegnato dopo (${fileArg}: righe ${late.map(w => w.identifier.loc.start.line).join(', ')}): va passato con get`
        );
    }
    if (pc.first)
      for (const p of pc.first.declarations[0].id.properties) {
        const e = pc.kit.get(p.key.name);
        if (!e) say(`A ${pc.name}: prende «${p.key.name}» dal kit ma non gli viene passato`);
        else if (e.live)
          say(
            `A ${pc.name}: «${p.key.name}» è passato con get ma il pezzo lo prende una volta sola all'inizio`
          );
      }
  }
  // B: quello che esce dal pezzo
  for (const pc of calls)
    for (const [name, e] of pc.ret) {
      if (e.live || e.expr.type !== 'Identifier') continue;
      const v = pc.f.refOf.get(e.expr)?.resolved;
      if (!v || fixed(kindOf(v))) continue;
      const writes = v.references.filter(w => w.isWrite() && !w.init && fnOf(pc.f, w.identifier) !== pc.fn);
      if (writes.length)
        say(
          `B ${pc.name}: restituisce «${name}» fermo ma una sua funzione lo riassegna (righe ${writes.map(w => w.identifier.loc.start.line).join(', ')}): va restituito con get`
        );
    }
  const allFiles = [main, ...new Set(calls.map(c => c.f))];
  for (const f of allFiles) {
    const pcHere = byFile.get(f.path);
    const visit = n => {
      // B: const { nome } = oggettoDelPezzo, dove nome è un get (resterebbe fermo)
      if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern' && n.init) {
        let pc = null;
        const init = n.init;
        if (init.type === 'Identifier' && byObj.has(init.name)) pc = byObj.get(init.name);
        else if (init.type === 'CallExpression' && init.callee.type === 'Identifier')
          pc = pieces.get(f.imports.get(init.callee.name)?.imported);
        else if (
          init.type === 'MemberExpression' &&
          init.object.name === 'kit' &&
          byObj.has(init.property.name)
        )
          pc = byObj.get(init.property.name);
        if (pc)
          for (const p of n.id.properties) {
            const e = pc.ret.get(p.key.name);
            if (!e) say(`B ${at(f, n)}: prende «${p.key.name}» da ${pc.name}, che non lo restituisce`);
            else if (e.live)
              say(`B ${at(f, n)}: «${p.key.name}» di ${pc.name} è un get ma qui viene preso una volta sola`);
          }
      }
      if (n.type === 'MemberExpression' && !n.computed) {
        const p = f.parentOf.get(n);
        const written = (p.type === 'AssignmentExpression' && p.left === n) || p.type === 'UpdateExpression';
        if (n.object.type === 'Identifier') {
          const objRef = f.refOf.get(n.object)?.resolved;
          // C e D: kit.nome
          if (n.object.name === 'kit' && pcHere) {
            if (objRef !== kitParam(pcHere))
              say(`D ${at(f, n)}: «kit.${n.property.name}» legge un altro «kit», non quello del pezzo`);
            else {
              const e = pcHere.kit.get(n.property.name);
              if (!e) say(`C ${at(f, n)}: usa kit.${n.property.name}, che non viene passato`);
              else if (written && !e.set)
                say(`C ${at(f, n)}: scrive kit.${n.property.name} ma nel kit manca il set`);
            }
          }
          // C e D: oggetto.nome, dove oggetto è quello di un pezzo
          if (byObj.has(n.object.name)) {
            const decl = objRef?.defs[0];
            const inMain = f === main && objRef?.scope === mainScope;
            const inPiece =
              f !== main &&
              decl?.type === 'Variable' &&
              pcHere &&
              decl.node.init?.name === 'kit' &&
              !pcHere.kit.get(n.object.name)?.live;
            if (inMain || inPiece) {
              const target = byObj.get(n.object.name);
              const e = target.ret.get(n.property.name);
              if (!e)
                say(`C ${at(f, n)}: ${n.object.name}.${n.property.name} non è restituito da ${target.name}`);
              else if (written && !(e.live && e.set))
                say(
                  `C ${at(f, n)}: scrive ${n.object.name}.${n.property.name} ma ${target.name} non lo restituisce con get e set (la scrittura si perde)`
                );
            } else if (objRef && !(f !== main && pcHere?.objName === n.object.name))
              say(
                `D ${at(f, n)}: «${n.object.name}.${n.property.name}»: qui «${n.object.name}» non è l'oggetto del pezzo`
              );
          }
        }
        // C: kit.oggetto.nome
        const o = n.object;
        if (
          o.type === 'MemberExpression' &&
          o.object.name === 'kit' &&
          byObj.has(o.property.name) &&
          pcHere
        ) {
          const target = byObj.get(o.property.name);
          const e = target.ret.get(n.property.name);
          if (!e)
            say(
              `C ${at(f, n)}: kit.${o.property.name}.${n.property.name} non è restituito da ${target.name}`
            );
          else if (written && !(e.live && e.set))
            say(
              `C ${at(f, n)}: scrive kit.${o.property.name}.${n.property.name} ma ${target.name} non lo restituisce con get e set`
            );
        }
      }
      for (const c of children(n)) visit(c);
    };
    visit(f.ast);
    // D: un nome interno uguale a «kit» o all'oggetto di un pezzo
    const names = new Set([...byObj.keys(), 'kit']);
    const scan = scope => {
      for (const v of scope.variables) {
        if (!names.has(v.name) || !v.defs[0]) continue;
        if (f === main && scope === mainScope) continue;
        if (f !== main && pcHere && scope === pcHere.scope) continue; // il parametro kit, o un oggetto preso dal kit
        say(
          `D ${at(f, v.defs[0].name)}: nome interno «${v.name}» uguale ${v.name === 'kit' ? 'al kit' : "all'oggetto di un pezzo"}: cambiargli nome`
        );
      }
      scope.childScopes.forEach(scan);
    };
    scan(f.moduleScope);
  }
  return { problems, pieces: calls.length };
}

const problems = [];
let total = 0;
for (const [file, container] of CONTAINERS) {
  const result = check(file, container);
  problems.push(...result.problems);
  total += result.pieces;
}
// se la prova non trova più i pezzi (cambiato il modo di chiamarli) non controlla niente: meglio saperlo
assert.ok(total >= 30, `Trovati solo ${total} pezzi staccati: la prova non riconosce più le chiamate.`);
assert.deepEqual(problems, [], 'Incollatura dei pezzi:\n  ' + problems.join('\n  '));
console.log(
  `PASS incollatura dei pezzi: ${total} pezzi, nessun valore fermo che cambia, nessuna scrittura persa.`
);
