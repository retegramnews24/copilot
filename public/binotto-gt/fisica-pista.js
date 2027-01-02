// Binotto GT, la fisica della GT (docs/binotto-gt.md, «Fisica da pista»); gli altri quattro veicoli usano guida.js e chi
// sceglie tra le due è fisiche.js. Il
// riferimento per la sensazione, scelto dal proprietario, è GRID Legends: l'auto pesa, scivola in modo progressivo e
// perdona, ma se si esagera ci si gira. Pensata per il pad (levetta e grilletti a corsa piena). Solo conti, si prova in node.
//
// Differenze da guida.js: le ruote davanti girano di un angolo vero, ogni ruota ha i suoi giri (si blocca, slitta),
// la gomma divide la sua presa tra spingere e girare con una formula sola, il traverso nasce da qui e non è comandato.
// Gli aiuti (controsterzo, stabilità, ABS, trazione) si sommano sopra e ognuno si può portare a zero.
// Assi come guida.js: x avanti, y a sinistra; nel mondo avanti = (sin h, cos h), sinistra = (cos h, -sin h).
export const PASSO = 1 / 240;
const G = 9.81,
  GIRI = 60 / (2 * Math.PI),
  PREMIO = 0.15, // presa in più davanti col freno portato bene in curva
  SEGUE = 0.12, // e dietro
  PENA = 0.3, // presa che il dietro perde esagerando
  TIRA = 7, // quanto forte: misurato, l'auto va di lato con circa 0,2 g
  CEDE = 0.2, // quanto molla l'aiuto contro il testacoda durante il trail
  SFREGA = 9, // un metro slittato pulisce la gomma come tanti metri di strada
  FETTE = 2; // le ruote sono leggere e svelte: i conti si fanno due volte per passo
// Limitatore: la 911 GT3 R arriva a 9.250 giri (dati Porsche). Lì l'accensione si taglia di colpo per TAGLIA secondi e poi
// riprende: gas a fondo il motore rimbalza una ventina di volte al secondo (il ritmo è una stima, Porsche non lo pubblica).
// Il motore della GT girava fino a 8.000: SU lo porta più in alto accorciando il finale nella stessa misura, così spinta,
// velocità di ogni marcia e guida approvata restano identiche
const MASSIMO = 9250,
  SU = MASSIMO / 8000,
  TAGLIA = 0.04;
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// numeri della fisica nuova, sopra quelli di veicoli.js. Un veicolo alla volta: gli altri dopo l'ok sulla GT
export const PISTA = {
  gt: {
    presa: 1.28,
    dietro: 1.09, // presa del dietro rispetto al davanti
    picco: 0.135, // deriva (radianti) a cui la gomma tiene di più
    piccoLungo: 0.11, // lo stesso, per la ruota che slitta o si blocca
    cala: 0.2, // presa persa strisciando, davanti
    calaDietro: 0.13, // e dietro: meno, così il traverso è progressivo
    calaLungo: 0.24, // e quando slitta o si blocca
    sterzoMax: 0.58,
    altezza: 0.5,
    giuDietro: 0.6, // parte della spinta dell'aria che va sul dietro: da forte l'auto è più ferma
    rollioDavanti: 0.6,
    frenata: 1.42,
    ripartizione: 0.57,
    inerziaRuota: 1.5,
    inerziaMotore: 0.13 / SU ** 2,
    inerziaFolle: 0.2, // il motore da solo, in folle: da fermo al massimo in circa mezzo secondo
    minimo: 900 * SU,
    limitatore: MASSIMO,
    finale: 3.75 * SU,
    coppia: [
      [900, 270],
      [2500, 380],
      [4500, 455],
      [6200, 450],
      [7400, 400],
      [8000, 350]
    ].map(([giri, nm]) => [giri * SU, nm / SU]),
    blocco: 90, // differenziale: quanto le due ruote dietro girano insieme (Nm per rad/s)
    molle: { affonda: 0.03, piega: 0.036, becco: 2.9, rollio: 3.1, smorza: 0.5 }
  },
  // la Ferrari 499P: gomme come la GT, molta più aria che schiaccia, motore elettrico davanti
  f499: {
    presa: 1.28,
    dietro: 1.09,
    picco: 0.125,
    piccoLungo: 0.105,
    cala: 0.2,
    calaDietro: 0.13,
    calaLungo: 0.24,
    sterzoMax: 0.5,
    altezza: 0.4,
    giuDietro: 0.56,
    rollioDavanti: 0.6,
    frenata: 2.3, // freni di carbonio: da forte, col carico dell'aria, le gomme reggono molto più di una GT; piano ci pensa l'ABS
    ripartizione: 0.55,
    inerziaRuota: 1.5,
    inerziaMotore: 0.09,
    inerziaFolle: 0.15,
    minimo: 1500,
    ibrido: { da: 190 / 3.6, quota: 0.4 }, // sopra i 190 km/h (regolamento) 200 dei 500 kW vanno davanti
    controllo: { quanto: 0.6, svelto: 50 }, // controllo di trazione: con questa coppia quello della GT rincorre e i giri ondeggiano
    blocco: 90,
    molle: { affonda: 0.022, piega: 0.024, becco: 3.4, rollio: 3.6, smorza: 0.55 }
  }
};
// la Aston Martin Valkyrie: gomme, freni e assetto delle hypercar, ma niente motore elettrico (spinge sempre e solo dietro) e un V12
// senza turbo, che in folle sale più svelto
PISTA.valkyrie = { ...PISTA.f499, ibrido: null, giuDietro: 0.57, inerziaMotore: 0.08, inerziaFolle: 0.13 };
// la Toyota TR010: ibrida come la Ferrari, col peso un po' più dietro (passo più lungo)
PISTA.toyota = { ...PISTA.f499, giuDietro: 0.57 };
// la Genesis GMR-001: il suo motore elettrico sta nel cambio e spinge dietro insieme al V8: davanti non arriva mai niente
// (quota zero), e non aspetta i 190 km/h. Serve allo schermo sul volante e al fischio
PISTA.genesis = { ...PISTA.f499, ibrido: { da: 5, quota: 0 }, giuDietro: 0.57 };
// di base i valori scelti dal proprietario sulla GT (26 dicembre)
// fuori pista: poca presa, ruote che affondano (rotola), buche che scaricano ora una ruota ora l'altra (buche), e quanto una
// ruota sola sul molle porta fuori l'auto (tira)
const FUORI = {
  erba: { presa: 0.32, rotola: 0.1, buche: 0.35, tira: 0.85 },
  ghiaia: { presa: 0.4, rotola: 0.36, buche: 0.5, tira: 1.15 }
};
// gomme sporche: nei primi 100 metri sull'asfalto resta quasi tutto, tra 100 e 200 se ne va il grosso, il resto piano piano
// fino a 400. Quanto se ne va in un metro, secondo quanto ce n'è ancora
const PULITA = [
  [0, 1],
  [100, 0.85],
  [200, 0.3],
  [400, 0]
];
const pulisce = sporca => {
  const i = sporca > PULITA[1][1] ? 1 : sporca > PULITA[2][1] ? 2 : 3;
  return (PULITA[i - 1][1] - PULITA[i][1]) / (PULITA[i][0] - PULITA[i - 1][0]);
};
const COME_PRIMA = { presa: 0.55, rotola: 0.09 }; // fuori pista con la severità a zero
// cordoli in rilievo: metri in cui la gomma se li mangia, secondi in cui la scocca li segue (molle al 100%), durezza e
// smorzatore di una ruota per ogni chilo dell'auto (N/m e N·s/m)
const ORMA = 0.25,
  SEGUE_CORDOLO = 0.16,
  DURA_RUOTA = 45,
  SMORZA_RUOTA = 1.6;
