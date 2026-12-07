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
