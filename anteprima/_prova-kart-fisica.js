// Sbinno Kart: la guida (docs/kart.md, «Guida»). Solo conti, niente three.js: si prova in node. È scritta apposta per i
// kart, NON è la fisica di Binotto GT. Come nei kart di Karting Superstars: agile ma con peso, tanta presa, perdona
// (non si va in testacoda), chi sterza troppo perde velocità, i cordoli fanno saltellare, la pista si gomma, in
// rettilineo ci si abbassa e si prende la scia, i kart si toccano.
// Assi: x a destra, z in giù sulla mappa; avanti = (sin h, cos h), sinistra = (cos h, -sin h); r positiva = a sinistra.
export const PASSO = 1 / 120;

// i numeri della guida; quelli in CURSORI si regolano nella pagina di prova
export const GUIDA = {
  presa: 20, // accelerazione di lato massima sull'asfalto (m/s²)
  agilita: 1, // prontezza dello sterzo e del kart
  scivolata: 1, // quanto il dietro si allarga quando si esagera
  uscita: 1, // aiuto in uscita di curva: quanto il dietro aspetta prima di partire dall'altra parte (0 = niente aiuto)
  punta: 31, // velocità massima da dritti (m/s)
  ripresa: 7.5, // spinta massima (m/s²)
  freno: 12.5, // frenata massima (m/s²)
  cordoli: 1 // quanto fanno saltellare
};
export const CURSORI = [
  ['presa', 'Presa', 14, 26, 0.5],
  ['agilita', 'Agilità', 0.6, 1.6, 0.05],
  ['scivolata', 'Scivolata', 0, 2.5, 0.1],
  ['uscita', 'Aiuto in uscita', 0, 2, 0.1],
  ['punta', 'Velocità massima', 22, 40, 0.5],
  ['ripresa', 'Ripresa', 5, 11, 0.25],
  ['freno', 'Freno', 8, 18, 0.5],
  ['cordoli', 'Salto sui cordoli', 0, 2, 0.1]
];
const CORSIE = 9; // strisce di gomma attraverso la pista
export const MEZZO = 0.68; // mezza larghezza del kart

const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// dati: il file _prova-kart-<pista>.json (blender/kart_esporta.py)
export function creaPista(dati) {
  const punti = dati.punti.map(([x, z, tx, tz, curva, linea, sx, dx, segni], i) => ({
    i,
    x,
    z,
    tx,
    tz,
    sx: tz,
    sz: -tx,
    curva,
    linea,
    barSx: sx,
    barDx: dx,
    segni,
    s: i * dati.passo
  }));
  const pista = { ...dati, punti, n: punti.length, mezza: dati.larghezza / 2, gomma: null };
  pulisciGomma(pista);
  return pista;
}
// si parte con la linea ideale già un po' gommata; ogni kart che passa ne aggiunge
export function pulisciGomma(p) {
  p.gomma = new Float32Array(p.n * CORSIE);
  for (const q of p.punti)
    for (let c = 0; c < CORSIE; c++) {
      const lat = p.mezza - ((c + 0.5) * p.larghezza) / CORSIE;
      p.gomma[q.i * CORSIE + c] = 0.35 * Math.exp(-(((lat - q.linea) / 1.1) ** 2));
    }
}
const corsia = (p, lat) => limita(Math.floor(((p.mezza - lat) / p.larghezza) * CORSIE), 0, CORSIE - 1);

export function localizza(p, x, z, vicino = -1) {
  let best = 0,
    d0 = Infinity;
  const prova = i => {
    const q = p.punti[i],
      d = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (d < d0) ((d0 = d), (best = i));
  };
  if (vicino < 0) for (let i = 0; i < p.n; i++) prova(i);
  else for (let k = -8; k <= 8; k++) prova((vicino + k + p.n) % p.n);
  const q = p.punti[best],
    ex = x - q.x,
    ez = z - q.z;
  return { q, i: best, lat: ex * q.sx + ez * q.sz, s: q.s + ex * q.tx + ez * q.tz };
}

