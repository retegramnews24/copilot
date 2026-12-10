// Birzebugia: la strada sulla mappa delle altezze del club (gatto-mappa.js, docs/gatto.md).
// Si cammina tra celle alla stessa altezza (al massimo 5 cm di differenza: rampa del cinema), si salta tra livelli
// diversi (su fino a 1,1 m, giù fino a 1,3 m, lungo fino a 90 cm). Il gatto sta in una cella solo se attorno, per
// 15 cm, la superficie è piana: così non cammina sugli spigoli e sui braccioli stretti.
import { GRID } from './gatto-mappa.js?v=656b19fd1a';

const { x0, z0, cell, cols, rows } = GRID;
const BLOCK = 255, FLOOR = 100;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// zone chiuse per la gatta: i due flipper contro il muro di fondo della sala giochi (GT_AT e FLIPPER_AT di
// flipper3d.js: centro x -10,42 / -9,38, z 5,16 / 5,2, girati verso la sala) sopra i 50 cm, e il vano della porta del
// Lunapark (LUNA in lunapark-door.js: x -13,75 ± 0,7, nella parete della sala giochi a z -6,15)
const CLOSED = [
  { x0: -10.96, x1: -8.92, z0: 4.2, z1: 5.98, minY: 0.5 },
  { x0: -14.5, x1: -13.0, z0: -6.6, z1: -5.9, minY: -1 }
];

