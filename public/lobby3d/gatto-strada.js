// Birzebugia: la strada sulla mappa delle altezze del club (gatto-mappa.js, docs/gatto.md).
// Si cammina tra celle alla stessa altezza (al massimo 5 cm di differenza: rampa del cinema), si salta tra livelli
// diversi (su fino a 1,1 m, giù fino a 1,3 m, lungo fino a 90 cm). Il gatto sta in una cella solo se attorno, per
// 15 cm, la superficie è piana: così non cammina sugli spigoli e sui braccioli stretti.
import { GRID } from './gatto-mappa.js?v=52410606b6';

const { x0, z0, cell, cols, rows } = GRID;
const BLOCK = 255, FLOOR = 100;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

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

  // salti possibili da una cella: in 8 direzioni, da 30 a 90 cm, verso una cella dove ci si può fermare a un'altra
  // altezza; in mezzo al massimo due celle «ostacolo» di fila (il bordo di un mobile) e niente più alto dell'arrivo
  function jumps(i, out) {
    out.length = 0;
    const c0 = i % cols, r0 = Math.floor(i / cols), h0 = grid[i];
    for (const [dc, dr] of DIRS) {
      let blocked = 0, top = 0;
      for (let k = 1; k <= 9; k++) {
        const c = c0 + dc * k, r = r0 + dr * k;
        if (c < 0 || r < 0 || c >= cols || r >= rows) break;
        const j = r * cols + c, v = grid[j];
        if (v === BLOCK) { if (++blocked > 2) break; continue; }
        blocked = 0;
        const dh = v - h0;
        // il salto passa sopra un bordo alto al massimo 25 cm più della partenza o dell'arrivo (come la sponda del
        // calcio balilla); niente di più alto in mezzo
        if (k >= 3 && stand[j] && (dh > 14 || dh < -14) && dh <= 110 && dh >= -130 && top <= Math.max(h0, v) + 25) {
          out.push(j);
          break;
        }
        if (v > h0 + 110) break; // in mezzo c'è qualcosa di troppo alto
        top = Math.max(top, v);
        if (Math.abs(dh) <= 4 && stand[j]) break; // stesso livello: ci si arriva camminando
      }
    }
    return out;
  }

  // A*: [indici delle celle], con «jump» segnato dove si salta
  function findPath(fromI, toI, maxNodes = 60000) {
    if (fromI < 0 || toI < 0 || !stand[toI]) return null;
    const g = new Map(), came = new Map(), how = new Map();
    const heap = [];
    const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const tc = toI % cols, tr = Math.floor(toI / cols);
    const est = (i) => Math.hypot((i % cols) - tc, Math.floor(i / cols) - tr) + Math.abs(grid[i] - grid[toI]) * 0.05;
    g.set(fromI, 0);
    push(fromI, est(fromI));
    const js = [];
    let seen = 0;
    while (heap.length) {
      const [, i] = pop();
      if (i === toI) break;
      if (++seen > maxNodes) return null;
      const gi = g.get(i), c0 = i % cols, r0 = Math.floor(i / cols);
      for (const [dc, dr] of DIRS) {
        const c = c0 + dc, r = r0 + dr;
        if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
        const j = r * cols + c;
        if (!stand[j] || Math.abs(grid[j] - grid[i]) > 4) continue;
        if (dc && dr && (!stand[r0 * cols + c] || !stand[r * cols + c0])) continue;
        const cost = gi + (dc && dr ? 1.414 : 1) + near[j] * 0.6;
        if (cost < (g.get(j) ?? 1e9)) { g.set(j, cost); came.set(j, i); how.delete(j); push(j, cost + est(j)); }
      }
      for (const j of jumps(i, js)) {
        const cost = gi + 6 + Math.hypot((j % cols) - c0, Math.floor(j / cols) - r0) + Math.abs(grid[j] - grid[i]) * 0.05;
        if (cost < (g.get(j) ?? 1e9)) { g.set(j, cost); came.set(j, i); how.set(j, 'jump'); push(j, cost + est(j)); }
      }
    }
    if (!came.has(toI) && fromI !== toI) return null;
    const path = [{ i: toI, jump: how.get(toI) === 'jump' }];
    for (let i = toI; came.has(i); ) { i = came.get(i); path.push({ i, jump: how.get(i) === 'jump' }); }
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
    // curva Catmull-Rom tra i punti tenuti, campionata ogni 5 cm; se tocca qualcosa resta la spezzata
    const pts = [];
    for (let s = 0; s < ctrl.length - 1; s++) {
      const p0 = ctrl[Math.max(0, s - 1)], p1 = ctrl[s], p2 = ctrl[s + 1], p3 = ctrl[Math.min(ctrl.length - 1, s + 2)];
      const len = Math.hypot(p2.x - p1.x, p2.z - p1.z), m = Math.max(1, Math.ceil(len / 0.05));
      for (let q = 0; q < m; q++) {
        const t = q / m, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        let x = f(p0.x, p1.x, p2.x, p3.x), z = f(p0.z, p1.z, p2.z, p3.z);
        const i = toCell(x, z);
        if (i < 0 || !stand[i]) { x = p1.x + (p2.x - p1.x) * t; z = p1.z + (p2.z - p1.z) * t; }
        pts.push({ x, z, y: heightAt(x, z) ?? p1.y });
      }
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
