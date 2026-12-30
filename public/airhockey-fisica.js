// Air hockey della sala giochi (docs/air-hockey.md): regole e fisica, uguali per il server (server/club/airhockey-hub.js)
// e per la Lobby 3D (lobby3d/airhockey.js). Scelte del proprietario, 6 dicembre 2026: tavolo da bar (piano 1,98 ×
// 0,99 m, porte da 26 cm), in due dal vivo o da soli contro il computer, vince chi arriva a 7, gratis.
// Coordinate del campo in metri: x lungo il tavolo (il rosso difende la porta a x -PX, il blu quella a x +PX), y di
// traverso; origine al centro del campo (blender/airhockey_build.py: X e Y del tavolo).
// Fisica vera: il disco galleggia sul cuscino d'aria (attrito minimo, un po' di resistenza dell'aria), rimbalza sulle
// sponde di gomma perdendo un po' di velocità, il piattello è molto più pesante del disco (lo colpisce con la velocità
// della mano). Passi da 1/600 di secondo, così il disco veloce non attraversa piattelli e sponde.
export const TABLE = { PX: 0.99, PY: 0.495, GOAL: 0.13, Z: 0.79 };
export const PUCK = { r: 0.0318, h: 0.0055 };
export const MALLET = { r: 0.0475, vmax: 7 }; // mano: fino a 7 m/s
export const TARGET = 7; // vince chi arriva a 7, se chi apre il tavolo non sceglie altro
export const TARGETS = [5, 7, 10]; // scelta di chi apre il tavolo (proprietario, 26 dicembre 2026)
const RECUPERO = 0.06; // s (vedi mano)
const G = 9.81;
const MU = 0.004; // attrito sul cuscino d'aria (rallenta di circa 4 cm/s ogni secondo)
const DRAG = 0.012; // resistenza dell'aria (per metro): conta solo a velocità alte
const E_RAIL = 0.86; // rimbalzo sulle sponde di gomma
const E_MALLET = 0.72; // rimbalzo sul piattello
const E_POST = 0.6; // spigoli della porta
const RAIL_GRIP = 0.985; // lungo la sponda si perde poco
const VMAX = 14; // il disco non va oltre (un tiro fortissimo da bar)
const STEP = 1 / 600;
const GOAL_WAIT = 1.2; // dopo un gol, il disco torna a chi l'ha subito
const SERVE_X = 0.45; // dove torna il disco: a metà della propria metà campo
const R = PUCK.r + MALLET.r;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// dove può stare il piattello di un lato (0 rosso, 1 blu): nella sua metà, fino alla riga di metà campo
export function malletBox(side) {
  const xin = TABLE.PX - MALLET.r;
  return side === 0 ? { x0: -xin, x1: 0, y: TABLE.PY - MALLET.r } : { x0: 0, x1: xin, y: TABLE.PY - MALLET.r };
}
const home = side => ({ x: (side === 0 ? -1 : 1) * (TABLE.PX - 0.18), y: 0 });

