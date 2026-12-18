// Bowling della Lobby 3D (docs/bowling.md, «Fisica»): la fisica del tiro, senza grafica, uguale per il telefono e per
// il server (il punteggio vale un premio: il server rifà il tiro dagli stessi numeri e deve contare gli stessi birilli).
// Per questo nei passi ci sono solo somme, prodotti, divisioni e radici quadrate (uguali al bit su ogni dispositivo):
// niente sin, cos, hypot, pow, niente numeri a caso; il tiro parte da numeri interi (rilascio(), quantizza()).
// Un piccolo motore di corpi rigidi: la palla è una sfera, il birillo è il suo profilo vero girato attorno all'asse
// (blender/bowling_build.py, PROFILO_BIRILLO), con baricentro a 14,5 cm. Urti a impulsi con attrito e rimbalzo, 960
// passi al secondo (la palla a 8 m/s fa 8 mm per passo). Valori provati prima in Blender (blender/bowling_fisica.py).
// Coordinate di una pista, in metri: x lungo la pista (0 = linea di fallo, i birilli a x 18,29), y in alto (0 = il
// legno), z di traverso (0 = centro della pista, + a destra guardando i birilli). Nella Lobby: x − BOWL.xf, z − centro.
export const PASSO = 1 / 960;
const G = 9.81;

// ---------- misure (le stesse di public/lobby3d/bowling-misure.js e di Blender) ----------
const R = 0.109; // raggio della palla
const HC = 0.145; // baricentro del birillo dalla base
const ALTO = 0.381;
const XH = 18.29; // birillo di testa
const PASSO_BIRILLI = 0.3048;
const FILA = (PASSO_BIRILLI * Math.sqrt(3)) / 2;
const L2 = 0.533; // mezza pista
const CAN_A = 0.1175; // mezza canalina
const CAN_B = 0.065; // fondo della canalina
const CAN_C = L2 + CAN_A; // centro della canalina
const G2 = L2 + 2 * CAN_A; // bordo esterno della canalina
const Y_DIV = 0.05; // copertura fra le piste
const W_RINGHIERA = 0.776; // la ringhiera col neon lungo la canalina
const W_SPONDA = 0.838; // le sponde nere ai lati dei birilli
const X_SPONDE = XH - 0.55;
const FINE = XH + 3 * FILA + 0.35; // fine del legno: dopo c'è la fossa
const FOSSA_X = FINE + 0.9; // la tenda in fondo
const FOSSA_Y = -0.25;
const X_MACCHINA = XH + 0.05; // la macchina dei birilli sopra il mazzo
const Y_MACCHINA = 0.55;
const OLIO = 12.19; // metri d'olio dalla linea di fallo

export const PISTA = {
  lunga: XH,
  mezza: L2,
  canalina: 2 * CAN_A,
  rincorsa: 4.57,
  olio: OLIO,
  fine: FINE,
  fossa: FOSSA_X,
  fossaY: FOSSA_Y
};
export const PALLA = { r: R, m: 6.8 };
export const BIRILLO = { m: 1.53, alto: ALTO, baricentro: HC, passo: PASSO_BIRILLI };

// attrito e rimbalzo: [con la palla, col birillo] per ogni superficie (docs/bowling.md: i prodotti di Blender)
const SUP = {
  olio: { mp: 0.04, ep: 0.4, mb: 0.12, eb: 0.38 },
  legno: { mp: 0.133, ep: 0.43, mb: 0.4, eb: 0.4 },
  rincorsa: { mp: 0.2, ep: 0.4, mb: 0.6, eb: 0.38 },
  canalina: { mp: 0.08, ep: 0.24, mb: 0.24, eb: 0.22 },
  sponda: { mp: 0.1, ep: 0.65, mb: 0.3, eb: 0.6 },
  fossa: { mp: 0.18, ep: 0.08, mb: 0.54, eb: 0.08 },
  tenda: { mp: 0.2, ep: 0.04, mb: 0.6, eb: 0.04 }
};
const MU_PB = 0.12, // palla-birillo
  E_PB = 0.61,
  MU_BB = 0.36, // birillo-birillo
  E_BB = 0.56;
const V_RIMBALZO = 0.25; // sotto questa velocità d'urto niente rimbalzo (le cose si posano)
const GIRI = 6; // giri del risolutore per passo
const CEDE = 0.0005; // penetrazione lasciata stare
const SPINTA = 0.2; // quanta penetrazione si toglie a ogni passo
const SONNO_V2 = 0.03 * 0.03,
  SONNO_W2 = 0.2 * 0.2,
  SONNO_PASSI = 300; // un birillo quasi fermo da 0,3 s si addormenta
const FRENO_BIRILLO = 0.02, // resistenza dell'aria del birillo (al secondo)
  FRENO_GIRO = 0.05,
  FRENO_ROTOLO = 0.8, // un birillo steso che rotola sul legno rallenta (al secondo)
  ATTRITO_ROTOLO = 1.0; // e si ferma (radianti al secondo persi ogni secondo)
const DOPO_URTO = 4.5; // secondi dopo il primo birillo toccato: poi scende la spazzola e si contano
const DOPO_FOSSA = 0.6; // la palla caduta nella fossa esce dal gioco
const TEMPO_MASSIMO = 22;

