// Fa le strisce dei rulli delle slot moderne (public/slot-moderne-rules.js, docs/slot.md) e dice quanto
// restituiscono, quanto spesso escono giri gratis, minigiochi e jackpot. Uso: node scripts/slot-moderne-strisce.mjs [giri]
// Le quantità di ogni simbolo per rullo stanno qui sotto (COUNTS); le strisce stampate vanno copiate in STRIPS.
import {
  STRIPS,
  SPECIAL,
  BONUS,
  MODERN_MACHINES,
  modernOdds,
  bonusAverage,
  seeded
} from '../public/slot-moderne-rules.js';

export { seeded };

// per ogni rullo: quanti 10, J, Q, K, A, simboli 1-4 del tema, speciale, bonus (solo sui rulli 1, 3 e 5)
export const COUNTS = [
  [3, 3, 4, 4, 4, 3, 3, 3, 4, 1, 2],
  [4, 4, 4, 4, 4, 3, 3, 3, 4, 1, 0],
  [3, 3, 4, 4, 4, 3, 3, 4, 3, 1, 2],
  [4, 4, 4, 4, 4, 3, 3, 4, 3, 1, 0],
  [3, 3, 4, 4, 4, 3, 3, 4, 3, 1, 2]
];

// una striscia mescolata: i simboli uguali mai vicini, lo speciale e il bonus mai due volte in tre di fila (così
// sullo schermo ce n'è al massimo uno per rullo)
function strip(counts, rnd) {
  for (let tries = 0; tries < 20000; tries++) {
    const bag = counts.flatMap((n, s) => Array(n).fill(s));
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const L = bag.length;
    const ok = bag.every(
      (s, i) => s !== bag[(i + 1) % L] && ((s !== SPECIAL && s !== BONUS) || bag[(i + 2) % L] !== s)
    );
    if (ok) return bag;
  }
  throw new Error('striscia impossibile');
}

if (import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const spins = Number(process.argv[2]) || 2_000_000;
  const rnd = seeded(2026);
  STRIPS.length = 0;
  for (const c of COUNTS) STRIPS.push(strip(c, rnd));
  console.log('STRIPS = ' + JSON.stringify(STRIPS));
  for (const m of MODERN_MACHINES) {
    const avg = bonusAverage(m),
      o = modernOdds(spins, seeded(7), avg);
    console.log(
      m +
        ': minigioco ' +
        avg.toFixed(1) +
        ' × puntata, 1 su ' +
        Math.round(1 / o.bonus) +
        ' · gettoni ' +
        (o.back * 100).toFixed(1) +
        '% · jackpot 1 su ' +
        Math.round(1 / o.jackpot) +
        ' · giri gratis 1 su ' +
        Math.round(1 / o.free) +
        ' · in tutto ' +
        (o.total * 100).toFixed(1) +
        '%'
    );
  }
}