// il fondo: tipo, presa, quanto frena (m/s² a velocità piena) e altezza (i dentini dei cordoli)
export function fondo(p, l) {
  const a = Math.abs(l.lat),
    m = p.mezza,
    sinistra = l.lat > 0;
  if (a <= m) return { tipo: 'asfalto', presa: 1, frena: 0, alto: 0 };
  if (a <= m + 0.95 && l.q.segni & (sinistra ? 1 : 2)) {
    const u = (a - m) / 0.95;
    return {
      tipo: 'cordolo',
      presa: 0.95,
      frena: 0.5,
      alto: 0.055 * Math.min(1, u * 3) + 0.016 * Math.sin(Math.PI * l.s)
    };
  }
  const barriera = sinistra ? l.q.barSx : l.q.barDx;
  if (l.q.segni & (sinistra ? 4 : 8) && a > m + 1.2 && a < barriera - 0.6)
    return { tipo: 'ghiaia', presa: 0.52, frena: 9, alto: 0.014 * Math.sin(l.s * 2.3) };
  return { tipo: 'erba', presa: 0.6, frena: 5, alto: 0.014 * Math.sin(l.s * 1.7 + l.lat) };
}

export function nuovoKart(x = 0, z = 0, h = 0) {
  return {
    x,
    z,
    h,
    vx: 0,
    vz: 0, // velocità nel mondo
    u: 0,
    v: 0,
    r: 0, // avanti, verso sinistra, giri su sé stesso
    sterzo: 0,
    y: 0,
    vy: 0,
    carico: 1, // altezza, saltello e peso sulle ruote (1 = normale)
    abbassato: 0,
    scia: 0,
    sporco: 0, // 0-1
    gas: 0,
    freno: 0,
    ax: 0,
    ay: 0,
    traverso: 0,
    verso: 0,
    angolo: 0,
    pendolo: 0,
    daQuanto: 0,
    uscita: 0,
    versoUscita: 0, // di traverso: quanto (0-1), da che parte si gira, angolo (radianti)
    scivola: 0,
    urto: 0,
    indice: -1,
    lat: 0,
    s: 0,
    tipo: 'asfalto',
    rMax: 1
  };
}

// posto k in griglia (0 = il primo), come i segni disegnati sull'asfalto
export function inGriglia(p, k) {
  const q = p.punti[(p.n - Math.round((6 + 4 * k) / p.passo)) % p.n],
    lat = (k % 2 ? -1 : 1) * (p.larghezza / 4);
  const kart = nuovoKart(q.x + q.sx * lat, q.z + q.sz * lat, Math.atan2(q.tx, q.tz));
  kart.indice = q.i;
  return kart;
}