// ---------- il birillo: profilo (raggio, altezza dalla base) ----------
const PROFILO = [
  [0.0, 0.0],
  [0.0258, 0.0],
  [0.04, 0.025],
  [0.053, 0.06],
  [0.0602, 0.1],
  [0.0605, 0.114],
  [0.058, 0.15],
  [0.05, 0.185],
  [0.038, 0.215],
  [0.027, 0.24],
  [0.0228, 0.254],
  [0.023, 0.27],
  [0.028, 0.3],
  [0.0318, 0.33],
  [0.0315, 0.35],
  [0.027, 0.367],
  [0.016, 0.378],
  [0.0, 0.381]
];
const R_MAX = 0.0605;
// cerchi del profilo che possono toccare terra, sponde e fossa: [raggio, altezza dal baricentro]
const CERCHI = [1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17].map(i => [PROFILO[i][0], PROFILO[i][1] - HC]);

// il punto del profilo più vicino a (raggio, altezza): scrive VP.r, VP.h, VP.d (distanza) e VP.dentro
const VP = { r: 0, h: 0, d: 0, dentro: false };
function vicinoProfilo(rho, h) {
  let meglio = 1e9,
    qr = 0,
    qh = 0,
    dentro = false;
  for (let i = 0; i < PROFILO.length - 1; i++) {
    const a = PROFILO[i],
      b = PROFILO[i + 1];
    const sr = b[0] - a[0],
      sh = b[1] - a[1];
    let t = ((rho - a[0]) * sr + (h - a[1]) * sh) / (sr * sr + sh * sh);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cr = a[0] + sr * t,
      ch = a[1] + sh * t;
    const d2 = (rho - cr) * (rho - cr) + (h - ch) * (h - ch);
    if (d2 < meglio) {
      meglio = d2;
      qr = cr;
      qh = ch;
    }
    // dentro al birillo: più vicino all'asse del profilo a quell'altezza
    if (sh > 0 && h >= a[1] && h <= b[1] && rho < a[0] + (sr * (h - a[1])) / sh) dentro = true;
  }
  VP.r = qr;
  VP.h = qh;
  VP.d = Math.sqrt(meglio);
  VP.dentro = dentro;
}
// sfere dentro al birillo lungo l'asse, per gli urti fra birilli: [altezza dal baricentro, raggio]
const SFERE = [0.03, 0.062, 0.095, 0.128, 0.16, 0.19, 0.215, 0.24, 0.262, 0.285, 0.31, 0.335, 0.357].map(
  h => {
    vicinoProfilo(0, h);
    return [h - HC, VP.d];
  }
);
// massa girata attorno all'asse e di traverso: il birillo pieno (legno tutto uguale), a fette
const [I_ASSE, I_TRAVERSO] = (() => {
  let m = 0,
    ia = 0,
    it = 0;
  const N = 400;
  for (let k = 0; k < N; k++) {
    const h = ((k + 0.5) * ALTO) / N;
    let r = 0;
    for (let i = 0; i < PROFILO.length - 1; i++) {
      const a = PROFILO[i],
        b = PROFILO[i + 1];
      if (b[1] > a[1] && h >= a[1] && h <= b[1]) r = a[0] + ((b[0] - a[0]) * (h - a[1])) / (b[1] - a[1]);
    }
    const dm = r * r;
    m += dm;
    ia += 0.5 * r * r * dm;
    it += (0.25 * r * r + (h - HC) * (h - HC)) * dm;
  }
  return [(BIRILLO.m * ia) / m, (BIRILLO.m * it) / m];
})();

// ---------- la pista di traverso, per la palla: una spezzata (|z|, y) con la superficie di ogni tratto ----------
function sezione(muro) {
  const p = [[-1, 0, 'legno']];
  const N = 12;
  for (let k = 0; k <= N; k++) {
    const u = -1 + (2 * k) / N;
    p.push([CAN_C + CAN_A * u, -CAN_B * Math.sqrt(Math.max(0, 1 - u * u)), 'canalina']);
  }
  p.push([G2, Y_DIV, 'sponda'], [muro, Y_DIV, 'sponda'], [muro, 3, 'sponda']);
  return p;
}
const SEZ_PISTA = sezione(W_RINGHIERA),
  SEZ_BIRILLI = sezione(W_SPONDA);
const muroA = x => (x < X_SPONDE ? W_RINGHIERA : W_SPONDA);
// quanto è alto il suolo a |z| (pista, canalina, copertura)
function quota(az) {
  if (az <= L2) return 0;
  if (az >= G2) return Y_DIV;
  const u = (az - CAN_C) / CAN_A;
  return -CAN_B * Math.sqrt(Math.max(0, 1 - u * u));
}

// ---------- corpi ----------
function corpo(palla) {
  const i = palla ? 0.4 * PALLA.m * R * R : 0;
  return {
    palla,
    im: 1 / (palla ? PALLA.m : BIRILLO.m),
    iT: 1 / (palla ? i : I_TRAVERSO),
    iA: 1 / (palla ? i : I_ASSE),
    px: 0,
    py: 0,
    pz: 0,
    qx: 0,
    qy: 0,
    qz: 0,
    qw: 1,
    vx: 0,
    vy: 0,
    vz: 0,
    wx: 0,
    wy: 0,
    wz: 0,
    ax: 0,
    ay: 1,
    az: 0, // l'asse del birillo nel mondo
    dorme: true,
    quiete: 0,
    via: false, // fuori dal gioco (birillo già abbattuto, palla nella fossa)
    aTerra: 0 // passi da quando ha toccato terra l'ultima volta, alla rovescia
  };
}
function asse(b) {
  b.ax = 2 * (b.qx * b.qy - b.qw * b.qz);
  b.ay = 1 - 2 * (b.qx * b.qx + b.qz * b.qz);
  b.az = 2 * (b.qy * b.qz + b.qw * b.qx);
}
// dove stanno i 10 birilli: [x, z], l'1 davanti, il 2 a sinistra e il 3 a destra, il 7 e il 10 in fondo
export const POSTI = [];
for (let fila = 0; fila < 4; fila++)
  for (let j = 0; j <= fila; j++) POSTI.push([XH + fila * FILA, (j - fila / 2) * PASSO_BIRILLI]);

