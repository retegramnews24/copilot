// Il tabellone della roulette sul panno (docs/roulette.md): dove sta ogni casella e che puntata vale un tocco. Lo usano
// il gioco (dove tocchi = che puntata) e Blender (blender/roulette_tavolo.py lo disegna sul panno, tramite
// scripts/roulette-tavolo.mjs). Stile francese come le foto di riferimento: zero in cima verso la ruota, i numeri in 3
// colonne e 12 file, a sinistra PASSE, PAIR e il rombo nero, a destra MANQUE, IMPAIR e il rombo rosso, in fondo le
// dozzine P, M, D (12 prima, di mezzo, ultima) e sotto i numeri le colonne.
// Misure in metri sul panno (coordinate di Blender: x da sinistra a destra guardando dal fondo del tavolo, y dal fondo
// verso la ruota). Il panno va da FELT.x0 a FELT.x1 e da FELT.y0 a FELT.y1 (le sue UV sono quel rettangolo).
import { RED, betNumbers } from './roulette-rules.js?v=bd9cfddcfc';

export const FELT = { x0: -0.57, x1: 0.57, y0: -0.94, y1: 1.22 };
// più grande dal 5 dicembre 2026 (richiesta del proprietario: da seduti in fondo i numeri si leggevano male): colonne
// dei numeri da 14 cm (erano 10), file da 8,5 (erano 8); il tabellone va da x -0,45 a 0,45 e da y -0,805 a 0,385, così
// le pile di fiches dei posti stanno fuori (ai lati x ±0,51, in fondo y -0,86: lobby3d/roulette.js)
export const GRID = { x0: -0.21, cw: 0.14, y0: 0.3, rh: 0.085 }; // in alto a sinistra della casella dell'1
const SIDE = 0.24; // larghezza delle colonne di lato
const BOT = GRID.y0 - 12 * GRID.rh; // sotto l'ultima fila

const cell = n => {
  const row = Math.ceil(n / 3) - 1,
    col = (n - 1) % 3;
  return {
    x0: GRID.x0 + col * GRID.cw,
    x1: GRID.x0 + (col + 1) * GRID.cw,
    y1: GRID.y0 - row * GRID.rh,
    y0: GRID.y0 - (row + 1) * GRID.rh
  };
};

// Le caselle disegnate: {key, x0, y0, x1, y1, label, color, kind}
export function zones() {
  const z = [];
  for (let n = 1; n <= 36; n++)
    z.push({
      key: 'n' + n,
      ...cell(n),
      label: String(n),
      color: RED.has(n) ? 'rosso' : 'nero',
      kind: 'numero'
    });
  z.push({
    key: 'n0',
    x0: GRID.x0,
    x1: GRID.x0 + 3 * GRID.cw,
    y0: GRID.y0,
    y1: GRID.y0 + GRID.rh,
    label: '0',
    color: 'verde',
    kind: 'zero'
  });
  const lx0 = GRID.x0 - SIDE,
    rx1 = GRID.x0 + 3 * GRID.cw + SIDE,
    q = (GRID.y0 - BOT) / 3;
  const side = (key, x0, x1, i, label, kind = 'chance') =>
    z.push({ key, x0, x1, y1: GRID.y0 - i * q, y0: GRID.y0 - (i + 1) * q, label, kind });
  side('passe', lx0, GRID.x0, 0, 'PASSE');
  side('pari', lx0, GRID.x0, 1, 'PAIR');
  side('nero', lx0, GRID.x0, 2, '', 'rombo-nero');
  side('manque', GRID.x0 + 3 * GRID.cw, rx1, 0, 'MANQUE');
  side('dispari', GRID.x0 + 3 * GRID.cw, rx1, 1, 'IMPAIR');
  side('rosso', GRID.x0 + 3 * GRID.cw, rx1, 2, '', 'rombo-rosso');
  // colonne sotto i numeri, dozzine ai due lati in fondo
  for (let c = 0; c < 3; c++)
    z.push({
      key: 'k' + (c + 1),
      x0: GRID.x0 + c * GRID.cw,
      x1: GRID.x0 + (c + 1) * GRID.cw,
      y1: BOT,
      y0: BOT - GRID.rh,
      label: '',
      kind: 'colonna'
    });
  const dw = SIDE / 3;
  ['d1', 'd2', 'd3'].forEach((k, i) => {
    const lab = ['P', 'M', 'D'][i];
    z.push({
      key: k,
      x0: lx0 + i * dw,
      x1: lx0 + (i + 1) * dw,
      y1: BOT,
      y0: BOT - GRID.rh,
      label: '12',
      small: lab,
      kind: 'dozzina'
    });
    z.push({
      key: k,
      x0: rx1 - (i + 1) * dw,
      x1: rx1 - i * dw,
      y1: BOT,
      y0: BOT - GRID.rh,
      label: '12',
      small: lab,
      kind: 'dozzina'
    });
  });
  return z;
}
export const LAYOUT = {
  x0: GRID.x0 - SIDE,
  x1: GRID.x0 + 3 * GRID.cw + SIDE,
  y0: BOT - GRID.rh,
  y1: GRID.y0 + GRID.rh
};

