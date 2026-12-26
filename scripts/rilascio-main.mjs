// Rilascio su main con un comando solo (scelta del proprietario, 15 dicembre 2026; regole in CLAUDE.md, «Rami e rilascio»).
//   node scripts/rilascio-main.mjs --prova                     controlla e dice cosa farebbe, senza cambiare niente
//   node scripts/rilascio-main.mjs --messaggio "Cosa cambia"    porta staging su main, versione +1, i due commit
//   node scripts/rilascio-main.mjs --push                      dopo il sì del proprietario: push di main e di staging
// Cosa fa il rilascio: controlla che staging sia salvato (tranne blender/) e che la cartella di main (..\copilot-main)
// sia pulita; porta nella cartella di main l'albero intero di staging (non è un'unione: la storia resta separata);
// versione +1 e timbri (npm run release); commit su main; staging allo stesso numero con il suo commit; controllo che i
// due rami siano uguali. Le prove lunghe le fa GitHub dopo il push di main (azione «Test»).
// Prima del rilascio: aggiornare docs/stato.md (riga «Versioni») e metterlo nel commit del giro su staging.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const STAGING = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = resolve(STAGING, '..', 'copilot-main');
const FIRMA = 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>';

// git: quello del PATH se c'è, se no quello di GitHub Desktop (cartella app-* col numero più alto), come branch-diff.mjs
function findGit() {
  try {
    execFileSync('git', ['--version'], { stdio: 'ignore' });
    return 'git';
  } catch {}
  const base = join(process.env.LOCALAPPDATA || '', 'GitHubDesktop');
  const num = n => n.slice(4).split('.').map(Number);
  const apps = existsSync(base)
    ? readdirSync(base)
        .filter(n => /^app-\d+(\.\d+)*$/.test(n))
        .sort((x, y) => {
          const p = num(x),
            q = num(y);
          for (let i = 0; i < Math.max(p.length, q.length); i++)
            if ((p[i] || 0) !== (q[i] || 0)) return (q[i] || 0) - (p[i] || 0);
          return 0;
        })
    : [];
  for (const app of apps) {
    const exe = join(base, app, 'resources', 'app', 'git', 'cmd', 'git.exe');
    if (existsSync(exe)) return exe;
  }
  throw Error('git non trovato: né nel PATH né nella cartella di GitHub Desktop.');
}
const GIT = findGit();
const git = (cwd, ...args) =>
  execFileSync(GIT, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trimEnd();
function npm(cwd, ...args) {
  const r = spawnSync('npm', args, { cwd, encoding: 'utf8', shell: true });
  if (r.status !== 0)
    throw Error('npm ' + args.join(' ') + ' fallito:\n' + (r.stdout || '') + (r.stderr || ''));
  return r.stdout;
}
function commit(cwd, text) {
  const dir = mkdtempSync(join(tmpdir(), 'rilascio-'));
  const file = join(dir, 'messaggio.txt');
  writeFileSync(file, text.trim() + '\n\n' + FIRMA + '\n');
  try {
    git(cwd, 'commit', '-q', '-F', file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const stop = msg => {
  console.error('FERMO: ' + msg);
  process.exit(1);
};
// file cambiati e non salvati, tranne blender/ (i lavori in Blender del proprietario restano fuori dai commit)
const sporchi = cwd =>
  git(cwd, 'status', '--porcelain')
    .split('\n')
    .filter(Boolean)
    .map(r => r.slice(3))
    .filter(f => !f.startsWith('blender/'));

const args = process.argv.slice(2);
const prova = args.includes('--prova'),
  push = args.includes('--push'),
  i = args.indexOf('--messaggio'),
  messaggio = i >= 0 ? args[i + 1] : null;

if (!existsSync(MAIN)) stop('manca la cartella di main: ' + MAIN);
if (git(STAGING, 'rev-parse', '--abbrev-ref', 'HEAD') !== 'staging')
  stop('questa cartella non è sul ramo staging');
if (git(MAIN, 'rev-parse', '--abbrev-ref', 'HEAD') !== 'main')
  stop('la cartella di main non è sul ramo main');

if (push) {
  // dopo il sì del proprietario: prima main, poi staging
  for (const [cwd, ramo] of [
    [MAIN, 'main'],
    [STAGING, 'staging']
  ]) {
    const r = spawnSync(GIT, ['push', 'origin', ramo], { cwd, encoding: 'utf8' });
    if (r.status !== 0) stop('push di ' + ramo + ' non riuscito:\n' + r.stderr);
    console.log('Caricato ' + ramo + ': ' + git(cwd, 'log', '--oneline', '-1'));
  }
  console.log(
    'Fatto. GitHub fa ora le prove su main (azione «Test»); l’app vera cambia numero in qualche minuto.'
  );
  process.exit(0);
}

const fuori = sporchi(STAGING);
if (fuori.length)
  stop('su staging ci sono file non salvati (prima il commit del giro):\n  ' + fuori.join('\n  '));
const fuoriMain = sporchi(MAIN);
if (fuoriMain.length) stop('la cartella di main non è pulita:\n  ' + fuoriMain.join('\n  '));
const prima = JSON.parse(readFileSync(join(MAIN, 'package.json'), 'utf8')).version;
const [a, b, c] = prima.split('.').map(Number);
const nuova = `${a}.${b}.${c + 1}`;
const cambi = git(MAIN, 'diff', '--name-only', 'HEAD', 'staging').split('\n').filter(Boolean);
console.log(`Rilascio ${prima} -> ${nuova}: ${cambi.length} file diversi tra main e staging.`);
if (!cambi.length) stop('staging e main sono già uguali: niente da rilasciare');
if (prova) {
  console.log(
    'Prova: niente cambiato. Per farlo: node scripts/rilascio-main.mjs --messaggio "Cosa cambia per chi gioca"'
  );
  process.exit(0);
}
if (!messaggio) stop('manca --messaggio "Cosa cambia per chi gioca"');

// 1. l'albero intero di staging nella cartella di main
git(MAIN, 'restore', '--source=staging', '--staged', '--worktree', '--', '.');
if (git(MAIN, 'diff', '--staged', 'staging', '--stat'))
  stop('dopo il ripristino main non è uguale a staging');
// 2. versione +1 e timbri, commit su main
npm(MAIN, 'run', 'release');
git(MAIN, 'add', '-A', '--', '.', ':!blender');
commit(MAIN, `${nuova}: ${messaggio}`);
// 3. staging allo stesso numero, commit
npm(STAGING, 'run', 'release', '--', nuova);
git(STAGING, 'add', '-A', '--', '.', ':!blender');
commit(STAGING, `${nuova} anche su staging`);
// 4. i due rami devono essere uguali
const diff = git(STAGING, 'diff', '--stat', 'main', 'staging');
if (diff) stop('main e staging sono diversi dopo il rilascio:\n' + diff);
console.log(
  `Pronto ${nuova}: main ${git(MAIN, 'log', '--oneline', '-1')} · staging ${git(STAGING, 'log', '--oneline', '-1')}`
);
console.log('Rami uguali. Push dopo il sì del proprietario: node scripts/rilascio-main.mjs --push');
