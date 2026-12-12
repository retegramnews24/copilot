// Fisica del biliardo in 2D (vista dall'alto): x lungo il tavolo, z lungo la larghezza. Unità: metri e secondi.
// Ogni bilia ha velocità v e "velocità di rotolamento" u (= ω × R al punto di contatto):
// se v ≠ u la bilia striscia e l'attrito la porta verso il rotolamento puro (5/7 della velocità per un colpo al centro).
// Così escono da sole le cose vere: colpo secco che si ferma, effetto a seguire e a ritornare.
// L'effetto laterale (side = ω × R attorno all'asse verticale) non cambia la corsa sul panno: lavora sulle sponde.
//
// IMPORTANTE (online): qui si usano solo + − × ÷ e Math.sqrt, che danno lo stesso risultato al bit su ogni
// telefono e sul server. Niente sin/cos/exp/hypot nella simulazione: così lo stesso colpo dà lo stesso tavolo ovunque.

const G = 9.81;
const MU_SLIDE = 0.2;   // attrito di strisciamento sul panno
const ROLL_DECEL = 0.12; // decelerazione di rotolamento (m/s²)
const SPIN_DECEL = 0.3;  // l'effetto laterale si consuma piano sul panno (m/s² al bordo della bilia): dura tutto il tiro
const TIP = 0.5;         // il punto più lontano dal centro dove la stecca può colpire, in raggi (oltre scivolerebbe)
const E_BALL = 0.94;     // elasticità bilia-bilia
const E_RAIL = 0.78;     // elasticità sponda
const MU_RAIL = 0.25;    // attrito della gomma lungo la sponda
const STOP = 0.004;      // sotto questa velocità la bilia è ferma
export const H = 1 / 120; // passo fisso (uguale per animazione, computer e server)
const len = (x, z) => Math.sqrt(x * x + z * z);

// ---------- tavoli ----------
// kind: 'pool' (palla 8), 'snooker', 'carom' (senza buche: 5 birilli e boccette)
export const TABLES = {
  pool: { kind: 'pool', L: 1.27, W: 0.635, R: 0.028575, cush: 0.05, rail: 0.13, C: 0.082, M: 0.064, jaw: 0.045,
    corner: { off: 0.018, r: 0.062 }, mid: { off: 0.052, r: 0.058 } },
  snooker: { kind: 'snooker', L: 1.7845, W: 0.889, R: 0.02625, cush: 0.05, rail: 0.15, C: 0.064, M: 0.052, jaw: 0.04,
    corner: { off: 0.014, r: 0.05 }, mid: { off: 0.046, r: 0.049 } },
  // FIBiS/UMB: piano 2,84 × 1,42 m, bilie da 61–61,5 mm, sponde larghe 12,5 cm
  carom: { kind: 'carom', L: 1.42, W: 0.71, R: 0.0307, cush: 0.05, rail: 0.125 },
};

export function makeTable(kind) {
  const s = TABLES[kind];
  const T = { ...s, pockets: [], rails: [] };
  const { L, W } = s;
  const add = (x1, z1, x2, z2) => T.rails.push({ x1, z1, x2, z2 });
  if (kind === 'carom') {
    add(-L, -W, L, -W); add(-L, W, L, W); add(-L, -W, -L, W); add(L, -W, L, W);
    return T;
  }
  const { C, M, jaw } = s;
  for (const sz of [-1, 1]) {
    add(-L + C, sz * W, -M, sz * W);
    add(M, sz * W, L - C, sz * W);
    add(-L + C, sz * W, -L + C - jaw, sz * (W + jaw));
    add(L - C, sz * W, L - C + jaw, sz * (W + jaw));
    add(-M, sz * W, -M + 0.012, sz * (W + 0.06));
    add(M, sz * W, M - 0.012, sz * (W + 0.06));
  }
  for (const sx of [-1, 1]) {
    add(sx * L, -W + C, sx * L, W - C);
    add(sx * L, -W + C, sx * (L + jaw), -W + C - jaw);
    add(sx * L, W - C, sx * (L + jaw), W - C + jaw);
  }
  const co = s.corner, mi = s.mid;
  for (const sz of [-1, 1]) {
    T.pockets.push({ x: -L - co.off, z: sz * (W + co.off), r: co.r, corner: true });
    T.pockets.push({ x: 0, z: sz * (W + mi.off), r: mi.r, corner: false });
    T.pockets.push({ x: L + co.off, z: sz * (W + co.off), r: co.r, corner: true });
  }
  return T;
}

