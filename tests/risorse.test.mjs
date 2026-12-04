// Ogni risorsa citata nel codice di public/ deve esistere (docs/analisi-fable.md, area 15, proposta 15.8): modelli,
// immagini, suoni, caratteri. scripts/sposta.mjs riscrive gli import ma non questi percorsi, e le altre prove non li
// guardano: un modello spostato o rinominato si vedrebbe solo giocando (un oggetto che manca, un suono muto).
// Si controllano i nomi scritti per intero ('models/gatto.glb', "suoni/urto.mp3"); quelli costruiti a pezzi
// (`${nome}.glb`) no. Le maiuscole devono essere quelle vere: Windows non le distingue, il server sì.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const REF =
  /['"`(]((?:\.{0,2}\/)?[\w./@-]+\.(?:glb|gltf|png|jpe?g|webp|svg|mp3|wav|ogg|woff2?|json|bin|hdr))(?:\?[\w=.-]*)?['"`)]/g;
// cartelle dove il codice va a prendere una risorsa detta col solo nome
const FOLDERS = ['models', 'suoni', 'assets', 'textures'];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== 'vendor') walk(path);
    } else if (/\.(m?js|html|css)$/.test(name) && !name.startsWith('_prova-')) files.push(path);
  }
})(pub);

// il file esiste con le stesse maiuscole, cartella per cartella
const listing = new Map();
const names = dir => {
  if (!listing.has(dir)) listing.set(dir, existsSync(dir) ? new Set(readdirSync(dir)) : new Set());
  return listing.get(dir);
};
function exact(path) {
  if (!path.startsWith(pub + sep)) return false;
  let dir = pub;
  for (const part of path.slice(pub.length + 1).split(sep)) {
    if (!names(dir).has(part)) return false;
    dir = join(dir, part);
  }
  return true;
}

let checked = 0;
const missing = [];
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(REF)) {
    const ref = match[1];
    if (/^https?:/.test(ref) || ref.includes('${')) continue;
    // un pezzo attaccato con «+» a quello che c'è prima (… + '/hqdefault.jpg'): è un nome costruito a pezzi
    if (/\+\s*$/.test(text.slice(Math.max(0, match.index - 20), match.index))) continue;
    const here = dirname(file);
    // accanto al file, dalla radice di public/ (come li chiede la pagina), dalla radice del repo (come si scrivono
    // nei commenti: public/gara/tifoso.png) o in una delle cartelle delle risorse accanto al file
    const candidates = ref.startsWith('/')
      ? [join(pub, ref)]
      : [
          resolve(here, ref),
          join(pub, ref),
          join(root, ref),
          ...FOLDERS.map(folder => resolve(here, folder, ref))
        ];
    checked++;
    if (!candidates.some(exact)) missing.push(`${relative(root, file).replaceAll('\\', '/')}: ${ref}`);
  }
}
// se la prova non trova più i riferimenti (cambiato il modo di scriverli) non controlla niente: meglio saperlo
assert.ok(checked >= 50, `Trovati solo ${checked} riferimenti a risorse: la prova non li riconosce più.`);
assert.deepEqual(
  [...new Set(missing)],
  [],
  'Risorse citate che non esistono (o con le maiuscole diverse):\n  ' + [...new Set(missing)].join('\n  ')
);
console.log(
  `PASS risorse: ${checked} riferimenti in ${files.length} file di public/, tutte le risorse esistono.`
);