// comandi: { sterzo -1..1 (+ = sinistra), gas 0..1, freno 0..1, mano: freno a mano, giu: ci si abbassa, pulito: mai di
// traverso (piloti del computer) }
export function passo(k, c, p, G = GUIDA, dt = PASSO) {
  const l = localizza(p, k.x, k.z, k.indice);
  k.indice = l.i;
  k.lat = l.lat;
  k.s = l.s;
  const f = fondo(p, l);
  k.tipo = f.tipo;
  k.urto = 0;

  // saltelli: il kart non ha sospensioni, lavora il telaio; su un cordolo il peso va e viene, e con lui la presa
  const alto = f.alto * (f.tipo === 'cordolo' ? G.cordoli : 1);
  let sotto = 9.81; // spinta della strada
  if (k.y < alto + 0.012) sotto = Math.max(0, 9.81 + (alto - k.y) * 900 - k.vy * 24);
  else sotto = 0;
  k.vy += (sotto - 9.81) * dt;
  k.y += k.vy * dt;
  if (k.y < alto - 0.02) ((k.y = alto - 0.02), (k.vy = Math.max(0, k.vy)));
  k.carico += (limita(sotto / 9.81, 0.35, 1.25) - k.carico) * Math.min(1, dt * 25);

  // gomme sporche dopo l'erba, pulite in un paio di secondi
  if (f.tipo === 'erba' || f.tipo === 'ghiaia') k.sporco = Math.min(1, k.sporco + dt * 2.5);
  else k.sporco = Math.max(0, k.sporco - dt / 2.2);
  const V = Math.hypot(k.vx, k.vz);
  let gomma = 0;
  if (f.tipo === 'asfalto') {
    const g = l.i * CORSIE + corsia(p, l.lat);
    gomma = p.gomma[g];
    if (V > 5) p.gomma[g] = Math.min(1, gomma + dt * 0.12);
  }
  const mu = G.presa * f.presa * (1 + 0.07 * gomma) * (1 - 0.16 * k.sporco) * k.carico;

  // ci si abbassa solo andando forte e quasi dritti, e senza frenare
  const giu = c.giu && k.u > 12 && c.freno < 0.1 && Math.abs(k.sterzo) < 0.45 ? 1 : 0;
  k.abbassato += (giu - k.abbassato) * Math.min(1, dt * 7);

  k.gas = c.gas;
  k.freno = c.freno;
  const sterzoPrima = k.sterzo;
  const pronto = 6.5 * G.agilita * (1 - 0.4 * k.abbassato);
  const voluto = limita(c.sterzo, -1, 1);
  // tornare dritti è più svelto che girare
  const rapido = Math.abs(voluto) < Math.abs(k.sterzo) || voluto * k.sterzo < 0 ? pronto * 1.5 : pronto;
  k.sterzo += limita(voluto - k.sterzo, -rapido * dt, rapido * dt);

  let fx = Math.sin(k.h),
    fz = Math.cos(k.h);
  k.u = k.vx * fx + k.vz * fz;
  k.v = k.vx * fz - k.vz * fx;

  // spinta, freno, aria
  const potenza = G.ripresa * 14;
  const aria = potenza / G.punta ** 3;
  let ax = 0;
  if (c.gas > 0 && k.u > -0.5) ax += Math.min(G.ripresa, potenza / Math.max(1, k.u)) * c.gas;
  let retro = false;
  if (c.mano && k.u > 1) ax -= 3.5;
  if (c.freno > 0) {
    if (k.u > 0.6) ax -= Math.min(G.freno, mu * 0.75) * c.freno;
    else if (!c.gas) ((retro = true), k.u > -4 && (ax -= 3.5 * c.freno));
  }
  ax = Math.min(ax, mu * 0.8);
  ax -= aria * k.u * Math.abs(k.u) * (1 - 0.14 * k.abbassato) * (1 - 0.3 * k.scia);
  const attrito = 0.35 + (c.gas ? 0 : 1.1) + f.frena * Math.min(1, V / 9);
  const primaU = k.u;
  k.u += ax * dt;
  if (!retro && c.freno > 0 && primaU > 0 && k.u < 0) k.u = 0;
  k.u -= Math.sign(k.u) * Math.min(Math.abs(k.u), attrito * dt);

  // quanta presa resta di lato: frenare e accelerare ne mangiano un po'
  const lungo = limita(Math.abs(ax) / Math.max(1, mu), 0, 1);
  const muLat = mu * Math.sqrt(1 - 0.45 * lungo * lungo);
  // sterzo: da piano comanda la geometria, da forte la presa. Sterzare a fondo chiede un po' più di quanto le gomme
  // danno: il dietro si allarga, il kart ruota di più ma perde slancio. In frenata e rilasciando ruota meglio.
  const lascia = c.gas < 0.1 ? 0.1 : 0;
  const eccesso = 1.02 + G.scivolata * (0.12 + 0.24 * c.freno + lascia);
  const uu = Math.max(0.1, Math.abs(k.u));
  k.rMax = Math.min((uu * 0.46) / 1.06, (muLat / Math.max(3, uu)) * eccesso);
  let r = k.sterzo * k.rMax * Math.sign(k.u || 1);
  // il muso torna da solo verso dove si va: più si è di traverso, più tira. È quello che evita il testacoda
  const deriva = V > 2 && k.u > 0 ? Math.atan2(k.v, k.u) : 0;
  r += deriva * (2.4 + 9 * Math.max(0, Math.abs(deriva) - 0.2 * Math.max(0.4, G.scivolata)));
  r = intraversa(k, c, G, r, muLat, sterzoPrima, V, dt);
  k.r += (r - k.r) * Math.min(1, dt * 11 * G.agilita);
  // girando, la velocità resta indietro rispetto al muso: la gomma la riporta in linea, al massimo con la sua presa
  const vx = fx * k.u + fz * k.v,
    vz = fz * k.u - fx * k.v;
  k.h += k.r * dt;
  fx = Math.sin(k.h);
  fz = Math.cos(k.h);
  k.u = vx * fx + vz * fz;
  k.v = vx * fz - vz * fx;
  const tira = limita(-k.v * 24, -muLat, muLat);
  k.v += Math.abs(tira * dt) > Math.abs(k.v) ? -k.v : tira * dt;
  // di traverso col gas le ruote dietro spingono lungo il muso e ridanno quasi tutto lo slancio che lo scivolare toglie
  if (k.traverso > 0) k.u += k.traverso * (0.25 + 0.6 * c.gas) * muLat * Math.sin(Math.max(0, k.angolo)) * dt;
  // le gomme davanti molto sterzate strisciano e frenano: a fondo di sterzo si perde slancio, con poco sterzo quasi niente
  k.u -=
    Math.sign(k.u) *
    Math.min(Math.abs(k.u), 0.2 * (1 - 0.7 * k.traverso) * Math.abs(tira) * k.sterzo * k.sterzo * dt);
  const scivola =
    V > 4
      ? Math.max(
          limita((Math.abs(k.v) * 24 - muLat) / (muLat * 1.6), 0, 1),
          limita(k.angolo * 1.9, 0, 1) * k.traverso
        )
      : 0;
  k.scivola += (scivola - k.scivola) * Math.min(1, dt * 14);
  k.ax = ax;
  k.ay = tira;
  k.vx = fx * k.u + fz * k.v;
  k.vz = fz * k.u - fx * k.v;
  k.x += k.vx * dt;
  k.z += k.vz * dt;
  barriere(k, p);
}