// Un tiro nuovo. birilli: quali sono in piedi (bit 0 = birillo 1), 1023 = tutti.
export function nuovoTiro({ birilli = 1023 } = {}) {
  const s = {
    t: 0,
    n: 0,
    resto: 0,
    palla: corpo(true),
    birilli: POSTI.map(() => corpo(false)),
    fase: 'attesa', // attesa → corsa → fine
    urto: -1, // quando la palla ha toccato il primo birillo
    fossa: -1, // quando la palla è caduta nella fossa
    canalina: false, // la palla è finita in canalina prima dei birilli
    arrivo: null, // come la palla arriva ai birilli: { t, v, z }
    eventi: [], // per i suoni: { e: 'birillo' | 'canalina' | 'fossa' | 'sponda', forza }
    contatti: [],
    nc: 0
  };
  s.palla.via = true;
  s.birilli.forEach((b, i) => {
    b.px = POSTI[i][0];
    b.py = HC;
    b.pz = POSTI[i][1];
    b.via = !((birilli >> i) & 1);
  });
  return s;
}

// I numeri del tiro diventano interi (millimetri, millimetri al secondo, millesimi di radiante al secondo): sono
// quelli che vanno al server, e da quelli parte il tiro sia sul telefono sia sul server.
export function quantizza(r) {
  const q = {};
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz'])
    q[k] = Math.round((Number(r[k]) || 0) * 1000);
  return q;
}
// Dal modo di dire un tiro ai numeri del lancio (già interi): la palla lasciata a z0 (dal centro della pista, + a
// destra) e a x0 dalla linea di fallo, diretta verso «mira» (z al birillo di testa) a v m/s; giri: giri al secondo;
// lato: quanto è girato l'asse (0 rotola dritta, −0,5 l'effetto di chi tira con la destra: curva a sinistra, +0,5 a
// destra). Qui sin e cos si possono usare: il risultato viene arrotondato a numeri interi prima del tiro.
export function rilascio({ z0 = 0, mira = 0, v = 8, giri = 0, lato = 0, x0 = 0.25, y0 = R + 0.0015 }) {
  let dx = XH - x0,
    dz = mira - z0;
  const d = Math.sqrt(dx * dx + dz * dz);
  dx /= d;
  dz /= d;
  const w = giri * 2 * Math.PI,
    c = Math.cos((lato * Math.PI) / 2),
    sn = Math.sin((lato * Math.PI) / 2);
  // rotolare in avanti è girare attorno alla sinistra del tiro (dz, 0, −dx); l'effetto attorno alla direzione
  return quantizza({
    x: x0,
    y: y0,
    z: z0,
    vx: dx * v,
    vy: 0,
    vz: dz * v,
    wx: w * (dz * c + dx * sn),
    wy: 0,
    wz: w * (-dx * c + dz * sn)
  });
}
// Il lancio è valido? (lo controlla il server: i numeri arrivano da un telefono)
export function lancioValido(q) {
  if (!q) return false;
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz'])
    if (!Number.isInteger(q[k])) return false;
  const v = Math.sqrt(q.vx * q.vx + q.vy * q.vy + q.vz * q.vz) / 1000,
    w = Math.sqrt(q.wx * q.wx + q.wy * q.wy + q.wz * q.wz) / 1000;
  return (
    q.x >= -4600 &&
    q.x <= 1000 &&
    q.y >= 100 &&
    q.y <= 600 &&
    Math.abs(q.z) <= 900 &&
    q.vx > 0 &&
    v <= 12 &&
    w <= 60
  );
}
// La palla parte (q: i numeri interi di quantizza)
export function lancia(s, q) {
  const p = s.palla;
  p.px = q.x / 1000;
  p.py = q.y / 1000;
  p.pz = q.z / 1000;
  p.vx = q.vx / 1000;
  p.vy = q.vy / 1000;
  p.vz = q.vz / 1000;
  p.wx = q.wx / 1000;
  p.wy = q.wy / 1000;
  p.wz = q.wz / 1000;
  p.qx = p.qy = p.qz = 0;
  p.qw = 1;
  p.via = false;
  p.dorme = false;
  s.fase = 'corsa';
  s.t = 0;
  s.n = 0;
}

