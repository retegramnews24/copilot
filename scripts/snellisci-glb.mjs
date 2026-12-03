// Snellisce le animazioni di un modello .glb esportato da Blender (analisi Fable sulla gatta, G20: 2.432 canali su 2.964
// non cambiavano mai). Per ogni canale: se resta sempre uguale alla posa di riposo dell'osso si toglie (three.js
// rimette da solo la posa di riposo); se resta sempre uguale a un altro valore tiene un fotogramma solo; altrimenti
// toglie i fotogrammi che stanno già sulla retta tra il precedente e il seguente. Poi riscrive il file con i soli dati
// usati. Mesh, materiali, immagini e ossa restano come sono.
//   node scripts/snellisci-glb.mjs entrata.glb uscita.glb
import { readFileSync, writeFileSync } from 'node:fs';

const [src, dst] = process.argv.slice(2);
if (!src || !dst) throw Error('uso: node scripts/snellisci-glb.mjs entrata.glb uscita.glb');
const EPS = 1e-5,
  LINE = 2e-4;

const glb = readFileSync(src);
const jsonLen = glb.readUInt32LE(12);
const j = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
const binStart = 20 + jsonLen + 8,
  binLen = glb.readUInt32LE(20 + jsonLen);
const bin = glb.subarray(binStart, binStart + binLen);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

const readFloats = ai => {
  const a = j.accessors[ai],
    v = j.bufferViews[a.bufferView],
    n = SIZE[a.type];
  if (a.componentType !== 5126 || (v.byteStride && v.byteStride !== n * 4))
    throw Error('accessor ' + ai + ' non è float semplice');
  const off = (v.byteOffset || 0) + (a.byteOffset || 0);
  return {
    n,
    data: new Float32Array(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * n * 4))
  };
};
const rest = (node, path) =>
  node[path] || (path === 'rotation' ? [0, 0, 0, 1] : path === 'scale' ? [1, 1, 1] : [0, 0, 0]);

// nuovi dati delle animazioni: [{ times: Float32Array, values: Float32Array, n }]
const out = [];
let before = 0,
  kept = 0,
  single = 0,
  keysBefore = 0,
  keysAfter = 0;
for (const anim of j.animations || []) {
  const channels = [],
    samplers = [];
  for (const ch of anim.channels) {
    before++;
    const s = anim.samplers[ch.sampler],
      node = j.nodes[ch.target.node];
    const times = readFloats(s.input).data,
      { n, data } = readFloats(s.output);
    if (s.interpolation === 'CUBICSPLINE') throw Error('interpolazione cubica non gestita');
    const count = times.length;
    keysBefore += count;
    const r = rest(node, ch.target.path);
    let constant = true,
      atRest = true;
    for (let k = 0; k < count && constant; k++)
      for (let c = 0; c < n; c++) {
        if (Math.abs(data[k * n + c] - data[c]) > EPS) constant = false;
        if (Math.abs(data[k * n + c] - r[c]) > EPS) atRest = false;
      }
    // quaternioni: q e -q sono la stessa rotazione
    if (
      constant &&
      !atRest &&
      ch.target.path === 'rotation' &&
      r.every((x, c) => Math.abs(-data[c] - x) <= EPS)
    )
      atRest = true;
    if (constant && atRest) continue;
    let keep;
    if (constant) {
      keep = [0];
      single++;
    } else {
      keep = [0];
      for (let k = 1; k < count - 1; k++) {
        const a = keep[keep.length - 1],
          t = (times[k] - times[a]) / (times[k + 1] - times[a]);
        let onLine = true;
        // il fotogramma k sta sulla retta tra l'ultimo tenuto e il seguente (e così tutti quelli saltati in mezzo)
        for (let m = a + 1; m <= k && onLine; m++) {
          const tm = (times[m] - times[a]) / (times[k + 1] - times[a]);
          for (let c = 0; c < n; c++)
            if (
              Math.abs(data[a * n + c] + (data[(k + 1) * n + c] - data[a * n + c]) * tm - data[m * n + c]) >
              LINE
            ) {
              onLine = false;
              break;
            }
        }
        if (!onLine || t < 0) keep.push(k);
      }
      keep.push(count - 1);
    }
    kept++;
    keysAfter += keep.length;
    const tt = new Float32Array(keep.length),
      vv = new Float32Array(keep.length * n);
    keep.forEach((k, q) => {
      tt[q] = times[k];
      for (let c = 0; c < n; c++) vv[q * n + c] = data[k * n + c];
    });
    samplers.push({ times: tt, values: vv, n, interpolation: s.interpolation || 'LINEAR' });
    channels.push({ sampler: samplers.length - 1, target: ch.target });
  }
  out.push({ name: anim.name, channels, samplers });
}

