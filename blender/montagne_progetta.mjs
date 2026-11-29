// Progetta il tracciato delle montagne russe dalle forze (coordinate di Blender: x, y verso il mare, z in alto).
// Uscita: punti ogni 0,5 m [x, y, z, ux, uy, uz] (il «su» viene dopo, dalle forze: inclinazione «heartline»).
import fs from 'fs';
const G = 9.81;
const MU = 0.015;
const KD = (0.5 * 1.2 * 1.4) / 1390;
const P = JSON.parse(process.argv[2] || '{}');
const par = {
  lift: 45, liftR0: 15, liftR1: 12, top: 32.7,
  drop: 58, dropR: 9, Fdrop: 3.4,
  loopF: 3.6, loopTop: 0.7, loopRamp: 8, loopShift: -3,
  preLoop: 4,
  turnR: 10, turnH: 6,
  hillUp: 30, Fval: 3.3, Fcrest: 0.15, hillStraight: 4,
  hill2Up: 20, Fcrest2: 0.4, hill2Ratio: 0.3, yHillsEnd: 4, descent: 14,
  ...P
};
let s = { x: 40, y: -48, z: 0.97, psi: Math.PI / 2, phi: 0, v2: 0 };
const pts = [];
const ds = 0.02;
let acc = 0;
let upHint = null;
const push = () => pts.push(upHint ? [s.x, s.y, s.z, ...upHint] : [s.x, s.y, s.z]);
push();
let chain = false;
function step(kphi, kpsi, lat = 0) {
  s.phi += kphi * ds;
  s.psi += kpsi * ds;
  const c = Math.cos(s.phi);
  s.x += c * Math.cos(s.psi) * ds + lat * -Math.sin(s.psi);
  s.y += c * Math.sin(s.psi) * ds + lat * Math.cos(s.psi);
  s.z += Math.sin(s.phi) * ds;
  // energia (stima per il progetto): gravità, attrito con la forza normale, aria
  const N = Math.hypot(s.v2 * kphi + G * c, s.v2 * kpsi * c);
  s.v2 += (-2 * G * Math.sin(s.phi) - 2 * MU * N - 2 * KD * s.v2) * ds;
  if (chain) s.v2 = Math.max(s.v2, 3.2 * 3.2);
  s.v2 = Math.max(s.v2, 0.5);
  acc += ds;
  if (acc >= 0.5 - 1e-9) {
    acc = 0;
    push();
  }
}
const straight = L => {
  for (let k = 0; k < L / ds; k++) step(0, 0);
};
// arco verticale di raggio R fino all'angolo phi1 (gradi)
const pitchTo = (deg, R) => {
  const t = (deg * Math.PI) / 180;
  const sg = Math.sign(t - s.phi);
  while (sg * (t - s.phi) > 1e-6) step((sg * Math.min(1 / R, Math.abs(t - s.phi) / ds)), 0);
};
// curva verticale dalle forze: F(phi) è la forza voluta sul sedile (m/s²), con raggio minimo Rmin
const pitchForce = (deg, F, Rmin = 6) => {
  const t = (deg * Math.PI) / 180;
  const sg = Math.sign(t - s.phi);
  let n = 0;
  while (sg * (t - s.phi) > 1e-6 && n++ < 1e6) {
    let k = (F(s.phi) - G * Math.cos(s.phi)) / s.v2;
    if (Math.sign(k) !== sg) k = 0;
    k = sg * Math.max(Math.abs(k), 0.04); // almeno raggio 25 m: si arriva all'angolo senza code lunghe
    k = sg * Math.min(Math.abs(k), 1 / Rmin);
    k = sg * Math.min(Math.abs(k), Math.abs(t - s.phi) / ds);
    step(k, 0);
  }
};