// ---------- contatti ----------
function contatto(s, a, b, px, py, pz, nx, ny, nz, pen, mu, e) {
  let c = s.contatti[s.nc];
  if (!c) c = s.contatti[s.nc] = {};
  s.nc++;
  c.a = a;
  c.b = b;
  c.px = px;
  c.py = py;
  c.pz = pz;
  c.nx = nx;
  c.ny = ny;
  c.nz = nz;
  c.pen = pen;
  c.mu = mu;
  c.e = e;
  return c;
}
// la palla contro una spezzata (u, y) con la terza coordinata libera: al massimo due contatti (per esempio il fondo
// della canalina e il suo bordo). daU: come si torna dal piano della spezzata al mondo
function pallaSpezzata(s, pts, cu, cy, olio, daU) {
  const p = s.palla;
  let d1 = R,
    n1u = 0,
    n1y = 0,
    q1u = 0,
    q1y = 0,
    s1 = null;
  let d2 = R,
    n2u = 0,
    n2y = 0,
    q2u = 0,
    q2y = 0,
    s2 = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1];
    const su = b[0] - a[0],
      sy = b[1] - a[1];
    let t = ((cu - a[0]) * su + (cy - a[1]) * sy) / (su * su + sy * sy);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qu = a[0] + su * t,
      qy = a[1] + sy * t;
    const d = Math.sqrt((cu - qu) * (cu - qu) + (cy - qy) * (cy - qy));
    if (d >= R || d < 1e-9) continue;
    const nu = (cu - qu) / d,
      ny = (cy - qy) / d;
    if (d < d1) {
      // il primo di prima diventa il secondo, se guarda da un'altra parte
      if (s1 && nu * n1u + ny * n1y < 0.9) {
        d2 = d1;
        n2u = n1u;
        n2y = n1y;
        q2u = q1u;
        q2y = q1y;
        s2 = s1;
      }
      d1 = d;
      n1u = nu;
      n1y = ny;
      q1u = qu;
      q1y = qy;
      s1 = b[2];
    } else if (d < d2 && nu * n1u + ny * n1y < 0.9) {
      d2 = d;
      n2u = nu;
      n2y = ny;
      q2u = qu;
      q2y = qy;
      s2 = b[2];
    }
  }
  if (s1) daU(s, p, q1u, q1y, n1u, n1y, R - d1, SUP[s1 === 'legno' ? olio : s1]);
  if (s2) daU(s, p, q2u, q2y, n2u, n2y, R - d2, SUP[s2 === 'legno' ? olio : s2]);
}
// la spezzata di traverso: u = |z|
const diTraverso = (s, p, qu, qy, nu, ny, pen, sup) => {
  const sg = p.pz < 0 ? -1 : 1;
  contatto(s, p, null, p.px, qy, sg * qu, 0, ny, sg * nu, pen, sup.mp, sup.ep);
};
// la spezzata per il lungo (fine del legno, fossa, tenda): u = x
const perLungo = (s, p, qu, qy, nu, ny, pen, sup) =>
  contatto(s, p, null, qu, qy, p.pz, nu, ny, 0, pen, sup.mp, sup.ep);
const FOSSA_PTS = [
  [FINE, 0, 'legno'],
  [FINE, FOSSA_Y, 'sponda'],
  [FOSSA_X, FOSSA_Y, 'fossa'],
  [FOSSA_X, 3, 'tenda']
];
function contattiPalla(s) {
  const p = s.palla;
  const az = p.pz < 0 ? -p.pz : p.pz;
  if (p.px < 0) {
    // sulla rincorsa (la palla lasciata prima della linea)
    if (p.py < R) contatto(s, p, null, p.px, 0, p.pz, 0, 1, 0, R - p.py, SUP.rincorsa.mp, SUP.rincorsa.ep);
    return;
  }
  const olio = p.px < OLIO ? 'olio' : 'legno';
  if (p.px <= FINE) {
    // in mezzo alla pista c'è solo il legno
    if (az < L2 - R) {
      if (p.py < R) contatto(s, p, null, p.px, 0, p.pz, 0, 1, 0, R - p.py, SUP[olio].mp, SUP[olio].ep);
    } else pallaSpezzata(s, p.px < X_SPONDE ? SEZ_PISTA : SEZ_BIRILLI, az, p.py, olio, diTraverso);
  } else if (az > W_SPONDA - R) {
    const sg = p.pz < 0 ? -1 : 1;
    contatto(
      s,
      p,
      null,
      p.px,
      p.py,
      sg * W_SPONDA,
      0,
      0,
      -sg,
      az + R - W_SPONDA,
      SUP.sponda.mp,
      SUP.sponda.ep
    );
  }
  if (p.px > FINE - R) {
    FOSSA_PTS[0][1] = quota(az);
    pallaSpezzata(s, FOSSA_PTS, p.px, p.py, olio, perLungo);
  }
}

