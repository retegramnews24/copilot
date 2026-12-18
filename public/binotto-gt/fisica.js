// Binotto GT: la guida (docs/binotto-gt.md, «Guida»). Solo conti, niente three.js, così si prova in node.
// Auto vista dall'alto con quattro ruote: ognuna ha il suo carico, che cambia col peso che si sposta (beccheggio e
// rollio come molle con ammortizzatore), e la sua gomma (forza laterale dalla deriva con la curva che sale, ha un
// massimo e cala; spinta e frenata che si mangiano la tenuta laterale). Passo fisso di 1/240 di secondo.
// Assi dell'auto: x avanti, y a sinistra. Nel mondo: avanti = (sin h, cos h) sul piano x-z, sinistra = (cos h, -sin h).

export const PASSO = 1 / 240;
const G = 9.81;

export const GT = {
  massa: 1300,
  inerzia: 1850, // attorno all'asse verticale
  a: 1.2, // dal baricentro all'asse davanti
  b: 1.3, // dal baricentro all'asse dietro
  carreggiata: 1.6,
  altezza: 0.46, // del baricentro
  raggio: 0.33, // della ruota
  presa: 1.15, // gomme sportive sull'asfalto
  presaDietro: 1.12, // le gomme dietro sono più larghe
  cx: 0.72, // resistenza dell'aria (Cx per sezione, m²)
  coppia: [
    [800, 250],
    [2000, 330],
    [4000, 400],
    [5500, 410],
    [6800, 370],
    [7400, 330]
  ],
  minimo: 900,
  limitatore: 7400,
  rapporti: [3.15, 2.18, 1.66, 1.32, 1.08, 0.9],
  retro: 3.0,
  finale: 3.7,
  rendimento: 0.88,
  frenata: 1.25, // freno massimo in g
  ripartizione: 0.68, // parte della frenata sulle ruote davanti
  rollioDavanti: 0.6, // parte del rollio portata dall'asse davanti
  sterzoMax: 0.55, // ruote, in radianti (31°)
  // molle e ammortizzatori della scocca (beccheggio e rollio) e molla di una ruota per la compressione da vedere
  beccheggio: { k: 190000, c: 19000, i: 1900 },
  rollio: { k: 120000, c: 7700, i: 500 },
  mollaRuota: 32000
};
const GT_BASE = GT;

// def: i numeri dell'auto (GT di base; Binotto Rally passa la sua, public/binotto-rally/auto-rally.js). L'auto se li
// porta dietro (auto.def) e passo e compressioni usano quelli.
export function nuovaAuto(x = 0, z = 0, h = 0, def = GT) {
  return {
    def,
    x,
    z,
    h,
    u: 0, // velocità in avanti (m/s)
    v: 0, // velocità verso sinistra
    r: 0, // giri su sé stessa (rad/s, positiva = verso sinistra)
    ax: 0,
    ay: 0, // accelerazioni nell'auto (per il peso che si sposta)
    pitch: 0,
    pitchV: 0, // beccheggio (positivo = muso giù)
    roll: 0,
    rollV: 0, // rollio (positivo = scocca piegata a destra)
    sterzo: 0, // angolo delle ruote davanti
    marcia: 1, // -1 retromarcia
    cambio: 0, // tempo che manca alla fine del cambio di marcia
    chiesta: 0, // col cambio a mano: +1 sali, -1 scendi (la fa passo appena può)
    giri: 900,
    ruote: [0, 1, 2, 3].map(i => ({
      dx: i < 2 ? def.a : -def.b,
      dy: i % 2 ? -def.carreggiata / 2 : def.carreggiata / 2,
      carico: 0,
      giro: 0, // velocità di rotazione (rad/s), solo da vedere
      angolo: 0,
      scivola: 0, // quanto scivola (0-1), per il fischio e i segni
      fondo: 'asfalto',
      indice: -1
    })),
    indice: -1
  };
}

// curva della gomma: 0 con deriva 0, massimo 1 verso 8°, poi cala fino a circa 0,9
const B = 19,
  C = 1.3;
const gomma = alpha => Math.sin(C * Math.atan(B * alpha));

