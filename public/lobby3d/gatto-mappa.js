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