// un punto di un birillo contro terra, sponde, fossa, tenda e macchina: scrive in TR e dice se tocca
const TR = { pen: 0, nx: 0, ny: 0, nz: 0, sup: null };
function terra(x, y, z) {
  const az = z < 0 ? -z : z,
    sg = z < 0 ? -1 : 1;
  let pen = 0,
    nx = 0,
    ny = 1,
    nz = 0,
    sup = null;
  if (x > FINE) {
    pen = FOSSA_Y - y;
    sup = SUP.fossa;
  } else if (az <= L2) {
    pen = -y;
    sup = x < 0 ? SUP.rincorsa : x < OLIO ? SUP.olio : SUP.legno;
  } else if (az < G2) {
    const u = (az - CAN_C) / CAN_A,
      rad = Math.sqrt(Math.max(1e-4, 1 - u * u));
    // la conca: la pendenza gira la spinta verso il centro della canalina (non più di 60°)
    let pend = (CAN_B * u) / (CAN_A * rad);
    pend = pend > 1.7 ? 1.7 : pend < -1.7 ? -1.7 : pend;
    const k = 1 / Math.sqrt(1 + pend * pend);
    ny = k;
    nz = -sg * pend * k;
    pen = (-CAN_B * rad - y) * k;
    sup = SUP.canalina;
  } else {
    pen = Y_DIV - y;
    sup = SUP.sponda;
    // lo scalino della copertura: chi sta più dentro che sotto viene spinto di lato
    if (pen > 0 && az - G2 < pen) {
      pen = az - G2;
      ny = 0;
      nz = -sg;
    }
  }
  // il bordo del legno verso la fossa: chi sta sotto il legno appena prima della fine viene spinto nella fossa
  if (pen > 0 && x <= FINE && FINE - x < pen && y < 0) {
    pen = FINE - x;
    nx = 1;
    ny = 0;
    nz = 0;
    sup = SUP.sponda;
    // proprio sul filo del bordo la spinta di lato è zero: sotto c'è comunque il fondo della fossa
    if (FOSSA_Y - y > pen) {
      pen = FOSSA_Y - y;
      nx = 0;
      ny = 1;
      sup = SUP.fossa;
    }
  }
  // sponde ai lati, tenda in fondo, macchina sopra il mazzo
  const muro = muroA(x);
  if (az > muro && az - muro > pen) {
    pen = az - muro;
    nx = 0;
    ny = 0;
    nz = -sg;
    sup = SUP.sponda;
  }
  if (x > FOSSA_X && x - FOSSA_X > pen) {
    pen = x - FOSSA_X;
    nx = -1;
    ny = 0;
    nz = 0;
    sup = SUP.tenda;
  }
  if (x > X_MACCHINA && y > Y_MACCHINA && y < Y_MACCHINA + 0.12 && y - Y_MACCHINA > pen) {
    pen = y - Y_MACCHINA;
    nx = 0;
    ny = -1;
    nz = 0;
    sup = SUP.sponda;
  }
  if (pen <= 0) return false;
  TR.pen = pen;
  TR.nx = nx;
  TR.ny = ny;
  TR.nz = nz;
  TR.sup = sup;
  return true;
}
// il punto di ogni cerchio del birillo più avanti nella direzione (dx, dy, dz), provato contro il mondo fermo
function birilloVerso(s, b, dx, dy, dz, piatto) {
  const da = dx * b.ax + dy * b.ay + dz * b.az;
  // la direzione stesa sul piano dei cerchi
  let ex = dx - da * b.ax,
    ey = dy - da * b.ay,
    ez = dz - da * b.az;
  const l = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (l < 0.02) {
    if (!piatto) return;
    // birillo dritto sulla base: quattro punti del bordo, sempre gli stessi del suo corpo
    const x1 = 1 - 2 * (b.qy * b.qy + b.qz * b.qz),
      y1 = 2 * (b.qx * b.qy + b.qw * b.qz),
      z1 = 2 * (b.qx * b.qz - b.qw * b.qy);
    const x2 = 2 * (b.qx * b.qz + b.qw * b.qy),
      y2 = 2 * (b.qy * b.qz - b.qw * b.qx),
      z2 = 1 - 2 * (b.qx * b.qx + b.qy * b.qy);
    const k = da > 0 ? CERCHI.length - 1 : 0;
    const [r, h] = CERCHI[k];
    const cx = b.px + b.ax * h,
      cy = b.py + b.ay * h,
      cz = b.pz + b.az * h;
    for (let i = 0; i < 4; i++) {
      const sx = i === 0 ? r : i === 1 ? -r : 0,
        sz = i === 2 ? r : i === 3 ? -r : 0;
      const x = cx + x1 * sx + x2 * sz,
        y = cy + y1 * sx + y2 * sz,
        z = cz + z1 * sx + z2 * sz;
      if (terra(x, y, z)) contatto(s, b, null, x, y, z, TR.nx, TR.ny, TR.nz, TR.pen, TR.sup.mb, TR.sup.eb);
    }
    return;
  }
  ex /= l;
  ey /= l;
  ez /= l;
  for (let k = 0; k < CERCHI.length; k++) {
    const r = CERCHI[k][0],
      h = CERCHI[k][1];
    const x = b.px + b.ax * h + ex * r,
      y = b.py + b.ay * h + ey * r,
      z = b.pz + b.az * h + ez * r;
    if (terra(x, y, z)) contatto(s, b, null, x, y, z, TR.nx, TR.ny, TR.nz, TR.pen, TR.sup.mb, TR.sup.eb);
  }
}
function contattiBirilloMondo(s, b) {
  const prima = s.nc;
  birilloVerso(s, b, 0, -1, 0, true);
  // la cima e la base contano anche quando il birillo è quasi dritto o quasi steso
  for (const h of [-HC, ALTO - HC]) {
    const x = b.px + b.ax * h,
      y = b.py + b.ay * h,
      z = b.pz + b.az * h;
    if (terra(x, y, z)) contatto(s, b, null, x, y, z, TR.nx, TR.ny, TR.nz, TR.pen, TR.sup.mb, TR.sup.eb);
  }
  const az = b.pz < 0 ? -b.pz : b.pz;
  if (az > muroA(b.px) - 0.4) birilloVerso(s, b, 0, 0, b.pz < 0 ? -1 : 1, false);
  if (b.px > FOSSA_X - 0.4) birilloVerso(s, b, 1, 0, 0, false);
  if (b.px > X_MACCHINA - 0.3 && b.py > Y_MACCHINA - 0.4) birilloVerso(s, b, 0, 1, 0, false);
  // «a terra» resta vero per qualche passo: un birillo posato tocca e non tocca, di un decimo di millimetro
  b.aTerra = s.nc > prima ? 24 : b.aTerra > 0 ? b.aTerra - 1 : 0;
}
// una sfera (centro e raggio, del corpo a) contro il birillo b
function sferaBirillo(s, a, cx, cy, cz, r, b, mu, e) {
  const bx = cx - (b.px - b.ax * HC),
    by = cy - (b.py - b.ay * HC),
    bz = cz - (b.pz - b.az * HC);
  const h = bx * b.ax + by * b.ay + bz * b.az;
  if (h < -r || h > ALTO + r) return false;
  let rx = bx - h * b.ax,
    ry = by - h * b.ay,
    rz = bz - h * b.az;
  const rho2 = rx * rx + ry * ry + rz * rz;
  if (rho2 > (R_MAX + r) * (R_MAX + r)) return false;
  const rho = Math.sqrt(rho2);
  vicinoProfilo(rho, h);
  if (!VP.dentro && VP.d >= r) return false;
  if (rho > 1e-7) {
    rx /= rho;
    ry /= rho;
    rz /= rho;
  } else {
    // sull'asse: una direzione di traverso qualunque, sempre la stessa del corpo
    rx = 1 - 2 * (b.qy * b.qy + b.qz * b.qz);
    ry = 2 * (b.qx * b.qy + b.qw * b.qz);
    rz = 2 * (b.qx * b.qz - b.qw * b.qy);
  }
  // la spinta, dal birillo verso la sfera: nel piano (raggio, altezza) e poi nel mondo
  let nr, nh, pen;
  if (VP.d < 1e-7) {
    nr = 1;
    nh = 0;
    pen = r;
  } else if (VP.dentro) {
    nr = (VP.r - rho) / VP.d;
    nh = (VP.h - h) / VP.d;
    pen = r + VP.d;
  } else {
    nr = (rho - VP.r) / VP.d;
    nh = (h - VP.h) / VP.d;
    pen = r - VP.d;
  }
  const qh = VP.h - HC;
  contatto(
    s,
    a,
    b,
    b.px + b.ax * qh + rx * VP.r,
    b.py + b.ay * qh + ry * VP.r,
    b.pz + b.az * qh + rz * VP.r,
    nr * rx + nh * b.ax,
    nr * ry + nh * b.ay,
    nr * rz + nh * b.az,
    pen,
    mu,
    e
  );
  return true;
}
function birilloBirillo(s, a, b) {
  const dx = a.px - b.px,
    dy = a.py - b.py,
    dz = a.pz - b.pz;
  if (dx * dx + dy * dy + dz * dz > 0.5 * 0.5) return false;
  let tocca = false;
  for (let k = 0; k < SFERE.length; k++) {
    const h = SFERE[k][0],
      r = SFERE[k][1];
    if (sferaBirillo(s, a, a.px + a.ax * h, a.py + a.ay * h, a.pz + a.az * h, r, b, MU_BB, E_BB))
      tocca = true;
    if (sferaBirillo(s, b, b.px + b.ax * h, b.py + b.ay * h, b.pz + b.az * h, r, a, MU_BB, E_BB))
      tocca = true;
  }
  return tocca;
}
function sveglia(s, b, forza) {
  if (!b.dorme) return;
  b.dorme = false;
  b.quiete = 0;
  if (!b.palla) s.eventi.push({ e: 'birillo', forza });
}

