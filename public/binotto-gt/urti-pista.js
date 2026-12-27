// Binotto GT, gli urti della fisica nuova (docs/binotto-gt.md, «Fisica da pista»), da soli e in corsa. L'auto è un rettangolo
// grande come il modello e ogni colpo si dà nel punto toccato: il peso, la distanza dal centro e l'attrito decidono quanto
// l'auto rallenta, si sposta e gira. Il resto (il dietro che parte, il recupero) lo fanno le gomme. Solo conti.
// Assi come nella guida: avanti = (sin h, cos h), sinistra = (cos h, -sin h), r positiva = verso sinistra.
import { localizza } from './pista.js?v=8cf02fb97a';
import { tocco } from './contatti.js?v=d198c13e41';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));
// quanto rimbalza e quanto gratta. Le lamiere si piegano: piano rimbalzano un po', forte quasi niente (circa un decimo)
const COSE = {
  gomme: { piano: 0.35, forte: 0.12, attrito: 0.42 }, // la pila di gomme cede e trattiene
  muro: { piano: 0.3, forte: 0.1, attrito: 0.3 },
  auto: { piano: 0.35, forte: 0.1, attrito: 0.35 }
};
const rimbalzo = (C, v) => (v < 0.4 ? 0 : C.forte + (C.piano - C.forte) * Math.exp(-v / 4));
export const GIRA_MAX = 7; // rad/s: oltre non si vede più niente

// velocità nel mondo del punto dell'auto a (ox, oz) dal centro
function velocitaIn(q, ox, oz) {
  const s = Math.sin(q.h),
    c = Math.cos(q.h);
  return [s * q.u + c * q.v + q.r * oz, c * q.u - s * q.v - q.r * ox];
}
// un colpo (Ns, assi del mondo) dato lì. Cambia velocità e rotazione, e la scocca sobbalza sulle molle: il peso si sposta
// di colpo e per un attimo le gomme dall'altra parte tengono meno
function spinge(q, px, pz, ox, oz) {
  const s = Math.sin(q.h),
    c = Math.cos(q.h),
    m = q.def.massa;
  scuoti(q, (s * px + c * pz) / m, (c * px - s * pz) / m, (px * oz - pz * ox) / q.def.inerzia);
}
// quanto cambia l'auto: velocità in avanti e di lato (m/s) e rotazione
function scuoti(q, du, dv, gira) {
  const prima = q.r;
  q.u += du;
  q.v += dv;
  q.r = limita(q.r + gira, -GIRA_MAX, GIRA_MAX);
  if (q.pitchV !== undefined) {
    q.pitchV = limita(q.pitchV - du * 0.05, -0.3, 0.3);
    q.rollV = limita(q.rollV + dv * 0.06, -0.35, 0.35);
  }
  // una spinta di fianco strappa le gomme dal loro appoggio: per un attimo quell'asse tiene meno. Dritti quasi non si
  // sente, in curva (dove la presa serve tutta) il dietro parte. Conta quanto si è mosso quell'asse, non l'auto intera
  const K = q.guida?.urti ?? 1,
    dr = q.r - prima;
  for (const w of q.ruote || []) {
    const mosso = Math.abs(dv + dr * w.dx);
    if (mosso > 0.08)
      w.scossa = Math.max(w.scossa || 0, Math.min(0.75, K * (w.dx < 0 ? 0.27 : 0.13) * mosso));
  }
  // le ruote seguono l'auto: se no dopo un muro spingerebbero ancora come a 200 all'ora
  for (const w of q.ruote || []) if (w.giro) w.giro += (0.85 * du) / q.def.raggio;
}
// in corsa: la spinta che un altro telefono dice di averci dato (x, z = velocità nel mondo, r = rotazione). Vale come se
// l'urto fosse successo qui: le gomme si scompongono uguale. da = l'altra auto. Torna la botta come urtaAuto
export function riceviUrto(q, { x, z, r }, da) {
  const s = Math.sin(q.h),
    c = Math.cos(q.h);
  scuoti(q, s * x + c * z, c * x - s * z, r);
  const [avanti, lato] = dove(q, (q.x + da.x) / 2, (q.z + da.z) / 2);
  // tra due auto uguali ognuna prende poco più di metà della botta
  return {
    tipo: 'auto',
    forza: 1.75 * Math.hypot(x, z),
    striscia: 0,
    avanti: limita(avanti, -1, 1),
    lato: limita(lato, -1, 1)
  };
}
// quanto pesa l'auto per chi la spinge lì in quella direzione: di punta tutta, vicino a un angolo gira e pesa meno
const leggera = (q, nx, nz, ox, oz) => 1 / q.def.massa + (nx * oz - nz * ox) ** 2 / q.def.inerzia;