export function newGame({ target = TARGET, serve = Math.random() < 0.5 ? 0 : 1 } = {}) {
  const g = {
    puck: { x: 0, y: 0, vx: 0, vy: 0 },
    m: [0, 1].map(s => ({ ...home(s), vx: 0, vy: 0, tx: home(s).x, ty: 0, vmax: MALLET.vmax })),
    score: [0, 0],
    target,
    phase: 'play',
    wait: 0,
    winner: -1,
    still: 0,
    events: []
  };
  servePuck(g, serve);
  return g;
}
// il disco fermo nella metà di chi deve battere
function servePuck(g, side) {
  g.puck = { x: (side === 0 ? -1 : 1) * SERVE_X, y: 0, vx: 0, vy: 0 };
}
// dove vuole andare il piattello (il dito, il mouse o il computer)
export function aim(g, side, x, y) {
  const b = malletBox(side);
  g.m[side].tx = clamp(Number(x) || 0, b.x0, b.x1);
  g.m[side].ty = clamp(Number(y) || 0, -b.y, b.y);
  g.m[side].v = Infinity;
}
// Lo stesso per una persona: ogni comando dice in quanto tempo la mano ha fatto quel pezzo (d, secondi) e il piattello
// ci va alla stessa velocità. Prima ci saltava sempre a 7 m/s e poi stava fermo: un tocco piano poteva diventare un tiro
// fortissimo, e i colpi non si dosavano (26 dicembre 2026). Se è rimasto indietro recupera in RECUPERO secondi.
export function mano(g, side, x, y, d) {
  const m = g.m[side],
    px = m.tx,
    py = m.ty,
    tempo = clamp(Number(d) || 1 / 60, 1 / 125, 0.05);
  aim(g, side, x, y);
  m.v = Math.max(
    0.2,
    Math.hypot(m.tx - px, m.ty - py) / tempo,
    Math.hypot(m.tx - m.x, m.ty - m.y) / RECUPERO
  );
}

function moveMallet(g, side, h) {
  const m = g.m[side],
    b = malletBox(side);
  let dx = m.tx - m.x,
    dy = m.ty - m.y;
  const d = Math.hypot(dx, dy),
    max = Math.min(m.vmax, m.v ?? Infinity) * h;
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
  }
  const nx = clamp(m.x + dx, b.x0, b.x1),
    ny = clamp(m.y + dy, -b.y, b.y);
  m.vx = (nx - m.x) / h;
  m.vy = (ny - m.y) / h;
  m.x = nx;
  m.y = ny;
}

function hitMallet(g, side) {
  const p = g.puck,
    m = g.m[side];
  let nx = p.x - m.x,
    ny = p.y - m.y;
  const d = Math.hypot(nx, ny);
  if (d >= R || d < 1e-9) return;
  nx /= d;
  ny /= d;
  const vn = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
  if (vn < 0) {
    p.vx -= (1 + E_MALLET) * vn * nx;
    p.vy -= (1 + E_MALLET) * vn * ny;
    // il suono solo per i colpi veri (non quando il piattello accompagna il disco)
    if (vn < -0.25) g.events.push({ e: 'hit', side, power: Math.min(1, -vn / 8) });
  }
  // fuori dal piattello
  p.x = m.x + nx * R;
  p.y = m.y + ny * R;
}

function walls(g) {
  const p = g.puck,
    { PX, PY, GOAL } = TABLE,
    r = PUCK.r;
  // sponde lunghe
  if (Math.abs(p.y) > PY - r) {
    const s = Math.sign(p.y);
    p.y = s * (PY - r);
    if (s * p.vy > 0) {
      g.events.push({ e: 'rail', power: Math.min(1, Math.abs(p.vy) / 8) });
      p.vy = -p.vy * E_RAIL;
      p.vx *= RAIL_GRIP;
    }
  }
  // spigoli della porta (come due punti)
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const dx = p.x - sx * PX,
        dy = p.y - sy * GOAL,
        d = Math.hypot(dx, dy);
      if (d < r && d > 1e-9) {
        const nx = dx / d,
          ny = dy / d,
          vn = p.vx * nx + p.vy * ny;
        p.x = sx * PX + nx * r;
        p.y = sy * GOAL + ny * r;
        if (vn < 0) {
          p.vx -= (1 + E_POST) * vn * nx;
          p.vy -= (1 + E_POST) * vn * ny;
          g.events.push({ e: 'rail', power: Math.min(1, -vn / 8) });
        }
      }
    }
  // sponde di testa: nella bocca della porta il disco passa
  if (Math.abs(p.x) > PX - r) {
    const s = Math.sign(p.x);
    const inMouth = Math.abs(p.y) < GOAL;
    if (!inMouth) {
      p.x = s * (PX - r);
      if (s * p.vx > 0) {
        g.events.push({ e: 'rail', power: Math.min(1, Math.abs(p.vx) / 8) });
        p.vx = -p.vx * E_RAIL;
        p.vy *= RAIL_GRIP;
      }
    } else {
      // dentro la bocca: i lati della porta tengono il disco dentro
      if (Math.abs(p.y) > GOAL - r && Math.abs(p.x) > PX) {
        p.y = Math.sign(p.y) * (GOAL - r);
        p.vy = -p.vy * E_POST;
      }
      if (Math.abs(p.x) > PX + r) return s; // gol nella porta da quella parte
    }
  }
  return 0;
}

