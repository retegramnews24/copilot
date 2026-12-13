// I JPEG dei materiali veri (dettaglio-<nome>.jpg) dai PNG senza perdite di blender/sale_materiali.py, in %TEMP%\dettagli.
// 4:4:4: i tre canali sono tre cose diverse (colore, ruvidità, rilievo) e il JPEG non deve mescolarli.
// node scripts/dettagli-jpg.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const da = path.join(os.tmpdir(), 'dettagli');
for (const f of fs.readdirSync(da).filter(f => /^dettaglio-.*\.png$/.test(f))) {
  const a = path.join('public', 'lobby3d', 'models', f.replace(/\.png$/, '.jpg'));
  await sharp(path.join(da, f)).removeAlpha().jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(a);
  console.log(a, Math.round(fs.statSync(a).size / 1024) + ' KB');
}
