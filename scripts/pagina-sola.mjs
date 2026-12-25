// Una pagina di prova di anteprima/ in un file solo (codice e three.js compresi), da aprire senza server o da mandare al
// proprietario in chat:  node scripts/pagina-sola.mjs _prova-gt-guida.html uscita.html
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = resolve(fileURLToPath(new URL('..', import.meta.url)));
const [pagina, uscita] = process.argv.slice(2);
if (!pagina || !uscita)
  throw new Error('uso: node scripts/pagina-sola.mjs <pagina di anteprima> <file di uscita>');
const html = await readFile(join(radice, 'anteprima', pagina), 'utf8');
const [tag, modulo] = html.match(/<script type="module" src="([^"]+)"><\/script>/);

// percorsi come nell'anteprima: / è public/, le pagine _prova-… stanno in anteprima/, i timbri ?v= non contano
const percorsi = {
  name: 'percorsi',
  setup(b) {
    b.onResolve({ filter: /.*/ }, ({ path, resolveDir }) => {
      const pulito = path.split('?')[0];
      if (pulito === 'three') return { path: join(radice, 'public/vendor/three/three.module.min.js') };
      if (!pulito.startsWith('/')) return { path: resolve(resolveDir, pulito) };
      if (existsSync(pulito)) return { path: pulito };
      return { path: join(radice, pulito.startsWith('/_prova-') ? 'anteprima' : 'public', pulito) };
    });
  }
};
const fatto = await build({
  entryPoints: [modulo],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
  plugins: [percorsi]
});
const codice = fatto.outputFiles[0].text.replaceAll('</script', '<\\/script');
await writeFile(
  uscita,
  html
    .replace(/<script type="importmap">.*?<\/script>\n?/s, '')
    .replace(tag, () => '<script type="module">' + codice + '</script>')
);
console.log(uscita, Math.round(codice.length / 1024) + ' KB');