// il colpo tra q e qualcosa (b = altra auto, o null = fermo) nel punto (x, z); n = da dove viene la spinta su q.
// Torna { forza: m/s di botta, striscia: m/s di fiancata che gratta }
function colpo(q, b, x, z, nx, nz, C) {
  const ox = x - q.x,
    oz = z - q.z,
    bx = b ? x - b.x : 0,
    bz = b ? z - b.z : 0;
  const mia = velocitaIn(q, ox, oz),
    sua = b ? velocitaIn(b, bx, bz) : [0, 0];
  const vx = mia[0] - sua[0],
    vz = mia[1] - sua[1],
    vn = vx * nx + vz * nz;
  if (vn >= 0) return null;
  const tx = nz,
    tz = -nx,
    vt = vx * tx + vz * tz;
  const peso = (ax, az) => leggera(q, ax, az, ox, oz) + (b ? leggera(b, ax, az, bx, bz) : 0);
  const j = (-(1 + rimbalzo(C, -vn)) * vn) / peso(nx, nz),
    k = limita(-vt / peso(tx, tz), -C.attrito * j, C.attrito * j);
  const px = nx * j + tx * k,
    pz = nz * j + tz * k;
  spinge(q, px, pz, ox, oz);
  if (b) spinge(b, -px, -pz, bx, bz);
  return { forza: -vn, striscia: Math.abs(vt) };
}
// da che parte dell'auto è il punto: [avanti, sinistra], -1..1
function dove(q, x, z) {
  const s = Math.sin(q.h),
    c = Math.cos(q.h),
    dx = x - q.x,
    dz = z - q.z,
    { davanti, dietro, largo } = q.def.sagoma;
  const a = s * dx + c * dz;
  return [a / (a > 0 ? davanti : dietro), ((c * dx - s * dz) / largo) * 2];
}
// la botta come la leggono suoni, telecamera e pad
function segna(q, tipo, r, x, z) {
  const [avanti, lato] = dove(q, x, z);
  return { tipo, ...r, avanti, lato };
}

// i punti della carrozzeria che possono toccare: angoli, metà dei fianchi, muso e coda
function sagoma(q) {
  const { davanti, dietro, largo } = q.def.sagoma,
    l = largo / 2,
    s = Math.sin(q.h),
    c = Math.cos(q.h);
  return [
    [davanti, l * 0.86], // il muso è un po' stondato
    [davanti, -l * 0.86],
    [-dietro, l * 0.92],
    [-dietro, -l * 0.92],
    [davanti * 0.62, l],
    [davanti * 0.62, -l],
    [-dietro * 0.6, l],
    [-dietro * 0.6, -l],
    [davanti, 0],
    [-dietro, 0]
  ].map(([a, b]) => [q.x + s * a + c * b, q.z + c * a - s * b]);
}