// Che puntata vale un tocco nel punto (x, y) del panno: vicino a una riga tra due numeri il cavallo, vicino a un
// incrocio il carré, sul bordo esterno di una fila la terzina e tra due file la sestina; sullo zero lo zero e tra lo
// zero e la prima fila cavallo, terzina o carré con lo zero. Fuori dal tabellone: null.
export function betAt(x, y, edge = 0.018) {
  const { x0, cw, y0, rh } = GRID;
  const gx = (x - x0) / cw,
    gy = (y0 - y) / rh; // gy 0 in cima alla fila dell'1, cresce verso il fondo
  const nearX = Math.abs(gx - Math.round(gx)) * cw < edge,
    nearY = Math.abs(gy - Math.round(gy)) * rh < edge;
  // dentro la griglia dei numeri (con le righe di contorno)
  if (gx > -edge / cw && gx < 3 + edge / cw && gy > -edge / rh && gy < 12 + edge / rh) {
    const col = Math.min(2, Math.max(0, Math.floor(gx))),
      row = Math.min(11, Math.max(0, Math.floor(gy)));
    const num = (r, c) => r * 3 + c + 1;
    const ry = Math.round(gy),
      rx = Math.round(gx);
    // riga di sopra della prima fila: puntate con lo zero
    if (nearY && ry === 0) {
      if (nearX && rx >= 1 && rx <= 2) return check(rx === 1 ? 't0-1' : 't0-2');
      if (nearX && rx === 0) return check('q0');
      return check('c0-' + num(0, col));
    }
    // bordo sinistro o destro della griglia: terzina (o sestina tra due file)
    if (nearX && (rx === 0 || rx === 3)) {
      if (nearY && ry > 0 && ry < 12) return check('s' + num(ry - 1, 0));
      return check('t' + num(row, 0));
    }
    if (nearX && nearY && ry > 0 && ry < 12) return check('q' + num(ry - 1, rx - 1));
    if (nearX) return check('c' + num(row, rx - 1) + '-' + num(row, rx));
    if (nearY && ry > 0 && ry < 12) return check('c' + num(ry - 1, col) + '-' + num(ry, col));
    return 'n' + num(row, col);
  }
  for (const z of zones()) if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return z.key;
  return null;
}
const check = key => (betNumbers(key) ? key : null);
// centro di una puntata sul panno (dove si mette la fiche)
export function betSpot(key) {
  const z = zones().find(q => q.key === key);
  if (z) return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 };
  const ns = betNumbers(key);
  if (!ns) return null;
  if (ns.includes(0) && key !== 'n0') {
    // con lo zero: sulla riga tra lo zero e la prima fila
    const others = ns.filter(n => n);
    const cx = others.reduce((a, n) => a + (cell(n).x0 + cell(n).x1) / 2, 0) / others.length;
    return { x: key === 'q0' ? GRID.x0 : cx, y: GRID.y0 };
  }
  const cs = ns.map(cell);
  let x = cs.reduce((a, c) => a + (c.x0 + c.x1) / 2, 0) / cs.length,
    y = cs.reduce((a, c) => a + (c.y0 + c.y1) / 2, 0) / cs.length;
  if (key[0] === 't' || key[0] === 's') x = GRID.x0; // sul bordo sinistro della fila
  return { x, y };
}
