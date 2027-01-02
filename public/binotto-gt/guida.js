// Binotto GT, la guida nuova (docs/binotto-gt.md, «Guida nuova»). Solo conti, niente three.js: si prova in node.
// Quattro ruote vere, ognuna col suo carico (peso che si sposta, molle), la sua gomma e il suo fondo, come prima; di
// nuovo c'è il modo in cui l'auto ascolta chi guida, preso dalla guida approvata di Sbinno Kart:
// - lo sterzo comanda QUANTO tirano le gomme davanti, non l'angolo delle ruote: le ruote seguono da sole la strada che fa
//   l'auto (come su un'auto vera quando si lascia il volante), quindi di traverso, a sterzo dritto, ci si raddrizza;
// - di traverso l'angolo lo decide chi guida (sterzo dentro = di più, controsterzo = di meno, gas = lo tiene) e ha un
//   tetto: niente testacoda;
// - raddrizzandosi il dietro non riparte dall'altra parte («aiuto in uscita»).
// Stessi nomi e assi di fisica.js (la guida di prima, che resta a Binotto Rally): x avanti, y a sinistra; nel mondo avanti = (sin h, cos h), sinistra = (cos h, -sin h); r positiva = verso sinistra.
import { VEICOLI } from './veicoli.js?v=80e2ee82fd';
export const PASSO = 1 / 240;
const G = 9.81,
  GIRI = 60 / (2 * Math.PI);
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// si regolano nella pagina di prova; 1 = com'è scritto il veicolo
export const GUIDA = {
  presa: 1,
  sterzo: 1,
  frenaGira: 1,
  scivolata: 1,
  uscita: 1,
  motore: 1,
  freno: 1,
  peso: 1
};
export const CURSORI = [
  ['presa', 'Presa', 0.7, 1.4, 0.02],
  ['sterzo', 'Prontezza sterzo', 0.5, 1.7, 0.05],
  ['frenaGira', 'Sterzo in frenata', 0, 1.3, 0.05],
  ['scivolata', 'Scivolata', 0, 2, 0.05],
  ['uscita', 'Aiuto in uscita', 0, 2, 0.1],
  ['motore', 'Potenza', 0.6, 1.6, 0.05],
  ['freno', 'Freno', 0.6, 1.5, 0.05],
  ['peso', 'Quanto si piega', 0.5, 2, 0.05]
];

export function nuovaAuto(x = 0, z = 0, h = 0, def = VEICOLI.gt) {
  return {
    def,
    guida: { ...GUIDA, ...def.guida }, // i valori scelti dal proprietario per questo veicolo
    x,
    z,
    h,
    u: 0,
    v: 0,
    r: 0,
    ax: 0,
    ay: 0,
    pitch: 0,
    pitchV: 0,
    roll: 0,
    rollV: 0,
    gx: 0, // il terreno sotto l'auto: metri in su per metro verso x e verso z (terreno, pista.js)
    gz: 0,
    inclinata: 0, // 1 se la strada è inclinata di traverso (il Karussell)
    dosso: 0, // quanto si incurva in verticale la strada che si fa (positivo = avvallamento, negativo = dosso)
    volante: 0, // -1..1, dove sono le mani
    sterzo: 0, // angolo delle ruote davanti
    marcia: 1,
    cambio: 0,
    chiesta: 0,
    giri: def.minimo,
    gas: 0,
    freno: 0,
    voglia: 0, // quanto chi guida ha chiesto di andare di traverso (0-1)
    slitta: 0, // ruote motrici che girano a vuoto (0-1)
    traverso: 0, // angolo tra il muso e la strada che si fa (radianti, senza segno)
    uscita: 0, // secondi di aiuto che restano dopo un traverso
    versoUscita: 0, // da che parte si girava nel traverso
    indice: -1,
    ruote: [0, 1, 2, 3].map(i => ({
      dx: i < 2 ? def.a : -def.b,
      dy: ((i % 2 ? -1 : 1) * def.carreggiata) / 2,
      carico: 0,
      giro: 0,
      angolo: 0,
      vista: 0, // angolo da disegnare
      slitta: 0, // gira più svelta della strada (0-1)
      scivola: 0,
      fondo: 'asfalto',
      indice: -1
    }))
  };
}