// contro le barriere. Torna la botta { tipo, forza, striscia, avanti, lato } o null
export function urtaMuri(pista, q) {
  const l = localizza(pista, q.x, q.z, q.indice);
  q.indice = l.i;
  const P = pista.punti,
    n = P.length;
  // lontano dai muri si finisce qui
  if (!l.p.muretto && Math.abs(l.lat) < l.p.mezza + Math.min(l.p.erbaSx, l.p.erbaDx) - 5) return null;
  const tocca = [];
  for (const [x, z] of sagoma(q)) {
    const t = localizza(pista, x, z, l.i),
      p = t.p;
    // il muretto dei box si tocca dalle due parti: si torna da quella dov'è il centro dell'auto
    const m = p.muretto;
    if (m) {
      const d = t.lat * m.lato - p.mezza,
        dallaPista = l.lat * m.lato - l.p.mezza < (m.da + m.a) / 2,
        fino = 1 - m.largo, // in testa e in coda comincia piano, così non si viene spostati di colpo
        oltre = dallaPista ? d - m.da - fino : m.a - fino - d,
        verso = dallaPista ? -m.lato : m.lato;
      if (oltre > 0) tocca.push({ x, z, nx: p.sx * verso, nz: p.sz * verso, dentro: oltre, muretto: true });
    }
    const lato = t.lat > 0 ? 1 : -1,
      nome = lato > 0 ? 'erbaSx' : 'erbaDx';
    // la barriera è una linea spezzata: tra un punto e l'altro si va dritti, e la sua direzione conta per il rimbalzo
    const av = limita(((x - p.x) * p.tx + (z - p.z) * p.tz) / pista.passo, -1, 1),
      q2 = P[(t.i + (av < 0 ? -1 : 1) + n) % n],
      largo = p[nome] + (q2[nome] - p[nome]) * Math.abs(av),
      strada = p.mezza + (q2.mezza - p.mezza) * Math.abs(av),
      dentro = Math.abs(t.lat) - strada - largo;
    if (dentro <= 0) continue;
    const dopo = P[(t.i + 1) % n],
      prima = P[(t.i - 1 + n) % n],
      pende = (dopo[nome] + dopo.mezza - prima[nome] - prima.mezza) / (2 * pista.passo);
    let nx = -lato * p.sx + pende * p.tx,
      nz = -lato * p.sz + pende * p.tz;
    const k = Math.hypot(nx, nz);
    tocca.push({ x, z, nx: nx / k, nz: nz / k, dentro: dentro / k });
  }
  if (!tocca.length) return null;
  tocca.sort((a, b) => b.dentro - a.dentro);
  const [T] = tocca,
    tipo = T.muretto || pista.id === 'monaco' || l.p.galleria ? 'muro' : 'gomme';
  // il punto del colpo sta in mezzo a quelli che toccano, più vicino a chi è più dentro: di muso pieno è il centro del
  // muso (l'auto si ferma dritta), di spigolo è lo spigolo (l'auto gira)
  const somma = tocca.reduce((t, p) => t + p.dentro, 0),
    media = k => tocca.reduce((t, p) => t + p[k] * p.dentro, 0) / somma,
    x = media('x'),
    z = media('z');
  const r = colpo(q, null, x, z, T.nx, T.nz, COSE[tipo]);
  q.x += T.nx * T.dentro;
  q.z += T.nz * T.dentro;
  return r && segna(q, tipo, r, x, z);
}

// due auto. Torna la botta vista dalla prima, o null
export function urtaAuto(a, b) {
  const t = tocco(a, b);
  if (!t) return null;
  // si staccano secondo il peso
  const parte = b.def.massa / (a.def.massa + b.def.massa);
  a.x -= t.nx * t.dentro * parte;
  a.z -= t.nz * t.dentro * parte;
  b.x += t.nx * t.dentro * (1 - parte);
  b.z += t.nz * t.dentro * (1 - parte);
  const r = colpo(a, b, t.x, t.z, -t.nx, -t.nz, COSE.auto);
  return r && segna(a, 'auto', r, t.x, t.z);
}