// I kart si guidano di traverso (richiesta del proprietario). Il dietro parte se, andando, si sterza deciso mentre si
// frena, si lascia il gas o si tira il freno a mano, oppure con un colpo di sterzo da una parte all'altra. Poi l'angolo
// lo comanda chi guida: sterzo dentro = più angolo, dritto = lo tiene, controsterzo = si raddrizza; il gas lo mantiene.
// Raddrizzare non deve far partire il dietro dall'altra parte (richiesta del proprietario): in controsterzo, e per poco
// dopo, lasciare il gas non basta, e il freno conta solo se si insiste. Il freno a mano invece vale sempre.
// L'angolo ha sempre un tetto: di traverso sì, in testacoda no.
function intraversa(k, c, G, r, muLat, sterzoPrima, V, dt) {
  k.pendolo = Math.max(0, k.pendolo - dt);
  if (Math.abs(sterzoPrima) > 0.5) k.ultimoLato = Math.sign(sterzoPrima);
  if (k.ultimoLato && c.sterzo * k.ultimoLato < -0.6) k.pendolo = 0.45;
  // da quanto si sterza da questa parte, e se si sta uscendo da una derapata dall'altra
  k.daQuanto = Math.abs(k.sterzo) > 0.45 && k.sterzo * sterzoPrima > 0 ? k.daQuanto + dt : 0;
  if (k.traverso > 0.3) ((k.uscita = 0.7 * G.uscita), (k.versoUscita = k.verso));
  else if (!(k.sterzo * k.versoUscita < -0.3 && k.daQuanto < 1.2)) k.uscita = Math.max(0, k.uscita - dt);
  const raddrizza = k.uscita > 0 && k.sterzo * k.versoUscita < 0;
  const deciso = Math.abs(k.sterzo) > 0.45 && c.sterzo * k.sterzo > 0;
  const parte =
    !c.pulito &&
    deciso &&
    V > 7.5 &&
    G.scivolata > 0 &&
    (c.mano ||
      (c.freno > 0.25 && k.daQuanto >= (raddrizza ? 0.2 : 0.06) * G.uscita) ||
      (c.gas < 0.1 && !raddrizza && k.daQuanto >= 0.12 * G.uscita) ||
      (k.pendolo > 0 && Math.abs(k.sterzo) > 0.75 && !raddrizza && k.daQuanto >= 0.3 * G.uscita));
  if (parte && k.traverso < 0.15) k.verso = Math.sign(k.sterzo);
  k.angolo = k.verso && k.u > 0 ? k.verso * Math.atan2(-k.v, k.u) : 0;
  const s = k.verso * k.sterzo;
  if (parte && s > 0) k.traverso = Math.min(1, k.traverso + dt * (c.mano ? 8 : 5));
  else {
    const tiene = V > 5.5 && (c.gas > 0.15 || c.freno > 0.1 || c.mano) && (s > 0.12 || k.angolo > 0.13);
    if (!tiene || (parte && s < 0)) k.traverso = Math.max(0, k.traverso - dt * (parte && s < 0 ? 10 : 3.2));
  }
  if (!k.traverso) return r;
  const tetto = Math.min(0.8, 0.6 * Math.sqrt(G.scivolata)); // 34° con la scivolata a 1
  // a sterzo dritto il kart si rimette in linea da solo; basta poco sterzo dentro per tenere l'angolo
  const molla = 1 - 0.8 * Math.min(1, G.uscita) * Math.max(0, 1 - s / 0.25);
  const voglio = s >= 0 ? tetto * (0.45 + 0.55 * s) * molla : tetto * 0.45 * Math.max(-0.15, molla + 1.5 * s);
  const strada = (muLat * Math.min(1, Math.abs(k.v) * 1.2)) / Math.max(5, V); // quanto gira da sola la traiettoria
  const troppo = Math.max(0, k.angolo - tetto); // oltre il tetto il muso torna indietro con forza
  const giro = k.verso * (strada + 5 * G.agilita * (voglio - k.angolo) - 14 * troppo);
  return r + (giro - r) * k.traverso;
}