function coppiaDi(giri, GT) {
  const t = GT.coppia;
  if (giri <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++)
    if (giri <= t[i][0]) {
      const [g0, c0] = t[i - 1],
        [g1, c1] = t[i];
      return c0 + ((c1 - c0) * (giri - g0)) / (g1 - g0);
    }
  return t.at(-1)[1];
}

const rapportoDi = (GT, marcia) => (marcia < 0 ? -GT.retro : GT.rapporti[marcia - 1]) * GT.finale;

// Un passo di guida. comandi: { sterzo -1..1 (positivo = sinistra), gas 0..1, freno 0..1, manoFreno, aiuti: {abs,
// trazione, sterzoDolce} }. fondo(x, z, vicino) dice per ogni ruota { presa, rotola, tipo, i }.
export function passo(auto, comandi, fondo, dt = PASSO) {
  // i numeri dell'auto (GT di base): qui sotto «GT» è l'auto che si guida
  const GT = auto.def || GT_BASE;
  const rapporto = marcia => rapportoDi(GT, marcia);
  const coppiaA = giri => coppiaDi(giri, GT);
  const { massa: m, a, b, carreggiata: t, altezza: hc } = GT;
  const vel = Math.hypot(auto.u, auto.v);
  const aiuti = comandi.aiuti || {};

  // sterzo: coi tasti si gira piano e l'angolo cala con la velocità; col joypad la levetta comanda direttamente
  let voluto = comandi.sterzo * GT.sterzoMax;
  if (aiuti.sterzoDolce) voluto /= 1 + (vel / 26) ** 2;
  const rapido = aiuti.sterzoDolce ? (comandi.sterzo ? 1.6 : 3) : 12;
  auto.sterzo += Math.max(-rapido * dt, Math.min(rapido * dt, voluto - auto.sterzo));

  const avanti = auto.u;
  if (auto.cambio > 0) auto.cambio -= dt;
  const giriIn = marcia => (Math.abs(avanti) / GT.raggio) * Math.abs(rapporto(marcia)) * (60 / (2 * Math.PI));
  const aMano = comandi.cambioAMano;
  if (aMano) {
    // cambio a mano (scelto nel menu): auto.chiesta = +1 (E, ▲) o -1 (Q, ▼), fatta appena il cambio è libero; non
    // scala se il motore andrebbe oltre 7.900 giri; dalla prima, da fermi, Q mette la retromarcia
    if (auto.chiesta && auto.cambio <= 0) {
      if (auto.chiesta > 0) {
        if (auto.marcia < 0) auto.marcia = 1;
        else if (auto.marcia < GT.rapporti.length) (auto.marcia++, (auto.cambio = 0.15));
      } else if (auto.marcia > 1 && giriIn(auto.marcia - 1) < 7900) (auto.marcia--, (auto.cambio = 0.12));
      else if (auto.marcia === 1 && vel < 1) auto.marcia = -1;
      auto.chiesta = 0;
    }
  } else if (auto.marcia > 0) {
    // cambio automatico, retromarcia col freno da fermi
    auto.chiesta = 0;
    const giriRuota = (avanti / GT.raggio) * rapporto(auto.marcia) * (60 / (2 * Math.PI));
    if (giriRuota > 7000 && auto.marcia < GT.rapporti.length && auto.cambio <= 0)
      (auto.marcia++, (auto.cambio = 0.15));
    else if (auto.marcia > 1 && auto.cambio <= 0) {
      const sotto = (avanti / GT.raggio) * rapporto(auto.marcia - 1) * (60 / (2 * Math.PI));
      if (sotto < 4600) (auto.marcia--, (auto.cambio = 0.12));
    }
    if (vel < 0.8 && comandi.freno > 0.5 && !comandi.gas) auto.marcia = -1;
  } else if (vel < 0.8 && comandi.gas > 0.5 && !comandi.freno) auto.marcia = 1;
  // in retromarcia col cambio automatico gas e freno si scambiano (col cambio a mano no)
  const scambia = auto.marcia < 0 && !aMano;
  const gas = scambia ? comandi.freno : comandi.gas;
  const freno = scambia ? comandi.gas : comandi.freno;

  // giri del motore dalle ruote dietro
  const ruotaDietro = avanti / GT.raggio;
  let giri = Math.abs(ruotaDietro * rapporto(auto.marcia)) * (60 / (2 * Math.PI));
  giri = Math.max(GT.minimo, giri);
  let coppia = 0;
  if (auto.cambio <= 0) {
    if (giri < GT.limitatore) coppia = coppiaA(giri) * gas;
    coppia -= (1 - gas) * 0.08 * coppiaA(giri) * (giri / GT.limitatore); // freno motore
    if (vel < 1 && !gas) coppia = 0;
  }
  const spinta = (coppia * rapporto(auto.marcia) * GT.rendimento) / GT.raggio;

  // carichi delle ruote: peso fermo + spostamento dal beccheggio e dal rollio (molle con ammortizzatore)
  const P = auto.pitch,
    R = auto.roll;
  const mb = GT.beccheggio,
    mr = GT.rollio;
  const momP = -m * auto.ax * hc,
    momR = m * auto.ay * hc;
  auto.pitchV += ((momP - mb.k * P - mb.c * auto.pitchV) / mb.i) * dt;
  auto.pitch += auto.pitchV * dt;
  auto.rollV += ((momR - mr.k * R - mr.c * auto.rollV) / mr.i) * dt;
  auto.roll += auto.rollV * dt;
  const versoDavanti = (mb.k * auto.pitch + mb.c * auto.pitchV) / (a + b);
  const versoDestra = (mr.k * auto.roll + mr.c * auto.rollV) / t;
  const fermo = [(m * G * b) / (a + b) / 2, (m * G * a) / (a + b) / 2];
  const ruote = auto.ruote;
  for (let i = 0; i < 4; i++) {
    const w = ruote[i],
      davanti = i < 2,
      sinistra = i % 2 === 0;
    const quota = davanti ? GT.rollioDavanti : 1 - GT.rollioDavanti;
    let c = fermo[davanti ? 0 : 1] + (davanti ? 1 : -1) * (versoDavanti / 2);
    c += (sinistra ? -1 : 1) * versoDestra * quota;
    w.carico = Math.max(0, c);
  }

  // forze delle gomme
  const sh = Math.sin(auto.h),
    ch = Math.cos(auto.h);
  let Fx = 0,
    Fy = 0,
    Mz = 0;
  const frenoTot = freno * GT.frenata * m * G;
  for (let i = 0; i < 4; i++) {
    const w = ruote[i],
      davanti = i < 2;
    // fondo sotto la ruota
    const wx = auto.x + sh * w.dx + ch * w.dy,
      wz = auto.z + ch * w.dx - sh * w.dy;
    const f = fondo(wx, wz, w.indice >= 0 ? w.indice : auto.indice);
    w.indice = f.i;
    w.fondo = f.tipo;
    // velocità della ruota nell'auto, poi nella ruota (le davanti sterzano)
    const vx = auto.u - auto.r * w.dy,
      vy = auto.v + auto.r * w.dx;
    const d = davanti ? auto.sterzo : 0,
      cd = Math.cos(d),
      sd = Math.sin(d);
    const vl = cd * vx + sd * vy,
      vt = -sd * vx + cd * vy;
    const Fz = w.carico;
    // la gomma tiene un po' meno, in proporzione, quando è più carica
    const tiene =
      GT.presa *
      (davanti ? 1 : GT.presaDietro) *
      f.presa *
      (1 - 0.08 * (Fz / fermo[davanti ? 0 : 1] - 1)) *
      Fz;
    // forza laterale dalla deriva
    const alpha = Math.atan2(vt, Math.max(Math.abs(vl), 4));
    let lat = -tiene * gomma(alpha);
    // spinta e frenata: la spinta va dietro (GT), o in parte anche davanti con la trazione integrale
    // (trazioneDavanti = parte della spinta sulle ruote davanti; Binotto Rally 0,25: 75% dietro e 25% davanti)
    const td = GT.trazioneDavanti || 0;
    let lon = ((davanti ? td : 1 - td) * spinta) / 2;
    const quota = davanti ? GT.ripartizione : 1 - GT.ripartizione;
    let fr = (frenoTot * quota) / 2;
    if (aiuti.abs) fr = Math.min(fr, 0.8 * tiene);
    if (fr > 0) lon -= Math.abs(vl) > 0.4 ? Math.sign(vl) * fr : (vl / 0.4) * fr;
    // controllo di trazione: la spinta prende solo la tenuta che la curva lascia libera
    if (aiuti.trazione && (!davanti || td > 0) && lon > 0)
      lon = Math.min(lon, Math.max(0.2 * tiene, 0.9 * Math.sqrt(Math.max(0, tiene * tiene - lat * lat))));
    // rotolamento ed erba
    lon -= Math.sign(vl) * Math.min(1, Math.abs(vl)) * f.rotola * Fz;
    let scivola = 0;
    if (!davanti && comandi.manoFreno && vel > 0.5) {
      // freno a mano: le ruote dietro si bloccano e strisciano dove va la ruota
      const vv = Math.hypot(vl, vt) || 1;
      lon = (-0.8 * tiene * vl) / vv;
      lat = (-0.8 * tiene * vt) / vv;
      scivola = 1;
    } else if (Math.abs(lon) > tiene) {
      // ruota che slitta (gas senza controllo di trazione, o freno senza ABS): striscia e tiene poco di lato
      lon = Math.sign(lon) * 0.9 * tiene;
      lat = Math.sign(lat) * Math.min(Math.abs(lat), Math.sqrt(1 - 0.81) * tiene);
      scivola = 1;
    } else {
      // cerchio di aderenza: insieme non superano la tenuta
      const tot = Math.hypot(lon, lat);
      if (tot > tiene) ((lon *= tiene / tot), (lat *= tiene / tot));
      scivola = Math.max(0, Math.min(1, (Math.abs(alpha) - 0.1) / 0.15));
    }
    w.scivola = vel > 3 ? scivola : 0;
    // dalla ruota all'auto
    const fx = cd * lon - sd * lat,
      fy = sd * lon + cd * lat;
    Fx += fx;
    Fy += fy;
    Mz += w.dx * fy - w.dy * fx;
    // giro della ruota, solo da vedere
    w.giro = w.scivola && !davanti && comandi.manoFreno ? 0 : vl / GT.raggio;
    w.angolo += w.giro * dt;
  }
  // aria
  const aria = 0.5 * 1.2 * GT.cx * vel;
  Fx -= aria * auto.u;
  Fy -= aria * auto.v;

  // moto: nell'auto che gira servono anche i termini della rotazione
  auto.ax = Fx / m;
  auto.ay = Fy / m;
  auto.u += (auto.ax + auto.r * auto.v) * dt;
  auto.v += (auto.ay - auto.r * auto.u) * dt;
  auto.r += (Mz / GT.inerzia) * dt;
  // ferma del tutto quando è quasi ferma e nessuno spinge
  if (!gas && Math.hypot(auto.u, auto.v) < 0.05 && Math.abs(auto.r) < 0.05) auto.u = auto.v = auto.r = 0;
  auto.h += auto.r * dt;
  auto.x += (sh * auto.u + ch * auto.v) * dt;
  auto.z += (ch * auto.u - sh * auto.v) * dt;

  // giri del motore (da vedere e sentire): salgono quando le ruote dietro slittano col gas
  const slitta = ruote[2].scivola + ruote[3].scivola;
  let bersaglio = giri + (gas && slitta && !comandi.manoFreno ? 2500 * gas : 0);
  if (vel < 1) bersaglio = GT.minimo + gas * 5200;
  bersaglio = Math.min(GT.limitatore + 100, bersaglio);
  auto.giri += (bersaglio - auto.giri) * Math.min(1, dt * 12);
  return auto;
}

// Compressione di ogni molla (metri, positiva = schiacciata) rispetto all'auto ferma: per far vedere le sospensioni.
export function compressioni(auto) {
  const D = auto.def || GT;
  const fermo = [(D.massa * G * D.b) / (D.a + D.b) / 2, (D.massa * G * D.a) / (D.a + D.b) / 2];
  return auto.ruote.map((w, i) => (w.carico - fermo[i < 2 ? 0 : 1]) / D.mollaRuota);
}