// 1. stazione: dritto e in piano fino a y -22
straight(-22 - s.y);
// 2. salita a catena
chain = true;
pitchTo(par.lift, par.liftR0);
{
  // quanto dritto per arrivare in cima a «top»: la curva in cima alza di R1·(1 − cos)
  const rise = par.liftR1 * (1 - Math.cos((par.lift * Math.PI) / 180));
  const L = (par.top - rise - s.z) / Math.sin((par.lift * Math.PI) / 180);
  straight(L);
}
pitchTo(0, par.liftR1);
straight(1.0);
chain = false;
// 3. prima discesa: si piega dolce in giù (raggio minimo 9 m, la velocità è bassa)
pitchForce(-par.drop, () => 0.35 * G, par.dropR);
const yAfterCrest = s.y;
// dritto in discesa fino all'altezza giusta per la richiamata
// (si prova la lunghezza del dritto perché il fondo sia a 3 m)
// richiamata in fondo: la forza sale in 6 m (rampa, niente scatti) e torna a 1 g negli ultimi 18° (raccordo)
function pullOut() {
  let sl = 0;
  const out = (18 * Math.PI) / 180;
  let n = 0;
  while (s.phi < -1e-6 && n++ < 1e6) {
    const r = Math.min(1, sl / 6) * Math.min(1, -s.phi / out);
    const F = G * Math.cos(s.phi) + r * (par.Fdrop * G - G * Math.cos(s.phi));
    let k = (F - G * Math.cos(s.phi)) / s.v2;
    k = Math.max(0.03, Math.min(1 / 6, k));
    k = Math.min(k, -s.phi / ds);
    step(k, 0);
    sl += ds;
  }
}
{
  const save = JSON.stringify({ s, n: pts.length, acc });
  let lo = 0;
  let hi = 60;
  for (let it = 0; it < 30; it++) {
    const L = (lo + hi) / 2;
    Object.assign(s, JSON.parse(save).s);
    pts.length = JSON.parse(save).n;
    acc = JSON.parse(save).acc;
    straight(L);
    pullOut();
    if (s.z > 3.0) lo = L;
    else hi = L;
    if (process.env.DEBUG) console.log('L', L.toFixed(2), 'fondo', s.z.toFixed(2), 'y', s.y.toFixed(1));
  }
}
straight(par.preLoop);
// 4. giro della morte a goccia: forza voluta dall'ingresso (rampa) al culmine, poi a specchio
function loopEl(loopF, loopTop, loopRamp, loopShift, tag) {
  const startIdx = pts.length - 1;
  const x0 = s.x, y0 = s.y, z0 = s.z;
  let sl = 0;
  const Fmax = loopF * G, Ftop = loopTop * G;
  let n = 0;
  while (s.phi < Math.PI - 1e-6 && n++ < 1e6) {
    const u = s.phi / Math.PI;
    const target = Ftop + (Fmax - Ftop) * Math.pow(Math.cos((u * Math.PI) / 2), 1.6);
    const ramp = Math.min(1, sl / loopRamp);
    const F = G + ramp * (target - G) + (1 - ramp) * 0;
    let k = (F - G * Math.cos(s.phi)) / s.v2;
    k = Math.max(0.003, Math.min(1 / 4, k, (Math.PI - s.phi) / ds));
    step(k, 0);
    sl += ds;
  }
  // seconda metà a specchio rispetto al culmine (stesso piano), con lo spostamento di lato su tutto il giro
  const half = pts.slice(startIdx);
  const top = half[half.length - 1];
  const dir = [Math.cos(s.psi), Math.sin(s.psi)];
  const mirror = [];
  for (let i = half.length - 2; i >= 0; i--) {
    const p = half[i];
    const along = (p[0] - top[0]) * dir[0] + (p[1] - top[1]) * dir[1];
    mirror.push([top[0] - along * dir[0] + (p[0] - top[0] - along * dir[0]), top[1] - along * dir[1] + (p[1] - top[1] - along * dir[1]), p[2]]);
  }
  // attenzione: lo specchio ribalta l'avanzare; dopo il culmine il treno torna indietro lungo «dir»
  for (const p of mirror) pts.push(p);
  const all = pts.slice(startIdx);
  const nL = all.length;
  for (let i = 0; i < nL; i++) {
    const f = i / (nL - 1);
    const sh = loopShift * (0.5 - 0.5 * Math.cos(Math.PI * f));
    pts[startIdx + i] = [all[i][0] - dir[1] * sh, all[i][1] + dir[0] * sh, all[i][2]];
  }
  const last = pts[pts.length - 1];
  s.x = last[0]; s.y = last[1]; s.z = last[2]; s.phi = 0;
  // velocità all'uscita: come all'ingresso meno le perdite di un giro (stima)
  s.v2 = s.v2 + 2 * G * (top[2] - last[2]) - 0;
  par[tag] = { h: top[2] - z0, len: nL * 0.5, x0, y0 };
}
loopEl(par.loopF, par.loopTop, par.loopRamp, par.loopShift, '_loop');
straight(par.postLoop ?? 3);
// 5. curva sulla spiaggia: mezzo giro a destra con raggio turnR, salendo e scendendo di turnH (inclinata dalle forze)
{
  // mezzo giro con i raccordi a clotoide (la curvatura cresce piano per Lr metri, poi costante, poi cala):
  // si cerca la curvatura massima perché il giro sia largo esattamente fino a x 57
  const W = 57 - s.x;
  const Lr = par.turnRamp || 9;
  const shape = km => {
    const Lc = Math.PI / km - Lr;
    const Ltot = Lc + 2 * Lr;
    const h = 0.01;
    let x = 0, y = 0, a = 0;
    const out = [];
    for (let t = 0; t < Ltot; t += h) {
      const k = t < Lr ? (km * t) / Lr : t > Lr + Lc ? (km * (Ltot - t)) / Lr : km;
      a += k * h;
      x += Math.sin(a) * h; // verso destra (+x)
      y += Math.cos(a) * h; // avanti (+y)
      out.push([x, y, a]);
    }
    return out;
  };
  let lo = 0.02, hi = 0.5;
  for (let it = 0; it < 40; it++) {
    const km = (lo + hi) / 2;
    const sh = shape(km);
    if (sh[sh.length - 1][0] > W) lo = km; else hi = km;
  }
  const curve = shape((lo + hi) / 2);
  par.turnR = 2 / (lo + hi);
  const step2 = Math.max(1, Math.round(ds / 0.01));
  const pl = curve.filter((_, i) => i % step2 === 0);
  const n = pl.length;
  const z0 = s.z;
  const psi0 = s.psi;
  const x00 = s.x, y00 = s.y;
  for (let k = 1; k < n; k++) {
    const f = k / (n - 1);
    const a = pl[k][2];
    // salita e discesa con curvatura nulla agli estremi (niente scatti verticali all'ingresso)
    const sm = f < 0.5 ? 2 * f : 2 - 2 * f;
    const zt = z0 + par.turnH * (sm * sm * sm * (10 - 15 * sm + 6 * sm * sm));
    const nx = x00 + pl[k][0];
    const ny = y00 + pl[k][1];
    const dh = Math.hypot(nx - s.x, ny - s.y);
    const R = dh / Math.max(1e-6, a - pl[k - 1][2]);
    s.phi = Math.atan2(zt - s.z, dh);
    s.psi = psi0 - a;
    // energia con la stessa formula di step
    const c = Math.cos(s.phi);
    const N = Math.hypot(G * c, s.v2 / R);
    s.v2 += (-2 * G * (zt - s.z) - 2 * MU * N * Math.hypot(dh, zt - s.z) - 2 * KD * s.v2 * Math.hypot(dh, zt - s.z));
    s.x = nx; s.y = ny; s.z = zt;
    acc += Math.hypot(dh, zt - s.z) || dh;
    if (acc >= 0.5 - 1e-9) { acc = 0; push(); }
  }
  s.phi = 0;
  s.psi = -Math.PI / 2;
}
const turnEnd = { x: s.x, y: s.y, z: s.z };
// 6. ritorno lungo il bordo est (x 57, verso sud): gobba alta col «galleggiamento», gobba piccola, poi in piano
s.x = 57; // (la curva finisce già qui: piccolo errore di arrotondamento)
function hill(up, Fval, Fcrest, L) {
  // valle in salita (forza Fval), dritto, culmine (forza Fcrest: si galleggia), dritto in discesa, valle (Fval)
  const valley = target => {
    let sl = 0;
    const t = (target * Math.PI) / 180;
    let n = 0;
    while (s.phi < t - 1e-6 && n++ < 1e6) {
      const r = Math.min(1, sl / 5) * Math.min(1, (t - s.phi) / (12 * Math.PI / 180) + 0.15);
      const F = G * Math.cos(s.phi) + r * (Fval * G - G * Math.cos(s.phi));
      let k = (F - G * Math.cos(s.phi)) / s.v2;
      k = Math.max(0.03, Math.min(1 / 6, k));
      step(Math.min(k, (t - s.phi) / ds), 0);
      sl += ds;
    }
  };
  valley(up);
  straight(L);
  pitchForce(-up, () => Fcrest * G, 6);
  straight(L);
  valley(0);
}
// cavatappi: il binario gira di 360° attorno a un asse dritto (lungo la direzione di marcia), a raggio crescente e
// calante (raccordi), con l'asse sollevato perché il punto più basso resti alto da terra
function corkscrew() {
  const Lc = par.cockLen, rmax = par.cockR, Lr = par.cockRamp;
  // prima si sale dolcemente all'altezza dell'asse
  const zEntry = par.cockZ || 3.5;
  const zAxis = zEntry + rmax;
  {
    const z0 = s.z, n = 10 / ds;
    for (let k = 0; k < n; k++) {
      const f = (k + 1) / n;
      const zt = z0 + (zEntry - z0) * (f * f * f * (10 - 15 * f + 6 * f * f));
      s.phi = Math.atan2(zt - s.z, ds);
      step(0, 0);
    }
    s.phi = 0;
    s.z = zEntry;
  }
  const dir = [Math.cos(s.psi), Math.sin(s.psi)];
  const side = [-dir[1], dir[0]]; // a sinistra
  const ax0 = [s.x, s.y];
  const h = 0.01;
  const N = Math.round(Lc / h);
  let prev = [s.x, s.y, s.z];
  for (let k = 1; k <= N; k++) {
    const t = k * h;
    const f = t / Lc;
    const rr = rmax;
    const th = -Math.PI / 2 + 2 * Math.PI * (f * f * f * (10 - 15 * f + 6 * f * f));
    const px = ax0[0] + dir[0] * t + side[0] * rr * Math.cos(th);
    const py = ax0[1] + dir[1] * t + side[1] * rr * Math.cos(th);
    const pz = zAxis + rr * Math.sin(th) + rr * 0; // asse fisso
    const d = Math.hypot(px - prev[0], py - prev[1], pz - prev[2]);
    // energia: gravità, attrito con forza ~ v²κ (stima), aria
    const kap = (2 * Math.PI) ** 2 * rr / Lc ** 2;
    s.v2 += -2 * G * (pz - prev[2]) - 2 * MU * (s.v2 * kap + G) * d - 2 * KD * s.v2 * d;
    s.x = px; s.y = py; s.z = pz;
    prev = [px, py, pz];
    // nel cavatappi il «su» guarda l'asse
    upHint = [ax0[0] + dir[0] * t - px, ax0[1] + dir[1] * t - py, zAxis - pz];
    acc += d;
    if (acc >= 0.5 - 1e-9) { acc = 0; push(); }
  }
  upHint = null;
  s.phi = 0;
  par._cork = { zAxis, v: Math.sqrt(s.v2) };
}
function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function sm2(f) { return f; }
// le due gobbe riempiono il ritorno fino a y = yHillsEnd: si cerca la lunghezza dei tratti dritti
{
  const save = JSON.stringify({ s, n: pts.length, acc });
  const run = hs => {
    const sv = JSON.parse(save);
    Object.assign(s, sv.s);
    pts.length = sv.n;
    acc = sv.acc;
    straight(par.preHill || 2);
    if (par.loop2) {
      loopEl(par.loop2F, par.loop2Top, par.loopRamp, par.loop2Shift, '_loop2');
      straight(hs);
      if (par.hill2Up > 0) hill(par.hill2Up, par.Fval, par.Fcrest2, 0);
      straight(hs);
      corkscrew();
    } else {
      hill(par.hillUp, par.Fval, par.Fcrest, hs);
      straight(2);
      hill(par.hill2Up, par.Fval, par.Fcrest2, hs * par.hill2Ratio);
    }
    return s.y;
  };
  let lo = 0, hi = 40;
  for (let it = 0; it < 30; it++) {
    const hs = (lo + hi) / 2;
    if (run(hs) > par.yHillsEnd) lo = hs; else hi = hs;
  }
  run((lo + hi) / 2);
  par._hs = (lo + hi) / 2;
}
const yHills = s.y;
// finale con l'elica (disegno del proprietario): S che salgono, freni di rallentamento in alto, elica in discesa di
// un giro e mezzo nell'angolo a sud-est, uscita dritta in stazione (x 40, verso nord)
function curvePts(fn, Ltot) {
  // fn(f) -> [x, y, z]; si campiona fine e si spinge un punto ogni 0,5 m (energia come negli altri tratti)
  const N = Math.max(10, Math.round(Ltot / 0.005));
  let prev = [s.x, s.y, s.z];
  let prevDir = null;
  for (let k = 1; k <= N; k++) {
    const p = fn(k / N);
    const d = Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
    if (d < 1e-9) continue;
    const dir = [(p[0] - prev[0]) / d, (p[1] - prev[1]) / d, (p[2] - prev[2]) / d];
    let kap = 0;
    if (prevDir) kap = Math.hypot(dir[0] - prevDir[0], dir[1] - prevDir[1], dir[2] - prevDir[2]) / d;
    prevDir = dir;
    s.v2 += -2 * G * (p[2] - prev[2]) - 2 * MU * (s.v2 * kap + G) * d - 2 * KD * s.v2 * d;
    s.v2 = Math.max(s.v2, 0.5);
    s.x = p[0]; s.y = p[1]; s.z = p[2];
    prev = p;
    acc += d;
    if (acc >= 0.5 - 1e-9) { acc = 0; push(); }
  }
  s.phi = 0;
}
const sm5 = f => f * f * f * (10 - 15 * f + 6 * f * f);
if (par.elica) {
  const R = par.elicaR, yc = par.elicaY, xc = 40 + R;
  const xIn = xc + R; // ingresso nell'elica: x = 40 + 2R, verso sud
  const turns = par.elicaTurns || 1.5; // mezzi giri dispari: si esce verso nord, verso la stazione
  // S basse, poi la seconda salita a catena fino in cima all'elica: si cerca la lunghezza delle S perché la cima
  // arrivi esattamente sopra l'ingresso dell'elica
  const save = JSON.stringify({ s, n: pts.length, acc });
  const run = Ls => {
    const sv = JSON.parse(save);
    Object.assign(s, sv.s);
    pts.length = sv.n;
    acc = sv.acc;
    const x0 = s.x, y0 = s.y, z0 = s.z;
    curvePts(f => [x0 + (xIn - x0) * sm5(f) + par.sAmp * Math.sin(2 * Math.PI * f) * Math.sin(Math.PI * f), y0 - Ls * f, z0], Ls * 1.1);
    s.psi = -Math.PI / 2; s.phi = 0;
    if (par.lift2) {
      chain = true;
      pitchTo(par.lift2Ang, 15);
      const rise = 12 * (1 - Math.cos((par.lift2Ang * Math.PI) / 180));
      straight(Math.max(0, (par.elicaZ - rise - s.z) / Math.sin((par.lift2Ang * Math.PI) / 180)));
      pitchTo(0, 12);
      straight(1.5);
      chain = false;
    }
    return s.y;
  };
  let lo = 1, hi = 60;
  for (let it = 0; it < 30; it++) {
    const Ls = (lo + hi) / 2;
    if (run(Ls) > yc) lo = Ls; else hi = Ls;
  }
  run((lo + hi) / 2);
  s.x = xIn; s.y = yc;
  // elica: mezzi giri verso destra (orario) attorno a (xc, yc), scendendo fino a 0,97 m
  {
    const A = turns * 2 * Math.PI, z0 = s.z;
    // discesa uniforme (stessa distanza tra un giro e l'altro), con raccordi brevi all'inizio e alla fine
    const e = 0.06;
    const ramp = f => (f < e ? (f * f) / (2 * e) : f > 1 - e ? 1 - e - (1 - f) ** 2 / (2 * e) : f - e / 2) / (1 - e);
    curvePts(f => {
      const a = A * f;
      return [xc + R * Math.cos(-a), yc + R * Math.sin(-a), z0 - (z0 - 0.97) * ramp(f)];
    }, A * R * 1.05);
  }
  s.x = 40; s.y = yc; s.z = 0.97; s.psi = Math.PI / 2;
  straight(-48 - s.y - 0.5);
  par._fine = { x: s.x, y: s.y, z: s.z, yHills, v: Math.sqrt(s.v2), sLen: (lo + hi) / 2 };
  fs.writeFileSync(process.argv[3] || 'out.json', JSON.stringify({ pts, par, turnEnd, s }));
  console.log('elica', par._fine, 'punti', pts.length);
  process.exit(0);
}// discesa dolce fino all'altezza della stazione (0,97 m)
{
  const dz = s.z - 0.97;
  const L = par.descent;
  const y0 = s.y;
  const z0 = s.z;
  const n = L / ds;
  for (let k = 0; k < n; k++) {
    const f = (k + 1) / n;
    const zt = z0 - dz * (f * f * f * (10 - 15 * f + 6 * f * f));
    s.phi = Math.atan2(zt - s.z, ds);
    step(0, 0);
  }
  s.phi = 0;
  s.z = 0.97;
}
straight(s.y - (par.turnY ?? -51));
// 7. curva finale verso la stazione (raggio 8,5 m) e ultimo pezzo dritto fino all'inizio
{
  const Rf = (s.x - 40) / 2;
  const n = (Math.PI * Rf) / ds;
  for (let k = 0; k < n; k++) step(0, -1 / Rf);
  s.psi = Math.PI / 2;
  s.x = 40;
}
straight(-48 - s.y - 0.5);
par._fine = { x: s.x, y: s.y, z: s.z, yHills };
fs.writeFileSync(process.argv[3] || 'out.json', JSON.stringify({ pts, par, turnEnd, s }));
console.log('giro della morte', par._loop, 'fine curva', turnEnd, 'fine', par._fine, 'punti', pts.length);
