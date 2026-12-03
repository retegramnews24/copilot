// Precaricamento dei moduli (docs/pulizia-codice.md, tappa 14.28). Il browser scopre i file JavaScript a cascata:
// scarica app.js, legge i suoi import, scarica quelli, e così via. Con l'elenco scritto in index.html
// (<link rel="modulepreload">) li chiede tutti subito, insieme. L'elenco: tutto quello che app.js importa, più la
// Lobby 3D (lobby3d.js, che app.js apre all'avvio) con i suoi import.
//   node scripts/precarica.mjs           -> riscrive l'elenco in public/index.html
//   node scripts/precarica.mjs --check   -> esce con errore se l'elenco non è aggiornato (lo usa una prova)
// I link stanno dopo la mappa degli import (importmap): prima la farebbero ignorare al browser.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const INDEX = join(pub, 'index.html');
const START = '<!-- precarica: inizio (scripts/precarica.mjs) -->';
const END = '<!-- precarica: fine -->';

export async function moduleList() {
  const result = await build({
    entryPoints: [join(pub, 'app.js'), join(pub, 'lobby3d/lobby3d.js')],
    absWorkingDir: root,
    bundle: true,
    write: false,
    metafile: true,
    format: 'esm',
    splitting: true,
    outdir: join(root, '.precarica'),
    logLevel: 'silent',
    plugins: [
      {
        name: 'three',
        setup(b) {
          b.onResolve({ filter: /^three$/ }, () => ({ path: join(pub, 'vendor/three/three.module.min.js') }));
        }
      }
    ]
  });
  // solo gli import statici: quelli dinamici (i giochi, la Zona, il Lunapark…) si caricano quando servono
  const inputs = result.metafile.inputs;
  const seen = new Set();
  const visit = key => {
    if (seen.has(key)) return;
    seen.add(key);
    for (const imp of inputs[key]?.imports || []) if (imp.kind === 'import-statement') visit(imp.path);
  };
  const entries = Object.keys(inputs).filter(k => /^public\/(app\.js|lobby3d\/lobby3d\.js)(\?|$)/.test(k));
  entries.forEach(visit);
  const keys = [...seen].filter(k => k.startsWith('public/') && !/^public\/app\.js(\?|$)/.test(k));
  // lo stesso file con e senza timbro (succede per lobby3d.js, punto di partenza dell'elenco e importato da app.js
  // col timbro): si tiene quello col timbro, l'indirizzo che l'app chiede davvero
  const stamped = new Set(keys.filter(k => k.includes('?')).map(k => k.split('?')[0]));
  return keys
    .filter(k => k.includes('?') || !stamped.has(k))
    .map(k => k.slice('public/'.length))
    .sort();
}

function block(list) {
  return [START, ...list.map(href => `<link rel="modulepreload" href="${href}">`), END].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const list = await moduleList();
  const html = readFileSync(INDEX, 'utf8');
  const has = html.includes(START);
  const current = has ? html.slice(html.indexOf(START), html.indexOf(END) + END.length) : '';
  // confronto senza i timbri ?v= (quelli li tiene aggiornati npm run stamp) e senza badare agli a capo: su Windows
  // git può dare index.html con gli a capo CRLF, e l'elenco sembrava «non aggiornato» solo per quello
  const plain = text => text.replace(/\r\n/g, '\n').replace(/\?v=[\w.-]*/g, '');
  const next = block(list);
  if (process.argv.includes('--check')) {
    if (!has || plain(current) !== plain(next)) {
      console.error('Elenco dei moduli da precaricare non aggiornato: lancia «npm run precarica».');
      process.exit(1);
    }
    console.log(`PASS Precaricamento: ${list.length} moduli in index.html.`);
  } else {
    let out;
    if (has) out = html.replace(current, next);
    else {
      const map = html.indexOf('</script>', html.indexOf('<script type="importmap">'));
      if (map < 0) throw Error('importmap non trovata in index.html');
      const at = map + '</script>'.length;
      out = html.slice(0, at) + '\n' + next + '\n' + html.slice(at);
    }
    writeFileSync(INDEX, out);
    console.log(`Elenco scritto: ${list.length} moduli.`);
  }
}
