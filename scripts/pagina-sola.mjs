// Una pagina di prova di anteprima/ in un file solo (codice e three.js compresi), da aprire senza server o da mandare al
// proprietario in chat:  node scripts/pagina-sola.mjs _prova-gt-guida.html uscita.html
import { build } from 'esbuild';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression, ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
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
// i modelli dei veicoli di Binotto GT dentro il file, senza compressione Draco: aprendo la pagina col doppio clic il
// browser non può leggere altri file, né i modelli né il decodificatore
const veicoli = {
  name: 'veicoli',
  setup(b) {
    b.onLoad({ filter: /binotto-gt[\\/]modelli\.js$/ }, async ({ path }) => {
      const cartella = join(radice, 'public/binotto-gt/models');
      const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
        'draco3d.decoder': await draco.createDecoderModule()
      });
      const dentro = {};
      for (const f of (await readdir(cartella)).filter(f => f.endsWith('.glb'))) {
        const doc = await io.read(join(cartella, f));
        doc.createExtension(KHRDracoMeshCompression).dispose();
        const glb = Buffer.from(await io.writeBinary(doc)).toString('base64');
        dentro[f.slice(0, -4)] = 'data:model/gltf-binary;base64,' + glb;
      }
      const chiamata = 'new URL(`models/${chi}.glb`, import.meta.url).href';
      const codice = await readFile(path, 'utf8');
      if (!codice.includes(chiamata)) throw new Error('modelli.js è cambiato: aggiornare pagina-sola.mjs');
      return {
        contents:
          `const DENTRO = ${JSON.stringify(dentro)};\n` + codice.replace(chiamata, () => 'DENTRO[chi]'),
        loader: 'js'
      };
    });
  }
};
const fatto = await build({
  entryPoints: [modulo],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
  plugins: [percorsi, veicoli]
});
const codice = fatto.outputFiles[0].text.replaceAll('</script', '<\\/script');
await writeFile(
  uscita,
  html
    .replace(/<script type="importmap">.*?<\/script>\n?/s, '')
    .replace(tag, () => '<script type="module">' + codice + '</script>')
);
console.log(uscita, Math.round(codice.length / 1024) + ' KB');
