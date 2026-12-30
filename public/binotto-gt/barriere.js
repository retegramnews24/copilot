// Binotto GT: di che cosa sono fatte le barriere (docs/binotto-gt.md, «Barriere»). Solo conti, niente three.js: per ogni
// lato della pista la linea della barriera, spezzata in tratti di guardrail o di muretto di cemento, con o senza rete di
// protezione. La posizione è quella di pista.js (erbaSx, erbaDx): urti e guida non cambiano. Il disegno è in
// barriere-3d.js. I muri colorati copiati dalla foto (fuori-pista.js: blocchi, muro verde) li disegna fuori-3d.js: qui
// sono tratti di tipo `foto`.
import { MISURE } from './barriere-misure.js?v=d457b0b076';
import { alzata } from './pista.js?v=1d5206eb67';

// Regola di ogni pista dove la mappa non dice il materiale (barriere-misure.js). dritti e curve: g guardrail, m muretto.
// I rettilinei dei box hanno sempre il muretto, davanti alle tribune c'è sempre la rete.
export const REGOLE = {
  autodromo: { dritti: 'g', curve: 'g' },
  spa: { dritti: 'g', curve: 'g' },
  monza: { dritti: 'g', curve: 'g' },
  imola: { dritti: 'g', curve: 'g' },
  suzuka: { dritti: 'g', curve: 'g' },
  canada: { dritti: 'm', curve: 'g' }, // sull'isola: quasi tutto cemento a ridosso della pista
  melbourne: { dritti: 'm', curve: 'm' }, // parco cittadino: blocchi di cemento montati per la gara
  barcellona: { dritti: 'g', curve: 'g' },
  silverstone: { dritti: 'm', curve: 'g' },
  hockenheim: { dritti: 'g', curve: 'g' },
  nurburgring: { dritti: 'g', curve: 'g' },
  'nurburgring-intero': { dritti: 'g', curve: 'g' },
  nordschleife: { dritti: 'g', curve: 'g' },
  lemans: { dritti: 'g', curve: 'g' },
  lusail: { dritti: 'g', curve: 'g' },
  austin: { dritti: 'm', curve: 'm' }, // muri di cemento con la rete tutto attorno, come nella foto aerea
  fuji: { dritti: 'g', curve: 'g' },
  bahrain: { dritti: 'g', curve: 'g' },
  paulricard: { dritti: 'm', curve: 'g' },
  brandshatch: { dritti: 'g', curve: 'g' }, // guardrail dappertutto, gomme alle curve, come nelle foto del briefing
  magnycours: { dritti: 'g', curve: 'g' }, // guardrail dappertutto, col muretto di cemento ai box, come nelle foto del briefing
  misano: { dritti: 'g', curve: 'g' }, // guardrail dappertutto, col muretto di cemento ai box
  interlagos: { dritti: 'm', curve: 'g' },
  redbullring: { dritti: 'g', curve: 'g' },
  monaco: { dritti: 'g', curve: 'g', sempre: true } // strade di città: guardrail a tre lame, anche al traguardo
};
const CORTO = 40; // metri: un tratto più corto prende il tipo di quello prima

const largo = (p, lato) => p.mezza + (lato > 0 ? p.erbaSx : p.erbaDx);

// di che cosa è fatta la barriera in ogni punto: { tipo: ['g' | 'm' | 'foto'], rete: [bool] }. tribune: come in luoghi.js, [x, z,
// lunga, fonda, gradi, ...]
function tipi(pista, lato, tribune) {
  const P = pista.punti,
    n = P.length,
    passo = pista.passo,
    id = pista.id || 'autodromo',
    R = REGOLE[id] || REGOLE.autodromo,
    M = MISURE[id]?.[lato > 0 ? 'sx' : 'dx'] || [],
    F = pista.fuori?.[lato > 0 ? 'sx' : 'dx'];
  // davanti a una tribuna, e 10 m prima e dopo
  const pubblico = (x, z) =>
    tribune.some(([cx, cz, lunga, fonda, gradi]) => {
      const a = (gradi * Math.PI) / 180,
        dx = x - cx,
        dz = z - cz,
        avanti = dx * Math.sin(a) + dz * Math.cos(a) - fonda / 2;
      return avanti > -4 && avanti < 22 && Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < lunga / 2 + 10;
    });
  const curva = new Array(n).fill(false),
    attorno = Math.round(24 / passo);
  for (let i = 0; i < n; i++)
    if (Math.abs(P[i].curva) > 1 / 200)
      for (let k = -attorno; k <= attorno; k++) curva[(i + k + n) % n] = true;
  const ponte = (pista.ponti || []).map(q => q.sopra);
  const rete = [],
    fissi = [], // decisi da una misura o dal posto, non dalla regola
    tipo = P.map((p, i) => {
      const l = lato * largo(p, lato),
        misurato = M.find(([, da, a]) => p.s >= da && p.s < a)?.[0];
      rete.push(
        !p.galleria &&
          (pubblico(p.x + p.sx * l, p.z + p.sz * l) || (!tribune.length && !!p.rettilineo && lato > 0))
      );
      let t = misurato;
      if (F && p.s >= F.da && p.s <= F.a)
        t = [...F.gomme, ...F.verde].some(([da, a]) => p.s >= da && p.s < a) ? 'foto' : t || 'g';
      if (!t && ponte.some(k => Math.min(Math.abs(i - k), n - Math.abs(i - k)) * passo < 24)) t = 'm';
      if (!t && p.rettilineo && !R.sempre) t = 'm';
      fissi.push(!!t);
      return t || (curva[i] ? R.curve : R.dritti);
    });
  sfoltisci(tipo, Math.round(CORTO / passo), fissi);
  sfoltisci(rete, Math.round(CORTO / passo));
  return { tipo, rete };
}
// i tratti troppo corti prendono il valore di quello prima (il giro è chiuso)
function sfoltisci(v, minimo, fissi = []) {
  const n = v.length,
    via = v.findIndex((t, i) => t !== v[(i - 1 + n) % n]);
  if (via < 0) return;
  for (let k = 0; k < n;) {
    const i = (via + k) % n;
    let l = 1,
      fermo = fissi[i];
    for (; k + l < n && v[(i + l) % n] === v[i]; l++) fermo ||= fissi[(i + l) % n];
    if (l < minimo && !fermo) for (let j = 0; j < l; j++) v[(i + j) % n] = v[(i - 1 + n) % n];
    k += l;
  }
}

