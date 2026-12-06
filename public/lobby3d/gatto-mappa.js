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
