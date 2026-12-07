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