// birilli (5 birilli e boccette): croce greca al centro, il rosso in mezzo.
// FIBiS: sedi a 66 mm l'una dall'altra, birillo alto 25 mm, largo 10 mm nella pancia.
export const PIN_R = 0.005;
export const PIN_GAP = 0.066;
export function makePins() {
  return [[0, 0], [-PIN_GAP, 0], [PIN_GAP, 0], [0, -PIN_GAP], [0, PIN_GAP]].map(([x, z], i) => ({ i, x, z, up: true, red: i === 0, by: -1, fx: 0, fz: 0 }));
}

export function makeBall(id, x, z, r) {
  return { id, x, z, r, vx: 0, vz: 0, ux: 0, uz: 0, side: 0, on: true, potted: false, pocket: -1 };
}

export function moving(balls) {
  for (const b of balls) if (b.on && (b.vx * b.vx + b.vz * b.vz > STOP * STOP || b.ux * b.ux + b.uz * b.uz > STOP * STOP)) return true;
  return false;
}

// Numero della fisica: cambia quando lo stesso colpo dà un tavolo diverso. Il server lo manda con lo stato e il
// telefono che ne ha un altro (pagina aperta prima del rilascio) avvisa di riaprire il gioco.
// 2 (10 dicembre 2026): urti al momento esatto del contatto, linea di mira con la deviazione dell'effetto.
// 3 (11 dicembre 2026): effetto alto, basso e laterale come nel vero (colpo al centro senza rotazione), effetto
// laterale che dura, attrito lungo le sponde.
export const FISICA = 3;

// Direzione in cui parte davvero la bianca: (dx,dz) è dove punta la stecca, sx l'effetto laterale [−1,1].
// Con l'effetto la bilia devia un po' ("squirt"), al primo ordine: niente trigonometria. La usano il colpo (strike)
// e la linea di mira (main.js), così la linea è sempre quella del tiro vero.
export function shotDir(dx, dz, sx) {
  const a = -(sx || 0) * 0.025;
  const ex = dx - dz * a, ez = dz + dx * a;
  const n = len(ex, ez) || 1;
  return { x: ex / n, z: ez / n };
}

// Colpo: (dx,dz) direzione (verrà normalizzata), speed m/s, sy = alto(+)/basso(−) in [−1,1], sx = effetto laterale [−1,1]
// La stecca che colpisce a distanza b·R dal centro dà alla bilia una rotazione ω·R = 2,5·b·v (b al massimo TIP).
// Al centro la bilia parte senza rotazione: striscia e poi rotola ai 5/7 della velocità, e da vicino si ferma sul
// posto contro un'altra bilia ("colpo fermo"); in alto segue, in basso torna indietro. Prima il colpo al centro
// partiva già rotolando (u = v·(1 + 2,5·b)): la bianca seguiva sempre e il tiro a ritornare quasi non esisteva.
// hand: la bilia lanciata a mano (boccette) parte rotolando.
export function strike(b, dx, dz, speed, sy, sx, hand) {
  const { x: ex, z: ez } = shotDir(dx, dz, sx);
  b.vx = ex * speed; b.vz = ez * speed;
  const k = (hand ? 1 : 0) + 2.5 * sy * TIP;
  b.ux = ex * speed * k; b.uz = ez * speed * k;
  b.side = sx * speed * 2.5 * TIP; // ω_y·R: a destra (+) la bilia "scalcia" a destra sulle sponde
}

export function step(T, balls, pins, dt, ev) {
  let vmax = 0;
  for (const b of balls) if (b.on) { const v = len(b.vx, b.vz); if (v > vmax) vmax = v; }
  const n = Math.min(40, Math.max(1, Math.ceil((vmax * dt) / (T.R * 0.35))));
  const h = dt / n;
  for (let i = 0; i < n; i++) sub(T, balls, pins, h, ev);
}

// Da quanto tempo (0..h) due cerchi si toccano: (dx,dz) è la distanza tra i centri adesso, (wx,wz) la velocità
// dell'uno rispetto all'altro, c = distanza² − (somma dei raggi)² (< 0: sono uno dentro l'altro). Indietro di τ la
// distanza è (d − w·τ): |d − w·τ|² = raggi² dà w²τ² − 2(d·w)τ + c = 0, la radice positiva è il contatto.
// 0 se si stanno già allontanando o se erano sovrapposti già prima di questo passo.
function contactTime(dx, dz, wx, wz, c, h) {
  const p = dx * wx + dz * wz, w2 = wx * wx + wz * wz;
  if (c >= 0 || p >= 0 || w2 < 1e-12) return 0;
  const t = (p + Math.sqrt(p * p - w2 * c)) / w2;
  return t > 0 && t <= h * 1.000001 ? t : 0;
}

