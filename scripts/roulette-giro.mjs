// Un giro della roulette con la fisica vera (public/roulette-fisica.js), scritto in un file per guardarlo in Blender
// (blender/roulette_giro.py lo mette come animazione su pallina e piatto). Uso:
//   node scripts/roulette-giro.mjs [seme] [numero]
// Senza argomenti: seme 1 e il numero che esce da solo. Stampa anche le fasi del giro.
import { writeFileSync } from 'node:fs';
import { simula, giro } from '../public/roulette-fisica.js';
import { WHEEL } from '../public/roulette-rules.js';

const seed = Number(process.argv[2] ?? 1);
const num = process.argv[3] == null ? null : Number(process.argv[3]);
const g = num == null ? simula(seed) : giro(seed, WHEEL.indexOf(num));
const out = new URL('../blender/textures/giro.json', import.meta.url);
writeFileSync(out, JSON.stringify({ seed, numero: WHEEL[g.casella], frames: g.frames }));
console.log(
  'seme ' +
    seed +
    ': esce ' +
    WHEEL[g.casella] +
    ' dopo ' +
    g.durata.toFixed(1) +
    ' s · fasi ' +
    JSON.stringify(g.fasi)
);
