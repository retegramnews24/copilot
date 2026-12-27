// Una pagina di prova di anteprima/ in un file solo (codice e three.js compresi), da aprire senza server o da mandare al
// proprietario in chat:  node scripts/pagina-sola.mjs _prova-gt-guida.html uscita.html
import { build } from 'esbuild';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld } from '@gltf-transform/functions';
import draco from 'draco3dgltf';
import { MeshoptDecoder } from 'meshoptimizer';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const radice = resolve(fileURLToPath(new URL('..', import.meta.url)));
// Il riquadro dell'app taglia i file grandi (3,4 MB: non partiva niente): la pagina viaggia compressa e si scompatta da
// sola, e i modelli di Binotto GT ci sono solo se richiesti per nome dopo il file di uscita (di base solo la GT; gli altri
// veicoli prendono l'auto fatta nel codice).
const [pagina, uscita, ...veicoli] = process.argv.slice(2);
if (!veicoli.length) veicoli.push('gt');
if (!pagina || !uscita)
  throw new Error('uso: node scripts/pagina-sola.mjs <pagina di anteprima> <file di uscita>');
const pista = process.argv.includes('--pista') ? process.argv[process.argv.indexOf('--pista') + 1] : '';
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
    // --oggetti nome,nome: gli oggetti famosi da portare dentro la pagina (dalle versioni non compresse in anteprima/)
    b.onLoad({ filter: /binotto-gt[\\/]oggetti\.js$/ }, async ({ path }) => {
      const dentro = {},
        k = process.argv.indexOf('--oggetti');
      for (const nome of k > 0 ? process.argv[k + 1].split(',') : [])
        dentro[nome] = (await readFile(join(radice, `anteprima/_prova-oggetto-${nome}.glb`))).toString(
          'base64'
        );
      const codice = await readFile(path, 'utf8'),
        chiama = '.loadAsync(new URL(`models/${file}.glb`, import.meta.url).href)';
      if (!codice.includes(chiama)) throw new Error('oggetti.js è cambiato: rivedere pagina-sola.mjs');
      return {
        contents:
          codice.replace(
            chiama,
            ".parseAsync(OGGETTI_DENTRO[file] ? Uint8Array.from(atob(OGGETTI_DENTRO[file]), c => c.charCodeAt(0)).buffer : new ArrayBuffer(0), '')"
          ) +
          ';const OGGETTI_DENTRO = ' +
          JSON.stringify(dentro)
      };
    });
    // --pista nome: la pagina parte da lì, con dentro il suo disegno per terra se ce l'ha (fuori-3d.js)
    b.onLoad({ filter: /binotto-gt[\\/]fuori-3d\.js$/ }, async ({ path }) => {
      let codice = await readFile(path, 'utf8');
      const png = join(radice, `public/binotto-gt/models/${pista}-fuori.png`),
        chiama = `new URL('models/${pista}-fuori.png', import.meta.url).href`;
      if (pista && existsSync(png)) {
        if (!codice.includes(chiama)) throw new Error('fuori-3d.js è cambiato: rivedere pagina-sola.mjs');
        codice = codice.replace(
          chiama,
          `'data:image/png;base64,${(await readFile(png)).toString('base64')}'`
        );
      }
      return { contents: codice, resolveDir: dirname(path) };
    });
    b.onLoad({ filter: /_prova-gt-pagina\.js$/ }, async ({ path }) => {
      const codice = await readFile(path, 'utf8'),
        chiama = ": 'spa'),";
      if (pista && !codice.includes(chiama))
        throw new Error('_prova-gt-pagina.js è cambiato: rivedere pagina-sola.mjs');
      return {
        contents: pista ? codice.replace(chiama, `: '${pista}'),`) : codice,
        resolveDir: dirname(path)
      };
    });
    // i modelli delle auto di Binotto GT viaggiano dentro la pagina (gli altri file .glb no), senza la
    // compressione delle forme: il decodificatore è un file a parte e lì non si può caricare
    b.onLoad({ filter: /binotto-gt[\\/]modelli\.js$/ }, async ({ path }) => {
      const dove = join(radice, 'public/binotto-gt/models'),
        dentro = {},
        io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
          'draco3d.decoder': await draco.createDecoderModule(),
          'meshopt.decoder': MeshoptDecoder
        });
      for (const f of await readdir(dove))
        if (veicoli.includes(f.replace('.glb', ''))) {
          const modello = await io.read(join(dove, f));
          for (const e of modello.getRoot().listExtensionsUsed())
            if (/draco|meshopt/i.test(e.extensionName)) e.dispose();
          // numeri arrotondati (un ottavo di millimetro): a occhio uguali, compressi pesano molto meno
          await modello.transform(dedup(), weld());
          const passi = { POSITION: 8192, NORMAL: 128, TEXCOORD_0: 4096 };
          for (const m of modello.getRoot().listMeshes())
            for (const pezzo of m.listPrimitives())
              for (const [nome, k] of Object.entries(passi)) {
                const numeri = pezzo.getAttribute(nome)?.getArray();
                if (numeri instanceof Float32Array)
                  numeri.forEach((v, i) => (numeri[i] = Math.round(v * k) / k));
              }
          dentro[f.slice(0, -4)] = Buffer.from(await io.writeBinary(modello)).toString('base64');
        }
      // i disegni a parte (livrea, carbonio, gomme) dei veicoli compresi
      const disegni = {};
      for (const f of await readdir(dove))
        if (f.endsWith('.webp') && veicoli.includes(f.split('-')[0]))
          disegni[f.slice(0, -5)] =
            'data:image/webp;base64,' + (await readFile(join(dove, f))).toString('base64');
      const codice = await readFile(path, 'utf8'),
        immagine = 'new URL(`models/${file}.webp`, import.meta.url).href',
        chiama = '.loadAsync(new URL(`models/${chi}.glb`, import.meta.url).href)';
      if (!codice.includes(chiama) || !codice.includes(immagine))
        throw new Error('modelli.js è cambiato: rivedere pagina-sola.mjs');
      return {
        contents:
          codice
            .replace(chiama, '.loadAsync(chi)')
            .replace(immagine, 'DISEGNI_DENTRO[file]')
            .replace('caricatore ??= nuovoCaricatore();', 'caricatore ??= { loadAsync: apriModello };') +
          ';const DISEGNI_DENTRO = ' +
          JSON.stringify(disegni) +
          ';const MODELLI = ' +
          JSON.stringify(dentro) +
          `;async function apriModello(chi) {
            if (!MODELLI[chi]) throw Error('modello non compreso in questa pagina');
            return nuovoCaricatore().parseAsync(Uint8Array.from(atob(MODELLI[chi]), c => c.charCodeAt(0)).buffer, '');
          }`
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
  // nel riquadro dell'app la pagina può non avere un indirizzo suo: quelli relativi la fermerebbero subito
  define: { 'import.meta.url': JSON.stringify('https://pagina.invalid/') },
  plugins: [percorsi]
});
const pacco = gzipSync(fatto.outputFiles[0].text, { level: 9 }).toString('base64');
// La scritta «Carico» c'è già nella pagina: se resta lì, il riquadro non fa girare il codice o ha tagliato il file. Un
// errore che ferma la pagina prende il suo posto.
const avvio = `<div id="carico" style="position:fixed;left:0;right:0;top:0;z-index:99;padding:10px;background:#7a1f1f;color:#fff">Carico la pagina… Se questa scritta resta, il riquadro non riesce a far partire il codice.</div>
<script>
window.createImageBitmap = undefined; // le immagini dei modelli si leggono senza rete
(async () => {
  const dice = document.getElementById('carico'),
    guasto = e => dice.isConnected && (dice.textContent = 'La pagina non è partita: ' + (e?.message || e));
  addEventListener('error', guasto);
  try {
    const zip = Uint8Array.from(atob(document.getElementById('pacco').textContent), c => c.charCodeAt(0));
    const s = document.createElement('script');
    s.type = 'module';
    s.textContent =
      (await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).text()) +
      ';document.getElementById("carico").remove()';
    document.body.append(s);
  } catch (e) {
    guasto(e);
  }
})();
</script>`;
const tutto = html
  .replace(/<script type="importmap">.*?<\/script>\n?/s, '')
  .replace(tag, () => `<script type="text/plain" id="pacco">${pacco}</script>\n${avvio}`);
await writeFile(uscita, tutto);
console.log(uscita, Math.round(tutto.length / 1024) + ' KB');