// dove cade il punto (x,z) lungo la sponda s, da 0 (inizio) a 1 (fine)
function along(s, ex, ez, l2, x, z) {
  const t = ((x - s.x1) * ex + (z - s.z1) * ez) / l2;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function sub(T, balls, pins, h, ev) {
  for (const b of balls) {
    if (!b.on) continue;
    const sx = b.vx - b.ux, sz = b.vz - b.uz;
    const slip = len(sx, sz);
    if (slip > 1e-4) {
      const a = MU_SLIDE * G * h;
      if (slip <= a * 3.5) {
        const rx = (5 * b.vx + 2 * b.ux) / 7, rz = (5 * b.vz + 2 * b.uz) / 7;
        b.vx = b.ux = rx; b.vz = b.uz = rz;
      } else {
        const nx = sx / slip, nz = sz / slip;
        b.vx -= nx * a; b.vz -= nz * a;
        b.ux += nx * a * 2.5; b.uz += nz * a * 2.5;
      }
    } else {
      const sp = len(b.vx, b.vz);
      if (sp > 0) {
        const ns = Math.max(0, sp - ROLL_DECEL * h - sp * 0.012 * h);
        const f = ns / sp;
        b.vx *= f; b.vz *= f; b.ux = b.vx; b.uz = b.vz;
      }
    }
    // l'effetto laterale si consuma piano e in modo costante (attrito del panno sotto la bilia che gira su se stessa);
    // prima spariva in proporzione, in mezzo secondo
    const ds = SPIN_DECEL * h;
    b.side = b.side > ds ? b.side - ds : b.side < -ds ? b.side + ds : 0;
    if (len(b.vx, b.vz) < STOP && len(b.ux, b.uz) < STOP) { b.vx = b.vz = b.ux = b.uz = 0; }
    b.x += b.vx * h; b.z += b.vz * h;
  }
  // bilia contro bilia. Il passo trova le bilie già una dentro l'altra (fino a 0,35 raggi): la direzione dell'urto
  // presa lì sarebbe storta nei tagli (analisi dell'8-10 dicembre: 2 gradi in media a 30 gradi, fino a 8 a 60).
  // Quindi si torna indietro al momento esatto del contatto (equazione di secondo grado sulla distanza dei centri),
  // si fa l'urto lì e si va avanti per il tempo che resta del passo.
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (!a.on) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (!b.on) continue;
      let dx = b.x - a.x, dz = b.z - a.z;
      const rr = a.r + b.r;
      let d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr || d2 === 0) continue;
      const back = contactTime(dx, dz, b.vx - a.vx, b.vz - a.vz, d2 - rr * rr, h);
      if (back > 0) {
        a.x -= a.vx * back; a.z -= a.vz * back; b.x -= b.vx * back; b.z -= b.vz * back;
        dx = b.x - a.x; dz = b.z - a.z; d2 = dx * dx + dz * dz;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
        const ma = a.r * a.r * a.r, mb = b.r * b.r * b.r, mt = ma + mb;
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
        const jn = (rel * (1 + E_BALL)) / mt;
        a.vx -= jn * mb * nx; a.vz -= jn * mb * nz;
        b.vx += jn * ma * nx; b.vz += jn * ma * nz;
        a.x += a.vx * back; a.z += a.vz * back; b.x += b.vx * back; b.z += b.vz * back;
        ev.push({ t: 'ball', a: a.id, b: b.id, s: rel });
        continue;
      }
      // già sovrapposte prima di questo passo (bilie a contatto ferme, o dopo un altro urto): si separano e basta
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
      const over = rr - d;
      // spinge via in proporzione alla massa (le bilie piccole pesano meno)
      const ma = a.r * a.r * a.r, mb = b.r * b.r * b.r, mt = ma + mb;
      a.x -= nx * over * (mb / mt); a.z -= nz * over * (mb / mt);
      b.x += nx * over * (ma / mt); b.z += nz * over * (ma / mt);
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (rel <= 0) continue;
      const jn = (rel * (1 + E_BALL)) / mt;
      a.vx -= jn * mb * nx; a.vz -= jn * mb * nz;
      b.vx += jn * ma * nx; b.vz += jn * ma * nz;
      ev.push({ t: 'ball', a: a.id, b: b.id, s: rel });
    }
  }
  // sponde, birilli e buche
  for (const b of balls) {
    if (!b.on) continue;
    const R = b.r;
    for (let k = 0; k < T.rails.length; k++) {
      const s = T.rails[k];
      const ex = s.x2 - s.x1, ez = s.z2 - s.z1;
      const l2 = ex * ex + ez * ez;
      let t = along(s, ex, ez, l2, b.x, b.z);
      let dx = b.x - (s.x1 + ex * t), dz = b.z - (s.z1 + ez * t);
      let d2 = dx * dx + dz * dz;
      if (d2 >= R * R || d2 === 0) continue;
      let d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
      // anche qui si torna al momento esatto del contatto: sulle punte delle sponde vicino alle buche la direzione
      // dipende da quanto la bilia è entrata (fino a 25 gradi di errore), sui tratti dritti il rimbalzo si spostava
      // fino a 1 cm. Tratto dritto: la distanza cresce di |vn| al secondo; punta: equazione di secondo grado.
      let back = 0;
      const vn0 = b.vx * nx + b.vz * nz;
      if (vn0 < 0) {
        const tl = (R - d) / -vn0, tq = ((b.x - b.vx * tl - s.x1) * ex + (b.z - b.vz * tl - s.z1) * ez) / l2;
        if (t > 0 && t < 1 && tq >= 0 && tq <= 1) back = tl <= h * 1.000001 ? tl : 0;
        else {
          const end = t > 0 && t < 1 ? tq > 1 : t >= 1, ox = end ? s.x2 : s.x1, oz = end ? s.z2 : s.z1;
          const qx = b.x - ox, qz = b.z - oz;
          back = contactTime(qx, qz, b.vx, b.vz, qx * qx + qz * qz - R * R, h);
        }
      }
      if (back > 0) {
        b.x -= b.vx * back; b.z -= b.vz * back;
        t = along(s, ex, ez, l2, b.x, b.z);
        dx = b.x - (s.x1 + ex * t); dz = b.z - (s.z1 + ez * t);
        d2 = dx * dx + dz * dz;
        if (d2 > 0) { d = Math.sqrt(d2); nx = dx / d; nz = dz / d; }
        if (d < R) { b.x += nx * (R - d); b.z += nz * (R - d); }
      } else { b.x += nx * (R - d); b.z += nz * (R - d); }
      const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) {
        const tx = -nz, tz = nx;
        // attrito lungo la sponda: il punto della bilia che tocca la gomma striscia a (velocità lungo la sponda +
        // effetto laterale). L'attrito lo frena fino a farlo "mordere" (toglie 2/7 dello strisciamento), ma non più
        // di quanto la gomma riesce a spingere (attrito × colpo contro la sponda). Quello che toglie alla velocità
        // lo passa, 2,5 volte, alla rotazione: così l'effetto laterale allarga o stringe il rimbalzo, e una bilia
        // senza effetto ne prende un po' dalla sponda, come nel vero.
        const vt0 = b.vx * tx + b.vz * tz;
        const lim = MU_RAIL * (1 + E_RAIL) * -vn;
        let dv = -(vt0 + b.side) * (2 / 7);
        if (dv > lim) dv = lim; else if (dv < -lim) dv = -lim;
        const vt = vt0 + dv;
        const nvn = -vn * E_RAIL;
        b.vx = nx * nvn + tx * vt; b.vz = nz * nvn + tz * vt;
        const ut = b.ux * tx + b.uz * tz;
        const un = -(b.ux * nx + b.uz * nz) * 0.25;
        b.ux = nx * un + tx * ut; b.uz = nz * un + tz * ut;
        b.side += 2.5 * dv;
        ev.push({ t: 'rail', a: b.id, s: -vn, k }); // k = quale sponda (sul tavolo senza buche: 3 = corta in fondo)
      }
      if (back > 0) { b.x += b.vx * back; b.z += b.vz * back; }
    }
    if (pins) for (const p of pins) {
      if (!p.up) continue;
      const dx = p.x - b.x, dz = p.z - b.z, rr = R + PIN_R;
      if (dx * dx + dz * dz >= rr * rr) continue;
      p.up = false; p.by = b.id;
      const sp = len(b.vx, b.vz) || 1;
      p.fx = b.vx / sp; p.fz = b.vz / sp;
      b.vx *= 0.97; b.vz *= 0.97;
      ev.push({ t: 'pin', a: b.id, p: p.i, s: sp });
    }
    for (let k = 0; k < T.pockets.length; k++) {
      const q = T.pockets[k], dx = b.x - q.x, dz = b.z - q.z;
      if (dx * dx + dz * dz < q.r * q.r) { pot(b, k, ev); break; }
    }
    if (b.on && (b.x > T.L + 0.12 || b.x < -T.L - 0.12 || b.z > T.W + 0.12 || b.z < -T.W - 0.12)) {
      if (T.pockets.length) pot(b, nearestPocket(T, b), ev);
      else { b.x = Math.max(-T.L + R, Math.min(T.L - R, b.x)); b.z = Math.max(-T.W + R, Math.min(T.W - R, b.z)); b.vx = b.vz = b.ux = b.uz = 0; }
    }
  }
}

