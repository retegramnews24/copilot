// Carta da parati coi simboli dei giochi (semi delle carte, pedone degli scacchi, dado, pedina della dama), tono su
// tono, come «dettaglio» dei materiali veri (luci-calcolate.js): R = colore (128 = come il muro, più chiaro sui
// simboli), G = ruvidità (più lucidi i simboli, come una stampa satinata), B = altezza (simboli appena in rilievo).
// L'immagine si salva capovolta: nel gioco si legge senza girarla (ImageBitmap, la prima riga in basso sul muro).
// node scripts/carta-giochi.mjs public/lobby3d/models/dettaglio-carta-giochi.jpg
import sharp from 'sharp';

const L = 1024; // disegno su 1024 punti, immagine di 2048 (i simboli non si vedono a quadretti); un riquadro: 4 colonne × 4 righe di simboli, le colonne dispari scese di mezza riga
const passo = L / 4;
const simboli = {
  cuori:
    '<path d="M0,38 C-10,28 -45,8 -45,-15 C-45,-35 -22,-45 0,-25 C22,-45 45,-35 45,-15 C45,8 10,28 0,38Z"/>',
  picche:
    '<path d="M0,-40 C10,-30 45,-10 45,12 C45,32 22,40 4,24 L10,42 L-10,42 L-4,24 C-22,40 -45,32 -45,12 C-45,-10 -10,-30 0,-40Z"/>',
  quadri: '<path d="M0,-42 L32,0 L0,42 L-32,0Z"/>',
  fiori:
    '<circle cx="0" cy="-20" r="16"/><circle cx="-19" cy="6" r="16"/><circle cx="19" cy="6" r="16"/><circle cx="0" cy="0" r="9"/><path d="M-4,8 L-10,42 L10,42 L4,8Z"/>',
  pedone:
    '<circle cx="0" cy="-26" r="12"/><path d="M-8,-15 L8,-15 L14,22 L-14,22Z"/><rect x="-22" y="21" width="44" height="12" rx="4"/>',
  dado: '<rect x="-32" y="-32" width="64" height="64" rx="10"/><g fill="#000"><circle cx="0" cy="0" r="6.5"/><circle cx="-16" cy="-16" r="6.5"/><circle cx="16" cy="-16" r="6.5"/><circle cx="-16" cy="16" r="6.5"/><circle cx="16" cy="16" r="6.5"/></g>',
  pedina:
    '<circle cx="0" cy="0" r="34"/><circle cx="0" cy="0" r="25" fill="#000"/><circle cx="0" cy="0" r="20"/>'
};
const giro = ['picche', 'cuori', 'pedone', 'quadri', 'fiori', 'dado', 'pedina', 'cuori'];
let corpo = '';
for (let c = 0; c < 4; c++)
  for (let r = -1; r < 5; r++) {
    const x = c * passo + passo / 2;
    const y = r * passo + passo / 2 + (c % 2 ? passo / 2 : 0);
    const nome = giro[(c * 3 + r * 2 + 16) % giro.length];
    corpo += `<g transform="translate(${x},${y}) scale(0.95)">${simboli[nome]}</g>`;
    // un rombetto tra un simbolo e l'altro
    corpo += `<path transform="translate(${x + passo / 2},${y})" d="M0,-7 L5,0 L0,7 L-5,0Z"/>`;
  }
for (let r = -1; r < 5; r++)
  corpo += `<path transform="translate(0,${r * passo + passo})" d="M0,-7 L5,0 L0,7 L-5,0Z"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L * 2}" height="${L * 2}" viewBox="0 0 ${L} ${L}"><rect width="${L}" height="${L}" fill="#000"/><g fill="#fff">${corpo}</g></svg>`;

const maschera = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
const morbida = await sharp(Buffer.from(svg)).greyscale().blur(4.4).raw().toBuffer();
const N = L * 2;
const out = Buffer.alloc(N * N * 3);
for (let i = 0; i < N * N; i++) {
  const m = maschera[i] / 255,
    s = morbida[i] / 255;
  out[i * 3] = Math.round(128 + 30 * m); // più chiari i simboli
  out[i * 3 + 1] = Math.round(128 - 52 * m); // più lucidi
  out[i * 3 + 2] = Math.round(128 + 70 * s); // in rilievo, coi bordi morbidi
}
await sharp(out, { raw: { width: N, height: N, channels: 3 } })
  .flip()
  // 4:4:4: i tre canali sono tre cose diverse, il JPEG non deve mescolarli (era la causa dei bordi a quadretti)
  .jpeg({ quality: 95, chromaSubsampling: '4:4:4' })
  .toFile(process.argv[2]);
console.log('scritta', process.argv[2]);