// Un pezzo di partita lungo dt secondi. Gli avvenimenti (colpi, sponde, gol) restano in g.events per i suoni.
export function step(g, dt) {
  const n = Math.max(1, Math.ceil(dt / STEP)),
    h = dt / n;
  g.t = (g.t || 0) + dt;
  for (let i = 0; i < n; i++) {
    moveMallet(g, 0, h);
    moveMallet(g, 1, h);
    if (g.phase === 'end') continue;
    if (g.phase === 'goal') {
      g.wait -= h;
      if (g.wait <= 0) {
        g.phase = 'play';
        servePuck(g, g.serve);
      }
      continue;
    }
    const p = g.puck;
    const s = Math.hypot(p.vx, p.vy);
    if (s > 0) {
      const ns = Math.max(0, s - (MU * G + DRAG * s * s) * h),
        k = Math.min(ns, VMAX) / s;
      p.vx *= k;
      p.vy *= k;
    }
    p.x += p.vx * h;
    p.y += p.vy * h;
    hitMallet(g, 0);
    hitMallet(g, 1);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > VMAX) {
      p.vx *= VMAX / sp;
      p.vy *= VMAX / sp;
    }
    const goal = walls(g);
    // un piattello che schiaccia il disco contro la sponda non lo fa uscire dal tavolo
    p.y = clamp(p.y, -(TABLE.PY - PUCK.r), TABLE.PY - PUCK.r);
    if (goal) {
      // nella porta a x +PX segna il rosso (0), in quella a x -PX il blu (1)
      const scorer = goal > 0 ? 0 : 1;
      g.score[scorer]++;
      g.events.push({ e: 'goal', side: scorer });
      g.serve = 1 - scorer; // il disco a chi ha subito il gol
      if (g.score[scorer] >= g.target) {
        g.phase = 'end';
        g.winner = scorer;
        g.puck = { x: 0, y: 0, vx: 0, vy: 0 };
      } else {
        g.phase = 'goal';
        g.wait = GOAL_WAIT;
        g.puck = { x: goal * (TABLE.PX + 0.06), y: 0, vx: 0, vy: 0 };
      }
      continue;
    }
    // disco fermo sulla riga di metà, dove nessuno arriva bene: il cuscino d'aria lo spinge piano da una parte
    if (Math.hypot(p.vx, p.vy) < 0.02 && Math.abs(p.x) < MALLET.r * 0.5) {
      g.still += h;
      if (g.still > 3) {
        p.vx = (p.x >= 0 ? 1 : -1) * 0.12;
        g.still = 0;
      }
    } else g.still = 0;
  }
}

// Il disco schiacciato dal computer nel suo angolo resta lì per sempre, e l'altro non ci arriva (circa una partita su
// mille, 30 dicembre 2026). Si guarda se il disco si sposta, non la sua velocità: schiacciato contro le sponde ne ha
// una ma non si muove. Fermo da FERMO secondi nella metà del computer: il computer torna al suo posto per LASCIA
// secondi, poi ci riprova.
const FERMO = 2,
  LASCIA = 0.6;