// accessor usati fuori dalle animazioni (mesh, ossa) e immagini: si tengono così come sono
const usedAcc = new Set(),
  usedView = new Set();
for (const m of j.meshes || [])
  for (const p of m.primitives) {
    for (const a of Object.values(p.attributes)) usedAcc.add(a);
    if (p.indices != null) usedAcc.add(p.indices);
    for (const t of p.targets || []) for (const a of Object.values(t)) usedAcc.add(a);
  }
for (const s of j.skins || []) if (s.inverseBindMatrices != null) usedAcc.add(s.inverseBindMatrices);
for (const a of usedAcc) usedView.add(j.accessors[a].bufferView);
for (const im of j.images || []) if (im.bufferView != null) usedView.add(im.bufferView);

const chunks = [];
let size = 0;
const append = bytes => {
  const pad = (4 - (size % 4)) % 4;
  if (pad) {
    chunks.push(Buffer.alloc(pad));
    size += pad;
  }
  const at = size;
  chunks.push(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  size += bytes.byteLength;
  return at;
};
const views = [],
  viewMap = new Map();
for (const vi of [...usedView].sort((a, b) => a - b)) {
  const v = j.bufferViews[vi];
  const at = append(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  viewMap.set(vi, views.length);
  views.push({ ...v, buffer: 0, byteOffset: at });
}
const accessors = [],
  accMap = new Map();
for (const ai of [...usedAcc].sort((a, b) => a - b)) {
  accMap.set(ai, accessors.length);
  accessors.push({ ...j.accessors[ai], bufferView: viewMap.get(j.accessors[ai].bufferView) });
}
const TYPE = { 1: 'SCALAR', 3: 'VEC3', 4: 'VEC4' };
// tutti i dati delle animazioni in un blocco solo; i tempi uguali (stessi fotogrammi) si scrivono una volta
const animChunks = [],
  sameTimes = new Map();
let animSize = 0;
const animView = views.length;
views.push(null);
const floatAccessor = (arr, n, minmax) => {
  const key = minmax ? Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength).toString('base64') : null;
  if (key && sameTimes.has(key)) return sameTimes.get(key);
  animChunks.push(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength));
  const acc = {
    bufferView: animView,
    byteOffset: animSize,
    componentType: 5126,
    count: arr.length / n,
    type: TYPE[n]
  };
  animSize += arr.byteLength;
  if (minmax) {
    acc.min = [Math.min(...arr)];
    acc.max = [Math.max(...arr)];
  }
  accessors.push(acc);
  if (key) sameTimes.set(key, accessors.length - 1);
  return accessors.length - 1;
};
j.animations = out.map(a => ({
  name: a.name,
  channels: a.channels,
  samplers: a.samplers.map(s => ({
    input: floatAccessor(s.times, 1, true),
    output: floatAccessor(s.values, s.n, false),
    interpolation: s.interpolation
  }))
}));
views[animView] = {
  buffer: 0,
  byteOffset: append(Buffer.concat(animChunks, animSize)),
  byteLength: animSize
};
for (const m of j.meshes || [])
  for (const p of m.primitives) {
    for (const k of Object.keys(p.attributes)) p.attributes[k] = accMap.get(p.attributes[k]);
    if (p.indices != null) p.indices = accMap.get(p.indices);
    for (const t of p.targets || []) for (const k of Object.keys(t)) t[k] = accMap.get(t[k]);
  }
for (const s of j.skins || [])
  if (s.inverseBindMatrices != null) s.inverseBindMatrices = accMap.get(s.inverseBindMatrices);
for (const im of j.images || []) if (im.bufferView != null) im.bufferView = viewMap.get(im.bufferView);
j.accessors = accessors;
j.bufferViews = views;
const newBin = Buffer.concat(chunks, size);
const binPadded = Buffer.concat([newBin, Buffer.alloc((4 - (newBin.length % 4)) % 4)]);
j.buffers = [{ byteLength: binPadded.length }];
let text = Buffer.from(JSON.stringify(j), 'utf8');
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(12),
  jh = Buffer.alloc(8),
  bh = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + 8 + text.length + 8 + binPadded.length, 8);
jh.writeUInt32LE(text.length, 0);
jh.writeUInt32LE(0x4e4f534a, 4);
bh.writeUInt32LE(binPadded.length, 0);
bh.writeUInt32LE(0x004e4942, 4);
writeFileSync(dst, Buffer.concat([head, jh, text, bh, binPadded]));
console.log(
  `canali ${before} -> ${kept} (${single} con un fotogramma solo), fotogrammi ${keysBefore} -> ${keysAfter}, ` +
    `file ${(glb.length / 1e6).toFixed(2)} MB -> ${((12 + 16 + text.length + binPadded.length) / 1e6).toFixed(2)} MB`
);
