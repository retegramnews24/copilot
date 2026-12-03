// Nomi oscurati (docs/pulizia-codice.md, fase 3): scripts/stacca-pezzo.mjs dà a ogni pezzo staccato un oggetto col
// nome del file (film, bacheca, porte…) e scrive fuori «film.projectionReady». Se dentro una funzione c'è una
// variabile locale con lo stesso nome, quella scrittura legge la variabile sbagliata: è successo con «film» in
// loadingState di lobby3d.js, e lo splash restava al 99% con un film in proiezione. Questa prova cerca, nei file
// divisi, ogni variabile interna che ha il nome di un oggetto dei pezzi e lo usa come «nome.qualcosa».
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'espree';
import { analyze } from 'eslint-scope';

const FILES = ['public/lobby3d/lobby3d.js', 'public/app.js', 'public/simulator/app.js'];
const problems = [];
for (const file of FILES) {
  const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const ast = parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
  const scopes = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' }).scopes;
  // gli oggetti dei pezzi: const X = buildQualcosa(...) / createQualcosa(...) al primo livello o in buildLobby3D
  const pieces = new Set([...text.matchAll(/^\s*const (\w+) = (?:build|create)[A-Z]\w*\(/gm)].map(m => m[1]));
  for (const scope of scopes) {
    for (const v of scope.variables) {
      if (!pieces.has(v.name)) continue;
      const def = v.defs[0];
      // la dichiarazione dell'oggetto stesso va bene
      if (def?.node?.init?.callee && /^(build|create)[A-Z]/.test(def.node.init.callee.name || '')) continue;
      // un'altra variabile con quel nome: guai se qualcuno vi legge «.campo» pensando all'oggetto del pezzo
      const dotted = v.references.filter(r => {
        const after = text.slice(r.identifier.range[1], r.identifier.range[1] + 1);
        return after === '.';
      });
      if (dotted.length)
        problems.push(`${file}:${def.name.loc.start.line}: «${v.name}» oscura l'oggetto del pezzo ${v.name}`);
    }
  }
}
assert.deepEqual(problems, [], 'Nomi oscurati:\n  ' + problems.join('\n  '));
console.log('PASS nomi oscurati: nessuna variabile interna nasconde un oggetto dei pezzi staccati.');
