// Birzebugia (docs/gatto.md): le strade sulla mappa del club. A piedi la gatta deve restare dove ci si può fermare,
// alla quota del pavimento sotto di lei, senza salti di quota e senza curve che tornano indietro (analisi Fable, G4).
// Anche la riserva per aprire la mappa sui telefoni senza DecompressionStream (G12) deve dare la stessa mappa.
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { GRID, MAPPA, gunzip, loadMap } from '../public/lobby3d/gatto-mappa.js';
import { makeNav } from '../public/lobby3d/gatto-strada.js';

const bin = Buffer.from(MAPPA, 'base64');
const grid = await loadMap();
assert.equal(grid.length, GRID.cols * GRID.rows);
assert.deepEqual(Buffer.from(gunzip(new Uint8Array(bin))), zlib.gunzipSync(bin), 'la riserva scompatta la mappa uguale');

const nav = makeNav(grid);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const all = [];
for (let i = 0; i < nav.stand.length; i++) if (nav.stand[i]) all.push(i);

let walks = 0;
for (let k = 0; k < 300; k++) {
  const a = all[Math.floor(rnd() * all.length)], b = all[Math.floor(rnd() * all.length)];
  const path = nav.findPath(a, b);
  if (!path || path.length < 2) continue;
  for (const leg of nav.toLegs(path)) {
    if (leg.kind !== 'walk') continue;
    walks++;
    const pts = leg.pts;
    for (let q = 0; q < pts.length; q++) {
      const p = pts[q], i = nav.toCell(p.x, p.z), where = `strada ${k}, punto ${q} (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`;
      assert.ok(i >= 0 && nav.stand[i], 'fuori da dove ci si può fermare: ' + where);
      assert.ok(Math.abs(nav.heightAt(p.x, p.z) - p.y) <= 0.06, 'quota sbagliata: ' + where);
      if (q > 0) {
        assert.ok(Math.abs(p.y - pts[q - 1].y) <= 0.06, 'salto di quota camminando: ' + where);
        assert.ok(p.s >= pts[q - 1].s, 'lunghezza che torna indietro: ' + where);
      }
      if (q > 0 && q < pts.length - 1) {
        const a1 = Math.atan2(p.x - pts[q - 1].x, p.z - pts[q - 1].z), a2 = Math.atan2(pts[q + 1].x - p.x, pts[q + 1].z - p.z);
        assert.ok(Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))) < 2, 'curva che torna indietro: ' + where);
      }
    }
  }
}
assert.ok(walks > 200, 'abbastanza tratti a piedi provati: ' + walks);

// salti: mai più lunghi di 90 cm (anche in diagonale, G9); flipper e vano della porta del Lunapark chiusi (G7)
let jumpsSeen = 0;
for (let k = 0; k < 300; k++) {
  const a = all[Math.floor(rnd() * all.length)], b = all[Math.floor(rnd() * all.length)];
  const path = nav.findPath(a, b);
  if (!path) continue;
  for (const leg of nav.toLegs(path))
    if (leg.kind === 'jump') {
      jumpsSeen++;
      assert.ok(Math.hypot(leg.to.x - leg.from.x, leg.to.z - leg.from.z) <= 0.91, 'salto troppo lungo: ' + JSON.stringify(leg));
    }
}
assert.ok(jumpsSeen > 20, 'abbastanza salti provati: ' + jumpsSeen);
for (const [x, z] of [[-18.1, -5.4], [-18.1, -4.4], [-13.75, -6.2]])
  for (let dx = -0.3; dx <= 0.3; dx += 0.1)
    for (let dz = -0.3; dz <= 0.3; dz += 0.1) {
      const i = nav.toCell(x + dx, z + dz);
      assert.ok(i < 0 || !nav.stand[i] || (z > -6 && nav.center(i).y < 0.5), 'zona chiusa: ' + (x + dx) + ', ' + (z + dz));
    }
// persone da girare attorno: la strada passa lontano da chi è in piedi in mezzo, se si può
const from = nav.nearestStand(-3, 0, 0), to = nav.nearestStand(3, 0, 0);
const near = (path) => Math.min(...path.map((p) => Math.hypot(nav.center(p.i).x, nav.center(p.i).z)));
assert.ok(near(nav.findPath(from, to)) < 0.3, 'senza persone passa dritto');
assert.ok(near(nav.findPath(from, to, { avoid: [{ x: 0, z: 0 }] })) >= 0.45, 'con una persona in mezzo le gira attorno');
console.log('gatto-strade: ' + walks + ' tratti a piedi a posto');
