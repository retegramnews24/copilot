// Scrive il tabellone della roulette (public/roulette-tavolo.js) in blender/textures/tavolo.json, per disegnarlo sul
// panno in Blender (blender/roulette_tavolo.py). Uso: node scripts/roulette-tavolo.mjs
import { writeFileSync } from 'node:fs';
import { zones, FELT, GRID, LAYOUT } from '../public/roulette-tavolo.js';

writeFileSync(
  new URL('../blender/textures/tavolo.json', import.meta.url),
  JSON.stringify({ felt: FELT, grid: GRID, layout: LAYOUT, zones: zones() })
);
console.log('tabellone scritto:', zones().length, 'caselle');
