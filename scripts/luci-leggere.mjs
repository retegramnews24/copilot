// File delle luci calcolate più leggeri, senza perdere niente (docs/prestazioni.md, «Avvio, giro 3»): dopo il calcolo di
// Blender <sala>-luci.bin diventa <sala>-luci.gz (public/lobby3d/luci-file.js) e <sala>-luci.png diventa .webp senza
// perdita. Ogni file si rilegge e si confronta con l'originale prima di toglierlo.
//   node scripts/luci-leggere.mjs          -> tutte le sale che hanno ancora .bin o .png
//   node scripts/luci-leggere.mjs giochi   -> solo quella
// Lo lancia da solo scripts/sale-luci.mjs. Per la sala poker (blender/sala_poker_luci.py) si lancia a mano.
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { impacca, leggi } from '../public/lobby3d/luci-file.js';

const cartella = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'public/lobby3d/models');
const mb = b => (b.length / 1e6).toFixed(2);
const uguali = (a, b) =>
  Buffer.compare(
    Buffer.from(a.buffer, a.byteOffset, a.byteLength),
    Buffer.from(b.buffer, b.byteOffset, b.byteLength)
  ) === 0;

export async function alleggerisci(sala) {
  const base = join(cartella, `sala-${sala}-luci`),
    detto = [];
  if (existsSync(base + '.bin')) {
    const file = readFileSync(base + '.bin'),
      bin = new Uint8Array(file).buffer;
    const { pezzi } = JSON.parse(readFileSync(base + '.json', 'utf8'));
    const gz = gzipSync(impacca(pezzi, bin), { level: 9 });
    let a = 0;
    (await leggi(pezzi, gz)).forEach((p, n) => {
      const { v, i } = pezzi[n];
      const vero = [new Uint32Array(bin, a, v), new Uint32Array(bin, a + v * 4, i)];
      vero.push(new Uint16Array(bin, a + (v + i) * 4, v * 2));
      a += v * 8 + i * 4;
      if (![p.remap, p.indici, p.uv].every((x, k) => uguali(x, vero[k])))
        throw Error(`${sala}: il pezzo ${n} riletto non è uguale`);
    });
    writeFileSync(base + '.gz', gz);
    unlinkSync(base + '.bin');
    detto.push(`forme ${mb(file)} → ${mb(gz)} MB`);
  }
  if (existsSync(base + '.png')) {
    const png = readFileSync(base + '.png');
    // exact: i punti trasparenti tengono il loro colore (la trasparenza qui è l'ombra d'ambiente)
    const webp = await sharp(png).webp({ lossless: true, exact: true, effort: 6, quality: 100 }).toBuffer();
    const punti = x => sharp(x).ensureAlpha().raw().toBuffer();
    if (!uguali(await punti(png), await punti(webp))) throw Error(sala + ': immagine riletta diversa');
    writeFileSync(base + '.webp', webp);
    unlinkSync(base + '.png');
    detto.push(`immagine ${mb(png)} → ${mb(webp)} MB`);
  }
  return sala + ': ' + (detto.join(', ') || 'già a posto');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const scelte = process.argv.slice(2);
  const sale = scelte.length
    ? scelte
    : readdirSync(cartella)
        .map(f => f.match(/^sala-(\w+)-luci\.json$/)?.[1])
        .filter(Boolean);
  for (const s of sale) console.log(await alleggerisci(s));
}
