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
