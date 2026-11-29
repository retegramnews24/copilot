// Verifica un tracciato progettato: inclinazione dalle forze, corsa con la fisica del gioco, forze sul corpo.
// node valuta.mjs <repo> <progetto.json> [uscita percorso.json] [uscita blender.json]
import fs from 'fs';
import { pathToFileURL } from 'url';
const [repo, inp, outThree, outBl] = process.argv.slice(2);
const F = await import(pathToFileURL(repo + '/public/lunapark/montagne-fisica.js').href);
const G = 9.81;
const { pts } = JSON.parse(fs.readFileSync(inp));
// ricampiona ogni 0,5 m (giro chiuso)
const raw = pts.map(p => [p[0], p[2], -p[1]]); // in three: x, y (su), z
const hintsRaw = pts.map(p => (p.length > 3 ? [p[3], p[5], -p[4]] : null));
const L = [0];
for (let i = 1; i <= raw.length; i++) L.push(L[i - 1] + dist(raw[i - 1], raw[i % raw.length]));
const total = L[raw.length];
const n = Math.round(total / 0.5);
const P = [];
const H = [];
for (let k = 0; k < n; k++) {
  const s = (k * total) / n;
  let i = 0;
  while (L[i + 1] < s) i++;
  const f = (s - L[i]) / (L[i + 1] - L[i] || 1);
  const a = raw[i];
  const b = raw[(i + 1) % raw.length];
  P.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
  H.push(hintsRaw[i] && hintsRaw[(i + 1) % raw.length] ? hintsRaw[i] : null);
}
// «su» di base: trasportato lungo il binario senza girare (segue salite, discese e giri della morte), tranne nel
// cavatappi, dove guarda l'asse dell'elica
const tan = i => norm(sub(P[(i + 1) % n], P[(i - 1 + n) % n]));
let U = new Array(n);
U[0] = [0, 1, 0];
for (let i = 1; i < n; i++) {
  const t0 = tan(i - 1);
  const t1 = tan(i);
  let u = rotateBetween(U[i - 1], t0, t1);
  // dove il treno è dritto (su trasportato vicino alla verticale) ci si riallinea alla verticale: niente rotazioni
  // accumulate; nei giri e nel cavatappi resta il su continuo
  const geo = sub([0, 1, 0], scale(t1, t1[1]));
  if (Math.hypot(...geo) > 0.3 && dot(u, norm(geo)) > 0.5) u = norm(geo);
  if (H[i]) u = H[i];
  u = norm(sub(u, scale(t1, dot(u, t1))));
  U[i] = u;
}
const base = U.slice();
if (process.env.DEBUGU) for (let i = +process.env.DEBUGU; i < n; i += 6) console.log('base', i, P[i].map(v => v.toFixed(2)).join(' '), base[i].map(v => v.toFixed(2)).join(' '), H[i] ? 'H' : '');
function rotateBetween(v, a, b) {
  const ax = cross(a, b);
  const sn = Math.hypot(...ax);
  const cs = dot(a, b);
  if (sn < 1e-9) return v;
  const k = scale(ax, 1 / sn);
  // Rodrigues
  return add(add(scale(v, cs), scale(cross(k, v), sn)), scale(k, dot(k, v) * (1 - cs)));
}
let track = F.makeTrack(P.map((p, i) => [...p, ...U[i]]));
const s0 = track.nearest([40, 0.97, 30]);
let zones = F.makeZones(track, s0);
let sim = F.simulate(track, zones, s0, [4, 4]);
// velocità e accelerazione per punto (primo vagone)
function stateAt(sim) {
  const { D, V, A } = sim.samples;
  const st = new Array(n).fill(null);
  for (let i = 0; i < D.length; i++) {
    const idx = Math.round((((s0 + D[i]) % total) / total) * n) % n;
    st[idx] = { v: V[i], a: A[i] };
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) if (!st[i]) st[i] = st[(i - 1 + n) % n] || st[(i + 1) % n];
  return st;
}
let st = stateAt(sim);
// inclinazione «heartline»: il su va dove spinge la forza (così di lato non si sente niente); dove la forza è debole
// (gobbe in cui si galleggia) resta il su geometrico; poi si leviga
for (let pass = 0; pass < 2; pass++) {
  const raw2 = P.map((_, i) => {
    const s = L2(i);
    const K = track.curv(s);
    const T = track.tan(s);
    const { v, a } = st[i] || { v: 0, a: 0 };
    const f = [v * v * K[0] + a * T[0], v * v * K[1] + a * T[1] + G, v * v * K[2] + a * T[2]];
    // inclinazione nelle curve: si gira il su di base attorno al binario verso la forza, solo se la forza spinge
    // nel sedile (niente capovolgimenti sulle gobbe) e al massimo di 80°
    const b0 = base[i];
    const X = cross(T, b0);
    const fu = dot(f, b0);
    const fx = dot(f, X);
    // dove la forza verso il sedile è debole (gobba in curva) si inclina come se fosse 0,3 g: niente capovolgimenti
    // con una spinta laterale forte la curva può essere sovrainclinata (oltre 90°, fino a 120°)
    const wl = Math.min(1, Math.max(0, (Math.abs(fx) - G) / G));
    const fuEff = fu * wl + Math.max(fu, 0.3 * G) * (1 - wl);
    const ang = Math.max(-2.1, Math.min(2.1, Math.atan2(fx, fuEff)));
    if (process.env.DEBUGB && i >= +process.env.DEBUGB && i < +process.env.DEBUGB + 16 && i % 2 === 0) console.log('b', pass, i, (fu / G).toFixed(2), (fx / G).toFixed(2), ang.toFixed(2), v.toFixed(1), b0.map(q => q.toFixed(2)).join(' '));
    return norm(add(scale(b0, Math.cos(ang)), scale(X, Math.sin(ang))));
  });
  // leviga su ±2 m e rimetti perpendicolare al binario
  U = raw2.map((_, i) => {
    let acc = [0, 0, 0];
    for (let k = -4; k <= 4; k++) acc = add(acc, raw2[(i + k + n) % n]);
    const t = tan(i);
    return norm(sub(acc, scale(t, dot(acc, t))));
  });
  track = F.makeTrack(P.map((p, i) => [...p, ...U[i]]));
  zones = F.makeZones(track, s0);
  sim = F.simulate(track, zones, s0, [4, 4]);
  st = stateAt(sim);
}
function L2(i) {
  return (i * total) / n;
}
// forze lungo il giro
const rows = [];
let peak = { gv: 0, gmin: 9, gl: 0 };
for (let i = 0; i < n; i++) {
  const s = L2(i);
  const K = track.curv(s);
  const T = track.tan(s);
  const Up = track.up(s);
  const { v, a } = st[i];
  const f = [v * v * K[0] + a * T[0], v * v * K[1] + a * T[1] + G, v * v * K[2] + a * T[2]];
  const X = cross(Up, T);
  const gv = dot(f, Up) / G;
  const gl = dot(f, X) / G;
  rows.push({ i, s: s.toFixed(0), y: P[i][1].toFixed(1), v: v.toFixed(1), gv: gv.toFixed(2), gl: gl.toFixed(2) });
  peak.gv = Math.max(peak.gv, gv);
  peak.gmin = Math.min(peak.gmin, gv);
  peak.gl = Math.max(peak.gl, Math.abs(gl));
}
console.log('lunghezza', total.toFixed(1), 'durata', sim.duration.toFixed(1), 'vmax', sim.peak.vMax.toFixed(1), 'picchi', JSON.stringify(peak), 'zone', JSON.stringify({ c: [zones.chainA, zones.chainB], f: [zones.brakeA, zones.brakeB] }));
if (process.env.RIGHE) for (const r of rows.filter((_, k) => k % +process.env.RIGHE === 0)) console.log(Object.values(r).join(' '));
const bad = rows.filter(r => +r.gv > 4 || +r.gv < -0.6 || Math.abs(+r.gl) > 1.2);
console.log('fuori misura', bad.length, bad.slice(0, 12).map(r => `s${r.s} y${r.y} v${r.v} gv${r.gv} gl${r.gl}`).join(' | '));
if (outThree) fs.writeFileSync(outThree, JSON.stringify({ punti: P.map((p, i) => [...p.map(r3), ...U[i].map(r3)]) }));
if (outBl) fs.writeFileSync(outBl, JSON.stringify(P.map((p, i) => [p[0], -p[2], p[1], U[i][0], -U[i][2], U[i][1]])));
function r3(v) {
  return Math.round(v * 1000) / 1000;
}
function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function scale(a, k) {
  return [a[0] * k, a[1] * k, a[2] * k];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function norm(a) {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