// gomme e barriere: rimbalzo morbido; di striscio si perde poco, di punta quasi tutto
function barriere(k, p) {
  const l = localizza(p, k.x, k.z, k.indice),
    q = l.q;
  const dentro = l.lat > 0 ? q.barSx - MEZZO - 0.3 - l.lat : q.barDx - MEZZO - 0.3 + l.lat;
  if (dentro >= 0) return;
  const verso = l.lat > 0 ? -1 : 1,
    nx = q.sx * verso,
    nz = q.sz * verso;
  k.x -= nx * dentro;
  k.z -= nz * dentro;
  const vn = k.vx * nx + k.vz * nz;
  if (vn >= 0) return;
  const forza = -vn;
  k.vx -= 1.35 * vn * nx;
  k.vz -= 1.35 * vn * nz;
  const resta = 1 - Math.min(0.5, 0.04 + forza * 0.045);
  k.vx *= resta;
  k.vz *= resta;
  k.r += verso * Math.min(1.2, forza * 0.12);
  k.urto = Math.max(k.urto, forza);
}

// due kart che si toccano: ognuno è due cerchi (davanti e dietro); pesano uguale
export function contatto(a, b) {
  if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 6.5) return 0;
  let forza = 0;
  for (const da of [0.45, -0.4])
    for (const db of [0.45, -0.4]) {
      const ax = a.x + Math.sin(a.h) * da,
        az = a.z + Math.cos(a.h) * da;
      const dx = b.x + Math.sin(b.h) * db - ax,
        dz = b.z + Math.cos(b.h) * db - az;
      const d = Math.hypot(dx, dz) || 1e-3,
        dentro = 2 * MEZZO - d;
      if (dentro <= 0) continue;
      const nx = dx / d,
        nz = dz / d;
      a.x -= nx * dentro * 0.5;
      a.z -= nz * dentro * 0.5;
      b.x += nx * dentro * 0.5;
      b.z += nz * dentro * 0.5;
      const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (vn >= 0) continue;
      const j = (-1.25 * vn) / 2;
      a.vx -= nx * j;
      a.vz -= nz * j;
      b.vx += nx * j;
      b.vz += nz * j;
      // una spintarella al muso, piccola: chi viene toccato si scompone ma non gira
      const lato = (k, d_, s) => (nx * Math.cos(k.h) - nz * Math.sin(k.h)) * s * d_;
      a.r = limita(a.r + lato(a, da, -1) * j * 0.35, -4, 4);
      b.r = limita(b.r + lato(b, db, 1) * j * 0.35, -4, 4);
      forza = Math.max(forza, -vn);
    }
  return forza;
}

