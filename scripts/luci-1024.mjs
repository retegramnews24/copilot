// Mappe delle luci calcolate a 1024 punti per lato (19 dicembre 2026, scelta del proprietario nel giro 3 delle
// prestazioni, docs/prestazioni.md: «visivamente non è tutta sta differenza»). Blender calcola a 2048 (più pulito) e qui
// l'immagine si rimpicciolisce: un quarto della memoria sulla scheda video (da 22 a 5,6 MB per sala) e un quarto da
// scaricare. I quattro canali non sono colori (rosso, verde e blu sono i tre gruppi di luce, la trasparenza è l'ombra
// d'ambiente, luci-calcolate.js): si fa la media di ogni quadratino di punti canale per canale, senza filtri che
// pescano più in là (mitchell di sharp mescolava ai bordi delle isole i punti vuoti, che sono quasi metà dell'immagine:
// differenza media 10 su 255 contro una media semplice), e la trasparenza non tocca gli altri tre.
//   node scripts/luci-1024.mjs giochi atrio …   (di base tutte le sale calcolate nel codice)
// Dal 30 dicembre 2026 nel gioco c'è il .webp (scripts/luci-leggere.mjs): qui si parte dal .png appena fatto da Blender.
// La lancia anche scripts/sale-luci.mjs dopo il calcolo. Un'immagine già a 1024 resta com'è.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const LATO = 1024;
export const SALE = ['atrio', 'giochi', 'biliardo', 'tavoli', 'cinema', 'bowling'];

export async function rimpicciolisci(sala) {
  const file = join(root, 'public/lobby3d/models', `sala-${sala}-luci.png`);
  if (!existsSync(file)) return `${sala}: niente .png da rimpicciolire`;
  const prima = readFileSync(file);
  const { width, height } = await sharp(prima).metadata();
  if (width <= LATO && height <= LATO) return `${sala}: già ${width}×${height}`;
  const f = width / LATO; // 2 da 2048
  if (!Number.isInteger(f) || height / LATO !== f)
    throw Error(`${sala}: ${width}×${height} non si divide per ${LATO}`);
  const { data } = await sharp(prima).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const tutto = Buffer.alloc(LATO * LATO * 4);
  for (let y = 0; y < LATO; y++)
    for (let x = 0; x < LATO; x++)
      for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let dy = 0; dy < f; dy++)
          for (let dx = 0; dx < f; dx++) s += data[((y * f + dy) * width + x * f + dx) * 4 + c];
        tutto[(y * LATO + x) * 4 + c] = Math.round(s / (f * f));
      }
  const dopo = await sharp(tutto, { raw: { width: LATO, height: LATO, channels: 4 } })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();
  writeFileSync(file, dopo);
  const mb = b => (b.length / 1048576).toFixed(1);
  return `${sala}: ${width}×${height} ${mb(prima)} MB → ${LATO}×${LATO} ${mb(dopo)} MB`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sale = process.argv.slice(2).filter(a => !a.startsWith('--'));
  for (const s of sale.length ? sale : SALE) console.log(await rimpicciolisci(s));
}
