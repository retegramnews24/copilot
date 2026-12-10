// Mappa delle altezze del club per Birzebugia (docs/gatto.md, «Rifare la mappa»), misurata sulla Lobby vera.
// Celle di 10 cm da x -19 a 19 (380 colonne) e da z -16 a 20,6 (366 righe), riga dopo riga. Un byte per cella:
// 255 = non ci si sta (muro, oggetto alto, fuori dalle sale, Zona, Lunapark, sala segreta), altrimenti altezza della
// superficie in cm + 100 (pavimento = 100, rampa del cinema da 40 a 100, sedie, poltrone, tavoli, flipper…).
// Misurata con la tenda del cinema aperta; i buchi di una cella tra due pavimenti uguali (attacchi tra i pavimenti
// delle sale) sono riempiti. Compressa con gzip e scritta in base64.
export const GRID = { x0: -19, z0: -16, cell: 0.1, cols: 380, rows: 366 };
export const MAPPA =
  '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';

let grid = null;
// la mappa scompattata (una volta sola): Uint8Array di cols × rows
export async function loadMap() {
  if (grid) return grid;
  const bin = Uint8Array.from(atob(MAPPA), (c) => c.charCodeAt(0));
  // gli iPhone prima di iOS 16.4 non hanno DecompressionStream: lì la mappa si scompatta a mano (analisi Fable, G12)
  if (typeof DecompressionStream === 'undefined') return (grid = gunzip(bin));
  const out = new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip')));
  grid = new Uint8Array(await out.arrayBuffer());
  return grid;
}

// gzip scompattato a mano (inflate, RFC 1951): piccolo e lento, ma per i 7 KB della mappa basta
export function gunzip(src) {
  let p = 10;
  const flg = src[3];
  if (flg & 4) p += 2 + (src[p] | (src[p + 1] << 8));
  if (flg & 8) while (src[p++]);
  if (flg & 16) while (src[p++]);
  if (flg & 2) p += 2;
  let out = new Uint8Array(1 << 18), n = 0, bit = 0, buf = 0;
  const bits = (k) => { while (bit < k) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; bit -= k; return v; };
  const put = (b) => { if (n === out.length) { const o = new Uint8Array(n * 2); o.set(out); out = o; } out[n++] = b; };
  // tabella di Huffman: quanti codici per lunghezza e simboli in ordine
  const table = (lens) => {
    const count = new Uint16Array(16), sym = new Uint16Array(lens.length), off = new Uint16Array(16);
    for (const l of lens) count[l]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) off[i] = off[i - 1] + count[i - 1];
    for (let i = 0; i < lens.length; i++) if (lens[i]) sym[off[lens[i]]++] = i;
    return { count, sym };
  };
  const decode = (t) => {
    let code = 0, first = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      const c = t.count[l];
      if (code - c < first) return t.sym[index + (code - first)];
      index += c; first = (first + c) << 1; code <<= 1;
    }
    throw new Error('mappa della gatta rovinata');
  };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  for (let last = 0; !last; ) {
    last = bits(1);
    const type = bits(2);
    if (type === 0) {
      buf = 0; bit = 0;
      const len = src[p] | (src[p + 1] << 8);
      p += 4;
      for (let i = 0; i < len; i++) put(src[p++]);
      continue;
    }
    let lit, dist;
    if (type === 1) {
      const l = new Uint8Array(288);
      l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288);
      lit = table(l); dist = table(new Uint8Array(30).fill(5));
    } else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
      const ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = new Uint8Array(19);
      for (let i = 0; i < nc; i++) cl[ord[i]] = bits(3);
      const ct = table(cl), all = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd; ) {
        const s = decode(ct);
        if (s < 16) all[i++] = s;
        else if (s === 16) { const v = all[i - 1]; for (let r = 3 + bits(2); r--; ) all[i++] = v; }
        else if (s === 17) i += 3 + bits(3);
        else i += 11 + bits(7);
      }
      lit = table(all.subarray(0, nl)); dist = table(all.subarray(nl));
    }
    for (;;) {
      const s = decode(lit);
      if (s < 256) put(s);
      else if (s === 256) break;
      else {
        const k = s - 257, len = LB[k] + bits(LE[k]), d = decode(dist), back = DB[d] + bits(DE[d]);
        for (let i = 0; i < len; i++) put(out[n - back]);
      }
    }
  }
  return out.slice(0, n);
}