// Le punte: in mezzo ai tornanti la barriera torna indietro su sé stessa. Lì attorno (8 m) la linea si ammorbidisce, come
// un guardrail piegato, e si scosta dal limite degli urti di un metro circa
function arrotonda(linea) {
  // via i punti quasi uno sull'altro
  const L = linea.filter((q, j) => !j || Math.hypot(q.x - linea[j - 1].x, q.z - linea[j - 1].z) > 0.4),
    n = L.length,
    a = j => L[(j + n) % n],
    muovi = new Set();
  for (let j = 0; j < n; j++) {
    const [p, q, r] = [a(j - 1), L[j], a(j + 1)],
      ax = q.x - p.x,
      az = q.z - p.z,
      bx = r.x - q.x,
      bz = r.z - q.z;
    if (ax * bx + az * bz > 0.75 * Math.hypot(ax, az) * Math.hypot(bx, bz)) continue;
    for (const verso of [1, -1])
      for (let k = 0, m = 0; m < 8 && k < 12; k++) {
        muovi.add((j + verso * k + n) % n);
        m += Math.hypot(
          a(j + verso * (k + 1)).x - a(j + verso * k).x,
          a(j + verso * (k + 1)).z - a(j + verso * k).z
        );
      }
  }
  for (let giro = 0; giro < 8; giro++) {
    const nuovi = [...muovi].map(j => {
      const [p, q, r] = [a(j - 1), L[j], a(j + 1)],
        m = c => q[c] / 2 + (p[c] + r[c]) / 4;
      return [q, { x: m('x'), y: m('y'), z: m('z') }];
    });
    for (const [q, dove] of nuovi) Object.assign(q, dove);
  }
  return L;
}

// Le barriere di un lato (1 sinistra, -1 destra): [{ tipo, rete, linea: [{ x, y, z, s, fx, fz }] }]. fx, fz: verso fuori,
// lontano dalla pista; s: metri lungo la barriera. I tratti si toccano: l'ultimo punto di uno è il primo del dopo.
export function tratti(pista, lato, tribune = []) {
  const P = pista.punti,
    n = P.length,
    { tipo, rete } = tipi(pista, lato, tribune),
    dentro = Math.round(160 / pista.passo);
  // dentro le curve strette la linea tornerebbe indietro facendo un nodo: via i punti più vicini di così a un altro
  // punto della pista (lì gli urti contano già da quello)
  let linea = [];
  for (let i = 0; i < n; i++) {
    const p = P[i],
      l = largo(p, lato),
      x = p.x + p.sx * lato * l,
      z = p.z + p.sz * lato * l;
    let buono = true;
    for (let k = -dentro; k <= dentro && buono; k++) {
      const q = P[(i + k + n) % n],
        d = Math.max(0, Math.min(l, largo(q, lato)) - 0.15);
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < d * d) buono = false;
    }
    if (buono) linea.push({ x, y: p.y + alzata(p, lato * l), z, tipo: tipo[i], rete: rete[i], i });
  }
  linea = arrotonda(linea);
  // un po' meno punti dove va dritta (entro 2 cm)
  const N = linea.length,
    dritto = (a, b, da, a_) => {
      for (let j = da; j < a_; j++) {
        const q = linea[j],
          t =
            ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) /
            ((b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1);
        if (
          Math.hypot(q.x - a.x - (b.x - a.x) * t, q.y - a.y - (b.y - a.y) * t, q.z - a.z - (b.z - a.z) * t) >
          0.02
        )
          return false;
      }
      return true;
    };
  const pochi = [];
  for (let j = 0; j < N;) {
    pochi.push(linea[j]);
    let k = j + 1;
    while (
      k + 1 < N &&
      k - j < 8 &&
      linea[k].tipo === linea[j].tipo &&
      linea[k].rete === linea[j].rete &&
      dritto(linea[j], linea[k + 1], j + 1, k + 1)
    )
      k++;
    j = k;
  }
  linea = pochi;
  // direzione verso fuori e metri lungo la barriera
  const m = linea.length;
  let s = 0;
  linea.forEach((q, j) => {
    const a = linea[(j - 1 + m) % m],
      b = linea[(j + 1) % m],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    q.fx = (lato * (b.z - a.z)) / l;
    q.fz = (-lato * (b.x - a.x)) / l;
    q.s = s;
    s += Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z);
  });
  const esce = [];
  for (let j = 0; j < m; j++) {
    const q = linea[j],
      u = esce.at(-1),
      dopo = j + 1 < m ? linea[j + 1] : { ...linea[0], s };
    if (!u || u.tipo !== q.tipo || u.rete !== q.rete) esce.push({ tipo: q.tipo, rete: q.rete, linea: [q] });
    esce.at(-1).linea.push(dopo);
  }
  return esce;
}