function incastrato(g, side) {
  const p = g.puck,
    k = 'fermo' + side,
    ora = g.t || 0,
    f = g[k];
  if (f && ora < f.via) return true;
  if (!f || Math.hypot(p.x - f.x, p.y - f.y) > 0.02 || (side === 0 ? p.x >= 0 : p.x <= 0) || f.via) {
    g[k] = { x: p.x, y: p.y, da: ora, via: 0 };
    return false;
  }
  if (ora - f.da < FERMO) return false;
  f.via = ora + LASCIA;
  return true;
}

// Il computer (un lato senza giocatore): difende la porta sulla traiettoria del disco, e quando il disco è lento
// nella sua metà va a tirarlo verso la porta dell'altro. level da 0 (piano) a 1 (bravo): la velocità della mano.
export function computer(g, side, level = 0.6) {
  const s = side === 0 ? -1 : 1,
    m = g.m[side],
    p = g.puck,
    { PX, PY, GOAL } = TABLE;
  m.vmax = 2.6 + 3.4 * clamp(level, 0, 1);
  if (g.phase !== 'play') return aim(g, side, home(side).x, 0);
  if (incastrato(g, side)) return aim(g, side, home(side).x, 0);
  const mine = s * p.x > 0,
    coming = s * p.vx > 0.05,
    speed = Math.hypot(p.vx, p.vy);
  const guardX = s * (PX - 0.16);
  // dove passerà il disco alla linea di guardia (con i rimbalzi sulle sponde ripiegati)
  let py = p.y;
  if (coming) {
    const t = (guardX - p.x) / p.vx;
    const w = 2 * (PY - PUCK.r);
    let y = p.y + p.vy * t + (PY - PUCK.r);
    y = ((y % (2 * w)) + 2 * w) % (2 * w);
    py = (y > w ? 2 * w - y : y) - (PY - PUCK.r);
  }
  if (mine && speed < 1.6 && s * p.x > 0.06) {
    // tiro: si mette dietro al disco sulla riga verso la porta dell'altro e spinge attraverso
    const gx = -s * PX,
      gy = (Math.random() - 0.5) * GOAL;
    let dx = gx - p.x,
      dy = gy - p.y;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const behind = Math.hypot(m.x - (p.x - dx * R), m.y - (p.y - dy * R)) < 0.03 || s * (m.x - p.x) > 0.02;
    if (behind) return aim(g, side, p.x + dx * 0.2, p.y + dy * 0.2);
    return aim(g, side, p.x - dx * (R + 0.03), p.y - dy * (R + 0.03));
  }
  // non è perfetto: sbaglia un po' la mira in difesa, di più se il livello è basso (l'errore cambia ogni mezzo secondo)
  const k = 'err' + side;
  if (!g[k] || g.t - g[k].at > 0.5) g[k] = { at: g.t || 0, v: (Math.random() - 0.5) * 0.22 * (1.15 - level) };
  if (coming || mine) return aim(g, side, guardX, clamp(py + g[k].v, -GOAL - 0.06, GOAL + 0.06));
  // il disco è dall'altra parte: torna davanti alla porta seguendolo un po'
  return aim(g, side, guardX, p.y * 0.35);
}

// Quello che va nel messaggio: numeri interi (millimetri e millimetri al secondo)
const mm = v => Math.round(v * 1000);
export function pack(g) {
  return {
    p: [mm(g.puck.x), mm(g.puck.y), mm(g.puck.vx), mm(g.puck.vy)],
    m: g.m.map(m => [mm(m.x), mm(m.y)]),
    s: g.score,
    ph: g.phase,
    w: g.winner,
    tg: g.target
  };
}
export function unpack(o) {
  return {
    puck: { x: o.p[0] / 1000, y: o.p[1] / 1000, vx: o.p[2] / 1000, vy: o.p[3] / 1000 },
    m: o.m.map(([x, y]) => ({ x: x / 1000, y: y / 1000 })),
    score: o.s,
    phase: o.ph,
    winner: o.w,
    target: o.tg
  };
}
