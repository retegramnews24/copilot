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