export function makeNav(grid) {
  const n = cols * rows;
  const H = (i) => (grid[i] - FLOOR) / 100;
  // dove ci si può fermare: piano per 15 cm attorno
  const stand = new Uint8Array(n);
  // quanto si è vicini a un ostacolo (per tenersi lontani dai muri camminando)
  const near = new Uint8Array(n);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (grid[i] === BLOCK) continue;
      let ok = true, wall = 0;
      for (let dr = -2; dr <= 2 && ok; dr++)
        for (let dc = -2; dc <= 2; dc++) {
          const rr = r + dr, cc = c + dc;
          const far = dr * dr + dc * dc;
          if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) { ok = false; break; }
          const v = grid[rr * cols + cc];
          if (far <= 2 && (v === BLOCK || Math.abs(v - grid[i]) > 4)) { ok = false; break; }
          if (v === BLOCK || Math.abs(v - grid[i]) > 4) wall = Math.max(wall, 3 - Math.floor(Math.sqrt(far)));
        }
      if (ok) { stand[i] = 1; near[i] = wall; }
    }
  // vetri che la mappa non vede (scelta del proprietario, analisi Fable G7): mai sui flipper (sopra c'è il vetro) né
  // nel vano della porta a vetri del Lunapark
  for (const b of CLOSED)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = x0 + (c + 0.5) * cell, z = z0 + (r + 0.5) * cell, i = r * cols + c;
        if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && (grid[i] - FLOOR) / 100 >= b.minY) stand[i] = 0;
      }

  const toCell = (x, z) => {
    const c = Math.floor((x - x0) / cell), r = Math.floor((z - z0) / cell);
    return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
  };
  const center = (i) => ({ x: x0 + ((i % cols) + 0.5) * cell, z: z0 + (Math.floor(i / cols) + 0.5) * cell, y: H(i) });
  const heightAt = (x, z) => { const i = toCell(x, z); return i < 0 || grid[i] === BLOCK ? null : H(i); };
  // la cella libera più vicina (entro r celle) alla stessa altezza circa (o qualsiasi, se y è null)
  function nearestStand(x, z, y = null, maxR = 12) {
    const i0 = toCell(x, z);
    if (i0 < 0) return -1;
    const c0 = i0 % cols, r0 = Math.floor(i0 / cols);
    let best = -1, bd = 1e9;
    for (let dr = -maxR; dr <= maxR; dr++)
      for (let dc = -maxR; dc <= maxR; dc++) {
        const c = c0 + dc, r = r0 + dr;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const i = r * cols + c;
        if (!stand[i]) continue;
        const d = dc * dc + dr * dr + (y == null ? 0 : Math.abs(H(i) - y) * 400);
        if (d < bd) { bd = d; best = i; }
      }
    return best;
  }

  // salti possibili da una cella: in 8 direzioni, da 30 a 90 cm di distanza vera (in diagonale le celle sono più
  // lunghe: prima si arrivava a 1,27 m, analisi Fable G9), verso una cella dove ci si può fermare a un'altra altezza.
  // Le celle «ostacolo» (al massimo due di fila) si saltano solo subito prima dell'arrivo: il bordo del mobile su cui
  // si atterra, come la sponda del calcio balilla; uno schienale o un oggetto sottile a metà strada ferma il salto.
  // Calcolati una volta per cella e tenuti (G11).
  const jumpCache = new Array(n);
  function jumps(i) {
    if (jumpCache[i]) return jumpCache[i];
    const out = [];
    const c0 = i % cols, r0 = Math.floor(i / cols), h0 = grid[i];
    for (const [dc, dr] of DIRS) {
      let blocked = 0, top = 0;
      const step = dc && dr ? Math.SQRT2 * cell : cell;
      for (let k = 1; k * step <= 0.9 + 1e-6; k++) {
        const c = c0 + dc * k, r = r0 + dr * k;
        if (c < 0 || r < 0 || c >= cols || r >= rows) break;
        const j = r * cols + c, v = grid[j];
        if (v === BLOCK) { if (++blocked > 2) break; continue; }
        const dh = v - h0;
        // il salto passa sopra un bordo alto al massimo 25 cm più della partenza o dell'arrivo; niente di più alto
        // in mezzo
        const landing = k >= 3 && stand[j] && (dh > 14 || dh < -14) && dh <= 110 && dh >= -130 && top <= Math.max(h0, v) + 25;
        if (landing) { out.push(j); break; }
        if (blocked) break; // ostacolo a metà strada
        if (v > h0 + 110) break; // in mezzo c'è qualcosa di troppo alto
        top = Math.max(top, v);
        if (Math.abs(dh) <= 4 && stand[j]) break; // stesso livello: ci si arriva camminando
      }
    }
    return (jumpCache[i] = out);
  }

  // A*: [indici delle celle], con «jump» segnato dove si salta. Tabelle fisse riusate a ogni ricerca (prima Map nuove
  // ogni volta: fino a 48 ms per strada, G11). avoid: [{x, z}] persone in piedi da girare attorno (50 cm, G7): ci si
  // passa vicino solo se non c'è altra strada.
  const gArr = new Float64Array(n), cameArr = new Int32Array(n), howArr = new Uint8Array(n), stamp = new Uint32Array(n);
  const avoidStamp = new Uint32Array(n);
  let gen = 0;
  function findPath(fromI, toI, { avoid = [], maxNodes = 60000 } = {}) {
    if (fromI < 0 || toI < 0 || !stand[toI]) return null;
    gen++;
    const R = Math.round(0.5 / cell);
    for (const p of avoid) {
      const i0 = toCell(p.x, p.z);
      if (i0 < 0) continue;
      const pc = i0 % cols, pr = Math.floor(i0 / cols);
      for (let dr = -R; dr <= R; dr++)
        for (let dc = -R; dc <= R; dc++) {
          const c = pc + dc, r = pr + dr;
          if (dc * dc + dr * dr <= R * R && c >= 0 && r >= 0 && c < cols && r < rows) avoidStamp[r * cols + c] = gen;
        }
    }
    const fs = [], is = [];
    const push = (i, f) => {
      let k = fs.length;
      fs.push(f); is.push(i);
      while (k) { const p = (k - 1) >> 1; if (fs[p] <= f) break; fs[k] = fs[p]; is[k] = is[p]; k = p; }
      fs[k] = f; is[k] = i;
    };
    const pop = () => {
      const top = is[0], lf = fs.pop(), li = is.pop(), len = fs.length;
      if (len) {
        let k = 0;
        for (;;) { const l = 2 * k + 1, r = l + 1; let m = -1, mf = lf; if (l < len && fs[l] < mf) { m = l; mf = fs[l]; } if (r < len && fs[r] < mf) { m = r; mf = fs[r]; } if (m < 0) break; fs[k] = fs[m]; is[k] = is[m]; k = m; }
        fs[k] = lf; is[k] = li;
      }
      return top;
    };
    const G = (i) => (stamp[i] === gen ? gArr[i] : 1e9);
    const set = (i, g, from, jump) => { stamp[i] = gen; gArr[i] = g; cameArr[i] = from; howArr[i] = jump; };
    const tc = toI % cols, tr = Math.floor(toI / cols);
    const est = (i) => Math.hypot((i % cols) - tc, Math.floor(i / cols) - tr) + Math.abs(grid[i] - grid[toI]) * 0.05;
    set(fromI, 0, -1, 0);
    push(fromI, est(fromI));
    let seen = 0, found = fromI === toI;
    while (fs.length) {
      const i = pop();
      if (i === toI) { found = true; break; }
      if (++seen > maxNodes) return null;
      const gi = gArr[i], c0 = i % cols, r0 = Math.floor(i / cols);
      for (const [dc, dr] of DIRS) {
        const c = c0 + dc, r = r0 + dr;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const j = r * cols + c;
        if (!stand[j] || Math.abs(grid[j] - grid[i]) > 4) continue;
        if (dc && dr && (!stand[r0 * cols + c] || !stand[r * cols + c0])) continue;
        const cost = gi + (dc && dr ? 1.414 : 1) + near[j] * 0.6 + (avoidStamp[j] === gen ? 6 : 0);
        if (cost < G(j)) { set(j, cost, i, 0); push(j, cost + est(j)); }
      }
      for (const j of jumps(i)) {
        const cost = gi + 6 + Math.hypot((j % cols) - c0, Math.floor(j / cols) - r0) + Math.abs(grid[j] - grid[i]) * 0.05;
        if (cost < G(j)) { set(j, cost, i, 1); push(j, cost + est(j)); }
      }
    }
    if (!found) return null;
    const path = [];
    for (let i = toI; i >= 0; i = stamp[i] === gen ? cameArr[i] : -1) {
      path.push({ i, jump: howArr[i] === 1 });
      if (i === fromI) break;
    }
    return path.reverse();
  }
  // linea dritta tutta alla stessa altezza e dove ci si può fermare (per accorciare le curve del percorso)
  function lineOk(a, b) {
    const pa = center(a), pb = center(b);
    const steps = Math.ceil(Math.hypot(pb.x - pa.x, pb.z - pa.z) / (cell * 0.5));
    let prev = grid[a];
    for (let k = 1; k <= steps; k++) {
      const i = toCell(pa.x + ((pb.x - pa.x) * k) / steps, pa.z + ((pb.z - pa.z) * k) / steps);
      if (i < 0 || !stand[i] || Math.abs(grid[i] - prev) > 4 || near[i] > 1) return false;
      prev = grid[i];
    }
    return true;
  }

  // dal percorso a tratti: camminate (punti lisci ogni 5 cm, con l'altezza) e salti
  function toLegs(path) {
    const legs = [];
    let run = [path[0].i];
    const flush = () => {
      if (run.length > 1) legs.push({ kind: 'walk', pts: smooth(run) });
      run = [];
    };
    for (let k = 1; k < path.length; k++) {
      if (path[k].jump) {
        flush();
        const a = center(path[k - 1].i), b = center(path[k].i);
        legs.push({ kind: 'jump', from: a, to: b });
        run = [path[k].i];
      } else run.push(path[k].i);
    }
    flush();
    return legs;
  }
  function smooth(run) {
    // tiene solo le celle dove la linea dritta smette di andare bene
    const keep = [run[0]];
    let k = 0;
    while (k < run.length - 1) {
      let far = k + 1;
      for (let j = run.length - 1; j > k + 1; j--) if (lineOk(run[k], run[j])) { far = j; break; }
      keep.push(run[far]);
      k = far;
    }
    const ctrl = keep.map(center);
    // curva Catmull-Rom «centripeta» tra i punti tenuti (non fa cappi né riccioli quando i punti sono a distanze
    // diverse), campionata ogni 5 cm. Un tratto di curva vale solo se tutti i suoi punti stanno dove ci si può fermare,
    // lontani dai muri e alla quota della linea dritta; se no tutto il tratto resta dritto (prima si mescolavano punti
    // della curva e della linea: zig-zag, mobili attraversati e quote sbagliate, analisi Fable G4)
    const pts = [];
    const knot = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b.x - a.x, b.z - a.z)));
    for (let s = 0; s < ctrl.length - 1; s++) {
      const p1 = ctrl[s], p2 = ctrl[s + 1];
      const p0 = s > 0 ? ctrl[s - 1] : { x: 2 * p1.x - p2.x, z: 2 * p1.z - p2.z };
      const p3 = s + 2 < ctrl.length ? ctrl[s + 2] : { x: 2 * p2.x - p1.x, z: 2 * p2.z - p1.z };
      const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
      const len = Math.hypot(p2.x - p1.x, p2.z - p1.z), m = Math.max(1, Math.ceil(len / 0.05));
      const seg = [];
      let ok = true;
      for (let q = 0; q < m && ok; q++) {
        const k = q / m, t = t1 + (t2 - t1) * k;
        // Barry-Goldman: tre interpolazioni, poi due, poi una
        const L = (a, b, ta, tb) => (ta === tb ? a : { x: (a.x * (tb - t) + b.x * (t - ta)) / (tb - ta), z: (a.z * (tb - t) + b.z * (t - ta)) / (tb - ta) });
        const a1 = L(p0, p1, 0, t1), a2 = L(p1, p2, t1, t2), a3 = L(p2, p3, t2, t3);
        const b1 = L(a1, a2, 0, t2), b2 = L(a2, a3, t1, t3), c = L(b1, b2, t1, t2);
        const i = toCell(c.x, c.z), want = p1.y + (p2.y - p1.y) * k;
        if (i < 0 || !stand[i] || near[i] > 2 || Math.abs(H(i) - want) > 0.05) ok = false;
        else seg.push({ x: c.x, z: c.z, y: H(i) });
      }
      if (!ok) {
        seg.length = 0;
        for (let q = 0; q < m; q++) {
          const k = q / m, x = p1.x + (p2.x - p1.x) * k, z = p1.z + (p2.z - p1.z) * k;
          seg.push({ x, z, y: heightAt(x, z) ?? p1.y });
        }
      }
      pts.push(...seg);
    }
    pts.push({ ...ctrl[ctrl.length - 1] });
    let s = 0;
    pts[0].s = 0;
    for (let k = 1; k < pts.length; k++) { s += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z); pts[k].s = s; }
    return pts;
  }

  // tutte le celle «alte» dove ci si può fermare (sedie, poltrone, divani, tavoli, flipper, calcio balilla)
  function perches() {
    const out = [];
    for (let r = 2; r < rows - 2; r += 2)
      for (let c = 2; c < cols - 2; c += 2) {
        const i = r * cols + c;
        if (!stand[i]) continue;
        // più alta del pavimento attorno di almeno 25 cm
        let low = 999;
        for (const [dc, dr] of DIRS) { const v = grid[(r + dr * 6) * cols + c + dc * 6]; if (v !== BLOCK && v !== undefined) low = Math.min(low, v); }
        if (grid[i] - low >= 25) out.push(i);
      }
    return out;
  }

  // quanta superficie piana c'è attorno (da 0 a 1, nel raggio r metri): per dormire sul fianco serve spazio
  function roomy(i, r) {
    const c0 = i % cols, r0 = Math.floor(i / cols), n = Math.round(r / cell);
    let tot = 0, ok = 0;
    for (let dr = -n; dr <= n; dr++)
      for (let dc = -n; dc <= n; dc++) {
        if (dr * dr + dc * dc > n * n) continue;
        tot++;
        const c = c0 + dc, rr = r0 + dr;
        if (c < 0 || rr < 0 || c >= cols || rr >= rows) continue;
        const v = grid[rr * cols + c];
        if (v !== BLOCK && Math.abs(v - grid[i]) <= 4) ok++;
      }
    return ok / tot;
  }

  return { grid, stand, toCell, center, heightAt, nearestStand, findPath, toLegs, perches, roomy };
}

export const roomOf = (x, z) => (z > 6.15 ? 'cinema' : z < -6.15 ? 'tavoli' : x > 7 ? 'biliardo' : x < -7 ? 'giochi' : 'atrio');
