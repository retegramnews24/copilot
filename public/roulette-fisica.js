// Fisica della pallina e della ruota della roulette (docs/roulette.md). La usano il gioco nella Lobby 3D e l'anteprima
// in Blender (scripts/roulette-giro.mjs); il numero che esce lo decide il server (roulette-rules.js), qui si fa vedere
// un giro vero che finisce su quel numero.
// Come va: la pallina corre sulla pista contro il bordo della conca, in senso opposto al piatto, e rallenta (attrito e
// aria). Quando non ha più velocità per restare sulla pista scende sul piano inclinato: la gravità la tira verso il
// centro, girando più stretta accelera (si conserva il momento angolare, meno l'attrito), e se passa su un rombo
// salta e perde velocità. Arriva sull'anello dei numeri del piatto, che la trascina, poi entra fra le palette: ci
// rimbalza contro finché la velocità rispetto al piatto è finita e resta in una casella.
// Il piatto è uguale a ogni 1/37 di giro: girarlo all'inizio di un numero intero di caselle non cambia il giro della
// pallina, cambia solo la casella dove finisce. Così si fa finire il giro sul numero voluto (giro → target).
// Misure in metri attorno al centro della ruota, altezze sopra il panno; angoli in radianti da +X verso +Y visti
// dall'alto (Blender; nel GLB e in three.js è la rotazione attorno a Y, stesso segno).
// La casella k (WHEEL[k] in roulette-rules.js) è centrata all'angolo 2πk/37 del piatto.

export const STEP = (2 * Math.PI) / 37;
export const GEO = {
  pista: { r: 0.273, z: 0.068 }, // centro della pallina sulla pista
  grembo: { r0: 0.268, z0: 0.055, r1: 0.232, z1: 0.037 }, // piano inclinato (centro della pallina)
  rombi: { r: 0.254, angoli: Array.from({ length: 8 }, (_, k) => (2 * Math.PI * k) / 8 + Math.PI / 8) },
  anello: { r0: 0.225, z0: 0.033, r1: 0.19, z1: 0.029 }, // anello dei numeri del piatto
  casella: { r: 0.171, z: 0.013, paletta: 0.012 }, // fondo della casella e altezza delle palette
  pallina: 0.009
};
const G = 9.81;
const DT = 1 / 240;
const FPS = 60;

// numeri a caso con seme (mulberry32): lo stesso giro su tutti i telefoni
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const wrap = a => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const lerp = (a, b, t) => a + (b - a) * t;