const coppiaA = (D, giri) => {
  const t = D.coppia;
  if (giri <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++)
    if (giri <= t[i][0])
      return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (giri - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
  return t.at(-1)[1];
};
// gomma: sale fino al picco (1), poi cala piano fino a 1 - cala: si sente arrivare il limite, non è uno scalino
function gomma(alfa, picco, cala) {
  const x = Math.abs(alfa) / picco;
  const y = x < 1 ? x * (1.5 - 0.5 * x * x) : 1 - cala * (1 - Math.exp(-(x - 1) * 0.8));
  return Math.sign(alfa) * y;
}

// comandi: { sterzo -1..1 (+ = sinistra), gas, freno 0..1, manoFreno, cambioAMano, aiuti: {abs, trazione, sterzoDolce} }
// fondo(x, z, vicino): { presa, rotola, tipo, i, p }, p = punto della pista con pendenza e dosso (senza: in piano).
// sterzoDolce = tasti (il volante si muove a passi, non di colpo)
export function passo(auto, c, fondo, dt = PASSO, K = auto.guida) {
  const D = auto.def,
    m = D.massa,
    L = D.a + D.b,
    aiuti = c.aiuti || {};
  const vel = Math.hypot(auto.u, auto.v);
  const beta = vel > 2 && auto.u > 0 ? Math.atan2(auto.v, auto.u) : 0;
  auto.traverso = Math.abs(beta);

  // --- mani sul volante: coi tasti ci mettono un attimo, un po' di più andando forte; tornare è più svelto
  const chiesto = limita(c.sterzo || 0, -1, 1);
  const torna = Math.abs(chiesto) < Math.abs(auto.volante) || chiesto * auto.volante < 0;
  const svelto = D.prontezza * K.sterzo * (aiuti.sterzoDolce ? (torna ? 8 : 4.6 / (1 + vel / 55)) : 14);
  auto.volante += limita(chiesto - auto.volante, -svelto * dt, svelto * dt);

  // --- marce
  if (auto.cambio > 0) auto.cambio -= dt;
  const rap = marcia => (marcia < 0 ? -D.retro : D.rapporti[marcia - 1]) * D.finale;
  const giriIn = marcia => (Math.abs(auto.u) / D.raggio) * Math.abs(rap(marcia)) * GIRI;
  const n = D.rapporti.length;
  if (c.cambioAMano) {
    if (auto.chiesta && auto.cambio <= 0) {
      if (auto.chiesta > 0) {
        if (auto.marcia < 0) auto.marcia = 1;
        else if (auto.marcia < n) (auto.marcia++, (auto.cambio = D.cambiata));
      } else if (auto.marcia > 1 && giriIn(auto.marcia - 1) < D.limitatore * 1.03)
        (auto.marcia--, (auto.cambio = D.cambiata * 0.8));
      else if (auto.marcia === 1 && vel < 1) auto.marcia = -1;
      auto.chiesta = 0;
    }
  } else if (auto.marcia > 0) {
    auto.chiesta = 0;
    // di traverso non si cambia in su: il motore resta in tiro
    const su = D.limitatore * (0.72 + 0.23 * c.gas);
    if (auto.cambio <= 0) {
      if (
        auto.marcia < n &&
        giriIn(auto.marcia) > su &&
        (auto.traverso < 0.2 || giriIn(auto.marcia) > D.limitatore * 0.97)
      )
        (auto.marcia++, (auto.cambio = D.cambiata));
      else if (
        auto.marcia > 1 &&
        giriIn(auto.marcia - 1) < D.limitatore * (0.42 + 0.2 * Math.max(c.gas, c.freno))
      )
        (auto.marcia--, (auto.cambio = D.cambiata * 0.6));
    }
    if (vel < 0.8 && c.freno > 0.5 && !c.gas) auto.marcia = -1;
  } else if (vel < 0.8 && c.gas > 0.5 && !c.freno) auto.marcia = 1;
  const scambia = auto.marcia < 0 && !c.cambioAMano;
  const gas = scambia ? c.freno : c.gas,
    freno = scambia ? c.gas : c.freno;
  auto.gas = gas;
  auto.freno = freno;

  // --- motore: da fermi la frizione lo tiene in coppia
  const giriRuote = giriIn(auto.marcia);
  const frizione = D.minimo + gas * (D.limitatore * 0.45 - D.minimo) * Math.max(0, 1 - vel / 9);
  const giri = Math.max(frizione, giriRuote);
  let coppia = 0;
  if (auto.cambio <= 0) {
    if (giriRuote < D.limitatore) coppia = coppiaA(D, giri) * gas * K.motore;
    if (vel > 1) coppia -= (1 - gas) * 0.14 * coppiaA(D, giri) * (giri / D.limitatore);
  }
  const spinta = (coppia * rap(auto.marcia) * D.rendimento) / D.raggio;

  // --- peso che si sposta: molle col loro ritmo (giri al secondo) e il loro smorzamento
  const wp = Math.PI * D.molle.becco,
    wr = Math.PI * D.molle.rollio,
    sm = D.molle.smorza;
  // affonda e piega: quanto si inclina la scocca (radianti) con una frenata o una curva da 1 g
  const affonda = D.molle.affonda * K.peso,
    piega = D.molle.piega * K.peso;
  const versoP = (-auto.ax / G) * affonda,
    versoR = (auto.ay / G) * piega;
  auto.pitchV += (wp * wp * (versoP - auto.pitch) - 2 * sm * wp * auto.pitchV) * dt;
  auto.pitch += auto.pitchV * dt;
  auto.rollV += (wr * wr * (versoR - auto.roll) - 2 * sm * wr * auto.rollV) * dt;
  auto.roll += auto.rollV * dt;
  // il carico segue la scocca (non di colpo): è quello che fa sentire il peso
  const axm = (-auto.pitch / affonda) * G,
    aym = (auto.roll / piega) * G;
  const versoDavanti = (-m * axm * D.altezza) / L,
    versoDestra = (m * aym * D.altezza) / D.carreggiata;
  const giu = 0.6 * D.deportanza * vel * vel;
  // salite e discese: in fondo a un avvallamento la strada spinge in su (più carico, più presa), su un dosso l'auto si
  // alleggerisce. Mai sotto un quarto del peso: non si vola
  const sale2 = auto.gx * auto.gx + auto.gz * auto.gz,
    // in una curva inclinata la strada spinge anche verso l'interno: più si va forte, più ci si schiaccia (Karussell)
    schiaccia = -(auto.r * auto.u * (Math.cos(auto.h) * auto.gx - Math.sin(auto.h) * auto.gz)) / G,
    preme = limita(
      1 / Math.sqrt(1 + sale2) + (auto.dosso * vel * vel) / G + auto.inclinata * schiaccia,
      0.25,
      2.2
    );
  const fermo = [(m * G * D.b) / L / 2, (m * G * D.a) / L / 2];
  for (let i = 0; i < 4; i++) {
    const d = i < 2;
    auto.ruote[i].carico = Math.max(
      0,
      fermo[d ? 0 : 1] * preme +
        giu / 4 +
        ((d ? 1 : -1) * versoDavanti) / 2 +
        (i % 2 ? 1 : -1) * versoDestra * (d ? D.rollioDavanti : 1 - D.rollioDavanti)
    );
  }

  // --- ruote davanti: seguono la strada che fanno e lo sterzo aggiunge la deriva che serve a tirare
  const presa = D.presa * K.presa;
  const vyd = auto.v + auto.r * D.a;
  const segue = vel > 1 && auto.u > 0 ? Math.atan2(vyd, Math.max(auto.u, 3)) : 0;
  const quanto = limita((vel - 3) / 9, 0, 1); // da piano comanda la geometria, da forte la gomma
  // uscendo da un traverso il controsterzo raddrizza ma non lancia l'auto dall'altra parte; se si insiste, gira
  const contro = auto.uscita > 0 && auto.volante * auto.versoUscita < 0 && auto.traverso < 0.2;
  const forte =
    segue + auto.volante * D.picco * 1.12 * (contro ? 1 - 0.55 * Math.min(1, auto.uscita * 2) : 1);
  const voluto = limita(
    auto.volante * D.sterzoMax * (1 - quanto) + forte * quanto,
    -D.sterzoMax,
    D.sterzoMax
  );
  auto.sterzo += limita(voluto - auto.sterzo, -9 * dt, 9 * dt);

  // --- forze delle quattro gomme
  const sh = Math.sin(auto.h),
    ch = Math.cos(auto.h);
  let Fx = 0,
    Fy = 0,
    Mz = 0,
    slitta = 0,
    gx = 0,
    gz = 0,
    dosso = 0,
    inclinata = 0,
    avanza = 0, // spinta che le ruote davanti non reggono e che passa dietro (quattro ruote motrici)
    tieneTot = 0;
  const frenoTot = freno * D.frenata * K.freno * (m * G + giu);
  for (let i = 0; i < 4; i++) {
    const w = auto.ruote[i],
      d = i < 2;
    const f = fondo(
      auto.x + sh * w.dx + ch * w.dy,
      auto.z + ch * w.dx - sh * w.dy,
      w.indice >= 0 ? w.indice : auto.indice
    );
    w.indice = f.i;
    w.fondo = f.tipo;
    if (f.p?.pend !== undefined) {
      gx += (f.p.pend * f.p.tx) / 4;
      gz += (f.p.pend * f.p.tz) / 4;
      if (f.lato) {
        inclinata = 1;
        gx += (f.lato * f.p.sx) / 4;
        gz += (f.lato * f.p.sz) / 4;
      }
      // un dosso preso di traverso si sente meno
      dosso += (f.p.dosso * (sh * f.p.tx + ch * f.p.tz) ** 2) / 4;
    }
    const vx = auto.u - auto.r * w.dy,
      vy = auto.v + auto.r * w.dx;
    const cd = d ? Math.cos(auto.sterzo) : 1,
      sd = d ? Math.sin(auto.sterzo) : 0;
    const vl = cd * vx + sd * vy,
      vt = -sd * vx + cd * vy;
    const Fz = w.carico;
    // più è carica, meno tiene in proporzione: per questo un'auto che si piega tanto tiene meno
    const tiene =
      presa * (d ? 1 : D.dietro) * f.presa * limita(1.06 - 0.06 * (Fz / fermo[d ? 0 : 1]), 0.8, 1.06) * Fz;
    tieneTot += tiene;
    const alfa = Math.atan2(vt, Math.max(Math.abs(vl), 3));
    let lat = -tiene * gomma(alfa, D.picco, D.cala);
    const quota = d ? D.davanti : 1 - D.davanti;
    let lon = (quota * spinta) / 2;
    if (lon > 0 && D.davanti > 0 && D.davanti < 1) {
      // quattro ruote motrici: il differenziale in mezzo dà davanti solo quello che regge in curva, il resto va dietro
      if (d) {
        const regge = Math.min(lon, 0.85 * Math.sqrt(Math.max(0, tiene * tiene - lat * lat)));
        avanza += lon - regge;
        lon = regge;
      } else lon += avanza / 2;
    }
    if (lon > 0 && aiuti.trazione) {
      // controllo di trazione: lascia al dietro la presa della curva; di traverso apre la mano, se no il traverso muore
      const libera = Math.sqrt(Math.max(0, tiene * tiene - lat * lat));
      const apre = limita((auto.traverso - 0.12) / 0.2, 0, 1) * K.scivolata;
      lon = Math.min(lon, Math.max((0.35 + 0.35 * Math.min(1, apre)) * tiene, 0.94 * libera));
    }
    let fr = (frenoTot * (d ? D.ripartizione : 1 - D.ripartizione)) / 2;
    if (aiuti.abs) {
      // coi tasti il freno è sempre a fondo: sterzando l'ABS ne lascia andare una parte, così le gomme possono girare
      // (gira: parte della presa che resta per girare; 0,57 è quella che lasciava prima)
      const gira = Math.min(0.96, 0.57 + 0.35 * K.frenaGira * Math.abs(auto.volante));
      fr = Math.min(fr, tiene * Math.sqrt(1 - gira * gira));
    }
    if (fr > 0) lon -= Math.abs(vl) > 0.4 ? Math.sign(vl) * fr : (vl / 0.4) * fr;
    lon -= Math.sign(vl) * Math.min(1, Math.abs(vl)) * f.rotola * Fz;
    let scivola,
      vuoto = 0;
    if (!d && c.manoFreno && vel > 0.5) {
      const vv = Math.hypot(vl, vt) || 1,
        blocca = 0.62; // bloccate strisciano: il dietro si allarga e basta poco a riprenderlo
      lon = (-blocca * tiene * vl) / vv;
      lat = (-blocca * tiene * vt) / vv;
      scivola = 1;
    } else if (Math.abs(lon) > tiene) {
      // la ruota slitta: spinge un po' meno e di lato tiene solo quello che resta
      if (quota && lon > 0) vuoto = limita(Math.abs(lon) / Math.max(1, tiene) - 1, 0.3, 1);
      slitta = Math.max(slitta, vuoto);
      lon = Math.sign(lon) * 0.86 * tiene;
      lat = limita(lat, -0.5 * tiene, 0.5 * tiene);
      scivola = 1;
    } else {
      const resta = Math.sqrt(tiene * tiene - lon * lon);
      lat = limita(lat, -resta, resta);
      scivola = limita((Math.abs(alfa) - D.picco * 0.95) / (D.picco * 1.1), 0, 1);
    }
    w.scivola = vel > 3 ? scivola : vuoto;
    w.slitta += (vuoto - w.slitta) * Math.min(1, dt * 14);
    const fx = cd * lon - sd * lat,
      fy = sd * lon + cd * lat;
    Fx += fx;
    Fy += fy;
    Mz += w.dx * fy - w.dy * fx;
    w.giro =
      !d && c.manoFreno
        ? 0
        : vl / D.raggio + w.slitta * (12 + 0.4 * Math.abs(vl / D.raggio)) * (lon < 0 ? -1 : 1);
    w.angolo += w.giro * dt;
    // da disegnare: coi giri veri, sopra i 45 km/h i raggi andrebbero più in fretta dei fotogrammi e la ruota
    // sembrerebbe girare piano o all'indietro. Così invece chi slitta si vede sempre girare di più
    const strada = vl / D.raggio;
    w.vista +=
      (w.giro ? (12 * strada) / (12 + Math.abs(strada)) + 13 * w.slitta * (lon < 0 ? -1 : 1) : 0) * dt;
  }
  auto.inclinata = inclinata;
  auto.gx = gx;
  auto.gz = gz;
  // molle e gomme mangiano i dossi più corti di qualche metro
  auto.dosso += (dosso - auto.dosso) * Math.min(1, (dt * vel) / 6);
  auto.slitta += (slitta - auto.slitta) * Math.min(1, dt * 14);

  // --- aria
  const aria = 0.6 * D.cx * vel;
  Fx -= aria * auto.u;
  Fy -= aria * auto.v;

  // quanta della presa di dietro si prende la spinta del motore
  const potenza =
    ((1 - D.davanti) * Math.max(0, spinta)) /
    Math.max(1, presa * D.dietro * (auto.ruote[2].carico + auto.ruote[3].carico));
  let giraAcc = Mz / D.inerzia;
  if (vel > 5 && auto.u > 0) giraAcc += tieniIlTraverso(auto, c, K, beta, vel, Fx, Fy, potenza, dt);

  // --- moto. Di traverso col gas lo slancio che le gomme mangiano torna in parte (come sui kart)
  auto.ax = Fx / m;
  auto.ay = Fy / m;
  // il peso tira verso valle. Non entra in ax e ay: quelle sono le spinte delle gomme, che piegano la scocca
  const valle = -G / Math.sqrt(1 + gx * gx + gz * gz);
  auto.u += (auto.ax + valle * (sh * gx + ch * gz) + auto.r * auto.v) * dt;
  auto.v += (auto.ay + valle * (ch * gx - sh * gz) - auto.r * auto.u) * dt;
  if (auto.traverso > 0.12 && auto.u > 5) {
    const ridà =
      0.45 * gas * Math.min(1, K.scivolata) * (tieneTot / m) * Math.sin(Math.min(0.7, auto.traverso)) * dt;
    const k = 1 + ridà / Math.max(5, vel);
    auto.u *= k;
    auto.v *= k;
  }
  auto.r += giraAcc * dt;
  // (in una curva inclinata le gomme ferme cedono un po' di lato: lì ci si ferma prima)
  if (!gas && Math.hypot(auto.u, auto.v) < (inclinata ? 0.2 : 0.06) && Math.abs(auto.r) < 0.06)
    auto.u = auto.v = auto.r = 0;
  auto.h += auto.r * dt;
  auto.x += (sh * auto.u + ch * auto.v) * dt;
  auto.z += (ch * auto.u - sh * auto.v) * dt;

  // giri da sentire e da vedere: slittando il motore scappa
  const meta = Math.min(D.limitatore * 1.01, giri * (1 + 0.45 * auto.slitta * gas));
  auto.giri += (meta - auto.giri) * Math.min(1, dt * (auto.cambio > 0 ? 22 : 16));
  return auto;
}

// Traverso comandato (dalla guida dei kart). Torna quanta rotazione aggiungere (rad/s²).
function tieniIlTraverso(auto, c, K, beta, vel, Fx, Fy, potenza, dt) {
  const D = auto.def;
  // da che parte si gira: se l'auto scivola verso destra (beta < 0) sta girando a sinistra (+1)
  const lato = -Math.sign(beta),
    ang = Math.abs(beta),
    dentro = lato * auto.volante;
  // quanto gira la strada che si sta facendo: è il «dritto» rispetto a cui il muso ruota
  const strada = (Fy * Math.cos(beta) - Fx * Math.sin(beta)) / (D.massa * vel);
  const scarto = auto.r - strada; // positivo = il muso gira a sinistra più della strada
  let acc = 0;
  // una curva normale non è un traverso: comincia oltre la deriva a cui la gomma tiene di più
  const soglia = D.picco * 1.15;
  // cambio di lato voluto: freno a mano, o sterzo dall'altra parte tenuto finché l'aiuto finisce
  if (ang > soglia + 0.03 && !(auto.uscita > 0 && lato !== auto.versoUscita && !c.manoFreno))
    ((auto.uscita = 0.7 * K.uscita), (auto.versoUscita = lato));
  else auto.uscita = Math.max(0, auto.uscita - dt);
  // di traverso ci si va se lo si chiede: freno a mano, frenata o gas lasciato a sterzo girato, o troppa potenza dietro.
  // Girare e basta, anche a fondo, no: le gomme davanti si allargano un po' e il dietro resta in linea
  const girato = Math.abs(auto.volante) > 0.5;
  const chiesto =
    c.manoFreno ||
    (girato && (c.freno > 0.3 || (c.gas < 0.1 && D.davanti < 1 && K.scivolata > 0.6))) ||
    (girato && c.gas > 0.9 && potenza > (c.aiuti?.trazione ? 0.62 : 0.5));
  if (chiesto) auto.voglia = Math.min(1, auto.voglia + dt * (c.manoFreno ? 12 : 5));
  else if (!(ang > soglia && c.gas > 0.3 && dentro > -0.1)) auto.voglia = Math.max(0, auto.voglia - dt * 2.2);
  // in una curva lunga il muso non deve ondeggiare: si smorza quanto gira in più o in meno della strada
  acc -= (1 - auto.voglia) * 4.5 * scarto;
  if (ang > 0.75 * D.picco)
    acc -= lato * (1 - auto.voglia) * (16 * (ang - 0.75 * D.picco) + 2.5 * Math.max(0, lato * scarto));
  const altraParte = auto.uscita > 0 && lato !== auto.versoUscita;

  if (ang > soglia && !altraParte) {
    const tetto = Math.max(soglia + 0.04, D.tetto * Math.sqrt(K.scivolata));
    // angolo che si chiede: sterzo dentro tanto, dritto quasi niente, controsterzo zero; il freno a mano lo spinge.
    // Serve il gas: senza, l'auto si raddrizza da sola
    const spinge = Math.max(c.gas, c.manoFreno ? 1 : 0);
    const chiede =
      auto.voglia *
      (1 - 0.55 * D.davanti) *
      tetto *
      limita(0.05 + 0.95 * dentro + (c.manoFreno ? 0.35 : 0), 0, 1) *
      spinge;
    const entra = limita((ang - soglia) / 0.12, 0, 1);
    acc += lato * entra * (9 * (chiede - ang) - 3.4 * lato * scarto) * D.prontezza ** 0.5;
    if (ang > tetto) acc -= lato * (34 * (ang - tetto) + 5 * Math.max(0, lato * scarto));
  } else if (auto.uscita > 0) {
    // appena raddrizzati: si smorza la rotazione avanzata, così il dietro non riparte dall'altra parte
    const forza = Math.min(1, auto.uscita * 2.5);
    acc -= 9 * forza * scarto;
    if (altraParte) acc -= lato * 30 * forza * ang;
  }
  // colpo per mettersi di traverso: sterzo deciso col freno a mano
  if (c.manoFreno && Math.abs(auto.volante) > 0.35 && ang < 0.3)
    acc += Math.sign(auto.volante) * 3.2 * K.scivolata * D.prontezza;
  return acc;
}

export function compressioni(auto) {
  const D = auto.def,
    fermo = [(D.massa * G * D.b) / (D.a + D.b) / 2, (D.massa * G * D.a) / (D.a + D.b) / 2];
  return auto.ruote.map((w, i) => ((w.carico - fermo[i < 2 ? 0 : 1]) / fermo[i < 2 ? 0 : 1]) * 0.05);
}

// pilota di prova: come pilota.js, ma per ogni veicolo. Lo sterzo è una richiesta di tiro
export function pilota(pista, auto, localizza, prudenza = 0.72) {
  const D = auto.def,
    P = pista.punti,
    n = P.length;
  const l = localizza(pista, auto.x, auto.z, auto.indice),
    vel = Math.hypot(auto.u, auto.v);
  const q = P[(l.i + Math.round((6 + vel * 0.42) / pista.passo)) % n];
  const dx = q.x - auto.x,
    dz = q.z - auto.z;
  // si punta con la strada che si fa, non col muso
  const h = auto.h + (vel > 3 ? Math.atan2(auto.v, auto.u) : 0),
    fx = Math.sin(h),
    fz = Math.cos(h);
  const ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz),
    curva = (2 * Math.sin(ang)) / Math.hypot(dx, dz);
  const g = G * D.presa * auto.guida.presa;
  const piano = (curva * (D.a + D.b)) / D.sterzoMax,
    chiede = (vel * vel * curva) / g,
    // la gomma sale come 1,5x - 0,5x³: si torna indietro a occhio
    forte = Math.sign(chiede) * Math.min(1, Math.abs(chiede) * (0.62 + 0.38 * chiede * chiede));
  const quanto = limita((vel - 3) / 9, 0, 1);
  const frena = 6.2 * Math.min(1, D.frenata);
  let limite = 90,
    scende = 0; // metri di salita (o discesa, negativi) fin lì
  for (let k = 1; k < 120; k++) {
    const p = P[(l.i + k) % n];
    // in discesa si frena più lunghi, su un dosso si tiene meno
    const vc = Math.sqrt(
      (g * prudenza) / Math.max(1e-4, Math.abs(p.curva) - Math.min(0, p.dosso || 0) * 0.7)
    );
    scende += (p.pend || 0) * pista.passo;
    limite = Math.min(limite, Math.sqrt(Math.max(25, vc * vc + 2 * (frena * k * pista.passo + G * scende))));
  }
  return {
    sterzo: limita(piano * (1 - quanto) + forte * quanto, -1, 1),
    gas: vel < limite - 1 ? 1 : vel < limite ? 0.35 : 0,
    freno: vel > limite + 1.2 ? 1 : 0,
    manoFreno: false
  };
}