// ---------- il risolutore: impulsi a giri, con attrito e rimbalzo ----------
// massa girata al contrario: I⁻¹·(x, y, z) di un corpo (il birillo ha due valori: attorno all'asse e di traverso)
const IV = [0, 0, 0];
function giraMassa(b, x, y, z) {
  if (b.palla) {
    IV[0] = x * b.iT;
    IV[1] = y * b.iT;
    IV[2] = z * b.iT;
    return;
  }
  const k = (b.ax * x + b.ay * y + b.az * z) * (b.iA - b.iT);
  IV[0] = x * b.iT + b.ax * k;
  IV[1] = y * b.iT + b.ay * k;
  IV[2] = z * b.iT + b.az * k;
}
// quanto cede il punto di contatto di un corpo a una spinta lungo (dx, dy, dz)
function cedevolezza(b, rx, ry, rz, dx, dy, dz) {
  giraMassa(b, ry * dz - rz * dy, rz * dx - rx * dz, rx * dy - ry * dx);
  const cx = IV[1] * rz - IV[2] * ry,
    cy = IV[2] * rx - IV[0] * rz,
    cz = IV[0] * ry - IV[1] * rx;
  return b.im + cx * dx + cy * dy + cz * dz;
}
function spingi(b, rx, ry, rz, jx, jy, jz) {
  b.vx += jx * b.im;
  b.vy += jy * b.im;
  b.vz += jz * b.im;
  giraMassa(b, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx);
  b.wx += IV[0];
  b.wy += IV[1];
  b.wz += IV[2];
}
const VR = [0, 0, 0];
function velocita(c) {
  const a = c.a,
    b = c.b;
  VR[0] = a.vx + a.wy * c.raz - a.wz * c.ray;
  VR[1] = a.vy + a.wz * c.rax - a.wx * c.raz;
  VR[2] = a.vz + a.wx * c.ray - a.wy * c.rax;
  if (b) {
    VR[0] -= b.vx + b.wy * c.rbz - b.wz * c.rby;
    VR[1] -= b.vy + b.wz * c.rbx - b.wx * c.rbz;
    VR[2] -= b.vz + b.wx * c.rby - b.wy * c.rbx;
  }
}
function risolvi(s) {
  const n = s.nc,
    cs = s.contatti;
  for (let i = 0; i < n; i++) {
    const c = cs[i],
      a = c.a,
      b = c.b;
    c.rax = c.px - a.px;
    c.ray = c.py - a.py;
    c.raz = c.pz - a.pz;
    let k = cedevolezza(a, c.rax, c.ray, c.raz, c.nx, c.ny, c.nz);
    if (b) {
      c.rbx = c.px - b.px;
      c.rby = c.py - b.py;
      c.rbz = c.pz - b.pz;
      k += cedevolezza(b, c.rbx, c.rby, c.rbz, c.nx, c.ny, c.nz);
    }
    c.kn = k;
    velocita(c);
    const vn = VR[0] * c.nx + VR[1] * c.ny + VR[2] * c.nz;
    c.meta = vn < -V_RIMBALZO ? -c.e * vn : 0; // la velocità con cui devono separarsi
    c.jn = 0;
    c.jx = c.jy = c.jz = 0;
  }
  for (let g = 0; g < GIRI; g++)
    for (let i = 0; i < n; i++) {
      const c = cs[i],
        a = c.a,
        b = c.b;
      // la spinta
      velocita(c);
      let vn = VR[0] * c.nx + VR[1] * c.ny + VR[2] * c.nz;
      let jn = c.jn + (c.meta - vn) / c.kn;
      if (jn < 0) jn = 0;
      const dj = jn - c.jn;
      c.jn = jn;
      if (dj !== 0) {
        spingi(a, c.rax, c.ray, c.raz, c.nx * dj, c.ny * dj, c.nz * dj);
        if (b) spingi(b, c.rbx, c.rby, c.rbz, -c.nx * dj, -c.ny * dj, -c.nz * dj);
      }
      // l'attrito: contro lo strisciare, mai più di mu per la spinta
      velocita(c);
      vn = VR[0] * c.nx + VR[1] * c.ny + VR[2] * c.nz;
      let tx = VR[0] - vn * c.nx,
        ty = VR[1] - vn * c.ny,
        tz = VR[2] - vn * c.nz;
      const vt = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (vt < 1e-9) continue;
      tx /= vt;
      ty /= vt;
      tz /= vt;
      let kt = cedevolezza(a, c.rax, c.ray, c.raz, tx, ty, tz);
      if (b) kt += cedevolezza(b, c.rbx, c.rby, c.rbz, tx, ty, tz);
      const jt = -vt / kt;
      let nx = c.jx + tx * jt,
        ny = c.jy + ty * jt,
        nz = c.jz + tz * jt;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz),
        max = c.mu * c.jn;
      if (l > max) {
        const k = l > 1e-12 ? max / l : 0;
        nx *= k;
        ny *= k;
        nz *= k;
      }
      const ax = nx - c.jx,
        ay = ny - c.jy,
        az = nz - c.jz;
      c.jx = nx;
      c.jy = ny;
      c.jz = nz;
      spingi(a, c.rax, c.ray, c.raz, ax, ay, az);
      if (b) spingi(b, c.rbx, c.rby, c.rbz, -ax, -ay, -az);
    }
}
function muovi(b, h) {
  b.px += b.vx * h;
  b.py += b.vy * h;
  b.pz += b.vz * h;
  const k = 0.5 * h;
  const qx = b.qx + k * (b.wx * b.qw + b.wy * b.qz - b.wz * b.qy),
    qy = b.qy + k * (b.wy * b.qw + b.wz * b.qx - b.wx * b.qz),
    qz = b.qz + k * (b.wz * b.qw + b.wx * b.qy - b.wy * b.qx),
    qw = b.qw - k * (b.wx * b.qx + b.wy * b.qy + b.wz * b.qz);
  const l = Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
  b.qx = qx / l;
  b.qy = qy / l;
  b.qz = qz / l;
  b.qw = qw / l;
  if (!b.palla) asse(b);
}

