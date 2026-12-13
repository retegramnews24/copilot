// Carta da parati a righe dell'atrio (13 dicembre 2026, scelta del proprietario): crema con righe verticali tono su
// tono, classica da circolo. «Dettaglio» dei materiali veri (luci-calcolate.js): R = colore (128 = come il muro),
// G = ruvidità (la riga larga è satinata, più lucida), B = altezza (i filetti appena incisi). Le righe sono verticali
// in ogni muro: l'immagine cambia solo in orizzontale, quindi va bene anche capovolta o specchiata.
// Un'immagine = 0,96 m: quattro volte riga larga satinata da 12 cm tra due filetti, e 12 cm di carta opaca.
// node scripts/carta-righe.mjs public/lobby3d/models/dettaglio-carta-righe.jpg
import sharp from 'sharp';

const W = 2048,
  H = 64,
  periodo = W / 4; // 24 cm
const out = Buffer.alloc(W * H * 3);
for (let x = 0; x < W; x++) {
  const p = (x % periodo) / periodo; // 0..1 dentro un periodo
  const larga = p >= 0.25 && p < 0.75; // la riga satinata (12 cm), al centro del periodo
  // i filetti: 3 mm, 1 cm fuori dai bordi della riga larga, coi bordi morbidi
  const d = Math.min(Math.abs(p - 0.21), Math.abs(p - 0.79)) * periodo; // punti dal centro del filetto
  const filetto = Math.max(0, 1 - Math.max(0, d - 2) / 2);
  const bordo = Math.max(0, 1 - (Math.min(Math.abs(p - 0.25), Math.abs(p - 0.75)) * periodo) / 1.5); // bordo della riga
  const r = 128 - (larga ? 14 : 0) - 34 * filetto - 6 * bordo;
  const g = (larga ? 96 : 140) + 10 * filetto;
  const b = 128 - 40 * filetto;
  for (let y = 0; y < H; y++) {
    const i = (y * W + x) * 3;
    out[i] = Math.round(r);
    out[i + 1] = Math.round(g);
    out[i + 2] = Math.round(b);
  }
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } })
  .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
  .toFile(process.argv[2]);
console.log('scritta', process.argv[2]);