// Simula un giro dal seme. Restituisce {frames: [{t, r, th, z, rot}], casella, durata, fasi, suoni} a 60 fotogrammi al
// secondo: r, th, z della pallina (raggio, angolo, altezza del centro) e rot l'angolo del piatto. suoni: i momenti in
// cui la pallina colpisce qualcosa [{t, e, p}] (e: scende dalla pista, rombo, tocca, casella, paletta, ferma; p da 0 a 1),
// per lobby3d/roulette-suoni.js: segnati soltanto, il giro è lo stesso.
export function simula(seed) {
  const rnd = seeded(seed);
  const s = {
    fase: 'pista',
    r: GEO.pista.r,
    vr: 0,
    th: rnd() * 2 * Math.PI,
    w: -(2.3 + rnd() * 0.6) * 2 * Math.PI, // la pallina gira al contrario del piatto
    hop: 0, // salto sopra la superficie
    vz: 0,
    rot: rnd() * 2 * Math.PI,
    wr: (0.42 + rnd() * 0.2) * 2 * Math.PI,
    L: 0,
    ferma: null
  };
  const frames = [];
  const fasi = {};
  const suoni = [];
  const suono = (e, p) => suoni.push({ t, e, p: Math.max(0.05, Math.min(1, p)) });
  let t = 0,
    next = 0,
    fine = null;
  // altezza della superficie sotto la pallina, secondo dove si trova
  const surf = () => {
    if (s.fase === 'pista') return GEO.pista.z;
    if (s.fase === 'grembo') {
      const g = GEO.grembo;
      return lerp(g.z0, g.z1, Math.min(1, Math.max(0, (g.r0 - s.r) / (g.r0 - g.r1))));
    }
    if (s.fase === 'anello') {
      const a = GEO.anello;
      return lerp(a.z0, a.z1, Math.min(1, Math.max(0, (a.r0 - s.r) / (a.r0 - a.r1))));
    }
    return GEO.casella.z;
  };
  const salta = v => {
    s.vz = Math.max(s.vz, v);
  };
  let lastFret = null;
  for (let i = 0; i < 240 * 40; i++) {
    t += DT;
    // il piatto rallenta piano
    s.wr = Math.max(0.6, s.wr - 0.05 * DT);
    s.rot += s.wr * DT;
    // salto: sale e ricade con un piccolo rimbalzo
    if (s.hop > 0 || s.vz > 0) {
      s.vz -= G * DT;
      s.hop += s.vz * DT;
      if (s.hop <= 0) {
        if (s.vz < -0.2) suono('tocca', -s.vz / 1.6);
        s.hop = 0;
        s.vz = s.vz < -0.15 ? -s.vz * 0.42 : 0; // ricade e rimbalza ancora un po'
      }
    }
    if (s.fase === 'pista') {
      // attrito di rotolamento e aria
      s.w -= Math.sign(s.w) * (0.12 * Math.abs(s.w) + 0.6) * DT;
      s.th += s.w * DT;
      if (Math.abs(s.w) < 5.2) {
        s.fase = 'grembo';
        fasi.grembo = t;
        suono('scende', 0.6);
        s.L = s.w * s.r * s.r;
        s.vr = -0.02;
      }
    } else if (s.fase === 'grembo' || s.fase === 'anello') {
      const onRotor = s.fase === 'anello';
      // gravità lungo il piano verso il centro, forza centrifuga verso fuori
      const gEff = onRotor ? 3.5 : 6.5;
      s.vr += (s.r * s.w * s.w - gEff) * DT;
      s.vr *= 1 - 1.5 * DT;
      s.r += s.vr * DT;
      if (onRotor) {
        // l'anello del piatto trascina la pallina verso la sua velocità
        s.w += (s.wr - s.w) * Math.min(1, 0.45 * DT); // poco: arriva alle caselle ancora veloce e rimbalza
        s.L = s.w * s.r * s.r;
      } else {
        s.L -= s.L * 0.32 * DT; // attrito: perde momento angolare
        s.w = s.L / (s.r * s.r);
        // rombi: se ci passa sopra salta e perde velocità
        const thPrev = s.th;
        s.th += s.w * DT;
        if (Math.abs(s.r - GEO.rombi.r) < 0.012 && s.hop === 0)
          for (const a of GEO.rombi.angoli) {
            const d0 = wrap(thPrev - a),
              d1 = wrap(s.th - a);
            if (Math.abs(d0 - d1) > Math.PI && rnd() < 0.7) {
              s.L *= 0.55 + rnd() * 0.35;
              s.w = s.L / (s.r * s.r);
              s.vr += -0.05 + rnd() * 0.3;
              salta(0.25 + rnd() * 0.35);
              fasi.rombi = (fasi.rombi || 0) + 1;
              suono('rombo', (Math.abs(s.w) * s.r) / 2.5);
            }
          }
      }
      if (onRotor) s.th += s.w * DT;
      if (s.r < GEO.grembo.r1 && !onRotor) {
        s.fase = 'anello';
        fasi.anello = t;
      }
      if (s.r < GEO.anello.r1) {
        s.fase = 'caselle';
        fasi.caselle = t;
        suono('casella', 0.7);
        // cade dal bordo dell'anello sulle palette: rimbalza subito
        salta(0.3 + rnd() * 0.35);
        lastFret = Math.round(wrap(s.th - s.rot) / STEP) % 37;
      }
      if (s.r > GEO.grembo.r0) {
        s.r = GEO.grembo.r0;
        s.vr = -Math.abs(s.vr) * 0.3;
      }
    } else if (s.fase === 'caselle') {
      // nella corona delle caselle: la pallina va verso il fondo della casella e rimbalza sulle palette
      s.vr += (-40 * (s.r - GEO.casella.r) - 9 * s.vr) * DT;
      s.r += s.vr * DT;
      // pareti della casella (dentro e fuori): rimbalza
      if (s.r < GEO.casella.r - 0.01 || s.r > GEO.casella.r + 0.01) {
        s.r = Math.min(GEO.casella.r + 0.01, Math.max(GEO.casella.r - 0.01, s.r));
        s.vr = -s.vr * 0.3;
      }
      let rel = s.w - s.wr;
      if (s.hop === 0) rel -= rel * Math.min(1, 0.75 * DT); // il fondo la trascina col piatto (poco: rotola a lungo)
      s.w = s.wr + rel;
      s.th += s.w * DT;
      let phi = wrap(s.th - s.rot);
      const pocket = Math.round(phi / STEP) % 37;
      if (pocket !== lastFret && s.ferma == null) {
        // è passata nella casella accanto: se è alta abbastanza ha saltato la paletta, se no ci rimbalza contro e
        // resta nella sua casella, appena prima della paletta
        if (s.hop > GEO.casella.paletta) lastFret = pocket;
        else {
          const dir = (pocket - lastFret + 37) % 37 === 1 ? 1 : -1;
          const v = Math.abs(rel) * s.r;
          if (v > 0.25 && rnd() < Math.min(0.85, 0.3 + v / 1.1)) {
            // veloce: prende la paletta di striscio, vola in alto e passa oltre (perde un po' di velocità)
            lastFret = pocket;
            rel *= 0.68 + rnd() * 0.18;
            s.w = s.wr + rel;
            salta(0.35 + rnd() * 0.5 * Math.min(1, v));
          } else {
            // ci sbatte contro e torna indietro, restando nella sua casella appena prima della paletta
            s.th = s.rot + (lastFret + dir * 0.5) * STEP - dir * 0.03 * STEP;
            phi = wrap(s.th - s.rot);
            rel = -rel * (0.42 + rnd() * 0.25);
            s.w = s.wr + rel;
            if (v > 0.08) salta(Math.min(0.5, v * (0.4 + rnd() * 0.4)));
          }
          fasi.palette = (fasi.palette || 0) + 1;
          suono('paletta', v / 1.2);
        }
      }
      if (s.ferma == null && s.hop === 0 && Math.abs(rel) < 0.12 && Math.abs(s.r - GEO.casella.r) < 0.004) {
        s.ferma = lastFret;
        fasi.ferma = t;
        suono('ferma', 0.5);
        fine = t + 2.5;
      }
      if (s.ferma != null) {
        // resta al centro della sua casella e gira col piatto
        const want = s.rot + s.ferma * STEP;
        let d = wrap(want - s.th);
        if (d > Math.PI) d -= 2 * Math.PI;
        s.th += d * Math.min(1, 6 * DT);
        s.w = s.wr;
      }
    }
    if (t >= next) {
      next += 1 / FPS;
      frames.push({ t, r: s.r, th: s.th, z: surf() + s.hop, rot: s.rot });
    }
    if (fine && t >= fine) break;
  }
  return { frames, casella: s.ferma ?? Math.round(wrap(s.th - s.rot) / STEP) % 37, durata: t, fasi, suoni };
}

// Lo stesso giro, finito sulla casella k (indice di WHEEL): il piatto parte girato di un numero intero di caselle.
export function giro(seed, k) {
  const g = simula(seed);
  const shift = (((g.casella - k) % 37) + 37) % 37;
  const d = shift * STEP;
  return { ...g, casella: k, frames: g.frames.map(f => ({ ...f, rot: f.rot + d })) };
}