function nearestPocket(T, b) {
  let best = 0, bd = 1e9;
  T.pockets.forEach((k, i) => { const d = len(b.x - k.x, b.z - k.z); if (d < bd) { bd = d; best = i; } });
  return best;
}

function pot(b, p, ev) {
  b.on = false; b.potted = true; b.pocket = p;
  ev.push({ t: 'pot', a: b.id, p, s: len(b.vx, b.vz), vx: b.vx, vz: b.vz, x: b.x, z: b.z });
  b.vx = b.vz = b.ux = b.uz = b.side = 0;
}

// Durata massima di un colpo, in passi: dopo, le bilie si fermano dove sono. Uguale per server, computer e animazione
// (main.js); prima l'animazione si fermava dopo 40 secondi veri invece che dopo 30 simulati (analisi 4.12).
export const MAX_SHOT = 30,
  SHOT_STEPS = Math.round(MAX_SHOT / H);
// Simula un intero colpo senza grafica. Ritorna gli eventi.
export function simulate(T, balls, pins, maxT = MAX_SHOT) {
  const ev = [];
  for (let i = 0, n = Math.round(maxT / H); i < n; i++) {
    step(T, balls, pins, H, ev);
    if (!moving(balls)) break;
  }
  for (const b of balls) b.vx = b.vz = b.ux = b.uz = b.side = 0;
  return ev;
}

