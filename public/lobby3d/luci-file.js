// File delle luci calcolate, versione leggera (docs/prestazioni.md, «Avvio, giro 3»): gli stessi numeri del .bin che
// scrive Blender, senza perdere niente, in un quarto dello spazio. Lo scrive scripts/luci-leggere.mjs (impacca), lo legge
// luci-calcolate.js (leggi). Per ogni pezzo del json: da quale punto vecchio viene ogni punto nuovo, i triangoli e la mappa.
// Nel file i numeri sono a 16 bit, scritti come differenza dal precedente, prima tutti i byte bassi e poi tutti gli alti,
// e il tutto è compresso (gzip): numeri vicini danno byte quasi uguali, che si comprimono molto.
// Solo conti, niente three.js: lo usano anche lo script e la prova in node.

// i tratti di numeri che si somigliano: [inizio, quanti, passo]; la mappa ha u e v alternati
function tratti(pezzi) {
  const out = [];
  let a = 0;
  for (const { v, i } of pezzi) {
    out.push([a, v, 1], [a + v, i, 1], [a + v + i, v, 2], [a + v + i + 1, v, 2]);
    a += v + i + v * 2;
  }
  return { out, totale: a };
}

// dal .bin di Blender (punti e triangoli a 32 bit, mappa a 16) ai byte da comprimere
export function impacca(pezzi, bin) {
  const { out, totale } = tratti(pezzi);
  const numeri = new Uint16Array(totale);
  let a = 0,
    b = 0;
  for (const { v, i } of pezzi) {
    for (const x of new Uint32Array(bin, a, v + i)) {
      if (x > 65535) throw Error('più di 65.536 punti in un pezzo: non sta in 16 bit');
      numeri[b++] = x;
    }
    a += (v + i) * 4;
    numeri.set(new Uint16Array(bin, a, v * 2), b);
    b += v * 2;
    a += v * 4;
  }
  if (a !== bin.byteLength) throw Error('il .bin non corrisponde ai pezzi del json');
  const byte = new Uint8Array(totale * 2);
  let k = 0;
  for (const [inizio, quanti, passo] of out)
    for (let n = 0, prima = 0; n < quanti; n++) {
      const x = numeri[inizio + n * passo];
      // differenza piccola in meno o in più → numero piccolo (0, -1, 1, -2, 2… → 0, 1, 2, 3, 4…)
      const d = ((x - prima) << 16) >> 16,
        z = ((d << 1) ^ (d >> 31)) & 65535;
      byte[k] = z & 255;
      byte[totale + k++] = z >> 8;
      prima = x;
    }
  return byte;
}

// dai byte già decompressi ai pezzi: [{ remap, indici, uv }] nell'ordine del json
export function spacca(pezzi, byte) {
  const { out, totale } = tratti(pezzi);
  if (byte.length !== totale * 2) throw Error('file delle luci diverso dal json');
  const numeri = new Uint16Array(totale);
  let k = 0;
  for (const [inizio, quanti, passo] of out)
    for (let n = 0, prima = 0; n < quanti; n++) {
      const z = byte[k] | (byte[totale + k++] << 8);
      prima = (prima + ((z >>> 1) ^ -(z & 1))) & 65535;
      numeri[inizio + n * passo] = prima;
    }
  let a = 0;
  return pezzi.map(({ v, i }) => {
    const pezzo = {
      remap: Uint32Array.from(numeri.subarray(a, a + v)),
      indici: Uint32Array.from(numeri.subarray(a + v, a + v + i)),
      uv: numeri.slice(a + v + i, a + v * 3 + i)
    };
    a += v * 3 + i;
    return pezzo;
  });
}

// il file com'è sul server. Decomprime il browser: DecompressionStream c'è dalle stesse versioni della mappa degli
// import (Safari 16.4), senza la quale l'app non parte comunque
export async function leggi(pezzi, file) {
  const flusso = new Response(file).body.pipeThrough(new DecompressionStream('gzip'));
  return spacca(pezzi, new Uint8Array(await new Response(flusso).arrayBuffer()));
}