// Un passo di PASSO secondi
export function passo(s) {
  if (s.fase !== 'corsa') return;
  const h = PASSO,
    p = s.palla,
    bs = s.birilli;
  s.nc = 0;
  // la gravità
  if (!p.via) p.vy -= G * h;
  for (let i = 0; i < 10; i++) {
    const b = bs[i];
    if (!b.via && !b.dorme) b.vy -= G * h;
  }
  // chi tocca chi
  if (!p.via) {
    contattiPalla(s);
    if (p.px > XH - 0.6)
      for (let i = 0; i < 10; i++) {
        const b = bs[i];
        if (b.via) continue;
        const prima = s.nc;
        if (!sferaBirillo(s, p, p.px, p.py, p.pz, R, b, MU_PB, E_PB)) continue;
        if (b.dorme) {
          const c = s.contatti[prima];
          const vn = (p.vx - b.vx) * c.nx + (p.vy - b.vy) * c.ny + (p.vz - b.vz) * c.nz;
          sveglia(s, b, vn < 0 ? -vn : 0);
        }
        if (s.urto < 0) s.urto = s.t;
      }
  }
  for (let i = 0; i < 10; i++) {
    const a = bs[i];
    if (a.via) continue;
    if (!a.dorme) contattiBirilloMondo(s, a);
    for (let j = i + 1; j < 10; j++) {
      const b = bs[j];
      if (b.via || (a.dorme && b.dorme)) continue;
      const prima = s.nc;
      if (!birilloBirillo(s, a, b)) continue;
      if (a.dorme || b.dorme) {
        const c = s.contatti[prima];
        const vn = (a.vx - b.vx) * c.nx + (a.vy - b.vy) * c.ny + (a.vz - b.vz) * c.nz;
        // il birillo svegliato adesso: anche i suoi contatti con la terra, da questo passo
        const d = a.dorme ? a : b;
        sveglia(s, d, vn < 0 ? -vn : vn);
        contattiBirilloMondo(s, d);
      }
    }
  }
  risolvi(s);
  // si muovono
  if (!p.via) muovi(p, h);
  for (let i = 0; i < 10; i++) {
    const b = bs[i];
    if (b.via || b.dorme) continue;
    const fv = 1 - FRENO_BIRILLO * h,
      fw = 1 - (FRENO_GIRO + (b.aTerra ? FRENO_ROTOLO : 0)) * h;
    b.vx *= fv;
    b.vy *= fv;
    b.vz *= fv;
    b.wx *= fw;
    b.wy *= fw;
    b.wz *= fw;
    if (b.aTerra) {
      // il legno frena chi rotola anche di una quantità fissa: così il birillo steso si ferma davvero
      const w = Math.sqrt(b.wx * b.wx + b.wy * b.wy + b.wz * b.wz);
      const k = w > ATTRITO_ROTOLO * h ? 1 - (ATTRITO_ROTOLO * h) / w : 0;
      b.wx *= k;
      b.wy *= k;
      b.wz *= k;
    }
    muovi(b, h);
  }
  // i corpi entrati uno nell'altro si staccano piano
  for (let i = 0; i < s.nc; i++) {
    const c = s.contatti[i];
    if (c.pen <= CEDE) continue;
    const a = c.a,
      b = c.b;
    let d = SPINTA * (c.pen - CEDE);
    if (d > 0.004) d = 0.004;
    const tot = a.im + (b ? b.im : 0);
    const ka = (d * a.im) / tot;
    a.px += c.nx * ka;
    a.py += c.ny * ka;
    a.pz += c.nz * ka;
    if (b) {
      const kb = (d * b.im) / tot;
      b.px -= c.nx * kb;
      b.py -= c.ny * kb;
      b.pz -= c.nz * kb;
    }
  }
  // i birilli quasi fermi si addormentano
  for (let i = 0; i < 10; i++) {
    const b = bs[i];
    if (b.via || b.dorme) continue;
    const fermo =
      b.aTerra &&
      b.vx * b.vx + b.vy * b.vy + b.vz * b.vz < SONNO_V2 &&
      b.wx * b.wx + b.wy * b.wy + b.wz * b.wz < SONNO_W2;
    b.quiete = fermo ? b.quiete + 1 : 0;
    if (b.quiete > SONNO_PASSI) {
      b.dorme = true;
      b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
    }
  }
  s.n++;
  s.t = s.n * h;
  // la palla: come arriva ai birilli, canalina, fossa
  if (!p.via) {
    const az = p.pz < 0 ? -p.pz : p.pz;
    if (!s.arrivo && p.px >= XH - 0.3)
      s.arrivo = { t: s.t, v: Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz), z: p.pz };
    if (!s.canalina && s.urto < 0 && p.px > 0 && p.px < XH - 0.3 && az > L2 + 0.03 && p.py < R - 0.01) {
      s.canalina = true;
      s.eventi.push({ e: 'canalina', forza: 1 });
    }
    if (s.fossa < 0 && p.px > FINE && p.py < 0) {
      s.fossa = s.t;
      s.eventi.push({ e: 'fossa', forza: 1 });
    }
    if (s.fossa >= 0 && s.t - s.fossa > DOPO_FOSSA) p.via = true;
  }
  // finito: la palla è uscita (o è ferma) e i birilli dormono, oppure è passato il tempo
  let svegli = 0;
  for (let i = 0; i < 10; i++) if (!bs[i].via && !bs[i].dorme) svegli++;
  const pallaFerma = p.via || p.vx * p.vx + p.vy * p.vy + p.vz * p.vz < 0.0004;
  if (pallaFerma && !p.via) s.resto++;
  else s.resto = 0;
  if (
    (p.via && svegli === 0) ||
    (s.resto > 960 && svegli === 0) ||
    (s.urto >= 0 && s.t - s.urto > DOPO_URTO) ||
    s.t > TEMPO_MASSIMO
  )
    s.fase = 'fine';
}

