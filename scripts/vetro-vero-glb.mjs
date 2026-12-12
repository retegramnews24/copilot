// Vetro vero nel glb della sala poker senza ricostruirlo (docs/poker.md, «Vetri veri»): aggiunge ai materiali di
// bicchieri, bottiglie e gocce del lampadario la trasmissione (KHR_materials_transmission) e l'indice di rifrazione
// (KHR_materials_ior), come fa blender/sala_poker_materiali.py (vetro_vero) quando si ricostruisce la sala. Cambia
// solo i materiali: la forma, le coordinate e la mappa delle luci restano.
//   node scripts/vetro-vero-glb.mjs [public/lobby3d/models/sala-poker.glb]
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2] || 'public/lobby3d/models/sala-poker.glb';
const b = readFileSync(file);
const n = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
const vetro = m => /^(pk_vetro|sp_vetro_(?!scuro)|sp_gocce)/.test(m.name || '');
let quanti = 0;
for (const m of j.materials || [])
  if (vetro(m)) {
    m.extensions = {
      ...m.extensions,
      KHR_materials_transmission: { transmissionFactor: 1 },
      KHR_materials_ior: { ior: 1.5 }
    };
    if (m.pbrMetallicRoughness)
      m.pbrMetallicRoughness.roughnessFactor = Math.min(m.pbrMetallicRoughness.roughnessFactor ?? 1, 0.05);
    quanti++;
  }
j.extensionsUsed = [
  ...new Set([...(j.extensionsUsed || []), 'KHR_materials_transmission', 'KHR_materials_ior'])
];
let t = Buffer.from(JSON.stringify(j), 'utf8');
t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 0x20)]);
const resto = b.subarray(20 + n);
const testa = Buffer.alloc(20);
testa.writeUInt32LE(0x46546c67, 0);
testa.writeUInt32LE(2, 4);
testa.writeUInt32LE(20 + t.length + resto.length, 8);
testa.writeUInt32LE(t.length, 12);
testa.writeUInt32LE(0x4e4f534a, 16);
writeFileSync(file, Buffer.concat([testa, t, resto]));
console.log(`vetro vero su ${quanti} materiali di ${file}`);