const SCIA = 0.85; // resistenza dell'aria in meno, attaccati a chi sta davanti
export const VALORI = {
  presa: 1.28,
  sterzo: 1,
  coda: 1,
  contro: 0,
  stabile: 0,
  limite: 1.4, // 1 = la prima versione: scodate col gas troppo facili da salvare
  motore: 1, // a 1,05 in fondo al Kemmel si arrivava più forte di una GT vera (proprietario, 27 dicembre)
  freno: 1,
  peso: 1,
  fuori: 0.6,
  tira: 1,
  scia: 1,
  urti: 1,
  cordoli: 1.5,
  trail: 1.2,
  molle: 2 // le GT vere sono rigide: 1 era troppo morbida (proprietario, 26 dicembre)
};

export function nuovaAuto(x, z, h, veicolo, chi = 'gt') {
  const def = { ...veicolo, ...PISTA[chi] };
  return {
    def,
    guida: { ...VALORI },
    x,
    z,
    h,
    u: 0,
    v: 0,
    r: 0,
    ax: 0,
    ay: 0,
    scia: 0, // aria già smossa da chi sta davanti (0-1): la mette scia.js
    pitch: 0,
    pitchV: 0,
    roll: 0,
    rollV: 0,
    volante: 0, // -1..1, dove sono le mani
    sterzo: 0, // angolo delle ruote davanti
    marcia: 1, // -1 retro, 0 folle
    taglio0: 0, // secondi che mancano alla fine del taglio dell'accensione
    limita: 0, // sopra zero: il motore sta battendo sul limitatore (per il suono e la barra dei giri)
    cambio: 0,
    chiesta: 0,
    giri: def.minimo,
    gas: 0,
    freno: 0,
    burnout: false, // freno e gas insieme da fermi: davanti bloccate, dietro che slittano
    trail: 0, // freno portato in curva: 0-1, quanto grip in più ha il davanti
    esagera: 0, // troppo freno con troppo sterzo: 0-1, quanto il dietro si perde
    slitta: 0, // ruote motrici che girano a vuoto (0-1)
    traverso: 0,
    taglio: 1, // quanto gas lascia passare il controllo di trazione
    gx: 0, // pendenza sotto l'auto lungo x e z del mondo, come in guida.js
    gz: 0,
    lato: 0, // quanto la strada sale verso sinistra: solo nelle curve inclinate (il Karussell)
    dosso: 0, // quanto si incurva in verticale la strada (1/m; + avvallamento, - dosso)
    indice: -1,
    ruote: [0, 1, 2, 3].map(i => ({
      dx: i < 2 ? def.a : -def.b,
      dy: ((i % 2 ? -1 : 1) * def.carreggiata) / 2,
      carico: 0,
      giro: 0, // rad/s
      angolo: 0,
      vista: 0,
      slitta: 0,
      scivola: 0,
      molla: 1, // quanto freno lascia passare l'ABS
      scossa: 0, // presa persa per un urto di fianco (0-1), torna in meno di un secondo (urti-pista.js)
      alto: 0, // quanto il cordolo la alza o la abbassa (m)
      segue: 0, // e quanto la scocca l'ha già seguita
      colpo: 0, // carico in più o in meno (N) finché la scocca non segue
      sporca: 0, // terra e ghiaia rimaste sulla gomma (0-1): tornando in pista tiene meno finché non si pulisce
      sassi: 0, // di quello che c'è sulla gomma, quanto è ghiaia (0 = terra, 1 = ghiaia)
      tira: 0, // quanto il fondo cedevole sotto questa ruota si porta via l'auto
      lavora: 0, // quanta della sua presa usa per spingere o frenare (0-1)
      striscia: 0, // m/s tra gomma e strada: slittando, bloccata o di traverso
      morbido: 0, // partendo sul fondo cedevole: 0-1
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
// presa secondo quanto striscia la gomma (1 = il punto in cui tiene di più): sale morbida, poi cala piano
// presto = quanto in fretta cala
const curva = (q, cala, presto) =>
  q < 1 ? q * (1.5 - 0.5 * q * q) : 1 - cala * (1 - Math.exp(-(q - 1) * presto));

function cambia(auto, c, vel) {
  const D = auto.def,
    n = D.rapporti.length;
  const giriIn = m => (Math.abs(auto.u) / D.raggio) * (m < 0 ? D.retro : D.rapporti[m - 1]) * D.finale * GIRI;
  // burnout: si fa in prima, qualunque marcia fosse rimasta dentro (in quarta il motore non fa slittare le ruote da fermo)
  // (in folle no: lì freno e gas insieme fanno solo salire i giri)
  if (!auto.burnout && auto.marcia && auto.marcia !== 1 && vel < 2.5 && c.gas > 0.4 && c.freno > 0.3)
    ((auto.marcia = 1), (auto.cambio = 0));
  if (auto.cambio > 0) return void (auto.cambio -= PASSO);
  // come sul sequenziale vero la folle sta tra retro e prima. Dalla prima si toglie solo quasi fermi, se no scalando una volta
  // di troppo si resterebbe senza motore in mezzo a un tornante. Col cambio automatico ci si va e se ne esce a mano
  const { chiesta } = auto;
  if (auto.marcia === 0 || (chiesta < 0 && auto.marcia === 1 && vel < 3)) {
    auto.chiesta = 0;
    if (chiesta > 0) ((auto.marcia = 1), (auto.cambio = D.cambiata * 0.5));
    else if (chiesta < 0 && auto.marcia === 1) auto.marcia = 0;
    else if (chiesta < 0 && vel < 1) auto.marcia = -1;
    return;
  }
  if (c.cambioAMano) {
    if (auto.chiesta > 0) {
      if (auto.marcia < 0) auto.marcia = 0;
      else if (auto.marcia < n) (auto.marcia++, (auto.cambio = D.cambiata));
    } else if (auto.chiesta < 0) {
      if (auto.marcia > 1 && giriIn(auto.marcia - 1) < D.limitatore * 1.03)
        (auto.marcia--, (auto.cambio = D.cambiata * 0.8));
    }
    auto.chiesta = 0;
    return;
  }
  auto.chiesta = 0;
  if (auto.marcia < 0) {
    if (vel < 0.8 && c.gas > 0.3 && c.freno < 0.1) auto.marcia = 1;
    return;
  }
  if (vel < 0.8 && c.freno > 0.5 && c.gas < 0.1) return void (auto.marcia = -1);
  // in curva piena o di traverso non si cambia in su: il motore resta in tiro e l'auto non riceve colpi
  const fermo = auto.traverso > 0.2 || Math.abs(auto.ay) > 0.9 * G;
  const su = D.limitatore * (fermo ? 0.96 : 0.74 + 0.21 * c.gas);
  // se le ruote girano un po' a vuoto si arriva al limitatore prima del previsto: si cambia lì, invece di restarci contro
  const batte = auto.limita > 0 && auto.traverso < 0.2 && giriIn(auto.marcia) > D.limitatore * 0.85;
  if (auto.marcia < n && (batte || giriIn(auto.marcia) > su)) (auto.marcia++, (auto.cambio = D.cambiata));
  else if (
    auto.marcia > 1 &&
    giriIn(auto.marcia - 1) < D.limitatore * (0.44 + 0.2 * Math.max(c.gas, c.freno))
  )
    (auto.marcia--, (auto.cambio = D.cambiata * 0.6));
}

// comandi: { sterzo -1..1 (+ = sinistra), gas, freno 0..1, manoFreno, cambioAMano, aiuti: {abs, trazione, sterzoDolce} }
// trazione: 0 spento, 1 leggero (si può scodare col gas), 2 pieno. fondo(x, z, vicino): { presa, rotola, tipo, i, p }
// come in pista.js; p = punto della pista con pendenza (pend) e dosso, senza si va in piano
export function passo(auto, c, fondo, dt = PASSO, K = auto.guida) {
  const D = auto.def,
    m = D.massa,
    L = D.a + D.b,
    aiuti = c.aiuti || {};
  const vel = Math.hypot(auto.u, auto.v),
    avanza = vel > 3 && auto.u > 0;
  const beta = avanza ? Math.atan2(auto.v, auto.u) : 0;
  auto.traverso = Math.abs(beta);
  cambia(auto, c, vel);
  const scambia = auto.marcia < 0 && !c.cambioAMano; // in retromarcia il freno è il gas
  const gas = (auto.gas = scambia ? c.freno : c.gas),
    freno = (auto.freno = scambia ? c.gas : c.freno);

  // --- burnout: solo da quasi fermi, in corsa freno e gas insieme restano quelli di sempre (trail braking). Il freno stringe
  // solo davanti e il controllo di trazione si fa da parte; lasciando il freno si parte
  auto.burnout = auto.marcia > 0 && gas > 0.4 && freno > 0.3 && vel < (auto.burnout ? 7 : 2.5);

  // --- mani: con la levetta seguono quasi subito, coi tasti ci mettono un attimo
  const chiesto = limita(c.sterzo || 0, -1, 1);
  const torna = Math.abs(chiesto) < Math.abs(auto.volante) || chiesto * auto.volante < 0;
  const svelto = K.sterzo * (aiuti.sterzoDolce ? (torna ? 7 : 4.2 / (1 + vel / 60)) : torna ? 11 : 8);
  auto.volante += limita(chiesto - auto.volante, -svelto * dt, svelto * dt);

  // --- angolo delle ruote davanti. A levetta piena si arriva al punto in cui la gomma tiene di più, a ogni
  // velocità: così tutta la corsa della levetta serve. Dalla parte del controsterzo c'è tutto l'angolo che serve
  const muso = avanza ? Math.atan2(auto.v + auto.r * D.a, auto.u) : 0; // dove va davvero il davanti
  const coda = avanza ? Math.atan2(auto.v - auto.r * D.b, auto.u) : 0; // e il dietro
  const giraMax = (D.presa * K.presa * G * L) / Math.max(1, vel * vel);
  let corsa = Math.min(D.sterzoMax, giraMax + D.picco * 0.8);
  if (auto.volante * beta > 0) corsa = Math.min(D.sterzoMax, corsa + Math.abs(beta));
  // aiuto: quando il dietro parte, le ruote davanti girano da sole una parte del controsterzo
  const oltre = Math.max(0, Math.abs(coda) - D.picco * 0.75);
  const parte = 0.55 * K.contro * Math.min(1, oltre / 0.12);
  // una ruota davanti sul molle affonda e si tira dietro lo sterzo dalla sua parte: chi guida deve tenere l'auto. È come una
  // curva da circa 0,2 g, a ogni velocità; con tutte e due fuori non tira più da nessuna parte
  const strappo =
    (auto.ruote[0].tira - auto.ruote[1].tira) * Math.min(0.04, (TIRA * L) / Math.max(1, vel * vel));
  const voluto = limita(auto.volante * corsa + parte * muso + strappo, -D.sterzoMax, D.sterzoMax);
  auto.sterzo += limita(voluto - auto.sterzo, -7 * dt, 7 * dt);

  // --- peso che si sposta: la scocca sta sulle molle e il carico delle ruote la segue
  // molle più dure: la scocca si inclina meno e risponde più in fretta; quanto peso si sposta non cambia
  const dure = Math.max(0.3, K.molle ?? 1),
    wp = Math.PI * D.molle.becco * Math.sqrt(dure),
    wr = Math.PI * D.molle.rollio * Math.sqrt(dure),
    affonda = D.molle.affonda / dure,
    piega = D.molle.piega / dure,
    sm = D.molle.smorza;
  auto.pitchV += (wp * wp * ((-auto.ax / G) * affonda - auto.pitch) - 2 * sm * wp * auto.pitchV) * dt;
  auto.pitch += auto.pitchV * dt;
  auto.rollV += (wr * wr * ((auto.ay / G) * piega - auto.roll) - 2 * sm * wr * auto.rollV) * dt;
  auto.roll += auto.rollV * dt;
  const sposta = D.altezza * K.peso;
  const versoDavanti = ((m * G * auto.pitch) / affonda) * (sposta / L),
    versoDestra = ((m * G * auto.roll) / piega) * (sposta / D.carreggiata);
  // salite, discese e dossi: la strada che si alza sotto le ruote schiaccia l'auto, quella che scende l'alleggerisce
  const qui = fondo(auto.x, auto.z, auto.indice);
  const sh = Math.sin(auto.h),
    ch = Math.cos(auto.h);
  const P = qui.p,
    ha = P?.pend !== undefined;
  auto.gx = ha ? P.pend * P.tx + (auto.lato ? auto.lato * P.sx : 0) : 0;
  auto.gz = ha ? P.pend * P.tz + (auto.lato ? auto.lato * P.sz : 0) : 0;
  // molle e gomme mangiano i dossi più corti di qualche metro; preso di traverso un dosso si sente meno
  const incurva = ha ? P.dosso * (sh * P.tx + ch * P.tz) ** 2 : 0;
  auto.dosso += (incurva - auto.dosso) * Math.min(1, (dt * vel) / 6);
  const saleU = auto.gx * sh + auto.gz * ch,
    saleV = auto.gx * ch - auto.gz * sh,
    dritto = 1 / Math.sqrt(1 + auto.gx ** 2 + auto.gz ** 2);
  // in una curva inclinata la strada spinge anche verso l'interno: più si va forte, più ci si schiaccia
  const conca = auto.lato ? (-auto.r * auto.u * saleV) / G : 0;
  const preme = limita(dritto + (auto.dosso * vel * vel) / G + conca, 0.2, 2.2); // mai a zero: non si vola
  const giu = 0.6 * D.deportanza * vel * vel;
  const fermo = [(m * G * D.b) / L / 2, (m * G * D.a) / L / 2];
  // trail braking: il peso portato davanti dal freno schiaccia le gomme davanti, che girano di più. Segue la scocca, quindi
  // resta un attimo mentre si rilascia il pedale. Con troppo freno e troppo sterzo insieme il dietro, scarico, si perde:
  // non di colpo, c'è il tempo di mollare
  auto.trail =
    avanza && freno > 0.02 ? limita(versoDavanti / (0.09 * m * G), 0, 1) : auto.trail * (1 - 5 * dt);
  const troppo =
    avanza && vel > 8
      ? limita((freno - 0.45) / 0.4, 0, 1) * limita((Math.abs(auto.volante) - 0.4) / 0.45, 0, 1)
      : 0;
  auto.esagera += (troppo - auto.esagera) * Math.min(1, dt * (troppo > auto.esagera ? 3.5 : 7));
  // dritti non c'è premio: la frenata resta lunga uguale. Un po' ne arriva anche al dietro, se no si scoda invece di girare
  const quanto = K.trail * auto.trail * (1 - auto.esagera) * limita(Math.abs(auto.volante) / 0.35, 0, 1);
  const premio = 1 + PREMIO * quanto,
    segue = 1 + SEGUE * quanto,
    pena = 1 - Math.min(0.6, PENA * K.trail * auto.esagera);
  // sul fondo cedevole la ruota che gira a vuoto scava e trova appiglio: da fermi si riparte, oltre i 60 km/h non conta più
  const spunto = gas * Math.max(0, 1 - vel / 17);
  let inclina = 0;
  auto.ruote.forEach((w, i) => {
    const d = i < 2;
    w.carico = Math.max(
      0,
      fermo[d ? 0 : 1] * preme +
        (giu * (d ? 1 - D.giuDietro : D.giuDietro)) / 2 +
        ((d ? 1 : -1) * versoDavanti) / 2 +
        (i % 2 ? 1 : -1) * versoDestra * (d ? D.rollioDavanti : 1 - D.rollioDavanti)
    );
    const f = fondo(
      auto.x + sh * w.dx + ch * w.dy,
      auto.z + ch * w.dx - sh * w.dy,
      w.indice >= 0 ? w.indice : auto.indice
    );
    w.indice = f.i;
    inclina += (f.lato || 0) / 4;
    w.fondo = f.tipo;
    w.rotola = f.rotola;
    // il cordolo alza la ruota (o la lascia cadere): la molla la schiaccia di più (o di meno) finché la scocca non la segue
    const prima = w.alto;
    w.alto += ((f.alto || 0) * K.cordoli - w.alto) * Math.min(1, (dt * vel) / ORMA);
    w.segue += (w.alto - w.segue) * Math.min(1, (dt * Math.sqrt(dure)) / SEGUE_CORDOLO);
    w.colpo = limita(
      (w.alto - w.segue) * DURA_RUOTA * m * Math.sqrt(dure) + ((w.alto - prima) / dt) * SMORZA_RUOTA * m,
      -0.9 * fermo[d ? 0 : 1],
      1.5 * fermo[d ? 0 : 1]
    );
    w.carico = Math.max(0, w.carico + w.colpo);
    let tiene = f.presa * (1 - w.scossa);
    w.scossa = w.scossa > 0.01 ? w.scossa * (1 - dt / 0.45) : 0;
    const T = FUORI[f.tipo];
    if (T) {
      // a zero com'era prima (erba 0,55), a 1 i numeri qui sopra, oltre ancora peggio
      const wx = auto.x + sh * w.dx + ch * w.dy,
        wz = auto.z + ch * w.dx - sh * w.dy;
      tiene = Math.max(0.12, COME_PRIMA.presa + (T.presa - COME_PRIMA.presa) * K.fuori);
      w.rotola =
        COME_PRIMA.rotola + (T.rotola * (0.45 + 0.55 * Math.min(1, vel / 14)) - COME_PRIMA.rotola) * K.fuori;
      const buca =
        Math.sin(wx * 2.3 + wz * 0.9) * Math.sin(wz * 1.7 - wx * 1.1) + 0.5 * Math.sin(wx * 0.7 - wz * 0.8);
      w.tira = T.tira * K.tira * Math.min(1, vel / 10) * Math.max(0.2, 1 + 0.5 * buca);
      w.carico *= Math.max(0.1, 1 + T.buche * K.fuori * buca * Math.min(1, vel / 12));
      w.morbido = spunto;
      tiene *= 1 + 0.35 * spunto;
      w.rotola *= 1 - 0.6 * spunto;
      const presi = Math.min(1, (Math.max(vel, Math.abs(w.giro) * D.raggio * 0.5) * dt) / 15);
      w.sporca = Math.min(1, w.sporca + presi);
      w.sassi += ((f.tipo === 'ghiaia' ? 1 : 0) - w.sassi) * presi;
    } else {
      w.morbido = w.tira = 0;
      // la gomma si pulisce per la strada che fa e per quella che striscia; quando slitta davvero sfrega, e in un paio di
      // secondi è pulita anche da ferma. Spingere o frenare forte la pulisce un po' prima anche senza slittare
      const metri =
        vel * (1 + 2 * Math.max(0, w.lavora - 0.25)) + w.striscia * (1 + (SFREGA - 1) * w.scivola);
      w.sporca = Math.max(0, w.sporca - metri * dt * pulisce(w.sporca));
      tiene *= 1 - 0.2 * K.fuori * w.sporca;
    }
    // più è carica, meno tiene in proporzione: per questo spostare il peso cambia l'equilibrio dell'auto
    w.tiene =
      (auto.burnout && !d ? 0.55 : 1) * // la gomma che fuma si scioglie: spinge poco e le ruote davanti reggono l'auto
      D.presa *
      K.presa *
      (d ? premio : pena * segue * D.dietro * (1 - 0.1 * (K.coda - 1))) *
      tiene *
      limita(1.1 - 0.1 * (w.carico / fermo[d ? 0 : 1]), 0.75, 1.1) *
      w.carico;
  });
  auto.lato = inclina;

  // --- motore
  const folle = auto.marcia === 0,
    rapporto = folle ? 0 : (auto.marcia < 0 ? -D.retro : D.rapporti[auto.marcia - 1]) * D.finale;
  const motrici = auto.ruote.filter((_, i) => (i < 2 ? D.davanti > 0 : D.davanti < 1));
  const giriRuote =
    (Math.abs(motrici.reduce((s, w) => s + w.giro, 0)) / motrici.length) * Math.abs(rapporto) * GIRI;
  const frizione = D.minimo + gas * (D.limitatore * 0.45 - D.minimo) * Math.max(0, 1 - vel / 9);
  const giri = folle ? auto.giri : Math.max(frizione, giriRuote);
  // limitatore: taglio secco, poi l'accensione riprende e se si è ancora in cima si taglia di nuovo
  auto.taglio0 = Math.max(0, auto.taglio0 - dt);
  auto.limita = gas > 0.05 ? Math.max(0, auto.limita - dt) : 0;
  if (gas > 0.05 && !auto.taglio0 && (folle ? auto.giri : giriRuote) >= D.limitatore)
    ((auto.taglio0 = TAGLIA), (auto.limita = 3 * TAGLIA));
  const vivo = auto.taglio0 ? 0 : gas;
  let coppia = 0;
  if (folle) {
    // senza ruote attaccate il motore ha solo il suo peso e i suoi attriti; al minimo si tiene da solo
    const su = auto.giri / D.limitatore,
      attriti = 25 + 55 * su + (1 - gas) * (35 + 85 * su); // a farfalla chiusa frena di più
    auto.giri += ((coppiaA(D, auto.giri) * vivo * K.motore - attriti) / (D.inerziaFolle ?? 0.2)) * GIRI * dt;
    auto.giri = Math.max(D.minimo, auto.giri);
  } else if (auto.cambio <= 0) {
    coppia = coppiaA(D, giri) * vivo * K.motore * auto.taglio;
    // freno motore: lasciando il gas in curva il peso va davanti e il dietro si alleggerisce
    if (vel > 1) coppia -= (1 - vivo) * 0.16 * coppiaA(D, giri) * (giri / D.limitatore);
  }
  const allaRuota = coppia * rapporto * D.rendimento;
  const frenoTot = (auto.burnout ? 1.3 : freno) * D.frenata * K.freno * m * G * D.raggio;

  // --- gomme e ruote. Più il peso va davanti, più il freno ci va dietro a lui: nelle staccate forti il dietro, scarico, non
  // frena oltre quello che regge e l'auto resta dritta
  const pesoDavanti =
    (auto.ruote[0].carico + auto.ruote[1].carico) /
    Math.max(
      1,
      auto.ruote.reduce((t, w) => t + w.carico, 0)
    );
  const davanti = Math.max(D.ripartizione, D.ripartizione + (pesoDavanti - 0.55) * 1.3);
  // il motore elettrico davanti delle hypercar: entra piano attorno alla sua velocità, la potenza totale non cambia
  const traina = D.ibrido ? D.ibrido.quota * limita((vel - D.ibrido.da) / 3, 0, 1) : D.davanti;
  let FX = 0,
    FY = 0,
    MZ = 0,
    vuoto = 0;
  const s = dt / FETTE;
  for (const w of auto.ruote) w.lungo = 0;
  for (let k = 0; k < FETTE; k++) {
    // i giri di tutte e quattro presi insieme: contando una ruota coi giri già nuovi dell'altra l'auto tirava a destra
    const giriPrima = auto.ruote.map(w => w.giro);
    for (let i = 0; i < 4; i++) {
      const w = auto.ruote[i],
        d = i < 2;
      const vx = auto.u - auto.r * w.dy,
        vy = auto.v + auto.r * w.dx;
      const cd = d ? Math.cos(auto.sterzo) : 1,
        sd = d ? Math.sin(auto.sterzo) : 0;
      const vl = cd * vx + sd * vy,
        vt = -sd * vx + cd * vy;
      const base = Math.max(Math.abs(vl), 3.5);
      const qx = (w.giro * D.raggio - vl) / base / D.piccoLungo,
        qy = Math.atan2(vt, base) / D.picco;
      const q = Math.hypot(qx, qy) || 1e-6;
      // quanto della strisciata è di lato: strisciando di lato la gomma tiene di più che slittando
      const diLato = Math.abs(qy) / q;
      const cala =
        D.calaLungo * (1 - w.morbido) * (1 - diLato) + (d ? D.cala : D.calaDietro * K.coda) * diLato;
      const forza = (w.tiene * curva(q, cala * (0.35 + 0.65 * K.limite), 0.55 * K.limite)) / q;
      const lon = forza * qx,
        lat = -forza * qy;

      // giri della ruota: motore, freno e strada. La strada si conta «in avanti», se no i conti tremano
      const quota = d ? traina : 1 - traina;
      const inerzia =
        D.inerziaRuota +
        (quota && !(d && D.ibrido) ? D.inerziaMotore * rapporto * rapporto * quota * 0.5 : 0);
      let spinge = (quota * allaRuota) / 2;
      if (quota) spinge += limita(D.blocco * (giriPrima[i ^ 1] - giriPrima[i]), -900, 900);
      const cede = (forza * D.raggio * D.raggio) / (D.piccoLungo * base);
      let nuovo = w.giro + ((spinge - lon * D.raggio) * s) / (inerzia + cede * s);
      let ferma = auto.burnout
        ? d
          ? frenoTot / 2
          : 0
        : ((frenoTot * (d ? davanti : 1 - davanti)) / 2) * (aiuti.abs ? w.molla : 1);
      if (!d && c.manoFreno) ferma += 0.95 * m * G * D.raggio;
      ferma += w.rotola * w.carico * D.raggio;
      const taglia = (ferma * s) / (inerzia + cede * s);
      nuovo = Math.abs(nuovo) <= taglia ? 0 : nuovo - Math.sign(nuovo) * taglia;
      w.giro = nuovo;

      FX += (cd * lon - sd * lat) / FETTE;
      FY += (sd * lon + cd * lat) / FETTE;
      MZ += (w.dx * (sd * lon + cd * lat) - w.dy * (cd * lon - sd * lat)) / FETTE;
      if (k < FETTE - 1) continue;

      w.lavora = w.tiene > 0 ? Math.min(1, Math.abs(lon) / w.tiene) : 0;
      w.striscia = Math.hypot(w.giro * D.raggio - vl, vt);

      // ABS: molla il freno appena la ruota sta per bloccarsi, e di più se intanto si gira
      const troppo = -Math.sign(vl) * qx > 0.95 - 0.45 * Math.min(1, Math.abs(qy));
      w.molla = limita(w.molla + (troppo ? -22 : 7) * dt, 0.12, 1);
      const gira = Math.sign(rapporto) * qx;
      if (quota && gas > 0.05 && gira > 0.3) vuoto = Math.max(vuoto, Math.hypot(gira, 0.9 * qy));
      w.slitta +=
        (limita((gira - 1.4) / 4, 0, 1) * (quota && gas > 0.05 ? 1 : 0) - w.slitta) * Math.min(1, dt * 14);
      w.scivola = vel > 3 || w.slitta > 0.1 ? limita((q - 1.05) / 1.6, 0, 1) : 0;
      w.angolo += w.giro * dt;
      // da disegnare: sopra i 45 km/h i raggi andrebbero più in fretta dei fotogrammi (come in guida.js)
      const strada = vl / D.raggio;
      w.vista +=
        (w.giro ? (12 * strada) / (12 + Math.abs(strada)) + 13 * w.slitta * Math.sign(rapporto) : 0) * dt;
    }
  }

  // controllo di trazione leggero: lascia slittare un po', e di più se chi guida sta tenendo il traverso
  const livello = Number(aiuti.trazione || 0);
  const concede = livello > 1 ? 1.2 : 1.9 + 1.4 * limita((auto.traverso - 0.1) / 0.2, 0, 1);
  if (D.controllo) {
    // toglie tanta coppia quanto la ruota slitta: si ferma sullo slittamento giusto invece di rincorrerlo
    const lascia = limita(1 - D.controllo.quanto * (vuoto - concede + 0.7), 0.15, 1);
    auto.taglio += (lascia - auto.taglio) * Math.min(1, dt * D.controllo.svelto);
  } else {
    const meta = livello && vuoto > concede ? -9 * Math.min(1.5, vuoto - concede) : 4;
    auto.taglio = limita(auto.taglio + meta * dt, 0.15, 1);
  }
  if (!livello || auto.burnout) auto.taglio = 1;
  auto.slitta = Math.max(...auto.ruote.map(w => w.slitta));

  // --- aria
  const aria = 0.6 * D.cx * vel * (1 - Math.min(0.95, SCIA * K.scia * auto.scia)); // meno, dietro un'altra auto
  FX -= aria * auto.u;
  FY -= aria * auto.v;

  // --- aiuto contro il testacoda: frena solo la rotazione che ALLARGA il traverso, e solo quando è già largo.
  // Non raddrizza l'auto e non decide l'angolo: a chi insiste, o tira il freno a mano, la lascia girare
  let gira = MZ / D.inerzia;
  if (avanza) {
    const strada = (FY * Math.cos(beta) - FX * Math.sin(beta)) / (m * vel);
    const scarto = auto.r - strada; // il muso gira più della strada che si fa
    const lato = -Math.sign(beta) || 1;
    const apre = Math.max(0, lato * scarto);
    const largo = limita((auto.traverso - 0.1) / 0.35, 0, 1);
    // l'aiuto non deve spegnere la rotazione che si cerca col freno, né salvare chi esagera
    const mano =
      (c.manoFreno ? 0.25 : 1) *
      Math.max(0.15, 1 - Math.min(1, K.trail) * (CEDE * auto.trail + 0.7 * auto.esagera));
    gira -= lato * K.stabile * mano * apre * (1.6 + 5 * largo);
    // raddrizzandosi troppo in fretta il dietro ripartirebbe dall'altra parte: si smorza un po'
    const chiude = Math.max(0, -lato * scarto - 0.5);
    gira += lato * K.stabile * mano * chiude * 3 * (1 - largo);
  }

  // --- moto
  auto.ax = FX / m;
  auto.ay = FY / m;
  const u = auto.u;
  // in salita e in discesa il peso tira indietro o avanti, sulle strade inclinate di lato tira verso il basso
  auto.u += (auto.ax - G * dritto * saleU + auto.r * auto.v) * dt;
  auto.v += (auto.ay - G * dritto * saleV - auto.r * u) * dt;
  auto.r += gira * dt;
  if (!gas && vel < 0.08 && Math.abs(auto.r) < 0.08) {
    auto.u = auto.v = auto.r = 0;
    for (const w of auto.ruote) w.giro = 0;
  }
  auto.h += auto.r * dt;
  auto.x += (sh * auto.u + ch * auto.v) * dt;
  auto.z += (ch * auto.u - sh * auto.v) * dt;
  if (!folle)
    auto.giri +=
      (Math.min(D.limitatore * 1.01, giri) - auto.giri) * Math.min(1, dt * (auto.cambio > 0 ? 22 : 18));
  return auto;
}

export function compressioni(auto) {
  const D = auto.def,
    L = D.a + D.b,
    dure = auto.guida.molle || 1;
  return auto.ruote.map((w, i) => {
    const fermo = (D.massa * G * (i < 2 ? D.b : D.a)) / L / 2;
    return ((w.carico - fermo) / fermo) * (0.05 / dure);
  });
}

// quanto deve tremare il pad: [motore forte, motore leggero], 0-1. È da qui che si sente arrivare il limite
export function vibra(auto) {
  const vel = Math.hypot(auto.u, auto.v);
  if (vel < 2) return [0, 0];
  const [a, b, c, d] = auto.ruote;
  const cordoli = auto.ruote.filter(w => w.fondo === 'cordolo').length,
    lastre = auto.ruote.filter(w => w.fondo === 'cemento').length,
    erba = auto.ruote.filter(w => w.fondo === 'erba' || w.fondo === 'ghiaia').length;
  const passa = Math.min(1, vel / 25),
    // salire o scendere da un cordolo è un colpo; starci sopra è il tremolio di prima
    colpo = Math.min(0.5, (Math.max(...auto.ruote.map(w => Math.abs(w.colpo))) / (auto.def.massa * G)) * 1.6);
  return [
    limita(
      (cordoli * 0.16 + lastre * 0.05 + erba * 0.17) * passa + colpo + 0.35 * Math.max(c.scivola, d.scivola),
      0,
      1
    ),
    limita(0.45 * Math.max(a.scivola, b.scivola) + 0.3 * auto.slitta + cordoli * 0.1 * passa, 0, 1)
  ];
}

// pilota di prova: guida come una persona col pad, guardando avanti lungo la pista
export function pilota(pista, auto, localizza, prudenza = 0.72) {
  const D = auto.def,
    P = pista.punti,
    n = P.length;
  const l = localizza(pista, auto.x, auto.z, auto.indice),
    vel = Math.hypot(auto.u, auto.v);
  const q = P[(l.i + Math.round((6 + vel * 0.42) / pista.passo)) % n];
  const dx = q.x - auto.x,
    dz = q.z - auto.z;
  const h = auto.h + (vel > 3 ? Math.atan2(auto.v, auto.u) : 0),
    fx = Math.sin(h),
    fz = Math.cos(h);
  const ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz),
    piega = (2 * Math.sin(ang)) / Math.hypot(dx, dz);
  const g = G * D.presa * auto.guida.presa,
    L = D.a + D.b;
  const corsa = Math.min(D.sterzoMax, (g * L) / Math.max(1, vel * vel) + D.picco * 0.8);
  const chiede = limita((vel * vel * piega) / g, -1, 1);
  const angolo = piega * L + chiede * (0.45 + 0.55 * chiede * chiede) * D.picco * 0.25;
  let limite = 90,
    scende = 0;
  for (let k = 1; k < 140; k++) {
    const p = P[(l.i + k) % n];
    const vc = Math.sqrt(
      (g * prudenza) / Math.max(1e-4, Math.abs(p.curva) - Math.min(0, p.dosso || 0) * 0.7)
    );
    scende += (p.pend || 0) * pista.passo;
    limite = Math.min(limite, Math.sqrt(Math.max(25, vc * vc + 2 * (8 * k * pista.passo + G * scende))));
  }
  // il gas si dosa: meno sterzo e meno traverso, più gas
  const sterzo = limita(angolo / corsa, -1, 1);
  const piede = limita(1.5 - Math.abs(sterzo) - 3 * Math.max(0, auto.traverso - 0.06), 0.15, 1);
  return {
    sterzo,
    gas: vel < limite - 1 ? piede : vel < limite ? 0.35 * piede : 0,
    freno: vel > limite + 1.2 ? 0.9 : 0,
    manoFreno: false
  };
}
