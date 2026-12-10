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
