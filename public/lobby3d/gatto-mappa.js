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