// scia: dietro un altro kart l'aria è già spostata (0-1)
export function misuraScia(k, altri) {
  let s = 0;
  const fx = Math.sin(k.h),
    fz = Math.cos(k.h);
  for (const o of altri) {
    if (o === k) continue;
    const dx = o.x - k.x,
      dz = o.z - k.z,
      av = dx * fx + dz * fz;
    if (av < 1.2 || av > 15) continue;
    const lato = Math.abs(dx * fz - dz * fx);
    if (lato > 1.7 || o.vx * fx + o.vz * fz < 8) continue;
    s = Math.max(s, (1 - av / 16) * (1 - lato / 1.8) * 1.25);
  }
  k.scia += (Math.min(1, s) - k.scia) * 0.06;
}

// velocità giusta in ogni punto della traiettoria (per i piloti del computer)
export function tabellaVelocita(p, G = GUIDA) {
  const n = p.n,
    L = p.punti.map(q => [q.x + q.sx * q.linea, q.z + q.sz * q.linea]);
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = L[(i - 4 + n) % n],
      b = L[i],
      c = L[(i + 4) % n];
    const ab = Math.hypot(b[0] - a[0], b[1] - a[1]),
      bc = Math.hypot(c[0] - b[0], c[1] - b[1]),
      ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    v[i] = Math.min(G.punta * 1.1, Math.sqrt((G.presa * 0.97) / Math.max(1e-5, (4 * area) / (ab * bc * ca))));
  }
  for (let giro = 0; giro < 2; giro++)
    for (let i = n - 1; i >= 0; i--) {
      const dopo = v[(i + 1) % n];
      v[i] = Math.min(v[i], Math.sqrt(dopo * dopo + 2 * G.freno * 0.62 * p.passo));
    }
  return v;
}

// pilota del computer: segue la traiettoria, frena dove serve, si sposta per superare. bravura 0,85-1
export function pilota(p, velocita, bravura = 0.95) {
  const io = { scarto: 0, bravura };
  return (k, altri = []) => {
    const V = Math.hypot(k.vx, k.vz),
      fx = Math.sin(k.h),
      fz = Math.cos(k.h);
    let voglio = 0,
      frenaDietro = false;
    for (const o of altri) {
      if (o === k) continue;
      const dx = o.x - k.x,
        dz = o.z - k.z,
        av = dx * fx + dz * fz,
        sn = dx * fz - dz * fx;
      if (av > 0 && av < 9 && Math.abs(sn) < 1.7 && o.u < V + 1.5) {
        // si passa dal lato con più spazio
        const linea = p.punti[k.indice].linea,
          lato = o.lat > 0 ? -1 : 1;
        voglio = limita(o.lat + lato * 2.1, -p.mezza + 0.8, p.mezza - 0.8) - linea;
        if (av < 2.6 && Math.abs(sn) < 1 && o.u < V - 1) frenaDietro = true;
      } else if (Math.abs(av) < 2 && Math.abs(sn) < 1.9) voglio = -Math.sign(sn) * 0.7 + io.scarto;
    }
    io.scarto += (voglio - io.scarto) * 0.02;
    const avanti = 3.2 + V * 0.3,
      q = p.punti[(k.indice + Math.round(avanti / p.passo)) % p.n];
    const lat = limita(q.linea + io.scarto, -p.mezza + 0.75, p.mezza - 0.75);
    const tx = q.x + q.sx * lat - k.x,
      tz = q.z + q.sz * lat - k.z,
      d = Math.hypot(tx, tz);
    const angolo = Math.atan2(tx * fz - tz * fx, tx * fx + tz * fz);
    const sterzo = limita((2 * Math.max(2, V) * Math.sin(angolo)) / d / Math.max(0.2, k.rMax), -1, 1);
    const meta = velocita[(k.indice + 2) % p.n] * io.bravura;
    const troppo = V - meta;
    return {
      sterzo,
      pulito: true,
      gas: troppo > 0.2 || frenaDietro ? 0 : 1,
      freno: frenaDietro ? 0.5 : limita(troppo * 0.45, 0, 1) > 0.15 ? limita(troppo * 0.45, 0, 1) : 0,
      giu: Math.abs(sterzo) < 0.12 && V > 17
    };
  };
}
