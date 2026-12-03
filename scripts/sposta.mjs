// Sposta file del codice e riscrive da solo tutti i percorsi che li citano (docs/pulizia-codice.md, tappa 14.4).
//   node scripts/sposta.mjs           -> esegue gli spostamenti di scripts/spostamenti.json
//   node scripts/sposta.mjs --prova   -> dice solo cosa farebbe, senza toccare niente
// La tabella è una lista di coppie { "da": "radio-dns.js", "a": "server/radio/radio-dns.js" }. Lo stesso comando
// con la stessa tabella dà lo stesso risultato su staging e su main.
// Cosa riscrive:
// - i percorsi relativi tra virgolette ('./x.js', "../y.mjs?v=…", anche .json) in tutti i .js/.mjs/.html,
//   sia quando si sposta il file citato sia quando si sposta il file che cita;
// - negli .html di public/ anche src="…" e href="…" senza «./» davanti;
// - in package.json i nomi dei file negli script (elenchi di Prettier, prove).
// Alla fine elenca i punti che citano ancora un vecchio percorso in altro modo (da guardare a mano).
// Poi: «npm run stamp» se ci sono file di public/, e le prove.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Questo script e la sua prova contengono percorsi finti tra virgolette: non vanno riscritti.
const SKIP = new Set([
  'node_modules',
  '.git',
  '.wrangler',
  '.test-bundle',
  'vendor',
  'blender',
  'sposta.mjs',
  'sposta.test.mjs',
  'spostamenti.json'
]);
const toPosix = path => path.split(sep).join('/');

function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('_prova-')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(root, path, out);
    else if (/\.(m?js|html|json|md)$/.test(name) && name !== 'package-lock.json')
      out.push(toPosix(relative(root, path)));
  }
  return out;
}

// Percorso relativo da un file a un altro, sempre con «./» o «../» davanti.
function link(fromFile, toFile) {
  const rel = posix.relative(posix.dirname(fromFile), toFile);
  return rel.startsWith('.') ? rel : './' + rel;
}

export function sposta(root, moves, { prova = false } = {}) {
  const map = new Map(moves.map(({ da, a }) => [posix.normalize(da), posix.normalize(a)]));
  const problems = [];
  const done = [];
  for (const [da, a] of map) {
    // Già spostato (la tabella cresce tappa dopo tappa e si rilancia intera su main): si salta.
    if (!existsSync(join(root, da)) && existsSync(join(root, a))) {
      done.push(da);
      continue;
    }
    if (!existsSync(join(root, da))) problems.push(`${da}: non esiste`);
    if (existsSync(join(root, a))) problems.push(`${a}: esiste già`);
  }
  if (problems.length) throw Error('Spostamenti impossibili:\n  ' + problems.join('\n  '));
  for (const da of done) map.delete(da);

  const files = walk(root);
  const moved = file => map.get(file) ?? file;
  const changes = [];
  const leftovers = [];

  // Riscrive uno specificatore relativo trovato in «file» (percorso vecchio).
  const rewrite = (file, spec, bare = false) => {
    const [path, query = ''] = spec.split(/(?=[?#])/);
    const target = posix.normalize(posix.join(posix.dirname(file), path));
    if (!files.includes(target)) return spec;
    if (!map.has(target) && !map.has(file)) return spec;
    let next = link(moved(file), moved(target));
    if (bare && next.startsWith('./') && !path.startsWith('./')) next = next.slice(2);
    return next + query;
  };

  const contents = new Map();
  for (const file of files) {
    if (!/\.(m?js|html)$/.test(file)) continue;
    const text = readFileSync(join(root, file), 'utf8');
    let next = text.replace(
      /(['"`])(\.{1,2}\/[^'"`\s$]+?\.(?:m?js|json|css|html)(?:\?[\w=.-]*)?)\1/g,
      (all, q, spec) => {
        const out = rewrite(file, spec);
        return out === spec ? all : q + out + q;
      }
    );
    if (file.endsWith('.html'))
      next = next.replace(/\b(src|href)="(?![a-z]+:|\/|#|\.)([^"]+)"/g, (all, attr, spec) => {
        const out = rewrite(file, spec, true);
        return out === spec ? all : `${attr}="${out}"`;
      });
    if (next !== text) contents.set(file, next);
  }

  // package.json: nomi dei file negli script.
  if (existsSync(join(root, 'package.json'))) {
    const text = readFileSync(join(root, 'package.json'), 'utf8');
    let next = text;
    for (const [da, a] of map)
      next = next.replace(
        new RegExp(`(?<=[\\s"/]|^)${da.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\s"\\\\&]|$)`, 'gm'),
        a
      );
    if (next !== text) contents.set('package.json', next);
  }

  // Citazioni rimaste dei vecchi percorsi (per nome, tra virgolette o nei documenti): da guardare a mano.
  const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // I percorsi relativi («./x.js») sono già stati sistemati sopra: qui solo le citazioni per nome dalla radice.
  const olds = [...map.keys()].map(da => [da, new RegExp(`(^|[^\\w./-])${escape(da)}(?![\\w-])`)]);
  for (const file of files) {
    const text = contents.get(file) ?? readFileSync(join(root, file), 'utf8');
    text.split('\n').forEach((line, i) => {
      for (const [da, re] of olds)
        if (re.test(line)) leftovers.push(`${moved(file)}:${i + 1}: cita ancora ${da}`);
    });
  }

  for (const [file] of contents) changes.push(`riscritto ${file}`);
  for (const [da, a] of map) changes.push(`spostato ${da} -> ${a}`);
  if (!prova) {
    for (const [file, text] of contents) writeFileSync(join(root, file), text);
    for (const [da, a] of map) {
      mkdirSync(dirname(join(root, a)), { recursive: true });
      renameSync(join(root, da), join(root, a));
    }
  }
  return { changes, leftovers: [...new Set(leftovers)] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const prova = process.argv.includes('--prova');
  const table = join(root, 'scripts', 'spostamenti.json');
  const moves = JSON.parse(readFileSync(table, 'utf8'));
  if (!moves.length) {
    console.log('scripts/spostamenti.json è vuoto: niente da spostare.');
    process.exit(0);
  }
  const { changes, leftovers } = sposta(root, moves, { prova });
  if (!changes.length) {
    console.log('Niente da fare: tutti gli spostamenti della tabella sono già fatti.');
    process.exit(0);
  }
  console.log((prova ? 'Prova, niente toccato:\n  ' : 'Fatto:\n  ') + changes.join('\n  '));
  if (leftovers.length) console.log('\nDa guardare a mano:\n  ' + leftovers.join('\n  '));
}