// Va avanti di dt secondi a passi interi (il telefono lo chiama a ogni fotogramma); dice quanti passi ha fatto
export function avanza(s, dt) {
  if (s.fase !== 'corsa') return 0;
  s.dt = (s.dt || 0) + Math.min(dt, 0.1);
  let n = 0;
  while (s.dt >= PASSO && s.fase === 'corsa') {
    passo(s);
    s.dt -= PASSO;
    n++;
  }
  return n;
}
// un birillo è giù se è inclinato più di 30°, steso, in canalina o nella fossa
export function giu(b) {
  const az = b.pz < 0 ? -b.pz : b.pz;
  return !b.via && (b.ay < 0.866 || b.py < 0.1 || b.px > FINE || az > L2);
}
// i birilli abbattuti in questo tiro: i numeri da 1 a 10
export function abbattuti(s) {
  const lista = [];
  s.birilli.forEach((b, i) => giu(b) && lista.push(i + 1));
  return lista;
}
// quali restano in piedi dopo il tiro (bit 0 = birillo 1): da dare al tiro dopo
export function inPiedi(s) {
  let m = 0;
  s.birilli.forEach((b, i) => {
    if (!b.via && !giu(b)) m |= 1 << i;
  });
  return m;
}

// Tutto un tiro in un colpo (il server e le prove): q sono i numeri interi di rilascio() o quantizza()
export function simula(q, { birilli = 1023 } = {}) {
  const s = nuovoTiro({ birilli });
  lancia(s, q);
  while (s.fase === 'corsa') passo(s);
  return {
    giu: abbattuti(s),
    inPiedi: inPiedi(s),
    canalina: s.canalina,
    arrivo: s.arrivo,
    urto: s.urto,
    tempo: s.t,
    stato: s
  };
}
