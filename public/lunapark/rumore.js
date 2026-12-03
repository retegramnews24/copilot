// Rumore bianco di 2 secondi per i suoni del parco (calcinculo e ruota panoramica). Prima ognuno ne scriveva uno
// uguale e lo teneva in snd.noise; ora uno solo per contesto audio (docs/pulizia-codice.md, tappa 14.27).
const buffers = new WeakMap();

export function noiseBuf(a) {
  let noise = buffers.get(a);
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buffers.set(a, noise);
  }
  return noise;
}