// Per la linea di mira: dove va davvero la bianca dopo aver preso la bilia o. Rifà il colpo con la fisica vera su un
// tavolo vuoto (solo le due bilie) e ritorna dove si trova la bianca `len` metri dopo l'urto, o dove si ferma se si
// ferma prima (colpo fermo); null se con quella forza non arriva alla bilia. Prima la linea mostrava solo la
// direzione del primo istante (a 90 gradi dalla bilia colpita), ma la bianca che rotola curva in avanti e quella
// con l'effetto basso torna indietro. Serve solo al disegno, non al gioco. (dx,dz) è dove punta la stecca.
const FREE = { R: 0.03, rails: [], pockets: [], L: 1e6, W: 1e6 };
export function cueAfter(c, o, dx, dz, speed, sy, sx, hand, len) {
  const a = makeBall(0, c.x, c.z, c.r), b = makeBall(1, o.x, o.z, o.r), ev = [];
  strike(a, dx, dz, speed, sy, sx, hand);
  let hx = 0, hz = 0, hit = false;
  for (let i = 0; i < 1800; i++) {
    step(FREE, [a, b], null, H, ev);
    if (!hit && ev.length) { hit = true; hx = a.x; hz = a.z; }
    if (hit && (a.x - hx) * (a.x - hx) + (a.z - hz) * (a.z - hz) >= len * len) break;
    if (!moving([a])) break;
  }
  return hit ? { x: a.x, z: a.z } : null;
}

// Primo contatto lungo una direzione (per la linea di mira): {t, ball} oppure sponda
export function castAim(T, balls, cue, dx, dz) {
  let best = { t: 6, ball: null };
  for (const b of balls) {
    if (!b.on || b === cue) continue;
    const rr = b.r + cue.r;
    const ox = cue.x - b.x, oz = cue.z - b.z;
    const bq = ox * dx + oz * dz;
    const c = ox * ox + oz * oz - rr * rr;
    const disc = bq * bq - c;
    if (disc < 0) continue;
    const t = -bq - Math.sqrt(disc);
    if (t > 0 && t < best.t) best = { t, ball: b };
  }
  const R = cue.r;
  const lim = (p, d, m) => (d > 0 ? (m - R - p) / d : d < 0 ? (-m + R - p) / d : 1e9);
  const tr = Math.min(lim(cue.x, dx, T.L), lim(cue.z, dz, T.W));
  if (tr < best.t) best = { t: Math.max(0, tr), ball: null, rail: true };
  return best;
}
