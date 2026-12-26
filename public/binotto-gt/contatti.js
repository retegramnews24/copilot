// Binotto GT, gli urti tra le auto nelle corse con gli amici (docs/binotto-gt.md, «Urti tra le auto»). Solo conti, niente
// three.js: si prova in node. Stesso metodo di Sbinno Kart: ogni telefono guida la sua auto e mette le altre dove sono
// ADESSO (dall'ultima posizione, velocità e giro ricevuti); chi vede l'urto lo racconta all'altro. In più qui le auto sono
// rettangoli lunghi e larghi come i modelli, col loro peso.
// Assi come in guida.js: avanti = (sin h, cos h), sinistra = (cos h, -sin h), r positiva = verso sinistra.
export const AVANTI = 0.5; // secondi: più in là di così non si indovina
const RIMBALZO = 0.2,
  STRISCIA = 0.15, // quanto due fiancate si frenano strusciando
  GIRA = 0.45, // parte della rotazione vera: chi viene toccato si scompone ma non va in testacoda
  GIRA_MAX = 1.1; // rad/s al massimo per un urto
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// un'auto lontana: posizione prevista all'istante t (secondi) dall'ultimo pacchetto q
export function prevedi(q, t) {
  const passi = 4,
    d = limita(t - q.t, -0.1, AVANTI) / passi;
  let { x, z, h, vx, vz, r } = q;
  for (let i = 0; i < passi; i++) {
    const c = Math.cos(r * d),
      s = Math.sin(r * d);
    // girando gira anche la strada che fa
    [vx, vz] = [vx * c + vz * s, vz * c - vx * s];
    h += r * d;
    x += vx * d;
    z += vz * d;
    r *= 1 - Math.min(0.9, Math.abs(d) * 1.5);
  }
  return { x, z, h, vx, vz };
}

// velocità nel mondo di un'auto della guida, e ritorno
export function nelMondo(a) {
  const s = Math.sin(a.h),
    c = Math.cos(a.h);
  a.vx = s * a.u + c * a.v;
  a.vz = c * a.u - s * a.v;
  return a;
}
export function nellAuto(a) {
  const s = Math.sin(a.h),
    c = Math.cos(a.h);
  a.u = s * a.vx + c * a.vz;
  a.v = c * a.vx - s * a.vz;
  return a;
}

function rettangolo(a) {
  const f = [Math.sin(a.h), Math.cos(a.h)],
    l = [f[1], -f[0]],
    { davanti, dietro, largo } = a.def.sagoma,
    lungo = (davanti + dietro) / 2,
    sposta = (davanti - dietro) / 2;
  return { x: a.x + f[0] * sposta, z: a.z + f[1] * sposta, assi: [f, l], mezze: [lungo, largo / 2] };
}
const punta = (R, [nx, nz]) =>
  R.mezze[0] * Math.abs(R.assi[0][0] * nx + R.assi[0][1] * nz) +
  R.mezze[1] * Math.abs(R.assi[1][0] * nx + R.assi[1][1] * nz);
// angoli di A che stanno dentro B (con un filo di margine)
function angoliDentro(A, B, trovati) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = A.x + A.assi[0][0] * A.mezze[0] * i + A.assi[1][0] * A.mezze[1] * j,
        z = A.z + A.assi[0][1] * A.mezze[0] * i + A.assi[1][1] * A.mezze[1] * j;
      const dx = x - B.x,
        dz = z - B.z;
      if (B.assi.every(([ax, az], k) => Math.abs(dx * ax + dz * az) <= B.mezze[k] + 0.02))
        trovati.push([x, z]);
    }
}

// due auto si toccano? { nx, nz: da A verso B, dentro: metri, x, z: dove } o null
export function tocco(a, b) {
  if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 36) return null;
  // al ponte di Suzuka una passa sopra e l'altra sotto
  if (Math.abs((a.y || 0) - (b.y || 0)) > 3) return null;
  const A = rettangolo(a),
    B = rettangolo(b),
    dx = B.x - A.x,
    dz = B.z - A.z;
  let meglio = null;
  for (const n of [...A.assi, ...B.assi]) {
    const d = dx * n[0] + dz * n[1],
      dentro = punta(A, n) + punta(B, n) - Math.abs(d);
    if (dentro <= 0) return null;
    if (!meglio || dentro < meglio.dentro) {
      const verso = d < 0 ? -1 : 1;
      meglio = { nx: n[0] * verso, nz: n[1] * verso, dentro };
    }
  }
  const angoli = [];
  angoliDentro(A, B, angoli);
  angoliDentro(B, A, angoli);
  if (!angoli.length) angoli.push([(A.x + B.x) / 2, (A.z + B.z) / 2]);
  meglio.x = angoli.reduce((s, p) => s + p[0], 0) / angoli.length;
  meglio.z = angoli.reduce((s, p) => s + p[1], 0) / angoli.length;
  return meglio;
}

// urto tra due auto { x, z, h, vx, vz, r, def }: si staccano e si spingono secondo il peso. Torna la forza (m/s), 0 se
// non si toccano
export function contatto(a, b) {
  const t = tocco(a, b);
  if (!t) return 0;
  const { nx, nz } = t,
    ma = a.def.massa,
    mb = b.def.massa,
    parteA = mb / (ma + mb);
  a.x -= nx * t.dentro * parteA;
  a.z -= nz * t.dentro * parteA;
  b.x += nx * t.dentro * (1 - parteA);
  b.z += nz * t.dentro * (1 - parteA);
  const ax = t.x - a.x,
    az = t.z - a.z,
    bx = t.x - b.x,
    bz = t.z - b.z;
  // velocità nel punto che si tocca
  const vx = b.vx + b.r * bz - a.vx - a.r * az,
    vz = b.vz - b.r * bx - a.vz + a.r * ax,
    vn = vx * nx + vz * nz;
  if (vn >= 0) return 0;
  const ga = nx * az - nz * ax,
    gb = nx * bz - nz * bx;
  const j =
    (-(1 + RIMBALZO) * vn) / (1 / ma + 1 / mb + (ga * ga) / a.def.inerzia + (gb * gb) / b.def.inerzia);
  // lungo la fiancata si struscia
  const tx = nz,
    tz = -nx,
    k = limita((-(vx * tx + vz * tz) * ma * mb) / (ma + mb), -STRISCIA * j, STRISCIA * j);
  const px = nx * j + tx * k,
    pz = nz * j + tz * k;
  const spinge = (q, verso, ox, oz) => {
    q.vx += (verso * px) / q.def.massa;
    q.vz += (verso * pz) / q.def.massa;
    q.r += limita((verso * GIRA * (px * oz - pz * ox)) / q.def.inerzia, -GIRA_MAX, GIRA_MAX);
  };
  spinge(a, -1, ax, az);
  spinge(b, 1, bx, bz);
  return -vn;
}
